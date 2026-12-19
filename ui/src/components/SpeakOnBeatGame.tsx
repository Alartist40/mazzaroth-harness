import React, { useEffect, useMemo, useState } from 'react';
import { playBeatPulse } from '../utils/orionData';
import { playClick, playSuccess } from '../utils/sfx';
import { SttMicButton } from './VoiceControls';

interface BeatItem {
  word: string;
  svg: React.ReactNode;
}

const BEAT_ITEMS: Record<string, BeatItem> = {
  STAR: {
    word: 'STAR',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><polygon points="32,6 39,23 58,24 43,36 48,55 32,45 16,55 21,36 6,24 25,23" fill="#facc15" stroke="#ca8a04" strokeWidth="2" /></svg>,
  },
  CAR: {
    word: 'CAR',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><path d="M10 38 L16 24 L42 24 L54 34 L54 42 L10 42 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="2" /><circle cx="20" cy="44" r="6" fill="#1e293b" /><circle cx="44" cy="44" r="6" fill="#1e293b" /></svg>,
  },
  JAR: {
    word: 'JAR',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><rect x="20" y="18" width="24" height="36" rx="5" fill="#bae6fd" stroke="#0284c7" strokeWidth="2" /><rect x="18" y="12" width="28" height="7" rx="2" fill="#ef4444" /></svg>,
  },
  CAT: {
    word: 'CAT',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><polygon points="16,26 20,10 28,22" fill="#fb923c" /><polygon points="48,26 44,10 36,22" fill="#fb923c" /><circle cx="32" cy="34" r="14" fill="#fb923c" /><circle cx="27" cy="32" r="2.5" fill="#141218" /><circle cx="37" cy="32" r="2.5" fill="#141218" /></svg>,
  },
  HAT: {
    word: 'HAT',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><ellipse cx="32" cy="44" rx="24" ry="6" fill="#6366f1" /><path d="M18 42 L22 20 L42 20 L46 42 Z" fill="#4f46e5" /></svg>,
  },
  BAT: {
    word: 'BAT',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><path d="M8 34 Q20 18 32 30 Q44 18 56 34 Q44 38 32 46 Q20 38 8 34 Z" fill="#475569" /><circle cx="32" cy="32" r="5" fill="#1e293b" /></svg>,
  },
  ARK: {
    word: 'ARK',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><path d="M8 38 L56 38 L48 50 L16 50 Z" fill="#b45309" /><rect x="20" y="24" width="24" height="14" fill="#d97706" /><polygon points="18,24 32,14 46,24" fill="#92400e" /></svg>,
  },
  SPARK: {
    word: 'SPARK',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><polygon points="34,6 18,34 30,34 26,58 46,28 34,28" fill="#fbbf24" stroke="#d97706" strokeWidth="2" /></svg>,
  },
  SUN: {
    word: 'SUN',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><circle cx="32" cy="32" r="14" fill="#fbbf24" stroke="#f59e0b" strokeWidth="2" /><circle cx="32" cy="32" r="22" fill="none" stroke="#facc15" strokeWidth="3" strokeDasharray="4 5" /></svg>,
  },
  MOON: {
    word: 'MOON',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><path d="M38 12 A20 20 0 1 0 50 44 A15 15 0 1 1 38 12 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" /></svg>,
  },
  BELL: {
    word: 'BELL',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><path d="M20 44 C20 22 44 22 44 44 L48 50 L16 50 Z" fill="#eab308" stroke="#a16207" strokeWidth="2" /><circle cx="32" cy="52" r="4" fill="#713f12" /></svg>,
  },
  SHELL: {
    word: 'SHELL',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><path d="M12 46 Q32 8 52 46 Z" fill="#f9a8d4" stroke="#db2777" strokeWidth="2" /><line x1="32" y1="18" x2="32" y2="46" stroke="#be185d" strokeWidth="2" /></svg>,
  },
  SHIP: {
    word: 'SHIP',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><path d="M10 40 L54 40 L46 52 L18 52 Z" fill="#0284c7" /><polygon points="30,12 30,38 48,38" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" /></svg>,
  },
  LAMP: {
    word: 'LAMP',
    svg: <svg viewBox="0 0 64 64" className="w-12 h-12"><polygon points="18,34 26,14 38,14 46,34" fill="#fde047" stroke="#ca8a04" strokeWidth="2" /><rect x="30" y="34" width="4" height="14" fill="#78350f" /><rect x="20" y="48" width="24" height="5" rx="2" fill="#451a03" /></svg>,
  },
};

