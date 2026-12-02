// MAZZAROTH Sovereign API Contract Layer (PLAN.md §D)
import { getActiveLang } from './i18n.js';

async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
    const signal = options.signal || (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined);
    return await fetch(url, { ...options, signal });
}

export async function getGalaxy() {
    const res = await fetchWithTimeout('/api/galaxy');
    if (!res.ok) throw new Error(`getGalaxy failed: ${res.status}`);
    return await res.json();
}

export async function getStatus() {
    const res = await fetchWithTimeout('/api/status');
    if (!res.ok) throw new Error(`getStatus failed: ${res.status}`);
    return await res.json();
}

export async function search(query) {
    if (!query || !query.trim()) return [];
    const res = await fetchWithTimeout(`/api/search?q=${encodeURIComponent(query.trim())}`);
    if (!res.ok) throw new Error(`search failed: ${res.status}`);
    const results = await res.json();
    return results.map(r => ({
        chunk_id: r.chunk_id,
        doc_id: r.doc_id,
        doc_title: r.doc_title || r.title || 'Untitled Document',
        snippet: r.snippet || '',
        rank: r.rank || 0
    }));
}

export async function getModels() {
    const res = await fetchWithTimeout('/api/models');
    if (!res.ok) throw new Error(`models failed: ${res.status}`);
    return await res.json();
}

export function getCustomLlmEndpoint() {
    return localStorage.getItem('mazzaroth_llm_endpoint') || null;
}

export async function getPacks() {
    const res = await fetchWithTimeout('/api/packs');
    if (!res.ok) throw new Error(`packs failed: ${res.status}`);
    return await res.json();
}

export async function warmModel(model = null) {
    try {
        const res = await fetchWithTimeout('/api/warm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model, llm_endpoint: getCustomLlmEndpoint() })
        }, 15000);
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    }
}

export async function saveVaultNote(title, content) {
    const res = await fetchWithTimeout('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content })
    });
    if (!res.ok) throw new Error(`save note failed: ${res.status}`);
    return await res.json();
}

export async function askStream(question, onToken, onCitations, onDone, onError, model = null, history = [], onVerification = null, worker = null, onOfficeEvent = null, externalSignal = null, pinnedDocId = null, crewFacts = []) {
    let doneCalled = false;
    const safeDone = () => {
        if (!doneCalled) {
            doneCalled = true;
            if (onDone) onDone();
        }
    };

    const controller = new AbortController();
    if (externalSignal) {
        if (externalSignal.aborted) {
            controller.abort(externalSignal.reason);
        } else {
            externalSignal.addEventListener('abort', () => controller.abort(externalSignal.reason), { once: true });
        }
    }
    let idleTimer = null;
    const resetIdleTimer = () => {
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            controller.abort(new Error('Librarian streaming idle timeout (45s)'));
        }, 45000);
    };

    try {
        const payload = { question: question.trim(), lang: getActiveLang() };
        const customHost = getCustomLlmEndpoint();
        if (customHost) payload.llm_endpoint = customHost;
        if (model) payload.model = model;
        if (history && history.length > 0) payload.history = history;
        if (worker) payload.worker = worker;
        if (pinnedDocId) payload.pinned_doc_id = pinnedDocId;
        if (crewFacts && crewFacts.length > 0) payload.crew_facts = crewFacts;

        const connectTimer = setTimeout(() => {
            controller.abort(new Error('Librarian connection timeout (30s)'));
        }, 30000);

        const res = await fetch('/api/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal
        });
        clearTimeout(connectTimer);

        if (!res.ok) throw new Error(`ask failed: ${res.status}`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let currentEvent = 'message';

        resetIdleTimer();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            resetIdleTimer();
            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) {
                    currentEvent = 'message';
                    continue;
                }
                if (trimmed.startsWith(':')) continue; // SSE keepalive comment
                if (trimmed.startsWith('event:')) {
                    currentEvent = trimmed.slice(6).trim();
                } else if (trimmed.startsWith('data:') || line.startsWith('data:')) {
                    let dataStr = line.startsWith('data:') ? line.slice(5) : trimmed.slice(5);
                    if (dataStr.startsWith(' ')) {
                        dataStr = dataStr.slice(1);
                    }
                    if (currentEvent === 'token') {
                        try {
                            const parsed = JSON.parse(dataStr);
                            if (onToken) onToken(typeof parsed === 'string' ? parsed : dataStr);
                        } catch {
                            if (onToken) onToken(dataStr);
                        }
                    } else if (currentEvent === 'citations') {
                        try {
                            const parsed = JSON.parse(dataStr);
                            const citationsArray = Array.isArray(parsed) ? parsed : [parsed];
                            if (onCitations) onCitations(citationsArray);
                        } catch (e) {
                            if (onCitations) onCitations([dataStr]);
                        }
                    } else if (currentEvent === 'verification') {
                        try {
                            const parsed = JSON.parse(dataStr);
                            if (onVerification) onVerification(parsed);
                        } catch (e) {
                            console.warn('Verification parse error', e);
                        }
                    } else if (currentEvent === 'office') {
                        try {
                            const parsed = JSON.parse(dataStr);
                            if (onOfficeEvent) onOfficeEvent(parsed);
                        } catch (e) {
                            console.warn('Office event parse error', e);
                        }
                    } else if (currentEvent === 'done') {
                        safeDone();
                    }
                }
            }
        }
        if (idleTimer) clearTimeout(idleTimer);
        safeDone();
    } catch (err) {
        if (idleTimer) clearTimeout(idleTimer);
        if (onError) onError(err);
    }
}

