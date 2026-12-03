import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { createDemoWorkspace } from '../data/demoWorkspace';
import { createSpaceFromTemplate } from '../data/spaceTemplates';
import { auth, googleProvider } from '../firebase';
import {
  Board,
  BoardBgStyle,
  CardItem,
  CardType,
  Connection,
  PortSide,
  SearchResultItem,
  SpaceKind,
  ToolMode,
  ViewportState,
  WorkspaceData,
  WorkspaceTag,
} from '../types/workspace';
import {
  ensureUserProfileAndSeedIfEmpty,
  fetchMediaBlobFromCloud,
  KnownRemoteIds,
  pushWorkspaceDiffToCloud,
  subscribeToCloudWorkspace,
  syncLocalMediaReferencesForWorkspace,
  uploadMediaBlobToCloud,
} from '../utils/cloudSync';
import { getCardCanvasRect, getColumnChildren } from '../utils/geometry';
import { decodeShareFromHash } from '../utils/share';
import { proofreadHtml, proofreadText } from '../utils/spellingGrammar';
import { loadWorkspace, saveWorkspace, setCloudMediaHooks } from '../utils/storage';

interface HistoryState {
  past: WorkspaceData[];
  present: WorkspaceData;
  future: WorkspaceData[];
}

export type AlignMode =
  | 'left'
  | 'center-h'
  | 'right'
  | 'top'
  | 'center-v'
  | 'bottom'
  | 'distribute-h'
  | 'distribute-v';

type WorkspaceAction =
  | { type: 'LOAD_WORKSPACE'; data: WorkspaceData }
  | { type: 'SET_ACTIVE_BOARD'; boardId: string }
  | { type: 'SET_THEME'; theme: 'light' | 'dark' }
  | { type: 'UPDATE_BOARD'; boardId: string; patch: Partial<Board> }
  | { type: 'CREATE_BOARD'; board: Board }
  | { type: 'ADD_CARD'; card: CardItem; newSubBoard?: Board }
  | { type: 'UPDATE_CARD'; cardId: string; patch: Partial<CardItem> }
  | { type: 'UPDATE_CARDS_BATCH'; patches: Record<string, Partial<CardItem>> }
  | { type: 'DELETE_CARDS'; cardIds: string[] }
  | { type: 'DUPLICATE_CARDS'; cardIds: string[]; offset?: number; newIds: Record<string, string>; newSubBoards?: Board[] }
  | { type: 'REORDER_ZINDEX'; cardIds: string[]; mode: 'front' | 'back' | 'forward' | 'backward' }
  | { type: 'SET_LAYER_ORDER'; orderedIds: string[] }
  | { type: 'ALIGN_CARDS'; cardIds: string[]; mode: AlignMode }
  | { type: 'ATTACH_TO_COLUMN'; cardId: string; columnId: string; targetIndex?: number }
  | { type: 'DETACH_FROM_COLUMN'; cardId: string; x: number; y: number }
  | { type: 'MOVE_CARDS_TO_BOARD'; cardIds: string[]; targetBoardId: string }
  | { type: 'ADD_CONNECTION'; connection: Connection }
  | { type: 'UPDATE_CONNECTION'; connectionId: string; patch: Partial<Connection> }
  | { type: 'DELETE_CONNECTIONS'; connectionIds: string[] }
  | { type: 'CREATE_SPACE'; boards: Board[]; cards: CardItem[]; connections: Connection[]; rootBoardId: string }
  | { type: 'DELETE_SPACE'; boardId: string }
  | { type: 'SET_AUTO_GRAMMAR'; enabled: boolean }
  | { type: 'CREATE_TAG'; tag: WorkspaceTag }
  | { type: 'UPDATE_TAG'; tagId: string; patch: Partial<Pick<WorkspaceTag, 'label' | 'color'>> }
  | { type: 'DELETE_TAG'; tagId: string }
  | { type: 'TOGGLE_CARD_TAG'; cardIds: string[]; tagId: string }
  | { type: 'TOGGLE_BOARD_TAG'; boardId: string; tagId: string }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'PUSH_SNAPSHOT'; snapshot: WorkspaceData }
  | { type: 'SYNC_FROM_CLOUD'; data: WorkspaceData };

const MAX_HISTORY = 60;

