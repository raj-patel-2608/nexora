import React, { useEffect, useState } from 'react';
import { FileText, Eye, Search, LifeBuoy } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Pagination from '../components/Pagination';
import { Card, EmptyState, PageHeader, StatusBadge } from '../components/ui/Primitives';

const STATUS_TABS = ['All', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'refunded', 'cancelled'];

export default function Orders() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [ticketOrder, setTicketOrder] = useState(null);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [error, setError] = useState('');

  const loadOrders = async (st = statusFilter, search = q, pg = page) => {
    try {
      const params = new URLSearchParams({ status: st, page: String(pg), limit: '10' });
      if (search) params.set('q', search);
      const data = await apiFetch(`/api/orders?${params.toString()}`);
      setOrders(data.orders || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadOrders('All', '', 1);
  }, []);

  const viewOrder = async (id) => {
    try {
      const data = await apiFetch(`/api/orders/${id}`);
      setSelectedOrder(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const issueRefund = async (id) => {
    try {
      await apiFetch(`/api/orders/${id}/refund`, {
        method: 'POST',
        headers: { 'X-User-Role': user?.role || 'customer' },
        body: JSON.stringify({ approvedByRole: user?.role }),
      });
      addToast('Refund processed to customer balance', 'success');
      loadOrders();
      setSelectedOrder(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const submitTicket = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/support/tickets', {
        method: 'POST',
        body: JSON.stringify({
          order_id: ticketOrder.id,
          subject: ticketSubject,
          description: ticketDesc,
          priority: 'normal',
        }),
      });
      addToast(`Support ticket created for ${ticketOrder.order_number}`, 'success');
      setTicketOrder(null);
      setTicketSubject('');
      setTicketDesc('');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Orders & Invoices" description="Track fulfillment status, download official invoices, or open a support request." />

      {error && <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>}

      <Card className="p-3.5 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadOrders(statusFilter, q, 1);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={15} />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by order # or address..."
              className="w-full h-8 pl-9 pr-3 border border-zinc-200 rounded-md text-xs"
            />
          </div>
          <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
            Filter
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
                loadOrders(st, q, 1);
              }}
              className={`h-7 px-2.5 rounded-md text-xs font-medium capitalize transition-colors ${
                statusFilter === st ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {orders.length === 0 ? (
          <EmptyState icon={FileText} title="No orders found" description="No orders matched your current status or search filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Order #</th>
                  <th className="px-4 py-2.5 font-medium">Date</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Payment</th>
                  <th className="px-4 py-2.5 font-medium">Total</th>
                  <th className="px-4 py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50/70 transition-colors">
                    <td className="px-4 py-2.5 font-mono font-medium text-zinc-900">{o.order_number}</td>
                    <td className="px-4 py-2.5 text-zinc-500 tabular-nums">{o.created_at}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-2.5"><StatusBadge status={o.payment_status} /></td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums">${Number(o.total_amount).toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => viewOrder(o.id)}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700"
                      >
                        <Eye size={12} /> Details
                      </button>
                      <a
                        href={`/api/orders/${o.id}/invoice`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded bg-zinc-900 text-white hover:bg-zinc-800"
                      >
                        <FileText size={12} /> Invoice
                      </a>
                      <button
                        onClick={() => {
                          setTicketOrder(o);
                          setTicketSubject(`Inquiry regarding ${o.order_number}`);
                        }}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                      >
                        <LifeBuoy size={12} /> Help
                      </button>
                      {['support', 'admin'].includes(user?.role) && o.status !== 'refunded' && (
                        <button
                          onClick={() => issueRefund(o.id)}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded bg-amber-600 text-white"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-4 pb-3">
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={(nextPg) => {
              setPage(nextPg);
              loadOrders(statusFilter, q, nextPg);
            }}
          />
        </div>
      </Card>

      {selectedOrder && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">Order {selectedOrder.order.order_number}</h2>
            <button onClick={() => setSelectedOrder(null)} className="text-xs text-zinc-500 hover:text-zinc-900">
              Close
            </button>
          </div>
          <div className="text-xs text-zinc-600 space-y-1">
            <div>Shipping Address: {selectedOrder.order.shipping_address}</div>
            <div>Notes: {selectedOrder.order.notes || 'None'}</div>
          </div>
          <div className="border-t border-zinc-100 pt-3 space-y-1.5">
            {selectedOrder.items.map((item) => (
              <div key={item.id} className="flex justify-between text-xs tabular-nums">
                <span>{item.product_name} × {item.quantity}</span>
                <span className="font-medium">${(item.unit_price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {ticketOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 backdrop-blur-[1px] p-4">
          <form onSubmit={submitTicket} className="bg-white rounded-lg border border-zinc-200 shadow-xl max-w-md w-full p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900">Open Support Request ({ticketOrder.order_number})</h3>
            <input
              type="text"
              required
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Subject"
              className="w-full h-8 px-3 border border-zinc-200 rounded-md text-xs"
            />
            <textarea
              rows={3}
              required
              value={ticketDesc}
              onChange={(e) => setTicketDesc(e.target.value)}
              placeholder="Describe your issue..."
              className="w-full p-3 border border-zinc-200 rounded-md text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTicketOrder(null)} className="h-8 px-3 rounded-md border border-zinc-200 text-xs">
                Cancel
              </button>
              <button type="submit" className="h-8 px-3 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Submit Ticket
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
