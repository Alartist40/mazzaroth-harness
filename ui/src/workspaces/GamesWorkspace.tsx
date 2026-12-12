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

const DIFFICULTY_WPM: Record<Difficulty, number> = { easy: 140, medium: 220, hard: 320, extreme: 420 };
const DIFFICULTY_GRID: Record<Difficulty, { size: number; maxWords: number }> = {
  easy: { size: 5, maxWords: 4 },
  medium: { size: 7, maxWords: 6 },
  hard: { size: 9, maxWords: 8 },
  extreme: { size: 11, maxWords: 12 },
};

interface WordClue { word: string; clue: string }

const WORD_BANKS: Record<Subject, WordClue[]> = {
  bible: [
    { word: 'STARS', clue: 'Heavenly lights made on Day 4 (Gen 1:16)' },
    { word: 'LIGHT', clue: 'Created first on Day 1 (Gen 1:3)' },
    { word: 'ARK', clue: 'Noah’s vessel (Gen 6)' },
    { word: 'DAVID', clue: 'Shepherd king who wrote Psalms' },
    { word: 'DANIEL', clue: 'Prophet delivered from lions’ den' },
    { word: 'MOSES', clue: 'Led Israel out of Egypt' },
    { word: 'SINAI', clue: 'Mountain where Ten Commandments were given' },
    { word: 'GRACE', clue: 'Unmerited favor of God' },
    { word: 'PSALMS', clue: 'Book of 150 sacred songs' },
    { word: 'FAITH', clue: 'Substance of things hoped for (Heb 11:1)' },
    { word: 'TRUTH', clue: 'Thy word is ___ (John 17:17)' },
    { word: 'JORDAN', clue: 'River crossed into Canaan' },
    { word: 'GIDEON', clue: 'Judge with 300 men and trumpets' },
    { word: 'SOLOMON', clue: 'Builder of the Jerusalem Temple' },
    { word: 'OLIVE', clue: 'Leaf brought back by Noah’s dove' },
  ],
  egw: [
    { word: 'GRACE', clue: 'God’s Amazing ___ (devotional title)' },
    { word: 'PEACE', clue: 'Spoken to the Galilean storm' },
    { word: 'PRAYER', clue: 'Opening the heart to God as to a friend' },
    { word: 'HOPE', clue: 'Anchor of the soul' },
    { word: 'CHRIST', clue: 'Desire of Ages central theme' },
    { word: 'STEPS', clue: '___ to Christ' },
    { word: 'LIGHT', clue: 'Reflected from the Sun of Righteousness' },
    { word: 'HEART', clue: 'From the ___ (devotional)' },
    { word: 'TRUST', clue: 'Confidence in our Father’s care' },
    { word: 'CROWN', clue: 'Reward of the faithful' },
    { word: 'ANGEL', clue: 'Ministering spirit sent forth' },
    { word: 'SERVE', clue: 'True greatness in Christ’s kingdom' },
    { word: 'VISION', clue: 'Prophetic gift in the remnant church' },
  ],
  jym: [
    { word: 'KNOTS', clue: 'Bowline and Clove Hitch are ___' },
    { word: 'NORTH', clue: 'Direction indicated by compass needle' },
    { word: 'TRAIL', clue: 'Marked backcountry path' },
    { word: 'CAMP', clue: 'Outdoor base with tent and fire' },
    { word: 'MORSE', clue: 'Dot-and-dash signal code' },
    { word: 'FIRST', clue: '___ Aid: emergency care in the field' },
    { word: 'SHELTER', clue: 'Protects from wind, rain, and cold' },
    { word: 'WATER', clue: 'Boil 1 minute before drinking' },
    { word: 'SIGNAL', clue: 'Mirror flash or whistle blast' },
    { word: 'SPLINT', clue: 'Immobilizes an injured limb' },
    { word: 'TENT', clue: 'Canvas or nylon sleeping shelter' },
    { word: 'HITCH', clue: 'Taut-line ___ secures guylines' },
  ],
  botany: [
    { word: 'PINE', clue: 'Evergreen needles rich in Vitamin C' },
    { word: 'PLANT', clue: 'Living photosynthetic organism' },
    { word: 'YARROW', clue: 'Feathery-leaf hemostatic field herb' },
    { word: 'CLOVER', clue: 'Three-leaf meadow nitrogen-fixer' },
    { word: 'LEAF', clue: 'Primary site of photosynthesis' },
    { word: 'ROOT', clue: 'Absorbs water and anchors soil' },
    { word: 'SEED', clue: 'Embryonic plant in protective coat' },
    { word: 'HERB', clue: 'Non-woody medicinal or culinary plant' },
    { word: 'BARK', clue: 'Protective outer layer of a tree' },
    { word: 'FLOWER', clue: 'Reproductive bloom of angiosperms' },
    { word: 'FERN', clue: 'Spore-bearing woodland frond' },
    { word: 'MOSS', clue: 'Soft non-vascular cushion plant' },
  ],
  astronomy: [
    { word: 'ORION', clue: 'Winter constellation of Job 38:31' },
    { word: 'ORBIT', clue: 'Elliptical path around a star' },
    { word: 'VEGA', clue: 'Brightest star in Lyra' },
    { word: 'STAR', clue: 'Luminous plasma sphere' },
    { word: 'MOON', clue: 'Earth’s natural satellite' },
    { word: 'COMET', clue: 'Icy body with glowing tail' },
    { word: 'SOLAR', clue: 'Relating to the Sun' },
    { word: 'ZENITH', clue: 'Point directly overhead (90° Alt)' },
    { word: 'POLARIS', clue: 'The North Star in Ursa Minor' },
    { word: 'LYRA', clue: 'Harp constellation beside Cygnus' },
    { word: 'ECLIPSE', clue: 'Alignment casting shadow on Moon or Earth' },
    { word: 'SATURN', clue: 'Ringed gas giant' },
  ],
};

