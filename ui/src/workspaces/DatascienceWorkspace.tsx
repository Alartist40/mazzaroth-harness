import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

const DatascienceWorkspace: React.FC = () => {
  const [chartType, setChartType] = useState<'line' | 'bar' | 'scatter'>('line');
  const [cellCode, setCellCode] = useState(
    `SELECT category, COUNT(chunks) FROM mazzaroth.db GROUP BY category ORDER BY COUNT(chunks) DESC`
  );
  const [cellOutput, setCellOutput] = useState(`Querying local SQLite vault...`);
  const [series, setSeries] = useState([18, 24, 15, 29, 22, 34]);

  const runCell = async () => {
    const t0 = performance.now();
    try {
      const stats = await api.getDatascienceStats();
      const ms = Math.max(1, Math.round(performance.now() - t0));
      const cats = (stats.categories || []).slice(0, 6);
      if (cats.length) {
        const maxC = Math.max(1, ...cats.map((c) => c.chunks));
        setSeries(cats.map((c) => Math.max(6, Math.round((c.chunks / maxC) * 36))));
      }
      setCellOutput(
        `Executed in ${ms}ms · ${stats.total_docs} docs | ${stats.total_chunks.toLocaleString()} chunks | ${stats.total_nodes} nodes | ${stats.total_notes} notes`
      );
    } catch {
      const next = series.map((v) => Math.max(8, Math.min(38, v + Math.round((Math.random() - 0.45) * 8))));
      setSeries(next);
      setCellOutput(`Offline sample · count: ${next.length}`);
    }
  };

  useEffect(() => { runCell(); }, []);

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Left: Notebook Code Cells */}
      <section className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-[#241b38] p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between shrink-0">
          <span className="font-mono text-xs font-bold text-[#fb923c] uppercase">LOCAL NOTEBOOK · CELL [01]</span>
          <button
            onClick={runCell}
            className="px-3.5 py-1 bg-[#facc15] text-[#0b0812] font-mono text-[0.65rem] font-bold uppercase"
          >
            ▶ RUN CELL
          </button>
        </div>

        <textarea
          value={cellCode}
          onChange={(e) => setCellCode(e.target.value)}
          className="h-36 p-3 bg-[#0b0812] border border-[#2c2244] font-mono text-xs text-[#e5def7] focus:border-[#fb923c] focus:outline-none resize-none shrink-0"
        />

        <div className="p-3 bg-[#110d1b] border border-[#241b38] font-mono text-xs text-[#34d399] shrink-0">
          {cellOutput}
        </div>

        <div className="flex-1 overflow-y-auto border border-[#241b38] bg-[#0b0812] p-3 min-h-0">
          <div className="font-mono text-[0.6rem] text-[#8f84ab] uppercase mb-2">DATAFRAME PREVIEW</div>
          <div className="grid grid-cols-3 gap-2 font-mono text-xs">
            {series.map((val, idx) => (
              <div key={idx} className="p-2 bg-[#130e20] border border-[#241b38] flex justify-between">
                <span className="text-[#8f84ab]">ROW #{idx + 1}</span>
                <span className="text-white font-bold">{val}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Right: Interactive Chart Builder */}
      <section className="lg:col-span-6 p-4 flex flex-col justify-between gap-3 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between shrink-0">
          <span className="font-mono text-xs font-bold text-white uppercase">VISUALIZATION CANVAS</span>
          <div className="inline-flex border border-[#2c2244] bg-[#0b0812]">
            {(['line', 'bar', 'scatter'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setChartType(t)}
                className={`px-3 py-1 font-mono text-[0.6rem] font-bold uppercase ${
                  chartType === t ? 'bg-[#fb923c] text-[#0b0812]' : 'text-[#988eb0]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 border border-[#241b38] bg-[#0b0812] p-4 flex items-center justify-center min-h-0">
          <svg viewBox="0 0 420 220" className="w-full h-full max-h-72" fill="none">
            <line x1="36" y1="190" x2="396" y2="190" stroke="#2c2244" />
            <line x1="36" y1="20" x2="36" y2="190" stroke="#2c2244" />
            {chartType === 'line' && (
              <>
                <polyline
                  fill="none"
                  stroke="#fb923c"
                  strokeWidth="2.5"
                  points={series
                    .map((v, i) => `${54 + i * 64},${190 - v * 4}`)
                    .join(' ')}
                />
                {series.map((v, i) => (
                  <circle key={i} cx={54 + i * 64} cy={190 - v * 4} r="4.5" fill="#facc15" />
                ))}
              </>
            )}
            {chartType === 'bar' &&
              series.map((v, i) => (
                <rect
                  key={i}
                  x={44 + i * 64}
                  y={190 - v * 4}
                  width="32"
                  height={v * 4}
                  fill="#fb923c"
                  fillOpacity="0.85"
                />
              ))}
            {chartType === 'scatter' &&
              series.map((v, i) => (
                <g key={i}>
                  <circle cx={54 + i * 64} cy={190 - v * 4} r="8" fill="#38bdf8" fillOpacity="0.25" />
                  <circle cx={54 + i * 64} cy={190 - v * 4} r="4" fill="#38bdf8" />
                </g>
              ))}
          </svg>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 12. MODULE 9: BIBLE WORKSPACE (Custom SVG Icons, Complementary Themes,
//     Responsive 3-Pane Parallel Reader & Image-5 Illustrated Devotional Cards)
// ============================================================================


export default DatascienceWorkspace;
