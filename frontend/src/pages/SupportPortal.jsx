import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Card, PageHeader, StatusBadge, TabBar } from '../components/ui/Primitives';

export default function SupportPortal() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('tickets');
  const [tickets, setTickets] = useState([]);
  const [orders, setOrders] = useState([]);
  const [pingHost, setPingHost] = useState('127.0.0.1');
  const [diagOutput, setDiagOutput] = useState('');

  const loadData = async () => {
    try {
      const [tData, oData] = await Promise.all([
        apiFetch('/api/support/tickets'),
        apiFetch('/api/orders?limit=25'),
      ]);
      setTickets(tData.tickets || []);
      setOrders(oData.orders || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateOrderStatus = async (id, status) => {
    await apiFetch(`/api/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    addToast(`Order status updated to ${status}`, 'success');
    loadData();
  };

  const updateTicketStatus = async (id, status) => {
    await apiFetch(`/api/support/tickets/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    addToast(`Ticket marked ${status}`, 'success');
    loadData();
  };

  const runDiagnostic = async (e) => {
    e.preventDefault();
    const data = await apiFetch('/api/admin/diagnostics/ping', {
      method: 'POST',
      body: JSON.stringify({ host: pingHost }),
    });
    setDiagOutput(data.output);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Support Desk" description="Manage customer support tickets, order fulfillment states, and connectivity diagnostics." />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'tickets', label: `Support Tickets (${tickets.length})` },
          { id: 'orders', label: 'Order Fulfillment' },
          { id: 'diagnostics', label: 'Connectivity Diagnostics' },
        ]}
      />

      {tab === 'tickets' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Ticket #</th>
                  <th className="px-4 py-2.5 font-medium">Requester</th>
                  <th className="px-4 py-2.5 font-medium">Subject</th>
                  <th className="px-4 py-2.5 font-medium">Priority</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-2.5 font-mono font-medium text-zinc-900">{t.ticket_number}</td>
                    <td className="px-4 py-2.5 text-zinc-700">{t.requester_name}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-zinc-900">{t.subject}</div>
                      <div className="text-[11px] text-zinc-500 line-clamp-1" dangerouslySetInnerHTML={{ __html: t.description }} />
                    </td>
                    <td className="px-4 py-2.5 capitalize text-zinc-600">{t.priority}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-2.5 text-right">
                      <select
                        value={t.status}
                        onChange={(e) => updateTicketStatus(t.id, e.target.value)}
                        className="h-7 px-2 border border-zinc-200 rounded text-xs bg-white"
                      >
                        <option value="open">open</option>
                        <option value="in_progress">in_progress</option>
                        <option value="resolved">resolved</option>
                        <option value="closed">closed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'orders' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Order #</th>
                  <th className="px-4 py-2.5 font-medium">Customer</th>
                  <th className="px-4 py-2.5 font-medium">Total</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-2.5 font-mono font-medium text-zinc-900">{o.order_number}</td>
                    <td className="px-4 py-2.5 text-zinc-700">{o.customer_name || o.user_id}</td>
                    <td className="px-4 py-2.5 tabular-nums font-medium">${Number(o.total_amount).toFixed(2)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-2.5 text-right">
                      <select
                        value={o.status}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                        className="h-7 px-2 border border-zinc-200 rounded text-xs bg-white"
                      >
                        {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'refunded', 'cancelled'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'diagnostics' && (
        <Card className="p-5">
          <form onSubmit={runDiagnostic} className="space-y-3">
            <h2 className="text-sm font-semibold text-zinc-900">Connectivity Diagnostic Tool</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={pingHost}
                onChange={(e) => setPingHost(e.target.value)}
                placeholder="Hostname or IP"
                className="flex-1 h-8 px-3 border border-zinc-200 rounded-md text-xs font-mono"
              />
              <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Run Ping
              </button>
            </div>
            {diagOutput && (
              <pre className="p-3 rounded-md bg-zinc-950 text-emerald-400 text-xs overflow-auto font-mono">{diagOutput}</pre>
            )}
          </form>
        </Card>
      )}
    </div>
  );
}
