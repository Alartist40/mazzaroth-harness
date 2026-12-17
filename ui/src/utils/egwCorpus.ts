export interface EgwCorpusBookMeta {
  id: string;
  title: string;
  book_id?: number;
  json_file: string;
  epub_file?: string;
  reader_url?: string;
  chapters: number;
  sections: number;
  chars?: number;
}

export interface EgwSection {
  id: string;
  title: string;
  text: string;
}

export interface EgwChapter {
  id: string;
  title: string;
  sections: EgwSection[];
}

export interface EgwContentDoc {
  id: string;
  title: string;
  category: string;
  provenance?: { source?: string; license?: string; license_url?: string };
  structure: EgwChapter[];
}

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

let devIndexCache: EgwCorpusBookMeta[] | null = null;
let comIndexCache: EgwCorpusBookMeta[] | null = null;
const docCache = new Map<string, EgwContentDoc>();

export async function loadEgwDevotionalIndex(): Promise<EgwCorpusBookMeta[]> {
  if (devIndexCache) return devIndexCache;
  try {
    const res = await fetch('/resources/catalogs/egw-devotionals/index.json');
    if (!res.ok) return [];
    const data = await res.json();
    devIndexCache = Array.isArray(data?.books) ? data.books : [];
    return devIndexCache;
  } catch {
    return [];
  }
}

export async function loadEgwDevotionalBook(meta: EgwCorpusBookMeta): Promise<EgwContentDoc | null> {
  const key = `dev:${meta.id}`;
  if (docCache.has(key)) return docCache.get(key)!;
  try {
    const res = await fetch(`/resources/catalogs/egw-devotionals/${meta.json_file}`);
    if (!res.ok) return null;
    const doc = (await res.json()) as EgwContentDoc;
    docCache.set(key, doc);
    return doc;
  } catch {
    return null;
  }
}

export function resolveDailyReading(
  doc: EgwContentDoc,
  monthName: string,
  day: number
): { chapterTitle: string; section: EgwSection } | null {
  const ch = doc.structure.find((c) => c.title.toLowerCase() === monthName.toLowerCase());
  const suffix = `, ${monthName} ${day}`;
  if (ch) {
    const exact = ch.sections.find((s) => s.title.endsWith(suffix) || s.title.includes(`${monthName} ${day}`));
    if (exact) return { chapterTitle: ch.title, section: exact };
    if (ch.sections[day - 1]) return { chapterTitle: ch.title, section: ch.sections[day - 1] };
    if (ch.sections[0]) return { chapterTitle: ch.title, section: ch.sections[0] };
  }
  const all = doc.structure.flatMap((c) => c.sections.map((s) => ({ chapterTitle: c.title, section: s })));
  if (!all.length) return null;
  const mIdx = Math.max(0, MONTHS.findIndex((m) => m === monthName));
  const doy = Math.min(all.length - 1, mIdx * 30 + Math.max(0, day - 1));
  return all[doy] || all[0];
}

export function flattenEgwSections(doc: EgwContentDoc): { chapterTitle: string; section: EgwSection }[] {
  return doc.structure.flatMap((c) => c.sections.map((s) => ({ chapterTitle: c.title, section: s })));
}

export async function loadVol7aAppendices(): Promise<EgwContentDoc | null> {
  const key = 'com:vol7a';
  if (docCache.has(key)) return docCache.get(key)!;
  try {
    const res = await fetch('/resources/catalogs/egw-commentaries/json/egw-commentary-sda-bible-commentary-vol-7a-egw.json');
    if (!res.ok) return null;
    const doc = (await res.json()) as EgwContentDoc;
    docCache.set(key, doc);
    return doc;
  } catch {
    return null;
  }
}

const KNOWN_BOOKS = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah',
  'Esther', 'Job', 'Psalms', 'Psalm', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah',
  'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah',
  'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi', 'Matthew', 'Mark',
  'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians',
  'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy',
  'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John',
  'Jude', 'Revelation',
];

export function extractScriptureRefs(text: string): { label: string; book: string; chapter: number; verse: number }[] {
  const re = new RegExp(`\\b(${KNOWN_BOOKS.join('|')})\\s+(\\d{1,3})(?::(\\d{1,3}))?`, 'g');
  const seen = new Set<string>();
  const out: { label: string; book: string; chapter: number; verse: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null && out.length < 10) {
    const rawBook = m[1] === 'Psalm' ? 'Psalms' : m[1];
    const ch = parseInt(m[2], 10);
    const v = m[3] ? parseInt(m[3], 10) : 1;
    const label = m[3] ? `${rawBook} ${ch}:${v}` : `${rawBook} ${ch}`;
    if (!seen.has(label)) {
      seen.add(label);
      out.push({ label, book: rawBook, chapter: ch, verse: v });
    }
  }
  return out;
}

export async function loadEgwCommentaryIndex(): Promise<EgwCorpusBookMeta[]> {
  if (comIndexCache) return comIndexCache;
  try {
    const res = await fetch('/resources/catalogs/egw-commentaries/index.json');
    if (!res.ok) return [];
    const data = await res.json();
    comIndexCache = Array.isArray(data?.books) ? data.books : [];
    return comIndexCache;
  } catch {
    return [];
  }
}

const BOOK_VOL_HINT: Array<{ vol: number; books: string[] }> = [
  { vol: 1, books: ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'] },
  { vol: 2, books: ['Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings'] },
  { vol: 3, books: ['1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon'] },
  { vol: 4, books: ['Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'] },
  { vol: 5, books: ['Matthew', 'Mark', 'Luke', 'John'] },
  { vol: 6, books: ['Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians'] },
  { vol: 7, books: ['Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'] },
];

export async function findEgwCommentaryForChapter(
  bookName: string,
  chapterNum: number
): Promise<{ volumeTitle: string; section: EgwSection; source?: string; epub_file?: string; reader_url?: string } | null> {
  const index = await loadEgwCommentaryIndex();
  if (!index.length) return null;
  const hint = BOOK_VOL_HINT.find((v) => v.books.some((b) => b.toLowerCase() === bookName.toLowerCase()));
  const candidates = hint ? index.filter((m) => m.id.includes(`vol-${hint.vol}-`)) : index;
  const searchList = candidates.length ? candidates : index;
  for (const meta of searchList) {
    const key = `com:${meta.id}`;
    let doc = docCache.get(key);
    if (!doc) {
      try {
        const res = await fetch(`/resources/catalogs/egw-commentaries/${meta.json_file}`);
        if (!res.ok) continue;
        doc = (await res.json()) as EgwContentDoc;
        docCache.set(key, doc);
      } catch {
        continue;
      }
    }
    const ch = doc.structure.find((c) => c.title.toLowerCase() === bookName.toLowerCase());
    if (!ch) continue;
    const sec = ch.sections.find((s) => s.title.toLowerCase() === `chapter ${chapterNum}`);
    if (sec) {
      return {
        volumeTitle: doc.title,
        section: sec,
        source: doc.provenance?.source,
        epub_file: meta.epub_file,
        reader_url: meta.reader_url,
      };
    }
  }
  return null;
}
