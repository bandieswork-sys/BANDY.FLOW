import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace } from '../../store/workspaceStore';
import { ArrowHead, CurveStyle, LineStyle } from '../../types/workspace';
import { SFTrash } from '../icons/AppleIcons';

const ARROW_COLORS = ['#8E8E93', '#1D1D1F', '#007AFF', '#FF3B30', '#34C759', '#AF52DE'];

export const ArrowInspector: React.FC = () => {
  const {
    workspace,
    selectedConnectionId,
    updateConnection,
    deleteConnections,
    isReadOnly,
  } = useWorkspace();

  const conn = selectedConnectionId && !isReadOnly ? workspace.connections[selectedConnectionId] : null;

  return (
    <AnimatePresence>
      {conn && (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-18 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 dark:bg-[#1C1C1E]/85 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_12px_32px_rgba(0,0,0,0.1)] flex-wrap max-w-[92vw] font-sf-compact"
        >
          {/* Label Input */}
          <input
            type="text"
            dir="auto"
            value={conn.label ?? ''}
            placeholder="Label…"
            onChange={(e) => updateConnection(conn.id, { label: e.target.value })}
            className="w-28 px-2.5 py-1 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-[#F2F2F7] dark:bg-[#2C2C2E] font-sf-pro text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
          />

          {/* Curve Style */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08]">
            {(['bezier', 'straight', 'elbow'] as CurveStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => updateConnection(conn.id, { curveStyle: style })}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium capitalize transition-colors ${
                  conn.curveStyle === style
                    ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-xs'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                }`}
              >
                {style}
              </button>
            ))}
          </div>

          {/* Line Style */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08]">
            {(['solid', 'dashed', 'dotted'] as LineStyle[]).map((ls) => (
              <button
                key={ls}
                type="button"
                onClick={() => updateConnection(conn.id, { lineStyle: ls })}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium capitalize transition-colors ${
                  conn.lineStyle === ls
                    ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-xs'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                }`}
              >
                {ls}
              </button>
            ))}
          </div>

          {/* Stroke Thickness */}
          <select
            value={conn.strokeWidth}
            onChange={(e) => updateConnection(conn.id, { strokeWidth: Number(e.target.value) })}
            title="Stroke thickness"
            className="px-2 py-1 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] text-[11px] font-sf-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
          >
            <option value={1.5}>1.5px</option>
            <option value={2}>2px</option>
            <option value={3}>3px</option>
            <option value={4}>4px</option>
          </select>

          {/* Start & End Arrowheads */}
          <div className="flex items-center gap-1 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
            <select
              value={conn.startHead}
              title="Start arrowhead"
              onChange={(e) => updateConnection(conn.id, { startHead: e.target.value as ArrowHead })}
              className="px-2 py-1 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] text-[11px] text-[#1D1D1F] dark:text-[#F5F5F7]"
            >
              <option value="none">Start: None</option>
              <option value="dot">Start: Dot</option>
              <option value="arrow">Start: Arrow</option>
              <option value="diamond">Start: Diamond</option>
            </select>
            <select
              value={conn.endHead}
              title="End arrowhead"
              onChange={(e) => updateConnection(conn.id, { endHead: e.target.value as ArrowHead })}
              className="px-2 py-1 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] text-[11px] text-[#1D1D1F] dark:text-[#F5F5F7]"
            >
              <option value="none">End: None</option>
              <option value="arrow">End: Arrow</option>
              <option value="dot">End: Dot</option>
              <option value="diamond">End: Diamond</option>
            </select>
          </div>

          {/* Colors */}
          <div className="flex items-center gap-1">
            {ARROW_COLORS.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => updateConnection(conn.id, { color: col })}
                className={`w-4 h-4 rounded-full border border-black/15 transition-transform hover:scale-110 ${
                  conn.color === col ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] ring-offset-1' : ''
                }`}
                style={{ backgroundColor: col }}
              />
            ))}
          </div>

          <button
            type="button"
            title="Delete arrow"
            onClick={() => deleteConnections([conn.id])}
            className="p-1.5 rounded-full text-[#FF3B30] dark:text-[#FF453A] hover:bg-[#FF3B30]/10 transition-colors"
          >
            <SFTrash className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

