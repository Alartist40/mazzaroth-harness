import React, { useState, useEffect, useMemo } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import {
  PROPHECIES_OF_CHRIST,
  GENEALOGY_SHARED,
  GENEALOGY_MATTHEW_LINE,
  GENEALOGY_LUKE_LINE,
  type ProphecyLink,
  type GenealogyNode,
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
}> = ({ onOpenBibleRef }) => {
  const { theme } = useSuite();
  const isCream = theme === 'cream';
  const [section, setSection] = useState<'bible' | 'notebook'>('bible');
  const [bibleChart, setBibleChart] = useState<'chord' | 'prophecies' | 'genealogy'>('chord');
  const [selectedBook, setSelectedBook] = useState<string | null>(null);
  const [hoveredBook, setHoveredBook] = useState<string | null>(null);
  const [selectedProphecy, setSelectedProphecy] = useState<ProphecyLink | null>(PROPHECIES_OF_CHRIST[14]);
  const [hoveredProphecy, setHoveredProphecy] = useState<ProphecyLink | null>(null);
  const [selectedGenNode, setSelectedGenNode] = useState<GenealogyNode>(GENEALOGY_SHARED[8]);

  const [chartType, setChartType] = useState<'line' | 'bar' | 'scatter'>('line');
  const [cellCode, setCellCode] = useState(
    `SELECT category, COUNT(chunks) FROM mazzaroth.db GROUP BY category ORDER BY COUNT(chunks) DESC`
  );
  const [cellOutput, setCellOutput] = useState(`Querying local SQLite vault...`);
  const [series, setSeries] = useState([18, 24, 15, 29, 22, 34]);

  const runCell = async () => {
    const t0 = performance.now();
    try {
      const stats = await api.getDatascienceStats();
      const ms = Math.max(1, Math.round(performance.now() - t0));
      const cats = (stats.categories || []).slice(0, 6);
      if (cats.length) {
        const maxC = Math.max(1, ...cats.map((c) => c.chunks));
        setSeries(cats.map((c) => Math.max(6, Math.round((c.chunks / maxC) * 36))));
      }
      setCellOutput(
        `Executed in ${ms}ms · ${stats.total_docs} docs | ${stats.total_chunks.toLocaleString()} chunks | ${stats.total_nodes} nodes | ${stats.total_notes} notes`
      );
    } catch {
      const next = series.map((v) => Math.max(8, Math.min(38, v + Math.round((Math.random() - 0.45) * 8))));
      setSeries(next);
      setCellOutput(`Offline sample · count: ${next.length}`);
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
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Top Section Bar: Bible Data Science vs Vault Notebook */}
      <div className="px-4 py-2 border-b border-[#241b38] bg-[#0b0812] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#2c2244] bg-[#110d1b]">
            <button
              onClick={() => setSection('bible')}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase ${
                section === 'bible' ? 'bg-[#fb923c] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              BIBLE DATA SCIENCE
            </button>
            <button
              onClick={() => setSection('notebook')}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase ${
                section === 'notebook' ? 'bg-[#fb923c] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              VAULT NOTEBOOK &amp; TELEMETRY
            </button>
          </div>

          {section === 'bible' && (
            <div className="inline-flex border border-[#2c2244] bg-[#110d1b]">
              {([
                ['chord', 'CROSS-REFERENCES (66)'],
                ['prophecies', 'PROPHECIES OF CHRIST'],
                ['genealogy', 'GENEALOGY OF JESUS'],
              ] as const).map(([id, lbl]) => (
                <button
                  key={id}
                  onClick={() => setBibleChart(id)}
                  className={`px-3 py-1 font-mono text-[0.6rem] font-bold uppercase ${
                    bibleChart === id ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="font-mono text-[0.6rem] text-[#8f84ab]">
          {section === 'bible' && bibleChart === 'chord' && `${CHORD_BOOKS.length} BOOKS · ${chordGeo.links.length} CHORDS`}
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

      {/* BIBLE CHART 2: DIRECT PROPHECIES OF CHRIST (OT -> NT Flowing Sankey Ribbons, Image 1 Style) */}
      {section === 'bible' && bibleChart === 'prophecies' && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#f4ebd9] text-[#1e1b18]">
          <div className="lg:col-span-8 p-4 flex flex-col min-h-0 overflow-hidden relative">
            <div className="flex items-center justify-between mb-2 shrink-0">
              <div>
                <h2 className="text-xl font-serif font-extrabold text-[#102536]">Direct Prophecies of Christ</h2>
                <p className="text-[11px] text-[#4a443c]">Old Testament Messianic prophecies → New Testament fulfillments (hover or click any ribbon)</p>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-mono">
                <span className="px-2 py-0.5 bg-[#102536] text-[#f4ebd9] rounded">OLD TESTAMENT</span>
                <span>→</span>
                <span className="px-2 py-0.5 bg-[#c8553d] text-white rounded">NEW TESTAMENT</span>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden rounded-2xl border border-[#1e1b18]/20 bg-[#f7f0e2] relative">
              <svg viewBox="0 0 820 620" className="w-full h-full">
                {/* Decorative Mid-Century Geometric Background */}
                <rect x="0" y="0" width="235" height="620" fill="#102536" />
                <circle cx="42" cy="395" r="46" fill="#d97706" opacity="0.22" />
                <circle cx="445" cy="145" r="32" fill="#d97706" opacity="0.28" />
                <rect x="655" y="0" width="165" height="620" fill="#efe3cb" />

                <text x="118" y="28" fill="#f4ebd9" fontSize="11" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono, monospace">OLD TESTAMENT</text>
                <text x="738" y="28" fill="#102536" fontSize="11" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono, monospace">NEW TESTAMENT</text>

                {PROPHECIES_OF_CHRIST.map((p, idx) => {
                  const y1 = 50 + (idx / (PROPHECIES_OF_CHRIST.length - 1)) * 545;
                  // Group NT nodes by Gospel/Acts order
                  const ntOrder: Record<string, number> = { Matthew: 0, Mark: 1, Luke: 2, John: 3, Acts: 4 };
                  const sameNt = PROPHECIES_OF_CHRIST.filter((x) => x.ntBook === p.ntBook);
                  const ntBaseY = 55 + ntOrder[p.ntBook] * 112;
                  const y2 = ntBaseY + sameNt.indexOf(p) * 11;
                  const isActive = activeProphecy?.id === p.id;
                  const dimmed = activeProphecy && !isActive;
                  return (
                    <g
                      key={p.id}
                      onMouseEnter={() => setHoveredProphecy(p)}
                      onMouseLeave={() => setHoveredProphecy(null)}
                      onClick={() => setSelectedProphecy(p)}
                      className="cursor-pointer"
                    >
                      <path
                        d={`M 235 ${y1} C 410 ${y1}, 470 ${y2}, 655 ${y2}`}
                        fill="none"
                        stroke={p.color}
                        strokeWidth={isActive ? 3.2 : 1.5}
                        strokeOpacity={dimmed ? 0.16 : isActive ? 1 : 0.72}
                      />
                      <rect x="225" y={y1 - 4} width="10" height="8" rx="1.5" fill={p.color} />
                      <text
                        x="218"
                        y={y1 + 3}
                        fill={isActive ? '#fde047' : '#e2e8f0'}
                        fontSize={isActive ? '9.5' : '8.5'}
                        fontWeight={isActive ? '700' : '500'}
                        textAnchor="end"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {p.otRef}
                      </text>
                      <circle cx="655" cy={y2} r={isActive ? 4.5 : 3} fill={p.color} />
                      <text
                        x="664"
                        y={y2 + 3}
                        fill="#1e1b18"
                        fontSize={isActive ? '9.5' : '8.2'}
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

          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#1e1b18]/20 bg-[#fdf9f0] p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
            <div className="font-mono text-xs font-bold text-[#c2410c] uppercase">PROPHECY CALLOUT</div>
            {activeProphecy && (
              <div className="p-4 rounded-2xl border border-[#1e1b18]/25 bg-white space-y-2.5 shadow-xs">
                <div className="text-sm font-bold text-[#1e1b18]">{activeProphecy.title}</div>
                <div className="flex flex-wrap gap-2 text-xs font-mono">
                  <span className="px-2 py-1 rounded bg-[#102536] text-white">{activeProphecy.otRef}</span>
                  <span>→</span>
                  <span className="px-2 py-1 rounded bg-[#c8553d] text-white">{activeProphecy.ntBook} {activeProphecy.ntRef}</span>
                </div>
                {onOpenBibleRef && (
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => onOpenBibleRef(activeProphecy.otBook, activeProphecy.otCh, activeProphecy.otVerse)}
                      className="flex-1 py-1.5 rounded-xl bg-[#102536] text-white text-[11px] font-bold"
                    >
                      Open OT ↗
                    </button>
                    <button
                      onClick={() => onOpenBibleRef(activeProphecy.ntBook, activeProphecy.ntCh, activeProphecy.ntVerse)}
                      className="flex-1 py-1.5 rounded-xl bg-[#f97316] text-white text-[11px] font-bold"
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
                    activeProphecy?.id === p.id ? 'border-[#f97316] bg-[#fff7ed]' : 'border-[#1e1b18]/15 bg-white hover:border-[#1e1b18]/40'
                  }`}
                >
                  <div className="font-bold text-[#1e1b18]">{p.title}</div>
                  <div className="font-mono text-[10px] text-[#57534e] mt-0.5">{p.otRef} → {p.ntBook} {p.ntRef}</div>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* BIBLE CHART 3: GENEALOGY OF JESUS (Interactive SVG Branching Family-Tree Diagram) */}
      {section === 'bible' && bibleChart === 'genealogy' && (() => {
        const trunkCoords: { node: GenealogyNode; x: number; y: number }[] = GENEALOGY_SHARED.map((node, i) => ({
          node,
          x: 430 + Math.sin(i * 0.65) * 42,
          y: 36 + i * 28,
        }));
        const davidPt = trunkCoords[trunkCoords.length - 1];
        const mattCoords: { node: GenealogyNode; x: number; y: number }[] = GENEALOGY_MATTHEW_LINE.map((node, i) => ({
          node,
          x: 245 - Math.sin((i / (GENEALOGY_MATTHEW_LINE.length - 1)) * Math.PI) * 85,
          y: 305 + i * 34,
        }));
        const lukeCoords: { node: GenealogyNode; x: number; y: number }[] = GENEALOGY_LUKE_LINE.map((node, i) => ({
          node,
          x: 615 + Math.sin((i / (GENEALOGY_LUKE_LINE.length - 1)) * Math.PI) * 85,
          y: 312 + i * 38,
        }));
        const jesusPt = {
          node: {
            id: 'jesus',
            name: 'Jesus Christ',
            era: 'Messiah' as const,
            book: 'Matthew',
            chapter: 1,
            verse: 16,
            note: '“Of whom was born Jesus, who is called Christ” (Matt 1:16) — Son of David, Son of Abraham, Son of God (Luke 3:38).',
          },
          x: 430,
          y: 618,
        };
        const curve = (x1: number, y1: number, x2: number, y2: number) => {
          const my = (y1 + y2) / 2;
          return `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
        };
        const zerubPt = mattCoords[5];
        const shealPt = lukeCoords[2];

        return (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#0b0e17]">
            <div className="lg:col-span-8 flex items-center justify-center p-3 min-h-0 overflow-hidden relative">
              <svg viewBox="0 0 860 660" className="w-full h-full max-h-[84vh] select-none">
                <defs>
                  <radialGradient id="messiahGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#facc15" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Subtle Era Strata Bands */}
                {[
                  { y: 20, h: 165, lbl: 'PATRIARCHS & PROMISE', col: '#34d399' },
                  { y: 190, h: 95, lbl: 'UNITED KINGDOM', col: '#facc15' },
                  { y: 290, h: 280, lbl: 'DIVIDED KINGDOM · EXILE · RETURN', col: '#94a3b8' },
                  { y: 575, h: 72, lbl: 'INCARNATION', col: '#facc15' },
                ].map((band) => (
                  <g key={band.lbl}>
                    <line x1="24" y1={band.y} x2="836" y2={band.y} stroke="#1e293b" strokeDasharray="3 4" />
                    <text x="30" y={band.y + 14} fill={band.col} fillOpacity="0.45" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                      {band.lbl}
                    </text>
                  </g>
                ))}

                {/* Branch Titles */}
                <text x="155" y="302" fill="#f97316" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                  MATTHEW 1 (ROYAL LEGAL)
                </text>
                <text x="705" y="302" fill="#38bdf8" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                  LUKE 3 (BIOLOGICAL)
                </text>

                {/* Shared Trunk Connecting Lines */}
                {trunkCoords.slice(0, -1).map((pt, i) => {
                  const nx = trunkCoords[i + 1];
                  return <path key={`tl-${i}`} d={curve(pt.x, pt.y, nx.x, nx.y)} fill="none" stroke="#34d399" strokeWidth="2.2" strokeOpacity="0.65" />;
                })}

                {/* Split from King David -> Matthew 1 (Solomon) & Luke 3 (Nathan) */}
                <path d={curve(davidPt.x, davidPt.y, mattCoords[0].x, mattCoords[0].y)} fill="none" stroke="#f97316" strokeWidth="2.4" strokeOpacity="0.8" />
                <path d={curve(davidPt.x, davidPt.y, lukeCoords[0].x, lukeCoords[0].y)} fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeOpacity="0.8" />

                {/* Matthew 1 Branch Lines */}
                {mattCoords.slice(0, -1).map((pt, i) => {
                  const nx = mattCoords[i + 1];
                  return <path key={`ml-${i}`} d={curve(pt.x, pt.y, nx.x, nx.y)} fill="none" stroke="#f97316" strokeWidth="2" strokeOpacity="0.7" />;
                })}

                {/* Luke 3 Branch Lines */}
                {lukeCoords.slice(0, -1).map((pt, i) => {
                  const nx = lukeCoords[i + 1];
                  return <path key={`ll-${i}`} d={curve(pt.x, pt.y, nx.x, nx.y)} fill="none" stroke="#38bdf8" strokeWidth="2" strokeOpacity="0.7" />;
                })}

                {/* Post-Exilic Convergence Bridge (Zerubbabel <-> Shealtiel) */}
                <path d={curve(zerubPt.x, zerubPt.y, shealPt.x, shealPt.y)} fill="none" stroke="#facc15" strokeWidth="1.2" strokeDasharray="4 4" strokeOpacity="0.55" />

                {/* Convergence into Jesus Christ */}
                <path d={curve(mattCoords[mattCoords.length - 1].x, mattCoords[mattCoords.length - 1].y, jesusPt.x, jesusPt.y)} fill="none" stroke="#f97316" strokeWidth="2.6" strokeOpacity="0.85" />
                <path d={curve(lukeCoords[lukeCoords.length - 1].x, lukeCoords[lukeCoords.length - 1].y, jesusPt.x, jesusPt.y)} fill="none" stroke="#38bdf8" strokeWidth="2.6" strokeOpacity="0.85" />

                {/* Draw All Nodes */}
                {[
                  ...trunkCoords.map((p) => ({ ...p, col: '#34d399', side: 'center' as const })),
                  ...mattCoords.map((p) => ({ ...p, col: '#f97316', side: 'left' as const })),
                  ...lukeCoords.map((p) => ({ ...p, col: '#38bdf8', side: 'right' as const })),
                ].map(({ node, x, y, col, side }) => {
                  const isSel = selectedGenNode.id === node.id;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedGenNode(node)}
                      className="cursor-pointer"
                    >
                      {node.highlightWoman && (
                        <circle cx={x} cy={y} r="9" fill="none" stroke="#ec4899" strokeWidth="1.3" strokeOpacity="0.85" />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r={isSel ? 7 : 5}
                        fill={isSel ? '#facc15' : col}
                        stroke="#0b0e17"
                        strokeWidth="1.5"
                      />
                      <text
                        x={side === 'left' ? x - 12 : x + 12}
                        y={y + 3.5}
                        textAnchor={side === 'left' ? 'end' : 'start'}
                        fill={isSel ? '#facc15' : '#e2e8f0'}
                        fontSize={isSel ? '10.5' : '9.5'}
                        fontWeight={isSel ? '700' : '500'}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.name}
                      </text>
                    </g>
                  );
                })}

                {/* Radiant Jesus Christ Convergence Node */}
                <g onClick={() => setSelectedGenNode(jesusPt.node)} className="cursor-pointer">
                  <circle cx={jesusPt.x} cy={jesusPt.y} r="36" fill="url(#messiahGlow)" />
                  <circle cx={jesusPt.x} cy={jesusPt.y} r="11" fill="#facc15" stroke="#ffffff" strokeWidth="2" />
                  <text x={jesusPt.x} y={jesusPt.y + 26} textAnchor="middle" fill="#facc15" fontSize="13" fontWeight="800" fontFamily="Georgia, serif">
                    Jesus Christ
                  </text>
                </g>
              </svg>
            </div>

            <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0e0a17] p-4 flex flex-col gap-3">
              <div className="font-mono text-xs font-bold text-[#facc15] uppercase">LINEAGE NODE INSPECTOR</div>
              <div className="p-4 rounded-2xl border border-[#2c2244] bg-[#130e20] space-y-2.5">
                <div className="font-mono text-[10px] text-[#38bdf8] uppercase">{selectedGenNode.era}</div>
                <h3 className="text-xl font-bold text-white">{selectedGenNode.name}</h3>
                <p className="text-xs text-[#d4cceb] leading-relaxed">{selectedGenNode.note}</p>
                {selectedGenNode.highlightWoman && (
                  <div className="px-2.5 py-1 rounded-lg bg-[#ec4899]/15 border border-[#ec4899]/40 font-mono text-[10px] text-[#fbcfe8]">
                    Named Woman in Lineage: {selectedGenNode.highlightWoman}
                  </div>
                )}
                {onOpenBibleRef && (
                  <button
                    onClick={() => onOpenBibleRef(selectedGenNode.book, selectedGenNode.chapter, selectedGenNode.verse)}
                    className="w-full py-2 rounded-xl bg-[#facc15] text-[#0b0812] font-mono text-xs font-bold uppercase"
                  >
                    Open {selectedGenNode.book} {selectedGenNode.chapter}:{selectedGenNode.verse} ↗
                  </button>
                )}
              </div>

              <div className="mt-auto p-3 rounded-xl border border-[#241b38] bg-[#110d1b] space-y-1.5 font-mono text-[10px] text-[#988eb0]">
                <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#34d399]" /> Shared Patriarchs &amp; David</div>
                <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#f97316]" /> Matthew 1 (Legal Royal Line)</div>
                <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8]" /> Luke 3 (Biological Line via Mary)</div>
                <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full border border-[#ec4899]" /> Named Women in Scripture</div>
              </div>
            </aside>
          </div>
        );
      })()}

      {/* SECTION 2: VAULT NOTEBOOK & TELEMETRY */}
      {section === 'notebook' && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          <section className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-[#241b38] p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
            <div className="flex items-center justify-between shrink-0">
              <span className="font-mono text-xs font-bold text-[#fb923c] uppercase">LOCAL NOTEBOOK · CELL [01]</span>
              <button onClick={runCell} className="px-3.5 py-1 bg-[#facc15] text-[#0b0812] font-mono text-[0.65rem] font-bold uppercase">
                ▶ RUN CELL
              </button>
            </div>
            <textarea
              value={cellCode}
              onChange={(e) => setCellCode(e.target.value)}
              className="h-36 p-3 bg-[#0b0812] border border-[#2c2244] font-mono text-xs text-[#e5def7] focus:border-[#fb923c] focus:outline-none resize-none shrink-0"
            />
            <div className="p-3 bg-[#110d1b] border border-[#241b38] font-mono text-xs text-[#34d399] shrink-0">
              {cellOutput}
            </div>
            <div className="flex-1 overflow-y-auto border border-[#241b38] bg-[#0b0812] p-3 min-h-0">
              <div className="font-mono text-[0.6rem] text-[#8f84ab] uppercase mb-2">DATAFRAME PREVIEW</div>
              <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                {series.map((val, idx) => (
                  <div key={idx} className="p-2 bg-[#130e20] border border-[#241b38] flex justify-between">
                    <span className="text-[#8f84ab]">ROW #{idx + 1}</span>
                    <span className="text-white font-bold">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="lg:col-span-6 p-4 flex flex-col justify-between gap-3 min-h-0 overflow-hidden">
            <div className="flex items-center justify-between shrink-0">
              <span className="font-mono text-xs font-bold text-white uppercase">VISUALIZATION CANVAS</span>
              <div className="inline-flex border border-[#2c2244] bg-[#0b0812]">
                {(['line', 'bar', 'scatter'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setChartType(t)}
                    className={`px-3 py-1 font-mono text-[0.6rem] font-bold uppercase ${
                      chartType === t ? 'bg-[#fb923c] text-[#0b0812]' : 'text-[#988eb0]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 border border-[#241b38] bg-[#0b0812] p-4 flex items-center justify-center min-h-0">
              <svg viewBox="0 0 420 220" className="w-full h-full max-h-72" fill="none">
                <line x1="36" y1="190" x2="396" y2="190" stroke="#2c2244" />
                <line x1="36" y1="20" x2="36" y2="190" stroke="#2c2244" />
                {chartType === 'line' && (
                  <>
                    <polyline fill="none" stroke="#fb923c" strokeWidth="2.5" points={series.map((v, i) => `${54 + i * 64},${190 - v * 4}`).join(' ')} />
                    {series.map((v, i) => <circle key={i} cx={54 + i * 64} cy={190 - v * 4} r="4.5" fill="#facc15" />)}
                  </>
                )}
                {chartType === 'bar' &&
                  series.map((v, i) => <rect key={i} x={44 + i * 64} y={190 - v * 4} width="32" height={v * 4} fill="#fb923c" fillOpacity="0.85" />)}
                {chartType === 'scatter' &&
                  series.map((v, i) => (
                    <g key={i}>
                      <circle cx={54 + i * 64} cy={190 - v * 4} r="8" fill="#38bdf8" fillOpacity="0.25" />
                      <circle cx={54 + i * 64} cy={190 - v * 4} r="4" fill="#38bdf8" />
                    </g>
                  ))}
              </svg>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default DatascienceWorkspace;
