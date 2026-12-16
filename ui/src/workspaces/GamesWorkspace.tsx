import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { OrionArcadePack } from '../components/OrionArcadePack';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { usePersistedState } from '../hooks/usePersistedState';
import { awardHabitsXp } from '../utils/habitsReward';
import { playClick, playSuccess, playToggle } from '../utils/sfx';
import { EXPANDED_STUDY_CARDS as STUDY_CARDS, getRankForXp, playBeatPulse } from '../utils/orionData';

const HabitsWorkspace = lazy(() => import('./HabitsWorkspace'));

type GameTab = 'crossword' | 'speedread' | 'beat' | 'armory' | 'binder' | 'more' | 'habits';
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

const BOSS_BY_DIFFICULTY: Record<Difficulty, { name: string; maxHp: number; atk: number; color: string }> = {
  easy: { name: 'Shadow Moth', maxHp: 60, atk: 8, color: '#94a3b8' },
  medium: { name: 'Stone Golem', maxHp: 100, atk: 12, color: '#f59e0b' },
  hard: { name: 'Iron Sentinel', maxHp: 150, atk: 16, color: '#38bdf8' },
  extreme: { name: 'Leviathan Wyrm', maxHp: 220, atk: 22, color: '#f43f5e' },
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

interface PlacedWord { num: number; dir: 'across' | 'down'; row: number; col: number; word: string; clue: string }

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
      } else if (dir === 'across') {
        if ((rr > 0 && grid[rr - 1][cc]) || (rr + 1 < size && grid[rr + 1][cc])) return false;
      } else if ((cc > 0 && grid[rr][cc - 1]) || (cc + 1 < size && grid[rr][cc + 1])) {
        return false;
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
  putWord(first, Math.floor(size / 2), Math.max(0, Math.floor((size - first.word.length) / 2)), 'across');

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

  return { size, solution, numbers, across: numbered.filter((w) => w.dir === 'across'), down: numbered.filter((w) => w.dir === 'down') };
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

const VERSE_SCRAMBLES: { ref: string; words: string[]; subject: Subject }[] = [
  { ref: 'Psalm 23:1', words: ['The', 'Lord', 'is', 'my', 'shepherd'], subject: 'bible' },
  { ref: 'Genesis 1:3', words: ['Let', 'there', 'be', 'light'], subject: 'bible' },
  { ref: 'John 17:17', words: ['Thy', 'word', 'is', 'truth'], subject: 'bible' },
  { ref: 'Steps to Christ', words: ['God', 'is', 'love', 'in', 'nature'], subject: 'egw' },
  { ref: 'Astrolabe Note', words: ['Polaris', 'marks', 'true', 'celestial', 'north'], subject: 'astronomy' },
];

const MEMORY_SYMBOLS = ['ORION', 'LYRA', 'DRACO', 'CYGNUS', 'VEGA', 'POLARIS'];

const ARMORY_GEAR = [
  { id: 'tunic_sage', slot: 'Tunic', name: 'Pathfinder Sage Tunic', cost: 40, color: '#34d399', bonusAtk: 4 },
  { id: 'tunic_royal', slot: 'Tunic', name: 'Royal Sapphire Cloak', cost: 90, color: '#60a5fa', bonusAtk: 8 },
  { id: 'shield_faith', slot: 'Shield', name: 'Shield of Faith (Brass)', cost: 75, color: '#facc15', bonusAtk: 7 },
  { id: 'shield_star', slot: 'Shield', name: 'Astrolabe Star Buckler', cost: 130, color: '#4ecdc4', bonusAtk: 12 },
  { id: 'helm_bronze', slot: 'Helm', name: 'Helmet of Salvation', cost: 110, color: '#f59e0b', bonusAtk: 10 },
  { id: 'lantern_gold', slot: 'Companion', name: 'Shepherd Brass Lantern', cost: 60, color: '#fde047', bonusAtk: 6 },
];

export const GamesWorkspace: React.FC<{ initialTab?: GameTab }> = ({ initialTab = 'crossword' }) => {
  const { theme, lang } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<GameTab>(initialTab);
  useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab]);
  const trOr = {
    en: { t1: '01 · BATTLE CROSSWORD', t2: '02 · SPEED READER', t3: '03 · SPEAK TO BEAT', t4: '04 · HERO ARMORY', t5: '05 · CARD BINDER', t6: '06 · SUBJECT SCORES' },
    ja: { t1: '01 · クロスワード戦', t2: '02 · 速読', t3: '03 · ビート発声', t4: '04 · 英雄武器庫', t5: '05 · カード図鑑', t6: '06 · 教科スコア' },
    es: { t1: '01 · CRUCIGRAMA RPG', t2: '02 · LECTURA RÁPIDA', t3: '03 · HABLA AL RITMO', t4: '04 · ARMERÍA', t5: '05 · ÁLBUM CARTAS', t6: '06 · PUNTOS MATERIA' },
    fr: { t1: '01 · MOTS CROISÉS RPG', t2: '02 · LECTURE RAPIDE', t3: '03 · RYTHME VOCAL', t4: '04 · ARMURERIE', t5: '05 · CLASSEUR', t6: '06 · SCORES MATIÈRES' },
    pt: { t1: '01 · CRUZADA RPG', t2: '02 · LEITURA RÁPIDA', t3: '03 · FALE NO RITMO', t4: '04 · ARSENAL', t5: '05 · ÁLBUM CARTAS', t6: '06 · PONTOS MATÉRIA' },
  }[lang] || { t1: '01 · BATTLE CROSSWORD', t2: '02 · SPEED READER', t3: '03 · SPEAK TO BEAT', t4: '04 · HERO ARMORY', t5: '05 · CARD BINDER', t6: '06 · SUBJECT SCORES' };
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [subject, setSubject] = useState<Subject>('bible');
  const [cwSeed, setCwSeed] = useState(1);

  const [subjectScores, setSubjectScores] = usePersistedState<Record<Subject, number>>('mazzaroth_subject_scores', {
    bible: 0, egw: 0, jym: 0, botany: 0, astronomy: 0,
  });
  const [cardAlbum, setCardAlbum] = usePersistedState<string[]>('mazzaroth_card_album', ['c01']);

  const unlockRandomCard = (sub: Subject) => {
    const pool = STUDY_CARDS.filter((c) => c.subject === sub && !cardAlbum.includes(c.id));
    const fallback = STUDY_CARDS.filter((c) => !cardAlbum.includes(c.id));
    const pick = pool[0] || fallback[0];
    if (pick) {
      setCardAlbum((prev) => [...prev, pick.id]);
      return pick;
    }
    return null;
  };

  const recordSubjectXp = (sub: Subject, pts: number, reason: string) => {
    const mult =
      (heroClass === 'Scholar' && (sub === 'bible' || sub === 'egw')) ||
      (heroClass === 'Explorer' && (sub === 'jym' || sub === 'astronomy'))
        ? 1.2
        : 1;
    const finalPts = Math.round(pts * mult);
    awardHabitsXp(finalPts, Math.ceil(finalPts / 2), reason);
    setSubjectScores((prev) => ({ ...prev, [sub]: (prev[sub] || 0) + finalPts }));
    setXpBalance((x) => x + finalPts);
    setRaidHp((h) => Math.max(0, h - finalPts));
    if (heroClass === 'Medic' && sub === 'botany') setHeroHp((hp) => Math.min(100, hp + 5));
    try { localStorage.setItem('mazzaroth_orion_last_win', new Date().toISOString().slice(0, 10)); } catch {}
  };

  // Turn-based Battle State
  const boss = BOSS_BY_DIFFICULTY[difficulty];
  const [heroHp, setHeroHp] = useState(100);
  const [enemyHp, setEnemyHp] = useState(boss.maxHp);
  const [battleLog, setBattleLog] = useState<string>(`Encountered ${boss.name}! Solve words to strike!`);
  const [scoredWords, setScoredWords] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setHeroHp(100);
    setEnemyHp(BOSS_BY_DIFFICULTY[difficulty].maxHp);
    setBattleLog(`Encountered ${BOSS_BY_DIFFICULTY[difficulty].name}!`);
    setScoredWords({});
  }, [difficulty, cwSeed]);

  // Crossword
  const activeCw = useMemo(() => {
    const cfg = DIFFICULTY_GRID[difficulty];
    return buildCrossword(cfg.size, cfg.maxWords, WORD_BANKS[subject], cwSeed);
  }, [difficulty, subject, cwSeed]);

  const [cwGrid, setCwGrid] = useState<Record<string, string>>({});
  const [cwSolved, setCwSolved] = useState(false);
  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const focusCell = (r: number, c: number) => {
    const el = cellRefs.current[`${r},${c}`];
    if (el) el.focus();
  };

  const moveNextActiveCell = (r: number, c: number, dr: number, dc: number) => {
    for (let step = 1; step <= activeCw.size; step++) {
      const nr = r + dr * step;
      const nc = c + dc * step;
      if (nr < 0 || nr >= activeCw.size || nc < 0 || nc >= activeCw.size) break;
      if (`${nr},${nc}` in activeCw.solution) {
        focusCell(nr, nc);
        return true;
      }
    }
    return false;
  };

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

  useEffect(() => { setWpm(DIFFICULTY_WPM[difficulty]); }, [difficulty]);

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
  const [beatBpm, setBeatBpm] = useState<80 | 100 | 120>(100);
  const [beatStep, setBeatStep] = useState(0);
  const [beatScore, setBeatScore] = useState(0);
  const [beatCue, setBeatCue] = useState('PRESS PLAY & SPEAK / TAP ON BEAT 4!');
  const BEAT_WORDS = ['FAITH', 'HOPE', 'LOVE', 'PEACE', 'LIGHT', 'STAR', 'TRUTH', 'JOY'];
  const [muted, setMuted] = useState(false);
  const [raidHp, setRaidHp] = usePersistedState<number>('mazzaroth_orion_raid_hp', 500);
  const [heroClass, setHeroClass] = usePersistedState<'Scholar' | 'Explorer' | 'Medic' | 'Guardian'>('mazzaroth_orion_class', 'Scholar');
  const [ownedPets, setOwnedPets] = usePersistedState<string[]>('mazzaroth_orion_pets', ['owl']);
  const [activePet, setActivePet] = usePersistedState<string>('mazzaroth_orion_active_pet', 'owl');
  const [potions, setPotions] = usePersistedState<number>('mazzaroth_orion_potions', 1);
  const [streakFreezes, setStreakFreezes] = usePersistedState<number>('mazzaroth_orion_freezes', 1);
  const [rpgHabits, setRpgHabits] = usePersistedState<{ id: string; label: string; plus: number; minus: number }[]>('mazzaroth_rpg_habits', [
    { id: 'h1', label: 'Morning Devotional / Reading', plus: 0, minus: 0 },
    { id: 'h2', label: 'Outdoor Exercise / Knot Practice', plus: 0, minus: 0 },
  ]);
  const [rpgDailies, setRpgDailies] = usePersistedState<{ id: string; label: string; done: boolean }[]>('mazzaroth_rpg_dailies', [
    { id: 'd1', label: '15m Bible or EGW Study', done: false },
    { id: 'd2', label: 'Academy Flashcard Review', done: false },
  ]);
  const [rpgTodos, setRpgTodos] = usePersistedState<{ id: string; label: string; done: boolean }[]>('mazzaroth_rpg_todos', [
    { id: 't1', label: 'Complete 1 Pathfinder Honor Module', done: false },
  ]);
  const [newTodoText, setNewTodoText] = useState('');

  useEffect(() => {
    if (!beatActive) return;
    const ms = Math.round(60000 / beatBpm);
    const id = window.setInterval(() => {
      setBeatStep((s) => {
        const next = (s + 1) % 4;
        if (!muted) playBeatPulse(next === 3);
        return next;
      });
    }, ms);
    return () => clearInterval(id);
  }, [beatActive, beatBpm, muted]);

  // Armory
  const [ownedGear, setOwnedGear] = usePersistedState<string[]>('mazzaroth_orion_owned_gear', []);
  const [equippedGear, setEquippedGear] = usePersistedState<Record<string, string>>('mazzaroth_orion_equipped', {});
  const [xpBalance, setXpBalance] = useState<number>(() => {
    try { return Number(localStorage.getItem('mazzaroth_xp') || '120'); } catch { return 120; }
  });
  const orionHydratedRef = useRef(false);

  // Cache-clear-proof mazzaroth.db sync for Orion RPG state
  useEffect(() => {
    api.getAcademyPack('orion_rpg_state').then((res) => {
      const p = res?.pack || res;
      if (p && typeof p === 'object') {
        if (typeof p.xpBalance === 'number') setXpBalance(p.xpBalance);
        if (Array.isArray(p.ownedGear)) setOwnedGear(p.ownedGear);
        if (p.equippedGear && typeof p.equippedGear === 'object') setEquippedGear(p.equippedGear);
        if (Array.isArray(p.cardAlbum)) setCardAlbum(p.cardAlbum);
        if (p.subjectScores && typeof p.subjectScores === 'object') setSubjectScores(p.subjectScores);
        if (typeof p.raidHp === 'number') setRaidHp(p.raidHp);
        if (p.heroClass) setHeroClass(p.heroClass);
        if (Array.isArray(p.ownedPets)) setOwnedPets(p.ownedPets);
        if (p.activePet) setActivePet(p.activePet);
        if (typeof p.potions === 'number') setPotions(p.potions);
        if (typeof p.streakFreezes === 'number') setStreakFreezes(p.streakFreezes);
        if (Array.isArray(p.rpgHabits)) setRpgHabits(p.rpgHabits);
        if (Array.isArray(p.rpgDailies)) setRpgDailies(p.rpgDailies);
        if (Array.isArray(p.rpgTodos)) setRpgTodos(p.rpgTodos);
      }
      orionHydratedRef.current = true;
    }).catch(() => { orionHydratedRef.current = true; });
  }, []);

  useEffect(() => {
    if (!orionHydratedRef.current) return;
    const tid = window.setTimeout(() => {
      api.saveAcademyPack('orion_rpg_state', {
        xpBalance, ownedGear, equippedGear, cardAlbum, subjectScores, raidHp,
        heroClass, ownedPets, activePet, potions, streakFreezes, rpgHabits, rpgDailies, rpgTodos,
      }).catch(() => {});
    }, 700);
    return () => clearTimeout(tid);
  }, [xpBalance, ownedGear, equippedGear, cardAlbum, subjectScores, raidHp, heroClass, ownedPets, activePet, potions, streakFreezes, rpgHabits, rpgDailies, rpgTodos]);

  const gearAtk = Object.values(equippedGear).reduce((sum, gid) => {
    const g = ARMORY_GEAR.find((x) => x.id === gid);
    return sum + (g?.bonusAtk || 0);
  }, 0);
  const heroAtk = 18 + gearAtk;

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

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  const strikeWithAnswers = () => {
    const allPlaced = [...activeCw.across, ...activeCw.down];
    let newlySolved = 0;
    const nextScored = { ...scoredWords };
    allPlaced.forEach((pw) => {
      const wk = `${pw.dir}-${pw.num}`;
      if (nextScored[wk]) return;
      let match = true;
      for (let i = 0; i < pw.word.length; i++) {
        const rr = pw.dir === 'across' ? pw.row : pw.row + i;
        const cc = pw.dir === 'across' ? pw.col + i : pw.col;
        if ((cwGrid[`${rr},${cc}`] || '').toUpperCase() !== pw.word[i]) {
          match = false;
          break;
        }
      }
      if (match) {
        nextScored[wk] = true;
        newlySolved++;
      }
    });

    if (newlySolved > 0) {
      setScoredWords(nextScored);
      const dmg = newlySolved * heroAtk;
      const nextEnemy = Math.max(0, enemyHp - dmg);
      setEnemyHp(nextEnemy);
      playSuccess();
      if (nextEnemy === 0) {
        setCwSolved(true);
        const mult = difficulty === 'extreme' ? 60 : difficulty === 'hard' ? 45 : difficulty === 'medium' ? 35 : 25;
        recordSubjectXp(subject, mult, `Defeated ${boss.name}`);
        const card = unlockRandomCard(subject);
        setBattleLog(`★ VICTORY! Dealt ${dmg} DMG & defeated ${boss.name}!${card ? ` Unlocked Card ${card.num}: ${card.title}!` : ''}`);
      } else {
        setBattleLog(`⚔ HIT! ${newlySolved} word(s) correct -> ${dmg} DMG to ${boss.name}!`);
      }
    } else {
      playClick();
      const nextHero = Math.max(0, heroHp - boss.atk);
      setHeroHp(nextHero);
      setBattleLog(nextHero === 0 ? `Defeated by ${boss.name}! Click NEW PUZZLE ↻ to retry!` : `✖ Miss! ${boss.name} counterattacks for ${boss.atk} DMG!`);
    }
  };

  const equippedTunic = ARMORY_GEAR.find((g) => g.id === equippedGear.Tunic)?.color || '#64748b';
  const equippedShield = ARMORY_GEAR.find((g) => g.id === equippedGear.Shield)?.color;
  const equippedHelm = ARMORY_GEAR.find((g) => g.id === equippedGear.Helm)?.color;
  const equippedLantern = ARMORY_GEAR.find((g) => g.id === equippedGear.Companion)?.color;

  const cellPx = activeCw.size >= 11 ? 'w-7 h-7 text-xs' : activeCw.size >= 9 ? 'w-8 h-8 text-sm' : 'w-10 h-10 text-base';

  // Arcade mini-games: Verse Scramble & Star-Hopper Memory
  const [scrambleIdx, setScrambleIdx] = useState(0);
  const [scramblePick, setScramblePick] = useState<string[]>([]);
  const [scrambleSolved, setScrambleSolved] = useState(false);
  const activeScramble = VERSE_SCRAMBLES[scrambleIdx % VERSE_SCRAMBLES.length];
  const shuffledScramble = useMemo(() => {
    const arr = [...activeScramble.words];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = (i * 7 + scrambleIdx * 3 + 1) % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [activeScramble, scrambleIdx]);

  const [memDeck] = useState<string[]>(() => {
    const pairs = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS];
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = (i * 5 + 3) % (i + 1);
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    return pairs;
  });
  const [memFlipped, setMemFlipped] = useState<number[]>([]);
  const [memMatched, setMemMatched] = useState<number[]>([]);

  const handleMemFlip = (idx: number) => {
    if (memFlipped.includes(idx) || memMatched.includes(idx) || memFlipped.length >= 2) return;
    playClick();
    const next = [...memFlipped, idx];
    setMemFlipped(next);
    if (next.length === 2) {
      const [a, b] = next;
      if (memDeck[a] === memDeck[b]) {
        playSuccess();
        const updated = [...memMatched, a, b];
        setMemMatched(updated);
        setMemFlipped([]);
        recordSubjectXp('astronomy', 10, 'Star-Hopper Match');
        if (updated.length === memDeck.length) {
          recordSubjectXp('astronomy', 25, 'Star-Hopper Clear');
          unlockRandomCard('astronomy');
        }
      } else {
        setTimeout(() => setMemFlipped([]), 650);
      }
    }
  };

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-3 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'crossword', label: trOr.t1 },
          { id: 'speedread', label: trOr.t2 },
          { id: 'beat', label: trOr.t3 },
          { id: 'armory', label: trOr.t4 },
          { id: 'binder', label: `${trOr.t5} (${cardAlbum.length}/${STUDY_CARDS.length})` },
          { id: 'more', label: trOr.t6 },
          { id: 'habits', label: '07 · HABIT & CHARACTER' },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream}
        right={
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
            <select value={difficulty} onChange={(e) => { setDifficulty(e.target.value as Difficulty); setCwGrid({}); setCwSolved(false); }} className="px-2 py-1 border border-current/25 bg-transparent uppercase">
              <option value="easy">EASY (5×5)</option>
              <option value="medium">MEDIUM (7×7)</option>
              <option value="hard">HARD (9×9)</option>
              <option value="extreme">EXTREME (11×11)</option>
            </select>
            <select value={subject} onChange={(e) => { setSubject(e.target.value as Subject); setCwGrid({}); setCwSolved(false); setPassageIdx(0); }} className="px-2 py-1 border border-current/25 bg-transparent uppercase">
              {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.label.toUpperCase()}</option>)}
            </select>
            <span className="font-bold px-2.5 py-1 border border-[#F0CC66]/50 text-[#F0CC66]">
              {getRankForXp(xpBalance).cur.badge} · {getRankForXp(xpBalance).cur.name} · {xpBalance} XP
            </span>
            <button onClick={() => setMuted((m) => !m)} className="px-2 py-1 border border-current/25 uppercase" title="Toggle Game Sound">
              {muted ? 'MUTED' : 'SFX ON'}
            </button>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'crossword' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* LEFT: Crossword Grid */}
            <div className={`lg:col-span-6 border p-4 flex flex-col items-center gap-3 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
              <div className="w-full flex items-center justify-between text-xs font-mono">
                <span className="font-bold uppercase">{subject} · {difficulty} ({activeCw.size}×{activeCw.size})</span>
                <button onClick={() => { setCwSeed((s) => s + 1); setCwGrid({}); setCwSolved(false); playClick(); }} className={`px-2.5 py-0.5 border text-[10px] font-bold ${btnCls}`}>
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
                      {num && <span className="absolute top-0.5 left-0.5 text-[8px] leading-none font-mono opacity-75 pointer-events-none">{num}</span>}
                      <input
                        ref={(el) => { cellRefs.current[key] = el; }}
                        maxLength={1}
                        value={cwGrid[key] || ''}
                        onChange={(e) => {
                          const v = e.target.value.toUpperCase();
                          setCwGrid((p) => ({ ...p, [key]: v }));
                          if (v) {
                            if (!moveNextActiveCell(r, c, 0, 1)) moveNextActiveCell(r, c, 1, 0);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowRight') { e.preventDefault(); moveNextActiveCell(r, c, 0, 1); }
                          else if (e.key === 'ArrowLeft') { e.preventDefault(); moveNextActiveCell(r, c, 0, -1); }
                          else if (e.key === 'ArrowDown') { e.preventDefault(); moveNextActiveCell(r, c, 1, 0); }
                          else if (e.key === 'ArrowUp') { e.preventDefault(); moveNextActiveCell(r, c, -1, 0); }
                        }}
                        className="w-full h-full text-center font-mono font-bold uppercase bg-transparent focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div key={key} className={`${cellPx} bg-current/12`} />
                  );
                })}
              </div>
              <button onClick={strikeWithAnswers} disabled={heroHp === 0 || enemyHp === 0} className="px-5 py-2 border border-[#F0CC66] bg-[#F0CC66]/15 text-[#F0CC66] font-mono text-xs font-extrabold uppercase disabled:opacity-40">
                {cwSolved ? '★ OPPONENT DEFEATED!' : `⚔ STRIKE WITH ANSWERS (ATK ${heroAtk})`}
              </button>
            </div>

            {/* RIGHT: Top Turn-Based Battle Arena + Bottom Clues/Materials */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              {/* Top-Right: Turn-Based RPG Battle */}
              <div className={`border p-4 space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase">
                  <span>⚔ TURN-BASED ARENA ({heroClass} + {activePet})</span>
                  <div className="flex items-center gap-2">
                    {potions > 0 && heroHp < 100 && (
                      <button
                        onClick={() => { setPotions((p) => p - 1); setHeroHp((h) => Math.min(100, h + 30)); playSuccess(); }}
                        className="px-2 py-0.5 border border-[#6FE0A4] text-[#6FE0A4] text-[9px]"
                      >
                        POTION ({potions}) +30HP
                      </button>
                    )}
                    <span className="opacity-70">HERO ATK: {heroAtk}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 items-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <svg viewBox="0 0 120 110" className="w-20 h-20">
                      <circle cx="60" cy="28" r="14" fill="#f3d2b3" />
                      {equippedHelm && <path d="M44 26 C44 10 76 10 76 26 Z" fill={equippedHelm} />}
                      <rect x="44" y="44" width="32" height="38" rx="7" fill={equippedTunic} />
                      {equippedShield && <circle cx="32" cy="64" r="12" fill={equippedShield} stroke="#141218" strokeWidth="2" />}
                      {equippedLantern && <circle cx="90" cy="62" r="8" fill={equippedLantern} />}
                    </svg>
                    <div className="w-full font-mono text-[10px]">
                      <div className="flex justify-between"><span>HERO</span><span>{heroHp}/100</span></div>
                      <div className="h-2 border border-current/25 bg-black/25"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${heroHp}%` }} /></div>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <svg viewBox="0 0 100 100" className="w-20 h-20">
                      <polygon points="50,12 85,48 72,86 28,86 15,48" fill={boss.color} opacity="0.85" />
                      <circle cx="38" cy="46" r="5" fill="#141218" />
                      <circle cx="62" cy="46" r="5" fill="#141218" />
                    </svg>
                    <div className="w-full font-mono text-[10px]">
                      <div className="flex justify-between"><span>{boss.name}</span><span>{enemyHp}/{boss.maxHp}</span></div>
                      <div className="h-2 border border-current/25 bg-black/25"><div className="h-full bg-rose-500 transition-all" style={{ width: `${(enemyHp / boss.maxHp) * 100}%` }} /></div>
                    </div>
                  </div>
                </div>
                <div className="p-2 border border-current/15 font-mono text-[11px] text-[#4ECDC4]">{battleLog}</div>
              </div>

              {/* Bottom-Right: Clues & Materials */}
              <div className={`flex-1 border p-4 space-y-2.5 overflow-y-auto ${cardCls}`}>
                <div className="font-mono text-xs font-bold uppercase">Numbered Clues &amp; Materials</div>
                <div className="space-y-1 text-xs">
                  <div className="font-mono text-[10px] uppercase text-[#F0CC66] font-bold">Across</div>
                  {activeCw.across.map((w) => (
                    <div key={`a-${w.num}`} className={scoredWords[`across-${w.num}`] ? 'line-through opacity-50' : ''}>
                      <strong>{w.num}.</strong> {w.clue} ({w.word.length})
                    </div>
                  ))}
                </div>
                <div className="space-y-1 text-xs pt-2 border-t border-current/15">
                  <div className="font-mono text-[10px] uppercase text-[#4ECDC4] font-bold">Down</div>
                  {activeCw.down.map((w) => (
                    <div key={`d-${w.num}`} className={scoredWords[`down-${w.num}`] ? 'line-through opacity-50' : ''}>
                      <strong>{w.num}.</strong> {w.clue} ({w.word.length})
                    </div>
                  ))}
                </div>

              </div>
            </div>
          </div>
        )}

        {tab === 'speedread' && (
          <div className={`border p-6 max-w-3xl mx-auto space-y-5 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select value={passageIdx % Math.max(1, filteredPassages.length)} onChange={(e) => { setPassageIdx(Number(e.target.value)); setWordIdx(0); setRsvpRunning(false); }} className="px-3 py-1.5 border border-current/25 bg-transparent font-mono text-xs">
                {filteredPassages.map((p, i) => <option key={p.id} value={i}>[{p.subject.toUpperCase()} · {p.difficulty.toUpperCase()}] {p.title}</option>)}
              </select>
              <label className="flex items-center gap-2 font-mono text-xs">
                <span>{wpm} WPM</span>
                <input type="range" min={100} max={500} step={20} value={wpm} onChange={(e) => setWpm(Number(e.target.value))} />
              </label>
              <label className="flex items-center gap-1.5 font-mono text-[11px]">
                <input type="checkbox" checked={autoRamp} onChange={(e) => setAutoRamp(e.target.checked)} /> Auto-Accelerate
              </label>
            </div>
            <div className="h-44 border border-current/20 flex items-center justify-center">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight">{words[wordIdx] || 'DONE'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs opacity-65">Word {Math.min(wordIdx + 1, words.length)} / {words.length}</span>
              <div className="flex gap-2">
                <button onClick={() => { setWordIdx(0); setRsvpRunning(false); }} className={`px-3 py-1.5 border font-mono text-xs ${btnCls}`}>RESET</button>
                <button onClick={() => setRsvpRunning((r) => !r)} className={`px-4 py-1.5 border font-mono text-xs font-bold ${btnCls}`}>{rsvpRunning ? 'PAUSE' : '▶ START'}</button>

              </div>
            </div>
          </div>
        )}

        {tab === 'beat' && (
          <div className={`border p-6 max-w-3xl mx-auto space-y-5 text-center ${cardCls}`}>
            <div className="font-mono text-xs uppercase opacity-75">{beatCue}</div>
            <div className="flex justify-center gap-4">
              {[0, 1, 2, 3].map((b) => (
                <div key={b} className={`w-14 h-14 rounded-full border-2 flex items-center justify-center font-mono font-bold transition-transform ${beatActive && beatStep === b ? (b === 3 ? 'scale-125 bg-[#F0CC66] text-[#141218] border-[#F0CC66]' : 'scale-110 bg-[#4ECDC4]/30 border-[#4ECDC4]') : 'border-current/25 opacity-50'}`}>
                  {b === 3 ? 'SPEAK' : b + 1}
                </div>
              ))}
            </div>
            <div className="text-3xl font-extrabold tracking-wider">"{BEAT_WORDS[beatScore % BEAT_WORDS.length]}"</div>
            <div className="flex flex-wrap justify-center gap-2 items-center">
              {([80, 100, 120] as const).map((b) => (
                <button key={b} onClick={() => setBeatBpm(b)} className={`px-2 py-1 border font-mono text-[10px] ${beatBpm === b ? 'border-[#4ECDC4] text-[#4ECDC4] font-bold' : 'border-current/25 opacity-70'}`}>
                  {b} BPM
                </button>
              ))}
              <button onClick={() => setBeatActive((a) => !a)} className={`px-4 py-2 border font-mono text-xs font-bold ${btnCls}`}>{beatActive ? '■ STOP METRONOME' : '▶ START BEAT'}</button>
              <button onClick={() => { if (beatActive && beatStep >= 2) { if (!muted) playSuccess(); setBeatScore((s) => s + 1); setBeatCue('★ ON BEAT! +5 XP'); recordSubjectXp(subject, 5, 'Speak to Beat'); } else { if (!muted) playClick(); setBeatCue('WAIT FOR BEAT 4 (GOLD)!'); } }} className={`px-5 py-2 border font-mono text-xs font-bold ${btnCls}`}>TAP / SPEAK HIT ({beatScore})</button>
            </div>
          </div>
        )}

        {tab === 'armory' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-4 border p-5 flex flex-col items-center justify-center gap-3 ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase">Mazzaroth Hero (ATK {heroAtk})</div>
              <svg viewBox="0 0 120 140" className="w-36 h-44">
                <circle cx="60" cy="36" r="16" fill="#f3d2b3" />
                {equippedHelm && <path d="M42 34 C42 16 78 16 78 34 Z" fill={equippedHelm} />}
                <rect x="42" y="54" width="36" height="44" rx="8" fill={equippedTunic} />
                <rect x="46" y="98" width="11" height="28" rx="3" fill="#334155" />
                <rect x="63" y="98" width="11" height="28" rx="3" fill="#334155" />
                {equippedShield && <circle cx="30" cy="76" r="14" fill={equippedShield} stroke="#141218" strokeWidth="2" />}
                {equippedLantern && <circle cx="94" cy="74" r="9" fill={equippedLantern} />}
              </svg>
              <div className="text-xs font-mono opacity-75">Equipped gear boosts Turn-Based Battle Attack!</div>
              {/* Rank Ladder + Co-Op Raid + Parent Subject Growth */}
              <div className="w-full pt-3 border-t border-current/20 space-y-2 text-left font-mono text-[10px]">
                <div className="flex justify-between font-bold text-[#F0CC66]">
                  <span>RANK: {getRankForXp(xpBalance).cur.name}</span>
                  <span>{getRankForXp(xpBalance).next ? `NEXT: ${getRankForXp(xpBalance).next!.minXp} XP` : 'MAX'}</span>
                </div>
                <div className="flex justify-between text-rose-400 font-bold">
                  <span>CO-OP RAID: LEVIATHAN</span>
                  <span>{raidHp}/500 HP</span>
                </div>
                <div className="h-1.5 w-full bg-black/30 overflow-hidden"><div className="h-full bg-rose-400" style={{ width: `${(raidHp / 500) * 100}%` }} /></div>
                {raidHp === 0 && (
                  <button onClick={() => setRaidHp(500)} className="w-full py-1 border border-[#6FE0A4] text-[#6FE0A4] uppercase font-bold">
                    BOSS DEFEATED! RESPAWN RAID ↻
                  </button>
                )}
                <div className="pt-1 font-bold opacity-75 uppercase">Subject Mastery (Parent View)</div>
                {SUBJECTS.map((s) => {
                  const sc = subjectScores[s.id] || 0;
                  const pct = Math.min(100, Math.round((sc / 150) * 100));
                  return (
                    <div key={s.id} className="flex items-center gap-2">
                      <span className="w-16 truncate">{s.label}</span>
                      <div className="flex-1 h-1.5 bg-black/25"><div className="h-full bg-[#4ECDC4]" style={{ width: `${pct}%` }} /></div>
                      <span className="w-10 text-right">{sc} XP</span>
                    </div>
                  );
                })}
                <div className="pt-2 border-t border-current/15 space-y-1.5">
                  <div className="font-bold opacity-75 uppercase">RPG Class &amp; Companion Pet</div>
                  <div className="grid grid-cols-2 gap-1">
                    {(['Scholar', 'Explorer', 'Medic', 'Guardian'] as const).map((cl) => (
                      <button
                        key={cl}
                        onClick={() => setHeroClass(cl)}
                        className={`py-1 border text-[9px] uppercase ${heroClass === cl ? 'border-[#F0CC66] bg-[#F0CC66]/15 text-[#F0CC66] font-bold' : 'border-current/20 opacity-70'}`}
                      >
                        {cl}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {([
                      { id: 'owl', name: 'Orion Owl', cost: 0 },
                      { id: 'ibex', name: 'Sinai Ibex', cost: 60 },
                      { id: 'fox', name: 'Starlight Fox', cost: 90 },
                      { id: 'dove', name: 'Olive Dove', cost: 120 },
                    ]).map((pt) => {
                      const own = ownedPets.includes(pt.id);
                      return (
                        <button
                          key={pt.id}
                          onClick={() => {
                            if (own) { setActivePet(pt.id); return; }
                            if (xpBalance < pt.cost) return;
                            setXpBalance((x) => x - pt.cost);
                            setOwnedPets((o) => [...o, pt.id]);
                            setActivePet(pt.id);
                          }}
                          className={`px-2 py-0.5 border text-[9px] uppercase ${activePet === pt.id ? 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-bold' : 'border-current/20 opacity-75'}`}
                        >
                          {pt.name} {own ? '' : `(${pt.cost}XP)`}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-1 pt-1">
                    <button
                      onClick={() => { if (xpBalance >= 25) { setXpBalance((x) => x - 25); setPotions((p) => p + 1); } }}
                      className="flex-1 py-1 border border-[#6FE0A4]/50 text-[#6FE0A4] text-[9px] uppercase"
                    >
                      +POTION 25XP ({potions})
                    </button>
                    <button
                      onClick={() => { if (xpBalance >= 40) { setXpBalance((x) => x - 40); setStreakFreezes((f) => f + 1); } }}
                      className="flex-1 py-1 border border-[#38bdf8]/50 text-[#38bdf8] text-[9px] uppercase"
                    >
                      +FREEZE 40XP ({streakFreezes})
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      const rk = getRankForXp(xpBalance).cur;
                      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Mazzaroth Certificate</title><style>body{font-family:Georgia,serif;max-width:720px;margin:32px auto;padding:32px;border:6px double #222;text-align:center}h1{letter-spacing:3px}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{border:1px solid #333;padding:6px;font-family:monospace;font-size:12px}@media print{button{display:none}}</style></head><body><h1>MAZZAROTH ACHIEVEMENT CERTIFICATE</h1><p>Rank <strong>${rk.badge} · ${rk.name}</strong> (${heroClass}) · <strong>${xpBalance} XP</strong> · Cards: <strong>${cardAlbum.length}/${STUDY_CARDS.length}</strong></p><table><tr><th>Subject</th><th>Score</th></tr>${SUBJECTS.map((s) => `<tr><td>${s.label}</td><td>${subjectScores[s.id] || 0} XP</td></tr>`).join('')}</table><p><em>Presented to parent/teacher for real-life recognition &amp; encouragement.</em></p><button onclick="window.print()">PRINT CERTIFICATE</button></body></html>`;
                      const u = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
                      window.open(u, '_blank', 'noopener,noreferrer');
                      setTimeout(() => URL.revokeObjectURL(u), 15000);
                    }}
                    className="w-full py-1.5 border border-[#F0CC66] text-[#F0CC66] font-bold text-[10px] uppercase"
                  >
                    PRINT PARENT CERTIFICATE
                  </button>
                </div>
              </div>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ARMORY_GEAR.map((g) => {
                const owned = ownedGear.includes(g.id);
                const equipped = equippedGear[g.slot] === g.id;
                return (
                  <div key={g.id} className={`border p-4 flex items-center justify-between gap-3 ${cardCls}`}>
                    <div>
                      <div className="font-mono text-[10px] uppercase opacity-65">{g.slot} · +{g.bonusAtk} ATK</div>
                      <div className="text-sm font-bold">{g.name}</div>
                      <div className="font-mono text-xs text-[#F0CC66]">{owned ? 'UNLOCKED' : `${g.cost} XP`}</div>
                    </div>
                    <button onClick={() => buyOrEquip(g)} disabled={!owned && xpBalance < g.cost} className={`px-3 py-1.5 border font-mono text-[11px] font-bold uppercase disabled:opacity-40 ${btnCls}`}>
                      {equipped ? 'EQUIPPED' : owned ? 'EQUIP' : 'UNLOCK'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'binder' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STUDY_CARDS.map((c) => {
              const unlocked = cardAlbum.includes(c.id);
              const rarityCls =
                c.rarity === 'Celestial' ? 'border-[#a78bfa] shadow-[0_0_16px_rgba(167,139,250,0.35)]'
                : c.rarity === 'Gold' ? 'border-[#F0CC66]'
                : c.rarity === 'Rare' ? 'border-[#38bdf8]'
                : 'border-[#34d399]/60';
              return (
                <div key={c.id} className={`border-2 rounded-2xl p-4 space-y-2 ${cardCls} ${unlocked ? rarityCls : 'opacity-45 grayscale'}`}>
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                    <span>{c.num} · {c.subject}</span>
                    <span className="font-bold">{c.rarity}</span>
                  </div>
                  <div className="h-20 border border-current/15 rounded-xl flex items-center justify-center font-mono text-xs font-bold">
                    {unlocked ? c.title : '??? LOCKED ???'}
                  </div>
                  <div className="text-[11px] font-mono opacity-70">{unlocked ? c.ref : 'Win battles to unlock'}</div>
                  <p className="text-xs leading-snug">{unlocked ? c.fact : 'Defeat opponents in Battle Crossword to collect this card.'}</p>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'more' && (
          <div className="space-y-4 pb-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Mini-Game 4: Verse Scramble */}
              <div className={`border p-5 space-y-3 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Verse Scramble · {activeScramble.ref}</span>
                  <button
                    onClick={() => { setScrambleIdx((i) => i + 1); setScramblePick([]); setScrambleSolved(false); playClick(); }}
                    className={`px-2 py-0.5 border font-mono text-[10px] font-bold ${btnCls}`}
                  >
                    NEXT ↻
                  </button>
                </div>
                <div className="min-h-[42px] p-2.5 border border-current/20 font-mono text-sm flex flex-wrap gap-1.5 items-center">
                  {scramblePick.length ? scramblePick.map((w, i) => (
                    <button
                      key={`${w}-${i}`}
                      onClick={() => { if (!scrambleSolved) setScramblePick((p) => p.filter((_, idx) => idx !== i)); }}
                      className="px-2 py-0.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-xs font-bold"
                    >
                      {w}
                    </button>
                  )) : <span className="text-xs opacity-50">Tap words below in the correct order…</span>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {shuffledScramble.map((w, i) => {
                    const usedCount = scramblePick.filter((x) => x === w).length;
                    const totalCount = shuffledScramble.slice(0, i + 1).filter((x) => x === w).length;
                    const isUsed = usedCount >= totalCount;
                    return (
                      <button
                        key={`${w}-${i}`}
                        disabled={isUsed || scrambleSolved}
                        onClick={() => {
                          playClick();
                          const next = [...scramblePick, w];
                          setScramblePick(next);
                          if (next.length === activeScramble.words.length && next.join(' ') === activeScramble.words.join(' ')) {
                            playSuccess();
                            setScrambleSolved(true);
                            recordSubjectXp(activeScramble.subject, 20, 'Verse Scramble');
                            unlockRandomCard(activeScramble.subject);
                          }
                        }}
                        className={`px-2.5 py-1 border font-mono text-xs font-bold disabled:opacity-30 ${btnCls}`}
                      >
                        {w}
                      </button>
                    );
                  })}
                </div>
                {scrambleSolved && <div className="font-mono text-xs font-bold text-[#4ECDC4]">★ SOLVED! +20 XP & Study Card Unlocked!</div>}
              </div>

              {/* Mini-Game 5: Star-Hopper Memory */}
              <div className={`border p-5 space-y-3 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">Star-Hopper Memory ({memMatched.length / 2}/{MEMORY_SYMBOLS.length})</span>
                  <button
                    onClick={() => { setMemFlipped([]); setMemMatched([]); playClick(); }}
                    className={`px-2 py-0.5 border font-mono text-[10px] font-bold ${btnCls}`}
                  >
                    RESET
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {memDeck.map((sym, idx) => {
                    const open = memFlipped.includes(idx) || memMatched.includes(idx);
                    const matched = memMatched.includes(idx);
                    return (
                      <button
                        key={idx}
                        onClick={() => handleMemFlip(idx)}
                        className={`h-14 border font-mono text-[10px] font-bold transition-all ${
                          matched
                            ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4]'
                            : open
                              ? 'border-[#F0CC66] bg-[#F0CC66]/15 text-[#F0CC66]'
                              : `${btnCls} opacity-80`
                        }`}
                      >
                        {open ? sym : '✦'}
                      </button>
                    );
                  })}
                </div>
                {memMatched.length === memDeck.length && (
                  <div className="font-mono text-xs font-bold text-[#F0CC66]">★ CONSTELLATION BOARD CLEARED! +25 XP!</div>
                )}

              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`border p-5 space-y-3 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Offline Subject Mastery Telemetry</div>
                <p className="text-xs opacity-75">Tracks which databases kids earn the most points in to tailor future challenges.</p>
                <div className="space-y-2.5 pt-2">
                  {SUBJECTS.map((s) => {
                    const pts = subjectScores[s.id] || 0;
                    const maxPts = Math.max(50, ...Object.values(subjectScores));
                    return (
                      <div key={s.id} className="space-y-1 font-mono text-xs">
                        <div className="flex justify-between"><span>{s.label}</span><span className="font-bold">{pts} XP</span></div>
                        <div className="h-2 border border-current/20 bg-black/20"><div className="h-full bg-[#4ECDC4]" style={{ width: `${Math.min(100, (pts / maxPts) * 100)}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className={`border p-5 space-y-3 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">Card Binder Progress</div>
                <div className="text-sm font-bold">{cardAlbum.length} / {STUDY_CARDS.length} Collectible Cards Unlocked</div>
                <p className="text-xs opacity-80">Defeat enemies in Battle Crossword or clear Verse Scramble & Star-Hopper Memory to complete your binder!</p>

              </div>
            </div>
            <OrionArcadePack
              isCream={isCream}
              onReward={(sub, xp, label, unlock) => {
                recordSubjectXp(sub, xp, label);
                if (unlock) unlockRandomCard(sub);
              }}
            />
          </div>
        )}

        {tab === 'habits' && (
          <div className="space-y-4">
            {/* Habitica 3-Column RPG Board (Habits +/- | Dailies | To-Dos) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
              <div className={`border p-3 space-y-2 ${cardCls}`}>
                <div className="font-bold text-[#F0CC66] uppercase">Habits (+ / −)</div>
                {rpgHabits.map((h) => (
                  <div key={h.id} className="flex items-center justify-between gap-2 border border-current/15 p-2">
                    <span className="truncate text-[11px]">{h.label}</span>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setRpgHabits((prev) => prev.map((x) => (x.id === h.id ? { ...x, plus: x.plus + 1 } : x)));
                          recordSubjectXp(subject, 10, `Habit: ${h.label}`);
                        }}
                        className="px-2 py-0.5 border border-[#6FE0A4] text-[#6FE0A4] font-bold"
                      >
                        + ({h.plus})
                      </button>
                      <button
                        onClick={() => {
                          setRpgHabits((prev) => prev.map((x) => (x.id === h.id ? { ...x, minus: x.minus + 1 } : x)));
                          setHeroHp((hp) => Math.max(0, hp - 10));
                        }}
                        className="px-2 py-0.5 border border-rose-400 text-rose-300 font-bold"
                      >
                        − ({h.minus})
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className={`border p-3 space-y-2 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#4ECDC4] uppercase">Dailies</span>
                  <button
                    onClick={() => {
                      const missed = rpgDailies.filter((d) => !d.done).length;
                      if (missed > 0) {
                        if (streakFreezes > 0) setStreakFreezes((f) => f - 1);
                        else setHeroHp((hp) => Math.max(0, hp - missed * 10));
                      }
                      setRpgDailies((prev) => prev.map((d) => ({ ...d, done: false })));
                    }}
                    className="px-2 py-0.5 border border-current/25 text-[9px] uppercase"
                  >
                    NEW DAY ↻
                  </button>
                </div>
                {rpgDailies.map((d) => (
                  <label key={d.id} className="flex items-center gap-2 border border-current/15 p-2 cursor-pointer text-[11px]">
                    <input
                      type="checkbox"
                      checked={d.done}
                      onChange={() => {
                        if (!d.done) recordSubjectXp(subject, 15, `Daily: ${d.label}`);
                        setRpgDailies((prev) => prev.map((x) => (x.id === d.id ? { ...x, done: !x.done } : x)));
                      }}
                    />
                    <span className={d.done ? 'line-through opacity-50' : ''}>{d.label}</span>
                  </label>
                ))}
              </div>
              <div className={`border p-3 space-y-2 ${cardCls}`}>
                <div className="font-bold text-[#c084fc] uppercase">To-Dos</div>
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={newTodoText}
                    onChange={(e) => setNewTodoText(e.target.value)}
                    placeholder="Add quest to-do..."
                    className="flex-1 px-2 py-1 border border-current/25 bg-transparent text-[11px]"
                  />
                  <button
                    onClick={() => {
                      if (!newTodoText.trim()) return;
                      setRpgTodos((prev) => [...prev, { id: `td-${Date.now()}`, label: newTodoText.trim(), done: false }]);
                      setNewTodoText('');
                    }}
                    className="px-2 py-1 border border-[#c084fc] text-[#c084fc] font-bold"
                  >
                    +
                  </button>
                </div>
                {rpgTodos.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 border border-current/15 p-2 cursor-pointer text-[11px]">
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={() => {
                        if (!t.done) recordSubjectXp(subject, 20, `To-Do: ${t.label}`);
                        setRpgTodos((prev) => prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
                      }}
                    />
                    <span className={t.done ? 'line-through opacity-50' : ''}>{t.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <Suspense fallback={<div className="p-6 font-mono text-xs opacity-70">Loading Habit Tracker &amp; Character...</div>}>
              <HabitsWorkspace />
            </Suspense>
          </div>
        )}
      </div>
    </div>
  );
};

export default GamesWorkspace;
