import React, { useEffect, useState } from 'react';

/**
 * Calibrated Drafting Rulers & Coordinate Margin:
 * Subtle millimeter/degree tick marks along top & left viewport edges
 * reflecting live cursor coordinates and active zoom/font scale.
 */
export const DraftingRulers: React.FC<{ fontScale: number; isCream: boolean }> = ({ fontScale, isCream }) => {
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        setCoords({ x: Math.round(e.clientX), y: Math.round(e.clientY) });
        raf = 0;
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const tickColor = isCream ? 'rgba(43, 36, 28, 0.24)' : 'rgba(235, 228, 214, 0.16)';
  const labelColor = isCream ? 'rgba(34, 28, 22, 0.55)' : 'rgba(242, 236, 225, 0.45)';
  const step = Math.max(18, Math.round(24 * (fontScale / 100)));

  return (
    <div className="pointer-events-none fixed inset-0 z-30 hidden sm:block select-none">
      {/* Top calibrated millimeter / degree ruler below header (top-11 = 44px) */}
      <div
        className="absolute top-11 left-0 right-0 h-2.5 overflow-hidden"
        style={{
          backgroundImage: `repeating-linear-gradient(to right, ${tickColor} 0 1px, transparent 1px ${step}px), repeating-linear-gradient(to right, ${tickColor} 0 1px, transparent 1px ${step * 5}px)`,
          backgroundSize: `100% 4px, 100% 8px`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'top left',
        }}
      />

      {/* Left calibrated millimeter / degree margin */}
      <div
        className="absolute top-11 bottom-0 left-0 w-2.5 overflow-hidden"
        style={{
          backgroundImage: `repeating-linear-gradient(to bottom, ${tickColor} 0 1px, transparent 1px ${step}px), repeating-linear-gradient(to bottom, ${tickColor} 0 1px, transparent 1px ${step * 5}px)`,
          backgroundSize: `4px 100%, 8px 100%`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'top left',
        }}
      />

      {/* Live coordinate & zoom readout badge at top-left ruler intersection */}
      <div
        className="absolute top-12 left-3.5 font-mono text-[8px] tracking-widest uppercase"
        style={{ color: labelColor }}
      >
        X:{String(coords.x).padStart(4, '0')} · Y:{String(coords.y).padStart(4, '0')} · {fontScale}%
      </div>
    </div>
  );
};
