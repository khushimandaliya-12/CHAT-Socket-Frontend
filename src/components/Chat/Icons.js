// Composer na icons (SVG). currentColor etle CSS no "color" j icon no rang bane.
const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const EmojiIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2" />
    <line x1="9" y1="9.5" x2="9.01" y2="9.5" />
    <line x1="15" y1="9.5" x2="15.01" y2="9.5" />
  </svg>
);

export const AttachIcon = () => (
  <svg {...base}>
    <path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9" />
  </svg>
);

export const ImageIcon = () => (
  <svg {...base}>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <circle cx="9" cy="9" r="1.8" />
    <path d="M21 15l-5-5L5 21" />
  </svg>
);

export const MicIcon = () => (
  <svg {...base}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0" />
    <line x1="12" y1="18" x2="12" y2="21" />
  </svg>
);

export const SendIcon = () => (
  <svg {...base}>
    <path d="M4 12L20 4l-6 16-2.5-6.5L4 12z" />
    <path d="M11.5 13.5L20 4" />
  </svg>
);

export const TrashIcon = () => (
  <svg {...base}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </svg>
);

export const ReplyIcon = () => (
  <svg {...base}>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H13" />
  </svg>
);

export const MoreIcon = () => (
  <svg {...base}>
    <circle cx="5" cy="12" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    <circle cx="19" cy="12" r="1.2" fill="currentColor" />
  </svg>
);

export const CopyIcon = () => (
  <svg {...base}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </svg>
);

export const EditIcon = () => (
  <svg {...base}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
  </svg>
);

export const ForwardIcon = () => (
  <svg {...base}>
    <path d="M15 14l5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H11" />
  </svg>
);

export const PinIcon = () => (
  <svg {...base}>
    <path d="M9 4h6l-1 6 4 3v2H6v-2l4-3-1-6z" />
    <line x1="12" y1="15" x2="12" y2="21" />
  </svg>
);

export const StarIcon = ({ filled }) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z" />
  </svg>
);

export const InfoIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    <line x1="12" y1="11" x2="12" y2="16" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);

export const SearchIcon = () => (
  <svg {...base}>
    <circle cx="11" cy="11" r="7" />
    <line x1="21" y1="21" x2="16.5" y2="16.5" />
  </svg>
);

// Mobile ma chat mathi pachha chat list par javanu tir
export const BackIcon = () => (
  <svg {...base} width={22} height={22}>
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

// ---------- Call ----------
export const PhoneIcon = () => (
  <svg {...base}>
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
  </svg>
);

export const VideoIcon = () => (
  <svg {...base}>
    <rect x="2" y="6" width="14" height="12" rx="2" />
    <path d="M16 10l6-3v10l-6-3z" />
  </svg>
);

export const MicOffIcon = () => (
  <svg {...base}>
    <line x1="2" y1="2" x2="22" y2="22" />
    <path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.9-.6" />
    <path d="M17 16.9A7 7 0 0 1 5 12v-2M19 10v2a7 7 0 0 1-.1 1.2" />
    <line x1="12" y1="19" x2="12" y2="22" />
  </svg>
);

export const VideoOffIcon = () => (
  <svg {...base}>
    <line x1="2" y1="2" x2="22" y2="22" />
    <path d="M10.7 6H14a2 2 0 0 1 2 2v3.3l1 1L22 7v10M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2" />
  </svg>
);

export const HangUpIcon = () => (
  <svg {...base} width={24} height={24}>
    <path d="M10.7 13.3a16 16 0 0 0 3.4 2.6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-3.3-2.6M5.2 13.4A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9" />
    <line x1="22" y1="2" x2="2" y2="22" />
  </svg>
);

// Aagal / pachhal no camera
export const FlipCameraIcon = () => (
  <svg {...base}>
    <path d="M20 11a8 8 0 0 0-14.3-4L3 9.5M3 4v5.5h5.5M4 13a8 8 0 0 0 14.3 4l2.7-2.5M21 20v-5.5h-5.5" />
    <circle cx="12" cy="12" r="2.5" />
  </svg>
);

// Call ma thi message lakho
export const ChatIcon = () => (
  <svg {...base}>
    <path d="M21 12a8 8 0 0 1-8 8H4l2-3.2A8 8 0 1 1 21 12z" />
    <path d="M9 10.5h8M9 14h5" />
  </svg>
);

// Call ni screen nani / moti
export const ShrinkIcon = () => (
  <svg {...base}>
    <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7" />
  </svg>
);

export const ExpandIcon = () => (
  <svg {...base}>
    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
  </svg>
);

export const SelectIcon = () => (
  <svg {...base}>
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M8 12l3 3 5-6" />
  </svg>
);

// ---------- Message box nu ＋ menu ----------
export const PlusIcon = () => (
  <svg {...base}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const SparkleIcon = () => (
  <svg {...base}>
    <path d="M11 4l1.9 5.1L18 11l-5.1 1.9L11 18l-1.9-5.1L4 11l5.1-1.9L11 4z" />
    <path d="M19 3v4M17 5h4M19 17v4M17 19h4" />
  </svg>
);

export const BellOffIcon = () => (
  <svg {...base}>
    <path d="M8.7 4.1A6 6 0 0 1 18 9c0 2.9.6 4.9 1.3 6.2M17 17H4s2-2 2-8c0-.6.1-1.2.3-1.8" />
    <path d="M10.3 21a2 2 0 0 0 3.4 0" />
    <line x1="3" y1="3" x2="21" y2="21" />
  </svg>
);

export const BrushIcon = () => (
  <svg {...base}>
    <path d="M20 4L10 14" />
    <path d="M9 13c-2.5 0-4 1.6-4 3.6 0 1.4-.8 2.4-2 2.9 1.2.9 2.8 1.2 4.3 1 2.3-.3 4-1.9 4-4.2 0-1.8-1-3.3-2.3-3.3z" />
  </svg>
);

export const WatchIcon = () => (
  <svg {...base}>
    <rect x="2" y="5" width="20" height="14" rx="3" />
    <path d="M10 9l5 3-5 3z" />
  </svg>
);

export const GameIcon = () => (
  <svg {...base}>
    <rect x="2" y="6" width="20" height="12" rx="6" />
    <path d="M8 10v4M6 12h4M15 13h.01M18 11h.01" />
  </svg>
);

export const PollIcon = () => (
  <svg {...base}>
    <line x1="6" y1="20" x2="6" y2="13" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="18" y1="20" x2="18" y2="9" />
  </svg>
);

export const CalendarIcon = () => (
  <svg {...base}>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </svg>
);

export const ClockIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
