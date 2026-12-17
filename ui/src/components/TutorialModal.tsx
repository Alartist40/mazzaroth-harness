import React, { useEffect, useState } from 'react';
import { playClick, playOpen, playToggle } from '../utils/sfx';
import { useSuite } from '../context/SuiteContext';
import type { LangCode } from '../types';

interface TourStop {
  id: string;
  selector?: string;
  moduleId?: string | null; // null = launcher, undefined = any
  badge: string;
  title: string;
  text: string;
  actionLabel?: string;
}

const TOUR_I18N: Record<
  LangCode,
  {
    introBadge: string;
    introTitle: string;
    introDesc: string;
    startBtn: string;
    skipBtn: string;
    stops: Partial<Record<string, { badge: string; title: string; text: string; actionLabel?: string }>>;
  }
> = {
  en: {
    introBadge: 'MAZZAROTH · INTERACTIVE ROAD-SIGN TOUR',
    introTitle: 'Take a guided tour around the UI?',
    introDesc: 'Small road-sign popups will appear right beside each button and follow you inside each app. You can restart anytime via ? GUIDE in the top bar.',
    startBtn: 'START GUIDED TOUR →',
    skipBtn: 'SKIP FOR NOW',
    stops: {},
  },
  ja: {
    introBadge: 'MAZZAROTH · インタラクティブ案内ツアー',
    introTitle: '画面の使い方をガイドツアーで見ますか？',
    introDesc: '各ボタンのすぐ横に案内ポップアップが表示され、アプリ内部でも順番に説明します。右上の「? GUIDE」からいつでも再開できます。',
    startBtn: 'ガイドツアーを開始 →',
    skipBtn: '今はスキップ',
    stops: {
      theme: { badge: 'ステップ 1 · テーマ', title: 'ユニバーサルテーマ', text: 'クリーム・ナイト・テラコッタ・アメジストを切り替えられます。すべてのアプリに自動反映されます。' },
      lang: { badge: 'ステップ 2 · 言語', title: '多言語切り替え', text: 'ここで言語を切り替えると、メニュー・聖書訳・音声案内がスイート全体で即座に切り替わります。' },
      search: { badge: 'ステップ 3 · ⌘K + 音声', title: 'スイート検索＆音声ジャンプ', text: '「スイート検索」または ⌘K を押し、MIC で聖句・星座・サバイバル資料へ直接ジャンプできます。' },
      nebula: { badge: 'ステップ 4 · NEBULA', title: 'Nebula（3D知識アーカイブ）', text: '3D銀河／ニューロン表示で知識を探索し、司書AIやDrop-to-Wikiを利用できます。', actionLabel: 'NEBULAを開く →' },
      'nebula-inside': { badge: 'NEBULA 内部', title: 'タブ・トレイル・磁石', text: '上部タブで銀河・司書AI・リサーチ・Wiki生成を切替。ブラックホールモードやトレイル追跡も試せます。' },
      astrolabe: { badge: 'ステップ 5 · ASTROLABE', title: 'Astrolabe（地図＆全天ドーム）', text: 'オフラインPMTiles地球地図とGPS連動の全天3D星座ドームを搭載。', actionLabel: 'ASTROLABEを開く →' },
      'astrolabe-inside': { badge: 'ASTROLABE 内部', title: '地図ピン＆3D星座球体', text: '地図にピンを配置したり、3D球体モードで南北の星座を自由に回転・クリックできます。' },
      vesper: { badge: 'ステップ 6 · VESPER', title: 'Vesper（聖書・EGW・JYM）', text: '66巻の聖書＆音声、122冊のEGW書庫、JYMパスファインダー教材と3D幕屋を収録。', actionLabel: 'VESPERを開く →' },
      'vesper-inside': { badge: 'VESPER 内部', title: '音声朗読・声クローン・3D幕屋', text: '聖書朗読、暗唱エコー、3D幕屋ウォークスルー、JYMロープ結びアニメを体験できます。' },
      spectra: { badge: 'ステップ 7 · SPECTRA', title: 'Spectra（聖書データ科学）', text: '聖書相互参照・預言年表・系図・タイムラインドキュメンタリーとSQL/Pythonノートブック。', actionLabel: 'SPECTRAを開く →' },
      solstice: { badge: 'ステップ 8 · SOLSTICE', title: 'Solstice（学習＆習慣）', text: 'AIチューターとの音声会話、フラッシュカード、毎日の習慣グリッドでXPを獲得。', actionLabel: 'SOLSTICEを開く →' },
      nova: { badge: 'ステップ 9 · NOVA', title: 'Nova（3D＆スプライトスタジオ）', text: '3Dジオラマ作成・.OBJ書き出しに加え、スプライト切り抜き＆アニメーションプレビューを搭載。', actionLabel: 'NOVAを開く →' },
      lyra: { badge: 'ステップ 10 · LYRA', title: 'Lyra（オフライン音声スタジオ）', text: '5〜15秒の音声サンプルから声をクローンし、Pocket-TTSや音声メモを実行できます。', actionLabel: 'LYRAを開く →' },
      field: { badge: 'ステップ 11 · CHRONOS / HERMES', title: 'Chronos · Hermes', text: 'AES暗号化遠征日誌、双方向モールス／LoRaフレームをオフライン収録。', actionLabel: 'CHRONOSを開く →' },
      'field-inside': { badge: 'FIELD SUITE 内部', title: '日誌・モールス・LoRa', text: '01 Chronosで配給計算＆AES暗号化、02 Hermesでテキスト↔モールス変換＆LoRa送信を行います。' },
      almanac: { badge: 'ステップ 17 · ASTRO ALMANAC', title: '統合天文ハブ＆天球ドーム', text: '2D/3D天球ドーム、精密惑星太陽系儀、日食月食シミュレーター、赤色ナイトビジョンを搭載。', actionLabel: 'ALMANACを開く →' },
      helios: { badge: 'ステップ 18 · HELIOS', title: 'Helios（オフグリッド太陽光設計）', text: '24時間発電vs残量グラフ、季節別傾斜角、MPPT直並列、AWG配線電圧降下を計算。', actionLabel: 'HELIOSを開く →' },
      cadence: { badge: 'ステップ 19 · CADENCE', title: 'Cadence（音楽＆賛美スタジオ）', text: '五線譜アニメ付き賛美歌、ポリフォニック鍵盤、振り子メトロノーム、音感訓練を収録。', actionLabel: 'CADENCEを開く →' },
      ledger: { badge: 'ステップ 20 · LEDGER', title: 'Ledger（家庭備蓄＆種子台帳）', text: '家族の自給日数計算、12ヶ月播種カレンダー、72時間防災チェックリストを管理。', actionLabel: 'LEDGERを開く →' },
      loom: { badge: 'ステップ 21 · LOOM', title: 'Loom（教材＆.mzpackスタジオ）', text: '一括貼り付けでカード作成、反転テスト・自動クイズ実行、.mzpack書き出しに対応。', actionLabel: 'LOOMを開く →' },
    },
  },
  es: {
    introBadge: 'MAZZAROTH · TOUR GUIADO INTERACTIVO',
    introTitle: '¿Quieres hacer un recorrido guiado por la interfaz?',
    introDesc: 'Aparecerán pequeños carteles junto a cada botón y te seguirán dentro de cada app. Puedes reiniciarlo en cualquier momento con ? GUIDE.',
    startBtn: 'INICIAR TOUR →',
    skipBtn: 'OMITIR',
    stops: {
      theme: { badge: 'PASO 1 · TEMAS', title: 'Temas Universales', text: 'Elige Crema, Noche, Terracota o Amatista. Todas las apps se adaptan automáticamente.' },
      lang: { badge: 'PASO 2 · IDIOMA', title: 'Selector de Idioma', text: 'Cambia el idioma aquí: menús, versiones bíblicas y voz se actualizan en toda la suite.' },
      search: { badge: 'PASO 3 · ⌘K + VOZ', title: 'Búsqueda y Voz', text: 'Pulsa ⌘K o Search Suite y usa MIC para saltar directo a un versículo, estrella o manual.' },
      nebula: { badge: 'PASO 4 · NEBULA', title: 'Nebula (Bóveda 3D)', text: 'Explora tu archivo offline en galaxia 3D, consulta al Bibliotecario IA o usa Drop-to-Wiki.', actionLabel: 'ABRIR NEBULA →' },
      astrolabe: { badge: 'PASO 5 · ASTROLABE', title: 'Astrolabe (Mapas y Cielo)', text: 'Mapas PMTiles sin conexión y esfera celeste 3D sincronizada con tu GPS.', actionLabel: 'ABRIR ASTROLABE →' },
      vesper: { badge: 'PASO 6 · VESPER', title: 'Vesper (Biblia, EGW y JYM)', text: 'Biblia de 66 libros, 122 libros EGW, currículo JYM y Tabernáculo 3D.', actionLabel: 'ABRIR VESPER →' },
      spectra: { badge: 'PASO 7 · SPECTRA', title: 'Spectra (Ciencia de Datos)', text: 'Diagramas bíblicos, profecías, genealogía y cuaderno reactivo SQL/Python.', actionLabel: 'ABRIR SPECTRA →' },
      solstice: { badge: 'PASO 8 · SOLSTICE', title: 'Solstice (Academia y Hábitos)', text: 'Tutor IA por voz, tarjetas de estudio y hábitos diarios con XP.', actionLabel: 'ABRIR SOLSTICE →' },
      nova: { badge: 'PASO 9 · NOVA', title: 'Nova (Estudio 3D y Sprites)', text: 'Crea escenas 3D en .OBJ o recorta y anima hojas de sprites.', actionLabel: 'ABRIR NOVA →' },
      lyra: { badge: 'PASO 10 · LYRA', title: 'Lyra (Estudio de Voz)', text: 'Clona voces offline con Pocket-TTS y dicta notas con Whisper/Handy.', actionLabel: 'ABRIR LYRA →' },
      field: { badge: 'PASO 11 · CHRONOS / HERMES', title: 'Chronos · Hermes', text: 'Bitácora cifrada AES-256 y Morse bidireccional / LoRa offline.', actionLabel: 'ABRIR FIELD →' },
      almanac: { badge: 'PASO 17 · ASTRO ALMANAC', title: 'Centro Astronómico y Domo 3D', text: 'Domo Celeste 2D/3D, Planetario Kepleriano, Eclipses y Visión Nocturna Roja.', actionLabel: 'ABRIR ALMANAC →' },
      helios: { badge: 'PASO 18 · HELIOS', title: 'Helios (Ingeniería Solar Off-Grid)', text: 'Curva solar 24h vs SoC, ángulo de paneles, MPPT y caída de tensión AWG.', actionLabel: 'ABRIR HELIOS →' },
      cadence: { badge: 'PASO 19 · CADENCE', title: 'Cadence (Estudio Musical)', text: 'Himnario con pentagrama animado, teclado polifónico, metrónomo de péndulo y oído.', actionLabel: 'ABRIR CADENCE →' },
      ledger: { badge: 'PASO 20 · LEDGER', title: 'Ledger (Autonomía y Semillas)', text: 'Días de autonomía familiar, calendario de siembra 12 meses y mochila 72h.', actionLabel: 'ABRIR LEDGER →' },
      loom: { badge: 'PASO 21 · LOOM', title: 'Loom (Estudio .mzpack)', text: 'Importación masiva de tarjetas, test interactivo, simulador de quiz y exportación .mzpack.', actionLabel: 'ABRIR LOOM →' },
    },
  },
  fr: {
    introBadge: 'MAZZAROTH · VISITE GUIDÉE INTERACTIVE',
    introTitle: 'Voulez-vous suivre la visite guidée ?',
    introDesc: 'Des repères apparaîtront près de chaque bouton et vous suivront dans chaque application. Relancez via ? GUIDE à tout moment.',
    startBtn: 'DÉMARRER LA VISITE →',
    skipBtn: 'PASSER',
    stops: {
      theme: { badge: 'ÉTAPE 1 · THÈMES', title: 'Thèmes Universels', text: 'Choisissez Crème, Nuit, Terre Cuite ou Améthyste pour toute la suite.' },
      lang: { badge: 'ÉTAPE 2 · LANGUE', title: 'Sélecteur de Langue', text: 'Les menus, traductions bibliques et voix s’adaptent instantanément.' },
      search: { badge: 'ÉTAPE 3 · ⌘K + VOIX', title: 'Recherche & Voix', text: 'Appuyez sur ⌘K pour accéder à un verset, une étoile ou un manuel.' },
      nebula: { badge: 'ÉTAPE 4 · NEBULA', title: 'Nebula (Coffre 3D)', text: 'Explorez votre base en galaxie 3D et collaborez avec les agents IA.', actionLabel: 'OUVRIR NEBULA →' },
      astrolabe: { badge: 'ÉTAPE 5 · ASTROLABE', title: 'Astrolabe (Cartes & Ciel)', text: 'Cartes hors-ligne PMTiles et sphère céleste 3D complète.', actionLabel: 'OUVRIR ASTROLABE →' },
      vesper: { badge: 'ÉTAPE 6 · VESPER', title: 'Vesper (Bible, EGW & JYM)', text: '66 livres bibliques, 122 livres EGW, cours JYM et Tabernacle 3D.', actionLabel: 'OUVRIR VESPER →' },
      spectra: { badge: 'ÉTAPE 7 · SPECTRA', title: 'Spectra (Science des Données)', text: 'Schémas bibliques, chronologie audio et cahier SQL/Python.', actionLabel: 'OUVRIR SPECTRA →' },
      solstice: { badge: 'ÉTAPE 8 · SOLSTICE', title: 'Solstice (Académie & Habitudes)', text: 'Tuteur vocal IA, fiches de révision et suivi d’habitudes.', actionLabel: 'OUVRIR SOLSTICE →' },
      nova: { badge: 'ÉTAPE 9 · NOVA', title: 'Nova (Studio 3D & Sprites)', text: 'Modélisation 3D .OBJ et découpeur/animateur de sprites.', actionLabel: 'OUVRIR NOVA →' },
      lyra: { badge: 'ÉTAPE 10 · LYRA', title: 'Lyra (Studio Vocal)', text: 'Clonage vocal hors-ligne et dictée vocale locale.', actionLabel: 'OUVRIR LYRA →' },
      field: { badge: 'ÉTAPE 11 · CHRONOS / HERMES', title: 'Chronos · Hermes', text: 'Journal chiffré AES-256 et Morse bidirectionnel / LoRa hors-ligne.', actionLabel: 'OUVRIR FIELD →' },
      almanac: { badge: 'ÉTAPE 17 · ASTRO ALMANAC', title: 'Hub Astronomique & Dôme 3D', text: 'Dôme Céleste 2D/3D, Planétaire, Éclipses et Vision Nocturne Rouge.', actionLabel: 'OUVRIR ALMANAC →' },
      helios: { badge: 'ÉTAPE 18 · HELIOS', title: 'Helios (Ingénierie Solaire)', text: 'Courbe 24h PV vs SoC, inclinaison, chaînes MPPT et chute de tension AWG.', actionLabel: 'OUVRIR HELIOS →' },
      cadence: { badge: 'ÉTAPE 19 · CADENCE', title: 'Cadence (Studio Musical)', text: 'Hymnaire animé, clavier polyphonique, métronome à pendule et oreille musicale.', actionLabel: 'OUVRIR CADENCE →' },
      ledger: { badge: 'ÉTAPE 20 · LEDGER', title: 'Ledger (Vivres & Semences)', text: 'Autonomie calorique familiale, calendrier de semis 12 mois et sac 72h.', actionLabel: 'OUVRIR LEDGER →' },
      loom: { badge: 'ÉTAPE 21 · LOOM', title: 'Loom (Studio .mzpack)', text: 'Import par lot, cartes recto-verso, quiz auto-généré et export .mzpack.', actionLabel: 'OUVRIR LOOM →' },
    },
  },
  pt: {
    introBadge: 'MAZZAROTH · TOUR GUIADO INTERATIVO',
    introTitle: 'Deseja fazer um tour guiado pela interface?',
    introDesc: 'Pequenos avisos aparecerão ao lado de cada botão e acompanharão você dentro dos aplicativos. Reinicie quando quiser em ? GUIDE.',
    startBtn: 'INICIAR TOUR →',
    skipBtn: 'PULAR AGORA',
    stops: {
      theme: { badge: 'PASSO 1 · TEMAS', title: 'Temas Universais', text: 'Escolha Creme, Noite, Terracota ou Ametista para toda a suíte.' },
      lang: { badge: 'PASSO 2 · IDIOMA', title: 'Seletor de Idioma', text: 'Menus, versões bíblicas e narração são atualizados em todo o sistema.' },
      search: { badge: 'PASSO 3 · ⌘K + VOZ', title: 'Busca e Voz', text: 'Pressione ⌘K para saltar direto para versículos, estrelas ou manuais.' },
      nebula: { badge: 'PASSO 4 · NEBULA', title: 'Nebula (Cofre 3D)', text: 'Explore seus dados em galáxia 3D e consulte o Bibliotecário IA.', actionLabel: 'ABRIR NEBULA →' },
      astrolabe: { badge: 'PASSO 5 · ASTROLABE', title: 'Astrolabe (Mapas e Céu)', text: 'Mapas PMTiles offline e esfera celeste 3D sincronizada ao GPS.', actionLabel: 'ABRIR ASTROLABE →' },
      vesper: { badge: 'PASSO 6 · VESPER', title: 'Vesper (Bíblia, EGW e JYM)', text: '66 livros bíblicos, 122 livros EGW, currículo JYM e Tabernáculo 3D.', actionLabel: 'ABRIR VESPER →' },
      spectra: { badge: 'PASSO 7 · SPECTRA', title: 'Spectra (Ciência de Dados)', text: 'Diagramas bíblicos, documentário em áudio e caderno SQL/Python.', actionLabel: 'ABRIR SPECTRA →' },
      solstice: { badge: 'PASSO 8 · SOLSTICE', title: 'Solstice (Academia e Hábitos)', text: 'Tutor de voz IA, cartões de estudo e hábitos diários com XP.', actionLabel: 'ABRIR SOLSTICE →' },
      nova: { badge: 'PASSO 9 · NOVA', title: 'Nova (Estúdio 3D e Sprites)', text: 'Modelos 3D .OBJ além de recorte e animação de sprites.', actionLabel: 'ABRIR NOVA →' },
      lyra: { badge: 'PASSO 10 · LYRA', title: 'Lyra (Estúdio de Voz)', text: 'Clonagem de voz offline com Pocket-TTS e ditado local.', actionLabel: 'ABRIR LYRA →' },
      field: { badge: 'PASSO 11 · CHRONOS / HERMES', title: 'Chronos · Hermes', text: 'Diário criptografado AES-256 e Morse bidirecional / LoRa offline.', actionLabel: 'ABRIR FIELD →' },
      almanac: { badge: 'PASSO 17 · ASTRO ALMANAC', title: 'Centro Astronômico e Domo 3D', text: 'Domo Celeste 2D/3D, Planetário, Eclipses e Visão Noturna Vermelha.', actionLabel: 'ABRIR ALMANAC →' },
      helios: { badge: 'PASSO 18 · HELIOS', title: 'Helios (Engenharia Solar)', text: 'Curva solar 24h vs SoC, inclinação, MPPT e queda de tensão AWG.', actionLabel: 'ABRIR HELIOS →' },
      cadence: { badge: 'PASSO 19 · CADENCE', title: 'Cadence (Estúdio Musical)', text: 'Hinário com pauta animada, teclado polifônico, metrônomo de pêndulo e ouvido.', actionLabel: 'ABRIR CADENCE →' },
      ledger: { badge: 'PASSO 20 · LEDGER', title: 'Ledger (Autonomia e Sementes)', text: 'Dias de autonomia familiar, calendário de plantio 12 meses e mochila 72h.', actionLabel: 'ABRIR LEDGER →' },
      loom: { badge: 'PASSO 21 · LOOM', title: 'Loom (Estúdio .mzpack)', text: 'Importação em lote, cartões interativos, simulador de quiz e exportação .mzpack.', actionLabel: 'ABRIR LOOM →' },
    },
  },
};

