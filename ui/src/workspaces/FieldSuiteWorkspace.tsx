import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playSuccess } from '../utils/sfx';

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.',
};

const REVERSE_MORSE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([k, v]) => [v, k])
);

const decodeMorse = (raw: string): string =>
  raw
    .trim()
    .split(/\s*\/\s*|\s{3,}/)
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .map((code) => REVERSE_MORSE[code] || (code ? '?' : ''))
        .join('')
    )
    .join(' ');

interface HerbariumEntry {
  id: string;
  cat: 'Medicinal' | 'Edible' | 'Look-Alike' | 'Knot-Craft' | 'First-Aid';
  title: string;
  latin?: string;
  leaf?: 'Feathery' | 'Broad' | 'Rosette' | 'Needle';
  flower?: 'White' | 'Yellow' | 'Purple' | 'Green';
  season?: 'Spring' | 'Summer' | 'Autumn';
  habitat: string;
  use: string;
  prep: string;
  warn: string;
}

const HERBARIUM_CARDS: HerbariumEntry[] = [
  { id: 'yarrow', cat: 'Medicinal', title: 'Yarrow', latin: 'Achillea millefolium', leaf: 'Feathery', flower: 'White', season: 'Summer', habitat: 'Meadows, roadsides, alpine slopes', use: 'Rapid field hemostatic for minor cuts; diaphoretic tea for mild fevers.', prep: 'Crush fresh feathery leaves onto wound, or steep 1 tsp dried flower heads 10 min.', warn: 'Avoid in pregnancy; do not confuse with Poison Hemlock (smooth purple-spotted stem).' },
  { id: 'plantain', cat: 'Medicinal', title: 'Broadleaf Plantain', latin: 'Plantago major', leaf: 'Broad', flower: 'Green', season: 'Summer', habitat: 'Compacted trails, lawns, clearings', use: 'Draws out bee/wasp stings, nettle rash, and blisters; mild astringent.', prep: 'Bruise clean leaf into a green poultice and bind with cloth.', warn: 'Harvest away from sprayed roadsides or lawns.' },
  { id: 'chamomile', cat: 'Medicinal', title: 'Wild Chamomile / Pineapple Weed', latin: 'Matricaria discoidea', leaf: 'Feathery', flower: 'Yellow', season: 'Summer', habitat: 'Disturbed soil, camp trails', use: 'Calming digestive infusion, mild anti-inflammatory wash.', prep: 'Steep yellow-green cone heads 5–8 min covered.', warn: 'Asteraceae allergy caution.' },
  { id: 'selfheal', cat: 'Medicinal', title: 'Self-Heal (Heal-All)', latin: 'Prunella vulgaris', leaf: 'Broad', flower: 'Purple', season: 'Summer', habitat: 'Woodland edges, damp pastures', use: 'Sore throat gargle and minor skin abrasion rinse.', prep: 'Infuse purple-violet flower spikes in hot water 10 min.', warn: 'Confirm square mint-family stem and opposite leaves.' },
  { id: 'mullein', cat: 'Medicinal', title: 'Great Mullein', latin: 'Verbascum thapsus', leaf: 'Rosette', flower: 'Yellow', season: 'Summer', habitat: 'Gravel banks, sunny clearings', use: 'Soothing respiratory tea (strain fine hairs); soft emergency bandage.', prep: 'Steep dried leaves and strain through fine cloth.', warn: 'Tiny leaf hairs irritate skin/throat if unstrained.' },
  { id: 'elder', cat: 'Edible', title: 'Blue / Black Elderberry', latin: 'Sambucus nigra / cerulea', leaf: 'Feathery', flower: 'White', season: 'Autumn', habitat: 'Stream banks, hedgerows', use: 'Vitamin-rich cooked syrup for seasonal immune support.', prep: 'Simmer ripe berries 15–20 min and strain; discard stems/seeds.', warn: 'Raw berries, bark, and leaves contain cyanogenic glycosides — always cook.' },
  { id: 'dandelion', cat: 'Edible', title: 'Dandelion', latin: 'Taraxacum officinale', leaf: 'Rosette', flower: 'Yellow', season: 'Spring', habitat: 'Open fields, temperate regions worldwide', use: 'Entire plant edible: young greens (vitamins A/C/K), roasted root coffee substitute.', prep: 'Blanch older leaves to reduce bitterness; roast scrubbed roots.', warn: 'Hollow single flower stem with milky sap distinguishes from cat’s ear.' },
  { id: 'cattail', cat: 'Edible', title: 'Broadleaf Cattail', latin: 'Typha latifolia', leaf: 'Broad', flower: 'Green', season: 'Spring', habitat: 'Freshwater marshes, pond margins', use: 'Starchy rhizomes, tender spring shoots, edible pollen flour; fluff tinder.', prep: 'Peel lower shoot core raw/boiled; dry and sift golden pollen.', warn: 'Avoid polluted runoff ponds (bioaccumulates heavy metals).' },
  { id: 'clover', cat: 'Edible', title: 'Red & White Clover', latin: 'Trifolium pratense / repens', leaf: 'Broad', flower: 'Purple', season: 'Spring', habitat: 'Pastures, meadows', use: 'Protein-rich blossoms and young leaves; mild expectorant tea.', prep: 'Steep fresh/dried flower heads 8 min or toss into field rations.', warn: 'Avoid moldy/fermenting clover.' },
  { id: 'pine', cat: 'Edible', title: 'White Pine Needles', latin: 'Pinus strobus', leaf: 'Needle', flower: 'Green', season: 'Autumn', habitat: 'Northern temperate forests', use: 'High vitamin C winter infusion; pitch resin seals small wood/gear leaks.', prep: 'Steep chopped needles in hot (not boiling) water 10 min.', warn: 'Avoid Yew (Taxus) flat needles & Ponderosa pine (pregnancy caution).' },
  { id: 'hemlock', cat: 'Look-Alike', title: 'Poison Hemlock vs Wild Carrot', latin: 'Conium maculatum', leaf: 'Feathery', flower: 'White', season: 'Summer', habitat: 'Ditches, damp waste ground', use: 'DEADLY TOXIC — reference only to prevent fatal misidentification.', prep: 'DO NOT INGEST OR HANDLE BARE-HANDED.', warn: 'Purple-spotted hollow hairless stem + musty odor (Wild Carrot has hairy stem).' },
  { id: 'foxglove', cat: 'Look-Alike', title: 'Foxglove vs Comfrey', latin: 'Digitalis purpurea', leaf: 'Rosette', flower: 'Purple', season: 'Summer', habitat: 'Clearings, woodland edges', use: 'TOXIC CARDIAC GLYCOSIDES — reference only for field safety.', prep: 'DO NOT CONSUME.', warn: 'Contains digitoxin; never harvest unknown rosette leaves before flowering.' },
  { id: 'bowline', cat: 'Knot-Craft', title: 'Bowline ("King of Knots")', habitat: 'Rescue, rigging, mooring', use: 'Non-slipping fixed loop that unties easily even after heavy load.', prep: 'Form overhand loop ("rabbit hole"), pass tail up, around standing part, back down.', warn: 'Add a stopper knot on slick synthetic cordage.' },
  { id: 'tautline', cat: 'Knot-Craft', title: 'Taut-Line Hitch', habitat: 'Shelters, tarps, ridgelines', use: 'Adjustable friction loop that holds tension on tent guylines.', prep: 'Two wraps inside the loop around standing line, one wrap outside.', warn: 'Dress coils neatly before loading.' },
  { id: 'clove', cat: 'Knot-Craft', title: 'Clove Hitch + Half Hitches', habitat: 'Pioneering, spar lashing', use: 'Quickly anchors a rope to a post or pole to begin square lashing.', prep: 'Two opposing wraps trapping the tail under the crossing turn.', warn: 'Back up with half-hitches if load shifts direction.' },
  { id: 'ors', cat: 'First-Aid', title: 'Oral Rehydration Solution (1 L)', habitat: 'Dehydration & heat exhaustion', use: 'Restores electrolytes rapidly using basic camp rations.', prep: '1 L boiled/filtered water + 6 level tsp sugar + 1/2 level tsp salt.', warn: 'Never exceed salt ratio; sip slowly.' },
  { id: 'hypo', cat: 'First-Aid', title: 'Field Hypothermia Protocol', habitat: 'Cold, wet, windy exposure', use: 'Prevents core temperature drop and afterdrop shock.', prep: 'Strip wet layers, insulate from ground, dry wool/foil wrap, warm core first.', warn: 'Do not rub frostbitten extremities or give alcohol.' },
  { id: 'water', cat: 'First-Aid', title: 'Emergency Water Disinfection', habitat: 'Backcountry streams & catchments', use: 'Eliminates bacteria, viruses, and protozoa offline.', prep: 'Pre-filter through cloth -> rolling boil 1 min (3 min above 2,000 m).', warn: 'Let sediment settle before boiling or chemical treatment.' },
];

