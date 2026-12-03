import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace } from '../../store/workspaceStore';
import { BoardBgStyle, CardType, ToolMode } from '../../types/workspace';
import {
  SFArrowUpRight,
  SFBubbleLeft,
  SFChecklist,
  SFColumns,
  SFCursorArrow,
  SFDocWaveform,
  SFFolder,
  SFHandRaised,
  SFLink,
  SFNoteText,
  SFPaintbrush,
  SFPaintPalette,
  SFPhoto,
  SFSquareDashed,
} from '../icons/AppleIcons';

interface LeftDockProps {
  onQuickAdd: (type: CardType) => void;
}

interface DockToolItem {
  id: string;
  kind: 'mode' | 'card';
  mode?: ToolMode;
  cardType?: CardType;
  label: string;
  shortcut?: string;
  title: string;
  Icon: React.FC<{ className?: string }>;
  groupEnd?: boolean;
}

const ORDERED_TOOLS: DockToolItem[] = [
  // 1. Cursor & Flow
  {
    id: 'mode-select',
    kind: 'mode',
    mode: 'select',
    label: 'Select',
    shortcut: 'V',
    title: 'Select & Move (V)',
    Icon: SFCursorArrow,
  },
  {
    id: 'mode-hand',
    kind: 'mode',
    mode: 'hand',
    label: 'Pan',
    shortcut: 'H',
    title: 'Pan Canvas (H or Space)',
    Icon: SFHandRaised,
  },
  {
    id: 'mode-arrow',
    kind: 'mode',
    mode: 'arrow',
    label: 'Arrow',
    shortcut: 'L',
    title: 'Draw Arrow Connection (L)',
    Icon: SFArrowUpRight,
    groupEnd: true,
  },

  // 2. Writing & Planning
  {
    id: 'card-note',
    kind: 'card',
    cardType: 'note',
    label: 'Note',
    shortcut: 'N',
    title: 'Note (N) — Drag or click to add',
    Icon: SFNoteText,
  },
  {
    id: 'card-todo',
    kind: 'card',
    cardType: 'todo',
    label: 'To-do',
    shortcut: 'T',
    title: 'To-do list (T) — Drag or click to add',
    Icon: SFChecklist,
  },
  {
    id: 'card-comment',
    kind: 'card',
    cardType: 'comment',
    label: 'Comment',
    title: 'Comment / Sticky — Drag or click to add',
    Icon: SFBubbleLeft,
    groupEnd: true,
  },

  // 3. Media & References
  {
    id: 'card-image',
    kind: 'card',
    cardType: 'image',
    label: 'Image',
    title: 'Image — Drag or click to add',
    Icon: SFPhoto,
  },
  {
    id: 'card-link',
    kind: 'card',
    cardType: 'link',
    label: 'Link',
    title: 'Link / Embed — Drag or click to add',
    Icon: SFLink,
  },
  {
    id: 'card-file',
    kind: 'card',
    cardType: 'file',
    label: 'File',
    title: 'File / Audio — Drag or click to add',
    Icon: SFDocWaveform,
  },
  {
    id: 'card-swatch',
    kind: 'card',
    cardType: 'swatch',
    label: 'Color',
    title: 'Color Swatch — Drag or click to add',
    Icon: SFPaintPalette,
    groupEnd: true,
  },

  // 4. Structure & Hierarchy
  {
    id: 'card-column',
    kind: 'card',
    cardType: 'column',
    label: 'Column',
    shortcut: 'C',
    title: 'Column (C) — Drag or click to add',
    Icon: SFColumns,
  },
  {
    id: 'card-section',
    kind: 'card',
    cardType: 'section',
    label: 'Section',
    title: 'Section Frame — Drag or click to add',
    Icon: SFSquareDashed,
  },
  {
    id: 'card-board',
    kind: 'card',
    cardType: 'board',
    label: 'Board',
    title: 'Nested Sub-Board — Drag or click to add',
    Icon: SFFolder,
    groupEnd: true,
  },
];

const BOARD_TINTS: { id: BoardBgStyle; label: string; color: string }[] = [
  { id: 'warm', label: 'Apple Gray', color: '#F5F5F7' },
  { id: 'white', label: 'Pure White', color: '#FFFFFF' },
  { id: 'stone', label: 'Cool Gray', color: '#EFEFF4' },
  { id: 'sage', label: 'Soft Mint', color: '#EDF6EF' },
  { id: 'slate', label: 'Ice Blue', color: '#EDF4FC' },
];

