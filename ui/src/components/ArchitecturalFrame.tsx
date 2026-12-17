import React, { useState } from 'react';
import type { ModuleId } from '../types';

export interface PillarPastel {
  hex: string;
  iconBgLight: string;
  iconBgDark: string;
  hoverTintLight: string;
  hoverTintDark: string;
  borderHoverLight: string;
  borderHoverDark: string;
  versionLight: string;
  versionDark: string;
}

/** Deterministic 7-hue card sequence: orange -> cyan -> pink -> red -> purple -> green -> yellow */
export const CARD_COLOR_SEQUENCE: PillarPastel[] = [
  // 1. Orange
  {
    hex: '#FB923C',
    iconBgLight: 'rgba(251, 146, 60, 0.34)',
    iconBgDark: 'rgba(251, 146, 60, 0.22)',
    hoverTintLight: 'rgba(251, 146, 60, 0.24)',
    hoverTintDark: 'rgba(251, 146, 60, 0.14)',
    borderHoverLight: 'rgba(194, 65, 12, 0.85)',
    borderHoverDark: 'rgba(253, 186, 116, 0.78)',
    versionLight: '#C2410C',
    versionDark: '#FDBA74',
  },
  // 2. Cyan
  {
    hex: '#22D3EE',
    iconBgLight: 'rgba(34, 211, 238, 0.32)',
    iconBgDark: 'rgba(34, 211, 238, 0.20)',
    hoverTintLight: 'rgba(34, 211, 238, 0.22)',
    hoverTintDark: 'rgba(34, 211, 238, 0.13)',
    borderHoverLight: 'rgba(14, 116, 144, 0.85)',
    borderHoverDark: 'rgba(103, 232, 249, 0.78)',
    versionLight: '#0E7490',
    versionDark: '#67E8F9',
  },
  // 3. Pink
  {
    hex: '#F472B6',
    iconBgLight: 'rgba(244, 114, 182, 0.34)',
    iconBgDark: 'rgba(244, 114, 182, 0.22)',
    hoverTintLight: 'rgba(244, 114, 182, 0.24)',
    hoverTintDark: 'rgba(244, 114, 182, 0.14)',
    borderHoverLight: 'rgba(190, 24, 93, 0.85)',
    borderHoverDark: 'rgba(249, 168, 212, 0.78)',
    versionLight: '#BE185D',
    versionDark: '#F9A8D4',
  },
  // 4. Red
  {
    hex: '#F87171',
    iconBgLight: 'rgba(248, 113, 113, 0.34)',
    iconBgDark: 'rgba(248, 113, 113, 0.22)',
    hoverTintLight: 'rgba(248, 113, 113, 0.24)',
    hoverTintDark: 'rgba(248, 113, 113, 0.14)',
    borderHoverLight: 'rgba(185, 28, 28, 0.85)',
    borderHoverDark: 'rgba(252, 165, 165, 0.78)',
    versionLight: '#B91C1C',
    versionDark: '#FCA5A5',
  },
  // 5. Purple
  {
    hex: '#C084FC',
    iconBgLight: 'rgba(192, 132, 252, 0.34)',
    iconBgDark: 'rgba(192, 132, 252, 0.22)',
    hoverTintLight: 'rgba(192, 132, 252, 0.24)',
    hoverTintDark: 'rgba(192, 132, 252, 0.14)',
    borderHoverLight: 'rgba(126, 34, 206, 0.85)',
    borderHoverDark: 'rgba(216, 180, 254, 0.78)',
    versionLight: '#7E22CE',
    versionDark: '#D8B4FE',
  },
  // 6. Green
  {
    hex: '#4ADE80',
    iconBgLight: 'rgba(74, 222, 128, 0.32)',
    iconBgDark: 'rgba(74, 222, 128, 0.20)',
    hoverTintLight: 'rgba(74, 222, 128, 0.22)',
    hoverTintDark: 'rgba(74, 222, 128, 0.13)',
    borderHoverLight: 'rgba(21, 128, 61, 0.85)',
    borderHoverDark: 'rgba(134, 239, 172, 0.78)',
    versionLight: '#15803D',
    versionDark: '#86EFAC',
  },
  // 7. Yellow
  {
    hex: '#FACC15',
    iconBgLight: 'rgba(250, 204, 21, 0.34)',
    iconBgDark: 'rgba(250, 204, 21, 0.22)',
    hoverTintLight: 'rgba(250, 204, 21, 0.24)',
    hoverTintDark: 'rgba(250, 204, 21, 0.14)',
    borderHoverLight: 'rgba(161, 98, 7, 0.85)',
    borderHoverDark: 'rgba(253, 224, 71, 0.78)',
    versionLight: '#A16207',
    versionDark: '#FDE047',
  },
];

