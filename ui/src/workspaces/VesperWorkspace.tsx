import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';

const BibleWorkspace = lazy(() => import('./BibleWorkspace'));
const EgwWorkspace = lazy(() => import('./EgwWorkspace'));
const CadenceWorkspace = lazy(() => import('./CadenceWorkspace'));

const VesperWorkspace: React.FC<{
  initialRef?: { book: string; chapter: number; verse?: number };
  initialTab?: 'bible' | 'egw' | 'cadence';
}> = ({ initialRef, initialTab = 'bible' }) => {
  const { theme, tr, lang } = useSuite();
  const cadenceLabel =
    lang === 'ja' ? '03 · 賛美歌・楽譜'
    : lang === 'es' ? '03 · HIMNARIO CADENCE'
    : lang === 'fr' ? '03 · RECUEIL CADENCE'
    : lang === 'pt' ? '03 · HINÁRIO CADENCE'
    : '03 · CADENCE HYMNAL';
  const isCream = theme === 'cream';
  const [sub, setSub] = useState<'bible' | 'egw' | 'cadence'>(initialRef ? 'bible' : initialTab);

  useEffect(() => {
    if (initialRef) setSub('bible');
  }, [initialRef]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className={`px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${isCream ? 'bg-[#EAD9B7]/90 border-[#2B241C]/45 text-[#221C16]' : 'bg-[#18151F]/92 border-[#EBE4D6]/20 text-[#F2ECE1]'}`}>
        <div className={`relative inline-flex border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE0BF]/80' : 'border-[#EBE4D6]/25 bg-[#1C1922]'}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          {([
            ['bible', tr('vesperTab1')],
            ['egw', tr('vesperTab2')],
            ['cadence', cadenceLabel],
          ] as const).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setSub(k)}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors inline-flex items-center gap-1.5 ${
                sub === k
                  ? isCream ? 'bg-[#E69F52]/50 text-[#221C16]' : 'bg-[#F2B26C] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span>{lbl}</span>
              {k === 'cadence' && (
                <span className={`px-1 py-[1px] text-[8px] border font-mono uppercase tracking-wider ${sub === k ? 'border-current/40 opacity-85' : 'border-amber-400/50 text-amber-300'}`}>
                  TRIAL
                </span>
              )}
            </button>
          ))}
        </div>
        <span className="font-mono text-[0.58rem] opacity-70 uppercase tracking-widest">{tr('vesperSub')}</span>
      </div>

      <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-[#07050c] text-[#988eb0] font-mono text-xs">Loading Vesper...</div>}>
        {sub === 'bible' && <BibleWorkspace initialRef={initialRef} />}
        {sub === 'egw' && <EgwWorkspace />}
        {sub === 'cadence' && <CadenceWorkspace />}
      </Suspense>
    </div>
  );
};

export default VesperWorkspace;
