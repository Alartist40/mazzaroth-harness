import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import { useSuite } from '../context/SuiteContext';
import { useCanvasActive } from '../hooks/useCanvasVisibility';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { awardHabitsXp, recordMasterySeal } from '../utils/habitsReward';
import { playClick, playStarHop, playSuccess, playToggle } from '../utils/sfx';
import type {
  ConstellationDef, StarSystemDef
} from '../types';

const STAR_HOP_ROUTES: Record<string, { label: string; hops: [string, number, string][] }> = {
  polaris: {
    label: 'Merak → Dubhe → Polaris',
    hops: [
      ['ursa_major', 3, 'Merak'],
      ['ursa_major', 2, 'Dubhe'],
      ['ursa_minor', 0, 'Polaris (North Star)'],
    ],
  },
  pleiades: {
    label: 'Rigel → Orion Belt → Aldebaran → Pleiades',
    hops: [
      ['orion', 4, 'Rigel'],
      ['orion', 2, 'Alnitak (Belt)'],
      ['taurus', 0, 'Aldebaran'],
      ['pleiades', 0, 'Pleiades (Seven Sisters)'],
    ],
  },
  sirius: {
    label: 'Betelgeuse → Orion Belt → Sirius',
    hops: [
      ['orion', 0, 'Betelgeuse'],
      ['orion', 2, 'Orion Belt'],
      ['canis_major', 0, 'Sirius (Brightest Star)'],
    ],
  },
};

const CONSTELLATION_LORE: Record<string, { ref: string; story: string }> = {
  orion: { ref: 'Job 9:9 · Job 38:31', story: 'The Hunter — "Canst thou loose the bands of Orion?" Three belt stars point northwest to Aldebaran & Pleiades, and southeast to Sirius.' },
  pleiades: { ref: 'Job 38:31 · Amos 5:8', story: 'The Seven Sisters (Kimah) — Open cluster in Taurus used by ancient mariners to mark the spring sailing season.' },
  ursa_major: { ref: 'Job 9:9 · Job 38:32', story: 'The Great Bear (Arcturus/Mazzaroth) — Pointer stars Merak and Dubhe extend 5× to Polaris for true north field navigation.' },
  ursa_minor: { ref: 'Polaris Anchor', story: 'The Little Dipper — Anchored at the tip of its handle by Polaris, the stationary North Star of the northern sky.' },
  cygnus: { ref: 'Northern Cross', story: 'Soaring along the Milky Way river; Deneb, Vega, and Altair form the Summer Triangle.' },
  crux: { ref: 'Southern Cross', story: 'Southern hemisphere navigator — extending its long axis 4.5× points toward the South Celestial Pole.' },
};

let cachedAstronomy: { constellations: ConstellationDef[]; starSystems: StarSystemDef[] } | null = null;

