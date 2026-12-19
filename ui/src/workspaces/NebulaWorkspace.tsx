import React, { useState, lazy, Suspense } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { awardHabitsXp, recordMasterySeal } from '../utils/habitsReward';
import { playStarHop, playSuccess } from '../utils/sfx';

const DatabaseWorkspace = lazy(() => import('./DatabaseWorkspace'));
const LibrarianWorkspace = lazy(() => import('./LibrarianWorkspace'));
const ResearchWorkspace = lazy(() => import('./ResearchWorkspace'));
const LibraryWorkspace = lazy(() => import('./LibraryWorkspace'));

const NebulaWorkspace: React.FC<{ initialQuery?: string; initialTab?: 'galaxy' | 'librarian' | 'research' | 'wiki' | 'library' }> = ({
  initialQuery = '',
  initialTab = 'galaxy',
}) => {
  const { theme, tr, lang } = useSuite();
  const libTabLabel =
    lang === 'ja' ? '05 · アテナイオン書庫'
    : lang === 'es' ? '05 · BIBLIOTECA ATENEO'
    : lang === 'fr' ? '05 · BIBLIOTHÈQUE ATHÉNÉE'
    : lang === 'pt' ? '05 · BIBLIOTECA ATENEU'
    : '05 · ATHENAEUM LIBRARY';
  const isCream = theme === 'cream';
  const [sub, setSub] = useState<'galaxy' | 'librarian' | 'research' | 'wiki' | 'library'>(initialTab);
  const [wikiTitle, setWikiTitle] = useState('');
  const [wikiCat, setWikiCat] = useState('wiki');
  const [wikiText, setWikiText] = useState('');
  const [wikiStatus, setWikiStatus] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState(false);
  const [particleBurst, setParticleBurst] = useState(false);

  const triggerBurst = () => {
    setParticleBurst(true);
    playStarHop(2);
    setTimeout(() => setParticleBurst(false), 1400);
  };

  const handleWikiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wikiTitle.trim() || !wikiText.trim() || ingesting) return;
    setIngesting(true);
    setWikiStatus('Chunking & indexing into mazzaroth.db...');
    triggerBurst();
    try {
      const res = await api.ingestWikiDoc(wikiTitle.trim(), wikiText, wikiCat.trim() || 'wiki');
      playSuccess();
      recordMasterySeal('nebula', 'drop_wiki', 'Drop-to-Wiki Ingestor');
      awardHabitsXp(15, 5, `Drop-to-Wiki: ${res.title}`);
      window.dispatchEvent(new CustomEvent('mazzaroth:galaxy-refresh'));
      setWikiStatus(`✓ Indexed "${res.title}" (${res.chunks} chunks) as ${res.doc_id} — Galaxy updated`);
      setWikiTitle('');
      setWikiText('');
    } catch (err: any) {
      setWikiStatus(`Error: ${err?.message || 'Ingestion failed'}`);
    } finally {
      setIngesting(false);
    }
  };

  const handleFileDrop = (file: File) => {
    triggerBurst();
    const reader = new FileReader();
    reader.onload = () => {
      if (!wikiTitle.trim()) setWikiTitle(file.name.replace(/\.[^.]+$/, ''));
      setWikiText(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className={`px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${isCream ? 'bg-[#EAD9B7]/90 border-[#2B241C]/45 text-[#221C16]' : 'bg-[#18151F]/92 border-[#EBE4D6]/20 text-[#F2ECE1]'}`}>
        <div className={`relative inline-flex border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE0BF]/80' : 'border-[#EBE4D6]/25 bg-[#1C1922]'}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          {([
            ['galaxy', tr('nebulaTab1')],
            ['librarian', tr('nebulaTab2')],
            ['research', tr('nebulaTab3')],
            ['wiki', tr('nebulaTab4')],
            ['library', libTabLabel],
          ] as const).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setSub(k)}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors inline-flex items-center gap-1.5 ${
                sub === k
                  ? isCream ? 'bg-[#E6C25A]/55 text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span>{lbl}</span>
              {(k === 'wiki' || k === 'library') && (
                <span className={`px-1 py-[1px] text-[8px] border font-mono uppercase tracking-wider ${sub === k ? 'border-current/40 opacity-85' : 'border-amber-400/50 text-amber-300'}`}>
                  TRIAL
                </span>
              )}
            </button>
          ))}
        </div>
        <span className="font-mono text-[0.58rem] opacity-70 uppercase tracking-widest">{tr('nebulaSub')}</span>
      </div>

      <Suspense fallback={<div className={`flex-1 flex items-center justify-center font-mono text-xs ${isCream ? 'bg-[#EFE1C6] text-[#221C16]/70' : 'bg-[#141218] text-[#F2ECE1]/70'}`}>Loading Nebula module...</div>}>
        {sub === 'galaxy' && <DatabaseWorkspace initialQuery={initialQuery} />}
        {sub === 'librarian' && <LibrarianWorkspace />}
        {sub === 'research' && <ResearchWorkspace />}
        {sub === 'library' && <LibraryWorkspace />}
        {sub === 'wiki' && (
          <div className={`flex-1 overflow-y-auto p-6 ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
            <form onSubmit={handleWikiSubmit} className={`relative max-w-3xl mx-auto p-6 border space-y-4 ${isCream ? 'border-[#2B241C]/50 bg-[#F3E5C8]/85' : 'border-[#EBE4D6]/25 bg-[#18161E]/90'}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={6} />
              <div>
                <h2 className={`text-lg font-mono font-bold uppercase tracking-wider ${isCream ? 'text-[#221C16]' : 'text-[#F0CC66]'}`}>{tr('wikiTitle')}</h2>
                <p className="text-xs opacity-75 mt-1">{tr('wikiDesc')}</p>
              </div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFileDrop(f);
                }}
                className={`relative overflow-hidden p-4 border border-dashed flex items-center justify-between gap-3 ${
                  isCream ? 'border-[#2B241C]/55 bg-[#EFE1C6]/80' : 'border-[#F0CC66]/45 bg-[#141218]/75'
                }`}
              >
                {particleBurst && (
                  <svg viewBox="0 0 320 40" className="pointer-events-none absolute inset-0 w-full h-full opacity-90">
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                      <circle key={i} cy={8 + ((i * 7) % 24)} r={2.4} fill={i % 2 === 0 ? '#F0CC66' : '#4ECDC4'}>
                        <animate attributeName="cx" from="10" to="310" dur={`${0.55 + i * 0.11}s`} repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0;1;0" dur={`${0.55 + i * 0.11}s`} repeatCount="indefinite" />
                      </circle>
                    ))}
                  </svg>
                )}
                <span className="font-mono text-xs opacity-75">{tr('wikiDrop')}</span>
                <label className={`px-3 py-1 border font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                  isCream
                    ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]'
                    : 'border-[#F0CC66]/50 bg-[#F0CC66] text-[#141218] hover:bg-[#F5D97F]'
                }`}>
                  {tr('wikiChoose')}
                  <input
                    type="file"
                    accept=".md,.txt,.json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileDrop(f);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    setWikiStatus('Scanning data/inbox/...');
                    try {
                      const r = await fetch('/api/wiki/inbox', { method: 'POST' });
                      const d = await r.json();
                      window.dispatchEvent(new CustomEvent('mazzaroth:galaxy-refresh'));
                      setWikiStatus(`✓ Inbox scan complete: ${d.ingested || 0} file(s) ingested`);
                    } catch {
                      setWikiStatus('Inbox scan failed');
                    }
                  }}
                  className={`px-3 py-1 border font-mono text-[11px] font-bold uppercase transition-colors ${
                    isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#4ECDC4]/50 text-[#4ECDC4] hover:bg-[#4ECDC4]/15'
                  }`}
                >
                  SCAN DATA/INBOX
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={wikiTitle}
                  onChange={(e) => setWikiTitle(e.target.value)}
                  placeholder="Wiki Article Title..."
                  className={`sm:col-span-2 h-10 px-3 border text-sm focus:outline-none ${
                    isCream
                      ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16] placeholder-[#221C16]/45 focus:border-[#2B241C]'
                      : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1] placeholder-[#F2ECE1]/40 focus:border-[#F0CC66]'
                  }`}
                />
                <input
                  value={wikiCat}
                  onChange={(e) => setWikiCat(e.target.value)}
                  placeholder="Category (e.g. survival, theology)"
                  className={`h-10 px-3 border text-sm focus:outline-none ${
                    isCream
                      ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16] placeholder-[#221C16]/45 focus:border-[#2B241C]'
                      : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1] placeholder-[#F2ECE1]/40 focus:border-[#F0CC66]'
                  }`}
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] opacity-60 uppercase mr-1">TAG:</span>
                {['wiki', 'scripture', 'science', 'survival', 'medical', 'pathfinders'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setWikiCat(tag)}
                    className={`px-2 py-0.5 border font-mono text-[10px] uppercase transition-colors ${
                      wikiCat === tag
                        ? isCream ? 'border-[#2B241C] bg-[#E6C25A]/55 text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66]/15 text-[#F0CC66]'
                        : isCream ? 'border-[#2B241C]/25 opacity-70 hover:opacity-100' : 'border-[#EBE4D6]/20 opacity-70 hover:opacity-100'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <textarea
                rows={10}
                value={wikiText}
                onChange={(e) => setWikiText(e.target.value)}
                placeholder="# Section 1&#10;Paste document content here..."
                className={`w-full p-3 border text-sm font-mono focus:outline-none ${
                  isCream
                    ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16] placeholder-[#221C16]/45 focus:border-[#2B241C]'
                    : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1] placeholder-[#F2ECE1]/40 focus:border-[#F0CC66]'
                }`}
              />
              {wikiText.trim().length > 0 && (() => {
                const words = wikiText.trim().split(/\s+/).length;
                const headings = wikiText.split('\n').filter((l) => /^#{1,3}\s+/.test(l.trim())).length;
                const estChunks = Math.max(1, headings || Math.ceil(wikiText.length / 1200));
                const alpha = (wikiText.match(/[a-zA-Z\u3040-\u30ff\u4e00-\u9faf]/g) || []).length;
                const clean = alpha / Math.max(1, wikiText.length) >= 0.22;
                return (
                  <div className={`px-3 py-1.5 border font-mono text-[10px] flex flex-wrap items-center justify-between gap-2 ${
                    isCream ? 'border-[#2B241C]/30 bg-[#EFE1C6]/70 text-[#221C16]' : 'border-[#EBE4D6]/15 bg-[#141218] text-[#D8D0E4]'
                  }`}>
                    <span>PREVIEW: {words} WORDS · {headings} HEADINGS · ~{estChunks} GALAXY CHUNKS</span>
                    <span className={clean ? 'text-emerald-400' : 'text-amber-400'}>
                      {clean ? 'TEXT QUALITY: CLEAN ✓' : 'TEXT QUALITY: LOW ALPHA / GARBLED ⚠'}
                    </span>
                  </div>
                );
              })()}
              <div className="flex items-center justify-between gap-3">
                <span className={`font-mono text-xs ${isCream ? 'text-[#2F6F4E]' : 'text-[#6FE0A4]'}`}>{wikiStatus || ''}</span>
                <button
                  type="submit"
                  disabled={ingesting}
                  className={`px-5 py-2 border font-mono text-xs font-bold uppercase disabled:opacity-50 transition-colors ${
                    isCream
                      ? 'border-[#2B241C]/65 bg-[#E6C25A]/60 text-[#221C16] hover:bg-[#E6C25A]/80'
                      : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] hover:bg-[#F5D97F]'
                  }`}
                >
                  {ingesting ? `${tr('loading')}...` : tr('wikiIngest')}
                </button>
              </div>
            </form>
          </div>
        )}
      </Suspense>
    </div>
  );
};

export default NebulaWorkspace;
