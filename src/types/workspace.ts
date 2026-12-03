export type CardType =
  | 'note'
  | 'todo'
  | 'image'
  | 'link'
  | 'swatch'
  | 'column'
  | 'section'
  | 'file'
  | 'comment'
  | 'board';

export type PortSide = 'top' | 'right' | 'bottom' | 'left';
export type CurveStyle = 'bezier' | 'straight' | 'elbow';
export type LineStyle = 'solid' | 'dashed' | 'dotted';
export type ArrowHead = 'none' | 'arrow' | 'dot' | 'diamond';
export type ToolMode = 'select' | 'hand' | 'arrow';
export type BoardBgStyle = 'warm' | 'white' | 'stone' | 'sage' | 'slate';

export interface TodoTask {
  id: string;
  text: string;
  done: boolean;
}

export interface SwatchColor {
  id: string;
  hex: string;
  name: string;
}

export type EmbedProvider =
  | 'youtube'
  | 'vimeo'
  | 'spotify'
  | 'figma'
  | 'codepen'
  | 'soundcloud'
  | 'loom'
  | 'none';

export interface CardItem {
  id: string;
  boardId: string;
  type: CardType;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  rotation?: number;
  locked?: boolean;

  // Column stacking membership
  parentColumnId?: string | null;
  columnOrder?: number;

  // Common title / label
  title?: string;

  // Note card
  contentHtml?: string;
  noteBg?: string;

  // Todo card
  tasks?: TodoTask[];
  hideCompleted?: boolean;

  // Image card
  imageSrc?: string; // URL, data URL, or idb://<mediaId>
  mediaId?: string;
  caption?: string;
  imageFit?: 'cover' | 'contain';
  aspectLocked?: boolean;
  naturalWidth?: number;
  naturalHeight?: number;

  // Link / Embed card
  url?: string;
  description?: string;
  favicon?: string;
  thumbnail?: string;
  embedProvider?: EmbedProvider;
  embedUrl?: string;

  // Swatch card
  swatchMode?: 'single' | 'palette';
  swatches?: SwatchColor[];

  // Column card
  columnAccent?: string;

  // Section card
  sectionColor?: string;
  moveContents?: boolean;

  // File / Audio card
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  fileSrc?: string; // URL, data URL, or idb://<mediaId>
  isAudio?: boolean;

  // Comment / Sticky card
  commentText?: string;
  author?: string;
  timestamp?: string;
  commentColor?: string;
  resolved?: boolean;

  // Nested Board card
  targetBoardId?: string;
  boardIcon?: string;
  coverColor?: string;
  coverImage?: string;

  // Universal component coloring & saved tags
  cardColor?: string;
  accentColor?: string;
  tagIds?: string[];
}

export interface WorkspaceTag {
  id: string;
  label: string;
  color: string;
  createdAt: number;
}

export interface Connection {
  id: string;
  boardId: string;
  fromCardId?: string | null;
  fromPort?: PortSide;
  fromX?: number;
  fromY?: number;
  toCardId?: string | null;
  toPort?: PortSide;
  toX?: number;
  toY?: number;
  curveStyle: CurveStyle;
  lineStyle: LineStyle;
  strokeWidth: number;
  startHead: ArrowHead;
  endHead: ArrowHead;
  color: string;
  label?: string;
}

export type SpaceKind = 'moodboard' | 'charts' | 'kanban' | 'research' | 'blank';

export interface Board {
  id: string;
  parentId: string | null;
  title: string;
  kind?: SpaceKind;
  coverImage?: string;
  background: BoardBgStyle;
  showGrid: boolean;
  snapToGrid: boolean;
  tagIds?: string[];
  createdAt: number;
  updatedAt: number;
}

export interface WorkspaceData {
  boards: Record<string, Board>;
  cards: Record<string, CardItem>;
  connections: Record<string, Connection>;
  tags?: WorkspaceTag[];
  autoGrammar?: boolean;
  activeBoardId: string;
  theme: 'light' | 'dark';
}

export interface ViewportState {
  panX: number;
  panY: number;
  zoom: number;
}

export interface AlignmentGuide {
  orientation: 'vertical' | 'horizontal';
  pos: number;
  start: number;
  end: number;
}

export interface SearchResultItem {
  cardId: string;
  boardId: string;
  boardTitle: string;
  breadcrumb: string;
  cardType: CardType;
  title: string;
  snippet: string;
}
