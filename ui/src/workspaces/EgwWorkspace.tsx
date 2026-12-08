import React, { useState, useEffect, useMemo } from 'react';
import * as api from '../api';
import { EditorialShell } from '../components/EditorialShell';
import { useSuite } from '../context/SuiteContext';

interface EgwChapter {
  id: string;
  title: string;
  sections: { id: string; title: string; text: string }[];
}

interface EgwBook {
  id: string;
  docId?: string;
  code: string;
  title: string;
  series: 'conflict' | 'devotional' | 'education';
  year: number;
  chapters: number;
  accent: string;
  coverGrad: string;
  summary: string;
  sampleQuote: string;
  bibleRef: string;
}

const EGW_GRADIENTS = [
  'linear-gradient(155deg, #78350f 0%, #d97706 100%)',
  'linear-gradient(155deg, #0c4a6e 0%, #0284c7 100%)',
  'linear-gradient(155deg, #312e81 0%, #4f46e5 100%)',
  'linear-gradient(155deg, #701a75 0%, #be185d 100%)',
  'linear-gradient(155deg, #064e3b 0%, #059669 100%)',
  'linear-gradient(155deg, #134e4a 0%, #0d9488 100%)',
  'linear-gradient(155deg, #4c1d95 0%, #7c3aed 100%)',
  'linear-gradient(155deg, #7c2d12 0%, #ea580c 100%)',
];

const inferSeries = (title: string): 'conflict' | 'devotional' | 'education' => {
  const t = title.toLowerCase();
  if (/health|diet|food|medical|education|child|home|temperance|hygiene|parent|youth|mind|character|teaching/.test(t)) return 'education';
  if (/patriarchs|prophets|desire|acts|controversy|redemption|story|spirit of prophecy|spiritual gifts|early writings|last day|sanctuary|commentary|sketches/.test(t)) return 'conflict';
  return 'devotional';
};

const makeBookCode = (title: string): string => {
  const words = title.replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/).filter((w) => w && !['the', 'of', 'and', 'to', 'a', 'an', 'in', 'for', 'on'].includes(w.toLowerCase()));
  return (words.slice(0, 3).map((w) => w[0].toUpperCase()).join('') || title.slice(0, 3).toUpperCase());
};

