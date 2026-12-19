import React, { useState, useEffect } from 'react';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { LanClassroomPanel } from './LanClassroomPanel';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playSuccess } from '../utils/sfx';
import {
  MORSE_DRILLS_EXT as MORSE_DRILLS,
  BOTANY_TRIAGE_EXT as BOTANY_TRIAGE,
  TIMELINE_EVENTS_EXT as TIMELINE_EVENTS,
  FAMILY_QUIZ_EXT as FAMILY_QUIZ,
  BIBLE_BOOK_CANON,
  SURVIVAL_BLITZ_DRILLS,
} from '../utils/orionData';

interface Props {
  isCream: boolean;
  onReward: (subject: 'bible' | 'egw' | 'jym' | 'botany' | 'astronomy', xp: number, label: string, unlockCard?: boolean) => void;
}

const DAILY_QUESTS = [
  { id: 'q_vesper', title: 'Read 1 Chapter in Vesper', reward: '+20 XP · Rare Card', subject: 'bible' as const, checkKey: 'mazzaroth_vesper_last_read' },
  { id: 'q_astro', title: 'Spot 1 Constellation in Astro Almanac', reward: '+20 XP · Star Card', subject: 'astronomy' as const, checkKey: 'mazzaroth_sky_last_spot' },
  { id: 'q_orion', title: 'Clear 1 Puzzle or Arcade Drill in Orion', reward: '+25 XP · Chest Bonus', subject: 'jym' as const, checkKey: 'mazzaroth_orion_last_win' },
];