export async function createMemoryNode(nodeData) {
    const res = await fetchWithTimeout('/api/memory/node', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            label: nodeData.label || nodeData.name || 'Untitled',
            tier: nodeData.tier || 'personal',
            content: nodeData.content || '',
            tags: nodeData.tags || [],
            pos_x: nodeData.pos_x || 0,
            pos_y: nodeData.pos_y || 0,
            pos_z: nodeData.pos_z || 0
        })
    });
    if (!res.ok) throw new Error(`createMemoryNode failed: ${res.status}`);
    return await res.json();
}

export async function getDocument(docId) {
    const res = await fetchWithTimeout(`/api/read/${encodeURIComponent(docId)}`);
    if (!res.ok) throw new Error(`getDocument failed: ${res.status}`);
    return await res.json();
}

export async function getDocuments() {
    const res = await fetchWithTimeout('/api/documents');
    if (!res.ok) throw new Error(`getDocuments failed: ${res.status}`);
    return await res.json();
}

export async function getCategories() {
    const res = await fetchWithTimeout('/api/categories');
    if (!res.ok) throw new Error(`getCategories failed: ${res.status}`);
    return await res.json();
}

export async function getConstellations() {
    const res = await fetchWithTimeout('/api/sections/constellations');
    if (!res.ok) throw new Error(`getConstellations failed: ${res.status}`);
    return await res.json();
}

export async function getMaps() {
    const res = await fetchWithTimeout('/api/maps');
    if (!res.ok) throw new Error(`getMaps failed: ${res.status}`);
    return await res.json();
}

export async function startMapFetch(bbox, name, maxzoom) {
    const res = await fetchWithTimeout('/api/maps/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bbox, name, maxzoom })
    });
    if (!res.ok) {
        let msg = '';
        try { msg = (await res.text()).trim(); } catch (e) {}
        throw new Error(msg || `fetch start failed: ${res.status}`);
    }
    return await res.json();
}

export async function getMapFetchStatus() {
    const res = await fetchWithTimeout('/api/maps/fetch');
    if (!res.ok) throw new Error(`fetch status failed: ${res.status}`);
    return await res.json();
}

export async function deleteMapRegion(filename) {
    const res = await fetchWithTimeout(`/api/maps/${encodeURIComponent(filename)}`, { method: 'DELETE' });
    if (!res.ok) {
        let msg = '';
        try { msg = (await res.text()).trim(); } catch (e) {}
        throw new Error(msg || `delete failed: ${res.status}`);
    }
    return true;
}

export async function getNotes() {
    const res = await fetchWithTimeout('/api/notes');
    if (!res.ok) throw new Error(`getNotes failed: ${res.status}`);
    return await res.json();
}

