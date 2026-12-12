import React, { lazy, Suspense, useEffect, useState } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { awardStudyCard } from '../utils/cardRewards';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

const ConstellationsWorkspace = lazy(() => import('./ConstellationsWorkspace'));

type AstroTab = 'dome' | 'planets' | 'messier' | 'lunar' | 'vault';

const PLANETARY_DATA = [
  { name: 'Mercury', type: 'Terrestrial', au: '0.39 AU', diam: '4,879 km', orbit: '88 d', moons: '0', tilt: '0.03°', color: '#9ca3af', note: 'Heavily cratered innermost world with extreme -180°C to +430°C thermal swings.' },
  { name: 'Venus', type: 'Terrestrial', au: '0.72 AU', diam: '12,104 km', orbit: '225 d', moons: '0', tilt: '177.4°', color: '#f59e0b', note: 'Brightest evening/morning star; retrograde rotation under dense CO₂ clouds.' },
  { name: 'Earth', type: 'Terrestrial', au: '1.00 AU', diam: '12,742 km', orbit: '365.25 d', moons: '1', tilt: '23.4°', color: '#38bdf8', note: 'Liquid water biosphere stabilized by a large Moon and protective magnetosphere.' },
  { name: 'Mars', type: 'Terrestrial', au: '1.52 AU', diam: '6,779 km', orbit: '687 d', moons: '2', tilt: '25.2°', color: '#ef4444', note: 'Home to Olympus Mons (22 km shield volcano) and Valles Marineris canyon.' },
  { name: 'Jupiter', type: 'Gas Giant', au: '5.20 AU', diam: '139,820 km', orbit: '11.86 yr', moons: '95', tilt: '3.1°', color: '#fb923c', note: 'Largest planet; 4 Galilean moons (Io, Europa, Ganymede, Callisto) visible in binoculars.' },
  { name: 'Saturn', type: 'Gas Giant', au: '9.58 AU', diam: '116,460 km', orbit: '29.45 yr', moons: '146', tilt: '26.7°', color: '#eab308', note: 'Iconic icy ring system spanning 282,000 km; Titan hosts a dense nitrogen atmosphere.' },
  { name: 'Uranus', type: 'Ice Giant', au: '19.20 AU', diam: '50,724 km', orbit: '84.0 yr', moons: '28', tilt: '97.8°', color: '#22d3ee', note: 'Rotates sideways along its orbital plane with faint vertical rings and methane cyan hue.' },
  { name: 'Neptune', type: 'Ice Giant', au: '30.05 AU', diam: '49,244 km', orbit: '164.8 yr', moons: '16', tilt: '28.3°', color: '#6366f1', note: 'Predicted mathematically before telescopic discovery (1846); supersonic 2,100 km/h winds.' },
];

const MESSIER_CATALOG = [
  { id: 'M1', name: 'Crab Nebula', const: 'Taurus', mag: '8.4', dist: '6,500 ly', note: 'Supernova remnant recorded in 1054 AD; visible in binoculars as a faint patch.' },
  { id: 'M31', name: 'Andromeda Galaxy', const: 'Andromeda', mag: '3.4', dist: '2.5M ly', note: 'Nearest major spiral galaxy; naked-eye visible under dark rural skies.' },
  { id: 'M42', name: 'Orion Nebula', const: 'Orion', mag: '4.0', dist: '1,344 ly', note: 'Bright stellar nursery in Orion’s sword; Trapezium quartet visible in small scopes.' },
  { id: 'M45', name: 'Pleiades (Seven Sisters)', const: 'Taurus', mag: '1.6', dist: '444 ly', note: 'Open star cluster mentioned in Job 38:31 and Amos 5:8.' },
  { id: 'M13', name: 'Hercules Globular Cluster', const: 'Hercules', mag: '5.8', dist: '22,200 ly', note: 'Dense ball of ~300,000 ancient stars high overhead in summer.' },
  { id: 'M57', name: 'Ring Nebula', const: 'Lyra', mag: '8.8', dist: '2,300 ly', note: 'Planetary nebula smoke-ring between Sulafat and Sheliak below Vega.' },
];

const LUNAR_LANDMARKS = [
  { name: 'Mare Tranquillitatis', type: 'Basalt Maria', coords: '8.5° N, 31.4° E', desc: 'Smooth dark lava plain; historic Apollo 11 landing site.' },
  { name: 'Tycho Crater', type: 'Ray Crater', coords: '43.3° S, 11.2° W', desc: 'Young 85 km impact crater with bright 1,500 km ejecta rays at Full Moon.' },
  { name: 'Copernicus Crater', type: 'Terraced Crater', coords: '9.6° N, 20.1° W', desc: 'Monarch of the Moon — dramatic terraced walls and central peaks.' },
  { name: 'Plato Crater', type: 'Lava-Flooded Crater', coords: '51.6° N, 9.3° W', desc: 'Dark smooth 101 km floor along the northern border of Mare Imbrium.' },
];

const METEOR_SHOWERS = [
  { name: 'Quadrantids', peak: 'Jan 3–4', zhr: '80–120/hr', radiant: 'Boötes', note: 'Sharp 6-hour peak; best after midnight.' },
  { name: 'Perseids', peak: 'Aug 12–13', zhr: '90/hr', radiant: 'Perseus', note: 'Warm summer nights, fast bright meteors with persistent trains.' },
  { name: 'Orionids', peak: 'Oct 21–22', zhr: '20/hr', radiant: 'Orion', note: 'Debris from Halley’s Comet.' },
  { name: 'Geminids', peak: 'Dec 13–14', zhr: '120/hr', radiant: 'Gemini', note: 'Slow, bright, multi-colored meteors from asteroid 3200 Phaethon.' },
];