function workspaceReducer(state: WorkspaceData, action: WorkspaceAction): WorkspaceData {
  switch (action.type) {
    case 'LOAD_WORKSPACE':
      return action.data;

    case 'SET_ACTIVE_BOARD':
      if (!state.boards[action.boardId]) return state;
      return { ...state, activeBoardId: action.boardId };

    case 'SET_THEME':
      return { ...state, theme: action.theme };

    case 'UPDATE_BOARD': {
      const board = state.boards[action.boardId];
      if (!board) return state;
      return {
        ...state,
        boards: {
          ...state.boards,
          [action.boardId]: { ...board, ...action.patch, updatedAt: Date.now() },
        },
      };
    }

    case 'CREATE_BOARD':
      return {
        ...state,
        boards: { ...state.boards, [action.board.id]: action.board },
      };

    case 'CREATE_SPACE': {
      const nextBoards = { ...state.boards };
      for (const b of action.boards) nextBoards[b.id] = b;
      const nextCards = { ...state.cards };
      for (const c of action.cards) nextCards[c.id] = c;
      const nextConns = { ...state.connections };
      for (const conn of action.connections) nextConns[conn.id] = conn;
      return {
        ...state,
        boards: nextBoards,
        cards: nextCards,
        connections: nextConns,
        activeBoardId: action.rootBoardId,
      };
    }

    case 'DELETE_SPACE': {
      const toRemoveBoards = new Set<string>([action.boardId]);
      let added = true;
      while (added) {
        added = false;
        for (const b of Object.values(state.boards)) {
          if (b.parentId && toRemoveBoards.has(b.parentId) && !toRemoveBoards.has(b.id)) {
            toRemoveBoards.add(b.id);
            added = true;
          }
        }
      }
      const nextBoards: Record<string, Board> = {};
      for (const [id, b] of Object.entries(state.boards)) {
        if (!toRemoveBoards.has(id)) nextBoards[id] = b;
      }
      const remainingTop = Object.values(nextBoards).find((b) => b.parentId === null) ?? Object.values(nextBoards)[0];
      if (!remainingTop) return state;

      const nextCards: Record<string, CardItem> = {};
      for (const [id, c] of Object.entries(state.cards)) {
        if (!toRemoveBoards.has(c.boardId)) nextCards[id] = c;
      }
      const nextConns: Record<string, Connection> = {};
      for (const [id, conn] of Object.entries(state.connections)) {
        if (!toRemoveBoards.has(conn.boardId)) nextConns[id] = conn;
      }
      return {
        ...state,
        boards: nextBoards,
        cards: nextCards,
        connections: nextConns,
        activeBoardId: toRemoveBoards.has(state.activeBoardId) ? remainingTop.id : state.activeBoardId,
      };
    }

    case 'ADD_CARD': {
      const nextBoards = action.newSubBoard
        ? { ...state.boards, [action.newSubBoard.id]: action.newSubBoard }
        : state.boards;
      return {
        ...state,
        boards: nextBoards,
        cards: { ...state.cards, [action.card.id]: action.card },
      };
    }

    case 'UPDATE_CARD': {
      const existing = state.cards[action.cardId];
      if (!existing) return state;
      const updatedCard = { ...existing, ...action.patch };
      let nextBoards = state.boards;
      if (existing.type === 'board' && existing.targetBoardId && action.patch.title !== undefined) {
        const linked = state.boards[existing.targetBoardId];
        if (linked) {
          nextBoards = {
            ...state.boards,
            [linked.id]: { ...linked, title: action.patch.title || 'Untitled Board', updatedAt: Date.now() },
          };
        }
      }
      return {
        ...state,
        boards: nextBoards,
        cards: { ...state.cards, [action.cardId]: updatedCard },
      };
    }

    case 'UPDATE_CARDS_BATCH': {
      const nextCards = { ...state.cards };
      for (const [id, patch] of Object.entries(action.patches)) {
        if (nextCards[id]) {
          nextCards[id] = { ...nextCards[id], ...patch };
        }
      }
      return { ...state, cards: nextCards };
    }

    case 'DELETE_CARDS': {
      const toDelete = new Set(action.cardIds);
      // Also delete children inside deleted columns
      for (const card of Object.values(state.cards)) {
        if (card.parentColumnId && toDelete.has(card.parentColumnId)) {
          toDelete.add(card.id);
        }
      }
      const nextCards: Record<string, CardItem> = {};
      for (const [id, card] of Object.entries(state.cards)) {
        if (!toDelete.has(id)) nextCards[id] = card;
      }
      const nextConns: Record<string, Connection> = {};
      for (const [id, conn] of Object.entries(state.connections)) {
        if (
          (!conn.fromCardId || !toDelete.has(conn.fromCardId)) &&
          (!conn.toCardId || !toDelete.has(conn.toCardId))
        ) {
          nextConns[id] = conn;
        }
      }
      return { ...state, cards: nextCards, connections: nextConns };
    }

    case 'DUPLICATE_CARDS': {
      const offset = action.offset ?? 28;
      const nextCards = { ...state.cards };
      const nextBoards = { ...state.boards };
      if (action.newSubBoards) {
        for (const nb of action.newSubBoards) {
          nextBoards[nb.id] = nb;
        }
      }
      let maxZ = Math.max(10, ...Object.values(state.cards).map((c) => c.zIndex));
      for (const id of action.cardIds) {
        const orig = state.cards[id];
        const newId = action.newIds[id];
        if (!orig || !newId) continue;
        maxZ++;
        nextCards[newId] = {
          ...JSON.parse(JSON.stringify(orig)),
          id: newId,
          x: orig.x + offset,
          y: orig.y + offset,
          zIndex: maxZ,
          parentColumnId: null,
          columnOrder: undefined,
        };
      }
      return { ...state, boards: nextBoards, cards: nextCards };
    }

    case 'REORDER_ZINDEX': {
      const targetSet = new Set(action.cardIds);
      const freeform = Object.values(state.cards)
        .filter((c) => c.boardId === state.activeBoardId && !c.parentColumnId)
        .sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id));

      if (freeform.length === 0) return state;

      let reordered = [...freeform];
      if (action.mode === 'front') {
        reordered = [
          ...freeform.filter((c) => !targetSet.has(c.id)),
          ...freeform.filter((c) => targetSet.has(c.id)),
        ];
      } else if (action.mode === 'back') {
        reordered = [
          ...freeform.filter((c) => targetSet.has(c.id)),
          ...freeform.filter((c) => !targetSet.has(c.id)),
        ];
      } else if (action.mode === 'forward') {
        for (let i = reordered.length - 2; i >= 0; i--) {
          if (targetSet.has(reordered[i].id) && !targetSet.has(reordered[i + 1].id)) {
            [reordered[i], reordered[i + 1]] = [reordered[i + 1], reordered[i]];
          }
        }
      } else if (action.mode === 'backward') {
        for (let i = 1; i < reordered.length; i++) {
          if (targetSet.has(reordered[i].id) && !targetSet.has(reordered[i - 1].id)) {
            [reordered[i - 1], reordered[i]] = [reordered[i], reordered[i - 1]];
          }
        }
      }

      const nextCards = { ...state.cards };
      reordered.forEach((c, idx) => {
        nextCards[c.id] = { ...nextCards[c.id], zIndex: idx + 1 };
      });
      return { ...state, cards: nextCards };
    }

    case 'SET_LAYER_ORDER': {
      const nextCards = { ...state.cards };
      action.orderedIds.forEach((id, idx) => {
        if (nextCards[id]) {
          nextCards[id] = { ...nextCards[id], zIndex: idx + 1 };
        }
      });
      return { ...state, cards: nextCards };
    }

    case 'ALIGN_CARDS': {
      const targets = action.cardIds
        .map((id) => state.cards[id])
        .filter((c): c is CardItem => Boolean(c && !c.parentColumnId && !c.locked));
      if (targets.length < 2) return state;

      const rects = targets.map((c) => ({
        card: c,
        rect: getCardCanvasRect(c, state.cards),
      }));
      const nextCards = { ...state.cards };

      const minX = Math.min(...rects.map((r) => r.rect.x));
      const maxX = Math.max(...rects.map((r) => r.rect.x + r.rect.width));
      const midX = (minX + maxX) / 2;
      const minY = Math.min(...rects.map((r) => r.rect.y));
      const maxY = Math.max(...rects.map((r) => r.rect.y + r.rect.height));
      const midY = (minY + maxY) / 2;

      if (action.mode === 'left') {
        for (const r of rects) nextCards[r.card.id] = { ...r.card, x: Math.round(minX) };
      } else if (action.mode === 'center-h') {
        for (const r of rects) {
          nextCards[r.card.id] = { ...r.card, x: Math.round(midX - r.rect.width / 2) };
        }
      } else if (action.mode === 'right') {
        for (const r of rects) {
          nextCards[r.card.id] = { ...r.card, x: Math.round(maxX - r.rect.width) };
        }
      } else if (action.mode === 'top') {
        for (const r of rects) nextCards[r.card.id] = { ...r.card, y: Math.round(minY) };
      } else if (action.mode === 'center-v') {
        for (const r of rects) {
          nextCards[r.card.id] = { ...r.card, y: Math.round(midY - r.rect.height / 2) };
        }
      } else if (action.mode === 'bottom') {
        for (const r of rects) {
          nextCards[r.card.id] = { ...r.card, y: Math.round(maxY - r.rect.height) };
        }
      } else if (action.mode === 'distribute-h' && rects.length >= 3) {
        const sorted = [...rects].sort((a, b) => a.rect.x - b.rect.x);
        const totalWidths = sorted.reduce((sum, r) => sum + r.rect.width, 0);
        const span = maxX - minX;
        const gap = (span - totalWidths) / (sorted.length - 1);
        let cursor = minX;
        for (const r of sorted) {
          nextCards[r.card.id] = { ...r.card, x: Math.round(cursor) };
          cursor += r.rect.width + gap;
        }
      } else if (action.mode === 'distribute-v' && rects.length >= 3) {
        const sorted = [...rects].sort((a, b) => a.rect.y - b.rect.y);
        const totalHeights = sorted.reduce((sum, r) => sum + r.rect.height, 0);
        const span = maxY - minY;
        const gap = (span - totalHeights) / (sorted.length - 1);
        let cursor = minY;
        for (const r of sorted) {
          nextCards[r.card.id] = { ...r.card, y: Math.round(cursor) };
          cursor += r.rect.height + gap;
        }
      }
      return { ...state, cards: nextCards };
    }

    case 'ATTACH_TO_COLUMN': {
      const card = state.cards[action.cardId];
      const col = state.cards[action.columnId];
      if (!card || !col || col.type !== 'column' || card.type === 'column' || card.type === 'section') {
        return state;
      }

      const existingSiblings = getColumnChildren(col.id, state.cards).filter((s) => s.id !== card.id);
      const idx =
        action.targetIndex !== undefined
          ? Math.max(0, Math.min(existingSiblings.length, action.targetIndex))
          : existingSiblings.length;

      existingSiblings.splice(idx, 0, card);

      const nextCards = { ...state.cards };
      existingSiblings.forEach((item, order) => {
        nextCards[item.id] = {
          ...nextCards[item.id],
          parentColumnId: col.id,
          columnOrder: order,
          zIndex: col.zIndex + order + 1,
        };
      });
      return { ...state, cards: nextCards };
    }

    case 'DETACH_FROM_COLUMN': {
      const card = state.cards[action.cardId];
      if (!card) return state;
      const oldColId = card.parentColumnId;
      const nextCards = { ...state.cards };
      const maxZ = Math.max(10, ...Object.values(state.cards).map((c) => c.zIndex));

      nextCards[card.id] = {
        ...card,
        parentColumnId: null,
        columnOrder: undefined,
        x: action.x,
        y: action.y,
        zIndex: maxZ + 1,
      };

      if (oldColId) {
        const remaining = getColumnChildren(oldColId, nextCards);
        remaining.forEach((item, order) => {
          nextCards[item.id] = { ...item, columnOrder: order };
        });
      }
      return { ...state, cards: nextCards };
    }

    case 'MOVE_CARDS_TO_BOARD': {
      if (!state.boards[action.targetBoardId]) return state;
      const moveSet = new Set(action.cardIds);
      const nextCards = { ...state.cards };

      for (const c of Object.values(state.cards)) {
        if (c.parentColumnId && moveSet.has(c.parentColumnId)) {
          moveSet.add(c.id);
        }
      }

      let offsetIdx = 0;
      for (const id of moveSet) {
        const c = nextCards[id];
        if (!c) continue;
        const detaching = c.parentColumnId && !moveSet.has(c.parentColumnId);
        nextCards[id] = {
          ...c,
          boardId: action.targetBoardId,
          parentColumnId: detaching ? null : c.parentColumnId,
          x: detaching ? 120 + offsetIdx * 24 : c.x,
          y: detaching ? 120 + offsetIdx * 24 : c.y,
        };
        offsetIdx++;
      }

      const nextConns = { ...state.connections };
      for (const [cid, conn] of Object.entries(nextConns)) {
        const fMoved = conn.fromCardId ? moveSet.has(conn.fromCardId) : false;
        const tMoved = conn.toCardId ? moveSet.has(conn.toCardId) : false;
        if (fMoved && tMoved) {
          nextConns[cid] = { ...conn, boardId: action.targetBoardId };
        } else if (fMoved || tMoved) {
          delete nextConns[cid];
        }
      }

      return { ...state, cards: nextCards, connections: nextConns };
    }

    case 'ADD_CONNECTION':
      return {
        ...state,
        connections: { ...state.connections, [action.connection.id]: action.connection },
      };

    case 'UPDATE_CONNECTION': {
      const existing = state.connections[action.connectionId];
      if (!existing) return state;
      return {
        ...state,
        connections: {
          ...state.connections,
          [action.connectionId]: { ...existing, ...action.patch },
        },
      };
    }

    case 'DELETE_CONNECTIONS': {
      const del = new Set(action.connectionIds);
      const nextConns: Record<string, Connection> = {};
      for (const [id, conn] of Object.entries(state.connections)) {
        if (!del.has(id)) nextConns[id] = conn;
      }
      return { ...state, connections: nextConns };
    }

    case 'SET_AUTO_GRAMMAR':
      return { ...state, autoGrammar: action.enabled };

    case 'CREATE_TAG': {
      const existing = state.tags ?? [];
      if (existing.some((t) => t.id === action.tag.id)) return state;
      return { ...state, tags: [...existing, action.tag] };
    }

    case 'UPDATE_TAG': {
      const existing = state.tags ?? [];
      return {
        ...state,
        tags: existing.map((t) => (t.id === action.tagId ? { ...t, ...action.patch } : t)),
      };
    }

    case 'DELETE_TAG': {
      const nextTags = (state.tags ?? []).filter((t) => t.id !== action.tagId);
      const nextCards: Record<string, CardItem> = {};
      for (const [id, card] of Object.entries(state.cards)) {
        nextCards[id] = card.tagIds?.includes(action.tagId)
          ? { ...card, tagIds: card.tagIds.filter((tid) => tid !== action.tagId) }
          : card;
      }
      const nextBoards: Record<string, Board> = {};
      for (const [id, b] of Object.entries(state.boards)) {
        nextBoards[id] = b.tagIds?.includes(action.tagId)
          ? { ...b, tagIds: b.tagIds.filter((tid) => tid !== action.tagId) }
          : b;
      }
      return { ...state, tags: nextTags, cards: nextCards, boards: nextBoards };
    }

    case 'TOGGLE_CARD_TAG': {
      const nextCards = { ...state.cards };
      const allHave = action.cardIds.every((id) =>
        nextCards[id]?.tagIds?.includes(action.tagId)
      );
      for (const id of action.cardIds) {
        const card = nextCards[id];
        if (!card) continue;
        const cur = card.tagIds ?? [];
        const nextIds = allHave
          ? cur.filter((tid) => tid !== action.tagId)
          : cur.includes(action.tagId)
          ? cur
          : [...cur, action.tagId];
        nextCards[id] = { ...card, tagIds: nextIds };
      }
      return { ...state, cards: nextCards };
    }

    case 'TOGGLE_BOARD_TAG': {
      const board = state.boards[action.boardId];
      if (!board) return state;
      const cur = board.tagIds ?? [];
      const nextIds = cur.includes(action.tagId)
        ? cur.filter((tid) => tid !== action.tagId)
        : [...cur, action.tagId];
      return {
        ...state,
        boards: {
          ...state.boards,
          [board.id]: { ...board, tagIds: nextIds, updatedAt: Date.now() },
        },
      };
    }

    default:
      return state;
  }
}

