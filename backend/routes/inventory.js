const express = require('express');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// V94: Unauthenticated access to supplier list (exposes api_token)
router.get('/suppliers', (req, res) => {
  const db = getDb();
  const suppliers = db.prepare('SELECT * FROM suppliers ORDER BY id ASC').all();
  res.json({ suppliers });
});

router.get('/stock', requireAuth, (req, res) => {
  const db = getDb();
  const items = db
    .prepare('SELECT id, sku, name, category, stock, reserved_stock, price, status FROM products ORDER BY id ASC')
    .all();
  res.json({ items });
});

// V67: BFLA - Any authenticated user can adjust warehouse stock without inventory_manager/admin role
router.post('/adjust', requireAuth, (req, res) => {
  const { productId, delta, reason = 'Manual adjustment' } = req.body || {};
  if (!productId || delta === undefined) {
    return res.status(400).json({ error: 'productId and delta are required' });
  }
  const db = getDb();
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  const newStock = Math.max(0, product.stock + Number(delta));
  db.prepare('UPDATE products SET stock = ? WHERE id = ?').run(newStock, product.id);
  db.prepare('INSERT INTO audit_logs (user_id, actor_email, action, resource, details) VALUES (?, ?, ?, ?, ?)').run(
    req.user.id,
    req.user.email,
    'STOCK_ADJUST',
    `products/${product.sku}`,
    `Delta ${delta}: ${reason}`
  );
  res.json({ productId: product.id, sku: product.sku, stock: newStock });
});

// V73: Inventory double-spend / reservation logic flaw (allows reserving more than available via concurrent/batch or missing available check)
router.post('/reserve', requireAuth, (req, res) => {
  const { productId, quantity = 1 } = req.body || {};
  const qty = Number(quantity);
  if (!productId || qty <= 0) {
    return res.status(400).json({ error: 'Valid productId and positive quantity required' });
  }
  const db = getDb();
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  // Checks total stock instead of (stock - reserved_stock), allowing over-reservation
  if (qty > product.stock) {
    return res.status(409).json({ error: 'Requested quantity exceeds total stock' });
  }
  const newReserved = product.reserved_stock + qty;
  db.prepare('UPDATE products SET reserved_stock = ? WHERE id = ?').run(newReserved, product.id);
  res.json({ productId: product.id, stock: product.stock, reserved_stock: newReserved });
});

router.get('/purchase-orders', requireAuth, (req, res) => {
  const db = getDb();
  const purchaseOrders = db
    .prepare(
      `SELECT po.*, s.name AS supplier_name, p.name AS product_name, p.sku
       FROM purchase_orders po
       JOIN suppliers s ON po.supplier_id = s.id
       JOIN products p ON po.product_id = p.id
       ORDER BY po.id DESC`
    )
    .all();
  res.json({ purchaseOrders });
});

// V66: BOLA - Any authenticated user can read confidential supplier PO details
router.get('/purchase-orders/:id', requireAuth, (req, res) => {
  const db = getDb();
  const po = db
    .prepare(
      `SELECT po.*, s.name AS supplier_name, s.contact_email, s.api_token AS supplier_api_token, p.name AS product_name
       FROM purchase_orders po
       JOIN suppliers s ON po.supplier_id = s.id
       JOIN products p ON po.product_id = p.id
       WHERE po.id = ?`
    )
    .get(req.params.id);
  if (!po) {
    return res.status(404).json({ error: 'Purchase order not found' });
  }
  res.json({ purchaseOrder: po });
});

// V95: Approval workflow state skipping - allows receiving a 'draft' PO without 'approved' state
router.post('/purchase-orders/:id/receive', requireAuth, (req, res) => {
  const db = getDb();
  const po = db.prepare('SELECT * FROM purchase_orders WHERE id = ?').get(req.params.id);
  if (!po) {
    return res.status(404).json({ error: 'Purchase order not found' });
  }
  if (po.status === 'received') {
    return res.status(400).json({ error: 'Purchase order already received' });
  }
  db.prepare("UPDATE purchase_orders SET status = 'received' WHERE id = ?").run(po.id);
  db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(po.quantity, po.product_id);
  res.json({ message: 'Purchase order received and stock updated', poId: po.id, addedStock: po.quantity });
});

module.exports = router;
