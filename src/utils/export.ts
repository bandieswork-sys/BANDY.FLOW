import { Board, CardItem, Connection, WorkspaceData } from '../types/workspace';
import {
  computeArrowPath,
  getCardCanvasRect,
  getColumnChildren,
  getPortPosition,
  inferBestPortPair,
} from './geometry';
import { blobToDataUrl, dataUrlToBlob, getMediaBlob, resolveMediaUrl, saveMediaBlob } from './storage';

function stripHtml(html?: string): string {
  if (!html) return '';
  const div = document.createElement('div');
  div.innerHTML = html;
  return (div.textContent || div.innerText || '').trim();
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface ExportRenderOptions {
  scale?: 1 | 2 | 3 | 4;
  backgroundMode?: 'board' | 'white' | 'transparent';
  includeGrid?: boolean;
  includeConnections?: boolean;
  onlyCardIds?: string[];
}

function filterCardsForExport(
  board: Board,
  cardsMap: Record<string, CardItem>,
  onlyCardIds?: string[]
): CardItem[] {
  const allBoardCards = Object.values(cardsMap).filter((c) => c.boardId === board.id);
  if (!onlyCardIds || onlyCardIds.length === 0) return allBoardCards;
  const selectedSet = new Set(onlyCardIds);
  // Include children of selected columns
  for (const c of allBoardCards) {
    if (c.parentColumnId && selectedSet.has(c.parentColumnId)) {
      selectedSet.add(c.id);
    }
  }
  return allBoardCards.filter((c) => selectedSet.has(c.id));
}

export function exportBoardToMarkdown(
  board: Board,
  cardsMap: Record<string, CardItem>,
  onlyCardIds?: string[]
): string {
  const boardCards = filterCardsForExport(board, cardsMap, onlyCardIds);
  const lines: string[] = [`# ${board.title}`, ''];

  const columns = boardCards.filter((c) => c.type === 'column');
  const includedIds = new Set(boardCards.map((c) => c.id));
  const freeform = boardCards.filter(
    (c) => c.type !== 'column' && (!c.parentColumnId || !includedIds.has(c.parentColumnId))
  );

  const renderCardMd = (card: CardItem, depth = 2): void => {
    const h = '#'.repeat(depth);
    switch (card.type) {
      case 'note':
        lines.push(`${h} ${card.title || 'Note'}`);
        lines.push(stripHtml(card.contentHtml) || '_Empty note_');
        lines.push('');
        break;
      case 'todo':
        lines.push(`${h} ${card.title || 'Checklist'}`);
        for (const t of card.tasks ?? []) {
          lines.push(`- [${t.done ? 'x' : ' '}] ${t.text}`);
        }
        lines.push('');
        break;
      case 'image':
        lines.push(`${h} Image: ${card.caption || 'Visual Reference'}`);
        if (card.imageSrc && !card.imageSrc.startsWith('data:')) {
          lines.push(`![${card.caption || 'Image'}](${card.imageSrc})`);
        }
        lines.push('');
        break;
      case 'link':
        lines.push(`${h} [${card.title || card.url || 'Link'}](${card.url || '#'})`);
        if (card.description) lines.push(card.description);
        lines.push('');
        break;
      case 'swatch':
        lines.push(`${h} ${card.title || 'Color Palette'}`);
        for (const sw of card.swatches ?? []) {
          lines.push(`- \`${sw.hex}\` ${sw.name ? `— ${sw.name}` : ''}`);
        }
        lines.push('');
        break;
      case 'board':
        lines.push(`${h} Sub-Board: ${card.title || 'Untitled Board'}`);
        lines.push('');
        break;
      case 'comment':
        lines.push(`> **${card.author || 'Comment'}** (${card.timestamp || ''}): ${card.commentText || ''}`);
        lines.push('');
        break;
      case 'file':
        lines.push(`${h} Attachment: ${card.fileName || 'File'}`);
        lines.push('');
        break;
      case 'section':
        lines.push(`---`);
        lines.push(`${h} Section: ${card.title || 'Untitled Section'}`);
        lines.push('');
        break;
      default:
        break;
    }
  };

  for (const col of columns) {
    lines.push(`## Column: ${col.title || 'Untitled Column'}`);
    lines.push('');
    const children = getColumnChildren(col.id, cardsMap);
    for (const child of children) {
      renderCardMd(child, 3);
    }
  }

  if (freeform.length > 0) {
    lines.push('## Canvas Items');
    lines.push('');
    for (const item of freeform.sort((a, b) => a.y - b.y || a.x - b.x)) {
      renderCardMd(item, 3);
    }
  }

  return lines.join('\n');
}

export interface WorkspaceBackupBundle {
  version: 1;
  exportedAt: string;
  workspace: WorkspaceData;
  mediaAssets: Record<string, string>;
}

export async function exportWorkspaceToJson(workspace: WorkspaceData): Promise<string> {
  const mediaAssets: Record<string, string> = {};
  for (const card of Object.values(workspace.cards)) {
    for (const src of [card.imageSrc, card.fileSrc]) {
      if (src?.startsWith('idb://')) {
        const mediaId = src.slice(6);
        if (!mediaAssets[mediaId]) {
          const blob = await getMediaBlob(mediaId);
          if (blob) {
            mediaAssets[mediaId] = await blobToDataUrl(blob);
          }
        }
      }
    }
  }
  const bundle: WorkspaceBackupBundle = {
    version: 1,
    exportedAt: new Date().toISOString(),
    workspace,
    mediaAssets,
  };
  return JSON.stringify(bundle, null, 2);
}

export async function parseImportedWorkspaceJson(rawText: string): Promise<WorkspaceData> {
  const parsed = JSON.parse(rawText) as WorkspaceBackupBundle | WorkspaceData;
  if ('workspace' in parsed && parsed.workspace?.boards) {
    if (parsed.mediaAssets) {
      for (const [mediaId, dataUrl] of Object.entries(parsed.mediaAssets)) {
        try {
          const blob = await dataUrlToBlob(dataUrl);
          await saveMediaBlob(mediaId, blob);
        } catch {
          // Skip invalid asset
        }
      }
    }
    return parsed.workspace;
  }
  if ('boards' in parsed && parsed.boards && parsed.activeBoardId) {
    return parsed as WorkspaceData;
  }
  throw new Error('Invalid Atelier Board JSON backup file.');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 8
): number {
  const paragraphs = text.split('\n');
  let curY = y;
  let linesDrawn = 0;

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      curY += lineHeight * 0.6;
      continue;
    }
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        linesDrawn++;
        curY += lineHeight;
        line = word;
        if (linesDrawn >= maxLines) return curY;
      } else {
        line = test;
      }
    }
    if (line && linesDrawn < maxLines) {
      ctx.fillText(line, x, curY);
      linesDrawn++;
      curY += lineHeight;
    }
  }
  return curY;
}

