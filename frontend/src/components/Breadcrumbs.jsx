import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const LABELS = {
  products: 'Catalog',
  cart: 'Cart & Checkout',
  orders: 'Orders & Invoices',
  subscriptions: 'Subscriptions',
  documents: 'Document Center',
  directory: 'Directory',
  integrations: 'Integrations & API',
  profile: 'Account & Settings',
  inventory: 'Inventory & POs',
  employees: 'Workforce & Approvals',
  support: 'Support Desk',
  admin: 'Admin Console',
  'audit-logs': 'Audit Logs',
  login: 'Sign In',
  register: 'Create Account',
  'forgot-password': 'Password Recovery',
};

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  if (pathname === '/') return null;

  const segments = pathname.split('/').filter(Boolean);

  return (
    <nav className="flex items-center gap-1.5 text-xs text-zinc-500 mb-4" aria-label="Breadcrumb">
      <Link to="/" className="hover:text-zinc-900 font-medium transition-colors">
        NEXORA
      </Link>
      {segments.map((seg, idx) => {
        const to = '/' + segments.slice(0, idx + 1).join('/');
        const isLast = idx === segments.length - 1;
        const label = LABELS[seg] || (Number(seg) ? `#${seg}` : seg);
        return (
          <React.Fragment key={to}>
            <ChevronRight size={12} className="text-zinc-400" />
            {isLast ? (
              <span className="text-zinc-900 font-medium">{label}</span>
            ) : (
              <Link to={to} className="hover:text-zinc-900 transition-colors">
                {label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
