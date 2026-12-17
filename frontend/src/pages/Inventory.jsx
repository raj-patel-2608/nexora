import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Card, PageHeader, StatusBadge, TabBar } from '../components/ui/Primitives';

export default function Inventory() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('stock');
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [pos, setPos] = useState([]);
  const [adjForm, setAdjForm] = useState({ productId: '', delta: '5', reason: 'Cycle count adjustment' });

  const loadAll = async () => {
    try {
      const [sData, supData, poData] = await Promise.all([
        apiFetch('/api/inventory/stock'),
        apiFetch('/api/inventory/suppliers'),
        apiFetch('/api/inventory/purchase-orders'),
      ]);
      setItems(sData.items || []);
      setSuppliers(supData.suppliers || []);
      setPos(poData.purchaseOrders || []);
      if (sData.items?.length && !adjForm.productId) {
        setAdjForm((f) => ({ ...f, productId: String(sData.items[0].id) }));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const adjustStock = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({ productId: Number(adjForm.productId), delta: Number(adjForm.delta), reason: adjForm.reason }),
      });
      addToast('Warehouse stock updated', 'success');
      loadAll();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const receivePO = async (id) => {
    try {
      await apiFetch(`/api/inventory/purchase-orders/${id}/receive`, { method: 'POST' });
      addToast('Purchase order received into inventory', 'success');
      loadAll();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Inventory & Supply Chain" description="Monitor warehouse stock levels, supplier contacts, and incoming purchase orders." />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'stock', label: 'Warehouse Stock' },
          { id: 'pos', label: 'Purchase Orders' },
          { id: 'suppliers', label: 'Suppliers' },
        ]}
      />

      {tab === 'stock' && (
        <div className="space-y-5">
          <Card className="p-4">
            <form onSubmit={adjustStock} className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 mb-1">Product</label>
                <select
                  value={adjForm.productId}
                  onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value })}
                  className="h-8 px-3 border border-zinc-200 rounded-md text-xs bg-white"
                >
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>{i.sku} — {i.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 mb-1">Qty Delta</label>
                <input
                  type="number"
                  value={adjForm.delta}
                  onChange={(e) => setAdjForm({ ...adjForm, delta: e.target.value })}
                  className="w-24 h-8 px-3 border border-zinc-200 rounded-md text-xs tabular-nums"
                />
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="block text-[11px] font-medium text-zinc-600 mb-1">Reason</label>
                <input
                  type="text"
                  value={adjForm.reason}
                  onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })}
                  className="w-full h-8 px-3 border border-zinc-200 rounded-md text-xs"
                />
              </div>
              <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium">
                Adjust Stock
              </button>
            </form>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">SKU</th>
                    <th className="px-4 py-2.5 font-medium">Product</th>
                    <th className="px-4 py-2.5 font-medium">Category</th>
                    <th className="px-4 py-2.5 font-medium">On Hand</th>
                    <th className="px-4 py-2.5 font-medium">Reserved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {items.map((i) => (
                    <tr key={i.id} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-2.5 font-mono text-zinc-500">{i.sku}</td>
                      <td className="px-4 py-2.5 font-medium text-zinc-900">{i.name}</td>
                      <td className="px-4 py-2.5 text-zinc-600">{i.category}</td>
                      <td className={`px-4 py-2.5 font-semibold tabular-nums ${i.stock < 20 ? 'text-amber-600' : 'text-zinc-900'}`}>{i.stock}</td>
                      <td className="px-4 py-2.5 text-zinc-500 tabular-nums">{i.reserved_stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'pos' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">PO #</th>
                  <th className="px-4 py-2.5 font-medium">Supplier</th>
                  <th className="px-4 py-2.5 font-medium">Product</th>
                  <th className="px-4 py-2.5 font-medium">Qty</th>
                  <th className="px-4 py-2.5 font-medium">Total Cost</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {pos.map((po) => (
                  <tr key={po.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-2.5 font-mono font-medium text-zinc-900">{po.po_number}</td>
                    <td className="px-4 py-2.5 text-zinc-700">{po.supplier_name}</td>
                    <td className="px-4 py-2.5 text-zinc-700">{po.product_name}</td>
                    <td className="px-4 py-2.5 tabular-nums">{po.quantity}</td>
                    <td className="px-4 py-2.5 font-medium tabular-nums">${Number(po.total_cost).toFixed(2)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={po.status} /></td>
                    <td className="px-4 py-2.5 text-right">
                      {po.status !== 'received' && (
                        <button
                          onClick={() => receivePO(po.id)}
                          className="h-7 px-2.5 rounded bg-zinc-900 text-white text-[11px] font-medium hover:bg-zinc-800"
                        >
                          Mark Received
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'suppliers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {suppliers.map((s) => (
            <Card key={s.id} className="p-4 text-xs space-y-1">
              <div className="font-semibold text-sm text-zinc-900">{s.name}</div>
              <div className="text-zinc-500">Region: {s.region}</div>
              <div className="text-zinc-600">{s.contact_email} • {s.phone}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
