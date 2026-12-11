import React, { useEffect, useState } from 'react';
import { playClick, playOpen, playToggle } from '../utils/sfx';

interface TourStop {
  id: string;
  selector?: string;
  moduleId?: string | null; // null = launcher, undefined = any
  badge: string;
  title: string;
  text: string;
  actionLabel?: string;
}

const TOUR_STOPS: TourStop[] = [
  {
    id: 'theme',
    selector: '[data-tour="theme"]',
    moduleId: null,
    badge: 'STEP 1 · THEMES',
    title: 'Universal Themes',
    text: 'Pick Cream, Night, Terracotta, or Amethyst here. Every app in Mazzaroth automatically adapts to your theme.',
  },
  {
    id: 'lang',
    selector: '[data-tour="lang"]',
    moduleId: null,
    badge: 'STEP 2 · LANGUAGE',
    title: 'EN / 日本語 Switcher',
    text: 'Switch languages here — UI menus, Bible translations, and speech engines update across the entire suite.',
  },
  {
    id: 'search',
    selector: '[data-tour="search"]',
    moduleId: null,
    badge: 'STEP 3 · ⌘K + VOICE',
    title: 'Search & Voice Jump',
    text: 'Click Search Suite (or press ⌘K) and tap MIC to jump straight to any Bible verse, star, or survival manual by voice.',
  },
  {
    id: 'nebula',
    selector: '[data-tour="app-nebula"]',
    moduleId: null,
    badge: 'STEP 4 · NEBULA',
    title: 'Nebula (3D Knowledge Vault)',
    text: 'Explore your offline vault in 3D Galaxy/Neuron view, talk to Librarian AI, or drop files into Drop-to-Wiki.',
    actionLabel: 'OPEN NEBULA →',
  },
  {
    id: 'nebula-inside',
    moduleId: 'nebula',
    badge: 'INSIDE NEBULA',
    title: 'Tabs, Story Trail & Magnets',
    text: 'Use the top sub-tabs (01 Galaxy, 02 Librarian AI, 03 Research, 04 Drop-to-Wiki). Inside Galaxy, click ▶ FOLLOW TRAIL or topic MAGNETS!',
  },
  {
    id: 'astrolabe',
    selector: '[data-tour="app-astrolabe"]',
    moduleId: null,
    badge: 'STEP 5 · ASTROLABE',
    title: 'Astrolabe (Maps & Sky Dome)',
    text: 'Offline PMTiles Earth Globe + live Celestial Alt/Az Sky Dome synchronized with your GPS coordinates.',
    actionLabel: 'OPEN ASTROLABE →',
  },
  {
    id: 'astrolabe-inside',
    moduleId: 'astrolabe',
    badge: 'INSIDE ASTROLABE',
    title: 'Maps Pins & Sky Dome Tools',
    text: 'In Earth Maps, drop +CAMP/+WATER/+STAR pins. In Celestial Dome, drag 360° to rotate, try DISCOVERY (click constellations), STAR-HOP, SUNDIAL, or COMPASS!',
  },
  {
    id: 'vesper',
    selector: '[data-tour="app-vesper"]',
    moduleId: null,
    badge: 'STEP 6 · VESPER',
    title: 'Vesper (Bible, EGW & JYM)',
    text: '66-Book Bible with covers & audio, 122 EGW books, and JYM Pathfinder curriculum + Knot Animator.',
    actionLabel: 'OPEN VESPER →',
  },
  {
    id: 'vesper-inside',
    moduleId: 'vesper',
    badge: 'INSIDE VESPER',
    title: 'Audio, Voice Cloning (+CLONE) & Sanctuary 3D',
    text: 'Click ▶ BIBLE AUDIO or +CLONE to record/clone your own voice. Try MEMORY ECHO (oral recitation), Sanctuary 3D, and JYM Knot Animator / First-Aid Voice Coach!',
  },
  {
    id: 'spectra',
    selector: '[data-tour="app-spectra"]',
    moduleId: null,
    badge: 'STEP 7 · SPECTRA',
    title: 'Spectra (Data Science & Diagrams)',
    text: 'Bible Chord, Prophecy Time-Wheel, Kinship Spotlight, Chronicle Timeline & Reactive Python/SQL Notebook (with ELI10 narrator).',
    actionLabel: 'OPEN SPECTRA →',
  },
  {
    id: 'solstice',
    selector: '[data-tour="app-solstice"]',
    moduleId: null,
    badge: 'STEP 8 · SOLSTICE',
    title: 'Solstice (Academy & Habits)',
    text: 'Talk back-and-forth with your AI Tutor (MIC + VOICE LOOP), run 60s Speed-Run Blitz, and view earned badges in SEAL BOOK.',
    actionLabel: 'OPEN SOLSTICE →',
  },
  {
    id: 'nova',
    selector: '[data-tour="app-nova"]',
    moduleId: null,
    badge: 'STEP 9 · NOVA',
    title: 'Nova (3D Creation Studio)',
    text: 'Build 3D dioramas with + Tent/Rocket presets or MIC (Voice-to-3D), SNAP grid, Blueprint/Turntable modes, and .OBJ/.PNG export.',
    actionLabel: 'OPEN NOVA →',
  },
  {
    id: 'lyra',
    selector: '[data-tour="app-lyra"]',
    moduleId: null,
    badge: 'STEP 10 · LYRA',
    title: 'Lyra (Offline Voice Studio)',
    text: 'Clone voices offline from 5–15s .WAV samples, switch the global Pocket-TTS narrator, and dictate memos with Handy/Whisper STT.',
    actionLabel: 'OPEN LYRA →',
  },
];

