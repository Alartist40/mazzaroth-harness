import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { useSuite } from '../context/SuiteContext';
import { useCanvasActive } from '../hooks/useCanvasVisibility';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { awardHabitsXp, recordMasterySeal } from '../utils/habitsReward';
import { playClick, playStarHop, playSuccess, playToggle } from '../utils/sfx';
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
  { id: 'herbal', name: 'Herbal & Materia Medica', color: '#4ade80' },
  { id: 'flora-japan', name: 'Japan Flora', color: '#2dd4bf' },
  { id: 'pathfinders', name: 'Pathfinders & Youth', color: '#60a5fa' },
  { id: 'survival', name: 'Survival & Repair', color: '#34d399' },
  { id: 'gutenberg', name: 'Gutenberg Classics', color: '#fb923c' },
  { id: 'memory', name: 'Cognitive & Notes', color: '#c084fc' },
];

const DatabaseWorkspace: React.FC<{ initialQuery?: string }> = ({ initialQuery = '' }) => {
  const { powerMode, sendToAcademy, theme, lang } = useSuite();
  const isJa = lang === 'ja';
  const isCream = theme === 'cream';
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
  const [storyMode, setStoryMode] = useState<boolean>(false);
  const [activeMagnet, setActiveMagnet] = useState<string>('');
  const [blackHoleMode, setBlackHoleMode] = useState<boolean>(false);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const bhOffsetsRef = useRef<Map<number, { dx: number; dy: number; vx: number; vy: number }>>(new Map());

  useEffect(() => {
    if (!storyMode) return;
    let step = 0;
    const id = window.setInterval(() => {
      step += 1;
      setSelectedNodeId((cur) => {
        const curNode = nodes.find((n) => n.id === cur) || nodes[0];
        const nextId = curNode?.links?.[step % Math.max(1, curNode.links.length)] ?? nodes[(nodes.indexOf(curNode) + 1) % nodes.length]?.id ?? cur;
        return nextId;
      });
      rotRef.current.yaw += 0.38;
      playStarHop(step);
      scheduleDrawRef.current?.();
      if (step === 4) {
        playSuccess();
        recordMasterySeal('nebula', 'story_trail', 'Galaxy Concept Trail');
        awardHabitsXp(15, 5, 'Nebula Concept Trail');
      }
    }, 2000);
    return () => clearInterval(id);
  }, [storyMode]);

  useEffect(() => {
    if (initialQuery) setSearchQuery(initialQuery);
  }, [initialQuery]);

  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const onRefresh = () => {
      cachedLiveGalaxyNodes = null;
      cachedLiveGalaxyMeta = null;
      setRefreshTick((t) => t + 1);
    };
    window.addEventListener('mazzaroth:galaxy-refresh', onRefresh);
    return () => window.removeEventListener('mazzaroth:galaxy-refresh', onRefresh);
  }, []);

  useEffect(() => {
    if (cachedLiveGalaxyNodes && refreshTick === 0) return;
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
        worker.postMessage({ nodes: data.nodes, maxPerBucket: 540 });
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
  }, [refreshTick]);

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
  const hoveredNodeIdRef = useRef<number | null>(hoveredNodeId);
  const selectedNodeIdRef = useRef<number>(selectedNodeId);
  hoveredNodeIdRef.current = hoveredNodeId;
  selectedNodeIdRef.current = selectedNodeId;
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
    let lastFrame = 0;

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

    const frameInterval = powerMode === 'field' ? 48 : 33;
    const render = (ts = 0) => {
      if (ts && ts - lastFrame < frameInterval && !rotRef.current.dragging) {
        if (canvasActive) animId = requestAnimationFrame(render);
        return;
      }
      lastFrame = ts;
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
      if (!rotRef.current.dragging) {
        rotRef.current.yaw += powerMode === 'field' ? 0.0028 : 0.0022;
      }

      const cx = w * 0.5;
      const cy = h * 0.48;
      const radius = Math.min(w, h) * 0.42 * rotRef.current.zoom;
      const cosY = Math.cos(rotRef.current.yaw);
      const sinY = Math.sin(rotRef.current.yaw);
      const cosP = Math.cos(rotRef.current.pitch);
      const sinP = Math.sin(rotRef.current.pitch);

      if (isCream) {
        // Clean parchment backdrop — no overlay rings or axes
      } else if (morph < 0.5) {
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

      if (activeMagnet) {
        ctx.save();
        ctx.strokeStyle = 'rgba(78, 205, 196, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const projected: { node: DbNode; x: number; y: number; z: number; scale: number; magMatch: boolean }[] = [];
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const magMatch = !activeMagnet || n.title.toLowerCase().includes(activeMagnet) || n.snippet.toLowerCase().includes(activeMagnet) || n.folderId.toLowerCase().includes(activeMagnet);
        let px0 = n.gx + (n.nx - n.gx) * morph;
        let py0 = n.gy + (n.ny - n.gy) * morph;
        let pz0 = n.gz + (n.nz - n.gz) * morph;
        if (activeMagnet && magMatch) {
          const ang = (n.id * 0.618) % (Math.PI * 2);
          px0 = px0 * 0.35 + Math.cos(ang) * 0.48;
          py0 = py0 * 0.35 + Math.sin(ang) * 0.48;
          pz0 = pz0 * 0.35;
        }

        const x1 = px0 * cosY - pz0 * sinY;
        const z1 = px0 * sinY + pz0 * cosY;
        const y2 = py0 * cosP - z1 * sinP;
        const z2 = py0 * sinP + z1 * cosP;

        const persp = 2.6 / (2.6 + z2);
        let px = cx + x1 * radius * persp;
        let py = cy + y2 * radius * persp;
        if (blackHoleMode) {
          let st = bhOffsetsRef.current.get(n.id);
          if (!st) {
            st = { dx: 0, dy: 0, vx: 0, vy: 0 };
            bhOffsetsRef.current.set(n.id, st);
          }
          const h = pointerPosRef.current;
          if (h) {
            const rx = px + st.dx - h.x;
            const ry = py + st.dy - h.y;
            const dd = Math.hypot(rx, ry);
            const R = 95;
            if (dd < R && dd > 0.01) {
              const f = Math.pow(1 - dd / R, 2) * 7.2;
              st.vx += (rx / dd) * f;
              st.vy += (ry / dd) * f;
            }
          }
          st.vx = (st.vx - st.dx * 0.055) * 0.84;
          st.vy = (st.vy - st.dy * 0.055) * 0.84;
          st.dx += st.vx;
          st.dy += st.vy;
          if (Math.abs(st.dx) < 0.05 && Math.abs(st.dy) < 0.05 && Math.abs(st.vx) < 0.02 && Math.abs(st.vy) < 0.02) {
            st.dx = 0; st.dy = 0; st.vx = 0; st.vy = 0;
          }
          px += st.dx;
          py += st.dy;
        }
        projected.push({
          node: n,
          x: px,
          y: py,
          z: z2,
          scale: persp,
          magMatch
        });
      }

      projectedRef.current = projected;
      const byId = new Map<number, { node: DbNode; x: number; y: number; z: number; scale: number }>();
      projected.forEach((p) => byId.set(p.node.id, p));

      const focusId = hoveredNodeIdRef.current !== null ? hoveredNodeIdRef.current : selectedNodeIdRef.current;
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

        if (isFocus || isLinked || (powerMode !== 'field' && n.id % 9 === 0)) {
          ctx.globalAlpha = isFocus ? 0.35 : isLinked ? 0.25 : 0.12;
          ctx.fillStyle = n.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(3.5, baseR * 2.5), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = folderOk && queryOk && p.magMatch ? (isFocus || isLinked ? 1.0 : 0.84) : 0.1;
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

          const wave = (performance.now() * 0.0014) % 1;
          ctx.save();
          ctx.globalAlpha = (1 - wave) * 0.65;
          ctx.strokeStyle = n.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, baseR + 6 + wave * 34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;

      if (blackHoleMode && pointerPosRef.current) {
        const { x: hx, y: hy } = pointerPosRef.current;
        ctx.save();
        const grad = ctx.createRadialGradient(hx, hy, 4, hx, hy, 42);
        grad.addColorStop(0, 'rgba(6, 4, 12, 0.88)');
        grad.addColorStop(0.6, 'rgba(139, 92, 246, 0.18)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(hx, hy, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(240, 204, 102, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(hx, hy, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Keep smooth rotation + link pulse + Black Hole lens active while visible (paused off-screen via useCanvasActive)
      if (canvasActive) {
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
  }, [nodes, activeFolder, searchQuery, topology, powerMode, canvasActive, isCream, activeMagnet, blackHoleMode]);

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    pointerPosRef.current = { x: mx, y: my };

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
      playToggle();
      setSelectedNodeId(hoveredNodeId);
    }
  };

  return (
    <div className={`flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
      {/* Left Rail: Minimal Topology & Folder Filter */}
      <aside className={`lg:col-span-2 border-b lg:border-b-0 lg:border-r p-3.5 flex flex-col justify-between min-h-0 overflow-hidden ${isCream ? 'border-[#2B241C]/35 bg-[#EAD9B7]/70' : 'border-[#EBE4D6]/20 bg-[#17141E]/85'}`}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className={`font-mono text-xs font-bold tracking-wider ${isCream ? 'text-[#9A6F14]' : 'text-[#F0CC66]'}`}>mazzaroth.db</span>
            <span className="font-mono text-[0.6rem] opacity-65">{(vaultMeta.totalVaultNodes || nodes.length).toLocaleString()} NODES</span>
          </div>

          <div className={`grid grid-cols-2 border ${isCream ? 'border-[#2B241C]/45 bg-[#EFE0BF]/80' : 'border-[#EBE4D6]/25 bg-[#1C1922]'}`}>
            <button
              onClick={() => setTopology('galaxy')}
              className={`py-1.5 font-mono text-[0.65rem] font-bold uppercase transition-colors ${
                topology === 'galaxy'
                  ? isCream ? 'bg-[#D7C094]/85 text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {isJa ? '銀河' : 'GALAXY'}
            </button>
            <button
              onClick={() => setTopology('neuron')}
              className={`py-1.5 font-mono text-[0.65rem] font-bold uppercase transition-colors ${
                topology === 'neuron'
                  ? isCream ? 'bg-[#D7C094]/85 text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {isJa ? 'ニューロン' : 'NEURON'}
            </button>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => setActiveFolder('all')}
              className={`w-full text-left px-2.5 py-1.5 font-mono text-[0.65rem] flex items-center justify-between transition-colors ${
                activeFolder === 'all'
                  ? isCream ? 'bg-[#D7C094]/70 text-[#221C16] font-bold' : 'bg-[#231F2C] text-[#F0CC66] font-bold'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              <span>{isJa ? '全クラスター' : 'ALL CLUSTERS'}</span>
              <span>{(vaultMeta.totalVaultNodes || nodes.length).toLocaleString()}</span>
            </button>
            {DB_FOLDERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFolder(f.id)}
                className={`w-full text-left px-2.5 py-1.5 text-xs flex items-center justify-between transition-colors ${
                  activeFolder === f.id
                    ? isCream ? 'bg-[#D7C094]/60 text-[#221C16] font-semibold' : 'bg-[#231F2C] text-white font-semibold'
                    : 'opacity-75 hover:opacity-100'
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

        <div className={`hidden lg:block font-mono text-[0.6rem] opacity-65 leading-relaxed pt-2 border-t ${isCream ? 'border-[#2B241C]/25' : 'border-[#EBE4D6]/15'}`}>
          Drag to orbit · Scroll to zoom · Click any node to illuminate synaptic links.
        </div>
      </aside>

      {/* Center Stage: Interactive 3D Galaxy / Neuron Canvas + Node Inspector */}
      <main className={`lg:col-span-6 relative min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6]' : 'bg-[#141218]'}`}>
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
            pointerPosRef.current = null;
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

        {/* Top-Left Concept Trail & Tactile Clustering Magnets */}
        <div className={`absolute top-3 left-3 flex flex-wrap items-center gap-1.5 border p-1.5 backdrop-blur-sm max-w-[92%] ${
          isCream ? 'bg-[#EFE0BF]/90 border-[#2B241C]/50 text-[#221C16]' : 'bg-[#18151F]/90 border-[#EBE4D6]/25 text-[#F2ECE1]'
        }`}>
          <button
            onClick={() => {
              playToggle();
              setBlackHoleMode((b) => !b);
              bhOffsetsRef.current.clear();
            }}
            className={`px-2 py-0.5 border font-mono text-[0.6rem] uppercase transition-colors ${
              blackHoleMode
                ? 'border-[#8b5cf6] bg-[#8b5cf6] text-white font-bold'
                : isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
            }`}
            title="Black Hole Mode: cursor parts stars & nodes like a gravitational lens"
          >
            {blackHoleMode ? '● BLACK HOLE' : '○ BLACK HOLE'}
          </button>
          <button
            onClick={() => {
              playToggle();
              setStoryMode((s) => !s);
            }}
            className={`px-2 py-0.5 border font-mono text-[0.58rem] font-bold uppercase transition-colors ${
              storyMode
                ? isCream ? 'border-[#2F6F4E] bg-[#2F6F4E] text-[#EFE1C6]' : 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218]'
                : 'border-current/25 hover:border-current'
            }`}
          >
            {storyMode ? '■ STOP TRAIL' : '▶ FOLLOW TRAIL'}
          </button>
          <span className="font-mono text-[0.55rem] opacity-55 px-1">MAGNETS:</span>
          {(['water', 'prophecy', 'first aid', 'scripture', 'survival'] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                playClick();
                setActiveMagnet((cur) => (cur === m ? '' : m));
              }}
              className={`px-2 py-0.5 border font-mono text-[0.55rem] uppercase transition-colors ${
                activeMagnet === m
                  ? isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16] font-bold' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold'
                  : 'border-current/20 opacity-75 hover:opacity-100'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Minimal Floating Node Data Card at Bottom */}
        {selectedNode ? (
          <div className={`absolute bottom-3.5 left-3.5 right-3.5 border p-3.5 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isCream ? 'bg-[#EFE0BF]/90 border-[#2B241C]/50 text-[#221C16]' : 'bg-[#18151F]/92 border-[#EBE4D6]/25 text-[#F2ECE1]'
          }`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 font-mono text-[0.6rem] uppercase">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedNode.color }} />
                <span className="font-bold">{selectedNode.folderName}</span>
                <span className="opacity-60">· {selectedNode.date}</span>
              </div>
              <div className="text-sm font-bold truncate">{selectedNode.title}</div>
              <p className="text-xs opacity-80 line-clamp-2">{selectedNode.snippet}</p>
            </div>
            <div className="flex flex-wrap sm:flex-col gap-1 shrink-0">
              <span className="font-mono text-[0.58rem] opacity-65 uppercase">LINKED NODES</span>
              <div className="flex gap-1">
                {selectedNode.links.slice(0, 3).map((lid) => (
                  <button
                    key={lid}
                    onClick={() => setSelectedNodeId(lid)}
                    className={`px-2 py-0.5 border font-mono text-[0.6rem] transition-colors ${
                      isCream ? 'bg-[#F4E6C9] border-[#2B241C]/45 hover:bg-[#262019] hover:text-[#F6EFE0]' : 'bg-[#231F2C] border-[#EBE4D6]/25 hover:bg-[#F0CC66] hover:text-[#141218]'
                    }`}
                  >
                    #{1000 + lid}
                  </button>
                ))}
                <button
                  onClick={() => {
                    playSuccess();
                    const packNodes = nodes.filter((n) => activeFolder === 'all' || n.folderId === activeFolder).slice(0, 120);
                    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), cluster: activeFolder, nodes: packNodes }, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `nebula-${activeFolder}.mazzaroth-pack.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className={`px-2 py-0.5 border font-mono text-[0.6rem] font-bold uppercase ${
                    isCream ? 'border-[#2F6F4E] text-[#2F6F4E]' : 'border-[#4ECDC4] text-[#4ECDC4]'
                  }`}
                  title="Export Time-Capsule Pack (.mazzaroth-pack.json)"
                >
                  CAPSULE ↗
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className={`absolute bottom-3.5 left-3.5 right-3.5 border p-3.5 backdrop-blur-sm flex items-center gap-2.5 ${isCream ? 'bg-[#EFE0BF]/90 border-[#2B241C]/45' : 'bg-[#18151F]/90 border-[#EBE4D6]/25'}`}>
            <span className="w-2 h-2 rounded-full bg-[#E6C25A] animate-pulse" />
            <span className="font-mono text-xs opacity-75">Loading sovereign galaxy nodes...</span>
          </div>
        )}
      </main>

      {/* Right Rail: Mazzaroth Local Search */}
      <aside className={`lg:col-span-4 border-t lg:border-t-0 lg:border-l p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden ${isCream ? 'border-[#2B241C]/35 bg-[#EAD9B7]/70' : 'border-[#EBE4D6]/20 bg-[#17141E]/85'}`}>
        <div className="flex items-center justify-between shrink-0">
          <span className="text-xs font-bold">
            <span className={isCream ? 'text-[#9A6F14]' : 'text-[#F0CC66]'}>Mazzaroth</span> Local Search
          </span>
          <span className="font-mono text-[0.6rem] opacity-65">{searchResults.length} MATCHES</span>
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search offline database records..."
          className={`w-full h-9 px-3 border text-xs placeholder:opacity-55 focus:outline-none shrink-0 ${
            isCream ? 'bg-[#F3E5C8] border-[#2B241C]/45 text-[#221C16]' : 'bg-[#1C1922] border-[#EBE4D6]/25 text-[#F2ECE1]'
          }`}
        />

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
          {ftsHits.length > 0 && (
            <div className="space-y-1.5 pb-2 border-b border-current/15">
              <div className="font-mono text-[0.58rem] text-[#3A8F62] font-bold uppercase">
                LIVE SQLITE FTS5 VAULT HITS ({ftsHits.length})
              </div>
              {ftsHits.map((hit) => (
                <div
                  key={hit.chunk_id}
                  className={`p-2.5 border space-y-1 ${isCream ? 'border-[#2B241C]/35 bg-[#F3E5C8]/80' : 'border-[#EBE4D6]/20 bg-[#1C1922]'}`}
                >
                  <div className="font-mono text-[0.58rem] font-bold truncate">{hit.doc_title} · {hit.title_path}</div>
                  <p className="text-[0.7rem] opacity-80 line-clamp-3 leading-relaxed">{hit.text.slice(0, 220)}</p>
                  <button
                    onClick={() => sendToAcademy({ title: hit.doc_title, content: hit.text, source: hit.title_path })}
                    className={`mt-1 px-2 py-0.5 border font-mono text-[0.55rem] font-bold uppercase transition-colors ${
                      isCream ? 'border-[#2B241C]/45 hover:bg-[#262019] hover:text-[#F6EFE0]' : 'border-[#F0CC66]/50 text-[#F0CC66] hover:bg-[#F0CC66] hover:text-[#141218]'
                    }`}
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
                    ? isCream ? 'border-[#9A6F14] bg-[#E6C25A]/25' : 'border-[#F0CC66] bg-[#231F2C]'
                    : isCream ? 'border-[#2B241C]/30 bg-[#F3E5C8]/75 hover:border-[#2B241C]/65' : 'border-[#EBE4D6]/20 bg-[#1C1922] hover:border-[#F0CC66]/60'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[0.58rem] opacity-75">
                  <span style={{ color: isCream ? '#221C16' : item.color }}>{item.folderName}</span>
                  <span>{item.date}</span>
                </div>
                <div className="text-xs font-bold mt-0.5 truncate">{item.title}</div>
                <p className="text-[0.7rem] opacity-75 mt-1 line-clamp-2 leading-relaxed">{item.snippet}</p>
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
