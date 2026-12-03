import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { createId, getDefaultCardDimensions, useWorkspace } from '../../store/workspaceStore';
import { AlignmentGuide, CardItem, CardType, PortSide } from '../../types/workspace';
import { parseSmartUrl } from '../../utils/embeds';
import {
  COLUMN_HEADER_HEIGHT,
  COLUMN_PADDING_TOP,
  COLUMN_GAP,
  computeSnapAndGuides,
  findNearestPort,
  getCardCanvasRect,
  getColumnChildren,
  getPortPosition,
  isPointInsideRect,
  isPointInsideRotatedRect,
  Point,
  Rect,
  rectsIntersect,
} from '../../utils/geometry';
import { saveMediaBlob } from '../../utils/storage';
import { ColumnDropTarget } from '../cards/ColumnCard';
import {
  SFArrowUpRight,
  SFBubbleLeft,
  SFChecklist,
  SFColumns,
  SFDocWaveform,
  SFFolder,
  SFLink,
  SFNoteText,
  SFPaintPalette,
  SFPhoto,
  SFSquareDashed,
  SFX,
} from '../icons/AppleIcons';
import { ArrowInspector } from './ArrowInspector';
import { ArrowLayer, DraftArrowState } from './ArrowLayer';
import { CanvasCardWrapper, ResizeHandleDir } from './CanvasCardWrapper';
import { Minimap } from './Minimap';
import { SelectionBar } from './SelectionBar';

interface PendingArrowDrop {
  fromCardId: string;
  fromPort: PortSide;
  fromPoint: Point;
  worldX: number;
  worldY: number;
  clientX: number;
  clientY: number;
}

const ARROW_DROP_OPTIONS: {
  type: CardType;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { type: 'note', label: 'Note', Icon: SFNoteText },
  { type: 'todo', label: 'To-do', Icon: SFChecklist },
  { type: 'comment', label: 'Comment', Icon: SFBubbleLeft },
  { type: 'image', label: 'Image', Icon: SFPhoto },
  { type: 'link', label: 'Link', Icon: SFLink },
  { type: 'file', label: 'File', Icon: SFDocWaveform },
  { type: 'swatch', label: 'Swatch', Icon: SFPaintPalette },
  { type: 'column', label: 'Column', Icon: SFColumns },
  { type: 'section', label: 'Section', Icon: SFSquareDashed },
  { type: 'board', label: 'Sub-Board', Icon: SFFolder },
];

interface SpatialCanvasProps {
  onOpenContextMenu: (menu: {
    x: number;
    y: number;
    worldX: number;
    worldY: number;
    cardId: string | null;
  }) => void;
  onOpenExport?: () => void;
}

