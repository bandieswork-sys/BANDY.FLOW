import React from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { CardItem, PortSide } from '../../types/workspace';
import { isColorLight, isValidHex } from '../../utils/color';
import { getColumnComputedHeight } from '../../utils/geometry';
import { CardContent } from '../cards/CardContent';
import { ColumnCard, ColumnDropTarget } from '../cards/ColumnCard';
import { TagBadgesRow } from '../common/TagAndColorControls';
import { SFLock } from '../icons/AppleIcons';

export type ResizeHandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface CanvasCardWrapperProps {
  card: CardItem;
  isSelected: boolean;
  isHighlighted: boolean;
  isArrowTarget: boolean;
  columnDropTarget: ColumnDropTarget | null;
  onStartCardDrag: (card: CardItem, e: React.PointerEvent) => void;
  onStartChildDrag: (child: CardItem, e: React.PointerEvent) => void;
  onStartResize: (card: CardItem, dir: ResizeHandleDir, e: React.PointerEvent) => void;
  onStartPortDrag: (cardId: string, port: PortSide, e: React.PointerEvent) => void;
  onCardContextMenu: (card: CardItem, e: React.MouseEvent) => void;
}

const HANDLES: { dir: ResizeHandleDir; className: string; cursor: string }[] = [
  { dir: 'nw', className: '-top-1.5 -left-1.5 w-3 h-3', cursor: 'nwse-resize' },
  { dir: 'n', className: '-top-1 left-3 right-3 h-2', cursor: 'ns-resize' },
  { dir: 'ne', className: '-top-1.5 -right-1.5 w-3 h-3', cursor: 'nesw-resize' },
  { dir: 'e', className: 'top-3 bottom-3 -right-1 w-2', cursor: 'ew-resize' },
  { dir: 'se', className: '-bottom-1.5 -right-1.5 w-3 h-3', cursor: 'nwse-resize' },
  { dir: 's', className: '-bottom-1 left-3 right-3 h-2', cursor: 'ns-resize' },
  { dir: 'sw', className: '-bottom-1.5 -left-1.5 w-3 h-3', cursor: 'nesw-resize' },
  { dir: 'w', className: 'top-3 bottom-3 -left-1 w-2', cursor: 'ew-resize' },
];

