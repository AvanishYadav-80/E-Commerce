import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp } from './app.js';

function extractCookie(setCookieHeader) {
  if (!setCookieHeader) return '';
  return setCookieHeader.split(';')[0];
}

test('E-commerce end-to-end API flow: phone auth, seller listing with image & offers, cx order & fulfillment', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'velora-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const uploadsDir = path.join(tmpDir, 'uploads');

  const { app, db } = createApp({ dbPath, uploadsDir });
  const server = await new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });

  t.after(() => {
    server.close();
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // 1. Seeded catalog check & live image search endpoint
  const catalogRes = await fetch(`${baseUrl}/api/products`);
  assert.equal(catalogRes.status, 200);
  const catalogData = await catalogRes.json();
  assert.ok(catalogData.products.length >= 16, 'Should return seeded catalog including quick-commerce essentials');
  assert.ok(catalogData.products.some((p) => p.has_offer), 'Should include products with active offers');
  assert.ok(
    catalogData.products.every((p) => p.delivery_mins >= 10 && p.delivery_mins <= 20),
    'All products should support 10-20 minute quick-commerce delivery'
  );

  const fastRes = await fetch(`${baseUrl}/api/products?max_eta=12&sort=fastest`);
  assert.equal(fastRes.status, 200);
  const fastData = await fastRes.json();
  assert.ok(fastData.products.length >= 1, 'Should return products under 12 mins');
  assert.ok(fastData.products.every((p) => p.delivery_mins <= 12));

  const liveImgRes = await fetch(`${baseUrl}/api/live-images?q=watch`);
  assert.equal(liveImgRes.status, 200);
  const liveImgData = await liveImgRes.json();
  assert.ok(Array.isArray(liveImgData.images), 'Should return live-images array');

  // 2. Register a new Seller with phone & password
  const sellerReg = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Riya Patel',
      phone: '+91 91234 56789',
      password: 'strongpassword',
      role: 'seller',
      store_name: 'Patel Audio Lab',
    }),
  });
  assert.equal(sellerReg.status, 201);
  const sellerCookie = extractCookie(sellerReg.headers.get('set-cookie'));
  assert.ok(sellerCookie.includes('fastkart_session='));

  // Duplicate phone should return 409
  const dupReg = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Duplicate',
      phone: '9123456789'.replace(/^/, '+91'),
      password: 'strongpassword',
      role: 'customer',
    }),
  });
  assert.equal(dupReg.status, 409);

  // 3. Seller uploads a product with an image file and a 20% offer
  const form = new FormData();
  form.append('title', 'Studio Monitor Speaker X1');
  form.append('description', 'Balanced nearfield studio monitors with crisp highs and deep low end.');
  form.append('category', 'Electronics');
  form.append('brand', 'Patel Audio');
  form.append('mrp', '2500');
  form.append('offer_type', 'percent');
  form.append('offer_value', '20');
  form.append('offer_label', 'Launch 20% Off');
  form.append('stock', '5');
  form.append('delivery_mins', '11');
  form.append('unit_label', '1 Pair');
  const svgBlob = new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"></svg>'], {
    type: 'image/svg+xml',
  });
  form.append('images', svgBlob, 'speaker.svg');

  const createProd = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { Cookie: sellerCookie },
    body: form,
  });
  assert.equal(createProd.status, 201);
  const { product: createdProduct } = await createProd.json();
  assert.equal(createdProduct.mrp, 2500);
  assert.equal(createdProduct.sale_price, 2000);
  assert.equal(createdProduct.discount_percent, 20);
  assert.equal(createdProduct.delivery_mins, 11);
  assert.equal(createdProduct.unit_label, '1 Pair');
  assert.equal(createdProduct.images.length, 1);
  assert.ok(createdProduct.images[0].startsWith('/uploads/prod-'));

  // Verify uploaded image is actually served
  const imgFetch = await fetch(`${baseUrl}${createdProduct.images[0]}`);
  assert.equal(imgFetch.status, 200);

  // 4. Register a Customer with phone & password and verify customer cannot create products
  const cxReg = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Kabir Mehta',
      phone: '9000011111',
      password: 'cxpassword',
      role: 'customer',
    }),
  });
  assert.equal(cxReg.status, 201);
  const cxCookie = extractCookie(cxReg.headers.get('set-cookie'));

  const forbiddenProd = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { Cookie: cxCookie },
    body: form,
  });
  assert.equal(forbiddenProd.status, 403);

  // 5. Customer adds item to cart and places order
  const addCart = await fetch(`${baseUrl}/api/cart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cxCookie },
    body: JSON.stringify({ product_id: createdProduct.id, quantity: 2 }),
  });
  assert.equal(addCart.status, 200);
  const cartData = await addCart.json();
  assert.equal(cartData.items.length, 1);
  assert.equal(cartData.items[0].quantity, 2);

  const placeOrder = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cxCookie },
    body: JSON.stringify({
      customer_name: 'Kabir Mehta',
      customer_phone: '9000011111',
      shipping_address: '101 Lakeview Terrace',
      city: 'Pune',
      postal_code: '411001',
      payment_method: 'upi',
      hub_name: 'Koregaon Park Express Hub',
    }),
  });
  assert.equal(placeOrder.status, 201);
  const { order } = await placeOrder.json();
  assert.equal(order.subtotal_mrp, 5000);
  assert.equal(order.total_discount, 1000);
  assert.equal(order.delivery_fee, 0);
  assert.equal(order.total_amount, 4000);
  assert.ok(order.eta_minutes >= 10 && order.eta_minutes <= 20, 'Order ETA must be 10-20 mins');
  assert.equal(order.eta_minutes, 11);
  assert.equal(order.hub_name, 'Koregaon Park Express Hub');
  assert.ok(order.rider_name, 'Express rider should be assigned');
  assert.ok(order.estimated_delivery_at, 'Estimated delivery timestamp should be set');

  // Stock should have dropped from 5 to 3
  const afterOrderProd = await (await fetch(`${baseUrl}/api/products/${createdProduct.id}`)).json();
  assert.equal(afterOrderProd.product.stock, 3);

  // 6. Seller sees the order and updates fulfillment status to 'shipped'
  const sellerOrdersRes = await fetch(`${baseUrl}/api/seller/orders`, {
    headers: { Cookie: sellerCookie },
  });
  assert.equal(sellerOrdersRes.status, 200);
  const sellerOrdersData = await sellerOrdersRes.json();
  assert.equal(sellerOrdersData.orders.length, 1);
  assert.equal(sellerOrdersData.stats.total_revenue, 4000);

  const statusUpdate = await fetch(`${baseUrl}/api/seller/orders/${order.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: sellerCookie },
    body: JSON.stringify({ status: 'shipped' }),
  });
  assert.equal(statusUpdate.status, 200);

  // Customer sees updated status 'shipped'
  const cxOrdersRes = await fetch(`${baseUrl}/api/orders`, {
    headers: { Cookie: cxCookie },
  });
  const cxOrdersData = await cxOrdersRes.json();
  assert.equal(cxOrdersData.orders[0].status, 'shipped');

  // 7. Customer places a second order and cancels it -> stock is restored
  const secondOrderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cxCookie },
    body: JSON.stringify({
      customer_name: 'Kabir Mehta',
      customer_phone: '9000011111',
      shipping_address: '101 Lakeview Terrace',
      city: 'Pune',
      postal_code: '411001',
      payment_method: 'cod',
      items: [{ product_id: createdProduct.id, quantity: 1 }],
    }),
  });
  assert.equal(secondOrderRes.status, 201);
  const { order: order2 } = await secondOrderRes.json();

  const cancelRes = await fetch(`${baseUrl}/api/orders/${order2.id}/cancel`, {
    method: 'POST',
    headers: { Cookie: cxCookie },
  });
  assert.equal(cancelRes.status, 200);
  const afterCancelProd = await (await fetch(`${baseUrl}/api/products/${createdProduct.id}`)).json();
  assert.equal(afterCancelProd.product.stock, 3);
});
