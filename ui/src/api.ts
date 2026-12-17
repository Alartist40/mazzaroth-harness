// Typed API Client for Mazzaroth Rust Axum Backend (100% offline/local)

export interface SearchHit {
  chunk_id: number;
  doc_id: string;
  doc_title: string;
  category: string;
  license: string;
  retrieved_date: string;
  section_id: string;
  title_path: string;
  text: string;
  snippet: string;
  rank: number;
}

export interface Citation {
  doc_id: string;
  title: string;
  title_path: string;
  license: string;
  retrieved_date: string;
  snippet: string;
}

export interface ScriptureLanguageInfo {
  code: string;
  name: string;
  version_count: number;
}

export interface ScriptureChapter {
  language: string;
  version: string;
  book: string;
  chapter: number;
  verses: string[];
}

export interface MapRegion {
  filename: string;
  name: string;
  size_bytes: number;
}

export interface AcademySource {
  id: string;
  title: string;
  category: string;
  language: string;
  chunks: number;
  has_pack: boolean;
}

export interface DatascienceStats {
  total_docs: number;
  total_chunks: number;
  total_nodes: number;
  total_notes: number;
  categories: { category: string; docs: number; chunks: number }[];
  languages: { language: string; docs: number }[];
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json() as Promise<T>;
}

export const getStatus = () => fetchJson<any>('/api/status');
export const getPacks = () => fetchJson<any>('/api/packs');
export const getModels = () => fetchJson<{ models?: { name: string }[] }>('/api/models');
export const getGalaxy = () => fetchJson<{ nodes: any[]; links?: any[] }>('/api/galaxy');
export const getDocuments = () => fetchJson<any[]>('/api/documents');
export const getDocument = (docId: string) =>
  fetchJson<any>(`/api/read/${encodeURIComponent(docId)}`);
export const getKnowledgeTree = () => fetchJson<any>('/api/tree');
export const searchVault = (q: string, limit = 20) =>
  fetchJson<SearchHit[]>(`/api/search?q=${encodeURIComponent(q)}&limit=${limit}`);

// Scripture (66 languages, 226 translations)
export const getScriptureLanguages = () =>
  fetchJson<ScriptureLanguageInfo[]>('/api/scripture/languages/detailed');
export const getScriptureVersions = (lang: string) =>
  fetchJson<string[]>(`/api/scripture/versions?lang=${encodeURIComponent(lang)}`);
export const getScriptureMeta = (lang: string, version: string) =>
  fetchJson<{ books: { name: string; chapters: number }[] }>(
    `/api/scripture/meta?lang=${encodeURIComponent(lang)}&version=${encodeURIComponent(version)}`,
  );
export const getScriptureChapter = (
  lang: string,
  version: string,
  book: string,
  chapter: number,
) =>
  fetchJson<ScriptureChapter>(
    `/api/scripture/chapter?lang=${encodeURIComponent(lang)}&version=${encodeURIComponent(version)}&book=${encodeURIComponent(book)}&chapter=${chapter}`,
  );
export const getBibleState = () => fetchJson<any>('/api/bible/state');
export const saveBibleState = (state: any) =>
  fetchJson<{ ok: boolean }>('/api/bible/state', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state),
  });

// Sky & Constellations (server clamps radius to 50..2000; default 300, frontend normalizes by data.radius)
export const getSkyProjection = (
  lat = 35.6762,
  lon = 139.6503,
  opts?: { year?: number; month?: number; day?: number; hour?: number },
) => {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    radius: '300',
  });
  if (opts?.year !== undefined) params.set('year', String(opts.year));
  if (opts?.month !== undefined) params.set('month', String(opts.month));
  if (opts?.day !== undefined) params.set('day', String(opts.day));
  if (opts?.hour !== undefined) params.set('hour', String(opts.hour));
  return fetchJson<any>(`/api/sky?${params.toString()}`);
};

// Maps
export const checkUpdates = () => fetchJson<any>('/api/updates/check');
export const applyUpdate = (targetId: string, version: string, url: string, sha256: string) =>
  fetchJson<any>('/api/updates/apply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target_id: targetId, version, url, sha256 }),
  });
