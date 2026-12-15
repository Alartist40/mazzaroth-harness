import type { HymnEntry, NoteEvent } from '../workspaces/CadenceWorkspace';

export type InstrumentVoice =
  | 'PIPE ORGAN'
  | 'GRAND PIANO'
  | 'HARPSICHORD'
  | 'WARM STRINGS'
  | 'CHOIR PAD'
  | 'CELESTA CHIME'
  | 'ACOUSTIC GUITAR'
  | 'BRASS ENSEMBLE'
  | 'WOODWIND FLUTE'
  | 'WARM MARIMBA'
  | 'CARILLON BELLS'
  | 'REED HARMONIUM'
  | 'MELLOTRON FLUTE'
  | 'BASS PEDAL';

export const INSTRUMENT_VOICES: InstrumentVoice[] = [
  'PIPE ORGAN',
  'GRAND PIANO',
  'HARPSICHORD',
  'WARM STRINGS',
  'CHOIR PAD',
  'CELESTA CHIME',
  'ACOUSTIC GUITAR',
  'BRASS ENSEMBLE',
  'WOODWIND FLUTE',
  'WARM MARIMBA',
  'CARILLON BELLS',
  'REED HARMONIUM',
  'MELLOTRON FLUTE',
  'BASS PEDAL',
];

export function midiToFreq(midi: number, transpose = 0): number {
  return 440 * Math.pow(2, (midi + transpose - 69) / 12);
}

interface VoicePartial {
  mult: number;
  type: OscillatorType;
  amp: number;
  detune?: number;
}

const VOICE_PARTIALS: Record<InstrumentVoice, VoicePartial[]> = {
  'PIPE ORGAN': [
    { mult: 1.0, type: 'sine', amp: 0.65 },
    { mult: 2.0, type: 'sine', amp: 0.34 },
    { mult: 3.0, type: 'sine', amp: 0.16 },
    { mult: 4.0, type: 'sine', amp: 0.12 },
  ],
  'GRAND PIANO': [
    { mult: 1.0, type: 'triangle', amp: 0.72, detune: -1.5 },
    { mult: 1.0, type: 'sine', amp: 0.45, detune: 1.5 },
    { mult: 2.0, type: 'sine', amp: 0.28 },
    { mult: 3.0, type: 'sine', amp: 0.11 },
    { mult: 4.0, type: 'sine', amp: 0.05 },
  ],
  HARPSICHORD: [
    { mult: 1.0, type: 'sawtooth', amp: 0.42 },
    { mult: 2.0, type: 'triangle', amp: 0.34 },
    { mult: 3.0, type: 'sine', amp: 0.18 },
  ],
  'WARM STRINGS': [
    { mult: 1.0, type: 'sawtooth', amp: 0.36, detune: -6 },
    { mult: 1.0, type: 'sawtooth', amp: 0.36, detune: 6 },
    { mult: 2.0, type: 'sine', amp: 0.22 },
  ],
  'CHOIR PAD': [
    { mult: 1.0, type: 'sine', amp: 0.68, detune: -3 },
    { mult: 1.0, type: 'triangle', amp: 0.38, detune: 3 },
    { mult: 2.0, type: 'sine', amp: 0.24 },
  ],
  'CELESTA CHIME': [
    { mult: 1.0, type: 'sine', amp: 0.75 },
    { mult: 2.0, type: 'sine', amp: 0.30 },
    { mult: 3.98, type: 'sine', amp: 0.12 },
  ],
  'ACOUSTIC GUITAR': [
    { mult: 1.0, type: 'triangle', amp: 0.70 },
    { mult: 2.0, type: 'sine', amp: 0.36 },
    { mult: 3.0, type: 'sine', amp: 0.18 },
    { mult: 4.0, type: 'sine', amp: 0.08 },
  ],
  'BRASS ENSEMBLE': [
    { mult: 1.0, type: 'sawtooth', amp: 0.48, detune: -3 },
    { mult: 1.0, type: 'sawtooth', amp: 0.44, detune: 3 },
    { mult: 2.0, type: 'triangle', amp: 0.20 },
  ],
  'WOODWIND FLUTE': [
    { mult: 1.0, type: 'sine', amp: 0.80 },
    { mult: 2.0, type: 'sine', amp: 0.16 },
    { mult: 3.0, type: 'sine', amp: 0.05 },
  ],
  'WARM MARIMBA': [
    { mult: 1.0, type: 'sine', amp: 0.85 },
    { mult: 4.0, type: 'sine', amp: 0.22 },
  ],
  'CARILLON BELLS': [
    { mult: 1.0, type: 'sine', amp: 0.72 },
    { mult: 2.0, type: 'sine', amp: 0.35 },
    { mult: 2.4, type: 'sine', amp: 0.18 },
    { mult: 4.0, type: 'sine', amp: 0.14 },
  ],
  'REED HARMONIUM': [
    { mult: 1.0, type: 'sawtooth', amp: 0.44 },
    { mult: 2.0, type: 'triangle', amp: 0.36 },
    { mult: 3.0, type: 'sine', amp: 0.22 },
  ],
  'MELLOTRON FLUTE': [
    { mult: 1.0, type: 'sine', amp: 0.72, detune: -4 },
    { mult: 1.0, type: 'triangle', amp: 0.32, detune: 4 },
    { mult: 2.0, type: 'sine', amp: 0.18 },
  ],
  'BASS PEDAL': [
    { mult: 0.5, type: 'sine', amp: 0.75 },
    { mult: 1.0, type: 'triangle', amp: 0.50 },
    { mult: 2.0, type: 'sine', amp: 0.18 },
  ],
};

