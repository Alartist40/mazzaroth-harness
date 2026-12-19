// Web Worker: computes 3D spiral galaxy & cerebral cortex coordinates off the main thread
// Scales smoothly from 1,100 to 25,000+ nodes without blocking UI frames.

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

function catToFolder(raw: any, idx: number) {
  const catExact = String(raw.category || '').toLowerCase();
  if (catExact === 'flora-japan') return DB_FOLDERS[5];
  if (catExact === 'herbal' || catExact === 'botany') return DB_FOLDERS[4];
  const c = `${catExact} ${raw.domain || ''} ${raw.tier || ''} ${raw.kind || ''} ${raw.label || ''}`.toLowerCase();
  if (c.includes('flora-japan') || c.includes('red list')) return DB_FOLDERS[5];
  if (c.includes('herbal') || c.includes('kampo') || c.includes('dispensatory') || c.includes('botany') || c.includes('silvae')) return DB_FOLDERS[4];
  if (c.includes('egw') || c.includes('ellen') || c.includes('devotional') || c.includes('commentary')) return DB_FOLDERS[1];
  if (c.includes('gutenberg') || c.includes('pg-')) return DB_FOLDERS[8];
  if (c.includes('bible') || c.includes('scripture') || c.includes('theology')) return DB_FOLDERS[0];
  if (c.includes('astro') || c.includes('constell') || c.includes('star') || c.includes('science')) return DB_FOLDERS[2];
  if (c.includes('med') || c.includes('clin') || c.includes('health') || c.includes('armandoh')) return DB_FOLDERS[3];
  if (c.includes('pathfinder') || c.includes('youth') || c.includes('adventur') || c.includes('honor') || c.includes('manual') || c.includes('ted')) return DB_FOLDERS[6];
  if (c.includes('surviv') || c.includes('repair') || c.includes('water') || c.includes('fm ') || c.includes('disaster')) return DB_FOLDERS[7];
  if (c.includes('cog') || c.includes('note') || c.includes('memory') || c.includes('academy') || c.includes('core')) return DB_FOLDERS[9];
  return DB_FOLDERS[idx % DB_FOLDERS.length];
}

// Deterministic fast PRNG (Mulberry32) so layout is organic yet stable
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

self.onmessage = (e: MessageEvent<{ nodes: any[]; maxPerBucket?: number }>) => {
  const rawNodes = Array.isArray(e.data?.nodes) ? e.data.nodes : [];
  const perBucket = e.data?.maxPerBucket ?? 320;

  const buckets: Record<string, { raw: any; f: typeof DB_FOLDERS[number] }[]> = {};
  for (const f of DB_FOLDERS) buckets[f.id] = [];

  rawNodes.forEach((raw, idx) => {
    const f = catToFolder(raw, idx);
    buckets[f.id].push({ raw, f });
  });

  const sampled: { raw: any; f: typeof DB_FOLDERS[number] }[] = [];
  for (const f of DB_FOLDERS) {
    const arr = buckets[f.id];
    if (arr.length <= perBucket) {
      sampled.push(...arr);
    } else {
      const step = arr.length / perBucket;
      for (let k = 0; k < perBucket; k++) {
        sampled.push(arr[Math.floor(k * step)]);
      }
    }
  }

  sampled.sort((a, b) => String(a.raw.id || '').localeCompare(String(b.raw.id || '')));
  const total = sampled.length;
  const rand = mulberry32(421337);

  const mapped = sampled.map(({ raw, f }, i) => {
    const isBulge = i < Math.min(260, Math.floor(total * 0.18));
    let gx = 0;
    let gy = 0;
    let gz = 0;
    if (isBulge) {
      const u = rand() * Math.PI * 2;
      const v = Math.acos(2 * rand() - 1);
      const rB = Math.pow(rand(), 0.72) * 0.25;
      gx = Math.sin(v) * Math.cos(u) * rB * 1.25;
      gy = Math.sin(v) * Math.sin(u) * rB * 0.48;
      gz = Math.cos(v) * rB * 1.25;
    } else {
      const arm = i % 4;
      const dist = 0.14 + Math.pow(rand(), 0.85) * 0.88;
      const scatter = (rand() - 0.5) * (0.34 + dist * 0.28);
      const spin = dist * 4.5 + arm * (Math.PI * 0.5) + scatter;
      gx = Math.cos(spin) * dist + (rand() - 0.5) * 0.06;
      gz = Math.sin(spin) * dist + (rand() - 0.5) * 0.06;
      gy = (rand() - 0.5) * (0.16 * (1 - dist * 0.55));
    }

    const hemi = i % 2 === 0 ? 1 : -1;
    const u = rand() * Math.PI * 2;
    const v = Math.acos(2 * rand() - 1);
    const rad = 0.26 + rand() * 0.7;
    const fold = 1 + 0.08 * Math.sin(u * 5) * Math.cos(v * 4);
    const nx = Math.sin(v) * Math.cos(u) * rad * 1.22 * fold;
    const ny = Math.sin(v) * Math.sin(u) * rad * 0.72 * fold - 0.04;
    const nz = (Math.abs(Math.cos(v)) * rad * 0.74 + 0.07) * hemi;

    return {
      id: i,
      title: String(raw.label || raw.name || raw.title || raw.id || `Record #${i}`),
      snippet: String(raw.content || raw.summary || raw.category || 'Indexed sovereign vault record.').slice(0, 260),
      folderId: f.id,
      folderName: f.name,
      color: f.color,
      date: '2026-12-07',
      gx,
      gy,
      gz,
      nx,
      ny,
      nz,
      links: [(i + 37) % total, (i + 113) % total, (i + 251) % total, (i + 419) % total],
    };
  });

  const counts: Record<string, number> = {};
  for (const f of DB_FOLDERS) counts[f.id] = buckets[f.id].length;

  self.postMessage({ nodes: mapped, totalVaultNodes: rawNodes.length, counts });
};