export const ingestWikiDoc = (title: string, text: string, category = 'wiki') =>
  fetchJson<any>('/api/wiki/ingest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, text, category, language: 'en' }),
  });
export const runDatascienceSql = (sql: string) =>
  fetchJson<{ columns: string[]; rows: any[][]; row_count: number; ms: number }>('/api/datascience/sql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql }),
  });

export const getMaps = () => fetchJson<MapRegion[]>('/api/maps');
export const startMapFetch = (bbox: string, name: string, maxzoom = 12) =>
  fetchJson<any>('/api/maps/fetch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bbox, name, maxzoom }),
  });
export const getMapFetchStatus = () => fetchJson<any>('/api/maps/fetch');
export const deleteMapRegion = async (filename: string) => {
  const res = await fetch(`/api/maps/${encodeURIComponent(filename)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`deleteMapRegion -> ${res.status}`);
};
export const searchMaps = (q: string, online = false) =>
  fetchJson<{ name: string; region: string; lat: number; lon: number; source: string }[]>(
    `/api/maps/search?q=${encodeURIComponent(q)}&online=${online ? 'true' : 'false'}`
  );
export const routeMaps = (points: [number, number][], online = false, mode: 'foot' | 'driving' = 'foot') =>
  fetchJson<{ coordinates: [number, number][]; steps: string[]; distance_km: number; source: string }>('/api/maps/route', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ points, online, mode }),
  });
export interface CommunityStatusResponse {
  gods_eye_installed: boolean;
  gods_eye_running: boolean;
  gods_eye_sha: string;
  git_available: boolean;
  npm_available: boolean;
  podman_available?: boolean;
  podman_running?: boolean;
  qbittorrent_available?: boolean;
  qbittorrent_running?: boolean;
  gods_eye_installing: boolean;
  gods_eye_stage: string;
  gods_eye_progress_pct: number;
  gods_eye_downloaded_mb: number;
  gods_eye_error?: string | null;
}

export const getCommunityStatus = () =>
  fetchJson<CommunityStatusResponse>('/api/community/status');
export const syncGodsEye = () =>
  fetchJson<{ ok: boolean; started?: boolean; sha?: string; message?: string }>('/api/community/gods-eye/sync', { method: 'POST' });
export const cancelGodsEye = () =>
  fetchJson<{ ok: boolean; cancelled: boolean }>('/api/community/gods-eye/cancel', { method: 'POST' });
export const launchGodsEye = () =>
  fetchJson<{ ok: boolean; url: string }>('/api/community/gods-eye/launch', { method: 'POST' });
export const stopGodsEye = () =>
  fetchJson<{ ok: boolean; stopped: boolean }>('/api/community/gods-eye/stop', { method: 'POST' });

export interface CommunityDirEntry {
  id: string;
  name: string;
  author: string;
  license: string;
  tagline: string;
  description: string;
  url: string;
  repo_url: string;
  badge: string;
  mode: 'external' | 'managed' | 'service';
}
export const getCommunityDirectory = () =>
  fetchJson<CommunityDirEntry[]>('/api/community/directory');
export const launchCommunityService = (id: string) =>
  fetchJson<{ ok: boolean; url: string }>(`/api/community/service/${id}/launch`, { method: 'POST' });
export const stopCommunityService = (id: string) =>
  fetchJson<{ ok: boolean; stopped: boolean }>(`/api/community/service/${id}/stop`, { method: 'POST' });

export interface UpdateProgressResponse {
  active: boolean;
  target_id: string;
  stage: string;
  downloaded_bytes: number;
  total_bytes: number;
  pct: number;
  sha256_verified: boolean;
  error?: string | null;
}
export const getUpdateProgress = () =>
  fetchJson<UpdateProgressResponse>('/api/updates/progress');
export const cancelUpdate = () =>
  fetchJson<{ ok: boolean }>('/api/updates/cancel', { method: 'POST' });
export const selfReplaceBinary = (pkg_path: string, sha256: string) =>
  fetchJson<{ ok: boolean; replaced: string; restart_required: boolean }>('/api/updates/self-replace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pkg_path, sha256 }),
  });
export const exportUpdateBundle = () =>
  fetchJson<any>('/api/updates/export-bundle');
export const importUpdateBundle = (bundle: any) =>
  fetchJson<{ ok: boolean; imported: number }>('/api/updates/import-bundle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bundle),
  });

export interface InstalledAppState {
  installed: boolean;
  version: string;
  sha256: string;
  size_mb: number;
}
export const getAppsStatus = () =>
  fetchJson<Record<string, InstalledAppState>>('/api/apps/status');
export const installAppModule = (app_id: string) =>
  fetchJson<{ ok: boolean; app_id: string; installed: boolean }>('/api/apps/install', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id }),
  });
export const uninstallAppModule = (app_id: string) =>
  fetchJson<{ ok: boolean; app_id: string; installed: boolean }>('/api/apps/uninstall', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id }),
  });
export const verifyAppModule = (app_id: string) =>
  fetchJson<{ ok: boolean; app_id: string; sha256: string; status: string }>('/api/apps/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id }),
  });
export const getLanCatalog = () =>
  fetchJson<any>('/api/lan/catalog');

// Academy (SourceBook-Lite)
export const createMemoryNode = (label: string, content: string, tags: string[] = ['research']) =>
  fetchJson<any>('/api/memory/node', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ label, tier: 'semantic', content, tags }),
  });

export const getAcademySources = () =>
  fetchJson<{ sources: AcademySource[] }>('/api/academy/sources');
export const importAcademySource = (title: string, content: string, lang = 'en') =>
  fetchJson<{ ok: boolean; doc_id: string; title: string; chunks: number }>('/api/academy/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content, lang }),
  });
export const getAcademyPack = (docId: string) =>
  fetchJson<any>(`/api/academy/pack/${encodeURIComponent(docId)}`);
export const saveAcademyPack = (docId: string, pack: any) =>
  fetchJson<{ ok: boolean }>('/api/academy/pack', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ doc_id: docId, pack }),
  });

// Habits & Data Science
export const getHabitsState = () => fetchJson<any>('/api/habits');
export const saveHabitsState = (state: any) =>
  fetchJson<{ ok: boolean }>('/api/habits', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state),
  });
export const getDatascienceStats = () => fetchJson<DatascienceStats>('/api/datascience/stats');
export const mountPack = (alias: string, path?: string) =>
  fetchJson<{ ok: boolean; attached: string[]; mode: string }>('/api/packs/mount', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ alias, path }),
  });

// Librarian AI SSE Stream
export async function askVaultStream(
  question: string,
  opts: {
    model?: string;
    worker?: string;
    lang?: string;
    pinnedDocId?: string | null;
    onToken?: (tok: string) => void;
    onCitations?: (cits: Citation[]) => void;
    onDone?: () => void;
    signal?: AbortSignal;
  } = {},
): Promise<{ text: string; citations: Citation[] }> {
  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: opts.signal,
    body: JSON.stringify({
      question,
      model: opts.model || 'ecliptic-2b:latest',
      worker: opts.worker || 'coordinator',
      lang: opts.lang || 'en',
      pinned_doc_id: opts.pinnedDocId || undefined,
    }),
  });
  if (!res.ok || !res.body) throw new Error(`/api/ask -> ${res.status}`);

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let curEvent = '';
  let fullText = '';
  let citations: Citation[] = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (line.startsWith('event:')) {
        curEvent = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        const dataStr = line.slice(5).trim();
        if (curEvent === 'token') {
          try {
            const tok = JSON.parse(dataStr);
            fullText += tok;
            opts.onToken?.(tok);
          } catch {}
        } else if (curEvent === 'citations') {
          try {
            citations = JSON.parse(dataStr);
            opts.onCitations?.(citations);
          } catch {}
        } else if (curEvent === 'done') {
          opts.onDone?.();
        }
      }
    }
  }
  return { text: fullText, citations };
}

// Offline Pocket-TTS Playback & Voice Registry
export const POCKET_VOICES = [
  { id: 'fantine', label: 'Fantine (Gentle)' },
  { id: 'alba', label: 'Alba (Natural)' },
  { id: 'marius', label: 'Marius (Warm Male)' },
  { id: 'cosette', label: 'Cosette (Expressive)' },
  { id: 'eponine', label: 'Eponine (Crisp)' },
  { id: 'jean', label: 'Jean (Calm Narrator)' },
  { id: 'jane', label: 'Jane (Bright)' },
  { id: 'michael', label: 'Michael (Studio)' },
  { id: 'paul', label: 'Paul (Deep)' },
  { id: 'vera', label: 'Vera (Clear)' },
  { id: 'charles', label: 'Charles (Formal)' },
  { id: 'george', label: 'George (Classic)' },
] as const;

export function getSelectedVoice(): string {
  try {
    return localStorage.getItem('mazzaroth_tts_voice') || 'fantine';
  } catch {
    return 'fantine';
  }
}

export function setSelectedVoice(voice: string): void {
  try {
    localStorage.setItem('mazzaroth_tts_voice', voice);
  } catch {}
}

let activeAudio: HTMLAudioElement | null = null;
let speechEpoch = 0;
let pendingSpeechResolve: (() => void) | null = null;

export function stopSpeech(): void {
  speechEpoch += 1;
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.src = '';
    activeAudio = null;
  }
  if (pendingSpeechResolve) {
    pendingSpeechResolve();
    pendingSpeechResolve = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

import { stripMarkdownForTts } from './components/FormattedAiText';

export async function speakOffline(text: string, voice = getSelectedVoice(), lang = 'en'): Promise<boolean> {
  const clean = stripMarkdownForTts(text).slice(0, 600);
  if (!clean) return false;
  const myEpoch = ++speechEpoch;
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.src = '';
    activeAudio = null;
  }
  if (pendingSpeechResolve) {
    pendingSpeechResolve();
    pendingSpeechResolve = null;
  }
  if (lang !== 'ja') {
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, voice, lang }),
      });
      if (myEpoch !== speechEpoch) return false;
      if (res.ok) {
        const blob = await res.blob();
        if (myEpoch !== speechEpoch) return false;
        const url = URL.createObjectURL(blob);
        return await new Promise<boolean>((resolve) => {
          const finish = () => {
            URL.revokeObjectURL(url);
            if (pendingSpeechResolve === cancelDone) pendingSpeechResolve = null;
            resolve(myEpoch === speechEpoch);
          };
          const cancelDone = () => finish();
          pendingSpeechResolve = cancelDone;
          activeAudio = new Audio(url);
          activeAudio.onended = finish;
          activeAudio.onerror = finish;
          activeAudio.play().catch(finish);
        });
      }
    } catch {}
  }
  if (myEpoch !== speechEpoch) return false;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    return await new Promise<boolean>((resolve) => {
      const finish = () => {
        if (pendingSpeechResolve === finish) pendingSpeechResolve = null;
        resolve(myEpoch === speechEpoch);
      };
      pendingSpeechResolve = finish;
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = lang === 'ja' ? 'ja-JP' : 'en-US';
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
    });
  }
  return false;
}

export async function transcribeAudio(audioB64: string, lang = 'en'): Promise<{ text: string; engine?: string } | null> {
  try {
    const res = await fetch('/api/stt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio_b64: audioB64, lang }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchTtsVoices(): Promise<{ id: string; label: string }[]> {
  try {
    const res = await fetch('/api/tts/voices');
    if (!res.ok) return [...POCKET_VOICES];
    const data = await res.json();
    return Array.isArray(data?.en_voices) ? data.en_voices : [...POCKET_VOICES];
  } catch {
    return [...POCKET_VOICES];
  }
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  image_url: string;
  source: string;
  topic?: string;
  published_at: string;
}

export async function getDiscoverNews(): Promise<{ online: boolean; articles: NewsArticle[] }> {
  try {
    const res = await fetch('/api/news');
    if (!res.ok) return { online: false, articles: [] };
    return await res.json();
  } catch {
    return { online: false, articles: [] };
  }
}

export async function cloneVoiceSample(name: string, audioB64: string): Promise<{ id: string; label: string } | null> {
  try {
    const res = await fetch('/api/tts/clone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, audio_b64: audioB64 }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
