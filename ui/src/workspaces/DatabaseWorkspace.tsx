import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { useSuite } from '../context/SuiteContext';
import { useCanvasActive } from '../hooks/useCanvasVisibility';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

let cachedLiveGalaxyNodes: DbNode[] | null = null;
let cachedLiveGalaxyMeta: { totalVaultNodes: number; counts: Record<string, number> } | null = null;

const DB_FOLDERS = [
  { id: 'scripture', name: 'Scripture & Theology', color: '#facc15' },
  { id: 'egw', name: 'EGW Library', color: '#f59e0b' },
  { id: 'astronomy', name: 'Astronomy & Science', color: '#38bdf8' },
  { id: 'medical', name: 'Medical & Health', color: '#f87171' },
  { id: 'pathfinders', name: 'Pathfinders & Youth', color: '#60a5fa' },
  { id: 'survival', name: 'Survival & Repair', color: '#34d399' },
  { id: 'gutenberg', name: 'Gutenberg Classics', color: '#fb923c' },
  { id: 'memory', name: 'Cognitive & Notes', color: '#c084fc' },
];

const DatabaseWorkspace: React.FC<{ initialQuery?: string }> = ({ initialQuery = '' }) => {
  const { powerMode, sendToAcademy } = useSuite();
  const [topology, setTopology] = useState<'galaxy' | 'neuron'>('galaxy');
  const [activeFolder, setActiveFolder] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [selectedNodeId, setSelectedNodeId] = useState<number>(42);
  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null);
  const [liveNodes, setLiveNodes] = useState<DbNode[] | null>(cachedLiveGalaxyNodes);
  const [vaultMeta, setVaultMeta] = useState<{ totalVaultNodes: number; counts: Record<string, number> }>(
    () => cachedLiveGalaxyMeta || { totalVaultNodes: 0, counts: {} }
  );
  const [ftsHits, setFtsHits] = useState<api.SearchHit[]>([]);

  useEffect(() => {
    if (initialQuery) setSearchQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (cachedLiveGalaxyNodes) return;
    let alive = true;
    let worker: Worker | null = null;
    api.getGalaxy().then((data) => {
      if (!alive || !Array.isArray(data?.nodes) || data.nodes.length === 0) return;
      try {
        worker = new Worker(new URL('../workers/galaxyLayout.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (ev: MessageEvent<{ nodes: DbNode[]; totalVaultNodes?: number; counts?: Record<string, number> }>) => {
          if (!alive) return;
          const mapped = ev.data?.nodes || [];
          const meta = {
            totalVaultNodes: ev.data?.totalVaultNodes ?? mapped.length,
            counts: ev.data?.counts ?? {},
          };
          cachedLiveGalaxyNodes = mapped;
          cachedLiveGalaxyMeta = meta;
          setLiveNodes(mapped);
          setVaultMeta(meta);
          setSelectedNodeId(Math.min(42, Math.max(0, mapped.length - 1)));
          worker?.terminate();
        };
        worker.postMessage({ nodes: data.nodes, maxPerBucket: 360 });
      } catch {
        // Fallback if Web Worker unavailable
        const total = data.nodes.length;
        const mapped: DbNode[] = data.nodes.slice(0, 1350).map((raw: any, i: number) => {
          const f = DB_FOLDERS[i % DB_FOLDERS.length];
          const arm = i % 4;
          const dist = 0.14 + Math.pow((i % 100) / 100, 0.85) * 0.88;
          const spin = dist * 4.5 + arm * (Math.PI * 0.5);
          return {
            id: i,
            title: String(raw.label || raw.name || raw.title || raw.id || `Record #${i}`),
            snippet: String(raw.content || raw.summary || raw.category || 'Indexed sovereign vault record.').slice(0, 260),
            folderId: f.id,
            folderName: f.name,
            color: f.color,
            date: '2026-12-07',
            gx: Math.cos(spin) * dist,
            gy: ((i % 7) - 3) * 0.02,
            gz: Math.sin(spin) * dist,
            nx: Math.cos(spin) * dist * 0.8,
            ny: ((i % 7) - 3) * 0.06,
            nz: Math.sin(spin) * dist * 0.8,
            links: [(i + 37) % total, (i + 113) % total, (i + 251) % total],
          };
        });
        cachedLiveGalaxyNodes = mapped;
        setLiveNodes(mapped);
        setSelectedNodeId(Math.min(42, Math.max(0, mapped.length - 1)));
      }
    }).catch(() => {});
    return () => {
      alive = false;
      worker?.terminate();
    };
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) { setFtsHits([]); return; }
    const timer = setTimeout(() => {
      api.searchVault(q, 12).then(setFtsHits).catch(() => {});
    }, 240);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasActive = useCanvasActive(canvasRef);
  const scheduleDrawRef = useRef<(() => void) | null>(null);
  const rotRef = useRef({ yaw: 0.42, pitch: 0.46, zoom: 1.05, dragging: false, lastX: 0, lastY: 0 });
  const morphRef = useRef<number>(0);
  const topologyRef = useRef<'galaxy' | 'neuron'>(topology);
  const projectedRef = useRef<{ node: DbNode; x: number; y: number; z: number; scale: number }[]>([]);

  useEffect(() => {
    topologyRef.current = topology;
  }, [topology]);

  const nodes = useMemo<DbNode[]>(() => {
    if (liveNodes && liveNodes.length > 0) return liveNodes;
    // Wait for /api/galaxy without flashing placeholder positions
    return [];
  }, [liveNodes]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || nodes[0] || null,
    [nodes, selectedNodeId]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nodes
      .filter((n) => {
        const folderOk = activeFolder === 'all' || n.folderId === activeFolder;
        const qOk =
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.snippet.toLowerCase().includes(q) ||
          n.folderName.toLowerCase().includes(q);
        return folderOk && qOk;
      })
      .slice(0, 28);
  }, [nodes, activeFolder, searchQuery]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let pulsePhase = 0;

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

    const render = () => {
      syncSize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const targetMorph = topologyRef.current === 'galaxy' ? 0 : 1;
      const morphDelta = Math.abs(targetMorph - morphRef.current);
      if (morphDelta > 0.002) {
        morphRef.current += (targetMorph - morphRef.current) * 0.085;
      } else {
        morphRef.current = targetMorph;
      }
      const morph = morphRef.current;
      pulsePhase = (pulsePhase + 0.018) % 1;
      if (!rotRef.current.dragging && powerMode !== 'field') {
        rotRef.current.yaw += 0.0022;
      }

      const cx = w * 0.5;
      const cy = h * 0.48;
      const radius = Math.min(w, h) * 0.42 * rotRef.current.zoom;
      const cosY = Math.cos(rotRef.current.yaw);
      const sinY = Math.sin(rotRef.current.yaw);
      const cosP = Math.cos(rotRef.current.pitch);
      const sinP = Math.sin(rotRef.current.pitch);

      if (morph < 0.5) {
        const coreGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 0.64);
        coreGlow.addColorStop(0, `rgba(250, 204, 21, ${(0.34 * (1 - morph * 2)).toFixed(3)})`);
        coreGlow.addColorStop(0.28, `rgba(192, 132, 252, ${(0.16 * (1 - morph * 2)).toFixed(3)})`);
        coreGlow.addColorStop(0.62, `rgba(56, 189, 248, ${(0.06 * (1 - morph * 2)).toFixed(3)})`);
        coreGlow.addColorStop(1, 'rgba(6, 4, 10, 0)');
        ctx.fillStyle = coreGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.64, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const alphaScale = (morph - 0.5) * 2;
        const cortexGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, radius * 0.78);
        cortexGlow.addColorStop(0, `rgba(168, 85, 247, ${(0.16 * alphaScale).toFixed(3)})`);
        cortexGlow.addColorStop(0.6, `rgba(56, 189, 248, ${(0.05 * alphaScale).toFixed(3)})`);
        cortexGlow.addColorStop(1, 'rgba(6, 4, 10, 0)');
        ctx.fillStyle = cortexGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
        ctx.fill();
      }

      const step = powerMode === 'field' ? 4 : 1;
      const projected: { node: DbNode; x: number; y: number; z: number; scale: number }[] = [];
      for (let i = 0; i < nodes.length; i += step) {
        const n = nodes[i];
        const px0 = n.gx + (n.nx - n.gx) * morph;
        const py0 = n.gy + (n.ny - n.gy) * morph;
        const pz0 = n.gz + (n.nz - n.gz) * morph;

        const x1 = px0 * cosY - pz0 * sinY;
        const z1 = px0 * sinY + pz0 * cosY;
        const y2 = py0 * cosP - z1 * sinP;
        const z2 = py0 * sinP + z1 * cosP;

        const persp = 2.6 / (2.6 + z2);
        projected.push({
          node: n,
          x: cx + x1 * radius * persp,
          y: cy + y2 * radius * persp,
          z: z2,
          scale: persp
        });
      }

      projectedRef.current = projected;
      const byId = new Map<number, { node: DbNode; x: number; y: number; z: number; scale: number }>();
      projected.forEach((p) => byId.set(p.node.id, p));

      const focusId = hoveredNodeId !== null ? hoveredNodeId : selectedNodeId;
      const focusItem = byId.get(focusId);
      const linkedSet = new Set<number>(focusItem ? focusItem.node.links : []);

      // MindCorpus-style curved synaptic filaments + traveling pulse dots
      if (focusItem) {
        focusItem.node.links.forEach((targetId, idx) => {
          const target = byId.get(targetId);
          if (!target) return;
          const midX = (focusItem.x + target.x) * 0.5;
          const midY = (focusItem.y + target.y) * 0.5 - 26 - idx * 6;

          ctx.save();
          ctx.strokeStyle = focusItem.node.color;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(focusItem.x, focusItem.y);
          ctx.quadraticCurveTo(midX, midY, target.x, target.y);
          ctx.stroke();

          const t = (pulsePhase + idx * 0.18) % 1;
          const inv = 1 - t;
          const bx = inv * inv * focusItem.x + 2 * inv * t * midX + t * t * target.x;
          const by = inv * inv * focusItem.y + 2 * inv * t * midY + t * t * target.y;
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      const sorted = [...projected].sort((a, b) => b.z - a.z);
      const q = searchQuery.trim().toLowerCase();

      for (let i = 0; i < sorted.length; i++) {
        const p = sorted[i];
        const n = p.node;
        const folderOk = activeFolder === 'all' || n.folderId === activeFolder;
        const queryOk = !q || n.title.toLowerCase().includes(q) || n.snippet.toLowerCase().includes(q);
        const isFocus = n.id === focusId;
        const isLinked = linkedSet.has(n.id);

        const baseR = (isFocus ? 4.4 : isLinked ? 3.2 : 1.65) * p.scale;

        if (isFocus || isLinked || n.id % 9 === 0) {
          ctx.globalAlpha = isFocus ? 0.35 : isLinked ? 0.25 : 0.12;
          ctx.fillStyle = n.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(3.5, baseR * 2.5), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = folderOk && queryOk ? (isFocus || isLinked ? 1.0 : 0.84) : 0.12;
        ctx.fillStyle = isFocus ? '#ffffff' : n.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.2, baseR), 0, Math.PI * 2);
        ctx.fill();

        if (isFocus) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, baseR + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // Performance mode keeps smooth rotation + link pulse while visible; Field mode renders stationary frames on demand
      const isMorphing = Math.abs(targetMorph - morphRef.current) > 0.002;
      if (canvasActive && (powerMode !== 'field' || rotRef.current.dragging || isMorphing)) {
        animId = requestAnimationFrame(render);
      }
    };

    scheduleDrawRef.current = () => {
      cancelAnimationFrame(animId);
      if (canvasActive) animId = requestAnimationFrame(render);
    };
    if (canvasActive) animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      scheduleDrawRef.current = null;
      ro.disconnect();
    };
  }, [nodes, activeFolder, searchQuery, selectedNodeId, hoveredNodeId, topology, powerMode, canvasActive]);

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (rotRef.current.dragging) {
      rotRef.current.yaw += (mx - rotRef.current.lastX) * 0.007;
      rotRef.current.pitch = Math.max(
        -1.2,
        Math.min(1.2, rotRef.current.pitch + (my - rotRef.current.lastY) * 0.007)
      );
      rotRef.current.lastX = mx;
      rotRef.current.lastY = my;
      scheduleDrawRef.current?.();
      return;
    }

    let nearest: number | null = null;
    let minDist = 14;
    for (const p of projectedRef.current) {
      const d = Math.hypot(p.x - mx, p.y - my);
      if (d < minDist) {
        minDist = d;
        nearest = p.node.id;
      }
    }
    setHoveredNodeId(nearest);
  };

  const handleCanvasClick = () => {
    if (hoveredNodeId !== null) {
      setSelectedNodeId(hoveredNodeId);
    }
  };

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden bg-[#07050c] text-[#f6f3ff]">
      {/* Left Rail: Minimal Topology & Folder Filter */}
      <aside className="lg:col-span-2 border-b lg:border-b-0 lg:border-r border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col justify-between min-h-0 overflow-hidden">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold tracking-wider text-[#facc15]">mazzaroth.db</span>
            <span className="font-mono text-[0.6rem] text-[#7c7099]">{(vaultMeta.totalVaultNodes || nodes.length).toLocaleString()} NODES</span>
          </div>

          <div className="grid grid-cols-2 border border-[#2c2244] bg-[#110d1b]">
            <button
              onClick={() => setTopology('galaxy')}
              className={`py-1.5 font-mono text-[0.65rem] font-bold uppercase transition-colors ${
                topology === 'galaxy' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              GALAXY
            </button>
            <button
              onClick={() => setTopology('neuron')}
              className={`py-1.5 font-mono text-[0.65rem] font-bold uppercase transition-colors ${
                topology === 'neuron' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              NEURON
            </button>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => setActiveFolder('all')}
              className={`w-full text-left px-2.5 py-1.5 font-mono text-[0.65rem] flex items-center justify-between transition-colors ${
                activeFolder === 'all' ? 'bg-[#1a132b] text-[#facc15] font-bold' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              <span>ALL CLUSTERS</span>
              <span>{(vaultMeta.totalVaultNodes || nodes.length).toLocaleString()}</span>
            </button>
            {DB_FOLDERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFolder(f.id)}
                className={`w-full text-left px-2.5 py-1.5 text-xs flex items-center justify-between transition-colors ${
                  activeFolder === f.id ? 'bg-[#1a132b] text-white font-semibold' : 'text-[#988eb0] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: f.color }} />
                  <span className="truncate">{f.name}</span>
                </span>
                <span className="font-mono text-[0.6rem] opacity-70">{(vaultMeta.counts[f.id] ?? 0).toLocaleString()}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="hidden lg:block font-mono text-[0.6rem] text-[#7c7099] leading-relaxed pt-2 border-t border-[#1e1630]">
          Drag to orbit · Scroll to zoom · Click any node to illuminate synaptic links.
        </div>
      </aside>

      {/* Center Stage: Interactive 3D Galaxy / Neuron Canvas + Node Inspector */}
      <main className="lg:col-span-6 relative min-h-0 overflow-hidden bg-[#06040a]">
        <canvas
          ref={canvasRef}
          onMouseDown={(e) => {
            rotRef.current.dragging = true;
            rotRef.current.lastX = e.clientX - e.currentTarget.getBoundingClientRect().left;
            rotRef.current.lastY = e.clientY - e.currentTarget.getBoundingClientRect().top;
          }}
          onMouseUp={() => {
            rotRef.current.dragging = false;
          }}
          onMouseLeave={() => {
            rotRef.current.dragging = false;
            setHoveredNodeId(null);
          }}
          onMouseMove={handleCanvasMove}
          onClick={handleCanvasClick}
          onWheel={(e) => {
            rotRef.current.zoom = Math.max(0.6, Math.min(1.9, rotRef.current.zoom - e.deltaY * 0.0008));
            scheduleDrawRef.current?.();
          }}
          className={`w-full h-full block ${hoveredNodeId !== null ? 'cursor-pointer' : 'cursor-grab'}`}
        />

        {/* Minimal Floating Node Data Card at Bottom */}
        {selectedNode ? (
          <div className="absolute bottom-3.5 left-3.5 right-3.5 bg-[#0b0812]/90 border border-[#facc15]/60 p-3.5 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 font-mono text-[0.6rem] uppercase">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedNode.color }} />
                <span className="text-[#facc15]">{selectedNode.folderName}</span>
                <span className="text-[#7c7099]">· {selectedNode.date}</span>
              </div>
              <div className="text-sm font-bold text-white truncate">{selectedNode.title}</div>
              <p className="text-xs text-[#c4b8e0] line-clamp-2">{selectedNode.snippet}</p>
            </div>
            <div className="flex flex-wrap sm:flex-col gap-1 shrink-0">
              <span className="font-mono text-[0.58rem] text-[#8f84ab] uppercase">LINKED NODES</span>
              <div className="flex gap-1">
                {selectedNode.links.slice(0, 3).map((lid) => (
                  <button
                    key={lid}
                    onClick={() => setSelectedNodeId(lid)}
                    className="px-2 py-0.5 bg-[#161026] hover:bg-[#facc15] hover:text-[#0b0812] border border-[#2c2244] font-mono text-[0.6rem] text-[#e5def7] transition-colors"
                  >
                    #{1000 + lid}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="absolute bottom-3.5 left-3.5 right-3.5 bg-[#0b0812]/90 border border-[#2c2244] p-3.5 backdrop-blur-sm flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#facc15] animate-pulse" />
            <span className="font-mono text-xs text-[#988eb0]">Loading sovereign galaxy nodes...</span>
          </div>
        )}
      </main>

      {/* Right Rail: Google-Style Local Search Engine */}
      <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#241b38] bg-[#0b0812] p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between shrink-0">
          <span className="text-xs font-bold text-white">
            <span className="text-[#facc15]">Mazzaroth</span> Local Search
          </span>
          <span className="font-mono text-[0.6rem] text-[#7c7099]">{searchResults.length} MATCHES</span>
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search offline database records..."
          className="w-full h-9 px-3 bg-[#130e20] border border-[#2c2244] focus:border-[#facc15] text-xs text-white placeholder-[#7c7099] focus:outline-none shrink-0"
        />

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
          {ftsHits.length > 0 && (
            <div className="space-y-1.5 pb-2 border-b border-[#241b38]">
              <div className="font-mono text-[0.58rem] text-[#34d399] uppercase">
                LIVE SQLITE FTS5 VAULT HITS ({ftsHits.length})
              </div>
              {ftsHits.map((hit) => (
                <div
                  key={hit.chunk_id}
                  className="p-2.5 border border-[#241b38] bg-[#100c1a] space-y-1"
                >
                  <div className="font-mono text-[0.58rem] text-[#facc15] truncate">
                    {hit.doc_title} · {hit.title_path}
                  </div>
                  <p className="text-[0.7rem] text-[#d4cceb] line-clamp-3 leading-relaxed">
                    {hit.text.slice(0, 220)}
                  </p>
                  <button
                    onClick={() => sendToAcademy({ title: hit.doc_title, content: hit.text, source: hit.title_path })}
                    className="mt-1 px-2 py-0.5 border border-[#facc15]/50 hover:bg-[#facc15] hover:text-[#07050c] text-[#facc15] font-mono text-[0.55rem] font-bold uppercase transition-colors"
                  >
                    Study in Academy ↗
                  </button>
                </div>
              ))}
            </div>
          )}
          {searchResults.map((item) => {
            const active = item.id === selectedNodeId;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedNodeId(item.id)}
                className={`w-full text-left p-2.5 border transition-colors ${
                  active
                    ? 'border-[#facc15] bg-[#181229]'
                    : 'border-[#241b38] bg-[#100c1a] hover:border-[#3d2f5e]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[0.58rem] text-[#8f84ab]">
                  <span style={{ color: item.color }}>{item.folderName}</span>
                  <span>{item.date}</span>
                </div>
                <div className="text-xs font-bold text-[#facc15] mt-0.5 truncate">{item.title}</div>
                <p className="text-[0.7rem] text-[#b8add1] mt-1 line-clamp-2 leading-relaxed">{item.snippet}</p>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
};

// ============================================================================
// 5. MODULE 2: CONSTELLATIONS & ASTRONOMY SUITE (4-Mode Atlas + Planet Focus)
// ============================================================================


export default DatabaseWorkspace;
