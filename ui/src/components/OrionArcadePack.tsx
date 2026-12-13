import React, { useState } from 'react';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { LanClassroomPanel } from './LanClassroomPanel';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playSuccess } from '../utils/sfx';

interface Props {
  isCream: boolean;
  onReward: (subject: 'bible' | 'egw' | 'jym' | 'botany' | 'astronomy', xp: number, label: string, unlockCard?: boolean) => void;
}

const DAILY_QUESTS = [
  { id: 'q_vesper', title: 'Read 1 Chapter in Vesper', reward: '+20 XP · Rare Card', subject: 'bible' as const },
  { id: 'q_astro', title: 'Spot 1 Constellation in Astro Almanac', reward: '+20 XP · Star Card', subject: 'astronomy' as const },
  { id: 'q_orion', title: 'Clear 1 Puzzle or Arcade Drill in Orion', reward: '+25 XP · Chest Bonus', subject: 'jym' as const },
];

const MORSE_DRILLS = [
  { code: '... --- ...', ans: 'SOS', hint: 'International distress signal' },
  { code: '.-. ..- - ....', ans: 'RUTH', hint: 'Book of loyalty in the Old Testament' },
  { code: '--- .-. .. --- -.', ans: 'ORION', hint: 'Winter constellation in Job 38:31' },
  { code: '-.-. .- -- .--.', ans: 'CAMP', hint: 'Pathfinder outdoor base' },
];

const BOTANY_TRIAGE = [
  { plant: 'Broadleaf Plantain (Plantago major)', kind: 'Medicinal' as const, clue: 'Parallel veins; draws out bee stings & blisters.' },
  { plant: 'Poison Hemlock (Conium maculatum)', kind: 'Toxic' as const, clue: 'Smooth hollow stem with purple blotches & musty odor.' },
  { plant: 'White Pine Needles (Pinus strobus)', kind: 'Edible' as const, clue: 'Soft bundles of 5 needles; rich Vitamin C winter tea.' },
  { plant: 'Foxglove (Digitalis purpurea)', kind: 'Toxic' as const, clue: 'Tall purple bell spikes containing cardiac glycosides.' },
  { plant: 'Yarrow (Achillea millefolium)', kind: 'Medicinal' as const, clue: 'Feathery leaves used as a rapid field hemostatic.' },
];

const TIMELINE_EVENTS = [
  { id: 'e1', year: -4004, label: 'Creation & Eden (Gen 1)' },
  { id: 'e2', year: -1446, label: 'Exodus & Mount Sinai (Exod 20)' },
  { id: 'e3', year: -1000, label: 'King David & Jerusalem (2 Sam 5)' },
  { id: 'e4', year: 31, label: 'Resurrection & Pentecost (Acts 2)' },
];

const FAMILY_QUIZ = [
  { q: 'Which star lies within 1° of Earth’s north rotational pole?', opts: ['Vega', 'Polaris', 'Sirius', 'Betelgeuse'], ans: 1, sub: 'astronomy' as const },
  { q: 'Which knot forms a non-slipping rescue loop that unties easily after heavy load?', opts: ['Granny Knot', 'Bowline', 'Overhand', 'Slip Knot'], ans: 1, sub: 'jym' as const },
  { q: 'How long should backcountry water be at a rolling boil to disinfect?', opts: ['10 sec', '1 min (3 min high alt)', '15 min', 'No boil needed'], ans: 1, sub: 'botany' as const },
  { q: 'Which prophet interpreted Nebuchadnezzar’s metallic statue dream?', opts: ['Jonah', 'Daniel', 'Amos', 'Hosea'], ans: 1, sub: 'bible' as const },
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

  // Timeline Sorter
  const [tlOrder, setTlOrder] = useState([TIMELINE_EVENTS[2], TIMELINE_EVENTS[0], TIMELINE_EVENTS[3], TIMELINE_EVENTS[1]]);
  const [tlMsg, setTlMsg] = useState('');

  // Co-op Family Quiz (2–4 players)
  const [quizIdx, setQuizIdx] = useState(0);
  const [activePlayer, setActivePlayer] = useState(0);
  const [scores, setScores] = useState([0, 0, 0, 0]);
  const [quizMsg, setQuizMsg] = useState('Player 1 — pick an answer!');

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
                setTlMsg('★ CHRONOLOGY PERFECT! +20 XP');
                onReward('bible', 20, 'Timeline Sorter', true);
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

      {/* Co-op / Pass-and-Play Family Quiz */}
      <div className={`border p-4 space-y-3 ${cardCls}`}>
        <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Co-op Family Trivia Night (4-Player Pass-and-Play)</span>
          <div className="flex gap-1.5 font-mono text-[10px]">
            {scores.map((sc, p) => (
              <button
                key={p}
                onClick={() => setActivePlayer(p)}
                className={`px-2 py-0.5 border font-bold ${activePlayer === p ? 'border-[#F0CC66] bg-[#F0CC66]/20 text-[#F0CC66]' : 'border-current/25 opacity-75'}`}
              >
                P{p + 1}: {sc}
              </button>
            ))}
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
