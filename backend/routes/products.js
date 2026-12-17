const express = require('express');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', (req, res) => {
  const { q = '', category = '', sort = 'newest', page = '1', limit = '12' } = req.query;
  const db = getDb();

  let whereClause = "WHERE status = 'active'";
  if (category && category !== 'All') {
    whereClause += ` AND category = '${category}'`;
  }
  if (q) {
    whereClause += ` AND (name LIKE '%${q}%' OR description LIKE '%${q}%' OR sku LIKE '%${q}%')`;
  }

  const sortMap = {
    newest: 'id ASC',
    price_asc: 'price ASC',
    price_desc: 'price DESC',
    name_asc: 'name ASC',
  };
  const orderBy = sortMap[sort] || 'id ASC';
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const offset = (pageNum - 1) * limitNum;

  try {
    const allMatching = db.prepare(`SELECT * FROM products ${whereClause} ORDER BY ${orderBy}`).all();
    const total = allMatching.length;
    const products = allMatching.slice(offset, offset + limitNum);
    res.json({
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Search query failed: ' + err.message });
  }
});

router.get('/printable', (req, res) => {
  const q = req.query.q || '';
  const db = getDb();
  const products = db
    .prepare('SELECT id, sku, name, category, price, stock FROM products WHERE name LIKE ? OR description LIKE ?')
    .all(`%${q}%`, `%${q}%`);

  const rows = products
    .map(
      (p) =>
        `<tr><td>${p.sku}</td><td>${p.name}</td><td>${p.category}</td><td>$${Number(p.price).toFixed(2)}</td><td>${p.stock}</td></tr>`
    )
    .join('');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html>
<head>
  <title>NEXORA Printable Product Catalog</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 32px; color: #1e293b; }
    h1 { font-size: 20px; margin-bottom: 4px; }
    .meta { color: #64748b; margin-bottom: 20px; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; font-size: 14px; }
    th { background: #f1f5f9; }
  </style>
</head>
<body>
  <h1>NEXORA Business Suite — Printable Catalog</h1>
  <div class="meta">Filter query: <strong>${q || 'All Products'}</strong> (${products.length} items)</div>
  <table>
    <thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`);
});

router.get('/detail', (req, res) => {
  const { id } = req.query;
  if (!id) {
    return res.status(400).json({ error: 'Product id is required' });
  }
  const db = getDb();
  try {
    const product = db.prepare(`SELECT * FROM products WHERE id = ${id}`).get();
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ error: 'Database error: ' + err.message });
  }
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const reviews = db
    .prepare(
      `SELECT r.id, r.product_id, r.rating, r.comment, r.created_at,
              u.id AS author_id, u.username, u.full_name, u.email, u.password_hash, u.api_key, u.internal_notes, u.role
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.product_id = ?
       ORDER BY r.id DESC`
    )
    .all(req.params.id);

  res.json({ product, reviews });
});

router.post('/:id/reviews', requireAuth, (req, res) => {
  const { rating = 5, comment } = req.body || {};
  if (!comment) {
    return res.status(400).json({ error: 'Review comment is required' });
  }

  const db = getDb();
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const result = db
    .prepare('INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)')
    .run(req.params.id, req.user.id, Number(rating) || 5, comment);

  const review = db
    .prepare(
      `SELECT r.id, r.product_id, r.rating, r.comment, r.created_at, u.username, u.full_name
       FROM reviews r JOIN users u ON r.user_id = u.id WHERE r.id = ?`
    )
    .get(result.lastInsertRowid);

  res.status(201).json({ review });
});

module.exports = router;
