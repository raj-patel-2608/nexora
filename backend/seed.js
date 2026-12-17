const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { getDb, initSchema } = require('./db');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function ensureUploadsAndSeedFiles() {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const sampleFiles = [
    { name: 'q3-procurement-summary.txt', content: 'NEXORA Q3 Procurement Summary\nTotal Purchase Orders: 42\nApproved Vendors: 18\nStatus: Finalized\n' },
    { name: 'vendor-onboarding-guide.txt', content: 'Vendor Onboarding Guide\n1. Submit W-9 and Business License.\n2. Configure webhook endpoint in Integrations.\n3. Confirm billing contact.\n' },
    { name: 'internal-audit-draft.txt', content: 'CONFIDENTIAL - Internal Audit Draft\nReviewing Q4 discount codes and refund approvals.\nContact: admin@nexora-corp.local\n' },
    { name: 'sla-enterprise-2026.txt', content: 'NEXORA Enterprise SLA 2026\nUptime Commitment: 99.95%\nPriority Support Response: < 2 hours.\n' },
    { name: 'hardware-warranty-terms.txt', content: 'NEXORA Hardware Warranty Terms\n3-year advance replacement coverage on all Nexora Pro Dock and Networking hardware.\n' },
    { name: 'q4-inventory-forecast.csv', content: 'SKU,Product,CurrentStock,ReorderPoint\nNX-HW-101,Nexora Pro Dock USB-C,38,15\nNX-NET-501,Nexora SD-WAN Edge Gateway,19,10\nNX-SW-202,CloudSync Enterprise Seat,150,25\n' },
    { name: 'acme-master-services-agreement.txt', content: 'Master Services Agreement - Acme Retail\nEffective Date: 2026-01-15\nPayment Terms: Net-30\n' },
    { name: 'summit-ops-po-schedule.txt', content: 'Summit Operations Blanket Purchase Order Schedule\nAuthorized Buyer: Bob Kim\nAnnual Cap: $25,000\n' },
    { name: 'security-whitepaper-summary.txt', content: 'NEXORA Platform Architecture Overview\nEncrypted storage, role-based access, and audit logging across all modules.\n' },
    { name: 'eu-gdpr-dpa-template.txt', content: 'Standard Data Processing Addendum (DPA)\nVersion 3.1 - Applicable to EU-Central enterprise tenants.\n' },
  ];

  for (const f of sampleFiles) {
    const target = path.join(uploadsDir, f.name);
    if (!fs.existsSync(target)) {
      fs.writeFileSync(target, f.content, 'utf8');
    }
  }
}

