import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useSuite } from '../context/SuiteContext';

const AcademyWorkspace = lazy(() => import('./AcademyWorkspace'));
const HabitsWorkspace = lazy(() => import('./HabitsWorkspace'));

const SolsticeWorkspace: React.FC<{ initialTab?: 'academy' | 'habits' }> = ({ initialTab = 'academy' }) => {
  const { academySeed } = useSuite();
  const [sub, setSub] = useState<'academy' | 'habits'>(initialTab);

  useEffect(() => {
    if (academySeed) setSub('academy');
  }, [academySeed]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="px-4 py-1.5 border-b border-[#241b38] bg-[#0b0812] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex border border-[#2c2244] bg-[#110d1b] rounded-lg overflow-hidden">
          <button
            onClick={() => setSub('academy')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              sub === 'academy' ? 'bg-[#f472b6] text-[#07050c]' : 'text-[#988eb0] hover:text-white'
            }`}
          >
            01 · ACADEMY STUDIO
          </button>
          <button
            onClick={() => setSub('habits')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              sub === 'habits' ? 'bg-[#a78bfa] text-[#07050c]' : 'text-[#988eb0] hover:text-white'
            }`}
          >
            02 · HABITS &amp; STREAKS
          </button>
        </div>
        <span className="font-mono text-[0.58rem] text-[#8f84ab] uppercase">SOLSTICE · STUDY &amp; DISCIPLINE</span>
      </div>

      <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-[#07050c] text-[#988eb0] font-mono text-xs">Loading Solstice...</div>}>
        {sub === 'academy' ? <AcademyWorkspace /> : <HabitsWorkspace />}
      </Suspense>
    </div>
  );
};

export default SolsticeWorkspace;
