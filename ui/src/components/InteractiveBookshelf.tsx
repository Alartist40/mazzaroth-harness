import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface ShelfBookItem {
  id: string;
  title: string;
  badge: string;
  subtitle: string;
  coverUrl?: string;
  coverGrad: string;
  active?: boolean;
  hasRibbon?: boolean;
}

const SPINE_PALETTES = [
  { bg: 'linear-gradient(135deg, #2d5a4c 0%, #1e3a3a 100%)', text: '#EFE1C6' },
  { bg: 'linear-gradient(135deg, #9a4a2e 0%, #5c2d1e 100%)', text: '#F9E6C8' },
  { bg: 'linear-gradient(135deg, #4b4376 0%, #272343 100%)', text: '#E8E3F5' },
  { bg: 'linear-gradient(135deg, #7c5836 0%, #3d2c1e 100%)', text: '#F5E6CC' },
  { bg: 'linear-gradient(135deg, #2b4c7e 0%, #172554 100%)', text: '#E0ECFF' },
  { bg: 'linear-gradient(135deg, #831843 0%, #4c1d3d 100%)', text: '#FCE7F3' },
  { bg: 'linear-gradient(135deg, #a16207 0%, #713f12 100%)', text: '#FEF9C3' },
];

export const InteractiveBookshelf: React.FC<{
  books: ShelfBookItem[];
  isCream: boolean;
  readLabel: string;
  onOpenBook: (id: string) => void;
}> = ({ books, isCream, readLabel, onOpenBook }) => {
  const [turnedId, setTurnedId] = useState<string | null>(null);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(960);

  useEffect(() => {
    if (!turnedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTurnedId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turnedId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Auto-layout: compute exact spines per shelf from container width so a turned cover + spines never clip or wrap
  const shelves = useMemo(() => {
    const usable = Math.max(260, containerWidth - 64);
    // Reserve ~216px so an open book cover card (w-48 / 192px + gap) fits cleanly inside the shelf borders
    const perRow = Math.max(3, Math.floor((usable - 216) / 52) + 1);
    const out: ShelfBookItem[][] = [];
    for (let i = 0; i < books.length; i += perRow) {
      out.push(books.slice(i, i + perRow));
    }
    return out;
  }, [books, containerWidth]);

  if (books.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center font-mono text-xs opacity-60">
        No matching volumes on this shelf.
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto pr-1 min-h-0 space-y-8 py-4">
      {shelves.map((row, sIdx) => (
        <div key={sIdx} className="w-full px-3 sm:px-6">
          <div className="flex flex-nowrap items-end justify-center gap-1.5 sm:gap-2 px-3 pt-2 overflow-visible">
            {row.map((b, bIdx) => {
              const isTurned = turnedId === b.id;
              const pal = SPINE_PALETTES[(sIdx * 16 + bIdx) % SPINE_PALETTES.length];
              const hPx = 172 + ((bIdx * 17) % 34);

              if (isTurned) {
                return (
                  <div
                    key={b.id}
                    onClick={() => onOpenBook(b.id)}
                    style={{ background: b.coverGrad }}
                    className="relative w-44 sm:w-48 h-64 shrink-0 border border-[#F0CC66]/75 shadow-2xl overflow-hidden flex flex-col justify-between p-3 text-left text-white cursor-pointer group transition-transform duration-200 hover:-translate-y-1"
                  >
                    {b.coverUrl && !failedCovers[b.id] && (
                      <img
                        src={b.coverUrl}
                        alt={b.title}
                        loading="lazy"
                        onError={() => setFailedCovers((p) => ({ ...p, [b.id]: true }))}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/40 pointer-events-none" />
                    <div className="relative z-10 flex items-center justify-between gap-1">
                      <span className="px-2 py-0.5 border border-white/35 bg-black/55 text-[9.5px] font-mono font-bold uppercase">
                        {b.badge}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTurnedId(null);
                        }}
                        className="px-1.5 py-0.5 bg-black/60 border border-white/35 text-[9.5px] font-mono hover:bg-black/85"
                        title="Return to shelf"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="relative z-10 space-y-2">
                      <div className="text-sm sm:text-base font-serif font-extrabold leading-snug line-clamp-3 drop-shadow">
                        {b.title}
                      </div>
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10.5px] font-mono opacity-90 truncate">{b.subtitle}</span>
                        <span className="px-2 py-0.5 bg-[#F0CC66] text-[#141218] font-mono text-[9.5px] font-bold uppercase shrink-0">
                          {readLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setTurnedId(b.id)}
                  title={`${b.title} · ${b.subtitle}`}
                  style={{
                    height: `${hPx}px`,
                    background: pal.bg,
                    color: pal.text,
                  }}
                  className={`relative w-10 sm:w-11 shrink-0 rounded-t-[2px] border border-black/35 shadow-md flex flex-col items-center justify-between py-2.5 px-0.5 transition-all duration-200 hover:-translate-y-2.5 hover:shadow-xl ${
                    b.active ? 'ring-2 ring-[#F0CC66]' : ''
                  }`}
                >
                  <span className="w-5 h-[1px] bg-white/35 shrink-0" />
                  {b.hasRibbon && (
                    <span
                      title="Bookmarked reading ribbon"
                      className="absolute -top-1 right-1.5 w-2 h-4 bg-[#F0CC66] shadow-sm border border-[#9E5B14]/60"
                      style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)' }}
                    />
                  )}
                  <span
                    className="text-[11.5px] font-serif font-bold tracking-tight truncate max-h-[128px] select-none"
                    style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
                  >
                    {b.title}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-white/45 shrink-0" />
                </button>
              );
            })}
          </div>
          {/* Wooden Shelf Plank */}
          <div
            className={`h-2.5 w-full rounded-[2px] shadow-md border-t ${
              isCream
                ? 'bg-gradient-to-b from-[#9c6f44] to-[#6e4b2a] border-[#c49a6c]/60'
                : 'bg-gradient-to-b from-[#7a5230] to-[#462c18] border-[#b07d4f]/40'
            }`}
          />
        </div>
      ))}
    </div>
  );
};
