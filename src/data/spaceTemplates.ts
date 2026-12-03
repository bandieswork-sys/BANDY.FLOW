import { Board, CardItem, Connection, SpaceKind } from '../types/workspace';

export interface SpaceTemplateBundle {
  boards: Board[];
  cards: CardItem[];
  connections: Connection[];
  rootBoardId: string;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface SpaceCatalogItem {
  kind: SpaceKind;
  title: string;
  category: 'Primary' | 'Extra Space';
  subtitle: string;
  highlights: string[];
  previewImage?: string;
}

export const SPACE_CATALOG: SpaceCatalogItem[] = [
  {
    kind: 'moodboard',
    title: 'Visual Moodboard',
    category: 'Primary',
    subtitle: 'Curate visual references, color palettes, tactile materials, and nested sub-boards.',
    highlights: ['Images & Lightbox', 'Color Swatches', 'Nested Boards'],
    previewImage: '/src/assets/images/moodboard_ceramic_vessel_1796216787762.jpg',
  },
  {
    kind: 'charts',
    title: 'Charts & Flow Diagrams',
    category: 'Primary',
    subtitle: 'Map system flows, decision trees, architecture, and connected node diagrams.',
    highlights: ['Orthogonal & Bezier Arrows', 'Snap Grid', 'Labeled Branches'],
    previewImage: '/src/assets/images/moodboard_arch_concrete_1796216788746.jpg',
  },
  {
    kind: 'kanban',
    title: 'Production Sprint Board',
    category: 'Extra Space',
    subtitle: 'Organize deliverables across drag-and-drop columns with task checklists and reviews.',
    highlights: ['Auto-Stacking Columns', 'Task Progress', 'Sticky Reviews'],
  },
  {
    kind: 'research',
    title: 'Research & Media Archive',
    category: 'Extra Space',
    subtitle: 'Collect YouTube, Figma, Spotify embeds, bookmarks, audio notes, and synthesis briefs.',
    highlights: ['Interactive Embeds', 'Audio Player', 'Rich Bookmarks'],
  },
  {
    kind: 'blank',
    title: 'Blank Spatial Canvas',
    category: 'Extra Space',
    subtitle: 'Start with an open infinite grid and build your own custom layout from scratch.',
    highlights: ['Infinite Pan & Zoom', 'Double-Click Notes', 'Freeform Grid'],
  },
];

export function createSpaceFromTemplate(kind: SpaceKind, customTitle?: string): SpaceTemplateBundle {
  const now = Date.now();
  const rootId = uid('board');

  if (kind === 'charts') {
    const board: Board = {
      id: rootId,
      parentId: null,
      title: customTitle?.trim() || 'System Flow & Architecture Chart',
      kind: 'charts',
      background: 'white',
      showGrid: true,
      snapToGrid: true,
      createdAt: now,
      updatedAt: now,
    };

    const nStart = uid('card');
    const nGate = uid('card');
    const nPathA = uid('card');
    const nPathB = uid('card');
    const nEnd = uid('card');
    const nLegend = uid('card');
    const secId = uid('card');

    const cards: CardItem[] = [
      {
        id: secId,
        boardId: rootId,
        type: 'section',
        x: 40,
        y: 50,
        width: 1200,
        height: 540,
        zIndex: 1,
        title: 'User Onboarding & Approval Flow',
        sectionColor: '#EAF4FF',
        moveContents: true,
      },
      {
        id: nStart,
        boardId: rootId,
        type: 'note',
        x: 75,
        y: 205,
        width: 240,
        height: 165,
        zIndex: 10,
        title: '01. Entry Trigger',
        noteBg: '#FFFFFF',
        contentHtml: '<p>Client submits brief or uploads visual assets into workspace.</p>',
      },
      {
        id: nGate,
        boardId: rootId,
        type: 'note',
        x: 385,
        y: 195,
        width: 255,
        height: 185,
        zIndex: 11,
        title: '02. Validation Gate',
        noteBg: '#FBF9F4',
        contentHtml: '<p><b>Decision:</b> Verify brand guidelines, aspect ratios, and color contrast.</p>',
      },
      {
        id: nPathA,
        boardId: rootId,
        type: 'note',
        x: 720,
        y: 110,
        width: 250,
        height: 160,
        zIndex: 12,
        title: '03A. Approved Track',
        noteBg: '#EAF6ED',
        contentHtml: '<p>Proceed to studio production & client sign-off.</p>',
      },
      {
        id: nPathB,
        boardId: rootId,
        type: 'note',
        x: 720,
        y: 325,
        width: 250,
        height: 165,
        zIndex: 13,
        title: '03B. Revision Loop',
        noteBg: '#FDECEC',
        contentHtml: '<p>Flag unresolved comments and route back to creative lead.</p>',
      },
      {
        id: nEnd,
        boardId: rootId,
        type: 'todo',
        x: 1030,
        y: 110,
        width: 270,
        height: 245,
        zIndex: 14,
        title: '04. Release Checklist',
        hideCompleted: false,
        tasks: [
          { id: uid('t'), text: 'Export 2x PNG assets', done: true },
          { id: uid('t'), text: 'Generate shareable link', done: false },
          { id: uid('t'), text: 'Archive JSON backup', done: false },
        ],
      },
      {
        id: nLegend,
        boardId: rootId,
        type: 'comment',
        x: 75,
        y: 415,
        width: 280,
        height: 140,
        zIndex: 15,
        author: 'Flow Tip',
        timestamp: 'Guide',
        commentColor: '#FEF7D6',
        commentText: 'Select any arrow to switch between Bezier, Straight, or Orthogonal Elbow routing.',
        resolved: false,
      },
    ];

    const connections: Connection[] = [
      {
        id: uid('conn'),
        boardId: rootId,
        fromCardId: nStart,
        fromPort: 'right',
        toCardId: nGate,
        toPort: 'left',
        curveStyle: 'elbow',
        lineStyle: 'solid',
        strokeWidth: 2,
        startHead: 'dot',
        endHead: 'arrow',
        color: '#1D1D1F',
        label: 'submits',
      },
      {
        id: uid('conn'),
        boardId: rootId,
        fromCardId: nGate,
        fromPort: 'right',
        toCardId: nPathA,
        toPort: 'left',
        curveStyle: 'elbow',
        lineStyle: 'solid',
        strokeWidth: 2,
        startHead: 'none',
        endHead: 'arrow',
        color: '#34C759',
        label: 'approved',
      },
      {
        id: uid('conn'),
        boardId: rootId,
        fromCardId: nGate,
        fromPort: 'bottom',
        toCardId: nPathB,
        toPort: 'left',
        curveStyle: 'elbow',
        lineStyle: 'dashed',
        strokeWidth: 2,
        startHead: 'none',
        endHead: 'arrow',
        color: '#FF3B30',
        label: 'needs edits',
      },
      {
        id: uid('conn'),
        boardId: rootId,
        fromCardId: nPathA,
        fromPort: 'right',
        toCardId: nEnd,
        toPort: 'left',
        curveStyle: 'straight',
        lineStyle: 'solid',
        strokeWidth: 2,
        startHead: 'none',
        endHead: 'arrow',
        color: '#007AFF',
        label: 'publish',
      },
    ];

    return { boards: [board], cards, connections, rootBoardId: rootId };
  }

  if (kind === 'kanban') {
    const board: Board = {
      id: rootId,
      parentId: null,
      title: customTitle?.trim() || 'Sprint & Production Board',
      kind: 'kanban',
      background: 'warm',
      showGrid: true,
      snapToGrid: true,
      createdAt: now,
      updatedAt: now,
    };

    const col1 = uid('col');
    const col2 = uid('col');
    const col3 = uid('col');

    const cards: CardItem[] = [
      {
        id: col1,
        boardId: rootId,
        type: 'column',
        x: 60,
        y: 60,
        width: 335,
        height: 460,
        zIndex: 10,
        title: 'Backlog',
        columnAccent: '#8E8E93',
      },
      {
        id: uid('c'),
        boardId: rootId,
        type: 'note',
        x: 0,
        y: 0,
        width: 303,
        height: 145,
        zIndex: 11,
        parentColumnId: col1,
        columnOrder: 0,
        title: 'Collect Lookbook References',
        noteBg: '#FFFFFF',
        contentHtml: '<p>Gather lighting and surface texture studies for Q4 campaign.</p>',
      },
      {
        id: uid('c'),
        boardId: rootId,
        type: 'todo',
        x: 0,
        y: 0,
        width: 303,
        height: 205,
        zIndex: 12,
        parentColumnId: col1,
        columnOrder: 1,
        title: 'Asset Requests',
        hideCompleted: false,
        tasks: [
          { id: uid('t'), text: 'Source linen fabric scans', done: false },
          { id: uid('t'), text: 'Draft typography pairings', done: false },
        ],
      },
      {
        id: col2,
        boardId: rootId,
        type: 'column',
        x: 445,
        y: 60,
        width: 335,
        height: 460,
        zIndex: 13,
        title: 'In Progress',
        columnAccent: '#007AFF',
      },
      {
        id: uid('c'),
        boardId: rootId,
        type: 'note',
        x: 0,
        y: 0,
        width: 303,
        height: 150,
        zIndex: 14,
        parentColumnId: col2,
        columnOrder: 0,
        title: 'Packaging Dielines v2',
        noteBg: '#FBF9F4',
        contentHtml: '<p>Refining 50ml apothecary cotton label margins and foil stamp specs.</p>',
      },
      {
        id: uid('c'),
        boardId: rootId,
        type: 'comment',
        x: 0,
        y: 0,
        width: 303,
        height: 140,
        zIndex: 15,
        parentColumnId: col2,
        columnOrder: 1,
        author: 'Design Lead',
        timestamp: 'Today',
        commentColor: '#FEF7D6',
        commentText: 'Drag cards freely between Backlog, In Progress, and Review.',
        resolved: false,
      },
      {
        id: col3,
        boardId: rootId,
        type: 'column',
        x: 830,
        y: 60,
        width: 335,
        height: 460,
        zIndex: 16,
        title: 'Review & Approved',
        columnAccent: '#34C759',
      },
      {
        id: uid('c'),
        boardId: rootId,
        type: 'swatch',
        x: 0,
        y: 0,
        width: 303,
        height: 235,
        zIndex: 17,
        parentColumnId: col3,
        columnOrder: 0,
        title: 'Approved Swatches',
        swatchMode: 'palette',
        swatches: [
          { id: uid('sw'), hex: '#F5F5F7', name: 'Apple Gray' },
          { id: uid('sw'), hex: '#1D1D1F', name: 'Space Ink' },
          { id: uid('sw'), hex: '#007AFF', name: 'System Blue' },
        ],
      },
    ];

    return { boards: [board], cards, connections: [], rootBoardId: rootId };
  }

  if (kind === 'research') {
    const board: Board = {
      id: rootId,
      parentId: null,
      title: customTitle?.trim() || 'Research & Media Archive',
      kind: 'research',
      background: 'stone',
      showGrid: true,
      snapToGrid: false,
      createdAt: now,
      updatedAt: now,
    };

    const cards: CardItem[] = [
      {
        id: uid('sec'),
        boardId: rootId,
        type: 'section',
        x: 50,
        y: 50,
        width: 790,
        height: 465,
        zIndex: 1,
        title: 'Primary Video & Web References',
        sectionColor: '#EFEFF4',
        moveContents: true,
      },
      {
        id: uid('lnk'),
        boardId: rootId,
        type: 'link',
        x: 85,
        y: 120,
        width: 350,
        height: 265,
        zIndex: 10,
        url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        title: 'Motion & Pacing Study',
        description: 'Interactive YouTube player embedded directly on the canvas.',
        embedProvider: 'youtube',
        embedUrl: 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
        favicon: 'https://www.google.com/s2/favicons?domain=youtube.com&sz=64',
      },
      {
        id: uid('lnk'),
        boardId: rootId,
        type: 'link',
        x: 470,
        y: 120,
        width: 335,
        height: 175,
        zIndex: 11,
        url: 'https://www.are.na',
        title: 'Are.na — Curated Research Channel',
        description: 'Paste any YouTube, Vimeo, Spotify, Figma, or Loom URL to auto-embed.',
        embedProvider: 'none',
        favicon: 'https://www.google.com/s2/favicons?domain=are.na&sz=64',
      },
      {
        id: uid('note'),
        boardId: rootId,
        type: 'note',
        x: 470,
        y: 325,
        width: 335,
        height: 165,
        zIndex: 12,
        title: 'Synthesis Notes',
        noteBg: '#FFFFFF',
        contentHtml:
          '<p>Paste images directly with <code>Ctrl/Cmd+V</code> or drag PDFs and audio tracks from your desktop.</p>',
      },
    ];

    return { boards: [board], cards, connections: [], rootBoardId: rootId };
  }

  if (kind === 'moodboard') {
    const board: Board = {
      id: rootId,
      parentId: null,
      title: customTitle?.trim() || 'Untitled Moodboard',
      kind: 'moodboard',
      coverImage: '/src/assets/images/moodboard_linen_swatch_1796216788904.jpg',
      background: 'warm',
      showGrid: true,
      snapToGrid: false,
      createdAt: now,
      updatedAt: now,
    };

    const noteId = uid('note');
    const imgId = uid('img');
    const swatchId = uid('sw');

    const cards: CardItem[] = [
      {
        id: noteId,
        boardId: rootId,
        type: 'note',
        x: 60,
        y: 70,
        width: 295,
        height: 225,
        zIndex: 10,
        title: 'Moodboard Concept',
        noteBg: '#FFFFFF',
        contentHtml:
          '<p>Capture visual direction, textures, and tone here. Double-click anywhere on the canvas to spawn a new note.</p>',
      },
      {
        id: imgId,
        boardId: rootId,
        type: 'image',
        x: 400,
        y: 70,
        width: 340,
        height: 265,
        zIndex: 11,
        imageSrc: '/src/assets/images/moodboard_linen_swatch_1796216788904.jpg',
        caption: 'Natural Belgian linen & raw cotton stock',
        imageFit: 'cover',
        aspectLocked: true,
      },
      {
        id: swatchId,
        boardId: rootId,
        type: 'swatch',
        x: 60,
        y: 335,
        width: 295,
        height: 235,
        zIndex: 12,
        title: 'Core Palette',
        swatchMode: 'palette',
        swatches: [
          { id: uid('s'), hex: '#F7F6F2', name: 'Warm Plaster' },
          { id: uid('s'), hex: '#C7B8A5', name: 'Raw Flax' },
          { id: uid('s'), hex: '#23221F', name: 'Charcoal Ink' },
        ],
      },
    ];

    return { boards: [board], cards, connections: [], rootBoardId: rootId };
  }

  // Blank space
  const board: Board = {
    id: rootId,
    parentId: null,
    title: customTitle?.trim() || 'Untitled Space',
    kind: 'blank',
    background: 'warm',
    showGrid: true,
    snapToGrid: false,
    createdAt: now,
    updatedAt: now,
  };

  return { boards: [board], cards: [], connections: [], rootBoardId: rootId };
}
