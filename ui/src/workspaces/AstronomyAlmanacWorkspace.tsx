import React, { lazy, Suspense, useEffect, useState } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { awardStudyCard } from '../utils/cardRewards';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

const ConstellationsWorkspace = lazy(() => import('./ConstellationsWorkspace'));

type AstroTab = 'dome' | 'planets' | 'messier' | 'lunar' | 'vault';

interface PlanetSpec {
  id: string;
  name: string;
  type: string;
  au: number;
  diamKm: string;
  orbitDays: number;
  orbitLabel: string;
  moons: string;
  tilt: string;
  gravity: string;
  temp: string;
  atmo: string;
  color: string;
  note: string;
}

const PLANETARY_DATA: PlanetSpec[] = [
  { id: 'mercury', name: 'Mercury', type: 'Terrestrial', au: 0.39, diamKm: '4,879 km', orbitDays: 88, orbitLabel: '88 d', moons: '0', tilt: '0.03°', gravity: '3.7 m/s²', temp: '-180°C to +430°C', atmo: 'Exosphere (Na, O₂, He)', color: '#9ca3af', note: 'Heavily cratered Caloris Basin world; fastest orbital velocity (47.4 km/s) hugging the Sun at twilight.' },
  { id: 'venus', name: 'Venus', type: 'Terrestrial', au: 0.72, diamKm: '12,104 km', orbitDays: 225, orbitLabel: '225 d', moons: '0', tilt: '177.4°', gravity: '8.87 m/s²', temp: '+465°C mean', atmo: '96.5% CO₂ · H₂SO₄ clouds', color: '#f59e0b', note: 'Brightest morning/evening "star" (Mag -4.6); exhibits Galileo-discovered crescent phases in small telescopes.' },
  { id: 'earth', name: 'Earth', type: 'Terrestrial', au: 1.0, diamKm: '12,742 km', orbitDays: 365.25, orbitLabel: '365.25 d', moons: '1 (Luna)', tilt: '23.44°', gravity: '9.81 m/s²', temp: '+15°C mean', atmo: '78% N₂ · 21% O₂ · 1% Ar', color: '#38bdf8', note: 'Liquid-water biosphere stabilized by a 23.4° seasonal tilt, dipolar magnetosphere, and tidal Moon ("formed to be inhabited", Isa 45:18).' },
  { id: 'mars', name: 'Mars', type: 'Terrestrial', au: 1.52, diamKm: '6,779 km', orbitDays: 687, orbitLabel: '687 d', moons: '2 (Phobos, Deimos)', tilt: '25.19°', gravity: '3.72 m/s²', temp: '-63°C mean', atmo: '95% CO₂ · 2.6% N₂', color: '#ef4444', note: 'Iron-oxide desert hosting Olympus Mons (21.9 km volcano), Valles Marineris (4,000 km canyon), and seasonal CO₂/H₂O polar caps.' },
  { id: 'jupiter', name: 'Jupiter', type: 'Gas Giant', au: 5.2, diamKm: '139,820 km', orbitDays: 4333, orbitLabel: '11.86 yr', moons: '95 (Io, Europa, Ganymede, Callisto)', tilt: '3.13°', gravity: '24.79 m/s²', temp: '-110°C cloud top', atmo: '90% H₂ · 10% He · NH₃ bands', color: '#fb923c', note: 'King of planets (318 Earth masses); counter-rotating zonal cloud belts, Great Red Spot anticyclone, and 4 Galilean moons visible in 7×50 binoculars.' },
  { id: 'saturn', name: 'Saturn', type: 'Gas Giant', au: 9.58, diamKm: '116,460 km', orbitDays: 10759, orbitLabel: '29.45 yr', moons: '146 (Titan, Enceladus)', tilt: '26.73°', gravity: '10.44 m/s²', temp: '-140°C cloud top', atmo: '96% H₂ · 3% He', color: '#eab308', note: 'Spectacular water-ice A/B/C ring system split by the 4,800 km Cassini Division; north polar hexagonal jet stream and haze-shrouded moon Titan.' },
  { id: 'uranus', name: 'Ice Giant', type: 'Ice Giant', au: 19.2, diamKm: '50,724 km', orbitDays: 30687, orbitLabel: '84.0 yr', moons: '28 (Titania, Oberon, Miranda)', tilt: '97.77°', gravity: '8.69 m/s²', temp: '-195°C', atmo: '83% H₂ · 15% He · 2.3% CH₄', color: '#22d3ee', note: 'Discovered by William Herschel (1781); rolls sideways at 97.8° axial tilt with 13 dark vertical rings and pale cyan methane upper clouds.' },
  { id: 'neptune', name: 'Neptune', type: 'Ice Giant', au: 30.05, diamKm: '49,244 km', orbitDays: 60190, orbitLabel: '164.8 yr', moons: '16 (Triton)', tilt: '28.32°', gravity: '11.15 m/s²', temp: '-200°C', atmo: '80% H₂ · 19% He · 1.5% CH₄', color: '#6366f1', note: 'Pinpointed via pure celestial mechanics by Le Verrier & Adams (1846); deep azure methane atmosphere driven by 2,100 km/h supersonic winds.' },
];

