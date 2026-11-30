import React, { useEffect, useState } from 'react';
import { EndpointSidebar } from './components/EndpointSidebar';
import { FlowCanvas } from './components/FlowCanvas';
import { BlastRadiusView } from './components/BlastRadiusView';
import { Topology3DView } from './components/Topology3DView';
import { PlaygroundView } from './components/PlaygroundView';
import { DocsView } from './components/DocsView';
import { InspectorDrawer } from './components/InspectorDrawer';
import { sampleGraph } from './data/sampleGraph';
import { CacheBucket, CacheGraph, EndpointNode, FlowHop } from './types';

export function App() {
  const [graph, setGraph] = useState<CacheGraph | null>(null);
  const [mode, setMode] = useState<'playground' | 'api' | 'cache' | '3d' | 'docs'>('playground');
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
        // Fallback to bundled sampleGraph for GitHub Pages static hosting
        setGraph(sampleGraph);
        if (sampleGraph.endpoints.length > 0) setSelectedEndpoint(sampleGraph.endpoints[0]);
        if (sampleGraph.caches.length > 0) setSelectedCache(sampleGraph.caches[0]);
      });
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="h-12 border-b border-slate-200 bg-white px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="font-mono font-bold text-sm tracking-tight text-slate-900">
            go-cache-lint
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
            Cache Flow Explorer
          </span>
        </div>
        {graph && (
          <div className="text-xs text-slate-500 font-mono">
            {graph.endpoints.length} endpoints · {graph.caches.length} caches ·{' '}
            <span className={graph.diagnostics.length > 0 ? 'text-rose-600 font-semibold' : 'text-emerald-600'}>
              {graph.diagnostics.length} diagnostics
            </span>
          </div>
        )}
      </header>

      <div className="flex-1 flex overflow-hidden">
        <EndpointSidebar
          endpoints={graph?.endpoints || []}
          caches={graph?.caches || []}
          mode={mode}
          onModeChange={setMode}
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
          {mode === 'playground' && <PlaygroundView endpoints={graph?.endpoints || []} />}
          {mode === 'api' && (
            <FlowCanvas endpoint={selectedEndpoint} onSelectHop={setSelectedHop} />
          )}
          {mode === 'cache' && <BlastRadiusView cache={selectedCache} />}
          {mode === '3d' && <Topology3DView caches={graph?.caches || []} />}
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
