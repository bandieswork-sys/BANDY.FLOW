import { User } from 'firebase/auth';
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  WriteBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Board,
  BoardBgStyle,
  CardItem,
  CardType,
  Connection,
  SpaceKind,
  SwatchColor,
  TodoTask,
  WorkspaceData,
  WorkspaceTag,
} from '../types/workspace';
import { blobToDataUrl, dataUrlToBlob, getMediaBlob } from './storage';

const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const MAX_MEDIA_DATA_URL_LEN = 740000;
const VALID_CARD_TYPES = new Set<CardType>([
  'note',
  'todo',
  'image',
  'link',
  'swatch',
  'column',
  'section',
  'file',
  'comment',
  'board',
]);
const VALID_BGS = new Set<BoardBgStyle>(['warm', 'white', 'stone', 'sage', 'slate']);
const VALID_KINDS = new Set<SpaceKind>(['moodboard', 'charts', 'kanban', 'research', 'blank']);

export interface KnownRemoteIds {
  boards: Set<string>;
  cards: Set<string>;
  connections: Set<string>;
  tags: Set<string>;
}

function isValidIdStr(val: unknown): val is string {
  return typeof val === 'string' && val.length >= 1 && val.length <= 128 && ID_PATTERN.test(val);
}

function clampStr(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}

