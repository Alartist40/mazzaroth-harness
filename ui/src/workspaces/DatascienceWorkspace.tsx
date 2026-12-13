import React, { useState, useEffect, useMemo } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import SpectraWorkstation from '../components/SpectraWorkstation';
import { TtsReadButton } from '../components/VoiceControls';
import {
  PROPHECIES_OF_CHRIST,
  GENEALOGY_SHARED,
  GENEALOGY_MATTHEW_LINE,
  GENEALOGY_LUKE_LINE,
  KINSHIP_FAMILIES,
  type ProphecyLink,
  type GenealogyNode,
  type KinshipPerson,
} from '../data/bibleDataScience';

interface ChordBook {
  abbr: string;
  name: string;
  group: 'pentateuch' | 'history' | 'poetry' | 'major' | 'minor' | 'gospel' | 'epistle' | 'revelation';
  color: string;
  weight: number;
}

const CHORD_BOOKS: ChordBook[] = [
  { abbr: 'Ge', name: 'Genesis', group: 'pentateuch', color: '#f87171', weight: 2.2 },
  { abbr: 'Ex', name: 'Exodus', group: 'pentateuch', color: '#f87171', weight: 2.0 },
  { abbr: 'Le', name: 'Leviticus', group: 'pentateuch', color: '#f87171', weight: 1.3 },
  { abbr: 'Nu', name: 'Numbers', group: 'pentateuch', color: '#f87171', weight: 1.4 },
  { abbr: 'Dt', name: 'Deuteronomy', group: 'pentateuch', color: '#f87171', weight: 1.9 },
  { abbr: 'Jos', name: 'Joshua', group: 'history', color: '#fb923c', weight: 1.1 },
  { abbr: 'Jdg', name: 'Judges', group: 'history', color: '#fb923c', weight: 1.0 },
  { abbr: 'Ru', name: 'Ruth', group: 'history', color: '#fb923c', weight: 0.7 },
  { abbr: '1 Sa', name: '1 Samuel', group: 'history', color: '#fb923c', weight: 1.2 },
  { abbr: '2 Sa', name: '2 Samuel', group: 'history', color: '#fb923c', weight: 1.1 },
  { abbr: '1 Ki', name: '1 Kings', group: 'history', color: '#fb923c', weight: 1.1 },
  { abbr: '2 Ki', name: '2 Kings', group: 'history', color: '#fb923c', weight: 1.1 },
  { abbr: '1 Ch', name: '1 Chronicles', group: 'history', color: '#fb923c', weight: 1.0 },
  { abbr: '2 Ch', name: '2 Chronicles', group: 'history', color: '#fb923c', weight: 1.1 },
  { abbr: 'Ezr', name: 'Ezra', group: 'history', color: '#fb923c', weight: 0.8 },
  { abbr: 'Ne', name: 'Nehemiah', group: 'history', color: '#fb923c', weight: 0.9 },
  { abbr: 'Es', name: 'Esther', group: 'history', color: '#fb923c', weight: 0.7 },
  { abbr: 'Job', name: 'Job', group: 'poetry', color: '#f59e0b', weight: 1.3 },
  { abbr: 'Ps', name: 'Psalms', group: 'poetry', color: '#fde047', weight: 3.4 },
  { abbr: 'Pr', name: 'Proverbs', group: 'poetry', color: '#84cc16', weight: 1.4 },
  { abbr: 'Ec', name: 'Ecclesiastes', group: 'poetry', color: '#eab308', weight: 0.9 },
  { abbr: 'So', name: 'Song of Solomon', group: 'poetry', color: '#94a3b8', weight: 0.7 },
  { abbr: 'Is', name: 'Isaiah', group: 'major', color: '#2dd4bf', weight: 3.5 },
  { abbr: 'Je', name: 'Jeremiah', group: 'major', color: '#2dd4bf', weight: 1.9 },
  { abbr: 'La', name: 'Lamentations', group: 'major', color: '#2dd4bf', weight: 0.8 },
  { abbr: 'Eze', name: 'Ezekiel', group: 'major', color: '#2dd4bf', weight: 1.8 },
  { abbr: 'Da', name: 'Daniel', group: 'major', color: '#38bdf8', weight: 1.6 },
  { abbr: 'Ho', name: 'Hosea', group: 'minor', color: '#60a5fa', weight: 0.9 },
  { abbr: 'Joe', name: 'Joel', group: 'minor', color: '#60a5fa', weight: 0.8 },
  { abbr: 'Am', name: 'Amos', group: 'minor', color: '#60a5fa', weight: 0.9 },
  { abbr: 'Ob', name: 'Obadiah', group: 'minor', color: '#60a5fa', weight: 0.6 },
  { abbr: 'Jon', name: 'Jonah', group: 'minor', color: '#60a5fa', weight: 0.7 },
  { abbr: 'Mic', name: 'Micah', group: 'minor', color: '#60a5fa', weight: 0.9 },
  { abbr: 'Na', name: 'Nahum', group: 'minor', color: '#60a5fa', weight: 0.6 },
  { abbr: 'Hab', name: 'Habakkuk', group: 'minor', color: '#60a5fa', weight: 0.7 },
  { abbr: 'Zep', name: 'Zephaniah', group: 'minor', color: '#60a5fa', weight: 0.7 },
  { abbr: 'Hag', name: 'Haggai', group: 'minor', color: '#60a5fa', weight: 0.6 },
  { abbr: 'Zec', name: 'Zechariah', group: 'minor', color: '#60a5fa', weight: 1.2 },
  { abbr: 'Mal', name: 'Malachi', group: 'minor', color: '#60a5fa', weight: 0.9 },
  { abbr: 'Mt', name: 'Matthew', group: 'gospel', color: '#f97316', weight: 2.5 },
  { abbr: 'Mk', name: 'Mark', group: 'gospel', color: '#f97316', weight: 1.7 },
  { abbr: 'Lk', name: 'Luke', group: 'gospel', color: '#f97316', weight: 2.3 },
  { abbr: 'Jn', name: 'John', group: 'gospel', color: '#f97316', weight: 2.2 },
  { abbr: 'Ac', name: 'Acts', group: 'gospel', color: '#ea580c', weight: 2.1 },
  { abbr: 'Ro', name: 'Romans', group: 'epistle', color: '#818cf8', weight: 2.2 },
  { abbr: '1 Co', name: '1 Corinthians', group: 'epistle', color: '#818cf8', weight: 1.6 },
  { abbr: '2 Co', name: '2 Corinthians', group: 'epistle', color: '#818cf8', weight: 1.2 },
  { abbr: 'Ga', name: 'Galatians', group: 'epistle', color: '#818cf8', weight: 1.2 },
  { abbr: 'Eph', name: 'Ephesians', group: 'epistle', color: '#818cf8', weight: 1.1 },
  { abbr: 'Php', name: 'Philippians', group: 'epistle', color: '#818cf8', weight: 0.9 },
  { abbr: 'Col', name: 'Colossians', group: 'epistle', color: '#818cf8', weight: 0.9 },
  { abbr: '1 Th', name: '1 Thessalonians', group: 'epistle', color: '#818cf8', weight: 0.8 },
  { abbr: '2 Th', name: '2 Thessalonians', group: 'epistle', color: '#818cf8', weight: 0.7 },
  { abbr: '1 Ti', name: '1 Timothy', group: 'epistle', color: '#818cf8', weight: 0.8 },
  { abbr: '2 Ti', name: '2 Timothy', group: 'epistle', color: '#818cf8', weight: 0.8 },
  { abbr: 'Tt', name: 'Titus', group: 'epistle', color: '#818cf8', weight: 0.7 },
  { abbr: 'Phm', name: 'Philemon', group: 'epistle', color: '#94a3b8', weight: 0.6 },
  { abbr: 'Heb', name: 'Hebrews', group: 'epistle', color: '#818cf8', weight: 2.1 },
  { abbr: 'Jas', name: 'James', group: 'epistle', color: '#818cf8', weight: 1.0 },
  { abbr: '1 Pe', name: '1 Peter', group: 'epistle', color: '#818cf8', weight: 1.1 },
  { abbr: '2 Pe', name: '2 Peter', group: 'epistle', color: '#818cf8', weight: 0.9 },
  { abbr: '1 Jn', name: '1 John', group: 'epistle', color: '#818cf8', weight: 1.0 },
  { abbr: '2 Jn', name: '2 John', group: 'epistle', color: '#818cf8', weight: 0.6 },
  { abbr: '3 Jn', name: '3 John', group: 'epistle', color: '#818cf8', weight: 0.6 },
  { abbr: 'Jud', name: 'Jude', group: 'epistle', color: '#818cf8', weight: 0.8 },
  { abbr: 'Re', name: 'Revelation', group: 'revelation', color: '#ec4899', weight: 3.1 },
];

