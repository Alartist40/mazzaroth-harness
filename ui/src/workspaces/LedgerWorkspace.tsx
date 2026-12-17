import React, { useMemo, useRef, useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

interface StockItem {
  id: string;
  tab: 'pantry' | 'seeds' | 'kit';
  name: string;
  count: number;
  unit: string;
  kcalPerUnit: number;
  litersPerUnit: number;
  expiry: string; // YYYY-MM
  sowMonths?: number[]; // 1..12
  harvestMonths?: number[]; // 1..12
  location: string;
  note: string;
}

const INITIAL_STOCK: StockItem[] = [
  { id: 'p1', tab: 'pantry', name: 'Rolled Oats (Sealed Mylar)', count: 10, unit: 'kg', kcalPerUnit: 3800, litersPerUnit: 0, expiry: '2029-06', location: 'Cool Cellar Shelf A', note: 'Oxygen absorber sealed' },
  { id: 'p2', tab: 'pantry', name: 'White Basmati Rice', count: 20, unit: 'kg', kcalPerUnit: 3650, litersPerUnit: 0, expiry: '2031-11', location: 'Food-Grade Bucket #1', note: '30-yr shelf life sealed' },
  { id: 'p3', tab: 'pantry', name: 'Dry Red Lentils & Pinto Beans', count: 12, unit: 'kg', kcalPerUnit: 3450, litersPerUnit: 0, expiry: '2028-09', location: 'Food-Grade Bucket #2', note: 'High plant protein & iron' },
  { id: 'p4', tab: 'pantry', name: 'Potable Water Jerrycans', count: 6, unit: '×20L', kcalPerUnit: 0, litersPerUnit: 20, expiry: '2027-05', location: 'Utility Closet', note: 'Rotate every 6 months' },
  { id: 's1', tab: 'seeds', name: 'Heirloom Roma Tomato', count: 4, unit: 'pkts', kcalPerUnit: 0, litersPerUnit: 0, expiry: '2030-01', sowMonths: [3, 4], harvestMonths: [7, 8, 9], location: 'Seed Vault Tin', note: '88% germination · 75 days' },
  { id: 's2', tab: 'seeds', name: 'Kentucky Wonder Pole Beans', count: 6, unit: 'pkts', kcalPerUnit: 0, litersPerUnit: 0, expiry: '2029-04', sowMonths: [5, 6], harvestMonths: [7, 8, 9], location: 'Seed Vault Tin', note: 'Nitrogen-fixing climber · 65 days' },
  { id: 's3', tab: 'seeds', name: 'Waltham Butternut Squash', count: 3, unit: 'pkts', kcalPerUnit: 0, litersPerUnit: 0, expiry: '2030-08', sowMonths: [5], harvestMonths: [9, 10], location: 'Seed Vault Tin', note: 'Stores 6+ months in winter' },
  { id: 's4', tab: 'seeds', name: 'Siberian Kale & Spinach', count: 5, unit: 'pkts', kcalPerUnit: 0, litersPerUnit: 0, expiry: '2028-12', sowMonths: [3, 4, 8, 9], harvestMonths: [5, 6, 10, 11], location: 'Seed Vault Tin', note: 'Frost-hardy greens' },
  { id: 'k1', tab: 'kit', name: '0.1 µm Gravity Water Filter', count: 2, unit: 'units', kcalPerUnit: 0, litersPerUnit: 0, expiry: '2032-01', location: 'Go-Bag #1', note: 'Backflush syringe included' },
  { id: 'k2', tab: 'kit', name: 'Trauma First-Aid & ORS Kit', count: 2, unit: 'kits', kcalPerUnit: 0, litersPerUnit: 0, expiry: '2027-08', location: 'Hallway Cabinet', note: 'Tourniquet, gauze, ORS salts' },
];

const GO_BAG_CHECKLIST = [
  { id: 'gb1', label: '72-Hour Water Pouches & Stainless Canteen (Boil-Safe)' },
  { id: 'gb2', label: 'Water Filter + Chlorine Dioxide Purification Tablets' },
  { id: 'gb3', label: 'First-Aid Trauma Kit, Prescription Meds & ORS Packets' },
  { id: 'gb4', label: 'Headlamp, Hand-Crank / Solar Radio & Spare Li-ion Cells' },
  { id: 'gb5', label: 'Ferrocium Fire Rod, Stormproof Matches & Wool Blanket' },
  { id: 'gb6', label: 'Offline Paper Topo Map, Baseplate Compass & Whistle' },
  { id: 'gb7', label: 'Copies of Vital IDs, Emergency Cash & USB Mazzaroth Backup' },
  { id: 'gb8', label: ' Pocket Bible, Cordage (15m Paracord) & Multi-Tool' },
];

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function expiryStatus(ym: string): { label: string; cls: string } {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return { label: 'OK', cls: 'border-emerald-400/50 text-emerald-400' };
  const now = new Date();
  const monthsLeft = (y - now.getFullYear()) * 12 + (m - (now.getMonth() + 1));
  if (monthsLeft < 0) return { label: 'EXPIRED', cls: 'border-rose-400 bg-rose-400/15 text-rose-400' };
  if (monthsLeft <= 4) return { label: `ROTATE (${monthsLeft}M)`, cls: 'border-amber-400 bg-amber-400/15 text-amber-300' };
  return { label: `FRESH (${monthsLeft}M)`, cls: 'border-emerald-400/50 text-emerald-400' };
}

export const LedgerWorkspace: React.FC = () => {
  const { theme, lang } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'pantry' | 'seeds' | 'kit'>('pantry');
  const [items, setItems] = usePersistedState<StockItem[]>('mazzaroth_ledger_stock_v2', INITIAL_STOCK);
  const [checkedBag, setCheckedBag] = usePersistedState<Record<string, boolean>>('mazzaroth_ledger_gobag', { gb1: true, gb2: true, gb3: true });
  const [familySize, setFamilySize] = usePersistedState<number>('mazzaroth_ledger_family', 3);
  const [search, setSearch] = useState('');

  // Add form
  const [name, setName] = useState('');
  const [count, setCount] = useState(5);
  const [unit, setUnit] = useState('kg');
  const [kcalPerUnit, setKcalPerUnit] = useState(3500);
  const [litersPerUnit, setLitersPerUnit] = useState(0);
  const [expiry, setExpiry] = useState('2029-12');
  const [location, setLocation] = useState('Pantry Shelf');
  const [note, setNote] = useState('');
  const importRef = useRef<HTMLInputElement | null>(null);

  const trLed = {
    en: { t1: '01 · PANTRY & WATER', t2: '02 · SEED BANK & CALENDAR', t3: '03 · 72H GO-BAG & KITS', sub: 'Ledger · Household Autonomy & Rotation Command' },
    ja: { t1: '01 · 食料・飲料水備蓄', t2: '02 · 種子バンク・播種暦', t3: '03 · 72時間防災バッグ', sub: 'Ledger · オフライン備蓄・ローテーション台帳' },
    es: { t1: '01 · DESPENSA Y AGUA', t2: '02 · SEMILLAS Y SIEMBRA', t3: '03 · MOCHILA 72H Y KITS', sub: 'Ledger · Inventario y Autonomía Familiar' },
    fr: { t1: '01 · VIVRES & EAU', t2: '02 · SEMENCES & CALENDRIER', t3: '03 · SAC 72H & URGENCE', sub: 'Ledger · Autonomie & Rotation Familiale' },
    pt: { t1: '01 · DESPENSA E ÁGUA', t2: '02 · SEMENTES E PLANTIO', t3: '03 · MOCHILA 72H E KITS', sub: 'Ledger · Autonomia e Inventário Familiar' },
  }[lang] || { t1: '01 · PANTRY & WATER', t2: '02 · SEED BANK & CALENDAR', t3: '03 · 72H GO-BAG & KITS', sub: 'Ledger · Household Autonomy & Rotation Command' };

  const totals = useMemo(() => {
    const totalKcal = items.reduce((s, i) => s + i.count * (i.kcalPerUnit || 0), 0);
    const totalLiters = items.reduce((s, i) => s + i.count * (i.litersPerUnit || 0), 0);
    const foodDays = Number((totalKcal / Math.max(1, familySize * 2200)).toFixed(1));
    const waterDays = Number((totalLiters / Math.max(1, familySize * 3.5)).toFixed(1));
    const rotateAlerts = items.filter((i) => expiryStatus(i.expiry).label !== 'OK' && !expiryStatus(i.expiry).label.startsWith('FRESH')).length;
    return { totalKcal, totalLiters, foodDays, waterDays, rotateAlerts };
  }, [items, familySize]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => i.tab === tab && (!q || `${i.name} ${i.location} ${i.note}`.toLowerCase().includes(q)))
      .sort((a, b) => a.expiry.localeCompare(b.expiry));
  }, [items, tab, search]);

  const readyCount = GO_BAG_CHECKLIST.filter((c) => checkedBag[c.id]).length;
  const readyPct = Math.round((readyCount / GO_BAG_CHECKLIST.length) * 100);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ familySize, items, checkedBag }, null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = 'mazzaroth-ledger-inventory.json';
    a.click();
    URL.revokeObjectURL(u);
    playSuccess();
  };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'pantry', label: trLed.t1 },
          { id: 'seeds', label: trLed.t2 },
          { id: 'kit', label: trLed.t3 },
        ] as const}
        activeTab={tab}
        onSelect={setTab}
        isCream={isCream}
        right={
          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter stock…" className="px-2 py-1 border border-current/25 bg-transparent w-32" />
            <input
              ref={importRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                f.text().then((txt) => {
                  try {
                    const parsed = JSON.parse(txt);
                    if (Array.isArray(parsed.items)) setItems(parsed.items);
                    if (parsed.checkedBag) setCheckedBag(parsed.checkedBag);
                    playSuccess();
                  } catch {}
                });
                e.target.value = '';
              }}
            />
            <button onClick={() => importRef.current?.click()} className={`px-2 py-1 border font-bold ${btnCls}`}>IMPORT</button>
            <button onClick={exportJson} className="px-2.5 py-1 border border-[#4ECDC4] text-[#4ECDC4] font-bold">EXPORT JSON</button>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-4">
        {(() => {
          try {
            const raw = localStorage.getItem('mazzaroth_active_trip');
            const trip = raw ? JSON.parse(raw) : null;
            if (!trip || !trip.distanceKm) return null;
            const days = Math.max(1, Number(trip.days || 1));
            const waterL = (days * 3.5).toFixed(1);
            const kcal = days * 2800;
            const estKg = (days * 1.4 + Number(waterL)).toFixed(1);
            return (
              <div className={`p-3 border flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] ${isCream ? 'border-[#2B241C]/45 bg-[#E8D5B0]/75' : 'border-[#4ECDC4]/45 bg-[#1C232A]/75'}`}>
                <span className="font-bold text-[#4ECDC4]">
                  ORBIS TRIP PLANNER: {trip.label || 'Route'} · {trip.distanceKm} km ({trip.hikeHours}h / {days}d)
                </span>
                <span>
                  WATER: <strong>{waterL} L</strong> · RATIONS: <strong>{kcal.toLocaleString()} kcal</strong> · PACK EST: <strong>{estKg} kg</strong>
                </span>
              </div>
            );
          } catch {
            return null;
          }
        })()}
        {/* Household Autonomy Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 font-mono">
          <div className={`p-3 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="text-[10px] opacity-65">HOUSEHOLD CREW</div>
            <div className="flex items-center gap-2 mt-1">
              <button onClick={() => setFamilySize((n) => Math.max(1, n - 1))} className={`px-2 border ${btnCls}`}>-</button>
              <span className="text-lg font-bold">{familySize}</span>
              <button onClick={() => setFamilySize((n) => Math.min(30, n + 1))} className={`px-2 border ${btnCls}`}>+</button>
            </div>
          </div>
          <div className={`p-3 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="text-[10px] opacity-65">STORED ENERGY</div>
            <div className="text-lg font-bold text-[#F0CC66]">{totals.totalKcal.toLocaleString()} kcal</div>
            <div className="text-[10px] text-[#4ECDC4]">{totals.foodDays} Days @ 2,200/day</div>
          </div>
          <div className={`p-3 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="text-[10px] opacity-65">POTABLE WATER</div>
            <div className="text-lg font-bold text-sky-400">{totals.totalLiters} L</div>
            <div className="text-[10px] opacity-75">{totals.waterDays} Days @ 3.5L/day</div>
          </div>
          <div className={`p-3 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="text-[10px] opacity-65">FIFO ROTATION ALERTS</div>
            <div className={`text-lg font-bold ${totals.rotateAlerts > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {totals.rotateAlerts} Items
            </div>
            <div className="text-[10px] opacity-75">Sorted earliest-expiry first</div>
          </div>
          <div className={`p-3 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="text-[10px] opacity-65">72H GO-BAG READINESS</div>
            <div className="text-lg font-bold text-[#4ECDC4]">{readyPct}% ({readyCount}/{GO_BAG_CHECKLIST.length})</div>
            <div className="h-1.5 bg-current/15 mt-1"><div className="h-full bg-[#4ECDC4]" style={{ width: `${readyPct}%` }} /></div>
          </div>
        </div>

        {/* Seed Bank 12-Month Visual Sow / Harvest Calendar */}
        {tab === 'seeds' && (
          <div className={`p-4 space-y-2.5 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-bold uppercase text-[#F0CC66]">12-Month Heirloom Sow &amp; Harvest Calendar</span>
              <div className="flex gap-3 text-[10px]">
                <span className="text-emerald-400">■ SOW / TRANSPLANT</span>
                <span className="text-[#F0CC66]">■ HARVEST WINDOW</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full font-mono text-[10px] border-collapse">
                <thead>
                  <tr className="border-b border-current/20">
                    <th className="text-left py-1.5 pr-3">VARIETY</th>
                    {MONTHS.map((m) => <th key={m} className="px-1.5 py-1 text-center opacity-70">{m}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((sd) => (
                    <tr key={sd.id} className="border-b border-current/10">
                      <td className="py-1.5 pr-3 font-bold">{sd.name}</td>
                      {MONTHS.map((m, idx) => {
                        const mo = idx + 1;
                        const isSow = sd.sowMonths?.includes(mo);
                        const isHarv = sd.harvestMonths?.includes(mo);
                        return (
                          <td key={m} className="p-0.5 text-center">
                            <div className={`h-4 border border-current/10 ${isHarv ? 'bg-[#F0CC66]/70' : isSow ? 'bg-emerald-400/65' : ''}`} />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 72-Hour Go-Bag Interactive Checklist */}
        {tab === 'kit' && (
          <div className={`p-4 space-y-2.5 ${cardCls}`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            <div className="font-mono text-xs font-bold uppercase text-[#4ECDC4]">72-Hour Go-Bag Verification Checklist</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {GO_BAG_CHECKLIST.map((c) => {
                const done = !!checkedBag[c.id];
                return (
                  <button
                    key={c.id}
                    onClick={() => { playToggle(); setCheckedBag((p) => ({ ...p, [c.id]: !p[c.id] })); }}
                    className={`p-2.5 border text-left font-mono text-xs flex items-center gap-2.5 ${done ? 'border-[#4ECDC4]/60 bg-[#4ECDC4]/10' : btnCls}`}
                  >
                    <span className="font-bold text-[#4ECDC4]">{done ? '[✓]' : '[ ]'}</span>
                    <span className={done ? 'opacity-95' : 'opacity-75'}>{c.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Add Stock Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            playSuccess();
            setItems((p) => [
              {
                id: `st-${Date.now()}`,
                tab,
                name: name.trim(),
                count: Math.max(0, count),
                unit: unit || 'units',
                kcalPerUnit: tab === 'pantry' ? Math.max(0, kcalPerUnit) : 0,
                litersPerUnit: tab === 'pantry' ? Math.max(0, litersPerUnit) : 0,
                expiry,
                sowMonths: tab === 'seeds' ? [4, 5] : undefined,
                harvestMonths: tab === 'seeds' ? [8, 9] : undefined,
                location,
                note,
              },
              ...p,
            ]);
            setName('');
            setNote('');
          }}
          className={`p-4 grid grid-cols-2 sm:grid-cols-12 gap-2 font-mono text-xs ${cardCls}`}
        >
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Item name…" className="col-span-2 sm:col-span-3 px-2.5 py-1.5 border border-current/25 bg-transparent" />
          <input type="number" min={0} value={count} onChange={(e) => setCount(Number(e.target.value))} className="col-span-1 px-2 py-1.5 border border-current/25 bg-transparent" title="Quantity" />
          <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg / L / pkts" className="col-span-1 px-2 py-1.5 border border-current/25 bg-transparent" />
          {tab === 'pantry' && (
            <>
              <input type="number" min={0} value={kcalPerUnit} onChange={(e) => setKcalPerUnit(Number(e.target.value))} className="col-span-1 px-1.5 py-1.5 border border-current/25 bg-transparent" title="kcal per unit" placeholder="kcal/u" />
              <input type="number" min={0} value={litersPerUnit} onChange={(e) => setLitersPerUnit(Number(e.target.value))} className="col-span-1 px-1.5 py-1.5 border border-current/25 bg-transparent" title="Liters per unit" placeholder="L/u" />
            </>
          )}
          <input value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="YYYY-MM" className="col-span-1 sm:col-span-2 px-2 py-1.5 border border-current/25 bg-transparent" />
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Shelf / Bin…" className="col-span-1 sm:col-span-2 px-2 py-1.5 border border-current/25 bg-transparent" />
          <button type="submit" className={`col-span-2 sm:col-span-1 py-1.5 border font-bold uppercase ${btnCls}`}>+ ADD</button>
        </form>

        {/* Inventory Cards with 1-Click Quantity Steppers */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {visible.map((it) => {
            const st = expiryStatus(it.expiry);
            return (
              <div key={it.id} className={`p-4 space-y-2 ${cardCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="opacity-70 uppercase">{it.location}</span>
                  <span className={`px-1.5 py-0.5 border font-bold ${st.cls}`}>{st.label} · {it.expiry}</span>
                </div>
                <div className="text-sm font-bold">{it.name}</div>
                <div className="flex items-center justify-between gap-2 pt-1 font-mono text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => { playClick(); setItems((p) => p.map((x) => (x.id === it.id ? { ...x, count: Math.max(0, x.count - 1) } : x))); }}
                      className={`w-6 h-6 border font-bold ${btnCls}`}
                    >
                      -
                    </button>
                    <span className="px-2 font-extrabold text-[#4ECDC4]">{it.count} {it.unit}</span>
                    <button
                      onClick={() => { playClick(); setItems((p) => p.map((x) => (x.id === it.id ? { ...x, count: x.count + 1 } : x))); }}
                      className={`w-6 h-6 border font-bold ${btnCls}`}
                    >
                      +
                    </button>
                  </div>
                  {it.kcalPerUnit > 0 && (
                    <span className="text-[10px] text-[#F0CC66]">{(it.count * it.kcalPerUnit).toLocaleString()} kcal</span>
                  )}
                </div>
                {it.note && <p className="text-xs opacity-80">{it.note}</p>}
                <div className="pt-1 border-t border-current/10 flex justify-end">
                  <button onClick={() => { playClick(); setItems((p) => p.filter((x) => x.id !== it.id)); }} className="text-[10px] font-mono text-rose-400 underline">
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LedgerWorkspace;
