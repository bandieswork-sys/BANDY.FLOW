import React from 'react';

export interface SFIconProps {
  className?: string;
}

const base = (className?: string) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className: className || 'w-4 h-4',
  'aria-hidden': true as const,
});

/* Cursor & Canvas Tools (SF Symbols style) */
export const SFCursorArrow: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path
      d="M5.5 3.6L18.7 12.1C19.3 12.5 19.1 13.4 18.4 13.6L12.7 15.1L10.3 20.3C10 21 9 20.9 8.8 20.2L4.6 4.4C4.4 3.7 5 3.2 5.5 3.6Z"
      fill="currentColor"
    />
  </svg>
);

export const SFHandRaised: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 11.5V6.5a1.5 1.5 0 0 0-3 0V11" />
    <path d="M15 10.5V4.5a1.5 1.5 0 0 0-3 0v6.5" />
    <path d="M12 10.5V5.5a1.5 1.5 0 0 0-3 0v7.5" />
    <path d="M9 12.5V8.5a1.5 1.5 0 0 0-3 0v7a6 6 0 0 0 12 0v-4a1.5 1.5 0 0 0-3 0" />
  </svg>
);

export const SFArrowUpRight: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 17L17 7" />
    <path d="M8.5 7H17V15.5" />
  </svg>
);

export const SFNoteText: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="3.5" width="16" height="17" rx="3.5" />
    <path d="M4 8.5H20" strokeOpacity="0.45" />
    <path d="M8 12.5H16" />
    <path d="M8 16H13.5" />
  </svg>
);

export const SFChecklist: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6.2" cy="7.5" r="1.7" />
    <path d="M10.5 7.5H19" />
    <circle cx="6.2" cy="12.5" r="1.7" fill="currentColor" />
    <path d="M10.5 12.5H19" />
    <circle cx="6.2" cy="17.5" r="1.7" />
    <path d="M10.5 17.5H16.5" />
  </svg>
);

export const SFBubbleLeft: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 6.5C4.5 4.84 5.84 3.5 7.5 3.5H16.5C18.16 3.5 19.5 4.84 19.5 6.5V13.5C19.5 15.16 18.16 16.5 16.5 16.5H10.5L6 20V16.5H7.5C5.84 16.5 4.5 15.16 4.5 13.5V6.5Z" />
    <path d="M8.5 8.8H15.5" />
    <path d="M8.5 12H13" />
  </svg>
);

export const SFPhoto: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3.5" y="4.5" width="17" height="15" rx="3.2" />
    <circle cx="8.8" cy="9.2" r="1.4" fill="currentColor" stroke="none" />
    <path d="M4.5 17.5L9.8 12.6C10.4 12.05 11.35 12.08 11.9 12.68L14.2 15.1L16.2 13.3C16.75 12.8 17.6 12.82 18.12 13.35L20 15.3" />
  </svg>
);

export const SFLink: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l2.6-2.6a4.2 4.2 0 0 0-5.9-5.9l-1.4 1.4" />
    <path d="M13.8 10.2a4.2 4.2 0 0 0-5.9 0l-2.6 2.6a4.2 4.2 0 0 0 5.9 5.9l1.4-1.4" />
  </svg>
);

export const SFDocWaveform: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 12V12.01" />
    <path d="M8 8.5V15.5" />
    <path d="M12 5V19" />
    <path d="M16 8V16" />
    <path d="M19.5 10.5V13.5" />
  </svg>
);

export const SFPaintPalette: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3.5C7.3 3.5 3.5 7.2 3.5 11.8C3.5 16.4 7.1 20 11.5 20C12.7 20 13.5 19.1 13.5 18C13.5 17.4 13.2 16.9 12.9 16.5C12.6 16.1 12.9 15.5 13.5 15.5H15.5C18.3 15.5 20.5 13.4 20.5 10.7C20.5 6.6 16.7 3.5 12 3.5Z" />
    <circle cx="8" cy="10.5" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="11.5" cy="7.5" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="8.8" r="1.15" fill="currentColor" stroke="none" />
  </svg>
);

export const SFColumns: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
    <path d="M9.2 4.5V19.5" />
    <path d="M14.8 4.5V19.5" />
  </svg>
);

