import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Card, PageHeader, TabBar } from '../components/ui/Primitives';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const { addToast } = useToast();
  const [tab, setTab] = useState('profile');
  const [form, setForm] = useState({ full_name: '', job_title: '', bio: '', phone: '', department: '' });
  const [newEmail, setNewEmail] = useState('');
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [addresses, setAddresses] = useState([]);
  const [newAddr, setNewAddr] = useState({ label: '', street: '', city: '', state: '', postal_code: '' });
  const [apiKeyInfo, setApiKeyInfo] = useState(null);

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || '',
        job_title: user.job_title || '',
        bio: user.bio || '',
        phone: user.phone || '',
        department: user.department || '',
      });
      setNewEmail(user.email || '');
      apiFetch(`/api/users/${user.id}/addresses`)
        .then((d) => setAddresses(d.addresses || []))
        .catch(() => {});
      apiFetch('/api/users/me/api-key')
        .then((d) => setApiKeyInfo(d))
        .catch(() => {});
    }
  }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/users/profile', { method: 'PUT', body: JSON.stringify(form) });
      await refreshUser();
      addToast('Profile updated', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const changeEmail = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/users/email-change', { method: 'POST', body: JSON.stringify({ email: newEmail }) });
      await refreshUser();
      addToast('Primary email updated', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/change-password', { method: 'POST', body: JSON.stringify(pwForm) });
      setPwForm({ currentPassword: '', newPassword: '' });
      addToast('Password changed successfully', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const addAddress = async (e) => {
    e.preventDefault();
    const data = await apiFetch(`/api/users/${user.id}/addresses`, { method: 'POST', body: JSON.stringify(newAddr) });
    setAddresses((prev) => [...prev, data.address]);
    setNewAddr({ label: '', street: '', city: '', state: '', postal_code: '' });
    addToast('Address added', 'success');
  };

  if (!user) return null;

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title="Account & Settings" description="Manage personal information, delivery addresses, security credentials, and API keys." />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'profile', label: 'Profile' },
          { id: 'addresses', label: 'Addresses' },
          { id: 'security', label: 'Security & Password' },
          { id: 'api', label: 'API Access' },
        ]}
      />

      {tab === 'profile' && (
        <Card className="p-5">
          <form onSubmit={saveProfile} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Job Title</label>
                <input
                  type="text"
                  value={form.job_title}
                  onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                  className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Department</label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Bio</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full p-3 border border-zinc-200 rounded-md text-xs"
              />
            </div>
            <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium">
              Save Changes
            </button>
          </form>
        </Card>
      )}

      {tab === 'addresses' && (
        <Card className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {addresses.map((a) => (
              <div key={a.id} className="p-3.5 rounded-md border border-zinc-200 bg-zinc-50/50 text-xs">
                <div className="font-semibold text-zinc-900">{a.label}</div>
                <div className="text-zinc-600 mt-1">{a.street}</div>
                <div className="text-zinc-500">{a.city}, {a.state} {a.postal_code}</div>
              </div>
            ))}
          </div>
          <form onSubmit={addAddress} className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-3 border-t border-zinc-100">
            <input
              type="text"
              placeholder="Label"
              required
              value={newAddr.label}
              onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
              className="h-8 px-2.5 border border-zinc-200 rounded-md text-xs"
            />
            <input
              type="text"
              placeholder="Street"
              required
              value={newAddr.street}
              onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
              className="h-8 px-2.5 border border-zinc-200 rounded-md text-xs col-span-2"
            />
            <input
              type="text"
              placeholder="City"
              required
              value={newAddr.city}
              onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
              className="h-8 px-2.5 border border-zinc-200 rounded-md text-xs"
            />
            <input
              type="text"
              placeholder="ZIP"
              required
              value={newAddr.postal_code}
              onChange={(e) => setNewAddr({ ...newAddr, state: 'CA', postal_code: e.target.value })}
              className="h-8 px-2.5 border border-zinc-200 rounded-md text-xs"
            />
            <button type="submit" className="h-8 px-3 rounded-md bg-zinc-900 text-white text-xs font-medium">
              Add
            </button>
          </form>
        </Card>
      )}

      {tab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5">
            <form onSubmit={changeEmail} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">Primary Email</h2>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
              />
              <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Update Email
              </button>
            </form>
          </Card>

          <Card className="p-5">
            <form onSubmit={changePassword} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">Change Password</h2>
              <input
                type="password"
                required
                placeholder="Current Password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
              />
              <input
                type="password"
                required
                placeholder="New Password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
              />
              <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Update Password
              </button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'api' && (
        <Card className="p-5 space-y-2.5">
          <h2 className="text-sm font-semibold text-zinc-900">Account &amp; API Credentials</h2>
          <div className="text-xs text-zinc-600 tabular-nums">
            Role: <span className="font-medium capitalize">{user.role.replace(/_/g, ' ')}</span> • Credit Balance:{' '}
            <span className="font-medium">${Number(user.credit_balance || 0).toFixed(2)}</span>
          </div>
          {apiKeyInfo && (
            <div className="text-xs font-mono bg-zinc-50 p-3 rounded-md border border-zinc-200 break-all">
              {apiKeyInfo.apiKey}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
