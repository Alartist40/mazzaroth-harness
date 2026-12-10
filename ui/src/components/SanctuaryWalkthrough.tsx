import React, { useEffect, useRef, useState } from 'react';
import { ArchitecturalCrosshairs } from './ArchitecturalFrame';
import { awardHabitsXp, recordMasterySeal } from '../utils/habitsReward';
import { playClick, playSuccess } from '../utils/sfx';

interface SanctuaryStation {
  id: string;
  zone: string;
  name: string;
  ref: string;
  desc: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
}

const STATIONS: SanctuaryStation[] = [
  { id: 'altar', zone: 'OUTER COURT', name: 'Brazen Altar', ref: 'Exodus 27:1–8', desc: 'Acacia wood overlaid with bronze at the eastern gate — symbol of sacrifice and atonement.', x: -3.2, y: 0, z: 0, w: 1.1, h: 0.75, d: 1.1, color: '#D97742' },
  { id: 'laver', zone: 'OUTER COURT', name: 'Bronze Laver', ref: 'Exodus 30:17–21', desc: 'Basin of polished bronze mirrors filled with water for washing before entering the Holy Place.', x: -1.6, y: 0, z: 0, w: 0.7, h: 0.8, d: 0.7, color: '#4ECDC4' },
  { id: 'menorah', zone: 'HOLY PLACE', name: 'Golden Candlestick', ref: 'Exodus 25:31–40', desc: 'Seven-branched pure gold lampstand — the Light of the World illuminating the south side.', x: 0.6, y: 0, z: 1.1, w: 0.55, h: 1.15, d: 0.35, color: '#F0CC66' },
  { id: 'shewbread', zone: 'HOLY PLACE', name: 'Table of Shewbread', ref: 'Exodus 25:23–30', desc: 'Twelve loaves of unleavened bread arranged in two rows on the north side — Bread of Life.', x: 0.6, y: 0, z: -1.1, w: 0.8, h: 0.7, d: 0.5, color: '#E5B84B' },
  { id: 'incense', zone: 'HOLY PLACE', name: 'Altar of Incense', ref: 'Exodus 30:1–10', desc: 'Golden altar standing just before the veil, sending fragrant prayer-smoke upward.', x: 1.8, y: 0, z: 0, w: 0.55, h: 0.9, d: 0.55, color: '#c084fc' },
  { id: 'ark', zone: 'MOST HOLY PLACE', name: 'Ark of the Covenant', ref: 'Exodus 25:10–22 · Heb 9:4', desc: 'Gold-overlaid chest holding the Ten Commandments beneath the Mercy Seat & Cherubim.', x: 3.3, y: 0, z: 0, w: 0.95, h: 0.85, d: 0.65, color: '#FACC15' },
];

