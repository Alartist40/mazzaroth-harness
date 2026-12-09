import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import * as api from './api';
import { ThemedSelect } from './components/ThemedSelect';
import { CommandPalette, type CommandTarget } from './components/CommandPalette';
import { onHabitsReward, type RewardEvent } from './utils/habitsReward';
import { playClick, playOpen, playBack, playSuccess, playToggle, getSoundProfile, setSoundProfile, type SoundProfile } from './utils/sfx';
import { SuiteProvider, type PowerMode, type PinnedCoords, type AcademySeed } from './context/SuiteContext';
import { usePersistedState } from './hooks/usePersistedState';
import type { LangCode, ModuleId, MazzarothModule } from './types';

// Lazy-loaded sovereign workspaces (cuts initial bundle from ~413 kB to <100 kB)
const DatabaseWorkspace = lazy(() => import('./workspaces/DatabaseWorkspace'));
const ConstellationsWorkspace = lazy(() => import('./workspaces/ConstellationsWorkspace'));
const LibrarianWorkspace = lazy(() => import('./workspaces/LibrarianWorkspace'));
const MapsWorkspace = lazy(() => import('./workspaces/MapsWorkspace'));
const AcademyWorkspace = lazy(() => import('./workspaces/AcademyWorkspace'));
const ResearchWorkspace = lazy(() => import('./workspaces/ResearchWorkspace'));
const HabitsWorkspace = lazy(() => import('./workspaces/HabitsWorkspace'));
const DatascienceWorkspace = lazy(() => import('./workspaces/DatascienceWorkspace'));
const BibleWorkspace = lazy(() => import('./workspaces/BibleWorkspace'));
const EgwWorkspace = lazy(() => import('./workspaces/EgwWorkspace'));
const JymWorkspace = lazy(() => import('./workspaces/JymWorkspace'));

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
    egw: { name: 'EGWライブラリー', tagline: '各時代の争いシリーズ・教育・健康書籍コレクション', description: 'オフライン書籍閲覧、引用検索、個人メモ管理。' },
    jym: { name: 'JYM 青年・パスファインダー', tagline: 'クラス別カリキュラム・技能章・教育アーカイブ', description: 'パスファインダー＆アドベンチャラーの学習進捗とアーカイブ。' },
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
    egw: { name: 'Biblioteca EGW', tagline: 'Colección de libros y escritos offline', description: 'Lectura sin conexión, citas y notas de estudio.' },
    jym: { name: 'JYM Ministerio Juvenil', tagline: 'Clases, especialidades y currículo juvenil', description: 'Guías de Conquistadores, Aventureros y archivo local.' },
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
    egw: { name: 'Bibliothèque EGW', tagline: 'Collection de livres hors-ligne', description: 'Lecture, recherche FTS5 et notes personnelles.' },
    jym: { name: 'JYM Ministère Jeunesse', tagline: 'Classes, distinctions et programme éducatif', description: 'Suivi Explorateurs, Aventuriers et ressources locales.' },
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
    egw: { name: 'مكتبة EGW', tagline: 'مجموعة كتب ومؤلفات دون إنترنت', description: 'قراءة محلية وبحث نصي وملاحظات دراسة.' },
    jym: { name: 'خدمة الناشئة JYM', tagline: 'مناهج وفصول ومهارات كشفية وتعليمية', description: 'تقدم الفصول والأوسمة والمواد التعليمية المحلية.' },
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
  },
  {
    id: 'egw',
    name: 'EGW',
    author: 'ALARTIST40',
    version: '1.0.0',
    nextVersion: null,
    updated: 'Dec 7, 2026',
    accent: '#f59e0b',
    hoverBg: '#1c150e',
    tagline: 'Conflict of the Ages, Devotional & Health Book Collection',
    description: 'Offline EGW library with FTS5 archive recall, Scripture anchors, and study notes.',
    overview:
      'Dedicated offline reader and study workspace for the Conflict of the Ages series, Steps to Christ, Education, and Ministry of Healing.',
    bundleSize: '42 MB',
    releaseNote: 'Initial release with 10 core volumes, local FTS5 search, and personal study notes.',
    updating: false,
    downloadedMb: 42,
    totalMb: 42,
    slides: ['Conflict of the Ages Shelf', 'Scripture-Anchored Reading', 'Local FTS5 & AI Synthesis'],
    features: [
      { num: '01', title: 'Curated EGW Shelf', desc: 'Filter across Conflict, Devotional, and Education & Health series.' },
      { num: '02', title: 'Vault FTS5 Search', desc: 'Cross-search your local SQLite archive for matching chapters and quotes.' },
      { num: '03', title: 'Offline Study Notes', desc: 'Persist personal notes per volume locally without internet.' }
    ]
  },
  {
    id: 'jym',
    name: 'JYM',
    author: 'ALARTIST40',
    version: '1.0.0',
    nextVersion: null,
    updated: 'Dec 7, 2026',
    accent: '#38bdf8',
    hoverBg: '#0f1926',
    tagline: 'Junior Youth Ministry books, classes & educational curriculum',
    description: 'Pathfinder & Adventurer classes, honors archive, and XP-linked checklists.',
    overview:
      'Interactive curriculum hub for Junior Youth Ministry—covering Friend through Guide and Adventurer classes, outdoor honors, and educational books.',
    bundleSize: '36 MB',
    releaseNote: 'Added 8 class tracks, live Pathfinder honors search, and Habits XP integration.',
    updating: false,
    downloadedMb: 36,
    totalMb: 36,
    slides: ['Pathfinder & Adventurer Classes', 'Interactive Requirement Checklists', 'Honors & Fieldcraft Archive'],
    features: [
      { num: '01', title: 'Class Curriculum Tracks', desc: 'Step-by-step checklists from Busy Bee & Friend through Guide.' },
      { num: '02', title: 'Honors & Archive Search', desc: 'Query Pathfinder honors, knots, astronomy, and outdoor guides offline.' },
      { num: '03', title: 'Habits XP Integration', desc: 'Completing class requirements awards XP & Gold in Habits.' }
    ]
  }
];

