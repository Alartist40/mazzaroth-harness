import React, { useEffect, useRef, useState } from 'react';
import * as api from '../api';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

export type BiblicalHeroClass = 'Prophet' | 'Crusader' | 'Samaritan' | 'Berean' | 'Shepherd' | 'Pathfinder';
type LegacyHeroClass = 'Scholar' | 'Explorer' | 'Medic' | 'Guardian';
export type AnyHeroClass = BiblicalHeroClass | LegacyHeroClass;
type Difficulty = 0.5 | 1 | 1.5 | 2;

export function normalizeBiblicalClass(raw: string): BiblicalHeroClass {
  if (raw === 'Prophet' || raw === 'Crusader' || raw === 'Samaritan' || raw === 'Berean' || raw === 'Shepherd' || raw === 'Pathfinder') {
    return raw;
  }
  if (raw === 'Scholar') return 'Prophet';
  if (raw === 'Guardian') return 'Crusader';
  if (raw === 'Medic') return 'Samaritan';
  if (raw === 'Explorer') return 'Pathfinder';
  return 'Prophet';
}

export const BIBLICAL_CLASSES: {
  id: BiblicalHeroClass;
  title: string;
  archetype: string;
  primaryStat: 'INT' | 'STR' | 'CON' | 'PER';
  color: string;
  spritePath: string;
  lore: string;
}[] = [
  { id: 'Prophet', title: 'Prophet', archetype: 'Elijah & Daniel · Wisdom', primaryStat: 'INT', color: '#a78bfa', spritePath: '/resources/orion/classes/prophet.png', lore: 'Seer of Scripture and celestial times; channels high Spirit (MP) into double-XP visions and boss strikes.' },
  { id: 'Crusader', title: 'Crusader', archetype: 'Joshua & Gideon · Valor', primaryStat: 'STR', color: '#facc15', spritePath: '/resources/orion/classes/crusader.png', lore: 'Frontline watchman clad in the Armor of God (Eph 6); deals heavy quest boss damage and shields streaks.' },
  { id: 'Samaritan', title: 'Samaritan', archetype: 'Good Samaritan & Luke · Mercy', primaryStat: 'CON', color: '#6FE0A4', spritePath: '/resources/orion/classes/samaritan.png', lore: 'Compassionate field healer; restores lost HP, brews Balm of Gilead, and protects the household from burnout.' },
  { id: 'Berean', title: 'Berean Scribe', archetype: 'Ezra & Bereans · Diligence', primaryStat: 'PER', color: '#38bdf8', spritePath: '/resources/orion/classes/berean.png', lore: 'Searches the Scriptures daily (Acts 17:11); uncovers rare Sanctuary Eggs, Manna Elixirs, and Gold Coins.' },
  { id: 'Shepherd', title: 'Shepherd', archetype: 'David · Stewardship', primaryStat: 'STR', color: '#fb923c', spritePath: '/resources/orion/classes/shepherd.png', lore: 'Fearless guardian of the flock; slings smooth stones at giant obstacles and sings Psalms of calm restoration.' },
  { id: 'Pathfinder', title: 'Pathfinder', archetype: 'Caleb · Wayfinder', primaryStat: 'PER', color: '#4ECDC4', spritePath: '/resources/orion/classes/pathfinder.png', lore: 'Wilderness scout who wholly follows the Lord; excels at outdoor habits, knot craft, and trail treasures.' },
];

interface HabitItem { id: string; label: string; tag: string; plus: number; minus: number; score: number; diff: Difficulty }
interface DailyItem { id: string; label: string; done: boolean; streak: number; diff: Difficulty }
interface TodoItem { id: string; label: string; done: boolean; diff: Difficulty; subs: { id: string; text: string; done: boolean }[] }
interface CustomReward { id: string; label: string; costGp: number; note: string }

const QUEST_CHAPTERS = [
  { id: 'q1', title: 'Ch.1 · Fog of Sloth', hp: 100, rewardGp: 25, desc: 'Clear morning habits to lift the valley mist.', badge: 'Morning Watchman' },
  { id: 'q2', title: 'Ch.2 · Giant of Elah Valley', hp: 220, rewardGp: 45, desc: 'Five faithful daily stones topple towering procrastination.', badge: 'Champion of Elah' },
  { id: 'q3', title: 'Ch.3 · Walls of Jericho', hp: 320, rewardGp: 60, desc: 'Seven steady circuits of consistency bring down stubborn barriers.', badge: 'Jericho Trumpeter' },
  { id: 'q4', title: 'Ch.4 · Furnace of Babylon', hp: 420, rewardGp: 80, desc: 'Stand firm in temperance, study, and integrity under pressure.', badge: 'Refined Gold' },
  { id: 'q5', title: 'Ch.5 · Tempest of Galilee', hp: 520, rewardGp: 100, desc: 'Keep peace and prayer steady when schedules grow stormy.', badge: 'Galilean Mariner' },
  { id: 'q6', title: 'Ch.6 · Lions’ Den Watch', hp: 650, rewardGp: 125, desc: 'Unbroken devotion three times a day silences every roaring distraction.', badge: 'Daniel’s Seal' },
  { id: 'q7', title: 'Ch.7 · Leviathan of Doubt', hp: 800, rewardGp: 155, desc: 'Deep Scripture and endurance conquer discouragement.', badge: 'Leviathan Victor' },
  { id: 'q8', title: 'Ch.8 · Crown of Patmos', hp: 1000, rewardGp: 200, desc: 'Overcomer’s marathon of faith, service, and wisdom.', badge: 'Overcomer of Patmos' },
];