export const LeftDock: React.FC<LeftDockProps> = ({ onQuickAdd }) => {
  const { toolMode, setToolMode, activeBoard, updateBoardSettings, isReadOnly, presentationMode } =
    useWorkspace();
  const [showStyleMenu, setShowStyleMenu] = useState(false);
  const [activeCardToolId, setActiveCardToolId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (presentationMode || isReadOnly) return null;

  const triggerCardTool = (toolId: string, cardType: CardType) => {
    setShowStyleMenu(false);
    setToolMode('select');
    setActiveCardToolId(toolId);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setActiveCardToolId(null), 900);
    onQuickAdd(cardType);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      onPointerDown={(e) => e.stopPropagation()}
      className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-24px)] select-none"
    >
      {/* Upward Board Style Popover */}
      <AnimatePresence>
        {showStyleMenu && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 bottom-full mb-3 p-3.5 rounded-2xl bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_16px_40px_rgba(0,0,0,0.16)] w-60 font-sf-pro"
          >
            <p className="font-sf-compact text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-2">
              Canvas surface
            </p>
            <div className="space-y-1">
              {BOARD_TINTS.map((t) => {
                const selected = activeBoard.background === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      updateBoardSettings({ background: t.id });
                      setShowStyleMenu(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between text-[12.5px] font-sf-compact transition-colors ${
                      selected
                        ? 'bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F] font-medium'
                        : 'text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{ backgroundColor: t.color }}
                      />
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Apple Vibrancy Floating Dock (monochrome tool buttons) */}
      <nav
        aria-label="Workspace tools"
        className="flex items-center gap-1.5 px-3 py-2 rounded-[22px] bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_14px_44px_rgba(0,0,0,0.13)] overflow-x-auto atelier-scroll"
      >
        {ORDERED_TOOLS.map((tool) => {
          const isActive =
            (tool.kind === 'mode' && tool.mode === toolMode && !activeCardToolId && !showStyleMenu) ||
            (tool.kind === 'card' && activeCardToolId === tool.id);
          const Icon = tool.Icon;

          return (
            <React.Fragment key={tool.id}>
              <button
                type="button"
                draggable={tool.kind === 'card'}
                onDragStart={(e) => {
                  if (tool.kind === 'card' && tool.cardType) {
                    e.dataTransfer.setData('application/x-atelier-card', tool.cardType);
                    e.dataTransfer.effectAllowed = 'copy';
                  }
                }}
                onClick={() => {
                  if (tool.kind === 'mode' && tool.mode) {
                    setActiveCardToolId(null);
                    setShowStyleMenu(false);
                    setToolMode(tool.mode);
                  } else if (tool.kind === 'card' && tool.cardType) {
                    triggerCardTool(tool.id, tool.cardType);
                  }
                }}
                title={tool.title}
                className={`min-w-[60px] px-2 py-2 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all duration-150 hover:-translate-y-0.5 active:scale-95 shrink-0 ${
                  tool.kind === 'card' ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                } ${
                  isActive
                    ? 'bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F] shadow-xs'
                    : 'bg-transparent text-[#6E6E73] dark:text-[#98989D] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-[#1D1D1F] dark:hover:text-white'
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                    isActive
                      ? 'text-current'
                      : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-current'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <span className="font-sf-compact text-[11.5px] font-medium whitespace-nowrap leading-none">
                  {tool.label}
                </span>
              </button>

              {tool.groupEnd && (
                <div className="w-px h-9 bg-black/[0.08] dark:bg-white/[0.1] mx-1 shrink-0" />
              )}
            </React.Fragment>
          );
        })}

        {/* 5. Canvas Appearance */}
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.12 }}
          onClick={() => {
            setActiveCardToolId(null);
            setShowStyleMenu((v) => !v);
          }}
          title="Change board surface style"
          className={`min-w-[60px] px-2 py-2 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-colors shrink-0 ${
            showStyleMenu
              ? 'bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F] shadow-xs'
              : 'bg-transparent text-[#6E6E73] dark:text-[#98989D] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-[#1D1D1F] dark:hover:text-white'
          }`}
        >
          <span
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
              showStyleMenu ? 'text-current' : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-current'
            }`}
          >
            <SFPaintbrush className="w-[18px] h-[18px]" />
          </span>
          <span className="font-sf-compact text-[11.5px] font-medium whitespace-nowrap leading-none">
            Style
          </span>
        </motion.button>
      </nav>
    </motion.div>
  );
};
