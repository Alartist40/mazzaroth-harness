import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { FormattedAiText } from '../components/FormattedAiText';
import { TtsReadButton } from '../components/VoiceControls';
import { playClick, playToggle } from '../utils/sfx';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

const ResearchWorkspace: React.FC = () => {
  const { sendToAcademy, theme, tr, userTier } = useSuite();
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
  const [resTab, setResTab] = useState<'research' | 'news'>('research');
  const [newsArticles, setNewsArticles] = useState<api.NewsArticle[]>([]);
  const [newsOnline, setNewsOnline] = useState<boolean | null>(null);
  const [newsLoading, setNewsLoading] = useState(false);

  const loadNews = async () => {
    setNewsLoading(true);
    const res = await api.getDiscoverNews();
    setNewsOnline(res.online);
    setNewsArticles(res.articles);
    setNewsLoading(false);
  };

  useEffect(() => {
    if (resTab === 'news' && newsArticles.length === 0 && !newsLoading) {
      loadNews();
    }
  }, [resTab]);

  const summarizeNews = async (art: api.NewsArticle) => {
    playClick();
    setResTab('research');
    const q = `Summarize and discuss this news story: "${art.title}" (${art.source})`;
    setEntries((prev) => [...prev, { q, answer: 'Summarizing article with local AI...', sources: [art.source, art.url] }]);
    try {
      let acc = '';
      await api.askVaultStream(
        `Summarize this news article clearly in 3-4 bullet points and explain why it matters:\nTitle: ${art.title}\nSource: ${art.source}\nSummary: ${art.summary}`,
        {
          model,
          worker: 'synthesizer',
          onToken: (tok) => {
            acc += tok;
            setEntries((prev) => {
              const copy = [...prev];
              copy[copy.length - 1] = { q, answer: acc, sources: [art.source, art.url] };
              return copy;
            });
          },
        }
      );
      if (!acc.trim()) {
        setEntries((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { q, answer: art.summary || 'Article loaded. Start Ollama/llama-server to generate an AI discussion.', sources: [art.source, art.url] };
          return copy;
        });
      }
    } catch {
      setEntries((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { q, answer: art.summary || 'Offline summary fallback.', sources: [art.source, art.url] };
        return copy;
      });
    }
  };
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
      <div className={`w-full ${resTab === 'news' ? 'max-w-7xl px-2' : 'max-w-3xl'} flex-1 flex flex-col min-h-0 overflow-hidden transition-all`}>
        <div className={`flex items-center justify-between pb-3 border-b shrink-0 ${isCream ? 'border-[#2B241C]/40' : 'border-[#EBE4D6]/20'}`}>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 ${isCream ? 'bg-[#9E5B14]' : 'bg-[#80C6F2]'}`} />
            <span className="font-mono text-xs font-bold tracking-wider uppercase">
              {tr('researchHdr')}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5 mr-2 font-mono text-[10px]">
              <button
                onClick={() => { playToggle(); setResTab('research'); }}
                className={`px-2.5 py-1 border font-bold uppercase ${resTab === 'research' ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]' : 'border-current/25 opacity-75'}`}
              >
                RESEARCH
              </button>
              <button
                onClick={() => { playToggle(); setResTab('news'); }}
                className={`px-2.5 py-1 border font-bold uppercase ${resTab === 'news' ? 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218]' : 'border-current/25 opacity-75'}`}
              >
                DISCOVER NEWS
              </button>
            </div>
            <div className={`flex items-center gap-1.5 px-2 py-1 border font-mono text-[0.55rem] ${
              isCream ? 'border-[#2B241C]/45 bg-[#EAD9B7] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#18161E] text-[#F2ECE1]'
            }`}>
              <span className="opacity-65">CTX</span>
              <span className={estTokens > 1600 ? 'text-[#c2410c] font-bold' : isCream ? 'text-[#2F6F4E] font-bold' : 'text-[#6FE0A4] font-bold'}>{estTokens}/2048</span>
            </div>
            <button
              onClick={() => { if (userTier === 'pro') setStrictGrounded((g) => !g); }}
              title={userTier !== 'pro' ? 'Casual Tier: Citation-locked Grounded AI enforced' : 'Strict Grounded Mode: refuses to answer if no local FTS5 citations exist'}
              className={`px-2 py-1 border font-mono text-[0.55rem] uppercase transition-colors ${
                (userTier !== 'pro' || strictGrounded)
                  ? isCream
                    ? 'border-[#2F6F4E]/60 bg-[#2F6F4E]/15 text-[#2F6F4E] font-bold'
                    : 'border-[#6FE0A4]/60 bg-[#6FE0A4]/15 text-[#6FE0A4] font-bold'
                  : isCream
                    ? 'border-[#2B241C]/40 text-[#221C16]/70'
                    : 'border-[#EBE4D6]/20 text-[#F2ECE1]/70'
              }`}
            >
              {(userTier !== 'pro' || strictGrounded) ? tr('strictGrounded') : tr('openMode')}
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

        {resTab === 'news' ? (
          <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1 min-h-0">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="opacity-75 uppercase">
                {newsLoading ? 'Fetching latest stories...' : newsOnline ? `PERPLEXITY-STYLE DISCOVER · ${newsArticles.length} STORIES` : 'OFFLINE — CONNECT TO INTERNET TO REFRESH NEWS'}
              </span>
              <button
                onClick={() => { playClick(); loadNews(); }}
                className="px-2.5 py-1 border border-current/25 uppercase text-[10px] hover:border-[#4ECDC4]"
              >
                ↻ REFRESH
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 auto-rows-[215px] gap-5 pb-4">
              {newsArticles.map((art, idx) => {
                const mod = idx % 5;
                const spanCls =
                  mod === 0
                    ? 'md:col-span-2 md:row-span-2'
                    : mod === 3
                    ? 'md:col-span-2'
                    : '';
                const isHero = mod === 0;
                return (
                <div
                  key={art.id}
                  className={`${spanCls} border flex flex-col justify-between overflow-hidden ${
                    isCream ? 'border-[#2B241C]/40 bg-[#F3E5C8]/90' : 'border-[#EBE4D6]/20 bg-[#18161E]/90'
                  }`}
                >
                  <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                    {art.image_url && (
                      <img
                        src={art.image_url}
                        alt={art.title}
                        loading="lazy"
                        className={`w-full ${isHero ? 'h-56' : 'h-24'} object-cover border-b border-current/15 shrink-0`}
                      />
                    )}
                    <div className="p-4 space-y-1.5 overflow-hidden">
                      <div className="flex items-center justify-between font-mono text-[9px] uppercase opacity-70">
                        <span className="text-[#4ECDC4] font-bold">{art.topic || art.source}</span>
                        <span>{art.published_at.slice(0, 16)}</span>
                      </div>
                      <h4 className={`${isHero ? 'text-base' : 'text-xs'} font-bold leading-snug line-clamp-2`}>{art.title}</h4>
                      {isHero && (
                        <p className="text-xs opacity-75 line-clamp-3 leading-relaxed">{art.summary}</p>
                      )}
                    </div>
                  </div>
                  <div className="px-4 pb-3.5 pt-2 flex gap-2 font-mono text-[10px] shrink-0">
                    <a
                      href={art.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 border border-current/30 uppercase hover:border-[#F0CC66]"
                    >
                      READ ↗
                    </a>
                    <button
                      onClick={() => summarizeNews(art)}
                      className="flex-1 py-1 border border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold uppercase truncate"
                    >
                      ✦ SUMMARIZE &amp; DISCUSS
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        ) : (
        <>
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
              <FormattedAiText text={item.answer} className="text-sm opacity-90 leading-relaxed" />
              <div className="flex flex-wrap gap-2 pt-1">
                <TtsReadButton text={item.answer} label="LISTEN" />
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
                  {savedEntryIdx[idx] ? tr('savedToDb') : tr('saveToDb')}
                </button>
                <button
                  onClick={() => sendToAcademy({ title: item.q, content: item.answer, source: item.sources.join(' · ') })}
                  className={`px-2.5 py-1 border font-mono text-[0.58rem] uppercase transition-colors ${
                    isCream
                      ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16] hover:bg-[#D7C094]'
                      : 'border-[#EBE4D6]/25 text-[#F2ECE1]/80 hover:border-[#80C6F2] hover:text-[#80C6F2]'
                  }`}
                >
                  {tr('studyInAcademy')}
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
            placeholder={tr('askResearch')}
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
            {tr('searchBtn')}
          </button>
        </form>
        </>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 10. MODULE 7: HABITS WORKSPACE (Habitica RPG + One-Time/Repetitive + Step Goals)
// ============================================================================


export default ResearchWorkspace;
