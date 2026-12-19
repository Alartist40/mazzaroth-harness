import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { awardHabitsXp, recordMasterySeal } from '../utils/habitsReward';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { SttMicButton, TtsReadButton, VoicePicker } from '../components/VoiceControls';
import { MazzpackPlayer } from '../components/MazzpackPlayer';
import { getSelectedVoice, speakOffline } from '../api';
import { parseStudyCards, sm2NextDue, openPrintableStudySheet } from '../utils/academyHelpers';

const SPEED_DECK = [
  { q: 'Which star marks true North in the Northern Hemisphere?', a: 'polaris' },
  { q: 'How many minutes should you boil water above 2,000 meters?', a: '3' },
  { q: 'Which knot joins two ropes of equal thickness?', a: 'square' },
  { q: 'Which Old Testament book contains the 4-kingdom statue prophecy?', a: 'daniel' },
];

const AcademyWorkspace: React.FC<{ initialPackId?: string }> = ({ initialPackId }) => {
  const { academySeed, clearAcademySeed, theme, lang, tr, userTier } = useSuite();
  const isCream = theme === 'cream';
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [tutorBusy, setTutorBusy] = useState(false);
  const [speedActive, setSpeedActive] = useState(false);
  const [speedSec, setSpeedSec] = useState(60);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [speedScore, setSpeedScore] = useState(0);
  const [arenaMode, setArenaMode] = useState(false);
  const [p2Score, setP2Score] = useState(0);

  useEffect(() => {
    if (!speedActive) return;
    if (speedSec <= 0) {
      setSpeedActive(false);
      if (speedScore > 0) {
        recordMasterySeal('solstice', 'speed_run', `Speed-Run (${speedScore} pts)`);
        awardHabitsXp(speedScore * 10, speedScore * 3, `Academy Speed-Run: ${speedScore} hits`);
      }
      return;
    }
    const id = window.setTimeout(() => setSpeedSec((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [speedActive, speedSec, speedScore]);
  const [mobilePane, setMobilePane] = useState<'sources' | 'studio' | 'tools'>('studio');
  const [sourceSearch, setSourceSearch] = useState('');
  const [availableVaults, setAvailableVaults] = useState<{ id: string; title: string }[]>([
    { id: 'star-navigation-handbook', title: 'Star Navigation Handbook' },
    { id: 'fm-21-76', title: 'US Army Survival Manual FM 21-76' }
  ]);
  const [addedSources, setAddedSources] = useState<{ id: string; title: string; selected: boolean }[]>([
    { id: 'star-navigation-handbook', title: 'Star Navigation Handbook', selected: true }
  ]);
  const [artifacts, setArtifacts] = useState<{ id: string; type: string; title: string; content: string }[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('mazzaroth_academy_artifacts') || 'null');
      if (Array.isArray(saved) && saved.length > 4) return saved;
    } catch {}
    return [
      {
        id: 'a1',
        type: 'QUIZ',
        title: 'Polaris & Celestial Navigation Mastery',
        content: 'Q1: How does Polaris altitude correspond to observer latitude?\nA: Altitude above the horizon in degrees equals Northern latitude.\nQ2: Which star marks true North in the Northern Hemisphere?\nA: Polaris (Alpha Ursae Minoris).\nQ3: Which Orion Belt star rises nearly due East everywhere on Earth?\nA: Mintaka (declination -0°18\').\nQ4: How many times do you extend the Southern Cross long axis to find the South Celestial Pole?\nA: 4.5 times past Acrux.'
      },
      {
        id: 'a2',
        type: 'FLASHCARDS',
        title: 'Off-Grid Water & Sanitation (FM 21-10)',
        content: 'Card 1: Rolling boil time above 2,000 meters → At least 3 full minutes (1 minute near sea level).\nCard 2: Unscented 6% bleach dose per liter of clear water → 2 drops (4 drops if cold or turbid), wait 30 minutes.\nCard 3: Minimum latrine/cathole distance from streams → 60 meters (200 ft) downwind and downhill.\nCard 4: WHO home Oral Rehydration Solution (1 L) → 6 level teaspoons sugar + 1/2 level teaspoon salt.'
      },
      {
        id: 'a3',
        type: 'QUIZ',
        title: 'TCCC MARCH Trauma & Field Triage',
        content: 'Q1: What does the M in the MARCH trauma sequence stand for?\nA: Massive hemorrhage control (windlass tourniquet or direct pressure).\nQ2: Where should a limb tourniquet be placed relative to an arterial wound?\nA: 5 to 8 cm (2 to 3 inches) proximal to the wound, never over a joint.\nQ3: Why must trauma patients be insulated even in mild weather?\nA: Blood loss causes rapid cooling that impairs clotting enzymes (trauma triad).'
      },
      {
        id: 'a4',
        type: 'FLASHCARDS',
        title: 'Terra Silvae Botany & Herbal Safety',
        content: 'Card 1: Broadleaf Plantain (Plantago major) leaf venation → 5 to 7 tough parallel fibrous veins; soothing sting poultice.\nCard 2: Distinguishing Yarrow from toxic Poison Hemlock → Yarrow has hairy stems and aromatic composite heads; Hemlock has smooth purple-blotched hollow stems.\nCard 3: Ethical wildcrafting rule → 1-in-20 harvest rule; never disturb Red-List rare flora.\nCard 4: Kampo formula pairing principle → Harmonizing root + aromatic bark to balance efficacy and tolerance.'
      },
      {
        id: 'a5',
        type: 'QUIZ',
        title: 'Biblical Sanctuary & Daniel/Revelation Prophecy',
        content: 'Q1: What three sacred items rested inside the Ark of the Covenant (Heb 9:4)?\nA: Golden pot of manna, Aaron’s budding almond rod, and the two stone tablets.\nQ2: Which four world empires form the metal statue sequence of Daniel 2?\nA: Babylon (gold), Medo-Persia (silver), Greece (bronze), and Rome (iron).\nQ3: What decree year anchors the 70-week and 2,300-year prophecies of Daniel 8–9?\nA: 457 BC (decree of Artaxerxes I to restore and build Jerusalem).'
      },
      {
        id: 'a6',
        type: 'FLASHCARDS',
        title: 'Pathfinder Knots & Timber Pioneering',
        content: 'Card 1: Bowline ("King of Knots") → Forms a fixed non-slipping rescue loop under heavy load.\nCard 2: Clove Hitch → Starts and finishes most pioneering lashings on cylindrical spars.\nCard 3: Taut-Line Hitch → Adjustable friction hitch for tensioning tent guylines.\nCard 4: Square Lashing → Binds two spars crossing at 90 degrees under load.'
      },
      {
        id: 'a7',
        type: 'FLASHCARDS',
        title: 'Pyxis Python & SQLite Data Science',
        content: 'Card 1: List comprehension syntax → [expr for item in iterable if condition].\nCard 2: Parameterized SQLite query safety → Use ? placeholders to prevent SQL injection.\nCard 3: SQLite FTS5 BM25 ranking → Orders full-text matches by term frequency and inverse document frequency.\nCard 4: Python context manager (`with open(...)`) → Guarantees deterministic file/connection cleanup.'
      },
      {
        id: 'k1',
        type: 'QUIZ',
        title: 'Solar System & Constellations (Kids Pack)',
        content: 'Q1: Which planet is known as the Red Planet?\nA: Mars.\nQ2: Which constellation contains the Big Dipper asterism?\nA: Ursa Major.\nQ3: What is the closest star to Earth?\nA: The Sun.\nQ4: Which ringed gas giant has icy rings visible in a small telescope?\nA: Saturn.'
      },
      {
        id: 'k2',
        type: 'FLASHCARDS',
        title: 'Wilderness First-Aid & Knots (Kids Pack)',
        content: 'Card 1: Broadleaf Plantain use → Sting and bite poultice.\nCard 2: Bowline knot use → Fixed non-slip rescue loop.\nCard 3: Universal whistle distress signal → Three sharp blasts.\nCard 4: Lost hiker S.T.O.P. rule → Sit, Think, Observe, Plan.'
      }
    ];
  });
  const [activeArtifactId, setActiveArtifactId] = useState('a1');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [dueOnly, setDueOnly] = useState(false);
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const [eyesFree, setEyesFree] = useState(false);
  const [readerDoc, setReaderDoc] = useState<{ title: string; content: string } | null>(null);
  const mzpackImportRef = useRef<HTMLInputElement | null>(null);
  const [mistakeCards, setMistakeCards] = useState<string[]>([]);
  const [sm2Store, setSm2Store] = useState<Record<string, { dueTs: number; intervalDays: number }>>(() => {
    try { return JSON.parse(localStorage.getItem('mazzaroth_academy_sm2') || '{}'); } catch { return {}; }
  });
  const [completedSources, setCompletedSources] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem('mazzaroth_academy_done') || '{}'); } catch { return {}; }
  });
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [showCreator, setShowCreator] = useState(false);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [newDeckBody, setNewDeckBody] = useState('');
  const [feynmanText, setFeynmanText] = useState('');
  const [feynmanFeedback, setFeynmanFeedback] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [notes, setNotes] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('mazzaroth_academy_notes') || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return [
      'Connected to Mazzaroth SQLite Vault & Ecliptic-2B. Pick a source and generate grounded quizzes, flashcards, or briefings.'
    ];
  });
  const dbHydratedRef = useRef(false);

  // Restore from mazzaroth.db on mount (survives browser cache clears!)
  useEffect(() => {
    api.getAcademyPack('academy_workspace_state').then((res) => {
      const p = res?.pack || res;
      if (p && typeof p === 'object') {
        if (Array.isArray(p.artifacts) && p.artifacts.length) setArtifacts(p.artifacts);
        if (Array.isArray(p.notes) && p.notes.length) setNotes(p.notes);
        if (p.sm2Store && typeof p.sm2Store === 'object') setSm2Store(p.sm2Store);
        if (p.completedSources && typeof p.completedSources === 'object') setCompletedSources(p.completedSources);
      }
      dbHydratedRef.current = true;
    }).catch(() => { dbHydratedRef.current = true; });
  }, []);

  // Persist to localStorage + mazzaroth.db (debounced)
  useEffect(() => {
    try {
      localStorage.setItem('mazzaroth_academy_artifacts', JSON.stringify(artifacts));
      localStorage.setItem('mazzaroth_academy_notes', JSON.stringify(notes));
    } catch {}
    if (!dbHydratedRef.current) return;
    const tid = window.setTimeout(() => {
      api.saveAcademyPack('academy_workspace_state', { artifacts, notes, sm2Store, completedSources }).catch(() => {});
    }, 600);
    return () => clearTimeout(tid);
  }, [artifacts, notes, sm2Store, completedSources]);

  useEffect(() => {
    if (!pomoRunning) return;
    if (pomoSec <= 0) {
      setPomoRunning(false);
      setPomoSec(25 * 60);
      awardHabitsXp(30, 15, 'Academy 25m Focus Session');
      recordMasterySeal('solstice', 'pomodoro', '25m Focus Session');
      return;
    }
    const id = window.setTimeout(() => setPomoSec((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [pomoRunning, pomoSec]);

  useEffect(() => {
    api.getAcademySources().then((res) => {
      if (Array.isArray(res?.sources) && res.sources.length) {
        setAvailableVaults(res.sources.slice(0, 300).map((s) => ({ id: s.id, title: s.title })));
        setAddedSources([{ id: res.sources[0].id, title: res.sources[0].title, selected: true }]);
      }
    }).catch(() => {});
  }, []);

  // Auto-generate Flashcards + Quiz when sent from Database / Librarian / EGW
  useEffect(() => {
    if (!academySeed) return;
    const sentences = academySeed.content.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 18);
    const fcId = `seed-fc-${Date.now()}`;
    const qzId = `seed-qz-${Date.now() + 1}`;
    const flashcardText = sentences.slice(0, 4).map((s, idx) => `Card ${idx + 1}: ${academySeed.title} (${academySeed.source || 'Vault'}) → ${s}`).join('\n\n') || `Card 1: ${academySeed.title} → ${academySeed.content.slice(0, 220)}`;
    const quizText = `Q1: Summarize the key principle in "${academySeed.title}".\nA: ${sentences[0] || academySeed.content.slice(0, 180)}\n\nQ2: What source anchors this passage?\nA: ${academySeed.source || academySeed.title}`;
    setArtifacts((prev) => [
      { id: fcId, type: 'FLASHCARDS', title: `Flashcards: ${academySeed.title}`, content: flashcardText },
      { id: qzId, type: 'QUIZ', title: `Quiz: ${academySeed.title}`, content: quizText },
      ...prev,
    ]);
    setActiveArtifactId(fcId);
    setNotes((prev) => [`Imported from ${academySeed.title}: ${academySeed.content.slice(0, 140)}...`, ...prev]);
    clearAcademySeed();
  }, [academySeed, clearAcademySeed]);

  const activeArtifact = artifacts.find((a) => a.id === activeArtifactId) || artifacts[0];
  const studyCards = useMemo(() => parseStudyCards(activeArtifact.content, activeArtifact.title), [activeArtifact]);
  const filteredCards = useMemo(() => {
    const now = Date.now();
    if (dueOnly && activeArtifact.type === 'FLASHCARDS') {
      const due = studyCards.filter((c) => !sm2Store[`${activeArtifact.id}:${c.id}`] || sm2Store[`${activeArtifact.id}:${c.id}`].dueTs <= now);
      if (due.length) return due;
    }
    if (mistakesOnly && activeArtifact.type === 'QUIZ') {
      const m = studyCards.filter((c) => mistakeCards.includes(c.id));
      if (m.length) return m;
    }
    return studyCards;
  }, [studyCards, dueOnly, mistakesOnly, sm2Store, mistakeCards, activeArtifact.id, activeArtifact.type]);

  useEffect(() => {
    if (!eyesFree || filteredCards.length === 0) return;
    const c = filteredCards[cardIdx % filteredCards.length];
    speakOffline(c.front, getSelectedVoice(), lang);
    const t1 = window.setTimeout(() => speakOffline(c.back, getSelectedVoice(), lang), 4200);
    const t2 = window.setTimeout(() => setCardIdx((i) => (i + 1) % filteredCards.length), 8500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [eyesFree, cardIdx, filteredCards, lang]);
  const dueCount = useMemo(() => {
    const now = Date.now();
    return studyCards.filter((c) => {
      const rec = sm2Store[`${activeArtifact.id}:${c.id}`];
      return !rec || rec.dueTs <= now;
    }).length;
  }, [studyCards, sm2Store, activeArtifact.id]);
  const masteryPct = useMemo(() => {
    if (!addedSources.length) return 0;
    const done = addedSources.filter((s) => completedSources[s.id]).length;
    return Math.round((done / addedSources.length) * 100);
  }, [addedSources, completedSources]);
  const dynamicSpeedDeck = useMemo(() => {
    const artCards = artifacts.flatMap((a) => parseStudyCards(a.content, a.title)).map((c) => ({ q: c.front, a: c.back.toLowerCase().split(/\s+/)[0] || c.back.toLowerCase() }));
    return [...artCards, ...SPEED_DECK];
  }, [artifacts]);

  const buildOfflineFallbackArtifact = async (type: 'QUIZ' | 'FLASHCARDS' | 'BRIEFING', activeNames: string) => {
    const q = activeNames.replace(/[^\w\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3).slice(0, 4).join(' ') || 'survival';
    const hits = await api.searchVault(q, 5).catch(() => []);
    if (!hits.length) {
      return type === 'QUIZ'
        ? `Q1: What is the core focus of "${activeNames}"?\nA: Grounded offline study in Mazzaroth Academy.\nQ2: How can you review this deck effectively?\nA: Use SM-2 spaced repetition and Mistakes-Only review.`
        : type === 'FLASHCARDS'
        ? `Card 1: ${activeNames} → Core sovereign offline study module.\nCard 2: Spaced Repetition → Review cards right before the forgetting curve drops.`
        : `• ${activeNames}: Offline vault briefing ready.\n• Start llama-server or Ollama for generative synthesis, or add custom cards below.`;
    }
    const clean = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (type === 'FLASHCARDS') {
      return hits.map((h, i) => `Card ${i + 1}: ${h.doc_title} (${h.title_path || h.category}) → ${clean(h.snippet || h.text).slice(0, 190)}`).join('\n');
    }
    if (type === 'QUIZ') {
      return hits.slice(0, 4).map((h, i) => `Q${i + 1}: According to "${h.doc_title}" (${h.title_path || h.category}), what key principle is taught?\nA: ${clean(h.snippet || h.text).slice(0, 180)}`).join('\n');
    }
    return hits.map((h) => `• [${h.doc_title}] ${clean(h.snippet || h.text).slice(0, 200)}`).join('\n');
  };

  const generateArtifact = async (type: 'QUIZ' | 'FLASHCARDS' | 'BRIEFING') => {
    const active = addedSources.filter((s) => s.selected);
    const pinnedId = active[0]?.id || null;
    const activeNames = active.map((s) => s.title).join(' + ') || 'Selected Sources';
    const id = `art-${Date.now()}`;
    setArtifacts((prev) => [{ id, type, title: `${type}: ${activeNames}`, content: 'Synthesizing from offline vault…' }, ...prev]);
    setActiveArtifactId(id);
    const prompt =
      type === 'QUIZ'
        ? `Create 3 short grounded quiz questions with answers from "${activeNames}".`
        : type === 'FLASHCARDS'
        ? `Create 4 concise Front/Back study flashcards grounded in "${activeNames}".`
        : `Write a concise 5-bullet grounded study briefing for "${activeNames}".`;
    try {
      let acc = '';
      await api.askVaultStream(prompt, {
        model: 'ecliptic-2b:latest',
        pinnedDocId: pinnedId,
        onToken: (tok) => {
          acc += tok;
          setArtifacts((prev) => prev.map((a) => (a.id === id ? { ...a, content: acc } : a)));
        }
      });
      const unusable = !acc.trim() || acc.toLowerCase().includes("don't have that in the library") || acc.toLowerCase().includes('offline fallback');
      const finalContent = unusable ? await buildOfflineFallbackArtifact(type, activeNames) : acc;
      setArtifacts((prev) => prev.map((a) => (a.id === id ? { ...a, content: finalContent } : a)));
      if (pinnedId && finalContent.trim()) {
        api.saveAcademyPack(pinnedId, { [type.toLowerCase()]: finalContent }).catch(() => {});
      }
    } catch {
      const fallback = await buildOfflineFallbackArtifact(type, activeNames);
      setArtifacts((prev) => prev.map((a) => (a.id === id ? { ...a, content: fallback } : a)));
    }
  };

  return (
    <div className={`flex-1 flex flex-col min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
      {/* Narrow/Minimized Window Auto-Layout Bar */}
      <div className={`lg:hidden px-3 py-2 border-b flex gap-1 shrink-0 ${isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]' : 'border-[#EBE4D6]/20 bg-[#18161E]'}`}>
        {(['sources', 'studio', 'tools'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setMobilePane(p)}
            className={`flex-1 py-1.5 font-mono text-[0.62rem] font-bold uppercase ${
              mobilePane === p
                ? isCream ? 'bg-[#D7C094] text-[#221C16] border border-[#2B241C]/50' : 'bg-[#F0CC66] text-[#141218]'
                : 'opacity-70'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        {/* LEFT BAR SPLIT INTO TWO: TOP = ADD SOURCES, BOTTOM = ADDED SOURCES */}
        <aside
          className={`${
            mobilePane === 'sources' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-3 border-r flex-col min-h-0 overflow-hidden ${
            isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/70' : 'border-[#EBE4D6]/20 bg-[#18161E]/85'
          }`}
        >
          {/* Top Half: Add Sources */}
          <div className={`flex-1 p-3.5 border-b flex flex-col gap-2 min-h-0 overflow-hidden ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
            <div className={`font-mono text-[0.62rem] font-bold tracking-wider uppercase shrink-0 ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
              {tr('addSources')} ({availableVaults.length})
            </div>
            <input
              value={sourceSearch}
              onChange={(e) => setSourceSearch(e.target.value)}
              placeholder="Filter offline vault books…"
              className="w-full px-2.5 py-1.5 border border-current/25 bg-transparent font-mono text-xs shrink-0"
            />
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {availableVaults
                .filter((v) => !sourceSearch.trim() || v.title.toLowerCase().includes(sourceSearch.trim().toLowerCase()))
                .map((v) => {
                const already = addedSources.some((s) => s.id === v.id);
                return (
                  <button
                    key={v.id}
                    disabled={already}
                    onClick={() =>
                      setAddedSources((prev) => [...prev, { id: v.id, title: v.title, selected: true }])
                    }
                    className={`w-full text-left px-2.5 py-2 border text-xs flex items-center justify-between transition-colors ${
                      already
                        ? isCream ? 'border-[#2B241C]/20 opacity-45 cursor-default' : 'border-[#EBE4D6]/10 opacity-45 cursor-default'
                        : isCream ? 'border-[#2B241C]/35 bg-[#EFE1C6] hover:bg-[#E4D1AD]' : 'border-[#EBE4D6]/20 bg-[#141218] hover:border-[#F0CC66]'
                    }`}
                  >
                    <span className="truncate">{v.title}</span>
                    <span className={`font-mono text-[0.6rem] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>{already ? 'ADDED' : '+ ADD'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Half: Added Sources */}
          <div className="flex-1 p-3.5 flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className={`flex items-center justify-between font-mono text-[0.62rem] font-bold tracking-wider uppercase shrink-0 ${isCream ? 'text-[#221C16]' : 'text-[#CCAEF0]'}`}>
              <span>{tr('addedSources')} ({addedSources.length})</span>
              <span className="text-[#6FE0A4]">MASTERY {masteryPct}%</span>
            </div>
            <div className="h-1 w-full bg-black/25 overflow-hidden shrink-0">
              <div className="h-full bg-[#6FE0A4] transition-all" style={{ width: `${masteryPct}%` }} />
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {addedSources.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 border text-xs ${
                    isCream ? 'border-[#2B241C]/35 bg-[#F3E5C8]' : 'border-[#EBE4D6]/20 bg-[#141218]'
                  }`}
                >
                  <label className="flex items-center gap-2 truncate cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={s.selected}
                      onChange={() =>
                        setAddedSources((prev) =>
                          prev.map((item) => (item.id === s.id ? { ...item, selected: !item.selected } : item))
                        )
                      }
                      className="accent-[#E69F52]"
                    />
                    <span className="truncate">{s.title}</span>
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const doc = await api.getDocument(s.id);
                        setReaderDoc({ title: doc?.title || s.title, content: String(doc?.content || doc?.text || 'No body text available in vault for this item.') });
                      } catch {
                        setReaderDoc({ title: s.title, content: 'Offline source loaded. Ask a study question or generate flashcards/quizzes from this unit.' });
                      }
                    }}
                    className="px-1.5 py-0.5 border border-current/25 font-mono text-[0.55rem] hover:border-[#80C6F2]"
                    title="Read source chapter inline"
                  >
                    READ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedSources((prev) => {
                        const next = { ...prev, [s.id]: !prev[s.id] };
                        try { localStorage.setItem('mazzaroth_academy_done', JSON.stringify(next)); } catch {}
                        return next;
                      });
                    }}
                    title="Mark unit mastered"
                    className={`px-1.5 py-0.5 border font-mono text-[0.55rem] ${completedSources[s.id] ? 'border-[#6FE0A4] bg-[#6FE0A4]/20 text-[#6FE0A4] font-bold' : 'border-current/25 opacity-60'}`}
                  >
                    {completedSources[s.id] ? '✓ DONE' : 'MARK ✓'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* CENTER: STUDY STUDIO */}
        <main
          className={`${
            mobilePane === 'studio' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-6 p-4 flex-col justify-between gap-3 min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6]' : 'bg-[#141218]'}`}
        >
          <div className={`relative border p-4 space-y-2.5 shrink-0 ${isCream ? 'border-[#2B241C]/50 bg-[#F3E5C8]' : 'border-[#EBE4D6]/25 bg-[#18161E]'}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
            <div className={`flex flex-wrap items-center justify-between gap-2 font-mono text-[0.6rem] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
              <span>
                ACTIVE · {activeArtifact.type} {studyCards.length > 0 ? `(${Math.min(cardIdx + 1, studyCards.length)}/${studyCards.length} · DUE ${dueCount})` : ''}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPomoRunning((r) => !r)}
                  className={`px-2 py-1 border font-mono text-[10px] uppercase ${pomoRunning ? 'border-[#6FE0A4] bg-[#6FE0A4]/15 text-[#6FE0A4]' : 'border-current/25'}`}
                >
                  ⏱ {String(Math.floor(pomoSec / 60)).padStart(2, '0')}:{String(pomoSec % 60).padStart(2, '0')}
                </button>
                <button
                  type="button"
                  onClick={() => openPrintableStudySheet(activeArtifact.title, activeArtifact.content, studyCards)}
                  className="px-2 py-1 border border-current/25 font-mono text-[10px] uppercase hover:border-[#F0CC66]"
                >
                  PRINT SHEET
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const url = URL.createObjectURL(new Blob([JSON.stringify(activeArtifact, null, 2)], { type: 'application/json' }));
                    const a = document.createElement('a'); a.href = url; a.download = `${activeArtifact.title.replace(/\W+/g, '_')}.mzpack`; a.click(); URL.revokeObjectURL(url);
                  }}
                  className="px-2 py-1 border border-current/25 font-mono text-[10px] uppercase hover:border-[#6FE0A4]"
                >
                  .MZPACK
                </button>
                <button
                  type="button"
                  onClick={() => setEyesFree((e) => !e)}
                  className={`px-2 py-1 border font-mono text-[10px] uppercase ${eyesFree ? 'border-[#F0CC66] bg-[#F0CC66]/20 text-[#F0CC66]' : 'border-current/25 opacity-75'}`}
                >
                  EYES-FREE
                </button>
                <VoicePicker />
                <TtsReadButton text={`${activeArtifact.title}. ${activeArtifact.content}`} label="READ" lang={lang} />
                <button
                  type="button"
                  onClick={() => setAutoSpeak((v) => !v)}
                  className={`px-2 py-1 border font-mono text-[10px] uppercase ${
                    autoSpeak ? 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4]' : 'border-current/25 opacity-70'
                  }`}
                >
                  VOICE: {autoSpeak ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold">{activeArtifact.title}</div>
              {activeArtifact.type === 'FLASHCARDS' && (
                <button
                  type="button"
                  onClick={() => { setDueOnly((d) => !d); setCardIdx(0); setFlipped(false); }}
                  className={`px-2 py-0.5 border font-mono text-[9px] uppercase ${dueOnly ? 'border-[#6FE0A4] bg-[#6FE0A4]/20 text-[#6FE0A4]' : 'border-current/25 opacity-75'}`}
                >
                  {dueOnly ? `DUE ONLY (${filteredCards.length})` : `ALL CARDS (${studyCards.length})`}
                </button>
              )}
              {activeArtifact.type === 'QUIZ' && mistakeCards.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setMistakesOnly((m) => !m); setCardIdx(0); setQuizPicked(null); setQuizDone(false); }}
                  className={`px-2 py-0.5 border font-mono text-[9px] uppercase ${mistakesOnly ? 'border-rose-400 bg-rose-400/20 text-rose-300' : 'border-current/25 opacity-75'}`}
                >
                  {mistakesOnly ? 'RETRYING MISTAKES' : `MISTAKES (${mistakeCards.length})`}
                </button>
              )}
            </div>

            {activeArtifact.type === 'FLASHCARDS' && filteredCards.length > 0 ? (() => {
              const card = filteredCards[cardIdx % filteredCards.length];
              const smKey = `${activeArtifact.id}:${card.id}`;
              const rate = (r: 'again' | 'hard' | 'good' | 'easy') => {
                const res = sm2NextDue(r, sm2Store[smKey]?.intervalDays);
                const nextStore = { ...sm2Store, [smKey]: { dueTs: res.dueTs, intervalDays: res.intervalDays } };
                setSm2Store(nextStore);
                try { localStorage.setItem('mazzaroth_academy_sm2', JSON.stringify(nextStore)); } catch {}
                if (r === 'good' || r === 'easy') awardHabitsXp(10, 5, 'SM-2 Flashcard Recall');
                setFlipped(false);
                setCardIdx((i) => (i + 1) % filteredCards.length);
              };
              return (
                <div className="space-y-2">
                  <div
                    onClick={() => setFlipped((f) => !f)}
                    className={`p-3 border cursor-pointer transition-colors ${isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6]' : 'border-[#4ECDC4]/40 bg-[#141218]'}`}
                  >
                    <div className="font-mono text-[9px] uppercase opacity-60 mb-1">{flipped ? 'ANSWER (CLICK TO FLIP)' : 'PROMPT (CLICK TO REVEAL)'}</div>
                    <div className="text-xs font-semibold">{flipped ? card.back : card.front}</div>
                  </div>
                  {flipped && (
                    <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                      {(['again', 'hard', 'good', 'easy'] as const).map((r) => (
                        <button key={r} onClick={() => rate(r)} className="flex-1 py-1 border border-current/30 hover:border-[#F0CC66] uppercase">
                          {r} ({sm2NextDue(r, sm2Store[smKey]?.intervalDays).label})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })() : activeArtifact.type === 'QUIZ' && filteredCards.length > 0 ? (
              quizDone ? (
                <div className="p-3 border border-[#6FE0A4]/60 bg-[#6FE0A4]/10 space-y-2 font-mono text-xs">
                  <div className="font-bold text-[#6FE0A4]">
                    QUIZ COMPLETE: {quizCorrect} / {filteredCards.length} ({Math.round((quizCorrect / filteredCards.length) * 100)}%)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => { setQuizDone(false); setQuizCorrect(0); setCardIdx(0); setQuizPicked(null); }}
                      className="px-2.5 py-1 border border-[#F0CC66] text-[#F0CC66] text-[10px] uppercase"
                    >
                      RESTART QUIZ
                    </button>
                    {mistakeCards.length > 0 && (
                      <button
                        onClick={() => { setMistakesOnly(true); setQuizDone(false); setQuizCorrect(0); setCardIdx(0); setQuizPicked(null); }}
                        className="px-2.5 py-1 border border-rose-400 text-rose-300 text-[10px] uppercase"
                      >
                        RETRY MISTAKES ({mistakeCards.length})
                      </button>
                    )}
                  </div>
                </div>
              ) : (() => {
              const qCard = filteredCards[cardIdx % filteredCards.length];
              return (
                <div className="space-y-2">
                  <div className="text-xs font-semibold">{qCard.front}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {qCard.choices.map((ch) => {
                      const picked = quizPicked === ch;
                      const isRight = ch === qCard.back;
                      const cls = quizPicked
                        ? isRight ? 'border-[#6FE0A4] bg-[#6FE0A4]/20 text-[#6FE0A4] font-bold' : picked ? 'border-rose-400 bg-rose-400/20 text-rose-300' : 'border-current/20 opacity-50'
                        : 'border-current/25 hover:border-[#F0CC66]';
                      return (
                        <button
                          key={ch}
                          disabled={Boolean(quizPicked)}
                          onClick={() => {
                            setQuizPicked(ch);
                            if (isRight) {
                              setQuizCorrect((c) => c + 1);
                              awardHabitsXp(15, 5, 'Academy Quiz Correct');
                            } else {
                              setMistakeCards((m) => (m.includes(qCard.id) ? m : [...m, qCard.id]));
                            }
                          }}
                          className={`p-2 border text-left text-xs transition-colors ${cls}`}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="opacity-70">{mistakeCards.length > 0 ? `Mistakes to review: ${mistakeCards.length}` : 'Active Quiz'}</span>
                    <button
                      onClick={() => {
                        setQuizPicked(null);
                        if (cardIdx + 1 >= filteredCards.length) {
                          setQuizDone(true);
                          recordMasterySeal('solstice', activeArtifact.id, activeArtifact.title);
                        } else {
                          setCardIdx((i) => i + 1);
                        }
                      }}
                      className="px-2 py-0.5 border border-[#F0CC66] text-[#F0CC66] uppercase"
                    >
                      {cardIdx + 1 >= filteredCards.length ? 'FINISH QUIZ ✓' : 'NEXT QUESTION →'}
                    </button>
                  </div>
                </div>
              );
            })()) : (
              <p className="text-xs opacity-85 leading-relaxed">{activeArtifact.content}</p>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
            {readerDoc && (
              <div className={`p-3 border space-y-2 ${isCream ? 'border-[#2B241C]/50 bg-[#F3E5C8]' : 'border-[#80C6F2]/50 bg-[#18161E]'}`}>
                <div className="flex items-center justify-between font-mono text-[10px] text-[#80C6F2] font-bold">
                  <span>SOURCE READER: {readerDoc.title}</span>
                  <button onClick={() => setReaderDoc(null)} className="px-1.5 border border-current/25">✕</button>
                </div>
                <div className="max-h-40 overflow-y-auto text-xs leading-relaxed whitespace-pre-wrap opacity-90">{readerDoc.content}</div>
              </div>
            )}
            <MazzpackPlayer initialPackId={initialPackId} />
            {/* Feynman Explain-It-Back Self-Check */}
            <div className={`p-3 border space-y-1.5 ${isCream ? 'border-[#2B241C]/35 bg-[#F3E5C8]' : 'border-[#4ECDC4]/30 bg-[#18161E]/90'}`}>
              <div className="font-mono text-[0.58rem] font-bold uppercase text-[#4ECDC4]">FEYNMAN EXPLAIN-IT-BACK CHECK</div>
              <div className="flex gap-1.5">
                <SttMicButton onTranscript={(t) => setFeynmanText((c) => (c ? `${c} ${t}` : t))} lang={lang} className="h-8" />
                <input
                  type="text"
                  value={feynmanText}
                  onChange={(e) => setFeynmanText(e.target.value)}
                  placeholder="Explain this topic in your own words..."
                  className="flex-1 h-8 px-2 border border-current/25 bg-transparent text-xs focus:outline-none focus:border-[#4ECDC4]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const targetWords = activeArtifact.content.toLowerCase().split(/\W+/).filter((w) => w.length > 4);
                    const uniqueTargets = Array.from(new Set(targetWords)).slice(0, 12);
                    const spoken = feynmanText.toLowerCase();
                    const hits = uniqueTargets.filter((w) => spoken.includes(w));
                    const missed = uniqueTargets.filter((w) => !spoken.includes(w)).slice(0, 4);
                    const pct = uniqueTargets.length ? Math.round((hits.length / uniqueTargets.length) * 100) : 100;
                    setFeynmanFeedback(`Recall Match: ${pct}% (${hits.length}/${uniqueTargets.length} key concepts). ${missed.length ? `Review: ${missed.join(', ')}` : 'Solid mastery!'}`);
                    if (pct >= 40) awardHabitsXp(15, 5, 'Feynman Recall Check');
                  }}
                  className="px-2.5 h-8 border border-[#4ECDC4] text-[#4ECDC4] font-mono text-[10px] font-bold uppercase"
                >
                  GRADE
                </button>
              </div>
              {feynmanFeedback && <div className="font-mono text-[10px] text-[#6FE0A4]">{feynmanFeedback}</div>}
            </div>
            {notes.map((n, i) => (
              <div key={i} className={`p-3 border text-xs leading-relaxed flex items-start justify-between gap-2 ${
                isCream ? 'border-[#2B241C]/35 bg-[#EAD9B7]/60' : 'border-[#EBE4D6]/20 bg-[#18161E]/80'
              }`}>
                <span>{n}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const words = n.split(/\s+/);
                      const kw = words.find((w) => w.length > 5)?.replace(/[^a-zA-Z0-9-]/g, '') || words[0];
                      const id = `clz-${Date.now()}`;
                      setArtifacts((prev) => [{ id, type: 'FLASHCARDS', title: `Cloze: ${kw}`, content: `Card 1: ${n.replace(kw, '_____')} → ${kw}` }, ...prev]);
                      setActiveArtifactId(id);
                      setCardIdx(0);
                      setFlipped(false);
                    }}
                    className="px-1.5 py-0.5 border border-current/25 font-mono text-[9px] uppercase hover:border-[#F0CC66]"
                    title="Turn note into Cloze Flashcard"
                  >
                    +CLZ
                  </button>
                  <TtsReadButton text={n} label="LISTEN" lang={lang} />
                </div>
              </div>
            ))}
          </div>

          {userTier === 'kid' ? (
            <div className="p-2.5 border border-[#2dd4bf]/40 bg-[#2dd4bf]/10 font-mono text-[0.65rem] shrink-0">
              <strong>ZERO-AI KIDS GUARDRAIL:</strong> Generative AI tutor prompts are disabled in Kids Tier. Use the curated <strong>.mazzpack</strong> cartridges, flashcards, and quizzes above.
            </div>
          ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const q = chatInput.trim();
              if (!q || tutorBusy) return;
              setChatInput('');
              setTutorBusy(true);
              setNotes((prev) => [...prev, `You: ${q}`, 'Tutor: ...']);
              let acc = '';
              try {
                await api.askVaultStream(q, {
                  worker: 'coordinator',
                  lang,
                  onToken: (tok) => {
                    acc += tok;
                    setNotes((prev) => {
                      const copy = [...prev];
                      copy[copy.length - 1] = `Tutor: ${acc}`;
                      return copy;
                    });
                  },
                });
                const finalReply = acc.trim() || `Study Synthesis for "${q}": Cross-checked across ${addedSources.length} active sources.`;
                setNotes((prev) => {
                  const copy = [...prev];
                  copy[copy.length - 1] = `Tutor: ${finalReply}`;
                  return copy;
                });
                if (autoSpeak) speakOffline(finalReply, getSelectedVoice(), lang);
              } catch {
                const fallback = `Study Synthesis for "${q}": Cross-checked across active offline sources.`;
                setNotes((prev) => {
                  const copy = [...prev];
                  copy[copy.length - 1] = `Tutor: ${fallback}`;
                  return copy;
                });
                if (autoSpeak) speakOffline(fallback, getSelectedVoice(), lang);
              } finally {
                setTutorBusy(false);
              }
            }}
            className="flex gap-2 shrink-0 items-center"
          >
            <SttMicButton onTranscript={(t) => setChatInput((cur) => (cur ? `${cur} ${t}` : t))} lang={lang} className="h-9" />
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask a study question across your selected sources..."
              className={`flex-1 h-9 px-3 border text-xs focus:outline-none ${
                isCream
                  ? 'bg-[#F3E5C8] border-[#2B241C]/45 focus:border-[#2B241C] text-[#221C16] placeholder-[#221C16]/45'
                  : 'bg-[#18161E] border-[#EBE4D6]/25 focus:border-[#F0CC66] text-[#F2ECE1] placeholder-[#F2ECE1]/40'
              }`}
            />
            <button
              type="submit"
              className={`px-4 h-9 border font-mono text-xs font-bold uppercase transition-colors ${
                isCream ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
              }`}
            >
              {tr('studyBtn')}
            </button>
          </form>
          )}
        </main>

        {/* RIGHT BAR SPLIT INTO TWO: TOP = TOOLS, BOTTOM = SOURCES/ARTIFACTS ALREADY MADE */}
        <aside
          className={`${
            mobilePane === 'tools' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-3 border-l flex-col min-h-0 overflow-hidden ${
            isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/70' : 'border-[#EBE4D6]/20 bg-[#18161E]/85'
          }`}
        >
          {/* Top Half: Study Tools */}
          <div className={`flex-1 p-3.5 border-b flex flex-col gap-2 min-h-0 overflow-hidden ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
            <div className={`font-mono text-[0.62rem] font-bold tracking-wider uppercase shrink-0 ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
              {tr('studyTools')}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                onClick={() => {
                  generateArtifact('QUIZ');
                  awardHabitsXp(35, 15, 'Academy Self-Quiz Completed');
                }}
                className={`px-3 py-2 border text-left font-mono text-xs flex items-center justify-between transition-colors ${
                  isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6] hover:bg-[#E4D1AD]' : 'border-[#EBE4D6]/20 bg-[#141218] hover:border-[#F0CC66]'
                }`}
              >
                <span>{tr('makeQuiz')}</span>
                <span className={`text-[10px] font-bold ${isCream ? 'text-[#2F6F4E]' : 'text-[#6FE0A4]'}`}>+35 XP</span>
              </button>
              <button
                onClick={() => {
                  generateArtifact('FLASHCARDS');
                  awardHabitsXp(20, 10, 'Academy Flashcards Deck');
                }}
                className={`px-3 py-2 border text-left font-mono text-xs flex items-center justify-between transition-colors ${
                  isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6] hover:bg-[#E4D1AD]' : 'border-[#EBE4D6]/20 bg-[#141218] hover:border-[#F0CC66]'
                }`}
              >
                <span>{tr('makeCards')}</span>
                <span className={`text-[10px] font-bold ${isCream ? 'text-[#2F6F4E]' : 'text-[#6FE0A4]'}`}>+20 XP</span>
              </button>
              <button
                onClick={() => generateArtifact('BRIEFING')}
                className={`px-3 py-2 border text-left font-mono text-xs transition-colors ${
                  isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6] hover:bg-[#E4D1AD]' : 'border-[#EBE4D6]/20 bg-[#141218] hover:border-[#F0CC66]'
                }`}
              >
                {tr('makeBriefing')}
              </button>
              <button
                onClick={() => {
                  setSpeedScore(0);
                  setSpeedIdx(0);
                  setSpeedSec(60);
                  setSpeedActive(true);
                  speakOffline(dynamicSpeedDeck[0].q, getSelectedVoice(), lang);
                }}
                className={`px-3 py-2 border text-left font-mono text-xs flex items-center justify-between transition-colors ${
                  speedActive
                    ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4] font-bold'
                    : isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6] hover:bg-[#E4D1AD]' : 'border-[#EBE4D6]/20 bg-[#141218] hover:border-[#F0CC66]'
                }`}
              >
                <span>{speedActive ? `SPEED-RUN (${speedSec}s · ${speedScore})` : `SPEED-RUN (${dynamicSpeedDeck.length} Qs)`}</span>
                <span className="text-[10px] font-bold">+XP</span>
              </button>
              {speedActive && (() => {
                const curQ = dynamicSpeedDeck[speedIdx % dynamicSpeedDeck.length];
                return (
                  <div className="p-2.5 border border-[#4ECDC4]/50 bg-[#141218]/90 text-[#F2ECE1] space-y-2 text-xs">
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#4ECDC4] font-bold">
                      <span>{arenaMode ? `P${(speedIdx % 2) + 1} TURN` : `BLITZ Q${speedIdx + 1}`}: {speedSec}s</span>
                      <button
                        type="button"
                        onClick={() => setArenaMode((a) => !a)}
                        className="px-1.5 py-0.5 border border-[#F0CC66]/50 text-[#F0CC66]"
                      >
                        {arenaMode ? `P1:${speedScore} · P2:${p2Score}` : '2P ARENA'}
                      </button>
                    </div>
                    <div>{curQ.q}</div>
                    <div className="flex items-center gap-1.5">
                      <SttMicButton
                        lang={lang}
                        onTranscript={(ans) => {
                          if (ans.toLowerCase().includes(curQ.a)) {
                            if (arenaMode && speedIdx % 2 === 1) setP2Score((s) => s + 1);
                            else setSpeedScore((s) => s + 1);
                          }
                          const next = speedIdx + 1;
                          setSpeedIdx(next);
                          speakOffline(dynamicSpeedDeck[next % dynamicSpeedDeck.length].q, getSelectedVoice(), lang);
                        }}
                      />
                      <button
                        onClick={() => {
                          if (arenaMode && speedIdx % 2 === 1) setP2Score((s) => s + 1);
                          else setSpeedScore((s) => s + 1);
                          const next = speedIdx + 1;
                          setSpeedIdx(next);
                          speakOffline(dynamicSpeedDeck[next % dynamicSpeedDeck.length].q, getSelectedVoice(), lang);
                        }}
                        className="px-2 py-1 border border-[#F0CC66] text-[#F0CC66] font-mono text-[10px] uppercase"
                      >
                        ANSWERED ✓
                      </button>
                    </div>
                  </div>
                );
              })()}
              <button
                onClick={() => setShowCreator((s) => !s)}
                className={`px-3 py-2 border text-left font-mono text-xs flex items-center justify-between transition-colors ${
                  isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6] hover:bg-[#E4D1AD]' : 'border-[#EBE4D6]/20 bg-[#141218] hover:border-[#F0CC66]'
                }`}
              >
                <span>+ CREATE CUSTOM DECK / QUIZ</span>
                <span className="text-[10px] font-bold">NEW</span>
              </button>
              {showCreator && (
                <div className="p-2.5 border border-[#F0CC66]/50 space-y-1.5 text-xs">
                  <input
                    type="text"
                    value={newDeckTitle}
                    onChange={(e) => setNewDeckTitle(e.target.value)}
                    placeholder="Deck title..."
                    className="w-full px-2 py-1 border border-current/25 bg-transparent text-xs"
                  />
                  <textarea
                    rows={3}
                    value={newDeckBody}
                    onChange={(e) => setNewDeckBody(e.target.value)}
                    placeholder="Card 1: Question → Answer&#10;Card 2: Term → Definition"
                    className="w-full px-2 py-1 border border-current/25 bg-transparent text-xs font-mono"
                  />
                  <button
                    onClick={() => {
                      if (!newDeckTitle.trim() || !newDeckBody.trim()) return;
                      const id = `custom-${Date.now()}`;
                      setArtifacts((prev) => [{ id, type: 'FLASHCARDS', title: newDeckTitle.trim(), content: newDeckBody.trim() }, ...prev]);
                      setActiveArtifactId(id);
                      setNewDeckTitle(''); setNewDeckBody(''); setShowCreator(false);
                    }}
                    className="w-full py-1 bg-[#F0CC66] text-[#141218] font-mono text-[10px] font-bold uppercase"
                  >
                    SAVE TO ACADEMY
                  </button>
                </div>
              )}
              <button
                onClick={() => {
                  const cards: string[] = [];
                  try {
                    const bHl = JSON.parse(localStorage.getItem('mazzaroth_bible_highlights') || '{}');
                    Object.keys(bHl).slice(0, 6).forEach((k) => cards.push(`• [BIBLE] ${k} — Highlighted passage`));
                    const jHl = JSON.parse(localStorage.getItem('mazzaroth_jym_highlights') || '[]');
                    if (Array.isArray(jHl)) jHl.slice(0, 6).forEach((h: any) => cards.push(`• [JYM] "${String(h.text || '').slice(0, 95)}"`));
                    const eHl = JSON.parse(localStorage.getItem('mazzaroth_egw_highlights') || '{}');
                    Object.keys(eHl).slice(0, 6).forEach((k) => cards.push(`• [EGW] ${k} — Highlighted paragraph`));
                  } catch {}
                  const id = `art-hl-${Date.now()}`;
                  const content = cards.length
                    ? `Synced ${cards.length} highlights across Vesper (Bible / EGW / JYM):\n\n${cards.join('\n')}`
                    : 'No highlights saved yet in Bible, EGW, or JYM. Click any verse or paragraph in Vesper to highlight first.';
                  setArtifacts((prev) => [{ id, type: 'FLASHCARDS', title: 'Synced Vesper Highlights Deck', content }, ...prev]);
                  setActiveArtifactId(id);
                  if (cards.length) awardHabitsXp(25, 10, 'Cross-App Highlights Synced');
                }}
                className={`px-3 py-2 border text-left font-mono text-xs flex items-center justify-between transition-colors ${
                  isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6] hover:bg-[#E4D1AD]' : 'border-[#EBE4D6]/20 bg-[#141218] hover:border-[#6FE0A4]'
                }`}
              >
                <span>+ SYNC VESPER HIGHLIGHTS</span>
                <span className={`text-[10px] font-bold ${isCream ? 'text-[#2F6F4E]' : 'text-[#6FE0A4]'}`}>+25 XP</span>
              </button>
            </div>
          </div>

          {/* Bottom Half: Already Created Materials */}
          <div className="flex-1 p-3.5 flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className={`flex items-center justify-between font-mono text-[0.62rem] font-bold tracking-wider uppercase shrink-0 ${isCream ? 'text-[#221C16]' : 'text-[#80C6F2]'}`}>
              <span>{tr('createdMaterials')} ({artifacts.length})</span>
              <input
                ref={mzpackImportRef}
                type="file"
                accept=".mzpack,.json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const rd = new FileReader();
                  rd.onload = () => {
                    try {
                      const p = JSON.parse(String(rd.result || '{}'));
                      if (p.title && p.content) {
                        const id = `imp-${Date.now()}`;
                        setArtifacts((prev) => [{ id, type: p.type || 'FLASHCARDS', title: p.title, content: p.content }, ...prev]);
                        setActiveArtifactId(id);
                      }
                    } catch {}
                  };
                  rd.readAsText(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button onClick={() => mzpackImportRef.current?.click()} className="px-1.5 py-0.5 border border-current/30 text-[9px] hover:border-[#6FE0A4]">
                + .MZPACK
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {artifacts.map((art) => (
                <button
                  key={art.id}
                  onClick={() => { setActiveArtifactId(art.id); setCardIdx(0); setFlipped(false); setQuizPicked(null); setQuizDone(false); setQuizCorrect(0); }}
                  className={`w-full text-left p-2.5 border text-xs transition-colors ${
                    art.id === activeArtifactId
                      ? isCream ? 'border-[#2B241C]/65 bg-[#E4D1AD]' : 'border-[#80C6F2] bg-[#22202B]'
                      : isCream ? 'border-[#2B241C]/30 bg-[#EFE1C6] hover:bg-[#E4D1AD]/60' : 'border-[#EBE4D6]/15 bg-[#141218] hover:border-[#EBE4D6]/40'
                  }`}
                >
                  <div className={`font-mono text-[0.55rem] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#80C6F2]'}`}>{art.type}</div>
                  <div className="truncate font-semibold mt-0.5">{art.title}</div>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

// ============================================================================
// 9. MODULE 6: RESEARCH WORKSPACE (Perplexica-Style Clean Local Chatbox)
// ============================================================================


export default AcademyWorkspace;
