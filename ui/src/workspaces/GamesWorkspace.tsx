import React, { useEffect, useMemo, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { usePersistedState } from '../hooks/usePersistedState';
import { awardHabitsXp } from '../utils/habitsReward';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

type GameTab = 'crossword' | 'speedread' | 'beat' | 'armory' | 'more';
type Difficulty = 'easy' | 'medium' | 'hard' | 'extreme';
type Subject = 'bible' | 'egw' | 'jym' | 'botany' | 'astronomy';

const SUBJECTS: { id: Subject; label: string }[] = [
  { id: 'bible', label: 'Bible' },
  { id: 'egw', label: 'EGW' },
  { id: 'jym', label: 'JYM' },
  { id: 'botany', label: 'Botany' },
  { id: 'astronomy', label: 'Astronomy' },
];

const DIFFICULTY_WPM: Record<Difficulty, number> = {
  easy: 140,
  medium: 220,
  hard: 320,
  extreme: 420,
};

interface SpeedPassage {
  id: string;
  subject: Subject;
  difficulty: Difficulty;
  title: string;
  text: string;
}

const SPEED_PASSAGES: SpeedPassage[] = [
  { id: 'sp-bib-e', subject: 'bible', difficulty: 'easy', title: 'Psalm 23 · The Shepherd', text: 'The Lord is my shepherd I shall not want He makes me lie down in green pastures He leads me beside still waters He restores my soul' },
  { id: 'sp-bib-m', subject: 'bible', difficulty: 'medium', title: 'Genesis 1 · Creation Light', text: 'In the beginning God created the heavens and the earth And God said Let there be light and there was light And God saw that the light was good and separated light from darkness' },
  { id: 'sp-bib-h', subject: 'bible', difficulty: 'hard', title: 'Isaiah 40 · Wings Like Eagles', text: 'Do you not know Have you not heard The everlasting God the Lord the Creator of the ends of the earth neither faints nor is weary Those who wait on the Lord shall renew their strength' },
  { id: 'sp-bib-x', subject: 'bible', difficulty: 'extreme', title: 'Revelation 21 · New Jerusalem', text: 'Now I saw a new heaven and a new earth for the first heaven and the first earth had passed away And God will wipe away every tear from their eyes there shall be no more death nor sorrow' },
  { id: 'sp-egw-e', subject: 'egw', difficulty: 'easy', title: 'Steps to Christ · Nature Speaks', text: 'Nature and revelation alike testify of Gods love Our Father in heaven is the source of life of wisdom and of joy Look at the wonderful and beautiful things of nature' },
  { id: 'sp-egw-m', subject: 'egw', difficulty: 'medium', title: 'Desire of Ages · Peace Be Still', text: 'The tempestuous sea heard the voice of its Creator The winds were hushed and the billows sank to rest Peace be still was spoken to the storm and to every troubled heart' },
  { id: 'sp-jym-e', subject: 'jym', difficulty: 'easy', title: 'Pathfinder · Compass Craft', text: 'Hold the compass level away from metal Turn the bezel until the orienting arrow aligns with the red north needle Follow your bearing steadily across ridges' },
  { id: 'sp-jym-h', subject: 'jym', difficulty: 'hard', title: 'Pathfinder · Hypothermia Care', text: 'Prevent further heat loss by moving the casualty out of wind and rain Replace wet garments with dry insulating wool layers and warm the core gradually without rubbing extremities' },
  { id: 'sp-bot-m', subject: 'botany', difficulty: 'medium', title: 'Herbarium · Yarrow & Plantain', text: 'Broadleaf plantain grows along compacted trails and soothes insect stings while feathery yarrow leaves assist minor field cuts Always inspect stems before harvesting' },
  { id: 'sp-ast-e', subject: 'astronomy', difficulty: 'easy', title: 'Astrolabe · Finding Polaris', text: 'Locate the Big Dipper in the northern sky Follow the two pointer stars at the front edge of the bowl five times their spacing to reach Polaris the North Star' },
  { id: 'sp-ast-x', subject: 'astronomy', difficulty: 'extreme', title: 'Astrolabe · Sidereal Time', text: 'Local sidereal time measures the right ascension currently crossing your local meridian allowing offline navigators to compute exact star altitude and azimuth without satellites' },
];

interface CrosswordChallenge {
  id: string;
  subject: Subject;
  difficulty: Difficulty;
  title: string;
  solution: Record<string, string>;
  clues: string[];
}

const CROSSWORDS: CrosswordChallenge[] = [
  {
    id: 'cw-bib-e',
    subject: 'bible',
    difficulty: 'easy',
    title: 'Creation & Noah',
    solution: { '0,0': 'S', '0,1': 'T', '0,2': 'A', '0,3': 'R', '0,4': 'S', '1,2': 'R', '2,2': 'K', '3,0': 'L', '3,1': 'I', '3,2': 'G', '3,3': 'H', '3,4': 'T' },
    clues: ['Across 1 (Row 1): Heavenly bodies made on Day 4 (5)', 'Across 2 (Row 4): "Let there be ___" — Gen 1:3 (5)', 'Down 1 (Col 3): Noah’s wooden vessel (3)'],
  },
  {
    id: 'cw-bib-h',
    subject: 'bible',
    difficulty: 'hard',
    title: 'Prophets & Kings',
    solution: { '0,0': 'D', '0,1': 'A', '0,2': 'V', '0,3': 'I', '0,4': 'D', '1,0': 'A', '2,0': 'N', '3,0': 'I', '4,0': 'E', '4,1': 'L' },
    clues: ['Across 1 (Row 1): Shepherd king of Israel (5)', 'Down 1 (Col 1, 5 rows + L): Prophet in Babylon’s lions’ den (6 — D A N I E L)'],
  },
  {
    id: 'cw-egw-m',
    subject: 'egw',
    difficulty: 'medium',
    title: 'Conflict & Grace',
    solution: { '0,0': 'G', '0,1': 'R', '0,2': 'A', '0,3': 'C', '0,4': 'E', '1,2': 'G', '2,2': 'E', '3,2': 'S', '4,0': 'P', '4,1': 'E', '4,2': 'A', '4,3': 'C', '4,4': 'E' },
    clues: ['Across 1 (Row 1): Unmerited favor of God (5)', 'Across 2 (Row 5): Calmness of heart (5)', 'Down 1 (Col 3): Desire of ___ (4)'],
  },
  {
    id: 'cw-jym-e',
    subject: 'jym',
    difficulty: 'easy',
    title: 'Camp & Trail',
    solution: { '0,0': 'K', '0,1': 'N', '0,2': 'O', '0,3': 'T', '0,4': 'S', '1,1': 'O', '2,1': 'R', '3,1': 'T', '4,1': 'H' },
    clues: ['Across 1 (Row 1): Bowline and Clove Hitch are ___ (5)', 'Down 1 (Col 2): Direction of Polaris (5)'],
  },
  {
    id: 'cw-bot-m',
    subject: 'botany',
    difficulty: 'medium',
    title: 'Wild Flora',
    solution: { '0,0': 'P', '0,1': 'I', '0,2': 'N', '0,3': 'E', '1,0': 'L', '2,0': 'A', '3,0': 'N', '4,0': 'T' },
    clues: ['Across 1 (Row 1): Evergreen tree rich in needle Vitamin C (4)', 'Down 1 (Col 1): Living botanical organism (5)'],
  },
  {
    id: 'cw-ast-x',
    subject: 'astronomy',
    difficulty: 'extreme',
    title: 'Celestial Sphere',
    solution: { '0,0': 'O', '0,1': 'R', '0,2': 'I', '0,3': 'O', '0,4': 'N', '1,0': 'R', '2,0': 'B', '3,0': 'I', '4,0': 'T' },
    clues: ['Across 1 (Row 1): Winter constellation of Job 38:31 (5)', 'Down 1 (Col 1): Elliptical path of a planet (5)'],
  },
];

const ARMORY_GEAR = [
  { id: 'tunic_sage', slot: 'Tunic', name: 'Pathfinder Sage Tunic', cost: 40, color: '#34d399' },
  { id: 'tunic_royal', slot: 'Tunic', name: 'Royal Sapphire Cloak', cost: 90, color: '#60a5fa' },
  { id: 'shield_faith', slot: 'Shield', name: 'Shield of Faith (Brass)', cost: 75, color: '#facc15' },
  { id: 'shield_star', slot: 'Shield', name: 'Astrolabe Star Buckler', cost: 130, color: '#4ecdc4' },
  { id: 'helm_bronze', slot: 'Helm', name: 'Helmet of Salvation', cost: 110, color: '#f59e0b' },
  { id: 'lantern_gold', slot: 'Companion', name: 'Shepherd Brass Lantern', cost: 60, color: '#fde047' },
];

export const GamesWorkspace: React.FC = () => {
  const { theme } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<GameTab>('crossword');
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [subject, setSubject] = useState<Subject | 'all'>('all');

  const [subjectScores, setSubjectScores] = usePersistedState<Record<Subject, number>>('mazzaroth_subject_scores', {
    bible: 0, egw: 0, jym: 0, botany: 0, astronomy: 0,
  });

  const recordSubjectXp = (sub: Subject, pts: number, reason: string) => {
    awardHabitsXp(pts, Math.ceil(pts / 2), reason);
    setSubjectScores((prev) => ({ ...prev, [sub]: (prev[sub] || 0) + pts }));
    setXpBalance((x) => x + pts);
  };

  // Crossword filtered pool
  const filteredCrosswords = useMemo(
    () => CROSSWORDS.filter((c) => (difficulty === 'all' || c.difficulty === difficulty) && (subject === 'all' || c.subject === subject)),
    [difficulty, subject]
  );
  const [cwIdx, setCwIdx] = useState(0);
  const activeCw = filteredCrosswords[cwIdx % Math.max(1, filteredCrosswords.length)] || CROSSWORDS[0];
  const [cwGrid, setCwGrid] = useState<Record<string, string>>({});
  const [cwSolved, setCwSolved] = useState(false);

  // Speed Reader filtered pool
  const filteredPassages = useMemo(
    () => SPEED_PASSAGES.filter((p) => (difficulty === 'all' || p.difficulty === difficulty) && (subject === 'all' || p.subject === subject)),
    [difficulty, subject]
  );
  const [passageIdx, setPassageIdx] = useState(0);
  const activePassage = filteredPassages[passageIdx % Math.max(1, filteredPassages.length)] || SPEED_PASSAGES[0];
  const [wpm, setWpm] = useState(160);
  const [autoRamp, setAutoRamp] = useState(true);
  const [rsvpRunning, setRsvpRunning] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const words = activePassage.text.split(/\s+/);

  useEffect(() => {
    if (difficulty !== 'all') setWpm(DIFFICULTY_WPM[difficulty]);
  }, [difficulty]);

  useEffect(() => {
    if (!rsvpRunning) return;
    const ms = Math.max(85, Math.round(60000 / wpm));
    const id = window.setTimeout(() => {
      if (wordIdx + 1 >= words.length) {
        setRsvpRunning(false);
        playSuccess();
        recordSubjectXp(activePassage.subject, 20, `Speed Reader (${activePassage.subject})`);
      } else {
        setWordIdx((w) => w + 1);
        if (autoRamp && wordIdx % 4 === 3) setWpm((cur) => Math.min(500, cur + 15));
      }
    }, ms);
    return () => clearTimeout(id);
  }, [rsvpRunning, wordIdx, wpm, autoRamp, words.length]);

  // Speak to the Beat
  const [beatActive, setBeatActive] = useState(false);
  const [beatStep, setBeatStep] = useState(0);
  const [beatScore, setBeatScore] = useState(0);
  const [beatCue, setBeatCue] = useState('PRESS PLAY & SPEAK / TAP ON BEAT 4!');
  const BEAT_WORDS = ['FAITH', 'HOPE', 'LOVE', 'PEACE', 'LIGHT', 'STAR', 'TRUTH', 'JOY'];

  useEffect(() => {
    if (!beatActive) return;
    const id = window.setInterval(() => setBeatStep((s) => (s + 1) % 4), 550);
    return () => clearInterval(id);
  }, [beatActive]);

  // Armory
  const [ownedGear, setOwnedGear] = usePersistedState<string[]>('mazzaroth_orion_owned_gear', []);
  const [equippedGear, setEquippedGear] = usePersistedState<Record<string, string>>('mazzaroth_orion_equipped', {});
  const [xpBalance, setXpBalance] = useState<number>(() => {
    try { return Number(localStorage.getItem('mazzaroth_xp') || '120'); } catch { return 120; }
  });

  const buyOrEquip = (item: typeof ARMORY_GEAR[number]) => {
    if (ownedGear.includes(item.id)) {
      playToggle();
      setEquippedGear((p) => ({ ...p, [item.slot]: item.id }));
      return;
    }
    if (xpBalance < item.cost) return;
    playSuccess();
    const nextXp = xpBalance - item.cost;
    setXpBalance(nextXp);
    try { localStorage.setItem('mazzaroth_xp', String(nextXp)); } catch {}
    setOwnedGear((p) => [...p, item.id]);
    setEquippedGear((p) => ({ ...p, [item.slot]: item.id }));
  };

  const cardCls = isCream
    ? 'bg-[#EFE1C6]/85 border-[#2B241C]/25 text-[#221C16]'
    : 'bg-[#18161E]/85 border-[#EBE4D6]/20 text-[#F2ECE1]';
  const btnCls = isCream
    ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10'
    : 'border-[#EBE4D6]/25 hover:bg-white/10';

  const checkCrossword = () => {
    const ok = Object.entries(activeCw.solution).every(([k, v]) => (cwGrid[k] || '').toUpperCase() === v);
    if (ok && !cwSolved) {
      setCwSolved(true);
      playSuccess();
      const mult = activeCw.difficulty === 'extreme' ? 60 : activeCw.difficulty === 'hard' ? 45 : activeCw.difficulty === 'medium' ? 35 : 25;
      recordSubjectXp(activeCw.subject, mult, `Crossword (${activeCw.title})`);
    } else {
      playClick();
    }
  };

  const equippedTunic = ARMORY_GEAR.find((g) => g.id === equippedGear.Tunic)?.color || '#64748b';
  const equippedShield = ARMORY_GEAR.find((g) => g.id === equippedGear.Shield)?.color;
  const equippedHelm = ARMORY_GEAR.find((g) => g.id === equippedGear.Helm)?.color;
  const equippedLantern = ARMORY_GEAR.find((g) => g.id === equippedGear.Companion)?.color;

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-3 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['crossword', '01 · CROSSWORD'],
            ['speedread', '02 · SPEED READER'],
            ['beat', '03 · SPEAK TO BEAT'],
            ['armory', '04 · HERO ARMORY'],
            ['more', '05 · SUBJECT SCORES'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => { playClick(); setTab(id); }}
              className={`px-3 py-1.5 border font-mono text-[11px] font-bold uppercase ${
                tab === id
                  ? isCream ? 'bg-[#2B241C] text-[#EFE1C6] border-[#2B241C]' : 'bg-[#F0CC66] text-[#141218] border-[#F0CC66]'
                  : btnCls
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          <select
            value={difficulty}
            onChange={(e) => { setDifficulty(e.target.value as any); setCwIdx(0); setPassageIdx(0); setCwGrid({}); setCwSolved(false); }}
            className="px-2 py-1 border border-current/25 bg-transparent uppercase"
          >
            <option value="all">DIFFICULTY: ALL</option>
            <option value="easy">EASY</option>
            <option value="medium">MEDIUM</option>
            <option value="hard">HARD</option>
            <option value="extreme">EXTREME</option>
          </select>
          <select
            value={subject}
            onChange={(e) => { setSubject(e.target.value as any); setCwIdx(0); setPassageIdx(0); setCwGrid({}); setCwSolved(false); }}
            className="px-2 py-1 border border-current/25 bg-transparent uppercase"
          >
            <option value="all">SUBJECT: ALL</option>
            {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.label.toUpperCase()}</option>)}
          </select>
          <span className="font-bold px-2.5 py-1 border border-[#F0CC66]/50 text-[#F0CC66]">XP: {xpBalance}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'crossword' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-6 border p-5 flex flex-col items-center gap-4 ${cardCls}`}>
              <div className="w-full flex items-center justify-between text-xs font-mono">
                <span className="font-bold uppercase">{activeCw.title} ({activeCw.subject} · {activeCw.difficulty})</span>
                <button
                  onClick={() => { setCwIdx((i) => i + 1); setCwGrid({}); setCwSolved(false); }}
                  className={`px-2 py-0.5 border text-[10px] ${btnCls}`}
                >
                  NEXT PUZZLE →
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: 25 }, (_, i) => {
                  const r = Math.floor(i / 5);
                  const c = i % 5;
                  const key = `${r},${c}`;
                  const active = key in activeCw.solution;
                  return active ? (
                    <input
                      key={key}
                      maxLength={1}
                      value={cwGrid[key] || ''}
                      onChange={(e) => setCwGrid((p) => ({ ...p, [key]: e.target.value.toUpperCase() }))}
                      className="w-11 h-11 text-center font-mono text-lg font-bold uppercase border border-current/40 bg-transparent"
                    />
                  ) : (
                    <div key={key} className="w-11 h-11 bg-current/15" />
                  );
                })}
              </div>
              <button onClick={checkCrossword} className={`px-4 py-2 border font-mono text-xs font-bold uppercase ${btnCls}`}>
                {cwSolved ? '✓ SOLVED!' : 'CHECK ANSWERS'}
              </button>
            </div>
            <div className={`lg:col-span-6 border p-5 space-y-3 ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase">Clues</div>
              <div className="text-xs space-y-2">
                {activeCw.clues.map((c) => <div key={c}>{c}</div>)}
              </div>
            </div>
          </div>
        )}

        {tab === 'speedread' && (
          <div className={`border p-6 max-w-3xl mx-auto space-y-5 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                value={passageIdx % Math.max(1, filteredPassages.length)}
                onChange={(e) => { setPassageIdx(Number(e.target.value)); setWordIdx(0); setRsvpRunning(false); }}
                className="px-3 py-1.5 border border-current/25 bg-transparent font-mono text-xs"
              >
                {(filteredPassages.length ? filteredPassages : SPEED_PASSAGES).map((p, i) => (
                  <option key={p.id} value={i}>[{p.subject.toUpperCase()} · {p.difficulty.toUpperCase()}] {p.title}</option>
                ))}
              </select>
              <label className="flex items-center gap-2 font-mono text-xs">
                <span>{wpm} WPM</span>
                <input type="range" min={100} max={500} step={20} value={wpm} onChange={(e) => setWpm(Number(e.target.value))} />
              </label>
              <label className="flex items-center gap-1.5 font-mono text-[11px]">
                <input type="checkbox" checked={autoRamp} onChange={(e) => setAutoRamp(e.target.checked)} />
                Auto-Accelerate
              </label>
            </div>
            <div className="h-44 border border-current/20 flex items-center justify-center">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight">{words[wordIdx] || 'DONE'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs opacity-65">Word {Math.min(wordIdx + 1, words.length)} / {words.length}</span>
              <div className="flex gap-2">
                <button onClick={() => { setWordIdx(0); setRsvpRunning(false); }} className={`px-3 py-1.5 border font-mono text-xs ${btnCls}`}>RESET</button>
                <button onClick={() => setRsvpRunning((r) => !r)} className={`px-4 py-1.5 border font-mono text-xs font-bold ${btnCls}`}>
                  {rsvpRunning ? 'PAUSE' : '▶ START'}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'beat' && (
          <div className={`border p-6 max-w-3xl mx-auto space-y-5 text-center ${cardCls}`}>
            <div className="font-mono text-xs uppercase opacity-75">{beatCue}</div>
            <div className="flex justify-center gap-4">
              {[0, 1, 2, 3].map((b) => (
                <div
                  key={b}
                  className={`w-14 h-14 rounded-full border-2 flex items-center justify-center font-mono font-bold transition-transform ${
                    beatActive && beatStep === b
                      ? b === 3 ? 'scale-125 bg-[#F0CC66] text-[#141218] border-[#F0CC66]' : 'scale-110 bg-[#4ECDC4]/30 border-[#4ECDC4]'
                      : 'border-current/25 opacity-50'
                  }`}
                >
                  {b === 3 ? 'SPEAK' : b + 1}
                </div>
              ))}
            </div>
            <div className="text-3xl font-extrabold tracking-wider">"{BEAT_WORDS[beatScore % BEAT_WORDS.length]}"</div>
            <div className="flex justify-center gap-3">
              <button onClick={() => setBeatActive((a) => !a)} className={`px-4 py-2 border font-mono text-xs font-bold ${btnCls}`}>
                {beatActive ? '■ STOP METRONOME' : '▶ START BEAT'}
              </button>
              <button
                onClick={() => {
                  if (beatActive && beatStep >= 2) {
                    playSuccess();
                    setBeatScore((s) => s + 1);
                    setBeatCue('★ ON BEAT! +5 XP');
                    recordSubjectXp(subject === 'all' ? 'bible' : subject, 5, 'Speak to Beat');
                  } else {
                    playClick();
                    setBeatCue('WAIT FOR BEAT 4 (GOLD)!');
                  }
                }}
                className={`px-5 py-2 border font-mono text-xs font-bold ${btnCls}`}
              >
                TAP / SPEAK HIT ({beatScore})
              </button>
            </div>
          </div>
        )}

        {tab === 'armory' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-4 border p-5 flex flex-col items-center justify-center gap-3 ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase">Mazzaroth Hero Avatar</div>
              <svg viewBox="0 0 120 140" className="w-36 h-44">
                <circle cx="60" cy="36" r="16" fill="#f3d2b3" />
                {equippedHelm && <path d="M42 34 C42 16 78 16 78 34 Z" fill={equippedHelm} />}
                <rect x="42" y="54" width="36" height="44" rx="8" fill={equippedTunic} />
                <rect x="46" y="98" width="11" height="28" rx="3" fill="#334155" />
                <rect x="63" y="98" width="11" height="28" rx="3" fill="#334155" />
                {equippedShield && <circle cx="30" cy="76" r="14" fill={equippedShield} stroke="#141218" strokeWidth="2" />}
                {equippedLantern && <circle cx="94" cy="74" r="9" fill={equippedLantern} />}
              </svg>
              <div className="text-xs font-mono opacity-75">Earn XP across subjects to unlock gear!</div>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ARMORY_GEAR.map((g) => {
                const owned = ownedGear.includes(g.id);
                const equipped = equippedGear[g.slot] === g.id;
                return (
                  <div key={g.id} className={`border p-4 flex items-center justify-between gap-3 ${cardCls}`}>
                    <div>
                      <div className="font-mono text-[10px] uppercase opacity-65">{g.slot}</div>
                      <div className="text-sm font-bold">{g.name}</div>
                      <div className="font-mono text-xs text-[#F0CC66]">{owned ? 'UNLOCKED' : `${g.cost} XP`}</div>
                    </div>
                    <button
                      onClick={() => buyOrEquip(g)}
                      disabled={!owned && xpBalance < g.cost}
                      className={`px-3 py-1.5 border font-mono text-[11px] font-bold uppercase disabled:opacity-40 ${btnCls}`}
                    >
                      {equipped ? 'EQUIPPED' : owned ? 'EQUIP' : 'UNLOCK'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'more' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`border p-5 space-y-3 ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Offline Subject Mastery Telemetry</div>
              <p className="text-xs opacity-75">Tracks which databases kids earn the most points in to tailor future challenges.</p>
              <div className="space-y-2.5 pt-2">
                {SUBJECTS.map((s) => {
                  const pts = subjectScores[s.id] || 0;
                  const maxPts = Math.max(50, ...Object.values(subjectScores));
                  return (
                    <div key={s.id} className="space-y-1 font-mono text-xs">
                      <div className="flex justify-between">
                        <span>{s.label}</span>
                        <span className="font-bold">{pts} XP</span>
                      </div>
                      <div className="h-2 border border-current/20 bg-black/20">
                        <div className="h-full bg-[#4ECDC4]" style={{ width: `${Math.min(100, (pts / maxPts) * 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className={`border p-5 space-y-3 ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">Upcoming Mini-Game Slots</div>
              <div className="text-xs space-y-2 opacity-85">
                <div><strong>Verse Scramble:</strong> Order shuffled verses filtered by Bible / EGW.</div>
                <div><strong>Star-Hopper Memory:</strong> Match constellations by hemisphere.</div>
                <div><strong>Knot Speed-Tie:</strong> Identify JYM pioneering knots under timer.</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GamesWorkspace;
