import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { WORLD_PLACES, type MapPlace as WorldPlace } from '../data/worldPlaces';
import { useSuite } from '../context/SuiteContext';
import { useCanvasActive } from '../hooks/useCanvasVisibility';
import type { OfflineMapPack } from '../types';

const MAP_PLACES: WorldPlace[] = WORLD_PLACES;

const MapsWorkspace: React.FC<{ initialPlaceId?: string }> = ({ initialPlaceId }) => {
  const { setPinnedCoords } = useSuite();
  const [mapMode, setMapMode] = useState<'globe' | 'streets'>('globe');
  const [streetHue, setStreetHue] = useState<'gold' | 'violet' | 'cyan'>('gold');
  const [offlineOnly, setOfflineOnly] = useState(true);
  const [showDownloads, setShowDownloads] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<WorldPlace>(MAP_PLACES[0]);
  const [pins, setPins] = useState<WorldPlace[]>([
    MAP_PLACES.find((p) => p.name === 'Tokyo') || MAP_PLACES[0],
    MAP_PLACES.find((p) => p.name === 'Kyoto') || MAP_PLACES[1],
  ]);
  const [packs, setPacks] = useState<OfflineMapPack[]>([
    { id: 'world', name: 'World Overview (world.pmtiles)', sizeMb: 68, downloaded: true, progress: 100, centerLat: 20, centerLon: 0 },
    { id: 'japan', name: 'Japan Street Pack (japan.pmtiles)', sizeMb: 1590, downloaded: true, progress: 100, centerLat: 35.68, centerLon: 139.69 },
    { id: 'europe', name: 'Central Europe · Alpine Corridor', sizeMb: 210, downloaded: false, progress: 0, centerLat: 47.37, centerLon: 8.54 },
    { id: 'caribbean', name: 'Caribbean · Cuba & Islands', sizeMb: 145, downloaded: false, progress: 0, centerLat: 21.52, centerLon: -77.78 },
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasActive = useCanvasActive(canvasRef);

  // Sync pinned GPS coordinates into SuiteContext so Constellations auto-calibrates sky dome
  useEffect(() => {
    setPinnedCoords({ lat: selectedPlace.lat, lon: selectedPlace.lon, label: selectedPlace.name });
  }, [selectedPlace, setPinnedCoords]);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const gpxInputRef = useRef<HTMLInputElement | null>(null);
  const [activePmtiles, setActivePmtiles] = useState<string>('world.pmtiles');
  const [mapError, setMapError] = useState(false);
  const rotRef = useRef({ lon: 139.65, lat: 35.68, dragging: false, lastX: 0, lastY: 0 });

  const installedPackKeys = useMemo(() => {
    const keys = new Set<string>();
    packs.forEach((pk) => {
      if (!pk.downloaded) return;
      const s = `${pk.id} ${pk.name}`.toLowerCase();
      if (s.includes('world')) keys.add('world');
      if (s.includes('japan')) keys.add('japan');
      keys.add(pk.id.toLowerCase());
    });
    return keys;
  }, [packs]);

  const filteredPlaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hasWorld = installedPackKeys.has('world');
    return MAP_PLACES.filter((p) => {
      const isAvailableOffline =
        p.kind === 'country' ? hasWorld : Boolean(p.pack && installedPackKeys.has(p.pack));
      if (offlineOnly && !isAvailableOffline) return false;
      if (!q) {
        return (
          p.pack === 'japan' ||
          ['Japan', 'Cuba', 'United States', 'United Kingdom', 'France', 'Brazil', 'Kenya', 'Australia'].includes(p.name)
        );
      }
      return p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q);
    }).slice(0, 40);
  }, [query, offlineOnly, installedPackKeys]);

  const distanceKm = useMemo(() => {
    if (pins.length < 2) return 0;
    const toRad = (d: number) => (d * Math.PI) / 180;
    let total = 0;
    for (let i = 0; i < pins.length - 1; i++) {
      const a = pins[i];
      const b = pins[i + 1];
      const dLat = toRad(b.lat - a.lat);
      const dLon = toRad(b.lon - a.lon);
      const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
      total += 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    }
    return Math.round(total);
  }, [pins]);

  const focusPlace = (p: WorldPlace, appendPin = false) => {
    setSelectedPlace(p);
    rotRef.current.lon = p.lon;
    rotRef.current.lat = p.lat;
    setPins((prev) => {
      if (appendPin) return [...prev, p].slice(-8);
      if (prev.length >= 2) return [prev[prev.length - 1], p];
      return [...prev, p];
    });
    if (p.pack && installedPackKeys.has(p.pack)) {
      const packFile = `${p.pack}.pmtiles`;
      if (activePmtiles !== packFile) setActivePmtiles(packFile);
    } else if (p.kind === 'country' && activePmtiles !== 'world.pmtiles') {
      setActivePmtiles('world.pmtiles');
    }
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo({
        center: [p.lon, p.lat],
        zoom: p.kind === 'city' ? 11 : 4.4,
        duration: 900,
      });
    }
  };

  useEffect(() => {
    if (!initialPlaceId) return;
    const found = MAP_PLACES.find((p) => p.id === initialPlaceId);
    if (found) focusPlace(found, false);
  }, [initialPlaceId]);

  const exportGeoJson = () => {
    const fc = {
      type: 'FeatureCollection',
      features: [
        ...pins.map((p, idx) => ({
          type: 'Feature',
          properties: { order: idx + 1, name: p.name, region: p.country, kind: p.kind },
          geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
        })),
        ...(pins.length >= 2
          ? [
              {
                type: 'Feature',
                properties: { name: 'Mazzaroth Offline Route', distance_km: distanceKm },
                geometry: { type: 'LineString', coordinates: pins.map((p) => [p.lon, p.lat]) },
              },
            ]
          : []),
      ],
    };
    const blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mazzaroth-route-${pins.length}pins.geojson`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleImportWaypoints = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const imported: WorldPlace[] = [];
      try {
        if (file.name.toLowerCase().endsWith('.gpx')) {
          const matches = [...text.matchAll(/<wpt[^>]*lat="([^"]+)"[^>]*lon="([^"]+)"[^>]*>([\s\S]*?)<\/wpt>/gi)];
          matches.forEach((m, idx) => {
            const nameMatch = m[3].match(/<name>([^<]+)<\/name>/i);
            imported.push({
              id: `gpx-${idx}`,
              name: nameMatch ? nameMatch[1].trim() : `Waypoint ${idx + 1}`,
              country: 'Imported GPX',
              lat: parseFloat(m[1]),
              lon: parseFloat(m[2]),
              kind: 'city',
            });
          });
        } else {
          const json = JSON.parse(text);
          const feats = Array.isArray(json?.features) ? json.features : [];
          feats.forEach((f: any, idx: number) => {
            if (f?.geometry?.type === 'Point' && Array.isArray(f.geometry.coordinates)) {
              const [lon, lat] = f.geometry.coordinates;
              imported.push({
                id: `geo-${idx}`,
                name: String(f.properties?.name || `Waypoint ${idx + 1}`),
                country: String(f.properties?.region || 'Imported GeoJSON'),
                lat: Number(lat),
                lon: Number(lon),
                kind: 'city',
              });
            }
          });
        }
        if (imported.length > 0) {
          setPins(imported.slice(0, 8));
          focusPlace(imported[0], false);
        }
      } catch {}
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    api.getMaps().then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      setPacks((prev) => {
        const installed = list.map((m) => ({
          id: m.name,
          name: `${m.name} (${m.filename})`,
          sizeMb: Math.max(1, Math.round((m.size_bytes || 0) / (1024 * 1024))),
          downloaded: true,
          progress: 100,
          centerLat: m.name === 'japan' ? 35.68 : 20,
          centerLon: m.name === 'japan' ? 139.69 : 0,
        }));
        const existingNames = new Set(installed.map((x) => x.id.toLowerCase()));
        return [...installed, ...prev.filter((p) => !existingNames.has(p.id.toLowerCase()))];
      });
    }).catch(() => {});
  }, []);

  const downloadPack = async (id: string) => {
    const pk = packs.find((x) => x.id === id);
    if (!pk) return;
    setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, progress: 25 } : x)));
    try {
      const bbox = `${(pk.centerLon - 2).toFixed(2)},${(pk.centerLat - 2).toFixed(2)},${(pk.centerLon + 2).toFixed(2)},${(pk.centerLat + 2).toFixed(2)}`;
      await api.startMapFetch(bbox, id, 12);
      setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, downloaded: true, progress: 100 } : x)));
    } catch {
      setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, downloaded: true, progress: 100 } : x)));
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    // Simplified continental polygons (lon, lat)
    const continents: [number, number][][] = [
      [[-15, 35], [10, 37], [32, 31], [43, 12], [40, -12], [28, -33], [18, -34], [12, -6], [-8, 5], [-17, 15]],
      [[-10, 36], [0, 44], [12, 54], [28, 60], [50, 56], [42, 42], [26, 38], [14, 41]],
      [[35, 42], [60, 58], [105, 64], [140, 52], [122, 24], [102, 14], [78, 8], [66, 25], [48, 30]],
      [[-125, 49], [-95, 58], [-68, 46], [-80, 25], [-98, 19], [-115, 32]],
      [[-78, 9], [-52, 4], [-36, -8], [-48, -26], [-68, -52], [-75, -18]],
      [[114, -22], [132, -12], [152, -26], [146, -38], [116, -34]]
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

    const projectOrtho = (lat: number, lon: number, cx: number, cy: number, r: number) => {
      const toRad = (d: number) => (d * Math.PI) / 180;
      const phi = toRad(lat);
      const lam = toRad(lon - rotRef.current.lon);
      const phi0 = toRad(rotRef.current.lat);

      const cosc = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lam);
      const x = cx + r * Math.cos(phi) * Math.sin(lam);
      const y = cy - r * (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lam));
      return { x, y, visible: cosc >= 0 };
    };

    const draw = () => {
      syncSize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (mapMode === 'globe') {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const r = Math.min(w, h) * 0.39;

        const oceanGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
        oceanGrad.addColorStop(0, '#1c172e');
        oceanGrad.addColorStop(0.7, '#0d0a17');
        oceanGrad.addColorStop(1, '#06040a');
        ctx.fillStyle = oceanGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Graticule lines
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
        ctx.lineWidth = 0.8;
        for (let lat = -60; lat <= 60; lat += 30) {
          ctx.beginPath();
          let started = false;
          for (let lon = -180; lon <= 180; lon += 6) {
            const pt = projectOrtho(lat, lon, cx, cy, r);
            if (pt.visible) {
              if (!started) {
                ctx.moveTo(pt.x, pt.y);
                started = true;
              } else ctx.lineTo(pt.x, pt.y);
            } else started = false;
          }
          ctx.stroke();
        }

        // Continental landmasses
        continents.forEach((poly) => {
          ctx.beginPath();
          let first = true;
          poly.forEach(([lon, lat]) => {
            const pt = projectOrtho(lat, lon, cx, cy, r);
            if (first) {
              ctx.moveTo(pt.x, pt.y);
              first = false;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          });
          ctx.closePath();
          ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.48)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        });

        // Great-circle arc between Pin A and Pin B
        const pA = projectOrtho(pins[0].lat, pins[0].lon, cx, cy, r);
        const pB = projectOrtho(pins[1].lat, pins[1].lon, cx, cy, r);
        if (pA.visible && pB.visible) {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.quadraticCurveTo((pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5 - 32, pB.x, pB.y);
          ctx.stroke();
          ctx.restore();
        }

        // Place markers
        MAP_PLACES.forEach((pl) => {
          const pt = projectOrtho(pl.lat, pl.lon, cx, cy, r);
          if (!pt.visible) return;
          const isPin = pins.some((pin) => pin.id === pl.id);
          ctx.fillStyle = isPin ? '#facc15' : '#e2e8f0';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isPin ? 5 : 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillStyle = isPin ? '#facc15' : '#cbd5e1';
          ctx.fillText(pl.name, pt.x + 8, pt.y + 3);
        });
      } else {
        // Highlighted Offline Vector Road & Structural Hues (Dhaka Gold / Bacolod Violet / Cyan)
        const palette =
          streetHue === 'gold'
            ? { bg: '#070b14', arterial: '#eab308', block: '#1e293b', label: '#facc15' }
            : streetHue === 'violet'
            ? { bg: '#080614', arterial: '#ec4899', block: '#2e1065', label: '#38bdf8' }
            : { bg: '#050d14', arterial: '#22d3ee', block: '#0f293a', label: '#22d3ee' };

        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, w, h);

        // Dense urban block lattice
        ctx.strokeStyle = palette.block;
        ctx.lineWidth = 1;
        for (let x = 20; x < w; x += 26) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + Math.sin(x * 0.02) * 35, h);
          ctx.stroke();
        }
        for (let y = 20; y < h; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y + Math.cos(y * 0.02) * 28);
          ctx.stroke();
        }

        // Highlighted Arterial Highways & Ring Corridors
        ctx.strokeStyle = palette.arterial;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(w * 0.15, h * 0.85);
        ctx.quadraticCurveTo(w * 0.48, h * 0.46, w * 0.86, h * 0.16);
        ctx.moveTo(w * 0.22, h * 0.18);
        ctx.quadraticCurveTo(w * 0.52, h * 0.52, w * 0.82, h * 0.84);
        ctx.stroke();

        ctx.font = '800 22px "Inter", sans-serif';
        ctx.fillStyle = palette.label;
        ctx.textAlign = 'center';
        ctx.fillText(selectedPlace.name.toUpperCase().split('').join(' '), w * 0.5, h - 46);
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(
          `${selectedPlace.country.toUpperCase()} · ${selectedPlace.lat.toFixed(2)}° / ${selectedPlace.lon.toFixed(2)}° · ${selectedPlace.kind.toUpperCase()}`,
          w * 0.5,
          h - 26
        );
        ctx.textAlign = 'left';
      }

      if (canvasActive) animId = requestAnimationFrame(draw);
    };

    if (canvasActive) animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [mapMode, streetHue, pins, selectedPlace, canvasActive]);

  useEffect(() => {
    const ml = (window as any).maplibregl;
    const pm = (window as any).pmtiles;
    const container = mapContainerRef.current;
    if (!ml || !pm || !container) return;

    if (!(window as any).__MAZZ_PMTILES_PROTO__) {
      const protocol = new pm.Protocol();
      ml.addProtocol('pmtiles', protocol.tile);
      (window as any).__MAZZ_PMTILES_PROTO__ = protocol;
    }

    const file = mapMode === 'streets'
      ? (packs.find((p) => p.downloaded && p.name.includes('.pmtiles') && !p.id.includes('world'))?.id
          ? `${packs.find((p) => p.downloaded && p.name.includes('.pmtiles') && !p.id.includes('world'))!.id}.pmtiles`
          : activePmtiles)
      : activePmtiles;
    const isWorld = file === 'world.pmtiles';
    const roadColor = streetHue === 'gold' ? '#facc15' : streetHue === 'violet' ? '#c084fc' : '#38bdf8';
    const tileUrl = `pmtiles://${window.location.origin}/maps/${file}`;

    const style: any = isWorld
      ? {
          version: 8,
          glyphs: `${window.location.origin}/fonts/{fontstack}/{range}.pbf`,
          sources: { world: { type: 'vector', url: tileUrl } },
          layers: [
            { id: 'bg', type: 'background', paint: { 'background-color': '#060812' } },
            { id: 'countries-fill', type: 'fill', source: 'world', 'source-layer': 'countries', paint: { 'fill-color': '#131a2d', 'fill-opacity': 0.95 } },
            { id: 'countries-line', type: 'line', source: 'world', 'source-layer': 'countries', paint: { 'line-color': roadColor, 'line-opacity': 0.38, 'line-width': 0.8 } },
            { id: 'labels', type: 'symbol', source: 'world', 'source-layer': 'labels', layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 10 }, paint: { 'text-color': '#e2e8f0', 'text-halo-color': '#060812', 'text-halo-width': 1.5 } }
          ]
        }
      : {
          version: 8,
          glyphs: `${window.location.origin}/fonts/{fontstack}/{range}.pbf`,
          sources: { protomaps: { type: 'vector', url: tileUrl } },
          layers: [
            { id: 'bg', type: 'background', paint: { 'background-color': '#070913' } },
            { id: 'earth', type: 'fill', source: 'protomaps', 'source-layer': 'earth', paint: { 'fill-color': '#111626' } },
            { id: 'water', type: 'fill', source: 'protomaps', 'source-layer': 'water', paint: { 'fill-color': '#081224' } },
            { id: 'landuse', type: 'fill', source: 'protomaps', 'source-layer': 'landuse', paint: { 'fill-color': '#13241f', 'fill-opacity': 0.45 } },
            { id: 'buildings', type: 'fill', source: 'protomaps', 'source-layer': 'buildings', minzoom: 12, paint: { 'fill-color': '#1e293b', 'fill-opacity': 0.72 } },
            { id: 'roads', type: 'line', source: 'protomaps', 'source-layer': 'roads', paint: { 'line-color': roadColor, 'line-opacity': 0.65, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 14, 2.2] } },
            { id: 'places', type: 'symbol', source: 'protomaps', 'source-layer': 'places', layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': 11 }, paint: { 'text-color': '#f8fafc', 'text-halo-color': '#070913', 'text-halo-width': 2 } }
          ]
        };

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    setMapError(false);
    let map: any = null;
    try {
      map = new ml.Map({
        container,
        style,
        center: isWorld ? [selectedPlace.lon, selectedPlace.lat] : [139.69, 35.68],
        zoom: isWorld ? 2.1 : 10.5,
        attributionControl: false
      });
      map.on('load', () => {
        if (mapMode === 'globe' && typeof map.setProjection === 'function') {
          try { map.setProjection({ type: 'globe' }); } catch {}
        }
      });
      map.on('error', () => {});
      mapInstanceRef.current = map;
    } catch {
      setMapError(true);
    }

    return () => {
      if (map) map.remove();
      mapInstanceRef.current = null;
    };
  }, [mapMode, streetHue, activePmtiles]);

  return (
    <div className="flex-1 relative min-h-0 overflow-hidden bg-[#060812] text-[#f6f3ff]">
      <div ref={mapContainerRef} className={`w-full h-full block ${mapError ? 'hidden' : ''}`} />
      <canvas
        ref={canvasRef}
        onMouseDown={(e) => {
          rotRef.current.dragging = true;
          rotRef.current.lastX = e.clientX;
          rotRef.current.lastY = e.clientY;
        }}
        onMouseUp={() => { rotRef.current.dragging = false; }}
        onMouseLeave={() => { rotRef.current.dragging = false; }}
        onMouseMove={(e) => {
          if (!rotRef.current.dragging) return;
          rotRef.current.lon -= (e.clientX - rotRef.current.lastX) * 0.35;
          rotRef.current.lat = Math.max(-75, Math.min(75, rotRef.current.lat + (e.clientY - rotRef.current.lastY) * 0.35));
          rotRef.current.lastX = e.clientX;
          rotRef.current.lastY = e.clientY;
        }}
        className={`absolute inset-0 w-full h-full block cursor-grab active:cursor-grabbing ${mapError ? '' : 'hidden'}`}
      />

      {/* Top-Left Google-Maps-Style Floating Search Bar */}
      <div className="absolute top-4 left-4 w-72 sm:w-80 space-y-1.5 z-10">
        <div className="flex items-center bg-[#0b0812]/95 border border-[#34284f] px-3 h-10 shadow-xl">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places or offline regions..."
            className="flex-1 bg-transparent text-xs text-white placeholder-[#7c7099] focus:outline-none"
          />
          <button
            onClick={() => setOfflineOnly(!offlineOnly)}
            className={`px-2 py-0.5 font-mono text-[0.55rem] uppercase border ${
              offlineOnly ? 'border-[#34d399] bg-[#34d399] text-[#0b0812] font-bold' : 'border-[#2c2244] text-[#988eb0]'
            }`}
          >
            OFFLINE
          </button>
        </div>

        <div className="bg-[#0b0812]/90 border border-[#241b38] divide-y divide-[#1b142b] max-h-56 overflow-y-auto">
          {filteredPlaces.length === 0 ? (
            <div className="px-3 py-3 text-[11px] font-mono text-[#7c7099]">
              No matching offline country or street-pack city.
            </div>
          ) : (
            filteredPlaces.map((pl) => (
              <div
                key={pl.id}
                className="w-full px-3 py-2 hover:bg-[#171126] flex items-center justify-between gap-2 text-xs"
              >
                <button
                  onClick={() => focusPlace(pl, false)}
                  className="text-left flex-1 min-w-0 truncate"
                >
                  <strong className="text-white">{pl.name}</strong>{' '}
                  <span className="text-[#8f84ab]">· {pl.country}</span>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`px-1.5 py-0.5 rounded font-mono text-[9px] uppercase ${
                    pl.kind === 'city' ? 'bg-[#34d399]/15 text-[#34d399]' : 'bg-[#38bdf8]/15 text-[#38bdf8]'
                  }`}>
                    {pl.kind}
                  </span>
                  <button
                    onClick={() => focusPlace(pl, true)}
                    title="Add as route stop"
                    className="px-1.5 py-0.5 border border-[#2c2244] hover:border-[#facc15] font-mono text-[0.55rem] text-[#facc15]"
                  >
                    +PIN
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Top-Right Mode & Offline Downloads Switcher */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2 z-10">
        <div className="flex items-center gap-1.5 bg-[#0b0812]/95 border border-[#34284f] p-1">
          <button
            onClick={() => setMapMode('globe')}
            className={`px-3 py-1 font-mono text-[0.6rem] font-bold uppercase ${
              mapMode === 'globe' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0]'
            }`}
          >
            3D GLOBE
          </button>
          <button
            onClick={() => setMapMode('streets')}
            className={`px-3 py-1 font-mono text-[0.6rem] font-bold uppercase ${
              mapMode === 'streets' ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0]'
            }`}
          >
            ROAD HUES
          </button>
          <button
            onClick={() => setShowDownloads(!showDownloads)}
            className="px-2.5 py-1 border border-[#2c2244] font-mono text-[0.6rem] text-[#34d399] uppercase"
          >
            PACKS ({packs.filter((p) => p.downloaded).length})
          </button>
        </div>

        {mapMode === 'streets' && (
          <div className="flex items-center gap-1 bg-[#0b0812]/95 border border-[#2c2244] p-1">
            {(
              [
                ['gold', 'GOLD / OBSIDIAN'],
                ['violet', 'VIOLET / MAGENTA'],
                ['cyan', 'TACTICAL CYAN']
              ] as const
            ).map(([h, lbl]) => (
              <button
                key={h}
                onClick={() => setStreetHue(h)}
                className={`px-2 py-0.5 font-mono text-[0.55rem] uppercase ${
                  streetHue === h ? 'bg-[#facc15] text-[#0b0812] font-bold' : 'text-[#988eb0]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}

        {showDownloads && (() => {
          const totalMb = Math.max(1, packs.filter((p) => p.downloaded).reduce((acc, p) => acc + p.sizeMb, 0));
          return (
            <div className="w-80 bg-[#0b0812]/95 border border-[#34284f] p-3 space-y-2.5 shadow-2xl">
              <div className="flex items-center justify-between font-mono text-[0.6rem] text-[#facc15] uppercase">
                <span>OFFLINE REGIONAL MAP PACKS</span>
                <span className="text-[#988eb0]">{(totalMb / 1024).toFixed(2)} GB USED</span>
              </div>
              {packs.map((pk) => {
                const pct = pk.downloaded ? Math.max(4, Math.min(100, Math.round((pk.sizeMb / totalMb) * 100))) : 0;
                return (
                  <div key={pk.id} className="p-2 border border-[#241b38] bg-[#110d1b] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{pk.name}</div>
                        <div className="font-mono text-[0.55rem] text-[#8f84ab]">{pk.sizeMb} MB</div>
                      </div>
                      {pk.downloaded ? (
                        <button
                          onClick={() => {
                            const fname = pk.name.includes('.pmtiles') ? `${pk.id}.pmtiles` : 'world.pmtiles';
                            setActivePmtiles(fname);
                            if (fname !== 'world.pmtiles') setMapMode('streets');
                          }}
                          className="px-2 py-1 border border-[#34d399] font-mono text-[0.58rem] text-[#34d399] font-bold hover:bg-[#34d399] hover:text-[#0b0812]"
                        >
                          OPEN
                        </button>
                      ) : (
                        <button
                          onClick={() => downloadPack(pk.id)}
                          className="px-2 py-1 bg-[#facc15] text-[#0b0812] font-mono text-[0.58rem] font-bold uppercase"
                        >
                          DOWNLOAD
                        </button>
                      )}
                    </div>
                    {pk.downloaded && (
                      <div className="h-1 w-full bg-[#1e1630] rounded-full overflow-hidden">
                        <div className="h-full bg-[#34d399]" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Bottom-Center Multi-Stop Geodesic Route Bar + GPX/GeoJSON Tools */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#0b0812]/95 border border-[#facc15]/70 px-3.5 py-2 flex flex-wrap items-center gap-2.5 font-mono text-[0.62rem] shadow-xl max-w-[92vw]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {pins.map((p, idx) => (
            <React.Fragment key={`${p.id}-${idx}`}>
              {idx > 0 && <span className="text-[#7c7099]">→</span>}
              <span className="text-[#facc15] font-bold">{p.name}</span>
            </React.Fragment>
          ))}
        </div>
        <span className="border-l border-[#2c2244] pl-3 text-white font-bold">
          {distanceKm.toLocaleString()} KM ({pins.length} PINS)
        </span>
        <div className="flex items-center gap-1 border-l border-[#2c2244] pl-2.5">
          <input
            ref={gpxInputRef}
            type="file"
            accept=".gpx,.geojson,.json"
            onChange={handleImportWaypoints}
            className="hidden"
          />
          <button
            onClick={() => gpxInputRef.current?.click()}
            className="px-2 py-0.5 border border-[#2c2244] hover:border-[#38bdf8] text-[#38bdf8] text-[0.55rem] uppercase"
          >
            IMPORT GPX
          </button>
          <button
            onClick={exportGeoJson}
            className="px-2 py-0.5 border border-[#2c2244] hover:border-[#34d399] text-[#34d399] text-[0.55rem] uppercase"
          >
            EXPORT GEOJSON
          </button>
          {pins.length > 2 && (
            <button
              onClick={() => setPins((prev) => prev.slice(-2))}
              className="px-2 py-0.5 border border-[#2c2244] hover:border-[#f87171] text-[#f87171] text-[0.55rem] uppercase"
            >
              RESET
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 8. MODULE 5: ACADEMY WORKSPACE (Sourcebook / NotebookLM + Split Sidebars)
// ============================================================================


export default MapsWorkspace;
