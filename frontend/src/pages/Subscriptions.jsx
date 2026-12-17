import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Card, PageHeader, StatusBadge } from '../components/ui/Primitives';

export default function Subscriptions() {
  const { addToast } = useToast();
  const [plans, setPlans] = useState([]);
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);

  const load = async () => {
    try {
      const [pData, cData, hData] = await Promise.all([
        apiFetch('/api/subscriptions/plans'),
        apiFetch('/api/subscriptions/current'),
        apiFetch('/api/subscriptions/billing-history'),
      ]);
      setPlans(pData.plans || []);
      setCurrent(cData.subscription);
      setHistory(hData.billingHistory || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const upgrade = async (slug) => {
    try {
      await apiFetch('/api/subscriptions/upgrade', {
        method: 'POST',
        body: JSON.stringify({ planSlug: slug, billingCycle: 'monthly' }),
      });
      addToast(`Switched to ${slug} plan`, 'success');
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const cancelSub = async () => {
    try {
      const data = await apiFetch('/api/subscriptions/cancel', { method: 'POST' });
      addToast(`Subscription cancelled. Credited $${data.credited}`, 'info');
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Subscriptions & Billing" description="Manage your NEXORA workspace plan, seat entitlements, and billing history." />

      {current && (
        <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium text-zinc-500">Current Plan</div>
            <div className="flex items-center gap-2.5 mt-1">
              <span className="text-base font-semibold text-zinc-900">
                {current.plan_name} ({current.billing_cycle})
              </span>
              <StatusBadge status={current.status} />
            </div>
            <div className="text-xs text-zinc-500 mt-1 tabular-nums">
              Seat limit: {current.seat_limit} • Renews: {current.renewal_date}
            </div>
          </div>
          {current.status === 'active' && (
            <button
              onClick={cancelSub}
              className="h-8 px-3.5 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium transition-colors"
            >
              Cancel Subscription
            </button>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((p, idx) => (
          <Card key={p.id} className={`p-5 flex flex-col justify-between ${idx === 1 ? 'border-2 border-zinc-900' : ''}`}>
            <div>
              <div className="text-sm font-semibold text-zinc-900">{p.name}</div>
              <div className="text-2xl font-semibold text-zinc-900 mt-2 tabular-nums">
                ${p.monthly_price}
                <span className="text-xs font-normal text-zinc-500">/mo</span>
              </div>
              <div className="text-xs text-zinc-500 mt-1">Up to {p.seat_limit} seats</div>
              <div className="mt-4 pt-4 border-t border-zinc-100 flex items-start gap-2 text-xs text-zinc-600">
                <Check size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>{p.features}</span>
              </div>
            </div>
            <button
              onClick={() => upgrade(p.slug)}
              className="mt-5 w-full h-8 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors"
            >
              Select {p.name}
            </button>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-200/80 text-xs font-semibold text-zinc-900">Billing History</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Plan</th>
                <th className="px-4 py-2.5 font-medium">Cycle</th>
                <th className="px-4 py-2.5 font-medium">Amount</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {history.map((h) => (
                <tr key={h.id} className="hover:bg-zinc-50/70">
                  <td className="px-4 py-2.5 font-medium text-zinc-900">{h.plan_name}</td>
                  <td className="px-4 py-2.5 capitalize text-zinc-600">{h.billing_cycle}</td>
                  <td className="px-4 py-2.5 tabular-nums font-medium">${Number(h.amount_paid).toFixed(2)}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={h.status} /></td>
                  <td className="px-4 py-2.5 text-zinc-500 tabular-nums">{h.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