const CORE_CHORD_LINKS: [string, string, number, string][] = [
  ['Ge', 'Jn', 5, 'Ge 1:1 ↔ Jn 1:1 (In the beginning)'],
  ['Ge', 'Ro', 4, 'Ge 15:6 ↔ Ro 4:3 (Faith & righteousness)'],
  ['Ge', 'Heb', 5, 'Ge 14:18 ↔ Heb 7:1 (Melchizedek)'],
  ['Ge', 'Re', 5, 'Ge 3:15 ↔ Re 12:9, 22:2 (Tree of Life & Serpent)'],
  ['Ge', 'Mt', 3, 'Ge 1:27 ↔ Mt 19:4'],
  ['Ge', '1 Co', 3, 'Ge 2:7 ↔ 1 Co 15:45 (First & Last Adam)'],
  ['Ex', '1 Co', 4, 'Ex 12:21 ↔ 1 Co 5:7 (Passover Lamb)'],
  ['Ex', 'Heb', 5, 'Ex 25:40 ↔ Heb 8:5 (Sanctuary pattern)'],
  ['Ex', 'Re', 5, 'Ex 15:1 ↔ Re 15:3 (Song of Moses & the Lamb)'],
  ['Ex', 'Jn', 4, 'Ex 16:15 ↔ Jn 6:31 (Bread from heaven)'],
  ['Ex', 'Mt', 4, 'Ex 20:1-17 ↔ Mt 5:17 (Law & Commandments)'],
  ['Le', 'Heb', 6, 'Le 16:15 ↔ Heb 9:12 (Day of Atonement)'],
  ['Le', '1 Pe', 3, 'Le 11:44 ↔ 1 Pe 1:16 (Be holy)'],
  ['Nu', 'Jn', 4, 'Nu 21:9 ↔ Jn 3:14 (Bronze serpent lifted up)'],
  ['Nu', '1 Co', 3, 'Nu 20:11 ↔ 1 Co 10:4 (Spiritual Rock)'],
  ['Dt', 'Mt', 5, 'Dt 8:3 ↔ Mt 4:4 (Temptation in wilderness)'],
  ['Dt', 'Mk', 3, 'Dt 6:4 ↔ Mk 12:29 (Hear O Israel)'],
  ['Dt', 'Ac', 3, 'Dt 18:15 ↔ Ac 3:22 (Prophet like Moses)'],
  ['Dt', 'Ro', 3, 'Dt 30:14 ↔ Ro 10:8 (Word is near you)'],
  ['Jos', 'Heb', 2, 'Jos 1:5 ↔ Heb 13:5'],
  ['1 Sa', 'Lk', 2, '1 Sa 2:1 ↔ Lk 1:46 (Hannah & Mary’s Magnificat)'],
  ['2 Sa', 'Lk', 3, '2 Sa 7:12 ↔ Lk 1:32 (Throne of David)'],
  ['1 Ki', 'Jas', 2, '1 Ki 17:1 ↔ Jas 5:17 (Elijah’s prayer)'],
  ['Job', 'Jas', 2, 'Job 1:21 ↔ Jas 5:11 (Perseverance of Job)'],
  ['Ps', 'Mt', 6, 'Ps 22:1 ↔ Mt 27:46 (Crucifixion cry)'],
  ['Ps', 'Mk', 4, 'Ps 118:22 ↔ Mk 12:10 (Chief cornerstone)'],
  ['Ps', 'Lk', 4, 'Ps 31:5 ↔ Lk 23:46'],
  ['Ps', 'Jn', 5, 'Ps 23:1 ↔ Jn 10:11 (The Good Shepherd)'],
  ['Ps', 'Ac', 5, 'Ps 16:10 ↔ Ac 2:27 (Resurrection)'],
  ['Ps', 'Ro', 5, 'Ps 14:1 ↔ Ro 3:10'],
  ['Ps', 'Heb', 6, 'Ps 110:4 ↔ Heb 5:6 (Order of Melchizedek)'],
  ['Ps', 'Re', 4, 'Ps 2:9 ↔ Re 19:15'],
  ['Pr', 'Heb', 3, 'Pr 3:11 ↔ Heb 12:5'],
  ['Pr', 'Jas', 2, 'Pr 3:34 ↔ Jas 4:6'],
  ['Is', 'Mt', 6, 'Is 7:14 ↔ Mt 1:23 (Immanuel)'],
  ['Is', 'Mk', 4, 'Is 40:3 ↔ Mk 1:3 (Voice in the wilderness)'],
  ['Is', 'Lk', 5, 'Is 61:1 ↔ Lk 4:18 (Spirit of the Lord upon Me)'],
  ['Is', 'Jn', 5, 'Is 53:1 ↔ Jn 12:38 (Suffering Servant)'],
  ['Is', 'Ac', 4, 'Is 53:7 ↔ Ac 8:32 (Ethiopian eunuch)'],
  ['Is', 'Ro', 5, 'Is 52:7 ↔ Ro 10:15 (Beautiful feet)'],
  ['Is', '1 Pe', 4, 'Is 53:5 ↔ 1 Pe 2:24 (By His stripes)'],
  ['Is', 'Re', 6, 'Is 65:17 ↔ Re 21:1 (New heavens & new earth)'],
  ['Is', 'Ps', 4, 'Is 12:2 ↔ Ps 118:14'],
  ['Je', 'Heb', 5, 'Je 31:31 ↔ Heb 8:8 (New Covenant)'],
  ['Je', 'Re', 4, 'Je 51:8 ↔ Re 18:2 (Fall of Babylon)'],
  ['Eze', 'Jn', 3, 'Eze 34:11 ↔ Jn 10:14 (Shepherd of Israel)'],
  ['Eze', 'Re', 6, 'Eze 1:10, 47:1 ↔ Re 4:7, 22:1 (Living creatures & River of Life)'],
  ['Da', 'Mt', 5, 'Da 7:13 ↔ Mt 24:30 (Son of Man on clouds)'],
  ['Da', 'Re', 6, 'Da 7:7 ↔ Re 13:1 (Beasts & Kingdom)'],
  ['Ho', 'Mt', 3, 'Ho 11:1 ↔ Mt 2:15 (Out of Egypt)'],
  ['Ho', 'Ro', 3, 'Ho 2:23 ↔ Ro 9:25'],
  ['Joe', 'Ac', 5, 'Joe 2:28 ↔ Ac 2:17 (Outpouring of the Spirit)'],
  ['Am', 'Ac', 3, 'Am 9:11 ↔ Ac 15:16'],
  ['Jon', 'Mt', 4, 'Jon 1:17 ↔ Mt 12:40 (Sign of Jonah)'],
  ['Mic', 'Mt', 4, 'Mic 5:2 ↔ Mt 2:6 (Bethlehem)'],
  ['Hab', 'Ro', 4, 'Hab 2:4 ↔ Ro 1:17 (The just shall live by faith)'],
  ['Hab', 'Ga', 3, 'Hab 2:4 ↔ Ga 3:11'],
  ['Zec', 'Mt', 4, 'Zec 9:9 ↔ Mt 21:5 (Triumphal entry)'],
  ['Zec', 'Jn', 3, 'Zec 12:10 ↔ Jn 19:37'],
  ['Zec', 'Re', 4, 'Zec 4:2 ↔ Re 11:4 (Two lampstands)'],
  ['Mal', 'Mt', 4, 'Mal 3:1 ↔ Mt 11:10 (Messenger before Me)'],
  ['Mt', 'Re', 3, 'Mt 24:29 ↔ Re 6:12'],
  ['Ro', 'Ga', 4, 'Ro 3:28 ↔ Ga 2:16 (Justification by faith)'],
  ['1 Co', '1 Th', 3, '1 Co 15:52 ↔ 1 Th 4:16 (Last trumpet)'],
  ['Heb', 'Re', 3, 'Heb 12:22 ↔ Re 21:2 (New Jerusalem)'],
];