export const SFSquareDashed: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7.5 4.5H5.8C4.8 4.5 4.5 4.8 4.5 5.8V7.5" />
    <path d="M16.5 4.5H18.2C19.2 4.5 19.5 4.8 19.5 5.8V7.5" />
    <path d="M4.5 16.5V18.2C4.5 19.2 4.8 19.5 5.8 19.5H7.5" />
    <path d="M19.5 16.5V18.2C19.5 19.2 19.2 19.5 18.2 19.5H16.5" />
    <path d="M10.5 4.5H13.5" />
    <path d="M10.5 19.5H13.5" />
    <path d="M4.5 10.5V13.5" />
    <path d="M19.5 10.5V13.5" />
  </svg>
);

export const SFFolder: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 7.2C3.5 5.7 4.7 4.5 6.2 4.5H9.3C10 4.5 10.6 4.8 11.1 5.3L12.3 6.5H17.8C19.3 6.5 20.5 7.7 20.5 9.2V16.8C20.5 18.3 19.3 19.5 17.8 19.5H6.2C4.7 19.5 3.5 18.3 3.5 16.8V7.2Z" />
  </svg>
);

export const SFPaintbrush: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18.2 4.3L19.7 5.8C20.3 6.4 20.3 7.3 19.7 7.9L11.7 15.9L8.1 12.3L16.1 4.3C16.7 3.7 17.6 3.7 18.2 4.3Z" />
    <path d="M8.1 12.3C6.1 12.8 5 14.3 5 16.2C5 17.4 4.2 18.4 3.5 19C5.5 19.7 8.4 19.4 10.1 17.7C10.9 16.9 11.4 16.4 11.7 15.9" />
  </svg>
);

/* Navigation, Chrome & Actions */
export const SFSearch: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="10.8" cy="10.8" r="6.3" />
    <path d="M15.5 15.5L20 20" />
  </svg>
);

export const SFHome: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.8 10.6L12 4L20.2 10.6" />
    <path d="M5.8 9.2V18.5C5.8 19.3 6.5 20 7.3 20H16.7C17.5 20 18.2 19.3 18.2 18.5V9.2" />
  </svg>
);

export const SFChevronRight: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6L15 12L9 18" />
  </svg>
);

export const SFChevronLeft: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 6L9 12L15 18" />
  </svg>
);

export const SFUndo: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8.5 6.5L4.5 10.5L8.5 14.5" />
    <path d="M5 10.5H14C17 10.5 19.5 12.8 19.5 15.8C19.5 17.5 18.3 18.8 16.5 19.2" />
  </svg>
);

export const SFRedo: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15.5 6.5L19.5 10.5L15.5 14.5" />
    <path d="M19 10.5H10C7 10.5 4.5 12.8 4.5 15.8C4.5 17.5 5.7 18.8 7.5 19.2" />
  </svg>
);

export const SFGrid: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)}>
    {[6, 12, 18].flatMap((cy) =>
      [6, 12, 18].map((cx) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.45" fill="currentColor" />)
    )}
  </svg>
);

export const SFMagnet: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6.5 5.5V12C6.5 15 8.9 17.5 12 17.5C15.1 17.5 17.5 15 17.5 12V5.5" />
    <path d="M6.5 8.5H9.5V12C9.5 13.4 10.6 14.5 12 14.5C13.4 14.5 14.5 13.4 14.5 12V8.5H17.5" />
  </svg>
);

export const SFPlus: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M12 5V19" />
    <path d="M5 12H19" />
  </svg>
);

export const SFMinus: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M5.5 12H18.5" />
  </svg>
);

export const SFMaximize: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 4.5H19.5V9.5" />
    <path d="M9.5 19.5H4.5V14.5" />
    <path d="M19.5 4.5L13.5 10.5" />
    <path d="M4.5 19.5L10.5 13.5" />
  </svg>
);

export const SFMinimize: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 9.5H14.5V5" />
    <path d="M5 14.5H9.5V19" />
    <path d="M14.5 9.5L19.5 4.5" />
    <path d="M9.5 14.5L4.5 19.5" />
  </svg>
);