function safeNum(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

export function sanitizeBoardForFirestore(
  board: Board,
  ownerId: string
): Record<string, unknown> {
  const docData: Record<string, unknown> = {
    id: board.id,
    ownerId,
    parentId: board.parentId && isValidIdStr(board.parentId) ? board.parentId : null,
    title: clampStr(board.title, 200) ?? 'Untitled Space',
    background: VALID_BGS.has(board.background) ? board.background : 'warm',
    showGrid: Boolean(board.showGrid),
    snapToGrid: Boolean(board.snapToGrid),
    boardCreatedAt: safeNum(board.createdAt, Date.now()),
    boardUpdatedAt: safeNum(board.updatedAt, Date.now()),
  };
  if (board.kind && VALID_KINDS.has(board.kind)) {
    docData.kind = board.kind;
  }
  if (typeof board.coverImage === 'string' && board.coverImage.length > 0 && board.coverImage.length <= 4000) {
    docData.coverImage = board.coverImage;
  }
  if (Array.isArray(board.tagIds)) {
    const cleanTags = board.tagIds.filter((t) => isValidIdStr(t)).slice(0, 20);
    docData.tagIds = cleanTags;
  }
  return docData;
}

export function sanitizeCardForFirestore(
  card: CardItem,
  ownerId: string
): Record<string, unknown> {
  const docData: Record<string, unknown> = {
    id: card.id,
    ownerId,
    boardId: card.boardId,
    type: VALID_CARD_TYPES.has(card.type) ? card.type : 'note',
    x: safeNum(card.x, 0),
    y: safeNum(card.y, 0),
    width: Math.max(40, safeNum(card.width, 280)),
    height: Math.max(40, safeNum(card.height, 200)),
    zIndex: safeNum(card.zIndex, 1),
  };

  if (typeof card.rotation === 'number' && Number.isFinite(card.rotation)) {
    const norm = Math.max(-360, Math.min(360, Math.round(card.rotation * 10) / 10));
    if (norm !== 0) docData.rotation = norm;
  }
  if (typeof card.locked === 'boolean') docData.locked = card.locked;
  if (card.parentColumnId !== undefined) {
    docData.parentColumnId = isValidIdStr(card.parentColumnId) ? card.parentColumnId : null;
  }
  if (typeof card.columnOrder === 'number' && Number.isFinite(card.columnOrder)) {
    docData.columnOrder = card.columnOrder;
  }
  const title = clampStr(card.title, 500);
  if (title !== undefined) docData.title = title;
  const contentHtml = clampStr(card.contentHtml, 50000);
  if (contentHtml !== undefined) docData.contentHtml = contentHtml;
  const noteBg = clampStr(card.noteBg, 32);
  if (noteBg !== undefined) docData.noteBg = noteBg;

  if (Array.isArray(card.tasks)) {
    const cleanTasks: TodoTask[] = card.tasks.slice(0, 100).map((t, idx) => ({
      id: clampStr(t.id, 128) || `task-${idx}`,
      text: clampStr(t.text, 500) ?? '',
      done: Boolean(t.done),
    }));
    docData.tasks = cleanTasks;
  }
  if (typeof card.hideCompleted === 'boolean') docData.hideCompleted = card.hideCompleted;

  if (typeof card.imageSrc === 'string' && card.imageSrc.length <= 4000) {
    docData.imageSrc = card.imageSrc;
  }
  if (typeof card.mediaId === 'string' && card.mediaId.length <= 128) {
    docData.mediaId = card.mediaId;
  }
  const caption = clampStr(card.caption, 1000);
  if (caption !== undefined) docData.caption = caption;
  if (card.imageFit === 'cover' || card.imageFit === 'contain') docData.imageFit = card.imageFit;
  if (typeof card.aspectLocked === 'boolean') docData.aspectLocked = card.aspectLocked;
  if (typeof card.naturalWidth === 'number' && Number.isFinite(card.naturalWidth)) {
    docData.naturalWidth = card.naturalWidth;
  }
  if (typeof card.naturalHeight === 'number' && Number.isFinite(card.naturalHeight)) {
    docData.naturalHeight = card.naturalHeight;
  }

  const url = clampStr(card.url, 2048);
  if (url !== undefined) docData.url = url;
  const description = clampStr(card.description, 2000);
  if (description !== undefined) docData.description = description;
  const favicon = clampStr(card.favicon, 2048);
  if (favicon !== undefined) docData.favicon = favicon;
  const thumbnail = clampStr(card.thumbnail, 2048);
  if (thumbnail !== undefined) docData.thumbnail = thumbnail;
  const embedProvider = clampStr(card.embedProvider, 32);
  if (embedProvider !== undefined) docData.embedProvider = embedProvider;
  const embedUrl = clampStr(card.embedUrl, 2048);
  if (embedUrl !== undefined) docData.embedUrl = embedUrl;

  if (card.swatchMode === 'single' || card.swatchMode === 'palette') {
    docData.swatchMode = card.swatchMode;
  }
  if (Array.isArray(card.swatches)) {
    const cleanSwatches: SwatchColor[] = card.swatches.slice(0, 30).map((s, idx) => ({
      id: clampStr(s.id, 128) || `sw-${idx}`,
      hex: clampStr(s.hex, 32) ?? '#000000',
      name: clampStr(s.name, 120) ?? '',
    }));
    docData.swatches = cleanSwatches;
  }

  const columnAccent = clampStr(card.columnAccent, 32);
  if (columnAccent !== undefined) docData.columnAccent = columnAccent;
  const sectionColor = clampStr(card.sectionColor, 32);
  if (sectionColor !== undefined) docData.sectionColor = sectionColor;
  if (typeof card.moveContents === 'boolean') docData.moveContents = card.moveContents;

  const fileName = clampStr(card.fileName, 300);
  if (fileName !== undefined) docData.fileName = fileName;
  if (typeof card.fileSize === 'number' && Number.isFinite(card.fileSize)) {
    docData.fileSize = card.fileSize;
  }
  const mimeType = clampStr(card.mimeType, 128);
  if (mimeType !== undefined) docData.mimeType = mimeType;
  if (typeof card.fileSrc === 'string' && card.fileSrc.length <= 4000) {
    docData.fileSrc = card.fileSrc;
  }
  if (typeof card.isAudio === 'boolean') docData.isAudio = card.isAudio;

  const commentText = clampStr(card.commentText, 5000);
  if (commentText !== undefined) docData.commentText = commentText;
  const author = clampStr(card.author, 120);
  if (author !== undefined) docData.author = author;
  const timestamp = clampStr(card.timestamp, 64);
  if (timestamp !== undefined) docData.timestamp = timestamp;
  const commentColor = clampStr(card.commentColor, 32);
  if (commentColor !== undefined) docData.commentColor = commentColor;
  if (typeof card.resolved === 'boolean') docData.resolved = card.resolved;

  if (card.targetBoardId && isValidIdStr(card.targetBoardId)) {
    docData.targetBoardId = card.targetBoardId;
  }
  const boardIcon = clampStr(card.boardIcon, 64);
  if (boardIcon !== undefined) docData.boardIcon = boardIcon;
  const coverColor = clampStr(card.coverColor, 32);
  if (coverColor !== undefined) docData.coverColor = coverColor;
  if (typeof card.coverImage === 'string' && card.coverImage.length <= 4000) {
    docData.coverImage = card.coverImage;
  }

  const cardColor = clampStr(card.cardColor, 32);
  if (cardColor !== undefined) docData.cardColor = cardColor;
  const accentColor = clampStr(card.accentColor, 32);
  if (accentColor !== undefined) docData.accentColor = accentColor;
  if (Array.isArray(card.tagIds)) {
    docData.tagIds = card.tagIds.filter((t) => isValidIdStr(t)).slice(0, 20);
  }

  return docData;
}

export function sanitizeConnectionForFirestore(
  conn: Connection,
  ownerId: string
): Record<string, unknown> {
  const docData: Record<string, unknown> = {
    id: conn.id,
    ownerId,
    boardId: conn.boardId,
    curveStyle: conn.curveStyle,
    lineStyle: conn.lineStyle,
    strokeWidth: safeNum(conn.strokeWidth, 2),
    startHead: conn.startHead,
    endHead: conn.endHead,
    color: clampStr(conn.color, 32) ?? '#007AFF',
  };
  if (conn.fromCardId !== undefined) {
    docData.fromCardId = isValidIdStr(conn.fromCardId) ? conn.fromCardId : null;
  }
  if (conn.fromPort) docData.fromPort = conn.fromPort;
  if (typeof conn.fromX === 'number' && Number.isFinite(conn.fromX)) docData.fromX = conn.fromX;
  if (typeof conn.fromY === 'number' && Number.isFinite(conn.fromY)) docData.fromY = conn.fromY;

  if (conn.toCardId !== undefined) {
    docData.toCardId = isValidIdStr(conn.toCardId) ? conn.toCardId : null;
  }
  if (conn.toPort) docData.toPort = conn.toPort;
  if (typeof conn.toX === 'number' && Number.isFinite(conn.toX)) docData.toX = conn.toX;
  if (typeof conn.toY === 'number' && Number.isFinite(conn.toY)) docData.toY = conn.toY;

  const label = clampStr(conn.label, 200);
  if (label !== undefined) docData.label = label;

  return docData;
}

export function sanitizeTagForFirestore(
  tag: WorkspaceTag,
  ownerId: string
): Record<string, unknown> {
  return {
    id: tag.id,
    ownerId,
    label: clampStr(tag.label.trim() || 'Tag', 64) ?? 'Tag',
    color: clampStr(tag.color, 32) ?? '#007AFF',
    tagCreatedAt: safeNum(tag.createdAt, Date.now()),
  };
}

function stableEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => stableEquals(v, b[i]));
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a as Record<string, unknown>);
    const kb = Object.keys(b as Record<string, unknown>);
    if (ka.length !== kb.length) return false;
    return ka.every((k) =>
      stableEquals((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])
    );
  }
  return false;
}