export const SpatialCanvas: React.FC<SpatialCanvasProps> = ({ onOpenContextMenu, onOpenExport }) => {
  const {
    workspace,
    activeBoard,
    boardCards,
    viewport,
    setViewport,
    toolMode,
    setToolMode,
    selectedCardIds,
    setSelectedCardIds,
    setSelectedConnectionId,
    highlightedCardId,
    presentationMode,
    isReadOnly,
    createCardAt,
    updateCard,
    updateCardsBatch,
    pushUndoSnapshot,
    attachToColumn,
    detachFromColumn,
    moveCardsToBoard,
    addConnection,
    getBoardBackgroundClass,
    showToast,
  } = useWorkspace();

  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 1200, height: 800 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [marquee, setMarquee] = useState<Rect | null>(null);
  const [guides, setGuides] = useState<AlignmentGuide[]>([]);
  const [columnDropTarget, setColumnDropTarget] = useState<ColumnDropTarget | null>(null);
  const [draftArrow, setDraftArrow] = useState<DraftArrowState | null>(null);
  const [arrowTargetCardId, setArrowTargetCardId] = useState<string | null>(null);
  const [pendingArrowDrop, setPendingArrowDrop] = useState<PendingArrowDrop | null>(null);
  const [isFileDraggingOver, setIsFileDraggingOver] = useState(false);
  const [rotatingState, setRotatingState] = useState<{ cardId: string; angle: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  const workspaceRef = useRef(workspace);
  workspaceRef.current = workspace;
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  // Measure canvas container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setCanvasSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Spacebar hold-to-pan listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && pendingArrowDrop) {
        setPendingArrowDrop(null);
        setDraftArrow(null);
        return;
      }
      if (e.code === 'Space' && !isTypingTarget(e.target)) {
        e.preventDefault();
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [pendingArrowDrop]);

  const isTypingTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  };

  const clientToWorld = useCallback((clientX: number, clientY: number): Point => {
    const rect = containerRef.current?.getBoundingClientRect();
    const vp = viewportRef.current;
    const lx = rect ? clientX - rect.left : clientX;
    const ly = rect ? clientY - rect.top : clientY;
    return {
      x: (lx - vp.panX) / vp.zoom,
      y: (ly - vp.panY) / vp.zoom,
    };
  }, []);

  // Wheel Pan & Cursor-Centered Zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const vp = viewportRef.current;
      if (e.ctrlKey || e.metaKey || e.altKey) {
        const rect = el.getBoundingClientRect();
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        const modeScale = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? 400 : 1;
        const normDelta = e.deltaY * modeScale;
        const rawFactor = Math.exp(-normDelta * 0.0068);
        const factor = Math.min(1.45, Math.max(0.68, rawFactor));
        const nextZoom = Math.min(4, Math.max(0.1, vp.zoom * factor));
        const worldX = (cursorX - vp.panX) / vp.zoom;
        const worldY = (cursorY - vp.panY) / vp.zoom;
        setViewport({
          zoom: nextZoom,
          panX: cursorX - worldX * nextZoom,
          panY: cursorY - worldY * nextZoom,
        });
      } else {
        setViewport((prev) => ({
          ...prev,
          panX: prev.panX - e.deltaX,
          panY: prev.panY - e.deltaY,
        }));
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [setViewport]);

  // Clipboard Paste (images or URLs)
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      if (isReadOnly || isTypingTarget(e.target)) return;
      const center = {
        x: (canvasSize.width / 2 - viewportRef.current.panX) / viewportRef.current.zoom,
        y: (canvasSize.height / 2 - viewportRef.current.panY) / viewportRef.current.zoom,
      };

      const items = e.clipboardData?.items;
      if (items) {
        for (const item of Array.from(items)) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              e.preventDefault();
              const mediaId = createId('media');
              await saveMediaBlob(mediaId, file);
              createCardAt('image', center.x, center.y, {
                imageSrc: `idb://${mediaId}`,
                mediaId,
                caption: 'Pasted image',
                imageFit: 'cover',
              });
              showToast('Image pasted onto board');
              return;
            }
          }
        }
      }

      const text = e.clipboardData?.getData('text/plain')?.trim();
      if (text && /^https?:\/\//i.test(text)) {
        e.preventDefault();
        const parsed = parseSmartUrl(text);
        createCardAt('link', center.x, center.y, {
          url: text,
          embedProvider: parsed.provider,
          embedUrl: parsed.embedUrl ?? undefined,
          title: parsed.titleSuggestion,
          description: parsed.descriptionSuggestion,
          favicon: parsed.favicon,
          height: parsed.embedUrl ? 230 : 150,
        });
        showToast('Link card created from clipboard');
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isReadOnly, canvasSize, createCardAt, showToast]);

  // Find column drop slot for a world point
  const detectColumnDrop = useCallback(
    (worldPt: Point, draggedIds: string[]): ColumnDropTarget | null => {
      if (draggedIds.length !== 1) return null;
      const dragged = workspaceRef.current.cards[draggedIds[0]];
      if (!dragged || dragged.type === 'column' || dragged.type === 'section') return null;

      const columns = Object.values(workspaceRef.current.cards).filter(
        (c) => c.boardId === activeBoard.id && c.type === 'column'
      );

      for (const col of columns) {
        const colRect = getCardCanvasRect(col, workspaceRef.current.cards);
        if (isPointInsideRect(worldPt, colRect)) {
          const children = getColumnChildren(col.id, workspaceRef.current.cards).filter(
            (c) => c.id !== dragged.id
          );
          let cursorY = col.y + COLUMN_HEADER_HEIGHT + COLUMN_PADDING_TOP;
          let insertIndex = children.length;
          for (let i = 0; i < children.length; i++) {
            const mid = cursorY + children[i].height / 2;
            if (worldPt.y < mid) {
              insertIndex = i;
              break;
            }
            cursorY += children[i].height + COLUMN_GAP;
          }
          return { columnId: col.id, insertIndex };
        }
      }
      return null;
    },
    [activeBoard.id]
  );

  // Unified Freeform Drag Loop
  const startFreeformDragLoop = useCallback(
    (
      initialCardIds: string[],
      startClientX: number,
      startClientY: number,
      preDragSnapshot: typeof workspace,
      isSingleDetachedFromColumn = false
    ) => {
      const startCoords: Record<string, { x: number; y: number }> = {};
      const expandedIds = new Set(initialCardIds);

      // If dragging a Section with moveContents enabled, include enclosed cards
      for (const id of initialCardIds) {
        const card = workspaceRef.current.cards[id];
        if (card?.type === 'section' && card.moveContents) {
          const secRect = getCardCanvasRect(card, workspaceRef.current.cards);
          for (const other of Object.values(workspaceRef.current.cards)) {
            if (
              other.boardId === activeBoard.id &&
              other.id !== card.id &&
              !other.parentColumnId &&
              !other.locked
            ) {
              const r = getCardCanvasRect(other, workspaceRef.current.cards);
              const center = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
              if (isPointInsideRect(center, secRect)) {
                expandedIds.add(other.id);
              }
            }
          }
        }
      }

      for (const id of expandedIds) {
        const c = workspaceRef.current.cards[id];
        if (c && !c.locked) {
          startCoords[id] = { x: c.x, y: c.y };
        }
      }

      let didMove = isSingleDetachedFromColumn;
      let latestDropTarget: ColumnDropTarget | null = null;

      const otherRects = Object.values(workspaceRef.current.cards)
        .filter((c) => c.boardId === activeBoard.id && !c.parentColumnId && !expandedIds.has(c.id))
        .map((c) => getCardCanvasRect(c, workspaceRef.current.cards));

      const clearCardFocusOnDrag = () => {
        suppressNextClickRef.current = true;
        const active = document.activeElement;
        if (active instanceof HTMLElement && active.closest('[data-card-id]')) {
          active.blur();
        }
        window.getSelection()?.removeAllRanges();
      };

      const onMove = (ev: PointerEvent) => {
        const zoom = viewportRef.current.zoom;
        const dx = (ev.clientX - startClientX) / zoom;
        const dy = (ev.clientY - startClientY) / zoom;
        if (!didMove && Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY) > 4) {
          didMove = true;
          clearCardFocusOnDrag();
        }
        if (!didMove) return;

        window.getSelection()?.removeAllRanges();

        const patches: Record<string, Partial<CardItem>> = {};
        let snapDeltaX = 0;
        let snapDeltaY = 0;

        if (initialCardIds.length === 1 && startCoords[initialCardIds[0]]) {
          const primaryId = initialCardIds[0];
          const primaryCard = workspaceRef.current.cards[primaryId];
          if (primaryCard) {
            const primaryRect = getCardCanvasRect(primaryCard, workspaceRef.current.cards);
            const rawX = startCoords[primaryId].x + dx;
            const rawY = startCoords[primaryId].y + dy;
            const snapped = computeSnapAndGuides(
              { x: rawX, y: rawY, width: primaryRect.width, height: primaryRect.height },
              otherRects,
              activeBoard.snapToGrid
            );
            snapDeltaX = snapped.x - rawX;
            snapDeltaY = snapped.y - rawY;
            setGuides(snapped.guides);
          }
        } else {
          setGuides([]);
        }

        for (const [id, origin] of Object.entries(startCoords)) {
          patches[id] = {
            x: Math.round(origin.x + dx + snapDeltaX),
            y: Math.round(origin.y + dy + snapDeltaY),
          };
        }

        updateCardsBatch(patches, false);

        const worldPt = clientToWorld(ev.clientX, ev.clientY);
        const drop = detectColumnDrop(worldPt, initialCardIds);
        latestDropTarget = drop;
        setColumnDropTarget(drop);
      };

      const finishDrag = (clientX?: number, clientY?: number) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('blur', onCancel);
        setGuides([]);
        setColumnDropTarget(null);

        if (didMove) {
          window.setTimeout(() => {
            suppressNextClickRef.current = false;
          }, 50);

          if (typeof clientX === 'number' && typeof clientY === 'number') {
            const els = document.elementsFromPoint(clientX, clientY);
            const crumbEl = els.find(
              (el) => el instanceof HTMLElement && el.dataset.breadcrumbBoardId
            ) as HTMLElement | undefined;
            const targetBoardId = crumbEl?.dataset.breadcrumbBoardId;

            if (targetBoardId && targetBoardId !== activeBoard.id) {
              pushUndoSnapshot(preDragSnapshot);
              moveCardsToBoard(initialCardIds, targetBoardId);
              const targetBoard = workspaceRef.current.boards[targetBoardId];
              showToast(`Moved to ${targetBoard?.title ?? 'parent board'}`);
              return;
            }
          }

          pushUndoSnapshot(preDragSnapshot);
          if (latestDropTarget && initialCardIds.length === 1) {
            attachToColumn(initialCardIds[0], latestDropTarget.columnId, latestDropTarget.insertIndex);
          }
        }
      };

      const onUp = (ev: PointerEvent) => finishDrag(ev.clientX, ev.clientY);
      const onCancel = () => finishDrag();

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('blur', onCancel);
    },
    [
      activeBoard.id,
      activeBoard.snapToGrid,
      attachToColumn,
      clientToWorld,
      detectColumnDrop,
      moveCardsToBoard,
      pushUndoSnapshot,
      showToast,
      updateCardsBatch,
    ]
  );

  // Start dragging a freeform card
  const handleStartCardDrag = useCallback(
    (card: CardItem, e: React.PointerEvent) => {
      setSelectedConnectionId(null);
      let activeSel = selectedCardIds;
      if (e.shiftKey) {
        activeSel = selectedCardIds.includes(card.id)
          ? selectedCardIds.filter((id) => id !== card.id)
          : [...selectedCardIds, card.id];
        setSelectedCardIds(activeSel);
      } else if (!selectedCardIds.includes(card.id)) {
        activeSel = [card.id];
        setSelectedCardIds(activeSel);
      }

      if (isReadOnly || card.locked) return;
      const snapshot = workspaceRef.current;
      startFreeformDragLoop(activeSel, e.clientX, e.clientY, snapshot, false);
    },
    [isReadOnly, selectedCardIds, setSelectedCardIds, setSelectedConnectionId, startFreeformDragLoop]
  );

  // Start dragging a child card out of a Column synchronously without rAF race conditions
  const handleStartChildDrag = useCallback(
    (child: CardItem, e: React.PointerEvent) => {
      if (isReadOnly || child.locked) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const snapshot = workspaceRef.current;
      const childRect = getCardCanvasRect(child, snapshot.cards);
      const otherRects = Object.values(snapshot.cards)
        .filter((c) => c.boardId === activeBoard.id && !c.parentColumnId && c.id !== child.id)
        .map((c) => getCardCanvasRect(c, snapshot.cards));

      let detached = false;
      let latestDropTarget: ColumnDropTarget | null = null;

      const onMove = (ev: PointerEvent) => {
        const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
        if (!detached && dist < 5) return;

        const zoom = viewportRef.current.zoom;
        const dx = (ev.clientX - startX) / zoom;
        const dy = (ev.clientY - startY) / zoom;

        if (!detached) {
          detached = true;
          suppressNextClickRef.current = true;
          const active = document.activeElement;
          if (active instanceof HTMLElement && active.closest('[data-card-id]')) {
            active.blur();
          }
          window.getSelection()?.removeAllRanges();
          detachFromColumn(child.id, Math.round(childRect.x + dx), Math.round(childRect.y + dy));
          setSelectedCardIds([child.id]);
        }

        window.getSelection()?.removeAllRanges();

        const rawX = childRect.x + dx;
        const rawY = childRect.y + dy;
        const snapped = computeSnapAndGuides(
          { x: rawX, y: rawY, width: childRect.width, height: childRect.height },
          otherRects,
          activeBoard.snapToGrid
        );
        setGuides(snapped.guides);
        updateCardsBatch(
          {
            [child.id]: {
              x: Math.round(snapped.x),
              y: Math.round(snapped.y),
            },
          },
          false
        );

        const worldPt = clientToWorld(ev.clientX, ev.clientY);
        const drop = detectColumnDrop(worldPt, [child.id]);
        latestDropTarget = drop;
        setColumnDropTarget(drop);
      };

      const finishChildDrag = (clientX?: number, clientY?: number) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('blur', onCancel);
        setGuides([]);
        setColumnDropTarget(null);

        if (!detached) return;

        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 50);

        if (typeof clientX === 'number' && typeof clientY === 'number') {
          const els = document.elementsFromPoint(clientX, clientY);
          const crumbEl = els.find(
            (el) => el instanceof HTMLElement && el.dataset.breadcrumbBoardId
          ) as HTMLElement | undefined;
          const targetBoardId = crumbEl?.dataset.breadcrumbBoardId;

          if (targetBoardId && targetBoardId !== activeBoard.id) {
            pushUndoSnapshot(snapshot);
            moveCardsToBoard([child.id], targetBoardId);
            const targetBoard = workspaceRef.current.boards[targetBoardId];
            showToast(`Moved to ${targetBoard?.title ?? 'parent board'}`);
            return;
          }
        }

        pushUndoSnapshot(snapshot);
        if (latestDropTarget) {
          attachToColumn(child.id, latestDropTarget.columnId, latestDropTarget.insertIndex);
        }
      };

      const onUp = (ev: PointerEvent) => finishChildDrag(ev.clientX, ev.clientY);
      const onCancel = () => finishChildDrag();

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('blur', onCancel);
    },
    [
      activeBoard.id,
      activeBoard.snapToGrid,
      attachToColumn,
      clientToWorld,
      detectColumnDrop,
      detachFromColumn,
      isReadOnly,
      moveCardsToBoard,
      pushUndoSnapshot,
      setSelectedCardIds,
      showToast,
      updateCardsBatch,
    ]
  );

  // Resize card (zoom-compensated, rotation-aware, optional aspect lock)
  const handleStartResize = useCallback(
    (card: CardItem, dir: ResizeHandleDir, e: React.PointerEvent) => {
      if (isReadOnly || card.locked) return;
      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const startX = card.x;
      const startY = card.y;
      const startW = card.width;
      const startH = card.height;
      const startCenterX = startX + startW / 2;
      const startCenterY = startY + startH / 2;
      const rad = ((card.rotation ?? 0) * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      const aspect = startW / Math.max(1, startH);
      const snapshot = workspaceRef.current;
      let resized = false;

      const onMove = (ev: PointerEvent) => {
        resized = true;
        const zoom = viewportRef.current.zoom;
        const worldDx = (ev.clientX - startClientX) / zoom;
        const worldDy = (ev.clientY - startClientY) / zoom;

        // Project world delta into card's local rotated axes
        const localDx = worldDx * cosR + worldDy * sinR;
        const localDy = -worldDx * sinR + worldDy * cosR;

        let nextW = startW;
        let nextH = startH;

        if (dir.includes('e')) nextW = Math.max(150, startW + localDx);
        if (dir.includes('s')) nextH = Math.max(76, startH + localDy);
        if (dir.includes('w')) nextW = Math.max(150, startW - localDx);
        if (dir.includes('n')) nextH = Math.max(76, startH - localDy);

        if (card.type === 'image' && card.aspectLocked && dir.length === 2) {
          nextH = Math.max(80, Math.round(nextW / aspect));
        }

        const dLeft = dir.includes('w') ? startW - nextW : 0;
        const dTop = dir.includes('n') ? startH - nextH : 0;
        const shiftLocalX = dLeft + (nextW - startW) / 2;
        const shiftLocalY = dTop + (nextH - startH) / 2;

        const shiftWorldX = shiftLocalX * cosR - shiftLocalY * sinR;
        const shiftWorldY = shiftLocalX * sinR + shiftLocalY * cosR;
        const nextX = startCenterX + shiftWorldX - nextW / 2;
        const nextY = startCenterY + shiftWorldY - nextH / 2;

        updateCard(
          card.id,
          {
            x: Math.round(nextX),
            y: Math.round(nextY),
            width: Math.round(nextW),
            height: Math.round(nextH),
          },
          false
        );
      };

      const finishResize = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', finishResize);
        window.removeEventListener('pointercancel', finishResize);
        window.removeEventListener('blur', finishResize);
        if (resized) pushUndoSnapshot(snapshot);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', finishResize);
      window.addEventListener('pointercancel', finishResize);
      window.addEventListener('blur', finishResize);
    },
    [isReadOnly, pushUndoSnapshot, updateCard]
  );

  // Rotate card interactively around its center (Shift for 15° steps + subtle cardinal snap)
  const handleStartRotate = useCallback(
    (card: CardItem, e: React.PointerEvent) => {
      if (isReadOnly || card.locked) return;
      const cardEl = (e.currentTarget as HTMLElement).closest('[data-card-id]');
      if (!cardEl) return;
      const rect = cardEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const normalizeDeg = (deg: number) => {
        let d = (((deg + 180) % 360) + 360) % 360 - 180;
        if (d === -180) d = 180;
        return Object.is(d, -0) ? 0 : d;
      };

      const startPointerAngle = (Math.atan2(e.clientY - centerY, e.clientX - centerX) * 180) / Math.PI;
      const startRotation = card.rotation ?? 0;
      const snapshot = workspaceRef.current;
      let rotated = false;

      const CARDINAL_ANGLES = [0, 45, 90, 135, 180, -45, -90, -135];

      const onMove = (ev: PointerEvent) => {
        const curAngle = (Math.atan2(ev.clientY - centerY, ev.clientX - centerX) * 180) / Math.PI;
        const delta = normalizeDeg(curAngle - startPointerAngle);
        let nextAngle = normalizeDeg(startRotation + delta);

        if (ev.shiftKey) {
          nextAngle = normalizeDeg(Math.round(nextAngle / 15) * 15);
        } else {
          const snapHit = CARDINAL_ANGLES.find((a) => Math.abs(normalizeDeg(nextAngle - a)) <= 3.5);
          nextAngle = snapHit !== undefined ? snapHit : Math.round(nextAngle);
        }

        if (Object.is(nextAngle, -0)) nextAngle = 0;
        rotated = true;
        setRotatingState({ cardId: card.id, angle: nextAngle });
        updateCard(card.id, { rotation: nextAngle }, false);
      };

      const finishRotate = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', finishRotate);
        window.removeEventListener('pointercancel', finishRotate);
        window.removeEventListener('blur', finishRotate);
        setRotatingState(null);
        if (rotated) pushUndoSnapshot(snapshot);
      };

      setRotatingState({ cardId: card.id, angle: Math.round(startRotation) });
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', finishRotate);
      window.addEventListener('pointercancel', finishRotate);
      window.addEventListener('blur', finishRotate);
    },
    [isReadOnly, pushUndoSnapshot, updateCard]
  );

  // Port Drag to Create Smart Arrow (prompts for card type if dropped on blank canvas)
  const handleStartPortDrag = useCallback(
    (fromCardId: string, fromPort: PortSide, e: React.PointerEvent) => {
      if (isReadOnly) return;
      const fromCard = workspaceRef.current.cards[fromCardId];
      if (!fromCard) return;
      setPendingArrowDrop(null);
      const fromRect = getCardCanvasRect(fromCard, workspaceRef.current.cards);
      const fromPoint = getPortPosition(fromRect, fromPort, fromCard.rotation ?? 0);

      let latestTarget: { cardId?: string; port?: PortSide; pt: Point } = { pt: fromPoint };

      const onMove = (ev: PointerEvent) => {
        const worldPt = clientToWorld(ev.clientX, ev.clientY);
        let hoveredId: string | undefined;
        let hoveredPort: PortSide | undefined;
        let snapPt = worldPt;

        const candidates = Object.values(workspaceRef.current.cards)
          .filter((c) => c.boardId === activeBoard.id && c.id !== fromCardId && c.type !== 'section')
          .sort((a, b) => b.zIndex - a.zIndex);

        for (const cand of candidates) {
          const r = getCardCanvasRect(cand, workspaceRef.current.cards);
          const rot = cand.rotation ?? 0;
          if (isPointInsideRotatedRect(worldPt, r, rot, 12)) {
            hoveredId = cand.id;
            hoveredPort = findNearestPort(r, worldPt, rot);
            snapPt = getPortPosition(r, hoveredPort, rot);
            break;
          }
        }

        latestTarget = { cardId: hoveredId, port: hoveredPort, pt: snapPt };
        setArrowTargetCardId(hoveredId ?? null);
        setDraftArrow({
          fromCardId,
          fromPort,
          fromPoint,
          toCardId: hoveredId,
          toPort: hoveredPort,
          toPoint: snapPt,
        });
      };

      const onUp = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        setArrowTargetCardId(null);

        const dist = Math.hypot(latestTarget.pt.x - fromPoint.x, latestTarget.pt.y - fromPoint.y);
        if (latestTarget.cardId) {
          setDraftArrow(null);
          addConnection({
            fromCardId,
            fromPort,
            toCardId: latestTarget.cardId,
            toPort: latestTarget.port,
            curveStyle: 'bezier',
            lineStyle: 'solid',
            strokeWidth: 2,
            startHead: 'none',
            endHead: 'arrow',
            color: '#8E8E93',
          });
        } else if (dist > 24) {
          setDraftArrow({
            fromCardId,
            fromPort,
            fromPoint,
            toPoint: latestTarget.pt,
          });
          setPendingArrowDrop({
            fromCardId,
            fromPort,
            fromPoint,
            worldX: latestTarget.pt.x,
            worldY: latestTarget.pt.y,
            clientX: ev.clientX,
            clientY: ev.clientY,
          });
        } else {
          setDraftArrow(null);
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [activeBoard.id, addConnection, clientToWorld, isReadOnly]
  );

  const handleSpawnConnectedCard = useCallback(
    (type: CardType) => {
      if (!pendingArrowDrop) return;
      const { fromCardId, fromPort, fromPoint, worldX, worldY } = pendingArrowDrop;
      const dims = getDefaultCardDimensions(type);
      const dx = worldX - fromPoint.x;
      const dy = worldY - fromPoint.y;

      let toPort: PortSide;
      let centerX = worldX;
      let centerY = worldY;

      if (Math.abs(dx) >= Math.abs(dy)) {
        if (dx >= 0) {
          toPort = 'left';
          centerX = worldX + dims.width / 2;
        } else {
          toPort = 'right';
          centerX = worldX - dims.width / 2;
        }
      } else {
        if (dy >= 0) {
          toPort = 'top';
          centerY = worldY + dims.height / 2;
        } else {
          toPort = 'bottom';
          centerY = worldY - dims.height / 2;
        }
      }

      const newCardId = createCardAt(type, centerX, centerY);
      addConnection({
        fromCardId,
        fromPort,
        toCardId: newCardId,
        toPort,
        curveStyle: 'bezier',
        lineStyle: 'solid',
        strokeWidth: 2,
        startHead: 'none',
        endHead: 'arrow',
        color: '#8E8E93',
      });

      setPendingArrowDrop(null);
      setDraftArrow(null);
      if (toolMode === 'arrow') setToolMode('select');
    },
    [addConnection, createCardAt, pendingArrowDrop, setToolMode, toolMode]
  );

  const handleKeepArrowOnly = useCallback(() => {
    if (!pendingArrowDrop) return;
    addConnection({
      fromCardId: pendingArrowDrop.fromCardId,
      fromPort: pendingArrowDrop.fromPort,
      toCardId: null,
      toX: Math.round(pendingArrowDrop.worldX),
      toY: Math.round(pendingArrowDrop.worldY),
      curveStyle: 'bezier',
      lineStyle: 'solid',
      strokeWidth: 2,
      startHead: 'none',
      endHead: 'arrow',
      color: '#8E8E93',
    });
    setPendingArrowDrop(null);
    setDraftArrow(null);
  }, [addConnection, pendingArrowDrop]);

  const startCanvasPan = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      setIsPanning(true);
      const startX = e.clientX;
      const startY = e.clientY;
      const startPanX = viewportRef.current.panX;
      const startPanY = viewportRef.current.panY;

      const onMove = (ev: PointerEvent) => {
        setViewport((prev) => ({
          ...prev,
          panX: startPanX + (ev.clientX - startX),
          panY: startPanY + (ev.clientY - startY),
        }));
      };
      const finishPan = () => {
        setIsPanning(false);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', finishPan);
        window.removeEventListener('pointercancel', finishPan);
        window.removeEventListener('blur', finishPan);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', finishPan);
      window.addEventListener('pointercancel', finishPan);
      window.addEventListener('blur', finishPan);
    },
    [setViewport]
  );

  // Empty Canvas Pointer Down: Pan, Arrow Draw, or Marquee Selection
  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (pendingArrowDrop) {
      setPendingArrowDrop(null);
      setDraftArrow(null);
    }
    const isMiddle = e.button === 1;
    const panActive = isMiddle || spacePressed || toolMode === 'hand';

    if (panActive) {
      startCanvasPan(e);
      return;
    }

    if (e.button !== 0) return;

    setSelectedConnectionId(null);

    if (toolMode === 'arrow' && !isReadOnly) {
      const startPt = clientToWorld(e.clientX, e.clientY);
      let endPt = startPt;
      const onMove = (ev: PointerEvent) => {
        endPt = clientToWorld(ev.clientX, ev.clientY);
        setDraftArrow({ fromPoint: startPt, toPoint: endPt });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        setDraftArrow(null);
        if (Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y) > 20) {
          addConnection({
            fromCardId: null,
            fromX: Math.round(startPt.x),
            fromY: Math.round(startPt.y),
            toCardId: null,
            toX: Math.round(endPt.x),
            toY: Math.round(endPt.y),
            curveStyle: 'bezier',
            lineStyle: 'solid',
            strokeWidth: 2,
            startHead: 'none',
            endHead: 'arrow',
            color: '#8E8E93',
          });
        }
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      return;
    }

    // Marquee selection box
    const startWorld = clientToWorld(e.clientX, e.clientY);
    if (!e.shiftKey) setSelectedCardIds([]);

    const onMove = (ev: PointerEvent) => {
      const curWorld = clientToWorld(ev.clientX, ev.clientY);
      const box: Rect = {
        x: Math.min(startWorld.x, curWorld.x),
        y: Math.min(startWorld.y, curWorld.y),
        width: Math.abs(curWorld.x - startWorld.x),
        height: Math.abs(curWorld.y - startWorld.y),
      };
      setMarquee(box);
      const hits = boardCards
        .filter((c) => !c.parentColumnId && rectsIntersect(box, getCardCanvasRect(c, workspace.cards)))
        .map((c) => c.id);
      setSelectedCardIds(hits);
    };

    const onUp = () => {
      setMarquee(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Drag & drop from Left Dock OR Desktop files
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsFileDraggingOver(false);
    if (isReadOnly) return;

    const worldPt = clientToWorld(e.clientX, e.clientY);
    const cardType = e.dataTransfer.getData('application/x-atelier-card') as CardType;
    if (cardType) {
      createCardAt(cardType, worldPt.x, worldPt.y);
      return;
    }

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      let offset = 0;
      for (const file of files) {
        const mediaId = createId('media');
        await saveMediaBlob(mediaId, file);
        if (file.type.startsWith('image/')) {
          createCardAt('image', worldPt.x + offset, worldPt.y + offset, {
            imageSrc: `idb://${mediaId}`,
            mediaId,
            caption: file.name.replace(/\.[^.]+$/, ''),
            imageFit: 'cover',
          });
        } else {
          const isAudio =
            file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(file.name);
          createCardAt('file', worldPt.x + offset, worldPt.y + offset, {
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || 'application/octet-stream',
            fileSrc: `idb://${mediaId}`,
            isAudio,
          });
        }
        offset += 28;
      }
      showToast(`Added ${files.length} file${files.length > 1 ? 's' : ''} to board`);
    }
  };

  const freeformCards = useMemo(() => {
    return boardCards
      .filter((c) => !c.parentColumnId)
      .sort((a, b) => a.zIndex - b.zIndex);
  }, [boardCards]);

  const gridSize = 24 * viewport.zoom;
  const gridOffsetX = ((viewport.panX % gridSize) + gridSize) % gridSize;
  const gridOffsetY = ((viewport.panY % gridSize) + gridSize) % gridSize;

  const cursorClass = isPanning
    ? 'cursor-grabbing'
    : spacePressed || toolMode === 'hand'
    ? 'cursor-grab'
    : toolMode === 'arrow'
    ? 'cursor-crosshair'
    : 'cursor-default';

  return (
    <div
      ref={containerRef}
      onClickCapture={(e) => {
        if (suppressNextClickRef.current) {
          suppressNextClickRef.current = false;
          e.stopPropagation();
          e.preventDefault();
        }
      }}
      onPointerDown={handleCanvasPointerDown}
      onDoubleClick={(e) => {
        if (isReadOnly || toolMode === 'hand' || spacePressed) return;
        const target = e.target as HTMLElement;
        if (target.closest('[data-card-id]')) return;
        const pt = clientToWorld(e.clientX, e.clientY);
        createCardAt('note', pt.x, pt.y);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        const pt = clientToWorld(e.clientX, e.clientY);
        onOpenContextMenu({
          x: e.clientX,
          y: e.clientY,
          worldX: pt.x,
          worldY: pt.y,
          cardId: null,
        });
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!isReadOnly && e.dataTransfer.types.includes('Files')) {
          setIsFileDraggingOver(true);
        }
      }}
      onDragLeave={() => setIsFileDraggingOver(false)}
      onDrop={handleDrop}
      className={`relative w-full h-full overflow-hidden transition-colors ${getBoardBackgroundClass(
        activeBoard.background
      )} ${cursorClass}`}
      style={
        activeBoard.showGrid
          ? {
              backgroundImage:
                workspace.theme === 'dark'
                  ? 'radial-gradient(circle, rgba(255,255,255,0.10) 1px, transparent 1px)'
                  : 'radial-gradient(circle, rgba(0,0,0,0.09) 1px, transparent 1px)',
              backgroundSize: `${gridSize}px ${gridSize}px`,
              backgroundPosition: `${gridOffsetX}px ${gridOffsetY}px`,
            }
          : undefined
      }
    >
      {/* Spatial Pan + Native-Resolution Vector/DOM Zoom Layer */}
      <div
        className="absolute"
        onPointerDownCapture={(e) => {
          const isMiddle = e.button === 1;
          if (isMiddle || toolMode === 'hand' || (spacePressed && !isTypingTarget(e.target))) {
            e.stopPropagation();
            startCanvasPan(e);
          }
        }}
        style={{
          left: viewport.panX,
          top: viewport.panY,
        }}
      >
        <div
          className="relative"
          style={{
            zoom: viewport.zoom,
          }}
        >
        {freeformCards.map((card) => (
          <CanvasCardWrapper
            key={card.id}
            card={card}
            isSelected={selectedCardIds.includes(card.id)}
            isHighlighted={highlightedCardId === card.id}
            isArrowTarget={arrowTargetCardId === card.id}
            columnDropTarget={columnDropTarget}
            rotatingAngle={rotatingState?.cardId === card.id ? rotatingState.angle : null}
            onStartCardDrag={handleStartCardDrag}
            onStartChildDrag={handleStartChildDrag}
            onStartResize={handleStartResize}
            onStartRotate={handleStartRotate}
            onStartPortDrag={handleStartPortDrag}
            onCardContextMenu={(c, ev) => {
              const pt = clientToWorld(ev.clientX, ev.clientY);
              onOpenContextMenu({
                x: ev.clientX,
                y: ev.clientY,
                worldX: pt.x,
                worldY: pt.y,
                cardId: c.id,
              });
            }}
          />
        ))}

        {/* SVG Smart Arrows Layer */}
        <ArrowLayer draftArrow={draftArrow} />

        {/* Alignment Snap Guides */}
        {guides.map((g, i) =>
          g.orientation === 'vertical' ? (
            <div
              key={`gv-${i}`}
              className="absolute top-0 pointer-events-none bg-[#007AFF] dark:bg-[#0A84FF]"
              style={{
                left: g.pos,
                top: g.start,
                width: 1 / viewport.zoom,
                height: g.end - g.start,
                zIndex: 2000,
              }}
            />
          ) : (
            <div
              key={`gh-${i}`}
              className="absolute left-0 pointer-events-none bg-[#007AFF] dark:bg-[#0A84FF]"
              style={{
                top: g.pos,
                left: g.start,
                height: 1 / viewport.zoom,
                width: g.end - g.start,
                zIndex: 2000,
              }}
            />
          )
        )}

        {/* Marquee Selection Box */}
        {marquee && (
          <div
            className="absolute pointer-events-none border border-[#007AFF] dark:border-[#0A84FF] bg-[#007AFF]/[0.08] dark:bg-[#0A84FF]/[0.12] rounded-md"
            style={{
              left: marquee.x,
              top: marquee.y,
              width: marquee.width,
              height: marquee.height,
              zIndex: 2500,
            }}
          />
        )}
        </div>
      </div>

      {/* Desktop File Drop Indicator */}
      {isFileDraggingOver && (
        <div className="absolute inset-4 z-50 rounded-3xl border-2 border-dashed border-[#007AFF]/50 dark:border-[#0A84FF]/50 bg-[#007AFF]/[0.04] dark:bg-[#0A84FF]/[0.06] backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="px-6 py-3 rounded-full bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_16px_40px_rgba(0,0,0,0.14)] text-[14px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
            Drop images, audio, or files onto board
          </div>
        </div>
      )}

      {/* Floating Arrow-Drop Card Picker (when dragging arrow into blank canvas) */}
      <AnimatePresence>
        {pendingArrowDrop && !presentationMode && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 4 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              left: Math.max(16, Math.min(window.innerWidth - 316, pendingArrowDrop.clientX + 12)),
              top: Math.max(68, Math.min(window.innerHeight - 360, pendingArrowDrop.clientY - 24)),
            }}
            className="no-print fixed z-50 w-[300px] rounded-2xl bg-white/92 dark:bg-[#1C1C1E]/95 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_20px_54px_rgba(0,0,0,0.22)] p-3.5 font-sf-pro"
          >
            <div className="flex items-start justify-between gap-2 pb-2.5 mb-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div>
                <h4 className="font-sf-pro text-[13.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Add & connect card
                </h4>
                <p className="font-sf-compact text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                  Choose the type of card to place here
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingArrowDrop(null);
                  setDraftArrow(null);
                }}
                className="p-1 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#8E8E93]"
              >
                <SFX className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {ARROW_DROP_OPTIONS.map(({ type, label, Icon }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleSpawnConnectedCard(type)}
                  className="group px-2.5 py-2 rounded-xl bg-[#F5F5F7]/80 dark:bg-[#2C2C2E]/80 hover:bg-[#007AFF] dark:hover:bg-[#0A84FF] text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-white flex items-center gap-2 transition-colors text-left"
                >
                  <Icon className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] group-hover:text-white shrink-0" />
                  <span className="font-sf-compact text-[12px] font-medium truncate">{label}</span>
                </button>
              ))}
            </div>

            <div className="mt-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleKeepArrowOnly}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-sf-compact text-[11.5px] font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <SFArrowUpRight className="w-3 h-3" />
                Arrow only
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingArrowDrop(null);
                  setDraftArrow(null);
                }}
                className="px-2.5 py-1 rounded-lg font-sf-compact text-[11.5px] text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-white"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Contextual Inspectors */}
      {!presentationMode && (
        <>
          <SelectionBar onExportSelected={onOpenExport} />
          <ArrowInspector />
        </>
      )}

      {/* Minimap */}
      <Minimap canvasWidth={canvasSize.width} canvasHeight={canvasSize.height} />
    </div>
  );
};
