import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Search } from 'lucide-react';
import { CacheBucket, EndpointNode } from '../types';

interface Props {
  endpoints: EndpointNode[];
  caches: CacheBucket[];
  mode: 'home' | 'playground' | 'api' | 'cache' | 'docs';
  selectedEndpointId: string | null;
  selectedCacheName: string | null;
  onSelectEndpoint: (ep: EndpointNode) => void;
  onSelectCache: (c: CacheBucket) => void;
}

export const EndpointSidebar: React.FC<Props> = ({
  endpoints,
  caches,
  mode,
  selectedEndpointId,
  selectedCacheName,
  onSelectEndpoint,
  onSelectCache,
}) => {
  const [query, setQuery] = useState('');

  const grouped = useMemo(() => {
    const filtered = endpoints.filter(
      (e) =>
        e.path.toLowerCase().includes(query.toLowerCase()) ||
        e.handler.toLowerCase().includes(query.toLowerCase())
    );
    const map: Record<string, EndpointNode[]> = {};
    for (const ep of filtered) {
      if (!map[ep.tag]) map[ep.tag] = [];
      map[ep.tag].push(ep);
    }
    return map;
  }, [endpoints, query]);

  if (mode === 'docs' || mode === 'home') {
    return null;
  }

  return (
    <aside className="w-64 border-r border-slate-200 bg-white flex flex-col h-full">
      <div className="p-4">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-6">
        {mode === 'cache' ? (
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Cache Buckets
            </div>
            <div className="space-y-1 border-l border-slate-200">
              {caches
                .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
                .map((c) => {
                  const active = c.name === selectedCacheName;
                  const hasWarn = c.unprotectedWriters.length > 0;
                  return (
                    <button
                      key={c.name}
                      onClick={() => onSelectCache(c)}
                      className={`w-full text-left pl-3.5 py-1.5 text-xs transition -ml-px border-l-2 flex items-center justify-between ${
                        active
                          ? 'border-slate-900 font-semibold text-slate-900'
                          : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <span className="font-mono">{c.name}</span>
                      {hasWarn ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        ) : (
          Object.entries(grouped).map(([tag, eps]) => (
            <div key={tag}>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {tag}
              </div>
              <div className="space-y-1 border-l border-slate-200">
                {eps.map((ep) => {
                  const active = ep.id === selectedEndpointId;
                  return (
                    <button
                      key={ep.id}
                      onClick={() => onSelectEndpoint(ep)}
                      className={`w-full text-left pl-3.5 py-1.5 text-xs transition -ml-px border-l-2 flex items-center justify-between gap-2 ${
                        active
                          ? 'border-slate-900 font-semibold text-slate-900'
                          : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <span className="font-mono truncate">{ep.path}</span>
                      {ep.status === 'healthy' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