function historyReducer(
  state: HistoryState,
  { action, recordHistory }: { action: WorkspaceAction; recordHistory: boolean }
): HistoryState {
  if (action.type === 'UNDO') {
    if (state.past.length === 0) return state;
    const prev = state.past[state.past.length - 1];
    return {
      past: state.past.slice(0, -1),
      present: { ...prev, activeBoardId: state.present.activeBoardId, theme: state.present.theme },
      future: [state.present, ...state.future].slice(0, MAX_HISTORY),
    };
  }
  if (action.type === 'REDO') {
    if (state.future.length === 0) return state;
    const next = state.future[0];
    return {
      past: [...state.past, state.present].slice(-MAX_HISTORY),
      present: { ...next, activeBoardId: state.present.activeBoardId, theme: state.present.theme },
      future: state.future.slice(1),
    };
  }
  if (action.type === 'PUSH_SNAPSHOT') {
    return {
      past: [...state.past, action.snapshot].slice(-MAX_HISTORY),
      present: state.present,
      future: [],
    };
  }
  if (action.type === 'LOAD_WORKSPACE') {
    return {
      past: [],
      present: action.data,
      future: [],
    };
  }
  if (action.type === 'SYNC_FROM_CLOUD') {
    return {
      ...state,
      present: action.data,
    };
  }

  const nextPresent = workspaceReducer(state.present, action);
  if (nextPresent === state.present) return state;

  if (!recordHistory) {
    return { ...state, present: nextPresent };
  }

  return {
    past: [...state.past, state.present].slice(-MAX_HISTORY),
    present: nextPresent,
    future: [],
  };
}

export interface WorkspaceContextValue {
  workspace: WorkspaceData;
  activeBoard: Board;
  boardCards: CardItem[];
  boardConnections: Connection[];
  breadcrumbs: Board[];
  canUndo: boolean;
  canRedo: boolean;
  isReadOnly: boolean;
  isLoaded: boolean;
  cloudUser: User | null;
  authReady: boolean;
  isCloudSyncing: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutCloud: () => Promise<void>;
  currentView: 'home' | 'board';
  setCurrentView: (view: 'home' | 'board') => void;

