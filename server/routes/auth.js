import { Router } from 'express';
import {
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  normalizePhone,
  setSessionCookie,
  verifyPassword,
} from '../auth.js';

export function createAuthRouter(db) {
  const router = Router();

  router.get('/me', (req, res) => {
    res.json({ user: req.user || null });
  });

  router.post('/register', (req, res) => {
    const { name, phone, password, role = 'customer', store_name = '' } = req.body || {};

    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      return res.status(400).json({
        error: 'Please enter a valid phone number (10 to 15 digits, e.g. 9876543210).',
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const validRole = role === 'seller' ? 'seller' : 'customer';
    const cleanStoreName =
      validRole === 'seller'
        ? (typeof store_name === 'string' && store_name.trim() ? store_name.trim() : `${cleanName}'s Store`)
        : '';

    const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(normalizedPhone);
    if (existing) {
      return res.status(409).json({
        error: 'An account with this phone number is already registered. Please sign in.',
      });
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare('INSERT INTO users (name, phone, password_hash, role, store_name) VALUES (?, ?, ?, ?, ?)')
      .run(cleanName, normalizedPhone, passwordHash, validRole, cleanStoreName);

    const user = db
      .prepare('SELECT id, name, phone, role, store_name, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    const token = createSessionToken(user);
    setSessionCookie(res, token);
    return res.status(201).json({ user });
  });

  router.post('/login', (req, res) => {
    const { phone, password } = req.body || {};
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Phone number and password are required.' });
    }

    const row = db
      .prepare('SELECT id, name, phone, password_hash, role, store_name, created_at FROM users WHERE phone = ?')
      .get(normalizedPhone);

    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }

    const user = {
      id: row.id,
      name: row.name,
      phone: row.phone,
      role: row.role,
      store_name: row.store_name,
      created_at: row.created_at,
    };

    const token = createSessionToken(user);
    setSessionCookie(res, token);
    return res.json({ user });
  });

  router.post('/logout', (_req, res) => {
    clearSessionCookie(res);
    return res.json({ ok: true });
  });

  return router;
}