export const SFSun: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
    <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
    <path d="M12 3.2V5.2M12 18.8V20.8M3.2 12H5.2M18.8 12H20.8M5.8 5.8L7.2 7.2M16.8 16.8L18.2 18.2M18.2 5.8L16.8 7.2M7.2 16.8L5.8 18.2" />
  </svg>
);

export const SFMoon: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path
      d="M19.2 14.4A7.6 7.6 0 0 1 9.6 4.8a7.6 7.6 0 1 0 9.6 9.6Z"
      fill="currentColor"
    />
  </svg>
);

export const SFPlayDisplay: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3.5" y="4.5" width="17" height="12.5" rx="2.8" />
    <path d="M8.5 20H15.5" />
    <path d="M10.5 8.8L14.5 11L10.5 13.2V8.8Z" fill="currentColor" stroke="none" />
  </svg>
);

/* Iconic Apple Share Sheet (square.and.arrow.up) */
export const SFShare: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3.5V14.5" />
    <path d="M8.2 7.2L12 3.4L15.8 7.2" />
    <path d="M8.5 10.5H6.5C5.4 10.5 4.5 11.4 4.5 12.5V18.5C4.5 19.6 5.4 20.5 6.5 20.5H17.5C18.6 20.5 19.5 19.6 19.5 18.5V12.5C19.5 11.4 18.6 10.5 17.5 10.5H15.5" />
  </svg>
);

export const SFQuestion: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.6 9.6C9.9 8.4 10.9 7.7 12.1 7.7C13.5 7.7 14.5 8.5 14.5 9.7C14.5 10.8 13.6 11.3 12.7 11.8C12.2 12.1 12 12.5 12 13.2" />
    <circle cx="12" cy="16" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export const SFX: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M6.5 6.5L17.5 17.5" />
    <path d="M17.5 6.5L6.5 17.5" />
  </svg>
);

export const SFCopy: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="8.5" y="7.5" width="11" height="13" rx="2.5" />
    <path d="M15.5 7.5V6C15.5 4.6 14.4 3.5 13 3.5H6.5C5.1 3.5 4 4.6 4 6V14.5C4 15.9 5.1 17 6.5 17H8.5" />
  </svg>
);

export const SFLock: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="10.5" width="14" height="10" rx="3" />
    <path d="M8 10.5V7.5C8 5.3 9.8 3.5 12 3.5C14.2 3.5 16 5.3 16 7.5V10.5" />
  </svg>
);

export const SFUnlock: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="10.5" width="14" height="10" rx="3" />
    <path d="M8 10.5V7.5C8 5.3 9.8 3.5 12 3.5C13.7 3.5 15.1 4.5 15.7 6" />
  </svg>
);

export const SFTrash: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 6.5H19.5" />
    <path d="M9.5 4H14.5" />
    <path d="M6.8 6.5L7.6 18.2C7.7 19.3 8.6 20 9.6 20H14.4C15.4 20 16.3 19.3 16.4 18.2L17.2 6.5" />
    <path d="M10.2 10.2V16.2" />
    <path d="M13.8 10.2V16.2" />
  </svg>
);

export const SFArrowUp: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 19V5" />
    <path d="M7 10L12 5L17 10" />
  </svg>
);

export const SFArrowDown: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5V19" />
    <path d="M7 14L12 19L17 14" />
  </svg>
);

export const SFCheck: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5.5 12.5L9.8 16.8L18.5 7.5" />
  </svg>
);

export const SFCheckCircle: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="12" r="9" fill="currentColor" />
    <path d="M8.5 12.3L10.8 14.6L15.6 9.6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SFCircle: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75">
    <circle cx="12" cy="12" r="8.5" />
  </svg>
);

export const SFPlay: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M7.5 5.4C7.5 4.6 8.4 4.1 9.1 4.5L18.6 10.6C19.2 11 19.2 12 18.6 12.4L9.1 18.5C8.4 18.9 7.5 18.4 7.5 17.6V5.4Z" fill="currentColor" />
  </svg>
);

