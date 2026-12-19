import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { WORLD_PLACES, type MapPlace as WorldPlace } from '../data/worldPlaces';
import { BIBLICAL_LANDMARKS, BIBLICAL_JOURNEYS, type BiblicalLandmark } from '../data/biblicalLandmarks';
import { SttMicButton } from '../components/VoiceControls';
import { useSuite } from '../context/SuiteContext';
import { useCanvasActive } from '../hooks/useCanvasVisibility';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { SosFieldCardDrawer } from '../components/SosFieldCardDrawer';
import { playClick, playSuccess } from '../utils/sfx';
import {
  OFFLINE_REGION_CATALOG,
  haversineKm,
  bearingDegBetween,
  magneticDeclinationDeg,
  estimateElevationProfile,
  buildGpxString,
  downloadFieldSheetHtml,
  polygonAreaHectares,
  baroTrendAnalysis,
  formatHermesBeacon,
} from '../utils/terraHelpers';
import type { OfflineMapPack } from '../types';

const SILVAE_TERRA_CARDS = [
  { id: 'plantain', tag: 'FIRST-AID', name: 'Broadleaf Plantain', latin: 'Plantago major', role: 'Poultice / Sting & Bite Relief', safety: 'SAFE · Parallel leaf veins, low rosette' },
  { id: 'yarrow', tag: 'FIRST-AID', name: 'Yarrow', latin: 'Achillea millefolium', role: 'Styptic / Minor Bleeding', safety: 'CAUTION · Do not confuse with Poison Hemlock (smooth purple-spotted stem)' },
  { id: 'willow', tag: 'FIRST-AID', name: 'White Willow Bark', latin: 'Salix alba', role: 'Salicin Pain & Fever Tea', safety: 'SAFE · Narrow lance leaves near streams; inner bark simmered' },
  { id: 'dandelion', tag: 'EDIBLE', name: 'Dandelion', latin: 'Taraxacum officinale', role: 'Edible Greens / Roasted Root', safety: 'SAFE · Hollow single-flower stem, milky sap' },
  { id: 'nettle', tag: 'EDIBLE', name: 'Stinging Nettle', latin: 'Urtica dioica', role: 'High-Protein Boiled Greens / Cordage', safety: 'CAUTION · Wear gloves raw; boiling/drying neutralizes stingers' },
  { id: 'cattail', tag: 'UTILITY', name: 'Cattail', latin: 'Typha latifolia', role: 'Starch Root / Flash Tinder / Weaving', safety: 'SAFE · Marsh edge; avoid polluted runoff water' },
  { id: 'pine', tag: 'UTILITY', name: 'White Pine Needle', latin: 'Pinus strobus', role: 'Vitamin C Tea / Resin Tinder', safety: 'SAFE · Bundles of 5 soft needles' },
  { id: 'hemlock', tag: 'CAUTION', name: 'Poison Hemlock', latin: 'Conium maculatum', role: 'DEADLY LOOKALIKE — DO NOT CONSUME', safety: 'TOXIC · Smooth hollow stem with purple blotches, musty odor' },
] as const;

const MAP_PLACES: WorldPlace[] = WORLD_PLACES;