// Detailed multi-layered vector planet renderer (crisp at any zoom, zero raster bloat)
const DetailedPlanetSvg: React.FC<{ id: string; size?: number }> = ({ id, size = 76 }) => (
  <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0 overflow-visible">
    <defs>
      <radialGradient id={`sh-${id}`} cx="34%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
        <stop offset="55%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.68" />
      </radialGradient>
      <clipPath id={`clip-${id}`}>
        <circle cx="50" cy="50" r="30" />
      </clipPath>
    </defs>

    {/* Saturn Back Rings */}
    {id === 'saturn' && (
      <g transform="rotate(-21 50 50)">
        <path d="M 4 50 A 46 14 0 0 1 96 50" fill="none" stroke="#fde047" strokeWidth="5.5" strokeOpacity="0.55" />
        <path d="M 11 50 A 39 11.5 0 0 1 89 50" fill="none" stroke="#ca8a04" strokeWidth="4" strokeOpacity="0.7" />
      </g>
    )}
    {/* Uranus Back Vertical Ring */}
    {id === 'uranus' && (
      <path d="M 50 7 A 11 43 0 0 0 50 93" fill="none" stroke="#67e8f9" strokeWidth="2.2" strokeOpacity="0.45" />
    )}

    {/* Planet Sphere Base + Surface Detail inside Clip */}
    <g clipPath={`url(#clip-${id})`}>
      {id === 'mercury' && (
        <>
          <circle cx="50" cy="50" r="30" fill="#8b8f99" />
          <circle cx="40" cy="40" r="6" fill="#6b7280" stroke="#cbd5e1" strokeOpacity="0.3" strokeWidth="0.8" />
          <circle cx="58" cy="46" r="8.5" fill="#646a75" stroke="#d1d5db" strokeOpacity="0.25" strokeWidth="1" />
          <circle cx="46" cy="60" r="4.5" fill="#525864" />
          <circle cx="62" cy="64" r="3.5" fill="#717784" />
          <circle cx="33" cy="56" r="5" fill="#5f6572" />
        </>
      )}
      {id === 'venus' && (
        <>
          <circle cx="50" cy="50" r="30" fill="#d97706" />
          <path d="M18 36 Q50 28 82 38" stroke="#fde68a" strokeWidth="6" fill="none" opacity="0.55" />
          <path d="M16 49 Q48 56 84 47" stroke="#fbbf24" strokeWidth="7" fill="none" opacity="0.6" />
          <path d="M20 62 Q52 68 80 60" stroke="#fef3c7" strokeWidth="5" fill="none" opacity="0.45" />
          <path d="M24 27 Q50 23 76 29" stroke="#b45309" strokeWidth="4" fill="none" opacity="0.5" />
        </>
      )}
      {id === 'earth' && (
        <>
          <circle cx="50" cy="50" r="30" fill="#1d4ed8" />
          {/* Continents */}
          <path d="M32 34 C38 30, 45 34, 44 42 C42 48, 36 53, 39 62 C34 64, 28 54, 30 43 Z" fill="#16a34a" />
          <path d="M53 31 C63 29, 71 36, 69 47 C66 56, 59 66, 54 61 C51 54, 49 41, 53 31 Z" fill="#15803d" />
          {/* Polar Ice Caps */}
          <ellipse cx="50" cy="21" rx="18" ry="4" fill="#f8fafc" opacity="0.88" />
          <ellipse cx="50" cy="79" rx="16" ry="3.5" fill="#f8fafc" opacity="0.82" />
          {/* Cloud Swirls */}
          <path d="M24 44 Q46 39 72 46" stroke="#ffffff" strokeWidth="2.5" fill="none" opacity="0.55" strokeLinecap="round" />
          <path d="M28 58 Q54 63 76 55" stroke="#ffffff" strokeWidth="2" fill="none" opacity="0.45" strokeLinecap="round" />
        </>
      )}
      {id === 'mars' && (
        <>
          <circle cx="50" cy="50" r="30" fill="#c2410c" />
          <ellipse cx="44" cy="54" rx="14" ry="7" fill="#7c2d12" opacity="0.55" transform="rotate(-12 44 54)" />
          {/* Valles Marineris scar & Olympus Mons */}
          <path d="M33 50 Q50 53 67 48" stroke="#431407" strokeWidth="2.2" fill="none" opacity="0.75" />
          <circle cx="37" cy="40" r="3.5" fill="#9a3412" stroke="#fdba74" strokeWidth="0.7" opacity="0.8" />
          {/* Polar Ice Caps */}
          <ellipse cx="50" cy="21" rx="13" ry="3.2" fill="#fff7ed" opacity="0.9" />
          <ellipse cx="50" cy="79" rx="10" ry="2.5" fill="#ffedd5" opacity="0.75" />
        </>
      )}
      {id === 'jupiter' && (
        <>
          <circle cx="50" cy="50" r="30" fill="#e7b98a" />
          <rect x="18" y="27" width="64" height="5" fill="#9a5b32" opacity="0.75" />
          <rect x="18" y="36" width="64" height="6.5" fill="#c26d38" opacity="0.85" />
          <rect x="18" y="46" width="64" height="4" fill="#fef3c7" opacity="0.7" />
          <rect x="18" y="53" width="64" height="7.5" fill="#b4532a" opacity="0.88" />
          <rect x="18" y="65" width="64" height="4.5" fill="#7c4324" opacity="0.75" />
          {/* Great Red Spot */}
          <ellipse cx="58" cy="57" rx="7.2" ry="4.4" fill="#dc2626" stroke="#fecaca" strokeWidth="1" />
        </>
      )}
      {id === 'saturn' && (
        <>
          <circle cx="50" cy="50" r="30" fill="#eab308" />
          <rect x="18" y="30" width="64" height="6" fill="#a16207" opacity="0.45" />
          <rect x="18" y="41" width="64" height="7" fill="#fef08a" opacity="0.55" />
          <rect x="18" y="53" width="64" height="6" fill="#ca8a04" opacity="0.6" />
          <rect x="18" y="64" width="64" height="5" fill="#854d0e" opacity="0.45" />
        </>
      )}
      {id === 'uranus' && (
        <>
          <circle cx="50" cy="50" r="30" fill="#22d3ee" />
          <rect x="33" y="18" width="7" height="64" fill="#67e8f9" opacity="0.45" />
          <rect x="54" y="18" width="9" height="64" fill="#0891b2" opacity="0.35" />
        </>
      )}
      {id === 'neptune' && (
        <>
          <circle cx="50" cy="50" r="30" fill="#2563eb" />
          <path d="M18 38 Q50 35 82 39" stroke="#1e40af" strokeWidth="5" fill="none" opacity="0.7" />
          <path d="M18 60 Q50 63 82 59" stroke="#1d4ed8" strokeWidth="5" fill="none" opacity="0.7" />
          {/* Great Dark Spot + White Methane Cirrus */}
          <ellipse cx="44" cy="52" rx="6.5" ry="4" fill="#172554" opacity="0.85" />
          <path d="M38 47 Q46 45 53 48" stroke="#e0f2fe" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <path d="M55 36 Q64 35 71 37" stroke="#bae6fd" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </>
      )}
      {/* 3D Terminator & Specular Lighting Overlay */}
      <circle cx="50" cy="50" r="30" fill={`url(#sh-${id})`} />
    </g>

    {/* Atmospheric Rim Glow for Earth */}
    {id === 'earth' && <circle cx="50" cy="50" r="30.6" fill="none" stroke="#38bdf8" strokeWidth="1.2" opacity="0.55" />}

    {/* Saturn Front Rings + Cassini Division */}
    {id === 'saturn' && (
      <g transform="rotate(-21 50 50)">
        <path d="M 96 50 A 46 14 0 0 1 4 50" fill="none" stroke="#fde047" strokeWidth="5.5" strokeOpacity="0.88" />
        <path d="M 92 50 A 42 12.6 0 0 1 8 50" fill="none" stroke="#09080d" strokeWidth="1.3" strokeOpacity="0.85" />
        <path d="M 89 50 A 39 11.5 0 0 1 11 50" fill="none" stroke="#eab308" strokeWidth="4" strokeOpacity="0.9" />
      </g>
    )}
    {/* Uranus Front Vertical Ring */}
    {id === 'uranus' && (
      <path d="M 50 7 A 11 43 0 0 1 50 93" fill="none" stroke="#a5f3fc" strokeWidth="2.2" strokeOpacity="0.8" />
    )}
  </svg>
);

