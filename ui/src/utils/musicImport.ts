import type { HymnEntry, NoteDurationType, NoteEvent } from '../workspaces/CadenceWorkspace';

const STEP_SEMITONES: Record<string, number> = {
  C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11,
};

function mapDurationType(beats: number, rawType?: string | null): NoteDurationType {
  const t = (rawType || '').toLowerCase();
  if (t === 'whole') return 'whole';
  if (t === 'half') return beats >= 2.8 ? 'dotted-half' : 'half';
  if (t === 'quarter') return beats >= 1.4 ? 'dotted-quarter' : 'quarter';
  if (t === 'eighth') return 'eighth';
  if (t === '16th' || t === 'sixteenth') return 'sixteenth';
  if (beats >= 3.5) return 'whole';
  if (beats >= 2.5) return 'dotted-half';
  if (beats >= 1.75) return 'half';
  if (beats >= 1.35) return 'dotted-quarter';
  if (beats >= 0.75) return 'quarter';
  if (beats >= 0.38) return 'eighth';
  return 'sixteenth';
}

export function parseMusicXmlToHymn(xmlText: string, fallbackTitle: string, number: number): HymnEntry {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  const title =
    doc.querySelector('work > work-title')?.textContent?.trim() ||
    doc.querySelector('movement-title')?.textContent?.trim() ||
    fallbackTitle;
  const composer = doc.querySelector('identification > creator[type="composer"]')?.textContent?.trim() || 'Imported MusicXML';
  const fifths = Number(doc.querySelector('attributes > key > fifths')?.textContent || '0') || 0;
  const beatsTop = Number(doc.querySelector('attributes > time > beats')?.textContent || '4') || 4;
  const beatType = Number(doc.querySelector('attributes > time > beat-type')?.textContent || '4') || 4;

  let divisions = 1;
  const notes: NoteEvent[] = [];
  const lyrics: string[] = [];

  for (const measure of Array.from(doc.querySelectorAll('part:first-of-type > measure'))) {
    const divEl = measure.querySelector('attributes > divisions');
    if (divEl?.textContent) divisions = Math.max(1, Number(divEl.textContent) || 1);

    for (const noteEl of Array.from(measure.querySelectorAll(':scope > note'))) {
      if (noteEl.querySelector('chord')) continue; // keep primary melody line clean
      const durVal = Number(noteEl.querySelector('duration')?.textContent || String(divisions)) || divisions;
      const beats = Math.max(0.25, Math.round((durVal / divisions) * 4) / 4);
      const rawType = noteEl.querySelector('type')?.textContent;
      const syl = noteEl.querySelector('lyric > text')?.textContent?.trim();
      if (syl) lyrics.push(syl);

      if (noteEl.querySelector('rest')) {
        notes.push({ midi: null, beats, durationType: mapDurationType(beats, rawType) });
        continue;
      }

      const step = noteEl.querySelector('pitch > step')?.textContent?.trim().toUpperCase() || 'C';
      const alter = Number(noteEl.querySelector('pitch > alter')?.textContent || '0') || 0;
      const octave = Number(noteEl.querySelector('pitch > octave')?.textContent || '4') || 4;
      const midi = (octave + 1) * 12 + (STEP_SEMITONES[step] ?? 0) + alter;

      notes.push({
        midi: Math.max(36, Math.min(96, midi)),
        beats,
        durationType: mapDurationType(beats, rawType),
        syllable: syl || undefined,
        accidental: alter > 0 ? 'sharp' : alter < 0 ? 'flat' : undefined,
      });
    }
  }

  return {
    number,
    title,
    keySignature: `${fifths === 0 ? 'C' : fifths > 0 ? `${fifths}♯` : `${Math.abs(fifths)}♭`} Major`,
    keySharpsFlats: fifths,
    timeSignature: [beatsTop, beatType],
    defaultTempo: 96,
    authorMeta: composer,
    chordPads: ['C', 'F', 'G', 'Am'],
    parts: { S: notes.length ? notes.slice(0, 128) : [{ midi: 60, beats: 1, durationType: 'quarter' }] },
    verses: lyrics.length ? [[lyrics.join(' ')]] : [['Imported MusicXML digital score.']],
  };
}

