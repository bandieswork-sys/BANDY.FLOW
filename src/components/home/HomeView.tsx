import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { SPACE_CATALOG, SpaceCatalogItem } from '../../data/spaceTemplates';
import { useWorkspace } from '../../store/workspaceStore';
import { Board, CardItem, SpaceKind } from '../../types/workspace';
import { normalizeHex } from '../../utils/color';
import { parseImportedWorkspaceJson } from '../../utils/export';
import { ColorPickerPopover } from '../common/ColorPicker';
import { SmartInput } from '../common/SmartInputs';
import { CloudSyncButton } from '../common/CloudSyncButton';
import { TagBadgesRow, TagPickerPanel } from '../common/TagAndColorControls';
import {
  SFArrowUpRight,
  SFChevronLeft,
  SFChevronRight,
  SFDownload,
  SFFolder,
  SFLink,
  SFMoon,
  SFPlus,
  SFSearch,
  SFSun,
  SFTag,
  SFTrash,
  SFUpload,
  SFX,
} from '../icons/AppleIcons';

interface HomeViewProps {
  onOpenSearch: () => void;
  onOpenExport: () => void;
  onJumpToCard: (boardId: string, cardId: string) => void;
}

const KIND_LABELS: Record<SpaceKind, string> = {
  moodboard: 'Moodboard',
  charts: 'Charts & Flows',
  kanban: 'Sprint Board',
  research: 'Media Archive',
  blank: 'Blank Canvas',
};

type SpaceFilter = 'all' | 'moodboard' | 'charts' | 'workflows';

function formatRelativeDate(ts: number): string {
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 2) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getCardDisplayName(card: CardItem): string {
  const raw = card.title || card.caption || card.fileName || card.author || card.description || card.commentText;
  if (raw && raw.trim()) return raw.trim().slice(0, 46);
  return `${card.type.charAt(0).toUpperCase()}${card.type.slice(1)}`;
}

