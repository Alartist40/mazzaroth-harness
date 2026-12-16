import React, { useEffect, useRef, useState } from 'react';
import * as api from '../api';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

type HeroClass = 'Scholar' | 'Explorer' | 'Medic' | 'Guardian';
type Difficulty = 0.5 | 1 | 1.5 | 2;

interface HabitItem { id: string; label: string; plus: number; minus: number; score: number; diff: Difficulty }
interface DailyItem { id: string; label: string; done: boolean; streak: number; diff: Difficulty }
interface TodoItem { id: string; label: string; done: boolean; diff: Difficulty; subs: { id: string; text: string; done: boolean }[] }

const QUEST_CHAPTERS = [
  { id: 'q1', title: 'Ch.1 · The Fog of Laziness', hp: 100, desc: 'Clear daily habits to lift the morning mist.', badge: 'Mist Breaker' },
  { id: 'q2', title: 'Ch.2 · The Iron Sentinel', hp: 250, desc: 'Steady study and teamwork crack its armor.', badge: 'Sentinel Slayer' },
  { id: 'q3', title: 'Ch.3 · Leviathan of Doubt', hp: 500, desc: 'Final trial of discipline, faith, and courage.', badge: 'Leviathan Victor' },
];

const CLASS_SKILLS: Record<HeroClass, { name: string; cost: number; desc: string }[]> = {
  Scholar: [
    { name: 'Burst of Wisdom', cost: 15, desc: '2× XP on next 3 tasks' },
    { name: 'Illuminate', cost: 20, desc: '+25 Quest Boss DMG' },
  ],
  Explorer: [
    { name: 'Pathfinder Sprint', cost: 15, desc: '35 instant Boss DMG' },
    { name: 'Track Drops', cost: 15, desc: 'Guaranteed Egg/Food drop' },
  ],
  Medic: [
    { name: 'Field Poultice', cost: 15, desc: 'Heal +30 HP' },
    { name: 'Cleanse', cost: 20, desc: 'Full HP +10 MP' },
  ],
  Guardian: [
    { name: 'Shield Wall', cost: 15, desc: 'Block missed-Daily DMG' },
    { name: 'Fortify', cost: 20, desc: '+20 DMG & +15 HP' },
  ],
};

const EGGS = ['Owl Egg', 'Ibex Egg', 'Fox Egg', 'Dove Egg'];
const POTIONS = ['Starlight Potion', 'Forest Potion', 'Golden Potion'];