export const SFPause: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="6.5" y="5" width="3.8" height="14" rx="1.4" fill="currentColor" />
    <rect x="13.7" y="5" width="3.8" height="14" rx="1.4" fill="currentColor" />
  </svg>
);

export const SFMusic: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path
      d="M16.5 4.2L9.5 6.1C8.9 6.3 8.5 6.8 8.5 7.5V15.3A2.7 2.7 0 1 0 10.3 17.8V10.1L16.2 8.5V13.8A2.7 2.7 0 1 0 18 16.3V5.4C18 4.6 17.3 4 16.5 4.2Z"
      fill="currentColor"
    />
  </svg>
);

export const SFDoc: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6.5 3.5H13.5L18 8V18.5C18 19.6 17.1 20.5 16 20.5H6.5C5.4 20.5 4.5 19.6 4.5 18.5V5.5C4.5 4.4 5.4 3.5 6.5 3.5Z" />
    <path d="M13 3.5V8.5H18" />
    <path d="M8 12.5H14.5" />
    <path d="M8 16H12.5" />
  </svg>
);

export const SFDownload: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4.5V15.5" />
    <path d="M8 11.5L12 15.5L16 11.5" />
    <path d="M5 19.5H19" />
  </svg>
);

export const SFUpload: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 15.5V4.5" />
    <path d="M8 8.5L12 4.5L16 8.5" />
    <path d="M5 19.5H19" />
  </svg>
);

export const SFGlobe: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="8.5" />
    <ellipse cx="12" cy="12" rx="3.8" ry="8.5" />
    <path d="M3.8 12H20.2" />
  </svg>
);

export const SFPencil: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15.8 4.8L19.2 8.2L8.4 19L4.2 19.8L5 15.6L15.8 4.8Z" />
  </svg>
);

export const SFExternalLink: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13.5 5H19V10.5" />
    <path d="M19 5L11 13" />
    <path d="M17.5 14V17.5C17.5 18.6 16.6 19.5 15.5 19.5H6.5C5.4 19.5 4.5 18.6 4.5 17.5V8.5C4.5 7.4 5.4 6.5 6.5 6.5H10" />
  </svg>
);

export const SFEye: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.8 12C4.7 8.3 8.1 6.2 12 6.2C15.9 6.2 19.3 8.3 21.2 12C19.3 15.7 15.9 17.8 12 17.8C8.1 17.8 4.7 15.7 2.8 12Z" />
    <circle cx="12" cy="12" r="2.7" />
  </svg>
);

export const SFEyeSlash: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 12C5.2 8.9 8.2 6.8 12 6.8C13.6 6.8 15 7.1 16.3 7.8" />
    <path d="M20.5 12C18.8 15.1 15.8 17.2 12 17.2C10.4 17.2 9 16.9 7.7 16.2" />
    <path d="M4.5 4.5L19.5 19.5" />
  </svg>
);

export const SFMap: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 6.5L9 4.5L15 6.8L20.5 4.8V17.5L15 19.5L9 17.2L3.5 19.2V6.5Z" />
    <path d="M9 4.5V17.2" />
    <path d="M15 6.8V19.5" />
  </svg>
);

export const SFBranch: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6.5" cy="6" r="2.2" />
    <circle cx="6.5" cy="18" r="2.2" />
    <circle cx="17.5" cy="9" r="2.2" />
    <path d="M6.5 8.2V15.8" />
    <path d="M15.3 9C11.5 9 9.5 11.2 6.5 14.5" />
  </svg>
);

export const SFLayout: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3.5" y="4.5" width="7.5" height="15" rx="2.2" />
    <rect x="13" y="4.5" width="7.5" height="6.5" rx="2.2" />
    <rect x="13" y="13" width="7.5" height="6.5" rx="2.2" />
  </svg>
);

export const SFSparkles: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3.5L13.7 8.3L18.5 10L13.7 11.7L12 16.5L10.3 11.7L5.5 10L10.3 8.3L12 3.5Z" />
    <path d="M18.5 15.5L19.3 17.7L21.5 18.5L19.3 19.3L18.5 21.5L17.7 19.3L15.5 18.5L17.7 17.7L18.5 15.5Z" />
  </svg>
);

