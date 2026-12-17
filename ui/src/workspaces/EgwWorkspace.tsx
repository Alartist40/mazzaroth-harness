import React, { useState, useEffect, useMemo } from 'react';
import * as api from '../api';
import { EditorialShell } from '../components/EditorialShell';
import { SketchedCard } from '../components/ArchitecturalFrame';
import { InteractiveBookshelf } from '../components/InteractiveBookshelf';
import { Icon } from '../components/Icon';
import { useSuite } from '../context/SuiteContext';
import { usePersistedState } from '../hooks/usePersistedState';
import { playOpen, playSuccess, playToggle } from '../utils/sfx';
import { ReaderHighlightBar } from '../components/ReaderHighlightBar';
import { TtsReadButton, VoicePicker, AmbientBar } from '../components/VoiceControls';
import { awardHabitsXp } from '../utils/habitsReward';

const EGW_COVER_OVERRIDES: Record<string, string> = {
  'daughters of god': 'daughters_of_God_cover.jpeg',
  'early writings': 'early_writing_cover.jpeg',
  'counsels for the church': 'counsels_of_church_cover.jpeg',
  'counsels on sabbath school work': 'counsels_on_sabbath_school_cover.jpeg',
  'an appeal to the youth': 'an_appeal_to_the_youth_cover.jpeg',
  'a new life': 'a_new_life_cover.jpeg',
  'a new life (revival and beyond)': 'a_new_life_cover.jpeg',
  'a word to the little flock': 'a_ord_to_the_little_lock_cover.jpeg',
  'a sketch of the christian experience': 'a_sketch_of_the_christian_experience_cover.jpeg',
  'a sketch of the christian experience and views of ellen g. white': 'a_sketch_of_the_christian_experience_cover.jpeg',
  'a solemn appeal': 'a_solemn_appeal_cover.jpeg',
  'call to medical evangelism and health education': 'call_to_medical_evangelism_and_medical_education_cover.jpeg',
  'a call to medical evangelism and health education': 'call_to_medical_evangelism_and_medical_education_cover.jpeg',
  'a call to stand apart': 'call_to_stand_apart_cover.jpeg',
  'call to stand apart': 'call_to_stand_apart_cover.jpeg',
  'christian education': 'christian_education_cover.jpeg',
  'christian experience': 'christian_experience_cover.jpeg',
  'christian experience and teachings of ellen g. white': 'christian_experience_cover.jpeg',
  'christ in his sanctuary': 'christ_in_his_sanctuary_cover.jpeg',
  "christ's object lessons": "christ's_object_lessons_cover.jpeg",
};

const getEgwCoverUrl = (title: string): string => {
  const lower = title.trim().toLowerCase();
  if (EGW_COVER_OVERRIDES[lower]) return `/resources/${EGW_COVER_OVERRIDES[lower]}`;
  const slug = lower.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return `/resources/${slug}_cover.jpeg`;
};

