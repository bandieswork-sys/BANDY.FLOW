import React from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { CardItem, PortSide } from '../../types/workspace';
import { isColorLight, isValidHex, resolveCardSurface } from '../../utils/color';
import {
  COLUMN_GAP,
  COLUMN_HEADER_HEIGHT,
  COLUMN_PADDING_BOTTOM,
  COLUMN_PADDING_TOP,
  COLUMN_PADDING_X,
  getColumnChildren,
} from '../../utils/geometry';
import { SmartInput } from '../common/SmartInputs';
import { TagBadgesRow } from '../common/TagAndColorControls';
import { SFGrip, SFLock, SFPlus } from '../icons/AppleIcons';
import { CardContent } from './CardContent';

export interface ColumnDropTarget {
  columnId: string;
  insertIndex: number;
}

interface ColumnCardProps {
  card: CardItem;
  isSelected: boolean;
  dropTarget: ColumnDropTarget | null;
  onStartChildDrag: (child: CardItem, e: React.PointerEvent) => void;
  onStartPortDrag: (cardId: string, port: PortSide, e: React.PointerEvent) => void;
  onCardContextMenu: (card: CardItem, e: React.MouseEvent) => void;
}

export const ColumnCard: React.FC<ColumnCardProps> = ({
  card,
  dropTarget,
  onStartChildDrag,
  onStartPortDrag,
  onCardContextMenu,
}) => {
  const {
    workspace,
    toolMode,
    selectedCardIds,
    setSelectedCardIds,
    setSelectedConnectionId,
    highlightedCardId,
    updateCard,
    createCardAt,
    attachToColumn,
    isReadOnly,
  } = useWorkspace();

  const isDark = workspace.theme === 'dark';
  const children = getColumnChildren(card.id, workspace.cards);
  const isDropActive = dropTarget?.columnId === card.id;

  const colSurface = resolveCardSurface(card.cardColor, isDark);
  const colContrast = colSurface
    ? isColorLight(colSurface)
      ? 'card-contrast-light'
      : 'card-contrast-dark'
    : '';
  const colAccent =
    card.accentColor && isValidHex(card.accentColor)
      ? card.accentColor
      : card.columnAccent && isValidHex(card.columnAccent)
      ? card.columnAccent
      : '#007AFF';

  const handleQuickAddNoteToColumn = () => {
    if (isReadOnly) return;
    const newId = createCardAt('note', card.x + card.width / 2, card.y + 120, {
      title: 'Column Note',
      contentHtml: '<p>Add details…</p>',
      width: Math.max(180, card.width - COLUMN_PADDING_X * 2),
      height: 125,
    });
    attachToColumn(newId, card.id);
  };

  return (
    <div
      style={colSurface ? { backgroundColor: colSurface } : undefined}
      className={`w-full h-full flex flex-col rounded-[20px] ${
        colSurface ? '' : 'bg-[#F2F2F7]/80 dark:bg-[#161618]/90'
      } ${colContrast} backdrop-blur-sm ring-1 transition-colors font-sf-pro ${
        isDropActive
          ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]'
          : 'ring-black/[0.05] dark:ring-white/[0.09]'
      }`}
    >
      {/* Column Header */}
      <div
        className="flex items-center justify-between gap-2 px-4 shrink-0 border-b border-black/[0.05] dark:border-white/[0.07]"
        style={{ height: COLUMN_HEADER_HEIGHT }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: colAccent }}
          />
          <SmartInput
            type="text"
            dir="auto"
            value={card.title ?? ''}
            readOnly={isReadOnly}
            placeholder="Column title…"
            onPointerDown={(e) => {
              if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
            }}
            onChange={(e) => updateCard(card.id, { title: e.target.value }, false)}
            onBlur={(e) => updateCard(card.id, { title: e.target.value }, true)}
            className="flex-1 min-w-0 bg-transparent font-sf-pro text-[14px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none truncate"
          />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-sf-mono text-[11px] tabular-nums text-[#8E8E93] dark:text-[#98989D]">
            {children.length}
          </span>
          {!isReadOnly && (
            <button
              type="button"
              title="Add note inside column"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleQuickAddNoteToColumn}
              className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors"
            >
              <SFPlus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Stacked Children Area */}
      <div
        className="flex-1 flex flex-col"
        style={{
          paddingLeft: COLUMN_PADDING_X,
          paddingRight: COLUMN_PADDING_X,
          paddingTop: COLUMN_PADDING_TOP,
          paddingBottom: COLUMN_PADDING_BOTTOM,
          gap: COLUMN_GAP,
        }}
      >
        {children.length === 0 && !isDropActive && (
          <div className="flex-1 min-h-[120px] rounded-2xl border border-dashed border-black/[0.1] dark:border-white/[0.12] flex items-center justify-center p-5 text-center">
            <span className="font-sf-compact text-[12px] text-[#8E8E93] dark:text-[#6E6E73]">
              Drag cards here to stack
            </span>
          </div>
        )}

        {children.map((child, idx) => {
          const childSelected = selectedCardIds.includes(child.id);
          const childHighlighted = highlightedCardId === child.id;
          const showDropBefore = isDropActive && dropTarget?.insertIndex === idx;
          const childRawBg =
            child.cardColor ||
            (child.type === 'note'
              ? child.noteBg
              : child.type === 'comment'
              ? child.commentColor
              : undefined);
          const childBg = resolveCardSurface(childRawBg, isDark);
          const childContrast = childBg
            ? isColorLight(childBg)
              ? 'card-contrast-light'
              : 'card-contrast-dark'
            : '';
          const childAccent =
            child.accentColor && isValidHex(child.accentColor) ? child.accentColor : undefined;
          const childHasTags = Boolean(child.tagIds && child.tagIds.length > 0);

          return (
            <React.Fragment key={child.id}>
              {showDropBefore && (
                <div className="h-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] transition-all" />
              )}

              <div
                data-card-id={child.id}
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
                    onStartPortDrag(child.id, startPort, e);
                    return;
                  }
                  setSelectedConnectionId(null);
                  if (e.shiftKey) {
                    setSelectedCardIds((prev) =>
                      prev.includes(child.id)
                        ? prev.filter((id) => id !== child.id)
                        : [...prev, child.id]
                    );
                  } else if (!childSelected) {
                    setSelectedCardIds([child.id]);
                  }
                  if (!isReadOnly && !child.locked) {
                    onStartChildDrag(child, e);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onCardContextMenu(child, e);
                }}
                style={{
                  height: child.height,
                  ...(childBg ? { backgroundColor: childBg } : {}),
                }}
                className={`group/child relative w-full rounded-2xl ${
                  childBg ? '' : 'bg-white dark:bg-[#1C1C1E]'
                } ${childContrast} ring-1 transition-shadow ${
                  childHighlighted
                    ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] shadow-md'
                    : childSelected
                    ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] shadow-sm'
                    : 'ring-black/[0.04] dark:ring-white/[0.08] shadow-[0_1px_4px_rgba(0,0,0,0.03)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.06)]'
                }`}
              >
                {childAccent && (
                  <div
                    className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl pointer-events-none z-20"
                    style={{ backgroundColor: childAccent }}
                  />
                )}

                {/* Drag / Lock Indicator */}
                {!isReadOnly && (
                  <div className="absolute top-1.5 left-1.5 z-20 opacity-0 group-hover/child:opacity-100 transition-opacity pointer-events-none flex items-center gap-0.5 text-[#8E8E93]">
                    {child.locked ? (
                      <SFLock className="w-3 h-3" />
                    ) : (
                      <SFGrip className="w-3 h-3" />
                    )}
                  </div>
                )}

                <CardContent card={child} isSelected={childSelected} />

                {childHasTags && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute -bottom-2 left-2.5 right-2.5 flex items-center pointer-events-none z-20"
                  >
                    <div className="px-1.5 py-0.5 rounded-md bg-white/95 dark:bg-[#1C1C1E]/95 border border-black/[0.06] dark:border-white/[0.1] shadow-2xs pointer-events-auto">
                      <TagBadgesRow tagIds={child.tagIds} compact />
                    </div>
                  </div>
                )}

                {/* Connection Ports on Column Child */}
                {!isReadOnly && (
                  <>
                    {(['left', 'right'] as PortSide[]).map((port) => (
                      <button
                        key={port}
                        type="button"
                        title="Drag to connect arrow"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          onStartPortDrag(child.id, port, e);
                        }}
                        className={`opacity-0 group-hover/child:opacity-100 transition-opacity absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white dark:bg-[#1C1C1E] border-2 border-[#007AFF] dark:border-[#0A84FF] hover:scale-125 z-30 cursor-crosshair ${
                          port === 'left' ? '-left-1.5' : '-right-1.5'
                        }`}
                      />
                    ))}
                  </>
                )}
              </div>
            </React.Fragment>
          );
        })}

        {isDropActive && dropTarget && dropTarget.insertIndex >= children.length && (
          <div className="h-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] transition-all" />
        )}
      </div>
    </div>
  );
};
