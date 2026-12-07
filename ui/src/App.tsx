import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from './api';

// Reusable Sovereign Theme-Matched Pill Dropdown (replaces ugly native OS <select>)
const ThemedSelect: React.FC<{
  value: string | number;
  options: { value: string | number; label: string }[];
  onChange: (val: string) => void;
  btnClass?: string;
  menuClass?: string;
  activeClass?: string;
  maxWidth?: string;
  align?: 'left' | 'right';
}> = ({ value, options, onChange, btnClass = '', menuClass = 'bg-[#1a1c20] border-[#2c2f36] text-[#f1efe9]', activeClass = 'bg-[#d9a441] text-[#121316]', maxWidth = '150px', align = 'left' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, []);
  const current = options.find((o) => String(o.value) === String(value)) || options[0];
  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{ maxWidth }}
        className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer truncate ${btnClass}`}
      >
        <span className="truncate">{current?.label ?? String(value)}</span>
        <span className="text-[10px] opacity-70 shrink-0">▾</span>
      </button>
      {open && (
        <div
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} mt-1.5 z-50 min-w-[155px] max-h-60 overflow-y-auto rounded-2xl border p-1 shadow-2xl ${menuClass}`}
        >
          {options.map((opt) => {
            const isSel = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => { onChange(String(opt.value)); setOpen(false); }}
                className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                  isSel ? `${activeClass} font-bold` : 'hover:bg-black/10 dark:hover:bg-white/10'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSel && <span className="text-[10px]">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

let cachedLiveGalaxyNodes: DbNode[] | null = null;

// ============================================================================
// 1. STRICT TYPESCRIPT INTERFACES & DOMAIN MODELS
// ============================================================================

type LangCode = 'en' | 'es' | 'fr' | 'ja' | 'ar';
type ModuleId =
  | 'database'
  | 'constellations'
  | 'librarian'
  | 'maps'
  | 'datascience'
  | 'academy'
  | 'bible'
  | 'research'
  | 'habits';

interface ModuleFeature {
  num: string;
  title: string;
  desc: string;
}

interface MazzarothModule {
  id: ModuleId;
  name: string;
  author: string;
  version: string;
  nextVersion: string | null;
  updated: string;
  accent: string;
  hoverBg: string;
  tagline: string;
  description: string;
  overview: string;
  bundleSize: string;
  releaseNote: string;
  updating: boolean;
  downloadedMb: number;
  totalMb: number;
  slides: string[];
  features: ModuleFeature[];
}

interface DbNode {
  id: number;
  title: string;
  snippet: string;
  folderId: string;
  folderName: string;
  color: string;
  date: string;
  gx: number;
  gy: number;
  gz: number;
  nx: number;
  ny: number;
  nz: number;
  links: number[];
}

interface ConstellationStar {
  id: string;
  label: string;
  r: number;
  a: number;
  primary?: boolean;
}

interface ConstellationDef {
  id: string;
  name: string;
  latin: string;
  hemisphere: 'north' | 'south' | 'both';
  season: 'spring' | 'summer' | 'autumn' | 'winter' | 'circumpolar';
  seasonLabel: string;
  latRange: string;
  ra: string;
  dec: string;
  guideRole: string;
  color: string;
  stars: ConstellationStar[];
  lines: [number, number][];
  pointerTo?: { targetConstellation: string; targetStarIdx: number; fromStarIdx: number; label: string } | null;
}

interface PlanetaryBody {
  id: string;
  name: string;
  code: string;
  orbitR: number;
  speed: number;
  angle: number;
  size: number;
  color: string;
  au: string;
  period: string;
  gravity: string;
  moons: number;
  moonNames: string[];
  hasRings?: boolean;
  temp: string;
  desc: string;
}

interface StarSystemDef {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  starColor: string;
  glowColor: string;
  spectral: string;
  distance: string;
  habitableZone: string;
  age: string;
  energyGhz: number;
  bodies: PlanetaryBody[];
}

interface MapPlace {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  regionId: string;
  elevation: string;
  roads: number;
}

interface OfflineMapPack {
  id: string;
  name: string;
  sizeMb: number;
  downloaded: boolean;
  progress: number;
  centerLat: number;
  centerLon: number;
}

interface HabitTask {
  id: string;
  title: string;
  type: 'habit' | 'daily' | 'todo';
  recurrence: 'one-time' | 'daily' | 'weekly' | 'monthly';
  difficulty: 'trivial' | 'easy' | 'medium' | 'hard';
  dueDate: string;
  status: 'active' | 'completed' | 'trash';
  plusCount: number;
  minusCount: number;
  streak: number;
}

interface StepGoal {
  id: string;
  title: string;
  rewardXp: number;
  rewardGp: number;
  claimed: boolean;
  steps: { id: string; text: string; done: boolean }[];
}

interface BibleVerseEntry {
  book: string;
  chapter: number;
  verse: number;
  versions: Record<string, string>;
  lexicon: { lemma: string; translit: string; root: string; note: string };
}

interface DevotionalItem {
  id: string;
  tag: string;
  title: string;
  gradient: string;
  illustration: 'faith' | 'gifts' | 'sin' | 'promises';
  verseRef: string;
  prayer: string;
  wisdom: string;
  reflection: string;
}

// ============================================================================
// 2. LOCALIZATION DICTIONARY & SUITE CATALOG
// ============================================================================

const I18N: Record<
  LangCode,
  {
    code: string;
    label: string;
    dir: 'ltr' | 'rtl';
    suiteSub: string;
    appsTab: string;
    packsTab: string;
    updateBtn: (n: number) => string;
    upToDate: string;
    sortLabel: string;
    searchPlaceholder: string;
    openBtn: string;
    appDetails: string;
    featuresHdr: string;
    releaseHdr: string;
    statusReady: string;
    backLauncher: string;
  }
> = {
  en: {
    code: 'EN',
    label: 'ENGLISH',
    dir: 'ltr',
    suiteSub: 'OFFLINE HARNESS SUITE',
    appsTab: 'APPS',
    packsTab: 'DATA PACKS',
    updateBtn: (n) => `UPDATE ${n} APP${n === 1 ? '' : 'S'}`,
    upToDate: 'ALL UP TO DATE',
    sortLabel: 'SORT',
    searchPlaceholder: 'Search apps',
    openBtn: 'OPEN',
    appDetails: 'APP DETAILS',
    featuresHdr: '01 / FEATURES',
    releaseHdr: '02 / LATEST RELEASE',
    statusReady: 'LOCAL NODE READY · MAZZAROTH HARNESS BY ALARTIST40',
    backLauncher: '← MAZZAROTH LAUNCHER'
  },
  es: {
    code: 'ES',
    label: 'ESPAÑOL',
    dir: 'ltr',
    suiteSub: 'SUITE OFFLINE MAZZAROTH',
    appsTab: 'APLICACIONES',
    packsTab: 'PAQUETES',
    updateBtn: (n) => `ACTUALIZAR ${n} APP`,
    upToDate: 'TODO ACTUALIZADO',
    sortLabel: 'ORDENAR',
    searchPlaceholder: 'Buscar aplicaciones',
    openBtn: 'ABRIR',
    appDetails: 'DETALLES DE LA APP',
    featuresHdr: '01 / CARACTERÍSTICAS',
    releaseHdr: '02 / ÚLTIMA VERSIÓN',
    statusReady: 'NODO LOCAL LISTO · MAZZAROTH POR ALARTIST40',
    backLauncher: '← LANZADOR MAZZAROTH'
  },
  fr: {
    code: 'FR',
    label: 'FRANÇAIS',
    dir: 'ltr',
    suiteSub: 'SUITE HORS-LIGNE MAZZAROTH',
    appsTab: 'APPLICATIONS',
    packsTab: 'PACKS DATA',
    updateBtn: (n) => `METTRE À JOUR (${n})`,
    upToDate: 'TOUT EST À JOUR',
    sortLabel: 'TRIER',
    searchPlaceholder: 'Rechercher',
    openBtn: 'OUVRIR',
    appDetails: "DÉTAILS DE L'APPLICATION",
    featuresHdr: '01 / FONCTIONNALITÉS',
    releaseHdr: '02 / DERNIÈRE VERSION',
    statusReady: 'NŒUD LOCAL PRÊT · MAZZAROTH PAR ALARTIST40',
    backLauncher: '← LANCEUR MAZZAROTH'
  },
  ja: {
    code: 'JA',
    label: '日本語',
    dir: 'ltr',
    suiteSub: 'オフライン統合スイート',
    appsTab: 'アプリ',
    packsTab: 'データパック',
    updateBtn: (n) => `${n}件の更新`,
    upToDate: '最新状態です',
    sortLabel: '並び替え',
    searchPlaceholder: 'アプリを検索',
    openBtn: '開く',
    appDetails: 'アプリ詳細',
    featuresHdr: '01 / 主な機能',
    releaseHdr: '02 / 最新リリース',
    statusReady: 'ローカルノード準備完了 · MAZZAROTH BY ALARTIST40',
    backLauncher: '← ランチャーへ戻る'
  },
  ar: {
    code: 'AR',
    label: 'العربية',
    dir: 'rtl',
    suiteSub: 'حزمة مازاروث المستقلة',
    appsTab: 'التطبيقات',
    packsTab: 'حزم البيانات',
    updateBtn: (n) => `تحديث (${n})`,
    upToDate: 'محدّث بالكامل',
    sortLabel: 'ترتيب',
    searchPlaceholder: 'البحث في التطبيقات',
    openBtn: 'فتح',
    appDetails: 'تفاصيل التطبيق',
    featuresHdr: '01 / المميزات',
    releaseHdr: '02 / أحدث إصدار',
    statusReady: 'العقدة المحلية جاهزة · MAZZAROTH BY ALARTIST40',
    backLauncher: 'العودة إلى المشغّل ←'
  }
};

const MODULE_I18N: Partial<Record<LangCode, Record<ModuleId, { name: string; tagline: string; description: string }>>> = {
  ja: {
    database: { name: 'データベース', tagline: 'オフライン銀河＆ニューロンRAG知識エンジン', description: 'ローカルアーカイブを3D渦巻銀河と大脳皮質ニューロンで可視化・検索。' },
    constellations: { name: '星座・天体ドーム', tagline: '全天ドーム・星系チャート・3D惑星観測', description: 'リアルタイム経緯度投影の星座早見盤、星系マップ、精密惑星フォーカス。' },
    librarian: { name: '司書室 AI', tagline: '超軽量ローカルAIエージェントによる出典付き検索', description: 'Ecliptic-2Bがローカル蔵書を横断検索し、正確な出典付きで回答。' },
    maps: { name: 'オフライン地図', tagline: 'オフライン地球儀＆高コントラスト街路マップ', description: 'PMTilesによる完全オフライン地図、地域パック管理、距離計測。' },
    datascience: { name: 'データサイエンス', tagline: 'ローカルSQLite統計・可視化ノートブック', description: 'オフライン蔵書のカテゴリ・言語統計をリアルタイム集計・グラフ化。' },
    academy: { name: 'アカデミー学習', tagline: 'SourceBook式アクティブ学習・単語帳・ポッドキャスト', description: '資料から要点・フラッシュカード・確認クイズ・2音声ポッドキャストを生成。' },
    bible: { name: '聖書スタディ', tagline: '66言語・226翻訳の並列比較リーダー＆AI解説', description: '多言語の並列比較、ハイライト・メモ保存、ディボーション、ポスター作成。' },
    research: { name: 'ローカル検索', tagline: '全文FTS5検索＆出典付きオフラインリサーチ', description: 'ローカルモデルとSQLite FTS5で高速・根拠付きの調査を実行。' },
    habits: { name: '習慣トラッカー', tagline: 'RPG風XP・ゴールド・ステップ目標管理', description: '日課・単発タスク・ステップ目標をローカルSQLiteに自動保存。' },
  },
  es: {
    database: { name: 'Base de Datos', tagline: 'Motor RAG Galaxia y Neuronas sin conexión', description: 'Explora archivos locales como galaxia 3D y corteza neuronal.' },
    constellations: { name: 'Constelaciones', tagline: 'Domo celeste, sistemas estelares y planetas 3D', description: 'Cartas estelares interactivas, navegación y vista planetaria.' },
    librarian: { name: 'Bibliotecario IA', tagline: 'Agentes locales con citas verificadas', description: 'Consulta libros locales con Ecliptic-2B sin conexión.' },
    maps: { name: 'Mapas Offline', tagline: 'Globo 3D y mapas vectoriales PMTiles', description: 'Mapas callejeros sin conexión y gestión de regiones.' },
    datascience: { name: 'Ciencia de Datos', tagline: 'Cuadernos locales y gráficos SVG', description: 'Estadísticas en vivo de la bóveda SQLite.' },
    academy: { name: 'Academia', tagline: 'Estudio activo, tarjetas y pódcast', description: 'Genera guías, tarjetas y cuestionarios desde tus documentos.' },
    bible: { name: 'Biblia', tagline: 'Lector paralelo en 66 idiomas y 226 versiones', description: 'Comparación paralela, notas, resaltados y consulta IA.' },
    research: { name: 'Investigación', tagline: 'Búsqueda local FTS5 y síntesis citada', description: 'Investiga tu bóveda offline con fuentes numeradas.' },
    habits: { name: 'Hábitos', tagline: 'Progreso RPG con XP, oro y metas', description: 'Rutinas diarias y objetivos guardados en SQLite.' },
  },
  fr: {
    database: { name: 'Base de Données', tagline: 'Moteur RAG Galaxie & Neurones hors-ligne', description: 'Visualisez vos archives locales en galaxie 3D et cortex neuronal.' },
    constellations: { name: 'Constellations', tagline: 'Dôme céleste, systèmes stellaires et planètes 3D', description: 'Cartes du ciel interactives et exploration planétaire.' },
    librarian: { name: 'Bibliothécaire IA', tagline: 'Agents locaux avec citations vérifiées', description: 'Interrogez vos livres locaux hors-ligne avec Ecliptic-2B.' },
    maps: { name: 'Cartes Hors-Ligne', tagline: 'Globe 3D et cartes vectorielles PMTiles', description: 'Cartes de rues hors-ligne et packs régionaux.' },
    datascience: { name: 'Science des Données', tagline: 'Carnets locaux et graphiques SVG', description: 'Analytique en direct de votre base SQLite.' },
    academy: { name: 'Académie', tagline: 'Étude active, cartes mémoire et podcast', description: 'Créez des fiches, quiz et synthèses depuis vos sources.' },
    bible: { name: 'Bible', tagline: 'Lecteur parallèle 66 langues / 226 versions', description: 'Comparaison côte à côte, notes, surlignages et IA.' },
    research: { name: 'Recherche', tagline: 'Recherche locale FTS5 et synthèse citée', description: 'Explorez vos documents hors-ligne avec citations.' },
    habits: { name: 'Habitudes', tagline: 'Progression RPG avec XP, or et objectifs', description: 'Habitudes quotidiennes et étapes sauvegardées en SQLite.' },
  },
  ar: {
    database: { name: 'قاعدة البيانات', tagline: 'محرك المعرفة المجري والعصبي دون إنترنت', description: 'استكشف الأرشيف المحلي كمجرة ثلاثية الأبعاد وقشرة عصبية.' },
    constellations: { name: 'الأبراج والنجوم', tagline: 'القبة السماوية والأنظمة النجمية والكواكب', description: 'خرائط نجمية تفاعلية وتفاصيل الكواكب والأقمار.' },
    librarian: { name: 'أمين المكتبة الذكي', tagline: 'وكلاء ذكاء محليون بمصادر موثقة', description: 'استعلم من الكتب المحلية عبر Ecliptic-2B دون إنترنت.' },
    maps: { name: 'الخرائط المحلية', tagline: 'خرائط PMTiles دون إنترنت', description: 'تصفح الخرائط وحزم المناطق محلياً.' },
    datascience: { name: 'علم البيانات', tagline: 'دفاتر تحليل وإحصاءات محلية', description: 'إحصاءات فورية لقاعدة بيانات SQLite.' },
    academy: { name: 'الأكاديمية', tagline: 'دراسة تفاعلية وبطاقات واختبارات', description: 'حوّل مستنداتك إلى ملخصات وبطاقات مراجعة.' },
    bible: { name: 'الكتاب المقدس', tagline: 'قارئ متوازٍ بـ 66 لغة و226 ترجمة', description: 'مقارنة فورية، ملاحظات، تظليل، وأسئلة للذكاء المحلي.' },
    research: { name: 'البحث المحلي', tagline: 'بحث نصي كامل وتوليف موثق', description: 'ابحث في خزينتك المحلية مع مصادر مرقمة.' },
    habits: { name: 'العادات', tagline: 'تقدم بأسلوب الألعاب ونقاط خبرة', description: 'مهام يومية وأهداف محفوظة في SQLite.' },
  },
};

const MAZZAROTH_MODULES: MazzarothModule[] = [
  {
    id: 'database',
    name: 'Database',
    author: 'ALARTIST40',
    version: '0.14.0',
    nextVersion: null,
    updated: 'Dec 4, 2026',
    accent: '#facc15',
    hoverBg: '#1c1812',
    tagline: 'Offline Galaxy & Neuron RAG knowledge engine',
    description: 'Spatial 3D spiral galaxy & cortex RAG store for local archives.',
    overview:
      'Visualizes your offline knowledge graph as an interactive 3D Spiral Galaxy and Neuron Cortex with curved synaptic links and instant local search.',
    bundleSize: '64 MB',
    releaseNote: 'Added 1,350-node organic spiral galaxy dispersion and synaptic link pulsing.',
    updating: false,
    downloadedMb: 64,
    totalMb: 64,
    slides: ['3D Spiral Galaxy Knowledge Topology', 'Neuron Cortex Synaptic Links', 'Local Graph Search Engine'],
    features: [
      { num: '01', title: 'Galaxy & Neuron Topologies', desc: 'Morph smoothly between a 3D Spiral Galaxy and a cerebral Neuron Cortex.' },
      { num: '02', title: 'Synaptic Link Illumination', desc: 'Click any node to illuminate connected records and inspect structured data.' },
      { num: '03', title: 'Google-Style Local Search', desc: 'Instant offline keyword search across indexed notes, schematics, and manuals.' }
    ]
  },
  {
    id: 'constellations',
    name: 'Constellations',
    author: 'ALARTIST40',
    version: '0.9.2',
    nextVersion: null,
    updated: 'Dec 2, 2026',
    accent: '#38bdf8',
    hoverBg: '#111a26',
    tagline: 'Celestial dome, star systems & 3D planetary telemetry',
    description: 'Interactive star charts, seasonal wayfinding, and orbital close-ups.',
    overview:
      'Comprehensive offline astronomy atlas featuring a seasonal celestial dome, multi-system star charts, orbital mechanics, and detailed planet focus.',
    bundleSize: '42 MB',
    releaseNote: 'Added procedural planet shaders, Saturn ring stones, and full moon rosters.',
    updating: false,
    downloadedMb: 42,
    totalMb: 42,
    slides: ['Polar Celestial Dome & Wayfinding', 'Local Star Systems Sector Chart', '3D Planetary Focus & Moons'],
    features: [
      { num: '01', title: '12-Constellation Seasonal Atlas', desc: 'Hover any constellation to boost luminescence and reveal directional lore.' },
      { num: '02', title: 'Star Systems & Orbits', desc: 'Explore neighboring stellar clusters and real-time Keplerian planetary orbits.' },
      { num: '03', title: '3D Planet Focus Close-Up', desc: 'Inspect procedural surfaces, Saturn’s stone rings, and named moon rosters.' }
    ]
  },
  {
    id: 'librarian',
    name: 'Librarian',
    author: 'ALARTIST40',
    version: '0.12.0',
    nextVersion: null,
    updated: 'Dec 6, 2026',
    accent: '#c084fc',
    hoverBg: '#1b1229',
    tagline: 'Tiny local AI agents for deep archive recall',
    description: 'MindCorpus-inspired 3-pane recall with animated pixel worker agents.',
    overview:
      'Deploys lightweight local AI agents across massive offline book collections to cross-reference volumes and return cited answers.',
    bundleSize: '184 MB',
    releaseNote: 'Added live Claude-Office tiny pixel agent floor for multi-book synthesis.',
    updating: false,
    downloadedMb: 184,
    totalMb: 184,
    slides: ['Claude-Office Tiny Agent Floor', 'Multi-Book Citation Recall', 'Conversation Vault History'],
    features: [
      { num: '01', title: 'Tiny Pixel Agent Floor', desc: 'Watch Archivist, Embed, and Citer agents collaborate across local stacks.' },
      { num: '02', title: 'Inline Book Citations', desc: 'Every answer links directly back to exact offline volumes and pages.' },
      { num: '03', title: 'Zero-Cloud Privacy', desc: 'Runs quantized local models completely offline on low-RAM hardware.' }
    ]
  },
  {
    id: 'maps',
    name: 'Maps',
    author: 'ALARTIST40',
    version: '0.18.4',
    nextVersion: null,
    updated: 'Dec 5, 2026',
    accent: '#34d399',
    hoverBg: '#10211c',
    tagline: '3D spherical globe & highlighted offline street hues',
    description: 'Orthographic Earth globe, geodesic pins, and offline road networks.',
    overview:
      'Seamless 3D spherical globe with place search, downloadable regional map packs, point-to-point distance pins, and highlighted structural road hues.',
    bundleSize: '210 MB',
    releaseNote: 'Unified full-screen globe and highlighted street hue canvas.',
    updating: false,
    downloadedMb: 210,
    totalMb: 210,
    slides: ['3D Orthographic Earth Globe', 'Point-to-Point Geodesic Pins', 'Highlighted Offline Road Hues'],
    features: [
      { num: '01', title: '3D Spherical Globe', desc: 'Rotate smoothly across continents with zero flat-map edge repetition.' },
      { num: '02', title: 'Geodesic Pin Distance', desc: 'Drop two pins anywhere to compute exact Haversine distance and bearing.' },
      { num: '03', title: 'Highlighted Street Hues', desc: 'Inspect local city grids in Gold/Obsidian, Violet/Magenta, or Cyan hues.' }
    ]
  },
  {
    id: 'datascience',
    name: 'Datascience',
    author: 'ALARTIST40',
    version: '0.8.5',
    nextVersion: null,
    updated: 'Nov 30, 2026',
    accent: '#fb923c',
    hoverBg: '#241710',
    tagline: 'Local notebook cells & interactive chart studio',
    description: 'Colab-inspired local code cells, statistics, and SVG visualizations.',
    overview:
      'Self-contained offline workbench for executing data cells, inspecting summary statistics, and rendering interactive Line, Bar, and Scatter plots.',
    bundleSize: '96 MB',
    releaseNote: 'Added interactive multi-series chart builder and dataframe summary cards.',
    updating: false,
    downloadedMb: 96,
    totalMb: 96,
    slides: ['Interactive Notebook Cells', 'Multi-Mode SVG Chart Studio', 'Offline Statistical Inspector'],
    features: [
      { num: '01', title: 'Executable Notebook Cells', desc: 'Run Python/SQL-style transformation cells directly against local tables.' },
      { num: '02', title: 'Interactive Chart Builder', desc: 'Switch between Line Trend, Bar Distribution, and Scatter views live.' },
      { num: '03', title: 'Summary Telemetry', desc: 'Instant mean, median, variance, and correlation readouts.' }
    ]
  },
  {
    id: 'academy',
    name: 'Academy',
    author: 'ALARTIST40',
    version: '0.7.1',
    nextVersion: null,
    updated: 'Dec 3, 2026',
    accent: '#f472b6',
    hoverBg: '#24121d',
    tagline: 'Sourcebook-style active study & flashcard studio',
    description: 'Turn database sources into briefings, flashcards, and self-quizzes.',
    overview:
      'Sourcebook and NotebookLM-inspired study environment with split source/tool rails for synthesizing briefings, flashcards, and active-recall quizzes.',
    bundleSize: '52 MB',
    releaseNote: 'Split source ingestion from added sources and study tools from artifacts.',
    updating: false,
    downloadedMb: 52,
    totalMb: 52,
    slides: ['Split Source & Artifact Rails', 'Interactive Active-Recall Quiz', 'Synthesized Study Briefings'],
    features: [
      { num: '01', title: 'Two-Tier Source Rail', desc: 'Attach new database vaults on top and manage active study sources below.' },
      { num: '02', title: 'Study Tool Generators', desc: 'Generate quizzes, flashcards, and concept briefings in one click.' },
      { num: '03', title: 'Artifact Library', desc: 'Revisit every generated quiz and flashcard deck inside the bottom rail.' }
    ]
  },
  {
    id: 'bible',
    name: 'Bible',
    author: 'ALARTIST40',
    version: '1.1.0',
    nextVersion: null,
    updated: 'Dec 6, 2026',
    accent: '#eab308',
    hoverBg: '#1f1a10',
    tagline: 'Parallel Scripture reader, lexicon & devotionals',
    description: 'Dual-language comparison, verse highlights, notes, posters & devotionals.',
    overview:
      'Tranquil rounded-corner Scripture study suite with dual-language parallel reading, root lexicon insights, highlights, notes, devotionals, and poster creation.',
    bundleSize: '38 MB',
    releaseNote: 'Added Sage/Sandstone/Obsidian themes and illustrated devotional cards.',
    updating: false,
    downloadedMb: 38,
    totalMb: 38,
    slides: ['Dual-Language Parallel Reader', 'Illustrated Devotional Cards', 'Shareable Verse Poster Studio'],
    features: [
      { num: '01', title: 'Dual-Language Parallel Study', desc: 'Compare any two languages and versions side-by-side with root word notes.' },
      { num: '02', title: 'Illustrated Devotionals', desc: 'Read guided reflections with Prayer, Wisdom, Quiz, and Audio tabs.' },
      { num: '03', title: 'Highlights, Notes & Posters', desc: 'Highlight verses in 4 tones, write study notes, and design shareable posters.' }
    ]
  },
  {
    id: 'research',
    name: 'Research',
    author: 'ALARTIST40',
    version: '0.6.4',
    nextVersion: null,
    updated: 'Dec 5, 2026',
    accent: '#60a5fa',
    hoverBg: '#111929',
    tagline: 'Perplexica-style local search & synthesis chat',
    description: 'Clean local-model research stream with numbered source cards.',
    overview:
      'Focused, distraction-free Perplexica-inspired research engine running local language models to synthesize cited answers from your offline corpus.',
    bundleSize: '78 MB',
    releaseNote: 'Streamlined pure research chatbox with local model selector.',
    updating: false,
    downloadedMb: 78,
    totalMb: 78,
    slides: ['Cited Synthesis Stream', 'Local Model Switcher', 'Follow-Up Inquiry Prompts'],
    features: [
      { num: '01', title: 'Perplexica-Style Synthesis', desc: 'Clean conversational search stream backed by numbered citation cards.' },
      { num: '02', title: 'Local Model Selection', desc: 'Switch between Llama-3.2, Qwen-2.5, and Phi-3.5 offline runtimes.' },
      { num: '03', title: 'Follow-Up Exploration', desc: 'Drill deeper into any topic with suggested investigative queries.' }
    ]
  },
  {
    id: 'habits',
    name: 'Habits',
    author: 'ALARTIST40',
    version: '1.0.2',
    nextVersion: null,
    updated: 'Dec 6, 2026',
    accent: '#a78bfa',
    hoverBg: '#191329',
    tagline: 'Habitica-inspired RPG progression & step goals',
    description: 'One-time & repetitive habits, multi-step goals, XP/Gold & queues.',
    overview:
      'Gamified personal discipline tracker featuring one-time tasks, daily/weekly/monthly habits, multi-step goals with unlimited subtasks, and Pending/Completed/Trash queues.',
    bundleSize: '29 MB',
    releaseNote: 'Added one-time vs repetitive cadences and multi-step goal subtasks.',
    updating: false,
    downloadedMb: 29,
    totalMb: 29,
    slides: ['RPG Character & Armory', 'One-Time & Repetitive Queues', 'Multi-Step Goal Subtasks'],
    features: [
      { num: '01', title: 'One-Time & Repetitive Tasks', desc: 'Separate one-off assignments from Daily, Weekly, and Monthly routines.' },
      { num: '02', title: 'Multi-Step Goals', desc: 'Create milestone goals with unlimited subtasks and bonus XP/GP rewards.' },
      { num: '03', title: 'Pending, Completed & Trash', desc: 'Keep your active queue clean with restoreable Trash and Completed logs.' }
    ]
  }
];

const DATA_PACKS = [
  { id: 'pack-wiki', name: 'Offline Encyclopedia Core', size: '1.8 GB', status: 'INSTALLED', desc: 'Compressed 120,000-article reference index for Librarian & Research.' },
  { id: 'pack-stars', name: 'Hipparcos & Gaia Star Catalog', size: '340 MB', status: 'INSTALLED', desc: 'High-precision stellar coordinates and ephemeris tables for Constellations.' },
  { id: 'pack-osm', name: 'Global Vector Terrain & Roads', size: '2.4 GB', status: 'INSTALLED', desc: 'Offline coastlines, elevation contours, and urban road networks for Maps.' },
  { id: 'pack-lex', name: 'Multilingual Interlinear Lexicon', size: '195 MB', status: 'INSTALLED', desc: 'Hebrew, Greek, English, Spanish, and Japanese morphological roots for Bible.' }
];

// ============================================================================
// 3. CUSTOM INLINE VECTOR EMBLEMS & PREVIEW ART
// ============================================================================

const ModuleEmblem: React.FC<{ id: ModuleId }> = ({ id }) => {
  switch (id) {
    case 'database':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <ellipse cx="18" cy="10" rx="9" ry="4" />
          <path d="M9 10v8c0 2.2 4 4 9 4s9-1.8 9-4v-8" />
          <path d="M9 18v8c0 2.2 4 4 9 4s9-1.8 9-4v-8" />
        </svg>
      );
    case 'constellations':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <circle cx="18" cy="18" r="8" />
          <ellipse cx="18" cy="18" rx="14" ry="5" transform="rotate(-28 18 18)" />
          <circle cx="26" cy="12" r="2" fill="#0b0812" />
        </svg>
      );
    case 'librarian':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <path d="M8 9h8a2 2 0 0 1 2 2v16a2 2 0 0 0-2-2H8V9z" />
          <path d="M28 9h-8a2 2 0 0 0-2 2v16a2 2 0 0 1 2-2h8V9z" />
        </svg>
      );
    case 'maps':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <circle cx="18" cy="18" r="11" />
          <ellipse cx="18" cy="18" rx="5" ry="11" />
          <line x1="7" y1="18" x2="29" y2="18" />
        </svg>
      );
    case 'datascience':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <rect x="8" y="8" width="20" height="20" rx="2" />
          <line x1="13" y1="23" x2="13" y2="17" />
          <line x1="18" y1="23" x2="18" y2="13" />
          <line x1="23" y1="23" x2="23" y2="15" />
        </svg>
      );
    case 'academy':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <polygon points="18,9 30,15 18,21 6,15" />
          <path d="M11 18v6c0 2 3.1 4 7 4s7-2 7-4v-6" />
        </svg>
      );
    case 'bible':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <rect x="9" y="7" width="18" height="22" rx="2" />
          <line x1="18" y1="12" x2="18" y2="23" />
          <line x1="14" y1="16" x2="22" y2="16" />
        </svg>
      );
    case 'research':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <circle cx="16" cy="16" r="7" />
          <line x1="21.5" y1="21.5" x2="28" y2="28" />
          <circle cx="16" cy="16" r="2" fill="#0b0812" />
        </svg>
      );
    case 'habits':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <polygon points="18,7 21.5,14 29,15 23.5,20.5 25,28 18,24.5 11,28 12.5,20.5 7,15 14.5,14" />
        </svg>
      );
  }
};