const MESSIER_CATALOG = [
  { id: 'M1', name: 'Crab Nebula', const: 'Taurus', mag: '8.4', dist: '6,500 ly', note: 'Supernova remnant recorded in 1054 AD; visible in binoculars as a faint oval patch.' },
  { id: 'M31', name: 'Andromeda Galaxy', const: 'Andromeda', mag: '3.4', dist: '2.5M ly', note: 'Nearest major spiral galaxy; naked-eye visible under dark rural skies with two companion galaxies.' },
  { id: 'M42', name: 'Orion Nebula', const: 'Orion', mag: '4.0', dist: '1,344 ly', note: 'Glowing stellar nursery in Orion’s sword; Trapezium star quartet resolves in any small telescope.' },
  { id: 'M45', name: 'Pleiades (Seven Sisters)', const: 'Taurus', mag: '1.6', dist: '444 ly', note: 'Jewel-like blue open cluster celebrated in Job 38:31 ("sweet influences of Pleiades") and Amos 5:8.' },
  { id: 'M13', name: 'Hercules Globular Cluster', const: 'Hercules', mag: '5.8', dist: '22,200 ly', note: 'Dense spherical city of ~300,000 ancient stars high overhead on summer evenings.' },
  { id: 'M57', name: 'Ring Nebula', const: 'Lyra', mag: '8.8', dist: '2,300 ly', note: 'Glowing ionized planetary-nebula smoke ring halfway between Sulafat and Sheliak below Vega.' },
  { id: 'M8', name: 'Lagoon Nebula', const: 'Sagittarius', mag: '6.0', dist: '4,100 ly', note: 'Rich emission nebula along the summer Milky Way core crossed by a dark dust lane.' },
  { id: 'M104', name: 'Sombrero Galaxy', const: 'Virgo', mag: '8.0', dist: '29M ly', note: 'Edge-on spiral galaxy bisected by a razor-sharp equatorial dust lane and brilliant bulge.' },
];

