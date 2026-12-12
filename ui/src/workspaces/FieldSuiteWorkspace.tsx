import React, { useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playSuccess } from '../utils/sfx';

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};

const HERBARIUM_CARDS = [
  { id: 'yarrow', cat: 'Botanical', title: 'Yarrow (Achillea millefolium)', use: 'Field hemostatic poultice for minor cuts; bitter tea for mild fevers.', warn: 'Avoid in pregnancy; confirm feathery leaves.' },
  { id: 'plantain', cat: 'Botanical', title: 'Broadleaf Plantain (Plantago major)', use: 'Crushed leaf poultice soothes insect stings, nettle rash, and blisters.', warn: 'Harvest away from sprayed roadsides.' },
  { id: 'bowline', cat: 'Knot-Craft', title: 'Bowline ("King of Knots")', use: 'Creates a secure, non-slipping loop at rope end that unties easily after heavy load.', warn: 'Add a stopper knot on slick synthetic cord.' },
  { id: 'tautline', cat: 'Knot-Craft', title: 'Taut-Line Hitch', use: 'Adjustable tension loop for tent guylines, tarps, and ridge poles.', warn: 'Keep 2 coils inside, 1 outside for grip.' },
  { id: 'ors', cat: 'First-Aid', title: 'Oral Rehydration Solution (1 L)', use: '1 L boiled/filtered water + 6 level tsp sugar + 1/2 level tsp salt.', warn: 'Never exceed salt ratio; sip small amounts.' },
  { id: 'hypo', cat: 'First-Aid', title: 'Field Hypothermia Protocol', use: 'Strip wet layers, insulate from ground, share body heat, warm core first.', warn: 'Do not rub frostbitten extremities.' },
];

