import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import * as api from './api';
import { ThemedSelect } from './components/ThemedSelect';
import { CommandPalette, type CommandTarget } from './components/CommandPalette';
import { PillarShell } from './components/PillarShell';
import { parseMazzarothUri } from './utils/deepLinks';
import { TutorialModal } from './components/TutorialModal';
import { CounselorWidget } from './components/CounselorWidget';
import { SystemHygieneBar } from './components/SystemHygieneBar';
import { CommunityLauncherCards } from './components/CommunityVaultModal';
import { ProgressStrip, StatusDot, playInstallCompleteChime } from './components/ProgressStrip';
import { FirstRunWizard } from './components/FirstRunWizard';
import { pruneMazzarothStorage } from './utils/storageLru';
import { onHabitsReward, type RewardEvent } from './utils/habitsReward';
import { playClick, playOpen, playBack, playSuccess, playToggle, getSoundProfile, setSoundProfile, getAmbientMode, setAmbientMode, type SoundProfile, type AmbientMode } from './utils/sfx';
import { SuiteProvider, type PowerMode, type PinnedCoords, type AcademySeed } from './context/SuiteContext';
import { usePersistedState } from './hooks/usePersistedState';
import { ArchitecturalCrosshairs, SketchedCard, EngravedAppIcon, PILLAR_PASTELS, getCardSequencePastel } from './components/ArchitecturalFrame';
import { TopDraftingRuler, LeftDraftingRuler, useDraftingCoords } from './components/DraftingRulers';
import type { LangCode, ModuleId, MazzarothModule, UserTier } from './types';

// Lazy-loaded unified 6-pillar sovereign workspaces
const NebulaWorkspace = lazy(() => import('./workspaces/NebulaWorkspace'));
const AstrolabeWorkspace = lazy(() => import('./workspaces/AstrolabeWorkspace'));
const VesperWorkspace = lazy(() => import('./workspaces/VesperWorkspace'));
const DatascienceWorkspace = lazy(() => import('./workspaces/DatascienceWorkspace'));
const SolsticeWorkspace = lazy(() => import('./workspaces/SolsticeWorkspace'));
const NovaWorkspace = lazy(() => import('./workspaces/NovaWorkspace'));
const LyraWorkspace = lazy(() => import('./workspaces/LyraWorkspace'));
const FieldSuiteWorkspace = lazy(() => import('./workspaces/FieldSuiteWorkspace'));
const GamesWorkspace = lazy(() => import('./workspaces/GamesWorkspace'));
const PythonWorkspace = lazy(() => import('./workspaces/PythonWorkspace'));
const LibraryWorkspace = lazy(() => import('./workspaces/LibraryWorkspace'));
const JymWorkspace = lazy(() => import('./workspaces/JymWorkspace'));
const BotanyWorkspace = lazy(() => import('./workspaces/BotanyWorkspace'));
const AstronomyAlmanacWorkspace = lazy(() => import('./workspaces/AstronomyAlmanacWorkspace'));
const HeliosWorkspace = lazy(() => import('./workspaces/HeliosWorkspace'));
const CadenceWorkspace = lazy(() => import('./workspaces/CadenceWorkspace'));
const LedgerWorkspace = lazy(() => import('./workspaces/LedgerWorkspace'));
const LoomWorkspace = lazy(() => import('./workspaces/LoomWorkspace'));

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
  pt: {
    code: 'PT',
    label: 'PORTUGUÊS',
    dir: 'ltr',
    suiteSub: 'SUÍTE OFFLINE MAZZAROTH',
    appsTab: 'APLICATIVOS',
    packsTab: 'PACOTES DE DADOS',
    updateBtn: (n) => `ATUALIZAR ${n} APP${n === 1 ? '' : 'S'}`,
    upToDate: 'TUDO ATUALIZADO',
    sortLabel: 'ORDENAR',
    searchPlaceholder: 'Buscar aplicativos',
    openBtn: 'ABRIR',
    appDetails: 'DETALHES DO APP',
    featuresHdr: '01 / RECURSOS',
    releaseHdr: '02 / ÚLTIMA VERSÃO',
    statusReady: 'NÓ LOCAL PRONTO · MAZZAROTH POR ALARTIST40',
    backLauncher: '← INICIADOR MAZZAROTH'
  }
};

const MODULE_I18N: Partial<Record<LangCode, Record<ModuleId, { name: string; tagline: string; description: string }>>> = {
  ja: {
    nebula: { name: 'Nebula', tagline: '3D銀河知識・司書AI・リサーチ・書庫', description: '3D銀河＆ニューロン検索、ローカルAI、Drop-to-Wiki、アテネウム書棚。' },
    astrolabe: { name: 'Terra', tagline: 'オフライン地球地図・聖書ルート・植物＆備蓄', description: 'PMTiles世界地図に聖書旅路・Silvae植物・Ledger備蓄を重ねて表示。' },
    vesper: { name: 'Sanctuary', tagline: '聖書66書・ストロング辞典・EGW122冊・賛美歌', description: '多言語並列聖書、原語辞典、EGW書庫、Cadence賛美歌。' },
    spectra: { name: 'Spectra', tagline: '聖書データ可視化＆Chronos年表・SQLiteラボ', description: '相互参照・預言・系図グラフ、Chronos年表、SQLiteクエリ実行。' },
    solstice: { name: 'Academy', tagline: '学習（Tiro/Loom/Logica）＆評価（.mazzpack）', description: '読書教材とクイズ・単語帳の2モード統合アカデミー。' },
    nova: { name: 'Studio', tagline: 'プロシージャル3D＆音声クローンスタジオ', description: '3Dメッシュ.OBJ生成、スプライト切抜、Lyra音声クローン。' },
    lyra: { name: 'Lyra (ライラ)', tagline: '音声クローン・TTS＆STTディクテーション', description: 'オフライン音声クローン作成、Pocket-TTS試聴、Handy音声入力メモ。' },
    field: { name: 'Pharos', tagline: '灯台電力・暗号日誌・モールス/LoRa・SOS', description: '遠征配給計算、暗号日誌、Cursus通信、Helios太陽光計算。' },
    orion: { name: 'Orion', tagline: 'バトルゲーム・速読・習慣トラッカー＆RPG装備', description: 'クロスワード、4人対戦クイズ、GitHub風習慣グリッド＆RPG装備。' },
    pyxis: { name: 'Logica (ロギカ)', tagline: '30 Days of Python 構造化論理アカデミー', description: '構造化思考と30日Python講座。Spectraと連動。' },
    library: { name: 'Athenaeum (アテネウム)', tagline: 'オフライン書棚＆ローカルPDFリーダー', description: 'クラシック・サバイバル・天文書籍の背表紙書棚とPDFリーダー。' },
    jym: { name: 'Tiro (ティロ)', tagline: 'パスファインダー進級・ロープ結び・野外スキル', description: 'パスファインダー進級課題、ロープ結びアニメ、判断ツリー、装備ビルダー。' },
    botany: { name: 'Silvae (シルヴァエ)', tagline: '薬草・山菜・毒草識別マトリックス＆応急', description: '葉・花・季節で検索できるオフライン植物＆野草図鑑。' },
    almanac: { name: 'Caelum (カエルム)', tagline: '天球ドーム・惑星図鑑・日食月食・メシエ天体', description: '2D/3D天球ドーム、8惑星、日食月食シミュレーター、赤色ナイトビジョン搭載の統合天文ハブ。' },
    helios: { name: 'Helios (太陽光計算)', tagline: 'オフグリッド太陽光・LiFePO4蓄電池・配線計算', description: '1日の消費電力・緯度別日照時間・蓄電池容量・銅線電圧降下をオフライン計算。' },
    cadence: { name: 'Cadence (音楽スタジオ)', tagline: '賛美歌集・メトロノーム・音叉・音感訓練', description: 'WebAudio賛美歌再生、メトロノーム、A440基準音、音程トレーニングを収録。' },
    ledger: { name: 'Ledger (備蓄・種子台帳)', tagline: '備蓄食料・固定種バンク・防災キット管理', description: '食料ローテーション期限、種子の発芽寿命、防災装備をオフライン管理。' },
    loom: { name: 'Loom (教材スタジオ)', tagline: 'カスタム学習カード・.mzpack作成スタジオ', description: '独自の学習カードや教材を作成し、Solsticeへ送信または.mzpack書き出し。' },
  },
  es: {
    nebula: { name: 'Nebula', tagline: 'Galaxia 3D, Bibliotecario IA, Investigación y Ateneo', description: 'Núcleo de conocimiento offline con búsqueda FTS5, Drop-to-Wiki y estanterías.' },
    astrolabe: { name: 'Terra', tagline: 'Mapas Orbis Offline, Rutas Bíblicas, Silvae y Ledger', description: 'Mapa terrestre a pantalla completa con rutas bíblicas, pines Silvae e inventario Ledger.' },
    vesper: { name: 'Sanctuary', tagline: 'Biblia 66 libros + Strong, 122 libros EGW y Himnario', description: 'Estudio paralelo de las Escrituras, léxico Strong, biblioteca EGW e himnario.' },
    spectra: { name: 'Spectra', tagline: 'Diagramas bíblicos, Chronos y SQLite Lab', description: 'Gráficos de profecías/genealogía, línea temporal Chronos y SQLite.' },
    solstice: { name: 'Academy', tagline: 'Aprender (Tiro, Loom, Logica) y Evaluación (.mazzpack)', description: 'Academia de 2 modos: lectura de fuentes y cuestionarios .mazzpack.' },
    nova: { name: 'Studio', tagline: 'Estudio 3D .OBJ y Clonación de Voz Lyra', description: 'Sintetiza mallas 3D .OBJ y clona voces sin conexión.' },
    lyra: { name: 'Lyra', tagline: 'Estudio de Clonación de Voz, TTS y Dictado Offline', description: 'Clona voces localmente con Pocket-TTS y dicta notas sin conexión.' },
    field: { name: 'Pharos', tagline: 'Faro de Campo, Bitácora, Cursus Morse/LoRa y Helios', description: 'Raciones, bitácora cifrada, relevo Cursus en Morse/LoRa y energía solar.' },
    orion: { name: 'Orion', tagline: 'Minijuegos RPG, Hábitos y Armería de Personaje', description: 'Crucigrama, lectura rápida, hábitos diarios y armadura RPG.' },
    pyxis: { name: 'Logica', tagline: 'Razonamiento Estructurado y 30 Days of Python', description: 'Lógica algorítmica y 30 lecciones Python conectadas con Spectra.' },
    library: { name: 'Athenaeum', tagline: 'Estantería de Libros y Lector PDF Offline', description: 'Explora libros generales por tema o añade tus propios PDF locales.' },
    jym: { name: 'Tiro', tagline: 'Academia Pathfinder, Nudos y Supervivencia', description: 'Clases progresivas, animador de nudos, primeros auxilios y mochila offline.' },
    botany: { name: 'Silvae', tagline: 'Enciclopedia Botánica y Materia Médica', description: 'Identificación de plantas medicinales, comestibles y tóxicas offline.' },
    almanac: { name: 'Caelum', tagline: 'Domo Celeste 3D, Planetas, Eclipses y Messier', description: 'Centro astronómico unificado con Domo 3D, 8 planetas, eclipses y modo visión nocturna roja.' },
    helios: { name: 'Helios', tagline: 'Calculadora Solar Off-Grid, LiFePO4 y Cableado', description: 'Calcula consumo diario Wh, paneles por latitud, baterías y caída de tensión AWG.' },
    cadence: { name: 'Cadence', tagline: 'Himnario Offline, Metrónomo, Afinador y Oído', description: 'Melodías de himnos WebAudio, metrónomo, diapasón A440 y ejercicios de intervalos.' },
    ledger: { name: 'Ledger', tagline: 'Despensa Familiar, Banco de Semillas y Kit', description: 'Controla rotación de alimentos, germinación de semillas y equipo de emergencia.' },
    loom: { name: 'Loom', tagline: 'Estudio de Tarjetas y Lecciones .mzpack', description: 'Crea mazos personalizados para clases, envíalos a Solstice o expórtalos.' },
  },
  fr: {
    nebula: { name: 'Nebula', tagline: 'Base Galaxie/Neurones, Bibliothécaire IA & Athénée', description: 'Cœur de connaissance hors-ligne avec FTS5, Drop-to-Wiki et bibliothèque.' },
    astrolabe: { name: 'Terra', tagline: 'Cartes Orbis, Routes Bibliques, Silvae & Ledger', description: 'Carte plein écran avec routes bibliques, marqueurs Silvae et inventaire Ledger.' },
    vesper: { name: 'Sanctuary', tagline: 'Bible 66 livres + Strong, 122 livres EGW & Hymnaire', description: 'Lecteur parallèle, lexique Strong, bibliothèque EGW et hymnaire Cadence.' },
    spectra: { name: 'Spectra', tagline: 'Diagrammes bibliques, Chronos & Labo SQLite', description: 'Graphiques prophétiques, chronologie Chronos et requêtes SQLite.' },
    solstice: { name: 'Academy', tagline: 'Apprendre (Tiro, Loom, Logica) & Évaluation (.mazzpack)', description: 'Académie en 2 modes : lecture des sources et quiz .mazzpack.' },
    nova: { name: 'Studio', tagline: 'Studio 3D .OBJ & Clonage Vocal Lyra', description: 'Générez des maillages 3D .OBJ et clonez des voix hors-ligne.' },
    lyra: { name: 'Lyra', tagline: 'Studio Vocal Hors-Ligne (Clonage TTS & Dictée STT)', description: 'Clonez des voix localement avec Pocket-TTS et dictez vos notes.' },
    field: { name: 'Pharos', tagline: 'Journal de Terrain, Relais Cursus & Solaire Helios', description: 'Rations, journal chiffré, relais Cursus Morse/LoRa et calcul solaire.' },
    orion: { name: 'Orion', tagline: 'Mini-Jeux RPG, Habitudes & Armurerie', description: 'Mots croisés, lecture rapide, suivi d’habitudes et équipement RPG.' },
    pyxis: { name: 'Logica', tagline: 'Logique Structurée & 30 Days of Python', description: 'Pensée algorithmique et 30 leçons Python liées à Spectra.' },
    library: { name: 'Athenaeum', tagline: 'Bibliothèque Visuelle & Lecteur PDF', description: 'Rayonnages thématiques hors-ligne et lecteur PDF personnel.' },
    jym: { name: 'Tiro', tagline: 'Académie Explorateurs, Nœuds & Secourisme', description: 'Classes progressives, animateur de nœuds et équipement de camp.' },
    botany: { name: 'Silvae', tagline: 'Encyclopédie Botanique & Matrice Visuelle', description: 'Plantes médicinales, comestibles et sosies toxiques hors-ligne.' },
    almanac: { name: 'Caelum', tagline: 'Dôme Céleste 3D, Planètes, Éclipses & Messier', description: 'Hub astronomique unifié avec Dôme 3D, 8 planètes, éclipses et vision nocturne rouge.' },
    helios: { name: 'Helios', tagline: 'Calculateur Solaire Hors-Réseau & LiFePO4', description: 'Dimensionnez panneaux solaires, batteries LiFePO4 et section de câbles AWG hors-ligne.' },
    cadence: { name: 'Cadence', tagline: 'Hymnaire, Métronome, Accordeur & Oreille', description: 'Mélodies d’hymnes WebAudio, métronome précis, diapason A440 et exercices d’intervalles.' },
    ledger: { name: 'Ledger', tagline: 'Garde-Manger, Banque de Graines & Kit Urgence', description: 'Suivez les dates de rotation, la germination des semences et vos kits d’urgence.' },
    loom: { name: 'Loom', tagline: 'Studio de Fiches & Cours .mzpack', description: 'Créez vos propres jeux de fiches pour Solstice ou exportez des paquets .mzpack.' },
  },
  pt: {
    nebula: { name: 'Nebula', tagline: 'Galáxia 3D, Bibliotecário IA, Pesquisa e Ateneu', description: 'Núcleo de conhecimento offline com busca FTS5, Drop-to-Wiki e estantes.' },
    astrolabe: { name: 'Terra', tagline: 'Mapas Orbis, Rotas Bíblicas, Silvae e Ledger', description: 'Mapa em tela cheia com rotas bíblicas, pinos Silvae e inventário Ledger.' },
    vesper: { name: 'Sanctuary', tagline: 'Bíblia 66 Livros, Strong, 122 Livros EGW e Hinário', description: 'Leitura paralela com verbetes Strong, livros EGW e hinário Cadence.' },
    spectra: { name: 'Spectra', tagline: 'Diagramas Bíblicos, Chronos e SQLite Lab', description: 'Gráficos de profecias, linha do tempo Chronos e consultas SQLite.' },
    solstice: { name: 'Academy', tagline: 'Aprender (Tiro, Loom, Logica) e Avaliação (.mazzpack)', description: 'Academia em 2 modos: leitura de fontes e questionários .mazzpack.' },
    nova: { name: 'Studio', tagline: 'Estúdio 3D .OBJ e Clonagem de Voz Lyra', description: 'Crie malhas 3D .OBJ e clone vozes localmente sem internet.' },
    lyra: { name: 'Lyra', tagline: 'Estúdio de Voz Offline (Clonagem TTS e Ditado STT)', description: 'Clone vozes offline com Pocket-TTS e dite notas localmente.' },
    field: { name: 'Pharos', tagline: 'Diário de Campo, Relé Cursus e Solar Helios', description: 'Cálculo de rações, transmissor Morse Cursus, LoRa e energia solar.' },
    orion: { name: 'Orion', tagline: 'Minijogos RPG, Hábitos e Arsenal', description: 'Palavras cruzadas, leitura rápida, rastreador de hábitos e arsenal RPG.' },
    pyxis: { name: 'Logica', tagline: 'Lógica Estruturada e 30 Days of Python', description: 'Pensamento algorítmico e 30 aulas Python ligadas ao Spectra.' },
    library: { name: 'Athenaeum', tagline: 'Estante de Livros e Leitor PDF Offline', description: 'Estante interativa com favoritos e leitura direta de PDFs locais.' },
    jym: { name: 'Tiro', tagline: 'Academia Desbravadores, Nós e Sobrevivência', description: 'Classes progressivas, animador de nós e kit de acampamento offline.' },
    botany: { name: 'Silvae', tagline: 'Enciclopédia Botânica e Matéria Médica', description: 'Identificação offline de plantas medicinais, comestíveis e tóxicas.' },
    almanac: { name: 'Caelum', tagline: 'Domo Celeste 3D, Planetas, Eclipses e Messier', description: 'Centro astronômico unificado com Domo 3D, 8 planetas, eclipses e visão noturna vermelha.' },
    helios: { name: 'Helios', tagline: 'Calculadora Solar Off-Grid, LiFePO4 e Fiação', description: 'Calcule consumo diário Wh, painéis solares, baterias LiFePO4 e queda de tensão AWG.' },
    cadence: { name: 'Cadence', tagline: 'Hinário Offline, Metrônomo, Afinador e Ouvido', description: 'Melodias de hinos via WebAudio, metrônomo, diapasão A440 e treino de intervalos.' },
    ledger: { name: 'Ledger', tagline: 'Despensa Familiar, Banco de Sementes e Kit', description: 'Controle rotação de alimentos, validade de sementes e kits de emergência offline.' },
    loom: { name: 'Loom', tagline: 'Estúdio de Cartões e Lições .mzpack', description: 'Crie baralhos de estudo personalizados para o Solstice ou exporte pacotes .mzpack.' },
  },
};