const LUNAR_LANDMARKS = [
  { name: 'Mare Tranquillitatis', type: 'Basalt Maria', coords: '8.5° N, 31.4° E', desc: 'Smooth dark volcanic plain; historic Apollo 11 Statio Tranquillitatis landing site.' },
  { name: 'Tycho Crater', type: 'Ray Crater (85 km)', coords: '43.3° S, 11.2° W', desc: 'Young highland crater casting bright 1,500 km ejecta rays across the southern hemisphere at Full Moon.' },
  { name: 'Copernicus Crater', type: 'Terraced Crater (93 km)', coords: '9.6° N, 20.1° W', desc: '"Monarch of the Moon" — dramatic 3.8 km terraced walls and twin central mountain peaks.' },
  { name: 'Plato Crater', type: 'Lava-Flooded Crater (101 km)', coords: '51.6° N, 9.3° W', desc: 'Inky-dark smooth floor bordering Mare Imbrium, casting jagged sawtooth rim shadows at sunrise.' },
  { name: 'Montes Apenninus', type: 'Lunar Mountain Range', coords: '19.9° N, 0.0° W', desc: 'Rugged 600 km arc of 5 km peaks framing the southeastern rim of Mare Imbrium.' },
  { name: 'Aristarchus Plateau', type: 'Brightest Lunar Feature', coords: '23.7° N, 47.4° W', desc: 'So reflective it glows visibly in Earthshine inside binoculars adjacent to Schröter’s Valley.' },
];

const METEOR_SHOWERS = [
  { name: 'Quadrantids', peak: 'Jan 3–4', zhr: '80–120/hr', radiant: 'Boötes', note: 'Sharp 6-hour peak of blue fireball meteors; best viewed between midnight and dawn.' },
  { name: 'Lyrids', peak: 'Apr 21–22', zhr: '18/hr', radiant: 'Lyra (near Vega)', note: 'Observed for 2,700 years; dust trail of long-period Comet Thatcher.' },
  { name: 'Perseids', peak: 'Aug 12–13', zhr: '90/hr', radiant: 'Perseus', note: 'Beloved warm summer shower from Comet Swift-Tuttle; fast meteors with glowing ionized trains.' },
  { name: 'Orionids', peak: 'Oct 21–22', zhr: '20/hr', radiant: 'Orion', note: 'Swift 66 km/s particles shed by Halley’s Comet.' },
  { name: 'Leonids', peak: 'Nov 17–18', zhr: '15/hr', radiant: 'Leo', note: 'Comet Tempel-Tuttle stream famous for historic 1833 & 1966 meteor storms.' },
  { name: 'Geminids', peak: 'Dec 13–14', zhr: '120/hr', radiant: 'Gemini', note: 'Year’s richest reliable shower — slow, multi-colored rocky meteors from asteroid 3200 Phaethon.' },
];

