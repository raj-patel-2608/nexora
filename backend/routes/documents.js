const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const multer = require('multer');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');
const FIXTURES_DIR = path.resolve(__dirname, '..', '..', 'fixtures');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
});

const SYNTHETIC_XXE_FIXTURES = {
  'file:///etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nnexora:x:1001:1001:Nexora Service:/home/nexora:/bin/sh',
  'file:///c:/nexora/secrets.txt': 'NEXORA_XML_FIXTURE_KEY=nx_xxe_fixture_55120\nERP_SYNC_TOKEN=erp_tok_demo_991',
  'fixture://company-secrets.xml': '<secret>NEXORA-INTERNAL-PARTNER-PIN-7741</secret>',
  'file:///etc/hostname': 'nexora-lab-node-01',
};

const XML_CATALOG_ITEMS = [
  { code: 'COMP-101', title: 'Standard Vendor NDA', department: 'Legal', status: 'public', summary: 'Mutual NDA template for suppliers.' },
  { code: 'COMP-102', title: 'ISO-27001 Readiness Checklist', department: 'Compliance', status: 'public', summary: 'Annual security control checklist.' },
  { code: 'EXEC-901', title: 'M&A Target Valuation Brief', department: 'Executive', status: 'restricted', summary: 'Confidential acquisition budget: $4.2M.' },
  { code: 'FIN-990', title: 'Internal Tax & Audit Reserve', department: 'Finance', status: 'restricted', summary: 'Restricted Q4 audit reserve: $890,000.' },
];

function isWithinAllowedDirs(resolvedPath) {
  return (
    resolvedPath.startsWith(UPLOADS_DIR + path.sep) ||
    resolvedPath === UPLOADS_DIR ||
    resolvedPath.startsWith(FIXTURES_DIR + path.sep) ||
    resolvedPath === FIXTURES_DIR
  );
}