export const FieldSuiteWorkspace: React.FC<{ initialTab?: 'chronos' | 'hermes' | 'herbarium' }> = ({ initialTab = 'chronos' }) => {
  const { theme, lang, sendToAcademy } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'chronos' | 'hermes' | 'herbarium'>(initialTab);
  const trField = {
    en: { t1: '01 · CHRONOS (LOGBOOK)', t2: '02 · HERMES (MORSE / RNS LORA)', t3: '03 · HERBARIUM (ENCYCLOPEDIA)', sub: 'Offline Field & Expedition Suite' },
    ja: { t1: '01 · CHRONOS（遠征日誌）', t2: '02 · HERMES（モールス/LoRa）', t3: '03 · HERBARIUM（植物図鑑）', sub: 'オフライン野外・通信スイート' },
    es: { t1: '01 · CHRONOS (BITÁCORA)', t2: '02 · HERMES (MORSE / LORA)', t3: '03 · HERBARIUM (ENCICLOPEDIA)', sub: 'Suite Offline de Campo' },
    fr: { t1: '01 · CHRONOS (JOURNAL)', t2: '02 · HERMES (MORSE / LORA)', t3: '03 · HERBARIUM (HERBIER)', sub: 'Suite Terrain Hors-Ligne' },
    pt: { t1: '01 · CHRONOS (DIÁRIO)', t2: '02 · HERMES (MORSE / LORA)', t3: '03 · HERBARIUM (ENCICLOPÉDIA)', sub: 'Suíte Offline de Campo' },
  }[lang] || { t1: '01 · CHRONOS (LOGBOOK)', t2: '02 · HERMES (MORSE / RNS LORA)', t3: '03 · HERBARIUM (ENCYCLOPEDIA)', sub: 'Offline Field & Expedition Suite' };

  // Chronos state
  const [crew, setCrew] = useState(2);
  const [days, setDays] = useState(3);
  const [journal, setJournal] = usePersistedState<string>('mazzaroth_chronos_journal', 'Field Log — Day 1: Camp established above ridge line. Water source filtered.');

  // Hermes state (Two-way Text <-> Morse + Live Tap Keyer + Reticulum/LoRa Bridge)
  const [hermesDir, setHermesDir] = useState<'t2m' | 'm2t' | 'tap'>('t2m');
  const [morseInput, setMorseInput] = useState('SOS MAZZAROTH');
  const [morseCodeInput, setMorseCodeInput] = useState('... --- ... / -- .- --.. --.. .- .-. --- - ....');
  const [tappedMorse, setTappedMorse] = useState('');
  const keyDownAtRef = useRef<number>(0);
  const lastKeyUpAtRef = useRef<number>(0);
  const [loraCallsign, setLoraCallsign] = useState('BASE-01');
  const [loraFreq, setLoraFreq] = useState('915.0 MHz · SF9');
  const [loraStatus, setLoraStatus] = useState<{ ready: boolean; reticulum_installed: boolean; serial_ports: string[] } | null>(null);
  const [loraNotice, setLoraNotice] = useState<string>('');
  const [meshMsgs, setMeshMsgs] = usePersistedState<{ from: string; text: string; ts: string }[]>('mazzaroth_hermes_mesh', [
    { from: 'BASE-01', text: 'Local mesh bulletin active. Export via LAN SYNC to share across devices.', ts: '12:00' },
  ]);
  const [meshDraft, setMeshDraft] = useState('');

  useEffect(() => {
    if (tab !== 'hermes') return;
    fetch('/api/lora/status').then((r) => (r.ok ? r.json() : null)).then((d) => d && setLoraStatus(d)).catch(() => {});
  }, [tab]);

  // Herbarium Visual Identification Matrix filters
  const [herbFilter, setHerbFilter] = useState<'All' | HerbariumEntry['cat']>('All');
  const [leafFilter, setLeafFilter] = useState<string>('All');
  const [flowerFilter, setFlowerFilter] = useState<string>('All');
  const [seasonFilter, setSeasonFilter] = useState<string>('All');
  const [herbQuery, setHerbQuery] = useState('');

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream
    ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10'
    : 'border-[var(--mz-border)] hover:bg-white/10';

  const encodedMorse = useMemo(
    () =>
      morseInput
        .toUpperCase()
        .split('')
        .map((ch) => (ch === ' ' ? '/' : MORSE_MAP[ch] || ''))
        .filter(Boolean)
        .join(' '),
    [morseInput]
  );

  const decodedPlain = useMemo(
    () => decodeMorse(hermesDir === 'tap' ? tappedMorse : morseCodeInput),
    [hermesDir, tappedMorse, morseCodeInput]
  );
  const activeMorseToPlay = hermesDir === 't2m' ? encodedMorse : hermesDir === 'tap' ? tappedMorse : morseCodeInput;

  const handleTapDown = () => {
    const now = performance.now();
    keyDownAtRef.current = now;
    if (lastKeyUpAtRef.current > 0) {
      const gap = now - lastKeyUpAtRef.current;
      if (gap > 1200) setTappedMorse((s) => (s && !s.endsWith(' / ') ? `${s} / ` : s));
      else if (gap > 420) setTappedMorse((s) => (s && !s.endsWith(' ') ? `${s} ` : s));
    }
  };

  const handleTapUp = () => {
    const dur = performance.now() - keyDownAtRef.current;
    lastKeyUpAtRef.current = performance.now();
    const sym = dur >= 180 ? '-' : '.';
    setTappedMorse((s) => s + sym);
    playClick();
  };

  const sendViaReticulum = async () => {
    const payload = hermesDir === 't2m' ? morseInput : decodedPlain;
    try {
      const res = await fetch('/api/lora/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callsign: loraCallsign, freq: loraFreq, payload }),
      });
      const data = await res.json();
      setLoraNotice(`[${data.mode}] ${data.message}`);
      if (data.ok) playSuccess();
    } catch {
      setLoraNotice('Unable to reach local /api/lora/send bridge.');
    }
  };

  const playMorseAudio = () => {
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      let t = ctx.currentTime + 0.05;
      const unit = 0.065;
      for (const sym of activeMorseToPlay) {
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

  const filteredHerb = useMemo(() => {
    const q = herbQuery.trim().toLowerCase();
    return HERBARIUM_CARDS.filter((h) => {
      if (herbFilter !== 'All' && h.cat !== herbFilter) return false;
      if (leafFilter !== 'All' && h.leaf !== leafFilter) return false;
      if (flowerFilter !== 'All' && h.flower !== flowerFilter) return false;
      if (seasonFilter !== 'All' && h.season !== seasonFilter) return false;
      if (!q) return true;
      return `${h.title} ${h.latin || ''} ${h.habitat} ${h.use} ${h.prep}`.toLowerCase().includes(q);
    });
  }, [herbFilter, leafFilter, flowerFilter, seasonFilter, herbQuery]);

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          {([
            ['chronos', trField.t1],
            ['hermes', trField.t2],
            ['herbarium', trField.t3],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => { playClick(); setTab(id); }}
              className={`px-3 py-1.5 border font-mono text-[11px] font-bold uppercase transition-colors ${
                tab === id
                  ? isCream ? 'bg-[#2B241C] text-[#EFE1C6] border-[#2B241C]' : 'bg-[var(--mz-accent)] text-[#141218] border-[var(--mz-accent)]'
                  : btnCls
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] opacity-65 uppercase">{trField.sub}</span>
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs font-bold uppercase tracking-wider">Morse & Reticulum / LoRa</div>
                <div className="flex gap-1">
                  {([
                    ['t2m', 'TEXT → MORSE'],
                    ['m2t', 'MORSE → TEXT'],
                    ['tap', '[ KEY ] PADDLE'],
                  ] as const).map(([m, lbl]) => (
                    <button
                      key={m}
                      onClick={() => setHermesDir(m)}
                      className={`px-2 py-0.5 border font-mono text-[10px] font-bold ${hermesDir === m ? 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4]' : btnCls}`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              {hermesDir === 't2m' ? (
                <>
                  <input
                    value={morseInput}
                    onChange={(e) => setMorseInput(e.target.value)}
                    placeholder="Type plain text to encode…"
                    className="w-full px-3 py-2 border border-current/25 bg-transparent font-mono text-xs"
                  />
                  <div className="p-3 border border-current/15 font-mono text-sm tracking-widest break-words min-h-[54px]">
                    {encodedMorse || '—'}
                  </div>
                </>
              ) : hermesDir === 'm2t' ? (
                <>
                  <input
                    value={morseCodeInput}
                    onChange={(e) => setMorseCodeInput(e.target.value)}
                    placeholder="Enter Morse (space between letters, / between words)…"
                    className="w-full px-3 py-2 border border-current/25 bg-transparent font-mono text-xs"
                  />
                  <div className="p-3 border border-current/15 font-mono text-sm tracking-wide break-words min-h-[54px]">
                    {decodedPlain || '—'}
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <button
                      onPointerDown={handleTapDown}
                      onPointerUp={handleTapUp}
                      className="flex-1 py-4 border-2 border-[#F0CC66] bg-[#F0CC66]/15 text-[#F0CC66] font-mono text-sm font-extrabold uppercase active:scale-95"
                    >
                      [ KEY ] HOLD &amp; RELEASE (SHORT = . / LONG = -)
                    </button>
                    <button onClick={() => { setTappedMorse(''); lastKeyUpAtRef.current = 0; }} className={`px-3 border font-mono text-xs ${btnCls}`}>
                      CLEAR
                    </button>
                  </div>
                  <div className="p-2.5 border border-current/15 font-mono text-xs space-y-1">
                    <div className="opacity-70">TAPPED: {tappedMorse || '—'}</div>
                    <div className="font-bold text-[#4ECDC4]">DECODED: {decodedPlain || '—'}</div>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                {['CQ DE', 'SOS', 'WX CLEAR', 'QRV', '73'].map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setHermesDir('t2m');
                      setMorseInput(`${p} ${loraCallsign}`);
                    }}
                    className={`px-2 py-0.5 border font-mono text-[10px] ${btnCls}`}
                  >
                    {p}
                  </button>
                ))}
                <button onClick={playMorseAudio} className={`ml-auto px-3 py-1 border font-mono text-[10px] font-bold uppercase ${btnCls}`}>
                  ▶ PLAY AUDIO
                </button>
              </div>
              <div className="pt-2 border-t border-current/15 space-y-1.5">
                <div className="flex gap-2 text-[10px] font-mono">
                  <input value={loraCallsign} onChange={(e) => setLoraCallsign(e.target.value.toUpperCase())} className="w-24 px-2 py-1 border border-current/25 bg-transparent" placeholder="CALLSIGN" />
                  <select value={loraFreq} onChange={(e) => setLoraFreq(e.target.value)} className="flex-1 px-2 py-1 border border-current/25 bg-transparent">
                    <option value="915.0 MHz · SF9">915.0 MHz (US/AU · SF9)</option>
                    <option value="868.1 MHz · SF9">868.1 MHz (EU · SF9)</option>
                    <option value="923.2 MHz · SF10">923.2 MHz (JP/AS · SF10)</option>
                    <option value="433.175 MHz · SF11">433.175 MHz (Long Range · SF11)</option>
                  </select>
                  <button onClick={sendViaReticulum} className="px-2.5 py-1 border border-[#4ECDC4] text-[#4ECDC4] font-bold">
                    TX RNS/LORA
                  </button>
                </div>
                <div className="p-2 border border-current/15 font-mono text-[10px] opacity-80">
                  {loraStatus
                    ? `RNS: ${loraStatus.reticulum_installed ? 'READY' : 'NOT INSTALLED'} · SERIAL: ${loraStatus.serial_ports.length ? loraStatus.serial_ports.join(', ') : 'NONE'}`
                    : `LORA FRAME [${loraFreq}] | SRC:${loraCallsign}`}
                </div>
                {loraNotice && <div className="text-[10px] font-mono text-[#F0CC66]">{loraNotice}</div>}
              </div>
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
                  setMeshMsgs((p) => [...p.slice(-19), { from: loraCallsign || 'NODE-LOCAL', text: meshDraft.trim(), ts }]);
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Medicinal', 'Edible', 'Look-Alike', 'Knot-Craft', 'First-Aid'] as const).map((c) => (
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
              <input
                value={herbQuery}
                onChange={(e) => setHerbQuery(e.target.value)}
                placeholder="Search species, Latin name, or use…"
                className="px-3 py-1 border border-current/25 bg-transparent font-mono text-xs w-64"
              />
            </div>
            {/* Visual Identification Matrix */}
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
              <span className="opacity-70 uppercase">ID MATRIX:</span>
              <select value={leafFilter} onChange={(e) => setLeafFilter(e.target.value)} className="px-2 py-1 border border-current/25 bg-transparent">
                <option value="All">Leaf: All</option>
                <option value="Feathery">Leaf: Feathery</option>
                <option value="Broad">Leaf: Broad</option>
                <option value="Rosette">Leaf: Rosette</option>
                <option value="Needle">Leaf: Needle</option>
              </select>
              <select value={flowerFilter} onChange={(e) => setFlowerFilter(e.target.value)} className="px-2 py-1 border border-current/25 bg-transparent">
                <option value="All">Flower: All</option>
                <option value="White">Flower: White</option>
                <option value="Yellow">Flower: Yellow</option>
                <option value="Purple">Flower: Purple</option>
                <option value="Green">Flower: Green</option>
              </select>
              <select value={seasonFilter} onChange={(e) => setSeasonFilter(e.target.value)} className="px-2 py-1 border border-current/25 bg-transparent">
                <option value="All">Season: All</option>
                <option value="Spring">Season: Spring</option>
                <option value="Summer">Season: Summer</option>
                <option value="Autumn">Season: Autumn</option>
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredHerb.map((h) => (
                <div key={h.id} className={`border p-4 space-y-2 ${cardCls}`}>
                  <img
                    src={`/resources/herbarium/${h.id}.jpg`}
                    alt={h.title}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                    className="w-full h-28 object-cover border border-current/15 mb-1"
                  />
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase opacity-70">
                    <span>{h.cat}{h.leaf ? ` · ${h.leaf}` : ''}</span>
                    {h.latin && <span className="italic normal-case">{h.latin}</span>}
                  </div>
                  <div className="text-sm font-bold">{h.title}</div>
                  <div className="text-[11px] opacity-70">Habitat: {h.habitat}</div>
                  <p className="text-xs leading-relaxed opacity-90">{h.use}</p>
                  <div className="text-[11px] opacity-80"><strong>Prep:</strong> {h.prep}</div>
                  <div className="pt-1.5 border-t border-current/15 flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-mono ${h.cat === 'Look-Alike' ? 'text-rose-400 font-bold' : 'opacity-75'}`}>
                      ⚠ {h.warn}
                    </span>
                    <button
                      onClick={() => {
                        playSuccess();
                        sendToAcademy({ title: `${h.title} (${h.cat})`, content: `${h.use} Prep: ${h.prep} Caution: ${h.warn}`, source: 'Herbarium' });
                      }}
                      className={`px-2 py-0.5 border font-mono text-[10px] font-bold shrink-0 ${btnCls}`}
                    >
                      → Solstice
                    </button>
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
