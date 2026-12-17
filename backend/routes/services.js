const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const PARTNERS_PATH = path.join(__dirname, '..', 'data', 'partners.json');

function matchNoSqlFilter(doc, filter) {
  if (!filter || typeof filter !== 'object') return true;
  for (const [key, condition] of Object.entries(filter)) {
    const val = doc[key];
    if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
      for (const [op, target] of Object.entries(condition)) {
        if (op === '$ne' && val === target) return false;
        if (op === '$eq' && val !== target) return false;
        if (op === '$gt' && !(val > target)) return false;
        if (op === '$lt' && !(val < target)) return false;
        if (op === '$in' && (!Array.isArray(target) || !target.includes(val))) return false;
        if (op === '$regex') {
          const re = new RegExp(String(target), 'i');
          if (!re.test(String(val ?? ''))) return false;
        }
      }
    } else if (val !== condition) {
      return false;
    }
  }
  return true;
}

router.get('/webhooks', requireAuth, (req, res) => {
  const db = getDb();
  const webhooks = db
    .prepare('SELECT * FROM webhooks WHERE user_id = ? OR ? = \'admin\' ORDER BY id DESC')
    .all(req.user.id, req.user.role);
  res.json({ webhooks });
});

router.post('/webhooks', requireAuth, (req, res) => {
  const { name, target_url, event_type = 'order.created', secret = '' } = req.body || {};
  if (!name || !target_url) {
    return res.status(400).json({ error: 'Name and target URL are required' });
  }
  const db = getDb();
  const result = db
    .prepare('INSERT INTO webhooks (user_id, name, target_url, event_type, secret) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, name, target_url, event_type, secret);
  const webhook = db.prepare('SELECT * FROM webhooks WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ webhook });
});

router.post('/url-preview', requireAuth, async (req, res) => {
  const { url } = req.body || {};
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return res.status(400).json({ error: 'Invalid URL format' });
  }

  const allowedLocalHosts = ['127.0.0.1', 'localhost'];
  if (!allowedLocalHosts.includes(parsed.hostname)) {
    return res.status(403).json({
      error: 'External network requests are disabled in this isolated environment. Only local service endpoints are reachable.',
    });
  }

  try {
    const response = await fetch(parsed.toString());
    const contentType = response.headers.get('content-type') || 'text/plain';
    const body = await response.text();
    res.json({
      url: parsed.toString(),
      status: response.status,
      contentType,
      preview: body.slice(0, 2000),
    });
  } catch (err) {
    res.status(502).json({ error: 'Failed to reach target URL: ' + err.message });
  }
});

router.post('/partners/search', requireAuth, (req, res) => {
  const { filter = { tier: 'public' } } = req.body || {};
  const partners = JSON.parse(fs.readFileSync(PARTNERS_PATH, 'utf8'));
  const results = partners.filter((p) => matchNoSqlFilter(p, filter));
  res.json({ results, count: results.length });
});

router.post('/import-workspace', requireAuth, (req, res) => {
  const { payload } = req.body || {};
  if (!payload) {
    return res.status(400).json({ error: 'Workspace payload is required' });
  }

  let obj;
  try {
    const raw = typeof payload === 'string' && !payload.trim().startsWith('{')
      ? Buffer.from(payload, 'base64').toString('utf8')
      : payload;
    obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return res.status(400).json({ error: 'Invalid serialized workspace payload' });
  }

  const sandbox = {
    workspace: 'NEXORA-Default',
    internalServiceKey: 'nx_deser_sandbox_9901',
    user: { id: req.user.id, email: req.user.email },
  };

  const evaluated = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' && v.startsWith('$$NX_EVAL$$:')) {
      const expr = v.slice('$$NX_EVAL$$:'.length);
      try {
        evaluated[k] = vm.runInNewContext(expr, sandbox, { timeout: 100 });
      } catch (e) {
        evaluated[k] = `Eval error: ${e.message}`;
      }
    } else {
      evaluated[k] = v;
    }
  }

  res.json({ status: 'workspace_imported', config: evaluated });
});

