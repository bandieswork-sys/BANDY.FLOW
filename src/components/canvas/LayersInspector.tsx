import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlignMode, useWorkspace } from '../../store/workspaceStore';
import { BoardBgStyle, CardItem, CardType } from '../../types/workspace';
import { getColumnChildren } from '../../utils/geometry';
import { SmartInput } from '../common/SmartInputs';
import { ComponentColorPanel, TagPickerPanel } from '../common/TagAndColorControls';
import {
  SFAlignBottom,
  SFAlignCenterH,
  SFAlignCenterV,
  SFAlignLeft,
  SFAlignRight,
  SFAlignTop,
  SFArrowUpRight,
  SFBringToFront,
  SFBubbleLeft,
  SFChecklist,
  SFChevronDown,
  SFChevronUp,
  SFColumns,
  SFDocWaveform,
  SFDownload,
  SFFolder,
  SFGrid,
  SFLayers,
  SFLink,
  SFLock,
  SFMagnet,
  SFMaximize,
  SFNoteText,
  SFPaintPalette,
  SFPhoto,
  SFSendToBack,
  SFSliders,
  SFSparkles,
  SFSpellcheck,
  SFSquareDashed,
  SFTrash,
  SFUnlock,
  SFX,
} from '../icons/AppleIcons';

interface LayersInspectorProps {
  open: boolean;
  onClose: () => void;
  onFocusCard: (cardId: string) => void;
  onZoomToFit: () => void;
  onOpenExport: () => void;
}

type InspectorTab = 'order' | 'controls';
type LayerFilter = 'all' | 'cards' | 'columns' | 'sections' | 'arrows';

const CARD_ICONS: Record<CardType, React.FC<{ className?: string }>> = {
  note: SFNoteText,
  todo: SFChecklist,
  comment: SFBubbleLeft,
  image: SFPhoto,
  link: SFLink,
  file: SFDocWaveform,
  swatch: SFPaintPalette,
  column: SFColumns,
  section: SFSquareDashed,
  board: SFFolder,
};

const SURFACE_OPTIONS: { id: BoardBgStyle; label: string; color: string }[] = [
  { id: 'warm', label: 'Apple Gray', color: '#F5F5F7' },
  { id: 'white', label: 'Pure White', color: '#FFFFFF' },
  { id: 'stone', label: 'Cool Gray', color: '#EFEFF4' },
  { id: 'sage', label: 'Soft Mint', color: '#EDF6EF' },
  { id: 'slate', label: 'Ice Blue', color: '#EDF4FC' },
];

function getCardDisplayName(card: CardItem): string {
  if (card.title?.trim()) return card.title.trim();
  if (card.caption?.trim()) return card.caption.trim();
  if (card.fileName?.trim()) return card.fileName.trim();
  if (card.author?.trim()) return `${card.author.trim()} comment`;
  return card.type.charAt(0).toUpperCase() + card.type.slice(1);
}