const TOUR_STOPS: TourStop[] = [
  {
    id: 'theme',
    selector: '[data-tour="theme"]',
    moduleId: null,
    badge: 'STEP 1 · THEMES',
    title: 'Universal Themes',
    text: 'Pick Cream, Night, Terracotta, or Amethyst here. Every app in Mazzaroth automatically adapts to your theme.',
  },
  {
    id: 'lang',
    selector: '[data-tour="lang"]',
    moduleId: null,
    badge: 'STEP 2 · LANGUAGE',
    title: 'EN / 日本語 Switcher',
    text: 'Switch languages here — UI menus, Bible translations, and speech engines update across the entire suite.',
  },
  {
    id: 'tiers',
    selector: '[data-tour="tier"]',
    moduleId: null,
    badge: 'STEP 3 · ACCESS TIERS',
    title: 'Kids · Casual · Pro Guardrails',
    text: '01 · KIDS enforces a Strict Zero-AI Guardrail (no LLM prompts, no Nova/Logica/Pharos) to protect children from hallucinations and screen overload. 02 · CASUAL enables citation-locked RAG. 03 · PRO unlocks the full lab & developer tools.',
  },
  {
    id: 'search',
    selector: '[data-tour="search"]',
    moduleId: null,
    badge: 'STEP 4 · ⌘K + VOICE',
    title: 'Search & Voice Jump',
    text: 'Click Search Suite in the bottom bar (or press ⌘K anywhere) and tap MIC to jump straight to any Bible verse, star, or manual.',
  },
  {
    id: 'nebula',
    selector: '[data-tour="app-nebula"]',
    moduleId: null,
    badge: 'STEP 4 · NEBULA',
    title: 'Nebula (3D Knowledge Vault)',
    text: 'Explore your offline vault in 3D Galaxy/Neuron view, talk to Librarian AI, or drop files into Drop-to-Wiki.',
    actionLabel: 'OPEN NEBULA →',
  },
  {
    id: 'nebula-inside',
    moduleId: 'nebula',
    badge: 'INSIDE NEBULA',
    title: 'Galaxy, Librarian, Drop-to-Wiki & Athenaeum',
    text: 'Toggle BLACK HOLE mode in Galaxy, drag agents in Librarian AI, preview & scan data/inbox/ in Drop-to-Wiki (Trial), or read PDFs with saved progress in Athenaeum (Trial)!',
  },
  {
    id: 'astrolabe',
    selector: '[data-tour="app-astrolabe"]',
    moduleId: null,
    badge: 'STEP 5 · TERRA',
    title: 'Terra (Orbis Maps, Silvae & Ledger)',
    text: 'Switch between OFFLINE PMTiles, ONLINE cached streets, and BIBLE Atlas. Right-click anywhere to drop photo/note pins, measure distance, or sync trips with Ledger Pantry.',
    actionLabel: 'OPEN TERRA →',
  },
  {
    id: 'astrolabe-inside',
    moduleId: 'astrolabe',
    badge: 'INSIDE TERRA',
    title: 'Right-Click Pins, Tile Cache & Solar Shadow',
    text: 'Zoom naturally from world overview into downloaded regional packs or cached online streets. Right-click to drop geo-tagged photo pins, view the live day/night terminator, or open 02 · Silvae & 03 · Ledger.',
  },
  {
    id: 'vesper',
    selector: '[data-tour="app-vesper"]',
    moduleId: null,
    badge: 'STEP 6 · SANCTUARY',
    title: 'Sanctuary (Bible, EGW Archive & Cadence)',
    text: 'Browse the 66-Book Bible and 122 EGW volumes on interactive wooden bookshelves with localized covers, plus 3D Tabernacle & Cadence Hymnal.',
    actionLabel: 'OPEN SANCTUARY →',
  },
  {
    id: 'vesper-inside',
    moduleId: 'vesper',
    badge: 'INSIDE SANCTUARY',
    title: 'Bookshelf Spines, Commentary & 3D Tabernacle',
    text: 'Click any spine on the wooden shelf to reveal its localized cover, then open the full parallel reader, 21 EGW Devotionals, [EGW] Commentary, or 3D Sanctuary!',
  },
  {
    id: 'spectra',
    selector: '[data-tour="app-spectra"]',
    moduleId: null,
    badge: 'STEP 7 · SPECTRA',
    title: 'Spectra (Data Science & Diagrams)',
    text: 'Bible Chord, Prophecy Time-Wheel, Kinship Spotlight, Chronicle Timeline & Reactive Python/SQL Notebook (with ELI10 narrator).',
    actionLabel: 'OPEN SPECTRA →',
  },
  {
    id: 'solstice',
    selector: '[data-tour="app-solstice"]',
    moduleId: null,
    badge: 'STEP 8 · SOLSTICE',
    title: 'Solstice (Academy & Habits)',
    text: 'Talk back-and-forth with your AI Tutor (MIC + VOICE LOOP), run 60s Speed-Run Blitz, and view earned badges in SEAL BOOK.',
    actionLabel: 'OPEN SOLSTICE →',
  },
  {
    id: 'nova',
    selector: '[data-tour="app-nova"]',
    moduleId: null,
    badge: 'STEP 9 · NOVA',
    title: 'Nova (3D Creation Studio)',
    text: 'Build 3D dioramas with + Tent/Rocket presets or MIC (Voice-to-3D), SNAP grid, Blueprint/Turntable modes, and .OBJ/.PNG export.',
    actionLabel: 'OPEN NOVA →',
  },
  {
    id: 'lyra',
    selector: '[data-tour="app-lyra"]',
    moduleId: null,
    badge: 'STEP 10 · LYRA',
    title: 'Lyra (Offline Voice Studio)',
    text: 'Clone voices offline from 5–15s .WAV samples, switch the global Pocket-TTS narrator, and dictate memos with Handy/Whisper STT.',
    actionLabel: 'OPEN LYRA →',
  },
  {
    id: 'field',
    selector: '[data-tour="app-field"]',
    moduleId: null,
    badge: 'STEP 11 · CHRONOS · HERMES',
    title: 'Chronos · Hermes · Herbarium',
    text: 'Expedition ration/lunar planner + .MD logbook, two-way Text ↔ Morse & LoRa frame builder, and Botany & First-Aid Encyclopedia.',
    actionLabel: 'OPEN FIELD SUITE →',
  },
  {
    id: 'field-inside',
    moduleId: 'field',
    badge: 'INSIDE FIELD SUITE',
    title: 'Logbook, LoRa/Morse & Botany Encyclopedia',
    text: 'Switch between 01 Chronos (rations & journal), 02 Hermes (Text ↔ Morse + LoRa presets + 650Hz audio), and 03 Herbarium (searchable plants & toxic look-alikes). Also try TIER: KID/CASUAL/PRO and REPORT in the top bar!',
  },
  {
    id: 'orion',
    selector: '[data-tour="app-orion"]',
    moduleId: null,
    badge: 'STEP 12 · ORION',
    title: 'Orion (Turn-Based Battle & Card Binder)',
    text: 'Solve scaled Crosswords (5×5 to 11×11) to strike bosses in the Turn-Based Arena using Armory gear, and collect Study Cards in your Binder!',
    actionLabel: 'OPEN ORION →',
  },
  {
    id: 'pyxis',
    selector: '[data-tour="app-pyxis"]',
    moduleId: null,
    badge: 'STEP 13 · PYXIS',
    title: 'Pyxis (30 Days of Python)',
    text: 'Learn Python from basics to pro (crediting Asabeneh/30-Days-Of-Python) and test any lesson directly inside Spectra Notebook!',
    actionLabel: 'OPEN PYXIS →',
  },
  {
    id: 'library',
    selector: '[data-tour="app-library"]',
    moduleId: null,
    badge: 'STEP 14 · ATHENAEUM',
    title: 'Athenaeum (Visual Library & PDF Reader)',
    text: 'Browse vertical book spines by theme or Favorites, and upload your own local PDFs to read directly offline!',
    actionLabel: 'OPEN ATHENAEUM →',
  },
  {
    id: 'jym',
    selector: '[data-tour="app-jym"]',
    moduleId: null,
    badge: 'STEP 15 · JYM ACADEMY',
    title: 'JYM Academy (Pathfinder & Skills)',
    text: 'Dedicated Pathfinder & Junior Youth curriculum with progressive classes, interactive Knot Animator, Field Decision Trees, and Survival Kit Builder!',
    actionLabel: 'OPEN JYM →',
  },
  {
    id: 'botany',
    selector: '[data-tour="app-botany"]',
    moduleId: null,
    badge: 'STEP 16 · BOTANY ATLAS',
    title: 'Botany & Apothecary Atlas',
    text: 'Filter wild medicinal and edible plants by Leaf, Flower, and Season, check toxic look-alike warnings, and send cards to Solstice!',
    actionLabel: 'OPEN BOTANY →',
  },
  {
    id: 'almanac',
    selector: '[data-tour="app-almanac"]',
    moduleId: null,
    badge: 'STEP 17 · ASTRO ALMANAC',
    title: 'Unified Astronomy Hub & Celestial Dome',
    text: 'All astronomy now lives here: 2D/3D Celestial Dome, Planetary Atlas, Solar/Lunar Eclipse Time-Scrubber, Messier Catalog, and Red Night-Vision Mode!',
    actionLabel: 'OPEN ALMANAC →',
  },
  {
    id: 'helios',
    selector: '[data-tour="app-helios"]',
    moduleId: null,
    badge: 'STEP 18 · HELIOS',
    title: 'Helios — Off-Grid Solar & Battery Sizing',
    text: 'Calculate daily watt-hour budgets, solar array wattage by latitude/season, LiFePO4 battery banks, and DC copper wire voltage drop offline.',
    actionLabel: 'OPEN HELIOS →',
  },
  {
    id: 'cadence',
    selector: '[data-tour="app-cadence"]',
    moduleId: null,
    badge: 'STEP 19 · CADENCE',
    title: 'Cadence — Hymnal, Tuner & Ear Training',
    text: 'Play public-domain hymn melodies via WebAudio, keep time with the precision metronome, tune with A440 pitch forks, and drill intervals.',
    actionLabel: 'OPEN CADENCE →',
  },
  {
    id: 'ledger',
    selector: '[data-tour="app-ledger"]',
    moduleId: null,
    badge: 'STEP 20 · LEDGER',
    title: 'Ledger — Family Pantry, Seeds & Emergency Kit',
    text: 'Track household food rotation, heirloom seed germination viability, and emergency field kits completely offline.',
    actionLabel: 'OPEN LEDGER →',
  },
  {
    id: 'loom',
    selector: '[data-tour="app-loom"]',
    moduleId: null,
    badge: 'STEP 21 · LOOM',
    title: 'Loom — Custom Lesson & .mzpack Studio',
    text: 'Author custom flashcards and Pathfinder/Sabbath School decks, send them to Solstice, or export shareable .mzpack.json bundles.',
    actionLabel: 'OPEN LOOM →',
  },
];

