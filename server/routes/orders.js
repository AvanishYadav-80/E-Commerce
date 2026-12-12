import crypto from 'node:crypto';
import { Router } from 'express';
import { normalizePhone, requireAuth, requireRole } from '../auth.js';
import { computeOfferPricing, roundMoney } from '../pricing.js';

const VALID_STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];

const EXPRESS_RIDERS = [
  { name: 'Vikram Rao', phone: '9845011223' },
  { name: 'Arjun Nair', phone: '9845022334' },
  { name: 'Karthik Gowda', phone: '9845033445' },
  { name: 'Rohan Deshmukh', phone: '9845044556' },
  { name: 'Sandeep Verma', phone: '9845055667' },
];

function computeAggregateOrderStatus(statuses) {
  if (statuses.length === 0) return 'pending';
  if (statuses.every((s) => s === 'cancelled')) return 'cancelled';
  const active = statuses.filter((s) => s !== 'cancelled');
  if (active.every((s) => s === 'delivered')) return 'delivered';
  if (active.every((s) => s === 'shipped' || s === 'delivered')) return 'shipped';
  if (active.every((s) => s === 'packed' || s === 'shipped' || s === 'delivered')) return 'packed';
  if (active.some((s) => s !== 'pending')) return 'confirmed';
  return 'pending';
}

