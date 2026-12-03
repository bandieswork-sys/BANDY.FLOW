import LZString from 'lz-string';
import { Board, CardItem, Connection, WorkspaceData } from '../types/workspace';

export interface SharedBoardPayload {
  v: 1;
  board: Board;
  cards: CardItem[];
  connections: Connection[];
}

export function encodeSharePayload(
  board: Board,
  allCards: Record<string, CardItem>,
  allConnections: Record<string, Connection>
): { url: string; tooLarge: boolean } {
  const cards = Object.values(allCards)
    .filter((c) => c.boardId === board.id)
    .map((c) => {
      // Omit oversized embedded data URLs in URL hash so link remains valid
      if (c.fileSrc?.startsWith('data:audio/')) {
        return { ...c, fileSrc: undefined };
      }
      if (c.imageSrc?.startsWith('idb://') || (c.imageSrc?.startsWith('data:') && c.imageSrc.length > 15000)) {
        return { ...c, imageSrc: undefined, caption: c.caption || 'Local uploaded image' };
      }
      return c;
    });

  const connections = Object.values(allConnections).filter((c) => c.boardId === board.id);
  const payload: SharedBoardPayload = { v: 1, board, cards, connections };
  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const url = `${baseUrl}#share=${compressed}`;
  return { url, tooLarge: url.length > 32000 };
}

export function decodeShareFromHash(hash: string): WorkspaceData | null {
  if (!hash || !hash.includes('share=')) return null;
  try {
    const idx = hash.indexOf('share=');
    const encoded = hash.slice(idx + 6).split('&')[0];
    if (!encoded) return null;
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const payload = JSON.parse(json) as SharedBoardPayload;
    if (!payload?.board?.id || !Array.isArray(payload.cards)) return null;

    const cards: Record<string, CardItem> = {};
    for (const c of payload.cards) {
      cards[c.id] = c;
    }
    const connections: Record<string, Connection> = {};
    for (const conn of payload.connections ?? []) {
      connections[conn.id] = conn;
    }

    return {
      boards: {
        [payload.board.id]: {
          ...payload.board,
          parentId: null,
        },
      },
      cards,
      connections,
      activeBoardId: payload.board.id,
      theme: 'light',
    };
  } catch {
    return null;
  }
}
