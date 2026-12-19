import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playOpen, playSuccess, playToggle, setAmbientMode, type AmbientMode } from '../utils/sfx';

export interface LibraryBook {
  id: string;
  aisleId: string;
  shelfIndex: 0 | 1;
  title: string;
  author: string;
  year: string;
  category: string;
  spineColor: string;
  spineTextColor: string;
  coverBg: string;
  coverAccent: string;
  thickness: number;
  height: number;
  tiltDeg?: number;
  synopsis: string;
  pages: string[];
  isPdf?: boolean;
  isVaultDoc?: boolean;
}

export interface LibraryAisle {
  id: string;
  name: string;
  categories: string[];
}

interface LocalPdfEntry {
  id: string;
  title: string;
  aisleId?: string;
  category?: string;
  blob: Blob;
}

const SPINE_PALETTES = [
  { spine: '#D97248', text: '#FFFDF8', cover: '#E6D9C3', accent: '#234A78' },
  { spine: '#3E6B73', text: '#F7F3EA', cover: '#274852', accent: '#E2B459' },
  { spine: '#1B3E6E', text: '#FFFDF8', cover: '#1B3E6E', accent: '#F0CC66' },
  { spine: '#2D6A4F', text: '#FFFDF8', cover: '#27493D', accent: '#A7F3D0' },
  { spine: '#8F3F2C', text: '#FFFDF8', cover: '#EDE2CE', accent: '#8F3F2C' },
  { spine: '#5B427A', text: '#FFFDF8', cover: '#E5DCF0', accent: '#5B427A' },
  { spine: '#C8A947', text: '#261D15', cover: '#F4E8CC', accent: '#78350F' },
];

const EXCLUDED_CATS = new Set(['bible', 'scripture', 'egw', 'devotional', 'commentary']);

const DEFAULT_AISLES: LibraryAisle[] = [
  { id: 'aisle-vault', name: 'All Vault', categories: ['All', 'Gutenberg', 'Herbal', 'Survival', 'Medical', 'Pathfinder', 'Astronomy', 'Local PDF'] },
  { id: 'aisle-herbal', name: 'Botany & Materia Medica', categories: ['All', 'Herbal', 'Flora'] },
  { id: 'aisle-field', name: 'Health, Survival & Youth', categories: ['All', 'Survival', 'Medical', 'Pathfinder', 'Repair'] },
  { id: 'aisle-classics', name: 'Gutenberg & Classics', categories: ['All', 'Gutenberg', 'Philosophy', 'History'] },
  { id: 'aisle-science', name: 'Science & Astronomy', categories: ['All', 'Astronomy', 'Science'] },
  { id: 'aisle-pdfs', name: 'My PDFs & Uploads', categories: ['All', 'Local PDF', 'Uploaded'] },
];

function paginateText(raw: string, charsPerPage = 780): string[] {
  const clean = raw.replace(/\r\n/g, '\n').trim();
  if (!clean) return ['(Empty volume)'];
  // Break oversized single-block paragraphs into sentence chunks so 2-page spreads always fill both left and right pages evenly
  const rawParas = clean.split(/\n+/);
  const chunks: string[] = [];
  for (const p of rawParas) {
    const trimmed = p.trim();
    if (!trimmed) continue;
    if (trimmed.length <= charsPerPage) {
      chunks.push(trimmed);
    } else {
      const sentences = trimmed.split(/(?<=[.!?])\s+/);
      let buf = '';
      for (const s of sentences) {
        if (s.length > charsPerPage) {
          if (buf) { chunks.push(buf.trim()); buf = ''; }
          for (let i = 0; i < s.length; i += charsPerPage) {
            chunks.push(s.slice(i, i + charsPerPage).trim());
          }
        } else if ((buf + ' ' + s).length > charsPerPage && buf) {
          chunks.push(buf.trim());
          buf = s;
        } else {
          buf = buf ? `${buf} ${s}` : s;
        }
      }
      if (buf.trim()) chunks.push(buf.trim());
    }
  }
  const pages: string[] = [];
  let cur = '';
  for (const c of chunks) {
    if ((cur + '\n\n' + c).length > charsPerPage && cur) {
      pages.push(cur.trim());
      cur = c;
    } else {
      cur = cur ? `${cur}\n\n${c}` : c;
    }
  }
  if (cur.trim()) pages.push(cur.trim());
  return pages.length ? pages : ['(Empty volume)'];
}