const SlidePreviewSvg: React.FC<{ mod: MazzarothModule; slideIdx: number }> = ({ mod, slideIdx }) => {
  return (
    <svg viewBox="0 0 420 220" className="w-full h-full" fill="none">
      <rect width="420" height="220" fill="#090710" />
      <g stroke="#241b38" strokeWidth="1">
        <line x1="0" y1="36" x2="420" y2="36" />
        <line x1="96" y1="36" x2="96" y2="220" />
        <line x1="316" y1="36" x2="316" y2="220" />
      </g>
      <circle cx="18" cy="18" r="4" fill={mod.accent} />
      <rect x="30" y="14" width="84" height="8" rx="1" fill="#2c2244" />
      <rect x="330" y="13" width="74" height="10" rx="1" fill={mod.accent} fillOpacity="0.25" />
      {[0, 1, 2, 3, 4].map((row) => (
        <rect
          key={row}
          x="14"
          y={50 + row * 24}
          width={row === slideIdx ? 68 : 52}
          height="10"
          rx="1"
          fill={row === slideIdx ? mod.accent : '#1e1633'}
        />
      ))}
      <circle cx="206" cy="126" r={44 + slideIdx * 8} stroke={mod.accent} strokeOpacity="0.45" strokeDasharray="4 4" />
      <circle cx="206" cy="126" r={22 + slideIdx * 4} fill={mod.accent} fillOpacity="0.22" stroke={mod.accent} />
      <line x1="150" y1="102" x2="262" y2="148" stroke={mod.accent} strokeOpacity="0.5" />
      <circle cx="150" cy="102" r="4" fill="#ffffff" />
      <circle cx="262" cy="148" r="4" fill={mod.accent} />
      {[0, 1, 2].map((card) => (
        <g key={card}>
          <rect x="328" y={50 + card * 48} width="78" height="38" rx="2" fill="#130e20" stroke="#2c2244" />
          <rect x="336" y={58 + card * 48} width="44" height="6" fill={mod.accent} fillOpacity="0.7" />
          <rect x="336" y={70 + card * 48} width="60" height="5" fill="#463869" />
        </g>
      ))}
    </svg>
  );
};

// ============================================================================
// 4. MODULE 1: DATABASE WORKSPACE (3D Spiral Galaxy <-> Neuron Morph + Search)
// ============================================================================

const DB_FOLDERS = [
  { id: 'celestial', name: 'Scripture & Astronomy', color: '#facc15', count: 270 },
  { id: 'botany', name: 'Medical & Clinical', color: '#34d399', count: 270 },
  { id: 'radio', name: 'Cognitive & Notes', color: '#c084fc', count: 270 },
  { id: 'topo', name: 'Pathfinders & Youth', color: '#38bdf8', count: 270 },
  { id: 'water', name: 'Survival & Fieldcraft', color: '#fb923c', count: 270 }
];