export const HabiticaRpgBoard: React.FC<{
  heroClass: HeroClass;
  xpBalance: number;
  heroHp: number;
  setHeroHp: React.Dispatch<React.SetStateAction<number>>;
  onEarnXp: (pts: number, reason: string) => void;
  cardCls: string;
  childrenHistory?: React.ReactNode;
}> = ({ heroClass, xpBalance, heroHp, setHeroHp, onEarnXp, cardCls, childrenHistory }) => {
  const [mp, setMp] = useState(30);
  const [tavernRest, setTavernRest] = useState(false);
  const [doubleXpCharges, setDoubleXpCharges] = useState(0);
  const [shieldActive, setShieldActive] = useState(false);
  const [stats, setStats] = useState({ str: 1, int: 1, con: 1, per: 1 });
  const [questIdx, setQuestIdx] = useState(0);
  const [questHp, setQuestHp] = useState(QUEST_CHAPTERS[0].hp);
  const [stickers, setStickers] = useState<string[]>(['Pathfinder Initiate']);
  const [inventory, setInventory] = useState({ eggs: ['Owl Egg'] as string[], potions: ['Starlight Potion'] as string[], food: 2, hatched: ['Starlight Owl'] as string[], mounts: [] as string[] });
  const [habits, setHabits] = useState<HabitItem[]>([
    { id: 'h1', label: 'Morning Devotional / Reading', plus: 0, minus: 0, score: 2, diff: 1 },
    { id: 'h2', label: 'Outdoor Exercise / Knots', plus: 0, minus: 0, score: 0, diff: 1 },
  ]);
  const [dailies, setDailies] = useState<DailyItem[]>([
    { id: 'd1', label: '15m Bible or EGW Study', done: false, streak: 1, diff: 1 },
    { id: 'd2', label: 'Academy Flashcards Review', done: false, streak: 0, diff: 1.5 },
  ]);
  const [todos, setTodos] = useState<TodoItem[]>([
    { id: 't1', label: 'Prepare Pathfinder Kit', done: false, diff: 1.5, subs: [{ id: 's1', text: 'Check compass', done: false }, { id: 's2', text: 'Pack rope', done: false }] },
  ]);
  const [newTodo, setNewTodo] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [dropLog, setDropLog] = useState<string | null>(null);
  const hydrated = useRef(false);

  const level = Math.max(1, Math.floor(xpBalance / 100) + 1);
  const spentStatPts = stats.str + stats.int + stats.con + stats.per - 4;
  const freeStatPts = Math.max(0, level - 1 - spentStatPts);
  const maxHp = 100 + (stats.con - 1) * 10;
  const maxMp = 50 + (stats.int - 1) * 10;
  const curQuest = QUEST_CHAPTERS[questIdx % QUEST_CHAPTERS.length];

  useEffect(() => {
    api.getAcademyPack('orion_habitica_state').then((res) => {
      const p = res?.pack || res;
      if (p && typeof p === 'object') {
        if (typeof p.mp === 'number') setMp(p.mp);
        if (typeof p.tavernRest === 'boolean') setTavernRest(p.tavernRest);
        if (p.stats) setStats(p.stats);
        if (typeof p.questIdx === 'number') setQuestIdx(p.questIdx);
        if (typeof p.questHp === 'number') setQuestHp(p.questHp);
        if (Array.isArray(p.stickers)) setStickers(p.stickers);
        if (p.inventory) setInventory(p.inventory);
        if (Array.isArray(p.habits)) setHabits(p.habits);
        if (Array.isArray(p.dailies)) setDailies(p.dailies);
        if (Array.isArray(p.todos)) setTodos(p.todos);
      }
      hydrated.current = true;
    }).catch(() => { hydrated.current = true; });
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const tid = window.setTimeout(() => {
      api.saveAcademyPack('orion_habitica_state', { mp, tavernRest, stats, questIdx, questHp, stickers, inventory, habits, dailies, todos }).catch(() => {});
    }, 700);
    return () => clearTimeout(tid);
  }, [mp, tavernRest, stats, questIdx, questHp, stickers, inventory, habits, dailies, todos]);

  const dealQuestDmg = (dmg: number) => {
    const nextHp = questHp - dmg;
    if (nextHp <= 0) {
      playSuccess();
      setStickers((s) => (s.includes(curQuest.badge) ? s : [...s, curQuest.badge]));
      const nextIdx = (questIdx + 1) % QUEST_CHAPTERS.length;
      setQuestIdx(nextIdx);
      setQuestHp(QUEST_CHAPTERS[nextIdx].hp);
      setDropLog(`★ QUEST COMPLETE! Earned Sticker: "${curQuest.badge}"`);
    } else {
      setQuestHp(nextHp);
    }
  };

  const maybeDropLoot = (guaranteed = false) => {
    const chance = Math.min(0.85, 0.35 + (stats.per - 1) * 0.08);
    if (!guaranteed && Math.random() > chance) return;
    const roll = Math.random();
    if (roll < 0.38) {
      const egg = EGGS[Math.floor(Math.random() * EGGS.length)];
      setInventory((inv) => ({ ...inv, eggs: [...inv.eggs, egg] }));
      setDropLog(`Drop: Found ${egg}!`);
    } else if (roll < 0.72) {
      const pot = POTIONS[Math.floor(Math.random() * POTIONS.length)];
      setInventory((inv) => ({ ...inv, potions: [...inv.potions, pot] }));
      setDropLog(`Drop: Found ${pot}!`);
    } else {
      setInventory((inv) => ({ ...inv, food: inv.food + 1 }));
      setDropLog('Drop: Found Pet Treat (+1 Food)!');
    }
  };

  const rewardTask = (diff: Difficulty, reason: string) => {
    const mult = (doubleXpCharges > 0 ? 2 : 1) * diff * (1 + (stats.int - 1) * 0.05);
    if (doubleXpCharges > 0) setDoubleXpCharges((c) => c - 1);
    const pts = Math.round(12 * mult);
    const dmg = Math.round(10 * diff + (stats.str - 1) * 3);
    onEarnXp(pts, reason);
    setMp((m) => Math.min(maxMp, m + 5));
    dealQuestDmg(dmg);
    maybeDropLoot();
  };

  const tempBorder = (score: number) =>
    score >= 3 ? 'border-[#38bdf8]' : score <= -2 ? 'border-rose-400' : 'border-current/20';
  const diffLabel = (d: Difficulty) => (d === 0.5 ? 'TRV' : d === 1 ? 'ESY' : d === 1.5 ? 'MED' : 'HRD');
  const nextDiff = (d: Difficulty): Difficulty => (d === 0.5 ? 1 : d === 1 ? 1.5 : d === 1.5 ? 2 : 0.5);

  return (
    <div className="space-y-3 font-mono text-xs">
      {/* Unified Character & Quest Banner */}
      <div className={`border p-3 flex flex-wrap items-center justify-between gap-2 ${cardCls}`}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-[#F0CC66]">LV.{level} {heroClass.toUpperCase()}</span>
          <span className="text-rose-400">♥ {heroHp}/{maxHp}</span>
          <span className="text-[#38bdf8]">⚡ {mp}/{maxMp} MP</span>
          <span className="text-[#4ECDC4]">{curQuest.title}: {questHp}/{curQuest.hp} HP</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <button onClick={() => { playToggle(); setTavernRest((r) => !r); }} className={`px-2 py-1 border uppercase ${tavernRest ? 'border-[#6FE0A4] bg-[#6FE0A4]/20 text-[#6FE0A4] font-bold' : 'border-current/25'}`}>
            {tavernRest ? 'TAVERN: RESTING' : 'TAVERN: ACTIVE'}
          </button>
          <button onClick={() => setShowStickers((s) => !s)} className="px-2 py-1 border border-[#F0CC66]/60 text-[#F0CC66] uppercase font-bold">
            STICKERS ({stickers.length})
          </button>
          <button onClick={() => setShowHistory((h) => !h)} className="px-2 py-1 border border-current/25 uppercase">
            HISTORY &amp; SEALS ▾
          </button>
        </div>
      </div>

      {dropLog && (
        <div className="px-3 py-1.5 border border-[#4ECDC4] bg-[#4ECDC4]/10 text-[#4ECDC4] flex justify-between items-center text-[11px]">
          <span>{dropLog}</span>
          <button onClick={() => setDropLog(null)} className="px-1">✕</button>
        </div>
      )}

      {/* Skills, Stats & Pet Hatchery Strip */}
      <div className={`border p-3 grid grid-cols-1 lg:grid-cols-3 gap-3 text-[11px] ${cardCls}`}>
        <div className="space-y-1.5">
          <div className="font-bold text-[#38bdf8] uppercase">Class Skills ({heroClass})</div>
          <div className="flex flex-wrap gap-1.5">
            {CLASS_SKILLS[heroClass].map((sk) => (
              <button
                key={sk.name}
                disabled={mp < sk.cost}
                onClick={() => {
                  setMp((m) => m - sk.cost);
                  playSuccess();
                  if (sk.name === 'Burst of Wisdom') setDoubleXpCharges(3);
                  else if (sk.name === 'Illuminate') dealQuestDmg(25);
                  else if (sk.name === 'Pathfinder Sprint') dealQuestDmg(35);
                  else if (sk.name === 'Track Drops') maybeDropLoot(true);
                  else if (sk.name === 'Field Poultice') setHeroHp((h) => Math.min(maxHp, h + 30));
                  else if (sk.name === 'Cleanse') { setHeroHp(maxHp); setMp((m) => Math.min(maxMp, m + 10)); }
                  else if (sk.name === 'Shield Wall') setShieldActive(true);
                  else if (sk.name === 'Fortify') { dealQuestDmg(20); setHeroHp((h) => Math.min(maxHp, h + 15)); }
                  setDropLog(`Cast ${sk.name}: ${sk.desc}`);
                }}
                className="px-2 py-1 border border-[#38bdf8]/50 text-[#38bdf8] disabled:opacity-35 text-[10px]"
              >
                {sk.name} ({sk.cost}MP)
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="font-bold text-[#F0CC66] uppercase">Attributes ({freeStatPts} Free Pts)</div>
          <div className="flex flex-wrap gap-1.5">
            {(['str', 'int', 'con', 'per'] as const).map((k) => (
              <button
                key={k}
                disabled={freeStatPts <= 0}
                onClick={() => { setStats((s) => ({ ...s, [k]: s[k] + 1 })); playClick(); }}
                className="px-2 py-0.5 border border-current/25 disabled:opacity-60 uppercase text-[10px]"
              >
                {k.toUpperCase()}: {stats[k]} {freeStatPts > 0 ? '+' : ''}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="font-bold text-[#6FE0A4] uppercase">Hatchery ({inventory.eggs.length} Eggs · {inventory.potions.length} Pot · {inventory.food} Food)</div>
          <div className="flex flex-wrap gap-1.5">
            <button
              disabled={inventory.eggs.length === 0 || inventory.potions.length === 0}
              onClick={() => {
                const egg = inventory.eggs[0].replace(' Egg', '');
                const pot = inventory.potions[0].replace(' Potion', '');
                const petName = `${pot} ${egg}`;
                setInventory((inv) => ({ ...inv, eggs: inv.eggs.slice(1), potions: inv.potions.slice(1), hatched: [...inv.hatched, petName] }));
                setDropLog(`★ Hatched Companion: ${petName}!`);
                playSuccess();
              }}
              className="px-2 py-0.5 border border-[#6FE0A4] text-[#6FE0A4] disabled:opacity-35 text-[10px] uppercase"
            >
              HATCH PET
            </button>
            <button
              disabled={inventory.food <= 0 || inventory.hatched.length === 0}
              onClick={() => {
                const pet = inventory.hatched[0];
                setInventory((inv) => ({ ...inv, food: inv.food - 1, hatched: inv.hatched.slice(1), mounts: [...inv.mounts, `${pet} Mount`] }));
                setDropLog(`★ Evolved into Mount: ${pet} Mount!`);
                playSuccess();
              }}
              className="px-2 py-0.5 border border-[#F0CC66] text-[#F0CC66] disabled:opacity-35 text-[10px] uppercase"
            >
              GROW MOUNT
            </button>
          </div>
        </div>
      </div>

      {/* Sticker Showcase Modal */}
      {showStickers && (
        <div className={`border p-4 space-y-2 ${cardCls}`}>
          <div className="flex justify-between items-center font-bold text-[#F0CC66]">
            <span>STICKER &amp; BADGE WALL (SHOW PARENT / TEACHER)</span>
            <button onClick={() => setShowStickers(false)} className="px-2 border border-current/25">✕</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[...stickers, ...inventory.hatched, ...inventory.mounts].map((st, i) => (
              <span key={i} className="px-3 py-1.5 border-2 border-[#F0CC66] bg-[#F0CC66]/10 text-[#F0CC66] font-bold rounded-lg">
                ★ {st}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 3-Column Habitica Task Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className={`border p-3 space-y-2 ${cardCls}`}>
          <div className="font-bold text-[#F0CC66] uppercase">Habits (+ / −)</div>
          {habits.map((h) => (
            <div key={h.id} className={`flex items-center justify-between gap-1.5 border p-2 ${tempBorder(h.score)}`}>
              <button onClick={() => setHabits((p) => p.map((x) => (x.id === h.id ? { ...x, diff: nextDiff(x.diff) } : x)))} className="px-1 border border-current/25 text-[9px] shrink-0">{diffLabel(h.diff)}</button>
              <span className="truncate text-[11px] flex-1">{h.label}</span>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => { setHabits((p) => p.map((x) => (x.id === h.id ? { ...x, plus: x.plus + 1, score: x.score + 1 } : x))); rewardTask(h.diff, h.label); }} className="px-2 py-0.5 border border-[#6FE0A4] text-[#6FE0A4] font-bold">+ ({h.plus})</button>
                <button onClick={() => { setHabits((p) => p.map((x) => (x.id === h.id ? { ...x, minus: x.minus + 1, score: x.score - 1 } : x))); if (!shieldActive) setHeroHp((hp) => Math.max(0, hp - Math.round(10 * h.diff))); }} className="px-2 py-0.5 border border-rose-400 text-rose-300 font-bold">− ({h.minus})</button>
              </div>
            </div>
          ))}
        </div>

        <div className={`border p-3 space-y-2 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#4ECDC4] uppercase">Dailies</span>
            <button
              onClick={() => {
                if (!tavernRest && !shieldActive) {
                  const missed = dailies.filter((d) => !d.done).length;
                  if (missed > 0) setHeroHp((hp) => Math.max(0, hp - missed * 10));
                }
                setShieldActive(false);
                setDailies((p) => p.map((d) => ({ ...d, done: false })));
              }}
              className="px-2 py-0.5 border border-current/25 text-[9px] uppercase"
            >
              NEW DAY ↻
            </button>
          </div>
          {dailies.map((d) => (
            <div key={d.id} className={`flex items-center justify-between gap-2 border p-2 text-[11px] ${tempBorder(d.streak)}`}>
              <label className="flex items-center gap-2 cursor-pointer flex-1 truncate">
                <input type="checkbox" checked={d.done} onChange={() => { if (!d.done) rewardTask(d.diff, d.label); setDailies((p) => p.map((x) => (x.id === d.id ? { ...x, done: !x.done, streak: !x.done ? x.streak + 1 : x.streak } : x))); }} />
                <span className={d.done ? 'line-through opacity-50' : ''}>{d.label}</span>
              </label>
              <button onClick={() => setDailies((p) => p.map((x) => (x.id === d.id ? { ...x, diff: nextDiff(x.diff) } : x)))} className="px-1 border border-current/25 text-[9px]">{diffLabel(d.diff)}</button>
            </div>
          ))}
        </div>

        <div className={`border p-3 space-y-2 ${cardCls}`}>
          <div className="font-bold text-[#c084fc] uppercase">To-Dos (Checklist)</div>
          <div className="flex gap-1">
            <input type="text" value={newTodo} onChange={(e) => setNewTodo(e.target.value)} placeholder="New to-do..." className="flex-1 px-2 py-1 border border-current/25 bg-transparent text-[11px]" />
            <button onClick={() => { if (!newTodo.trim()) return; setTodos((p) => [...p, { id: `td-${Date.now()}`, label: newTodo.trim(), done: false, diff: 1, subs: [] }]); setNewTodo(''); }} className="px-2 border border-[#c084fc] text-[#c084fc] font-bold">+</button>
          </div>
          {todos.map((t) => (
            <div key={t.id} className="border border-current/15 p-2 space-y-1 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer flex-1 truncate">
                  <input type="checkbox" checked={t.done} onChange={() => { if (!t.done) rewardTask(t.diff, t.label); setTodos((p) => p.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))); }} />
                  <span className={t.done ? 'line-through opacity-50' : ''}>{t.label}</span>
                </label>
                <button onClick={() => setTodos((p) => p.map((x) => (x.id === t.id ? { ...x, diff: nextDiff(x.diff) } : x)))} className="px-1 border border-current/25 text-[9px]">{diffLabel(t.diff)}</button>
              </div>
              {t.subs.length > 0 && (
                <div className="pl-4 space-y-0.5 text-[10px] opacity-80">
                  {t.subs.map((sb) => (
                    <label key={sb.id} className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={sb.done} onChange={() => { if (!sb.done) onEarnXp(4, sb.text); setTodos((p) => p.map((x) => (x.id === t.id ? { ...x, subs: x.subs.map((s) => (s.id === sb.id ? { ...s, done: !s.done } : s)) } : x))); }} />
                      <span className={sb.done ? 'line-through opacity-50' : ''}>{sb.text}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {showHistory && childrenHistory}
    </div>
  );
};