const EGW_LIBRARY: EgwBook[] = [
  {
    id: 'pp',
    code: 'PP',
    title: 'Patriarchs and Prophets',
    series: 'conflict',
    year: 1890,
    chapters: 73,
    accent: '#f59e0b',
    coverGrad: 'linear-gradient(155deg, #78350f 0%, #d97706 100%)',
    summary: 'From the creation and fall through the patriarchs, Exodus, wilderness wanderings, and the reign of King David.',
    sampleQuote: '“God is love.” His nature, His law, is love. It ever has been; it ever will be. “The high and lofty One that inhabiteth eternity,” whose “ways are everlasting,” changeth not.',
    bibleRef: 'Genesis 1 – 1 Chronicles 29',
  },
  {
    id: 'pk',
    code: 'PK',
    title: 'Prophets and Kings',
    series: 'conflict',
    year: 1917,
    chapters: 60,
    accent: '#ea580c',
    coverGrad: 'linear-gradient(155deg, #7c2d12 0%, #ea580c 100%)',
    summary: 'The glory of Solomon, the divided kingdom, the ministry of Elijah, Isaiah, Jeremiah, Daniel, and the restoration.',
    sampleQuote: 'In the annals of human history, the growth of nations, the rise and fall of empires, appear as if dependent on the will and prowess of man; but in the word of God the curtain is drawn aside.',
    bibleRef: '1 Kings 1 – Malachi 4',
  },
  {
    id: 'da',
    code: 'DA',
    title: 'The Desire of Ages',
    series: 'conflict',
    year: 1898,
    chapters: 87,
    accent: '#38bdf8',
    coverGrad: 'linear-gradient(155deg, #0c4a6e 0%, #0284c7 100%)',
    summary: 'The life, teachings, miracles, sacrificial death, and resurrection of Jesus Christ.',
    sampleQuote: 'By coming to dwell with us, Jesus was to reveal God both to men and to angels. He was the Word of God—God’s thought made audible.',
    bibleRef: 'Matthew, Mark, Luke, John',
  },
  {
    id: 'aa',
    code: 'AA',
    title: 'The Acts of the Apostles',
    series: 'conflict',
    year: 1911,
    chapters: 58,
    accent: '#818cf8',
    coverGrad: 'linear-gradient(155deg, #312e81 0%, #4f46e5 100%)',
    summary: 'Pentecost, the early church, Paul’s missionary journeys, and the letters to the churches.',
    sampleQuote: 'The church is God’s appointed agency for the salvation of men. It was organized for service, and its mission is to carry the gospel to the world.',
    bibleRef: 'Acts 1 – Jude',
  },
  {
    id: 'gc',
    code: 'GC',
    title: 'The Great Controversy',
    series: 'conflict',
    year: 1888,
    chapters: 42,
    accent: '#ec4899',
    coverGrad: 'linear-gradient(155deg, #701a75 0%, #be185d 100%)',
    summary: 'From the destruction of Jerusalem through the Reformation, prophetic history, and the earth made new.',
    sampleQuote: 'None but those who have fortified the mind with the truths of the Bible will stand through the last great conflict.',
    bibleRef: 'Daniel & Revelation',
  },
  {
    id: 'sc',
    code: 'SC',
    title: 'Steps to Christ',
    series: 'devotional',
    year: 1892,
    chapters: 13,
    accent: '#34d399',
    coverGrad: 'linear-gradient(155deg, #064e3b 0%, #059669 100%)',
    summary: 'A practical guide to repentance, faith, prayer, growing up into Christ, and rejoicing in the Lord.',
    sampleQuote: 'Nature and revelation alike testify of God’s love. Our Father in heaven is the source of life, of wisdom, and of joy.',
    bibleRef: 'John 3:16 · Psalm 23',
  },
  {
    id: 'mb',
    code: 'MB',
    title: 'Thoughts from the Mount of Blessing',
    series: 'devotional',
    year: 1896,
    chapters: 6,
    accent: '#2dd4bf',
    coverGrad: 'linear-gradient(155deg, #134e4a 0%, #0d9488 100%)',
    summary: 'An exposition of the Sermon on the Mount—the Beatitudes, the Lord’s Prayer, and true righteousness.',
    sampleQuote: 'Christ’s words are spirit and life. As we receive them into the heart, they become a living power in the soul.',
    bibleRef: 'Matthew 5 – 7',
  },
  {
    id: 'col',
    code: 'COL',
    title: 'Christ’s Object Lessons',
    series: 'devotional',
    year: 1900,
    chapters: 29,
    accent: '#facc15',
    coverGrad: 'linear-gradient(155deg, #713f12 0%, #ca8a04 100%)',
    summary: 'Lessons drawn from the parables of Jesus—the Sower, the Mustard Seed, the Pearl, and the Talents.',
    sampleQuote: 'In His teaching from nature, Christ brought truth home to the daily experience of every listener.',
    bibleRef: 'Matthew 13 · Luke 15',
  },
  {
    id: 'ed',
    code: 'ED',
    title: 'Education',
    series: 'education',
    year: 1903,
    chapters: 34,
    accent: '#a78bfa',
    coverGrad: 'linear-gradient(155deg, #4c1d95 0%, #7c3aed 100%)',
    summary: 'True education as the harmonious development of the physical, mental, and spiritual powers.',
    sampleQuote: 'True education means more than the pursual of a certain course of study. It has to do with the whole being, and with the whole period of existence possible to man.',
    bibleRef: 'Proverbs 22:6 · Deuteronomy 6',
  },
  {
    id: 'mh',
    code: 'MH',
    title: 'The Ministry of Healing',
    series: 'education',
    year: 1905,
    chapters: 43,
    accent: '#4ade80',
    coverGrad: 'linear-gradient(155deg, #14532d 0%, #16a34a 100%)',
    summary: 'Whole-person health, natural remedies, mental peace, home life, and medical missionary service.',
    sampleQuote: 'Pure air, sunlight, abstemiousness, rest, exercise, proper diet, the use of water, trust in divine power—these are the true remedies.',
    bibleRef: '3 John 2 · 1 Corinthians 6:19',
  },
];

