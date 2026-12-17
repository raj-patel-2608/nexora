import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Card, PageHeader, TabBar } from '../components/ui/Primitives';

export default function Integrations() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('webhooks');
  const [webhooks, setWebhooks] = useState([]);
  const [hookForm, setHookForm] = useState({ name: '', target_url: '', event_type: 'order.created' });
  const [previewUrl, setPreviewUrl] = useState('http://127.0.0.1:3000/internal-api/metadata');
  const [previewResult, setPreviewResult] = useState(null);

  const [partnerQuery, setPartnerQuery] = useState('');
  const [partners, setPartners] = useState([]);

  const [gqlQuery, setGqlQuery] = useState('{ products { id name price } }');
  const [gqlResult, setGqlResult] = useState(null);

  const [workspacePayload, setWorkspacePayload] = useState('{"layout": "compact", "currency": "USD"}');
  const [workspaceResult, setWorkspaceResult] = useState(null);

  const loadWebhooks = async () => {
    try {
      const data = await apiFetch('/api/services/webhooks');
      setWebhooks(data.webhooks || []);
    } catch {
      // ignore
    }
  };

  const searchPartners = async (q = '') => {
    const data = await apiFetch('/api/services/partners/search', {
      method: 'POST',
      body: JSON.stringify({
        filter: q ? { tier: 'public', name: { $regex: q } } : { tier: 'public' },
      }),
    });
    setPartners(data.results || []);
  };

  useEffect(() => {
    loadWebhooks();
    searchPartners('');
  }, []);

  const createWebhook = async (e) => {
    e.preventDefault();
    await apiFetch('/api/services/webhooks', { method: 'POST', body: JSON.stringify(hookForm) });
    setHookForm({ name: '', target_url: '', event_type: 'order.created' });
    addToast('Webhook registered', 'success');
    loadWebhooks();
  };

  const fetchPreview = async (e) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/api/services/url-preview', { method: 'POST', body: JSON.stringify({ url: previewUrl }) });
      setPreviewResult(data);
    } catch (err) {
      setPreviewResult({ error: err.message });
    }
  };

  const runGraphql = async (e) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/api/services/graphql', { method: 'POST', body: JSON.stringify({ query: gqlQuery }) });
      setGqlResult(data);
    } catch (err) {
      setGqlResult({ error: err.message });
    }
  };

  const importWorkspace = async (e) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/api/services/import-workspace', { method: 'POST', body: JSON.stringify({ payload: workspacePayload }) });
      setWorkspaceResult(data);
    } catch (err) {
      setWorkspaceResult({ error: err.message });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Integrations & API Services" description="Configure outbound webhooks, preview partner feeds, and query the GraphQL API." />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'webhooks', label: 'Webhooks & Feed Preview' },
          { id: 'partners', label: 'Partner Directory' },
          { id: 'graphql', label: 'GraphQL & Workspace' },
        ]}
      />

      {tab === 'webhooks' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900">Outbound Webhooks</h2>
            <form onSubmit={createWebhook} className="space-y-2.5">
              <input
                type="text"
                required
                placeholder="Webhook Name"
                value={hookForm.name}
                onChange={(e) => setHookForm({ ...hookForm, name: e.target.value })}
                className="w-full h-8 px-3 border border-zinc-200 rounded-md text-xs"
              />
              <input
                type="url"
                required
                placeholder="Target URL"
                value={hookForm.target_url}
                onChange={(e) => setHookForm({ ...hookForm, target_url: e.target.value })}
                className="w-full h-8 px-3 border border-zinc-200 rounded-md text-xs"
              />
              <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Add Webhook
              </button>
            </form>
            <div className="space-y-2 pt-2">
              {webhooks.map((w) => (
                <div key={w.id} className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs">
                  <div className="font-semibold text-zinc-900">{w.name}</div>
                  <div className="text-zinc-500 font-mono text-[11px] truncate mt-0.5">{w.target_url}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <form onSubmit={fetchPreview} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">Endpoint &amp; Feed Preview</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={previewUrl}
                  onChange={(e) => setPreviewUrl(e.target.value)}
                  className="flex-1 h-8 px-3 border border-zinc-200 rounded-md text-xs font-mono"
                />
                <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                  Fetch
                </button>
              </div>
              {previewResult && (
                <pre className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs overflow-auto max-h-60 font-mono">
                  {JSON.stringify(previewResult, null, 2)}
                </pre>
              )}
            </form>
          </Card>
        </div>
      )}

      {tab === 'partners' && (
        <Card className="p-5 space-y-4">
          <div className="flex gap-2 max-w-md">
            <input
              type="text"
              value={partnerQuery}
              onChange={(e) => setPartnerQuery(e.target.value)}
              placeholder="Partner name..."
              className="flex-1 h-8 px-3 border border-zinc-200 rounded-md text-xs"
            />
            <button type="button" onClick={() => searchPartners(partnerQuery)} className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
              Search
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {partners.map((p) => (
              <div key={p.id} className="p-3.5 rounded-md bg-zinc-50 border border-zinc-200 text-xs">
                <div className="font-semibold text-zinc-900">{p.name}</div>
                <div className="text-zinc-500 mt-1">{p.category} • {p.region}</div>
                <div className="text-zinc-400 font-mono text-[11px] mt-1">{p.endpoint}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'graphql' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5">
            <form onSubmit={runGraphql} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">GraphQL API Explorer</h2>
              <textarea
                rows={4}
                value={gqlQuery}
                onChange={(e) => setGqlQuery(e.target.value)}
                className="w-full p-3 border border-zinc-200 rounded-md text-xs font-mono"
              />
              <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Execute Query
              </button>
              {gqlResult && (
                <pre className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs overflow-auto max-h-60 font-mono">
                  {JSON.stringify(gqlResult, null, 2)}
                </pre>
              )}
            </form>
          </Card>

          <Card className="p-5">
            <form onSubmit={importWorkspace} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">Import Workspace Configuration</h2>
              <textarea
                rows={4}
                value={workspacePayload}
                onChange={(e) => setWorkspacePayload(e.target.value)}
                className="w-full p-3 border border-zinc-200 rounded-md text-xs font-mono"
              />
              <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Import Config
              </button>
              {workspaceResult && (
                <pre className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs overflow-auto font-mono">
                  {JSON.stringify(workspaceResult, null, 2)}
                </pre>
              )}
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
