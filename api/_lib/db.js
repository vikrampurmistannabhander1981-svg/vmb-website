const { sql } = require('@vercel/postgres');
const PRICE_LIST = require('../../assets/js/price-list.js');

let schemaReady = false;
// টেবিল বা শুরুর ডাটা বদলালে এই সংখ্যাটা বাড়াতে হবে, নইলে বদলটা চলবে না।
const SCHEMA_VERSION = '2';

// আগে প্রতিবার ফাংশন চালু হলেই ১৫টার মতো কোয়েরি চলত; এখন সব তৈরি থাকলে একটাতেই কাজ শেষ।
async function schemaIsCurrent() {
  try {
    const { rows } = await sql`SELECT value FROM site_settings WHERE key = 'schema_version'`;
    return rows.length > 0 && rows[0].value === SCHEMA_VERSION;
  } catch (e) {
    if (e && e.code === '42P01') return false; // টেবিলই নেই — নতুন ডাটাবেজ
    throw e;
  }
}

async function ensureSchema() {
  if (schemaReady) return;
  if (await schemaIsCurrent()) { schemaReady = true; return; }
  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id          TEXT PRIMARY KEY,
      title       TEXT NOT NULL,
      subtitle    TEXT,
      category    TEXT NOT NULL DEFAULT 'normal',
      description TEXT,
      image_url   TEXT,
      sort_order  INTEGER NOT NULL DEFAULT 0,
      active      BOOLEAN NOT NULL DEFAULT TRUE,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE;`;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS price NUMERIC;`;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS unit TEXT NOT NULL DEFAULT 'কেজি';`;
  await sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      key   TEXT PRIMARY KEY,
      value TEXT
    );
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS reviews (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      location    TEXT,
      rating      INTEGER NOT NULL DEFAULT 5,
      text        TEXT NOT NULL,
      sort_order  INTEGER NOT NULL DEFAULT 0,
      active      BOOLEAN NOT NULL DEFAULT TRUE,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS site_branches (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      area        TEXT,
      address     TEXT,
      phone       TEXT,
      sort_order  INTEGER NOT NULL DEFAULT 0,
      active      BOOLEAN NOT NULL DEFAULT TRUE,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;
  await sql`ALTER TABLE site_branches ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION;`;
  await sql`ALTER TABLE site_branches ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION;`;
  await sql`ALTER TABLE site_branches ADD COLUMN IF NOT EXISTS open_time TEXT;`;
  await sql`ALTER TABLE site_branches ADD COLUMN IF NOT EXISTS close_time TEXT;`;
  await seedDefaultProducts();
  await seedExtraProducts();
  await applyPriceList();
  await sql`
    INSERT INTO site_settings (key, value) VALUES ('schema_version', ${SCHEMA_VERSION})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  `;
  schemaReady = true;
}

// সাইটের আদি ৬টা মিষ্টি একবারই ডাটাবেজে ঢোকে, যাতে অ্যাডমিন থেকে এডিট/ডিলিট করা যায়।
// একবার ঢুকলে (বা মালিক ডিলিট করলে) আর ফিরে আসে না — site_settings-এ ফ্ল্যাগ রাখা হয়।
async function seedDefaultProducts() {
  const { rows } = await sql`SELECT value FROM site_settings WHERE key = 'seeded_products'`;
  if (rows.length) return;

  const seeds = [
    ['seed_kanchagolla', 'কাঁচাগোল্লা', 'নারকেল মিষ্টি', 'normal', 'খাঁটি ছানা আর নারকেল দিয়ে তৈরি নরম, রসালো কাঁচাগোল্লা — বিক্রমপুরের ঐতিহ্যবাহী পদ্ধতিতে তৈরি।', '/assets/img/kanchagolla.jpg', 1],
    ['seed_khirsha', 'ক্ষীরসা', 'ঐতিহ্যবাহী', 'special', 'মাটির পাত্রে ধীরে জ্বাল দেওয়া ঘন দুধের বিক্রমপুরের বিখ্যাত ক্ষীরসা — খাঁটি স্বাদের প্রতিচ্ছবি।', '/assets/img/khirsha.jpg', 2],
    ['seed_jilapi', 'জিলাপি', 'গরম-গরম', 'special', 'কুড়মুড়ে আর রসে ভেজা, প্রতিদিন তাজা ভাজা জিলাপি — বিকেলের নাস্তায় ভরসার সঙ্গী।', '/assets/img/jilapi.jpg', 3],
    ['seed_sondesh', 'সন্দেশ', 'সিগনেচার', 'sondesh', 'ছাঁচে গড়া নিখুঁত ছানার সন্দেশ, একাধিক রঙ ও স্বাদে — উৎসব-অনুষ্ঠানের প্রথম পছন্দ।', '/assets/img/sondesh.jpg', 4],
    ['seed_chomchom', 'চমচম', 'ক্লাসিক', 'normal', 'পেস্তা-বাদাম দেওয়া নরম ছানার চমচম, খাঁটি স্বাদে ভরপুর — বাঙালির চিরচেনা প্রিয় মিষ্টি।', '/assets/img/chomchom.jpg', 5],
    ['seed_laddu', 'লাড্ডু', 'উৎসব স্পেশাল', 'laddu', 'বেসন আর খাঁটি ঘি দিয়ে তৈরি ঝুরঝুরে, সুগন্ধি লাড্ডু — উপহার দেওয়ার জন্য আদর্শ।', '/assets/img/laddu.jpg', 6]
  ];
  for (const [id, title, subtitle, category, description, image, order] of seeds) {
    await sql`
      INSERT INTO products (id, title, subtitle, category, description, image_url, sort_order, active, featured)
      VALUES (${id}, ${title}, ${subtitle}, ${category}, ${description}, ${image}, ${order}, TRUE, TRUE)
      ON CONFLICT (id) DO NOTHING
    `;
  }
  await sql`INSERT INTO site_settings (key, value) VALUES ('seeded_products', '1') ON CONFLICT (key) DO NOTHING`;
}

// পরে যোগ হওয়া দোকানের আসল ছবির মিষ্টি — একবারই ঢোকে, অ্যাডমিন মুছে দিলে আর ফিরবে না
async function seedExtraProducts() {
  const { rows } = await sql`SELECT value FROM site_settings WHERE key = 'seeded_products_v2'`;
  if (rows.length) return;
  await sql`
    INSERT INTO products (id, title, subtitle, category, description, image_url, sort_order, active, featured)
    VALUES ('seed_rasmalai', 'রসমালাই', 'জাফরান-পেস্তা', 'special', 'ঘন জাফরানি দুধে ভেজানো নরম ছানার রসমালাই, উপরে পেস্তা-বাদাম — মুখে দিলেই গলে যায়।', '/assets/img/rasmalai.jpg', 7, TRUE, TRUE)
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`INSERT INTO site_settings (key, value) VALUES ('seeded_products_v2', '1') ON CONFLICT (key) DO NOTHING`;
}