async function loadCanvasImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const resolved = await resolveMediaUrl(src);
  if (!resolved) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = resolved;
  });
}

export async function exportBoardToPng(
  board: Board,
  cardsMap: Record<string, CardItem>,
  connectionsMap: Record<string, Connection>,
  isDark: boolean,
  options: ExportRenderOptions = {}
): Promise<Blob> {
  const {
    scale = 2,
    backgroundMode = 'board',
    includeGrid = board.showGrid,
    includeConnections = true,
    onlyCardIds,
  } = options;

  const boardCards = filterCardsForExport(board, cardsMap, onlyCardIds).sort(
    (a, b) => a.zIndex - b.zIndex
  );
  const exportedIdSet = new Set(boardCards.map((c) => c.id));
  const boardConns = includeConnections
    ? Object.values(connectionsMap).filter((c) => {
        if (c.boardId !== board.id) return false;
        if (!onlyCardIds || onlyCardIds.length === 0) return true;
        return (
          (c.fromCardId && exportedIdSet.has(c.fromCardId)) ||
          (c.toCardId && exportedIdSet.has(c.toCardId))
        );
      })
    : [];

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const card of boardCards) {
    const rect = getCardCanvasRect(card, cardsMap);
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  }

  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 1200;
    maxY = 800;
  }

  const padding = 72;
  const width = Math.max(400, Math.ceil(maxX - minX + padding * 2));
  const height = Math.max(320, Math.ceil(maxY - minY + padding * 2));

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.scale(scale, scale);

  const bgColors: Record<Board['background'], string> = isDark
    ? {
        warm: '#000000',
        white: '#050507',
        stone: '#121214',
        sage: '#0D1410',
        slate: '#0B1018',
      }
    : {
        warm: '#F5F5F7',
        white: '#FFFFFF',
        stone: '#EFEFF4',
        sage: '#EDF6EF',
        slate: '#EDF4FC',
      };

  if (backgroundMode !== 'transparent') {
    ctx.fillStyle =
      backgroundMode === 'white'
        ? '#FFFFFF'
        : bgColors[board.background] || (isDark ? '#000000' : '#F5F5F7');
    ctx.fillRect(0, 0, width, height);
  }

  if (includeGrid && backgroundMode !== 'transparent') {
    const lightGrid = backgroundMode === 'white' || !isDark;
    ctx.fillStyle = lightGrid ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.10)';
    for (let gx = 20; gx < width; gx += 24) {
      for (let gy = 20; gy < height; gy += 24) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const offsetX = padding - minX;
  const offsetY = padding - minY;
  ctx.translate(offsetX, offsetY);

  // Preload images
  const imageCache = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    boardCards.map(async (c) => {
      if (c.type === 'image' && c.imageSrc) {
        imageCache.set(c.id, await loadCanvasImage(c.imageSrc));
      } else if (c.type === 'board' && c.coverImage) {
        imageCache.set(c.id, await loadCanvasImage(c.coverImage));
      }
    })
  );

  // Draw cards in order: sections -> columns -> other freeform -> column children
  const ordered = [
    ...boardCards.filter((c) => c.type === 'section'),
    ...boardCards.filter((c) => c.type === 'column'),
    ...boardCards.filter((c) => c.type !== 'section' && c.type !== 'column' && !c.parentColumnId),
    ...boardCards.filter((c) => Boolean(c.parentColumnId)),
  ];

  const cardSurface = isDark ? '#1C1C1E' : '#FFFFFF';
  const borderCol = isDark ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#F5F5F7' : '#1D1D1F';
  const textMuted = isDark ? '#98989D' : '#6E6E73';
  const uiFont = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Plus Jakarta Sans", sans-serif';
  const monoFont = '"SF Mono", ui-monospace, "JetBrains Mono", monospace';

  for (const card of ordered) {
    const r = getCardCanvasRect(card, cardsMap);
    const rotRad = ((card.rotation ?? 0) * Math.PI) / 180;
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;

    if (card.type === 'section') {
      ctx.save();
      if (rotRad) {
        ctx.translate(cx, cy);
        ctx.rotate(rotRad);
        ctx.translate(-cx, -cy);
      }
      drawRoundedRect(ctx, r.x, r.y, r.width, r.height, 16);
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.035)' : card.sectionColor || 'rgba(239,239,244,0.65)';
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = textMuted;
      ctx.font = `600 13px ${uiFont}`;
      ctx.fillText(card.title || 'Section', r.x + 14, r.y + 24);
      ctx.restore();
      continue;
    }

    ctx.save();
    if (rotRad) {
      ctx.translate(cx, cy);
      ctx.rotate(rotRad);
      ctx.translate(-cx, -cy);
    }
    ctx.shadowColor = isDark ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.06)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    drawRoundedRect(ctx, r.x, r.y, r.width, r.height, 16);

    if (card.type === 'column') {
      ctx.fillStyle = isDark ? '#161618' : '#F2F2F7';
    } else if (card.type === 'note' && card.noteBg && !isDark) {
      ctx.fillStyle = card.noteBg;
    } else if (card.type === 'comment' && !isDark) {
      ctx.fillStyle = card.commentColor || '#FEF7D6';
    } else {
      ctx.fillStyle = cardSurface;
    }
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    if (rotRad) {
      ctx.translate(cx, cy);
      ctx.rotate(rotRad);
      ctx.translate(-cx, -cy);
    }
    if (card.type === 'column') {
      ctx.fillStyle = textPrimary;
      ctx.font = `600 13.5px ${uiFont}`;
      ctx.fillText(card.title || 'Column', r.x + 14, r.y + 28);
      const count = getColumnChildren(card.id, cardsMap).length;
      ctx.fillStyle = textMuted;
      ctx.font = `500 11px ${monoFont}`;
      ctx.fillText(String(count), r.x + r.width - 24, r.y + 28);
    } else if (card.type === 'note') {
      ctx.fillStyle = textPrimary;
      ctx.font = `600 14.5px ${uiFont}`;
      let nextY = r.y + 24;
      if (card.title) {
        ctx.fillText(card.title, r.x + 14, nextY, r.width - 28);
        nextY += 20;
      }
      ctx.fillStyle = textMuted;
      ctx.font = `400 12.5px ${uiFont}`;
      wrapCanvasText(ctx, stripHtml(card.contentHtml), r.x + 14, nextY, r.width - 28, 17, 10);
    } else if (card.type === 'todo') {
      ctx.fillStyle = textPrimary;
      ctx.font = `600 13.5px ${uiFont}`;
      ctx.fillText(card.title || 'Checklist', r.x + 14, r.y + 24, r.width - 28);
      let ty = r.y + 46;
      for (const task of (card.tasks ?? []).slice(0, 6)) {
        ctx.strokeStyle = task.done ? '#007AFF' : borderCol;
        ctx.fillStyle = task.done ? '#007AFF' : 'transparent';
        drawRoundedRect(ctx, r.x + 14, ty - 9, 13, 13, 6.5);
        if (task.done) ctx.fill();
        ctx.stroke();
        ctx.fillStyle = task.done ? textMuted : textPrimary;
        ctx.font = `400 12.5px ${uiFont}`;
        ctx.fillText(task.text, r.x + 34, ty + 1, r.width - 48);
        ty += 22;
      }
    } else if (card.type === 'image') {
      const img = imageCache.get(card.id);
      const imgH = card.caption ? r.height - 32 : r.height;
      if (img) {
        ctx.save();
        drawRoundedRect(ctx, r.x + 1, r.y + 1, r.width - 2, imgH - 2, 15);
        ctx.clip();
        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const boxAspect = r.width / Math.max(1, imgH);
        let dw = r.width;
        let dh = imgH;
        let dx = r.x;
        let dy = r.y;
        if (imgAspect > boxAspect) {
          dw = imgH * imgAspect;
          dx = r.x - (dw - r.width) / 2;
        } else {
          dh = r.width / imgAspect;
          dy = r.y - (dh - imgH) / 2;
        }
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();
      } else {
        ctx.fillStyle = isDark ? '#2C2C2E' : '#F2F2F7';
        drawRoundedRect(ctx, r.x + 8, r.y + 8, r.width - 16, imgH - 16, 12);
        ctx.fill();
      }
      if (card.caption) {
        ctx.fillStyle = textMuted;
        ctx.font = `400 11.5px ${uiFont}`;
        ctx.fillText(card.caption, r.x + 12, r.y + r.height - 11, r.width - 24);
      }
    } else if (card.type === 'swatch') {
      ctx.fillStyle = textPrimary;
      ctx.font = `600 13.5px ${uiFont}`;
      ctx.fillText(card.title || 'Palette', r.x + 14, r.y + 24, r.width - 28);
      const swatches = card.swatches ?? [];
      const rowH = Math.max(22, Math.floor((r.height - 44) / Math.max(1, swatches.length)));
      swatches.slice(0, 6).forEach((sw, idx) => {
        const sy = r.y + 36 + idx * rowH;
        ctx.fillStyle = sw.hex;
        drawRoundedRect(ctx, r.x + 14, sy, 28, rowH - 6, 8);
        ctx.fill();
        ctx.fillStyle = textPrimary;
        ctx.font = `500 11px ${monoFont}`;
        ctx.fillText(sw.hex, r.x + 50, sy + rowH / 2);
        if (sw.name) {
          ctx.fillStyle = textMuted;
          ctx.font = `400 11px ${uiFont}`;
          ctx.fillText(sw.name, r.x + 115, sy + rowH / 2, r.width - 128);
        }
      });
    } else if (card.type === 'board') {
      ctx.fillStyle = card.coverColor || '#1C1C1E';
      drawRoundedRect(ctx, r.x + 10, r.y + 10, 56, r.height - 20, 12);
      ctx.fill();
      const thumb = imageCache.get(card.id);
      if (thumb) {
        ctx.save();
        drawRoundedRect(ctx, r.x + 10, r.y + 10, 56, r.height - 20, 12);
        ctx.clip();
        ctx.drawImage(thumb, r.x + 10, r.y + 10, 56, r.height - 20);
        ctx.restore();
      }
      ctx.fillStyle = textPrimary;
      ctx.font = `600 14px ${uiFont}`;
      ctx.fillText(card.title || 'Sub-board', r.x + 80, r.y + 44, r.width - 96);
      ctx.fillStyle = textMuted;
      ctx.font = `400 11.5px ${uiFont}`;
      ctx.fillText('Nested board', r.x + 80, r.y + 64);
    } else {
      ctx.fillStyle = textPrimary;
      ctx.font = `600 13.5px ${uiFont}`;
      ctx.fillText(card.title || card.fileName || card.author || card.type, r.x + 14, r.y + 26, r.width - 28);
      ctx.fillStyle = textMuted;
      ctx.font = `400 11.5px ${uiFont}`;
      const sub = card.description || card.commentText || card.url || '';
      wrapCanvasText(ctx, sub, r.x + 14, r.y + 46, r.width - 28, 16, 4);
    }
    ctx.restore();
  }

  // Draw smart arrows
  for (const conn of boardConns) {
    const fromCard = conn.fromCardId ? cardsMap[conn.fromCardId] : undefined;
    const toCard = conn.toCardId ? cardsMap[conn.toCardId] : undefined;
    const fromRect = fromCard ? getCardCanvasRect(fromCard, cardsMap) : undefined;
    const toRect = toCard ? getCardCanvasRect(toCard, cardsMap) : undefined;

    let fromPort = conn.fromPort;
    let toPort = conn.toPort;
    if (fromRect && toRect && (!fromPort || !toPort)) {
      const pair = inferBestPortPair(fromRect, toRect);
      fromPort = fromPort ?? pair.fromPort;
      toPort = toPort ?? pair.toPort;
    }

    const fromPt = fromRect
      ? getPortPosition(fromRect, fromPort ?? 'right', fromCard?.rotation ?? 0)
      : { x: conn.fromX ?? 0, y: conn.fromY ?? 0 };
    const toPt = toRect
      ? getPortPosition(toRect, toPort ?? 'left', toCard?.rotation ?? 0)
      : { x: conn.toX ?? 100, y: conn.toY ?? 100 };

    const computed = computeArrowPath(fromPt, fromPort, toPt, toPort, conn.curveStyle);
    const p2d = new Path2D(computed.d);
    ctx.save();
    ctx.strokeStyle = conn.color;
    ctx.lineWidth = conn.strokeWidth;
    if (conn.lineStyle === 'dashed') ctx.setLineDash([7, 5]);
    if (conn.lineStyle === 'dotted') ctx.setLineDash([2, 5]);
    ctx.stroke(p2d);
    ctx.setLineDash([]);

    if (conn.endHead === 'arrow') {
      ctx.save();
      ctx.translate(toPt.x, toPt.y);
      ctx.rotate(computed.endAngle);
      ctx.fillStyle = conn.color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-10, -5);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (conn.label) {
      ctx.font = `500 11px ${uiFont}`;
      const tw = ctx.measureText(conn.label).width;
      ctx.fillStyle = isDark ? '#1C1C1E' : '#FFFFFF';
      drawRoundedRect(ctx, computed.midpoint.x - tw / 2 - 10, computed.midpoint.y - 11, tw + 20, 22, 11);
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = textPrimary;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(conn.label, computed.midpoint.x, computed.midpoint.y);
    }
    ctx.restore();
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG encoding failed'));
    }, 'image/png');
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function resolveImageAsDataUrl(src?: string): Promise<string | null> {
  if (!src) return null;
  if (src.startsWith('data:')) return src;
  try {
    const resolved = await resolveMediaUrl(src);
    if (!resolved) return null;
    const res = await fetch(resolved);
    const blob = await res.blob();
    return await blobToDataUrl(blob);
  } catch {
    return null;
  }
}