export const SFPrinter: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 8.5V4.5H17V8.5" />
    <rect x="3.5" y="8.5" width="17" height="8" rx="2.5" />
    <rect x="7" y="13.5" width="10" height="6.5" rx="1.5" fill="currentColor" fillOpacity="0.08" />
  </svg>
);

export const SFCode: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8.5 7.5L4 12L8.5 16.5" />
    <path d="M15.5 7.5L20 12L15.5 16.5" />
    <path d="M13.2 5.5L10.8 18.5" />
  </svg>
);

export const SFScissors: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6.5" cy="7" r="2.3" />
    <circle cx="6.5" cy="17" r="2.3" />
    <path d="M8.5 8.5L19.5 17.5" />
    <path d="M8.5 15.5L19.5 6.5" />
  </svg>
);

export const SFGrip: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M5 8.5H19" />
    <path d="M5 12H19" />
    <path d="M5 15.5H19" />
  </svg>
);

export const SFLayers: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4L20 8.5L12 13L4 8.5L12 4Z" />
    <path d="M4 12.5L12 17L20 12.5" />
    <path d="M4 16.2L12 20.5L20 16.2" />
  </svg>
);

export const SFCamera: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 8.5C4.5 7.4 5.4 6.5 6.5 6.5H8.5L10 4.5H14L15.5 6.5H17.5C18.6 6.5 19.5 7.4 19.5 8.5V17.5C19.5 18.6 18.6 19.5 17.5 19.5H6.5C5.4 19.5 4.5 18.6 4.5 17.5V8.5Z" />
    <circle cx="12" cy="13" r="3.2" />
  </svg>
);

export const SFCompass: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="8.5" />
    <polygon points="15.2,8.8 13.3,13.3 8.8,15.2 10.7,10.7" fill="currentColor" stroke="none" />
  </svg>
);

export const SFBook: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 5.5C4.5 4.7 5.2 4 6 4H10.5C11.3 4 12 4.7 12 5.5V19C12 18.2 11.3 17.5 10.5 17.5H6C5.2 17.5 4.5 18.2 4.5 19V5.5Z" />
    <path d="M19.5 5.5C19.5 4.7 18.8 4 18 4H13.5C12.7 4 12 4.7 12 5.5V19C12 18.2 12.7 17.5 13.5 17.5H18C18.8 17.5 19.5 18.2 19.5 19V5.5Z" />
  </svg>
);

export const SFTextFormat: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 6.5H14" />
    <path d="M9.5 6.5V18.5" />
    <path d="M14.5 11.5H19.5" />
    <path d="M17 11.5V18.5" />
  </svg>
);

export const SFBold: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 5.5H12.8C14.8 5.5 16.3 6.9 16.3 8.8C16.3 10.7 14.8 12 12.8 12H7V5.5Z" />
    <path d="M7 12H13.6C15.8 12 17.5 13.5 17.5 15.6C17.5 17.7 15.8 19 13.6 19H7V12Z" />
  </svg>
);

export const SFItalic: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.5 5.5H17.5" />
    <path d="M6.5 18.5H13.5" />
    <path d="M14 5.5L10 18.5" />
  </svg>
);

export const SFHeading: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5.5 6V18" />
    <path d="M13.5 6V18" />
    <path d="M5.5 12H13.5" />
    <path d="M17 12.5L18.5 11.5V18" />
  </svg>
);

export const SFListBullet: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.85" strokeLinecap="round">
    <circle cx="5.5" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
    <path d="M9.5 7.5H19" />
    <circle cx="5.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
    <path d="M9.5 12H19" />
    <circle cx="5.5" cy="16.5" r="1.2" fill="currentColor" stroke="none" />
    <path d="M9.5 16.5H19" />
  </svg>
);

export const SFQuote: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5.5 11.5H9.5V16H6V11.5C6 8.8 7.4 7.2 9.5 6.5" />
    <path d="M14 11.5H18V16H14.5V11.5C14.5 8.8 15.9 7.2 18 6.5" />
  </svg>
);

export const SFHighlighter: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 4.5L19.5 9.5L10.5 18.5H5.5V13.5L14.5 4.5Z" />
    <path d="M4.5 20H19.5" />
  </svg>
);

