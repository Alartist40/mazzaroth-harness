import React, { useEffect, useMemo, useState } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { SosFieldCardDrawer } from '../components/SosFieldCardDrawer';
import { awardStudyCard } from '../utils/cardRewards';
import { playClick, playSuccess } from '../utils/sfx';

type BotanyCat = 'Silvae' | 'All' | 'Medicinal' | 'Edible' | 'Look-Alike' | 'First-Aid' | 'Vault';

interface SilvaeSpecies {
  id: string;
  canonical_name: string;
  scientific_name?: string;
  family?: string;
  vernacular_name?: string;
  common_names?: string[];
  regions?: Record<string, number>;
  description?: string;
  native_range?: { wcwp_countries?: string[] };
  pfaf?: { edibility?: number; medicinal?: number; uses?: string; hazards?: string } | null;
  images?: { path: string; license: string; attribution: string }[];
}

const FORAGING_SAFETY_RULES = [
  '100% Positive ID Rule: Never consume any wild plant unless at least 3 distinct botanical markers (leaf, stem, flower/root) are confirmed.',
  'Avoid Polluted Zones: Do not harvest within 30 m of roadsides, industrial runoff, or chemically treated lawns.',
  'Look-Alike Vigilance: Always check Apiaceae (carrot family) stems for purple blotches/hairlessness (Poison Hemlock).',
  'Universal Edibility Test: Only for extreme survival — test one plant part at a time, starting with skin contact before tasting.',
  'Sustainable Harvest: Never take more than 10% of a wild stand; leave roots intact for perennial regeneration.',
];

interface PlantEntry {
  id: string;
  cat: Exclude<BotanyCat, 'All'>;
  title: string;
  latin?: string;
  leaf?: 'Feathery' | 'Broad' | 'Rosette' | 'Needle';
  flower?: 'White' | 'Yellow' | 'Purple' | 'Green';
  season?: 'Spring' | 'Summer' | 'Autumn';
  habitat: string;
  use: string;
  prep: string;
  warn: string;
}

const LeafMorphSvg: React.FC<{ leaf?: PlantEntry['leaf']; flower?: PlantEntry['flower'] }> = ({ leaf, flower }) => {
  const flColor = flower === 'Yellow' ? '#facc15' : flower === 'Purple' ? '#c084fc' : flower === 'White' ? '#f8fafc' : '#4ade80';
  return (
    <svg viewBox="0 0 56 56" className="w-11 h-11 shrink-0 border border-current/15 bg-black/15 p-1">
      {leaf === 'Feathery' && (
        <g stroke="#34d399" strokeWidth="1.5" fill="none">
          <path d="M28 48 V12" />
          {[18, 25, 32, 39].map((y) => <path key={y} d={`M28 ${y} L16 ${y - 5} M28 ${y} L40 ${y - 5}`} />)}
        </g>
      )}
      {leaf === 'Broad' && (
        <path d="M28 10 C42 18, 44 36, 28 46 C12 36, 14 18, 28 10 Z" fill="#16a34a" fillOpacity="0.45" stroke="#4ade80" strokeWidth="1.5" />
      )}
      {leaf === 'Rosette' && (
        <g fill="#15803d" fillOpacity="0.5" stroke="#4ade80" strokeWidth="1.2">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse key={deg} cx="28" cy="18" rx="4.5" ry="11" transform={`rotate(${deg} 28 28)`} />
          ))}
        </g>
      )}
      {leaf === 'Needle' && (
        <g stroke="#22c55e" strokeWidth="1.4">
          <line x1="28" y1="46" x2="14" y2="14" /><line x1="28" y1="46" x2="21" y2="11" />
          <line x1="28" y1="46" x2="28" y2="10" /><line x1="28" y1="46" x2="35" y2="11" />
          <line x1="28" y1="46" x2="42" y2="14" />
        </g>
      )}
      {!leaf && <circle cx="28" cy="28" r="10" fill="none" stroke="#38bdf8" strokeWidth="1.5" />}
      {flower && <circle cx="45" cy="11" r="4.5" fill={flColor} stroke="#141218" strokeWidth="1" />}
    </svg>
  );
};

