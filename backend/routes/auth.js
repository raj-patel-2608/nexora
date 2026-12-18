const express = require('express');
const crypto = require('node:crypto');
const { getDb } = require('../db');
const { hashPassword } = require('../seed');
const { signJwt, requireAuth } = require('../middleware/auth');

const router = express.Router();

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    full_name: u.full_name,
    role: u.role,
    account_status: u.account_status,
    job_title: u.job_title,
    bio: u.bio,
    phone: u.phone,
    department: u.department,
    credit_balance: u.credit_balance,
    created_at: u.created_at,
  };
}

router.post('/register', (req, res) => {
  const { username, email, password, full_name, rememberMe } = req.body || {};
  if (!username || !email || !password || !full_name) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ? OR username = ?')
    .get(email, username);
  if (existing) {
    return res.status(409).json({ error: 'Username or email already exists' });
  }

  const apiKey = 'nx_live_cust_' + crypto.randomBytes(8).toString('hex');
  const result = db
    .prepare(
      `INSERT INTO users (username, email, password_hash, full_name, role, account_status, api_key)
       VALUES (?, ?, ?, ?, 'customer', 'active', ?)`
    )
    .run(username, email, hashPassword(password), full_name, apiKey);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const sid = crypto.randomBytes(24).toString('hex');
  db.prepare("INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, datetime('now', '+7 days'))").run(
    user.id,
    sid
  );

  res.cookie('nexora_sid', sid, {
    httpOnly: false,
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  if (rememberMe) {
    const remToken = Buffer.from(`${user.email}:${user.id}`).toString('base64');
    res.cookie('nexora_remember', remToken, { httpOnly: false, maxAge: 30 * 24 * 60 * 60 * 1000 });
  }

  const token = signJwt({ userId: user.id, email: user.email, role: user.role });
  res.status(201).json({ user: sanitizeUser(user), token, sessionId: sid });
});

router.post('/login', (req, res) => {
  const { email, password, sessionId, rememberMe } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = getDb();
  const pwHash = hashPassword(password);
  let user = null;

  try {
    const sql = `SELECT * FROM users WHERE email = '${email}' AND password_hash = '${pwHash}' LIMIT 1`;
    user = db.prepare(sql).get();
  } catch (err) {
    return res.status(500).json({ error: 'Database query error: ' + err.message });
  }

  if (!user) {
    const emailExists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (!emailExists) {
      return res.status(401).json({ error: 'No account found with that email address.' });
    }
    return res.status(401).json({ error: 'Incorrect password for this account.' });
  }

  if (user.account_status === 'suspended') {
    return res.status(403).json({ error: 'Account is suspended. Contact support.' });
  }

  const sid = sessionId || req.cookies?.nexora_sid || crypto.randomBytes(24).toString('hex');
  const existingSession = db.prepare('SELECT id FROM sessions WHERE token = ?').get(sid);
  if (existingSession) {
    db.prepare("UPDATE sessions SET user_id = ?, expires_at = datetime('now', '+7 days') WHERE token = ?").run(
      user.id,
      sid
    );
  } else {
    db.prepare("INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, datetime('now', '+7 days'))").run(
      user.id,
      sid
    );
  }

  db.prepare('INSERT INTO audit_logs (user_id, actor_email, action, resource, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)').run(
    user.id,
    user.email,
    'USER_LOGIN',
    'auth/login',
    'Authenticated session created',
    req.ip || '127.0.0.1'
  );

  res.cookie('nexora_sid', sid, {
    httpOnly: false,
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  if (rememberMe) {
    const remToken = Buffer.from(`${user.email}:${user.id}`).toString('base64');
    res.cookie('nexora_remember', remToken, { httpOnly: false, maxAge: 30 * 24 * 60 * 60 * 1000 });
  }

  const token = signJwt({ userId: user.id, email: user.email, role: user.role });
  res.json({ user: sanitizeUser(user), token, sessionId: sid });
});

router.post('/logout', (req, res) => {
  res.clearCookie('nexora_sid');
  res.json({ message: 'Logged out successfully' });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.post('/forgot-password', (req, res) => {
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    return res.status(404).json({ error: 'No account registered with this email address.' });
  }

  const resetCode = String(1000 + ((user.id * 137) % 9000));
  db.prepare('UPDATE users SET reset_token = ? WHERE id = ?').run(resetCode, user.id);

  res.json({
    message: 'A 4-digit verification code has been generated for your account.',
    deliveryChannel: 'email',
  });
});

router.post('/reset-password', (req, res) => {
  const { email, token, newPassword } = req.body || {};
  if (!email || !token || !newPassword) {
    return res.status(400).json({ error: 'Email, verification code, and new password are required' });
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !user.reset_token || user.reset_token !== String(token)) {
    return res.status(400).json({ error: 'Invalid verification code' });
  }

  db.prepare('UPDATE users SET password_hash = ?, reset_token = NULL WHERE id = ?').run(
    hashPassword(newPassword),
    user.id
  );

  res.json({ message: 'Password has been reset successfully. You may now sign in.' });
});

router.post('/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required' });
  }
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user || user.password_hash !== hashPassword(currentPassword)) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.user.id);
  res.json({ message: 'Password updated successfully' });
});

const v2Attempts = new Map();

router.post('/v2-login', (req, res) => {
  const clientIp = req.headers['x-forwarded-for'] || req.ip || '127.0.0.1';
  const count = v2Attempts.get(clientIp) || 0;
  if (count >= 3) {
    return res.status(429).json({ error: 'Too many failed login attempts from this IP. Try again later.' });
  }
  const { email, password } = req.body || {};
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ? AND password_hash = ?').get(email, hashPassword(password || ''));
  if (!user) {
    v2Attempts.set(clientIp, count + 1);
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  v2Attempts.delete(clientIp);
  const token = signJwt({ userId: user.id, email: user.email, role: user.role });
  res.json({ user: sanitizeUser(user), token });
});

router.post('/mfa-verify', requireAuth, (req, res) => {
  const { mfaCode, mfaBypass } = req.body || {};
  if (req.headers['x-mfa-verified'] === '1' || mfaBypass === true || mfaCode === '000000') {
    return res.json({ mfaVerified: true, userId: req.user.id });
  }
  return res.status(401).json({ error: 'Invalid MFA verification code' });
});

router.get('/sso-redirect', (req, res) => {
  const nextUrl = req.query.next || '/';
  res.redirect(nextUrl);
});

module.exports = router;