const TRIAL_MODULE_IDS = new Set(['spectra', 'solstice', 'nova', 'field', 'orion']);

const MAZZAROTH_MODULES: MazzarothModule[] = [
  {
    id: 'nebula',
    name: 'Nebula',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#facc15',
    hoverBg: '#1c1812',
    tagline: 'Nebula 3D Vault, Librarian AI, Research & Athenaeum Library',
    description: 'Consolidated Atelier pillar: 8-cluster 3D spiral galaxy, grounded RAG recall, Drop-to-Wiki & Athenaeum PDF shelf.',
    overview: 'Combines Database, Librarian, Research, and Drop-to-Wiki into one sovereign knowledge engine backed by mazzaroth.db (708 docs, 55k+ FTS5 chunks).',
    bundleSize: '68 MB',
    releaseNote: 'Unified Database + Librarian + Research + Rust Drop-to-Wiki.',
    updating: false,
    downloadedMb: 68,
    totalMb: 68,
    slides: ['8-Cluster 3D Galaxy & Neuron Cortex', 'Local Librarian AI & Research Synthesis', 'Drop-to-Wiki Markdown Ingestion'],
    features: [
      { num: '01', title: 'Galaxy & Neuron Topologies', desc: 'Interactive 3D spiral galaxy & neural cortex with live cluster counts.' },
      { num: '02', title: 'Librarian & Grounded Research', desc: 'Offline llama.cpp / FTS5 synthesis with direct citations.' },
      { num: '03', title: 'Drop-to-Wiki Builder', desc: 'Drop Markdown or text files to auto-chunk into searchable wiki articles.' }
    ]
  },
  {
    id: 'astrolabe',
    name: 'Terra',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#38bdf8',
    hoverBg: '#101b24',
    tagline: 'Orbis Full-Screen Map, Biblical Routes, Silvae & Ledger',
    description: 'Consolidated Terra pillar: full-screen offline PMTiles map, Biblical journeys, Silvae botany atlas, Ledger pantry & 1-tap SOS.',
    overview: 'Orbis unifies terrestrial topography, historical/Biblical route overlays, and slide-up Silvae & Ledger field drawers without leaving the map.',
    bundleSize: '44 MB',
    releaseNote: 'Unified Maps + Constellations with lazy astronomy catalog and GPS sync.',
    updating: false,
    downloadedMb: 44,
    totalMb: 44,
    slides: ['Offline 3D Globe & Street Packs', 'Celestial Planisphere Dome', 'Planetary Orbits & Moons'],
    features: [
      { num: '01', title: 'Offline PMTiles Vector Maps', desc: 'World overview + z14 street packs with region downloads.' },
      { num: '02', title: 'Live GPS Sky Calibration', desc: 'Pinned map coordinates automatically set sky hemisphere & lat/lon.' },
      { num: '03', title: '28 Constellations & 5 Star Systems', desc: 'Lazy-loaded astronomy catalog with planet close-ups.' }
    ]
  },
  {
    id: 'vesper',
    name: 'Sanctuary',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#f59e0b',
    hoverBg: '#1e160d',
    tagline: '66-Book Bible + Strong’s, 122 EGW Books & Cadence Hymnal',
    description: 'Consolidated Sanctuary pillar: parallel Scripture, 122-book EGW archive, Strong’s lexicon & Cadence worship hymnal.',
    overview: 'Complete offline reading studio unifying 66-language parallel Bible reading, 8,674 Strong’s entries, 122 Ellen G. White books with covers, and JYM curriculum.',
    bundleSize: '58 MB',
    releaseNote: 'Unified Bible + EGW + JYM with live Strong’s Lexicon and compact 6-col covers.',
    updating: false,
    downloadedMb: 58,
    totalMb: 58,
    slides: ['66-Book Parallel Bible & Strong’s Lexicon', '122-Book Offline EGW Library', 'Junior Youth Ministry Classes & Honors'],
    features: [
      { num: '01', title: 'Parallel Bible & Strong’s', desc: 'Full-chapter parallel reader with 8,674-entry Hebrew/Greek Strong’s lookup.' },
      { num: '02', title: '122-Book EGW Archive', desc: 'Full offline chapters, book covers, and FTS5 recall.' },
      { num: '03', title: 'JYM Curriculum & Devotionals', desc: 'Pathfinder/Adventurer honors, devotionals, and Scripture Poster Studio.' }
    ]
  },
  {
    id: 'spectra',
    name: 'Spectra',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 9, 2026',
    accent: '#fb923c',
    hoverBg: '#22140d',
    tagline: 'Bible Diagrams & Live Read-Only SQLite SQL Workbench',
    description: 'Interactive Bible chord, prophecy & kinship diagrams plus real SQLite SQL analytics.',
    overview: 'Explore 66-book cross-references, 32 Messianic prophecies, expandable anthropological genealogy, and run live read-only SQL queries against mazzaroth.db.',
    bundleSize: '26 MB',
    releaseNote: 'Added live read-only SQLite SQL execution, dark Prophecies Sankey & expandable Kinship Genealogy.',
    updating: false,
    downloadedMb: 26,
    totalMb: 26,
    slides: ['66-Book Cross-Reference Chord', 'Expandable Kinship Genealogy', 'Live Read-Only SQLite SQL Workbench'],
    features: [
      { num: '01', title: 'Bible Data Science Charts', desc: 'Radial chord, dark prophecies Sankey, and expandable kinship family tree.' },
      { num: '02', title: 'Live SQLite SQL Runner', desc: 'Execute read-only SELECT/PRAGMA queries directly on mazzaroth.db.' },
      { num: '03', title: 'Instant Chart Plotting', desc: 'Auto-plots numeric query results into bar, line, or scatter visuals.' }
    ]
  },
  {
    id: 'solstice',
    name: 'Academy',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#a78bfa',
    hoverBg: '#191229',
    tagline: 'Learn (Tiro, Loom, Logica) & Evaluation (.mazzpack Quizzes)',
    description: 'Clean 2-mode Academy: Learn (reading sources, Tiro, Loom, Logica) and Evaluation (.mazzpack quizzes & flashcards).',
    overview: 'Turn any passage from Nebula or Vesper into study flashcards & quizzes, then reinforce daily mastery with GitHub-style contribution streaks.',
    bundleSize: '24 MB',
    releaseNote: 'Unified Academy + Habits with 1-click Study in Academy deep linking.',
    updating: false,
    downloadedMb: 24,
    totalMb: 24,
    slides: ['Auto-Generated Flashcards & Quizzes', 'GitHub-Style Daily Habit Grids', 'RPG XP & Step Goals'],
    features: [
      { num: '01', title: '1-Click Study From Vault', desc: 'Send any passage from Nebula or Librarian straight into flashcards & quizzes.' },
      { num: '02', title: 'GitHub-Style Habit Tracker', desc: 'Visual consistency heatmaps, streaks, and step goals.' },
      { num: '03', title: 'Cross-App XP Rewards', desc: 'Earn XP & Gold automatically across study and devotional sessions.' }
    ]
  },
  {
    id: 'nova',
    name: 'Studio',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#34d399',
    hoverBg: '#0d201a',
    tagline: 'Nova 3D .OBJ Mesh Studio, Sprite Cropper & Lyra Voice Lab',
    description: 'Consolidated Studio pillar (Pro): procedural 3D mesh synthesizer with .OBJ export & Lyra offline voice cloning.',
    overview: 'Optional standalone 3D studio inspired by Sculta & Nephron: synthesize procedural 3D primitives from text prompts, transform meshes interactively, and export .OBJ.',
    bundleSize: '14 MB',
    releaseNote: 'Initial v1.0.0 procedural 3D viewport, prompt mesh synthesis & .OBJ export.',
    updating: false,
    downloadedMb: 14,
    totalMb: 14,
    slides: ['Interactive 3D Orbital Viewport', 'Prompt-to-Mesh Synthesis', 'Standard .OBJ 3D Export'],
    features: [
      { num: '01', title: 'Prompt-to-Mesh Synthesis', desc: 'Generate rings, spires, cubes, spheres, and pedestals from prompts.' },
      { num: '02', title: 'Live Transform Inspector', desc: 'Adjust X/Y/Z coordinates, scale, and wireframe mode in real time.' },
      { num: '03', title: 'Offline .OBJ Export', desc: 'Export your procedural scene as a standard .obj 3D file.' }
    ]
  },
  {
    id: 'lyra',
    name: 'Lyra',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 11, 2026',
    accent: '#4ecdc4',
    hoverBg: '#0b1a1c',
    tagline: 'Offline Voice Cloning Studio (Pocket-TTS + Handy STT)',
    description: 'Record or upload WAV samples to clone voices locally, select narrators, and dictate offline memos.',
    overview: 'Dedicated offline voice development studio powered by Pocket-TTS / PocketTTS.cpp and Handy/Whisper STT with zero cloud dependency.',
    bundleSize: '12 MB',
    releaseNote: 'Initial v1.0.0 Voice Bank, .WAV cloning studio & offline STT dictation scratchpad.',
    updating: false,
    downloadedMb: 12,
    totalMb: 12,
    slides: ['Offline Voice Cloning Studio', 'Global 12+ Voice Bank', 'Handy / Whisper STT Dictation'],
    features: [
      { num: '01', title: 'Offline Voice Cloning', desc: 'Record 5–15s or upload a .WAV sample into data/voices/ for Pocket-TTS.' },
      { num: '02', title: 'Global Voice Bank', desc: 'Pick from 12 built-in + custom cloned voices used across the whole suite.' },
      { num: '03', title: 'Handy / Whisper STT Pad', desc: 'Dictate notes and memos completely offline.' }
    ]
  },
  {
    id: 'field',
    name: 'Pharos',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#34d399',
    hoverBg: '#0b1814',
    tagline: 'Pharos Field Ops, Encrypted Logbook & Cursus Morse/LoRa Relay',
    description: 'Expedition ration calculator, encrypted journal, Cursus 650Hz Morse keyer, LAN/LoRa relay & 1-tap SOS Field Card.',
    overview: 'Unified offline expedition, beacon communications (Cursus), and emergency field reference pillar.',
    bundleSize: '1.4 MB',
    releaseNote: 'Includes Chronos ration/lunar planner, Hermes Morse audio keyer, and Herbarium reference cards.',
    updating: false,
    downloadedMb: 1.4,
    totalMb: 1.4,
    slides: ['Chronos Expedition Logbook', 'Hermes Audio Morse & Mesh', 'Herbarium Botanical & First-Aid'],
    features: [
      { num: '01', title: 'Chronos Expedition Planner', desc: 'Water/calorie rationing, lunar phase & exportable .MD field journal.' },
      { num: '02', title: 'Hermes Signal & Mesh', desc: '650Hz audio Morse keyer and local LAN bulletin board.' },
      { num: '03', title: 'Herbarium Field Guide', desc: 'Offline botanical, knot-craft, and first-aid reference cards.' }
    ]
  },
  {
    id: 'orion',
    name: 'Orion',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#fb923c',
    hoverBg: '#1d140e',
    tagline: 'Battle Games, Speed Reader, Habit Tracker & RPG Character Armory',
    description: 'Dedicated game & habit tracker app: Battle Crossword, 4P Trivia, Card Binder, GitHub-style Habit Streaks & RPG Character.',
    overview: 'Motivating offline mini-games and RPG hero armory powered by Solstice & Habits XP.',
    bundleSize: '1.1 MB',
    releaseNote: 'Initial v1.0.0 Crossword, Speed Reader, Speak-to-Beat & Hero Armory.',
    updating: false,
    downloadedMb: 1.1,
    totalMb: 1.1,
    slides: ['Biblical & Nature Crossword', 'Accelerating Speed Reader', 'Habitica-Style XP Hero Armory'],
    features: [
      { num: '01', title: 'Crossword & Speed Reader', desc: 'Solve offline puzzles and train reading speed up to 480 WPM.' },
      { num: '02', title: 'Speak to the Beat', desc: 'Rhythmic speaking & cadence mini-game for kids.' },
      { num: '03', title: 'XP Hero Armory', desc: 'Spend earned study & habit XP on shields, tunics, helms & lanterns.' }
    ]
  },
  {
    id: 'pyxis',
    name: 'Logica',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#a78bfa',
    hoverBg: '#161124',
    tagline: 'Structured Reasoning & 30-Day Python Academy (linked to Spectra)',
    description: 'Algorithmic thinking and 30-day Python curriculum crediting Asabeneh/30-Days-Of-Python with live Spectra Notebook testing.',
    overview: 'Structured offline Python coding lessons designed to pair directly with Spectra SQL/Python cells.',
    bundleSize: '1.2 MB',
    releaseNote: 'Initial v1.0.0 30-day Python curriculum with 1-click Test in Spectra.',
    updating: false,
    downloadedMb: 1.2,
    totalMb: 1.2,
    slides: ['Day 1–30 Python Curriculum', 'Practice Challenges & XP', '1-Click Test in Spectra'],
    features: [
      { num: '01', title: '30-Day Curriculum', desc: 'Adapted with credit from Asabeneh/30-Days-Of-Python (MIT).' },
      { num: '02', title: 'Hands-On Exercises', desc: 'Daily code samples and offline challenges with +25 XP rewards.' },
      { num: '03', title: 'Spectra Integration', desc: 'Send any lesson snippet straight into Spectra Notebook.' }
    ]
  },
  {
    id: 'library',
    name: 'Athenaeum',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#60a5fa',
    hoverBg: '#101828',
    tagline: 'Visual Book-Spine Library Shelf & Local PDF Reader',
    description: 'Browse general books on vertical shelves by theme, star favorites, and upload local PDFs to read directly.',
    overview: 'Dedicated non-Bible offline library with interactive book spines, custom shelves, and embedded PDF reader.',
    bundleSize: '1.0 MB',
    releaseNote: 'Initial v1.0.0 interactive book-spine shelves, Favorites shelf & IndexedDB PDF reader.',
    updating: false,
    downloadedMb: 1.0,
    totalMb: 1.0,
    slides: ['Interactive Book-Spine Shelves', 'Favorites & Theme Shelves', 'Embedded Local PDF Reader'],
    features: [
      { num: '01', title: 'Vertical Spine Shelves', desc: 'Hover & pick books across Classics, Survival, Science & Favorites.' },
      { num: '02', title: 'Add Local PDFs', desc: 'Import any PDF offline and read it directly inside Athenaeum.' },
      { num: '03', title: 'Favorites Shelf', desc: 'Star favorite volumes for instant access.' }
    ]
  },
  {
    id: 'jym',
    name: 'Tiro',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#2dd4bf',
    hoverBg: '#0c1b1a',
    tagline: 'Pathfinder Classes, Honors, Knot Animator & Survival Kit',
    description: 'Tiro youth & Pathfinder curriculum with progressive classes, field decision trees, knot animator, and kit builder.',
    overview: 'Dedicated course & skill studio separated from Vesper for focused youth & Pathfinder training.',
    bundleSize: '18 MB',
    releaseNote: 'Separated from Vesper into a dedicated Pathfinder & JYM Course Studio.',
    updating: false,
    downloadedMb: 18,
    totalMb: 18,
    slides: ['Pathfinder Progressive Classes', 'Interactive Knot Animator', 'Offline Survival Kit Builder'],
    features: [
      { num: '01', title: 'Pathfinder Classes', desc: 'Friend through Guide modules with progress badges.' },
      { num: '02', title: 'Field Decision Trees', desc: 'Interactive first-aid & wilderness branching scenarios.' },
      { num: '03', title: 'Survival Kit Builder', desc: 'Pack weight & camp readiness checklist.' }
    ]
  },
  {
    id: 'botany',
    name: 'Silvae',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#4ade80',
    hoverBg: '#0b1d12',
    tagline: 'Offline Botanical, Foraging & Materia Medica Atlas',
    description: 'Visual trait identification matrix (leaf, flower, season), toxic look-alike safety alerts & Solstice flashcards.',
    overview: 'Standalone illustrated botany and foraging encyclopedia separated from survival comms.',
    bundleSize: '1.6 MB',
    releaseNote: 'Standalone Botany & Apothecary Atlas with Visual ID Matrix.',
    updating: false,
    downloadedMb: 1.6,
    totalMb: 1.6,
    slides: ['Visual Trait ID Matrix', 'Toxic Look-Alike Warnings', 'Solstice Field Flashcards'],
    features: [
      { num: '01', title: 'Visual ID Matrix', desc: 'Filter species by leaf shape, flower color, and season.' },
      { num: '02', title: 'Look-Alike Safety', desc: 'Clear warnings separating edible plants from toxic look-alikes.' },
      { num: '03', title: '→ Solstice Study', desc: 'Send any plant profile directly to Solstice flashcards.' }
    ]
  },
  {
    id: 'almanac',
    name: 'Caelum',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#818cf8',
    hoverBg: '#101226',
    tagline: 'Celestial Dome, Planetary Atlas, Eclipse Lab & Horologium',
    description: 'Interactive 2D/3D Celestial Dome, 8-Planet Atlas, Solar/Lunar Eclipse Time-Scrubber, Messier Catalog & Red Night-Vision Mode.',
    overview: 'Unified offline astronomy hub consolidating Celestial Dome, Planets, Eclipse Lab, Messier, Lunar & Meteor almanacs.',
    bundleSize: '2.4 MB',
    releaseNote: 'Consolidated Celestial Dome + Planetary Atlas + Eclipse Scrubber + Red Night-Vision.',
    updating: false,
    downloadedMb: 2.4,
    totalMb: 2.4,
    slides: ['2D/3D Celestial Dome', '8-Planet Atlas & Eclipse Lab', 'Night-Vision Red Mode'],
    features: [
      { num: '01', title: '2D/3D Celestial Dome', desc: 'Full-sphere star dome with North/South hemispheres and live Alt/Az.' },
      { num: '02', title: 'Planets & Eclipse Lab', desc: '8-planet orbital specs plus animated Solar/Lunar umbra time-scrubber.' },
      { num: '03', title: 'Red Night-Vision Mode', desc: 'Shift the entire astronomy UI to deep red light for outdoor stargazing.' }
    ]
  },
  {
    id: 'helios',
    name: 'Helios',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#f59e0b',
    hoverBg: '#1d1408',
    tagline: 'Off-Grid Solar Array, LiFePO4 Battery & Wire Gauge Calculator',
    description: 'Plan daily watt-hour budgets, solar panel wattage by latitude/season, LiFePO4 banks & DC copper voltage drop.',
    overview: 'Offline solar and off-grid electrical engineering calculator for cabins, vans, and SBC field rigs.',
    bundleSize: '0.9 MB',
    releaseNote: 'Initial release with Watt-Hour load table, LiFePO4 sizing, and AWG voltage drop.',
    updating: false,
    downloadedMb: 0.9,
    totalMb: 0.9,
    slides: ['Daily Wh Load Budget', 'Latitude & Season Solar Sizing', 'AWG Copper Voltage Drop'],
    features: [
      { num: '01', title: 'Load Budget', desc: 'Add appliances with watts and daily hours for automatic Wh totals.' },
      { num: '02', title: 'Battery Sizing', desc: '12V/24V/48V LiFePO4 Ah calculation with autonomy days.' },
      { num: '03', title: 'Wire Gauge Drop', desc: 'Verify safe ≤3% DC voltage drop across 6–16 AWG runs.' }
    ]
  },
  {
    id: 'cadence',
    name: 'Cadence',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#ec4899',
    hoverBg: '#1e0b16',
    tagline: 'Offline Hymnal, Precision Metronome, Pitch Tuner & Ear Training',
    description: 'Play public-domain hymn melodies via WebAudio, practice with a 40–200 BPM metronome, A440 pitch fork & interval drills.',
    overview: 'Sovereign offline worship music, tuning, and kids ear-training studio.',
    bundleSize: '0.8 MB',
    releaseNote: 'Initial release with WebAudio Hymnal, Metronome, Pitch Fork, and Ear Training.',
    updating: false,
    downloadedMb: 0.8,
    totalMb: 0.8,
    slides: ['Public-Domain Hymnal', 'Metronome & A440 Pitch Fork', 'Interval Ear Training'],
    features: [
      { num: '01', title: 'WebAudio Hymnal', desc: 'Zero-dependency synthesized melody playback with lyrics.' },
      { num: '02', title: 'Metronome & Tuner', desc: 'Visual 4-beat pulse plus C4–C5 reference tones.' },
      { num: '03', title: 'Ear Training', desc: 'Identify musical intervals to earn Solstice XP.' }
    ]
  },
  {
    id: 'ledger',
    name: 'Ledger',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#14b8a6',
    hoverBg: '#091b1a',
    tagline: 'Offline Family Pantry, Heirloom Seed Bank & Emergency Kit Tracker',
    description: 'Track food rotation dates, heirloom seed germination viability, and emergency field supplies completely offline.',
    overview: 'Household resilience inventory paired with Chronos expedition ration planning.',
    bundleSize: '0.8 MB',
    releaseNote: 'Initial release with Pantry, Seed Bank, and Emergency Kit rotation tracking.',
    updating: false,
    downloadedMb: 0.8,
    totalMb: 0.8,
    slides: ['Pantry Rotation', 'Seed Germination Viability', 'Emergency Kit Checklist'],
    features: [
      { num: '01', title: 'Pantry Rotation', desc: 'Track bulk dry goods, quantities, and rotate-by dates.' },
      { num: '02', title: 'Seed Bank', desc: 'Log heirloom seed packets and germination lifespans.' },
      { num: '03', title: 'Emergency Kits', desc: 'Maintain water filters, trauma kits, and field gear.' }
    ]
  },
  {
    id: 'loom',
    name: 'Loom',
    author: 'ALARTIST40',
    version: '0.0.0',
    nextVersion: null,
    updated: 'Dec 13, 2026',
    accent: '#a855f7',
    hoverBg: '#170c24',
    tagline: 'Offline Flashcard, Quiz & .mzpack Lesson Authoring Studio',
    description: 'Create custom Pathfinder, Sabbath School, or family study decks, send to Solstice, or export shareable .mzpack.json files.',
    overview: 'Visual curriculum builder for parents, teachers, and club directors.',
    bundleSize: '0.8 MB',
    releaseNote: 'Initial release with custom deck creation, Solstice sync, and .mzpack.json export.',
    updating: false,
    downloadedMb: 0.8,
    totalMb: 0.8,
    slides: ['Custom Deck Authoring', 'One-Click Solstice Sync', 'Export .mzpack.json'],
    features: [
      { num: '01', title: 'Deck Builder', desc: 'Author custom Q&A study cards in seconds.' },
      { num: '02', title: 'Solstice Sync', desc: 'Push any authored card directly into Solstice flashcards.' },
      { num: '03', title: '.mzpack Export', desc: 'Export portable JSON packs to share offline over USB or LAN.' }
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
    case 'nebula':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <circle cx="18" cy="18" r="4" fill="#0b0812" />
          <ellipse cx="18" cy="18" rx="13" ry="5" transform="rotate(-30 18 18)" />
          <ellipse cx="18" cy="18" rx="13" ry="5" transform="rotate(30 18 18)" />
        </svg>
      );
    case 'astrolabe':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <circle cx="18" cy="18" r="11" />
          <ellipse cx="18" cy="18" rx="11" ry="4.5" />
          <line x1="18" y1="7" x2="18" y2="29" />
        </svg>
      );
    case 'vesper':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <path d="M7 9h9a2 2 0 0 1 2 2v17a2 2 0 0 0-2-2H7V9z" />
          <path d="M29 9h-9a2 2 0 0 0-2 2v17a2 2 0 0 1 2-2h9V9z" />
        </svg>
      );
    case 'spectra':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <path d="M8 26h20" />
          <path d="M11 26V18M18 26V11M25 26V15" />
        </svg>
      );
    case 'solstice':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <polygon points="18,7 21.5,14 29,15 23.5,20.5 25,28 18,24.5 11,28 12.5,20.5 7,15 14.5,14" />
        </svg>
      );
    case 'nova':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <polygon points="18,7 29,13 29,23 18,29 7,23 7,13" />
          <path d="M7 13l11 6 11-6M18 19v10" />
        </svg>
      );
    case 'lyra':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <circle cx="18" cy="18" r="11" />
          <path d="M12 13v10M18 10v16M24 13v10" />
        </svg>
      );
    case 'field':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <polygon points="18,6 29,28 7,28" />
          <line x1="18" y1="13" x2="18" y2="28" />
        </svg>
      );
    case 'orion':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <rect x="8" y="12" width="20" height="13" rx="4" />
          <line x1="13" y1="18.5" x2="17" y2="18.5" />
          <circle cx="23" cy="18.5" r="1.5" fill="#0b0812" />
        </svg>
      );
    case 'pyxis':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <polyline points="14,12 8,18 14,24" />
          <polyline points="22,12 28,18 22,24" />
          <line x1="20" y1="10" x2="16" y2="26" />
        </svg>
      );
    case 'library':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <rect x="8" y="9" width="5" height="19" />
          <rect x="15" y="12" width="5" height="16" />
          <rect x="22" y="8" width="6" height="20" />
        </svg>
      );
    case 'jym':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <polygon points="18,6 29,18 18,30 7,18" />
          <circle cx="18" cy="18" r="3.5" />
        </svg>
      );
    case 'botany':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <path d="M18 28V12M18 18c-6 0-9-4-9-9 5 0 9 3 9 9zM18 15c6 0 9-4 9-9-5 0-9 3-9 9z" />
        </svg>
      );
    case 'almanac':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <circle cx="18" cy="18" r="10" />
          <path d="M18 8v20M8 18h20" />
        </svg>
      );
    case 'helios':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <circle cx="18" cy="18" r="6" />
          <path d="M18 6v4M18 26v4M6 18h4M26 18h4" />
        </svg>
      );
    case 'cadence':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <path d="M14 25V11l12-3v14" />
          <circle cx="11.5" cy="25" r="2.5" />
          <circle cx="23.5" cy="22" r="2.5" />
        </svg>
      );
    case 'ledger':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <rect x="8" y="8" width="20" height="20" rx="2" />
          <path d="M12 14h12M12 19h12M12 24h7" />
        </svg>
      );
    case 'loom':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" stroke="#0b0812" strokeWidth="2.2">
          <path d="M9 10v16M15 10v16M21 10v16M27 10v16M7 14h22M7 22h22" />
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
  const [activeTab, setActiveTab] = useState<'apps' | 'packs' | 'system'>('apps');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'compact'>('grid');
  const [sortBy, setSortBy] = useState<'suite' | 'az' | 'recent' | 'cat:reading' | 'cat:sky' | 'cat:kids' | 'cat:field' | 'cat:pro' | 'cat:community'>('suite');
  const [searchQuery, setSearchQuery] = useState('');
  const [fontScale, setFontScale] = useState(100);
  const [bookmarked, setBookmarked] = usePersistedState<Record<string, boolean>>('mazzaroth_bookmarks', {});
  const [powerMode, setPowerMode] = usePersistedState<PowerMode>('mazzaroth_power_mode', 'performance');
  const [pinnedCoords, setPinnedCoords] = useState<PinnedCoords | null>(null);
  const [academySeed, setAcademySeed] = useState<AcademySeed | null>(null);
  const [modules, setModules] = useState<MazzarothModule[]>(MAZZAROTH_MODULES);
  const [activeModuleId, setActiveModuleId] = useState<ModuleId | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        setSyncOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(() => {
    try { return !localStorage.getItem('mazzaroth_tutorial_seen'); } catch { return false; }
  });
  const [tutorialFirstPrompt, setTutorialFirstPrompt] = useState<boolean>(() => {
    try { return !localStorage.getItem('mazzaroth_tutorial_seen'); } catch { return false; }
  });
  const [ambientActive, setAmbientActive] = useState<AmbientMode>(() => getAmbientMode());

  useEffect(() => {
    try {
      pruneMazzarothStorage();
      if (!localStorage.getItem('mazzaroth_power_mode')) {
        api.getStatus().then((st: any) => {
          if (st?.recommended_power_mode === 'field') setPowerMode('field');
        }).catch(() => {});
      }
    } catch {}
    const onOpenMod = (e: Event) => {
      const detail = (e as CustomEvent<{ moduleId?: ModuleId }>).detail;
      if (detail?.moduleId) setActiveModuleId(detail.moduleId);
    };
    const onAmbient = (e: Event) => setAmbientActive((e as CustomEvent<AmbientMode>).detail);
    window.addEventListener('mazzaroth:open-module', onOpenMod);
    window.addEventListener('mazzaroth:ambient-change', onAmbient);
    return () => {
      window.removeEventListener('mazzaroth:open-module', onOpenMod);
      window.removeEventListener('mazzaroth:ambient-change', onAmbient);
    };
  }, []);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [navTarget, setNavTarget] = useState<CommandTarget | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [rewardToast, setRewardToast] = useState<RewardEvent | null>(null);
  const [sfxProfile, setSfxProfile] = useState<SoundProfile>(getSoundProfile());
  const [userTier, setUserTier] = usePersistedState<UserTier>('mazzaroth_user_tier', 'pro');
  const [installedModules, setInstalledModules] = usePersistedState<Record<string, boolean>>('mazzaroth_installed_modules', {});
  const [activityLogs, setActivityLogs] = useState<string[]>([]);
  const [appVerifyStatus, setAppVerifyStatus] = useState<Record<string, string>>({});
  const pushActivityLog = (msg: string) => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setActivityLogs((prev) => [...prev.slice(-24), `[${hhmm}] ${msg}`]);
  };
  useEffect(() => {
    api.getAppsStatus().then((apps) => {
      if (!apps) return;
      setInstalledModules((prev) => {
        const next = { ...prev };
        for (const [id, st] of Object.entries(apps)) {
          if (prev[id] === undefined) next[id] = st.installed;
        }
        return next;
      });
    }).catch(() => {});
  }, []);
  const [showUninstalled, setShowUninstalled] = useState(true);
  const [parentPin, setParentPin] = usePersistedState<{ pin: string; hint: string; recoveryKey: string } | null>('mazzaroth_parent_pin', null);
  const [pinModalMode, setPinModalMode] = useState<'setup' | 'unlock' | null>(null);
  const [pendingTier, setPendingTier] = useState<UserTier | null>(null);
  const [pinDraft, setPinDraft] = useState('');
  const [hintDraft, setHintDraft] = useState('');
  const [unlockInput, setUnlockInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('reset-pin') === '1') {
        setParentPin(null);
        localStorage.removeItem('mazzaroth_parent_pin');
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch {}
  }, []);
  const [tierNoteOpen, setTierNoteOpen] = useState(false);
  const [reportNote, setReportNote] = useState('');
  const [reportCopied, setReportCopied] = useState(false);
  const applySnapshot = (preset: string) => {
    if (!preset) return;
    playSuccess();
    if (preset === 'sabbath') {
      setLauncherTheme('cream');
      setAmbientMode('rain');
      setActiveModuleId('vesper');
    } else if (preset === 'campout') {
      setPowerMode('field');
      setAmbientMode('campfire');
      setActiveModuleId('field');
    } else if (preset === 'skywatch') {
      setLauncherTheme('royal');
      setAmbientMode('wind');
      setActiveModuleId('astrolabe');
    }
  };
  const cycleSfxProfile = () => {
    const order: SoundProfile[] = ['crystal', 'mechanical', 'wood', 'muted'];
    const next = order[(order.indexOf(sfxProfile) + 1) % order.length];
    setSfxProfile(next);
    setSoundProfile(next);
    if (next !== 'muted') playToggle();
  };
  const [launcherTheme, setLauncherTheme] = useState<'royal' | 'cream' | 'terracotta' | 'amethyst'>(() => {
    try {
      const saved = localStorage.getItem('mazzaroth_launcher_theme');
      if (saved === 'cream' || saved === 'royal' || saved === 'terracotta' || saved === 'amethyst') return saved;
      return 'royal';
    } catch {
      return 'royal';
    }
  });
  const selectLauncherTheme = (next: 'royal' | 'cream' | 'terracotta' | 'amethyst') => {
    setLauncherTheme(next);
    playToggle();
    try { localStorage.setItem('mazzaroth_launcher_theme', next); } catch {}
  };
  const isCream = launcherTheme === 'cream';
  const draftingCoords = useDraftingCoords();
  const suiteThemeClass =
    launcherTheme === 'cream'
      ? 'suite-cream bg-[#EFE1C6] text-[#221C16]'
      : launcherTheme === 'terracotta'
        ? 'suite-terracotta bg-[#1C1311] text-[#F0E4DC]'
        : launcherTheme === 'amethyst'
          ? 'suite-amethyst bg-[#0E0A18] text-[#F2ECE1]'
          : 'suite-night bg-[#141218] text-[#F2ECE1]';
  const launcherBgUrl =
    userTier === 'kid'
      ? '/resources/backgrounds/mazzaroth_kids_light.jpeg'
      : launcherTheme === 'cream'
        ? '/resources/backgrounds/mazzaroth_3_angels_cream.jpeg'
        : launcherTheme === 'terracotta'
          ? '/resources/backgrounds/mazzaroth_3_angels_catacombs.jpeg'
          : launcherTheme === 'amethyst'
            ? '/resources/backgrounds/mazzaroth_3_angels_amethyst.jpeg'
            : '/resources/backgrounds/mazzaroth_3_angels_night.jpeg';
  const [dataPacks, setDataPacks] = useState<DataPackItem[]>(() => {
    try {
      const saved = localStorage.getItem('mazzaroth_datapacks');
      return saved ? JSON.parse(saved) : INITIAL_DATA_PACKS;
    } catch {
      return INITIAL_DATA_PACKS;
    }
  });
  const customPackInputRef = React.useRef<HTMLInputElement | null>(null);
  const [wizardOpen, setWizardOpen] = useState<boolean>(true);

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
      if (target && target.closest('button, [role="button"], [role="tab"], label, input[type="checkbox"], input[type="range"]')) {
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
            playInstallCompleteChime(sfxProfile === 'muted');
            pushActivityLog(`${m.name} ready (v${m.nextVersion || m.version})`);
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

  const resolvePillarTarget = (id: ModuleId): { pillarId: ModuleId; subTab?: string } => {
    if (id === 'cadence') return { pillarId: 'vesper', subTab: 'cadence' };
    if (id === 'library') return { pillarId: 'nebula', subTab: 'library' };
    if (id === 'jym') return { pillarId: 'solstice', subTab: 'tiro' };
    if (id === 'loom') return { pillarId: 'solstice', subTab: 'loom' };
    if (id === 'pyxis') return { pillarId: 'solstice', subTab: 'logica' };
    if (id === 'botany') return { pillarId: 'astrolabe', subTab: 'silvae' };
    if (id === 'ledger') return { pillarId: 'astrolabe', subTab: 'ledger' };
    if (id === 'helios') return { pillarId: 'field', subTab: 'helios' };
    if (id === 'lyra') return { pillarId: 'nova', subTab: 'lyra' };
    return { pillarId: id };
  };

  const TIER_ALLOWED: Record<UserTier, Set<ModuleId>> = {
    kid: new Set(['vesper', 'solstice', 'orion', 'almanac', 'astrolabe']),
    casual: new Set(['vesper', 'nebula', 'solstice', 'orion', 'almanac', 'astrolabe', 'field', 'spectra']),
    pro: new Set(['vesper', 'nebula', 'solstice', 'orion', 'almanac', 'astrolabe', 'field', 'spectra', 'nova']),
  };

  const CATEGORY_MAP: Record<'reading' | 'sky' | 'kids' | 'field' | 'pro', Set<ModuleId>> = {
    reading: new Set(['vesper', 'library']),
    sky: new Set(['astrolabe', 'almanac']),
    kids: new Set(['solstice', 'orion', 'jym', 'cadence']),
    field: new Set(['field', 'botany', 'helios', 'ledger']),
    pro: new Set(['nova', 'lyra', 'spectra', 'pyxis', 'nebula', 'loom']),
  };

  const isModInstalled = (id: ModuleId) => installedModules[id] !== false;

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const allowed = TIER_ALLOWED[userTier];
    if (sortBy === 'cat:community') return [];
    const catKey = sortBy.startsWith('cat:') ? (sortBy.slice(4) as keyof typeof CATEGORY_MAP) : null;
    const catSet = catKey ? CATEGORY_MAP[catKey] : null;
    const list = localizedModules.filter(
      (m) =>
        allowed.has(m.id) &&
        (showUninstalled || isModInstalled(m.id)) &&
        (!catSet || catSet.has(m.id)) &&
        (!q ||
          m.name.toLowerCase().includes(q) ||
          m.tagline.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q))
    );
    if (sortBy === 'az') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'recent') return [...list].sort((a, b) => b.updated.localeCompare(a.updated));
    return list;
  }, [localizedModules, searchQuery, sortBy, userTier, installedModules, showUninstalled]);

  const activePillar = useMemo(
    () => (activeModuleId ? resolvePillarTarget(activeModuleId) : null),
    [activeModuleId]
  );

  const activeModule = useMemo(
    () => (activePillar ? localizedModules.find((m) => m.id === activePillar.pillarId) || null : null),
    [localizedModules, activePillar]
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

  const openDeepLink = (rawUri: string) => {
    const target = parseMazzarothUri(rawUri);
    if (!target) return;
    const targetId = target.moduleId as ModuleId;
    if (!TIER_ALLOWED[userTier].has(targetId)) {
      setTierNoteOpen(true);
      return;
    }
    setNavTarget(target);
    setActiveModuleId(targetId);
  };

  return (
    <SuiteProvider
      theme={launcherTheme}
      lang={lang}
      powerMode={powerMode}
      userTier={userTier}
      pinnedCoords={pinnedCoords}
      academySeed={academySeed}
      setPinnedCoords={setPinnedCoords}
      sendToAcademy={(seed) => {
        setAcademySeed(seed);
        setActiveModuleId('solstice');
      }}
      clearAcademySeed={() => setAcademySeed(null)}
      openDeepLink={openDeepLink}
    >
    <div
      dir={t.dir}
      className={`relative ${powerMode === 'field' ? 'field-power-mode ' : ''}${
        activeModule ? 'h-screen overflow-hidden' : 'min-h-screen'
      } ${suiteThemeClass} flex flex-col font-sans selection:bg-[#E6C25A]/30 transition-colors duration-300`}
    >
      {/* LAUNCHER ARTWORK BACKGROUND (Cream / Night / Catacomb Terracotta / Royal Amethyst) */}
      {!activeModule && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat transition-all duration-500"
          style={{
            backgroundImage: `url(${launcherBgUrl})`,
          }}
        />
      )}
      {/* TOP BAR: ARCHITECTURAL PARCHMENT / OBSIDIAN NIGHT HARNESS HEADER */}
      <header
        className={`relative z-50 h-11 border-b flex items-center justify-between shrink-0 backdrop-blur-sm ${
          isCream ? 'border-[#2B241C]/50 bg-[#E9D7B2]/95 text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#18161E]/95 text-[#F2ECE1]'
        }`}
      >
        <div className="flex items-center h-full">
          <button
            onClick={() => setActiveModuleId(null)}
            className={`h-full px-5 border-r flex items-center gap-2.5 font-mono font-extrabold tracking-[0.18em] text-sm transition-colors ${
              isCream
                ? 'border-[#2B241C]/40 text-[#221C16] hover:bg-[#DFCA9F]'
                : 'border-[#EBE4D6]/20 text-[#F0CC66] hover:bg-[#201D28]'
            }`}
          >
            MAZZAROTH
          </button>
          <span className="px-4 font-mono text-[0.65rem] tracking-[0.2em] opacity-70 hidden sm:inline">
            {activeModule ? `${activeModule.name.toUpperCase()} · ${lang === 'ja' ? 'オフラインモジュール' : 'OFFLINE MODULE'}` : t.suiteSub}
          </span>
        </div>

        <div className="flex items-center h-full">
          {/* Minimized Top Harness Controls */}
          <div className={`h-full px-3 border-l flex items-center ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
            <button
              onClick={() => {
                playClick();
                setTutorialFirstPrompt(false);
                setTutorialOpen(true);
              }}
              className={`px-3 py-1 border font-mono text-[0.7rem] font-bold uppercase tracking-wider transition-colors ${
                isCream
                  ? 'border-[#2B241C]/55 hover:border-[#2B241C] bg-[#EFE1C6] text-[#221C16]'
                  : 'border-[#EBE4D6]/35 hover:border-[#F0CC66] bg-[#141218] text-[#F0CC66]'
              }`}
              title="Open Mazzaroth Interactive Field Guide & Tier Explainer"
            >
              ? GUIDE
            </button>
            <div className="ml-1.5">
              <CounselorWidget isCream={isCream} />
            </div>
            <button
              onClick={() => { playClick(); setSyncOpen(true); }}
              className={`ml-1.5 px-2.5 py-1 border font-mono text-[0.65rem] font-bold uppercase transition-colors ${
                isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
              title="Local Mesh / LAN Study Sync & Backup"
            >
              LAN SYNC
            </button>
            <select
              data-tour="tier"
              value={userTier}
              onChange={(e) => {
                const next = e.target.value as UserTier;
                if (userTier === 'kid' && next !== 'kid' && parentPin) {
                  setPendingTier(next);
                  setUnlockInput('');
                  setPinError('');
                  setPinModalMode('unlock');
                  return;
                }
                playToggle();
                setUserTier(next);
                if (activeModuleId && !TIER_ALLOWED[next].has(activeModuleId)) setActiveModuleId(null);
              }}
              className={`ml-1.5 h-6 px-1.5 border font-mono text-[0.6rem] font-bold uppercase ${
                isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F0CC66]'
              }`}
              title="Access Tier: Kid (Zero-AI), Casual (Grounded RAG), Pro (Full Suite)"
            >
              <option value="kid">TIER: KID</option>
              <option value="casual">TIER: CASUAL</option>
              <option value="pro">TIER: PRO</option>
            </select>
            <button
              onClick={() => {
                playClick();
                setPinDraft(parentPin?.pin || '');
                setHintDraft(parentPin?.hint || '');
                setPinError('');
                setPinModalMode('setup');
              }}
              className={`ml-1 px-1.5 py-0.5 border font-mono text-[0.6rem] font-bold ${
                parentPin ? 'border-[#4ECDC4] text-[#4ECDC4]' : isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
              title="Configure Parent PIN Lock, Hint & 4-Word Recovery Key"
            >
              {parentPin ? '🔒 PIN' : '🔓 PIN'}
            </button>
            <button
              onClick={() => { playClick(); setReportOpen(true); }}
              className={`ml-1.5 px-2 py-1 border font-mono text-[0.6rem] font-bold uppercase hidden sm:inline-flex ${
                isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
              title="Confidential Zero-PII Issue Report"
            >
              REPORT
            </button>
            <select
              defaultValue=""
              onChange={(e) => { applySnapshot(e.target.value); e.target.value = ''; }}
              className={`ml-1.5 h-6 px-1.5 border font-mono text-[0.6rem] uppercase hidden xl:inline-block ${
                isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
              title="Session Snapshot Profiles"
            >
              <option value="">PROFILES…</option>
              <option value="sabbath">Sabbath Study</option>
              <option value="campout">Pathfinder Campout</option>
              <option value="skywatch">Night Sky Watch</option>
            </select>
            {ambientActive !== 'off' && (
              <button
                onClick={() => {
                  playClick();
                  setAmbientMode('off');
                  api.stopSpeech();
                }}
                className="ml-1.5 px-2.5 py-1 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-[0.62rem] font-bold uppercase"
                title="Stop Ambient Soundscape & Voice Audio"
              >
                ■ {ambientActive}
              </button>
            )}
          </div>

          {/* Language Dropdown */}
          <div data-tour="lang" className={`h-full px-3 border-l flex items-center ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
            <ThemedSelect
              value={lang}
              onChange={(v) => setLang(v as LangCode)}
              options={[
                { value: 'en', label: 'EN · ENGLISH' },
                { value: 'es', label: 'ES · ESPAÑOL' },
                { value: 'fr', label: 'FR · FRANÇAIS' },
                { value: 'ja', label: 'JA · 日本語' },
                { value: 'pt', label: 'PT · Português' },
              ]}
              btnClass={`h-7 px-2.5 font-mono text-[0.65rem] tracking-wider border ${
                isCream ? 'bg-[#EFE1C6] border-[#2B241C]/55 text-[#221C16] hover:bg-[#E4D1AD]' : 'bg-[#141218] border-[#EBE4D6]/25 text-[#F2ECE1] hover:border-[#F0CC66]'
              }`}
              menuClass={isCream ? 'bg-[#EFE1C6] border-[#2B241C]/65 text-[#221C16] font-mono text-[0.65rem]' : 'bg-[#18161E] border-[#EBE4D6]/35 text-[#F2ECE1] font-mono text-[0.65rem]'}
              activeClass={isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'}
              align="right"
            />
          </div>

          {/* Readability Font Scaling + Tactile SFX + Launcher Theme Toggle */}
          <div className={`h-full px-3 border-l hidden md:flex items-center gap-2 font-mono text-[0.65rem] ${isCream ? 'border-[#2B241C]/35 text-[#221C16]' : 'border-[#EBE4D6]/20 text-[#F2ECE1]/75'}`}>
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
              title={powerMode === 'field' ? 'Power Mode: Eco Field (Low-CPU / Battery Saver)' : 'Power Mode: Performance (Full Smoothness)'}
              aria-label="Toggle Power Mode"
              className={`w-7 h-7 border flex items-center justify-center transition-colors ${
                powerMode === 'field'
                  ? 'border-[#34d399]/70 bg-[#34d399]/15 text-[#1f8f63] dark:text-[#34d399]'
                  : isCream
                    ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16] hover:bg-[#E4D1AD]'
                    : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F0CC66] hover:border-[#F0CC66]'
              }`}
            >
              {powerMode === 'field' ? (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              )}
            </button>
            {/* 4-Theme Architectural Switcher: CREAM · NIGHT · CATACOMB · AMETHYST */}
            <div data-tour="theme" className="ml-1">
              <ThemedSelect
                value={launcherTheme}
                onChange={(v) => selectLauncherTheme(v as 'royal' | 'cream' | 'terracotta' | 'amethyst')}
                options={[
                  { value: 'cream', label: 'CREAM' },
                  { value: 'royal', label: 'NIGHT' },
                  { value: 'terracotta', label: 'CATACOMB' },
                  { value: 'amethyst', label: 'AMETHYST' },
                ]}
                btnClass={`h-7 px-2.5 font-mono text-[0.58rem] tracking-wider border ${
                  isCream ? 'bg-[#EFE1C6] border-[#2B241C]/55 text-[#221C16]' : 'bg-[#141218] border-[#EBE4D6]/25 text-[#F2ECE1]'
                }`}
                menuClass={isCream ? 'bg-[#EFE1C6] border-[#2B241C]/65 text-[#221C16] font-mono text-[0.62rem]' : 'bg-[#18161E] border-[#EBE4D6]/35 text-[#F2ECE1] font-mono text-[0.62rem]'}
                activeClass={isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'}
                align="right"
              />
            </div>
            <button
              onClick={cycleSfxProfile}
              title="Cycle Sound Theme (Crystal / Mechanical / Soft Wood / Muted)"
              className={`px-2 py-0.5 border text-[0.58rem] transition-colors ${
                sfxProfile !== 'muted'
                  ? isCream
                    ? 'border-[#2B241C]/55 bg-[#D7C094] text-[#221C16] font-bold'
                    : 'border-[#EBE4D6]/30 text-[#F0CC66] bg-[#22202B]'
                  : 'border-current/30 opacity-60'
              }`}
            >
              {sfxProfile === 'crystal' ? 'SFX: CRYSTAL' : sfxProfile === 'mechanical' ? 'SFX: MECH' : sfxProfile === 'wood' ? 'SFX: WOOD' : 'SFX: MUTE'}
            </button>
          </div>
        </div>
      </header>

      <TopDraftingRuler
        fontScale={fontScale}
        isCream={isCream}
        mouseX={draftingCoords.x}
        mouseY={draftingCoords.y}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftDraftingRuler fontScale={fontScale} isCream={isCream} mouseY={draftingCoords.y} />
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
      {/* ACTIVE MODULE WORKSPACE OR LAUNCHER GRID */}
      {activeModule ? (
        <div key={activeModule.id} className="mazzaroth-enter flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className={`h-10 px-4 border-b flex items-center justify-between shrink-0 ${isCream ? 'border-[#2B241C]/45 bg-[#EAD9B7]/90 text-[#221C16]' : 'border-[#EBE4D6]/20 bg-[#16141C] text-[#F2ECE1]'}`}>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  playBack();
                  setActiveModuleId(null);
                }}
                className={`px-3 py-1 border font-mono text-[0.65rem] tracking-wider transition-colors ${
                  isCream ? 'border-[#2B241C]/55 bg-[#EFE1C6] text-[#221C16] hover:bg-[#D7C094]' : 'border-[#EBE4D6]/25 bg-[#1C1922] hover:border-[#F0CC66] text-[#F2ECE1] hover:text-[#F0CC66]'
                }`}
              >
                {t.backLauncher}
              </button>
              <span className={`text-sm font-bold ${isCream ? 'text-[#221C16]' : 'text-[#F0CC66]'}`}>{activeModule.name}</span>
              <span className={`font-mono text-[0.65rem] opacity-65`}>V{activeModule.version}</span>
              {TRIAL_MODULE_IDS.has(activeModule.id) && (
                <span className={`px-1.5 py-[1px] border font-mono text-[9px] tracking-widest uppercase ${isCream ? 'border-[#9A5B13]/60 bg-[#F59E0B]/15 text-[#78350F]' : 'border-amber-400/50 bg-amber-400/10 text-amber-300'}`}>
                  TRIAL
                </span>
              )}
            </div>
            <span className={`font-mono text-[0.6rem] tracking-widest hidden sm:inline ${isCream ? 'text-[#2F6F4E]' : 'text-[#6FE0A4]'}`}>
              ● {lang === 'ja' ? 'オフラインノード稼働中' : 'OFFLINE NODE ACTIVE'}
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
            {activeModule.id === 'vesper' && (
              <VesperWorkspace
                initialRef={navTarget?.bibleRef}
                initialTab={activePillar?.subTab === 'cadence' ? 'cadence' : 'bible'}
              />
            )}
            {activeModule.id === 'nebula' && (
              <NebulaWorkspace
                initialQuery={navTarget?.query}
                initialTab={activePillar?.subTab === 'library' ? 'library' : 'galaxy'}
              />
            )}
            {activeModule.id === 'solstice' && (
              <SolsticeWorkspace
                initialTab={navTarget?.packId ? 'evaluation' : 'learn'}
                initialLearnSource={
                  activePillar?.subTab === 'loom' ? 'loom' : activePillar?.subTab === 'logica' ? 'logica' : 'tiro'
                }
                initialPackId={navTarget?.packId}
                onTestInSpectra={() => setActiveModuleId('spectra')}
              />
            )}
            {activeModule.id === 'orion' && <GamesWorkspace />}
            {activeModule.id === 'almanac' && <AstronomyAlmanacWorkspace initialConstellation={navTarget?.constellation} />}
            {activeModule.id === 'astrolabe' && (
              <PillarShell
                pillarName="TERRA"
                requestedTab={activePillar?.subTab}
                tabs={[
                  { id: 'orbis', label: '01 · ORBIS', render: () => <AstrolabeWorkspace initialPlaceId={navTarget?.mapPlaceId} initialRouteId={navTarget?.routeId} /> },
                  { id: 'silvae', label: '02 · SILVAE ATLAS', trial: true, render: () => <BotanyWorkspace /> },
                  { id: 'ledger', label: '03 · LEDGER PANTRY', trial: true, minTier: 'casual', render: () => <LedgerWorkspace /> },
                ]}
              />
            )}
            {activeModule.id === 'field' && (
              <PillarShell
                pillarName="PHAROS"
                requestedTab={activePillar?.subTab}
                tabs={[
                  { id: 'pharos', label: '01 · PHAROS & CURSUS', render: () => <FieldSuiteWorkspace /> },
                  { id: 'helios', label: '02 · HELIOS SOLAR', render: () => <HeliosWorkspace /> },
                ]}
              />
            )}
            {activeModule.id === 'spectra' && (
              <DatascienceWorkspace
                initialTab={navTarget?.spectraTab}
                initialChronosYear={navTarget?.chronosYear}
                onOpenBibleRef={(b, c, v) => {
                  setNavTarget({ moduleId: 'vesper', bibleRef: { book: b, chapter: c, verse: v } });
                  setActiveModuleId('vesper');
                }}
              />
            )}
            {activeModule.id === 'nova' && (
              <PillarShell
                pillarName="STUDIO"
                requestedTab={activePillar?.subTab}
                tabs={[
                  { id: 'nova', label: '01 · NOVA 3D', render: () => <NovaWorkspace /> },
                  { id: 'lyra', label: '02 · LYRA VOICE', render: () => <LyraWorkspace /> },
                ]}
              />
            )}
          </Suspense>
        </div>
      ) : (
        <>
          {/* LAUNCHER CONTROL TOOLBAR (Architectural Parchment / Night) */}
          <div className="relative z-40 px-4 sm:px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3">
            <div className={`relative inline-flex items-center border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE0BF]/75' : 'border-[#EBE4D6]/25 bg-[#1C1922]'}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={5} />
              <button
                onClick={() => setActiveTab('apps')}
                className={`px-3.5 py-1.5 font-mono text-[11px] tracking-[0.16em] uppercase transition-colors border-r ${
                  isCream ? 'border-[#2B241C]/40' : 'border-[#EBE4D6]/20'
                } ${
                  activeTab === 'apps'
                    ? isCream ? 'bg-[#D7C094]/85 text-[#221C16] font-bold' : 'bg-[#F0CC66] text-[#141218] font-bold'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                {t.appsTab}
              </button>
              <button
                onClick={() => setActiveTab('packs')}
                className={`px-3.5 py-1.5 font-mono text-[11px] tracking-[0.16em] uppercase transition-colors border-r ${
                  isCream ? 'border-[#2B241C]/40' : 'border-[#EBE4D6]/20'
                } ${
                  activeTab === 'packs'
                    ? isCream ? 'bg-[#D7C094]/85 text-[#221C16] font-bold' : 'bg-[#F0CC66] text-[#141218] font-bold'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                {t.packsTab}
              </button>
              <button
                onClick={() => setActiveTab('system')}
                className={`px-3.5 py-1.5 font-mono text-[11px] tracking-[0.16em] uppercase transition-colors ${
                  activeTab === 'system'
                    ? isCream ? 'bg-[#D7C094]/85 text-[#221C16] font-bold' : 'bg-[#F0CC66] text-[#141218] font-bold'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                {lang === 'ja' ? 'システム' : 'SYSTEM'}
              </button>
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
                className={`relative px-3 py-1.5 border font-mono text-[10px] tracking-[0.16em] uppercase flex items-center gap-2 transition-colors ${
                  isCream
                    ? 'border-[#2B241C]/50 bg-[#EFE0BF]/75 text-[#221C16] hover:bg-[#D7C094]/60'
                    : 'border-[#EBE4D6]/25 bg-[#1C1922] text-[#F2ECE1] hover:border-[#F0CC66]'
                }`}
              >
                <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
                <span className="w-1.5 h-1.5 rounded-full bg-[#3A8F62]" />
                <span>{updateStatus || (updatingCount > 0 ? t.updateBtn(updatingCount) : t.upToDate)}</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => { playToggle(); setShowUninstalled((s) => !s); }}
                  className={`h-8 px-2.5 border font-mono text-[10px] uppercase ${
                    !showUninstalled
                      ? isCream ? 'bg-[#2B241C] text-[#EFE1C6] border-[#2B241C]' : 'bg-[#F0CC66] text-[#141218] border-[#F0CC66] font-bold'
                      : isCream ? 'bg-[#EFE0BF]/75 border-[#2B241C]/50 text-[#221C16]' : 'bg-[#1C1922] border-[#EBE4D6]/25 text-[#F2ECE1]'
                  }`}
                  title="Minimal Mode: toggle showing all App Store modules vs Installed modules only"
                >
                  {showUninstalled ? 'STORE: ALL' : 'INSTALLED'}
                </button>
                <span className="font-mono text-[10px] tracking-widest opacity-65 uppercase hidden sm:inline">{t.sortLabel}</span>
                <ThemedSelect
                  value={sortBy}
                  onChange={(v) => setSortBy(v as typeof sortBy)}
                  options={[
                    { value: 'suite', label: lang === 'ja' ? 'スイート順' : lang === 'es' ? 'Orden Suite' : lang === 'fr' ? 'Ordre Suite' : lang === 'pt' ? 'Ordem Suite' : 'Suite Order' },
                    { value: 'az', label: lang === 'ja' ? '名前 (A–Z)' : 'Name (A–Z)' },
                    { value: 'recent', label: lang === 'ja' ? '更新日順' : lang === 'es' ? 'Recientes' : lang === 'fr' ? 'Récents' : lang === 'pt' ? 'Recentes' : 'Recently Updated' },
                    { value: 'cat:reading', label: lang === 'ja' ? '分類: 読書＆聖書' : lang === 'es' ? 'Cat: Lectura y Fe' : lang === 'fr' ? 'Cat: Lecture & Foi' : lang === 'pt' ? 'Cat: Leitura e Fé' : 'Category: Reading & Faith' },
                    { value: 'cat:sky', label: lang === 'ja' ? '分類: 天文＆地図' : lang === 'es' ? 'Cat: Cielo y Tierra' : lang === 'fr' ? 'Cat: Ciel & Terre' : lang === 'pt' ? 'Cat: Céu e Terra' : 'Category: Sky & Earth' },
                    { value: 'cat:kids', label: lang === 'ja' ? '分類: 学習＆子ども' : lang === 'es' ? 'Cat: Cursos y Niños' : lang === 'fr' ? 'Cat: Cours & Enfants' : lang === 'pt' ? 'Cat: Cursos e Kids' : 'Category: Kids & Courses' },
                    { value: 'cat:field', label: lang === 'ja' ? '分類: 野外＆通信' : lang === 'es' ? 'Cat: Campo y Superv.' : lang === 'fr' ? 'Cat: Terrain & Survie' : lang === 'pt' ? 'Cat: Campo e Sobrev.' : 'Category: Field & Survival' },
                    { value: 'cat:pro', label: lang === 'ja' ? '分類: 制作＆プロ' : lang === 'es' ? 'Cat: Crear y Pro' : lang === 'fr' ? 'Cat: Créer & Pro' : lang === 'pt' ? 'Cat: Criar e Pro' : 'Category: Create & Pro' },
                    { value: 'cat:community', label: lang === 'ja' ? '分類: オープンツール' : 'Category: Community Tools' },
                  ]}
                  btnClass={`h-8 px-2.5 border text-xs ${isCream ? 'bg-[#EFE0BF]/75 border-[#2B241C]/50 text-[#221C16]' : 'bg-[#1C1922] border-[#EBE4D6]/25 text-[#F2ECE1]'}`}
                  menuClass={isCream ? 'bg-[#EFE1C6] border border-[#2B241C]/50 text-[#221C16] text-xs' : 'bg-[#1C1922] border border-[#EBE4D6]/25 text-[#F2ECE1] text-xs'}
                  align="right"
                />
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className={`h-8 w-44 sm:w-52 px-3 border text-xs placeholder:opacity-55 focus:outline-none ${
                  isCream
                    ? 'bg-[#EFE0BF]/75 border-[#2B241C]/50 text-[#221C16] focus:border-[#221C16]'
                    : 'bg-[#1C1922] border-[#EBE4D6]/25 text-[#F2ECE1] focus:border-[#F0CC66]'
                }`}
              />

              <div className={`inline-flex border ${isCream ? 'border-[#2B241C]/50 bg-[#EFE0BF]/75' : 'border-[#EBE4D6]/25 bg-[#1C1922]'}`}>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`w-8 h-8 flex items-center justify-center border-r ${isCream ? 'border-[#2B241C]/40' : 'border-[#EBE4D6]/20'} ${
                    viewMode === 'grid'
                      ? isCream ? 'bg-[#D7C094]/85 text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                      : 'opacity-65 hover:opacity-100'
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
                  className={`w-8 h-8 flex items-center justify-center border-r ${isCream ? 'border-[#2B241C]/40' : 'border-[#EBE4D6]/20'} ${
                    viewMode === 'list'
                      ? isCream ? 'bg-[#D7C094]/85 text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                  title="List View"
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
                    <rect x="2" y="3" width="12" height="2" />
                    <rect x="2" y="7" width="12" height="2" />
                    <rect x="2" y="11" width="12" height="2" />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('compact')}
                  className={`w-8 h-8 flex items-center justify-center ${
                    viewMode === 'compact'
                      ? isCream ? 'bg-[#D7C094]/85 text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                  title="Compact Minimalist Launcher"
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
                    <rect x="2" y="2" width="3" height="3" />
                    <rect x="6.5" y="2" width="3" height="3" />
                    <rect x="11" y="2" width="3" height="3" />
                    <rect x="2" y="7" width="3" height="3" />
                    <rect x="6.5" y="7" width="3" height="3" />
                    <rect x="11" y="7" width="3" height="3" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* LAUNCHER CATALOG (5-Column Compact Uniform Cards) */}
          {activeTab === 'apps' ? (
            viewMode === 'grid' || viewMode === 'compact' ? (
              <main className="relative z-10 flex-1 px-4 sm:px-6 pt-3 pb-8">
                <div className={viewMode === 'compact'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 items-stretch'
                  : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-stretch'}>
                {filteredModules.map((mod, modIdx) => {
                  const pct = Math.round((mod.downloadedMb / mod.totalMb) * 100);
                  const pastel = getCardSequencePastel(modIdx);
                  const isDark = !isCream;
                  const modInstalled = isModInstalled(mod.id);
                  const dotTone: 'ready' | 'active' | 'uninstalled' | 'error' = mod.updating
                    ? 'active'
                    : appVerifyStatus[mod.id] === 'REPAIR_NEEDED'
                    ? 'error'
                    : modInstalled
                    ? 'ready'
                    : 'uninstalled';
                  if (viewMode === 'compact') {
                    return (
                      <SketchedCard
                        key={mod.id}
                        isDark={isDark}
                        pastel={pastel}
                        onClick={() => {
                          playOpen();
                          setActiveModuleId(mod.id);
                        }}
                        className="group p-4 min-h-[78px] flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="shrink-0 scale-110 origin-left">
                            <EngravedAppIcon id={mod.id} isDark={isDark} />
                          </div>
                          <div className="min-w-0 pl-1">
                            <div className="flex items-center gap-1.5">
                              <StatusDot tone={dotTone} />
                              <span className="font-bold text-sm truncate">{mod.name}</span>
                            </div>
                            <div className="text-[10.5px] font-mono opacity-65 truncate">
                              {TRIAL_MODULE_IDS.has(mod.id) ? 'TRIAL' : mod.version === '0.0.0' ? 'READY' : `V${mod.version}`}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            playOpen();
                            setActiveModuleId(mod.id);
                          }}
                          className={`px-3 py-1.5 border text-[10.5px] font-mono font-semibold uppercase shrink-0 ${
                            isDark
                              ? 'border-[#EBE4D6]/40 bg-[#231F2C]/80 text-[#F2ECE1] hover:bg-[#F2ECE1] hover:text-[#141218]'
                              : 'border-[#2B241C]/60 bg-[#F4E6C9]/70 text-[#221C16] hover:bg-[#262019] hover:text-[#F6EFE0]'
                          }`}
                        >
                          {modInstalled ? t.openBtn : 'GET'}
                        </button>
                      </SketchedCard>
                    );
                  }
                  return (
                    <SketchedCard
                      key={mod.id}
                      isDark={isDark}
                      pastel={pastel}
                      onClick={() => {
                        setModalModuleId(mod.id);
                        setModalSlideIdx(0);
                      }}
                      className="group p-4 h-full min-h-[252px] flex flex-col justify-between cursor-pointer"
                    >
                      <div data-tour={`app-${mod.id}`}>
                        {/* Top Version & GitHub Strip */}
                        <div className={`flex items-center justify-between pb-2.5 mb-3.5 border-b font-mono text-[10px] ${isDark ? 'border-[#EBE4D6]/20' : 'border-[#2B241C]/40'}`}>
                          <div className="flex items-center gap-1.5">
                            <StatusDot tone={dotTone} title={modInstalled ? 'Ready' : 'Not installed'} />
                            <span className="font-semibold tracking-wider" style={{ color: isDark ? pastel.versionDark : pastel.versionLight }}>
                              {mod.updating ? `${mod.version} → ${mod.nextVersion}` : `V${mod.version}`}
                            </span>
                            {TRIAL_MODULE_IDS.has(mod.id) && (
                              <span className={`px-1.5 py-[1px] border text-[8px] font-mono tracking-widest uppercase ${isDark ? 'border-amber-400/50 bg-amber-400/10 text-amber-300' : 'border-[#9A5B13]/60 bg-[#F59E0B]/15 text-[#78350F]'}`}>
                                TRIAL
                              </span>
                            )}
                          </div>
                          <a
                            href={`https://github.com/Alartist40/${mod.id}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="opacity-70 hover:opacity-100 tracking-widest uppercase"
                          >
                            GITHUB ↗
                          </a>
                        </div>

                        {/* Icon + Title + Author Badge */}
                        <div className="flex items-start gap-3.5 mb-3.5">
                          <EngravedAppIcon id={mod.id} isDark={isDark} size="md" />
                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h2 className="font-bold text-[15px] leading-tight tracking-tight truncate">{mod.name}</h2>
                              <span className={`px-1.5 py-[1px] border text-[8.5px] font-mono tracking-wider uppercase opacity-80 ${isDark ? 'border-[#EBE4D6]/25' : 'border-[#2B241C]/45'}`}>
                                BY {mod.author}
                              </span>
                            </div>
                            <p className="text-[11px] opacity-70 truncate mt-1.5">{mod.tagline}</p>
                          </div>
                        </div>

                        <p className="text-[11.5px] leading-relaxed opacity-85 line-clamp-2 min-h-[2.4rem] mb-3">{mod.description}</p>
                        <div className="text-[10px] font-mono opacity-55 mb-3">Last updated: {mod.updated}</div>
                      </div>

                      {/* Bottom Action Row: OPEN + Bookmark + Menu */}
                      <div className="pt-1" onClick={(e) => e.stopPropagation()}>
                        {mod.updating ? (
                          <ProgressStrip
                            stage="DOWNLOADING"
                            pct={pct}
                            downloadedMb={mod.downloadedMb}
                            totalMb={mod.totalMb}
                            colorHex={pastel.hex}
                            onCancel={() => {
                              setModules((prev) =>
                                prev.map((x) => (x.id === mod.id ? { ...x, updating: false } : x))
                              );
                              pushActivityLog(`Cancelled download for ${mod.name}`);
                            }}
                          />
                        ) : !modInstalled ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                playToggle();
                                setModules((prev) =>
                                  prev.map((x) => (x.id === mod.id ? { ...x, updating: true, downloadedMb: 0 } : x))
                                );
                                setInstalledModules((p) => ({ ...p, [mod.id]: true }));
                                api.installAppModule(mod.id).catch(() => {});
                                pushActivityLog(`Installing ${mod.name} (${mod.bundleSize})`);
                              }}
                              className={`flex-1 py-1.5 px-2.5 border text-[10px] font-mono font-semibold tracking-[0.16em] uppercase transition-all ${
                                isDark
                                  ? 'border-[#4ECDC4]/60 bg-[#4ECDC4]/10 text-[#4ECDC4] hover:bg-[#4ECDC4] hover:text-[#141218]'
                                  : 'border-[#2F6F4E]/60 bg-[#2F6F4E]/15 text-[#221C16] hover:bg-[#2F6F4E] hover:text-white'
                              }`}
                            >
                              INSTALL · {mod.bundleSize}
                            </button>
                            <button
                              onClick={() => {
                                setModalModuleId(mod.id);
                                setModalSlideIdx(0);
                              }}
                              className={`p-1.5 border font-mono text-xs leading-none flex items-center justify-center ${isDark ? 'border-[#EBE4D6]/25' : 'border-[#2B241C]/45'}`}
                              title="App Details"
                            >
                              ···
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                playOpen();
                                setActiveModuleId(mod.id);
                              }}
                              className={`flex-1 py-1.5 px-2.5 border text-[10px] font-mono font-semibold tracking-[0.2em] uppercase transition-all ${
                                isDark
                                  ? 'border-[#EBE4D6]/45 bg-[#231F2C]/80 text-[#F2ECE1] hover:bg-[#F2ECE1] hover:text-[#141218]'
                                  : 'border-[#2B241C]/65 bg-[#F4E6C9]/70 text-[#221C16] hover:bg-[#262019] hover:text-[#F6EFE0]'
                              }`}
                            >
                              {t.openBtn}
                            </button>
                            <button
                              onClick={() => setBookmarked((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))}
                              style={
                                bookmarked[mod.id]
                                  ? {
                                      backgroundColor: isDark ? pastel.iconBgDark : pastel.iconBgLight,
                                      borderColor: pastel.hex,
                                      color: isDark ? pastel.hex : '#221C16',
                                    }
                                  : undefined
                              }
                              className={`p-1.5 border transition-colors ${isDark ? 'border-[#EBE4D6]/25' : 'border-[#2B241C]/45'}`}
                              title="Bookmark"
                            >
                              <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill={bookmarked[mod.id] ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5">
                                <path d="M4 2.5h8v11l-4-2.8-4 2.8v-11z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => {
                                setModalModuleId(mod.id);
                                setModalSlideIdx(0);
                              }}
                              className={`p-1.5 border font-mono text-xs leading-none flex items-center justify-center ${isDark ? 'border-[#EBE4D6]/25' : 'border-[#2B241C]/45'}`}
                              title="App Details"
                            >
                              ···
                            </button>
                          </div>
                        )}
                      </div>
                    </SketchedCard>
                  );
                })}
                {userTier !== 'kid' && (sortBy === 'suite' || sortBy === 'az' || sortBy === 'recent' || sortBy === 'cat:community') && (
                  <CommunityLauncherCards
                    isDark={!isCream}
                    isCream={isCream}
                    query={searchQuery}
                    userTier={userTier}
                    startIndex={filteredModules.length}
                    compact={viewMode === 'compact'}
                    sfxMuted={sfxProfile === 'muted'}
                    onLog={pushActivityLog}
                  />
                )}
                </div>
              </main>
            ) : (
              <main className={`relative z-10 flex-1 px-4 sm:px-6 pt-3 pb-8`}>
                <div className={`border divide-y ${isCream ? 'border-[#2B241C]/45 divide-[#2B241C]/25' : 'border-[#EBE4D6]/25 divide-[#EBE4D6]/15'}`}>
                {filteredModules.map((mod) => (
                  <div
                    key={mod.id}
                    onClick={() => {
                      setModalModuleId(mod.id);
                      setModalSlideIdx(0);
                    }}
                    className={`px-5 py-3.5 backdrop-blur-[2px] flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                      isCream ? 'bg-[#F3E6CB]/45 hover:bg-[#E4D1AD]/65' : 'bg-[#14121A]/50 hover:bg-[#1E1B26]/70'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <EngravedAppIcon id={mod.id} isDark={!isCream} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{mod.name}</span>
                          <span className="font-mono text-[0.6rem] opacity-75">
                            {TRIAL_MODULE_IDS.has(mod.id) ? 'TRIAL' : mod.version === '0.0.0' ? 'READY' : `V${mod.version}`}
                          </span>
                          <span className={`px-1.5 py-0.5 border font-mono text-[0.55rem] opacity-75 ${isCream ? 'border-[#2B241C]/40' : 'border-[#EBE4D6]/25'}`}>
                            BY {mod.author}
                          </span>
                        </div>
                        <p className="text-xs opacity-70 truncate">{mod.description}</p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveModuleId(mod.id);
                      }}
                      className={`px-5 h-8 border font-mono text-[0.65rem] font-bold uppercase shrink-0 transition-colors ${
                        isCream
                          ? 'border-[#2B241C]/60 bg-[#EFE1C6]/80 text-[#221C16] hover:bg-[#262019] hover:text-[#F6EFE0]'
                          : 'border-[#EBE4D6]/35 bg-[#18161E]/80 text-[#F2ECE1] hover:bg-[#F0CC66] hover:text-[#141218]'
                      }`}
                    >
                      {t.openBtn}
                    </button>
                  </div>
                ))}
                </div>
              </main>
            )
          ) : activeTab === 'system' ? (
            <div className="relative z-10 flex-1 flex flex-col gap-4 px-4 sm:px-6 pt-3 pb-8">
              <SystemHygieneBar
                isCream={isCream}
                onOpenWizard={() => setWizardOpen(true)}
                logs={activityLogs}
                onLog={pushActivityLog}
              />
              <div className={`p-4 border flex flex-wrap items-center justify-between gap-3 ${isCream ? 'border-[#2B241C]/45 bg-[#EFE0BF]/75 text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#1C1922] text-[#F2ECE1]'}`}>
                <div className="space-y-0.5">
                  <div className="font-mono text-xs font-bold uppercase tracking-wider">Household Sync Bundle (.mzbackup)</div>
                  <div className="font-mono text-[10px] opacity-70">Export or restore habits, Orion RPG progress, bookmarks, notes, and pins offline.</div>
                </div>
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase">
                  <button
                    onClick={() => {
                      const payload: Record<string, string | null> = {};
                      for (let i = 0; i < localStorage.length; i++) {
                        const k = localStorage.key(i);
                        if (k && k.startsWith('mazzaroth_')) payload[k] = localStorage.getItem(k);
                      }
                      const blob = new Blob([JSON.stringify({ app: 'mazzaroth', exportedAt: new Date().toISOString(), storage: payload }, null, 2)], { type: 'application/json' });
                      const a = document.createElement('a');
                      a.href = URL.createObjectURL(blob);
                      a.download = `mazzaroth-${new Date().toISOString().slice(0, 10)}.mzbackup`;
                      a.click();
                      pushActivityLog('Exported .mzbackup household bundle');
                    }}
                    className="px-3 py-1.5 border border-[#F0CC66] bg-[#F0CC66]/15 hover:bg-[#F0CC66] hover:text-[#141218] transition-colors"
                  >
                    Export .mzbackup
                  </button>
                  <label className="px-3 py-1.5 border border-current/35 hover:border-[#4ECDC4] hover:text-[#4ECDC4] cursor-pointer transition-colors">
                    Import .mzbackup
                    <input
                      type="file"
                      accept=".mzbackup,.json"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const data = JSON.parse(await f.text());
                          if (data?.app === 'mazzaroth' && data?.storage && typeof data.storage === 'object') {
                            Object.entries(data.storage).forEach(([k, v]) => {
                              if (k.startsWith('mazzaroth_') && typeof v === 'string') localStorage.setItem(k, v);
                            });
                            pushActivityLog(`Restored ${Object.keys(data.storage).length} keys from ${f.name}`);
                          }
                        } catch {
                          pushActivityLog('Invalid .mzbackup file');
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative z-10 flex-1 flex flex-col px-4 sm:px-6 pt-3 pb-8">
              {/* Modular Data Packs Toolbar */}
              <div className={`px-3.5 py-2 mb-4 border flex flex-wrap items-center justify-between gap-2 ${isCream ? 'border-[#2B241C]/45 bg-[#EFE0BF]/75 text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#1C1922] text-[#F2ECE1]'}`}>
                <span className="font-mono text-[10px] opacity-75">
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
                          accent: '#6BC9A4',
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
                    className={`px-3 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                      isCream
                        ? 'border-[#2B241C]/65 bg-[#D7C094] text-[#221C16] hover:bg-[#262019] hover:text-[#F6EFE0]'
                        : 'border-[#EBE4D6]/40 bg-[#F0CC66] text-[#141218] hover:bg-[#F2ECE1]'
                    }`}
                  >
                    + IMPORT SQLITE / PACK
                  </button>
                </div>
              </div>

              {/* 5-Column Uniform Architectural Data Pack Cards */}
              <main className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-stretch">
                {dataPacks
                  .filter((pk) => {
                    const q = searchQuery.trim().toLowerCase();
                    return !q || pk.name.toLowerCase().includes(q) || pk.theme.toLowerCase().includes(q) || pk.desc.toLowerCase().includes(q);
                  })
                  .map((pk) => (
                    <SketchedCard
                      key={pk.id}
                      isDark={!isCream}
                      className="p-3.5 h-full min-h-[172px] flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-2">
                        <div className={`flex items-center justify-between pb-1.5 border-b font-mono text-[10px] tracking-wider ${isCream ? 'border-[#2B241C]/30' : 'border-[#EBE4D6]/20'}`}>
                          <span className="font-semibold opacity-80">{pk.format} · {pk.theme}</span>
                          <span className="opacity-65">{pk.size}</span>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <div
                            className={`w-9 h-9 border flex items-center justify-center shrink-0 font-mono text-[10px] font-extrabold ${
                              isCream ? 'border-[#2B241C]/45 bg-[#D7C094]/65 text-[#221C16]' : 'border-[#EBE4D6]/30 bg-[#231F2C] text-[#F0CC66]'
                            }`}
                          >
                            {pk.format === 'PMTILES' ? 'MAP' : pk.format === 'JSON' ? 'JSN' : 'DB'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="text-xs font-bold leading-tight truncate">{pk.name}</h3>
                              <span className={`px-1 py-0.5 border font-mono text-[8.5px] uppercase ${isCream ? 'border-[#2B241C]/35 bg-[#EFE0BF]' : 'border-[#EBE4D6]/25 bg-[#141218]'}`}>
                                {pk.source}
                              </span>
                            </div>
                            <p className="text-[11px] line-clamp-2 min-h-[2rem] mt-1 leading-snug opacity-80">{pk.desc}</p>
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
                          className={`flex-1 py-1.5 border font-mono text-[10px] font-semibold tracking-[0.14em] uppercase transition-colors ${
                            pk.installed
                              ? isCream
                                ? 'border-[#2B241C]/55 bg-[#D7C094]/70 text-[#221C16] hover:bg-[#262019] hover:text-[#F6EFE0]'
                                : 'border-[#EBE4D6]/35 bg-[#231F2C] text-[#86DAB8] hover:bg-[#F2ECE1] hover:text-[#141218]'
                              : isCream
                              ? 'border-[#2B241C]/75 bg-[#F4E6C9]/80 text-[#221C16] hover:bg-[#262019] hover:text-[#F6EFE0]'
                              : 'border-[#EBE4D6]/55 bg-[#F0CC66] text-[#141218] hover:bg-[#F2ECE1]'
                          }`}
                        >
                          {pk.installed ? 'MOUNTED ✓' : 'DOWNLOAD'}
                        </button>
                      </div>
                    </SketchedCard>
                  ))}
              </main>
            </div>
          )}

          {/* ARCHITECTURAL FOOTER (Wide-Spaced Flanking Rules for Center Artwork) */}
          <footer className="relative z-20 w-full px-4 sm:px-6 pb-2.5 pt-2 shrink-0">
            <div className="flex items-center justify-between gap-8 mb-1.5 opacity-45">
              <div className={`h-[1px] w-[28%] sm:w-[30%] ${isCream ? 'bg-[#2B241C]' : 'bg-[#EBE4D6]'}`} />
              <div className={`hidden md:block h-[1px] w-[28%] sm:w-[30%] ${isCream ? 'bg-[#2B241C]' : 'bg-[#EBE4D6]'}`} />
            </div>
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.18em]">
              <span className="opacity-65">{t.statusReady}</span>
              <button
                data-tour="search"
                onClick={() => setCmdOpen(true)}
                className={`px-2.5 py-1 border font-mono text-[0.62rem] flex items-center gap-1.5 transition-colors ${
                  isCream
                    ? 'border-[#2B241C]/55 bg-[#EFE1C6] text-[#221C16] hover:bg-[#E4D1AD]'
                    : 'border-[#EBE4D6]/30 hover:border-[#F0CC66] bg-[#141218] text-[#F2ECE1] hover:text-[#F0CC66]'
                }`}
                title="Open Command Palette (Ctrl+K / ⌘K)"
              >
                <span>{lang === 'ja' ? 'スイート検索' : 'Search Suite'}</span>
                <span className={`px-1 py-0.5 text-[0.55rem] ${isCream ? 'bg-[#221C16] text-[#EFE1C6]' : 'bg-[#22202B] text-[#F0CC66]'}`}>⌘K</span>
              </button>
              <span className="hidden sm:inline opacity-65">{filteredModules.length} PILLARS · {dataPacks.filter((p) => p.installed).length} ACTIVE PACKS · ZERO TELEMETRY</span>
            </div>
          </footer>
        </>
      )}
        </div>
      </div>

      {/* ARCHITECTURAL APP DETAILS POPUP MODAL WITH PREVIEW GALLERY */}
      {modalModule && (() => {
        const modalPastel = PILLAR_PASTELS[modalModule.id];
        return (
        <div
          onClick={() => setModalModuleId(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--mz-bg)',
              borderColor: 'var(--mz-border)',
              color: 'var(--mz-ink)',
              borderRightColor: modalPastel.hex,
            }}
            className="relative w-full max-w-5xl max-h-[90vh] border border-r-4 flex flex-col overflow-hidden shadow-2xl"
          >
            <ArchitecturalCrosshairs isDark={!isCream} arm={7} />
            {/* Tinted Hero Header */}
            <div
              style={{
                backgroundColor: isCream ? modalPastel.hoverTintLight : 'var(--mz-surface)',
                borderColor: 'var(--mz-border)',
              }}
              className="p-6 border-b space-y-4 shrink-0"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[0.62rem] tracking-[0.18em] opacity-70 uppercase">
                  {t.appDetails}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => cycleModalModule(-1)}
                    className={`w-7 h-7 border font-mono text-xs transition-colors ${isCream ? 'border-[#2B241C]/50 bg-[#EFE1C6] hover:bg-[#D7C094]' : 'border-[#EBE4D6]/25 bg-[#141218] hover:border-[#F0CC66]'}`}
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => cycleModalModule(1)}
                    className={`w-7 h-7 border font-mono text-xs transition-colors ${isCream ? 'border-[#2B241C]/50 bg-[#EFE1C6] hover:bg-[#D7C094]' : 'border-[#EBE4D6]/25 bg-[#141218] hover:border-[#F0CC66]'}`}
                  >
                    ›
                  </button>
                  <button
                    onClick={() => setModalModuleId(null)}
                    className={`w-7 h-7 border font-mono text-xs ml-1 transition-colors ${isCream ? 'border-[#2B241C]/50 bg-[#EFE1C6] hover:bg-[#D7C094]' : 'border-[#EBE4D6]/25 bg-[#141218] hover:border-[#F0CC66]'}`}
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <EngravedAppIcon id={modalModule.id} isDark={!isCream} size="lg" />
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-2xl font-bold">{modalModule.name}</h2>
                      <span
                        className="px-2 py-0.5 border font-mono text-[0.6rem] font-bold"
                        style={{ borderColor: 'var(--mz-border)', color: isCream ? modalPastel.versionLight : modalPastel.versionDark }}
                      >
                        BY {modalModule.author}
                      </span>
                    </div>
                    <p className="text-xs opacity-80 mt-0.5">{modalModule.tagline}</p>
                    <div className="font-mono text-[0.65rem] opacity-60 mt-1">
                      Version {modalModule.version} · {modalModule.updated}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-1 border border-[#3A8F62]/60 bg-[#3A8F62]/15 text-[#3A8F62] font-mono text-[9.5px] font-bold uppercase">
                    100% OFFLINE
                  </span>
                  <button
                    onClick={async () => {
                      const res = await api.verifyAppModule(modalModule.id).catch(() => null);
                      if (res) {
                        setAppVerifyStatus((p) => ({ ...p, [modalModule.id]: res.status }));
                        pushActivityLog(`${modalModule.name} integrity: ${res.status} (${res.sha256})`);
                        if (res.status === 'VERIFIED') playSuccess();
                      }
                    }}
                    className="px-3 h-9 border border-[#F0CC66]/50 text-[#F0CC66] hover:bg-[#F0CC66]/10 font-mono text-[10px] font-bold uppercase"
                  >
                    {appVerifyStatus[modalModule.id] ? `SHA: ${appVerifyStatus[modalModule.id]}` : 'VERIFY INTEGRITY'}
                  </button>
                  <button
                    onClick={() => {
                      const id = modalModule.id;
                      const currentlyInstalled = isModInstalled(id);
                      playToggle();
                      setInstalledModules((p) => ({ ...p, [id]: !currentlyInstalled }));
                      if (currentlyInstalled) {
                        api.uninstallAppModule(id).catch(() => {});
                        pushActivityLog(`Uninstalled ${modalModule.name}`);
                      } else {
                        api.installAppModule(id).catch(() => {});
                        pushActivityLog(`Installed ${modalModule.name}`);
                      }
                    }}
                    className={`px-4 h-9 border font-mono text-[10px] font-bold uppercase ${
                      isModInstalled(modalModule.id)
                        ? 'border-rose-400/50 text-rose-400 hover:bg-rose-400/10'
                        : 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4]'
                    }`}
                  >
                    {isModInstalled(modalModule.id) ? 'UNINSTALL' : `INSTALL (${modalModule.bundleSize})`}
                  </button>
                  <button
                    onClick={() => {
                      const id = modalModule.id;
                      if (!isModInstalled(id)) setInstalledModules((p) => ({ ...p, [id]: true }));
                      playOpen();
                      setModalModuleId(null);
                      setActiveModuleId(id);
                    }}
                    className={`px-8 h-9 border font-mono text-xs font-bold tracking-[0.16em] uppercase transition-colors ${
                      isCream
                        ? 'border-[#2B241C]/65 bg-[#D7C094] text-[#221C16] hover:bg-[#262019] hover:text-[#F6EFE0]'
                        : 'border-[#EBE4D6]/40 bg-[#F0CC66] text-[#141218] hover:bg-[#F2ECE1]'
                    }`}
                  >
                    {t.openBtn}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  ['HARNESS DOCS ↗', 'https://github.com/Alartist40/mazzaroth-harness'],
                  ['GITHUB ↗', `https://github.com/Alartist40/${modalModule.id}`],
                  ['RELEASES ↗', 'https://github.com/Alartist40/mazzaroth-harness/releases'],
                ].map(([lbl, href]) => (
                  <a
                    key={lbl}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    style={{ borderColor: 'var(--mz-border)', backgroundColor: 'var(--mz-bg)' }}
                    className="px-3 py-1 border font-mono text-[0.6rem] tracking-widest opacity-85 hover:opacity-100"
                  >
                    {lbl}
                  </a>
                ))}
              </div>
            </div>

            {/* Modal Body: Left Interactive Preview Showcase + Right Features & Release */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Showcase Gallery */}
              <div className="lg:col-span-6 space-y-3">
                <div style={{ borderColor: 'var(--mz-border)' }} className="relative aspect-video border bg-[#090710] overflow-hidden">
                  <SlidePreviewSvg mod={modalModule} slideIdx={modalSlideIdx} />
                  <button
                    onClick={() => setModalSlideIdx((i) => (i + 2) % 3)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#141218]/90 border border-[#EBE4D6]/30 text-[#F2ECE1] font-mono text-xs"
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => setModalSlideIdx((i) => (i + 1) % 3)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#141218]/90 border border-[#EBE4D6]/30 text-[#F2ECE1] font-mono text-xs"
                  >
                    ›
                  </button>
                </div>

                <div className="font-mono text-[0.6rem] tracking-widest opacity-65 uppercase">
                  {modalModule.slides[modalSlideIdx]} · {modalSlideIdx + 1}/3
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((idx) => (
                    <button
                      key={idx}
                      onClick={() => setModalSlideIdx(idx)}
                      style={{ borderColor: modalSlideIdx === idx ? modalPastel.hex : 'var(--mz-border)' }}
                      className={`aspect-video border overflow-hidden ${
                        modalSlideIdx === idx ? 'opacity-100' : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      <SlidePreviewSvg mod={modalModule} slideIdx={idx} />
                    </button>
                  ))}
                </div>

                <p className="text-xs opacity-80 leading-relaxed pt-1">{modalModule.overview}</p>
              </div>

              {/* Right Features & Release Metadata */}
              <div className="lg:col-span-6 space-y-5">
                <div className="space-y-2.5">
                  <div className="font-mono text-[0.62rem] tracking-[0.16em] uppercase font-bold" style={{ color: isCream ? modalPastel.versionLight : modalPastel.versionDark }}>
                    {t.featuresHdr}
                  </div>
                  {modalModule.features.map((feat) => (
                    <div key={feat.num} style={{ borderColor: 'var(--mz-border)', backgroundColor: 'var(--mz-surface)' }} className="p-3.5 border space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold" style={{ color: isCream ? modalPastel.versionLight : modalPastel.hex }}>
                          {feat.num}
                        </span>
                        <span className="text-xs font-bold">{feat.title}</span>
                      </div>
                      <p className="text-xs opacity-75 leading-relaxed pl-6">{feat.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <div className="font-mono text-[0.62rem] tracking-[0.16em] uppercase font-bold" style={{ color: isCream ? modalPastel.versionLight : modalPastel.versionDark }}>
                    {t.releaseHdr}
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div style={{ borderColor: 'var(--mz-border)', backgroundColor: 'var(--mz-surface)' }} className="p-3 border">
                      <div className="text-[0.58rem] opacity-60">VERSION</div>
                      <div className="font-bold mt-0.5">{modalModule.version}</div>
                    </div>
                    <div style={{ borderColor: 'var(--mz-border)', backgroundColor: 'var(--mz-surface)' }} className="p-3 border">
                      <div className="text-[0.58rem] opacity-60">BUNDLE SIZE</div>
                      <div className="font-bold mt-0.5">{modalModule.bundleSize}</div>
                    </div>
                  </div>
                  <div style={{ borderColor: 'var(--mz-border)', backgroundColor: 'var(--mz-surface)' }} className="p-3 border text-xs opacity-80">
                    {modalModule.releaseNote}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        );
      })()}
    
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onNavigate={(target) => {
          setNavTarget(target);
          setActiveModuleId(target.moduleId as ModuleId);
        }}
      />

      <TutorialModal
        open={tutorialOpen}
        isFirstPrompt={tutorialFirstPrompt}
        isCream={isCream}
        activeModuleId={activeModuleId}
        onClose={() => {
          setTutorialOpen(false);
          try { localStorage.setItem('mazzaroth_tutorial_seen', '1'); } catch {}
        }}
        onJumpModule={(id) => setActiveModuleId(id as ModuleId | null)}
      />

      {pinModalMode && (
        <div className="fixed inset-0 z-[106] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPinModalMode(null)}>
          <div className={`w-full max-w-sm border p-5 space-y-3 shadow-2xl font-mono text-xs ${
            isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#F0CC66]/50 text-[#F2ECE1]'
          }`} onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between font-bold text-[#F0CC66] border-b border-current/15 pb-2">
              <span>{pinModalMode === 'setup' ? 'PARENT PIN & RECOVERY SETUP' : 'PARENT PIN REQUIRED'}</span>
              <button onClick={() => setPinModalMode(null)}>✕</button>
            </div>
            {pinModalMode === 'setup' ? (
              <div className="space-y-2.5">
                <p className="text-[11px] opacity-80 font-sans">Set a 4-digit PIN and a personal hint to lock switching out of Kid Tier. Write down your 4-word Recovery Key for offline recovery.</p>
                <input
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4-digit PIN (e.g. 1234)"
                  className="w-full px-3 py-2 border border-current/25 bg-transparent text-xs"
                />
                <input
                  value={hintDraft}
                  onChange={(e) => setHintDraft(e.target.value)}
                  placeholder="Password hint (e.g. First campout year)"
                  className="w-full px-3 py-2 border border-current/25 bg-transparent text-xs"
                />
                {parentPin?.recoveryKey && (
                  <div className="p-2 border border-[#4ECDC4]/50 bg-[#4ECDC4]/10 text-[10px]">
                    RECOVERY KEY: <strong className="text-[#4ECDC4]">{parentPin.recoveryKey}</strong>
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (pinDraft.length !== 4) { setPinError('Enter 4 digits.'); return; }
                      const words = ['CEDAR', 'ORION', 'RIVER', 'LAMP', 'STAR', 'ANCHOR', 'OLIVE', 'CROWN'];
                      const d = pinDraft.split('').map(Number);
                      const rk = d.map((n, idx) => words[(n + idx * 2) % words.length]).join('-');
                      setParentPin({ pin: pinDraft, hint: hintDraft.trim() || 'No hint set', recoveryKey: rk });
                      playSuccess();
                      setPinError(`Saved! Recovery Key: ${rk}`);
                    }}
                    className="flex-1 py-2 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-bold"
                  >
                    SAVE PIN
                  </button>
                  {parentPin && (
                    <button
                      onClick={() => { setParentPin(null); setPinModalMode(null); playToggle(); }}
                      className="px-3 py-2 border border-rose-400/50 text-rose-400 font-bold"
                    >
                      REMOVE
                    </button>
                  )}
                </div>
                {pinError && <div className="text-[10px] text-[#F0CC66]">{pinError}</div>}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="text-[11px] opacity-80">Hint: <strong>{parentPin?.hint}</strong></div>
                <input
                  type="password"
                  value={unlockInput}
                  onChange={(e) => setUnlockInput(e.target.value)}
                  placeholder="Enter 4-digit PIN or 4-word Recovery Key"
                  className="w-full px-3 py-2 border border-current/25 bg-transparent text-xs"
                />
                <button
                  onClick={() => {
                    const val = unlockInput.trim().toUpperCase();
                    if (parentPin && (val === parentPin.pin || val === parentPin.recoveryKey)) {
                      playSuccess();
                      if (pendingTier) setUserTier(pendingTier);
                      setPendingTier(null);
                      setPinModalMode(null);
                    } else {
                      setPinError('Incorrect PIN or Recovery Key. Terminal fallback: mazzaroth reset-pin');
                    }
                  }}
                  className="w-full py-2 border border-[#F0CC66] bg-[#F0CC66]/15 text-[#F0CC66] font-bold"
                >
                  UNLOCK TIER
                </button>
                {pinError && <div className="text-[10px] text-rose-400">{pinError}</div>}
              </div>
            )}
          </div>
        </div>
      )}

      {tierNoteOpen && (
        <div className="fixed inset-0 z-[105] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setTierNoteOpen(false)}>
          <div className={`w-full max-w-md border p-5 space-y-3 shadow-2xl font-mono text-xs ${
            isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#F0CC66]/50 text-[#F2ECE1]'
          }`} onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between font-bold text-[#F0CC66] border-b border-current/15 pb-2">
              <span>PARENT &amp; ACCESS TIER GUIDE</span>
              <button onClick={() => setTierNoteOpen(false)}>✕</button>
            </div>
            <div className="space-y-2 text-[11px] leading-relaxed opacity-90 font-sans">
              <p><strong>Why AI is disabled in Kid Tier:</strong> Heavy reliance on AI weakens developing critical thinking and frontal-lobe focus, and local models can hallucinate inaccurate facts that young learners cannot yet filter. <strong>Nebula</strong> (AI Librarian), <strong>Nova</strong> (AI 3D generation), <strong>Spectra</strong>, and <strong>Pyxis</strong> are hidden in Kid Tier to encourage active reading, puzzle-solving, and real-world skills.</p>
              <p><strong>Casual Tier:</strong> Adds <strong>Spectra</strong> diagrams, <strong>Nova</strong>, and <strong>Lyra</strong> for everyday reading and family study without coding tools.</p>
              <p><strong>Pro Tier:</strong> Full technical suite including <strong>Pyxis</strong> Python academy and <strong>Nebula</strong> vault tools.</p>
            </div>
          </div>
        </div>
      )}

      {reportOpen && (
        <div className="fixed inset-0 z-[105] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setReportOpen(false)}>
          <div className={`w-full max-w-md border p-5 space-y-3 shadow-2xl font-mono text-xs ${
            isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#F0CC66]/50 text-[#F2ECE1]'
          }`} onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between font-bold text-[#F0CC66] border-b border-current/15 pb-2">
              <span>CONFIDENTIAL DIAGNOSTIC REPORT</span>
              <button onClick={() => setReportOpen(false)}>✕</button>
            </div>
            <p className="text-[11px] opacity-80 leading-relaxed">
              Zero telemetry is ever sent automatically. Your notes, Bible highlights, and local file paths are stripped from this bundle.
            </p>
            <textarea
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              rows={4}
              placeholder="Describe the bug or feedback…"
              className="w-full p-2.5 border border-current/25 bg-transparent text-xs resize-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const payload = {
                    suite_version: '2.0.0',
                    tier: userTier,
                    theme: launcherTheme,
                    lang,
                    active_module: activeModuleId || 'launcher',
                    user_agent: navigator.userAgent.split(') ')[0] + ')',
                    description: reportNote.trim() || '(no description)',
                    timestamp: new Date().toISOString(),
                  };
                  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                  const u = URL.createObjectURL(blob);
                  const a = document.createElement('a'); a.href = u; a.download = 'mazzaroth-redacted-report.json'; a.click(); URL.revokeObjectURL(u);
                  playSuccess();
                }}
                className="py-2 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-bold"
              >
                EXPORT .JSON
              </button>
              <button
                onClick={() => {
                  const summary = `[Mazzaroth Report | tier=${userTier} | lang=${lang} | module=${activeModuleId || 'launcher'}]\n${reportNote.trim()}`;
                  navigator.clipboard?.writeText(summary).catch(() => {});
                  setReportCopied(true);
                  setTimeout(() => setReportCopied(false), 2000);
                  playSuccess();
                }}
                className="py-2 border border-current/35 font-bold"
              >
                {reportCopied ? '✓ COPIED' : 'COPY REDACTED'}
              </button>
            </div>
          </div>
        </div>
      )}

      <FirstRunWizard
        open={wizardOpen}
        isCream={isCream}
        onClose={() => setWizardOpen(false)}
        onApplyPreset={({ tier, perf, theme }) => {
          setUserTier(tier);
          if (tier === 'kid') setLauncherTheme('cream');
          setLauncherTheme(theme);
          setPowerMode(perf === 'eco' ? 'field' : 'performance');
          try {
            localStorage.setItem('mazzaroth_perf_mode', perf);
            document.documentElement.dataset.perfMode = perf;
          } catch {}
        }}
      />

      {syncOpen && (
        <div className="fixed inset-0 z-[105] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSyncOpen(false)}>
          <div className={`w-full max-w-md border p-5 space-y-3.5 shadow-2xl font-mono text-xs ${
            isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#4ECDC4]/60 text-[#F2ECE1]'
          }`} onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between font-bold text-[#4ECDC4] border-b border-current/15 pb-2">
              <span>LOCAL MESH &amp; LAN STUDY SYNC</span>
              <button onClick={() => setSyncOpen(false)}>✕</button>
            </div>
            <p className="text-[11px] opacity-80 leading-relaxed">
              Share your Bible highlights, notes, field pins, GeoJSON routes, and mastery seals across devices on the same local Wi-Fi/hotspot with zero internet.
            </p>
            <div className="p-2.5 border border-current/20 bg-black/15 text-[10px] space-y-1">
              <div className="opacity-65">LAN HOST ADDRESS (SHARE ON SAME WI-FI):</div>
              <div className="font-bold text-[#F0CC66] select-all">{window.location.origin}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const bundle: Record<string, string> = {};
                  for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.startsWith('mazzaroth_')) bundle[k] = localStorage.getItem(k) || '';
                  }
                  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), bundle }, null, 2)], { type: 'application/json' });
                  const u = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = u;
                  a.download = `study-sync-${new Date().toISOString().slice(0, 10)}.mazzaroth-sync.json`;
                  a.click();
                  URL.revokeObjectURL(u);
                  playSuccess();
                  setSyncMsg(`Exported ${Object.keys(bundle).length} local study stores.`);
                }}
                className="py-2 border border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold uppercase text-[10px]"
              >
                EXPORT SYNC BUNDLE
              </button>
              <label className="py-2 border border-[#4ECDC4] text-[#4ECDC4] font-bold uppercase text-[10px] text-center cursor-pointer">
                IMPORT SYNC BUNDLE
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      try {
                        const parsed = JSON.parse(String(reader.result || '{}'));
                        const b = parsed.bundle || {};
                        let count = 0;
                        Object.entries(b).forEach(([k, v]) => {
                          if (k.startsWith('mazzaroth_') && typeof v === 'string') {
                            localStorage.setItem(k, v);
                            count += 1;
                          }
                        });
                        playSuccess();
                        setSyncMsg(`Imported ${count} study stores — reload to apply everywhere.`);
                      } catch {
                        setSyncMsg('Invalid .mazzaroth-sync.json file.');
                      }
                    };
                    reader.readAsText(f);
                  }}
                />
              </label>
            </div>
            {syncMsg && <div className="text-[10px] text-[#4ECDC4] font-bold">{syncMsg}</div>}
          </div>
        </div>
      )}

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