export const getCardSequencePastel = (index: number): PillarPastel =>
  CARD_COLOR_SEQUENCE[((index % CARD_COLOR_SEQUENCE.length) + CARD_COLOR_SEQUENCE.length) % CARD_COLOR_SEQUENCE.length];

export const PILLAR_PASTELS: Record<ModuleId, PillarPastel> = {
  nebula: {
    hex: '#E6C25A',
    iconBgLight: 'rgba(243, 211, 114, 0.42)',
    iconBgDark: 'rgba(235, 195, 86, 0.24)',
    hoverTintLight: 'rgba(245, 217, 130, 0.28)',
    hoverTintDark: 'rgba(235, 195, 86, 0.14)',
    borderHoverLight: 'rgba(184, 134, 34, 0.85)',
    borderHoverDark: 'rgba(240, 204, 102, 0.78)',
    versionLight: '#9A6F14',
    versionDark: '#F0CC66',
  },
  astrolabe: {
    hex: '#6BB8E8',
    iconBgLight: 'rgba(128, 198, 242, 0.42)',
    iconBgDark: 'rgba(107, 184, 232, 0.24)',
    hoverTintLight: 'rgba(138, 204, 245, 0.26)',
    hoverTintDark: 'rgba(107, 184, 232, 0.14)',
    borderHoverLight: 'rgba(42, 118, 168, 0.85)',
    borderHoverDark: 'rgba(128, 198, 242, 0.78)',
    versionLight: '#286E9E',
    versionDark: '#80C6F2',
  },
  vesper: {
    hex: '#E69F52',
    iconBgLight: 'rgba(242, 178, 108, 0.44)',
    iconBgDark: 'rgba(230, 159, 82, 0.24)',
    hoverTintLight: 'rgba(245, 185, 118, 0.28)',
    hoverTintDark: 'rgba(230, 159, 82, 0.14)',
    borderHoverLight: 'rgba(176, 104, 28, 0.85)',
    borderHoverDark: 'rgba(242, 178, 108, 0.78)',
    versionLight: '#9E5B14',
    versionDark: '#F2B26C',
  },
  spectra: {
    hex: '#E8856B',
    iconBgLight: 'rgba(242, 152, 128, 0.42)',
    iconBgDark: 'rgba(232, 133, 107, 0.24)',
    hoverTintLight: 'rgba(245, 160, 138, 0.27)',
    hoverTintDark: 'rgba(232, 133, 107, 0.14)',
    borderHoverLight: 'rgba(178, 76, 52, 0.85)',
    borderHoverDark: 'rgba(242, 152, 128, 0.78)',
    versionLight: '#9E3F28',
    versionDark: '#F29880',
  },
  solstice: {
    hex: '#B093E8',
    iconBgLight: 'rgba(196, 172, 245, 0.42)',
    iconBgDark: 'rgba(176, 147, 232, 0.24)',
    hoverTintLight: 'rgba(202, 180, 248, 0.26)',
    hoverTintDark: 'rgba(176, 147, 232, 0.14)',
    borderHoverLight: 'rgba(116, 78, 186, 0.85)',
    borderHoverDark: 'rgba(196, 172, 245, 0.78)',
    versionLight: '#653FA8',
    versionDark: '#C4ACF5',
  },
  nova: {
    hex: '#FB7185',
    iconBgLight: 'rgba(251, 113, 133, 0.34)',
    iconBgDark: 'rgba(251, 113, 133, 0.22)',
    hoverTintLight: 'rgba(251, 113, 133, 0.24)',
    hoverTintDark: 'rgba(251, 113, 133, 0.14)',
    borderHoverLight: 'rgba(190, 18, 60, 0.85)',
    borderHoverDark: 'rgba(253, 164, 175, 0.78)',
    versionLight: '#BE123C',
    versionDark: '#FDA4AF',
  },
  lyra: {
    hex: '#38BDF8',
    iconBgLight: 'rgba(56, 189, 248, 0.34)',
    iconBgDark: 'rgba(56, 189, 248, 0.22)',
    hoverTintLight: 'rgba(56, 189, 248, 0.24)',
    hoverTintDark: 'rgba(56, 189, 248, 0.14)',
    borderHoverLight: 'rgba(3, 105, 161, 0.85)',
    borderHoverDark: 'rgba(125, 211, 252, 0.78)',
    versionLight: '#0369A1',
    versionDark: '#7DD3FC',
  },
  field: {
    hex: '#34D399',
    iconBgLight: 'rgba(52, 211, 153, 0.34)',
    iconBgDark: 'rgba(52, 211, 153, 0.22)',
    hoverTintLight: 'rgba(52, 211, 153, 0.24)',
    hoverTintDark: 'rgba(52, 211, 153, 0.14)',
    borderHoverLight: 'rgba(4, 120, 87, 0.85)',
    borderHoverDark: 'rgba(110, 231, 183, 0.78)',
    versionLight: '#047857',
    versionDark: '#6EE7B7',
  },
  orion: {
    hex: '#FB923C',
    iconBgLight: 'rgba(251, 146, 60, 0.34)',
    iconBgDark: 'rgba(251, 146, 60, 0.22)',
    hoverTintLight: 'rgba(251, 146, 60, 0.24)',
    hoverTintDark: 'rgba(251, 146, 60, 0.14)',
    borderHoverLight: 'rgba(194, 65, 12, 0.85)',
    borderHoverDark: 'rgba(253, 186, 116, 0.78)',
    versionLight: '#C2410C',
    versionDark: '#FDBA74',
  },
  pyxis: {
    hex: '#A78BFA',
    iconBgLight: 'rgba(167, 139, 250, 0.34)',
    iconBgDark: 'rgba(167, 139, 250, 0.22)',
    hoverTintLight: 'rgba(167, 139, 250, 0.24)',
    hoverTintDark: 'rgba(167, 139, 250, 0.14)',
    borderHoverLight: 'rgba(109, 40, 217, 0.85)',
    borderHoverDark: 'rgba(196, 181, 253, 0.78)',
    versionLight: '#6D28D9',
    versionDark: '#C4B5FD',
  },
  library: {
    hex: '#60A5FA',
    iconBgLight: 'rgba(96, 165, 250, 0.34)',
    iconBgDark: 'rgba(96, 165, 250, 0.22)',
    hoverTintLight: 'rgba(96, 165, 250, 0.24)',
    hoverTintDark: 'rgba(96, 165, 250, 0.14)',
    borderHoverLight: 'rgba(29, 78, 216, 0.85)',
    borderHoverDark: 'rgba(147, 197, 253, 0.78)',
    versionLight: '#1D4ED8',
    versionDark: '#93C5FD',
  },
  jym: {
    hex: '#2DD4BF',
    iconBgLight: 'rgba(45, 212, 191, 0.34)',
    iconBgDark: 'rgba(45, 212, 191, 0.22)',
    hoverTintLight: 'rgba(45, 212, 191, 0.24)',
    hoverTintDark: 'rgba(45, 212, 191, 0.14)',
    borderHoverLight: 'rgba(15, 118, 110, 0.85)',
    borderHoverDark: 'rgba(94, 234, 212, 0.78)',
    versionLight: '#0F766E',
    versionDark: '#5EEAD4',
  },
  botany: {
    hex: '#4ADE80',
    iconBgLight: 'rgba(74, 222, 128, 0.34)',
    iconBgDark: 'rgba(74, 222, 128, 0.22)',
    hoverTintLight: 'rgba(74, 222, 128, 0.24)',
    hoverTintDark: 'rgba(74, 222, 128, 0.14)',
    borderHoverLight: 'rgba(21, 128, 61, 0.85)',
    borderHoverDark: 'rgba(134, 239, 172, 0.78)',
    versionLight: '#15803D',
    versionDark: '#86EFAC',
  },
  almanac: {
    hex: '#818CF8',
    iconBgLight: 'rgba(129, 140, 248, 0.34)',
    iconBgDark: 'rgba(129, 140, 248, 0.22)',
    hoverTintLight: 'rgba(129, 140, 248, 0.24)',
    hoverTintDark: 'rgba(129, 140, 248, 0.14)',
    borderHoverLight: 'rgba(67, 56, 202, 0.85)',
    borderHoverDark: 'rgba(165, 180, 252, 0.78)',
    versionLight: '#4338CA',
    versionDark: '#A5B4FC',
  },
  helios: {
    hex: '#F59E0B',
    iconBgLight: 'rgba(245, 158, 11, 0.34)',
    iconBgDark: 'rgba(245, 158, 11, 0.22)',
    hoverTintLight: 'rgba(245, 158, 11, 0.24)',
    hoverTintDark: 'rgba(245, 158, 11, 0.14)',
    borderHoverLight: 'rgba(180, 83, 9, 0.85)',
    borderHoverDark: 'rgba(252, 211, 77, 0.78)',
    versionLight: '#B45309',
    versionDark: '#FCD34D',
  },
  cadence: {
    hex: '#EC4899',
    iconBgLight: 'rgba(236, 72, 153, 0.30)',
    iconBgDark: 'rgba(236, 72, 153, 0.22)',
    hoverTintLight: 'rgba(236, 72, 153, 0.22)',
    hoverTintDark: 'rgba(236, 72, 153, 0.14)',
    borderHoverLight: 'rgba(190, 24, 93, 0.85)',
    borderHoverDark: 'rgba(249, 168, 212, 0.78)',
    versionLight: '#BE185D',
    versionDark: '#F9A8D4',
  },
  ledger: {
    hex: '#14B8A6',
    iconBgLight: 'rgba(20, 184, 166, 0.30)',
    iconBgDark: 'rgba(20, 184, 166, 0.22)',
    hoverTintLight: 'rgba(20, 184, 166, 0.22)',
    hoverTintDark: 'rgba(20, 184, 166, 0.14)',
    borderHoverLight: 'rgba(15, 118, 110, 0.85)',
    borderHoverDark: 'rgba(94, 234, 212, 0.78)',
    versionLight: '#0F766E',
    versionDark: '#5EEAD4',
  },
  loom: {
    hex: '#A855F7',
    iconBgLight: 'rgba(168, 85, 247, 0.30)',
    iconBgDark: 'rgba(168, 85, 247, 0.22)',
    hoverTintLight: 'rgba(168, 85, 247, 0.22)',
    hoverTintDark: 'rgba(168, 85, 247, 0.14)',
    borderHoverLight: 'rgba(126, 34, 206, 0.85)',
    borderHoverDark: 'rgba(216, 180, 254, 0.78)',
    versionLight: '#7E22CE',
    versionDark: '#D8B4FE',
  },
};

