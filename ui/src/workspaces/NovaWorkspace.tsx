import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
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
  { id: 'm1', name: 'Core Pedestal', shape: 'cylinder', x: 0, y: -0.6, z: 0, scale: 1.2, color: '#38bdf8' },
  { id: 'm2', name: 'Astrolabe Ring', shape: 'torus', x: 0, y: 0.4, z: 0, scale: 1.0, color: '#facc15' },
  { id: 'm3', name: 'Central Orb', shape: 'sphere', x: 0, y: 0.4, z: 0, scale: 0.55, color: '#c084fc' },
];

const NOVA_BLUEPRINTS: { id: string; label: string; nodes: MeshNode[] }[] = [
  {
    id: 'shelter',
    label: 'Camp Shelter',
    nodes: [
      { id: 's1', name: 'Ground Mat', shape: 'cube', x: 0, y: -0.9, z: 0, scale: 1.6, color: '#78553a' },
      { id: 's2', name: 'Ridge Pole', shape: 'cylinder', x: 0, y: 0.1, z: 0, scale: 0.5, color: '#b45309' },
      { id: 's3', name: 'Tarp Canopy', shape: 'cone', x: 0, y: 0.65, z: 0, scale: 1.5, color: '#2f6f4e' },
      { id: 's4', name: 'Campfire Core', shape: 'sphere', x: 1.3, y: -0.6, z: 0.7, scale: 0.45, color: '#f97316' },
    ],
  },
  {
    id: 'ark',
    label: 'Ark of Covenant',
    nodes: [
      { id: 'a1', name: 'Acacia Chest', shape: 'cube', x: 0, y: -0.3, z: 0, scale: 1.3, color: '#d97706' },
      { id: 'a2', name: 'Mercy Seat', shape: 'cube', x: 0, y: 0.4, z: 0, scale: 1.35, color: '#facc15' },
      { id: 'a3', name: 'Left Cherub', shape: 'cone', x: -0.5, y: 0.95, z: 0, scale: 0.5, color: '#fde047' },
      { id: 'a4', name: 'Right Cherub', shape: 'cone', x: 0.5, y: 0.95, z: 0, scale: 0.5, color: '#fde047' },
    ],
  },
  {
    id: 'bridge',
    label: 'Bridge',
    nodes: [
      { id: 'b1', name: 'Left Pylon', shape: 'cylinder', x: -1.3, y: 0, z: 0, scale: 0.65, color: '#78716c' },
      { id: 'b2', name: 'Right Pylon', shape: 'cylinder', x: 1.3, y: 0, z: 0, scale: 0.65, color: '#78716c' },
      { id: 'b3', name: 'Deck Plank W', shape: 'cube', x: -0.6, y: -0.35, z: 0, scale: 0.7, color: '#a16207' },
      { id: 'b4', name: 'Deck Plank C', shape: 'cube', x: 0, y: -0.4, z: 0, scale: 0.7, color: '#ca8a04' },
      { id: 'b5', name: 'Deck Plank E', shape: 'cube', x: 0.6, y: -0.35, z: 0, scale: 0.7, color: '#a16207' },
    ],
  },
  {
    id: 'lantern',
    label: 'Signal Lantern',
    nodes: [
      { id: 'l1', name: 'Fuel Base', shape: 'cylinder', x: 0, y: -0.8, z: 0, scale: 0.95, color: '#475569' },
      { id: 'l2', name: 'Glass Globe', shape: 'sphere', x: 0, y: 0, z: 0, scale: 0.8, color: '#fef08a' },
      { id: 'l3', name: 'Vent Cap', shape: 'cone', x: 0, y: 0.8, z: 0, scale: 0.8, color: '#334155' },
      { id: 'l4', name: 'Bail Handle', shape: 'torus', x: 0, y: 1.2, z: 0, scale: 0.6, color: '#94a3b8' },
    ],
  },
];

