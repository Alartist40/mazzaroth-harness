import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { playClick } from '../utils/sfx';

const AcademyWorkspace = lazy(() => import('./AcademyWorkspace'));
const JymWorkspace = lazy(() => import('./JymWorkspace'));
const LoomWorkspace = lazy(() => import('./LoomWorkspace'));
const PythonWorkspace = lazy(() => import('./PythonWorkspace'));

const SolsticeWorkspace: React.FC<{
  initialTab?: 'learn' | 'evaluation';
  initialLearnSource?: 'tiro' | 'logica' | 'loom';
  initialPackId?: string;
  onTestInSpectra?: () => void;
}> = ({ initialTab = 'learn', initialLearnSource = 'tiro', initialPackId, onTestInSpectra }) => {
  const { academySeed, theme, userTier, lang } = useSuite();
  const isJa = lang === 'ja';
  const isCream = theme === 'cream';
  const [sub, setSub] = useState<'learn' | 'evaluation'>(academySeed || initialPackId ? 'evaluation' : initialTab);
  const [learnSource, setLearnSource] = useState<'tiro' | 'logica' | 'loom'>(initialLearnSource);

  useEffect(() => {
    if (academySeed || initialPackId) setSub('evaluation');
  }, [academySeed, initialPackId]);

  useEffect(() => {
    if (initialLearnSource) setLearnSource(initialLearnSource);
  }, [initialLearnSource]);

  useEffect(() => {
    if (userTier === 'kid' && learnSource !== 'tiro') setLearnSource('tiro');
    if (userTier === 'casual' && learnSource === 'logica') setLearnSource('tiro');
  }, [userTier, learnSource]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className={`px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${isCream ? 'bg-[#EAD9B7]/90 border-[#2B241C]/45 text-[#221C16]' : 'bg-[#18151F]/92 border-[#EBE4D6]/20 text-[#F2ECE1]'}`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className={`relative inline-flex border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE0BF]/80' : 'border-[#EBE4D6]/25 bg-[#1C1922]'}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
            <button
              onClick={() => { playClick(); setSub('learn'); }}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors inline-flex items-center gap-1.5 ${
                sub === 'learn'
                  ? isCream ? 'bg-[#B093E8]/50 text-[#221C16]' : 'bg-[#C4ACF5] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span>{isJa ? '01 · 学習' : '01 · LEARN'}</span>
              <span className={`px-1 py-[1px] text-[8px] border font-mono uppercase ${sub === 'learn' ? 'border-current/40 opacity-85' : 'border-amber-400/50 text-amber-300'}`}>TRIAL</span>
            </button>
            <button
              onClick={() => { playClick(); setSub('evaluation'); }}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors inline-flex items-center gap-1.5 ${
                sub === 'evaluation'
                  ? isCream ? 'bg-[#B093E8]/50 text-[#221C16]' : 'bg-[#C4ACF5] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span>{isJa ? '02 · 評価テスト' : '02 · EVALUATION'}</span>
              <span className={`px-1 py-[1px] text-[8px] border font-mono uppercase ${sub === 'evaluation' ? 'border-current/40 opacity-85' : 'border-amber-400/50 text-amber-300'}`}>TRIAL</span>
            </button>
          </div>

          {sub === 'learn' && (
            <div className={`inline-flex border ${isCream ? 'border-[#2B241C]/35 bg-[#EFE0BF]/60' : 'border-[#EBE4D6]/20 bg-[#141218]'}`}>
              <button
                onClick={() => { playClick(); setLearnSource('tiro'); }}
                className={`px-2.5 py-1 font-mono text-[0.58rem] font-bold uppercase ${learnSource === 'tiro' ? 'text-[#2dd4bf] underline underline-offset-4' : 'opacity-65 hover:opacity-100'}`}
              >
                TIRO (PATHFINDER)
              </button>
              {userTier !== 'kid' && (
                <button
                  onClick={() => { playClick(); setLearnSource('loom'); }}
                  className={`px-2.5 py-1 font-mono text-[0.58rem] font-bold uppercase ${learnSource === 'loom' ? 'text-[#F0CC66] underline underline-offset-4' : 'opacity-65 hover:opacity-100'}`}
                >
                  LOOM (.MAZZPACK)
                </button>
              )}
              {userTier === 'pro' && (
                <button
                  onClick={() => { playClick(); setLearnSource('logica'); }}
                  className={`px-2.5 py-1 font-mono text-[0.58rem] font-bold uppercase ${learnSource === 'logica' ? 'text-[#a78bfa] underline underline-offset-4' : 'opacity-65 hover:opacity-100'}`}
                >
                  LOGICA (PYTHON)
                </button>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className={`px-2 py-0.5 border font-mono text-[9px] uppercase ${isCream ? 'border-[#2B241C]/45 text-[#221C16] hover:bg-[#D7C094]/50' : 'border-[#EBE4D6]/25 text-[#F0CC66] hover:border-[#F0CC66]'}`}
            title="Print Study / Honor Completion Certificate"
          >
            PRINT CERT
          </button>
          <span className="font-mono text-[0.58rem] opacity-70 uppercase tracking-widest">
            ACADEMY ({sub === 'learn' ? (isJa ? '読書＆教材' : 'READING & SOURCES') : (isJa ? 'クイズ＆暗記カード' : 'QUIZZES & FLASHCARDS')})
          </span>
        </div>
      </div>

      <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-[#07050c] text-[#988eb0] font-mono text-xs">Loading Academy...</div>}>
        {sub === 'evaluation' ? (
          <AcademyWorkspace initialPackId={initialPackId} />
        ) : learnSource === 'loom' ? (
          <LoomWorkspace />
        ) : learnSource === 'logica' ? (
          <PythonWorkspace onTestInSpectra={onTestInSpectra} />
        ) : (
          <JymWorkspace />
        )}
      </Suspense>
    </div>
  );
};

export default SolsticeWorkspace;