const BOTANY_CATALOG: PlantEntry[] = [
  { id: 'yarrow', cat: 'Medicinal', title: 'Yarrow', latin: 'Achillea millefolium', leaf: 'Feathery', flower: 'White', season: 'Summer', habitat: 'Meadows, roadsides, alpine slopes', use: 'Rapid field hemostatic for minor cuts; diaphoretic tea for mild fevers.', prep: 'Crush fresh feathery leaves onto wound, or steep 1 tsp dried flower heads 10 min.', warn: 'Avoid in pregnancy; do not confuse with Poison Hemlock.' },
  { id: 'plantain', cat: 'Medicinal', title: 'Broadleaf Plantain', latin: 'Plantago major', leaf: 'Broad', flower: 'Green', season: 'Summer', habitat: 'Compacted trails, lawns, clearings', use: 'Draws out bee/wasp stings, nettle rash, and blisters; mild astringent.', prep: 'Bruise clean leaf into a green poultice and bind with cloth.', warn: 'Harvest away from sprayed roadsides.' },
  { id: 'chamomile', cat: 'Medicinal', title: 'Wild Chamomile', latin: 'Matricaria discoidea', leaf: 'Feathery', flower: 'Yellow', season: 'Summer', habitat: 'Disturbed soil, camp trails', use: 'Calming digestive infusion, mild anti-inflammatory wash.', prep: 'Steep yellow-green cone heads 5–8 min covered.', warn: 'Asteraceae allergy caution.' },
  { id: 'selfheal', cat: 'Medicinal', title: 'Self-Heal (Heal-All)', latin: 'Prunella vulgaris', leaf: 'Broad', flower: 'Purple', season: 'Summer', habitat: 'Woodland edges, damp pastures', use: 'Sore throat gargle and minor skin abrasion rinse.', prep: 'Infuse purple-violet flower spikes in hot water 10 min.', warn: 'Confirm square mint-family stem.' },
  { id: 'mullein', cat: 'Medicinal', title: 'Great Mullein', latin: 'Verbascum thapsus', leaf: 'Rosette', flower: 'Yellow', season: 'Summer', habitat: 'Gravel banks, sunny clearings', use: 'Soothing respiratory tea (strain fine hairs); soft emergency bandage.', prep: 'Steep dried leaves and strain through fine cloth.', warn: 'Tiny leaf hairs irritate throat if unstrained.' },
  { id: 'elder', cat: 'Edible', title: 'Blue / Black Elderberry', latin: 'Sambucus nigra', leaf: 'Feathery', flower: 'White', season: 'Autumn', habitat: 'Stream banks, hedgerows', use: 'Vitamin-rich cooked syrup for seasonal immune support.', prep: 'Simmer ripe berries 15–20 min and strain; discard stems/seeds.', warn: 'Raw berries/bark are toxic — always cook thoroughly.' },
  { id: 'dandelion', cat: 'Edible', title: 'Dandelion', latin: 'Taraxacum officinale', leaf: 'Rosette', flower: 'Yellow', season: 'Spring', habitat: 'Open fields worldwide', use: 'Young greens (vitamins A/C/K), roasted root coffee substitute.', prep: 'Blanch older leaves; roast scrubbed roots.', warn: 'Hollow single flower stem with milky sap.' },
  { id: 'cattail', cat: 'Edible', title: 'Broadleaf Cattail', latin: 'Typha latifolia', leaf: 'Broad', flower: 'Green', season: 'Spring', habitat: 'Freshwater marshes, pond margins', use: 'Starchy rhizomes, tender spring shoots, edible pollen flour.', prep: 'Peel lower shoot core raw/boiled; sift golden pollen.', warn: 'Avoid polluted runoff ponds.' },
  { id: 'clover', cat: 'Edible', title: 'Red & White Clover', latin: 'Trifolium pratense', leaf: 'Broad', flower: 'Purple', season: 'Spring', habitat: 'Pastures, meadows', use: 'Protein-rich blossoms and young leaves; mild expectorant tea.', prep: 'Steep fresh/dried flower heads 8 min.', warn: 'Avoid moldy clover.' },
  { id: 'pine', cat: 'Edible', title: 'White Pine Needles', latin: 'Pinus strobus', leaf: 'Needle', flower: 'Green', season: 'Autumn', habitat: 'Northern temperate forests', use: 'High vitamin C winter infusion; pitch resin seals small leaks.', prep: 'Steep chopped needles in hot (not boiling) water 10 min.', warn: 'Avoid Yew (Taxus) flat needles.' },
  { id: 'hemlock', cat: 'Look-Alike', title: 'Poison Hemlock vs Wild Carrot', latin: 'Conium maculatum', leaf: 'Feathery', flower: 'White', season: 'Summer', habitat: 'Ditches, damp waste ground', use: 'DEADLY TOXIC — reference only to prevent misidentification.', prep: 'DO NOT INGEST OR HANDLE BARE-HANDED.', warn: 'Purple-spotted hollow hairless stem + musty odor.' },
  { id: 'foxglove', cat: 'Look-Alike', title: 'Foxglove vs Comfrey', latin: 'Digitalis purpurea', leaf: 'Rosette', flower: 'Purple', season: 'Summer', habitat: 'Clearings, woodland edges', use: 'TOXIC CARDIAC GLYCOSIDES — reference only.', prep: 'DO NOT CONSUME.', warn: 'Never harvest unknown rosette leaves before flowering.' },
  { id: 'ors', cat: 'First-Aid', title: 'Oral Rehydration Solution (1 L)', habitat: 'Dehydration & heat exhaustion', use: 'Restores electrolytes rapidly using basic camp rations.', prep: '1 L boiled water + 6 level tsp sugar + 1/2 level tsp salt.', warn: 'Never exceed salt ratio.' },
  { id: 'water', cat: 'First-Aid', title: 'Emergency Water Disinfection', habitat: 'Backcountry streams', use: 'Eliminates bacteria, viruses, and protozoa offline.', prep: 'Filter through cloth -> rolling boil 1 min (3 min above 2,000 m).', warn: 'Let sediment settle before boiling.' },
];

