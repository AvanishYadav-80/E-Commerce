import path from 'node:path';
import express from 'express';
import { attachUser } from './auth.js';
import { createDatabase } from './db.js';
import { createAuthRouter } from './routes/auth.js';
import { createCartRouter } from './routes/cart.js';
import { createOrdersRouter } from './routes/orders.js';
import { createProductsRouter } from './routes/products.js';

export function createApp({
  dbPath = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), 'data'), 'market.db'),
  uploadsDir = path.resolve(process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads')),
} = {}) {
  const db = createDatabase(dbPath, uploadsDir);
  const app = express();

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/uploads', express.static(uploadsDir));
  app.use(attachUser(db));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api', createProductsRouter(db, uploadsDir));
  app.use('/api', createCartRouter(db));
  app.use('/api', createOrdersRouter(db));

  // Express error handler (including multer upload errors)
  app.use((err, _req, res, _next) => {
    if (err && err.name === 'MulterError') {
      return res.status(400).json({ error: `Image upload error: ${err.message}` });
    }
    if (err) {
      return res.status(err.status || 400).json({ error: err.message || 'Request failed.' });
    }
    res.status(500).json({ error: 'Internal server error.' });
  });

  return { app, db };
}
