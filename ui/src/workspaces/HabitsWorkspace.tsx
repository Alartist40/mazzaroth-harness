import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

const HabitsWorkspace: React.FC = () => {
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
      habitsLoadedRef.current = true;
    }).catch(() => { habitsLoadedRef.current = true; });
  }, []);

  useEffect(() => {
    if (!habitsLoadedRef.current) return;
    const t = setTimeout(() => {
      api.saveHabitsState({ xp, gp, tasks, goals }).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [xp, gp, tasks, goals]);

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
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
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
  );
};

// ============================================================================
// 11. MODULE 8: DATASCIENCE WORKSPACE (Colab / Jupyter Notebook & Chart Studio)
// ============================================================================


export default HabitsWorkspace;