interface PlacedWord {
  num: number;
  dir: 'across' | 'down';
  row: number;
  col: number;
  word: string;
  clue: string;
}

function buildCrossword(size: number, maxWords: number, bank: WordClue[], seed: number) {
  const grid: (string | null)[][] = Array.from({ length: size }, () => Array(size).fill(null));
  const pool = [...bank]
    .filter((w) => w.word.length <= size)
    .sort((a, b) => {
      const ha = ((a.word.charCodeAt(0) * 31 + seed * 17) % 97) - ((b.word.charCodeAt(0) * 31 + seed * 17) % 97);
      return ha !== 0 ? ha : b.word.length - a.word.length;
    });

  const placed: Omit<PlacedWord, 'num'>[] = [];
  if (!pool.length) return { size, solution: {} as Record<string, string>, numbers: {} as Record<string, number>, across: [] as PlacedWord[], down: [] as PlacedWord[] };

  const canPlace = (w: string, r: number, c: number, dir: 'across' | 'down') => {
    if (dir === 'across' && (c < 0 || c + w.length > size || r < 0 || r >= size)) return false;
    if (dir === 'down' && (r < 0 || r + w.length > size || c < 0 || c >= size)) return false;
    // Check before/after cells are empty
    const br = dir === 'down' ? r - 1 : r;
    const bc = dir === 'across' ? c - 1 : c;
    if (br >= 0 && bc >= 0 && grid[br][bc]) return false;
    const ar = dir === 'down' ? r + w.length : r;
    const ac = dir === 'across' ? c + w.length : c;
    if (ar < size && ac < size && grid[ar][ac]) return false;

    let intersects = 0;
    for (let i = 0; i < w.length; i++) {
      const rr = dir === 'across' ? r : r + i;
      const cc = dir === 'across' ? c + i : c;
      const cur = grid[rr][cc];
      if (cur) {
        if (cur !== w[i]) return false;
        intersects++;
      } else {
        // Check perpendicular neighbors when cell is currently empty
        if (dir === 'across') {
          if ((rr > 0 && grid[rr - 1][cc]) || (rr + 1 < size && grid[rr + 1][cc])) return false;
        } else {
          if ((cc > 0 && grid[rr][cc - 1]) || (cc + 1 < size && grid[rr][cc + 1])) return false;
        }
      }
    }
    return placed.length === 0 || intersects > 0;
  };

  const putWord = (item: WordClue, r: number, c: number, dir: 'across' | 'down') => {
    for (let i = 0; i < item.word.length; i++) {
      const rr = dir === 'across' ? r : r + i;
      const cc = dir === 'across' ? c + i : c;
      grid[rr][cc] = item.word[i];
    }
    placed.push({ dir, row: r, col: c, word: item.word, clue: item.clue });
  };

  const first = pool[0];
  const midR = Math.floor(size / 2);
  const startC = Math.max(0, Math.floor((size - first.word.length) / 2));
  putWord(first, midR, startC, 'across');

  for (let pass = 0; pass < 2 && placed.length < maxWords; pass++) {
    for (const item of pool.slice(1)) {
      if (placed.length >= maxWords) break;
      if (placed.some((p) => p.word === item.word)) continue;
      let done = false;
      for (let r = 0; r < size && !done; r++) {
        for (let c = 0; c < size && !done; c++) {
          for (const dir of (placed.length % 2 === 1 ? ['down', 'across'] : ['across', 'down']) as ('across' | 'down')[]) {
            if (canPlace(item.word, r, c, dir)) {
              putWord(item, r, c, dir);
              done = true;
              break;
            }
          }
        }
      }
    }
  }

  // Assign standard crossword clue numbers (top-to-bottom, left-to-right)
  const starts = new Map<string, number>();
  const sortedStarts = [...placed].sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));
  let nextNum = 1;
  const numbered: PlacedWord[] = sortedStarts.map((p) => {
    const k = `${p.row},${p.col}`;
    if (!starts.has(k)) starts.set(k, nextNum++);
    return { ...p, num: starts.get(k)! };
  });

  const solution: Record<string, string> = {};
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c]) solution[`${r},${c}`] = grid[r][c]!;
    }
  }
  const numbers: Record<string, number> = {};
  starts.forEach((n, k) => { numbers[k] = n; });

  return {
    size,
    solution,
    numbers,
    across: numbered.filter((w) => w.dir === 'across'),
    down: numbered.filter((w) => w.dir === 'down'),
  };
}

