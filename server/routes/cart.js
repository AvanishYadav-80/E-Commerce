import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { formatProductRow } from './products.js';

function getCartSnapshot(db, userId) {
  const rows = db
    .prepare(`
      SELECT c.quantity AS cart_quantity, p.*, u.name AS seller_name, u.store_name
      FROM cart_items c
      JOIN products p ON p.id = c.product_id
      JOIN users u ON u.id = p.seller_id
      WHERE c.user_id = ? AND p.is_active = 1
      ORDER BY c.id DESC
    `)
    .all(userId);

  const items = rows.map((r) => {
    const product = formatProductRow(r);
    const quantity = Math.min(r.cart_quantity, Math.max(1, product.stock));
    return {
      product_id: product.id,
      quantity,
      product,
    };
  });

  return items;
}

export function createCartRouter(db) {
  const router = Router();

  router.get('/cart', requireAuth, (req, res) => {
    res.json({ items: getCartSnapshot(db, req.user.id) });
  });

  router.post('/cart', requireAuth, (req, res) => {
    const productId = Number(req.body?.product_id);
    const qtyToAdd = Math.max(1, Math.floor(Number(req.body?.quantity) || 1));
    if (!Number.isFinite(productId)) {
      return res.status(400).json({ error: 'Valid product_id is required.' });
    }

    const product = db.prepare('SELECT id, stock, is_active FROM products WHERE id = ?').get(productId);
    if (!product || !product.is_active) {
      return res.status(404).json({ error: 'Product is not available.' });
    }
    if (product.stock < 1) {
      return res.status(400).json({ error: 'Product is currently out of stock.' });
    }

    const existing = db
      .prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?')
      .get(req.user.id, productId);

    const nextQty = Math.min(product.stock, (existing ? existing.quantity : 0) + qtyToAdd);
    if (existing) {
      db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?').run(
        nextQty,
        req.user.id,
        productId
      );
    } else {
      db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)').run(
        req.user.id,
        productId,
        nextQty
      );
    }

    res.json({ items: getCartSnapshot(db, req.user.id) });
  });

  router.put('/cart/:productId', requireAuth, (req, res) => {
    const productId = Number(req.params.productId);
    const quantity = Math.floor(Number(req.body?.quantity) || 0);
    if (!Number.isFinite(productId)) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }

    if (quantity <= 0) {
      db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(req.user.id, productId);
      return res.json({ items: getCartSnapshot(db, req.user.id) });
    }

    const product = db.prepare('SELECT id, stock, is_active FROM products WHERE id = ?').get(productId);
    if (!product || !product.is_active) {
      db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(req.user.id, productId);
      return res.status(404).json({ error: 'Product is no longer available.' });
    }

    const clamped = Math.min(Math.max(1, quantity), Math.max(1, product.stock));
    db.prepare(`
      INSERT INTO cart_items (user_id, product_id, quantity)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = excluded.quantity
    `).run(req.user.id, productId, clamped);

    res.json({ items: getCartSnapshot(db, req.user.id) });
  });

  router.delete('/cart/:productId', requireAuth, (req, res) => {
    const productId = Number(req.params.productId);
    db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(req.user.id, productId);
    res.json({ items: getCartSnapshot(db, req.user.id) });
  });

  router.post('/cart/sync', requireAuth, (req, res) => {
    const incoming = Array.isArray(req.body?.items) ? req.body.items : [];
    for (const entry of incoming) {
      const productId = Number(entry?.product_id);
      const qty = Math.max(1, Math.floor(Number(entry?.quantity) || 1));
      if (!Number.isFinite(productId)) continue;
      const product = db.prepare('SELECT id, stock, is_active FROM products WHERE id = ?').get(productId);
      if (!product || !product.is_active || product.stock < 1) continue;

      const existing = db
        .prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?')
        .get(req.user.id, productId);

      const merged = Math.min(product.stock, Math.max(existing ? existing.quantity : 0, qty));
      if (existing) {
        db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?').run(
          merged,
          req.user.id,
          productId
        );
      } else {
        db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)').run(
          req.user.id,
          productId,
          merged
        );
      }
    }
    res.json({ items: getCartSnapshot(db, req.user.id) });
  });

  return router;
}
