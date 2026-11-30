import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, RotateCcw, Database, Server, AlertTriangle, Activity } from 'lucide-react';
import { EndpointNode } from '../types';

interface Props {
  endpoints: EndpointNode[];
}

interface CacheEntry {
  key: string;
  value: string;
  stale: boolean;
}

interface LogEvent {
  id: number;
  endpoint: string;
  result: 'HIT' | 'MISS -> SET' | 'PUT' | 'EVICT' | 'STALE WRITE';
  tatMs: number;
}

export const PlaygroundView: React.FC<Props> = ({ endpoints }) => {
  const [bucket, setBucket] = useState<CacheEntry[]>([]);
  const [dbVersion, setDbVersion] = useState(1);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [logs, setLogs] = useState<LogEvent[]>([]);
  const [activeKey, setActiveKey] = useState('users:u-1');

  const totalGets = hits + misses;
  const hitRatio = totalGets > 0 ? ((hits / totalGets) * 100).toFixed(1) : '0.0';
  const avgTat =
    logs.length > 0
      ? (logs.reduce((acc, l) => acc + l.tatMs, 0) / logs.length).toFixed(1)
      : '0.0';

  const simulateHit = (ep: EndpointNode) => {
    const isRead = ep.method === 'GET';
    const hasEvict = ep.hops.some((h) => h.cacheOp === 'EVICT');
    const hasPut = ep.hops.some((h) => h.cacheOp === 'PUT');
    const isUnprotected = ep.hops.some((h) => h.cacheOp === 'UNPROTECTED_WRITE');

    if (isRead) {
      const found = bucket.find((b) => b.key === activeKey);
      if (found) {
        setHits((h) => h + 1);
        setLogs((prev) => [
          { id: Date.now(), endpoint: `${ep.method} ${ep.path}`, result: 'HIT', tatMs: 1.2 },
          ...prev.slice(0, 7),
        ]);
      } else {
        setMisses((m) => m + 1);
        setBucket((prev) => [
          ...prev,
          { key: activeKey, value: `User{v${dbVersion}}`, stale: false },
        ]);
        setLogs((prev) => [
          { id: Date.now(), endpoint: `${ep.method} ${ep.path}`, result: 'MISS -> SET', tatMs: 42.5 },
          ...prev.slice(0, 7),
        ]);
      }
      return;
    }

    const nextVer = dbVersion + 1;
    setDbVersion(nextVer);

    if (hasPut) {
      setBucket((prev) => {
        const filtered = prev.filter((b) => b.key !== activeKey);
        return [...filtered, { key: activeKey, value: `User{v${nextVer}}`, stale: false }];
      });
      setLogs((prev) => [
        { id: Date.now(), endpoint: `${ep.method} ${ep.path}`, result: 'PUT', tatMs: 38.0 },
        ...prev.slice(0, 7),
      ]);
    } else if (hasEvict) {
      setBucket((prev) => prev.filter((b) => b.key !== activeKey));
      setLogs((prev) => [
        { id: Date.now(), endpoint: `${ep.method} ${ep.path}`, result: 'EVICT', tatMs: 29.4 },
        ...prev.slice(0, 7),
      ]);
    } else if (isUnprotected) {
      setBucket((prev) => prev.map((b) => (b.key === activeKey ? { ...b, stale: true } : b)));
      setLogs((prev) => [
        { id: Date.now(), endpoint: `${ep.method} ${ep.path}`, result: 'STALE WRITE', tatMs: 35.1 },
        ...prev.slice(0, 7),
      ]);
    }
  };

  const reset = () => {
    setBucket([]);
    setDbVersion(1);
    setHits(0);
    setMisses(0);
    setLogs([]);
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6 bg-slate-50">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Interactive Cache Playground</h2>
          <p className="text-xs text-slate-500">
            Fire simulated API hits to watch cache buckets fill, evict, and detect stale writes.
          </p>
        </div>
        <button
          onClick={reset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <div className="text-xs text-slate-500">Hit / Miss Ratio</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">{hitRatio}%</div>
          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
            {hits} hits · {misses} misses
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <div className="text-xs text-slate-500">Avg Turnaround Time (TAT)</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">{avgTat} ms</div>
          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
            Prometheus / Grafana ready
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <div className="text-xs text-slate-500">Active Cache Key</div>
          <input
            value={activeKey}
            onChange={(e) => setActiveKey(e.target.value)}
            className="mt-1.5 w-full font-mono text-xs px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50"
          />
        </div>
      </div>

      {/* Trigger Buttons */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Simulate API Request
        </div>
        <div className="flex flex-wrap gap-2">
          {endpoints.map((ep) => (
            <button
              key={ep.id}
              onClick={() => simulateHit(ep)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-mono transition"
            >
              <Play className="w-3 h-3 text-slate-600" />
              <span className="font-bold">{ep.method}</span>
              <span>{ep.path}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Bucket & DB Illustration */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Database className="w-4 h-4 text-emerald-600" />
            Cache Bucket (users)
          </div>
          <div className="min-h-[120px] p-3 rounded-lg bg-slate-50 border border-dashed border-slate-300 space-y-2">
            <AnimatePresence>
              {bucket.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">Bucket is empty</div>
              ) : (
                bucket.map((item) => (
                  <motion.div
                    key={item.key}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.85, opacity: 0 }}
                    className={`px-3 py-2 rounded-lg border text-xs font-mono flex items-center justify-between ${
                      item.stale
                        ? 'bg-rose-50 border-rose-300 text-rose-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    <span>
                      {item.key} → {item.value}
                    </span>
                    {item.stale && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                        <AlertTriangle className="w-3 h-3" /> STALE
                      </span>
                    )}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Server className="w-4 h-4 text-sky-600" />
            Database Table (users)
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs space-y-1">
            <div className="text-slate-400">id | email | version</div>
            <div className="text-slate-900 font-semibold">
              u-1 | demo@example.com | v{dbVersion}
            </div>
          </div>

          <div className="pt-2 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Activity className="w-3.5 h-3.5" /> Recent Hits & TAT
            </div>
            {logs.map((l) => (
              <div key={l.id} className="flex justify-between text-[11px] font-mono text-slate-600">
                <span>{l.endpoint}</span>
                <span>
                  {l.result} ({l.tatMs}ms)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
