import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playOpen, playSuccess, playToggle, setAmbientMode, type AmbientMode } from '../utils/sfx';

type ShelfId = 'all' | 'favorites' | 'literature' | 'survival' | 'science' | 'pdfs';

interface ShelfBook {
  id: string;
  title: string;
  category: string;
  shelf: Exclude<ShelfId, 'all' | 'favorites'>;
  color: string;
  heightPx: number;
  widthPx: number;
  isPdf?: boolean;
}

interface LocalPdfEntry { id: string; title: string; blob: Blob }

const SPINE_COLORS = [
  '#1b2338', '#e09153', '#c8a947', '#2f5d62', '#8f3f2c', '#18636d',
  '#b85c38', '#22384f', '#5b427a', '#2d6a4f', '#c96f32', '#1d3557',
];

const EXCLUDED_CATS = new Set(['bible', 'scripture', 'egw', 'devotional', 'commentary']);

function mapCategoryToShelf(cat: string): Exclude<ShelfId, 'all' | 'favorites' | 'pdfs'> {
  const c = cat.toLowerCase();
  if (c.includes('surviv') || c.includes('med') || c.includes('health') || c.includes('repair')) return 'survival';
  if (c.includes('astro') || c.includes('science')) return 'science';
  return 'literature';
}

function openPdfDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('mazzaroth_pdf_library', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('pdfs')) req.result.createObjectStore('pdfs', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function listLocalPdfs(): Promise<LocalPdfEntry[]> {
  try {
    const db = await openPdfDb();
    return await new Promise((resolve) => {
      const req = db.transaction('pdfs', 'readonly').objectStore('pdfs').getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
  } catch { return []; }
}

async function saveLocalPdf(entry: LocalPdfEntry): Promise<void> {
  const db = await openPdfDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('pdfs', 'readwrite');
    tx.objectStore('pdfs').put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export const LibraryWorkspace: React.FC = () => {
  const { theme, lang } = useSuite();
  const isCream = theme === 'cream';
  const [shelf, setShelf] = useState<ShelfId>('all');
  const trLib = {
    en: { all: 'ALL SHELVES', fav: '★ FAVORITES', lit: 'CLASSICS', surv: 'SURVIVAL & MED', sci: 'SCIENCE & SKY', pdf: 'MY PDFs', add: '+ ADD PDF BOOK', filter: 'Filter books...' },
    ja: { all: 'すべての書棚', fav: '★ お気に入り', lit: '古典文学', surv: 'サバイバル', sci: '科学・天文', pdf: 'マイPDF', add: '+ PDFを追加', filter: '書籍を検索...' },
    es: { all: 'ESTANTERÍAS', fav: '★ FAVORITOS', lit: 'CLÁSICOS', surv: 'SUPERVIVENCIA', sci: 'CIENCIA Y CIELO', pdf: 'MIS PDFs', add: '+ AÑADIR PDF', filter: 'Filtrar libros...' },
    fr: { all: 'RAYONS', fav: '★ FAVORIS', lit: 'CLASSIQUES', surv: 'SURVIE & MÉD', sci: 'SCIENCE & CIEL', pdf: 'MES PDFs', add: '+ AJOUTER PDF', filter: 'Filtrer...' },
    pt: { all: 'ESTANTES', fav: '★ FAVORITOS', lit: 'CLÁSSICOS', surv: 'SOBREVIVÊNCIA', sci: 'CIÊNCIA E CÉU', pdf: 'MEUS PDFs', add: '+ ADICIONAR PDF', filter: 'Filtrar livros...' },
  }[lang] || { all: 'ALL SHELVES', fav: '★ FAVORITES', lit: 'CLASSICS', surv: 'SURVIVAL & MED', sci: 'SCIENCE & SKY', pdf: 'MY PDFs', add: '+ ADD PDF BOOK', filter: 'Filter books...' };

  const [search, setSearch] = useState('');
  const [vaultDocs, setVaultDocs] = useState<any[]>([]);
  const [localPdfs, setLocalPdfs] = useState<LocalPdfEntry[]>([]);
  const [favorites, setFavorites] = usePersistedState<Record<string, boolean>>('mazzaroth_athenaeum_favs', {});
  const [bookProgress, setBookProgress] = usePersistedState<Record<string, { idx: number; total: number; page?: number }>>('mazzaroth_athenaeum_progress', {});
  const [indexNotice, setIndexNotice] = useState<string>('');
  const [activeBook, setActiveBook] = useState<ShelfBook | null>(null);
  const [hoveredBook, setHoveredBook] = useState<ShelfBook | null>(null);
  const [activeDocContent, setActiveDocContent] = useState<{ structure: { id: string; title: string; sections: { id: string; title: string; text: string }[] }[] } | null>(null);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [lampAmbient, setLampAmbient] = useState<'off' | 'campfire' | 'rain'>('off');
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [loadingBook, setLoadingBook] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    api.getDocuments().then((docs) => { if (Array.isArray(docs)) setVaultDocs(docs); }).catch(() => {});
    listLocalPdfs().then(setLocalPdfs);
  }, []);

  useEffect(() => () => { if (activePdfUrl) URL.revokeObjectURL(activePdfUrl); }, [activePdfUrl]);

  const books = useMemo<ShelfBook[]>(() => {
    const vaultBooks: ShelfBook[] = vaultDocs
      .filter((d) => !EXCLUDED_CATS.has((d.category || '').toLowerCase()))
      .slice(0, 60)
      .map((d, idx) => ({
        id: d.id,
        title: d.title,
        category: d.category,
        shelf: mapCategoryToShelf(d.category),
        color: SPINE_COLORS[idx % SPINE_COLORS.length],
        heightPx: 200 + ((idx * 19) % 52),
        widthPx: 30 + ((d.title.length * 3 + idx * 5) % 18),
      }));

    const pdfBooks: ShelfBook[] = localPdfs.map((p, idx) => ({
      id: p.id,
      title: p.title,
      category: 'Local PDF',
      shelf: 'pdfs',
      color: SPINE_COLORS[(idx + 4) % SPINE_COLORS.length],
      heightPx: 228 + ((idx * 13) % 24),
      widthPx: 40,
      isPdf: true,
    }));

    return [...pdfBooks, ...vaultBooks];
  }, [vaultDocs, localPdfs]);

  const visibleBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((b) => {
      if (shelf === 'favorites' && !favorites[b.id]) return false;
      if (shelf !== 'all' && shelf !== 'favorites' && b.shelf !== shelf) return false;
      if (q && !b.title.toLowerCase().includes(q) && !b.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [books, shelf, favorites, search]);

  const openBook = async (b: ShelfBook) => {
    playOpen();
    setActiveBook(b);
    setHoveredBook(null);
    const saved = bookProgress[b.id];
    setChapterIdx(saved?.idx || 0);
    setActiveDocContent(null);
    setIndexNotice('');
    if (activePdfUrl) { URL.revokeObjectURL(activePdfUrl); setActivePdfUrl(null); }
    if (b.isPdf) {
      const found = localPdfs.find((p) => p.id === b.id);
      if (found) {
        const pageSuffix = saved?.page && saved.page > 1 ? `#page=${saved.page}` : '';
        setActivePdfUrl(URL.createObjectURL(found.blob) + pageSuffix);
      }
      return;
    }
    setLoadingBook(true);
    try {
      const full = await api.getDocument(b.id);
      setActiveDocContent(full);
      const total = full?.structure?.length || 1;
      setBookProgress((p) => ({ ...p, [b.id]: { idx: saved?.idx || 0, total } }));
    } catch {}
    setLoadingBook(false);
  };

  useEffect(() => {
    if (!activeBook || activeBook.isPdf) return;
    const total = activeDocContent?.structure?.length || 0;
    if (total > 0) {
      setBookProgress((p) => ({ ...p, [activeBook.id]: { idx: chapterIdx, total } }));
    }
  }, [chapterIdx, activeBook, activeDocContent]);

  const indexPdfInNebula = async (b: ShelfBook) => {
    try {
      const res = await fetch('/api/wiki/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: b.title,
          category: 'athenaeum-pdf',
          content: `Personal PDF volume "${b.title}" stored in Athenaeum Offline Library. Open in Athenaeum → MY PDFs to read full pages.`,
        }),
      });
      if (res.ok) {
        playSuccess();
        setIndexNotice('✓ Indexed into Nebula FTS5 Vault!');
      } else {
        setIndexNotice('Indexed locally in Athenaeum.');
      }
    } catch {
      setIndexNotice('Indexed locally in Athenaeum.');
    }
  };

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const entry: LocalPdfEntry = { id: `pdf-${Date.now()}`, title: file.name.replace(/\.pdf$/i, ''), blob: file };
    await saveLocalPdf(entry);
    setLocalPdfs((p) => [entry, ...p]);
    setShelf('pdfs');
    playSuccess();
    e.target.value = '';
  };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';
  const chapters = activeDocContent?.structure || [];
  const activeChapter = chapters[chapterIdx] || null;

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'all', label: trLib.all },
          { id: 'favorites', label: trLib.fav },
          { id: 'literature', label: trLib.lit },
          { id: 'survival', label: trLib.surv },
          { id: 'science', label: trLib.sci },
          { id: 'pdfs', label: trLib.pdf },
        ] as const}
        activeTab={shelf}
        onSelect={(id) => { setShelf(id); setActiveBook(null); }}
        isCream={isCream}
        right={
          <div className="flex items-center gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={trLib.filter} className="px-2.5 py-1 border border-current/25 bg-transparent font-mono text-xs w-40" />
            <input ref={pdfInputRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleUploadPdf} />
            <button onClick={() => pdfInputRef.current?.click()} className="px-3 py-1.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-[10px] font-bold uppercase">
              {trLib.add}
            </button>
          </div>
        }
      />

      {activeBook ? (
        <div className={`flex-1 border flex flex-col min-h-0 overflow-hidden ${cardCls}`}>
          <div className="px-4 py-2.5 border-b border-current/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button onClick={() => setActiveBook(null)} className={`px-3 py-1 border font-mono text-xs font-bold ${btnCls}`}>← SHELF</button>
              <span className="text-sm font-bold truncate">{activeBook.title}</span>
              <span className="font-mono text-[10px] opacity-65">[{activeBook.category}]</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {!activeBook.isPdf && chapters.length > 0 && (
                <>
                  <button
                    onClick={() => { if (chapterIdx > 0) { playClick(); setChapterIdx((i) => i - 1); } }}
                    disabled={chapterIdx <= 0}
                    className={`px-2 py-1 border font-mono text-xs disabled:opacity-30 ${btnCls}`}
                  >
                    ‹
                  </button>
                  <select
                    value={chapterIdx}
                    onChange={(e) => { playClick(); setChapterIdx(Number(e.target.value)); }}
                    className="px-2 py-1 border border-current/25 bg-transparent font-mono text-[11px] max-w-[160px]"
                  >
                    {chapters.map((c, idx) => <option key={c.id} value={idx}>{idx + 1}. {c.title}</option>)}
                  </select>
                  <button
                    onClick={() => { if (chapterIdx + 1 < chapters.length) { playClick(); setChapterIdx((i) => i + 1); } }}
                    disabled={chapterIdx + 1 >= chapters.length}
                    className={`px-2 py-1 border font-mono text-xs disabled:opacity-30 ${btnCls}`}
                  >
                    ›
                  </button>
                </>
              )}
              <select
                value={lampAmbient}
                onChange={(e) => {
                  const m = e.target.value as 'off' | 'campfire' | 'rain';
                  setLampAmbient(m);
                  setAmbientMode(m as AmbientMode);
                }}
                className="px-2 py-1 border border-current/25 bg-transparent font-mono text-[10px] uppercase"
                title="Reading Lamp Ambience"
              >
                <option value="off">LAMP: OFF</option>
                <option value="campfire">LAMP: FIREPLACE</option>
                <option value="rain">LAMP: RAIN</option>
              </select>
              {activeBook.isPdf && (
                <>
                  <label className="flex items-center gap-1 font-mono text-[10px]">
                    <span>PG</span>
                    <input
                      type="number"
                      min={1}
                      value={bookProgress[activeBook.id]?.page || 1}
                      onChange={(e) => {
                        const pg = Math.max(1, Number(e.target.value));
                        setBookProgress((p) => ({ ...p, [activeBook.id]: { idx: pg, total: 100, page: pg } }));
                      }}
                      className="w-12 px-1 py-0.5 border border-current/25 bg-transparent text-center"
                    />
                  </label>
                  <button
                    onClick={() => indexPdfInNebula(activeBook)}
                    className="px-2.5 py-1 border border-[#4ECDC4] text-[#4ECDC4] font-mono text-[10px] font-bold uppercase"
                  >
                    + INDEX IN NEBULA
                  </button>
                  {indexNotice && <span className="font-mono text-[10px] text-[#4ECDC4]">{indexNotice}</span>}
                </>
              )}
              <button
                onClick={() => { playToggle(); setFavorites((p) => ({ ...p, [activeBook.id]: !p[activeBook.id] })); }}
                className={`px-3 py-1 border font-mono text-xs font-bold ${favorites[activeBook.id] ? 'border-[#F0CC66] text-[#F0CC66]' : btnCls}`}
              >
                {favorites[activeBook.id] ? '★' : '☆'}
              </button>
            </div>
          </div>
          {activeBook.isPdf && activePdfUrl ? (
            <iframe title={activeBook.title} src={activePdfUrl} className="w-full flex-1 border-0 bg-white" />
          ) : loadingBook ? (
            <div className="flex-1 flex items-center justify-center font-mono text-xs opacity-70">Opening book…</div>
          ) : activeChapter ? (
            <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-4xl mx-auto w-full">
              <div className="flex items-center justify-between border-b border-current/15 pb-2">
                <h3 className="text-lg font-bold">{activeChapter.title}</h3>
                <span className="font-mono text-[10px] opacity-65">Chapter {chapterIdx + 1} / {chapters.length}</span>
              </div>
              {activeChapter.sections.map((sec) => (
                <div key={sec.id} className="space-y-1.5">
                  <div className="text-sm font-semibold opacity-85">{sec.title}</div>
                  <p className="text-sm leading-relaxed whitespace-pre-line opacity-90">{sec.text}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center font-mono text-xs opacity-65">No chapters found.</div>
          )}
        </div>
      ) : (
        <div className={`flex-1 border p-6 flex flex-col justify-end overflow-x-auto overflow-y-hidden relative ${cardCls}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={5} />
          <div className="text-center mb-auto pt-3 space-y-1">
            <div className="font-mono text-[10px] tracking-[0.25em] uppercase opacity-60">ATHENAEUM · OFFLINE LIBRARY SHELF</div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight">
              {shelf === 'all' ? 'All Volumes' : shelf === 'favorites' ? 'Favorite Books' : shelf === 'pdfs' ? 'Personal PDF Shelf' : shelf.toUpperCase()}
            </h2>
            <div className="font-mono text-[11px] opacity-65">{visibleBooks.length} books on shelf · Hover &amp; click any spine to read</div>
            {hoveredBook && (
              <div className="inline-flex items-center gap-3 mt-2 px-3.5 py-1.5 border border-[var(--mz-accent)] bg-black/20 font-mono text-xs">
                <span className="font-bold">{hoveredBook.title}</span>
                <span className="opacity-70">[{hoveredBook.category}]</span>
              </div>
            )}
          </div>

          <div className="flex items-end gap-1.5 pb-1 pt-8 px-4 min-w-max mx-auto">
            {visibleBooks.map((b) => (
              <div key={b.id} className="group relative flex flex-col items-center">
                <button
                  onClick={() => openBook(b)}
                  onMouseEnter={() => setHoveredBook(b)}
                  onMouseLeave={() => setHoveredBook((cur) => (cur?.id === b.id ? null : cur))}
                  style={{ backgroundColor: b.color, height: `${b.heightPx}px`, width: `${b.widthPx}px` }}
                  className="relative rounded-t-sm shadow-lg border border-white/15 flex flex-col items-center justify-between py-2 px-1 text-white transition-all duration-200 group-hover:-translate-y-4 group-hover:shadow-2xl cursor-pointer"
                >
                  <span className="w-full h-1 border-y border-amber-200/40" />
                  {bookProgress[b.id] && (
                    <span
                      title={`Progress: ${Math.min(100, Math.round(((bookProgress[b.id].idx + 1) / Math.max(1, bookProgress[b.id].total)) * 100))}%`}
                      className="absolute top-0 right-1 w-1.5 h-4 bg-[#F0CC66] shadow-sm rounded-b-[1px]"
                    />
                  )}
                  <span style={{ writingMode: 'vertical-rl' }} className="text-[10px] font-bold tracking-wide truncate max-h-[145px] rotate-180 select-none">
                    {b.title}
                  </span>
                  <span className="w-full flex flex-col items-center gap-1">
                    <span className="text-[9px] opacity-85">{favorites[b.id] ? '★' : b.isPdf ? 'PDF' : ''}</span>
                    <span className="w-full h-1 border-y border-amber-200/40" />
                  </span>
                </button>
              </div>
            ))}
          </div>
          <div className={`h-3 w-full rounded-sm shadow-md ${isCream ? 'bg-[#5c4328]' : 'bg-[#0f0d14] border-t border-white/20'}`} />
        </div>
      )}
    </div>
  );
};

export default LibraryWorkspace;
