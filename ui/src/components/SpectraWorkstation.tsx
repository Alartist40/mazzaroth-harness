import React, { useState, useMemo, useRef, useEffect } from 'react';
import * as api from '../api';
import { useSuite } from '../context/SuiteContext';
import { TtsReadButton } from './VoiceControls';
const _I: React.FC<{ className?: string; d?: string }> = ({ className = "w-4 h-4", d = "M4 12h16M12 4v16" }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const Sparkles: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />;
const Upload: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M12 16V4m0 0l-4 4m4-4l4 4M4 20h16" />;
const Plus: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M12 5v14M5 12h14" />;
const Trash2: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />;
const Play: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M6 4l14 8-14 8z" />;
const Code2: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />;
const Sliders: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />;
const TrendingUp: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M3 17l6-6 4 4 8-8M17 7h4v4" />;
const Activity: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M22 12h-4l-3 9-6-18-3 9H2" />;
const GitBranch: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9" />;
const BarChart3: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M3 3v18h18M7 16v-4M12 16V8M17 16v-6" />;
const Grid: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z" />;
const FileSpreadsheet: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM8 13h8M8 17h8M10 9v10" />;
const ArrowUp: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M12 19V5m0 0l-6 6m6-6l6 6" />;
const ArrowDown: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M12 5v14m0 0l-6-6m6 6l6-6" />;
const Eye: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />;
const EyeOff: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 4.2A9.1 9.1 0 0 1 12 4c6.4 0 10 8 10 8a18.5 18.5 0 0 1-2.2 3.2M6.6 6.6C3.9 8.5 2 12 2 12s3.6 8 10 8a9.8 9.8 0 0 0 4.4-1" />;
const Check: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M20 6L9 17l-5-5" />;
const Copy: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M9 9h11v11H9zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />;
const Layers: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />;
const AlertTriangle: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01" />;
const Wand2: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5" />;
const Terminal: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M4 17l6-6-6-6M12 19h8" />;
const Download: React.FC<{ className?: string }> = ({ className }) => <_I className={className} d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />;


// ============================================================================
// TYPES & REACTIVE NOTEBOOK BLOCK STRUCTURES
// ============================================================================

export type ColumnType = 'NUM' | 'STR';

export interface DataRow {
  id: number;
  [key: string]: string | number | null;
}

export interface Dataset {
  id: string;
  name: string;
  badge: string;
  description: string;
  rows: DataRow[];
}

export type BlockKind =
  | 'waterfall'
  | 'distribution'
  | 'forecast'
  | 'sankey'
  | 'correlation'
  | 'treemap'
  | 'radar'
  | 'pivot'
  | 'regression'
  | 'stats'
  | 'pareto'
  | 'note'
  | 'sql'
  | 'python';

export interface NotebookBlock {
  id: string;
  kind: BlockKind;
  title: string;
  subtitle: string;
  metricCol: string;
  groupCol: string;
  secondaryCol: string;
  showCode: boolean;
  customPython: string;
  pythonOutput?: string;
  // Interactive What-If Forecast Controls
  forecastHorizon: number;
  whatIfGrowthPct: number;
}

// ============================================================================
// SAMPLE DATASETS (Ready for immediate zero-code exploration or CSV drop)
// ============================================================================

const SAMPLE_DATASETS: Dataset[] = [
  {
    id: 'ds-vault',
    name: 'mazzaroth_sovereign_corpus.csv',
    badge: 'VAULT // 10 DOMAINS',
    description: 'Indexed offline documents, FTS5 chunks, structured records, and storage footprint across Mazzaroth.',
    rows: [
      { id: 1, domain: 'Scripture & Lexicon', category: 'Scripture', documents: 84, chunks: 19400, catalog_records: 31102, size_mb: 88 },
      { id: 2, domain: 'EGW Books & Devotionals', category: 'Theology', documents: 151, chunks: 24800, catalog_records: 8273, size_mb: 162 },
      { id: 3, domain: 'Emergency & TCCC Medicine', category: 'Medical', documents: 68, chunks: 12150, catalog_records: 1117, size_mb: 44 },
      { id: 4, domain: 'Herbal & Kampo Materia', category: 'Botany', documents: 9, chunks: 6410, catalog_records: 3480, size_mb: 39 },
      { id: 5, domain: 'Terra Silvae & Japan Flora', category: 'Botany', documents: 6, chunks: 2180, catalog_records: 2491, size_mb: 102 },
      { id: 6, domain: 'Pathfinder & GC Youth', category: 'Academy', documents: 92, chunks: 8940, catalog_records: 151, size_mb: 98 },
      { id: 7, domain: 'Off-Grid Survival (FM)', category: 'Survival', documents: 18, chunks: 5320, catalog_records: 420, size_mb: 24 },
      { id: 8, domain: 'Astrometry & Ephemeris', category: 'Astronomy', documents: 42, chunks: 3190, catalog_records: 1160, size_mb: 18 },
      { id: 9, domain: 'Adventist Hymnals (10)', category: 'Music', documents: 10, chunks: 1850, catalog_records: 5397, size_mb: 64 },
      { id: 10, domain: 'Gutenberg Classics', category: 'Literature', documents: 296, chunks: 4524, catalog_records: 296, size_mb: 41 },
    ],
  },
  {
    id: 'ds-saas',
    name: 'revenue_growth_cohort.csv',
    badge: 'BUSINESS // 16 ROWS',
    description: 'Quarterly regional revenue, acquisition spend, churn, and retention metrics.',
    rows: [
      { id: 1, quarter: 'Q1-25', region: 'NA', channel: 'Organic', revenue: 142, spend: 28, churn_pct: 3.1, nps: 64 },
      { id: 2, quarter: 'Q1-25', region: 'EU', channel: 'Paid', revenue: 98, spend: 34, churn_pct: 4.2, nps: 58 },
      { id: 3, quarter: 'Q1-25', region: 'APAC', channel: 'Partner', revenue: 76, spend: 19, churn_pct: 2.8, nps: 69 },
      { id: 4, quarter: 'Q1-25', region: 'LATAM', channel: 'Organic', revenue: 44, spend: 12, churn_pct: 5.1, nps: 54 },
      { id: 5, quarter: 'Q2-25', region: 'NA', channel: 'Organic', revenue: 168, spend: 31, churn_pct: 2.9, nps: 67 },
      { id: 6, quarter: 'Q2-25', region: 'EU', channel: 'Paid', revenue: 115, spend: 39, churn_pct: 3.8, nps: 61 },
      { id: 7, quarter: 'Q2-25', region: 'APAC', channel: 'Partner', revenue: 94, spend: 22, churn_pct: 2.5, nps: 72 },
      { id: 8, quarter: 'Q2-25', region: 'LATAM', channel: 'Paid', revenue: 51, spend: 18, churn_pct: 4.9, nps: 55 },
      { id: 9, quarter: 'Q3-25', region: 'NA', channel: 'Organic', revenue: 195, spend: 35, churn_pct: 2.6, nps: 71 },
      { id: 10, quarter: 'Q3-25', region: 'EU', channel: 'Partner', revenue: 132, spend: 36, churn_pct: 3.4, nps: 65 },
      { id: 11, quarter: 'Q3-25', region: 'APAC', channel: 'Organic', revenue: 118, spend: 24, churn_pct: 2.2, nps: 75 },
      { id: 12, quarter: 'Q3-25', region: 'LATAM', channel: 'Partner', revenue: 63, spend: 17, churn_pct: 4.4, nps: 59 },
      { id: 13, quarter: 'Q4-25', region: 'NA', channel: 'Organic', revenue: 234, spend: 41, churn_pct: 2.3, nps: 74 },
      { id: 14, quarter: 'Q4-25', region: 'EU', channel: 'Paid', revenue: 149, spend: 44, churn_pct: 3.5, nps: 63 },
      { id: 15, quarter: 'Q4-25', region: 'APAC', channel: 'Partner', revenue: 146, spend: 27, churn_pct: 2.0, nps: 78 },
      { id: 16, quarter: 'Q4-25', region: 'LATAM', channel: 'Organic', revenue: 74, spend: 19, churn_pct: 4.1, nps: 62 },
    ],
  },
  {
    id: 'ds-telemetry',
    name: 'orbital_sensor_telemetry.csv',
    badge: 'TELEMETRY // 14 ROWS',
    description: 'Satellite altitude, thermal drift, power output, and anomaly scores across sectors.',
    rows: [
      { id: 1, sector: 'ALPHA', band: 'LEO', altitude_km: 412, power_kw: 84.2, temp_c: -18.4, anomaly: 0.12 },
      { id: 2, sector: 'ALPHA', band: 'LEO', altitude_km: 415, power_kw: 86.0, temp_c: -17.9, anomaly: 0.14 },
      { id: 3, sector: 'ALPHA', band: 'LEO', altitude_km: 418, power_kw: 85.1, temp_c: -18.1, anomaly: 0.11 },
      { id: 4, sector: 'BETA', band: 'MEO', altitude_km: 520, power_kw: 72.5, temp_c: -34.2, anomaly: 0.31 },
      { id: 5, sector: 'BETA', band: 'MEO', altitude_km: 525, power_kw: 70.1, temp_c: -35.8, anomaly: 0.36 },
      { id: 6, sector: 'BETA', band: 'MEO', altitude_km: 530, power_kw: 69.8, temp_c: -36.1, anomaly: 0.39 },
      { id: 7, sector: 'GAMMA', band: 'MEO', altitude_km: 640, power_kw: 61.4, temp_c: -51.0, anomaly: 0.62 },
      { id: 8, sector: 'GAMMA', band: 'GEO', altitude_km: 645, power_kw: 59.2, temp_c: -52.4, anomaly: 0.68 },
      { id: 9, sector: 'GAMMA', band: 'GEO', altitude_km: 652, power_kw: 58.0, temp_c: -51.8, anomaly: 0.71 },
      { id: 10, sector: 'DELTA', band: 'GEO', altitude_km: 780, power_kw: 49.5, temp_c: -68.5, anomaly: 0.89 },
      { id: 11, sector: 'DELTA', band: 'GEO', altitude_km: 790, power_kw: 47.0, temp_c: -70.2, anomaly: 0.94 },
      { id: 12, sector: 'DELTA', band: 'GEO', altitude_km: 795, power_kw: 98.4, temp_c: -71.0, anomaly: 0.99 },
    ],
  },
];

// ============================================================================
// STATISTICAL HELPERS
// ============================================================================

function getColumnsByType(rows: DataRow[]) {
  if (!rows.length) return { numCols: [] as string[], strCols: [] as string[], allCols: [] as string[] };
  const allCols = Object.keys(rows[0]).filter((k) => k !== 'id');
  const numCols: string[] = [];
  const strCols: string[] = [];
  allCols.forEach((col) => {
    const sample = rows.find((r) => r[col] !== null && r[col] !== '');
    if (sample && typeof sample[col] === 'number') numCols.push(col);
    else strCols.push(col);
  });
  return { numCols, strCols, allCols };
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  return denom === 0 ? 0 : num / denom;
}

function generateDefaultPython(block: NotebookBlock, datasetName: string): string {
  switch (block.kind) {
    case 'waterfall':
      return `import pandas as pd\nimport plotly.graph_objects as go\n\ndf = pd.read_csv("${datasetName}")\ndriver = df.groupby("${block.groupCol}")["${block.metricCol}"].sum().reset_index()\n\nfig = go.Figure(go.Waterfall(\n    x=driver["${block.groupCol}"],\n    y=driver["${block.metricCol}"],\n    connector={"line": {"color": "#F3C64F"}}\n))\nfig.update_layout(template="plotly_dark", title="Driver Waterfall: ${block.metricCol}")\nfig.show()`;
    case 'distribution':
      return `import pandas as pd\nimport plotly.express as px\n\ndf = pd.read_csv("${datasetName}")\nfig = px.violin(\n    df, x="${block.groupCol}", y="${block.metricCol}",\n    box=True, points="all", color="${block.groupCol}",\n    template="plotly_dark"\n)\nfig.show()`;
    case 'forecast':
      return `import pandas as pd\nimport numpy as np\n\ndf = pd.read_csv("${datasetName}")\ny = df["${block.metricCol}"].values\nslope, intercept = np.polyfit(np.arange(len(y)), y, 1)\ngrowth_factor = ${1 + block.whatIfGrowthPct / 100}\nfuture = [(slope * (len(y) + i) + intercept) * growth_factor for i in range(1, ${block.forecastHorizon + 1})]\nprint("Projected Trajectory:", [round(v, 2) for v in future])`;
    case 'sankey':
      return `import pandas as pd\nimport plotly.graph_objects as go\n\ndf = pd.read_csv("${datasetName}")\nflows = df.groupby(["${block.groupCol}", "${block.secondaryCol}"])["${block.metricCol}"].sum().reset_index()\nprint(flows.sort_values("${block.metricCol}", ascending=False))`;
    case 'correlation':
      return `import pandas as pd\nimport seaborn as sns\n\ndf = pd.read_csv("${datasetName}")\ncorr = df.select_dtypes("number").corr()\nprint(corr.round(3))`;
    default:
      return `import pandas as pd\n\ndf = pd.read_csv("${datasetName}")\nprint(df.describe().round(2))`;
  }
}

// ============================================================================
// MAIN REACTIVE NOTEBOOK COMPONENT
// ============================================================================

function LiveSqlBlock({ onLoadAsDataset }: { onLoadAsDataset?: (name: string, columns: string[], rows: any[][]) => void }) {
  const [sql, setSql] = useState('SELECT category, COUNT(*) AS docs, language FROM documents GROUP BY category, language ORDER BY docs DESC LIMIT 15;');
  const [res, setRes] = useState<{ columns: string[]; rows: any[][]; ms: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const runQuery = async (qStr: string) => {
    setRunning(true);
    setErr(null);
    try {
      const out = await api.runDatascienceSql(qStr);
      setRes(out);
    } catch (e: any) {
      setErr(e?.message || 'SQL execution failed');
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    runQuery(sql);
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: 'Corpus by Category', q: 'SELECT category, COUNT(*) AS docs, language FROM documents GROUP BY category, language ORDER BY docs DESC LIMIT 15;' },
          { label: 'Top Chunked Books', q: 'SELECT d.title, d.category, COUNT(c.id) AS chunks FROM documents d JOIN chunks c ON c.doc_id = d.id GROUP BY d.id ORDER BY chunks DESC LIMIT 15;' },
          { label: 'Herbal & Medical Docs', q: "SELECT id, title, category, license, retrieved_date FROM documents WHERE category IN ('herbal','medical','survival') ORDER BY category, title LIMIT 25;" },
          { label: 'License Audit', q: 'SELECT license, COUNT(*) AS documents FROM documents GROUP BY license ORDER BY documents DESC;' },
          { label: 'Memory Nodes by Tier', q: 'SELECT tier, COUNT(*) AS nodes, ROUND(AVG(strength), 2) AS avg_strength FROM nodes GROUP BY tier ORDER BY nodes DESC;' },
        ].map((p) => (
          <button
            key={p.label}
            onClick={() => { setSql(p.q); runQuery(p.q); }}
            className="px-2 py-1 bg-[#15111E] hover:bg-[#1F192E] border border-[#2D263E] text-[10px] font-mono uppercase text-[#4ECDC4]"
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          className="flex-1 h-9 px-3 bg-[#0D0A12] border border-[#2D263E] font-mono text-xs text-[#E6E2F0] focus:outline-none focus:border-[#F3C64F]"
        />
        <button
          onClick={() => runQuery(sql)}
          disabled={running}
          className="px-4 h-9 bg-[#F3C64F] text-[#0D0A12] font-mono text-xs font-bold uppercase disabled:opacity-50"
        >
          {running ? 'RUNNING...' : 'RUN SQL'}
        </button>
        {res && res.rows.length > 0 && onLoadAsDataset && (
          <button
            onClick={() => onLoadAsDataset('vault_sql_slice.csv', res.columns, res.rows)}
            className="px-3 h-9 bg-[#1A1526] border border-[#4ECDC4] text-[#4ECDC4] font-mono text-[10px] font-bold uppercase"
          >
            Load into Charts
          </button>
        )}
        {res && res.rows.length > 0 && (
          <button
            onClick={() => {
              const csv = [res.columns.join(','), ...res.rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
              const u = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
              const a = document.createElement('a');
              a.href = u;
              a.download = 'mazzaroth_sql_export.csv';
              a.click();
              URL.revokeObjectURL(u);
            }}
            className="px-3 h-9 bg-[#1A1526] border border-[#F3C64F]/60 text-[#F3C64F] font-mono text-[10px] font-bold uppercase"
          >
            Export .CSV
          </button>
        )}
      </div>
      {err && <div className="p-2 border border-[#E87A90]/50 text-[#E87A90] font-mono text-xs">{err}</div>}
      {res && (
        <div className="overflow-x-auto max-h-56 border border-[#262035]">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead className="bg-[#1A1526] text-[#F3C64F]">
              <tr>
                {res.columns.map((c) => (
                  <th key={c} className="p-2 border-b border-r border-[#262035]">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {res.rows.map((r, rIdx) => (
                <tr key={rIdx} className="border-b border-[#1D1829]">
                  {r.map((val, cIdx) => (
                    <td key={cIdx} className="p-2 border-r border-[#1D1829]">{String(val)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function DataScienceWorkstation() {
  const { theme } = useSuite();
  const isCream = theme === 'cream';
  const [datasets, setDatasets] = useState<Dataset[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('mazzaroth_spectra_datasets') || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return SAMPLE_DATASETS;
  });
  const [activeDatasetId, setActiveDatasetId] = useState<string>(SAMPLE_DATASETS[0].id);
  const [globalFilterCol, setGlobalFilterCol] = useState<string>('ALL');
  const [globalFilterVal, setGlobalFilterVal] = useState<string>('ALL');
  const [sortCol, setSortCol] = useState<string>('NONE');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [showDataPreview, setShowDataPreview] = useState<boolean>(false);
  const [showProfiler, setShowProfiler] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mznbInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2800);
  };

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) || datasets[0],
    [datasets, activeDatasetId]
  );

  // Reactive Filtered & Sorted Rows (Changing the top filter cascades to ALL blocks below)
  const reactiveRows = useMemo(() => {
    const filtered = globalFilterCol === 'ALL' || globalFilterVal === 'ALL'
      ? activeDataset.rows
      : activeDataset.rows.filter((r) => String(r[globalFilterCol]) === globalFilterVal);
    if (sortCol === 'NONE') return filtered;
    return [...filtered].sort((a, b) => {
      const av = a[sortCol], bv = b[sortCol];
      if (typeof av === 'number' && typeof bv === 'number') return sortDir === 'asc' ? av - bv : bv - av;
      return sortDir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });
  }, [activeDataset, globalFilterCol, globalFilterVal, sortCol, sortDir]);

  const { numCols, strCols, allCols } = useMemo(
    () => getColumnsByType(activeDataset.rows),
    [activeDataset]
  );

  // Initial Reactive Notebook Blocks
  const [blocks, setBlocks] = useState<NotebookBlock[]>([
    {
      id: 'blk-1',
      kind: 'waterfall',
      title: 'Change & Driver Waterfall',
      subtitle: 'Decomposes total metric contribution across segments to show what drives growth.',
      metricCol: 'revenue',
      groupCol: 'region',
      secondaryCol: 'channel',
      showCode: false,
      customPython: '',
      forecastHorizon: 4,
      whatIfGrowthPct: 12,
    },
    {
      id: 'blk-2',
      kind: 'distribution',
      title: 'Distribution & Spread Violin Plot',
      subtitle: 'Outperforms Excel bar averages by exposing median, quartiles, and raw point spread.',
      metricCol: 'revenue',
      groupCol: 'region',
      secondaryCol: 'channel',
      showCode: false,
      customPython: '',
      forecastHorizon: 4,
      whatIfGrowthPct: 0,
    },
    {
      id: 'blk-3',
      kind: 'forecast',
      title: 'Predictive Trajectory & What-If Simulator',
      subtitle: 'Projects future steps with 95% confidence bands and interactive growth shock sliders.',
      metricCol: 'revenue',
      groupCol: 'quarter',
      secondaryCol: 'spend',
      showCode: false,
      customPython: '',
      forecastHorizon: 4,
      whatIfGrowthPct: 15,
    },
  ]);

  // Switch Dataset & auto-adapt block columns so charts never break
  const handleSwitchDataset = (ds: Dataset) => {
    setActiveDatasetId(ds.id);
    setGlobalFilterCol('ALL');
    setGlobalFilterVal('ALL');
    const cols = getColumnsByType(ds.rows);
    const m1 = cols.numCols[0] || cols.allCols[0];
    const m2 = cols.numCols[1] || m1;
    const g1 = cols.strCols[0] || cols.allCols[0];
    const g2 = cols.strCols[1] || g1;

    setBlocks((prev) =>
      prev.map((b) => ({
        ...b,
        metricCol: m1,
        groupCol: g1,
        secondaryCol: cols.strCols.length > 1 ? g2 : m2,
        pythonOutput: undefined,
      }))
    );
    notify(`LOADED DATASET: ${ds.name}`);
  };

  // Add a new visual or Python block with 1 click
  const handleAddBlock = (kind: BlockKind, customTitle?: string) => {
    const m1 = numCols[0] || allCols[0];
    const m2 = numCols[1] || m1;
    const g1 = strCols[0] || allCols[0];
    const g2 = strCols[1] || g1;

    const titles: Record<BlockKind, { title: string; subtitle: string }> = {
      waterfall: {
        title: customTitle || 'Change & Driver Waterfall',
        subtitle: 'Breaks down positive and negative contributors across categories.',
      },
      distribution: {
        title: customTitle || 'Violin & Jitter Distribution',
        subtitle: 'Visualizes full data density, IQR box, median line, and individual observations.',
      },
      forecast: {
        title: customTitle || 'Forecast & What-If Scenario',
        subtitle: 'Trend projection with confidence intervals and live scenario shock slider.',
      },
      sankey: {
        title: customTitle || 'Multi-Stage Flow Sankey Diagram',
        subtitle: 'Maps volume allocation from source dimension to target segment.',
      },
      correlation: {
        title: customTitle || 'Multivariate Correlation Matrix',
        subtitle: 'Auto-computes Pearson r coefficients across all numeric variables.',
      },
      treemap: {
        title: customTitle || 'Hierarchical Treemap Share',
        subtitle: 'Proportional breakdown of metric share across categorical segments.',
      },
      radar: {
        title: customTitle || 'Multi-Metric Radar Profile',
        subtitle: 'Compares normalized performance across multiple numeric axes simultaneously.',
      },
      pivot: {
        title: customTitle || 'Visual Group-By Pivot Table',
        subtitle: 'Aggregates Count, Sum, Avg, Min & Max grouped by any categorical dimension.',
      },
      regression: {
        title: customTitle || 'Linear Regression & R² Scatter Lab',
        subtitle: 'Computes slope, intercept, Pearson r, and R² fit between two numeric columns.',
      },
      sql: {
        title: customTitle || 'Live mazzaroth.db SQL Query',
        subtitle: 'Executes read-only SQL directly against your local SQLite vault.',
      },
      stats: {
        title: customTitle || 'Stats Lab (Outliers & t-Test)',
        subtitle: 'Computes Z-score anomalies and 2-group Welch t-statistic & p-value estimate.',
      },
      pareto: {
        title: customTitle || 'Pareto 80/20 Cumulative Share',
        subtitle: 'Ranks categories by contribution alongside cumulative percentage curve.',
      },
      note: {
        title: customTitle || 'Analyst Narrative Note',
        subtitle: 'Document hypotheses, findings, and caveats right inside your notebook.',
      },
      python: {
        title: customTitle || 'Custom Python / Pandas Cell',
        subtitle: 'Write and execute Python directly against the active reactive DataFrame.',
      },
    };

    const newBlock: NotebookBlock = {
      id: `blk-${Date.now()}`,
      kind,
      title: titles[kind].title,
      subtitle: titles[kind].subtitle,
      metricCol: m1,
      groupCol: g1,
      secondaryCol: kind === 'sankey' ? g2 : m2,
      showCode: kind === 'python',
      customPython: '',
      forecastHorizon: 4,
      whatIfGrowthPct: 10,
    };

    setBlocks((prev) => [...prev, newBlock]);
    notify(`ADDED BLOCK: ${newBlock.title.toUpperCase()}`);
  };

  const [eli10Map, setEli10Map] = useState<Record<string, boolean>>({});

  const explainBlock = (block: NotebookBlock) => {
    const vals = reactiveRows.map((r) => ({
      grp: String(r[block.groupCol] ?? 'Item'),
      val: Number(r[block.metricCol] ?? 0),
    })).filter((x) => Number.isFinite(x.val));
    if (!vals.length) return 'No numeric rows match the current filter yet.';
    const totals: Record<string, number> = {};
    vals.forEach((x) => { totals[x.grp] = (totals[x.grp] || 0) + x.val; });
    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    const top = sorted[0];
    const low = sorted[sorted.length - 1];
    const avg = vals.reduce((a, b) => a + b.val, 0) / vals.length;
    return `Look at "${block.metricCol}" grouped by "${block.groupCol}": ${top[0]} is the biggest (${top[1].toFixed(1)}), while ${low[0]} is the smallest (${low[1].toFixed(1)}). Across all ${vals.length} rows, the average is ${avg.toFixed(1)}.`;
  };

  const updateBlock = (id: string, patch: Partial<NotebookBlock>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    setBlocks(next);
  };

  // Upload real CSV in-browser
  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      let headers: string[] = [];
      let parsedRows: DataRow[] = [];
      let kindBadge = 'CSV';

      if (file.name.toLowerCase().endsWith('.json')) {
        try {
          const rawJson = JSON.parse(text);
          const arr = Array.isArray(rawJson) ? rawJson : Array.isArray(rawJson?.rows) ? rawJson.rows : [];
          if (!arr.length || typeof arr[0] !== 'object') {
            notify('JSON MUST BE AN ARRAY OF OBJECTS');
            return;
          }
          headers = Object.keys(arr[0]);
          parsedRows = arr.slice(0, 5000).map((item: any, idx: number) => {
            const row: DataRow = { id: idx + 1 };
            headers.forEach((h) => {
              const v = item[h];
              row[h] = typeof v === 'number' ? v : v !== '' && !isNaN(Number(v)) && v !== null ? Number(v) : String(v ?? '');
            });
            return row;
          });
          kindBadge = 'JSON';
        } catch {
          notify('INVALID JSON FILE');
          return;
        }
      } else {
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          notify('CSV REQUIRES HEADER + AT LEAST 1 ROW');
          return;
        }
        headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
        parsedRows = lines.slice(1).map((line, idx) => {
          const cells = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          const row: DataRow = { id: idx + 1 };
          headers.forEach((h, i) => {
            const raw = cells[i] ?? '';
            row[h] = raw !== '' && !isNaN(Number(raw)) ? Number(raw) : raw;
          });
          return row;
        });
      }

      const newDs: Dataset = {
        id: `ds-${Date.now()}`,
        name: file.name,
        badge: `${kindBadge} // ${parsedRows.length} ROWS`,
        description: `Local file (${headers.length} columns) ready for automated analysis.`,
        rows: parsedRows,
      };
      setDatasets((prev) => [newDs, ...prev]);
      handleSwitchDataset(newDs);
    };
    reader.readAsText(file);
  };

  // Real browser-native DataFrame / Python-Lite evaluator
  const handleRunPythonCell = (block: NotebookBlock) => {
    const code = (block.customPython || generateDefaultPython(block, activeDataset.name)).trim();
    const out: string[] = [`[Spectra DataFrame Engine // ${reactiveRows.length}×${allCols.length}]`];
    let mutatedRows: DataRow[] | null = null;

    for (const rawLine of code.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || line.startsWith('import ') || line.startsWith('df =')) continue;

      // Computed column: df['new'] = colA (+|-|*|/) colB
      const compMatch = line.match(/^df\[['"]([^'"]+)['"]\]\s*=\s*(?:df\[['"]([^'"]+)['"]\]|([a-zA-Z0-9_]+))\s*([+\-*/])\s*(?:df\[['"]([^'"]+)['"]\]|([a-zA-Z0-9_.]+))/);
      if (compMatch) {
        const target = compMatch[1];
        const aKey = compMatch[2] || compMatch[3];
        const op = compMatch[4];
        const bKey = compMatch[5] || compMatch[6];
        const bNum = Number(bKey);
        mutatedRows = (mutatedRows || activeDataset.rows).map((r) => {
          const av = Number(r[aKey] ?? 0);
          const bv = Number.isFinite(bNum) && !allCols.includes(bKey) ? bNum : Number(r[bKey] ?? 0);
          const val = op === '+' ? av + bv : op === '-' ? av - bv : op === '*' ? av * bv : bv !== 0 ? av / bv : 0;
          return { ...r, [target]: Math.round(val * 1000) / 1000 };
        });
        out.push(`+ Computed column "${target}" = ${aKey} ${op} ${bKey}`);
        continue;
      }

      if (line.includes('df.shape')) out.push(`shape: (${reactiveRows.length}, ${allCols.length})`);
      if (line.includes('df.columns')) out.push(`columns: [${allCols.join(', ')}]`);
      if (line.includes('isnull')) {
        const nulls = allCols.map((c) => `${c}: ${reactiveRows.filter((r) => r[c] === null || r[c] === '').length}`).join(', ');
        out.push(`nulls -> ${nulls}`);
      }
      if (line.includes('.describe()')) {
        numCols.slice(0, 5).forEach((c) => {
          const vs = reactiveRows.map((r) => Number(r[c])).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
          const mean = vs.reduce((a, b) => a + b, 0) / Math.max(1, vs.length);
          out.push(`${c}: count=${vs.length} mean=${mean.toFixed(2)} min=${(vs[0] ?? 0).toFixed(2)} max=${(vs[vs.length - 1] ?? 0).toFixed(2)}`);
        });
      }
      if (line.includes('.corr()')) {
        numCols.slice(0, 4).forEach((a, i) => {
          const rowStr = numCols.slice(0, 4).map((b, j) => (i === j ? '1.00' : pearsonCorrelation(reactiveRows.map((r) => Number(r[a] ?? 0)), reactiveRows.map((r) => Number(r[b] ?? 0))).toFixed(2))).join(' | ');
          out.push(`${a}: ${rowStr}`);
        });
      }
      const grpMatch = line.match(/groupby\(["']([^"']+)["']\)\[["']([^"']+)["']\]\.(sum|mean)\(\)/);
      if (grpMatch) {
        const [, gCol, mCol, fn] = grpMatch;
        const map = new Map<string, number[]>();
        reactiveRows.forEach((r) => {
          const k = String(r[gCol] ?? 'N/A');
          const v = Number(r[mCol]);
          if (Number.isFinite(v)) { if (!map.has(k)) map.set(k, []); map.get(k)!.push(v); }
        });
        Array.from(map.entries()).forEach(([k, vs]) => {
          const s = vs.reduce((a, b) => a + b, 0);
          out.push(`  ${k}: ${(fn === 'mean' ? s / vs.length : s).toFixed(2)}`);
        });
      }
    }

    if (mutatedRows) {
      setDatasets((prev) => prev.map((d) => (d.id === activeDataset.id ? { ...d, rows: mutatedRows! } : d)));
    }
    if (out.length === 1) {
      const nums = reactiveRows.map((r) => Number(r[block.metricCol])).filter((v) => Number.isFinite(v));
      const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
      out.push(`Target "${block.metricCol}": mean=${mean.toFixed(2)}, min=${(nums.length ? Math.min(...nums) : 0).toFixed(2)}, max=${(nums.length ? Math.max(...nums) : 0).toFixed(2)}`);
    }
    updateBlock(block.id, { pythonOutput: out.join('\n') });
    notify(mutatedRows ? 'DATAFRAME MUTATED & EXECUTED ✓' : 'PYTHON CELL EXECUTED ✓');
  };

  // One-click suggested questions tailored to the active dataset
  const suggestedInsights = useMemo(() => {
    const m = numCols[0] || 'metric';
    const g = strCols[0] || 'group';
    const g2 = strCols[1] || g;
    return [
      {
        label: `Why did ${m} change across ${g}?`,
        kind: 'waterfall' as BlockKind,
        icon: <BarChart3 className="w-3.5 h-3.5 text-[#F3C64F]" />,
      },
      {
        label: `Compare ${m} spread by ${g}`,
        kind: 'distribution' as BlockKind,
        icon: <Activity className="w-3.5 h-3.5 text-[#4ECDC4]" />,
      },
      {
        label: `Forecast ${m} + What-If Shock`,
        kind: 'forecast' as BlockKind,
        icon: <TrendingUp className="w-3.5 h-3.5 text-[#F3C64F]" />,
      },
      {
        label: `Flow: ${g} → ${g2} (${m})`,
        kind: 'sankey' as BlockKind,
        icon: <GitBranch className="w-3.5 h-3.5 text-[#4ECDC4]" />,
      },
      {
        label: `Find hidden correlations`,
        kind: 'correlation' as BlockKind,
        icon: <Grid className="w-3.5 h-3.5 text-[#E87A90]" />,
      },
      {
        label: `Treemap share by ${g}`,
        kind: 'treemap' as BlockKind,
        icon: <Layers className="w-3.5 h-3.5 text-[#F3C64F]" />,
      },
      {
        label: `Multi-metric Radar across ${g}`,
        kind: 'radar' as BlockKind,
        icon: <Sliders className="w-3.5 h-3.5 text-[#4ECDC4]" />,
      },
      {
        label: `Query mazzaroth.db (Live SQL)`,
        kind: 'sql' as BlockKind,
        icon: <Terminal className="w-3.5 h-3.5 text-[#F3C64F]" />,
      },
    ];
  }, [numCols, strCols]);

  // Distinct values for top reactive filter dropdown
  const filterOptions = useMemo(() => {
    if (globalFilterCol === 'ALL') return [];
    return Array.from(new Set(activeDataset.rows.map((r) => String(r[globalFilterCol]))));
  }, [activeDataset, globalFilterCol]);

  return (
    <div style={{ backgroundColor: 'var(--mz-bg)', color: 'var(--mz-ink)', filter: isCream ? 'invert(0.92) hue-rotate(180deg)' : undefined }} className="flex-1 min-h-0 overflow-y-auto font-sans antialiased selection:bg-[#F3C64F] selection:text-[#0D0A12]">
      {/* Architectural Grid Texture */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #8A7CA8 1px, transparent 1px), linear-gradient(to bottom, #8A7CA8 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-[#16121F] text-[#F3C64F] px-4 py-2.5 border border-[#F3C64F] shadow-2xl text-xs font-mono uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* ======================================================================
          TOP SLIM REACTIVE NOTEBOOK BAR
      ====================================================================== */}
      <header className="sticky top-0 z-30 bg-[#120E1A]/95 backdrop-blur-xs border-b border-[#262035] px-4 sm:px-8 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-[#F3C64F] text-[#0D0A12] flex items-center justify-center font-mono font-bold">
              <Layers className="w-4 h-4 stroke-[2.4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm tracking-[0.18em] uppercase text-[#F3C64F]">
                  SPECTRA // REACTIVE NOTEBOOK
                </span>
                <span className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono uppercase bg-[#1C1728] text-[#4ECDC4] border border-[#4ECDC4]/40">
                  ZERO-BOILERPLATE + PYTHON
                </span>
              </div>
              <p className="text-[10px] font-mono text-[#8F87A3] uppercase tracking-widest">
                DROP DATA → CLICK INSIGHTS → TWEAK SLIDERS → PEEK PYTHON
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json,.tsv,.jsonl"
              onChange={handleCsvUpload}
              className="hidden"
            />
            <input
              ref={mznbInputRef}
              type="file"
              accept=".mznb,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const rd = new FileReader();
                rd.onload = () => {
                  try {
                    const nb = JSON.parse(String(rd.result || '{}'));
                    if (Array.isArray(nb.blocks)) setBlocks(nb.blocks);
                    if (Array.isArray(nb.datasets) && nb.datasets.length) setDatasets(nb.datasets);
                    notify('LOADED .MZNB NOTEBOOK ✓');
                  } catch { notify('INVALID .MZNB FILE'); }
                };
                rd.readAsText(f);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 bg-[#1A1526] hover:bg-[#231D33] text-[#E6E2F0] border border-[#38304D] hover:border-[#F3C64F] text-[11px] font-mono uppercase tracking-wider flex items-center gap-2 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-[#F3C64F]" />
              <span>Drop CSV/TSV/JSON</span>
            </button>
            <button
              onClick={() => {
                const url = URL.createObjectURL(new Blob([JSON.stringify({ blocks, datasets }, null, 2)], { type: 'application/json' }));
                const a = document.createElement('a'); a.href = url; a.download = `spectra-notebook-${Date.now()}.mznb`; a.click(); URL.revokeObjectURL(url);
                notify('SAVED .MZNB NOTEBOOK ✓');
              }}
              className="px-2.5 py-2 bg-[#1A1526] hover:bg-[#231D33] text-[#E6E2F0] border border-[#38304D] text-[10px] font-mono uppercase"
            >
              Save .mznb
            </button>
            <button
              onClick={() => mznbInputRef.current?.click()}
              className="px-2.5 py-2 bg-[#1A1526] hover:bg-[#231D33] text-[#E6E2F0] border border-[#38304D] text-[10px] font-mono uppercase"
            >
              Load .mznb
            </button>
            <button
              onClick={() => {
                if (!reactiveRows.length) return;
                const cols = Object.keys(reactiveRows[0]).filter((c) => c !== 'id');
                const csv = [cols.join(','), ...reactiveRows.map((r) => cols.map((c) => JSON.stringify(r[c] ?? '')).join(','))].join('\n');
                const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
                const a = document.createElement('a');
                a.href = url;
                a.download = `${activeDataset.name.replace(/\.[^.]+$/, '')}-slice.csv`;
                a.click();
                URL.revokeObjectURL(url);
                notify('EXPORTED CSV SLICE ✓');
              }}
              className="px-3 py-2 bg-[#1A1526] hover:bg-[#231D33] text-[#58C4B6] border border-[#38304D] hover:border-[#58C4B6] text-[11px] font-mono uppercase tracking-wider transition-colors"
            >
              Export CSV
            </button>

            <button
              onClick={() => handleAddBlock('python')}
              className="px-3 py-2 bg-[#F3C64F] hover:bg-[#f7d26e] text-[#0D0A12] font-bold text-[11px] font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>+ Python Cell</span>
            </button>
          </div>
        </div>
      </header>

      {/* ======================================================================
          CENTERED LINEAR REACTIVE CANVAS (Effortless Flow)
      ====================================================================== */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* --------------------------------------------------------------------
            STEP 1: DATA SOURCE & REACTIVE CASCADE FILTER CARD
        -------------------------------------------------------------------- */}
        <section className="bg-[#15111E] border border-[#2D263E] p-5 space-y-4 relative">
          <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#F3C64F]" />
          <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-[#F3C64F]" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#262035]">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#F3C64F]">
                // 01. ACTIVE DATA SOURCE (CHANGES CASCADE AUTOMATICALLY TO ALL BLOCKS)
              </span>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {datasets.map((ds) => {
                  const active = ds.id === activeDataset.id;
                  return (
                    <button
                      key={ds.id}
                      onClick={() => handleSwitchDataset(ds)}
                      className={`px-3 py-2 border text-left transition-all flex items-center gap-2.5 ${
                        active
                          ? 'bg-[#1F192E] border-[#F3C64F] text-white'
                          : 'bg-[#100D17] border-[#2D263E] text-[#8F87A3] hover:border-[#493E63]'
                      }`}
                    >
                      <FileSpreadsheet
                        className={`w-4 h-4 ${active ? 'text-[#F3C64F]' : 'text-[#6B6280]'}`}
                      />
                      <div>
                        <span className="text-xs font-mono font-bold block">{ds.name}</span>
                        <span className="text-[9px] font-mono text-[#7A7191]">{ds.badge}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Global Reactive Slice Controls */}
            <div className="flex flex-wrap items-center gap-2 bg-[#0D0A12] p-2.5 border border-[#262035]">
              <span className="text-[10px] font-mono uppercase text-[#4ECDC4] px-1">
                SLICE DATA:
              </span>
              <select
                value={globalFilterCol}
                onChange={(e) => {
                  setGlobalFilterCol(e.target.value);
                  setGlobalFilterVal('ALL');
                }}
                className="bg-[#15111E] border border-[#2D263E] text-xs font-mono text-[#E6E2F0] px-2 py-1 focus:outline-none focus:border-[#F3C64F]"
              >
                <option value="ALL">All Columns</option>
                {strCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {globalFilterCol !== 'ALL' && (
                <select
                  value={globalFilterVal}
                  onChange={(e) => setGlobalFilterVal(e.target.value)}
                  className="bg-[#15111E] border border-[#F3C64F] text-xs font-mono text-[#F3C64F] px-2 py-1 focus:outline-none"
                >
                  <option value="ALL">All ({activeDataset.rows.length})</option>
                  {filterOptions.map((val) => (
                    <option key={val} value={val}>
                      {val}
                    </option>
                  ))}
                </select>
              )}

              <button
                onClick={() => setShowDataPreview((v) => !v)}
                className="px-2.5 py-1 bg-[#1A1526] hover:bg-[#231D33] border border-[#2D263E] text-[10px] font-mono uppercase text-[#C8C2D6]"
              >
                {showDataPreview ? 'Hide Table' : `Peek Table (${reactiveRows.length})`}
              </button>
              <button
                onClick={() => setShowProfiler((v) => !v)}
                className={`px-2.5 py-1 border text-[10px] font-mono uppercase ${showProfiler ? 'border-[#F3C64F] bg-[#F3C64F]/15 text-[#F3C64F]' : 'bg-[#1A1526] border-[#2D263E] text-[#C8C2D6]'}`}
              >
                Profile Cols
              </button>
              <select
                value={sortCol}
                onChange={(e) => setSortCol(e.target.value)}
                className="bg-[#15111E] border border-[#2D263E] text-[10px] font-mono text-[#E6E2F0] px-1.5 py-1"
              >
                <option value="NONE">Sort: None</option>
                {allCols.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {sortCol !== 'NONE' && (
                <button onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))} className="px-2 py-1 border border-[#2D263E] text-[10px] font-mono text-[#F3C64F]">
                  {sortDir === 'asc' ? '↑' : '↓'}
                </button>
              )}
              <button
                onClick={() => {
                  const means: Record<string, number> = {};
                  numCols.forEach((c) => {
                    const vs = activeDataset.rows.map((r) => r[c]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
                    means[c] = vs.length ? Math.round((vs.reduce((a, b) => a + b, 0) / vs.length) * 100) / 100 : 0;
                  });
                  const filled = activeDataset.rows.map((r) => {
                    const n: DataRow = { ...r };
                    numCols.forEach((c) => { if (n[c] === null || n[c] === '' || n[c] === undefined) n[c] = means[c]; });
                    return n;
                  });
                  setDatasets((prev) => prev.map((d) => (d.id === activeDataset.id ? { ...d, rows: filled } : d)));
                  notify('FILLED NUMERIC NULLS WITH COLUMN MEAN ✓');
                }}
                className="px-2.5 py-1 bg-[#1A1526] hover:bg-[#231D33] border border-[#2D263E] text-[10px] font-mono uppercase text-[#C8C2D6]"
              >
                Fill Nulls
              </button>
              <button
                onClick={() => {
                  const seen = new Set<string>();
                  const cleaned: DataRow[] = [];
                  for (const r of activeDataset.rows) {
                    const next: DataRow = { id: r.id };
                    for (const [k, v] of Object.entries(r)) {
                      if (k === 'id') continue;
                      if (typeof v === 'string') {
                        const t = v.trim();
                        next[k] = t !== '' && !Number.isNaN(Number(t)) ? Number(t) : t;
                      } else {
                        next[k] = v;
                      }
                    }
                    const sig = JSON.stringify({ ...next, id: 0 });
                    if (!seen.has(sig)) {
                      seen.add(sig);
                      cleaned.push(next);
                    }
                  }
                  const removed = activeDataset.rows.length - cleaned.length;
                  setDatasets((prev) => prev.map((d) => (d.id === activeDataset.id ? { ...d, rows: cleaned } : d)));
                  notify(`CLEANED: TRIMMED & REMOVED ${removed} DUPLICATE ROW(S)`);
                }}
                title="Trim whitespace, coerce numbers & drop duplicate rows"
                className="px-2.5 py-1 bg-[#1A1526] hover:bg-[#231D33] border border-[#2D263E] hover:border-[#4ECDC4] text-[10px] font-mono uppercase text-[#4ECDC4]"
              >
                Trim & Dedupe
              </button>
            </div>
          </div>

          {/* Column Profiler Drawer */}
          {showProfiler && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2 border border-[#262035] bg-[#0D0A12] font-mono text-[10px]">
              {allCols.map((col) => {
                const isNum = numCols.includes(col);
                const vals = reactiveRows.map((r) => r[col]);
                const nulls = vals.filter((v) => v === null || v === '' || v === undefined).length;
                const uniq = new Set(vals.map(String)).size;
                const nums = vals.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
                const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
                return (
                  <div key={col} className="p-2 border border-[#262035] bg-[#15111E] space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#F3C64F] truncate">{col}</span>
                      <span className="text-[9px] px-1 border border-[#2D263E] text-[#4ECDC4]">{isNum ? 'NUM' : 'STR'}</span>
                    </div>
                    <div className="text-[#8F87A3]">Nulls: {nulls} · Uniq: {uniq}</div>
                    {isNum && nums.length > 0 && (
                      <div className="text-[#C8C2D6]">μ={mean.toFixed(1)} · [{nums[0]}..{nums[nums.length - 1]}]</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Collapsible Raw Data Table Peek */}
          {showDataPreview && (
            <div className="overflow-x-auto max-h-48 border border-[#262035] bg-[#0D0A12]">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead className="bg-[#1A1526] sticky top-0 border-b border-[#2D263E] text-[#F3C64F]">
                  <tr>
                    {allCols.map((col) => (
                      <th key={col} className="p-2 border-r border-[#262035]">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {reactiveRows.slice(0, 8).map((row) => (
                    <tr key={row.id} className="border-b border-[#1D1829]">
                      {allCols.map((col) => (
                        <td key={col} className="p-2 border-r border-[#1D1829] text-[#C8C2D6]">
                          {String(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* One-Click Suggested Insights Strip */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-[#8F87A3]">
              <Wand2 className="w-3.5 h-3.5 text-[#F3C64F]" />
              <span>AUTO-SUGGESTED ANALYSES (CLICK ANY QUESTION TO ADD A LIVE BLOCK):</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestedInsights.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAddBlock(item.kind, item.label)}
                  className="px-3 py-1.5 bg-[#100D17] hover:bg-[#1E182B] border border-[#2D263E] hover:border-[#F3C64F] text-xs font-mono text-[#E6E2F0] flex items-center gap-2 transition-all"
                >
                  {item.icon}
                  <span>{item.label}</span>
                  <Plus className="w-3 h-3 text-[#6B6280]" />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* --------------------------------------------------------------------
            STEP 2: STACKED REACTIVE VISUALIZATION & PYTHON BLOCKS
        -------------------------------------------------------------------- */}
        <div className="space-y-5">
          {blocks.map((block, index) => {
            const pythonCode =
              block.customPython || generateDefaultPython(block, activeDataset.name);

            return (
              <article
                key={block.id}
                className="bg-[#15111E] border border-[#2D263E] hover:border-[#453B5E] transition-colors relative"
              >
                {/* Corner Crosshairs */}
                <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#F3C64F]/70" />
                <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#F3C64F]/70" />

                {/* Block Header Bar */}
                <div className="px-5 py-3.5 border-b border-[#262035] flex flex-wrap items-center justify-between gap-3 bg-[#181322]">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-[#0D0A12] border border-[#2D263E] text-[#F3C64F]">
                        CELL 0{index + 1} // {block.kind.toUpperCase()}
                      </span>
                      <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wide">
                        {block.title}
                      </h2>
                    </div>
                    <p className="text-xs text-[#8F87A3] mt-0.5">{block.subtitle}</p>
                  </div>

                  {/* Block Controls: Variable Pickers + Peek Python Toggle + Reorder */}
                  <div className="flex flex-wrap items-center gap-2">
                    {block.kind !== 'correlation' && block.kind !== 'python' && (
                      <>
                        <select
                          value={block.metricCol}
                          onChange={(e) => updateBlock(block.id, { metricCol: e.target.value })}
                          title="Primary Metric"
                          className="bg-[#0D0A12] border border-[#2D263E] text-[#F3C64F] text-[11px] font-mono px-2 py-1 focus:outline-none focus:border-[#F3C64F]"
                        >
                          {numCols.map((c) => (
                            <option key={c} value={c}>
                              Metric: {c}
                            </option>
                          ))}
                        </select>

                        <select
                          value={block.groupCol}
                          onChange={(e) => updateBlock(block.id, { groupCol: e.target.value })}
                          title="Group Dimension"
                          className="bg-[#0D0A12] border border-[#2D263E] text-[#E6E2F0] text-[11px] font-mono px-2 py-1 focus:outline-none focus:border-[#F3C64F]"
                        >
                          {allCols.map((c) => (
                            <option key={c} value={c}>
                              By: {c}
                            </option>
                          ))}
                        </select>

                        {(block.kind === 'sankey' || block.kind === 'regression') && (
                          <select
                            value={block.secondaryCol}
                            onChange={(e) =>
                              updateBlock(block.id, { secondaryCol: e.target.value })
                            }
                            title={block.kind === 'regression' ? 'X Axis Numeric Column' : 'Target Flow Dimension'}
                            className="bg-[#0D0A12] border border-[#2D263E] text-[#4ECDC4] text-[11px] font-mono px-2 py-1 focus:outline-none focus:border-[#F3C64F]"
                          >
                            {allCols.map((c) => (
                              <option key={c} value={c}>
                                To: {c}
                              </option>
                            ))}
                          </select>
                        )}
                      </>
                    )}

                    {/* 1-Click Explain Like I'm 10 */}
                    <button
                      onClick={() => setEli10Map((p) => ({ ...p, [block.id]: !p[block.id] }))}
                      className={`px-2 py-1 text-[10px] font-mono uppercase border transition-colors ${
                        eli10Map[block.id]
                          ? 'bg-[#F3C64F]/20 border-[#F3C64F] text-[#F3C64F]'
                          : 'bg-[#0D0A12] border-[#2D263E] text-[#9D95B0] hover:text-white'
                      }`}
                    >
                      ELI10
                    </button>

                    {/* Peek Under the Hood: Python Toggle */}
                    <button
                      onClick={() => updateBlock(block.id, { showCode: !block.showCode })}
                      className={`px-2.5 py-1 text-[10px] font-mono uppercase border flex items-center gap-1.5 transition-colors ${
                        block.showCode
                          ? 'bg-[#4ECDC4]/15 border-[#4ECDC4] text-[#4ECDC4]'
                          : 'bg-[#0D0A12] border-[#2D263E] text-[#9D95B0] hover:text-white'
                      }`}
                    >
                      <Code2 className="w-3 h-3" />
                      <span>{block.showCode ? 'Hide Python' : '</> Python'}</span>
                    </button>

                    {/* Reorder & Delete */}
                    <div className="flex items-center border border-[#2D263E] bg-[#0D0A12]">
                      <button
                        onClick={() => moveBlock(index, -1)}
                        disabled={index === 0}
                        className="p-1 text-[#8F87A3] hover:text-white disabled:opacity-30"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => moveBlock(index, 1)}
                        disabled={index === blocks.length - 1}
                        className="p-1 text-[#8F87A3] hover:text-white disabled:opacity-30"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() =>
                          setBlocks((prev) => prev.filter((b) => b.id !== block.id))
                        }
                        className="p-1 text-[#8F87A3] hover:text-[#E87A90] border-l border-[#2D263E]"
                        title="Remove Block"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {eli10Map[block.id] && (() => {
                  const summary = explainBlock(block);
                  return (
                    <div className="px-4 py-2.5 bg-[#0D0A12] border-b border-[#2D263E] text-xs text-[#E6E2F0] flex items-center justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <span className="font-mono text-[10px] font-bold text-[#F3C64F] shrink-0 mt-0.5">ELI10:</span>
                        <span>{summary}</span>
                      </div>
                      <TtsReadButton text={summary} label="SPEAK" className="shrink-0" />
                    </div>
                  );
                })()}

                {/* ============================================================
                    VISUALIZATION ENGINE (5 Beyond-Excel Chart Types)
                ============================================================ */}
                {block.kind !== 'python' && (
                  <div className="p-5">
                    {/* 1. WATERFALL DRIVER CHART */}
                    {block.kind === 'waterfall' && (() => {
                      const groups: Record<string, number> = {};
                      reactiveRows.forEach((r) => {
                        const k = String(r[block.groupCol] ?? 'Other');
                        const v = typeof r[block.metricCol] === 'number' ? Number(r[block.metricCol]) : 0;
                        groups[k] = (groups[k] || 0) + v;
                      });
                      const entries = Object.entries(groups);
                      const total = entries.reduce((s, [, v]) => s + v, 0);
                      let cumulative = 0;

                      return (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between text-xs font-mono text-[#9D95B0]">
                            <span>
                              DRIVER BREAKDOWN: <strong className="text-white">{block.metricCol.toUpperCase()}</strong> SUM ={' '}
                              <strong className="text-[#F3C64F]">{total.toFixed(1)}</strong>
                            </span>
                            <span className="text-[#4ECDC4]">
                              TOP DRIVER: {entries.sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A'}
                            </span>
                          </div>
                          <svg viewBox="0 0 760 220" className="w-full h-56 bg-[#0D0A12] border border-[#262035]">
                            {entries.map(([label, val], i) => {
                              const barW = Math.min(72, 500 / Math.max(entries.length + 1, 1));
                              const x = 60 + i * (620 / Math.max(entries.length + 1, 1));
                              const startPct = total > 0 ? cumulative / total : 0;
                              const heightPct = total > 0 ? val / total : 0;
                              cumulative += val;

                              const barH = Math.max(8, heightPct * 150);
                              const y = 175 - (startPct * 150 + barH);

                              return (
                                <g key={label}>
                                  <rect
                                    x={x}
                                    y={y}
                                    width={barW}
                                    height={barH}
                                    fill={i % 2 === 0 ? '#F3C64F' : '#4ECDC4'}
                                    opacity="0.9"
                                  />
                                  <text
                                    x={x + barW / 2}
                                    y={y - 6}
                                    textAnchor="middle"
                                    fill="#E6E2F0"
                                    fontSize="10"
                                    fontFamily="monospace"
                                  >
                                    +{val.toFixed(0)}
                                  </text>
                                  <text
                                    x={x + barW / 2}
                                    y={198}
                                    textAnchor="middle"
                                    fill="#8F87A3"
                                    fontSize="10"
                                    fontFamily="monospace"
                                  >
                                    {label}
                                  </text>
                                </g>
                              );
                            })}
                            {/* Final Total Bar */}
                            {entries.length > 0 && (() => {
                              const x = 60 + entries.length * (620 / (entries.length + 1));
                              const barW = Math.min(72, 500 / (entries.length + 1));
                              return (
                                <g>
                                  <rect x={x} y={25} width={barW} height={150} fill="#8A7CA8" opacity="0.45" stroke="#F3C64F" />
                                  <text x={x + barW / 2} y={18} textAnchor="middle" fill="#F3C64F" fontSize="10" fontFamily="monospace" fontWeight="bold">
                                    TOTAL {total.toFixed(0)}
                                  </text>
                                  <text x={x + barW / 2} y={198} textAnchor="middle" fill="#F3C64F" fontSize="10" fontFamily="monospace">
                                    TOTAL
                                  </text>
                                </g>
                              );
                            })()}
                          </svg>
                        </div>
                      );
                    })()}

                    {/* 2. VIOLIN + BOX + JITTER DISTRIBUTION PLOT */}
                    {block.kind === 'distribution' && (() => {
                      const grouped: Record<string, number[]> = {};
                      reactiveRows.forEach((r) => {
                        const k = String(r[block.groupCol] ?? 'Other');
                        const v = r[block.metricCol];
                        if (typeof v === 'number') {
                          if (!grouped[k]) grouped[k] = [];
                          grouped[k].push(v);
                        }
                      });
                      const allNums = Object.values(grouped).flat();
                      const minVal = allNums.length ? Math.min(...allNums) : 0;
                      const maxVal = allNums.length ? Math.max(...allNums) : 100;
                      const span = maxVal - minVal || 1;
                      const groups = Object.entries(grouped);

                      return (
                        <svg viewBox="0 0 760 230" className="w-full h-56 bg-[#0D0A12] border border-[#262035]">
                          {groups.map(([label, vals], idx) => {
                            const sorted = [...vals].sort((a, b) => a - b);
                            const q1 = sorted[Math.floor(sorted.length * 0.25)] ?? sorted[0];
                            const med = sorted[Math.floor(sorted.length * 0.5)] ?? sorted[0];
                            const q3 = sorted[Math.floor(sorted.length * 0.75)] ?? sorted[sorted.length - 1];
                            const cx = 110 + idx * (580 / Math.max(groups.length, 1));

                            const mapY = (v: number) => 185 - ((v - minVal) / span) * 145;
                            const yMin = mapY(sorted[0]);
                            const yMax = mapY(sorted[sorted.length - 1]);
                            const yQ1 = mapY(q1);
                            const yQ3 = mapY(q3);
                            const yMed = mapY(med);

                            return (
                              <g key={label}>
                                {/* Violin Density Envelope */}
                                <path
                                  d={`M ${cx} ${yMax} Q ${cx + 34} ${yMed} ${cx} ${yMin} Q ${cx - 34} ${yMed} ${cx} ${yMax} Z`}
                                  fill="#4ECDC4"
                                  fillOpacity="0.18"
                                  stroke="#4ECDC4"
                                  strokeWidth="1.2"
                                />
                                {/* IQR Box */}
                                <rect
                                  x={cx - 8}
                                  y={yQ3}
                                  width="16"
                                  height={Math.max(4, yQ1 - yQ3)}
                                  fill="#15111E"
                                  stroke="#F3C64F"
                                  strokeWidth="1.5"
                                />
                                {/* Median Line */}
                                <line x1={cx - 10} y1={yMed} x2={cx + 10} y2={yMed} stroke="#F3C64F" strokeWidth="2.5" />
                                {/* Raw Jittered Points */}
                                {vals.map((v, pIdx) => (
                                  <circle
                                    key={pIdx}
                                    cx={cx + ((pIdx % 3) - 1) * 7}
                                    cy={mapY(v)}
                                    r="3"
                                    fill="#E6E2F0"
                                  />
                                ))}
                                <text x={cx} y="210" textAnchor="middle" fill="#9D95B0" fontSize="10" fontFamily="monospace">
                                  {label} (med {med.toFixed(1)})
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      );
                    })()}

                    {/* 3. PREDICTIVE FORECAST + INTERACTIVE WHAT-IF SIMULATOR */}
                    {block.kind === 'forecast' && (() => {
                      const series = reactiveRows
                        .map((r, idx) => ({
                          label: String(r[block.groupCol] ?? `T${idx + 1}`),
                          val: typeof r[block.metricCol] === 'number' ? Number(r[block.metricCol]) : null,
                        }))
                        .filter((d): d is { label: string; val: number } => d.val !== null);

                      const n = series.length;
                      const xs = series.map((_, i) => i);
                      const ys = series.map((s) => s.val);
                      const meanX = xs.reduce((a, b) => a + b, 0) / (n || 1);
                      const meanY = ys.reduce((a, b) => a + b, 0) / (n || 1);
                      const num = xs.reduce((s, x, i) => s + (x - meanX) * (ys[i] - meanY), 0);
                      const den = xs.reduce((s, x) => s + Math.pow(x - meanX, 2), 0) || 1;
                      const slope = num / den;
                      const intercept = meanY - slope * meanX;

                      const shockMultiplier = 1 + block.whatIfGrowthPct / 100;
                      const forecastPts = Array.from({ length: block.forecastHorizon }, (_, idx) => {
                        const step = n + idx;
                        const basePred = slope * step + intercept;
                        const shocked = Math.max(0, basePred * shockMultiplier);
                        const spread = Math.abs(shocked) * (0.08 + idx * 0.04);
                        return {
                          label: `+F${idx + 1}`,
                          val: shocked,
                          upper: shocked + spread,
                          lower: Math.max(0, shocked - spread),
                        };
                      });

                      const allVals = [
                        ...ys,
                        ...forecastPts.map((f) => f.upper),
                        ...forecastPts.map((f) => f.lower),
                      ];
                      const minV = Math.min(...allVals, 0);
                      const maxV = Math.max(...allVals, 1);
                      const spanV = maxV - minV || 1;
                      const totalPts = series.length + forecastPts.length;

                      const mapX = (i: number) => 55 + (i / Math.max(totalPts - 1, 1)) * 650;
                      const mapY = (v: number) => 190 - ((v - minV) / spanV) * 155;

                      const histCoords = series.map((s, i) => ({ x: mapX(i), y: mapY(s.val), label: s.label, val: s.val }));
                      const foreCoords = forecastPts.map((f, idx) => ({
                        x: mapX(series.length + idx),
                        y: mapY(f.val),
                        yUp: mapY(f.upper),
                        yLow: mapY(f.lower),
                        label: f.label,
                        val: f.val,
                      }));

                      return (
                        <div className="space-y-4">
                          {/* Interactive What-If Control Sliders */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#100D17] p-3 border border-[#262035]">
                            <div>
                              <div className="flex justify-between text-[11px] font-mono mb-1">
                                <span className="text-[#8F87A3]">WHAT-IF SHOCK MULTIPLIER:</span>
                                <span className="text-[#F3C64F] font-bold">
                                  {block.whatIfGrowthPct >= 0 ? `+${block.whatIfGrowthPct}%` : `${block.whatIfGrowthPct}%`}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-30}
                                max={50}
                                value={block.whatIfGrowthPct}
                                onChange={(e) =>
                                  updateBlock(block.id, { whatIfGrowthPct: Number(e.target.value) })
                                }
                                className="w-full accent-[#F3C64F]"
                              />
                            </div>

                            <div>
                              <div className="flex justify-between text-[11px] font-mono mb-1">
                                <span className="text-[#8F87A3]">FORECAST HORIZON:</span>
                                <span className="text-[#4ECDC4] font-bold">{block.forecastHorizon} STEPS</span>
                              </div>
                              <input
                                type="range"
                                min={2}
                                max={8}
                                value={block.forecastHorizon}
                                onChange={(e) =>
                                  updateBlock(block.id, { forecastHorizon: Number(e.target.value) })
                                }
                                className="w-full accent-[#4ECDC4]"
                              />
                            </div>
                          </div>

                          <svg viewBox="0 0 760 225" className="w-full h-56 bg-[#0D0A12] border border-[#262035]">
                            {/* Historical Line */}
                            {histCoords.length > 1 && (
                              <polyline
                                fill="none"
                                stroke="#E6E2F0"
                                strokeWidth="2"
                                points={histCoords.map((c) => `${c.x},${c.y}`).join(' ')}
                              />
                            )}
                            {histCoords.map((c, idx) => (
                              <circle key={idx} cx={c.x} cy={c.y} r="3.5" fill="#E6E2F0" />
                            ))}

                            {/* Forecast Confidence Fan */}
                            {histCoords.length > 0 && foreCoords.length > 0 && (() => {
                              const lastHist = histCoords[histCoords.length - 1];
                              const upperPath = [
                                `${lastHist.x},${lastHist.y}`,
                                ...foreCoords.map((f) => `${f.x},${f.yUp}`),
                              ];
                              const lowerPath = [...foreCoords]
                                .reverse()
                                .map((f) => `${f.x},${f.yLow}`);
                              return (
                                <>
                                  <polygon
                                    points={[...upperPath, ...lowerPath].join(' ')}
                                    fill="#F3C64F"
                                    fillOpacity="0.16"
                                  />
                                  <polyline
                                    fill="none"
                                    stroke="#F3C64F"
                                    strokeWidth="2.5"
                                    strokeDasharray="5 4"
                                    points={[
                                      `${lastHist.x},${lastHist.y}`,
                                      ...foreCoords.map((f) => `${f.x},${f.y}`),
                                    ].join(' ')}
                                  />
                                </>
                              );
                            })()}

                            {foreCoords.map((f, idx) => (
                              <g key={idx}>
                                <rect x={f.x - 4} y={f.y - 4} width="8" height="8" fill="#F3C64F" />
                                <text x={f.x} y={f.y - 10} textAnchor="middle" fill="#F3C64F" fontSize="9" fontFamily="monospace">
                                  {f.val.toFixed(0)}
                                </text>
                                <text x={f.x} y={212} textAnchor="middle" fill="#F3C64F" fontSize="9" fontFamily="monospace">
                                  {f.label}
                                </text>
                              </g>
                            ))}
                          </svg>
                        </div>
                      );
                    })()}

                    {/* 4. SANKEY MULTI-STAGE FLOW DIAGRAM */}
                    {block.kind === 'sankey' && (() => {
                      const leftTotals: Record<string, number> = {};
                      const rightTotals: Record<string, number> = {};
                      const pairTotals: Record<string, number> = {};

                      reactiveRows.forEach((r) => {
                        const l = String(r[block.groupCol] ?? 'A');
                        const rt = String(r[block.secondaryCol] ?? 'B');
                        const val = typeof r[block.metricCol] === 'number' ? Number(r[block.metricCol]) : 1;
                        leftTotals[l] = (leftTotals[l] || 0) + val;
                        rightTotals[rt] = (rightTotals[rt] || 0) + val;
                        const key = `${l}|||${rt}`;
                        pairTotals[key] = (pairTotals[key] || 0) + val;
                      });

                      const leftKeys = Object.keys(leftTotals);
                      const rightKeys = Object.keys(rightTotals);
                      const grandTotal = Object.values(leftTotals).reduce((a, b) => a + b, 0) || 1;

                      return (
                        <svg viewBox="0 0 760 220" className="w-full h-56 bg-[#0D0A12] border border-[#262035]">
                          {(() => {
                            const leftPos: Record<string, number> = {};
                            const rightPos: Record<string, number> = {};

                            leftKeys.forEach((k, i) => {
                              leftPos[k] = 30 + (i / Math.max(leftKeys.length - 1, 1)) * 150;
                            });
                            rightKeys.forEach((k, i) => {
                              rightPos[k] = 30 + (i / Math.max(rightKeys.length - 1, 1)) * 150;
                            });

                            return (
                              <>
                                {/* Curved Flow Ribbons */}
                                {Object.entries(pairTotals).map(([pair, val]) => {
                                  const [l, rt] = pair.split('|||');
                                  const y1 = leftPos[l] ?? 100;
                                  const y2 = rightPos[rt] ?? 100;
                                  const strokeW = Math.max(2, (val / grandTotal) * 38);
                                  return (
                                    <path
                                      key={pair}
                                      d={`M 150 ${y1} C 360 ${y1}, 400 ${y2}, 610 ${y2}`}
                                      fill="none"
                                      stroke="#F3C64F"
                                      strokeOpacity="0.32"
                                      strokeWidth={strokeW}
                                    />
                                  );
                                })}

                                {/* Left Source Nodes */}
                                {leftKeys.map((k) => (
                                  <g key={k}>
                                    <rect x="132" y={(leftPos[k] ?? 100) - 10} width="18" height="20" fill="#F3C64F" />
                                    <text x="124" y={(leftPos[k] ?? 100) + 4} textAnchor="end" fill="#E6E2F0" fontSize="10" fontFamily="monospace">
                                      {k} ({leftTotals[k].toFixed(0)})
                                    </text>
                                  </g>
                                ))}

                                {/* Right Target Nodes */}
                                {rightKeys.map((k) => (
                                  <g key={k}>
                                    <rect x="610" y={(rightPos[k] ?? 100) - 10} width="18" height="20" fill="#4ECDC4" />
                                    <text x="636" y={(rightPos[k] ?? 100) + 4} textAnchor="start" fill="#4ECDC4" fontSize="10" fontFamily="monospace">
                                      {k} ({rightTotals[k].toFixed(0)})
                                    </text>
                                  </g>
                                ))}
                              </>
                            );
                          })()}
                        </svg>
                      );
                    })()}

                    {/* 5. PEARSON CORRELATION HEATMAP */}
                    {block.kind === 'correlation' && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-center font-mono text-xs border-collapse">
                          <thead>
                            <tr>
                              <th className="p-2 text-left text-[#8F87A3] border border-[#262035]">
                                PEARSON R
                              </th>
                              {numCols.map((c) => (
                                <th key={c} className="p-2 text-[#F3C64F] border border-[#262035]">
                                  {c}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {numCols.map((rowCol) => (
                              <tr key={rowCol}>
                                <td className="p-2 text-left font-bold text-[#E6E2F0] border border-[#262035] bg-[#100D17]">
                                  {rowCol}
                                </td>
                                {numCols.map((colCol) => {
                                  const xs = reactiveRows.map((r) => Number(r[rowCol] ?? 0));
                                  const ys = reactiveRows.map((r) => Number(r[colCol] ?? 0));
                                  const rVal = pearsonCorrelation(xs, ys);
                                  const abs = Math.abs(rVal);
                                  const bg =
                                    rowCol === colCol
                                      ? 'rgba(243, 198, 79, 0.28)'
                                      : rVal >= 0
                                      ? `rgba(78, 205, 196, ${abs * 0.45})`
                                      : `rgba(232, 122, 144, ${abs * 0.45})`;

                                  return (
                                    <td
                                      key={colCol}
                                      style={{ backgroundColor: bg }}
                                      className="p-2.5 border border-[#262035] text-white font-bold"
                                    >
                                      {rVal.toFixed(2)}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* 6. TREEMAP PROPORTION BLOCK */}
                    {block.kind === 'treemap' && (() => {
                      const grouped = new Map<string, number>();
                      reactiveRows.forEach((r) => {
                        const k = String(r[block.groupCol] || 'Other');
                        grouped.set(k, (grouped.get(k) || 0) + Number(r[block.metricCol] ?? 0));
                      });
                      const entries = Array.from(grouped.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
                      const total = entries.reduce((s, e) => s + Math.max(0.01, e[1]), 0) || 1;
                      const palette = ['#F3C64F', '#4ECDC4', '#E87A90', '#80C6F2', '#B093E8', '#6BC9A4', '#EEB082', '#D97742'];
                      return (
                        <div className="space-y-2">
                          <div className="flex h-44 w-full gap-1 border border-[#262035] p-1 bg-[#100D17]">
                            {entries.map(([lbl, val], idx) => {
                              const pct = Math.max(6, (Math.max(0.01, val) / total) * 100);
                              return (
                                <div
                                  key={lbl}
                                  style={{ width: `${pct}%`, backgroundColor: `${palette[idx % palette.length]}33`, borderColor: palette[idx % palette.length] }}
                                  className="border p-2 flex flex-col justify-between overflow-hidden"
                                >
                                  <span className="font-mono text-[10px] font-bold truncate" style={{ color: palette[idx % palette.length] }}>
                                    {lbl}
                                  </span>
                                  <div>
                                    <div className="font-mono text-xs font-bold">{val.toFixed(1)}</div>
                                    <div className="font-mono text-[9px] opacity-65">{pct.toFixed(1)}%</div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* 7. MULTI-METRIC RADAR / SPIDER CHART */}
                    {block.kind === 'radar' && (() => {
                      const axes = numCols.slice(0, 6);
                      if (axes.length < 3) {
                        return <div className="text-xs font-mono opacity-65 py-6 text-center">Requires at least 3 numeric columns for Radar plot.</div>;
                      }
                      const cx = 180;
                      const cy = 120;
                      const maxR = 88;
                      const maxVals = axes.map((a) => Math.max(1, ...reactiveRows.map((r) => Math.abs(Number(r[a] ?? 0)))));
                      const groups = Array.from(new Set(reactiveRows.map((r) => String(r[block.groupCol] || 'All')))).slice(0, 3);
                      const colors = ['#F3C64F', '#4ECDC4', '#E87A90'];
                      return (
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <svg viewBox="0 0 360 240" className="w-full max-w-md h-56">
                            {[0.33, 0.66, 1].map((ring) => (
                              <polygon
                                key={ring}
                                points={axes
                                  .map((_, i) => {
                                    const ang = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
                                    return `${cx + Math.cos(ang) * maxR * ring},${cy + Math.sin(ang) * maxR * ring}`;
                                  })
                                  .join(' ')}
                                fill="none"
                                stroke="currentColor"
                                strokeOpacity="0.18"
                              />
                            ))}
                            {axes.map((ax, i) => {
                              const ang = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
                              const lx = cx + Math.cos(ang) * (maxR + 18);
                              const ly = cy + Math.sin(ang) * (maxR + 14);
                              return (
                                <g key={ax}>
                                  <line x1={cx} y1={cy} x2={cx + Math.cos(ang) * maxR} y2={cy + Math.sin(ang) * maxR} stroke="currentColor" strokeOpacity="0.18" />
                                  <text x={lx} y={ly} textAnchor="middle" fill="currentColor" fontSize="9" className="font-mono opacity-75">
                                    {ax.slice(0, 10)}
                                  </text>
                                </g>
                              );
                            })}
                            {groups.map((grp, gIdx) => {
                              const gRows = reactiveRows.filter((r) => String(r[block.groupCol] || 'All') === grp);
                              const pts = axes
                                .map((ax, i) => {
                                  const avg = gRows.reduce((s, r) => s + Math.abs(Number(r[ax] ?? 0)), 0) / Math.max(1, gRows.length);
                                  const norm = Math.min(1, avg / maxVals[i]);
                                  const ang = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
                                  return `${cx + Math.cos(ang) * maxR * norm},${cy + Math.sin(ang) * maxR * norm}`;
                                })
                                .join(' ');
                              const col = colors[gIdx % colors.length];
                              return <polygon key={grp} points={pts} fill={col} fillOpacity="0.18" stroke={col} strokeWidth="2" />;
                            })}
                          </svg>
                          <div className="space-y-1.5 font-mono text-xs">
                            {groups.map((grp, idx) => (
                              <div key={grp} className="flex items-center gap-2">
                                <span className="w-3 h-3 inline-block" style={{ backgroundColor: colors[idx % colors.length] }} />
                                <span>{grp}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                    {/* 8. LIVE MAZZAROTH.DB SQL QUERY BLOCK */}
                    {block.kind === 'sql' && (
                      <LiveSqlBlock
                        onLoadAsDataset={(name, columns, rows) => {
                          const parsedRows: DataRow[] = rows.map((r, idx) => {
                            const obj: DataRow = { id: idx + 1 };
                            columns.forEach((c, ci) => {
                              const v = r[ci];
                              obj[c] = typeof v === 'number' ? v : v !== null && v !== '' && !isNaN(Number(v)) ? Number(v) : String(v ?? '');
                            });
                            return obj;
                          });
                          const ds: Dataset = { id: `sql-${Date.now()}`, name, badge: `SQL // ${parsedRows.length} ROWS`, description: 'Loaded from mazzaroth.db SQL query', rows: parsedRows };
                          setDatasets((prev) => [ds, ...prev]);
                          handleSwitchDataset(ds);
                          notify('SQL RESULT LOADED AS ACTIVE DATASET ✓');
                        }}
                      />
                    )}
                    {/* 9. VISUAL GROUP-BY PIVOT TABLE */}
                    {block.kind === 'pivot' && (() => {
                      const groups = new Map<string, number[]>();
                      for (const r of reactiveRows) {
                        const k = String(r[block.groupCol] ?? 'N/A');
                        const v = Number(r[block.metricCol]);
                        if (!Number.isFinite(v)) continue;
                        if (!groups.has(k)) groups.set(k, []);
                        groups.get(k)!.push(v);
                      }
                      const rowsOut = Array.from(groups.entries()).map(([k, vals]) => {
                        const sum = vals.reduce((a, b) => a + b, 0);
                        return { k, count: vals.length, sum, avg: sum / vals.length, min: Math.min(...vals), max: Math.max(...vals) };
                      }).sort((a, b) => b.sum - a.sum);
                      return (
                        <div className="overflow-x-auto max-h-64 border border-[#262035]">
                          <table className="w-full text-left font-mono text-xs border-collapse">
                            <thead className="bg-[#1A1526] text-[#F3C64F] sticky top-0">
                              <tr>
                                <th className="p-2 border-b border-r border-[#262035]">{block.groupCol}</th>
                                <th className="p-2 border-b border-r border-[#262035]">COUNT</th>
                                <th className="p-2 border-b border-r border-[#262035]">SUM ({block.metricCol})</th>
                                <th className="p-2 border-b border-r border-[#262035]">AVG</th>
                                <th className="p-2 border-b border-r border-[#262035]">MIN</th>
                                <th className="p-2 border-b border-[#262035]">MAX</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rowsOut.map((r) => (
                                <tr key={r.k} className="border-b border-[#1D1829] hover:bg-[#1C1629]">
                                  <td className="p-2 border-r border-[#1D1829] text-white font-bold">{r.k}</td>
                                  <td className="p-2 border-r border-[#1D1829] text-[#8F87A3]">{r.count}</td>
                                  <td className="p-2 border-r border-[#1D1829] text-[#F3C64F]">{r.sum.toFixed(2)}</td>
                                  <td className="p-2 border-r border-[#1D1829] text-[#4ECDC4]">{r.avg.toFixed(2)}</td>
                                  <td className="p-2 border-r border-[#1D1829] text-[#C8C2D6]">{r.min.toFixed(2)}</td>
                                  <td className="p-2 text-[#C8C2D6]">{r.max.toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })()}
                    {/* 10. LINEAR REGRESSION & R² SCATTER LAB */}
                    {block.kind === 'regression' && (() => {
                      const xCol = block.secondaryCol && numCols.includes(block.secondaryCol) ? block.secondaryCol : (numCols[1] || block.metricCol);
                      const pts = reactiveRows
                        .map((r) => ({ x: Number(r[xCol]), y: Number(r[block.metricCol]) }))
                        .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
                      if (pts.length < 2) return <div className="text-xs font-mono text-[#8F87A3]">Need ≥ 2 numeric points.</div>;
                      const mx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
                      const my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
                      let sxy = 0, sxx = 0, syy = 0;
                      for (const p of pts) { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; }
                      const slope = sxx ? sxy / sxx : 0;
                      const intercept = my - slope * mx;
                      const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
                      const r2 = r * r;
                      const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x)) || minX + 1;
                      const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y)) || minY + 1;
                      const sx = (v: number) => 24 + ((v - minX) / (maxX - minX || 1)) * 452;
                      const sy = (v: number) => 156 - ((v - minY) / (maxY - minY || 1)) * 132;
                      return (
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-3 text-[11px] font-mono">
                            <span className="px-2 py-1 bg-[#0D0A12] border border-[#262035] text-[#F3C64F]">y = {slope.toFixed(3)}x + {intercept.toFixed(2)}</span>
                            <span className="px-2 py-1 bg-[#0D0A12] border border-[#262035] text-[#4ECDC4]">R² = {r2.toFixed(3)}</span>
                            <span className="px-2 py-1 bg-[#0D0A12] border border-[#262035] text-[#C8C2D6]">r = {r.toFixed(3)} ({xCol} → {block.metricCol})</span>
                          </div>
                          <svg viewBox="0 0 500 180" className="w-full h-44 bg-[#0D0A12] border border-[#262035]">
                            <line x1={sx(minX)} y1={sy(slope * minX + intercept)} x2={sx(maxX)} y2={sy(slope * maxX + intercept)} stroke="#F3C64F" strokeWidth="2" strokeDasharray="4 3" />
                            {pts.map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="4" fill="#4ECDC4" fillOpacity="0.85" />)}
                          </svg>
                        </div>
                      );
                    })()}
                    {/* 11. STATS LAB (Z-SCORE OUTLIERS & 2-GROUP WELCH T-TEST) */}
                    {block.kind === 'stats' && (() => {
                      const vals = reactiveRows.map((r) => ({ g: String(r[block.groupCol] ?? 'All'), v: Number(r[block.metricCol]) })).filter((x) => Number.isFinite(x.v));
                      if (vals.length < 3) return <div className="text-xs font-mono text-[#8F87A3]">Need ≥ 3 numeric rows.</div>;
                      const mean = vals.reduce((a, x) => a + x.v, 0) / vals.length;
                      const std = Math.sqrt(vals.reduce((a, x) => a + (x.v - mean) ** 2, 0) / Math.max(1, vals.length - 1)) || 1;
                      const outliers = vals.filter((x) => Math.abs((x.v - mean) / std) >= 1.8);
                      const groups = Array.from(new Set(vals.map((x) => x.g)));
                      let tStat = 0;
                      if (groups.length >= 2) {
                        const a = vals.filter((x) => x.g === groups[0]).map((x) => x.v);
                        const b = vals.filter((x) => x.g === groups[1]).map((x) => x.v);
                        const ma = a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
                        const mb = b.reduce((s, v) => s + v, 0) / Math.max(1, b.length);
                        const va = a.reduce((s, v) => s + (v - ma) ** 2, 0) / Math.max(1, a.length - 1);
                        const vb = b.reduce((s, v) => s + (v - mb) ** 2, 0) / Math.max(1, b.length - 1);
                        const se = Math.sqrt(va / Math.max(1, a.length) + vb / Math.max(1, b.length)) || 1;
                        tStat = (ma - mb) / se;
                      }
                      return (
                        <div className="space-y-2 font-mono text-xs">
                          <div className="flex flex-wrap gap-2">
                            <span className="px-2 py-1 bg-[#0D0A12] border border-[#262035] text-[#F3C64F]">μ = {mean.toFixed(2)} ± {std.toFixed(2)}</span>
                            <span className="px-2 py-1 bg-[#0D0A12] border border-[#262035] text-[#4ECDC4]">Outliers (|z|≥1.8): {outliers.length}</span>
                            {groups.length >= 2 && (
                              <span className="px-2 py-1 bg-[#0D0A12] border border-[#262035] text-[#E87A90]">
                                Welch t ({groups[0]} vs {groups[1]}): {tStat.toFixed(2)} {Math.abs(tStat) > 2 ? '(Significant p<0.05)' : '(Not sig.)'}
                              </span>
                            )}
                          </div>
                          {outliers.length > 0 && (
                            <div className="text-[11px] text-[#C8C2D6]">Flagged: {outliers.slice(0, 5).map((o, i) => `${o.g}=${o.v}`).join(', ')}</div>
                          )}
                        </div>
                      );
                    })()}
                    {/* 12. PARETO 80/20 CUMULATIVE SHARE */}
                    {block.kind === 'pareto' && (() => {
                      const map = new Map<string, number>();
                      reactiveRows.forEach((r) => {
                        const k = String(r[block.groupCol] ?? 'Other');
                        const v = Number(r[block.metricCol]);
                        if (Number.isFinite(v)) map.set(k, (map.get(k) || 0) + Math.max(0, v));
                      });
                      const sorted = Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
                      const total = sorted.reduce((s, [, v]) => s + v, 0) || 1;
                      const maxV = sorted[0]?.[1] || 1;
                      let cum = 0;
                      const pts = sorted.map(([, v], i) => {
                        cum += v;
                        const x = 40 + i * 58 + 20;
                        const y = 140 - (cum / total) * 115;
                        return `${x},${y}`;
                      }).join(' ');
                      return (
                        <svg viewBox="0 0 520 170" className="w-full h-44 bg-[#0D0A12] border border-[#262035]">
                          {sorted.map(([k, v], i) => {
                            const h = (v / maxV) * 115;
                            const x = 40 + i * 58;
                            return (
                              <g key={k}>
                                <rect x={x} y={140 - h} width={40} height={h} fill="#4ECDC4" fillOpacity="0.8" />
                                <text x={x + 20} y={156} textAnchor="middle" fill="#C8C2D6" fontSize="9">{k.slice(0, 8)}</text>
                              </g>
                            );
                          })}
                          <polyline fill="none" stroke="#F3C64F" strokeWidth="2" points={pts} />
                        </svg>
                      );
                    })()}
                    {/* 13. ANALYST NARRATIVE NOTE CELL */}
                    {block.kind === 'note' && (
                      <textarea
                        rows={3}
                        value={block.customPython}
                        onChange={(e) => updateBlock(block.id, { customPython: e.target.value })}
                        placeholder="Write analysis notes, hypotheses, or takeaways..."
                        className="w-full bg-[#0D0A12] border border-[#262035] p-3 text-xs font-mono text-[#E6E2F0] focus:outline-none focus:border-[#F3C64F]"
                      />
                    )}
                  </div>
                )}

                {/* ============================================================
                    TOGGLEABLE PYTHON CODE CELL (For Pros Under the Hood)
                ============================================================ */}
                {block.showCode && (
                  <div className="border-t border-[#262035] bg-[#0D0A12] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-[#4ECDC4]">
                        // PYTHON CELL (PYODIDE / JUPYTER COMPATIBLE)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(pythonCode);
                            setCopiedId(block.id);
                            setTimeout(() => setCopiedId(null), 1800);
                          }}
                          className="px-2.5 py-1 bg-[#15111E] border border-[#2D263E] text-[10px] font-mono uppercase text-[#C8C2D6] hover:border-[#F3C64F] flex items-center gap-1"
                        >
                          {copiedId === block.id ? <Check className="w-3 h-3 text-[#4ECDC4]" /> : <Copy className="w-3 h-3" />}
                          <span>Copy</span>
                        </button>
                        <button
                          onClick={() => handleRunPythonCell(block)}
                          className="px-3 py-1 bg-[#F3C64F] hover:bg-[#f7d26e] text-[#0D0A12] text-[10px] font-mono font-bold uppercase flex items-center gap-1"
                        >
                          <Play className="w-3 h-3" />
                          <span>Run Cell</span>
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={6}
                      value={pythonCode}
                      onChange={(e) => updateBlock(block.id, { customPython: e.target.value })}
                      className="w-full bg-[#120E1A] border border-[#2D263E] p-3 text-xs font-mono text-[#DCD7E8] focus:outline-none focus:border-[#4ECDC4] leading-relaxed"
                    />

                    {block.pythonOutput && (
                      <pre className="p-3 bg-[#15111E] border-l-2 border-[#4ECDC4] text-[11px] font-mono text-[#4ECDC4] overflow-x-auto">
                        {block.pythonOutput}
                      </pre>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* --------------------------------------------------------------------
            BOTTOM QUICK-ADD BLOCK DOCK
        -------------------------------------------------------------------- */}
        <section className="bg-[#120E1A] border border-dashed border-[#38304D] p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#8F87A3]">
            + APPEND REACTIVE BLOCK:
          </span>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { kind: 'waterfall', label: 'Waterfall Driver' },
                { kind: 'distribution', label: 'Violin Distribution' },
                { kind: 'forecast', label: 'What-If Forecast' },
                { kind: 'sankey', label: 'Sankey Flow' },
                { kind: 'correlation', label: 'Correlation Matrix' },
                { kind: 'pivot', label: 'Pivot Table' },
                { kind: 'regression', label: 'Regression R²' },
                { kind: 'stats', label: 'Stats Lab' },
                { kind: 'pareto', label: 'Pareto 80/20' },
                { kind: 'note', label: 'Note Cell' },
                { kind: 'python', label: 'Python Script' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.kind}
                onClick={() => handleAddBlock(btn.kind)}
                className="px-3 py-1.5 bg-[#15111E] hover:bg-[#F3C64F] text-[#E6E2F0] hover:text-[#0D0A12] border border-[#2D263E] text-[11px] font-mono uppercase tracking-wider transition-colors"
              >
                + {btn.label}
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}