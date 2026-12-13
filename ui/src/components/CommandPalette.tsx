import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as api from '../api';
import { WORLD_PLACES } from '../data/worldPlaces';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { SttMicButton } from './VoiceControls';
import { parseMazzarothUri } from '../utils/deepLinks';

export interface CommandTarget {
  moduleId: string;
  query?: string;
  bibleRef?: { book: string; chapter: number; verse?: number };
  mapPlaceId?: string;
  constellation?: string;
  routeId?: string;
  spectraTab?: string;
  chronosYear?: string;
  packId?: string;
}

const APPS = [
  { id: 'nebula', name: 'Nebula', desc: '3D Galaxy/Neuron Vault, Librarian AI, Research & Drop-to-Wiki' },
  { id: 'astrolabe', name: 'Orbis', desc: 'Full-Screen Offline Earth Map, Biblical Routes, Silvae & Ledger Drawer' },
  { id: 'almanac', name: 'Caelum', desc: 'Celestial Sky Dome, Planetary Orrery, Eclipses & Horologium' },
  { id: 'vesper', name: 'Vesper', desc: '66-Book Bible + Strong’s Lexicon & 122 EGW Books' },
  { id: 'jym', name: 'Tiro', desc: 'Junior Youth Ministry, Pathfinder Honors, Knots & Trailcraft' },
  { id: 'botany', name: 'Silvae', desc: 'Botanical Atlas, Foraging Matrix & Materia Medica' },
  { id: 'pyxis', name: 'Logica', desc: 'Structured Reasoning & 30-Day Python Academy' },
  { id: 'field', name: 'Pharos & Cursus', desc: 'Field Operations, Encrypted Logbook, Morse & RNS LoRa Relay' },
  { id: 'spectra', name: 'Spectra & Chronos', desc: 'Bible Chord/Prophecies/Genealogy, Chronos Timeline & SQLite Lab' },
  { id: 'solstice', name: 'Solstice Academy', desc: 'Unified .mazzpack Course Player, Flashcards & Habit Streaks' },
  { id: 'nova', name: 'Nova Studio', desc: 'Procedural 3D AI Creation Studio & .OBJ Export' },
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
  const { theme, tr } = useSuite();
  const isCream = theme === 'cream';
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
          target: { moduleId: 'vesper', bibleRef: { book: matchedBook, chapter: ch, verse: vs } },
        });
      }
    }

    // 0. mazzaroth:// URI Deep Link
    const deepTarget = parseMazzarothUri(q);
    if (deepTarget) {
      out.push({
        key: `uri-${q}`,
        badge: 'URI LINK',
        color: '#2dd4bf',
        title: q,
        subtitle: `Jump to ${deepTarget.moduleId}${deepTarget.routeId ? ` · route=${deepTarget.routeId}` : deepTarget.chronosYear ? ` · year=${deepTarget.chronosYear}` : deepTarget.packId ? ` · pack=${deepTarget.packId}` : ''}`,
        target: deepTarget,
      });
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
            target: { moduleId: 'vesper', bibleRef: { book: b, chapter: 1, verse: 1 } },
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
            target: { moduleId: 'astrolabe', mapPlaceId: p.id },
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
            target: { moduleId: 'astrolabe', constellation: c },
          });
        });

      // 5b. Quick Actions ("New Habit", etc.)
      if ('new habit'.includes(ql) || 'habit'.includes(ql) || 'streak'.includes(ql)) {
        out.push({
          key: 'action-new-habit',
          badge: 'SOLSTICE',
          color: '#a78bfa',
          title: 'New Habit / Daily Quest',
          subtitle: 'Open Solstice Habits tracker & log a new habit or step goal',
          target: { moduleId: 'solstice' },
        });
      }

      // 6. Live SQLite FTS5 Vault Hits
      vaultHits.forEach((hit) => {
        out.push({
          key: `vault-${hit.chunk_id}`,
          badge: 'NEBULA',
          color: '#f97316',
          title: hit.doc_title || hit.title_path,
          subtitle: hit.text.slice(0, 96),
          target: { moduleId: 'nebula', query: q },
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
      className={`fixed inset-0 z-[100] backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4 ${
        isCream ? 'bg-[#221C16]/40' : 'bg-black/70'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full max-w-xl border shadow-2xl ${
          isCream
            ? 'bg-[#EFE1C6] border-[#2B241C]/65 text-[#221C16]'
            : 'bg-[#18161E] border-[#EBE4D6]/30 text-[#F2ECE1]'
        }`}
      >
        <ArchitecturalCrosshairs isDark={!isCream} arm={7} />
        <div
          className={`px-4 py-3 border-b flex items-center gap-3 ${
            isCream ? 'border-[#2B241C]/35 bg-[#E9D7B2]/75' : 'border-[#EBE4D6]/20 bg-[#141218]'
          }`}
        >
          <span className={`font-mono text-xs font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>⌘K</span>
          <SttMicButton onTranscript={(t) => setQuery(t)} />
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
            placeholder={tr('cmdPlaceholder')}
            className={`flex-1 bg-transparent text-sm focus:outline-none ${
              isCream ? 'text-[#221C16] placeholder-[#221C16]/50' : 'text-[#F2ECE1] placeholder-[#F2ECE1]/45'
            }`}
          />
          <button
            onClick={onClose}
            className={`px-2 py-0.5 border text-[10px] font-mono transition-colors ${
              isCream
                ? 'border-[#2B241C]/50 bg-[#EFE1C6] text-[#221C16] hover:bg-[#D7C094]'
                : 'border-[#EBE4D6]/25 bg-[#1C1922] text-[#F2ECE1]/70 hover:text-[#F2ECE1]'
            }`}
          >
            ESC
          </button>
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono opacity-60">
              {tr('cmdEmpty')}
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
                className={`w-full text-left px-3 py-2 flex items-center justify-between gap-3 border transition-colors ${
                  idx === activeIdx
                    ? isCream
                      ? 'bg-[#E4D1AD] border-[#2B241C]/55'
                      : 'bg-[#22202B] border-[#F0CC66]/55'
                    : isCream
                      ? 'border-transparent hover:bg-[#E9D7B2]/60'
                      : 'border-transparent hover:bg-[#1E1B26]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate">{item.title}</div>
                  <div className="text-[11px] opacity-70 truncate">{item.subtitle}</div>
                </div>
                <span
                  className={`px-2 py-0.5 border font-mono text-[9px] font-bold tracking-wider shrink-0 ${
                    isCream ? 'border-[#2B241C]/35 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/20 bg-[#141218]'
                  }`}
                  style={isCream ? undefined : { color: item.color }}
                >
                  {item.badge}
                </span>
              </button>
            ))
          )}
        </div>

        <div
          className={`px-4 py-2 border-t flex items-center justify-between font-mono text-[10px] opacity-70 ${
            isCream ? 'border-[#2B241C]/35 bg-[#E9D7B2]/80' : 'border-[#EBE4D6]/20 bg-[#141218]'
          }`}
        >
          <span>{tr('cmdNavigate')}</span>
          <span>{tr('cmdFooter')}</span>
        </div>
      </div>
    </div>
  );
};