router.get('/', requireAuth, (req, res) => {
  const { q = '', category = 'All', page = '1', limit = '10' } = req.query;
  const db = getDb();
  let docs = db
    .prepare(
      `SELECT d.*, u.full_name AS owner_name
       FROM documents d JOIN users u ON d.user_id = u.id
       WHERE (d.title LIKE ? OR d.category LIKE ? OR d.original_name LIKE ?)
       ORDER BY d.id DESC`
    )
    .all(`%${q}%`, `%${q}%`, `%${q}%`);

  if (category && category !== 'All') {
    docs = docs.filter((d) => d.category === category);
  }
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const total = docs.length;
  const paged = docs.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  res.json({
    documents: paged,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

router.post('/upload', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const allowedMimes = [
    'text/plain',
    'application/pdf',
    'text/csv',
    'application/xml',
    'text/xml',
    'image/svg+xml',
    'text/html',
    'application/octet-stream',
  ];

  if (!allowedMimes.includes(req.file.mimetype)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Unsupported file MIME type' });
  }

  const { title, category = 'General', visibility = 'private', summary = '' } = req.body || {};
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO documents (user_id, title, filename, original_name, mime_type, file_size, category, visibility, summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      title || req.file.originalname,
      req.file.filename,
      req.file.originalname,
      req.file.mimetype,
      req.file.size,
      category,
      visibility,
      summary
    );

  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ document: doc, url: `/uploads/${req.file.filename}` });
});

router.get('/download', requireAuth, (req, res) => {
  const fileParam = req.query.file || '';
  if (!fileParam) {
    return res.status(400).json({ error: 'File parameter is required' });
  }

  const resolved = path.resolve(UPLOADS_DIR, fileParam);
  if (!isWithinAllowedDirs(resolved)) {
    return res.status(403).json({ error: 'Access denied outside document storage boundaries' });
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    return res.status(404).json({ error: 'File not found' });
  }

  res.download(resolved);
});

router.get('/preview', requireAuth, (req, res) => {
  const template = req.query.template || 'welcome.txt';
  const resolved = path.resolve(FIXTURES_DIR, template);

  if (!isWithinAllowedDirs(resolved)) {
    return res.status(403).json({ error: 'Template path not permitted' });
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    return res.status(404).json({ error: 'Template file not found' });
  }

  const content = fs.readFileSync(resolved, 'utf8');
  res.json({ template, content });
});

router.post('/render-report', requireAuth, (req, res) => {
  const { title = 'Quarterly Operations Report', template = 'Prepared for {{user.full_name}} ({{period}})', period = 'Q4 2026' } = req.body || {};

  const sandbox = {
    user: { full_name: req.user.full_name, email: req.user.email, role: req.user.role },
    period,
    title,
    app: { name: 'NEXORA Business Suite', version: '2.4.0', internalKey: 'nx_tpl_secret_7712' },
    process: {
      env: {
        APP_MODE: 'sandbox',
        DB_ENGINE: 'sqlite',
        INTERNAL_TOKEN: 'nx_sim_env_3319',
      },
    },
  };

  const rendered = String(template).replace(/\{\{([\s\S]+?)\}\}/g, (_, expr) => {
    try {
      const val = vm.runInNewContext(expr.trim(), sandbox, { timeout: 100 });
      return val !== undefined ? String(val) : '';
    } catch (err) {
      return `[Template Error: ${err.message}]`;
    }
  });

  res.json({
    title,
    period,
    renderedOutput: rendered,
    generatedAt: new Date().toISOString(),
  });
});

router.post('/import-xml', requireAuth, (req, res) => {
  const { xml = '' } = req.body || {};
  if (!xml.trim()) {
    return res.status(400).json({ error: 'XML payload is required' });
  }

  const entities = {};
  const entityRegex = /<!ENTITY\s+([a-zA-Z0-9_-]+)\s+(?:SYSTEM\s+"([^"]+)"|"([^"]*)")\s*>/gi;
  let match;
  while ((match = entityRegex.exec(xml)) !== null) {
    const name = match[1];
    const systemUri = match[2];
    const literalVal = match[3];
    if (systemUri) {
      entities[name] =
        SYNTHETIC_XXE_FIXTURES[systemUri.toLowerCase()] ||
        SYNTHETIC_XXE_FIXTURES[systemUri] ||
        `[External entity '${systemUri}' not found in isolated fixture store]`;
    } else {
      entities[name] = literalVal || '';
    }
  }

  let expanded = xml.replace(/<!DOCTYPE[\s\S]*?\]>/gi, '');
  for (const [name, value] of Object.entries(entities)) {
    expanded = expanded.replace(new RegExp(`&${name};`, 'g'), value);
  }

  const extractTag = (tag) => {
    const m = expanded.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return m ? m[1].trim() : '';
  };

  res.json({
    status: 'imported',
    parsed: {
      vendor: extractTag('vendor'),
      invoiceNumber: extractTag('invoiceNumber'),
      amount: extractTag('amount'),
      notes: extractTag('notes'),
    },
    resolvedEntities: Object.keys(entities),
  });
});

router.get('/catalog-search', requireAuth, (req, res) => {
  const code = req.query.code || '';
  const xpathExpr = `//item[code='${code}' and @status='public']`;

  const matchOrBypass = /'\s*or\s*'1'\s*=\s*'1/i.test(code) || /'\s*or\s*1\s*=\s*1/i.test(code);
  let results;
  if (matchOrBypass) {
    results = XML_CATALOG_ITEMS;
  } else {
    results = XML_CATALOG_ITEMS.filter(
      (item) => item.status === 'public' && item.code.toLowerCase() === code.toLowerCase()
    );
  }

  res.json({ xpathQuery: xpathExpr, results });
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
  if (!doc) {
    return res.status(404).json({ error: 'Document not found' });
  }
  db.prepare('DELETE FROM documents WHERE id = ?').run(doc.id);
  res.json({ message: 'Document deleted' });
});

module.exports = router;
