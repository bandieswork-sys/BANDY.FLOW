import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { BoardBgStyle, CardItem } from '../../types/workspace';
import { COMPONENT_SURFACE_PRESETS, normalizeHex, resolveCardSurface } from '../../utils/color';
import { ColorPickerPopover } from '../common/ColorPicker';
import {
  SFArrowDown,
  SFArrowUp,
  SFCheck,
  SFChevronDown,
  SFChevronUp,
  SFClipboard,
  SFCopy,
  SFDownload,
  SFFolderInput,
  SFLock,
  SFMaximize,
  SFNoteText,
  SFRotateCCW,
  SFRotateCW,
  SFScissors,
  SFTag,
  SFTrash,
  SFUnlock,
} from '../icons/AppleIcons';

export interface ContextMenuState {
  x: number;
  y: number;
  worldX: number;
  worldY: number;
  cardId: string | null;
}

interface ContextMenuProps {
  menu: ContextMenuState | null;
  clipboardCards: CardItem[];
  onCopyCards: (cards: CardItem[]) => void;
  onPasteAt: (worldX: number, worldY: number) => void;
  onZoomToFit: () => void;
  onOpenExport: () => void;
  onClose: () => void;
}

const BACKGROUNDS: { id: BoardBgStyle; label: string; swatch: string }[] = [
  { id: 'warm', label: 'Apple Gray', swatch: '#F5F5F7' },
  { id: 'white', label: 'Pure White', swatch: '#FFFFFF' },
  { id: 'stone', label: 'Cool Gray', swatch: '#EFEFF4' },
  { id: 'sage', label: 'Soft Mint', swatch: '#EDF6EF' },
  { id: 'slate', label: 'Ice Blue', swatch: '#EDF4FC' },
];

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  clipboardCards,
  onCopyCards,
  onPasteAt,
  onZoomToFit,
  onOpenExport,
  onClose,
}) => {
  const {
    workspace,
    activeBoard,
    selectedCardIds,
    createCardAt,
    duplicateCards,
    deleteCards,
    updateCard,
    updateCardsBatch,
    toggleCardTag,
    reorderZIndex,
    moveCardsToBoard,
    updateBoardSettings,
    isReadOnly,
  } = useWorkspace();

  const isDark = workspace.theme === 'dark';
  const [customColorAnchor, setCustomColorAnchor] = useState<HTMLElement | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    if (!menu) {
      setCustomColorAnchor(null);
      setMenuPos(null);
      return;
    }
    const close = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && menuRef.current?.contains(target)) return;
      if (target?.closest?.('[data-color-picker-popover]')) return;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('pointerdown', close, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', close, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [menu, onClose]);

  useLayoutEffect(() => {
    if (!menu) return;
    const el = menuRef.current;
    const width = el?.offsetWidth || 224;
    const height = el?.offsetHeight || 420;
    const margin = 12;
    const left = Math.max(margin, Math.min(menu.x, window.innerWidth - width - margin));
    const top = Math.max(margin, Math.min(menu.y, window.innerHeight - height - margin));
    setMenuPos({ left, top });
  }, [menu]);

  if (!menu) return null;

  const targetCard = menu.cardId ? workspace.cards[menu.cardId] : null;
  const activeIds =
    menu.cardId && selectedCardIds.includes(menu.cardId)
      ? selectedCardIds
      : menu.cardId
      ? [menu.cardId]
      : [];

  const rotatableIds = activeIds.filter((id) => {
    const c = workspace.cards[id];
    return Boolean(c && !c.parentColumnId && !c.locked);
  });

  const normalizeDeg = (deg: number) => {
    let d = (((deg + 180) % 360) + 360) % 360 - 180;
    if (d === -180) d = 180;
    return Object.is(d, -0) ? 0 : d;
  };

  const rotateActiveBy = (delta: number) => {
    const patches: Record<string, Partial<CardItem>> = {};
    for (const id of rotatableIds) {
      const c = workspace.cards[id];
      if (!c) continue;
      patches[id] = { rotation: normalizeDeg((c.rotation ?? 0) + delta) };
    }
    updateCardsBatch(patches, true);
  };

  const otherBoards = Object.values(workspace.boards).filter((b) => b.id !== activeBoard.id);

  const clampedX = menuPos?.left ?? Math.max(12, Math.min(menu.x, window.innerWidth - 236));
  const clampedY = menuPos?.top ?? Math.max(12, Math.min(menu.y, window.innerHeight - 320));

  return (
    <div
      ref={menuRef}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: clampedX, top: clampedY }}
      className="fixed z-50 w-56 max-h-[calc(100vh-24px)] overflow-y-auto atelier-scroll p-1.5 rounded-2xl bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_16px_44px_rgba(0,0,0,0.16)] font-sf-compact text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7]"
    >
      {targetCard ? (
        <>
          {!isReadOnly && (
            <>
              <button
                type="button"
                onClick={() => {
                  duplicateCards(activeIds);
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <SFCopy className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                  Duplicate
                </span>
                <span className="font-sf-mono text-[10.5px] text-[#8E8E93]">⌘D</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onCopyCards(activeIds.map((id) => workspace.cards[id]).filter(Boolean));
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <SFCopy className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                Copy
              </button>
              <button
                type="button"
                onClick={() => {
                  onCopyCards(activeIds.map((id) => workspace.cards[id]).filter(Boolean));
                  deleteCards(activeIds);
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <SFScissors className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                Cut
              </button>

              <div className="my-1 h-px bg-black/[0.06] dark:bg-white/[0.08]" />

              <button
                type="button"
                onClick={() => {
                  updateCard(targetCard.id, { locked: !targetCard.locked }, true);
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                {targetCard.locked ? (
                  <>
                    <SFUnlock className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                    Unlock Position
                  </>
                ) : (
                  <>
                    <SFLock className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                    Lock Position
                  </>
                )}
              </button>

              {rotatableIds.length > 0 && (
                <div className="px-2.5 py-1.5 flex items-center justify-between gap-1.5">
                  <span className="font-sf-compact text-[11.5px] text-[#6E6E73] dark:text-[#98989D]">
                    Rotate
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Rotate -90°"
                      onClick={() => {
                        rotateActiveBy(-90);
                        onClose();
                      }}
                      className="px-1.5 py-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] font-sf-mono text-[10.5px] flex items-center gap-0.5"
                    >
                      <SFRotateCCW className="w-2.5 h-2.5" />
                      90°
                    </button>
                    <button
                      type="button"
                      title="Rotate +90°"
                      onClick={() => {
                        rotateActiveBy(90);
                        onClose();
                      }}
                      className="px-1.5 py-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] font-sf-mono text-[10.5px] flex items-center gap-0.5"
                    >
                      +90°
                      <SFRotateCW className="w-2.5 h-2.5" />
                    </button>
                    {Boolean(targetCard.rotation) && (
                      <button
                        type="button"
                        title="Reset to 0°"
                        onClick={() => {
                          const patches: Record<string, Partial<CardItem>> = {};
                          for (const id of rotatableIds) patches[id] = { rotation: 0 };
                          updateCardsBatch(patches, true);
                          onClose();
                        }}
                        className="px-1.5 py-0.5 rounded-lg bg-[#007AFF]/12 text-[#007AFF] dark:text-[#0A84FF] font-sf-mono text-[10.5px] font-semibold"
                      >
                        0°
                      </button>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  reorderZIndex(activeIds, 'front');
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <SFArrowUp className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                  Bring to Front
                </span>
                <span className="font-sf-mono text-[10.5px] text-[#8E8E93]">⌘⇧]</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  reorderZIndex(activeIds, 'forward');
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <SFChevronUp className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                  Bring Forward
                </span>
                <span className="font-sf-mono text-[10.5px] text-[#8E8E93]">⌘]</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  reorderZIndex(activeIds, 'backward');
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <SFChevronDown className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                  Send Backward
                </span>
                <span className="font-sf-mono text-[10.5px] text-[#8E8E93]">⌘[</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  reorderZIndex(activeIds, 'back');
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <SFArrowDown className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                  Send to Back
                </span>
                <span className="font-sf-mono text-[10.5px] text-[#8E8E93]">⌘⇧[</span>
              </button>

              <div className="my-1 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
              <div className="px-2.5 py-1.5">
                <p className="font-sf-compact text-[10.5px] font-medium text-[#8E8E93] mb-1.5">
                  Component Color
                </p>
                <div className="flex items-center flex-wrap gap-1.5">
                  {COMPONENT_SURFACE_PRESETS.slice(0, 6).map((preset) => {
                    const previewColor =
                      resolveCardSurface(preset.hex, isDark) ?? (isDark ? '#1C1C1E' : preset.hex);
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        title={preset.label}
                        onClick={() => {
                          const patches: Record<string, Partial<CardItem>> = {};
                          for (const id of activeIds) {
                            const c = workspace.cards[id];
                            if (!c) continue;
                            patches[id] = {
                              cardColor: preset.hex,
                              ...(c.type === 'note' ? { noteBg: preset.hex } : {}),
                              ...(c.type === 'comment' ? { commentColor: preset.hex } : {}),
                              ...(c.type === 'section' ? { sectionColor: preset.hex } : {}),
                            };
                          }
                          updateCardsBatch(patches, true);
                          onClose();
                        }}
                        className={`w-4 h-4 rounded-full border border-black/15 dark:border-white/20 transition-transform hover:scale-110 ${
                          targetCard.cardColor === preset.hex ? 'ring-2 ring-[#007AFF]' : ''
                        }`}
                        style={{ backgroundColor: previewColor }}
                      />
                    );
                  })}
                  <button
                    type="button"
                    title="Custom color"
                    onClick={(e) => {
                      const target = e.currentTarget;
                      setCustomColorAnchor((prev) => (prev ? null : target));
                    }}
                    className="w-4 h-4 rounded-full border border-black/20 cursor-pointer"
                    style={{
                      background:
                        'conic-gradient(from 0deg, #FF3B30, #FF9500, #FFCC00, #34C759, #007AFF, #AF52DE, #FF3B30)',
                    }}
                  />
                  <ColorPickerPopover
                    anchorEl={customColorAnchor}
                    isOpen={Boolean(customColorAnchor)}
                    value={normalizeHex(targetCard.cardColor || '#FFFFFF')}
                    title="Component color"
                    onChange={(hex, commit) => {
                      const patches: Record<string, Partial<CardItem>> = {};
                      for (const id of activeIds) {
                        const c = workspace.cards[id];
                        if (!c) continue;
                        patches[id] = {
                          cardColor: hex,
                          ...(c.type === 'note' ? { noteBg: hex } : {}),
                          ...(c.type === 'comment' ? { commentColor: hex } : {}),
                          ...(c.type === 'section' ? { sectionColor: hex } : {}),
                        };
                      }
                      updateCardsBatch(patches, commit);
                    }}
                    onClose={() => setCustomColorAnchor(null)}
                  />
                </div>
              </div>

              {(workspace.tags?.length ?? 0) > 0 && (
                <div className="px-2.5 py-1.5 border-t border-black/[0.06] dark:border-white/[0.08]">
                  <p className="font-sf-compact text-[10.5px] font-medium text-[#8E8E93] mb-1.5 flex items-center gap-1">
                    <SFTag className="w-3 h-3" />
                    Saved Tags
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {(workspace.tags ?? []).map((tag) => {
                      const hasTag = activeIds.every((id) =>
                        workspace.cards[id]?.tagIds?.includes(tag.id)
                      );
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => {
                            toggleCardTag(activeIds, tag.id);
                            onClose();
                          }}
                          className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-medium flex items-center gap-1 border ${
                            hasTag
                              ? 'border-[#007AFF] bg-[#007AFF]/10 text-[#007AFF] dark:text-[#0A84FF]'
                              : 'border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.04]'
                          }`}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: tag.color }}
                          />
                          <span>{tag.label}</span>
                          {hasTag && <SFCheck className="w-2.5 h-2.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="my-1 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
              <button
                type="button"
                onClick={() => {
                  onOpenExport();
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <SFDownload className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                Export Selection…
              </button>

              {otherBoards.length > 0 && (
                <>
                  <div className="my-1 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
                  <div className="px-2.5 py-1 font-sf-compact text-[10.5px] font-medium text-[#8E8E93] flex items-center gap-1.5">
                    <SFFolderInput className="w-3 h-3" />
                    Move to Board
                  </div>
                  {otherBoards.slice(0, 5).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        moveCardsToBoard(activeIds, b.id);
                        onClose();
                      }}
                      className="w-full px-3.5 py-1 rounded-xl text-left font-sf-pro text-[12px] truncate hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
                    >
                      {b.title}
                    </button>
                  ))}
                </>
              )}

              <div className="my-1 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
              <button
                type="button"
                onClick={() => {
                  deleteCards(activeIds);
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between text-[#FF3B30] dark:text-[#FF453A] hover:bg-[#FF3B30]/10 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <SFTrash className="w-3.5 h-3.5" />
                  Delete
                </span>
                <span className="font-sf-mono text-[10.5px]">Del</span>
              </button>
            </>
          )}
        </>
      ) : (
        <>
          {!isReadOnly && (
            <>
              <button
                type="button"
                onClick={() => {
                  createCardAt('note', menu.worldX, menu.worldY);
                  onClose();
                }}
                className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <SFNoteText className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                Add Note Here
              </button>
              {clipboardCards.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onPasteAt(menu.worldX, menu.worldY);
                    onClose();
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
                >
                  <SFClipboard className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                  Paste ({clipboardCards.length}) Here
                </button>
              )}
              <div className="my-1 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
            </>
          )}
          <button
            type="button"
            onClick={() => {
              onZoomToFit();
              onClose();
            }}
            className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
          >
            <SFMaximize className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
            Fit Board to Screen
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenExport();
              onClose();
            }}
            className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
          >
            <SFDownload className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
            Export Board…
          </button>

          {!isReadOnly && (
            <>
              <div className="my-1 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
              <div className="px-2.5 py-1.5">
                <p className="font-sf-compact text-[10.5px] font-medium text-[#8E8E93] mb-1.5">
                  Canvas surface
                </p>
                <div className="flex items-center gap-1.5">
                  {BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      title={bg.label}
                      onClick={() => {
                        updateBoardSettings({ background: bg.id });
                        onClose();
                      }}
                      className={`w-5 h-5 rounded-full border border-black/15 transition-transform hover:scale-110 ${
                        activeBoard.background === bg.id
                          ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF] ring-offset-1'
                          : ''
                      }`}
                      style={{ backgroundColor: bg.swatch }}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};
