import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, FileCode2, AlertTriangle } from 'lucide-react';
import { Diagnostic, FlowHop } from '../types';

interface Props {
  hop: FlowHop | null;
  diagnostics: Diagnostic[];
  onClose: () => void;
}

export const InspectorDrawer: React.FC<Props> = ({ hop, diagnostics, onClose }) => {
  const related = diagnostics.filter(
    (d) => hop && (d.line === hop.line || d.cacheName === hop.cacheName)
  );

  return (
    <AnimatePresence>
      {hop && (
        <motion.aside
          initial={{ x: 320, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 320, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="w-96 border-l border-slate-200 bg-white h-full flex flex-col"
        >
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-slate-600" />
              <span className="font-mono text-sm font-semibold text-slate-900">
                {hop.funcName}
              </span>
            </div>
            <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 text-slate-500">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-4 overflow-y-auto flex-1 text-sm">
            <div>
              <div className="text-xs font-semibold uppercase text-slate-400 mb-1">Location</div>
              <div className="font-mono text-xs text-slate-700 break-all">
                {hop.file}:{hop.line}
              </div>
            </div>

            {hop.cacheOp && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-xs font-semibold text-slate-500">Cache Operation</div>
                <div className="font-mono text-xs text-slate-900">
                  {hop.cacheOp} · {hop.cacheName || 'n/a'}
                </div>
                {hop.keyExpr && (
                  <div className="font-mono text-xs text-slate-600">key: {hop.keyExpr}</div>
                )}
              </div>
            )}

            {hop.snippet && (
              <div>
                <div className="text-xs font-semibold uppercase text-slate-400 mb-1">
                  Source Snippet
                </div>
                <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 text-xs overflow-x-auto">
                  <code>{hop.snippet}</code>
                </pre>
              </div>
            )}

            {related.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase text-rose-500 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Diagnostics
                </div>
                {related.map((d, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs space-y-1"
                  >
                    <div className="font-mono font-bold text-rose-700">{d.ruleId}</div>
                    <div className="text-rose-900">{d.message}</div>
                    {d.suggestion && (
                      <pre className="mt-1 p-2 rounded bg-white border border-rose-200 font-mono text-[11px] text-slate-800">
                        {d.suggestion}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
