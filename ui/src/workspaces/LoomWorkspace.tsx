import React, { useMemo, useRef, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { usePersistedState } from '../hooks/usePersistedState';
import { awardHabitsXp } from '../utils/habitsReward';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

interface CustomLessonCard {
  id: string;
  deck: string;
  subject: 'bible' | 'jym' | 'astronomy' | 'botany' | 'custom';
  front: string;
  back: string;
  mastered?: boolean;
}

const STARTER_CARDS: CustomLessonCard[] = [
  { id: 'c1', deck: 'Pathfinder Field Honors', subject: 'jym', front: 'What is the Pathfinder Law?', back: 'Keep the Morning Watch, do my honest part, care for my body, keep a level eye, be courteous and obedient.' },
  { id: 'c2', deck: 'Pathfinder Field Honors', subject: 'jym', front: 'Which knot forms a non-slipping rescue loop under load?', back: 'The Bowline ("King of Knots").' },
  { id: 'c3', deck: 'Pathfinder Field Honors', subject: 'astronomy', front: 'How do you locate Polaris using Ursa Major?', back: 'Follow Dubhe and Merak (the two Pointer Stars) 5× their spacing northward.' },
  { id: 'c4', deck: 'Pathfinder Field Honors', subject: 'botany', front: 'Which feathery-leaved meadow herb stops minor field bleeding?', back: 'Yarrow (Achillea millefolium) — confirm hairy stem to distinguish from smooth purple-spotted Hemlock.' },
  { id: 'c5', deck: 'Sabbath School Sanctuary', subject: 'bible', front: 'What three items were placed inside the Ark of the Covenant (Heb 9:4)?', back: 'The Golden Jar of Manna, Aaron’s Budding Almond Rod, and the Two Stone Tablets of the Covenant.' },
  { id: 'c6', deck: 'Sabbath School Sanctuary', subject: 'bible', front: 'How many loaves rested upon the Table of Showbread?', back: 'Twelve unleavened loaves in two rows of six, representing the twelve tribes of Israel.' },
  { id: 'c7', deck: 'Sabbath School Sanctuary', subject: 'bible', front: 'What did the seven-branched Golden Lampstand represent?', back: 'Christ the Light of the World and the continual illumination of the Holy Spirit (Zech 4:1–6).' },
  { id: 'c8', deck: 'Sabbath School Sanctuary', subject: 'bible', front: 'Which decree year begins the 70 Weeks and 2,300 Days of Daniel 8–9?', back: '457 BC — Artaxerxes I’s decree restoring Jerusalem’s civil and religious autonomy (Ezra 7).' },
  { id: 'c9', deck: 'Terra Silvae & Kampo', subject: 'botany', front: 'How many parallel fibrous veins identify Broadleaf Plantain (Plantago major)?', back: 'Five to seven prominent parallel veins running cleanly through the petiole; classic sting poultice.' },
  { id: 'c10', deck: 'Terra Silvae & Kampo', subject: 'botany', front: 'What is the 1-in-20 ethical wildcrafting standard?', back: 'Never harvest unless at least 20 healthy specimens stand in view, and never collect Red-List endangered taxa.' },
  { id: 'c11', deck: 'Terra Silvae & Kampo', subject: 'botany', front: 'Which calming Asteraceae blossom is brewed for digestive and sleep support?', back: 'Chamomile (Matricaria chamomilla) — hollow conical gold receptacle distinguishes it from solid lookalikes.' },
  { id: 'c12', deck: 'Terra Silvae & Kampo', subject: 'botany', front: 'What characterizes Lamiaceae (Mint family) stems and leaf arrangement?', back: 'Square (four-angled) stems with opposite decussate leaves and aromatic volatile oils.' },
  { id: 'c13', deck: 'Off-Grid Medical Triage', subject: 'jym', front: 'What is the MARCH trauma assessment sequence?', back: 'Massive hemorrhage, Airway, Respiration, Circulation, Head injury / Hypothermia.' },
  { id: 'c14', deck: 'Off-Grid Medical Triage', subject: 'jym', front: 'How long must water boil at elevations above 2,000 meters?', back: 'At least 3 full minutes of rolling boil (1 minute near sea level).' },
  { id: 'c15', deck: 'Off-Grid Medical Triage', subject: 'jym', front: 'What is the WHO emergency Oral Rehydration Solution (ORS) ratio per 1 liter?', back: '6 level teaspoons of sugar + 1/2 level teaspoon of table salt in 1 liter of boiled/safe water.' },
  { id: 'c16', deck: 'Celestial Dome Astrometry', subject: 'astronomy', front: 'Which star in Orion’s Belt rises almost due East from every habitable latitude?', back: 'Mintaka (Delta Orionis), sitting within 18 arcminutes of the celestial equator.' },
];

export const LoomWorkspace: React.FC = () => {
  const { theme, lang, sendToAcademy } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'studio' | 'flip' | 'quiz'>('studio');
  const [cards, setCards] = usePersistedState<CustomLessonCard[]>('mazzaroth_loom_cards_v2', STARTER_CARDS);
  const [activeDeck, setActiveDeck] = useState<string>('ALL');
  const [deckName, setDeckName] = useState('Pathfinder Field Honors');
  const [subject, setSubject] = useState<CustomLessonCard['subject']>('jym');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);

  // Flip study state
  const [flipIdx, setFlipIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Live Quiz Simulator state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState('');

  const trLoom = {
    en: { t1: '01 · AUTHORING & BULK IMPORT', t2: '02 · FLIP-CARD TESTER', t3: '03 · AUTO-QUIZ SIMULATOR', sub: 'Loom · Offline Curriculum & .mzpack Studio' },
    ja: { t1: '01 · 教材作成・一括取込', t2: '02 · 暗記カードテスト', t3: '03 · 自動クイズ実行', sub: 'Loom · カスタム教材＆.mzpackスタジオ' },
    es: { t1: '01 · ESTUDIO E IMPORTACIÓN', t2: '02 · TARJETAS INTERACTIVAS', t3: '03 · SIMULADOR DE QUIZ', sub: 'Loom · Estudio de Currículo Offline' },
    fr: { t1: '01 · CRÉATION & IMPORT LOT', t2: '02 · TESTEUR DE FICHES', t3: '03 · SIMULATEUR DE QUIZ', sub: 'Loom · Studio Pédagogique Hors-Ligne' },
    pt: { t1: '01 · AUTORIA E IMPORTAÇÃO', t2: '02 · TESTADOR DE CARTÕES', t3: '03 · SIMULADOR DE QUIZ', sub: 'Loom · Estúdio de Currículo Offline' },
  }[lang] || { t1: '01 · AUTHORING & BULK IMPORT', t2: '02 · FLIP-CARD TESTER', t3: '03 · AUTO-QUIZ SIMULATOR', sub: 'Loom · Offline Curriculum & .mzpack Studio' };

  const deckNames = useMemo(() => ['ALL', ...Array.from(new Set(cards.map((c) => c.deck)))], [cards]);
  const deckCards = useMemo(
    () => (activeDeck === 'ALL' ? cards : cards.filter((c) => c.deck === activeDeck)),
    [cards, activeDeck]
  );

  const exportPack = () => {
    const payload = {
      schema: 'mazzaroth-mzpack-lesson-v1',
      deck: activeDeck === 'ALL' ? deckName : activeDeck,
      created_at: new Date().toISOString(),
      cards: deckCards,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeDeck === 'ALL' ? deckName : activeDeck).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mzpack.json`;
    a.click();
    URL.revokeObjectURL(url);
    playSuccess();
  };

  const printCardsSheet = () => {
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const rows = deckCards
      .map((c) => `<div class="card"><div class="q">Q: ${esc(c.front)}</div><div class="a">A: ${esc(c.back)}</div></div>`)
      .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Loom Printable Flashcards</title><style>body{font-family:system-ui,sans-serif;padding:20px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.card{border:1.5px dashed #333;padding:12px;page-break-inside:avoid}.q{font-weight:700;margin-bottom:6px}.a{font-size:13px;color:#333}</style></head><body><h2>Loom Offline Study Deck (${deckCards.length} Cards)</h2><div class="grid">${rows}</div></body></html>`;
    const w = window.open('', '_blank', 'noopener');
    if (w) { w.document.write(html); w.document.close(); w.print(); }
  };

  const handleBulkImport = () => {
    const lines = bulkText.split('\n').map((l) => l.trim()).filter(Boolean);
    const added: CustomLessonCard[] = [];
    lines.forEach((ln, idx) => {
      const parts = ln.includes('|') ? ln.split('|') : ln.split('\t');
      if (parts.length >= 2 && parts[0].trim() && parts[1].trim()) {
        added.push({
          id: `bulk-${Date.now()}-${idx}`,
          deck: deckName.trim() || 'Custom Deck',
          subject,
          front: parts[0].trim(),
          back: parts.slice(1).join(' ').trim(),
        });
      }
    });
    if (added.length) {
      setCards((p) => [...added, ...p]);
      setBulkText('');
      setShowBulk(false);
      playSuccess();
    }
  };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  const activeFlipCard = deckCards[flipIdx % Math.max(1, deckCards.length)];
  const activeQuizCard = deckCards[quizIdx % Math.max(1, deckCards.length)];
  const quizOptions = useMemo(() => {
    if (!activeQuizCard) return [];
    const distractors = cards
      .filter((c) => c.id !== activeQuizCard.id)
      .slice(0, 3)
      .map((c) => c.back);
    while (distractors.length < 3) distractors.push(`Distractor option ${distractors.length + 1}`);
    const all = [activeQuizCard.back, ...distractors];
    // Deterministic shuffle per quizIdx
    return all.sort((a, b) => ((a.charCodeAt(0) * 13 + quizIdx * 7) % 31) - ((b.charCodeAt(0) * 13 + quizIdx * 7) % 31));
  }, [activeQuizCard, cards, quizIdx]);

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'studio', label: trLoom.t1 },
          { id: 'flip', label: `${trLoom.t2} (${deckCards.length})` },
          { id: 'quiz', label: trLoom.t3 },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream}
        right={
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
            <select value={activeDeck} onChange={(e) => { setActiveDeck(e.target.value); setFlipIdx(0); setQuizIdx(0); }} className="px-2 py-1 border border-current/25 bg-transparent">
              {deckNames.map((d) => <option key={d} value={d}>{d === 'ALL' ? `ALL DECKS (${cards.length})` : d}</option>)}
            </select>
            <input
              ref={importRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                f.text().then((txt) => {
                  try {
                    const parsed = JSON.parse(txt);
                    if (Array.isArray(parsed.cards)) {
                      setCards((p) => [...parsed.cards, ...p]);
                      playSuccess();
                    }
                  } catch {}
                });
                e.target.value = '';
              }}
            />
            <button onClick={() => importRef.current?.click()} className={`px-2 py-1 border font-bold ${btnCls}`}>IMPORT</button>
            <button onClick={printCardsSheet} className={`px-2 py-1 border font-bold ${btnCls}`}>PRINT SHEET</button>
            <button onClick={exportPack} className="px-2.5 py-1 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-bold">
              EXPORT .MZPACK ({deckCards.length})
            </button>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-4">
        {tab === 'studio' && (
          <>
            <div className={`p-4 space-y-3 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="font-bold uppercase text-[#F0CC66]">{trLoom.sub}</span>
                <div className="flex gap-1.5 text-[10px]">
                  <button onClick={() => setShowBulk((b) => !b)} className={`px-2.5 py-1 border font-bold ${btnCls}`}>
                    {showBulk ? 'SINGLE CARD FORM' : '⚡ BULK PASTE (20+ CARDS)'}
                  </button>
                  <button
                    onClick={() => {
                      deckCards.slice(0, 10).forEach((c) => sendToAcademy({ title: c.front, content: c.back, source: `Loom: ${c.deck}` }));
                      playSuccess();
                    }}
                    className="px-2.5 py-1 border border-[#F0CC66] text-[#F0CC66] font-bold"
                  >
                    → PUSH DECK TO SOLSTICE
                  </button>
                </div>
              </div>

              {showBulk ? (
                <div className="space-y-2 font-mono text-xs">
                  <div className="text-[11px] opacity-75">Paste one card per line formatted as <code>Question | Answer</code> (or Tab-separated from spreadsheets):</div>
                  <textarea
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    rows={5}
                    placeholder={'What is the brightest star in Lyra? | Vega\nHow long do you boil backcountry water? | 1 minute rolling boil (3 min above 2,000m)'}
                    className="w-full p-2.5 border border-current/25 bg-transparent"
                  />
                  <button onClick={handleBulkImport} className="px-4 py-1.5 border border-[#4ECDC4] text-[#4ECDC4] font-bold uppercase">
                    + IMPORT ALL LINES INTO "{deckName}"
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!front.trim() || !back.trim()) return;
                    playSuccess();
                    setCards((p) => [{ id: `lc-${Date.now()}`, deck: deckName.trim() || 'Custom', subject, front: front.trim(), back: back.trim() }, ...p]);
                    setFront('');
                    setBack('');
                  }}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 font-mono text-xs"
                >
                  <input value={deckName} onChange={(e) => setDeckName(e.target.value)} placeholder="Deck title…" className="md:col-span-3 px-2.5 py-1.5 border border-current/25 bg-transparent" />
                  <select value={subject} onChange={(e) => setSubject(e.target.value as any)} className="md:col-span-2 px-2 py-1.5 border border-current/25 bg-transparent uppercase">
                    <option value="jym">JYM / Pathfinder</option>
                    <option value="bible">Bible / Sanctuary</option>
                    <option value="astronomy">Astronomy</option>
                    <option value="botany">Botany</option>
                    <option value="custom">Custom</option>
                  </select>
                  <input value={front} onChange={(e) => setFront(e.target.value)} placeholder="Question / Prompt…" className="md:col-span-3 px-2.5 py-1.5 border border-current/25 bg-transparent" />
                  <input value={back} onChange={(e) => setBack(e.target.value)} placeholder="Answer / Explanation…" className="md:col-span-3 px-2.5 py-1.5 border border-current/25 bg-transparent" />
                  <button type="submit" className={`md:col-span-1 py-1.5 border font-bold uppercase ${btnCls}`}>+ ADD</button>
                </form>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {deckCards.map((c) => (
                <div key={c.id} className={`p-4 space-y-2 ${cardCls}`}>
                  <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase opacity-70">
                    <span>{c.deck} · [{c.subject}]</span>
                    {c.mastered && <span className="text-emerald-400 font-bold">★ MASTERED</span>}
                  </div>
                  <div className="text-sm font-bold">{c.front}</div>
                  <p className="text-xs opacity-85">{c.back}</p>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => { playSuccess(); sendToAcademy({ title: c.front, content: c.back, source: `Loom: ${c.deck}` }); }}
                      className={`px-2.5 py-0.5 border font-mono text-[10px] font-bold ${btnCls}`}
                    >
                      → Solstice
                    </button>
                    <button
                      onClick={() => { playToggle(); setCards((p) => p.map((x) => (x.id === c.id ? { ...x, mastered: !x.mastered } : x))); }}
                      className={`px-2.5 py-0.5 border font-mono text-[10px] ${btnCls}`}
                    >
                      {c.mastered ? 'Unmark' : 'Mark Mastered'}
                    </button>
                    <button onClick={() => { playClick(); setCards((p) => p.filter((x) => x.id !== c.id)); }} className="ml-auto font-mono text-[10px] text-rose-400 underline">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'flip' && activeFlipCard && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div
              onClick={() => { playClick(); setFlipped((f) => !f); }}
              className={`min-h-[240px] p-8 flex flex-col items-center justify-center text-center gap-3 cursor-pointer select-none transition-transform active:scale-[0.99] ${cardCls}`}
            >
              <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#F0CC66]">
                {flipped ? 'ANSWER (CLICK TO FLIP)' : `CARD ${(flipIdx % deckCards.length) + 1} / ${deckCards.length} · ${activeFlipCard.deck}`}
              </span>
              <div className="text-lg sm:text-xl font-bold max-w-lg leading-relaxed">
                {flipped ? activeFlipCard.back : activeFlipCard.front}
              </div>
            </div>
            <div className="flex items-center justify-between font-mono text-xs">
              <button
                onClick={() => { playClick(); setFlipped(false); setFlipIdx((i) => (i - 1 + deckCards.length) % deckCards.length); }}
                className={`px-4 py-2 border font-bold ${btnCls}`}
              >
                ← PREV
              </button>
              <button
                onClick={() => {
                  playSuccess();
                  awardHabitsXp(10, 3, `Loom Card Mastered: ${activeFlipCard.deck}`);
                  setCards((p) => p.map((x) => (x.id === activeFlipCard.id ? { ...x, mastered: true } : x)));
                  setFlipped(false);
                  setFlipIdx((i) => (i + 1) % deckCards.length);
                }}
                className="px-5 py-2 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-bold"
              >
                ★ GOT IT (+10 XP) →
              </button>
              <button
                onClick={() => { playClick(); setFlipped(false); setFlipIdx((i) => (i + 1) % deckCards.length); }}
                className={`px-4 py-2 border font-bold ${btnCls}`}
              >
                NEXT →
              </button>
            </div>
          </div>
        )}

        {tab === 'quiz' && activeQuizCard && (
          <div className={`max-w-2xl mx-auto p-6 space-y-4 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-bold uppercase text-[#F0CC66]">Auto-Generated Multiple-Choice Exam</span>
              <span className="text-[#4ECDC4] font-bold">SCORE: {quizScore} XP</span>
            </div>
            <div className="text-base font-bold py-2">{activeQuizCard.front}</div>
            <div className="space-y-2">
              {quizOptions.map((opt, idx) => (
                <button
                  key={`${idx}-${opt.slice(0, 12)}`}
                  onClick={() => {
                    if (opt === activeQuizCard.back) {
                      playSuccess();
                      setQuizScore((s) => s + 15);
                      awardHabitsXp(15, 5, 'Loom Quiz Correct');
                      setQuizFeedback('★ Correct! +15 XP');
                      setQuizIdx((i) => i + 1);
                    } else {
                      playClick();
                      setQuizFeedback(`Try again — review "${activeQuizCard.deck}"!`);
                    }
                  }}
                  className={`w-full p-3 border text-left text-xs leading-relaxed ${btnCls}`}
                >
                  <span className="font-mono font-bold mr-2 opacity-65">{String.fromCharCode(65 + idx)}.</span>
                  {opt}
                </button>
              ))}
            </div>
            {quizFeedback && <div className="font-mono text-xs text-[#F0CC66]">{quizFeedback}</div>}
          </div>
        )}
      </div>
    </div>
  );
};

export default LoomWorkspace;
