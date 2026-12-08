import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as api from '../api';
import { WORLD_PLACES } from '../data/worldPlaces';

export interface CommandTarget {
  moduleId: string;
  query?: string;
  bibleRef?: { book: string; chapter: number; verse?: number };
  mapPlaceId?: string;
  constellation?: string;
}

const APPS = [
  { id: 'database', name: 'Database', desc: '3D Galaxy & Neuron Knowledge Graph' },
  { id: 'constellations', name: 'Constellations', desc: 'Celestial Dome, Time Scrubber & Planets' },
  { id: 'maps', name: 'Maps', desc: 'Offline 3D Globe, Countries & Street Packs' },
  { id: 'bible', name: 'Bible', desc: '66-Book Interleaved Reader, Devotionals & Poster Studio' },
  { id: 'librarian', name: 'Librarian', desc: 'Local AI Agents & Deep Archive Recall' },
  { id: 'academy', name: 'Academy', desc: 'SourceBook Study Briefings & Flashcards' },
  { id: 'research', name: 'Research', desc: 'Grounded Local Synthesis Chat' },
  { id: 'habits', name: 'Habits', desc: 'RPG Progression, Streaks & XP' },
  { id: 'datascience', name: 'Datascience', desc: 'Bible Cross-Reference Chord Graph & Telemetry' },
  { id: 'egw', name: 'EGW', desc: 'Conflict of the Ages, Devotional & Health Library' },
  { id: 'jym', name: 'JYM', desc: 'Junior Youth Ministry Classes, Honors & Curriculum' },
];

const QUICK_CONSTELLATIONS = [
  'Orion', 'Ursa Major', 'Ursa Minor', 'Cassiopeia', 'Cygnus', 'Scorpius', 'Crux', 'Pleiades',
  'Leo', 'Taurus', 'Gemini', 'Aquila', 'Lyra', 'Perseus', 'Andromeda', 'Pegasus', 'Draco', 'Sagittarius',
  'Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune',
];

const BIBLE_BOOKS_SHORT = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah',
  'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah',
  'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah',
  'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
  'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians',
  'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians',
  '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter',
  '1 John', '2 John', '3 John', 'Jude', 'Revelation',
];