const MapsWorkspace: React.FC<{ initialPlaceId?: string; initialRouteId?: string }> = ({ initialPlaceId, initialRouteId }) => {
  const { pinnedCoords, setPinnedCoords, theme, tr, lang, openDeepLink } = useSuite();
  const isCream = theme === 'cream';
  const [mapMode, setMapMode] = useState<'globe' | 'streets'>(() => (pinnedCoords || initialRouteId ? 'streets' : 'globe'));
  const [streetHue, setStreetHue] = useState<'gold' | 'violet' | 'cyan'>('gold');
  const [offlineOnly, setOfflineOnly] = useState<boolean>(() => typeof navigator !== 'undefined' ? !navigator.onLine : false);
  useEffect(() => {
    const onOnline = () => setOfflineOnly(false);
    const onOffline = () => setOfflineOnly(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);
  const [showDownloads, setShowDownloads] = useState(false);
  const [query, setQuery] = useState('');
  const [onlineResults, setOnlineResults] = useState<WorldPlace[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<WorldPlace>(() =>
    pinnedCoords
      ? { id: `fly-${pinnedCoords.label}`, name: pinnedCoords.label, country: 'Biblical / Field', lat: pinnedCoords.lat, lon: pinnedCoords.lon, kind: 'city' }
      : MAP_PLACES[0]
  );
  const [pins, setPins] = useState<WorldPlace[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('mazzaroth_route_pins') || 'null');
      if (Array.isArray(saved)) return saved;
    } catch {}
    return [];
  });
  const [fieldPins, setFieldPins] = useState<{ id: string; tag: 'CAMP' | 'WATER' | 'LOOKOUT' | 'STAR'; name: string; lat: number; lon: number; note?: string; photo?: string }[]>(() => {
    try { return JSON.parse(localStorage.getItem('mazzaroth_field_pins') || '[]'); } catch { return []; }
  });
  const [pinFilter, setPinFilter] = useState<'ALL' | 'CAMP' | 'WATER' | 'LOOKOUT' | 'STAR'>('ALL');
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; lat: number; lon: number } | null>(null);
  const [showWeather, setShowWeather] = useState(false);
  const [showBibleAtlas, setShowBibleAtlas] = useState<boolean>(() => Boolean(pinnedCoords?.label?.startsWith('Biblical:')));
  const [landmarkCardOpen, setLandmarkCardOpen] = useState<boolean>(() => Boolean(pinnedCoords?.label?.startsWith('Biblical:')));
  const [activeLandmark, setActiveLandmark] = useState<BiblicalLandmark>(() => {
    const lbl = pinnedCoords?.label?.replace(/^Biblical:\s*/i, '').toLowerCase() || '';
    return BIBLICAL_LANDMARKS.find((l) => l.name.toLowerCase().includes(lbl) || l.id === lbl) || BIBLICAL_LANDMARKS[0];
  });
  const [failedLandmarkImgs, setFailedLandmarkImgs] = useState<Record<string, boolean>>({});
  const [pressureHpa, setPressureHpa] = useState(1013);
  const [baroLog, setBaroLog] = useState<{ ts: number; hpa: number }[]>(() => {
    try { return JSON.parse(localStorage.getItem('mazzaroth_baro_log') || '[]'); } catch { return []; }
  });
  const [forecastHrs, setForecastHrs] = useState(0);
  const [cloudType, setCloudType] = useState<'Cumulus' | 'Cirrus' | 'Cumulonimbus' | 'Stratus'>('Cumulus');
  const [activeJourneyId, setActiveJourneyId] = useState<string>('');
  const [journeyStopIdx, setJourneyStopIdx] = useState(0);
  const [terrain3D, setTerrain3D] = useState(false);
  const [storyTab, setStoryTab] = useState<'story' | 'context' | 'archaeology' | 'reflect'>('story');
  const [storyCollapsed, setStoryCollapsed] = useState(false);
  const [chapterRailOpen, setChapterRailOpen] = useState(false);
  const [dlSpinId, setDlSpinId] = useState<string | null>(null);
  const lastSpokenKeyRef = useRef<string>('');
  const [playingJourney, setPlayingJourney] = useState(false);
  const [eraYear, setEraYear] = useState<number>(30); // -2000 (2000 BC) .. 100 (100 AD)
  const [directorMode, setDirectorMode] = useState(false);
  const [directorPts, setDirectorPts] = useState<[number, number][]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('mazzaroth_director_pts') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePts, setMeasurePts] = useState<[number, number][]>([]);
  const [inspectFeature, setInspectFeature] = useState<{ name: string; kind: string; lat: number; lon: number } | null>(null);
  const [pendingPin, setPendingPin] = useState<{ lat: number; lon: number; name: string; tag: 'CAMP' | 'WATER' | 'LOOKOUT' | 'STAR' } | null>(null);
  const [layerHighlight, setLayerHighlight] = useState<'all' | 'water' | 'woods' | 'roads'>('all');
  const [hudTelemetry, setHudTelemetry] = useState({ lat: 35.68, lon: 139.69, zoom: 2.1, pitch: 0, bearing: 0 });
  const [searchOpen, setSearchOpen] = useState(false);
  const [mapPalette, setMapPalette] = useState<'dark' | 'daylight' | 'satellite'>('dark');
  const [userPos, setUserPos] = useState<{ lat: number; lon: number } | null>(null);
  const [activeWpIdx, setActiveWpIdx] = useState<number | null>(null);
  const [routeSteps, setRouteSteps] = useState<string[]>([]);
  const [savedRoutes, setSavedRoutes] = useState<{ id: string; name: string; pts: [number, number][] }[]>(() => {
    try { return JSON.parse(localStorage.getItem('mazzaroth_saved_routes') || '[]'); } catch { return []; }
  });
  const [routeNameInput, setRouteNameInput] = useState('');
  const [teamBeacons, setTeamBeacons] = useState<{ id: string; name: string; lat: number; lon: number; ts: number }[]>(() => {
    try { return JSON.parse(localStorage.getItem('mazzaroth_team_beacons') || '[]'); } catch { return []; }
  });
  const [hermesToast, setHermesToast] = useState<string | null>(null);
  const [snapTrail, setSnapTrail] = useState(true);
  const [showCelestialRays, setShowCelestialRays] = useState(true);
  const [skyAz, setSkyAz] = useState<{ sunAz: number | null; moonAz: number | null }>({ sunAz: null, moonAz: null });
  const [gpsTracking, setGpsTracking] = useState(false);
  const [breadcrumbs, setBreadcrumbs] = useState<{ lat: number; lon: number; ts: number }[]>(() => {
    try { return JSON.parse(localStorage.getItem('mazzaroth_breadcrumbs') || '[]'); } catch { return []; }
  });
  const [packQuery, setPackQuery] = useState('');
  const [packError, setPackError] = useState<string | null>(null);
  const [terraDrawer, setTerraDrawer] = useState<'closed' | 'silvae' | 'ledger'>('closed');
  const [showSilvaeLayer, setShowSilvaeLayer] = useState(false);
  const [showLedgerLayer, setShowLedgerLayer] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const directorModeRef = useRef(directorMode);
  directorModeRef.current = directorMode;
  const snapTrailRef = useRef(snapTrail);
  snapTrailRef.current = snapTrail;
  const measureModeRef = useRef(measureMode);
  measureModeRef.current = measureMode;

  useEffect(() => {
    if (!initialRouteId) return;
    const norm = initialRouteId.toLowerCase();
    const found =
      BIBLICAL_JOURNEYS.find((j) => j.id.toLowerCase() === norm) ||
      BIBLICAL_JOURNEYS.find((j) => j.id.toLowerCase().includes(norm) || j.name.toLowerCase().includes(norm.replace(/-/g, ' '))) ||
      (norm.includes('paul') ? BIBLICAL_JOURNEYS.find((j) => j.id.includes('paul') || j.name.toLowerCase().includes('paul')) : undefined);
    if (found && found.stops[0]) {
      setActiveJourneyId(found.id);
      setJourneyStopIdx(0);
      setShowBibleAtlas(true);
      setMapMode('streets');
      const s0 = found.stops[0];
      setSelectedPlace({ id: `fly-journey-${found.id}`, name: s0.name, country: found.name, lat: s0.lat, lon: s0.lon, kind: 'city' });
    }
  }, [initialRouteId]);

  const activeJourney = useMemo(
    () => BIBLICAL_JOURNEYS.find((j) => j.id === activeJourneyId) || null,
    [activeJourneyId]
  );

  // Cinematic 3D dive camera whenever active story stop changes (bearing, tilt, arc zoom + slow drift orbit)
  useEffect(() => {
    if (!activeJourney) return;
    const map = mapInstanceRef.current;
    const stop = activeJourney.stops[journeyStopIdx];
    if (!map || !stop) return;
    const prev = journeyStopIdx > 0 ? activeJourney.stops[journeyStopIdx - 1] : null;
    let heading = ((journeyStopIdx * 37) % 50) - 25;
    if (prev && (prev.lat !== stop.lat || prev.lon !== stop.lon)) {
      const dLon = ((stop.lon - prev.lon) * Math.PI) / 180;
      const y = Math.sin(dLon) * Math.cos((stop.lat * Math.PI) / 180);
      const x =
        Math.cos((prev.lat * Math.PI) / 180) * Math.sin((stop.lat * Math.PI) / 180) -
        Math.sin((prev.lat * Math.PI) / 180) * Math.cos((stop.lat * Math.PI) / 180) * Math.cos(dLon);
      heading = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    }
    const targetZoom = !offlineOnly && typeof navigator !== 'undefined' && navigator.onLine ? 11.4 : 9.0;
    map.flyTo?.({
      center: [stop.lon, stop.lat],
      zoom: targetZoom,
      pitch: terrain3D ? 62 : 42,
      bearing: heading,
      duration: 1350,
      curve: 1.55,
      essential: true,
    });
  }, [activeJourney, journeyStopIdx, playingJourney, offlineOnly, terrain3D]);

  // Natural curved route generator so trails look organic instead of ruler-straight lines
  const buildCurvedRoute = (pts: [number, number][]): [number, number][] => {
    if (pts.length < 2) return pts;
    const out: [number, number][] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [lon1, lat1] = pts[i];
      const [lon2, lat2] = pts[i + 1];
      const dx = lon2 - lon1;
      const dy = lat2 - lat1;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.001) {
        out.push([lon1, lat1]);
        continue;
      }
      const side = i % 2 === 0 ? 1 : -1;
      const bend = Math.min(0.45, dist * 0.16) * side;
      const midLon = (lon1 + lon2) / 2 + (-dy / dist) * bend;
      const midLat = (lat1 + lat2) / 2 + (dx / dist) * bend;
      const steps = 12;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        out.push([
          u * u * lon1 + 2 * u * t * midLon + t * t * lon2,
          u * u * lat1 + 2 * u * t * midLat + t * t * lat2,
        ]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  };

  // Journey Story Player: waits for full spoken narration to FINISH before advancing (never cuts off!)
  useEffect(() => {
    if (!playingJourney || !activeJourney) return;
    let cancelled = false;
    let advanceTimer: number | undefined;
    const stop = activeJourney.stops[journeyStopIdx];
    const advance = () => {
      if (cancelled) return;
      setJourneyStopIdx((i) => {
        if (i + 1 >= activeJourney.stops.length) {
          setPlayingJourney(false);
          return i;
        }
        return i + 1;
      });
    };
    const narration = stop ? `${stop.name}. ${stop.ref}. ${stop.note}` : '';
    const minFallbackMs = Math.max(6500, Math.min(18000, narration.length * 65 + 2500));
    const startedAt = Date.now();
    const speakKey = `${activeJourney.id}:${journeyStopIdx}`;

    let speakTimer: number | undefined;
    if (stop && lastSpokenKeyRef.current !== speakKey) {
      lastSpokenKeyRef.current = speakKey;
      api.stopSpeech();
      speakTimer = window.setTimeout(() => {
        if (cancelled) return;
        api.speakOffline(narration).then(() => {
          if (cancelled) return;
          const elapsed = Date.now() - startedAt;
          const waitMore = Math.max(1800, elapsed < 2500 ? minFallbackMs - elapsed : 1800);
          advanceTimer = window.setTimeout(advance, waitMore);
        }).catch(() => {
          if (cancelled) return;
          advanceTimer = window.setTimeout(advance, minFallbackMs);
        });
      }, 120);
    } else if (stop) {
      advanceTimer = window.setTimeout(advance, minFallbackMs);
    } else {
      advanceTimer = window.setTimeout(advance, 4000);
    }

    return () => {
      cancelled = true;
      if (speakTimer) clearTimeout(speakTimer);
      if (advanceTimer) clearTimeout(advanceTimer);
      api.stopSpeech();
    };
  }, [playingJourney, activeJourney, journeyStopIdx]);

  // Clear de-dupe key when playback stops; reset story tab on chapter change
  useEffect(() => {
    if (!playingJourney) lastSpokenKeyRef.current = '';
  }, [playingJourney]);

  useEffect(() => {
    setStoryTab('story');
  }, [activeJourneyId, journeyStopIdx]);

  // Keyboard navigation in Story Mode: ← / → step stops, Space play/pause, Esc close & flatten camera
  useEffect(() => {
    if (!activeJourney) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setJourneyStopIdx((i) => Math.min(activeJourney.stops.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setJourneyStopIdx((i) => Math.max(0, i - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlayingJourney((p) => !p);
      } else if (e.key === 'Escape') {
        setPlayingJourney(false);
        setActiveJourneyId('');
        setChapterRailOpen(false);
        api.stopSpeech();
        mapInstanceRef.current?.easeTo?.({ pitch: 0, bearing: 0, duration: 700 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeJourney]);
  const stampFieldPin = (tag: 'CAMP' | 'WATER' | 'LOOKOUT' | 'STAR') => {
    playSuccess();
    const next = [
      ...fieldPins.filter((f) => !(f.name === selectedPlace.name && f.tag === tag)),
      { id: `${selectedPlace.id}-${tag}`, tag, name: selectedPlace.name, lat: selectedPlace.lat, lon: selectedPlace.lon },
    ];
    setFieldPins(next);
    try { localStorage.setItem('mazzaroth_field_pins', JSON.stringify(next)); } catch {}
  };
  const [packs, setPacks] = useState<OfflineMapPack[]>(() =>
    OFFLINE_REGION_CATALOG.map((c) => ({
      id: c.id,
      name: `${c.name} (${c.id}.pmtiles)`,
      sizeMb: c.sizeMb,
      downloaded: c.id === 'world' || c.id === 'japan',
      progress: c.id === 'world' || c.id === 'japan' ? 100 : 0,
      centerLat: c.centerLat,
      centerLon: c.centerLon,
    }))
  );

  // Persist route pins, director route, and climb meters
  useEffect(() => {
    try { localStorage.setItem('mazzaroth_route_pins', JSON.stringify(pins)); } catch {}
  }, [pins]);
  useEffect(() => {
    try { localStorage.setItem('mazzaroth_director_pts', JSON.stringify(directorPts)); } catch {}
  }, [directorPts]);

  // Offline Celestial Bearing via sky.rs
  useEffect(() => {
    let cancelled = false;
    api.getSkyProjection(selectedPlace.lat, selectedPlace.lon).then((res) => {
      if (cancelled || !res) return;
      const sun = res.planets?.find((p: any) => String(p.name).toLowerCase() === 'sun');
      const moon = res.planets?.find((p: any) => String(p.name).toLowerCase() === 'moon');
      setSkyAz({
        sunAz: sun && typeof (sun.az ?? sun.az_deg) === 'number' ? Math.round(sun.az ?? sun.az_deg) : null,
        moonAz: moon && typeof (moon.az ?? moon.az_deg) === 'number' ? Math.round(moon.az ?? moon.az_deg) : null,
      });
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [selectedPlace.lat, selectedPlace.lon]);

  // Offline GPS Breadcrumb Recorder
  useEffect(() => {
    if (!gpsTracking || !navigator.geolocation) return;
    const wid = navigator.geolocation.watchPosition(
      (pos) => {
        const pt = { lat: Number(pos.coords.latitude.toFixed(5)), lon: Number(pos.coords.longitude.toFixed(5)), ts: Date.now() };
        setBreadcrumbs((prev) => {
          const last = prev[prev.length - 1];
          if (last && haversineKm(last.lat, last.lon, pt.lat, pt.lon) < 0.015) return prev;
          const next = [...prev.slice(-199), pt];
          try { localStorage.setItem('mazzaroth_breadcrumbs', JSON.stringify(next)); } catch {}
          return next;
        });
      },
      () => setGpsTracking(false),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(wid);
  }, [gpsTracking]);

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
  const cameraRef = useRef<{ lon: number; lat: number; zoom: number }>({
    lon: pinnedCoords?.lon ?? 15,
    lat: pinnedCoords?.lat ?? 25,
    zoom: pinnedCoords ? 5.5 : 1.8,
  });
  const rotRef = useRef({
    lon: pinnedCoords?.lon ?? 15,
    lat: pinnedCoords?.lat ?? 25,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    if (!pinnedCoords) return;
    if (Math.abs(pinnedCoords.lat - selectedPlace.lat) > 0.01 || Math.abs(pinnedCoords.lon - selectedPlace.lon) > 0.01) {
      setSelectedPlace({
        id: `fly-${pinnedCoords.label}`,
        name: pinnedCoords.label,
        country: 'Biblical / Field',
        lat: pinnedCoords.lat,
        lon: pinnedCoords.lon,
        kind: 'city',
      });
      cameraRef.current = { lon: pinnedCoords.lon, lat: pinnedCoords.lat, zoom: 5.5 };
      rotRef.current.lat = pinnedCoords.lat;
      rotRef.current.lon = pinnedCoords.lon;
      mapInstanceRef.current?.flyTo?.({ center: [pinnedCoords.lon, pinnedCoords.lat], zoom: 5.5 });
    }
  }, [pinnedCoords]);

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

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setOnlineResults([]);
      return;
    }
    const tid = window.setTimeout(async () => {
      try {
        const data = await api.searchMaps(q, !offlineOnly && navigator.onLine);
        if (Array.isArray(data)) {
          setOnlineResults(
            data.map((d, i) => ({
              id: `srv-${i}-${d.name}`,
              name: d.name,
              country: d.region || 'Cached / OSM',
              lat: d.lat,
              lon: d.lon,
              kind: 'city' as const,
              pack: d.source === 'online-osm' ? 'online' : 'cached',
            }))
          );
        }
      } catch {}
    }, 320);
    return () => clearTimeout(tid);
  }, [query, offlineOnly]);

  useEffect(() => {
    const onRx = (ev: any) => {
      const pkt = String(ev?.detail?.packet || '');
      if (!pkt.startsWith('MZ-TERRA|')) return;
      const parts = pkt.split('|');
      const [la, lo] = (parts[1] || '').split(',').map(Number);
      if (!Number.isFinite(la) || !Number.isFinite(lo)) return;
      const b = { id: `tm-${Date.now()}`, name: parts[3] || parts[2] || 'Team', lat: la, lon: lo, ts: Date.now() };
      setTeamBeacons((prev) => {
        const next = [...prev.slice(-15), b];
        try { localStorage.setItem('mazzaroth_team_beacons', JSON.stringify(next)); } catch {}
        return next;
      });
    };
    window.addEventListener('mazzaroth-hermes-rx', onRx);
    return () => window.removeEventListener('mazzaroth-hermes-rx', onRx);
  }, []);

  const filteredPlaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hasWorld = installedPackKeys.has('world');
    const base = MAP_PLACES.filter((p) => {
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
    });
    if (!q) return base.slice(0, 30);

    const pinHits: WorldPlace[] = fieldPins
      .filter((f) => f.name.toLowerCase().includes(q) || f.tag.toLowerCase().includes(q))
      .map((f) => ({ id: f.id, name: f.name, country: `Saved ${f.tag}`, lat: f.lat, lon: f.lon, kind: 'city', pack: 'pin' }));

    const bibHits: WorldPlace[] = BIBLICAL_LANDMARKS
      .filter((b) => b.name.toLowerCase().includes(q) || b.region.toLowerCase().includes(q))
      .map((b) => ({ id: `bib-${b.id}`, name: b.name, country: `Biblical · ${b.region}`, lat: b.lat, lon: b.lon, kind: 'city', pack: 'biblical' }));

    const tileHits: WorldPlace[] = [];
    const map = mapInstanceRef.current;
    if (map && typeof map.queryRenderedFeatures === 'function') {
      try {
        const feats = map.queryRenderedFeatures(undefined, { layers: ['places', 'roads', 'labels'].filter((l) => map.getLayer(l)) });
        const seen = new Set<string>();
        for (const f of feats || []) {
          const nm = String(f.properties?.['name:en'] || f.properties?.name || '').trim();
          if (!nm || !nm.toLowerCase().includes(q) || seen.has(nm.toLowerCase())) continue;
          seen.add(nm.toLowerCase());
          const g = f.geometry;
          const pt = g?.type === 'Point' ? g.coordinates : g?.type === 'LineString' ? g.coordinates?.[0] : null;
          if (Array.isArray(pt) && pt.length >= 2) {
            tileHits.push({ id: `tile-${nm}`, name: nm, country: f.layer?.id === 'roads' ? 'Street / Trail' : 'Map Feature', lat: pt[1], lon: pt[0], kind: 'city', pack: 'pmtiles' });
          }
          if (tileHits.length >= 8) break;
        }
      } catch {}
    }

    return [...pinHits, ...tileHits, ...bibHits, ...base, ...onlineResults].slice(0, 40);
  }, [query, offlineOnly, installedPackKeys, fieldPins, onlineResults]);

  const sendToHermes = (lat: number, lon: number, tag: string, note: string) => {
    const pkt = formatHermesBeacon(lat, lon, tag, note);
    navigator.clipboard?.writeText(pkt).catch(() => {});
    window.dispatchEvent(new CustomEvent('mazzaroth-hermes-tx', { detail: { packet: pkt } }));
    setHermesToast(`HERMES BEACON COPIED: ${pkt}`);
    window.setTimeout(() => setHermesToast(null), 3200);
  };

  const [climbMeters, setClimbMeters] = useState<number>(() => {
    try { return Number(localStorage.getItem('mazzaroth_climb_m') || '0') || 0; } catch { return 0; }
  });
  useEffect(() => {
    try { localStorage.setItem('mazzaroth_climb_m', String(climbMeters)); } catch {}
  }, [climbMeters]);

  const declination = useMemo(
    () => magneticDeclinationDeg(selectedPlace.lat, selectedPlace.lon),
    [selectedPlace.lat, selectedPlace.lon]
  );

  const activeRouteCoords = useMemo<[number, number][]>(() => {
    if (directorPts.length >= 2) return directorPts;
    return pins.map((p) => [p.lon, p.lat]);
  }, [directorPts, pins]);

  const elevationProfile = useMemo(
    () => estimateElevationProfile(activeRouteCoords),
    [activeRouteCoords]
  );

  const routeLegs = useMemo(() => {
    const pts = directorPts.length >= 2
      ? directorPts.map(([lon, lat], i) => ({ name: `Pt ${i + 1}`, lat, lon }))
      : pins;
    const out: { from: string; to: string; km: number; brg: number; magBrg: number }[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const km = haversineKm(a.lat, a.lon, b.lat, b.lon);
      const brg = bearingDegBetween(a.lat, a.lon, b.lat, b.lon);
      const magBrg = Math.round((brg - declination + 360) % 360);
      out.push({ from: a.name, to: b.name, km, brg, magBrg });
    }
    return out;
  }, [directorPts, pins, declination]);

  const { distanceKm, bearingDeg, hikeHours } = useMemo(() => {
    if (routeLegs.length === 0) return { distanceKm: 0, bearingDeg: 0, hikeHours: 0 };
    const total = routeLegs.reduce((s, l) => s + l.km, 0);
    const brg = routeLegs[0].brg;
    const effClimb = climbMeters > 0 ? climbMeters : elevationProfile.climbM;
    // Naismith's Rule: 5 km/h flat + 1 hr per 600 m climb
    const hrs = Number((total / 5 + effClimb / 600).toFixed(1));
    return { distanceKm: Math.round(total), bearingDeg: brg, hikeHours: hrs };
  }, [routeLegs, climbMeters, elevationProfile.climbM]);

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
      setMapMode('streets');
    } else if (p.kind === 'country' && activePmtiles !== 'world.pmtiles') {
      setActivePmtiles('world.pmtiles');
    } else if (p.pack === 'online' || p.pack === 'cached' || p.pack === 'pmtiles') {
      const match = packs.find((pk) => pk.downloaded && pk.id !== 'world' && Math.abs(pk.centerLat - p.lat) < 12 && Math.abs(pk.centerLon - p.lon) < 12);
      if (match) {
        setActivePmtiles(`${match.id}.pmtiles`);
        setMapMode('streets');
      }
    }
    const targetZoom = p.pack === 'online' || p.pack === 'cached' || p.pack === 'pmtiles' || p.pack === 'pin' ? 15.2 : p.kind === 'city' ? 12.5 : 4.4;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo({
        center: [p.lon, p.lat],
        zoom: targetZoom,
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
    const cat = OFFLINE_REGION_CATALOG.find((c) => c.id === id);
    const bbox = cat?.bbox || `${(pk.centerLon - 2).toFixed(2)},${(pk.centerLat - 2).toFixed(2)},${(pk.centerLon + 2).toFixed(2)},${(pk.centerLat + 2).toFixed(2)}`;
    setPackError(null);
    setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, progress: 15 } : x)));
    try {
      await api.startMapFetch(bbox, id, 12);
      const poll = window.setInterval(async () => {
        try {
          const st = await api.getMapFetchStatus();
          if (st?.running) {
            setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, progress: Math.min(92, x.progress + 12) } : x)));
          } else {
            clearInterval(poll);
            const list = await api.getMaps().catch(() => []);
            const found = Array.isArray(list) && list.some((m) => m.name.toLowerCase() === id.toLowerCase());
            setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, downloaded: found, progress: found ? 100 : 0 } : x)));
            if (!found && st?.error) setPackError(String(st.error));
          }
        } catch {
          clearInterval(poll);
        }
      }, 1500);
    } catch (e: any) {
      setPackError(e?.message || 'Offline — connect to download region pack.');
      setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, downloaded: false, progress: 0 } : x)));
    }
  };

  const deletePack = async (id: string) => {
    if (id === 'world') return;
    try {
      await api.deleteMapRegion(`${id}.pmtiles`);
      setPacks((prev) => prev.map((x) => (x.id === id ? { ...x, downloaded: false, progress: 0 } : x)));
      if (activePmtiles === `${id}.pmtiles`) setActivePmtiles('world.pmtiles');
    } catch (e: any) {
      setPackError(e?.message || 'Could not remove pack');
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

      if (canvasActive && mapMode === 'globe') {
        setTimeout(() => { animId = requestAnimationFrame(draw); }, 40);
      }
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

    const downloadedRegional = packs.find((p) => p.downloaded && p.name.includes('.pmtiles') && !p.id.includes('world'));
    const regionalFile = activePmtiles !== 'world.pmtiles'
      ? activePmtiles
      : downloadedRegional
      ? `${downloadedRegional.id}.pmtiles`
      : null;
    const isDay = mapPalette === 'daylight';
    const isBiblicalView = showBibleAtlas || Boolean(activeJourneyId);
    const isSat = (mapPalette === 'satellite' || isBiblicalView) && !offlineOnly && typeof navigator !== 'undefined' && navigator.onLine;
    const isEco = typeof localStorage !== 'undefined' && localStorage.getItem('mazzaroth_perf_mode') === 'eco';
    const highwayColor = isDay ? '#b45309' : streetHue === 'gold' ? '#e6a86a' : streetHue === 'violet' ? '#c084fc' : '#f0b36b';
    const roadColorExpr: any = isDay
      ? ['match', ['coalesce', ['get', 'pmap:kind'], ['get', 'kind'], ''], ['highway', 'motorway', 'trunk'], '#b45309', ['major_road', 'primary'], '#64748b', '#94a3b8']
      : [
          'match',
          ['coalesce', ['get', 'pmap:kind'], ['get', 'kind'], ''],
          ['highway', 'motorway', 'trunk'], highwayColor,
          ['major_road', 'primary'], '#b8d9f2',
          ['medium_road', 'secondary', 'tertiary'], '#7eb0d8',
          '#4776a3',
        ];
    const roadWidthExpr: any = isEco
      ? 1
      : [
          'interpolate', ['linear'], ['zoom'],
          6, ['match', ['coalesce', ['get', 'pmap:kind'], ['get', 'kind'], ''], ['highway', 'motorway', 'trunk'], 1.2, 0.4],
          14, ['match', ['coalesce', ['get', 'pmap:kind'], ['get', 'kind'], ''], ['highway', 'motorway', 'trunk'], 2.8, ['major_road', 'primary'], 1.9, ['medium_road', 'secondary', 'tertiary'], 1.3, 0.75],
        ];
    const borderColor = isDay ? '#94a3b8' : '#2d5a82';
    const worldTileUrl = `pmtiles://${window.location.origin}/maps/world.pmtiles`;
    const regionalTileUrl = regionalFile ? `pmtiles://${window.location.origin}/maps/${regionalFile}` : null;
    const useHybridOnline = !offlineOnly && typeof navigator !== 'undefined' && navigator.onLine;
    const labelExpr: any = ['coalesce', ['get', `name:${lang}`], ['get', 'name:en'], ['get', 'name']];
    const onlineTiles = [`${window.location.origin}/api/maps/tile/${isSat ? 'sat' : 'osm'}/{z}/{x}/{y}`];
    const onlineOsmSource = useHybridOnline
      ? { 'osm-online': { type: 'raster', tiles: onlineTiles, tileSize: 256, maxzoom: 19 } }
      : {};
    const onlineOsmLayer = useHybridOnline
      ? [{ id: 'osm-online-layer', type: 'raster', source: 'osm-online', minzoom: 2, paint: { 'raster-opacity': isSat ? 0.94 : isDay ? 0.9 : 0.82, 'raster-saturation': isSat || isDay ? 0 : -0.25, 'raster-brightness-max': isSat || isDay ? 1 : 0.82 } }]
      : [];
    const regionalSource = regionalTileUrl
      ? { protomaps: { type: 'vector', url: regionalTileUrl } }
      : {};
    const regionalLayers = regionalTileUrl
      ? [
          { id: 'water', type: 'fill', source: 'protomaps', 'source-layer': 'water', minzoom: 6, paint: { 'fill-color': isDay ? '#93c5fd' : '#2f6590', 'fill-opacity': isSat ? 0.25 : 0.9 } },
          { id: 'landuse', type: 'fill', source: 'protomaps', 'source-layer': 'landuse', minzoom: 6, paint: { 'fill-color': isDay ? '#bbf7d0' : '#0f283d', 'fill-opacity': isSat ? 0.1 : 0.5 } },
          ...(!isEco ? [{ id: 'buildings', type: 'fill', source: 'protomaps', 'source-layer': 'buildings', minzoom: 12, paint: { 'fill-color': isDay ? '#cbd5e1' : '#162f4b', 'fill-opacity': isSat ? 0.2 : 0.78 } }] : []),
          { id: 'roads', type: 'line', source: 'protomaps', 'source-layer': 'roads', minzoom: 6, paint: { 'line-color': roadColorExpr, 'line-opacity': isBiblicalView ? 0 : 0.88, 'line-width': roadWidthExpr } },
          { id: 'places', type: 'symbol', source: 'protomaps', 'source-layer': 'places', minzoom: 6, layout: { 'text-field': labelExpr, 'text-font': ['Noto Sans Regular'], 'text-size': 11, visibility: isBiblicalView ? 'none' : 'visible' }, paint: { 'text-color': isDay ? '#0f172a' : '#e2f1fc', 'text-halo-color': isDay ? '#f4ecd8' : '#071422', 'text-halo-width': 2 } },
        ]
      : [];

    const style: any = {
      version: 8,
      glyphs: `${window.location.origin}/fonts/{fontstack}/{range}.pbf`,
      sources: { world: { type: 'vector', url: worldTileUrl }, ...regionalSource, ...onlineOsmSource },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': isDay ? '#f4ecd8' : '#061220' } },
        { id: 'countries-fill', type: 'fill', source: 'world', 'source-layer': 'countries', paint: { 'fill-color': isDay ? '#e8dcc0' : '#0c1f33', 'fill-opacity': isSat ? 0.08 : 0.96 } },
        ...onlineOsmLayer,
        ...regionalLayers,
        { id: 'countries-line', type: 'line', source: 'world', 'source-layer': 'countries', paint: { 'line-color': borderColor, 'line-opacity': isBiblicalView ? 0 : 0.55, 'line-width': isBiblicalView ? 0 : 0.9 } },
        { id: 'labels', type: 'symbol', source: 'world', 'source-layer': 'labels', maxzoom: 7, layout: { 'text-field': labelExpr, 'text-font': ['Noto Sans Regular'], 'text-size': 10, visibility: isBiblicalView ? 'none' : 'visible' }, paint: { 'text-color': isDay ? '#1e293b' : '#cde4f7', 'text-halo-color': isDay ? '#f4ecd8' : '#061220', 'text-halo-width': 1.5 } },
      ],
    };

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    setMapError(false);
    let map: any = null;
    const initCenter: [number, number] = activeJourney?.stops?.[0]
      ? [activeJourney.stops[0].lon, activeJourney.stops[0].lat]
      : [cameraRef.current.lon, cameraRef.current.lat];
    const initZoom = activeJourney ? 5.6 : cameraRef.current.zoom;
    try {
      map = new ml.Map({
        container,
        style,
        center: initCenter,
        pixelRatio: 1,
        zoom: initZoom,
        attributionControl: false
      });
      map.on('moveend', () => {
        try {
          const c = map.getCenter();
          const z = map.getZoom();
          cameraRef.current = { lon: c.lng, lat: c.lat, zoom: z };
          setHudTelemetry({
            lat: Number(c.lat.toFixed(4)),
            lon: Number(c.lng.toFixed(4)),
            zoom: Number(z.toFixed(1)),
            pitch: Math.round(map.getPitch?.() || 0),
            bearing: Math.round(map.getBearing?.() || 0),
          });
          if (z >= 6) {
            const match = packs.find((p) => p.downloaded && p.id !== 'world' && Math.abs(p.centerLat - c.lat) < 12 && Math.abs(p.centerLon - c.lng) < 12);
            if (match && `${match.id}.pmtiles` !== activePmtiles) {
              setActivePmtiles(`${match.id}.pmtiles`);
            }
          }
        } catch {}
      });
      map.on('contextmenu', (ev: any) => {
        ev.preventDefault?.();
        if (!ev?.lngLat || !ev?.point) return;
        setContextMenu({
          x: ev.point.x,
          y: ev.point.y,
          lat: Number(ev.lngLat.lat.toFixed(4)),
          lon: Number(ev.lngLat.lng.toFixed(4)),
        });
      });
      map.on('load', () => {
        if ((selectedPlace.id.startsWith('fly-') || selectedPlace.pack === 'online' || selectedPlace.pack === 'cached' || selectedPlace.pack === 'pmtiles') && typeof ml.Marker === 'function') {
          try {
            new ml.Marker({ color: '#facc15' })
              .setLngLat([selectedPlace.lon, selectedPlace.lat])
              .addTo(map);
          } catch {}
        }
        // Journey-only pins are rendered in dynamicMarkersRef so no unrelated pins clutter the map.
        // Always register route, celestial bearing rays, and GPS breadcrumb sources for zero-flicker updates
        if (typeof map.addSource === 'function') {
          try {
            const rawCoords: [number, number][] = activeJourney ? activeJourney.stops.map((s) => [s.lon, s.lat]) : directorPts;
            const routeCoords = activeJourney ? buildCurvedRoute(rawCoords) : rawCoords;
            map.addSource('mazzaroth-journey-src', {
              type: 'geojson',
              data: { type: 'Feature', geometry: { type: 'LineString', coordinates: routeCoords.length >= 2 ? routeCoords : [] }, properties: {} },
            });
            map.addLayer({
              id: 'mazzaroth-journey-line',
              type: 'line',
              source: 'mazzaroth-journey-src',
              paint: {
                'line-color': activeJourney ? activeJourney.color : '#4ECDC4',
                'line-width': 3.5,
                'line-dasharray': [2, 1.5],
              },
            });
            map.addSource('mazzaroth-celestial-src', {
              type: 'geojson',
              data: { type: 'FeatureCollection', features: [] },
            });
            map.addLayer({
              id: 'mazzaroth-celestial-sun',
              type: 'line',
              source: 'mazzaroth-celestial-src',
              filter: ['==', ['get', 'body'], 'sun'],
              paint: { 'line-color': '#facc15', 'line-width': 2, 'line-opacity': 0.75, 'line-dasharray': [4, 2] },
            });
            map.addLayer({
              id: 'mazzaroth-celestial-moon',
              type: 'line',
              source: 'mazzaroth-celestial-src',
              filter: ['==', ['get', 'body'], 'moon'],
              paint: { 'line-color': '#94a3b8', 'line-width': 1.8, 'line-opacity': 0.7, 'line-dasharray': [2, 3] },
            });
            map.addSource('mazzaroth-breadcrumbs-src', {
              type: 'geojson',
              data: { type: 'Feature', geometry: { type: 'LineString', coordinates: breadcrumbs.map((b) => [b.lon, b.lat]) }, properties: {} },
            });
            map.addLayer({
              id: 'mazzaroth-breadcrumbs-line',
              type: 'line',
              source: 'mazzaroth-breadcrumbs-src',
              paint: { 'line-color': '#f43f5e', 'line-width': 2.5 },
            });
            map.addSource('mazzaroth-measure-src', {
              type: 'geojson',
              data: { type: 'FeatureCollection', features: [] },
            });
            map.addLayer({
              id: 'mazzaroth-measure-fill',
              type: 'fill',
              source: 'mazzaroth-measure-src',
              paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.16 },
            });
            // Live Day/Night Solar Terminator shadow polygon
            const now = new Date();
            const utcH = now.getUTCHours() + now.getUTCMinutes() / 60;
            const subSolarLon = (12 - utcH) * 15;
            const dayOfY = Math.floor((now.getTime() - new Date(now.getUTCFullYear(), 0, 0).getTime()) / 86400000);
            const declDeg = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfY - 81));
            const declRad = (declDeg * Math.PI) / 180;
            const termPts: [number, number][] = [];
            for (let lon = -180; lon <= 180; lon += 6) {
              const ha = ((lon - subSolarLon) * Math.PI) / 180;
              const lat = (Math.atan(-Math.cos(ha) / Math.tan(declRad || 0.01)) * 180) / Math.PI;
              termPts.push([lon, Math.max(-85, Math.min(85, lat))]);
            }
            const poleLat = declDeg >= 0 ? -85 : 85;
            const shadowPoly = [...termPts, [180, poleLat], [-180, poleLat], termPts[0]];
            map.addSource('mazzaroth-terminator-src', {
              type: 'geojson',
              data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [shadowPoly] }, properties: {} },
            });
            map.addLayer({
              id: 'mazzaroth-terminator-fill',
              type: 'fill',
              source: 'mazzaroth-terminator-src',
              paint: { 'fill-color': '#020617', 'fill-opacity': isDay ? 0.12 : 0.28 },
            });
            map.addLayer({
              id: 'mazzaroth-measure-line',
              type: 'line',
              source: 'mazzaroth-measure-src',
              paint: { 'line-color': '#f59e0b', 'line-width': 2, 'line-dasharray': [3, 2] },
            });
          } catch {}
        }
      });
      map.on('move', () => {
        try {
          const c = map.getCenter();
          setHudTelemetry({
            lat: Number(c.lat.toFixed(4)),
            lon: Number(c.lng.toFixed(4)),
            zoom: Number(map.getZoom().toFixed(1)),
            pitch: Math.round(map.getPitch()),
            bearing: Math.round((map.getBearing() + 360) % 360),
          });
        } catch {}
      });
      map.on('click', (ev: any) => {
        setSearchOpen(false);
        setActiveWpIdx(null);
        if (!ev?.lngLat) return;
        let lng = Number(ev.lngLat.lng.toFixed(4));
        let lat = Number(ev.lngLat.lat.toFixed(4));
        if (measureModeRef.current) {
          playClick();
          setMeasurePts((prev) => [...prev, [lng, lat]]);
          return;
        }
        if (pinClickModeRef.current) {
          playSuccess();
          setPendingPin({ lat, lon: lng, name: `${lat.toFixed(2)}, ${lng.toFixed(2)}`, tag: 'CAMP' });
          setPinClickMode(false);
          return;
        }
        if (!directorModeRef.current) {
          // Tap-to-Inspect any rendered vector feature
          if (ev.point && typeof map.queryRenderedFeatures === 'function') {
            try {
              const feats = map.queryRenderedFeatures(ev.point);
              const f = feats?.find((ft: any) => ft?.properties?.name || ft?.properties?.['name:en'] || ft?.layer?.id);
              const nm = String(f?.properties?.[`name:${lang}`] || f?.properties?.['name:en'] || f?.properties?.name || `${lat.toFixed(3)}°, ${lng.toFixed(3)}°`);
              const kind = String(f?.properties?.class || f?.properties?.kind || f?.layer?.['source-layer'] || f?.layer?.id || 'Coordinate');
              setInspectFeature({ name: nm, kind, lat, lon: lng });
            } catch {
              setInspectFeature({ name: `${lat.toFixed(3)}°, ${lng.toFixed(3)}°`, kind: 'Coordinate', lat, lon: lng });
            }
          }
          return;
        }
        // Snap-to-Trail/Road when enabled & roads layer is rendered
        if (snapTrailRef.current && ev.point && typeof map.queryRenderedFeatures === 'function') {
          try {
            const box: [[number, number], [number, number]] = [[ev.point.x - 14, ev.point.y - 14], [ev.point.x + 14, ev.point.y + 14]];
            const feats = map.queryRenderedFeatures(box, { layers: ['roads'] });
            const coords = feats?.[0]?.geometry?.type === 'LineString'
              ? feats[0].geometry.coordinates
              : feats?.[0]?.geometry?.type === 'MultiLineString'
              ? feats[0].geometry.coordinates?.[0]
              : null;
            if (Array.isArray(coords) && coords.length > 0) {
              let best = coords[0];
              let bestD = Infinity;
              for (const c of coords) {
                const d = (c[0] - lng) ** 2 + (c[1] - lat) ** 2;
                if (d < bestD) { bestD = d; best = c; }
              }
              lng = Number(best[0].toFixed(4));
              lat = Number(best[1].toFixed(4));
            }
          } catch {}
        }
        playClick();
        setDirectorPts((prev) => [...prev, [lng, lat]]);
      });
      map.on('error', () => {});
      map.on('load', () => setMapReadyNonce((n) => n + 1));
      mapInstanceRef.current = map;
    } catch {
      setMapError(true);
    }

    return () => {
      if (map) map.remove();
      mapInstanceRef.current = null;
    };
  }, [activePmtiles, activeJourneyId, showBibleAtlas, offlineOnly, lang, mapPalette]);

  const [mapReadyNonce, setMapReadyNonce] = useState(0);
  const dynamicMarkersRef = useRef<any[]>([]);

  // Opt-in 3D Mountains (raster-dem terrain: uses local *terrain*.pmtiles if downloaded, else streams AWS Terrarium when online)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || typeof map.setTerrain !== 'function') return;
    const apply = () => {
      try {
        if (!terrain3D) {
          map.setTerrain(null);
          if (map.getLayer?.('mazzaroth-hillshade')) map.removeLayer('mazzaroth-hillshade');
          return;
        }
        const localTerrain = packs.find((p) => p.downloaded && p.id.toLowerCase().includes('terrain'));
        const srcUrl = localTerrain
          ? `pmtiles://${window.location.origin}/maps/${localTerrain.id}.pmtiles`
          : null;
        if (!map.getSource('mazzaroth-terrain')) {
          if (srcUrl) {
            map.addSource('mazzaroth-terrain', { type: 'raster-dem', url: srcUrl, encoding: 'terrarium', tileSize: 256, maxzoom: 12 });
          } else if (!offlineOnly && typeof navigator !== 'undefined' && navigator.onLine) {
            map.addSource('mazzaroth-terrain', {
              type: 'raster-dem',
              tiles: [`${window.location.origin}/api/maps/tile/dem/{z}/{x}/{y}`],
              encoding: 'terrarium',
              tileSize: 256,
              maxzoom: 12,
            });
          } else {
            return;
          }
        }
        if (!map.getLayer('mazzaroth-hillshade')) {
          map.addLayer(
            {
              id: 'mazzaroth-hillshade',
              type: 'hillshade',
              source: 'mazzaroth-terrain',
              paint: {
                'hillshade-exaggeration': (Boolean(activeJourneyId) || showBibleAtlas || mapPalette === 'satellite') ? 0.36 : 0.68,
                'hillshade-shadow-color': '#050b14',
                'hillshade-highlight-color': '#fff8e7',
                'hillshade-accent-color': '#1e3a5f',
              },
            },
            map.getLayer('mazzaroth-journey-line') ? 'mazzaroth-journey-line' : undefined
          );
        }
        map.setTerrain({ source: 'mazzaroth-terrain', exaggeration: 2.35 });
        map.easeTo?.({ pitch: 62, duration: 700 });
      } catch {
        // Ignore if style still initializing
      }
    };
    if (map.isStyleLoaded?.()) apply();
    else map.once?.('style.load', apply);
  }, [terrain3D, packs, offlineOnly, mapReadyNonce]);

  // Zero-flicker live updates for Director route, draggable waypoints, field pin markers & measure
  useEffect(() => {
    const map = mapInstanceRef.current;
    const ml = (window as any).maplibregl;
    if (!map || !map.isStyleLoaded?.()) return;
    try {
      const highwayColor = streetHue === 'gold' ? '#e6a86a' : streetHue === 'violet' ? '#c084fc' : '#f0b36b';
      const roadColorExpr: any = [
        'match',
        ['coalesce', ['get', 'pmap:kind'], ['get', 'kind'], ''],
        ['highway', 'motorway', 'trunk'], highwayColor,
        ['major_road', 'primary'], '#b8d9f2',
        ['medium_road', 'secondary', 'tertiary'], '#7eb0d8',
        '#4776a3',
      ];
      if (map.getLayer('roads')) {
        map.setPaintProperty('roads', 'line-color', layerHighlight === 'roads' ? '#e2f1fc' : roadColorExpr);
        map.setPaintProperty('roads', 'line-opacity', layerHighlight === 'all' || layerHighlight === 'roads' ? 0.88 : 0.18);
      }
      if (map.getLayer('water')) {
        map.setPaintProperty('water', 'fill-color', layerHighlight === 'water' ? '#4fa3d9' : '#2f6590');
      }
      if (map.getLayer('landuse')) {
        map.setPaintProperty('landuse', 'fill-color', layerHighlight === 'woods' ? '#1e5c4a' : '#0f283d');
        map.setPaintProperty('landuse', 'fill-opacity', layerHighlight === 'woods' ? 0.8 : 0.5);
      }
      if (map.getLayer('countries-line')) map.setPaintProperty('countries-line', 'line-color', '#2d5a82');

      const jSrc = map.getSource('mazzaroth-journey-src');
      if (jSrc) {
        const rawCoords: [number, number][] = activeJourney ? activeJourney.stops.map((s) => [s.lon, s.lat]) : directorPts;
        const coords = activeJourney ? buildCurvedRoute(rawCoords) : rawCoords;
        jSrc.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords.length >= 2 ? coords : [] }, properties: {} });
      }
      const bSrc = map.getSource('mazzaroth-breadcrumbs-src');
      if (bSrc) {
        bSrc.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: breadcrumbs.length >= 2 ? breadcrumbs.map((b) => [b.lon, b.lat]) : [] }, properties: {} });
      }
      const mSrc = map.getSource('mazzaroth-measure-src');
      if (mSrc) {
        const feats: any[] = [];
        if (measurePts.length >= 2) {
          feats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: measurePts }, properties: {} });
        }
        if (measurePts.length >= 3) {
          feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[...measurePts, measurePts[0]]] }, properties: {} });
        }
        mSrc.setData({ type: 'FeatureCollection', features: feats });
      }

      // Sync draggable numbered Director waypoints + active Journey stop pins + labeled Field Pin markers
      dynamicMarkersRef.current.forEach((mk) => mk.remove?.());
      dynamicMarkersRef.current = [];
      if (ml && typeof ml.Marker === 'function') {
        if (activeJourney) {
          const curZoom = map.getZoom?.() ?? 6;
          activeJourney.stops.forEach((stop, idx) => {
            const isActive = idx === journeyStopIdx;
            const showLabel = isActive || curZoom >= 8.0 || activeJourney.stops.length <= 6;
            const accent = isActive ? '#4ECDC4' : isCream ? '#9E5B14' : '#F0CC66';
            const num = String(idx + 1).padStart(2, '0');
            const shortName = stop.name.replace(/\s*\([^)]*\)/g, '').trim().slice(0, 18).toUpperCase();
            const el = document.createElement('button');
            el.type = 'button';
            el.title = `${idx + 1}. ${stop.name} (${stop.ref})`;
            el.style.cssText = `background:transparent;border:none;padding:0;cursor:pointer;display:flex;align-items:center;transform:translate(-5px,-50%);z-index:${isActive ? 60 : 20};`;
            if (!showLabel) {
              el.innerHTML = `<span style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:9999px;background:${isCream ? '#EFE1C6' : '#07111e'};border:1.5px solid ${accent};color:${accent};font:700 8px ui-monospace,monospace;box-shadow:0 2px 6px rgba(0,0,0,0.5)">${idx + 1}</span>`;
            } else {
              const bg = isActive
                ? (isCream ? 'rgba(239,225,198,0.96)' : 'rgba(7,17,30,0.95)')
                : (isCream ? 'rgba(239,225,198,0.88)' : 'rgba(7,17,30,0.85)');
              const txt = isCream ? '#221C16' : '#F2ECE1';
              el.innerHTML = `<span style="display:inline-flex;align-items:center;gap:5px;background:${bg};border:1.5px solid ${accent};color:${accent};padding:3px 7px;font:700 ${isActive ? 11.5 : 10}px ui-monospace,monospace;letter-spacing:0.05em;white-space:nowrap;box-shadow:${isActive ? '0 0 16px rgba(78,205,196,0.55)' : '0 2px 8px rgba(0,0,0,0.6)'}"><span style="display:inline-block;width:7px;height:7px;border-radius:9999px;background:${accent};flex-shrink:0"></span><span>${num}</span><span style="color:${txt}">${shortName}</span></span>`;
            }
            el.onclick = (ev) => {
              ev.stopPropagation();
              playClick();
              setJourneyStopIdx(idx);
              setStoryCollapsed(false);
            };
            dynamicMarkersRef.current.push(new ml.Marker({ element: el, anchor: 'left' }).setLngLat([stop.lon, stop.lat]).addTo(map));
          });
        }
        directorPts.forEach(([lon, lat], idx) => {
          const el = document.createElement('div');
          el.style.cssText = 'width:20px;height:20px;border-radius:9999px;background:#4ECDC4;color:#141218;font:700 10px monospace;display:flex;align-items:center;justify-content:center;border:2px solid #141218;cursor:grab;';
          el.textContent = String(idx + 1);
          el.onclick = (ev) => {
            ev.stopPropagation();
            setActiveWpIdx(idx);
          };
          const mk = new ml.Marker({ element: el, draggable: true }).setLngLat([lon, lat]).addTo(map);
          mk.on('dragend', () => {
            const p = mk.getLngLat();
            setDirectorPts((prev) => prev.map((pt, i) => (i === idx ? [Number(p.lng.toFixed(4)), Number(p.lat.toFixed(4))] : pt)));
          });
          dynamicMarkersRef.current.push(mk);
        });
        if (userPos) {
          const uEl = document.createElement('div');
          uEl.style.cssText = 'width:14px;height:14px;border-radius:9999px;background:#38bdf8;border:3px solid #ffffff;box-shadow:0 0 14px #38bdf8;';
          uEl.title = 'You are here';
          dynamicMarkersRef.current.push(new ml.Marker({ element: uEl }).setLngLat([userPos.lon, userPos.lat]).addTo(map));
        }
        teamBeacons.forEach((tb) => {
          const tEl = document.createElement('div');
          tEl.style.cssText = 'padding:1px 5px;background:#0f172a;color:#38bdf8;border:1px solid #38bdf8;font:700 9px monospace;white-space:nowrap;';
          tEl.textContent = `TEAM: ${tb.name}`;
          dynamicMarkersRef.current.push(new ml.Marker({ element: tEl }).setLngLat([tb.lon, tb.lat]).addTo(map));
        });
        fieldPins.filter((fp) => pinFilter === 'ALL' || fp.tag === pinFilter).forEach((fp) => {
          const pinColor = fp.tag === 'CAMP' ? '#F0CC66' : fp.tag === 'WATER' ? '#38bdf8' : fp.tag === 'LOOKOUT' ? '#4ade80' : '#c084fc';
          const el = document.createElement('button');
          el.type = 'button';
          el.style.cssText = 'display:flex;flex-direction:column;align-items:center;border:none;background:transparent;cursor:pointer;padding:0;transform:translateY(-16px);';
          el.innerHTML = `<svg viewBox="0 0 24 30" width="22" height="28"><path d="M12 1C6.5 1 2 5.5 2 11c0 7.5 10 18 10 18s10-10.5 10-18C22 5.5 17.5 1 12 1z" fill="${pinColor}" stroke="#141218" stroke-width="2"/><circle cx="12" cy="11" r="4" fill="#141218"/></svg><span style="margin-top:1px;padding:1px 5px;background:#141218;color:${pinColor};border:1px solid ${pinColor};font:700 9px monospace;white-space:nowrap;">${fp.name}</span>`;
          el.onclick = (ev) => {
            ev.stopPropagation();
            setInspectFeature({ name: fp.name, kind: `Saved ${fp.tag}`, lat: fp.lat, lon: fp.lon });
            map.flyTo?.({ center: [fp.lon, fp.lat], zoom: Math.max(map.getZoom?.() || 5, 10), duration: 700 });
          };
          const mk = new ml.Marker({ element: el }).setLngLat([fp.lon, fp.lat]).addTo(map);
          dynamicMarkersRef.current.push(mk);
        });
      }
      const cSrc = map.getSource('mazzaroth-celestial-src');
      if (cSrc) {
        const feats: any[] = [];
        const rayEnd = (azDeg: number) => {
          const r = (azDeg * Math.PI) / 180;
          return [selectedPlace.lon + Math.sin(r) * 1.4, selectedPlace.lat + Math.cos(r) * 1.4];
        };
        if (showCelestialRays && skyAz.sunAz !== null) {
          feats.push({ type: 'Feature', properties: { body: 'sun' }, geometry: { type: 'LineString', coordinates: [[selectedPlace.lon, selectedPlace.lat], rayEnd(skyAz.sunAz)] } });
        }
        if (showCelestialRays && skyAz.moonAz !== null) {
          feats.push({ type: 'Feature', properties: { body: 'moon' }, geometry: { type: 'LineString', coordinates: [[selectedPlace.lon, selectedPlace.lat], rayEnd(skyAz.moonAz)] } });
        }
        cSrc.setData({ type: 'FeatureCollection', features: feats });
      }
    } catch {}
  }, [streetHue, directorPts, activeJourney, journeyStopIdx, breadcrumbs, showCelestialRays, skyAz, selectedPlace, measurePts, fieldPins, pinFilter, layerHighlight, userPos, teamBeacons, mapReadyNonce]);

  // Persist active trip metrics for 03 · Ledger Pantry ration calculator
  useEffect(() => {
    try {
      const days = Math.max(1, Math.ceil(Number(hikeHours || 0) / 8));
      localStorage.setItem('mazzaroth_active_trip', JSON.stringify({ distanceKm, hikeHours, days, label: selectedPlace.name }));
    } catch {}
  }, [distanceKm, hikeHours, selectedPlace.name]);

  const [bottomMenu, setBottomMenu] = useState<'none' | 'tools' | 'pins'>('none');
  const [silvaeFilter, setSilvaeFilter] = useState<'ALL' | 'FIRST-AID' | 'EDIBLE' | 'UTILITY' | 'CAUTION'>('ALL');
  const [pinClickMode, setPinClickMode] = useState(false);
  const pinClickModeRef = useRef(false);
  pinClickModeRef.current = pinClickMode;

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

      {/* Top-Left Architectural Floating Search Bar */}
      <div className="absolute top-4 left-4 w-72 sm:w-80 space-y-1.5 z-10">
        <div className={`relative flex items-center border px-3 h-10 shadow-xl ${
          isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/60 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
        }`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          <input
            type="text"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchOpen(false);
              if (e.key === 'Enter' && filteredPlaces.length > 0) {
                const hit = filteredPlaces[0];
                setSelectedPlace(hit);
                setQuery(hit.name);
                setSearchOpen(false);
                if (mapInstanceRef.current && typeof mapInstanceRef.current.flyTo === 'function') {
                  mapInstanceRef.current.flyTo({ center: [hit.lon, hit.lat], zoom: hit.kind === 'country' ? 6.5 : 14.2, essential: true });
                }
              }
            }}
            onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
            placeholder={tr('mapsSearch')}
            className={`flex-1 bg-transparent text-xs focus:outline-none ${
              isCream ? 'text-[#221C16] placeholder-[#221C16]/45' : 'text-[#F2ECE1] placeholder-[#F2ECE1]/45'
            }`}
          />
          {searchOpen && (
            <button onClick={() => setSearchOpen(false)} className="px-1.5 text-[0.55rem] opacity-60 hover:opacity-100" title="Close search">✕</button>
          )}
          <button
            onClick={() => setOfflineOnly(!offlineOnly)}
            className={`px-2 py-0.5 font-mono text-[0.55rem] uppercase border transition-colors ${
              offlineOnly
                ? isCream
                  ? 'border-[#2F6F4E]/60 bg-[#2F6F4E]/15 text-[#2F6F4E] font-bold'
                  : 'border-[#6FE0A4]/60 bg-[#6FE0A4] text-[#141218] font-bold'
                : isCream
                  ? 'border-[#2B241C]/40 text-[#221C16]/70'
                  : 'border-[#EBE4D6]/25 text-[#F2ECE1]/70'
            }`}
          >
            {offlineOnly ? tr('offline') : 'ONLINE'}
          </button>
        </div>

        {searchOpen && <div className={`border divide-y max-h-56 overflow-y-auto ${
          isCream
            ? 'bg-[#EFE1C6]/95 border-[#2B241C]/50 divide-[#2B241C]/20 text-[#221C16]'
            : 'bg-[#18161E]/95 border-[#EBE4D6]/25 divide-[#EBE4D6]/15 text-[#F2ECE1]'
        }`}>
          {filteredPlaces.length === 0 ? (
            <div className="px-3 py-3 text-[11px] font-mono opacity-65">
              No matching offline country or street-pack city.
            </div>
          ) : (
            filteredPlaces.map((pl) => (
              <div
                key={pl.id}
                className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors ${
                  isCream ? 'hover:bg-[#E4D1AD]' : 'hover:bg-[#22202B]'
                }`}
              >
                <button
                  onClick={() => { focusPlace(pl, false); setSearchOpen(false); }}
                  className="text-left flex-1 min-w-0 truncate"
                >
                  <strong className="font-semibold">{pl.name}</strong>{' '}
                  <span className="opacity-65">· {pl.country}</span>
                  <span className="ml-1.5 font-mono text-[9px] opacity-50">
                    {Math.round(haversineKm(selectedPlace.lat, selectedPlace.lon, pl.lat, pl.lon))}km
                  </span>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`px-1.5 py-0.5 border font-mono text-[9px] uppercase ${
                    pl.kind === 'city'
                      ? isCream ? 'border-[#2F6F4E]/45 bg-[#2F6F4E]/15 text-[#2F6F4E]' : 'border-[#6FE0A4]/40 bg-[#6FE0A4]/15 text-[#6FE0A4]'
                      : isCream ? 'border-[#2B241C]/35 bg-[#EAD9B7] text-[#221C16]' : 'border-[#80C6F2]/40 bg-[#80C6F2]/15 text-[#80C6F2]'
                  }`}>
                    {pl.pack ? pl.pack : pl.kind}
                  </span>
                  <button
                    onClick={() => focusPlace(pl, true)}
                    title="Add as route stop"
                    className={`px-1.5 py-0.5 border font-mono text-[0.55rem] transition-colors ${
                      isCream
                        ? 'border-[#2B241C]/45 bg-[#F3E5C8] text-[#221C16] hover:bg-[#D7C094]'
                        : 'border-[#EBE4D6]/25 hover:border-[#F0CC66] text-[#F0CC66]'
                    }`}
                  >
                    +PIN
                  </button>
                </div>
              </div>
            ))
          )}
        </div>}
      </div>

      {/* Top-Right Mode & Offline Downloads Switcher */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2 z-10">
        <div className={`relative flex items-center gap-1 border p-1 ${
          isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/60 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
        }`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          <button
            onClick={() => {
              playClick();
              setOfflineOnly(true);
              setShowBibleAtlas(false);
              setActiveJourneyId('');
              setPlayingJourney(false);
            }}
            className={`px-3 py-1 font-mono text-[10.5px] font-bold uppercase transition-colors ${
              offlineOnly && !showBibleAtlas
                ? isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#F0CC66] text-[#141218]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            OFFLINE
          </button>
          <button
            onClick={() => {
              playClick();
              setOfflineOnly(false);
              setShowBibleAtlas(false);
              setActiveJourneyId('');
              setPlayingJourney(false);
            }}
            className={`px-3 py-1 font-mono text-[10.5px] font-bold uppercase transition-colors ${
              !offlineOnly && !showBibleAtlas
                ? isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#4ECDC4] text-[#141218]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            ONLINE
          </button>
          <button
            onClick={() => {
              playClick();
              setShowBibleAtlas(true);
              setLandmarkCardOpen(true);
            }}
            className={`px-3 py-1 font-mono text-[10.5px] font-bold uppercase transition-colors ${
              showBibleAtlas
                ? isCream ? 'bg-[#D7C094] text-[#221C16]' : 'bg-[#C4ACF5] text-[#141218]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            BIBLE
          </button>
          <button
            onClick={() => setShowDownloads(!showDownloads)}
            className={`px-2.5 py-1 border font-mono text-[10.5px] uppercase font-bold transition-colors ${
              isCream
                ? 'border-[#2F6F4E]/55 bg-[#2F6F4E]/15 text-[#2F6F4E] hover:bg-[#2F6F4E]/25'
                : 'border-[#6FE0A4]/50 text-[#6FE0A4] hover:bg-[#6FE0A4]/15'
            }`}
          >
            {tr('packs')} ({packs.filter((p) => p.downloaded).length})
          </button>
        </div>

        {/* Hardware-Friendly Navigation Controls: Zoom +/-, Compass N, 2D/3D Pitch, Scale Bar & God's-Eye HUD */}
        <div className="flex items-center gap-1.5 font-mono text-[0.58rem]">
          <div className={`flex items-center border ${
            isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/60 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
          }`}>
            <button onClick={() => mapInstanceRef.current?.zoomIn?.({ duration: 250 })} title="Zoom In" className="px-2 py-1 hover:text-[#F0CC66] font-bold">+</button>
            <button onClick={() => mapInstanceRef.current?.zoomOut?.({ duration: 250 })} title="Zoom Out" className="px-2 py-1 border-x border-current/20 hover:text-[#F0CC66] font-bold">−</button>
            <button onClick={() => mapInstanceRef.current?.easeTo?.({ bearing: 0, pitch: 0, duration: 400 })} title="Reset North-Up" className="px-2 py-1 border-r border-current/20 hover:text-[#4ECDC4]">
              N {hudTelemetry.bearing}°
            </button>
            <button
              onClick={() => mapInstanceRef.current?.easeTo?.({ pitch: hudTelemetry.pitch > 15 ? 0 : 48, duration: 450 })}
              title="Toggle 2D / 3D Terrain Tilt"
              className={`px-2 py-1 border-r border-current/20 font-bold ${hudTelemetry.pitch > 15 ? 'text-[#4ECDC4]' : ''}`}
            >
              {hudTelemetry.pitch > 15 ? '3D' : '2D'}
            </button>
            <button
              onClick={() => {
                navigator.geolocation?.getCurrentPosition?.(
                  (pos) => {
                    const u = { lat: Number(pos.coords.latitude.toFixed(5)), lon: Number(pos.coords.longitude.toFixed(5)) };
                    setUserPos(u);
                    setSelectedPlace({ id: 'me', name: 'My Location', country: 'GPS', lat: u.lat, lon: u.lon, kind: 'city' });
                    mapInstanceRef.current?.flyTo?.({ center: [u.lon, u.lat], zoom: 13.5, duration: 900 });
                  },
                  () => setHermesToast('GPS unavailable — check browser location permission.')
                );
              }}
              title="Center on My Location"
              className="px-2 py-1 border-r border-current/20 hover:text-[#38bdf8] font-bold"
            >
              ⌖
            </button>
            <button
              onClick={() => setMapPalette((p) => (p === 'dark' ? 'daylight' : p === 'daylight' ? 'satellite' : 'dark'))}
              title="Switch Map Style (Dark / Daylight / Satellite)"
              className="px-2 py-1 hover:text-[#F0CC66] uppercase"
            >
              {mapPalette === 'dark' ? 'DARK' : mapPalette === 'daylight' ? 'DAY' : 'SAT'}
            </button>
          </div>
          {(() => {
            const kmBar = Math.max(0.2, Math.round((40075 * Math.cos((hudTelemetry.lat * Math.PI) / 180)) / (2 ** hudTelemetry.zoom * 8) * 10) / 10);
            return (
              <div className={`px-2 py-1 border flex items-center gap-1.5 ${
                isCream ? 'bg-[#EFE1C6]/90 border-[#2B241C]/50 text-[#221C16]' : 'bg-[#18161E]/90 border-[#EBE4D6]/25 text-[#F2ECE1]'
              }`}>
                <span className="inline-block w-8 h-1 border-x border-b border-current" />
                <span>{kmBar >= 1 ? `${Math.round(kmBar)}km` : `${Math.round(kmBar * 1000)}m`}</span>
              </div>
            );
          })()}
        </div>

        {(() => {
          const hasRegionalHere = activePmtiles !== 'world.pmtiles' || packs.some((p) => p.downloaded && p.id !== 'world' && hudTelemetry.zoom >= 6 && Math.abs(p.centerLat - hudTelemetry.lat) < 12 && Math.abs(p.centerLon - hudTelemetry.lon) < 12);
          return (
            <div className={`px-2 py-0.5 border font-mono text-[0.52rem] tracking-wider flex items-center gap-1.5 ${
              isCream ? 'bg-[#EFE1C6]/85 border-[#2B241C]/40 text-[#221C16]' : 'bg-[#141218]/85 border-[#EBE4D6]/20 text-[#F2ECE1]/80'
            }`}>
              <span>{hudTelemetry.lat.toFixed(3)}°, {hudTelemetry.lon.toFixed(3)}° · Z{hudTelemetry.zoom}</span>
              <span className="opacity-45">·</span>
              <span className={!offlineOnly ? 'text-[#4ECDC4]' : hasRegionalHere ? 'text-[#6FE0A4]' : 'text-[#F0CC66]'}>
                {showBibleAtlas ? 'BIBLE ATLAS' : !offlineOnly ? 'ONLINE TILES' : hasRegionalHere ? 'DETAILED PACK' : 'WORLD OVERVIEW'}
              </span>
            </div>
          );
        })()}

        {/* 1-Click Viewport Region Download Pill */}
        {(() => {
          if (hudTelemetry.zoom < 4.5) return null;
          const avail = packs.find((pk) => !pk.downloaded && pk.id !== 'world' && Math.abs(pk.centerLat - hudTelemetry.lat) < 12 && Math.abs(pk.centerLon - hudTelemetry.lon) < 12);
          if (!avail) return null;
          const isDl = dlSpinId === avail.id || (avail.progress > 0 && avail.progress < 100);
          return (
            <button
              onClick={() => {
                playClick();
                if (isDl) return;
                setDlSpinId(avail.id);
                downloadPack(avail.id);
                window.setTimeout(() => setDlSpinId((cur) => (cur === avail.id ? null : cur)), 15000);
              }}
              className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#4ECDC4]/75 bg-[#141218]/92 text-[#4ECDC4] font-mono text-xs font-bold uppercase hover:bg-[#4ECDC4] hover:text-[#141218] transition-colors"
            >
              {isDl ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
                    <path d="M21 12a9 9 0 0 0-9-9" />
                  </svg>
                  <span>{avail.progress > 0 ? `Downloading ${avail.progress}%` : 'Downloading…'}</span>
                </>
              ) : (
                <span>↓ Download Map</span>
              )}
            </button>
          );
        })()}

        {/* Slim 3-Icon Vertical Floating Map Toolbar (Custom Vector SVGs) */}
        <div className={`flex flex-col border font-mono text-xs shadow-lg ${
          isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/60 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
        }`}>
          <button
            onClick={() => { playClick(); setPinClickMode((p) => !p); setDirectorMode(false); setMeasureMode(false); }}
            title="Drop Pin on Map"
            className={`w-8 h-8 flex items-center justify-center border-b border-current/20 ${pinClickMode ? 'bg-[#4ECDC4] text-[#141218]' : 'hover:text-[#4ECDC4]'}`}
          >
            <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M8 14s4.5-4.4 4.5-7.8a4.5 4.5 0 1 0-9 0C3.5 9.6 8 14 8 14z" />
              <circle cx="8" cy="6.2" r="1.5" />
            </svg>
          </button>
          <button
            onClick={() => { playClick(); setDirectorMode((d) => !d); setPinClickMode(false); setMeasureMode(false); }}
            title="Draw Route on Map"
            className={`w-8 h-8 flex items-center justify-center border-b border-current/20 ${directorMode ? 'bg-[#F0CC66] text-[#141218]' : 'hover:text-[#F0CC66]'}`}
          >
            <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="3.5" cy="12.5" r="1.5" />
              <circle cx="12.5" cy="3.5" r="1.5" />
              <path d="M4.8 11.2 8 8l2 2 1.2-5.2" />
            </svg>
          </button>
          <button
            onClick={() => { playClick(); setMeasureMode((m) => !m); setPinClickMode(false); setDirectorMode(false); }}
            title="Measure Distance / Area"
            className={`w-8 h-8 flex items-center justify-center ${measureMode ? 'bg-[#f59e0b] text-[#141218]' : 'hover:text-[#f59e0b]'}`}
          >
            <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M2 11.5 11.5 2l2.5 2.5L4.5 14 2 11.5z" />
              <path d="M5.5 8l1.2 1.2M7.8 5.7l1.2 1.2M10 3.5l1.2 1.2" />
            </svg>
          </button>
        </div>

        {showDownloads && (() => {
          const totalMb = Math.max(1, packs.filter((p) => p.downloaded).reduce((acc, p) => acc + p.sizeMb, 0));
          const pq = packQuery.trim().toLowerCase();
          const visiblePacks = packs.filter((pk) => !pq || pk.name.toLowerCase().includes(pq) || pk.id.toLowerCase().includes(pq));
          return (
            <div className={`relative w-80 max-h-[65vh] overflow-y-auto border p-3 space-y-2 shadow-2xl ${
              isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/60 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
            }`}>
              <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
              <div className="flex items-center justify-between font-mono text-[0.6rem] uppercase font-bold">
                <span className={isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}>OFFLINE REGIONAL MAP PACKS</span>
                <span className="opacity-65">{(totalMb / 1024).toFixed(2)} GB USED</span>
              </div>
              <input
                type="text"
                value={packQuery}
                onChange={(e) => setPackQuery(e.target.value)}
                placeholder="Filter country / region pack..."
                className="w-full px-2 py-1 border border-current/25 bg-transparent font-mono text-[0.6rem] focus:outline-none focus:border-[#F0CC66]"
              />
              <button
                onClick={async () => {
                  const b = mapInstanceRef.current?.getBounds?.();
                  if (!b) return;
                  const bbox = `${b.getWest().toFixed(2)},${b.getSouth().toFixed(2)},${b.getEast().toFixed(2)},${b.getNorth().toFixed(2)}`;
                  const name = `view-${Math.round(hudTelemetry.lat)}-${Math.round(hudTelemetry.lon)}`;
                  setPackError(null);
                  try {
                    await api.startMapFetch(bbox, name, 13);
                    setPacks((prev) => [{ id: name, name: `Custom View (${name}.pmtiles)`, sizeMb: 45, downloaded: false, progress: 25, centerLat: hudTelemetry.lat, centerLon: hudTelemetry.lon }, ...prev]);
                  } catch (e: any) {
                    setPackError(e?.message || 'Connect online to fetch current viewport.');
                  }
                }}
                className="w-full py-1 border border-[#4ECDC4]/60 text-[#4ECDC4] hover:bg-[#4ECDC4]/15 font-mono text-[0.58rem] font-bold uppercase"
              >
                ⌖ FETCH CURRENT VIEWPORT
              </button>
              {packError && <div className="text-[0.55rem] font-mono text-rose-400">{packError}</div>}
              {visiblePacks.map((pk) => {
                const pct = pk.downloaded ? Math.max(4, Math.min(100, Math.round((pk.sizeMb / totalMb) * 100))) : pk.progress;
                return (
                  <div key={pk.id} className={`p-2 border space-y-1.5 ${
                    isCream ? 'border-[#2B241C]/35 bg-[#F3E5C8]' : 'border-[#EBE4D6]/20 bg-[#141218]'
                  }`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{pk.name}</div>
                        <div className="font-mono text-[0.55rem] opacity-65">{pk.sizeMb} MB</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {pk.downloaded ? (
                          <>
                            <button
                              onClick={() => {
                                const fname = pk.name.includes('.pmtiles') ? `${pk.id}.pmtiles` : 'world.pmtiles';
                                setActivePmtiles(fname);
                                if (fname !== 'world.pmtiles') setMapMode('streets');
                                mapInstanceRef.current?.flyTo?.({ center: [pk.centerLon, pk.centerLat], zoom: fname === 'world.pmtiles' ? 2.2 : 8.5, duration: 900 });
                              }}
                              className={`px-2 py-1 border font-mono text-[0.58rem] font-bold uppercase transition-colors ${
                                isCream
                                  ? 'border-[#2F6F4E]/60 text-[#2F6F4E] hover:bg-[#2F6F4E] hover:text-[#EFE1C6]'
                                  : 'border-[#6FE0A4] text-[#6FE0A4] hover:bg-[#6FE0A4] hover:text-[#141218]'
                              }`}
                            >
                              OPEN
                            </button>
                            {pk.id !== 'world' && (
                              <button
                                onClick={() => deletePack(pk.id)}
                                title="Delete offline pack"
                                className="px-1.5 py-1 border border-rose-400/40 text-rose-400 font-mono text-[0.58rem] hover:bg-rose-400/15"
                              >
                                ✕
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            onClick={() => downloadPack(pk.id)}
                            disabled={pk.progress > 0 && pk.progress < 100}
                            className={`px-2 py-1 border font-mono text-[0.58rem] font-bold uppercase transition-colors disabled:opacity-60 ${
                              isCream
                                ? 'border-[#2B241C]/60 bg-[#D7C094] text-[#221C16] hover:bg-[#CBB181]'
                                : 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                            }`}
                          >
                            {pk.progress > 0 && pk.progress < 100 ? `${pk.progress}%` : 'FETCH'}
                          </button>
                        )}
                      </div>
                    </div>
                    {(pk.downloaded || pk.progress > 0) && (
                      <div className={`h-1 w-full overflow-hidden ${isCream ? 'bg-[#2B241C]/15' : 'bg-[#EBE4D6]/15'}`}>
                        <div className={`h-full ${pk.downloaded ? (isCream ? 'bg-[#2F6F4E]' : 'bg-[#6FE0A4]') : 'bg-[#F0CC66]'}`} style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Unified Left Place Sheet (with Photo/Note Pin & Pharos Sync) */}
      {inspectFeature && (() => {
        const homePin = fieldPins[0];
        const distHomeKm = homePin ? haversineKm(homePin.lat, homePin.lon, inspectFeature.lat, inspectFeature.lon).toFixed(1) : null;
        const matchedPin = fieldPins.find((f) => Math.abs(f.lat - inspectFeature.lat) < 0.005 && Math.abs(f.lon - inspectFeature.lon) < 0.005);
        return (
          <div className={`absolute top-20 left-4 z-20 border p-3 shadow-2xl w-72 sm:w-80 space-y-2 font-mono text-[10.5px] ${
            isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/65 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/35 text-[#F2ECE1]'
          }`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold text-xs text-[#F0CC66]">{inspectFeature.name}</div>
                <div className="opacity-70 uppercase text-[9.5px]">{inspectFeature.kind} · {inspectFeature.lat.toFixed(4)}°, {inspectFeature.lon.toFixed(4)}°</div>
              </div>
              <button onClick={() => setInspectFeature(null)} className="px-1.5 border border-current/25">✕</button>
            </div>
            <div className="text-[9.5px] opacity-80 flex flex-wrap gap-2 border-y border-current/15 py-1.5">
              <span>BARO: {pressureHpa} hPa</span>
              {distHomeKm && <span>HOME PIN: {distHomeKm} km</span>}
            </div>
            {matchedPin?.photo && (
              <img src={matchedPin.photo} alt={matchedPin.name} className="w-full h-24 object-cover border border-current/20" />
            )}
            {matchedPin?.note && (
              <div className="text-[10px] opacity-85 bg-black/20 p-1.5 border border-current/15">{matchedPin.note}</div>
            )}
            {matchedPin && (
              <div className="flex items-center gap-1.5">
                <label className="px-2 py-0.5 border border-[#4ECDC4]/50 text-[#4ECDC4] text-[9.5px] uppercase cursor-pointer">
                  + PHOTO
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const dataUrl = String(reader.result || '');
                        const next = fieldPins.map((x) => (x.id === matchedPin.id ? { ...x, photo: dataUrl } : x));
                        setFieldPins(next);
                        try { localStorage.setItem('mazzaroth_field_pins', JSON.stringify(next)); } catch {}
                      };
                      reader.readAsDataURL(f);
                    }}
                  />
                </label>
                <button
                  onClick={() => {
                    const txt = window.prompt('Pin field note:', matchedPin.note || '');
                    if (txt === null) return;
                    const next = fieldPins.map((x) => (x.id === matchedPin.id ? { ...x, note: txt } : x));
                    setFieldPins(next);
                    try { localStorage.setItem('mazzaroth_field_pins', JSON.stringify(next)); } catch {}
                  }}
                  className="px-2 py-0.5 border border-current/30 text-[9.5px] uppercase"
                >
                  + NOTE
                </button>
                <button
                  onClick={() => {
                    fetch('/api/notes', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        title: `Orbis Pin: ${matchedPin.name}`,
                        body: `${matchedPin.tag} (${matchedPin.lat}, ${matchedPin.lon})\n${matchedPin.note || ''}`,
                        tags: ['orbis', 'field'],
                      }),
                    }).catch(() => {});
                    setHermesToast(`Synced "${matchedPin.name}" to Pharos Logbook.`);
                  }}
                  className="px-2 py-0.5 border border-[#34D399]/60 text-[#34D399] text-[9.5px] uppercase"
                >
                  SYNC PHAROS
                </button>
              </div>
            )}
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => {
                  focusPlace({ id: `ins-${Date.now()}`, name: inspectFeature.name, country: inspectFeature.kind, lat: inspectFeature.lat, lon: inspectFeature.lon, kind: 'city' }, true);
                  setInspectFeature(null);
                }}
                className="px-2 py-0.5 border border-[#4ECDC4]/50 text-[#4ECDC4] uppercase"
              >
                + ROUTE STOP
              </button>
              <button
                onClick={() => {
                  setPendingPin({ lat: inspectFeature.lat, lon: inspectFeature.lon, name: inspectFeature.name, tag: 'CAMP' });
                  setInspectFeature(null);
                }}
                className="px-2 py-0.5 border border-[#F0CC66]/50 text-[#F0CC66] uppercase"
              >
                + SAVE PIN
              </button>
              <button
                onClick={() => sendToHermes(inspectFeature.lat, inspectFeature.lon, 'INFO', inspectFeature.name)}
                className="px-2 py-0.5 border border-rose-400/50 text-rose-300 uppercase"
              >
                HERMES TX
              </button>
            </div>
          </div>
        );
      })()}

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          style={{ left: Math.min(contextMenu.x, window.innerWidth - 190), top: Math.min(contextMenu.y, window.innerHeight - 160) }}
          className={`absolute z-30 w-44 border shadow-2xl font-mono text-[10.5px] py-1 ${
            isCream ? 'bg-[#EFE1C6] border-[#2B241C] text-[#221C16]' : 'bg-[#18161E] border-[#EBE4D6]/40 text-[#F2ECE1]'
          }`}
        >
          <button
            onClick={() => {
              setPendingPin({ lat: contextMenu.lat, lon: contextMenu.lon, name: `${contextMenu.lat.toFixed(2)}, ${contextMenu.lon.toFixed(2)}`, tag: 'CAMP' });
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-[#4ECDC4]/20 flex items-center gap-2"
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 14s4.5-4.4 4.5-7.8a4.5 4.5 0 1 0-9 0C3.5 9.6 8 14 8 14z" /><circle cx="8" cy="6.2" r="1.4" /></svg>
            <span>Drop Pin Here</span>
          </button>
          <button
            onClick={() => {
              setMeasureMode(true);
              setMeasurePts((p) => [...p, [contextMenu.lon, contextMenu.lat]]);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-[#f59e0b]/20 flex items-center gap-2"
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 11.5 11.5 2l2.5 2.5L4.5 14 2 11.5z" /></svg>
            <span>Measure From Here</span>
          </button>
          <button
            onClick={() => {
              setDirectorMode(true);
              setDirectorPts((p) => [...p, [contextMenu.lon, contextMenu.lat]]);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-[#F0CC66]/20 flex items-center gap-2"
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="3.5" cy="12.5" r="1.5" /><circle cx="12.5" cy="3.5" r="1.5" /><path d="M4.8 11.2 11.2 4.8" /></svg>
            <span>Route To Here</span>
          </button>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(`${contextMenu.lat}, ${contextMenu.lon}`).catch(() => {});
              setHermesToast(`Copied ${contextMenu.lat}, ${contextMenu.lon}`);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-white/10 flex items-center gap-2"
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="5" y="5" width="8" height="8" /><path d="M3 11V3h8" /></svg>
            <span>Copy Coordinates</span>
          </button>
        </div>
      )}

      {/* Named Pin Inline Prompt */}
      {pendingPin && (
        <div className={`absolute top-24 left-1/2 -translate-x-1/2 z-20 border p-3 shadow-2xl w-72 space-y-2 font-mono text-[0.6rem] ${
          isCream ? 'bg-[#EFE1C6] border-[#2B241C]/65 text-[#221C16]' : 'bg-[#18161E] border-[#EBE4D6]/35 text-[#F2ECE1]'
        }`}>
          <div className="font-bold uppercase text-[#F0CC66]">NAME FIELD PIN</div>
          <input
            type="text"
            value={pendingPin.name}
            onChange={(e) => setPendingPin({ ...pendingPin, name: e.target.value })}
            className="w-full px-2 py-1 border border-current/30 bg-transparent text-xs focus:outline-none focus:border-[#F0CC66]"
          />
          <div className="flex gap-1">
            {(['CAMP', 'WATER', 'LOOKOUT', 'STAR'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setPendingPin({ ...pendingPin, tag: t })}
                className={`flex-1 py-0.5 border text-[0.52rem] ${pendingPin.tag === t ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4] font-bold' : 'border-current/20'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-1.5">
            <button onClick={() => setPendingPin(null)} className="px-2 py-0.5 border border-current/25">CANCEL</button>
            <button
              onClick={() => {
                const newPin = { id: `fp-${Date.now()}`, ...pendingPin };
                setFieldPins((prev) => {
                  const next = [...prev, newPin];
                  try { localStorage.setItem('mazzaroth_field_pins', JSON.stringify(next)); } catch {}
                  return next;
                });
                setPendingPin(null);
              }}
              className="px-2 py-0.5 border border-[#6FE0A4] bg-[#6FE0A4] text-[#141218] font-bold"
            >
              SAVE PIN
            </button>
          </div>
        </div>
      )}

      {activeWpIdx !== null && directorPts[activeWpIdx] && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 border border-[#4ECDC4] bg-[#141218]/95 text-[#F2ECE1] font-mono text-[0.58rem] shadow-xl">
          <span className="text-[#4ECDC4] font-bold">WP #{activeWpIdx + 1}</span>
          <button
            onClick={() => {
              setDirectorPts((prev) => prev.filter((_, i) => i !== activeWpIdx));
              setActiveWpIdx(null);
            }}
            className="px-2 py-0.5 border border-rose-400/50 text-rose-300"
          >
            DELETE PT
          </button>
          {activeWpIdx < directorPts.length - 1 && (
            <button
              onClick={() => {
                setDirectorPts((prev) => {
                  const a = prev[activeWpIdx], b = prev[activeWpIdx + 1];
                  const mid: [number, number] = [Number(((a[0] + b[0]) / 2).toFixed(4)), Number(((a[1] + b[1]) / 2).toFixed(4))];
                  return [...prev.slice(0, activeWpIdx + 1), mid, ...prev.slice(activeWpIdx + 1)];
                });
                setActiveWpIdx(null);
              }}
              className="px-2 py-0.5 border border-[#F0CC66]/50 text-[#F0CC66]"
            >
              + INSERT AFTER
            </button>
          )}
          <button onClick={() => setActiveWpIdx(null)} className="px-1 border border-current/25">✕</button>
        </div>
      )}

      {routeSteps.length > 0 && (
        <div className="absolute bottom-14 left-4 z-20 max-w-xs border border-[#4ECDC4]/50 bg-[#141218]/95 text-[#F2ECE1] p-2.5 font-mono text-[0.55rem] space-y-1 shadow-xl max-h-40 overflow-y-auto">
          <div className="flex items-center justify-between text-[#4ECDC4] font-bold">
            <span>TURN-BY-TURN ({routeSteps.length})</span>
            <button onClick={() => setRouteSteps([])} className="px-1 border border-current/25">✕</button>
          </div>
          {routeSteps.map((s, i) => <div key={i} className="opacity-85 border-b border-current/10 pb-0.5">{i + 1}. {s}</div>)}
        </div>
      )}

      {hermesToast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 border border-[#4ECDC4] bg-[#141218]/95 text-[#4ECDC4] font-mono text-[0.58rem] shadow-xl">
          {hermesToast}
        </div>
      )}

      {/* Minimal Single-Line Bottom Navigation Bar + Popover Drawers */}
      <div className={`absolute bottom-4 left-1/2 -translate-x-1/2 border px-3.5 py-2 flex items-center gap-3 font-mono text-[11px] shadow-xl max-w-[95vw] ${
        isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/65 text-[#221C16]' : 'bg-[#18161E]/95 border-[#EBE4D6]/35 text-[#F2ECE1]'
      }`}>
        <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
        <input
          ref={gpxInputRef}
          type="file"
          accept=".gpx,.geojson,.json"
          onChange={handleImportWaypoints}
          className="hidden"
        />

        {/* Compact Route / Measure Summary */}
        <div className="flex items-center gap-1.5 truncate max-w-[260px]">
          {measurePts.length >= 2 ? (
            <span className="font-bold text-[#f59e0b] truncate">
              MEASURE: {measurePts.reduce((s, p, i) => (i === 0 ? 0 : s + haversineKm(measurePts[i - 1][1], measurePts[i - 1][0], p[1], p[0])), 0).toFixed(2)}km
              {measurePts.length >= 3 ? ` · ${polygonAreaHectares(measurePts).toFixed(1)}ha` : ''}
            </span>
          ) : pins.length === 0 && directorPts.length === 0 ? (
            <span className="opacity-75 truncate">Tap map to inspect · Search or TOOLS → DRAW</span>
          ) : (
            <>
              <span className={`font-bold truncate ${isCream ? 'text-[#9E5B14]' : 'text-[#F0CC66]'}`}>
                {directorPts.length >= 2 ? `Route (${directorPts.length} pts)` : pins.map((p) => p.name).join(' → ')}
              </span>
              <span className="opacity-70 shrink-0">· {distanceKm.toLocaleString()}km · {hikeHours}h</span>
            </>
          )}
        </div>

        {showBibleAtlas && (
          <select
            value={activeJourneyId}
            onChange={(e) => {
              playClick();
              const jid = e.target.value;
              setActiveJourneyId(jid);
              setJourneyStopIdx(0);
              setPlayingJourney(false);
              const j = BIBLICAL_JOURNEYS.find((x) => x.id === jid);
              if (j && j.stops[0]) {
                const s0 = j.stops[0];
                setSelectedPlace({ id: `fly-journey-${j.id}`, name: s0.name, country: j.name, lat: s0.lat, lon: s0.lon, kind: 'city' });
                setMapMode('streets');
                mapInstanceRef.current?.flyTo?.({ center: [s0.lon, s0.lat], zoom: 5.8, duration: 900 });
              }
            }}
            className="h-7 px-2 border border-current/30 bg-transparent text-[11px] uppercase shrink-0"
          >
            <option value="" className="bg-[#18161E]">Journey: Off</option>
            {BIBLICAL_JOURNEYS.map((j) => (
              <option key={j.id} value={j.id} className="bg-[#18161E]">{j.name.replace(/\s*\([^)]*\)/g, '').trim()}</option>
            ))}
          </select>
        )}

        {/* Popover Toggle: TOOLS */}
        <button
          onClick={() => { playClick(); setBottomMenu((m) => (m === 'tools' ? 'none' : 'tools')); }}
          className={`px-2.5 py-1 border text-[11px] font-bold uppercase shrink-0 ${
            bottomMenu === 'tools' ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]' : 'border-current/30 opacity-85 hover:opacity-100'
          }`}
        >
          TOOLS ▾
        </button>

        {/* Popover Toggle: PINS */}
        <button
          onClick={() => { playClick(); setBottomMenu((m) => (m === 'pins' ? 'none' : 'pins')); }}
          className={`px-2.5 py-1 border text-[11px] font-bold uppercase shrink-0 ${
            bottomMenu === 'pins' ? 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218]' : 'border-current/30 opacity-85 hover:opacity-100'
          }`}
        >
          PINS ({fieldPins.length}) ▾
        </button>

        <button
          onClick={() => { playClick(); setSosOpen(true); }}
          className="px-2.5 py-1 bg-[#dc2626] text-white text-[11px] font-bold uppercase hover:bg-[#b91c1c] shrink-0"
        >
          SOS
        </button>

        {/* TOOLS Popover */}
        {bottomMenu === 'tools' && (() => {
          const now = new Date();
          const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
          const decl = 23.44 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81)) * (Math.PI / 180);
          const latR = (selectedPlace.lat * Math.PI) / 180;
          const cosH = Math.max(-1, Math.min(1, -Math.tan(latR) * Math.tan(decl)));
          const sunsetH = 12 + (Math.acos(cosH) * 180) / Math.PI / 15;
          const finishH = now.getHours() + now.getMinutes() / 60 + Number(hikeHours);
          const fmt = (h: number) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
          const sunsetStr = fmt(sunsetH);
          const elevs = elevationProfile.elevations;
          const minE = Math.min(...elevs, 0), maxE = Math.max(...elevs, 1);
          const sparkPts = elevs.map((e, i) => `${(i / Math.max(1, elevs.length - 1)) * 180},${28 - ((e - minE) / (maxE - minE || 1)) * 24}`).join(' ');
          const lastBc = breadcrumbs[breadcrumbs.length - 1];
          const campDistKm = lastBc && pins[0] ? haversineKm(lastBc.lat, lastBc.lon, pins[0].lat, pins[0].lon).toFixed(2) : null;
          const campBrg = lastBc && pins[0] ? bearingDegBetween(lastBc.lat, lastBc.lon, pins[0].lat, pins[0].lon) : null;
          return (
          <div className={`absolute bottom-11 left-1/2 -translate-x-1/2 w-[min(94vw,560px)] border p-3 shadow-2xl space-y-2.5 ${
            isCream ? 'bg-[#EFE1C6] border-[#2B241C]/65 text-[#221C16]' : 'bg-[#18161E] border-[#EBE4D6]/35 text-[#F2ECE1]'
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[0.58rem]">
              <div className="flex items-center gap-1.5">
                <span>BRG {bearingDeg}° (MAG {declination >= 0 ? '+' : ''}{declination}°) · HIKE {hikeHours}H · CLIMB</span>
                <div className="inline-flex items-center border border-current/25">
                  <button type="button" onClick={() => setClimbMeters((c) => Math.max(0, c - 50))} className="px-1.5 py-0.5 hover:text-[#F0CC66]">-</button>
                  <span className="px-1.5 py-0.5 border-x border-current/20 text-[#F0CC66]">+{climbMeters > 0 ? climbMeters : elevationProfile.climbM}m</span>
                  <button type="button" onClick={() => setClimbMeters((c) => Math.min(9000, c + 50))} className="px-1.5 py-0.5 hover:text-[#F0CC66]">+</button>
                </div>
              </div>
              {finishH > sunsetH
                ? <span className="text-amber-400">⚠ AFTER SUNSET ({sunsetStr})</span>
                : <span className="opacity-70">SUNSET {sunsetStr}</span>}
            </div>

            {/* Elevation Profile Sparkline + Celestial Bearing + GPS Camp Return */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-y border-current/15 py-1.5 text-[0.55rem]">
              {elevs.length >= 2 && (
                <div className="flex items-center gap-2">
                  <svg viewBox="0 0 180 30" className="w-36 h-6 border border-current/15 bg-black/20">
                    <polyline fill="none" stroke="#4ECDC4" strokeWidth="1.6" points={sparkPts} />
                  </svg>
                  <span className="opacity-70">ELEV {minE}–{maxE}m</span>
                </div>
              )}
              <div className="flex items-center gap-2 opacity-85">
                <span>☀ {skyAz.sunAz ?? '--'}°</span>
                <span>☾ {skyAz.moonAz ?? '--'}°</span>
                {campDistKm && <span>· CAMP {campDistKm}km @ {campBrg}°</span>}
              </div>
            </div>

            {/* Multi-Leg Split Stats */}
            {routeLegs.length > 0 && (
              <div className="max-h-20 overflow-y-auto space-y-0.5 text-[0.54rem] opacity-85">
                {routeLegs.map((l, idx) => (
                  <div key={idx} className="flex justify-between gap-2 border-b border-current/10 pb-0.5">
                    <span className="truncate">L{idx + 1}: {l.from} → {l.to}</span>
                    <span className="shrink-0 text-[#F0CC66]">{l.km.toFixed(1)}km · {l.brg}°T / {l.magBrg}°M</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => gpxInputRef.current?.click()} className="px-2 py-1 border border-current/30 text-[0.55rem] uppercase hover:border-[#80C6F2]">
                {tr('importGpx')}
              </button>
              <button onClick={exportGeoJson} className="px-2 py-1 border border-current/30 text-[0.55rem] uppercase hover:border-[#6FE0A4]">
                {tr('exportGeojson')}
              </button>
              <button
                onClick={() => {
                  const gpx = buildGpxString(pins, directorPts, breadcrumbs);
                  const url = URL.createObjectURL(new Blob([gpx], { type: 'application/gpx+xml' }));
                  const a = document.createElement('a'); a.href = url; a.download = `terra-waypoints-${Date.now()}.gpx`; a.click(); URL.revokeObjectURL(url);
                }}
                className="px-2.5 py-1 border border-current/30 text-[10.5px] uppercase hover:border-[#F0CC66]"
              >
                EXPORT .GPX
              </button>
              <button
                onClick={() => { setPinClickMode(true); setDirectorMode(false); setMeasureMode(false); setBottomMenu('none'); }}
                className={`px-2.5 py-1 border text-[10.5px] uppercase ${pinClickMode ? 'border-[#4ECDC4] text-[#4ECDC4] font-bold' : 'border-current/30 hover:border-[#4ECDC4]'}`}
              >
                + DROP PIN
              </button>
              <button onClick={() => { setShowWeather((w) => !w); setBottomMenu('none'); }} className={`px-2.5 py-1 border text-[10.5px] uppercase ${showWeather ? 'border-[#F0CC66] text-[#F0CC66]' : 'border-current/30'}`}>
                BAROMETER
              </button>
              <button
                onClick={() => { setDirectorMode((d) => !d); setMeasureMode(false); setPinClickMode(false); setBottomMenu('none'); }}
                className={`px-2.5 py-1 border text-[10.5px] uppercase ${directorMode ? 'border-[#F0CC66] text-[#F0CC66] font-bold' : 'border-current/30'}`}
              >
                {directorMode ? `PLOT ROUTE: ON (${directorPts.length})` : `DRAW ROUTE (${directorPts.length})`}
              </button>
              {directorPts.length >= 2 && (
                <button
                  onClick={async () => {
                    try {
                      const res = await api.routeMaps(directorPts, !offlineOnly && navigator.onLine, 'foot');
                      if (res.coordinates?.length >= 2) setDirectorPts(res.coordinates.slice(0, 60));
                      if (res.steps?.length) {
                        setRouteSteps(res.steps);
                        api.speakOffline(res.steps[0]);
                      }
                    } catch {}
                  }}
                  className="px-2.5 py-1 border border-[#4ECDC4]/60 text-[#4ECDC4] text-[10.5px] uppercase font-bold"
                >
                  TURN ROUTE
                </button>
              )}
              <button
                onClick={() => { setMeasureMode((m) => !m); setDirectorMode(false); setPinClickMode(false); setBottomMenu('none'); }}
                className={`px-2.5 py-1 border text-[10.5px] uppercase ${measureMode ? 'border-[#f59e0b] text-[#f59e0b] font-bold' : 'border-current/30'}`}
              >
                {measureMode ? `MEASURE: ON (${measurePts.length})` : 'MEASURE'}
              </button>
              {measurePts.length > 0 && (
                <button onClick={() => { setMeasurePts([]); setMeasureMode(false); }} className="px-2.5 py-1 border border-amber-400/50 text-amber-300 text-[10.5px] uppercase">
                  CLR MEAS
                </button>
              )}
              <button
                onClick={() => setGpsTracking((g) => !g)}
                className={`px-2.5 py-1 border text-[10.5px] uppercase ${gpsTracking ? 'border-rose-400 text-rose-300 font-bold' : 'border-current/30'}`}
              >
                {gpsTracking ? `GPS ON (${breadcrumbs.length})` : `GPS TRACK (${breadcrumbs.length})`}
              </button>
              {directorPts.length > 0 && (
                <>
                  <button onClick={() => setDirectorPts((p) => p.slice(0, -1))} className="px-2.5 py-1 border border-current/30 text-[10.5px] uppercase">
                    UNDO PT
                  </button>
                  <button onClick={() => setDirectorPts((p) => [...p].reverse())} className="px-2.5 py-1 border border-current/30 text-[10.5px] uppercase">
                    REVERSE
                  </button>
                  <button
                    onClick={() => { setDirectorPts([]); setDirectorMode(false); }}
                    className="px-2.5 py-1 border border-rose-400/50 text-rose-300 text-[10.5px] uppercase"
                  >
                    CLEAR BLUE ROUTE
                  </button>
                </>
              )}
              {pins.length > 2 && (
                <button onClick={() => setPins((prev) => prev.slice(-2))} className="px-2 py-1 border border-[#c2410c]/60 text-[#c2410c] text-[0.55rem] uppercase">
                  {tr('reset')}
                </button>
              )}
            </div>
          </div>
          );
        })()}

        {/* PINS Popover */}
        {bottomMenu === 'pins' && (
          <div className={`absolute bottom-11 left-1/2 -translate-x-1/2 w-[min(92vw,480px)] border p-3 shadow-2xl space-y-2.5 ${
            isCream ? 'bg-[#EFE1C6] border-[#2B241C]/65 text-[#221C16]' : 'bg-[#18161E] border-[#EBE4D6]/35 text-[#F2ECE1]'
          }`}>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => { setPinClickMode(true); setBottomMenu('none'); }}
                className="px-2 py-1 border border-[#4ECDC4]/60 bg-[#4ECDC4]/15 text-[#4ECDC4] text-[0.55rem] font-bold uppercase"
              >
                ⌖ DROP PIN ON MAP
              </button>
              <button
                onClick={() => focusPlace(selectedPlace, true)}
                className="px-2 py-1 border border-[#F0CC66]/50 text-[#F0CC66] text-[0.55rem] font-bold uppercase"
              >
                + ADD TO ROUTE
              </button>
              {(['CAMP', 'WATER', 'LOOKOUT', 'STAR'] as const).map((tag) => (
                <button
                  key={tag}
                  onClick={() => stampFieldPin(tag)}
                  className="px-2 py-1 border border-current/30 text-[0.55rem] font-bold uppercase text-[#F0CC66] hover:border-[#F0CC66]"
                >
                  +{tag}
                </button>
              ))}
              <button
                onClick={() => {
                  const pkt = `SOS ${selectedPlace.lat.toFixed(4)},${selectedPlace.lon.toFixed(4)} (${selectedPlace.name})`;
                  navigator.clipboard?.writeText(pkt).catch(() => {});
                }}
                className="px-2 py-1 border border-rose-400/50 text-rose-300 text-[0.55rem] uppercase"
              >
                COPY SOS
              </button>
            </div>
            {directorPts.length >= 2 && (
              <div className="flex items-center gap-1.5 pt-2 border-t border-current/15">
                <input
                  type="text"
                  value={routeNameInput}
                  onChange={(e) => setRouteNameInput(e.target.value)}
                  placeholder="Save route name (e.g. Ridge Loop)"
                  className="flex-1 px-2 py-0.5 border border-current/25 bg-transparent text-[0.55rem]"
                />
                <button
                  onClick={() => {
                    const nm = routeNameInput.trim() || `Route ${savedRoutes.length + 1}`;
                    const next = [...savedRoutes, { id: `rt-${Date.now()}`, name: nm, pts: directorPts }];
                    setSavedRoutes(next);
                    setRouteNameInput('');
                    try { localStorage.setItem('mazzaroth_saved_routes', JSON.stringify(next)); } catch {}
                  }}
                  className="px-2 py-0.5 border border-[#6FE0A4]/60 text-[#6FE0A4] text-[0.52rem] font-bold uppercase"
                >
                  SAVE ROUTE
                </button>
              </div>
            )}
            {savedRoutes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-current/15">
                {savedRoutes.map((rt) => (
                  <div key={rt.id} className="inline-flex items-center border border-[#F0CC66]/45 text-[#F0CC66] text-[0.52rem] uppercase">
                    <button onClick={() => { setDirectorPts(rt.pts); setBottomMenu('none'); }} className="px-2 py-0.5 hover:underline">
                      {rt.name} ({rt.pts.length})
                    </button>
                    <button
                      onClick={() => {
                        const next = savedRoutes.filter((x) => x.id !== rt.id);
                        setSavedRoutes(next);
                        try { localStorage.setItem('mazzaroth_saved_routes', JSON.stringify(next)); } catch {}
                      }}
                      className="px-1.5 py-0.5 border-l border-[#F0CC66]/30 hover:text-rose-400"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
            {fieldPins.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-current/15">
                <div className="flex flex-wrap gap-1">
                  {(['ALL', 'CAMP', 'WATER', 'LOOKOUT', 'STAR'] as const).map((tg) => (
                    <button
                      key={tg}
                      onClick={() => setPinFilter(tg)}
                      className={`px-1.5 py-0.5 border text-[9.5px] uppercase ${pinFilter === tg ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 text-[#4ECDC4] font-bold' : 'border-current/20 opacity-70'}`}
                    >
                      {tg}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {fieldPins.filter((fp) => pinFilter === 'ALL' || fp.tag === pinFilter).map((fp) => (
                  <div key={fp.id} className="inline-flex items-center border border-[#4ECDC4]/50 bg-[#4ECDC4]/10 text-[#4ECDC4] text-[0.52rem] uppercase">
                    <button
                      onClick={() => {
                        playClick();
                        setSelectedPlace({ id: fp.id, name: fp.name, country: `Field · ${fp.tag}`, lat: fp.lat, lon: fp.lon, kind: 'city' });
                        mapInstanceRef.current?.flyTo?.({ center: [fp.lon, fp.lat], zoom: 8.5, duration: 700 });
                      }}
                      className="px-2 py-0.5 hover:underline"
                    >
                      [{fp.tag}] {fp.name}
                    </button>
                    <button
                      onClick={() => {
                        const next = fieldPins.filter((x) => x.id !== fp.id);
                        setFieldPins(next);
                        try { localStorage.setItem('mazzaroth_field_pins', JSON.stringify(next)); } catch {}
                      }}
                      className="px-1.5 py-0.5 border-l border-[#4ECDC4]/30 hover:text-rose-400"
                      title="Delete pin"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-1">
          {activeJourney && (
            <button
              onClick={() => setPlayingJourney((p) => !p)}
              className={`px-1.5 py-0.5 border text-[0.52rem] font-bold uppercase ${
                playingJourney ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]' : 'border-[#4ECDC4] text-[#4ECDC4]'
              }`}
            >
              {playingJourney ? `■ STOP` : '▶ PLAY'}
            </button>
          )}
          {(directorMode || pinClickMode) && (
            <span className="px-1.5 py-0.5 border border-[#F0CC66]/70 text-[#F0CC66] text-[0.52rem] font-bold uppercase animate-pulse">
              {pinClickMode ? 'CLICK MAP TO DROP PIN' : `PLOTTING (${directorPts.length})`}
            </span>
          )}
          {directorPts.length > 0 && (
            <>
              {directorPts.length >= 2 && (
                <button
                  onClick={() => {
                    const blob = new Blob([JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: directorPts }, properties: { name: 'Custom Mazzaroth Route' } }] }, null, 2)], { type: 'application/geo+json' });
                    const u = URL.createObjectURL(blob);
                    const a = document.createElement('a'); a.href = u; a.download = 'mazzaroth-director-route.geojson'; a.click(); URL.revokeObjectURL(u);
                  }}
                  className="px-1.5 py-0.5 border border-[#4ECDC4] text-[#4ECDC4] text-[0.52rem] font-bold uppercase"
                >
                  SAVE ROUTE
                </button>
              )}
              <button
                onClick={() => { setDirectorPts([]); setDirectorMode(false); }}
                className="px-1.5 py-0.5 border border-rose-400/50 text-rose-300 text-[0.52rem] font-bold uppercase"
                title="Clear plotted blue route"
              >
                ✕ CLEAR
              </button>
            </>
          )}
          <SttMicButton
            onTranscript={(spoken) => {
              const ql = spoken.toLowerCase();
              const lm = BIBLICAL_LANDMARKS.find((l) => ql.includes(l.name.toLowerCase().split(' ')[0]) || ql.includes(l.id.replace('_', ' ')));
              if (lm) {
                playSuccess();
                setActiveLandmark(lm);
                setShowBibleAtlas(true);
                setMapMode('streets');
                setSelectedPlace({ id: `lm-${lm.id}`, name: lm.name, country: `Biblical · ${lm.region}`, lat: lm.lat, lon: lm.lon, kind: 'city' });
                mapInstanceRef.current?.flyTo?.({ center: [lm.lon, lm.lat], zoom: 6.2, duration: 900 });
              } else {
                setQuery(spoken);
              }
            }}
            className="h-5 px-1.5 text-[0.52rem]"
          />
        </div>
      </div>
      {showBibleAtlas && landmarkCardOpen && (
        <div
          className={`absolute top-16 left-1/2 -translate-x-1/2 w-[340px] sm:w-96 z-30 border overflow-hidden shadow-2xl ${
            isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C] text-[#221C16]' : 'bg-[#18161E]/95 border-[#4ECDC4]/60 text-[#F2ECE1]'
          }`}
        >
          <div className="relative h-36 border-b border-current/20 overflow-hidden bg-gradient-to-br from-[#2b2116] to-[#141218] flex items-end p-3">
            {!failedLandmarkImgs[activeLandmark.id] && (
              <img
                src={activeLandmark.image}
                alt={activeLandmark.name}
                onError={() => setFailedLandmarkImgs((p) => ({ ...p, [activeLandmark.id]: true }))}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <button
              onClick={() => setLandmarkCardOpen(false)}
              className="absolute top-2 right-2 z-20 w-6 h-6 bg-black/60 text-white border border-white/25 font-mono text-xs flex items-center justify-center hover:bg-black"
              title="Close Landmark Popup"
            >
              ✕
            </button>
            <div className="relative z-10 w-full flex items-end justify-between gap-2 text-white">
              <div>
                <span className="px-1.5 py-0.5 bg-[#4ECDC4] text-[#141218] font-mono text-[8px] font-bold uppercase">
                  {activeLandmark.region}
                </span>
                <div className="text-sm font-extrabold mt-0.5">{activeLandmark.name}</div>
              </div>
              <span className="font-mono text-[9px] opacity-85">{activeLandmark.lat.toFixed(2)}°, {activeLandmark.lon.toFixed(2)}°</span>
            </div>
          </div>
          <div className="p-3 space-y-1.5">
            <div className="font-mono text-[10px] text-[#F0CC66] font-bold">{activeLandmark.scriptures} · {activeLandmark.era}</div>
            <p className="text-xs leading-relaxed opacity-85">{activeLandmark.description}</p>
            {/* Biblical Time-Travel Scrubber (2000 BC -> 100 AD) */}
            <div className="pt-1 border-t border-current/15 space-y-0.5">
              <div className="flex items-center justify-between font-mono text-[8.5px] uppercase opacity-75">
                <span>TIMELINE: {eraYear < 0 ? `${Math.abs(eraYear)} BC` : `${eraYear} AD`}</span>
                <span>
                  {eraYear < -1450 ? 'Patriarchal' : eraYear < -1000 ? 'Exodus & Judges' : eraYear < -586 ? 'Kingdom Era' : eraYear < 0 ? 'Exile & Second Temple' : 'Ministry & Apostolic'}
                </span>
              </div>
              <input
                type="range"
                min={-2000}
                max={100}
                step={50}
                value={eraYear}
                onChange={(e) => {
                  const yr = Number(e.target.value);
                  setEraYear(yr);
                  const targetId = yr < -1450 ? 'ur' : yr < -1000 ? 'sinai' : yr < -586 ? 'jerusalem' : yr < 0 ? 'babylon' : 'capernaum';
                  const lm = BIBLICAL_LANDMARKS.find((x) => x.id === targetId);
                  if (lm) {
                    setActiveLandmark(lm);
                    mapInstanceRef.current?.flyTo?.({ center: [lm.lon, lm.lat], zoom: 5.8, duration: 700 });
                  }
                }}
                className="w-full accent-[#F0CC66] h-1"
              />
            </div>
            {/* Nearby Landmarks (within 150 km) */}
            <div className="flex flex-wrap items-center gap-1 pt-1">
              <span className="font-mono text-[8.5px] uppercase opacity-60 mr-1">NEARBY (&lt;150KM):</span>
              {BIBLICAL_LANDMARKS.filter((other) => other.id !== activeLandmark.id)
                .map((other) => {
                  const dLat = (other.lat - activeLandmark.lat) * 111;
                  const dLon = (other.lon - activeLandmark.lon) * 111 * Math.cos((activeLandmark.lat * Math.PI) / 180);
                  return { lm: other, km: Math.round(Math.hypot(dLat, dLon)) };
                })
                .filter((x) => x.km <= 150)
                .sort((a, b) => a.km - b.km)
                .slice(0, 3)
                .map(({ lm, km }) => (
                  <button
                    key={lm.id}
                    onClick={() => {
                      playSuccess();
                      setActiveLandmark(lm);
                      setMapMode('streets');
                      mapInstanceRef.current?.flyTo?.({ center: [lm.lon, lm.lat], zoom: 6.4, duration: 800 });
                    }}
                    className="px-1.5 py-0.5 border border-[#4ECDC4]/40 text-[#4ECDC4] font-mono text-[8.5px] uppercase hover:bg-[#4ECDC4]/15"
                  >
                    {lm.name.split(' ')[0]} ({km}km)
                  </button>
                ))}
            </div>
            <div className="pt-1.5 flex items-center gap-1.5 overflow-x-auto">
              {BIBLICAL_LANDMARKS.map((lm) => (
                <button
                  key={lm.id}
                  onClick={() => {
                    playSuccess();
                    setActiveLandmark(lm);
                    setMapMode('streets');
                    setSelectedPlace({ id: `lm-${lm.id}`, name: lm.name, country: `Biblical · ${lm.region}`, lat: lm.lat, lon: lm.lon, kind: 'city' });
                    setPinnedCoords({ lat: lm.lat, lon: lm.lon, label: `Biblical: ${lm.name}` });
                    mapInstanceRef.current?.flyTo?.({ center: [lm.lon, lm.lat], zoom: 6.2, duration: 850 });
                  }}
                  className={`px-2 py-0.5 border font-mono text-[9px] uppercase shrink-0 ${
                    lm.id === activeLandmark.id ? 'border-[#4ECDC4] bg-[#4ECDC4] text-[#141218] font-bold' : 'border-current/25 opacity-75 hover:opacity-100'
                  }`}
                >
                  {lm.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Cinematic Offline Story Player (God's Eye View–inspired documentary panel) */}
      {activeJourney && (() => {
        const stops = activeJourney.stops;
        const stop = stops[journeyStopIdx] || stops[0];
        if (!stop) return null;
        const prev = journeyStopIdx > 0 ? stops[journeyStopIdx - 1] : null;
        let legKm = 0;
        if (prev) {
          const R = 6371;
          const dLat = ((stop.lat - prev.lat) * Math.PI) / 180;
          const dLon = ((stop.lon - prev.lon) * Math.PI) / 180;
          const a = Math.sin(dLat / 2) ** 2 + Math.cos((prev.lat * Math.PI) / 180) * Math.cos((stop.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
          legKm = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
        }
        const slug = stop.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        const imgPath = `/resources/landmarks/${slug}.jpg`;
        if (storyCollapsed) {
          return (
            <button
              type="button"
              onClick={() => setStoryCollapsed(false)}
              className={`absolute bottom-20 left-5 z-30 flex items-center gap-2.5 px-3.5 py-2 border-2 shadow-xl font-mono text-xs font-bold uppercase ${
                isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C] text-[#221C16]' : 'bg-[#07111e]/95 border-[#F0CC66]/75 text-[#F2ECE1]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#4ECDC4]" />
              <span>CH {journeyStopIdx + 1}/{stops.length}</span>
              <span className="opacity-85">{stop.name}</span>
              <span className="text-[#F0CC66]">▲</span>
            </button>
          );
        }
        return (
          <>
            <style>{`
              @keyframes mzKenBurns { 0% { transform: scale(1) translate3d(0,0,0); } 100% { transform: scale(1.12) translate3d(-2%, -2%, 0); } }
              @keyframes mzStoryProgress { 0% { width: 0%; } 100% { width: 100%; } }
              @keyframes mzStoryEnter { 0% { opacity: 0; transform: translateY(14px) scale(0.985); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
              @keyframes mzPulseRing { 0% { transform: scale(0.6); opacity: 0.9; } 100% { transform: scale(2.1); opacity: 0; } }
            `}</style>
            {chapterRailOpen && (
              <aside className={`hidden sm:flex flex-col absolute top-28 right-4 bottom-20 w-64 z-30 border-2 shadow-2xl overflow-hidden ${
                isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C] text-[#221C16]' : 'bg-[#07111e]/95 border-[#F0CC66]/55 text-[#F2ECE1]'
              }`}>
                <div className="px-3 py-2 border-b border-current/20 flex items-center justify-between font-mono text-xs font-bold uppercase">
                  <span>Chapters ({stops.length})</span>
                  <button type="button" onClick={() => setChapterRailOpen(false)} className="px-1.5 py-0.5 hover:text-[#F0CC66]">✕</button>
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-current/10">
                  {stops.map((s, idx) => (
                    <button
                      key={`${s.name}-${idx}`}
                      type="button"
                      onClick={() => setJourneyStopIdx(idx)}
                      className={`w-full text-left px-3 py-2 text-xs transition-colors flex items-start gap-2 ${
                        idx === journeyStopIdx ? 'bg-[#4ECDC4]/20 text-[#4ECDC4] font-bold' : 'hover:bg-current/10'
                      }`}
                    >
                      <span className="font-mono text-[11px] opacity-75 shrink-0">{String(idx + 1).padStart(2, '0')}</span>
                      <span className="leading-snug">{s.name}</span>
                    </button>
                  ))}
                </div>
              </aside>
            )}
            <div
              key={`${activeJourney.id}-${journeyStopIdx}`}
              style={{ animation: 'mzStoryEnter 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
              className={`absolute bottom-20 left-5 z-30 w-[min(470px,calc(100vw-2.5rem))] border-2 shadow-[0_24px_80px_rgba(0,0,0,0.72)] overflow-hidden ${
                isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C] text-[#221C16]' : 'bg-[#07111e]/95 border-[#F0CC66]/70 text-[#F2ECE1]'
              }`}
            >
              {/* Animated Chapter Progress Bar */}
              <div className="h-1 w-full bg-white/10 overflow-hidden">
                <div
                  key={`prog-${journeyStopIdx}-${playingJourney}`}
                  className="h-full bg-gradient-to-r from-[#4ECDC4] via-[#F0CC66] to-[#f97316]"
                  style={{
                    width: playingJourney ? undefined : `${Math.round(((journeyStopIdx + 1) / stops.length) * 100)}%`,
                    animation: playingJourney ? 'mzStoryProgress 7200ms linear forwards' : 'none',
                  }}
                />
              </div>

              {/* Cinematic Visual Header with Ken Burns Motion & Live Radar Fallback */}
              <div
                className="relative h-44 overflow-hidden"
                style={{ background: `radial-gradient(circle at 72% 38%, ${activeJourney.color}55 0%, #091b2e 52%, #050b14 100%)` }}
              >
                <img
                  src={imgPath}
                  alt={stop.name}
                  style={{ animation: playingJourney ? 'mzKenBurns 8s ease-out forwards' : 'none' }}
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050b14] via-[#050b14]/35 to-transparent pointer-events-none" />

                <div className="relative z-10 h-full p-4 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 bg-black/65 border border-[#F0CC66]/55 text-[#F0CC66] font-mono text-[11px] font-bold uppercase tracking-wider truncate">
                      {activeJourney.name.replace(/\s*\([^)]*\)/g, '').trim()}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setChapterRailOpen((v) => !v)}
                        title="Toggle chapter list"
                        className={`px-2 py-0.5 border font-mono text-[11px] font-bold uppercase ${chapterRailOpen ? 'bg-[#F0CC66] border-[#F0CC66] text-[#141218]' : 'bg-black/65 border-white/30 text-white hover:border-[#F0CC66]'}`}
                      >
                        List
                      </button>
                      <button
                        type="button"
                        onClick={() => setTerrain3D((v) => !v)}
                        title="Toggle 3D Mountains (uses offline *terrain*.pmtiles if present, else streams Terrarium DEM)"
                        className={`px-2 py-0.5 border font-mono text-[11px] font-bold uppercase transition-colors ${
                          terrain3D
                            ? 'bg-[#4ECDC4] border-[#4ECDC4] text-[#141218]'
                            : 'bg-black/65 border-white/30 text-white hover:border-[#4ECDC4]'
                        }`}
                      >
                        {terrain3D ? '3D ON' : '3D'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setStoryCollapsed(true)}
                        className="px-2 py-0.5 bg-black/65 border border-white/30 font-mono text-[11px] hover:bg-black/90"
                        title="Collapse to pill"
                      >
                        —
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPlayingJourney(false);
                          setActiveJourneyId('');
                          setChapterRailOpen(false);
                          api.stopSpeech();
                          mapInstanceRef.current?.easeTo?.({ pitch: 0, bearing: 0, duration: 900 });
                        }}
                        className="px-2 py-0.5 bg-black/65 border border-white/30 font-mono text-[11px] hover:bg-black/90"
                        title="Close story trail & flatten camera"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#bfe0fa]">
                        <button
                          type="button"
                          onClick={() => {
                            const m = stop.ref.match(/^((?:[123]\s+)?[A-Za-z]+)\s+(\d+)(?::(\d+))?/);
                            if (m) {
                              const rawBk = m[1].trim();
                              const bkMap: Record<string, string> = { Gen: 'Genesis', Exod: 'Exodus', Josh: 'Joshua', Matt: 'Matthew', Neh: 'Nehemiah', Rev: 'Revelation', Rom: 'Romans', '1 Sam': '1 Samuel', '2 Sam': '2 Samuel', '2 Cor': '2 Corinthians', '2 Tim': '2 Timothy' };
                              const book = bkMap[rawBk] || rawBk;
                              openDeepLink(`mazzaroth://vesper?book=${encodeURIComponent(book)}&chapter=${m[2]}${m[3] ? `&verse=${m[3]}` : ''}`);
                            }
                          }}
                          title="Open passage in Sanctuary Bible Reader"
                          className="px-1.5 py-0.5 bg-[#4ECDC4]/20 hover:bg-[#4ECDC4] hover:text-[#141218] border border-[#4ECDC4]/60 text-[#4ECDC4] font-bold transition-colors"
                        >
                          {stop.ref} ↗
                        </button>
                        {stop.elevationM !== undefined && <span>{stop.elevationM >= 0 ? `+${stop.elevationM}m` : `${stop.elevationM}m`}</span>}
                        {stop.year && <span>{stop.year}</span>}
                        {prev && <span className="text-[#F0CC66]">+{legKm} km</span>}
                      </div>
                      <h3 className="text-[22px] font-serif font-extrabold leading-tight drop-shadow-md">{stop.name}</h3>
                    </div>
                    <div className="px-2.5 py-1 bg-[#F0CC66] text-[#141218] font-mono text-[11px] font-black shrink-0 tracking-wider">
                      {journeyStopIdx + 1}/{stops.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Study Tabs + Narrative Body & Controls */}
              <div className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-current/15 pb-2">
                  <div className="flex gap-1.5 font-mono text-[11px] uppercase">
                    {([
                      ['story', 'Story'],
                      ['context', 'Context'],
                      ['archaeology', 'Arch'],
                      ['reflect', 'Reflect'],
                    ] as const).map(([tid, label]) => (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => setStoryTab(tid)}
                        className={`px-2 py-0.5 border font-bold ${
                          storyTab === tid ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]' : 'border-current/25 opacity-75 hover:opacity-100'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const html = `<html><body style="font-family:Georgia,serif;max-width:620px;margin:2rem auto;line-height:1.6"><h2>${activeJourney.name} — ${stop.name}</h2><p><strong>${stop.ref}</strong>${stop.year ? ` · ${stop.year}` : ''}${stop.elevationM !== undefined ? ` · ${stop.elevationM}m` : ''}</p><p>${stop.note}</p>${stop.context ? `<p><em>Context:</em> ${stop.context}</p>` : ''}${stop.archaeology ? `<p><em>Archaeology:</em> ${stop.archaeology}</p>` : ''}${stop.reflection ? `<p><em>Reflection:</em> ${stop.reflection}</p>` : ''}</body></html>`;
                      const w = window.open('', '_blank');
                      if (w) { w.document.write(html); w.document.close(); w.print(); }
                    }}
                    className="px-2 py-0.5 border border-current/30 hover:border-[#4ECDC4] hover:text-[#4ECDC4] font-mono text-[11px] uppercase font-bold"
                  >
                    Print Card
                  </button>
                </div>

                <p className="text-sm leading-relaxed font-medium opacity-95 min-h-[3.2rem]">
                  {storyTab === 'story' && stop.note}
                  {storyTab === 'context' && (stop.context || `Historical setting along ${activeJourney.name} (${activeJourney.era}).`)}
                  {storyTab === 'archaeology' && (stop.archaeology || `Add field notes or verified photos to resources/landmarks/${slug}.jpg.`)}
                  {storyTab === 'reflect' && (stop.reflection || `How does the story at ${stop.name} (${stop.ref}) encourage faith today?`)}
                </p>

                <div className="flex items-center gap-2 pt-0.5 font-mono text-xs">
                  <button
                    type="button"
                    disabled={journeyStopIdx === 0}
                    onClick={() => setJourneyStopIdx((i) => Math.max(0, i - 1))}
                    className="px-3 py-2 border border-current/30 hover:border-[#F0CC66] hover:text-[#F0CC66] disabled:opacity-30 uppercase font-bold transition-colors"
                  >
                    ◀ Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlayingJourney((p) => !p)}
                    className={`flex-1 py-2 border-2 font-black uppercase tracking-wider transition-all ${
                      playingJourney
                        ? 'border-[#F0CC66] bg-[#F0CC66] text-[#141218]'
                        : 'border-[#4ECDC4] text-[#4ECDC4] hover:bg-[#4ECDC4]/15'
                    }`}
                  >
                    {playingJourney ? '■ Pause' : '▶ Play Story'}
                  </button>
                  <button
                    type="button"
                    disabled={journeyStopIdx >= stops.length - 1}
                    onClick={() => setJourneyStopIdx((i) => Math.min(stops.length - 1, i + 1))}
                    className="px-3 py-2 border border-current/30 hover:border-[#F0CC66] hover:text-[#F0CC66] disabled:opacity-30 uppercase font-bold transition-colors"
                  >
                    Next ▶
                  </button>
                </div>
              </div>
            </div>
          </>
        );
      })()}

      {/* Bottom-left Map Legend Pill matching layered-blue hierarchy */}
      {!showBibleAtlas && !activeJourneyId && (
        <div
          className={`pointer-events-none absolute bottom-16 left-4 z-10 hidden sm:flex items-center gap-2.5 px-2.5 py-1 border font-mono text-[9px] uppercase tracking-wider backdrop-blur-sm ${
            isCream ? 'bg-[#EFE1C6]/90 border-[#2B241C]/60 text-[#221C16]' : 'bg-[#081525]/85 border-[#4776a3]/50 text-[#cde4f7]'
          }`}
        >
          <span className="flex items-center gap-1"><i className="inline-block w-2.5 h-[2px] bg-[#e6a86a]" />Highway</span>
          <span className="flex items-center gap-1"><i className="inline-block w-2.5 h-[2px] bg-[#b8d9f2]" />Primary</span>
          <span className="flex items-center gap-1"><i className="inline-block w-2.5 h-[2px] bg-[#4776a3]" />Local</span>
          <span className="flex items-center gap-1"><i className="inline-block w-2.5 h-2 bg-[#2f6590] border border-[#7eb0d8]/40" />Water</span>
        </div>
      )}
      {showWeather && (() => {
        const projPressure = Math.round(pressureHpa - forecastHrs * (cloudType === 'Cumulonimbus' ? 0.6 : -0.15));
        const isStorm = projPressure < 1005 || cloudType === 'Cumulonimbus';
        const needleDeg = -70 + ((projPressure - 975) / (1040 - 975)) * 140;
        return (
          <div className={`absolute bottom-16 right-4 w-80 border p-3 font-mono text-[10px] space-y-2.5 shadow-2xl ${
            isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C] text-[#221C16]' : 'bg-[#18161E]/95 border-[#F0CC66]/50 text-[#F2ECE1]'
          }`}>
            <div className="flex justify-between font-bold">
              <span>TRAIL BAROMETER LOGBOOK</span>
              <span className={isStorm ? 'text-[#ef4444] animate-pulse' : 'text-[#4ECDC4]'}>
                {isStorm ? 'STORM ALERT' : 'FAIR WEATHER'}
              </span>
            </div>
            <div className="flex items-center gap-3 border border-current/15 p-2 bg-black/20">
              {/* Animated Analog Barometer Dial */}
              <svg viewBox="0 0 110 68" className="w-28 h-16 shrink-0">
                <path d="M 14 56 A 41 41 0 0 1 96 56" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="6" />
                <path d="M 14 56 A 41 41 0 0 1 42 18" fill="none" stroke="#ef4444" strokeOpacity="0.7" strokeWidth="6" />
                <path d="M 68 18 A 41 41 0 0 1 96 56" fill="none" stroke="#4ECDC4" strokeOpacity="0.7" strokeWidth="6" />
                <g transform={`translate(55, 56) rotate(${needleDeg})`} style={{ transition: 'transform 260ms ease-out' }}>
                  <line x1="0" y1="0" x2="0" y2="-35" stroke="#F0CC66" strokeWidth="2.4" strokeLinecap="round" />
                </g>
                <circle cx="55" cy="56" r="4" fill="#F0CC66" />
                <text x="55" y="42" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="bold">
                  {pressureHpa} hPa
                </text>
              </svg>
              {/* Animated Sky / Weather Visual */}
              <svg viewBox="0 0 90 60" className="w-24 h-16 shrink-0">
                {!isStorm && (
                  <circle cx="62" cy="18" r="9" fill="#F0CC66" opacity="0.9">
                    <animate attributeName="r" values="8.5;10.5;8.5" dur="2.6s" repeatCount="indefinite" />
                  </circle>
                )}
                <g>
                  <animateTransform attributeName="transform" type="translate" values="-4 0; 4 0; -4 0" dur="5s" repeatCount="indefinite" />
                  <ellipse cx="44" cy="28" rx="22" ry="10" fill={isStorm ? '#64748b' : '#cbd5e1'} opacity="0.9" />
                  <ellipse cx="32" cy="24" rx="14" ry="9" fill={isStorm ? '#475569' : '#e2e8f0'} opacity="0.9" />
                </g>
                {isStorm && (
                  <>
                    <line x1="30" y1="40" x2="26" y2="54" stroke="#38bdf8" strokeWidth="1.6">
                      <animate attributeName="y1" values="36;44;36" dur="0.7s" repeatCount="indefinite" />
                    </line>
                    <line x1="45" y1="40" x2="41" y2="54" stroke="#38bdf8" strokeWidth="1.6">
                      <animate attributeName="y1" values="42;36;42" dur="0.6s" repeatCount="indefinite" />
                    </line>
                    <polygon points="56,36 50,47 55,47 51,58 62,44 56,44" fill="#facc15">
                      <animate attributeName="opacity" values="1;0.15;1" dur="1.4s" repeatCount="indefinite" />
                    </polygon>
                  </>
                )}
              </svg>
            </div>
            <div className="text-[9px] opacity-70 leading-snug">
              Set your watch/field barometer pressure & sky cloud type to forecast offline weather shifts (&lt;1005 hPa or Cumulonimbus = Storm).
            </div>
            <label className="block space-y-1">
              <span>PRESSURE: {projPressure} hPa · 4D TIME: +{forecastHrs}H</span>
              <input type="range" min={975} max={1040} value={pressureHpa} onChange={(e) => setPressureHpa(Number(e.target.value))} className="w-full accent-[#F0CC66]" />
            </label>
            <label className="block space-y-1">
              <span className="opacity-75">4D FORECAST SCRUB (+0H → +24H)</span>
              <input type="range" min={0} max={24} step={3} value={forecastHrs} onChange={(e) => setForecastHrs(Number(e.target.value))} className="w-full accent-[#4ECDC4]" />
            </label>
            <div className="grid grid-cols-2 gap-1">
              {(['Cumulus', 'Cirrus', 'Cumulonimbus', 'Stratus'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCloudType(c)}
                  className={`py-1 border uppercase ${cloudType === c ? 'border-[#4ECDC4] bg-[#4ECDC4]/20 font-bold' : 'border-current/20 opacity-75'}`}
                >
                  {c}
                </button>
              ))}
            </div>
            {(() => {
              const trend = baroTrendAnalysis(baroLog);
              return (
                <div className="pt-1.5 border-t border-current/20 flex items-center justify-between gap-2">
                  <span className={`text-[0.54rem] ${trend.warn ? 'text-rose-400 font-bold' : 'opacity-80'}`}>
                    {trend.label} ({trend.delta3h >= 0 ? '+' : ''}{trend.delta3h} hPa/3h · {baroLog.length} logs)
                  </span>
                  <button
                    onClick={() => {
                      const next = [...baroLog.slice(-47), { ts: Date.now(), hpa: pressureHpa }];
                      setBaroLog(next);
                      try { localStorage.setItem('mazzaroth_baro_log', JSON.stringify(next)); } catch {}
                    }}
                    className="px-2 py-0.5 border border-[#F0CC66]/60 text-[#F0CC66] text-[0.52rem] uppercase"
                  >
                    LOG
                  </button>
                </div>
              );
            })()}
          </div>
        );
      })()}

      {/* Slide-Up Terra Bottom Drawer (Silvae Flora & First-Aid / Ledger Pantry & Seeds) */}
      {terraDrawer !== 'closed' && (
        <div
          className={`absolute bottom-14 left-4 right-4 z-20 border p-3 shadow-2xl max-h-60 overflow-y-auto ${
            isCream ? 'bg-[#EFE1C6]/95 border-[#2B241C]/65 text-[#221C16]' : 'bg-[#141218]/95 border-[#EBE4D6]/30 text-[#F2ECE1]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-current/20">
            <div className="flex items-center gap-2 font-mono text-[0.62rem] font-bold uppercase">
              <button
                onClick={() => setTerraDrawer('silvae')}
                className={`px-2 py-0.5 border ${terraDrawer === 'silvae' ? 'border-[#4ade80] text-[#4ade80]' : 'border-current/25 opacity-70'}`}
              >
                SILVAE FLORA &amp; FIRST-AID
              </button>
              <button
                onClick={() => setTerraDrawer('ledger')}
                className={`px-2 py-0.5 border ${terraDrawer === 'ledger' ? 'border-[#fbbf24] text-[#fbbf24]' : 'border-current/25 opacity-70'}`}
              >
                LEDGER PANTRY &amp; SEEDS
              </button>
            </div>
            <button onClick={() => setTerraDrawer('closed')} className="px-2 py-0.5 border border-current/30 font-mono text-[0.6rem]">
              ✕ HIDE
            </button>
          </div>
          {terraDrawer === 'silvae' ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5 font-mono text-[0.55rem]">
                {(['ALL', 'FIRST-AID', 'EDIBLE', 'UTILITY', 'CAUTION'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSilvaeFilter(cat)}
                    className={`px-2 py-0.5 border uppercase ${
                      silvaeFilter === cat ? 'border-[#4ade80] bg-[#4ade80]/15 text-[#4ade80] font-bold' : 'border-current/20 opacity-70 hover:opacity-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 font-mono text-[0.65rem]">
                {SILVAE_TERRA_CARDS.filter((p) => silvaeFilter === 'ALL' || p.tag === silvaeFilter).map((pl) => (
                  <div key={pl.id} className="p-2 border border-current/20 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`font-bold ${pl.tag === 'CAUTION' ? 'text-rose-400' : 'text-[#4ade80]'}`}>{pl.name}</span>
                      <span className="px-1 py-[1px] border border-current/25 text-[0.5rem] opacity-75">{pl.tag}</span>
                    </div>
                    <div className="opacity-65 italic text-[0.56rem]">{pl.latin}</div>
                    <div className="opacity-90">{pl.role}</div>
                    <div className="text-[0.58rem] opacity-75">{pl.safety}</div>
                    <button
                      onClick={() => {
                        playSuccess();
                        const newPin = {
                          id: `silvae-${pl.id}-${Date.now()}`,
                          tag: 'CAMP' as const,
                          name: `${pl.name} @ ${selectedPlace.name}`,
                          lat: selectedPlace.lat,
                          lon: selectedPlace.lon,
                        };
                        setFieldPins((prev) => {
                          const next = [...prev, newPin];
                          try { localStorage.setItem('mazzaroth_field_pins', JSON.stringify(next)); } catch {}
                          return next;
                        });
                      }}
                      className="mt-1 px-1.5 py-0.5 border border-[#4ade80]/40 text-[#4ade80] text-[0.52rem] uppercase hover:bg-[#4ade80]/15"
                    >
                      + PIN HERE
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[0.65rem]">
              <div className="p-2 border border-current/20">
                <div className="font-bold text-[#fbbf24] uppercase mb-1">Water &amp; Rations</div>
                <p className="opacity-85">Stored Field Pins: {fieldPins.length} · Target: 3.5 L / person / day + 2,600 kcal.</p>
              </div>
              <div className="p-2 border border-current/20">
                <div className="font-bold text-[#fbbf24] uppercase mb-1">Heirloom Seed Bank</div>
                <p className="opacity-85">Cool dry storage (&lt;10°C). Rotate beans, squash, brassicas &amp; grains on 3–5 yr cycle.</p>
              </div>
              <div className="p-2 border border-current/20">
                <div className="font-bold text-[#fbbf24] uppercase mb-1">72h Go-Bag Cache</div>
                <p className="opacity-85">Filter, firesteel, poncho, headlamp, offline Orbis GPS &amp; SOS Field Card ready.</p>
              </div>
            </div>
          )}
        </div>
      )}

      <SosFieldCardDrawer open={sosOpen} onClose={() => setSosOpen(false)} />
    </div>
  );
};

// ============================================================================
// 8. MODULE 5: ACADEMY WORKSPACE (Sourcebook / NotebookLM + Split Sidebars)
// ============================================================================


export default MapsWorkspace;