export const SanctuaryWalkthrough: React.FC<{ isCream: boolean }> = ({ isCream }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>('altar');
  const [visitedIds, setVisitedIds] = useState<string[]>(['altar']);
  const [orbitTick, setOrbitTick] = useState(0);
  const rotRef = useRef({ yaw: -0.65, pitch: 0.42, dragging: false, lastX: 0, lastY: 0 });

  const active = STATIONS.find((s) => s.id === selectedId) || STATIONS[0];

  const selectStation = (id: string) => {
    playClick();
    setSelectedId(id);
    if (!visitedIds.includes(id)) {
      const next = [...visitedIds, id];
      setVisitedIds(next);
      if (next.length === STATIONS.length) {
        playSuccess();
        recordMasterySeal('vesper', 'sanctuary_3d', 'Sanctuary Explorer');
        awardHabitsXp(20, 8, 'Sanctuary 3D Walkthrough Complete');
      }
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const project = (vx: number, vy: number, vz: number, w: number, h: number) => {
      const { yaw, pitch } = rotRef.current;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = vx * cy - vz * sy;
      const z1 = vx * sy + vz * cy;
      const y2 = vy * cp - z1 * sp;
      const z2 = vy * sp + z1 * cp;
      const scale = Math.min(w, h) * 0.14 / (1 + z2 * 0.11);
      return { sx: w * 0.5 + x1 * scale, sy: h * 0.56 - y2 * scale, z: z2 };
    };

    const drawBox = (cx: number, cy: number, cz: number, bw: number, bh: number, bd: number, stroke: string, fill: string, w: number, h: number) => {
      const hw = bw / 2, hd = bd / 2;
      const verts = [
        [cx - hw, cy, cz - hd], [cx + hw, cy, cz - hd], [cx + hw, cy, cz + hd], [cx - hw, cy, cz + hd],
        [cx - hw, cy + bh, cz - hd], [cx + hw, cy + bh, cz - hd], [cx + hw, cy + bh, cz + hd], [cx - hw, cy + bh, cz + hd],
      ].map(([x, y, z]) => project(x, y, z, w, h));
      const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(verts[4].sx, verts[4].sy);
      [5, 6, 7].forEach((i) => ctx.lineTo(verts[i].sx, verts[i].sy));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.beginPath();
      edges.forEach(([a, b]) => {
        ctx.moveTo(verts[a].sx, verts[a].sy);
        ctx.lineTo(verts[b].sx, verts[b].sy);
      });
      ctx.stroke();
      return project(cx, cy + bh + 0.35, cz, w, h);
    };

    let raf = 0;
    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width, h = rect.height;

      ctx.fillStyle = isCream ? '#EFE1C6' : '#0b0912';
      ctx.fillRect(0, 0, w, h);

      // Outer Court & Tabernacle Tent Footprint
      ctx.lineWidth = 1;
      drawBox(0, -0.02, 0, 8.8, 0.04, 3.8, isCream ? 'rgba(43,36,28,0.3)' : 'rgba(235,228,214,0.22)', 'rgba(240,204,102,0.04)', w, h);
      drawBox(1.85, 0, 0, 4.1, 1.55, 2.8, isCream ? 'rgba(158,91,20,0.45)' : 'rgba(240,204,102,0.4)', 'rgba(240,204,102,0.06)', w, h);

      STATIONS.forEach((st) => {
        const isSel = st.id === selectedId;
        ctx.lineWidth = isSel ? 2.1 : 1.1;
        const lblPt = drawBox(
          st.x, st.y, st.z, st.w, st.h, st.d,
          isSel ? st.color : (isCream ? '#2B241C' : '#94a3b8'),
          isSel ? `${st.color}44` : `${st.color}18`,
          w, h,
        );
        ctx.font = `${isSel ? '700' : '500'} 10px "JetBrains Mono", monospace`;
        ctx.fillStyle = isSel ? (isCream ? '#221C16' : '#F0CC66') : (isCream ? 'rgba(34,28,22,0.7)' : 'rgba(242,236,225,0.65)');
        ctx.textAlign = 'center';
        ctx.fillText(st.name.toUpperCase(), lblPt.sx, lblPt.sy);
      });
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [selectedId, isCream, orbitTick]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!rotRef.current.dragging) return;
    const dx = e.clientX - rotRef.current.lastX;
    const dy = e.clientY - rotRef.current.lastY;
    rotRef.current.lastX = e.clientX;
    rotRef.current.lastY = e.clientY;
    rotRef.current.yaw += dx * 0.008;
    rotRef.current.pitch = Math.max(0.12, Math.min(1.2, rotRef.current.pitch + dy * 0.006));
    setOrbitTick((t) => (t + 1) % 100000);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className={`px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 ${
        isCream ? 'border-[#2B241C]/45 bg-[#EAD9B7]/90 text-[#221C16]' : 'border-[#EBE4D6]/20 bg-[#18161E]/90 text-[#F2ECE1]'
      }`}>
        <div className="flex flex-wrap gap-1">
          {STATIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => selectStation(s.id)}
              className={`px-2 py-1 border font-mono text-[0.58rem] uppercase transition-colors ${
                selectedId === s.id
                  ? isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16] font-bold' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold'
                  : visitedIds.includes(s.id)
                    ? isCream ? 'border-[#2F6F4E]/50 text-[#2F6F4E]' : 'border-[#4ECDC4]/50 text-[#4ECDC4]'
                    : 'border-current/25 opacity-75 hover:opacity-100'
              }`}
            >
              {visitedIds.includes(s.id) ? '✓ ' : ''}{s.name}
            </button>
          ))}
        </div>
        <span className="font-mono text-[0.58rem] opacity-75">
          {visitedIds.length}/{STATIONS.length} STATIONS · DRAG TO ORBIT
        </span>
      </div>

      <div className="relative flex-1 min-h-[280px]">
        <canvas
          ref={canvasRef}
          onMouseDown={(e) => {
            rotRef.current.dragging = true;
            rotRef.current.lastX = e.clientX;
            rotRef.current.lastY = e.clientY;
          }}
          onMouseMove={handleMouseMove}
          onMouseUp={() => { rotRef.current.dragging = false; }}
          onMouseLeave={() => { rotRef.current.dragging = false; }}
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />

        <div className={`absolute bottom-4 left-4 right-4 sm:right-auto sm:w-96 border p-3.5 backdrop-blur-sm space-y-1.5 ${
          isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/65 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
        }`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          <div className="flex items-center justify-between font-mono text-[0.58rem] font-bold">
            <span style={{ color: active.color }}>{active.zone}</span>
            <span className="opacity-70">{active.ref}</span>
          </div>
          <div className="text-sm font-bold">{active.name}</div>
          <p className="text-xs opacity-85 leading-relaxed">{active.desc}</p>
        </div>
      </div>
    </div>
  );
};