// ০৮/১২/২০২৬-এর মূল্য তালিকা — একবারই বসে। একই নামের মিষ্টি আগে থেকে থাকলে শুধু দাম ও একক বদলায়
// (ছবি, বিবরণ ঠিক থাকে), না থাকলে নতুন যোগ হয়। পুরো তালিকা এক কোয়েরিতে যায়।
async function applyPriceList() {
  const { rows } = await sql`SELECT value FROM site_settings WHERE key = 'price_list_2026_12_08'`;
  if (rows.length) return;
  const json = JSON.stringify(PRICE_LIST);
  await sql`
    UPDATE products p SET price = x.price, unit = x.unit
    FROM jsonb_to_recordset(${json}::jsonb) AS x(title text, price numeric, unit text)
    WHERE replace(p.title, ' ', '') = replace(x.title, ' ', '')
  `;
  await sql`
    INSERT INTO products (id, title, category, price, unit, sort_order)
    SELECT x.id, x.title, x.category, x.price, x.unit, x.sort_order
    FROM jsonb_to_recordset(${json}::jsonb) AS x(id text, title text, category text, price numeric, unit text, sort_order integer)
    WHERE NOT EXISTS (SELECT 1 FROM products p WHERE replace(p.title, ' ', '') = replace(x.title, ' ', ''))
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`INSERT INTO site_settings (key, value) VALUES ('price_list_2026_12_08', '1') ON CONFLICT (key) DO NOTHING`;
}

module.exports = { sql, ensureSchema };
