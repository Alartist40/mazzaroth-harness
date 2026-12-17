import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { EditorialShell } from '../components/EditorialShell';
import { SketchedCard } from '../components/ArchitecturalFrame';
import { InteractiveBookshelf } from '../components/InteractiveBookshelf';
import { useSuite } from '../context/SuiteContext';
import { playClick, playOpen, playSuccess, playToggle, getAmbientMode, setAmbientMode, getAmbientGain, setAmbientGain, type AmbientMode } from '../utils/sfx';
import { usePersistedState } from '../hooks/usePersistedState';
import { awardHabitsXp, recordMasterySeal } from '../utils/habitsReward';
import { awardStudyCard } from '../utils/cardRewards';
import { SanctuaryWalkthrough } from '../components/SanctuaryWalkthrough';
import { FormattedAiText } from '../components/FormattedAiText';
import { BIBLICAL_LANDMARKS } from '../data/biblicalLandmarks';
import { SttMicButton, TtsReadButton, VoicePicker, AmbientBar } from '../components/VoiceControls';
import { BIBLE_UI_TR, SUITE_TO_BIBLE_LANG, localizeBookName, normalizeBookKey } from '../data/bibleLocale';
import {
  loadEgwDevotionalIndex,
  loadEgwDevotionalBook,
  resolveDailyReading,
  flattenEgwSections,
  findEgwCommentaryForChapter,
  loadVol7aAppendices,
  extractScriptureRefs,
  MONTHS,
  type EgwCorpusBookMeta,
  type EgwContentDoc,
} from '../utils/egwCorpus';
import type { BibleVerseEntry, DevotionalItem } from '../types';

const OT_BOOKS = new Set([
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah',
  'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah',
  'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah',
  'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
]);

const CANONICAL_66_BOOKS: { name: string; chapters: number }[] = [
  { name: 'Genesis', chapters: 50 }, { name: 'Exodus', chapters: 40 }, { name: 'Leviticus', chapters: 27 },
  { name: 'Numbers', chapters: 36 }, { name: 'Deuteronomy', chapters: 34 }, { name: 'Joshua', chapters: 24 },
  { name: 'Judges', chapters: 21 }, { name: 'Ruth', chapters: 4 }, { name: '1 Samuel', chapters: 31 },
  { name: '2 Samuel', chapters: 24 }, { name: '1 Kings', chapters: 22 }, { name: '2 Kings', chapters: 25 },
  { name: '1 Chronicles', chapters: 29 }, { name: '2 Chronicles', chapters: 36 }, { name: 'Ezra', chapters: 10 },
  { name: 'Nehemiah', chapters: 13 }, { name: 'Esther', chapters: 10 }, { name: 'Job', chapters: 42 },
  { name: 'Psalms', chapters: 150 }, { name: 'Proverbs', chapters: 31 }, { name: 'Ecclesiastes', chapters: 12 },
  { name: 'Song of Solomon', chapters: 8 }, { name: 'Isaiah', chapters: 66 }, { name: 'Jeremiah', chapters: 52 },
  { name: 'Lamentations', chapters: 5 }, { name: 'Ezekiel', chapters: 48 }, { name: 'Daniel', chapters: 12 },
  { name: 'Hosea', chapters: 14 }, { name: 'Joel', chapters: 3 }, { name: 'Amos', chapters: 9 },
  { name: 'Obadiah', chapters: 1 }, { name: 'Jonah', chapters: 4 }, { name: 'Micah', chapters: 7 },
  { name: 'Nahum', chapters: 3 }, { name: 'Habakkuk', chapters: 3 }, { name: 'Zephaniah', chapters: 3 },
  { name: 'Haggai', chapters: 2 }, { name: 'Zechariah', chapters: 14 }, { name: 'Malachi', chapters: 4 },
  { name: 'Matthew', chapters: 28 }, { name: 'Mark', chapters: 16 }, { name: 'Luke', chapters: 24 },
  { name: 'John', chapters: 21 }, { name: 'Acts', chapters: 28 }, { name: 'Romans', chapters: 16 },
  { name: '1 Corinthians', chapters: 16 }, { name: '2 Corinthians', chapters: 13 }, { name: 'Galatians', chapters: 6 },
  { name: 'Ephesians', chapters: 6 }, { name: 'Philippians', chapters: 4 }, { name: 'Colossians', chapters: 4 },
  { name: '1 Thessalonians', chapters: 5 }, { name: '2 Thessalonians', chapters: 3 }, { name: '1 Timothy', chapters: 6 },
  { name: '2 Timothy', chapters: 4 }, { name: 'Titus', chapters: 3 }, { name: 'Philemon', chapters: 1 },
  { name: 'Hebrews', chapters: 13 }, { name: 'James', chapters: 5 }, { name: '1 Peter', chapters: 5 },
  { name: '2 Peter', chapters: 3 }, { name: '1 John', chapters: 5 }, { name: '2 John', chapters: 1 },
  { name: '3 John', chapters: 1 }, { name: 'Jude', chapters: 1 }, { name: 'Revelation', chapters: 22 },
];

const slugifyBook = (b: string) => b.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const BOOK_COVER_OVERRIDES: Record<string, string> = {
  Matthew: 'matthews_cover.jpeg',
  Isaiah: 'isaiah_cover_1.jpeg',
  Job: 'job_cover_1.jpeg',
  Proverbs: 'proverbs.jpeg',
  'Song of Solomon': 'songs_of_solomon_cover.jpeg',
  Revelation: 'revelations_cover.jpeg',
};

const getBookCoverUrl = (b: string) => {
  const normalized = normalizeBookKey(b);
  if (BOOK_COVER_OVERRIDES[normalized]) return `/resources/${BOOK_COVER_OVERRIDES[normalized]}`;
  const underscoreName = normalized.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  return `/resources/${underscoreName}_cover.jpeg`;
};

const BibleIcon: React.FC<{ name: string; className?: string }> = ({ name, className = 'w-4 h-4' }) => {
  switch (name) {
    case 'book':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4V5z" />
          <path d="M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6V5z" />
        </svg>
      );
    case 'spark':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" />
        </svg>
      );
    case 'poster':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="4" y="3" width="16" height="18" rx="3" />
          <line x1="8" y1="9" x2="16" y2="9" />
          <line x1="8" y1="13" x2="14" y2="13" />
        </svg>
      );
    case 'bookmark':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M6 4h12v16l-6-4-6 4V4z" />
        </svg>
      );
    case 'search':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="11" cy="11" r="6" />
          <line x1="16" y1="16" x2="20" y2="20" />
        </svg>
      );
    case 'bulb':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.1 1.3 1.2 2.1h4.6c.1-.8.5-1.6 1.2-2.1A6 6 0 0 0 12 3z" />
        </svg>
      );
    case 'note':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
};

