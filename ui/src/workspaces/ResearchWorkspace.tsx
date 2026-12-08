import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { useSuite } from '../context/SuiteContext';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

const ResearchWorkspace: React.FC = () => {
  const { sendToAcademy } = useSuite();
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
    <div className="flex-1 flex flex-col items-center min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff] p-4">
      <div className="w-full max-w-3xl flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-[#241b38] shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#60a5fa]" />
            <span className="font-mono text-xs font-bold tracking-wider text-white uppercase">
              PERPLEXICA LOCAL RESEARCH
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 px-2 py-1 border border-[#2c2244] bg-[#110d1b] font-mono text-[0.55rem]">
              <span className="text-[#988eb0]">CTX</span>
              <span className={estTokens > 1600 ? 'text-[#f87171]' : 'text-[#34d399]'}>{estTokens}/2048</span>
            </div>
            <button
              onClick={() => setStrictGrounded((g) => !g)}
              title="Strict Grounded Mode: refuses to answer if no local FTS5 citations exist"
              className={`px-2 py-1 border font-mono text-[0.55rem] uppercase ${
                strictGrounded
                  ? 'border-[#34d399] bg-[#34d399]/15 text-[#34d399] font-bold'
                  : 'border-[#2c2244] text-[#988eb0]'
              }`}
            >
              {strictGrounded ? 'STRICT GROUNDED ✓' : 'OPEN MODE'}
            </button>
            <ThemedSelect
              value={model}
              onChange={(v) => setModel(v)}
              options={models.map((m) => ({ value: m, label: m }))}
              btnClass="h-7 px-2.5 bg-[#110d1b] border border-[#2c2244] font-mono text-[0.6rem] text-[#facc15] rounded"
              menuClass="bg-[#110d1b] border border-[#34284f] text-[#facc15] font-mono text-[0.65rem] rounded-lg"
              align="right"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1 min-h-0">
          {entries.map((item, idx) => (
            <div key={idx} className="space-y-2.5 border-b border-[#1c152b] pb-4">
              <h3 className="text-base font-bold text-white">{item.q}</h3>
              <div className="flex flex-wrap gap-1.5">
                {item.sources.map((s, sIdx) => (
                  <span
                    key={sIdx}
                    className="px-2.5 py-1 bg-[#110d1b] border border-[#2c2244] font-mono text-[0.58rem] text-[#60a5fa]"
                  >
                    [{sIdx + 1}] {s}
                  </span>
                ))}
              </div>
              <p className="text-sm text-[#d4cceb] leading-relaxed">{item.answer}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => {
                    api.createMemoryNode(item.q, item.answer, ['research', ...item.sources.slice(0, 2)])
                      .then(() => setSavedEntryIdx((p) => ({ ...p, [idx]: true })))
                      .catch(() => {});
                  }}
                  className={`px-2.5 py-1 border font-mono text-[0.58rem] uppercase transition-colors ${
                    savedEntryIdx[idx]
                      ? 'border-[#34d399] bg-[#34d399]/15 text-[#34d399] font-bold'
                      : 'border-[#2c2244] text-[#988eb0] hover:border-[#facc15] hover:text-[#facc15]'
                  }`}
                >
                  {savedEntryIdx[idx] ? 'Saved to mazzaroth.db ✓' : 'Save to Database ↗'}
                </button>
                <button
                  onClick={() => sendToAcademy({ title: item.q, content: item.answer, source: item.sources.join(' · ') })}
                  className="px-2.5 py-1 border border-[#2c2244] text-[#988eb0] hover:border-[#60a5fa] hover:text-[#60a5fa] font-mono text-[0.58rem] uppercase transition-colors"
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
            className="flex-1 h-11 px-4 bg-[#110d1b] border border-[#34284f] focus:border-[#60a5fa] text-sm text-white focus:outline-none"
          />
          <button
            type="submit"
            className="px-5 h-11 bg-[#60a5fa] text-[#0b0812] font-mono text-xs font-bold uppercase"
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