export const SFClipboard: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="8.5" y="3.5" width="7" height="3.5" rx="1.2" />
    <path d="M8.5 5.5H6.5C5.4 5.5 4.5 6.4 4.5 7.5V18.5C4.5 19.6 5.4 20.5 6.5 20.5H17.5C18.6 20.5 19.5 19.6 19.5 18.5V7.5C19.5 6.4 18.6 5.5 17.5 5.5H15.5" />
  </svg>
);

export const SFFolderInput: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 7.2C3.5 5.7 4.7 4.5 6.2 4.5H9.3C10 4.5 10.6 4.8 11.1 5.3L12.3 6.5H17.8C19.3 6.5 20.5 7.7 20.5 9.2V16.8C20.5 18.3 19.3 19.5 17.8 19.5H6.2C4.7 19.5 3.5 18.3 3.5 16.8V7.2Z" />
    <path d="M12 10.5V16" />
    <path d="M9.5 13.5L12 16L14.5 13.5" />
  </svg>
);

export const SFFolderLock: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4.5" y="5" width="15" height="14" rx="3" />
    <rect x="9" y="11" width="6" height="4.5" rx="1.2" />
    <path d="M10.3 11V9.7C10.3 8.8 11 8 12 8C13 8 13.7 8.8 13.7 9.7V11" />
  </svg>
);

export const SFMoveArrows: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3.5V20.5" />
    <path d="M3.5 12H20.5" />
    <path d="M9.5 6L12 3.5L14.5 6" />
    <path d="M9.5 18L12 20.5L14.5 18" />
    <path d="M6 9.5L3.5 12L6 14.5" />
    <path d="M18 9.5L20.5 12L18 14.5" />
  </svg>
);

export const SFClick: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.5 9.5L18 12.6L14.3 14.1L12.8 17.8L9.5 9.5Z" fill="currentColor" stroke="none" />
    <path d="M9 4V6.2" />
    <path d="M4 9H6.2" />
    <path d="M5.5 5.5L7.1 7.1" />
    <path d="M12.5 5.5L11 7.1" />
  </svg>
);

export const SFReturn: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18.5 6.5V12C18.5 13.6 17.2 15 15.5 15H6" />
    <path d="M9.5 11.5L6 15L9.5 18.5" />
  </svg>
);

export const SFFileJson: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6.5 3.5H13.5L18 8V18.5C18 19.6 17.1 20.5 16 20.5H6.5C5.4 20.5 4.5 19.6 4.5 18.5V5.5C4.5 4.4 5.4 3.5 6.5 3.5Z" />
    <path d="M9.5 12C8.7 12 8.5 12.5 8.5 13.2V14C8.5 14.5 8 14.8 7.5 14.8C8 14.8 8.5 15.1 8.5 15.6V16.4C8.5 17.1 8.7 17.6 9.5 17.6" />
    <path d="M13 12C13.8 12 14 12.5 14 13.2V14C14 14.5 14.5 14.8 15 14.8C14.5 14.8 14 15.1 14 15.6V16.4C14 17.1 13.8 17.6 13 17.6" />
  </svg>
);

export const SFChevronUp: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 15L12 9L18 15" />
  </svg>
);

export const SFChevronDown: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9L12 15L18 9" />
  </svg>
);

export const SFSliders: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
    <path d="M4 7H20" />
    <circle cx="9" cy="7" r="2.1" fill="currentColor" stroke="none" />
    <path d="M4 12H20" />
    <circle cx="15" cy="12" r="2.1" fill="currentColor" stroke="none" />
    <path d="M4 17H20" />
    <circle cx="10" cy="17" r="2.1" fill="currentColor" stroke="none" />
  </svg>
);

export const SFBringToFront: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="4" width="10" height="10" rx="2.2" fill="currentColor" fillOpacity="0.2" />
    <path d="M14 10H17.8C19 10 20 11 20 12.2V17.8C20 19 19 20 17.8 20H12.2C11 20 10 19 10 17.8V14" />
  </svg>
);

