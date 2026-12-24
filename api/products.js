const { sql, ensureSchema } = require('./_lib/db');
const { isAuthed } = require('./_lib/auth');
const { PUBLIC_CACHE, NO_STORE } = require('./_lib/cache');

function newId() {
  return 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// তালিকায় ছবির বদলে /api/image লিংক যায়। এডিটের সময় সেই লিংকই ফেরত এলে মানে ছবি বদলায়নি —
// লিংকটা ডাটাবেজে লিখলে আসল ছবি হারিয়ে যেত।
function isImageLink(v) {
  return typeof v === 'string' && v.startsWith('/api/image');
}

module.exports = async function handler(req, res) {
  await ensureSchema();

  const q = req.query || {};
  const wantsAll = q.all === '1';
  const onlyFeatured = q.featured === '1';

  if (req.method === 'GET' && !wantsAll) {
    const { rows } = onlyFeatured
      ? await sql`
          SELECT id, title, subtitle, category, description,
                 CASE WHEN image_url LIKE 'data:%' THEN '/api/image?id=' || id || '&v=' || left(md5(image_url), 12) ELSE image_url END AS image_url,
                 sort_order, active, featured, price, unit
          FROM products WHERE active = TRUE AND featured = TRUE
          ORDER BY sort_order ASC, created_at ASC`
      : await sql`
          SELECT id, title, subtitle, category, description,
                 CASE WHEN image_url LIKE 'data:%' THEN '/api/image?id=' || id || '&v=' || left(md5(image_url), 12) ELSE image_url END AS image_url,
                 sort_order, active, featured, price, unit
          FROM products WHERE active = TRUE
          ORDER BY sort_order ASC, created_at ASC`;
    res.setHeader('Cache-Control', PUBLIC_CACHE);
    res.status(200).json({ products: rows });
    return;
  }

  res.setHeader('Cache-Control', NO_STORE);
  if (!isAuthed(req)) {
    res.status(401).json({ error: 'লগইন প্রয়োজন।' });
    return;
  }

  if (req.method === 'GET' && wantsAll) {
    const { rows } = await sql`
      SELECT id, title, subtitle, category, description,
             CASE WHEN image_url LIKE 'data:%' THEN '/api/image?id=' || id || '&v=' || left(md5(image_url), 12) ELSE image_url END AS image_url,
             sort_order, active, featured, price, unit
      FROM products
      ORDER BY sort_order ASC, created_at ASC
    `;
    res.status(200).json({ products: rows });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  if (req.method === 'POST') {
    const id = newId();
    const {
      title, subtitle = '', category = 'normal', description = '',
      imageUrl = '', sortOrder = 0, active = true, featured = false,
      price = null, unit = 'কেজি'
    } = body;
    if (!title) {
      res.status(400).json({ error: 'নাম (title) আবশ্যক।' });
      return;
    }
    const priceVal = (price === '' || price == null || isNaN(Number(price))) ? null : Number(price);
    const newImage = isImageLink(imageUrl) ? '' : imageUrl;
    await sql`
      INSERT INTO products (id, title, subtitle, category, description, image_url, sort_order, active, featured, price, unit)
      VALUES (${id}, ${title}, ${subtitle}, ${category}, ${description}, ${newImage}, ${sortOrder}, ${active}, ${featured}, ${priceVal}, ${unit || 'কেজি'})
    `;
    res.status(201).json({ ok: true, id });
    return;
  }

  if (req.method === 'PUT') {
    const { id, title, subtitle, category, description, imageUrl, sortOrder, active, featured, price, unit } = body;
    if (!id) {
      res.status(400).json({ error: 'id আবশ্যক।' });
      return;
    }
    // দাম ফাঁকা করে দেওয়াও সম্ভব — তাই price key থাকলে সরাসরি সেট হয় (null সহ)
    const setPrice = Object.prototype.hasOwnProperty.call(body, 'price');
    const priceVal = (price === '' || price == null || isNaN(Number(price))) ? null : Number(price);
    const newImage = isImageLink(imageUrl) ? null : imageUrl;
    await sql`
      UPDATE products SET
        title = COALESCE(${title}, title),
        subtitle = COALESCE(${subtitle}, subtitle),
        category = COALESCE(${category}, category),
        description = COALESCE(${description}, description),
        image_url = COALESCE(${newImage}, image_url),
        sort_order = COALESCE(${sortOrder}, sort_order),
        active = COALESCE(${active}, active),
        featured = COALESCE(${featured}, featured),
        price = CASE WHEN ${setPrice} THEN ${priceVal}::numeric ELSE price END,
        unit = COALESCE(${unit}, unit)
      WHERE id = ${id}
    `;
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method === 'DELETE') {
    const id = q.id || body.id;
    if (!id) {
      res.status(400).json({ error: 'id আবশ্যক।' });
      return;
    }
    await sql`DELETE FROM products WHERE id = ${id}`;
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
};
