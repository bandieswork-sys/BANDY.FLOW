import React from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { CloudSyncButton } from '../common/CloudSyncButton';
import { SmartInput } from '../common/SmartInputs';
import {
  SFChevronRight,
  SFDownload,
  SFGrid,
  SFHome,
  SFMagnet,
  SFMaximize,
  SFMinus,
  SFMoon,
  SFPlayDisplay,
  SFPlus,
  SFQuestion,
  SFRedo,
  SFSearch,
  SFShare,
  SFSliders,
  SFSpellcheck,
  SFSun,
  SFUndo,
} from '../icons/AppleIcons';

interface TopToolbarProps {
  onOpenSearch: () => void;
  onOpenShortcuts: () => void;
  onOpenExport: () => void;
  onOpenShare: () => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  onZoomToFit: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  onOpenSearch,
  onOpenShortcuts,
  onOpenExport,
  onOpenShare,
  inspectorOpen,
  onToggleInspector,
  onZoomToFit,
}) => {
  const {
    workspace,
    activeBoard,
    breadcrumbs,
    canUndo,
    canRedo,
    undo,
    redo,
    navigateToBoard,
    setCurrentView,
    updateBoardSettings,
    viewport,
    setViewport,
    toggleTheme,
    setAutoGrammar,
    setPresentationMode,
    presentationMode,
    isReadOnly,
    duplicateSharedToLocal,
  } = useWorkspace();

  if (presentationMode) return null;

  const zoomPct = Math.round(viewport.zoom * 100);

  const zoomAroundCenter = (computeNext: (currentZoom: number) => number) => {
    setViewport((v) => {
      const nextZoom = Math.min(4, Math.max(0.1, Number(computeNext(v.zoom).toFixed(2))));
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const worldX = (cx - v.panX) / v.zoom;
      const worldY = (cy - v.panY) / v.zoom;
      return {
        zoom: nextZoom,
        panX: cx - worldX * nextZoom,
        panY: cy - worldY * nextZoom,
      };
    });
  };

  return (
    <header className="no-print fixed top-3 left-3 right-3 z-30 h-12 px-3.5 rounded-2xl flex items-center justify-between gap-3 bg-white/80 dark:bg-[#1C1C1E]/85 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_8px_32px_rgba(0,0,0,0.08)] font-sf-pro">
      {/* Left Zone: Workspace Navigation & Breadcrumbs */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {!isReadOnly && (
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            title="Back to Home & Spaces"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl font-sf-compact text-[12.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 transition-colors"
          >
            <span className="w-5 h-5 rounded-md bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] flex items-center justify-center font-sf-rounded text-[10.5px] font-bold">
              A
            </span>
            <span className="hidden sm:inline">Spaces</span>
          </button>
        )}

        <nav aria-label="Board hierarchy" className="flex items-center gap-1 min-w-0 overflow-x-auto atelier-scroll">
          {breadcrumbs.map((b, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={b.id}>
                <SFChevronRight className="w-3.5 h-3.5 text-[#8E8E93] shrink-0" />
                {isLast ? (
                  <SmartInput
                    type="text"
                    dir="auto"
                    value={activeBoard.title}
                    readOnly={isReadOnly}
                    onChange={(e) => updateBoardSettings({ title: e.target.value })}
                    className="min-w-[68px] sm:min-w-[110px] max-w-[240px] bg-transparent font-sf-pro text-[13px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:bg-black/[0.05] dark:focus:bg-white/[0.08] px-1.5 sm:px-2 py-1 rounded-lg truncate"
                  />
                ) : (
                  <button
                    type="button"
                    data-breadcrumb-board-id={b.id}
                    onClick={() => navigateToBoard(b.id)}
                    title={`Go to ${b.title} (or drag cards here to move up)`}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg font-sf-compact text-[12.5px] font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
                  >
                    {idx === 0 && <SFHome className="w-3 h-3" />}
                    <span className="max-w-[130px] truncate">{b.title}</span>
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {isReadOnly && (
          <button
            type="button"
            onClick={duplicateSharedToLocal}
            className="ml-2 px-3 py-1 rounded-full font-sf-rounded text-[11.5px] font-medium bg-[#007AFF] dark:bg-[#0A84FF] text-white hover:opacity-90 whitespace-nowrap shrink-0"
          >
            Read-only · Duplicate to Workspace
          </button>
        )}
      </div>

      {/* Right Zone: Logical Control Groups (History → Precision & View → Inspector & Search → Output) */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* 1. Edit History */}
        {!isReadOnly && (
          <div className="hidden md:flex items-center gap-0.5">
            <button
              type="button"
              disabled={!canUndo}
              onClick={undo}
              title="Undo (⌘Z)"
              className="p-1.5 rounded-lg text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-30 transition-colors"
            >
              <SFUndo className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={redo}
              title="Redo (⌘⇧Z)"
              className="p-1.5 rounded-lg text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-30 transition-colors"
            >
              <SFRedo className="w-4 h-4" />
            </button>
          </div>
        )}

        {!isReadOnly && <div className="hidden md:block w-px h-4 bg-black/[0.08] dark:bg-white/[0.1]" />}

        {/* 2. Canvas Precision & View (Grid, Snap, Zoom, Fit) */}
        {!isReadOnly && (
          <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08]">
            <button
              type="button"
              title={activeBoard.showGrid ? 'Hide dot grid' : 'Show dot grid'}
              onClick={() => updateBoardSettings({ showGrid: !activeBoard.showGrid })}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full font-sf-compact text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                activeBoard.showGrid
                  ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
              }`}
            >
              <SFGrid className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Grid</span>
            </button>
            <button
              type="button"
              title={activeBoard.snapToGrid ? 'Magnetic snap on' : 'Magnetic snap off'}
              onClick={() => updateBoardSettings({ snapToGrid: !activeBoard.snapToGrid })}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full font-sf-compact text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                activeBoard.snapToGrid
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-2xs'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
              }`}
            >
              <SFMagnet className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Snap</span>
            </button>
          </div>
        )}

        <div className="hidden md:flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08]">
          <button
            type="button"
            title="Zoom out (-)"
            onClick={() => zoomAroundCenter((z) => z / 1.35)}
            className="p-1.5 rounded-full hover:bg-white/70 dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#AEAEB2] transition-colors"
          >
            <SFMinus className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Reset zoom to 100% (0)"
            onClick={() => zoomAroundCenter(() => 1)}
            className="px-2 py-0.5 font-sf-mono text-[12px] font-medium tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7] hover:opacity-70 whitespace-nowrap"
          >
            {zoomPct}%
          </button>
          <button
            type="button"
            title="Zoom in (+)"
            onClick={() => zoomAroundCenter((z) => z * 1.35)}
            className="p-1.5 rounded-full hover:bg-white/70 dark:hover:bg-white/[0.1] text-[#3A3A3C] dark:text-[#AEAEB2] transition-colors"
          >
            <SFPlus className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Zoom to fit all cards"
            onClick={onZoomToFit}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/70 dark:hover:bg-white/[0.1] font-sf-compact text-[12px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2] whitespace-nowrap transition-colors"
          >
            <SFMaximize className="w-3.5 h-3.5" />
            <span>Fit</span>
          </button>
        </div>

        <div className="hidden lg:block w-px h-4 bg-black/[0.08] dark:bg-white/[0.1]" />

        {/* 3. Control, Grammar, Order, Search & Preferences */}
        {!isReadOnly && (
          <button
            type="button"
            onClick={() => setAutoGrammar(!(workspace.autoGrammar ?? true))}
            title={
              (workspace.autoGrammar ?? true)
                ? 'Auto Spelling & Grammar: On'
                : 'Auto Spelling & Grammar: Off'
            }
            className={`hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-full font-sf-compact text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              (workspace.autoGrammar ?? true)
                ? 'bg-[#34C759]/14 text-[#1E8E3E] dark:bg-[#30D158]/20 dark:text-[#30D158] border border-[#34C759]/25'
                : 'border border-black/[0.07] dark:border-white/[0.1] bg-black/[0.04] dark:bg-white/[0.07] text-[#6E6E73] dark:text-[#98989D]'
            }`}
          >
            <SFSpellcheck className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Grammar</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleInspector}
          title="Order, Layers, Colors, Tags & Controls"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full font-sf-compact text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            inspectorOpen
              ? 'bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F] shadow-2xs'
              : 'border border-black/[0.07] dark:border-white/[0.1] bg-black/[0.04] dark:bg-white/[0.07] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.07] dark:hover:bg-white/[0.11]'
          }`}
        >
          <SFSliders className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Controls</span>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          title="Search all boards (⌘K)"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-black/[0.07] dark:border-white/[0.1] bg-black/[0.04] dark:bg-white/[0.07] font-sf-compact text-[12px] text-[#6E6E73] dark:text-[#98989D] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] whitespace-nowrap shrink-0 transition-colors"
        >
          <SFSearch className="w-3.5 h-3.5" />
          <kbd className="hidden xl:inline font-sf-mono text-[10px] px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-white/[0.1]">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          title={workspace.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="p-1.5 rounded-full text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
        >
          {workspace.theme === 'dark' ? <SFSun className="w-4 h-4" /> : <SFMoon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Keyboard Shortcuts (?)"
          className="hidden sm:inline-flex p-1.5 rounded-full text-[#6E6E73] dark:text-[#98989D] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
        >
          <SFQuestion className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.1]" />

        {/* 4. Output & Collaboration (Present → Export → Share) */}
        <button
          type="button"
          onClick={() => setPresentationMode(true)}
          title="Presentation Mode"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full font-sf-compact text-[12px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 transition-colors"
        >
          <SFPlayDisplay className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Present</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          title="Export PNG, SVG, PDF, Markdown or Backup (⌘E)"
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full font-sf-compact text-[12px] font-semibold bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] hover:opacity-90 whitespace-nowrap shrink-0 transition-opacity shadow-xs"
        >
          <SFDownload className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>

        <button
          type="button"
          onClick={onOpenShare}
          title="Share read-only snapshot link"
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full font-sf-rounded text-[12px] font-semibold bg-[#007AFF] dark:bg-[#0A84FF] text-white hover:opacity-90 whitespace-nowrap shrink-0 transition-opacity shadow-xs"
        >
          <SFShare className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Share</span>
        </button>

        <CloudSyncButton compact />
      </div>
    </header>
  );
};
