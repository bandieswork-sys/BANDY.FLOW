import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { ComponentColorPanel, TagPickerPanel } from '../common/TagAndColorControls';
import {
  SFAlignCenterH,
  SFAlignLeft,
  SFAlignTop,
  SFBringToFront,
  SFChevronDown,
  SFChevronUp,
  SFCopy,
  SFDownload,
  SFLock,
  SFPaintPalette,
  SFRotateCCW,
  SFRotateCW,
  SFSendToBack,
  SFTag,
  SFTrash,
  SFUnlock,
} from '../icons/AppleIcons';

interface SelectionBarProps {
  onExportSelected?: () => void;
}

export const SelectionBar: React.FC<SelectionBarProps> = ({ onExportSelected }) => {
  const {
    workspace,
    selectedCardIds,
    selectedConnectionId,
    duplicateCards,
    deleteCards,
    reorderZIndex,
    alignCards,
    updateCard,
    updateCardsBatch,
    pushUndoSnapshot,
    toggleCardTag,
    isReadOnly,
    presentationMode,
  } = useWorkspace();

  const [popover, setPopover] = useState<'color' | 'tags' | 'rotate' | null>(null);

  useEffect(() => {
    if (selectedCardIds.length === 0) setPopover(null);
  }, [selectedCardIds]);

  const visible = !isReadOnly && !presentationMode && selectedCardIds.length > 0 && !selectedConnectionId;
  const selectedCards = selectedCardIds
    .map((id) => workspace.cards[id])
    .filter((c): c is CardItem => Boolean(c));
  const firstCard = selectedCards[0];
  const allLocked = selectedCards.length > 0 && selectedCards.every((c) => Boolean(c.locked));
  const rotatableCards = selectedCards.filter((c) => !c.parentColumnId && !c.locked);
  const canRotate = rotatableCards.length > 0;
  const currentRotation = Math.round(rotatableCards[0]?.rotation ?? 0);
  const multiSelected = selectedCardIds.length >= 2;

  const normalizeDeg = (deg: number) => {
    let d = (((deg + 180) % 360) + 360) % 360 - 180;
    if (d === -180) d = 180;
    return Object.is(d, -0) ? 0 : d;
  };

  const applyRotationToSelected = (nextDeg: number, record = true) => {
    const clean = normalizeDeg(nextDeg);
    const patches: Record<string, Partial<CardItem>> = {};
    for (const c of rotatableCards) {
      patches[c.id] = { rotation: clean };
    }
    updateCardsBatch(patches, record);
  };

  const stepRotationSelected = (delta: number) => {
    const patches: Record<string, Partial<CardItem>> = {};
    for (const c of rotatableCards) {
      patches[c.id] = { rotation: normalizeDeg((c.rotation ?? 0) + delta) };
    }
    updateCardsBatch(patches, true);
  };

  // Tags shared by all selected cards (or attached to first card when 1 selected)
  const sharedTagIds =
    selectedCards.length === 0
      ? []
      : (workspace.tags ?? [])
          .filter((t) => selectedCards.every((c) => c.tagIds?.includes(t.id)))
          .map((t) => t.id);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          onPointerDown={(e) => e.stopPropagation()}
          className="no-print fixed top-18 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2 font-sf-compact max-w-[94vw]"
        >
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_8px_32px_rgba(0,0,0,0.1)] max-w-full overflow-x-auto atelier-scroll">
            {/* 1. Count */}
            <span className="px-2.5 font-sf-rounded text-[11.5px] font-medium text-[#6E6E73] dark:text-[#98989D] tabular-nums whitespace-nowrap">
              {selectedCardIds.length === 1
                ? firstCard?.type === 'board'
                  ? 'Sub-board'
                  : firstCard?.type
                  ? `${firstCard.type.charAt(0).toUpperCase()}${firstCard.type.slice(1)}`
                  : '1 selected'
                : `${selectedCardIds.length} selected`}
            </span>

            {/* 2. Color & Saved Tags */}
            <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.12] shrink-0" />
            <button
              type="button"
              title="Color Component"
              onClick={() => setPopover((p) => (p === 'color' ? null : 'color'))}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                popover === 'color'
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                  : 'text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.09]'
              }`}
            >
              <SFPaintPalette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Color</span>
            </button>

            <button
              type="button"
              title="Saved Tags Across Spaces"
              onClick={() => setPopover((p) => (p === 'tags' ? null : 'tags'))}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                popover === 'tags'
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                  : 'text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.09]'
              }`}
            >
              <SFTag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                Tags{sharedTagIds.length > 0 ? ` (${sharedTagIds.length})` : ''}
              </span>
            </button>

            {canRotate && (
              <button
                type="button"
                title="Rotate Selection"
                onClick={() => setPopover((p) => (p === 'rotate' ? null : 'rotate'))}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                  popover === 'rotate'
                    ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                    : 'text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.09]'
                }`}
              >
                <SFRotateCW className="w-3.5 h-3.5" />
                <span className="hidden sm:inline tabular-nums">
                  {currentRotation !== 0 ? `${currentRotation}°` : 'Rotate'}
                </span>
              </button>
            )}

            {/* 3. Alignment (Multi-select) */}
            {multiSelected && (
              <>
                <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.12] shrink-0" />
                <button
                  type="button"
                  title="Align Left"
                  onClick={() => alignCards(selectedCardIds, 'left')}
                  className="p-1.5 rounded-full text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.09] transition-colors"
                >
                  <SFAlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Align Horizontal Center"
                  onClick={() => alignCards(selectedCardIds, 'center-h')}
                  className="p-1.5 rounded-full text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.09] transition-colors"
                >
                  <SFAlignCenterH className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Align Top"
                  onClick={() => alignCards(selectedCardIds, 'top')}
                  className="p-1.5 rounded-full text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.09] transition-colors"
                >
                  <SFAlignTop className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {/* 4. Layer Order (Front, Forward, Backward, Back) */}
            <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.12] shrink-0" />

            <button
              type="button"
              title="Bring to Front (⌘⇧])"
              onClick={() => reorderZIndex(selectedCardIds, 'front')}
              className="p-1.5 rounded-full text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.09] transition-colors"
            >
              <SFBringToFront className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              title="Bring Forward (⌘])"
              onClick={() => reorderZIndex(selectedCardIds, 'forward')}
              className="p-1.5 rounded-full text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.09] transition-colors"
            >
              <SFChevronUp className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              title="Send Backward (⌘[)"
              onClick={() => reorderZIndex(selectedCardIds, 'backward')}
              className="p-1.5 rounded-full text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.09] transition-colors"
            >
              <SFChevronDown className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              title="Send to Back (⌘⇧[)"
              onClick={() => reorderZIndex(selectedCardIds, 'back')}
              className="p-1.5 rounded-full text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.09] transition-colors"
            >
              <SFSendToBack className="w-3.5 h-3.5" />
            </button>

            {/* 5. Actions (Duplicate, Lock, Export, Delete) */}
            <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.12] shrink-0" />

            <button
              type="button"
              title="Duplicate (⌘D)"
              onClick={() => duplicateCards(selectedCardIds)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.09] transition-colors whitespace-nowrap"
            >
              <SFCopy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Duplicate</span>
            </button>

            <button
              type="button"
              title={allLocked ? 'Unlock position' : 'Lock position'}
              onClick={() => {
                for (const id of selectedCardIds) {
                  updateCard(id, { locked: !allLocked }, true);
                }
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                allLocked
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                  : 'text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.09]'
              }`}
            >
              {allLocked ? <SFUnlock className="w-3.5 h-3.5" /> : <SFLock className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{allLocked ? 'Unlock' : 'Lock'}</span>
            </button>

            {onExportSelected && (
              <button
                type="button"
                title="Export Selected"
                onClick={onExportSelected}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.09] transition-colors whitespace-nowrap"
              >
                <SFDownload className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            )}

            <button
              type="button"
              title="Delete (Del)"
              onClick={() => deleteCards(selectedCardIds)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium text-[#FF3B30] dark:text-[#FF453A] hover:bg-[#FF3B30]/10 transition-colors whitespace-nowrap"
            >
              <SFTrash className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          </div>

          {/* Unclipped Floating Popover for Component Color, Saved Tags, or Rotation */}
          {popover && (
            <div className="w-72 p-3.5 rounded-2xl bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_18px_48px_rgba(0,0,0,0.18)]">
              {popover === 'color' ? (
                <ComponentColorPanel cards={selectedCards} />
              ) : popover === 'tags' ? (
                <TagPickerPanel
                  selectedTagIds={sharedTagIds}
                  onToggleTag={(tagId) => toggleCardTag(selectedCardIds, tagId)}
                />
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-sf-compact text-[11.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      Rotation
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-sf-mono text-[11.5px] font-semibold tabular-nums text-[#007AFF] dark:text-[#0A84FF]">
                        {currentRotation}°
                      </span>
                      {currentRotation !== 0 && (
                        <button
                          type="button"
                          onClick={() => applyRotationToSelected(0, true)}
                          className="px-2 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] font-sf-compact text-[10.5px] font-medium text-[#6E6E73] dark:text-[#AEAEB2]"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={currentRotation}
                    onPointerDown={() => pushUndoSnapshot(workspace)}
                    onChange={(e) => applyRotationToSelected(Number(e.target.value), false)}
                    className="w-full accent-[#007AFF] dark:accent-[#0A84FF] cursor-pointer"
                  />

                  <div className="grid grid-cols-5 gap-1">
                    <button
                      type="button"
                      onClick={() => stepRotationSelected(-90)}
                      className="py-1 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] font-sf-mono text-[11px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-0.5"
                    >
                      <SFRotateCCW className="w-2.5 h-2.5" />
                      90°
                    </button>
                    <button
                      type="button"
                      onClick={() => stepRotationSelected(-15)}
                      className="py-1 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] font-sf-mono text-[11px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]"
                    >
                      -15°
                    </button>
                    <button
                      type="button"
                      onClick={() => applyRotationToSelected(0, true)}
                      className="py-1 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] font-sf-mono text-[11px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]"
                    >
                      0°
                    </button>
                    <button
                      type="button"
                      onClick={() => stepRotationSelected(15)}
                      className="py-1 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] font-sf-mono text-[11px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]"
                    >
                      +15°
                    </button>
                    <button
                      type="button"
                      onClick={() => stepRotationSelected(90)}
                      className="py-1 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] font-sf-mono text-[11px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-0.5"
                    >
                      +90°
                      <SFRotateCW className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