const EgwWorkspace: React.FC = () => {
  const { theme, tr } = useSuite();
  const isCream = theme === 'cream';
  const [egwView, setEgwView] = useState<'library' | 'reader'>('library');
  const [seriesFilter, setSeriesFilter] = useState<'all' | 'conflict' | 'devotional' | 'education'>('all');
  const [books, setBooks] = useState<EgwBook[]>(EGW_LIBRARY);
  const [selectedId, setSelectedId] = useState<string>('egw-the-desire-of-ages');
  const [searchQuery, setSearchQuery] = useState('');
  const [vaultHits, setVaultHits] = useState<api.SearchHit[]>([]);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const [loadedDocs, setLoadedDocs] = useState<Record<string, EgwChapter[]>>({});
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [notes, setNotes] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('mazzaroth_egw_notes') || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.getDocuments().catch(() => []),
      fetch('/resources/egw-index.json').then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]).then(([docs, idxList]) => {
      if (cancelled) return;
      const egwDocs = (Array.isArray(docs) ? docs : []).filter((d: any) => d.category === 'egw');
      const idxByTitle = new Map<string, any>();
      if (Array.isArray(idxList)) {
        idxList.forEach((it: any) => {
          if (it?.title) idxByTitle.set(String(it.title).toLowerCase(), it);
        });
      }
      if (!egwDocs.length) return;
      const curatedByTitle = new Map(EGW_LIBRARY.map((b) => [b.title.toLowerCase(), b]));
      const merged: EgwBook[] = egwDocs
        .map((d: any, i: number) => {
          const cur = curatedByTitle.get(String(d.title).toLowerCase());
          const idxMeta = idxByTitle.get(String(d.title).toLowerCase());
          return {
            id: d.id,
            docId: d.id,
            code: cur?.code || makeBookCode(d.title),
            title: d.title,
            series: cur?.series || inferSeries(d.title),
            year: cur?.year || 1900,
            chapters: cur?.chapters || 0,
            accent: cur?.accent || '#f59e0b',
            coverGrad: cur?.coverGrad || EGW_GRADIENTS[i % EGW_GRADIENTS.length],
            summary: cur?.summary || idxMeta?.description || 'Ellen G. White offline archive edition.',
            sampleQuote: cur?.sampleQuote || '',
            bibleRef: cur?.bibleRef || 'Scripture Archive',
          };
        })
        .sort((a: EgwBook, b: EgwBook) => a.title.localeCompare(b.title));
      setBooks(merged);
      setSelectedId((prev) => (merged.some((b) => b.id === prev) ? prev : merged[0]?.id || prev));
    });
    return () => { cancelled = true; };
  }, []);

  const visibleBooks = useMemo(
    () =>
      books.filter((b) => {
        const sOk = seriesFilter === 'all' || b.series === seriesFilter;
        const q = searchQuery.trim().toLowerCase();
        const qOk = !q || b.title.toLowerCase().includes(q) || b.code.toLowerCase().includes(q) || b.summary.toLowerCase().includes(q);
        return sOk && qOk;
      }),
    [books, seriesFilter, searchQuery],
  );

  const activeBook = useMemo(
    () => books.find((b) => b.id === selectedId) || books[0],
    [books, selectedId],
  );

  useEffect(() => {
    setChapterIdx(0);
    if (egwView !== 'reader' || !activeBook) return;
    const docKey = activeBook.docId || activeBook.id;
    if (loadedDocs[docKey]) return;
    let cancelled = false;
    setLoadingDoc(true);
    api
      .getDocument(docKey)
      .then((doc) => {
        if (cancelled) return;
        const chapters: EgwChapter[] = Array.isArray(doc?.structure) ? doc.structure : [];
        setLoadedDocs((prev) => ({ ...prev, [docKey]: chapters }));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDoc(false);
      });
    return () => { cancelled = true; };
  }, [egwView, activeBook, loadedDocs]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setVaultHits([]);
      return;
    }
    const t = setTimeout(() => {
      api.searchVault(q, 8).then(setVaultHits).catch(() => setVaultHits([]));
    }, 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const saveNote = (text: string) => {
    const next = { ...notes, [activeBook.id]: text };
    setNotes(next);
    try {
      localStorage.setItem('mazzaroth_egw_notes', JSON.stringify(next));
    } catch {}
  };

  return (
    <EditorialShell
      brandTitle="EGW"
      brandAccent="#f59e0b"
      activeNav={egwView === 'reader' ? 'reader' : seriesFilter}
      onSelectNav={(id) => {
        if (id === 'reader') {
          setEgwView('reader');
        } else {
          setSeriesFilter(id as typeof seriesFilter);
          setEgwView('library');
        }
      }}
      aiContextPrefix={`EGW (${activeBook.title})`}
      aiPlaceholder={`Ask AI about ${activeBook.code}...`}
      navItems={[
        {
          id: 'all',
          label: 'Library',
          icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>,
        },
        {
          id: 'reader',
          label: 'Reader',
          icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
        },
        {
          id: 'conflict',
          label: 'Conflict',
          icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15 8.5 22 9.3 17 14 18.5 21 12 17.5 5.5 21 7 14 2 9.3 9 8.5 12 2"/></svg>,
        },
        {
          id: 'devotional',
          label: 'Devotion',
          icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/></svg>,
        },
        {
          id: 'education',
          label: 'Edu & Health',
          icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>,
        },
      ]}
    >
      {egwView === 'library' ? (
        <div className={`flex-1 flex flex-col p-5 sm:p-6 gap-4 min-h-0 overflow-hidden ${isCream ? 'bg-[#fbf5e9] text-[#1e1b18]' : 'bg-[#07050c] text-[#f6f3ff]'}`}>
          {/* Editorial Category Pills & Search */}
          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {([
                ['all', `${tr('everything')} (${books.length})`],
                ['conflict', 'Conflict Series'],
                ['devotional', 'Devotional'],
                ['education', 'Education & Health'],
              ] as const).map(([k, lbl]) => (
                <button
                  key={k}
                  onClick={() => setSeriesFilter(k)}
                  className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                    seriesFilter === k
                      ? isCream ? 'bg-[#f97316] text-white border-[#1e1b18]' : 'bg-[#f59e0b] text-[#0b0812] border-[#f59e0b]'
                      : isCream ? 'bg-white/80 border-[#1e1b18]/30 hover:border-[#1e1b18]' : 'bg-[#110d1b] border-[#2c2244] text-[#988eb0] hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`${tr('search')} EGW...`}
              className={`h-9 w-56 sm:w-64 px-3.5 rounded-xl border text-xs focus:outline-none ${
                isCream
                  ? 'border-[#1e1b18]/30 bg-white text-[#1e1b18] placeholder-[#6b7280]'
                  : 'border-[#2c2244] bg-[#130e20] text-white placeholder-[#7c7099]'
              }`}
            />
          </div>

          {/* 2:3 Portrait Book Cover Shelf (Images 3 & 4) */}
          <div className="flex-1 overflow-y-auto pr-1 min-h-0">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 pb-6">
              {visibleBooks.map((b) => (
                <article
                  key={b.id}
                  className={`rounded-2xl border p-2.5 flex flex-col gap-2.5 shadow-xs transition-all ${
                    isCream ? 'border-[#1e1b18]/25 hover:border-[#1e1b18] bg-[#fdf9f0]' : 'border-[#241b38] hover:border-[#f59e0b] bg-[#100c1a]'
                  }`}
                >
                  <button
                    onClick={() => {
                      setSelectedId(b.id);
                      setEgwView('reader');
                    }}
                    style={{ background: b.coverGrad }}
                    className="relative w-full aspect-[2/3] rounded-xl overflow-hidden border border-black/20 flex flex-col justify-between p-3 text-left text-white group"
                  >
                    {!failedCovers[b.id] && (
                      <img
                        src={`/assets/egw/covers/${b.id}.jpg`}
                        alt={b.title}
                        onError={() => setFailedCovers((prev) => ({ ...prev, [b.id]: true }))}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30 pointer-events-none" />
                    <span className="relative z-10 px-2 py-0.5 rounded bg-black/45 text-[9px] font-mono uppercase tracking-wider self-start">
                      {b.code} · {b.year}
                    </span>
                    <div className="relative z-10">
                      <div className="text-base font-serif font-extrabold leading-tight line-clamp-3">{b.title}</div>
                      <div className="text-[10px] opacity-80 mt-0.5">{b.chapters > 0 ? `${b.chapters} Chapters` : 'Full Archive'}</div>
                    </div>
                  </button>

                  <p className={`text-[11px] line-clamp-2 leading-snug px-0.5 ${isCream ? 'text-[#4a443c]' : 'text-[#988eb0]'}`}>{b.summary}</p>

                  <button
                    onClick={() => {
                      setSelectedId(b.id);
                      setEgwView('reader');
                    }}
                    className={`mt-auto w-full py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                      isCream ? 'bg-[#f97316] hover:bg-[#ea580c] text-white border-[#1e1b18]' : 'bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0b0812] border-[#f59e0b]'
                    }`}
                  >
                    {tr('readBook')}
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>
      ) : (() => {
        const docChapters = loadedDocs[activeBook.docId || activeBook.id] || [];
        const currentCh = docChapters[chapterIdx];
        return (
        <div className={`flex-1 flex flex-col p-5 sm:p-6 gap-4 min-h-0 overflow-y-auto ${isCream ? 'bg-[#fbf5e9] text-[#1e1b18]' : 'bg-[#07050c] text-[#f6f3ff]'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <button
              onClick={() => setEgwView('library')}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold ${
                isCream ? 'border-[#1e1b18] bg-[#fdf9f0] hover:bg-[#f5ebd6]' : 'border-[#2c2244] bg-[#110d1b] hover:border-[#f59e0b] text-white'
              }`}
            >
              ← {tr('back')}
            </button>

            {docChapters.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  disabled={chapterIdx <= 0}
                  onClick={() => setChapterIdx((i) => Math.max(0, i - 1))}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold disabled:opacity-40 ${
                    isCream ? 'border-[#1e1b18]/30 bg-white' : 'border-[#2c2244] bg-[#110d1b] text-white'
                  }`}
                >
                  ← Prev
                </button>
                <select
                  value={chapterIdx}
                  onChange={(e) => setChapterIdx(Number(e.target.value))}
                  className={`max-w-[260px] px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                    isCream ? 'border-[#1e1b18]/30 bg-white text-[#1e1b18]' : 'border-[#2c2244] bg-[#110d1b] text-white'
                  }`}
                >
                  {docChapters.map((ch, idx) => (
                    <option key={ch.id || idx} value={idx}>
                      {idx + 1}. {ch.title}
                    </option>
                  ))}
                </select>
                <button
                  disabled={chapterIdx >= docChapters.length - 1}
                  onClick={() => setChapterIdx((i) => Math.min(docChapters.length - 1, i + 1))}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold disabled:opacity-40 ${
                    isCream ? 'border-[#1e1b18]/30 bg-white' : 'border-[#2c2244] bg-[#110d1b] text-white'
                  }`}
                >
                  Next →
                </button>
              </div>
            )}

            <span className="px-3 py-1 rounded-full bg-[#facc15] border border-[#1e1b18] text-[#1e1b18] font-mono text-[10px] font-bold">
              {docChapters.length > 0 ? `${docChapters.length} Chapters` : activeBook.bibleRef}
            </span>
          </div>

          <div
            className="rounded-2xl border border-[#1e1b18] p-6 text-white relative overflow-hidden shrink-0"
            style={{ background: activeBook.coverGrad }}
          >
            <div className="font-mono text-[10px] uppercase tracking-widest opacity-85">
              {activeBook.code} · {activeBook.series} SERIES · {docChapters.length || activeBook.chapters} CHAPTERS
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-extrabold mt-1">{activeBook.title}</h2>
            <p className="text-xs sm:text-sm opacity-90 mt-2 leading-relaxed max-w-3xl">{activeBook.summary}</p>
          </div>

          {loadingDoc && docChapters.length === 0 ? (
            <div className={`rounded-2xl border p-8 text-center text-sm font-mono ${isCream ? 'border-[#1e1b18]/20 bg-[#fdf9f0]' : 'border-[#241b38] bg-[#100c1a] text-[#988eb0]'}`}>
              Loading full book from SQLite archive...
            </div>
          ) : currentCh ? (
            <article className={`rounded-2xl border p-6 sm:p-8 space-y-5 ${isCream ? 'border-[#1e1b18]/25 bg-[#fdf9f0] text-[#1e1b18]' : 'border-[#241b38] bg-[#100c1a] text-[#ede8f8]'}`}>
              <div className="border-b border-current/15 pb-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#f59e0b]">
                  Chapter {chapterIdx + 1} of {docChapters.length}
                </div>
                <h3 className="text-xl sm:text-2xl font-serif font-bold mt-1">{currentCh.title}</h3>
              </div>
              <div className="space-y-4">
                {currentCh.sections.map((sec, sIdx) => (
                  <div key={sec.id || sIdx} className="space-y-2.5">
                    {sec.title && sec.title !== currentCh.title && (
                      <h4 className="text-sm font-bold text-[#f59e0b] pt-2">{sec.title}</h4>
                    )}
                    {sec.text.split(/\n{2,}/).map((para, pIdx) => (
                      <p key={pIdx} className="text-base font-serif leading-relaxed opacity-95">
                        {para.trim()}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </article>
          ) : activeBook.sampleQuote ? (
            <div className="rounded-2xl border border-[#1e1b18]/25 bg-[#fdf9f0] p-6 space-y-2.5">
              <div className="font-mono text-[10px] font-bold text-[#c2410c] uppercase tracking-wider">OPENING EXCERPT</div>
              <blockquote className="text-lg font-serif leading-relaxed text-[#1e1b18] italic">
                {activeBook.sampleQuote}
              </blockquote>
            </div>
          ) : null}

          {vaultHits.length > 0 && (
            <div className="space-y-2">
              <div className="font-mono text-[10px] font-bold text-[#059669] uppercase">
                LOCAL VAULT FTS5 MATCHES ({vaultHits.length})
              </div>
              {vaultHits.map((h) => (
                <div key={h.chunk_id} className="p-3 rounded-xl border border-[#1e1b18]/20 bg-white space-y-1">
                  <div className="font-mono text-[10px] text-[#c2410c]">{h.doc_title} · {h.title_path}</div>
                  <p className="text-xs text-[#1e1b18] line-clamp-3">{h.text.slice(0, 240)}</p>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-[#1e1b18]/25 bg-[#fdf9f0] p-4 space-y-2 mt-auto">
            <div className="font-mono text-[10px] font-bold text-[#1e1b18] uppercase">STUDY NOTES · {activeBook.code}</div>
            <textarea
              rows={3}
              value={notes[activeBook.id] || ''}
              onChange={(e) => saveNote(e.target.value)}
              placeholder={`Write personal study notes for ${activeBook.title}...`}
              className="w-full p-2.5 rounded-xl bg-white border border-[#1e1b18]/25 text-xs text-[#1e1b18] leading-relaxed focus:outline-none resize-none"
            />
          </div>
        </div>
        );
      })()}
    </EditorialShell>
  );
};

export default EgwWorkspace;
