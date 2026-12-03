import React from 'react';
import { SFX } from '../icons/AppleIcons';
import { AnimatePresence, motion } from 'motion/react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: { keys: string; desc: string }[] = [
  { keys: 'V', desc: 'Select & move tool' },
  { keys: 'H', desc: 'Hand / pan canvas tool' },
  { keys: 'L', desc: 'Line / smart arrow tool' },
  { keys: 'N', desc: 'Add Note card at center' },
  { keys: 'T', desc: 'Add To-Do checklist card' },
  { keys: 'C', desc: 'Add Column container' },
  { keys: 'Space + Drag', desc: 'Hold to pan canvas temporarily' },
  { keys: 'Ctrl / ⌘ / Alt + Wheel', desc: 'Fast zoom toward cursor' },
  { keys: '+ / - / 0', desc: 'Zoom in, zoom out, or reset 100%' },
  { keys: 'Double-Click Canvas', desc: 'Spawn quick Note card at cursor' },
  { keys: 'Delete / Backspace', desc: 'Remove selected cards or arrow' },
  { keys: 'Ctrl / ⌘ + D', desc: 'Duplicate selected cards' },
  { keys: 'Ctrl / ⌘ + A', desc: 'Select all cards on board' },
  { keys: 'Ctrl / ⌘ + Z', desc: 'Undo last action' },
  { keys: 'Ctrl / ⌘ + Shift + Z', desc: 'Redo action' },
  { keys: 'Ctrl / ⌘ + ] / [', desc: 'Bring forward / Send backward' },
  { keys: 'Ctrl / ⌘ + Shift + ] / [', desc: 'Bring to front / Send to back' },
  { keys: 'Ctrl / ⌘ + E', desc: 'Open Export panel' },
  { keys: 'Ctrl / ⌘ + K', desc: 'Open global search' },
  { keys: '?', desc: 'Show keyboard shortcuts' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onPointerDown={onClose}
          className="no-print fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onPointerDown={(e) => e.stopPropagation()}
            className="font-sf-pro w-full max-w-lg rounded-2xl bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_24px_64px_rgba(0,0,0,0.24)] overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08]">
              <h2 className="font-sf-pro text-[15px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                Keyboard Shortcuts
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors"
              >
                <SFX className="w-4 h-4" />
              </button>
            </div>

            <div className="atelier-scroll max-h-[68vh] overflow-y-auto px-5 py-3 divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {SHORTCUTS.map((s) => (
                <div key={s.keys} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="font-sf-pro text-[13px] text-[#3A3A3C] dark:text-[#D1D1D6]">{s.desc}</span>
                  <kbd className="px-2.5 py-0.5 rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-black/[0.08] dark:border-white/[0.1] font-sf-mono text-[11px] text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-nowrap shrink-0">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

