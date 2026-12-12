import React, { useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { usePersistedState } from '../hooks/usePersistedState';
import { playClick, playSuccess } from '../utils/sfx';

interface StockItem {
  id: string;
  tab: 'pantry' | 'seeds' | 'kit';
  name: string;
  qty: string;
  expiry: string;
  note: string;
}

const INITIAL_STOCK: StockItem[] = [
  { id: 'p1', tab: 'pantry', name: 'Rolled Oats (Sealed Mylar)', qty: '10 kg', expiry: '2029-06', note: 'Cool dark shelf; ~38,000 kcal' },
  { id: 'p2', tab: 'pantry', name: 'Dry Red Lentils & Rice', qty: '15 kg', expiry: '2028-11', note: 'Complete plant protein staple' },
  { id: 's1', tab: 'seeds', name: 'Heirloom Roma Tomato Seeds', qty: '2 packets', expiry: '2030-01', note: '4–6 yr germination viability' },
  { id: 's2', tab: 'seeds', name: 'Bush Beans & Squash Seeds', qty: '4 packets', expiry: '2029-04', note: 'Store dry with silica pack' },
  { id: 'k1', tab: 'kit', name: 'Gravity Water Filter (0.1 µm)', qty: '1 unit', expiry: '2032-01', note: 'Backflush after every field trip' },
  { id: 'k2', tab: 'kit', name: 'Trauma First-Aid & ORS Kit', qty: '1 pack', expiry: '2027-08', note: 'Check bandages & electrolyte sachets' },
];

export const LedgerWorkspace: React.FC = () => {
  const { theme, lang } = useSuite();
  const isCream = theme === 'cream';
  const [tab, setTab] = useState<'pantry' | 'seeds' | 'kit'>('pantry');
  const [items, setItems] = usePersistedState<StockItem[]>('mazzaroth_ledger_stock', INITIAL_STOCK);
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1 unit');
  const [expiry, setExpiry] = useState('2028-12');
  const [note, setNote] = useState('');

  const trLed = {
    en: { t1: '01 · PANTRY', t2: '02 · SEED BANK', t3: '03 · EMERGENCY KIT', sub: 'Offline Family Supply & Rotation Ledger' },
    ja: { t1: '01 · 備蓄食料', t2: '02 · 種子バンク', t3: '03 · 防災キット', sub: 'オフライン備蓄・在庫管理' },
    es: { t1: '01 · DESPENSA', t2: '02 · BANCO DE SEMILLAS', t3: '03 · KIT EMERGENCIA', sub: 'Inventario Familiar Offline' },
    fr: { t1: '01 · GARDE-MANGER', t2: '02 · GRAINES', t3: '03 · KIT URGENCE', sub: 'Inventaire Familial Hors-Ligne' },
    pt: { t1: '01 · DESPENSA', t2: '02 · BANCO DE SEMENTES', t3: '03 · KIT EMERGÊNCIA', sub: 'Inventário Familiar Offline' },
  }[lang] || { t1: '01 · PANTRY', t2: '02 · SEED BANK', t3: '03 · EMERGENCY KIT', sub: 'Offline Family Supply & Rotation Ledger' };

  const visible = items.filter((i) => i.tab === tab);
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
        right={<span className="font-mono text-[10px] opacity-65 uppercase">{trLed.sub}</span>}
      />

      <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            playSuccess();
            setItems((p) => [{ id: `st-${Date.now()}`, tab, name: name.trim(), qty, expiry, note }, ...p]);
            setName('');
            setNote('');
          }}
          className={`p-4 grid grid-cols-1 sm:grid-cols-12 gap-2 font-mono text-xs ${cardCls}`}
        >
          <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Item name…" className="sm:col-span-4 px-2.5 py-1.5 border border-current/25 bg-transparent" />
          <input value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty (e.g. 5 kg)" className="sm:col-span-2 px-2.5 py-1.5 border border-current/25 bg-transparent" />
          <input value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="YYYY-MM" className="sm:col-span-2 px-2.5 py-1.5 border border-current/25 bg-transparent" />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Storage / germination note…" className="sm:col-span-2 px-2.5 py-1.5 border border-current/25 bg-transparent" />
          <button type="submit" className={`sm:col-span-2 py-1.5 border font-bold uppercase ${btnCls}`}>+ ADD ITEM</button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {visible.map((it) => (
            <div key={it.id} className={`p-4 space-y-1.5 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-[#4ECDC4] font-bold">{it.qty}</span>
                <span className="text-[#F0CC66]">ROTATE BY: {it.expiry}</span>
              </div>
              <div className="text-sm font-bold">{it.name}</div>
              <p className="text-xs opacity-80">{it.note || 'Stored in offline household ledger.'}</p>
              <button onClick={() => { playClick(); setItems((p) => p.filter((x) => x.id !== it.id)); }} className="text-[10px] font-mono text-rose-400 underline">
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LedgerWorkspace;