interface SpeedPassage { id: string; subject: Subject; difficulty: Difficulty; title: string; text: string }

const SPEED_PASSAGES: SpeedPassage[] = [
  { id: 'sp-bib-e', subject: 'bible', difficulty: 'easy', title: 'Psalm 23 · The Shepherd', text: 'The Lord is my shepherd I shall not want He makes me lie down in green pastures He leads me beside still waters He restores my soul' },
  { id: 'sp-bib-m', subject: 'bible', difficulty: 'medium', title: 'Genesis 1 · Creation Light', text: 'In the beginning God created the heavens and the earth And God said Let there be light and there was light And God saw that the light was good' },
  { id: 'sp-bib-h', subject: 'bible', difficulty: 'hard', title: 'Isaiah 40 · Wings Like Eagles', text: 'The everlasting God the Lord the Creator of the ends of the earth neither faints nor is weary Those who wait on the Lord shall renew their strength' },
  { id: 'sp-bib-x', subject: 'bible', difficulty: 'extreme', title: 'Revelation 21 · New Jerusalem', text: 'Now I saw a new heaven and a new earth for the first heaven and the first earth had passed away And God will wipe away every tear from their eyes' },
  { id: 'sp-egw-e', subject: 'egw', difficulty: 'easy', title: 'Steps to Christ · Nature Speaks', text: 'Nature and revelation alike testify of Gods love Our Father in heaven is the source of life of wisdom and of joy' },
  { id: 'sp-egw-m', subject: 'egw', difficulty: 'medium', title: 'Desire of Ages · Peace Be Still', text: 'The tempestuous sea heard the voice of its Creator The winds were hushed and the billows sank to rest Peace be still was spoken to the storm' },
  { id: 'sp-jym-e', subject: 'jym', difficulty: 'easy', title: 'Pathfinder · Compass Craft', text: 'Hold the compass level away from metal Turn the bezel until the orienting arrow aligns with the red north needle Follow your bearing steadily' },
  { id: 'sp-jym-h', subject: 'jym', difficulty: 'hard', title: 'Pathfinder · Hypothermia Care', text: 'Prevent further heat loss by moving the casualty out of wind and rain Replace wet garments with dry insulating wool layers and warm the core gradually' },
  { id: 'sp-bot-m', subject: 'botany', difficulty: 'medium', title: 'Herbarium · Yarrow & Plantain', text: 'Broadleaf plantain grows along compacted trails and soothes insect stings while feathery yarrow leaves assist minor field cuts' },
  { id: 'sp-ast-e', subject: 'astronomy', difficulty: 'easy', title: 'Astrolabe · Finding Polaris', text: 'Locate the Big Dipper in the northern sky Follow the two pointer stars five times their spacing to reach Polaris the North Star' },
  { id: 'sp-ast-x', subject: 'astronomy', difficulty: 'extreme', title: 'Astrolabe · Sidereal Time', text: 'Local sidereal time measures the right ascension crossing your local meridian allowing offline navigators to compute star altitude and azimuth' },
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
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [subject, setSubject] = useState<Subject>('bible');
  const [cwSeed, setCwSeed] = useState(1);

  const [subjectScores, setSubjectScores] = usePersistedState<Record<Subject, number>>('mazzaroth_subject_scores', {
    bible: 0, egw: 0, jym: 0, botany: 0, astronomy: 0,
  });

  const recordSubjectXp = (sub: Subject, pts: number, reason: string) => {
    awardHabitsXp(pts, Math.ceil(pts / 2), reason);
    setSubjectScores((prev) => ({ ...prev, [sub]: (prev[sub] || 0) + pts }));
    setXpBalance((x) => x + pts);
  };

  // Dynamic Procedural Crossword scaled by Difficulty (5x5 -> 11x11) & Subject
  const activeCw = useMemo(() => {
    const cfg = DIFFICULTY_GRID[difficulty];
    return buildCrossword(cfg.size, cfg.maxWords, WORD_BANKS[subject], cwSeed);
  }, [difficulty, subject, cwSeed]);

  const [cwGrid, setCwGrid] = useState<Record<string, string>>({});
  const [cwSolved, setCwSolved] = useState(false);

  // Speed Reader
  const filteredPassages = useMemo(
    () => SPEED_PASSAGES.filter((p) => p.subject === subject || p.difficulty === difficulty),
    [difficulty, subject]
  );
  const [passageIdx, setPassageIdx] = useState(0);
  const activePassage = filteredPassages[passageIdx % Math.max(1, filteredPassages.length)] || SPEED_PASSAGES[0];
  const [wpm, setWpm] = useState(DIFFICULTY_WPM[difficulty]);
  const [autoRamp, setAutoRamp] = useState(true);
  const [rsvpRunning, setRsvpRunning] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const words = activePassage.text.split(/\s+/);

  useEffect(() => {
    setWpm(DIFFICULTY_WPM[difficulty]);
  }, [difficulty]);

  useEffect(() => {
    if (!rsvpRunning) return;
    const ms = Math.max(85, Math.round(60000 / wpm));
    const id = window.setTimeout(() => {
      if (wordIdx + 1 >= words.length) {
        setRsvpRunning(false);
        playSuccess();
        recordSubjectXp(subject, 20, `Speed Reader (${subject})`);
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
      const mult = difficulty === 'extreme' ? 60 : difficulty === 'hard' ? 45 : difficulty === 'medium' ? 35 : 25;
      recordSubjectXp(subject, mult, `Crossword (${subject} · ${difficulty})`);
    } else {
      playClick();
    }
  };

  const equippedTunic = ARMORY_GEAR.find((g) => g.id === equippedGear.Tunic)?.color || '#64748b';
  const equippedShield = ARMORY_GEAR.find((g) => g.id === equippedGear.Shield)?.color;
  const equippedHelm = ARMORY_GEAR.find((g) => g.id === equippedGear.Helm)?.color;
  const equippedLantern = ARMORY_GEAR.find((g) => g.id === equippedGear.Companion)?.color;

  const cellPx = activeCw.size >= 11 ? 'w-7 h-7 text-xs' : activeCw.size >= 9 ? 'w-8 h-8 text-sm' : 'w-10 h-10 text-base';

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
            onChange={(e) => { setDifficulty(e.target.value as Difficulty); setCwGrid({}); setCwSolved(false); }}
            className="px-2 py-1 border border-current/25 bg-transparent uppercase"
          >
            <option value="easy">EASY (5×5)</option>
            <option value="medium">MEDIUM (7×7)</option>
            <option value="hard">HARD (9×9)</option>
            <option value="extreme">EXTREME (11×11)</option>
          </select>
          <select
            value={subject}
            onChange={(e) => { setSubject(e.target.value as Subject); setCwGrid({}); setCwSolved(false); setPassageIdx(0); }}
            className="px-2 py-1 border border-current/25 bg-transparent uppercase"
          >
            {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.label.toUpperCase()}</option>)}
          </select>
          <span className="font-bold px-2.5 py-1 border border-[#F0CC66]/50 text-[#F0CC66]">XP: {xpBalance}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'crossword' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-6 border p-4 flex flex-col items-center gap-3 ${cardCls}`}>
              <div className="w-full flex items-center justify-between text-xs font-mono">
                <span className="font-bold uppercase">{subject} · {difficulty} ({activeCw.size}×{activeCw.size})</span>
                <button
                  onClick={() => { setCwSeed((s) => s + 1); setCwGrid({}); setCwSolved(false); playClick(); }}
                  className={`px-2.5 py-0.5 border text-[10px] font-bold ${btnCls}`}
                >
                  NEW PUZZLE ↻
                </button>
              </div>
              <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${activeCw.size}, minmax(0, 1fr))` }}>
                {Array.from({ length: activeCw.size * activeCw.size }, (_, i) => {
                  const r = Math.floor(i / activeCw.size);
                  const c = i % activeCw.size;
                  const key = `${r},${c}`;
                  const active = key in activeCw.solution;
                  const num = activeCw.numbers[key];
                  return active ? (
                    <div key={key} className={`relative ${cellPx} border border-current/40`}>
                      {num && (
                        <span className="absolute top-0.5 left-0.5 text-[8px] leading-none font-mono opacity-75 pointer-events-none">
                          {num}
                        </span>
                      )}
                      <input
                        maxLength={1}
                        value={cwGrid[key] || ''}
                        onChange={(e) => setCwGrid((p) => ({ ...p, [key]: e.target.value.toUpperCase() }))}
                        className="w-full h-full text-center font-mono font-bold uppercase bg-transparent focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div key={key} className={`${cellPx} bg-current/12`} />
                  );
                })}
              </div>
              <button onClick={checkCrossword} className={`px-4 py-1.5 border font-mono text-xs font-bold uppercase ${btnCls}`}>
                {cwSolved ? '✓ SOLVED!' : 'CHECK ANSWERS'}
              </button>
            </div>
            <div className={`lg:col-span-6 border p-4 space-y-3 overflow-y-auto ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase">Numbered Clues</div>
              <div className="space-y-1.5 text-xs">
                <div className="font-mono text-[10px] uppercase text-[#F0CC66] font-bold">Across</div>
                {activeCw.across.map((w) => (
                  <div key={`a-${w.num}`}><strong>{w.num}.</strong> {w.clue} ({w.word.length})</div>
                ))}
              </div>
              <div className="space-y-1.5 text-xs pt-2 border-t border-current/15">
                <div className="font-mono text-[10px] uppercase text-[#4ECDC4] font-bold">Down</div>
                {activeCw.down.map((w) => (
                  <div key={`d-${w.num}`}><strong>{w.num}.</strong> {w.clue} ({w.word.length})</div>
                ))}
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
                {filteredPassages.map((p, i) => (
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
                    recordSubjectXp(subject, 5, 'Speak to Beat');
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
