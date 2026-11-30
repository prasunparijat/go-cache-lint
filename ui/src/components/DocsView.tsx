import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

type DocSection = 'quickstart' | 'annotations' | 'rules' | 'metrics' | 'connectors';

const navGroups: { group: string; items: { id: DocSection; label: string }[] }[] = [
  {
    group: 'Getting Started',
    items: [
      { id: 'quickstart', label: 'Installation & CLI' },
      { id: 'annotations', label: 'Annotations' },
    ],
  },
  {
    group: 'Core Concepts',
    items: [
      { id: 'rules', label: 'Lint Rules (GCL001–005)' },
      { id: 'metrics', label: 'TAT & Prometheus' },
      { id: 'connectors', label: 'Connectors & Codegen' },
    ],
  },
];

const TerminalBlock: React.FC<{ title?: string; code: string }> = ({ title = 'Terminal', code }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-sm">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/80 text-[11px] font-mono text-slate-400">
        <span>{title}</span>
        <button onClick={copy} className="hover:text-white transition flex items-center gap-1">
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono text-slate-100 overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const DocsView: React.FC = () => {
  const [active, setActive] = useState<DocSection>('quickstart');

  return (
    <div className="h-full flex bg-white overflow-hidden">
      <nav className="w-60 border-r border-slate-200 p-6 space-y-6 overflow-y-auto">
        {navGroups.map((g) => (
          <div key={g.group}>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              {g.group}
            </div>
            <div className="space-y-1 border-l border-slate-200">
              {g.items.map((item) => {
                const isActive = active === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActive(item.id)}
                    className={`w-full text-left pl-3.5 py-1 text-xs transition -ml-px border-l-2 ${
                      isActive
                        ? 'border-slate-900 font-semibold text-slate-900'
                        : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <article className="flex-1 overflow-y-auto px-10 py-8 max-w-4xl space-y-8">
        {active === 'quickstart' && (
          <>
            <header className="space-y-2 border-b border-slate-200 pb-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-600">
                Getting Started
              </div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                Get started with go-cache-lint
              </h1>
              <p className="text-sm text-slate-600">
                Catch missing cache invalidations at compile time with zero runtime reflection.
              </p>
            </header>

            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <div className="space-y-1.5">
                  <span className="inline-block font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                    01
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">Install the CLI</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Install <code className="font-mono text-slate-800">go-cache-lint</code> globally or integrate it directly into <code className="font-mono text-slate-800">go vet</code>.
                  </p>
                </div>
                <TerminalBlock code={`go install github.com/prasunparijat/go-cache-lint/cmd/go-cache-lint@latest`} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <div className="space-y-1.5">
                  <span className="inline-block font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                    02
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">Run during compilation</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Execute static analysis on every build or launch the interactive Flow Explorer.
                  </p>
                </div>
                <TerminalBlock
                  code={`go vet -vettool=$(which go-cache-lint) ./...\ngo-cache-lint serve ./examples/ecommerce-api/...`}
                />
              </div>
            </div>
          </>
        )}

        {active === 'annotations' && (
          <>
            <header className="space-y-2 border-b border-slate-200 pb-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-600">
                Getting Started
              </div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                Declarative Annotations
              </h1>
              <p className="text-sm text-slate-600">
                Doc-comment tags validated against <code className="font-mono">go/types</code>.
              </p>
            </header>
            <TerminalBlock
              title="service.go"
              code={`// @Cacheable(cache="users", key="#id", ttl="15m", unless="#result == nil")
func (s *UserService) GetUserByID(ctx context.Context, id string) (*User, error)

// @CachePut(cache="users", key="#user.ID", ttl="15m")
func (s *UserService) UpdateUser(ctx context.Context, user *User) (*User, error)

// @CacheEvict(cache="users", key="#id", beforeInvocation=false)
func (s *UserService) DeleteUser(ctx context.Context, id string) error`}
            />
          </>
        )}

        {active === 'rules' && (
          <>
            <header className="space-y-2 border-b border-slate-200 pb-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-600">
                Core Concepts
              </div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Lint Rules</h1>
            </header>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
              {[
                ['GCL001', 'Unprotected Mutation', 'Write function has no @CacheEvict or @CachePut in its call chain.'],
                ['GCL002', 'Key Type Mismatch', 'Key expression type differs across @Cacheable / @CacheEvict in the same namespace.'],
                ['GCL003', 'Premature Eviction', '@CacheEvict(beforeInvocation=true) on a fallible write without transaction handling.'],
                ['GCL004', 'Orphaned Cache', '@CacheEvict or @CachePut targets a cache with no @Cacheable reader.'],
                ['GCL005', 'Invalid Key Reference', '#param or #param.Field does not exist on the function signature.'],
              ].map(([id, title, desc]) => (
                <div key={id} className="p-4 flex items-start gap-4">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                    {id}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{title}</div>
                    <p className="text-xs text-slate-600 mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {active === 'metrics' && (
          <>
            <header className="space-y-2 border-b border-slate-200 pb-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-600">
                Core Concepts
              </div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                TAT & Prometheus / Grafana
              </h1>
              <p className="text-sm text-slate-600">
                Config-driven Turnaround Time (TAT) and hit/miss ratio metrics.
              </p>
            </header>
            <TerminalBlock
              title="cache-lint.yaml"
              code={`metrics:\n  enabled: true\n  provider: prometheus # prometheus | grafana | none\n  listen_addr: ":9090"\n  namespace: "go_cache_lint"`}
            />
          </>
        )}

        {active === 'connectors' && (
          <>
            <header className="space-y-2 border-b border-slate-200 pb-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-600">
                Core Concepts
              </div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                Connectors & Codegen
              </h1>
              <p className="text-sm text-slate-600">
                Generate zero-reflection key builders for Redis, Memcached, or In-Memory adapters.
              </p>
            </header>
            <TerminalBlock
              code={`go-cache-lint generate --pkg cachegen -o cache_gen.go ./examples/ecommerce-api/...`}
            />
          </>
        )}
      </article>
    </div>
  );
};
