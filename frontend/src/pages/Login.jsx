import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, NexoraLogo } from '../components/ui/Primitives';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      const next = searchParams.get('next');
      if (next) {
        window.location.href = `/api/auth/sso-redirect?next=${encodeURIComponent(next)}`;
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-10 space-y-6">
      <div className="flex justify-center">
        <NexoraLogo />
      </div>
      <Card className="p-6">
        <h1 className="text-lg font-semibold text-zinc-900">Sign in to NEXORA</h1>
        <p className="text-xs text-zinc-500 mt-1">Enter your work credentials to access your workspace.</p>

        {error && (
          <div className="mt-4 p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Work Email</label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@company.com"
              className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs focus:outline-none focus:border-zinc-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs focus:outline-none focus:border-zinc-400"
            />
          </div>

          <div className="flex items-center justify-between text-xs pt-0.5">
            <Link to="/forgot-password" className="text-brand-600 hover:underline">
              Forgot password?
            </Link>
            <Link to="/register" className="text-zinc-600 hover:text-zinc-900">
              Create account
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-9 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </Card>
    </div>
  );
}
