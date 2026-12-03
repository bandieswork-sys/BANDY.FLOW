import React, { useMemo, useState } from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { SmartInput } from '../common/SmartInputs';
import {
  SFBook,
  SFCamera,
  SFChevronRight,
  SFCompass,
  SFFolder,
  SFLayers,
  SFPaintPalette,
  SFTextFormat,
} from '../icons/AppleIcons';

interface BoardCardProps {
  card: CardItem;
  isSelected: boolean;
}

const BOARD_ICONS = [
  { id: 'layers', Icon: SFLayers },
  { id: 'palette', Icon: SFPaintPalette },
  { id: 'type', Icon: SFTextFormat },
  { id: 'camera', Icon: SFCamera },
  { id: 'compass', Icon: SFCompass },
  { id: 'folder', Icon: SFFolder },
  { id: 'book', Icon: SFBook },
];

const COVER_COLORS = ['#1C1C1E', '#007AFF', '#5856D6', '#34C759', '#FF9500', '#FF2D55'];

export const BoardCard: React.FC<BoardCardProps> = ({ card, isSelected }) => {
  const { workspace, updateCard, navigateToBoard, isReadOnly } = useWorkspace();
  const [showStyleMenu, setShowStyleMenu] = useState(false);

  const targetBoard = card.targetBoardId ? workspace.boards[card.targetBoardId] : undefined;
  const childCount = useMemo(() => {
    if (!card.targetBoardId) return 0;
    return Object.values(workspace.cards).filter((c) => c.boardId === card.targetBoardId).length;
  }, [workspace.cards, card.targetBoardId]);

  const IconComp = BOARD_ICONS.find((b) => b.id === card.boardIcon)?.Icon ?? SFLayers;

  const openSubBoard = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (card.targetBoardId && workspace.boards[card.targetBoardId]) {
      navigateToBoard(card.targetBoardId);
    }
  };

  return (
    <div
      onDoubleClick={openSubBoard}
      className="w-full h-full flex items-center gap-3.5 p-3.5 rounded-[20px] cursor-pointer group relative font-sf-pro"
    >
      {/* Thumbnail / Cover Tile */}
      <div
        className="w-14 h-14 rounded-xl shrink-0 overflow-hidden flex items-center justify-center relative ring-1 ring-inset ring-black/[0.08] dark:ring-white/[0.1]"
        style={{ backgroundColor: card.accentColor || card.coverColor || '#1C1C1E' }}
      >
        {card.coverImage ? (
          <>
            <img
              src={card.coverImage}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
              <IconComp className="w-5 h-5 text-white drop-shadow-sm" />
            </div>
          </>
        ) : (
          <IconComp className="w-5 h-5 text-white" />
        )}
      </div>

      {/* Board Title & Meta */}
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <SmartInput
          type="text"
          dir="auto"
          value={card.title ?? targetBoard?.title ?? 'Sub-Board'}
          readOnly={isReadOnly}
          onPointerDown={(e) => {
            if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          onChange={(e) => updateCard(card.id, { title: e.target.value }, false)}
          onBlur={(e) => updateCard(card.id, { title: e.target.value }, true)}
          className="w-full bg-transparent font-sf-pro text-[14px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none truncate"
        />
        <div className="font-sf-compact text-[11.5px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 tabular-nums whitespace-nowrap truncate">
          {childCount} items · Open board
        </div>
      </div>

      {/* Quick Open & Customize */}
      <div onPointerDown={(e) => e.stopPropagation()} className="flex items-center gap-0.5 shrink-0">
        {!isReadOnly && isSelected && (
          <button
            type="button"
            title="Customize board icon & cover"
            onClick={() => setShowStyleMenu((v) => !v)}
            className="p-1.5 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors"
          >
            <SFPaintPalette className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          title="Open sub-board"
          onClick={openSubBoard}
          className="p-1.5 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] group-hover:text-[#007AFF] dark:group-hover:text-[#0A84FF] transition-colors"
        >
          <SFChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Icon & Cover Color Popover */}
      {showStyleMenu && !isReadOnly && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute right-2 top-full mt-1.5 z-40 p-3 rounded-2xl bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_16px_40px_rgba(0,0,0,0.16)] w-52 space-y-2.5"
        >
          <div>
            <p className="font-sf-compact text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5">
              Icon
            </p>
            <div className="flex items-center gap-1 flex-wrap">
              {BOARD_ICONS.map(({ id, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateCard(card.id, { boardIcon: id }, true)}
                  className={`p-1.5 rounded-lg transition-colors ${
                    card.boardIcon === id
                      ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                      : 'hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="font-sf-compact text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5">
              Cover Color
            </p>
            <div className="flex items-center gap-1.5">
              {COVER_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => updateCard(card.id, { coverColor: col }, true)}
                  className={`w-5 h-5 rounded-full border border-black/15 ${
                    card.coverColor === col ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]' : ''
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
