import React, { useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  Node,
  Edge,
  MarkerType,
  Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import { EndpointNode, FlowHop } from '../types';

interface Props {
  endpoint: EndpointNode | null;
  onSelectHop: (hop: FlowHop) => void;
}

const opColors: Record<string, { border: string; bg: string; edge: string }> = {
  SET: { border: '#10b981', bg: '#ecfdf5', edge: '#10b981' },
  PUT: { border: '#0ea5e9', bg: '#f0f9ff', edge: '#0ea5e9' },
  EVICT: { border: '#f59e0b', bg: '#fffbeb', edge: '#f59e0b' },
  UNPROTECTED_WRITE: { border: '#e11d48', bg: '#fff1f2', edge: '#e11d48' },
  '': { border: '#cbd5e1', bg: '#ffffff', edge: '#94a3b8' },
};

export const FlowCanvas: React.FC<Props> = ({ endpoint, onSelectHop }) => {
  const { nodes, edges } = useMemo(() => {
    if (!endpoint) return { nodes: [], edges: [] };

    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: 'LR', nodesep: 60, ranksep: 100 });

    const rawNodes: Node[] = [
      {
        id: 'route',
        position: { x: 0, y: 0 },
        data: {
          label: (
            <div className="text-left">
              <div className="text-[10px] font-mono uppercase text-slate-400">HTTP Route</div>
              <div className="font-mono text-xs font-semibold text-slate-900">
                {endpoint.method} {endpoint.path}
              </div>
            </div>
          ),
        },
        style: {
          border: '1px solid #0f172a',
          borderRadius: 10,
          padding: 10,
          background: '#f8fafc',
          width: 210,
        },
      },
    ];

    const rawEdges: Edge[] = [];
    g.setNode('route', { width: 210, height: 64 });

    endpoint.hops.forEach((hop, idx) => {
      const id = `hop-${hop.stepIndex}`;
      const styleCfg = opColors[hop.cacheOp] || opColors[''];

      rawNodes.push({
        id,
        position: { x: 0, y: 0 },
        data: {
          hop,
          label: (
            <div className="text-left">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] uppercase font-semibold text-slate-500">
                  Hop {hop.stepIndex} · {hop.role}
                </span>
                {hop.cacheOp && (
                  <span
                    className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded"
                    style={{ color: styleCfg.border, backgroundColor: '#ffffff' }}
                  >
                    {hop.cacheOp}
                  </span>
                )}
              </div>
              <div className="font-mono text-xs font-semibold text-slate-900">{hop.funcName}</div>
              {hop.cacheName && (
                <div className="text-[11px] font-mono text-slate-600 mt-1">
                  cache: {hop.cacheName} {hop.keyExpr ? `(${hop.keyExpr})` : ''}
                </div>
              )}
            </div>
          ),
        },
        style: {
          border: `2px solid ${styleCfg.border}`,
          background: styleCfg.bg,
          borderRadius: 10,
          padding: 10,
          width: 240,
          cursor: 'pointer',
        },
      });
      g.setNode(id, { width: 240, height: 84 });

      const source = idx === 0 ? 'route' : `hop-${endpoint.hops[idx - 1].stepIndex}`;
      rawEdges.push({
        id: `e-${source}-${id}`,
        source,
        target: id,
        animated: hop.cacheOp !== '',
        style: {
          stroke: styleCfg.edge,
          strokeWidth: 2,
          strokeDasharray: hop.cacheOp === 'UNPROTECTED_WRITE' ? '5 5' : undefined,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: styleCfg.edge },
      });
      g.setEdge(source, id);
    });

    dagre.layout(g);
    const laidOut = rawNodes.map((n) => {
      const pos = g.node(n.id);
      return {
        ...n,
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        position: { x: pos.x - 110, y: pos.y - 40 },
      };
    });

    return { nodes: laidOut, edges: rawEdges };
  }, [endpoint]);

  if (!endpoint) {
    return (
      <div className="h-full flex items-center justify-center text-slate-400 text-sm">
        Select an API endpoint from the sidebar to inspect its cache flow.
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        onNodeClick={(_, node) => {
          const hop = (node.data as { hop?: FlowHop })?.hop;
          if (hop) onSelectHop(hop);
        }}
      >
        <Background color="#e2e8f0" gap={18} />
        <Controls />
      </ReactFlow>
    </div>
  );
};