export const CommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate: (target: CommandTarget) => void;
}> = ({ open, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [vaultHits, setVaultHits] = useState<api.SearchHit[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setVaultHits([]);
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) {
      setVaultHits([]);
      return;
    }
    const timer = setTimeout(() => {
      api.searchVault(q, 5).then(setVaultHits).catch(() => setVaultHits([]));
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open]);

  const items = useMemo(() => {
    const q = query.trim();
    const ql = q.toLowerCase();
    const out: { key: string; badge: string; color: string; title: string; subtitle: string; target: CommandTarget }[] = [];

    // 1. Direct Bible verse parser e.g. "Psalms 23:1" or "John 3:16"
    const refMatch = q.match(/^([1-3]?\s*[a-zA-Z]+(?:\s+[a-zA-Z]+)*)\s+(\d+)(?::(\d+))?$/);
    if (refMatch) {
      const bookQuery = refMatch[1].trim().toLowerCase();
      const matchedBook = BIBLE_BOOKS_SHORT.find((b) => b.toLowerCase().startsWith(bookQuery));
      if (matchedBook) {
        const ch = Math.max(1, parseInt(refMatch[2], 10));
        const vs = refMatch[3] ? Math.max(1, parseInt(refMatch[3], 10)) : 1;
        out.push({
          key: `ref-${matchedBook}-${ch}-${vs}`,
          badge: 'BIBLE',
          color: '#facc15',
          title: `${matchedBook} ${ch}:${vs}`,
          subtitle: 'Jump directly to chapter & scroll to verse',
          target: { moduleId: 'bible', bibleRef: { book: matchedBook, chapter: ch, verse: vs } },
        });
      }
    }

    // 2. Apps
    APPS.filter((a) => !ql || a.name.toLowerCase().includes(ql) || a.desc.toLowerCase().includes(ql))
      .slice(0, ql ? 4 : 9)
      .forEach((a) => {
        out.push({
          key: `app-${a.id}`,
          badge: 'APP',
          color: '#c084fc',
          title: a.name,
          subtitle: a.desc,
          target: { moduleId: a.id },
        });
      });

    if (ql.length >= 2) {
      // 3. Bible books
      BIBLE_BOOKS_SHORT.filter((b) => b.toLowerCase().includes(ql))
        .slice(0, 3)
        .forEach((b) => {
          out.push({
            key: `book-${b}`,
            badge: 'BIBLE',
            color: '#facc15',
            title: b,
            subtitle: 'Open full-chapter parallel reader',
            target: { moduleId: 'bible', bibleRef: { book: b, chapter: 1, verse: 1 } },
          });
        });

      // 4. Countries & Japan cities
      WORLD_PLACES.filter((p) => p.name.toLowerCase().includes(ql) || p.country.toLowerCase().includes(ql))
        .slice(0, 5)
        .forEach((p) => {
          out.push({
            key: `map-${p.id}`,
            badge: p.kind === 'city' ? 'CITY' : 'COUNTRY',
            color: '#34d399',
            title: p.name,
            subtitle: `${p.country} · ${p.lat.toFixed(2)}°, ${p.lon.toFixed(2)}°`,
            target: { moduleId: 'maps', mapPlaceId: p.id },
          });
        });

      // 5. Constellations & Planets
      QUICK_CONSTELLATIONS.filter((c) => c.toLowerCase().includes(ql))
        .slice(0, 3)
        .forEach((c) => {
          out.push({
            key: `sky-${c}`,
            badge: 'SKY',
            color: '#38bdf8',
            title: c,
            subtitle: 'Locate in Celestial Planisphere / Planet Focus',
            target: { moduleId: 'constellations', constellation: c },
          });
        });

      // 5b. Quick Actions ("New Habit", etc.)
      if ('new habit'.includes(ql) || 'habit'.includes(ql) || 'streak'.includes(ql)) {
        out.push({
          key: 'action-new-habit',
          badge: 'HABIT',
          color: '#a78bfa',
          title: 'New Habit / Daily Quest',
          subtitle: 'Open Habits tracker & log a new habit or step goal',
          target: { moduleId: 'habits' },
        });
      }

      // 6. Live SQLite FTS5 Vault Hits
      vaultHits.forEach((hit) => {
        out.push({
          key: `vault-${hit.chunk_id}`,
          badge: 'VAULT',
          color: '#f97316',
          title: hit.doc_title || hit.title_path,
          subtitle: hit.text.slice(0, 96),
          target: { moduleId: 'database', query: q },
        });
      });
    }

    return out;
  }, [query, vaultHits]);

  useEffect(() => {
    setActiveIdx(0);
  }, [items.length]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[#0e0a18] border border-[#34284f] rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#241b38] flex items-center gap-3">
          <span className="font-mono text-xs text-[#facc15] font-bold">⌘K</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(items.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && items[activeIdx]) {
                e.preventDefault();
                onNavigate(items[activeIdx].target);
                onClose();
              }
            }}
            placeholder="Jump to app, verse (Psalms 23:1), country (Cuba), city (Kyoto), star, or vault..."
            className="flex-1 bg-transparent text-sm text-white placeholder-[#7c7099] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="px-2 py-0.5 border border-[#2c2244] rounded text-[10px] font-mono text-[#988eb0] hover:text-white"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-[#7c7099]">
              No matches in offline suite.
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.key}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  onNavigate(item.target);
                  onClose();
                }}
                className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                  idx === activeIdx ? 'bg-[#1a132b] border border-[#facc15]/50' : 'border border-transparent hover:bg-[#140f21]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate">{item.title}</div>
                  <div className="text-[11px] text-[#988eb0] truncate">{item.subtitle}</div>
                </div>
                <span
                  className="px-2 py-0.5 rounded font-mono text-[9px] font-bold tracking-wider shrink-0"
                  style={{ backgroundColor: `${item.color}22`, color: item.color }}
                >
                  {item.badge}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#1e1630] bg-[#0b0812] flex items-center justify-between font-mono text-[10px] text-[#7c7099]">
          <span>↑↓ Navigate · ↵ Jump</span>
          <span>100% OFFLINE COMMAND PALETTE</span>
        </div>
      </div>
    </div>
  );
};
