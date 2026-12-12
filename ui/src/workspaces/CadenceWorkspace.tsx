import React, { useEffect, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { awardHabitsXp } from '../utils/habitsReward';
import { playClick, playSuccess } from '../utils/sfx';

const HYMNS = [
  { id: 'amazing', title: 'Amazing Grace', key: 'G Major', notes: [392, 523.25, 659.25, 523.25, 659.25, 587.33, 523.25, 440, 392], lyrics: 'Amazing grace! How sweet the sound, that saved a wretch like me; I once was lost, but now am found, was blind, but now I see.' },
  { id: 'holy', title: 'Holy, Holy, Holy', key: 'D Major', notes: [293.66, 293.66, 369.99, 369.99, 440, 440, 493.88, 493.88, 440], lyrics: 'Holy, holy, holy! Lord God Almighty! Early in the morning our song shall rise to Thee.' },
  { id: 'joyful', title: 'Joyful, Joyful, We Adore Thee', key: 'C Major', notes: [329.63, 329.63, 349.23, 392, 392, 349.23, 329.63, 293.66, 261.63], lyrics: 'Joyful, joyful, we adore Thee, God of glory, Lord of love; Hearts unfold like flowers before Thee, opening to the sun above.' },
  { id: 'be_thou', title: 'Be Thou My Vision', key: 'Eb Major', notes: [311.13, 311.13, 349.23, 311.13, 261.63, 233.08, 261.63, 311.13, 392], lyrics: 'Be Thou my Vision, O Lord of my heart; Naught be all else to me, save that Thou art.' },
];

const INTERVALS = [
  { name: 'Perfect 5th', ratio: 1.5 },
  { name: 'Major 3rd', ratio: 1.25 },
  { name: 'Octave', ratio: 2.0 },
  { name: 'Perfect 4th', ratio: 1.333 },
];

function playTone(freq: number, dur = 0.35, delay = 0) {
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
    setTimeout(() => ctx.close().catch(() => {}), Math.ceil((delay + dur + 0.2) * 1000));
  } catch {}
}

export const CadenceWorkspace: React.FC = () => {
  const { theme, lang } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'hymnal' | 'tuner' | 'ear'>('hymnal');
  const [bpm, setBpm] = useState(96);
  const [metroOn, setMetroOn] = useState(false);
  const [beat, setBeat] = useState(0);
  const [earIdx, setEarIdx] = useState(0);
  const [earMsg, setEarMsg] = useState('Press HEAR INTERVAL then identify it!');

  useEffect(() => {
    if (!metroOn) return;
    const id = window.setInterval(() => {
      setBeat((b) => {
        const next = (b + 1) % 4;
        playTone(next === 0 ? 880 : 520, 0.06);
        return next;
      });
    }, Math.round(60000 / bpm));
    return () => clearInterval(id);
  }, [metroOn, bpm]);

  const trCad = {
    en: { t1: '01 · HYMNAL', t2: '02 · METRONOME & TUNER', t3: '03 · EAR TRAINING', sub: 'Offline Music & Worship Studio' },
    ja: { t1: '01 · 賛美歌集', t2: '02 · メトロノーム・音叉', t3: '03 · 音感トレーニング', sub: 'オフライン音楽スタジオ' },
    es: { t1: '01 · HIMNARIO', t2: '02 · METRÓNOMO Y AFINADOR', t3: '03 · ENTRENAMIENTO AUDITIVO', sub: 'Estudio Musical Offline' },
    fr: { t1: '01 · HYMNAIRE', t2: '02 · MÉTRONOME & ACCORD', t3: '03 · OREILLE MUSICALE', sub: 'Studio Musical Hors-Ligne' },
    pt: { t1: '01 · HINÁRIO', t2: '02 · METRÔNOMO E AFINADOR', t3: '03 · PERCEPÇÃO MUSICAL', sub: 'Estúdio Musical Offline' },
  }[lang] || { t1: '01 · HYMNAL', t2: '02 · METRONOME & TUNER', t3: '03 · EAR TRAINING', sub: 'Offline Music & Worship Studio' };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';
  const activeEar = INTERVALS[earIdx % INTERVALS.length];

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'hymnal', label: trCad.t1 },
          { id: 'tuner', label: trCad.t2 },
          { id: 'ear', label: trCad.t3 },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream}
        right={<span className="font-mono text-[10px] opacity-65 uppercase">{trCad.sub}</span>}
      />

      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'hymnal' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
            {HYMNS.map((h) => (
              <div key={h.id} className={`p-4 space-y-2.5 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono text-[10px] uppercase opacity-65">PUBLIC DOMAIN · {h.key}</div>
                    <div className="text-base font-bold">{h.title}</div>
                  </div>
                  <button
                    onClick={() => h.notes.forEach((f, idx) => playTone(f, 0.34, idx * 0.36))}
                    className={`px-3 py-1 border font-mono text-[10px] font-bold ${btnCls}`}
                  >
                    ▶ PLAY MELODY
                  </button>
                </div>
                <p className="text-xs leading-relaxed opacity-85 italic">{h.lyrics}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'tuner' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
            <div className={`p-5 space-y-4 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Precision Metronome ({bpm} BPM)</div>
              <div className="flex justify-center gap-3">
                {[0, 1, 2, 3].map((b) => (
                  <div key={b} className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold ${metroOn && beat === b ? 'bg-[#F0CC66] text-[#141218] border-[#F0CC66]' : 'border-current/25 opacity-50'}`}>
                    {b + 1}
                  </div>
                ))}
              </div>
              <input type="range" min={40} max={200} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full" />
              <button onClick={() => setMetroOn((m) => !m)} className={`w-full py-2 border font-mono text-xs font-bold ${btnCls}`}>
                {metroOn ? '■ STOP METRONOME' : '▶ START METRONOME'}
              </button>
            </div>
            <div className={`p-5 space-y-3 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">Reference Pitch Fork (A4 = 440 Hz)</div>
              <div className="grid grid-cols-4 gap-2">
                {[['C4', 261.63], ['D4', 293.66], ['E4', 329.63], ['F4', 349.23], ['G4', 392.0], ['A4', 440.0], ['B4', 493.88], ['C5', 523.25]].map(([lbl, hz]) => (
                  <button key={String(lbl)} onClick={() => playTone(Number(hz), 0.8)} className={`py-3 border font-mono text-xs font-bold ${btnCls}`}>
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'ear' && (
          <div className={`max-w-xl mx-auto p-5 space-y-4 text-center ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Kids &amp; Musicians Ear-Training Drill</div>
            <button
              onClick={() => { playTone(261.63, 0.45, 0); playTone(261.63 * activeEar.ratio, 0.55, 0.5); }}
              className="px-5 py-2.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-xs font-bold uppercase"
            >
              ▶ HEAR INTERVAL
            </button>
            <div className="grid grid-cols-2 gap-2">
              {INTERVALS.map((iv) => (
                <button
                  key={iv.name}
                  onClick={() => {
                    if (iv.name === activeEar.name) {
                      playSuccess();
                      awardHabitsXp(10, 4, 'Cadence Ear Training');
                      setEarMsg(`★ Correct! That was a ${iv.name} (+10 XP)`);
                      setEarIdx((i) => i + 1);
                    } else {
                      playClick();
                      setEarMsg('Not quite — listen again!');
                    }
                  }}
                  className={`py-2 border font-mono text-xs font-bold ${btnCls}`}
                >
                  {iv.name}
                </button>
              ))}
            </div>
            <div className="font-mono text-xs opacity-80">{earMsg}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CadenceWorkspace;