export const AstronomyAlmanacWorkspace: React.FC<{ initialConstellation?: string }> = ({ initialConstellation }) => {
  const { theme, lang, sendToAcademy } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<AstroTab>('dome');
  const [nightVision, setNightVision] = useState(false);
  const [orreryDay, setOrreryDay] = useState(145);
  const [orreryPlaying, setOrreryPlaying] = useState(false);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetSpec>(PLANETARY_DATA[4]); // Jupiter default
  const [eclipseKind, setEclipseKind] = useState<'solar' | 'lunar'>('solar');
  const [eclipsePhase, setEclipsePhase] = useState(50);
  const [vaultQuery, setVaultQuery] = useState('constellation star planet');
  const [vaultHits, setVaultHits] = useState<api.SearchHit[]>([]);

  useEffect(() => {
    if (initialConstellation) setTab('dome');
  }, [initialConstellation]);

  useEffect(() => {
    if (!orreryPlaying || tab !== 'planets') return;
    const id = window.setInterval(() => {
      if (!document.hidden) setOrreryDay((d) => d + 4);
    }, 60);
    return () => clearInterval(id);
  }, [orreryPlaying, tab]);

  useEffect(() => {
    if (tab !== 'vault') return;
    api.searchVault(vaultQuery || 'star', 12).then(setVaultHits).catch(() => {});
  }, [tab, vaultQuery]);

  const cardCls = nightVision
    ? 'relative border border-[#FF2A2A]/45 bg-[#050000] text-[#FF2A2A]'
    : 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = nightVision
    ? 'border-[#FF2A2A]/50 text-[#FF2A2A] hover:bg-[#FF2A2A]/15'
    : isCream
      ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10'
      : 'border-[var(--mz-border)] hover:bg-white/10';

  const trAstro = {
    en: { t1: '01 · CELESTIAL DOME', t2: '02 · PLANETARY ORRERY', t3: '03 · MESSIER & ECLIPSE', t4: '04 · LUNAR & METEORS', t5: '05 · VAULT' },
    ja: { t1: '01 · 天球ドーム', t2: '02 · 惑星太陽系儀', t3: '03 · メシエ・日食月食', t4: '04 · 月面・流星群', t5: '05 · 天文百科' },
    es: { t1: '01 · DOMO CELESTE', t2: '02 · PLANETARIO', t3: '03 · MESSIER Y ECLIPSES', t4: '04 · LUNA Y METEOROS', t5: '05 · BÓVEDA' },
    fr: { t1: '01 · DÔME CÉLESTE', t2: '02 · PLANÉTAIRE', t3: '03 · MESSIER & ÉCLIPSES', t4: '04 · LUNE & MÉTÉORES', t5: '05 · ARCHIVES' },
    pt: { t1: '01 · DOMO CELESTE', t2: '02 · PLANETÁRIO', t3: '03 · MESSIER E ECLIPSES', t4: '04 · LUA E METEOROS', t5: '05 · COFRE' },
  }[lang] || { t1: '01 · CELESTIAL DOME', t2: '02 · PLANETARY ORRERY', t3: '03 · MESSIER & ECLIPSE', t4: '04 · LUNAR & METEORS', t5: '05 · VAULT' };

  const totalityPct = Math.max(0, Math.round(100 - Math.abs(eclipsePhase - 50) * 2.2));
  const eclipseStage =
    totalityPct >= 95
      ? eclipseKind === 'solar' ? 'TOTALITY · CORONA VISIBLE' : 'TOTAL LUNAR · BLOOD MOON'
      : totalityPct >= 40
        ? 'PARTIAL UMBRA CONTACT'
        : 'PENUMBRAL APPROACH';

  return (
    <div
      className={`h-full flex flex-col p-3 sm:p-5 gap-3 overflow-hidden transition-colors ${nightVision ? 'bg-[#050000] text-[#FF2A2A]' : ''}`}
      style={nightVision ? { filter: 'sepia(1) hue-rotate(-52deg) saturate(4.5) brightness(0.72)' } : undefined}
    >
      <WorkspaceHeader
        tabs={[
          { id: 'dome', label: trAstro.t1 },
          { id: 'planets', label: trAstro.t2 },
          { id: 'messier', label: trAstro.t3 },
          { id: 'lunar', label: trAstro.t4 },
          { id: 'vault', label: trAstro.t5 },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream && !nightVision}
        right={
          <button
            onClick={() => { playToggle(); setNightVision((v) => !v); }}
            className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase ${
              nightVision ? 'border-[#FF2A2A] bg-[#FF2A2A]/20 text-[#FF2A2A]' : btnCls
            }`}
            title="Shift UI to astronomical red light to preserve dark-adapted eyes outdoors"
          >
            {nightVision ? '● RED NIGHT-VISION ON' : '○ NIGHT-VISION RED'}
          </button>
        }
      />

      {tab === 'dome' ? (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden border border-current/15">
          <Suspense fallback={<div className="flex-1 flex items-center justify-center font-mono text-xs opacity-70">Loading Celestial Dome...</div>}>
            <ConstellationsWorkspace initialConstellation={initialConstellation} />
          </Suspense>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto min-h-0">
          {tab === 'planets' && (
            <div className="space-y-4 pb-4">
              {/* Interactive Keplerian Orrery + High-Detail Planet Inspector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className={`lg:col-span-7 p-4 space-y-3 ${cardCls}`}>
                  <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-bold uppercase">Interactive Solar System Orrery (Day +{orreryDay})</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => { playClick(); setOrreryPlaying((p) => !p); }}
                        className={`px-2.5 py-0.5 border text-[10px] font-bold ${btnCls}`}
                      >
                        {orreryPlaying ? '■ PAUSE ORBITS' : '▶ ANIMATE ORBITS'}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={2500}
                        value={orreryDay % 2501}
                        onChange={(e) => setOrreryDay(Number(e.target.value))}
                        className="w-28"
                        title="Scrub orbital epoch"
                      />
                    </div>
                  </div>
                  <svg viewBox="0 0 420 270" className="w-full h-64 border border-current/15 bg-[#06050c]">
                    <defs>
                      <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#fef08a" />
                        <stop offset="45%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <circle cx="210" cy="135" r="22" fill="url(#sunGlow)" />
                    <circle cx="210" cy="135" r="9" fill="#fde047" />
                    {PLANETARY_DATA.map((p, idx) => {
                      const rx = 26 + idx * 21.5;
                      const ry = rx * 0.58;
                      const ang = ((orreryDay / p.orbitDays) * Math.PI * 2) + idx * 0.8;
                      const px = 210 + Math.cos(ang) * rx;
                      const py = 135 + Math.sin(ang) * ry;
                      const rDot = idx === 4 ? 6.5 : idx === 5 ? 5.8 : idx >= 6 ? 4.5 : idx >= 1 && idx <= 2 ? 3.8 : 3;
                      const active = selectedPlanet.id === p.id;
                      return (
                        <g key={p.id} onClick={() => { playClick(); setSelectedPlanet(p); }} className="cursor-pointer">
                          <ellipse
                            cx="210"
                            cy="135"
                            rx={rx}
                            ry={ry}
                            fill="none"
                            stroke={active ? '#F0CC66' : 'rgba(255,255,255,0.14)'}
                            strokeWidth={active ? 1.4 : 0.75}
                            strokeDasharray={active ? undefined : '2 3'}
                          />
                          {p.id === 'saturn' && (
                            <ellipse cx={px} cy={py} rx={9.5} ry={3.2} fill="none" stroke="#fde047" strokeWidth="1.2" transform={`rotate(-18 ${px} ${py})`} />
                          )}
                          <circle cx={px} cy={py} r={rDot} fill={p.color} stroke={active ? '#ffffff' : 'none'} strokeWidth="1.5" />
                          {active && (
                            <text x={px + 8} y={py + 3} fill="#F0CC66" fontSize="9" fontFamily="monospace" fontWeight="bold">
                              {p.name.toUpperCase()}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Selected Planet Deep-Spec Inspector */}
                <div className={`lg:col-span-5 p-4 flex flex-col justify-between gap-3 ${cardCls}`}>
                  <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                  <div className="flex items-center gap-4">
                    <DetailedPlanetSvg id={selectedPlanet.id} size={96} />
                    <div>
                      <div className="font-mono text-[10px] uppercase opacity-65">{selectedPlanet.type} · {selectedPlanet.au} AU</div>
                      <h3 className="text-2xl font-extrabold">{selectedPlanet.name}</h3>
                      <div className="font-mono text-[11px] text-[#4ECDC4]">{selectedPlanet.atmo}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px] border-y border-current/15 py-2">
                    <div><span className="opacity-60">DIAMETER:</span> <strong>{selectedPlanet.diamKm}</strong></div>
                    <div><span className="opacity-60">ORBIT:</span> <strong>{selectedPlanet.orbitLabel}</strong></div>
                    <div><span className="opacity-60">GRAVITY:</span> <strong>{selectedPlanet.gravity}</strong></div>
                    <div><span className="opacity-60">AXIAL TILT:</span> <strong>{selectedPlanet.tilt}</strong></div>
                    <div><span className="opacity-60">TEMP:</span> <strong>{selectedPlanet.temp}</strong></div>
                    <div><span className="opacity-60">MOONS:</span> <strong>{selectedPlanet.moons.split(' ')[0]}</strong></div>
                  </div>
                  <p className="text-xs leading-relaxed opacity-90">{selectedPlanet.note}</p>
                  <button
                    onClick={() => {
                      playSuccess();
                      awardStudyCard('astronomy');
                      sendToAcademy({
                        title: `${selectedPlanet.name} (${selectedPlanet.au} AU)`,
                        content: `${selectedPlanet.type}, Ø ${selectedPlanet.diamKm}, Orbit ${selectedPlanet.orbitLabel}, Gravity ${selectedPlanet.gravity}. ${selectedPlanet.note}`,
                        source: 'Astro Almanac',
                      });
                    }}
                    className={`self-start px-3 py-1 border font-mono text-[10px] font-bold uppercase ${btnCls}`}
                  >
                    → Send Planet Card to Solstice
                  </button>
                </div>
              </div>

              {/* All 8 Planets Gallery Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {PLANETARY_DATA.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => { playClick(); setSelectedPlanet(p); }}
                    className={`p-4 space-y-2 cursor-pointer transition-colors ${cardCls} ${selectedPlanet.id === p.id ? 'ring-1 ring-[#F0CC66]' : ''}`}
                  >
                    <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono text-[10px] uppercase opacity-65">{p.type} · {p.au} AU</div>
                        <div className="text-base font-bold">{p.name}</div>
                        <div className="font-mono text-[10px] opacity-75">Gravity: {p.gravity}</div>
                      </div>
                      <DetailedPlanetSvg id={p.id} size={64} />
                    </div>
                    <div className="grid grid-cols-2 gap-1 font-mono text-[10px] border-t border-current/15 pt-1.5">
                      <span>Ø {p.diamKm}</span>
                      <span>ORBIT: {p.orbitLabel}</span>
                      <span>TILT: {p.tilt}</span>
                      <span>MOONS: {p.moons.split(' ')[0]}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'messier' && (
            <div className="space-y-4 pb-4">
              <div className={`p-4 space-y-3 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-xs font-bold uppercase">Solar &amp; Lunar Eclipse Time-Scrubber</div>
                  <div className="flex gap-1.5 font-mono text-[10px]">
                    <button onClick={() => setEclipseKind('solar')} className={`px-2.5 py-0.5 border font-bold ${eclipseKind === 'solar' ? 'border-[#F0CC66] bg-[#F0CC66]/20 text-[#F0CC66]' : btnCls}`}>SOLAR ECLIPSE</button>
                    <button onClick={() => setEclipseKind('lunar')} className={`px-2.5 py-0.5 border font-bold ${eclipseKind === 'lunar' ? 'border-rose-400 bg-rose-400/20 text-rose-300' : btnCls}`}>LUNAR ECLIPSE</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <svg viewBox="0 0 360 110" className="md:col-span-7 w-full h-28 border border-current/15 bg-[#08060d]">
                    <polygon points="180,25 350,8 350,102 180,85" fill="rgba(148,163,184,0.12)" />
                    <polygon points="180,38 350,47 350,63 180,72" fill="rgba(15,23,42,0.72)" />
                    <circle cx="180" cy="55" r="24" fill={eclipseKind === 'solar' ? '#facc15' : '#e2e8f0'} />
                    {eclipseKind === 'solar' && totalityPct >= 95 && (
                      <circle cx="180" cy="55" r="30" fill="none" stroke="#fef08a" strokeWidth="3" opacity="0.65" />
                    )}
                    <circle
                      cx={90 + (eclipsePhase / 100) * 180}
                      cy="55"
                      r="23"
                      fill={eclipseKind === 'solar' ? '#09090b' : totalityPct >= 80 ? 'rgba(185,28,28,0.82)' : 'rgba(15,23,42,0.78)'}
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="1"
                    />
                    <text x="10" y="16" fill="#94a3b8" fontSize="9" fontFamily="monospace">UMBRA / PENUMBRA SIM</text>
                  </svg>
                  <div className="md:col-span-5 space-y-2 font-mono text-xs">
                    <div className="font-bold text-[#F0CC66]">{eclipseStage}</div>
                    <div className="text-[11px] opacity-80">Obscuration: <strong>{totalityPct}%</strong> · T{eclipsePhase === 50 ? '±0m (MAX)' : eclipsePhase < 50 ? `-${(50 - eclipsePhase) * 2}m` : `+${(eclipsePhase - 50) * 2}m`}</div>
                    <input type="range" min={0} max={100} value={eclipsePhase} onChange={(e) => setEclipsePhase(Number(e.target.value))} className="w-full" />
                    <div className="flex justify-between text-[10px] opacity-65">
                      <span>C1 First Contact</span>
                      <span>Max Totality</span>
                      <span>C4 Last Contact</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {MESSIER_CATALOG.map((m) => (
                  <div key={m.id} className={`p-4 space-y-2 ${cardCls}`}>
                    <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                    <div className="flex justify-between font-mono text-[10px] uppercase opacity-70">
                      <span>{m.id} · {m.const}</span>
                      <span>MAG {m.mag} · {m.dist}</span>
                    </div>
                    <div className="text-base font-bold">{m.name}</div>
                    <p className="text-xs leading-relaxed opacity-85">{m.note}</p>
                    <button
                      onClick={() => {
                        playSuccess();
                        awardStudyCard('astronomy');
                        sendToAcademy({ title: `${m.id} ${m.name}`, content: `${m.const} (Mag ${m.mag}, ${m.dist}): ${m.note}`, source: 'Astronomy Almanac' });
                      }}
                      className={`px-2.5 py-1 border font-mono text-[10px] font-bold ${btnCls}`}
                    >
                      → Solstice
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'lunar' && (
            <div className="space-y-4 pb-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {LUNAR_LANDMARKS.map((l) => (
                  <div key={l.name} className={`p-4 space-y-1.5 ${cardCls}`}>
                    <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                    <div className="flex justify-between font-mono text-[10px] uppercase opacity-70">
                      <span>{l.type}</span>
                      <span>{l.coords}</span>
                    </div>
                    <div className="text-base font-bold">{l.name}</div>
                    <p className="text-xs leading-relaxed opacity-85">{l.desc}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {METEOR_SHOWERS.map((s) => (
                  <div key={s.name} className={`p-4 space-y-1.5 ${cardCls}`}>
                    <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                    <div className="flex justify-between font-mono text-[10px] uppercase text-[#F0CC66]">
                      <span>PEAK: {s.peak}</span>
                      <span>ZHR: {s.zhr}</span>
                    </div>
                    <div className="text-base font-bold">{s.name} ({s.radiant})</div>
                    <p className="text-xs leading-relaxed opacity-85">{s.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'vault' && (
            <div className="space-y-3 pb-4">
              <div className="flex gap-2">
                <input
                  value={vaultQuery}
                  onChange={(e) => setVaultQuery(e.target.value)}
                  placeholder="Search offline astronomy database…"
                  className="flex-1 px-3 py-1.5 border border-current/25 bg-transparent font-mono text-xs"
                />
                <button
                  onClick={() => {
                    playClick();
                    api.searchVault(vaultQuery || 'star', 12).then(setVaultHits).catch(() => {});
                  }}
                  className={`px-3 py-1.5 border font-mono text-xs font-bold ${btnCls}`}
                >
                  SEARCH
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {vaultHits.map((h, i) => (
                  <div key={`${h.doc_id}-${i}`} className={`p-4 space-y-1.5 ${cardCls}`}>
                    <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                    <div className="font-mono text-[10px] uppercase opacity-65">{h.doc_title}</div>
                    <div className="text-xs font-bold">{h.title_path}</div>
                    <p className="text-xs opacity-85 leading-relaxed">{h.snippet}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AstronomyAlmanacWorkspace;