export const SFSendToBack: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="10" y="10" width="10" height="10" rx="2.2" />
    <path d="M10 14H6.2C5 14 4 13 4 11.8V6.2C4 5 5 4 6.2 4H11.8C13 4 14 5 14 6.2V10" />
  </svg>
);

export const SFAlignLeft: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M4.5 4V20" />
    <rect x="7.5" y="6.5" width="11" height="4" rx="1.2" fill="currentColor" stroke="none" />
    <rect x="7.5" y="13.5" width="7" height="4" rx="1.2" fill="currentColor" fillOpacity="0.65" stroke="none" />
  </svg>
);

export const SFAlignCenterH: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M12 4V20" />
    <rect x="5.5" y="6.5" width="13" height="4" rx="1.2" fill="currentColor" stroke="none" />
    <rect x="8" y="13.5" width="8" height="4" rx="1.2" fill="currentColor" fillOpacity="0.65" stroke="none" />
  </svg>
);

export const SFAlignRight: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M19.5 4V20" />
    <rect x="5.5" y="6.5" width="11" height="4" rx="1.2" fill="currentColor" stroke="none" />
    <rect x="9.5" y="13.5" width="7" height="4" rx="1.2" fill="currentColor" fillOpacity="0.65" stroke="none" />
  </svg>
);

export const SFAlignTop: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M4 4.5H20" />
    <rect x="6.5" y="7.5" width="4" height="11" rx="1.2" fill="currentColor" stroke="none" />
    <rect x="13.5" y="7.5" width="4" height="7" rx="1.2" fill="currentColor" fillOpacity="0.65" stroke="none" />
  </svg>
);

export const SFAlignCenterV: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M4 12H20" />
    <rect x="6.5" y="5.5" width="4" height="13" rx="1.2" fill="currentColor" stroke="none" />
    <rect x="13.5" y="8" width="4" height="8" rx="1.2" fill="currentColor" fillOpacity="0.65" stroke="none" />
  </svg>
);

export const SFAlignBottom: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M4 19.5H20" />
    <rect x="6.5" y="5.5" width="4" height="11" rx="1.2" fill="currentColor" stroke="none" />
    <rect x="13.5" y="9.5" width="4" height="7" rx="1.2" fill="currentColor" fillOpacity="0.65" stroke="none" />
  </svg>
);

export const SFVector: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="5.5" cy="18.5" r="2" />
    <circle cx="18.5" cy="5.5" r="2" />
    <path d="M7.2 16.8C10.5 13.5 9 8 16.5 6" />
    <rect x="10.5" y="10.5" width="3" height="3" rx="0.8" fill="currentColor" stroke="none" />
  </svg>
);

export const SFTag: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 11.4V5.8C3.5 4.5 4.5 3.5 5.8 3.5H11.4C12.1 3.5 12.8 3.8 13.3 4.3L19.7 10.7C20.6 11.6 20.6 13.1 19.7 14L14 19.7C13.1 20.6 11.6 20.6 10.7 19.7L4.3 13.3C3.8 12.8 3.5 12.1 3.5 11.4Z" />
    <circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none" />
  </svg>
);

export const SFSpellcheck: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 14L7.8 5.5L11.1 14" />
    <path d="M5.6 11.4H10" />
    <path d="M13.5 10.5C13.8 9.6 14.7 9.1 15.8 9.1C17.2 9.1 18.2 9.9 18.2 11.2V14" />
    <path d="M18.2 11.8H15.4C14.1 11.8 13.3 12.4 13.3 13.3C13.3 14.1 14.1 14.6 15.2 14.6C16.5 14.6 17.6 14 18.2 13.2" />
    <path d="M4.5 18.5L7 20.5L11.5 16.5" />
    <path d="M14 18.5H19.5" strokeDasharray="1.5 2.2" />
  </svg>
);

export const SFRotateCW: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 5V10H15" />
    <path d="M19.5 10A7.8 7.8 0 1 0 18.4 16.5" />
  </svg>
);

export const SFRotateCCW: React.FC<SFIconProps> = ({ className }) => (
  <svg {...base(className)} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 5V10H9" />
    <path d="M4.5 10A7.8 7.8 0 1 1 5.6 16.5" />
  </svg>
);