export const FieldSuiteWorkspace: React.FC<{ initialTab?: 'chronos' | 'hermes' | 'herbarium' }> = ({ initialTab = 'chronos' }) => {
  const { theme } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'chronos' | 'hermes' | 'herbarium'>(initialTab);

  // Chronos state
  const [crew, setCrew] = useState(2);
  const [days, setDays] = useState(3);
  const [journal, setJournal] = usePersistedState<string>('mazzaroth_chronos_journal', 'Field Log — Day 1: Camp established above ridge line. Water source filtered.');

  // Hermes state
  const [morseInput, setMorseInput] = useState('SOS MAZZAROTH');
  const [meshMsgs, setMeshMsgs] = usePersistedState<{ from: string; text: string; ts: string }[]>('mazzaroth_hermes_mesh', [
    { from: 'BASE-01', text: 'Local mesh bulletin active. Export via LAN SYNC to share across devices.', ts: '12:00' },
  ]);
  const [meshDraft, setMeshDraft] = useState('');

  // Herbarium state
  const [herbFilter, setHerbFilter] = useState<'All' | 'Botanical' | 'Knot-Craft' | 'First-Aid'>('All');

  const cardCls = isCream
    ? 'bg-[#EFE1C6]/85 border-[#2B241C]/25 text-[#221C16]'
    : 'bg-[#18161E]/85 border-[#EBE4D6]/20 text-[#F2ECE1]';
  const btnCls = isCream
    ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10'
    : 'border-[#EBE4D6]/25 hover:bg-white/10';

  const encodedMorse = morseInput
    .toUpperCase()
    .split('')
    .map((ch) => (ch === ' ' ? '/' : MORSE_MAP[ch] || ''))
    .filter(Boolean)
    .join(' ');

  const playMorseAudio = () => {
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      let t = ctx.currentTime + 0.05;
      const unit = 0.065;
      for (const sym of encodedMorse) {
        if (sym === '.' || sym === '-') {
          const dur = sym === '.' ? unit : unit * 3;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.frequency.value = 650;
          gain.gain.setValueAtTime(0.12, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(gain).connect(ctx.destination);
          osc.start(t);
          osc.stop(t + dur);
          t += dur + unit;
        } else {
          t += unit * (sym === '/' ? 4 : 2);
        }
      }
      setTimeout(() => ctx.close().catch(() => {}), Math.ceil((t - ctx.currentTime + 0.5) * 1000));
    } catch {}
  };

  const moonDay = Math.floor(((Date.now() / 86400000 - 18285) % 29.53 + 29.53) % 29.53);
  const moonPhase = moonDay < 2 ? 'New Moon' : moonDay < 8 ? 'Waxing Crescent' : moonDay < 14 ? 'First Quarter' : moonDay < 17 ? 'Full Moon' : moonDay < 23 ? 'Waning Gibbous' : 'Last Quarter';

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          {([
            ['chronos', '01 · CHRONOS (LOGBOOK)'],
            ['hermes', '02 · HERMES (MORSE / MESH)'],
            ['herbarium', '03 · HERBARIUM (FIELD GUIDE)'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => { playClick(); setTab(id); }}
              className={`px-3 py-1.5 border font-mono text-[11px] font-bold uppercase transition-colors ${
                tab === id
                  ? isCream ? 'bg-[#2B241C] text-[#EFE1C6] border-[#2B241C]' : 'bg-[#F0CC66] text-[#141218] border-[#F0CC66]'
                  : btnCls
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] opacity-65 uppercase">Offline Field & Expedition Suite</span>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'chronos' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-5 border p-4 space-y-4 ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase tracking-wider">Expedition Ration & Almanac</div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-mono text-[10px] opacity-70 block">CREW SIZE</span>
                  <input type="number" min={1} max={50} value={crew} onChange={(e) => setCrew(Math.max(1, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent font-mono" />
                </label>
                <label className="space-y-1">
                  <span className="font-mono text-[10px] opacity-70 block">DAYS</span>
                  <input type="number" min={1} max={90} value={days} onChange={(e) => setDays(Math.max(1, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent font-mono" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-current/15 font-mono text-xs">
                <div className="p-2.5 border border-current/15">
                  <div className="text-[10px] opacity-65">WATER (3.5 L/day)</div>
                  <div className="text-lg font-bold">{(crew * days * 3.5).toFixed(1)} L</div>
                </div>
                <div className="p-2.5 border border-current/15">
                  <div className="text-[10px] opacity-65">ENERGY (2,600 kcal)</div>
                  <div className="text-lg font-bold">{(crew * days * 2600).toLocaleString()}</div>
                </div>
              </div>
              <div className="p-2.5 border border-current/15 font-mono text-xs flex items-center justify-between">
                <span>LUNAR CYCLE (DAY {moonDay}/29)</span>
                <span className="font-bold">{moonPhase}</span>
              </div>
            </div>
            <div className={`lg:col-span-7 border p-4 flex flex-col gap-3 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold uppercase tracking-wider">Field Expedition Journal</span>
                <button
                  onClick={() => {
                    const blob = new Blob([journal], { type: 'text/markdown' });
                    const u = URL.createObjectURL(blob);
                    const a = document.createElement('a'); a.href = u; a.download = 'chronos-field-log.md'; a.click(); URL.revokeObjectURL(u);
                  }}
                  className={`px-2.5 py-1 border font-mono text-[10px] font-bold ${btnCls}`}
                >
                  EXPORT .MD
                </button>
              </div>
              <textarea
                value={journal}
                onChange={(e) => setJournal(e.target.value)}
                rows={10}
                className="w-full flex-1 p-3 border border-current/20 bg-transparent font-mono text-xs leading-relaxed resize-none"
              />
            </div>
          </div>
        )}

        {tab === 'hermes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-6 border p-4 space-y-3 ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase tracking-wider">Morse Audio Keyer & Encoder</div>
              <input
                value={morseInput}
                onChange={(e) => setMorseInput(e.target.value)}
                placeholder="Type message to encode…"
                className="w-full px-3 py-2 border border-current/25 bg-transparent font-mono text-xs"
              />
              <div className="p-3 border border-current/15 font-mono text-sm tracking-widest break-words min-h-[60px]">
                {encodedMorse || '—'}
              </div>
              <button
                onClick={playMorseAudio}
                className={`px-4 py-2 border font-mono text-xs font-bold uppercase ${btnCls}`}
              >
                ▶ TRANSMIT AUDIO (650 Hz)
              </button>
            </div>
            <div className={`lg:col-span-6 border p-4 flex flex-col gap-3 ${cardCls}`}>
              <div className="font-mono text-xs font-bold uppercase tracking-wider">Local LAN / Mesh Bulletin</div>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {meshMsgs.map((m, idx) => (
                  <div key={idx} className="p-2 border border-current/15 font-mono text-xs">
                    <span className="font-bold opacity-75">[{m.ts}] {m.from}:</span> {m.text}
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!meshDraft.trim()) return;
                  playSuccess();
                  const now = new Date();
                  const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                  setMeshMsgs((p) => [...p.slice(-19), { from: 'NODE-LOCAL', text: meshDraft.trim(), ts }]);
                  setMeshDraft('');
                }}
                className="flex gap-2"
              >
                <input
                  value={meshDraft}
                  onChange={(e) => setMeshDraft(e.target.value)}
                  placeholder="Post field bulletin…"
                  className="flex-1 px-2.5 py-1.5 border border-current/25 bg-transparent font-mono text-xs"
                />
                <button type="submit" className={`px-3 py-1.5 border font-mono text-xs font-bold ${btnCls}`}>POST</button>
              </form>
            </div>
          </div>
        )}

        {tab === 'herbarium' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Botanical', 'Knot-Craft', 'First-Aid'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => { playClick(); setHerbFilter(c); }}
                  className={`px-3 py-1 border font-mono text-[10px] font-bold uppercase ${
                    herbFilter === c
                      ? isCream ? 'bg-[#2B241C] text-[#EFE1C6] border-[#2B241C]' : 'bg-[#4ECDC4] text-[#141218] border-[#4ECDC4]'
                      : btnCls
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {HERBARIUM_CARDS.filter((h) => herbFilter === 'All' || h.cat === herbFilter).map((h) => (
                <div key={h.id} className={`border p-4 space-y-2 ${cardCls}`}>
                  <div className="font-mono text-[10px] uppercase opacity-65">{h.cat}</div>
                  <div className="text-sm font-bold">{h.title}</div>
                  <p className="text-xs leading-relaxed opacity-85">{h.use}</p>
                  <div className="pt-1.5 border-t border-current/15 text-[11px] font-mono opacity-75">
                    Caution: {h.warn}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FieldSuiteWorkspace;
