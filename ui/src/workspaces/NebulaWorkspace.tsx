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

      <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-[#07050c] text-[#988eb0] font-mono text-xs">Loading Nebula module...</div>}>
        {sub === 'galaxy' && <DatabaseWorkspace initialQuery={initialQuery} />}
        {sub === 'librarian' && <LibrarianWorkspace />}
        {sub === 'research' && <ResearchWorkspace />}
        {sub === 'wiki' && (
          <div className={`flex-1 overflow-y-auto p-6 ${isCream ? 'bg-[#fbf5e9] text-[#1e1b18]' : 'bg-[#07050c] text-[#f6f3ff]'}`}>
            <form onSubmit={handleWikiSubmit} className="max-w-3xl mx-auto space-y-4">
              <div>
                <h2 className="text-lg font-mono font-bold uppercase tracking-wider text-[#facc15]">Drop-to-Wiki Knowledge Builder</h2>
                <p className="text-xs opacity-75 mt-1">Drop a Markdown/Text document or paste notes below. Headings (# / ##) are split into searchable FTS5 wiki sections &amp; Galaxy nodes.</p>
              </div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFileDrop(f);
                }}
                className="p-4 rounded-xl border border-dashed border-[#facc15]/50 bg-[#110d1b]/60 flex items-center justify-between gap-3"
              >
                <span className="font-mono text-xs text-[#c4b8e0]">Drag &amp; drop a .md / .txt file here</span>
                <label className="px-3 py-1 rounded-lg bg-[#facc15] text-[#0b0812] font-mono text-[11px] font-bold cursor-pointer">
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
                  className="sm:col-span-2 h-10 px-3 rounded-xl border border-[#2c2244] bg-[#110d1b] text-sm text-white focus:outline-none focus:border-[#facc15]"
                />
                <input
                  value={wikiCat}
                  onChange={(e) => setWikiCat(e.target.value)}
                  placeholder="Category (e.g. survival, theology)"
                  className="h-10 px-3 rounded-xl border border-[#2c2244] bg-[#110d1b] text-sm text-white focus:outline-none focus:border-[#facc15]"
                />
              </div>
              <textarea
                rows={12}
                value={wikiText}
                onChange={(e) => setWikiText(e.target.value)}
                placeholder="# Section 1&#10;Paste document content here..."
                className="w-full p-3 rounded-xl border border-[#2c2244] bg-[#110d1b] text-sm font-mono text-white focus:outline-none focus:border-[#facc15]"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs text-[#34d399]">{wikiStatus || ''}</span>
                <button
                  type="submit"
                  disabled={ingesting}
                  className="px-5 py-2 rounded-xl bg-[#facc15] text-[#0b0812] font-mono text-xs font-bold uppercase disabled:opacity-50"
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
