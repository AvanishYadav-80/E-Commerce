import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.js';
import { ensureSeedImages } from './seedAssets.js';

export function createDatabase(
  dbPath = path.resolve(process.cwd(), 'data', 'market.db'),
  uploadsDir = path.resolve(process.cwd(), 'uploads')
) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  ensureSeedImages(uploadsDir);

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('customer', 'seller')),
      store_name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      brand TEXT NOT NULL DEFAULT '',
      mrp REAL NOT NULL,
      offer_type TEXT NOT NULL DEFAULT 'none' CHECK(offer_type IN ('none', 'percent', 'flat')),
      offer_value REAL NOT NULL DEFAULT 0,
      offer_label TEXT NOT NULL DEFAULT '',
      stock INTEGER NOT NULL DEFAULT 0,
      images_json TEXT NOT NULL DEFAULT '[]',
      rating REAL NOT NULL DEFAULT 4.4,
      reviews_count INTEGER NOT NULL DEFAULT 85,
      delivery_mins INTEGER NOT NULL DEFAULT 12,
      unit_label TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      UNIQUE(user_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES users(id),
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'cod',
      subtotal_mrp REAL NOT NULL,
      total_discount REAL NOT NULL,
      delivery_fee REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      eta_minutes INTEGER NOT NULL DEFAULT 15,
      estimated_delivery_at TEXT NOT NULL DEFAULT '',
      delivery_slot TEXT NOT NULL DEFAULT '10-20 Min Express',
      hub_name TEXT NOT NULL DEFAULT '',
      rider_name TEXT NOT NULL DEFAULT '',
      rider_phone TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      seller_id INTEGER NOT NULL REFERENCES users(id),
      product_title TEXT NOT NULL,
      product_image TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL,
      unit_mrp REAL NOT NULL,
      unit_sale_price REAL NOT NULL,
      offer_label TEXT NOT NULL DEFAULT '',
      line_total REAL NOT NULL,
      item_status TEXT NOT NULL DEFAULT 'pending' CHECK(item_status IN ('pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'))
    );
  `);

  migrateQuickCommerceSchema(db);
  seedInitialData(db, uploadsDir);
  upgradeLegacySeedImages(db, uploadsDir);
  seedQuickCommerceEssentials(db, uploadsDir);
  return db;
}

function migrateQuickCommerceSchema(db) {
  const prodCols = new Set(db.prepare('PRAGMA table_info(products)').all().map((c) => c.name));
  if (!prodCols.has('delivery_mins')) {
    db.exec('ALTER TABLE products ADD COLUMN delivery_mins INTEGER NOT NULL DEFAULT 12;');
  }
  if (!prodCols.has('unit_label')) {
    db.exec("ALTER TABLE products ADD COLUMN unit_label TEXT NOT NULL DEFAULT '';");
  }

  const orderCols = new Set(db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name));
  if (!orderCols.has('eta_minutes')) {
    db.exec('ALTER TABLE orders ADD COLUMN eta_minutes INTEGER NOT NULL DEFAULT 15;');
  }
  if (!orderCols.has('estimated_delivery_at')) {
    db.exec("ALTER TABLE orders ADD COLUMN estimated_delivery_at TEXT NOT NULL DEFAULT '';");
  }
  if (!orderCols.has('delivery_slot')) {
    db.exec("ALTER TABLE orders ADD COLUMN delivery_slot TEXT NOT NULL DEFAULT '10-20 Min Express';");
  }
  if (!orderCols.has('hub_name')) {
    db.exec("ALTER TABLE orders ADD COLUMN hub_name TEXT NOT NULL DEFAULT '';");
  }
  if (!orderCols.has('rider_name')) {
    db.exec("ALTER TABLE orders ADD COLUMN rider_name TEXT NOT NULL DEFAULT '';");
  }
  if (!orderCols.has('rider_phone')) {
    db.exec("ALTER TABLE orders ADD COLUMN rider_phone TEXT NOT NULL DEFAULT '';");
  }
}

function pickRealOrFallback(uploadsDir, preferredFile, fallbackSvg) {
  const realPath = path.join(uploadsDir, 'seed', 'real', preferredFile);
  if (fs.existsSync(realPath)) return `/uploads/seed/real/${preferredFile}`;
  const full = path.join(uploadsDir, 'seed', preferredFile);
  if (fs.existsSync(full)) return `/uploads/seed/${preferredFile}`;
  return `/uploads/seed/${fallbackSvg}`;
}

function upgradeLegacySeedImages(db, uploadsDir) {
  const upgrades = [
    ['Apple iPhone 13 Pro (Graphite, 256 GB)', 'Apple iPhone 13 Pro (Graphite, 256 GB)', [pickRealOrFallback(uploadsDir, 'phone.jpg', 'headphones.svg')]],
    ['Apple MacBook Pro 14-inch M3 (Space Grey, 16GB/512GB)', 'Apple MacBook Pro 14-inch M3 (Space Grey, 16GB/512GB)', [pickRealOrFallback(uploadsDir, 'laptop.jpg', 'keyboard.svg')]],
    ['Apple AirPods Pro (2nd Gen) Active Noise Cancellation', 'Sennheiser Studio Wireless Over-Ear Headphones', [pickRealOrFallback(uploadsDir, 'headphones.jpg', 'headphones.svg')]],
    ['Kinetix Pro 75% Compact Mechanical Keyboard', 'Kinetix Pro 75% Compact Mechanical Keyboard', [pickRealOrFallback(uploadsDir, 'keyboard.jpg', 'keyboard.svg')]],
    ['Longines Master Collection Chronograph Analog Watch', 'Timex Indiglo Chronograph Analog Watch', [pickRealOrFallback(uploadsDir, 'watch.jpg', 'watch.svg')]],
    ['Nike Air Jordan 1 Mid High-Top Sneakers (Red & Black)', 'Nike Air Max 90 Running Sneakers (Blue & White)', [pickRealOrFallback(uploadsDir, 'sneakers.jpg', 'sneakers.svg')]],
    ['Amazon Echo Plus Smart Speaker with Built-in Zigbee Hub', 'Amazon Echo Dot Smart Speaker with Alexa', [pickRealOrFallback(uploadsDir, 'speaker.jpg', 'lamp.svg')]],
    ['Polarized UV400 Classic Wayfarer Sunglasses (Matte Black)', 'Ray-Ban Classic Aviator Polarized Sunglasses', [pickRealOrFallback(uploadsDir, 'sunglasses.jpg', 'backpack.svg')]],
    ['Sapphire Structured Tote Handbag with Laptop Sleeve', 'Cognac Full-Grain Leather Buckle Barrel Handbag', [pickRealOrFallback(uploadsDir, 'handbag.jpg', 'backpack.svg')]],
    ['AeroBrew Double-Wall Insulated Coffee Tumbler (450 ml)', 'Double-Wall Insulated Travel Coffee Tumbler (450 ml)', [pickRealOrFallback(uploadsDir, 'tumbler.jpg', 'kettle.svg')]],
  ];

  const updateProd = db.prepare(
    "UPDATE products SET title = ?, images_json = ? WHERE title = ? AND images_json LIKE '%/uploads/seed/%' AND images_json NOT LIKE '%/uploads/seed/real/%'"
  );
  for (const [oldTitle, newTitle, imgs] of upgrades) {
    updateProd.run(newTitle, JSON.stringify(imgs), oldTitle);
  }
  db.prepare(
    "UPDATE order_items SET product_title = ?, product_image = ? WHERE product_title = ? AND product_image LIKE '%/uploads/seed/%' AND product_image NOT LIKE '%/uploads/seed/real/%'"
  ).run(
    'Sennheiser Studio Wireless Over-Ear Headphones',
    pickRealOrFallback(uploadsDir, 'headphones.jpg', 'headphones.svg'),
    'Apple AirPods Pro (2nd Gen) Active Noise Cancellation'
  );
  db.prepare("UPDATE orders SET order_number = 'FST-2026-1001' WHERE order_number = 'FLK-2026-1001'").run();
}

function seedInitialData(db, uploadsDir) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (existing.count > 0) return;

  const insertUser = db.prepare(`
    INSERT INTO users (name, phone, password_hash, role, store_name)
    VALUES (?, ?, ?, ?, ?)
  `);

  const cx = insertUser.run('Aarav Sharma', '9876543210', hashPassword('password123'), 'customer', '');
  const seller1 = insertUser.run('SuperComNet Retail', '9999988888', hashPassword('seller123'), 'seller', 'SuperComNet');
  const seller2 = insertUser.run('RetailNet India', '9888877777', hashPassword('seller123'), 'seller', 'RetailNet');

  const insertProduct = db.prepare(`
    INSERT INTO products (
      seller_id, title, description, category, brand,
      mrp, offer_type, offer_value, offer_label,
      stock, images_json, rating, reviews_count, delivery_mins, unit_label, is_active, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  const demoProducts = [
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Apple iPhone 13 Pro (Graphite, 256 GB)',
      description: '6.1-inch Super Retina XDR display with ProMotion, A15 Bionic chip, Pro 12MP triple-camera system with Cinematic mode, and Ceramic Shield.',
      category: 'Mobiles',
      brand: 'Apple',
      mrp: 119900,
      offer_type: 'percent',
      offer_value: 18,
      offer_label: 'Express Tech Deal',
      stock: 12,
      images: [pickRealOrFallback(uploadsDir, 'phone.jpg', 'headphones.svg')],
      rating: 4.7,
      reviews_count: 4280,
      delivery_mins: 16,
      unit_label: '256 GB',
      featured: 1,
    },
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Apple MacBook Pro 14-inch M3 (Space Grey, 16GB/512GB)',
      description: 'Liquid Retina XDR display, blazing fast Apple Silicon performance, up to 18 hours battery life, MagSafe 3, and studio-quality mics.',
      category: 'Electronics',
      brand: 'Apple',
      mrp: 169900,
      offer_type: 'flat',
      offer_value: 15000,
      offer_label: 'Bank Offer ₹15,000 Off',
      stock: 7,
      images: [pickRealOrFallback(uploadsDir, 'laptop.jpg', 'keyboard.svg')],
      rating: 4.8,
      reviews_count: 1540,
      delivery_mins: 18,
      unit_label: '16GB / 512GB',
      featured: 1,
    },
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Sennheiser Studio Wireless Over-Ear Headphones',
      description: 'Hi-fi wireless over-ear headphones with charging dock, rich acoustic clarity, plush velour earpads, and long-range studio transmission.',
      category: 'Audio',
      brand: 'Sennheiser',
      mrp: 24900,
      offer_type: 'percent',
      offer_value: 20,
      offer_label: 'Hot Deal',
      stock: 25,
      images: [pickRealOrFallback(uploadsDir, 'headphones.jpg', 'headphones.svg')],
      rating: 4.6,
      reviews_count: 8920,
      delivery_mins: 14,
      unit_label: '1 unit',
      featured: 1,
    },
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Kinetix Pro 75% Compact Mechanical Keyboard',
      description: 'Tactile mechanical switches with compact 84-key layout, durable PBT keycaps, braided USB-C cable, and anti-ghosting N-key rollover.',
      category: 'Electronics',
      brand: 'Kinetix',
      mrp: 5999,
      offer_type: 'flat',
      offer_value: 1500,
      offer_label: 'Save ₹1,500',
      stock: 22,
      images: [pickRealOrFallback(uploadsDir, 'keyboard.jpg', 'keyboard.svg')],
      rating: 4.5,
      reviews_count: 642,
      delivery_mins: 15,
      unit_label: '84 Keys',
      featured: 1,
    },
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Timex Indiglo Chronograph Analog Watch',
      description: 'Precision analog chronograph movement with mineral crystal glass, brushed steel bezel, compass markings, and 100m water resistance.',
      category: 'Watches',
      brand: 'Timex',
      mrp: 14999,
      offer_type: 'percent',
      offer_value: 25,
      offer_label: 'Super Saver 25%',
      stock: 9,
      images: [pickRealOrFallback(uploadsDir, 'watch.jpg', 'watch.svg')],
      rating: 4.6,
      reviews_count: 319,
      delivery_mins: 17,
      unit_label: '42 mm',
      featured: 1,
    },
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Nike Air Max 90 Running Sneakers (Blue & White)',
      description: 'Breathable mesh & leather upper with visible Max Air heel cushioning unit and waffle rubber outsole for crisp everyday street traction.',
      category: 'Footwear',
      brand: 'Nike',
      mrp: 11495,
      offer_type: 'percent',
      offer_value: 15,
      offer_label: '15% Off Today',
      stock: 16,
      images: [pickRealOrFallback(uploadsDir, 'sneakers.jpg', 'sneakers.svg')],
      rating: 4.5,
      reviews_count: 2145,
      delivery_mins: 19,
      unit_label: '1 pair',
      featured: 1,
    },
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Amazon Echo Dot Smart Speaker with Alexa',
      description: '360-degree crisp vocal audio with far-field voice recognition, fabric acoustic wrap, and built-in smart home control.',
      category: 'Audio',
      brand: 'Amazon',
      mrp: 5499,
      offer_type: 'percent',
      offer_value: 30,
      offer_label: 'Flash Sale',
      stock: 19,
      images: [pickRealOrFallback(uploadsDir, 'speaker.jpg', 'lamp.svg')],
      rating: 4.4,
      reviews_count: 5410,
      delivery_mins: 13,
      unit_label: '5th Gen',
      featured: 0,
    },
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Ray-Ban Classic Aviator Polarized Sunglasses',
      description: 'Iconic metal aviator frame with polarized UV400 lenses blocking 100% UVA/UVB rays and anti-glare coating.',
      category: 'Fashion',
      brand: 'Ray-Ban',
      mrp: 6990,
      offer_type: 'flat',
      offer_value: 1200,
      offer_label: 'Save ₹1,200',
      stock: 35,
      images: [pickRealOrFallback(uploadsDir, 'sunglasses.jpg', 'backpack.svg')],
      rating: 4.5,
      reviews_count: 1180,
      delivery_mins: 16,
      unit_label: 'Standard Fit',
      featured: 0,
    },
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Cognac Full-Grain Leather Buckle Barrel Handbag',
      description: 'Handcrafted pebbled leather duffle handbag with dark contrast straps, brushed steel hardware, and spacious zipped interior.',
      category: 'Fashion',
      brand: 'Lavie Luxe',
      mrp: 4999,
      offer_type: 'percent',
      offer_value: 30,
      offer_label: 'Festive Offer',
      stock: 20,
      images: [pickRealOrFallback(uploadsDir, 'handbag.jpg', 'backpack.svg')],
      rating: 4.4,
      reviews_count: 740,
      delivery_mins: 18,
      unit_label: '1 unit',
      featured: 0,
    },
    {
      seller_id: seller1.lastInsertRowid,
      title: 'Double-Wall Insulated Travel Coffee Tumbler (450 ml)',
      description: 'Vacuum-insulated travel tumbler with spill-resistant sip lid keeping beverages piping hot for 6 hours or chilled for 12 hours.',
      category: 'Home & Kitchen',
      brand: 'AeroBrew',
      mrp: 1299,
      offer_type: 'none',
      offer_value: 0,
      offer_label: '',
      stock: 42,
      images: [pickRealOrFallback(uploadsDir, 'tumbler.jpg', 'kettle.svg')],
      rating: 4.3,
      reviews_count: 410,
      delivery_mins: 11,
      unit_label: '450 ml',
      featured: 0,
    },
  ];

  for (const p of demoProducts) {
    insertProduct.run(
      p.seller_id,
      p.title,
      p.description,
      p.category,
      p.brand,
      p.mrp,
      p.offer_type,
      p.offer_value,
      p.offer_label,
      p.stock,
      JSON.stringify(p.images),
      p.rating,
      p.reviews_count,
      p.delivery_mins,
      p.unit_label,
      p.featured
    );
  }

  // Seed one initial customer order in Rupees with live quick-commerce ETA
  const orderNum = 'FST-2026-1001';
  const etaMins = 14;
  const estAt = new Date(Date.now() + etaMins * 60 * 1000).toISOString();
  const ordRes = db
    .prepare(`
      INSERT INTO orders (
        order_number, customer_id, customer_name, customer_phone,
        shipping_address, city, postal_code, payment_method,
        subtotal_mrp, total_discount, delivery_fee, total_amount,
        eta_minutes, estimated_delivery_at, delivery_slot, hub_name, rider_name, rider_phone, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      orderNum,
      cx.lastInsertRowid,
      'Aarav Sharma',
      '9876543210',
      '42 Residency Road, Indiranagar',
      'Bengaluru',
      '560038',
      'upi',
      24900,
      4980,
      0,
      19920,
      etaMins,
      estAt,
      '10-20 Min Express',
      'Indiranagar Dark Store (0.8 km)',
      'Vikram Rao',
      '9845011223',
      'confirmed'
    );

  db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, seller_id, product_title, product_image,
      quantity, unit_mrp, unit_sale_price, offer_label, line_total, item_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    ordRes.lastInsertRowid,
    3,
    seller1.lastInsertRowid,
    'Sennheiser Studio Wireless Over-Ear Headphones',
    pickRealOrFallback(uploadsDir, 'headphones.jpg', 'headphones.svg'),
    1,
    24900,
    19920,
    'Hot Deal',
    19920,
    'confirmed'
  );
}

function seedQuickCommerceEssentials(db, uploadsDir) {
  const seller =
    db.prepare("SELECT id FROM users WHERE phone = '9999988888' AND role = 'seller'").get() ||
    db.prepare("SELECT id FROM users WHERE role = 'seller' ORDER BY id ASC LIMIT 1").get() ||
    db.prepare('SELECT id FROM users ORDER BY id ASC LIMIT 1').get();
  if (!seller) return;

  // Unify seeded demo catalog under Demo Seller (SuperComNet) so all storefront demo orders appear in Seller Hub
  const legacySeller = db.prepare("SELECT id FROM users WHERE phone = '9888877777' AND role = 'seller'").get();
  if (legacySeller && legacySeller.id !== seller.id) {
    db.prepare('UPDATE products SET seller_id = ? WHERE seller_id = ?').run(seller.id, legacySeller.id);
    db.prepare('UPDATE order_items SET seller_id = ? WHERE seller_id = ?').run(seller.id, legacySeller.id);
  }

  // Ensure existing seeded products have distinct realistic 10-20 min ETAs & unit labels
  const existingEtas = [
    ['Apple iPhone 13 Pro (Graphite, 256 GB)', 16, '256 GB'],
    ['Apple MacBook Pro 14-inch M3 (Space Grey, 16GB/512GB)', 18, '16GB / 512GB'],
    ['Sennheiser Studio Wireless Over-Ear Headphones', 14, '1 unit'],
    ['Kinetix Pro 75% Compact Mechanical Keyboard', 15, '84 Keys'],
    ['Timex Indiglo Chronograph Analog Watch', 17, '42 mm'],
    ['Nike Air Max 90 Running Sneakers (Blue & White)', 19, '1 pair'],
    ['Amazon Echo Dot Smart Speaker with Alexa', 13, '5th Gen'],
    ['Ray-Ban Classic Aviator Polarized Sunglasses', 16, 'Standard Fit'],
    ['Cognac Full-Grain Leather Buckle Barrel Handbag', 18, '1 unit'],
    ['Double-Wall Insulated Travel Coffee Tumbler (450 ml)', 11, '450 ml'],
  ];
  const patchEta = db.prepare(
    "UPDATE products SET delivery_mins = ?, unit_label = ? WHERE title = ? AND (unit_label = '' OR delivery_mins = 12)"
  );
  for (const [title, mins, unit] of existingEtas) {
    patchEta.run(mins, unit, title);
  }

  const essentials = [
    {
      title: 'Farm-Fresh A2 Gir Cow Full Cream Milk',
      description: 'Chilled, preservative-free A2 whole milk delivered straight from temperature-controlled dark store chillers in 10 minutes.',
      category: 'Dairy & Breakfast',
      brand: 'Country Delight',
      mrp: 95,
      offer_type: 'flat',
      offer_value: 10,
      offer_label: 'Morning Fresh',
      stock: 65,
      images: [pickRealOrFallback(uploadsDir, 'milk.jpg', 'milk.svg')],
      rating: 4.8,
      reviews_count: 1840,
      delivery_mins: 10,
      unit_label: '1 Litre',
      featured: 1,
    },
    {
      title: 'Imported Hass Avocados (Ready to Eat)',
      description: 'Creamy, hand-sorted ripe Hass avocados ideal for toast, guacamole, and salads. Cold-chain stored for peak freshness.',
      category: 'Fresh Produce',
      brand: 'FreshHarvest',
      mrp: 299,
      offer_type: 'percent',
      offer_value: 20,
      offer_label: '10-Min Harvest',
      stock: 40,
      images: [pickRealOrFallback(uploadsDir, 'avocado.jpg', 'avocado.svg')],
      rating: 4.7,
      reviews_count: 920,
      delivery_mins: 10,
      unit_label: '2 pcs (350 g)',
      featured: 1,
    },
    {
      title: 'Blue Tokai Chilled Vietnamese Cold Brew',
      description: 'Slow-steeped 100% Arabica cold brew bottle ready to pour over ice for an instant afternoon caffeine boost.',
      category: 'Beverages',
      brand: 'Blue Tokai',
      mrp: 160,
      offer_type: 'percent',
      offer_value: 15,
      offer_label: 'Chilled Delivery',
      stock: 50,
      images: [pickRealOrFallback(uploadsDir, 'coffee-pack.jpg', 'coffee-pack.svg')],
      rating: 4.8,
      reviews_count: 1320,
      delivery_mins: 11,
      unit_label: '250 ml',
      featured: 1,
    },
    {
      title: 'Kettle Cooked Himalayan Pink Salt Potato Crisps',
      description: 'Thick-cut crunchy kettle chips cooked in sunflower oil with mineral-rich Himalayan pink salt.',
      category: 'Snacks & Munchies',
      brand: 'CrispCraft',
      mrp: 120,
      offer_type: 'flat',
      offer_value: 20,
      offer_label: 'Snack Rush',
      stock: 80,
      images: [pickRealOrFallback(uploadsDir, 'snacks.jpg', 'snacks.svg')],
      rating: 4.6,
      reviews_count: 2450,
      delivery_mins: 10,
      unit_label: '150 g Pack',
      featured: 0,
    },
    {
      title: 'Anker 65W GaN Dual USB-C Fast Wall Charger',
      description: 'Ultra-compact PowerIQ 3.0 GaN fast adapter capable of charging laptops, tablets, and phones simultaneously.',
      category: 'Electronics',
      brand: 'Anker',
      mrp: 3499,
      offer_type: 'percent',
      offer_value: 25,
      offer_label: '12-Min Tech',
      stock: 28,
      images: [pickRealOrFallback(uploadsDir, 'charger.jpg', 'charger.svg')],
      rating: 4.8,
      reviews_count: 3110,
      delivery_mins: 12,
      unit_label: '65W Adapter',
      featured: 1,
    },
    {
      title: 'Botanical Aloe & Tea Tree Hydrating Hand Wash',
      description: 'pH-balanced gentle foaming cleanser enriched with organic aloe vera and essential oils for daily hygiene.',
      category: 'Personal Care',
      brand: 'PureRoot',
      mrp: 249,
      offer_type: 'percent',
      offer_value: 20,
      offer_label: 'Daily Essential',
      stock: 55,
      images: [pickRealOrFallback(uploadsDir, 'personal-care.jpg', 'personal-care.svg')],
      rating: 4.5,
      reviews_count: 680,
      delivery_mins: 11,
      unit_label: '300 ml Pump',
      featured: 0,
    },
  ];

  const checkExists = db.prepare('SELECT id, images_json FROM products WHERE title = ?');
  const updateProdImg = db.prepare('UPDATE products SET images_json = ? WHERE id = ?');
  const updateOrderImg = db.prepare('UPDATE order_items SET product_image = ? WHERE product_title = ? AND product_image LIKE ?');
  const insertEssential = db.prepare(`
    INSERT INTO products (
      seller_id, title, description, category, brand,
      mrp, offer_type, offer_value, offer_label,
      stock, images_json, rating, reviews_count, delivery_mins, unit_label, is_active, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  for (const item of essentials) {
    const existing = checkExists.get(item.title);
    if (!existing) {
      insertEssential.run(
        seller.id,
        item.title,
        item.description,
        item.category,
        item.brand,
        item.mrp,
        item.offer_type,
        item.offer_value,
        item.offer_label,
        item.stock,
        JSON.stringify(item.images),
        item.rating,
        item.reviews_count,
        item.delivery_mins,
        item.unit_label,
        item.featured
      );
    } else if (existing.images_json.includes('.svg')) {
      updateProdImg.run(JSON.stringify(item.images), existing.id);
    }
    if (item.images[0] && !item.images[0].endsWith('.svg')) {
      updateOrderImg.run(item.images[0], item.title, '%.svg');
    }
  }
}