export const LayersInspector: React.FC<LayersInspectorProps> = ({
  open,
  onClose,
  onFocusCard,
  onZoomToFit,
  onOpenExport,
}) => {
  const {
    workspace,
    activeBoard,
    boardCards,
    boardConnections,
    selectedCardIds,
    setSelectedCardIds,
    selectedConnectionId,
    setSelectedConnectionId,
    updateBoardSettings,
    updateCard,
    deleteCards,
    duplicateCards,
    deleteConnections,
    reorderZIndex,
    autoOrderLayers,
    reorderColumnChild,
    alignCards,
    toggleCardTag,
    toggleBoardTag,
    setAutoGrammar,
    proofreadActiveBoard,
    isReadOnly,
  } = useWorkspace();

  const [tab, setTab] = useState<InspectorTab>('order');
  const [filter, setFilter] = useState<LayerFilter>('all');

  // Front-to-back order (highest zIndex first)
  const freeformOrdered = useMemo(() => {
    return boardCards
      .filter((c) => !c.parentColumnId)
      .sort((a, b) => b.zIndex - a.zIndex || a.id.localeCompare(b.id));
  }, [boardCards]);

  const filteredFreeform = useMemo(() => {
    if (filter === 'arrows') return [];
    if (filter === 'columns') return freeformOrdered.filter((c) => c.type === 'column');
    if (filter === 'sections') return freeformOrdered.filter((c) => c.type === 'section');
    if (filter === 'cards') {
      return freeformOrdered.filter((c) => c.type !== 'column' && c.type !== 'section');
    }
    return freeformOrdered;
  }, [freeformOrdered, filter]);

  const selectedFreeformCards = useMemo(
    () =>
      selectedCardIds
        .map((id) => workspace.cards[id])
        .filter((c): c is CardItem => Boolean(c)),
    [selectedCardIds, workspace.cards]
  );

  const primarySelected = selectedFreeformCards.length === 1 ? selectedFreeformCards[0] : null;
  const allSelectedLocked =
    selectedFreeformCards.length > 0 && selectedFreeformCards.every((c) => Boolean(c.locked));

  const alignButtons: { mode: AlignMode; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { mode: 'left', label: 'Align Left', Icon: SFAlignLeft },
    { mode: 'center-h', label: 'Align Horizontal Center', Icon: SFAlignCenterH },
    { mode: 'right', label: 'Align Right', Icon: SFAlignRight },
    { mode: 'top', label: 'Align Top', Icon: SFAlignTop },
    { mode: 'center-v', label: 'Align Vertical Middle', Icon: SFAlignCenterV },
    { mode: 'bottom', label: 'Align Bottom', Icon: SFAlignBottom },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, x: 18, scale: 0.98 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 18, scale: 0.98 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label="Board Control & Layer Order"
          className="no-print fixed top-18 right-3 bottom-24 w-[340px] max-w-[calc(100vw-24px)] z-35 flex flex-col rounded-2xl bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_18px_48px_rgba(0,0,0,0.14)] overflow-hidden font-sf-pro"
        >
          {/* Header + Segmented Switch */}
          <div className="px-3.5 py-2.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.09] flex-1">
              <button
                type="button"
                onClick={() => setTab('order')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-full font-sf-compact text-[12px] font-medium transition-colors ${
                  tab === 'order'
                    ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                }`}
              >
                <SFLayers className="w-3.5 h-3.5" />
                Order & Layers
              </button>
              <button
                type="button"
                onClick={() => setTab('controls')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-full font-sf-compact text-[12px] font-medium transition-colors ${
                  tab === 'controls'
                    ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                }`}
              >
                <SFSliders className="w-3.5 h-3.5" />
                Controls
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              title="Close Control Panel"
              className="p-1.5 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors shrink-0"
            >
              <SFX className="w-3.5 h-3.5" />
            </button>
          </div>

          {tab === 'order' ? (
            <div className="flex-1 min-h-0 flex flex-col">
              {/* Quick Auto-Order + Filter Bar */}
              <div className="px-3.5 py-2.5 border-b border-black/[0.05] dark:border-white/[0.07] space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sf-compact text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                    Front to Back · {boardCards.length} items, {boardConnections.length} arrows
                  </span>
                  {!isReadOnly && freeformOrdered.length > 1 && (
                    <button
                      type="button"
                      onClick={autoOrderLayers}
                      title="Place Sections in back, Columns in middle, Cards in front"
                      className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.09] hover:bg-[#1D1D1F] hover:text-white dark:hover:bg-white dark:hover:text-[#1D1D1F] font-sf-compact text-[11px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors whitespace-nowrap"
                    >
                      <SFSparkles className="w-3 h-3" />
                      Auto-Order
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 overflow-x-auto atelier-scroll">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'cards', label: 'Cards' },
                      { id: 'columns', label: 'Columns' },
                      { id: 'sections', label: 'Sections' },
                      { id: 'arrows', label: 'Arrows' },
                    ] as { id: LayerFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilter(f.id)}
                      className={`px-2.5 py-1 rounded-full font-sf-compact text-[11px] font-medium whitespace-nowrap transition-colors ${
                        filter === f.id
                          ? 'bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F]'
                          : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scrollable Layer Stack */}
              <div className="flex-1 min-h-0 overflow-y-auto atelier-scroll p-2.5 space-y-1">
                {filteredFreeform.map((card, index) => {
                  const Icon = CARD_ICONS[card.type] ?? SFNoteText;
                  const isSel = selectedCardIds.includes(card.id);
                  const children =
                    card.type === 'column' ? getColumnChildren(card.id, workspace.cards) : [];

                  return (
                    <div key={card.id} className="space-y-1">
                      <div
                        onClick={(e) => {
                          if (e.shiftKey) {
                            setSelectedCardIds((prev) =>
                              prev.includes(card.id)
                                ? prev.filter((id) => id !== card.id)
                                : [...prev, card.id]
                            );
                          } else {
                            setSelectedCardIds([card.id]);
                            setSelectedConnectionId(null);
                            onFocusCard(card.id);
                          }
                        }}
                        className={`group px-2.5 py-2 rounded-xl flex items-center gap-2 cursor-pointer transition-colors ${
                          isSel
                            ? 'bg-[#007AFF]/[0.12] dark:bg-[#0A84FF]/[0.2] ring-1 ring-[#007AFF]/40 dark:ring-[#0A84FF]/45'
                            : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <span className="w-6 h-6 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-center text-[#3A3A3C] dark:text-[#AEAEB2] shrink-0">
                          <Icon className="w-3.5 h-3.5" />
                        </span>

                        <div className="flex-1 min-w-0">
                          <p
                            dir="auto"
                            className="text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate"
                          >
                            {getCardDisplayName(card)}
                          </p>
                          <p className="font-sf-mono text-[10px] text-[#8E8E93] tabular-nums">
                            #{freeformOrdered.length - index} · {card.type} · {card.x},{card.y}
                          </p>
                        </div>

                        {!isReadOnly && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-0.5 shrink-0"
                          >
                            <button
                              type="button"
                              title="Bring Forward"
                              disabled={index === 0}
                              onClick={() => reorderZIndex([card.id], 'forward')}
                              className="p-1 rounded-lg hover:bg-black/[0.07] dark:hover:bg-white/[0.12] text-[#6E6E73] dark:text-[#98989D] disabled:opacity-25"
                            >
                              <SFChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Send Backward"
                              disabled={index === filteredFreeform.length - 1}
                              onClick={() => reorderZIndex([card.id], 'backward')}
                              className="p-1 rounded-lg hover:bg-black/[0.07] dark:hover:bg-white/[0.12] text-[#6E6E73] dark:text-[#98989D] disabled:opacity-25"
                            >
                              <SFChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={card.locked ? 'Unlock' : 'Lock position'}
                              onClick={() => updateCard(card.id, { locked: !card.locked }, true)}
                              className={`p-1 rounded-lg transition-colors ${
                                card.locked
                                  ? 'text-[#007AFF] dark:text-[#0A84FF] bg-[#007AFF]/10'
                                  : 'text-[#8E8E93] opacity-0 group-hover:opacity-100 hover:bg-black/[0.07] dark:hover:bg-white/[0.12]'
                              }`}
                            >
                              {card.locked ? (
                                <SFLock className="w-3 h-3" />
                              ) : (
                                <SFUnlock className="w-3 h-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Delete"
                              onClick={() => deleteCards([card.id])}
                              className="p-1 rounded-lg text-[#FF3B30] opacity-0 group-hover:opacity-100 hover:bg-[#FF3B30]/10 transition-opacity"
                            >
                              <SFTrash className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Nested Column Children Order */}
                      {children.length > 0 && (
                        <div className="pl-5 space-y-1">
                          {children.map((child, childIdx) => {
                            const ChildIcon = CARD_ICONS[child.type] ?? SFNoteText;
                            const isChildSel = selectedCardIds.includes(child.id);
                            return (
                              <div
                                key={child.id}
                                onClick={() => {
                                  setSelectedCardIds([child.id]);
                                  setSelectedConnectionId(null);
                                  onFocusCard(child.id);
                                }}
                                className={`group/child px-2.5 py-1.5 rounded-xl flex items-center gap-2 cursor-pointer transition-colors ${
                                  isChildSel
                                    ? 'bg-[#007AFF]/[0.12] dark:bg-[#0A84FF]/[0.2]'
                                    : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                                }`}
                              >
                                <ChildIcon className="w-3 h-3 text-[#8E8E93] shrink-0" />
                                <span
                                  dir="auto"
                                  className="flex-1 min-w-0 text-[12px] text-[#3A3A3C] dark:text-[#D1D1D6] truncate"
                                >
                                  {getCardDisplayName(child)}
                                </span>
                                {!isReadOnly && (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="flex items-center gap-0.5 shrink-0"
                                  >
                                    <button
                                      type="button"
                                      title="Move up in column"
                                      disabled={childIdx === 0}
                                      onClick={() => reorderColumnChild(child.id, 'up')}
                                      className="p-0.5 rounded hover:bg-black/[0.07] dark:hover:bg-white/[0.12] text-[#8E8E93] disabled:opacity-25"
                                    >
                                      <SFChevronUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      title="Move down in column"
                                      disabled={childIdx === children.length - 1}
                                      onClick={() => reorderColumnChild(child.id, 'down')}
                                      className="p-0.5 rounded hover:bg-black/[0.07] dark:hover:bg-white/[0.12] text-[#8E8E93] disabled:opacity-25"
                                    >
                                      <SFChevronDown className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Arrows Section */}
                {(filter === 'all' || filter === 'arrows') && boardConnections.length > 0 && (
                  <div className="pt-2 mt-2 border-t border-black/[0.06] dark:border-white/[0.08] space-y-1">
                    <p className="px-2 py-1 font-sf-compact text-[11px] font-semibold text-[#8E8E93]">
                      Arrows & Flow Links
                    </p>
                    {boardConnections.map((conn) => {
                      const fromCard = conn.fromCardId ? workspace.cards[conn.fromCardId] : undefined;
                      const toCard = conn.toCardId ? workspace.cards[conn.toCardId] : undefined;
                      const label =
                        conn.label?.trim() ||
                        `${fromCard ? getCardDisplayName(fromCard) : 'Point'} → ${
                          toCard ? getCardDisplayName(toCard) : 'Point'
                        }`;
                      const isSel = selectedConnectionId === conn.id;
                      return (
                        <div
                          key={conn.id}
                          onClick={() => {
                            setSelectedConnectionId(conn.id);
                            setSelectedCardIds([]);
                          }}
                          className={`group px-2.5 py-2 rounded-xl flex items-center gap-2 cursor-pointer transition-colors ${
                            isSel
                              ? 'bg-[#007AFF]/[0.12] dark:bg-[#0A84FF]/[0.2]'
                              : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                          }`}
                        >
                          <SFArrowUpRight className="w-3.5 h-3.5 text-[#8E8E93] shrink-0" />
                          <span dir="auto" className="flex-1 min-w-0 text-[12px] truncate">
                            {label}
                          </span>
                          {!isReadOnly && (
                            <button
                              type="button"
                              title="Delete arrow"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteConnections([conn.id]);
                              }}
                              className="p-1 rounded-lg text-[#FF3B30] opacity-0 group-hover:opacity-100 hover:bg-[#FF3B30]/10"
                            >
                              <SFTrash className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {filteredFreeform.length === 0 &&
                  (filter !== 'arrows' || boardConnections.length === 0) && (
                    <div className="py-10 text-center font-sf-compact text-[12.5px] text-[#8E8E93]">
                      No items in this view yet.
                    </div>
                  )}
              </div>
            </div>
          ) : (
            /* Precision Controls Tab */
            <div className="flex-1 min-h-0 overflow-y-auto atelier-scroll p-3.5 space-y-4">
              {/* Selected Item(s) Controls */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-sf-compact text-[11.5px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                    {selectedFreeformCards.length === 0
                      ? 'Selection Control'
                      : selectedFreeformCards.length === 1 && primarySelected
                      ? `Selected · ${getCardDisplayName(primarySelected)}`
                      : `Selected · ${selectedFreeformCards.length} items`}
                  </h3>
                  {selectedFreeformCards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedCardIds([])}
                      className="font-sf-compact text-[11px] text-[#007AFF] dark:text-[#0A84FF] hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {selectedFreeformCards.length === 0 ? (
                  <p className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] font-sf-compact text-[12px] text-[#8E8E93]">
                    Select any card or multiple items on the canvas to control exact coordinates,
                    size, alignment, and layer order.
                  </p>
                ) : (
                  <div className="space-y-3 p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.07]">
                    {/* Single card exact X/Y/W/H */}
                    {primarySelected && !primarySelected.parentColumnId && !isReadOnly && (
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { key: 'x', label: 'X', value: primarySelected.x },
                            { key: 'y', label: 'Y', value: primarySelected.y },
                            { key: 'width', label: 'W', value: primarySelected.width },
                            { key: 'height', label: 'H', value: primarySelected.height },
                          ] as const
                        ).map((field) => (
                          <label
                            key={field.key}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.09]"
                          >
                            <span className="font-sf-compact text-[11px] font-semibold text-[#8E8E93]">
                              {field.label}
                            </span>
                            <input
                              type="number"
                              value={Math.round(field.value)}
                              disabled={Boolean(primarySelected.locked)}
                              onChange={(e) => {
                                const num = Number(e.target.value);
                                if (!Number.isFinite(num)) return;
                                const minVal =
                                  field.key === 'width' ? 150 : field.key === 'height' ? 76 : -5000;
                                updateCard(
                                  primarySelected.id,
                                  { [field.key]: Math.max(minVal, Math.round(num)) },
                                  true
                                );
                              }}
                              className="w-16 text-right bg-transparent font-sf-mono text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none disabled:opacity-45"
                            />
                          </label>
                        ))}
                      </div>
                    )}

                    {/* Layer Order Controls */}
                    {!isReadOnly && (
                      <div className="space-y-1.5">
                        <span className="font-sf-compact text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                          Layer Order
                        </span>
                        <div className="grid grid-cols-4 gap-1">
                          <button
                            type="button"
                            onClick={() => reorderZIndex(selectedCardIds, 'front')}
                            title="Bring to Front"
                            className="py-1.5 px-1.5 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.08] hover:border-[#007AFF] flex flex-col items-center gap-0.5 text-[10px] font-sf-compact font-medium"
                          >
                            <SFBringToFront className="w-3.5 h-3.5" />
                            Front
                          </button>
                          <button
                            type="button"
                            onClick={() => reorderZIndex(selectedCardIds, 'forward')}
                            title="Bring Forward (⌘])"
                            className="py-1.5 px-1.5 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.08] hover:border-[#007AFF] flex flex-col items-center gap-0.5 text-[10px] font-sf-compact font-medium"
                          >
                            <SFChevronUp className="w-3.5 h-3.5" />
                            Forward
                          </button>
                          <button
                            type="button"
                            onClick={() => reorderZIndex(selectedCardIds, 'backward')}
                            title="Send Backward (⌘[)"
                            className="py-1.5 px-1.5 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.08] hover:border-[#007AFF] flex flex-col items-center gap-0.5 text-[10px] font-sf-compact font-medium"
                          >
                            <SFChevronDown className="w-3.5 h-3.5" />
                            Backwd
                          </button>
                          <button
                            type="button"
                            onClick={() => reorderZIndex(selectedCardIds, 'back')}
                            title="Send to Back"
                            className="py-1.5 px-1.5 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.08] hover:border-[#007AFF] flex flex-col items-center gap-0.5 text-[10px] font-sf-compact font-medium"
                          >
                            <SFSendToBack className="w-3.5 h-3.5" />
                            Back
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Alignment & Distribution (2+ cards) */}
                    {!isReadOnly && selectedFreeformCards.length >= 2 && (
                      <div className="space-y-1.5">
                        <span className="font-sf-compact text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                          Align & Distribute
                        </span>
                        <div className="grid grid-cols-6 gap-1">
                          {alignButtons.map(({ mode, label, Icon }) => (
                            <button
                              key={mode}
                              type="button"
                              title={label}
                              onClick={() => alignCards(selectedCardIds, mode)}
                              className="p-1.5 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.08] hover:border-[#007AFF] flex items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7]"
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          ))}
                        </div>
                        {selectedFreeformCards.length >= 3 && (
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => alignCards(selectedCardIds, 'distribute-h')}
                              className="py-1.5 px-2 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.08] hover:border-[#007AFF] font-sf-compact text-[11px] font-medium"
                            >
                              Distribute H
                            </button>
                            <button
                              type="button"
                              onClick={() => alignCards(selectedCardIds, 'distribute-v')}
                              className="py-1.5 px-2 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.08] hover:border-[#007AFF] font-sf-compact text-[11px] font-medium"
                            >
                              Distribute V
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Component Color & Accent */}
                    {!isReadOnly && (
                      <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                        <ComponentColorPanel cards={selectedFreeformCards} />
                      </div>
                    )}

                    {/* Saved Tags for Selection */}
                    {!isReadOnly && (
                      <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                        <TagPickerPanel
                          title="Card Tags (Saved Across Spaces)"
                          selectedTagIds={(workspace.tags ?? [])
                            .filter((t) => selectedFreeformCards.every((c) => c.tagIds?.includes(t.id)))
                            .map((t) => t.id)}
                          onToggleTag={(tagId) => toggleCardTag(selectedCardIds, tagId)}
                          allowDelete
                        />
                      </div>
                    )}

                    {/* Quick Selection Actions */}
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {!isReadOnly && (
                        <>
                          <button
                            type="button"
                            onClick={() => duplicateCards(selectedCardIds)}
                            className="py-1.5 px-2.5 rounded-full bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.08] font-sf-compact text-[11.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.1]"
                          >
                            Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              for (const id of selectedCardIds) {
                                updateCard(id, { locked: !allSelectedLocked }, true);
                              }
                            }}
                            className="py-1.5 px-2.5 rounded-full bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.08] font-sf-compact text-[11.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.1]"
                          >
                            {allSelectedLocked ? 'Unlock' : 'Lock'}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={onOpenExport}
                        className="py-1.5 px-2.5 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] font-sf-compact text-[11.5px] font-medium flex items-center justify-center gap-1.5 col-span-2"
                      >
                        <SFDownload className="w-3.5 h-3.5" />
                        Export Selected
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Board-wide Controls */}
              <section className="space-y-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                <h3 className="font-sf-compact text-[11.5px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                  Board Controls
                </h3>

                {!isReadOnly && (
                  <div className="space-y-2.5">
                    <label className="block space-y-1">
                      <span className="font-sf-compact text-[11px] text-[#8E8E93]">Board Title</span>
                      <SmartInput
                        type="text"
                        dir="auto"
                        value={activeBoard.title}
                        onChange={(e) => updateBoardSettings({ title: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.09] text-[13px] font-medium focus:outline-none focus:border-[#007AFF]"
                      />
                    </label>

                    <div className="space-y-1">
                      <span className="font-sf-compact text-[11px] text-[#8E8E93]">
                        Canvas Surface
                      </span>
                      <div className="flex items-center gap-2 pt-0.5">
                        {SURFACE_OPTIONS.map((bg) => (
                          <button
                            key={bg.id}
                            type="button"
                            title={bg.label}
                            onClick={() => updateBoardSettings({ background: bg.id })}
                            className={`w-6 h-6 rounded-full border border-black/15 transition-transform hover:scale-110 ${
                              activeBoard.background === bg.id
                                ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] ring-offset-2 dark:ring-offset-[#1C1C1E]'
                                : ''
                            }`}
                            style={{ backgroundColor: bg.color }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateBoardSettings({ showGrid: !activeBoard.showGrid })}
                        className={`py-2 px-2.5 rounded-xl border font-sf-compact text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                          activeBoard.showGrid
                            ? 'bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F] border-transparent'
                            : 'bg-white dark:bg-[#2C2C2E] border-black/[0.08] dark:border-white/[0.1] text-[#6E6E73] dark:text-[#98989D]'
                        }`}
                      >
                        <SFGrid className="w-3.5 h-3.5" />
                        Grid {activeBoard.showGrid ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateBoardSettings({ snapToGrid: !activeBoard.snapToGrid })}
                        className={`py-2 px-2.5 rounded-xl border font-sf-compact text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                          activeBoard.snapToGrid
                            ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white border-transparent'
                            : 'bg-white dark:bg-[#2C2C2E] border-black/[0.08] dark:border-white/[0.1] text-[#6E6E73] dark:text-[#98989D]'
                        }`}
                      >
                        <SFMagnet className="w-3.5 h-3.5" />
                        Snap {activeBoard.snapToGrid ? 'On' : 'Off'}
                      </button>
                    </div>

                    {/* Auto Spelling & Grammar Controls */}
                    <div className="p-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.07] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sf-compact text-[11.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5">
                          <SFSpellcheck className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                          Auto Spelling & Grammar
                        </span>
                        <button
                          type="button"
                          onClick={() => setAutoGrammar(!(workspace.autoGrammar ?? true))}
                          className={`px-2.5 py-0.5 rounded-full font-sf-compact text-[11px] font-semibold transition-colors ${
                            (workspace.autoGrammar ?? true)
                              ? 'bg-[#34C759] text-white'
                              : 'bg-black/[0.08] dark:bg-white/[0.12] text-[#6E6E73] dark:text-[#98989D]'
                          }`}
                        >
                          {(workspace.autoGrammar ?? true) ? 'On' : 'Off'}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={proofreadActiveBoard}
                        className="w-full py-1.5 px-3 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.07] dark:border-white/[0.09] hover:border-[#007AFF] font-sf-compact text-[11.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <SFSpellcheck className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                        Check & Fix All Text on Board
                      </button>
                    </div>

                    {/* Space / Board Global Tags */}
                    <div className="p-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.07]">
                      <TagPickerPanel
                        title="Space Tags (Saved Across Spaces)"
                        selectedTagIds={activeBoard.tagIds ?? []}
                        onToggleTag={(tagId) => toggleBoardTag(activeBoard.id, tagId)}
                        allowDelete
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onZoomToFit}
                    className="py-2 px-2.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] font-sf-compact text-[12px] font-medium flex items-center justify-center gap-1.5"
                  >
                    <SFMaximize className="w-3.5 h-3.5" />
                    Fit View
                  </button>
                  <button
                    type="button"
                    onClick={onOpenExport}
                    className="py-2 px-2.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] font-sf-compact text-[12px] font-medium flex items-center justify-center gap-1.5"
                  >
                    <SFDownload className="w-3.5 h-3.5" />
                    Export…
                  </button>
                </div>
              </section>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