export function parseMidiToHymn(bytes: Uint8Array, title: string, number: number): HymnEntry {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 0;
  const readStr = (n: number) => {
    const s = String.fromCharCode(...bytes.slice(pos, pos + n));
    pos += n;
    return s;
  };
  const readU32 = () => { const v = view.getUint32(pos); pos += 4; return v; };
  const readU16 = () => { const v = view.getUint16(pos); pos += 2; return v; };
  const readVar = () => {
    let v = 0;
    while (pos < bytes.length) {
      const b = bytes[pos++];
      v = (v << 7) | (b & 0x7f);
      if ((b & 0x80) === 0) break;
    }
    return v;
  };

  if (bytes.length < 14 || readStr(4) !== 'MThd') {
    throw new Error('Invalid MIDI header');
  }
  const hdrLen = readU32();
  pos += 4; // format + ntrks
  const division = Math.max(1, readU16());
  pos = 8 + hdrLen;

  const events: { tick: number; midi: number }[] = [];
  let lastTick = 0;
  while (pos + 8 <= bytes.length) {
    const chunkId = readStr(4);
    const chunkLen = readU32();
    const end = Math.min(bytes.length, pos + chunkLen);
    if (chunkId === 'MTrk') {
      let tick = 0;
      let runningStatus = 0;
      while (pos < end) {
        tick += readVar();
        if (tick > lastTick) lastTick = tick;
        let st = bytes[pos];
        if (st < 0x80) {
          st = runningStatus;
        } else {
          pos++;
          if (st < 0xf0) runningStatus = st;
        }
        const kind = st & 0xf0;
        if (kind === 0x90) {
          const note = bytes[pos++];
          const vel = bytes[pos++];
          if (vel > 0) events.push({ tick, midi: note });
        } else if (kind === 0x80 || kind === 0xa0 || kind === 0xb0 || kind === 0xe0) {
          pos += 2;
        } else if (kind === 0xc0 || kind === 0xd0) {
          pos += 1;
        } else if (st === 0xff) {
          pos++;
          const len = readVar();
          pos += len;
        } else if (st === 0xf0 || st === 0xf7) {
          const len = readVar();
          pos += len;
        } else {
          break;
        }
      }
    }
    pos = end;
  }

  events.sort((a, b) => a.tick - b.tick);
  const notes: NoteEvent[] = [];
  for (let i = 0; i < Math.min(events.length, 128); i++) {
    const nextTick =
      i + 1 < events.length
        ? events[i + 1].tick
        : lastTick > events[i].tick
        ? lastTick
        : events[i].tick + division;
    const rawBeats = Math.max(0.25, (nextTick - events[i].tick) / division);
    const beats = Math.min(4, Math.max(0.25, Math.round(rawBeats * 4) / 4));
    notes.push({
      midi: Math.max(36, Math.min(96, events[i].midi)),
      beats,
      durationType: mapDurationType(beats),
    });
  }

  return {
    number,
    title,
    keySignature: 'C Major',
    keySharpsFlats: 0,
    timeSignature: [4, 4],
    defaultTempo: 100,
    authorMeta: 'Imported Standard MIDI',
    chordPads: ['C', 'F', 'G', 'Am'],
    parts: { S: notes.length ? notes : [{ midi: 60, beats: 1, durationType: 'quarter' }] },
    verses: [['Imported Standard MIDI file.']],
  };
}

