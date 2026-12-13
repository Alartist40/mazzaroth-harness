import React, { lazy, Suspense } from 'react';
import { useSuite } from '../context/SuiteContext';

const MapsWorkspace = lazy(() => import('./MapsWorkspace'));

const AstrolabeWorkspace: React.FC<{ initialPlaceId?: string; initialRouteId?: string }> = ({ initialPlaceId, initialRouteId }) => {
  const { pinnedCoords, theme, tr } = useSuite();
  const isCream = theme === 'cream';

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className={`px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${isCream ? 'bg-[#EAD9B7]/90 border-[#2B241C]/45 text-[#221C16]' : 'bg-[#18151F]/92 border-[#EBE4D6]/20 text-[#F2ECE1]'}`}>
        <span className="font-mono text-[0.65rem] font-bold uppercase tracking-wider">
          {tr('astrolabeTab1')} · ORBIS TERRA MAPS &amp; BIBLICAL ATLAS
        </span>
        <span className="font-mono text-[0.58rem] opacity-75 uppercase tracking-widest">
          {pinnedCoords
            ? `GPS SYNC: ${pinnedCoords.label || ''} (${pinnedCoords.lat.toFixed(2)}°, ${pinnedCoords.lon.toFixed(2)}°)`
            : 'Celestial Dome & Planets → Caelum'}
        </span>
      </div>

      <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-[#050309] text-[#988eb0] font-mono text-xs">Loading Offline Cartography...</div>}>
        <MapsWorkspace initialPlaceId={initialPlaceId} initialRouteId={initialRouteId} />
      </Suspense>
    </div>
  );
};

export default AstrolabeWorkspace;
