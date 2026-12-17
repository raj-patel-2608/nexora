import React from 'react';

export function NexoraLogo({ dark = false, compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="w-7 h-7 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center shadow-sm">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2.5 13V3L8 9.5L13.5 3V13" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col">
          <span className={`text-sm font-semibold tracking-tight leading-none ${dark ? 'text-white' : 'text-zinc-900'}`}>
            NEXORA
          </span>
          <span className={`text-[10px] font-medium tracking-wide uppercase mt-0.5 ${dark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Operations
          </span>
        </div>
      )}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-zinc-200/80">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">{title}</h1>
        {description && <p className="text-[13px] text-zinc-500 mt-1">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = '' }) {
  return (
    <div className={`bg-white border border-zinc-200/90 rounded-lg shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${className}`}>
      {children}
    </div>
  );
}

const STATUS_DOTS = {
  active: 'bg-emerald-500',
  approved: 'bg-emerald-500',
  delivered: 'bg-emerald-500',
  paid: 'bg-emerald-500',
  resolved: 'bg-emerald-500',
  received: 'bg-emerald-500',
  confirmed: 'bg-indigo-500',
  processing: 'bg-indigo-500',
  in_progress: 'bg-indigo-500',
  shipped: 'bg-sky-500',
  pending: 'bg-amber-500',
  open: 'bg-amber-500',
  draft: 'bg-zinc-400',
  unpaid: 'bg-amber-500',
  suspended: 'bg-rose-500',
  cancelled: 'bg-zinc-400',
  rejected: 'bg-rose-500',
  refunded: 'bg-amber-500',
  closed: 'bg-zinc-400',
};

export function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  const dot = STATUS_DOTS[key] || 'bg-zinc-400';
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-zinc-200 bg-zinc-50/80 text-[11px] font-medium text-zinc-700 capitalize">
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="py-12 px-6 text-center">
      {Icon && (
        <div className="w-10 h-10 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center mx-auto mb-3 text-zinc-500">
          <Icon size={18} />
        </div>
      )}
      <div className="text-sm font-medium text-zinc-900">{title}</div>
      {description && <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function TabBar({ tabs, active, onChange }) {
  return (
    <div className="flex items-center gap-1 border-b border-zinc-200 overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`px-3.5 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
            active === t.id
              ? 'border-zinc-900 text-zinc-900'
              : 'border-transparent text-zinc-500 hover:text-zinc-800'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
