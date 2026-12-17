import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, NexoraLogo } from '../components/ui/Primitives';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', full_name: '', password: '' });
  const [handleStatus, setHandleStatus] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checkUsername = async (val) => {
    if (!val) {
      setHandleStatus(null);
      return;
    }
    try {
      const data = await apiFetch(`/api/users/check-handle?username=${encodeURIComponent(val)}`);
      setHandleStatus(data.available ? 'available' : 'taken');
    } catch {
      setHandleStatus(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-8 space-y-6">
      <div className="flex justify-center">
        <NexoraLogo />
      </div>
      <Card className="p-6">
        <h1 className="text-lg font-semibold text-zinc-900">Create your account</h1>
        <p className="text-xs text-zinc-500 mt-1">Start managing procurement, documents, and subscriptions.</p>

        {error && (
          <div className="mt-4 p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Username</label>
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => {
                setForm({ ...form, username: e.target.value });
                checkUsername(e.target.value);
              }}
              className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
            />
            {handleStatus && (
              <div className={`text-[11px] mt-1 ${handleStatus === 'available' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {handleStatus === 'available' ? 'Username is available' : 'Username is already taken'}
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Work Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-9 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-zinc-500 mt-4 text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-600 hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