export const ArchitecturalCrosshairs: React.FC<{ isDark: boolean; arm?: number; colorOverride?: string }> = ({
  isDark,
  arm = 5,
  colorOverride,
}) => {
  const color = colorOverride || (isDark ? 'rgba(235, 228, 214, 0.45)' : 'rgba(43, 36, 28, 0.55)');
  const span = arm * 2 + 1;
  const corners = [
    { top: `${-arm - 0.5}px`, left: `${-arm - 0.5}px` },
    { top: `${-arm - 0.5}px`, right: `${-arm - 0.5}px` },
    { bottom: `${-arm - 0.5}px`, left: `${-arm - 0.5}px` },
    { bottom: `${-arm - 0.5}px`, right: `${-arm - 0.5}px` },
  ];
  return (
    <>
      {corners.map((pos, idx) => (
        <span
          key={idx}
          className="pointer-events-none absolute z-10 transition-colors duration-200"
          style={{ ...pos, width: `${span}px`, height: `${span}px` }}
        >
          <span className="absolute left-1/2 top-0 -translate-x-1/2 w-[1px] h-full" style={{ backgroundColor: color }} />
          <span className="absolute top-1/2 left-0 -translate-y-1/2 h-[1px] w-full" style={{ backgroundColor: color }} />
        </span>
      ))}
    </>
  );
};

