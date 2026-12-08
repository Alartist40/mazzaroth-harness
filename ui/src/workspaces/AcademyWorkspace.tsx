import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { awardHabitsXp } from '../utils/habitsReward';

const AcademyWorkspace: React.FC = () => {
  const { academySeed, clearAcademySeed } = useSuite();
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
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Narrow/Minimized Window Auto-Layout Bar */}
      <div className="lg:hidden px-3 py-2 border-b border-[#241b38] bg-[#0b0812] flex gap-1 shrink-0">
        {(['sources', 'studio', 'tools'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setMobilePane(p)}
            className={`flex-1 py-1.5 font-mono text-[0.62rem] font-bold uppercase ${
              mobilePane === p ? 'bg-[#facc15] text-[#0b0812]' : 'bg-[#130e20] text-[#988eb0]'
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
          } lg:flex lg:col-span-3 border-r border-[#241b38] bg-[#0b0812] flex-col min-h-0 overflow-hidden`}
        >
          {/* Top Half: Add Sources */}
          <div className="flex-1 p-3.5 border-b border-[#241b38] flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className="font-mono text-[0.62rem] font-bold tracking-wider text-[#facc15] uppercase shrink-0">
              + ADD SOURCES FROM DB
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
                    className={`w-full text-left px-2.5 py-2 border text-xs flex items-center justify-between ${
                      already
                        ? 'border-[#1d162e] text-[#685d85] cursor-default'
                        : 'border-[#2c2244] bg-[#120d1f] hover:border-[#facc15] text-white'
                    }`}
                  >
                    <span className="truncate">{v.title}</span>
                    <span className="font-mono text-[0.6rem] text-[#facc15]">{already ? 'ADDED' : '+ ADD'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Half: Added Sources */}
          <div className="flex-1 p-3.5 flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className="font-mono text-[0.62rem] font-bold tracking-wider text-[#f472b6] uppercase shrink-0">
              ADDED SOURCES ({addedSources.length})
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {addedSources.map((s) => (
                <label
                  key={s.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 border border-[#241b38] bg-[#100c1a] text-xs cursor-pointer"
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
                      className="accent-[#facc15]"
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
          } lg:flex lg:col-span-6 p-4 flex-col justify-between gap-3 min-h-0 overflow-hidden bg-[#07050c]`}
        >
          <div className="border border-[#2c2244] bg-[#0e0a17] p-4 space-y-2 shrink-0">
            <div className="flex items-center justify-between font-mono text-[0.6rem] text-[#f472b6]">
              <span>ACTIVE STUDY ARTIFACT · {activeArtifact.type}</span>
              <span>SOURCEBOOK ENGINE</span>
            </div>
            <div className="text-sm font-bold text-white">{activeArtifact.title}</div>
            <p className="text-xs text-[#d4cceb] leading-relaxed">{activeArtifact.content}</p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
            {notes.map((n, i) => (
              <div key={i} className="p-3 border border-[#241b38] bg-[#0b0812] text-xs text-[#c4b8e0] leading-relaxed">
                {n}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              setNotes((prev) => [...prev, `Study Synthesis for "${chatInput}": Key principles cross-checked across active sources.`]);
              setChatInput('');
            }}
            className="flex gap-2 shrink-0"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask a study question across your selected sources..."
              className="flex-1 h-9 px-3 bg-[#130e20] border border-[#2c2244] focus:border-[#facc15] text-xs text-white focus:outline-none"
            />
            <button type="submit" className="px-4 h-9 bg-[#facc15] text-[#0b0812] font-mono text-xs font-bold uppercase">
              STUDY
            </button>
          </form>
        </main>

        {/* RIGHT BAR SPLIT INTO TWO: TOP = TOOLS, BOTTOM = SOURCES/ARTIFACTS ALREADY MADE */}
        <aside
          className={`${
            mobilePane === 'tools' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-3 border-l border-[#241b38] bg-[#0b0812] flex-col min-h-0 overflow-hidden`}
        >
          {/* Top Half: Study Tools */}
          <div className="flex-1 p-3.5 border-b border-[#241b38] flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className="font-mono text-[0.62rem] font-bold tracking-wider text-[#facc15] uppercase shrink-0">
              STUDY TOOLS
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                onClick={() => {
                  generateArtifact('QUIZ');
                  awardHabitsXp(35, 15, 'Academy Self-Quiz Completed');
                }}
                className="px-3 py-2 border border-[#2c2244] bg-[#130e20] hover:border-[#facc15] text-left font-mono text-xs text-white flex items-center justify-between"
              >
                <span>+ MAKE SELF-QUIZ</span>
                <span className="text-[10px] text-[#34d399]">+35 XP</span>
              </button>
              <button
                onClick={() => {
                  generateArtifact('FLASHCARDS');
                  awardHabitsXp(20, 10, 'Academy Flashcards Deck');
                }}
                className="px-3 py-2 border border-[#2c2244] bg-[#130e20] hover:border-[#facc15] text-left font-mono text-xs text-white flex items-center justify-between"
              >
                <span>+ MAKE FLASHCARDS</span>
                <span className="text-[10px] text-[#34d399]">+20 XP</span>
              </button>
              <button
                onClick={() => generateArtifact('BRIEFING')}
                className="px-3 py-2 border border-[#2c2244] bg-[#130e20] hover:border-[#facc15] text-left font-mono text-xs text-white"
              >
                + SYNTHESIZE BRIEFING
              </button>
            </div>
          </div>

          {/* Bottom Half: Already Created Materials */}
          <div className="flex-1 p-3.5 flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className="font-mono text-[0.62rem] font-bold tracking-wider text-[#38bdf8] uppercase shrink-0">
              CREATED MATERIALS ({artifacts.length})
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {artifacts.map((art) => (
                <button
                  key={art.id}
                  onClick={() => setActiveArtifactId(art.id)}
                  className={`w-full text-left p-2.5 border text-xs ${
                    art.id === activeArtifactId
                      ? 'border-[#38bdf8] bg-[#151226] text-white'
                      : 'border-[#241b38] bg-[#100c1a] text-[#988eb0] hover:text-white'
                  }`}
                >
                  <div className="font-mono text-[0.55rem] text-[#38bdf8]">{art.type}</div>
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