const IMMUTABLE_KEYS = new Set([
  'id',
  'ownerId',
  'createdAt',
  'type',
  'boardCreatedAt',
  'tagCreatedAt',
]);

function buildUpdatePatch(
  prevDoc: Record<string, unknown>,
  nextDoc: Record<string, unknown>
): Record<string, unknown> | null {
  const patch: Record<string, unknown> = {};
  let changed = false;

  for (const [k, v] of Object.entries(nextDoc)) {
    if (IMMUTABLE_KEYS.has(k)) continue;
    if (!stableEquals(prevDoc[k], v)) {
      patch[k] = v;
      changed = true;
    }
  }
  for (const k of Object.keys(prevDoc)) {
    if (IMMUTABLE_KEYS.has(k)) continue;
    if (!(k in nextDoc)) {
      patch[k] = deleteField();
      changed = true;
    }
  }

  if (!changed) return null;
  patch.updatedAt = serverTimestamp();
  return patch;
}

class BatchQueue {
  private batches: { batch: WriteBatch; count: number }[] = [];

  private current(): WriteBatch {
    const last = this.batches[this.batches.length - 1];
    if (!last || last.count >= 400) {
      const next = { batch: writeBatch(db), count: 0 };
      this.batches.push(next);
      return next.batch;
    }
    return last.batch;
  }

  private bump() {
    this.batches[this.batches.length - 1].count += 1;
  }