const CLASS_SKILLS: Record<BiblicalHeroClass, { name: string; cost: number; desc: string; kind: 'xp2' | 'dmg' | 'drop' | 'heal' | 'cleanse' | 'shield' | 'gold' }[]> = {
  Prophet: [
    { name: 'Scroll of Prophecy', cost: 15, desc: '2× XP & GP on next 3 tasks', kind: 'xp2' },
    { name: 'Fire of Carmel', cost: 20, desc: '45 Quest Boss DMG', kind: 'dmg' },
    { name: 'Still Small Voice', cost: 22, desc: 'Restore +25 HP & guaranteed drop', kind: 'drop' },
  ],
  Crusader: [
    { name: 'Shield of Faith', cost: 15, desc: 'Blocks missed-Daily & negative DMG', kind: 'shield' },
    { name: 'Trumpet of Jericho', cost: 18, desc: '42 Quest Boss DMG', kind: 'dmg' },
    { name: 'Sword of the Spirit', cost: 26, desc: '65 Critical Boss DMG', kind: 'dmg' },
  ],
  Samaritan: [
    { name: 'Balm of Gilead', cost: 14, desc: 'Heal +35 HP immediately', kind: 'heal' },
    { name: 'Living Water', cost: 22, desc: 'Full HP restore + Shield active', kind: 'cleanse' },
    { name: 'Oil & Wine', cost: 18, desc: 'Heal +20 HP & +25 Boss DMG', kind: 'dmg' },
  ],
  Berean: [
    { name: 'Berean Lamp', cost: 15, desc: 'Guaranteed Rare Egg or Elixir drop', kind: 'drop' },
    { name: 'Talents Multiplied', cost: 18, desc: '+30 Gold Coins (GP) immediately', kind: 'gold' },
    { name: 'Ezra’s Chronicle', cost: 22, desc: '2× XP on next 3 tasks + 25 DMG', kind: 'xp2' },
  ],
  Shepherd: [
    { name: 'Five Smooth Stones', cost: 18, desc: '50 Boss DMG vs Giants', kind: 'dmg' },
    { name: 'Psalm 23 Calm', cost: 15, desc: 'Heal +30 HP', kind: 'heal' },
    { name: 'Green Pastures', cost: 20, desc: 'Shield streaks + Rare Drop', kind: 'drop' },
  ],
  Pathfinder: [
    { name: 'Polaris Bearing', cost: 15, desc: '35 Boss DMG & +15 GP', kind: 'gold' },
    { name: 'Trailblazer Cache', cost: 16, desc: 'Finds Sanctuary Egg or Elixir', kind: 'drop' },
    { name: 'Caleb’s Mountain', cost: 24, desc: '55 Boss DMG ("Give me this mountain!")', kind: 'dmg' },
  ],
};

const EGGS = ['Dove Egg', 'Lamb Egg', 'Lion Cub Egg', 'Eagle Egg', 'Ibex Egg', 'Owl Egg', 'Olive Foal Egg', 'Camel Egg'];
const POTIONS = ['Starlight Elixir', 'Golden Manna Elixir', 'Cedar Forest Elixir', 'Sapphire River Elixir', 'Sinai Ember Elixir'];