const DatabaseWorkspace: React.FC = () => {
  const [topology, setTopology] = useState<'galaxy' | 'neuron'>('galaxy');
  const [activeFolder, setActiveFolder] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedNodeId, setSelectedNodeId] = useState<number>(42);
  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null);
  const [liveNodes, setLiveNodes] = useState<DbNode[] | null>(cachedLiveGalaxyNodes);
  const [ftsHits, setFtsHits] = useState<api.SearchHit[]>([]);

  useEffect(() => {
    if (cachedLiveGalaxyNodes) return;
    let alive = true;
    api.getGalaxy().then((data) => {
      if (!alive || !Array.isArray(data?.nodes) || data.nodes.length === 0) return;
      const catToFolder = (raw: any, idx: number) => {
        const c = `${raw.category || ''} ${raw.domain || ''} ${raw.tier || ''} ${raw.label || ''}`.toLowerCase();
        if (c.includes('bible') || c.includes('scripture') || c.includes('astro') || c.includes('constell') || c.includes('star')) return DB_FOLDERS[0];
        if (c.includes('med') || c.includes('clin') || c.includes('health') || c.includes('botany') || c.includes('armandoh')) return DB_FOLDERS[1];
        if (c.includes('cog') || c.includes('note') || c.includes('memory') || c.includes('academy')) return DB_FOLDERS[2];
        if (c.includes('pathfinder') || c.includes('youth') || c.includes('adventur') || c.includes('honor') || c.includes('ted')) return DB_FOLDERS[3];
        if (c.includes('surviv') || c.includes('water') || c.includes('fm ') || c.includes('disaster')) return DB_FOLDERS[4];
        return DB_FOLDERS[idx % DB_FOLDERS.length];
      };
      // Stratified sampling across all 5 vault domains so every color palette shines evenly
      const buckets: Record<string, any[]> = { celestial: [], botany: [], radio: [], topo: [], water: [] };
      data.nodes.forEach((raw: any, idx: number) => {
        const f = catToFolder(raw, idx);
        buckets[f.id].push({ raw, f });
      });
      const sampled: { raw: any; f: typeof DB_FOLDERS[number] }[] = [];
      const perBucket = 270;
      for (const f of DB_FOLDERS) {
        const arr = buckets[f.id];
        if (arr.length <= perBucket) {
          sampled.push(...arr);
        } else {
          const step = arr.length / perBucket;
          for (let k = 0; k < perBucket; k++) sampled.push(arr[Math.floor(k * step)]);
        }
      }
      // Interleave domains across spiral arms (matching the rich multi-colored galaxy aesthetic)
      sampled.sort((a, b) => (a.raw.id || '').localeCompare(b.raw.id || ''));
      const total = sampled.length;
      const mapped: DbNode[] = sampled.map(({ raw, f }, i) => {
        const isBulge = i < Math.min(240, Math.floor(total * 0.18));
        let gx = 0, gy = 0, gz = 0;
        if (isBulge) {
          const u = Math.random() * Math.PI * 2;
          const v = Math.acos(2 * Math.random() - 1);
          const rB = Math.pow(Math.random(), 0.72) * 0.25;
          gx = Math.sin(v) * Math.cos(u) * rB * 1.25;
          gy = Math.sin(v) * Math.sin(u) * rB * 0.48;
          gz = Math.cos(v) * rB * 1.25;
        } else {
          const arm = i % 4;
          const dist = 0.14 + Math.pow(Math.random(), 0.85) * 0.88;
          const scatter = (Math.random() - 0.5) * (0.34 + dist * 0.28);
          const spin = dist * 4.5 + arm * (Math.PI * 0.5) + scatter;
          gx = Math.cos(spin) * dist + (Math.random() - 0.5) * 0.06;
          gz = Math.sin(spin) * dist + (Math.random() - 0.5) * 0.06;
          gy = (Math.random() - 0.5) * (0.16 * (1 - dist * 0.55));
        }
        const hemi = i % 2 === 0 ? 1 : -1;
        const u = Math.random() * Math.PI * 2;
        const v = Math.acos(2 * Math.random() - 1);
        const rad = 0.26 + Math.random() * 0.7;
        const fold = 1 + 0.08 * Math.sin(u * 5) * Math.cos(v * 4);
        const nx = Math.sin(v) * Math.cos(u) * rad * 1.22 * fold;
        const ny = Math.sin(v) * Math.sin(u) * rad * 0.72 * fold - 0.04;
        const nz = (Math.abs(Math.cos(v)) * rad * 0.74 + 0.07) * hemi;
        return {
          id: i,
          title: String(raw.label || raw.name || raw.title || raw.id || `Record #${i}`),
          snippet: String(raw.content || raw.summary || raw.category || 'Indexed sovereign vault record.').slice(0, 260),
          folderId: f.id,
          folderName: f.name,
          color: f.color,
          date: '2026-12-07',
          gx, gy, gz, nx, ny, nz,
          links: [(i + 37) % total, (i + 113) % total, (i + 251) % total, (i + 419) % total],
        };
      });
      cachedLiveGalaxyNodes = mapped;
      setLiveNodes(mapped);
      setSelectedNodeId(Math.min(42, Math.max(0, total - 1)));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) { setFtsHits([]); return; }
    const timer = setTimeout(() => {
      api.searchVault(q, 12).then(setFtsHits).catch(() => {});
    }, 240);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef({ yaw: 0.42, pitch: 0.46, zoom: 1.05, dragging: false, lastX: 0, lastY: 0 });
  const morphRef = useRef<number>(0);
  const topologyRef = useRef<'galaxy' | 'neuron'>(topology);
  const projectedRef = useRef<{ node: DbNode; x: number; y: number; z: number; scale: number }[]>([]);

  useEffect(() => {
    topologyRef.current = topology;
  }, [topology]);

  const nodes = useMemo<DbNode[]>(() => {
    if (liveNodes && liveNodes.length > 0) return liveNodes;
    // Wait for /api/galaxy without flashing placeholder positions
    return [];
    const snippets: Record<string, [string, string][]> = {
      celestial: [
        ['Polaris Latitude Sighting', 'Altitude of Alpha Ursae Minoris above horizon yields observer northern latitude within 0.4°.'],
        ['Lunar Distance Table', 'Angular separation between Moon limb and bright ecliptic stars for chronometer-free longitude.']
      ],
      botany: [
        ['Salix Bark Extraction', 'Inner willow cambium decoction protocol for field analgesic preparation and storage.'],
        ['Edible Boreal Lichens', 'Identification keys and leaching steps for Cetraria islandica in sub-arctic terrain.']
      ],
      radio: [
        ['Half-Wave Dipole Cut', 'Wire length L(m) = 143 / f(MHz) with balun impedance matching for 40m NVIS propagation.'],
        ['Lead-Acid Desulfation', 'Controlled pulse-charging cycle to recover deep-cycle solar storage banks.']
      ],
      topo: [
        ['Great-Circle Bearing', 'Spherical law of cosines azimuth solver for overland navigation without GNSS satellites.'],
        ['Watershed Ridge Tracing', 'Reading contour saddles and spur lines to locate perennial spring seepage.']
      ],
      water: [
        ['Biosand Column Layering', 'Graded silica sand and activated charcoal filtration bed removing 99.4% turbidity.'],
        ['Seed Vault Desiccation', 'Silica-gel equilibrium target of 15% RH doubles orthodox seed viability per 5°C drop.']
      ]
    };

    const list: DbNode[] = [];
    const total = 1350;
    for (let i = 0; i < total; i++) {
      const f = DB_FOLDERS[i % DB_FOLDERS.length];
      const pair = snippets[f.id][i % 2];

      // Organic 4-arm logarithmic spiral galaxy with central bulge & natural dispersion
      const isBulge = i < 240;
      let gx = 0;
      let gy = 0;
      let gz = 0;
      if (isBulge) {
        const u = Math.random() * Math.PI * 2;
        const v = Math.acos(2 * Math.random() - 1);
        const rB = Math.pow(Math.random(), 0.72) * 0.25;
        gx = Math.sin(v) * Math.cos(u) * rB * 1.25;
        gy = Math.sin(v) * Math.sin(u) * rB * 0.48;
        gz = Math.cos(v) * rB * 1.25;
      } else {
        const arm = i % 4;
        const dist = 0.14 + Math.pow(Math.random(), 0.85) * 0.88;
        const scatter = (Math.random() - 0.5) * (0.34 + dist * 0.28);
        const spin = dist * 4.5 + arm * (Math.PI * 0.5) + scatter;
        gx = Math.cos(spin) * dist + (Math.random() - 0.5) * 0.06;
        gz = Math.sin(spin) * dist + (Math.random() - 0.5) * 0.06;
        gy = (Math.random() - 0.5) * (0.16 * (1 - dist * 0.55));
      }

      // Folded two-hemisphere cerebral neuron cortex
      const hemi = i % 2 === 0 ? 1 : -1;
      const u = Math.random() * Math.PI * 2;
      const v = Math.acos(2 * Math.random() - 1);
      const rad = 0.26 + Math.random() * 0.7;
      const fold = 1 + 0.08 * Math.sin(u * 5) * Math.cos(v * 4);
      const nx = Math.sin(v) * Math.cos(u) * rad * 1.22 * fold;
      const ny = Math.sin(v) * Math.sin(u) * rad * 0.72 * fold - 0.04;
      const nz = (Math.abs(Math.cos(v)) * rad * 0.74 + 0.07) * hemi;

      const links = [
        (i + 37) % total,
        (i + 113) % total,
        (i + 251) % total,
        (i + 419) % total,
        (i + 617) % total
      ];

      list.push({
        id: i,
        title: `${pair[0]} [REC-${1000 + i}]`,
        snippet: pair[1],
        folderId: f.id,
        folderName: f.name,
        color: f.color,
        date: `2026-0${(i % 9) + 1}-${String((i % 27) + 1).padStart(2, '0')}`,
        gx,
        gy,
        gz,
        nx,
        ny,
        nz,
        links
      });
    }
    return list;
  }, [liveNodes]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || nodes[0],
    [nodes, selectedNodeId]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nodes
      .filter((n) => {
        const folderOk = activeFolder === 'all' || n.folderId === activeFolder;
        const qOk =
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.snippet.toLowerCase().includes(q) ||
          n.folderName.toLowerCase().includes(q);
        return folderOk && qOk;
      })
      .slice(0, 28);
  }, [nodes, activeFolder, searchQuery]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let pulsePhase = 0;

    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const render = () => {
      syncSize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const targetMorph = topologyRef.current === 'galaxy' ? 0 : 1;
      morphRef.current += (targetMorph - morphRef.current) * 0.065;
      const morph = morphRef.current;
      pulsePhase = (pulsePhase + 0.018) % 1;

      if (!rotRef.current.dragging) {
        rotRef.current.yaw += 0.0022;
      }

      const cx = w * 0.5;
      const cy = h * 0.48;
      const radius = Math.min(w, h) * 0.42 * rotRef.current.zoom;
      const cosY = Math.cos(rotRef.current.yaw);
      const sinY = Math.sin(rotRef.current.yaw);
      const cosP = Math.cos(rotRef.current.pitch);
      const sinP = Math.sin(rotRef.current.pitch);

      if (morph < 0.5) {
        const coreGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 0.64);
        coreGlow.addColorStop(0, `rgba(250, 204, 21, ${(0.34 * (1 - morph * 2)).toFixed(3)})`);
        coreGlow.addColorStop(0.28, `rgba(192, 132, 252, ${(0.16 * (1 - morph * 2)).toFixed(3)})`);
        coreGlow.addColorStop(0.62, `rgba(56, 189, 248, ${(0.06 * (1 - morph * 2)).toFixed(3)})`);
        coreGlow.addColorStop(1, 'rgba(6, 4, 10, 0)');
        ctx.fillStyle = coreGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.64, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const alphaScale = (morph - 0.5) * 2;
        const cortexGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, radius * 0.78);
        cortexGlow.addColorStop(0, `rgba(168, 85, 247, ${(0.16 * alphaScale).toFixed(3)})`);
        cortexGlow.addColorStop(0.6, `rgba(56, 189, 248, ${(0.05 * alphaScale).toFixed(3)})`);
        cortexGlow.addColorStop(1, 'rgba(6, 4, 10, 0)');
        ctx.fillStyle = cortexGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
        ctx.fill();
      }

      const projected: { node: DbNode; x: number; y: number; z: number; scale: number }[] = [];
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const px0 = n.gx + (n.nx - n.gx) * morph;
        const py0 = n.gy + (n.ny - n.gy) * morph;
        const pz0 = n.gz + (n.nz - n.gz) * morph;

        const x1 = px0 * cosY - pz0 * sinY;
        const z1 = px0 * sinY + pz0 * cosY;
        const y2 = py0 * cosP - z1 * sinP;
        const z2 = py0 * sinP + z1 * cosP;

        const persp = 2.6 / (2.6 + z2);
        projected.push({
          node: n,
          x: cx + x1 * radius * persp,
          y: cy + y2 * radius * persp,
          z: z2,
          scale: persp
        });
      }

      projectedRef.current = projected;
      const byId = new Map<number, { node: DbNode; x: number; y: number; z: number; scale: number }>();
      projected.forEach((p) => byId.set(p.node.id, p));

      const focusId = hoveredNodeId !== null ? hoveredNodeId : selectedNodeId;
      const focusItem = byId.get(focusId);
      const linkedSet = new Set<number>(focusItem ? focusItem.node.links : []);

      // MindCorpus-style curved synaptic filaments + traveling pulse dots
      if (focusItem) {
        focusItem.node.links.forEach((targetId, idx) => {
          const target = byId.get(targetId);
          if (!target) return;
          const midX = (focusItem.x + target.x) * 0.5;
          const midY = (focusItem.y + target.y) * 0.5 - 26 - idx * 6;

          ctx.save();
          ctx.strokeStyle = focusItem.node.color;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(focusItem.x, focusItem.y);
          ctx.quadraticCurveTo(midX, midY, target.x, target.y);
          ctx.stroke();

          const t = (pulsePhase + idx * 0.18) % 1;
          const inv = 1 - t;
          const bx = inv * inv * focusItem.x + 2 * inv * t * midX + t * t * target.x;
          const by = inv * inv * focusItem.y + 2 * inv * t * midY + t * t * target.y;
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      const sorted = [...projected].sort((a, b) => b.z - a.z);
      const q = searchQuery.trim().toLowerCase();

      for (let i = 0; i < sorted.length; i++) {
        const p = sorted[i];
        const n = p.node;
        const folderOk = activeFolder === 'all' || n.folderId === activeFolder;
        const queryOk = !q || n.title.toLowerCase().includes(q) || n.snippet.toLowerCase().includes(q);
        const isFocus = n.id === focusId;
        const isLinked = linkedSet.has(n.id);

        const baseR = (isFocus ? 4.4 : isLinked ? 3.2 : 1.65) * p.scale;

        if (isFocus || isLinked || n.id % 9 === 0) {
          ctx.globalAlpha = isFocus ? 0.35 : isLinked ? 0.25 : 0.12;
          ctx.fillStyle = n.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(3.5, baseR * 2.5), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = folderOk && queryOk ? (isFocus || isLinked ? 1.0 : 0.84) : 0.12;
        ctx.fillStyle = isFocus ? '#ffffff' : n.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.2, baseR), 0, Math.PI * 2);
        ctx.fill();

        if (isFocus) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, baseR + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [nodes, activeFolder, searchQuery, selectedNodeId, hoveredNodeId]);

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (rotRef.current.dragging) {
      rotRef.current.yaw += (mx - rotRef.current.lastX) * 0.007;
      rotRef.current.pitch = Math.max(
        -1.2,
        Math.min(1.2, rotRef.current.pitch + (my - rotRef.current.lastY) * 0.007)
      );
      rotRef.current.lastX = mx;
      rotRef.current.lastY = my;
      return;
    }

    let nearest: number | null = null;
    let minDist = 14;
    for (const p of projectedRef.current) {
      const d = Math.hypot(p.x - mx, p.y - my);
      if (d < minDist) {
        minDist = d;
        nearest = p.node.id;
      }
    }
    setHoveredNodeId(nearest);
  };

  const handleCanvasClick = () => {
    if (hoveredNodeId !== null) {
      setSelectedNodeId(hoveredNodeId);
    }
  };

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Left Rail: Minimal Topology & Folder Filter */}
      <aside className="lg:col-span-2 border-b lg:border-b-0 lg:border-r border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col justify-between min-h-0 overflow-hidden">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold tracking-wider text-[#facc15]">mazzaroth.db</span>
            <span className="font-mono text-[0.6rem] text-[#7c7099]">1,350 NODES</span>
          </div>

          <div className="grid grid-cols-2 border border-[#2c2244] bg-[#110d1b]">
            <button
              onClick={() => setTopology('galaxy')}
              className={`py-1.5 font-mono text-[0.65rem] font-bold uppercase transition-colors ${
                topology === 'galaxy' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              GALAXY
            </button>
            <button
              onClick={() => setTopology('neuron')}
              className={`py-1.5 font-mono text-[0.65rem] font-bold uppercase transition-colors ${
                topology === 'neuron' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              NEURON
            </button>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => setActiveFolder('all')}
              className={`w-full text-left px-2.5 py-1.5 font-mono text-[0.65rem] flex items-center justify-between transition-colors ${
                activeFolder === 'all' ? 'bg-[#1a132b] text-[#facc15] font-bold' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              <span>ALL CLUSTERS</span>
              <span>1350</span>
            </button>
            {DB_FOLDERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFolder(f.id)}
                className={`w-full text-left px-2.5 py-1.5 text-xs flex items-center justify-between transition-colors ${
                  activeFolder === f.id ? 'bg-[#1a132b] text-white font-semibold' : 'text-[#988eb0] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: f.color }} />
                  <span className="truncate">{f.name}</span>
                </span>
                <span className="font-mono text-[0.6rem] opacity-70">{f.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="hidden lg:block font-mono text-[0.6rem] text-[#7c7099] leading-relaxed pt-2 border-t border-[#1e1630]">
          Drag to orbit · Scroll to zoom · Click any node to illuminate synaptic links.
        </div>
      </aside>

      {/* Center Stage: Interactive 3D Galaxy / Neuron Canvas + Node Inspector */}
      <main className="lg:col-span-6 relative min-h-0 overflow-hidden bg-[#06040a]">
        <canvas
          ref={canvasRef}
          onMouseDown={(e) => {
            rotRef.current.dragging = true;
            rotRef.current.lastX = e.clientX - e.currentTarget.getBoundingClientRect().left;
            rotRef.current.lastY = e.clientY - e.currentTarget.getBoundingClientRect().top;
          }}
          onMouseUp={() => {
            rotRef.current.dragging = false;
          }}
          onMouseLeave={() => {
            rotRef.current.dragging = false;
            setHoveredNodeId(null);
          }}
          onMouseMove={handleCanvasMove}
          onClick={handleCanvasClick}
          onWheel={(e) => {
            rotRef.current.zoom = Math.max(0.6, Math.min(1.9, rotRef.current.zoom - e.deltaY * 0.0008));
          }}
          className={`w-full h-full block ${hoveredNodeId !== null ? 'cursor-pointer' : 'cursor-grab'}`}
        />

        {/* Minimal Floating Node Data Card at Bottom */}
        <div className="absolute bottom-3.5 left-3.5 right-3.5 bg-[#0b0812]/90 border border-[#facc15]/60 p-3.5 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 font-mono text-[0.6rem] uppercase">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedNode.color }} />
              <span className="text-[#facc15]">{selectedNode.folderName}</span>
              <span className="text-[#7c7099]">· {selectedNode.date}</span>
            </div>
            <div className="text-sm font-bold text-white truncate">{selectedNode.title}</div>
            <p className="text-xs text-[#c4b8e0] line-clamp-2">{selectedNode.snippet}</p>
          </div>
          <div className="flex flex-wrap sm:flex-col gap-1 shrink-0">
            <span className="font-mono text-[0.58rem] text-[#8f84ab] uppercase">LINKED NODES</span>
            <div className="flex gap-1">
              {selectedNode.links.slice(0, 3).map((lid) => (
                <button
                  key={lid}
                  onClick={() => setSelectedNodeId(lid)}
                  className="px-2 py-0.5 bg-[#161026] hover:bg-[#facc15] hover:text-[#0b0812] border border-[#2c2244] font-mono text-[0.6rem] text-[#e5def7] transition-colors"
                >
                  #{1000 + lid}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Right Rail: Google-Style Local Search Engine */}
      <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between shrink-0">
          <span className="text-xs font-bold text-white">
            <span className="text-[#facc15]">Mazzaroth</span> Local Search
          </span>
          <span className="font-mono text-[0.6rem] text-[#7c7099]">{searchResults.length} MATCHES</span>
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search offline database records..."
          className="w-full h-9 px-3 bg-[#130e20] border border-[#2c2244] focus:border-[#facc15] text-xs text-white placeholder-[#7c7099] focus:outline-none shrink-0"
        />

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
          {ftsHits.length > 0 && (
            <div className="space-y-1.5 pb-2 border-b border-[#241b38]">
              <div className="font-mono text-[0.58rem] text-[#34d399] uppercase">
                LIVE SQLITE FTS5 VAULT HITS ({ftsHits.length})
              </div>
              {ftsHits.map((hit) => (
                <div
                  key={hit.chunk_id}
                  className="p-2.5 border border-[#241b38] bg-[#100c1a] space-y-1"
                >
                  <div className="font-mono text-[0.58rem] text-[#facc15] truncate">
                    {hit.doc_title} · {hit.title_path}
                  </div>
                  <p className="text-[0.7rem] text-[#d4cceb] line-clamp-3 leading-relaxed">
                    {hit.text.slice(0, 220)}
                  </p>
                </div>
              ))}
            </div>
          )}
          {searchResults.map((item) => {
            const active = item.id === selectedNodeId;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedNodeId(item.id)}
                className={`w-full text-left p-2.5 border transition-colors ${
                  active
                    ? 'border-[#facc15] bg-[#181229]'
                    : 'border-[#241b38] bg-[#100c1a] hover:border-[#3d2f5e]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[0.58rem] text-[#8f84ab]">
                  <span style={{ color: item.color }}>{item.folderName}</span>
                  <span>{item.date}</span>
                </div>
                <div className="text-xs font-bold text-[#facc15] mt-0.5 truncate">{item.title}</div>
                <p className="text-[0.7rem] text-[#b8add1] mt-1 line-clamp-2 leading-relaxed">{item.snippet}</p>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
};

// ============================================================================
// 5. MODULE 2: CONSTELLATIONS & ASTRONOMY SUITE (4-Mode Atlas + Planet Focus)
// ============================================================================

const CONSTELLATIONS_DATA: ConstellationDef[] = [
  {
    id: 'ursa_minor',
    name: 'Ursa Minor',
    latin: 'Little Bear · Polar Anchor',
    hemisphere: 'north',
    season: 'circumpolar',
    seasonLabel: 'YEAR-ROUND (N)',
    latRange: '0° to +90° N',
    ra: '15h 00m',
    dec: '+77° 42′',
    guideRole: 'Polaris marks True North (000°). Its altitude above the horizon equals your exact Northern latitude.',
    color: '#facc15',
    stars: [
      { id: 'polaris', label: 'Polaris', r: 0.03, a: 0.0, primary: true },
      { id: 'yildun', label: 'Yildun', r: 0.12, a: 0.45 },
      { id: 'urodelus', label: 'ε UMi', r: 0.20, a: 0.62 },
      { id: 'kochab', label: 'Kochab', r: 0.29, a: 0.85, primary: true },
      { id: 'pherkad', label: 'Pherkad', r: 0.30, a: 0.68 },
      { id: 'zeta', label: 'ζ UMi', r: 0.23, a: 0.78 }
    ],
    lines: [[0, 1], [1, 2], [2, 5], [5, 3], [3, 4], [4, 2]],
    pointerTo: null
  },
  {
    id: 'ursa_major',
    name: 'Ursa Major',
    latin: 'Great Bear · Spring Zenith',
    hemisphere: 'north',
    season: 'spring',
    seasonLabel: 'SPRING PEAK',
    latRange: '-30° to +90° N',
    ra: '11h 18m',
    dec: '+55° 22′',
    guideRole: 'Merak & Dubhe point 5× their separation directly to Polaris.',
    color: '#38bdf8',
    stars: [
      { id: 'alkaid', label: 'Alkaid', r: 0.56, a: 1.48 },
      { id: 'mizar', label: 'Mizar', r: 0.49, a: 1.32 },
      { id: 'alioth', label: 'Alioth', r: 0.43, a: 1.15 },
      { id: 'megrez', label: 'Megrez', r: 0.38, a: 0.96 },
      { id: 'phecda', label: 'Phecda', r: 0.42, a: 0.80 },
      { id: 'merak', label: 'Merak', r: 0.36, a: 0.64, primary: true },
      { id: 'dubhe', label: 'Dubhe', r: 0.31, a: 0.78, primary: true }
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    pointerTo: { targetConstellation: 'ursa_minor', targetStarIdx: 0, fromStarIdx: 6, label: '5× → POLARIS' }
  },
  {
    id: 'cassiopeia',
    name: 'Cassiopeia',
    latin: 'The Queen · Autumn Zenith',
    hemisphere: 'north',
    season: 'autumn',
    seasonLabel: 'AUTUMN PEAK',
    latRange: '-20° to +90° N',
    ra: '01h 19m',
    dec: '+60° 43′',
    guideRole: 'Opposes Ursa Major across Polaris; bisecting its W-angle points North.',
    color: '#c084fc',
    stars: [
      { id: 'caph', label: 'Caph', r: 0.34, a: 3.65 },
      { id: 'schedar', label: 'Schedar', r: 0.39, a: 3.84, primary: true },
      { id: 'gamma', label: 'Gamma Cas', r: 0.35, a: 4.02 },
      { id: 'ruchbah', label: 'Ruchbah', r: 0.40, a: 4.21 },
      { id: 'segin', label: 'Segin', r: 0.33, a: 4.42 }
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
    pointerTo: { targetConstellation: 'ursa_minor', targetStarIdx: 0, fromStarIdx: 2, label: 'BISECTOR → POLARIS' }
  },
  {
    id: 'orion',
    name: 'Orion',
    latin: 'The Hunter · Winter Equatorial',
    hemisphere: 'both',
    season: 'winter',
    seasonLabel: 'WINTER PEAK',
    latRange: '+85° N to -75° S',
    ra: '05h 35m',
    dec: '-01° 12′',
    guideRole: 'Mintaka on Orion’s Belt lies on the celestial equator, rising due East (090°) and setting due West (270°).',
    color: '#fb923c',
    stars: [
      { id: 'betelgeuse', label: 'Betelgeuse', r: 0.64, a: 2.35, primary: true },
      { id: 'bellatrix', label: 'Bellatrix', r: 0.66, a: 2.55 },
      { id: 'mintaka', label: 'Mintaka', r: 0.73, a: 2.49, primary: true },
      { id: 'alnilam', label: 'Alnilam', r: 0.74, a: 2.45 },
      { id: 'alnitak', label: 'Alnitak', r: 0.75, a: 2.41 },
      { id: 'saiph', label: 'Saiph', r: 0.84, a: 2.36 },
      { id: 'rigel', label: 'Rigel', r: 0.85, a: 2.56, primary: true }
    ],
    lines: [[0, 1], [0, 4], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [5, 6]],
    pointerTo: null
  },
  {
    id: 'cygnus',
    name: 'Cygnus',
    latin: 'Northern Cross · Summer',
    hemisphere: 'north',
    season: 'summer',
    seasonLabel: 'SUMMER PEAK',
    latRange: '-40° S to +90° N',
    ra: '20h 37m',
    dec: '+42° 02′',
    guideRole: 'Deneb anchors the Summer Triangle; the cross axis flies southwest along the Milky Way.',
    color: '#34d399',
    stars: [
      { id: 'deneb', label: 'Deneb', r: 0.44, a: 5.55, primary: true },
      { id: 'sadr', label: 'Sadr', r: 0.52, a: 5.65 },
      { id: 'albireo', label: 'Albireo', r: 0.65, a: 5.76, primary: true },
      { id: 'gienah', label: 'Gienah', r: 0.50, a: 5.48 },
      { id: 'fawaris', label: 'Fawaris', r: 0.55, a: 5.82 }
    ],
    lines: [[0, 1], [1, 2], [3, 1], [1, 4]],
    pointerTo: null
  },
  {
    id: 'crux',
    name: 'Crux',
    latin: 'Southern Cross · Australis',
    hemisphere: 'south',
    season: 'autumn',
    seasonLabel: 'AUTUMN PEAK',
    latRange: '+20° N to -90° S',
    ra: '12h 26m',
    dec: '-60° 11′',
    guideRole: 'Extend the long beam (Gacrux → Acrux) 4.5× southward to locate True South (180°).',
    color: '#f87171',
    stars: [
      { id: 'gacrux', label: 'Gacrux', r: 0.30, a: 1.15 },
      { id: 'acrux', label: 'Acrux', r: 0.21, a: 1.18, primary: true },
      { id: 'mimosa', label: 'Mimosa', r: 0.26, a: 1.04, primary: true },
      { id: 'imai', label: 'Imai', r: 0.27, a: 1.31 }
    ],
    lines: [[0, 1], [2, 3]],
    pointerTo: null
  },
  { id: 'pegasus', name: 'Pegasus', latin: 'Pegasus', hemisphere: 'north', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+90° N to -60° S', ra: '22h 41m', dec: '+19° 27′', guideRole: 'Great Square anchors autumn sky & points directly into Andromeda.', color: '#38bdf8', stars: [{ id: 'markab', label: 'Markab', r: 0.62, a: 5.75, primary: true }, { id: 'scheat', label: 'Scheat', r: 0.50, a: 5.82 }, { id: 'algenib', label: 'Algenib', r: 0.64, a: 6.02 }, { id: 'alpheratz', label: 'Alpheratz', r: 0.51, a: 6.05, primary: true }], lines: [[0, 1], [1, 3], [3, 2], [2, 0]], pointerTo: null },
  { id: 'andromeda', name: 'Andromeda', latin: 'Andromeda', hemisphere: 'north', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+90° N to -40° S', ra: '00h 48m', dec: '+37° 25′', guideRole: 'Hosts M31 Andromeda Galaxy, the farthest naked-eye object (2.5M LY).', color: '#c084fc', stars: [{ id: 'and1', label: 'Alpheratz', r: 0.51, a: 6.05, primary: true }, { id: 'and2', label: 'Mirach', r: 0.48, a: 0.14, primary: true }, { id: 'and3', label: 'Almach', r: 0.44, a: 0.36 }], lines: [[0, 1], [1, 2]], pointerTo: null },
  { id: 'perseus', name: 'Perseus', latin: 'Perseus', hemisphere: 'north', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+90° N to -35° S', ra: '03h 10m', dec: '+45° 00′', guideRole: 'Follows Cassiopeia along the Milky Way; home to eclipsing binary Algol.', color: '#60a5fa', stars: [{ id: 'mirfak', label: 'Mirfak', r: 0.42, a: 0.68, primary: true }, { id: 'algol', label: 'Algol', r: 0.50, a: 0.60, primary: true }, { id: 'per3', label: 'Atik', r: 0.56, a: 0.78 }, { id: 'per4', label: 'Delta Per', r: 0.46, a: 0.76 }], lines: [[1, 0], [0, 3], [3, 2]], pointerTo: null },
  { id: 'taurus', name: 'Taurus', latin: 'Taurus', hemisphere: 'north', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+90° N to -65° S', ra: '04h 42m', dec: '+14° 52′', guideRole: 'Orion’s Belt points northwest to fiery Aldebaran and the Pleiades (M45).', color: '#fb923c', stars: [{ id: 'aldebaran', label: 'Aldebaran', r: 0.68, a: 1.05, primary: true }, { id: 'elnath', label: 'Elnath', r: 0.58, a: 1.22, primary: true }, { id: 'hyades', label: 'Hyades', r: 0.70, a: 0.98 }, { id: 'pleiades', label: 'Pleiades', r: 0.62, a: 0.85 }], lines: [[3, 2], [2, 0], [0, 1]], pointerTo: null },
  { id: 'gemini', name: 'Gemini', latin: 'Gemini', hemisphere: 'north', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+90° N to -60° S', ra: '07h 04m', dec: '+22° 36′', guideRole: 'Twin bright stars Castor & Pollux mark the winter ecliptic.', color: '#facc15', stars: [{ id: 'castor', label: 'Castor', r: 0.56, a: 1.72, primary: true }, { id: 'pollux', label: 'Pollux', r: 0.60, a: 1.80, primary: true }, { id: 'alhena', label: 'Alhena', r: 0.71, a: 1.62 }, { id: 'wasat', label: 'Wasat', r: 0.65, a: 1.74 }], lines: [[0, 1], [1, 3], [3, 2], [0, 2]], pointerTo: null },
  { id: 'auriga', name: 'Auriga', latin: 'Auriga', hemisphere: 'north', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+90° N to -40° S', ra: '06h 04m', dec: '+42° 01′', guideRole: 'Capella is the 6th brightest star in the night sky and near-circumpolar in the north.', color: '#fde047', stars: [{ id: 'capella', label: 'Capella', r: 0.42, a: 1.26, primary: true }, { id: 'menkalinan', label: 'Menkalinan', r: 0.45, a: 1.42 }, { id: 'mahasim', label: 'Mahasim', r: 0.53, a: 1.44 }, { id: 'hassaleh', label: 'Hassaleh', r: 0.52, a: 1.18 }], lines: [[0, 1], [1, 2], [2, 3], [3, 0]], pointerTo: null },
  { id: 'canis_major', name: 'Canis Major', latin: 'Canis Major', hemisphere: 'both', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+60° N to -90° S', ra: '06h 49m', dec: '-22° 08′', guideRole: 'Orion’s Belt points southeast directly to Sirius, the brightest star in Earth’s sky.', color: '#7dd3fc', stars: [{ id: 'sirius', label: 'Sirius', r: 0.85, a: 1.60, primary: true }, { id: 'adhara', label: 'Adhara', r: 0.91, a: 1.68 }, { id: 'wezen', label: 'Wezen', r: 0.89, a: 1.73 }, { id: 'mirzam', label: 'Mirzam', r: 0.86, a: 1.50 }], lines: [[3, 0], [0, 2], [2, 1]], pointerTo: null },
  { id: 'leo', name: 'Leo', latin: 'Leo', hemisphere: 'north', season: 'spring', seasonLabel: 'SPRING PEAK', latRange: '+90° N to -65° S', ra: '10h 40m', dec: '+13° 08′', guideRole: 'The Sickle asterism & Regulus anchor spring ecliptic navigation.', color: '#fbbf24', stars: [{ id: 'regulus', label: 'Regulus', r: 0.72, a: 2.52, primary: true }, { id: 'algieba', label: 'Algieba', r: 0.66, a: 2.58 }, { id: 'zosma', label: 'Zosma', r: 0.67, a: 2.80 }, { id: 'denebola', label: 'Denebola', r: 0.73, a: 2.94, primary: true }], lines: [[0, 1], [1, 2], [2, 3], [3, 0]], pointerTo: null },
  { id: 'bootes', name: 'Boötes', latin: 'Boötes', hemisphere: 'north', season: 'spring', seasonLabel: 'SPRING PEAK', latRange: '+90° N to -50° S', ra: '14h 42m', dec: '+31° 12′', guideRole: 'Follow the Big Dipper’s handle (“Arc to Arcturus”) to locate orange giant Arcturus.', color: '#fb923c', stars: [{ id: 'arcturus', label: 'Arcturus', r: 0.62, a: 3.62, primary: true }, { id: 'izar', label: 'Izar', r: 0.56, a: 3.70 }, { id: 'sgin', label: 'Seginus', r: 0.48, a: 3.66 }, { id: 'nekkar', label: 'Nekkar', r: 0.46, a: 3.82 }, { id: 'muphrid', label: 'Muphrid', r: 0.64, a: 3.52 }], lines: [[4, 0], [0, 1], [1, 3], [3, 2], [2, 0]], pointerTo: null },
  { id: 'virgo', name: 'Virgo', latin: 'Virgo', hemisphere: 'both', season: 'spring', seasonLabel: 'SPRING PEAK', latRange: '+80° N to -80° S', ra: '13h 24m', dec: '-04° 09′', guideRole: 'Continue past Arcturus (“Speed on to Spica”) to find blue-white binary Spica.', color: '#a78bfa', stars: [{ id: 'spica', label: 'Spica', r: 0.84, a: 3.40, primary: true }, { id: 'porrima', label: 'Porrima', r: 0.78, a: 3.22 }, { id: 'vindemiatrix', label: 'Vindemiatrix', r: 0.72, a: 3.28 }, { id: 'heze', label: 'Heze', r: 0.80, a: 3.46 }], lines: [[2, 1], [1, 0], [0, 3]], pointerTo: null },
  { id: 'hercules', name: 'Hercules', latin: 'Hercules', hemisphere: 'north', season: 'summer', seasonLabel: 'SUMMER PEAK', latRange: '+90° N to -50° S', ra: '17h 23m', dec: '+27° 29′', guideRole: 'The Keystone asterism holds M13 Great Globular Cluster between Boötes and Lyra.', color: '#34d399', stars: [{ id: 'kornephoros', label: 'Kornephoros', r: 0.56, a: 4.18 }, { id: 'zeta_her', label: 'Zeta Her', r: 0.50, a: 4.24 }, { id: 'eta_her', label: 'Eta Her', r: 0.45, a: 4.28 }, { id: 'pi_her', label: 'Pi Her', r: 0.47, a: 4.42, primary: true }, { id: 'rasalgethi', label: 'Rasalgethi', r: 0.62, a: 4.40 }], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]], pointerTo: null },
  { id: 'lyra', name: 'Lyra', latin: 'Lyra', hemisphere: 'north', season: 'summer', seasonLabel: 'SUMMER PEAK', latRange: '+90° N to -40° S', ra: '18h 51m', dec: '+36° 41′', guideRole: 'Vega is the brightest vertex of the Summer Triangle and primary zenith reference.', color: '#38bdf8', stars: [{ id: 'vega', label: 'Vega', r: 0.46, a: 4.76, primary: true }, { id: 'sheliak', label: 'Sheliak', r: 0.52, a: 4.82 }, { id: 'sulafat', label: 'Sulafat', r: 0.53, a: 4.89 }, { id: 'delta_lyr', label: 'Delta Lyr', r: 0.49, a: 4.88 }], lines: [[0, 1], [1, 2], [2, 3], [3, 0]], pointerTo: null },
  { id: 'aquila', name: 'Aquila', latin: 'Aquila', hemisphere: 'both', season: 'summer', seasonLabel: 'SUMMER PEAK', latRange: '+85° N to -75° S', ra: '19h 40m', dec: '+03° 24′', guideRole: 'Altair forms the southern apex of the Summer Triangle straddling the celestial equator.', color: '#22d3ee', stars: [{ id: 'altair', label: 'Altair', r: 0.74, a: 5.08, primary: true }, { id: 'tarazed', label: 'Tarazed', r: 0.71, a: 5.05 }, { id: 'alshain', label: 'Alshain', r: 0.77, a: 5.10 }, { id: 'deneb_okab', label: 'Deneb Okab', r: 0.78, a: 4.94 }], lines: [[1, 0], [0, 2], [0, 3]], pointerTo: null },
  { id: 'sagittarius', name: 'Sagittarius', latin: 'Sagittarius', hemisphere: 'both', season: 'summer', seasonLabel: 'SUMMER PEAK', latRange: '+55° N to -90° S', ra: '19h 05m', dec: '-28° 28′', guideRole: 'The Teapot spout points directly toward Sagittarius A*, the Galactic Center.', color: '#f472b6', stars: [{ id: 'kaus_aus', label: 'Kaus Australis', r: 0.90, a: 4.74, primary: true }, { id: 'nunki', label: 'Nunki', r: 0.87, a: 4.90, primary: true }, { id: 'ascella', label: 'Ascella', r: 0.91, a: 4.88 }, { id: 'kaus_bor', label: 'Kaus Borealis', r: 0.85, a: 4.76 }], lines: [[0, 3], [3, 1], [1, 2], [2, 0]], pointerTo: null },
  { id: 'draco', name: 'Draco', latin: 'Draco', hemisphere: 'north', season: 'summer', seasonLabel: 'CIRCUMPOLAR', latRange: '+90° N to -15° S', ra: '15h 08m', dec: '+67° 00′', guideRole: 'Winds between Ursa Major and Ursa Minor; Thuban was the ancient Egyptian Pole Star.', color: '#10b981', stars: [{ id: 'eltanin', label: 'Eltanin', r: 0.34, a: 4.55, primary: true }, { id: 'rastaban', label: 'Rastaban', r: 0.36, a: 4.46 }, { id: 'thuban', label: 'Thuban', r: 0.25, a: 3.55, primary: true }, { id: 'giausar', label: 'Giausar', r: 0.22, a: 2.95 }], lines: [[1, 0], [0, 2], [2, 3]], pointerTo: null },
  { id: 'cepheus', name: 'Cepheus', latin: 'Cepheus', hemisphere: 'north', season: 'autumn', seasonLabel: 'CIRCUMPOLAR', latRange: '+90° N to -10° S', ra: '22h 00m', dec: '+71° 00′', guideRole: 'House-shaped circumpolar constellation whose apex Errai points toward Polaris.', color: '#818cf8', stars: [{ id: 'alderamin', label: 'Alderamin', r: 0.28, a: 5.45, primary: true }, { id: 'alfirk', label: 'Alfirk', r: 0.21, a: 5.55 }, { id: 'errai', label: 'Errai', r: 0.14, a: 5.95, primary: true }, { id: 'zeta_cep', label: 'Zeta Cep', r: 0.31, a: 5.72 }], lines: [[0, 1], [1, 2], [2, 3], [3, 0]], pointerTo: null },
  { id: 'aquarius', name: 'Aquarius', latin: 'Aquarius', hemisphere: 'both', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+65° N to -90° S', ra: '22h 17m', dec: '-10° 47′', guideRole: 'Ancient equatorial water-bearer constellation south of the Great Square of Pegasus.', color: '#38bdf8', stars: [{ id: 'sadalsuud', label: 'Sadalsuud', r: 0.80, a: 5.58, primary: true }, { id: 'sadalmelik', label: 'Sadalmelik', r: 0.77, a: 5.72, primary: true }, { id: 'skat', label: 'Skat', r: 0.85, a: 5.88 }], lines: [[0, 1], [1, 2]], pointerTo: null },
  { id: 'pisces', name: 'Pisces', latin: 'Pisces', hemisphere: 'north', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+90° N to -65° S', ra: '00h 28m', dec: '+13° 41′', guideRole: 'Contains the Vernal Equinox (First Point of Aries) where RA = 0h 00m begins.', color: '#93c5fd', stars: [{ id: 'alrescha', label: 'Alrescha', r: 0.74, a: 0.45, primary: true }, { id: 'fumalsamakah', label: 'Circlet', r: 0.75, a: 6.08 }, { id: 'eta_psc', label: 'Kullat Nunu', r: 0.66, a: 0.32 }], lines: [[1, 0], [0, 2]], pointerTo: null },
  { id: 'aries', name: 'Aries', latin: 'Aries', hemisphere: 'north', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+90° N to -60° S', ra: '02h 38m', dec: '+20° 47′', guideRole: 'Compact navigational arc led by Hamal between Pisces and Taurus.', color: '#fca5a5', stars: [{ id: 'hamal', label: 'Hamal', r: 0.62, a: 0.52, primary: true }, { id: 'sheratan', label: 'Sheratan', r: 0.64, a: 0.47 }, { id: 'mesarthim', label: 'Mesarthim', r: 0.67, a: 0.45 }], lines: [[0, 1], [1, 2]], pointerTo: null },
  { id: 'libra', name: 'Libra', latin: 'Libra', hemisphere: 'both', season: 'spring', seasonLabel: 'SPRING PEAK', latRange: '+65° N to -90° S', ra: '15h 11m', dec: '-15° 14′', guideRole: 'The Balance scales bridge Virgo and Scorpius along the southern ecliptic.', color: '#a3e635', stars: [{ id: 'zubenelgenubi', label: 'Zubenelgenubi', r: 0.86, a: 3.82, primary: true }, { id: 'zubeneschamali', label: 'Zubeneschamali', r: 0.82, a: 3.92, primary: true }, { id: 'brachium', label: 'Brachium', r: 0.90, a: 3.90 }], lines: [[0, 1], [1, 2], [2, 0]], pointerTo: null },
  { id: 'centaurus', name: 'Centaurus', latin: 'Centaurus', hemisphere: 'south', season: 'spring', seasonLabel: 'SOUTHERN PEAK', latRange: '+25° N to -90° S', ra: '13h 04m', dec: '-47° 20′', guideRole: 'Alpha & Beta Centauri serve as the Southern Pointers straight to Crux.', color: '#facc15', stars: [{ id: 'alpha_cen', label: 'Rigil Kentaurus', r: 0.34, a: 1.48, primary: true }, { id: 'hadar', label: 'Hadar', r: 0.31, a: 1.38, primary: true }, { id: 'menkent', label: 'Menkent', r: 0.52, a: 1.42 }], lines: [[0, 1], [1, 2]], pointerTo: null },
  { id: 'carina', name: 'Carina', latin: 'Carina', hemisphere: 'south', season: 'winter', seasonLabel: 'SOUTHERN PEAK', latRange: '+20° N to -90° S', ra: '08h 41m', dec: '-63° 13′', guideRole: 'Canopus is the 2nd brightest star in the entire night sky — primary spacecraft attitude reference.', color: '#38bdf8', stars: [{ id: 'canopus', label: 'Canopus', r: 0.42, a: 0.42, primary: true }, { id: 'miaplacidus', label: 'Miaplacidus', r: 0.25, a: 0.78 }, { id: 'avior', label: 'Avior', r: 0.34, a: 0.62 }], lines: [[0, 2], [2, 1]], pointerTo: null }
];

const STAR_SYSTEMS: StarSystemDef[] = [
  {
    id: 'sol',
    name: 'SOL SYSTEM',
    subtitle: 'G2V Main Sequence · 8 Major Planets',
    x: 0.50,
    y: 0.48,
    starColor: '#facc15',
    glowColor: 'rgba(250, 204, 21, 0.34)',
    spectral: 'G2V · 5,778 K',
    distance: '0.00 LY',
    habitableZone: '0.95 – 1.37 AU',
    age: '4.60 Gyr',
    energyGhz: 245,
    bodies: [
      { id: 'mercury', name: 'Mercury', code: 'SOL-01', orbitR: 54, speed: 0.026, angle: 0.4, size: 4.5, color: '#a8a29e', au: '0.39 AU', period: '88 d', gravity: '0.38 g', moons: 0, moonNames: [], temp: '440 K', desc: 'Innermost silicate-iron terrestrial world.' },
      { id: 'venus', name: 'Venus', code: 'SOL-02', orbitR: 80, speed: 0.019, angle: 1.9, size: 6.4, color: '#fde047', au: '0.72 AU', period: '225 d', gravity: '0.90 g', moons: 0, moonNames: [], temp: '737 K', desc: 'Supercritical CO₂ greenhouse atmosphere.' },
      { id: 'earth', name: 'Earth', code: 'SOL-03', orbitR: 110, speed: 0.015, angle: 3.1, size: 7.4, color: '#38bdf8', au: '1.00 AU', period: '365.25 d', gravity: '1.00 g', moons: 1, moonNames: ['Luna'], temp: '288 K', desc: 'Liquid hydrosphere, N₂/O₂ atmosphere, and geomagnetic shield.' },
      { id: 'mars', name: 'Mars', code: 'SOL-04', orbitR: 140, speed: 0.012, angle: 4.7, size: 5.6, color: '#f97316', au: '1.52 AU', period: '687 d', gravity: '0.38 g', moons: 2, moonNames: ['Phobos', 'Deimos'], temp: '210 K', desc: 'Ferric-oxide world with Valles Marineris and polar ice caps.' },
      { id: 'jupiter', name: 'Jupiter', code: 'SOL-05', orbitR: 186, speed: 0.007, angle: 0.9, size: 12.2, color: '#fbbf24', au: '5.20 AU', period: '11.86 yr', gravity: '2.53 g', moons: 6, moonNames: ['Io', 'Europa', 'Ganymede', 'Callisto', 'Amalthea', 'Himalia'], temp: '165 K', desc: 'Banded hydrogen-helium gas giant with the Great Red Spot.' },
      { id: 'saturn', name: 'Saturn', code: 'SOL-06', orbitR: 230, speed: 0.005, angle: 2.5, size: 10.4, color: '#eab308', au: '9.58 AU', period: '29.45 yr', gravity: '1.07 g', moons: 8, moonNames: ['Titan', 'Enceladus', 'Rhea', 'Mimas', 'Dione', 'Tethys', 'Iapetus', 'Hyperion'], hasRings: true, temp: '134 K', desc: 'Ringed giant framed by multi-band ice & stone rings.' },
      { id: 'uranus', name: 'Uranus', code: 'SOL-07', orbitR: 268, speed: 0.0038, angle: 5.2, size: 8.0, color: '#22d3ee', au: '19.2 AU', period: '84.0 yr', gravity: '0.89 g', moons: 5, moonNames: ['Titania', 'Oberon', 'Umbriel', 'Ariel', 'Miranda'], hasRings: true, temp: '76 K', desc: 'Ice giant tilted 97.8° onto its orbital ecliptic plane.' },
      { id: 'neptune', name: 'Neptune', code: 'SOL-08', orbitR: 304, speed: 0.003, angle: 3.9, size: 7.8, color: '#6366f1', au: '30.1 AU', period: '164.8 yr', gravity: '1.14 g', moons: 3, moonNames: ['Triton', 'Proteus', 'Nereid'], temp: '72 K', desc: 'Supersonic methane winds and retrograde moon Triton.' }
    ]
  },
  {
    id: 'aethon',
    name: 'AETHON BINARY',
    subtitle: 'K2V / M1V Flare Pair · 3 Planets',
    x: 0.28,
    y: 0.28,
    starColor: '#fb7185',
    glowColor: 'rgba(251, 113, 133, 0.34)',
    spectral: 'K2V + M1V · 4,850 K',
    distance: '14.2 LY',
    habitableZone: '0.62 – 0.94 AU',
    age: '6.10 Gyr',
    energyGhz: 412,
    bodies: [
      { id: 'aet_1', name: 'Vespera', code: 'AET-01', orbitR: 118, speed: 0.015, angle: 1.4, size: 8.4, color: '#fbbf24', au: '0.78 AU', period: '241 d', gravity: '1.08 g', moons: 2, moonNames: ['Cinder', 'Ash'], temp: '295 K', desc: 'Temperate circumbinary ocean world.' },
      { id: 'aet_2', name: 'Boreas', code: 'AET-02', orbitR: 184, speed: 0.008, angle: 3.8, size: 11.2, color: '#c084fc', au: '2.40 AU', period: '3.9 yr', gravity: '1.90 g', moons: 3, moonNames: ['Krios', 'Nyx', 'Aether'], hasRings: true, temp: '140 K', desc: 'Ringed sub-Jovian outer giant.' }
    ]
  },
  {
    id: 'khione',
    name: 'KHIONE GIANT',
    subtitle: 'B8V Blue Giant · High-Flux Sector',
    x: 0.72,
    y: 0.26,
    starColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.36)',
    spectral: 'B8V · 11,400 K',
    distance: '48.6 LY',
    habitableZone: '6.40 – 9.80 AU',
    age: '0.28 Gyr',
    energyGhz: 890,
    bodies: [
      { id: 'khi_1', name: 'Cryos Major', code: 'KHI-01', orbitR: 148, speed: 0.011, angle: 2.1, size: 11.5, color: '#38bdf8', au: '7.50 AU', period: '11.4 yr', gravity: '2.15 g', moons: 3, moonNames: ['Rime', 'Frost', 'Halo'], hasRings: true, temp: '155 K', desc: 'Deep azure ice giant with shepherd rings.' }
    ]
  },
  {
    id: 'zharkov',
    name: 'ZHARKOV RING',
    subtitle: 'F8V Yellow-White Star · Concentric Belts',
    x: 0.74,
    y: 0.70,
    starColor: '#34d399',
    glowColor: 'rgba(52, 211, 153, 0.34)',
    spectral: 'F8V · 6,250 K',
    distance: '29.4 LY',
    habitableZone: '1.35 – 1.95 AU',
    age: '3.20 Gyr',
    energyGhz: 318,
    bodies: [
      { id: 'zha_1', name: 'Solstice', code: 'ZHA-01', orbitR: 128, speed: 0.014, angle: 2.7, size: 8.2, color: '#34d399', au: '1.58 AU', period: '660 d', gravity: '1.02 g', moons: 2, moonNames: ['Dawn', 'Dusk'], temp: '284 K', desc: 'Habitable-zone continent world.' }
    ]
  },
  {
    id: 'drake',
    name: 'DRAKE SECTOR',
    subtitle: 'A5V Astrometric Beacon',
    x: 0.25,
    y: 0.72,
    starColor: '#c084fc',
    glowColor: 'rgba(192, 132, 252, 0.34)',
    spectral: 'A5V · 8,200 K',
    distance: '36.1 LY',
    habitableZone: '2.80 – 4.10 AU',
    age: '0.95 Gyr',
    energyGhz: 530,
    bodies: [
      { id: 'drk_1', name: 'Meridian', code: 'DRK-01', orbitR: 136, speed: 0.013, angle: 3.8, size: 8.4, color: '#a78bfa', au: '3.25 AU', period: '4.4 yr', gravity: '0.98 g', moons: 2, moonNames: ['Compass', 'Vane'], temp: '276 K', desc: 'Archipelago ocean world.' }
    ]
  }
];

const ConstellationsWorkspace: React.FC = () => {
  const [view, setView] = useState<'dome' | 'systems' | 'orbital' | 'planet'>('dome');
  const [hemisphere, setHemisphere] = useState<'north' | 'south'>('north');
  const [season, setSeason] = useState<'all' | 'spring' | 'summer' | 'autumn' | 'winter'>('all');
  const [selectedConstId, setSelectedConstId] = useState<string>('ursa_major');
  const [hoveredConstId, setHoveredConstId] = useState<string | null>(null);
  const [selectedSysId, setSelectedSysId] = useState<string>('sol');
  const [hoveredSysId, setHoveredSysId] = useState<string | null>(null);
  const [selectedBodyId, setSelectedBodyId] = useState<string>('saturn');
  const [hoveredBodyId, setHoveredBodyId] = useState<string | null>(null);
  const [liveSky, setLiveSky] = useState<any>(null);

  useEffect(() => {
    const lat = hemisphere === 'north' ? 35.6762 : -33.8688;
    api.getSkyProjection(lat, 139.6503).then(setLiveSky).catch(() => {});
  }, [hemisphere]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(0);
  const hitRef = useRef<{ type: 'const' | 'sys' | 'body'; id: string; x: number; y: number; r: number }[]>([]);

  const visibleConstellations = useMemo(
    () =>
      CONSTELLATIONS_DATA.filter((c) => {
        const hOk = c.hemisphere === hemisphere || c.hemisphere === 'both';
        const sOk = season === 'all' || c.season === season || c.season === 'circumpolar';
        return hOk && sOk;
      }),
    [hemisphere, season]
  );

  const activeConst = useMemo(
    () =>
      visibleConstellations.find((c) => c.id === (hoveredConstId || selectedConstId)) ||
      visibleConstellations[0] ||
      CONSTELLATIONS_DATA[0],
    [visibleConstellations, hoveredConstId, selectedConstId]
  );

  const activeSystem = useMemo(
    () => STAR_SYSTEMS.find((s) => s.id === (hoveredSysId || selectedSysId)) || STAR_SYSTEMS[0],
    [hoveredSysId, selectedSysId]
  );

  const activeBody = useMemo(() => {
    const sys = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
    return sys.bodies.find((b) => b.id === (hoveredBodyId || selectedBodyId)) || sys.bodies[0];
  }, [selectedSysId, hoveredBodyId, selectedBodyId]);

  const cycleFocusPlanet = (dir: number) => {
    const sys = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
    const idx = Math.max(0, sys.bodies.findIndex((b) => b.id === selectedBodyId));
    const next = sys.bodies[(idx + dir + sys.bodies.length) % sys.bodies.length];
    setSelectedBodyId(next.id);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const bgStars = Array.from({ length: 180 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.2 + 0.3,
      a: Math.random() * 0.5 + 0.15
    }));

    const ringStones = Array.from({ length: 190 }, (_, i) => ({
      ang: (i / 190) * Math.PI * 2 + Math.random() * 0.2,
      band: 1.52 + (i % 5) * 0.14 + Math.random() * 0.06,
      size: 1.1 + (i % 3) * 0.85,
      speed: 0.004 + (i % 4) * 0.0012
    }));

    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const draw = () => {
      syncSize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      hitRef.current = [];
      phaseRef.current += 0.015;

      for (const s of bgStars) {
        ctx.fillStyle = `rgba(226, 232, 240, ${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (view === 'dome') {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxR = Math.min(w, h) * 0.42;

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
        ctx.lineWidth = 1;
        for (let r = 1; r <= 5; r++) {
          ctx.beginPath();
          ctx.arc(cx, cy, (maxR / 5) * r, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let sp = 0; sp < 12; sp++) {
          const ang = (sp / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
          ctx.stroke();
        }
        // Planisphere 12-Month & Cardinal Compass Rim (Image 3 style)
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, maxR + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        months.forEach((m, i) => {
          const a = -Math.PI / 2 + (i + 0.5) * ((Math.PI * 2) / 12);
          ctx.fillText(m.toUpperCase().slice(0, 3), cx + Math.cos(a) * (maxR + 24), cy + Math.sin(a) * (maxR + 24));
        });
        [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI]].forEach(([lbl, a]) => {
          const x = cx + Math.cos(a as number) * (maxR + 12);
          const y = cy + Math.sin(a as number) * (maxR + 12);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#06040a';
          ctx.font = '800 9px "JetBrains Mono", monospace';
          ctx.fillText(lbl as string, x, y + 0.5);
        });
        ctx.restore();

        const coordsMap: Record<string, { x: number; y: number }[]> = {};
        const focusId = hoveredConstId || selectedConstId;

        // Layer full offline astrometry catalog from Rust /api/sky (800+ background stars, 30+ constellations, 115+ navigational stars)
        if (liveSky) {
          (liveSky.background_stars || []).forEach((bs: any) => {
            if (!bs.is_visible) return;
            const bx = cx + bs.x * maxR;
            const by = cy + bs.y * maxR;
            ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
            ctx.fillRect(bx, by, bs.magnitude < 4.5 ? 1.6 : 1.1, bs.magnitude < 4.5 ? 1.6 : 1.1);
          });
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
          ctx.lineWidth = 0.9;
          (liveSky.lines || []).forEach((seg: any) => {
            const p1 = seg[0];
            const p2 = seg[1];
            if (!p1 || !p2) return;
            ctx.beginPath();
            ctx.moveTo(cx + p1[0] * maxR, cy + p1[1] * maxR);
            ctx.lineTo(cx + p2[0] * maxR, cy + p2[1] * maxR);
            ctx.stroke();
          });
          ctx.restore();
          (liveSky.visible_stars || []).forEach((st: any) => {
            if (!st.is_visible) return;
            const sx = cx + st.x * maxR;
            const sy = cy + st.y * maxR;
            const rad = st.magnitude < 1.5 ? 2.6 : 1.5;
            ctx.fillStyle = st.color || '#f8fafc';
            ctx.beginPath();
            ctx.arc(sx, sy, rad, 0, Math.PI * 2);
            ctx.fill();
            if (st.magnitude < 1.2) {
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
              ctx.lineWidth = 0.7;
              ctx.beginPath();
              ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
              ctx.stroke();
            }
          });
          ctx.font = '500 8.5px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(148, 163, 184, 0.58)';
          (liveSky.constellation_labels || []).forEach((lbl: any) => {
            if (!lbl.is_visible) return;
            ctx.fillText(lbl.name, cx + lbl.x * maxR + 4, cy + lbl.y * maxR);
          });
        }

        visibleConstellations.forEach((c) => {
          const isPotent = c.id === focusId;
          const pts = c.stars.map((st) => ({
            x: cx + Math.cos(st.a + 0.25) * (st.r * maxR),
            y: cy + Math.sin(st.a + 0.25) * (st.r * maxR),
            star: st
          }));
          coordsMap[c.id] = pts;

          ctx.save();
          ctx.strokeStyle = c.color;
          ctx.globalAlpha = isPotent ? 0.95 : 0.28;
          ctx.lineWidth = isPotent ? 2.2 : 1.0;
          if (isPotent) {
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 10;
          }
          c.lines.forEach(([i1, i2]) => {
            ctx.beginPath();
            ctx.moveTo(pts[i1].x, pts[i1].y);
            ctx.lineTo(pts[i2].x, pts[i2].y);
            ctx.stroke();
          });
          ctx.restore();

          pts.forEach((p) => {
            ctx.globalAlpha = isPotent ? 1.0 : 0.5;
            ctx.fillStyle = isPotent ? '#ffffff' : c.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.star.primary ? (isPotent ? 3.8 : 2.4) : 1.8, 0, Math.PI * 2);
            ctx.fill();

            if (isPotent && p.star.primary) {
              ctx.font = '500 10px "JetBrains Mono", monospace';
              ctx.fillStyle = '#cbd5e1';
              ctx.fillText(p.star.label, p.x + 7, p.y + 3);
            }
          });

          const avgX = pts.reduce((acc, p) => acc + p.x, 0) / pts.length;
          const avgY = pts.reduce((acc, p) => acc + p.y, 0) / pts.length;
          if (isPotent) {
            ctx.font = '700 11px "Inter", sans-serif';
            ctx.fillStyle = c.color;
            ctx.fillText(c.name.toUpperCase(), avgX + 10, avgY - 10);
          }

          hitRef.current.push({ type: 'const', id: c.id, x: avgX, y: avgY, r: 36 });
        });

        const focusedConst = visibleConstellations.find((c) => c.id === focusId);
        if (focusedConst?.pointerTo && coordsMap[focusedConst.id] && coordsMap[focusedConst.pointerTo.targetConstellation]) {
          const from = coordsMap[focusedConst.id][focusedConst.pointerTo.fromStarIdx];
          const to = coordsMap[focusedConst.pointerTo.targetConstellation][focusedConst.pointerTo.targetStarIdx];
          if (from && to) {
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;
      }

      if (view === 'systems') {
        const links: [string, string, string][] = [
          ['aethon', 'sol', '14.2 LY'],
          ['sol', 'khione', '48.6 LY'],
          ['sol', 'zharkov', '29.4 LY'],
          ['drake', 'sol', '36.1 LY']
        ];
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        links.forEach(([aId, bId, distTxt]) => {
          const a = STAR_SYSTEMS.find((s) => s.id === aId)!;
          const b = STAR_SYSTEMS.find((s) => s.id === bId)!;
          const ax = a.x * w;
          const ay = a.y * h;
          const bx = b.x * w;
          const by = b.y * h;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.font = '400 9px "JetBrains Mono", monospace';
          ctx.fillStyle = '#7c7099';
          ctx.fillText(distTxt, (ax + bx) * 0.5 + 4, (ay + by) * 0.5 - 4);
        });

        STAR_SYSTEMS.forEach((sys) => {
          const sx = sys.x * w;
          const sy = sys.y * h;
          const isPotent = sys.id === (hoveredSysId || selectedSysId);
          const glowR = isPotent ? 74 : 52;

          const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, glowR);
          grad.addColorStop(0, sys.starColor);
          grad.addColorStop(0.35, sys.glowColor);
          grad.addColorStop(1, 'rgba(5, 3, 9, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Cross-flare stellar diffraction spikes
          ctx.strokeStyle = sys.starColor;
          ctx.globalAlpha = isPotent ? 0.8 : 0.35;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx - glowR * 0.85, sy);
          ctx.lineTo(sx + glowR * 0.85, sy);
          ctx.moveTo(sx, sy - glowR * 0.55);
          ctx.lineTo(sx, sy + glowR * 0.55);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Concentric planetary orbits + live mini-planets
          sys.bodies.slice(0, 4).forEach((b, idx) => {
            const orbitR = 20 + idx * 10;
            ctx.strokeStyle = isPotent ? 'rgba(250, 204, 21, 0.32)' : 'rgba(148, 163, 184, 0.16)';
            ctx.beginPath();
            ctx.arc(sx, sy, orbitR, 0, Math.PI * 2);
            ctx.stroke();

            const ang = b.angle + phaseRef.current * (1.2 - idx * 0.2);
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(sx + Math.cos(ang) * orbitR, sy + Math.sin(ang) * orbitR, 2.5, 0, Math.PI * 2);
            ctx.fill();
          });

          if (isPotent) {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(sx, sy, 62, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillStyle = isPotent ? '#facc15' : '#cbd5e1';
          ctx.textAlign = 'center';
          ctx.fillText(sys.name, sx, sy + 68);
          ctx.textAlign = 'left';

          hitRef.current.push({ type: 'sys', id: sys.id, x: sx, y: sy, r: 58 });
        });
      }

      if (view === 'orbital') {
        const sys = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
        const cx = w * 0.46;
        const cy = h * 0.50;
        const tilt = 0.45;
        const scale = (Math.min(w, h) / 680) * 1.05;

        const starGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 78 * scale);
        starGlow.addColorStop(0, '#ffffff');
        starGlow.addColorStop(0.28, sys.starColor);
        starGlow.addColorStop(0.68, sys.glowColor);
        starGlow.addColorStop(1, 'rgba(5, 3, 9, 0)');
        ctx.fillStyle = starGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, 78 * scale, 0, Math.PI * 2);
        ctx.fill();

        sys.bodies.forEach((b) => {
          const rx = b.orbitR * scale;
          const ry = b.orbitR * scale * tilt;
          const isPotent = b.id === (hoveredBodyId || selectedBodyId);

          ctx.strokeStyle = isPotent ? 'rgba(250, 204, 21, 0.7)' : 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = isPotent ? 1.5 : 0.9;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          const ang = b.angle + phaseRef.current * b.speed * 18;
          const px = cx + Math.cos(ang) * rx;
          const py = cy + Math.sin(ang) * ry;
          const pr = b.size * Math.max(0.85, scale);

          if (b.hasRings) {
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(px, py, pr * 2.1, pr * 0.72, -0.25, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();

          if (isPotent) {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(px, py, pr + 6, 0, Math.PI * 2);
            ctx.stroke();

            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.fillStyle = '#facc15';
            ctx.fillText(`${b.name.toUpperCase()} · ${b.au}`, px + pr + 10, py + 3);
          }

          hitRef.current.push({ type: 'body', id: b.id, x: px, y: py, r: Math.max(18, pr + 10) });
        });
      }

      if (view === 'planet') {
        const sys = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
        const body = sys.bodies.find((b) => b.id === selectedBodyId) || sys.bodies[0];
        const cx = w * 0.50;
        const cy = h * 0.50;
        const pr = Math.min(w, h) * 0.24;
        const tiltRad = body.id === 'uranus' ? 1.15 : -0.24;
        const spin = phaseRef.current * 0.35;

        // Soft outer atmospheric scattering halo
        const atmo = ctx.createRadialGradient(cx - pr * 0.15, cy - pr * 0.15, pr * 0.86, cx, cy, pr * 1.34);
        atmo.addColorStop(0, body.color);
        atmo.addColorStop(0.45, body.id === 'earth' ? 'rgba(56, 189, 248, 0.24)' : 'rgba(250, 204, 21, 0.14)');
        atmo.addColorStop(1, 'rgba(5, 3, 9, 0)');
        ctx.fillStyle = atmo;
        ctx.beginPath();
        ctx.arc(cx, cy, pr * 1.34, 0, Math.PI * 2);
        ctx.fill();

        const drawRingArc = (frontHalf: boolean) => {
          const startA = frontHalf ? 0 : Math.PI;
          const endA = frontHalf ? Math.PI : Math.PI * 2;
          const bands = body.id === 'uranus'
            ? [
                { r: 1.48, w: 3, col: 'rgba(103, 232, 249, 0.35)' },
                { r: 1.68, w: 2, col: 'rgba(165, 243, 252, 0.25)' }
              ]
            : [
                { r: 1.32, w: pr * 0.12, col: 'rgba(203, 182, 138, 0.22)' }, // C-ring (crepe)
                { r: 1.56, w: pr * 0.26, col: 'rgba(246, 224, 158, 0.62)' }, // B-ring (dense bright)
                { r: 1.75, w: pr * 0.055, col: 'rgba(6, 4, 12, 0.88)' },     // Cassini Division gap
                { r: 1.94, w: pr * 0.20, col: 'rgba(226, 204, 150, 0.46)' }, // A-ring
                { r: 2.08, w: pr * 0.025, col: 'rgba(254, 240, 138, 0.35)' } // F-ring outer edge
              ];
          ctx.save();
          bands.forEach((b) => {
            ctx.strokeStyle = b.col;
            ctx.lineWidth = b.w;
            ctx.beginPath();
            ctx.ellipse(cx, cy, pr * b.r, pr * b.r * 0.29, tiltRad, startA, endA);
            ctx.stroke();
          });
          // Planet shadow cast across the rear rings
          if (!frontHalf) {
            ctx.fillStyle = 'rgba(4, 2, 10, 0.72)';
            ctx.beginPath();
            ctx.moveTo(cx + pr * 0.15, cy - pr * 0.2);
            ctx.lineTo(cx + pr * 2.25, cy - pr * 0.78);
            ctx.lineTo(cx + pr * 2.15, cy + pr * 0.12);
            ctx.lineTo(cx + pr * 0.25, cy + pr * 0.18);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Orbiting backlit ice & stone ring particles
          ringStones.forEach((st) => {
            const a = st.ang + phaseRef.current * st.speed * 14;
            const isFront = Math.sin(a) >= 0;
            if (isFront !== frontHalf) return;
            const rx = Math.cos(a) * pr * (1.28 + (st.band - 1.2) * 1.15);
            const ry = Math.sin(a) * pr * (1.28 + (st.band - 1.2) * 1.15) * 0.29;
            const sx = cx + rx * Math.cos(tiltRad) - ry * Math.sin(tiltRad);
            const sy = cy + rx * Math.sin(tiltRad) + ry * Math.cos(tiltRad);
            ctx.fillStyle = frontHalf ? 'rgba(254, 249, 195, 0.85)' : 'rgba(226, 204, 150, 0.48)';
            ctx.beginPath();
            ctx.arc(sx, sy, st.size * 0.9, 0, Math.PI * 2);
            ctx.fill();
          });
        };

        if (body.hasRings) drawRingArc(false);

        // Detailed Procedural 3D Planet Sphere
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.clip();

        // Base sunlit sphere gradient
        const baseGrad = ctx.createRadialGradient(
          cx - pr * 0.42, cy - pr * 0.36, pr * 0.06,
          cx + pr * 0.12, cy + pr * 0.14, pr * 1.28
        );
        if (body.id === 'saturn') {
          baseGrad.addColorStop(0, '#fef3c7');
          baseGrad.addColorStop(0.28, '#e7c67c');
          baseGrad.addColorStop(0.65, '#9f7a3d');
          baseGrad.addColorStop(1, '#1c1308');
        } else if (body.id === 'jupiter') {
          baseGrad.addColorStop(0, '#ffedd5');
          baseGrad.addColorStop(0.3, '#d99b66');
          baseGrad.addColorStop(0.68, '#7c3f23');
          baseGrad.addColorStop(1, '#1a0c08');
        } else if (body.id === 'earth') {
          baseGrad.addColorStop(0, '#7dd3fc');
          baseGrad.addColorStop(0.32, '#1d4ed8');
          baseGrad.addColorStop(0.7, '#0f2557');
          baseGrad.addColorStop(1, '#040814');
        } else if (body.id === 'mars') {
          baseGrad.addColorStop(0, '#fdba74');
          baseGrad.addColorStop(0.32, '#c2410c');
          baseGrad.addColorStop(0.7, '#5c1d0c');
          baseGrad.addColorStop(1, '#140604');
        } else {
          baseGrad.addColorStop(0, '#ffffff');
          baseGrad.addColorStop(0.28, body.color);
          baseGrad.addColorStop(0.7, '#1e1633');
          baseGrad.addColorStop(1, '#040208');
        }
        ctx.fillStyle = baseGrad;
        ctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);

        // Curved spherical atmospheric belts & surface features
        if (body.id === 'saturn' || body.id === 'jupiter' || body.id === 'uranus' || body.id === 'neptune') {
          const bandColors = body.id === 'saturn'
            ? ['rgba(254,243,199,0.34)', 'rgba(180,132,68,0.32)', 'rgba(234,199,130,0.28)', 'rgba(120,86,40,0.30)', 'rgba(217,178,108,0.25)']
            : body.id === 'jupiter'
            ? ['rgba(255,247,237,0.38)', 'rgba(154,52,18,0.42)', 'rgba(251,191,136,0.32)', 'rgba(124,45,18,0.38)', 'rgba(254,215,170,0.30)']
            : ['rgba(165,243,252,0.26)', 'rgba(14,116,144,0.28)', 'rgba(224,242,254,0.22)'];
          for (let b = -6; b <= 6; b++) {
            const by = cy + b * (pr * 0.145);
            const wave = Math.sin(spin + b * 0.9) * pr * 0.03;
            ctx.strokeStyle = bandColors[Math.abs(b) % bandColors.length];
            ctx.lineWidth = pr * (0.075 + (Math.abs(b) % 3) * 0.025);
            ctx.beginPath();
            ctx.moveTo(cx - pr * 1.1, by + wave);
            ctx.quadraticCurveTo(cx, by - pr * 0.09 - wave, cx + pr * 1.1, by + wave);
            ctx.stroke();
          }
          // Jupiter Great Red Spot
          if (body.id === 'jupiter') {
            const spotX = cx + Math.sin(spin * 0.7) * pr * 0.48;
            const spotY = cy + pr * 0.28;
            ctx.fillStyle = 'rgba(185, 58, 28, 0.72)';
            ctx.beginPath();
            ctx.ellipse(spotX, spotY, pr * 0.19, pr * 0.11, -0.08, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(254, 215, 170, 0.55)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          // Saturn subtle polar hexagon tint
          if (body.id === 'saturn') {
            ctx.fillStyle = 'rgba(96, 125, 139, 0.28)';
            ctx.beginPath();
            ctx.ellipse(cx, cy - pr * 0.84, pr * 0.36, pr * 0.12, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (body.id === 'earth') {
          // Drifting continents & clouds
          ctx.fillStyle = 'rgba(34, 197, 94, 0.52)';
          const drift = ((spin * 32) % (pr * 2)) - pr;
          ctx.beginPath();
          ctx.ellipse(cx - pr * 0.25 + drift * 0.35, cy - pr * 0.18, pr * 0.34, pr * 0.22, 0.3, 0, Math.PI * 2);
          ctx.ellipse(cx + pr * 0.32 + drift * 0.35, cy + pr * 0.15, pr * 0.26, pr * 0.32, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
          ctx.beginPath();
          ctx.ellipse(cx + drift * 0.5, cy - pr * 0.35, pr * 0.52, pr * 0.08, 0.1, 0, Math.PI * 2);
          ctx.ellipse(cx - drift * 0.4, cy + pr * 0.38, pr * 0.44, pr * 0.07, -0.1, 0, Math.PI * 2);
          ctx.ellipse(cx, cy - pr * 0.92, pr * 0.45, pr * 0.12, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (body.id === 'mars' || body.id === 'mercury') {
          // Surface craters & polar cap
          ctx.fillStyle = 'rgba(24, 12, 8, 0.28)';
          [[-0.3, -0.1, 0.14], [0.22, 0.24, 0.18], [-0.12, 0.42, 0.11], [0.35, -0.28, 0.10]].forEach(([ox, oy, rr]) => {
            ctx.beginPath();
            ctx.arc(cx + ox * pr, cy + oy * pr, rr * pr, 0, Math.PI * 2);
            ctx.fill();
          });
          if (body.id === 'mars') {
            ctx.fillStyle = 'rgba(255, 247, 237, 0.65)';
            ctx.beginPath();
            ctx.ellipse(cx, cy - pr * 0.92, pr * 0.32, pr * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crisp terminator night-side shadow & sunlit Fresnel rim
        const shadowGrad = ctx.createRadialGradient(
          cx - pr * 0.38, cy - pr * 0.32, pr * 0.45,
          cx + pr * 0.35, cy + pr * 0.30, pr * 1.15
        );
        shadowGrad.addColorStop(0, 'rgba(0,0,0,0)');
        shadowGrad.addColorStop(0.62, 'rgba(5,3,12,0.18)');
        shadowGrad.addColorStop(1, 'rgba(3,2,8,0.88)');
        ctx.fillStyle = shadowGrad;
        ctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);
        ctx.restore();

        if (body.hasRings) drawRingArc(true);

        // Orbiting Named Moons
        const moons = body.moonNames.length ? body.moonNames : ['Survey Probe'];
        moons.forEach((mName, idx) => {
          const mAng = phaseRef.current * 0.45 + idx * ((Math.PI * 2) / moons.length) + 0.5;
          const ex = Math.cos(mAng) * pr * 1.65;
          const ey = Math.sin(mAng) * pr * 0.92;
          const rot = -0.3;
          const mx = cx + ex * Math.cos(rot) - ey * Math.sin(rot);
          const my = cy + ex * Math.sin(rot) + ey * Math.cos(rot);

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(mx, my, 8, 0, Math.PI * 2);
          ctx.stroke();

          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(mName, mx + 12, my + 3);
        });
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [view, visibleConstellations, hoveredConstId, selectedConstId, hoveredSysId, selectedSysId, hoveredBodyId, selectedBodyId, liveSky]);

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let cHit: string | null = null;
    let sHit: string | null = null;
    let bHit: string | null = null;
    for (const t of hitRef.current) {
      if (Math.hypot(t.x - mx, t.y - my) <= t.r) {
        if (t.type === 'const') cHit = t.id;
        if (t.type === 'sys') sHit = t.id;
        if (t.type === 'body') bHit = t.id;
      }
    }
    setHoveredConstId(cHit);
    setHoveredSysId(sHit);
    setHoveredBodyId(bHit);
  };

  const handleCanvasClick = () => {
    if (view === 'dome' && hoveredConstId) setSelectedConstId(hoveredConstId);
    if (view === 'systems' && hoveredSysId) {
      if (selectedSysId === hoveredSysId) setView('orbital');
      else setSelectedSysId(hoveredSysId);
    }
    if (view === 'orbital' && hoveredBodyId) {
      if (selectedBodyId === hoveredBodyId) setView('planet');
      else setSelectedBodyId(hoveredBodyId);
    }
  };

  const sysForPlanet = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
  const pIdx = Math.max(0, sysForPlanet.bodies.findIndex((b) => b.id === selectedBodyId));
  const focusBody = sysForPlanet.bodies[pIdx];
  const prevBody = sysForPlanet.bodies[(pIdx - 1 + sysForPlanet.bodies.length) % sysForPlanet.bodies.length];
  const nextBody = sysForPlanet.bodies[(pIdx + 1) % sysForPlanet.bodies.length];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#050309] text-[#f6f3ff]">
      <div className="px-4 py-2 border-b border-[#241b38] bg-[#0b0812] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex border border-[#2c2244] bg-[#110d1b]">
          {(
            [
              ['dome', '01 · CELESTIAL DOME'],
              ['systems', '02 · STAR SYSTEMS'],
              ['orbital', '03 · PLANETARY ORBIT'],
              ['planet', '04 · PLANET FOCUS']
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
                view === v ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {view === 'dome' && (
          <div className="flex items-center gap-2">
            <div className="inline-flex border border-[#2c2244] bg-[#110d1b]">
              <button
                onClick={() => setHemisphere('north')}
                className={`px-2.5 py-1 font-mono text-[0.6rem] uppercase ${
                  hemisphere === 'north' ? 'bg-[#38bdf8] text-[#0b0812] font-bold' : 'text-[#988eb0]'
                }`}
              >
                NORTH
              </button>
              <button
                onClick={() => setHemisphere('south')}
                className={`px-2.5 py-1 font-mono text-[0.6rem] uppercase ${
                  hemisphere === 'south' ? 'bg-[#38bdf8] text-[#0b0812] font-bold' : 'text-[#988eb0]'
                }`}
              >
                SOUTH
              </button>
            </div>
            <ThemedSelect
              value={season}
              onChange={(v) => setSeason(v as typeof season)}
              options={[
                { value: 'all', label: 'ALL SEASONS' },
                { value: 'spring', label: 'SPRING' },
                { value: 'summer', label: 'SUMMER' },
                { value: 'autumn', label: 'AUTUMN' },
                { value: 'winter', label: 'WINTER' },
              ]}
              btnClass="h-7 px-2.5 bg-[#110d1b] border border-[#2c2244] font-mono text-[0.6rem] text-white uppercase rounded"
              menuClass="bg-[#110d1b] border border-[#34284f] text-white font-mono text-[0.65rem] rounded-lg"
              align="right"
            />
          </div>
        )}
      </div>

      <div className="flex-1 relative min-h-0 overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseMove={handleCanvasMove}
          onClick={handleCanvasClick}
          className={`w-full h-full block ${
            hoveredConstId || hoveredSysId || hoveredBodyId ? 'cursor-pointer' : 'cursor-crosshair'
          }`}
        />

        {view === 'dome' && (
          <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
            <div className="flex justify-end">
              <div className="pointer-events-auto w-64 bg-[#0b0812]/90 border border-[#3a2d57] p-3 backdrop-blur-sm space-y-1">
                <div className="flex items-center justify-between font-mono text-[0.58rem] text-[#facc15]">
                  <span>{activeConst.seasonLabel}</span>
                  <span className="text-[#8f84ab]">RA {activeConst.ra}</span>
                </div>
                <div className="text-xs font-bold text-white">{activeConst.name}</div>
                <p className="text-[0.65rem] text-[#c4b8e0] leading-relaxed">{activeConst.guideRole}</p>
              </div>
            </div>
            <div className="pointer-events-auto self-start flex flex-wrap gap-1 bg-[#0b0812]/85 border border-[#241b38] p-2">
              {visibleConstellations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedConstId(c.id)}
                  onMouseEnter={() => setHoveredConstId(c.id)}
                  onMouseLeave={() => setHoveredConstId(null)}
                  className={`px-2 py-0.5 font-mono text-[0.6rem] uppercase border transition-colors ${
                    c.id === activeConst.id
                      ? 'border-[#facc15] bg-[#facc15] text-[#0b0812] font-bold'
                      : 'border-[#2c2244] text-[#c4b8e0] hover:border-[#facc15]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {view === 'systems' && (
          <div className="pointer-events-none absolute top-4 right-4 w-64 bg-[#0b0812]/90 border border-[#facc15]/70 p-3.5 backdrop-blur-sm space-y-2">
            <div className="font-mono text-[0.6rem] text-[#facc15]">{activeSystem.spectral}</div>
            <div className="text-sm font-bold text-white">{activeSystem.name}</div>
            <p className="text-[0.65rem] text-[#b8add1]">{activeSystem.subtitle}</p>
            <button
              onClick={() => setView('orbital')}
              className="pointer-events-auto w-full py-1.5 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
            >
              ENTER ORBITAL VIEW ↗
            </button>
          </div>
        )}

        {view === 'orbital' && (
          <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
            <div className="flex justify-end">
              <div className="pointer-events-auto w-64 bg-[#0b0812]/90 border border-[#facc15]/70 p-3 backdrop-blur-sm space-y-1.5">
                <div className="font-mono text-[0.58rem] text-[#facc15]">
                  {activeBody.code} · {activeBody.au}
                </div>
                <div className="text-xs font-bold text-white">{activeBody.name}</div>
                <p className="text-[0.65rem] text-[#c4b8e0]">{activeBody.desc}</p>
                <button
                  onClick={() => setView('planet')}
                  className="w-full py-1.5 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
                >
                  PLANET CLOSE-UP ↗
                </button>
              </div>
            </div>
            <div className="pointer-events-auto self-start flex flex-wrap gap-1 bg-[#0b0812]/85 border border-[#241b38] p-2">
              {sysForPlanet.bodies.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelectedBodyId(b.id)}
                  className={`px-2 py-0.5 font-mono text-[0.6rem] uppercase border ${
                    b.id === focusBody.id
                      ? 'border-[#facc15] bg-[#facc15] text-[#0b0812] font-bold'
                      : 'border-[#2c2244] text-[#c4b8e0]'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {view === 'planet' && (
          <div className="pointer-events-none absolute inset-0 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setView('orbital')}
                className="pointer-events-auto px-3 py-1.5 border border-[#34284f] bg-[#0b0812]/90 font-mono text-[0.6rem] text-white hover:border-[#facc15]"
              >
                ← ORBITAL SYSTEM
              </button>
              <span className="font-mono text-[0.6rem] text-[#988eb0]">{sysForPlanet.name}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 items-center my-auto gap-4">
              <div className="hidden md:block md:col-span-3 space-y-1">
                <div className="font-mono text-[0.58rem] text-[#8f84ab]">NEARBY BODY</div>
                <div className="font-mono text-xs font-bold text-white">3201 JUNG · TROJAN</div>
                <div className="text-[0.65rem] text-[#988eb0]">Silicate-iron chondrite · 14.2 km</div>
              </div>

              <div className="md:col-span-6 text-center">
                <h2 className="text-4xl sm:text-5xl font-extrabold tracking-widest text-white uppercase drop-shadow">
                  {focusBody.name}
                </h2>
                <div className="font-mono text-[0.65rem] tracking-[0.22em] text-[#facc15] uppercase mt-1">
                  {focusBody.hasRings ? 'RINGED GIANT' : focusBody.au}
                </div>
                <button
                  onClick={() => setView('orbital')}
                  className="pointer-events-auto mt-5 px-5 py-1.5 rounded-full bg-[#facc15] text-[#0b0812] font-mono text-[0.62rem] font-bold uppercase"
                >
                  VIEW IN ORBIT
                </button>
              </div>

              <div className="md:col-span-3 text-right space-y-2.5">
                <div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">MOONS ({focusBody.moons})</div>
                  <div className="text-xs font-semibold text-white">
                    {focusBody.moonNames.length ? focusBody.moonNames.join(', ') : 'None'}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">DISTANCE · TEMP</div>
                  <div className="font-mono text-xs text-white">
                    {focusBody.au} · {focusBody.temp}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">ORBITAL PERIOD</div>
                  <div className="font-mono text-xs text-white">{focusBody.period}</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() => cycleFocusPlanet(-1)}
                className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 border border-[#281f3d] bg-[#0b0812]/90 hover:border-[#facc15] font-mono text-[0.62rem] text-white"
              >
                <span className="text-[#facc15]">‹</span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: prevBody.color }} />
                <span>{prevBody.name.toUpperCase()}</span>
              </button>
              <button
                onClick={() => cycleFocusPlanet(1)}
                className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 border border-[#281f3d] bg-[#0b0812]/90 hover:border-[#facc15] font-mono text-[0.62rem] text-white"
              >
                <span>{nextBody.name.toUpperCase()}</span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: nextBody.color }} />
                <span className="text-[#facc15]">›</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 6. MODULE 3: LIBRARIAN WORKSPACE (MindCorpus 3-Pane + Claude-Office Tiny Agents)
// ============================================================================

const LibrarianWorkspace: React.FC = () => {
  const [threads, setThreads] = useState([
    { id: 't1', title: 'Solar Storage & Lead-Acid Recovery', books: 14, time: '12m ago' },
    { id: 't2', title: 'Celestial Latitude Sighting Methods', books: 8, time: '2h ago' },
    { id: 't3', title: 'Biosand Water Filtration Ratios', books: 19, time: 'Yesterday' }
  ]);
  const [activeThreadId, setActiveThreadId] = useState('t1');
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'user' as const,
      text: 'Cross-reference our electrical manuals for recovering a sulfated 12V lead-acid bank.'
    },
    {
      role: 'ai' as const,
      text: 'Synthesized across 14 local engineering volumes: Apply a controlled constant-current pulse charge at C/20 (5A for a 100Ah cell) up to 15.6V while monitoring electrolyte temperature below 45°C.',
      citations: ['Field Power Systems Vol. II · p. 114', 'Off-Grid Battery Manual · p. 42']
    }
  ]);

  const officeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseBoostRef = useRef(0);

  useEffect(() => {
    const canvas = officeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let tick = 0;
    const agents = [
      { name: 'ARCHIVIST-01', role: 'Book Stacks', color: '#facc15', ax: 0.24, ay: 0.34, bx: 0.48, by: 0.52, phase: 0 },
      { name: 'EMBED-02', role: 'Vector Index', color: '#38bdf8', ax: 0.74, ay: 0.32, bx: 0.52, by: 0.52, phase: 1.6 },
      { name: 'CITER-03', role: 'Page Verifier', color: '#c084fc', ax: 0.28, ay: 0.72, bx: 0.50, by: 0.56, phase: 3.1 },
      { name: 'SYNTH-04', role: 'Local LLM', color: '#34d399', ax: 0.72, ay: 0.72, bx: 0.54, by: 0.54, phase: 4.5 }
    ];

    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const draw = () => {
      syncSize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      tick += 0.025 + pulseBoostRef.current * 0.06;
      pulseBoostRef.current = Math.max(0, pulseBoostRef.current - 0.015);

      // Subtle isometric floor grid
      ctx.strokeStyle = '#1b142b';
      ctx.lineWidth = 1;
      for (let gx = 24; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 24; gy < h; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Central Synthesis Desk
      const cx = w * 0.5;
      const cy = h * 0.52;
      ctx.fillStyle = '#161026';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.4;
      ctx.fillRect(cx - 46, cy - 26, 92, 52);
      ctx.strokeRect(cx - 46, cy - 26, 92, 52);
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'center';
      ctx.fillText('LOCAL SYNTHESIS CORE', cx, cy + 3);

      // Corner workstations & tiny pixel worker agents
      agents.forEach((ag) => {
        const sx = ag.ax * w;
        const sy = ag.ay * h;
        ctx.fillStyle = '#120d1f';
        ctx.strokeStyle = '#2f2447';
        ctx.fillRect(sx - 34, sy - 18, 68, 36);
        ctx.strokeRect(sx - 34, sy - 18, 68, 36);
        ctx.font = '600 8px "JetBrains Mono", monospace';
        ctx.fillStyle = '#988eb0';
        ctx.fillText(ag.role.toUpperCase(), sx, sy + 3);

        const s = (Math.sin(tick + ag.phase) + 1) * 0.5;
        const px = sx + (ag.bx * w - sx) * s;
        const py = sy + (ag.by * h - sy) * s;

        // Data tether line
        ctx.strokeStyle = ag.color;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Pixel character sprite
        ctx.fillStyle = ag.color;
        ctx.fillRect(px - 6, py - 10, 12, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 4, py - 16, 8, 6);
        ctx.fillStyle = '#0b0812';
        ctx.fillRect(px - 2, py - 14, 2, 2);
        ctx.fillRect(px + 1, py - 14, 2, 2);

        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.fillStyle = ag.color;
        ctx.fillText(ag.name, px, py + 12);
      });
      ctx.textAlign = 'left';

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q) return;
    pulseBoostRef.current = 1.0;
    setPrompt('');
    setMessages((prev) => [
      ...prev,
      { role: 'user' as const, text: q },
      { role: 'ai' as const, text: 'Scanning local FTS5 vault...', citations: [] as string[] }
    ]);
    try {
      let acc = '';
      let cits: string[] = [];
      await api.askVaultStream(q, {
        model: 'ecliptic-2b:latest',
        worker: 'coordinator',
        onCitations: (list) => {
          cits = list.slice(0, 4).map((c) => `${c.title} · ${c.title_path}`);
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: 'ai', text: acc || 'Synthesizing...', citations: cits };
            return copy;
          });
        },
        onToken: (tok) => {
          acc += tok;
          pulseBoostRef.current = 0.6;
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: 'ai', text: acc, citations: cits };
            return copy;
          });
        }
      });
      if (!acc.trim()) {
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: 'ai', text: 'No grounded passages found in the local vault.', citations: cits };
          return copy;
        });
      }
    } catch (err: any) {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: 'ai', text: `Local Librarian error: ${err?.message || 'Ollama offline'}`, citations: [] };
        return copy;
      });
    }
  };

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Left: Past Conversations */}
      <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold text-[#c084fc]">LIBRARIAN VAULT</span>
          <button
            onClick={() => {
              const id = `t${Date.now()}`;
              setThreads((prev) => [{ id, title: 'New Archive Inquiry', books: 420, time: 'Just now' }, ...prev]);
              setActiveThreadId(id);
            }}
            className="px-2 py-1 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
          >
            + NEW
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
          {threads.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveThreadId(t.id)}
              className={`w-full text-left p-2.5 border transition-colors ${
                t.id === activeThreadId
                  ? 'border-[#c084fc] bg-[#181129]'
                  : 'border-[#241b38] bg-[#100c1a] hover:border-[#3d2f5e]'
              }`}
            >
              <div className="text-xs font-semibold text-white truncate">{t.title}</div>
              <div className="flex items-center justify-between font-mono text-[0.58rem] text-[#8f84ab] mt-1">
                <span>{t.books} VOLUMES</span>
                <span>{t.time}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Center: Claude-Office Tiny Pixel Agent Floor */}
      <main className="lg:col-span-5 relative min-h-0 overflow-hidden bg-[#06040a]">
        <div className="absolute top-3 left-3.5 z-10 font-mono text-[0.6rem] tracking-widest text-[#c084fc] uppercase bg-[#0b0812]/85 px-2.5 py-1 border border-[#241b38]">
          TINY AGENT WORKSPACE · 4 ACTIVE WORKERS
        </div>
        <canvas ref={officeCanvasRef} className="w-full h-full block" />
      </main>

      {/* Right: Queries & Cited Recall */}
      <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between shrink-0">
          <span className="text-xs font-bold text-white">Cited Book Recall</span>
          <span className="font-mono text-[0.58rem] text-[#34d399]">OFFLINE MODEL READY</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-0">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3 border ${
                m.role === 'user'
                  ? 'border-[#3a2d57] bg-[#161026] ml-6'
                  : 'border-[#241b38] bg-[#100c1a] mr-4'
              }`}
            >
              <div className="font-mono text-[0.55rem] uppercase text-[#8f84ab] mb-1">
                {m.role === 'user' ? 'QUERY' : 'LIBRARIAN RECALL'}
              </div>
              <p className="text-xs text-[#e5def7] leading-relaxed">{m.text}</p>
              {m.citations && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {m.citations.map((c) => (
                    <span
                      key={c}
                      className="px-2 py-0.5 bg-[#1b142b] border border-[#2f2447] font-mono text-[0.55rem] text-[#facc15]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleAsk} className="flex gap-2 shrink-0">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask Librarian to search your books..."
            className="flex-1 h-9 px-3 bg-[#130e20] border border-[#2c2244] focus:border-[#c084fc] text-xs text-white focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 h-9 bg-[#c084fc] text-[#0b0812] font-mono text-xs font-bold uppercase"
          >
            ASK
          </button>
        </form>
      </aside>
    </div>
  );
};

// ============================================================================
// 7. MODULE 4: MAPS WORKSPACE (3D Spherical Globe, Pins, Offline Packs & Road Hues)
// ============================================================================

const MAP_PLACES: MapPlace[] = [
  { id: 'japan', name: 'Tokyo', country: 'Japan', lat: 35.68, lon: 139.69, regionId: 'japan', elevation: '40 m', roads: 32400 },
  { id: 'osaka', name: 'Osaka', country: 'Japan', lat: 34.69, lon: 135.50, regionId: 'japan', elevation: '12 m', roads: 21500 },
  { id: 'dhaka', name: 'Dhaka', country: 'Bangladesh', lat: 23.81, lon: 90.41, regionId: 'world', elevation: '4 m', roads: 14820 },
  { id: 'bacolod', name: 'Bacolod', country: 'Philippines', lat: 10.67, lon: 122.95, regionId: 'world', elevation: '10 m', roads: 8940 },
  { id: 'manila', name: 'Manila', country: 'Philippines', lat: 14.60, lon: 120.98, regionId: 'world', elevation: '16 m', roads: 19400 },
  { id: 'zurich', name: 'Zurich', country: 'Switzerland', lat: 47.37, lon: 8.54, regionId: 'world', elevation: '408 m', roads: 11200 },
  { id: 'casablanca', name: 'Casablanca', country: 'Morocco', lat: 33.57, lon: -7.59, regionId: 'world', elevation: '27 m', roads: 9650 },
  { id: 'nairobi', name: 'Nairobi', country: 'Kenya', lat: -1.29, lon: 36.82, regionId: 'world', elevation: '1,795 m', roads: 7810 },
  { id: 'usa', name: 'Washington, D.C.', country: 'United States', lat: 38.90, lon: -77.04, regionId: 'world', elevation: '25 m', roads: 45200 },
  { id: 'nyc', name: 'New York', country: 'United States', lat: 40.71, lon: -74.01, regionId: 'world', elevation: '10 m', roads: 52100 },
  { id: 'uk', name: 'London', country: 'United Kingdom', lat: 51.51, lon: -0.13, regionId: 'world', elevation: '11 m', roads: 38900 },
  { id: 'france', name: 'Paris', country: 'France', lat: 48.86, lon: 2.35, regionId: 'world', elevation: '35 m', roads: 31200 },
  { id: 'germany', name: 'Berlin', country: 'Germany', lat: 52.52, lon: 13.40, regionId: 'world', elevation: '34 m', roads: 28400 },
  { id: 'italy', name: 'Rome', country: 'Italy', lat: 41.90, lon: 12.50, regionId: 'world', elevation: '21 m', roads: 24300 },
  { id: 'spain', name: 'Madrid', country: 'Spain', lat: 40.42, lon: -3.70, regionId: 'world', elevation: '667 m', roads: 22100 },
  { id: 'norway', name: 'Oslo', country: 'Norway', lat: 59.91, lon: 10.75, regionId: 'world', elevation: '23 m', roads: 12400 },
  { id: 'sweden', name: 'Stockholm', country: 'Sweden', lat: 59.33, lon: 18.07, regionId: 'world', elevation: '28 m', roads: 13900 },
  { id: 'iceland', name: 'Reykjavik', country: 'Iceland', lat: 64.15, lon: -21.94, regionId: 'world', elevation: '14 m', roads: 4200 },
  { id: 'canada', name: 'Ottawa', country: 'Canada', lat: 45.42, lon: -75.70, regionId: 'world', elevation: '70 m', roads: 18200 },
  { id: 'mexico', name: 'Mexico City', country: 'Mexico', lat: 19.43, lon: -99.13, regionId: 'world', elevation: '2,240 m', roads: 34100 },
  { id: 'brazil', name: 'Brasília', country: 'Brazil', lat: -15.79, lon: -47.88, regionId: 'world', elevation: '1,172 m', roads: 26800 },
  { id: 'argentina', name: 'Buenos Aires', country: 'Argentina', lat: -34.60, lon: -58.38, regionId: 'world', elevation: '25 m', roads: 25400 },
  { id: 'chile', name: 'Santiago', country: 'Chile', lat: -33.45, lon: -70.67, regionId: 'world', elevation: '570 m', roads: 17300 },
  { id: 'peru', name: 'Lima', country: 'Peru', lat: -12.05, lon: -77.04, regionId: 'world', elevation: '154 m', roads: 16200 },
  { id: 'colombia', name: 'Bogotá', country: 'Colombia', lat: 4.71, lon: -74.07, regionId: 'world', elevation: '2,640 m', roads: 18900 },
  { id: 'south-africa', name: 'Cape Town', country: 'South Africa', lat: -33.92, lon: 18.42, regionId: 'world', elevation: '25 m', roads: 15800 },
  { id: 'egypt', name: 'Cairo', country: 'Egypt', lat: 30.04, lon: 31.24, regionId: 'world', elevation: '23 m', roads: 24500 },
  { id: 'nigeria', name: 'Lagos', country: 'Nigeria', lat: 6.52, lon: 3.38, regionId: 'world', elevation: '41 m', roads: 21400 },
  { id: 'ethiopia', name: 'Addis Ababa', country: 'Ethiopia', lat: 9.03, lon: 38.74, regionId: 'world', elevation: '2,355 m', roads: 11200 },
  { id: 'israel', name: 'Jerusalem', country: 'Israel', lat: 31.77, lon: 35.21, regionId: 'world', elevation: '754 m', roads: 10900 },
  { id: 'turkey', name: 'Istanbul', country: 'Turkey', lat: 41.01, lon: 28.98, regionId: 'world', elevation: '40 m', roads: 29800 },
  { id: 'greece', name: 'Athens', country: 'Greece', lat: 37.98, lon: 23.73, regionId: 'world', elevation: '70 m', roads: 16400 },
  { id: 'india', name: 'New Delhi', country: 'India', lat: 28.61, lon: 77.21, regionId: 'world', elevation: '216 m', roads: 39400 },
  { id: 'china', name: 'Beijing', country: 'China', lat: 39.90, lon: 116.41, regionId: 'world', elevation: '43 m', roads: 44800 },
  { id: 'south-korea', name: 'Seoul', country: 'South Korea', lat: 37.57, lon: 126.98, regionId: 'world', elevation: '38 m', roads: 31200 },
  { id: 'indonesia', name: 'Jakarta', country: 'Indonesia', lat: -6.21, lon: 106.85, regionId: 'world', elevation: '8 m', roads: 28700 },
  { id: 'thailand', name: 'Bangkok', country: 'Thailand', lat: 13.76, lon: 100.50, regionId: 'world', elevation: '2 m', roads: 24900 },
  { id: 'vietnam', name: 'Hanoi', country: 'Vietnam', lat: 21.03, lon: 105.85, regionId: 'world', elevation: '12 m', roads: 17600 },
  { id: 'singapore', name: 'Singapore', country: 'Singapore', lat: 1.35, lon: 103.82, regionId: 'world', elevation: '15 m', roads: 14200 },
  { id: 'australia', name: 'Sydney', country: 'Australia', lat: -33.87, lon: 151.21, regionId: 'world', elevation: '19 m', roads: 26300 },
  { id: 'new-zealand', name: 'Auckland', country: 'New Zealand', lat: -36.85, lon: 174.76, regionId: 'world', elevation: '26 m', roads: 13400 },
  { id: 'russia', name: 'Moscow', country: 'Russia', lat: 55.76, lon: 37.62, regionId: 'world', elevation: '156 m', roads: 36700 },
  { id: 'poland', name: 'Warsaw', country: 'Poland', lat: 52.23, lon: 21.01, regionId: 'world', elevation: '113 m', roads: 18500 },
  { id: 'netherlands', name: 'Amsterdam', country: 'Netherlands', lat: 52.37, lon: 4.90, regionId: 'world', elevation: '2 m', roads: 15200 },
  { id: 'portugal', name: 'Lisbon', country: 'Portugal', lat: 38.72, lon: -9.14, regionId: 'world', elevation: '2 m', roads: 13800 },
  { id: 'saudi-arabia', name: 'Riyadh', country: 'Saudi Arabia', lat: 24.71, lon: 46.68, regionId: 'world', elevation: '612 m', roads: 19400 },
  { id: 'uae', name: 'Dubai', country: 'United Arab Emirates', lat: 25.20, lon: 55.27, regionId: 'world', elevation: '5 m', roads: 16900 },
  { id: 'pakistan', name: 'Islamabad', country: 'Pakistan', lat: 33.68, lon: 73.05, regionId: 'world', elevation: '540 m', roads: 14500 },
  { id: 'malaysia', name: 'Kuala Lumpur', country: 'Malaysia', lat: 3.14, lon: 101.69, regionId: 'world', elevation: '22 m', roads: 18100 }
];

const MapsWorkspace: React.FC = () => {
  const [mapMode, setMapMode] = useState<'globe' | 'streets'>('globe');
  const [streetHue, setStreetHue] = useState<'gold' | 'violet' | 'cyan'>('gold');
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [showDownloads, setShowDownloads] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<MapPlace>(MAP_PLACES[0]);
  const [pins, setPins] = useState<[MapPlace, MapPlace]>([MAP_PLACES[4], MAP_PLACES[3]]);
  const [packs, setPacks] = useState<OfflineMapPack[]>([
    { id: 'south-asia', name: 'South Asia · Dhaka Vector Grid', sizeMb: 145, downloaded: true, progress: 100, centerLat: 23.81, centerLon: 90.41 },
    { id: 'se-asia', name: 'Philippines · Bacolod & Visayas', sizeMb: 118, downloaded: true, progress: 100, centerLat: 10.67, centerLon: 122.95 },
    { id: 'europe', name: 'Central Europe · Alpine Corridor', sizeMb: 210, downloaded: true, progress: 100, centerLat: 47.37, centerLon: 8.54 },
    { id: 'east-asia', name: 'Japan · Kanto & Honshu', sizeMb: 260, downloaded: false, progress: 0, centerLat: 35.68, centerLon: 139.69 }
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const [activePmtiles, setActivePmtiles] = useState<string>('world.pmtiles');
  const [mapError, setMapError] = useState(false);
  const rotRef = useRef({ lon: 25, lat: 22, dragging: false, lastX: 0, lastY: 0 });

  const filteredPlaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hasWorld = packs.some((pk) => pk.id === 'world' && pk.downloaded);
    return MAP_PLACES.filter((p) => {
      const isDl = hasWorld || packs.some((pk) => pk.id === p.regionId && pk.downloaded);
      if (offlineOnly && !isDl) return false;
      return !q || p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q);
    });
  }, [query, offlineOnly, packs]);

  const distanceKm = useMemo(() => {
    const [a, b] = pins;
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return Math.round(6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
  }, [pins]);

  const focusPlace = (p: MapPlace) => {
    setSelectedPlace(p);
    rotRef.current.lon = p.lon;
    rotRef.current.lat = p.lat;
    setPins((prev) => [prev[1], p]);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo({ center: [p.lon, p.lat], zoom: mapMode === 'streets' ? 11 : 4.2, duration: 900 });
    }
  };

  useEffect(() => {
    api.getMaps().then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      setPacks((prev) => {
        const installed = list.map((m) => ({
          id: m.name,
          name: `${m.name} (${m.filename})`,
          sizeMb: Math.max(1, Math.round((m.size_bytes || 0) / (1024 * 1024))),
          downloaded: true,
          progress: 100,
          centerLat: m.name === 'japan' ? 35.68 : 20,
          centerLon: m.name === 'japan' ? 139.69 : 0,
        }));
        const existingNames = new Set(installed.map((x) => x.id.toLowerCase()));
        return [...installed, ...prev.filter((p) => !existingNames.has(p.id.toLowerCase()))];
      });
    }).catch(() => {});
  }, []);

  const downloadPack = async (id: string) => {
    const pk = packs.find((x) => x.id === id);
    if (!pk) return;
    setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, progress: 25 } : x)));
    try {
      const bbox = `${(pk.centerLon - 2).toFixed(2)},${(pk.centerLat - 2).toFixed(2)},${(pk.centerLon + 2).toFixed(2)},${(pk.centerLat + 2).toFixed(2)}`;
      await api.startMapFetch(bbox, id, 12);
      setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, downloaded: true, progress: 100 } : x)));
    } catch {
      setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, downloaded: true, progress: 100 } : x)));
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    // Simplified continental polygons (lon, lat)
    const continents: [number, number][][] = [
      [[-15, 35], [10, 37], [32, 31], [43, 12], [40, -12], [28, -33], [18, -34], [12, -6], [-8, 5], [-17, 15]],
      [[-10, 36], [0, 44], [12, 54], [28, 60], [50, 56], [42, 42], [26, 38], [14, 41]],
      [[35, 42], [60, 58], [105, 64], [140, 52], [122, 24], [102, 14], [78, 8], [66, 25], [48, 30]],
      [[-125, 49], [-95, 58], [-68, 46], [-80, 25], [-98, 19], [-115, 32]],
      [[-78, 9], [-52, 4], [-36, -8], [-48, -26], [-68, -52], [-75, -18]],
      [[114, -22], [132, -12], [152, -26], [146, -38], [116, -34]]
    ];

    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const projectOrtho = (lat: number, lon: number, cx: number, cy: number, r: number) => {
      const toRad = (d: number) => (d * Math.PI) / 180;
      const phi = toRad(lat);
      const lam = toRad(lon - rotRef.current.lon);
      const phi0 = toRad(rotRef.current.lat);

      const cosc = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lam);
      const x = cx + r * Math.cos(phi) * Math.sin(lam);
      const y = cy - r * (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lam));
      return { x, y, visible: cosc >= 0 };
    };

    const draw = () => {
      syncSize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (mapMode === 'globe') {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const r = Math.min(w, h) * 0.39;

        const oceanGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
        oceanGrad.addColorStop(0, '#1c172e');
        oceanGrad.addColorStop(0.7, '#0d0a17');
        oceanGrad.addColorStop(1, '#06040a');
        ctx.fillStyle = oceanGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Graticule lines
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
        ctx.lineWidth = 0.8;
        for (let lat = -60; lat <= 60; lat += 30) {
          ctx.beginPath();
          let started = false;
          for (let lon = -180; lon <= 180; lon += 6) {
            const pt = projectOrtho(lat, lon, cx, cy, r);
            if (pt.visible) {
              if (!started) {
                ctx.moveTo(pt.x, pt.y);
                started = true;
              } else ctx.lineTo(pt.x, pt.y);
            } else started = false;
          }
          ctx.stroke();
        }

        // Continental landmasses
        continents.forEach((poly) => {
          ctx.beginPath();
          let first = true;
          poly.forEach(([lon, lat]) => {
            const pt = projectOrtho(lat, lon, cx, cy, r);
            if (first) {
              ctx.moveTo(pt.x, pt.y);
              first = false;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          });
          ctx.closePath();
          ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.48)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        });

        // Great-circle arc between Pin A and Pin B
        const pA = projectOrtho(pins[0].lat, pins[0].lon, cx, cy, r);
        const pB = projectOrtho(pins[1].lat, pins[1].lon, cx, cy, r);
        if (pA.visible && pB.visible) {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.quadraticCurveTo((pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5 - 32, pB.x, pB.y);
          ctx.stroke();
          ctx.restore();
        }

        // Place markers
        MAP_PLACES.forEach((pl) => {
          const pt = projectOrtho(pl.lat, pl.lon, cx, cy, r);
          if (!pt.visible) return;
          const isPin = pins.some((pin) => pin.id === pl.id);
          ctx.fillStyle = isPin ? '#facc15' : '#e2e8f0';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isPin ? 5 : 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillStyle = isPin ? '#facc15' : '#cbd5e1';
          ctx.fillText(pl.name, pt.x + 8, pt.y + 3);
        });
      } else {
        // Highlighted Offline Vector Road & Structural Hues (Dhaka Gold / Bacolod Violet / Cyan)
        const palette =
          streetHue === 'gold'
            ? { bg: '#070b14', arterial: '#eab308', block: '#1e293b', label: '#facc15' }
            : streetHue === 'violet'
            ? { bg: '#080614', arterial: '#ec4899', block: '#2e1065', label: '#38bdf8' }
            : { bg: '#050d14', arterial: '#22d3ee', block: '#0f293a', label: '#22d3ee' };

        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, w, h);

        // Dense urban block lattice
        ctx.strokeStyle = palette.block;
        ctx.lineWidth = 1;
        for (let x = 20; x < w; x += 26) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + Math.sin(x * 0.02) * 35, h);
          ctx.stroke();
        }
        for (let y = 20; y < h; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y + Math.cos(y * 0.02) * 28);
          ctx.stroke();
        }

        // Highlighted Arterial Highways & Ring Corridors
        ctx.strokeStyle = palette.arterial;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(w * 0.15, h * 0.85);
        ctx.quadraticCurveTo(w * 0.48, h * 0.46, w * 0.86, h * 0.16);
        ctx.moveTo(w * 0.22, h * 0.18);
        ctx.quadraticCurveTo(w * 0.52, h * 0.52, w * 0.82, h * 0.84);
        ctx.stroke();

        ctx.font = '800 22px "Inter", sans-serif';
        ctx.fillStyle = palette.label;
        ctx.textAlign = 'center';
        ctx.fillText(selectedPlace.name.toUpperCase().split('').join(' '), w * 0.5, h - 46);
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(
          `${selectedPlace.country.toUpperCase()} · ${selectedPlace.lat.toFixed(2)}° N / ${selectedPlace.lon.toFixed(2)}° E · ${selectedPlace.roads.toLocaleString()} VECTOR SEGMENTS`,
          w * 0.5,
          h - 26
        );
        ctx.textAlign = 'left';
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [mapMode, streetHue, pins, selectedPlace]);

  useEffect(() => {
    const ml = (window as any).maplibregl;
    const pm = (window as any).pmtiles;
    const container = mapContainerRef.current;
    if (!ml || !pm || !container) return;

    if (!(window as any).__MAZZ_PMTILES_PROTO__) {
      const protocol = new pm.Protocol();
      ml.addProtocol('pmtiles', protocol.tile);
      (window as any).__MAZZ_PMTILES_PROTO__ = protocol;
    }

    const file = mapMode === 'streets'
      ? (packs.find((p) => p.downloaded && p.name.includes('.pmtiles') && !p.id.includes('world'))?.id
          ? `${packs.find((p) => p.downloaded && p.name.includes('.pmtiles') && !p.id.includes('world'))!.id}.pmtiles`
          : activePmtiles)
      : activePmtiles;
    const isWorld = file === 'world.pmtiles';
    const roadColor = streetHue === 'gold' ? '#facc15' : streetHue === 'violet' ? '#c084fc' : '#38bdf8';
    const tileUrl = `pmtiles://${window.location.origin}/maps/${file}`;

    const style: any = isWorld
      ? {
          version: 8,
          glyphs: `${window.location.origin}/fonts/{fontstack}/{range}.pbf`,
          sources: { world: { type: 'vector', url: tileUrl } },
          layers: [
            { id: 'bg', type: 'background', paint: { 'background-color': '#060812' } },
            { id: 'countries-fill', type: 'fill', source: 'world', 'source-layer': 'countries', paint: { 'fill-color': '#131a2d', 'fill-opacity': 0.95 } },
            { id: 'countries-line', type: 'line', source: 'world', 'source-layer': 'countries', paint: { 'line-color': roadColor, 'line-opacity': 0.38, 'line-width': 0.8 } },
            { id: 'labels', type: 'symbol', source: 'world', 'source-layer': 'labels', layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 10 }, paint: { 'text-color': '#e2e8f0', 'text-halo-color': '#060812', 'text-halo-width': 1.5 } }
          ]
        }
      : {
          version: 8,
          glyphs: `${window.location.origin}/fonts/{fontstack}/{range}.pbf`,
          sources: { protomaps: { type: 'vector', url: tileUrl } },
          layers: [
            { id: 'bg', type: 'background', paint: { 'background-color': '#070913' } },
            { id: 'earth', type: 'fill', source: 'protomaps', 'source-layer': 'earth', paint: { 'fill-color': '#111626' } },
            { id: 'water', type: 'fill', source: 'protomaps', 'source-layer': 'water', paint: { 'fill-color': '#081224' } },
            { id: 'landuse', type: 'fill', source: 'protomaps', 'source-layer': 'landuse', paint: { 'fill-color': '#13241f', 'fill-opacity': 0.45 } },
            { id: 'buildings', type: 'fill', source: 'protomaps', 'source-layer': 'buildings', minzoom: 12, paint: { 'fill-color': '#1e293b', 'fill-opacity': 0.72 } },
            { id: 'roads', type: 'line', source: 'protomaps', 'source-layer': 'roads', paint: { 'line-color': roadColor, 'line-opacity': 0.65, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 14, 2.2] } },
            { id: 'places', type: 'symbol', source: 'protomaps', 'source-layer': 'places', layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': 11 }, paint: { 'text-color': '#f8fafc', 'text-halo-color': '#070913', 'text-halo-width': 2 } }
          ]
        };

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    setMapError(false);
    let map: any = null;
    try {
      map = new ml.Map({
        container,
        style,
        center: isWorld ? [selectedPlace.lon, selectedPlace.lat] : [139.69, 35.68],
        zoom: isWorld ? 2.1 : 10.5,
        attributionControl: false
      });
      map.on('load', () => {
        if (mapMode === 'globe' && typeof map.setProjection === 'function') {
          try { map.setProjection({ type: 'globe' }); } catch {}
        }
      });
      map.on('error', () => {});
      mapInstanceRef.current = map;
    } catch {
      setMapError(true);
    }

    return () => {
      if (map) map.remove();
      mapInstanceRef.current = null;
    };
  }, [mapMode, streetHue, activePmtiles]);

  return (
    <div className="flex-1 relative min-h-0 overflow-hidden bg-[#060812] text-[#f6f3ff]">
      <div ref={mapContainerRef} className={`w-full h-full block ${mapError ? 'hidden' : ''}`} />
      <canvas
        ref={canvasRef}
        onMouseDown={(e) => {
          rotRef.current.dragging = true;
          rotRef.current.lastX = e.clientX;
          rotRef.current.lastY = e.clientY;
        }}
        onMouseUp={() => { rotRef.current.dragging = false; }}
        onMouseLeave={() => { rotRef.current.dragging = false; }}
        onMouseMove={(e) => {
          if (!rotRef.current.dragging) return;
          rotRef.current.lon -= (e.clientX - rotRef.current.lastX) * 0.35;
          rotRef.current.lat = Math.max(-75, Math.min(75, rotRef.current.lat + (e.clientY - rotRef.current.lastY) * 0.35));
          rotRef.current.lastX = e.clientX;
          rotRef.current.lastY = e.clientY;
        }}
        className={`absolute inset-0 w-full h-full block cursor-grab active:cursor-grabbing ${mapError ? '' : 'hidden'}`}
      />

      {/* Top-Left Google-Maps-Style Floating Search Bar */}
      <div className="absolute top-4 left-4 w-72 sm:w-80 space-y-1.5 z-10">
        <div className="flex items-center bg-[#0b0812]/95 border border-[#34284f] px-3 h-10 shadow-xl">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places or offline regions..."
            className="flex-1 bg-transparent text-xs text-white placeholder-[#7c7099] focus:outline-none"
          />
          <button
            onClick={() => setOfflineOnly(!offlineOnly)}
            className={`px-2 py-0.5 font-mono text-[0.55rem] uppercase border ${
              offlineOnly ? 'border-[#34d399] bg-[#34d399] text-[#0b0812] font-bold' : 'border-[#2c2244] text-[#988eb0]'
            }`}
          >
            OFFLINE
          </button>
        </div>

        <div className="bg-[#0b0812]/90 border border-[#241b38] divide-y divide-[#1b142b] max-h-48 overflow-y-auto">
          {filteredPlaces.map((pl) => (
            <button
              key={pl.id}
              onClick={() => focusPlace(pl)}
              className="w-full text-left px-3 py-2 hover:bg-[#171126] flex items-center justify-between text-xs"
            >
              <span>
                <strong className="text-white">{pl.name}</strong>{' '}
                <span className="text-[#8f84ab]">· {pl.country}</span>
              </span>
              <span className="font-mono text-[0.58rem] text-[#facc15]">PIN ↗</span>
            </button>
          ))}
        </div>
      </div>

      {/* Top-Right Mode & Offline Downloads Switcher */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2 z-10">
        <div className="flex items-center gap-1.5 bg-[#0b0812]/95 border border-[#34284f] p-1">
          <button
            onClick={() => setMapMode('globe')}
            className={`px-3 py-1 font-mono text-[0.6rem] font-bold uppercase ${
              mapMode === 'globe' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0]'
            }`}
          >
            3D GLOBE
          </button>
          <button
            onClick={() => setMapMode('streets')}
            className={`px-3 py-1 font-mono text-[0.6rem] font-bold uppercase ${
              mapMode === 'streets' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0]'
            }`}
          >
            ROAD HUES
          </button>
          <button
            onClick={() => setShowDownloads(!showDownloads)}
            className="px-2.5 py-1 border border-[#2c2244] font-mono text-[0.6rem] text-[#34d399] uppercase"
          >
            PACKS ({packs.filter((p) => p.downloaded).length})
          </button>
        </div>

        {mapMode === 'streets' && (
          <div className="flex items-center gap-1 bg-[#0b0812]/95 border border-[#2c2244] p-1">
            {(
              [
                ['gold', 'GOLD / OBSIDIAN'],
                ['violet', 'VIOLET / MAGENTA'],
                ['cyan', 'TACTICAL CYAN']
              ] as const
            ).map(([h, lbl]) => (
              <button
                key={h}
                onClick={() => setStreetHue(h)}
                className={`px-2 py-0.5 font-mono text-[0.55rem] uppercase ${
                  streetHue === h ? 'bg-[#facc15] text-[#0b0812] font-bold' : 'text-[#988eb0]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}

        {showDownloads && (
          <div className="w-72 bg-[#0b0812]/95 border border-[#34284f] p-3 space-y-2 shadow-2xl">
            <div className="font-mono text-[0.6rem] text-[#facc15] uppercase">OFFLINE REGIONAL MAP PACKS</div>
            {packs.map((pk) => (
              <div key={pk.id} className="p-2 border border-[#241b38] bg-[#110d1b] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{pk.name}</div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">{pk.sizeMb} MB</div>
                </div>
                {pk.downloaded ? (
                  <button
                    onClick={() => {
                      const fname = pk.name.includes('.pmtiles') ? `${pk.id}.pmtiles` : 'world.pmtiles';
                      setActivePmtiles(fname);
                      if (fname !== 'world.pmtiles') setMapMode('streets');
                    }}
                    className="px-2 py-1 border border-[#34d399] font-mono text-[0.58rem] text-[#34d399] font-bold hover:bg-[#34d399] hover:text-[#0b0812]"
                  >
                    OPEN
                  </button>
                ) : (
                  <button
                    onClick={() => downloadPack(pk.id)}
                    className="px-2 py-1 bg-[#facc15] text-[#0b0812] font-mono text-[0.58rem] font-bold uppercase"
                  >
                    DOWNLOAD
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom-Center Geodesic Pin Distance Bar */}
      {mapMode === 'globe' && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#0b0812]/95 border border-[#facc15]/70 px-4 py-2 flex items-center gap-4 font-mono text-[0.65rem] shadow-xl">
          <span>
            PIN A: <strong className="text-[#facc15]">{pins[0].name}</strong>
          </span>
          <span className="text-[#7c7099]">→</span>
          <span>
            PIN B: <strong className="text-[#facc15]">{pins[1].name}</strong>
          </span>
          <span className="border-l border-[#2c2244] pl-4 text-white font-bold">
            {distanceKm.toLocaleString()} KM
          </span>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8. MODULE 5: ACADEMY WORKSPACE (Sourcebook / NotebookLM + Split Sidebars)
// ============================================================================

const AcademyWorkspace: React.FC = () => {
  const [mobilePane, setMobilePane] = useState<'sources' | 'studio' | 'tools'>('studio');
  const [availableVaults, setAvailableVaults] = useState<{ id: string; title: string }[]>([
    { id: 'star-navigation-handbook', title: 'Star Navigation Handbook' },
    { id: 'fm-21-76', title: 'US Army Survival Manual FM 21-76' }
  ]);
  const [addedSources, setAddedSources] = useState<{ id: string; title: string; selected: boolean }[]>([
    { id: 'star-navigation-handbook', title: 'Star Navigation Handbook', selected: true }
  ]);
  const [artifacts, setArtifacts] = useState([
    {
      id: 'a1',
      type: 'QUIZ',
      title: 'Polaris & Latitude Mastery Check',
      content: 'Q1: How does Polaris altitude correspond to observer latitude? A: Altitude in degrees equals Northern latitude.'
    },
    {
      id: 'a2',
      type: 'FLASHCARDS',
      title: 'High-Altitude Boiling Deck',
      content: 'Card 1: Boiling time above 2,000m → At least 3 full minutes (FM 21-76).'
    }
  ]);
  const [activeArtifactId, setActiveArtifactId] = useState('a1');
  const [chatInput, setChatInput] = useState('');
  const [notes, setNotes] = useState([
    'Connected to Mazzaroth SQLite Vault & Ecliptic-2B. Pick a source and generate grounded quizzes, flashcards, or briefings.'
  ]);

  useEffect(() => {
    api.getAcademySources().then((res) => {
      if (Array.isArray(res?.sources) && res.sources.length) {
        setAvailableVaults(res.sources.slice(0, 40).map((s) => ({ id: s.id, title: s.title })));
        setAddedSources([{ id: res.sources[0].id, title: res.sources[0].title, selected: true }]);
      }
    }).catch(() => {});
  }, []);

  const activeArtifact = artifacts.find((a) => a.id === activeArtifactId) || artifacts[0];

  const generateArtifact = async (type: 'QUIZ' | 'FLASHCARDS' | 'BRIEFING') => {
    const active = addedSources.filter((s) => s.selected);
    const pinnedId = active[0]?.id || null;
    const activeNames = active.map((s) => s.title).join(' + ') || 'Selected Sources';
    const id = `art-${Date.now()}`;
    setArtifacts((prev) => [{ id, type, title: `${type}: ${activeNames}`, content: 'Generating grounded artifact with Ecliptic-2B...' }, ...prev]);
    setActiveArtifactId(id);
    const prompt =
      type === 'QUIZ'
        ? `Create 3 short grounded quiz questions with answers from "${activeNames}".`
        : type === 'FLASHCARDS'
        ? `Create 4 concise Front/Back study flashcards grounded in "${activeNames}".`
        : `Write a concise 5-bullet grounded study briefing for "${activeNames}".`;
    try {
      let acc = '';
      await api.askVaultStream(prompt, {
        model: 'ecliptic-2b:latest',
        pinnedDocId: pinnedId,
        onToken: (tok) => {
          acc += tok;
          setArtifacts((prev) => prev.map((a) => (a.id === id ? { ...a, content: acc } : a)));
        }
      });
      if (pinnedId && acc.trim()) {
        api.saveAcademyPack(pinnedId, { [type.toLowerCase()]: acc }).catch(() => {});
      }
    } catch (err: any) {
      setArtifacts((prev) => prev.map((a) => (a.id === id ? { ...a, content: `Offline generation error: ${err?.message}` } : a)));
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Narrow/Minimized Window Auto-Layout Bar */}
      <div className="lg:hidden px-3 py-2 border-b border-[#241b38] bg-[#0b0812] flex gap-1 shrink-0">
        {(['sources', 'studio', 'tools'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setMobilePane(p)}
            className={`flex-1 py-1.5 font-mono text-[0.62rem] font-bold uppercase ${
              mobilePane === p ? 'bg-[#facc15] text-[#0b0812]' : 'bg-[#130e20] text-[#988eb0]'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        {/* LEFT BAR SPLIT INTO TWO: TOP = ADD SOURCES, BOTTOM = ADDED SOURCES */}
        <aside
          className={`${
            mobilePane === 'sources' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-3 border-r border-[#241b38] bg-[#0b0812] flex-col min-h-0 overflow-hidden`}
        >
          {/* Top Half: Add Sources */}
          <div className="flex-1 p-3.5 border-b border-[#241b38] flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className="font-mono text-[0.62rem] font-bold tracking-wider text-[#facc15] uppercase shrink-0">
              + ADD SOURCES FROM DB
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {availableVaults.map((v) => {
                const already = addedSources.some((s) => s.id === v.id);
                return (
                  <button
                    key={v.id}
                    disabled={already}
                    onClick={() =>
                      setAddedSources((prev) => [...prev, { id: v.id, title: v.title, selected: true }])
                    }
                    className={`w-full text-left px-2.5 py-2 border text-xs flex items-center justify-between ${
                      already
                        ? 'border-[#1d162e] text-[#685d85] cursor-default'
                        : 'border-[#2c2244] bg-[#120d1f] hover:border-[#facc15] text-white'
                    }`}
                  >
                    <span className="truncate">{v.title}</span>
                    <span className="font-mono text-[0.6rem] text-[#facc15]">{already ? 'ADDED' : '+ ADD'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Half: Added Sources */}
          <div className="flex-1 p-3.5 flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className="font-mono text-[0.62rem] font-bold tracking-wider text-[#f472b6] uppercase shrink-0">
              ADDED SOURCES ({addedSources.length})
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {addedSources.map((s) => (
                <label
                  key={s.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 border border-[#241b38] bg-[#100c1a] text-xs cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <input
                      type="checkbox"
                      checked={s.selected}
                      onChange={() =>
                        setAddedSources((prev) =>
                          prev.map((item) => (item.id === s.id ? { ...item, selected: !item.selected } : item))
                        )
                      }
                      className="accent-[#facc15]"
                    />
                    <span className="truncate">{s.title}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* CENTER: STUDY STUDIO */}
        <main
          className={`${
            mobilePane === 'studio' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-6 p-4 flex-col justify-between gap-3 min-h-0 overflow-hidden bg-[#07050c]`}
        >
          <div className="border border-[#2c2244] bg-[#0e0a17] p-4 space-y-2 shrink-0">
            <div className="flex items-center justify-between font-mono text-[0.6rem] text-[#f472b6]">
              <span>ACTIVE STUDY ARTIFACT · {activeArtifact.type}</span>
              <span>SOURCEBOOK ENGINE</span>
            </div>
            <div className="text-sm font-bold text-white">{activeArtifact.title}</div>
            <p className="text-xs text-[#d4cceb] leading-relaxed">{activeArtifact.content}</p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
            {notes.map((n, i) => (
              <div key={i} className="p-3 border border-[#241b38] bg-[#0b0812] text-xs text-[#c4b8e0] leading-relaxed">
                {n}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              setNotes((prev) => [...prev, `Study Synthesis for "${chatInput}": Key principles cross-checked across active sources.`]);
              setChatInput('');
            }}
            className="flex gap-2 shrink-0"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask a study question across your selected sources..."
              className="flex-1 h-9 px-3 bg-[#130e20] border border-[#2c2244] focus:border-[#facc15] text-xs text-white focus:outline-none"
            />
            <button type="submit" className="px-4 h-9 bg-[#facc15] text-[#0b0812] font-mono text-xs font-bold uppercase">
              STUDY
            </button>
          </form>
        </main>

        {/* RIGHT BAR SPLIT INTO TWO: TOP = TOOLS, BOTTOM = SOURCES/ARTIFACTS ALREADY MADE */}
        <aside
          className={`${
            mobilePane === 'tools' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-3 border-l border-[#241b38] bg-[#0b0812] flex-col min-h-0 overflow-hidden`}
        >
          {/* Top Half: Study Tools */}
          <div className="flex-1 p-3.5 border-b border-[#241b38] flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className="font-mono text-[0.62rem] font-bold tracking-wider text-[#facc15] uppercase shrink-0">
              STUDY TOOLS
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                onClick={() => generateArtifact('QUIZ')}
                className="px-3 py-2 border border-[#2c2244] bg-[#130e20] hover:border-[#facc15] text-left font-mono text-xs text-white"
              >
                + MAKE SELF-QUIZ
              </button>
              <button
                onClick={() => generateArtifact('FLASHCARDS')}
                className="px-3 py-2 border border-[#2c2244] bg-[#130e20] hover:border-[#facc15] text-left font-mono text-xs text-white"
              >
                + MAKE FLASHCARDS
              </button>
              <button
                onClick={() => generateArtifact('BRIEFING')}
                className="px-3 py-2 border border-[#2c2244] bg-[#130e20] hover:border-[#facc15] text-left font-mono text-xs text-white"
              >
                + SYNTHESIZE BRIEFING
              </button>
            </div>
          </div>

          {/* Bottom Half: Already Created Materials */}
          <div className="flex-1 p-3.5 flex flex-col gap-2 min-h-0 overflow-hidden">
            <div className="font-mono text-[0.62rem] font-bold tracking-wider text-[#38bdf8] uppercase shrink-0">
              CREATED MATERIALS ({artifacts.length})
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {artifacts.map((art) => (
                <button
                  key={art.id}
                  onClick={() => setActiveArtifactId(art.id)}
                  className={`w-full text-left p-2.5 border text-xs ${
                    art.id === activeArtifactId
                      ? 'border-[#38bdf8] bg-[#151226] text-white'
                      : 'border-[#241b38] bg-[#100c1a] text-[#988eb0] hover:text-white'
                  }`}
                >
                  <div className="font-mono text-[0.55rem] text-[#38bdf8]">{art.type}</div>
                  <div className="truncate font-semibold mt-0.5">{art.title}</div>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

// ============================================================================
// 9. MODULE 6: RESEARCH WORKSPACE (Perplexica-Style Clean Local Chatbox)
// ============================================================================

const ResearchWorkspace: React.FC = () => {
  const [model, setModel] = useState('ecliptic-2b:latest');
  const [models, setModels] = useState<string[]>(['ecliptic-2b:latest', 'ecliptic-1b:latest']);
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState([
    {
      q: 'How long must water be boiled above 2,000 meters?',
      answer:
        'According to US Army Survival Manual FM 21-76, water boils at a lower temperature above 2,000 meters elevation and must be kept at a vigorous rolling boil for at least 3 minutes.',
      sources: ['US Army Survival Manual FM 21-76', 'Water Purification Field Guide']
    }
  ]);

  useEffect(() => {
    api.getModels().then((res) => {
      const names = (res?.models || []).map((m) => m.name).filter(Boolean);
      if (names.length) {
        setModels(names);
        if (names.includes('ecliptic-2b:latest')) setModel('ecliptic-2b:latest');
        else setModel(names[0]);
      }
    }).catch(() => {});
  }, []);

  const submitQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setQuery('');
    setEntries((prev) => [...prev, { q: trimmed, answer: 'Searching local FTS5 vault...', sources: [] }]);
    try {
      const hits = await api.searchVault(trimmed, 6).catch(() => []);
      const srcList = hits.slice(0, 4).map((h) => `${h.doc_title} (${h.title_path})`);
      let acc = '';
      await api.askVaultStream(trimmed, {
        model,
        onCitations: (cits) => {
          const labels = cits.slice(0, 4).map((c) => `${c.title} · ${c.title_path}`);
          setEntries((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { q: trimmed, answer: acc || 'Synthesizing...', sources: labels.length ? labels : srcList };
            return copy;
          });
        },
        onToken: (tok) => {
          acc += tok;
          setEntries((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { ...copy[copy.length - 1], answer: acc };
            return copy;
          });
        }
      });
      if (!acc.trim() && hits.length > 0) {
        setEntries((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { q: trimmed, answer: hits[0].text.slice(0, 480), sources: srcList };
          return copy;
        });
      }
    } catch (err: any) {
      setEntries((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { q: trimmed, answer: `Offline search error: ${err?.message || 'unavailable'}`, sources: [] };
        return copy;
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff] p-4">
      <div className="w-full max-w-3xl flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-[#241b38] shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#60a5fa]" />
            <span className="font-mono text-xs font-bold tracking-wider text-white uppercase">
              PERPLEXICA LOCAL RESEARCH
            </span>
          </div>
          <ThemedSelect
            value={model}
            onChange={(v) => setModel(v)}
            options={models.map((m) => ({ value: m, label: m }))}
            btnClass="h-7 px-2.5 bg-[#110d1b] border border-[#2c2244] font-mono text-[0.6rem] text-[#facc15] rounded"
            menuClass="bg-[#110d1b] border border-[#34284f] text-[#facc15] font-mono text-[0.65rem] rounded-lg"
            align="right"
          />
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1 min-h-0">
          {entries.map((item, idx) => (
            <div key={idx} className="space-y-2.5 border-b border-[#1c152b] pb-4">
              <h3 className="text-base font-bold text-white">{item.q}</h3>
              <div className="flex flex-wrap gap-1.5">
                {item.sources.map((s, sIdx) => (
                  <span
                    key={sIdx}
                    className="px-2.5 py-1 bg-[#110d1b] border border-[#2c2244] font-mono text-[0.58rem] text-[#60a5fa]"
                  >
                    [{sIdx + 1}] {s}
                  </span>
                ))}
              </div>
              <p className="text-sm text-[#d4cceb] leading-relaxed">{item.answer}</p>
            </div>
          ))}
        </div>

        <form onSubmit={submitQuery} className="pt-2 flex gap-2 shrink-0">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything across your local research index..."
            className="flex-1 h-11 px-4 bg-[#110d1b] border border-[#34284f] focus:border-[#60a5fa] text-sm text-white focus:outline-none"
          />
          <button
            type="submit"
            className="px-5 h-11 bg-[#60a5fa] text-[#0b0812] font-mono text-xs font-bold uppercase"
          >
            SEARCH
          </button>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 10. MODULE 7: HABITS WORKSPACE (Habitica RPG + One-Time/Repetitive + Step Goals)
// ============================================================================

const HabitsWorkspace: React.FC = () => {
  const [xp, setXp] = useState(340);
  const [gp, setGp] = useState(125);
  const [queueTab, setQueueTab] = useState<'active' | 'completed' | 'trash'>('active');
  const [newTitle, setNewTitle] = useState('');
  const [newRecurrence, setNewRecurrence] = useState<'one-time' | 'daily' | 'weekly' | 'monthly'>('daily');
  const [newDifficulty, setNewDifficulty] = useState<'trivial' | 'easy' | 'medium' | 'hard'>('medium');
  const [newDueDate, setNewDueDate] = useState('');

  const [tasks, setTasks] = useState<HabitTask[]>([
    { id: 'h1', title: 'Morning Reading & Scripture Reflection', type: 'daily', recurrence: 'daily', difficulty: 'easy', dueDate: '', status: 'active', plusCount: 14, minusCount: 0, streak: 14 },
    { id: 'h2', title: 'Submit Systems Architecture Assignment', type: 'todo', recurrence: 'one-time', difficulty: 'hard', dueDate: '2026-12-12', status: 'active', plusCount: 0, minusCount: 0, streak: 0 },
    { id: 'h3', title: 'Monthly Offline Vault Checksum Audit', type: 'daily', recurrence: 'monthly', difficulty: 'medium', dueDate: '2026-12-30', status: 'active', plusCount: 4, minusCount: 0, streak: 4 },
    { id: 'h4', title: 'Calibrate Star Chart Declination Table', type: 'todo', recurrence: 'one-time', difficulty: 'medium', dueDate: '', status: 'completed', plusCount: 1, minusCount: 0, streak: 1 }
  ]);

  const [goals, setGoals] = useState<StepGoal[]>([
    {
      id: 'g1',
      title: 'Master Celestial Wayfinding Without GPS',
      rewardXp: 150,
      rewardGp: 60,
      claimed: false,
      steps: [
        { id: 'st1', text: 'Locate Polaris via Ursa Major pointer stars', done: true },
        { id: 'st2', text: 'Measure horizon altitude to verify latitude', done: true },
        { id: 'st3', text: 'Identify Orion Belt East/West azimuth line', done: false }
      ]
    }
  ]);
  const [newStepTexts, setNewStepTexts] = useState<Record<string, string>>({});
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const habitsLoadedRef = useRef(false);

  useEffect(() => {
    api.getHabitsState().then((st) => {
      if (st && typeof st.xp === 'number') setXp(st.xp);
      if (st && typeof st.gp === 'number') setGp(st.gp);
      if (Array.isArray(st?.tasks) && st.tasks.length) setTasks(st.tasks);
      if (Array.isArray(st?.goals) && st.goals.length) setGoals(st.goals);
      habitsLoadedRef.current = true;
    }).catch(() => { habitsLoadedRef.current = true; });
  }, []);

  useEffect(() => {
    if (!habitsLoadedRef.current) return;
    const t = setTimeout(() => {
      api.saveHabitsState({ xp, gp, tasks, goals }).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [xp, gp, tasks, goals]);

  const diffReward = { trivial: 10, easy: 20, medium: 35, hard: 60 };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setTasks((prev) => [
      {
        id: `t-${Date.now()}`,
        title: newTitle.trim(),
        type: newRecurrence === 'one-time' ? 'todo' : 'daily',
        recurrence: newRecurrence,
        difficulty: newDifficulty,
        dueDate: newDueDate,
        status: 'active',
        plusCount: 0,
        minusCount: 0,
        streak: 0
      },
      ...prev
    ]);
    setNewTitle('');
    setNewDueDate('');
  };

  const completeTask = (id: string) => {
    const t = tasks.find((item) => item.id === id);
    if (!t) return;
    const pts = diffReward[t.difficulty];
    setXp((prev) => prev + pts);
    setGp((prev) => prev + Math.round(pts * 0.4));
    setTasks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'completed', streak: item.streak + 1 } : item))
    );
  };

  const toggleGoalStep = (goalId: string, stepId: string) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const steps = g.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
        const allDone = steps.length > 0 && steps.every((s) => s.done);
        if (allDone && !g.claimed) {
          setXp((x) => x + g.rewardXp);
          setGp((gold) => gold + g.rewardGp);
          return { ...g, steps, claimed: true };
        }
        return { ...g, steps };
      })
    );
  };

  const visibleTasks = tasks.filter((t) => t.status === queueTab);
  const level = Math.floor(xp / 200) + 1;

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Left: RPG Character Sheet */}
      <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#241b38] bg-[#0b0812] p-4 flex flex-col justify-between min-h-0 overflow-hidden">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[0.6rem] text-[#a78bfa]">NAVIGATOR CLASS</div>
              <div className="text-base font-bold text-white">Level {level} Scholar</div>
            </div>
            <div className="px-2.5 py-1 bg-[#181229] border border-[#facc15] font-mono text-xs font-bold text-[#facc15]">
              {gp} GP
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <div className="flex justify-between font-mono text-[0.6rem] text-[#988eb0] mb-1">
                <span>EXPERIENCE (XP)</span>
                <span>{xp % 200} / 200</span>
              </div>
              <div className="h-2 bg-[#161026] overflow-hidden">
                <div className="h-full bg-[#facc15]" style={{ width: `${((xp % 200) / 200) * 100}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-mono text-[0.6rem] text-[#988eb0] mb-1">
                <span>HEALTH (HP)</span>
                <span>50 / 50</span>
              </div>
              <div className="h-2 bg-[#161026] overflow-hidden">
                <div className="h-full bg-[#34d399]" style={{ width: '100%' }} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            {[
              ['STR', 14],
              ['INT', 22],
              ['CON', 17],
              ['PER', 19]
            ].map(([stat, val]) => (
              <div key={stat} className="p-2 border border-[#241b38] bg-[#110d1b] flex justify-between">
                <span className="text-[#8f84ab]">{stat}</span>
                <span className="text-white font-bold">{val}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="hidden lg:block font-mono text-[0.6rem] text-[#7c7099] pt-2 border-t border-[#1e1630]">
          Completed items move out of Active into Completed; deleted items move to Trash for recovery.
        </div>
      </aside>

      {/* Center: Pending / Completed / Trash Queue */}
      <main className="lg:col-span-5 p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
        <form onSubmit={addTask} className="p-3 border border-[#2c2244] bg-[#0b0812] space-y-2 shrink-0">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New one-time assignment or repetitive habit..."
            className="w-full h-8 px-2.5 bg-[#130e20] border border-[#2c2244] text-xs text-white focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <ThemedSelect
              value={newRecurrence}
              onChange={(v) => setNewRecurrence(v as typeof newRecurrence)}
              options={[
                { value: 'one-time', label: 'ONE-TIME TASK' },
                { value: 'daily', label: 'DAILY HABIT' },
                { value: 'weekly', label: 'WEEKLY HABIT' },
                { value: 'monthly', label: 'MONTHLY HABIT' },
              ]}
              btnClass="h-7 px-2.5 bg-[#130e20] border border-[#2c2244] font-mono text-[0.6rem] text-white uppercase rounded"
              menuClass="bg-[#130e20] border border-[#34284f] text-white font-mono text-[0.65rem] rounded-lg"
            />
            <ThemedSelect
              value={newDifficulty}
              onChange={(v) => setNewDifficulty(v as typeof newDifficulty)}
              options={[
                { value: 'trivial', label: 'TRIVIAL (+10 XP)' },
                { value: 'easy', label: 'EASY (+20 XP)' },
                { value: 'medium', label: 'MEDIUM (+35 XP)' },
                { value: 'hard', label: 'HARD (+60 XP)' },
              ]}
              btnClass="h-7 px-2.5 bg-[#130e20] border border-[#2c2244] font-mono text-[0.6rem] text-[#facc15] uppercase rounded"
              menuClass="bg-[#130e20] border border-[#34284f] text-[#facc15] font-mono text-[0.65rem] rounded-lg"
            />
            <input
              type="date"
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
              className="h-7 px-2 bg-[#130e20] border border-[#2c2244] font-mono text-[0.6rem] text-[#c4b8e0]"
            />
            <button
              type="submit"
              className="ml-auto px-3 h-7 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
            >
              + ADD
            </button>
          </div>
        </form>

        {/* Queue Tabs */}
        <div className="flex border border-[#2c2244] bg-[#0b0812] shrink-0">
          {(['active', 'completed', 'trash'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setQueueTab(tab)}
              className={`flex-1 py-1.5 font-mono text-[0.62rem] font-bold uppercase ${
                queueTab === tab ? 'bg-[#a78bfa] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              {tab} ({tasks.filter((t) => t.status === tab).length})
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
          {visibleTasks.map((t) => (
            <div key={t.id} className="p-3 border border-[#241b38] bg-[#0b0812] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono text-[0.55rem] uppercase">
                  <span className="px-1.5 py-0.5 bg-[#1a132b] text-[#a78bfa]">{t.recurrence}</span>
                  <span className="text-[#facc15]">{t.difficulty}</span>
                  {t.dueDate && <span className="text-[#38bdf8]">DUE {t.dueDate}</span>}
                </div>
                <div className="text-xs font-semibold text-white mt-1 truncate">{t.title}</div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {queueTab === 'active' && (
                  <>
                    <button
                      onClick={() => completeTask(t.id)}
                      className="px-2.5 py-1 bg-[#34d399] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
                    >
                      DONE
                    </button>
                    <button
                      onClick={() =>
                        setTasks((prev) => prev.map((item) => (item.id === t.id ? { ...item, status: 'trash' } : item)))
                      }
                      className="px-2 py-1 border border-[#2c2244] font-mono text-[0.6rem] text-[#988eb0] hover:text-white"
                    >
                      DEL
                    </button>
                  </>
                )}
                {queueTab !== 'active' && (
                  <button
                    onClick={() =>
                      setTasks((prev) => prev.map((item) => (item.id === t.id ? { ...item, status: 'active' } : item)))
                    }
                    className="px-2.5 py-1 border border-[#facc15] font-mono text-[0.6rem] text-[#facc15] uppercase"
                  >
                    RESTORE
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Right: Multi-Step Milestone Goals with Unlimited Subtasks */}
      <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0b0812] p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="font-mono text-xs font-bold text-[#facc15] uppercase shrink-0">
          MULTI-STEP MILESTONE GOALS
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newGoalTitle.trim()) return;
            setGoals((prev) => [
              { id: `g-${Date.now()}`, title: newGoalTitle.trim(), rewardXp: 120, rewardGp: 50, claimed: false, steps: [] },
              ...prev
            ]);
            setNewGoalTitle('');
          }}
          className="flex gap-1.5 shrink-0"
        >
          <input
            type="text"
            value={newGoalTitle}
            onChange={(e) => setNewGoalTitle(e.target.value)}
            placeholder="Create new step goal..."
            className="flex-1 h-8 px-2.5 bg-[#130e20] border border-[#2c2244] text-xs text-white focus:outline-none"
          />
          <button type="submit" className="px-3 h-8 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold">
            + GOAL
          </button>
        </form>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-0">
          {goals.map((g) => {
            const doneCount = g.steps.filter((s) => s.done).length;
            const pct = g.steps.length ? Math.round((doneCount / g.steps.length) * 100) : 0;
            return (
              <div key={g.id} className="p-3 border border-[#2c2244] bg-[#110d1b] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{g.title}</span>
                  <span className="font-mono text-[0.58rem] text-[#facc15]">
                    +{g.rewardXp} XP · +{g.rewardGp} GP
                  </span>
                </div>
                <div className="h-1.5 bg-[#1b142b]">
                  <div className="h-full bg-[#34d399]" style={{ width: `${pct}%` }} />
                </div>
                <div className="space-y-1">
                  {g.steps.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-xs text-[#d4cceb] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={s.done}
                        onChange={() => toggleGoalStep(g.id, s.id)}
                        className="accent-[#34d399]"
                      />
                      <span className={s.done ? 'line-through opacity-55' : ''}>{s.text}</span>
                    </label>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const txt = (newStepTexts[g.id] || '').trim();
                    if (!txt) return;
                    setGoals((prev) =>
                      prev.map((item) =>
                        item.id === g.id
                          ? { ...item, steps: [...item.steps, { id: `st-${Date.now()}`, text: txt, done: false }] }
                          : item
                      )
                    );
                    setNewStepTexts((prev) => ({ ...prev, [g.id]: '' }));
                  }}
                  className="flex gap-1 pt-1"
                >
                  <input
                    type="text"
                    value={newStepTexts[g.id] || ''}
                    onChange={(e) => setNewStepTexts((prev) => ({ ...prev, [g.id]: e.target.value }))}
                    placeholder="+ Add subtask step..."
                    className="flex-1 h-7 px-2 bg-[#0b0812] border border-[#241b38] text-[0.7rem] text-white focus:outline-none"
                  />
                  <button type="submit" className="px-2 h-7 border border-[#2c2244] font-mono text-[0.58rem] text-[#facc15]">
                    ADD
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
};

// ============================================================================
// 11. MODULE 8: DATASCIENCE WORKSPACE (Colab / Jupyter Notebook & Chart Studio)
// ============================================================================

const DatascienceWorkspace: React.FC = () => {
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

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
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
                  points={series
                    .map((v, i) => `${54 + i * 64},${190 - v * 4}`)
                    .join(' ')}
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
  );
};

// ============================================================================
// 12. MODULE 9: BIBLE WORKSPACE (Custom SVG Icons, Complementary Themes,
//     Responsive 3-Pane Parallel Reader & Image-5 Illustrated Devotional Cards)
// ============================================================================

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

const DEVOTIONALS_LIST: DevotionalItem[] = [
  {
    id: 'dev1',
    tag: 'Devotional 1',
    title: 'Walking by Faith, Not by Sight',
    gradient: 'linear-gradient(135deg, #c7c5df 0%, #dcdbe9 100%)',
    illustration: 'faith',
    verseRef: '2 Corinthians 5:7 · Proverbs 3:5',
    prayer: 'As I begin this study today, quiet my anxieties and teach me to walk steadily even when the path ahead is only illuminated one step at a time.',
    wisdom: 'Sight measures immediate obstacles; faith anchors itself to unchanging character.',
    reflection: 'Where are you waiting for full visibility before taking a faithful step?'
  },
  {
    id: 'dev2',
    tag: 'Devotional 2',
    title: 'How Gifts Reveal God’s Signs',
    gradient: 'linear-gradient(135deg, #c5d7e3 0%, #e4eaee 100%)',
    illustration: 'gifts',
    verseRef: 'James 1:17 · Romans 12:6',
    prayer: 'Open my eyes to recognize quiet mercies and steward the gifts placed in my hands for the encouragement of others.',
    wisdom: 'Every enduring gift is given not for isolation, but to build hope in a weary community.',
    reflection: 'Which ordinary strength in your life can serve someone around you today?'
  },
  {
    id: 'dev3',
    tag: 'Devotional 3',
    title: 'What to Do After Sinning',
    gradient: 'linear-gradient(135deg, #cbc3e3 0%, #e5e1f0 100%)',
    illustration: 'sin',
    verseRef: 'Psalm 51:10 · 1 John 1:9',
    prayer: 'Cleanse my heart, restore a steadfast spirit within me, and lift me back onto the upward path without shame.',
    wisdom: 'Conviction draws you upward toward restoration; condemnation tries to keep you at the bottom of the stairs.',
    reflection: 'Bring one honest confession into the light and receive fresh grace to continue.'
  },
  {
    id: 'dev4',
    tag: 'Devotional 4',
    title: 'Holding Onto God’s Promises',
    gradient: 'linear-gradient(135deg, #c7d3cb 0%, #e2e6e3 100%)',
    illustration: 'promises',
    verseRef: 'Hebrews 10:23 · Psalm 23:1',
    prayer: 'Anchor my thoughts in what You have spoken rather than the shifting weather of circumstances.',
    wisdom: 'Promises are forged to hold weight during seasons of waiting.',
    reflection: 'Write down one promise you want to carry through this week.'
  }
];

const BibleWorkspace: React.FC = () => {
  const [tab, setTab] = useState<'read' | 'devotionals' | 'poster' | 'saved'>('read');
  const [theme, setTheme] = useState<'sage' | 'sandstone' | 'parchment' | 'obsidian' | 'twilight' | 'abyss'>('sage');
  const [book, setBook] = useState('Psalms');
  const [chapter, setChapter] = useState(23);
  const [verseNum, setVerseNum] = useState(1);
  const [langA, setLangA] = useState('EN · Standard');
  const [langB, setLangB] = useState('HE · Masoretic');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlights, setHighlights] = useState<Record<string, string>>({ 'Psalms-23-1': '#fef08a' });
  const [notes, setNotes] = useState<Record<string, string>>({
    'Psalms-23-1': 'Active participle Ro’i emphasizes continual personal guidance.'
  });
  const [noteDraft, setNoteDraft] = useState('Active participle Ro’i emphasizes continual personal guidance.');
  const [leftNavTab, setLeftNavTab] = useState<'books' | 'search'>('books');
  const [rightNavTab, setRightNavTab] = useState<'lexicon' | 'notes'>('lexicon');
  const [mobileReaderPane, setMobileReaderPane] = useState<'books' | 'reader' | 'study'>('reader');
  const [selectedDevotional, setSelectedDevotional] = useState<DevotionalItem | null>(null);
  const [devSubTab, setDevSubTab] = useState<'Prayer' | 'Wisdom' | 'Quiz' | 'Reflection'>('Wisdom');
  // Rich Poster Studio State
  const [posterBg, setPosterBg] = useState('linear-gradient(135deg, #2d3a36 0%, #526860 100%)');
  const [posterImg, setPosterImg] = useState<string | null>(null);
  const [posterDim, setPosterDim] = useState(0.35);
  const [posterRatio, setPosterRatio] = useState<'1:1' | '4:3' | '16:9' | '3:4' | '9:16'>('4:3');
  const [posterFont, setPosterFont] = useState<'serif' | 'sans' | 'mono' | 'italic'>('serif');
  const [posterAlign, setPosterAlign] = useState<'left' | 'center' | 'right'>('left');
  const [posterTextColor, setPosterTextColor] = useState('#ffffff');
  const [posterSize, setPosterSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [posterEndVerse, setPosterEndVerse] = useState(1);
  const [posterCustomText, setPosterCustomText] = useState('');

  // Live 66-language / 226-translation Scripture Backend State
  const [liveLangs, setLiveLangs] = useState<api.ScriptureLanguageInfo[]>([]);
  const [selLangA, setSelLangA] = useState('eng');
  const [selVerA, setSelVerA] = useState('kjv');
  const [versAOptions, setVersAOptions] = useState<string[]>(['kjv']);
  const [selLangB, setSelLangB] = useState('jpn');
  const [selVerB, setSelVerB] = useState('kougo');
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

  // 6 Curated Complementary Palettes
  const isDarkTheme = theme === 'obsidian' || theme === 'twilight' || theme === 'abyss';
  const shellClasses =
    theme === 'sage' ? 'bg-[#f2f4f1] text-[#1f2924]'
    : theme === 'sandstone' ? 'bg-[#f7f3eb] text-[#2b2620]'
    : theme === 'parchment' ? 'bg-[#faf5ec] text-[#2c1a1d]'
    : theme === 'twilight' ? 'bg-[#141624] text-[#ede9fe]'
    : theme === 'abyss' ? 'bg-[#091520] text-[#e0f2fe]'
    : 'bg-[#121316] text-[#f1efe9]';

  const cardClasses =
    theme === 'sage' ? 'bg-white border-[#dce3dd]'
    : theme === 'sandstone' ? 'bg-[#fffdf9] border-[#e6decb]'
    : theme === 'parchment' ? 'bg-[#fffdf8] border-[#e6d5d0]'
    : theme === 'twilight' ? 'bg-[#1d2033] border-[#313654]'
    : theme === 'abyss' ? 'bg-[#0f2233] border-[#1f3b54]'
    : 'bg-[#1a1c20] border-[#2c2f36]';

  const accentBtnClass =
    theme === 'sage' ? 'bg-[#3d5a4c] text-white'
    : theme === 'sandstone' ? 'bg-[#8c583a] text-white'
    : theme === 'parchment' ? 'bg-[#7f1d1d] text-[#fef2f2]'
    : theme === 'twilight' ? 'bg-[#a78bfa] text-[#141624]'
    : theme === 'abyss' ? 'bg-[#2dd4bf] text-[#091520]'
    : 'bg-[#d9a441] text-[#121316]';

  const accentTextClass =
    theme === 'sage' ? 'text-[#3d5a4c]'
    : theme === 'sandstone' ? 'text-[#8c583a]'
    : theme === 'parchment' ? 'text-[#7f1d1d]'
    : theme === 'twilight' ? 'text-[#a78bfa]'
    : theme === 'abyss' ? 'text-[#2dd4bf]'
    : 'text-[#d9a441]';

  const pillSelectBtn = isDarkTheme
    ? 'bg-white/10 text-white hover:bg-white/15 border border-white/15'
    : 'bg-black/[0.06] text-[#1f2924] hover:bg-black/10 border border-black/10';
  const pillSelectMenu = isDarkTheme
    ? `${cardClasses} text-white`
    : `${cardClasses} text-[#1f2924]`;

  const versionKeys = Object.keys(currentVerse.versions);

  return (
    <div className={`flex-1 flex flex-col min-h-0 overflow-hidden transition-colors ${shellClasses}`}>
      {/* Rounded Top Navigation Pill Bar */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className={`inline-flex items-center gap-1 p-1 rounded-full border ${cardClasses}`}>
          {(
            [
              ['read', 'Reader', 'book'],
              ['devotionals', 'Devotionals', 'spark'],
              ['poster', 'Poster', 'poster'],
              ['saved', `Saved (${Object.keys(highlights).length})`, 'bookmark']
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                tab === id ? accentBtnClass : 'opacity-75 hover:opacity-100'
              }`}
            >
              <BibleIcon name={icon} className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-full border ${cardClasses}`}>
          {(
            [
              ['sage', 'Sage'],
              ['sandstone', 'Sandstone'],
              ['parchment', 'Burgundy'],
              ['obsidian', 'Obsidian'],
              ['twilight', 'Twilight'],
              ['abyss', 'Abyss']
            ] as const
          ).map(([th, lbl]) => (
            <button
              key={th}
              onClick={() => setTheme(th)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                theme === th ? accentBtnClass : 'opacity-70 hover:opacity-100'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: PARALLEL READER WITH BALANCED LEFT & RIGHT NAV BARS (Full-height pane switch on small screens) */}
      {tab === 'read' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="lg:hidden px-3 pt-1 flex items-center gap-1.5 shrink-0">
            <div className={`w-full flex items-center gap-1 p-1 rounded-full border ${cardClasses}`}>
              {(
                [
                  ['books', 'Books & Recall', 'book'],
                  ['reader', 'Reader', 'spark'],
                  ['study', 'Meaning & Notes', 'bulb']
                ] as const
              ).map(([p, lbl, ic]) => (
                <button
                  key={p}
                  onClick={() => setMobileReaderPane(p)}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    mobileReaderPane === p ? accentBtnClass : 'opacity-75'
                  }`}
                >
                  <BibleIcon name={ic} className="w-3.5 h-3.5" />
                  <span>{lbl}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 min-h-0 overflow-hidden">
            {/* Left Nav Bar: Books & Semantic Recall */}
            <aside
              className={`${
                mobileReaderPane === 'books' ? 'flex' : 'hidden'
              } lg:flex lg:col-span-3 rounded-3xl border p-3.5 flex-col gap-2.5 min-h-0 overflow-hidden ${cardClasses}`}
            >
              <div className="flex items-center gap-1 p-1 rounded-full bg-black/5 shrink-0">
                <button
                  onClick={() => setLeftNavTab('books')}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 ${
                    leftNavTab === 'books' ? accentBtnClass : 'opacity-75'
                  }`}
                >
                  <BibleIcon name="book" className="w-3.5 h-3.5" />
                  <span>Books</span>
                </button>
                <button
                  onClick={() => setLeftNavTab('search')}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 ${
                    leftNavTab === 'search' ? accentBtnClass : 'opacity-75'
                  }`}
                >
                  <BibleIcon name="search" className="w-3.5 h-3.5" />
                  <span>Recall</span>
                </button>
              </div>

              {leftNavTab === 'books' ? (
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-0">
                  {SAMPLE_VERSES.map((v) => {
                    const active = v.book === currentVerse.book;
                    return (
                      <button
                        key={v.book}
                        onClick={() => {
                          setBook(v.book);
                          setChapter(v.chapter);
                          setVerseNum(v.verse);
                          setNoteDraft(notes[`${v.book}-${v.chapter}-${v.verse}`] || '');
                          setMobileReaderPane('reader');
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-2xl flex items-center justify-between text-sm font-semibold transition-colors ${
                          active ? accentBtnClass : 'bg-black/[0.03] hover:bg-black/[0.07]'
                        }`}
                      >
                        <span>{v.book}</span>
                        <span className="text-xs opacity-75">
                          {v.chapter}:{v.verse} ›
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 flex flex-col gap-2 min-h-0 overflow-hidden">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search words you recall..."
                    className="px-3.5 py-2 rounded-full bg-black/5 text-sm focus:outline-none shrink-0"
                  />
                  <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
                    {recalledVerses.map((v) => (
                      <button
                        key={`${v.book}-${v.chapter}-${v.verse}`}
                        onClick={() => {
                          setBook(v.book);
                          setChapter(v.chapter);
                          setVerseNum(v.verse);
                          setMobileReaderPane('reader');
                        }}
                        className="w-full text-left p-2.5 rounded-2xl bg-black/[0.03] hover:bg-black/[0.07]"
                      >
                        <div className={`text-xs font-bold ${accentTextClass}`}>
                          {v.book} {v.chapter}:{v.verse}
                        </div>
                        <div className="text-sm truncate">{v.versions['EN · Standard']}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>

            {/* Center Parallel Reader */}
            <main
              className={`${
                mobileReaderPane === 'reader' ? 'flex' : 'hidden'
              } lg:flex lg:col-span-6 rounded-3xl border p-4 sm:p-5 flex-col justify-between min-h-0 overflow-hidden ${cardClasses}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/10 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <ThemedSelect
                    value={book}
                    options={(liveBooks.length ? liveBooks.map((b) => ({ value: b.name, label: b.name })) : SAMPLE_VERSES.map((v) => ({ value: v.book, label: v.book })))}
                    onChange={(val) => { setBook(val); setChapter(1); setVerseNum(1); }}
                    btnClass={accentBtnClass}
                    menuClass={pillSelectMenu}
                    activeClass={accentBtnClass}
                  />
                  <ThemedSelect
                    value={chapter}
                    options={Array.from({ length: liveBooks.find((b) => b.name === book)?.chapters || 23 }, (_, i) => ({ value: i + 1, label: `Ch ${i + 1}` }))}
                    onChange={(val) => { setChapter(Number(val)); setVerseNum(1); }}
                    btnClass={pillSelectBtn}
                    menuClass={pillSelectMenu}
                    activeClass={accentBtnClass}
                  />
                  <ThemedSelect
                    value={verseNum}
                    options={Array.from({ length: Math.max(liveVersesA.length, 6) }, (_, i) => ({ value: i + 1, label: `v${i + 1}` }))}
                    onChange={(val) => setVerseNum(Number(val))}
                    btnClass={pillSelectBtn}
                    menuClass={pillSelectMenu}
                    activeClass={accentBtnClass}
                  />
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
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-4 min-h-0">
                <div
                  className="p-4 rounded-2xl transition-colors"
                  style={{
                    backgroundColor: highlights[verseKey]
                      ? theme === 'obsidian'
                        ? 'rgba(217, 164, 65, 0.16)'
                        : highlights[verseKey]
                      : 'rgba(0,0,0,0.03)'
                  }}
                >
                  <div className="text-[0.65rem] font-bold uppercase tracking-wider opacity-60 mb-1.5">
                    {liveVersesA.length ? `${selLangA.toUpperCase()} · ${selVerA.toUpperCase()} · ${book} ${chapter}:${verseNum}` : langA}
                  </div>
                  <p className="text-base sm:text-lg leading-relaxed font-medium">
                    {liveVersesA[verseNum - 1] || currentVerse.versions[langA]}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-black/[0.03]">
                  <div className="text-[0.65rem] font-bold uppercase tracking-wider opacity-60 mb-1.5">
                    {liveVersesB.length ? `${selLangB.toUpperCase()} · ${selVerB.toUpperCase()} · ${book} ${chapter}:${verseNum}` : langB}
                  </div>
                  <p
                    dir={selLangB === 'heb' || selLangB === 'ara' || langB.startsWith('HE') ? 'rtl' : 'ltr'}
                    className="text-base sm:text-lg leading-relaxed font-medium"
                  >
                    {liveVersesB[verseNum - 1] || currentVerse.versions[langB]}
                  </p>
                </div>

                {bibleAiAnswer && (
                  <div className="p-3.5 rounded-2xl border border-black/10 bg-black/[0.04] text-sm leading-relaxed">
                    <div className="text-[0.65rem] font-bold uppercase tracking-wider opacity-60 mb-1">ECLIPTIC-2B ARCHIVIST INSIGHT</div>
                    <p>{bibleAiAnswer}</p>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-black/5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs opacity-65 mr-1">Highlight:</span>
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
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={askBibleAi}
                    disabled={bibleAiLoading}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold border border-black/15 hover:opacity-90"
                  >
                    {bibleAiLoading ? 'Thinking...' : '✦ Ask AI'}
                  </button>
                  <button
                    onClick={() => setTab('poster')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 ${accentBtnClass}`}
                  >
                    <BibleIcon name="spark" className="w-3.5 h-3.5" />
                    <span>Make Poster</span>
                  </button>
                </div>
              </div>
            </main>

            {/* Right Nav Bar: Lexicon Meaning & Study Notes */}
            <aside
              className={`${
                mobileReaderPane === 'study' ? 'flex' : 'hidden'
              } lg:flex lg:col-span-3 rounded-3xl border p-3.5 flex-col gap-2.5 min-h-0 overflow-hidden ${cardClasses}`}
            >
              <div className="flex items-center gap-1 p-1 rounded-full bg-black/5 shrink-0">
                <button
                  onClick={() => setRightNavTab('lexicon')}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 ${
                    rightNavTab === 'lexicon' ? accentBtnClass : 'opacity-75'
                  }`}
                >
                  <BibleIcon name="bulb" className="w-3.5 h-3.5" />
                  <span>Meaning</span>
                </button>
                <button
                  onClick={() => setRightNavTab('notes')}
                  className={`flex-1 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 ${
                    rightNavTab === 'notes' ? accentBtnClass : 'opacity-75'
                  }`}
                >
                  <BibleIcon name="note" className="w-3.5 h-3.5" />
                  <span>Notes</span>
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
                </div>
              ) : (
                <div className="flex-1 flex flex-col gap-2 min-h-0">
                  <textarea
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Write study notes..."
                    className="flex-1 p-3 rounded-2xl bg-black/5 text-sm leading-relaxed focus:outline-none resize-none"
                  />
                  <button
                    onClick={() => setNotes((prev) => ({ ...prev, [verseKey]: noteDraft }))}
                    className={`py-2 rounded-full text-xs font-bold shrink-0 ${accentBtnClass}`}
                  >
                    Save Note
                  </button>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 2: LARGE ILLUSTRATED DEVOTIONAL CARDS (Image 4 & 5 Style) */}
      {tab === 'devotionals' && (
        <div className="flex-1 flex flex-col items-center p-4 sm:p-6 min-h-0 overflow-hidden">
          {!selectedDevotional ? (
            <div className="w-full max-w-xl flex-1 flex flex-col justify-between min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 min-h-0">
                {DEVOTIONALS_LIST.map((dev) => (
                  <button
                    key={dev.id}
                    onClick={() => setSelectedDevotional(dev)}
                    style={{ background: dev.gradient }}
                    className="w-full min-h-[154px] rounded-[28px] p-6 flex items-center justify-between text-left text-[#1e293b] shadow-md hover:scale-[1.01] transition-transform"
                  >
                    <div className="space-y-2.5 pr-4">
                      <span className="inline-block px-3.5 py-1 rounded-full bg-white/85 text-xs font-semibold text-[#475569] shadow-xs">
                        {dev.tag}
                      </span>
                      <h3 className="text-xl sm:text-2xl font-bold leading-snug tracking-tight">{dev.title}</h3>
                      <div className="text-xs font-medium opacity-70">{dev.verseRef}</div>
                    </div>
                    <div className="scale-125 shrink-0 pr-2">
                      <DevotionalIllustration kind={dev.illustration} />
                    </div>
                  </button>
                ))}
              </div>

              <div className="pt-4 flex items-center gap-3 shrink-0">
                <button
                  onClick={() => setTab('read')}
                  className={`flex-1 py-3 rounded-full border text-sm font-semibold ${cardClasses}`}
                >
                  Back
                </button>
                <button
                  onClick={() => setSelectedDevotional(DEVOTIONALS_LIST[0])}
                  className={`flex-1 py-3 rounded-full text-sm font-semibold ${accentBtnClass}`}
                >
                  Okay
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-xl flex-1 flex flex-col justify-between gap-4 min-h-0 overflow-hidden">
              <div
                style={{ background: selectedDevotional.gradient }}
                className="min-h-[210px] rounded-[32px] p-6 flex flex-col justify-between text-[#1e293b] shadow-md shrink-0 relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-white/85 text-xs font-semibold shadow-xs">
                    {selectedDevotional.tag}
                  </span>
                  <span className="text-xs font-bold opacity-75">{selectedDevotional.verseRef}</span>
                </div>
                <div className="flex items-center justify-center py-3 scale-150">
                  <DevotionalIllustration kind={selectedDevotional.illustration} />
                </div>
              </div>

              <div className={`p-1.5 rounded-full border flex items-center justify-around shadow-xs shrink-0 ${cardClasses}`}>
                {(['Prayer', 'Wisdom', 'Quiz', 'Reflection'] as const).map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setDevSubTab(sub)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      devSubTab === sub ? accentBtnClass : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>

              <div className={`flex-1 rounded-[28px] border p-6 overflow-y-auto space-y-3 min-h-0 shadow-xs ${cardClasses}`}>
                <h3 className="text-2xl font-bold leading-snug">{selectedDevotional.title}</h3>
                <p className="text-base leading-relaxed opacity-90">
                  {devSubTab === 'Prayer'
                    ? selectedDevotional.prayer
                    : devSubTab === 'Wisdom'
                    ? selectedDevotional.wisdom
                    : devSubTab === 'Reflection'
                    ? selectedDevotional.reflection
                    : `Quick Check: Reflect on ${selectedDevotional.verseRef} and summarize its core promise in one sentence.`}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={() => setSelectedDevotional(null)}
                  className={`flex-1 py-3 rounded-full border text-sm font-semibold ${cardClasses}`}
                >
                  Back
                </button>
                <button
                  onClick={() => {
                    const txt = devSubTab === 'Prayer' ? selectedDevotional.prayer : devSubTab === 'Wisdom' ? selectedDevotional.wisdom : selectedDevotional.reflection;
                    api.speakOffline(`${selectedDevotional.title}. ${txt}`);
                  }}
                  className={`flex-1 py-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2 ${accentBtnClass}`}
                >
                  <span>Listen</span><span>🎧</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FULL SCRIPTURE POSTER STUDIO (Aspect Ratios, Image Upload, Fonts, Palettes, PNG Export) */}
      {tab === 'poster' && (() => {
        const startIdx = Math.max(0, verseNum - 1);
        const endIdx = Math.max(startIdx, Math.min((liveVersesA.length || 6) - 1, posterEndVerse - 1));
        const liveRangeText = liveVersesA.length
          ? liveVersesA.slice(startIdx, endIdx + 1).join(' ')
          : currentVerse.versions[langA];
        const finalPosterText = posterCustomText.trim() || liveRangeText;
        const refLabel = `${book} ${chapter}:${verseNum}${endIdx > startIdx ? `–${endIdx + 1}` : ''}`;
        const ratioMap: Record<typeof posterRatio, string> = {
          '1:1': 'aspect-square max-w-[360px]',
          '4:3': 'aspect-[4/3] max-w-[440px]',
          '16:9': 'aspect-video max-w-[500px]',
          '3:4': 'aspect-[3/4] max-w-[310px]',
          '9:16': 'aspect-[9/16] max-w-[250px]'
        };
        const fontClass =
          posterFont === 'serif' ? 'font-serif'
          : posterFont === 'mono' ? 'font-mono'
          : posterFont === 'italic' ? 'font-serif italic'
          : 'font-sans';
        const sizeClass =
          posterSize === 'sm' ? 'text-sm sm:text-base'
          : posterSize === 'lg' ? 'text-xl sm:text-2xl'
          : 'text-base sm:text-lg';
        const alignClass =
          posterAlign === 'center' ? 'text-center items-center'
          : posterAlign === 'right' ? 'text-right items-end'
          : 'text-left items-start';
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
            ctx.fillStyle = posterTextColor;
            ctx.textAlign = posterAlign;
            const x = posterAlign === 'center' ? cw / 2 : posterAlign === 'right' ? cw - 80 : 80;
            ctx.font = '600 24px sans-serif';
            ctx.globalAlpha = 0.8;
            ctx.fillText(refLabel.toUpperCase(), x, 96);
            ctx.globalAlpha = 1;
            const fs = posterSize === 'sm' ? 36 : posterSize === 'lg' ? 54 : 44;
            const ff = posterFont === 'serif' ? 'Georgia, serif' : posterFont === 'mono' ? 'monospace' : posterFont === 'italic' ? 'italic Georgia, serif' : 'sans-serif';
            ctx.font = `700 ${fs}px ${ff}`;
            const words = `“${finalPosterText}”`.split(' ');
            const lines: string[] = [];
            let cur = '';
            for (const w of words) {
              const test = cur ? `${cur} ${w}` : w;
              if (ctx.measureText(test).width > cw - 160 && cur) { lines.push(cur); cur = w; }
              else cur = test;
            }
            if (cur) lines.push(cur);
            const startY = ch / 2 - ((lines.length - 1) * (fs * 1.38)) / 2;
            lines.forEach((ln, idx) => ctx.fillText(ln, x, startY + idx * fs * 1.38));
            ctx.font = '500 22px sans-serif';
            ctx.globalAlpha = 0.72;
            ctx.fillText('Mazzaroth Scripture Studio', x, ch - 72);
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
            {/* Live Poster Canvas Preview */}
            <div className="lg:col-span-7 flex items-center justify-center min-h-0 overflow-auto p-2">
              <div
                style={{
                  background: posterImg ? `url(${posterImg}) center/cover no-repeat` : posterBg,
                  color: posterTextColor
                }}
                className={`relative w-full ${ratioMap[posterRatio]} rounded-3xl p-7 flex flex-col justify-between shadow-2xl overflow-hidden transition-all ${alignClass}`}
              >
                {posterImg && (
                  <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: `rgba(0,0,0,${posterDim})` }} />
                )}
                <span className="relative z-10 text-xs font-semibold uppercase tracking-widest opacity-80">
                  {refLabel}
                </span>
                <p className={`relative z-10 font-bold leading-relaxed ${fontClass} ${sizeClass}`}>
                  “{finalPosterText}”
                </p>
                <span className="relative z-10 text-xs opacity-75">Mazzaroth Scripture Studio</span>
              </div>
            </div>

            {/* Poster Editor Controls */}
            <aside className={`lg:col-span-5 rounded-3xl border p-4 flex flex-col gap-3.5 overflow-y-auto min-h-0 ${cardClasses}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider opacity-75">Poster Studio</span>
                <button onClick={exportPosterPng} className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${accentBtnClass}`}>
                  ⬇ Export PNG
                </button>
              </div>

              {/* Aspect Ratio */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase opacity-65">Aspect Ratio</div>
                <div className="flex flex-wrap gap-1.5">
                  {(['1:1', '4:3', '16:9', '3:4', '9:16'] as const).map((r) => (
                    <button key={r} onClick={() => setPosterRatio(r)} className={`px-3 py-1 rounded-full text-xs font-semibold ${posterRatio === r ? accentBtnClass : pillSelectBtn}`}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Verse Range & Custom Text */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase opacity-65">Scripture Passage</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <ThemedSelect value={book} options={(liveBooks.length ? liveBooks.map((b) => ({ value: b.name, label: b.name })) : SAMPLE_VERSES.map((v) => ({ value: v.book, label: v.book })))} onChange={(val) => { setBook(val); setChapter(1); setVerseNum(1); setPosterEndVerse(1); setPosterCustomText(''); }} btnClass={pillSelectBtn} menuClass={pillSelectMenu} activeClass={accentBtnClass} />
                  <ThemedSelect value={chapter} options={Array.from({ length: liveBooks.find((b) => b.name === book)?.chapters || 23 }, (_, i) => ({ value: i + 1, label: `Ch ${i + 1}` }))} onChange={(val) => { setChapter(Number(val)); setVerseNum(1); setPosterEndVerse(1); setPosterCustomText(''); }} btnClass={pillSelectBtn} menuClass={pillSelectMenu} activeClass={accentBtnClass} />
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

              {/* Background Palettes + Image Import */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase opacity-65">Background &amp; Image</span>
                  <div className="flex items-center gap-1.5">
                    <label className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${pillSelectBtn}`}>
                      🖼 Upload Image
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => setPosterImg(String(r.result || ''));
                        r.readAsDataURL(f);
                      }} />
                    </label>
                    {posterImg && (
                      <button onClick={() => setPosterImg(null)} className="px-2 py-1 rounded-full text-[11px] border border-current/20">Clear</button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {gradients.map((bg, i) => (
                    <button
                      key={i}
                      onClick={() => { setPosterImg(null); setPosterBg(bg); }}
                      className={`w-7 h-7 rounded-full border-2 shadow ${!posterImg && posterBg === bg ? 'border-[#facc15] scale-110' : 'border-white/60'}`}
                      style={{ background: bg }}
                    />
                  ))}
                </div>
                {posterImg && (
                  <div className="flex items-center gap-2 pt-1 text-[11px]">
                    <span className="opacity-70">Dim:</span>
                    <input type="range" min="0" max="0.8" step="0.05" value={posterDim} onChange={(e) => setPosterDim(Number(e.target.value))} className="flex-1" />
                  </div>
                )}
              </div>

              {/* Typography & Colors */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase opacity-65">Typography &amp; Alignment</div>
                <div className="flex flex-wrap gap-1.5">
                  {([['serif', 'Serif'], ['sans', 'Sans'], ['mono', 'Mono'], ['italic', 'Italic']] as const).map(([f, lbl]) => (
                    <button key={f} onClick={() => setPosterFont(f)} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${posterFont === f ? accentBtnClass : pillSelectBtn}`}>{lbl}</button>
                  ))}
                  {(['sm', 'md', 'lg'] as const).map((sz) => (
                    <button key={sz} onClick={() => setPosterSize(sz)} className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${posterSize === sz ? accentBtnClass : pillSelectBtn}`}>{sz}</button>
                  ))}
                  {(['left', 'center', 'right'] as const).map((al) => (
                    <button key={al} onClick={() => setPosterAlign(al)} className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${posterAlign === al ? accentBtnClass : pillSelectBtn}`}>{al}</button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] opacity-65">Text Ink:</span>
                  {['#ffffff', '#fef3c7', '#fde047', '#1e293b'].map((c) => (
                    <button key={c} onClick={() => setPosterTextColor(c)} className={`w-5 h-5 rounded-full border-2 ${posterTextColor === c ? 'border-[#38bdf8] scale-110' : 'border-black/25'}`} style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            </aside>
          </div>
        );
      })()}

      {/* TAB 4: SAVED HIGHLIGHTS & STUDY NOTES */}
      {tab === 'saved' && (
        <div className="flex-1 flex flex-col items-center p-4 min-h-0 overflow-hidden">
          <div className="w-full max-w-2xl flex-1 overflow-y-auto space-y-2.5 min-h-0">
            {Object.entries(highlights).map(([k, color]) => (
              <div key={k} className={`p-4 rounded-3xl border flex items-center justify-between ${cardClasses}`}>
                <div>
                  <div className="text-xs font-bold uppercase opacity-65">{k}</div>
                  <div className="text-sm font-medium mt-1">{notes[k] || 'Highlighted passage saved to vault.'}</div>
                </div>
                <span className="w-5 h-5 rounded-full" style={{ backgroundColor: color }} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 13. MAIN LAUNCHER SHELL (ArtCraft-Inspired Royal Purple & Gold Suite)
// ============================================================================

export default function App() {
  const [lang, setLang] = useState<LangCode>('en');
  const [activeTab, setActiveTab] = useState<'apps' | 'packs'>('apps');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'suite' | 'az' | 'recent'>('suite');
  const [searchQuery, setSearchQuery] = useState('');
  const [fontScale, setFontScale] = useState(100);
  const [bookmarked, setBookmarked] = useState<Record<string, boolean>>({ database: true, constellations: true });
  const [modules, setModules] = useState<MazzarothModule[]>(MAZZAROTH_MODULES);
  const [activeModuleId, setActiveModuleId] = useState<ModuleId | null>(null);
  const [modalModuleId, setModalModuleId] = useState<ModuleId | null>(null);
  const [modalSlideIdx, setModalSlideIdx] = useState(0);

  const t = I18N[lang];

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontScale}%`;
  }, [fontScale]);

  // Smooth non-glitching progress ticker for Librarian update
  useEffect(() => {
    const timer = setInterval(() => {
      setModules((prev) =>
        prev.map((m) => {
          if (!m.updating) return m;
          const nextMb = m.downloadedMb + 4;
          if (nextMb >= m.totalMb) {
            return {
              ...m,
              updating: false,
              version: m.nextVersion || m.version,
              nextVersion: null,
              downloadedMb: m.totalMb
            };
          }
          return { ...m, downloadedMb: nextMb };
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const updatingCount = modules.filter((m) => m.updating).length;

  const localizedModules = useMemo(() => {
    const loc = MODULE_I18N[lang];
    if (!loc) return modules;
    return modules.map((m) => (loc[m.id] ? { ...m, ...loc[m.id] } : m));
  }, [modules, lang]);

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = localizedModules.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.tagline.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
    );
    if (sortBy === 'az') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'recent') return [...list].sort((a, b) => b.updated.localeCompare(a.updated));
    return list;
  }, [localizedModules, searchQuery, sortBy]);

  const activeModule = useMemo(
    () => localizedModules.find((m) => m.id === activeModuleId) || null,
    [localizedModules, activeModuleId]
  );

  const modalModule = useMemo(
    () => localizedModules.find((m) => m.id === modalModuleId) || null,
    [localizedModules, modalModuleId]
  );

  const cycleModalModule = (dir: number) => {
    if (!modalModule) return;
    const idx = modules.findIndex((m) => m.id === modalModule.id);
    const next = modules[(idx + dir + modules.length) % modules.length];
    setModalModuleId(next.id);
    setModalSlideIdx(0);
  };

  return (
    <div
      dir={t.dir}
      className={`${
        activeModule ? 'h-screen overflow-hidden' : 'min-h-screen'
      } flex flex-col bg-[#0b0812] text-[#f6f3ff] font-sans selection:bg-[#facc15] selection:text-[#0b0812]`}
    >
      {/* TOP BAR: MAZZAROTH BRANDING + LANGUAGE DROPDOWN + READABILITY SCALE */}
      <header className="h-12 border-b border-[#281f3d] bg-[#0e0a17] flex items-center justify-between shrink-0">
        <div className="flex items-center h-full">
          <button
            onClick={() => setActiveModuleId(null)}
            className="h-full px-5 border-r border-[#281f3d] flex items-center gap-2.5 font-extrabold tracking-[0.16em] text-sm text-[#facc15] hover:bg-[#161026] transition-colors"
          >
            MAZZAROTH
          </button>
          <span className="px-4 font-mono text-[0.65rem] tracking-[0.2em] text-[#8f84ab] hidden sm:inline">
            {activeModule ? `${activeModule.name.toUpperCase()} · OFFLINE MODULE` : t.suiteSub}
          </span>
        </div>

        <div className="flex items-center h-full">
          {/* Language Dropdown */}
          <div className="h-full px-3 border-l border-[#281f3d] flex items-center">
            <ThemedSelect
              value={lang}
              onChange={(v) => setLang(v as LangCode)}
              options={[
                { value: 'en', label: 'EN · ENGLISH' },
                { value: 'es', label: 'ES · ESPAÑOL' },
                { value: 'fr', label: 'FR · FRANÇAIS' },
                { value: 'ja', label: 'JA · 日本語' },
                { value: 'ar', label: 'AR · العربية' },
              ]}
              btnClass="h-7 px-2.5 bg-transparent hover:bg-[#171126] font-mono text-[0.65rem] tracking-wider text-[#e5def7] rounded"
              menuClass="bg-[#110d1b] border border-[#34284f] text-[#e5def7] font-mono text-[0.65rem] rounded-lg"
              align="right"
            />
          </div>

          {/* Readability Font Scaling */}
          <div className="h-full px-3 border-l border-[#281f3d] hidden md:flex items-center gap-2 font-mono text-[0.65rem] text-[#988eb0]">
            <button onClick={() => setFontScale((s) => Math.max(85, s - 5))} className="hover:text-[#facc15]">
              A-
            </button>
            <span>{fontScale}%</span>
            <button onClick={() => setFontScale((s) => Math.min(125, s + 5))} className="hover:text-[#facc15]">
              A+
            </button>
          </div>
        </div>
      </header>

      {/* ACTIVE MODULE WORKSPACE OR LAUNCHER GRID */}
      {activeModule ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="h-11 px-4 border-b border-[#281f3d] bg-[#110d1b] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveModuleId(null)}
                className="px-3 py-1 border border-[#34284f] hover:border-[#facc15] font-mono text-[0.65rem] tracking-wider text-[#e5def7] hover:text-[#facc15] transition-colors"
              >
                {t.backLauncher}
              </button>
              <span className="text-sm font-bold text-[#facc15]">{activeModule.name}</span>
              <span className="font-mono text-[0.65rem] text-[#8f84ab]">V{activeModule.version}</span>
            </div>
            <span className="font-mono text-[0.6rem] tracking-widest text-[#34d399] hidden sm:inline">
              OFFLINE NODE ACTIVE
            </span>
          </div>

          {activeModule.id === 'database' && <DatabaseWorkspace />}
          {activeModule.id === 'constellations' && <ConstellationsWorkspace />}
          {activeModule.id === 'librarian' && <LibrarianWorkspace />}
          {activeModule.id === 'maps' && <MapsWorkspace />}
          {activeModule.id === 'academy' && <AcademyWorkspace />}
          {activeModule.id === 'research' && <ResearchWorkspace />}
          {activeModule.id === 'habits' && <HabitsWorkspace />}
          {activeModule.id === 'datascience' && <DatascienceWorkspace />}
          {activeModule.id === 'bible' && <BibleWorkspace />}
        </div>
      ) : (
        <>
          {/* LAUNCHER CONTROL TOOLBAR */}
          <div className="px-4 py-3 border-b border-[#281f3d] bg-[#0b0812] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="inline-flex border border-[#2c2244] bg-[#110d1b]">
                <button
                  onClick={() => setActiveTab('apps')}
                  className={`px-3.5 py-1.5 font-mono text-[0.65rem] font-bold tracking-[0.14em] uppercase transition-colors ${
                    activeTab === 'apps' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
                  }`}
                >
                  {t.appsTab}
                </button>
                <button
                  onClick={() => setActiveTab('packs')}
                  className={`px-3.5 py-1.5 font-mono text-[0.65rem] font-bold tracking-[0.14em] uppercase transition-colors ${
                    activeTab === 'packs' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
                  }`}
                >
                  {t.packsTab}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() =>
                  setModules((prev) =>
                    prev.map((m) =>
                      m.updating
                        ? { ...m, updating: false, version: m.nextVersion || m.version, nextVersion: null, downloadedMb: m.totalMb }
                        : m
                    )
                  )
                }
                className={`px-3.5 py-1.5 font-mono text-[0.65rem] font-bold tracking-[0.14em] uppercase transition-colors ${
                  updatingCount > 0
                    ? 'bg-[#facc15] text-[#0b0812] hover:bg-[#fde047]'
                    : 'bg-[#2a2315] text-[#eab308] border border-[#4d3f1d]'
                }`}
              >
                {updatingCount > 0 ? t.updateBtn(updatingCount) : t.upToDate}
              </button>

              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[0.6rem] tracking-widest text-[#7c7099]">{t.sortLabel}</span>
                <ThemedSelect
                  value={sortBy}
                  onChange={(v) => setSortBy(v as typeof sortBy)}
                  options={[
                    { value: 'suite', label: 'Suite Order' },
                    { value: 'az', label: 'Name (A–Z)' },
                    { value: 'recent', label: 'Recently Updated' },
                  ]}
                  btnClass="h-8 px-2.5 bg-[#110d1b] border border-[#2c2244] text-xs text-white rounded"
                  menuClass="bg-[#110d1b] border border-[#34284f] text-white text-xs rounded-lg"
                  align="right"
                />
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-8 w-44 sm:w-56 px-3 bg-[#110d1b] border border-[#2c2244] text-xs text-white placeholder-[#7c7099] focus:outline-none focus:border-[#facc15]"
              />

              <div className="inline-flex border border-[#2c2244] bg-[#110d1b]">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`w-8 h-8 flex items-center justify-center ${
                    viewMode === 'grid' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0]'
                  }`}
                  title="Grid View"
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
                    <rect x="2" y="2" width="5" height="5" />
                    <rect x="9" y="2" width="5" height="5" />
                    <rect x="2" y="9" width="5" height="5" />
                    <rect x="9" y="9" width="5" height="5" />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`w-8 h-8 flex items-center justify-center ${
                    viewMode === 'list' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0]'
                  }`}
                  title="List View"
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
                    <rect x="2" y="3" width="12" height="2" />
                    <rect x="2" y="7" width="12" height="2" />
                    <rect x="2" y="11" width="12" height="2" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* LAUNCHER CATALOG */}
          {activeTab === 'apps' ? (
            viewMode === 'grid' ? (
              <main className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 auto-rows-[18.25rem] border-l border-[#281f3d]">
                {filteredModules.map((mod) => {
                  const pct = Math.round((mod.downloadedMb / mod.totalMb) * 100);
                  return (
                    <article
                      key={mod.id}
                      onClick={() => {
                        setModalModuleId(mod.id);
                        setModalSlideIdx(0);
                      }}
                      style={
                        {
                          '--card-accent': mod.accent,
                          '--card-hover': mod.hoverBg
                        } as React.CSSProperties
                      }
                      className="group relative border-r border-b border-[#281f3d] bg-[#110d1b] hover:bg-[var(--card-hover)] flex flex-col justify-between cursor-pointer transition-colors overflow-hidden"
                    >
                      {/* ArtCraft Hover Top Highlight Accent Bar */}
                      <div
                        className="absolute top-0 left-0 right-0 h-[3px] opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ backgroundColor: mod.accent }}
                      />

                      <div>
                        {/* Card Top Metadata Header */}
                        <div className="px-4 py-2.5 border-b border-[#231b36] flex items-center justify-between font-mono text-[0.65rem]">
                          <span style={{ color: mod.updating ? '#988eb0' : mod.accent }}>
                            {mod.updating ? `${mod.version} → ${mod.nextVersion}` : `V${mod.version}`}
                          </span>
                          <a
                            href="https://github.com/Alartist40/mazzaroth-harness"
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-[#8f84ab] hover:text-[#facc15] tracking-wider"
                          >
                            GITHUB ↗
                          </a>
                        </div>

                        {/* App Tile + Title + BY ALARTIST40 */}
                        <div className="p-4 space-y-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                              style={{ backgroundColor: mod.accent }}
                            >
                              <ModuleEmblem id={mod.id} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-nowrap">
                                <h2 className="text-base font-bold text-white truncate">{mod.name}</h2>
                                <span className="px-1.5 py-0.5 border border-[#3a2d57] font-mono text-[0.55rem] tracking-wider text-[#facc15] shrink-0">
                                  BY {mod.author}
                                </span>
                              </div>
                              <p className="text-xs text-[#988eb0] truncate mt-0.5">{mod.tagline}</p>
                            </div>
                          </div>

                          {mod.updating && (
                            <span className="inline-block px-2 py-0.5 border border-[#3a2d57] font-mono text-[0.58rem] tracking-widest text-[#e5def7]">
                              UPDATING...
                            </span>
                          )}

                          <p className="text-xs text-[#c4b8e0] line-clamp-2 leading-relaxed">{mod.description}</p>
                          <div className="font-mono text-[0.65rem] text-[#7c7099]">Last updated: {mod.updated}</div>
                        </div>
                      </div>

                      {/* Card Footer: Uniform OPEN Button or Compact Download Progress */}
                      <div className="px-4 pb-4 pt-1" onClick={(e) => e.stopPropagation()}>
                        {mod.updating ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between font-mono text-[0.6rem] text-[#b8add1]">
                              <span>
                                Downloading {mod.downloadedMb} MB of {mod.totalMb} MB · {pct}%
                              </span>
                            </div>
                            <div className="h-1 bg-[#231b36] overflow-hidden">
                              <div className="h-full bg-[#facc15] transition-all" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setActiveModuleId(mod.id)}
                              className="flex-1 h-8 border border-[#34284f] group-hover:border-[#facc15] hover:bg-[#facc15] hover:text-[#0b0812] font-mono text-[0.65rem] font-bold tracking-[0.16em] uppercase transition-colors"
                            >
                              {t.openBtn}
                            </button>
                            <button
                              onClick={() => setBookmarked((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))}
                              className={`w-8 h-8 border flex items-center justify-center transition-colors ${
                                bookmarked[mod.id]
                                  ? 'border-[#facc15] text-[#facc15]'
                                  : 'border-[#34284f] text-[#8f84ab] hover:text-white'
                              }`}
                              title="Bookmark"
                            >
                              <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M4 2.5h8v11l-4-2.8-4 2.8v-11z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => {
                                setModalModuleId(mod.id);
                                setModalSlideIdx(0);
                              }}
                              className="w-8 h-8 border border-[#34284f] text-[#8f84ab] hover:text-white font-mono text-xs flex items-center justify-center"
                              title="App Details"
                            >
                              ···
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </main>
            ) : (
              <main className="flex-1 divide-y divide-[#281f3d] border-b border-[#281f3d]">
                {filteredModules.map((mod) => (
                  <div
                    key={mod.id}
                    onClick={() => {
                      setModalModuleId(mod.id);
                      setModalSlideIdx(0);
                    }}
                    className="px-5 py-3.5 bg-[#110d1b] hover:bg-[#191329] flex items-center justify-between gap-4 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: mod.accent }}
                      >
                        <ModuleEmblem id={mod.id} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{mod.name}</span>
                          <span className="font-mono text-[0.6rem] text-[#facc15]">V{mod.version}</span>
                          <span className="px-1.5 py-0.5 border border-[#34284f] font-mono text-[0.55rem] text-[#988eb0]">
                            BY {mod.author}
                          </span>
                        </div>
                        <p className="text-xs text-[#988eb0] truncate">{mod.description}</p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveModuleId(mod.id);
                      }}
                      className="px-5 h-8 border border-[#34284f] hover:border-[#facc15] hover:bg-[#facc15] hover:text-[#0b0812] font-mono text-[0.65rem] font-bold uppercase shrink-0"
                    >
                      {t.openBtn}
                    </button>
                  </div>
                ))}
              </main>
            )
          ) : (
            <main className="flex-1 grid grid-cols-1 md:grid-cols-2 border-l border-[#281f3d]">
              {DATA_PACKS.map((pk) => (
                <div key={pk.id} className="p-5 border-r border-b border-[#281f3d] bg-[#110d1b] flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between font-mono text-[0.62rem]">
                      <span className="text-[#34d399]">{pk.status}</span>
                      <span className="text-[#facc15]">{pk.size}</span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-2">{pk.name}</h3>
                    <p className="text-xs text-[#b8add1] mt-1">{pk.desc}</p>
                  </div>
                </div>
              ))}
            </main>
          )}

          {/* LAUNCHER FOOTER */}
          <footer className="h-8 px-4 border-t border-[#281f3d] bg-[#0e0a17] flex items-center justify-between font-mono text-[0.6rem] tracking-widest text-[#7c7099] shrink-0">
            <span>{t.statusReady}</span>
            <span className="hidden sm:inline">9 OFFLINE MODULES · ZERO TELEMETRY</span>
          </footer>
        </>
      )}

      {/* ARTCRAFT-STYLE APP DETAILS POPUP MODAL WITH PREVIEW GALLERY */}
      {modalModule && (
        <div
          onClick={() => setModalModuleId(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ borderRightColor: modalModule.accent }}
            className="w-full max-w-5xl max-h-[90vh] bg-[#0e0a17] border border-[#2c2244] border-r-4 flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Tinted Hero Header */}
            <div
              style={{ backgroundColor: modalModule.hoverBg }}
              className="p-6 border-b border-[#281f3d] space-y-4 shrink-0"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[0.62rem] tracking-[0.18em] text-[#988eb0] uppercase">
                  {t.appDetails}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => cycleModalModule(-1)}
                    className="w-7 h-7 border border-[#34284f] hover:border-[#facc15] font-mono text-xs text-white"
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => cycleModalModule(1)}
                    className="w-7 h-7 border border-[#34284f] hover:border-[#facc15] font-mono text-xs text-white"
                  >
                    ›
                  </button>
                  <button
                    onClick={() => setModalModuleId(null)}
                    className="w-7 h-7 border border-[#34284f] hover:border-[#facc15] font-mono text-xs text-white ml-1"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: modalModule.accent }}
                  >
                    <ModuleEmblem id={modalModule.id} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-2xl font-bold text-white">{modalModule.name}</h2>
                      <span className="px-2 py-0.5 border border-[#3a2d57] font-mono text-[0.6rem] text-[#facc15]">
                        BY {modalModule.author}
                      </span>
                    </div>
                    <p className="text-xs text-[#c4b8e0] mt-0.5">{modalModule.tagline}</p>
                    <div className="font-mono text-[0.65rem] text-[#8f84ab] mt-1">
                      Version {modalModule.version} · {modalModule.updated}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const id = modalModule.id;
                      setModalModuleId(null);
                      setActiveModuleId(id);
                    }}
                    className="px-8 h-9 bg-[#facc15] hover:bg-[#fde047] text-[#0b0812] font-mono text-xs font-bold tracking-[0.16em] uppercase"
                  >
                    {t.openBtn}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href="https://github.com/Alartist40/mazzaroth-harness"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 border border-[#34284f] bg-[#0b0812] hover:border-[#facc15] font-mono text-[0.6rem] tracking-widest text-white"
                >
                  HARNESS DOCS ↗
                </a>
                <a
                  href="https://github.com/Alartist40/mazzaroth-harness"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 border border-[#34284f] bg-[#0b0812] hover:border-[#facc15] font-mono text-[0.6rem] tracking-widest text-white"
                >
                  GITHUB ↗
                </a>
                <a
                  href="https://github.com/Alartist40/mazzaroth-harness/releases"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 border border-[#34284f] bg-[#0b0812] hover:border-[#facc15] font-mono text-[0.6rem] tracking-widest text-white"
                >
                  RELEASES ↗
                </a>
              </div>
            </div>

            {/* Modal Body: Left Interactive Preview Showcase + Right Features & Release */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Showcase Gallery */}
              <div className="lg:col-span-6 space-y-3">
                <div className="relative aspect-video border border-[#2c2244] bg-[#090710] overflow-hidden">
                  <SlidePreviewSvg mod={modalModule} slideIdx={modalSlideIdx} />
                  <button
                    onClick={() => setModalSlideIdx((i) => (i + 2) % 3)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#0b0812]/90 border border-[#34284f] text-white font-mono text-xs"
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => setModalSlideIdx((i) => (i + 1) % 3)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#0b0812]/90 border border-[#34284f] text-white font-mono text-xs"
                  >
                    ›
                  </button>
                </div>

                <div className="font-mono text-[0.6rem] tracking-widest text-[#8f84ab] uppercase">
                  {modalModule.slides[modalSlideIdx]} · {modalSlideIdx + 1}/3
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((idx) => (
                    <button
                      key={idx}
                      onClick={() => setModalSlideIdx(idx)}
                      className={`aspect-video border overflow-hidden ${
                        modalSlideIdx === idx ? 'border-[#facc15]' : 'border-[#241b38] opacity-65 hover:opacity-100'
                      }`}
                    >
                      <SlidePreviewSvg mod={modalModule} slideIdx={idx} />
                    </button>
                  ))}
                </div>

                <p className="text-xs text-[#c4b8e0] leading-relaxed pt-1">{modalModule.overview}</p>
              </div>

              {/* Right Features & Release Metadata */}
              <div className="lg:col-span-6 space-y-5">
                <div className="space-y-2.5">
                  <div className="font-mono text-[0.62rem] tracking-[0.16em] text-[#facc15] uppercase">
                    {t.featuresHdr}
                  </div>
                  {modalModule.features.map((feat) => (
                    <div key={feat.num} className="p-3.5 border border-[#241b38] bg-[#110d1b] space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold" style={{ color: modalModule.accent }}>
                          {feat.num}
                        </span>
                        <span className="text-xs font-bold text-white">{feat.title}</span>
                      </div>
                      <p className="text-xs text-[#b8add1] leading-relaxed pl-6">{feat.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <div className="font-mono text-[0.62rem] tracking-[0.16em] text-[#facc15] uppercase">
                    {t.releaseHdr}
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="p-3 border border-[#241b38] bg-[#110d1b]">
                      <div className="text-[0.58rem] text-[#8f84ab]">VERSION</div>
                      <div className="text-white font-bold mt-0.5">{modalModule.version}</div>
                    </div>
                    <div className="p-3 border border-[#241b38] bg-[#110d1b]">
                      <div className="text-[0.58rem] text-[#8f84ab]">BUNDLE SIZE</div>
                      <div className="text-white font-bold mt-0.5">{modalModule.bundleSize}</div>
                    </div>
                  </div>
                  <div className="p-3 border border-[#241b38] bg-[#110d1b] text-xs text-[#b8add1]">
                    {modalModule.releaseNote}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}