export function createOrdersRouter(db) {
  const router = Router();

  router.get('/orders', requireAuth, (req, res) => {
    const orders = db
      .prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC, id DESC')
      .all(req.user.id);

    const getItems = db.prepare(`
      SELECT oi.*, u.store_name, u.name AS seller_name
      FROM order_items oi
      JOIN users u ON u.id = oi.seller_id
      WHERE oi.order_id = ?
      ORDER BY oi.id ASC
    `);

    const enriched = orders.map((order) => ({
      ...order,
      items: getItems.all(order.id),
    }));

    res.json({ orders: enriched });
  });

  router.post('/orders', requireAuth, (req, res) => {
    const {
      customer_name,
      customer_phone,
      shipping_address,
      city,
      postal_code,
      payment_method = 'cod',
      hub_name,
      delivery_slot,
      items: directItems,
    } = req.body || {};

    const cleanName = typeof customer_name === 'string' && customer_name.trim() ? customer_name.trim() : req.user.name;
    const cleanPhone = normalizePhone(customer_phone || req.user.phone);
    const cleanAddress = typeof shipping_address === 'string' ? shipping_address.trim() : '';
    const cleanCity = typeof city === 'string' ? city.trim() : '';
    const cleanPostal = typeof postal_code === 'string' ? postal_code.trim() : '';
    const cleanPayment = ['cod', 'upi', 'card'].includes(payment_method) ? payment_method : 'cod';

    if (!cleanPhone) {
      return res.status(400).json({ error: 'Please provide a valid contact phone number.' });
    }
    if (cleanAddress.length < 5 || cleanCity.length < 2 || cleanPostal.length < 3) {
      return res.status(400).json({ error: 'Please fill in your complete shipping address, city, and postal code.' });
    }

    let requestedLines = [];
    const usingCart = !Array.isArray(directItems) || directItems.length === 0;
    if (usingCart) {
      requestedLines = db
        .prepare('SELECT product_id, quantity FROM cart_items WHERE user_id = ?')
        .all(req.user.id);
    } else {
      requestedLines = directItems.map((i) => ({
        product_id: Number(i.product_id),
        quantity: Math.max(1, Math.floor(Number(i.quantity) || 1)),
      }));
    }

    if (requestedLines.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty. Add items before placing an order.' });
    }

    try {
      db.exec('BEGIN IMMEDIATE;');

      let subtotalMrp = 0;
      let subtotalSale = 0;
      let maxDeliveryMins = 10;
      const preparedItems = [];

      for (const line of requestedLines) {
        const product = db.prepare('SELECT * FROM products WHERE id = ?').get(line.product_id);
        if (!product || !product.is_active) {
          throw new Error(`One of the items in your cart is no longer available.`);
        }
        if (product.stock < line.quantity) {
          throw new Error(`Only ${product.stock} left in stock for "${product.title}".`);
        }

        const itemEta = Math.min(20, Math.max(10, Number(product.delivery_mins) || 12));
        if (itemEta > maxDeliveryMins) {
          maxDeliveryMins = itemEta;
        }

        const pricing = computeOfferPricing({
          mrp: product.mrp,
          offer_type: product.offer_type,
          offer_value: product.offer_value,
        });

        let images = [];
        try {
          images = JSON.parse(product.images_json || '[]');
        } catch {
          images = [];
        }

        const lineMrp = roundMoney(pricing.mrp * line.quantity);
        const lineSale = roundMoney(pricing.sale_price * line.quantity);
        subtotalMrp = roundMoney(subtotalMrp + lineMrp);
        subtotalSale = roundMoney(subtotalSale + lineSale);

        const computedLabel =
          product.offer_label ||
          (pricing.has_offer
            ? product.offer_type === 'percent'
              ? `${pricing.discount_percent}% OFF`
              : `₹${pricing.discount_amount} OFF`
            : '');

        preparedItems.push({
          product_id: product.id,
          seller_id: product.seller_id,
          product_title: product.title,
          product_image: images[0] || '',
          quantity: line.quantity,
          unit_mrp: pricing.mrp,
          unit_sale_price: pricing.sale_price,
          offer_label: computedLabel,
          line_total: lineSale,
        });

        db.prepare("UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?").run(
          line.quantity,
          product.id
        );
      }

      const totalDiscount = roundMoney(Math.max(0, subtotalMrp - subtotalSale));
      const deliveryFee = subtotalSale >= 199 ? 0 : 25;
      const totalAmount = roundMoney(subtotalSale + deliveryFee);
      const orderNumber = `FST-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
      const etaMinutes = Math.min(20, Math.max(10, maxDeliveryMins));
      const estimatedDeliveryAt = new Date(Date.now() + etaMinutes * 60 * 1000).toISOString();
      const resolvedHub =
        typeof hub_name === 'string' && hub_name.trim()
          ? hub_name.trim().slice(0, 80)
          : `${cleanCity} Dark Store`;
      const resolvedSlot =
        typeof delivery_slot === 'string' && delivery_slot.trim()
          ? delivery_slot.trim().slice(0, 60)
          : `${etaMinutes} Mins Express`;
      const rider = EXPRESS_RIDERS[crypto.randomInt(0, EXPRESS_RIDERS.length)];

      const orderRes = db
        .prepare(`
          INSERT INTO orders (
            order_number, customer_id, customer_name, customer_phone,
            shipping_address, city, postal_code, payment_method,
            subtotal_mrp, total_discount, delivery_fee, total_amount,
            eta_minutes, estimated_delivery_at, delivery_slot, hub_name, rider_name, rider_phone, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
        `)
        .run(
          orderNumber,
          req.user.id,
          cleanName,
          cleanPhone,
          cleanAddress,
          cleanCity,
          cleanPostal,
          cleanPayment,
          subtotalMrp,
          totalDiscount,
          deliveryFee,
          totalAmount,
          etaMinutes,
          estimatedDeliveryAt,
          resolvedSlot,
          resolvedHub,
          rider.name,
          rider.phone
        );

      const insertItem = db.prepare(`
        INSERT INTO order_items (
          order_id, product_id, seller_id, product_title, product_image,
          quantity, unit_mrp, unit_sale_price, offer_label, line_total, item_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      `);

      for (const item of preparedItems) {
        insertItem.run(
          orderRes.lastInsertRowid,
          item.product_id,
          item.seller_id,
          item.product_title,
          item.product_image,
          item.quantity,
          item.unit_mrp,
          item.unit_sale_price,
          item.offer_label,
          item.line_total
        );
      }

      if (usingCart) {
        db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
      }

      db.exec('COMMIT;');

      const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderRes.lastInsertRowid);
      const createdItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderRes.lastInsertRowid);

      return res.status(201).json({
        order: {
          ...createdOrder,
          items: createdItems,
        },
      });
    } catch (err) {
      try {
        db.exec('ROLLBACK;');
      } catch {
        // ignore rollback error
      }
      return res.status(400).json({ error: err.message || 'Unable to place order.' });
    }
  });

  router.post('/orders/:id/cancel', requireAuth, (req, res) => {
    const orderId = Number(req.params.id);
    if (!Number.isFinite(orderId)) return res.status(400).json({ error: 'Invalid order ID.' });

    const order = db.prepare('SELECT * FROM orders WHERE id = ? AND customer_id = ?').get(orderId, req.user.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({ error: `Cannot cancel an order that is already ${order.status}.` });
    }

    try {
      db.exec('BEGIN IMMEDIATE;');
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
      for (const item of items) {
        if (item.item_status !== 'cancelled') {
          db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(item.quantity, item.product_id);
        }
      }
      db.prepare("UPDATE order_items SET item_status = 'cancelled' WHERE order_id = ?").run(orderId);
      db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(orderId);
      db.exec('COMMIT;');

      const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const updatedItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
      return res.json({ order: { ...updated, items: updatedItems } });
    } catch (err) {
      try {
        db.exec('ROLLBACK;');
      } catch {
        // ignore
      }
      return res.status(500).json({ error: err.message || 'Failed to cancel order.' });
    }
  });

  router.get('/seller/orders', requireRole('seller'), (req, res) => {
    const orderRows = db
      .prepare(`
        SELECT DISTINCT o.*
        FROM orders o
        JOIN order_items oi ON oi.order_id = o.id
        WHERE oi.seller_id = ?
        ORDER BY o.created_at DESC, o.id DESC
      `)
      .all(req.user.id);

    const getSellerItems = db.prepare(`
      SELECT * FROM order_items
      WHERE order_id = ? AND seller_id = ?
      ORDER BY id ASC
    `);

    const orders = orderRows.map((o) => {
      const items = getSellerItems.all(o.id, req.user.id);
      const sellerTotal = roundMoney(items.reduce((sum, i) => sum + Number(i.line_total || 0), 0));
      const sellerStatus = computeAggregateOrderStatus(items.map((i) => i.item_status));
      return {
        ...o,
        seller_total: sellerTotal,
        seller_status: sellerStatus,
        items,
      };
    });

    const stats = db
      .prepare(`
        SELECT
          COUNT(DISTINCT CASE WHEN oi.item_status != 'cancelled' THEN o.id END) AS active_orders,
          COALESCE(SUM(CASE WHEN oi.item_status != 'cancelled' THEN oi.line_total ELSE 0 END), 0) AS total_revenue,
          COALESCE(SUM(CASE WHEN oi.item_status != 'cancelled' THEN oi.quantity ELSE 0 END), 0) AS units_sold
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE oi.seller_id = ?
      `)
      .get(req.user.id);

    res.json({
      orders,
      stats: {
        active_orders: Number(stats.active_orders) || 0,
        total_revenue: roundMoney(stats.total_revenue || 0),
        units_sold: Number(stats.units_sold) || 0,
      },
    });
  });

  router.patch('/seller/orders/:orderId/status', requireRole('seller'), (req, res) => {
    const orderId = Number(req.params.orderId);
    const status = req.body?.status;
    if (!Number.isFinite(orderId)) return res.status(400).json({ error: 'Invalid order ID.' });
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid fulfillment status.' });
    }

    const sellerItems = db
      .prepare('SELECT * FROM order_items WHERE order_id = ? AND seller_id = ?')
      .all(orderId, req.user.id);

    if (sellerItems.length === 0) {
      return res.status(404).json({ error: 'Order items not found for your seller account.' });
    }

    try {
      db.exec('BEGIN IMMEDIATE;');
      if (status === 'cancelled') {
        for (const item of sellerItems) {
          if (item.item_status !== 'cancelled') {
            db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(item.quantity, item.product_id);
          }
        }
      }

      db.prepare('UPDATE order_items SET item_status = ? WHERE order_id = ? AND seller_id = ?').run(
        status,
        orderId,
        req.user.id
      );

      const allItems = db.prepare('SELECT item_status FROM order_items WHERE order_id = ?').all(orderId);
      const nextOrderStatus = computeAggregateOrderStatus(allItems.map((i) => i.item_status));
      db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(nextOrderStatus, orderId);
      db.exec('COMMIT;');

      res.json({ ok: true, seller_status: status, order_status: nextOrderStatus });
    } catch (err) {
      try {
        db.exec('ROLLBACK;');
      } catch {
        // ignore
      }
      res.status(500).json({ error: err.message || 'Failed to update status.' });
    }
  });

  return router;
}