const DevotionalIllustration: React.FC<{ kind: DevotionalItem['illustration'] }> = ({ kind }) => {
  if (kind === 'faith') {
    return (
      <svg viewBox="0 0 140 110" className="w-32 h-24 shrink-0" fill="none">
        <polygon points="78,0 112,0 92,56" fill="#ffffff" fillOpacity="0.45" />
        <circle cx="92" cy="66" r="8" fill="#1e293b" />
        <path d="M80 76c4-6 20-6 24 0l4 18H76l4-18z" fill="#ffffff" />
      </svg>
    );
  }
  if (kind === 'gifts') {
    return (
      <svg viewBox="0 0 140 110" className="w-32 h-24 shrink-0" fill="none">
        <rect x="26" y="34" width="88" height="34" rx="17" fill="#ffffff" fillOpacity="0.45" />
        <text x="70" y="56" textAnchor="middle" fill="#64748b" fontSize="14" fontWeight="700" fontFamily="sans-serif">
          HOPE
        </text>
      </svg>
    );
  }
  if (kind === 'sin') {
    return (
      <svg viewBox="0 0 140 110" className="w-32 h-24 shrink-0" fill="none">
        <path d="M62 96V76h20V56h20V36h24" stroke="#ffffff" strokeWidth="8" strokeOpacity="0.7" />
        <circle cx="52" cy="48" r="7" fill="#1e293b" />
        <rect x="46" y="56" width="12" height="24" rx="4" fill="#6366f1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 140 110" className="w-32 h-24 shrink-0" fill="none">
      <circle cx="54" cy="42" r="14" fill="#ffffff" fillOpacity="0.55" />
      <circle cx="72" cy="40" r="18" fill="#ffffff" fillOpacity="0.65" />
      <circle cx="92" cy="44" r="13" fill="#ffffff" fillOpacity="0.5" />
      <path d="M56 102L70 62l14 40" fill="#ffffff" fillOpacity="0.4" />
    </svg>
  );
};

const SAMPLE_VERSES: BibleVerseEntry[] = [
  {
    book: 'Genesis',
    chapter: 1,
    verse: 1,
    versions: {
      'EN · Standard': 'In the beginning, the Creator formed the heavens and the earth.',
      'HE · Masoretic': 'בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ',
      'GR · Septuagint': 'Ἐν ἀρχῇ ἐποίησεν ὁ Θεὸς τὸν οὐρανὸν καὶ τὴν γῆν.',
      'ES · Clásica': 'En el principio creó Dios los cielos y la tierra.',
      'JA · 口語訳': 'はじめに神は天と地とを創造された。'
    },
    lexicon: {
      lemma: 'בְּרֵאשִׁית (Bereshit)',
      translit: 'be-re-sheet',
      root: 'רֹאשׁ (Rosh · Head / First)',
      note: 'Denotes the absolute origin of time and ordered creation.'
    }
  },
  {
    book: 'Psalms',
    chapter: 23,
    verse: 1,
    versions: {
      'EN · Standard': 'The Shepherd guides my path; I shall not lack any good provision.',
      'HE · Masoretic': 'מִזְמוֹר לְדָוִד יְהוָה רֹעִי לֹא אֶחְסָר',
      'GR · Septuagint': 'Κύριος ποιμαίνει με καὶ οὐδέν με ὑστερήσει.',
      'ES · Clásica': 'El Señor es mi pastor; nada me faltará.',
      'JA · 口語訳': '主はわたしの牧者であって、わたしには乏しいことがない。'
    },
    lexicon: {
      lemma: 'רֹעִי (Ro’i)',
      translit: 'ro-ee',
      root: 'רָעָה (Ra’ah · Tend / Pasture)',
      note: 'Active participle meaning "the One continually shepherding and tending me."'
    }
  },
  {
    book: 'Proverbs',
    chapter: 3,
    verse: 5,
    versions: {
      'EN · Standard': 'Trust with your whole heart, and do not lean upon your own understanding.',
      'HE · Masoretic': 'בְּטַח אֶל־יְהוָה בְּכָל־לִבֶּךָ וְאֶל־בִּינָתְךָ אַל־תִּשָּׁעֵן',
      'GR · Septuagint': 'Ἴσθι πεποιθὼς ἐν ὅλῃ καρδίᾳ ἐπὶ Θεῷ.',
      'ES · Clásica': 'Fíate de todo tu corazón, y no te apoyes en tu propia prudencia.',
      'JA · 口語訳': '心をつくして主に信頼せよ、自分の知識にたよってはならない。'
    },
    lexicon: {
      lemma: 'בְּטַח (Betach)',
      translit: 'be-takh',
      root: 'בָּטַח (Batach · Rest Securely)',
      note: 'Conveys resting one’s full weight onto a solid, unmoving refuge.'
    }
  },
  {
    book: 'John',
    chapter: 1,
    verse: 5,
    versions: {
      'EN · Standard': 'The light shines in the darkness, and the darkness has not overcome it.',
      'HE · Masoretic': 'וְהָאוֹר בַּחֹשֶׁךְ יָאִיר וְהַחֹשֶׁךְ לֹא הִשִּׂיגוֹ',
      'GR · Septuagint': 'Καὶ τὸ φῶς ἐν τῇ σκοτίᾳ φαίνει, καὶ ἡ σκοτία αὐτὸ οὐ κατέλαβεν.',
      'ES · Clásica': 'La luz en las tinieblas resplandece, y las tinieblas no prevalecieron contra ella.',
      'JA · 口語訳': '光はやみの中に輝いている。そして、やみはこれに勝たなかった。'
    },
    lexicon: {
      lemma: 'κατέλαβεν (Katelaben)',
      translit: 'ka-te-la-ben',
      root: 'καταλαμβάνω (Grasp / Extinguish)',
      note: 'Carries the dual sense of neither extinguishing nor comprehending the light.'
    }
  }
];

let cachedDevotionals: DevotionalItem[] | null = null;
let cachedStrongs: { strongs: string; language: string; lemma: string; transliteration: string; definition: string }[] | null = null;

const BibleWorkspace: React.FC<{ initialRef?: { book: string; chapter: number; verse?: number } }> = ({ initialRef }) => {
  const suite = useSuite();
  const bt = BIBLE_UI_TR[suite.lang] || BIBLE_UI_TR.en;
  const bName = (canonical: string) => localizeBookName(canonical, suite.lang);
  const [devotionals, setDevotionals] = useState<DevotionalItem[]>(() => cachedDevotionals || []);
  useEffect(() => {
    if (cachedDevotionals) return;
    fetch('/resources/catalogs/devotionals.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) {
          cachedDevotionals = data;
          setDevotionals(data);
        }
      })
      .catch(() => {});
  }, []);
  const [tab, setTab] = useState<'library' | 'read' | 'devotionals' | 'poster' | 'saved' | 'sanctuary'>(initialRef ? 'read' : 'library');
  const [ambient, setAmbient] = useState<AmbientMode>(() => getAmbientMode());
  const [ambientVol, setAmbientVol] = useState<number>(() => getAmbientGain());
  const [sleepTimer, setSleepTimer] = useState<boolean>(false);
  const [dualVoiceBusy, setDualVoiceBusy] = useState<boolean>(false);
  const [reciteResult, setReciteResult] = useState<{ spoken: string; score: number } | null>(null);
  const [showMeasures, setShowMeasures] = useState(false);
  const [measureQty, setMeasureQty] = useState(1);
  const [memoryEchoOpen, setMemoryEchoOpen] = useState(false);
  const [memoryRatio, setMemoryRatio] = useState<0.25 | 0.5 | 0.75>(0.25);
  const [memoryRevealed, setMemoryRevealed] = useState<number[]>([]);
  const [theme, setTheme] = useState<'sage' | 'sandstone' | 'parchment' | 'obsidian' | 'twilight' | 'abyss'>(
    suite.theme === 'cream' ? 'sandstone' : 'obsidian'
  );
  useEffect(() => {
    setTheme(suite.theme === 'cream' ? 'sandstone' : 'obsidian');
  }, [suite.theme]);
  const [book, setBook] = useState(initialRef?.book || 'Psalms');
  const [chapter, setChapter] = useState(initialRef?.chapter || 23);
  const [verseNum, setVerseNum] = useState(initialRef?.verse || 1);
  const [testamentFilter, setTestamentFilter] = useState<'all' | 'ot' | 'nt'>('all');
  const [bibleShelfMode, setBibleShelfMode] = useState<'shelf' | 'grid'>('shelf');
  const [showStudyDrawer, setShowStudyDrawer] = useState(false);
  const [strongsQuery, setStrongsQuery] = useState('');
  const [strongsData, setStrongsData] = useState(() => cachedStrongs || []);
  useEffect(() => {
    if (!showStudyDrawer || cachedStrongs) return;
    fetch('/resources/catalogs/strongs-lexicon.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((arr) => {
        if (Array.isArray(arr)) {
          cachedStrongs = arr;
          setStrongsData(arr);
        }
      })
      .catch(() => {});
  }, [showStudyDrawer]);
  const strongsMatches = useMemo(() => {
    const q = strongsQuery.trim().toLowerCase();
    if (!q || !strongsData.length) return [];
    return strongsData
      .filter(
        (e) =>
          e.strongs.toLowerCase() === q ||
          e.strongs.toLowerCase().startsWith(q) ||
          e.transliteration.toLowerCase().includes(q) ||
          e.definition.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [strongsQuery, strongsData]);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const [chapterMediaFailed, setChapterMediaFailed] = useState(false);
  const [langA, setLangA] = useState('EN · Standard');
  const [langB, setLangB] = useState('HE · Masoretic');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlights, setHighlights] = usePersistedState<Record<string, string>>('mazzaroth_bible_highlights', { 'Psalms-23-1': '#fef08a' });
  const [notes, setNotes] = usePersistedState<Record<string, string>>('mazzaroth_bible_notes', {
    'Psalms-23-1': 'Active participle Ro’i emphasizes continual personal guidance.'
  });
  const [noteDraft, setNoteDraft] = useState('Active participle Ro’i emphasizes continual personal guidance.');
  const [leftNavTab, setLeftNavTab] = useState<'books' | 'search'>('books');
  const [rightNavTab, setRightNavTab] = useState<'lexicon' | 'notes'>('lexicon');
  const [mobileReaderPane, setMobileReaderPane] = useState<'books' | 'reader' | 'study'>('reader');
  const [selectedDevotional, setSelectedDevotional] = useState<DevotionalItem | null>(null);
  const [devSubTab, setDevSubTab] = useState<'Prayer' | 'Wisdom' | 'Quiz' | 'Reflection'>('Wisdom');
  const [completedDevs, setCompletedDevs] = usePersistedState<Record<string, boolean>>('mazzaroth_bible_devotionals', {});
  const [pinnedDevs, setPinnedDevs] = usePersistedState<Record<string, { title: string; book: string; snippet: string }>>('mazzaroth_saved_devotionals', {});
  const [devFilter, setDevFilter] = useState<'All' | 'Peace' | 'Courage' | 'Prayer' | 'Prophecy' | 'Youth' | 'Healing'>('All');
  const [egwDevBooks, setEgwDevBooks] = useState<EgwCorpusBookMeta[]>([]);
  const [selectedEgwDevMeta, setSelectedEgwDevMeta] = useState<EgwCorpusBookMeta | null>(null);
  const [selectedEgwDevDoc, setSelectedEgwDevDoc] = useState<EgwContentDoc | null>(null);
  const [egwDevLoading, setEgwDevLoading] = useState(false);
  const [egwSectionIdx, setEgwSectionIdx] = useState<number>(0);
  const [showCommentaryDrawer, setShowCommentaryDrawer] = useState(false);
  const [chapterCommentary, setChapterCommentary] = useState<{ volumeTitle: string; section: { title: string; text: string }; source?: string; epub_file?: string; reader_url?: string } | null>(null);
  const [commentaryLoading, setCommentaryLoading] = useState(false);
  const [vol7aDoc, setVol7aDoc] = useState<EgwContentDoc | null>(null);
  const [showVol7a, setShowVol7a] = useState(false);
  const [vol7aIdx, setVol7aIdx] = useState(0);

  useEffect(() => {
    if (tab !== 'devotionals' || egwDevBooks.length > 0) return;
    loadEgwDevotionalIndex().then(setEgwDevBooks);
  }, [tab, egwDevBooks.length]);

  // Auto-check whether the open Bible chapter has an EGW Commentary section (lights up [EGW] badge)
  useEffect(() => {
    let alive = true;
    setCommentaryLoading(true);
    findEgwCommentaryForChapter(book, chapter)
      .then((res) => { if (alive) setChapterCommentary(res); })
      .finally(() => { if (alive) setCommentaryLoading(false); });
    return () => { alive = false; };
  }, [book, chapter]);

  const openEgwDevotional = async (meta: EgwCorpusBookMeta, randomStart = false) => {
    playOpen();
    setSelectedDevotional(null);
    setSelectedEgwDevMeta(meta);
    setEgwDevLoading(true);
    const doc = await loadEgwDevotionalBook(meta);
    setSelectedEgwDevDoc(doc);
    if (doc) {
      const total = flattenEgwSections(doc).length;
      setEgwSectionIdx(randomStart && total > 1 ? Math.floor(Math.random() * total) : 0);
    } else {
      setEgwSectionIdx(0);
    }
    setEgwDevLoading(false);
  };
  // Rich Poster Studio State (Figma-style icon inspector + drag positioning + presets)
  const [posterBg, setPosterBg] = useState('linear-gradient(135deg, #2d3a36 0%, #526860 100%)');
  const [posterImg, setPosterImg] = useState<string | null>(null);
  const [posterDim, setPosterDim] = useState(0.35);
  const [posterRatio, setPosterRatio] = useState<'1:1' | '4:3' | '16:9' | '3:4' | '9:16'>('4:3');
  const [posterFont, setPosterFont] = useState<'serif' | 'sans' | 'mono' | 'italic'>('serif');
  const [posterAlign, setPosterAlign] = useState<'left' | 'center' | 'right'>('center');
  const [posterVAlign, setPosterVAlign] = useState<'start' | 'center' | 'end'>('center');
  const [posterTextColor, setPosterTextColor] = useState('#ffffff');
  const [posterFontSize, setPosterFontSize] = useState<number>(22);
  const [posterLineHeight, setPosterLineHeight] = useState<number>(1.45);
  const [posterFrame, setPosterFrame] = useState<boolean>(true);
  const [posterOffset, setPosterOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const posterDragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false, startX: 0, startY: 0, origX: 0, origY: 0,
  });
  const [posterPresets, setPosterPresets] = useState<
    { name: string; bg: string; font: 'serif' | 'sans' | 'mono' | 'italic'; color: string; frame: boolean }[]
  >([
    { name: 'Editorial Sage', bg: 'linear-gradient(135deg, #2d3a36 0%, #526860 100%)', font: 'serif', color: '#ffffff', frame: true },
    { name: 'Midnight Gold', bg: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)', font: 'italic', color: '#fef3c7', frame: true },
    { name: 'Parchment Ink', bg: 'linear-gradient(135deg, #f5f0e6 0%, #e5d8c0 100%)', font: 'serif', color: '#1e293b', frame: true },
  ]);
  const [posterEndVerse, setPosterEndVerse] = useState(1);
  const [posterCustomText, setPosterCustomText] = useState('');
  const verseElRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!initialRef) return;
    setTab('read');
    setBook(initialRef.book);
    setChapter(initialRef.chapter);
    setVerseNum(initialRef.verse || 1);
  }, [initialRef]);

  useEffect(() => {
    setChapterMediaFailed(false);
  }, [book, chapter]);

  // Esc returns to Library; [ and ] step Prev/Next Chapter in Reader
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (tab === 'read') {
        if (e.key === 'Escape') setTab('library');
        else if (e.key === '[' && chapter > 1) { setChapter(chapter - 1); setVerseNum(1); }
        else if (e.key === ']') { setChapter(chapter + 1); setVerseNum(1); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, chapter]);

  const scrollToVerse = (vNum: number) => {
    setVerseNum(vNum);
    setNoteDraft(notes[`${book}-${chapter}-${vNum}`] || '');
    setTimeout(() => {
      verseElRefs.current[vNum]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 30);
  };

  // Live 66-language / 226-translation Scripture Backend State
  const [liveLangs, setLiveLangs] = useState<api.ScriptureLanguageInfo[]>([]);
  const [selLangA, setSelLangA] = useState(() => SUITE_TO_BIBLE_LANG[suite.lang] || 'eng');
  const [selVerA, setSelVerA] = useState(suite.lang === 'ja' ? 'kougo' : 'kjv');
  const [versAOptions, setVersAOptions] = useState<string[]>(['kjv']);
  const [selLangB, setSelLangB] = useState(suite.lang === 'ja' ? 'eng' : 'jpn');
  const [selVerB, setSelVerB] = useState(suite.lang === 'ja' ? 'kjv' : 'kougo');
  useEffect(() => {
    const mapped = SUITE_TO_BIBLE_LANG[suite.lang] || 'eng';
    setSelLangA(mapped);
    setSelLangB(mapped === 'eng' ? 'jpn' : 'eng');
  }, [suite.lang]);
  const [versBOptions, setVersBOptions] = useState<string[]>([]);
  const [liveBooks, setLiveBooks] = useState<{ name: string; chapters: number }[]>([]);
  const [liveVersesA, setLiveVersesA] = useState<string[]>([]);
  const [liveVersesB, setLiveVersesB] = useState<string[]>([]);
  const [bibleAiAnswer, setBibleAiAnswer] = useState('');
  const [bibleAiLoading, setBibleAiLoading] = useState(false);
  const bibleLoadedRef = useRef(false);

  useEffect(() => {
    api.getScriptureLanguages().then((list) => {
      if (Array.isArray(list) && list.length) setLiveLangs(list);
    }).catch(() => {});
    api.getBibleState().then((st) => {
      if (st?.highlights && typeof st.highlights === 'object') setHighlights(st.highlights);
      if (st?.notes && typeof st.notes === 'object') setNotes(st.notes);
      bibleLoadedRef.current = true;
    }).catch(() => { bibleLoadedRef.current = true; });
  }, []);

  useEffect(() => {
    if (!bibleLoadedRef.current) return;
    const t = setTimeout(() => { api.saveBibleState({ highlights, notes }).catch(() => {}); }, 400);
    return () => clearTimeout(t);
  }, [highlights, notes]);

  useEffect(() => {
    api.getScriptureVersions(selLangA).then((vs) => {
      if (vs.length) {
        setVersAOptions(vs);
        const v = vs.includes(selVerA) ? selVerA : vs[0];
        setSelVerA(v);
        api.getScriptureMeta(selLangA, v).then((m) => {
          if (Array.isArray(m?.books) && m.books.length) setLiveBooks(m.books);
        }).catch(() => {});
      }
    }).catch(() => {});
  }, [selLangA]);

  useEffect(() => {
    api.getScriptureVersions(selLangB).then((vs) => {
      if (vs.length) {
        setVersBOptions(vs);
        if (!vs.includes(selVerB)) setSelVerB(vs[0]);
      }
    }).catch(() => {});
  }, [selLangB]);

  useEffect(() => {
    api.getScriptureChapter(selLangA, selVerA, book, chapter)
      .then((res) => setLiveVersesA(res.verses || []))
      .catch(() => setLiveVersesA([]));
    if (selVerB) {
      api.getScriptureChapter(selLangB, selVerB, book, chapter)
        .then((res) => setLiveVersesB(res.verses || []))
        .catch(() => setLiveVersesB([]));
    }
  }, [selLangA, selVerA, selLangB, selVerB, book, chapter]);

  const askBibleAi = async () => {
    const vText = liveVersesA[verseNum - 1] || currentVerse.versions[langA] || '';
    setBibleAiLoading(true);
    setBibleAiAnswer('Consulting Mazzaroth Archive...');
    let acc = '';
    try {
      await api.askVaultStream(
        `Explain the historical and textual context of ${book} ${chapter}:${verseNum} ("${vText.slice(0, 200)}") concisely.`,
        {
          model: 'ecliptic-2b:latest',
          worker: 'archivist',
          onToken: (tok) => { acc += tok; setBibleAiAnswer(acc); }
        }
      );
    } catch (e: any) {
      setBibleAiAnswer(`Offline AI error: ${e?.message || 'unavailable'}`);
    }
    setBibleAiLoading(false);
  };

  const currentVerse = useMemo(
    () => SAMPLE_VERSES.find((v) => v.book === book) || SAMPLE_VERSES[1],
    [book]
  );

  const verseKey = `${book}-${chapter}-${verseNum}`;

  const recalledVerses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SAMPLE_VERSES;
    return SAMPLE_VERSES.filter(
      (v) =>
        v.book.toLowerCase().includes(q) ||
        Object.values(v.versions).some((txt) => txt.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  // Universal Mazzaroth Theme Tokens (Cream, Night, Catacomb, Amethyst)
  const isDarkTheme = suite.theme !== 'cream';
  const shellClasses = 'bg-[var(--mz-bg)] text-[var(--mz-ink)]';
  const cardClasses = 'bg-[var(--mz-surface)] border-[var(--mz-border)] text-[var(--mz-ink)]';
  const accentBtnClass = isDarkTheme
    ? 'bg-[var(--mz-accent)] text-[#141218] font-bold border border-[var(--mz-accent)]'
    : 'bg-[#D7C094] text-[#221C16] font-bold border border-[#2B241C]/60';
  const accentTextClass = 'text-[var(--mz-accent)]';

  const pillSelectBtn =
    'bg-[var(--mz-surface)] text-[var(--mz-ink)] border border-[var(--mz-border)] hover:opacity-90';
  const pillSelectMenu =
    'bg-[var(--mz-surface)] border-[var(--mz-border)] text-[var(--mz-ink)]';

  const versionKeys = Object.keys(currentVerse.versions);

  return (
    <EditorialShell
      brandTitle="BIBLE"
      brandAccent="#facc15"
      tone={isDarkTheme ? 'dark' : 'cream'}
      activeNav={tab}
      onSelectNav={(id) => setTab(id as typeof tab)}
      aiContextPrefix={`Scripture (${book} ${chapter}:${verseNum})`}
      aiPlaceholder={`Ask AI about ${book} ${chapter}...`}
      navItems={[
        { id: 'library', label: bt.library, icon: <BibleIcon name="book" className="w-4 h-4" /> },
        { id: 'read', label: bt.reader, icon: <BibleIcon name="bulb" className="w-4 h-4" /> },
        { id: 'devotionals', label: bt.devotion, icon: <BibleIcon name="spark" className="w-4 h-4" /> },
        { id: 'poster', label: bt.poster, icon: <BibleIcon name="poster" className="w-4 h-4" /> },
        { id: 'sanctuary', label: 'Sanctuary 3D', icon: <BibleIcon name="spark" className="w-4 h-4" /> },
        { id: 'saved', label: `${bt.saved} (${Object.keys(highlights).length})`, icon: <BibleIcon name="bookmark" className="w-4 h-4" /> },
      ]}
    >
    <div className={`flex-1 flex flex-col min-h-0 overflow-hidden transition-colors ${shellClasses}`}>
      {/* Subtle Reference Strip + Procedural Ambient Soundscapes */}
      <div className="px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0 border-b border-current/10">
        <span className="text-xs font-mono font-bold uppercase tracking-wider opacity-70">
          {bName(book)} {chapter}:{verseNum} · {tab.toUpperCase()}
        </span>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          <VoicePicker />
          <TtsReadButton
            text={(liveVersesA.length > 0 ? liveVersesA : [String(currentVerse.versions[langA] || '')]).join(' ')}
            label="BIBLE AUDIO"
            lang={suite.lang}
          />
          <button
            type="button"
            onClick={async () => {
              if (dualVoiceBusy) { api.stopSpeech(); setDualVoiceBusy(false); return; }
              setDualVoiceBusy(true);
              const list = (liveVersesA.length > 0 ? liveVersesA : [String(currentVerse.versions[langA] || '')]).slice(0, 6);
              for (let i = 0; i < list.length; i++) {
                await api.speakOffline(String(list[i]), i % 2 === 0 ? 'marius' : 'fantine', 'en');
              }
              setDualVoiceBusy(false);
            }}
            className={`px-2 py-0.5 border uppercase ${dualVoiceBusy ? accentBtnClass : 'border-current/25 opacity-75 hover:opacity-100'}`}
            title="Dramatic Dual-Voice Reader"
          >
            {dualVoiceBusy ? '■ DUAL' : 'DUAL-VOICE'}
          </button>
          <button
            type="button"
            onClick={async () => {
              const enV = String(liveVersesA[verseNum - 1] || currentVerse.versions[langA] || '');
              const jaV = String(liveVersesB[verseNum - 1] || currentVerse.versions['ja'] || '');
              if (enV) await api.speakOffline(enV, 'fantine', 'en');
              if (jaV) await api.speakOffline(jaV, 'fantine', 'ja');
            }}
            className="px-2 py-0.5 border border-current/25 opacity-75 hover:opacity-100 uppercase"
            title="Bilingual Echo: Listen EN then JA"
          >
            ECHO EN→JA
          </button>
          <AmbientBar />
          <button
            type="button"
            onClick={() => {
              playToggle();
              if (!sleepTimer) {
                setAmbientMode('campfire');
                setAmbient('campfire');
                setSleepTimer(true);
                setTimeout(() => { setAmbientMode('off'); setAmbient('off'); setSleepTimer(false); }, 600000);
              } else {
                setSleepTimer(false);
              }
            }}
            className={`px-2 py-0.5 border uppercase ${sleepTimer ? accentBtnClass : 'border-current/20 opacity-65 hover:opacity-100'}`}
            title="10-minute Campfire Devotional Timer"
          >
            {sleepTimer ? '10M ON' : '10M SLEEP'}
          </button>
          <select
            defaultValue=""
            onChange={(e) => {
              const lm = BIBLICAL_LANDMARKS.find((l) => l.id === e.target.value);
              if (lm) {
                playSuccess();
                suite.setPinnedCoords({ lat: lm.lat, lon: lm.lon, label: `Biblical: ${lm.name}` });
                window.dispatchEvent(new CustomEvent('mazzaroth:open-module', { detail: { moduleId: 'astrolabe' } }));
              }
            }}
            className="h-6 px-1.5 border border-current/25 bg-transparent text-[10px] uppercase"
            title="Flyover Biblical Landmarks in Astrolabe"
          >
            <option value="" className="bg-[#18161E]">BIBLICAL ATLAS ↗</option>
            {BIBLICAL_LANDMARKS.map((lm) => (
              <option key={lm.id} value={lm.id} className="bg-[#18161E]">
                {lm.name}
              </option>
            ))}
          </select>
          <select
            defaultValue=""
            onChange={(e) => {
              const map: Record<string, [string, number]> = {
                Courage: ['Joshua', 1],
                Peace: ['Psalms', 23],
                Wisdom: ['Proverbs', 3],
                Gratitude: ['Psalms', 100],
                Comfort: ['Isaiah', 40],
              };
              const target = map[e.target.value];
              if (target) {
                playClick();
                setBook(target[0]);
                setChapter(target[1]);
                setVerseNum(1);
                setTab('read');
              }
            }}
            className="h-6 px-1.5 border border-current/25 bg-transparent text-[10px] uppercase"
            title="Scripture Topic & Emotion Compass"
          >
            <option value="" className="bg-[#18161E]">COMPASS</option>
            <option value="Courage" className="bg-[#18161E]">Courage (Josh 1)</option>
            <option value="Peace" className="bg-[#18161E]">Peace (Ps 23)</option>
            <option value="Wisdom" className="bg-[#18161E]">Wisdom (Prov 3)</option>
            <option value="Gratitude" className="bg-[#18161E]">Gratitude (Ps 100)</option>
            <option value="Comfort" className="bg-[#18161E]">Comfort (Isa 40)</option>
          </select>
          <button
            type="button"
            onClick={() => setShowMeasures((v) => !v)}
            className={`px-2 py-0.5 border uppercase ${showMeasures ? accentBtnClass : 'border-current/25 opacity-75 hover:opacity-100'}`}
          >
            MEASURES
          </button>
        </div>
      </div>

      {showMeasures && (
        <div className="px-4 py-2 border-b border-current/15 flex flex-wrap items-center gap-3 font-mono text-[10px] shrink-0">
          <label className="flex items-center gap-1.5">
            <span>QTY: <strong>{measureQty}</strong></span>
            <input type="range" min={1} max={300} value={measureQty} onChange={(e) => setMeasureQty(Number(e.target.value))} className="w-24 accent-[#F0CC66]" />
          </label>
          <span><strong>{measureQty} Cubit</strong> = {(measureQty * 0.45).toFixed(1)} m</span>
          <span><strong>{measureQty} Talent</strong> = {(measureQty * 34).toFixed(0)} kg</span>
          <span><strong>{measureQty} Shekel</strong> = {(measureQty * 11.4).toFixed(1)} g</span>
          <span><strong>{measureQty} Ephah</strong> = {(measureQty * 22).toFixed(0)} L</span>
          <span><strong>{measureQty} Denarius</strong> = {measureQty} day(s) wage</span>
        </div>
      )}

      {tab === 'sanctuary' && <SanctuaryWalkthrough isCream={!isDarkTheme} />}

      {/* TAB 0: EDITORIAL 66-BOOK COVER LIBRARY (Images 3 & 4 Style) */}
      {tab === 'library' && (() => {
        const allBooksList = liveBooks.length ? liveBooks : CANONICAL_66_BOOKS;
        const q = searchQuery.trim().toLowerCase();
        const filteredBooks = allBooksList.filter((b) => {
          const tOk =
            testamentFilter === 'all' ||
            (testamentFilter === 'ot' ? OT_BOOKS.has(normalizeBookKey(b.name)) : !OT_BOOKS.has(normalizeBookKey(b.name)));
          const loc = bName(b.name).toLowerCase();
          const qOk = !q || b.name.toLowerCase().includes(q) || loc.includes(q);
          return tOk && qOk;
        });
        const coverPalettes = [
          'linear-gradient(155deg, #1e3a3a 0%, #2d5a4c 100%)',
          'linear-gradient(155deg, #5c2d1e 0%, #9a4a2e 100%)',
          'linear-gradient(155deg, #272343 0%, #4b4376 100%)',
          'linear-gradient(155deg, #3d2c1e 0%, #7c5836 100%)',
          'linear-gradient(155deg, #172554 0%, #1d4ed8 100%)',
          'linear-gradient(155deg, #4c1d3d 0%, #831843 100%)',
        ];
        return (
          <div className={`flex-1 flex flex-col p-4 sm:p-6 gap-4 min-h-0 overflow-hidden ${isDarkTheme ? 'bg-[#141218] text-[#F2ECE1]' : 'bg-[#EFE1C6] text-[#221C16]'}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  ['all', `${bt.everything} (${allBooksList.length})`],
                  ['ot', `${bt.oldTestament} (39)`],
                  ['nt', `${bt.newTestament} (27)`],
                ] as const).map(([f, lbl]) => (
                  <button
                    key={f}
                    onClick={() => setTestamentFilter(f)}
                    className={`px-3 py-1.5 border font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
                      testamentFilter === f
                        ? isDarkTheme
                          ? 'bg-[#F2B26C] text-[#141218] border-[#F2B26C]'
                          : 'bg-[#D7C094]/90 text-[#221C16] border-[#2B241C]/70'
                        : isDarkTheme
                        ? 'bg-[#1C1922] border-[#EBE4D6]/25 text-[#EBE4D6]/80 hover:border-[#F2B26C]'
                        : 'bg-[#F3E5C8]/75 border-[#2B241C]/40 text-[#221C16] hover:border-[#2B241C]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className={`inline-flex border ${isDarkTheme ? 'border-[#EBE4D6]/25 bg-[#1C1922]' : 'border-[#2B241C]/45 bg-[#F3E5C8]/85'}`}>
                  {(['shelf', 'grid'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setBibleShelfMode(m)}
                      className={`px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase ${
                        bibleShelfMode === m
                          ? isDarkTheme ? 'bg-[#F2B26C] text-[#141218]' : 'bg-[#2B241C] text-[#EFE1C6]'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      {m === 'shelf' ? (suite.lang === 'ja' ? '本棚' : 'SHELF') : (suite.lang === 'ja' ? '一覧' : 'GRID')}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={bt.searchBook}
                  className={`h-8 w-48 sm:w-56 px-3 border text-xs focus:outline-none ${
                    isDarkTheme
                      ? 'bg-[#1C1922] border-[#EBE4D6]/25 text-[#F2ECE1] placeholder-[#EBE4D6]/45'
                      : 'bg-[#F3E5C8]/85 border-[#2B241C]/45 text-[#221C16] placeholder-[#221C16]/50'
                  }`}
                />
              </div>
            </div>

            {bibleShelfMode === 'shelf' ? (
              <InteractiveBookshelf
                isCream={!isDarkTheme}
                readLabel={bt.readBook}
                books={filteredBooks.map((b, idx) => ({
                  id: b.name,
                  title: bName(b.name),
                  badge: OT_BOOKS.has(normalizeBookKey(b.name)) ? 'OT' : 'NT',
                  subtitle: `${b.chapters} ${bt.chapters}`,
                  coverUrl: getBookCoverUrl(b.name),
                  coverGrad: coverPalettes[idx % coverPalettes.length],
                  active: b.name === book,
                }))}
                onOpenBook={(bookId) => {
                  playOpen();
                  setBook(bookId);
                  setChapter(1);
                  setVerseNum(1);
                  setNoteDraft(notes[`${bookId}-1-1`] || '');
                  setTab('read');
                }}
              />
            ) : (
            <div className="flex-1 overflow-y-auto pr-1 min-h-0">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 pb-6 items-stretch">
                {filteredBooks.map((b, idx) => {
                  const slug = slugifyBook(b.name);
                  const isOt = OT_BOOKS.has(normalizeBookKey(b.name));
                  const isActiveBook = b.name === book;
                  return (
                    <SketchedCard
                      key={b.name}
                      isDark={isDarkTheme}
                      className={`p-2.5 h-full flex flex-col justify-between gap-2.5 ${isActiveBook ? 'ring-1 ring-[#9E5B14]' : ''}`}
                    >
                      <button
                        onClick={() => {
                          playOpen();
                          setBook(b.name);
                          setChapter(1);
                          setVerseNum(1);
                          setNoteDraft(notes[`${b.name}-1-1`] || '');
                          setTab('read');
                        }}
                        style={{ background: coverPalettes[idx % coverPalettes.length] }}
                        className="relative w-full aspect-[2/3] overflow-hidden border border-[#2B241C]/35 flex flex-col justify-between p-3 text-left text-white group"
                      >
                        {!failedCovers[slug] && (
                          <img
                            src={getBookCoverUrl(b.name)}
                            alt={b.name}
                            loading="lazy"
                            onError={() => setFailedCovers((prev) => ({ ...prev, [slug]: true }))}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30 pointer-events-none" />
                        <span className="relative z-10 px-2 py-0.5 border border-white/30 bg-black/40 text-[9px] font-mono uppercase tracking-wider self-start">
                          {isOt ? 'OT' : 'NT'}
                        </span>
                        <div className="relative z-10">
                          <div className="text-sm font-serif font-extrabold leading-tight line-clamp-2">{bName(b.name)}</div>
                          <div className="text-[10px] opacity-80 mt-0.5">{b.chapters} {bt.chapters}</div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          playOpen();
                          setBook(b.name);
                          setChapter(1);
                          setVerseNum(1);
                          setNoteDraft(notes[`${b.name}-1-1`] || '');
                          setTab('read');
                        }}
                        className={`mt-auto w-full py-1.5 border font-mono text-[10px] font-bold uppercase tracking-widest transition-colors ${
                          isDarkTheme
                            ? 'bg-[#F2B26C] text-[#141218] border-[#F2B26C] hover:bg-[#F2ECE1]'
                            : 'bg-[#E69F52]/45 hover:bg-[#262019] hover:text-[#F6EFE0] text-[#221C16] border-[#9E5B14]'
                        }`}
                      >
                        {bt.readBook}
                      </button>
                    </SketchedCard>
                  );
                })}
              </div>
            </div>
            )}
          </div>
        );
      })()}

      {/* TAB 1: FOCUSED INTERLEAVED PARALLEL READER (Clean, Zero Redundant Sidebars) */}
      {tab === 'read' && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 min-h-0 overflow-hidden">
          <main
            className={`${
              showStudyDrawer ? 'lg:col-span-8' : 'lg:col-span-12'
            } rounded-3xl border p-4 sm:p-5 flex flex-col justify-between min-h-0 overflow-hidden ${cardClasses}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-current/10 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setTab('library')}
                  className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${pillSelectBtn}`}
                  title={bt.books}
                >
                  ← {bt.books}
                </button>
                <ThemedSelect
                  value={book}
                  options={(liveBooks.length ? liveBooks.map((b) => ({ value: b.name, label: bName(b.name) })) : CANONICAL_66_BOOKS.map((b) => ({ value: b.name, label: bName(b.name) })))}
                  onChange={(val) => { setBook(val); setChapter(1); setVerseNum(1); }}
                  btnClass={accentBtnClass}
                  menuClass={pillSelectMenu}
                  activeClass={accentBtnClass}
                />
                <ThemedSelect
                  value={chapter}
                  options={Array.from({ length: liveBooks.find((b) => b.name === book)?.chapters || CANONICAL_66_BOOKS.find((b) => b.name === book)?.chapters || 23 }, (_, i) => ({ value: i + 1, label: `Ch ${i + 1}` }))}
                  onChange={(val) => { setChapter(Number(val)); setVerseNum(1); }}
                  btnClass={pillSelectBtn}
                  menuClass={pillSelectMenu}
                  activeClass={accentBtnClass}
                />
                <ThemedSelect
                  value={verseNum}
                  options={Array.from({ length: Math.max(liveVersesA.length, 6) }, (_, i) => ({ value: i + 1, label: `v${i + 1}` }))}
                  onChange={(val) => scrollToVerse(Number(val))}
                  btnClass={pillSelectBtn}
                  menuClass={pillSelectMenu}
                  activeClass={accentBtnClass}
                />
                <div className="flex items-center gap-1 ml-1">
                  <button
                    onClick={() => {
                      if (chapter > 1) { setChapter(chapter - 1); setVerseNum(1); }
                    }}
                    disabled={chapter <= 1}
                    title="Previous Chapter"
                    className={`px-2 py-1 rounded-full text-xs font-bold disabled:opacity-30 ${pillSelectBtn}`}
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => {
                      const maxCh = (liveBooks.find((b) => b.name === book)?.chapters) || (CANONICAL_66_BOOKS.find((b) => b.name === book)?.chapters) || 1;
                      if (chapter < maxCh) { setChapter(chapter + 1); setVerseNum(1); }
                    }}
                    disabled={chapter >= ((liveBooks.find((b) => b.name === book)?.chapters) || (CANONICAL_66_BOOKS.find((b) => b.name === book)?.chapters) || 1)}
                    title="Next Chapter"
                    className={`px-2 py-1 rounded-full text-xs font-bold disabled:opacity-30 ${pillSelectBtn}`}
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {liveLangs.length > 0 ? (
                  <>
                    <ThemedSelect
                      value={selLangA}
                      options={liveLangs.map((l) => ({ value: l.code, label: l.name }))}
                      onChange={setSelLangA}
                      btnClass={pillSelectBtn}
                      menuClass={pillSelectMenu}
                      activeClass={accentBtnClass}
                      maxWidth="120px"
                    />
                    <ThemedSelect
                      value={selVerA}
                      options={versAOptions.map((v) => ({ value: v, label: v.toUpperCase() }))}
                      onChange={setSelVerA}
                      btnClass={pillSelectBtn}
                      menuClass={pillSelectMenu}
                      activeClass={accentBtnClass}
                      maxWidth="95px"
                    />
                    <span className="text-[10px] opacity-60 font-semibold">vs</span>
                    <ThemedSelect
                      value={selLangB}
                      options={liveLangs.map((l) => ({ value: l.code, label: l.name }))}
                      onChange={setSelLangB}
                      btnClass={pillSelectBtn}
                      menuClass={pillSelectMenu}
                      activeClass={accentBtnClass}
                      maxWidth="120px"
                    />
                    <ThemedSelect
                      value={selVerB}
                      options={versBOptions.map((v) => ({ value: v, label: v.toUpperCase() }))}
                      onChange={setSelVerB}
                      btnClass={pillSelectBtn}
                      menuClass={pillSelectMenu}
                      activeClass={accentBtnClass}
                      maxWidth="95px"
                    />
                  </>
                ) : (
                  <>
                    <ThemedSelect value={langA} options={versionKeys.map((k) => ({ value: k, label: k }))} onChange={setLangA} btnClass={pillSelectBtn} menuClass={pillSelectMenu} activeClass={accentBtnClass} />
                    <ThemedSelect value={langB} options={versionKeys.map((k) => ({ value: k, label: k }))} onChange={setLangB} btnClass={pillSelectBtn} menuClass={pillSelectMenu} activeClass={accentBtnClass} />
                  </>
                )}
                <button
                  onClick={() => { playClick(); setShowVol7a(false); setShowCommentaryDrawer((s) => !s); }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors flex items-center gap-1.5 ${
                    showCommentaryDrawer ? accentBtnClass : pillSelectBtn
                  }`}
                  title="EGW SDA Bible Commentary for this chapter"
                >
                  {chapterCommentary && (
                    <span className="px-1.5 py-0.2 rounded bg-emerald-500 text-white text-[9px] font-mono">EGW</span>
                  )}
                  <span>Commentary</span>
                </button>
                <button
                  onClick={() => {
                    const txt = liveVersesA[verseNum - 1] || currentVerse.versions[langA] || '';
                    playSuccess();
                    suite.sendToAcademy({ title: `${book} ${chapter}:${verseNum}`, content: txt, source: 'Vesper Bible' });
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${pillSelectBtn}`}
                  title="Study Loop: Send current verse to Solstice Academy flashcards"
                >
                  → Solstice
                </button>
                <button
                  onClick={() => {
                    playClick();
                    const esc = (s: string) =>
                      String(s)
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;');
                    const versesHtml = (liveVersesA.length ? liveVersesA : [currentVerse.versions[langA] || ''])
                      .map((v, i) => `<p><strong>${i + 1}</strong> ${esc(v)}</p>`)
                      .join('');
                    const commHtml = chapterCommentary
                      ? `<hr/><h3>EGW Commentary (${esc(chapterCommentary.volumeTitle)})</h3><p>${esc(chapterCommentary.section.text.slice(0, 2200)).replace(/\n/g, '<br/>')}</p>`
                      : '';
                    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(book)} ${chapter} — Mazzaroth Study Sheet</title><style>body{font-family:Georgia,serif;max-width:740px;margin:32px auto;line-height:1.6;color:#111}h1{border-bottom:2px solid #222;padding-bottom:6px}</style></head><body><h1>${esc(book)} Chapter ${chapter} (${esc(langA)})</h1>${versesHtml}${commHtml}</body></html>`;
                    const w = window.open('', '_blank', 'noopener');
                    if (w) { w.document.write(html); w.document.close(); w.print(); }
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${pillSelectBtn}`}
                  title="Export Printable Study Sheet (Chapter + EGW Commentary)"
                >
                  Print Sheet
                </button>
                <button
                  onClick={() => {
                    playSuccess();
                    awardHabitsXp(15, 5, `Reading Plan: ${book} ${chapter}`);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${pillSelectBtn}`}
                  title="Check off this chapter in your Reading Plan & log Solstice Habit XP"
                >
                  ✓ Log Plan (+15 XP)
                </button>
              </div>
            </div>
            {showCommentaryDrawer && (
              <div
                style={{ backgroundColor: 'var(--mz-surface)', borderColor: 'var(--mz-border)', color: 'var(--mz-ink)' }}
                className="border rounded-xl p-4 mb-2 max-h-72 overflow-y-auto space-y-2.5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowVol7a(false)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${!showVol7a ? accentBtnClass : pillSelectBtn}`}
                    >
                      {bName(book)} {chapter}
                    </button>
                    <button
                      onClick={() => {
                        setShowVol7a(true);
                        if (!vol7aDoc) loadVol7aAppendices().then(setVol7aDoc);
                      }}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${showVol7a ? accentBtnClass : pillSelectBtn}`}
                    >
                      Vol. 7A Appendices
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    {!showVol7a && chapterCommentary && (
                      <>
                        <button
                          onClick={() => api.speakOffline(`${book} Chapter ${chapter}. ${chapterCommentary.section.text.slice(0, 1200)}`)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${pillSelectBtn}`}
                        >
                          Listen
                        </button>
                        <button
                          onClick={() => {
                            playSuccess();
                            suite.sendToAcademy({ title: `${book} ${chapter} (EGW Commentary)`, content: chapterCommentary.section.text.slice(0, 320), source: 'EGW Commentary' });
                          }}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${pillSelectBtn}`}
                        >
                          → Solstice
                        </button>
                      </>
                    )}
                    {showVol7a ? (
                      <a
                        href="/resources/catalogs/egw-commentaries/epub/sda-bible-commentary-vol-7a-egw.epub"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${pillSelectBtn}`}
                        title="Open source EPUB: Vol. 7A Appendices"
                      >
                        EPUB ↗
                      </a>
                    ) : chapterCommentary?.epub_file ? (
                      <a
                        href={`/resources/catalogs/egw-commentaries/${chapterCommentary.epub_file}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${pillSelectBtn}`}
                        title={`Open source EPUB: ${chapterCommentary.volumeTitle}`}
                      >
                        EPUB ↗
                      </a>
                    ) : null}
                    <button onClick={() => setShowCommentaryDrawer(false)} className="text-xs font-bold opacity-60 hover:opacity-100">✕</button>
                  </div>
                </div>
                {showVol7a ? (
                  vol7aDoc ? (() => {
                    const secs = flattenEgwSections(vol7aDoc);
                    const cur = secs[vol7aIdx % Math.max(1, secs.length)];
                    return (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <ThemedSelect
                            value={vol7aIdx}
                            options={secs.map((s, idx) => ({ value: idx, label: s.section.title.slice(0, 48) }))}
                            onChange={(v) => setVol7aIdx(Number(v))}
                            btnClass={pillSelectBtn}
                            menuClass={pillSelectMenu}
                            activeClass={accentBtnClass}
                          />
                        </div>
                        {cur && <div className="text-xs leading-relaxed whitespace-pre-line opacity-90">{cur.section.text}</div>}
                      </div>
                    );
                  })() : <div className="text-xs opacity-65">Loading Vol. 7A Appendices…</div>
                ) : commentaryLoading ? (
                  <div className="text-xs opacity-65">Checking EGW Commentary…</div>
                ) : chapterCommentary ? (
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono opacity-70">{chapterCommentary.volumeTitle}</div>
                    <div className="text-xs leading-relaxed whitespace-pre-line opacity-90">
                      {chapterCommentary.section.text}
                    </div>
                    {(() => {
                      const refs = extractScriptureRefs(chapterCommentary.section.text);
                      if (!refs.length) return null;
                      return (
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-current/15">
                          <span className="text-[10px] font-mono uppercase opacity-65">Cross-Refs:</span>
                          {refs.map((r) => (
                            <button
                              key={r.label}
                              onClick={() => {
                                playClick();
                                setBook(r.book);
                                setChapter(r.chapter);
                                setVerseNum(r.verse);
                              }}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${pillSelectBtn}`}
                            >
                              {r.label}
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="text-xs opacity-65">
                    No selective EGW Bible Commentary section recorded for {bName(book)} Chapter {chapter}.
                  </div>
                )}
              </div>
            )}

              {/* Full-Chapter Continuous Interleaved Parallel Reader */}
              {(() => {
                const maxCh = (liveBooks.find((b) => b.name === book)?.chapters) || (CANONICAL_66_BOOKS.find((b) => b.name === book)?.chapters) || 1;
                const versesPrimary = liveVersesA.length > 0 ? liveVersesA : [currentVerse.versions[langA]];
                const versesCompare = liveVersesB.length > 0 ? liveVersesB : [currentVerse.versions[langB]];
                const bookSlug = slugifyBook(book);
                return (
                  <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1 min-h-0">
                    {/* Lean Architectural Chapter Banner (Universal Theme Matched) */}
                    <div
                      style={{
                        backgroundColor: 'var(--mz-surface)',
                        borderColor: 'var(--mz-border)',
                        color: 'var(--mz-ink)',
                      }}
                      className="relative overflow-hidden border p-4 flex items-center justify-between gap-3"
                    >
                      <video
                        src={`/assets/bible/chapters/${bookSlug}-${chapter}.mp4`}
                        autoPlay
                        loop
                        muted
                        playsInline
                        onError={(e) => { (e.currentTarget as HTMLVideoElement).style.display = 'none'; }}
                        className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
                      />
                      {!chapterMediaFailed && (
                        <img
                          src={`/assets/bible/chapters/${bookSlug}-${chapter}.jpg`}
                          alt={`${book} Chapter ${chapter}`}
                          onError={() => setChapterMediaFailed(true)}
                          className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
                        />
                      )}
                      <div className="relative z-10">
                        <div className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] opacity-70">
                          {liveVersesA.length ? `${selLangA.toUpperCase()} · ${selVerA.toUpperCase()}  vs  ${selLangB.toUpperCase()} · ${selVerB.toUpperCase()}` : `${langA} vs ${langB}`}
                        </div>
                        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5">
                          {bName(book)} <span className="opacity-75">{bt.chapter} {chapter}{suite.lang === 'ja' ? '章' : ''}</span>
                        </h2>
                      </div>
                      <span
                        style={{ borderColor: 'var(--mz-border)' }}
                        className="relative z-10 px-2.5 py-1 border font-mono text-[10px] font-bold opacity-80"
                      >
                        {versesPrimary.length} {versesPrimary.length === 1 ? bt.verse : bt.verses}
                      </span>
                    </div>

                    {/* Unified Chapter Reading Frame: Slick, Compact, Hover-Highlighted Verses */}
                    <div
                      style={{
                        backgroundColor: 'var(--mz-surface)',
                        borderColor: 'var(--mz-border)',
                        color: 'var(--mz-ink)',
                      }}
                      className="border divide-y divide-current/10"
                    >
                      {versesPrimary.map((primaryText, idx) => {
                        const vNumber = idx + 1;
                        const vKey = `${book}-${chapter}-${vNumber}`;
                        const hlColor = highlights[vKey];
                        const isFocused = vNumber === verseNum;
                        const compareText = versesCompare[idx] || '';
                        return (
                          <div
                            key={vKey}
                            ref={(el) => { verseElRefs.current[vNumber] = el; }}
                            onClick={() => {
                              playToggle();
                              setVerseNum(vNumber);
                              setNoteDraft(notes[vKey] || '');
                            }}
                            className={`group px-4 py-2.5 transition-colors cursor-pointer ${
                              hlColor
                                ? 'border-l-4'
                                : isFocused
                                ? 'border-l-4 border-l-current/60 bg-black/[0.03] dark:bg-white/[0.04]'
                                : 'border-l-2 border-l-transparent hover:border-l-current/35 hover:bg-black/[0.03] dark:hover:bg-white/[0.035]'
                            }`}
                            style={{
                              borderLeftColor: hlColor || undefined,
                              backgroundColor: hlColor
                                ? isDarkTheme
                                  ? `${hlColor}24`
                                  : `${hlColor}45`
                                : undefined,
                            }}
                          >
                            {/* Primary Verse + Inline Hover Quick-Highlight */}
                            <div className="flex items-baseline gap-2.5">
                              <span
                                className={`px-1.5 py-0.5 font-mono text-[10px] font-bold shrink-0 ${
                                  isFocused ? accentBtnClass : 'opacity-60'
                                }`}
                              >
                                {vNumber}
                              </span>
                              <p className="text-[15px] leading-relaxed font-normal flex-1">
                                {primaryText}
                              </p>
                              <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 shrink-0 transition-opacity">
                                {['#fef08a', '#4ECDC4', '#E87A90'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    title="Quick highlight verse"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      playSuccess();
                                      setHighlights((prev) => ({ ...prev, [vKey]: c }));
                                    }}
                                    style={{ backgroundColor: c }}
                                    className="w-2.5 h-2.5 border border-black/30 hover:scale-125 transition-transform"
                                  />
                                ))}
                                {hlColor && (
                                  <button
                                    type="button"
                                    title="Clear highlight"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      playToggle();
                                      setHighlights((prev) => {
                                        const copy = { ...prev };
                                        delete copy[vKey];
                                        return copy;
                                      });
                                    }}
                                    className="px-1 font-mono text-[9px] opacity-70 hover:opacity-100"
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Interleaved Parallel Comparison Verse */}
                            {compareText && (
                              <div className="mt-1.5 pl-7 flex items-baseline gap-2 opacity-80">
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider opacity-55 shrink-0">
                                  {liveVersesB.length ? `${selVerB.toUpperCase()}` : langB}
                                </span>
                                <p
                                  dir={selLangB === 'heb' || selLangB === 'ara' || langB.startsWith('HE') ? 'rtl' : 'ltr'}
                                  className="text-xs sm:text-[13.5px] leading-relaxed"
                                >
                                  {compareText}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {(() => {
                      const bLower = book.toLowerCase();
                      const matchMedia =
                        bLower === 'genesis' && chapter >= 6 && chapter <= 9
                          ? { title: "Noah's Ark Blueprint", img: '/resources/noah_ark_diagram.jpeg' }
                          : bLower === 'exodus' && chapter >= 25
                          ? { title: 'Tabernacle & Ark Study', img: '/resources/tabernacle_diagram.jpeg', video: '/resources/tabernacle_clip.mp4' }
                          : bLower === 'numbers' && chapter === 21
                          ? { title: 'The Bronze Serpent', img: '/resources/bronze_serpent_diagram.jpeg' }
                          : bLower === '1 kings' && chapter >= 6 && chapter <= 8
                          ? { title: "Solomon's Temple", img: '/resources/solomon_temple_diagram.jpeg' }
                          : bLower === 'ezekiel' && chapter >= 40
                          ? { title: "Ezekiel's Vision Temple", img: '/resources/ezekiel_temple_diagram.jpeg' }
                          : bLower === 'daniel' && chapter === 2
                          ? { title: "Nebuchadnezzar's Statue", img: '/resources/nebuchadnezzar_statue_diagram.jpeg' }
                          : bLower === 'ephesians' && chapter === 6
                          ? { title: 'The Armor of God', img: '/resources/armor_of_God_diagram.jpeg' }
                          : bLower === 'revelation' && chapter >= 5 && chapter <= 8
                          ? { title: 'The Seven-Seal Scroll', img: '/resources/7_seal_scroll_diagram.jpeg' }
                          : null;
                      if (!matchMedia) return null;
                      return (
                        <div className="p-3 border border-current/20 bg-black/15 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                          <a href={matchMedia.img} target="_blank" rel="noreferrer" className="shrink-0">
                            <img src={matchMedia.img} alt={matchMedia.title} className="w-32 h-20 object-cover border border-current/20" />
                          </a>
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F0CC66]">
                              CHAPTER PARCHMENT DIAGRAM · {matchMedia.title}
                            </div>
                            {matchMedia.video && (
                              <video src={matchMedia.video} controls playsInline preload="metadata" className="w-full max-w-xs h-24 bg-black border border-current/20" />
                            )}
                          </div>
                        </div>
                      );
                    })()}
                    {bibleAiAnswer && (
                      <div className="p-3.5 rounded-2xl border border-current/15 bg-black/[0.04] text-sm leading-relaxed">
                        <div className="text-[0.65rem] font-bold uppercase tracking-wider opacity-60 mb-1">ECLIPTIC-2B ARCHIVIST INSIGHT</div>
                        <FormattedAiText text={bibleAiAnswer} />
                      </div>
                    )}

                    {/* Bottom Chapter Navigation Bar */}
                    <div className="pt-3 flex items-center justify-between gap-3">
                      <button
                        onClick={() => {
                          if (chapter > 1) { setChapter(chapter - 1); setVerseNum(1); }
                        }}
                        disabled={chapter <= 1}
                        className={`px-4 py-2 rounded-full text-xs font-bold disabled:opacity-30 ${pillSelectBtn}`}
                      >
                        ← {bt.prevChapter}
                      </button>
                      <span className="text-xs font-semibold opacity-60">
                        {bName(book)} {chapter} / {maxCh}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            playSuccess();
                            recordMasterySeal('vesper', `bible_${book}_${chapter}`, `${book} ${chapter}`);
                            awardHabitsXp(15, 5, `Bible Sealed: ${book} ${chapter}`);
                          }}
                          className={`px-3 py-1.5 border font-mono text-[10px] font-bold uppercase ${pillSelectBtn}`}
                        >
                          ★ SEAL (+15 XP)
                        </button>
                        <button
                          onClick={() => {
                            if (chapter < maxCh) { setChapter(chapter + 1); setVerseNum(1); }
                          }}
                          disabled={chapter >= maxCh}
                          className={`px-4 py-2 text-xs font-bold disabled:opacity-30 ${accentBtnClass}`}
                        >
                          {bt.nextChapter} →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="pt-3 border-t border-black/5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs opacity-65 mr-1">{bt.highlight}:</span>
                  {['#fef08a', '#bbf7d0', '#ddd6fe', '#fbcfe8', '#bae6fd', '#fed7aa', '#fecaca', '#d9f99d'].map((col) => (
                    <button
                      key={col}
                      onClick={() => setHighlights((prev) => ({ ...prev, [verseKey]: col }))}
                      className="w-5 h-5 rounded-full border border-black/20 hover:scale-110 transition-transform"
                      style={{ backgroundColor: col }}
                    />
                  ))}
                  {highlights[verseKey] && (
                    <button
                      onClick={() => setHighlights((prev) => { const next = { ...prev }; delete next[verseKey]; return next; })}
                      className="px-1.5 py-0.5 rounded-full text-[10px] border border-current opacity-60 hover:opacity-100"
                      title="Clear Highlight"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {suite.userTier === 'kid' ? (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border border-[#2dd4bf]/50 text-[#2dd4bf]">
                      ZERO-AI KIDS GUARDRAIL
                    </span>
                  ) : (
                    <button
                      onClick={askBibleAi}
                      disabled={bibleAiLoading}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold border border-black/15 hover:opacity-90"
                    >
                      {bibleAiLoading ? bt.thinking : `✦ ${bt.askAi}`}
                    </button>
                  )}
                  <button
                    onClick={() => suite.openDeepLink('mazzaroth://terra/route?id=paul-2nd-journey')}
                    className="px-2.5 py-1.5 rounded-full text-[11px] font-mono font-semibold border border-current/25 hover:opacity-90"
                    title="mazzaroth://terra/route?id=paul-2nd-journey"
                  >
                    ORBIS ROUTE ↗
                  </button>
                  {suite.userTier === 'pro' && (
                    <button
                      onClick={() => suite.openDeepLink('mazzaroth://chronos/epoch?year=1844')}
                      className="px-2.5 py-1.5 rounded-full text-[11px] font-mono font-semibold border border-current/25 hover:opacity-90"
                      title="mazzaroth://chronos/epoch?year=1844"
                    >
                      CHRONOS 1844 ↗
                    </button>
                  )}
                  <button
                    onClick={() => suite.openDeepLink('mazzaroth://academy/pack?id=solstice-sanctuary')}
                    className="px-2.5 py-1.5 rounded-full text-[11px] font-mono font-semibold border border-current/25 hover:opacity-90"
                    title="mazzaroth://academy/pack?id=solstice-sanctuary"
                  >
                    .MAZZPACK ↗
                  </button>
                  <button
                    onClick={() => {
                      playToggle();
                      setMemoryRevealed([]);
                      setMemoryEchoOpen((v) => !v);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border border-current/25 hover:opacity-90 ${memoryEchoOpen ? accentBtnClass : ''}`}
                  >
                    MEMORY ECHO
                  </button>
                  <button
                    onClick={() => setTab('poster')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 ${accentBtnClass}`}
                  >
                    <BibleIcon name="spark" className="w-3.5 h-3.5" />
                    <span>{bt.makePoster}</span>
                  </button>
                </div>
              </div>

              {memoryEchoOpen && (() => {
                const verseText = String(liveVersesA[verseNum - 1] || currentVerse.versions[langA] || '');
                const words = verseText.split(/\s+/).filter(Boolean);
                const stride = memoryRatio === 0.25 ? 4 : memoryRatio === 0.5 ? 2 : 1;
                const blankIdxs = words
                  .map((_, i) => i)
                  .filter((i) => (stride === 1 ? i % 4 !== 0 : i % stride === 1));
                const remaining = blankIdxs.filter((i) => !memoryRevealed.includes(i));
                return (
                  <div className="mt-2 p-3 border border-current/20 space-y-2 shrink-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="font-bold uppercase">SCRIPTURE MEMORY ECHO · {bName(book)} {chapter}:{verseNum}</span>
                      <div className="flex items-center gap-1">
                        <SttMicButton
                          lang={suite.lang}
                          onTranscript={(spoken) => {
                            const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
                            const targetW = norm(verseText);
                            const spokenSet = new Set(norm(spoken));
                            const matched = targetW.filter((w) => spokenSet.has(w)).length;
                            const score = Math.round((matched / Math.max(1, targetW.length)) * 100);
                            setReciteResult({ spoken, score });
                            if (score >= 75) {
                              playSuccess();
                              recordMasterySeal('vesper', `oral_${verseKey}`, `Recited ${book} ${chapter}:${verseNum}`);
                              awardHabitsXp(20, 8, `Oral Scripture Mastery: ${book} ${chapter}:${verseNum}`);
                            }
                          }}
                        />
                        {([0.25, 0.5, 0.75] as const).map((r) => (
                          <button
                            key={r}
                            onClick={() => { setMemoryRatio(r); setMemoryRevealed([]); }}
                            className={`px-2 py-0.5 border ${memoryRatio === r ? accentBtnClass : 'border-current/20 opacity-70'}`}
                          >
                            {Math.round(r * 100)}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed">
                      {words.map((w, i) => {
                        const isBlank = blankIdxs.includes(i) && !memoryRevealed.includes(i);
                        return (
                          <span key={i}>
                            {isBlank ? (
                              <button
                                onClick={() => {
                                  playClick();
                                  const next = [...memoryRevealed, i];
                                  setMemoryRevealed(next);
                                  if (blankIdxs.every((bi) => next.includes(bi))) {
                                    playSuccess();
                                    recordMasterySeal('vesper', `mem_${verseKey}`, `Memorized ${book} ${chapter}:${verseNum}`);
                                    awardHabitsXp(15, 5, `Memory Echo: ${book} ${chapter}:${verseNum}`);
                                  }
                                }}
                                className="inline-block px-1.5 mx-0.5 border-b-2 border-dashed border-current/50 font-mono text-xs opacity-70 hover:opacity-100"
                              >
                                {'_'.repeat(Math.max(3, Math.min(8, w.length)))}
                              </button>
                            ) : (
                              <span>{w} </span>
                            )}
                          </span>
                        );
                      })}
                    </p>
                    {remaining.length === 0 && (
                      <div className="font-mono text-[10px] font-bold text-[#4ECDC4]">
                        ★ VERSE MASTERED (+15 XP SEALED)
                      </div>
                    )}
                    {reciteResult && (
                      <div className="font-mono text-[10px] pt-1 border-t border-current/15 flex items-center justify-between gap-2">
                        <span className={reciteResult.score >= 75 ? 'text-[#4ECDC4] font-bold' : 'text-[#F0CC66]'}>
                          ORAL RECITATION: {reciteResult.score}% MATCH {reciteResult.score >= 75 ? '★ SEALED (+20 XP)' : '— TRY AGAIN'}
                        </span>
                        <span className="opacity-65 truncate max-w-[50%]">"{reciteResult.spoken}"</span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </main>

            {/* Optional Toggleable Study Drawer: Lexicon Meaning & Study Notes */}
            {showStudyDrawer && (
              <aside className={`lg:col-span-4 rounded-3xl border p-3.5 flex flex-col gap-2.5 min-h-0 overflow-hidden ${cardClasses}`}>
                <div className="flex items-center gap-1 p-1 rounded-full bg-black/5 shrink-0">
                  <button
                    onClick={() => setRightNavTab('lexicon')}
                    className={`flex-1 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 ${
                      rightNavTab === 'lexicon' ? accentBtnClass : 'opacity-75'
                    }`}
                  >
                    <BibleIcon name="bulb" className="w-3.5 h-3.5" />
                    <span>{bt.meaning}</span>
                  </button>
                  <button
                    onClick={() => setRightNavTab('notes')}
                    className={`flex-1 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 ${
                      rightNavTab === 'notes' ? accentBtnClass : 'opacity-75'
                    }`}
                  >
                    <BibleIcon name="note" className="w-3.5 h-3.5" />
                    <span>{bt.notes}</span>
                  </button>
                </div>

                {rightNavTab === 'lexicon' ? (
                  <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-0">
                    <div className="p-3 rounded-2xl bg-black/[0.03] space-y-1">
                      <div className="text-[0.65rem] font-bold uppercase opacity-60">KEY LEMMA</div>
                      <div className={`text-sm font-bold ${accentTextClass}`}>{currentVerse.lexicon.lemma}</div>
                      <div className="text-xs opacity-75">{currentVerse.lexicon.root}</div>
                    </div>
                    <p className="text-sm leading-relaxed opacity-90">{currentVerse.lexicon.note}</p>
                    <div className="pt-2 border-t border-current/15 space-y-2">
                      <div className="text-[0.65rem] font-bold uppercase opacity-65">
                        STRONG&apos;S LEXICON ({strongsData.length.toLocaleString()} ENTRIES)
                      </div>
                      <input
                        type="text"
                        value={strongsQuery}
                        onChange={(e) => setStrongsQuery(e.target.value)}
                        placeholder="Search H1, H7462, shepherd, peace..."
                        className="w-full px-3 py-1.5 rounded-xl bg-black/10 text-xs focus:outline-none"
                      />
                      {strongsMatches.map((entry) => (
                        <div key={entry.strongs} className="p-2.5 rounded-xl bg-black/[0.04] space-y-0.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`font-mono font-bold ${accentTextClass}`}>{entry.strongs}</span>
                            <span className="font-bold">{entry.lemma}</span>
                          </div>
                          <div className="text-[11px] opacity-75 italic">{entry.transliteration}</div>
                          <div className="text-[11px] leading-snug opacity-90">{entry.definition}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col gap-2 min-h-0">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="opacity-70 uppercase">DICTATE OR TYPE MEMO:</span>
                      <SttMicButton
                        lang={suite.lang}
                        onTranscript={(t) => setNoteDraft((cur) => (cur ? `${cur} ${t}` : t))}
                      />
                    </div>
                    <textarea
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder={bt.writeNotes}
                      className="flex-1 p-3 rounded-2xl bg-black/5 text-sm leading-relaxed focus:outline-none resize-none"
                    />
                    <button
                      onClick={() => setNotes((prev) => ({ ...prev, [verseKey]: noteDraft }))}
                      className={`py-2 rounded-full text-xs font-bold shrink-0 ${accentBtnClass}`}
                    >
                      {bt.saveNote}
                    </button>
                  </div>
                )}
              </aside>
            )}
        </div>
      )}

      {/* TAB 2: DEVOTIONAL CARDS (Unified Big 16:9 Pastel Cards for Curated + 21 EGW Devotionals) */}
      {tab === 'devotionals' && (
        <div className="flex-1 flex flex-col p-5 sm:p-7 min-h-0 overflow-hidden">
          {selectedEgwDevMeta ? (
            (() => {
              const allSections = selectedEgwDevDoc ? flattenEgwSections(selectedEgwDevDoc) : [];
              const safeIdx = allSections.length ? ((egwSectionIdx % allSections.length) + allSections.length) % allSections.length : 0;
              const reading = allSections[safeIdx] || null;
              const readKey = reading ? `${selectedEgwDevMeta.id}-${reading.section.id}` : selectedEgwDevMeta.id;
              return (
                <div className="w-full max-w-6xl mx-auto flex-1 flex flex-col gap-4 min-h-0 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => { setSelectedEgwDevMeta(null); setSelectedEgwDevDoc(null); }}
                        className={`px-4 py-1.5 rounded-full border text-xs font-semibold ${cardClasses}`}
                      >
                        ← {bt.allDevotionals}
                      </button>
                      <span className="text-sm font-bold">{selectedEgwDevMeta.title}</span>
                    </div>
                    {allSections.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button onClick={() => setEgwSectionIdx(safeIdx - 1)} className={`px-2.5 py-1 rounded-full text-xs font-bold ${pillSelectBtn}`}>‹ Prev</button>
                        <ThemedSelect
                          value={safeIdx}
                          options={allSections.map((s, idx) => ({ value: idx, label: `${idx + 1}. ${s.section.title.slice(0, 34)}` }))}
                          onChange={(v) => setEgwSectionIdx(Number(v))}
                          btnClass={pillSelectBtn}
                          menuClass={pillSelectMenu}
                          activeClass={accentBtnClass}
                          maxWidth="220px"
                        />
                        <button onClick={() => setEgwSectionIdx(safeIdx + 1)} className={`px-2.5 py-1 rounded-full text-xs font-bold ${pillSelectBtn}`}>Next ›</button>
                        <button
                          onClick={() => {
                            playClick();
                            setEgwSectionIdx(Math.floor(Math.random() * allSections.length));
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${accentBtnClass}`}
                        >
                          Random
                        </button>
                        <button
                          onClick={() => {
                            if (!selectedEgwDevDoc) return;
                            const now = new Date();
                            const hit = resolveDailyReading(selectedEgwDevDoc, MONTHS[now.getMonth()], now.getDate());
                            if (hit) {
                              const foundIdx = allSections.findIndex((x) => x.section.id === hit.section.id);
                              if (foundIdx >= 0) setEgwSectionIdx(foundIdx);
                            }
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${pillSelectBtn}`}
                          title="Optional: Jump to today's calendar reading"
                        >
                          Today
                        </button>
                      </div>
                    )}
                  </div>
                  <div className={`flex-1 rounded-[24px] border p-6 sm:p-8 overflow-y-auto space-y-4 min-h-0 ${cardClasses}`}>
                    {egwDevLoading ? (
                      <div className="text-sm opacity-70">Loading {selectedEgwDevMeta.title}…</div>
                    ) : reading ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-mono uppercase tracking-wider opacity-65">
                            Reading {safeIdx + 1} of {allSections.length} · Standalone Study
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => api.speakOffline(`${reading.section.title}. ${reading.section.text.slice(0, 1400)}`)}
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${accentBtnClass}`}
                            >
                              {bt.listen}
                            </button>
                            <button
                              onClick={() => {
                                playSuccess();
                                suite.sendToAcademy({ title: reading.section.title, content: reading.section.text.slice(0, 320), source: 'EGW Devotional' });
                              }}
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${pillSelectBtn}`}
                            >
                              → Solstice
                            </button>
                            {selectedEgwDevMeta.epub_file && (
                              <a
                                href={`/resources/catalogs/egw-devotionals/${selectedEgwDevMeta.epub_file}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`px-3 py-1 rounded-full text-xs font-semibold ${pillSelectBtn}`}
                                title={`Open source EPUB: ${selectedEgwDevMeta.title}`}
                              >
                                EPUB ↗
                              </a>
                            )}
                            <button
                              onClick={() => {
                                playToggle();
                                setPinnedDevs((p) => {
                                  if (p[readKey]) {
                                    const copy = { ...p };
                                    delete copy[readKey];
                                    return copy;
                                  }
                                  return { ...p, [readKey]: { title: reading.section.title, book: selectedEgwDevMeta.title, snippet: reading.section.text.slice(0, 180) } };
                                });
                              }}
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${pinnedDevs[readKey] ? 'bg-[#F0CC66] text-[#141218]' : pillSelectBtn}`}
                            >
                              {pinnedDevs[readKey] ? '★ Saved' : '☆ Save'}
                            </button>
                            <button
                              onClick={() => {
                                if (!completedDevs[readKey]) {
                                  setCompletedDevs((p) => ({ ...p, [readKey]: true }));
                                  awardHabitsXp(25, 10, `EGW Devotional: ${reading.section.title}`);
                                  awardStudyCard('egw');
                                }
                              }}
                              className={`px-3 py-1 rounded-full text-xs font-bold ${completedDevs[readKey] ? 'bg-[#10b981] text-white' : pillSelectBtn}`}
                            >
                              {completedDevs[readKey] ? '✓ Completed' : 'Complete (+25 XP)'}
                            </button>
                          </div>
                        </div>
                        <h3 className="text-xl sm:text-2xl font-bold leading-snug">{reading.section.title}</h3>
                        <div className="text-sm sm:text-base leading-relaxed whitespace-pre-line opacity-90">
                          {reading.section.text}
                        </div>
                        {selectedEgwDevDoc?.provenance?.source && (
                          <div className="pt-3 border-t border-current/10 text-[11px] opacity-60">
                            Source: {selectedEgwDevDoc.provenance.source} · {selectedEgwDevDoc.provenance.license || 'personal-use-only'}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-sm opacity-70">Unable to load devotional readings.</div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : !selectedDevotional ? (
            <div className="w-full max-w-7xl mx-auto flex-1 flex flex-col justify-between min-h-0 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', 'Peace', 'Courage', 'Prayer', 'Prophecy', 'Youth', 'Healing'] as const).map((chip) => (
                    <button
                      key={chip}
                      onClick={() => { playClick(); setDevFilter(chip); }}
                      className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                        devFilter === chip ? accentBtnClass : pillSelectBtn
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-mono opacity-65">
                  Streak: {Object.keys(completedDevs).length} completed · {Object.keys(pinnedDevs).length} saved
                </span>
              </div>
              <div className="flex-1 overflow-y-auto pr-1 min-h-0">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 pb-4">
                  {egwDevBooks
                    .map((b, idx) => {
                      const moods: Record<string, ('Peace' | 'Courage' | 'Prayer' | 'Prophecy' | 'Youth' | 'Healing')[]> = {
                        'To Be Like Jesus': ['Peace', 'Prayer'],
                        'Christ Triumphant': ['Courage', 'Prophecy'],
                        'Conflict and Courage': ['Courage', 'Prophecy'],
                        'The Faith I Live By': ['Peace', 'Courage'],
                        'From the Heart': ['Prayer', 'Healing'],
                        "God's Amazing Grace": ['Peace', 'Healing'],
                        'Homeward Bound': ['Prophecy', 'Peace'],
                        'In Heavenly Places': ['Prayer', 'Peace'],
                        'Lift Him Up': ['Prayer', 'Courage'],
                        'Maranatha': ['Prophecy', 'Courage'],
                        'My Life Today': ['Youth', 'Peace'],
                        'Our Father Cares': ['Peace', 'Healing'],
                        'Our High Calling': ['Courage', 'Youth'],
                        'Radiant Religion': ['Healing', 'Youth'],
                        'Reflecting Christ': ['Peace', 'Prayer'],
                        'Sons and Daughters of God': ['Youth', 'Courage'],
                        'That I May Know Him': ['Prayer', 'Peace'],
                        'This Day With God': ['Prayer', 'Courage'],
                        'The Upward Look': ['Courage', 'Peace'],
                        'Ye Shall Receive Power': ['Prophecy', 'Prayer'],
                        'Jesus, Name Above All Names': ['Peace', 'Healing'],
                      };
                      return { b, idx, tags: moods[b.title] || ['Peace'] };
                    })
                    .filter((item) => devFilter === 'All' || item.tags.includes(devFilter))
                    .map(({ b, idx }) => {
                    const pastelGradients = [
                      'linear-gradient(135deg, #e5e0ee 0%, #dcd4e8 100%)',
                      'linear-gradient(135deg, #dfeae9 0%, #d1e1e0 100%)',
                      'linear-gradient(135deg, #e8e1ec 0%, #ded3e4 100%)',
                      'linear-gradient(135deg, #dce6de 0%, #cddcd1 100%)',
                      'linear-gradient(135deg, #f3e4d7 0%, #ead3be 100%)',
                      'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)',
                    ];
                    const themeTags = [
                      'Life of Christ', 'Great Controversy', 'Biblical History', 'Faith & Trust',
                      'Heart & Worship', 'Grace & Mercy', 'Heavenward', 'Heavenly Places',
                      'Exalt Christ', 'End-Time Hope', 'Daily Walk', 'Father’s Care',
                      'High Calling', 'Joyful Living', 'Christ’s Character', 'Family & Youth',
                      'Knowing God', 'Daily Strength', 'Upward Look', 'Holy Spirit', 'Name of Jesus',
                    ];
                    const illus: DevotionalItem['illustration'][] = ['faith', 'gifts', 'sin', 'promises'];
                    const coverSlug = b.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
                    return (
                      <button
                        key={b.id}
                        onClick={() => openEgwDevotional(b, true)}
                        style={{ background: pastelGradients[idx % pastelGradients.length] }}
                        className="w-full aspect-[16/9] rounded-[28px] p-6 flex items-center justify-between text-left text-[#1e293b] shadow-md hover:scale-[1.015] transition-transform relative overflow-hidden"
                      >
                        <div className="space-y-2 pr-3 max-w-[64%] z-10">
                          <span className="inline-block px-3.5 py-1 rounded-full bg-white/85 text-xs font-semibold text-[#475569] shadow-xs">
                            {themeTags[idx % themeTags.length]}
                          </span>
                          <h3 className="text-lg sm:text-xl font-bold leading-snug tracking-tight">{b.title}</h3>
                          <div className="text-xs font-medium opacity-70">Ellen G. White · Devotional</div>
                        </div>
                        <div className="shrink-0 pr-1 z-10 flex items-center justify-center">
                          {!failedCovers[`dev-${b.id}`] ? (
                            <img
                              src={`/resources/${coverSlug}_cover.jpeg`}
                              alt={b.title}
                              onError={() => setFailedCovers((p) => ({ ...p, [`dev-${b.id}`]: true }))}
                              className="w-20 h-28 object-cover rounded-xl shadow-md border border-black/10"
                            />
                          ) : (
                            <div className="scale-110 sm:scale-125">
                              <DevotionalIllustration kind={illus[idx % illus.length]} />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between gap-4 border-t border-current/10 shrink-0">
                <span className="text-xs font-semibold opacity-65">
                  {Object.keys(completedDevs).length} Readings Completed · {egwDevBooks.length} EGW Devotionals
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setTab('read')}
                    className={`px-6 py-2.5 rounded-full border text-sm font-semibold ${cardClasses}`}
                  >
                    {bt.backToReader}
                  </button>
                  <button
                    onClick={() => egwDevBooks[0] && openEgwDevotional(egwDevBooks[0], true)}
                    className={`px-6 py-2.5 rounded-full text-sm font-semibold ${accentBtnClass}`}
                  >
                    {bt.startStudy}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-6xl mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0 overflow-y-auto items-start">
              {/* Left Column: 1:1 Square Hero Artwork + Controls */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div
                  style={{ background: selectedDevotional.gradient }}
                  className="w-full aspect-square rounded-[32px] p-7 flex flex-col justify-between text-[#1e293b] shadow-md relative overflow-hidden"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-block px-3.5 py-1 rounded-full bg-white/85 text-xs font-semibold shadow-xs">
                      {selectedDevotional.tag}
                    </span>
                    <span className="text-xs font-bold opacity-75">{selectedDevotional.verseRef}</span>
                  </div>
                  <div className="flex items-center justify-center my-auto scale-[1.9]">
                    <DevotionalIllustration kind={selectedDevotional.illustration} />
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        if (!completedDevs[selectedDevotional.id]) {
                          setCompletedDevs((p) => ({ ...p, [selectedDevotional.id]: true }));
                          awardHabitsXp(25, 10, `Devotional: ${selectedDevotional.title}`);
                        }
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold shadow-xs transition-all ${
                        completedDevs[selectedDevotional.id]
                          ? 'bg-[#10b981] text-white'
                          : 'bg-white/90 text-[#1e293b] hover:bg-white'
                      }`}
                    >
                      {completedDevs[selectedDevotional.id] ? '✓ Completed (+25 XP)' : 'Mark Complete (+25 XP)'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSelectedDevotional(null)}
                    className={`flex-1 py-3 rounded-full border text-sm font-semibold ${cardClasses}`}
                  >
                    ← {bt.allDevotionals}
                  </button>
                  <button
                    onClick={() => {
                      const txt = devSubTab === 'Prayer' ? selectedDevotional.prayer : devSubTab === 'Wisdom' ? selectedDevotional.wisdom : selectedDevotional.reflection;
                      api.speakOffline(`${selectedDevotional.title}. ${txt}`);
                    }}
                    className={`flex-1 py-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2 ${accentBtnClass}`}
                  >
                    <span>{bt.listen}</span><span>🎧</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Sub-Tabs & Full Reading Card */}
              <div className="lg:col-span-7 flex flex-col gap-4 h-full">
                <div className={`p-1.5 rounded-full border flex items-center justify-around shadow-xs shrink-0 ${cardClasses}`}>
                  {(['Prayer', 'Wisdom', 'Quiz', 'Reflection'] as const).map((sub) => (
                    <button
                      key={sub}
                      onClick={() => setDevSubTab(sub)}
                      className={`flex-1 py-2 rounded-full text-xs font-semibold transition-all ${
                        devSubTab === sub ? accentBtnClass : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>

                <div className={`flex-1 rounded-[28px] border p-7 space-y-4 shadow-xs ${cardClasses}`}>
                  <div className="text-xs font-bold uppercase tracking-widest opacity-55">
                    {selectedDevotional.tag} · {devSubTab}
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold leading-snug">{selectedDevotional.title}</h3>
                  <p className="text-base sm:text-lg leading-relaxed opacity-90">
                    {devSubTab === 'Prayer'
                      ? selectedDevotional.prayer
                      : devSubTab === 'Wisdom'
                      ? selectedDevotional.wisdom
                      : devSubTab === 'Reflection'
                      ? selectedDevotional.reflection
                      : `Quick Check: Reflect on ${selectedDevotional.verseRef} and summarize its core promise in one sentence.`}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FIGMA-STYLE SCRIPTURE POSTER STUDIO (SVG Alignment Icons, Font Size, Drag Position, Presets, PNG Export) */}
      {tab === 'poster' && (() => {
        const startIdx = Math.max(0, verseNum - 1);
        const endIdx = Math.max(startIdx, Math.min((liveVersesA.length || 6) - 1, posterEndVerse - 1));
        const liveRangeText = liveVersesA.length
          ? liveVersesA.slice(startIdx, endIdx + 1).join(' ')
          : currentVerse.versions[langA];
        const finalPosterText = posterCustomText.trim() || liveRangeText;
        const refLabel = `${book} ${chapter}:${verseNum}${endIdx > startIdx ? `–${endIdx + 1}` : ''}`;
        const ratioMap: Record<typeof posterRatio, string> = {
          '1:1': 'aspect-square max-w-[380px]',
          '4:3': 'aspect-[4/3] max-w-[460px]',
          '16:9': 'aspect-video max-w-[520px]',
          '3:4': 'aspect-[3/4] max-w-[320px]',
          '9:16': 'aspect-[9/16] max-w-[260px]'
        };
        const fontClass =
          posterFont === 'serif' ? 'font-serif'
          : posterFont === 'mono' ? 'font-mono'
          : posterFont === 'italic' ? 'font-serif italic'
          : 'font-sans';
        const alignClass =
          posterAlign === 'center' ? 'text-center items-center'
          : posterAlign === 'right' ? 'text-right items-end'
          : 'text-left items-start';
        const vAlignClass =
          posterVAlign === 'start' ? 'justify-start gap-6'
          : posterVAlign === 'end' ? 'justify-end gap-6'
          : 'justify-between';
        const gradients = [
          'linear-gradient(135deg, #2d3a36 0%, #526860 100%)',
          'linear-gradient(135deg, #6b442e 0%, #a36f50 100%)',
          'linear-gradient(135deg, #3b3556 0%, #685f8c 100%)',
          'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
          'linear-gradient(135deg, #134e4a 0%, #0d9488 100%)',
          'linear-gradient(135deg, #450a0a 0%, #991b1b 100%)',
          'linear-gradient(135deg, #18181b 0%, #3f3f46 100%)',
          'linear-gradient(135deg, #78350f 0%, #d97706 100%)',
          'linear-gradient(135deg, #4c1d95 0%, #9333ea 100%)',
          'linear-gradient(135deg, #831843 0%, #ec4899 100%)',
          'linear-gradient(135deg, #f5f0e6 0%, #e5d8c0 100%)',
          'linear-gradient(135deg, #0c4a6e 0%, #38bdf8 100%)'
        ];

        const exportPosterPng = () => {
          const dims: Record<typeof posterRatio, [number, number]> = {
            '1:1': [1080, 1080], '4:3': [1200, 900], '16:9': [1280, 720], '3:4': [900, 1200], '9:16': [720, 1280]
          };
          const [cw, ch] = dims[posterRatio];
          const canvas = document.createElement('canvas');
          canvas.width = cw; canvas.height = ch;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          const drawContent = () => {
            if (posterImg) {
              ctx.fillStyle = `rgba(0,0,0,${posterDim})`;
              ctx.fillRect(0, 0, cw, ch);
            }
            if (posterFrame) {
              ctx.strokeStyle = posterTextColor;
              ctx.globalAlpha = 0.28;
              ctx.lineWidth = 3;
              ctx.strokeRect(36, 36, cw - 72, ch - 72);
              ctx.globalAlpha = 1;
            }
            ctx.fillStyle = posterTextColor;
            ctx.textAlign = posterAlign;
            const scaleX = cw / 420;
            const xBase = posterAlign === 'center' ? cw / 2 : posterAlign === 'right' ? cw - 84 : 84;
            const x = xBase + posterOffset.x * scaleX;
            ctx.font = '600 24px sans-serif';
            ctx.globalAlpha = 0.8;
            ctx.fillText(refLabel.toUpperCase(), x, 96);
            ctx.globalAlpha = 1;
            const fs = Math.round(posterFontSize * 2.1);
            const ff = posterFont === 'serif' ? 'Georgia, serif' : posterFont === 'mono' ? 'monospace' : posterFont === 'italic' ? 'italic Georgia, serif' : 'sans-serif';
            ctx.font = `700 ${fs}px ${ff}`;
            const words = `“${finalPosterText}”`.split(' ');
            const lines: string[] = [];
            let cur = '';
            for (const w of words) {
              const test = cur ? `${cur} ${w}` : w;
              if (ctx.measureText(test).width > cw - 170 && cur) { lines.push(cur); cur = w; }
              else cur = test;
            }
            if (cur) lines.push(cur);
            const baseY = posterVAlign === 'start' ? 210 : posterVAlign === 'end' ? ch - 180 - lines.length * fs * posterLineHeight : ch / 2 - ((lines.length - 1) * (fs * posterLineHeight)) / 2;
            const startY = baseY + posterOffset.y * scaleX;
            lines.forEach((ln, idx) => ctx.fillText(ln, x, startY + idx * fs * posterLineHeight));
            ctx.font = '500 22px sans-serif';
            ctx.globalAlpha = 0.72;
            ctx.fillText('Mazzaroth Scripture Studio', xBase, ch - 72);
            const a = document.createElement('a');
            a.download = `mazzaroth-${book.toLowerCase()}-${chapter}-${verseNum}.png`;
            a.href = canvas.toDataURL('image/png');
            a.click();
          };
          if (posterImg) {
            const img = new Image();
            img.onload = () => {
              const scale = Math.max(cw / img.width, ch / img.height);
              ctx.drawImage(img, (cw - img.width * scale) / 2, (ch - img.height * scale) / 2, img.width * scale, img.height * scale);
              drawContent();
            };
            img.src = posterImg;
          } else {
            const grad = ctx.createLinearGradient(0, 0, cw, ch);
            const cols = posterBg.match(/#[0-9a-fA-F]{6}/g) || ['#2d3a36', '#526860'];
            grad.addColorStop(0, cols[0]);
            grad.addColorStop(1, cols[1] || cols[0]);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, cw, ch);
            drawContent();
          }
        };

        return (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 min-h-0 overflow-hidden">
            {/* Live Interactive Poster Canvas (Drag text to reposition) */}
            <div className="lg:col-span-7 flex flex-col items-center justify-center gap-2 min-h-0 overflow-auto p-2">
              <div
                style={{
                  background: posterImg ? `url(${posterImg}) center/cover no-repeat` : posterBg,
                  color: posterTextColor
                }}
                onMouseMove={(e) => {
                  if (!posterDragRef.current.active) return;
                  setPosterOffset({
                    x: Math.max(-80, Math.min(80, posterDragRef.current.origX + (e.clientX - posterDragRef.current.startX))),
                    y: Math.max(-80, Math.min(80, posterDragRef.current.origY + (e.clientY - posterDragRef.current.startY))),
                  });
                }}
                onMouseUp={() => { posterDragRef.current.active = false; }}
                onMouseLeave={() => { posterDragRef.current.active = false; }}
                className={`relative w-full ${ratioMap[posterRatio]} rounded-3xl p-7 flex flex-col shadow-2xl overflow-hidden transition-all select-none ${alignClass} ${vAlignClass}`}
              >
                {posterImg && (
                  <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: `rgba(0,0,0,${posterDim})` }} />
                )}
                {posterFrame && (
                  <div className="absolute inset-4 rounded-2xl border border-current/30 pointer-events-none z-10" />
                )}
                <span className="relative z-10 text-xs font-semibold uppercase tracking-widest opacity-80">
                  {refLabel}
                </span>
                <p
                  onMouseDown={(e) => {
                    posterDragRef.current = {
                      active: true, startX: e.clientX, startY: e.clientY, origX: posterOffset.x, origY: posterOffset.y,
                    };
                  }}
                  style={{
                    fontSize: `${posterFontSize}px`,
                    lineHeight: posterLineHeight,
                    transform: `translate(${posterOffset.x}px, ${posterOffset.y}px)`,
                  }}
                  title="Drag verse text to reposition"
                  className={`relative z-10 font-bold cursor-move ${fontClass}`}
                >
                  “{finalPosterText}”
                </p>
                <span className="relative z-10 text-xs opacity-75">Mazzaroth Scripture Studio</span>
              </div>
              <div className="text-[11px] opacity-55 flex items-center gap-2">
                <span>Drag verse on canvas to position</span>
                {(posterOffset.x !== 0 || posterOffset.y !== 0) && (
                  <button onClick={() => setPosterOffset({ x: 0, y: 0 })} className="underline hover:opacity-100">
                    Reset ({posterOffset.x}, {posterOffset.y})
                  </button>
                )}
              </div>
            </div>

            {/* Figma-Style Compact Icon Inspector */}
            <aside className={`lg:col-span-5 rounded-3xl border p-4 flex flex-col gap-3.5 overflow-y-auto min-h-0 ${cardClasses}`}>
              <div className="flex items-center justify-between pb-2 border-b border-current/10">
                <span className="text-xs font-bold uppercase tracking-wider opacity-75">Design Inspector</span>
                <button onClick={exportPosterPng} className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${accentBtnClass}`}>
                  ⬇ Export PNG
                </button>
              </div>

              {/* Alignment & Frame Icon Strip (Figma-style, Image 5) */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-current/10">
                {/* Horizontal Align Icons */}
                <div className="flex items-center gap-1">
                  {([
                    ['left', 'Align Left', <svg key="l" className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 3h12M2 7h8M2 11h10M2 14h6"/></svg>],
                    ['center', 'Align Center', <svg key="c" className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 3h12M4 7h8M3 11h10M5 14h6"/></svg>],
                    ['right', 'Align Right', <svg key="r" className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 3h12M6 7h8M4 11h10M8 14h6"/></svg>],
                  ] as const).map(([al, title, icon]) => (
                    <button
                      key={al}
                      title={title}
                      onClick={() => setPosterAlign(al)}
                      className={`p-1.5 rounded-lg transition-colors ${posterAlign === al ? accentBtnClass : pillSelectBtn}`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>

                {/* Vertical Align Icons */}
                <div className="flex items-center gap-1">
                  {([
                    ['start', 'Align Top', <svg key="t" className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 2h12M6 5h4v8H6z"/></svg>],
                    ['center', 'Align Middle', <svg key="m" className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 8h12M5 4h6v8H5z"/></svg>],
                    ['end', 'Align Bottom', <svg key="b" className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 14h12M6 3h4v8H6z"/></svg>],
                  ] as const).map(([va, title, icon]) => (
                    <button
                      key={va}
                      title={title}
                      onClick={() => setPosterVAlign(va)}
                      className={`p-1.5 rounded-lg transition-colors ${posterVAlign === va ? accentBtnClass : pillSelectBtn}`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>

                {/* Border Frame Toggle Icon */}
                <button
                  title="Toggle Editorial Frame"
                  onClick={() => setPosterFrame((f) => !f)}
                  className={`p-1.5 rounded-lg transition-colors ${posterFrame ? accentBtnClass : pillSelectBtn}`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="2" y="2" width="12" height="12" rx="2" />
                    <rect x="4.5" y="4.5" width="7" height="7" rx="1" strokeDasharray="2 1" />
                  </svg>
                </button>
              </div>

              {/* Frame Ratio */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Frame Ratio</div>
                <div className="flex flex-wrap gap-1.5">
                  {(['1:1', '4:3', '16:9', '3:4', '9:16'] as const).map((r) => (
                    <button key={r} onClick={() => setPosterRatio(r)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${posterRatio === r ? accentBtnClass : pillSelectBtn}`}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Typography & Numeric Font Size Controls */}
              <div className="space-y-2 pb-2.5 border-b border-current/10">
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Typography</div>
                <div className="flex flex-wrap gap-1.5">
                  {([['serif', 'Serif'], ['sans', 'Sans'], ['mono', 'Mono'], ['italic', 'Italic']] as const).map(([f, lbl]) => (
                    <button key={f} onClick={() => setPosterFont(f)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${posterFont === f ? accentBtnClass : pillSelectBtn}`}>{lbl}</button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] opacity-70">
                      <span>Font Size</span>
                      <span className="font-mono font-bold">{posterFontSize}px</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setPosterFontSize((s) => Math.max(12, s - 2))} className={`px-2 py-0.5 rounded text-xs font-bold ${pillSelectBtn}`}>-</button>
                      <input type="range" min={12} max={42} value={posterFontSize} onChange={(e) => setPosterFontSize(Number(e.target.value))} className="flex-1" />
                      <button onClick={() => setPosterFontSize((s) => Math.min(42, s + 2))} className={`px-2 py-0.5 rounded text-xs font-bold ${pillSelectBtn}`}>+</button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] opacity-70">
                      <span>Line Height</span>
                      <span className="font-mono font-bold">{posterLineHeight.toFixed(2)}</span>
                    </div>
                    <input type="range" min={1.1} max={2.0} step={0.05} value={posterLineHeight} onChange={(e) => setPosterLineHeight(Number(e.target.value))} className="w-full mt-1" />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[10px] font-bold uppercase opacity-60">Ink</span>
                  {['#ffffff', '#fef3c7', '#fde047', '#bae6fd', '#fbcfe8', '#1e293b'].map((c) => (
                    <button key={c} onClick={() => setPosterTextColor(c)} className={`w-5 h-5 rounded-full border-2 ${posterTextColor === c ? 'border-[#38bdf8] scale-110' : 'border-black/25'}`} style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>

              {/* Verse Range & Caption */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Scripture Passage</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <ThemedSelect value={book} options={(liveBooks.length ? liveBooks : CANONICAL_66_BOOKS).map((b) => ({ value: b.name, label: b.name }))} onChange={(val) => { setBook(val); setChapter(1); setVerseNum(1); setPosterEndVerse(1); setPosterCustomText(''); }} btnClass={pillSelectBtn} menuClass={pillSelectMenu} activeClass={accentBtnClass} />
                  <ThemedSelect value={chapter} options={Array.from({ length: (liveBooks.find((b) => b.name === book) || CANONICAL_66_BOOKS.find((b) => b.name === book))?.chapters || 23 }, (_, i) => ({ value: i + 1, label: `Ch ${i + 1}` }))} onChange={(val) => { setChapter(Number(val)); setVerseNum(1); setPosterEndVerse(1); setPosterCustomText(''); }} btnClass={pillSelectBtn} menuClass={pillSelectMenu} activeClass={accentBtnClass} />
                  <ThemedSelect value={verseNum} options={Array.from({ length: Math.max(liveVersesA.length, 6) }, (_, i) => ({ value: i + 1, label: `v${i + 1}` }))} onChange={(val) => { const n = Number(val); setVerseNum(n); if (posterEndVerse < n) setPosterEndVerse(n); setPosterCustomText(''); }} btnClass={pillSelectBtn} menuClass={pillSelectMenu} activeClass={accentBtnClass} />
                  <span className="text-xs opacity-60">to</span>
                  <ThemedSelect value={posterEndVerse} options={Array.from({ length: Math.max(liveVersesA.length, 6) }, (_, i) => ({ value: i + 1, label: `v${i + 1}` }))} onChange={(val) => { setPosterEndVerse(Number(val)); setPosterCustomText(''); }} btnClass={pillSelectBtn} menuClass={pillSelectMenu} activeClass={accentBtnClass} />
                </div>
                <textarea
                  rows={2}
                  value={posterCustomText}
                  onChange={(e) => setPosterCustomText(e.target.value)}
                  placeholder="Optional: override or edit verse caption..."
                  className="w-full px-3 py-2 rounded-2xl bg-black/5 border border-current/15 text-xs outline-none resize-none"
                />
              </div>

              {/* Fill Palette + Image Import */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Fill &amp; Background</span>
                  <div className="flex items-center gap-1.5">
                    <label className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${pillSelectBtn}`}>
                      🖼 Image
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => setPosterImg(String(r.result || ''));
                        r.readAsDataURL(f);
                      }} />
                    </label>
                    {posterImg && (
                      <button onClick={() => setPosterImg(null)} className="px-2 py-1 rounded-lg text-[11px] border border-current/20">Clear</button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {gradients.map((bg, i) => (
                    <button
                      key={i}
                      onClick={() => { setPosterImg(null); setPosterBg(bg); }}
                      className={`w-6 h-6 rounded-full border-2 shadow ${!posterImg && posterBg === bg ? 'border-[#facc15] scale-110' : 'border-white/60'}`}
                      style={{ background: bg }}
                    />
                  ))}
                </div>
                {posterImg && (
                  <div className="flex items-center gap-2 pt-1 text-[11px]">
                    <span className="opacity-70">Overlay Dim:</span>
                    <input type="range" min="0" max="0.8" step="0.05" value={posterDim} onChange={(e) => setPosterDim(Number(e.target.value))} className="flex-1" />
                  </div>
                )}
              </div>

              {/* Saved Poster Presets */}
              <div className="space-y-1.5 pt-1 border-t border-current/10">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Presets</span>
                  <button
                    onClick={() =>
                      setPosterPresets((prev) => [
                        ...prev,
                        { name: `Style ${prev.length + 1}`, bg: posterBg, font: posterFont, color: posterTextColor, frame: posterFrame },
                      ])
                    }
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${pillSelectBtn}`}
                  >
                    + Save Preset
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {posterPresets.map((pr, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setPosterImg(null);
                        setPosterBg(pr.bg);
                        setPosterFont(pr.font);
                        setPosterTextColor(pr.color);
                        setPosterFrame(pr.frame);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${pillSelectBtn}`}
                    >
                      {pr.name}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        );
      })()}

      {/* TAB 4: SAVED HIGHLIGHTS & STUDY NOTES (Full-Width Multi-Column Grid) */}
      {tab === 'saved' && (
        <div className="flex-1 flex flex-col p-5 sm:p-7 min-h-0 overflow-hidden">
          <div className="w-full max-w-7xl mx-auto flex-1 overflow-y-auto min-h-0">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-4">
              {Object.entries(highlights).map(([k, color]) => (
                <div key={k} className={`p-5 rounded-3xl border flex items-start justify-between gap-3 ${cardClasses}`}>
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase opacity-65">{k}</div>
                    <div className="text-sm font-medium mt-1.5 leading-relaxed">{notes[k] || 'Highlighted passage saved to vault.'}</div>
                  </div>
                  <span className="w-5 h-5 rounded-full shrink-0 border border-black/15" style={{ backgroundColor: color }} />
                </div>
              ))}
              {Object.entries(pinnedDevs).map(([k, item]) => (
                <div key={k} className={`p-5 rounded-3xl border flex items-start justify-between gap-3 ${cardClasses}`}>
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase opacity-65">{item.book}</div>
                    <div className="text-sm font-bold mt-0.5">{item.title}</div>
                    <div className="text-xs opacity-80 mt-1 leading-relaxed">{item.snippet}…</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#F0CC66] text-[#141218] text-[10px] font-bold shrink-0">DEV</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
    </EditorialShell>
  );
};

// ============================================================================
// 13. MAIN LAUNCHER SHELL (ArtCraft-Inspired Royal Purple & Gold Suite)
// ============================================================================


export default BibleWorkspace;