/**
 * Compute consonant diatonic Alto (a 3rd below in key) and Bass (root/octave below)
 * so single-line scores harmonize cleanly without chromatic clashes.
 */
export function getDiatonicHarmony(midi: number, keySharpsFlats = 0): { alto: number; bass: number } {
  const tonic = (keySharpsFlats * 7 + 120) % 12;
  const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11];
  const scalePcs = MAJOR_INTERVALS.map((i) => (tonic + i) % 12);
  const pc = ((midi % 12) + 12) % 12;
  let deg = scalePcs.indexOf(pc);
  if (deg === -1) {
    deg = scalePcs.reduce((best, s, idx) => (Math.abs(s - pc) < Math.abs(scalePcs[best] - pc) ? idx : best), 0);
  }
  const thirdBelowDeg = (deg + 5) % 7; // diatonic 3rd below = 5 steps up mod 7, -12
  let alto = midi - ((pc - scalePcs[thirdBelowDeg] + 12) % 12);
  if (alto >= midi) alto -= 12;
  if (midi - alto > 5) alto += 12;
  if (alto >= midi) alto = midi - 3;
  const bass = Math.max(36, midi - 12);
  return { alto: Math.max(48, alto), bass };
}

export interface SanctuaryAudioBus {
  ctx: AudioContext;
  bus: GainNode;
  dryGain: GainNode;
  wetGain: GainNode;
}

