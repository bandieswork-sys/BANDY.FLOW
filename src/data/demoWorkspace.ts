import { WorkspaceData } from '../types/workspace';

// Generate a tiny gentle ambient chord WAV data URL so the demo Audio card plays real audio
function createAmbientChordWavDataUrl(): string {
  const sampleRate = 16000;
  const duration = 3.2;
  const numSamples = Math.floor(sampleRate * duration);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const freqs = [220, 277.18, 329.63, 440]; // Warm A major studio pad
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const env = Math.sin(Math.PI * Math.min(1, t / duration)) * Math.exp(-t * 0.45);
    let sample = 0;
    for (const f of freqs) {
      sample += Math.sin(2 * Math.PI * f * t) * 0.16;
    }
    const clamped = Math.max(-1, Math.min(1, sample * env));
    view.setInt16(44 + i * 2, clamped * 32767, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

export function createDemoWorkspace(): WorkspaceData {
  const now = Date.now();
  const rootId = 'board-root';
  const brandBoardId = 'board-brand-identity';
  const packagingBoardId = 'board-packaging-prototypes';

  return {
    activeBoardId: rootId,
    theme: 'light',
    autoGrammar: true,
    tags: [
      { id: 'tag-design', label: 'Design', color: '#007AFF', createdAt: now },
      { id: 'tag-priority', label: 'Priority', color: '#FF9500', createdAt: now },
      { id: 'tag-reference', label: 'Reference', color: '#34C759', createdAt: now },
      { id: 'tag-review', label: 'Review', color: '#AF52DE', createdAt: now },
    ],
    boards: {
      [rootId]: {
        id: rootId,
        parentId: null,
        title: 'Creative Direction — Demo Board',
        kind: 'moodboard',
        coverImage: '/src/assets/images/moodboard_ceramic_vessel_1796216787762.jpg',
        background: 'warm',
        showGrid: true,
        snapToGrid: false,
        tagIds: ['tag-design', 'tag-reference'],
        createdAt: now,
        updatedAt: now,
      },
      [brandBoardId]: {
        id: brandBoardId,
        parentId: rootId,
        title: 'Brand Identity & Typography',
        background: 'warm',
        showGrid: true,
        snapToGrid: false,
        createdAt: now,
        updatedAt: now,
      },
      [packagingBoardId]: {
        id: packagingBoardId,
        parentId: brandBoardId,
        title: 'Packaging Prototypes',
        background: 'stone',
        showGrid: true,
        snapToGrid: false,
        createdAt: now,
        updatedAt: now,
      },
    },
    cards: {
      // Section framing the moodboard references
      'card-sec-1': {
        id: 'card-sec-1',
        boardId: rootId,
        type: 'section',
        x: 400,
        y: 50,
        width: 720,
        height: 690,
        zIndex: 1,
        title: '01. Visual Atmosphere & Tactile Materials',
        sectionColor: '#EFEFF4',
        moveContents: true,
      },

      // Narrative Note Card
      'card-note-1': {
        id: 'card-note-1',
        boardId: rootId,
        type: 'note',
        x: 40,
        y: 50,
        width: 300,
        height: 320,
        zIndex: 10,
        title: 'Creative Brief — Autumn Atelier',
        noteBg: '#FFFFFF',
        tagIds: ['tag-design', 'tag-priority'],
        contentHtml:
          '<p><b>Core Direction:</b> Quiet architectural warmth rooted in raw stone, unbleached Belgian linen, and matte stoneware.</p><blockquote><p>"Let natural daylight and honest surface grain carry the composition."</p></blockquote><ul><li>Avoid glossy finishes or synthetic saturation</li><li>Pair generous negative space with crisp tabular type</li></ul>',
      },

      // Color Swatch Palette Card
      'card-swatch-1': {
        id: 'card-swatch-1',
        boardId: rootId,
        type: 'swatch',
        x: 40,
        y: 410,
        width: 300,
        height: 330,
        zIndex: 11,
        title: 'Mineral & Clay Palette',
        swatchMode: 'palette',
        tagIds: ['tag-design'],
        swatches: [
          { id: 'sw-1', hex: '#F7F6F2', name: 'Warm Plaster' },
          { id: 'sw-2', hex: '#D8CFC2', name: 'Raw Travertine' },
          { id: 'sw-3', hex: '#8C7A65', name: 'Weathered Oak' },
          { id: 'sw-4', hex: '#C26D47', name: 'Kiln Terracotta' },
          { id: 'sw-5', hex: '#23221F', name: 'Charcoal Ink' },
        ],
      },

      // Image Cards inside Section
      'card-img-1': {
        id: 'card-img-1',
        boardId: rootId,
        type: 'image',
        x: 430,
        y: 118,
        width: 320,
        height: 278,
        zIndex: 12,
        imageSrc: '/src/assets/images/moodboard_ceramic_vessel_1796216787762.jpg',
        caption: 'Matte stoneware silhouettes & plinth proportion',
        imageFit: 'cover',
        aspectLocked: true,
      },
      'card-img-2': {
        id: 'card-img-2',
        boardId: rootId,
        type: 'image',
        x: 780,
        y: 118,
        width: 310,
        height: 590,
        zIndex: 13,
        imageSrc: '/src/assets/images/moodboard_arch_concrete_1796216788746.jpg',
        caption: 'Morning shadow geometry — gallery daylight study',
        imageFit: 'cover',
        aspectLocked: true,
      },
      'card-img-3': {
        id: 'card-img-3',
        boardId: rootId,
        type: 'image',
        x: 430,
        y: 424,
        width: 320,
        height: 284,
        zIndex: 14,
        imageSrc: '/src/assets/images/moodboard_linen_swatch_1796216788904.jpg',
        caption: 'Belgian flax linen & handmade deckle paper',
        imageFit: 'cover',
        aspectLocked: true,
      },

      // Nested Sub-Board Card
      'card-board-1': {
        id: 'card-board-1',
        boardId: rootId,
        type: 'board',
        x: 805,
        y: 780,
        width: 315,
        height: 116,
        zIndex: 15,
        title: 'Brand Identity & Typography',
        targetBoardId: brandBoardId,
        boardIcon: 'type',
        coverColor: '#1C1C1E',
        coverImage: '/src/assets/images/moodboard_typography_print_1796216789287.jpg',
      },

      // Column Card
      'card-col-1': {
        id: 'card-col-1',
        boardId: rootId,
        type: 'column',
        x: 1180,
        y: 50,
        width: 340,
        height: 690,
        zIndex: 16,
        title: 'Production Sprint',
        columnAccent: '#007AFF',
      },
      // Children inside Production Sprint Column
      'card-col-child-todo': {
        id: 'card-col-child-todo',
        boardId: rootId,
        type: 'todo',
        x: 0,
        y: 0,
        width: 308,
        height: 270,
        zIndex: 17,
        parentColumnId: 'card-col-1',
        columnOrder: 0,
        title: 'Studio Deliverables',
        hideCompleted: false,
        tasks: [
          { id: 't-1', text: 'Finalize stoneware glaze samples', done: true },
          { id: 't-2', text: 'Approve letterpress paper stock', done: true },
          { id: 't-3', text: 'Shoot amber apothecary vessels', done: false },
          { id: 't-4', text: 'Export lookbook PDF for print', done: false },
        ],
      },
      'card-col-child-note': {
        id: 'card-col-child-note',
        boardId: rootId,
        type: 'note',
        x: 0,
        y: 0,
        width: 308,
        height: 145,
        zIndex: 18,
        parentColumnId: 'card-col-1',
        columnOrder: 1,
        title: 'Paper Mill Spec',
        noteBg: '#FBF9F4',
        contentHtml:
          '<p>Use <code>350gsm</code> unbleached cotton rag with blind deboss depth of <b>0.6mm</b>.</p>',
      },
      'card-col-child-link': {
        id: 'card-col-child-link',
        boardId: rootId,
        type: 'link',
        x: 0,
        y: 0,
        width: 308,
        height: 175,
        zIndex: 19,
        parentColumnId: 'card-col-1',
        columnOrder: 2,
        url: 'https://www.are.na',
        title: 'Are.na — Material Research Archive',
        description: 'Curated visual references for tactile packaging and spatial lighting.',
        embedProvider: 'none',
        favicon: 'https://www.google.com/s2/favicons?domain=are.na&sz=64',
      },

      // Comment / Sticky Note
      'card-comment-1': {
        id: 'card-comment-1',
        boardId: rootId,
        type: 'comment',
        x: 40,
        y: 780,
        width: 300,
        height: 150,
        zIndex: 20,
        author: 'Clara Vance',
        timestamp: '2h ago',
        commentColor: '#FEF7D6',
        tagIds: ['tag-review'],
        commentText: 'Love the travertine contrast here — let us double-click Brand Identity to review the type specimens.',
        resolved: false,
      },

      // Audio / File Card
      'card-file-1': {
        id: 'card-file-1',
        boardId: rootId,
        type: 'file',
        x: 400,
        y: 780,
        width: 375,
        height: 142,
        zIndex: 21,
        fileName: 'showroom_ambient_pad.wav',
        fileSize: 102480,
        mimeType: 'audio/wav',
        fileSrc: createAmbientChordWavDataUrl(),
        isAudio: true,
      },

      // === SUB-BOARD 1: Brand Identity & Typography ===
      'card-sub-img-1': {
        id: 'card-sub-img-1',
        boardId: brandBoardId,
        type: 'image',
        x: 60,
        y: 70,
        width: 325,
        height: 405,
        zIndex: 10,
        imageSrc: '/src/assets/images/moodboard_typography_print_1796216789287.jpg',
        caption: 'Blind-debossed stationery & Swiss book grid',
        imageFit: 'cover',
        aspectLocked: true,
      },
      'card-sub-note-1': {
        id: 'card-sub-note-1',
        boardId: brandBoardId,
        type: 'note',
        x: 435,
        y: 70,
        width: 315,
        height: 230,
        zIndex: 11,
        title: 'Type Hierarchy System',
        noteBg: '#FFFFFF',
        contentHtml:
          '<h3>Display & Editorial</h3><p><b>SF Pro Display</b> for clear architectural titles, paired with <code>SF Mono</code> for batch codes and technical labels.</p>',
      },
      'card-sub-link-embed': {
        id: 'card-sub-link-embed',
        boardId: brandBoardId,
        type: 'link',
        x: 435,
        y: 335,
        width: 335,
        height: 245,
        zIndex: 12,
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        title: 'Swiss Grid & Editorial Motion Reference',
        description: 'Interactive video reference embedded directly inside the workspace.',
        embedProvider: 'youtube',
        embedUrl: 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
        favicon: 'https://www.google.com/s2/favicons?domain=youtube.com&sz=64',
      },
      'card-sub-board-2': {
        id: 'card-sub-board-2',
        boardId: brandBoardId,
        type: 'board',
        x: 815,
        y: 70,
        width: 300,
        height: 116,
        zIndex: 13,
        title: 'Packaging Prototypes',
        targetBoardId: packagingBoardId,
        boardIcon: 'layers',
        coverColor: '#7A5C43',
        coverImage: '/src/assets/images/moodboard_packaging_glass_1796216790990.jpg',
      },
      'card-sub-todo-1': {
        id: 'card-sub-todo-1',
        boardId: brandBoardId,
        type: 'todo',
        x: 815,
        y: 225,
        width: 300,
        height: 240,
        zIndex: 14,
        title: 'Typography Checklist',
        hideCompleted: false,
        tasks: [
          { id: 'st-1', text: 'Verify optical kerning on logotype', done: true },
          { id: 'st-2', text: 'Test tabular numerals on labels', done: false },
          { id: 'st-3', text: 'Prepare press-ready vector PDF', done: false },
        ],
      },

      // === SUB-BOARD 2: Packaging Prototypes ===
      'card-pack-img-1': {
        id: 'card-pack-img-1',
        boardId: packagingBoardId,
        type: 'image',
        x: 80,
        y: 80,
        width: 375,
        height: 295,
        zIndex: 10,
        imageSrc: '/src/assets/images/moodboard_packaging_glass_1796216790990.jpg',
        caption: 'Amber apothecary bottle · 50ml cotton label test',
        imageFit: 'cover',
        aspectLocked: true,
      },
      'card-pack-swatch': {
        id: 'card-pack-swatch',
        boardId: packagingBoardId,
        type: 'swatch',
        x: 500,
        y: 80,
        width: 295,
        height: 240,
        zIndex: 11,
        title: 'Amber Glass & Cork',
        swatchMode: 'palette',
        swatches: [
          { id: 'ps-1', hex: '#7A3E12', name: 'Amber Glass' },
          { id: 'ps-2', hex: '#EFECE6', name: 'Cotton Label' },
          { id: 'ps-3', hex: '#B99872', name: 'Natural Cork' },
        ],
      },
    },
    connections: {
      'conn-1': {
        id: 'conn-1',
        boardId: rootId,
        fromCardId: 'card-note-1',
        fromPort: 'right',
        toCardId: 'card-img-1',
        toPort: 'left',
        curveStyle: 'bezier',
        lineStyle: 'solid',
        strokeWidth: 2,
        startHead: 'dot',
        endHead: 'arrow',
        color: '#8E8E93',
        label: 'informs',
      },
      'conn-2': {
        id: 'conn-2',
        boardId: rootId,
        fromCardId: 'card-swatch-1',
        fromPort: 'right',
        toCardId: 'card-img-3',
        toPort: 'left',
        curveStyle: 'bezier',
        lineStyle: 'dashed',
        strokeWidth: 2,
        startHead: 'none',
        endHead: 'arrow',
        color: '#007AFF',
        label: 'palette study',
      },
      'conn-3': {
        id: 'conn-3',
        boardId: brandBoardId,
        fromCardId: 'card-sub-note-1',
        fromPort: 'right',
        toCardId: 'card-sub-board-2',
        toPort: 'left',
        curveStyle: 'bezier',
        lineStyle: 'solid',
        strokeWidth: 2,
        startHead: 'none',
        endHead: 'arrow',
        color: '#8E8E93',
        label: 'applied to',
      },
    },
  };
}
