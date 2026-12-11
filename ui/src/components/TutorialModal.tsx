import React, { useState } from 'react';
import { playClick, playOpen, playToggle } from '../utils/sfx';

interface TutorialStep {
  title: string;
  moduleId?: string;
  badge: string;
  summary: string;
  actions: string[];
}

const STEPS: TutorialStep[] = [
  {
    badge: '01 · SUITE SHELL',
    title: 'Launcher, Themes, Rulers & Voice Search (⌘K)',
    summary: 'Everything in Mazzaroth runs 100% offline with zero telemetry and universal themes across all 6 apps.',
    actions: [
      'Switch Cream, Night, Terracotta, or Amethyst in the top-right bar — every app updates automatically.',
      'Switch EN / 日本語 to translate UI, Bible versions, and speech engines.',
      'Press ⌘K (or click Search Suite) and tap MIC to jump to any verse, planet, map pin, or book by voice.',
    ],
  },
  {
    badge: '02 · NEBULA',
    moduleId: 'nebula',
    title: '3D Knowledge Vault, Concept Trails & Drop-to-Wiki',
    summary: 'Explore your entire SQLite FTS5 vault as a 3D spiral galaxy or synaptic neuron network.',
    actions: [
      'Click ▶ FOLLOW TRAIL for a guided Story Mode fly-through, or click MAGNETS (water, prophecy, survival) to pull matching nodes into a ring.',
      'Open Drop-to-Wiki and drop any .md/.txt/.json file to trigger a particle ingestion burst into your database.',
      'Open Librarian AI and use MIC + ▶ LISTEN to ask grounded questions by voice.',
    ],
  },
  {
    badge: '03 · ASTROLABE',
    moduleId: 'astrolabe',
    title: 'Offline Earth Maps & Celestial Sky Dome',
    summary: 'Navigate offline PMTiles vector maps and a live closed-form astrometry sky dome.',
    actions: [
      'In Earth Maps, stamp +CAMP, +WATER, +LOOKOUT, or +STAR pins — coordinates auto-sync to the Celestial Dome horizon.',
      'In Celestial Dome, drag to rotate 360°, toggle DISCOVERY to spot constellations (+15 XP), or pick STAR-HOP for spoken laser pointer guides.',
      'Try 3D DEPTH, ▶ AUDIO TOUR, SUNDIAL, COMPASS game, and ECLIPSE & PHASE LAB (in Orbital View).',
    ],
  },
  {
    badge: '04 · VESPER (BIBLE)',
    moduleId: 'vesper',
    title: 'Bible Audio, Voice Cloning Studio & Sanctuary 3D',
    summary: 'Read 66 languages side-by-side, listen with cloned voices, and walk the Sanctuary in 3D.',
    actions: [
      'Click ▶ BIBLE AUDIO, DUAL-VOICE, or ECHO EN→JA in the reader strip; click +CLONE next to the voice menu to record/upload a custom offline voice.',
      'Open MEMORY ECHO and tap MIC to recite verses aloud — Mazzaroth grades word-by-word accuracy.',
      'Open Sanctuary 3D from the left rail, dictate Study Notes with MIC, mix Campfire/Rain/Wind ambience, or jump via FLYOVER MAP.',
    ],
  },
  {
    badge: '05 · VESPER (EGW & JYM)',
    moduleId: 'vesper',
    title: '122 EGW Books, Knot Animator & First-Aid Voice Coach',
    summary: 'Read the full EGW archive and Pathfinder JYM curriculum with interactive field labs.',
    actions: [
      'In EGW Archive, click paragraphs to highlight and press ▶ EGW AUDIO to listen hands-free.',
      'In JYM Curriculum, open Knot-Tying Animator (Step 1→6 + tension slider) or Honor Sash Showcase.',
      'In Field Decision Trees, tap MIC and say "next" or "water" for the Hands-Free First-Aid Voice Coach.',
    ],
  },
  {
    badge: '06 · SPECTRA',
    moduleId: 'spectra',
    title: 'Bible Data Science & Reactive SQLite/Python Notebook',
    summary: 'Interactive biblical visualizations paired with a zero-boilerplate reactive analytics notebook.',
    actions: [
      'Explore Bible Chord (click ECHO to hear cross-refs), Prophecies (drag the Daniel 2/7 TIME-WHEEL), Kinship SPOTLIGHT, and CHRONICLE TIMELINE.',
      'Switch to Reactive Notebook, load a CSV, and click ELI10 + SPEAK for plain-English audio summaries.',
    ],
  },
  {
    badge: '07 · SOLSTICE',
    moduleId: 'solstice',
    title: 'Voice AI Tutor, Speed-Run Blitz & Mastery Seal Book',
    summary: 'Talk back-and-forth with your offline Academy Tutor and collect cross-app seals.',
    actions: [
      'In Academy, tap MIC to ask questions aloud and toggle VOICE LOOP: ON for spoken replies, or launch SPEED-RUN 60s BLITZ.',
      'In Habits, watch your Streak Lantern flame grow and click SEAL BOOK to inspect badges earned across all 6 apps.',
    ],
  },
  {
    badge: '08 · NOVA',
    moduleId: 'nova',
    title: 'Procedural 3D Creation Studio & Diorama Challenges',
    summary: 'Build 3D models by typing, speaking, or snapping kid-friendly presets.',
    actions: [
      'Click + Tent / Compass / Rocket / Beacon or tap MIC (Voice-to-3D) to generate meshes hands-free.',
      'Toggle SNAP ON, switch MODE: CLAY | BLUEPRINT | TURNTABLE, complete Diorama Challenges, and export .OBJ, .PNG, or ZINE PRINT.',
    ],
  },
];