interface DataPackItem {
  id: string;
  name: string;
  theme: string;
  format: 'SQLITE' | 'JSON' | 'PMTILES';
  size: string;
  accent: string;
  source: 'LOCAL' | 'REPO' | 'CUSTOM';
  installed: boolean;
  desc: string;
}

const INITIAL_DATA_PACKS: DataPackItem[] = [
  { id: 'pack-bible', name: 'Bible Core (66 Languages)', theme: 'SCRIPTURE', format: 'JSON', size: '142 MB', accent: '#facc15', source: 'LOCAL', installed: true, desc: '226 offline Bible translations across 66 languages for Bible & Datascience.' },
  { id: 'pack-jym', name: 'Pathfinder & Adventurer JYM', theme: 'YOUTH MINISTRY', format: 'SQLITE', size: '48 MB', accent: '#38bdf8', source: 'LOCAL', installed: true, desc: 'Multilingual Pathfinder honors, class guides & Adventurer curriculum.' },
  { id: 'pack-survival', name: 'US Army Survival & Fieldcraft', theme: 'SURVIVAL', format: 'SQLITE', size: '36 MB', accent: '#34d399', source: 'LOCAL', installed: true, desc: 'FM 21-76 wilderness survival, water purification, shelter & navigation.' },
  { id: 'pack-astro', name: 'Astronomy & Hipparcos Sky', theme: 'ASTRONOMY', format: 'JSON', size: '64 MB', accent: '#60a5fa', source: 'LOCAL', installed: true, desc: '88 IAU constellations, Stellarium lore & Hipparcos bright star catalog.' },
  { id: 'pack-med', name: 'Medical & Clinical Notes', theme: 'HEALTH', format: 'SQLITE', size: '54 MB', accent: '#f87171', source: 'LOCAL', installed: true, desc: 'Armando Hasudungan anatomy, physiology & field clinical reference.' },
  { id: 'pack-ted', name: 'TED Youth & Honors Corpus', theme: 'EDUCATION', format: 'SQLITE', size: '29 MB', accent: '#a78bfa', source: 'LOCAL', installed: true, desc: 'Curated youth science, leadership & educational study briefings.' },
  { id: 'pack-egw', name: 'EGW Conflict & Health Pack', theme: 'EGW LIBRARY', format: 'SQLITE', size: '42 MB', accent: '#f59e0b', source: 'REPO', installed: true, desc: 'Conflict of the Ages, Steps to Christ, Education & Ministry of Healing.' },
  { id: 'pack-world-map', name: 'World Vector Globe', theme: 'MAPS', format: 'PMTILES', size: '68 MB', accent: '#2dd4bf', source: 'LOCAL', installed: true, desc: 'Offline 3D globe coastlines, borders & 195-country vector overview.' },
  { id: 'pack-japan-map', name: 'Japan Street Pack (z14)', theme: 'MAPS', format: 'PMTILES', size: '1.59 GB', accent: '#ec4899', source: 'LOCAL', installed: true, desc: 'Detailed offline street-level vector tiles for Tokyo, Kyoto, Osaka & Japan.' },
  { id: 'pack-lex', name: 'Multilingual Interlinear Lexicon', theme: 'LEXICON', format: 'SQLITE', size: '195 MB', accent: '#c084fc', source: 'REPO', installed: false, desc: 'Optional Hebrew, Greek & Japanese morphological root dictionary.' },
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
    case 'egw':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <path d="M7 9h9a2 2 0 0 1 2 2v17a2 2 0 0 0-2-2H7V9z" />
          <path d="M29 9h-9a2 2 0 0 0-2 2v17a2 2 0 0 1 2-2h9V9z" />
          <path d="M12 14h2M22 14h2" />
        </svg>
      );
    case 'jym':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <polygon points="18,7 29,27 7,27" />
          <line x1="18" y1="14" x2="18" y2="23" />
          <line x1="14" y1="19" x2="22" y2="19" />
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


