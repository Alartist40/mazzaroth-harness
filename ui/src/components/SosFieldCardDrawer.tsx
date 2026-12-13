import React, { useEffect, useRef, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { playClick, playSuccess } from '../utils/sfx';

export const SosFieldCardDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { userTier, theme } = useSuite();
  const isCream = theme === 'cream';
  const [sosActive, setSosActive] = useState(false);
  const [triageStep, setTriageStep] = useState<'cpr' | 'water' | 'bleed'>('cpr');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open && timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
      setSosActive(false);
    }
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [open]);

  if (!open) return null;

  const playMorseSosBurst = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const pattern = [0.12, 0.12, 0.12, 0.36, 0.36, 0.36, 0.12, 0.12, 0.12]; // ... --- ...
      let t = ctx.currentTime + 0.04;
      pattern.forEach((dur, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 720;
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
        t += dur + (idx === 2 || idx === 5 ? 0.24 : 0.1);
      });
    } catch {
      // Ignore if audio context blocked
    }
  };

  const toggleSosBeacon = () => {
    playClick();
    if (sosActive) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
      setSosActive(false);
      return;
    }
    setSosActive(true);
    playMorseSosBurst();
    timerRef.current = window.setInterval(playMorseSosBurst, 4200);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3">
      <div
        className={`relative w-full max-w-xl border p-4 shadow-2xl ${
          isCream ? 'bg-[#EFE1C6] border-[#991B1B] text-[#221C16]' : 'bg-[#141218] border-[#ef4444]/70 text-[#F2ECE1]'
        }`}
      >
        <ArchitecturalCrosshairs isDark={!isCream} arm={6} />
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-current/20">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-[#dc2626] text-white font-mono text-[0.65rem] font-bold tracking-widest">
              SOS FIELD CARD
            </span>
            <span className="font-mono text-xs font-bold uppercase tracking-wider">
              {userTier === 'kid' ? 'Kids Safety Card' : 'Instant Triage · Water · Distress'}
            </span>
          </div>
          <button
            onClick={() => {
              playClick();
              onClose();
            }}
            className="px-2 py-0.5 border border-current/30 font-mono text-[0.65rem] hover:bg-current/10"
          >
            ✕ CLOSE
          </button>
        </div>

        {userTier === 'kid' ? (
          <div className="mt-3 space-y-2.5 text-xs">
            <div className="p-3 border border-[#dc2626]/40 bg-[#dc2626]/10 font-mono">
              <div className="font-bold text-[#ef4444] uppercase mb-1">1. Stop · Stay Calm · Find a Trusted Adult</div>
              <p className="opacity-90 leading-relaxed">
                Never wander further if lost. Stay in one visible spot, hug a tree or stay by a landmark, and blow a whistle 3 times every minute.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono">
              <div className="p-2.5 border border-current/20">
                <div className="font-bold uppercase text-[0.65rem] mb-1">3-Blast Signal</div>
                <p className="text-[0.7rem] opacity-85">3 short whistle blasts or 3 flashlight flashes = Universal "I need help!" signal.</p>
              </div>
              <div className="p-2.5 border border-current/20">
                <div className="font-bold uppercase text-[0.65rem] mb-1">Clean Water Rule</div>
                <p className="text-[0.7rem] opacity-85">Never drink stream water without an adult boiling or filtering it first.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {([
                ['cpr', '01 · CPR & MARCH TRIAGE'],
                ['water', '02 · WATER PURIFICATION'],
                ['bleed', '03 · TRAUMA & SHOCK'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => {
                    playClick();
                    setTriageStep(id);
                  }}
                  className={`px-2.5 py-1 border font-mono text-[0.62rem] font-bold uppercase ${
                    triageStep === id
                      ? 'bg-[#dc2626] border-[#dc2626] text-white'
                      : 'border-current/25 opacity-75 hover:opacity-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {triageStep === 'cpr' && (
              <div className="p-3 border border-current/20 space-y-1.5 font-mono text-xs">
                <div className="font-bold uppercase text-[#f87171]">Adult / Youth CPR (30:2)</div>
                <p className="text-[0.72rem] leading-relaxed">
                  1. Check scene safety &amp; responsiveness (tap shoulders, shout). Call emergency services immediately.
                </p>
                <p className="text-[0.72rem] leading-relaxed">
                  2. Chest compressions: heel of hand center of chest, <strong>100–120 BPM</strong>, depth 5 cm (2 in). Allow full recoil.
                </p>
                <p className="text-[0.72rem] leading-relaxed">
                  3. Head-tilt chin-lift, 2 rescue breaths (1 sec each) per 30 compressions. Repeat without pause.
                </p>
              </div>
            )}

            {triageStep === 'water' && (
              <div className="p-3 border border-current/20 space-y-1.5 font-mono text-xs">
                <div className="font-bold uppercase text-[#38bdf8]">Field Water Purification Ratios</div>
                <p className="text-[0.72rem]">• <strong>Rolling Boil</strong>: 1 full minute (3 min above 2,000m elevation).</p>
                <p className="text-[0.72rem]">• <strong>Unscented Bleach (5–6% NaOCl)</strong>: 2 drops / Liter (8 drops / Gal) clear water; double if cloudy; wait 30 min.</p>
                <p className="text-[0.72rem]">• <strong>2% Tincture of Iodine</strong>: 5 drops / Liter clear water (10 drops if cold/cloudy); wait 30 min.</p>
              </div>
            )}

            {triageStep === 'bleed' && (
              <div className="p-3 border border-current/20 space-y-1.5 font-mono text-xs">
                <div className="font-bold uppercase text-[#fbbf24]">MARCH Protocol (Massive Hemorrhage First)</div>
                <p className="text-[0.72rem]">• <strong>M</strong>assive Bleeding: Direct firm pressure + wound packing; high-and-tight tourniquet 5–7 cm above arterial limb bleed.</p>
                <p className="text-[0.72rem]">• <strong>A</strong>irway / <strong>R</strong>espiration: Recovery position if breathing; seal open chest wounds.</p>
                <p className="text-[0.72rem]">• <strong>C</strong>irculation / <strong>H</strong>ypothermia: Keep warm, elevate legs if no spinal injury, treat for shock.</p>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-current/20">
              <div className="font-mono text-[0.65rem] opacity-80">
                AUTO MORSE DISTRESS: <span className="font-bold">... --- ... (720 Hz)</span>
              </div>
              <button
                onClick={toggleSosBeacon}
                className={`px-3 py-1.5 border font-mono text-[0.65rem] font-bold uppercase transition-colors ${
                  sosActive
                    ? 'bg-[#dc2626] border-[#dc2626] text-white animate-pulse'
                    : 'border-[#dc2626] text-[#ef4444] hover:bg-[#dc2626]/15'
                }`}
              >
                {sosActive ? '■ STOP SOS KEYER' : '● KEY SOS (... --- ...)'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
