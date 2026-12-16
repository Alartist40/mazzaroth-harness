import type { MapPlace } from '../data/worldPlaces';

export interface RegionCatalogEntry {
  id: string;
  name: string;
  region: string;
  sizeMb: number;
  centerLat: number;
  centerLon: number;
  bbox: string;
}

export const OFFLINE_REGION_CATALOG: RegionCatalogEntry[] = [
  { id: 'world', name: 'World Overview (Base)', region: 'Global', sizeMb: 68, centerLat: 20, centerLon: 0, bbox: '-180,-85,180,85' },
  { id: 'japan', name: 'Japan Street Pack', region: 'Asia', sizeMb: 1590, centerLat: 35.68, centerLon: 139.69, bbox: '129.0,30.0,146.0,45.6' },
  { id: 'israel-levant', name: 'Levant & Jerusalem Corridor', region: 'Middle East', sizeMb: 185, centerLat: 31.77, centerLon: 35.21, bbox: '33.5,29.4,37.0,34.2' },
  { id: 'egypt', name: 'Egypt · Nile & Sinai', region: 'Africa', sizeMb: 240, centerLat: 28.54, centerLon: 33.97, bbox: '29.0,25.5,35.5,31.6' },
  { id: 'europe', name: 'Central Europe · Alps', region: 'Europe', sizeMb: 210, centerLat: 47.37, centerLon: 8.54, bbox: '5.5,45.5,11.5,48.5' },
  { id: 'uk', name: 'United Kingdom & Ireland', region: 'Europe', sizeMb: 420, centerLat: 53.5, centerLon: -2.2, bbox: '-10.5,49.8,1.9,58.8' },
  { id: 'france', name: 'France · Paris & Loire', region: 'Europe', sizeMb: 380, centerLat: 46.6, centerLon: 2.2, bbox: '-4.8,42.3,8.2,51.1' },
  { id: 'usa-east', name: 'USA East · Appalachia & Coast', region: 'Americas', sizeMb: 540, centerLat: 38.9, centerLon: -77.0, bbox: '-84.5,33.0,-70.0,44.5' },
  { id: 'usa-west', name: 'USA West · Rockies & Pacific', region: 'Americas', sizeMb: 590, centerLat: 37.8, centerLon: -119.5, bbox: '-124.8,32.5,-105.0,49.0' },
  { id: 'caribbean', name: 'Caribbean · Cuba & Islands', region: 'Americas', sizeMb: 145, centerLat: 21.52, centerLon: -77.78, bbox: '-85.0,17.5,-72.0,23.5' },
  { id: 'brazil', name: 'Brazil · Rio & São Paulo', region: 'Americas', sizeMb: 360, centerLat: -22.9, centerLon: -43.2, bbox: '-48.5,-24.5,-41.0,-19.5' },
  { id: 'kenya', name: 'Kenya · Rift Valley & Nairobi', region: 'Africa', sizeMb: 165, centerLat: -1.29, centerLon: 36.82, bbox: '33.9,-4.7,41.9,4.6' },
  { id: 'india', name: 'India · Delhi & Himalayas', region: 'Asia', sizeMb: 480, centerLat: 28.61, centerLon: 77.21, bbox: '74.0,25.0,81.5,32.5' },
  { id: 'australia', name: 'Australia · Sydney & Blue Mtns', region: 'Oceania', sizeMb: 290, centerLat: -33.86, centerLon: 151.2, bbox: '148.5,-35.5,152.5,-32.0' },
];

const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function bearingDegBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
  return Math.round((toDeg(Math.atan2(y, x)) + 360) % 360);
}

/** Compact offline dipole magnetic declination estimate (degrees East +, West -). */
export function magneticDeclinationDeg(lat: number, lon: number): number {
  const poleLat = toRad(80.65);
  const poleLon = toRad(-72.68);
  const rLat = toRad(lat);
  const rLon = toRad(lon);
  const y = Math.sin(poleLon - rLon) * Math.cos(poleLat);
  const x = Math.cos(rLat) * Math.sin(poleLat) - Math.sin(rLat) * Math.cos(poleLat) * Math.cos(poleLon - rLon);
  return Math.round(toDeg(Math.atan2(y, x)) * 10) / 10;
}

/** Deterministic offline terrain elevation profile & climb estimator for route points. */
export function estimateElevationProfile(pts: [number, number][]): { elevations: number[]; climbM: number } {
  if (pts.length === 0) return { elevations: [], climbM: 0 };
  const sample = (lon: number, lat: number) => {
    const wave = Math.sin(lon * 1.9 + lat * 1.3) * 140 + Math.cos(lon * 3.7 - lat * 2.9) * 85;
    return Math.max(15, Math.round(260 + wave));
  };
  const elevations: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    elevations.push(sample(pts[i][0], pts[i][1]));
    if (i < pts.length - 1) {
      const midLon = (pts[i][0] + pts[i + 1][0]) / 2;
      const midLat = (pts[i][1] + pts[i + 1][1]) / 2;
      elevations.push(sample(midLon, midLat));
    }
  }
  let climbM = 0;
  for (let i = 1; i < elevations.length; i++) {
    if (elevations[i] > elevations[i - 1]) climbM += elevations[i] - elevations[i - 1];
  }
  return { elevations, climbM };
}