export const SketchedCard: React.FC<{
  isDark: boolean;
  pastel?: PillarPastel;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}> = ({ isDark, pastel, className = '', onClick, children }) => {
  const [hovered, setHovered] = useState(false);
  const bg = hovered && pastel
    ? isDark ? pastel.hoverTintDark : pastel.hoverTintLight
    : isDark ? 'var(--mz-card, rgba(20, 18, 26, 0.46))' : 'rgba(243, 230, 203, 0.40)';
  const border = hovered && pastel
    ? isDark ? pastel.borderHoverDark : pastel.borderHoverLight
    : isDark ? 'var(--mz-border, rgba(235, 228, 214, 0.28))' : 'rgba(43, 36, 28, 0.50)';

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`relative border backdrop-blur-[2px] transition-all duration-200 ${className}`}
      style={{ backgroundColor: bg, borderColor: border }}
    >
      <ArchitecturalCrosshairs
        isDark={isDark}
        arm={5}
        colorOverride={hovered && pastel ? (isDark ? pastel.borderHoverDark : pastel.borderHoverLight) : undefined}
      />
      {children}
    </div>
  );
};

const LOGO_FILE_MAP: Partial<Record<ModuleId, string>> = {
  nebula: 'Nebula_logo.jpg',
  astrolabe: 'Terra_logo.jpg',
  vesper: 'Sanctuary_logo.jpg',
  spectra: 'Spectre_logo.jpg',
  nova: 'Studio_logo.jpg',
  field: 'Pharos_logo.jpg',
  orion: 'Orion_logo.jpg',
};

