import React, { useState, useEffect, useRef } from 'react';
import { useCanvasActive } from '../hooks/useCanvasVisibility';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { SttMicButton } from '../components/VoiceControls';
import { SpriteCropper } from '../components/SpriteCropper';
import { awardHabitsXp, recordMasterySeal } from '../utils/habitsReward';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

interface MeshNode {
  id: string;
  name: string;
  shape: 'cube' | 'sphere' | 'cylinder' | 'cone' | 'torus';
  x: number;
  y: number;
  z: number;
  scale: number;
  color: string;
}

const INITIAL_SCENE: MeshNode[] = [
  { id: 'm1', name: 'Core Pedestal', shape: 'cylinder', x: 0, y: -0.9, z: 0, scale: 1.35, color: '#38bdf8' },
  { id: 'm2', name: 'Astrolabe Ring', shape: 'torus', x: 0, y: 0.2, z: 0, scale: 1.15, color: '#facc15' },
  { id: 'm3', name: 'Central Orb', shape: 'sphere', x: 0, y: 0.2, z: 0, scale: 0.55, color: '#c084fc' },
];

const NOVA_BLUEPRINTS: { id: string; label: string; nodes: MeshNode[] }[] = [
  {
    id: 'shelter',
    label: 'A-Frame Camp Shelter',
    nodes: [
      { id: 's1', name: 'Ground Mat', shape: 'cube', x: 0, y: -1.1, z: 0, scale: 1.8, color: '#5c4328' },
      { id: 's2', name: 'Ridge Pole', shape: 'cylinder', x: 0, y: 0.2, z: 0, scale: 0.5, color: '#b45309' },
      { id: 's3', name: 'Tarp Canopy', shape: 'cone', x: 0, y: 0.5, z: 0, scale: 1.7, color: '#2f6f4e' },
      { id: 's4', name: 'Campfire Core', shape: 'sphere', x: 1.4, y: -0.8, z: 0.8, scale: 0.45, color: '#f97316' },
    ],
  },
  {
    id: 'ark',
    label: 'Ark of the Covenant',
    nodes: [
      { id: 'a1', name: 'Acacia Chest', shape: 'cube', x: 0, y: -0.4, z: 0, scale: 1.4, color: '#d97706' },
      { id: 'a2', name: 'Mercy Seat', shape: 'cube', x: 0, y: 0.35, z: 0, scale: 1.45, color: '#facc15' },
      { id: 'a3', name: 'Left Cherub', shape: 'cone', x: -0.55, y: 0.9, z: 0, scale: 0.55, color: '#fde047' },
      { id: 'a4', name: 'Right Cherub', shape: 'cone', x: 0.55, y: 0.9, z: 0, scale: 0.55, color: '#fde047' },
      { id: 'a5', name: 'Carrying Pole L', shape: 'cylinder', x: 0, y: -0.55, z: 0.8, scale: 0.3, color: '#eab308' },
    ],
  },
  {
    id: 'bridge',
    label: 'Pathfinder Suspension Bridge',
    nodes: [
      { id: 'b1', name: 'Left Pylon', shape: 'cylinder', x: -1.4, y: 0, z: 0, scale: 0.65, color: '#78716c' },
      { id: 'b2', name: 'Right Pylon', shape: 'cylinder', x: 1.4, y: 0, z: 0, scale: 0.65, color: '#78716c' },
      { id: 'b3', name: 'Deck Plank W', shape: 'cube', x: -0.6, y: -0.4, z: 0, scale: 0.75, color: '#a16207' },
      { id: 'b4', name: 'Deck Plank C', shape: 'cube', x: 0, y: -0.45, z: 0, scale: 0.75, color: '#ca8a04' },
      { id: 'b5', name: 'Deck Plank E', shape: 'cube', x: 0.6, y: -0.4, z: 0, scale: 0.75, color: '#a16207' },
      { id: 'b6', name: 'Anchor Ring', shape: 'torus', x: 0, y: 0.5, z: 0, scale: 0.9, color: '#38bdf8' },
    ],
  },
  {
    id: 'lantern',
    label: 'Field Signal Lantern',
    nodes: [
      { id: 'l1', name: 'Fuel Base', shape: 'cylinder', x: 0, y: -0.9, z: 0, scale: 1.0, color: '#475569' },
      { id: 'l2', name: 'Glass Globe', shape: 'sphere', x: 0, y: 0, z: 0, scale: 0.85, color: '#fef08a' },
      { id: 'l3', name: 'Vent Cap', shape: 'cone', x: 0, y: 0.85, z: 0, scale: 0.85, color: '#334155' },
      { id: 'l4', name: 'Bail Handle', shape: 'torus', x: 0, y: 1.25, z: 0, scale: 0.65, color: '#94a3b8' },
    ],
  },
];

