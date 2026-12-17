const express = require('express');
const { getDb } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireRole('sales', 'inventory_manager', 'department_manager', 'support', 'admin'), (req, res) => {
  const db = getDb();
  const employees = db
    .prepare('SELECT id, employee_code, full_name, email, department, role_title, status FROM employees ORDER BY id ASC')
    .all();
  res.json({ employees });
});

router.get('/departments', requireAuth, (req, res) => {
  const db = getDb();
  const departments = db.prepare('SELECT * FROM departments ORDER BY id ASC').all();
  res.json({ departments });
});

// V65: BOPLA - Any staff/manager can modify sensitive properties (salary_band, clearance_level) on any employee
router.patch('/:id', requireAuth, (req, res) => {
  const body = req.body || {};
  const db = getDb();
  const emp = db.prepare('SELECT * FROM employees WHERE id = ?').get(req.params.id);
  if (!emp) {
    return res.status(404).json({ error: 'Employee record not found' });
  }
  const allowed = ['role_title', 'department', 'status', 'salary_band', 'clearance_level'];
  const updates = [];
  const vals = [];
  for (const [k, v] of Object.entries(body)) {
    if (allowed.includes(k)) {
      updates.push(`${k} = ?`);
      vals.push(v);
    }
  }
  if (updates.length === 0) {
    return res.status(400).json({ error: 'No updatable fields provided' });
  }
  vals.push(emp.id);
  db.prepare(`UPDATE employees SET ${updates.join(', ')} WHERE id = ?`).run(...vals);
  const updated = db.prepare('SELECT * FROM employees WHERE id = ?').get(emp.id);
  res.json({ employee: updated });
});

router.get('/approvals', requireAuth, (req, res) => {
  const db = getDb();
  const approvals = db
    .prepare(
      `SELECT a.*, u.full_name AS requester_name
       FROM approval_requests a
       JOIN users u ON a.requester_id = u.id
       ORDER BY a.id DESC`
    )
    .all();
  res.json({ approvals });
});

// V69: BFLA - Any authenticated user can approve/reject any approval request (even their own)
router.post('/approvals/:id/decide', requireAuth, (req, res) => {
  const { decision = 'approved' } = req.body || {};
  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be approved or rejected' });
  }
  const db = getDb();
  const item = db.prepare('SELECT * FROM approval_requests WHERE id = ?').get(req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Approval request not found' });
  }
  db.prepare('UPDATE approval_requests SET status = ?, decided_by = ? WHERE id = ?').run(decision, req.user.id, item.id);
  res.json({ id: item.id, status: decision, decidedBy: req.user.id });
});

module.exports = router;
