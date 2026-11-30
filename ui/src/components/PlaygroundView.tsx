import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, RotateCcw, Database, Server, AlertTriangle, Download, Upload, Copy, Check } from 'lucide-react';
import { CacheGraph, EndpointNode } from '../types';

interface Props {
  endpoints: EndpointNode[];
  onLoadGraph?: (g: CacheGraph) => void;
}

interface CacheEntry {
  key: string;
  value: string;
  stale: boolean;
}

export const PlaygroundView: React.FC<Props> = ({ endpoints, onLoadGraph }) => {
  const [bucket, setBucket] = useState<CacheEntry[]>([]);
  const [dbVersion, setDbVersion] = useState(1);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [lastTat, setLastTat] = useState<number | null>(null);
  const [lastSource, setLastSource] = useState<'cache' | 'db' | null>(null);
  const [lastAction, setLastAction] = useState<string>('Click any endpoint below — or try "1. Read" then "2. Missing Evict" to see a stale cache bug.');
  const [copiedFix, setCopiedFix] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeKey = 'users:u-1';

  const totalGets = hits + misses;
  const hitRatio = totalGets > 0 ? ((hits / totalGets) * 100).toFixed(0) : '0';
  const hasStale = bucket.some((b) => b.stale);

  const simulateHit = (ep: EndpointNode) => {
    const isRead = ep.method === 'GET' || ep.path.includes('{id}');
    const hasEvict = ep.hops.some((h) => h.cacheOp === 'EVICT');
    const hasPut = ep.hops.some((h) => h.cacheOp === 'PUT');
    const isUnprotected = ep.hops.some((h) => h.cacheOp === 'UNPROTECTED_WRITE');

    if (isRead) {
      const found = bucket.find((b) => b.key === activeKey);
      if (found) {
        setHits((h) => h + 1);
        setLastTat(1.2);
        setLastSource('cache');
        setLastAction(`Cache HIT → Returned ${found.value} from cache in 1.2 ms (DB skipped)`);
      } else {
        setMisses((m) => m + 1);
        setBucket([{ key: activeKey, value: `User{v${dbVersion}}`, stale: false }]);
        setLastTat(42.5);
        setLastSource('db');
        setLastAction(`Cache MISS → Queried DB (v${dbVersion}) & stored in cache (42.5 ms)`);
      }
      return;
    }

    const nextVer = dbVersion + 1;
    setDbVersion(nextVer);
    setLastSource('db');

    if (hasPut) {
      setBucket([{ key: activeKey, value: `User{v${nextVer}}`, stale: false }]);
      setLastTat(38.0);
      setLastAction(`@CachePut → Updated DB to v${nextVer} & refreshed cache`);
    } else if (hasEvict) {
      setBucket([]);
      setLastTat(29.4);
      setLastAction(`@CacheEvict → Updated DB to v${nextVer} & evicted cache`);
    } else if (isUnprotected) {
      setBucket((prev) => prev.map((b) => (b.key === activeKey ? { ...b, stale: true } : b)));
      setLastTat(35.1);
      setLastAction(`⚠️ Unprotected Write → DB updated to v${nextVer}, but cache was NOT evicted!`);
    }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onLoadGraph) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as CacheGraph;
        onLoadGraph(parsed);
        setLastAction(`Loaded ${file.name} (${parsed.endpoints?.length || 0} endpoints)`);
      } catch {
        setLastAction('Invalid cache-graph.json file');
      }
    };
    reader.readAsText(file);
  };

  const reset = () => {
    setBucket([]);
    setDbVersion(1);
    setHits(0);
    setMisses(0);
    setLastTat(null);
    setLastSource(null);
    setLastAction('Reset complete. Click any endpoint below to simulate a request.');
  };

  return (
    <div className="h-full overflow-y-auto bg-white px-10 py-8">
      <div className="max-w-4xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-600">
              Playground
            </div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Interactive Cache Simulator
            </h1>
            <p className="text-sm text-slate-600">
              Simulate API hits to see cache fills, evictions, TAT, and stale-write hazards.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://github.com/prasunparijat/go-cache-lint/archive/refs/heads/main.zip"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              Download Repo
            </a>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 hover:bg-slate-800 text-white"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload cache-graph.json
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleUpload}
              className="hidden"
            />
          </div>
        </header>

        {/* Compact Stats & Reset Bar */}
      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-white border border-slate-200">
        <div className="flex items-center gap-6 text-xs font-mono">
          <span>
            Hit Ratio: <strong className="text-slate-900">{hitRatio}%</strong>{' '}
            <span className="text-slate-400">({hits}H/{misses}M)</span>
          </span>
          <span>
            Last TAT: <strong className="text-slate-900">{lastTat ? `${lastTat} ms` : '—'}</strong>
          </span>
          <span className="text-slate-500">Key: {activeKey}</span>
        </div>
        <button
          onClick={reset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 hover:bg-slate-50 text-slate-600"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Actionable Endpoint Triggers */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {endpoints.map((ep) => {
            const op = ep.hops.find((h) => h.cacheOp)?.cacheOp || 'READ';
            const badge =
              op === 'SET'
                ? 'READ · @Cacheable'
                : op === 'PUT'
                ? 'WRITE · @CachePut'
                : op === 'EVICT'
                ? 'DELETE · @CacheEvict'
                : op === 'UNPROTECTED_WRITE'
                ? 'WRITE · Missing Evict!'
                : 'READ';
            return (
              <button
                key={ep.id}
                onClick={() => simulateHit(ep)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-mono transition ${
                  ep.status === 'warning'
                    ? 'border-amber-300 bg-amber-50/70 hover:bg-amber-100 text-amber-900'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                }`}
              >
                <Play className="w-3 h-3 opacity-60" />
                <span className="font-semibold">{ep.path}</span>
                <span className="text-[10px] opacity-70">({badge})</span>
              </button>
            );
          })}
        </div>
        <div className="text-xs font-mono text-slate-600 px-1">{lastAction}</div>
      </div>

      {/* Inline Stale Warning */}
      {hasStale && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>Stale Cache Detected:</strong> DB is at <code>v{dbVersion}</code> while cache still serves older data.
            </span>
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText('// @CacheEvict(cache="users", key="#id")');
              setCopiedFix(true);
              setTimeout(() => setCopiedFix(false), 1500);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-rose-200 text-rose-700 font-mono text-[11px] shrink-0 hover:bg-rose-100/50 transition"
          >
            <span>// @CacheEvict(cache="users", key="#id")</span>
            {copiedFix ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5 opacity-70" />
            )}
          </button>
        </div>
      )}

      {/* Side-by-Side Cache Bucket & DB Table */}
      <div className="grid grid-cols-2 gap-4">
        <div
          className={`p-4 rounded-xl bg-white border transition space-y-3 ${
            lastSource === 'cache' ? 'border-emerald-400 ring-2 ring-emerald-100' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-600" />
              Cache Bucket (users)
            </span>
            {lastSource === 'cache' && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                Served (1.2 ms)
              </span>
            )}
          </div>
          <div className="min-h-[110px] p-3 rounded-lg bg-slate-50 border border-dashed border-slate-300 flex flex-col justify-center">
            <AnimatePresence>
              {bucket.length === 0 ? (
                <div className="text-xs text-slate-400 text-center">Empty</div>
              ) : (
                bucket.map((item) => (
                  <motion.div
                    key={item.key}
                    initial={{ scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.88, opacity: 0 }}
                    className={`px-3 py-2 rounded-lg border text-xs font-mono flex items-center justify-between ${
                      item.stale
                        ? 'bg-rose-50 border-rose-300 text-rose-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    <span>
                      {item.key} → {item.value}
                    </span>
                    {item.stale && <span className="text-[10px] font-bold text-rose-600">STALE</span>}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        <div
          className={`p-4 rounded-xl bg-white border transition space-y-3 ${
            lastSource === 'db' ? 'border-sky-400 ring-2 ring-sky-100' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-2">
              <Server className="w-4 h-4 text-sky-600" />
              Database Table (users)
            </span>
            {lastSource === 'db' && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                Queried ({lastTat} ms)
              </span>
            )}
          </div>
          <div className="min-h-[110px] p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs flex flex-col justify-center space-y-1">
            <div className="text-slate-400">id | email | version</div>
            <div className="text-slate-900 font-semibold">
              u-1 | demo@example.com | v{dbVersion}
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
};