  viewport: ViewportState;
  setViewport: React.Dispatch<React.SetStateAction<ViewportState>>;
  toolMode: ToolMode;
  setToolMode: React.Dispatch<React.SetStateAction<ToolMode>>;
  selectedCardIds: string[];
  setSelectedCardIds: React.Dispatch<React.SetStateAction<string[]>>;
  selectedConnectionId: string | null;
  setSelectedConnectionId: React.Dispatch<React.SetStateAction<string | null>>;
  highlightedCardId: string | null;
  setHighlightedCardId: React.Dispatch<React.SetStateAction<string | null>>;
  lightboxCardId: string | null;
  setLightboxCardId: React.Dispatch<React.SetStateAction<string | null>>;
  presentationMode: boolean;
  setPresentationMode: React.Dispatch<React.SetStateAction<boolean>>;

  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Actions
  undo: () => void;
  redo: () => void;
  navigateToBoard: (boardId: string) => void;
  createNewSpace: (kind: SpaceKind, customTitle?: string) => string;
  deleteSpace: (boardId: string) => void;
  toggleTheme: () => void;
  updateBoardSettings: (patch: Partial<Board>) => void;
  createCardAt: (type: CardType, x: number, y: number, extra?: Partial<CardItem>) => string;
  updateCard: (cardId: string, patch: Partial<CardItem>, recordHistory?: boolean) => void;
  updateCardsBatch: (patches: Record<string, Partial<CardItem>>, recordHistory?: boolean) => void;
  pushUndoSnapshot: (snapshot: WorkspaceData) => void;
  deleteCards: (cardIds: string[]) => void;
  duplicateCards: (cardIds: string[]) => void;
  reorderZIndex: (cardIds: string[], mode: 'front' | 'back' | 'forward' | 'backward') => void;
  setLayerOrder: (orderedIds: string[]) => void;
  autoOrderLayers: () => void;
  reorderColumnChild: (cardId: string, direction: 'up' | 'down') => void;
  alignCards: (cardIds: string[], mode: AlignMode) => void;
  attachToColumn: (cardId: string, columnId: string, targetIndex?: number) => void;
  detachFromColumn: (cardId: string, x: number, y: number) => void;
  moveCardsToBoard: (cardIds: string[], targetBoardId: string) => void;
  addConnection: (conn: Omit<Connection, 'id' | 'boardId'>) => string;
  updateConnection: (connectionId: string, patch: Partial<Connection>) => void;
  deleteConnections: (connectionIds: string[]) => void;
  setAutoGrammar: (enabled: boolean) => void;
  proofreadActiveBoard: () => number;
  createTag: (label: string, color: string) => WorkspaceTag;
  updateTag: (tagId: string, patch: Partial<Pick<WorkspaceTag, 'label' | 'color'>>) => void;
  deleteTag: (tagId: string) => void;
  toggleCardTag: (cardIds: string[], tagId: string) => void;
  toggleBoardTag: (boardId: string, tagId: string) => void;
  searchWorkspace: (query: string) => SearchResultItem[];
  replaceWorkspace: (data: WorkspaceData) => void;
  duplicateSharedToLocal: () => void;
  getBoardBackgroundClass: (bg: BoardBgStyle) => string;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function createId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getDefaultCardDimensions(type: CardType): { width: number; height: number } {
  switch (type) {
    case 'note':
      return { width: 295, height: 220 };
    case 'todo':
      return { width: 295, height: 245 };
    case 'image':
      return { width: 315, height: 255 };
    case 'link':
      return { width: 320, height: 180 };
    case 'swatch':
      return { width: 295, height: 255 };
    case 'column':
      return { width: 335, height: 460 };
    case 'section':
      return { width: 620, height: 440 };
    case 'file':
      return { width: 355, height: 138 };
    case 'comment':
      return { width: 295, height: 150 };
    case 'board':
      return { width: 305, height: 116 };
  }
}

function computeFitViewportForBoard(
  boardId: string,
  cardsMap: Record<string, CardItem>
): ViewportState {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const cards = Object.values(cardsMap).filter((c) => c.boardId === boardId && !c.parentColumnId);

  if (cards.length === 0) {
    return { panX: 48, panY: 84, zoom: 1 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of cards) {
    const r = getCardCanvasRect(c, cardsMap);
    minX = Math.min(minX, r.x);
    minY = Math.min(minY, r.y);
    maxX = Math.max(maxX, r.x + r.width);
    maxY = Math.max(maxY, r.y + r.height);
  }

  if (!Number.isFinite(minX)) {
    return { panX: 48, panY: 84, zoom: 1 };
  }

  const availW = Math.max(400, vw - 96);
  const availH = Math.max(320, vh - 176);
  const bw = Math.max(240, maxX - minX);
  const bh = Math.max(200, maxY - minY);
  const zoom = Math.min(1.08, Math.max(0.55, Math.min(availW / bw, availH / bh) * 0.94));
  const panX = vw / 2 - ((minX + maxX) / 2) * zoom;
  const panY = (vh - 10) / 2 - ((minY + maxY) / 2) * zoom;
  return { panX, panY, zoom };
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialDemo = useMemo(() => createDemoWorkspace(), []);
  const [history, dispatchHistory] = useReducer(historyReducer, {
    past: [],
    present: initialDemo,
    future: [],
  });

  const [isLoaded, setIsLoaded] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [currentView, setCurrentView] = useState<'home' | 'board'>('home');
  const [viewport, setViewport] = useState<ViewportState>({ panX: 48, panY: 84, zoom: 1 });
  const [toolMode, setToolMode] = useState<ToolMode>('select');
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [highlightedCardId, setHighlightedCardId] = useState<string | null>(null);
  const [lightboxCardId, setLightboxCardId] = useState<string | null>(null);
  const [presentationMode, setPresentationMode] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cloudHydratedRef = useRef(false);
  const lastSyncedSnapshotRef = useRef<WorkspaceData | null>(null);
  const knownRemoteIdsRef = useRef<KnownRemoteIds>({
    boards: new Set(),
    cards: new Set(),
    connections: new Set(),
    tags: new Set(),
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2400);
  }, []);

  // Load initial workspace or shared hash
  useEffect(() => {
    let cancelled = false;
    async function init() {
      const shared = decodeShareFromHash(window.location.hash);
      if (shared) {
        if (!cancelled) {
          setIsReadOnly(true);
          setCurrentView('board');
          setViewport(computeFitViewportForBoard(shared.activeBoardId, shared.cards));
          dispatchHistory({ action: { type: 'LOAD_WORKSPACE', data: shared }, recordHistory: false });
          setIsLoaded(true);
        }
        return;
      }

      const saved = await loadWorkspace();
      if (!cancelled) {
        if (saved) {
          // Non-destructively upgrade unmodified cramped demo geometry from earlier sessions
          const oldNote = saved.cards?.['card-note-1'];
          const oldBoardCard = saved.cards?.['card-board-1'];
          const needsDemoLayoutUpgrade =
            oldNote?.x === 40 &&
            oldNote?.y === 70 &&
            oldNote?.width === 260 &&
            oldNote?.height === 265 &&
            oldBoardCard?.x === 705 &&
            oldBoardCard?.y === 500;

          if (needsDemoLayoutUpgrade) {
            const freshDemo = createDemoWorkspace();
            const upgradedCards = { ...saved.cards };
            for (const [cid, demoCard] of Object.entries(freshDemo.cards)) {
              if (upgradedCards[cid]) {
                upgradedCards[cid] = {
                  ...upgradedCards[cid],
                  x: demoCard.x,
                  y: demoCard.y,
                  width: demoCard.width,
                  height: demoCard.height,
                };
              }
            }
            const upgradedConns = { ...saved.connections };
            if (upgradedConns['conn-2'] && freshDemo.connections['conn-2']) {
              upgradedConns['conn-2'] = {
                ...upgradedConns['conn-2'],
                toCardId: freshDemo.connections['conn-2'].toCardId,
                toPort: freshDemo.connections['conn-2'].toPort,
                label: freshDemo.connections['conn-2'].label,
              };
            }
            dispatchHistory({
              action: {
                type: 'LOAD_WORKSPACE',
                data: {
                  ...saved,
                  tags: saved.tags ?? freshDemo.tags,
                  autoGrammar: saved.autoGrammar ?? true,
                  cards: upgradedCards,
                  connections: upgradedConns,
                },
              },
              recordHistory: false,
            });
          } else {
            const starterTags = createDemoWorkspace().tags;
            dispatchHistory({
              action: {
                type: 'LOAD_WORKSPACE',
                data: {
                  ...saved,
                  tags: saved.tags ?? starterTags,
                  autoGrammar: saved.autoGrammar ?? true,
                },
              },
              recordHistory: false,
            });
          }
        }
        setIsLoaded(true);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const workspace = history.present;
  const latestWorkspaceRef = useRef<WorkspaceData>(workspace);
  latestWorkspaceRef.current = workspace;

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setCloudUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Connect & sync with Firestore when authenticated and local load is complete
  useEffect(() => {
    if (!authReady || !isLoaded || isReadOnly) return;

    if (!cloudUser) {
      cloudHydratedRef.current = false;
      lastSyncedSnapshotRef.current = null;
      knownRemoteIdsRef.current = {
        boards: new Set(),
        cards: new Set(),
        connections: new Set(),
        tags: new Set(),
      };
      setCloudMediaHooks({ fetcher: null, uploader: null });
      setIsCloudSyncing(false);
      return;
    }

    let cancelled = false;
    let unsubCloud: (() => void) | null = null;
    const uid = cloudUser.uid;
    const LAST_UID_KEY = 'atelier_last_synced_uid';

    setCloudMediaHooks({
      fetcher: (mediaId) => fetchMediaBlobFromCloud(uid, mediaId),
      uploader: (mediaId, blob) => uploadMediaBlobToCloud(uid, mediaId, blob),
    });

    async function connectCloud() {
      if (!cloudUser) return;
      setIsCloudSyncing(true);
      try {
        const localAtConnect = latestWorkspaceRef.current;
        const { seeded, knownIds } = await ensureUserProfileAndSeedIfEmpty(
          cloudUser,
          localAtConnect
        );
        if (cancelled) return;

        if (seeded) {
          knownRemoteIdsRef.current = knownIds;
          lastSyncedSnapshotRef.current = localAtConnect;
          cloudHydratedRef.current = true;
          try {
            localStorage.setItem(LAST_UID_KEY, uid);
          } catch {
            // ignore
          }
        }

        unsubCloud = subscribeToCloudWorkspace(uid, (payload) => {
          if (cancelled) return;
          knownRemoteIdsRef.current = payload.knownIds;

          const currentLocal = latestWorkspaceRef.current;
          let nextWorkspace = payload.workspace;

          if (!cloudHydratedRef.current) {
            let previousSyncedUid: string | null = null;
            try {
              previousSyncedUid = localStorage.getItem(LAST_UID_KEY);
            } catch {
              previousSyncedUid = null;
            }

            // If this device created brand-new offline spaces before ever syncing to this account, preserve & merge them
            const customLocalRoots = Object.values(currentLocal.boards).filter(
              (b) => b.parentId === null && b.id !== 'board-root' && !payload.workspace.boards[b.id]
            );

            if (previousSyncedUid !== uid && customLocalRoots.length > 0) {
              const mergeBoards = new Set<string>();
              for (const root of customLocalRoots) mergeBoards.add(root.id);
              let added = true;
              while (added) {
                added = false;
                for (const b of Object.values(currentLocal.boards)) {
                  if (b.parentId && mergeBoards.has(b.parentId) && !mergeBoards.has(b.id)) {
                    mergeBoards.add(b.id);
                    added = true;
                  }
                }
              }

              const mergedBoards = { ...payload.workspace.boards };
              for (const bid of mergeBoards) {
                if (currentLocal.boards[bid]) mergedBoards[bid] = currentLocal.boards[bid];
              }
              const mergedCards = { ...payload.workspace.cards };
              for (const c of Object.values(currentLocal.cards)) {
                if (mergeBoards.has(c.boardId)) mergedCards[c.id] = c;
              }
              const mergedConns = { ...payload.workspace.connections };
              for (const conn of Object.values(currentLocal.connections)) {
                if (mergeBoards.has(conn.boardId)) mergedConns[conn.id] = conn;
              }
              const existingTagIds = new Set((payload.workspace.tags ?? []).map((t) => t.id));
              const mergedTags = [...(payload.workspace.tags ?? [])];
              for (const t of currentLocal.tags ?? []) {
                if (!existingTagIds.has(t.id)) mergedTags.push(t);
              }

              nextWorkspace = {
                ...payload.workspace,
                boards: mergedBoards,
                cards: mergedCards,
                connections: mergedConns,
                tags: mergedTags,
                activeBoardId: mergedBoards[currentLocal.activeBoardId]
                  ? currentLocal.activeBoardId
                  : payload.workspace.activeBoardId,
              };

              // Set lastSyncedSnapshotRef to pure remote so the next debounced push uploads the merged local spaces
              lastSyncedSnapshotRef.current = payload.workspace;
              cloudHydratedRef.current = true;
              void syncLocalMediaReferencesForWorkspace(uid, {
                ...nextWorkspace,
                cards: Object.fromEntries(
                  Object.entries(mergedCards).filter(([, c]) => mergeBoards.has(c.boardId))
                ),
              });
            } else {
              nextWorkspace = {
                ...payload.workspace,
                activeBoardId: payload.workspace.boards[currentLocal.activeBoardId]
                  ? currentLocal.activeBoardId
                  : payload.workspace.activeBoardId,
              };
              lastSyncedSnapshotRef.current = nextWorkspace;
              cloudHydratedRef.current = true;
            }

            try {
              localStorage.setItem(LAST_UID_KEY, uid);
            } catch {
              // ignore
            }
          } else {
            nextWorkspace = {
              ...payload.workspace,
              activeBoardId: payload.workspace.boards[currentLocal.activeBoardId]
                ? currentLocal.activeBoardId
                : payload.workspace.activeBoardId,
            };
            lastSyncedSnapshotRef.current = nextWorkspace;
          }

          dispatchHistory({ action: { type: 'SYNC_FROM_CLOUD', data: nextWorkspace }, recordHistory: false });
          void saveWorkspace(nextWorkspace);
          setIsCloudSyncing(false);
        });
      } catch (err) {
        if (!cancelled) {
          setIsCloudSyncing(false);
          console.error('Cloud sync connection error:', err);
          showToast('Could not connect to cloud sync');
        }
      }
    }

    void connectCloud();

    return () => {
      cancelled = true;
      if (unsubCloud) unsubCloud();
    };
  }, [authReady, isLoaded, isReadOnly, cloudUser, showToast]);

  const signInWithGoogle = useCallback(async () => {
    showToast('Opening Google sign-in…');
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in · Syncing across all devices');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast('Google sign-in was cancelled');
        return;
      }
      if (code === 'auth/popup-blocked') {
        showToast('Allow popups in your browser to sign in with Google');
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        showToast(`Authorize ${window.location.hostname} in Firebase Auth settings`);
        return;
      }
      if (code === 'auth/operation-not-allowed') {
        showToast('Google sign-in is disabled for this Firebase project');
        return;
      }
      showToast('Google sign-in failed. Please try again.');
    }
  }, [showToast]);

  const signOutCloud = useCallback(async () => {
    try {
      await signOut(auth);
      showToast('Signed out of cloud sync');
    } catch {
      showToast('Could not sign out');
    }
  }, [showToast]);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (workspace.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [workspace.theme]);

  // Debounced auto-save to IndexedDB/localStorage + Cloud Firestore
  useEffect(() => {
    if (!isLoaded || isReadOnly) return;
    const t = window.setTimeout(() => {
      void saveWorkspace(workspace);

      if (cloudUser && cloudHydratedRef.current) {
        const prev = lastSyncedSnapshotRef.current;
        if (!prev || prev === workspace) return;
        lastSyncedSnapshotRef.current = workspace;
        setIsCloudSyncing(true);
        void pushWorkspaceDiffToCloud(cloudUser, prev, workspace, knownRemoteIdsRef.current)
          .catch((err) => {
            console.error('Cloud sync write error:', err);
          })
          .finally(() => {
            setIsCloudSyncing(false);
          });
      }
    }, 320);
    return () => window.clearTimeout(t);
  }, [workspace, isLoaded, isReadOnly, cloudUser]);

  const activeBoard = useMemo(() => {
    return workspace.boards[workspace.activeBoardId] ?? Object.values(workspace.boards)[0];
  }, [workspace.boards, workspace.activeBoardId]);

  const boardCards = useMemo(() => {
    return Object.values(workspace.cards).filter((c) => c.boardId === activeBoard.id);
  }, [workspace.cards, activeBoard.id]);

  const boardConnections = useMemo(() => {
    return Object.values(workspace.connections).filter((c) => c.boardId === activeBoard.id);
  }, [workspace.connections, activeBoard.id]);

  const breadcrumbs = useMemo(() => {
    const chain: Board[] = [];
    let cur: Board | undefined = activeBoard;
    const seen = new Set<string>();
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      chain.unshift(cur);
      cur = cur.parentId ? workspace.boards[cur.parentId] : undefined;
    }
    return chain;
  }, [activeBoard, workspace.boards]);

  const undo = useCallback(() => {
    if (isReadOnly) return;
    dispatchHistory({ action: { type: 'UNDO' }, recordHistory: false });
  }, [isReadOnly]);

  const redo = useCallback(() => {
    if (isReadOnly) return;
    dispatchHistory({ action: { type: 'REDO' }, recordHistory: false });
  }, [isReadOnly]);

  const navigateToBoard = useCallback((boardId: string) => {
    if (!workspace.boards[boardId]) return;
    setSelectedCardIds([]);
    setSelectedConnectionId(null);
    dispatchHistory({ action: { type: 'SET_ACTIVE_BOARD', boardId }, recordHistory: false });
    setViewport(computeFitViewportForBoard(boardId, workspace.cards));
    setCurrentView('board');
  }, [workspace.boards, workspace.cards]);

  const createNewSpace = useCallback(
    (kind: SpaceKind, customTitle?: string): string => {
      const bundle = createSpaceFromTemplate(kind, customTitle);
      const cardsMap: Record<string, CardItem> = {};
      for (const c of bundle.cards) cardsMap[c.id] = c;
      dispatchHistory({
        action: {
          type: 'CREATE_SPACE',
          boards: bundle.boards,
          cards: bundle.cards,
          connections: bundle.connections,
          rootBoardId: bundle.rootBoardId,
        },
        recordHistory: false,
      });
      setSelectedCardIds([]);
      setSelectedConnectionId(null);
      setViewport(computeFitViewportForBoard(bundle.rootBoardId, cardsMap));
      setCurrentView('board');
      return bundle.rootBoardId;
    },
    []
  );

  const deleteSpace = useCallback((boardId: string) => {
    dispatchHistory({ action: { type: 'DELETE_SPACE', boardId }, recordHistory: false });
    showToast('Space removed');
  }, [showToast]);

  const toggleTheme = useCallback(() => {
    dispatchHistory({
      action: { type: 'SET_THEME', theme: workspace.theme === 'dark' ? 'light' : 'dark' },
      recordHistory: false,
    });
  }, [workspace.theme]);

  const updateBoardSettings = useCallback((patch: Partial<Board>) => {
    dispatchHistory({
      action: { type: 'UPDATE_BOARD', boardId: activeBoard.id, patch },
      recordHistory: true,
    });
  }, [activeBoard.id]);

  const createCardAt = useCallback(
    (type: CardType, x: number, y: number, extra: Partial<CardItem> = {}): string => {
      const id = createId('card');
      const dims = getDefaultCardDimensions(type);
      const maxZ = Math.max(10, ...boardCards.map((c) => c.zIndex));
      const minZ = Math.min(5, ...boardCards.map((c) => c.zIndex));

      let newSubBoard: Board | undefined;
      const baseCard: CardItem = {
        id,
        boardId: activeBoard.id,
        type,
        x: Math.round(x - dims.width / 2),
        y: Math.round(y - dims.height / 2),
        width: extra.width ?? dims.width,
        height: extra.height ?? dims.height,
        zIndex: type === 'section' ? Math.max(0, minZ - 1) : maxZ + 1,
        ...extra,
      };

      if (type === 'note' && !baseCard.contentHtml) {
        baseCard.title = baseCard.title ?? 'Untitled Note';
        baseCard.contentHtml = '<p>Write your thoughts, specs, or editorial notes here…</p>';
        baseCard.noteBg = '#FFFFFF';
      } else if (type === 'todo' && !baseCard.tasks) {
        baseCard.title = baseCard.title ?? 'Task Checklist';
        baseCard.tasks = [
          { id: createId('task'), text: 'Review visual references', done: false },
          { id: createId('task'), text: 'Share board feedback', done: false },
        ];
        baseCard.hideCompleted = false;
      } else if (type === 'swatch' && !baseCard.swatches) {
        baseCard.title = baseCard.title ?? 'Color Swatch';
        baseCard.swatchMode = 'palette';
        baseCard.swatches = [
          { id: createId('sw'), hex: '#007AFF', name: 'System Blue' },
          { id: createId('sw'), hex: '#E5E5EA', name: 'Soft Gray' },
          { id: createId('sw'), hex: '#1D1D1F', name: 'Space Ink' },
        ];
      } else if (type === 'column') {
        baseCard.title = baseCard.title ?? 'New Column';
        baseCard.columnAccent = '#007AFF';
      } else if (type === 'section') {
        baseCard.title = baseCard.title ?? 'New Section';
        baseCard.sectionColor = '#EFEFF4';
        baseCard.moveContents = true;
      } else if (type === 'comment') {
        baseCard.author = baseCard.author ?? 'Studio Lead';
        baseCard.timestamp = baseCard.timestamp ?? 'Just now';
        baseCard.commentColor = baseCard.commentColor ?? '#FEF7D6';
        baseCard.commentText = baseCard.commentText ?? 'Add a note or review annotation…';
        baseCard.resolved = false;
      } else if (type === 'board') {
        const subBoardId = createId('board');
        baseCard.title = baseCard.title ?? 'Untitled Sub-Board';
        baseCard.targetBoardId = subBoardId;
        baseCard.boardIcon = baseCard.boardIcon ?? 'layers';
        baseCard.coverColor = baseCard.coverColor ?? '#1C1C1E';
        newSubBoard = {
          id: subBoardId,
          parentId: activeBoard.id,
          title: baseCard.title,
          background: activeBoard.background,
          showGrid: activeBoard.showGrid,
          snapToGrid: activeBoard.snapToGrid,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
      } else if (type === 'link') {
        baseCard.title = baseCard.title ?? 'Web Link or Embed';
        baseCard.url = baseCard.url ?? '';
        baseCard.embedProvider = baseCard.embedProvider ?? 'none';
      }

      dispatchHistory({
        action: { type: 'ADD_CARD', card: baseCard, newSubBoard },
        recordHistory: true,
      });
      setSelectedCardIds([id]);
      setSelectedConnectionId(null);
      return id;
    },
    [activeBoard, boardCards]
  );

  const updateCard = useCallback((cardId: string, patch: Partial<CardItem>, recordHistory = true) => {
    dispatchHistory({
      action: { type: 'UPDATE_CARD', cardId, patch },
      recordHistory,
    });
  }, []);

  const updateCardsBatch = useCallback((patches: Record<string, Partial<CardItem>>, recordHistory = false) => {
    dispatchHistory({
      action: { type: 'UPDATE_CARDS_BATCH', patches },
      recordHistory,
    });
  }, []);

  const pushUndoSnapshot = useCallback((snapshot: WorkspaceData) => {
    dispatchHistory({
      action: { type: 'PUSH_SNAPSHOT', snapshot },
      recordHistory: false,
    });
  }, []);

  const deleteCards = useCallback((cardIds: string[]) => {
    if (cardIds.length === 0) return;
    dispatchHistory({ action: { type: 'DELETE_CARDS', cardIds }, recordHistory: true });
    setSelectedCardIds((prev) => prev.filter((id) => !cardIds.includes(id)));
  }, []);

  const duplicateCards = useCallback(
    (cardIds: string[]) => {
      if (cardIds.length === 0) return;
      const newIds: Record<string, string> = {};
      const newSubBoards: Board[] = [];
      for (const id of cardIds) {
        const nid = createId('card');
        newIds[id] = nid;
        const orig = workspace.cards[id];
        if (orig?.type === 'board' && orig.targetBoardId && workspace.boards[orig.targetBoardId]) {
          const origSub = workspace.boards[orig.targetBoardId];
          const nbId = createId('board');
          newSubBoards.push({ ...origSub, id: nbId, title: `${origSub.title} (Copy)` });
        }
      }
      dispatchHistory({
        action: { type: 'DUPLICATE_CARDS', cardIds, newIds, newSubBoards },
        recordHistory: true,
      });
      setSelectedCardIds(Object.values(newIds));
    },
    [workspace.cards, workspace.boards]
  );

  const reorderZIndex = useCallback(
    (cardIds: string[], mode: 'front' | 'back' | 'forward' | 'backward') => {
      dispatchHistory({ action: { type: 'REORDER_ZINDEX', cardIds, mode }, recordHistory: true });
    },
    []
  );

  const setLayerOrder = useCallback((orderedIds: string[]) => {
    dispatchHistory({ action: { type: 'SET_LAYER_ORDER', orderedIds }, recordHistory: true });
  }, []);

  const autoOrderLayers = useCallback(() => {
    const freeform = boardCards
      .filter((c) => !c.parentColumnId)
      .sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id));
    const sections = freeform.filter((c) => c.type === 'section');
    const columns = freeform.filter((c) => c.type === 'column');
    const cards = freeform.filter((c) => c.type !== 'section' && c.type !== 'column');
    const orderedIds = [...sections, ...columns, ...cards].map((c) => c.id);
    dispatchHistory({ action: { type: 'SET_LAYER_ORDER', orderedIds }, recordHistory: true });
    showToast('Layers organized: Sections → Columns → Cards');
  }, [boardCards, showToast]);

  const reorderColumnChild = useCallback(
    (cardId: string, direction: 'up' | 'down') => {
      const card = workspace.cards[cardId];
      if (!card?.parentColumnId) return;
      const siblings = getColumnChildren(card.parentColumnId, workspace.cards);
      const currentIdx = siblings.findIndex((s) => s.id === cardId);
      if (currentIdx < 0) return;
      const targetIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
      if (targetIdx < 0 || targetIdx >= siblings.length) return;
      dispatchHistory({
        action: {
          type: 'ATTACH_TO_COLUMN',
          cardId,
          columnId: card.parentColumnId,
          targetIndex: targetIdx,
        },
        recordHistory: true,
      });
    },
    [workspace.cards]
  );

  const alignCards = useCallback((cardIds: string[], mode: AlignMode) => {
    dispatchHistory({ action: { type: 'ALIGN_CARDS', cardIds, mode }, recordHistory: true });
  }, []);

  const attachToColumn = useCallback((cardId: string, columnId: string, targetIndex?: number) => {
    dispatchHistory({
      action: { type: 'ATTACH_TO_COLUMN', cardId, columnId, targetIndex },
      recordHistory: true,
    });
  }, []);

  const detachFromColumn = useCallback((cardId: string, x: number, y: number) => {
    dispatchHistory({
      action: { type: 'DETACH_FROM_COLUMN', cardId, x, y },
      recordHistory: true,
    });
  }, []);

  const moveCardsToBoard = useCallback((cardIds: string[], targetBoardId: string) => {
    dispatchHistory({
      action: { type: 'MOVE_CARDS_TO_BOARD', cardIds, targetBoardId },
      recordHistory: true,
    });
    setSelectedCardIds([]);
  }, []);

  const addConnection = useCallback(
    (conn: Omit<Connection, 'id' | 'boardId'>): string => {
      const id = createId('conn');
      const full: Connection = {
        ...conn,
        id,
        boardId: activeBoard.id,
      };
      dispatchHistory({ action: { type: 'ADD_CONNECTION', connection: full }, recordHistory: true });
      setSelectedConnectionId(id);
      setSelectedCardIds([]);
      return id;
    },
    [activeBoard.id]
  );

  const updateConnection = useCallback((connectionId: string, patch: Partial<Connection>) => {
    dispatchHistory({
      action: { type: 'UPDATE_CONNECTION', connectionId, patch },
      recordHistory: true,
    });
  }, []);

  const deleteConnections = useCallback((connectionIds: string[]) => {
    dispatchHistory({ action: { type: 'DELETE_CONNECTIONS', connectionIds }, recordHistory: true });
    setSelectedConnectionId(null);
  }, []);

  const setAutoGrammar = useCallback(
    (enabled: boolean) => {
      dispatchHistory({ action: { type: 'SET_AUTO_GRAMMAR', enabled }, recordHistory: false });
      showToast(enabled ? 'Auto spelling & grammar enabled' : 'Auto spelling & grammar paused');
    },
    [showToast]
  );

  const proofreadActiveBoard = useCallback((): number => {
    let totalFixes = 0;
    const patches: Record<string, Partial<CardItem>> = {};

    for (const card of boardCards) {
      const patch: Partial<CardItem> = {};
      let cardChanged = false;

      if (card.title) {
        const res = proofreadText(card.title);
        if (res.fixed !== card.title) {
          patch.title = res.fixed;
          totalFixes += Math.max(1, res.fixCount);
          cardChanged = true;
        }
      }
      if (card.contentHtml) {
        const res = proofreadHtml(card.contentHtml);
        if (res.fixedHtml !== card.contentHtml) {
          patch.contentHtml = res.fixedHtml;
          totalFixes += Math.max(1, res.fixCount);
          cardChanged = true;
        }
      }
      if (card.commentText) {
        const res = proofreadText(card.commentText);
        if (res.fixed !== card.commentText) {
          patch.commentText = res.fixed;
          totalFixes += Math.max(1, res.fixCount);
          cardChanged = true;
        }
      }
      if (card.caption) {
        const res = proofreadText(card.caption);
        if (res.fixed !== card.caption) {
          patch.caption = res.fixed;
          totalFixes += Math.max(1, res.fixCount);
          cardChanged = true;
        }
      }
      if (card.description) {
        const res = proofreadText(card.description);
        if (res.fixed !== card.description) {
          patch.description = res.fixed;
          totalFixes += Math.max(1, res.fixCount);
          cardChanged = true;
        }
      }
      if (card.tasks && card.tasks.length > 0) {
        let tasksChanged = false;
        const nextTasks = card.tasks.map((t) => {
          const res = proofreadText(t.text);
          if (res.fixed !== t.text) {
            totalFixes += Math.max(1, res.fixCount);
            tasksChanged = true;
            return { ...t, text: res.fixed };
          }
          return t;
        });
        if (tasksChanged) {
          patch.tasks = nextTasks;
          cardChanged = true;
        }
      }

      if (cardChanged) {
        patches[card.id] = patch;
      }
    }

    const titleRes = proofreadText(activeBoard.title);
    if (titleRes.fixed !== activeBoard.title) {
      totalFixes += Math.max(1, titleRes.fixCount);
      dispatchHistory({
        action: { type: 'UPDATE_BOARD', boardId: activeBoard.id, patch: { title: titleRes.fixed } },
        recordHistory: true,
      });
    }

    if (Object.keys(patches).length > 0) {
      dispatchHistory({
        action: { type: 'UPDATE_CARDS_BATCH', patches },
        recordHistory: true,
      });
    }

    showToast(
      totalFixes > 0
        ? `Fixed ${totalFixes} spelling & grammar issue${totalFixes > 1 ? 's' : ''}`
        : 'All text on this board looks clean'
    );
    return totalFixes;
  }, [activeBoard.id, activeBoard.title, boardCards, showToast]);

  const createTag = useCallback(
    (label: string, color: string): WorkspaceTag => {
      const clean = label.trim();
      const existing = (workspace.tags ?? []).find(
        (t) => t.label.toLowerCase() === clean.toLowerCase()
      );
      if (existing) return existing;
      const newTag: WorkspaceTag = {
        id: createId('tag'),
        label: clean,
        color,
        createdAt: Date.now(),
      };
      dispatchHistory({ action: { type: 'CREATE_TAG', tag: newTag }, recordHistory: false });
      return newTag;
    },
    [workspace.tags]
  );

  const updateTag = useCallback(
    (tagId: string, patch: Partial<Pick<WorkspaceTag, 'label' | 'color'>>) => {
      dispatchHistory({ action: { type: 'UPDATE_TAG', tagId, patch }, recordHistory: false });
    },
    []
  );

  const deleteTag = useCallback(
    (tagId: string) => {
      dispatchHistory({ action: { type: 'DELETE_TAG', tagId }, recordHistory: true });
      showToast('Tag removed across spaces');
    },
    [showToast]
  );

  const toggleCardTag = useCallback((cardIds: string[], tagId: string) => {
    if (cardIds.length === 0) return;
    dispatchHistory({ action: { type: 'TOGGLE_CARD_TAG', cardIds, tagId }, recordHistory: true });
  }, []);

  const toggleBoardTag = useCallback((boardId: string, tagId: string) => {
    dispatchHistory({ action: { type: 'TOGGLE_BOARD_TAG', boardId, tagId }, recordHistory: true });
  }, []);

  const searchWorkspace = useCallback(
    (query: string): SearchResultItem[] => {
      const q = query.trim().toLowerCase();
      const results: SearchResultItem[] = [];
      const tagsById = new Map((workspace.tags ?? []).map((t) => [t.id, t.label]));

      const getBreadcrumb = (boardId: string): string => {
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

      for (const card of Object.values(workspace.cards)) {
        const board = workspace.boards[card.boardId];
        if (!board) continue;
        const cardTagLabels = (card.tagIds ?? []).map((tid) => tagsById.get(tid)).filter(Boolean);
        const boardTagLabels = (board.tagIds ?? []).map((tid) => tagsById.get(tid)).filter(Boolean);
        const textParts = [
          card.title,
          card.caption,
          card.description,
          card.url,
          card.commentText,
          card.fileName,
          card.author,
          card.contentHtml?.replace(/<[^>]+>/g, ' '),
          ...(card.tasks?.map((t) => t.text) ?? []),
          ...(card.swatches?.map((s) => `${s.hex} ${s.name}`) ?? []),
          ...cardTagLabels,
          ...boardTagLabels,
        ]
          .filter(Boolean)
          .join(' ');

        if (!q || textParts.toLowerCase().includes(q) || board.title.toLowerCase().includes(q)) {
          results.push({
            cardId: card.id,
            boardId: board.id,
            boardTitle: board.title,
            breadcrumb: getBreadcrumb(board.id),
            cardType: card.type,
            title: card.title || card.caption || card.fileName || card.author || card.type.toUpperCase(),
            snippet: textParts.slice(0, 110),
          });
        }
      }
      return results.slice(0, 30);
    },
    [workspace.boards, workspace.cards, workspace.tags]
  );

  const replaceWorkspace = useCallback((data: WorkspaceData) => {
    setIsReadOnly(false);
    window.history.replaceState(null, '', window.location.pathname);
    dispatchHistory({ action: { type: 'LOAD_WORKSPACE', data }, recordHistory: false });
    saveWorkspace(data);
    setSelectedCardIds([]);
    setSelectedConnectionId(null);
  }, []);

  const duplicateSharedToLocal = useCallback(() => {
    setIsReadOnly(false);
    window.history.replaceState(null, '', window.location.pathname);
    saveWorkspace(workspace);
    showToast('Board duplicated to your local workspace');
  }, [workspace, showToast]);

  const getBoardBackgroundClass = useCallback((bg: BoardBgStyle) => {
    switch (bg) {
      case 'white':
        return 'bg-[#FFFFFF] dark:bg-[#050507]';
      case 'stone':
        return 'bg-[#EFEFF4] dark:bg-[#121214]';
      case 'sage':
        return 'bg-[#EDF6EF] dark:bg-[#0D1410]';
      case 'slate':
        return 'bg-[#EDF4FC] dark:bg-[#0B1018]';
      case 'warm':
      default:
        return 'bg-[#F5F5F7] dark:bg-[#000000]';
    }
  }, []);

  const value: WorkspaceContextValue = {
    workspace,
    activeBoard,
    boardCards,
    boardConnections,
    breadcrumbs,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    isReadOnly,
    isLoaded,
    cloudUser,
    authReady,
    isCloudSyncing,
    signInWithGoogle,
    signOutCloud,
    currentView,
    setCurrentView,
    viewport,
    setViewport,
    toolMode,
    setToolMode,
    selectedCardIds,
    setSelectedCardIds,
    selectedConnectionId,
    setSelectedConnectionId,
    highlightedCardId,
    setHighlightedCardId,
    lightboxCardId,
    setLightboxCardId,
    presentationMode,
    setPresentationMode,
    toastMessage,
    showToast,
    undo,
    redo,
    navigateToBoard,
    createNewSpace,
    deleteSpace,
    toggleTheme,
    updateBoardSettings,
    createCardAt,
    updateCard,
    updateCardsBatch,
    pushUndoSnapshot,
    deleteCards,
    duplicateCards,
    reorderZIndex,
    setLayerOrder,
    autoOrderLayers,
    reorderColumnChild,
    alignCards,
    attachToColumn,
    detachFromColumn,
    moveCardsToBoard,
    addConnection,
    updateConnection,
    deleteConnections,
    setAutoGrammar,
    proofreadActiveBoard,
    createTag,
    updateTag,
    deleteTag,
    toggleCardTag,
    toggleBoardTag,
    searchWorkspace,
    replaceWorkspace,
    duplicateSharedToLocal,
    getBoardBackgroundClass,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
export type { PortSide };