  setCreate(ref: ReturnType<typeof doc>, data: Record<string, unknown>) {
    this.current().set(ref, {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    this.bump();
  }

  update(ref: ReturnType<typeof doc>, patch: Record<string, unknown>) {
    this.current().update(ref, patch);
    this.bump();
  }

  delete(ref: ReturnType<typeof doc>) {
    this.current().delete(ref);
    this.bump();
  }

  async commitAll(pathHint: string): Promise<void> {
    for (const item of this.batches) {
      if (item.count === 0) continue;
      try {
        await item.batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, pathHint);
      }
    }
  }
}

async function compressImageBlobIfNeeded(blob: Blob): Promise<Blob> {
  if (!blob.type.startsWith('image/') || blob.size <= 480000) return blob;
  try {
    const imgUrl = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode error'));
      el.src = imgUrl;
    });
    URL.revokeObjectURL(imgUrl);

    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return blob;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const q of [0.82, 0.68, 0.52]) {
      const compressed = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', q)
      );
      if (compressed && compressed.size <= 520000) return compressed;
    }
    const jpeg = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.72)
    );
    return jpeg ?? blob;
  } catch {
    return blob;
  }
}

export async function uploadMediaBlobToCloud(
  uid: string,
  mediaId: string,
  blob: Blob
): Promise<void> {
  if (!isValidIdStr(uid) || !isValidIdStr(mediaId)) return;
  const prepared = await compressImageBlobIfNeeded(blob);
  const dataUrl = await blobToDataUrl(prepared);
  if (dataUrl.length > MAX_MEDIA_DATA_URL_LEN) {
    return;
  }
  const path = `users/${uid}/media/${mediaId}`;
  const ref = doc(db, 'users', uid, 'media', mediaId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await setDoc(
        ref,
        {
          id: mediaId,
          ownerId: uid,
          mimeType: clampStr(prepared.type || 'application/octet-stream', 128) ?? 'application/octet-stream',
          dataUrl,
          sizeBytes: dataUrl.length,
          createdAt: snap.data().createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
    } else {
      await setDoc(ref, {
        id: mediaId,
        ownerId: uid,
        mimeType: clampStr(prepared.type || 'application/octet-stream', 128) ?? 'application/octet-stream',
        dataUrl,
        sizeBytes: dataUrl.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMediaBlobFromCloud(
  uid: string,
  mediaId: string
): Promise<Blob | null> {
  if (!isValidIdStr(uid) || !isValidIdStr(mediaId)) return null;
  const path = `users/${uid}/media/${mediaId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'media', mediaId));
    if (!snap.exists()) return null;
    const dataUrl = snap.data()?.dataUrl;
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
    return await dataUrlToBlob(dataUrl);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncLocalMediaReferencesForWorkspace(
  uid: string,
  workspace: WorkspaceData
): Promise<void> {
  const mediaIds = new Set<string>();
  for (const card of Object.values(workspace.cards)) {
    for (const src of [card.imageSrc, card.fileSrc, card.coverImage]) {
      if (typeof src === 'string' && src.startsWith('idb://')) {
        const id = src.slice(6);
        if (isValidIdStr(id)) mediaIds.add(id);
      }
    }
  }
  for (const mediaId of mediaIds) {
    const blob = await getMediaBlob(mediaId);
    if (blob) {
      await uploadMediaBlobToCloud(uid, mediaId, blob).catch(() => {});
    }
  }
}

export async function ensureUserProfileAndSeedIfEmpty(
  user: User,
  localWorkspace: WorkspaceData
): Promise<{ seeded: boolean; knownIds: KnownRemoteIds }> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const userPath = `users/${uid}`;

  try {
    const userSnap = await getDoc(userRef);
    const activeBoardId = isValidIdStr(localWorkspace.activeBoardId)
      ? localWorkspace.activeBoardId
      : Object.keys(localWorkspace.boards)[0] || 'board-root';

    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid,
        email: clampStr(user.email ?? '', 320) ?? '',
        displayName: clampStr(user.displayName ?? 'Atelier User', 120) ?? 'Atelier User',
        ...(user.photoURL ? { photoURL: clampStr(user.photoURL, 512) } : {}),
        activeBoardId,
        theme: localWorkspace.theme === 'dark' ? 'dark' : 'light',
        autoGrammar: localWorkspace.autoGrammar ?? true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  let existingBoardDocs;
  try {
    existingBoardDocs = await getDocs(
      query(collection(db, 'users', uid, 'boards'), where('ownerId', '==', uid))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/boards`);
  }

  const knownIds: KnownRemoteIds = {
    boards: new Set<string>(),
    cards: new Set<string>(),
    connections: new Set<string>(),
    tags: new Set<string>(),
  };

  if (existingBoardDocs.empty) {
    const queue = new BatchQueue();
    for (const board of Object.values(localWorkspace.boards)) {
      if (!isValidIdStr(board.id)) continue;
      queue.setCreate(doc(db, 'users', uid, 'boards', board.id), sanitizeBoardForFirestore(board, uid));
      knownIds.boards.add(board.id);
    }
    for (const card of Object.values(localWorkspace.cards)) {
      if (!isValidIdStr(card.id) || !isValidIdStr(card.boardId)) continue;
      queue.setCreate(doc(db, 'users', uid, 'cards', card.id), sanitizeCardForFirestore(card, uid));
      knownIds.cards.add(card.id);
    }
    for (const conn of Object.values(localWorkspace.connections)) {
      if (!isValidIdStr(conn.id) || !isValidIdStr(conn.boardId)) continue;
      queue.setCreate(
        doc(db, 'users', uid, 'connections', conn.id),
        sanitizeConnectionForFirestore(conn, uid)
      );
      knownIds.connections.add(conn.id);
    }
    for (const tag of localWorkspace.tags ?? []) {
      if (!isValidIdStr(tag.id)) continue;
      queue.setCreate(doc(db, 'users', uid, 'tags', tag.id), sanitizeTagForFirestore(tag, uid));
      knownIds.tags.add(tag.id);
    }
    await queue.commitAll(`users/${uid}`);
    void syncLocalMediaReferencesForWorkspace(uid, localWorkspace);
    return { seeded: true, knownIds };
  }

  return { seeded: false, knownIds };
}

export async function pushWorkspaceDiffToCloud(
  user: User,
  prevWorkspace: WorkspaceData,
  nextWorkspace: WorkspaceData,
  knownIds: KnownRemoteIds
): Promise<void> {
  const uid = user.uid;
  const queue = new BatchQueue();

  // 1. User preferences
  const prefChanged =
    prevWorkspace.theme !== nextWorkspace.theme ||
    (prevWorkspace.autoGrammar ?? true) !== (nextWorkspace.autoGrammar ?? true) ||
    prevWorkspace.activeBoardId !== nextWorkspace.activeBoardId;

  if (prefChanged && isValidIdStr(nextWorkspace.activeBoardId)) {
    queue.update(doc(db, 'users', uid), {
      activeBoardId: nextWorkspace.activeBoardId,
      theme: nextWorkspace.theme === 'dark' ? 'dark' : 'light',
      autoGrammar: nextWorkspace.autoGrammar ?? true,
      email: clampStr(user.email ?? '', 320) ?? '',
      displayName: clampStr(user.displayName ?? 'Atelier User', 120) ?? 'Atelier User',
      ...(user.photoURL ? { photoURL: clampStr(user.photoURL, 512) } : {}),
      updatedAt: serverTimestamp(),
    });
  }

  // 2. Boards
  for (const [id, nextBoard] of Object.entries(nextWorkspace.boards)) {
    if (!isValidIdStr(id)) continue;
    const nextDoc = sanitizeBoardForFirestore(nextBoard, uid);
    const prevBoard = prevWorkspace.boards[id];
    if (!prevBoard || !knownIds.boards.has(id)) {
      queue.setCreate(doc(db, 'users', uid, 'boards', id), nextDoc);
      knownIds.boards.add(id);
    } else {
      const patch = buildUpdatePatch(sanitizeBoardForFirestore(prevBoard, uid), nextDoc);
      if (patch) queue.update(doc(db, 'users', uid, 'boards', id), patch);
    }
  }
  for (const id of Object.keys(prevWorkspace.boards)) {
    if (!nextWorkspace.boards[id] && knownIds.boards.has(id)) {
      queue.delete(doc(db, 'users', uid, 'boards', id));
      knownIds.boards.delete(id);
    }
  }

  // 3. Cards
  for (const [id, nextCard] of Object.entries(nextWorkspace.cards)) {
    if (!isValidIdStr(id) || !isValidIdStr(nextCard.boardId)) continue;
    const nextDoc = sanitizeCardForFirestore(nextCard, uid);
    const prevCard = prevWorkspace.cards[id];
    if (!prevCard || !knownIds.cards.has(id)) {
      queue.setCreate(doc(db, 'users', uid, 'cards', id), nextDoc);
      knownIds.cards.add(id);
    } else {
      const patch = buildUpdatePatch(sanitizeCardForFirestore(prevCard, uid), nextDoc);
      if (patch) queue.update(doc(db, 'users', uid, 'cards', id), patch);
    }
  }
  for (const id of Object.keys(prevWorkspace.cards)) {
    if (!nextWorkspace.cards[id] && knownIds.cards.has(id)) {
      queue.delete(doc(db, 'users', uid, 'cards', id));
      knownIds.cards.delete(id);
    }
  }

  // 4. Connections
  for (const [id, nextConn] of Object.entries(nextWorkspace.connections)) {
    if (!isValidIdStr(id) || !isValidIdStr(nextConn.boardId)) continue;
    const nextDoc = sanitizeConnectionForFirestore(nextConn, uid);
    const prevConn = prevWorkspace.connections[id];
    if (!prevConn || !knownIds.connections.has(id)) {
      queue.setCreate(doc(db, 'users', uid, 'connections', id), nextDoc);
      knownIds.connections.add(id);
    } else {
      const patch = buildUpdatePatch(sanitizeConnectionForFirestore(prevConn, uid), nextDoc);
      if (patch) queue.update(doc(db, 'users', uid, 'connections', id), patch);
    }
  }
  for (const id of Object.keys(prevWorkspace.connections)) {
    if (!nextWorkspace.connections[id] && knownIds.connections.has(id)) {
      queue.delete(doc(db, 'users', uid, 'connections', id));
      knownIds.connections.delete(id);
    }
  }

  // 5. Tags
  const prevTagsMap = new Map((prevWorkspace.tags ?? []).map((t) => [t.id, t]));
  const nextTagsMap = new Map((nextWorkspace.tags ?? []).map((t) => [t.id, t]));
  for (const [id, nextTag] of nextTagsMap.entries()) {
    if (!isValidIdStr(id)) continue;
    const nextDoc = sanitizeTagForFirestore(nextTag, uid);
    const prevTag = prevTagsMap.get(id);
    if (!prevTag || !knownIds.tags.has(id)) {
      queue.setCreate(doc(db, 'users', uid, 'tags', id), nextDoc);
      knownIds.tags.add(id);
    } else {
      const patch = buildUpdatePatch(sanitizeTagForFirestore(prevTag, uid), nextDoc);
      if (patch) queue.update(doc(db, 'users', uid, 'tags', id), patch);
    }
  }
  for (const id of prevTagsMap.keys()) {
    if (!nextTagsMap.has(id) && knownIds.tags.has(id)) {
      queue.delete(doc(db, 'users', uid, 'tags', id));
      knownIds.tags.delete(id);
    }
  }

  await queue.commitAll(`users/${uid}`);
}

export interface RemoteWorkspacePayload {
  workspace: WorkspaceData;
  knownIds: KnownRemoteIds;
  remoteActiveBoardId?: string;
}

export function subscribeToCloudWorkspace(
  uid: string,
  onRemoteUpdate: (payload: RemoteWorkspacePayload) => void
): () => void {
  let profileData: Record<string, unknown> | null = null;
  let boardsMap: Record<string, Board> = {};
  let cardsMap: Record<string, CardItem> = {};
  let connectionsMap: Record<string, Connection> = {};
  let tagsList: WorkspaceTag[] = [];

  const ready = {
    profile: false,
    boards: false,
    cards: false,
    connections: false,
    tags: false,
  };

  const knownIds: KnownRemoteIds = {
    boards: new Set<string>(),
    cards: new Set<string>(),
    connections: new Set<string>(),
    tags: new Set<string>(),
  };

  const emitIfReady = () => {
    if (!ready.profile || !ready.boards || !ready.cards || !ready.connections || !ready.tags) {
      return;
    }
    const boardIds = Object.keys(boardsMap);
    if (boardIds.length === 0) return;

    const remoteActive =
      typeof profileData?.activeBoardId === 'string' && boardsMap[profileData.activeBoardId]
        ? profileData.activeBoardId
        : boardIds[0];

    const workspace: WorkspaceData = {
      boards: boardsMap,
      cards: cardsMap,
      connections: connectionsMap,
      tags: tagsList,
      autoGrammar: typeof profileData?.autoGrammar === 'boolean' ? profileData.autoGrammar : true,
      activeBoardId: remoteActive,
      theme: profileData?.theme === 'dark' ? 'dark' : 'light',
    };

    onRemoteUpdate({
      workspace,
      knownIds: {
        boards: new Set(knownIds.boards),
        cards: new Set(knownIds.cards),
        connections: new Set(knownIds.connections),
        tags: new Set(knownIds.tags),
      },
      remoteActiveBoardId: remoteActive,
    });
  };

  const unsubProfile = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (snap.metadata.hasPendingWrites && ready.profile) return;
      profileData = snap.exists() ? (snap.data() as Record<string, unknown>) : {};
      ready.profile = true;
      emitIfReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  );

  const unsubBoards = onSnapshot(
    query(collection(db, 'users', uid, 'boards'), where('ownerId', '==', uid)),
    (snap) => {
      if (snap.metadata.hasPendingWrites && ready.boards) return;
      const next: Record<string, Board> = {};
      const ids = new Set<string>();
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const board: Board = {
          id: String(d.id ?? docSnap.id),
          parentId: typeof d.parentId === 'string' ? d.parentId : null,
          title: String(d.title ?? 'Untitled Space'),
          ...(d.kind ? { kind: d.kind as SpaceKind } : {}),
          ...(typeof d.coverImage === 'string' ? { coverImage: d.coverImage } : {}),
          background: (d.background as BoardBgStyle) ?? 'warm',
          showGrid: Boolean(d.showGrid ?? true),
          snapToGrid: Boolean(d.snapToGrid ?? true),
          ...(Array.isArray(d.tagIds) ? { tagIds: d.tagIds as string[] } : {}),
          createdAt: typeof d.boardCreatedAt === 'number' ? d.boardCreatedAt : Date.now(),
          updatedAt: typeof d.boardUpdatedAt === 'number' ? d.boardUpdatedAt : Date.now(),
        };
        next[board.id] = board;
        ids.add(board.id);
      });
      boardsMap = next;
      knownIds.boards = ids;
      ready.boards = true;
      emitIfReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/boards`);
    }
  );

  const unsubCards = onSnapshot(
    query(collection(db, 'users', uid, 'cards'), where('ownerId', '==', uid)),
    (snap) => {
      if (snap.metadata.hasPendingWrites && ready.cards) return;
      const next: Record<string, CardItem> = {};
      const ids = new Set<string>();
      snap.forEach((docSnap) => {
        const d = { ...docSnap.data() } as Record<string, unknown>;
        delete d.ownerId;
        delete d.createdAt;
        delete d.updatedAt;
        const card = d as unknown as CardItem;
        if (!card.id) card.id = docSnap.id;
        next[card.id] = card;
        ids.add(card.id);
      });
      cardsMap = next;
      knownIds.cards = ids;
      ready.cards = true;
      emitIfReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/cards`);
    }
  );

  const unsubConns = onSnapshot(
    query(collection(db, 'users', uid, 'connections'), where('ownerId', '==', uid)),
    (snap) => {
      if (snap.metadata.hasPendingWrites && ready.connections) return;
      const next: Record<string, Connection> = {};
      const ids = new Set<string>();
      snap.forEach((docSnap) => {
        const d = { ...docSnap.data() } as Record<string, unknown>;
        delete d.ownerId;
        delete d.createdAt;
        delete d.updatedAt;
        const conn = d as unknown as Connection;
        if (!conn.id) conn.id = docSnap.id;
        next[conn.id] = conn;
        ids.add(conn.id);
      });
      connectionsMap = next;
      knownIds.connections = ids;
      ready.connections = true;
      emitIfReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/connections`);
    }
  );

  const unsubTags = onSnapshot(
    query(collection(db, 'users', uid, 'tags'), where('ownerId', '==', uid)),
    (snap) => {
      if (snap.metadata.hasPendingWrites && ready.tags) return;
      const next: WorkspaceTag[] = [];
      const ids = new Set<string>();
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const tag: WorkspaceTag = {
          id: String(d.id ?? docSnap.id),
          label: String(d.label ?? 'Tag'),
          color: String(d.color ?? '#007AFF'),
          createdAt: typeof d.tagCreatedAt === 'number' ? d.tagCreatedAt : Date.now(),
        };
        next.push(tag);
        ids.add(tag.id);
      });
      next.sort((a, b) => a.createdAt - b.createdAt);
      tagsList = next;
      knownIds.tags = ids;
      ready.tags = true;
      emitIfReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/tags`);
    }
  );

  return () => {
    unsubProfile();
    unsubBoards();
    unsubCards();
    unsubConns();
    unsubTags();
  };
}