const ROUND_SETS = [
  ['STAR', 'STAR', 'STAR', 'STAR', 'STAR', 'STAR', 'STAR', 'STAR'],
  ['CAR', 'STAR', 'CAR', 'STAR', 'CAR', 'STAR', 'CAR', 'STAR'],
  ['CAR', 'STAR', 'CAR', 'STAR', 'CAR', 'STAR', 'JAR', 'STAR'],
  ['CAT', 'HAT', 'CAT', 'BAT', 'HAT', 'CAT', 'BAT', 'HAT'],
  ['ARK', 'SPARK', 'CAR', 'JAR', 'STAR', 'SPARK', 'ARK', 'JAR'],
  ['SUN', 'MOON', 'SUN', 'MOON', 'STAR', 'SUN', 'MOON', 'STAR'],
  ['BELL', 'SHELL', 'BELL', 'SHELL', 'SHELL', 'BELL', 'BELL', 'SHELL'],
  ['SHIP', 'LAMP', 'STAR', 'SHIP', 'LAMP', 'MOON', 'SHIP', 'LAMP'],
  ['CAR', 'CAT', 'JAR', 'HAT', 'STAR', 'BAT', 'ARK', 'SPARK'],
  ['BELL', 'SPARK', 'SHELL', 'ARK', 'LAMP', 'SHIP', 'MOON', 'SUN'],
];

export const SpeakOnBeatGame: React.FC<{
  muted: boolean;
  onScore: (pts: number) => void;
}> = ({ muted, onScore }) => {
  const [running, setRunning] = useState(false);
  const [bpm, setBpm] = useState<80 | 100 | 120>(95 as any);
  const [round, setRound] = useState(0); // 0..4
  const [boxIdx, setBoxIdx] = useState(0); // 0..7
  const [score, setScore] = useState(0);
  const [cue, setCue] = useState('Say the highlighted object name on every beat!');

  const gridWords = useMemo(() => ROUND_SETS[round % ROUND_SETS.length], [round]);
  const activeWord = gridWords[boxIdx];

  useEffect(() => {
    if (!running) return;
    const ms = Math.round(60000 / bpm);
    const id = window.setInterval(() => {
      setBoxIdx((prev) => {
        const next = (prev + 1) % 8;
        if (!muted) playBeatPulse(next % 4 === 0);
        if (next === 0) {
          setRound((r) => (r + 1) % ROUND_SETS.length);
        }
        return next;
      });
    }, ms);
    return () => clearInterval(id);
  }, [running, bpm, muted]);

  const registerHit = (spoken?: string) => {
    const match = !spoken || spoken.toUpperCase().includes(activeWord);
    if (match) {
      if (!muted) playSuccess();
      setScore((s) => s + 1);
      setCue(`★ "${activeWord}" ON BEAT! +5 XP`);
      onScore(5);
    } else {
      if (!muted) playClick();
      setCue(`Heard "${spoken}" — target was ${activeWord}`);
    }
  };

  return (
    <div className="border border-[var(--mz-border)] bg-[var(--mz-surface)] p-5 max-w-3xl mx-auto space-y-4 text-center">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
        <span className="font-bold text-[#F0CC66]">SAY THE WORD ON BEAT · ROUND {(round % 5) + 1}/5</span>
        <span className="text-[#4ECDC4] font-bold">SCORE: {score}</span>
      </div>
      <div className="text-xs font-mono opacity-80">{cue}</div>

      {/* 4×2 8-Box Grid */}
      <div className="grid grid-cols-4 gap-3 max-w-xl mx-auto">
        {gridWords.map((w, idx) => {
          const item = BEAT_ITEMS[w] || BEAT_ITEMS.STAR;
          const isActive = running && boxIdx === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => registerHit()}
              className={`aspect-square border-2 flex flex-col items-center justify-center gap-1 transition-transform bg-white/95 text-[#141218] ${
                isActive ? 'border-[#22c55e] ring-2 ring-[#22c55e] scale-105 shadow-lg' : 'border-[#141218]/60 opacity-90'
              }`}
            >
              {item.svg}
              <span className="font-mono text-[10px] font-extrabold tracking-wider">{item.word}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-center items-center gap-2">
        {([80, 100, 120] as const).map((b) => (
          <button
            key={b}
            onClick={() => setBpm(b)}
            className={`px-2 py-1 border font-mono text-[10px] ${bpm === b ? 'border-[#4ECDC4] text-[#4ECDC4] font-bold' : 'border-current/25 opacity-70'}`}
          >
            {b} BPM
          </button>
        ))}
        <button
          onClick={() => setRunning((r) => !r)}
          className="px-4 py-1.5 border border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-mono text-xs font-bold uppercase"
        >
          {running ? '■ STOP' : '▶ START BEAT'}
        </button>
        <SttMicButton onTranscript={(t) => registerHit(t)} className="h-8" />
        <button
          onClick={() => registerHit()}
          className="px-4 py-1.5 border border-[#22c55e] text-[#22c55e] font-mono text-xs font-bold uppercase"
        >
          TAP HIT ({activeWord})
        </button>
      </div>
    </div>
  );
};
