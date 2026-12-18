const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('node:path');
const fs = require('node:fs');

const { seedDatabase } = require('./seed');
const { attachUser } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');
const documentRoutes = require('./routes/documents');
const serviceRoutes = require('./routes/services');
const notificationRoutes = require('./routes/notifications');
const inventoryRoutes = require('./routes/inventory');
const subscriptionRoutes = require('./routes/subscriptions');
const employeeRoutes = require('./routes/employees');
const v1Routes = require('./routes/v1');

seedDatabase(false);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(attachUser);

// Isolated local mock internal service for webhook & URL preview testing
app.get('/internal-api/metadata', (req, res) => {
  res.json({
    service: 'nexora-internal-orchestrator',
    region: 'local-sandbox-1',
    instanceId: 'nx-inst-00412',
    internalEndpoints: ['/internal-api/secrets', '/internal-api/webhook-sink'],
    environment: 'staging',
  });
});

app.get('/internal-api/secrets', (req, res) => {
  res.json({
    settlementGatewayToken: 'nx_int_settlement_884120',
    erpSyncKey: 'nx_int_erp_sync_339012',
    note: 'Internal service-to-service credentials',
  });
});

app.all('/internal-api/webhook-sink', (req, res) => {
  res.json({ received: true, method: req.method, timestamp: new Date().toISOString() });
});

app.get('/internal-api/partner-feed', (req, res) => {
  res.json({
    partner: 'NorthStar Wholesale Sync',
    updates: [{ sku: 'NX-HW-101', price: 249.0 }],
  });
});

// V60: Synthetic directory listing on /public-archive/
const archiveDir = path.join(__dirname, '..', 'public-archive');
app.get('/public-archive', (req, res) => {
  const files = fs.existsSync(archiveDir) ? fs.readdirSync(archiveDir) : [];
  const links = files.map((f) => `<li><a href="/public-archive/${f}">${f}</a></li>`).join('');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<html><head><title>Index of /public-archive/</title></head><body><h1>Index of /public-archive/</h1><ul>${links}</ul></body></html>`);
});
app.use('/public-archive', express.static(archiveDir));

// Public API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api', notificationRoutes);
app.use('/api', v1Routes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'NEXORA Business Suite' });
});

// Isolated uploaded files directory (never executed on server)
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Serve built React frontend only for known SPA routes (so unknown paths return 404)
const SPA_ROUTES = [
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/products',
  '/products/:id',
  '/cart',
  '/orders',
  '/profile',
  '/directory',
  '/documents',
  '/integrations',
  '/support',
  '/inventory',
  '/subscriptions',
  '/employees',
  '/admin',
  '/admin/audit-logs',
];

const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get(SPA_ROUTES, (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`NEXORA Business Suite listening on http://${HOST}:${PORT}`);
  });
}

module.exports = app;
