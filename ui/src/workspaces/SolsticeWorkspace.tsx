import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';

const AcademyWorkspace = lazy(() => import('./AcademyWorkspace'));
const HabitsWorkspace = lazy(() => import('./HabitsWorkspace'));

const SolsticeWorkspace: React.FC<{ initialTab?: 'academy' | 'habits'; initialPackId?: string }> = ({ initialTab = 'academy', initialPackId }) => {
  const { academySeed, theme, tr } = useSuite();
  const isCream = theme === 'cream';
  const [sub, setSub] = useState<'academy' | 'habits'>(initialTab);

  useEffect(() => {
    if (academySeed || initialPackId) setSub('academy');
  }, [academySeed, initialPackId]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className={`px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${isCream ? 'bg-[#EAD9B7]/90 border-[#2B241C]/45 text-[#221C16]' : 'bg-[#18151F]/92 border-[#EBE4D6]/20 text-[#F2ECE1]'}`}>
        <div className={`relative inline-flex border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE0BF]/80' : 'border-[#EBE4D6]/25 bg-[#1C1922]'}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          <button
            onClick={() => setSub('academy')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              sub === 'academy'
                ? isCream ? 'bg-[#B093E8]/50 text-[#221C16]' : 'bg-[#C4ACF5] text-[#141218]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            {tr('solsticeTab1')}
          </button>
          <button
            onClick={() => setSub('habits')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              sub === 'habits'
                ? isCream ? 'bg-[#B093E8]/50 text-[#221C16]' : 'bg-[#C4ACF5] text-[#141218]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            {tr('solsticeTab2')}
          </button>
        </div>
        <span className="font-mono text-[0.58rem] opacity-70 uppercase tracking-widest">{tr('solsticeSub')}</span>
      </div>

      <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-[#07050c] text-[#988eb0] font-mono text-xs">Loading Solstice...</div>}>
        {sub === 'academy' ? <AcademyWorkspace initialPackId={initialPackId} /> : <HabitsWorkspace />}
      </Suspense>
    </div>
  );
};

export default SolsticeWorkspace;