export const EngravedAppIcon: React.FC<{ id: ModuleId; isDark: boolean; size?: 'sm' | 'md' | 'lg' }> = ({
  id,
  isDark,
  size = 'md',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const pastel = PILLAR_PASTELS[id];
  const stroke = isDark ? '#F2ECE1' : '#221C16';
  const accent = isDark ? pastel.hex : '#221C16';
  const boxCls = size === 'lg' ? 'w-20 h-20' : size === 'sm' ? 'w-11 h-11' : 'w-16 h-16';
  const svgCls = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-7 h-7' : 'w-10 h-10';
  const mappedFile = LOGO_FILE_MAP[id];
  const logoSrc = mappedFile ? `/resources/logos/${mappedFile}` : '';

  return (
    <div
      className={`relative ${boxCls} shrink-0 border flex items-center justify-center overflow-hidden transition-colors duration-200`}
      style={{
        backgroundColor: isDark ? pastel.iconBgDark : pastel.iconBgLight,
        borderColor: isDark ? pastel.borderHoverDark : 'rgba(43, 36, 28, 0.55)',
      }}
    >
      {logoSrc && !imgFailed ? (
        <img
          src={logoSrc}
          alt={`${id} logo`}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <>
          <div
            className="pointer-events-none absolute inset-[2px] border"
            style={{ borderColor: isDark ? 'rgba(242, 236, 225, 0.22)' : 'rgba(34, 28, 22, 0.22)' }}
          />
          <svg viewBox="0 0 36 36" className={svgCls} fill="none" stroke={stroke} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        {id === 'nebula' && (
          <>
            <ellipse cx="18" cy="18" rx="12" ry="5.5" transform="rotate(-28 18 18)" />
            <ellipse cx="18" cy="18" rx="8.5" ry="3.6" transform="rotate(-28 18 18)" strokeDasharray="2 1.5" />
            <circle cx="18" cy="18" r="2.2" fill={accent} stroke={stroke} strokeWidth="0.9" />
            <circle cx="9" cy="11" r="0.8" fill={stroke} />
            <circle cx="27" cy="25" r="0.8" fill={stroke} />
          </>
        )}
        {id === 'astrolabe' && (
          <>
            <circle cx="18" cy="18" r="11" />
            <circle cx="18" cy="18" r="7.5" strokeDasharray="1.5 1.5" />
            <line x1="18" y1="4" x2="18" y2="32" />
            <line x1="4" y1="18" x2="32" y2="18" />
            <polygon points="18,10 20.5,18 18,26 15.5,18" stroke={accent} strokeWidth="1.25" />
          </>
        )}
        {id === 'vesper' && (
          <>
            <path d="M6 11 C10 9.5, 15 10.5, 18 13 C21 10.5, 26 9.5, 30 11 L30 26 C26 24.5, 21 25.5, 18 28 C15 25.5, 10 24.5, 6 26 Z" />
            <line x1="18" y1="13" x2="18" y2="28" />
            <line x1="9.5" y1="15" x2="15" y2="16" strokeWidth="0.95" />
            <line x1="9.5" y1="19" x2="15" y2="20" strokeWidth="0.95" />
            <line x1="21" y1="16" x2="26.5" y2="15" strokeWidth="0.95" />
            <line x1="21" y1="20" x2="26.5" y2="19" strokeWidth="0.95" />
            <line x1="18" y1="4.5" x2="18" y2="9" stroke={accent} />
            <line x1="15.5" y1="6.8" x2="20.5" y2="6.8" stroke={accent} />
          </>
        )}
        {id === 'spectra' && (
          <>
            <polygon points="18,7 29,27 7,27" />
            <line x1="4" y1="19" x2="13.5" y2="17" stroke={accent} strokeWidth="1.25" />
            <line x1="22.5" y1="17" x2="32" y2="14" strokeWidth="1" />
            <line x1="23.5" y1="19" x2="32" y2="19" stroke={accent} strokeWidth="1" />
            <line x1="24.5" y1="21" x2="32" y2="24" strokeWidth="1" />
          </>
        )}
        {id === 'lyra' && (
          <>
            <path d="M12 10v16M18 7v22M24 10v16" stroke={accent} />
            <circle cx="18" cy="18" r="11" />
          </>
        )}
        {id === 'field' && (
          <>
            <polygon points="18,6 29,28 7,28" />
            <line x1="18" y1="13" x2="18" y2="28" stroke={accent} />
          </>
        )}
        {id === 'orion' && (
          <>
            <rect x="8" y="12" width="20" height="13" rx="4" />
            <line x1="13" y1="18.5" x2="17" y2="18.5" stroke={accent} />
            <circle cx="23" cy="18.5" r="1.5" fill={accent} />
          </>
        )}
        {id === 'pyxis' && (
          <>
            <polyline points="14,12 8,18 14,24" />
            <polyline points="22,12 28,18 22,24" stroke={accent} />
            <line x1="20" y1="10" x2="16" y2="26" />
          </>
        )}
        {id === 'library' && (
          <>
            <rect x="8" y="9" width="5" height="19" />
            <rect x="15" y="12" width="5" height="16" stroke={accent} />
            <rect x="22" y="8" width="6" height="20" />
          </>
        )}
        {id === 'jym' && (
          <>
            <polygon points="18,6 29,18 18,30 7,18" />
            <circle cx="18" cy="18" r="3.5" stroke={accent} />
          </>
        )}
        {id === 'botany' && (
          <>
            <path d="M18 28V12M18 18c-6 0-9-4-9-9 5 0 9 3 9 9zM18 15c6 0 9-4 9-9-5 0-9 3-9 9z" stroke={accent} />
          </>
        )}
        {id === 'almanac' && (
          <>
            <circle cx="18" cy="18" r="10" />
            <path d="M18 8v20M8 18h20" stroke={accent} />
          </>
        )}
        {id === 'helios' && (
          <>
            <circle cx="18" cy="18" r="6" stroke={accent} />
            <path d="M18 6v4M18 26v4M6 18h4M26 18h4M10 10l3 3M23 23l3 3M26 10l-3 3M13 23l-3 3" />
          </>
        )}
        {id === 'cadence' && (
          <>
            <path d="M14 25V11l12-3v14" stroke={accent} />
            <circle cx="11.5" cy="25" r="2.5" />
            <circle cx="23.5" cy="22" r="2.5" />
          </>
        )}
        {id === 'ledger' && (
          <>
            <rect x="8" y="8" width="20" height="20" rx="2" />
            <path d="M12 14h12M12 19h12M12 24h7" stroke={accent} />
          </>
        )}
        {id === 'loom' && (
          <>
            <path d="M9 10v16M15 10v16M21 10v16M27 10v16" />
            <path d="M7 14h22M7 22h22" stroke={accent} />
          </>
        )}
        {id === 'solstice' && (
          <>
            <circle cx="18" cy="18" r="5.5" />
            <circle cx="18" cy="18" r="2.5" stroke={accent} />
            <line x1="18" y1="5" x2="18" y2="9.5" />
            <line x1="18" y1="26.5" x2="18" y2="31" />
            <line x1="5" y1="18" x2="9.5" y2="18" />
            <line x1="26.5" y1="18" x2="31" y2="18" />
            <line x1="8.8" y1="8.8" x2="12" y2="12" />
            <line x1="24" y1="24" x2="27.2" y2="27.2" />
            <line x1="27.2" y1="8.8" x2="24" y2="12" />
            <line x1="12" y1="24" x2="8.8" y2="27.2" />
          </>
        )}
        {id === 'nova' && (
          <>
            <polygon points="18,6 28.5,12 28.5,24 18,30 7.5,24 7.5,12" />
            <polygon points="18,6 28.5,24 7.5,24" stroke={accent} strokeWidth="0.95" />
            <polygon points="18,30 28.5,12 7.5,12" strokeWidth="0.95" />
            <circle cx="18" cy="18" r="2" fill={accent} stroke="none" />
          </>
        )}
      </svg>
        </>
      )}
    </div>
  );
};
