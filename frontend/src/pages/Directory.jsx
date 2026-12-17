import React, { useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, EmptyState, PageHeader } from '../components/ui/Primitives';

export default function Directory() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);

  const searchDir = async (query = q) => {
    try {
      const data = await apiFetch(`/api/users/directory?q=${encodeURIComponent(query)}`);
      setResults(data.results || []);
    } catch {
      setResults([]);
    }
  };

  useEffect(() => {
    searchDir('');
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader title="Corporate Directory" description="Find internal contacts, support leads, and department extensions." />

      {user && (
        <Card className="p-4">
          <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-1">Your Public Profile Card</div>
          <div className="text-sm font-semibold text-zinc-900">{user.full_name} ({user.job_title || 'Member'})</div>
          <div className="text-xs text-zinc-600 mt-1" dangerouslySetInnerHTML={{ __html: user.bio || 'No bio set.' }} />
        </Card>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          searchDir(q);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 text-zinc-400" size={15} />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email, or department..."
            className="w-full h-9 pl-9 pr-3 border border-zinc-200 rounded-md text-xs bg-white focus:outline-none focus:border-zinc-400"
          />
        </div>
        <button type="submit" className="h-9 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium">
          Search
        </button>
      </form>

      {results.length === 0 ? (
        <Card>
          <EmptyState icon={Users} title="No directory matches" description="Try searching with a different name or department." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((entry) => (
            <Card key={entry.id} className="p-4">
              <div className="text-sm font-semibold text-zinc-900">{entry.cn}</div>
              <div className="text-xs text-brand-600 font-medium mt-0.5">{entry.title} — {entry.department}</div>
              <div className="text-xs text-zinc-600 mt-2">{entry.mail}</div>
              <div className="text-[11px] text-zinc-400 mt-1 tabular-nums">Ext: {entry.internalExtension} • {entry.phone}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