export function createSanctuaryBus(reverbWet = 0.28): SanctuaryAudioBus {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  comp.connect(ctx.destination);

  const dryGain = ctx.createGain();
  dryGain.gain.value = 0.78;
  dryGain.connect(comp);

  const wetGain = ctx.createGain();
  wetGain.gain.value = reverbWet;
  const irLen = Math.floor(ctx.sampleRate * 1.45);
  const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = irBuf.getChannelData(ch);
    for (let i = 0; i < irLen; i++) {
      const decay = Math.pow(1 - i / irLen, 2.6);
      d[i] = (Math.random() * 2 - 1) * decay * (i < 180 ? 0.3 : 1.0);
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = irBuf;
  conv.connect(wetGain);
  wetGain.connect(comp);

  const bus = ctx.createGain();
  bus.connect(dryGain);
  bus.connect(conv);

  return { ctx, bus, dryGain, wetGain };
}

export function playExpressiveVoice(
  audio: SanctuaryAudioBus,
  instrument: InstrumentVoice,
  midi: number,
  transpose: number,
  durationSec = 0.65,
  gainLevel = 0.12
): void {
  const { ctx, bus } = audio;
  if (ctx.state === 'suspended') ctx.resume();
  const now = ctx.currentTime;
  const freq = midiToFreq(midi, transpose);
  const partials = VOICE_PARTIALS[instrument] || VOICE_PARTIALS['PIPE ORGAN'];

  const master = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = instrument === 'CHOIR PAD' ? 'bandpass' : 'lowpass';

  if (instrument === 'GRAND PIANO' || instrument === 'HARPSICHORD' || instrument === 'ACOUSTIC GUITAR') {
    const startCut = instrument === 'HARPSICHORD' ? 3800 : instrument === 'ACOUSTIC GUITAR' ? 2900 : 2600;
    filter.frequency.setValueAtTime(startCut, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + Math.max(0.18, durationSec));
  } else if (instrument === 'BRASS ENSEMBLE') {
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + Math.min(0.14, durationSec * 0.4));
    filter.frequency.exponentialRampToValueAtTime(900, now + durationSec);
  } else if (instrument === 'CHOIR PAD') {
    filter.frequency.setValueAtTime(Math.min(1400, Math.max(550, freq * 2.2)), now);
    filter.Q.value = 1.4;
  } else if (instrument === 'WARM STRINGS') {
    filter.frequency.setValueAtTime(1450, now);
  } else if (instrument === 'WARM MARIMBA') {
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + Math.min(0.28, durationSec));
  } else {
    filter.frequency.setValueAtTime(instrument === 'PIPE ORGAN' ? 2200 : 3000, now);
  }

  const attack =
    instrument === 'WARM STRINGS' || instrument === 'CHOIR PAD'
      ? Math.min(0.16, durationSec * 0.35)
      : instrument === 'BRASS ENSEMBLE' || instrument === 'WOODWIND FLUTE'
      ? 0.045
      : instrument === 'PIPE ORGAN'
      ? 0.035
      : 0.006;

  const tail =
    instrument === 'GRAND PIANO' || instrument === 'WARM STRINGS' || instrument === 'ACOUSTIC GUITAR'
      ? durationSec * 1.18
      : instrument === 'WARM MARIMBA'
      ? Math.min(durationSec, 0.45)
      : durationSec;

  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(gainLevel, now + attack);
  master.gain.exponentialRampToValueAtTime(0.0006, now + tail);

  filter.connect(master);
  master.connect(bus);

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = p.type;
    osc.frequency.setValueAtTime(freq * p.mult, now);
    if (p.detune) osc.detune.setValueAtTime(p.detune, now);
    g.gain.setValueAtTime(p.amp, now);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    osc.stop(now + tail + 0.04);
  }
}

function writeVarLen(val: number): number[] {
  const bytes: number[] = [];
  let v = Math.max(0, Math.round(val));
  bytes.unshift(v & 0x7f);
  while ((v >>= 7) > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
  }
  return bytes;
}

export function exportHymnToMidiBytes(hymn: HymnEntry, notesOverride?: NoteEvent[]): Uint8Array {
  const ppqn = 480;
  const notes = notesOverride || hymn.parts.S;
  const track: number[] = [];

  // Set Tempo meta event
  const usPerBeat = Math.round(60_000_000 / Math.max(40, hymn.defaultTempo));
  track.push(0x00, 0xff, 0x51, 0x03, (usPerBeat >> 16) & 0xff, (usPerBeat >> 8) & 0xff, usPerBeat & 0xff);

  let pendingDelta = 0;
  for (const ev of notes) {
    const ticks = Math.max(60, Math.round(ev.beats * ppqn));
    if (ev.midi === null) {
      pendingDelta += ticks;
      continue;
    }
    const pitch = Math.max(21, Math.min(108, ev.midi));
    track.push(...writeVarLen(pendingDelta), 0x90, pitch, 96);
    track.push(...writeVarLen(ticks), 0x80, pitch, 0);
    pendingDelta = 0;
  }

  track.push(0x00, 0xff, 0x2f, 0x00); // End of Track

  const len = track.length;
  const header = [
    0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, (ppqn >> 8) & 0xff, ppqn & 0xff,
    0x4d, 0x54, 0x72, 0x6b, (len >> 24) & 0xff, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff,
  ];
  return new Uint8Array([...header, ...track]);
}
