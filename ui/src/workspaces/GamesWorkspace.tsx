import React, { useEffect, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { usePersistedState } from '../hooks/usePersistedState';
import { awardHabitsXp } from '../utils/habitsReward';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

type GameTab = 'crossword' | 'speedread' | 'beat' | 'armory' | 'more';

const SPEED_PASSAGES = [
  {
    title: 'Psalm 23 · The Shepherd',
    text: 'The Lord is my shepherd I shall not want He makes me lie down in green pastures He leads me beside still waters He restores my soul He leads me in paths of righteousness for His name sake',
  },
  {
    title: 'Genesis 1 · Creation Light',
    text: 'In the beginning God created the heavens and the earth And God said Let there be light and there was light And God saw that the light was good and separated light from darkness',
  },
  {
    title: 'Pathfinder · Compass Craft',
    text: 'Hold the compass level away from metal Turn the bezel until the orienting arrow aligns with the red north needle Follow your bearing steadily across ridges and clearings',
  },
];

// Simple 5x5 Crossword:
// Row 0: S T A R S
// Row 1: . . R . .
// Row 2: . . K . .
// Row 3: L I G H T
// Row 4: . . . . .
const CW_SOLUTION: Record<string, string> = {
  '0,0': 'S', '0,1': 'T', '0,2': 'A', '0,3': 'R', '0,4': 'S',
  '1,2': 'R', '2,2': 'K',
  '3,0': 'L', '3,1': 'I', '3,2': 'G', '3,3': 'H', '3,4': 'T',
};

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

  // Crossword state
  const [cwGrid, setCwGrid] = useState<Record<string, string>>({});
  const [cwSolved, setCwSolved] = useState(false);

  // Speed Reader (RSVP) state
  const [passageIdx, setPassageIdx] = useState(0);
  const [wpm, setWpm] = useState(160);
  const [autoRamp, setAutoRamp] = useState(true);
  const [rsvpRunning, setRsvpRunning] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const words = SPEED_PASSAGES[passageIdx].text.split(/\s+/);

  useEffect(() => {
    if (!rsvpRunning) return;
    const ms = Math.max(95, Math.round(60000 / wpm));
    const id = window.setTimeout(() => {
      if (wordIdx + 1 >= words.length) {
        setRsvpRunning(false);
        playSuccess();
        awardHabitsXp(15, 5, 'Orion Speed Reader');
      } else {
        setWordIdx((w) => w + 1);
        if (autoRamp && wordIdx % 4 === 3) setWpm((cur) => Math.min(480, cur + 15));
      }
    }, ms);
    return () => clearTimeout(id);
  }, [rsvpRunning, wordIdx, wpm, autoRamp, words.length]);

  // Speak to the Beat state
  const [beatActive, setBeatActive] = useState(false);
  const [beatStep, setBeatStep] = useState(0);
  const [beatScore, setBeatScore] = useState(0);
  const [beatCue, setBeatCue] = useState('PRESS PLAY & SPEAK / TAP ON BEAT 4!');
  const BEAT_WORDS = ['FAITH', 'HOPE', 'LOVE', 'PEACE', 'LIGHT', 'STAR', 'TRUTH', 'JOY'];

  useEffect(() => {
    if (!beatActive) return;
    const id = window.setInterval(() => {
      setBeatStep((s) => (s + 1) % 4);
    }, 550);
    return () => clearInterval(id);
  }, [beatActive]);

  // Habitica-style Armory state (reads/spends earned XP)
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
    const ok = Object.entries(CW_SOLUTION).every(([k, v]) => (cwGrid[k] || '').toUpperCase() === v);
    if (ok && !cwSolved) {
      setCwSolved(true);
      playSuccess();
      awardHabitsXp(30, 15, 'Orion Crossword');
      setXpBalance((x) => x + 30);
    } else {
      playClick();
    }
  };

  const equippedTunic = ARMORY_GEAR.find((g) => g.id === equippedGear.Tunic)?.color || '#64748b';
  const equippedShield = ARMORY_GEAR.find((g) => g.id === equippedGear.Shield)?.color;
  const equippedHelm = ARMORY_GEAR.find((g) => g.id === equippedGear.Helm)?.color;
  const equippedLantern = ARMORY_GEAR.find((g) => g.id === equippedGear.Companion)?.color;

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['crossword', '01 · CROSSWORD'],
            ['speedread', '02 · SPEED READER'],
            ['beat', '03 · SPEAK TO BEAT'],
            ['armory', '04 · HERO ARMORY'],
            ['more', '05 · ARCADE'],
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
        <div className="font-mono text-xs font-bold px-3 py-1 border border-[#F0CC66]/50 text-[#F0CC66]">
          GOLD / XP: {xpBalance}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'crossword' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-6 border p-5 flex flex-col items-center gap-4 ${cardCls}`}>
              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: 25 }, (_, i) => {
                  const r = Math.floor(i / 5);
                  const c = i % 5;
                  const key = `${r},${c}`;
                  const active = key in CW_SOLUTION;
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
                {cwSolved ? '✓ SOLVED (+30 XP)' : 'CHECK ANSWERS'}
              </button>
            </div>
            <div className={`lg:col-span-6 border p-5 space-y-3 ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase">Clues</div>
              <div className="text-xs space-y-2">
                <div><strong>Across 1 (Row 1):</strong> Heavenly bodies created on Day 4 (5)</div>
                <div><strong>Across 2 (Row 4):</strong> "Let there be ___" — Genesis 1:3 (5)</div>
                <div><strong>Down 1 (Col 3):</strong> Noah’s wooden vessel (3 — starts at A in STARS)</div>
              </div>
            </div>
          </div>
        )}

        {tab === 'speedread' && (
          <div className={`border p-6 max-w-3xl mx-auto space-y-5 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                value={passageIdx}
                onChange={(e) => { setPassageIdx(Number(e.target.value)); setWordIdx(0); setRsvpRunning(false); }}
                className="px-3 py-1.5 border border-current/25 bg-transparent font-mono text-xs"
              >
                {SPEED_PASSAGES.map((p, i) => <option key={p.title} value={i}>{p.title}</option>)}
              </select>
              <label className="flex items-center gap-2 font-mono text-xs">
                <span>{wpm} WPM</span>
                <input type="range" min={100} max={480} step={20} value={wpm} onChange={(e) => setWpm(Number(e.target.value))} />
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
                <button onClick={() => { setWordIdx(0); setWpm(160); setRsvpRunning(false); }} className={`px-3 py-1.5 border font-mono text-xs ${btnCls}`}>RESET</button>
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
            <div className="text-3xl font-extrabold tracking-wider">
              "{BEAT_WORDS[beatScore % BEAT_WORDS.length]}"
            </div>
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
                    awardHabitsXp(5, 2, 'Speak to Beat');
                    setXpBalance((x) => x + 5);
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
              <div className="text-xs font-mono opacity-75">Earn XP in Habits, Solstice & Mini-Games to unlock gear!</div>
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { title: 'Verse Scramble', desc: 'Arrange shuffled Scripture words in order before the hourglass runs out.' },
              { title: 'Star-Hopper Memory', desc: 'Match constellations with their star patterns and seasonal sky hemispheres.' },
              { title: 'Knot Speed-Tie', desc: 'Identify Bowline, Clove Hitch, and Square Knot steps under a camp timer.' },
            ].map((m) => (
              <div key={m.title} className={`border p-5 space-y-2 ${cardCls}`}>
                <div className="font-mono text-[10px] uppercase text-[#4ECDC4]">Coming Mini-Game Slot</div>
                <div className="text-base font-bold">{m.title}</div>
                <p className="text-xs opacity-80">{m.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default GamesWorkspace;
