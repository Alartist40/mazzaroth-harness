import React, { useEffect, useRef, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { awardHabitsXp } from '../utils/habitsReward';
import { playClick, playSuccess } from '../utils/sfx';

type VoiceKind = 'organ' | 'piano' | 'strings' | 'bell';

interface HymnEntry {
  id: string;
  title: string;
  author: string;
  key: string;
  chords: string[];
  notes: number[];
  lyrics: string[];
}

const HYMNS: HymnEntry[] = [
  {
    id: 'amazing', title: 'Amazing Grace', author: 'John Newton (1779)', key: 'G Major',
    chords: ['G', 'G7', 'C', 'G', 'Em', 'D7', 'G'],
    notes: [392, 523.25, 659.25, 523.25, 659.25, 587.33, 523.25, 440, 392, 392, 523.25, 659.25, 523.25, 659.25, 587.33, 783.99],
    lyrics: [
      '1. Amazing grace! How sweet the sound, that saved a wretch like me;',
      'I once was lost, but now am found, was blind, but now I see.',
      '2. ’Twas grace that taught my heart to fear, and grace my fears relieved;',
      'How precious did that grace appear the hour I first believed!',
    ],
  },
  {
    id: 'holy', title: 'Holy, Holy, Holy', author: 'Reginald Heber (1826)', key: 'D Major',
    chords: ['D', 'Bm', 'A', 'G', 'D', 'A7', 'D'],
    notes: [293.66, 293.66, 369.99, 369.99, 440, 440, 493.88, 493.88, 587.33, 493.88, 440, 369.99, 329.63, 293.66],
    lyrics: [
      '1. Holy, holy, holy! Lord God Almighty! Early in the morning our song shall rise to Thee;',
      'Holy, holy, holy, merciful and mighty! God in three Persons, blessed Trinity!',
    ],
  },
  {
    id: 'joyful', title: 'Joyful, Joyful, We Adore Thee', author: 'Henry van Dyke / Beethoven', key: 'C Major',
    chords: ['C', 'G7', 'C', 'F', 'C', 'G', 'C'],
    notes: [329.63, 329.63, 349.23, 392, 392, 349.23, 329.63, 293.66, 261.63, 261.63, 293.66, 329.63, 329.63, 293.66, 293.66],
    lyrics: [
      '1. Joyful, joyful, we adore Thee, God of glory, Lord of love;',
      'Hearts unfold like flowers before Thee, opening to the sun above.',
    ],
  },
  {
    id: 'be_thou', title: 'Be Thou My Vision', author: 'Ancient Irish Hymn (8th c.)', key: 'Eb Major',
    chords: ['Eb', 'Bb', 'Cm', 'Ab', 'Eb', 'Bb7', 'Eb'],
    notes: [311.13, 311.13, 349.23, 311.13, 261.63, 233.08, 261.63, 311.13, 392, 466.16, 523.25, 466.16, 392],
    lyrics: [
      '1. Be Thou my Vision, O Lord of my heart; Naught be all else to me, save that Thou art—',
      'Thou my best Thought, by day or by night, Waking or sleeping, Thy presence my light.',
    ],
  },
  {
    id: 'fortress', title: 'A Mighty Fortress Is Our God', author: 'Martin Luther (1529)', key: 'C Major',
    chords: ['C', 'G', 'Am', 'Em', 'F', 'G7', 'C'],
    notes: [523.25, 523.25, 523.25, 392, 440, 493.88, 523.25, 493.88, 440, 392, 523.25, 493.88, 440, 392, 440, 349.23, 329.63, 293.66, 261.63],
    lyrics: [
      '1. A mighty fortress is our God, a bulwark never failing;',
      'Our helper He, amid the flood of mortal ills prevailing.',
    ],
  },
  {
    id: 'well', title: 'It Is Well With My Soul', author: 'Horatio Spafford / P. Bliss (1873)', key: 'C Major',
    chords: ['C', 'G7', 'C', 'F', 'D7', 'G', 'C'],
    notes: [392, 392, 349.23, 329.63, 329.63, 293.66, 329.63, 349.23, 440, 392, 349.23, 329.63],
    lyrics: [
      '1. When peace, like a river, attendeth my way, when sorrows like sea billows roll;',
      'Whatever my lot, Thou hast taught me to say, It is well, it is well with my soul.',
    ],
  },
  {
    id: 'abide', title: 'Abide With Me', author: 'Henry F. Lyte / W. H. Monk (1847)', key: 'Eb Major',
    chords: ['Eb', 'Bb7', 'Eb', 'Ab', 'Bb', 'Eb'],
    notes: [392, 392, 349.23, 311.13, 466.16, 523.25, 466.16, 466.16, 415.3, 392],
    lyrics: [
      '1. Abide with me; fast falls the eventide; The darkness deepens; Lord, with me abide!',
      'When other helpers fail and comforts flee, Help of the helpless, O abide with me.',
    ],
  },
  {
    id: 'fairest', title: 'Fairest Lord Jesus', author: 'Münster Gesangbuch (1677)', key: 'F Major',
    chords: ['F', 'Bb', 'F', 'C7', 'F'],
    notes: [349.23, 349.23, 392, 440, 349.23, 466.16, 466.16, 523.25, 440],
    lyrics: [
      '1. Fairest Lord Jesus, Ruler of all nature, O Thou of God and man the Son;',
      'Thee will I cherish, Thee will I honor, Thou, my soul’s glory, joy, and crown.',
    ],
  },
];

const KEYBOARD_NOTES: { note: string; hz: number; black?: boolean; keyBind: string }[] = [
  { note: 'C4', hz: 261.63, keyBind: 'A' },
  { note: 'C#4', hz: 277.18, black: true, keyBind: 'W' },
  { note: 'D4', hz: 293.66, keyBind: 'S' },
  { note: 'D#4', hz: 311.13, black: true, keyBind: 'E' },
  { note: 'E4', hz: 329.63, keyBind: 'D' },
  { note: 'F4', hz: 349.23, keyBind: 'F' },
  { note: 'F#4', hz: 369.99, black: true, keyBind: 'T' },
  { note: 'G4', hz: 392.0, keyBind: 'G' },
  { note: 'G#4', hz: 415.3, black: true, keyBind: 'Y' },
  { note: 'A4', hz: 440.0, keyBind: 'H' },
  { note: 'A#4', hz: 466.16, black: true, keyBind: 'U' },
  { note: 'B4', hz: 493.88, keyBind: 'J' },
  { note: 'C5', hz: 523.25, keyBind: 'K' },
  { note: 'D5', hz: 587.33, keyBind: 'L' },
  { note: 'E5', hz: 659.25, keyBind: ';' },
];

const CHORD_PADS: Record<string, number[]> = {
  C: [261.63, 329.63, 392.0],
  F: [349.23, 440.0, 523.25],
  G: [392.0, 493.88, 587.33],
  Am: [220.0, 261.63, 329.63],
  D: [293.66, 369.99, 440.0],
  Em: [329.63, 392.0, 493.88],
  Eb: [311.13, 392.0, 466.16],
  Bb: [233.08, 293.66, 349.23],
};

const EAR_DRILLS = [
  { name: 'Perfect 5th', kind: 'Interval', ratios: [1, 1.5] },
  { name: 'Major 3rd', kind: 'Interval', ratios: [1, 1.25] },
  { name: 'Minor 3rd', kind: 'Interval', ratios: [1, 1.2] },
  { name: 'Perfect 4th', kind: 'Interval', ratios: [1, 1.333] },
  { name: 'Octave', kind: 'Interval', ratios: [1, 2.0] },
  { name: 'Major Triad', kind: 'Chord', ratios: [1, 1.25, 1.5] },
  { name: 'Minor Triad', kind: 'Chord', ratios: [1, 1.2, 1.5] },
];

let sharedCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    if (!sharedCtx || sharedCtx.state === 'closed') sharedCtx = new AC();
    if (sharedCtx.state === 'suspended') sharedCtx.resume().catch(() => {});
    return sharedCtx;
  } catch {
    return null;
  }
}

