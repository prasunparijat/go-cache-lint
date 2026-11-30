import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, Search, Database, GitBranch } from 'lucide-react';
import { CacheBucket, EndpointNode } from '../types';

interface Props {
  endpoints: EndpointNode[];
  caches: CacheBucket[];
  mode: 'playground' | 'api' | 'cache' | '3d' | 'docs';
  onModeChange: (m: 'playground' | 'api' | 'cache' | '3d' | 'docs') => void;
  selectedEndpointId: string | null;
  selectedCacheName: string | null;
  onSelectEndpoint: (ep: EndpointNode) => void;
  onSelectCache: (c: CacheBucket) => void;
}

const methodColors: Record<string, string> = {
  GET: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  POST: 'bg-sky-50 text-sky-700 border-sky-200',
  PUT: 'bg-amber-50 text-amber-700 border-amber-200',
  DELETE: 'bg-rose-50 text-rose-700 border-rose-200',
  PATCH: 'bg-violet-50 text-violet-700 border-violet-200',
};

export const EndpointSidebar: React.FC<Props> = ({
  endpoints,
  caches,
  mode,
  onModeChange,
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

  return (
    <aside className="w-80 border-r border-slate-200 bg-white flex flex-col h-full">
      <div className="p-4 border-b border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Explorer
          </span>
          <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => onModeChange('playground')}
              className={`px-2 py-1 rounded-md font-medium transition ${
                mode === 'playground' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Play
            </button>
            <button
              onClick={() => onModeChange('api')}
              className={`px-2 py-1 rounded-md font-medium transition ${
                mode === 'api' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              API Flow
            </button>
            <button
              onClick={() => onModeChange('cache')}
              className={`px-2 py-1 rounded-md font-medium transition ${
                mode === 'cache' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Caches
            </button>
            <button
              onClick={() => onModeChange('3d')}
              className={`px-2 py-1 rounded-md font-medium transition ${
                mode === '3d' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              3D
            </button>
            <button
              onClick={() => onModeChange('docs')}
              className={`px-2 py-1 rounded-md font-medium transition ${
                mode === 'docs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Docs
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter routes or caches..."
            className="w-full pl-8 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-300"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {mode === 'api' || mode === '3d' ? (
          Object.entries(grouped).map(([tag, eps]) => (
            <div key={tag}>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-1.5">
                <GitBranch className="w-3.5 h-3.5" />
                {tag}
              </div>
              <div className="space-y-1">
                {eps.map((ep) => {
                  const active = ep.id === selectedEndpointId;
                  return (
                    <motion.button
                      key={ep.id}
                      whileHover={{ x: 2 }}
                      onClick={() => onSelectEndpoint(ep)}
                      className={`w-full text-left px-2.5 py-2 rounded-lg border text-sm transition flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${
                            active
                              ? 'bg-slate-800 text-slate-100 border-slate-700'
                              : methodColors[ep.method] || 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {ep.method}
                        </span>
                        <span className="font-mono text-xs truncate">{ep.path}</span>
                      </div>
                      {ep.status === 'healthy' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ))
        ) : (
          <div className="space-y-1.5">
            {caches
              .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
              .map((c) => {
                const active = c.name === selectedCacheName;
                const hasWarn = c.unprotectedWriters.length > 0;
                return (
                  <motion.button
                    key={c.name}
                    whileHover={{ x: 2 }}
                    onClick={() => onSelectCache(c)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border text-sm transition flex items-center justify-between ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 opacity-70" />
                      <div>
                        <div className="font-mono text-xs font-semibold">{c.name}</div>
                        <div className={`text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                          TTL: {c.ttl || 'default'}
                        </div>
                      </div>
                    </div>
                    {hasWarn ? (
                      <AlertTriangle className="w-4 h-4 text-rose-500" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    )}
                  </motion.button>
                );
              })}
          </div>
        )}
      </div>
    </aside>
  );
};
