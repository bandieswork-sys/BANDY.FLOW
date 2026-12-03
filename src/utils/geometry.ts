import { AlignmentGuide, CardItem, CurveStyle, PortSide } from '../types/workspace';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export const COLUMN_HEADER_HEIGHT = 52;
export const COLUMN_PADDING_X = 16;
export const COLUMN_PADDING_TOP = 12;
export const COLUMN_PADDING_BOTTOM = 16;
export const COLUMN_GAP = 14;

export function getColumnChildren(columnId: string, cards: Record<string, CardItem>): CardItem[] {
  return Object.values(cards)
    .filter((c) => c.parentColumnId === columnId)
    .sort((a, b) => (a.columnOrder ?? 0) - (b.columnOrder ?? 0));
}

export function getColumnComputedHeight(column: CardItem, cards: Record<string, CardItem>): number {
  const children = getColumnChildren(column.id, cards);
  if (children.length === 0) return Math.max(column.height, 220);
  const childrenHeight = children.reduce((acc, child) => acc + child.height, 0);
  const gaps = Math.max(0, children.length - 1) * COLUMN_GAP;
  const needed = COLUMN_HEADER_HEIGHT + COLUMN_PADDING_TOP + childrenHeight + gaps + COLUMN_PADDING_BOTTOM;
  return Math.max(column.height, needed);
}

export function getCardCanvasRect(card: CardItem, cards: Record<string, CardItem>): Rect {
  if (card.type === 'column') {
    return {
      x: card.x,
      y: card.y,
      width: card.width,
      height: getColumnComputedHeight(card, cards),
    };
  }

  if (!card.parentColumnId) {
    return {
      x: card.x,
      y: card.y,
      width: card.width,
      height: card.height,
    };
  }

  const col = cards[card.parentColumnId];
  if (!col) {
    return { x: card.x, y: card.y, width: card.width, height: card.height };
  }

  const siblings = getColumnChildren(col.id, cards);
  let yOffset = col.y + COLUMN_HEADER_HEIGHT + COLUMN_PADDING_TOP;
  for (const sib of siblings) {
    if (sib.id === card.id) break;
    yOffset += sib.height + COLUMN_GAP;
  }

  return {
    x: col.x + COLUMN_PADDING_X,
    y: yOffset,
    width: Math.max(120, col.width - COLUMN_PADDING_X * 2),
    height: card.height,
  };
}

export function rotatePointAround(pt: Point, center: Point, deg: number): Point {
  if (!deg) return pt;
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = pt.x - center.x;
  const dy = pt.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

export function getPortPosition(rect: Rect, port: PortSide, rotationDeg = 0): Point {
  let pt: Point;
  switch (port) {
    case 'top':
      pt = { x: rect.x + rect.width / 2, y: rect.y };
      break;
    case 'right':
      pt = { x: rect.x + rect.width, y: rect.y + rect.height / 2 };
      break;
    case 'bottom':
      pt = { x: rect.x + rect.width / 2, y: rect.y + rect.height };
      break;
    case 'left':
      pt = { x: rect.x, y: rect.y + rect.height / 2 };
      break;
  }
  if (!rotationDeg) return pt;
  return rotatePointAround(pt, { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }, rotationDeg);
}

export function findNearestPort(rect: Rect, pt: Point, rotationDeg = 0): PortSide {
  const ports: PortSide[] = ['top', 'right', 'bottom', 'left'];
  let best: PortSide = 'left';
  let bestDist = Infinity;
  for (const p of ports) {
    const pos = getPortPosition(rect, p, rotationDeg);
    const dist = Math.hypot(pos.x - pt.x, pos.y - pt.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = p;
    }
  }
  return best;
}

export function isPointInsideRotatedRect(
  pt: Point,
  r: Rect,
  rotationDeg = 0,
  pad = 0
): boolean {
  const localPt = rotationDeg
    ? rotatePointAround(pt, { x: r.x + r.width / 2, y: r.y + r.height / 2 }, -rotationDeg)
    : pt;
  return (
    localPt.x >= r.x - pad &&
    localPt.x <= r.x + r.width + pad &&
    localPt.y >= r.y - pad &&
    localPt.y <= r.y + r.height + pad
  );
}

export function inferBestPortPair(fromRect: Rect, toRect: Rect): { fromPort: PortSide; toPort: PortSide } {
  const fc = { x: fromRect.x + fromRect.width / 2, y: fromRect.y + fromRect.height / 2 };
  const tc = { x: toRect.x + toRect.width / 2, y: toRect.y + toRect.height / 2 };
  const dx = tc.x - fc.x;
  const dy = tc.y - fc.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? { fromPort: 'right', toPort: 'left' } : { fromPort: 'left', toPort: 'right' };
  }
  return dy >= 0 ? { fromPort: 'bottom', toPort: 'top' } : { fromPort: 'top', toPort: 'bottom' };
}

function portDirection(port?: PortSide): Point {
  switch (port) {
    case 'top':
      return { x: 0, y: -1 };
    case 'right':
      return { x: 1, y: 0 };
    case 'bottom':
      return { x: 0, y: 1 };
    case 'left':
      return { x: -1, y: 0 };
    default:
      return { x: 0, y: 0 };
  }
}

export interface ComputedPath {
  d: string;
  midpoint: Point;
  startAngle: number;
  endAngle: number;
}

