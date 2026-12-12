import React, { useEffect, useState } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { awardStudyCard } from '../utils/cardRewards';
import { playClick, playSuccess } from '../utils/sfx';

type AstroTab = 'messier' | 'lunar' | 'meteors' | 'vault';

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

export const AstronomyAlmanacWorkspace: React.FC = () => {
  const { theme, lang, sendToAcademy } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<AstroTab>('messier');
  const [vaultQuery, setVaultQuery] = useState('constellation star planet');
  const [vaultHits, setVaultHits] = useState<api.SearchHit[]>([]);

  useEffect(() => {
    if (tab !== 'vault') return;
    api.searchVault(vaultQuery || 'star', 12).then(setVaultHits).catch(() => {});
  }, [tab, vaultQuery]);

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'messier', label: lang === 'ja' ? '01 · メシエ天体' : '01 · MESSIER CATALOG' },
          { id: 'lunar', label: lang === 'ja' ? '02 · 月面クレーター' : '02 · LUNAR ATLAS' },
          { id: 'meteors', label: lang === 'ja' ? '03 · 流星群暦' : '03 · METEOR SHOWERS' },
          { id: 'vault', label: lang === 'ja' ? '04 · 天文百科検索' : '04 · VAULT ARTICLES' },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream}
        right={<span className="font-mono text-[10px] opacity-65 uppercase">Astronomy Field Almanac</span>}
      />

      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'messier' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 pb-4">
            {MESSIER_CATALOG.map((m) => (
              <div key={m.id} className={`p-4 space-y-2 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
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
        )}

        {tab === 'lunar' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4">
            {LUNAR_LANDMARKS.map((l) => (
              <div key={l.name} className={`p-4 space-y-1.5 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="flex justify-between font-mono text-[10px] uppercase opacity-70">
                  <span>{l.type}</span>
                  <span>{l.coords}</span>
                </div>
                <div className="text-base font-bold">{l.name}</div>
                <p className="text-xs leading-relaxed opacity-85">{l.desc}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'meteors' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4">
            {METEOR_SHOWERS.map((s) => (
              <div key={s.name} className={`p-4 space-y-1.5 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="flex justify-between font-mono text-[10px] uppercase text-[#F0CC66]">
                  <span>PEAK: {s.peak}</span>
                  <span>ZHR: {s.zhr}</span>
                </div>
                <div className="text-base font-bold">{s.name} (Radiant: {s.radiant})</div>
                <p className="text-xs leading-relaxed opacity-85">{s.note}</p>
              </div>
            ))}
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
                  <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                  <div className="font-mono text-[10px] uppercase opacity-65">{h.doc_title}</div>
                  <div className="text-xs font-bold">{h.title_path}</div>
                  <p className="text-xs opacity-85 leading-relaxed">{h.snippet}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AstronomyAlmanacWorkspace;
