import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { useSuite } from '../context/SuiteContext';
import { useCanvasActive } from '../hooks/useCanvasVisibility';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { SttMicButton, TtsReadButton, VoicePicker } from '../components/VoiceControls';
import { FormattedAiText } from '../components/FormattedAiText';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

const LibrarianWorkspace: React.FC = () => {
  const { sendToAcademy, theme, tr } = useSuite();
  const isCream = theme === 'cream';
  const [threads, setThreads] = useState([
    { id: 't1', title: 'Solar Storage & Lead-Acid Recovery', books: 14, time: '12m ago' },
    { id: 't2', title: 'Celestial Latitude Sighting Methods', books: 8, time: '2h ago' },
    { id: 't3', title: 'Biosand Water Filtration Ratios', books: 19, time: 'Yesterday' }
  ]);
  const [activeThreadId, setActiveThreadId] = useState('t1');
  const [selectedAgentId, setSelectedAgentId] = useState<'archivist' | 'vector' | 'field' | 'synth'>('archivist');
  const [activeRoom, setActiveRoom] = useState<'corridor' | 'main-office' | 'meeting-room' | 'server-room' | 'lunch-room'>('corridor');
  const [hoveredDoorLabel, setHoveredDoorLabel] = useState<string | null>(null);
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
  const activeRoomRef = useRef(activeRoom);
  activeRoomRef.current = activeRoom;
  const selectedAgentRef = useRef(selectedAgentId);
  selectedAgentRef.current = selectedAgentId;
  const hoveredDoorRef = useRef<string | null>(hoveredDoorLabel);
  hoveredDoorRef.current = hoveredDoorLabel;
  const assignRequestRef = useRef<{ id: string; room: 'corridor' | 'main-office' | 'meeting-room' | 'server-room' | 'lunch-room' } | null>(null);
  const draggedAgentRef = useRef<{
    id: 'archivist' | 'vector' | 'field' | 'synth';
    pctX: number;
    pctY: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const stageMetricsRef = useRef<{ ox: number; oy: number; sw: number; sh: number }>({ ox: 0, oy: 0, sw: 800, sh: 600 });
  const agentHitRef = useRef<{ id: 'archivist' | 'vector' | 'field' | 'synth'; x: number; y: number; r: number; footX: number; footY: number }[]>([]);
  const doorHitRef = useRef<{ toRoom: 'corridor' | 'main-office' | 'meeting-room' | 'server-room' | 'lunch-room'; label: string; x: number; y: number; w: number; h: number }[]>([]);
  const collabStateRef = useRef<{ active: boolean; primaryId: string; partnerId: string; bubbleA: string; bubbleB: string; until: number }>({
    active: false,
    primaryId: 'archivist',
    partnerId: 'vector',
    bubbleA: '',
    bubbleB: '',
    until: 0,
  });

  useEffect(() => {
    const canvas = officeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let tick = 0;

    type RoomId = 'corridor' | 'main-office' | 'meeting-room' | 'server-room' | 'lunch-room';
    const ROOM_DEFS: Record<
      RoomId,
      {
        name: string;
        bgDay: string;
        bgNight: string;
        doors: { toRoom: RoomId; label: string; x: number; y: number; w: number; h: number }[];
        props: { src: string; x: number; y: number; w: number; h: number }[];
      }
    > = {
      corridor: {
        name: 'Corridor',
        bgDay: '/resources/office/bg/corridor-day.webp',
        bgNight: '/resources/office/bg/corridor-night.webp',
        doors: [
          { toRoom: 'meeting-room', label: 'Meeting Room', x: 25, y: 22.9, w: 9, h: 28.4 },
          { toRoom: 'server-room', label: 'Server Room', x: 58.8, y: 23.8, w: 8.9, h: 29.8 },
          { toRoom: 'lunch-room', label: 'Lunch Room', x: 70.8, y: 30.4, w: 9, h: 28.2 },
          { toRoom: 'main-office', label: 'Main Office', x: 83.2, y: 36.8, w: 9.1, h: 30.2 },
        ],
        props: [],
      },
      'main-office': {
        name: 'Main Office',
        bgDay: '/resources/office/bg/office-day.png',
        bgNight: '/resources/office/bg/office-night.png',
        doors: [{ toRoom: 'corridor', label: 'Corridor', x: 64.8, y: 21.8, w: 7.7, h: 27.3 }],
        props: [
          { src: '/resources/office/furniture/standing-desk-left-front.png', x: 26, y: 58, w: 9, h: 16 },
          { src: '/resources/office/furniture/standing-desk-right-front.png', x: 44, y: 48, w: 9, h: 16 },
          { src: '/resources/office/furniture/standing-desk-left-front.png', x: 54, y: 71, w: 9, h: 16 },
          { src: '/resources/office/furniture/standing-desk-right-front.png', x: 72, y: 60, w: 9, h: 16 },
        ],
      },
      'meeting-room': {
        name: 'Meeting Room',
        bgDay: '/resources/office/bg/meeting-room-day.webp',
        bgNight: '/resources/office/bg/meeting-room-night.webp',
        doors: [{ toRoom: 'corridor', label: 'Corridor', x: 64.8, y: 21.8, w: 8.4, h: 28.4 }],
        props: [
          { src: '/resources/office/rooms/whiteboard-mobile.webp', x: 41, y: 35, w: 8, h: 15 },
          { src: '/resources/office/rooms/meeting-chair-rear-left.webp', x: 44, y: 65, w: 4.5, h: 8 },
          { src: '/resources/office/rooms/meeting-table.webp', x: 35, y: 54, w: 28, h: 26 },
          { src: '/resources/office/rooms/meeting-chair-front-right.webp', x: 36, y: 58, w: 4.5, h: 8 },
        ],
      },
      'server-room': {
        name: 'Server Room',
        bgDay: '/resources/office/bg/server-room-day.webp',
        bgNight: '/resources/office/bg/server-room-night.webp',
        doors: [{ toRoom: 'corridor', label: 'Corridor', x: 64.6, y: 24, w: 9.4, h: 29.6 }],
        props: [
          { src: '/resources/office/rooms/server-rack-1.webp', x: 38, y: 36, w: 8, h: 21 },
          { src: '/resources/office/rooms/server-rack-2.webp', x: 33, y: 39, w: 8, h: 21 },
          { src: '/resources/office/rooms/server-rack-3.webp', x: 28, y: 42, w: 8, h: 21 },
          { src: '/resources/office/rooms/network-cabinet.webp', x: 10, y: 54, w: 8, h: 18 },
          { src: '/resources/office/rooms/crash-cart.webp', x: 75, y: 58, w: 8, h: 14 },
        ],
      },
      'lunch-room': {
        name: 'Lunch Room',
        bgDay: '/resources/office/bg/lunch-room-day.webp',
        bgNight: '/resources/office/bg/lunch-room-night.webp',
        doors: [{ toRoom: 'corridor', label: 'Corridor', x: 70.8, y: 30.4, w: 9, h: 28.2 }],
        props: [
          { src: '/resources/office/rooms/vending-machine.webp', x: 42, y: 30, w: 8, h: 18 },
          { src: '/resources/office/rooms/fridge.webp', x: 49, y: 34, w: 7, h: 16 },
          { src: '/resources/office/rooms/water-cooler.webp', x: 56, y: 38, w: 5, h: 14 },
          { src: '/resources/office/rooms/cafe-table.webp', x: 35, y: 60, w: 12, h: 14 },
          { src: '/resources/office/rooms/cafe-table.webp', x: 57, y: 66, w: 12, h: 14 },
        ],
      },
    };

    const agents: {
      id: 'archivist' | 'vector' | 'field' | 'synth';
      name: string;
      dataset: string;
      sprite: string;
      color: string;
      room: RoomId;
      x: number;
      y: number;
      destX: number;
      destY: number;
      waitUntil: number;
      facingLeft: boolean;
      nextRoom?: RoomId;
    }[] = [
      { id: 'archivist', name: 'ARCHIVIST', dataset: 'Bible / EGW', sprite: '/resources/office/manager.png', color: '#facc15', room: 'corridor', x: 48, y: 62, destX: 48, destY: 62, waitUntil: 0, facingLeft: false },
      { id: 'vector', name: 'VECTOR', dataset: 'Nebula Vault', sprite: '/resources/office/reviewer.png', color: '#38bdf8', room: 'server-room', x: 52, y: 58, destX: 52, destY: 58, waitUntil: 1500, facingLeft: true },
      { id: 'field', name: 'FIELD', dataset: 'JYM / Maps', sprite: '/resources/office/tester.png', color: '#c084fc', room: 'lunch-room', x: 44, y: 62, destX: 44, destY: 62, waitUntil: 2500, facingLeft: false },
      { id: 'synth', name: 'SYNTH', dataset: 'Local LLM', sprite: '/resources/office/fullstack.png', color: '#34d399', room: 'main-office', x: 54, y: 66, destX: 54, destY: 66, waitUntil: 3200, facingLeft: true },
    ];

    const ROOM_WALK_BOUNDS: Record<RoomId, { minX: number; maxX: number; minY: number; maxY: number }> = {
      corridor: { minX: 24, maxX: 78, minY: 54, maxY: 78 },
      'main-office': { minX: 24, maxX: 76, minY: 52, maxY: 78 },
      'meeting-room': { minX: 26, maxX: 72, minY: 54, maxY: 76 },
      'server-room': { minX: 38, maxX: 72, minY: 48, maxY: 72 },
      'lunch-room': { minX: 30, maxX: 72, minY: 52, maxY: 76 },
    };

    const imgCache: Record<string, HTMLImageElement> = {};
    const loadImg = (src: string) => {
      if (imgCache[src]) return imgCache[src];
      const im = new Image();
      im.src = src;
      imgCache[src] = im;
      return im;
    };
    Object.values(ROOM_DEFS).forEach((r) => {
      loadImg(r.bgDay);
      loadImg(r.bgNight);
      r.props.forEach((p) => loadImg(p.src));
    });
    agents.forEach((ag) => loadImg(ag.sprite));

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
      tick += 0.03 + pulseBoostRef.current * 0.05;
      pulseBoostRef.current = Math.max(0, pulseBoostRef.current - 0.015);
      const isCollab = collabStateRef.current.active && Date.now() < collabStateRef.current.until;

      const curRoom = activeRoomRef.current;
      const curSelected = selectedAgentRef.current;
      const curHoveredDoor = hoveredDoorRef.current;
      const room = ROOM_DEFS[curRoom];
      const bgImg = loadImg(isCream ? room.bgDay : room.bgNight);

      // Fit 4:3 isometric stage cleanly centered inside canvas
      const aspect = 800 / 600;
      let sw = w;
      let sh = w / aspect;
      if (sh > h) {
        sh = h;
        sw = h * aspect;
      }
      const ox = (w - sw) * 0.5;
      const oy = (h - sh) * 0.5;
      stageMetricsRef.current = { ox, oy, sw, sh };

      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, ox, oy, sw, sh);
      }

      // Clickable door hitboxes + subtle hover highlight
      doorHitRef.current = room.doors.map((d) => {
        const dx = ox + (d.x / 100) * sw;
        const dy = oy + (d.y / 100) * sh;
        const dw = (d.w / 100) * sw;
        const dh = (d.h / 100) * sh;
        if (curHoveredDoor === d.label) {
          ctx.save();
          ctx.strokeStyle = '#F0CC66';
          ctx.fillStyle = 'rgba(240, 204, 102, 0.18)';
          ctx.lineWidth = 2;
          ctx.fillRect(dx, dy, dw, dh);
          ctx.strokeRect(dx, dy, dw, dh);
          ctx.fillStyle = '#141218';
          ctx.fillRect(dx, dy - 18, Math.max(dw, 92), 16);
          ctx.fillStyle = '#F0CC66';
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`→ ${d.label.toUpperCase()}`, dx + Math.max(dw, 92) * 0.5, dy - 7);
          ctx.restore();
        }
        return { toRoom: d.toRoom, label: d.label, x: dx, y: dy, w: dw, h: dh };
      });

      // Draw room furniture sprites
      room.props.forEach((p) => {
        const pImg = imgCache[p.src];
        if (pImg && pImg.complete && pImg.naturalWidth > 0) {
          ctx.drawImage(pImg, ox + (p.x / 100) * sw, oy + (p.y / 100) * sh, (p.w / 100) * sw, (p.h / 100) * sh);
        }
      });

      // Update all agents' autonomous wandering, cross-room travel, and drag-carry
      const now = Date.now();
      const dragged = draggedAgentRef.current;
      const assignReq = assignRequestRef.current;
      agents.forEach((ag) => {
        if (assignReq && assignReq.id === ag.id) {
          ag.room = assignReq.room;
          const b = ROOM_WALK_BOUNDS[assignReq.room];
          ag.x = (b.minX + b.maxX) * 0.5;
          ag.y = (b.minY + b.maxY) * 0.5;
          ag.destX = ag.x;
          ag.destY = ag.y;
          ag.nextRoom = undefined;
          ag.waitUntil = now + 4000;
          assignRequestRef.current = null;
        }
        if (dragged && dragged.id === ag.id) {
          ag.room = curRoom;
          ag.x = dragged.pctX;
          ag.y = dragged.pctY;
          ag.destX = dragged.pctX;
          ag.destY = dragged.pctY;
          ag.nextRoom = undefined;
          ag.waitUntil = now + 2200;
          return;
        }
        // Collaborating agents gather in the Meeting Room
        if (isCollab && (ag.id === collabStateRef.current.primaryId || ag.id === collabStateRef.current.partnerId)) {
          if (ag.room !== 'meeting-room') {
            ag.room = 'meeting-room';
            ag.x = 64;
            ag.y = 52;
          }
          ag.destX = ag.id === collabStateRef.current.primaryId ? 40 : 56;
          ag.destY = 63;
          ag.nextRoom = undefined;
        }

        const dx = ag.destX - ag.x;
        const dy = ag.destY - ag.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.4) {
          const step = 0.24;
          ag.x += (dx / dist) * Math.min(step, dist);
          ag.y += (dy / dist) * Math.min(step, dist);
          if (Math.abs(dx) > 0.15) ag.facingLeft = dx < 0;
        } else {
          ag.x = ag.destX;
          ag.y = ag.destY;
          if (ag.nextRoom) {
            const destRoom = ag.nextRoom;
            ag.room = destRoom;
            const b = ROOM_WALK_BOUNDS[destRoom];
            ag.x = (b.minX + b.maxX) * 0.5 + (Math.random() - 0.5) * 14;
            ag.y = b.minY + 4;
            ag.destX = ag.x + (Math.random() - 0.5) * 16;
            ag.destY = b.minY + Math.random() * (b.maxY - b.minY);
            ag.nextRoom = undefined;
            ag.waitUntil = now + 2200 + Math.random() * 2500;
          } else if (now > ag.waitUntil) {
            const doors = ROOM_DEFS[ag.room].doors;
            if (doors.length > 0 && Math.random() < 0.30) {
              const d = doors[Math.floor(Math.random() * doors.length)];
              ag.destX = d.x + d.w * 0.5;
              ag.destY = Math.min(76, d.y + d.h + 4);
              ag.nextRoom = d.toRoom;
            } else {
              const b = ROOM_WALK_BOUNDS[ag.room];
              ag.destX = b.minX + Math.random() * (b.maxX - b.minX);
              ag.destY = b.minY + Math.random() * (b.maxY - b.minY);
              ag.waitUntil = now + 2400 + Math.random() * 3400;
            }
          }
        }
      });

      // Draw only the agents currently inside curRoom, scaled proportionally to the isometric room
      agentHitRef.current = [];
      const charH = Math.max(58, Math.round(sh * 0.165));
      const charW = Math.round(charH * 0.42);
      const visibleAgents = agents.filter((a) => a.room === curRoom).sort((a, b) => a.y - b.y);
      visibleAgents.forEach((ag, idx) => {
        const isCarried = dragged?.id === ag.id;
        const moving = !isCarried && Math.hypot(ag.destX - ag.x, ag.destY - ag.y) > 0.45;
        const px = ox + (ag.x / 100) * sw;
        const py = oy + (ag.y / 100) * sh;
        const isSelected = curSelected === ag.id;
        const stride = moving ? Math.sin(tick * 12 + idx) * 2.2 : 0;
        const lift = isCarried ? 10 : 0;

        if (isSelected || isCarried) {
          ctx.strokeStyle = isCarried ? '#4ECDC4' : '#F0CC66';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px, py + 2, charW * 0.55, 6, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = isCarried ? '#4ECDC4' : '#F0CC66';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(isCarried ? '✋' : '★', px, py - charH - 6 - lift);
        }

        const charImg = imgCache[ag.sprite];
        if (charImg && charImg.complete && charImg.naturalWidth > 0) {
          const natW = Math.round(charH * (charImg.naturalWidth / charImg.naturalHeight));
          ctx.save();
          ctx.translate(px, py - charH * 0.5 - lift);
          if (ag.facingLeft) ctx.scale(-1, 1);
          if (moving) ctx.rotate(stride * 0.025);
          ctx.drawImage(charImg, -natW * 0.5, -charH * 0.5, natW, charH);
          ctx.restore();
        }

        ctx.textAlign = 'center';
        ctx.font = '800 9px "JetBrains Mono", monospace';
        ctx.fillStyle = isSelected ? '#F0CC66' : ag.color;
        ctx.fillText(ag.name, px, py + 15);

        agentHitRef.current.push({
          id: ag.id,
          x: px,
          y: py - charH * 0.45,
          r: Math.max(42, charW * 1.45),
          footX: px,
          footY: py,
        });

        if (isCollab && (ag.id === collabStateRef.current.primaryId || ag.id === collabStateRef.current.partnerId)) {
          const msg = ag.id === collabStateRef.current.primaryId ? collabStateRef.current.bubbleA : collabStateRef.current.bubbleB;
          if (msg) {
            ctx.fillStyle = '#141218';
            ctx.strokeStyle = ag.color;
            ctx.lineWidth = 1.2;
            ctx.fillRect(px - 60, py - charH - 28, 120, 17);
            ctx.strokeRect(px - 60, py - charH - 28, 120, 17);
            ctx.fillStyle = '#F2ECE1';
            ctx.font = '600 7.5px "JetBrains Mono", monospace';
            ctx.fillText(msg, px, py - charH - 16);
          }
        }
      });
      ctx.textAlign = 'left';

      if (canvasActive) animId = requestAnimationFrame(draw);
    };

    if (canvasActive) animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [canvasActive, isCream]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q) return;
    pulseBoostRef.current = 1.0;
    collabStateRef.current = {
      active: true,
      primaryId: selectedAgentId,
      partnerId: selectedAgentId === 'vector' ? 'archivist' : 'vector',
      bubbleA: `Querying ${selectedAgentId.toUpperCase()}...`,
      bubbleB: 'Cross-checking dataset!',
      until: Date.now() + 7000,
    };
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
    <div className={`flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
      {/* Left: Past Conversations */}
      <aside className={`lg:col-span-3 border-b lg:border-b-0 lg:border-r p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden ${isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/70' : 'border-[#EBE4D6]/20 bg-[#18161E]/85'}`}>
        <div className="flex items-center justify-between">
          <span className={`font-mono text-xs font-bold uppercase ${isCream ? 'text-[#221C16]' : 'text-[#F0CC66]'}`}>{tr('librarianVault')}</span>
          <button
            onClick={() => {
              const id = `t${Date.now()}`;
              setThreads((prev) => [{ id, title: 'New Archive Inquiry', books: 420, time: 'Just now' }, ...prev]);
              setActiveThreadId(id);
            }}
            className={`px-2 py-1 border font-mono text-[0.6rem] font-bold uppercase transition-colors ${
              isCream
                ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]'
                : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
            }`}
          >
            {tr('newBtn')}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
          {threads.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveThreadId(t.id)}
              className={`w-full text-left p-2.5 border transition-colors ${
                t.id === activeThreadId
                  ? isCream
                    ? 'border-[#2B241C]/65 bg-[#E4D1AD]'
                    : 'border-[#F0CC66]/70 bg-[#22202B]'
                  : isCream
                    ? 'border-[#2B241C]/30 bg-[#EFE1C6] hover:bg-[#E4D1AD]/60'
                    : 'border-[#EBE4D6]/15 bg-[#141218] hover:border-[#EBE4D6]/40'
              }`}
            >
              <div className="text-xs font-semibold truncate">{t.title}</div>
              <div className="flex items-center justify-between font-mono text-[0.58rem] opacity-65 mt-1">
                <span>{t.books} VOLUMES</span>
                <span>{t.time}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Center: Claude-Office Isometric Multi-Room Stage */}
      <main className={`lg:col-span-5 relative min-h-0 overflow-hidden flex flex-col ${isCream ? 'bg-[#EFE1C6]' : 'bg-[#121215]'}`}>
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 m-2.5">
          <div className={`inline-block font-mono text-[0.6rem] tracking-widest uppercase px-2.5 py-1 border ${
            isCream ? 'bg-[#EAD9B7]/90 border-[#2B241C]/45 text-[#221C16]' : 'bg-[#18161E]/90 border-[#EBE4D6]/25 text-[#F0CC66]'
          }`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={3} />
            CLICK A DOOR OR AGENT · {activeRoom.toUpperCase()}
          </div>
          <div className="flex flex-wrap items-center gap-1 font-mono text-[9px]">
            {(['archivist', 'vector', 'field', 'synth'] as const).map((aid) => (
              <button
                key={aid}
                onClick={() => setSelectedAgentId(aid)}
                className={`px-1.5 py-0.5 border uppercase ${
                  selectedAgentId === aid ? 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218] font-bold' : 'border-current/25 opacity-70 hover:opacity-100'
                }`}
              >
                {aid}
              </button>
            ))}
            <select
              value=""
              onChange={(e) => {
                const r = e.target.value as 'corridor' | 'main-office' | 'meeting-room' | 'server-room' | 'lunch-room';
                if (!r) return;
                assignRequestRef.current = { id: selectedAgentId, room: r };
                setActiveRoom(r);
              }}
              className="h-5 px-1 border border-current/25 bg-transparent text-[9px] uppercase"
              title="Send selected agent to room"
            >
              <option value="" className="bg-[#18161E]">SEND →</option>
              <option value="server-room" className="bg-[#18161E]">SERVER ROOM</option>
              <option value="main-office" className="bg-[#18161E]">MAIN OFFICE</option>
              <option value="meeting-room" className="bg-[#18161E]">MEETING ROOM</option>
              <option value="lunch-room" className="bg-[#18161E]">LUNCH ROOM</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-1 font-mono text-[9px]">
            {([
              ['corridor', 'CORRIDOR'],
              ['main-office', 'OFFICE'],
              ['meeting-room', 'MEETING'],
              ['server-room', 'SERVERS'],
              ['lunch-room', 'LUNCH'],
            ] as const).map(([rid, lbl]) => (
              <button
                key={rid}
                onClick={() => setActiveRoom(rid)}
                className={`px-2 py-0.5 border uppercase ${
                  activeRoom === rid ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold' : 'border-current/25 opacity-75 hover:opacity-100'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
        <canvas
          ref={officeCanvasRef}
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;
            // Pick closest agent within generous hitbox
            let best: (typeof agentHitRef.current)[number] | null = null;
            let bestDist = Infinity;
            for (const a of agentHitRef.current) {
              const d = Math.hypot(a.x - mx, a.y - my);
              if (d <= a.r && d < bestDist) {
                best = a;
                bestDist = d;
              }
            }
            if (best) {
              setSelectedAgentId(best.id);
              const { ox, oy, sw, sh } = stageMetricsRef.current;
              const offsetX = mx - best.footX;
              const offsetY = my - best.footY;
              const pctX = Math.max(10, Math.min(90, ((mx - offsetX - ox) / Math.max(1, sw)) * 100));
              const pctY = Math.max(25, Math.min(88, ((my - offsetY - oy) / Math.max(1, sh)) * 100));
              draggedAgentRef.current = { id: best.id, pctX, pctY, offsetX, offsetY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;
            if (draggedAgentRef.current) {
              const { ox, oy, sw, sh } = stageMetricsRef.current;
              const { offsetX, offsetY } = draggedAgentRef.current;
              draggedAgentRef.current.pctX = Math.max(10, Math.min(90, ((mx - offsetX - ox) / Math.max(1, sw)) * 100));
              draggedAgentRef.current.pctY = Math.max(25, Math.min(88, ((my - offsetY - oy) / Math.max(1, sh)) * 100));
              return;
            }
            const door = doorHitRef.current.find((d) => mx >= d.x && mx <= d.x + d.w && my >= d.y && my <= d.y + d.h);
            setHoveredDoorLabel(door ? door.label : null);
          }}
          onPointerUp={(e) => {
            if (draggedAgentRef.current) {
              draggedAgentRef.current = null;
              try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
            }
          }}
          onPointerLeave={() => {
            setHoveredDoorLabel(null);
            draggedAgentRef.current = null;
          }}
          onClick={(e) => {
            if (draggedAgentRef.current) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;
            const hit = agentHitRef.current.find((a) => Math.hypot(a.x - mx, a.y - my) <= a.r);
            if (hit) {
              setSelectedAgentId(hit.id);
              return;
            }
            const door = doorHitRef.current.find((d) => mx >= d.x && mx <= d.x + d.w && my >= d.y && my <= d.y + d.h);
            if (door) {
              setActiveRoom(door.toRoom);
              setHoveredDoorLabel(null);
            }
          }}
          className="flex-1 w-full min-h-0 block cursor-pointer touch-none"
        />
      </main>

      {/* Right: Queries & Cited Recall */}
      <aside className={`lg:col-span-4 border-t lg:border-t-0 lg:border-l p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden ${isCream ? 'border-[#2B241C]/40 bg-[#EAD9B7]/70' : 'border-[#EBE4D6]/20 bg-[#18161E]/85'}`}>
        <div className="flex items-center justify-between shrink-0">
          <span className="text-xs font-bold uppercase tracking-wider font-mono">{tr('citedRecall')}</span>
          <div className="flex items-center gap-1.5 font-mono text-[0.55rem]">
            <span className={`px-1.5 py-0.5 border ${isCream ? 'border-[#2B241C]/40 bg-[#EFE1C6] text-[#221C16]/75' : 'border-[#EBE4D6]/20 bg-[#141218] text-[#F2ECE1]/70'}`}>
              CTX {Math.min(2048, Math.round(messages.reduce((a, m) => a + m.text.length, 0) / 4))}/2048
            </span>
            <span className={`px-1.5 py-0.5 border font-bold ${isCream ? 'border-[#2F6F4E]/60 bg-[#2F6F4E]/15 text-[#2F6F4E]' : 'border-[#6FE0A4]/50 bg-[#6FE0A4]/10 text-[#6FE0A4]'}`}>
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
                  ? isCream
                    ? 'border-[#2B241C]/50 bg-[#E4D1AD] ml-6'
                    : 'border-[#F0CC66]/40 bg-[#22202B] ml-6'
                  : isCream
                    ? 'border-[#2B241C]/35 bg-[#F3E5C8] mr-4'
                    : 'border-[#EBE4D6]/20 bg-[#141218] mr-4'
              }`}
            >
              <div className="font-mono text-[0.55rem] uppercase opacity-65 mb-1">
                {m.role === 'user' ? 'QUERY' : 'LIBRARIAN RECALL · MULTI-AGENT COLLAB'}
              </div>
              {m.role === 'ai' ? (
                <FormattedAiText text={m.text} className="text-xs leading-relaxed opacity-95" />
              ) : (
                <p className="text-xs leading-relaxed opacity-90">{m.text}</p>
              )}
              {m.role === 'ai' && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => sendToAcademy({ title: 'Librarian Recall', content: m.text, source: m.citations?.join(' · ') })}
                    className={`px-2.5 py-0.5 border font-mono text-[0.55rem] font-bold uppercase transition-colors ${
                      isCream
                        ? 'border-[#2B241C]/50 bg-[#EFE1C6] text-[#221C16] hover:bg-[#D7C094]'
                        : 'border-[#EBE4D6]/30 text-[#F0CC66] hover:bg-[#F0CC66] hover:text-[#141218]'
                    }`}
                  >
                    {tr('studyInAcademy')}
                  </button>
                  <TtsReadButton text={m.text} label="LISTEN" />
                </div>
              )}
              {m.citations && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {m.citations.map((c) => (
                    <span
                      key={c}
                      className={`px-2 py-0.5 border font-mono text-[0.55rem] ${
                        isCream ? 'bg-[#EAD9B7] border-[#2B241C]/35 text-[#221C16]' : 'bg-[#18161E] border-[#EBE4D6]/20 text-[#F0CC66]'
                      }`}
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleAsk} className="flex gap-1.5 items-center shrink-0">
          <VoicePicker />
          <SttMicButton onTranscript={(t) => setPrompt((cur) => (cur ? `${cur} ${t}` : t))} className="h-9" />
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={`Ask ${selectedAgentId.toUpperCase()} (${tr('askLibrarian')})`}
            className={`flex-1 h-9 px-3 border text-xs focus:outline-none ${
              isCream
                ? 'bg-[#F3E5C8] border-[#2B241C]/45 focus:border-[#2B241C] text-[#221C16] placeholder-[#221C16]/45'
                : 'bg-[#141218] border-[#EBE4D6]/25 focus:border-[#F0CC66] text-[#F2ECE1] placeholder-[#F2ECE1]/40'
            }`}
          />
          <button
            type="submit"
            className={`px-4 h-9 border font-mono text-xs font-bold uppercase transition-colors ${
              isCream
                ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]'
                : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] hover:bg-[#F5D97F]'
            }`}
          >
            {tr('askBtn')}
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
