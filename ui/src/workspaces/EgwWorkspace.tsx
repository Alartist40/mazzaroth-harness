import React, { useState, useEffect, useMemo } from 'react';
import * as api from '../api';

interface EgwBook {
  id: string;
  code: string;
  title: string;
  series: 'conflict' | 'devotional' | 'education';
  year: number;
  chapters: number;
  accent: string;
  summary: string;
  sampleQuote: string;
  bibleRef: string;
}

const EGW_LIBRARY: EgwBook[] = [
  {
    id: 'pp',
    code: 'PP',
    title: 'Patriarchs and Prophets',
    series: 'conflict',
    year: 1890,
    chapters: 73,
    accent: '#f59e0b',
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
    summary: 'Whole-person health, natural remedies, mental peace, home life, and medical missionary service.',
    sampleQuote: 'Pure air, sunlight, abstemiousness, rest, exercise, proper diet, the use of water, trust in divine power—these are the true remedies.',
    bibleRef: '3 John 2 · 1 Corinthians 6:19',
  },
];

const EgwWorkspace: React.FC = () => {
  const [seriesFilter, setSeriesFilter] = useState<'all' | 'conflict' | 'devotional' | 'education'>('all');
  const [selectedId, setSelectedId] = useState<string>('da');
  const [searchQuery, setSearchQuery] = useState('');
  const [vaultHits, setVaultHits] = useState<api.SearchHit[]>([]);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('mazzaroth_egw_notes') || '{}');
    } catch {
      return {};
    }
  });

  const visibleBooks = useMemo(
    () =>
      EGW_LIBRARY.filter((b) => {
        const sOk = seriesFilter === 'all' || b.series === seriesFilter;
        const q = searchQuery.trim().toLowerCase();
        const qOk = !q || b.title.toLowerCase().includes(q) || b.code.toLowerCase().includes(q) || b.summary.toLowerCase().includes(q);
        return sOk && qOk;
      }),
    [seriesFilter, searchQuery],
  );

  const activeBook = useMemo(
    () => EGW_LIBRARY.find((b) => b.id === selectedId) || EGW_LIBRARY[0],
    [selectedId],
  );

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

  const askEgwAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim() || aiLoading) return;
    setAiLoading(true);
    setAiAnswer('');
    try {
      let acc = '';
      await api.askVaultStream(`${activeBook.title}: ${aiQuestion}`, {
        onToken: (tok) => {
          acc += tok;
          setAiAnswer(acc);
        },
      });
      if (!acc) setAiAnswer('Check local archive or ingest EGW volumes into data/mazzaroth.db for full-text citation.');
    } catch {
      setAiAnswer('Local AI offline — use full-text archive search or verify Ollama status.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Left Rail: Book Shelf */}
      <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold text-[#f59e0b]">EGW COLLECTIONS</span>
          <span className="font-mono text-[10px] text-[#8f84ab]">{EGW_LIBRARY.length} VOLUMES</span>
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search EGW books or vault..."
          className="h-8 px-3 bg-[#130e20] border border-[#2c2244] focus:border-[#f59e0b] text-xs text-white placeholder-[#7c7099] focus:outline-none shrink-0"
        />

        <div className="grid grid-cols-4 gap-1 text-[10px] font-mono shrink-0">
          {([['all', 'ALL'], ['conflict', 'CONFLICT'], ['devotional', 'DEVOT'], ['education', 'EDU']] as const).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setSeriesFilter(k)}
              className={`py-1 border transition-colors ${
                seriesFilter === k ? 'border-[#f59e0b] bg-[#f59e0b] text-[#0b0812] font-bold' : 'border-[#241b38] text-[#988eb0]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-0">
          {visibleBooks.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedId(b.id)}
              className={`w-full text-left p-2.5 border transition-colors flex items-center justify-between gap-2 ${
                b.id === activeBook.id ? 'border-[#f59e0b] bg-[#191224]' : 'border-[#241b38] bg-[#100c1a] hover:border-[#3d2f5e]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{b.title}</div>
                <div className="font-mono text-[10px] text-[#8f84ab] mt-0.5">
                  {b.code} · {b.chapters} ch · {b.year}
                </div>
              </div>
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: b.accent }} />
            </button>
          ))}
        </div>
      </aside>

      {/* Center: Reader & Excerpts */}
      <main className="lg:col-span-6 p-5 flex flex-col gap-4 min-h-0 overflow-y-auto">
        <div
          className="rounded-2xl border border-[#2c2244] p-5 relative overflow-hidden shrink-0"
          style={{ background: `linear-gradient(135deg, ${activeBook.accent}26 0%, #110d1b 75%)` }}
        >
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest">
            <span style={{ color: activeBook.accent }}>{activeBook.code} · {activeBook.series} SERIES</span>
            <span className="text-[#988eb0]">{activeBook.chapters} CHAPTERS · {activeBook.year}</span>
          </div>
          <h2 className="text-2xl font-extrabold text-white mt-1.5">{activeBook.title}</h2>
          <p className="text-xs text-[#c4b8e0] mt-2 leading-relaxed">{activeBook.summary}</p>
          <div className="mt-3 inline-block px-2.5 py-1 rounded-full bg-[#0b0812]/80 border border-[#2c2244] font-mono text-[10px] text-[#facc15]">
            Scripture Anchor: {activeBook.bibleRef}
          </div>
        </div>

        <div className="rounded-2xl border border-[#241b38] bg-[#0e0a17] p-5 space-y-2.5">
          <div className="font-mono text-[10px] text-[#f59e0b] uppercase tracking-wider">OPENING EXCERPT</div>
          <blockquote className="text-base font-serif leading-relaxed text-[#f1efe9] italic">
            {activeBook.sampleQuote}
          </blockquote>
        </div>

        {vaultHits.length > 0 && (
          <div className="space-y-2">
            <div className="font-mono text-[10px] text-[#34d399] uppercase">
              LOCAL VAULT FTS5 MATCHES ({vaultHits.length})
            </div>
            {vaultHits.map((h) => (
              <div key={h.chunk_id} className="p-3 rounded-xl border border-[#241b38] bg-[#100c1a] space-y-1">
                <div className="font-mono text-[10px] text-[#facc15]">{h.doc_title} · {h.title_path}</div>
                <p className="text-xs text-[#d4cceb] line-clamp-3">{h.text.slice(0, 240)}</p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={askEgwAi} className="mt-auto flex gap-2 pt-2">
          <input
            type="text"
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder={`Ask local AI about ${activeBook.title}...`}
            className="flex-1 h-9 px-3 bg-[#130e20] border border-[#2c2244] focus:border-[#f59e0b] text-xs text-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="px-4 h-9 bg-[#f59e0b] text-[#0b0812] font-mono text-xs font-bold uppercase"
          >
            {aiLoading ? '...' : 'ASK'}
          </button>
        </form>

        {aiAnswer && (
          <div className="p-3.5 rounded-xl border border-[#f59e0b]/40 bg-[#140f1d] text-xs leading-relaxed text-[#e5def7]">
            {aiAnswer}
          </div>
        )}
      </main>

      {/* Right Rail: Personal Study Notes */}
      <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col gap-2.5 min-h-0 overflow-hidden">
        <div className="font-mono text-xs font-bold text-[#f59e0b] uppercase">READING NOTES · {activeBook.code}</div>
        <textarea
          value={notes[activeBook.id] || ''}
          onChange={(e) => saveNote(e.target.value)}
          placeholder={`Write personal study notes for ${activeBook.title}...`}
          className="flex-1 p-3 bg-[#130e20] border border-[#2c2244] focus:border-[#f59e0b] text-xs text-[#e5def7] leading-relaxed focus:outline-none resize-none"
        />
        <div className="font-mono text-[10px] text-[#7c7099]">Auto-saved locally for offline study.</div>
      </aside>
    </div>
  );
};

export default EgwWorkspace;
