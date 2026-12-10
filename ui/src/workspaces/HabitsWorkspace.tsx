import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { getMasterySeals, type MasterySeal } from '../utils/habitsReward';
import { playClick, playToggle } from '../utils/sfx';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

interface SquareHabit {
  id: string;
  title: string;
  color: string;
  streak: number;
  steps: number;
  days: number[]; // 28-day grid: 0 = empty, 1 = light, 2 = full
}

const DEFAULT_SQUARE_HABITS: SquareHabit[] = [
  { id: 'sq-read', title: 'Read 20 Pages', color: '#3b82f6', streak: 21, steps: 51, days: Array.from({ length: 28 }, (_, i) => (i < 21 ? 2 : 0)) },
  { id: 'sq-water', title: 'Drink 2.5L Water', color: '#14b8a6', streak: 21, steps: 91, days: Array.from({ length: 28 }, (_, i) => (i < 21 ? (i % 5 === 4 ? 1 : 2) : 0)) },
  { id: 'sq-gym', title: 'Gym Workout', color: '#ef4444', streak: 0, steps: 19, days: Array.from({ length: 28 }, (_, i) => (i < 19 && i % 2 === 0 ? 2 : 0)) },
  { id: 'sq-prayer', title: 'Scripture & Prayer', color: '#a855f7', streak: 12, steps: 12, days: Array.from({ length: 28 }, (_, i) => (i >= 9 && i < 21 ? 2 : 0)) },
  { id: 'sq-code', title: 'Study / Build', color: '#22c55e', streak: 2, steps: 16, days: Array.from({ length: 28 }, (_, i) => (i % 7 >= 5 && i < 21 ? 2 : 0)) },
  { id: 'sq-sugar', title: 'No Sugar', color: '#ec4899', streak: 14, steps: 18, days: Array.from({ length: 28 }, (_, i) => (i < 18 ? 2 : 0)) },
];