export const BotanyWorkspace: React.FC = () => {
  const { theme, lang, sendToAcademy } = useSuite();
  const isCream = theme === 'cream';
  const [cat, setCat] = useState<BotanyCat>('Silvae');
  const [silvaeList, setSilvaeList] = useState<SilvaeSpecies[]>([]);
  const [silvaeRegion, setSilvaeRegion] = useState<'all' | 'north-america' | 'europe' | 'japan' | 'levant'>('all');
  const [activeSpecies, setActiveSpecies] = useState<SilvaeSpecies | null>(null);
  const [sosOpen, setSosOpen] = useState(false);

  useEffect(() => {
    fetch('/resources/terra-silvae/plants.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.plants)) setSilvaeList(d.plants);
      })
      .catch(() => {});
  }, []);
  const [leaf, setLeaf] = useState('All');
  const [flower, setFlower] = useState('All');
  const [season, setSeason] = useState('All');
  const [region, setRegion] = useState('All');
  const [query, setQuery] = useState('');
  const [vaultQuery, setVaultQuery] = useState('plant herb medical');
  const [vaultHits, setVaultHits] = useState<api.SearchHit[]>([]);

  useEffect(() => {
    if (cat !== 'Vault') return;
    api.searchVault(vaultQuery || 'plant herb', 12).then(setVaultHits).catch(() => {});
  }, [cat, vaultQuery]);

  const trBot = {
    en: { all: 'ALL', med: 'MEDICINAL', ed: 'EDIBLE', look: 'LOOK-ALIKES', fa: 'FIRST-AID', vlt: 'VAULT & SAFETY', ph: 'Search species, Latin name…' },
    ja: { all: 'すべて', med: '薬草', ed: '山菜', look: '毒草注意', fa: '応急処置', vlt: '百科・安全規約', ph: '植物名・学名で検索…' },
    es: { all: 'TODO', med: 'MEDICINAL', ed: 'COMESTIBLE', look: 'TÓXICAS', fa: 'PRIMEROS AUX.', vlt: 'BÓVEDA Y SEGURIDAD', ph: 'Buscar especie…' },
    fr: { all: 'TOUT', med: 'MÉDICINAL', ed: 'COMESTIBLE', look: 'TOXIQUES', fa: 'SECOURS', vlt: 'ARCHIVES & SÉCURITÉ', ph: 'Rechercher une espèce…' },
    pt: { all: 'TUDO', med: 'MEDICINAL', ed: 'COMESTÍVEL', look: 'TÓXICAS', fa: 'PRIMEIROS SOC.', vlt: 'COFRE E SEGURANÇA', ph: 'Pesquisar espécie…' },
  }[lang] || { all: 'ALL', med: 'MEDICINAL', ed: 'EDIBLE', look: 'LOOK-ALIKES', fa: 'FIRST-AID', vlt: 'VAULT & SAFETY', ph: 'Search species, Latin name…' };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BOTANY_CATALOG.filter((p) => {
      if (cat !== 'All' && p.cat !== cat) return false;
      if (leaf !== 'All' && p.leaf !== leaf) return false;
      if (flower !== 'All' && p.flower !== flower) return false;
      if (season !== 'All' && p.season !== season) return false;
      if (region !== 'All') {
        const txt = `${p.habitat} ${p.title} ${p.latin || ''}`.toLowerCase();
        if (region === 'Worldwide' && !txt.includes('worldwide') && !txt.includes('marshes') && !txt.includes('meadows') && !txt.includes('trails')) return false;
        if (region === 'North America' && !txt.includes('northern') && !txt.includes('forests') && !txt.includes('pastures') && !txt.includes('marshes')) return false;
        if (region === 'Europe' && !txt.includes('hedgerows') && !txt.includes('woodland') && !txt.includes('pastures') && !txt.includes('clearings')) return false;
        if (region === 'East Asia' && !txt.includes('marshes') && !txt.includes('worldwide') && !txt.includes('stream')) return false;
        if (region === 'Mediterranean' && !txt.includes('gravel') && !txt.includes('clearings') && !txt.includes('soil')) return false;
      }
      if (!q) return true;
      return `${p.title} ${p.latin || ''} ${p.habitat} ${p.use} ${p.prep}`.toLowerCase().includes(q);
    });
  }, [cat, leaf, flower, season, region, query]);

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[var(--mz-border)] hover:bg-white/10';

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[
          { id: 'Silvae', label: `TERRA SILVAE (${silvaeList.length || 305})` },
          { id: 'All', label: trBot.all },
          { id: 'Medicinal', label: trBot.med },
          { id: 'Edible', label: trBot.ed },
          { id: 'Look-Alike', label: trBot.look },
          { id: 'First-Aid', label: trBot.fa },
          { id: 'Vault', label: trBot.vlt },
        ] as const}
        activeTab={cat}
        onSelect={setCat}
        isCream={isCream}
        right={
          <div className="flex items-center gap-2">
            <button
              onClick={() => { playClick(); setSosOpen(true); }}
              className="px-2.5 py-1 bg-[#dc2626] text-white font-mono text-[10px] font-bold uppercase hover:bg-[#b91c1c]"
            >
              SOS
            </button>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={trBot.ph}
              className="px-3 py-1 border border-current/25 bg-transparent font-mono text-xs w-56"
            />
          </div>
        }
      />
      <SosFieldCardDrawer open={sosOpen} onClose={() => setSosOpen(false)} />

      {cat === 'Silvae' && (
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs shrink-0">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={trBot.ph}
            className="flex-1 min-w-[200px] px-3 py-1.5 border border-current/25 bg-transparent focus:outline-none focus:border-[#4ECDC4]"
          />
          {([
            ['all', 'ALL REGIONS'],
            ['north-america', 'NORTH AMERICA'],
            ['europe', 'EUROPE'],
            ['japan', 'JAPAN'],
            ['levant', 'LEVANT'],
          ] as const).map(([rid, lbl]) => (
            <button
              key={rid}
              onClick={() => { playClick(); setSilvaeRegion(rid); }}
              className={`px-2.5 py-1 border text-[10px] font-bold uppercase ${silvaeRegion === rid ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4]' : btnCls}`}
            >
              {lbl}
            </button>
          ))}
        </div>
      )}

      {cat !== 'Vault' && cat !== 'Silvae' && (
      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] shrink-0">
        <span className="opacity-70 uppercase">ID MATRIX:</span>
        <select value={leaf} onChange={(e) => setLeaf(e.target.value)} className="px-2 py-1 border border-current/25 bg-transparent">
          <option value="All">Leaf: All</option>
          <option value="Feathery">Leaf: Feathery</option>
          <option value="Broad">Leaf: Broad</option>
          <option value="Rosette">Leaf: Rosette</option>
          <option value="Needle">Leaf: Needle</option>
        </select>
        <select value={flower} onChange={(e) => setFlower(e.target.value)} className="px-2 py-1 border border-current/25 bg-transparent">
          <option value="All">Flower: All</option>
          <option value="White">Flower: White</option>
          <option value="Yellow">Flower: Yellow</option>
          <option value="Purple">Flower: Purple</option>
          <option value="Green">Flower: Green</option>
        </select>
        <select value={season} onChange={(e) => setSeason(e.target.value)} className="px-2 py-1 border border-current/25 bg-transparent">
          <option value="All">Season: All</option>
          <option value="Spring">Season: Spring</option>
          <option value="Summer">Season: Summer</option>
          <option value="Autumn">Season: Autumn</option>
        </select>
        <select value={region} onChange={(e) => setRegion(e.target.value)} className="px-2 py-1 border border-current/25 bg-transparent">
          <option value="All">Region: All</option>
          <option value="Worldwide">Region: Worldwide</option>
          <option value="North America">Region: North America</option>
          <option value="Europe">Region: Europe</option>
          <option value="East Asia">Region: East Asia</option>
          <option value="Mediterranean">Region: Mediterranean / Levant</option>
        </select>
      </div>
      )}

      <div className="flex-1 overflow-y-auto min-h-0">
        {cat === 'Silvae' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pb-4">
            {silvaeList
              .filter((sp) => silvaeRegion === 'all' || Boolean(sp.regions && sp.regions[silvaeRegion] !== undefined))
              .filter((sp) => {
                const q = query.trim().toLowerCase();
                if (!q) return true;
                return `${sp.canonical_name} ${sp.vernacular_name || ''} ${sp.family || ''} ${(sp.common_names || []).join(' ')}`.toLowerCase().includes(q);
              })
              .slice(0, 80)
              .map((sp) => {
                const thumb = sp.images?.[0];
                const regKeys = Object.keys(sp.regions || {});
                return (
                  <div
                    key={sp.id}
                    onClick={() => { playClick(); setActiveSpecies(sp); }}
                    className={`p-3 space-y-2 cursor-pointer hover:border-[#4ECDC4] transition-colors ${cardCls}`}
                  >
                    <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                    {thumb ? (
                      <img
                        src={`/resources/terra-silvae/${thumb.path}`}
                        alt={sp.canonical_name}
                        loading="lazy"
                        className="w-full h-36 object-cover border border-current/15"
                      />
                    ) : (
                      <div className="w-full h-36 border border-current/15 flex items-center justify-center font-mono text-[10px] opacity-50">
                        NO PHOTO AVAILABLE
                      </div>
                    )}
                    <div>
                      <div className="flex items-center justify-between gap-1 font-mono text-[9.5px] opacity-70 uppercase">
                        <span>{sp.family || 'Plantae'}</span>
                        {thumb && <span className="px-1 border border-current/25">{thumb.license}</span>}
                      </div>
                      <div className="text-sm font-bold truncate mt-0.5">{sp.vernacular_name || sp.canonical_name}</div>
                      <div className="text-[11px] italic opacity-75 truncate">{sp.canonical_name}</div>
                    </div>
                    {sp.description && (
                      <p className="text-[11px] leading-snug opacity-80 line-clamp-2">{sp.description}</p>
                    )}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {regKeys.map((rk) => (
                        <span key={rk} className="px-1.5 py-0.5 border border-[#4ECDC4]/35 text-[#4ECDC4] font-mono text-[9px] uppercase">
                          {rk}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        ) : cat === 'Vault' ? (
          <div className="space-y-4 pb-4">
            <div className={`p-4 space-y-2 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">Field Foraging Safety Protocol</div>
              <ul className="space-y-1.5 text-xs leading-relaxed opacity-90 list-disc pl-4">
                {FORAGING_SAFETY_RULES.map((rule, i) => <li key={i}>{rule}</li>)}
              </ul>
            </div>
            <div className="flex gap-2">
              <input
                value={vaultQuery}
                onChange={(e) => setVaultQuery(e.target.value)}
                placeholder="Search offline medical & survival vault…"
                className="flex-1 px-3 py-1.5 border border-current/25 bg-transparent font-mono text-xs"
              />
              <button
                onClick={() => { playClick(); api.searchVault(vaultQuery || 'plant herb', 12).then(setVaultHits).catch(() => {}); }}
                className={`px-3 py-1.5 border font-mono text-xs font-bold ${btnCls}`}
              >
                SEARCH VAULT
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Kampo Formulas', q: 'kampo formula' },
                { label: "King's Dispensatory", q: 'dispensatory herb' },
                { label: 'Yarrow / Plantain', q: 'yarrow plantain poultice' },
                { label: 'Toxicity / Safety', q: 'toxic poisonous lookalike' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  onClick={() => { playClick(); setVaultQuery(chip.q); api.searchVault(chip.q, 12).then(setVaultHits).catch(() => {}); }}
                  className="px-2.5 py-1 border border-current/25 hover:border-[#F0CC66] hover:text-[#F0CC66] font-mono text-[10px] uppercase transition-colors"
                >
                  {chip.label}
                </button>
              ))}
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
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 pb-4">
          {filtered.map((h) => (
            <div key={h.id} className={`p-4 space-y-2 ${cardCls}`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
              <img
                src={`/resources/herbarium/${h.id}.jpg`}
                alt={h.title}
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                className="w-full h-28 object-cover border border-current/15 mb-1"
              />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase opacity-70">
                    <span>{h.cat}{h.leaf ? ` · ${h.leaf}` : ''}</span>
                    {h.latin && <span className="italic normal-case truncate">{h.latin}</span>}
                  </div>
                  <div className="text-sm font-bold mt-0.5">{h.title}</div>
                  <div className="text-[11px] opacity-70">Habitat: {h.habitat}</div>
                </div>
                <LeafMorphSvg leaf={h.leaf} flower={h.flower} />
              </div>
              <p className="text-xs leading-relaxed opacity-90">{h.use}</p>
              <div className="text-[11px] opacity-80"><strong>Prep:</strong> {h.prep}</div>
              <div className="pt-1.5 border-t border-current/15 flex items-center justify-between gap-2">
                <span className={`text-[11px] font-mono ${h.cat === 'Look-Alike' ? 'text-rose-400 font-bold' : 'opacity-75'}`}>
                  ⚠ {h.warn}
                </span>
                <button
                  onClick={() => {
                    playSuccess();
                    awardStudyCard('botany');
                    sendToAcademy({ title: `${h.title} (${h.cat})`, content: `${h.use} Prep: ${h.prep} Caution: ${h.warn}`, source: 'Botany Atlas' });
                  }}
                  className={`px-2 py-0.5 border font-mono text-[10px] font-bold shrink-0 ${btnCls}`}
                >
                  → Solstice
                </button>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {activeSpecies && (
        <div onClick={() => setActiveSpecies(null)} className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`max-w-2xl w-full max-h-[88vh] overflow-y-auto border p-5 space-y-4 shadow-2xl ${isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18151F] border-[#4ECDC4]/50 text-[#F2ECE1]'}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] uppercase opacity-70">{activeSpecies.family || 'Plantae'}</div>
                <h3 className="text-xl font-bold">{activeSpecies.vernacular_name || activeSpecies.canonical_name}</h3>
                <div className="text-xs italic opacity-75">{activeSpecies.scientific_name || activeSpecies.canonical_name}</div>
              </div>
              <button onClick={() => setActiveSpecies(null)} className="px-2.5 py-1 border border-current/30 font-mono text-xs">✕</button>
            </div>
            {activeSpecies.images && activeSpecies.images.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {activeSpecies.images.map((im, i) => (
                  <div key={i} className="border border-current/20 overflow-hidden">
                    <img src={`/resources/terra-silvae/${im.path}`} alt={activeSpecies.canonical_name} className="w-full h-40 object-cover" />
                    <div className="p-1.5 font-mono text-[9px] opacity-75 truncate" title={im.attribution}>
                      {im.license.toUpperCase()} · {im.attribution}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {activeSpecies.description && <p className="text-xs leading-relaxed opacity-90">{activeSpecies.description}</p>}
            {activeSpecies.native_range?.wcwp_countries && activeSpecies.native_range.wcwp_countries.length > 0 && (
              <div className="text-[11px] font-mono opacity-80">
                <strong>Native Range:</strong> {activeSpecies.native_range.wcwp_countries.slice(0, 14).join(', ')}
              </div>
            )}
            {activeSpecies.pfaf?.uses && (
              <div className="text-[11px] opacity-85 border-t border-current/15 pt-2">
                <strong>PFAF Uses:</strong> {activeSpecies.pfaf.uses}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BotanyWorkspace;