const ConstellationsWorkspace: React.FC<{ initialConstellation?: string }> = ({ initialConstellation }) => {
  const { pinnedCoords, powerMode, theme, tr } = useSuite();
  const isCream = theme === 'cream';
  const [constellations, setConstellations] = useState<ConstellationDef[]>(() => cachedAstronomy?.constellations || []);
  const [starSystems, setStarSystems] = useState<StarSystemDef[]>(() => cachedAstronomy?.starSystems || []);
  const [view, setView] = useState<'dome' | 'systems' | 'orbital' | 'planet'>('dome');
  const [hemisphere, setHemisphere] = useState<'north' | 'south'>(() =>
    pinnedCoords ? (pinnedCoords.lat >= 0 ? 'north' : 'south') : 'north'
  );
  const [season, setSeason] = useState<'all' | 'spring' | 'summer' | 'autumn' | 'winter'>('all');
  const [selectedConstId, setSelectedConstId] = useState<string | null>(null);
  const [hoveredConstId, setHoveredConstId] = useState<string | null>(null);
  const [discoveryMode, setDiscoveryMode] = useState<boolean>(false);
  const [spottedIds, setSpottedIds] = useState<string[]>([]);
  const domeRotRef = useRef({ angle: 0, pitch: 0.48, zoom: 1, dragging: false, moved: false, lastX: 0, lastY: 0 });
  const [dome3d, setDome3d] = useState<boolean>(false);
  const scheduleDomeDrawRef = useRef<(() => void) | null>(null);
  const [selectedSysId, setSelectedSysId] = useState<string>('sol');
  const [hoveredSysId, setHoveredSysId] = useState<string | null>(null);
  const [selectedBodyId, setSelectedBodyId] = useState<string>('saturn');
  const [hoveredBodyId, setHoveredBodyId] = useState<string | null>(null);
  const [liveSky, setLiveSky] = useState<any>(null);
  const [skyMonth, setSkyMonth] = useState<number>(new Date().getMonth() + 1);
  const [skyHourOffset, setSkyHourOffset] = useState<number>(0);
  const [nightVision, setNightVision] = useState<boolean>(false);
  const [starHopKey, setStarHopKey] = useState<string>('');
  const [starHopStep, setStarHopStep] = useState<number>(0);
  const [seenTonight, setSeenTonight] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('mazzaroth_sky_seen') || '[]'); } catch { return []; }
  });
  const [showEclipseLab, setShowEclipseLab] = useState<boolean>(false);
  const [eclipseAngle, setEclipseAngle] = useState<number>(0);
  const [depth3d, setDepth3d] = useState<boolean>(false);
  const [nightAudioTour, setNightAudioTour] = useState<boolean>(false);
  const [fieldLab, setFieldLab] = useState<'none' | 'sundial' | 'compass'>('none');
  const [sundialHour, setSundialHour] = useState<number>(10);
  const [compassDial, setCompassDial] = useState<number>(0);
  const [compassTargetIdx, setCompassTargetIdx] = useState<number>(0);

  useEffect(() => {
    if (cachedAstronomy) return;
    fetch('/resources/catalogs/astronomy.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.constellations) && Array.isArray(data.starSystems)) {
          cachedAstronomy = data;
          setConstellations(data.constellations);
          setStarSystems(data.starSystems);
        }
      })
      .catch(() => {});
  }, []);

  // Auto-calibrate hemisphere when Maps pins new GPS coordinates
  useEffect(() => {
    if (pinnedCoords) {
      setHemisphere(pinnedCoords.lat >= 0 ? 'north' : 'south');
    }
  }, [pinnedCoords]);

  useEffect(() => {
    if (!initialConstellation || !constellations.length) return;
    const ql = initialConstellation.toLowerCase();
    const matchConst = constellations.find((c) => c.name.toLowerCase().includes(ql) || c.id.includes(ql));
    if (matchConst) {
      setView('dome');
      setSelectedConstId(matchConst.id);
      return;
    }
    for (const sys of starSystems) {
      const b = sys.bodies.find((body) => body.name.toLowerCase().includes(ql) || body.id.includes(ql));
      if (b) {
        setSelectedSysId(sys.id);
        setSelectedBodyId(b.id);
        setView('planet');
        return;
      }
    }
  }, [initialConstellation, constellations, starSystems]);

  useEffect(() => {
    const lat = pinnedCoords ? pinnedCoords.lat : hemisphere === 'north' ? 35.6762 : -33.8688;
    const lon = pinnedCoords ? pinnedCoords.lon : 139.6503;
    const now = new Date();
    const utHour = (now.getUTCHours() + now.getUTCMinutes() / 60 + skyHourOffset + 24) % 24;
    api
      .getSkyProjection(lat, lon, {
        year: now.getUTCFullYear(),
        month: skyMonth,
        day: 15,
        hour: Number(utHour.toFixed(2)),
      })
      .then(setLiveSky)
      .catch(() => {});
  }, [hemisphere, skyMonth, skyHourOffset, pinnedCoords]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasActive = useCanvasActive(canvasRef);
  const phaseRef = useRef(0);
  const hitRef = useRef<{ type: 'const' | 'sys' | 'body'; id: string; x: number; y: number; r: number }[]>([]);

  const visibleConstellations = useMemo(
    () =>
      constellations.filter((c) => {
        const hOk = dome3d || c.hemisphere === hemisphere || c.hemisphere === 'both';
        const sOk = season === 'all' || c.season === season || c.season === 'circumpolar';
        return hOk && sOk;
      }),
    [constellations, hemisphere, season, dome3d]
  );

  const activeConst = useMemo(
    () =>
      visibleConstellations.find((c) => c.id === (hoveredConstId || selectedConstId)) ||
      visibleConstellations[0] ||
      constellations[0],
    [visibleConstellations, hoveredConstId, selectedConstId, constellations]
  );

  const activeSystem = useMemo(
    () => starSystems.find((s) => s.id === (hoveredSysId || selectedSysId)) || starSystems[0],
    [starSystems, hoveredSysId, selectedSysId]
  );

  const activeBody = useMemo(() => {
    const sys = starSystems.find((s) => s.id === selectedSysId) || starSystems[0];
    return sys?.bodies.find((b) => b.id === (hoveredBodyId || selectedBodyId)) || sys?.bodies[0];
  }, [starSystems, selectedSysId, hoveredBodyId, selectedBodyId]);

  const cycleFocusPlanet = (dir: number) => {
    const sys = starSystems.find((s) => s.id === selectedSysId) || starSystems[0];
    if (!sys) return;
    const idx = Math.max(0, sys.bodies.findIndex((b) => b.id === selectedBodyId));
    const next = sys.bodies[(idx + dir + sys.bodies.length) % sys.bodies.length];
    setSelectedBodyId(next.id);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const isField = powerMode === 'field';
    const bgStars = Array.from({ length: isField ? 45 : 180 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.2 + 0.3,
      a: Math.random() * 0.5 + 0.15
    }));

    const ringStones = Array.from({ length: isField ? 48 : 190 }, (_, i) => ({
      ang: (i / (isField ? 48 : 190)) * Math.PI * 2 + Math.random() * 0.2,
      band: 1.52 + (i % 5) * 0.14 + Math.random() * 0.06,
      size: 1.1 + (i % 3) * 0.85,
      speed: 0.004 + (i % 4) * 0.0012
    }));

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

    let lastFrame = 0;
    const draw = (ts = 0) => {
      if (ts && ts - lastFrame < 33 && view !== 'dome') {
        if (canvasActive) animId = requestAnimationFrame(draw);
        return;
      }
      lastFrame = ts;
      syncSize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      hitRef.current = [];
      phaseRef.current += 0.015;

      for (const s of bgStars) {
        ctx.fillStyle = `rgba(226, 232, 240, ${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (view === 'dome') {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxR = Math.min(w, h) * 0.42;

        ctx.save();
        if (!dome3d) {
          ctx.translate(cx, cy);
          ctx.rotate(domeRotRef.current.angle);
          ctx.scale(domeRotRef.current.zoom, domeRotRef.current.zoom);
          ctx.translate(-cx, -cy);
        } else {
          ctx.translate(cx, cy);
          ctx.scale(domeRotRef.current.zoom, domeRotRef.current.zoom);
          ctx.translate(-cx, -cy);
        }

        const project3D = (phi: number, ang: number, radScale = 1) => {
          const sx = Math.sin(phi) * Math.cos(ang);
          const sy = Math.sin(phi) * Math.sin(ang);
          const sz = Math.cos(phi);
          const yaw = domeRotRef.current.angle;
          const pit = domeRotRef.current.pitch;
          const x1 = sx * Math.cos(yaw) - sz * Math.sin(yaw);
          const z1 = sx * Math.sin(yaw) + sz * Math.cos(yaw);
          const y2 = sy * Math.cos(pit) - z1 * Math.sin(pit);
          const z2 = sy * Math.sin(pit) + z1 * Math.cos(pit);
          const persp = 2.6 / (2.6 - z2 * 0.52);
          return { x: cx + x1 * maxR * radScale * persp, y: cy + y2 * maxR * radScale * persp, z: z2 };
        };

        const projDome = (ang: number, radFrac: number, hemi: 'north' | 'south' | 'both' = 'north') => {
          if (!dome3d) {
            return { x: cx + Math.cos(ang) * (radFrac * maxR), y: cy + Math.sin(ang) * (radFrac * maxR), z: 1 };
          }
          const phi =
            hemi === 'south'
              ? Math.PI - radFrac * (Math.PI * 0.48)
              : hemi === 'both'
              ? Math.PI * 0.5 + (radFrac - 0.5) * (Math.PI * 0.44)
              : radFrac * (Math.PI * 0.48);
          return project3D(phi, ang);
        };

        if (dome3d) {
          // Full 3D Celestial Sphere with North + South poles & 3D net lining (no flat overlap)
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx, cy, maxR * 1.06, 0, Math.PI * 2);
          ctx.stroke();

          // 3D Declination / Latitude rings (including Celestial Equator at 90°)
          const latRings = [Math.PI / 6, Math.PI / 3, Math.PI / 2, (Math.PI * 2) / 3, (Math.PI * 5) / 6];
          latRings.forEach((phi, idx) => {
            const isEq = idx === 2;
            for (let s = 0; s < 48; s++) {
              const a1 = (s / 48) * Math.PI * 2;
              const a2 = ((s + 1) / 48) * Math.PI * 2;
              const p1 = project3D(phi, a1);
              const p2 = project3D(phi, a2);
              const front = (p1.z + p2.z) * 0.5 >= 0;
              ctx.strokeStyle = isEq
                ? front ? 'rgba(240, 204, 102, 0.42)' : 'rgba(240, 204, 102, 0.1)'
                : front ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.06)';
              ctx.lineWidth = isEq ? 1.2 : 0.8;
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          });

          // 12 3D Right-Ascension Meridians from North Pole to South Pole
          for (let m = 0; m < 12; m++) {
            const ang = (m / 12) * Math.PI * 2;
            for (let s = 0; s < 24; s++) {
              const ph1 = (s / 24) * Math.PI;
              const ph2 = ((s + 1) / 24) * Math.PI;
              const p1 = project3D(ph1, ang);
              const p2 = project3D(ph2, ang);
              const front = (p1.z + p2.z) * 0.5 >= 0;
              ctx.strokeStyle = front ? 'rgba(56, 189, 248, 0.2)' : 'rgba(56, 189, 248, 0.05)';
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }

          // North & South Pole Badges on 3D Sphere
          [
            { lbl: 'N', phi: 0, col: '#38bdf8' },
            { lbl: 'S', phi: Math.PI, col: '#F0CC66' },
          ].forEach((pole) => {
            const p = project3D(pole.phi, 0);
            ctx.globalAlpha = p.z >= 0 ? 1 : 0.35;
            ctx.fillStyle = pole.col;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#06040a';
            ctx.font = '800 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pole.lbl, p.x, p.y + 0.5);
          });
          ctx.restore();
        } else {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
          ctx.lineWidth = 1;
          for (let r = 1; r <= 5; r++) {
            ctx.beginPath();
            ctx.arc(cx, cy, (maxR / 5) * r, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (let sp = 0; sp < 12; sp++) {
            const ang = (sp / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
            ctx.stroke();
          }
          // Planisphere 12-Month & Cardinal Compass Rim (Image 3 style)
          const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
          ctx.save();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, cy, maxR + 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.font = '600 9px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          months.forEach((m, i) => {
            const a = -Math.PI / 2 + (i + 0.5) * ((Math.PI * 2) / 12);
            ctx.fillText(m.toUpperCase().slice(0, 3), cx + Math.cos(a) * (maxR + 24), cy + Math.sin(a) * (maxR + 24));
          });
          [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI]].forEach(([lbl, a]) => {
            const x = cx + Math.cos(a as number) * (maxR + 12);
            const y = cy + Math.sin(a as number) * (maxR + 12);
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#06040a';
            ctx.font = '800 9px "JetBrains Mono", monospace';
            ctx.fillText(lbl as string, x, y + 0.5);
          });
          ctx.restore();
        }

        const coordsMap: Record<string, { x: number; y: number; z?: number }[]> = {};
        const focusId = hoveredConstId || selectedConstId;

        // Layer full offline astrometry catalog from Rust /api/sky in flat 2D mode only
        if (liveSky && !dome3d) {
          const skyScale = maxR / (Number(liveSky.radius) || 300);
          (liveSky.background_stars || []).forEach((bs: any) => {
            if (!bs.is_visible) return;
            const bx = cx + bs.x * skyScale;
            const by = cy + bs.y * skyScale;
            ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
            ctx.fillRect(bx, by, bs.magnitude < 4.5 ? 1.6 : 1.1, bs.magnitude < 4.5 ? 1.6 : 1.1);
          });
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
          ctx.lineWidth = 0.9;
          (liveSky.lines || []).forEach((seg: any) => {
            const p1 = seg[0];
            const p2 = seg[1];
            if (!p1 || !p2) return;
            ctx.beginPath();
            ctx.moveTo(cx + p1[0] * skyScale, cy + p1[1] * skyScale);
            ctx.lineTo(cx + p2[0] * skyScale, cy + p2[1] * skyScale);
            ctx.stroke();
          });
          ctx.restore();
          (liveSky.visible_stars || []).forEach((st: any) => {
            if (!st.is_visible) return;
            const sx = cx + st.x * skyScale;
            const sy = cy + st.y * skyScale;
            const rad = st.magnitude < 1.5 ? 2.6 : 1.5;
            ctx.fillStyle = st.color || '#f8fafc';
            ctx.beginPath();
            ctx.arc(sx, sy, rad, 0, Math.PI * 2);
            ctx.fill();
            if (st.magnitude < 1.2) {
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
              ctx.lineWidth = 0.7;
              ctx.beginPath();
              ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
              ctx.stroke();
            }
          });
          ctx.font = '500 8.5px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
          (liveSky.constellation_labels || []).forEach((lbl: any) => {
            if (!lbl.is_visible) return;
            ctx.fillText(lbl.name, cx + lbl.x * skyScale + 4, cy + lbl.y * skyScale);
          });
        }

        visibleConstellations.forEach((c) => {
          const isPotent = c.id === focusId;
          const pts = c.stars.map((st, sIdx) => {
            const parallax = depth3d ? 1 + ((sIdx % 3) - 1) * 0.14 : 1;
            const rr = Math.min(0.98, st.r * parallax);
            const p = projDome(st.a + 0.25, rr, c.hemisphere);
            return { x: p.x, y: p.y, z: p.z, star: st };
          });
          coordsMap[c.id] = pts;
          const avgZ = pts.reduce((acc, p) => acc + (p.z ?? 1), 0) / pts.length;
          const depthDim = dome3d && avgZ < 0 ? 0.22 : 1;

          ctx.save();
          ctx.strokeStyle = c.color;
          ctx.globalAlpha = (isPotent ? 0.95 : 0.34) * depthDim;
          ctx.lineWidth = isPotent ? 2.2 : 1.05;
          if (isPotent) {
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 10;
          }
          c.lines.forEach(([i1, i2]) => {
            ctx.beginPath();
            ctx.moveTo(pts[i1].x, pts[i1].y);
            ctx.lineTo(pts[i2].x, pts[i2].y);
            ctx.stroke();
          });
          ctx.restore();

          pts.forEach((p) => {
            ctx.globalAlpha = (isPotent ? 1.0 : 0.58) * depthDim;
            ctx.fillStyle = isPotent ? '#ffffff' : c.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.star.primary ? (isPotent ? 3.8 : 2.4) : 1.8, 0, Math.PI * 2);
            ctx.fill();

            if (isPotent && p.star.primary && (!dome3d || avgZ >= -0.15)) {
              ctx.font = '500 10px "JetBrains Mono", monospace';
              ctx.fillStyle = '#cbd5e1';
              ctx.fillText(p.star.label, p.x + 7, p.y + 3);
            }
          });

          const avgX = pts.reduce((acc, p) => acc + p.x, 0) / pts.length;
          const avgY = pts.reduce((acc, p) => acc + p.y, 0) / pts.length;
          if (isPotent) {
            ctx.font = '700 11px "Inter", sans-serif';
            ctx.fillStyle = c.color;
            ctx.fillText(c.name.toUpperCase(), avgX + 10, avgY - 10);
          }

          if (!dome3d || avgZ >= -0.15) {
            hitRef.current.push({ type: 'const', id: c.id, x: avgX, y: avgY, r: 36 });
          }
        });

        const focusedConst = visibleConstellations.find((c) => c.id === focusId);
        if (focusedConst?.pointerTo && coordsMap[focusedConst.id] && coordsMap[focusedConst.pointerTo.targetConstellation]) {
          const from = coordsMap[focusedConst.id][focusedConst.pointerTo.fromStarIdx];
          const to = coordsMap[focusedConst.pointerTo.targetConstellation][focusedConst.pointerTo.targetStarIdx];
          if (from && to) {
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Live Star-Hopping Laser Guide
        if (starHopKey && STAR_HOP_ROUTES[starHopKey]) {
          const route = STAR_HOP_ROUTES[starHopKey];
          const pts = route.hops
            .map(([cid, idx, lbl]) => {
              const p = coordsMap[cid]?.[idx];
              return p ? { ...p, lbl } : null;
            })
            .filter(Boolean) as { x: number; y: number; lbl: string }[];
          if (pts.length >= 2) {
            ctx.save();
            const pulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.008);
            for (let i = 0; i < Math.min(pts.length - 1, starHopStep); i++) {
              const a = pts[i];
              const b = pts[i + 1];
              ctx.strokeStyle = `rgba(78, 205, 196, ${0.75 * pulse + 0.25})`;
              ctx.lineWidth = 2.4;
              ctx.shadowColor = '#4ECDC4';
              ctx.shadowBlur = 12;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
            pts.slice(0, starHopStep + 1).forEach((p, idx) => {
              ctx.fillStyle = idx === pts.length - 1 ? '#F0CC66' : '#4ECDC4';
              ctx.beginPath();
              ctx.arc(p.x, p.y, idx === starHopStep ? 6.5 : 4, 0, Math.PI * 2);
              ctx.fill();
              ctx.font = '700 9.5px "JetBrains Mono", monospace';
              ctx.fillStyle = '#F2ECE1';
              ctx.fillText(`${idx + 1}. ${p.lbl}`, p.x + 8, p.y - 6);
            });
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      if (view === 'systems' && starSystems.length) {
        const links: [string, string, string][] = [
          ['aethon', 'sol', '14.2 LY'],
          ['sol', 'khione', '48.6 LY'],
          ['sol', 'zharkov', '29.4 LY'],
          ['drake', 'sol', '36.1 LY']
        ];
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        links.forEach(([aId, bId, distTxt]) => {
          const a = starSystems.find((s) => s.id === aId);
          const b = starSystems.find((s) => s.id === bId);
          if (!a || !b) return;
          const ax = a.x * w;
          const ay = a.y * h;
          const bx = b.x * w;
          const by = b.y * h;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.font = '400 9px "JetBrains Mono", monospace';
          ctx.fillStyle = '#7c7099';
          ctx.fillText(distTxt, (ax + bx) * 0.5 + 4, (ay + by) * 0.5 - 4);
        });

        starSystems.forEach((sys) => {
          const sx = sys.x * w;
          const sy = sys.y * h;
          const isPotent = sys.id === (hoveredSysId || selectedSysId);
          const glowR = isPotent ? 74 : 52;

          const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, glowR);
          grad.addColorStop(0, sys.starColor);
          grad.addColorStop(0.35, sys.glowColor);
          grad.addColorStop(1, 'rgba(5, 3, 9, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Cross-flare stellar diffraction spikes
          ctx.strokeStyle = sys.starColor;
          ctx.globalAlpha = isPotent ? 0.8 : 0.35;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx - glowR * 0.85, sy);
          ctx.lineTo(sx + glowR * 0.85, sy);
          ctx.moveTo(sx, sy - glowR * 0.55);
          ctx.lineTo(sx, sy + glowR * 0.55);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Concentric planetary orbits + live mini-planets
          sys.bodies.slice(0, 4).forEach((b, idx) => {
            const orbitR = 20 + idx * 10;
            ctx.strokeStyle = isPotent ? 'rgba(250, 204, 21, 0.32)' : 'rgba(148, 163, 184, 0.16)';
            ctx.beginPath();
            ctx.arc(sx, sy, orbitR, 0, Math.PI * 2);
            ctx.stroke();

            const ang = b.angle + phaseRef.current * (1.2 - idx * 0.2);
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(sx + Math.cos(ang) * orbitR, sy + Math.sin(ang) * orbitR, 2.5, 0, Math.PI * 2);
            ctx.fill();
          });

          if (isPotent) {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(sx, sy, 62, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillStyle = isPotent ? '#facc15' : '#cbd5e1';
          ctx.textAlign = 'center';
          ctx.fillText(sys.name, sx, sy + 68);
          ctx.textAlign = 'left';

          hitRef.current.push({ type: 'sys', id: sys.id, x: sx, y: sy, r: 58 });
        });
      }

      if (view === 'orbital' && starSystems.length) {
        const sys = starSystems.find((s) => s.id === selectedSysId) || starSystems[0];
        const cx = w * 0.46;
        const cy = h * 0.50;
        const tilt = 0.45;
        const scale = (Math.min(w, h) / 680) * 1.05;

        const starGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 78 * scale);
        starGlow.addColorStop(0, '#ffffff');
        starGlow.addColorStop(0.28, sys.starColor);
        starGlow.addColorStop(0.68, sys.glowColor);
        starGlow.addColorStop(1, 'rgba(5, 3, 9, 0)');
        ctx.fillStyle = starGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, 78 * scale, 0, Math.PI * 2);
        ctx.fill();

        sys.bodies.forEach((b) => {
          const rx = b.orbitR * scale;
          const ry = b.orbitR * scale * tilt;
          const isPotent = b.id === (hoveredBodyId || selectedBodyId);

          ctx.strokeStyle = isPotent ? 'rgba(250, 204, 21, 0.7)' : 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = isPotent ? 1.5 : 0.9;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          const ang = b.angle + phaseRef.current * b.speed * 18;
          const px = cx + Math.cos(ang) * rx;
          const py = cy + Math.sin(ang) * ry;
          const pr = b.size * Math.max(0.85, scale);

          if (b.hasRings) {
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(px, py, pr * 2.1, pr * 0.72, -0.25, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();

          if (isPotent) {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(px, py, pr + 6, 0, Math.PI * 2);
            ctx.stroke();

            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.fillStyle = '#facc15';
            ctx.fillText(`${b.name.toUpperCase()} · ${b.au}`, px + pr + 10, py + 3);
          }

          hitRef.current.push({ type: 'body', id: b.id, x: px, y: py, r: Math.max(18, pr + 10) });
        });
      }

      if (view === 'planet' && starSystems.length) {
        const sys = starSystems.find((s) => s.id === selectedSysId) || starSystems[0];
        const body = sys.bodies.find((b) => b.id === selectedBodyId) || sys.bodies[0];
        const cx = w * 0.50;
        const cy = h * 0.50;
        const pr = Math.min(w, h) * 0.24;
        const tiltRad = body.id === 'uranus' ? 1.15 : -0.24;
        const spin = phaseRef.current * 0.35;

        // Soft outer atmospheric scattering halo
        const atmo = ctx.createRadialGradient(cx - pr * 0.15, cy - pr * 0.15, pr * 0.86, cx, cy, pr * 1.34);
        atmo.addColorStop(0, body.color);
        atmo.addColorStop(0.45, body.id === 'earth' ? 'rgba(56, 189, 248, 0.24)' : 'rgba(250, 204, 21, 0.14)');
        atmo.addColorStop(1, 'rgba(5, 3, 9, 0)');
        ctx.fillStyle = atmo;
        ctx.beginPath();
        ctx.arc(cx, cy, pr * 1.34, 0, Math.PI * 2);
        ctx.fill();

        const drawRingArc = (frontHalf: boolean) => {
          const startA = frontHalf ? 0 : Math.PI;
          const endA = frontHalf ? Math.PI : Math.PI * 2;
          const bands = body.id === 'uranus'
            ? [
                { r: 1.48, w: 3, col: 'rgba(103, 232, 249, 0.35)' },
                { r: 1.68, w: 2, col: 'rgba(165, 243, 252, 0.25)' }
              ]
            : [
                { r: 1.32, w: pr * 0.12, col: 'rgba(203, 182, 138, 0.22)' }, // C-ring (crepe)
                { r: 1.56, w: pr * 0.26, col: 'rgba(246, 224, 158, 0.62)' }, // B-ring (dense bright)
                { r: 1.75, w: pr * 0.055, col: 'rgba(6, 4, 12, 0.88)' },     // Cassini Division gap
                { r: 1.94, w: pr * 0.20, col: 'rgba(226, 204, 150, 0.46)' }, // A-ring
                { r: 2.08, w: pr * 0.025, col: 'rgba(254, 240, 138, 0.35)' } // F-ring outer edge
              ];
          ctx.save();
          bands.forEach((b) => {
            ctx.strokeStyle = b.col;
            ctx.lineWidth = b.w;
            ctx.beginPath();
            ctx.ellipse(cx, cy, pr * b.r, pr * b.r * 0.29, tiltRad, startA, endA);
            ctx.stroke();
          });
          // Planet shadow cast across the rear rings
          if (!frontHalf) {
            ctx.fillStyle = 'rgba(4, 2, 10, 0.72)';
            ctx.beginPath();
            ctx.moveTo(cx + pr * 0.15, cy - pr * 0.2);
            ctx.lineTo(cx + pr * 2.25, cy - pr * 0.78);
            ctx.lineTo(cx + pr * 2.15, cy + pr * 0.12);
            ctx.lineTo(cx + pr * 0.25, cy + pr * 0.18);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Orbiting backlit ice & stone ring particles
          ringStones.forEach((st) => {
            const a = st.ang + phaseRef.current * st.speed * 14;
            const isFront = Math.sin(a) >= 0;
            if (isFront !== frontHalf) return;
            const rx = Math.cos(a) * pr * (1.28 + (st.band - 1.2) * 1.15);
            const ry = Math.sin(a) * pr * (1.28 + (st.band - 1.2) * 1.15) * 0.29;
            const sx = cx + rx * Math.cos(tiltRad) - ry * Math.sin(tiltRad);
            const sy = cy + rx * Math.sin(tiltRad) + ry * Math.cos(tiltRad);
            ctx.fillStyle = frontHalf ? 'rgba(254, 249, 195, 0.85)' : 'rgba(226, 204, 150, 0.48)';
            ctx.beginPath();
            ctx.arc(sx, sy, st.size * 0.9, 0, Math.PI * 2);
            ctx.fill();
          });
        };

        if (body.hasRings) drawRingArc(false);

        // Detailed Procedural 3D Planet Sphere
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.clip();

        // Base sunlit sphere gradient
        const baseGrad = ctx.createRadialGradient(
          cx - pr * 0.42, cy - pr * 0.36, pr * 0.06,
          cx + pr * 0.12, cy + pr * 0.14, pr * 1.28
        );
        if (body.id === 'saturn') {
          baseGrad.addColorStop(0, '#fef3c7');
          baseGrad.addColorStop(0.28, '#e7c67c');
          baseGrad.addColorStop(0.65, '#9f7a3d');
          baseGrad.addColorStop(1, '#1c1308');
        } else if (body.id === 'jupiter') {
          baseGrad.addColorStop(0, '#ffedd5');
          baseGrad.addColorStop(0.3, '#d99b66');
          baseGrad.addColorStop(0.68, '#7c3f23');
          baseGrad.addColorStop(1, '#1a0c08');
        } else if (body.id === 'earth') {
          baseGrad.addColorStop(0, '#7dd3fc');
          baseGrad.addColorStop(0.32, '#1d4ed8');
          baseGrad.addColorStop(0.7, '#0f2557');
          baseGrad.addColorStop(1, '#040814');
        } else if (body.id === 'mars') {
          baseGrad.addColorStop(0, '#fdba74');
          baseGrad.addColorStop(0.32, '#c2410c');
          baseGrad.addColorStop(0.7, '#5c1d0c');
          baseGrad.addColorStop(1, '#140604');
        } else {
          baseGrad.addColorStop(0, '#ffffff');
          baseGrad.addColorStop(0.28, body.color);
          baseGrad.addColorStop(0.7, '#1e1633');
          baseGrad.addColorStop(1, '#040208');
        }
        ctx.fillStyle = baseGrad;
        ctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);

        // Curved spherical atmospheric belts & surface features
        if (body.id === 'saturn' || body.id === 'jupiter' || body.id === 'uranus' || body.id === 'neptune') {
          const bandColors = body.id === 'saturn'
            ? ['rgba(254,243,199,0.34)', 'rgba(180,132,68,0.32)', 'rgba(234,199,130,0.28)', 'rgba(120,86,40,0.30)', 'rgba(217,178,108,0.25)']
            : body.id === 'jupiter'
            ? ['rgba(255,247,237,0.38)', 'rgba(154,52,18,0.42)', 'rgba(251,191,136,0.32)', 'rgba(124,45,18,0.38)', 'rgba(254,215,170,0.30)']
            : ['rgba(165,243,252,0.26)', 'rgba(14,116,144,0.28)', 'rgba(224,242,254,0.22)'];
          for (let b = -6; b <= 6; b++) {
            const by = cy + b * (pr * 0.145);
            const wave = Math.sin(spin + b * 0.9) * pr * 0.03;
            ctx.strokeStyle = bandColors[Math.abs(b) % bandColors.length];
            ctx.lineWidth = pr * (0.075 + (Math.abs(b) % 3) * 0.025);
            ctx.beginPath();
            ctx.moveTo(cx - pr * 1.1, by + wave);
            ctx.quadraticCurveTo(cx, by - pr * 0.09 - wave, cx + pr * 1.1, by + wave);
            ctx.stroke();
          }
          // Jupiter Great Red Spot
          if (body.id === 'jupiter') {
            const spotX = cx + Math.sin(spin * 0.7) * pr * 0.48;
            const spotY = cy + pr * 0.28;
            ctx.fillStyle = 'rgba(185, 58, 28, 0.72)';
            ctx.beginPath();
            ctx.ellipse(spotX, spotY, pr * 0.19, pr * 0.11, -0.08, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(254, 215, 170, 0.55)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          // Saturn subtle polar hexagon tint
          if (body.id === 'saturn') {
            ctx.fillStyle = 'rgba(96, 125, 139, 0.28)';
            ctx.beginPath();
            ctx.ellipse(cx, cy - pr * 0.84, pr * 0.36, pr * 0.12, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (body.id === 'earth') {
          // Drifting continents & clouds
          ctx.fillStyle = 'rgba(34, 197, 94, 0.52)';
          const drift = ((spin * 32) % (pr * 2)) - pr;
          ctx.beginPath();
          ctx.ellipse(cx - pr * 0.25 + drift * 0.35, cy - pr * 0.18, pr * 0.34, pr * 0.22, 0.3, 0, Math.PI * 2);
          ctx.ellipse(cx + pr * 0.32 + drift * 0.35, cy + pr * 0.15, pr * 0.26, pr * 0.32, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
          ctx.beginPath();
          ctx.ellipse(cx + drift * 0.5, cy - pr * 0.35, pr * 0.52, pr * 0.08, 0.1, 0, Math.PI * 2);
          ctx.ellipse(cx - drift * 0.4, cy + pr * 0.38, pr * 0.44, pr * 0.07, -0.1, 0, Math.PI * 2);
          ctx.ellipse(cx, cy - pr * 0.92, pr * 0.45, pr * 0.12, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (body.id === 'mars' || body.id === 'mercury') {
          // Surface craters & polar cap
          ctx.fillStyle = 'rgba(24, 12, 8, 0.28)';
          [[-0.3, -0.1, 0.14], [0.22, 0.24, 0.18], [-0.12, 0.42, 0.11], [0.35, -0.28, 0.10]].forEach(([ox, oy, rr]) => {
            ctx.beginPath();
            ctx.arc(cx + ox * pr, cy + oy * pr, rr * pr, 0, Math.PI * 2);
            ctx.fill();
          });
          if (body.id === 'mars') {
            ctx.fillStyle = 'rgba(255, 247, 237, 0.65)';
            ctx.beginPath();
            ctx.ellipse(cx, cy - pr * 0.92, pr * 0.32, pr * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crisp terminator night-side shadow & sunlit Fresnel rim
        const shadowGrad = ctx.createRadialGradient(
          cx - pr * 0.38, cy - pr * 0.32, pr * 0.45,
          cx + pr * 0.35, cy + pr * 0.30, pr * 1.15
        );
        shadowGrad.addColorStop(0, 'rgba(0,0,0,0)');
        shadowGrad.addColorStop(0.62, 'rgba(5,3,12,0.18)');
        shadowGrad.addColorStop(1, 'rgba(3,2,8,0.88)');
        ctx.fillStyle = shadowGrad;
        ctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);
        ctx.restore();

        if (body.hasRings) drawRingArc(true);

        // Orbiting Named Moons
        const moons = body.moonNames.length ? body.moonNames : ['Survey Probe'];
        moons.forEach((mName, idx) => {
          const mAng = phaseRef.current * 0.45 + idx * ((Math.PI * 2) / moons.length) + 0.5;
          const ex = Math.cos(mAng) * pr * 1.65;
          const ey = Math.sin(mAng) * pr * 0.92;
          const rot = -0.3;
          const mx = cx + ex * Math.cos(rot) - ey * Math.sin(rot);
          const my = cy + ex * Math.sin(rot) + ey * Math.cos(rot);

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(mx, my, 8, 0, Math.PI * 2);
          ctx.stroke();

          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(mName, mx + 12, my + 3);
        });
      }

      // Stationary views (sky dome) render once on demand; orbital/systems/planet animate only while visible
      if (canvasActive && view !== 'dome') {
        animId = requestAnimationFrame(draw);
      }
    };

    scheduleDomeDrawRef.current = () => {
      cancelAnimationFrame(animId);
      if (canvasActive) animId = requestAnimationFrame(draw);
    };
    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      scheduleDomeDrawRef.current = null;
      ro.disconnect();
    };
  }, [view, visibleConstellations, hoveredConstId, selectedConstId, hoveredSysId, selectedSysId, hoveredBodyId, selectedBodyId, liveSky, starSystems, canvasActive, powerMode, starHopKey, starHopStep, depth3d, dome3d]);

  useEffect(() => {
    if (!starHopKey || !STAR_HOP_ROUTES[starHopKey]) return;
    const hops = STAR_HOP_ROUTES[starHopKey].hops;
    setStarHopStep(0);
    playStarHop(0);
    api.speakOffline(`Step 1: ${hops[0][2]}`, 'jean');
    const maxSteps = hops.length - 1;
    let step = 0;
    const id = window.setInterval(() => {
      step += 1;
      if (step > maxSteps) {
        clearInterval(id);
        return;
      }
      setStarHopStep(step);
      playStarHop(step);
      api.speakOffline(step === maxSteps ? `Target reached: ${hops[step][2]}` : `Hop ${step + 1}: ${hops[step][2]}`, 'jean');
    }, 1500);
    return () => clearInterval(id);
  }, [starHopKey]);

  useEffect(() => {
    if (!nightAudioTour) return;
    setNightVision(true);
    const tourIds = Object.keys(CONSTELLATION_LORE);
    let idx = 0;
    const announce = (id: string) => {
      setSelectedConstId(id);
      const lore = CONSTELLATION_LORE[id];
      if (lore) api.speakOffline(`${id.replace('_', ' ')}. ${lore.story}`, 'jean');
    };
    announce(tourIds[0]);
    const timer = window.setInterval(() => {
      idx = (idx + 1) % tourIds.length;
      announce(tourIds[idx]);
    }, 8000);
    return () => {
      clearInterval(timer);
      api.stopSpeech();
    };
  }, [nightAudioTour]);

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (view === 'dome' && domeRotRef.current.dragging) {
      if (dome3d) {
        domeRotRef.current.angle += (mx - domeRotRef.current.lastX) * 0.009;
        domeRotRef.current.pitch = Math.max(-1.2, Math.min(1.2, domeRotRef.current.pitch + (my - domeRotRef.current.lastY) * 0.009));
      } else {
        const cx = rect.width * 0.5;
        const cy = rect.height * 0.5;
        const a1 = Math.atan2(domeRotRef.current.lastY - cy, domeRotRef.current.lastX - cx);
        const a2 = Math.atan2(my - cy, mx - cx);
        let da = a2 - a1;
        if (da > Math.PI) da -= Math.PI * 2;
        if (da < -Math.PI) da += Math.PI * 2;
        domeRotRef.current.angle += da;
      }
      domeRotRef.current.moved = true;
      domeRotRef.current.lastX = mx;
      domeRotRef.current.lastY = my;
      scheduleDomeDrawRef.current?.();
      return;
    }

    // Transform pointer into rotated/zoomed dome coordinates for accurate hit-testing
    let hx = mx;
    let hy = my;
    if (view === 'dome') {
      const cx = rect.width * 0.5;
      const cy = rect.height * 0.5;
      const dx = (mx - cx) / domeRotRef.current.zoom;
      const dy = (my - cy) / domeRotRef.current.zoom;
      if (dome3d) {
        hx = cx + dx;
        hy = cy + dy;
      } else {
        const cos = Math.cos(-domeRotRef.current.angle);
        const sin = Math.sin(-domeRotRef.current.angle);
        hx = cx + dx * cos - dy * sin;
        hy = cy + dx * sin + dy * cos;
      }
    }

    let cHit: string | null = null;
    let sHit: string | null = null;
    let bHit: string | null = null;
    for (const t of hitRef.current) {
      const targetX = t.type === 'const' ? hx : mx;
      const targetY = t.type === 'const' ? hy : my;
      if (Math.hypot(t.x - targetX, t.y - targetY) <= t.r) {
        if (t.type === 'const') cHit = t.id;
        if (t.type === 'sys') sHit = t.id;
        if (t.type === 'body') bHit = t.id;
      }
    }
    setHoveredConstId(cHit);
    setHoveredSysId(sHit);
    setHoveredBodyId(bHit);
  };

  const handleCanvasClick = () => {
    if (domeRotRef.current.moved) {
      domeRotRef.current.moved = false;
      return;
    }
    if (view === 'dome') {
      setSelectedConstId(hoveredConstId ? hoveredConstId : null);
      if (hoveredConstId && discoveryMode && !spottedIds.includes(hoveredConstId)) {
        playSuccess();
        setSpottedIds((prev) => [...prev, hoveredConstId]);
        recordMasterySeal('astrolabe', `spot_${hoveredConstId}`, `Spotted ${hoveredConstId.replace('_', ' ')}`);
        awardHabitsXp(15, 5, `Constellation Spotter: ${hoveredConstId}`);
      } else if (hoveredConstId) {
        playToggle();
      }
    }
    if (view === 'systems' && hoveredSysId) {
      if (selectedSysId === hoveredSysId) setView('orbital');
      else setSelectedSysId(hoveredSysId);
    }
    if (view === 'orbital' && hoveredBodyId) {
      if (selectedBodyId === hoveredBodyId) setView('planet');
      else setSelectedBodyId(hoveredBodyId);
    }
  };

  const sysForPlanet = starSystems.find((s) => s.id === selectedSysId) || starSystems[0];
  const pIdx = sysForPlanet ? Math.max(0, sysForPlanet.bodies.findIndex((b) => b.id === selectedBodyId)) : 0;
  const focusBody = sysForPlanet?.bodies[pIdx];
  const prevBody = sysForPlanet ? sysForPlanet.bodies[(pIdx - 1 + sysForPlanet.bodies.length) % sysForPlanet.bodies.length] : undefined;
  const nextBody = sysForPlanet ? sysForPlanet.bodies[(pIdx + 1) % sysForPlanet.bodies.length] : undefined;

  if (!activeConst || !activeSystem || !activeBody || !focusBody || !prevBody || !nextBody) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#050309] text-[#988eb0] font-mono text-xs">
        Loading astronomy catalog...
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#050309] text-[#f6f3ff]">
      <div className={`px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${
        isCream ? 'border-[#2B241C]/45 bg-[#EAD9B7]/95 text-[#221C16]' : 'border-[#EBE4D6]/20 bg-[#18161E]/95 text-[#F2ECE1]'
      }`}>
        <div className={`relative inline-flex border ${
          isCream ? 'border-[#2B241C]/50 bg-[#EFE1C6]' : 'border-[#EBE4D6]/25 bg-[#141218]'
        }`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          {(
            [
              ['dome', tr('skyTab1')],
              ['systems', tr('skyTab2')],
              ['orbital', tr('skyTab3')],
              ['planet', tr('skyTab4')]
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
                view === v
                  ? isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {view === 'dome' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className={`inline-flex border ${isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6]' : 'border-[#EBE4D6]/25 bg-[#141218]'}`}>
              <button
                onClick={() => setHemisphere('north')}
                className={`px-2.5 py-1 font-mono text-[0.6rem] uppercase transition-colors ${
                  hemisphere === 'north'
                    ? isCream ? 'bg-[#D7C094] text-[#221C16] font-bold' : 'bg-[#80C6F2] text-[#141218] font-bold'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {tr('north')}
              </button>
              <button
                onClick={() => setHemisphere('south')}
                className={`px-2.5 py-1 font-mono text-[0.6rem] uppercase transition-colors ${
                  hemisphere === 'south'
                    ? isCream ? 'bg-[#D7C094] text-[#221C16] font-bold' : 'bg-[#80C6F2] text-[#141218] font-bold'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {tr('south')}
              </button>
            </div>
            <div className={`flex items-center gap-2 px-2.5 py-1 border font-mono text-[0.58rem] ${
              isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
            }`}>
              <span className={`font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>{tr('month')} {['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][skyMonth - 1]}</span>
              <input
                type="range"
                min={1}
                max={12}
                value={skyMonth}
                onChange={(e) => setSkyMonth(Number(e.target.value))}
                className="w-16 accent-[#E69F52]"
              />
              <span className="font-bold opacity-85">{skyHourOffset >= 0 ? `+${skyHourOffset}h` : `${skyHourOffset}h`}</span>
              <input
                type="range"
                min={-12}
                max={12}
                value={skyHourOffset}
                onChange={(e) => setSkyHourOffset(Number(e.target.value))}
                className="w-16 accent-[#E69F52]"
              />
            </div>
            <button
              onClick={() => {
                playToggle();
                setDiscoveryMode((d) => !d);
              }}
              className={`px-2.5 py-1 border font-mono text-[0.6rem] uppercase transition-colors ${
                discoveryMode
                  ? isCream
                    ? 'border-[#2F6F4E] bg-[#2F6F4E] text-[#EFE1C6] font-bold'
                    : 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218] font-bold'
                  : isCream
                    ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]'
                    : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
            >
              {discoveryMode ? `DISCOVERY (${spottedIds.length})` : 'DISCOVERY'}
            </button>
            <button
              onClick={() => setNightVision((v) => !v)}
              className={`px-2.5 py-1 border font-mono text-[0.6rem] uppercase transition-colors ${
                nightVision
                  ? 'border-[#ef4444] bg-[#ef4444] text-[#141218] font-bold'
                  : isCream
                    ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#9E2A2B] hover:border-[#9E2A2B]'
                    : 'border-[#EBE4D6]/25 bg-[#141218] text-[#f87171] hover:border-[#ef4444]'
              }`}
            >
              {tr('redNight')}
            </button>
            <button
              onClick={() => { playToggle(); setDome3d((v) => !v); }}
              className={`px-2 py-1 border font-mono text-[0.6rem] uppercase transition-colors ${
                dome3d
                  ? isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16] font-bold' : 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218] font-bold'
                  : isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
              title="3D Celestial Dome Plate (drag yaw & pitch)"
            >
              3D BOWL
            </button>
            <button
              onClick={() => {
                playClick();
                const off = document.createElement('canvas');
                off.width = 1000;
                off.height = 1000;
                const pctx = off.getContext('2d');
                if (!pctx) { window.print(); return; }
                const c = 500;
                const R = 415;
                pctx.fillStyle = '#ffffff';
                pctx.fillRect(0, 0, 1000, 1000);
                pctx.strokeStyle = '#111827';
                pctx.lineWidth = 2.4;
                pctx.beginPath();
                pctx.arc(c, c, R + 24, 0, Math.PI * 2);
                pctx.stroke();
                pctx.lineWidth = 1.4;
                pctx.beginPath();
                pctx.arc(c, c, R, 0, Math.PI * 2);
                pctx.stroke();
                pctx.strokeStyle = '#9ca3af';
                pctx.lineWidth = 0.8;
                for (let r = 1; r <= 4; r++) {
                  pctx.beginPath();
                  pctx.arc(c, c, (R / 5) * r, 0, Math.PI * 2);
                  pctx.stroke();
                }
                for (let sp = 0; sp < 12; sp++) {
                  const a = (sp / 12) * Math.PI * 2;
                  pctx.beginPath();
                  pctx.moveTo(c, c);
                  pctx.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R);
                  pctx.stroke();
                }
                const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
                pctx.fillStyle = '#111827';
                pctx.font = 'bold 16px monospace';
                pctx.textAlign = 'center';
                pctx.textBaseline = 'middle';
                months.forEach((m, i) => {
                  const a = -Math.PI / 2 + (i + 0.5) * ((Math.PI * 2) / 12);
                  pctx.fillText(m, c + Math.cos(a) * (R + 40), c + Math.sin(a) * (R + 40));
                });
                constellations.filter((cs) => cs.hemisphere === hemisphere || cs.hemisphere === 'both').forEach((cs) => {
                  const pts = cs.stars.map((st) => ({
                    x: c + Math.cos(st.a + 0.25) * (st.r * R),
                    y: c + Math.sin(st.a + 0.25) * (st.r * R),
                    primary: st.primary,
                  }));
                  pctx.strokeStyle = '#1e293b';
                  pctx.lineWidth = 1.6;
                  cs.lines.forEach(([i1, i2]) => {
                    pctx.beginPath();
                    pctx.moveTo(pts[i1].x, pts[i1].y);
                    pctx.lineTo(pts[i2].x, pts[i2].y);
                    pctx.stroke();
                  });
                  pts.forEach((pt) => {
                    pctx.fillStyle = '#0f172a';
                    pctx.beginPath();
                    pctx.arc(pt.x, pt.y, pt.primary ? 4.2 : 2.6, 0, Math.PI * 2);
                    pctx.fill();
                  });
                  const ax = pts.reduce((s, p) => s + p.x, 0) / pts.length;
                  const ay = pts.reduce((s, p) => s + p.y, 0) / pts.length;
                  pctx.font = 'bold 12px sans-serif';
                  pctx.fillText(cs.name.toUpperCase(), ax, ay - 10);
                });
                pctx.font = 'bold 18px monospace';
                pctx.fillText(`MAZZAROTH PLANISPHERE · ${hemisphere.toUpperCase()} HEMISPHERE`, c, 28);
                const dataUrl = off.toDataURL('image/png');
                const win = window.open('', '_blank', 'width=850,height=900');
                if (win) {
                  win.document.write(`<html><head><title>Mazzaroth Planisphere</title><style>@page{margin:10mm}body{margin:0;display:flex;justify-content:center;align-items:center;background:#fff}img{max-width:100%;max-height:95vh}</style></head><body><img src="${dataUrl}" onload="window.print();"/></body></html>`);
                  win.document.close();
                } else {
                  window.print();
                }
              }}
              className={`px-2 py-1 border font-mono text-[0.6rem] uppercase transition-colors ${
                isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
              title="Print High-Contrast Planisphere Cutout"
            >
              PLANISPHERE
            </button>
            <button
              onClick={() => { playToggle(); setDepth3d((v) => !v); }}
              className={`px-2 py-1 border font-mono text-[0.6rem] uppercase transition-colors ${
                depth3d
                  ? isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16] font-bold' : 'border-[#80C6F2] bg-[#80C6F2] text-[#141218] font-bold'
                  : isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
            >
              3D DEPTH
            </button>
            <button
              onClick={() => { playToggle(); setNightAudioTour((v) => !v); }}
              className={`px-2 py-1 border font-mono text-[0.6rem] uppercase transition-colors ${
                nightAudioTour
                  ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold'
                  : isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
            >
              {nightAudioTour ? '■ AUDIO TOUR' : '▶ AUDIO TOUR'}
            </button>
            <button
              onClick={() => { playClick(); setFieldLab((f) => (f === 'sundial' ? 'none' : 'sundial')); }}
              className={`px-2 py-1 border font-mono text-[0.6rem] uppercase transition-colors ${
                fieldLab === 'sundial'
                  ? isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16] font-bold' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold'
                  : isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
            >
              SUNDIAL
            </button>
            <button
              onClick={() => { playClick(); setFieldLab((f) => (f === 'compass' ? 'none' : 'compass')); }}
              className={`px-2 py-1 border font-mono text-[0.6rem] uppercase transition-colors ${
                fieldLab === 'compass'
                  ? isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16] font-bold' : 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218] font-bold'
                  : isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 bg-[#141218] text-[#F2ECE1]'
              }`}
            >
              COMPASS
            </button>
            <ThemedSelect
              value={starHopKey}
              onChange={(v) => {
                playClick();
                setStarHopKey(v);
              }}
              options={[
                { value: '', label: 'STAR-HOP: OFF' },
                { value: 'polaris', label: 'HOP -> POLARIS' },
                { value: 'pleiades', label: 'HOP -> PLEIADES' },
                { value: 'sirius', label: 'HOP -> SIRIUS' },
              ]}
              btnClass={`h-7 px-2.5 border font-mono text-[0.6rem] uppercase ${
                starHopKey
                  ? isCream ? 'bg-[#D7C094] border-[#2B241C] text-[#221C16] font-bold' : 'bg-[#4ECDC4] border-[#4ECDC4] text-[#141218] font-bold'
                  : isCream ? 'bg-[#EFE1C6] border-[#2B241C]/50 text-[#221C16]' : 'bg-[#141218] border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}
              menuClass={isCream ? 'bg-[#EFE1C6] border-[#2B241C]/60 text-[#221C16] font-mono text-[0.65rem]' : 'bg-[#18161E] border-[#EBE4D6]/30 text-[#F2ECE1] font-mono text-[0.65rem]'}
              activeClass={isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'}
              align="right"
            />
            <ThemedSelect
              value={season}
              onChange={(v) => setSeason(v as typeof season)}
              options={[
                { value: 'all', label: tr('allSeasons') },
                { value: 'spring', label: tr('spring') },
                { value: 'summer', label: tr('summer') },
                { value: 'autumn', label: tr('autumn') },
                { value: 'winter', label: tr('winter') },
              ]}
              btnClass={`h-7 px-2.5 border font-mono text-[0.6rem] uppercase ${
                isCream ? 'bg-[#EFE1C6] border-[#2B241C]/50 text-[#221C16]' : 'bg-[#141218] border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}
              menuClass={isCream ? 'bg-[#EFE1C6] border-[#2B241C]/60 text-[#221C16] font-mono text-[0.65rem]' : 'bg-[#18161E] border-[#EBE4D6]/30 text-[#F2ECE1] font-mono text-[0.65rem]'}
              activeClass={isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'}
              align="right"
            />
          </div>
        )}
      </div>

      <div
        className="flex-1 relative min-h-0 overflow-hidden transition-all duration-300"
        style={nightVision ? { filter: 'sepia(1) hue-rotate(-52deg) saturate(3.2) brightness(0.72)' } : undefined}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={(e) => {
            if (view !== 'dome') return;
            const rect = e.currentTarget.getBoundingClientRect();
            domeRotRef.current.dragging = true;
            domeRotRef.current.moved = false;
            domeRotRef.current.lastX = e.clientX - rect.left;
            domeRotRef.current.lastY = e.clientY - rect.top;
          }}
          onMouseUp={() => { domeRotRef.current.dragging = false; }}
          onMouseLeave={() => { domeRotRef.current.dragging = false; }}
          onWheel={(e) => {
            if (view !== 'dome') return;
            domeRotRef.current.zoom = Math.max(0.7, Math.min(2.2, domeRotRef.current.zoom - e.deltaY * 0.001));
            scheduleDomeDrawRef.current?.();
          }}
          onMouseMove={handleCanvasMove}
          onClick={handleCanvasClick}
          className={`w-full h-full block ${
            hoveredConstId || hoveredSysId || hoveredBodyId ? 'cursor-pointer' : view === 'dome' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
          }`}
        />

        {view === 'dome' && (() => {
          const focusActive = hoveredConstId || selectedConstId;
          const lat = pinnedCoords?.lat ?? 35.68;
          const dayOfYear = (skyMonth - 1) * 30.4 + 15;
          const decl = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
          const rad = Math.PI / 180;
          const cosH = Math.max(-0.98, Math.min(0.98, -Math.tan(lat * rad) * Math.tan(decl * rad)));
          const halfDayHrs = (Math.acos(cosH) / rad) / 15;
          const fmtHr = (h: number) => {
            const hh = Math.floor((h + 24) % 24);
            const mm = Math.round(((h % 1) + 1) % 1 * 60) % 60;
            return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
          };
          const sunrise = fmtHr(12 - halfDayHrs);
          const sunset = fmtHr(12 + halfDayHrs);
          return (
          <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                {discoveryMode && (
                  <div className={`px-3 py-1.5 border font-mono text-[10px] font-bold uppercase ${
                    isCream ? 'bg-[#2F6F4E] border-[#2B241C] text-[#EFE1C6]' : 'bg-[#4ECDC4]/90 border-[#4ECDC4] text-[#141218]'
                  }`}>
                    DISCOVERY MODE: CLICK ANY CONSTELLATION IN THE SKY TO SPOT IT ({spottedIds.length}/{visibleConstellations.length})
                  </div>
                )}
                {depth3d && (
                  <div className={`px-3 py-1 border font-mono text-[10px] uppercase ${
                    isCream ? 'bg-[#EFE1C6]/92 border-[#2B241C]/50 text-[#221C16]' : 'bg-[#18161E]/92 border-[#80C6F2]/50 text-[#80C6F2]'
                  }`}>
                    3D PARALLAX DEPTH: STARS SHIFT BY DISTANCE
                  </div>
                )}
              </div>
              <div className={`pointer-events-auto relative w-68 border p-3 backdrop-blur-sm space-y-1.5 ${
                isCream ? 'bg-[#EFE1C6]/92 border-[#2B241C]/55 text-[#221C16]' : 'bg-[#18161E]/92 border-[#EBE4D6]/30 text-[#F2ECE1]'
              }`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
                {focusActive ? (
                  <>
                    <div className={`flex items-center justify-between font-mono text-[0.58rem] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                      <span>{activeConst.seasonLabel}</span>
                      <span className="opacity-65">RA {activeConst.ra}</span>
                    </div>
                    <div className="text-xs font-bold">{activeConst.name}</div>
                    <p className="text-[0.65rem] opacity-80 leading-relaxed">{activeConst.guideRole}</p>
                    {CONSTELLATION_LORE[activeConst.id] && (
                      <div className="pt-1 border-t border-current/15 text-[0.62rem] opacity-90 space-y-0.5">
                        <div className="font-mono text-[0.54rem] font-bold opacity-75">{CONSTELLATION_LORE[activeConst.id].ref}</div>
                        <p className="leading-snug">{CONSTELLATION_LORE[activeConst.id].story}</p>
                      </div>
                    )}
                    <button
                      onClick={() => {
                        const isNew = !seenTonight.includes(activeConst.id);
                        if (isNew) {
                          const next = [...seenTonight, activeConst.id];
                          setSeenTonight(next);
                          try { localStorage.setItem('mazzaroth_sky_seen', JSON.stringify(next)); } catch {}
                          recordMasterySeal('astrolabe', `seen_${activeConst.id}`, `${activeConst.name} Sky Log`);
                          awardHabitsXp(15, 5, `Sky Logbook: ${activeConst.name}`);
                          playSuccess();
                        } else {
                          playClick();
                        }
                      }}
                      className={`w-full mt-1 py-1 border font-mono text-[0.58rem] font-bold uppercase transition-colors ${
                        seenTonight.includes(activeConst.id)
                          ? isCream ? 'border-[#2F6F4E] bg-[#2F6F4E]/15 text-[#2F6F4E]' : 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4]'
                          : isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                      }`}
                    >
                      {seenTonight.includes(activeConst.id) ? '★ SEEN TONIGHT (LOGGED)' : '★ MARK SEEN TONIGHT (+15 XP)'}
                    </button>
                  </>
                ) : (
                  <>
                    <div className={`flex items-center justify-between font-mono text-[0.58rem] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                      <span>FIELD ALMANAC</span>
                      <span className="opacity-65">{lat.toFixed(1)}° {lat >= 0 ? 'N' : 'S'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px] pt-0.5">
                      <div><span className="opacity-60">SUNRISE</span> <strong>{sunrise}</strong></div>
                      <div><span className="opacity-60">SUNSET</span> <strong>{sunset}</strong></div>
                      <div className="col-span-2 opacity-75">Drag sky to rotate 360° · Scroll to zoom</div>
                    </div>
                  </>
                )}
              </div>
            </div>
            {fieldLab === 'sundial' && (() => {
              const hrOff = sundialHour - 12;
              const shadowAng = hrOff * 15 - 90;
              const shadowLen = 18 + Math.abs(hrOff) * 6.5;
              const rad = (shadowAng * Math.PI) / 180;
              return (
                <div className={`pointer-events-auto self-start w-72 border p-3 backdrop-blur-sm space-y-2 ${
                  isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/60 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
                }`}>
                  <div className="flex items-center justify-between font-mono text-[0.58rem] font-bold">
                    <span className={isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}>SUNDIAL &amp; GNOMON SIMULATOR</span>
                    <span>{sundialHour}:00</span>
                  </div>
                  <svg viewBox="0 0 180 110" className="w-full h-24 bg-[#09070f] border border-current/20">
                    <circle cx="90" cy="60" r="42" fill="none" stroke="rgba(240,204,102,0.25)" strokeDasharray="3 3" />
                    <line x1="90" y1="60" x2={90 + Math.cos(rad) * shadowLen} y2={60 + Math.sin(rad) * shadowLen} stroke="#4ECDC4" strokeWidth="3.5" strokeLinecap="round" />
                    <line x1="90" y1="60" x2="90" y2="28" stroke="#F0CC66" strokeWidth="2.5" />
                    <circle cx="90" cy="60" r="3" fill="#F0CC66" />
                    <text x="86" y="16" fill="#94a3b8" fontSize="7" fontFamily="monospace">N</text>
                  </svg>
                  <input type="range" min={6} max={18} step={0.5} value={sundialHour} onChange={(e) => setSundialHour(Number(e.target.value))} className="w-full accent-[#F0CC66]" />
                </div>
              );
            })()}

            {fieldLab === 'compass' && (() => {
              const TARGETS = [
                { deg: 45, label: '045° NE · Ridge Trail' },
                { deg: 210, label: '210° SSW · Water Creek' },
                { deg: 315, label: '315° NW · North Camp' },
                { deg: 135, label: '135° SE · Base Lookout' },
              ];
              const target = TARGETS[compassTargetIdx % TARGETS.length];
              const diff = Math.abs(((compassDial - target.deg + 540) % 360) - 180);
              const locked = diff <= 6;
              return (
                <div className={`pointer-events-auto self-start w-72 border p-3 backdrop-blur-sm space-y-2 ${
                  isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/60 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
                }`}>
                  <div className="flex items-center justify-between font-mono text-[0.58rem] font-bold">
                    <span className={isCream ? 'text-[#2F6F4E]' : 'text-[#4ECDC4]'}>COMPASS BEARING GAME</span>
                    <span>{compassDial}°</span>
                  </div>
                  <div className="font-mono text-[10px]">TARGET: <strong>{target.label}</strong></div>
                  <svg viewBox="0 0 120 120" className="w-24 h-24 mx-auto">
                    <circle cx="60" cy="60" r="52" fill="#0b0812" stroke={locked ? '#6FE0A4' : '#F0CC66'} strokeWidth="2" />
                    <line x1="60" y1="60" x2={60 + Math.sin((compassDial * Math.PI) / 180) * 40} y2={60 - Math.cos((compassDial * Math.PI) / 180) * 40} stroke={locked ? '#6FE0A4' : '#ef4444'} strokeWidth="3" strokeLinecap="round" />
                    <circle cx="60" cy="60" r="4" fill="#F0CC66" />
                  </svg>
                  <input type="range" min={0} max={359} value={compassDial} onChange={(e) => setCompassDial(Number(e.target.value))} className="w-full accent-[#4ECDC4]" />
                  <button
                    onClick={() => {
                      if (!locked) return;
                      playSuccess();
                      recordMasterySeal('astrolabe', 'compass_master', 'Compass Navigator');
                      awardHabitsXp(15, 5, `Compass Bearing: ${target.label}`);
                      setCompassTargetIdx((i) => (i + 1) % TARGETS.length);
                    }}
                    disabled={!locked}
                    className={`w-full py-1 border font-mono text-[10px] font-bold uppercase disabled:opacity-40 ${
                      isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16]' : 'border-[#6FE0A4] bg-[#6FE0A4] text-[#141218]'
                    }`}
                  >
                    {locked ? '★ LOCK BEARING (+15 XP)' : `ALIGN WITHIN 6° (${diff}° OFF)`}
                  </button>
                </div>
              );
            })()}

            <div className={`pointer-events-auto self-start flex flex-wrap gap-1 border p-2 ${
              isCream ? 'bg-[#EFE1C6]/90 border-[#2B241C]/50 text-[#221C16]' : 'bg-[#18161E]/90 border-[#EBE4D6]/25 text-[#F2ECE1]'
            }`}>
              {visibleConstellations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedConstId((cur) => (cur === c.id ? null : c.id))}
                  onMouseEnter={() => setHoveredConstId(c.id)}
                  onMouseLeave={() => setHoveredConstId(null)}
                  className={`px-2 py-0.5 font-mono text-[0.6rem] uppercase border transition-colors ${
                    (hoveredConstId || selectedConstId) === c.id
                      ? isCream
                        ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16] font-bold'
                        : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold'
                      : isCream
                        ? 'border-[#2B241C]/35 bg-[#F3E5C8]/80 text-[#221C16] hover:border-[#2B241C]'
                        : 'border-[#EBE4D6]/20 text-[#F2ECE1]/80 hover:border-[#F0CC66]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          );
        })()}

        {view === 'systems' && (
          <div className={`pointer-events-none absolute top-4 right-4 w-64 border p-3.5 backdrop-blur-sm space-y-2 ${
            isCream ? 'bg-[#EFE1C6]/92 border-[#2B241C]/55 text-[#221C16]' : 'bg-[#18161E]/92 border-[#EBE4D6]/30 text-[#F2ECE1]'
          }`}>
            <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
            <div className={`font-mono text-[0.6rem] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>{activeSystem.spectral}</div>
            <div className="text-sm font-bold">{activeSystem.name}</div>
            <p className="text-[0.65rem] opacity-75">{activeSystem.subtitle}</p>
            <button
              onClick={() => setView('orbital')}
              className={`pointer-events-auto w-full py-1.5 border font-mono text-[0.6rem] font-bold uppercase transition-colors ${
                isCream ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
              }`}
            >
              ENTER ORBITAL VIEW ↗
            </button>
          </div>
        )}

        {view === 'orbital' && (
          <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
            <div className="flex justify-end">
              <div className={`pointer-events-auto relative w-64 border p-3 backdrop-blur-sm space-y-1.5 ${
                isCream ? 'bg-[#EFE1C6]/92 border-[#2B241C]/55 text-[#221C16]' : 'bg-[#18161E]/92 border-[#EBE4D6]/30 text-[#F2ECE1]'
              }`}>
                <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
                <div className={`font-mono text-[0.58rem] font-bold ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                  {activeBody.code} · {activeBody.au}
                </div>
                <div className="text-xs font-bold">{activeBody.name}</div>
                <p className="text-[0.65rem] opacity-80">{activeBody.desc}</p>
                <button
                  onClick={() => setView('planet')}
                  className={`w-full py-1.5 border font-mono text-[0.6rem] font-bold uppercase transition-colors ${
                    isCream ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                  }`}
                >
                  PLANET CLOSE-UP ↗
                </button>
                <button
                  onClick={() => {
                    playToggle();
                    setShowEclipseLab((v) => !v);
                  }}
                  className={`w-full py-1 border font-mono text-[0.58rem] font-bold uppercase transition-colors ${
                    showEclipseLab
                      ? isCream ? 'border-[#2F6F4E] bg-[#2F6F4E] text-[#EFE1C6]' : 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218]'
                      : isCream ? 'border-[#2B241C]/45 bg-[#EFE1C6] text-[#221C16]' : 'border-[#EBE4D6]/25 text-[#F2ECE1]'
                  }`}
                >
                  {showEclipseLab ? 'CLOSE ECLIPSE LAB' : 'ECLIPSE & PHASE LAB'}
                </button>
              </div>
            </div>
            {showEclipseLab && (() => {
              const rad = (eclipseAngle * Math.PI) / 180;
              const mx = 175 + Math.cos(rad) * 48;
              const my = 48 + Math.sin(rad) * 32;
              const isSolar = eclipseAngle <= 12 || eclipseAngle >= 348;
              const isLunar = Math.abs(eclipseAngle - 180) <= 12;
              const phaseName = isSolar
                ? 'NEW MOON · SOLAR ECLIPSE ZONE'
                : isLunar
                  ? 'FULL MOON · LUNAR ECLIPSE ZONE'
                  : eclipseAngle < 90
                    ? 'WAXING CRESCENT'
                    : eclipseAngle === 90
                      ? 'FIRST QUARTER'
                      : eclipseAngle < 180
                        ? 'WAXING GIBBOUS'
                        : eclipseAngle < 270
                          ? 'WANING GIBBOUS'
                          : 'WANING CRESCENT';
              return (
                <div className={`pointer-events-auto self-center w-full max-w-md border p-3 backdrop-blur-sm space-y-2 ${
                  isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/60 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
                }`}>
                  <div className="flex items-center justify-between font-mono text-[0.58rem] font-bold">
                    <span className={isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}>{phaseName}</span>
                    <span>{eclipseAngle}°</span>
                  </div>
                  <svg viewBox="0 0 260 96" className="w-full h-24 bg-[#07050c] border border-current/20">
                    <circle cx="28" cy="48" r="16" fill="#F0CC66" />
                    {isSolar && <polygon points={`${mx},${my - 4} ${mx},${my + 4} 175,54 175,42`} fill="rgba(0,0,0,0.65)" />}
                    {isLunar && <polygon points="175,38 175,58 245,62 245,34" fill="rgba(180,40,40,0.35)" />}
                    <ellipse cx="175" cy="48" rx="48" ry="32" fill="none" stroke="rgba(255,255,255,0.18)" strokeDasharray="3 3" />
                    <circle cx="175" cy="48" r="10" fill="#38bdf8" />
                    <circle cx={mx} cy={my} r="4.5" fill={isLunar ? '#ef4444' : '#e2e8f0'} />
                    <text x="16" y="88" fill="#94a3b8" fontSize="7" fontFamily="monospace">SUN</text>
                    <text x="160" y="88" fill="#38bdf8" fontSize="7" fontFamily="monospace">EARTH</text>
                  </svg>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={eclipseAngle}
                    onChange={(e) => setEclipseAngle(Number(e.target.value))}
                    className="w-full accent-[#F0CC66]"
                  />
                </div>
              );
            })()}

            <div className={`pointer-events-auto self-start flex flex-wrap gap-1 border p-2 ${
              isCream ? 'bg-[#EFE1C6]/90 border-[#2B241C]/50 text-[#221C16]' : 'bg-[#18161E]/90 border-[#EBE4D6]/25 text-[#F2ECE1]'
            }`}>
              {sysForPlanet.bodies.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelectedBodyId(b.id)}
                  className={`px-2 py-0.5 font-mono text-[0.6rem] uppercase border transition-colors ${
                    b.id === focusBody.id
                      ? isCream ? 'border-[#2B241C] bg-[#D7C094] text-[#221C16] font-bold' : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold'
                      : isCream ? 'border-[#2B241C]/35 bg-[#F3E5C8]/80 text-[#221C16]' : 'border-[#EBE4D6]/20 text-[#F2ECE1]/80'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {view === 'planet' && (
          <div className="pointer-events-none absolute inset-0 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setView('orbital')}
                className="pointer-events-auto px-3 py-1.5 border border-[#34284f] bg-[#0b0812]/90 font-mono text-[0.6rem] text-white hover:border-[#facc15]"
              >
                ← ORBITAL SYSTEM
              </button>
              <span className="font-mono text-[0.6rem] text-[#988eb0]">{sysForPlanet.name}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 items-center my-auto gap-4">
              <div className="hidden md:block md:col-span-3 space-y-1">
                <div className="font-mono text-[0.58rem] text-[#8f84ab]">NEARBY BODY</div>
                <div className="font-mono text-xs font-bold text-white">3201 JUNG · TROJAN</div>
                <div className="text-[0.65rem] text-[#988eb0]">Silicate-iron chondrite · 14.2 km</div>
              </div>

              <div className="md:col-span-6 text-center">
                <h2 className="text-4xl sm:text-5xl font-extrabold tracking-widest text-white uppercase drop-shadow">
                  {focusBody.name}
                </h2>
                <div className="font-mono text-[0.65rem] tracking-[0.22em] text-[#facc15] uppercase mt-1">
                  {focusBody.hasRings ? 'RINGED GIANT' : focusBody.au}
                </div>
                <button
                  onClick={() => setView('orbital')}
                  className="pointer-events-auto mt-5 px-5 py-1.5 rounded-full bg-[#facc15] text-[#0b0812] font-mono text-[0.62rem] font-bold uppercase"
                >
                  VIEW IN ORBIT
                </button>
              </div>

              <div className="md:col-span-3 text-right space-y-2.5">
                <div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">MOONS ({focusBody.moons})</div>
                  <div className="text-xs font-semibold text-white">
                    {focusBody.moonNames.length ? focusBody.moonNames.join(', ') : 'None'}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">DISTANCE · TEMP</div>
                  <div className="font-mono text-xs text-white">
                    {focusBody.au} · {focusBody.temp}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">ORBITAL PERIOD</div>
                  <div className="font-mono text-xs text-white">{focusBody.period}</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() => cycleFocusPlanet(-1)}
                className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 border border-[#281f3d] bg-[#0b0812]/90 hover:border-[#facc15] font-mono text-[0.62rem] text-white"
              >
                <span className="text-[#facc15]">‹</span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: prevBody.color }} />
                <span>{prevBody.name.toUpperCase()}</span>
              </button>
              <button
                onClick={() => cycleFocusPlanet(1)}
                className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 border border-[#281f3d] bg-[#0b0812]/90 hover:border-[#facc15] font-mono text-[0.62rem] text-white"
              >
                <span>{nextBody.name.toUpperCase()}</span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: nextBody.color }} />
                <span className="text-[#facc15]">›</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 6. MODULE 3: LIBRARIAN WORKSPACE (MindCorpus 3-Pane + Claude-Office Tiny Agents)
// ============================================================================


export default ConstellationsWorkspace;
