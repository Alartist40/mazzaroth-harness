import React, { useMemo, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playSuccess } from '../utils/sfx';

interface LoadItem {
  id: string;
  name: string;
  watts: number;
  surgeWatts: number;
  hours: number;
  window: 'day' | 'night' | '24h';
}

const DEFAULT_LOADS: LoadItem[] = [
  { id: 'sbc', name: 'Mazzaroth SBC / Mini-PC', watts: 15, surgeWatts: 25, hours: 8, window: 'day' },
  { id: 'led', name: 'LED Cabin Lighting (×3)', watts: 12, surgeWatts: 12, hours: 5, window: 'night' },
  { id: 'radio', name: 'LoRa / HF Ham Transceiver', watts: 18, surgeWatts: 45, hours: 4, window: 'day' },
  { id: 'fridge', name: '12V Compressor Cooler (Duty Avg)', watts: 35, surgeWatts: 140, hours: 10, window: '24h' },
];

const APPLIANCE_PRESETS: Omit<LoadItem, 'id'>[] = [
  { name: 'Raspberry Pi 5 Server', watts: 8, surgeWatts: 14, hours: 24, window: '24h' },
  { name: 'Laptop Charging', watts: 45, surgeWatts: 65, hours: 4, window: 'day' },
  { name: '12V Diaphragm Water Pump', watts: 60, surgeWatts: 180, hours: 0.5, window: 'day' },
  { name: 'CPAP / Medical Device (DC)', watts: 30, surgeWatts: 45, hours: 8, window: 'night' },
  { name: 'Ventilation / Exhaust Fan', watts: 18, surgeWatts: 30, hours: 6, window: 'day' },
  { name: 'AA/18650 Battery Charger', watts: 20, surgeWatts: 25, hours: 3, window: 'day' },
];