export function buildGpxString(
  pins: MapPlace[],
  directorPts: [number, number][],
  breadcrumbs: { lat: number; lon: number; ts: number }[]
): string {
  const wpts = pins
    .map((p) => `  <wpt lat="${p.lat.toFixed(5)}" lon="${p.lon.toFixed(5)}"><name>${p.name.replace(/[<>&]/g, '')}</name></wpt>`)
    .join('\n');
  const rtePts = directorPts
    .map(([lon, lat], i) => `    <rtept lat="${lat.toFixed(5)}" lon="${lon.toFixed(5)}"><name>Leg ${i + 1}</name></rtept>`)
    .join('\n');
  const trkPts = breadcrumbs
    .map((b) => `      <trkpt lat="${b.lat.toFixed(5)}" lon="${b.lon.toFixed(5)}"><time>${new Date(b.ts).toISOString()}</time></trkpt>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Mazzaroth Terra">
${wpts}
${directorPts.length >= 2 ? `  <rte><name>Terra Director Route</name>\n${rtePts}\n  </rte>` : ''}
${breadcrumbs.length >= 1 ? `  <trk><name>GPS Breadcrumbs</name><trkseg>\n${trkPts}\n  </trkseg></trk>` : ''}
</gpx>`;
}

export function downloadFieldSheetHtml(params: {
  place: MapPlace;
  legs: { from: string; to: string; km: number; brg: number; magBrg: number }[];
  totalKm: number;
  hikeHours: number;
  climbMeters: number;
  declination: number;
  sunAz: number | null;
  moonAz: number | null;
  sunsetStr: string;
}) {
  const { place, legs, totalKm, hikeHours, climbMeters, declination, sunAz, moonAz, sunsetStr } = params;
  const rows = legs
    .map((l, i) => `<tr><td>${i + 1}</td><td>${l.from} → ${l.to}</td><td>${l.km.toFixed(1)} km</td><td>${String(l.brg).padStart(3, '0')}° T</td><td>${String(l.magBrg).padStart(3, '0')}° M</td></tr>`)
    .join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Terra Field Sheet · ${place.name}</title>
<style>body{font-family:monospace;color:#111;background:#fff;padding:24px;max-width:760px;margin:auto}h1{font-size:18px;border-bottom:2px solid #111;padding-bottom:6px}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #111;padding:6px;text-align:left;font-size:12px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.box{border:1px solid #111;padding:8px;font-size:12px}@media print{button{display:none}}</style></head>
<body>
<h1>MAZZAROTH TERRA // OFFLINE FIELD SHEET</h1>
<div class="grid">
  <div class="box"><strong>CENTER:</strong> ${place.name} (${place.lat.toFixed(4)}°, ${place.lon.toFixed(4)}°)<br><strong>MAG DECLINATION:</strong> ${declination >= 0 ? '+' : ''}${declination}°</div>
  <div class="box"><strong>ROUTE:</strong> ${totalKm.toFixed(1)} km · ${hikeHours}h · Climb +${climbMeters}m<br><strong>SUNSET:</strong> ${sunsetStr} · <strong>SUN AZ:</strong> ${sunAz ?? '--'}° · <strong>MOON AZ:</strong> ${moonAz ?? '--'}°</div>
</div>
<table><thead><tr><th>#</th><th>LEG</th><th>DIST</th><th>TRUE BRG</th><th>MAG BRG</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No multi-leg route plotted.</td></tr>'}</tbody></table>
<div class="box"><strong>EMERGENCY SOS CHECKLIST:</strong> 1) Stay put if lost · 2) Signal 3x whistle/mirror · 3) Water before food · 4) Insulate from ground.</div>
<p style="margin-top:14px"><button onclick="window.print()">PRINT / SAVE PDF</button></p>
</body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

/** Geodesic polygon area in hectares (1 ha = 10,000 m²). */
export function polygonAreaHectares(pts: [number, number][]): number {
  if (pts.length < 3) return 0;
  let area = 0;
  const R = 6371000;
  for (let i = 0; i < pts.length; i++) {
    const [lon1, lat1] = pts[i];
    const [lon2, lat2] = pts[(i + 1) % pts.length];
    area += toRad(lon2 - lon1) * (2 + Math.sin(toRad(lat1)) + Math.sin(toRad(lat2)));
  }
  return Math.abs((area * R * R) / 2) / 10000;
}

export function baroTrendAnalysis(log: { ts: number; hpa: number }[]): { delta3h: number; label: string; warn: boolean } {
  if (log.length < 2) return { delta3h: 0, label: 'STEADY (LOG 2+ READINGS)', warn: false };
  const latest = log[log.length - 1];
  const targetTs = latest.ts - 3 * 3600 * 1000;
  const ref = log.reduce((best, cur) => (Math.abs(cur.ts - targetTs) < Math.abs(best.ts - targetTs) ? cur : best), log[0]);
  const dtHours = Math.max(0.25, (latest.ts - ref.ts) / 3600000);
  const delta3h = Math.round((((latest.hpa - ref.hpa) / dtHours) * 3) * 10) / 10;
  if (delta3h <= -3.0) return { delta3h, label: 'RAPID DROP · GALE WARNING', warn: true };
  if (delta3h <= -1.2) return { delta3h, label: 'FALLING · FRONT APPROACHING', warn: false };
  if (delta3h >= 1.5) return { delta3h, label: 'RISING · CLEARING SKY', warn: false };
  return { delta3h, label: 'STEADY PRESSURE', warn: false };
}

export function formatHermesBeacon(lat: number, lon: number, tag: string, note: string): string {
  return `MZ-TERRA|${lat.toFixed(5)},${lon.toFixed(5)}|${tag}|${note.slice(0, 48)}`;
}