export const TutorialModal: React.FC<{
  open: boolean;
  isFirstPrompt: boolean;
  isCream: boolean;
  onClose: () => void;
  onJumpModule: (moduleId: string) => void;
}> = ({ open, isFirstPrompt, isCream, onClose, onJumpModule }) => {
  const [started, setStarted] = useState(!isFirstPrompt);
  const [stepIdx, setStepIdx] = useState(0);

  if (!open) return null;

  const step = STEPS[stepIdx];

  return (
    <div className="fixed inset-0 z-[95] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`w-full max-w-xl border p-5 space-y-4 shadow-2xl ${
        isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#F0CC66]/55 text-[#F2ECE1]'
      }`}>
        {!started ? (
          <>
            <div className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
              MAZZAROTH OFFLINE SUITE · FIELD GUIDE
            </div>
            <h2 className="text-xl font-extrabold">Would you like a quick interactive tour?</h2>
            <p className="text-xs opacity-80 leading-relaxed">
              Mazzaroth packs 6 offline apps, voice cloning &amp; dictation, 3D labs, and Bible/astronomy tools. Take a 1-minute walkthrough to see where every feature lives, or skip and open this guide anytime from <strong>? GUIDE</strong> in the top bar.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => { playToggle(); setStarted(true); setStepIdx(0); }}
                className={`px-4 py-2 border font-mono text-xs font-bold uppercase ${
                  isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                }`}
              >
                TAKE INTERACTIVE TOUR →
              </button>
              <button
                onClick={() => { playClick(); onClose(); }}
                className="px-4 py-2 border border-current/30 font-mono text-xs uppercase opacity-80 hover:opacity-100"
              >
                SKIP FOR NOW
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-current/20 pb-2.5">
              <div>
                <span className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                  {step.badge} ({stepIdx + 1}/{STEPS.length})
                </span>
                <h2 className="text-lg font-extrabold mt-0.5">{step.title}</h2>
              </div>
              <button
                onClick={() => { playClick(); onClose(); }}
                className="px-2.5 py-1 border border-current/30 font-mono text-[10px] uppercase"
              >
                CLOSE
              </button>
            </div>

            <p className="text-xs opacity-85 leading-relaxed">{step.summary}</p>
            <ul className="space-y-2 text-xs">
              {step.actions.map((a, i) => (
                <li key={i} className="p-2.5 border border-current/15 flex items-start gap-2">
                  <span className={`font-mono text-[10px] font-bold mt-0.5 ${isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'}`}>0{i + 1}</span>
                  <span className="leading-relaxed">{a}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-current/15">
              <div className="flex gap-1.5">
                <button
                  disabled={stepIdx === 0}
                  onClick={() => { playClick(); setStepIdx((i) => Math.max(0, i - 1)); }}
                  className="px-3 py-1.5 border border-current/30 font-mono text-xs uppercase disabled:opacity-35"
                >
                  ← PREV
                </button>
                {stepIdx < STEPS.length - 1 ? (
                  <button
                    onClick={() => { playClick(); setStepIdx((i) => i + 1); }}
                    className={`px-3 py-1.5 border font-mono text-xs font-bold uppercase ${
                      isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                    }`}
                  >
                    NEXT →
                  </button>
                ) : (
                  <button
                    onClick={() => { playClick(); onClose(); }}
                    className="px-3 py-1.5 border border-[#4ECDC4] bg-[#4ECDC4] text-[#141218] font-mono text-xs font-bold uppercase"
                  >
                    FINISH TOUR ✓
                  </button>
                )}
              </div>
              {step.moduleId && (
                <button
                  onClick={() => {
                    playOpen();
                    onClose();
                    onJumpModule(step.moduleId!);
                  }}
                  className={`px-3 py-1.5 border font-mono text-xs font-bold uppercase ${
                    isCream ? 'border-[#2F6F4E] text-[#2F6F4E]' : 'border-[#4ECDC4] text-[#4ECDC4]'
                  }`}
                >
                  TRY {step.moduleId.toUpperCase()} ↗
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
