export type LangCode = 'en' | 'es' | 'fr' | 'ja' | 'pt';
export type UserTier = 'kid' | 'casual' | 'pro';
export type ModuleId =
  | 'nebula'
  | 'astrolabe'
  | 'vesper'
  | 'spectra'
  | 'solstice'
  | 'nova'
  | 'lyra'
  | 'field'
  | 'orion'
  | 'pyxis'
  | 'library'
  | 'jym'
  | 'botany'
  | 'almanac'
  | 'helios'
  | 'cadence'
  | 'ledger'
  | 'loom';

export interface ModuleFeature {
  num: string;
  title: string;
  desc: string;
}

export interface MazzarothModule {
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

export interface DbNode {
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

export interface ConstellationStar {
  id: string;
  label: string;
  r: number;
  a: number;
  primary?: boolean;
}

export interface ConstellationDef {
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

export interface PlanetaryBody {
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

export interface StarSystemDef {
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

export interface MapPlace {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  regionId: string;
  elevation: string;
  roads: number;
}

export interface OfflineMapPack {
  id: string;
  name: string;
  sizeMb: number;
  downloaded: boolean;
  progress: number;
  centerLat: number;
  centerLon: number;
}

export interface HabitTask {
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

export interface StepGoal {
  id: string;
  title: string;
  rewardXp: number;
  rewardGp: number;
  claimed: boolean;
  steps: { id: string; text: string; done: boolean }[];
}

export interface BibleVerseEntry {
  book: string;
  chapter: number;
  verse: number;
  versions: Record<string, string>;
  lexicon: { lemma: string; translit: string; root: string; note: string };
}

export interface DevotionalItem {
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

