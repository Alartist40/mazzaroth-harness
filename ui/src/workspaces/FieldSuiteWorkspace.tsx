import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { SosFieldCardDrawer } from '../components/SosFieldCardDrawer';
import { usePersistedState } from '../hooks/usePersistedState';
import { encryptLocalText, decryptLocalText } from '../utils/vaultCrypto';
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

export const FieldSuiteWorkspace: React.FC<{ initialTab?: 'chronos' | 'hermes' | 'ops' }> = ({ initialTab = 'chronos' }) => {
  const { theme, lang, userTier, pinnedCoords } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'chronos' | 'hermes' | 'ops'>(initialTab);
  const [sosOpen, setSosOpen] = useState(false);
  const [sopChecks, setSopChecks] = usePersistedState<Record<string, boolean>>('mazzaroth_pharos_sop_v1', {
    water: true,
    tccc: false,
    maps: true,
    power: false,
    comms: false,
    shelter: false,
  });
  const terraWaypoints = useMemo<{ name: string; tag: string; lat: number; lon: number; note?: string }[]>(() => {
    try {
      const fp = JSON.parse(localStorage.getItem('mazzaroth_field_pins') || '[]');
      const wp = JSON.parse(localStorage.getItem('mazzaroth_pins') || '[]');
      const a = Array.isArray(fp) ? fp.map((p: any) => ({ name: String(p.name || 'Field Pin'), tag: String(p.tag || 'PIN'), lat: Number(p.lat) || 0, lon: Number(p.lon) || 0, note: p.note })) : [];
      const b = Array.isArray(wp) ? wp.map((p: any) => ({ name: String(p.name || 'Saved Place'), tag: 'MAP', lat: Number(p.lat) || 0, lon: Number(p.lon) || 0 })) : [];
      return [...a, ...b].slice(0, 24);
    } catch {
      return [];
    }
  }, [tab]);
  const trField = {
    en: { t1: '01 · CHRONOS (LOGBOOK)', t2: '02 · CURSUS (RELAY / MORSE)', t3: '03 · OPS & WAYPOINTS', sub: 'Pharos · Field Ops & Beacon Pillar' },
    ja: { t1: '01 · CHRONOS（遠征日誌）', t2: '02 · CURSUS（中継・モールス/LoRa）', t3: '03 · 作戦準備＆地点同期', sub: 'Pharos · 野外作戦・通信ピラー' },
    es: { t1: '01 · CHRONOS (BITÁCORA)', t2: '02 · CURSUS (RELEVO MORSE / LORA)', t3: '03 · OPS Y PUNTOS GPS', sub: 'Pharos · Operaciones de Campo' },
    fr: { t1: '01 · CHRONOS (JOURNAL)', t2: '02 · CURSUS (RELAIS MORSE / LORA)', t3: '03 · OPS & POINTS GPS', sub: 'Pharos · Pilier Terrain & Balise' },
    pt: { t1: '01 · CHRONOS (DIÁRIO)', t2: '02 · CURSUS (RELÉ MORSE / LORA)', t3: '03 · OPS & WAYPOINTS', sub: 'Pharos · Operações de Campo' },
  }[lang] || { t1: '01 · CHRONOS (LOGBOOK)', t2: '02 · CURSUS (RELAY / MORSE)', t3: '03 · OPS & WAYPOINTS', sub: 'Pharos · Field Ops & Beacon Pillar' };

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

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'chronos', label: trField.t1 },
          { id: 'hermes', label: trField.t2 },
          { id: 'ops', label: trField.t3 },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream}
        right={
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                playClick();
                setSosOpen(true);
              }}
              className="px-2.5 py-0.5 bg-[#dc2626] text-white font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-[#b91c1c]"
            >
              SOS FIELD CARD
            </button>
            <button
              onClick={() => window.print()}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase ${isCream ? 'border-[#2B241C]/45 text-[#221C16]' : 'border-[#EBE4D6]/25 text-[#D8D0E4] hover:border-[#F0CC66]'}`}
              title="Print Wallet-Sized SOS / ICE Emergency Card"
            >
              PRINT ICE
            </button>
            <span className="font-mono text-[10px] opacity-65 uppercase hidden sm:inline">{trField.sub}</span>
          </div>
        }
      />
      <SosFieldCardDrawer open={sosOpen} onClose={() => setSosOpen(false)} />

      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'chronos' && (
          <div className="space-y-4">
            <div className={`border p-3 flex flex-wrap items-center justify-between gap-2 ${cardCls}`}>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#f59e0b]">
                Offgrid Field Triage Quick-Lookup
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                {[
                  { label: 'Bleeding / Tourniquet', q: 'tourniquet hemorrhage bleeding' },
                  { label: 'Hypothermia', q: 'hypothermia rewarming cold' },
                  { label: 'Water Purification', q: 'water purification boil filter' },
                  { label: 'Burns / Shock', q: 'burns shock triage' },
                ].map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => {
                      playClick();
                      api.searchVault(t.q, 3).then((hits) => {
                        const summary = hits[0]?.snippet || hits[0]?.text?.slice(0, 180) || 'No offline match found.';
                        const clean = summary.replace(/<[^>]+>/g, '');
                        setJournal(`[TRIAGE: ${t.label}]\n${hits[0]?.doc_title || 'Vault'}: ${clean}\n\n${journal}`);
                      }).catch(() => {});
                    }}
                    className="px-2 py-1 border border-current/25 hover:border-[#F0CC66] hover:text-[#F0CC66] uppercase transition-colors"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-5 border p-4 space-y-4 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold uppercase tracking-wider">Expedition Ration & Almanac</span>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const raw = localStorage.getItem('mazzaroth_ledger_pantry_v1') || localStorage.getItem('mazzaroth_ledger_items');
                      if (raw) {
                        const items = JSON.parse(raw);
                        const totalKcal = Array.isArray(items)
                          ? items.reduce((s: number, it: any) => s + (Number(it.kcalPerUnit || 400) * Number(it.qty || 1)), 0)
                          : 0;
                        if (totalKcal > 0) setDays(Math.max(1, Math.min(90, Math.round(totalKcal / (crew * 2600)))));
                      }
                    } catch {}
                    playSuccess();
                  }}
                  className="px-2 py-0.5 border border-[#4ECDC4]/50 text-[#4ECDC4] font-mono text-[9px] uppercase hover:bg-[#4ECDC4]/15"
                >
                  SYNC LEDGER PANTRY
                </button>
              </div>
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
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold uppercase tracking-wider">Field Expedition Journal</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={async () => {
                      const locked = journal.startsWith('MZENC1:');
                      const pw = window.prompt(locked ? 'Enter passphrase to decrypt journal:' : 'Enter passphrase to AES-256-GCM encrypt journal:');
                      if (!pw) return;
                      try {
                        setJournal(locked ? await decryptLocalText(journal, pw) : await encryptLocalText(journal, pw));
                        playSuccess();
                      } catch {
                        window.alert('Incorrect passphrase or corrupted ciphertext.');
                      }
                    }}
                    className={`px-2.5 py-1 border font-mono text-[10px] font-bold ${journal.startsWith('MZENC1:') ? 'border-[#F0CC66] text-[#F0CC66]' : btnCls}`}
                  >
                    {journal.startsWith('MZENC1:') ? 'UNLOCK AES' : 'ENCRYPT AES'}
                  </button>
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
              </div>
              <textarea
                value={journal}
                onChange={(e) => setJournal(e.target.value)}
                rows={10}
                className="w-full flex-1 p-3 border border-current/20 bg-transparent font-mono text-xs leading-relaxed resize-none"
              />
            </div>
          </div>
          </div>
        )}

        {tab === 'hermes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {userTier !== 'pro' ? (
              <div className={`lg:col-span-6 border p-4 flex flex-col justify-center gap-2 ${cardCls}`}>
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#F0CC66]">Pharos · Guided Tier</div>
                <p className="font-mono text-xs opacity-80 leading-relaxed">
                  Cursus simplified LAN Mesh Bulletin and 1-Tap SOS Field Card are active. Raw Morse keyer &amp; RNS/LoRa packet telemetry unlock in <strong>03 · PRO</strong>.
                </p>
              </div>
            ) : (
            <div className={`lg:col-span-6 border p-4 space-y-3 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs font-bold uppercase tracking-wider">Cursus · Morse &amp; Reticulum / LoRa</div>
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
            )}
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

        {tab === 'ops' && (() => {
          const sopItems = [
            { id: 'water', title: 'Water Autonomy (9L / Person + Boil / Filter Verified)', detail: '3L/day drinking & cooking for 72h; unscented 6% chlorine backup packed.' },
            { id: 'tccc', title: 'MARCH Trauma & First-Aid Pouch', detail: 'CoTCCC windlass tourniquet, pressure dressing, ORS packets, thermal mylar wrap.' },
            { id: 'maps', title: 'Terra Offline PMTiles & Compass Calibrated', detail: 'Regional .pmtiles cached locally; baseplate compass & printed SOS card stored.' },
            { id: 'power', title: 'Off-Grid Power & Solar Bank Charged', detail: 'Battery bank >= 80%, red-LED headlamp tested, spare cells sealed dry.' },
            { id: 'comms', title: 'Comms Window & Morse/LoRa Schedule Set', detail: 'Top-of-hour listening schedule, callsign & emergency contact frequencies logged.' },
            { id: 'shelter', title: '72-Hour Shelter, Wool Layer & Ration Pack', detail: 'Tarp/cordage (Bowline & Taut-line ready), dry wool base, 6,000+ kcal sealed.' },
          ];
          const doneCount = sopItems.filter((i) => sopChecks[i.id]).length;
          const readinessPct = Math.round((doneCount / sopItems.length) * 100);
          return (
            <div className="space-y-4">
              {/* Mission Telemetry Strip */}
              <div className={`border p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs ${cardCls}`}>
                <div>
                  <div className="text-[10px] opacity-65 uppercase">Active Sector (Terra Sync)</div>
                  <div className="font-bold text-[#4ECDC4] truncate">
                    {pinnedCoords ? `${pinnedCoords.label} (${pinnedCoords.lat.toFixed(2)}°, ${pinnedCoords.lon.toFixed(2)}°)` : 'Local Node (Unpinned)'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] opacity-65 uppercase">Lunar Almanac</div>
                  <div className="font-bold text-[#F0CC66]">{moonPhase} (Day {moonDay})</div>
                </div>
                <div>
                  <div className="text-[10px] opacity-65 uppercase">Terra Waypoints</div>
                  <div className="font-bold">{terraWaypoints.length} Synced Pin(s)</div>
                </div>
                <div>
                  <div className="text-[10px] opacity-65 uppercase">72h Readiness</div>
                  <div className="font-bold text-[#6FE0A4]">{readinessPct}% ({doneCount}/{sopItems.length})</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* 72-Hour Readiness SOP Checklist */}
                <div className={`lg:col-span-7 border p-4 space-y-3 ${cardCls}`}>
                  <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                  <div className="flex items-center justify-between font-mono text-xs font-bold uppercase">
                    <span className="text-[#6FE0A4]">72-Hour Off-Grid Readiness SOP</span>
                    <span>{readinessPct}% READY</span>
                  </div>
                  <div className="h-1.5 w-full bg-black/30 overflow-hidden">
                    <div className="h-full bg-[#6FE0A4] transition-all" style={{ width: `${readinessPct}%` }} />
                  </div>
                  <div className="space-y-2">
                    {sopItems.map((it) => (
                      <label key={it.id} className="flex items-start gap-2.5 p-2.5 border border-current/20 cursor-pointer hover:border-[#F0CC66]/60">
                        <input
                          type="checkbox"
                          checked={Boolean(sopChecks[it.id])}
                          onChange={() => {
                            playClick();
                            setSopChecks((p) => ({ ...p, [it.id]: !p[it.id] }));
                          }}
                          className="mt-0.5"
                        />
                        <div className="space-y-0.5">
                          <div className={`font-mono text-xs font-bold ${sopChecks[it.id] ? 'line-through opacity-55' : ''}`}>{it.title}</div>
                          <div className="text-[11px] opacity-75">{it.detail}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Live Terra Waypoint Bridge */}
                <div className={`lg:col-span-5 border p-4 space-y-3 ${cardCls}`}>
                  <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                  <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">
                    Synced Terra Orbis Waypoints ({terraWaypoints.length})
                  </div>
                  {terraWaypoints.length === 0 ? (
                    <p className="font-mono text-xs opacity-70 leading-relaxed">
                      Drop Camp, Water, Lookout, or Star pins in <strong>Terra → Orbis</strong>; they sync here automatically for encrypted logging or Morse/LoRa beacon dispatch.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {terraWaypoints.map((wp, idx) => (
                        <div key={`${wp.name}-${idx}`} className="p-2.5 border border-current/20 space-y-1.5 font-mono text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold truncate">[{wp.tag}] {wp.name}</span>
                            <span className="text-[10px] opacity-75 shrink-0">{wp.lat.toFixed(3)}°, {wp.lon.toFixed(3)}°</span>
                          </div>
                          {wp.note && <div className="text-[11px] opacity-80">{wp.note}</div>}
                          <div className="flex gap-1.5 pt-0.5 text-[10px]">
                            <button
                              type="button"
                              onClick={() => {
                                playSuccess();
                                setJournal(`[WAYPOINT ${wp.tag}] ${wp.name} @ ${wp.lat.toFixed(4)}, ${wp.lon.toFixed(4)}${wp.note ? ` — ${wp.note}` : ''}\n${journal}`);
                                setTab('chronos');
                              }}
                              className="px-2 py-0.5 border border-[#F0CC66]/70 text-[#F0CC66] uppercase font-bold"
                            >
                              → Logbook
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playClick();
                                setMorseInput(`${wp.tag} ${wp.name.toUpperCase().replace(/[^A-Z0-9 ]/g, '')} ${wp.lat.toFixed(2)} ${wp.lon.toFixed(2)}`);
                                setHermesDir('t2m');
                                setTab('hermes');
                              }}
                              className="px-2 py-0.5 border border-[#4ECDC4]/70 text-[#4ECDC4] uppercase font-bold"
                            >
                              → Morse TX
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default FieldSuiteWorkspace;
