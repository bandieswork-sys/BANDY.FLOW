import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace } from '../../store/workspaceStore';
import { getCardCanvasRect } from '../../utils/geometry';
import { SFChevronLeft, SFChevronRight, SFX } from '../icons/AppleIcons';

interface PresentationBarProps {
  onFocusCard: (cardId: string) => void;
}

export const PresentationBar: React.FC<PresentationBarProps> = ({ onFocusCard }) => {
  const {
    activeBoard,
    boardCards,
    workspace,
    presentationMode,
    setPresentationMode,
    setHighlightedCardId,
  } = useWorkspace();
  const [slideIdx, setSlideIdx] = useState(0);

  const stops = useMemo(() => {
    const zones = boardCards
      .filter((c) => c.type === 'section' || c.type === 'column' || c.type === 'board')
      .sort((a, b) => {
        const ra = getCardCanvasRect(a, workspace.cards);
        const rb = getCardCanvasRect(b, workspace.cards);
        return ra.x - rb.x || ra.y - rb.y;
      });
    if (zones.length > 0) return zones;
    return boardCards.filter((c) => !c.parentColumnId);
  }, [boardCards, workspace.cards]);

  const current = stops[slideIdx];

  const goTo = (nextIdx: number) => {
    if (stops.length === 0) return;
    const wrapped = (nextIdx + stops.length) % stops.length;
    setSlideIdx(wrapped);
    const target = stops[wrapped];
    setHighlightedCardId(target.id);
    onFocusCard(target.id);
  };

  return (
    <AnimatePresence>
      {presentationMode && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2 rounded-full bg-white/80 dark:bg-[#1C1C1E]/85 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_14px_40px_rgba(0,0,0,0.14)] font-sf-pro"
        >
          <div className="font-sf-pro text-[12.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] pr-3 border-r border-black/[0.08] dark:border-white/[0.1]">
            {activeBoard.title}
          </div>

          {stops.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => goTo(slideIdx - 1)}
                className="p-1.5 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
              >
                <SFChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-sf-compact text-[12px] text-[#6E6E73] dark:text-[#98989D] min-w-[140px] text-center truncate tabular-nums">
                {current?.title || current?.type} ({slideIdx + 1}/{stops.length})
              </span>
              <button
                type="button"
                onClick={() => goTo(slideIdx + 1)}
                className="p-1.5 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#E5E5EA] transition-colors"
              >
                <SFChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setHighlightedCardId(null);
              setPresentationMode(false);
            }}
            className="ml-1 flex items-center gap-1 px-3 py-1 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white font-sf-rounded text-[11.5px] font-semibold hover:opacity-90 transition-opacity"
          >
            <SFX className="w-3.5 h-3.5" />
            Exit
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