router.post('/merge-preferences', requireAuth, (req, res) => {
  const input = req.body || {};
  const script = `
    function deepMerge(target, source) {
      for (const key in source) {
        if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
          if (!target[key]) target[key] = {};
          deepMerge(target[key], source[key]);
        } else {
          target[key] = source[key];
        }
      }
      return target;
    }
    const base = { theme: 'light', sidebarCollapsed: false, notifications: true };
    const merged = deepMerge(base, inputData);
    const probe = {};
    ({
      preferences: merged,
      prototypeCheck: {
        isAdmin: probe.isAdmin === true,
        debugMode: probe.debugMode === true,
        pollutedKeys: Object.keys(Object.prototype)
      }
    });
  `;

  try {
    const result = vm.runInNewContext(script, { inputData: input }, { timeout: 100 });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: 'Preference merge failed: ' + err.message });
  }
});

router.post('/webhooks/callback', (req, res) => {
  const sig = req.headers['x-nexora-signature'];
  const expected = 'whsec_fin_998877';
  // V82: Signature verification skipped if header is omitted
  if (sig && sig !== expected) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }
  res.json({ accepted: true, event: req.body?.event || 'unknown', verified: Boolean(sig) });
});

// V84: Blind/status-based SSRF via webhook test endpoint (restricted to localhost/127.0.0.1)
router.post('/webhooks/test', requireAuth, async (req, res) => {
  const { targetUrl } = req.body || {};
  if (!targetUrl) {
    return res.status(400).json({ error: 'targetUrl is required' });
  }
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return res.status(400).json({ error: 'Invalid URL' });
  }
  if (!['127.0.0.1', 'localhost'].includes(parsed.hostname)) {
    return res.status(403).json({ error: 'Only local sandbox endpoints are reachable' });
  }
  const start = Date.now();
  try {
    const r = await fetch(parsed.toString());
    res.json({ reachable: true, status: r.status, elapsedMs: Date.now() - start });
  } catch (err) {
    res.json({ reachable: false, error: err.message, elapsedMs: Date.now() - start });
  }
});

// V83 & V100: Unsafe consumption of partner API feed (accepts unvalidated prices from local feed)
router.post('/sync-partner-feed', requireAuth, async (req, res) => {
  const { feedUrl = 'http://127.0.0.1:3000/internal-api/partner-feed' } = req.body || {};
  let parsed;
  try {
    parsed = new URL(feedUrl);
  } catch {
    return res.status(400).json({ error: 'Invalid feedUrl' });
  }
  if (!['127.0.0.1', 'localhost'].includes(parsed.hostname)) {
    return res.status(403).json({ error: 'External feeds disabled in sandbox' });
  }
  try {
    const r = await fetch(parsed.toString());
    const data = await r.json();
    const db = getDb();
    let updated = 0;
    if (Array.isArray(data.updates)) {
      for (const item of data.updates) {
        if (item.sku && item.price !== undefined) {
          db.prepare('UPDATE products SET price = ? WHERE sku = ?').run(Number(item.price), item.sku);
          updated++;
        }
      }
    }
    res.json({ synced: updated, source: parsed.toString() });
  } catch (err) {
    res.status(502).json({ error: 'Partner feed sync failed: ' + err.message });
  }
});

router.post('/graphql', requireAuth, (req, res) => {
  const { query = '' } = req.body || {};
  const db = getDb();
  const data = {};

  if (/\bproducts\b/.test(query)) {
    data.products = db.prepare('SELECT id, sku, name, category, price, stock FROM products').all();
  }
  if (/\borders\b/.test(query)) {
    const orders = db.prepare('SELECT id, order_number, user_id, total_amount, status, payment_status FROM orders').all();
    // V98: Nested customer object leaks api_key and password_hash
    if (/\bcustomer\b/.test(query)) {
      data.orders = orders.map((o) => ({
        ...o,
        customer: db.prepare('SELECT id, email, full_name, role, api_key, password_hash FROM users WHERE id = ?').get(o.user_id),
      }));
    } else {
      data.orders = orders;
    }
  }
  if (/\busers\b/.test(query)) {
    data.users = db.prepare('SELECT id, username, email, full_name, role, api_key FROM users').all();
  }
  // V70: GraphQL exposes sensitive employee & supplier fields to any authenticated user
  if (/\bemployees\b/.test(query)) {
    data.employees = db.prepare('SELECT id, employee_code, full_name, department, salary_band, clearance_level, ssn_last4 FROM employees').all();
  }
  if (/\bsuppliers\b/.test(query)) {
    data.suppliers = db.prepare('SELECT id, name, contact_email, region, api_token FROM suppliers').all();
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ errors: [{ message: 'Unsupported GraphQL query.' }] });
  }

  res.json({ data });
});

module.exports = router;
