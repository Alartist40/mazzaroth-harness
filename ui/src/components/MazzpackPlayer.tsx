import React, { useEffect, useMemo, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { awardHabitsXp, recordMasterySeal } from '../utils/habitsReward';
import { playClick, playSuccess } from '../utils/sfx';
import type { UserTier } from '../types';

export type MazzpackTemplate = 'lesson' | 'quiz' | 'flashcards' | 'guide';

export interface MazzpackCartridge {
  id: string;
  title: string;
  track: 'Tiro' | 'Solstice' | 'Logica' | 'Silvae';
  tier: UserTier;
  template: MazzpackTemplate;
  summary: string;
  lessonBody?: string[];
  quiz?: { q: string; options: string[]; answerIdx: number; explain: string }[];
  flashcards?: { front: string; back: string }[];
  steps?: { step: number; title: string; detail: string }[];
}

const BUILTIN_CARTRIDGES: MazzpackCartridge[] = [
  {
    id: 'tiro-knots',
    title: 'Tiro · Essential Camp Knots',
    track: 'Tiro',
    tier: 'kid',
    template: 'guide',
    summary: 'Step-by-step visual guide for Square Knot, Bowline, Clove Hitch, and Taut-Line Hitch.',
    steps: [
      { step: 1, title: 'Square (Reef) Knot', detail: 'Right over left and under, then left over right and under. Used for joining two ropes of equal thickness.' },
      { step: 2, title: 'Bowline (King of Knots)', detail: 'Make a small loop ("rabbit hole"), pass tail up through, around the standing line, and back down the hole. Never jams under load.' },
      { step: 3, title: 'Clove Hitch', detail: 'Wrap twice around a spar or post, crossing over on the second turn and tucking under itself. Fast anchor for camp pioneering.' },
      { step: 4, title: 'Taut-Line Hitch', detail: 'Two wraps inside a loop, one wrap outside. Slides to tension a tent guyline and locks under pull.' },
    ],
  },
  {
    id: 'tiro-navigation',
    title: 'Tiro · Orion & Polaris Wayfinding',
    track: 'Tiro',
    tier: 'kid',
    template: 'quiz',
    summary: 'Night-sky orientation quiz using Ursa Major, Polaris, and Orion.',
    quiz: [
      { q: 'Which two stars in the Big Dipper (Ursa Major) point straight to Polaris?', options: ['Dubhe & Merak', 'Betelgeuse & Rigel', 'Vega & Altair'], answerIdx: 0, explain: 'Dubhe and Merak form the outer edge of the Dipper bowl pointing 5× their spacing to Polaris.' },
      { q: 'Polaris sits almost directly above which Earth pole?', options: ['South Pole', 'North Pole', 'Equator'], answerIdx: 1, explain: 'Polaris stays within 1° of True North, making its altitude equal to your northern latitude.' },
    ],
  },
  {
    id: 'solstice-sanctuary',
    title: 'Solstice · Sanctuary Furniture & Symbols',
    track: 'Solstice',
    tier: 'casual',
    template: 'flashcards',
    summary: 'Flashcard deck covering the Outer Court, Holy Place, and Most Holy Place.',
    flashcards: [
      { front: 'Brazen Altar (Outer Court)', back: 'Symbolizes the Lamb of God and substitutionary atonement (John 1:29).' },
      { front: 'Seven-Branched Lampstand (Holy Place)', back: 'Christ the Light of the World and the Spirit’s illumination (Rev 4:5).' },
      { front: 'Ark of the Covenant (Most Holy)', back: 'Contains the Ten Commandments beneath the Mercy Seat—God’s law and grace united.' },
    ],
  },
  {
    id: 'solstice-daniel',
    title: 'Solstice · Daniel 2 & 7 Empires Reader',
    track: 'Solstice',
    tier: 'casual',
    template: 'lesson',
    summary: 'Concise structured lesson comparing Daniel 2’s metallic image and Daniel 7’s beasts.',
    lessonBody: [
      'Daniel 2 introduces a great image: Head of Gold (Babylon, 605–539 BC), Chest of Silver (Medo-Persia, 539–331 BC), Belly of Bronze (Greece, 331–168 BC), and Legs of Iron (Rome, 168 BC–476 AD).',
      'Daniel 7 parallels the exact same sequence using four beasts rising from the sea, culminating in the Little Horn and the Heavenly Judgment scene (Dan 7:9–14).',
      'In both chapters, human kingdoms are superseded by an eternal stone/kingdom cut out without hands.',
    ],
  },
  {
    id: 'logica-python-basics',
    title: 'Logica · Structured Python Loops & Functions',
    track: 'Logica',
    tier: 'pro',
    template: 'lesson',
    summary: 'Core algorithmic patterns for offline SQLite & scientific scripts in Spectra.',
    lessonBody: [
      'Pure functions take explicit inputs and return deterministic outputs without mutating shared global state.',
      'List comprehensions (`[x * x for x in range(10) if x % 2 == 0]`) replace verbose accumulator loops cleanly.',
      'Pair Python data scripts with Spectra read-only SQLite queries (`SELECT ...`) to inspect mazzaroth.db tables.',
    ],
  },
];

const TIER_RANK: Record<UserTier, number> = { kid: 0, casual: 1, pro: 2 };

export const MazzpackPlayer: React.FC<{
  initialPackId?: string;
}> = ({ initialPackId }) => {
  const { userTier, theme } = useSuite();
  const isCream = theme === 'cream';
  const [customPacks, setCustomPacks] = useState<MazzpackCartridge[]>([]);
  const available = useMemo(
    () => [...BUILTIN_CARTRIDGES, ...customPacks].filter((p) => TIER_RANK[p.tier] <= TIER_RANK[userTier]),
    [customPacks, userTier]
  );
  const [selectedId, setSelectedId] = useState<string>(() => initialPackId || BUILTIN_CARTRIDGES[0].id);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);

  useEffect(() => {
    if (!initialPackId) return;
    const match = available.find((p) => p.id === initialPackId || p.id.includes(initialPackId));
    if (match) {
      setSelectedId(match.id);
      setCardIdx(0);
      setQuizIdx(0);
      setPickedOpt(null);
      setFlipped(false);
    }
  }, [initialPackId, available]);

  const pack = available.find((p) => p.id === selectedId) || available[0];

  const handleImportPack = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      try {
        const parsed = JSON.parse(txt) as MazzpackCartridge;
        if (parsed && parsed.id && parsed.title && parsed.template) {
          setCustomPacks((prev) => [...prev.filter((x) => x.id !== parsed.id), parsed]);
          setSelectedId(parsed.id);
          playSuccess();
        }
      } catch {
        // ignore invalid json
      }
    });
  };

  return (
    <div className={`border p-3.5 space-y-3 ${isCream ? 'border-[#2B241C]/45 bg-[#EFE0BF]/75 text-[#221C16]' : 'border-[#EBE4D6]/20 bg-[#17141E]/85 text-[#F2ECE1]'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-current/15">
        <div>
          <div className="font-mono text-xs font-bold uppercase tracking-wider">
            Unified .mazzpack Cartridge Engine
          </div>
          <div className="font-mono text-[0.6rem] opacity-70">
            Tier Filter: {userTier.toUpperCase()} · Templates: Lesson Reader · Quiz · Flashcards · Visual Guide
          </div>
        </div>
        <label className="cursor-pointer px-2.5 py-1 border border-current/30 font-mono text-[0.6rem] font-bold uppercase hover:bg-current/10">
          + LOAD .MAZZPACK
          <input type="file" accept=".json,.mazzpack,.mzpack" onChange={handleImportPack} className="hidden" />
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {available.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              playClick();
              setSelectedId(p.id);
              setCardIdx(0);
              setQuizIdx(0);
              setPickedOpt(null);
              setFlipped(false);
            }}
            className={`px-2.5 py-1 border font-mono text-[0.62rem] transition-colors ${
              pack?.id === p.id
                ? isCream ? 'bg-[#2B241C] text-[#EFE1C6] border-[#2B241C] font-bold' : 'bg-[#F0CC66] text-[#141218] border-[#F0CC66] font-bold'
                : 'border-current/25 opacity-80 hover:opacity-100'
            }`}
          >
            [{p.track.toUpperCase()}] {p.title.split('·')[1]?.trim() || p.title}
          </button>
        ))}
      </div>

      {pack && (
        <div className="relative border border-current/20 p-3 space-y-2.5">
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold">{pack.title}</span>
            <span className="px-2 py-0.5 border border-current/25 font-mono text-[0.55rem] uppercase">
              {pack.template} · {pack.tier}
            </span>
          </div>
          <p className="font-mono text-[0.68rem] opacity-75">{pack.summary}</p>

          {pack.template === 'lesson' && pack.lessonBody && (
            <div className="space-y-2 pt-1 text-xs leading-relaxed">
              {pack.lessonBody.map((para, i) => (
                <p key={i} className="p-2 border-l-2 border-[#F0CC66]/70 bg-current/5">
                  {para}
                </p>
              ))}
            </div>
          )}

          {pack.template === 'guide' && pack.steps && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {pack.steps.map((s) => (
                <div key={s.step} className="p-2.5 border border-current/20 font-mono text-xs space-y-1">
                  <div className="font-bold text-[#2dd4bf]">STEP {s.step} · {s.title}</div>
                  <p className="text-[0.68rem] opacity-85 leading-relaxed">{s.detail}</p>
                </div>
              ))}
            </div>
          )}

          {pack.template === 'flashcards' && pack.flashcards && (() => {
            const card = pack.flashcards[cardIdx % pack.flashcards.length];
            return (
              <div className="space-y-2 pt-1">
                <button
                  onClick={() => { playClick(); setFlipped((f) => !f); }}
                  className="w-full p-4 border border-current/30 text-left font-mono transition-colors hover:bg-current/5"
                >
                  <div className="text-[0.58rem] opacity-60 uppercase mb-1">
                    CARD {(cardIdx % pack.flashcards.length) + 1}/{pack.flashcards.length} · {flipped ? 'ANSWER (CLICK TO FLIP)' : 'PROMPT (CLICK TO FLIP)'}
                  </div>
                  <div className="text-sm font-bold">{flipped ? card.back : card.front}</div>
                </button>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      playClick();
                      setFlipped(false);
                      setCardIdx((i) => (i + 1) % pack.flashcards!.length);
                    }}
                    className="px-3 py-1 border border-current/30 font-mono text-[0.62rem] font-bold uppercase"
                  >
                    NEXT CARD →
                  </button>
                </div>
              </div>
            );
          })()}

          {pack.template === 'quiz' && pack.quiz && (() => {
            const q = pack.quiz[quizIdx % pack.quiz.length];
            return (
              <div className="space-y-2 pt-1 font-mono text-xs">
                <div className="font-bold">Q{(quizIdx % pack.quiz.length) + 1}: {q.q}</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {q.options.map((opt, idx) => (
                    <button
                      key={opt}
                      onClick={() => {
                        setPickedOpt(idx);
                        if (idx === q.answerIdx) {
                          playSuccess();
                          awardHabitsXp(10, 3, pack.title);
                          recordMasterySeal('solstice', pack.id, pack.title);
                        } else {
                          playClick();
                        }
                      }}
                      className={`p-2 border text-left text-[0.68rem] ${
                        pickedOpt === idx
                          ? idx === q.answerIdx
                            ? 'border-[#34d399] bg-[#34d399]/20 font-bold'
                            : 'border-[#f87171] bg-[#f87171]/20'
                          : 'border-current/25 hover:border-current/60'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {pickedOpt !== null && (
                  <div className="flex items-center justify-between gap-2 p-2 border border-current/20 text-[0.65rem]">
                    <span>{q.explain}</span>
                    <button
                      onClick={() => {
                        setPickedOpt(null);
                        setQuizIdx((i) => (i + 1) % pack.quiz!.length);
                      }}
                      className="px-2 py-0.5 border border-current/30 font-bold shrink-0"
                    >
                      NEXT →
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
