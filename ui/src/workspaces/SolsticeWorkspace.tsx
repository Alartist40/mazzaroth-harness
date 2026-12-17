import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { playClick, playSuccess } from '../utils/sfx';
import { usePersistedState } from '../hooks/usePersistedState';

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
  const [installedCourses, setInstalledCourses] = usePersistedState<Record<'tiro' | 'loom' | 'logica', boolean>>(
    'mazzaroth_academy_courses',
    { tiro: true, loom: true, logica: true },
  );
  const [focusSec, setFocusSec] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  useEffect(() => {
    if (!focusRunning) return;
    if (focusSec <= 0) {
      setFocusRunning(false);
      playSuccess();
      setFocusSec(5 * 60);
      return;
    }
    const tid = window.setTimeout(() => setFocusSec((s) => s - 1), 1000);
    return () => clearTimeout(tid);
  }, [focusRunning, focusSec]);

  const pyxisDaysDone = (() => {
    try {
      const arr = JSON.parse(localStorage.getItem('mazzaroth_pyxis_days') || '[]');
      return Array.isArray(arr) ? arr.length : 0;
    } catch { return 0; }
  })();
  const pyxisPct = Math.round((pyxisDaysDone / 30) * 100);
  const tiroDone = (() => {
    try {
      const obj = JSON.parse(localStorage.getItem('mazzaroth_jym_done') || '{}');
      return Object.values(obj).filter(Boolean).length;
    } catch { return 0; }
  })();
  const tiroPct = Math.min(100, Math.round((tiroDone / 12) * 100));

  useEffect(() => {
    if (academySeed || initialPackId) setSub('evaluation');
  }, [academySeed, initialPackId]);

  useEffect(() => {
    if (initialLearnSource) setLearnSource(initialLearnSource);
  }, [initialLearnSource]);

  useEffect(() => {
    if (userTier === 'kid' && learnSource !== 'tiro') setLearnSource('tiro');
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
              {userTier !== 'kid' && (
                <button
                  onClick={() => { playClick(); setLearnSource('logica'); }}
                  className={`px-2.5 py-1 font-mono text-[0.58rem] font-bold uppercase ${learnSource === 'logica' ? 'text-[#a78bfa] underline underline-offset-4' : 'opacity-65 hover:opacity-100'}`}
                >
                  {isJa ? 'PYXIS (PYTHON 30日講座)' : 'PYXIS (30-DAY PYTHON)'}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden xl:inline font-mono text-[9.5px] opacity-75">
            TIRO {tiroPct}% · PYXIS {pyxisPct}%
          </span>
          <button
            type="button"
            onClick={() => { playClick(); setSub('learn'); setLearnSource(pyxisDaysDone > 0 && installedCourses.logica ? 'logica' : 'tiro'); }}
            className={`px-2 py-0.5 border font-mono text-[9px] uppercase ${isCream ? 'border-[#2B241C]/45 text-[#221C16] hover:bg-[#D7C094]/50' : 'border-[#4ECDC4]/45 text-[#4ECDC4] hover:border-[#4ECDC4]'}`}
            title="Resume your last Academy lesson"
          >
            RESUME: {pyxisDaysDone > 0 && installedCourses.logica ? `DAY ${Math.min(30, pyxisDaysDone + 1)}` : 'TIRO'}
          </button>
          <button
            type="button"
            onClick={() => { playClick(); setFocusRunning((r) => !r); }}
            className={`px-2 py-0.5 border font-mono text-[9px] uppercase ${focusRunning ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4] font-bold' : isCream ? 'border-[#2B241C]/45 text-[#221C16]' : 'border-[#EBE4D6]/25 text-[#F2ECE1]/80'}`}
            title="25-min Study / 5-min Break Focus Timer"
          >
            {focusRunning ? `⏸ ${Math.floor(focusSec / 60)}:${String(focusSec % 60).padStart(2, '0')}` : '25M FOCUS'}
          </button>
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
        ) : !installedCourses[learnSource] ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 font-mono">
            <div className="text-sm font-bold uppercase text-[#F0CC66]">
              {learnSource === 'logica' ? 'PYXIS (30-DAY PYTHON PACK)' : learnSource === 'loom' ? 'LOOM (.MAZZPACK STUDIO)' : 'TIRO (PATHFINDER & ADVENTURER PACK)'}
            </div>
            <p className="text-xs opacity-75 max-w-md">
              This class pack is currently uninstalled to keep Academy lightweight. Install it anytime with one click.
            </p>
            <button
              onClick={() => {
                playSuccess();
                setInstalledCourses((p) => ({ ...p, [learnSource]: true }));
              }}
              className="px-5 py-2 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] text-xs font-bold uppercase hover:bg-[#4ECDC4] hover:text-[#141218]"
            >
              INSTALL CLASS PACK
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className={`px-4 py-1 border-b flex items-center justify-between text-[9.5px] font-mono opacity-80 ${isCream ? 'border-[#2B241C]/20' : 'border-[#EBE4D6]/10'}`}>
              <span>CLASS PACK: {learnSource === 'logica' ? 'PYXIS (PYTHON)' : learnSource === 'loom' ? 'LOOM' : 'TIRO (PATHFINDER)'} · INSTALLED</span>
              <button
                onClick={() => {
                  playClick();
                  setInstalledCourses((p) => ({ ...p, [learnSource]: false }));
                }}
                className="text-rose-400 hover:underline uppercase"
              >
                UNINSTALL PACK
              </button>
            </div>
            {learnSource === 'loom' ? (
              <LoomWorkspace />
            ) : learnSource === 'logica' ? (
              <PythonWorkspace onTestInSpectra={onTestInSpectra} />
            ) : (
              <JymWorkspace />
            )}
          </div>
        )}
      </Suspense>
    </div>
  );
};

export default SolsticeWorkspace;
