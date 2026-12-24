const { sql, ensureSchema } = require('./_lib/db');

// অ্যাডমিন থেকে তোলা ছবি (ডাটাবেজে data URL) আলাদা লিংকে দেয়। লিংকের v ছবির নিজের হ্যাশ,
// তাই CDN আর ব্রাউজার ছবিটা ১ বছর রাখতে পারে; ছবি বদলালে লিংকও বদলে যায়।
const DATA_URL = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/;

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const { id, v } = req.query || {};
  if (typeof id !== 'string' || typeof v !== 'string' || !/^[\w-]{1,64}$/.test(id) || !/^[0-9a-f]{12}$/.test(v)) {
    res.status(404).json({ error: 'ছবি পাওয়া যায়নি।' });
    return;
  }

  await ensureSchema();
  const { rows } = await sql`
    SELECT image_url FROM products
    WHERE id = ${id} AND left(md5(image_url), 12) = ${v}`;
  const m = rows.length ? DATA_URL.exec(rows[0].image_url) : null;
  if (!m) {
    res.status(404).json({ error: 'ছবি পাওয়া যায়নি।' });
    return;
  }
  res.setHeader('Content-Type', m[1]);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
  res.status(200).send(Buffer.from(m[2], 'base64'));
};
