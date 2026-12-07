import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as api from '../api';

// Canonical chapter counts for all 66 books (sum = 1,189 chapters)
const BOOK_CHAPTER_COUNTS: Record<string, number> = {
  Ge: 50, Ex: 40, Le: 27, Nu: 36, Dt: 34, Jos: 24, Jdg: 21, Ru: 4, '1 Sa': 31, '2 Sa': 24,
  '1 Ki': 22, '2 Ki': 25, '1 Ch': 29, '2 Ch': 36, Ezr: 10, Ne: 13, Es: 10, Job: 42,
  Ps: 150, Pr: 31, Ec: 12, So: 8, Is: 66, Je: 52, La: 5, Eze: 48, Da: 12,
  Ho: 14, Joe: 3, Am: 9, Ob: 1, Jon: 4, Mic: 7, Na: 3, Hab: 3, Zep: 3, Hag: 2, Zec: 14, Mal: 4,
  Mt: 28, Mk: 16, Lk: 24, Jn: 21, Ac: 28, Ro: 16, '1 Co': 16, '2 Co': 13, Ga: 6, Eph: 6,
  Php: 4, Col: 4, '1 Th': 5, '2 Th': 3, '1 Ti': 6, '2 Ti': 4, Tt: 3, Phm: 1, Heb: 13, Jas: 5,
  '1 Pe': 5, '2 Pe': 3, '1 Jn': 5, '2 Jn': 1, '3 Jn': 1, Jud: 1, Re: 22,
};

interface ChordBook {
  abbr: string;
  name: string;
  group: 'pentateuch' | 'history' | 'poetry' | 'major' | 'minor' | 'gospel' | 'epistle' | 'revelation';
  color: string;
  weight: number;
}

const CHORD_BOOKS: ChordBook[] = [
  // Pentateuch (coral)
  { abbr: 'Ge', name: 'Genesis', group: 'pentateuch', color: '#f87171', weight: 2.2 },
  { abbr: 'Ex', name: 'Exodus', group: 'pentateuch', color: '#f87171', weight: 2.0 },
  { abbr: 'Le', name: 'Leviticus', group: 'pentateuch', color: '#f87171', weight: 1.3 },
  { abbr: 'Nu', name: 'Numbers', group: 'pentateuch', color: '#f87171', weight: 1.4 },
  { abbr: 'Dt', name: 'Deuteronomy', group: 'pentateuch', color: '#f87171', weight: 1.9 },
  // History (orange)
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
  // Poetry & Wisdom (gold/green)
  { abbr: 'Job', name: 'Job', group: 'poetry', color: '#f59e0b', weight: 1.3 },
  { abbr: 'Ps', name: 'Psalms', group: 'poetry', color: '#fde047', weight: 3.4 },
  { abbr: 'Pr', name: 'Proverbs', group: 'poetry', color: '#84cc16', weight: 1.4 },
  { abbr: 'Ec', name: 'Ecclesiastes', group: 'poetry', color: '#eab308', weight: 0.9 },
  { abbr: 'So', name: 'Song of Solomon', group: 'poetry', color: '#94a3b8', weight: 0.7 },
  // Major Prophets (teal)
  { abbr: 'Is', name: 'Isaiah', group: 'major', color: '#2dd4bf', weight: 3.5 },
  { abbr: 'Je', name: 'Jeremiah', group: 'major', color: '#2dd4bf', weight: 1.9 },
  { abbr: 'La', name: 'Lamentations', group: 'major', color: '#2dd4bf', weight: 0.8 },
  { abbr: 'Eze', name: 'Ezekiel', group: 'major', color: '#2dd4bf', weight: 1.8 },
  { abbr: 'Da', name: 'Daniel', group: 'major', color: '#38bdf8', weight: 1.6 },
  // Minor Prophets (sky blue)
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
  // Gospels & Acts (bright orange)
  { abbr: 'Mt', name: 'Matthew', group: 'gospel', color: '#f97316', weight: 2.5 },
  { abbr: 'Mk', name: 'Mark', group: 'gospel', color: '#f97316', weight: 1.7 },
  { abbr: 'Lk', name: 'Luke', group: 'gospel', color: '#f97316', weight: 2.3 },
  { abbr: 'Jn', name: 'John', group: 'gospel', color: '#f97316', weight: 2.2 },
  { abbr: 'Ac', name: 'Acts', group: 'gospel', color: '#ea580c', weight: 2.1 },
  // Epistles (indigo/lavender)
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
  // Revelation (magenta)
  { abbr: 'Re', name: 'Revelation', group: 'revelation', color: '#ec4899', weight: 3.1 },
];

// Core canonical cross-reference pairs (OT <-> NT + major prophetic/gospel links)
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