export const HeliosWorkspace: React.FC = () => {
  const { theme, lang, pinnedCoords } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'planner' | 'tilt' | 'mppt' | 'wire'>('planner');
  const [loads, setLoads] = usePersistedState<LoadItem[]>('mazzaroth_helios_loads_v2', DEFAULT_LOADS);
  const [newName, setNewName] = useState('');
  const [newWatts, setNewWatts] = useState(25);
  const [newSurge, setNewSurge] = useState(40);
  const [newHours, setNewHours] = useState(4);
  const [newWin, setNewWin] = useState<'day' | 'night' | '24h'>('day');

  const [latitude, setLatitude] = useState<number>(() => Math.round(Math.abs(pinnedCoords?.lat ?? 35)));
  const [hemisphere, setHemisphere] = useState<'N' | 'S'>(() => ((pinnedCoords?.lat ?? 35) < 0 ? 'S' : 'N'));
  const [season, setSeason] = useState<'summer' | 'equinox' | 'winter'>('equinox');
  const [autonomyDays, setAutonomyDays] = useState(2);
  const [sysVolts, setSysVolts] = useState<12 | 24 | 48>(24);
  const [chemistry, setChemistry] = useState<'lifepo4' | 'agm'>('lifepo4');

  // MPPT String Sizer
  const [panelWatts, setPanelWatts] = useState(200);
  const [panelVoc, setPanelVoc] = useState(24.2);
  const [panelIsc, setPanelIsc] = useState(10.4);
  const [seriesCount, setSeriesCount] = useState(2);
  const [parallelCount, setParallelCount] = useState(2);
  const [minTempC, setMinTempC] = useState(-10);

  // Wire & Fuse Sizer
  const [wireAmps, setWireAmps] = useState(20);
  const [wireMeters, setWireMeters] = useState(6);
  const [awg, setAwg] = useState<number>(10);

  const trHel = {
    en: {
      t1: '01 · 24H LOAD & BATTERY',
      t2: '02 · TILT & SUN GEOMETRY',
      t3: '03 · MPPT & ARRAY STRINGS',
      t4: '04 · WIRE & FUSE SIZER',
      sub: 'Helios · Off-Grid Solar Engineering Workstation',
      budget: 'Appliance Load Schedule & Presets',
      curve: '24-Hour Solar Generation vs. Battery SoC (%)',
      exportBtn: 'EXPORT SYSTEM BOM (.MD)',
    },
    ja: {
      t1: '01 · 24時間負荷・蓄電池',
      t2: '02 · パネル傾斜角・日照',
      t3: '03 · MPPT・直並列設計',
      t4: '04 · 配線ゲージ・ヒューズ',
      sub: 'Helios · オフグリッド太陽光設計ワークステーション',
      budget: '機器別消費電力スケジュール＆プリセット',
      curve: '24時間 発電曲線 vs バッテリー残量 (SoC %)',
      exportBtn: '設計仕様書出力 (.MD)',
    },
    es: {
      t1: '01 · CARGA 24H Y BATERÍA',
      t2: '02 · INCLINACIÓN SOLAR',
      t3: '03 · MPPT Y CADENAS',
      t4: '04 · CABLEADO Y FUSIBLES',
      sub: 'Helios · Estación de Ingeniería Solar Off-Grid',
      budget: 'Cargas Eléctricas y Preajustes',
      curve: 'Curva 24h Generación Solar vs. Batería SoC (%)',
      exportBtn: 'EXPORTAR DISEÑO (.MD)',
    },
    fr: {
      t1: '01 · CHARGE 24H & BATTERIE',
      t2: '02 · INCLINAISON SOLAIRE',
      t3: '03 · MPPT & CHAÎNES PV',
      t4: '04 · CÂBLAGE & FUSIBLES',
      sub: 'Helios · Station d’Ingénierie Solaire Hors-Réseau',
      budget: 'Charges Électriques & Préréglages',
      curve: 'Courbe 24h Production Solaire vs Batterie SoC (%)',
      exportBtn: 'EXPORTER NOMENCLATURE (.MD)',
    },
    pt: {
      t1: '01 · CARGA 24H E BATERIA',
      t2: '02 · INCLINAÇÃO SOLAR',
      t3: '03 · MPPT E ARRANJOS',
      t4: '04 · FIAÇÃO E FUSÍVEIS',
      sub: 'Helios · Estação de Engenharia Solar Off-Grid',
      budget: 'Cargas Elétricas e Predefinições',
      curve: 'Curva 24h Geração Solar vs. Bateria SoC (%)',
      exportBtn: 'EXPORTAR PROJETO (.MD)',
    },
  }[lang] || {
    t1: '01 · 24H LOAD & BATTERY',
    t2: '02 · TILT & SUN GEOMETRY',
    t3: '03 · MPPT & ARRAY STRINGS',
    t4: '04 · WIRE & FUSE SIZER',
    sub: 'Helios · Off-Grid Solar Engineering Workstation',
    budget: 'Appliance Load Schedule & Presets',
    curve: '24-Hour Solar Generation vs. Battery SoC (%)',
    exportBtn: 'EXPORT SYSTEM BOM (.MD)',
  };

  const peakSunHours = useMemo(() => {
    const base = Math.max(2.0, 6.3 - Math.abs(latitude) * 0.056);
    return Number((season === 'summer' ? base * 1.28 : season === 'winter' ? base * 0.58 : base).toFixed(1));
  }, [latitude, season]);

  const dod = chemistry === 'lifepo4' ? 0.85 : 0.5;
  const dailyWh = useMemo(() => loads.reduce((s, l) => s + l.watts * l.hours, 0), [loads]);
  const continuousWatts = useMemo(() => loads.reduce((s, l) => s + l.watts, 0), [loads]);
  const peakSurgeWatts = useMemo(() => loads.reduce((s, l) => s + (l.surgeWatts || l.watts), 0), [loads]);
  const inverterRecW = Math.ceil((Math.max(continuousWatts * 1.3, peakSurgeWatts * 0.85)) / 100) * 100;

  const solarWattsReq = Math.ceil((dailyWh / Math.max(1, peakSunHours)) * 1.28);
  const batteryWhReq = Math.ceil((dailyWh * autonomyDays) / dod);
  const batteryAhReq = Math.ceil(batteryWhReq / sysVolts);

  // 24-hour simulation (hourly solar bell curve vs hourly load draw + battery SoC %)
  const hourlySim = useMemo(() => {
    const capWh = Math.max(200, batteryWhReq);
    let socWh = capWh * 0.72;
    const pts: { hr: number; pvW: number; loadW: number; socPct: number }[] = [];
    const dayStart = season === 'summer' ? 5.5 : season === 'winter' ? 7.5 : 6.5;
    const dayEnd = season === 'summer' ? 19.5 : season === 'winter' ? 16.5 : 18.0;

    for (let hr = 0; hr < 24; hr++) {
      let pvW = 0;
      if (hr >= dayStart && hr <= dayEnd) {
        const norm = (hr - dayStart) / (dayEnd - dayStart);
        pvW = Math.round(solarWattsReq * 0.82 * Math.sin(norm * Math.PI));
      }
      let loadW = 0;
      for (const l of loads) {
        if (l.window === '24h') loadW += (l.watts * l.hours) / 24;
        else if (l.window === 'day' && hr >= 8 && hr < 8 + Math.min(12, Math.ceil(l.hours))) loadW += l.watts;
        else if (l.window === 'night' && (hr >= 18 && hr < 18 + Math.min(6, Math.ceil(l.hours)))) loadW += l.watts;
      }
      loadW = Math.round(loadW);
      socWh = Math.max(capWh * (1 - dod), Math.min(capWh, socWh + pvW - loadW));
      pts.push({ hr, pvW, loadW, socPct: Math.round((socWh / capWh) * 100) });
    }
    return pts;
  }, [loads, solarWattsReq, batteryWhReq, season, dod]);

  // Optimal panel tilt angles
  const tiltEquinox = Math.round(latitude * 0.9);
  const tiltWinter = Math.min(85, Math.round(latitude * 0.9 + 23.5));
  const tiltSummer = Math.max(5, Math.round(latitude * 0.9 - 23.5));
  const activeTilt = season === 'winter' ? tiltWinter : season === 'summer' ? tiltSummer : tiltEquinox;

  // MPPT calculations (cold Voc rise ~0.32% per °C below 25°C)
  const coldFactor = 1 + Math.max(0, 25 - minTempC) * 0.0034;
  const stringVocCold = Number((panelVoc * seriesCount * coldFactor).toFixed(1));
  const arrayTotalW = panelWatts * seriesCount * parallelCount;
  const arrayIsc = Number((panelIsc * parallelCount * 1.25).toFixed(1));
  const mpptOutAmps = Math.ceil((arrayTotalW / sysVolts) * 1.15);

  // Wire gauge calculations
  const AWG_OHM_PER_M: Record<number, number> = {
    2: 0.00051, 4: 0.00081, 6: 0.0013, 8: 0.00206, 10: 0.00328, 12: 0.00521, 14: 0.00829, 16: 0.01318,
  };
  const AWG_MAX_AMPS: Record<number, number> = { 2: 115, 4: 85, 6: 65, 8: 50, 10: 30, 12: 20, 14: 15, 16: 10 };
  const vDrop = wireAmps * (wireMeters * 2) * (AWG_OHM_PER_M[awg] || 0.00328);
  const vDropPct = (vDrop / sysVolts) * 100;
  const recommendedFuseA = Math.ceil((wireAmps * 1.25) / 5) * 5;
  const ampacitySafe = wireAmps <= (AWG_MAX_AMPS[awg] || 30);

  const exportBom = () => {
    const md = [
      `# Helios Off-Grid Solar Bill of Materials`,
      `- **Location**: ${latitude}° ${hemisphere} (${season.toUpperCase()} · ${peakSunHours} Peak Sun Hrs)`,
      `- **Daily Energy Demand**: ${dailyWh} Wh/day`,
      `- **Recommended PV Array**: ${solarWattsReq} W (Optimal Tilt: ${activeTilt}° facing ${hemisphere === 'N' ? 'True South (180°)' : 'True North (0°)'})`,
      `- **Battery Bank**: ${batteryAhReq} Ah @ ${sysVolts}V DC (${batteryWhReq} Wh ${chemistry.toUpperCase()}, ${autonomyDays} days autonomy)`,
      `- **Pure Sine Inverter**: ${inverterRecW} W (Peak Surge: ${peakSurgeWatts} W)`,
      `- **MPPT Charge Controller**: ≥${stringVocCold}V Voc rating · ≥${mpptOutAmps}A output`,
      `\n## Appliance Schedule`,
      ...loads.map((l) => `- ${l.name}: ${l.watts}W × ${l.hours}h (${l.window}) = ${l.watts * l.hours} Wh`),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = 'helios-solar-system-bom.md';
    a.click();
    URL.revokeObjectURL(u);
    playSuccess();
  };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';
  const maxSimW = Math.max(100, ...hourlySim.map((p) => Math.max(p.pvW, p.loadW)));

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'planner', label: trHel.t1 },
          { id: 'tilt', label: trHel.t2 },
          { id: 'mppt', label: trHel.t3 },
          { id: 'wire', label: trHel.t4 },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream}
        right={
          <button onClick={exportBom} className="px-2.5 py-1 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-[10px] font-bold uppercase">
            {trHel.exportBtn}
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-4">
        {tab === 'planner' && (
          <>
            {/* Interactive 24-Hour Solar Bell Curve vs Battery SoC Chart */}
            <div className={`p-4 space-y-3 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="font-bold uppercase text-[#F0CC66]">{trHel.curve}</span>
                <div className="flex items-center gap-4 text-[10px]">
                  <span className="text-[#facc15]">■ SOLAR PV (W)</span>
                  <span className="text-[#f43f5e]">■ LOAD DRAW (W)</span>
                  <span className="text-[#4ECDC4]">─ BATTERY SoC (%)</span>
                </div>
              </div>
              <svg viewBox="0 0 600 145" className="w-full h-36 border border-current/15 bg-black/20">
                {/* Gridlines */}
                {[25, 50, 75, 100].map((pct) => (
                  <g key={pct}>
                    <line x1="34" y1={125 - pct * 1.05} x2="585" y2={125 - pct * 1.05} stroke="currentColor" strokeOpacity="0.1" />
                    <text x="6" y={128 - pct * 1.05} fill="currentColor" opacity="0.5" fontSize="8" fontFamily="monospace">{pct}%</text>
                  </g>
                ))}
                {/* Solar PV & Load Bars */}
                {hourlySim.map((pt, i) => {
                  const x = 40 + i * 22.8;
                  const pvH = (pt.pvW / maxSimW) * 100;
                  const ldH = (pt.loadW / maxSimW) * 100;
                  return (
                    <g key={pt.hr}>
                      <rect x={x} y={125 - pvH} width="8" height={pvH} fill="#facc15" opacity="0.75" />
                      <rect x={x + 9} y={125 - ldH} width="8" height={ldH} fill="#f43f5e" opacity="0.72" />
                      {i % 3 === 0 && (
                        <text x={x + 2} y="138" fill="currentColor" opacity="0.6" fontSize="8" fontFamily="monospace">
                          {String(pt.hr).padStart(2, '0')}h
                        </text>
                      )}
                    </g>
                  );
                })}
                {/* Battery SoC Polyline */}
                <polyline
                  fill="none"
                  stroke="#4ECDC4"
                  strokeWidth="2.2"
                  points={hourlySim.map((pt, i) => `${48 + i * 22.8},${125 - pt.socPct * 1.05}`).join(' ')}
                />
              </svg>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Appliance Load Schedule + 1-Click Presets */}
              <div className={`lg:col-span-7 p-4 space-y-3 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">{trHel.budget}</div>
                <div className="flex flex-wrap gap-1.5">
                  {APPLIANCE_PRESETS.map((pr) => (
                    <button
                      key={pr.name}
                      onClick={() => {
                        playClick();
                        setLoads((p) => [...p, { ...pr, id: `l-${Date.now()}-${Math.random()}` }]);
                      }}
                      className={`px-2 py-0.5 border font-mono text-[9.5px] ${btnCls}`}
                    >
                      + {pr.name} ({pr.watts}W)
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {loads.map((l) => (
                    <div key={l.id} className="p-2 border border-current/15 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                      <span className="font-bold truncate flex-1 min-w-[130px]">{l.name}</span>
                      <span className="px-1.5 py-0.5 border border-current/20 text-[9px] uppercase">{l.window}</span>
                      <span>{l.watts}W × {l.hours}h = <strong>{Math.round(l.watts * l.hours)} Wh</strong></span>
                      <button onClick={() => { playClick(); setLoads((p) => p.filter((x) => x.id !== l.id)); }} className="px-1.5 border border-rose-400/50 text-rose-400 text-[10px]">✕</button>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newName.trim()) return;
                    playSuccess();
                    setLoads((p) => [...p, { id: `l-${Date.now()}`, name: newName.trim(), watts: Math.max(1, newWatts), surgeWatts: Math.max(newWatts, newSurge), hours: Math.max(0.25, newHours), window: newWin }]);
                    setNewName('');
                  }}
                  className="grid grid-cols-12 gap-1.5 pt-2 border-t border-current/15 font-mono text-xs"
                >
                  <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Appliance…" className="col-span-4 px-2 py-1 border border-current/25 bg-transparent" />
                  <input type="number" min={1} value={newWatts} onChange={(e) => setNewWatts(Number(e.target.value))} className="col-span-2 px-1.5 py-1 border border-current/25 bg-transparent" title="Running Watts" />
                  <input type="number" min={1} value={newSurge} onChange={(e) => setNewSurge(Number(e.target.value))} className="col-span-2 px-1.5 py-1 border border-current/25 bg-transparent" title="Surge Watts" />
                  <input type="number" min={0.25} step={0.25} value={newHours} onChange={(e) => setNewHours(Number(e.target.value))} className="col-span-1 px-1 py-1 border border-current/25 bg-transparent" title="Hours/day" />
                  <select value={newWin} onChange={(e) => setNewWin(e.target.value as any)} className="col-span-1 px-1 py-1 border border-current/25 bg-transparent text-[10px]">
                    <option value="day">DAY</option>
                    <option value="night">NGT</option>
                    <option value="24h">24H</option>
                  </select>
                  <button type="submit" className={`col-span-2 border font-bold ${btnCls}`}>+ ADD</button>
                </form>
              </div>

              {/* Battery, Solar & Inverter Engineering Output */}
              <div className={`lg:col-span-5 p-4 space-y-3 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">System Bank &amp; Inverter Sizing</div>
                <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
                  <label className="space-y-1">
                    <span className="text-[10px] opacity-65 block">LATITUDE ({latitude}° {hemisphere})</span>
                    <div className="flex gap-1">
                      <input type="range" min={0} max={68} value={latitude} onChange={(e) => setLatitude(Number(e.target.value))} className="flex-1" />
                      <button onClick={() => setHemisphere((h) => (h === 'N' ? 'S' : 'N'))} className={`px-1.5 border text-[10px] font-bold ${btnCls}`}>{hemisphere}</button>
                    </div>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] opacity-65 block">SEASON</span>
                    <select value={season} onChange={(e) => setSeason(e.target.value as any)} className="w-full px-2 py-1 border border-current/25 bg-transparent">
                      <option value="summer">Summer</option>
                      <option value="equinox">Spring / Autumn</option>
                      <option value="winter">Winter (Worst Case)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] opacity-65 block">CHEMISTRY ({Math.round(dod * 100)}% DoD)</span>
                    <select value={chemistry} onChange={(e) => setChemistry(e.target.value as any)} className="w-full px-2 py-1 border border-current/25 bg-transparent">
                      <option value="lifepo4">LiFePO4 (85% DoD · 4000+ cyc)</option>
                      <option value="agm">Lead-Acid / AGM (50% DoD)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] opacity-65 block">BUS VOLTAGE &amp; DAYS</span>
                    <div className="flex gap-1">
                      <select value={sysVolts} onChange={(e) => setSysVolts(Number(e.target.value) as 12 | 24 | 48)} className="flex-1 px-1.5 py-1 border border-current/25 bg-transparent">
                        <option value={12}>12V</option>
                        <option value={24}>24V</option>
                        <option value={48}>48V</option>
                      </select>
                      <input type="number" min={1} max={10} value={autonomyDays} onChange={(e) => setAutonomyDays(Math.max(1, Number(e.target.value)))} className="w-12 px-1.5 py-1 border border-current/25 bg-transparent" title="Autonomy Days" />
                    </div>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-current/15 font-mono">
                  <div className="p-2.5 border border-current/15">
                    <div className="text-[9.5px] opacity-65">DAILY ENERGY / SUN</div>
                    <div className="text-base font-bold">{Math.round(dailyWh).toLocaleString()} Wh · {peakSunHours}h</div>
                  </div>
                  <div className="p-2.5 border border-current/15">
                    <div className="text-[9.5px] opacity-65">PURE SINE INVERTER</div>
                    <div className="text-base font-bold">{inverterRecW} W <span className="text-[10px] opacity-70">(Surge {peakSurgeWatts}W)</span></div>
                  </div>
                  <div className="p-2.5 border border-[#F0CC66]/50">
                    <div className="text-[9.5px] text-[#F0CC66]">SOLAR PV ARRAY REQ</div>
                    <div className="text-lg font-bold text-[#F0CC66]">{solarWattsReq} W</div>
                  </div>
                  <div className="p-2.5 border border-[#4ECDC4]/50">
                    <div className="text-[9.5px] text-[#4ECDC4]">BANK ({sysVolts}V {chemistry.toUpperCase()})</div>
                    <div className="text-lg font-bold text-[#4ECDC4]">{batteryAhReq} Ah <span className="text-xs">({(batteryWhReq / 1000).toFixed(1)} kWh)</span></div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'tilt' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-7 p-5 space-y-4 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">
                Solar Panel Tilt &amp; Azimuth Protractor ({latitude}° {hemisphere})
              </div>
              <svg viewBox="0 0 400 200" className="w-full h-52 border border-current/15 bg-[#08070d]">
                {/* Ground Horizon */}
                <line x1="30" y1="168" x2="370" y2="168" stroke="#94a3b8" strokeWidth="2" />
                {/* Angle Arc */}
                <path d="M 155 168 A 55 55 0 0 0 135 125" fill="none" stroke="#F0CC66" strokeDasharray="3 2" />
                {/* Tilted PV Panel pivoting at (100, 168) */}
                <g transform={`translate(100, 168) rotate(${-activeTilt})`}>
                  <rect x="0" y="-6" width="135" height="6" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1" />
                  <line x1="95" y1="0" x2="95" y2="65" stroke="#64748b" strokeWidth="2.5" />
                </g>
                {/* Sun Rays perpendicular indicator */}
                <circle cx="315" cy={35 + activeTilt * 0.9} r="16" fill="#facc15" />
                <line x1="295" y1={42 + activeTilt * 0.9} x2="175" y2="115" stroke="#fde047" strokeWidth="1.5" strokeDasharray="5 4" />
                <text x="165" y="156" fill="#F0CC66" fontSize="13" fontFamily="monospace" fontWeight="bold">
                  {activeTilt}° TILT
                </text>
                <text x="35" y="26" fill="#4ECDC4" fontSize="10" fontFamily="monospace">
                  FACE PANEL: {hemisphere === 'N' ? 'TRUE SOUTH (180° AZ)' : 'TRUE NORTH (0° AZ)'}
                </text>
              </svg>
            </div>
            <div className={`lg:col-span-5 p-5 space-y-3 font-mono text-xs ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-bold uppercase text-[#4ECDC4]">3-Season Tilt Schedule</div>
              <div className="p-3 border border-current/15 flex justify-between">
                <span>WINTER SOLSTICE (MAX LOW-SUN CAPTURE)</span>
                <strong className="text-[#F0CC66]">{tiltWinter}°</strong>
              </div>
              <div className="p-3 border border-current/15 flex justify-between">
                <span>SPRING / AUTUMN EQUINOX (YEAR-ROUND FIXED)</span>
                <strong className="text-[#4ECDC4]">{tiltEquinox}°</strong>
              </div>
              <div className="p-3 border border-current/15 flex justify-between">
                <span>SUMMER SOLSTICE (HIGH NOON SUN)</span>
                <strong className="text-emerald-400">{tiltSummer}°</strong>
              </div>
              <p className="text-[11px] opacity-75 leading-relaxed pt-1">
                Adjusting a ground-mount rack 4 times a year between {tiltSummer}° and {tiltWinter}° boosts winter off-grid harvest by 22–35% compared to a flat roof mount.
              </p>
            </div>
          </div>
        )}

        {tab === 'mppt' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-6 p-5 space-y-3 font-mono text-xs ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-bold uppercase text-[#F0CC66]">PV Module &amp; Series/Parallel String Builder</div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[10px] opacity-65 block">PANEL WATTAGE (W)</span>
                  <input type="number" min={20} max={700} value={panelWatts} onChange={(e) => setPanelWatts(Math.max(10, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] opacity-65 block">PANEL VOC (OPEN CIRCUIT V)</span>
                  <input type="number" step="0.1" value={panelVoc} onChange={(e) => setPanelVoc(Math.max(5, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] opacity-65 block">PANEL ISC (SHORT CIRCUIT A)</span>
                  <input type="number" step="0.1" value={panelIsc} onChange={(e) => setPanelIsc(Math.max(1, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] opacity-65 block">COLDEST RECORD TEMP (°C)</span>
                  <input type="number" value={minTempC} onChange={(e) => setMinTempC(Number(e.target.value))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] opacity-65 block">PANELS IN SERIES ({seriesCount}S)</span>
                  <input type="number" min={1} max={12} value={seriesCount} onChange={(e) => setSeriesCount(Math.max(1, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] opacity-65 block">STRINGS IN PARALLEL ({parallelCount}P)</span>
                  <input type="number" min={1} max={8} value={parallelCount} onChange={(e) => setParallelCount(Math.max(1, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
                </label>
              </div>
            </div>
            <div className={`lg:col-span-6 p-5 space-y-3 font-mono text-xs ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-bold uppercase text-[#4ECDC4]">MPPT Controller Verification ({seriesCount}S{parallelCount}P = {seriesCount * parallelCount} Panels)</div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 border border-current/15">
                  <div className="text-[10px] opacity-65">TOTAL ARRAY POWER</div>
                  <div className="text-xl font-bold">{arrayTotalW} W</div>
                </div>
                <div className="p-3 border border-[#F0CC66]/50">
                  <div className="text-[10px] text-[#F0CC66]">COLD-MORNING MAX VOC</div>
                  <div className="text-xl font-bold text-[#F0CC66]">{stringVocCold} V</div>
                </div>
                <div className="p-3 border border-[#4ECDC4]/50">
                  <div className="text-[10px] text-[#4ECDC4]">MPPT CHARGE RATING (@{sysVolts}V)</div>
                  <div className="text-xl font-bold text-[#4ECDC4]">≥ {mpptOutAmps} A</div>
                </div>
                <div className="p-3 border border-current/15">
                  <div className="text-[10px] opacity-65">PV COMBINER BREAKER (1.25×)</div>
                  <div className="text-xl font-bold">{arrayIsc} A</div>
                </div>
              </div>
              <div className={`p-3 border text-[11px] ${stringVocCold <= 100 ? 'border-emerald-400/50 text-emerald-400' : stringVocCold <= 150 ? 'border-amber-400/50 text-amber-300' : 'border-rose-400/50 text-rose-300'}`}>
                {stringVocCold <= 100
                  ? '✓ Fits standard 100V MPPT controllers (e.g. 100/30 or 100/50).'
                  : stringVocCold <= 150
                    ? '⚡ Requires a 150V MPPT controller (exceeds 100V input limit in freezing weather!).'
                    : '⚠ High-voltage string (>150V): use a 250V MPPT controller or reduce Series count!'}
              </div>
            </div>
          </div>
        )}

        {tab === 'wire' && (
          <div className={`max-w-3xl mx-auto p-5 space-y-4 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">DC Copper Wire Gauge, Ampacity &amp; Fuse Calculator</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
              <label className="space-y-1">
                <span className="text-[10px] opacity-65 block">CONTINUOUS CURRENT (AMPS)</span>
                <input type="number" min={1} max={250} value={wireAmps} onChange={(e) => setWireAmps(Math.max(1, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] opacity-65 block">ONE-WAY CABLE LENGTH (M)</span>
                <input type="number" min={0.5} step={0.5} value={wireMeters} onChange={(e) => setWireMeters(Math.max(0.5, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] opacity-65 block">COPPER WIRE GAUGE (AWG)</span>
                <select value={awg} onChange={(e) => setAwg(Number(e.target.value))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent">
                  {[2, 4, 6, 8, 10, 12, 14, 16].map((g) => <option key={g} value={g}>{g} AWG (Max {AWG_MAX_AMPS[g]}A)</option>)}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
              <div className="p-3.5 border border-current/20">
                <div className="text-[10px] opacity-70">VOLTAGE DROP ({sysVolts}V)</div>
                <div className="text-xl font-bold">{vDrop.toFixed(2)} V ({vDropPct.toFixed(1)}%)</div>
              </div>
              <div className="p-3.5 border border-current/20">
                <div className="text-[10px] opacity-70">INLINE FUSE / BREAKER</div>
                <div className="text-xl font-bold text-[#F0CC66]">{recommendedFuseA} A</div>
              </div>
              <div className="p-3.5 border border-current/20 flex items-center justify-center">
                <span className={`px-3 py-1 border text-xs font-bold ${vDropPct <= 3 && ampacitySafe ? 'border-emerald-400 text-emerald-400' : 'border-rose-400 text-rose-400'}`}>
                  {!ampacitySafe ? 'OVER AMPACITY — THICKER AWG!' : vDropPct <= 3 ? '✓ NEC SAFE (≤3% DROP)' : 'UPSIZE WIRE (>3% DROP)'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HeliosWorkspace;
