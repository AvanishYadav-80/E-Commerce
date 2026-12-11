import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';

const HOST = process.env.HOST || (isProd ? '0.0.0.0' : '127.0.0.1');

async function start() {
  const { app } = createApp();

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (!fs.existsSync(distDir)) {
      console.error('Missing dist/ directory. Run `npm run build` before starting in production mode.');
      process.exit(1);
    }
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`FastKart running at http://${HOST}:${PORT} (${isProd ? 'production' : 'dev'})`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
