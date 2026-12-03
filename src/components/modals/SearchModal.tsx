import React, { useEffect, useMemo, useState } from 'react';
import { SFReturn, SFSearch, SFX } from '../icons/AppleIcons';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace } from '../../store/workspaceStore';
import { SearchResultItem } from '../../types/workspace';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onJumpToResult: (item: SearchResultItem) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ open, onClose, onJumpToResult }) => {
  const { searchWorkspace } = useWorkspace();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
    }
  }, [open]);

  const results = useMemo(() => {
    if (!open) return [];
    return searchWorkspace(query);
  }, [open, query, searchWorkspace]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onPointerDown={onClose}
          className="no-print fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex items-start justify-center pt-[14vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onPointerDown={(e) => e.stopPropagation()}
            className="font-sf-pro w-full max-w-xl rounded-2xl bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_24px_64px_rgba(0,0,0,0.24)] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08]">
              <SFSearch className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
              <input
                type="text"
                dir="auto"
                spellCheck
                autoFocus
                value={query}
                placeholder="Search notes, tasks, tags, palettes, links, or nested boards…"
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onClose();
                  else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIdx((i) => Math.min(results.length - 1, i + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIdx((i) => Math.max(0, i - 1));
                  } else if (e.key === 'Enter' && results[activeIdx]) {
                    e.preventDefault();
                    onJumpToResult(results[activeIdx]);
                    onClose();
                  }
                }}
                className="font-sf-pro flex-1 bg-transparent text-[14.5px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors"
              >
                <SFX className="w-4 h-4" />
              </button>
            </div>

            <div className="atelier-scroll max-h-[52vh] overflow-y-auto divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {results.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[#8E8E93]">
                  No matching cards or boards found.
                </div>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={`${item.boardId}-${item.cardId}`}
                    type="button"
                    onClick={() => {
                      onJumpToResult(item);
                      onClose();
                    }}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                      idx === activeIdx
                        ? 'bg-[#007AFF]/10 dark:bg-[#0A84FF]/20'
                        : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span dir="auto" className="font-sf-pro text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                          {item.title}
                        </span>
                        <span className="font-sf-mono text-[11px] text-[#6E6E73] dark:text-[#98989D] shrink-0">
                          {item.cardType}
                        </span>
                      </div>
                      <p dir="auto" className="font-sf-compact text-[11.5px] text-[#6E6E73] dark:text-[#98989D] truncate mt-0.5">
                        {item.breadcrumb}
                      </p>
                    </div>
                    <SFReturn className={`w-3.5 h-3.5 shrink-0 ${idx === activeIdx ? 'text-[#007AFF] dark:text-[#0A84FF]' : 'text-[#8E8E93]'}`} />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