const TemplateSquircleCard: React.FC<{
  tpl: SpaceCatalogItem;
  onCreate: (kind: SpaceKind) => void;
}> = ({ tpl, onCreate }) => {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      onClick={() => onCreate(tpl.kind)}
      className="group w-full md:h-full min-h-[144px] sm:min-h-[195px] md:min-h-[205px] rounded-[24px] sm:rounded-[32px] bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-[0_4px_22px_rgba(0,0,0,0.035)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:border-[#007AFF]/60 dark:hover:border-white/[0.2] text-left flex items-stretch justify-between gap-3.5 sm:gap-4 p-4 sm:p-5 transition-colors overflow-hidden"
    >
      {/* Left Typography */}
      <div className="flex-1 min-w-0 px-1 sm:px-2 py-0.5 sm:py-2 flex flex-col justify-between">
        <div className="min-w-0">
          <h3 className="font-sf-pro text-[16px] sm:text-[18px] md:text-[20px] font-medium tracking-[-0.02em] leading-[1.2] text-[#1D1D1F] dark:text-[#F5F5F7] line-clamp-2 sm:truncate">
            {tpl.title}
          </h3>
          <p className="mt-1.5 sm:mt-2 font-sf-pro text-[12.5px] sm:text-[13.5px] text-[#6E6E73] dark:text-[#8E8E93] line-clamp-2 sm:line-clamp-3 leading-[1.45] sm:leading-[1.5]">
            {tpl.subtitle}
          </p>
          <p className="hidden sm:block mt-2.5 font-sf-compact text-[12px] text-[#8E8E93] dark:text-[#636366] truncate">
            {tpl.highlights.join(' · ')}
          </p>
        </div>

        <div className="flex items-center gap-1.5 font-sf-compact text-[12px] sm:text-[12.5px] font-semibold text-[#007AFF] dark:text-[#0A84FF] whitespace-nowrap pt-2">
          <SFPlus className="w-4 h-4" />
          <span>New space</span>
        </div>
      </div>

      {/* Right Feathered Squircle Preview */}
      <div className="w-[104px] sm:w-[44%] sm:max-w-[225px] min-h-[112px] sm:min-h-0 h-auto sm:h-full rounded-[20px] sm:rounded-[28px] overflow-hidden relative shrink-0 bg-[#E9E9EE] dark:bg-[#070B13] flex items-center justify-center">
        {tpl.kind === 'moodboard' ? (
          <img
            src="/src/assets/images/moodboard_ceramic_vessel_1796216787762.jpg"
            alt={tpl.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
          />
        ) : tpl.kind === 'charts' ? (
          <div className="w-full h-full bg-gradient-to-br from-[#EAF2FF] via-[#DCE9FF] to-[#CADDFC] dark:from-[#0C1D3A] dark:via-[#071225] dark:to-[#040811] flex items-center justify-center p-2.5 sm:p-3">
            <svg viewBox="0 0 140 100" className="w-full h-full">
              <path
                d="M 28 50 L 56 50 M 84 50 L 110 30 M 84 50 L 110 70"
                className="stroke-[#007AFF] dark:stroke-[#388BFF]"
                strokeWidth="2"
                fill="none"
              />
              <rect x="10" y="38" width="24" height="24" rx="7" className="fill-white/90 dark:fill-white/15" />
              <rect x="54" y="34" width="32" height="32" rx="10" className="fill-[#007AFF] dark:fill-[#0A84FF]" />
              <rect x="106" y="18" width="24" height="22" rx="6" className="fill-white/85 dark:fill-white/15" />
              <rect x="106" y="60" width="24" height="22" rx="6" className="fill-white/75 dark:fill-white/10" />
            </svg>
          </div>
        ) : tpl.kind === 'kanban' ? (
          <div className="w-full h-full bg-gradient-to-br from-[#F2F2F7] via-[#E5E5EE] to-[#D8D8E4] dark:from-[#151821] dark:via-[#0D1018] dark:to-[#07090E] flex items-center justify-center gap-1 sm:gap-1.5 p-2 sm:p-3.5">
            <div className="flex-1 h-14 sm:h-16 rounded-md sm:rounded-lg bg-white/85 dark:bg-white/[0.08] p-1 sm:p-1.5 flex flex-col gap-1">
              <span className="w-3 sm:w-4 h-1 rounded-full bg-[#8E8E93]/60" />
              <span className="w-full h-3 sm:h-4 rounded bg-black/[0.06] dark:bg-white/[0.08]" />
              <span className="w-full h-3 sm:h-4 rounded bg-black/[0.04] dark:bg-white/[0.05]" />
            </div>
            <div className="flex-1 h-14 sm:h-16 rounded-md sm:rounded-lg bg-white/85 dark:bg-white/[0.08] p-1 sm:p-1.5 flex flex-col gap-1">
              <span className="w-3 sm:w-4 h-1 rounded-full bg-[#007AFF]" />
              <span className="w-full h-5 sm:h-6 rounded bg-[#007AFF]/15 dark:bg-[#0A84FF]/25" />
            </div>
            <div className="flex-1 h-14 sm:h-16 rounded-md sm:rounded-lg bg-white/85 dark:bg-white/[0.08] p-1 sm:p-1.5 flex flex-col gap-1">
              <span className="w-3 sm:w-4 h-1 rounded-full bg-[#34C759]" />
              <span className="w-full h-3 sm:h-4 rounded bg-black/[0.05] dark:bg-white/[0.07]" />
            </div>
          </div>
        ) : tpl.kind === 'research' ? (
          <div className="w-full h-full bg-gradient-to-br from-[#EDF2FF] via-[#E1E8FA] to-[#D0DBF5] dark:from-[#0E1B33] dark:via-[#091224] dark:to-[#050810] flex flex-col items-center justify-center gap-2 p-2.5 sm:p-3">
            <SFLink className="w-5 h-5 sm:w-6 sm:h-6 text-[#007AFF] dark:text-[#409CFF]" />
            <div className="flex items-center gap-1">
              <span className="w-1 h-3 rounded-full bg-[#007AFF]/45 dark:bg-[#409CFF]/55" />
              <span className="w-1 h-5 rounded-full bg-[#007AFF]/70 dark:bg-[#409CFF]/80" />
              <span className="w-1 h-3.5 rounded-full bg-[#007AFF]/45 dark:bg-[#409CFF]/55" />
              <span className="w-1 h-4 rounded-full bg-[#007AFF]/60 dark:bg-[#409CFF]/70" />
            </div>
          </div>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#F3F4F8] via-[#E8EAF0] to-[#DCDFE8] dark:from-[#141720] dark:via-[#0D1017] dark:to-[#07090D] flex items-center justify-center p-2 sm:p-3">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <defs>
                <pattern id="blank-dots" width="14" height="14" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.2" className="fill-black/15 dark:fill-white/20" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#blank-dots)" rx="12" />
              <path
                d="M 50 38 V 62 M 38 50 H 62"
                className="stroke-[#007AFF] dark:stroke-[#409CFF]"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}

        {/* Feathered edge vignette */}
        <div className="pointer-events-none absolute inset-0 rounded-[20px] sm:rounded-[28px] shadow-[inset_0_0_24px_rgba(255,255,255,0.45)] dark:shadow-[inset_0_0_30px_rgba(22,22,24,0.92)] ring-1 ring-inset ring-black/[0.05] dark:ring-white/[0.06]" />
      </div>
    </motion.button>
  );
};

export const HomeView: React.FC<HomeViewProps> = ({ onOpenSearch, onOpenExport, onJumpToCard }) => {
  const {
    workspace,
    createNewSpace,
    navigateToBoard,
    deleteSpace,
    toggleTheme,
    replaceWorkspace,
    createTag,
    deleteTag,
    toggleBoardTag,
    showToast,
  } = useWorkspace();

  const [spaceTitleDraft, setSpaceTitleDraft] = useState('');
  const [spaceFilter, setSpaceFilter] = useState<SpaceFilter>('all');
  const [selectedTagId, setSelectedTagId] = useState<string | null>(null);
  const [newTagLabel, setNewTagLabel] = useState('');
  const [newTagColor, setNewTagColor] = useState('#007AFF');
  const [tagColorAnchor, setTagColorAnchor] = useState<HTMLElement | null>(null);
  const [taggingBoardId, setTaggingBoardId] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);

  const templateByKind = useMemo(() => {
    const map = new Map<SpaceKind, SpaceCatalogItem>();
    for (const item of SPACE_CATALOG) map.set(item.kind, item);
    return map;
  }, []);

  const blankTemplate = templateByKind.get('blank')!;
  const moodboardTemplate = templateByKind.get('moodboard')!;
  const bottomTemplates = useMemo(
    () =>
      (['charts', 'research', 'kanban'] as SpaceKind[])
        .map((k) => templateByKind.get(k))
        .filter((t): t is SpaceCatalogItem => Boolean(t)),
    [templateByKind]
  );

  const savedTags = workspace.tags ?? [];
  const activeSelectedTag = useMemo(
    () => (selectedTagId ? savedTags.find((t) => t.id === selectedTagId) ?? null : null),
    [savedTags, selectedTagId]
  );

  const getDescendantBoardIds = useMemo(() => {
    return (rootBoardId: string): Set<string> => {
      const relatedBoards = new Set<string>([rootBoardId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const b of Object.values(workspace.boards)) {
          if (b.parentId && relatedBoards.has(b.parentId) && !relatedBoards.has(b.id)) {
            relatedBoards.add(b.id);
            changed = true;
          }
        }
      }
      return relatedBoards;
    };
  }, [workspace.boards]);

  const getBoardBreadcrumb = useMemo(() => {
    return (boardId: string): string => {
      const names: string[] = [];
      let cur: Board | undefined = workspace.boards[boardId];
      const seen = new Set<string>();
      while (cur && !seen.has(cur.id)) {
        seen.add(cur.id);
        names.unshift(cur.title);
        cur = cur.parentId ? workspace.boards[cur.parentId] : undefined;
      }
      return names.join(' / ');
    };
  }, [workspace.boards]);

  const tagStats = useMemo(() => {
    const counts: Record<string, { boards: number; cards: number }> = {};
    for (const tag of savedTags) {
      counts[tag.id] = { boards: 0, cards: 0 };
    }
    for (const board of Object.values(workspace.boards)) {
      for (const tid of board.tagIds ?? []) {
        if (counts[tid]) counts[tid].boards += 1;
      }
    }
    for (const card of Object.values(workspace.cards)) {
      for (const tid of card.tagIds ?? []) {
        if (counts[tid]) counts[tid].cards += 1;
      }
    }
    return counts;
  }, [savedTags, workspace.boards, workspace.cards]);

  const tagMatches = useMemo(() => {
    if (!activeSelectedTag) {
      const recentCards = Object.values(workspace.cards)
        .filter((c) => (c.tagIds?.length ?? 0) > 0 && workspace.boards[c.boardId])
        .slice(0, 6);
      return {
        boards: [] as Board[],
        cards: recentCards,
      };
    }
    const matchingBoards = Object.values(workspace.boards)
      .filter((b) => b.tagIds?.includes(activeSelectedTag.id))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    const matchingCards = Object.values(workspace.cards).filter(
      (c) => c.tagIds?.includes(activeSelectedTag.id) && workspace.boards[c.boardId]
    );
    return {
      boards: matchingBoards,
      cards: matchingCards,
    };
  }, [activeSelectedTag, workspace.boards, workspace.cards]);

  const topLevelSpaces = useMemo(() => {
    let all = Object.values(workspace.boards)
      .filter((b) => b.parentId === null)
      .sort((a, b) => b.updatedAt - a.updatedAt);

    if (spaceFilter === 'moodboard') all = all.filter((b) => (b.kind ?? 'moodboard') === 'moodboard');
    else if (spaceFilter === 'charts') all = all.filter((b) => b.kind === 'charts');
    else if (spaceFilter === 'workflows') {
      all = all.filter((b) => b.kind === 'kanban' || b.kind === 'research' || b.kind === 'blank');
    }

    if (activeSelectedTag) {
      all = all.filter((root) => {
        const family = getDescendantBoardIds(root.id);
        for (const bid of family) {
          if (workspace.boards[bid]?.tagIds?.includes(activeSelectedTag.id)) return true;
        }
        return Object.values(workspace.cards).some(
          (c) => family.has(c.boardId) && c.tagIds?.includes(activeSelectedTag.id)
        );
      });
    }

    return all;
  }, [workspace.boards, workspace.cards, spaceFilter, activeSelectedTag, getDescendantBoardIds]);

  const totalSpacesCount = useMemo(
    () => Object.values(workspace.boards).filter((b) => b.parentId === null).length,
    [workspace.boards]
  );

  const getBoardStats = (rootBoardId: string) => {
    const relatedBoards = getDescendantBoardIds(rootBoardId);
    const items = Object.values(workspace.cards).filter((c) => relatedBoards.has(c.boardId)).length;
    const arrows = Object.values(workspace.connections).filter((c) => relatedBoards.has(c.boardId)).length;
    return { items, arrows };
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const restored = await parseImportedWorkspaceJson(text);
      replaceWorkspace(restored);
      showToast('Workspace restored from JSON');
    } catch {
      showToast('Invalid JSON backup file');
    }
  };

  const handleCreate = (kind: SpaceKind) => {
    createNewSpace(kind, spaceTitleDraft || undefined);
    setSpaceTitleDraft('');
  };

  const handleCreateGlobalTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTagLabel.trim();
    if (!clean) return;
    const tag = createTag(clean, newTagColor);
    setNewTagLabel('');
    setSelectedTagId(tag.id);
    showToast(`Saved tag "${tag.label}" across all spaces`);
  };

  const slideSpacesBy = (direction: -1 | 1) => {
    const el = sliderRef.current;
    if (!el) return;
    const step = Math.min(400, Math.max(290, el.clientWidth * 0.55));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const handleSliderWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = sliderRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 4) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="w-full h-full flex flex-col overflow-y-auto atelier-scroll bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] font-sf-pro"
    >
      {/* Apple Vibrancy Header */}
      <header className="sticky top-0 z-20 h-14 px-4 sm:px-7 lg:px-10 shrink-0 flex items-center justify-between gap-3 sm:gap-6 bg-[#F5F5F7]/80 dark:bg-[#000000]/80 backdrop-blur-2xl backdrop-saturate-180 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="w-7 h-7 rounded-xl bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] flex items-center justify-center font-sf-rounded text-[12px] font-bold shadow-xs">
            A
          </span>
          <span className="font-sf-pro text-[15px] font-semibold tracking-[-0.02em] whitespace-nowrap">
            Atelier
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/85 dark:bg-[#1C1C1E]/85 font-sf-compact text-[12.5px] text-[#6E6E73] dark:text-[#98989D] hover:border-black/20 dark:hover:border-white/25 transition-colors whitespace-nowrap"
          >
            <SFSearch className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Search spaces & tags</span>
            <kbd className="hidden sm:inline font-sf-mono text-[10px] px-1.5 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/85 dark:bg-[#1C1C1E]/85 font-sf-compact text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-[#2C2C2E] transition-colors whitespace-nowrap"
          >
            <SFUpload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Import</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            title="Export workspace"
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] font-sf-compact text-[12.5px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shadow-xs"
          >
            <SFDownload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportJson(f);
            }}
          />

          <button
            type="button"
            onClick={toggleTheme}
            title={workspace.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/85 dark:bg-[#1C1C1E]/85 text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.04] dark:hover:bg-[#2C2C2E] transition-colors"
          >
            {workspace.theme === 'dark' ? <SFSun className="w-4 h-4" /> : <SFMoon className="w-4 h-4" />}
          </button>

          <CloudSyncButton />
        </div>
      </header>

      {/* Main Vertical Flow: Bordered Top Templates -> Bordered Spaces Carousel -> Bordered Bottom Templates */}
      <div className="w-full md:flex-1 md:min-h-0 flex flex-col gap-4 md:gap-3 px-4 sm:px-7 lg:px-10 py-4 md:py-3 pb-8 md:pb-3">
        {/* TOP SECTION: Compact Hero + First 3 Space Templates */}
        <section className="md:flex-1 md:min-h-0 rounded-[30px] sm:rounded-[38px] border border-black/[0.08] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.055] p-3.5 sm:p-4 flex flex-col gap-3.5 md:gap-3">
          <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-sf-pro text-[19px] sm:text-[23px] font-semibold tracking-[-0.03em] leading-[1.18] sm:leading-[1.15]">
                Spatial clarity for moodboards, charts, and studio flows
              </h1>
            </div>

            <div className="w-full md:w-88 shrink-0">
              <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#161618] focus-within:border-[#007AFF] dark:focus-within:border-[#0A84FF] focus-within:ring-3 focus-within:ring-[#007AFF]/15 transition-all">
                <span className="font-sf-compact text-[11.5px] font-medium text-[#8E8E93] whitespace-nowrap shrink-0">
                  Space name
                </span>
                <span className="w-px h-3.5 bg-black/[0.08] dark:bg-white/[0.1] shrink-0" />
                <SmartInput
                  type="text"
                  dir="auto"
                  value={spaceTitleDraft}
                  onChange={(e) => setSpaceTitleDraft(e.target.value)}
                  placeholder="e.g. Brand Direction, API Flow…"
                  className="w-full min-w-0 bg-transparent font-sf-pro text-[13px] placeholder:text-[#8E8E93] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Top Row: 1. Blank Spatial Canvas -> 2. Saved Tags -> 3. Visual Moodboard */}
          <div className="md:flex-1 md:min-h-0 grid grid-cols-1 md:grid-cols-3 gap-3.5 md:gap-4 items-stretch">
            <TemplateSquircleCard tpl={blankTemplate} onCreate={handleCreate} />

            {/* Saved Tags Across All Spaces Card (Slot 2) */}
            <div className="md:h-full min-h-[176px] sm:min-h-[195px] md:min-h-[205px] rounded-[24px] sm:rounded-[32px] bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-[0_4px_22px_rgba(0,0,0,0.035)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] p-4 sm:p-5 flex flex-col justify-between gap-3 overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-2 shrink-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <SFTag className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
                  <h2 className="font-sf-pro text-[14px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                    Saved tags
                  </h2>
                  <span className="font-sf-mono text-[11px] text-[#8E8E93] tabular-nums">
                    {savedTags.length}
                  </span>
                </div>

                <form onSubmit={handleCreateGlobalTag} className="flex items-center gap-1.5 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    title="Pick tag color"
                    onClick={(e) => {
                      const target = e.currentTarget;
                      setTagColorAnchor((prev) => (prev ? null : target));
                    }}
                    className="w-6 h-6 sm:w-5 sm:h-5 rounded-md border border-black/15 dark:border-white/15 shrink-0 cursor-pointer"
                    style={{ backgroundColor: normalizeHex(newTagColor) }}
                  />
                  <ColorPickerPopover
                    anchorEl={tagColorAnchor}
                    isOpen={Boolean(tagColorAnchor)}
                    value={normalizeHex(newTagColor)}
                    title="Tag color"
                    onChange={(hex) => setNewTagColor(hex)}
                    onClose={() => setTagColorAnchor(null)}
                  />
                  <SmartInput
                    type="text"
                    dir="auto"
                    value={newTagLabel}
                    onChange={(e) => setNewTagLabel(e.target.value)}
                    placeholder="New tag…"
                    className="flex-1 min-w-0 sm:flex-none sm:w-24 px-2.5 sm:px-2 py-1.5 sm:py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.1] font-sf-compact text-[12px] sm:text-[11.5px] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF]"
                  />
                  <button
                    type="submit"
                    disabled={!newTagLabel.trim()}
                    className="px-2.5 sm:px-2 py-1.5 sm:py-1 rounded-lg bg-[#007AFF] dark:bg-[#0A84FF] text-white font-sf-compact text-[11.5px] sm:text-[11px] font-semibold disabled:opacity-40 whitespace-nowrap"
                  >
                    Add
                  </button>
                </form>
              </div>

              {/* Saved Tag Chips */}
              <div className="flex items-center flex-wrap gap-1.5 overflow-y-auto atelier-scroll max-h-[120px] md:max-h-none md:flex-1 md:min-h-0 content-start py-0.5">
                {savedTags.length === 0 ? (
                  <p className="font-sf-compact text-[11.5px] text-[#8E8E93]">
                    No tags saved yet across spaces.
                  </p>
                ) : (
                  savedTags.map((tag) => {
                    const stats = tagStats[tag.id] ?? { boards: 0, cards: 0 };
                    const total = stats.boards + stats.cards;
                    const active = selectedTagId === tag.id;
                    return (
                      <div
                        key={tag.id}
                        className={`group shrink-0 inline-flex items-center rounded-lg border transition-colors ${
                          active
                            ? 'bg-[#007AFF] dark:bg-[#0A84FF] border-[#007AFF] dark:border-[#0A84FF] text-white'
                            : 'bg-[#F5F5F7] dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[#007AFF]/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedTagId((prev) => (prev === tag.id ? null : tag.id))}
                          className="px-2 py-1 flex items-center gap-1.5 font-sf-compact text-[11.5px] font-medium whitespace-nowrap"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: tag.color }}
                          />
                          <span>{tag.label}</span>
                          <span
                            className={`font-sf-mono text-[10px] ${
                              active ? 'text-white/80' : 'text-[#8E8E93]'
                            }`}
                          >
                            {total}
                          </span>
                        </button>
                        <button
                          type="button"
                          title={`Delete tag ${tag.label}`}
                          onClick={() => {
                            if (selectedTagId === tag.id) setSelectedTagId(null);
                            deleteTag(tag.id);
                          }}
                          className={`pr-1.5 py-1 transition-opacity ${
                            active
                              ? 'text-white/80 hover:text-white'
                              : 'opacity-0 group-hover:opacity-100 text-[#8E8E93] hover:text-[#FF3B30]'
                          }`}
                        >
                          <SFTrash className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Jump-Back Strip for Tagged Spaces & Items */}
              <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                {tagMatches.boards.length === 0 && tagMatches.cards.length === 0 ? (
                  <span className="font-sf-compact text-[11px] text-[#8E8E93] truncate">
                    {activeSelectedTag
                      ? `No items tagged “${activeSelectedTag.label}” yet.`
                      : 'Select a tag to filter spaces & jump back to cards.'}
                  </span>
                ) : (
                  <>
                    {tagMatches.boards.map((board) => (
                      <button
                        key={`tag-board-${board.id}`}
                        type="button"
                        onClick={() => navigateToBoard(board.id)}
                        className="shrink-0 px-2 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#007AFF] text-left flex items-center gap-1 transition-colors"
                      >
                        <SFFolder className="w-3 h-3 text-[#007AFF] dark:text-[#0A84FF]" />
                        <span className="font-sf-compact text-[11px] font-medium max-w-[100px] truncate">
                          {board.title}
                        </span>
                      </button>
                    ))}
                    {tagMatches.cards.map((card) => (
                      <button
                        key={`tag-card-${card.id}`}
                        type="button"
                        onClick={() => onJumpToCard(card.boardId, card.id)}
                        className="shrink-0 px-2 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#007AFF] text-left flex items-center gap-1 transition-colors"
                      >
                        <span className="font-sf-compact text-[11px] font-medium max-w-[105px] truncate">
                          {getCardDisplayName(card)}
                        </span>
                        <span className="font-sf-compact text-[10px] text-[#8E8E93] max-w-[70px] truncate">
                          · {getBoardBreadcrumb(card.boardId)}
                        </span>
                        <SFArrowUpRight className="w-3 h-3 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>

            <TemplateSquircleCard tpl={moodboardTemplate} onCreate={handleCreate} />
          </div>
        </section>

        {/* CENTER SECTION: Centered Horizontal Sliding Spaces Carousel */}
        <section className="shrink-0 rounded-[28px] sm:rounded-[34px] border border-black/[0.08] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.055] py-3 sm:py-3.5 flex flex-col items-center justify-center gap-2 overflow-hidden">
          <div className="w-full px-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center justify-between sm:justify-start gap-2.5 w-full sm:w-auto">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-sf-pro text-[16px] sm:text-[17px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-nowrap">
                  Your spaces
                </h2>
                <span className="font-sf-mono text-[12px] text-[#6E6E73] dark:text-[#8E8E93] tabular-nums">
                  {topLevelSpaces.length}
                </span>
                {activeSelectedTag && (
                  <button
                    type="button"
                    onClick={() => setSelectedTagId(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] font-sf-compact text-[11.5px] font-medium hover:opacity-80 transition-opacity truncate max-w-[140px]"
                  >
                    <span className="truncate">#{activeSelectedTag.label}</span>
                    <SFX className="w-3 h-3 shrink-0" />
                  </button>
                )}
              </div>

              {/* Mobile Carousel Controls */}
              <div className="flex sm:hidden items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => slideSpacesBy(-1)}
                  title="Slide left"
                  className="w-8 h-8 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/90 dark:bg-[#1C1C1E] text-[#3A3A3C] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-white flex items-center justify-center transition-colors"
                >
                  <SFChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => slideSpacesBy(1)}
                  title="Slide right"
                  className="w-8 h-8 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/90 dark:bg-[#1C1C1E] text-[#3A3A3C] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-white flex items-center justify-center transition-colors"
                >
                  <SFChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
              <div className="w-full sm:w-auto overflow-x-auto no-scrollbar">
                <div className="flex items-center justify-between sm:justify-start gap-0.5 p-0.5 rounded-full bg-[#E5E5EA]/80 dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08]">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'moodboard', label: 'Moodboards' },
                      { id: 'charts', label: 'Charts' },
                      { id: 'workflows', label: 'Flows' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSpaceFilter(tab.id)}
                      className={`flex-1 sm:flex-none px-3 py-1 rounded-full font-sf-compact text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        spaceFilter === tab.id
                          ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                          : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => slideSpacesBy(-1)}
                  title="Slide left"
                  className="w-8 h-8 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/90 dark:bg-[#1C1C1E] text-[#3A3A3C] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-white flex items-center justify-center transition-colors"
                >
                  <SFChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => slideSpacesBy(1)}
                  title="Slide right"
                  className="w-8 h-8 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/90 dark:bg-[#1C1C1E] text-[#3A3A3C] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-white flex items-center justify-center transition-colors"
                >
                  <SFChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Horizontal Slide-Over Track */}
          <div className="relative w-full">
            <div
              ref={sliderRef}
              onWheel={handleSliderWheel}
              className="w-full overflow-x-auto no-scrollbar snap-x snap-mandatory py-1.5 scroll-smooth"
            >
              {topLevelSpaces.length === 0 ? (
                <div className="w-full px-4 sm:px-6 flex justify-center">
                  <div className="w-full max-w-[380px] h-[126px] sm:h-[138px] rounded-[24px] sm:rounded-[28px] bg-white dark:bg-[#161618] border border-dashed border-black/[0.12] dark:border-white/[0.14] flex flex-col items-center justify-center p-4 text-center gap-2">
                    <p className="font-sf-pro text-[12.5px] text-[#6E6E73] dark:text-[#98989D]">
                      {activeSelectedTag
                        ? `No spaces contain items tagged with “${activeSelectedTag.label}”.`
                        : 'No spaces in this category yet. Choose a template above or below to create one.'}
                    </p>
                    {activeSelectedTag && (
                      <button
                        type="button"
                        onClick={() => setSelectedTagId(null)}
                        className="px-3.5 py-1 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white font-sf-compact text-[11.5px] font-semibold"
                      >
                        Show all spaces
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="w-max min-w-full flex items-center justify-center gap-3 sm:gap-4 px-3.5 sm:px-5">
                  {topLevelSpaces.map((board) => {
                    const stats = getBoardStats(board.id);
                    const kindLabel = KIND_LABELS[board.kind ?? 'moodboard'];
                    const isTagMenuOpen = taggingBoardId === board.id;

                    return (
                      <motion.div
                        key={board.id}
                        whileHover={{ y: -2 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        onClick={() => navigateToBoard(board.id)}
                        className="group relative snap-center shrink-0 w-[272px] sm:w-[335px] lg:w-[375px] h-[126px] sm:h-[138px] rounded-[24px] sm:rounded-[28px] bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-[0_4px_20px_rgba(0,0,0,0.035)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:border-black/15 dark:hover:border-white/[0.18] cursor-pointer overflow-hidden flex items-stretch justify-between gap-3 p-3 sm:p-3.5 transition-colors"
                      >
                        {/* Left Editorial Typography & Quiet Actions */}
                        <div className="flex-1 min-w-0 px-2 py-1 flex flex-col justify-between">
                          <div className="min-w-0">
                            <h3 className="font-sf-pro text-[15px] sm:text-[16px] font-medium tracking-[-0.02em] leading-[1.2] text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                              {board.title}
                            </h3>
                            <p className="mt-0.5 font-sf-pro text-[12px] text-[#6E6E73] dark:text-[#8E8E93] truncate tabular-nums">
                              {kindLabel} · {stats.items} items
                            </p>
                            <p className="font-sf-compact text-[11px] text-[#8E8E93] dark:text-[#636366] truncate">
                              {formatRelativeDate(board.updatedAt)}
                            </p>

                            {(board.tagIds?.length ?? 0) > 0 && (
                              <div className="mt-1 overflow-hidden max-h-5">
                                <TagBadgesRow
                                  tagIds={board.tagIds}
                                  compact
                                  onTagClick={(tid) => setSelectedTagId((prev) => (prev === tid ? null : tid))}
                                />
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 pt-0.5">
                            <span className="inline-flex items-center gap-1 font-sf-compact text-[11.5px] font-semibold text-[#007AFF] dark:text-[#0A84FF] group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
                              Open
                              <SFArrowUpRight className="w-3 h-3" />
                            </span>

                            <button
                              type="button"
                              title="Tag this space"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTaggingBoardId((prev) => (prev === board.id ? null : board.id));
                              }}
                              className="p-1 rounded-full text-[#8E8E93] hover:text-[#007AFF] dark:hover:text-[#0A84FF] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition-colors"
                            >
                              <SFTag className="w-3 h-3" />
                            </button>

                            {totalSpacesCount > 1 && (
                              <button
                                type="button"
                                title="Delete space"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteSpace(board.id);
                                }}
                                className="p-1 rounded-full opacity-0 group-hover:opacity-100 text-[#8E8E93] hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-all"
                              >
                                <SFTrash className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Right Feathered Squircle Preview Tile */}
                        <div className="w-[36%] max-w-[116px] h-full rounded-[20px] overflow-hidden relative shrink-0 bg-[#E9E9EE] dark:bg-[#070B13] flex items-center justify-center">
                          {board.coverImage ? (
                            <img
                              src={board.coverImage}
                              alt={board.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            />
                          ) : board.kind === 'charts' ? (
                            <div className="w-full h-full bg-gradient-to-br from-[#EAF2FF] via-[#DCE9FF] to-[#CADDFC] dark:from-[#0C1D3A] dark:via-[#071225] dark:to-[#040811] flex items-center justify-center p-2.5">
                              <svg viewBox="0 0 180 120" className="w-full h-full">
                                <path
                                  d="M 38 60 L 72 60 M 108 60 L 138 38 M 108 60 L 138 84"
                                  className="stroke-[#007AFF] dark:stroke-[#388BFF]"
                                  strokeWidth="2.5"
                                  fill="none"
                                />
                                <rect
                                  x="14"
                                  y="45"
                                  width="32"
                                  height="30"
                                  rx="9"
                                  className="fill-white/90 dark:fill-white/15"
                                />
                                <rect
                                  x="70"
                                  y="40"
                                  width="40"
                                  height="40"
                                  rx="12"
                                  className="fill-[#007AFF] dark:fill-[#0A84FF]"
                                />
                                <rect
                                  x="134"
                                  y="24"
                                  width="32"
                                  height="26"
                                  rx="8"
                                  className="fill-white/85 dark:fill-white/15"
                                />
                                <rect
                                  x="134"
                                  y="70"
                                  width="32"
                                  height="26"
                                  rx="8"
                                  className="fill-white/75 dark:fill-white/10"
                                />
                              </svg>
                            </div>
                          ) : board.kind === 'kanban' ? (
                            <div className="w-full h-full bg-gradient-to-br from-[#F2F2F7] via-[#E5E5EE] to-[#D8D8E4] dark:from-[#151821] dark:via-[#0D1018] dark:to-[#07090E] flex items-center justify-center gap-1 p-2.5">
                              <div className="flex-1 h-14 rounded-md bg-white/85 dark:bg-white/[0.08] p-1 flex flex-col gap-1">
                                <span className="w-3.5 h-1 rounded-full bg-[#8E8E93]/60" />
                                <span className="w-full h-3.5 rounded-sm bg-black/[0.06] dark:bg-white/[0.08]" />
                                <span className="w-full h-3.5 rounded-sm bg-black/[0.04] dark:bg-white/[0.05]" />
                              </div>
                              <div className="flex-1 h-14 rounded-md bg-white/85 dark:bg-white/[0.08] p-1 flex flex-col gap-1">
                                <span className="w-3.5 h-1 rounded-full bg-[#007AFF]" />
                                <span className="w-full h-5 rounded-sm bg-[#007AFF]/15 dark:bg-[#0A84FF]/25" />
                              </div>
                              <div className="flex-1 h-14 rounded-md bg-white/85 dark:bg-white/[0.08] p-1 flex flex-col gap-1">
                                <span className="w-3.5 h-1 rounded-full bg-[#34C759]" />
                                <span className="w-full h-3 rounded-sm bg-black/[0.05] dark:bg-white/[0.07]" />
                              </div>
                            </div>
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-[#EEF2FA] via-[#E3E7F0] to-[#D5DBE8] dark:from-[#101C33] dark:via-[#0A1324] dark:to-[#050810] flex flex-col items-center justify-center gap-1.5 p-2.5 text-center">
                              {board.kind === 'research' ? (
                                <SFLink className="w-5 h-5 text-[#007AFF] dark:text-[#409CFF]" />
                              ) : (
                                <SFFolder className="w-5 h-5 text-[#007AFF] dark:text-[#409CFF]" />
                              )}
                              <span className="font-sf-mono text-[8.5px] tracking-[0.14em] uppercase text-[#6E6E73] dark:text-[#8E9BB3] leading-tight">
                                {kindLabel}
                              </span>
                            </div>
                          )}

                          {/* Soft inner vignette */}
                          <div className="pointer-events-none absolute inset-0 rounded-[20px] shadow-[inset_0_0_18px_rgba(255,255,255,0.45)] dark:shadow-[inset_0_0_24px_rgba(22,22,24,0.92)] ring-1 ring-inset ring-black/[0.05] dark:ring-white/[0.06]" />
                        </div>

                        {/* Frosted Overlay Tag Editor */}
                        {isTagMenuOpen && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute inset-0 z-10 rounded-[28px] bg-white/95 dark:bg-[#18181B]/95 backdrop-blur-xl p-3.5 flex flex-col justify-between"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-sf-pro text-[12px] font-semibold truncate">
                                Tags · {board.title}
                              </span>
                              <button
                                type="button"
                                onClick={() => setTaggingBoardId(null)}
                                className="p-1 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73]"
                              >
                                <SFX className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="flex-1 overflow-y-auto atelier-scroll">
                              <TagPickerPanel
                                title="Saved Tags"
                                selectedTagIds={board.tagIds ?? []}
                                onToggleTag={(tagId) => toggleBoardTag(board.id, tagId)}
                              />
                            </div>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* BOTTOM ROW: 4. Charts & Flow Diagrams -> 5. Research & Media Archive -> 6. Production Sprint Board */}
        <section className="md:flex-1 md:min-h-0 rounded-[30px] sm:rounded-[38px] border border-black/[0.08] dark:border-white/[0.12] bg-white/60 dark:bg-white/[0.055] p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-3 gap-3.5 md:gap-4 items-stretch">
          {bottomTemplates.map((tpl) => (
            <TemplateSquircleCard key={tpl.kind} tpl={tpl} onCreate={handleCreate} />
          ))}
        </section>
      </div>
    </motion.div>
  );
};
