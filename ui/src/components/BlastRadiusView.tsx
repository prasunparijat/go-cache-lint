import React, { useMemo } from 'react';
import { ReactFlow, Background, Controls, Node, Edge, MarkerType, Position } from '@xyflow/react';
import { CacheBucket } from '../types';

interface Props {
  cache: CacheBucket | null;
}

export const BlastRadiusView: React.FC<Props> = ({ cache }) => {
  const { nodes, edges } = useMemo(() => {
    if (!cache) return { nodes: [], edges: [] };

    const ns: Node[] = [
      {
        id: 'center',
        position: { x: 320, y: 180 },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        data: {
          label: (
            <div className="text-center">
              <div className="text-[10px] uppercase font-semibold text-slate-400">Cache Bucket</div>
              <div className="font-mono text-sm font-bold text-slate-900">{cache.name}</div>
              <div className="text-[11px] font-mono text-slate-500">TTL: {cache.ttl || 'default'}</div>
            </div>
          ),
        },
        style: {
          border: '2px solid #0f172a',
          borderRadius: 12,
          padding: 14,
          background: '#f8fafc',
          width: 190,
        },
      },
    ];
    const es: Edge[] = [];

    const addGroup = (items: string[], x: number, startY: number, color: string, label: string, toCenter: boolean) => {
      items.forEach((fn, idx) => {
        const id = `${label}-${fn}-${idx}`;
        ns.push({
          id,
          position: { x, y: startY + idx * 80 },
          sourcePosition: toCenter ? Position.Right : Position.Left,
          targetPosition: toCenter ? Position.Right : Position.Left,
          data: {
            label: (
              <div>
                <div className="text-[10px] font-mono font-bold" style={{ color }}>
                  {label}
                </div>
                <div className="font-mono text-xs text-slate-800">{fn}</div>
              </div>
            ),
          },
          style: {
            border: `2px solid ${color}`,
            borderRadius: 8,
            padding: 8,
            background: '#ffffff',
            width: 190,
          },
        });
        es.push({
          id: `e-${id}`,
          source: toCenter ? id : 'center',
          target: toCenter ? 'center' : id,
          animated: true,
          style: {
            stroke: color,
            strokeWidth: 2,
            strokeDasharray: label === 'UNPROTECTED' ? '5 5' : undefined,
          },
          markerEnd: { type: MarkerType.ArrowClosed, color },
        });
      });
    };

    addGroup(cache.setters, 20, 40, '#10b981', 'SET', true);
    addGroup(cache.updaters, 20, 220, '#0ea5e9', 'PUT', true);
    addGroup(cache.evictors, 620, 40, '#f59e0b', 'EVICT', false);
    addGroup(cache.unprotectedWriters, 620, 220, '#e11d48', 'UNPROTECTED', false);

    return { nodes: ns, edges: es };
  }, [cache]);

  if (!cache) {
    return (
      <div className="h-full flex items-center justify-center text-slate-400 text-sm">
        Select a cache namespace from the sidebar to inspect its blast radius.
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <ReactFlow nodes={nodes} edges={edges} fitView>
        <Background color="#e2e8f0" gap={18} />
        <Controls />
      </ReactFlow>
    </div>
  );
};
