import React, { useEffect, useState } from 'react';
import { Github } from 'lucide-react';
import { EndpointSidebar } from './components/EndpointSidebar';
import { FlowCanvas } from './components/FlowCanvas';
import { BlastRadiusView } from './components/BlastRadiusView';
import { PlaygroundView } from './components/PlaygroundView';
import { DocsView } from './components/DocsView';
import { HomeView } from './components/HomeView';
import { InspectorDrawer } from './components/InspectorDrawer';
import { sampleGraph } from './data/sampleGraph';
import { CacheBucket, CacheGraph, EndpointNode, FlowHop } from './types';

const navItems: { id: 'home' | 'playground' | 'api' | 'cache' | 'docs'; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'playground', label: 'Play' },
  { id: 'api', label: 'API Flow' },
  { id: 'cache', label: 'Caches' },
  { id: 'docs', label: 'Docs' },
];

export function App() {
  const [graph, setGraph] = useState<CacheGraph | null>(null);
  const [mode, setMode] = useState<'home' | 'playground' | 'api' | 'cache' | 'docs'>('home');
  const [selectedEndpoint, setSelectedEndpoint] = useState<EndpointNode | null>(null);
  const [selectedCache, setSelectedCache] = useState<CacheBucket | null>(null);
  const [selectedHop, setSelectedHop] = useState<FlowHop | null>(null);

  useEffect(() => {
    fetch('/api/graph')
      .then((r) => r.json())
      .then((data: CacheGraph) => {
        setGraph(data);
        if (data.endpoints.length > 0) setSelectedEndpoint(data.endpoints[0]);
        if (data.caches.length > 0) setSelectedCache(data.caches[0]);
      })
      .catch(() => {
        setGraph(sampleGraph);
        if (sampleGraph.endpoints.length > 0) setSelectedEndpoint(sampleGraph.endpoints[0]);
        if (sampleGraph.caches.length > 0) setSelectedCache(sampleGraph.caches[0]);
      });
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col bg-white text-slate-900">
      <header className="h-14 border-b border-slate-200 bg-white px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <img src="./go-cache-lint-icon.svg" alt="go-cache-lint" className="w-6 h-6" />
          <span className="font-sans font-bold text-base tracking-tight text-slate-900">
            <span className="text-sky-500">go</span>-cache-lint
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
            v0.1
          </span>
        </div>

        <nav className="flex items-center gap-6">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setMode(item.id)}
              className={`text-xs transition ${
                mode === item.id
                  ? 'font-semibold text-sky-600'
                  : 'font-medium text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
          {graph && (
            <span className="text-[11px] font-mono text-slate-400 border-l border-slate-200 pl-4">
              {graph.diagnostics.length} hazards
            </span>
          )}
          <a
            href="https://github.com/prasunparijat/go-cache-lint"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub Repository"
            className="text-slate-500 hover:text-slate-900 transition"
          >
            <Github className="w-4 h-4" />
          </a>
        </nav>
      </header>

      <div className="flex-1 flex overflow-hidden bg-slate-50/40">
        <EndpointSidebar
          endpoints={graph?.endpoints || []}
          caches={graph?.caches || []}
          mode={mode}
          selectedEndpointId={selectedEndpoint?.id || null}
          selectedCacheName={selectedCache?.name || null}
          onSelectEndpoint={(ep) => {
            setSelectedEndpoint(ep);
            setSelectedHop(null);
          }}
          onSelectCache={(c) => {
            setSelectedCache(c);
            setSelectedHop(null);
          }}
        />

        <main className="flex-1 h-full relative">
          {mode === 'home' && <HomeView onNavigate={(m) => setMode(m)} />}
          {mode === 'playground' && (
            <PlaygroundView
              endpoints={graph?.endpoints || []}
              onLoadGraph={(g) => {
                setGraph(g);
                if (g.endpoints?.length) setSelectedEndpoint(g.endpoints[0]);
                if (g.caches?.length) setSelectedCache(g.caches[0]);
              }}
            />
          )}
          {mode === 'api' && (
            <FlowCanvas endpoint={selectedEndpoint} onSelectHop={setSelectedHop} />
          )}
          {mode === 'cache' && <BlastRadiusView cache={selectedCache} />}
          {mode === 'docs' && <DocsView />}
        </main>

        <InspectorDrawer
          hop={selectedHop}
          diagnostics={graph?.diagnostics || []}
          onClose={() => setSelectedHop(null)}
        />
      </div>
    </div>
  );
}

export default App;
