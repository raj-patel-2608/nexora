import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { Card, PageHeader } from '../components/ui/Primitives';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/audit-logs')
      .then((d) => setLogs(d.logs || []))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader title="System Audit Logs" description="Recent security and operational events across NEXORA." />

      {error && <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Timestamp</th>
                <th className="px-4 py-2.5 font-medium">Actor</th>
                <th className="px-4 py-2.5 font-medium">Action</th>
                <th className="px-4 py-2.5 font-medium">Resource</th>
                <th className="px-4 py-2.5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-zinc-50/70">
                  <td className="px-4 py-2.5 text-zinc-500 tabular-nums">{l.created_at}</td>
                  <td className="px-4 py-2.5 font-medium text-zinc-900">{l.actor_email}</td>
                  <td className="px-4 py-2.5 font-mono text-zinc-700">{l.action}</td>
                  <td className="px-4 py-2.5 font-mono text-zinc-500">{l.resource}</td>
                  <td className="px-4 py-2.5 text-zinc-600">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
