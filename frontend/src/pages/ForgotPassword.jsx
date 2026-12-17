import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { Card, NexoraLogo } from '../components/ui/Primitives';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const data = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(data.message);
      setStep(2);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const data = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, token, newPassword }),
      });
      setMessage(data.message);
      setStep(3);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-10 space-y-6">
      <div className="flex justify-center">
        <NexoraLogo />
      </div>
      <Card className="p-6">
        <h1 className="text-lg font-semibold text-zinc-900">Reset Password</h1>
        <p className="text-xs text-zinc-500 mt-1">Recover access to your NEXORA account.</p>

        {error && <div className="mt-4 p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>}
        {message && (
          <div className="mt-4 p-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{message}</div>
        )}

        {step === 1 && (
          <form onSubmit={handleRequest} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Registered Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
              />
            </div>
            <button type="submit" className="w-full h-9 rounded-md bg-zinc-900 text-white text-xs font-medium">
              Send Verification Code
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleReset} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">4-Digit Verification Code</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-9 px-3 border border-zinc-200 rounded-md text-xs"
              />
            </div>
            <button type="submit" className="w-full h-9 rounded-md bg-zinc-900 text-white text-xs font-medium">
              Update Password
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="mt-5">
            <Link to="/login" className="flex items-center justify-center w-full h-9 rounded-md bg-zinc-900 text-white text-xs font-medium">
              Return to Sign In
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
