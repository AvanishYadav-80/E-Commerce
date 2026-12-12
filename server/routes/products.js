import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { requireRole } from '../auth.js';
import { computeOfferPricing } from '../pricing.js';

export function formatProductRow(row) {
  let images = [];
  try {
    const parsed = JSON.parse(row.images_json || '[]');
    if (Array.isArray(parsed)) images = parsed.filter(Boolean);
  } catch {
    images = [];
  }

  const pricing = computeOfferPricing({
    mrp: row.mrp,
    offer_type: row.offer_type,
    offer_value: row.offer_value,
  });

  return {
    id: row.id,
    seller_id: row.seller_id,
    seller_name: row.seller_name || '',
    store_name: row.store_name || row.seller_name || '',
    title: row.title,
    description: row.description,
    category: row.category,
    brand: row.brand,
    mrp: pricing.mrp,
    offer_type: row.offer_type,
    offer_value: Number(row.offer_value) || 0,
    offer_label: row.offer_label || '',
    sale_price: pricing.sale_price,
    discount_amount: pricing.discount_amount,
    discount_percent: pricing.discount_percent,
    has_offer: pricing.has_offer,
    stock: Number(row.stock) || 0,
    images,
    rating: Number(row.rating) || 4.4,
    reviews_count: Number(row.reviews_count) || 85,
    delivery_mins: Math.min(20, Math.max(10, Number(row.delivery_mins) || 12)),
    unit_label: row.unit_label || '',
    is_active: Boolean(row.is_active),
    is_featured: Boolean(row.is_featured),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function parseImageUrlsInput(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((u) => String(u).trim()).filter(Boolean);
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed.map((u) => String(u).trim()).filter(Boolean) : [];
      } catch {
        return [];
      }
    }
    return trimmed
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function validateProductPayload(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : 'General';
  const brand = typeof body.brand === 'string' ? body.brand.trim() : '';
  const mrp = Number(body.mrp);
  const offer_type = ['none', 'percent', 'flat'].includes(body.offer_type) ? body.offer_type : 'none';
  const offer_value = offer_type === 'none' ? 0 : Number(body.offer_value) || 0;
  const offer_label = typeof body.offer_label === 'string' ? body.offer_label.trim().slice(0, 40) : '';
  const stock = Math.max(0, Math.floor(Number(body.stock) || 0));
  const rawDelivery = Number(body.delivery_mins);
  const delivery_mins = Number.isFinite(rawDelivery)
    ? Math.min(20, Math.max(10, Math.round(rawDelivery)))
    : 12;
  const unit_label = typeof body.unit_label === 'string' ? body.unit_label.trim().slice(0, 40) : '';
  const is_active = body.is_active === false || body.is_active === 'false' || body.is_active === 0 ? 0 : 1;
  const is_featured = body.is_featured === true || body.is_featured === 'true' || body.is_featured === 1 ? 1 : 0;

  if (title.length < 2) {
    return { error: 'Product title must be at least 2 characters.' };
  }
  if (description.length < 10) {
    return { error: 'Please add a helpful product description (at least 10 characters).' };
  }
  if (!Number.isFinite(mrp) || mrp <= 0) {
    return { error: 'Price (MRP) must be greater than 0.' };
  }
  if (offer_type === 'percent' && (offer_value < 0 || offer_value > 95)) {
    return { error: 'Percentage offer must be between 0% and 95%.' };
  }
  if (offer_type === 'flat' && (offer_value < 0 || offer_value >= mrp)) {
    return { error: 'Flat discount must be smaller than the original MRP.' };
  }

  return {
    data: {
      title,
      description,
      category: category || 'General',
      brand,
      mrp,
      offer_type,
      offer_value,
      offer_label,
      stock,
      delivery_mins,
      unit_label,
      is_active,
      is_featured,
    },
  };
}

export function createProductsRouter(db, uploadsDir) {
  const router = Router();
  fs.mkdirSync(uploadsDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'].includes(ext) ? ext : '.png';
      cb(null, `prod-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${safeExt}`);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 6 },
    fileFilter: (_req, file, cb) => {
      if (file.mimetype && file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files (PNG, JPG, WebP, GIF, SVG) are allowed.'));
      }
    },
  });

  router.get('/live-images', async (req, res) => {
    const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : 'electronics';
    const results = [];

    try {
      const ovRes = await fetch(
        `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=10&mature=false`,
        {
          headers: { 'User-Agent': 'FastKartApp/1.0' },
          signal: AbortSignal.timeout(4000),
        }
      );
      if (ovRes.ok) {
        const ov = await ovRes.json();
        for (const item of ov.results || []) {
          const url = item.thumbnail || item.url;
          if (url) {
            results.push({
              id: `ov-${item.id}`,
              title: item.title || q,
              thumbnail: item.thumbnail || url,
              url: item.thumbnail || url,
              source: item.source || 'Openverse',
            });
          }
        }
      }
    } catch {
      // Ignore network timeout/sandbox failure and try fallback
    }

    if (results.length === 0) {
      const realDir = path.join(uploadsDir, 'seed', 'real');
      const fallbackDir = fs.existsSync(realDir) ? realDir : path.join(uploadsDir, 'seed');
      const prefix = fs.existsSync(realDir) ? '/uploads/seed/real' : '/uploads/seed';
      if (fs.existsSync(fallbackDir)) {
        const files = fs
          .readdirSync(fallbackDir)
          .filter((f) => /\.(webp|jpg|jpeg|png)$/i.test(f));
        for (const file of files) {
          results.push({
            id: `local-${file}`,
            title: file.replace(/\.\w+$/, '').replace(/[-_]/g, ' '),
            thumbnail: `${prefix}/${file}`,
            url: `${prefix}/${file}`,
            source: 'Real Studio Photos',
          });
        }
      }
    }

    res.json({ images: results.slice(0, 12) });
  });

  router.get('/categories', (_req, res) => {
    const rows = db
      .prepare(`
        SELECT category, COUNT(*) AS count
        FROM products
        WHERE is_active = 1
        GROUP BY category
        ORDER BY count DESC, category ASC
      `)
      .all();
    res.json({ categories: rows });
  });

  router.get('/products', (req, res) => {
    const { q = '', category = '', offers = '', sort = 'featured', seller_id = '', max_eta = '' } = req.query;
    const conditions = ['p.is_active = 1'];
    const params = [];

    if (typeof q === 'string' && q.trim()) {
      const like = `%${q.trim()}%`;
      conditions.push('(p.title LIKE ? OR p.description LIKE ? OR p.brand LIKE ? OR p.category LIKE ?)');
      params.push(like, like, like, like);
    }

    if (typeof category === 'string' && category.trim() && category.trim().toLowerCase() !== 'all') {
      conditions.push('p.category = ?');
      params.push(category.trim());
    }

    if (offers === 'true' || offers === '1') {
      conditions.push("p.offer_type != 'none' AND p.offer_value > 0");
    }

    if (max_eta && Number.isFinite(Number(max_eta))) {
      conditions.push('p.delivery_mins <= ?');
      params.push(Number(max_eta));
    }

    if (seller_id && Number.isFinite(Number(seller_id))) {
      conditions.push('p.seller_id = ?');
      params.push(Number(seller_id));
    }

    const sql = `
      SELECT p.*, u.name AS seller_name, u.store_name
      FROM products p
      JOIN users u ON u.id = p.seller_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.is_featured DESC, p.created_at DESC
    `;

    let products = db.prepare(sql).all(...params).map(formatProductRow);

    if (sort === 'price_asc') {
      products.sort((a, b) => a.sale_price - b.sale_price);
    } else if (sort === 'price_desc') {
      products.sort((a, b) => b.sale_price - a.sale_price);
    } else if (sort === 'discount') {
      products.sort((a, b) => b.discount_percent - a.discount_percent || b.discount_amount - a.discount_amount);
    } else if (sort === 'fastest') {
      products.sort((a, b) => a.delivery_mins - b.delivery_mins || b.is_featured - a.is_featured);
    } else if (sort === 'newest') {
      products.sort((a, b) => b.id - a.id);
    }

    res.json({ products });
  });

  router.get('/products/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid product ID.' });

    const row = db
      .prepare(`
        SELECT p.*, u.name AS seller_name, u.store_name
        FROM products p
        JOIN users u ON u.id = p.seller_id
        WHERE p.id = ?
      `)
      .get(id);

    if (!row || (!row.is_active && (!req.user || req.user.id !== row.seller_id))) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    res.json({ product: formatProductRow(row) });
  });

  router.get('/seller/products', requireRole('seller'), (req, res) => {
    const rows = db
      .prepare(`
        SELECT p.*, u.name AS seller_name, u.store_name
        FROM products p
        JOIN users u ON u.id = p.seller_id
        WHERE p.seller_id = ?
        ORDER BY p.created_at DESC, p.id DESC
      `)
      .all(req.user.id);

    res.json({ products: rows.map(formatProductRow) });
  });

  router.post('/products', requireRole('seller'), upload.array('images', 6), (req, res) => {
    const validated = validateProductPayload(req.body || {});
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const uploadedUrls = (req.files || []).map((f) => `/uploads/${f.filename}`);
    const extraUrls = parseImageUrlsInput(req.body.imageUrls);
    const images = [...uploadedUrls, ...extraUrls];

    if (images.length === 0) {
      return res.status(400).json({ error: 'Please upload at least one product image or provide an image URL.' });
    }

    const d = validated.data;
    const result = db
      .prepare(`
        INSERT INTO products (
          seller_id, title, description, category, brand,
          mrp, offer_type, offer_value, offer_label,
          stock, images_json, delivery_mins, unit_label, is_active, is_featured
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        req.user.id,
        d.title,
        d.description,
        d.category,
        d.brand,
        d.mrp,
        d.offer_type,
        d.offer_value,
        d.offer_label,
        d.stock,
        JSON.stringify(images),
        d.delivery_mins,
        d.unit_label,
        d.is_active,
        d.is_featured
      );

    const created = db
      .prepare(`
        SELECT p.*, u.name AS seller_name, u.store_name
        FROM products p
        JOIN users u ON u.id = p.seller_id
        WHERE p.id = ?
      `)
      .get(result.lastInsertRowid);

    return res.status(201).json({ product: formatProductRow(created) });
  });

  router.put('/products/:id', requireRole('seller'), upload.array('images', 6), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid product ID.' });

    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    if (existing.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own listings.' });
    }

    const validated = validateProductPayload(req.body || {});
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const uploadedUrls = (req.files || []).map((f) => `/uploads/${f.filename}`);
    const keptExisting = parseImageUrlsInput(req.body.existingImages);
    const extraUrls = parseImageUrlsInput(req.body.imageUrls);
    let images = [...keptExisting, ...uploadedUrls, ...extraUrls];

    if (images.length === 0) {
      // Fall back to previous images if client didn't pass image fields, else require at least 1
      if (req.body.existingImages === undefined && req.body.imageUrls === undefined && uploadedUrls.length === 0) {
        try {
          images = JSON.parse(existing.images_json || '[]');
        } catch {
          images = [];
        }
      }
    }

    if (images.length === 0) {
      return res.status(400).json({ error: 'Product must have at least one image.' });
    }

    const d = validated.data;
    db.prepare(`
      UPDATE products
      SET title = ?, description = ?, category = ?, brand = ?,
          mrp = ?, offer_type = ?, offer_value = ?, offer_label = ?,
          stock = ?, images_json = ?, delivery_mins = ?, unit_label = ?, is_active = ?, is_featured = ?,
          updated_at = datetime('now')
      WHERE id = ? AND seller_id = ?
    `).run(
      d.title,
      d.description,
      d.category,
      d.brand,
      d.mrp,
      d.offer_type,
      d.offer_value,
      d.offer_label,
      d.stock,
      JSON.stringify(images),
      d.delivery_mins,
      d.unit_label,
      d.is_active,
      d.is_featured,
      id,
      req.user.id
    );

    const updated = db
      .prepare(`
        SELECT p.*, u.name AS seller_name, u.store_name
        FROM products p
        JOIN users u ON u.id = p.seller_id
        WHERE p.id = ?
      `)
      .get(id);

    return res.json({ product: formatProductRow(updated) });
  });

  router.delete('/products/:id', requireRole('seller'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid product ID.' });

    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    if (existing.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only remove your own listings.' });
    }

    const usedInOrder = db.prepare('SELECT COUNT(*) AS cnt FROM order_items WHERE product_id = ?').get(id);
    if (usedInOrder.cnt > 0) {
      db.prepare("UPDATE products SET is_active = 0, updated_at = datetime('now') WHERE id = ?").run(id);
      return res.json({
        archived: true,
        message: 'Listing has past customer orders, so it was archived from the storefront instead of permanently deleted.',
      });
    }

    db.prepare('DELETE FROM products WHERE id = ? AND seller_id = ?').run(id, req.user.id);
    return res.json({ deleted: true, message: 'Product deleted.' });
  });

  return router;
}