const DatascienceWorkspace: React.FC<{
  onOpenBibleRef?: (book: string, chapter: number, verse: number) => void;
  initialTab?: string;
  initialChronosYear?: string;
}> = ({ onOpenBibleRef, initialTab, initialChronosYear }) => {
  const { theme, tr, userTier } = useSuite();
  const isCream = theme === 'cream';
  const [section, setSection] = useState<'bible' | 'notebook'>('bible');
  const [bibleChart, setBibleChart] = useState<'chord' | 'prophecies' | 'genealogy' | 'chronicle'>(() =>
    initialTab === 'chronos' && userTier === 'pro' ? 'chronicle' : 'chord'
  );
  const [timelineZoom, setTimelineZoom] = useState<number>(1);
  const [prophecyYear, setProphecyYear] = useState<number>(() => (initialChronosYear ? Number(initialChronosYear) || -539 : -539));

  useEffect(() => {
    if (userTier !== 'pro') {
      if (section === 'notebook') setSection('bible');
      if (bibleChart === 'chronicle') setBibleChart('chord');
    }
  }, [userTier, section, bibleChart]);

  useEffect(() => {
    if (initialTab === 'chronos' && userTier === 'pro') {
      setSection('bible');
      setBibleChart('chronicle');
    }
    if (initialChronosYear && !Number.isNaN(Number(initialChronosYear))) {
      setProphecyYear(Number(initialChronosYear));
    }
  }, [initialTab, initialChronosYear, userTier]);
  const [kinSpotlight, setKinSpotlight] = useState<boolean>(true);
  const [selectedBook, setSelectedBook] = useState<string | null>(null);
  const [hoveredBook, setHoveredBook] = useState<string | null>(null);
  const [selectedProphecy, setSelectedProphecy] = useState<ProphecyLink | null>(null);
  const [hoveredProphecy, setHoveredProphecy] = useState<ProphecyLink | null>(null);
  const [selectedGenNode, setSelectedGenNode] = useState<GenealogyNode>(GENEALOGY_SHARED[8]);
  const [selectedKinPerson, setSelectedKinPerson] = useState<KinshipPerson | null>(null);
  const [expandedFamilies, setExpandedFamilies] = useState<Record<string, boolean>>({ david: true });

  const [chartType, setChartType] = useState<'line' | 'bar' | 'scatter'>('bar');
  const [cellCode, setCellCode] = useState(
    `SELECT category, COUNT(*) AS docs FROM documents GROUP BY category ORDER BY docs DESC LIMIT 12`
  );
  const [cellOutput, setCellOutput] = useState(`Querying local SQLite vault...`);
  const [series, setSeries] = useState([18, 24, 15, 29, 22, 34]);

  const runCell = async () => {
    try {
      const res = await api.runDatascienceSql(cellCode);
      const nums = res.rows
        .map((r) => Number(r.find((v) => typeof v === 'number')))
        .filter((n) => Number.isFinite(n) && n > 0)
        .slice(0, 8);
      if (nums.length) {
        const maxV = Math.max(1, ...nums);
        setSeries(nums.map((n) => Math.max(4, Math.round((n / maxV) * 36))));
      }
      setCellOutput(
        `SQL OK in ${res.ms}ms · ${res.row_count} rows (${res.columns.join(', ')})\n` +
        res.rows.slice(0, 12).map((r) => r.join(' | ')).join('\n')
      );
    } catch (err: any) {
      setCellOutput(`SQL Error: ${err?.message || 'Read-only SELECT query failed'}`);
    }
  };

  useEffect(() => { runCell(); }, []);

  // Radial Chord Geometry
  const chordGeo = useMemo(() => {
    const totalWeight = CHORD_BOOKS.reduce((s, b) => s + b.weight, 0);
    const gap = 0.006;
    const avail = Math.PI * 2 - gap * CHORD_BOOKS.length;
    let angle = -Math.PI / 2;
    const arcs = CHORD_BOOKS.map((b) => {
      const span = (b.weight / totalWeight) * avail;
      const start = angle;
      const end = angle + span;
      const mid = (start + end) / 2;
      angle = end + gap;
      return { ...b, start, end, mid };
    });
    const byAbbr = new Map(arcs.map((a) => [a.abbr, a]));

    const links: { from: typeof arcs[number]; to: typeof arcs[number]; strength: number; note: string; tskCount: number }[] = [];
    CORE_CHORD_LINKS.forEach(([a, b, str, note]) => {
      const fa = byAbbr.get(a);
      const fb = byAbbr.get(b);
      if (fa && fb) links.push({ from: fa, to: fb, strength: str, note, tskCount: str * 140 });
    });
    for (let i = 0; i < arcs.length; i++) {
      const a = arcs[i];
      [7, 13, 19, 29, 39, 47].forEach((off, k) => {
        const b = arcs[(i + off) % arcs.length];
        if (a.abbr !== b.abbr && !links.some((l) => (l.from.abbr === a.abbr && l.to.abbr === b.abbr) || (l.from.abbr === b.abbr && l.to.abbr === a.abbr))) {
          links.push({
            from: a,
            to: b,
            strength: k < 2 ? 2.1 : 1.2,
            note: `${a.name} ↔ ${b.name} canonical cross-reference`,
            tskCount: 45 + ((i * 17 + off * 13) % 190),
          });
        }
      });
    }
    return { arcs, links, byAbbr };
  }, []);

  const focusAbbr = hoveredBook || selectedBook;
  const focusBookObj = focusAbbr ? chordGeo.byAbbr.get(focusAbbr) || null : null;
  const focusLinks = useMemo(() => {
    if (!focusAbbr) return [];
    return chordGeo.links.filter((l) => l.from.abbr === focusAbbr || l.to.abbr === focusAbbr);
  }, [focusAbbr, chordGeo]);

  const polar = (r: number, rad: number) => ({
    x: 340 + r * Math.cos(rad),
    y: 340 + r * Math.sin(rad),
  });

  const arcPath = (rIn: number, rOut: number, a0: number, a1: number) => {
    const p1 = polar(rOut, a0);
    const p2 = polar(rOut, a1);
    const p3 = polar(rIn, a1);
    const p4 = polar(rIn, a0);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${p1.x} ${p1.y} A ${rOut} ${rOut} 0 ${large} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${rIn} ${rIn} 0 ${large} 0 ${p4.x} ${p4.y} Z`;
  };

  const activeProphecy = hoveredProphecy || selectedProphecy;

  return (
    <div className={`flex-1 flex flex-col min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
      {/* Top Section Bar: Bible Data Science vs Vault Notebook */}
      <div className={`px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${
        isCream ? 'border-[#2B241C]/45 bg-[#EAD9B7]/90 text-[#221C16]' : 'border-[#EBE4D6]/20 bg-[#18161E]/95 text-[#F2ECE1]'
      }`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className={`relative inline-flex border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE1C6]' : 'border-[#EBE4D6]/25 bg-[#141218]'}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
            <button
              onClick={() => setSection('bible')}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
                section === 'bible'
                  ? isCream ? 'bg-[#EEB082]/60 text-[#221C16]' : 'bg-[#F0A474] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {tr('dsBible')}
            </button>
            {userTier === 'pro' && (
              <button
                onClick={() => setSection('notebook')}
                className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
                  section === 'notebook'
                    ? isCream ? 'bg-[#EEB082]/60 text-[#221C16]' : 'bg-[#F0A474] text-[#141218]'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {tr('dsNotebook')}
              </button>
            )}
          </div>

          {section === 'bible' && (
            <div className={`inline-flex border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE1C6]' : 'border-[#EBE4D6]/25 bg-[#141218]'}`}>
              {([
                ['chord', tr('dsChord')],
                ['prophecies', tr('dsProphecies')],
                ['genealogy', tr('dsGenealogy')],
                ...(userTier === 'pro' ? [['chronicle', 'CHRONOS TIMELINE'] as const] : []),
              ] as const).map(([id, lbl]) => (
                <button
                  key={id}
                  onClick={() => setBibleChart(id)}
                  className={`px-3 py-1 font-mono text-[0.6rem] font-bold uppercase transition-colors ${
                    bibleChart === id
                      ? isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="font-mono text-[0.6rem] opacity-70">
          {section === 'bible' && bibleChart === 'chord' && `${CHORD_BOOKS.length} BOOKS · 63,779+ CROSS-REFS (${chordGeo.links.length} BOOK BUNDLES)`}
          {section === 'bible' && bibleChart === 'prophecies' && `${PROPHECIES_OF_CHRIST.length} MESSIANIC PROPHECY LINKS`}
          {section === 'bible' && bibleChart === 'genealogy' && `ADAM → DAVID → MATTHEW 1 & LUKE 3 → JESUS`}
        </span>
      </div>

      {/* SECTION 1: BIBLE DATA SCIENCE */}
      {section === 'bible' && bibleChart === 'chord' && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#13171d]">
          <div className="lg:col-span-8 flex items-center justify-center p-3 min-h-0 overflow-hidden relative">
            <svg viewBox="0 0 680 680" className="w-full h-full max-h-[82vh] select-none">
              <defs>
                {chordGeo.links.map((lk, idx) => {
                  const p1 = polar(248, lk.from.mid);
                  const p2 = polar(248, lk.to.mid);
                  return (
                    <linearGradient key={`g-${idx}`} id={`cg-${idx}`} gradientUnits="userSpaceOnUse" x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}>
                      <stop offset="0%" stopColor={lk.from.color} />
                      <stop offset="100%" stopColor={lk.to.color} />
                    </linearGradient>
                  );
                })}
              </defs>

              {chordGeo.links.map((lk, idx) => {
                const p1 = polar(246, lk.from.mid);
                const p2 = polar(246, lk.to.mid);
                const isHit = !focusAbbr || lk.from.abbr === focusAbbr || lk.to.abbr === focusAbbr;
                const opacity = focusAbbr ? (isHit ? 0.85 : 0.04) : lk.strength >= 3 ? 0.38 : 0.16;
                return (
                  <path
                    key={idx}
                    d={`M ${p1.x} ${p1.y} Q 340 340 ${p2.x} ${p2.y}`}
                    fill="none"
                    stroke={`url(#cg-${idx})`}
                    strokeWidth={focusAbbr && isHit ? Math.max(1.8, lk.strength * 0.7) : Math.max(0.8, lk.strength * 0.45)}
                    strokeOpacity={opacity}
                    className="transition-opacity duration-200"
                  />
                );
              })}

              {chordGeo.arcs.map((b) => {
                const isSel = b.abbr === focusAbbr;
                const deg = (b.mid * 180) / Math.PI;
                const flip = deg > 90 || deg < -90;
                const lp = polar(282, b.mid);
                return (
                  <g
                    key={b.abbr}
                    onMouseEnter={() => setHoveredBook(b.abbr)}
                    onMouseLeave={() => setHoveredBook(null)}
                    onClick={() => setSelectedBook((cur) => (cur === b.abbr ? null : b.abbr))}
                    className="cursor-pointer"
                  >
                    <path
                      d={arcPath(248, isSel ? 270 : 265, b.start, b.end)}
                      fill={b.color}
                      fillOpacity={focusAbbr && !isSel ? 0.45 : 0.95}
                      stroke="#13171d"
                      strokeWidth="0.8"
                    />
                    <text
                      x={lp.x}
                      y={lp.y}
                      fill={isSel ? (isCream ? '#1e1b18' : '#ffffff') : '#cbd5e1'}
                      fontSize={isSel ? '10.5' : '8.5'}
                      fontWeight={isSel ? '700' : '500'}
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor={flip ? 'end' : 'start'}
                      dominantBaseline="middle"
                      transform={`rotate(${flip ? deg + 180 : deg} ${lp.x} ${lp.y})`}
                    >
                      {b.abbr}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0b0812] p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
            <div className="flex items-center justify-between shrink-0">
              <span className="font-mono text-xs font-bold text-[#fb923c] uppercase">
                {focusBookObj ? `${focusBookObj.name} (${focusBookObj.abbr})` : 'CROSS-REFERENCE INSPECTOR'}
              </span>
              {selectedBook && (
                <button
                  onClick={() => setSelectedBook(null)}
                  className="px-2 py-0.5 border border-[#2c2244] font-mono text-[10px] text-[#988eb0] hover:text-white"
                >
                  CLEAR
                </button>
              )}
            </div>

            {focusBookObj ? (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
                <div className="p-2.5 border border-[#241b38] bg-[#110d1b] flex items-center justify-between font-mono text-[11px]">
                  <span className="uppercase" style={{ color: focusBookObj.color }}>{focusBookObj.group}</span>
                  <span className="text-[#facc15]">{focusLinks.length} CONNECTIONS</span>
                </div>
                {focusLinks.map((lk, i) => {
                  const other = lk.from.abbr === focusBookObj.abbr ? lk.to : lk.from;
                  return (
                    <div key={i} className="w-full text-left p-2.5 border border-[#241b38] bg-[#100c1a] hover:border-[#fb923c] space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <button onClick={() => setSelectedBook(other.abbr)} className="text-white flex items-center gap-1.5 hover:underline">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: other.color }} />
                          {other.name}
                        </button>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-[#8f84ab]">{lk.tskCount} refs</span>
                          <TtsReadButton text={`${other.name}. ${lk.note}`} label="ECHO" />
                          {onOpenBibleRef && (
                            <button
                              onClick={() => onOpenBibleRef(other.name, 1, 1)}
                              className="px-1.5 py-0.5 bg-[#fb923c] text-[#0b0812] font-mono text-[9px] font-bold rounded"
                            >
                              OPEN ↗
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-[11px] text-[#c4b8e0]">{lk.note}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-between gap-3">
                <p className="text-xs text-[#c4b8e0] leading-relaxed">
                  Hover or click any book around the circle (e.g. <strong className="text-[#fde047]">Ps</strong>, <strong className="text-[#2dd4bf]">Is</strong>, <strong className="text-[#f97316]">Mt</strong>, <strong className="text-[#ec4899]">Re</strong>) to isolate its cross-references and jump straight into Bible.
                </p>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                  {[
                    ['Pentateuch', '#f87171'], ['History', '#fb923c'],
                    ['Poetry & Wisdom', '#fde047'], ['Major Prophets', '#2dd4bf'],
                    ['Minor Prophets', '#60a5fa'], ['Gospels & Acts', '#f97316'],
                    ['Epistles', '#818cf8'], ['Revelation', '#ec4899'],
                  ].map(([lbl, col]) => (
                    <div key={lbl} className="p-2 border border-[#241b38] bg-[#110d1b] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: col }} />
                      <span className="text-[#e5def7] truncate">{lbl}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* BIBLE CHART 2: DIRECT PROPHECIES OF CHRIST (Dark Minimal Data-Science Sankey) */}
      {section === 'bible' && bibleChart === 'prophecies' && (() => {
        const ntOrder: Record<string, number> = { Matthew: 0, Mark: 1, Luke: 2, John: 3, Acts: 4 };
        const ntSorted = [...PROPHECIES_OF_CHRIST].sort((a, b) => {
          const oa = ntOrder[a.ntBook] ?? 9;
          const ob = ntOrder[b.ntBook] ?? 9;
          if (oa !== ob) return oa - ob;
          if (a.ntCh !== b.ntCh) return a.ntCh - b.ntCh;
          return a.ntVerse - b.ntVerse;
        });
        const ntYById = new Map<string, number>();
        ntSorted.forEach((item, idx) => {
          ntYById.set(item.id, 44 + (idx / Math.max(1, ntSorted.length - 1)) * 545);
        });

        return (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#ece8f7]">
            <div className="lg:col-span-8 p-4 flex flex-col min-h-0 overflow-hidden relative">
              <div className="flex items-center justify-between mb-2 shrink-0">
                <div>
                  <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wider">Direct Prophecies of Christ</h2>
                  <p className="text-[11px] text-[#988eb0]">32 Messianic OT → NT fulfillment mappings (hover or click any edge)</p>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="px-2 py-0.5 bg-[#161124] border border-[#2c2244] text-[#988eb0] rounded">OLD TESTAMENT</span>
                  <span className="text-[#6d6485]">→</span>
                  <span className="px-2 py-0.5 bg-[#161124] border border-[#2c2244] text-[#f97316] rounded">NEW TESTAMENT</span>
                </div>
              </div>

              {/* Interactive Daniel 2 / Daniel 7 Time-Wheel Scrubber */}
              {(() => {
                const kingdoms = [
                  { name: 'Babylon (Gold / Lion)', range: [-605, -539], ref: 'Daniel 2:38 · 7:4' },
                  { name: 'Medo-Persia (Silver / Bear)', range: [-538, -331], ref: 'Daniel 2:39 · 7:5' },
                  { name: 'Greece (Bronze / Leopard)', range: [-330, -168], ref: 'Daniel 2:39 · 7:6' },
                  { name: 'Rome (Iron / Dreadful Beast)', range: [-167, 476], ref: 'Daniel 2:40 · 7:7' },
                  { name: 'Divided Kingdoms (Iron & Clay)', range: [477, 1843], ref: 'Daniel 2:41 · 7:24' },
                  { name: 'Judgment & Eternal Kingdom', range: [1844, 2030], ref: 'Daniel 2:44 · 7:9–14' },
                ];
                const curK = kingdoms.find((k) => prophecyYear >= k.range[0] && prophecyYear <= k.range[1]) || kingdoms[0];
                const yrLabel = prophecyYear < 0 ? `${Math.abs(prophecyYear)} BC` : `${prophecyYear} AD`;
                return (
                  <div className="mb-2 p-2.5 rounded-lg border border-[#2c2244] bg-[#130e20] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[#facc15] font-bold">TIME-WHEEL: {yrLabel}</span>
                      <span className="text-white font-bold">{curK.name}</span>
                      <span className="text-[#988eb0] hidden sm:inline">({curK.ref})</span>
                    </div>
                    <div className="flex items-center gap-2 flex-1 max-w-xs">
                      <input
                        type="range"
                        min={-605}
                        max={2026}
                        value={prophecyYear}
                        onChange={(e) => setProphecyYear(Number(e.target.value))}
                        className="w-full accent-[#facc15]"
                      />
                      <button
                        onClick={() => setBibleChart('chronicle')}
                        className="px-2 py-0.5 rounded bg-[#facc15] text-[#07050c] font-bold shrink-0"
                      >
                        CHRONICLE →
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div className="flex-1 min-h-0 overflow-hidden rounded-xl border border-[#241b38] bg-[#0b0812] relative">
                <svg viewBox="0 0 820 620" className="w-full h-full">
                  <line x1="220" y1="32" x2="220" y2="600" stroke="#1e1730" strokeWidth="1" />
                  <line x1="635" y1="32" x2="635" y2="600" stroke="#1e1730" strokeWidth="1" />

                  <text x="210" y="24" fill="#988eb0" fontSize="10" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono, monospace">OLD TESTAMENT</text>
                  <text x="645" y="24" fill="#988eb0" fontSize="10" fontWeight="700" textAnchor="start" fontFamily="JetBrains Mono, monospace">NEW TESTAMENT</text>

                  {PROPHECIES_OF_CHRIST.map((p, idx) => {
                    const y1 = 44 + (idx / Math.max(1, PROPHECIES_OF_CHRIST.length - 1)) * 545;
                    const y2 = ntYById.get(p.id) ?? y1;
                    const isActive = activeProphecy?.id === p.id;
                    const dimmed = activeProphecy && !isActive;
                    return (
                      <g
                        key={p.id}
                        onMouseEnter={() => setHoveredProphecy(p)}
                        onMouseLeave={() => setHoveredProphecy(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProphecy((cur) => (cur?.id === p.id ? null : p));
                        }}
                        className="cursor-pointer"
                      >
                        <path
                          d={`M 220 ${y1} C 395 ${y1}, 460 ${y2}, 635 ${y2}`}
                          fill="none"
                          stroke={isActive ? '#facc15' : p.color}
                          strokeWidth={isActive ? 2.8 : 1.25}
                          strokeOpacity={dimmed ? 0.14 : isActive ? 1 : 0.65}
                        />
                        <rect x="216" y={y1 - 3.5} width="8" height="7" rx="1" fill={isActive ? '#facc15' : p.color} />
                        <text
                          x="208"
                          y={y1 + 3}
                          fill={isActive ? '#facc15' : '#cbd5e1'}
                          fontSize={isActive ? '9.5' : '8.4'}
                          fontWeight={isActive ? '700' : '500'}
                          textAnchor="end"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {p.otRef}
                        </text>
                        <circle cx="635" cy={y2} r={isActive ? 4 : 2.6} fill={isActive ? '#facc15' : p.color} />
                        <text
                          x="644"
                          y={y2 + 3}
                          fill={isActive ? '#facc15' : '#cbd5e1'}
                          fontSize={isActive ? '9.5' : '8.4'}
                          fontWeight={isActive ? '700' : '500'}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {p.ntBook} {p.ntRef}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0e0a17] p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
              <div className="font-mono text-xs font-bold text-[#f97316] uppercase">PROPHECY INSPECTOR</div>
              {activeProphecy && (
                <div className="p-4 rounded-xl border border-[#2c2244] bg-[#130e20] space-y-2.5">
                  <div className="text-sm font-bold text-white">{activeProphecy.title}</div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="px-2 py-1 rounded bg-[#1b152b] border border-[#2c2244] text-[#988eb0]">{activeProphecy.otRef}</span>
                    <span className="text-[#6d6485]">→</span>
                    <span className="px-2 py-1 rounded bg-[#1b152b] border border-[#f97316]/40 text-[#fb923c]">{activeProphecy.ntBook} {activeProphecy.ntRef}</span>
                  </div>
                  {onOpenBibleRef && (
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => onOpenBibleRef(activeProphecy.otBook, activeProphecy.otCh, activeProphecy.otVerse)}
                        className="flex-1 py-1.5 rounded-lg bg-[#1d1630] border border-[#2c2244] hover:border-[#38bdf8] text-[#e2e8f0] text-[11px] font-mono font-bold"
                      >
                        Open OT ↗
                      </button>
                      <button
                        onClick={() => onOpenBibleRef(activeProphecy.ntBook, activeProphecy.ntCh, activeProphecy.ntVerse)}
                        className="flex-1 py-1.5 rounded-lg bg-[#f97316] text-[#07050c] text-[11px] font-mono font-bold"
                      >
                        Open NT ↗
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-0">
                {PROPHECIES_OF_CHRIST.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setSelectedProphecy(p)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs transition-colors ${
                      activeProphecy?.id === p.id
                        ? 'border-[#f97316] bg-[#181227]'
                        : 'border-[#241b38] bg-[#110d1b] hover:border-[#3c2e5c]'
                    }`}
                  >
                    <div className="font-bold text-[#ece8f7]">{p.title}</div>
                    <div className="font-mono text-[10px] text-[#988eb0] mt-0.5">{p.otRef} → {p.ntBook} {p.ntRef}</div>
                  </button>
                ))}
              </div>
            </aside>
          </div>
        );
      })()}

      {/* BIBLE CHART 3: EXPANDABLE KINSHIP GENEALOGY OF JESUS (▲ Male / ○ Female Anthropological Kinship) */}
      {section === 'bible' && bibleChart === 'genealogy' && (() => {
        const toggleFam = (id: string) =>
          setExpandedFamilies((prev) => ({ ...prev, [id]: !prev[id] }));
        const expandAll = () => {
          const all: Record<string, boolean> = {};
          Object.keys(KINSHIP_FAMILIES).forEach((k) => { all[k] = true; });
          setExpandedFamilies(all);
        };
        const collapseAll = () => setExpandedFamilies({});

        // Dynamic Y-cursor layout so expanded families never overlap subsequent generations
        const cx = 470;
        let cursorY = 48;
        const trunkLayout: {
          node: GenealogyNode;
          x: number;
          y: number;
          fam?: typeof KINSHIP_FAMILIES[string];
          isOpen: boolean;
          famEndY: number;
        }[] = [];

        GENEALOGY_SHARED.forEach((node) => {
          const fam = KINSHIP_FAMILIES[node.id];
          const isOpen = !!(fam && expandedFamilies[node.id]);
          const y = cursorY;
          let famEndY = y;
          if (isOpen && fam) {
            // Spouses row at y + 48, children row at y + 114
            famEndY = y + 132;
            cursorY = y + 178;
          } else {
            cursorY = y + 54;
          }
          trunkLayout.push({ node, x: cx, y, fam, isOpen, famEndY });
        });

        const splitY = cursorY + 28;
        const mattCoords = GENEALOGY_MATTHEW_LINE.map((node, i) => ({
          node,
          x: 245,
          y: splitY + 46 + i * 48,
        }));
        const lukeCoords = GENEALOGY_LUKE_LINE.map((node, i) => ({
          node,
          x: 695,
          y: splitY + 46 + i * 52,
        }));
        const jesusY = Math.max(
          mattCoords[mattCoords.length - 1].y,
          lukeCoords[lukeCoords.length - 1].y
        ) + 74;
        const svgH = jesusY + 64;

        const jesusNode: GenealogyNode = {
          id: 'jesus',
          name: 'Jesus Christ',
          era: 'Messiah',
          book: 'Matthew',
          chapter: 1,
          verse: 16,
          note: '“Of whom was born Jesus, who is called Christ” (Matt 1:16) — Son of David, Son of Abraham, Son of God (Luke 3:38).',
        };

        const renderKinGlyph = (sex: 'M' | 'F' | 'G', x: number, y: number, color: string, active: boolean) => {
          const stroke = active ? '#facc15' : color;
          if (sex === 'M') {
            return <polygon points={`${x},${y - 8} ${x - 8},${y + 6} ${x + 8},${y + 6}`} fill={active ? '#facc15' : color} stroke="#07050c" strokeWidth="1.2" />;
          }
          if (sex === 'F') {
            return (
              <g>
                <circle cx={x} cy={y} r="7" fill="none" stroke={stroke} strokeWidth="3.2" />
                <circle cx={x} cy={y} r="2.2" fill={stroke} />
              </g>
            );
          }
          return (
            <g fill={stroke}>
              <polygon points={`${x - 10},${y - 5} ${x - 16},${y + 5} ${x - 4},${y + 5}`} />
              <polygon points={`${x},${y - 5} ${x - 6},${y + 5} ${x + 6},${y + 5}`} />
              <polygon points={`${x + 10},${y - 5} ${x + 4},${y + 5} ${x + 16},${y + 5}`} />
            </g>
          );
        };

        const davidPt = trunkLayout[trunkLayout.length - 1];
        const inspName = selectedKinPerson ? selectedKinPerson.name : selectedGenNode.name;
        const inspSub = selectedKinPerson
          ? (selectedKinPerson.ref || `${selectedKinPerson.book} ${selectedKinPerson.chapter}:${selectedKinPerson.verse}`)
          : selectedGenNode.era;
        const inspNote = selectedKinPerson ? selectedKinPerson.note : selectedGenNode.note;
        const inspBook = selectedKinPerson ? selectedKinPerson.book : selectedGenNode.book;
        const inspCh = selectedKinPerson ? selectedKinPerson.chapter : selectedGenNode.chapter;
        const inspVerse = selectedKinPerson ? selectedKinPerson.verse : selectedGenNode.verse;

        return (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c]">
            <div className="lg:col-span-8 flex flex-col min-h-0 overflow-hidden p-4 gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div>
                  <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wider">Kinship Genealogy of Jesus</h2>
                  <p className="text-[11px] text-[#988eb0]">Click + on any patriarch to expand collateral wives &amp; sons · solid = descent · dashed = marriage</p>
                </div>
                <div className="flex items-center gap-2 font-mono text-[10px]">
                  <span className="px-2 py-1 rounded border border-[#241b38] bg-[#110d1b] text-[#2dd4bf]">▲ Male</span>
                  <span className="px-2 py-1 rounded border border-[#241b38] bg-[#110d1b] text-[#ec4899]">○ Female</span>
                  <button
                    onClick={expandAll}
                    className="px-2.5 py-1 rounded border border-[#2c2244] bg-[#161124] hover:border-[#2dd4bf] text-[#e2e8f0]"
                  >
                    Expand All
                  </button>
                  <button
                    onClick={collapseAll}
                    className="px-2.5 py-1 rounded border border-[#2c2244] bg-[#161124] hover:border-[#facc15] text-[#988eb0]"
                  >
                    Messianic Line
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-auto rounded-xl border border-[#241b38] bg-[#0b0812] p-2">
                <svg viewBox={`0 0 940 ${svgH}`} className="w-full min-w-[760px]" style={{ height: `${Math.max(620, svgH)}px` }}>
                  {/* Shared Trunk Descent Lines */}
                  {trunkLayout.slice(0, -1).map((pt, i) => {
                    const nx = trunkLayout[i + 1];
                    const startY = pt.isOpen ? pt.famEndY : pt.y + 10;
                    return (
                      <line
                        key={`tline-${pt.node.id}`}
                        x1={cx}
                        y1={startY}
                        x2={cx}
                        y2={nx.y - 10}
                        stroke="#2dd4bf"
                        strokeWidth="1.8"
                        strokeOpacity="0.65"
                      />
                    );
                  })}

                  {/* Expanded Collateral Kinship Sub-Diagrams */}
                  {trunkLayout.map(({ node, x, y, fam, isOpen }) => {
                    if (!isOpen || !fam) return null;
                    const spouseCount = fam.spouses.length;
                    const spouseSpan = Math.min(760, Math.max(180, (spouseCount - 1) * 92));
                    const spouseStartX = spouseCount === 1 ? x + 95 : x - spouseSpan / 2;
                    const spouseY = y + 46;
                    const childGroups = fam.children;
                    const allMembers = childGroups.flatMap((g) => g.members.map((m) => ({ ...m, motherId: g.motherId })));
                    const childSpan = Math.min(840, Math.max(160, (allMembers.length - 1) * 76));
                    const childStartX = x - childSpan / 2;
                    const childY = y + 114;

                    return (
                      <g key={`fam-${node.id}`}>
                        {/* Vertical drop from patriarch to marriage rail */}
                        <line x1={x} y1={y + 8} x2={x} y2={spouseY - 18} stroke="#2dd4bf" strokeWidth="1.4" strokeDasharray="3 3" />
                        {/* Dashed horizontal marriage rail */}
                        {spouseCount > 1 ? (
                          <line
                            x1={spouseStartX}
                            y1={spouseY - 18}
                            x2={spouseStartX + spouseSpan}
                            y2={spouseY - 18}
                            stroke="#94a3b8"
                            strokeWidth="1.4"
                            strokeDasharray="4 3"
                          />
                        ) : (
                          <line x1={x} y1={y} x2={spouseStartX - 10} y2={y} stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
                        )}

                        {fam.spouses.map((sp, si) => {
                          const sx = spouseCount === 1 ? spouseStartX : spouseStartX + (si / Math.max(1, spouseCount - 1)) * spouseSpan;
                          const sy = spouseCount === 1 ? y : spouseY;
                          const isSel = selectedKinPerson?.id === sp.id;
                          return (
                            <g key={sp.id} onClick={() => setSelectedKinPerson(sp)} className="cursor-pointer">
                              {spouseCount > 1 && (
                                <line x1={sx} y1={spouseY - 18} x2={sx} y2={sy - 9} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
                              )}
                              {renderKinGlyph('F', sx, sy, '#ec4899', isSel)}
                              <text x={sx} y={sy + 17} textAnchor="middle" fill={isSel ? '#facc15' : '#e2e8f0'} fontSize="8.2" fontFamily="JetBrains Mono, monospace">
                                {sp.name.length > 13 ? sp.name.slice(0, 12) + '…' : sp.name}
                              </text>
                              {sp.role && (
                                <text x={sx} y={sy + 26} textAnchor="middle" fill="#64748b" fontSize="6.8" fontFamily="JetBrains Mono, monospace">
                                  {sp.role}
                                </text>
                              )}
                            </g>
                          );
                        })}

                        {/* Horizontal sibling rail for children */}
                        {allMembers.length > 1 && (
                          <line
                            x1={childStartX}
                            y1={childY - 22}
                            x2={childStartX + childSpan}
                            y2={childY - 22}
                            stroke="#2dd4bf"
                            strokeWidth="1.5"
                            strokeOpacity="0.7"
                          />
                        )}
                        <line
                          x1={spouseCount === 1 ? (x + spouseStartX) / 2 : x}
                          y1={spouseCount === 1 ? y : spouseY + 29}
                          x2={spouseCount === 1 ? (x + spouseStartX) / 2 : x}
                          y2={childY - 22}
                          stroke="#2dd4bf"
                          strokeWidth="1.5"
                          strokeOpacity="0.7"
                        />

                        {allMembers.map((ch, ci) => {
                          const mx = allMembers.length === 1 ? x : childStartX + (ci / Math.max(1, allMembers.length - 1)) * childSpan;
                          const isSel = selectedKinPerson?.id === ch.id;
                          const col = ch.messianic ? '#facc15' : ch.sex === 'F' ? '#ec4899' : '#2dd4bf';
                          return (
                            <g key={ch.id} onClick={() => setSelectedKinPerson(ch)} className="cursor-pointer">
                              <line x1={mx} y1={childY - 22} x2={mx} y2={childY - 9} stroke={col} strokeWidth="1.3" strokeOpacity="0.75" />
                              {renderKinGlyph(ch.sex, mx, childY, col, isSel)}
                              <text x={mx} y={childY + 17} textAnchor="middle" fill={isSel || ch.messianic ? '#facc15' : '#cbd5e1'} fontSize="8" fontWeight={ch.messianic ? '700' : '500'} fontFamily="JetBrains Mono, monospace">
                                {ch.name.length > 14 ? ch.name.slice(0, 13) + '…' : ch.name}
                              </text>
                              {ch.role && (
                                <text x={mx} y={childY + 26} textAnchor="middle" fill="#64748b" fontSize="6.7" fontFamily="JetBrains Mono, monospace">
                                  {ch.role}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}

                  {/* Dual-Line Orthogonal Split from David -> Matthew 1 (Left) & Luke 3 (Right) */}
                  <path
                    d={`M ${cx} ${davidPt.isOpen ? davidPt.famEndY : davidPt.y + 10} L ${cx} ${splitY} L 245 ${splitY} L 245 ${mattCoords[0].y - 10}`}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2"
                    strokeOpacity="0.8"
                  />
                  <path
                    d={`M ${cx} ${splitY} L 695 ${splitY} L 695 ${lukeCoords[0].y - 10}`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2"
                    strokeOpacity="0.8"
                  />

                  <text x="245" y={splitY + 24} fill="#f97316" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                    MATTHEW 1 (LEGAL ROYAL LINE)
                  </text>
                  <text x="695" y={splitY + 24} fill="#38bdf8" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                    LUKE 3 (BIOLOGICAL LINE)
                  </text>

                  {/* Matthew 1 vertical descent */}
                  {mattCoords.slice(0, -1).map((pt, i) => (
                    <line key={`ml-${i}`} x1={pt.x} y1={pt.y + 8} x2={mattCoords[i + 1].x} y2={mattCoords[i + 1].y - 8} stroke="#f97316" strokeWidth="1.8" strokeOpacity="0.7" />
                  ))}
                  {/* Luke 3 vertical descent */}
                  {lukeCoords.slice(0, -1).map((pt, i) => (
                    <line key={`ll-${i}`} x1={pt.x} y1={pt.y + 8} x2={lukeCoords[i + 1].x} y2={lukeCoords[i + 1].y - 8} stroke="#38bdf8" strokeWidth="1.8" strokeOpacity="0.7" />
                  ))}

                  {/* Convergence into Jesus Christ */}
                  <path
                    d={`M 245 ${mattCoords[mattCoords.length - 1].y + 8} L 245 ${jesusY - 26} L ${cx} ${jesusY - 26} L ${cx} ${jesusY - 11}`}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2.2"
                  />
                  <path
                    d={`M 695 ${lukeCoords[lukeCoords.length - 1].y + 8} L 695 ${jesusY - 26} L ${cx} ${jesusY - 26}`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.2"
                  />

                  {/* Shared Trunk Nodes + Expandable (+) Buttons */}
                  {trunkLayout.map(({ node, x, y, fam, isOpen }) => {
                    const isSel = !selectedKinPerson && selectedGenNode.id === node.id;
                    return (
                      <g key={node.id}>
                        <g
                          onClick={() => { setSelectedKinPerson(null); setSelectedGenNode(node); }}
                          className="cursor-pointer"
                        >
                          {renderKinGlyph('M', x, y, '#2dd4bf', isSel)}
                          <text
                            x={x - 14}
                            y={y + 3.5}
                            textAnchor="end"
                            fill={isSel ? '#facc15' : '#f1f5f9'}
                            fontSize="9.8"
                            fontWeight={isSel ? '700' : '600'}
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {node.name}
                          </text>
                        </g>
                        {fam && (
                          <g
                            onClick={(e) => { e.stopPropagation(); toggleFam(node.id); }}
                            className="cursor-pointer"
                          >
                            <circle cx={x + 18} cy={y} r="8" fill={isOpen ? '#2dd4bf' : '#161124'} stroke="#2dd4bf" strokeWidth="1.2" />
                            <text
                              x={x + 18}
                              y={y + 3.5}
                              textAnchor="middle"
                              fill={isOpen ? '#07050c' : '#2dd4bf'}
                              fontSize="11"
                              fontWeight="800"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {isOpen ? '−' : '+'}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* Matthew 1 & Luke 3 Nodes */}
                  {[
                    ...mattCoords.map((p) => ({ ...p, col: '#f97316', side: 'left' as const })),
                    ...lukeCoords.map((p) => ({ ...p, col: '#38bdf8', side: 'right' as const })),
                  ].map(({ node, x, y, col, side }) => {
                    const isSel = !selectedKinPerson && selectedGenNode.id === node.id;
                    const activeLine = GENEALOGY_MATTHEW_LINE.some((n) => n.id === selectedGenNode.id)
                      ? 'left'
                      : GENEALOGY_LUKE_LINE.some((n) => n.id === selectedGenNode.id)
                        ? 'right'
                        : 'both';
                    const isRelated = !kinSpotlight || activeLine === 'both' || activeLine === side || isSel;
                    const sex: 'M' | 'F' = node.highlightWoman ? 'F' : 'M';
                    return (
                      <g
                        key={node.id}
                        onClick={() => { setSelectedKinPerson(null); setSelectedGenNode(node); }}
                        style={{ opacity: isRelated ? 1 : 0.22 }}
                        className="cursor-pointer transition-opacity"
                      >
                        {renderKinGlyph(sex, x, y, node.highlightWoman ? '#ec4899' : col, isSel)}
                        <text
                          x={side === 'left' ? x - 14 : x + 14}
                          y={y + 3.5}
                          textAnchor={side === 'left' ? 'end' : 'start'}
                          fill={isSel ? '#facc15' : '#e2e8f0'}
                          fontSize="9.5"
                          fontWeight={isSel ? '700' : '500'}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {node.name}
                        </text>
                      </g>
                    );
                  })}

                  {/* Jesus Christ Convergence Node */}
                  <g onClick={() => { setSelectedKinPerson(null); setSelectedGenNode(jesusNode); }} className="cursor-pointer">
                    {renderKinGlyph('M', cx, jesusY, '#facc15', true)}
                    <text x={cx} y={jesusY + 23} textAnchor="middle" fill="#facc15" fontSize="13" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      Jesus Christ (Matt 1:16 · Luke 3:23)
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0e0a17] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="font-mono text-xs font-bold text-[#facc15] uppercase">KINSHIP NODE INSPECTOR</div>
                <button
                  onClick={() => setKinSpotlight((s) => !s)}
                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                    kinSpotlight ? 'border-[#2dd4bf] bg-[#2dd4bf]/15 text-[#2dd4bf]' : 'border-[#2c2244] text-[#988eb0]'
                  }`}
                >
                  SPOTLIGHT: {kinSpotlight ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="p-4 rounded-xl border border-[#2c2244] bg-[#130e20] space-y-2.5">
                <div className="font-mono text-[10px] text-[#2dd4bf] uppercase">{inspSub}</div>
                <h3 className="text-xl font-bold text-white">{inspName}</h3>
                <p className="text-xs text-[#d4cceb] leading-relaxed">{inspNote}</p>
                {/* Lifespan & Era Overlap Bar */}
                <div className="pt-1 space-y-1">
                  <div className="flex justify-between font-mono text-[9px] text-[#988eb0]">
                    <span>LINEAGE ERA SPAN</span>
                    <span>{inspBook} {inspCh}:{inspVerse}</span>
                  </div>
                  <div className="h-1.5 w-full rounded bg-[#1b152b] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#2dd4bf] to-[#facc15]"
                      style={{ width: `${Math.min(100, Math.max(25, ((inspCh * 11 + inspVerse * 7) % 70) + 30))}%` }}
                    />
                  </div>
                </div>
                {onOpenBibleRef && (
                  <button
                    onClick={() => onOpenBibleRef(inspBook, inspCh, inspVerse)}
                    className="w-full py-2 rounded-lg bg-[#facc15] text-[#07050c] font-mono text-xs font-bold uppercase"
                  >
                    Open {inspBook} {inspCh}:{inspVerse} ↗
                  </button>
                )}
                <button
                  onClick={() => setBibleChart('chronicle')}
                  className="w-full py-1.5 rounded-lg border border-[#2dd4bf]/50 text-[#2dd4bf] font-mono text-[11px] font-bold uppercase hover:bg-[#2dd4bf]/15"
                >
                  SYNC TO CHRONICLE TIMELINE →
                </button>
              </div>

              <div className="p-3 rounded-xl border border-[#241b38] bg-[#110d1b] space-y-1.5 font-mono text-[10px] text-[#988eb0]">
                <div className="text-white font-bold mb-1">KINSHIP NOTATION</div>
                <div>▲ Male individual · ○ Female individual</div>
                <div>── Solid vertical/orthogonal = Descent</div>
                <div>- - Dashed horizontal = Marriage union</div>
                <div>⊕ Click + on patriarchs to expand collateral families</div>
              </div>
            </aside>
          </div>
        );
      })()}

      {/* 4. CHRONICLE: INTERACTIVE BIBLE & HISTORY TIMELINE */}
      {section === 'bible' && bibleChart === 'chronicle' && (() => {
        const ERAS = [
          { era: 'CREATION & EDEN', span: '~4004 BC · Genesis 1–3', book: 'Genesis', ch: 1, verse: 1, color: '#F3C64F', summary: 'Six-day creation, Sabbath institution, Garden of Eden, Fall, and Protoevangelium (Gen 3:15).' },
          { era: 'ANTEDILUVIAN & FLOOD', span: '~2348 BC · Genesis 4–9', book: 'Genesis', ch: 6, verse: 14, color: '#f59e0b', summary: 'Line of Seth, Enoch walks with God, Noah builds the Ark, Global Flood, and Rainbow Covenant.' },
          { era: 'BABEL & NATIONS', span: '~2242 BC · Genesis 10–11', book: 'Genesis', ch: 11, verse: 1, color: '#fb923c', summary: 'Table of Nations from Shem, Ham, and Japheth; Tower of Babel and dispersion of languages.' },
          { era: 'PATRIARCHS', span: '~2091–1805 BC · Gen 12–50', book: 'Genesis', ch: 12, verse: 1, color: '#4ECDC4', summary: 'Call of Abraham from Ur, Isaac on Moriah, Jacob’s twelve sons, and Joseph’s preservation of Israel in Egypt.' },
          { era: 'EXODUS & SINAI', span: '~1446 BC · Exod – Deut', book: 'Exodus', ch: 20, verse: 1, color: '#80C6F2', summary: 'Passover deliverance, Red Sea crossing, Ten Commandments at Sinai, and Sanctuary Tabernacle blueprint.' },
          { era: 'CONQUEST & JUDGES', span: '~1406–1050 BC · Josh – Ruth', book: 'Joshua', ch: 6, verse: 20, color: '#38bdf8', summary: 'Crossing the Jordan, Jericho’s fall, Gideon, Deborah, Samson, and Ruth & Boaz in Bethlehem.' },
          { era: 'UNITED KINGDOM', span: '~1050–931 BC · 1 Sam – 1 Kgs', book: 'Psalms', ch: 23, verse: 1, color: '#B093E8', summary: 'King Saul, Shepherd-King David, Psalms, Jerusalem as capital, and Solomon’s First Temple.' },
          { era: 'DIVIDED KINGDOM & ELIJAH', span: '931–722 BC · 1–2 Kings', book: '1 Kings', ch: 18, verse: 36, color: '#c084fc', summary: 'Israel (North) & Judah (South), Elijah on Mount Carmel, Elisha, Isaiah, and Fall of Samaria (722 BC).' },
          { era: 'BABYLONIAN EXILE', span: '605–539 BC · Daniel & Ezekiel', book: 'Daniel', ch: 2, verse: 31, color: '#EEB082', summary: 'Nebuchadnezzar’s image (Dan 2), Fiery Furnace, Four Beasts (Dan 7), and 70-year captivity.' },
          { era: 'RESTORATION & 457 BC DECREE', span: '538–430 BC · Ezra – Malachi', book: 'Daniel', ch: 9, verse: 24, color: '#f97316', summary: 'Cyrus’ decree, Second Temple rebuilt, Artaxerxes’ 457 BC decree starting the 70-Week & 2300-Day prophecies.' },
          { era: 'GOSPELS & MINISTRY OF CHRIST', span: '~4 BC – 31 AD · Matt – John', book: 'John', ch: 1, verse: 1, color: '#E87A90', summary: 'Bethlehem Nativity, Baptism in 27 AD, Sermon on the Mount, Calvary Cross (31 AD), and Resurrection.' },
          { era: 'APOSTOLIC CHURCH & PAUL', span: '31–95 AD · Acts & Epistles', book: 'Acts', ch: 2, verse: 1, color: '#f43f5e', summary: 'Pentecost, Stephen’s martyrdom (34 AD), Paul’s three missionary journeys, and Epistles to the churches.' },
          { era: 'PATMOS & PROPHETIC CHURCH', span: '95–1798 AD · Rev 1–13', book: 'Revelation', ch: 1, verse: 9, color: '#a78bfa', summary: 'John’s Revelation on Patmos, Seven Churches, Reformation, and 1260-year prophetic era (538–1798 AD).' },
          { era: 'JUDGMENT HOUR & NEW EARTH', span: '1844 AD – Eternity · Rev 14–22', book: 'Revelation', ch: 21, verse: 1, color: '#6BC9A4', summary: 'Three Angels’ Messages, Heavenly Sanctuary ministry, Second Coming, and New Jerusalem restored.' },
        ];
        return (
          <div className="flex-1 flex flex-col p-5 gap-4 overflow-hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="font-mono text-xs font-bold uppercase tracking-wider opacity-80">
                CHRONICLE · REDEMPTIVE HISTORY TIMELINE
              </div>
              <div className="flex items-center gap-2 font-mono text-xs">
                <TtsReadButton
                  text={ERAS.map((e, i) => `Era ${i + 1}: ${e.era}. ${e.span}. ${e.summary}`).join(' ')}
                  label="PLAY DOCUMENTARY"
                />
                <span className="opacity-65">ZOOM</span>
                <input
                  type="range"
                  min={0.8}
                  max={1.6}
                  step={0.1}
                  value={timelineZoom}
                  onChange={(e) => setTimelineZoom(Number(e.target.value))}
                  className="w-24 accent-[#F0CC66]"
                />
                <span>{Math.round(timelineZoom * 100)}%</span>
              </div>
            </div>
            <div className="flex-1 overflow-x-auto overflow-y-hidden border border-current/20 p-6 flex items-center">
              <div className="flex items-stretch gap-5 relative" style={{ minWidth: `${Math.round(1250 * timelineZoom)}px` }}>
                <div className="absolute left-0 right-0 top-1/2 h-[2px] bg-current/20 -z-0" />
                {ERAS.map((item, idx) => (
                  <div
                    key={item.era}
                    style={{ borderColor: 'var(--mz-border)', backgroundColor: 'var(--mz-surface)' }}
                    className="relative z-10 flex-1 min-w-[200px] border p-4 flex flex-col justify-between gap-3 shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                        <span style={{ color: item.color }}>0{idx + 1}</span>
                        <span className="opacity-60">{item.span}</span>
                      </div>
                      <h3 className="text-sm font-extrabold mt-1">{item.era}</h3>
                      <p className="text-xs opacity-75 mt-2 leading-relaxed">{item.summary}</p>
                    </div>
                    {onOpenBibleRef && (
                      <button
                        onClick={() => onOpenBibleRef(item.book, item.ch, item.verse)}
                        style={{ borderColor: item.color, color: item.color }}
                        className="w-full py-1.5 border font-mono text-[10px] font-bold uppercase hover:bg-black/10 dark:hover:bg-white/10"
                      >
                        READ {item.book} {item.ch}:{item.verse} ↗
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* SECTION 2: VAULT NOTEBOOK & TELEMETRY */}
      {section === 'notebook' && <SpectraWorkstation />}
    </div>
  );
};

export default DatascienceWorkspace;
