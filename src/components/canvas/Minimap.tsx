import React, { useMemo, useRef, useState } from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { getCardCanvasRect } from '../../utils/geometry';
import { SFMap, SFMinimize } from '../icons/AppleIcons';

interface MinimapProps {
  canvasWidth: number;
  canvasHeight: number;
}

export const Minimap: React.FC<MinimapProps> = ({ canvasWidth, canvasHeight }) => {
  const { workspace, boardCards, viewport, setViewport } = useWorkspace();
  const [collapsed, setCollapsed] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const bounds = useMemo(() => {
    let minX = -200;
    let minY = -150;
    let maxX = 1400;
    let maxY = 900;

    for (const card of boardCards) {
      if (card.parentColumnId) continue;
      const r = getCardCanvasRect(card, workspace.cards);
      minX = Math.min(minX, r.x - 100);
      minY = Math.min(minY, r.y - 100);
      maxX = Math.max(maxX, r.x + r.width + 100);
      maxY = Math.max(maxY, r.y + r.height + 100);
    }

    const vx = -viewport.panX / viewport.zoom;
    const vy = -viewport.panY / viewport.zoom;
    const vw = canvasWidth / viewport.zoom;
    const vh = canvasHeight / viewport.zoom;

    minX = Math.min(minX, vx - 60);
    minY = Math.min(minY, vy - 60);
    maxX = Math.max(maxX, vx + vw + 60);
    maxY = Math.max(maxY, vy + vh + 60);

    return {
      minX,
      minY,
      width: Math.max(400, maxX - minX),
      height: Math.max(300, maxY - minY),
      vx,
      vy,
      vw,
      vh,
    };
  }, [boardCards, workspace.cards, viewport, canvasWidth, canvasHeight]);

  const jumpToClientPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const rx = (clientX - rect.left) / rect.width;
    const ry = (clientY - rect.top) / rect.height;
    const worldX = bounds.minX + rx * bounds.width;
    const worldY = bounds.minY + ry * bounds.height;
    setViewport((prev) => ({
      ...prev,
      panX: canvasWidth / 2 - worldX * prev.zoom,
      panY: canvasHeight / 2 - worldY * prev.zoom,
    }));
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        title="Expand minimap"
        className="fixed bottom-4 right-4 z-30 p-2.5 rounded-2xl bg-white/80 dark:bg-[#1C1C1E]/85 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_8px_24px_rgba(0,0,0,0.08)] text-[#3A3A3C] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-white transition-colors"
      >
        <SFMap className="w-4 h-4" />
      </button>
    );
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed bottom-4 right-4 z-30 w-48 rounded-2xl bg-white/80 dark:bg-[#1C1C1E]/85 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_12px_36px_rgba(0,0,0,0.1)] overflow-hidden"
    >
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-black/[0.06] dark:border-white/[0.08]">
        <span className="font-sf-compact text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
          Minimap
        </span>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Collapse minimap"
          className="p-0.5 rounded-md hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#6E6E73] dark:text-[#98989D]"
        >
          <SFMinimize className="w-3 h-3" />
        </button>
      </div>

      <svg
        ref={svgRef}
        viewBox={`${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`}
        onPointerDown={(e) => {
          e.stopPropagation();
          jumpToClientPoint(e.clientX, e.clientY);
          const onMove = (ev: PointerEvent) => jumpToClientPoint(ev.clientX, ev.clientY);
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        }}
        className="w-full h-28 cursor-crosshair block bg-[#F5F5F7] dark:bg-[#000000]"
      >
        {boardCards
          .filter((c) => !c.parentColumnId)
          .map((card) => {
            const r = getCardCanvasRect(card, workspace.cards);
            const fill =
              card.type === 'section'
                ? 'rgba(142, 142, 147, 0.14)'
                : card.type === 'column'
                ? 'rgba(0, 122, 255, 0.2)'
                : 'rgba(142, 142, 147, 0.36)';
            return (
              <rect
                key={card.id}
                x={r.x}
                y={r.y}
                width={r.width}
                height={r.height}
                rx={8}
                fill={fill}
              />
            );
          })}

        {/* Active Viewport Indicator */}
        <rect
          x={bounds.vx}
          y={bounds.vy}
          width={bounds.vw}
          height={bounds.vh}
          fill="rgba(0, 122, 255, 0.08)"
          stroke="#007AFF"
          strokeWidth={Math.max(4, bounds.width * 0.008)}
        />
      </svg>
    </div>
  );
};