export const OrionArcadePack: React.FC<Props> = ({ isCream, onReward }) => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const [doneQuests, setDoneQuests] = usePersistedState<string[]>(`mazzaroth_quests_${todayKey}`, []);

  // Morse Dash
  const [morseIdx, setMorseIdx] = useState(0);
  const [morseGuess, setMorseGuess] = useState('');
  const [morseMsg, setMorseMsg] = useState('');

  // Botany Triage
  const [botIdx, setBotIdx] = useState(0);
  const [botMsg, setBotMsg] = useState('');

  // Timeline Sorter (random 5-era deal with endless shuffle)
  const dealTimeline = (seed: number) => {
    const pool = [...TIMELINE_EVENTS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = (i * 11 + seed * 7 + 3) % (i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 5);
  };
  const [tlSeed, setTlSeed] = useState(1);
  const [tlOrder, setTlOrder] = useState(() => dealTimeline(1));
  const [tlMsg, setTlMsg] = useState('');

  // Scripture Book Order Sprint (tap 5 shuffled Bible books in canonical Genesis → Revelation order)
  const dealCanonBooks = (seed: number) => {
    const pool = BIBLE_BOOK_CANON.map((name, idx) => ({ name, idx }));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = (i * 13 + seed * 5 + 2) % (i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 5);
  };
  const [canonSeed, setCanonSeed] = useState(1);
  const [canonPool, setCanonPool] = useState(() => dealCanonBooks(1));
  const [canonPicked, setCanonPicked] = useState<{ name: string; idx: number }[]>([]);
  const [canonMsg, setCanonMsg] = useState('');

  // Survival & Sanctuary Blitz (combo streak rapid decision drill)
  const [blitzIdx, setBlitzIdx] = useState(0);
  const [blitzStreak, setBlitzStreak] = useState(0);
  const [blitzMsg, setBlitzMsg] = useState('');

  // Co-op Family Quiz (2–4 players + 15s buzzer timer)
  const [quizIdx, setQuizIdx] = useState(0);
  const [activePlayer, setActivePlayer] = useState(0);
  const [scores, setScores] = useState([0, 0, 0, 0]);
  const [quizSec, setQuizSec] = useState(15);
  const [quizMsg, setQuizMsg] = useState('Player 1 — buzz in & answer!');
  useEffect(() => {
    if (quizSec <= 0) return;
    const t = window.setTimeout(() => setQuizSec((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [quizSec, quizIdx]);

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  const activeMorse = MORSE_DRILLS[morseIdx % MORSE_DRILLS.length];
  const activeBot = BOTANY_TRIAGE[botIdx % BOTANY_TRIAGE.length];
  const activeQuiz = FAMILY_QUIZ[quizIdx % FAMILY_QUIZ.length];

  return (
    <div className="space-y-4">
      {/* Daily Quest Board */}
      <div className={`border p-4 space-y-2.5 ${cardCls}`}>
        <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold uppercase text-[#F0CC66]">
            DAILY QUEST BOARD ({doneQuests.length}/{DAILY_QUESTS.length})
          </span>
          <span className="font-mono text-[10px] opacity-65">{todayKey}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {DAILY_QUESTS.map((q) => {
            const done = doneQuests.includes(q.id);
            return (
              <div key={q.id} className="p-3 border border-current/20 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-xs font-bold">{q.title}</div>
                  <div className="font-mono text-[10px] text-[#4ECDC4]">{q.reward}</div>
                </div>
                <button
                  disabled={done}
                  onClick={() => {
                    playSuccess();
                    setDoneQuests((p) => [...p, q.id]);
                    onReward(q.subject, 20, q.title, true);
                  }}
                  className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase disabled:opacity-45 ${btnCls}`}
                >
                  {done ? '★ CLAIMED' : 'CLAIM QUEST'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Rapid-Fire Mini-Games */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Morse Decoder Dash */}
        <div className={`border p-4 space-y-2.5 ${cardCls}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">Morse Decoder Dash</div>
          <div className="p-2.5 border border-current/20 text-center font-mono text-base font-bold tracking-widest">
            {activeMorse.code}
          </div>
          <div className="text-[11px] opacity-70">Hint: {activeMorse.hint}</div>
          <div className="flex gap-1.5">
            <input
              value={morseGuess}
              onChange={(e) => setMorseGuess(e.target.value.toUpperCase())}
              placeholder="Decoded word…"
              className="flex-1 px-2 py-1 border border-current/25 bg-transparent font-mono text-xs"
            />
            <button
              onClick={() => {
                if (morseGuess.trim() === activeMorse.ans) {
                  playSuccess();
                  setMorseMsg('★ CORRECT! +15 XP');
                  onReward('jym', 15, 'Morse Decoder Dash');
                  setMorseGuess('');
                  setMorseIdx((i) => i + 1);
                } else {
                  playClick();
                  setMorseMsg('Try again (check dots & dashes)');
                }
              }}
              className={`px-2.5 py-1 border font-mono text-[10px] font-bold ${btnCls}`}
            >
              CHECK
            </button>
          </div>
          {morseMsg && <div className="font-mono text-[10px] text-[#F0CC66]">{morseMsg}</div>}
        </div>

        {/* Botany Field Triage */}
        <div className={`border p-4 space-y-2.5 ${cardCls}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <div className="font-mono text-xs font-bold uppercase text-[#34d399]">Botany Field Triage</div>
          <div className="text-xs font-bold">{activeBot.plant}</div>
          <div className="text-[11px] opacity-80">{activeBot.clue}</div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['Edible', 'Medicinal', 'Toxic'] as const).map((k) => (
              <button
                key={k}
                onClick={() => {
                  if (k === activeBot.kind) {
                    playSuccess();
                    setBotMsg(`★ RIGHT (${k})! +15 XP`);
                    onReward('botany', 15, 'Botany Field Triage');
                    setBotIdx((i) => i + 1);
                  } else {
                    playClick();
                    setBotMsg(`Caution: Actually ${activeBot.kind}!`);
                  }
                }}
                className={`py-1.5 border font-mono text-[10px] font-bold uppercase ${btnCls}`}
              >
                {k}
              </button>
            ))}
          </div>
          {botMsg && <div className="font-mono text-[10px] text-[#F0CC66]">{botMsg}</div>}
        </div>

        {/* Timeline Sorter */}
        <div className={`border p-4 space-y-2.5 ${cardCls}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <div className="font-mono text-xs font-bold uppercase text-[#c084fc]">Timeline Sorter (Oldest → Newest)</div>
          <div className="space-y-1">
            {tlOrder.map((ev, idx) => (
              <div key={ev.id} className="px-2 py-1 border border-current/20 flex items-center justify-between text-[11px]">
                <span className="truncate">{idx + 1}. {ev.label}</span>
                <div className="flex gap-1 shrink-0">
                  <button
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...tlOrder];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      setTlOrder(next);
                      playClick();
                    }}
                    className="px-1.5 border border-current/25 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    disabled={idx === tlOrder.length - 1}
                    onClick={() => {
                      const next = [...tlOrder];
                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      setTlOrder(next);
                      playClick();
                    }}
                    className="px-1.5 border border-current/25 disabled:opacity-30"
                  >
                    ↓
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => {
              const sorted = tlOrder.every((e, i) => i === 0 || tlOrder[i - 1].year <= e.year);
              if (sorted) {
                playSuccess();
                setTlMsg('★ CHRONOLOGY PERFECT! +20 XP — Dealing next era set!');
                onReward('bible', 20, 'Timeline Sorter', true);
                const nextS = tlSeed + 1;
                setTlSeed(nextS);
                setTlOrder(dealTimeline(nextS));
              } else {
                playClick();
                setTlMsg('Not quite in order yet — adjust arrows!');
              }
            }}
            className={`w-full py-1 border font-mono text-[10px] font-bold uppercase ${btnCls}`}
          >
            VERIFY ORDER
          </button>
          {tlMsg && <div className="font-mono text-[10px] text-[#4ECDC4]">{tlMsg}</div>}
        </div>
      </div>

      {/* 2 Additional Endless Mini-Games: Bible Canon Sprint & Field Survival Blitz */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bible Canon Order Sprint */}
        <div className={`border p-4 space-y-2.5 ${cardCls}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Scripture Book Order Sprint</span>
            <button
              onClick={() => {
                const ns = canonSeed + 1;
                setCanonSeed(ns);
                setCanonPool(dealCanonBooks(ns));
                setCanonPicked([]);
                setCanonMsg('');
                playClick();
              }}
              className={`px-2 py-0.5 border font-mono text-[10px] font-bold ${btnCls}`}
            >
              NEW 5 BOOKS ↻
            </button>
          </div>
          <div className="text-[11px] opacity-75">Tap all 5 books in canonical Bible order (Genesis → Revelation):</div>
          <div className="min-h-[34px] p-2 border border-current/20 flex flex-wrap gap-1.5 items-center font-mono text-xs">
            {canonPicked.length ? canonPicked.map((b, i) => (
              <span key={b.name} className="px-2 py-0.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-bold">
                {i + 1}. {b.name}
              </span>
            )) : <span className="opacity-50 text-[11px]">Tap earliest book first…</span>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {canonPool.map((b) => {
              const used = canonPicked.some((p) => p.name === b.name);
              const expectedNext = [...canonPool].filter((x) => !canonPicked.some((p) => p.name === x.name)).sort((a, z) => a.idx - z.idx)[0];
              return (
                <button
                  key={b.name}
                  disabled={used}
                  onClick={() => {
                    if (expectedNext && b.idx === expectedNext.idx) {
                      playClick();
                      const next = [...canonPicked, b];
                      setCanonPicked(next);
                      setCanonMsg('');
                      if (next.length === canonPool.length) {
                        playSuccess();
                        setCanonMsg('★ CANON COMPLETE! +20 XP & Card Chance!');
                        onReward('bible', 20, 'Scripture Canon Sprint', true);
                      }
                    } else {
                      playClick();
                      setCanonMsg(`Wait — an earlier book comes before ${b.name}!`);
                    }
                  }}
                  className={`px-2.5 py-1 border font-mono text-xs font-bold disabled:opacity-30 ${btnCls}`}
                >
                  {b.name}
                </button>
              );
            })}
          </div>
          {canonMsg && <div className="font-mono text-[10px] text-[#4ECDC4]">{canonMsg}</div>}
        </div>

        {/* Field Survival & Sanctuary Decision Blitz */}
        <div className={`border p-4 space-y-2.5 ${cardCls}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          {(() => {
            const drill = SURVIVAL_BLITZ_DRILLS[blitzIdx % SURVIVAL_BLITZ_DRILLS.length];
            return (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase text-[#6FE0A4]">Pathfinder Survival Blitz</span>
                  <span className="font-mono text-[10px] text-[#F0CC66] font-bold">STREAK: {blitzStreak}×</span>
                </div>
                <div className="text-xs font-bold leading-snug">{drill.scenario}</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {drill.opts.map((opt, idx) => (
                    <button
                      key={opt}
                      onClick={() => {
                        if (idx === drill.ans) {
                          playSuccess();
                          const nextSt = blitzStreak + 1;
                          setBlitzStreak(nextSt);
                          const bonus = 15 + Math.min(15, nextSt * 3);
                          setBlitzMsg(`★ SAFE DECISION! +${bonus} XP (${nextSt}× combo)`);
                          onReward(drill.sub, bonus, 'Survival Blitz', nextSt % 3 === 0);
                          setBlitzIdx((i) => i + 1);
                        } else {
                          playClick();
                          setBlitzStreak(0);
                          setBlitzMsg('Hazard! Check protocol and try again.');
                        }
                      }}
                      className={`p-2 border font-mono text-[10.5px] font-bold text-left ${btnCls}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {blitzMsg && <div className="font-mono text-[10px] text-[#F0CC66]">{blitzMsg}</div>}
              </>
            );
          })()}
        </div>
      </div>

      {/* Co-op / Pass-and-Play Family Quiz */}
      <div className={`border p-4 space-y-3 ${cardCls}`}>
        <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Co-op Family Trivia Buzzer ({quizSec}s)</span>
          <div className="flex gap-1.5 font-mono text-[10px]">
            {scores.map((sc, p) => {
              const pColors = ['border-[#F0CC66] text-[#F0CC66]', 'border-[#4ECDC4] text-[#4ECDC4]', 'border-[#c084fc] text-[#c084fc]', 'border-[#6FE0A4] text-[#6FE0A4]'];
              return (
                <button
                  key={p}
                  onClick={() => { setActivePlayer(p); playClick(); setQuizSec(15); }}
                  className={`px-2.5 py-1 border font-bold ${activePlayer === p ? `${pColors[p]} bg-white/10 scale-105` : 'border-current/25 opacity-75'}`}
                >
                  P{p + 1} BUZZ ({sc})
                </button>
              );
            })}
          </div>
        </div>
        <div className="text-sm font-bold">{activeQuiz.q}</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {activeQuiz.opts.map((opt, idx) => (
            <button
              key={opt}
              onClick={() => {
                if (idx === activeQuiz.ans) {
                  playSuccess();
                  setScores((s) => s.map((v, i) => (i === activePlayer ? v + 10 : v)));
                  onReward(activeQuiz.sub, 10, `Family Quiz P${activePlayer + 1}`);
                  setQuizMsg(`★ Player ${activePlayer + 1} scored +10! Next: Player ${((activePlayer + 1) % 4) + 1}`);
                } else {
                  playClick();
                  setQuizMsg(`Missed! Correct: ${activeQuiz.opts[activeQuiz.ans]}. Next: Player ${((activePlayer + 1) % 4) + 1}`);
                }
                setActivePlayer((p) => (p + 1) % 4);
                setQuizIdx((q) => q + 1);
              }}
              className={`px-3 py-2 border font-mono text-xs font-bold ${btnCls}`}
            >
              {opt}
            </button>
          ))}
        </div>
        <div className="font-mono text-[11px] opacity-80">{quizMsg}</div>
      </div>

      {/* Synchronized LAN Classroom Quiz Mode */}
      <LanClassroomPanel isCream={isCream} />
    </div>
  );
};