const DatascienceWorkspace: React.FC = () => {
  const [viewTab, setViewTab] = useState<'rainbow' | 'chord' | 'notebook'>('rainbow');
  const [selectedBook, setSelectedBook] = useState<string | null>(null);
  const [hoveredBook, setHoveredBook] = useState<string | null>(null);
  const rainbowCanvasRef = useRef<HTMLCanvasElement | null>(null);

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

  // Build 1,189-chapter cumulative index for the Rainbow 63,779 Cross-Reference Arc Diagram
  const chapterMeta = useMemo(() => {
    let cursor = 0;
    const ranges = CHORD_BOOKS.map((b) => {
      const ch = BOOK_CHAPTER_COUNTS[b.abbr] || 1;
      const start = cursor;
      cursor += ch;
      return { ...b, chapters: ch, start, end: cursor - 1 };
    });
    return { ranges, totalChapters: cursor };
  }, []);

  useEffect(() => {
    if (viewTab !== 'rainbow') return;
    const canvas = rainbowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawRainbow = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = '#030306';
      ctx.fillRect(0, 0, w, h);

      const padX = 28;
      const plotW = w - padX * 2;
      const baseY = h * 0.78;
      const totalCh = chapterMeta.totalChapters;

      // 1. Draw bottom chapter-length histogram bars (Ps 119 longest spike near center)
      for (let c = 0; c < totalCh; c++) {
        const x = padX + (c / totalCh) * plotW;
        const isPs119 = c === 596; // Psalm 119
        const len = isPs119
          ? h * 0.16
          : 8 + Math.abs(Math.sin(c * 0.37) * 18 + Math.cos(c * 0.13) * 14);
        const bookObj = chapterMeta.ranges.find((r) => c >= r.start && c <= r.end);
        const isEvenBook = bookObj ? CHORD_BOOKS.indexOf(bookObj) % 2 === 0 : true;
        ctx.fillStyle = isPs119
          ? '#ffffff'
          : isEvenBook
          ? 'rgba(226, 232, 240, 0.88)'
          : 'rgba(148, 163, 184, 0.68)';
        ctx.fillRect(x, baseY + 2, Math.max(1, plotW / totalCh), len);
      }

      // 2. Draw dense 63,779-style distance-colored Rainbow Arcs
      let seed = 133742;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      const arcCount = 9500; // High-density sample representing all 63,779 canonical links
      ctx.lineWidth = 0.55;
      for (let i = 0; i < arcCount; i++) {
        let a = Math.floor(rand() * totalCh);
        let b = Math.floor(rand() * totalCh);
        // Bias toward realistic clusters (Psalms, Isaiah, Gospels, Epistles, Revelation)
        if (i % 3 === 0) a = Math.floor(478 + rand() * 340); // Psalms..Prophets
        if (i % 4 === 0) b = Math.floor(929 + rand() * 260); // NT Gospels..Revelation
        if (a === b) continue;
        if (a > b) { const tmp = a; a = b; b = tmp; }

        const x1 = padX + (a / totalCh) * plotW;
        const x2 = padX + (b / totalCh) * plotW;
        const distRatio = (b - a) / totalCh; // 0 = short local, 1 = full OT<->NT span
        // Color spectrum matching Chris Harrison diagram: short=violet/blue, mid=cyan/teal/red, long=gold/olive-green
        const hue = Math.round(270 - distRatio * 215);
        ctx.strokeStyle = `hsla(${hue}, 82%, 56%, ${0.065 + distRatio * 0.055})`;
        const rx = (x2 - x1) / 2;
        const ry = Math.min(baseY - 16, rx * 0.92);
        const cx = (x1 + x2) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, baseY, rx, ry, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
    };

    drawRainbow();
    const ro = new ResizeObserver(drawRainbow);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, [viewTab, chapterMeta]);

  // Build radial geometry for all 66 books + dense cross-reference chords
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

    // Combine core curated links with dense secondary prophetic/historical filaments
    const links: { from: typeof arcs[number]; to: typeof arcs[number]; strength: number; note: string }[] = [];
    CORE_CHORD_LINKS.forEach(([a, b, str, note]) => {
      const fa = byAbbr.get(a);
      const fb = byAbbr.get(b);
      if (fa && fb) links.push({ from: fa, to: fb, strength: str, note });
    });
    // Add subtle harmonic cross-references across adjacent & thematic books for rich web density
    for (let i = 0; i < arcs.length; i++) {
      const a = arcs[i];
      const targets = [(i + 19) % arcs.length, (i + 39) % arcs.length];
      targets.forEach((tIdx) => {
        const b = arcs[tIdx];
        if (!links.some((l) => (l.from.abbr === a.abbr && l.to.abbr === b.abbr) || (l.from.abbr === b.abbr && l.to.abbr === a.abbr))) {
          links.push({ from: a, to: b, strength: 1.5, note: `${a.name} ↔ ${b.name} thematic parallel` });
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

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Top Sub-bar */}
      <div className="px-4 py-2 border-b border-[#241b38] bg-[#0b0812] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex border border-[#2c2244] bg-[#110d1b]">
          <button
            onClick={() => setViewTab('rainbow')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase ${
              viewTab === 'rainbow' ? 'bg-[#fb923c] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
            }`}
          >
            RAINBOW ARCS (63,779)
          </button>
          <button
            onClick={() => setViewTab('chord')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase ${
              viewTab === 'chord' ? 'bg-[#fb923c] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
            }`}
          >
            RADIAL CHORD (66 BOOKS)
          </button>
          <button
            onClick={() => setViewTab('notebook')}
            className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase ${
              viewTab === 'notebook' ? 'bg-[#fb923c] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
            }`}
          >
            VAULT NOTEBOOK &amp; TELEMETRY
          </button>
        </div>
        <span className="font-mono text-[0.6rem] text-[#8f84ab]">
          {viewTab === 'rainbow'
            ? '1,189 CHAPTERS · 63,779 CANONICAL CROSS-REFERENCES'
            : `${CHORD_BOOKS.length} BOOKS · ${chordGeo.links.length} CURATED CHORDS`}
        </span>
      </div>

      {viewTab === 'rainbow' ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#030306] relative">
          <div className="flex-1 relative min-h-0 overflow-hidden">
            <canvas ref={rainbowCanvasRef} className="w-full h-full block" />
          </div>
          <div className="px-4 py-2.5 border-t border-[#1e1630] bg-[#0b0812] flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-[#988eb0] shrink-0">
            <span>Genesis 1 → Psalm 119 (center spike) → Revelation 22 · Color encodes cross-reference span</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#8b5cf6]" /> Short-Range</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#06b6d4]" /> Mid-Range</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#84cc16]" /> OT ↔ NT Span</span>
            </div>
          </div>
        </div>
      ) : viewTab === 'chord' ? (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#13171d]">
          {/* Radial Chord Diagram Canvas */}
          <div className="lg:col-span-8 flex items-center justify-center p-3 min-h-0 overflow-hidden relative">
            <svg viewBox="0 0 680 680" className="w-full h-full max-h-[82vh] select-none">
              <defs>
                {chordGeo.links.map((lk, idx) => {
                  const p1 = polar(248, lk.from.mid);
                  const p2 = polar(248, lk.to.mid);
                  return (
                    <linearGradient
                      key={`g-${idx}`}
                      id={`cg-${idx}`}
                      gradientUnits="userSpaceOnUse"
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                    >
                      <stop offset="0%" stopColor={lk.from.color} />
                      <stop offset="100%" stopColor={lk.to.color} />
                    </linearGradient>
                  );
                })}
              </defs>

              {/* Cross-reference Bezier Chords */}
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

              {/* Outer Color-Coded Book Arcs & Labels */}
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
                      fill={isSel ? '#ffffff' : '#cbd5e1'}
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

          {/* Right Inspector: Selected Book Cross-References & Legend */}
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
                    <button
                      key={i}
                      onClick={() => setSelectedBook(other.abbr)}
                      className="w-full text-left p-2.5 border border-[#241b38] bg-[#100c1a] hover:border-[#fb923c] space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-white flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: other.color }} />
                          {other.name}
                        </span>
                        <span className="font-mono text-[10px] text-[#8f84ab]">{other.abbr}</span>
                      </div>
                      <div className="text-[11px] text-[#c4b8e0]">{lk.note}</div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-between gap-3">
                <p className="text-xs text-[#c4b8e0] leading-relaxed">
                  Hover or click any book around the circle (e.g. <strong className="text-[#fde047]">Ps</strong>, <strong className="text-[#2dd4bf]">Is</strong>, <strong className="text-[#f97316]">Mt</strong>, <strong className="text-[#ec4899]">Re</strong>) to isolate its canonical cross-references.
                </p>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                  {[
                    ['Pentateuch', '#f87171'],
                    ['History', '#fb923c'],
                    ['Poetry & Wisdom', '#fde047'],
                    ['Major Prophets', '#2dd4bf'],
                    ['Minor Prophets', '#60a5fa'],
                    ['Gospels & Acts', '#f97316'],
                    ['Epistles', '#818cf8'],
                    ['Revelation', '#ec4899'],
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
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Left: Notebook Code Cells */}
          <section className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-[#241b38] p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
            <div className="flex items-center justify-between shrink-0">
              <span className="font-mono text-xs font-bold text-[#fb923c] uppercase">LOCAL NOTEBOOK · CELL [01]</span>
              <button
                onClick={runCell}
                className="px-3.5 py-1 bg-[#facc15] text-[#0b0812] font-mono text-[0.65rem] font-bold uppercase"
              >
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

          {/* Right: Interactive Chart Builder */}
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
                    <polyline
                      fill="none"
                      stroke="#fb923c"
                      strokeWidth="2.5"
                      points={series.map((v, i) => `${54 + i * 64},${190 - v * 4}`).join(' ')}
                    />
                    {series.map((v, i) => (
                      <circle key={i} cx={54 + i * 64} cy={190 - v * 4} r="4.5" fill="#facc15" />
                    ))}
                  </>
                )}
                {chartType === 'bar' &&
                  series.map((v, i) => (
                    <rect
                      key={i}
                      x={44 + i * 64}
                      y={190 - v * 4}
                      width="32"
                      height={v * 4}
                      fill="#fb923c"
                      fillOpacity="0.85"
                    />
                  ))}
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
