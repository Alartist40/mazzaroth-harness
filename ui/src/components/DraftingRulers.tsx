import React, { useEffect, useState } from 'react';

/**
 * Calibrated Drafting Rulers & Coordinate Margin:
 * Dedicated non-overlapping top & left ruler strips with millimeter/degree
 * tick marks and a live moving indicator bar tracking the cursor position.
 */
export const useDraftingCoords = () => {
  const [coords, setCoords] = useState({ x: 0, y: 0, scrollTick: 0 });

  useEffect(() => {
    let last = 0;
    let lx = 0;
    let ly = 0;
    const onMove = (e: MouseEvent) => {
      const now = performance.now();
      if (now - last < 33) return;
      const nx = Math.round(e.clientX);
      const ny = Math.round(e.clientY);
      if (Math.abs(nx - lx) + Math.abs(ny - ly) < 3) return;
      last = now;
      lx = nx;
      ly = ny;
      setCoords((prev) => ({ x: nx, y: ny, scrollTick: prev.scrollTick }));
    };
    const onScroll = () => {
      setCoords((prev) => ({ ...prev, scrollTick: prev.scrollTick + 1 }));
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, []);

  return coords;
};

export const TopDraftingRuler: React.FC<{
  fontScale: number;
  isCream: boolean;
  mouseX: number;
  mouseY: number;
}> = ({ fontScale, isCream, mouseX, mouseY }) => {
  const tickColor = isCream ? 'rgba(43, 36, 28, 0.28)' : 'rgba(235, 228, 214, 0.22)';
  const labelColor = isCream ? 'rgba(34, 28, 22, 0.65)' : 'rgba(242, 236, 225, 0.55)';
  const barColor = isCream ? '#9E5B14' : 'var(--mz-accent, #F0CC66)';
  const step = Math.max(16, Math.round(24 * (fontScale / 100)));

  return (
    <div
      aria-hidden="true"
      className="relative z-40 h-4 border-b shrink-0 hidden sm:flex items-center justify-end overflow-hidden select-none"
      style={{
        borderColor: 'var(--mz-border)',
        backgroundColor: isCream ? 'rgba(233, 215, 178, 0.85)' : 'var(--mz-surface, #18161E)',
        backgroundImage: `repeating-linear-gradient(to right, ${tickColor} 0 1px, transparent 1px ${step}px), repeating-linear-gradient(to right, ${tickColor} 0 1px, transparent 1px ${step * 5}px)`,
        backgroundSize: '100% 4px, 100% 9px',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'bottom left',
      }}
    >
      {/* Moving vertical needle tracking cursor X */}
      <span
        className="pointer-events-none absolute top-0 bottom-0 w-[2px]"
        style={{
          left: `${Math.max(0, mouseX)}px`,
          backgroundColor: barColor,
          boxShadow: isCream ? 'none' : `0 0 6px ${barColor}`,
        }}
      />
      <span
        className="relative z-10 px-2 font-mono text-[8.5px] tracking-widest uppercase"
        style={{
          color: labelColor,
          backgroundColor: isCream ? 'rgba(233, 215, 178, 0.9)' : 'var(--mz-surface, #18161E)',
        }}
      >
        X:{String(mouseX).padStart(4, '0')} · Y:{String(mouseY).padStart(4, '0')} · {fontScale}%
      </span>
    </div>
  );
};

export const LeftDraftingRuler: React.FC<{
  fontScale: number;
  isCream: boolean;
  mouseY: number;
}> = ({ fontScale, isCream, mouseY }) => {
  const rulerRef = React.useRef<HTMLDivElement | null>(null);
  const tickColor = isCream ? 'rgba(43, 36, 28, 0.28)' : 'rgba(235, 228, 214, 0.22)';
  const barColor = isCream ? '#9E5B14' : 'var(--mz-accent, #F0CC66)';
  const step = Math.max(16, Math.round(24 * (fontScale / 100)));
  // Measure actual ruler top in viewport so scrolling never desyncs the needle from clientY
  const rectTop = rulerRef.current ? rulerRef.current.getBoundingClientRect().top : 60;
  const localY = Math.max(0, mouseY - rectTop);

  return (
    <div
      ref={rulerRef}
      aria-hidden="true"
      className="relative z-30 w-4 border-r shrink-0 hidden sm:block overflow-hidden select-none"
      style={{
        borderColor: 'var(--mz-border)',
        backgroundColor: isCream ? 'rgba(233, 215, 178, 0.85)' : 'var(--mz-surface, #18161E)',
        backgroundImage: `repeating-linear-gradient(to bottom, ${tickColor} 0 1px, transparent 1px ${step}px), repeating-linear-gradient(to bottom, ${tickColor} 0 1px, transparent 1px ${step * 5}px)`,
        backgroundSize: '4px 100%, 9px 100%',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'top right',
      }}
    >
      {/* Moving horizontal needle tracking cursor Y */}
      <span
        className="pointer-events-none absolute left-0 right-0 h-[2px]"
        style={{
          top: `${localY}px`,
          backgroundColor: barColor,
          boxShadow: isCream ? 'none' : `0 0 6px ${barColor}`,
        }}
      />
    </div>
  );
};
