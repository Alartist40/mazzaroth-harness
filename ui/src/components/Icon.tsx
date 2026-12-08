import React from 'react';

export const ICON_PATHS = {
  book: 'M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4V5z M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6V5z',
  library: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
  reader: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
  compass: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36z',
  globe: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z M2 12h20 M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
  spark: 'M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z',
  bulb: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.2 1.3 1.4 2.1h4.2c.2-.8.7-1.6 1.4-2.1A6 6 0 0 0 12 3z',
  note: 'M5 4h14v16H5z M8 9h8 M8 13h8 M8 17h5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M21 21l-4.35-4.35',
  bolt: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
  leaf: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12',
  star: 'M12 2l3 6.5 6.5.8-5 4.7 1.5 7-6-3.5-6 3.5 1.5-7-5-4.7 6.5-.8L12 2z',
  heart: 'M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z',
  cap: 'M22 10v6 M2 10l10-5 10 5-10 5z M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5',
  chart: 'M3 3v18h18 M7 16v-4 M12 16V8 M17 16v-6',
  layers: 'M12 2L2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5',
  send: 'M22 2L11 13 M22 2l-7 20-4-9-9-4 20-7z',
  back: 'M19 12H5 M12 19l-7-7 7-7',
  close: 'M18 6L6 18 M6 6l12 12',
  shield: 'M12 2l7 4v6c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4z',
} as const;

export type IconName = keyof typeof ICON_PATHS;

export const Icon: React.FC<{
  name: IconName;
  className?: string;
  strokeWidth?: number;
}> = ({ name, className = 'w-4 h-4', strokeWidth = 1.9 }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={ICON_PATHS[name]} />
  </svg>
);