export const AstronomyAlmanacWorkspace: React.FC<{ initialConstellation?: string }> = ({ initialConstellation }) => {
  const { theme, lang, sendToAcademy } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<AstroTab>('dome');
  const [nightVision, setNightVision] = useState(false);
  const [eclipseKind, setEclipseKind] = useState<'solar' | 'lunar'>('solar');
  const [eclipsePhase, setEclipsePhase] = useState(50); // 0..100 (50 = totality)
  const [vaultQuery, setVaultQuery] = useState('constellation star planet');
  const [vaultHits, setVaultHits] = useState<api.SearchHit[]>([]);

  useEffect(() => {
    if (initialConstellation) setTab('dome');
  }, [initialConstellation]);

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
    en: { t1: '01 · CELESTIAL DOME', t2: '02 · PLANETS', t3: '03 · MESSIER & ECLIPSE', t4: '04 · LUNAR & METEORS', t5: '05 · VAULT' },
    ja: { t1: '01 · 天球ドーム', t2: '02 · 惑星図鑑', t3: '03 · メシエ・日食月食', t4: '04 · 月面・流星群', t5: '05 · 天文百科' },
    es: { t1: '01 · DOMO CELESTE', t2: '02 · PLANETAS', t3: '03 · MESSIER Y ECLIPSES', t4: '04 · LUNA Y METEOROS', t5: '05 · BÓVEDA' },
    fr: { t1: '01 · DÔME CÉLESTE', t2: '02 · PLANÈTES', t3: '03 · MESSIER & ÉCLIPSES', t4: '04 · LUNE & MÉTÉORES', t5: '05 · ARCHIVES' },
    pt: { t1: '01 · DOMO CELESTE', t2: '02 · PLANETAS', t3: '03 · MESSIER E ECLIPSES', t4: '04 · LUA E METEOROS', t5: '05 · COFRE' },
  }[lang] || { t1: '01 · CELESTIAL DOME', t2: '02 · PLANETS', t3: '03 · MESSIER & ECLIPSE', t4: '04 · LUNAR & METEORS', t5: '05 · VAULT' };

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
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 pb-4">
              {PLANETARY_DATA.map((p) => (
                <div key={p.name} className={`p-4 space-y-2 ${cardCls}`}>
                  <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono text-[10px] uppercase opacity-65">{p.type} · {p.au}</div>
                      <div className="text-base font-bold">{p.name}</div>
                    </div>
                    <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0">
                      {p.name === 'Saturn' && <ellipse cx="22" cy="22" rx="20" ry="6" fill="none" stroke={p.color} strokeWidth="2" opacity="0.7" transform="rotate(-18 22 22)" />}
                      <circle cx="22" cy="22" r="12" fill={p.color} opacity="0.9" />
                      <circle cx="18" cy="18" r="5" fill="#ffffff" opacity="0.22" />
                    </svg>
                  </div>
                  <div className="grid grid-cols-2 gap-1 font-mono text-[10px] border-y border-current/15 py-1.5">
                    <span>Ø {p.diam}</span>
                    <span>ORBIT: {p.orbit}</span>
                    <span>MOONS: {p.moons}</span>
                    <span>TILT: {p.tilt}</span>
                  </div>
                  <p className="text-xs leading-relaxed opacity-85">{p.note}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'messier' && (
            <div className="space-y-4 pb-4">
              {/* Interactive Solar/Lunar Eclipse Time-Scrubber */}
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
                    {/* Penumbra & Umbra cones */}
                    <polygon points="180,25 350,8 350,102 180,85" fill="rgba(148,163,184,0.12)" />
                    <polygon points="180,38 350,47 350,63 180,72" fill="rgba(15,23,42,0.72)" />
                    {/* Primary body */}
                    <circle cx="180" cy="55" r="24" fill={eclipseKind === 'solar' ? '#facc15' : '#e2e8f0'} />
                    {eclipseKind === 'solar' && totalityPct >= 95 && (
                      <circle cx="180" cy="55" r="30" fill="none" stroke="#fef08a" strokeWidth="3" opacity="0.65" />
                    )}
                    {/* Transiting shadow / Moon */}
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
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={eclipsePhase}
                      onChange={(e) => setEclipsePhase(Number(e.target.value))}
                      className="w-full"
                    />
                    <div className="flex justify-between text-[10px] opacity-65">
                      <span>C1 First Contact</span>
                      <span>Max Totality</span>
                      <span>C4 Last Contact</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {METEOR_SHOWERS.map((s) => (
                  <div key={s.name} className={`p-4 space-y-1.5 ${cardCls}`}>
                    <ArchitecturalCrosshairs isDark={!isCream || nightVision} arm={3} />
                    <div className="flex justify-between font-mono text-[10px] uppercase text-[#F0CC66]">
                      <span>PEAK: {s.peak}</span>
                      <span>ZHR: {s.zhr}</span>
                    </div>
                    <div className="text-base font-bold">{s.name} (Radiant: {s.radiant})</div>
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
