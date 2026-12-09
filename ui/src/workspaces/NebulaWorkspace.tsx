import React, { useState, lazy, Suspense } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';

const DatabaseWorkspace = lazy(() => import('./DatabaseWorkspace'));
const LibrarianWorkspace = lazy(() => import('./LibrarianWorkspace'));
const ResearchWorkspace = lazy(() => import('./ResearchWorkspace'));

const NebulaWorkspace: React.FC<{ initialQuery?: string; initialTab?: 'galaxy' | 'librarian' | 'research' | 'wiki' }> = ({
  initialQuery = '',
  initialTab = 'galaxy',
}) => {
  const { theme } = useSuite();
  const isCream = theme === 'cream';
  const [sub, setSub] = useState<'galaxy' | 'librarian' | 'research' | 'wiki'>(initialTab);
  const [wikiTitle, setWikiTitle] = useState('');
  const [wikiCat, setWikiCat] = useState('wiki');
  const [wikiText, setWikiText] = useState('');
  const [wikiStatus, setWikiStatus] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState(false);

  const handleWikiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wikiTitle.trim() || !wikiText.trim() || ingesting) return;
    setIngesting(true);
    setWikiStatus('Chunking & indexing into mazzaroth.db...');
    try {
      const res = await api.ingestWikiDoc(wikiTitle.trim(), wikiText, wikiCat.trim() || 'wiki');
      setWikiStatus(`✓ Indexed "${res.title}" (${res.chunks} chunks) as ${res.doc_id}`);
      setWikiTitle('');
      setWikiText('');
    } catch (err: any) {
      setWikiStatus(`Error: ${err?.message || 'Ingestion failed'}`);
    } finally {
      setIngesting(false);
    }
  };

  const handleFileDrop = (file: File) => {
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
            ['galaxy', '01 · GALAXY & NEURON'],
            ['librarian', '02 · LIBRARIAN'],
            ['research', '03 · RESEARCH'],
            ['wiki', '04 · DROP-TO-WIKI'],
          ] as const).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setSub(k)}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
                sub === k
                  ? isCream ? 'bg-[#E6C25A]/55 text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <span className="font-mono text-[0.58rem] opacity-70 uppercase tracking-widest">NEBULA · SOVEREIGN KNOWLEDGE CORE</span>
      </div>

      <Suspense fallback={<div className={`flex-1 flex items-center justify-center font-mono text-xs ${isCream ? 'bg-[#EFE1C6] text-[#221C16]/70' : 'bg-[#141218] text-[#F2ECE1]/70'}`}>Loading Nebula module...</div>}>
        {sub === 'galaxy' && <DatabaseWorkspace initialQuery={initialQuery} />}
        {sub === 'librarian' && <LibrarianWorkspace />}
        {sub === 'research' && <ResearchWorkspace />}
        {sub === 'wiki' && (
          <div className={`flex-1 overflow-y-auto p-6 ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
            <form onSubmit={handleWikiSubmit} className={`relative max-w-3xl mx-auto p-6 border space-y-4 ${isCream ? 'border-[#2B241C]/50 bg-[#F3E5C8]/85' : 'border-[#EBE4D6]/25 bg-[#18161E]/90'}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={6} />
              <div>
                <h2 className={`text-lg font-mono font-bold uppercase tracking-wider ${isCream ? 'text-[#221C16]' : 'text-[#F0CC66]'}`}>Drop-to-Wiki Knowledge Builder</h2>
                <p className="text-xs opacity-75 mt-1">Drop a Markdown/Text document or paste notes below. Headings (# / ##) are split into searchable FTS5 wiki sections &amp; Galaxy nodes.</p>
              </div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFileDrop(f);
                }}
                className={`p-4 border border-dashed flex items-center justify-between gap-3 ${
                  isCream ? 'border-[#2B241C]/55 bg-[#EFE1C6]/80' : 'border-[#F0CC66]/45 bg-[#141218]/75'
                }`}
              >
                <span className="font-mono text-xs opacity-75">Drag &amp; drop a .md / .txt file here</span>
                <label className={`px-3 py-1 border font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                  isCream
                    ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]'
                    : 'border-[#F0CC66]/50 bg-[#F0CC66] text-[#141218] hover:bg-[#F5D97F]'
                }`}>
                  Choose File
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
              <textarea
                rows={12}
                value={wikiText}
                onChange={(e) => setWikiText(e.target.value)}
                placeholder="# Section 1&#10;Paste document content here..."
                className={`w-full p-3 border text-sm font-mono focus:outline-none ${
                  isCream
                    ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16] placeholder-[#221C16]/45 focus:border-[#2B241C]'
                    : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1] placeholder-[#F2ECE1]/40 focus:border-[#F0CC66]'
                }`}
              />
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
                  {ingesting ? 'Indexing...' : 'Ingest to Nebula Vault'}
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
