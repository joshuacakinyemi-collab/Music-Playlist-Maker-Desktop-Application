// Glyphs for the classic media player design, drawn to sit on its glossy
// buttons. All take `currentColor`, so the CSS decides how they're lit.

const Svg = ({ size = 16, children, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" {...rest}>
    {children}
  </svg>
);

export const PlayIcon = (p) => (
  <Svg {...p}><path d="M4.5 2.5v11l9-5.5z" /></Svg>
);

export const PauseIcon = (p) => (
  <Svg {...p}><rect x="3.5" y="2.5" width="3.2" height="11" rx="0.6" /><rect x="9.3" y="2.5" width="3.2" height="11" rx="0.6" /></Svg>
);

export const StopIcon = (p) => (
  <Svg {...p}><rect x="3.5" y="3.5" width="9" height="9" rx="1" /></Svg>
);

export const PrevIcon = (p) => (
  <Svg {...p}><rect x="2" y="3" width="2" height="10" rx="0.4" /><path d="M9 3v10L4.5 8z" /><path d="M14 3v10L9.5 8z" /></Svg>
);

export const NextIcon = (p) => (
  <Svg {...p}><path d="M2 3v10l4.5-5z" /><path d="M7 3v10l4.5-5z" /><rect x="12" y="3" width="2" height="10" rx="0.4" /></Svg>
);

export const ShuffleIcon = (p) => (
  <Svg {...p} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1.5 4.5h2.5l7 7h3" />
    <path d="M1.5 11.5h2.5l7-7h3" />
    <path d="M12.5 2.5l2 2-2 2M12.5 9.5l2 2-2 2" />
  </Svg>
);

export const RepeatIcon = (p) => (
  <Svg {...p} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <path d="M12.6 5.2A5.2 5.2 0 1 0 13.2 9" />
    <path d="M13.4 1.8v3.6H9.8" strokeLinejoin="round" />
  </Svg>
);

export const VolumeIcon = ({ muted, level = 100, ...p }) => (
  <Svg {...p}>
    <path d="M1.5 5.5h3l4-3.5v12l-4-3.5h-3z" />
    {muted ? (
      <path d="M10.5 5.5l4 5M14.5 5.5l-4 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    ) : (
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        {level > 0 && <path d="M10.5 5.8a3 3 0 0 1 0 4.4" />}
        {level > 50 && <path d="M12.3 3.8a5.8 5.8 0 0 1 0 8.4" />}
      </g>
    )}
  </Svg>
);

// "Switch to Library": four tiles with an arrow, top right of the stage.
export const LibraryIcon = (p) => (
  <Svg {...p}>
    <rect x="1" y="2" width="4" height="4" /><rect x="6.5" y="2" width="4" height="4" />
    <rect x="1" y="8" width="4" height="4" /><rect x="6.5" y="8" width="4" height="4" />
    <path d="M15 11.5H11.5M13 10l-1.5 1.5L13 13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const QueueIcon = (p) => (
  <Svg {...p}>
    <rect x="1.5" y="3" width="9" height="1.6" rx="0.5" /><rect x="1.5" y="7.2" width="9" height="1.6" rx="0.5" />
    <rect x="1.5" y="11.4" width="6" height="1.6" rx="0.5" /><path d="M10 10v5l4-2.5z" />
  </Svg>
);

export const BackIcon = (p) => (
  <Svg {...p} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 8H3M7 3.5L2.5 8 7 12.5" />
  </Svg>
);

export const NoteIcon = (p) => (
  <svg viewBox="0 0 64 100" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M24 4c0-2 2-3.4 4-2.6 10 4 20 10 26 20 5 8.5 6 18 3.5 27-1 3.6-4.6 3-4.2-.6 1-10-3-19-12.5-23.5-2.6-1.2-5.8.6-5.8 3.6V78c0 12-11 20-22 18C3 94.8-1.6 87 1 79.6 3.8 71.5 13 66.8 21 69c1.2.3 3 .8 3 .8z" />
  </svg>
);

export const PlaylistIcon = (p) => (
  <Svg {...p}>
    <rect x="1.5" y="2.5" width="8" height="1.6" rx="0.5" /><rect x="1.5" y="6.2" width="8" height="1.6" rx="0.5" />
    <rect x="1.5" y="9.9" width="5" height="1.6" rx="0.5" />
    <path d="M12 3v7.2a2 2 0 1 1-1.4-1.9V3z" />
  </Svg>
);

export const NowPlayingIcon = (p) => (
  <Svg {...p}>
    <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    <path d="M6.5 5v6l4.5-3z" />
  </Svg>
);

export const PlusIcon = (p) => (
  <Svg {...p} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M8 2.5v11M2.5 8h11" />
  </Svg>
);

export const ImportIcon = (p) => (
  <Svg {...p} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2v8M4.8 7l3.2 3.2L11.2 7M2.5 11.5v2h11v-2" />
  </Svg>
);

export const SettingsIcon = (p) => (
  <Svg {...p}>
    <path d="M6.9 1h2.2l.4 1.9 1.3.6 1.7-1 1.6 1.6-1 1.7.6 1.3 1.9.4v2.2l-1.9.4-.6 1.3 1 1.7-1.6 1.6-1.7-1-1.3.6-.4 1.9H6.9l-.4-1.9-1.3-.6-1.7 1-1.6-1.6 1-1.7-.6-1.3L1 9.1V6.9l1.9-.4.6-1.3-1-1.7 1.6-1.6 1.7 1 1.3-.6zM8 5.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z" fillRule="evenodd" />
  </Svg>
);

// Two arrows passing each other: send and receive.
export const ShareIcon = (p) => (
  <Svg {...p} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 5h10.5M10 2.5L12.5 5 10 7.5" />
    <path d="M14 11H3.5M6 8.5L3.5 11 6 13.5" />
  </Svg>
);
