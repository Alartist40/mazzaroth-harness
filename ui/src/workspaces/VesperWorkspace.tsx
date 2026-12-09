import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useSuite } from '../context/SuiteContext';

const BibleWorkspace = lazy(() => import('./BibleWorkspace'));
const EgwWorkspace = lazy(() => import('./EgwWorkspace'));
const JymWorkspace = lazy(() => import('./JymWorkspace'));

const VesperWorkspace: React.FC<{
  initialRef?: { book: string; chapter: number; verse?: number };
  initialTab?: 'bible' | 'egw' | 'jym';
}> = ({ initialRef, initialTab = 'bible' }) => {
  const { theme } = useSuite();
  const isCream = theme === 'cream';
  const [sub, setSub] = useState<'bible' | 'egw' | 'jym'>(initialRef ? 'bible' : initialTab);

  useEffect(() => {
    if (initialRef) setSub('bible');
  }, [initialRef]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className={`px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${isCream ? 'bg-[#f4ebd9] border-[#1e1b18]/20' : 'bg-[#0b0812] border-[#241b38]'}`}>
        <div className="inline-flex border border-[#2c2244] bg-[#110d1b] rounded-lg overflow-hidden">
          {([
            ['bible', '01 · BIBLE'],
            ['egw', '02 · EGW ARCHIVE (122)'],
            ['jym', '03 · JYM CURRICULUM'],
          ] as const).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setSub(k)}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
                sub === k ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <span className="font-mono text-[0.58rem] text-[#8f84ab] uppercase">VESPER · SCRIPTURE &amp; SPIRIT LIBRARY</span>
      </div>

      <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-[#07050c] text-[#988eb0] font-mono text-xs">Loading Vesper...</div>}>
        {sub === 'bible' && <BibleWorkspace initialRef={initialRef} />}
        {sub === 'egw' && <EgwWorkspace />}
        {sub === 'jym' && <JymWorkspace />}
      </Suspense>
    </div>
  );
};

export default VesperWorkspace;
