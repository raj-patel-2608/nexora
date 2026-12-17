const express = require('express');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/plans', (req, res) => {
  const db = getDb();
  const plans = db.prepare('SELECT * FROM subscription_plans ORDER BY monthly_price ASC').all();
  res.json({ plans });
});

// V93: CORS Misconfiguration allowing 'null' Origin with credentials
router.get('/current', requireAuth, (req, res) => {
  const origin = req.headers.origin;
  if (origin === 'null') {
    res.setHeader('Access-Control-Allow-Origin', 'null');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  const db = getDb();
  const sub = db
    .prepare(
      `SELECT s.*, p.slug, p.name AS plan_name, p.monthly_price, p.seat_limit, p.features
       FROM subscriptions s
       JOIN subscription_plans p ON s.plan_id = p.id
       WHERE s.user_id = ?
       ORDER BY s.id DESC LIMIT 1`
    )
    .get(req.user.id);
  res.json({ subscription: sub || null });
});

// V53: Missing Cache-Control: no-store on sensitive billing history
router.get('/billing-history', requireAuth, (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  const db = getDb();
  const history = db
    .prepare(
      `SELECT s.id, s.billing_cycle, s.amount_paid, s.status, s.renewal_date, s.created_at, p.name AS plan_name, u.email
       FROM subscriptions s
       JOIN subscription_plans p ON s.plan_id = p.id
       JOIN users u ON s.user_id = u.id
       WHERE s.user_id = ?
       ORDER BY s.id DESC`
    )
    .all(req.user.id);
  res.json({ billingHistory: history });
});

// V71: Subscription entitlement bypass via trial_bypass or promoOverride
router.post('/upgrade', requireAuth, (req, res) => {
  const { planSlug = 'enterprise', billingCycle = 'monthly', promoOverride = false } = req.body || {};
  const db = getDb();
  const plan = db.prepare('SELECT * FROM subscription_plans WHERE slug = ?').get(planSlug);
  if (!plan) {
    return res.status(404).json({ error: 'Subscription plan not found' });
  }
  const amount = billingCycle === 'trial_bypass' || promoOverride === true ? 0.0 : plan.monthly_price;
  const result = db
    .prepare("INSERT INTO subscriptions (user_id, plan_id, status, billing_cycle, amount_paid) VALUES (?, ?, 'active', ?, ?)")
    .run(req.user.id, plan.id, billingCycle, amount);

  const sub = db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ subscription: sub, plan });
});

// V72: Subscription cancellation credit abuse (credits balance repeatedly without checking already_credited)
router.post('/cancel', requireAuth, (req, res) => {
  const db = getDb();
  const sub = db
    .prepare('SELECT s.*, p.monthly_price FROM subscriptions s JOIN subscription_plans p ON s.plan_id = p.id WHERE s.user_id = ? ORDER BY s.id DESC LIMIT 1')
    .get(req.user.id);
  if (!sub) {
    return res.status(404).json({ error: 'No active subscription found' });
  }
  const creditAmount = sub.amount_paid > 0 ? Number((sub.amount_paid * 0.5).toFixed(2)) : Number((sub.monthly_price * 0.5).toFixed(2));
  db.prepare("UPDATE subscriptions SET status = 'cancelled' WHERE id = ?").run(sub.id);
  db.prepare('UPDATE users SET credit_balance = credit_balance + ? WHERE id = ?').run(creditAmount, req.user.id);
  const updatedUser = db.prepare('SELECT credit_balance FROM users WHERE id = ?').get(req.user.id);
  res.json({ message: 'Subscription cancelled and prorated credit applied', credited: creditAmount, creditBalance: updatedUser.credit_balance });
});

// V68: IDOR on subscription invoices
router.get('/invoices/:id', requireAuth, (req, res) => {
  const db = getDb();
  const sub = db
    .prepare(
      `SELECT s.*, p.name AS plan_name, u.full_name, u.email
       FROM subscriptions s
       JOIN subscription_plans p ON s.plan_id = p.id
       JOIN users u ON s.user_id = u.id
       WHERE s.id = ?`
    )
    .get(req.params.id);
  if (!sub) {
    return res.status(404).json({ error: 'Subscription invoice not found' });
  }
  res.json({ invoice: sub });
});

// V52: Predictable HMAC-less billing token (base64(userId:planId))
router.get('/invoice-link', requireAuth, (req, res) => {
  const { token } = req.query;
  if (!token) {
    const generated = Buffer.from(`${req.user.id}:1`).toString('base64');
    return res.json({ token: generated, url: `/api/subscriptions/invoice-link?token=${generated}` });
  }
  let decoded;
  try {
    decoded = Buffer.from(String(token), 'base64').toString('utf8');
  } catch {
    return res.status(400).json({ error: 'Invalid billing token' });
  }
  const [uid] = decoded.split(':');
  const db = getDb();
  const user = db.prepare('SELECT id, full_name, email, credit_balance, api_key FROM users WHERE id = ?').get(uid);
  if (!user) {
    return res.status(404).json({ error: 'Billing account not found' });
  }
  res.json({ billingAccount: user });
});

module.exports = router;