export const TutorialModal: React.FC<{
  open: boolean;
  isFirstPrompt: boolean;
  isCream: boolean;
  activeModuleId: string | null;
  onClose: () => void;
  onJumpModule: (moduleId: string | null) => void;
}> = ({ open, isFirstPrompt, isCream, activeModuleId, onClose, onJumpModule }) => {
  const { lang } = useSuite();
  const tourLoc = TOUR_I18N[lang] || TOUR_I18N.en;
  const [started, setStarted] = useState(!isFirstPrompt);
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  useEffect(() => {
    if (!isFirstPrompt) setStarted(true);
  }, [isFirstPrompt, open]);

  const rawStep = TOUR_STOPS[stepIdx] || TOUR_STOPS[0];
  const locStop = tourLoc.stops[rawStep.id];
  const step = locStop ? { ...rawStep, ...locStop } : rawStep;

  // Auto-advance or sync when user opens a module during the tour
  useEffect(() => {
    if (!open || !started) return;
    if (activeModuleId && step.moduleId !== activeModuleId) {
      const match = TOUR_STOPS.findIndex((s) => s.moduleId === activeModuleId);
      if (match >= 0) setStepIdx(match);
    }
  }, [activeModuleId, open, started]);

  // Measure target element bounding box for road-sign positioning
  useEffect(() => {
    if (!open || !started) return;
    const measure = () => {
      if (!step.selector) {
        setRect(null);
        return;
      }
      const el = document.querySelector(step.selector) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    measure();
    const t = setTimeout(measure, 120);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [open, started, stepIdx, step.selector, activeModuleId]);

  if (!open) return null;

  if (!started) {
    return (
      <div className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div className={`w-full max-w-md border p-5 space-y-3.5 shadow-2xl ${
          isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#F0CC66]/55 text-[#F2ECE1]'
        }`}>
          <div className={`font-mono text-[10px] font-bold uppercase tracking-widest ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
            {tourLoc.introBadge}
          </div>
          <h2 className="text-lg font-extrabold">{tourLoc.introTitle}</h2>
          <p className="text-xs opacity-80 leading-relaxed">
            {tourLoc.introDesc}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => { playToggle(); setStarted(true); setStepIdx(0); onJumpModule(null); }}
              className={`px-4 py-2 border font-mono text-xs font-bold uppercase ${
                isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
              }`}
            >
              {tourLoc.startBtn}
            </button>
            <button
              onClick={() => { playClick(); onClose(); }}
              className="px-4 py-2 border border-current/30 font-mono text-xs uppercase opacity-80 hover:opacity-100"
            >
              {tourLoc.skipBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Compute road-sign box position next to highlighted element (or top-center inside apps)
  const popStyle: React.CSSProperties = rect
    ? {
        position: 'fixed',
        top: Math.min(window.innerHeight - 220, rect.top + rect.height + 12),
        left: Math.max(16, Math.min(window.innerWidth - 340, rect.left)),
        zIndex: 96,
      }
    : {
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 96,
      };

  const targetAppId = step.id.replace('-inside', '');
  const hasAppLaunch = ['nebula', 'astrolabe', 'vesper', 'spectra', 'solstice', 'nova'].includes(targetAppId) && !activeModuleId;

  return (
    <>
      {rect && (
        <div
          className="fixed pointer-events-none z-[94] border-2 border-[#4ECDC4] shadow-[0_0_0_4px_rgba(78,205,196,0.22)] transition-all duration-200"
          style={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8 }}
        />
      )}

      <div
        style={popStyle}
        className={`w-[320px] border p-3.5 space-y-2.5 shadow-2xl ${
          isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#4ECDC4] text-[#F2ECE1]'
        }`}
      >
        <div className="flex items-center justify-between font-mono text-[10px] font-bold">
          <span className={isCream ? 'text-[#9E5B14]' : 'text-[#4ECDC4]'}>{step.badge}</span>
          <button onClick={() => { playClick(); onClose(); }} className="opacity-65 hover:opacity-100 uppercase">EXIT ✕</button>
        </div>
        <div className="text-sm font-extrabold">{step.title}</div>
        <p className="text-xs opacity-85 leading-relaxed">{step.text}</p>
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-current/15">
          <div className="flex gap-1">
            <button
              disabled={stepIdx === 0}
              onClick={() => {
                playClick();
                const prev = TOUR_STOPS[Math.max(0, stepIdx - 1)];
                if (prev.moduleId === null && activeModuleId) onJumpModule(null);
                setStepIdx((i) => Math.max(0, i - 1));
              }}
              className="px-2 py-1 border border-current/30 font-mono text-[10px] uppercase disabled:opacity-35"
            >
              ←
            </button>
            {stepIdx < TOUR_STOPS.length - 1 ? (
              <button
                onClick={() => {
                  playClick();
                  const next = TOUR_STOPS[stepIdx + 1];
                  if (next.moduleId === null && activeModuleId) onJumpModule(null);
                  setStepIdx((i) => i + 1);
                }}
                className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase ${
                  isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                }`}
              >
                NEXT →
              </button>
            ) : (
              <button
                onClick={() => { playClick(); onClose(); }}
                className="px-2.5 py-1 border border-[#4ECDC4] bg-[#4ECDC4] text-[#141218] font-mono text-[10px] font-bold uppercase"
              >
                DONE ✓
              </button>
            )}
          </div>
          {hasAppLaunch && (
            <button
              onClick={() => {
                playOpen();
                onJumpModule(targetAppId);
              }}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase ${
                isCream ? 'border-[#2F6F4E] text-[#2F6F4E]' : 'border-[#4ECDC4] text-[#4ECDC4]'
              }`}
            >
              {step.actionLabel || 'OPEN ↗'}
            </button>
          )}
          {activeModuleId && (
            <button
              onClick={() => {
                playClick();
                onJumpModule(null);
                setStepIdx((i) => Math.min(TOUR_STOPS.length - 1, i + 1));
              }}
              className="px-2 py-1 border border-current/30 font-mono text-[10px] uppercase"
            >
              LAUNCHER ↩
            </button>
          )}
        </div>
      </div>
    </>
  );
};
