import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import Pagination from '../components/Pagination';
import { Card, PageHeader, StatusBadge, TabBar } from '../components/ui/Primitives';

export default function AdminDashboard() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState({ ordersByStatus: [], lowStockProducts: [] });
  const [users, setUsers] = useState([]);
  const [userPage, setUserPage] = useState(1);
  const [userPagination, setUserPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [products, setProducts] = useState([]);
  const [newProd, setNewProd] = useState({ sku: '', name: '', category: 'Hardware', price: '', stock: '25', description: '' });
  const [settings, setSettings] = useState([]);
  const [settingKey, setSettingKey] = useState('maintenance_mode');
  const [settingVal, setSettingVal] = useState('false');

  const loadAll = async (uPg = userPage) => {
    try {
      const [sData, rData, uData, pData, cfgData] = await Promise.all([
        apiFetch('/api/admin/stats'),
        apiFetch('/api/admin/reports/monthly'),
        apiFetch(`/api/admin/users?page=${uPg}&limit=10`),
        apiFetch('/api/products?limit=50'),
        apiFetch('/api/admin/settings'),
      ]);
      setStats(sData.stats);
      setReports(rData);
      setUsers(uData.users || []);
      if (uData.pagination) setUserPagination(uData.pagination);
      setProducts(pData.products || []);
      setSettings(cfgData.settings || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll(1);
  }, []);

  const toggleStatus = async (u) => {
    const nextStatus = u.account_status === 'active' ? 'suspended' : 'active';
    await apiFetch(`/api/admin/users/${u.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ account_status: nextStatus }),
    });
    addToast(`${u.full_name} marked ${nextStatus}`, 'info');
    loadAll(userPage);
  };

  const changeRole = async (u, role) => {
    await apiFetch(`/api/users/${u.id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    addToast(`Updated ${u.full_name} role to ${role}`, 'success');
    loadAll(userPage);
  };

  const addProduct = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(newProd) });
      setNewProd({ sku: '', name: '', category: 'Hardware', price: '', stock: '25', description: '' });
      addToast('Product added to catalog', 'success');
      loadAll(userPage);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveSetting = async (e) => {
    e.preventDefault();
    await apiFetch('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({ key: settingKey, value: settingVal }),
    });
    addToast('Platform setting saved', 'success');
    loadAll(userPage);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admin Console"
        description="Platform operations, user governance, catalog inventory, and system configuration."
        actions={
          <Link
            to="/admin/audit-logs"
            className="inline-flex items-center h-8 px-3.5 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
          >
            View Audit Logs
          </Link>
        }
      />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview & Reports' },
          { id: 'users', label: 'Users & Roles' },
          { id: 'products', label: 'Catalog Management' },
          { id: 'settings', label: 'System Settings' },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-5">
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <Card className="p-4">
                <div className="text-[11px] text-zinc-500">Users</div>
                <div className="text-xl font-semibold mt-1 tabular-nums">{stats.totalUsers}</div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] text-zinc-500">Orders</div>
                <div className="text-xl font-semibold mt-1 tabular-nums">{stats.totalOrders}</div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] text-zinc-500">Paid Revenue</div>
                <div className="text-xl font-semibold mt-1 tabular-nums">${stats.totalRevenue.toLocaleString()}</div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] text-zinc-500">Products</div>
                <div className="text-xl font-semibold mt-1 tabular-nums">{stats.totalProducts}</div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] text-zinc-500">Open Tickets</div>
                <div className="text-xl font-semibold mt-1 tabular-nums">{stats.openTickets}</div>
              </Card>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <h2 className="text-xs font-semibold text-zinc-900 mb-3">Orders by Status</h2>
              <div className="divide-y divide-zinc-100 text-xs">
                {reports.ordersByStatus.map((row) => (
                  <div key={row.status} className="flex justify-between py-2">
                    <StatusBadge status={row.status} />
                    <span className="text-zinc-600 tabular-nums">
                      {row.count} orders (${Number(row.total).toFixed(2)})
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-xs font-semibold text-zinc-900 mb-3">Low Stock Inventory</h2>
              <div className="divide-y divide-zinc-100 text-xs">
                {reports.lowStockProducts.map((p) => (
                  <div key={p.id} className="flex justify-between py-2">
                    <span className="text-zinc-700">
                      <span className="font-mono text-zinc-400 mr-2">{p.sku}</span>
                      {p.name}
                    </span>
                    <span className="font-semibold text-amber-600 tabular-nums">{p.stock} left</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">User</th>
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Department</th>
                  <th className="px-4 py-2.5 font-medium">Role</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-2.5 font-medium text-zinc-900">{u.full_name}</td>
                    <td className="px-4 py-2.5 text-zinc-600">{u.email}</td>
                    <td className="px-4 py-2.5 text-zinc-500">{u.department}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={u.role}
                        onChange={(e) => changeRole(u, e.target.value)}
                        className="h-7 px-2 border border-zinc-200 rounded text-xs bg-white"
                      >
                        <option value="customer">customer</option>
                        <option value="support">support</option>
                        <option value="sales">sales</option>
                        <option value="inventory_manager">inventory_manager</option>
                        <option value="department_manager">department_manager</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5"><StatusBadge status={u.account_status} /></td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => toggleStatus(u)}
                        className="h-7 px-2.5 rounded border border-zinc-200 text-xs font-medium hover:bg-zinc-50"
                      >
                        {u.account_status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-3">
            <Pagination
              page={userPagination.page}
              totalPages={userPagination.totalPages}
              total={userPagination.total}
              limit={userPagination.limit}
              onPageChange={(nextPg) => {
                setUserPage(nextPg);
                loadAll(nextPg);
              }}
            />
          </div>
        </Card>
      )}

      {tab === 'products' && (
        <div className="space-y-5">
          <Card className="p-5">
            <form onSubmit={addProduct} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">Add New Product</h2>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="SKU (e.g. NX-HW-199)"
                  value={newProd.sku}
                  onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                  className="h-8 px-3 border border-zinc-200 rounded-md text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Product Name"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="h-8 px-3 border border-zinc-200 rounded-md text-xs sm:col-span-2"
                />
                <select
                  value={newProd.category}
                  onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                  className="h-8 px-3 border border-zinc-200 rounded-md text-xs bg-white"
                >
                  {['Hardware', 'Software', 'Networking', 'Accessories', 'Services'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  step="0.01"
                  placeholder="Price"
                  value={newProd.price}
                  onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                  className="h-8 px-3 border border-zinc-200 rounded-md text-xs tabular-nums"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Description"
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  className="flex-1 h-8 px-3 border border-zinc-200 rounded-md text-xs"
                />
                <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                  Create Product
                </button>
              </div>
            </form>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">SKU</th>
                    <th className="px-4 py-2.5 font-medium">Name</th>
                    <th className="px-4 py-2.5 font-medium">Category</th>
                    <th className="px-4 py-2.5 font-medium">Price</th>
                    <th className="px-4 py-2.5 font-medium">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-2.5 font-mono text-zinc-500">{p.sku}</td>
                      <td className="px-4 py-2.5 font-medium text-zinc-900">{p.name}</td>
                      <td className="px-4 py-2.5 text-zinc-600">{p.category}</td>
                      <td className="px-4 py-2.5 tabular-nums">${Number(p.price).toFixed(2)}</td>
                      <td className="px-4 py-2.5 tabular-nums">{p.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'settings' && (
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">Platform Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {settings.map((s) => (
              <div key={s.key} className="p-3 rounded-md bg-zinc-50 border border-zinc-200 flex justify-between">
                <span className="font-mono text-zinc-600">{s.key}</span>
                <span className="font-semibold text-zinc-900">{s.value}</span>
              </div>
            ))}
          </div>
          <form onSubmit={saveSetting} className="flex flex-wrap gap-2 pt-2">
            <input
              type="text"
              value={settingKey}
              onChange={(e) => setSettingKey(e.target.value)}
              className="h-8 px-3 border border-zinc-200 rounded-md text-xs font-mono"
            />
            <input
              type="text"
              value={settingVal}
              onChange={(e) => setSettingVal(e.target.value)}
              className="h-8 px-3 border border-zinc-200 rounded-md text-xs"
            />
            <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
              Save Setting
            </button>
          </form>
        </Card>
      )}
    </div>
  );
}
