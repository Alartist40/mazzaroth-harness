import type { CommandTarget } from '../components/CommandPalette';

/**
 * Parse cross-app `mazzaroth://` deep-link URIs into a CommandTarget:
 * - mazzaroth://terra/route?id=paul-2nd-journey
 * - mazzaroth://chronos/epoch?year=1844
 * - mazzaroth://academy/pack?id=tiro-knots
 * - mazzaroth://vesper?book=Daniel&chapter=8&verse=14
 * - mazzaroth://caelum?constellation=Orion
 * - mazzaroth://nebula?q=sanctuary
 */
export function parseMazzarothUri(rawUri: string): CommandTarget | null {
  const trimmed = rawUri.trim();
  if (!trimmed.toLowerCase().startsWith('mazzaroth://')) return null;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();
    const path = u.pathname.replace(/^\/+/, '').toLowerCase();
    const p = u.searchParams;

    if (host === 'terra' || host === 'orbis' || host === 'astrolabe') {
      const routeId = p.get('id') || p.get('route') || undefined;
      const placeId = p.get('place') || undefined;
      return { moduleId: 'astrolabe', routeId, mapPlaceId: placeId };
    }
    if (host === 'chronos' || host === 'spectra') {
      const year = p.get('year') || p.get('epoch') || undefined;
      return { moduleId: 'spectra', spectraTab: path === 'epoch' || host === 'chronos' ? 'chronos' : undefined, chronosYear: year };
    }
    if (host === 'academy' || host === 'solstice' || host === 'tiro') {
      const packId = p.get('id') || p.get('pack') || undefined;
      return { moduleId: 'solstice', packId };
    }
    if (host === 'vesper' || host === 'sanctuary') {
      const book = p.get('book');
      const chapter = Number(p.get('chapter') || '1') || 1;
      const verse = p.get('verse') ? Number(p.get('verse')) : undefined;
      return { moduleId: 'vesper', bibleRef: book ? { book, chapter, verse } : undefined };
    }
    if (host === 'caelum' || host === 'almanac') {
      return { moduleId: 'almanac', constellation: p.get('constellation') || undefined };
    }
    if (host === 'nebula' || host === 'atelier') {
      return { moduleId: 'nebula', query: p.get('q') || undefined };
    }
  } catch {
    return null;
  }
  return null;
}