export async function exportBoardToSvg(
  board: Board,
  cardsMap: Record<string, CardItem>,
  connectionsMap: Record<string, Connection>,
  isDark: boolean,
  options: ExportRenderOptions = {}
): Promise<string> {
  const {
    backgroundMode = 'board',
    includeGrid = board.showGrid,
    includeConnections = true,
    onlyCardIds,
  } = options;

  const boardCards = filterCardsForExport(board, cardsMap, onlyCardIds).sort(
    (a, b) => a.zIndex - b.zIndex
  );
  const exportedIdSet = new Set(boardCards.map((c) => c.id));
  const boardConns = includeConnections
    ? Object.values(connectionsMap).filter((c) => {
        if (c.boardId !== board.id) return false;
        if (!onlyCardIds || onlyCardIds.length === 0) return true;
        return (
          (c.fromCardId && exportedIdSet.has(c.fromCardId)) ||
          (c.toCardId && exportedIdSet.has(c.toCardId))
        );
      })
    : [];

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const card of boardCards) {
    const rect = getCardCanvasRect(card, cardsMap);
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 1200;
    maxY = 800;
  }

  const padding = 72;
  const width = Math.max(400, Math.ceil(maxX - minX + padding * 2));
  const height = Math.max(320, Math.ceil(maxY - minY + padding * 2));
  const offsetX = padding - minX;
  const offsetY = padding - minY;

  const bgColors: Record<Board['background'], string> = isDark
    ? { warm: '#000000', white: '#050507', stone: '#121214', sage: '#0D1410', slate: '#0B1018' }
    : { warm: '#F5F5F7', white: '#FFFFFF', stone: '#EFEFF4', sage: '#EDF6EF', slate: '#EDF4FC' };

  const effectiveDark = isDark && backgroundMode === 'board';
  const surfaceBg =
    backgroundMode === 'transparent'
      ? 'none'
      : backgroundMode === 'white'
      ? '#FFFFFF'
      : bgColors[board.background] || (isDark ? '#000000' : '#F5F5F7');

  const cardSurface = effectiveDark ? '#1C1C1E' : '#FFFFFF';
  const borderCol = effectiveDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
  const textPrimary = effectiveDark ? '#F5F5F7' : '#1D1D1F';
  const textMuted = effectiveDark ? '#98989D' : '#6E6E73';
  const uiFont = '-apple-system, BlinkMacSystemFont, SF Pro Display, Plus Jakarta Sans, sans-serif';
  const monoFont = 'SF Mono, ui-monospace, JetBrains Mono, monospace';

  const imgDataCache = new Map<string, string | null>();
  await Promise.all(
    boardCards.map(async (c) => {
      if (c.type === 'image' && c.imageSrc) {
        imgDataCache.set(c.id, await resolveImageAsDataUrl(c.imageSrc));
      } else if (c.type === 'board' && c.coverImage) {
        imgDataCache.set(c.id, await resolveImageAsDataUrl(c.coverImage));
      }
    })
  );

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
  );
  parts.push(`<defs>
    <filter id="cardShadow" x="-10%" y="-10%" width="120%" height="125%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#000000" flood-opacity="${effectiveDark ? '0.36' : '0.06'}" />
    </filter>
    <pattern id="dotGrid" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="12" r="1" fill="${effectiveDark ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.09)'}" />
    </pattern>
  </defs>`);

  if (surfaceBg !== 'none') {
    parts.push(`<rect width="${width}" height="${height}" fill="${surfaceBg}" />`);
  }
  if (includeGrid && surfaceBg !== 'none') {
    parts.push(`<rect width="${width}" height="${height}" fill="url(#dotGrid)" />`);
  }

  parts.push(`<g transform="translate(${offsetX}, ${offsetY})">`);

  const ordered = [
    ...boardCards.filter((c) => c.type === 'section'),
    ...boardCards.filter((c) => c.type === 'column'),
    ...boardCards.filter((c) => c.type !== 'section' && c.type !== 'column' && !c.parentColumnId),
    ...boardCards.filter((c) => Boolean(c.parentColumnId)),
  ];

  for (const card of ordered) {
    const r = getCardCanvasRect(card, cardsMap);
    const rotDeg = card.rotation ?? 0;
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    if (rotDeg) {
      parts.push(`<g transform="rotate(${rotDeg} ${cx} ${cy})">`);
    }

    if (card.type === 'section') {
      const secFill = effectiveDark ? 'rgba(255,255,255,0.04)' : card.sectionColor || 'rgba(239,239,244,0.65)';
      const secStroke = effectiveDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
      parts.push(
        `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" rx="20" fill="${secFill}" stroke="${secStroke}" stroke-dasharray="6 5" />`
      );
      parts.push(
        `<text x="${r.x + 18}" y="${r.y + 26}" fill="${textMuted}" font-family="${uiFont}" font-size="13" font-weight="600">${escapeXml(
          card.title || 'Section'
        )}</text>`
      );
      if (rotDeg) parts.push('</g>');
      continue;
    }

    let fill = cardSurface;
    if (card.type === 'column') fill = effectiveDark ? '#161618' : '#F2F2F7';
    else if (card.type === 'note' && card.noteBg && !effectiveDark) fill = card.noteBg;
    else if (card.type === 'comment' && !effectiveDark) fill = card.commentColor || '#FEF7D6';

    parts.push(
      `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" rx="20" fill="${fill}" stroke="${borderCol}" filter="url(#cardShadow)" />`
    );

    if (card.type === 'column') {
      const count = getColumnChildren(card.id, cardsMap).length;
      parts.push(
        `<text x="${r.x + 16}" y="${r.y + 30}" fill="${textPrimary}" font-family="${uiFont}" font-size="13.5" font-weight="600">${escapeXml(
          card.title || 'Column'
        )}</text>`
      );
      parts.push(
        `<text x="${r.x + r.width - 18}" y="${r.y + 30}" text-anchor="end" fill="${textMuted}" font-family="${monoFont}" font-size="11">${count}</text>`
      );
    } else if (card.type === 'note') {
      parts.push(
        `<text x="${r.x + 18}" y="${r.y + 28}" fill="${textPrimary}" font-family="${uiFont}" font-size="14" font-weight="600">${escapeXml(
          card.title || 'Note'
        )}</text>`
      );
      const body = stripHtml(card.contentHtml).slice(0, 180);
      parts.push(
        `<text x="${r.x + 18}" y="${r.y + 52}" fill="${textMuted}" font-family="${uiFont}" font-size="12">${escapeXml(
          body
        )}</text>`
      );
    } else if (card.type === 'todo') {
      parts.push(
        `<text x="${r.x + 18}" y="${r.y + 28}" fill="${textPrimary}" font-family="${uiFont}" font-size="13.5" font-weight="600">${escapeXml(
          card.title || 'Checklist'
        )}</text>`
      );
      (card.tasks ?? []).slice(0, 6).forEach((task, idx) => {
        const ty = r.y + 52 + idx * 24;
        parts.push(
          `<circle cx="${r.x + 24}" cy="${ty - 4}" r="6" fill="${task.done ? '#007AFF' : 'none'}" stroke="${
            task.done ? '#007AFF' : borderCol
          }" stroke-width="1.5" />`
        );
        parts.push(
          `<text x="${r.x + 38}" y="${ty}" fill="${task.done ? textMuted : textPrimary}" font-family="${uiFont}" font-size="12">${escapeXml(
            task.text
          )}</text>`
        );
      });
    } else if (card.type === 'image') {
      const imgUrl = imgDataCache.get(card.id);
      const imgH = card.caption ? r.height - 36 : r.height;
      const clipId = `clip-${card.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
      if (imgUrl) {
        parts.push(
          `<defs><clipPath id="${clipId}"><rect x="${r.x}" y="${r.y}" width="${r.width}" height="${imgH}" rx="20" /></clipPath></defs>`
        );
        parts.push(
          `<image href="${imgUrl}" x="${r.x}" y="${r.y}" width="${r.width}" height="${imgH}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})" />`
        );
      }
      if (card.caption) {
        parts.push(
          `<text x="${r.x + 16}" y="${r.y + r.height - 13}" fill="${textMuted}" font-family="${uiFont}" font-size="11.5">${escapeXml(
            card.caption
          )}</text>`
        );
      }
    } else if (card.type === 'swatch') {
      parts.push(
        `<text x="${r.x + 18}" y="${r.y + 28}" fill="${textPrimary}" font-family="${uiFont}" font-size="13.5" font-weight="600">${escapeXml(
          card.title || 'Palette'
        )}</text>`
      );
      const swatches = card.swatches ?? [];
      const rowH = Math.max(24, Math.floor((r.height - 46) / Math.max(1, swatches.length)));
      swatches.slice(0, 6).forEach((sw, idx) => {
        const sy = r.y + 40 + idx * rowH;
        parts.push(`<rect x="${r.x + 18}" y="${sy}" width="26" height="${Math.max(16, rowH - 8)}" rx="7" fill="${sw.hex}" />`);
        parts.push(
          `<text x="${r.x + 54}" y="${sy + rowH / 2}" fill="${textPrimary}" font-family="${monoFont}" font-size="11">${escapeXml(
            sw.hex
          )}</text>`
        );
        if (sw.name) {
          parts.push(
            `<text x="${r.x + 122}" y="${sy + rowH / 2}" fill="${textMuted}" font-family="${uiFont}" font-size="11">${escapeXml(
              sw.name
            )}</text>`
          );
        }
      });
    } else {
      parts.push(
        `<text x="${r.x + 18}" y="${r.y + 30}" fill="${textPrimary}" font-family="${uiFont}" font-size="13.5" font-weight="600">${escapeXml(
          card.title || card.fileName || card.author || card.type
        )}</text>`
      );
      const sub = (card.description || card.commentText || card.url || '').slice(0, 90);
      if (sub) {
        parts.push(
          `<text x="${r.x + 18}" y="${r.y + 52}" fill="${textMuted}" font-family="${uiFont}" font-size="11.5">${escapeXml(
            sub
          )}</text>`
        );
      }
    }
    if (rotDeg) {
      parts.push('</g>');
    }
  }

  for (const conn of boardConns) {
    const fromCard = conn.fromCardId ? cardsMap[conn.fromCardId] : undefined;
    const toCard = conn.toCardId ? cardsMap[conn.toCardId] : undefined;
    const fromRect = fromCard ? getCardCanvasRect(fromCard, cardsMap) : undefined;
    const toRect = toCard ? getCardCanvasRect(toCard, cardsMap) : undefined;
    let fromPort = conn.fromPort;
    let toPort = conn.toPort;
    if (fromRect && toRect && (!fromPort || !toPort)) {
      const pair = inferBestPortPair(fromRect, toRect);
      fromPort = fromPort ?? pair.fromPort;
      toPort = toPort ?? pair.toPort;
    }
    const fromPt = fromRect
      ? getPortPosition(fromRect, fromPort ?? 'right', fromCard?.rotation ?? 0)
      : { x: conn.fromX ?? 0, y: conn.fromY ?? 0 };
    const toPt = toRect
      ? getPortPosition(toRect, toPort ?? 'left', toCard?.rotation ?? 0)
      : { x: conn.toX ?? 100, y: conn.toY ?? 100 };

    const computed = computeArrowPath(fromPt, fromPort, toPt, toPort, conn.curveStyle);
    const dash =
      conn.lineStyle === 'dashed'
        ? `stroke-dasharray="${conn.strokeWidth * 4} ${conn.strokeWidth * 2.5}"`
        : conn.lineStyle === 'dotted'
        ? `stroke-dasharray="${conn.strokeWidth * 1.1} ${conn.strokeWidth * 2.5}"`
        : '';

    parts.push(
      `<path d="${computed.d}" fill="none" stroke="${conn.color}" stroke-width="${conn.strokeWidth}" stroke-linecap="round" ${dash} />`
    );

    if (conn.endHead === 'arrow') {
      const deg = (computed.endAngle * 180) / Math.PI;
      const size = Math.max(8, conn.strokeWidth * 3.4);
      parts.push(
        `<polygon points="0,0 ${-size},${-size * 0.5} ${-size * 0.78},0 ${-size},${size * 0.5}" fill="${
          conn.color
        }" transform="translate(${toPt.x}, ${toPt.y}) rotate(${deg})" />`
      );
    }

    if (conn.label) {
      const w = conn.label.length * 7.6 + 20;
      parts.push(
        `<g transform="translate(${computed.midpoint.x}, ${computed.midpoint.y})">
          <rect x="${-w / 2}" y="-11" width="${w}" height="22" rx="11" fill="${cardSurface}" stroke="${borderCol}" />
          <text text-anchor="middle" dominant-baseline="central" fill="${textPrimary}" font-family="${uiFont}" font-size="11" font-weight="500">${escapeXml(
            conn.label
          )}</text>
        </g>`
      );
    }
  }

  parts.push('</g></svg>');
  return parts.join('\n');
}