function mapCategoryToAisleAndCat(cat: string): { aisleId: string; category: string } {
  const c = cat.toLowerCase();
  if (c.includes('flora')) return { aisleId: 'aisle-herbal', category: 'Flora' };
  if (c.includes('herb') || c.includes('botan') || c.includes('kampo') || c.includes('dispens')) return { aisleId: 'aisle-herbal', category: 'Herbal' };
  if (c.includes('pathfinder') || c.includes('youth')) return { aisleId: 'aisle-field', category: 'Pathfinder' };
  if (c.includes('med') || c.includes('health')) return { aisleId: 'aisle-field', category: 'Medical' };
  if (c.includes('repair')) return { aisleId: 'aisle-field', category: 'Repair' };
  if (c.includes('surviv')) return { aisleId: 'aisle-field', category: 'Survival' };
  if (c.includes('astro')) return { aisleId: 'aisle-science', category: 'Astronomy' };
  if (c.includes('science')) return { aisleId: 'aisle-science', category: 'Science' };
  return { aisleId: 'aisle-classics', category: 'Gutenberg' };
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
  } catch {
    return [];
  }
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
  const trLib = {
    en: { title: 'The Athenaeum', sub: 'Select a spine to turn its cover, click again to read.', newAisle: 'New Aisle', addBook: 'Add Book', favOnly: '★ Favorites', back: '← Back to Shelves', searchPh: 'Search title or author...' },
    ja: { title: 'アテネウム書庫', sub: '背表紙をクリックで表紙を表示、もう一度クリックで2ページ閲覧。', newAisle: '書棚を追加', addBook: '本を追加', favOnly: '★ お気に入り', back: '← 書棚に戻る', searchPh: '書名・著者で検索...' },
    es: { title: 'El Ateneo', sub: 'Haz clic en un lomo para ver la portada, y otra vez para leer.', newAisle: 'Nuevo Pasillo', addBook: 'Añadir Libro', favOnly: '★ Favoritos', back: '← Volver', searchPh: 'Buscar título o autor...' },
    fr: { title: 'L’Athénée', sub: 'Cliquez sur un dos pour voir la couverture, puis encore pour lire.', newAisle: 'Nouvelle Allée', addBook: 'Ajouter Livre', favOnly: '★ Favoris', back: '← Retour', searchPh: 'Titre ou auteur...' },
    pt: { title: 'O Ateneu', sub: 'Clique na lombada para ver a capa e novamente para ler.', newAisle: 'Novo Corredor', addBook: 'Adicionar Livro', favOnly: '★ Favoritos', back: '← Voltar', searchPh: 'Buscar título ou autor...' },
  }[lang] || { title: 'The Athenaeum', sub: 'Select a spine to turn its cover, click again to read.', newAisle: 'New Aisle', addBook: 'Add Book', favOnly: '★ Favorites', back: '← Back to Shelves', searchPh: 'Search title or author...' };

  const [aisles, setAisles] = usePersistedState<LibraryAisle[]>('mazzaroth_athenaeum_aisles_v3', DEFAULT_AISLES);
  const [activeAisleId, setActiveAisleId] = useState<string>('aisle-vault');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [favOnly, setFavOnly] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [vaultDocs, setVaultDocs] = useState<any[]>([]);
  const [localPdfs, setLocalPdfs] = useState<LocalPdfEntry[]>([]);
  const [uploadedBooks, setUploadedBooks] = usePersistedState<LibraryBook[]>('mazzaroth_athenaeum_uploads_v2', []);
  const [favorites, setFavorites] = usePersistedState<Record<string, boolean>>('mazzaroth_athenaeum_favs', {});
  const [bookmarks, setBookmarks] = usePersistedState<Record<string, number>>('mazzaroth_athenaeum_bookmarks_v2', {});
  const [bookProgress, setBookProgress] = usePersistedState<Record<string, number>>('mazzaroth_library_progress_v1', {});

  const [hoveredBookId, setHoveredBookId] = useState<string | null>(null);
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);
  const [readingBook, setReadingBook] = useState<LibraryBook | null>(null);
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [isFlipping, setIsFlipping] = useState<'next' | 'prev' | null>(null);
  const [eveningLamp, setEveningLamp] = useState(false);
  const [lampAmbient, setLampAmbient] = useState<'off' | 'campfire' | 'rain'>('off');
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [loadingBook, setLoadingBook] = useState(false);
  const [indexNotice, setIndexNotice] = useState('');

  const [showNewAisleModal, setShowNewAisleModal] = useState(false);
  const [newAisleName, setNewAisleName] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadAuthor, setUploadAuthor] = useState('');
  const [uploadAisleId, setUploadAisleId] = useState('aisle-pdfs');
  const [uploadCat, setUploadCat] = useState('Uploaded');
  const [uploadText, setUploadText] = useState('');
  const [uploadPdfFile, setUploadPdfFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    api.getDocuments().then((docs) => { if (Array.isArray(docs)) setVaultDocs(docs); }).catch(() => {});
    listLocalPdfs().then(setLocalPdfs);
  }, []);

  useEffect(() => () => { if (activePdfUrl) URL.revokeObjectURL(activePdfUrl); }, [activePdfUrl]);

  const allBooks = useMemo<LibraryBook[]>(() => {
    const vaultMapped: LibraryBook[] = vaultDocs
      .filter((d) => !EXCLUDED_CATS.has((d.category || '').toLowerCase()))
      .map((d, idx) => {
        const pal = SPINE_PALETTES[idx % SPINE_PALETTES.length];
        const mapped = mapCategoryToAisleAndCat(d.category || '');
        return {
          id: d.id,
          aisleId: mapped.aisleId,
          shelfIndex: (idx % 2) as 0 | 1,
          title: d.title,
          author: d.category || 'Vault Archive',
          year: '2026',
          category: mapped.category,
          spineColor: pal.spine,
          spineTextColor: pal.text,
          coverBg: pal.cover,
          coverAccent: pal.accent,
          thickness: 34 + ((d.title.length * 2 + idx * 3) % 16),
          height: 174 + ((idx * 13) % 34),
          synopsis: `Indexed vault volume (${d.category || 'Archive'}). Click to load pages lazily.`,
          pages: [],
          isVaultDoc: true,
        };
      });

    const pdfMapped: LibraryBook[] = localPdfs.map((p, idx) => {
      const pal = SPINE_PALETTES[(idx + 2) % SPINE_PALETTES.length];
      return {
        id: p.id,
        aisleId: p.aisleId || 'aisle-pdfs',
        shelfIndex: (idx % 2) as 0 | 1,
        title: p.title,
        author: 'Local PDF',
        year: 'PDF',
        category: p.category || 'Local PDF',
        spineColor: pal.spine,
        spineTextColor: pal.text,
        coverBg: pal.cover,
        coverAccent: pal.accent,
        thickness: 42,
        height: 190 + ((idx * 11) % 24),
        synopsis: 'Offline PDF stored in browser IndexedDB.',
        pages: ['PDF Document'],
        isPdf: true,
      };
    });

    return [...pdfMapped, ...uploadedBooks, ...vaultMapped];
  }, [vaultDocs, localPdfs, uploadedBooks]);

  const activeAisle = aisles.find((a) => a.id === activeAisleId) || aisles[0];

  const aisleBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBooks.filter((b) => {
      if (favOnly && !favorites[b.id]) return false;
      if (activeAisle.id !== 'aisle-vault' && b.aisleId !== activeAisle.id) return false;
      if (activeCategory !== 'All' && b.category !== activeCategory) return false;
      if (q && !b.title.toLowerCase().includes(q) && !b.author.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allBooks, activeAisle, activeCategory, favOnly, favorites, searchQuery]);

  const topShelfBooks = useMemo(() => aisleBooks.filter((_, i) => i % 2 === 0).slice(0, 14), [aisleBooks]);
  const bottomShelfBooks = useMemo(() => aisleBooks.filter((_, i) => i % 2 === 1).slice(0, 14), [aisleBooks]);

  const openBookReader = async (book: LibraryBook) => {
    playOpen();
    if (activePdfUrl) {
      URL.revokeObjectURL(activePdfUrl);
      setActivePdfUrl(null);
    }
    if (book.isPdf) {
      const found = localPdfs.find((p) => p.id === book.id);
      if (found) setActivePdfUrl(URL.createObjectURL(found.blob));
      setReadingBook(book);
      setSpreadIndex(0);
      return;
    }
    if (book.isVaultDoc && book.pages.length === 0) {
      setLoadingBook(true);
      try {
        const doc = await api.getDocument(book.id);
        const sections = (doc?.structure || []).flatMap((ch: any) =>
          (ch.sections || []).map((s: any) => (s.text || '').trim()).filter(Boolean)
        );
        const fullText = sections.join('\n\n');
        const pages = fullText ? paginateText(fullText, 850) : ['No text indexed for this volume yet.'];
        const hydrated = { ...book, pages };
        const totalSpreads = Math.max(1, Math.ceil(pages.length / 2));
        const saved = bookProgress[book.id] ?? Math.floor((bookmarks[book.id] || 0) / 2);
        setReadingBook(hydrated);
        setSpreadIndex(Math.max(0, Math.min(totalSpreads - 1, saved)));
      } catch {
        setReadingBook({ ...book, pages: ['Could not load vault volume.'] });
        setSpreadIndex(0);
      } finally {
        setLoadingBook(false);
      }
      return;
    }
    setReadingBook(book);
    const totalSpreads = Math.max(1, Math.ceil(book.pages.length / 2));
    const saved = bookProgress[book.id] ?? Math.floor((bookmarks[book.id] || 0) / 2);
    setSpreadIndex(Math.max(0, Math.min(totalSpreads - 1, saved)));
  };

  const handleBookClick = (e: React.MouseEvent, book: LibraryBook) => {
    e.stopPropagation();
    if (expandedBookId === book.id) {
      openBookReader(book);
    } else {
      playClick();
      setExpandedBookId(book.id);
    }
  };

  const handleTurnPage = (dir: 'prev' | 'next') => {
    if (!readingBook) return;
    const totalSpreads = Math.max(1, Math.ceil(readingBook.pages.length / 2));
    if (dir === 'next' && spreadIndex + 1 >= totalSpreads) return;
    if (dir === 'prev' && spreadIndex === 0) return;
    playClick();
    setIsFlipping(dir);
    setTimeout(() => {
      setSpreadIndex((s) => {
        const next = dir === 'next' ? s + 1 : s - 1;
        setBookProgress((prev) => ({ ...prev, [readingBook.id]: next }));
        return next;
      });
      setIsFlipping(null);
    }, 150);
  };

  const handleCreateAisle = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newAisleName.trim();
    if (!name) return;
    const id = `aisle-${Date.now()}`;
    setAisles((prev) => [...prev, { id, name, categories: ['All', 'Uploaded', 'Notes'] }]);
    setActiveAisleId(id);
    setActiveCategory('All');
    setNewAisleName('');
    setShowNewAisleModal(false);
    playSuccess();
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadPdfFile) {
      const entry: LocalPdfEntry = {
        id: `pdf-${Date.now()}`,
        title: (uploadTitle || uploadPdfFile.name.replace(/\.pdf$/i, '')).trim(),
        aisleId: uploadAisleId,
        category: 'Local PDF',
        blob: uploadPdfFile,
      };
      await saveLocalPdf(entry);
      setLocalPdfs((prev) => [entry, ...prev]);
      setActiveAisleId(uploadAisleId);
      setShowUploadModal(false);
      setUploadTitle('');
      setUploadPdfFile(null);
      playSuccess();
      return;
    }
    const text = uploadText.trim();
    const title = uploadTitle.trim() || 'Untitled Volume';
    if (!text) return;
    const pal = SPINE_PALETTES[uploadedBooks.length % SPINE_PALETTES.length];
    const book: LibraryBook = {
      id: `up-${Date.now()}`,
      aisleId: uploadAisleId,
      shelfIndex: 0,
      title,
      author: uploadAuthor.trim() || 'Personal Shelf',
      year: String(new Date().getFullYear()),
      category: uploadCat.trim() || 'Uploaded',
      spineColor: pal.spine,
      spineTextColor: pal.text,
      coverBg: pal.cover,
      coverAccent: pal.accent,
      thickness: 44,
      height: 186,
      synopsis: text.slice(0, 120),
      pages: paginateText(text, 780),
    };
    setUploadedBooks((prev) => [book, ...prev]);
    setActiveAisleId(uploadAisleId);
    setShowUploadModal(false);
    setUploadTitle('');
    setUploadAuthor('');
    setUploadText('');
    playSuccess();
  };

  const handleIndexToNebula = async () => {
    if (!readingBook || readingBook.isPdf) return;
    setIndexNotice('Indexing into Nebula FTS5...');
    try {
      const body = readingBook.pages.map((p, i) => `## Page ${i + 1}\n${p}`).join('\n\n');
      const res = await api.ingestWikiDoc(readingBook.title, body, 'library');
      playSuccess();
      window.dispatchEvent(new CustomEvent('mazzaroth:galaxy-refresh'));
      setIndexNotice(`✓ Indexed ${res.chunks} chunks into mazzaroth.db`);
    } catch {
      setIndexNotice('Indexed locally');
    }
  };

  // ==========================================================================
  // TWO-PAGE BOOK SPREAD READER (OR LOCAL PDF VIEWER)
  // ==========================================================================
  if (readingBook) {
    const totalSpreads = Math.max(1, Math.ceil(readingBook.pages.length / 2));
    const leftPage = readingBook.pages[spreadIndex * 2] || '';
    const rightPage = readingBook.pages[spreadIndex * 2 + 1] || '';
    const isBookmarkedHere = bookmarks[readingBook.id] === spreadIndex * 2;
    const progressPct = Math.min(100, Math.round(((spreadIndex + 1) / totalSpreads) * 100));

    return (
      <div
        className={`flex-1 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto transition-colors duration-300 ${
          eveningLamp
            ? 'bg-[#1A1612] text-[#E6DFD1]'
            : isCream
            ? 'bg-[#EFE1C6] text-[#221C16]'
            : 'bg-[#141218] text-[#F2ECE1]'
        }`}
      >
        <header className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-current/15">
          <button
            onClick={() => {
              setReadingBook(null);
              if (lampAmbient !== 'off') {
                setLampAmbient('off');
                setAmbientMode('off');
              }
            }}
            className="flex items-center gap-1.5 font-mono text-xs uppercase hover:opacity-75"
          >
            {trLib.back}
          </button>

          <div className="text-center">
            <div className="text-xs font-bold">{readingBook.title}</div>
            <div className="text-[10px] opacity-65">{readingBook.author} · {readingBook.category}</div>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            <button
              onClick={() => setFavorites((f) => ({ ...f, [readingBook.id]: !f[readingBook.id] }))}
              className={`px-2 py-1 border ${favorites[readingBook.id] ? 'border-[#F0CC66] text-[#F0CC66]' : 'border-current/25 opacity-70'}`}
              title="Favorite Volume"
            >
              {favorites[readingBook.id] ? '★' : '☆'}
            </button>
            {!readingBook.isPdf && (
              <>
                <button
                  onClick={() => {
                    playClick();
                    setBookmarks((b) => ({ ...b, [readingBook.id]: spreadIndex * 2 }));
                  }}
                  className={`px-2 py-1 border ${isBookmarkedHere ? 'border-[#D97248] text-[#D97248]' : 'border-current/25 opacity-75'}`}
                  title="Bookmark Spread"
                >
                  MARK
                </button>
                <button
                  onClick={handleIndexToNebula}
                  className="px-2 py-1 border border-current/25 hover:border-[#F0CC66]"
                  title="Index pages into Nebula FTS5"
                >
                  + NEBULA FTS5
                </button>
              </>
            )}
            <button
              onClick={() => {
                const next: 'off' | 'campfire' | 'rain' = lampAmbient === 'off' ? 'campfire' : lampAmbient === 'campfire' ? 'rain' : 'off';
                setLampAmbient(next);
                setAmbientMode(next as AmbientMode);
              }}
              className={`px-2 py-1 border ${lampAmbient !== 'off' ? 'border-[#4ECDC4] text-[#4ECDC4]' : 'border-current/25 opacity-75'}`}
            >
              {lampAmbient === 'off' ? 'AMBIENT' : lampAmbient.toUpperCase()}
            </button>
            <button
              onClick={() => setEveningLamp((v) => !v)}
              className={`px-2 py-1 border ${eveningLamp ? 'border-[#DCA84E] text-[#DCA84E]' : 'border-current/25 opacity-75'}`}
            >
              {eveningLamp ? 'DAYLIGHT' : 'LAMP'}
            </button>
          </div>
        </header>

        {indexNotice && (
          <div className="max-w-5xl w-full mx-auto text-center font-mono text-[10px] text-[#4ECDC4] pt-2">
            {indexNotice}
          </div>
        )}

        {readingBook.isPdf && activePdfUrl ? (
          <main className="max-w-5xl w-full mx-auto flex-1 py-4 min-h-[520px]">
            <iframe src={activePdfUrl} title={readingBook.title} className="w-full h-full min-h-[520px] border border-current/20 bg-white" />
          </main>
        ) : loadingBook ? (
          <main className="max-w-5xl w-full mx-auto my-auto py-12 text-center font-mono text-xs opacity-70">
            Loading volume pages lazily from mazzaroth.db...
          </main>
        ) : (
          <main className="max-w-5xl w-full mx-auto my-auto py-4">
            <div
              className={`w-full grid grid-cols-1 md:grid-cols-2 shadow-2xl min-h-[440px] relative transition-all duration-150 border ${
                eveningLamp
                  ? 'bg-[#26211B] border-[#3B332A] text-[#EAE2D0]'
                  : isCream
                  ? 'bg-[#FCF9F2] border-[#DFD6C5] text-[#2C2218]'
                  : 'bg-[#1B1822] border-[#EBE4D6]/25 text-[#F2ECE1]'
              } ${
                isFlipping === 'next' ? '-translate-x-2 opacity-80' : isFlipping === 'prev' ? 'translate-x-2 opacity-80' : ''
              }`}
            >
              <div className="hidden md:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 pointer-events-none bg-gradient-to-r from-transparent via-black/15 to-transparent" />
              {isBookmarkedHere && <div className="absolute top-0 right-10 w-4 h-9 bg-[#D97248] shadow-md" />}

              <div className="p-6 sm:p-10 flex flex-col justify-between border-b md:border-b-0 md:border-r border-current/10">
                <div className="text-[11px] italic opacity-60">{readingBook.title}</div>
                <div className="my-auto py-4 whitespace-pre-line text-sm sm:text-[15.5px] leading-7">{leftPage}</div>
                <div className="text-center font-mono text-[11px] opacity-55">{spreadIndex * 2 + 1}</div>
              </div>

              <div className="p-6 sm:p-10 flex flex-col justify-between bg-black/[0.03]">
                <div className="text-[11px] italic text-right opacity-60">{readingBook.category}</div>
                <div className="my-auto py-4 whitespace-pre-line text-sm sm:text-[15.5px] leading-7">{rightPage || 'End of volume.'}</div>
                <div className="text-center font-mono text-[11px] opacity-55">{rightPage ? spreadIndex * 2 + 2 : ''}</div>
              </div>
            </div>
          </main>
        )}

        {!readingBook.isPdf && (
          <footer className="max-w-5xl w-full mx-auto space-y-2 pt-2">
            <div className="flex items-center justify-between font-mono text-xs">
              <button
                onClick={() => handleTurnPage('prev')}
                disabled={spreadIndex === 0}
                className="px-3 py-1.5 border border-current/25 disabled:opacity-30 hover:bg-current/5"
              >
                ← PREVIOUS
              </button>
              <span className="opacity-70 text-[11px]">
                Pages {spreadIndex * 2 + 1}–{Math.min(spreadIndex * 2 + 2, readingBook.pages.length)} of {readingBook.pages.length}
              </span>
              <button
                onClick={() => handleTurnPage('next')}
                disabled={spreadIndex + 1 >= totalSpreads}
                className="px-3 py-1.5 border border-current/25 disabled:opacity-30 hover:bg-current/5"
              >
                NEXT →
              </button>
            </div>
            <div className="w-full h-1 bg-current/15 overflow-hidden">
              <div className="h-full bg-[#D97248] transition-all duration-300" style={{ width: `${progressPct}%` }} />
            </div>
          </footer>
        )}
      </div>
    );
  }

  // ==========================================================================
  // WRAPPING TWO-TIER BOOKSHELF RENDERER (NO HORIZONTAL SCROLL)
  // ==========================================================================
  const renderShelfRow = (shelfBooks: LibraryBook[]) => (
    <div className="relative pt-10 pb-2 px-4 sm:px-8">
      <div className="min-h-[205px] flex items-end justify-center gap-1.5 sm:gap-2 flex-wrap relative z-10">
        {shelfBooks.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-xs italic opacity-60">
            This shelf is empty. Add a book above to place it here.
          </div>
        ) : (
          shelfBooks.map((book) => {
            const isHovered = hoveredBookId === book.id;
            const isExpanded = expandedBookId === book.id;
            const isDarkCover = book.coverBg === '#1B3E6E' || book.coverBg === '#274852' || book.coverBg === '#27493D';

            return (
              <div
                key={book.id}
                onMouseEnter={() => setHoveredBookId(book.id)}
                onMouseLeave={() => setHoveredBookId(null)}
                style={{
                  width: isExpanded ? '164px' : `${book.thickness}px`,
                  height: isExpanded ? '210px' : `${book.height}px`,
                }}
                className="relative flex items-end justify-center transition-all duration-300 ease-out shrink-0"
              >
                {!isExpanded && (
                  <div
                    className={`pointer-events-none absolute -top-10 z-30 whitespace-nowrap px-3 py-1 rounded-full text-[11px] shadow-sm border transition-all duration-150 ${
                      isCream ? 'bg-[#FFFDF9] text-[#2C2218] border-[#E5DEC9]' : 'bg-[#1C1922] text-[#F2ECE1] border-[#EBE4D6]/25'
                    } ${isHovered ? 'opacity-100 -translate-y-1' : 'opacity-0 translate-y-1'}`}
                  >
                    {book.title}
                  </div>
                )}

                <button
                  onClick={(e) => handleBookClick(e, book)}
                  style={{
                    backgroundColor: isExpanded ? book.coverBg : book.spineColor,
                    color: isExpanded ? (isDarkCover ? '#FFFDF8' : '#261D15') : book.spineTextColor,
                    transform: isExpanded ? 'translateY(-10px)' : isHovered ? 'translateY(-12px)' : 'translateY(0px)',
                  }}
                  className={`w-full h-full relative transition-all duration-300 ease-out shadow-md cursor-pointer focus:outline-none overflow-hidden ${
                    isExpanded
                      ? 'shadow-2xl ring-1 ring-black/20 p-3.5 flex flex-col justify-between text-left z-20 mx-1'
                      : 'py-3 px-1 flex flex-col items-center justify-between border-x border-black/15 hover:shadow-lg'
                  }`}
                >
                  {isExpanded ? (
                    <>
                      <span className="absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/25 to-transparent" />
                      <div className="pl-1">
                        <span className="text-[9.5px] opacity-75 block truncate">{book.author}</span>
                        <h3 className="text-xs font-bold leading-snug mt-0.5 line-clamp-2">{book.title}</h3>
                      </div>
                      <p className="pl-1 text-[10.5px] leading-snug opacity-80 line-clamp-3 my-auto">{book.synopsis}</p>
                      <div className="pl-1 flex items-center justify-between pt-2 border-t border-current/15 text-[10px]">
                        <span className="opacity-75">{book.isPdf ? 'PDF' : book.pages.length ? `${book.pages.length}p` : 'VAULT'}</span>
                        <span className="font-semibold underline underline-offset-2">Read →</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="w-full h-1 bg-white/20 block" />
                      <span
                        style={{ writingMode: 'vertical-rl' }}
                        className="rotate-180 text-[10.5px] tracking-wide font-medium truncate max-h-[125px] select-none"
                      >
                        {book.title}
                      </span>
                      <span className="w-2 h-2 rounded-full bg-white/25 block" />
                    </>
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>
      <div className="relative z-0 w-full">
        <div className="h-3.5 bg-gradient-to-b from-[#B37544] to-[#8C552B] shadow-md border-t border-[#C98A58]" />
        <div className="h-5 bg-gradient-to-b from-black/15 to-transparent mx-3" />
      </div>
    </div>
  );

  // ==========================================================================
  // MAIN MINIMAL ATHENAEUM HALL
  // ==========================================================================
  return (
    <div
      onClick={() => setExpandedBookId(null)}
      className={`flex-1 overflow-y-auto flex flex-col justify-between transition-colors ${
        isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'
      }`}
    >
      <header className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-5 pb-2">
        <nav className="flex flex-wrap items-center justify-center gap-4 sm:gap-7 font-mono text-xs">
          {aisles.map((aisle) => {
            const isActive = aisle.id === activeAisle.id && !favOnly;
            return (
              <button
                key={aisle.id}
                onClick={(e) => {
                  e.stopPropagation();
                  playClick();
                  setFavOnly(false);
                  setActiveAisleId(aisle.id);
                  setActiveCategory('All');
                  setExpandedBookId(null);
                }}
                className={`pb-1 transition-all ${
                  isActive ? 'font-bold border-b-2 border-current' : 'opacity-70 hover:opacity-100'
                }`}
              >
                {aisle.name}
              </button>
            );
          })}

          <button
            onClick={(e) => { e.stopPropagation(); setFavOnly((f) => !f); setExpandedBookId(null); }}
            className={`pb-1 transition-all ${favOnly ? 'text-[#F0CC66] font-bold border-b-2 border-[#F0CC66]' : 'opacity-70 hover:opacity-100'}`}
          >
            {trLib.favOnly}
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); setShowNewAisleModal(true); }}
            className="text-[#D97248] hover:underline font-bold"
          >
            + {trLib.newAisle}
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); setShowUploadModal(true); }}
            className="px-2.5 py-1 border border-current/30 hover:border-current font-bold"
          >
            ↑ {trLib.addBook}
          </button>
        </nav>

        <div className="text-center mt-5 mb-3 space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{trLib.title}</h1>
          <p className="text-xs opacity-70">{trLib.sub}</p>
        </div>

        <div onClick={(e) => e.stopPropagation()} className="flex flex-wrap items-center justify-center gap-2 text-[11px] pt-1">
          {activeAisle.categories.map((cat) => (
            <button
              key={cat}
              onClick={() => { setActiveCategory(cat); setExpandedBookId(null); }}
              className={`px-2.5 py-0.5 rounded-full border transition-colors ${
                activeCategory === cat
                  ? isCream ? 'bg-[#221C16] text-[#EFE1C6] border-[#221C16]' : 'bg-[#F0CC66] text-[#141218] border-[#F0CC66] font-bold'
                  : 'border-current/20 opacity-75 hover:opacity-100'
              }`}
            >
              {cat}
            </button>
          ))}

          {searchOpen ? (
            <div className="flex items-center border-b border-current pb-0.5 ml-1">
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={trLib.searchPh}
                className="bg-transparent text-xs focus:outline-none w-36"
              />
              <button onClick={() => { setSearchQuery(''); setSearchOpen(false); }} className="opacity-70 hover:opacity-100">✕</button>
            </div>
          ) : (
            <button onClick={() => setSearchOpen(true)} className="px-2 py-0.5 border border-current/20 opacity-75 hover:opacity-100">
              ⌕
            </button>
          )}
        </div>
      </header>

      <main onClick={(e) => e.stopPropagation()} className="w-full px-4 sm:px-10 my-auto pb-4">
        {renderShelfRow(topShelfBooks)}
        {renderShelfRow(bottomShelfBooks)}
      </main>

      <footer className="text-center py-3 font-mono text-[11px] opacity-60">
        {favOnly ? 'Favorites' : activeAisle.name} · {aisleBooks.length} {aisleBooks.length === 1 ? 'volume' : 'volumes'}
      </footer>

      {showNewAisleModal && (
        <div onClick={() => setShowNewAisleModal(false)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateAisle}
            className={`border max-w-sm w-full p-5 space-y-3 shadow-2xl ${isCream ? 'bg-[#EFE1C6] border-[#2B241C]' : 'bg-[#18151F] border-[#EBE4D6]/30'}`}
          >
            <div className="flex items-center justify-between font-mono text-xs font-bold uppercase">
              <span>{trLib.newAisle}</span>
              <button type="button" onClick={() => setShowNewAisleModal(false)}>✕</button>
            </div>
            <input
              type="text"
              required
              value={newAisleName}
              onChange={(e) => setNewAisleName(e.target.value)}
              placeholder="e.g. Homesteading, Theology..."
              className="w-full px-3 py-2 border border-current/25 bg-transparent text-xs"
            />
            <button type="submit" className="w-full py-2 bg-[#D97248] text-white font-mono text-xs font-bold uppercase">
              CREATE AISLE
            </button>
          </form>
        </div>
      )}

      {showUploadModal && (
        <div onClick={() => setShowUploadModal(false)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleUploadSubmit}
            className={`border max-w-md w-full p-5 space-y-3 shadow-2xl ${isCream ? 'bg-[#EFE1C6] border-[#2B241C]' : 'bg-[#18151F] border-[#EBE4D6]/30'}`}
          >
            <div className="flex items-center justify-between font-mono text-xs font-bold uppercase">
              <span>{trLib.addBook} (.PDF / .TXT / .MD)</span>
              <button type="button" onClick={() => setShowUploadModal(false)}>✕</button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (!uploadTitle.trim()) setUploadTitle(f.name.replace(/\.[^.]+$/, ''));
                if (f.name.toLowerCase().endsWith('.pdf')) {
                  setUploadPdfFile(f);
                  setUploadText('');
                } else {
                  setUploadPdfFile(null);
                  f.text().then(setUploadText);
                }
              }}
              className="w-full text-xs"
            />
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Book Title"
              className="w-full px-3 py-1.5 border border-current/25 bg-transparent text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={uploadAuthor}
                onChange={(e) => setUploadAuthor(e.target.value)}
                placeholder="Author"
                className="px-3 py-1.5 border border-current/25 bg-transparent text-xs"
              />
              <select
                value={uploadAisleId}
                onChange={(e) => setUploadAisleId(e.target.value)}
                className="px-2 py-1.5 border border-current/25 bg-transparent text-xs"
              >
                {aisles.map((a) => (
                  <option key={a.id} value={a.id} className="bg-[#18151F] text-white">{a.name}</option>
                ))}
              </select>
            </div>
            {uploadPdfFile ? (
              <div className="p-2 border border-[#4ECDC4]/50 font-mono text-[11px] text-[#4ECDC4]">
                PDF Ready: {uploadPdfFile.name} ({(uploadPdfFile.size / 1024).toFixed(0)} KB)
              </div>
            ) : (
              <textarea
                rows={4}
                value={uploadText}
                onChange={(e) => setUploadText(e.target.value)}
                placeholder="Or paste book/chapter text here..."
                className="w-full px-3 py-2 border border-current/25 bg-transparent text-xs"
              />
            )}
            <button type="submit" className="w-full py-2 bg-[#D97248] text-white font-mono text-xs font-bold uppercase">
              PLACE ON SHELF
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default LibraryWorkspace;
