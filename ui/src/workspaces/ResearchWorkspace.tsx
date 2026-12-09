import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

const ResearchWorkspace: React.FC = () => {
  const { sendToAcademy, theme } = useSuite();
  const isCream = theme === 'cream';
  const [savedEntryIdx, setSavedEntryIdx] = useState<Record<number, boolean>>({});
  const [model, setModel] = useState('ecliptic-2b:latest');
  const [models, setModels] = useState<string[]>(['ecliptic-2b:latest', 'ecliptic-1b:latest']);
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState([
    {
      q: 'How long must water be boiled above 2,000 meters?',
      answer:
        'According to US Army Survival Manual FM 21-76, water boils at a lower temperature above 2,000 meters elevation and must be kept at a vigorous rolling boil for at least 3 minutes.',
      sources: ['US Army Survival Manual FM 21-76', 'Water Purification Field Guide']
    }
  ]);

  useEffect(() => {
    api.getModels().then((res) => {
      const names = (res?.models || []).map((m) => m.name).filter(Boolean);
      if (names.length) {
        setModels(names);
        if (names.includes('ecliptic-2b:latest')) setModel('ecliptic-2b:latest');
        else setModel(names[0]);
      }
    }).catch(() => {});
  }, []);

  const [strictGrounded, setStrictGrounded] = useState(true);
  const estTokens = useMemo(() => {
    const chars = entries.reduce((acc, it) => acc + it.q.length + it.answer.length, 0) + query.length;
    return Math.min(2048, Math.round(chars / 4));
  }, [entries, query]);

  const submitQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setQuery('');
    setEntries((prev) => [...prev, { q: trimmed, answer: 'Searching local FTS5 vault...', sources: [] }]);
    try {
      const hits = await api.searchVault(trimmed, 6).catch(() => []);
      if (strictGrounded && hits.length === 0) {
        setEntries((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = {
            q: trimmed,
            answer: 'Not in local archive (Strict Grounded Mode is active — zero unverified model guesses).',
            sources: [],
          };
          return copy;
        });
        return;
      }
      const srcList = hits.slice(0, 4).map((h) => `${h.doc_title} (${h.title_path})`);
      let acc = '';
      await api.askVaultStream(trimmed, {
        model,
        onCitations: (cits) => {
          const labels = cits.slice(0, 4).map((c) => `${c.title} · ${c.title_path}`);
          setEntries((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { q: trimmed, answer: acc || 'Synthesizing...', sources: labels.length ? labels : srcList };
            return copy;
          });
        },
        onToken: (tok) => {
          acc += tok;
          setEntries((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { ...copy[copy.length - 1], answer: acc };
            return copy;
          });
        }
      });
      if (!acc.trim() && hits.length > 0) {
        setEntries((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { q: trimmed, answer: hits[0].text.slice(0, 480), sources: srcList };
          return copy;
        });
      }
    } catch (err: any) {
      setEntries((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { q: trimmed, answer: `Offline search error: ${err?.message || 'unavailable'}`, sources: [] };
        return copy;
      });
    }
  };

  return (
    <div className={`flex-1 flex flex-col items-center min-h-0 overflow-hidden p-4 ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
      <div className="w-full max-w-3xl flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className={`flex items-center justify-between pb-3 border-b shrink-0 ${isCream ? 'border-[#2B241C]/40' : 'border-[#EBE4D6]/20'}`}>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 ${isCream ? 'bg-[#9E5B14]' : 'bg-[#80C6F2]'}`} />
            <span className="font-mono text-xs font-bold tracking-wider uppercase">
              PERPLEXICA LOCAL RESEARCH
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className={`flex items-center gap-1.5 px-2 py-1 border font-mono text-[0.55rem] ${
              isCream ? 'border-[#2B241C]/45 bg-[#EAD9B7] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#18161E] text-[#F2ECE1]'
            }`}>
              <span className="opacity-65">CTX</span>
              <span className={estTokens > 1600 ? 'text-[#c2410c] font-bold' : isCream ? 'text-[#2F6F4E] font-bold' : 'text-[#6FE0A4] font-bold'}>{estTokens}/2048</span>
            </div>
            <button
              onClick={() => setStrictGrounded((g) => !g)}
              title="Strict Grounded Mode: refuses to answer if no local FTS5 citations exist"
              className={`px-2 py-1 border font-mono text-[0.55rem] uppercase transition-colors ${
                strictGrounded
                  ? isCream
                    ? 'border-[#2F6F4E]/60 bg-[#2F6F4E]/15 text-[#2F6F4E] font-bold'
                    : 'border-[#6FE0A4]/60 bg-[#6FE0A4]/15 text-[#6FE0A4] font-bold'
                  : isCream
                    ? 'border-[#2B241C]/40 text-[#221C16]/70'
                    : 'border-[#EBE4D6]/20 text-[#F2ECE1]/70'
              }`}
            >
              {strictGrounded ? 'STRICT GROUNDED ✓' : 'OPEN MODE'}
            </button>
            <ThemedSelect
              value={model}
              onChange={(v) => setModel(v)}
              options={models.map((m) => ({ value: m, label: m }))}
              btnClass={`h-7 px-2.5 border font-mono text-[0.6rem] ${
                isCream ? 'bg-[#EAD9B7] border-[#2B241C]/50 text-[#221C16]' : 'bg-[#18161E] border-[#EBE4D6]/25 text-[#F0CC66]'
              }`}
              menuClass={isCream ? 'bg-[#EFE1C6] border-[#2B241C]/60 text-[#221C16] font-mono text-[0.65rem]' : 'bg-[#18161E] border-[#EBE4D6]/30 text-[#F2ECE1] font-mono text-[0.65rem]'}
              activeClass={isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'}
              align="right"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1 min-h-0">
          {entries.map((item, idx) => (
            <div key={idx} className={`relative p-4 border space-y-2.5 ${
              isCream ? 'border-[#2B241C]/40 bg-[#F3E5C8]/80' : 'border-[#EBE4D6]/20 bg-[#18161E]/85'
            }`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
              <h3 className="text-base font-bold">{item.q}</h3>
              <div className="flex flex-wrap gap-1.5">
                {item.sources.map((s, sIdx) => (
                  <span
                    key={sIdx}
                    className={`px-2 py-0.5 border font-mono text-[0.58rem] ${
                      isCream ? 'bg-[#EAD9B7] border-[#2B241C]/35 text-[#221C16]' : 'bg-[#141218] border-[#EBE4D6]/20 text-[#80C6F2]'
                    }`}
                  >
                    [{sIdx + 1}] {s}
                  </span>
                ))}
              </div>
              <p className="text-sm opacity-90 leading-relaxed">{item.answer}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => {
                    api.createMemoryNode(item.q, item.answer, ['research', ...item.sources.slice(0, 2)])
                      .then(() => setSavedEntryIdx((p) => ({ ...p, [idx]: true })))
                      .catch(() => {});
                  }}
                  className={`px-2.5 py-1 border font-mono text-[0.58rem] uppercase transition-colors ${
                    savedEntryIdx[idx]
                      ? isCream
                        ? 'border-[#2F6F4E]/60 bg-[#2F6F4E]/15 text-[#2F6F4E] font-bold'
                        : 'border-[#6FE0A4]/60 bg-[#6FE0A4]/15 text-[#6FE0A4] font-bold'
                      : isCream
                        ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16] hover:bg-[#D7C094]'
                        : 'border-[#EBE4D6]/25 text-[#F2ECE1]/80 hover:border-[#F0CC66] hover:text-[#F0CC66]'
                  }`}
                >
                  {savedEntryIdx[idx] ? 'Saved to mazzaroth.db ✓' : 'Save to Database ↗'}
                </button>
                <button
                  onClick={() => sendToAcademy({ title: item.q, content: item.answer, source: item.sources.join(' · ') })}
                  className={`px-2.5 py-1 border font-mono text-[0.58rem] uppercase transition-colors ${
                    isCream
                      ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16] hover:bg-[#D7C094]'
                      : 'border-[#EBE4D6]/25 text-[#F2ECE1]/80 hover:border-[#80C6F2] hover:text-[#80C6F2]'
                  }`}
                >
                  Study in Academy ↗
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={submitQuery} className="pt-2 flex gap-2 shrink-0">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything across your local research index..."
            className={`flex-1 h-10 px-4 border text-sm focus:outline-none ${
              isCream
                ? 'bg-[#F3E5C8] border-[#2B241C]/50 focus:border-[#2B241C] text-[#221C16] placeholder-[#221C16]/45'
                : 'bg-[#18161E] border-[#EBE4D6]/25 focus:border-[#F0CC66] text-[#F2ECE1] placeholder-[#F2ECE1]/40'
            }`}
          />
          <button
            type="submit"
            className={`px-5 h-10 border font-mono text-xs font-bold uppercase transition-colors ${
              isCream
                ? 'border-[#2B241C]/65 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]'
                : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] hover:bg-[#F5D97F]'
            }`}
          >
            SEARCH
          </button>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 10. MODULE 7: HABITS WORKSPACE (Habitica RPG + One-Time/Repetitive + Step Goals)
// ============================================================================


export default ResearchWorkspace;