const EGW_TITLE_TR: Record<string, Partial<Record<'ja' | 'es' | 'fr' | 'pt', string>>> = {
  'steps to christ': { ja: 'キリストへの道', es: 'El Camino a Cristo', fr: 'Vers Jésus', pt: 'Caminho a Cristo' },
  'the desire of ages': { ja: '各時代の希望', es: 'El Deseado de Todas las Gentes', fr: 'Jésus-Christ', pt: 'O Desejado de Todas as Nações' },
  'the great controversy': { ja: '大争闘', es: 'El Conflicto de los Siglos', fr: 'La Tragédie des Siècles', pt: 'O Grande Conflito' },
  'patriarchs and prophets': { ja: '人類のあけぼの（族長と預言者）', es: 'Patriarcas y Profetas', fr: 'Patriarches et Prophètes', pt: 'Patriarcas e Profetas' },
  'prophets and kings': { ja: '預言者と王', es: 'Profetas y Reyes', fr: 'Prophètes et Rois', pt: 'Profetas e Reis' },
  'the acts of the apostles': { ja: '使徒の働き', es: 'Los Hechos de los Apóstoles', fr: 'Conquérants Pacifiques', pt: 'Atos dos Apóstolos' },
  'the ministry of healing': { ja: '癒しの奉仕', es: 'El Ministerio de Curación', fr: 'Le Ministère de la Guérison', pt: 'A Ciência do Bom Viver' },
  'education': { ja: '教育', es: 'La Educación', fr: 'Éducation', pt: 'Educação' },
  'early writings': { ja: '初期文集', es: 'Primeros Escritos', fr: 'Premiers Écrits', pt: 'Primeiros Escritos' },
  "christ's object lessons": { ja: 'キリストの実物教訓', es: 'Palabras de Vida del Gran Maestro', fr: 'Les Paraboles de Jésus', pt: 'Parábolas de Jesus' },
  'the adventist home': { ja: 'アドベンチストの家庭', es: 'El Hogar Cristiano', fr: 'Le Foyer Chrétien', pt: 'O Lar Adventista' },
  'child guidance': { ja: '子どもを導く', es: 'Conducción del Niño', fr: 'Éducation des Enfants', pt: 'Orientação da Criança' },
  'christian service': { ja: 'キリスト者の奉仕', es: 'Servicio Cristiano', fr: 'Service Chrétien', pt: 'Serviço Cristão' },
  'christian leadership': { ja: 'キリスト者の指導力', es: 'Liderazgo Cristiano', fr: 'Leadership Chrétien', pt: 'Liderança Cristã' },
  'christian education': { ja: 'キリスト教教育', es: 'Educación Cristiana', fr: 'Éducation Chrétienne', pt: 'Educação Cristã' },
  'christ in his sanctuary': { ja: '聖所におけるキリスト', es: 'Cristo en Su Santuario', fr: 'Christ dans Son Sanctuaire', pt: 'Cristo em Seu Santuário' },
  'counsels on health': { ja: '健康に関する勧告', es: 'Consejos sobre la Salud', fr: 'Conseils sur la Santé', pt: 'Conselhos Sobre Saúde' },
  'counsels for the church': { ja: '教会への勧告', es: 'Consejos para la Iglesia', fr: "Conseils à l'Église", pt: 'Conselhos para a Igreja' },
  'counsels on sabbath school work': { ja: '安息日学校に関する勧告', es: 'Consejos sobre la Obra de la Escuela Sabática', fr: "Conseils sur l'École du Sabbat", pt: 'Conselhos Sobre a Escola Sabatina' },
  'counsels to writers and editors': { ja: '著者と編集者への勧告', es: 'Consejos para Escritores y Editores', fr: 'Conseils aux Écrivains', pt: 'Conselhos aos Escritores' },
  'daughters of god': { ja: '神の娘たち', es: 'Hijas de Dios', fr: 'Filles de Dieu', pt: 'Filhas de Deus' },
  'an appeal to mothers': { ja: '母たちへの訴え', es: 'Un Llamado a las Madres', fr: 'Appel aux Mères', pt: 'Apelo às Mães' },
  'an appeal to the youth': { ja: '青年たちへの訴え', es: 'Un Llamado a los Jóvenes', fr: 'Appel à la Jeunesse', pt: 'Apelo aos Jovens' },
  'a new life': { ja: '新しいいのち', es: 'Una Nueva Vida', fr: 'Une Vie Nouvelle', pt: 'Uma Nova Vida' },
  'a word to the little flock': { ja: '小さな群れへの言葉', es: 'Una Palabra a la Manada Pequeña', fr: 'Un Mot au Petit Troupeau', pt: 'Uma Palavra ao Pequeno Rebanho' },
  'a solemn appeal': { ja: '厳粛な訴え', es: 'Un Llamado Solemne', fr: 'Un Appel Solennel', pt: 'Um Apelo Solene' },
  'confrontation': { ja: '対決', es: 'Confrontación', fr: 'Confrontation', pt: 'Confronto' },
};

const localizeEgwTitle = (title: string, lang: string): string => {
  if (lang === 'en') return title;
  const hit = EGW_TITLE_TR[title.trim().toLowerCase()];
  return (hit && hit[lang as 'ja' | 'es' | 'fr' | 'pt']) || title;
};

interface EgwChapter {
  id: string;
  title: string;
  sections: { id: string; title: string; text: string }[];
}

