import React, { useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playSuccess } from '../utils/sfx';

interface CustomLessonCard { id: string; deck: string; front: string; back: string }

export const LoomWorkspace: React.FC = () => {
  const { theme, lang, sendToAcademy } = useSuite();
  const isCream = theme === 'cream';
  const [deckName, setDeckName] = useState('Pathfinder Sabbath Club');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [cards, setCards] = usePersistedState<CustomLessonCard[]>('mazzaroth_loom_cards', [
    { id: 'c1', deck: 'Pathfinder Sabbath Club', front: 'What is the Pathfinder Law?', back: 'Keep the Morning Watch, do my honest part, care for my body, keep a level eye, be courteous and obedient…' },
  ]);

  const trLoom = {
    en: { t1: '01 · DECK AUTHORING STUDIO', sub: 'Create & Export Custom Offline Lessons (.mzpack.json)' },
    ja: { t1: '01 · 教材・カード作成', sub: 'カスタム教材の作成とエクスポート' },
    es: { t1: '01 · ESTUDIO DE LECCIONES', sub: 'Crear y Exportar Mazos Offline' },
    fr: { t1: '01 · STUDIO DE LEÇONS', sub: 'Créer et Exporter des Cours Hors-Ligne' },
    pt: { t1: '01 · ESTÚDIO DE LIÇÕES', sub: 'Criar e Exportar Lições Offline' },
  }[lang] || { t1: '01 · DECK AUTHORING STUDIO', sub: 'Create & Export Custom Offline Lessons (.mzpack.json)' };

  const exportPack = () => {
    const payload = {
      schema: 'mazzaroth-mzpack-lesson-v1',
      deck: deckName,
      created_at: new Date().toISOString(),
      cards,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deckName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mzpack.json`;
    a.click();
    URL.revokeObjectURL(url);
    playSuccess();
  };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[{ id: 'author', label: trLoom.t1 }] as const}
        activeTab="author"
        onSelect={() => {}}
        isCream={isCream}
        right={
          <button onClick={exportPack} className="px-3 py-1 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-[10px] font-bold uppercase">
            EXPORT .MZPACK.JSON ({cards.length})
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!front.trim() || !back.trim()) return;
            playSuccess();
            setCards((p) => [{ id: `lc-${Date.now()}`, deck: deckName.trim() || 'Custom', front: front.trim(), back: back.trim() }, ...p]);
            setFront('');
            setBack('');
          }}
          className={`p-4 space-y-3 ${cardCls}`}
        >
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">{trLoom.sub}</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 font-mono text-xs">
            <input value={deckName} onChange={(e) => setDeckName(e.target.value)} placeholder="Class / Deck title…" className="px-2.5 py-1.5 border border-current/25 bg-transparent" />
            <input value={front} onChange={(e) => setFront(e.target.value)} placeholder="Question / Prompt…" className="px-2.5 py-1.5 border border-current/25 bg-transparent" />
            <input value={back} onChange={(e) => setBack(e.target.value)} placeholder="Answer / Explanation…" className="px-2.5 py-1.5 border border-current/25 bg-transparent" />
          </div>
          <button type="submit" className={`px-4 py-1.5 border font-mono text-xs font-bold uppercase ${btnCls}`}>+ ADD CARD TO PACK</button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {cards.map((c) => (
            <div key={c.id} className={`p-4 space-y-2 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-mono text-[10px] uppercase opacity-65">{c.deck}</div>
              <div className="text-sm font-bold">{c.front}</div>
              <p className="text-xs opacity-85">{c.back}</p>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => { playSuccess(); sendToAcademy({ title: c.front, content: c.back, source: `Loom: ${c.deck}` }); }}
                  className={`px-2.5 py-0.5 border font-mono text-[10px] font-bold ${btnCls}`}
                >
                  → Send to Solstice
                </button>
                <button onClick={() => { playClick(); setCards((p) => p.filter((x) => x.id !== c.id)); }} className="font-mono text-[10px] text-rose-400 underline">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LoomWorkspace;