function playSynthVoice(freq: number, voice: VoiceKind = 'piano', dur = 0.45, delay = 0) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const master = ctx.createGain();
  master.connect(ctx.destination);

  if (voice === 'organ') {
    // Rich pipe organ additive harmonics (fundamental + octave + 12th)
    [1, 2, 3].forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq * mult;
      g.gain.value = idx === 0 ? 0.11 : idx === 1 ? 0.055 : 0.025;
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + dur);
    });
    master.gain.setValueAtTime(0.01, t);
    master.gain.linearRampToValueAtTime(1.0, t + 0.04);
    master.gain.exponentialRampToValueAtTime(0.001, t + dur);
  } else {
    const osc = ctx.createOscillator();
    osc.type = voice === 'strings' ? 'sawtooth' : voice === 'bell' ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    if (voice === 'strings') {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 1350;
      osc.connect(flt).connect(master);
    } else {
      osc.connect(master);
    }
    master.gain.setValueAtTime(voice === 'strings' ? 0.01 : 0.14, t);
    if (voice === 'strings') master.gain.linearRampToValueAtTime(0.09, t + 0.08);
    master.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.start(t);
    osc.stop(t + dur);
  }
}

export const CadenceWorkspace: React.FC = () => {
  const { theme, lang } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'hymnal' | 'keyboard' | 'tuner' | 'ear'>('hymnal');
  const [selectedHymn, setSelectedHymn] = useState<HymnEntry>(HYMNS[0]);
  const [voice, setVoice] = useState<VoiceKind>('organ');
  const [transpose, setTranspose] = useState(0);
  const [hymnTempo, setHymnTempo] = useState(112);
  const [playingNoteIdx, setPlayingNoteIdx] = useState<number>(-1);
  const timersRef = useRef<number[]>([]);

  // Keyboard state
  const [activeKeyNote, setActiveKeyNote] = useState<string>('');
  const [sustain, setSustain] = useState(false);

  // Metronome & Tap Tempo state
  const [bpm, setBpm] = useState(96);
  const [beatsPerBar, setBeatsPerBar] = useState<2 | 3 | 4 | 6>(4);
  const [metroOn, setMetroOn] = useState(false);
  const [beat, setBeat] = useState(0);
  const lastTapRef = useRef<number>(0);

  // Ear training state
  const [earIdx, setEarIdx] = useState(0);
  const [earStreak, setEarStreak] = useState(0);
  const [earMsg, setEarMsg] = useState('Press HEAR SOUND then identify the interval or triad!');

  useEffect(() => () => { timersRef.current.forEach(clearTimeout); }, []);

  // Computer keyboard piano playing when on keyboard tab
  useEffect(() => {
    if (tab !== 'keyboard') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.target instanceof HTMLInputElement) return;
      const k = e.key.toUpperCase();
      const found = KEYBOARD_NOTES.find((n) => n.keyBind === k);
      if (found) {
        const shifted = found.hz * Math.pow(2, transpose / 12);
        playSynthVoice(shifted, voice, sustain ? 1.15 : 0.45);
        setActiveKeyNote(found.note);
        setTimeout(() => setActiveKeyNote((cur) => (cur === found.note ? '' : cur)), 240);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, voice, transpose, sustain]);

  useEffect(() => {
    if (!metroOn) return;
    const id = window.setInterval(() => {
      setBeat((b) => {
        const next = (b + 1) % beatsPerBar;
        playSynthVoice(next === 0 ? 880 : 520, 'bell', 0.07);
        return next;
      });
    }, Math.round(60000 / bpm));
    return () => clearInterval(id);
  }, [metroOn, bpm, beatsPerBar]);

  const stopHymnPlayback = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setPlayingNoteIdx(-1);
  };

  const playSelectedHymn = () => {
    stopHymnPlayback();
    const stepSec = 60 / hymnTempo;
    const semiMult = Math.pow(2, transpose / 12);
    selectedHymn.notes.forEach((hz, idx) => {
      playSynthVoice(hz * semiMult, voice, stepSec * 0.92, idx * stepSec);
      const tid = window.setTimeout(() => setPlayingNoteIdx(idx), Math.round(idx * stepSec * 1000));
      timersRef.current.push(tid);
    });
    const endId = window.setTimeout(() => setPlayingNoteIdx(-1), Math.round(selectedHymn.notes.length * stepSec * 1000));
    timersRef.current.push(endId);
  };

  const handleTapTempo = () => {
    const now = performance.now();
    if (lastTapRef.current > 0 && now - lastTapRef.current < 2500) {
      const tappedBpm = Math.min(220, Math.max(40, Math.round(60000 / (now - lastTapRef.current))));
      setBpm(tappedBpm);
    }
    lastTapRef.current = now;
    playSynthVoice(660, 'bell', 0.06);
  };

  const trCad = {
    en: { t1: '01 · HYMNAL & STAFF', t2: '02 · PIANO / ORGAN', t3: '03 · METRONOME & TUNER', t4: '04 · EAR TRAINING', sub: 'Cadence · Offline Music & Worship Studio' },
    ja: { t1: '01 · 賛美歌・五線譜', t2: '02 · オルガン鍵盤', t3: '03 · メトロノーム・音叉', t4: '04 · 音感アカデミー', sub: 'Cadence · オフライン音楽スタジオ' },
    es: { t1: '01 · HIMNARIO Y PAUTA', t2: '02 · TECLADO / ÓRGANO', t3: '03 · METRÓNOMO Y AFINADOR', t4: '04 · OÍDO MUSICAL', sub: 'Cadence · Estudio Musical Offline' },
    fr: { t1: '01 · HYMNAIRE & PORTÉE', t2: '02 · CLAVIER / ORGUE', t3: '03 · MÉTRONOME & ACCORD', t4: '04 · OREILLE MUSICALE', sub: 'Cadence · Studio Musical Hors-Ligne' },
    pt: { t1: '01 · HINÁRIO E PAUTA', t2: '02 · TECLADO / ÓRGÃO', t3: '03 · METRÔNOMO E AFINADOR', t4: '04 · PERCEPÇÃO MUSICAL', sub: 'Cadence · Estúdio Musical Offline' },
  }[lang] || { t1: '01 · HYMNAL & STAFF', t2: '02 · PIANO / ORGAN', t3: '03 · METRONOME & TUNER', t4: '04 · EAR TRAINING', sub: 'Cadence · Offline Music & Worship Studio' };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';
  const activeEar = EAR_DRILLS[earIdx % EAR_DRILLS.length];

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'hymnal', label: trCad.t1 },
          { id: 'keyboard', label: trCad.t2 },
          { id: 'tuner', label: trCad.t3 },
          { id: 'ear', label: trCad.t4 },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream}
        right={
          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            <select value={voice} onChange={(e) => setVoice(e.target.value as VoiceKind)} className="px-2 py-1 border border-current/25 bg-transparent uppercase">
              <option value="organ">PIPE ORGAN</option>
              <option value="piano">ACOUSTIC PIANO</option>
              <option value="strings">WARM STRINGS</option>
              <option value="bell">CHOIR BELL</option>
            </select>
            <button onClick={() => setTranspose((t) => Math.max(-6, t - 1))} className={`px-1.5 py-1 border ${btnCls}`}>-</button>
            <span className="px-1.5">KEY {transpose >= 0 ? `+${transpose}` : transpose}</span>
            <button onClick={() => setTranspose((t) => Math.min(6, t + 1))} className={`px-1.5 py-1 border ${btnCls}`}>+</button>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-4">
        {tab === 'hymnal' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Hymn Selector List */}
            <div className={`lg:col-span-4 p-3 space-y-1.5 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-mono text-[10px] font-bold uppercase opacity-70 px-1">Public-Domain Hymnal ({HYMNS.length})</div>
              {HYMNS.map((h) => (
                <button
                  key={h.id}
                  onClick={() => { stopHymnPlayback(); playClick(); setSelectedHymn(h); }}
                  className={`w-full p-2.5 border text-left transition-colors ${
                    selectedHymn.id === h.id
                      ? isCream ? 'bg-[#2B241C] text-[#EFE1C6] border-[#2B241C]' : 'bg-[#F0CC66]/20 border-[#F0CC66] text-[#F0CC66]'
                      : btnCls
                  }`}
                >
                  <div className="text-xs font-bold">{h.title}</div>
                  <div className="font-mono text-[9.5px] opacity-70">{h.key} · {h.author}</div>
                </button>
              ))}
            </div>

            {/* Active Hymn Staff Visualizer, Chords & Lyrics */}
            <div className={`lg:col-span-8 p-5 space-y-4 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] uppercase opacity-65">{selectedHymn.author} · {selectedHymn.key}</div>
                  <h3 className="text-xl font-extrabold">{selectedHymn.title}</h3>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <label className="flex items-center gap-1.5 text-[10px]">
                    <span>{hymnTempo} BPM</span>
                    <input type="range" min={72} max={160} value={hymnTempo} onChange={(e) => setHymnTempo(Number(e.target.value))} className="w-20" />
                  </label>
                  {playingNoteIdx >= 0 ? (
                    <button onClick={stopHymnPlayback} className="px-3 py-1.5 border border-rose-400 text-rose-400 font-bold text-[10px]">■ STOP</button>
                  ) : (
                    <button onClick={playSelectedHymn} className="px-3.5 py-1.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-bold text-[10px]">
                      ▶ PLAY MELODY
                    </button>
                  )}
                </div>
              </div>

              {/* Animated 5-Line Musical Staff Roll */}
              <svg viewBox="0 0 520 105" className="w-full h-28 border border-current/15 bg-black/20">
                {[22, 36, 50, 64, 78].map((y) => (
                  <line key={y} x1="16" y1={y} x2="504" y2={y} stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
                ))}
                <text x="20" y="64" fill="currentColor" opacity="0.55" fontSize="34" fontFamily="serif">𝄞</text>
                {selectedHymn.notes.map((hz, idx) => {
                  const x = 62 + (idx / Math.max(1, selectedHymn.notes.length - 1)) * 425;
                  const midiOffset = Math.round(12 * Math.log2(hz / 261.63));
                  const y = Math.max(14, Math.min(88, 78 - midiOffset * 3.6));
                  const active = playingNoteIdx === idx;
                  return (
                    <g key={idx} onClick={() => playSynthVoice(hz * Math.pow(2, transpose / 12), voice, 0.45)} className="cursor-pointer">
                      <line x1={x + 5} y1={y} x2={x + 5} y2={y - 22} stroke={active ? '#F0CC66' : 'currentColor'} strokeWidth="1.5" opacity={active ? 1 : 0.7} />
                      <ellipse cx={x} cy={y} rx="6" ry="4.4" fill={active ? '#F0CC66' : '#4ECDC4'} transform={`rotate(-18 ${x} ${y})`} />
                    </g>
                  );
                })}
              </svg>

              {/* Accompaniment Chord Pads */}
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                <span className="opacity-65 mr-1">CHORD PADS:</span>
                {selectedHymn.chords.map((ch, idx) => {
                  const baseName = ch.replace('7', '');
                  const freqs = CHORD_PADS[baseName] || CHORD_PADS.C;
                  return (
                    <button
                      key={`${ch}-${idx}`}
                      onClick={() => {
                        const mult = Math.pow(2, transpose / 12);
                        freqs.forEach((f) => playSynthVoice(f * mult, voice, 0.85));
                      }}
                      className={`px-2.5 py-1 border font-bold ${btnCls}`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 pt-2 border-t border-current/15 text-sm leading-relaxed">
                {selectedHymn.lyrics.map((line, i) => (
                  <p key={i} className="italic opacity-90">{line}</p>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'keyboard' && (
          <div className={`p-5 space-y-4 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="font-bold uppercase text-[#F0CC66]">Polyphonic Synthesizer Keyboard (Click or Press Keys A–L / W–U)</span>
              <label className="flex items-center gap-1.5 text-[11px]">
                <input type="checkbox" checked={sustain} onChange={(e) => setSustain(e.target.checked)} /> Sustain Pedal
              </label>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-15 gap-1.5 pt-2">
              {KEYBOARD_NOTES.map((k) => {
                const active = activeKeyNote === k.note;
                return (
                  <button
                    key={k.note}
                    onPointerDown={() => {
                      playSynthVoice(k.hz * Math.pow(2, transpose / 12), voice, sustain ? 1.15 : 0.45);
                      setActiveKeyNote(k.note);
                    }}
                    onPointerUp={() => setActiveKeyNote('')}
                    className={`h-36 border flex flex-col items-center justify-between p-2 font-mono transition-transform active:scale-95 ${
                      active
                        ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-extrabold'
                        : k.black
                          ? 'bg-[#121018] text-[#F2ECE1] border-white/25'
                          : 'bg-[#FAF3E3] text-[#1C1712] border-[#2B241C]/35'
                    }`}
                  >
                    <span className="text-[9px] opacity-65">[{k.keyBind}]</span>
                    <span className="text-xs font-bold">{k.note}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-current/15 font-mono text-xs">
              <span className="text-[10px] opacity-65">INSTANT TRIADS:</span>
              {Object.entries(CHORD_PADS).map(([name, freqs]) => (
                <button
                  key={name}
                  onClick={() => freqs.forEach((f) => playSynthVoice(f * Math.pow(2, transpose / 12), voice, 0.9))}
                  className={`px-3 py-1 border font-bold ${btnCls}`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'tuner' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-5 space-y-4 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-bold uppercase text-[#F0CC66]">Pendulum Metronome ({bpm} BPM)</span>
                <div className="flex gap-1 text-[10px]">
                  {([2, 3, 4, 6] as const).map((sig) => (
                    <button
                      key={sig}
                      onClick={() => { setBeatsPerBar(sig); setBeat(0); }}
                      className={`px-2 py-0.5 border font-bold ${beatsPerBar === sig ? 'border-[#4ECDC4] text-[#4ECDC4]' : btnCls}`}
                    >
                      {sig === 6 ? '6/8' : `${sig}/4`}
                    </button>
                  ))}
                </div>
              </div>
              {/* Animated Swinging Pendulum SVG */}
              <svg viewBox="0 0 200 100" className="w-full h-28 border border-current/15 bg-black/20">
                <polygon points="80,94 120,94 108,12 92,12" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
                <g
                  transform={`translate(100, 88) rotate(${metroOn ? (beat % 2 === 0 ? -24 : 24) : 0})`}
                  style={{ transition: `transform ${Math.round(52000 / bpm)}ms ease-in-out` }}
                >
                  <line x1="0" y1="0" x2="0" y2="-70" stroke="#F0CC66" strokeWidth="2.5" />
                  <rect x="-6" y="-50" width="12" height="9" fill="#4ECDC4" />
                </g>
                <circle cx="100" cy="88" r="4.5" fill="#F0CC66" />
              </svg>
              <div className="flex justify-center gap-2.5">
                {Array.from({ length: beatsPerBar }, (_, b) => (
                  <div key={b} className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold ${metroOn && beat === b ? (b === 0 ? 'bg-[#F0CC66] text-[#141218] border-[#F0CC66]' : 'bg-[#4ECDC4] text-[#141218] border-[#4ECDC4]') : 'border-current/25 opacity-50'}`}>
                    {b + 1}
                  </div>
                ))}
              </div>
              <input type="range" min={40} max={208} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full" />
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setMetroOn((m) => !m)} className={`py-2 border font-mono text-xs font-bold ${btnCls}`}>
                  {metroOn ? '■ STOP' : '▶ START'}
                </button>
                <button onClick={handleTapTempo} className="py-2 border border-[#F0CC66] text-[#F0CC66] font-mono text-xs font-bold">
                  TAP TEMPO
                </button>
              </div>
            </div>

            <div className={`p-5 space-y-3 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">Chromatic Reference Pitch Fork (A4 = 440 Hz)</div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  ['C4', 261.63], ['D4', 293.66], ['E4', 329.63], ['F4', 349.23],
                  ['G4', 392.0], ['A4', 440.0], ['B4', 493.88], ['C5', 523.25],
                  ['E2 (Gtr)', 82.41], ['A2 (Gtr)', 110.0], ['D3 (Gtr)', 146.83], ['G3 (Vln)', 196.0],
                ].map(([lbl, hz]) => (
                  <button key={String(lbl)} onClick={() => playSynthVoice(Number(hz), voice, 1.1)} className={`py-3 border font-mono text-xs font-bold ${btnCls}`}>
                    <div>{lbl}</div>
                    <div className="text-[9px] opacity-60">{Number(hz).toFixed(1)}Hz</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'ear' && (
          <div className={`max-w-2xl mx-auto p-6 space-y-4 text-center ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-bold uppercase text-[#F0CC66]">Interval &amp; Triad Ear-Training Studio</span>
              <span className="px-2.5 py-0.5 border border-[#4ECDC4] text-[#4ECDC4]">STREAK: {earStreak}</span>
            </div>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => activeEar.ratios.forEach((r, idx) => playSynthVoice(261.63 * r, voice, 0.55, idx * 0.42))}
                className="px-5 py-2.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-xs font-bold uppercase"
              >
                ▶ HEAR ARPEGGIO
              </button>
              <button
                onClick={() => activeEar.ratios.forEach((r) => playSynthVoice(261.63 * r, voice, 0.9, 0))}
                className={`px-5 py-2.5 border font-mono text-xs font-bold uppercase ${btnCls}`}
              >
                ▶ HEAR TOGETHER
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {EAR_DRILLS.map((iv) => (
                <button
                  key={iv.name}
                  onClick={() => {
                    if (iv.name === activeEar.name) {
                      playSuccess();
                      awardHabitsXp(10, 4, `Cadence Ear Training: ${iv.name}`);
                      setEarStreak((s) => s + 1);
                      setEarMsg(`★ Correct! That was a ${iv.name} (+10 XP)`);
                      setEarIdx((i) => i + 1);
                    } else {
                      playClick();
                      setEarStreak(0);
                      setEarMsg(`Not quite — listen carefully to the ${activeEar.kind.toLowerCase()} again!`);
                    }
                  }}
                  className={`py-2.5 border font-mono text-xs font-bold ${btnCls}`}
                >
                  {iv.name}
                </button>
              ))}
            </div>
            <div className="font-mono text-xs opacity-85">{earMsg}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CadenceWorkspace;