const NovaWorkspace: React.FC = () => {
  const { theme, tr } = useSuite();
  const isCream = theme === 'cream';
  const [scene, setScene] = useState<MeshNode[]>(INITIAL_SCENE);
  const [selectedId, setSelectedId] = useState<string>('m2');
  const [wireframe, setWireframe] = useState(false);
  const [snapGrid, setSnapGrid] = useState(true);
  const [renderMode, setRenderMode] = useState<'clay' | 'blueprint' | 'turntable'>('clay');
  const [activeChallengeIdx, setActiveChallengeIdx] = useState(0);
  const [claimedChallenges, setClaimedChallenges] = useState<string[]>([]);
  const [buildStep, setBuildStep] = useState<number>(99);
  const [novaTab, setNovaTab] = useState<'3d' | 'sprite'>('3d');
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('Offline procedural 3D mesh engine ready');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasActive = useCanvasActive(canvasRef);
  const rotRef = useRef({ yaw: 0.5, pitch: 0.35, dragging: false, lx: 0, ly: 0 });

  const selected = scene.find((m) => m.id === selectedId) || scene[0];

  const synthesizeText = (raw: string) => {
    const q = raw.trim().toLowerCase();
    if (!q) return;
    // Support Sculta-style declarative pipe DSL (e.g. "box(1.4) | cylinder(0.8) | cone(1.0) | stack")
    if (q.includes('|') || /^(box|cube|cylinder|pillar|cone|sphere|torus|ring)\s*\(/.test(q)) {
      const stages = q.split('|').map((s) => s.trim()).filter(Boolean);
      const shouldStack = stages.some((s) => s === 'stack');
      const colors = ['#facc15', '#38bdf8', '#c084fc', '#34d399', '#fb923c', '#f472b6'];
      const built: MeshNode[] = [];
      let yCursor = -0.9;
      stages.forEach((st, idx) => {
        if (st === 'stack' || st === 'bevel') return;
        const m = st.match(/^([a-z]+)(?:\(([^)]*)\))?/);
        const cmd = m?.[1] || 'cube';
        const scaleArg = m?.[2] ? parseFloat(m[2].split(',')[0]) : 0.85;
        const sc = Number.isFinite(scaleArg) ? Math.min(2.4, Math.max(0.25, scaleArg)) : 0.85;
        const shape: MeshNode['shape'] =
          cmd === 'cylinder' || cmd === 'pillar' ? 'cylinder'
          : cmd === 'cone' || cmd === 'roof' ? 'cone'
          : cmd === 'torus' || cmd === 'ring' ? 'torus'
          : cmd === 'sphere' || cmd === 'orb' ? 'sphere'
          : 'cube';
        built.push({
          id: `pipe-${Date.now()}-${idx}`,
          name: `${cmd} (${sc.toFixed(1)})`,
          shape,
          x: shouldStack ? 0 : Number(((idx - 1) * 0.85).toFixed(2)),
          y: shouldStack ? Number(yCursor.toFixed(2)) : 0,
          z: 0,
          scale: sc,
          color: colors[(scene.length + idx) % colors.length],
        });
        yCursor += sc * 0.82;
      });
      if (built.length) {
        playSuccess();
        setScene((prev) => [...prev, ...built]);
        setSelectedId(built[0].id);
        setPrompt('');
        setStatus(`Pipe DSL built ${built.length} part(s)${shouldStack ? ' (stacked)' : ''}`);
        return;
      }
    }

    const shape: MeshNode['shape'] = q.includes('ring') || q.includes('torus')
      ? 'torus'
      : q.includes('cone') || q.includes('spire') || q.includes('pyramid') || q.includes('roof')
      ? 'cone'
      : q.includes('pillar') || q.includes('cylinder') || q.includes('tower')
      ? 'cylinder'
      : q.includes('box') || q.includes('cube') || q.includes('wall') || q.includes('base')
      ? 'cube'
      : 'sphere';
    const colors = ['#facc15', '#38bdf8', '#c084fc', '#34d399', '#fb923c', '#f472b6'];
    const snap = (v: number) => (snapGrid ? Math.round(v * 2) / 2 : Number(v.toFixed(2)));
    const node: MeshNode = {
      id: `m-${Date.now()}`,
      name: raw.trim().slice(0, 28),
      shape,
      x: snap((Math.random() - 0.5) * 2),
      y: snap((Math.random() - 0.5) * 1.5),
      z: snap((Math.random() - 0.5) * 2),
      scale: 0.75,
      color: colors[scene.length % colors.length],
    };
    playSuccess();
    setScene((prev) => [...prev, node]);
    setSelectedId(node.id);
    setPrompt('');
    setStatus(`Synthesized ${shape} "${node.name}"`);
  };

  const generateFromPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    synthesizeText(prompt);
  };

  const exportObj = () => {
    const lines = ['# Mazzaroth Nova Procedural 3D Export (.obj)'];
    let vOff = 1;
    scene.forEach((m) => {
      lines.push(`o ${m.name.replace(/\s+/g, '_')}`);
      const s = m.scale * 0.5;
      const verts = [
        [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
        [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
      ];
      verts.forEach(([vx, vy, vz]) => lines.push(`v ${(m.x + vx).toFixed(3)} ${(m.y + vy).toFixed(3)} ${(m.z + vz).toFixed(3)}`));
      const faces = [[0,1,2,3],[4,5,6,7],[0,1,5,4],[2,3,7,6],[0,3,7,4],[1,2,6,5]];
      faces.forEach(([a,b,c,d]) => lines.push(`f ${vOff+a} ${vOff+b} ${vOff+c} ${vOff+d}`));
      vOff += 8;
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mazzaroth-nova-scene.obj';
    a.click();
    setStatus(`Exported ${scene.length} meshes to mazzaroth-nova-scene.obj`);
  };

  const exportStl = () => {
    const lines = ['solid mazzaroth_nova'];
    const tris = [
      [0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6],
      [0, 5, 1], [0, 4, 5], [2, 7, 3], [2, 6, 7],
      [0, 3, 7], [0, 7, 4], [1, 5, 6], [1, 6, 2],
    ];
    scene.forEach((m) => {
      const s = m.scale * 0.5;
      const v = [
        [m.x - s, m.y - s, m.z - s], [m.x + s, m.y - s, m.z - s], [m.x + s, m.y + s, m.z - s], [m.x - s, m.y + s, m.z - s],
        [m.x - s, m.y - s, m.z + s], [m.x + s, m.y - s, m.z + s], [m.x + s, m.y + s, m.z + s], [m.x - s, m.y + s, m.z + s],
      ];
      tris.forEach(([a, b, c]) => {
        lines.push('  facet normal 0 0 1');
        lines.push('    outer loop');
        lines.push(`      vertex ${v[a][0].toFixed(3)} ${v[a][1].toFixed(3)} ${v[a][2].toFixed(3)}`);
        lines.push(`      vertex ${v[b][0].toFixed(3)} ${v[b][1].toFixed(3)} ${v[b][2].toFixed(3)}`);
        lines.push(`      vertex ${v[c][0].toFixed(3)} ${v[c][1].toFixed(3)} ${v[c][2].toFixed(3)}`);
        lines.push('    endloop');
        lines.push('  endfacet');
      });
    });
    lines.push('endsolid mazzaroth_nova');
    const blob = new Blob([lines.join('\n')], { type: 'model/stl' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mazzaroth-nova-scene.stl';
    a.click();
    playSuccess();
    setStatus(`Exported watertight .STL (${scene.length} parts)`);
  };

  const exportBlueprintSvg = () => {
    const front = scene.map((m) => {
      const x = 140 + m.x * 38;
      const y = 130 - m.y * 38;
      const r = m.scale * 22;
      return m.shape === 'sphere' || m.shape === 'torus'
        ? `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#0f172a" stroke-width="1.4"/>`
        : `<rect x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" fill="none" stroke="#0f172a" stroke-width="1.4"/>`;
    }).join('');
    const top = scene.map((m) => {
      const x = 420 + m.x * 38;
      const y = 130 + m.z * 38;
      const r = m.scale * 22;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#1e40af" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 260"><rect width="560" height="260" fill="#f8f4ea"/><text x="20" y="22" font-family="monospace" font-size="11" font-weight="bold">MAZZAROTH NOVA · ORTHOGRAPHIC BLUEPRINT (${scene.length} PARTS)</text><text x="110" y="245" font-family="monospace" font-size="10">FRONT ELEVATION (X/Y)</text><text x="390" y="245" font-family="monospace" font-size="10">TOP PLAN (X/Z)</text><line x1="280" y1="32" x2="280" y2="235" stroke="#94a3b8" stroke-dasharray="4 4"/>${front}${top}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nova-blueprint.svg';
    a.click();
    playSuccess();
    setStatus('Exported dimensioned .SVG orthographic blueprint');
  };

  const sendBomToLedger = () => {
    try {
      const raw = localStorage.getItem('mazzaroth_ledger_stock_v2');
      const existing = raw ? JSON.parse(raw) : [];
      const newItems = scene.map((m, idx) => ({
        id: `nova-bom-${Date.now()}-${idx}`,
        tab: 'kit',
        name: `[Nova 3D] ${m.name} (${m.shape})`,
        count: 1,
        unit: `scale ${m.scale.toFixed(1)}`,
        kcalPerUnit: 0,
        litersPerUnit: 0,
        expiry: '2035-01',
        location: 'Nova Workshop BOM',
        note: `Coords (${m.x.toFixed(1)}, ${m.y.toFixed(1)}, ${m.z.toFixed(1)})`,
      }));
      localStorage.setItem('mazzaroth_ledger_stock_v2', JSON.stringify([...newItems, ...existing]));
      playSuccess();
      setStatus(`✓ Sent ${scene.length} BOM parts to Ledger (03 · Go-Bag & Kits)`);
    } catch {}
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let animId = 0;
    let lastFrame = 0;

    const draw = (ts = 0) => {
      if (ts && ts - lastFrame < 33 && !rotRef.current.dragging) {
        if (canvasActive && renderMode === 'turntable') animId = requestAnimationFrame(draw);
        return;
      }
      lastFrame = ts;
      const parent = canvas.parentElement;
      if (parent) {
        const r = parent.getBoundingClientRect();
        if (canvas.width !== Math.floor(r.width) || canvas.height !== Math.floor(r.height)) {
          canvas.width = Math.max(1, Math.floor(r.width));
          canvas.height = Math.max(1, Math.floor(r.height));
        }
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#07050c';
      ctx.fillRect(0, 0, w, h);

      if (!rotRef.current.dragging) rotRef.current.yaw += 0.004;
      const { yaw, pitch } = rotRef.current;
      const cx = w * 0.5;
      const cy = h * 0.52;
      const unit = Math.min(w, h) * 0.16;

      const proj = (x: number, y: number, z: number) => {
        const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
        const z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
        const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
        const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
        const p = 3.2 / (3.2 + z2);
        return { x: cx + x1 * unit * p, y: cy - y2 * unit * p, z: z2, p };
      };

      // Ground grid
      ctx.strokeStyle = 'rgba(148,163,184,0.12)';
      ctx.lineWidth = 1;
      for (let g = -3; g <= 3; g++) {
        const a = proj(g, -1.4, -3); const b = proj(g, -1.4, 3);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        const c = proj(-3, -1.4, g); const d = proj(3, -1.4, g);
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
      }

      if (renderMode === 'turntable' && !rotRef.current.dragging) {
        rotRef.current.yaw += 0.012;
      }

      // Draw meshes back-to-front (respecting Assembly Build Steps)
      const sorted = [...scene.slice(0, Math.max(1, buildStep))]
        .map((m) => ({ m, c: proj(m.x, m.y, m.z) }))
        .sort((a, b) => b.c.z - a.c.z);

      const isBp = renderMode === 'blueprint';
      sorted.forEach(({ m, c }) => {
        const r = m.scale * unit * 0.42 * c.p;
        const isSel = m.id === selectedId;
        ctx.strokeStyle = isBp ? '#38bdf8' : isSel ? '#ffffff' : m.color;
        ctx.fillStyle = wireframe || isBp ? 'transparent' : `${m.color}44`;
        ctx.lineWidth = isSel ? 2.2 : isBp ? 1.6 : 1.4;
        ctx.beginPath();
        if (m.shape === 'torus') {
          ctx.ellipse(c.x, c.y, r * 1.3, r * 0.55, 0.2, 0, Math.PI * 2);
        } else if (m.shape === 'cube') {
          ctx.rect(c.x - r * 0.85, c.y - r * 0.85, r * 1.7, r * 1.7);
        } else if (m.shape === 'cone') {
          ctx.moveTo(c.x, c.y - r * 1.1); ctx.lineTo(c.x - r, c.y + r * 0.9); ctx.lineTo(c.x + r, c.y + r * 0.9); ctx.closePath();
        } else if (m.shape === 'cylinder') {
          ctx.roundRect(c.x - r * 0.85, c.y - r * 0.6, r * 1.7, r * 1.2, 10);
        } else {
          ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        }
        if (!wireframe && !isBp) ctx.fill();
        ctx.stroke();

        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillStyle = isBp ? '#7dd3fc' : isSel ? '#facc15' : '#cbd5e1';
        ctx.fillText(m.name, c.x + r + 8, c.y + 3);
      });

      if (canvasActive && (rotRef.current.dragging || renderMode === 'turntable')) {
        animId = requestAnimationFrame(draw);
      }
    };

    if (canvasActive) animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [scene, selectedId, wireframe, canvasActive, renderMode, snapGrid, buildStep]);

  return (
    <div className={`flex-1 flex flex-col min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
      <div className={`flex items-center justify-between px-4 py-1.5 border-b font-mono text-[10px] shrink-0 ${
        isCream ? 'border-[#2B241C]/35 bg-[#EAD9B7]/85' : 'border-[#EBE4D6]/20 bg-[#18161E]/90'
      }`}>
        <span className="font-bold uppercase tracking-wider opacity-80">NOVA CREATION SUITE</span>
        <div className="flex gap-1.5">
          <button
            onClick={() => { playToggle(); setNovaTab('3d'); }}
            className={`px-2.5 py-0.5 border font-bold uppercase ${novaTab === '3d' ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]' : 'border-current/25 opacity-75'}`}
          >
            3D STUDIO
          </button>
          <button
            onClick={() => { playToggle(); setNovaTab('sprite'); }}
            className={`px-2.5 py-0.5 border font-bold uppercase ${novaTab === 'sprite' ? 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218]' : 'border-current/25 opacity-75'}`}
          >
            SPRITE CROPPER
          </button>
        </div>
      </div>
      {novaTab === 'sprite' ? (
        <SpriteCropper isCream={isCream} />
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
      <aside className={`lg:col-span-3 border-r p-4 flex flex-col gap-3 min-h-0 overflow-hidden ${isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/75' : 'border-[#EBE4D6]/20 bg-[#18161E]/85'}`}>
        <div className={`font-mono text-xs font-bold uppercase ${isCream ? 'text-[#2F6F4E]' : 'text-[#6FE0A4]'}`}>{tr('novaTree')} ({scene.length})</div>
        <label className="block space-y-1 font-mono text-[10px] shrink-0">
          <div className="flex justify-between opacity-75">
            <span>BUILD STEPS</span>
            <span>{Math.min(scene.length, buildStep)} / {scene.length}</span>
          </div>
          <input
            type="range"
            min={1}
            max={Math.max(1, scene.length)}
            value={Math.min(scene.length, buildStep)}
            onChange={(e) => setBuildStep(Number(e.target.value))}
            className="w-full accent-[#F0CC66]"
          />
        </label>
        <div className="grid grid-cols-2 gap-1.5 shrink-0">
          {([
            ['Tent', [{ id: 'p1', name: 'Tent Base', shape: 'cube', x: 0, y: -0.4, z: 0, scale: 1.3, color: '#D97742' }, { id: 'p2', name: 'Canopy', shape: 'cone', x: 0, y: 0.7, z: 0, scale: 1.4, color: '#E5B84B' }]],
            ['Compass', [{ id: 'p1', name: 'Dial Ring', shape: 'torus', x: 0, y: 0, z: 0, scale: 1.4, color: '#38bdf8' }, { id: 'p2', name: 'Core Jewel', shape: 'sphere', x: 0, y: 0, z: 0, scale: 0.45, color: '#facc15' }]],
            ['Rocket', [{ id: 'p1', name: 'Fuselage', shape: 'cylinder', x: 0, y: -0.1, z: 0, scale: 1.1, color: '#E6E2F0' }, { id: 'p2', name: 'Nose Cone', shape: 'cone', x: 0, y: 1.0, z: 0, scale: 0.85, color: '#ef4444' }]],
            ['Beacon', [{ id: 'p1', name: 'Tower', shape: 'cylinder', x: 0, y: -0.2, z: 0, scale: 1.0, color: '#94a3b8' }, { id: 'p2', name: 'Lantern', shape: 'sphere', x: 0, y: 0.9, z: 0, scale: 0.55, color: '#facc15' }]],
          ] as const).map(([label, preset]) => (
            <button
              key={label}
              onClick={() => {
                setScene(preset.map((p) => ({ ...p })));
                setSelectedId(preset[0].id);
                setStatus(`Loaded "${label}" 3D preset`);
              }}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6] hover:bg-[#D7C094]' : 'border-[#EBE4D6]/20 bg-[#141218] hover:border-[#F0CC66]'
              }`}
            >
              + {label}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
          {scene.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedId(m.id)}
              className={`w-full text-left p-2.5 border text-xs flex items-center justify-between transition-colors ${
                selectedId === m.id
                  ? isCream ? 'border-[#2B241C]/65 bg-[#E4D1AD]' : 'border-[#F0CC66]/70 bg-[#22202B]'
                  : isCream ? 'border-[#2B241C]/30 bg-[#EFE1C6] hover:bg-[#E4D1AD]/60' : 'border-[#EBE4D6]/15 bg-[#141218] hover:border-[#EBE4D6]/40'
              }`}
            >
              <span className="truncate font-semibold">{m.name}</span>
              <span className="font-mono text-[10px] uppercase opacity-65">{m.shape}</span>
            </button>
          ))}
        </div>
        <form onSubmit={generateFromPrompt} className={`space-y-2 pt-2 border-t ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
          <div className="flex gap-1.5 items-center">
            <SttMicButton
              onTranscript={(t) => {
                setPrompt(t);
                synthesizeText(t);
              }}
              className="h-9"
            />
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Pipe DSL: box(1.4) | cone(1.0) | stack"
              className={`flex-1 h-9 px-3 border text-xs focus:outline-none ${
                isCream
                  ? 'border-[#2B241C]/45 bg-[#F3E5C8] text-[#221C16] placeholder-[#221C16]/45 focus:border-[#2B241C]'
                  : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1] placeholder-[#F2ECE1]/40 focus:border-[#F0CC66]'
              }`}
            />
          </div>
          <button
            type="submit"
            className={`w-full py-1.5 border font-mono text-xs font-bold uppercase transition-colors ${
              isCream ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
            }`}
          >
            {tr('synthMesh')}
          </button>
        </form>
      </aside>

      <main className={`lg:col-span-6 relative min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6]' : 'bg-[#121215]'}`}>
        <canvas
          ref={canvasRef}
          onMouseDown={(e) => { rotRef.current.dragging = true; rotRef.current.lx = e.clientX; rotRef.current.ly = e.clientY; }}
          onMouseUp={() => { rotRef.current.dragging = false; }}
          onMouseLeave={() => { rotRef.current.dragging = false; }}
          onMouseMove={(e) => {
            if (!rotRef.current.dragging) return;
            rotRef.current.yaw += (e.clientX - rotRef.current.lx) * 0.01;
            rotRef.current.pitch = Math.max(-1.2, Math.min(1.2, rotRef.current.pitch + (e.clientY - rotRef.current.ly) * 0.01));
            rotRef.current.lx = e.clientX;
            rotRef.current.ly = e.clientY;
          }}
          className="w-full h-full block cursor-grab"
        />
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <span className={`relative px-2.5 py-1 border font-mono text-[10px] ${
            isCream ? 'bg-[#EAD9B7]/90 border-[#2B241C]/45 text-[#221C16]' : 'bg-[#18161E]/90 border-[#EBE4D6]/25 text-[#F2ECE1]/75'
          }`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            {status}
          </span>
          <div className="flex flex-wrap gap-1.5 pointer-events-auto">
            <button
              onClick={() => { playToggle(); setSnapGrid((s) => !s); }}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                snapGrid
                  ? isCream ? 'bg-[#D7C094] border-[#2B241C] text-[#221C16]' : 'bg-[#4ECDC4] border-[#4ECDC4] text-[#141218]'
                  : isCream ? 'bg-[#EFE1C6] border-[#2B241C]/50 text-[#221C16]' : 'bg-[#18161E] border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}
            >
              SNAP {snapGrid ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => {
                playClick();
                setRenderMode((m) => (m === 'clay' ? 'blueprint' : m === 'blueprint' ? 'turntable' : 'clay'));
              }}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                renderMode !== 'clay'
                  ? isCream ? 'bg-[#D7C094] border-[#2B241C] text-[#221C16]' : 'bg-[#80C6F2] border-[#80C6F2] text-[#141218]'
                  : isCream ? 'bg-[#EFE1C6] border-[#2B241C]/50 text-[#221C16]' : 'bg-[#18161E] border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}
            >
              MODE: {renderMode.toUpperCase()}
            </button>
            <button
              onClick={() => {
                playSuccess();
                const url = canvasRef.current?.toDataURL('image/png');
                if (url) {
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `nova-diorama-${Date.now()}.png`;
                  a.click();
                  setStatus('Exported .PNG snapshot');
                }
              }}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                isCream ? 'bg-[#EFE1C6] border-[#2B241C]/50 text-[#221C16] hover:bg-[#D7C094]' : 'bg-[#18161E] border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}
            >
              .PNG
            </button>
            <button
              onClick={() => setWireframe((w) => !w)}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                isCream ? 'bg-[#EFE1C6] border-[#2B241C]/50 text-[#221C16] hover:bg-[#D7C094]' : 'bg-[#18161E] border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}
            >
              {wireframe ? tr('solid') : tr('wireframe')}
            </button>
            <button
              onClick={exportObj}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                isCream ? 'border-[#2F6F4E]/60 bg-[#2F6F4E]/20 text-[#2F6F4E] hover:bg-[#2F6F4E] hover:text-[#EFE1C6]' : 'border-[#6FE0A4] bg-[#6FE0A4] text-[#141218]'
              }`}
            >
              {tr('exportObj')}
            </button>
            <button
              onClick={exportStl}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                isCream ? 'bg-[#EFE1C6] border-[#2B241C]/50 text-[#221C16] hover:bg-[#D7C094]' : 'bg-[#18161E] border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}
            >
              .STL
            </button>
            <button
              onClick={exportBlueprintSvg}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                isCream ? 'bg-[#EFE1C6] border-[#2B241C]/50 text-[#221C16] hover:bg-[#D7C094]' : 'bg-[#18161E] border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}
            >
              .SVG PLAN
            </button>
            <button
              onClick={() => window.print()}
              className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase transition-colors ${
                isCream ? 'bg-[#EFE1C6] border-[#2B241C]/50 text-[#221C16] hover:bg-[#D7C094]' : 'bg-[#18161E] border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}
            >
              ZINE PRINT
            </button>
          </div>
        </div>
      </main>

      <aside className={`lg:col-span-3 border-l p-4 space-y-3 ${isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/75' : 'border-[#EBE4D6]/20 bg-[#18161E]/85'}`}>
        <div className={`font-mono text-xs font-bold uppercase ${isCream ? 'text-[#221C16]' : 'text-[#80C6F2]'}`}>{tr('inspector')}</div>
        {selected && (
          <div className="space-y-3 text-xs">
            <div className="font-bold">{selected.name}</div>
            {(['x', 'y', 'z', 'scale'] as const).map((prop) => (
              <label key={prop} className="block space-y-1">
                <div className="flex justify-between font-mono text-[10px] opacity-65 uppercase">
                  <span>{prop}</span>
                  <span>{selected[prop].toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={prop === 'scale' ? 0.2 : -2.5}
                  max={prop === 'scale' ? 2.5 : 2.5}
                  step={snapGrid && prop !== 'scale' ? '0.5' : '0.05'}
                  value={selected[prop]}
                  onChange={(e) =>
                    setScene((prev) => prev.map((m) => (m.id === selected.id ? { ...m, [prop]: Number(e.target.value) } : m)))
                  }
                  className="w-full accent-[#E69F52]"
                />
              </label>
            ))}
            {scene.length > 1 && (
              <button
                onClick={() => setScene((prev) => prev.filter((m) => m.id !== selected.id))}
                className="w-full py-1.5 border border-[#c2410c]/55 text-[#c2410c] font-mono text-[11px] uppercase hover:bg-[#c2410c]/10"
              >
                {tr('removeMesh')}
              </button>
            )}
          </div>
        )}

        {/* Pathfinder & Sanctuary Blueprint Templates */}
        <div className={`pt-3 mt-2 border-t space-y-1.5 ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
          <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase">
            <span className={isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'}>PARTS BOM ({scene.length})</span>
            <button onClick={sendBomToLedger} className="underline hover:opacity-80">→ SEND TO LEDGER</button>
          </div>
          <div className={`font-mono text-[10px] font-bold uppercase pt-1 ${isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'}`}>
            BLUEPRINT TEMPLATES
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {NOVA_BLUEPRINTS.map((bp) => (
              <button
                key={bp.id}
                onClick={() => {
                  playSuccess();
                  setScene(bp.nodes);
                  setSelectedId(bp.nodes[0].id);
                  setBuildStep(99);
                  setStatus(`Loaded Blueprint: ${bp.label} (${bp.nodes.length} parts)`);
                }}
                className={`px-2 py-1.5 border font-mono text-[9.5px] font-bold text-left truncate ${
                  isCream ? 'border-[#2B241C]/40 hover:bg-[#2B241C]/10' : 'border-[#EBE4D6]/25 hover:bg-white/10'
                }`}
              >
                + {bp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Biblical & Survival Diorama Challenges */}
        {(() => {
          const CHALLENGES = [
            { id: 'shelter', title: 'Build a Shelter Frame', req: 'Use 2+ meshes incl. a Cone roof', check: () => scene.length >= 2 && scene.some((m) => m.shape === 'cone') },
            { id: 'ark', title: "Noah's Ark (300×50×30)", req: 'Use a Cube hull + 2+ total parts', check: () => scene.length >= 2 && scene.some((m) => m.shape === 'cube') },
            { id: 'beacon', title: 'Watchtower Beacon', req: 'Use a Cylinder tower + Sphere flame', check: () => scene.some((m) => m.shape === 'cylinder') && scene.some((m) => m.shape === 'sphere') },
          ];
          const ch = CHALLENGES[activeChallengeIdx % CHALLENGES.length];
          const done = claimedChallenges.includes(ch.id);
          const ready = ch.check();
          return (
            <div className={`pt-3 mt-2 border-t space-y-2 ${isCream ? 'border-[#2B241C]/35' : 'border-[#EBE4D6]/20'}`}>
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase">
                <span className={isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}>DIORAMA CHALLENGE</span>
                <button
                  onClick={() => { playClick(); setActiveChallengeIdx((i) => (i + 1) % CHALLENGES.length); }}
                  className="underline opacity-70 hover:opacity-100"
                >
                  NEXT →
                </button>
              </div>
              <div className="text-xs font-bold">{ch.title}</div>
              <div className="text-[11px] opacity-75">{ch.req}</div>
              <button
                disabled={!ready && !done}
                onClick={() => {
                  if (done || !ready) return;
                  playSuccess();
                  setClaimedChallenges((prev) => [...prev, ch.id]);
                  recordMasterySeal('nova', `diorama_${ch.id}`, `Nova: ${ch.title}`);
                  awardHabitsXp(20, 8, `Nova Diorama: ${ch.title}`);
                  setStatus(`✓ Challenge Complete: ${ch.title} (+20 XP)`);
                }}
                className={`w-full py-1.5 border font-mono text-[10px] font-bold uppercase transition-colors disabled:opacity-40 ${
                  done
                    ? isCream ? 'border-[#2F6F4E] bg-[#2F6F4E]/15 text-[#2F6F4E]' : 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4]'
                    : isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                }`}
              >
                {done ? '★ BADGE EARNED' : ready ? 'CLAIM CHALLENGE (+20 XP)' : 'BUILD TO UNLOCK'}
              </button>
            </div>
          );
        })()}
      </aside>
    </div>
      )}
    </div>
  );
};

export default NovaWorkspace;