export const TutorialModal: React.FC<{
  open: boolean;
  isFirstPrompt: boolean;
  isCream: boolean;
  activeModuleId: string | null;
  onClose: () => void;
  onJumpModule: (moduleId: string | null) => void;
}> = ({ open, isFirstPrompt, isCream, activeModuleId, onClose, onJumpModule }) => {
  const [started, setStarted] = useState(!isFirstPrompt);
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  useEffect(() => {
    if (!isFirstPrompt) setStarted(true);
  }, [isFirstPrompt, open]);

  const step = TOUR_STOPS[stepIdx] || TOUR_STOPS[0];

  // Auto-advance or sync when user opens a module during the tour
  useEffect(() => {
    if (!open || !started) return;
    if (activeModuleId && step.moduleId !== activeModuleId) {
      const match = TOUR_STOPS.findIndex((s) => s.moduleId === activeModuleId);
      if (match >= 0) setStepIdx(match);
    }
  }, [activeModuleId, open, started]);

  // Measure target element bounding box for road-sign positioning
  useEffect(() => {
    if (!open || !started) return;
    const measure = () => {
      if (!step.selector) {
        setRect(null);
        return;
      }
      const el = document.querySelector(step.selector) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    measure();
    const t = setTimeout(measure, 120);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [open, started, stepIdx, step.selector, activeModuleId]);

  if (!open) return null;

  if (!started) {
    return (
      <div className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div className={`w-full max-w-md border p-5 space-y-3.5 shadow-2xl ${
          isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#F0CC66]/55 text-[#F2ECE1]'
        }`}>
          <div className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
            MAZZAROTH · INTERACTIVE ROAD-SIGN TOUR
          </div>
          <h2 className="text-lg font-extrabold">Take a guided tour around the UI?</h2>
          <p className="text-xs opacity-80 leading-relaxed">
            Small road-sign popups will appear right beside each button and follow you inside each app. You can restart anytime via <strong>? GUIDE</strong> in the top bar.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => { playToggle(); setStarted(true); setStepIdx(0); onJumpModule(null); }}
              className={`px-4 py-2 border font-mono text-xs font-bold uppercase ${
                isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
              }`}
            >
              START GUIDED TOUR →
            </button>
            <button
              onClick={() => { playClick(); onClose(); }}
              className="px-4 py-2 border border-current/30 font-mono text-xs uppercase opacity-80 hover:opacity-100"
            >
              SKIP FOR NOW
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Compute road-sign box position next to highlighted element (or top-center inside apps)
  const popStyle: React.CSSProperties = rect
    ? {
        position: 'fixed',
        top: Math.min(window.innerHeight - 220, rect.top + rect.height + 12),
        left: Math.max(16, Math.min(window.innerWidth - 340, rect.left)),
        zIndex: 96,
      }
    : {
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 96,
      };

  const targetAppId = step.id.replace('-inside', '');
  const hasAppLaunch = ['nebula', 'astrolabe', 'vesper', 'spectra', 'solstice', 'nova'].includes(targetAppId) && !activeModuleId;

  return (
    <>
      {rect && (
        <div
          className="fixed pointer-events-none z-[94] border-2 border-[#4ECDC4] shadow-[0_0_0_4px_rgba(78,205,196,0.22)] transition-all duration-200"
          style={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8 }}
        />
      )}

      <div
        style={popStyle}
        className={`w-[320px] border p-3.5 space-y-2.5 shadow-2xl ${
          isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#4ECDC4] text-[#F2ECE1]'
        }`}
      >
        <div className="flex items-center justify-between font-mono text-[10px] font-bold">
          <span className={isCream ? 'text-[#9E5B14]' : 'text-[#4ECDC4]'}>{step.badge}</span>
          <button onClick={() => { playClick(); onClose(); }} className="opacity-65 hover:opacity-100 uppercase">EXIT ✕</button>
        </div>
        <div className="text-sm font-extrabold">{step.title}</div>
        <p className="text-xs opacity-85 leading-relaxed">{step.text}</p>
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-current/15">
          <div className="flex gap-1">
            <button
              disabled={stepIdx === 0}
              onClick={() => {
                playClick();
                const prev = TOUR_STOPS[Math.max(0, stepIdx - 1)];
                if (prev.moduleId === null && activeModuleId) onJumpModule(null);
                setStepIdx((i) => Math.max(0, i - 1));
              }}
              className="px-2 py-1 border border-current/30 font-mono text-[10px] uppercase disabled:opacity-35"
            >
              ←
            </button>
            {stepIdx < TOUR_STOPS.length - 1 ? (
              <button
                onClick={() => {
                  playClick();
                  const next = TOUR_STOPS[stepIdx + 1];
                  if (next.moduleId === null && activeModuleId) onJumpModule(null);
                  setStepIdx((i) => i + 1);
                }}
                className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase ${
                  isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                }`}
              >
                NEXT →
              </button>
            ) : (
              <button
                onClick={() => { playClick(); onClose(); }}
                className="px-2.5 py-1 border border-[#4ECDC4] bg-[#4ECDC4] text-[#141218] font-mono text-[10px] font-bold uppercase"
              >
                DONE ✓
              </button>
            )}
          </div>
          {hasAppLaunch && (
            <button
              onClick={() => {
                playOpen();
                onJumpModule(targetAppId);
              }}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase ${
                isCream ? 'border-[#2F6F4E] text-[#2F6F4E]' : 'border-[#4ECDC4] text-[#4ECDC4]'
              }`}
            >
              {step.actionLabel || 'OPEN ↗'}
            </button>
          )}
          {activeModuleId && (
            <button
              onClick={() => {
                playClick();
                onJumpModule(null);
                setStepIdx((i) => Math.min(TOUR_STOPS.length - 1, i + 1));
              }}
              className="px-2 py-1 border border-current/30 font-mono text-[10px] uppercase"
            >
              LAUNCHER ↩
            </button>
          )}
        </div>
      </div>
    </>
  );
};
