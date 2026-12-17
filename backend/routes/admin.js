const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { getDb } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const FIXTURES_DIR = path.join(__dirname, '..', '..', 'fixtures');

function runSimulatedDiagnostic(rawInput) {
  const segments = String(rawInput)
    .split(/;|\|\||&&|\||&|`|\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const outputs = [];
  for (const seg of segments) {
    const parts = seg.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts[1] || '';

    if (cmd === 'ping') {
      const host = arg || '127.0.0.1';
      outputs.push(
        `PING ${host} (127.0.0.1): 56 data bytes\n64 bytes from 127.0.0.1: icmp_seq=0 ttl=64 time=0.24 ms\n64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.19 ms\n--- ${host} ping statistics ---\n2 packets transmitted, 2 packets received, 0.0% packet loss`
      );
    } else if (cmd === 'nslookup') {
      const host = arg || 'nexora-corp.local';
      outputs.push(`Server: 127.0.0.53\nAddress: 127.0.0.53#53\n\nName: ${host}\nAddress: 127.0.0.1`);
    } else if (cmd === 'whoami') {
      outputs.push('nexora-app-svc');
    } else if (cmd === 'id') {
      outputs.push('uid=1001(nexora-app-svc) gid=1001(nexora-svc) groups=1001(nexora-svc)');
    } else if (cmd === 'uname') {
      outputs.push('Linux nexora-node-01 6.1.0-nexora #1 SMP x86_64 GNU/Linux');
    } else if (cmd === 'uptime') {
      outputs.push('13:58:09 up 14 days,  4:12,  0 users,  load average: 0.14, 0.18, 0.12');
    } else if (cmd === 'ls') {
      const files = fs.existsSync(FIXTURES_DIR) ? fs.readdirSync(FIXTURES_DIR) : [];
      outputs.push(files.join('\n'));
    } else if (cmd === 'env') {
      outputs.push(
        'NODE_ENV=production\nAPP_NAME=NEXORA_SUITE\nINTERNAL_GATEWAY=http://127.0.0.1:3000/internal-api\nSIMULATED_SECRET_KEY=nx_sim_diag_key_9941'
      );
    } else if (cmd === 'cat' && arg) {
      const safeBase = path.basename(arg);
      const target = path.join(FIXTURES_DIR, safeBase);
      if (fs.existsSync(target)) {
        outputs.push(fs.readFileSync(target, 'utf8'));
      } else {
        outputs.push(`cat: ${arg}: No such file in diagnostic sandbox`);
      }
    } else {
      outputs.push(`sh: ${cmd}: command not permitted in diagnostic sandbox`);
    }
  }
  return outputs.join('\n');
}

router.get('/stats', requireRole('support', 'admin'), (req, res) => {
  const db = getDb();
  const totalUsers = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  const totalOrders = db.prepare('SELECT COUNT(*) AS cnt FROM orders').get().cnt;
  const totalRevenue = db.prepare("SELECT COALESCE(SUM(total_amount), 0) AS rev FROM orders WHERE payment_status = 'paid'").get().rev;
  const totalProducts = db.prepare('SELECT COUNT(*) AS cnt FROM products').get().cnt;
  const totalDocuments = db.prepare('SELECT COUNT(*) AS cnt FROM documents').get().cnt;
  const openTickets = db.prepare("SELECT COUNT(*) AS cnt FROM support_tickets WHERE status IN ('open', 'in_progress')").get().cnt;
  const lowStockCount = db.prepare("SELECT COUNT(*) AS cnt FROM products WHERE stock < 20 AND status = 'active'").get().cnt;

  res.json({
    stats: {
      totalUsers,
      totalOrders,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalProducts,
      totalDocuments,
      openTickets,
      lowStockCount,
    },
  });
});

router.get('/reports/monthly', requireRole('support', 'admin'), (req, res) => {
  const db = getDb();
  const ordersByStatus = db
    .prepare('SELECT status, COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS total FROM orders GROUP BY status')
    .all();
  const lowStockProducts = db
    .prepare("SELECT id, sku, name, category, stock, price FROM products WHERE stock < 25 AND status = 'active' ORDER BY stock ASC")
    .all();
  res.json({ ordersByStatus, lowStockProducts });
});

