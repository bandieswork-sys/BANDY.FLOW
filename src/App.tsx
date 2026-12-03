import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LayersInspector } from './components/canvas/LayersInspector';
import { SpatialCanvas } from './components/canvas/SpatialCanvas';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { HomeView } from './components/home/HomeView';
import { ExportShareModal } from './components/modals/ExportShareModal';
import { LightboxModal } from './components/modals/LightboxModal';
import { PrintBoardView } from './components/modals/PrintBoardView';
import { SearchModal } from './components/modals/SearchModal';
import { ShortcutsModal } from './components/modals/ShortcutsModal';
import { ContextMenu, ContextMenuState } from './components/toolbar/ContextMenu';
import { LeftDock } from './components/toolbar/LeftDock';
import { PresentationBar } from './components/toolbar/PresentationBar';
import { TopToolbar } from './components/toolbar/TopToolbar';
import { createId, useWorkspace, WorkspaceProvider } from './store/workspaceStore';
import { CardItem, CardType, SearchResultItem } from './types/workspace';
import { getCardCanvasRect } from './utils/geometry';

const WorkspaceShell: React.FC = () => {
  const {
    workspace,
    boardCards,
    viewport,
    setViewport,
    setToolMode,
    selectedCardIds,
    setSelectedCardIds,
    selectedConnectionId,
    setHighlightedCardId,
    createCardAt,
    deleteCards,
    deleteConnections,
    duplicateCards,
    reorderZIndex,
    undo,
    redo,
    navigateToBoard,
    currentView,
    isReadOnly,
    toastMessage,
    showToast,
  } = useWorkspace();

  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [exportShareOpen, setExportShareOpen] = useState(false);
  const [exportShareTab, setExportShareTab] = useState<'export' | 'share'>('export');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [clipboardCards, setClipboardCards] = useState<CardItem[]>([]);

  const openExportModal = useCallback(() => {
    setExportShareTab('export');
    setExportShareOpen(true);
  }, []);

  const openShareModal = useCallback(() => {
    setExportShareTab('share');
    setExportShareOpen(true);
  }, []);

  const getViewportCenterWorld = useCallback(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    return {
      x: (w / 2 - viewport.panX) / viewport.zoom,
      y: (h / 2 - viewport.panY) / viewport.zoom,
    };
  }, [viewport]);

  const handleQuickAdd = useCallback(
    (type: CardType) => {
      if (isReadOnly) return;
      const center = getViewportCenterWorld();
      createCardAt(type, center.x, center.y);
    },
    [createCardAt, getViewportCenterWorld, isReadOnly]
  );

  const handleZoomToFit = useCallback(() => {
    if (boardCards.length === 0) {
      setViewport({ panX: 48, panY: 84, zoom: 1 });
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const c of boardCards) {
      if (c.parentColumnId) continue;
      const r = getCardCanvasRect(c, workspace.cards);
      minX = Math.min(minX, r.x);
      minY = Math.min(minY, r.y);
      maxX = Math.max(maxX, r.x + r.width);
      maxY = Math.max(maxY, r.y + r.height);
    }
    if (!Number.isFinite(minX)) return;
    const vw = window.innerWidth - 96;
    const vh = window.innerHeight - 176;
    const bw = Math.max(200, maxX - minX);
    const bh = Math.max(200, maxY - minY);
    const zoom = Math.min(1.25, Math.max(0.25, Math.min(vw / bw, vh / bh) * 0.92));
    const panX = window.innerWidth / 2 - ((minX + maxX) / 2) * zoom;
    const panY = (window.innerHeight - 12) / 2 - ((minY + maxY) / 2) * zoom;
    setViewport({ panX, panY, zoom });
  }, [boardCards, workspace.cards, setViewport]);

  const focusCardById = useCallback(
    (cardId: string, customCardsMap?: Record<string, CardItem>) => {
      const cards = customCardsMap ?? workspace.cards;
      const card = cards[cardId];
      if (!card) return;
      const r = getCardCanvasRect(card, cards);
      const targetZoom = Math.min(1.25, Math.max(0.75, viewport.zoom));
      const panX = window.innerWidth / 2 - (r.x + r.width / 2) * targetZoom;
      const panY = window.innerHeight / 2 - (r.y + r.height / 2) * targetZoom;
      setViewport({ panX, panY, zoom: targetZoom });
      setHighlightedCardId(cardId);
      window.setTimeout(() => setHighlightedCardId(null), 2200);
    },
    [workspace.cards, viewport.zoom, setViewport, setHighlightedCardId]
  );

  const handleJumpToSearchResult = useCallback(
    (item: SearchResultItem) => {
      if (currentView === 'home' || item.boardId !== workspace.activeBoardId) {
        navigateToBoard(item.boardId);
      }
      window.setTimeout(() => {
        focusCardById(item.cardId);
      }, 60);
    },
    [currentView, workspace.activeBoardId, navigateToBoard, focusCardById]
  );

  const handleJumpToCard = useCallback(
    (boardId: string, cardId: string) => {
      navigateToBoard(boardId);
      window.setTimeout(() => {
        focusCardById(cardId);
      }, 70);
    },
    [navigateToBoard, focusCardById]
  );

  const handlePasteCardsAt = useCallback(
    (worldX: number, worldY: number) => {
      if (isReadOnly || clipboardCards.length === 0) return;
      const baseX = clipboardCards[0].x;
      const baseY = clipboardCards[0].y;
      const newIds: string[] = [];
      for (const c of clipboardCards) {
        const id = createCardAt(c.type, worldX + (c.x - baseX), worldY + (c.y - baseY), {
          ...JSON.parse(JSON.stringify(c)),
          id: createId('card'),
          parentColumnId: null,
          columnOrder: undefined,
        });
        newIds.push(id);
      }
      setSelectedCardIds(newIds);
      showToast(`Pasted ${clipboardCards.length} item${clipboardCards.length > 1 ? 's' : ''}`);
    },
    [clipboardCards, createCardAt, isReadOnly, setSelectedCardIds, showToast]
  );

  // Global Keyboard Shortcuts
  useEffect(() => {
    const isTyping = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if (currentView !== 'board') return;

      if (isTyping(e.target)) return;

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }

      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (!isReadOnly && selectedCardIds.length > 0) {
          duplicateCards(selectedCardIds);
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectedCardIds(boardCards.filter((c) => !c.parentColumnId).map((c) => c.id));
        return;
      }

      if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        openExportModal();
        return;
      }

      if (mod && (e.key === ']' || e.key === '[')) {
        if (!isReadOnly && selectedCardIds.length > 0) {
          e.preventDefault();
          const mode =
            e.key === ']'
              ? e.shiftKey
                ? 'front'
                : 'forward'
              : e.shiftKey
              ? 'back'
              : 'backward';
          reorderZIndex(selectedCardIds, mode);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (isReadOnly) return;
        if (selectedConnectionId) {
          e.preventDefault();
          deleteConnections([selectedConnectionId]);
        } else if (selectedCardIds.length > 0) {
          e.preventDefault();
          deleteCards(selectedCardIds);
        }
        return;
      }

      if (mod && (e.key === '=' || e.key === '+' || e.key === '-' || e.key === '_' || e.key === '0')) {
        e.preventDefault();
        setViewport((v) => {
          const nextZoom =
            e.key === '0'
              ? 1
              : e.key === '-' || e.key === '_'
              ? Math.max(0.1, Number((v.zoom / 1.35).toFixed(2)))
              : Math.min(4, Number((v.zoom * 1.35).toFixed(2)));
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
        return;
      }

      if (mod) return;

      if (e.key === '=' || e.key === '+' || e.key === '-' || e.key === '0') {
        e.preventDefault();
        setViewport((v) => {
          const nextZoom =
            e.key === '0'
              ? 1
              : e.key === '-'
              ? Math.max(0.1, Number((v.zoom / 1.35).toFixed(2)))
              : Math.min(4, Number((v.zoom * 1.35).toFixed(2)));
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
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'v') setToolMode('select');
      else if (lower === 'h') setToolMode('hand');
      else if (lower === 'l') setToolMode('arrow');
      else if (lower === 'n') handleQuickAdd('note');
      else if (lower === 't') handleQuickAdd('todo');
      else if (lower === 'c') handleQuickAdd('column');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    boardCards,
    currentView,
    deleteCards,
    deleteConnections,
    duplicateCards,
    handleQuickAdd,
    isReadOnly,
    openExportModal,
    redo,
    reorderZIndex,
    selectedCardIds,
    selectedConnectionId,
    setSelectedCardIds,
    setToolMode,
    setViewport,
    undo,
  ]);

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      {currentView === 'home' && !isReadOnly ? (
        <HomeView
          onOpenSearch={() => setSearchOpen(true)}
          onOpenExport={openExportModal}
          onJumpToCard={handleJumpToCard}
        />
      ) : (
        <main className="no-print relative flex-1 min-h-0 w-full h-full overflow-hidden">
          <SpatialCanvas onOpenContextMenu={setContextMenu} onOpenExport={openExportModal} />
          <TopToolbar
            onOpenSearch={() => setSearchOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            onOpenExport={openExportModal}
            onOpenShare={openShareModal}
            inspectorOpen={inspectorOpen}
            onToggleInspector={() => setInspectorOpen((v) => !v)}
            onZoomToFit={handleZoomToFit}
          />
          <LayersInspector
            open={inspectorOpen}
            onClose={() => setInspectorOpen(false)}
            onFocusCard={(id) => focusCardById(id)}
            onZoomToFit={handleZoomToFit}
            onOpenExport={openExportModal}
          />
          <LeftDock onQuickAdd={handleQuickAdd} />
          <PresentationBar onFocusCard={(id) => focusCardById(id)} />
        </main>
      )}

      <ContextMenu
        menu={contextMenu}
        clipboardCards={clipboardCards}
        onCopyCards={(cards) => {
          setClipboardCards(cards);
          showToast(`Copied ${cards.length} item${cards.length > 1 ? 's' : ''}`);
        }}
        onPasteAt={handlePasteCardsAt}
        onZoomToFit={handleZoomToFit}
        onOpenExport={openExportModal}
        onClose={() => setContextMenu(null)}
      />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onJumpToResult={handleJumpToSearchResult}
      />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <ExportShareModal
        open={exportShareOpen}
        initialTab={exportShareTab}
        onClose={() => setExportShareOpen(false)}
      />
      <LightboxModal />
      <PrintBoardView />

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="no-print fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] px-4 py-2 rounded-full bg-[#1D1D1F]/90 text-white dark:bg-[#2C2C2E]/95 dark:text-[#F5F5F7] backdrop-blur-2xl border border-white/[0.08] text-[12.5px] font-medium shadow-[0_12px_32px_rgba(0,0,0,0.2)] pointer-events-none"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <WorkspaceShell />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
