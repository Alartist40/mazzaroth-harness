import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { useSuite } from '../context/SuiteContext';
import { useCanvasActive } from '../hooks/useCanvasVisibility';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

const LibrarianWorkspace: React.FC = () => {
  const { sendToAcademy } = useSuite();
  const [threads, setThreads] = useState([
    { id: 't1', title: 'Solar Storage & Lead-Acid Recovery', books: 14, time: '12m ago' },
    { id: 't2', title: 'Celestial Latitude Sighting Methods', books: 8, time: '2h ago' },
    { id: 't3', title: 'Biosand Water Filtration Ratios', books: 19, time: 'Yesterday' }
  ]);
  const [activeThreadId, setActiveThreadId] = useState('t1');
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'user' as const,
      text: 'Cross-reference our electrical manuals for recovering a sulfated 12V lead-acid bank.'
    },
    {
      role: 'ai' as const,
      text: 'Synthesized across 14 local engineering volumes: Apply a controlled constant-current pulse charge at C/20 (5A for a 100Ah cell) up to 15.6V while monitoring electrolyte temperature below 45°C.',
      citations: ['Field Power Systems Vol. II · p. 114', 'Off-Grid Battery Manual · p. 42']
    }
  ]);

  const officeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasActive = useCanvasActive(officeCanvasRef);
  const pulseBoostRef = useRef(0);

  useEffect(() => {
    const canvas = officeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let tick = 0;
    const agents = [
      { name: 'ARCHIVIST-01', role: 'Book Stacks', color: '#facc15', ax: 0.24, ay: 0.34, bx: 0.48, by: 0.52, phase: 0 },
      { name: 'EMBED-02', role: 'Vector Index', color: '#38bdf8', ax: 0.74, ay: 0.32, bx: 0.52, by: 0.52, phase: 1.6 },
      { name: 'CITER-03', role: 'Page Verifier', color: '#c084fc', ax: 0.28, ay: 0.72, bx: 0.50, by: 0.56, phase: 3.1 },
      { name: 'SYNTH-04', role: 'Local LLM', color: '#34d399', ax: 0.72, ay: 0.72, bx: 0.54, by: 0.54, phase: 4.5 }
    ];

    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const draw = () => {
      syncSize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      tick += 0.025 + pulseBoostRef.current * 0.06;
      pulseBoostRef.current = Math.max(0, pulseBoostRef.current - 0.015);

      // Subtle isometric floor grid
      ctx.strokeStyle = '#1b142b';
      ctx.lineWidth = 1;
      for (let gx = 24; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 24; gy < h; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Central Synthesis Desk
      const cx = w * 0.5;
      const cy = h * 0.52;
      ctx.fillStyle = '#161026';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.4;
      ctx.fillRect(cx - 46, cy - 26, 92, 52);
      ctx.strokeRect(cx - 46, cy - 26, 92, 52);
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'center';
      ctx.fillText('LOCAL SYNTHESIS CORE', cx, cy + 3);

      // Corner workstations & tiny pixel worker agents
      agents.forEach((ag) => {
        const sx = ag.ax * w;
        const sy = ag.ay * h;
        ctx.fillStyle = '#120d1f';
        ctx.strokeStyle = '#2f2447';
        ctx.fillRect(sx - 34, sy - 18, 68, 36);
        ctx.strokeRect(sx - 34, sy - 18, 68, 36);
        ctx.font = '600 8px "JetBrains Mono", monospace';
        ctx.fillStyle = '#988eb0';
        ctx.fillText(ag.role.toUpperCase(), sx, sy + 3);

        const s = (Math.sin(tick + ag.phase) + 1) * 0.5;
        const px = sx + (ag.bx * w - sx) * s;
        const py = sy + (ag.by * h - sy) * s;

        // Data tether line
        ctx.strokeStyle = ag.color;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Pixel character sprite
        ctx.fillStyle = ag.color;
        ctx.fillRect(px - 6, py - 10, 12, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 4, py - 16, 8, 6);
        ctx.fillStyle = '#0b0812';
        ctx.fillRect(px - 2, py - 14, 2, 2);
        ctx.fillRect(px + 1, py - 14, 2, 2);

        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.fillStyle = ag.color;
        ctx.fillText(ag.name, px, py + 12);
      });
      ctx.textAlign = 'left';

      if (canvasActive) animId = requestAnimationFrame(draw);
    };

    if (canvasActive) animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [canvasActive]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q) return;
    pulseBoostRef.current = 1.0;
    setPrompt('');
    setMessages((prev) => [
      ...prev,
      { role: 'user' as const, text: q },
      { role: 'ai' as const, text: 'Scanning local FTS5 vault...', citations: [] as string[] }
    ]);
    try {
      let acc = '';
      let cits: string[] = [];
      await api.askVaultStream(q, {
        model: 'ecliptic-2b:latest',
        worker: 'coordinator',
        onCitations: (list) => {
          cits = list.slice(0, 4).map((c) => `${c.title} · ${c.title_path}`);
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: 'ai', text: acc || 'Synthesizing...', citations: cits };
            return copy;
          });
        },
        onToken: (tok) => {
          acc += tok;
          pulseBoostRef.current = 0.6;
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: 'ai', text: acc, citations: cits };
            return copy;
          });
        }
      });
      if (!acc.trim()) {
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: 'ai', text: 'No grounded passages found in the local vault.', citations: cits };
          return copy;
        });
      }
    } catch (err: any) {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: 'ai', text: `Local Librarian error: ${err?.message || 'Ollama offline'}`, citations: [] };
        return copy;
      });
    }
  };

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Left: Past Conversations */}
      <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold text-[#c084fc]">LIBRARIAN VAULT</span>
          <button
            onClick={() => {
              const id = `t${Date.now()}`;
              setThreads((prev) => [{ id, title: 'New Archive Inquiry', books: 420, time: 'Just now' }, ...prev]);
              setActiveThreadId(id);
            }}
            className="px-2 py-1 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
          >
            + NEW
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
          {threads.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveThreadId(t.id)}
              className={`w-full text-left p-2.5 border transition-colors ${
                t.id === activeThreadId
                  ? 'border-[#c084fc] bg-[#181129]'
                  : 'border-[#241b38] bg-[#100c1a] hover:border-[#3d2f5e]'
              }`}
            >
              <div className="text-xs font-semibold text-white truncate">{t.title}</div>
              <div className="flex items-center justify-between font-mono text-[0.58rem] text-[#8f84ab] mt-1">
                <span>{t.books} VOLUMES</span>
                <span>{t.time}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Center: Claude-Office Tiny Pixel Agent Floor */}
      <main className="lg:col-span-5 relative min-h-0 overflow-hidden bg-[#06040a]">
        <div className="absolute top-3 left-3.5 z-10 font-mono text-[0.6rem] tracking-widest text-[#c084fc] uppercase bg-[#0b0812]/85 px-2.5 py-1 border border-[#241b38]">
          TINY AGENT WORKSPACE · 4 ACTIVE WORKERS
        </div>
        <canvas ref={officeCanvasRef} className="w-full h-full block" />
      </main>

      {/* Right: Queries & Cited Recall */}
      <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between shrink-0">
          <span className="text-xs font-bold text-white">Cited Book Recall</span>
          <div className="flex items-center gap-1.5 font-mono text-[0.55rem]">
            <span className="px-1.5 py-0.5 border border-[#2c2244] bg-[#110d1b] text-[#988eb0]">
              CTX {Math.min(2048, Math.round(messages.reduce((a, m) => a + m.text.length, 0) / 4))}/2048
            </span>
            <span className="px-1.5 py-0.5 border border-[#34d399]/50 bg-[#34d399]/10 text-[#34d399] font-bold">
              GROUNDED ✓
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-0">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3 border ${
                m.role === 'user'
                  ? 'border-[#3a2d57] bg-[#161026] ml-6'
                  : 'border-[#241b38] bg-[#100c1a] mr-4'
              }`}
            >
              <div className="font-mono text-[0.55rem] uppercase text-[#8f84ab] mb-1">
                {m.role === 'user' ? 'QUERY' : 'LIBRARIAN RECALL'}
              </div>
              <p className="text-xs text-[#e5def7] leading-relaxed">{m.text}</p>
              {m.role === 'ai' && (
                <button
                  onClick={() => sendToAcademy({ title: 'Librarian Recall', content: m.text, source: m.citations?.join(' · ') })}
                  className="mt-2 px-2.5 py-0.5 border border-[#c084fc]/50 hover:bg-[#c084fc] hover:text-[#0b0812] text-[#c084fc] font-mono text-[0.55rem] font-bold uppercase transition-colors"
                >
                  Study in Academy ↗
                </button>
              )}
              {m.citations && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {m.citations.map((c) => (
                    <span
                      key={c}
                      className="px-2 py-0.5 bg-[#1b142b] border border-[#2f2447] font-mono text-[0.55rem] text-[#facc15]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleAsk} className="flex gap-2 shrink-0">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask Librarian to search your books..."
            className="flex-1 h-9 px-3 bg-[#130e20] border border-[#2c2244] focus:border-[#c084fc] text-xs text-white focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 h-9 bg-[#c084fc] text-[#0b0812] font-mono text-xs font-bold uppercase"
          >
            ASK
          </button>
        </form>
      </aside>
    </div>
  );
};

// ============================================================================
// 7. MODULE 4: MAPS WORKSPACE (3D Spherical Globe, Pins, Offline Packs & Road Hues)
// ============================================================================


export default LibrarianWorkspace;