export const HabiticaRpgBoard: React.FC<{
  heroClass: AnyHeroClass;
  onSelectClass?: (c: BiblicalHeroClass) => void;
  xpBalance: number;
  heroHp: number;
  setHeroHp: React.Dispatch<React.SetStateAction<number>>;
  onEarnXp: (pts: number, reason: string) => void;
  cardCls: string;
  childrenHistory?: React.ReactNode;
}> = ({ heroClass: rawClass, onSelectClass, xpBalance, heroHp, setHeroHp, onEarnXp, cardCls, childrenHistory }) => {
  const activeClass = normalizeBiblicalClass(rawClass);
  const classMeta = BIBLICAL_CLASSES.find((c) => c.id === activeClass) || BIBLICAL_CLASSES[0];

  const [mp, setMp] = useState(35);
  const [gold, setGold] = useState(45);
  const [tavernRest, setTavernRest] = useState(false);
  const [doubleXpCharges, setDoubleXpCharges] = useState(0);
  const [shieldActive, setShieldActive] = useState(false);
  const [stats, setStats] = useState({ str: 2, int: 2, con: 2, per: 2 });
  const [questIdx, setQuestIdx] = useState(0);
  const [questHp, setQuestHp] = useState(QUEST_CHAPTERS[0].hp);
  const [stickers, setStickers] = useState<string[]>(['Covenant Initiate']);
  const [inventory, setInventory] = useState({
    eggs: ['Dove Egg', 'Lamb Egg'] as string[],
    potions: ['Starlight Elixir', 'Golden Manna Elixir'] as string[],
    food: 3,
    hatched: ['Starlight Dove'] as string[],
    mounts: ['Golden Olive Foal'] as string[],
    activePet: 'Starlight Dove',
    activeMount: 'Golden Olive Foal',
  });

  const [habits, setHabits] = useState<HabitItem[]>([
    { id: 'h1', label: 'Morning Watch / Scripture & Prayer', tag: 'Spirit', plus: 2, minus: 0, score: 3, diff: 1 },
    { id: 'h2', label: 'Drink Clean Water & Temperance', tag: 'Health', plus: 3, minus: 0, score: 3, diff: 1 },
    { id: 'h3', label: 'Outdoor Exercise / Knot & Trail Practice', tag: 'Field', plus: 1, minus: 0, score: 1, diff: 1.5 },
    { id: 'h4', label: 'Kindness / Household Encouragement', tag: 'Service', plus: 1, minus: 0, score: 2, diff: 1 },
  ]);
  const [newHabitText, setNewHabitText] = useState('');

  const [dailies, setDailies] = useState<DailyItem[]>([
    { id: 'd1', label: '15m Sanctuary Bible or EGW Reading', done: false, streak: 3, diff: 1 },
    { id: 'd2', label: 'Academy Flashcard or Honor Module', done: false, streak: 2, diff: 1.5 },
    { id: 'd3', label: 'Tidy Room & Family Chores', done: false, streak: 4, diff: 1 },
  ]);
  const [newDailyText, setNewDailyText] = useState('');

  const [todos, setTodos] = useState<TodoItem[]>([
    {
      id: 't1',
      label: 'Complete 1 Pathfinder Honor Course in Academy',
      done: false,
      diff: 1.5,
      subs: [
        { id: 's1', text: 'Read all 3 modules', done: true },
        { id: 's2', text: 'Pass Evaluation Quiz', done: false },
      ],
    },
    { id: 't2', label: 'Explore 1 Full 3D Story Trail in Terra', done: false, diff: 1, subs: [] },
  ]);
  const [newTodo, setNewTodo] = useState('');
  const [newSubText, setNewSubText] = useState<Record<string, string>>({});

  const [rewards, setRewards] = useState<CustomReward[]>([
    { id: 'r1', label: '30m Family Board / Trivia Game Night', costGp: 40, note: 'Redeem with Parent' },
    { id: 'r2', label: 'Pick Special Sabbath / Weekend Meal', costGp: 75, note: 'Redeem with Parent' },
    { id: 'r3', label: 'Nature Hike or Stargazing Outing', costGp: 110, note: 'Family Expedition' },
  ]);
  const [newRewardLabel, setNewRewardLabel] = useState('');
  const [newRewardCost, setNewRewardCost] = useState('50');

  const [showHistory, setShowHistory] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [showClasses, setShowClasses] = useState(false);
  const [dropLog, setDropLog] = useState<string | null>(null);
  const [failedSprites, setFailedSprites] = useState<Record<string, boolean>>({});
  const hydrated = useRef(false);

  const level = Math.max(1, Math.floor(xpBalance / 100) + 1);
  const spentStatPts = stats.str + stats.int + stats.con + stats.per - 8;
  const freeStatPts = Math.max(0, level + 1 - Math.max(0, spentStatPts));
  const maxHp = 100 + (stats.con - 1) * 10;
  const maxMp = 50 + (stats.int - 1) * 10;
  const curQuest = QUEST_CHAPTERS[questIdx % QUEST_CHAPTERS.length];

  useEffect(() => {
    api.getAcademyPack('orion_habitica_state').then((res) => {
      const p = res?.pack || res;
      if (p && typeof p === 'object') {
        if (typeof p.mp === 'number') setMp(p.mp);
        if (typeof p.gold === 'number') setGold(p.gold);
        if (typeof p.tavernRest === 'boolean') setTavernRest(p.tavernRest);
        if (p.stats) setStats(p.stats);
        if (typeof p.questIdx === 'number') setQuestIdx(p.questIdx);
        if (typeof p.questHp === 'number') setQuestHp(p.questHp);
        if (Array.isArray(p.stickers) && p.stickers.length) setStickers(p.stickers);
        if (p.inventory) setInventory((prev) => ({ ...prev, ...p.inventory }));
        if (Array.isArray(p.habits) && p.habits.length) setHabits(p.habits.map((h: any) => ({ tag: 'Habit', ...h })));
        if (Array.isArray(p.dailies) && p.dailies.length) setDailies(p.dailies);
        if (Array.isArray(p.todos) && p.todos.length) setTodos(p.todos);
        if (Array.isArray(p.rewards) && p.rewards.length) setRewards(p.rewards);
      }
      hydrated.current = true;
    }).catch(() => { hydrated.current = true; });
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const tid = window.setTimeout(() => {
      api.saveAcademyPack('orion_habitica_state', {
        mp, gold, tavernRest, stats, questIdx, questHp, stickers, inventory, habits, dailies, todos, rewards,
      }).catch(() => {});
    }, 650);
    return () => clearTimeout(tid);
  }, [mp, gold, tavernRest, stats, questIdx, questHp, stickers, inventory, habits, dailies, todos, rewards]);

  const dealQuestDmg = (dmg: number) => {
    const nextHp = questHp - dmg;
    if (nextHp <= 0) {
      playSuccess();
      setStickers((s) => (s.includes(curQuest.badge) ? s : [...s, curQuest.badge]));
      setGold((g) => g + curQuest.rewardGp);
      const nextIdx = (questIdx + 1) % QUEST_CHAPTERS.length;
      setQuestIdx(nextIdx);
      setQuestHp(QUEST_CHAPTERS[nextIdx].hp);
      setDropLog(`★ BOSS DEFEATED! Earned "${curQuest.badge}" & +${curQuest.rewardGp} GP!`);
    } else {
      setQuestHp(nextHp);
    }
  };

  const maybeDropLoot = (guaranteed = false) => {
    const perBonus = activeClass === 'Berean' || activeClass === 'Pathfinder' ? 0.14 : 0;
    const chance = Math.min(0.9, 0.35 + (stats.per - 1) * 0.07 + perBonus);
    if (!guaranteed && Math.random() > chance) return;
    const roll = Math.random();
    if (roll < 0.38) {
      const egg = EGGS[Math.floor(Math.random() * EGGS.length)];
      setInventory((inv) => ({ ...inv, eggs: [...inv.eggs, egg] }));
      setDropLog(`★ Sanctuary Drop: Found ${egg}!`);
    } else if (roll < 0.74) {
      const pot = POTIONS[Math.floor(Math.random() * POTIONS.length)];
      setInventory((inv) => ({ ...inv, potions: [...inv.potions, pot] }));
      setDropLog(`★ Sanctuary Drop: Found ${pot}!`);
    } else {
      setInventory((inv) => ({ ...inv, food: inv.food + 1 }));
      setDropLog('★ Sanctuary Drop: Found Manna Grain (+1 Pet Food)!');
    }
  };

  const rewardTask = (diff: Difficulty, reason: string) => {
    const classXpMult = activeClass === 'Prophet' ? 1.15 : 1;
    const mult = (doubleXpCharges > 0 ? 2 : 1) * diff * (1 + (stats.int - 1) * 0.05) * classXpMult;
    if (doubleXpCharges > 0) setDoubleXpCharges((c) => c - 1);
    const pts = Math.round(14 * mult);
    const gpEarned = Math.max(3, Math.round(6 * diff + (stats.per - 1) * 1.5));
    const strBonus = activeClass === 'Crusader' || activeClass === 'Shepherd' ? 6 : 0;
    const dmg = Math.round(12 * diff + (stats.str - 1) * 3 + strBonus);
    onEarnXp(pts, reason);
    setGold((g) => g + gpEarned);
    setMp((m) => Math.min(maxMp, m + 6));
    dealQuestDmg(dmg);
    maybeDropLoot();
  };

  const tempBorder = (score: number) =>
    score >= 4 ? 'border-[#F0CC66]' : score >= 2 ? 'border-[#38bdf8]' : score <= -2 ? 'border-rose-400' : 'border-current/20';
  const diffLabel = (d: Difficulty) => (d === 0.5 ? 'TRV' : d === 1 ? 'ESY' : d === 1.5 ? 'MED' : 'HRD');
  const nextDiff = (d: Difficulty): Difficulty => (d === 0.5 ? 1 : d === 1 ? 1.5 : d === 1.5 ? 2 : 0.5);

  return (
    <div className="space-y-3 font-mono text-xs pb-6">
      {/* Character Hero Header + Party Boss Quest Bar */}
      <div className={`border p-3.5 space-y-2.5 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Avatar / Class Crest Slot (loads custom artwork if placed in /resources/orion/classes/<id>.png) */}
            <div
              className="w-12 h-12 border-2 flex items-center justify-center shrink-0 overflow-hidden bg-black/30"
              style={{ borderColor: classMeta.color }}
              title={`${classMeta.title} (${classMeta.archetype})`}
            >
              {!failedSprites[classMeta.id] ? (
                <img
                  src={classMeta.spritePath}
                  alt={classMeta.title}
                  className="w-full h-full object-cover"
                  onError={() => setFailedSprites((p) => ({ ...p, [classMeta.id]: true }))}
                />
              ) : (
                <span className="font-black text-sm" style={{ color: classMeta.color }}>
                  {classMeta.title.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm" style={{ color: classMeta.color }}>
                  LV.{level} {classMeta.title.toUpperCase()}
                </span>
                <span className="text-[10px] opacity-75">({classMeta.archetype})</span>
                {shieldActive && <span className="px-1.5 py-0.5 border border-[#4ECDC4] text-[#4ECDC4] text-[9px] font-bold">SHIELDED</span>}
                {doubleXpCharges > 0 && <span className="px-1.5 py-0.5 border border-[#a78bfa] text-[#a78bfa] text-[9px] font-bold">2× XP ({doubleXpCharges})</span>}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] pt-0.5">
                <span className="text-rose-400 font-bold">♥ {heroHp}/{maxHp} HP</span>
                <span className="text-[#38bdf8] font-bold">⚡ {mp}/{maxMp} MP</span>
                <span className="text-[#F0CC66] font-bold">◈ {gold} GP</span>
                <span className="text-[#6FE0A4]">Pet: {inventory.activePet || 'None'}</span>
                {inventory.activeMount && <span className="text-[#fb923c]">Mount: {inventory.activeMount}</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            <button
              onClick={() => { playClick(); setShowClasses((v) => !v); }}
              className="px-2.5 py-1 border border-[#a78bfa] text-[#a78bfa] uppercase font-bold"
            >
              CLASSES (6) ▾
            </button>
            <button
              onClick={() => { playToggle(); setTavernRest((r) => !r); }}
              className={`px-2.5 py-1 border uppercase ${tavernRest ? 'border-[#6FE0A4] bg-[#6FE0A4]/20 text-[#6FE0A4] font-bold' : 'border-current/25'}`}
              title="Rest in the Sanctuary Inn while sick or traveling so missed Dailies deal 0 damage"
            >
              {tavernRest ? 'INN: RESTING' : 'INN: ACTIVE'}
            </button>
            <button
              onClick={() => setShowStickers((s) => !s)}
              className="px-2.5 py-1 border border-[#F0CC66]/70 text-[#F0CC66] uppercase font-bold"
            >
              BADGES &amp; STABLES ({stickers.length + inventory.hatched.length + inventory.mounts.length})
            </button>
            <button onClick={() => setShowHistory((h) => !h)} className="px-2.5 py-1 border border-current/25 uppercase">
              28D GRID ▾
            </button>
          </div>
        </div>

        {/* Active Quest Boss Bar */}
        <div className="pt-1 border-t border-current/15 space-y-1">
          <div className="flex flex-wrap items-center justify-between text-[11px]">
            <span className="font-bold text-[#4ECDC4]">⚔ QUEST: {curQuest.title} — <span className="font-normal opacity-80">{curQuest.desc}</span></span>
            <span className="font-bold text-rose-400">{questHp} / {curQuest.hp} BOSS HP (+{curQuest.rewardGp} GP)</span>
          </div>
          <div className="h-2 w-full bg-black/35 overflow-hidden border border-current/15">
            <div className="h-full bg-gradient-to-r from-rose-500 to-[#F0CC66] transition-all duration-300" style={{ width: `${Math.max(0, Math.min(100, (questHp / curQuest.hp) * 100))}%` }} />
          </div>
        </div>
      </div>

      {/* Biblical Class Picker Drawer */}
      {showClasses && (
        <div className={`border p-3.5 space-y-2.5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#a78bfa] uppercase">Choose Your Biblical Calling (Switch Anytime)</span>
            <button onClick={() => setShowClasses(false)} className="px-2 border border-current/25">✕</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {BIBLICAL_CLASSES.map((bc) => {
              const picked = bc.id === activeClass;
              return (
                <button
                  key={bc.id}
                  onClick={() => {
                    playSuccess();
                    onSelectClass?.(bc.id);
                    setDropLog(`★ Swore calling as ${bc.title} (${bc.archetype})`);
                  }}
                  className={`text-left p-2.5 border transition-all space-y-1 ${picked ? 'border-[#F0CC66] bg-[#F0CC66]/10' : 'border-current/20 hover:border-current/50'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs" style={{ color: bc.color }}>{bc.title}</span>
                    <span className="text-[9.5px] px-1.5 border border-current/25">+{bc.primaryStat}</span>
                  </div>
                  <div className="text-[10px] opacity-75">{bc.archetype}</div>
                  <p className="text-[10.5px] leading-snug opacity-90 font-sans">{bc.lore}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {dropLog && (
        <div className="px-3 py-1.5 border border-[#4ECDC4] bg-[#4ECDC4]/10 text-[#4ECDC4] flex justify-between items-center text-[11px]">
          <span>{dropLog}</span>
          <button onClick={() => setDropLog(null)} className="px-1">✕</button>
        </div>
      )}

      {/* Skills, Attributes & Sanctuary Stables Strip */}
      <div className={`border p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 text-[11px] ${cardCls}`}>
        <div className="lg:col-span-5 space-y-1.5">
          <div className="font-bold text-[#38bdf8] uppercase">{classMeta.title} Skills (Spend MP)</div>
          <div className="flex flex-wrap gap-1.5">
            {CLASS_SKILLS[activeClass].map((sk) => (
              <button
                key={sk.name}
                disabled={mp < sk.cost}
                title={sk.desc}
                onClick={() => {
                  setMp((m) => m - sk.cost);
                  playSuccess();
                  if (sk.kind === 'xp2') { setDoubleXpCharges(3); dealQuestDmg(15); }
                  else if (sk.kind === 'dmg') dealQuestDmg(sk.cost >= 24 ? 60 : 42);
                  else if (sk.kind === 'drop') { setHeroHp((h) => Math.min(maxHp, h + 15)); maybeDropLoot(true); }
                  else if (sk.kind === 'heal') setHeroHp((h) => Math.min(maxHp, h + 35));
                  else if (sk.kind === 'cleanse') { setHeroHp(maxHp); setShieldActive(true); }
                  else if (sk.kind === 'shield') setShieldActive(true);
                  else if (sk.kind === 'gold') { setGold((g) => g + 30); dealQuestDmg(25); }
                  setDropLog(`⚡ ${sk.name}: ${sk.desc}`);
                }}
                className="px-2 py-1 border border-[#38bdf8]/60 hover:bg-[#38bdf8]/15 text-[#38bdf8] disabled:opacity-35 text-[10px]"
              >
                {sk.name} ({sk.cost}MP)
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1.5">
          <div className="font-bold text-[#F0CC66] uppercase">Stats ({freeStatPts} Pts)</div>
          <div className="flex flex-wrap gap-1.5">
            {(['str', 'int', 'con', 'per'] as const).map((k) => (
              <button
                key={k}
                disabled={freeStatPts <= 0}
                onClick={() => { setStats((s) => ({ ...s, [k]: s[k] + 1 })); playClick(); }}
                className="px-2 py-1 border border-current/30 hover:border-[#F0CC66] disabled:opacity-60 uppercase text-[10px]"
              >
                {k}: {stats[k]}{freeStatPts > 0 ? ' +' : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-1.5">
          <div className="font-bold text-[#6FE0A4] uppercase">
            Sanctuary Stables ({inventory.eggs.length} Eggs · {inventory.potions.length} Elixirs · {inventory.food} Grain)
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              disabled={inventory.eggs.length === 0 || inventory.potions.length === 0}
              onClick={() => {
                const egg = inventory.eggs[0].replace(' Egg', '');
                const pot = inventory.potions[0].replace(' Elixir', '').replace(' Potion', '');
                const petName = `${pot} ${egg}`;
                setInventory((inv) => ({
                  ...inv,
                  eggs: inv.eggs.slice(1),
                  potions: inv.potions.slice(1),
                  hatched: [...inv.hatched, petName],
                  activePet: petName,
                }));
                setDropLog(`★ Hatched Sanctuary Companion: ${petName}!`);
                playSuccess();
              }}
              className="px-2.5 py-1 border border-[#6FE0A4] text-[#6FE0A4] disabled:opacity-35 text-[10px] uppercase font-bold"
            >
              HATCH COMPANION
            </button>
            <button
              disabled={inventory.food <= 0 || inventory.hatched.length === 0}
              onClick={() => {
                const pet = inventory.hatched[0];
                const mountName = `${pet} Steed`;
                setInventory((inv) => ({
                  ...inv,
                  food: inv.food - 1,
                  hatched: inv.hatched.slice(1),
                  mounts: [...inv.mounts, mountName],
                  activeMount: mountName,
                }));
                setDropLog(`★ Raised Noble Mount: ${mountName}!`);
                playSuccess();
              }}
              className="px-2.5 py-1 border border-[#F0CC66] text-[#F0CC66] disabled:opacity-35 text-[10px] uppercase font-bold"
            >
              RAISE MOUNT
            </button>
          </div>
        </div>
      </div>

      {/* Badges, Pets & Mounts Showcase */}
      {showStickers && (
        <div className={`border p-4 space-y-3 ${cardCls}`}>
          <div className="flex justify-between items-center font-bold text-[#F0CC66]">
            <span>BADGES, COMPANION PETS &amp; MOUNTS (SHOW PARENT / TEACHER)</span>
            <button onClick={() => setShowStickers(false)} className="px-2 border border-current/25">✕</button>
          </div>
          <div className="space-y-2">
            <div className="text-[10px] uppercase opacity-70">Quest Badges</div>
            <div className="flex flex-wrap gap-2">
              {stickers.map((st, i) => (
                <span key={i} className="px-2.5 py-1 border border-[#F0CC66] bg-[#F0CC66]/10 text-[#F0CC66] font-bold">
                  ★ {st}
                </span>
              ))}
            </div>
            <div className="text-[10px] uppercase opacity-70 pt-1">Companions &amp; Mounts (Click to Equip)</div>
            <div className="flex flex-wrap gap-2">
              {inventory.hatched.map((pet, i) => (
                <button
                  key={`pet-${i}`}
                  onClick={() => { setInventory((inv) => ({ ...inv, activePet: pet })); playClick(); }}
                  className={`px-2.5 py-1 border text-[10.5px] font-bold ${inventory.activePet === pet ? 'border-[#6FE0A4] bg-[#6FE0A4]/20 text-[#6FE0A4]' : 'border-current/25'}`}
                >
                  🐾 {pet}
                </button>
              ))}
              {inventory.mounts.map((mt, i) => (
                <button
                  key={`mt-${i}`}
                  onClick={() => { setInventory((inv) => ({ ...inv, activeMount: mt })); playClick(); }}
                  className={`px-2.5 py-1 border text-[10.5px] font-bold ${inventory.activeMount === mt ? 'border-[#fb923c] bg-[#fb923c]/20 text-[#fb923c]' : 'border-current/25'}`}
                >
                  🐎 {mt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full 4-Column Habitica Board: Habits | Dailies | To-Dos | Gold Rewards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* COL 1: HABITS */}
        <div className={`border p-3 space-y-2 ${cardCls}`}>
          <div className="font-bold text-[#F0CC66] uppercase">1 · Habits (+ / −)</div>
          <div className="flex gap-1">
            <input
              type="text"
              value={newHabitText}
              onChange={(e) => setNewHabitText(e.target.value)}
              placeholder="Add habit…"
              className="flex-1 px-2 py-1 border border-current/25 bg-transparent text-[11px]"
            />
            <button
              onClick={() => {
                if (!newHabitText.trim()) return;
                setHabits((p) => [...p, { id: `hb-${Date.now()}`, label: newHabitText.trim(), tag: 'Custom', plus: 0, minus: 0, score: 0, diff: 1 }]);
                setNewHabitText('');
              }}
              className="px-2.5 border border-[#F0CC66] text-[#F0CC66] font-bold"
            >
              +
            </button>
          </div>
          <div className="space-y-1.5">
            {habits.map((h) => (
              <div key={h.id} className={`flex items-center justify-between gap-1.5 border p-2 ${tempBorder(h.score)}`}>
                <button
                  onClick={() => setHabits((p) => p.map((x) => (x.id === h.id ? { ...x, diff: nextDiff(x.diff) } : x)))}
                  className="px-1 border border-current/25 text-[9px] shrink-0"
                  title="Cycle difficulty multiplier"
                >
                  {diffLabel(h.diff)}
                </button>
                <span className="text-[11px] leading-snug flex-1">{h.label}</span>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => {
                      setHabits((p) => p.map((x) => (x.id === h.id ? { ...x, plus: x.plus + 1, score: x.score + 1 } : x)));
                      rewardTask(h.diff, h.label);
                    }}
                    className="px-2 py-0.5 border border-[#6FE0A4] text-[#6FE0A4] font-bold"
                  >
                    +{h.plus}
                  </button>
                  <button
                    onClick={() => {
                      setHabits((p) => p.map((x) => (x.id === h.id ? { ...x, minus: x.minus + 1, score: x.score - 1 } : x)));
                      if (shieldActive) {
                        setShieldActive(false);
                        setDropLog('Shield of Faith blocked negative habit damage!');
                      } else {
                        setHeroHp((hp) => Math.max(0, hp - Math.round(8 * h.diff)));
                      }
                    }}
                    className="px-1.5 py-0.5 border border-rose-400/70 text-rose-300"
                  >
                    −{h.minus}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* COL 2: DAILIES */}
        <div className={`border p-3 space-y-2 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#4ECDC4] uppercase">2 · Dailies (Streaks)</span>
            <button
              onClick={() => {
                if (!tavernRest && !shieldActive) {
                  const missed = dailies.filter((d) => !d.done).length;
                  if (missed > 0) setHeroHp((hp) => Math.max(0, hp - missed * 8));
                }
                setShieldActive(false);
                setDailies((p) => p.map((d) => ({ ...d, streak: d.done ? d.streak : 0, done: false })));
                setDropLog('New day started — fresh Daily checklist ready!');
              }}
              className="px-2 py-0.5 border border-current/25 text-[9px] uppercase hover:border-[#4ECDC4]"
            >
              NEW DAY ↻
            </button>
          </div>
          <div className="flex gap-1">
            <input
              type="text"
              value={newDailyText}
              onChange={(e) => setNewDailyText(e.target.value)}
              placeholder="Add daily duty…"
              className="flex-1 px-2 py-1 border border-current/25 bg-transparent text-[11px]"
            />
            <button
              onClick={() => {
                if (!newDailyText.trim()) return;
                setDailies((p) => [...p, { id: `dl-${Date.now()}`, label: newDailyText.trim(), done: false, streak: 0, diff: 1 }]);
                setNewDailyText('');
              }}
              className="px-2.5 border border-[#4ECDC4] text-[#4ECDC4] font-bold"
            >
              +
            </button>
          </div>
          <div className="space-y-1.5">
            {dailies.map((d) => (
              <div key={d.id} className={`flex items-center justify-between gap-2 border p-2 text-[11px] ${tempBorder(d.streak)}`}>
                <label className="flex items-center gap-2 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={d.done}
                    onChange={() => {
                      if (!d.done) rewardTask(d.diff, d.label);
                      setDailies((p) => p.map((x) => (x.id === d.id ? { ...x, done: !x.done, streak: !x.done ? x.streak + 1 : Math.max(0, x.streak - 1) } : x)));
                    }}
                  />
                  <span className={d.done ? 'line-through opacity-50' : ''}>{d.label}</span>
                </label>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[9.5px] text-[#F0CC66] font-bold">{d.streak}d</span>
                  <button
                    onClick={() => setDailies((p) => p.map((x) => (x.id === d.id ? { ...x, diff: nextDiff(x.diff) } : x)))}
                    className="px-1 border border-current/25 text-[9px]"
                  >
                    {diffLabel(d.diff)}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* COL 3: TO-DOS */}
        <div className={`border p-3 space-y-2 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#c084fc] uppercase">3 · Quests &amp; To-Dos</span>
            {todos.some((t) => t.done) && (
              <button
                onClick={() => setTodos((p) => p.filter((t) => !t.done))}
                className="px-1.5 py-0.5 border border-current/25 text-[9px] uppercase"
              >
                CLEAR DONE
              </button>
            )}
          </div>
          <div className="flex gap-1">
            <input
              type="text"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              placeholder="Add project / quest…"
              className="flex-1 px-2 py-1 border border-current/25 bg-transparent text-[11px]"
            />
            <button
              onClick={() => {
                if (!newTodo.trim()) return;
                setTodos((p) => [...p, { id: `td-${Date.now()}`, label: newTodo.trim(), done: false, diff: 1, subs: [] }]);
                setNewTodo('');
              }}
              className="px-2.5 border border-[#c084fc] text-[#c084fc] font-bold"
            >
              +
            </button>
          </div>
          <div className="space-y-1.5">
            {todos.map((t) => (
              <div key={t.id} className="border border-current/20 p-2 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={() => {
                        if (!t.done) rewardTask(t.diff, t.label);
                        setTodos((p) => p.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
                      }}
                    />
                    <span className={t.done ? 'line-through opacity-50' : ''}>{t.label}</span>
                  </label>
                  <button
                    onClick={() => setTodos((p) => p.map((x) => (x.id === t.id ? { ...x, diff: nextDiff(x.diff) } : x)))}
                    className="px-1 border border-current/25 text-[9px]"
                  >
                    {diffLabel(t.diff)}
                  </button>
                </div>
                {t.subs.length > 0 && (
                  <div className="pl-4 space-y-0.5 text-[10px] opacity-85">
                    {t.subs.map((sb) => (
                      <label key={sb.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sb.done}
                          onChange={() => {
                            if (!sb.done) { onEarnXp(5, sb.text); setGold((g) => g + 2); }
                            setTodos((p) => p.map((x) => (x.id === t.id ? { ...x, subs: x.subs.map((s) => (s.id === sb.id ? { ...s, done: !s.done } : s)) } : x)));
                          }}
                        />
                        <span className={sb.done ? 'line-through opacity-50' : ''}>{sb.text}</span>
                      </label>
                    ))}
                  </div>
                )}
                <div className="pl-4 flex gap-1">
                  <input
                    value={newSubText[t.id] || ''}
                    onChange={(e) => setNewSubText((p) => ({ ...p, [t.id]: e.target.value }))}
                    placeholder="+ checklist step"
                    className="flex-1 px-1.5 py-0.5 border border-current/15 bg-transparent text-[10px]"
                  />
                  <button
                    onClick={() => {
                      const txt = (newSubText[t.id] || '').trim();
                      if (!txt) return;
                      setTodos((p) => p.map((x) => (x.id === t.id ? { ...x, subs: [...x.subs, { id: `sb-${Date.now()}`, text: txt, done: false }] } : x)));
                      setNewSubText((p) => ({ ...p, [t.id]: '' }));
                    }}
                    className="px-1.5 border border-current/25 text-[10px]"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* COL 4: GOLD REWARDS & MARKET */}
        <div className={`border p-3 space-y-2 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#6FE0A4] uppercase">4 · Rewards ({gold} GP)</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px]">
            <button
              disabled={gold < 15}
              onClick={() => { setGold((g) => g - 15); setHeroHp((h) => Math.min(maxHp, h + 30)); playSuccess(); setDropLog('Drank Healing Tonic (+30 HP)'); }}
              className="p-1.5 border border-rose-400/60 text-rose-300 disabled:opacity-35 font-bold"
            >
              ♥ Tonic (15 GP)
            </button>
            <button
              disabled={gold < 25}
              onClick={() => { setGold((g) => g - 25); maybeDropLoot(true); playSuccess(); }}
              className="p-1.5 border border-[#F0CC66]/70 text-[#F0CC66] disabled:opacity-35 font-bold"
            >
              ★ Mystery Egg (25 GP)
            </button>
          </div>

          <div className="flex gap-1 pt-1">
            <input
              value={newRewardLabel}
              onChange={(e) => setNewRewardLabel(e.target.value)}
              placeholder="Parent/self reward…"
              className="flex-1 px-2 py-1 border border-current/25 bg-transparent text-[10.5px]"
            />
            <input
              value={newRewardCost}
              onChange={(e) => setNewRewardCost(e.target.value)}
              className="w-12 px-1 py-1 border border-current/25 bg-transparent text-[10.5px] text-center"
            />
            <button
              onClick={() => {
                if (!newRewardLabel.trim()) return;
                const c = Math.max(5, parseInt(newRewardCost, 10) || 40);
                setRewards((p) => [...p, { id: `rw-${Date.now()}`, label: newRewardLabel.trim(), costGp: c, note: 'Custom Reward' }]);
                setNewRewardLabel('');
              }}
              className="px-2 border border-[#6FE0A4] text-[#6FE0A4] font-bold"
            >
              +
            </button>
          </div>

          <div className="space-y-1.5">
            {rewards.map((rw) => (
              <div key={rw.id} className="border border-current/20 p-2 flex items-center justify-between gap-2 text-[11px]">
                <div className="min-w-0">
                  <div className="font-bold leading-snug">{rw.label}</div>
                  <div className="text-[9.5px] opacity-65">{rw.note}</div>
                </div>
                <button
                  disabled={gold < rw.costGp}
                  onClick={() => {
                    setGold((g) => g - rw.costGp);
                    playSuccess();
                    setStickers((s) => [...s, `Redeemed: ${rw.label}`]);
                    setDropLog(`★ Redeemed "${rw.label}" — show Badge Wall to parent/teacher!`);
                  }}
                  className="px-2 py-1 border border-[#F0CC66] text-[#F0CC66] disabled:opacity-35 text-[10px] font-bold shrink-0"
                >
                  {rw.costGp} GP
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showHistory && childrenHistory}
    </div>
  );
};
