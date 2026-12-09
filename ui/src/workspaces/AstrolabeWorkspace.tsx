import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useSuite } from '../context/SuiteContext';

const MapsWorkspace = lazy(() => import('./MapsWorkspace'));
const ConstellationsWorkspace = lazy(() => import('./ConstellationsWorkspace'));

const AstrolabeWorkspace: React.FC<{ initialPlaceId?: string; initialConstellation?: string }> = ({
  initialPlaceId,
  initialConstellation,
}) => {
  const { pinnedCoords } = useSuite();
  const [sub, setSub] = useState<'maps' | 'sky'>(initialConstellation ? 'sky' : 'maps');

  useEffect(() => {
    if (initialConstellation) setSub('sky');
    else if (initialPlaceId) setSub('maps');
  }, [initialPlaceId, initialConstellation]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="px-4 py-1.5 border-b border-[#241b38] bg-[#0b0812] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex border border-[#2c2244] bg-[#110d1b] rounded-lg overflow-hidden">
          <button
            onClick={() => setSub('maps')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              sub === 'maps' ? 'bg-[#38bdf8] text-[#07050c]' : 'text-[#988eb0] hover:text-white'
            }`}
          >
            01 · EARTH MAPS
          </button>
          <button
            onClick={() => setSub('sky')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              sub === 'sky' ? 'bg-[#facc15] text-[#07050c]' : 'text-[#988eb0] hover:text-white'
            }`}
          >
            02 · CELESTIAL DOME
          </button>
        </div>
        <span className="font-mono text-[0.58rem] text-[#38bdf8]">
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