const HabitsWorkspace: React.FC = () => {
  const { theme, tr } = useSuite();
  const isCream = theme === 'cream';
  const [habitsView, setHabitsView] = useState<'squares' | 'rpg'>('squares');
  const [showSealBook, setShowSealBook] = useState<boolean>(false);
  const [seals, setSeals] = useState<MasterySeal[]>(() => getMasterySeals());
  useEffect(() => {
    if (showSealBook) setSeals(getMasterySeals());
  }, [showSealBook]);
  const [squareHabits, setSquareHabits] = useState<SquareHabit[]>(DEFAULT_SQUARE_HABITS);
  const [newSquareTitle, setNewSquareTitle] = useState('');
  const [newSquareColor, setNewSquareColor] = useState('#3b82f6');
  const [xp, setXp] = useState(340);
  const [gp, setGp] = useState(125);
  const [queueTab, setQueueTab] = useState<'active' | 'completed' | 'trash'>('active');
  const [newTitle, setNewTitle] = useState('');
  const [newRecurrence, setNewRecurrence] = useState<'one-time' | 'daily' | 'weekly' | 'monthly'>('daily');
  const [newDifficulty, setNewDifficulty] = useState<'trivial' | 'easy' | 'medium' | 'hard'>('medium');
  const [newDueDate, setNewDueDate] = useState('');

  const [tasks, setTasks] = useState<HabitTask[]>([
    { id: 'h1', title: 'Morning Reading & Scripture Reflection', type: 'daily', recurrence: 'daily', difficulty: 'easy', dueDate: '', status: 'active', plusCount: 14, minusCount: 0, streak: 14 },
    { id: 'h2', title: 'Submit Systems Architecture Assignment', type: 'todo', recurrence: 'one-time', difficulty: 'hard', dueDate: '2026-12-12', status: 'active', plusCount: 0, minusCount: 0, streak: 0 },
    { id: 'h3', title: 'Monthly Offline Vault Checksum Audit', type: 'daily', recurrence: 'monthly', difficulty: 'medium', dueDate: '2026-12-30', status: 'active', plusCount: 4, minusCount: 0, streak: 4 },
    { id: 'h4', title: 'Calibrate Star Chart Declination Table', type: 'todo', recurrence: 'one-time', difficulty: 'medium', dueDate: '', status: 'completed', plusCount: 1, minusCount: 0, streak: 1 }
  ]);

  const [goals, setGoals] = useState<StepGoal[]>([
    {
      id: 'g1',
      title: 'Master Celestial Wayfinding Without GPS',
      rewardXp: 150,
      rewardGp: 60,
      claimed: false,
      steps: [
        { id: 'st1', text: 'Locate Polaris via Ursa Major pointer stars', done: true },
        { id: 'st2', text: 'Measure horizon altitude to verify latitude', done: true },
        { id: 'st3', text: 'Identify Orion Belt East/West azimuth line', done: false }
      ]
    }
  ]);
  const [newStepTexts, setNewStepTexts] = useState<Record<string, string>>({});
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const habitsLoadedRef = useRef(false);

  useEffect(() => {
    api.getHabitsState().then((st) => {
      if (st && typeof st.xp === 'number') setXp(st.xp);
      if (st && typeof st.gp === 'number') setGp(st.gp);
      if (Array.isArray(st?.tasks) && st.tasks.length) setTasks(st.tasks);
      if (Array.isArray(st?.goals) && st.goals.length) setGoals(st.goals);
      if (Array.isArray(st?.squareHabits) && st.squareHabits.length) setSquareHabits(st.squareHabits);
      habitsLoadedRef.current = true;
    }).catch(() => { habitsLoadedRef.current = true; });
  }, []);

  useEffect(() => {
    if (!habitsLoadedRef.current) return;
    const t = setTimeout(() => {
      api.saveHabitsState({ xp, gp, tasks, goals, squareHabits }).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [xp, gp, tasks, goals, squareHabits]);

  const toggleSquareDay = (habitId: string, dayIdx: number) => {
    setSquareHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const nextDays = [...h.days];
        const cur = nextDays[dayIdx] || 0;
        const nextVal = cur === 0 ? 2 : cur === 2 ? 1 : 0;
        nextDays[dayIdx] = nextVal;
        const activeCount = nextDays.filter((v) => v > 0).length;
        if (nextVal > cur) {
          setXp((x) => x + 10);
          setGp((g) => g + 4);
        }
        return { ...h, days: nextDays, steps: Math.max(0, h.steps + (nextVal > 0 ? 1 : -1)), streak: activeCount };
      })
    );
  };

  const diffReward = { trivial: 10, easy: 20, medium: 35, hard: 60 };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setTasks((prev) => [
      {
        id: `t-${Date.now()}`,
        title: newTitle.trim(),
        type: newRecurrence === 'one-time' ? 'todo' : 'daily',
        recurrence: newRecurrence,
        difficulty: newDifficulty,
        dueDate: newDueDate,
        status: 'active',
        plusCount: 0,
        minusCount: 0,
        streak: 0
      },
      ...prev
    ]);
    setNewTitle('');
    setNewDueDate('');
  };

  const completeTask = (id: string) => {
    const t = tasks.find((item) => item.id === id);
    if (!t) return;
    const pts = diffReward[t.difficulty];
    setXp((prev) => prev + pts);
    setGp((prev) => prev + Math.round(pts * 0.4));
    setTasks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'completed', streak: item.streak + 1 } : item))
    );
  };

  const toggleGoalStep = (goalId: string, stepId: string) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const steps = g.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
        const allDone = steps.length > 0 && steps.every((s) => s.done);
        if (allDone && !g.claimed) {
          setXp((x) => x + g.rewardXp);
          setGp((gold) => gold + g.rewardGp);
          return { ...g, steps, claimed: true };
        }
        return { ...g, steps };
      })
    );
  };

  const visibleTasks = tasks.filter((t) => t.status === queueTab);
  const level = Math.floor(xp / 200) + 1;

  return (
    <div className={`flex-1 flex flex-col min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
      {/* Top Habit Mode Switcher */}
      <div className={`px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${
        isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/90' : 'border-[#EBE4D6]/20 bg-[#18161E]/90'
      }`}>
        <div className={`relative inline-flex border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE1C6]' : 'border-[#EBE4D6]/25 bg-[#141218]'}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          <button
            onClick={() => setHabitsView('squares')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              habitsView === 'squares'
                ? isCream ? 'bg-[#B093E8]/50 text-[#221C16]' : 'bg-[#C4ACF5] text-[#141218]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            {tr('habitMatrix')}
          </button>
          <button
            onClick={() => setHabitsView('rpg')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
              habitsView === 'rpg'
                ? isCream ? 'bg-[#B093E8]/50 text-[#221C16]' : 'bg-[#C4ACF5] text-[#141218]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            {tr('habitRpg')}
          </button>
        </div>
        <div className="flex items-center gap-3 font-mono text-[0.62rem]">
          {(() => {
            const maxStreak = Math.max(0, ...squareHabits.map((h) => h.streak));
            const flameScale = Math.min(1.4, 0.7 + maxStreak / 30);
            return (
              <div className="flex items-center gap-1.5 px-2 py-0.5 border border-current/20" title={`Max Streak: ${maxStreak} days`}>
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                  <path d="M8 20h8M9 17h6" stroke="currentColor" strokeWidth="1.5" />
                  <path
                    d={`M12 ${Math.max(2, 11 - flameScale * 5)} C15 9 16 13 12 16 C8 13 9 9 12 ${Math.max(2, 11 - flameScale * 5)} Z`}
                    fill={maxStreak >= 14 ? '#F0CC66' : '#D97742'}
                    opacity={Math.min(1, 0.55 + maxStreak / 25)}
                  />
                </svg>
                <span className="font-bold">{maxStreak}D FLAME</span>
              </div>
            );
          })()}
          <button
            onClick={() => { playToggle(); setShowSealBook((v) => !v); }}
            className={`px-2.5 py-1 border font-bold uppercase transition-colors ${
              showSealBook
                ? isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                : isCream ? 'border-[#2B241C]/45 hover:bg-[#D7C094]/40' : 'border-[#EBE4D6]/25 hover:border-[#F0CC66]'
            }`}
          >
            SEAL BOOK ({seals.length})
          </button>
          <span className={isCream ? 'text-[#5b3fa3] font-bold' : 'text-[#C4ACF5] font-bold'}>LVL {level}</span>
          <span className={`font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>{gp} GP</span>
          <span className={isCream ? 'text-[#2F6F4E] font-bold' : 'text-[#6FE0A4] font-bold'}>{xp} XP</span>
        </div>
      </div>

      {habitsView === 'squares' ? (
        <div className={`flex-1 overflow-y-auto p-5 sm:p-7 ${isCream ? 'bg-[#EFE1C6]' : 'bg-[#141218]'}`}>
          <div className="max-w-6xl mx-auto space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {squareHabits.map((h) => {
                const activeDays = h.days.filter((v) => v > 0).length;
                return (
                  <div
                    key={h.id}
                    className={`relative border p-4 flex flex-col gap-3 shadow-md ${
                      isCream ? 'border-[#2B241C]/45 bg-[#F3E5C8]' : 'border-[#EBE4D6]/20 bg-[#18161E]'
                    }`}
                  >
                    <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold flex items-center gap-2">
                          <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: h.color }} />
                          <span>{h.title}</span>
                        </div>
                        <div className="text-[11px] opacity-65 mt-0.5 font-mono">
                          {h.streak} streak · {h.steps} steps · {activeDays} days
                        </div>
                      </div>
                      <button
                        onClick={() => toggleSquareDay(h.id, 20)}
                        className={`px-2 py-1 border text-[10px] font-mono font-bold transition-colors ${
                          isCream
                            ? 'border-[#2B241C]/50 bg-[#EFE1C6] text-[#221C16] hover:bg-[#D7C094]'
                            : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1] hover:border-[#F0CC66]'
                        }`}
                      >
                        {tr('plusOneDay')}
                      </button>
                    </div>

                    {/* 7x4 GitHub-Style Activity Squares */}
                    <div className="grid grid-cols-7 gap-1.5">
                      {h.days.map((val, dIdx) => (
                        <button
                          key={dIdx}
                          onClick={() => toggleSquareDay(h.id, dIdx)}
                          title={`Day ${dIdx + 1}: click to toggle`}
                          style={{
                            backgroundColor:
                              val === 2 ? h.color : val === 1 ? `${h.color}66` : isCream ? 'rgba(43, 36, 28, 0.14)' : '#25252b',
                            outline: dIdx === 20 && val === 0 ? `1.5px solid ${h.color}` : 'none',
                          }}
                          className="aspect-square rounded-[2px] transition-transform hover:scale-110"
                        />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Add New Square Habit Card */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newSquareTitle.trim()) return;
                  setSquareHabits((prev) => [
                    ...prev,
                    {
                      id: `sq-${Date.now()}`,
                      title: newSquareTitle.trim(),
                      color: newSquareColor,
                      streak: 0,
                      steps: 0,
                      days: Array(28).fill(0),
                    },
                  ]);
                  setNewSquareTitle('');
                }}
                className={`border border-dashed p-4 flex flex-col justify-center gap-2.5 ${
                  isCream ? 'border-[#2B241C]/45 bg-[#EAD9B7]/60' : 'border-[#EBE4D6]/25 bg-[#18161E]/60'
                }`}
              >
                <div className="text-xs font-bold opacity-75 uppercase font-mono">{tr('newHabitMatrix')}</div>
                <input
                  type="text"
                  value={newSquareTitle}
                  onChange={(e) => setNewSquareTitle(e.target.value)}
                  placeholder="Habit name (e.g. Memorize Verse)..."
                  className={`h-8 px-3 border text-xs focus:outline-none ${
                    isCream
                      ? 'bg-[#EFE1C6] border-[#2B241C]/45 text-[#221C16] placeholder-[#221C16]/45'
                      : 'bg-[#141218] border-[#EBE4D6]/25 text-[#F2ECE1] placeholder-[#F2ECE1]/40'
                  }`}
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {['#3b82f6', '#14b8a6', '#ef4444', '#a855f7', '#22c55e', '#ec4899'].map((col) => (
                      <button
                        type="button"
                        key={col}
                        onClick={() => setNewSquareColor(col)}
                        className={`w-4 h-4 rounded-full border ${newSquareColor === col ? 'border-white scale-115' : 'border-transparent'}`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                  <button type="submit" className="px-3 py-1 rounded-lg bg-[#facc15] text-[#0b0812] font-mono text-[11px] font-bold">
                    ADD
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
      {/* Left: RPG Character Sheet */}
      <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#241b38] bg-[#0b0812] p-4 flex flex-col justify-between min-h-0 overflow-hidden">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[0.6rem] text-[#a78bfa]">NAVIGATOR CLASS</div>
              <div className="text-base font-bold text-white">Level {level} Scholar</div>
            </div>
            <div className="px-2.5 py-1 bg-[#181229] border border-[#facc15] font-mono text-xs font-bold text-[#facc15]">
              {gp} GP
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <div className="flex justify-between font-mono text-[0.6rem] text-[#988eb0] mb-1">
                <span>EXPERIENCE (XP)</span>
                <span>{xp % 200} / 200</span>
              </div>
              <div className="h-2 bg-[#161026] overflow-hidden">
                <div className="h-full bg-[#facc15]" style={{ width: `${((xp % 200) / 200) * 100}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-mono text-[0.6rem] text-[#988eb0] mb-1">
                <span>HEALTH (HP)</span>
                <span>50 / 50</span>
              </div>
              <div className="h-2 bg-[#161026] overflow-hidden">
                <div className="h-full bg-[#34d399]" style={{ width: '100%' }} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            {[
              ['STR', 14],
              ['INT', 22],
              ['CON', 17],
              ['PER', 19]
            ].map(([stat, val]) => (
              <div key={stat} className="p-2 border border-[#241b38] bg-[#110d1b] flex justify-between">
                <span className="text-[#8f84ab]">{stat}</span>
                <span className="text-white font-bold">{val}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="hidden lg:block font-mono text-[0.6rem] text-[#7c7099] pt-2 border-t border-[#1e1630]">
          Completed items move out of Active into Completed; deleted items move to Trash for recovery.
        </div>
      </aside>

      {/* Center: Pending / Completed / Trash Queue */}
      <main className="lg:col-span-5 p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
        <form onSubmit={addTask} className="p-3 border border-[#2c2244] bg-[#0b0812] space-y-2 shrink-0">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New one-time assignment or repetitive habit..."
            className="w-full h-8 px-2.5 bg-[#130e20] border border-[#2c2244] text-xs text-white focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <ThemedSelect
              value={newRecurrence}
              onChange={(v) => setNewRecurrence(v as typeof newRecurrence)}
              options={[
                { value: 'one-time', label: 'ONE-TIME TASK' },
                { value: 'daily', label: 'DAILY HABIT' },
                { value: 'weekly', label: 'WEEKLY HABIT' },
                { value: 'monthly', label: 'MONTHLY HABIT' },
              ]}
              btnClass="h-7 px-2.5 bg-[#130e20] border border-[#2c2244] font-mono text-[0.6rem] text-white uppercase rounded"
              menuClass="bg-[#130e20] border border-[#34284f] text-white font-mono text-[0.65rem] rounded-lg"
            />
            <ThemedSelect
              value={newDifficulty}
              onChange={(v) => setNewDifficulty(v as typeof newDifficulty)}
              options={[
                { value: 'trivial', label: 'TRIVIAL (+10 XP)' },
                { value: 'easy', label: 'EASY (+20 XP)' },
                { value: 'medium', label: 'MEDIUM (+35 XP)' },
                { value: 'hard', label: 'HARD (+60 XP)' },
              ]}
              btnClass="h-7 px-2.5 bg-[#130e20] border border-[#2c2244] font-mono text-[0.6rem] text-[#facc15] uppercase rounded"
              menuClass="bg-[#130e20] border border-[#34284f] text-[#facc15] font-mono text-[0.65rem] rounded-lg"
            />
            <input
              type="date"
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
              className="h-7 px-2 bg-[#130e20] border border-[#2c2244] font-mono text-[0.6rem] text-[#c4b8e0]"
            />
            <button
              type="submit"
              className="ml-auto px-3 h-7 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
            >
              + ADD
            </button>
          </div>
        </form>

        {/* Queue Tabs */}
        <div className="flex border border-[#2c2244] bg-[#0b0812] shrink-0">
          {(['active', 'completed', 'trash'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setQueueTab(tab)}
              className={`flex-1 py-1.5 font-mono text-[0.62rem] font-bold uppercase ${
                queueTab === tab ? 'bg-[#a78bfa] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              {tab} ({tasks.filter((t) => t.status === tab).length})
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
          {visibleTasks.map((t) => (
            <div key={t.id} className="p-3 border border-[#241b38] bg-[#0b0812] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono text-[0.55rem] uppercase">
                  <span className="px-1.5 py-0.5 bg-[#1a132b] text-[#a78bfa]">{t.recurrence}</span>
                  <span className="text-[#facc15]">{t.difficulty}</span>
                  {t.dueDate && <span className="text-[#38bdf8]">DUE {t.dueDate}</span>}
                </div>
                <div className="text-xs font-semibold text-white mt-1 truncate">{t.title}</div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {queueTab === 'active' && (
                  <>
                    <button
                      onClick={() => completeTask(t.id)}
                      className="px-2.5 py-1 bg-[#34d399] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
                    >
                      DONE
                    </button>
                    <button
                      onClick={() =>
                        setTasks((prev) => prev.map((item) => (item.id === t.id ? { ...item, status: 'trash' } : item)))
                      }
                      className="px-2 py-1 border border-[#2c2244] font-mono text-[0.6rem] text-[#988eb0] hover:text-white"
                    >
                      DEL
                    </button>
                  </>
                )}
                {queueTab !== 'active' && (
                  <button
                    onClick={() =>
                      setTasks((prev) => prev.map((item) => (item.id === t.id ? { ...item, status: 'active' } : item)))
                    }
                    className="px-2.5 py-1 border border-[#facc15] font-mono text-[0.6rem] text-[#facc15] uppercase"
                  >
                    RESTORE
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Right: Multi-Step Milestone Goals with Unlimited Subtasks */}
      <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0b0812] p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="font-mono text-xs font-bold text-[#facc15] uppercase shrink-0">
          MULTI-STEP MILESTONE GOALS
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newGoalTitle.trim()) return;
            setGoals((prev) => [
              { id: `g-${Date.now()}`, title: newGoalTitle.trim(), rewardXp: 120, rewardGp: 50, claimed: false, steps: [] },
              ...prev
            ]);
            setNewGoalTitle('');
          }}
          className="flex gap-1.5 shrink-0"
        >
          <input
            type="text"
            value={newGoalTitle}
            onChange={(e) => setNewGoalTitle(e.target.value)}
            placeholder="Create new step goal..."
            className="flex-1 h-8 px-2.5 bg-[#130e20] border border-[#2c2244] text-xs text-white focus:outline-none"
          />
          <button type="submit" className="px-3 h-8 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold">
            + GOAL
          </button>
        </form>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-0">
          {goals.map((g) => {
            const doneCount = g.steps.filter((s) => s.done).length;
            const pct = g.steps.length ? Math.round((doneCount / g.steps.length) * 100) : 0;
            return (
              <div key={g.id} className="p-3 border border-[#2c2244] bg-[#110d1b] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{g.title}</span>
                  <span className="font-mono text-[0.58rem] text-[#facc15]">
                    +{g.rewardXp} XP · +{g.rewardGp} GP
                  </span>
                </div>
                <div className="h-1.5 bg-[#1b142b]">
                  <div className="h-full bg-[#34d399]" style={{ width: `${pct}%` }} />
                </div>
                <div className="space-y-1">
                  {g.steps.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-xs text-[#d4cceb] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={s.done}
                        onChange={() => toggleGoalStep(g.id, s.id)}
                        className="accent-[#34d399]"
                      />
                      <span className={s.done ? 'line-through opacity-55' : ''}>{s.text}</span>
                    </label>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const txt = (newStepTexts[g.id] || '').trim();
                    if (!txt) return;
                    setGoals((prev) =>
                      prev.map((item) =>
                        item.id === g.id
                          ? { ...item, steps: [...item.steps, { id: `st-${Date.now()}`, text: txt, done: false }] }
                          : item
                      )
                    );
                    setNewStepTexts((prev) => ({ ...prev, [g.id]: '' }));
                  }}
                  className="flex gap-1 pt-1"
                >
                  <input
                    type="text"
                    value={newStepTexts[g.id] || ''}
                    onChange={(e) => setNewStepTexts((prev) => ({ ...prev, [g.id]: e.target.value }))}
                    placeholder="+ Add subtask step..."
                    className="flex-1 h-7 px-2 bg-[#0b0812] border border-[#241b38] text-[0.7rem] text-white focus:outline-none"
                  />
                  <button type="submit" className="px-2 h-7 border border-[#2c2244] font-mono text-[0.58rem] text-[#facc15]">
                    ADD
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </aside>
        </div>
      )}
      {showSealBook && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`relative w-full max-w-2xl border p-5 space-y-4 max-h-[82vh] overflow-y-auto ${
            isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#F0CC66]/45 text-[#F2ECE1]'
          }`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={5} />
            <div className="flex items-center justify-between border-b border-current/20 pb-2.5">
              <div>
                <div className={`font-mono text-[10px] font-bold uppercase ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                  CROSS-APP MASTERY STAMP ALBUM
                </div>
                <h3 className="text-lg font-extrabold">Mazzaroth Seal Book ({seals.length} Earned)</h3>
              </div>
              <button
                onClick={() => { playClick(); setShowSealBook(false); }}
                className="px-2.5 py-1 border border-current/30 font-mono text-xs uppercase"
              >
                CLOSE
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['astrolabe', 'vesper', 'nebula', 'nova', 'spectra', 'solstice'] as const).map((appId) => {
                const appSeals = seals.filter((s) => s.app === appId);
                return (
                  <div key={appId} className="border border-current/20 p-3 space-y-2">
                    <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase">
                      <span>{appId}</span>
                      <span className="opacity-65">{appSeals.length} SEALS</span>
                    </div>
                    {appSeals.length === 0 ? (
                      <div className="text-[11px] opacity-55 font-mono">No seals stamped yet — explore {appId} to unlock.</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {appSeals.map((s) => (
                          <span
                            key={s.id}
                            className={`px-2 py-0.5 border font-mono text-[10px] font-bold ${
                              isCream ? 'border-[#2F6F4E] bg-[#2F6F4E]/15 text-[#2F6F4E]' : 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4]'
                            }`}
                          >
                            ★ {s.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 11. MODULE 8: DATASCIENCE WORKSPACE (Colab / Jupyter Notebook & Chart Studio)
// ============================================================================


export default HabitsWorkspace;
