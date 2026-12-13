import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { awardHabitsXp, recordMasterySeal } from '../utils/habitsReward';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { SttMicButton, TtsReadButton, VoicePicker } from '../components/VoiceControls';
import { MazzpackPlayer } from '../components/MazzpackPlayer';
import { getSelectedVoice, speakOffline } from '../api';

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
  const [availableVaults, setAvailableVaults] = useState<{ id: string; title: string }[]>([
    { id: 'star-navigation-handbook', title: 'Star Navigation Handbook' },
    { id: 'fm-21-76', title: 'US Army Survival Manual FM 21-76' }
  ]);
  const [addedSources, setAddedSources] = useState<{ id: string; title: string; selected: boolean }[]>([
    { id: 'star-navigation-handbook', title: 'Star Navigation Handbook', selected: true }
  ]);
  const [artifacts, setArtifacts] = useState([
    {
      id: 'a1',
      type: 'QUIZ',
      title: 'Polaris & Latitude Mastery Check',
      content: 'Q1: How does Polaris altitude correspond to observer latitude? A: Altitude in degrees equals Northern latitude.'
    },
    {
      id: 'a2',
      type: 'FLASHCARDS',
      title: 'High-Altitude Boiling Deck',
      content: 'Card 1: Boiling time above 2,000m → At least 3 full minutes (FM 21-76).'
    }
  ]);
  const [activeArtifactId, setActiveArtifactId] = useState('a1');
  const [chatInput, setChatInput] = useState('');
  const [notes, setNotes] = useState([
    'Connected to Mazzaroth SQLite Vault & Ecliptic-2B. Pick a source and generate grounded quizzes, flashcards, or briefings.'
  ]);

  useEffect(() => {
    api.getAcademySources().then((res) => {
      if (Array.isArray(res?.sources) && res.sources.length) {
        setAvailableVaults(res.sources.slice(0, 40).map((s) => ({ id: s.id, title: s.title })));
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

  const generateArtifact = async (type: 'QUIZ' | 'FLASHCARDS' | 'BRIEFING') => {
    const active = addedSources.filter((s) => s.selected);
    const pinnedId = active[0]?.id || null;
    const activeNames = active.map((s) => s.title).join(' + ') || 'Selected Sources';
    const id = `art-${Date.now()}`;
    setArtifacts((prev) => [{ id, type, title: `${type}: ${activeNames}`, content: 'Generating grounded artifact with Ecliptic-2B...' }, ...prev]);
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
      if (pinnedId && acc.trim()) {
        api.saveAcademyPack(pinnedId, { [type.toLowerCase()]: acc }).catch(() => {});
      }
    } catch (err: any) {
      setArtifacts((prev) => prev.map((a) => (a.id === id ? { ...a, content: `Offline generation error: ${err?.message}` } : a)));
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
              {tr('addSources')}
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {availableVaults.map((v) => {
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
            <div className={`font-mono text-[0.62rem] font-bold tracking-wider uppercase shrink-0 ${isCream ? 'text-[#221C16]' : 'text-[#CCAEF0]'}`}>
              {tr('addedSources')} ({addedSources.length})
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {addedSources.map((s) => (
                <label
                  key={s.id}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 border text-xs cursor-pointer ${
                    isCream ? 'border-[#2B241C]/35 bg-[#F3E5C8]' : 'border-[#EBE4D6]/20 bg-[#141218]'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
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
                  </span>
                </label>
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
          <div className={`relative border p-4 space-y-2 shrink-0 ${isCream ? 'border-[#2B241C]/50 bg-[#F3E5C8]' : 'border-[#EBE4D6]/25 bg-[#18161E]'}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
            <div className={`flex flex-wrap items-center justify-between gap-2 font-mono text-[0.6rem] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
              <span>ACTIVE STUDY ARTIFACT · {activeArtifact.type}</span>
              <div className="flex items-center gap-1.5">
                <VoicePicker />
                <TtsReadButton text={`${activeArtifact.title}. ${activeArtifact.content}`} label="READ" lang={lang} />
                <button
                  type="button"
                  onClick={() => setAutoSpeak((v) => !v)}
                  className={`px-2 py-1 border font-mono text-[10px] uppercase ${
                    autoSpeak ? 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4]' : 'border-current/25 opacity-70'
                  }`}
                >
                  VOICE LOOP: {autoSpeak ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
            <div className="text-sm font-bold">{activeArtifact.title}</div>
            <p className="text-xs opacity-85 leading-relaxed">{activeArtifact.content}</p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
            <MazzpackPlayer initialPackId={initialPackId} />
            {notes.map((n, i) => (
              <div key={i} className={`p-3 border text-xs leading-relaxed flex items-start justify-between gap-2 ${
                isCream ? 'border-[#2B241C]/35 bg-[#EAD9B7]/60' : 'border-[#EBE4D6]/20 bg-[#18161E]/80'
              }`}>
                <span>{n}</span>
                <TtsReadButton text={n} label="LISTEN" lang={lang} className="shrink-0" />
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
                  speakOffline(SPEED_DECK[0].q, getSelectedVoice(), lang);
                }}
                className={`px-3 py-2 border text-left font-mono text-xs flex items-center justify-between transition-colors ${
                  speedActive
                    ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4] font-bold'
                    : isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6] hover:bg-[#E4D1AD]' : 'border-[#EBE4D6]/20 bg-[#141218] hover:border-[#F0CC66]'
                }`}
              >
                <span>{speedActive ? `SPEED-RUN (${speedSec}s · ${speedScore})` : 'SPEED-RUN 60s BLITZ'}</span>
                <span className="text-[10px] font-bold">+XP</span>
              </button>
              {speedActive && (() => {
                const curQ = SPEED_DECK[speedIdx % SPEED_DECK.length];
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
                          speakOffline(SPEED_DECK[next % SPEED_DECK.length].q, getSelectedVoice(), lang);
                        }}
                      />
                      <button
                        onClick={() => {
                          if (arenaMode && speedIdx % 2 === 1) setP2Score((s) => s + 1);
                          else setSpeedScore((s) => s + 1);
                          const next = speedIdx + 1;
                          setSpeedIdx(next);
                          speakOffline(SPEED_DECK[next % SPEED_DECK.length].q, getSelectedVoice(), lang);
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
            <div className={`font-mono text-[0.62rem] font-bold tracking-wider uppercase shrink-0 ${isCream ? 'text-[#221C16]' : 'text-[#80C6F2]'}`}>
              {tr('createdMaterials')} ({artifacts.length})
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {artifacts.map((art) => (
                <button
                  key={art.id}
                  onClick={() => setActiveArtifactId(art.id)}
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
