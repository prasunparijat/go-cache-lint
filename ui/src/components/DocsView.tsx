import React, { useState } from 'react';
import { BookOpen, Terminal, ShieldAlert, Activity, Layers } from 'lucide-react';

type DocSection = 'quickstart' | 'annotations' | 'rules' | 'metrics' | 'connectors';

const sections: { id: DocSection; title: string; icon: React.ReactNode }[] = [
  { id: 'quickstart', title: 'Quick Start & CLI', icon: <Terminal className="w-4 h-4" /> },
  { id: 'annotations', title: 'Annotation Reference', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'rules', title: 'Lint Rules (GCL001–005)', icon: <ShieldAlert className="w-4 h-4" /> },
  { id: 'metrics', title: 'TAT & Prometheus/Grafana', icon: <Activity className="w-4 h-4" /> },
  { id: 'connectors', title: 'Connectors & Codegen', icon: <Layers className="w-4 h-4" /> },
];

export const DocsView: React.FC = () => {
  const [active, setActive] = useState<DocSection>('quickstart');

  return (
    <div className="h-full flex bg-white overflow-hidden">
      <nav className="w-60 border-r border-slate-200 p-4 space-y-1 bg-slate-50/60">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2.5 mb-2">
          Documentation
        </div>
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => setActive(s.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
              active === s.id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {s.icon}
            {s.title}
          </button>
        ))}
      </nav>

      <article className="flex-1 overflow-y-auto p-8 max-w-3xl space-y-6 text-slate-700 text-sm leading-relaxed">
        {active === 'quickstart' && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Quick Start</h1>
              <p className="text-slate-500 mt-1">
                Install <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">go-cache-lint</code> and run compile-time cache analysis.
              </p>
            </div>
            <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs overflow-x-auto">
              <code>{`# Install CLI
go install github.com/prasunparijat/go-cache-lint/cmd/go-cache-lint@latest

# Run as part of go vet / compilation
go vet -vettool=$(which go-cache-lint) ./...

# Launch interactive Playground & Flow Explorer
go-cache-lint serve ./examples/ecommerce-api/...`}</code>
            </pre>
          </>
        )}

        {active === 'annotations' && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Annotation Reference</h1>
              <p className="text-slate-500 mt-1">
                Zero-reflection doc-comment annotations validated against <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">go/types</code>.
              </p>
            </div>
            <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs overflow-x-auto">
              <code>{`// @Cacheable(cache="users", key="#id", ttl="15m", unless="#result == nil")
func (s *UserService) GetUserByID(ctx context.Context, id string) (*User, error)

// @CachePut(cache="users", key="#user.ID", ttl="15m")
func (s *UserService) UpdateUser(ctx context.Context, user *User) (*User, error)

// @CacheEvict(cache="users", key="#id", beforeInvocation=false)
func (s *UserService) DeleteUser(ctx context.Context, id string) error

// @Caching(
//   evict = { @CacheEvict(cache="users", key="#order.UserID") },
//   put   = { @CachePut(cache="orders", key="#order.ID") }
// )
func (s *OrderService) PlaceOrder(ctx context.Context, order *Order) error`}</code>
            </pre>
          </>
        )}

        {active === 'rules' && (
          <>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Lint Rules</h1>
            <div className="space-y-3">
              {[
                ['GCL001', 'Unprotected Mutation', 'Write function has no @CacheEvict or @CachePut in its call chain.'],
                ['GCL002', 'Key Type Mismatch', 'Key expression type differs across @Cacheable / @CacheEvict in the same namespace.'],
                ['GCL003', 'Premature Eviction', '@CacheEvict(beforeInvocation=true) on a fallible write without transaction handling.'],
                ['GCL004', 'Orphaned Cache', '@CacheEvict or @CachePut targets a cache with no @Cacheable reader.'],
                ['GCL005', 'Invalid Key Reference', '#param or #param.Field does not exist on the function signature.'],
              ].map(([id, title, desc]) => (
                <div key={id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                      {id}
                    </span>
                    <span className="font-semibold text-slate-900">{title}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5">{desc}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {active === 'metrics' && (
          <>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">TAT & Prometheus / Grafana</h1>
            <p className="text-slate-500">
              Enable config-based Turnaround Time (TAT) and hit/miss ratio logging via <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">cache-lint.yaml</code>:
            </p>
            <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs overflow-x-auto">
              <code>{`metrics:
  enabled: true
  provider: prometheus # prometheus | grafana | none
  listen_addr: ":9090"
  namespace: "go_cache_lint"`}</code>
            </pre>
            <p className="text-xs text-slate-500">
              Import <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">docs/grafana-dashboard.json</code> into Grafana to visualize Hit Ratio, Avg TAT (ms), and Hits/Misses rate.
            </p>
          </>
        )}

        {active === 'connectors' && (
          <>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Connectors & Codegen</h1>
            <p className="text-slate-500">
              Generate zero-reflection cache key builders for Redis, Memcached, or In-Memory connectors:
            </p>
            <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs overflow-x-auto">
              <code>{`go-cache-lint generate --pkg cachegen -o cache_gen.go ./examples/ecommerce-api/...`}</code>
            </pre>
          </>
        )}
      </article>
    </div>
  );
};