export const CanvasCardWrapper: React.FC<CanvasCardWrapperProps> = ({
  card,
  isSelected,
  isHighlighted,
  isArrowTarget,
  columnDropTarget,
  onStartCardDrag,
  onStartChildDrag,
  onStartResize,
  onStartPortDrag,
  onCardContextMenu,
}) => {
  const { workspace, toolMode, isReadOnly } = useWorkspace();

  const computedHeight =
    card.type === 'column' ? getColumnComputedHeight(card, workspace.cards) : card.height;

  const isSection = card.type === 'section';
  const isColumn = card.type === 'column';

  const customSurface =
    !isSection && !isColumn && card.cardColor && isValidHex(card.cardColor)
      ? card.cardColor
      : undefined;

  const contrastClass = customSurface
    ? isColorLight(customSurface)
      ? 'card-contrast-light'
      : 'card-contrast-dark'
    : '';

  const surfaceClasses = isSection
    ? ''
    : isColumn
    ? 'shadow-[0_2px_12px_rgba(0,0,0,0.03),0_10px_28px_rgba(0,0,0,0.04)]'
    : `${customSurface ? '' : 'bg-white dark:bg-[#1C1C1E]'} ring-1 ring-black/[0.06] dark:ring-white/[0.09] shadow-[0_2px_10px_rgba(0,0,0,0.03),0_10px_28px_rgba(0,0,0,0.045)] hover:shadow-[0_6px_18px_rgba(0,0,0,0.055),0_18px_40px_rgba(0,0,0,0.075)]`;

  const selectionRing = isArrowTarget
    ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]'
    : isHighlighted
    ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] shadow-[0_0_32px_rgba(0,122,255,0.2)]'
    : isSelected
    ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]'
    : '';

  const hasTags = Boolean(card.tagIds && card.tagIds.length > 0);
  const accentHex =
    !isSection && !isColumn && card.accentColor && isValidHex(card.accentColor)
      ? card.accentColor
      : undefined;

  return (
    <div
      data-card-id={card.id}
      onPointerDown={(e) => {
        if (toolMode === 'hand') return;
        if (e.button !== 0) return;
        e.stopPropagation();
        if (toolMode === 'arrow' && !isReadOnly) {
          const rect = e.currentTarget.getBoundingClientRect();
          const rx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
          const ry = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
          const startPort: PortSide =
            Math.abs(rx) >= Math.abs(ry) ? (rx >= 0 ? 'right' : 'left') : ry >= 0 ? 'bottom' : 'top';
          onStartPortDrag(card.id, startPort, e);
          return;
        }
        onStartCardDrag(card, e);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onCardContextMenu(card, e);
      }}
      style={{
        left: card.x,
        top: card.y,
        width: card.width,
        height: computedHeight,
        zIndex: card.zIndex,
        ...(customSurface ? { backgroundColor: customSurface } : {}),
      }}
      className={`group absolute rounded-[20px] transition-[box-shadow,ring-color] duration-150 select-none font-sf-pro ${surfaceClasses} ${contrastClass} ${selectionRing} ${
        card.locked ? 'cursor-default' : toolMode === 'arrow' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Optional Accent Top Bar */}
      {accentHex && (
        <div
          className="absolute top-0 left-0 right-0 h-1 rounded-t-[20px] pointer-events-none z-20"
          style={{ backgroundColor: accentHex }}
        />
      )}

      {isColumn ? (
        <ColumnCard
          card={card}
          isSelected={isSelected}
          dropTarget={columnDropTarget}
          onStartChildDrag={onStartChildDrag}
          onStartPortDrag={onStartPortDrag}
          onCardContextMenu={onCardContextMenu}
        />
      ) : (
        <CardContent card={card} isSelected={isSelected} />
      )}

      {/* Saved Tag Badges Overlay on Card */}
      {hasTags && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute -bottom-2.5 left-3 right-3 flex items-center justify-start pointer-events-none z-20"
        >
          <div className="px-1.5 py-0.5 rounded-lg bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-md border border-black/[0.06] dark:border-white/[0.1] shadow-xs pointer-events-auto">
            <TagBadgesRow tagIds={card.tagIds} compact />
          </div>
        </div>
      )}

      {/* Lock Badge */}
      {card.locked && (
        <div
          title="Locked position"
          className="absolute top-2.5 left-2.5 z-20 p-1 rounded-full bg-black/55 text-white backdrop-blur-md pointer-events-none"
        >
          <SFLock className="w-2.5 h-2.5" />
        </div>
      )}

      {/* 4 Connection Ports on Hover or Arrow Tool */}
      {!isReadOnly && (
        <>
          {(
            [
              { port: 'top' as PortSide, pos: '-top-1.5 left-1/2 -translate-x-1/2' },
              { port: 'right' as PortSide, pos: 'top-1/2 -right-1.5 -translate-y-1/2' },
              { port: 'bottom' as PortSide, pos: '-bottom-1.5 left-1/2 -translate-x-1/2' },
              { port: 'left' as PortSide, pos: 'top-1/2 -left-1.5 -translate-y-1/2' },
            ] as const
          ).map(({ port, pos }) => (
            <button
              key={port}
              type="button"
              title="Drag to connect arrow"
              onPointerDown={(e) => {
                e.stopPropagation();
                onStartPortDrag(card.id, port, e);
              }}
              className={`${pos} absolute w-3.5 h-3.5 rounded-full bg-white dark:bg-[#1C1C1E] border-2 border-[#007AFF] dark:border-[#0A84FF] shadow-sm transition-all z-30 cursor-crosshair hover:scale-125 ${
                toolMode === 'arrow' ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
            />
          ))}
        </>
      )}

      {/* 8 Resize Handles when Selected and Unlocked */}
      {!isReadOnly && isSelected && !card.locked && (
        <>
          {HANDLES.map((h) => {
            const isCorner = h.dir.length === 2;
            return (
              <div
                key={h.dir}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onStartResize(card, h.dir, e);
                }}
                style={{ cursor: h.cursor }}
                className={`absolute z-40 ${h.className} ${
                  isCorner
                    ? 'rounded-full bg-white dark:bg-[#1C1C1E] border-2 border-[#007AFF] dark:border-[#0A84FF] shadow-sm'
                    : 'bg-transparent'
                }`}
              />
            );
          })}
        </>
      )}
    </div>
  );
};
