import React, { useMemo, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playSuccess } from '../utils/sfx';

interface LoadItem { id: string; name: string; watts: number; hours: number }

const DEFAULT_LOADS: LoadItem[] = [
  { id: 'sbc', name: 'Mazzaroth SBC / Laptop', watts: 15, hours: 6 },
  { id: 'led', name: 'LED Camp Lights (×2)', watts: 8, hours: 5 },
  { id: 'radio', name: 'LoRa / Radio Transceiver', watts: 6, hours: 8 },
  { id: 'fridge', name: '12V Compressor Cooler', watts: 40, hours: 8 },
];

export const HeliosWorkspace: React.FC = () => {
  const { theme, lang } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'solar' | 'wire'>('solar');
  const [loads, setLoads] = usePersistedState<LoadItem[]>('mazzaroth_helios_loads', DEFAULT_LOADS);
  const [newName, setNewName] = useState('');
  const [newWatts, setNewWatts] = useState(10);
  const [newHours, setNewHours] = useState(4);
  const [latitude, setLatitude] = useState(35);
  const [season, setSeason] = useState<'summer' | 'equinox' | 'winter'>('equinox');
  const [autonomyDays, setAutonomyDays] = useState(2);
  const [sysVolts, setSysVolts] = useState<12 | 24 | 48>(12);

  // Wire gauge voltage-drop state
  const [wireAmps, setWireAmps] = useState(15);
  const [wireMeters, setWireMeters] = useState(6);
  const [awg, setAwg] = useState<number>(10);

  const trHel = {
    en: { t1: '01 · SOLAR & BATTERY', t2: '02 · WIRE GAUGE DROP', sub: 'Off-Grid Energy & Solar Calculator' },
    ja: { t1: '01 · 太陽光・蓄電池', t2: '02 · 配線電圧降下', sub: 'オフグリッド電力計算機' },
    es: { t1: '01 · SOLAR Y BATERÍA', t2: '02 · CALIBRE DE CABLE', sub: 'Calculadora Solar Off-Grid' },
    fr: { t1: '01 · SOLAIRE & BATTERIE', t2: '02 · CHUTE DE TENSION', sub: 'Calculateur Solaire Hors-Réseau' },
    pt: { t1: '01 · SOLAR E BATERIA', t2: '02 · BITOLA DE FIO', sub: 'Calculadora Solar Off-Grid' },
  }[lang] || { t1: '01 · SOLAR & BATTERY', t2: '02 · WIRE GAUGE DROP', sub: 'Off-Grid Energy & Solar Calculator' };

  const peakSunHours = useMemo(() => {
    const base = Math.max(2.2, 6.2 - Math.abs(latitude) * 0.055);
    return Number((season === 'summer' ? base * 1.25 : season === 'winter' ? base * 0.62 : base).toFixed(1));
  }, [latitude, season]);

  const dailyWh = useMemo(() => loads.reduce((s, l) => s + l.watts * l.hours, 0), [loads]);
  const solarWattsReq = Math.ceil((dailyWh / Math.max(1, peakSunHours)) * 1.28); // 28% MPPT/thermal losses
  const batteryWhReq = Math.ceil((dailyWh * autonomyDays) / 0.8); // 80% DoD LiFePO4
  const batteryAhReq = Math.ceil(batteryWhReq / sysVolts);

  // Resistance in ohm/m (two-way copper loop) for common AWG sizes
  const AWG_OHM_PER_M: Record<number, number> = { 6: 0.0013, 8: 0.00206, 10: 0.00328, 12: 0.00521, 14: 0.00829, 16: 0.01318 };
  const vDrop = wireAmps * (wireMeters * 2) * (AWG_OHM_PER_M[awg] || 0.00328);
  const vDropPct = (vDrop / sysVolts) * 100;

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'solar', label: trHel.t1 },
          { id: 'wire', label: trHel.t2 },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream}
        right={<span className="font-mono text-[10px] opacity-65 uppercase">{trHel.sub}</span>}
      />

      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'solar' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-4">
            <div className={`lg:col-span-7 p-4 space-y-3 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Daily Watt-Hour Load Budget</div>
              <div className="space-y-1.5">
                {loads.map((l) => (
                  <div key={l.id} className="p-2 border border-current/15 flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-bold truncate flex-1">{l.name}</span>
                    <span>{l.watts}W × {l.hours}h = <strong>{l.watts * l.hours} Wh</strong></span>
                    <button onClick={() => { playClick(); setLoads((p) => p.filter((x) => x.id !== l.id)); }} className="px-1.5 border border-rose-400/50 text-rose-400 text-[10px]">✕</button>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newName.trim()) return;
                  playSuccess();
                  setLoads((p) => [...p, { id: `l-${Date.now()}`, name: newName.trim(), watts: Math.max(1, newWatts), hours: Math.max(0.5, newHours) }]);
                  setNewName('');
                }}
                className="grid grid-cols-12 gap-2 pt-2 border-t border-current/15 font-mono text-xs"
              >
                <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Appliance name…" className="col-span-5 px-2 py-1 border border-current/25 bg-transparent" />
                <input type="number" min={1} value={newWatts} onChange={(e) => setNewWatts(Number(e.target.value))} className="col-span-2 px-2 py-1 border border-current/25 bg-transparent" title="Watts" />
                <input type="number" min={0.5} step={0.5} value={newHours} onChange={(e) => setNewHours(Number(e.target.value))} className="col-span-2 px-2 py-1 border border-current/25 bg-transparent" title="Hours/day" />
                <button type="submit" className={`col-span-3 border font-bold ${btnCls}`}>+ ADD</button>
              </form>
            </div>

            <div className={`lg:col-span-5 p-4 space-y-3 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">Site &amp; LiFePO4 Bank Sizing</div>
              <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
                <label className="space-y-1">
                  <span className="text-[10px] opacity-65 block">LATITUDE ({latitude}°)</span>
                  <input type="range" min={0} max={65} value={latitude} onChange={(e) => setLatitude(Number(e.target.value))} className="w-full" />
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
                  <span className="text-[10px] opacity-65 block">AUTONOMY DAYS</span>
                  <input type="number" min={1} max={10} value={autonomyDays} onChange={(e) => setAutonomyDays(Math.max(1, Number(e.target.value)))} className="w-full px-2 py-1 border border-current/25 bg-transparent" />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] opacity-65 block">SYSTEM VOLTAGE</span>
                  <select value={sysVolts} onChange={(e) => setSysVolts(Number(e.target.value) as 12 | 24 | 48)} className="w-full px-2 py-1 border border-current/25 bg-transparent">
                    <option value={12}>12V DC</option>
                    <option value={24}>24V DC</option>
                    <option value={48}>48V DC</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-current/15 font-mono">
                <div className="p-2.5 border border-current/15">
                  <div className="text-[10px] opacity-65">DAILY LOAD</div>
                  <div className="text-lg font-bold">{dailyWh.toLocaleString()} Wh</div>
                </div>
                <div className="p-2.5 border border-current/15">
                  <div className="text-[10px] opacity-65">PEAK SUN HRS</div>
                  <div className="text-lg font-bold">{peakSunHours} h/day</div>
                </div>
                <div className="p-2.5 border border-[#F0CC66]/50">
                  <div className="text-[10px] text-[#F0CC66]">SOLAR ARRAY REQ</div>
                  <div className="text-lg font-bold text-[#F0CC66]">{solarWattsReq} W</div>
                </div>
                <div className="p-2.5 border border-[#4ECDC4]/50">
                  <div className="text-[10px] text-[#4ECDC4]">LiFePO4 ({sysVolts}V)</div>
                  <div className="text-lg font-bold text-[#4ECDC4]">{batteryAhReq} Ah</div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className={`max-w-2xl mx-auto p-5 space-y-4 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">DC Copper Wire Gauge &amp; Voltage Drop Calculator</div>
            <div className="grid grid-cols-3 gap-3 font-mono text-xs">
              <label className="space-y-1">
                <span className="text-[10px] opacity-65 block">CURRENT (AMPS)</span>
                <input type="number" min={1} max={200} value={wireAmps} onChange={(e) => setWireAmps(Math.max(1, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] opacity-65 block">ONE-WAY RUN (M)</span>
                <input type="number" min={0.5} step={0.5} value={wireMeters} onChange={(e) => setWireMeters(Math.max(0.5, Number(e.target.value)))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent" />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] opacity-65 block">COPPER AWG</span>
                <select value={awg} onChange={(e) => setAwg(Number(e.target.value))} className="w-full px-2 py-1.5 border border-current/25 bg-transparent">
                  {[6, 8, 10, 12, 14, 16].map((g) => <option key={g} value={g}>{g} AWG</option>)}
                </select>
              </label>
            </div>
            <div className="p-4 border border-current/20 flex items-center justify-between font-mono">
              <div>
                <div className="text-xs opacity-70">VOLTAGE DROP ({sysVolts}V SYSTEM)</div>
                <div className="text-2xl font-bold">{vDrop.toFixed(2)} V ({vDropPct.toFixed(1)}%)</div>
              </div>
              <span className={`px-3 py-1 border text-xs font-bold ${vDropPct <= 3 ? 'border-emerald-400 text-emerald-400' : 'border-rose-400 text-rose-400'}`}>
                {vDropPct <= 3 ? 'SAFE (≤3%)' : 'UPSIZE WIRE (>3%)'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HeliosWorkspace;