const NovaWorkspace: React.FC = () => {
  const { theme, tr } = useSuite();
  const isCream = theme === 'cream';
  const [scene, setScene] = useState<MeshNode[]>(INITIAL_SCENE);
  const [selectedId, setSelectedId] = useState<string>('m2');
  const [snapGrid, setSnapGrid] = useState(true);
  const [renderMode, setRenderMode] = useState<'clay' | 'wireframe' | 'blueprint'>('clay');
  const [autoSpin, setAutoSpin] = useState(true);
  const [activeChallengeIdx, setActiveChallengeIdx] = useState(0);
  const [claimedChallenges, setClaimedChallenges] = useState<string[]>([]);
  const [novaTab, setNovaTab] = useState<'3d' | 'sprite'>('3d');
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('Real-Time 3D WebGL Studio — Drag to orbit, Scroll to zoom, Click part to select');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sphRef = useRef({ theta: 0.65, phi: 1.12, radius: 5.4, dragging: false, lx: 0, ly: 0 });
  const meshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const undoStackRef = useRef<MeshNode[][]>([]);
  const sceneFileRef = useRef<HTMLInputElement | null>(null);

  const commitScene = (updater: (prev: MeshNode[]) => MeshNode[]) => {
    undoStackRef.current = [...undoStackRef.current.slice(-24), sceneRef.current];
    setScene(updater);
  };

  const handleUndo = () => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    playClick();
    setScene(prev);
    setStatus('Undid last 3D edit');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const selected = scene.find((m) => m.id === selectedId) || scene[0];

  const addPrimitive = (shape: MeshNode['shape'], label: string) => {
    playClick();
    const colors = ['#facc15', '#38bdf8', '#c084fc', '#34d399', '#fb923c', '#f472b6'];
    const node: MeshNode = {
      id: `m-${Date.now()}`,
      name: `${label} ${scene.length + 1}`,
      shape,
      x: Number(((Math.random() - 0.5) * 1.4).toFixed(1)),
      y: 0,
      z: Number(((Math.random() - 0.5) * 1.4).toFixed(1)),
      scale: 0.85,
      color: colors[scene.length % colors.length],
    };
    commitScene((prev) => [...prev, node]);
    setSelectedId(node.id);
    setStatus(`Added 3D ${label}`);
  };

  const buildRecipe = (q: string): { label: string; parts: MeshNode[] } | null => {
    const t = Date.now();
    const ringOf = (
      count: number,
      radius: number,
      y: number,
      shape: MeshNode['shape'],
      scale: number,
      color: string,
      prefix: string
    ): MeshNode[] =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        return {
          id: `rcp-${t}-${prefix}-${i}`,
          name: `${prefix} ${i + 1}`,
          shape,
          x: Number((Math.cos(a) * radius).toFixed(2)),
          y: Number(y.toFixed(2)),
          z: Number((Math.sin(a) * radius).toFixed(2)),
          scale,
          color,
        };
      });

    if (q.includes('crown')) {
      return {
        label: 'Royal Crown (13 parts)',
        parts: [
          { id: `rcp-${t}-band`, name: 'Crown Band', shape: 'torus', x: 0, y: 0.0, z: 0, scale: 1.05, color: '#facc15' },
          { id: `rcp-${t}-rim`, name: 'Lower Rim', shape: 'cylinder', x: 0, y: -0.18, z: 0, scale: 0.72, color: '#eab308' },
          { id: `rcp-${t}-cap`, name: 'Velvet Cap', shape: 'sphere', x: 0, y: 0.25, z: 0, scale: 0.78, color: '#991b1b' },
          ...ringOf(6, 0.78, 0.52, 'cone', 0.38, '#facc15', 'Crown Point'),
          ...ringOf(4, 0.86, 0.02, 'sphere', 0.16, '#ef4444', 'Crown Jewel'),
        ],
      };
    }
    if (q.includes('campfire') || q.includes('fire')) {
      return {
        label: 'Campfire (11 parts)',
        parts: [
          ...ringOf(8, 0.9, -0.55, 'sphere', 0.28, '#64748b', 'Stone'),
          { id: `rcp-${t}-log1`, name: 'Log A', shape: 'cylinder', x: 0, y: -0.42, z: 0, scale: 0.45, color: '#78350f' },
          { id: `rcp-${t}-flame1`, name: 'Outer Flame', shape: 'cone', x: 0, y: 0.08, z: 0, scale: 0.75, color: '#f97316' },
          { id: `rcp-${t}-flame2`, name: 'Inner Flame', shape: 'cone', x: 0, y: 0.02, z: 0, scale: 0.48, color: '#fde047' },
        ],
      };
    }
    if (q.includes('lighthouse') || q.includes('tower')) {
      return {
        label: 'Lighthouse (5 parts)',
        parts: [
          { id: `rcp-${t}-base`, name: 'Rock Base', shape: 'cylinder', x: 0, y: -0.85, z: 0, scale: 1.0, color: '#475569' },
          { id: `rcp-${t}-shaft`, name: 'Tower Shaft', shape: 'cylinder', x: 0, y: -0.1, z: 0, scale: 0.65, color: '#f8fafc' },
          { id: `rcp-${t}-deck`, name: 'Gallery Ring', shape: 'torus', x: 0, y: 0.52, z: 0, scale: 0.58, color: '#334155' },
          { id: `rcp-${t}-lamp`, name: 'Beacon Orb', shape: 'sphere', x: 0, y: 0.78, z: 0, scale: 0.34, color: '#fde047' },
          { id: `rcp-${t}-roof`, name: 'Lantern Cap', shape: 'cone', x: 0, y: 1.15, z: 0, scale: 0.52, color: '#dc2626' },
        ],
      };
    }
    if (q.includes('tree') || q.includes('pine') || q.includes('forest')) {
      return {
        label: 'Pine Tree (4 parts)',
        parts: [
          { id: `rcp-${t}-trunk`, name: 'Trunk', shape: 'cylinder', x: 0, y: -0.7, z: 0, scale: 0.35, color: '#78350f' },
          { id: `rcp-${t}-tier1`, name: 'Lower Boughs', shape: 'cone', x: 0, y: -0.1, z: 0, scale: 1.1, color: '#166534' },
          { id: `rcp-${t}-tier2`, name: 'Mid Boughs', shape: 'cone', x: 0, y: 0.45, z: 0, scale: 0.85, color: '#15803d' },
          { id: `rcp-${t}-tier3`, name: 'Crown Tip', shape: 'cone', x: 0, y: 0.92, z: 0, scale: 0.55, color: '#22c55e' },
        ],
      };
    }
    if (q.includes('temple') || q.includes('sanctuary') || q.includes('parthenon')) {
      return {
        label: 'Temple (9 parts)',
        parts: [
          { id: `rcp-${t}-floor`, name: 'Platform', shape: 'cube', x: 0, y: -0.72, z: 0, scale: 1.5, color: '#d6d3d1' },
          ...ringOf(6, 0.95, -0.05, 'cylinder', 0.32, '#f5f5f4', 'Column'),
          { id: `rcp-${t}-roof`, name: 'Pediment', shape: 'cone', x: 0, y: 0.72, z: 0, scale: 1.35, color: '#eab308' },
          { id: `rcp-${t}-orb`, name: 'Finial', shape: 'sphere', x: 0, y: 1.38, z: 0, scale: 0.22, color: '#facc15' },
        ],
      };
    }
    if (q.includes('rocket') || q.includes('ship')) {
      return {
        label: 'Rocket (6 parts)',
        parts: [
          { id: `rcp-${t}-hull`, name: 'Fuselage', shape: 'cylinder', x: 0, y: 0.05, z: 0, scale: 0.65, color: '#e2e8f0' },
          { id: `rcp-${t}-nose`, name: 'Nose Cone', shape: 'cone', x: 0, y: 0.85, z: 0, scale: 0.65, color: '#ef4444' },
          { id: `rcp-${t}-window`, name: 'Porthole', shape: 'sphere', x: 0, y: 0.3, z: 0.34, scale: 0.2, color: '#38bdf8' },
          ...ringOf(3, 0.55, -0.48, 'cone', 0.34, '#ef4444', 'Fin'),
        ],
      };
    }
    return null;
  };

  const synthesizeText = async (raw: string) => {
    const trimmed = raw.trim();
    const q = trimmed.toLowerCase();
    if (!q) return;

    // 1. Accept raw Nephron CadDesign JSON OR flat primitive array directly (ideal for tiny local models)
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        const validShapes = new Set(['cube', 'sphere', 'cylinder', 'cone', 'torus']);
        const normShape = (k: string): MeshNode['shape'] => {
          const s = String(k || '').toLowerCase();
          if (s === 'box' || s === 'cube') return 'cube';
          if (s === 'tube' || s === 'ring' || s === 'torus') return 'torus';
          if (s === 'pyramid' || s === 'cone' || s === 'roof') return 'cone';
          if (s === 'cylinder' || s === 'pillar') return 'cylinder';
          return validShapes.has(s) ? (s as MeshNode['shape']) : 'sphere';
        };
        const built: MeshNode[] = [];
        if (Array.isArray(parsed)) {
          parsed.slice(0, 24).forEach((p: any, idx: number) => {
            built.push({
              id: `cad-${Date.now()}-${idx}`,
              name: String(p?.name || `Part ${idx + 1}`),
              shape: normShape(p?.shape || p?.kind),
              x: Number.isFinite(Number(p?.x ?? p?.pos?.[0])) ? Math.max(-4, Math.min(4, Number(p?.x ?? p?.pos?.[0]))) : 0,
              y: Number.isFinite(Number(p?.y ?? p?.pos?.[1])) ? Math.max(-3, Math.min(4, Number(p?.y ?? p?.pos?.[1]))) : 0,
              z: Number.isFinite(Number(p?.z ?? p?.pos?.[2])) ? Math.max(-4, Math.min(4, Number(p?.z ?? p?.pos?.[2]))) : 0,
              scale: Number.isFinite(Number(p?.scale)) ? Math.max(0.15, Math.min(2.5, Number(p.scale))) : 0.7,
              color: typeof p?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.color) ? p.color : '#facc15',
            });
          });
        } else if (Array.isArray(parsed?.parts)) {
          // Nephron CadDesign schema: { name, parts: [{ name, primitives: [{ kind, size, pos }] }] }
          parsed.parts.forEach((part: any, pi: number) => {
            (part?.primitives || []).slice(0, 12).forEach((pr: any, idx: number) => {
              const sz = Array.isArray(pr?.size) ? pr.size : [1, 1, 1];
              const maxSz = Math.max(0.2, ...sz.map((v: any) => Number(v) || 0));
              const scale = maxSz > 6 ? Math.max(0.2, Math.min(2.2, maxSz / 40)) : Math.max(0.2, Math.min(2.2, maxSz));
              const px = Number(pr?.pos?.[0]) || 0;
              const py = Number(pr?.pos?.[2] ?? pr?.pos?.[1]) || 0;
              const pz = Number(pr?.pos?.[1] ?? pr?.pos?.[2]) || 0;
              const div = Math.max(Math.abs(px), Math.abs(py), Math.abs(pz)) > 6 ? 40 : 1;
              built.push({
                id: `neph-${Date.now()}-${pi}-${idx}`,
                name: String(part?.name || `${pr?.kind || 'part'} ${idx + 1}`),
                shape: normShape(pr?.kind),
                x: Number((px / div).toFixed(2)),
                y: Number((py / div).toFixed(2)),
                z: Number((pz / div).toFixed(2)),
                scale: Number(scale.toFixed(2)),
                color: ['#facc15', '#38bdf8', '#34d399', '#c084fc', '#fb923c'][idx % 5],
              });
            });
          });
        }
        if (built.length) {
          playSuccess();
          setScene((prev) => [...prev, ...built]);
          setSelectedId(built[0].id);
          setPrompt('');
          setStatus(`Loaded ${built.length} part(s) from Nephron JSON`);
          return;
        }
      } catch {
        // continue to DSL/recipe
      }
    }

    // 2. Pipe DSL with Nephron-style radial ring helper: ring(6, cone, 0.8)
    if (q.includes('|') || /^(box|cube|cylinder|pillar|cone|sphere|torus|ring)\s*\(/.test(q)) {
      const stages = q.split('|').map((s) => s.trim()).filter(Boolean);
      const shouldStack = stages.some((s) => s === 'stack');
      const colors = ['#facc15', '#38bdf8', '#c084fc', '#34d399', '#fb923c', '#f472b6'];
      const built: MeshNode[] = [];
      let yCursor = -0.8;
      stages.forEach((st, idx) => {
        if (st === 'stack' || st === 'bevel') return;
        const ringMatch = st.match(/^ring\(\s*(\d+)\s*,\s*([a-z]+)(?:\s*,\s*([\d.]+))?\s*\)/);
        if (ringMatch) {
          const count = Math.max(3, Math.min(16, parseInt(ringMatch[1], 10) || 6));
          const cmd = ringMatch[2];
          const rad = ringMatch[3] ? Math.max(0.3, Math.min(2.4, parseFloat(ringMatch[3]))) : 0.85;
          const shape: MeshNode['shape'] =
            cmd === 'cylinder' || cmd === 'pillar' ? 'cylinder'
            : cmd === 'cone' || cmd === 'roof' ? 'cone'
            : cmd === 'torus' || cmd === 'ring' ? 'torus'
            : cmd === 'sphere' || cmd === 'orb' ? 'sphere'
            : 'cube';
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2;
            built.push({
              id: `ring-${Date.now()}-${idx}-${i}`,
              name: `${cmd} ${i + 1}`,
              shape,
              x: Number((Math.cos(a) * rad).toFixed(2)),
              y: Number(yCursor.toFixed(2)),
              z: Number((Math.sin(a) * rad).toFixed(2)),
              scale: 0.34,
              color: colors[(scene.length + idx) % colors.length],
            });
          }
          yCursor += 0.45;
          return;
        }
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
          x: shouldStack ? 0 : Number(((idx - 1) * 0.9).toFixed(2)),
          y: shouldStack ? Number(yCursor.toFixed(2)) : 0,
          z: 0,
          scale: sc,
          color: colors[(scene.length + idx) % colors.length],
        });
        yCursor += sc * 0.85;
      });
      if (built.length) {
        playSuccess();
        setScene((prev) => [...prev, ...built]);
        setSelectedId(built[0].id);
        setPrompt('');
        setStatus(`Pipe DSL built ${built.length} 3D part(s)`);
        return;
      }
    }

    // 3. Multi-part parametric recipe bank (works 100% offline, instant, clean geometry)
    const recipe = buildRecipe(q);
    if (recipe) {
      playSuccess();
      setScene((prev) => [...prev, ...recipe.parts]);
      setSelectedId(recipe.parts[0].id);
      setPrompt('');
      setStatus(`Built ${recipe.label}`);
      return;
    }

    // 4. Direct /api/cad/generate endpoint (no RAG refusal, Nephron-style clamped schema)
    setStatus(`Local AI building "${trimmed.slice(0, 28)}"…`);
    try {
      const cadRes = await fetch('/api/cad/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmed }),
      });
      if (cadRes.ok) {
        const data = await cadRes.json();
        if (data?.ok && Array.isArray(data?.parts) && data.parts.length > 0) {
          const validShapes = new Set(['cube', 'sphere', 'cylinder', 'cone', 'torus']);
          const aiParts: MeshNode[] = data.parts.slice(0, 12).map((p: any, idx: number) => ({
            id: `cadai-${Date.now()}-${idx}`,
            name: String(p?.name || `${trimmed.slice(0, 14)} ${idx + 1}`),
            shape: (validShapes.has(p?.shape) ? p.shape : 'cube') as MeshNode['shape'],
            x: Number.isFinite(Number(p?.x)) ? Math.max(-3.5, Math.min(3.5, Number(p.x))) : 0,
            y: Number.isFinite(Number(p?.y)) ? Math.max(-2.5, Math.min(3.5, Number(p.y))) : 0,
            z: Number.isFinite(Number(p?.z)) ? Math.max(-3.5, Math.min(3.5, Number(p.z))) : 0,
            scale: Number.isFinite(Number(p?.scale)) ? Math.max(0.15, Math.min(2.2, Number(p.scale))) : 0.75,
            color: typeof p?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.color) ? p.color : '#facc15',
          }));
          playSuccess();
          setScene((prev) => [...prev, ...aiParts]);
          setSelectedId(aiParts[0].id);
          setPrompt('');
          setStatus(`Local AI (${data.source}) built ${aiParts.length} part(s)`);
          return;
        }
      }
    } catch {
      // Fall back cleanly to deterministic single primitive
    }

    const shape: MeshNode['shape'] =
      q.includes('ring') || q.includes('torus') || q.includes('crown') ? 'torus'
      : q.includes('cone') || q.includes('spire') || q.includes('roof') ? 'cone'
      : q.includes('pillar') || q.includes('cylinder') || q.includes('tower') ? 'cylinder'
      : q.includes('box') || q.includes('cube') || q.includes('base') ? 'cube'
      : 'sphere';
    addPrimitive(shape, trimmed.slice(0, 20));
    setPrompt('');
    setStatus(`Added ${shape} · Try: crown, temple, lighthouse, tree, campfire, rocket, or ring(6, cone, 0.8)`);
  };

  const exportObj = () => {
    const lines = ['# Mazzaroth Nova 3D Export (.obj)'];
    let vOff = 1;
    scene.forEach((m) => {
      lines.push(`o ${m.name.replace(/\s+/g, '_')}`);
      const s = m.scale * 0.5;
      const verts = [
        [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
        [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
      ];
      verts.forEach(([vx, vy, vz]) => lines.push(`v ${(m.x + vx).toFixed(3)} ${(m.y + vy).toFixed(3)} ${(m.z + vz).toFixed(3)}`));
      [[0,1,2,3],[4,5,6,7],[0,1,5,4],[2,3,7,6],[0,3,7,4],[1,2,6,5]].forEach(([a,b,c,d]) =>
        lines.push(`f ${vOff+a} ${vOff+b} ${vOff+c} ${vOff+d}`)
      );
      vOff += 8;
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mazzaroth-nova.obj'; a.click();
    setStatus(`Exported ${scene.length} meshes (.OBJ)`);
  };

  const exportStl = () => {
    const lines = ['solid mazzaroth_nova'];
    const tris = [[0,1,2],[0,2,3],[4,6,5],[4,7,6],[0,5,1],[0,4,5],[2,7,3],[2,6,7],[0,3,7],[0,7,4],[1,5,6],[1,6,2]];
    scene.forEach((m) => {
      const s = m.scale * 0.5;
      const v = [
        [m.x - s, m.y - s, m.z - s], [m.x + s, m.y - s, m.z - s], [m.x + s, m.y + s, m.z - s], [m.x - s, m.y + s, m.z - s],
        [m.x - s, m.y - s, m.z + s], [m.x + s, m.y - s, m.z + s], [m.x + s, m.y + s, m.z + s], [m.x - s, m.y + s, m.z + s],
      ];
      tris.forEach(([a, b, c]) => {
        lines.push('  facet normal 0 0 1\n    outer loop');
        lines.push(`      vertex ${v[a][0].toFixed(3)} ${v[a][1].toFixed(3)} ${v[a][2].toFixed(3)}`);
        lines.push(`      vertex ${v[b][0].toFixed(3)} ${v[b][1].toFixed(3)} ${v[b][2].toFixed(3)}`);
        lines.push(`      vertex ${v[c][0].toFixed(3)} ${v[c][1].toFixed(3)} ${v[c][2].toFixed(3)}`);
        lines.push('    endloop\n  endfacet');
      });
    });
    lines.push('endsolid mazzaroth_nova');
    const blob = new Blob([lines.join('\n')], { type: 'model/stl' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mazzaroth-nova.stl'; a.click();
    playSuccess();
    setStatus(`Exported watertight .STL`);
  };

  const exportBlueprintSvg = () => {
    const front = scene.map((m) => {
      const x = 140 + m.x * 38;
      const y = 130 - m.y * 38;
      const r = m.scale * 22;
      return `<rect x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" fill="none" stroke="#0f172a" stroke-width="1.4"/>`;
    }).join('');
    const top = scene.map((m) => {
      const x = 420 + m.x * 38;
      const y = 130 + m.z * 38;
      const r = m.scale * 22;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#1e40af" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 260"><rect width="560" height="260" fill="#f8f4ea"/><text x="20" y="22" font-family="monospace" font-size="11" font-weight="bold">MAZZAROTH NOVA · BLUEPRINT (${scene.length} PARTS)</text>${front}${top}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'nova-blueprint.svg'; a.click();
    playSuccess();
    setStatus('Exported 2D .SVG Blueprint');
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
      setStatus(`✓ Sent ${scene.length} BOM parts to Ledger`);
    } catch {}
  };

  // Real-Time Three.js WebGL Viewport
  useEffect(() => {
    if (novaTab !== '3d') return;
    const container = mountRef.current;
    if (!container) return;

    const threeScene = new THREE.Scene();
    threeScene.background = new THREE.Color(
      renderMode === 'blueprint' ? '#0d2240' : isCream ? '#E6D6B8' : '#110f18'
    );

    const camera = new THREE.PerspectiveCamera(45, Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight), 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // Lighting
    threeScene.add(new THREE.HemisphereLight('#ffffff', '#3f352c', 0.85));
    const dir = new THREE.DirectionalLight('#fff4d6', 1.35);
    dir.position.set(4, 7, 5);
    dir.castShadow = true;
    threeScene.add(dir);

    // 3D Reference Grid & Axis Helper
    const grid = new THREE.GridHelper(8, 16, renderMode === 'blueprint' ? '#60a5fa' : '#facc15', isCream ? '#8b7355' : '#2d2640');
    grid.position.y = -1.25;
    threeScene.add(grid);

    const meshGroup = new THREE.Group();
    threeScene.add(meshGroup);
    meshMapRef.current.clear();

    scene.forEach((m) => {
      const s = m.scale * 0.5;
      let geo: THREE.BufferGeometry;
      if (m.shape === 'sphere') geo = new THREE.SphereGeometry(s, 28, 20);
      else if (m.shape === 'cylinder') geo = new THREE.CylinderGeometry(s * 0.75, s * 0.75, s * 1.8, 24);
      else if (m.shape === 'cone') geo = new THREE.ConeGeometry(s * 0.95, s * 1.8, 24);
      else if (m.shape === 'torus') geo = new THREE.TorusGeometry(s * 0.85, s * 0.22, 16, 36);
      else geo = new THREE.BoxGeometry(s * 1.5, s * 1.5, s * 1.5);

      const isSel = m.id === selectedId;
      const mat = new THREE.MeshStandardMaterial({
        color: renderMode === 'blueprint' ? '#60a5fa' : m.color,
        roughness: 0.35,
        metalness: m.shape === 'torus' ? 0.65 : 0.2,
        wireframe: renderMode === 'wireframe',
        emissive: isSel ? new THREE.Color(m.color) : new THREE.Color('#000000'),
        emissiveIntensity: isSel ? 0.22 : 0,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(m.x, m.y, m.z);
      if (m.shape === 'torus') mesh.rotation.x = Math.PI / 2.6;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.nodeId = m.id;
      meshGroup.add(mesh);
      meshMapRef.current.set(m.id, mesh);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onDown = (e: PointerEvent) => {
      sphRef.current.dragging = true;
      sphRef.current.lx = e.clientX;
      sphRef.current.ly = e.clientY;
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      if (!sphRef.current.dragging) return;
      sphRef.current.theta -= (e.clientX - sphRef.current.lx) * 0.009;
      sphRef.current.phi = THREE.MathUtils.clamp(sphRef.current.phi - (e.clientY - sphRef.current.ly) * 0.009, 0.2, Math.PI - 0.2);
      sphRef.current.lx = e.clientX;
      sphRef.current.ly = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      sphRef.current.dragging = false;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) < 5) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(meshGroup.children, false);
        if (hits[0]?.object?.userData?.nodeId) {
          playClick();
          setSelectedId(hits[0].object.userData.nodeId);
        }
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      sphRef.current.radius = THREE.MathUtils.clamp(sphRef.current.radius * (1 + e.deltaY * 0.001), 2.2, 14);
    };
    const onResize = () => {
      if (!container) return;
      camera.aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    let animId = 0;
    let lastMs = 0;
    const animate = (ms = 0) => {
      animId = requestAnimationFrame(animate);
      if (document.hidden) return;
      if (ms && !sphRef.current.dragging && ms - lastMs < 33) return;
      lastMs = ms;
      if (autoSpin && !sphRef.current.dragging) sphRef.current.theta += 0.006;
      const { radius, phi, theta } = sphRef.current;
      camera.position.set(
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(0, 0, 0);
      renderer.render(threeScene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      threeScene.traverse((o: any) => {
        o.geometry?.dispose?.();
        if (Array.isArray(o.material)) o.material.forEach((m: any) => m?.dispose?.());
        else o.material?.dispose?.();
      });
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, [novaTab, scene, selectedId, renderMode, autoSpin, isCream]);

  const panelCls = isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/85 text-[#221C16]' : 'border-[#EBE4D6]/20 bg-[#18161E]/90 text-[#F2ECE1]';
  const btnCls = isCream ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10' : 'border-[#EBE4D6]/25 hover:bg-white/10';

  return (
    <div className={`flex-1 flex flex-col min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#121215] text-[#F2ECE1]'}`}>
      <div className={`px-4 py-1.5 border-b flex items-center justify-between shrink-0 ${panelCls}`}>
        <span className="font-mono text-[10px] uppercase tracking-wider opacity-75">Nova · Real-Time 3D WebGL &amp; Sprite Studio</span>
        <div className="flex gap-1.5 font-mono text-[10px]">
          <button onClick={() => { playClick(); setNovaTab('3d'); }} className={`px-3 py-1 border font-bold ${novaTab === '3d' ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]' : btnCls}`}>
            3D STUDIO
          </button>
          <button onClick={() => { playClick(); setNovaTab('sprite'); }} className={`px-3 py-1 border font-bold ${novaTab === 'sprite' ? 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218]' : btnCls}`}>
            SPRITE CROPPER
          </button>
        </div>
      </div>

      {novaTab === 'sprite' ? (
        <SpriteCropper isCream={isCream} />
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* LEFT: Clean Build & Scene Tree */}
          <aside className={`lg:col-span-3 border-r p-3.5 flex flex-col gap-3 min-h-0 overflow-y-auto ${panelCls}`}>
            <div className="font-mono text-[10px] font-bold uppercase text-[#F0CC66]">1. Add 3D Primitives</div>
            <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
              {([['cube', 'Box'], ['sphere', 'Sphere'], ['cylinder', 'Cylinder'], ['cone', 'Cone'], ['torus', 'Ring']] as const).map(([sh, lbl]) => (
                <button key={sh} onClick={() => addPrimitive(sh, lbl)} className={`py-1.5 border font-bold ${btnCls}`}>
                  + {lbl}
                </button>
              ))}
            </div>

            <div className="font-mono text-[10px] font-bold uppercase text-[#4ECDC4]">2. Blueprints</div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
              {NOVA_BLUEPRINTS.map((bp) => (
                <button
                  key={bp.id}
                  onClick={() => { playSuccess(); setScene(bp.nodes); setSelectedId(bp.nodes[0].id); setStatus(`Loaded ${bp.label}`); }}
                  className={`px-2 py-1.5 border font-bold text-left truncate ${btnCls}`}
                >
                  {bp.label}
                </button>
              ))}
            </div>

            <div className="font-mono text-[10px] font-bold uppercase opacity-70">Scene Parts ({scene.length})</div>
            <div className="flex-1 overflow-y-auto space-y-1 min-h-[100px]">
              {scene.map((m) => (
                <button
                  key={m.id}
                  onClick={() => { playClick(); setSelectedId(m.id); }}
                  className={`w-full px-2.5 py-1.5 border text-left text-xs flex justify-between ${
                    selectedId === m.id ? 'border-[#F0CC66] bg-[#F0CC66]/15 font-bold' : btnCls
                  }`}
                >
                  <span className="truncate">{m.name}</span>
                  <span className="font-mono text-[9px] uppercase opacity-65">{m.shape}</span>
                </button>
              ))}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); synthesizeText(prompt); }} className="space-y-1.5 pt-2 border-t border-current/15">
              <div className="flex flex-wrap gap-1 pb-0.5">
                {(['Crown', 'Campfire', 'Lighthouse', 'Tree', 'Temple', 'Rocket'] as const).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => synthesizeText(chip.toLowerCase())}
                    className="px-2 py-0.5 border border-current/25 hover:border-[#F0CC66] hover:text-[#F0CC66] font-mono text-[9px] uppercase transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5 items-center">
                <SttMicButton onTranscript={(t) => { setPrompt(t); synthesizeText(t); }} className="h-8" />
                <input
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="box(1.4) | cone(1.0) | stack"
                  className="flex-1 h-8 px-2.5 border border-current/25 bg-transparent text-xs"
                />
              </div>
              <button type="submit" className="w-full py-1.5 border border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-mono text-[10px] font-bold uppercase">
                + SYNTHESIZE 3D
              </button>
            </form>
          </aside>

          {/* CENTER: Real Three.js 3D Viewport */}
          <main className="lg:col-span-6 relative min-h-0 overflow-hidden">
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
            <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <span className={`relative px-2.5 py-1 border font-mono text-[10px] ${panelCls}`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
                {status}
              </span>
              <div className="flex flex-wrap gap-1.5 pointer-events-auto font-mono text-[10px]">
                {selected && (
                  <div className={`flex items-center gap-0.5 px-1.5 py-0.5 border ${panelCls}`} title="Nudge selected part along X / Y / Z axes">
                    {(['x', 'y', 'z'] as const).map((ax) => (
                      <React.Fragment key={ax}>
                        <button
                          onClick={() => commitScene((prev) => prev.map((m) => m.id === selected.id ? { ...m, [ax]: Number((m[ax] - 0.25).toFixed(2)) } : m))}
                          className="px-1 hover:text-[#F0CC66]"
                        >
                          -{ax.toUpperCase()}
                        </button>
                        <button
                          onClick={() => commitScene((prev) => prev.map((m) => m.id === selected.id ? { ...m, [ax]: Number((m[ax] + 0.25).toFixed(2)) } : m))}
                          className="px-1 hover:text-[#4ECDC4]"
                        >
                          +{ax.toUpperCase()}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                )}
                <button onClick={() => { playToggle(); setAutoSpin((s) => !s); }} className={`px-2 py-1 border font-bold ${autoSpin ? 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218]' : panelCls}`}>
                  {autoSpin ? 'SPIN: ON' : 'SPIN: OFF'}
                </button>
                <button
                  onClick={() => {
                    playClick();
                    setRenderMode((m) => (m === 'clay' ? 'wireframe' : m === 'wireframe' ? 'blueprint' : 'clay'));
                  }}
                  className={`px-2 py-1 border font-bold ${panelCls}`}
                >
                  {renderMode.toUpperCase()}
                </button>
                <button onClick={() => { sphRef.current = { theta: 0.65, phi: 1.12, radius: 5.4, dragging: false, lx: 0, ly: 0 }; }} className={`px-2 py-1 border font-bold ${panelCls}`}>
                  RESET CAM
                </button>
                <button onClick={handleUndo} className={`px-2 py-1 border font-bold ${panelCls}`} title="Undo (Ctrl+Z)">
                  UNDO
                </button>
                <button
                  onClick={() => {
                    const url = URL.createObjectURL(new Blob([JSON.stringify({ format: 'mzscene-v1', nodes: scene }, null, 2)], { type: 'application/json' }));
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `nova-scene-${Date.now()}.mzscene.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    setStatus('Saved .mzscene.json');
                  }}
                  className={`px-2 py-1 border font-bold ${panelCls}`}
                >
                  SAVE .MZSCENE
                </button>
                <input
                  ref={sceneFileRef}
                  type="file"
                  accept=".json,.mzscene.json"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const data = JSON.parse(await f.text());
                      if (Array.isArray(data?.nodes) && data.nodes.length) {
                        commitScene(() => data.nodes);
                        setSelectedId(data.nodes[0].id);
                        setStatus(`Loaded ${f.name} (${data.nodes.length} parts)`);
                      }
                    } catch {
                      setStatus('Invalid .mzscene.json file');
                    }
                    e.target.value = '';
                  }}
                />
                <button onClick={() => sceneFileRef.current?.click()} className={`px-2 py-1 border font-bold ${panelCls}`}>
                  LOAD .MZSCENE
                </button>
                <button
                  onClick={() => {
                    const maxSpan = scene.reduce((m, n) => Math.max(m, (Math.abs(n.x) + n.scale) * 40, (Math.abs(n.z) + n.scale) * 40), 0);
                    const maxH = scene.reduce((m, n) => Math.max(m, (n.y + 1.5 + n.scale) * 40), 0);
                    const fits = maxSpan <= 220 && maxH <= 250;
                    setStatus(`Print Bed Check: ~${Math.round(maxSpan)}×${Math.round(maxH)}mm — ${fits ? 'FITS 220×220×250mm BED ✓' : 'EXCEEDS STANDARD BED ⚠'}`);
                  }}
                  className={`px-2 py-1 border font-bold ${panelCls}`}
                  title="Check bounding dimensions against a standard 220×220×250mm 3D printer bed"
                >
                  PRINT CHECK
                </button>
              </div>
            </div>
          </main>

          {/* RIGHT: Transform, Export & Challenge */}
          <aside className={`lg:col-span-3 border-l p-3.5 space-y-3 overflow-y-auto ${panelCls}`}>
            <div className="font-mono text-[10px] font-bold uppercase text-[#80C6F2]">Transform: {selected?.name}</div>
            {selected && (
              <div className="space-y-2 text-xs">
                {(['x', 'y', 'z', 'scale'] as const).map((prop) => (
                  <label key={prop} className="block space-y-0.5">
                    <div className="flex justify-between font-mono text-[10px] opacity-70 uppercase">
                      <span>{prop}</span><span>{selected[prop].toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={prop === 'scale' ? 0.25 : -2.5}
                      max={2.5}
                      step={snapGrid && prop !== 'scale' ? '0.25' : '0.05'}
                      value={selected[prop]}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setScene((prev) => prev.map((m) => (m.id === selected.id ? { ...m, [prop]: val } : m)));
                      }}
                      className="w-full accent-[#F0CC66]"
                    />
                  </label>
                ))}
                <div className="flex items-center justify-between pt-1">
                  <button onClick={() => setSnapGrid((s) => !s)} className={`px-2 py-1 border font-mono text-[10px] ${btnCls}`}>
                    SNAP: {snapGrid ? 'ON' : 'OFF'}
                  </button>
                  {scene.length > 1 && (
                    <button onClick={() => setScene((prev) => prev.filter((m) => m.id !== selected.id))} className="px-2.5 py-1 border border-rose-400/60 text-rose-400 font-mono text-[10px]">
                      REMOVE
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-current/15 space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-[#4ECDC4]">Export &amp; BOM</div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <button onClick={exportObj} className={`py-1.5 border font-bold ${btnCls}`}>.OBJ</button>
                <button onClick={exportStl} className={`py-1.5 border font-bold ${btnCls}`}>.STL (3D Print)</button>
                <button onClick={exportBlueprintSvg} className={`py-1.5 border font-bold ${btnCls}`}>.SVG Plan</button>
                <button onClick={sendBomToLedger} className="py-1.5 border border-[#4ECDC4] text-[#4ECDC4] font-bold">BOM → LEDGER</button>
              </div>
            </div>

            {(() => {
              const CHALLENGES = [
                { id: 'shelter', title: 'Build a Shelter Frame', req: 'Use 2+ meshes incl. a Cone roof', check: () => scene.length >= 2 && scene.some((m) => m.shape === 'cone') },
                { id: 'ark', title: "Noah's Ark", req: 'Use a Cube hull + 2+ parts', check: () => scene.length >= 2 && scene.some((m) => m.shape === 'cube') },
                { id: 'beacon', title: 'Watchtower Beacon', req: 'Cylinder tower + Sphere flame', check: () => scene.some((m) => m.shape === 'cylinder') && scene.some((m) => m.shape === 'sphere') },
              ];
              const ch = CHALLENGES[activeChallengeIdx % CHALLENGES.length];
              const done = claimedChallenges.includes(ch.id);
              const ready = ch.check();
              return (
                <div className="pt-2 border-t border-current/15 space-y-1.5">
                  <div className="flex justify-between font-mono text-[10px] font-bold uppercase">
                    <span className="text-[#F0CC66]">DIORAMA CHALLENGE</span>
                    <button onClick={() => setActiveChallengeIdx((i) => (i + 1) % CHALLENGES.length)} className="underline">NEXT →</button>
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
                      setStatus(`✓ Challenge Complete (+20 XP)`);
                    }}
                    className="w-full py-1.5 border border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-mono text-[10px] font-bold uppercase disabled:opacity-40"
                  >
                    {done ? '★ BADGE EARNED' : ready ? 'CLAIM (+20 XP)' : 'BUILD TO UNLOCK'}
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
