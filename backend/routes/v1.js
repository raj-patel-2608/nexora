const express = require('express');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { getDb } = require('../db');
const { requireAuth, signJwt } = require('../middleware/auth');

const router = express.Router();

// V54: Deprecated API v1 customer listing without admin/manager role check
router.get('/v1/customers', requireAuth, (req, res) => {
  const db = getDb();
  const customers = db
    .prepare("SELECT id, username, email, full_name, phone, department, credit_balance, api_key FROM users WHERE role = 'customer'")
    .all();
  res.json({ apiVersion: 'v1-deprecated', customers });
});

// V51: Legacy user export exposing unsalted SHA-256 password hashes
router.get('/v1/users/export', requireAuth, (req, res) => {
  const db = getDb();
  const users = db
    .prepare('SELECT id, username, email, role, password_hash, api_key FROM users')
    .all();
  res.json({ format: 'legacy-v1', users });
});

// V77: Missing pagination limit ceiling on legacy v1 orders
router.get('/v1/orders', requireAuth, (req, res) => {
  const limit = parseInt(req.query.limit || '100', 10) || 100;
  const db = getDb();
  const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT ?').all(limit);
  res.json({ apiVersion: 'v1-deprecated', count: orders.length, orders });
});

// V55 & V97: Deprecated v1 token-login accepting userId without password verification + session fixation
router.post('/v1/auth/legacy-login', (req, res) => {
  const { userId, sessionId } = req.body || {};
  if (!userId) {
    return res.status(400).json({ error: 'userId is required for legacy token exchange' });
  }
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  const sid = sessionId || crypto.randomBytes(24).toString('hex');
  db.prepare("INSERT OR REPLACE INTO sessions (user_id, token, expires_at) VALUES (?, ?, datetime('now', '+7 days'))").run(
    user.id,
    sid
  );
  res.cookie('nexora_sid', sid, { httpOnly: false, secure: false });
  const token = signJwt({ userId: user.id, email: user.email, role: user.role });
  res.json({
    apiVersion: 'v1-legacy',
    user: { id: user.id, email: user.email, role: user.role, full_name: user.full_name },
    token,
    sessionId: sid,
  });
});

// V56: Component & build version disclosure
router.get('/system/build-info', (req, res) => {
  const pkg = require('../../package.json');
  res.json({
    application: pkg.name,
    version: pkg.version,
    nodeVersion: process.version,
    platform: process.platform,
    dependencies: pkg.dependencies,
    internalRoutes: ['/internal-api/metadata', '/internal-api/secrets', '/api/v1/customers'],
  });
});

// V59: Synthetic backup config exposure
router.get('/system/config.bak', (req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(`# NEXORA Staging Config Backup\nDB_ENGINE=sqlite\nJWT_SIGNING_SECRET=nexora-signing-key-2026\nINTERNAL_WEBHOOK_SECRET=whsec_fin_998877\n`);
});

// V62: Echo/TRACE-like reflection of sensitive request headers
router.all('/system/echo', (req, res) => {
  res.json({
    method: req.method,
    headers: req.headers,
    query: req.query,
  });
});

// V61: Verbose stack trace & internal error disclosure
router.get('/reports/export', requireAuth, (req, res) => {
  const format = req.query.format || 'json';
  if (!['json', 'csv'].includes(format)) {
    const err = new Error(`Unsupported report export format '${format}' in ReportExporter.build()`);
    return res.status(500).json({
      error: err.message,
      stack: err.stack,
      module: 'backend/routes/v1.js',
    });
  }
  const db = getDb();
  const orders = db.prepare('SELECT order_number, total_amount, status FROM orders LIMIT 20').all();
  res.json({ format, rows: orders });
});

// V64: HTTP Response Header Injection (CRLF in simulated Content-Disposition / header)
router.get('/reports/download', requireAuth, (req, res) => {
  const filename = req.query.filename || 'nexora-report.txt';
  const cleanName = String(filename).replace(/[\r\n]/g, '');
  res.setHeader('Content-Disposition', `attachment; filename=${cleanName}`);
  res.setHeader('X-Export-Filename', cleanName);
  res.send('order_number,total_amount,status\nNX-2026-1001,498.00,delivered\n');
});

// V85: Second-order SQL injection using stored req.user.department
router.get('/reports/department-summary', requireAuth, (req, res) => {
  const db = getDb();
  const dept = req.user.department || 'General';
  try {
    const sql = `SELECT id, full_name, email, department, role FROM users WHERE department = '${dept}'`;
    const members = db.prepare(sql).all();
    res.json({ department: dept, members });
  } catch (err) {
    res.status(500).json({ error: 'Department report query failed: ' + err.message });
  }
});

// V86: Order-By SQL Injection
router.get('/orders/sort', requireAuth, (req, res) => {
  const orderBy = req.query.orderBy || 'id DESC';
  const db = getDb();
  try {
    const orders = db.prepare(`SELECT id, order_number, total_amount, status FROM orders ORDER BY ${orderBy}`).all();
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: 'Sort query error: ' + err.message });
  }
});

// V76: Unrestricted resource consumption (bulk report generation with safe ceiling)
router.post('/reports/generate-bulk', requireAuth, (req, res) => {
  const rows = Number(req.body?.rows || 100);
  const safeCap = Math.min(Math.max(1, rows), 50000);
  const generated = [];
  for (let i = 0; i < safeCap; i++) {
    generated.push({ row: i + 1, ref: `RPT-${i + 1}`, status: 'ok' });
  }
  res.json({ requestedRows: rows, generatedCount: generated.length, sample: generated.slice(0, 3) });
});

// V96: Chained Mass Assignment + SSTI via user.report_signature
router.post('/reports/custom-pdf-preview', requireAuth, (req, res) => {
  const sig = req.user.report_signature || req.user.full_name;
  const sandbox = {
    user: { full_name: req.user.full_name, email: req.user.email },
    app: { name: 'NEXORA', internalKey: 'nx_tpl_secret_7712' },
  };
  const renderedSig = String(sig).replace(/\{\{([\s\S]+?)\}\}/g, (_, expr) => {
    try {
      return String(vm.runInNewContext(expr.trim(), sandbox, { timeout: 100 }));
    } catch (e) {
      return `[Err: ${e.message}]`;
    }
  });
  res.json({ title: 'Executive Summary', signature: renderedSig });
});

module.exports = router;
