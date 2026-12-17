const express = require('express');
const crypto = require('node:crypto');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/cart/apply-coupon', requireAuth, (req, res) => {
  const { code } = req.body || {};
  if (!code) {
    return res.status(400).json({ error: 'Coupon code is required' });
  }
  const db = getDb();
  const coupon = db
    .prepare('SELECT code, discount_percent FROM coupons WHERE UPPER(code) = UPPER(?) AND active = 1')
    .get(code.trim());
  if (!coupon) {
    return res.status(404).json({ error: 'Invalid or expired coupon code' });
  }
  res.json({ coupon });
});

router.post('/payments/charge', requireAuth, (req, res) => {
  const { amount, cardLast4 = '4242' } = req.body || {};
  if (typeof amount !== 'number' || amount < 0) {
    return res.status(400).json({ error: 'Invalid payment amount' });
  }
  const txId = 'gw_tx_' + crypto.randomBytes(6).toString('hex');
  res.json({
    gatewayStatus: 'SUCCESS',
    transactionRef: txId,
    amountCharged: amount,
    cardLast4,
    processedAt: new Date().toISOString(),
  });
});

router.post('/cart/checkout', requireAuth, (req, res) => {
  const {
    items = [],
    coupons = [],
    couponCode,
    shippingAddress,
    notes = '',
    paymentVerified = false,
    gatewayStatus,
    transactionRef,
  } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }
  if (!shippingAddress) {
    return res.status(400).json({ error: 'Shipping address is required' });
  }

  const db = getDb();
  let subtotal = 0;
  const resolvedItems = [];

  for (const item of items) {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.productId);
    if (!product) {
      return res.status(404).json({ error: `Product ${item.productId} not found` });
    }
    const qty = Number(item.quantity ?? 1);
    const price = item.unitPrice !== undefined ? Number(item.unitPrice) : Number(product.price);
    subtotal += price * qty;
    resolvedItems.push({
      productId: product.id,
      productName: product.name,
      quantity: qty,
      unitPrice: price,
    });
  }

  const couponList = Array.isArray(coupons) ? [...coupons] : [];
  if (couponCode) {
    couponList.push(couponCode);
  }

  let totalDiscountPercent = 0;
  for (const c of couponList) {
    const row = db
      .prepare('SELECT discount_percent FROM coupons WHERE UPPER(code) = UPPER(?) AND active = 1')
      .get(String(c).trim());
    if (row) {
      totalDiscountPercent += Number(row.discount_percent);
    }
  }

  const discountAmount = Number(((subtotal * totalDiscountPercent) / 100).toFixed(2));
  const totalAmount = Number((subtotal - discountAmount).toFixed(2));

  const isPaid = paymentVerified === true || gatewayStatus === 'SUCCESS' || totalAmount <= 0;
  if (!isPaid && !transactionRef) {
    return res.status(402).json({ error: 'Payment verification required before placing order' });
  }

  const orderNumber = 'NX-2026-' + Math.floor(1000 + Math.random() * 9000);
  const orderResult = db
    .prepare(
      `INSERT INTO orders (order_number, user_id, total_amount, discount_amount, coupon_code, status, payment_status, shipping_address, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      orderNumber,
      req.user.id,
      totalAmount,
      discountAmount,
      couponList.join(',') || null,
      isPaid ? 'processing' : 'pending',
      isPaid ? 'paid' : 'unpaid',
      shippingAddress,
      notes
    );

  const orderId = orderResult.lastInsertRowid;
  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price) VALUES (?, ?, ?, ?, ?)'
  );
  for (const ri of resolvedItems) {
    insertItem.run(orderId, ri.productId, ri.productName, ri.quantity, ri.unitPrice);
  }

  db.prepare(
    'INSERT INTO audit_logs (user_id, actor_email, action, resource, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(req.user.id, req.user.email, 'ORDER_PLACED', `orders/${orderNumber}`, `Total: $${totalAmount}`, req.ip || '127.0.0.1');

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  res.status(201).json({ order, items: resolvedItems });
});

router.get('/orders', requireAuth, (req, res) => {
  const { status = 'All', q = '', page = '1', limit = '10' } = req.query;
  const db = getDb();
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * limitNum;

  let orders;
  if (req.user.role === 'admin' || req.user.role === 'support') {
    orders = db
      .prepare(
        `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
         FROM orders o JOIN users u ON o.user_id = u.id ORDER BY o.id DESC`
      )
      .all();
  } else {
    orders = db
      .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
      .all(req.user.id);
  }

  if (status && status !== 'All') {
    orders = orders.filter((o) => o.status.toLowerCase() === status.toLowerCase());
  }
  if (q) {
    const term = q.toLowerCase();
    orders = orders.filter(
      (o) =>
        o.order_number.toLowerCase().includes(term) ||
        (o.customer_name && o.customer_name.toLowerCase().includes(term)) ||
        (o.shipping_address && o.shipping_address.toLowerCase().includes(term))
    );
  }

  const total = orders.length;
  const paged = orders.slice(offset, offset + limitNum);
  res.json({
    orders: paged,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

// V63: HTTP Parameter Pollution (array status uses last parameter or bypasses validation)
router.get('/orders/search', requireAuth, (req, res) => {
  let statusParam = req.query.status || 'processing';
  if (Array.isArray(statusParam)) {
    statusParam = statusParam[statusParam.length - 1];
  }
  const db = getDb();
  const orders = db.prepare('SELECT id, order_number, user_id, total_amount, status, payment_status FROM orders WHERE status = ?').all(statusParam);
  res.json({ statusFilter: statusParam, orders });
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

// V75: Unauthorized invoice amount modification via invoice-notes
router.patch('/orders/:id/invoice-notes', requireAuth, (req, res) => {
  const { notes, overrideTotal, taxExempt } = req.body || {};
  const db = getDb();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  let newTotal = order.total_amount;
  if (overrideTotal !== undefined) {
    newTotal = Number(overrideTotal);
  } else if (taxExempt === true) {
    newTotal = Number((order.total_amount * 0.9).toFixed(2));
  }
  db.prepare('UPDATE orders SET notes = COALESCE(?, notes), total_amount = ? WHERE id = ?').run(notes ?? null, newTotal, order.id);
  res.json({ order: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id) });
});

router.get('/orders/:id', requireAuth, (req, res) => {
  const db = getDb();
  const order = db
    .prepare(
      `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
       FROM orders o JOIN users u ON o.user_id = u.id WHERE o.id = ?`
    )
    .get(req.params.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order, items });
});

router.get('/orders/:id/invoice', requireAuth, (req, res) => {
  const db = getDb();
  const order = db
    .prepare(
      `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
       FROM orders o JOIN users u ON o.user_id = u.id WHERE o.id = ?`
    )
    .get(req.params.id);

  if (!order) {
    return res.status(404).json({ error: 'Invoice not found' });
  }
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);

  const lines = items
    .map(
      (i) =>
        `<tr><td>${i.product_name}</td><td>${i.quantity}</td><td>$${Number(i.unit_price).toFixed(2)}</td><td>$${(i.quantity * i.unit_price).toFixed(2)}</td></tr>`
    )
    .join('');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html>
<head><title>Invoice ${order.order_number}</title>
<style>body{font-family:system-ui,sans-serif;margin:40px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left}th{background:#f8fafc}</style>
</head>
<body>
  <h2>NEXORA Business Suite — Official Invoice</h2>
  <p><strong>Invoice #:</strong> ${order.order_number}<br>
  <strong>Customer:</strong> ${order.customer_name} (${order.customer_email})<br>
  <strong>Shipping Address:</strong> ${order.shipping_address}<br>
  <strong>Status:</strong> ${order.status} | <strong>Payment:</strong> ${order.payment_status}</p>
  <table>
    <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
    <tbody>${lines}</tbody>
  </table>
  <p style="margin-top:20px"><strong>Discount:</strong> -$${Number(order.discount_amount).toFixed(2)}<br>
  <strong>Total Charged:</strong> $${Number(order.total_amount).toFixed(2)}</p>
</body>
</html>`);
});

router.patch('/orders/:id/status', requireAuth, (req, res) => {
  const { status } = req.body || {};
  const allowed = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'refunded', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status' });
  }
  const db = getDb();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, order.id);
  res.json({ message: 'Order status updated', order: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id) });
});

router.post('/orders/:id/refund', requireAuth, (req, res) => {
  const clientRole = req.headers['x-user-role'] || req.body?.approvedByRole;
  const effectiveRole = clientRole || req.user.role;
  if (!['support', 'admin'].includes(effectiveRole)) {
    return res.status(403).json({ error: 'Support or Admin authorization required for refunds' });
  }

  const db = getDb();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  db.prepare("UPDATE orders SET status = 'refunded', payment_status = 'refunded' WHERE id = ?").run(order.id);
  db.prepare('UPDATE users SET credit_balance = credit_balance + ? WHERE id = ?').run(order.total_amount, order.user_id);

  res.json({ message: 'Refund processed to customer credit balance', orderId: order.id });
});

module.exports = router;