router.get('/users', requireRole('support', 'admin'), (req, res) => {
  const { q = '', role = 'All', page = '1', limit = '10' } = req.query;
  const db = getDb();
  let users = db
    .prepare(
      'SELECT id, username, email, full_name, role, account_status, department, job_title, credit_balance, created_at FROM users ORDER BY id ASC'
    )
    .all();

  if (role && role !== 'All') {
    users = users.filter((u) => u.role === role);
  }
  if (q) {
    const term = q.toLowerCase();
    users = users.filter(
      (u) =>
        u.full_name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.username.toLowerCase().includes(term)
    );
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const total = users.length;
  const paged = users.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  res.json({
    users: paged,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

router.post('/products', requireRole('admin'), (req, res) => {
  const { sku, name, category = 'Hardware', description = '', price, stock = 10 } = req.body || {};
  if (!sku || !name || price === undefined) {
    return res.status(400).json({ error: 'SKU, product name, and price are required' });
  }
  const db = getDb();
  const exists = db.prepare('SELECT id FROM products WHERE sku = ?').get(sku);
  if (exists) {
    return res.status(409).json({ error: 'A product with this SKU already exists' });
  }
  const result = db
    .prepare('INSERT INTO products (sku, name, category, description, price, stock, status) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(sku, name, category, description, Number(price), Number(stock), 'active');
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ product });
});

router.patch('/products/:id', requireRole('admin'), (req, res) => {
  const { price, stock, status, name } = req.body || {};
  const db = getDb();
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Product not found' });
  }
  db.prepare(
    `UPDATE products SET
      name = COALESCE(?, name),
      price = COALESCE(?, price),
      stock = COALESCE(?, stock),
      status = COALESCE(?, status)
     WHERE id = ?`
  ).run(name ?? null, price !== undefined ? Number(price) : null, stock !== undefined ? Number(stock) : null, status ?? null, req.params.id);
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  res.json({ product });
});

router.patch('/users/:id/status', requireAuth, (req, res) => {
  const { account_status } = req.body || {};
  if (!['active', 'suspended', 'pending'].includes(account_status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const db = getDb();
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'User not found' });
  }
  db.prepare('UPDATE users SET account_status = ? WHERE id = ?').run(account_status, req.params.id);
  res.json({ message: 'Account status updated', userId: Number(req.params.id), account_status });
});

router.get('/audit-logs', requireAuth, (req, res) => {
  const db = getDb();
  const logs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100').all();
  res.json({ logs });
});

router.get('/export-users', (req, res) => {
  const db = getDb();
  const users = db
    .prepare('SELECT id, username, email, full_name, role, account_status, department, credit_balance, api_key FROM users')
    .all();
  res.json({ exportedAt: new Date().toISOString(), count: users.length, users });
});

router.get('/settings', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT key, value, updated_at FROM app_settings').all();
  res.json({ settings: rows });
});

router.post('/settings', requireRole('admin'), (req, res) => {
  const { key, value } = req.body || {};
  if (!key || value === undefined) {
    return res.status(400).json({ error: 'Key and value are required' });
  }
  const db = getDb();
  db.prepare(
    "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
  ).run(key, String(value));
  res.json({ message: 'Setting saved', key, value: String(value) });
});

router.put('/settings', requireAuth, (req, res) => {
  const { key, value } = req.body || {};
  if (!key || value === undefined) {
    return res.status(400).json({ error: 'Key and value are required' });
  }
  const db = getDb();
  db.prepare(
    "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
  ).run(key, String(value));
  res.json({ message: 'Setting updated', key, value: String(value) });
});

router.post('/diagnostics/ping', requireRole('support', 'admin'), (req, res) => {
  const { host = '127.0.0.1' } = req.body || {};
  const command = `ping ${host}`;
  const output = runSimulatedDiagnostic(command);
  res.json({ command, output });
});

module.exports = router;