function seedDatabase(force = false) {
  const db = getDb();
  initSchema(db);
  ensureUploadsAndSeedFiles();

  const existingCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (existingCount > 0 && !force) {
    return false;
  }

  if (force) {
    db.exec(`
      DELETE FROM approval_requests;
      DELETE FROM subscriptions;
      DELETE FROM subscription_plans;
      DELETE FROM purchase_orders;
      DELETE FROM suppliers;
      DELETE FROM employees;
      DELETE FROM departments;
      DELETE FROM support_tickets;
      DELETE FROM notifications;
      DELETE FROM order_items;
      DELETE FROM orders;
      DELETE FROM reviews;
      DELETE FROM addresses;
      DELETE FROM sessions;
      DELETE FROM documents;
      DELETE FROM webhooks;
      DELETE FROM audit_logs;
      DELETE FROM coupons;
      DELETE FROM products;
      DELETE FROM users;
      DELETE FROM app_settings;
      DELETE FROM sqlite_sequence;
    `);
  }

  const insertUser = db.prepare(`
    INSERT INTO users (username, email, password_hash, full_name, role, account_status, job_title, bio, phone, department, credit_balance, api_key, reset_token, internal_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // IDs 1-4 preserved identically
  insertUser.run('admin', 'admin@nexora-corp.local', hashPassword('Admin@Nexora2026!'), 'Marcus Sterling', 'admin', 'active', 'Platform Administrator', 'Overseeing NEXORA enterprise operations and platform governance.', '+1-555-0102', 'IT Operations', 5000.0, 'nx_live_admin_9f82a1b4c3d5e6f7', null, 'Primary system administrator account.');
  insertUser.run('support_sophia', 'support@nexora-corp.local', hashPassword('Support#2026'), 'Sophia Chen', 'support', 'active', 'Senior Support Agent', 'Helping customers with order fulfillment, returns, and account inquiries.', '+1-555-0103', 'Customer Success', 250.0, 'nx_live_supp_4a12c9e8d7b6f501', null, 'Authorized for Tier-2 refunds up to $500.');
  insertUser.run('alice_m', 'alice.morgan@acme-retail.test', hashPassword('AlicePass123'), 'Alice Morgan', 'customer', 'active', 'Procurement Lead', 'Managing office hardware and SaaS licensing for Acme Retail.', '+1-555-0144', 'Purchasing', 120.0, 'nx_live_cust_71c3a90b2d4e8f12', null, 'VIP corporate buyer - Net-30 eligible.');
  insertUser.run('bob_k', 'bob.kim@summit-ops.test', hashPassword('BobPass123'), 'Bob Kim', 'customer', 'active', 'Operations Manager', 'Sourcing workstation equipment and cloud analytics modules.', '+1-555-0188', 'Operations', 45.0, 'nx_live_cust_39d1f44e8a2c7b90', null, 'Requested bulk pricing quote in Q3.');

  // Additional realistic staff & customer accounts (IDs 5-14)
  const extraUsers = [
    ['support_liam', 'liam.okafor@nexora-corp.local', 'Support#2026', 'Liam Okafor', 'support', 'active', 'Technical Support Specialist', 'Handling hardware RMAs and webhook troubleshooting.', '+1-555-0109', 'Customer Success', 100.0, 'nx_live_supp_8b21d4e9c0f1a234', 'Tier-1 & RMA specialist.'],
    ['claire_r', 'claire.ross@vanguard-bio.test', 'ClairePass123', 'Claire Ross', 'customer', 'active', 'IT Director', 'Standardizing lab workstations and FIDO2 authentication.', '+1-555-0211', 'Information Technology', 340.0, 'nx_live_cust_55e2b1c4a9d80123', 'Enterprise healthcare account.'],
    ['daniel_p', 'daniel.patel@horizon-fin.test', 'DanielPass123', 'Daniel Patel', 'customer', 'active', 'VP of Infrastructure', 'Managing branch networking and BI analytics connectors.', '+1-555-0224', 'Infrastructure', 600.0, 'nx_live_cust_61f3c2d5b0e91234', 'Multi-branch deployment.'],
    ['emma_w', 'emma.wright@cobalt-media.test', 'EmmaPass123', 'Emma Wright', 'customer', 'active', 'Studio Operations Lead', 'Equipping creative teams with dual-4K docks and displays.', '+1-555-0238', 'Studio Ops', 75.0, 'nx_live_cust_72a4d3e6c1f02345', 'Standard corporate tier.'],
    ['frank_l', 'frank.lin@meridian-mfg.test', 'FrankPass123', 'Frank Lin', 'customer', 'active', 'Plant Systems Engineer', 'Deploying ruggedized edge gateways across 4 facilities.', '+1-555-0249', 'Engineering', 0.0, 'nx_live_cust_83b5e4f7d2a13456', 'Manufacturing partner.'],
    ['grace_h', 'grace.hernandez@veritas-law.test', 'GracePass123', 'Grace Hernandez', 'customer', 'active', 'Practice Administrator', 'Automating document retention and compliance workflows.', '+1-555-0255', 'Administration', 180.0, 'nx_live_cust_94c6f5a8e3b24567', 'Legal sector compliance.'],
    ['henry_b', 'henry.brooks@atlas-freight.test', 'HenryPass123', 'Henry Brooks', 'customer', 'suspended', 'Fleet Coordinator', 'Coordinating logistics hardware across regional hubs.', '+1-555-0263', 'Logistics', 0.0, 'nx_live_cust_05d7a6b9f4c35678', 'Account temporarily suspended pending billing verification.'],
    ['irene_k', 'irene.kowalski@nordic-energy.test', 'IrenePass123', 'Irene Kowalski', 'customer', 'active', 'Procurement Specialist', 'Sourcing annual software renewals and security tokens.', '+1-555-0271', 'Procurement', 210.0, 'nx_live_cust_16e8b7c0a5d46789', 'Annual contract renewal in Q4.'],
    ['jason_t', 'jason.turner@brightpath-edu.test', 'JasonPass123', 'Jason Turner', 'customer', 'active', 'Campus IT Manager', 'Managing faculty workstation peripherals and licensing.', '+1-555-0284', 'Campus IT', 95.0, 'nx_live_cust_27f9c8d1b6e57890', 'Education discount eligible.'],
    ['kelly_n', 'kelly.nguyen@solaris-health.test', 'KellyPass123', 'Kelly Nguyen', 'customer', 'active', 'Compliance Officer', 'Overseeing invoice automation and audit readiness.', '+1-555-0290', 'Compliance', 150.0, 'nx_live_cust_38a0d9e2c7f68901', 'Healthcare compliance tier.'],
    ['sales_rachel', 'rachel.adams@nexora-corp.local', 'Sales#2026', 'Rachel Adams', 'sales', 'active', 'Enterprise Account Executive', 'Managing enterprise quotes, subscriptions, and renewals.', '+1-555-0115', 'Sales & Revenue', 200.0, 'nx_live_sale_49b1e0f3d8a79012', 'West Coast enterprise sales.'],
    ['inv_marcus', 'omar.farooq@nexora-corp.local', 'Inventory#2026', 'Omar Farooq', 'inventory_manager', 'active', 'Warehouse & Inventory Lead', 'Managing supplier purchase orders and stock levels.', '+1-555-0118', 'Supply Chain', 150.0, 'nx_live_inv_50c2f1a4e9b80123', 'Primary warehouse coordinator.'],
    ['dept_victoria', 'victoria.shaw@nexora-corp.local', 'Manager#2026', 'Victoria Shaw', 'department_manager', 'active', 'VP of Business Operations', 'Approving departmental budgets, POs, and employee changes.', '+1-555-0121', 'Operations', 500.0, 'nx_live_mgr_61d3a2b5f0c91234', 'Department head approver.'],
  ];

  for (const u of extraUsers) {
    insertUser.run(u[0], u[1], hashPassword(u[2]), u[3], u[4], u[5], u[6], u[7], u[8], u[9], u[10], u[11], null, u[12]);
  }

  const insertAddress = db.prepare(`
    INSERT INTO addresses (user_id, label, street, city, state, postal_code, country, is_default)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAddress.run(3, 'HQ Office', '450 Market Street, Suite 300', 'San Francisco', 'CA', '94105', 'USA', 1);
  insertAddress.run(3, 'Warehouse West', '1820 Harbor Blvd', 'Oakland', 'CA', '94607', 'USA', 0);
  insertAddress.run(4, 'Main Branch', '780 Congress Ave', 'Austin', 'TX', '78701', 'USA', 1);
  insertAddress.run(6, 'Cambridge Lab', '210 Broadway, Floor 4', 'Cambridge', 'MA', '02139', 'USA', 1);
  insertAddress.run(7, 'Chicago Trading Desk', '155 N Wacker Dr', 'Chicago', 'IL', '60606', 'USA', 1);
  insertAddress.run(8, 'Burbank Studio', '3400 W Olive Ave', 'Burbank', 'CA', '91505', 'USA', 1);
  insertAddress.run(9, 'Detroit Plant 2', '9001 Michigan Ave', 'Detroit', 'MI', '48210', 'USA', 1);
  insertAddress.run(10, 'Midtown Chambers', '520 Madison Ave, Ste 1200', 'New York', 'NY', '10022', 'USA', 1);
  insertAddress.run(12, 'Denver Regional Office', '1700 Lincoln St', 'Denver', 'CO', '80203', 'USA', 1);
  insertAddress.run(13, 'Seattle Campus IT', '4000 15th Ave NE', 'Seattle', 'WA', '98195', 'USA', 1);
  insertAddress.run(14, 'Phoenix Medical Plaza', '2800 N Central Ave', 'Phoenix', 'AZ', '85004', 'USA', 1);

  const insertProduct = db.prepare(`
    INSERT INTO products (sku, name, category, description, price, stock, image_url, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const products = [
    ['NX-HW-101', 'Nexora Pro Dock USB-C', 'Hardware', '12-port enterprise Thunderbolt & USB-C docking station with dual 4K display support and 100W power delivery.', 249.00, 38, '/assets/dock.svg', 'active'],
    ['NX-SW-202', 'CloudSync Enterprise Seat (Annual)', 'Software', 'Automated encrypted document synchronization and team workspace backup license for 10 users.', 499.00, 150, '/assets/cloud.svg', 'active'],
    ['NX-HW-104', 'ErgoDesk Dual Monitor Arm', 'Hardware', 'Heavy-duty articulated aluminum monitor mount supporting dual 27-inch to 34-inch displays.', 165.00, 52, '/assets/arm.svg', 'active'],
    ['NX-SEC-301', 'Hardware Token Pack (5x)', 'Accessories', 'FIDO2/WebAuthn compliant physical keys for workforce workstation authentication.', 195.00, 75, '/assets/key.svg', 'active'],
    ['NX-SW-209', 'Analytics BI Connector', 'Software', 'Real-time SQL and REST reporting connector for finance and inventory dashboards.', 349.00, 90, '/assets/bi.svg', 'active'],
    ['NX-SRV-401', 'Priority Onboarding Package', 'Services', 'Dedicated solutions engineer for 5 hours of ERP migration and webhook configuration.', 850.00, 20, '/assets/service.svg', 'active'],
    ['NX-HW-112', 'SilentMech Wireless Keyboard', 'Hardware', 'Tactile low-profile mechanical keyboard with multi-device Bluetooth pairing.', 129.00, 64, '/assets/keyboard.svg', 'active'],
    ['NX-SW-215', 'InvoiceFlow Automation Add-on', 'Software', 'Automated PDF and XML invoice parsing module with ERP export.', 299.00, 110, '/assets/invoice.svg', 'active'],
    ['NX-NET-501', 'Nexora SD-WAN Edge Gateway', 'Networking', 'Dual-WAN branch router with hardware-accelerated VPN and automated failover.', 649.00, 19, '/assets/gateway.svg', 'active'],
    ['NX-NET-504', 'Managed 24-Port PoE+ Switch', 'Networking', 'Layer-2+ gigabit enterprise switch with 370W PoE budget for access points and VoIP.', 479.00, 27, '/assets/switch.svg', 'active'],
    ['NX-NET-508', 'Wi-Fi 6E Ceiling Access Point', 'Networking', 'Tri-band enterprise wireless access point with seamless mesh roaming.', 229.00, 44, '/assets/ap.svg', 'active'],
    ['NX-HW-118', 'UltraSharp 27" QHD Business Monitor', 'Hardware', 'IPS anti-glare 2560x1440 display with built-in USB-C hub and ergonomic stand.', 389.00, 31, '/assets/monitor.svg', 'active'],
    ['NX-HW-121', 'ConfRoom 4K PTZ Bar', 'Hardware', 'All-in-one conference room camera with beamforming microphone array and auto-framing.', 579.00, 14, '/assets/camera.svg', 'active'],
    ['NX-ACC-305', 'Precision Wireless Mouse Pro', 'Accessories', 'Ergonomic rechargeable mouse with programmable thumb wheel and MagSpeed scroll.', 89.00, 95, '/assets/mouse.svg', 'active'],
    ['NX-ACC-309', 'Privacy Screen Filter (27")', 'Accessories', 'Micro-louver 60-degree viewing angle privacy filter for open-office workstations.', 64.00, 120, '/assets/filter.svg', 'active'],
    ['NX-ACC-312', 'Braided Thunderbolt 4 Cable (2m)', 'Accessories', '40Gbps data and 240W power delivery certified active cable.', 45.00, 200, '/assets/cable.svg', 'active'],
    ['NX-ACC-318', 'Aluminum Laptop Riser Stand', 'Accessories', 'Ventilated anodized aluminum desk stand raising laptops to eye level.', 54.00, 88, '/assets/stand.svg', 'active'],
    ['NX-SW-220', 'Compliance Vault Archive (1TB)', 'Software', 'Immutable WORM-compliant document retention add-on for legal and finance teams.', 599.00, 80, '/assets/vault.svg', 'active'],
    ['NX-SW-224', 'SSO & Directory Bridge', 'Software', 'SCIM and SAML identity synchronization connector for corporate directories.', 399.00, 65, '/assets/sso.svg', 'active'],
    ['NX-SW-229', 'Webhook Relay Pro (100k/mo)', 'Software', 'High-throughput event delivery queue with retry policies and payload signing.', 199.00, 140, '/assets/webhook.svg', 'active'],
    ['NX-SRV-405', 'Annual Security & Audit Review', 'Services', 'Comprehensive annual review of tenant permissions, API keys, and access logs.', 1200.00, 12, '/assets/audit.svg', 'active'],
    ['NX-SRV-409', 'Custom ERP Integration Workshop', 'Services', 'Two-day remote engineering engagement for custom XML/JSON order pipelines.', 1450.00, 8, '/assets/erp.svg', 'active'],
    ['NX-HW-125', 'UPS Battery Backup 1500VA', 'Hardware', 'Line-interactive sine-wave UPS with LCD telemetry for branch server closets.', 279.00, 22, '/assets/ups.svg', 'active'],
    ['NX-ACC-322', 'ANC Enterprise Headset', 'Accessories', 'Active noise-cancelling wireless headset with dual-host USB dongle and boom mic.', 179.00, 56, '/assets/headset.svg', 'active'],
  ];

  for (const p of products) {
    insertProduct.run(...p);
  }

  const insertReview = db.prepare(`
    INSERT INTO reviews (product_id, user_id, rating, comment)
    VALUES (?, ?, ?, ?)
  `);
  insertReview.run(1, 3, 5, 'Deployed 15 units across our engineering floor. Reliable dual-monitor output.');
  insertReview.run(1, 4, 4, 'Solid build quality, power delivery works great with our laptops.');
  insertReview.run(2, 3, 5, 'Seamless sync for our distributed finance team.');
  insertReview.run(3, 8, 5, 'Holds two 32-inch displays effortlessly with zero sag.');
  insertReview.run(4, 6, 5, 'Rolled out FIDO2 keys to 40 researchers in one afternoon.');
  insertReview.run(5, 7, 4, 'Fast SQL export into our quarterly finance models.');
  insertReview.run(7, 8, 5, 'Quiet switches, great for open-plan studio desks.');
  insertReview.run(8, 14, 5, 'Cut our XML vendor invoice processing time in half.');
  insertReview.run(9, 7, 5, 'Zero-downtime failover during last week ISP maintenance.');
  insertReview.run(12, 6, 4, 'Crisp QHD text clarity and single-cable USB-C charging.');
  insertReview.run(18, 10, 5, 'Essential for our 7-year legal retention policy.');
  insertReview.run(24, 12, 5, 'Call clarity is noticeably better in busy office environments.');

  const insertCoupon = db.prepare(`
    INSERT INTO coupons (code, discount_percent, max_uses, times_used, active)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertCoupon.run('WELCOME20', 20, 100, 14, 1);
  insertCoupon.run('PARTNER15', 15, 50, 9, 1);
  insertCoupon.run('VIP50', 50, 5, 1, 1);
  insertCoupon.run('Q4RENEWAL10', 10, 200, 27, 1);
  insertCoupon.run('HARDWARE5', 5, 500, 41, 1);

  const insertOrder = db.prepare(`
    INSERT INTO orders (order_number, user_id, total_amount, discount_amount, coupon_code, status, payment_status, shipping_address, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price)
    VALUES (?, ?, ?, ?, ?)
  `);

  const seedOrders = [
    ['NX-2026-1001', 3, 498.00, 0, null, 'delivered', 'paid', '450 Market Street, Suite 300, San Francisco, CA 94105', 'Deliver to reception desk', '2026-10-04 09:15:00', [[1, 'Nexora Pro Dock USB-C', 2, 249.00]]],
    ['NX-2026-1002', 3, 399.20, 99.80, 'WELCOME20', 'processing', 'paid', '1820 Harbor Blvd, Oakland, CA 94607', 'Annual renewal', '2026-11-12 14:22:00', [[2, 'CloudSync Enterprise Seat (Annual)', 1, 499.00]]],
    ['NX-2026-1003', 4, 294.00, 0, null, 'shipped', 'paid', '780 Congress Ave, Austin, TX 78701', 'Fragile hardware', '2026-11-18 11:05:00', [[3, 'ErgoDesk Dual Monitor Arm', 1, 165.00], [7, 'SilentMech Wireless Keyboard', 1, 129.00]]],
    ['NX-2026-1004', 4, 850.00, 0, null, 'pending', 'unpaid', '780 Congress Ave, Austin, TX 78701', 'Awaiting PO approval', '2026-12-01 16:40:00', [[6, 'Priority Onboarding Package', 1, 850.00]]],
    ['NX-2026-1005', 6, 975.00, 0, null, 'delivered', 'paid', '210 Broadway, Floor 4, Cambridge, MA 02139', 'Lab security rollout', '2026-10-10 10:30:00', [[4, 'Hardware Token Pack (5x)', 5, 195.00]]],
    ['NX-2026-1006', 7, 1128.00, 0, null, 'delivered', 'paid', '155 N Wacker Dr, Chicago, IL 60606', 'Branch network upgrade', '2026-10-14 13:12:00', [[9, 'Nexora SD-WAN Edge Gateway', 1, 649.00], [10, 'Managed 24-Port PoE+ Switch', 1, 479.00]]],
    ['NX-2026-1007', 8, 778.00, 0, null, 'delivered', 'paid', '3400 W Olive Ave, Burbank, CA 91505', 'Edit suite 3', '2026-10-19 15:50:00', [[12, 'UltraSharp 27" QHD Business Monitor', 2, 389.00]]],
    ['NX-2026-1008', 9, 558.00, 0, null, 'shipped', 'paid', '9001 Michigan Ave, Detroit, MI 48210', 'Server closet UPS units', '2026-11-20 08:45:00', [[23, 'UPS Battery Backup 1500VA', 2, 279.00]]],
    ['NX-2026-1009', 10, 898.00, 0, null, 'confirmed', 'paid', '520 Madison Ave, Ste 1200, New York, NY 10022', 'Legal archive provisioning', '2026-12-03 10:10:00', [[18, 'Compliance Vault Archive (1TB)', 1, 599.00], [8, 'InvoiceFlow Automation Add-on', 1, 299.00]]],
    ['NX-2026-1010', 12, 349.00, 0, null, 'delivered', 'paid', '1700 Lincoln St, Denver, CO 80203', 'Finance BI license', '2026-10-25 12:00:00', [[5, 'Analytics BI Connector', 1, 349.00]]],
    ['NX-2026-1011', 13, 623.00, 0, null, 'processing', 'paid', '4000 15th Ave NE, Seattle, WA 98195', 'Faculty headsets & mice', '2026-12-05 09:20:00', [[24, 'ANC Enterprise Headset', 2, 179.00], [14, 'Precision Wireless Mouse Pro', 3, 89.00]]],
    ['NX-2026-1012', 14, 1018.30, 179.70, 'PARTNER15', 'confirmed', 'paid', '2800 N Central Ave, Phoenix, AZ 85004', 'Annual audit + SSO', '2026-12-06 11:45:00', [[21, 'Annual Security & Audit Review', 1, 1200.00]]],
    ['NX-2026-1013', 3, 358.00, 0, null, 'delivered', 'paid', '450 Market Street, Suite 300, San Francisco, CA 94105', 'New hire peripherals', '2026-10-29 16:05:00', [[24, 'ANC Enterprise Headset', 2, 179.00]]],
    ['NX-2026-1014', 6, 458.00, 0, null, 'cancelled', 'unpaid', '210 Broadway, Floor 4, Cambridge, MA 02139', 'Duplicate order cancelled by buyer', '2026-11-02 10:15:00', [[11, 'Wi-Fi 6E Ceiling Access Point', 2, 229.00]]],
    ['NX-2026-1015', 7, 598.00, 0, null, 'delivered', 'paid', '155 N Wacker Dr, Chicago, IL 60606', 'SSO connector + Webhook Relay', '2026-11-05 14:30:00', [[19, 'SSO & Directory Bridge', 1, 399.00], [20, 'Webhook Relay Pro (100k/mo)', 1, 199.00]]],
    ['NX-2026-1016', 8, 579.00, 0, null, 'shipped', 'paid', '3400 W Olive Ave, Burbank, CA 91505', 'Main conference room upgrade', '2026-12-08 13:40:00', [[13, 'ConfRoom 4K PTZ Bar', 1, 579.00]]],
    ['NX-2026-1017', 9, 1450.00, 0, null, 'processing', 'paid', '9001 Michigan Ave, Detroit, MI 48210', 'ERP integration workshop', '2026-12-09 15:12:00', [[22, 'Custom ERP Integration Workshop', 1, 1450.00]]],
    ['NX-2026-1018', 10, 320.00, 0, null, 'delivered', 'paid', '520 Madison Ave, Ste 1200, New York, NY 10022', 'Privacy filters for legal team', '2026-11-14 09:50:00', [[15, 'Privacy Screen Filter (27")', 5, 64.00]]],
    ['NX-2026-1019', 12, 270.00, 0, null, 'refunded', 'refunded', '1700 Lincoln St, Denver, CO 80203', 'Returned unopened cables', '2026-11-16 11:20:00', [[16, 'Braided Thunderbolt 4 Cable (2m)', 6, 45.00]]],
    ['NX-2026-1020', 13, 383.00, 0, null, 'delivered', 'paid', '4000 15th Ave NE, Seattle, WA 98195', 'Desk stands and keyboards', '2026-11-22 14:00:00', [[17, 'Aluminum Laptop Riser Stand', 3, 54.00], [7, 'SilentMech Wireless Keyboard', 1, 129.00], [14, 'Precision Wireless Mouse Pro', 1, 89.00]]],
    ['NX-2026-1021', 14, 499.00, 0, null, 'pending', 'unpaid', '2800 N Central Ave, Phoenix, AZ 85004', 'Pending finance sign-off', '2026-12-14 16:30:00', [[2, 'CloudSync Enterprise Seat (Annual)', 1, 499.00]]],
    ['NX-2026-1022', 3, 649.00, 0, null, 'confirmed', 'paid', '450 Market Street, Suite 300, San Francisco, CA 94105', 'SF office backup gateway', '2026-12-15 10:05:00', [[9, 'Nexora SD-WAN Edge Gateway', 1, 649.00]]],
  ];

  seedOrders.forEach((o, idx) => {
    insertOrder.run(o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7], o[8], o[9]);
    const orderId = idx + 1;
    for (const item of o[10]) {
      insertOrderItem.run(orderId, item[0], item[1], item[2], item[3]);
    }
  });

  const insertDoc = db.prepare(`
    INSERT INTO documents (user_id, title, filename, original_name, mime_type, file_size, category, visibility, status, summary)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertDoc.run(1, 'Q3 Procurement Summary', 'q3-procurement-summary.txt', 'q3-procurement-summary.txt', 'text/plain', 102, 'Reports', 'public', 'approved', 'Quarterly procurement metrics and vendor counts.');
  insertDoc.run(2, 'Vendor Onboarding Guide', 'vendor-onboarding-guide.txt', 'vendor-onboarding-guide.txt', 'text/plain', 118, 'Operations', 'public', 'approved', 'Standard onboarding steps for new suppliers.');
  insertDoc.run(1, 'Internal Audit Draft', 'internal-audit-draft.txt', 'internal-audit-draft.txt', 'text/plain', 112, 'Compliance', 'internal', 'draft', 'Restricted Q4 internal audit notes.');
  insertDoc.run(1, 'Enterprise SLA 2026', 'sla-enterprise-2026.txt', 'sla-enterprise-2026.txt', 'text/plain', 124, 'Legal', 'public', 'approved', 'Uptime commitments and priority support response windows.');
  insertDoc.run(2, 'Hardware Warranty Terms', 'hardware-warranty-terms.txt', 'hardware-warranty-terms.txt', 'text/plain', 132, 'Operations', 'public', 'approved', '3-year advance replacement coverage details.');
  insertDoc.run(1, 'Q4 Inventory Forecast', 'q4-inventory-forecast.csv', 'q4-inventory-forecast.csv', 'text/csv', 198, 'Reports', 'internal', 'approved', 'Stock levels and reorder thresholds for top SKUs.');
  insertDoc.run(3, 'Acme Master Services Agreement', 'acme-master-services-agreement.txt', 'acme-master-services-agreement.txt', 'text/plain', 108, 'Legal', 'private', 'approved', 'Executed MSA with Net-30 billing terms.');
  insertDoc.run(4, 'Summit Ops Blanket PO Schedule', 'summit-ops-po-schedule.txt', 'summit-ops-po-schedule.txt', 'text/plain', 116, 'Operations', 'private', 'approved', 'Authorized annual purchase order cap.');
  insertDoc.run(1, 'Platform Architecture Overview', 'security-whitepaper-summary.txt', 'security-whitepaper-summary.txt', 'text/plain', 142, 'Compliance', 'public', 'approved', 'Overview of tenant isolation and audit logging.');
  insertDoc.run(10, 'EU GDPR DPA Template v3.1', 'eu-gdpr-dpa-template.txt', 'eu-gdpr-dpa-template.txt', 'text/plain', 119, 'Legal', 'public', 'approved', 'Standard Data Processing Addendum for EU operations.');

  const insertWebhook = db.prepare(`
    INSERT INTO webhooks (user_id, name, target_url, event_type, secret, active)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertWebhook.run(3, 'Acme ERP Order Sync', 'http://127.0.0.1:3000/internal-api/webhook-sink', 'order.created', 'whsec_acme_112233', 1);
  insertWebhook.run(1, 'Finance Ledger Hook', 'http://127.0.0.1:3000/internal-api/webhook-sink', 'invoice.paid', 'whsec_fin_998877', 1);
  insertWebhook.run(7, 'Horizon Inventory Alert', 'http://127.0.0.1:3000/internal-api/webhook-sink', 'order.shipped', 'whsec_hor_554433', 1);
  insertWebhook.run(10, 'Veritas Compliance Archive', 'http://127.0.0.1:3000/internal-api/webhook-sink', 'document.uploaded', 'whsec_ver_776655', 1);

  const insertNotification = db.prepare(`
    INSERT INTO notifications (user_id, title, message, type, is_read)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertNotification.run(3, 'Order Confirmed', 'Order NX-2026-1022 has been confirmed and queued for fulfillment.', 'success', 0);
  insertNotification.run(3, 'Q4 Renewal Discount', 'Use promo code Q4RENEWAL10 for 10% off annual software seats.', 'info', 0);
  insertNotification.run(4, 'Order Shipped', 'Order NX-2026-1003 is in transit via NorthStar Logistics.', 'info', 0);
  insertNotification.run(4, 'Payment Pending', 'Order NX-2026-1004 is awaiting purchase order payment.', 'warning', 0);
  insertNotification.run(2, 'New Support Ticket', 'Ticket TKT-2026-001 assigned to Customer Success queue.', 'info', 0);
  insertNotification.run(1, 'Low Stock Alert', 'Custom ERP Integration Workshop (NX-SRV-409) has 8 slots remaining.', 'warning', 0);
  insertNotification.run(1, 'Account Suspended', 'User henry.brooks@atlas-freight.test was placed on billing hold.', 'info', 1);

  const insertTicket = db.prepare(`
    INSERT INTO support_tickets (ticket_number, user_id, order_id, subject, description, priority, status, assigned_to, resolution_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertTicket.run('TKT-2026-001', 3, 2, 'License seat provisioning delay', 'CloudSync Enterprise seats for order NX-2026-1002 have not appeared in our tenant console yet.', 'high', 'in_progress', 2, 'Verifying license key sync with CloudSync backend.');
  insertTicket.run('TKT-2026-002', 4, 4, 'Request Net-30 invoice for PO approval', 'Our finance team needs an updated PDF/HTML invoice for NX-2026-1004 before releasing payment.', 'normal', 'open', 2, '');
  insertTicket.run('TKT-2026-003', 8, 16, 'Tracking number for ConfRoom 4K PTZ Bar', 'Please share the carrier tracking ID for order NX-2026-1016.', 'normal', 'resolved', 5, 'Provided NorthStar tracking #NS-884120.');
  insertTicket.run('TKT-2026-004', 12, 19, 'Confirm credit balance refund', 'Returned 6 Thunderbolt cables from NX-2026-1019; confirming credit applied.', 'low', 'resolved', 2, 'Refund processed to customer account.');
  insertTicket.run('TKT-2026-005', 11, null, 'Billing verification for suspended account', 'Submitting updated corporate billing contact to reactivate Atlas Freight account.', 'high', 'open', 2, '');

  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (user_id, actor_email, action, resource, details, ip_address)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertAudit.run(1, 'admin@nexora-corp.local', 'SYSTEM_INIT', 'platform', 'Initial database seed completed', '127.0.0.1');
  insertAudit.run(2, 'support@nexora-corp.local', 'ORDER_REVIEW', 'orders/NX-2026-1002', 'Verified annual license provisioning', '127.0.0.1');
  insertAudit.run(3, 'alice.morgan@acme-retail.test', 'ORDER_PLACED', 'orders/NX-2026-1002', 'Checkout completed with WELCOME20', '127.0.0.1');
  insertAudit.run(1, 'admin@nexora-corp.local', 'ACCOUNT_SUSPENDED', 'users/11', 'Billing verification hold on henry.brooks@atlas-freight.test', '127.0.0.1');
  insertAudit.run(7, 'daniel.patel@horizon-fin.test', 'WEBHOOK_CREATED', 'webhooks/3', 'Configured Horizon Inventory Alert webhook', '127.0.0.1');
  insertAudit.run(10, 'grace.hernandez@veritas-law.test', 'DOCUMENT_UPLOAD', 'documents/10', 'Uploaded EU GDPR DPA Template v3.1', '127.0.0.1');
  insertAudit.run(5, 'liam.okafor@nexora-corp.local', 'TICKET_RESOLVED', 'tickets/TKT-2026-003', 'Provided carrier tracking #NS-884120', '127.0.0.1');
  insertAudit.run(3, 'alice.morgan@acme-retail.test', 'ORDER_PLACED', 'orders/NX-2026-1022', 'Checkout completed ($649.00)', '127.0.0.1');

  const insertSetting = db.prepare(`INSERT INTO app_settings (key, value) VALUES (?, ?)`);
  insertSetting.run('maintenance_mode', 'false');
  insertSetting.run('allow_public_registration', 'true');
  insertSetting.run('default_currency', 'USD');
  insertSetting.run('max_discount_cap', '50');
  insertSetting.run('company_legal_name', 'NEXORA Technologies Inc.');
  insertSetting.run('support_sla_hours', '4');

  // Set minimum order amount on VIP50 coupon
  db.prepare("UPDATE coupons SET min_order_amount = 500.0 WHERE code = 'VIP50'").run();

  // Seed Departments
  const insertDept = db.prepare('INSERT INTO departments (name, code, budget, manager_name) VALUES (?, ?, ?, ?)');
  insertDept.run('IT Operations', 'IT-OPS', 180000, 'Marcus Sterling');
  insertDept.run('Customer Success', 'CS-SUP', 95000, 'Sophia Chen');
  insertDept.run('Sales & Revenue', 'SLS-REV', 140000, 'Rachel Adams');
  insertDept.run('Supply Chain', 'SUP-INV', 210000, 'Omar Farooq');
  insertDept.run('Operations', 'BIZ-OPS', 250000, 'Victoria Shaw');

  // Seed Employees
  const insertEmp = db.prepare(`
    INSERT INTO employees (user_id, employee_code, full_name, email, department, role_title, salary_band, clearance_level, ssn_last4, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertEmp.run(1, 'EMP-1001', 'Marcus Sterling', 'admin@nexora-corp.local', 'IT Operations', 'Platform Administrator', 'L7', 'executive', '4821', 'active');
  insertEmp.run(2, 'EMP-1002', 'Sophia Chen', 'support@nexora-corp.local', 'Customer Success', 'Senior Support Agent', 'L5', 'elevated', '7310', 'active');
  insertEmp.run(5, 'EMP-1003', 'Liam Okafor', 'liam.okafor@nexora-corp.local', 'Customer Success', 'Technical Support Specialist', 'L4', 'standard', '1942', 'active');
  insertEmp.run(15, 'EMP-1004', 'Rachel Adams', 'rachel.adams@nexora-corp.local', 'Sales & Revenue', 'Enterprise Account Executive', 'L5', 'elevated', '6055', 'active');
  insertEmp.run(16, 'EMP-1005', 'Omar Farooq', 'omar.farooq@nexora-corp.local', 'Supply Chain', 'Warehouse & Inventory Lead', 'L5', 'elevated', '8834', 'active');
  insertEmp.run(17, 'EMP-1006', 'Victoria Shaw', 'victoria.shaw@nexora-corp.local', 'Operations', 'VP of Business Operations', 'L8', 'executive', '2290', 'active');
  insertEmp.run(null, 'EMP-1007', 'Elena Vance', 'elena.vance@nexora-corp.local', 'Executive', 'Chief Executive Officer', 'L10', 'executive', '9901', 'active');
  insertEmp.run(null, 'EMP-1008', 'David Miller', 'david.miller@nexora-corp.local', 'Finance', 'Corporate Controller', 'L7', 'executive', '5177', 'active');

  // Seed Suppliers
  const insertSup = db.prepare('INSERT INTO suppliers (name, contact_email, phone, region, api_token, status) VALUES (?, ?, ?, ?, ?, ?)');
  insertSup.run('Apex Hardware Manufacturing', 'orders@apex-mfg.example', '+1-555-8001', 'North America', 'sup_tok_apex_99102', 'active');
  insertSup.run('EuroLink Silicon GmbH', 'supply@eurolink.example', '+49-30-555012', 'EU-Central', 'sup_tok_euro_44821', 'active');
  insertSup.run('Pacific Optoelectronics', 'fulfillment@pac-opto.example', '+1-555-8003', 'APAC', 'sup_tok_pac_77310', 'active');
  insertSup.run('Vanguard Logistics Partners', 'dispatch@vanguard-log.example', '+1-555-8004', 'North America', 'sup_tok_van_11209', 'active');

  // Seed Purchase Orders
  const insertPO = db.prepare(`
    INSERT INTO purchase_orders (po_number, supplier_id, product_id, quantity, unit_cost, total_cost, status, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertPO.run('PO-2026-401', 1, 1, 25, 145.00, 3625.00, 'received', 16);
  insertPO.run('PO-2026-402', 2, 9, 10, 410.00, 4100.00, 'approved', 16);
  insertPO.run('PO-2026-403', 3, 12, 15, 240.00, 3600.00, 'draft', 16);
  insertPO.run('PO-2026-404', 1, 23, 12, 175.00, 2100.00, 'approved', 16);

  // Seed Subscription Plans
  const insertPlan = db.prepare('INSERT INTO subscription_plans (slug, name, monthly_price, annual_price, seat_limit, features) VALUES (?, ?, ?, ?, ?, ?)');
  insertPlan.run('starter', 'Starter', 49.00, 490.00, 5, 'Core commerce, 5 team seats, standard email support');
  insertPlan.run('professional', 'Professional', 149.00, 1490.00, 25, 'Full inventory & POs, 25 seats, webhooks & API access, priority support');
  insertPlan.run('enterprise', 'Enterprise', 399.00, 3990.00, 250, 'Unlimited workflows, 250 seats, GraphQL & ERP sync, dedicated SLA');

  // Seed Subscriptions
  const insertSub = db.prepare('INSERT INTO subscriptions (user_id, plan_id, status, billing_cycle, amount_paid) VALUES (?, ?, ?, ?, ?)');
  insertSub.run(3, 2, 'active', 'monthly', 149.00);
  insertSub.run(4, 1, 'active', 'monthly', 49.00);
  insertSub.run(6, 3, 'active', 'annual', 3990.00);
  insertSub.run(7, 2, 'active', 'monthly', 149.00);
  insertSub.run(10, 2, 'active', 'annual', 1490.00);

  // Seed Approval Requests
  const insertApp = db.prepare('INSERT INTO approval_requests (requester_id, request_type, title, amount, status, decided_by) VALUES (?, ?, ?, ?, ?, ?)');
  insertApp.run(15, 'discount_override', 'Acme Retail Q4 30% Enterprise Renewal', 1200.00, 'pending', null);
  insertApp.run(16, 'purchase_order', 'Approve PO-2026-403 (UltraSharp Monitors)', 3600.00, 'pending', null);
  insertApp.run(5, 'refund_exception', 'Extended RMA Credit for Summit Ops', 270.00, 'approved', 17);

  // Synthetic public archive directory for directory listing scenario
  const archiveDir = path.join(__dirname, '..', 'public-archive');
  if (!fs.existsSync(archiveDir)) {
    fs.mkdirSync(archiveDir, { recursive: true });
  }
  fs.writeFileSync(path.join(archiveDir, 'q1-export.csv'), 'order_number,total,status\nNX-2026-1001,498.00,delivered\n', 'utf8');
  fs.writeFileSync(path.join(archiveDir, 'legacy-notes.txt'), 'NEXORA Legacy Migration Notes\nDeprecated v1 endpoints scheduled for Q2 retirement.\n', 'utf8');

  return true;
}

module.exports = {
  hashPassword,
  seedDatabase,
};