export async function transcribeSheetImageViaRustOmr(file: File, nextNumber: number): Promise<{ hymn: HymnEntry; ms: number; staves: number }> {
  const bitmap = await createImageBitmap(file);
  const maxW = 1200;
  const scale = bitmap.width > maxW ? maxW / bitmap.width : 1;
  const w = Math.max(32, Math.round(bitmap.width * scale));
  const h = Math.max(32, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  ctx.drawImage(bitmap, 0, 0, w, h);
  const rgba = ctx.getImageData(0, 0, w, h).data;
  const luma = new Uint8Array(w * h);
  for (let i = 0; i < luma.length; i++) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    luma[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  }
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < luma.length; i += chunk) {
    bin += String.fromCharCode(...luma.subarray(i, i + chunk));
  }
  const luma_b64 = btoa(bin);
  const title = file.name.replace(/\.[^.]+$/, '');
  const resp = await fetch('/api/cadence/omr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, width: w, height: h, luma_b64 }),
  });
  if (!resp.ok) throw new Error(await resp.text());
  const data = (await resp.json()) as {
    title: string;
    staves_detected: number;
    notes: { midi: number; beats: number; duration_type: string; staff_part?: string; beat_index?: number }[];
    ms: number;
  };
  const toEvent = (n: { midi: number; beats: number; duration_type: string }): NoteEvent => ({
    midi: n.midi,
    beats: n.beats,
    durationType: mapDurationType(n.beats, n.duration_type),
  });

  // Group into beat-aligned S/A/T/B columns so all 4 voices stay in exact time sync
  const beatMap = new Map<number, { S?: NoteEvent; A?: NoteEvent; T?: NoteEvent; B?: NoteEvent }>();
  data.notes.forEach((n, idx) => {
    const bIdx = n.beat_index ?? idx;
    const slot = beatMap.get(bIdx) || {};
    const part = (n.staff_part || 'S') as 'S' | 'A' | 'T' | 'B';
    if (!slot[part]) slot[part] = toEvent(n);
    beatMap.set(bIdx, slot);
  });

  const sortedKeys = Array.from(beatMap.keys()).sort((a, b) => a - b).slice(0, 128);
  const sNotes: NoteEvent[] = [];
  const aNotes: NoteEvent[] = [];
  const tNotes: NoteEvent[] = [];
  const bNotes: NoteEvent[] = [];
  let hasA = false, hasT = false, hasB = false;

  for (const k of sortedKeys) {
    const slot = beatMap.get(k)!;
    const lead = slot.S || slot.A || slot.T || slot.B;
    const beats = lead?.beats || 1;
    const dur = lead?.durationType || 'quarter';
    sNotes.push(slot.S || { midi: null, beats, durationType: dur });
    aNotes.push(slot.A || { midi: null, beats, durationType: dur });
    tNotes.push(slot.T || { midi: null, beats, durationType: dur });
    bNotes.push(slot.B || { midi: null, beats, durationType: dur });
    if (slot.A) hasA = true;
    if (slot.T) hasT = true;
    if (slot.B) hasB = true;
  }

  return {
    ms: data.ms,
    staves: data.staves_detected,
    hymn: {
      number: nextNumber,
      title: data.title || title,
      keySignature: 'C Major',
      keySharpsFlats: 0,
      timeSignature: [4, 4],
      defaultTempo: 92,
      authorMeta: `Pure-Rust OMR (${data.staves_detected} staves · ${data.ms}ms)`,
      chordPads: ['C', 'F', 'G', 'Am'],
      parts: {
        S: sNotes.length ? sNotes : [{ midi: 60, beats: 1, durationType: 'quarter' }],
        ...(hasA ? { A: aNotes } : {}),
        ...(hasT ? { T: tNotes } : {}),
        ...(hasB ? { B: bNotes } : {}),
      },
      verses: [[`Scanned via Mazzaroth Pure-Rust OMR (${data.notes.length} notes detected in ${data.ms}ms).`]],
    },
  };
}

export async function sendEsp32LedPacket(
  writer: WritableStreamDefaultWriter<Uint8Array> | null,
  midi: number,
  on: boolean
): Promise<void> {
  if (!writer) return;
  const ledIdx = Math.max(0, Math.min(87, midi - 21));
  const pkt = on ? new Uint8Array([0xaa, ledIdx, 240, 204, 102]) : new Uint8Array([0xaa, ledIdx, 0, 0, 0]);
  try {
    await writer.write(pkt);
  } catch {
    // ignore serial disconnect
  }
}