interface EgwBook {
  id: string;
  docId?: string;
  pdfFile?: string;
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
  const { theme, tr, lang } = useSuite();
  const isCream = theme === 'cream';
  const [egwView, setEgwView] = useState<'library' | 'reader'>('library');
  const [egwShelfMode, setEgwShelfMode] = useState<'shelf' | 'grid'>('shelf');
  const [seriesFilter, setSeriesFilter] = useState<'all' | 'conflict' | 'devotional' | 'education'>('all');
  const [books, setBooks] = useState<EgwBook[]>(EGW_LIBRARY);
  const [selectedId, setSelectedId] = useState<string>('egw-the-desire-of-ages');
  const [searchQuery, setSearchQuery] = useState('');
  const [vaultHits, setVaultHits] = useState<api.SearchHit[]>([]);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const [loadedDocs, setLoadedDocs] = useState<Record<string, EgwChapter[]>>({});
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [notes, setNotes] = usePersistedState<Record<string, string>>('mazzaroth_egw_notes', {});
  const [paraHighlights, setParaHighlights] = usePersistedState<Record<string, 'gold' | 'teal' | 'rose'>>('mazzaroth_egw_highlights', {});
  const [activeHlColor, setActiveHlColor] = useState<'gold' | 'teal' | 'rose'>('gold');

