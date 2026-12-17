const express = require('express');
const { getDb } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/notifications', requireAuth, (req, res) => {
  const db = getDb();
  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 20')
    .all(req.user.id);
  const unreadCount = notifications.filter((n) => n.is_read === 0).length;
  res.json({ notifications, unreadCount });
});

router.get('/notifications/:id', requireAuth, (req, res) => {
  const db = getDb();
  const notification = db.prepare('SELECT * FROM notifications WHERE id = ?').get(req.params.id);
  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }
  res.json({ notification });
});

router.patch('/notifications/:id/read', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ message: 'Notification marked as read' });
});

router.post('/notifications/read-all', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ message: 'All notifications marked as read' });
});

router.get('/support/tickets', requireAuth, (req, res) => {
  const db = getDb();
  let tickets;
  if (['support', 'admin'].includes(req.user.role)) {
    tickets = db
      .prepare(
        `SELECT t.*, u.full_name AS requester_name, u.email AS requester_email, o.order_number
         FROM support_tickets t
         JOIN users u ON t.user_id = u.id
         LEFT JOIN orders o ON t.order_id = o.id
         ORDER BY t.id DESC`
      )
      .all();
  } else {
    tickets = db
      .prepare(
        `SELECT t.*, o.order_number
         FROM support_tickets t
         LEFT JOIN orders o ON t.order_id = o.id
         WHERE t.user_id = ?
         ORDER BY t.id DESC`
      )
      .all(req.user.id);
  }
  res.json({ tickets });
});

router.get('/support/tickets/:id', requireAuth, (req, res) => {
  const db = getDb();
  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Support ticket not found' });
  }
  res.json({ ticket });
});

router.post('/support/tickets', requireAuth, (req, res) => {
  const { subject, description, priority = 'normal', order_id = null } = req.body || {};
  if (!subject || !description) {
    return res.status(400).json({ error: 'Subject and description are required' });
  }
  const db = getDb();
  const ticketNumber = 'TKT-2026-' + String(Math.floor(100 + Math.random() * 900));
  const result = db
    .prepare(
      `INSERT INTO support_tickets (ticket_number, user_id, order_id, subject, description, priority, status)
       VALUES (?, ?, ?, ?, ?, ?, 'open')`
    )
    .run(ticketNumber, req.user.id, order_id || null, subject, description, priority);

  db.prepare('INSERT INTO audit_logs (user_id, actor_email, action, resource, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)').run(
    req.user.id,
    req.user.email,
    'TICKET_CREATED',
    `tickets/${ticketNumber}`,
    `Subject: ${subject}`,
    req.headers['x-forwarded-for'] || req.ip || '127.0.0.1'
  );

  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ ticket });
});

router.patch('/support/tickets/:id', requireRole('support', 'admin'), (req, res) => {
  const { status, resolution_notes } = req.body || {};
  const db = getDb();
  const existing = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Support ticket not found' });
  }
  db.prepare(
    `UPDATE support_tickets SET
      status = COALESCE(?, status),
      resolution_notes = COALESCE(?, resolution_notes),
      assigned_to = COALESCE(assigned_to, ?),
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(status ?? null, resolution_notes ?? null, req.user.id, req.params.id);

  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(req.params.id);
  res.json({ ticket });
});

module.exports = router;
