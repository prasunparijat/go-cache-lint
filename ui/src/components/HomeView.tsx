import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, Zap, Activity, Terminal, Copy, Check } from 'lucide-react';

interface Props {
  onNavigate: (mode: 'playground' | 'api' | 'docs') => void;
}

export const HomeView: React.FC<Props> = ({ onNavigate }) => {
  const [copied, setCopied] = useState(false);
  const installCmd = 'go install github.com/prasunparijat/go-cache-lint/cmd/go-cache-lint@latest';

  const copyInstall = () => {
    navigator.clipboard.writeText(installCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="h-full overflow-y-auto bg-white">
      <div className="max-w-4xl mx-auto px-8 py-16 space-y-16">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-sky-50/70 via-white/80 to-slate-50/70 backdrop-blur-md p-8 sm:p-10 space-y-6">
          <img
            src="./go-cache-lint-icon.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute -right-8 -bottom-8 w-64 h-64 opacity-[0.07]"
          />
          <div className="relative inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-700 text-xs font-medium">
            Compile-time cache safety for Go
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-[1.15]">
            Never ship a silent stale-cache bug in Go again.
          </h1>
          <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
            In Go, imperative <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">redis.Get / Set / Del</code> calls scatter across handlers and services. When a new write path is added without invalidating affected caches, stale data silently leaks to users.{' '}
            <strong className="text-slate-900">go-cache-lint</strong> brings declarative annotations, compile-time call-graph analysis, and zero-reflection codegen to Go.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => onNavigate('playground')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
            >
              Try Interactive Playground
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('docs')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
            >
              Read Documentation
            </button>
          </div>

          <div className="pt-2">
            <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs">
              <Terminal className="w-3.5 h-3.5 text-slate-400" />
              <span>{installCmd}</span>
              <button
                onClick={copyInstall}
                className="ml-2 inline-flex items-center gap-1 text-slate-400 hover:text-white transition"
                aria-label="Copy install command"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-sky-400" />
                    <span className="text-[11px] text-sky-400">Copied</span>
                  </>
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Why & What It Solves */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-slate-200 pt-12">
          <div className="space-y-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-semibold text-slate-900">Compile-Time Verification</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Traces HTTP routes to DB writes via <code className="font-mono">go/analysis</code> and flags missing <code className="font-mono">@CacheEvict</code>, key type mismatches, and premature evictions.
            </p>
          </div>
          <div className="space-y-2">
            <Zap className="w-5 h-5 text-sky-600" />
            <h3 className="text-sm font-semibold text-slate-900">Zero-Reflection Codegen</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Generates strongly-typed cache key builders for Redis, Memcached, and In-Memory connectors with zero runtime reflection overhead.
            </p>
          </div>
          <div className="space-y-2">
            <Activity className="w-5 h-5 text-amber-600" />
            <h3 className="text-sm font-semibold text-slate-900">TAT & Hit/Miss Metrics</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Config-driven Prometheus & Grafana instrumentation logs Turnaround Time (TAT) and cache hit/miss ratios out of the box.
            </p>
          </div>
        </section>

        {/* Standard Footer */}
        <footer className="border-t border-slate-200 pt-8 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">go-cache-lint</span>
            <span>·</span>
            <span>MIT License</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button onClick={() => onNavigate('docs')} className="hover:text-slate-900 transition">
              Docs
            </button>
            <button onClick={() => onNavigate('playground')} className="hover:text-slate-900 transition">
              Playground
            </button>
            <a
              href="https://github.com/prasunparijat/go-cache-lint"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 transition"
            >
              GitHub
            </a>
            <a
              href="https://github.com/prasunparijat/go-cache-lint/issues"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 transition"
            >
              Issues
            </a>
            <a
              href="https://github.com/prasunparijat/go-cache-lint/releases"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 transition"
            >
              Releases
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
};