export default function App() {
  const [lang, setLang] = usePersistedState<LangCode>('mazzaroth_lang', 'en');
  const [activeTab, setActiveTab] = useState<'apps' | 'packs'>('apps');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'suite' | 'az' | 'recent'>('suite');
  const [searchQuery, setSearchQuery] = useState('');
  const [fontScale, setFontScale] = useState(100);
  const [bookmarked, setBookmarked] = usePersistedState<Record<string, boolean>>('mazzaroth_bookmarks', {});
  const [powerMode, setPowerMode] = usePersistedState<PowerMode>('mazzaroth_power_mode', 'performance');
  const [pinnedCoords, setPinnedCoords] = useState<PinnedCoords | null>(null);
  const [academySeed, setAcademySeed] = useState<AcademySeed | null>(null);
  const [modules, setModules] = useState<MazzarothModule[]>(MAZZAROTH_MODULES);
  const [activeModuleId, setActiveModuleId] = useState<ModuleId | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [navTarget, setNavTarget] = useState<CommandTarget | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [rewardToast, setRewardToast] = useState<RewardEvent | null>(null);
  const [sfxProfile, setSfxProfile] = useState<SoundProfile>(getSoundProfile());
  const cycleSfxProfile = () => {
    const order: SoundProfile[] = ['crystal', 'mechanical', 'wood', 'muted'];
    const next = order[(order.indexOf(sfxProfile) + 1) % order.length];
    setSfxProfile(next);
    setSoundProfile(next);
    if (next !== 'muted') playToggle();
  };
  const [launcherTheme, setLauncherTheme] = useState<'royal' | 'cream'>(() => {
    try {
      return localStorage.getItem('mazzaroth_launcher_theme') === 'cream' ? 'cream' : 'royal';
    } catch {
      return 'royal';
    }
  });
  const toggleLauncherTheme = () => {
    const next = launcherTheme === 'royal' ? 'cream' : 'royal';
    setLauncherTheme(next);
    playToggle();
    try { localStorage.setItem('mazzaroth_launcher_theme', next); } catch {}
  };
  const isCream = launcherTheme === 'cream';
  const [dataPacks, setDataPacks] = useState<DataPackItem[]>(() => {
    try {
      const saved = localStorage.getItem('mazzaroth_datapacks');
      return saved ? JSON.parse(saved) : INITIAL_DATA_PACKS;
    } catch {
      return INITIAL_DATA_PACKS;
    }
  });
  const customPackInputRef = React.useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('mazzaroth_datapacks', JSON.stringify(dataPacks));
    } catch {}
  }, [dataPacks]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        playToggle();
        setCmdOpen((o) => !o);
      }
    };
    const onGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, [role="button"], label')) {
        playClick();
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('click', onGlobalClick, true);
    const offReward = onHabitsReward((ev) => {
      playSuccess();
      setRewardToast(ev);
      setTimeout(() => setRewardToast((cur) => (cur === ev ? null : cur)), 3600);
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onGlobalClick, true);
      offReward();
    };
  }, []);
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
    <SuiteProvider
      theme={launcherTheme}
      lang={lang}
      powerMode={powerMode}
      pinnedCoords={pinnedCoords}
      academySeed={academySeed}
      setPinnedCoords={setPinnedCoords}
      sendToAcademy={(seed) => {
        setAcademySeed(seed);
        setActiveModuleId('academy');
      }}
      clearAcademySeed={() => setAcademySeed(null)}
    >
    <div
      dir={t.dir}
      className={`${powerMode === 'field' ? 'field-power-mode ' : ''}${
        activeModule ? 'h-screen overflow-hidden' : 'min-h-screen'
      } ${isCream ? 'suite-cream bg-[#fbf5e9] text-[#1e1b18]' : 'bg-[#0b0812] text-[#f6f3ff]'} flex flex-col font-sans selection:bg-[#facc15] selection:text-[#0b0812]`}
    >
      {/* TOP BAR: MAZZAROTH BRANDING + THEME + LANGUAGE + READABILITY SCALE */}
      <header
        className={`h-12 border-b flex items-center justify-between shrink-0 ${
          isCream ? 'border-[#1e1b18] bg-[#facc15] text-[#1e1b18]' : 'border-[#281f3d] bg-[#0e0a17]'
        }`}
      >
        <div className="flex items-center h-full">
          <button
            onClick={() => setActiveModuleId(null)}
            className={`h-full px-5 border-r flex items-center gap-2.5 font-extrabold tracking-[0.16em] text-sm transition-colors ${
              isCream
                ? 'border-[#1e1b18] text-[#1e1b18] hover:bg-[#eab308]'
                : 'border-[#281f3d] text-[#facc15] hover:bg-[#161026]'
            }`}
          >
            MAZZAROTH
          </button>
          <span className="px-4 font-mono text-[0.65rem] tracking-[0.2em] text-[#8f84ab] hidden sm:inline">
            {activeModule ? `${activeModule.name.toUpperCase()} · OFFLINE MODULE` : t.suiteSub}
          </span>
        </div>

        <div className="flex items-center h-full">
          {/* Global Command Palette Trigger (⌘K) */}
          <div className={`h-full px-3 border-l flex items-center ${!activeModule && isCream ? 'border-[#1e1b18]' : 'border-[#281f3d]'}`}>
            <button
              onClick={() => setCmdOpen(true)}
              className={`px-2.5 py-1 border font-mono text-[0.62rem] rounded flex items-center gap-1.5 transition-colors ${
                !activeModule && isCream
                  ? 'border-[#1e1b18] bg-[#fdf9f0] text-[#1e1b18] hover:bg-white'
                  : 'border-[#34284f] hover:border-[#facc15] bg-[#110d1b] text-[#c4b8e0] hover:text-[#facc15]'
              }`}
              title="Open Command Palette (Ctrl+K / ⌘K)"
            >
              <span>Search Suite</span>
              <span className={`px-1 py-0.5 text-[0.55rem] rounded ${!activeModule && isCream ? 'bg-[#1e1b18] text-[#facc15]' : 'bg-[#1b142b] text-[#facc15]'}`}>⌘K</span>
            </button>
          </div>

          {/* Language Dropdown */}
          <div className={`h-full px-3 border-l flex items-center ${!activeModule && isCream ? 'border-[#1e1b18]' : 'border-[#281f3d]'}`}>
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
              btnClass={`h-7 px-2.5 font-mono text-[0.65rem] tracking-wider rounded ${
                !activeModule && isCream ? 'bg-[#fdf9f0] border border-[#1e1b18] text-[#1e1b18]' : 'bg-transparent hover:bg-[#171126] text-[#e5def7]'
              }`}
              menuClass={!activeModule && isCream ? 'bg-[#fdf9f0] border border-[#1e1b18] text-[#1e1b18] font-mono text-[0.65rem] rounded-lg' : 'bg-[#110d1b] border border-[#34284f] text-[#e5def7] font-mono text-[0.65rem] rounded-lg'}
              align="right"
            />
          </div>

          {/* Readability Font Scaling + Tactile SFX + Launcher Theme Toggle */}
          <div className={`h-full px-3 border-l hidden md:flex items-center gap-2 font-mono text-[0.65rem] ${!activeModule && isCream ? 'border-[#1e1b18] text-[#1e1b18]' : 'border-[#281f3d] text-[#988eb0]'}`}>
            <button onClick={() => setFontScale((s) => Math.max(85, s - 5))} className="hover:opacity-70">
              A-
            </button>
            <span>{fontScale}%</span>
            <button onClick={() => setFontScale((s) => Math.min(125, s + 5))} className="hover:opacity-70">
              A+
            </button>
            <button
              onClick={() => {
                setPowerMode((p) => (p === 'performance' ? 'field' : 'performance'));
                playToggle();
              }}
              title="Toggle Power Mode: Performance (full 3D) vs Field / Low-Power (75% fewer particles, no glow blurs)"
              className={`px-2 py-0.5 border rounded text-[0.58rem] font-bold transition-colors ${
                powerMode === 'field'
                  ? 'border-[#34d399] bg-[#34d399]/15 text-[#34d399]'
                  : isCream
                    ? 'border-[#1e1b18]/40 bg-[#fdf9f0] text-[#1e1b18]'
                    : 'border-[#34284f] bg-[#161026] text-[#c4b8e0] hover:border-[#facc15]'
              }`}
            >
              {powerMode === 'field' ? '🔋 FIELD' : '⚡ PERF'}
            </button>
            <button
              onClick={toggleLauncherTheme}
              title="Switch Launcher Theme (Royal Dark / Editorial Cream)"
              className={`ml-1 px-2 py-0.5 border rounded text-[0.58rem] font-bold transition-colors ${
                isCream
                  ? 'border-[#1e1b18] bg-[#f97316] text-white'
                  : 'border-[#34284f] bg-[#161026] text-[#facc15] hover:border-[#facc15]'
              }`}
            >
              {isCream ? '☀ CREAM' : '🌙 NIGHT'}
            </button>
            <button
              onClick={cycleSfxProfile}
              title="Cycle Sound Theme (Crystal / Mechanical / Soft Wood / Muted)"
              className={`px-2 py-0.5 border rounded text-[0.58rem] transition-colors ${
                sfxProfile !== 'muted'
                  ? isCream
                    ? 'border-[#1e1b18] bg-[#1e1b18] text-[#facc15]'
                    : 'border-[#34d399]/60 text-[#34d399] bg-[#34d399]/10'
                  : 'border-current/30 opacity-60'
              }`}
            >
              {sfxProfile === 'crystal' ? '🔊 CRYSTAL' : sfxProfile === 'mechanical' ? '⌨ MECH' : sfxProfile === 'wood' ? '🪵 WOOD' : '🔇 MUTE'}
            </button>
          </div>
        </div>
      </header>

      {/* ACTIVE MODULE WORKSPACE OR LAUNCHER GRID */}
      {activeModule ? (
        <div key={activeModule.id} className="mazzaroth-enter flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className={`h-11 px-4 border-b flex items-center justify-between shrink-0 ${isCream ? 'border-[#1e1b18] bg-[#f4ebd9]' : 'border-[#281f3d] bg-[#110d1b]'}`}>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  playBack();
                  setActiveModuleId(null);
                }}
                className={`px-3 py-1 border font-mono text-[0.65rem] tracking-wider transition-colors ${
                  isCream ? 'border-[#1e1b18] bg-[#fdf9f0] text-[#1e1b18] hover:bg-[#f97316] hover:text-white' : 'border-[#34284f] hover:border-[#facc15] text-[#e5def7] hover:text-[#facc15]'
                }`}
              >
                {t.backLauncher}
              </button>
              <span className={`text-sm font-bold ${isCream ? 'text-[#c2410c]' : 'text-[#facc15]'}`}>{activeModule.name}</span>
              <span className={`font-mono text-[0.65rem] ${isCream ? 'text-[#57534e]' : 'text-[#8f84ab]'}`}>V{activeModule.version}</span>
            </div>
            <span className="font-mono text-[0.6rem] tracking-widest text-[#34d399] hidden sm:inline">
              OFFLINE NODE ACTIVE
            </span>
          </div>

          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center bg-[#07050c] font-mono text-xs text-[#988eb0] gap-2">
                <span className="w-2 h-2 rounded-full bg-[#facc15] animate-pulse" />
                <span>Loading {activeModule.name}...</span>
              </div>
            }
          >
            {activeModule.id === 'database' && <DatabaseWorkspace initialQuery={navTarget?.query} />}
            {activeModule.id === 'constellations' && <ConstellationsWorkspace initialConstellation={navTarget?.constellation} />}
            {activeModule.id === 'librarian' && <LibrarianWorkspace />}
            {activeModule.id === 'maps' && <MapsWorkspace initialPlaceId={navTarget?.mapPlaceId} />}
            {activeModule.id === 'academy' && <AcademyWorkspace />}
            {activeModule.id === 'research' && <ResearchWorkspace />}
            {activeModule.id === 'habits' && <HabitsWorkspace />}
            {activeModule.id === 'datascience' && (
              <DatascienceWorkspace
                onOpenBibleRef={(b, c, v) => {
                  setNavTarget({ moduleId: 'bible', bibleRef: { book: b, chapter: c, verse: v } });
                  setActiveModuleId('bible');
                }}
              />
            )}
            {activeModule.id === 'bible' && <BibleWorkspace initialRef={navTarget?.bibleRef} />}
            {activeModule.id === 'egw' && <EgwWorkspace />}
            {activeModule.id === 'jym' && <JymWorkspace />}
          </Suspense>
        </div>
      ) : (
        <>
          {/* LAUNCHER CONTROL TOOLBAR */}
          <div className={`launcher-toolbar px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${isCream ? 'border-[#1e1b18] bg-[#f4ebd9]' : 'border-[#281f3d] bg-[#0b0812]'}`}>
            <div className="flex items-center gap-2">
              <div className={`inline-flex border ${isCream ? 'border-[#1e1b18] bg-[#fdf9f0]' : 'border-[#2c2244] bg-[#110d1b]'}`}>
                <button
                  onClick={() => setActiveTab('apps')}
                  className={`px-3.5 py-1.5 font-mono text-[0.65rem] font-bold tracking-[0.14em] uppercase transition-colors ${
                    activeTab === 'apps'
                      ? isCream ? 'bg-[#f97316] text-white' : 'bg-[#facc15] text-[#0b0812]'
                      : isCream ? 'text-[#1e1b18] hover:bg-black/5' : 'text-[#988eb0] hover:text-white'
                  }`}
                >
                  {t.appsTab}
                </button>
                <button
                  onClick={() => setActiveTab('packs')}
                  className={`px-3.5 py-1.5 font-mono text-[0.65rem] font-bold tracking-[0.14em] uppercase transition-colors ${
                    activeTab === 'packs'
                      ? isCream ? 'bg-[#f97316] text-white' : 'bg-[#facc15] text-[#0b0812]'
                      : isCream ? 'text-[#1e1b18] hover:bg-black/5' : 'text-[#988eb0] hover:text-white'
                  }`}
                >
                  {t.packsTab}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={async () => {
                  if (checkingUpdates) return;
                  setCheckingUpdates(true);
                  setUpdateStatus('CHECKING MANIFEST...');
                  try {
                    const res = await api.checkUpdates();
                    const remoteMods: any[] = res?.manifest?.modules || [];
                    if (remoteMods.length) {
                      setModules((prev) =>
                        prev.map((m) => {
                          const rm = remoteMods.find((x) => x.id === m.id);
                          if (rm && rm.version && rm.version !== m.version.replace(/^v/, '')) {
                            return { ...m, updating: true, nextVersion: `v${rm.version}` };
                          }
                          return m;
                        })
                      );
                    }
                    if (res?.update_available) {
                      const art = res?.manifest?.artifacts?.[res.arch_key];
                      if (art?.url && art?.sha256) {
                        setUpdateStatus(`DOWNLOADING v${res.latest_version}...`);
                        await api.applyUpdate('launcher', res.latest_version, art.url, art.sha256);
                        setUpdateStatus(`VERIFIED v${res.latest_version} ✓`);
                      } else {
                        setUpdateStatus(`UPDATE v${res.latest_version} READY`);
                      }
                    } else {
                      setUpdateStatus(`${t.upToDate} (v${res?.current_version || '0.1.0'})`);
                    }
                  } catch {
                    setUpdateStatus(`${t.upToDate} (OFFLINE)`);
                  } finally {
                    setCheckingUpdates(false);
                  }
                }}
                title="Check GitHub Release manifest.json for Launcher & Module updates (SHA-256 verified)"
                className={`px-3.5 py-1.5 font-mono text-[0.65rem] font-bold tracking-[0.14em] uppercase transition-colors ${
                  updatingCount > 0
                    ? 'bg-[#facc15] text-[#0b0812] hover:bg-[#fde047]'
                    : isCream
                    ? 'bg-[#fdf9f0] text-[#1e1b18] border border-[#1e1b18]'
                    : 'bg-[#2a2315] text-[#eab308] border border-[#4d3f1d]'
                }`}
              >
                {updateStatus || (updatingCount > 0 ? t.updateBtn(updatingCount) : t.upToDate)}
              </button>

              <div className="flex items-center gap-1.5">
                <span className={`font-mono text-[0.6rem] tracking-widest ${isCream ? 'text-[#4a443c]' : 'text-[#7c7099]'}`}>{t.sortLabel}</span>
                <ThemedSelect
                  value={sortBy}
                  onChange={(v) => setSortBy(v as typeof sortBy)}
                  options={[
                    { value: 'suite', label: 'Suite Order' },
                    { value: 'az', label: 'Name (A–Z)' },
                    { value: 'recent', label: 'Recently Updated' },
                  ]}
                  btnClass={`h-8 px-2.5 border text-xs rounded ${isCream ? 'bg-[#fdf9f0] border-[#1e1b18] text-[#1e1b18]' : 'bg-[#110d1b] border-[#2c2244] text-white'}`}
                  menuClass={isCream ? 'bg-[#fdf9f0] border border-[#1e1b18] text-[#1e1b18] text-xs rounded-lg' : 'bg-[#110d1b] border border-[#34284f] text-white text-xs rounded-lg'}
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
                              onClick={() => {
                        playOpen();
                        setActiveModuleId(mod.id);
                      }}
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
            <div className="flex-1 flex flex-col">
              {/* Modular Data Packs Toolbar */}
              <div className={`launcher-toolbar px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${isCream ? 'border-[#1e1b18] bg-[#f4ebd9]' : 'border-[#281f3d] bg-[#0e0a17]'}`}>
                <span className={`font-mono text-[0.62rem] ${isCream ? 'text-[#4a443c]' : 'text-[#988eb0]'}`}>
                  MODULAR OFFLINE PACKS · PICK ONLY THE DATABASES YOU NEED OR IMPORT CUSTOM SQLITE (.DB / .PMTILES)
                </span>
                <div className="flex items-center gap-2">
                  <input
                    ref={customPackInputRef}
                    type="file"
                    accept=".db,.sqlite,.sqlite3,.pmtiles,.json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const sizeMb = Math.max(1, Math.round(f.size / (1024 * 1024)));
                      const fmt = f.name.endsWith('.pmtiles') ? 'PMTILES' : f.name.endsWith('.json') ? 'JSON' : 'SQLITE';
                      const alias = f.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_]/g, '_');
                      api.mountPack(alias, `data/${f.name}`).catch(() => {});
                      setDataPacks((prev) => [
                        {
                          id: `custom-${Date.now()}`,
                          name: f.name.replace(/\.[^.]+$/, ''),
                          theme: 'USER CUSTOM',
                          format: fmt,
                          size: `${sizeMb} MB`,
                          accent: '#34d399',
                          source: 'CUSTOM',
                          installed: true,
                          desc: `User-imported local pack (${f.name}). Ready for offline queries.`,
                        },
                        ...prev,
                      ]);
                      playSuccess();
                      e.target.value = '';
                    }}
                  />
                  <button
                    onClick={() => customPackInputRef.current?.click()}
                    className="px-3 py-1 bg-[#facc15] text-[#0b0812] font-mono text-[0.62rem] font-bold uppercase hover:bg-[#fde047]"
                  >
                    + IMPORT SQLITE / PACK
                  </button>
                </div>
              </div>

              {/* 5-Column Compact Data Pack Cards (Matching Image 3 App Card Density) */}
              <main className={`flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 content-start border-l ${isCream ? 'border-[#1e1b18]' : 'border-[#281f3d]'}`}>
                {dataPacks
                  .filter((pk) => {
                    const q = searchQuery.trim().toLowerCase();
                    return !q || pk.name.toLowerCase().includes(q) || pk.theme.toLowerCase().includes(q) || pk.desc.toLowerCase().includes(q);
                  })
                  .map((pk) => (
                    <article
                      key={pk.id}
                      className={`p-3.5 border-r border-b transition-colors flex flex-col justify-between gap-2.5 ${
                        isCream
                          ? 'border-[#1e1b18] bg-[#fdf9f0] hover:bg-[#f5ebd6]'
                          : 'border-[#281f3d] bg-[#110d1b] hover:bg-[#171226]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between font-mono text-[0.58rem] tracking-wider">
                          <span style={{ color: isCream ? '#c2410c' : pk.accent }}>{pk.format} · {pk.theme}</span>
                          <span className={isCream ? 'text-[#57534e]' : 'text-[#8f84ab]'}>{pk.size}</span>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <div
                            style={{ backgroundColor: pk.accent }}
                            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 shadow-inner font-mono text-[10px] font-extrabold text-[#0b0812]"
                          >
                            {pk.format === 'PMTILES' ? 'MAP' : pk.format === 'JSON' ? 'JSN' : 'DB'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className={`text-xs font-bold leading-tight truncate ${isCream ? 'text-[#1e1b18]' : 'text-white'}`}>{pk.name}</h3>
                              <span className={`px-1 py-0.5 border font-mono text-[0.5rem] uppercase ${isCream ? 'bg-[#f5ebd6] border-[#1e1b18]/30 text-[#1e1b18]' : 'bg-[#1b142b] border-[#2f2447] text-[#facc15]'}`}>
                                {pk.source}
                              </span>
                            </div>
                            <p className={`text-[0.68rem] line-clamp-2 mt-0.5 leading-snug ${isCream ? 'text-[#4a443c]' : 'text-[#988eb0]'}`}>{pk.desc}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          onClick={() => {
                            playToggle();
                            setDataPacks((prev) =>
                              prev.map((x) => (x.id === pk.id ? { ...x, installed: !x.installed } : x))
                            );
                          }}
                          className={`flex-1 h-7 border font-mono text-[0.6rem] font-bold tracking-[0.1em] uppercase transition-colors ${
                            pk.installed
                              ? isCream
                                ? 'border-[#1e1b18] bg-[#e7decb] text-[#1e1b18] hover:bg-[#ef4444] hover:text-white'
                                : 'border-[#34d399]/60 bg-[#34d399]/10 text-[#34d399] hover:bg-[#ef4444]/15 hover:text-[#f87171] hover:border-[#f87171]/60'
                              : isCream
                              ? 'border-[#1e1b18] bg-[#f97316] text-white hover:bg-[#ea580c]'
                              : 'border-[#facc15] bg-[#facc15] text-[#0b0812] hover:bg-[#fde047]'
                          }`}
                        >
                          {pk.installed ? 'INSTALLED ✓' : 'DOWNLOAD'}
                        </button>
                      </div>
                    </article>
                  ))}
              </main>
            </div>
          )}

          {/* LAUNCHER FOOTER */}
          <footer className="h-8 px-4 border-t border-[#281f3d] bg-[#0e0a17] flex items-center justify-between font-mono text-[0.6rem] tracking-widest text-[#7c7099] shrink-0">
            <span>{t.statusReady}</span>
            <span className="hidden sm:inline">{modules.length} OFFLINE MODULES · {dataPacks.filter((p) => p.installed).length} ACTIVE PACKS · ZERO TELEMETRY</span>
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
    
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onNavigate={(target) => {
          setNavTarget(target);
          setActiveModuleId(target.moduleId as ModuleId);
        }}
      />

      {rewardToast && (
        <div className="fixed bottom-5 right-5 z-[110] bg-[#110d1b]/95 border border-[#34d399] px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 font-mono text-xs text-white">
          <span className="text-[#34d399] font-bold">+{rewardToast.xp} XP · +{rewardToast.gold}G</span>
          <span className="text-[#c4b8e0]">{rewardToast.reason}</span>
        </div>
      )}
    </div>
    </SuiteProvider>
  );
}