export function computeArrowPath(
  from: Point,
  fromPort: PortSide | undefined,
  to: Point,
  toPort: PortSide | undefined,
  style: CurveStyle
): ComputedPath {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);

  if (style === 'straight' || dist < 4) {
    const angle = Math.atan2(dy, dx);
    return {
      d: `M ${from.x} ${from.y} L ${to.x} ${to.y}`,
      midpoint: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 },
      startAngle: angle + Math.PI,
      endAngle: angle,
    };
  }

  if (style === 'elbow') {
    const dirA = portDirection(fromPort);
    const dirB = portDirection(toPort);
    const stub = Math.min(32, Math.max(16, dist * 0.2));
    const p1 = { x: from.x + dirA.x * stub, y: from.y + dirA.y * stub };
    const p2 = { x: to.x + dirB.x * stub, y: to.y + dirB.y * stub };

    const pts: Point[] = [from, p1];
    if (Math.abs(dirA.x) > 0 && Math.abs(dirB.x) > 0) {
      const midX = (p1.x + p2.x) / 2;
      pts.push({ x: midX, y: p1.y }, { x: midX, y: p2.y });
    } else if (Math.abs(dirA.y) > 0 && Math.abs(dirB.y) > 0) {
      const midY = (p1.y + p2.y) / 2;
      pts.push({ x: p1.x, y: midY }, { x: p2.x, y: midY });
    } else if (Math.abs(dirA.x) > 0) {
      pts.push({ x: p2.x, y: p1.y });
    } else {
      pts.push({ x: p1.x, y: p2.y });
    }
    pts.push(p2, to);

    const d = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
    const midIdx = Math.floor(pts.length / 2);
    const a = pts[midIdx - 1];
    const b = pts[midIdx];
    const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };

    const startAngle = Math.atan2(from.y - p1.y, from.x - p1.x);
    const endAngle = Math.atan2(to.y - p2.y, to.x - p2.x);
    return { d, midpoint, startAngle, endAngle };
  }

  // Smooth Bezier
  const dirA = fromPort ? portDirection(fromPort) : { x: Math.sign(dx) || 1, y: 0 };
  const dirB = toPort ? portDirection(toPort) : { x: -Math.sign(dx) || -1, y: 0 };
  const offset = Math.min(180, Math.max(45, dist * 0.42));

  const cp1 = { x: from.x + dirA.x * offset, y: from.y + dirA.y * offset };
  const cp2 = { x: to.x + dirB.x * offset, y: to.y + dirB.y * offset };

  // Evaluate cubic bezier at t=0.5
  const t = 0.5;
  const mt = 1 - t;
  const midX =
    mt * mt * mt * from.x +
    3 * mt * mt * t * cp1.x +
    3 * mt * t * t * cp2.x +
    t * t * t * to.x;
  const midY =
    mt * mt * mt * from.y +
    3 * mt * mt * t * cp1.y +
    3 * mt * t * t * cp2.y +
    t * t * t * to.y;

  const startAngle = Math.atan2(from.y - cp1.y, from.x - cp1.x);
  const endAngle = Math.atan2(to.y - cp2.y, to.x - cp2.x);

  return {
    d: `M ${from.x} ${from.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${to.x} ${to.y}`,
    midpoint: { x: midX, y: midY },
    startAngle,
    endAngle,
  };
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function isPointInsideRect(pt: Point, r: Rect): boolean {
  return pt.x >= r.x && pt.x <= r.x + r.width && pt.y >= r.y && pt.y <= r.y + r.height;
}

export function computeSnapAndGuides(
  moving: Rect,
  others: Rect[],
  snapToGrid: boolean,
  gridSize = 20
): { x: number; y: number; guides: AlignmentGuide[] } {
  let x = moving.x;
  let y = moving.y;
  const guides: AlignmentGuide[] = [];
  const threshold = 6;

  if (snapToGrid) {
    x = Math.round(x / gridSize) * gridSize;
    y = Math.round(y / gridSize) * gridSize;
  }

  let bestDx = threshold + 1;
  let snapGuideX: AlignmentGuide | null = null;
  let bestDy = threshold + 1;
  let snapGuideY: AlignmentGuide | null = null;

  const mLeft = x;
  const mCenterX = x + moving.width / 2;
  const mRight = x + moving.width;
  const mTop = y;
  const mCenterY = y + moving.height / 2;
  const mBottom = y + moving.height;

  for (const o of others) {
    const oLeft = o.x;
    const oCenterX = o.x + o.width / 2;
    const oRight = o.x + o.width;
    const oTop = o.y;
    const oCenterY = o.y + o.height / 2;
    const oBottom = o.y + o.height;

    const xPairs: [number, number][] = [
      [mLeft, oLeft],
      [mLeft, oRight],
      [mCenterX, oCenterX],
      [mRight, oLeft],
      [mRight, oRight],
    ];

    for (const [mVal, oVal] of xPairs) {
      const diff = Math.abs(mVal - oVal);
      if (diff < bestDx) {
        bestDx = diff;
        x = x + (oVal - mVal);
        snapGuideX = {
          orientation: 'vertical',
          pos: oVal,
          start: Math.min(mTop, oTop) - 20,
          end: Math.max(mBottom, oBottom) + 20,
        };
      }
    }

    const yPairs: [number, number][] = [
      [mTop, oTop],
      [mTop, oBottom],
      [mCenterY, oCenterY],
      [mBottom, oTop],
      [mBottom, oBottom],
    ];

    for (const [mVal, oVal] of yPairs) {
      const diff = Math.abs(mVal - oVal);
      if (diff < bestDy) {
        bestDy = diff;
        y = y + (oVal - mVal);
        snapGuideY = {
          orientation: 'horizontal',
          pos: oVal,
          start: Math.min(mLeft, oLeft) - 20,
          end: Math.max(mRight, oRight) + 20,
        };
      }
    }
  }

  if (snapGuideX) guides.push(snapGuideX);
  if (snapGuideY) guides.push(snapGuideY);

  return { x, y, guides };
}
