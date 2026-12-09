import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';

const MapsWorkspace = lazy(() => import('./MapsWorkspace'));
const ConstellationsWorkspace = lazy(() => import('./ConstellationsWorkspace'));

const AstrolabeWorkspace: React.FC<{ initialPlaceId?: string; initialConstellation?: string }> = ({
  initialPlaceId,
  initialConstellation,
}) => {
  const { pinnedCoords, theme } = useSuite();
  const isCream = theme === 'cream';
  const [sub, setSub] = useState<'maps' | 'sky'>(initialConstellation ? 'sky' : 'maps');

  useEffect(() => {
    if (initialConstellation) setSub('sky');
    else if (initialPlaceId) setSub('maps');
  }, [initialPlaceId, initialConstellation]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className={`px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${isCream ? 'bg-[#EAD9B7]/90 border-[#2B241C]/45 text-[#221C16]' : 'bg-[#18151F]/92 border-[#EBE4D6]/20 text-[#F2ECE1]'}`}>
        <div className={`relative inline-flex border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE0BF]/80' : 'border-[#EBE4D6]/25 bg-[#1C1922]'}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          <button
            onClick={() => setSub('maps')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              sub === 'maps'
                ? isCream ? 'bg-[#6BB8E8]/50 text-[#221C16]' : 'bg-[#80C6F2] text-[#141218]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            01 · EARTH MAPS
          </button>
          <button
            onClick={() => setSub('sky')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              sub === 'sky'
                ? isCream ? 'bg-[#E6C25A]/55 text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            02 · CELESTIAL DOME
          </button>
        </div>
        <span className="font-mono text-[0.58rem] opacity-75 uppercase tracking-widest">
          {pinnedCoords
            ? `GPS SYNC: ${pinnedCoords.label || ''} (${pinnedCoords.lat.toFixed(2)}°, ${pinnedCoords.lon.toFixed(2)}°)`
            : 'ASTROLABE · EARTH & SKY WAYFINDER'}
        </span>
      </div>

      <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-[#050309] text-[#988eb0] font-mono text-xs">Loading Astrolabe...</div>}>
        {sub === 'maps' ? (
          <MapsWorkspace initialPlaceId={initialPlaceId} />
        ) : (
          <ConstellationsWorkspace initialConstellation={initialConstellation} />
        )}
      </Suspense>
    </div>
  );
};

export default AstrolabeWorkspace;