export async function createNote(title, content) {
    const res = await fetchWithTimeout('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content })
    });
    if (!res.ok) throw new Error(`createNote failed: ${res.status}`);
    return await res.json();
}

export async function getKnowledgeTree() {
    const res = await fetchWithTimeout('/api/tree');
    if (!res.ok) throw new Error(`getKnowledgeTree failed: ${res.status}`);
    return await res.json();
}

export async function getSkyProjection(params = {}) {
    const searchParams = new URLSearchParams();
    if (params.lat !== undefined) searchParams.set('lat', params.lat);
    if (params.lon !== undefined) searchParams.set('lon', params.lon);
    if (params.time !== undefined) searchParams.set('time', params.time);
    if (params.radius !== undefined) searchParams.set('radius', params.radius);
    
    const qs = searchParams.toString();
    const res = await fetchWithTimeout(`/api/sky${qs ? '?' + qs : ''}`);
    if (!res.ok) throw new Error(`getSkyProjection failed: ${res.status}`);
    return await res.json();
}

export async function getScriptureLanguagesDetailed() {
    const res = await fetchWithTimeout('/api/scripture/languages/detailed');
    if (!res.ok) throw new Error(`getScriptureLanguagesDetailed failed: ${res.status}`);
    return await res.json();
}

export async function getScriptureVersions(lang = 'eng') {
    const res = await fetchWithTimeout(`/api/scripture/versions?lang=${encodeURIComponent(lang)}`);
    if (!res.ok) throw new Error(`getScriptureVersions failed: ${res.status}`);
    return await res.json();
}

export async function getScriptureMeta(lang = 'eng', version = 'kjv') {
    const res = await fetchWithTimeout(`/api/scripture/meta?lang=${encodeURIComponent(lang)}&version=${encodeURIComponent(version)}`);
    if (!res.ok) throw new Error(`getScriptureMeta failed: ${res.status}`);
    return await res.json();
}

export async function getScriptureChapter(lang = 'eng', version = 'kjv', book = 'Genesis', chapter = 1) {
    const res = await fetchWithTimeout(`/api/scripture/chapter?lang=${encodeURIComponent(lang)}&version=${encodeURIComponent(version)}&book=${encodeURIComponent(book)}&chapter=${encodeURIComponent(chapter)}`);
    if (!res.ok) throw new Error(`getScriptureChapter failed: ${res.status}`);
    return await res.json();
}

export async function getKidsProgress() {
    const res = await fetchWithTimeout('/api/kids/progress');
    if (!res.ok) throw new Error(`getKidsProgress failed: ${res.status}`);
    return await res.json();
}

export async function saveKidsProgress(state) {
    const res = await fetchWithTimeout('/api/kids/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
    });
    if (!res.ok) throw new Error(`saveKidsProgress failed: ${res.status}`);
    return await res.json();
}

export async function getTtsVoices() {
    const res = await fetchWithTimeout('/api/tts/voices');
    if (!res.ok) throw new Error(`getTtsVoices failed: ${res.status}`);
    return await res.json();
}

export async function synthesizeTts(text, voice, lang = 'en') {
    const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice, lang })
    });
    if (!res.ok) throw new Error(`TTS failed: ${res.status}`);
    return await res.blob();
}

export async function getAcademySources() {
    const res = await fetchWithTimeout('/api/academy/sources');
    if (!res.ok) throw new Error(`getAcademySources failed: ${res.status}`);
    return await res.json();
}

export async function importAcademySource({ title, content, lang = 'en' }) {
    const res = await fetchWithTimeout('/api/academy/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, lang })
    });
    if (!res.ok) throw new Error(`importAcademySource failed: ${res.status}`);
    return await res.json();
}

export async function getAcademyPack(docId) {
    const res = await fetchWithTimeout(`/api/academy/pack/${encodeURIComponent(docId)}`);
    if (!res.ok) throw new Error(`getAcademyPack failed: ${res.status}`);
    return await res.json();
}

export async function saveAcademyPack(docId, pack) {
    const res = await fetchWithTimeout('/api/academy/pack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc_id: docId, pack })
    });
    if (!res.ok) throw new Error(`saveAcademyPack failed: ${res.status}`);
    return await res.json();
}


