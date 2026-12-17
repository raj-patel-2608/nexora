import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  FileText,
  FolderOpen,
  ArrowRight,
  Package,
  Headphones,
  ShieldCheck,
  Users,
  BarChart3,
  Boxes,
  Check,
  ChevronDown,
  ArrowUpRight,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { Card, NexoraLogo, PageHeader, StatusBadge } from '../components/ui/Primitives';

const FAQS = [
  {
    q: 'How do roles and permissions work in NEXORA?',
    a: 'NEXORA supports granular workspace roles including Customer, Sales, Support Agent, Inventory Manager, Department Manager, and Administrator. Each role surfaces the exact tools and approval queues required for that team.',
  },
  {
    q: 'Can we connect our existing ERP or accounting tools?',
    a: 'Yes. NEXORA includes outbound event webhooks, a REST API, a GraphQL explorer, and XML invoice parsing so your finance and operations pipelines stay synchronized.',
  },
  {
    q: 'How does supplier purchase order receiving affect stock?',
    a: 'When an Inventory Manager marks an approved purchase order as received, NEXORA automatically increments warehouse stock counts across the catalog.',
  },
];

export default function Home() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const { addToast } = useToast();
  const [products, setProducts] = useState([]);
  const [plans, setPlans] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [reports, setReports] = useState({ ordersByStatus: [], lowStockProducts: [] });
  const [approvals, setApprovals] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    apiFetch('/api/products?limit=4')
      .then((d) => setProducts(d.products || []))
      .catch(() => {});
    apiFetch('/api/subscriptions/plans')
      .then((d) => setPlans(d.plans || []))
      .catch(() => {});

    if (user) {
      apiFetch('/api/orders?limit=6')
        .then((d) => setOrders(d.orders || []))
        .catch(() => {});
      apiFetch('/api/support/tickets')
        .then((d) => setTickets(d.tickets || []))
        .catch(() => {});
      if (['admin', 'support', 'sales', 'inventory_manager', 'department_manager'].includes(user.role)) {
        apiFetch('/api/admin/stats')
          .then((d) => setAdminStats(d.stats))
          .catch(() => {});
        apiFetch('/api/admin/reports/monthly')
          .then((d) => setReports(d))
          .catch(() => {});
        apiFetch('/api/employees/approvals')
          .then((d) => setApprovals((d.approvals || []).filter((a) => a.status === 'pending')))
          .catch(() => {});
      }
    }
  }, [user]);

  const handleAdd = (p) => {
    addItem(p, 1);
    addToast(`Added ${p.name} to cart`, 'success');
  };

  if (!user) {
    return (
      <div className="bg-white text-zinc-900">
        {/* Sticky Minimal Header */}
        <header className="border-b border-zinc-200/80 sticky top-0 bg-white/90 backdrop-blur-md z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
            <Link to="/">
              <NexoraLogo />
            </Link>
            <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-zinc-600">
              <a href="#product" className="hover:text-zinc-900 transition-colors">Product</a>
              <a href="#solutions" className="hover:text-zinc-900 transition-colors">Solutions</a>
              <Link to="/products" className="hover:text-zinc-900 transition-colors">Resources</Link>
              <a href="#pricing" className="hover:text-zinc-900 transition-colors">Pricing</a>
            </nav>
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="text-[13px] font-medium text-zinc-700 hover:text-zinc-900 px-3 py-1.5 rounded-md hover:bg-zinc-100 transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="text-[13px] font-medium bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-1.5 rounded-md transition-colors"
              >
                Get started
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="border-b border-zinc-200/80 bg-zinc-50/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white text-zinc-700 border border-zinc-200 mb-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-600" />
                NEXORA Business Operations Suite
              </div>
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-zinc-950 leading-[1.12]">
                The operating system for modern B2B commerce and operations.
              </h1>
              <p className="mt-4 text-[15px] text-zinc-600 leading-relaxed max-w-lg">
                Unify product procurement, order fulfillment, warehouse inventory, supplier purchase orders, and document compliance in a single workspace built for high-clarity teams.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-[13px] font-medium transition-colors"
                >
                  Get started <ArrowRight size={15} />
                </Link>
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-[13px] font-medium transition-colors"
                >
                  Explore catalog
                </Link>
              </div>
              <div className="mt-8 pt-6 border-t border-zinc-200/80 grid grid-cols-3 gap-6 max-w-md">
                <div>
                  <div className="text-lg font-semibold text-zinc-900 tabular-nums">24 SKUs</div>
                  <div className="text-[11px] text-zinc-500">Active catalog items</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-zinc-900 tabular-nums">7 Roles</div>
                  <div className="text-[11px] text-zinc-500">Granular access views</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-zinc-900 tabular-nums">99.95%</div>
                  <div className="text-[11px] text-zinc-500">Enterprise SLA</div>
                </div>
              </div>
            </div>

            {/* Realistic Product UI Preview */}
            <div className="lg:col-span-6">
              <div className="bg-white border border-zinc-200 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.05)] overflow-hidden">
                <div className="h-9 bg-zinc-50 border-b border-zinc-200 px-4 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400">app.nexora.local/overview</span>
                  <span className="text-[11px] text-emerald-600 font-medium">Live</span>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg border border-zinc-200/80 bg-zinc-50/50">
                      <div className="text-[11px] text-zinc-500">Monthly Volume</div>
                      <div className="text-base font-semibold text-zinc-900 mt-1 tabular-nums">$12,480.50</div>
                    </div>
                    <div className="p-3 rounded-lg border border-zinc-200/80 bg-zinc-50/50">
                      <div className="text-[11px] text-zinc-500">Active Orders</div>
                      <div className="text-base font-semibold text-zinc-900 mt-1 tabular-nums">22 Orders</div>
                    </div>
                    <div className="p-3 rounded-lg border border-zinc-200/80 bg-zinc-50/50">
                      <div className="text-[11px] text-zinc-500">Suppliers</div>
                      <div className="text-base font-semibold text-zinc-900 mt-1 tabular-nums">4 Verified</div>
                    </div>
                  </div>
                  <div className="border border-zinc-200/80 rounded-lg divide-y divide-zinc-100">
                    {products.slice(0, 4).map((p) => (
                      <div key={p.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <div className="min-w-0">
                          <div className="font-medium text-zinc-900 truncate">{p.name}</div>
                          <div className="text-[11px] text-zinc-400 font-mono">{p.sku} • {p.category}</div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[11px] text-zinc-500 tabular-nums">{p.stock} units</span>
                          <span className="font-semibold text-zinc-900 tabular-nums">${Number(p.price).toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Product Modules Showcase */}
        <section id="product" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <div className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-2">Platform</div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900">
              Six connected modules. Zero spreadsheet sprawl.
            </h2>
            <p className="text-sm text-zinc-600 mt-2">
              Every department works from the same real-time ledger—from procurement and warehouse stock to invoicing and approvals.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: ShoppingBag, title: 'Commerce & Checkout', desc: 'Enterprise catalog with SKU search, tiered pricing, promotional codes, and automated invoice generation.' },
              { icon: Users, title: 'Customer Management', desc: 'Self-service registration, saved branch delivery addresses, order history, and support requests.' },
              { icon: Boxes, title: 'Inventory & Supply Chain', desc: 'Real-time warehouse stock levels, supplier directories, and purchase order receiving.' },
              { icon: BarChart3, title: 'Business Analytics', desc: 'Revenue breakdowns by order status, low-stock alerts, and exportable operational reports.' },
              { icon: FolderOpen, title: 'Document Management', desc: 'Centralized uploads, policy templates, custom report rendering, and XML invoice parsing.' },
              { icon: ShieldCheck, title: 'Workforce & Approvals', desc: 'Employee rosters, department budgets, role-based access, and multi-team approval queues.' },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.title} className="border border-zinc-200/90 rounded-lg p-5 bg-white hover:border-zinc-300 transition-colors">
                  <div className="w-8 h-8 rounded-md bg-zinc-100 border border-zinc-200/80 flex items-center justify-center text-zinc-700 mb-3.5">
                    <Icon size={16} />
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-900">{m.title}</h3>
                  <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">{m.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Workflow Overview */}
        <section id="solutions" className="py-20 bg-zinc-50 border-y border-zinc-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <div className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-2">Workflow</div>
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">Built for end-to-end accountability</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { step: '01', title: 'Customer Places Order', desc: 'Buyers browse the catalog, apply volume coupons, and submit orders with saved branch addresses.' },
                { step: '02', title: 'Operations Processes Order', desc: 'Support and sales teams review orders, generate invoices, and resolve customer inquiries.' },
                { step: '03', title: 'Staff Manage Inventory', desc: 'Inventory managers track stock thresholds, issue supplier POs, and receive warehouse shipments.' },
                { step: '04', title: 'Admins Monitor Performance', desc: 'Department heads and admins approve requests, review audit logs, and track revenue.' },
              ].map((w) => (
                <div key={w.step} className="bg-white border border-zinc-200/90 rounded-lg p-5">
                  <div className="text-[11px] font-mono font-semibold text-brand-600 mb-2">STEP {w.step}</div>
                  <h3 className="text-sm font-semibold text-zinc-900">{w.title}</h3>
                  <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">{w.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-2">Pricing</div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900">Predictable plans for every stage</h2>
            <p className="text-sm text-zinc-600 mt-2">Start with core commerce and scale to full ERP and GraphQL integrations.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((p, idx) => (
              <div
                key={p.id}
                className={`rounded-lg p-6 bg-white flex flex-col justify-between ${
                  idx === 1 ? 'border-2 border-zinc-900 shadow-sm' : 'border border-zinc-200/90'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-900">{p.name}</h3>
                    {idx === 1 && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-900 text-white">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="text-3xl font-semibold text-zinc-900 mt-3 tabular-nums">
                    ${p.monthly_price}
                    <span className="text-xs font-normal text-zinc-500">/month</span>
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">Up to {p.seat_limit} team seats</div>
                  <div className="mt-5 pt-4 border-t border-zinc-100 flex items-start gap-2 text-xs text-zinc-600">
                    <Check size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{p.features}</span>
                  </div>
                </div>
                <Link
                  to="/register"
                  className={`mt-6 block text-center py-2 rounded-md text-xs font-medium transition-colors ${
                    idx === 1
                      ? 'bg-zinc-900 hover:bg-zinc-800 text-white'
                      : 'border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800'
                  }`}
                >
                  Start with {p.name}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Testimonials & FAQ */}
        <section className="py-16 bg-zinc-50 border-t border-zinc-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900 mb-6">Trusted by operations teams</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  { quote: 'NEXORA consolidated our hardware procurement and vendor invoicing into a single portal.', author: 'Alice Morgan', company: 'Acme Retail' },
                  { quote: 'Our branch network upgrades and supplier purchase orders now ship 40% faster.', author: 'Daniel Patel', company: 'Horizon Financial' },
                  { quote: 'Document retention and XML invoice parsing saved our compliance team hours every week.', author: 'Grace Hernandez', company: 'Veritas Law' },
                ].map((t) => (
                  <div key={t.author} className="bg-white border border-zinc-200/90 rounded-lg p-5 text-xs">
                    <p className="text-zinc-700 leading-relaxed">"{t.quote}"</p>
                    <div className="mt-3 pt-3 border-t border-zinc-100">
                      <span className="font-semibold text-zinc-900">{t.author}</span>
                      <span className="text-zinc-400"> • {t.company}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="max-w-3xl">
              <h2 className="text-lg font-semibold text-zinc-900 mb-4">Frequently Asked Questions</h2>
              <div className="bg-white border border-zinc-200/90 rounded-lg divide-y divide-zinc-100">
                {FAQS.map((item, idx) => (
                  <div key={item.q} className="p-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                      className="w-full flex items-center justify-between text-left text-xs font-semibold text-zinc-900"
                    >
                      <span>{item.q}</span>
                      <ChevronDown size={14} className={`text-zinc-400 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                    </button>
                    {openFaq === idx && <p className="mt-2 text-xs text-zinc-600 leading-relaxed">{item.a}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-zinc-950 text-zinc-400 py-12 border-t border-zinc-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between gap-8 text-xs">
            <div>
              <NexoraLogo dark />
              <div className="text-zinc-400 mt-3">NEXORA Technologies Inc.</div>
              <div className="text-zinc-500 mt-1">operations@nexora-corp.local</div>
            </div>
            <div className="flex flex-wrap gap-6 text-zinc-400">
              <Link to="/products" className="hover:text-white transition-colors">Catalog</Link>
              <Link to="/login" className="hover:text-white transition-colors">Sign in</Link>
              <Link to="/register" className="hover:text-white transition-colors">Get started</Link>
              <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
              <a href="#product" className="hover:text-white transition-colors">Product</a>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  const maxStatusRev = Math.max(1, ...reports.ordersByStatus.map((r) => Number(r.total || 0)));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user.full_name}`}
        description={`${user.job_title || 'Workspace Member'} • ${user.department || 'General'} (${user.role.replace(/_/g, ' ')})`}
        actions={
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors"
          >
            Browse Catalog <ArrowUpRight size={14} />
          </Link>
        }
      />

      {/* Staff / Admin Executive KPIs */}
      {['admin', 'support', 'sales', 'inventory_manager', 'department_manager'].includes(user.role) && adminStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="text-[11px] font-medium text-zinc-500">Paid Revenue</div>
            <div className="text-2xl font-semibold text-zinc-900 mt-1 tabular-nums">${adminStats.totalRevenue.toLocaleString()}</div>
            <div className="text-[11px] text-zinc-400 mt-1 tabular-nums">{adminStats.totalOrders} total orders</div>
          </Card>
          <Card className="p-4">
            <div className="text-[11px] font-medium text-zinc-500">Open Support Tickets</div>
            <div className="text-2xl font-semibold text-zinc-900 mt-1 tabular-nums">{adminStats.openTickets}</div>
            <Link to="/support" className="text-[11px] text-brand-600 hover:underline mt-1 inline-block">
              Open Support Desk
            </Link>
          </Card>
          <Card className="p-4">
            <div className="text-[11px] font-medium text-zinc-500">Pending Approvals</div>
            <div className="text-2xl font-semibold text-zinc-900 mt-1 tabular-nums">{approvals.length}</div>
            <Link to="/employees" className="text-[11px] text-brand-600 hover:underline mt-1 inline-block">
              Review queue
            </Link>
          </Card>
          <Card className="p-4">
            <div className="text-[11px] font-medium text-zinc-500">Low Stock Alerts</div>
            <div className="text-2xl font-semibold text-amber-600 mt-1 tabular-nums">{adminStats.lowStockCount}</div>
            <div className="text-[11px] text-zinc-400 mt-1 tabular-nums">{adminStats.totalProducts} active SKUs</div>
          </Card>
        </div>
      )}

      {/* Customer KPIs */}
      {user.role === 'customer' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500">
              <span>Recent Orders</span>
              <FileText size={14} className="text-zinc-400" />
            </div>
            <div className="text-2xl font-semibold text-zinc-900 mt-1 tabular-nums">{orders.length}</div>
            <Link to="/orders" className="text-[11px] text-brand-600 hover:underline mt-1 inline-block">
              View orders &amp; invoices
            </Link>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500">
              <span>Store Credit Balance</span>
              <ShieldCheck size={14} className="text-emerald-600" />
            </div>
            <div className="text-2xl font-semibold text-zinc-900 mt-1 tabular-nums">${Number(user.credit_balance || 0).toFixed(2)}</div>
            <Link to="/subscriptions" className="text-[11px] text-brand-600 hover:underline mt-1 inline-block">
              Manage subscription
            </Link>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500">
              <span>Support Requests</span>
              <Headphones size={14} className="text-zinc-500" />
            </div>
            <div className="text-2xl font-semibold text-zinc-900 mt-1 tabular-nums">{tickets.length}</div>
            <Link to="/orders" className="text-[11px] text-brand-600 hover:underline mt-1 inline-block">
              View ticket status
            </Link>
          </Card>
        </div>
      )}

      {/* Staff Analytics Chart + Inventory Alerts */}
      {['admin', 'support', 'sales', 'inventory_manager', 'department_manager'].includes(user.role) && reports.ordersByStatus.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5">
            <h2 className="text-xs font-semibold text-zinc-900 mb-4">Revenue Distribution by Order Status</h2>
            <div className="space-y-2.5">
              {reports.ordersByStatus.map((row) => {
                const pct = Math.max(4, Math.round((Number(row.total) / maxStatusRev) * 100));
                return (
                  <div key={row.status} className="space-y-1 text-xs">
                    <div className="flex justify-between text-[11px]">
                      <span className="capitalize font-medium text-zinc-700">{row.status} ({row.count})</span>
                      <span className="font-mono text-zinc-600 tabular-nums">${Number(row.total).toFixed(2)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                      <div className="h-full bg-zinc-900 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-xs font-semibold text-zinc-900 mb-3">Inventory Watchlist</h2>
            <div className="divide-y divide-zinc-100 text-xs">
              {reports.lowStockProducts.slice(0, 5).map((p) => (
                <div key={p.id} className="py-2 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[11px] text-zinc-400 mr-2">{p.sku}</span>
                    <span className="font-medium text-zinc-800">{p.name}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-600 tabular-nums">{p.stock} left</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Recent Orders Table */}
      {orders.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200/80 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-zinc-900">
              {user.role === 'customer' ? 'Your Recent Orders' : 'Recent Platform Orders'}
            </h2>
            <Link to="/orders" className="text-xs font-medium text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Order #</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Payment</th>
                  <th className="px-4 py-2.5 font-medium">Total</th>
                  <th className="px-4 py-2.5 font-medium text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50/70 transition-colors">
                    <td className="px-4 py-2.5 font-mono font-medium text-zinc-900">{o.order_number}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-2.5 capitalize text-zinc-600">{o.payment_status}</td>
                    <td className="px-4 py-2.5 font-medium tabular-nums">${Number(o.total_amount).toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <a href={`/api/orders/${o.id}/invoice`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
                        Invoice
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Featured Catalog */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-zinc-900">Featured Enterprise Solutions</h2>
          <Link to="/products" className="text-xs font-medium text-brand-600 hover:underline">
            View full catalog
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <Card key={p.id} className="p-4 flex flex-col justify-between">
              <div>
                <div className="h-20 rounded-md bg-zinc-50 border border-zinc-100 flex items-center justify-center mb-3">
                  <Package className="text-zinc-400" size={24} />
                </div>
                <div className="text-[11px] font-medium text-brand-600">{p.category}</div>
                <Link to={`/products/${p.id}`} className="text-sm font-semibold text-zinc-900 hover:text-brand-600 block mt-0.5">
                  {p.name}
                </Link>
                <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{p.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between">
                <span className="font-semibold text-sm text-zinc-900 tabular-nums">${Number(p.price).toFixed(2)}</span>
                <button
                  onClick={() => handleAdd(p)}
                  className="h-7 px-2.5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors"
                >
                  Add
                </button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