  const toggleParaHighlight = (key: string) => {
    setParaHighlights((prev) => {
      if (prev[key]) {
        playToggle();
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      playSuccess();
      return { ...prev, [key]: activeHlColor };
    });
  };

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
            pdfFile: idxMeta?.pdf_file || undefined,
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
    setNotes((prev) => ({ ...prev, [activeBook.id]: text }));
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
        { id: 'all', label: 'Library', icon: <Icon name="library" className="w-4 h-4" /> },
        { id: 'reader', label: 'Reader', icon: <Icon name="reader" className="w-4 h-4" /> },
        { id: 'conflict', label: 'Conflict', icon: <Icon name="star" className="w-4 h-4" /> },
        { id: 'devotional', label: 'Devotion', icon: <Icon name="heart" className="w-4 h-4" /> },
        { id: 'education', label: 'Edu & Health', icon: <Icon name="cap" className="w-4 h-4" /> },
      ]}
    >
      {egwView === 'library' ? (
        <div className={`flex-1 flex flex-col p-4 sm:p-6 gap-4 min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
          {/* Architectural Category Pills & Search */}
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
                  className={`px-3 py-1.5 border font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
                    seriesFilter === k
                      ? isCream ? 'bg-[#D7C094]/90 text-[#221C16] border-[#2B241C]/70' : 'bg-[#F2B26C] text-[#141218] border-[#F2B26C]'
                      : isCream ? 'bg-[#F3E5C8]/75 border-[#2B241C]/40 text-[#221C16] hover:border-[#2B241C]' : 'bg-[#1C1922] border-[#EBE4D6]/25 text-[#EBE4D6]/80 hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className={`inline-flex border ${isCream ? 'border-[#2B241C]/45 bg-[#F3E5C8]/85' : 'border-[#EBE4D6]/25 bg-[#1C1922]'}`}>
                {(['shelf', 'grid'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setEgwShelfMode(m)}
                    className={`px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase ${
                      egwShelfMode === m
                        ? isCream ? 'bg-[#2B241C] text-[#EFE1C6]' : 'bg-[#F2B26C] text-[#141218]'
                        : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    {m === 'shelf' ? (lang === 'ja' ? '本棚' : 'SHELF') : (lang === 'ja' ? '一覧' : 'GRID')}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`${tr('search')} EGW...`}
                className={`h-8 w-48 sm:w-56 px-3 border text-xs focus:outline-none ${
                  isCream
                    ? 'border-[#2B241C]/45 bg-[#F3E5C8]/85 text-[#221C16] placeholder-[#221C16]/50'
                    : 'border-[#EBE4D6]/25 bg-[#1C1922] text-[#F2ECE1] placeholder-[#EBE4D6]/45'
                }`}
              />
            </div>
          </div>

          {egwShelfMode === 'shelf' ? (
            <InteractiveBookshelf
              isCream={isCream}
              readLabel={tr('readBook')}
              books={visibleBooks.map((b) => ({
                id: b.id,
                title: localizeEgwTitle(b.title, lang),
                badge: b.code,
                subtitle: b.chapters > 0
                  ? `${b.chapters} ${lang === 'ja' ? '章' : lang === 'es' ? 'Capítulos' : lang === 'fr' ? 'Chapitres' : lang === 'pt' ? 'Capítulos' : 'Chapters'}`
                  : (lang === 'ja' ? '全アーカイブ' : 'Full Archive'),
                coverUrl: getEgwCoverUrl(b.title),
                coverGrad: b.coverGrad,
                active: b.id === selectedId,
              }))}
              onOpenBook={(bookId) => {
                playOpen();
                setSelectedId(bookId);
                setEgwView('reader');
              }}
            />
          ) : (
          /* 2:3 Uniform 6-Column Book Cover Shelf */
          <div className="flex-1 overflow-y-auto pr-1 min-h-0">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 pb-6 items-stretch">
              {visibleBooks.map((b) => (
                <SketchedCard
                  key={b.id}
                  isDark={!isCream}
                  className="p-2.5 h-full flex flex-col justify-between gap-2.5"
                >
                  <button
                    onClick={() => {
                      playOpen();
                      setSelectedId(b.id);
                      setEgwView('reader');
                    }}
                    style={{ background: b.coverGrad }}
                    className="relative w-full aspect-[2/3] overflow-hidden border border-[#2B241C]/35 flex flex-col justify-between p-3 text-left text-white group"
                  >
                    {!failedCovers[b.id] && (
                      <img
                        src={getEgwCoverUrl(b.title)}
                        alt={b.title}
                        loading="lazy"
                        onError={() => setFailedCovers((prev) => ({ ...prev, [b.id]: true }))}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30 pointer-events-none" />
                    <span className="relative z-10 px-2 py-0.5 border border-white/30 bg-black/45 text-[9px] font-mono uppercase tracking-wider self-start">
                      {b.code}
                    </span>
                    <div className="relative z-10">
                      <div className="text-sm font-serif font-extrabold leading-tight line-clamp-2">{localizeEgwTitle(b.title, lang)}</div>
                      <div className="text-[10px] opacity-80 mt-0.5">{b.chapters > 0 ? `${b.chapters} ${lang === 'ja' ? '章' : lang === 'es' ? 'Capítulos' : lang === 'fr' ? 'Chapitres' : lang === 'pt' ? 'Capítulos' : 'Chapters'}` : (lang === 'ja' ? '全アーカイブ' : 'Full Archive')}</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      playOpen();
                      setSelectedId(b.id);
                      setEgwView('reader');
                    }}
                    className={`mt-auto w-full py-1.5 border font-mono text-[10px] font-bold uppercase tracking-widest transition-colors ${
                      isCream
                        ? 'bg-[#E69F52]/45 hover:bg-[#262019] hover:text-[#F6EFE0] text-[#221C16] border-[#9E5B14]'
                        : 'bg-[#F2B26C] hover:bg-[#F2ECE1] text-[#141218] border-[#F2B26C]'
                    }`}
                  >
                    {tr('readBook')}
                  </button>
                </SketchedCard>
              ))}
            </div>
          </div>
          )}
        </div>
      ) : (() => {
        const docChapters = loadedDocs[activeBook.docId || activeBook.id] || [];
        const currentCh = docChapters[chapterIdx];
        return (
        <div className={`flex-1 flex flex-col p-5 sm:p-6 gap-4 min-h-0 overflow-y-auto ${isCream ? 'bg-[#fbf5e9] text-[#1e1b18]' : 'bg-[#07050c] text-[#f6f3ff]'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <button
              onClick={() => setEgwView('library')}
              style={{ backgroundColor: 'var(--mz-surface)', borderColor: 'var(--mz-border)', color: 'var(--mz-ink)' }}
              className="px-3.5 py-1.5 border text-xs font-mono font-bold hover:opacity-85"
            >
              ← {tr('back')}
            </button>

            {docChapters.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  disabled={chapterIdx <= 0}
                  onClick={() => setChapterIdx((i) => Math.max(0, i - 1))}
                  style={{ backgroundColor: 'var(--mz-surface)', borderColor: 'var(--mz-border)', color: 'var(--mz-ink)' }}
                  className="px-3 py-1.5 border text-xs font-mono font-bold disabled:opacity-40"
                >
                  ← Prev
                </button>
                <select
                  value={chapterIdx}
                  onChange={(e) => setChapterIdx(Number(e.target.value))}
                  style={{ backgroundColor: 'var(--mz-surface)', borderColor: 'var(--mz-border)', color: 'var(--mz-ink)' }}
                  className="max-w-[260px] px-3 py-1.5 border text-xs font-mono font-semibold"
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
                  style={{ backgroundColor: 'var(--mz-surface)', borderColor: 'var(--mz-border)', color: 'var(--mz-ink)' }}
                  className="px-3 py-1.5 border text-xs font-mono font-bold disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <AmbientBar />
              <VoicePicker />
              <TtsReadButton
                text={currentCh ? currentCh.sections.map((s) => s.text).join(' ') : activeBook.summary}
                label="EGW AUDIO"
              />
              {activeBook.pdfFile && (
                <a
                  href={`/resources/${activeBook.pdfFile}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 rounded-full bg-[#fef3c7] border border-[#1e1b18] text-[#1e1b18] font-mono text-[10px] font-bold hover:bg-white"
                  title={`Open original PDF: ${activeBook.title}`}
                >
                  PDF ↗
                </a>
              )}
              <span className="px-3 py-1 rounded-full bg-[#facc15] border border-[#1e1b18] text-[#1e1b18] font-mono text-[10px] font-bold">
                {docChapters.length > 0 ? `${docChapters.length} Chapters` : activeBook.bibleRef}
              </span>
            </div>
          </div>

          <ReaderHighlightBar
            activeColor={activeHlColor}
            onSelectColor={setActiveHlColor}
            isCream={isCream}
            label="CLICK PARAGRAPH TO HIGHLIGHT:"
          />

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
            <div style={{ backgroundColor: 'var(--mz-surface)', borderColor: 'var(--mz-border)', color: 'var(--mz-ink)' }} className="border p-8 text-center text-sm font-mono opacity-75">
              Loading full book from SQLite archive...
            </div>
          ) : currentCh ? (
            <article style={{ backgroundColor: 'var(--mz-surface)', borderColor: 'var(--mz-border)', color: 'var(--mz-ink)' }} className="border p-6 sm:p-8 space-y-5">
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
                    {sec.text.split(/\n{2,}/).map((para, pIdx) => {
                      const pKey = `${activeBook.id}-c${chapterIdx}-s${sIdx}-p${pIdx}`;
                      const hl = paraHighlights[pKey];
                      const hlCls = hl
                        ? hl === 'gold'
                          ? 'bg-[#F3C64F]/18 border-l-4 border-[#F3C64F] pl-4 py-2'
                          : hl === 'teal'
                          ? 'bg-[#4ECDC4]/18 border-l-4 border-[#4ECDC4] pl-4 py-2'
                          : 'bg-[#E87A90]/18 border-l-4 border-[#E87A90] pl-4 py-2'
                        : 'border-l-2 border-transparent pl-3 hover:border-current/25 py-1';
                      return (
                        <div
                          key={pIdx}
                          onClick={() => toggleParaHighlight(pKey)}
                          className={`cursor-pointer transition-all ${hlCls}`}
                        >
                          <p className="text-base font-serif leading-relaxed opacity-95">
                            {para.trim()}
                          </p>
                          {hl && (
                            <div className="mt-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider opacity-75">
                              <span>HIGHLIGHTED ({hl})</span>
                              <span>[CLICK TO REMOVE]</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-current/15 flex items-center justify-between">
                <span className="font-mono text-[10px] opacity-65">CHAPTER {chapterIdx + 1} OF {docChapters.length}</span>
                <button
                  onClick={() => {
                    playSuccess();
                    awardHabitsXp(15, 5, `EGW Sealed: ${activeBook.title} Ch.${chapterIdx + 1}`);
                  }}
                  style={{ borderColor: 'var(--mz-border)', backgroundColor: 'var(--mz-bg)' }}
                  className="px-3.5 py-1.5 border font-mono text-[10px] font-bold uppercase hover:opacity-85"
                >
                  ★ SEAL CHAPTER COMPLETE (+15 XP)
                </button>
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
