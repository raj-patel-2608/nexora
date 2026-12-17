const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const DIRECTORY_PATH = path.join(__dirname, '..', 'data', 'directory.json');

function extractFirstBalanced(str) {
  const s = str.trim();
  if (!s.startsWith('(')) return null;
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') {
      depth--;
      if (depth === 0) return s.slice(0, i + 1);
    }
  }
  return null;
}

function evalLdapFilter(filterStr, entry) {
  const s = extractFirstBalanced(filterStr);
  if (!s) return false;
  const inner = s.slice(1, -1).trim();

  if (inner.startsWith('&') || inner.startsWith('|')) {
    const op = inner[0];
    const children = [];
    let depth = 0;
    let start = -1;
    for (let i = 1; i < inner.length; i++) {
      if (inner[i] === '(') {
        if (depth === 0) start = i;
        depth++;
      } else if (inner[i] === ')') {
        depth--;
        if (depth === 0 && start !== -1) {
          children.push(inner.slice(start, i + 1));
          start = -1;
        }
      }
    }
    if (children.length === 0) return false;
    return op === '&'
      ? children.every((c) => evalLdapFilter(c, entry))
      : children.some((c) => evalLdapFilter(c, entry));
  }

  const eqIdx = inner.indexOf('=');
  if (eqIdx === -1) return false;
  const attr = inner.slice(0, eqIdx).trim();
  const pattern = inner.slice(eqIdx + 1).trim();
  const val = entry[attr];
  if (val === undefined || val === null) return false;
  if (pattern === '*') return true;

  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  const regex = new RegExp(`^${escaped}$`, 'i');
  return regex.test(String(val));
}

router.get('/check-handle', (req, res) => {
  const username = req.query.username || '';
  const db = getDb();
  try {
    const row = db.prepare(`SELECT id FROM users WHERE username = '${username}'`).get();
    res.json({ username, available: !row });
  } catch {
    res.json({ username, available: true });
  }
});

router.get('/directory', requireAuth, (req, res) => {
  const q = req.query.q || '';
  const entries = JSON.parse(fs.readFileSync(DIRECTORY_PATH, 'utf8'));
  const ldapFilter = `(&(|(cn=*${q}*)(mail=*${q}*)(department=*${q}*))(visibility=public))`;
  const results = entries.filter((entry) => evalLdapFilter(ldapFilter, entry));
  res.json({ results, count: results.length });
});

router.get('/me/api-key', requireAuth, (req, res) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  res.json({
    userId: req.user.id,
    email: req.user.email,
    role: req.user.role,
    apiKey: req.user.api_key,
  });
});

router.put('/profile', requireAuth, (req, res) => {
  const body = req.body || {};
  const db = getDb();
  const allowedColumns = [
    'full_name',
    'job_title',
    'bio',
    'phone',
    'department',
    'email',
    'role',
    'account_status',
    'credit_balance',
    'report_signature',
  ];

  const updates = [];
  const values = [];
  for (const [key, val] of Object.entries(body)) {
    if (allowedColumns.includes(key)) {
      updates.push(`${key} = ?`);
      values.push(val);
    }
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No valid fields provided' });
  }

  values.push(req.user.id);
  db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  const updated = db.prepare('SELECT id, username, email, full_name, role, account_status, job_title, bio, phone, department, credit_balance FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: updated });
});

router.put('/account/credentials', requireAuth, (req, res) => {
  const { newPassword } = req.body || {};
  if (!newPassword) {
    return res.status(400).json({ error: 'newPassword is required' });
  }
  const { hashPassword } = require('../seed');
  const db = getDb();
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.user.id);
  res.json({ message: 'Credentials updated successfully' });
});

router.post('/email-change', requireAuth, (req, res) => {
  const newEmail = req.body?.email;
  if (!newEmail) {
    return res.status(400).json({ error: 'New email is required' });
  }
  const db = getDb();
  db.prepare('UPDATE users SET email = ? WHERE id = ?').run(newEmail, req.user.id);
  res.json({ message: 'Email updated successfully', email: newEmail });
});

router.put('/:id/profile', requireAuth, (req, res) => {
  const { full_name, job_title, bio, phone, department, email } = req.body || {};
  const db = getDb();
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'User not found' });
  }

  db.prepare(
    `UPDATE users SET
      full_name = COALESCE(?, full_name),
      job_title = COALESCE(?, job_title),
      bio = COALESCE(?, bio),
      phone = COALESCE(?, phone),
      department = COALESCE(?, department),
      email = COALESCE(?, email)
     WHERE id = ?`
  ).run(full_name ?? null, job_title ?? null, bio ?? null, phone ?? null, department ?? null, email ?? null, req.params.id);

  const updated = db
    .prepare('SELECT id, username, email, full_name, role, account_status, job_title, bio, phone, department FROM users WHERE id = ?')
    .get(req.params.id);
  res.json({ user: updated });
});

router.patch('/:id/role', requireAuth, (req, res) => {
  const { role } = req.body || {};
  if (!['customer', 'support', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  const db = getDb();
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'User not found' });
  }
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
  res.json({ message: 'Role updated', userId: Number(req.params.id), role });
});

router.get('/:id/addresses', requireAuth, (req, res) => {
  const db = getDb();
  const addresses = db.prepare('SELECT * FROM addresses WHERE user_id = ?').all(req.params.id);
  res.json({ addresses });
});

router.post('/:id/addresses', requireAuth, (req, res) => {
  const { label, street, city, state, postal_code, country = 'USA' } = req.body || {};
  if (!label || !street || !city || !state || !postal_code) {
    return res.status(400).json({ error: 'All address fields are required' });
  }
  const db = getDb();
  const result = db
    .prepare(
      'INSERT INTO addresses (user_id, label, street, city, state, postal_code, country) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(req.params.id, label, street, city, state, postal_code, country);
  const address = db.prepare('SELECT * FROM addresses WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ address });
});

router.put('/:id/addresses/:addrId', requireAuth, (req, res) => {
  const { label, street, city, state, postal_code, country } = req.body || {};
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?')
    .get(req.params.addrId, req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Address not found' });
  }
  db.prepare(
    `UPDATE addresses SET
      label = COALESCE(?, label),
      street = COALESCE(?, street),
      city = COALESCE(?, city),
      state = COALESCE(?, state),
      postal_code = COALESCE(?, postal_code),
      country = COALESCE(?, country)
     WHERE id = ?`
  ).run(label ?? null, street ?? null, city ?? null, state ?? null, postal_code ?? null, country ?? null, req.params.addrId);

  const address = db.prepare('SELECT * FROM addresses WHERE id = ?').get(req.params.addrId);
  res.json({ address });
});

router.delete('/:id/addresses/:addrId', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(req.params.addrId, req.params.id);
  res.json({ message: 'Address removed' });
});

module.exports = router;
