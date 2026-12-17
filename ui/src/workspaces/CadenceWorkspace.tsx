import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSuite } from '../context/SuiteContext';
import { awardHabitsXp } from '../utils/habitsReward';
import { usePersistedState } from '../hooks/usePersistedState';
import {
  parseMidiToHymn,
  parseMusicXmlToHymn,
  sendEsp32LedPacket,
  transcribeSheetImageViaRustOmr,
} from '../utils/musicImport';
import {
  INSTRUMENT_VOICES,
  createSanctuaryBus,
  exportHymnToMidiBytes,
  getDiatonicHarmony,
  midiToFreq,
  playExpressiveVoice,
  type InstrumentVoice,
  type SanctuaryAudioBus,
} from '../utils/cadenceAudio';

export type { InstrumentVoice };

const Play = ({ className = "w-4 h-4" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>;
const Pause = ({ className = "w-4 h-4" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>;
const Square = ({ className = "w-4 h-4" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><rect x="5" y="5" width="14" height="14"/></svg>;
const Search = ({ className = "w-4 h-4" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const RotateCcw = ({ className = "w-4 h-4" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>;

// ============================================================================
// TYPES, INTERFACES & MUSICAL CONSTANTS
// ============================================================================

export type StudioTab = 'hymnal' | 'keyboard' | 'metronome' | 'ear-training' | 'archive';
export type NoteDurationType =
  | 'breve'
  | 'whole'
  | 'dotted-half'
  | 'half'
  | 'dotted-quarter'
  | 'quarter'
  | 'dotted-eighth'
  | 'eighth'
  | 'triplet'
  | 'sixteenth'
  | 'thirty-second';
export type AccidentalType = 'sharp' | 'flat' | 'natural';
export type ArticulationType = 'fermata' | 'accent' | 'staccato' | 'tenuto';
export type DynamicMarking = 'p' | 'mp' | 'mf' | 'f';

export interface NoteEvent {
  midi: number | null;
  beats: number;
  durationType?: NoteDurationType;
  syllable?: string;
  accidental?: AccidentalType;
  articulation?: ArticulationType;
  tieToNext?: boolean;
  dynamic?: DynamicMarking;
}

export interface HymnEntry {
  number: number;
  title: string;
  keySignature: string;
  keySharpsFlats: number;
  timeSignature: [number, number];
  defaultTempo: number;
  authorMeta: string;
  chordPads: string[];
  parts: {
    S: NoteEvent[];
    A?: NoteEvent[];
    T?: NoteEvent[];
    B?: NoteEvent[];
  };
  verses: string[][];
}

const CHORD_VOICINGS: Record<string, number[]> = {
  C: [48, 60, 64, 67],
  F: [53, 60, 65, 69],
  G: [43, 59, 62, 67],
  G7: [43, 59, 62, 65],
  Am: [45, 60, 64, 69],
  D: [50, 62, 66, 69],
  D7: [50, 60, 66, 69],
  Em: [52, 59, 64, 67],
  Eb: [51, 63, 67, 70],
  Bb: [46, 58, 62, 65],
};

const KEYBOARD_NOTES = [
  { note: 'C4', midi: 60, isBlack: false, keyHint: 'A' },
  { note: 'C#4', midi: 61, isBlack: true, keyHint: 'W' },
  { note: 'D4', midi: 62, isBlack: false, keyHint: 'S' },
  { note: 'D#4', midi: 63, isBlack: true, keyHint: 'E' },
  { note: 'E4', midi: 64, isBlack: false, keyHint: 'D' },
  { note: 'F4', midi: 65, isBlack: false, keyHint: 'F' },
  { note: 'F#4', midi: 66, isBlack: true, keyHint: 'T' },
  { note: 'G4', midi: 67, isBlack: false, keyHint: 'G' },
  { note: 'G#4', midi: 68, isBlack: true, keyHint: 'Y' },
  { note: 'A4', midi: 69, isBlack: false, keyHint: 'H' },
  { note: 'A#4', midi: 70, isBlack: true, keyHint: 'U' },
  { note: 'B4', midi: 71, isBlack: false, keyHint: 'J' },
  { note: 'C5', midi: 72, isBlack: false, keyHint: 'K' },
  { note: 'D5', midi: 74, isBlack: false, keyHint: 'L' },
  { note: 'E5', midi: 76, isBlack: false, keyHint: ';' },
];

const REFERENCE_PITCHES = [
  { label: 'C4', midi: 60, freq: 261.63 },
  { label: 'D4', midi: 62, freq: 293.66 },
  { label: 'E4', midi: 64, freq: 329.63 },
  { label: 'F4', midi: 65, freq: 349.23 },
  { label: 'G4', midi: 67, freq: 392.0 },
  { label: 'A4', midi: 69, freq: 440.0 },
  { label: 'B4', midi: 71, freq: 493.88 },
  { label: 'C5', midi: 72, freq: 523.25 },
  { label: 'E2 (Gtr)', midi: 40, freq: 82.41 },
  { label: 'A2 (Gtr)', midi: 45, freq: 110.0 },
  { label: 'D3 (Gtr)', midi: 50, freq: 146.83 },
  { label: 'G3 (Vln)', midi: 55, freq: 196.0 },
];

const EAR_CHALLENGES = [
  { name: 'Perfect 5th', offsets: [0, 7] },
  { name: 'Major 3rd', offsets: [0, 4] },
  { name: 'Minor 3rd', offsets: [0, 3] },
  { name: 'Perfect 4th', offsets: [0, 5] },
  { name: 'Octave', offsets: [0, 12] },
  { name: 'Major Triad', offsets: [0, 4, 7] },
  { name: 'Minor Triad', offsets: [0, 3, 7] },
  { name: 'Major 6th', offsets: [0, 9] },
];

const HYMNAL_CATALOG: HymnEntry[] = [
  {
    number: 1,
    title: 'Notation Study — Note Values & Symbols',
    keySignature: 'G Major',
    keySharpsFlats: 1,
    timeSignature: [4, 4],
    defaultTempo: 96,
    authorMeta: 'Engraving Reference (4/4)',
    chordPads: ['G', 'G7', 'C', 'G', 'Em', 'D7', 'G'],
    parts: {
      S: [
        { midi: 62, beats: 1, durationType: 'quarter', syllable: 'Quar-', dynamic: 'mf' },
        { midi: 67, beats: 2, durationType: 'half', syllable: 'ter', tieToNext: true },
        { midi: 67, beats: 1, durationType: 'quarter', syllable: 'tied,' },
        { midi: 71, beats: 1.5, durationType: 'dotted-quarter', syllable: 'Dot-', articulation: 'accent' },
        { midi: 69, beats: 0.5, durationType: 'eighth', syllable: 'ted' },
        { midi: 67, beats: 0.25, durationType: 'sixteenth', syllable: 'six-' },
        { midi: 69, beats: 0.25, durationType: 'sixteenth', syllable: 'teenth' },
        { midi: 71, beats: 0.5, durationType: 'eighth', syllable: 'run' },
        { midi: 72, beats: 0.5, durationType: 'eighth', syllable: 'up,' },
        { midi: 74, beats: 3, durationType: 'dotted-half', syllable: 'Half+', dynamic: 'f' },
        { midi: null, beats: 1, durationType: 'quarter', syllable: '(rest)' },
        { midi: 73, beats: 1, durationType: 'quarter', accidental: 'sharp', syllable: 'C#' },
        { midi: 72, beats: 1, durationType: 'quarter', accidental: 'natural', syllable: 'C♮' },
        { midi: 70, beats: 1, durationType: 'quarter', accidental: 'flat', syllable: 'Bb', articulation: 'staccato' },
        { midi: 69, beats: 1, durationType: 'quarter', syllable: 'A-', articulation: 'tenuto' },
        { midi: 67, beats: 4, durationType: 'whole', syllable: 'Whole.', articulation: 'fermata', dynamic: 'p' },
      ],
      A: [
        { midi: 59, beats: 1 },
        { midi: 62, beats: 2 },
        { midi: 62, beats: 1 },
        { midi: 67, beats: 1.5 },
        { midi: 66, beats: 0.5 },
        { midi: 64, beats: 0.25 },
        { midi: 64, beats: 0.25 },
        { midi: 67, beats: 0.5 },
        { midi: 67, beats: 0.5 },
        { midi: 69, beats: 3 },
        { midi: null, beats: 1 },
        { midi: 69, beats: 1 },
        { midi: 67, beats: 1 },
        { midi: 65, beats: 1 },
        { midi: 64, beats: 1 },
        { midi: 62, beats: 4 },
      ],
      B: [
        { midi: 43, beats: 1 },
        { midi: 43, beats: 2 },
        { midi: 43, beats: 1 },
        { midi: 43, beats: 1.5 },
        { midi: 45, beats: 0.5 },
        { midi: 47, beats: 0.25 },
        { midi: 47, beats: 0.25 },
        { midi: 48, beats: 0.5 },
        { midi: 48, beats: 0.5 },
        { midi: 50, beats: 3 },
        { midi: null, beats: 1 },
        { midi: 45, beats: 1 },
        { midi: 48, beats: 1 },
        { midi: 46, beats: 1 },
        { midi: 50, beats: 1 },
        { midi: 43, beats: 4 },
      ],
    },
    verses: [
      [
        'Whole, dotted half, half, dotted quarter, quarter, eighth & sixteenth values,',
        'With accidentals, rests, dynamics, ties, and fermatas engraved above.',
      ],
      [
        'Click any symbol in the Notation Palette below to insert or audition,',
        'Or click any engraved note on the staff to jump directly to that beat.',
      ],
    ],
  },
  {
    number: 2,
    title: 'Morning Chorale in C',
    keySignature: 'C Major',
    keySharpsFlats: 0,
    timeSignature: [4, 4],
    defaultTempo: 88,
    authorMeta: 'Original Four-Part Study (4/4)',
    chordPads: ['C', 'F', 'G', 'Am', 'F', 'G7', 'C'],
    parts: {
      S: [
        { midi: 64, beats: 1, durationType: 'quarter', syllable: '1.' },
        { midi: 67, beats: 1, durationType: 'quarter', syllable: '2.' },
        { midi: 72, beats: 2, durationType: 'half', syllable: '3–4' },
        { midi: 71, beats: 1, durationType: 'quarter', syllable: '1.' },
        { midi: 69, beats: 1, durationType: 'quarter', syllable: '2.' },
        { midi: 67, beats: 2, durationType: 'half', syllable: '3–4' },
        { midi: 69, beats: 0.5, durationType: 'eighth', syllable: '1' },
        { midi: 71, beats: 0.5, durationType: 'eighth', syllable: '&' },
        { midi: 72, beats: 1, durationType: 'quarter', syllable: '2.' },
        { midi: 67, beats: 1, durationType: 'quarter', syllable: '3.' },
        { midi: 65, beats: 1, durationType: 'quarter', syllable: '4.' },
        { midi: 64, beats: 4, durationType: 'whole', syllable: '1–4', articulation: 'fermata' },
      ],
      A: [
        { midi: 60, beats: 1 },
        { midi: 64, beats: 1 },
        { midi: 67, beats: 2 },
        { midi: 67, beats: 1 },
        { midi: 65, beats: 1 },
        { midi: 64, beats: 2 },
        { midi: 65, beats: 0.5 },
        { midi: 65, beats: 0.5 },
        { midi: 64, beats: 1 },
        { midi: 64, beats: 1 },
        { midi: 62, beats: 1 },
        { midi: 60, beats: 4 },
      ],
      B: [
        { midi: 48, beats: 1 },
        { midi: 48, beats: 1 },
        { midi: 52, beats: 2 },
        { midi: 55, beats: 1 },
        { midi: 53, beats: 1 },
        { midi: 48, beats: 2 },
        { midi: 53, beats: 0.5 },
        { midi: 53, beats: 0.5 },
        { midi: 48, beats: 1 },
        { midi: 43, beats: 1 },
        { midi: 43, beats: 1 },
        { midi: 48, beats: 4 },
      ],
    },
    verses: [
      [
        '[Verse 1 placeholder — connect your hymnal JSON/SQLite backend here]',
        'Each note maps cleanly to SATB MIDI voices and beat durations.',
      ],
    ],
  },
  {
    number: 3,
    title: 'Evening Canticle in F',
    keySignature: 'F Major',
    keySharpsFlats: -1,
    timeSignature: [3, 4],
    defaultTempo: 84,
    authorMeta: 'Triple Meter Study (3/4)',
    chordPads: ['F', 'Bb', 'C', 'F', 'Bb', 'C', 'F'],
    parts: {
      S: [
        { midi: 65, beats: 1, durationType: 'quarter', syllable: '1' },
        { midi: 69, beats: 2, durationType: 'half', syllable: '2–3' },
        { midi: 70, beats: 1, durationType: 'quarter', syllable: '1' },
        { midi: 72, beats: 2, durationType: 'half', syllable: '2–3' },
        { midi: 74, beats: 1.5, durationType: 'dotted-quarter', syllable: '1–2' },
        { midi: 72, beats: 0.5, durationType: 'eighth', syllable: '&' },
        { midi: 69, beats: 1, durationType: 'quarter', syllable: '3' },
        { midi: 65, beats: 3, durationType: 'dotted-half', syllable: '1–3', articulation: 'fermata' },
      ],
      A: [
        { midi: 60, beats: 1 },
        { midi: 65, beats: 2 },
        { midi: 65, beats: 1 },
        { midi: 67, beats: 2 },
        { midi: 69, beats: 1.5 },
        { midi: 67, beats: 0.5 },
        { midi: 65, beats: 1 },
        { midi: 60, beats: 3 },
      ],
      B: [
        { midi: 41, beats: 1 },
        { midi: 41, beats: 2 },
        { midi: 46, beats: 1 },
        { midi: 48, beats: 2 },
        { midi: 46, beats: 1.5 },
        { midi: 48, beats: 0.5 },
        { midi: 48, beats: 1 },
        { midi: 41, beats: 3 },
      ],
    },
    verses: [
      [
        '[Verse 1 placeholder — 3/4 triple-meter cadence template]',
        'Supports automatic barline grouping across any time signature.',
      ],
    ],
  },
  {
    number: 4,
    title: 'Praise God, From Whom All Blessings Flow (Old 100th)',
    keySignature: 'G Major',
    keySharpsFlats: 1,
    timeSignature: [4, 4],
    defaultTempo: 88,
    authorMeta: 'Louis Bourgeois (1551) · Public Domain',
    chordPads: ['G', 'D7', 'Em', 'C', 'G'],
    parts: {
      S: [
        { midi: 67, beats: 2, durationType: 'half', syllable: 'Praise', dynamic: 'mf' },
        { midi: 67, beats: 1, durationType: 'quarter', syllable: 'God,' },
        { midi: 66, beats: 1, durationType: 'quarter', syllable: 'from' },
        { midi: 64, beats: 1, durationType: 'quarter', syllable: 'whom' },
        { midi: 62, beats: 1, durationType: 'quarter', syllable: 'all' },
        { midi: 67, beats: 1, durationType: 'quarter', syllable: 'bless-' },
        { midi: 69, beats: 1, durationType: 'quarter', syllable: 'ings' },
        { midi: 71, beats: 3, durationType: 'dotted-half', syllable: 'flow;', articulation: 'fermata' },
        { midi: 71, beats: 1, durationType: 'quarter', syllable: 'Praise' },
        { midi: 71, beats: 1, durationType: 'quarter', syllable: 'Him,' },
        { midi: 71, beats: 1, durationType: 'quarter', syllable: 'all' },
        { midi: 69, beats: 1, durationType: 'quarter', syllable: 'crea-' },
        { midi: 67, beats: 1, durationType: 'quarter', syllable: 'tures' },
        { midi: 72, beats: 1, durationType: 'quarter', syllable: 'here' },
        { midi: 71, beats: 1, durationType: 'quarter', syllable: 'be-' },
        { midi: 69, beats: 2, durationType: 'half', syllable: 'low;', dynamic: 'f' },
      ],
      A: [
        { midi: 62, beats: 2 }, { midi: 62, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 1 },
        { midi: 59, beats: 1 }, { midi: 62, beats: 1 }, { midi: 66, beats: 1 }, { midi: 67, beats: 3 },
        { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 66, beats: 1 },
        { midi: 64, beats: 1 }, { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 66, beats: 2 },
      ],
      T: [
        { midi: 59, beats: 2 }, { midi: 59, beats: 1 }, { midi: 57, beats: 1 }, { midi: 55, beats: 1 },
        { midi: 55, beats: 1 }, { midi: 59, beats: 1 }, { midi: 62, beats: 1 }, { midi: 62, beats: 3 },
        { midi: 62, beats: 1 }, { midi: 62, beats: 1 }, { midi: 62, beats: 1 }, { midi: 62, beats: 1 },
        { midi: 59, beats: 1 }, { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 62, beats: 2 },
      ],
      B: [
        { midi: 43, beats: 2 }, { midi: 43, beats: 1 }, { midi: 50, beats: 1 }, { midi: 48, beats: 1 },
        { midi: 43, beats: 1 }, { midi: 43, beats: 1 }, { midi: 50, beats: 1 }, { midi: 43, beats: 3 },
        { midi: 43, beats: 1 }, { midi: 47, beats: 1 }, { midi: 43, beats: 1 }, { midi: 50, beats: 1 },
        { midi: 52, beats: 1 }, { midi: 48, beats: 1 }, { midi: 43, beats: 1 }, { midi: 50, beats: 2 },
      ],
    },
    verses: [
      [
        'Praise God, from whom all blessings flow; Praise Him, all creatures here below;',
        'Praise Him above, ye heavenly host; Praise Father, Son, and Holy Ghost. Amen.',
      ],
    ],
  },
  {
    number: 5,
    title: 'Holy, Holy, Holy! (Nicaea)',
    keySignature: 'D Major',
    keySharpsFlats: 2,
    timeSignature: [4, 4],
    defaultTempo: 92,
    authorMeta: 'John B. Dykes (1861) · Public Domain',
    chordPads: ['D', 'G', 'A', 'Bm', 'D'],
    parts: {
      S: [
        { midi: 62, beats: 1, durationType: 'quarter', syllable: 'Ho-', dynamic: 'mf' },
        { midi: 62, beats: 1, durationType: 'quarter', syllable: 'ly,' },
        { midi: 66, beats: 1, durationType: 'quarter', syllable: 'ho-' },
        { midi: 66, beats: 1, durationType: 'quarter', syllable: 'ly,' },
        { midi: 69, beats: 2, durationType: 'half', syllable: 'ho-' },
        { midi: 69, beats: 2, durationType: 'half', syllable: 'ly!' },
        { midi: 71, beats: 1.5, durationType: 'dotted-quarter', syllable: 'Lord', dynamic: 'f' },
        { midi: 71, beats: 0.5, durationType: 'eighth', syllable: 'God' },
        { midi: 71, beats: 1, durationType: 'quarter', syllable: 'Al-' },
        { midi: 71, beats: 1, durationType: 'quarter', syllable: 'migh-' },
        { midi: 69, beats: 2, durationType: 'half', syllable: 'ty!' },
        { midi: 69, beats: 2, durationType: 'half', syllable: 'Ear-' },
      ],
      A: [
        { midi: 57, beats: 1 }, { midi: 57, beats: 1 }, { midi: 62, beats: 1 }, { midi: 62, beats: 1 },
        { midi: 66, beats: 2 }, { midi: 64, beats: 2 }, { midi: 67, beats: 1.5 }, { midi: 67, beats: 0.5 },
        { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 66, beats: 2 }, { midi: 62, beats: 2 },
      ],
      B: [
        { midi: 50, beats: 1 }, { midi: 50, beats: 1 }, { midi: 50, beats: 1 }, { midi: 50, beats: 1 },
        { midi: 50, beats: 2 }, { midi: 45, beats: 2 }, { midi: 43, beats: 1.5 }, { midi: 43, beats: 0.5 },
        { midi: 43, beats: 1 }, { midi: 43, beats: 1 }, { midi: 50, beats: 2 }, { midi: 50, beats: 2 },
      ],
    },
    verses: [
      [
        'Holy, holy, holy! Lord God Almighty! Early in the morning our song shall rise to Thee.',
        'Holy, holy, holy! Merciful and mighty! God in three Persons, blessed Trinity!',
      ],
    ],
  },
  {
    number: 6,
    title: 'Amazing Grace (New Britain)',
    keySignature: 'G Major',
    keySharpsFlats: 1,
    timeSignature: [3, 4],
    defaultTempo: 80,
    authorMeta: 'John Newton (1779) · Public Domain',
    chordPads: ['G', 'C', 'G', 'D7', 'G'],
    parts: {
      S: [
        { midi: 62, beats: 1, durationType: 'quarter', syllable: 'A-', dynamic: 'mp' },
        { midi: 67, beats: 2, durationType: 'half', syllable: 'maz-' },
        { midi: 71, beats: 0.5, durationType: 'eighth', syllable: 'ing' },
        { midi: 67, beats: 0.5, durationType: 'eighth', syllable: 'grace!' },
        { midi: 71, beats: 2, durationType: 'half', syllable: 'How' },
        { midi: 69, beats: 1, durationType: 'quarter', syllable: 'sweet' },
        { midi: 67, beats: 2, durationType: 'half', syllable: 'the' },
        { midi: 64, beats: 1, durationType: 'quarter', syllable: 'sound,' },
        { midi: 62, beats: 2, durationType: 'half', syllable: 'That' },
        { midi: 62, beats: 1, durationType: 'quarter', syllable: 'saved' },
        { midi: 67, beats: 2, durationType: 'half', syllable: 'a' },
        { midi: 71, beats: 0.5, durationType: 'eighth', syllable: 'wretch' },
        { midi: 67, beats: 0.5, durationType: 'eighth', syllable: 'like' },
        { midi: 71, beats: 2, durationType: 'half', syllable: 'me!', articulation: 'fermata' },
      ],
      A: [
        { midi: 59, beats: 1 }, { midi: 62, beats: 2 }, { midi: 62, beats: 0.5 }, { midi: 62, beats: 0.5 },
        { midi: 67, beats: 2 }, { midi: 66, beats: 1 }, { midi: 62, beats: 2 }, { midi: 60, beats: 1 },
        { midi: 59, beats: 2 }, { midi: 59, beats: 1 }, { midi: 62, beats: 2 }, { midi: 62, beats: 0.5 },
        { midi: 62, beats: 0.5 }, { midi: 67, beats: 2 },
      ],
      B: [
        { midi: 43, beats: 1 }, { midi: 43, beats: 2 }, { midi: 43, beats: 0.5 }, { midi: 43, beats: 0.5 },
        { midi: 43, beats: 2 }, { midi: 50, beats: 1 }, { midi: 47, beats: 2 }, { midi: 48, beats: 1 },
        { midi: 43, beats: 2 }, { midi: 43, beats: 1 }, { midi: 43, beats: 2 }, { midi: 43, beats: 0.5 },
        { midi: 43, beats: 0.5 }, { midi: 43, beats: 2 },
      ],
    },
    verses: [
      [
        'Amazing grace! How sweet the sound, That saved a wretch like me!',
        'I once was lost, but now am found; Was blind, but now I see.',
      ],
    ],
  },
];

// ============================================================================
// ARCHITECTURAL FRAME WITH CORNER CALIBRATION CROSSHAIRS
// ============================================================================

const ArchitecturalFrame: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <section className={`relative bg-[#151316] border border-[#28242A] ${className}`}>
    <span className="pointer-events-none absolute -top-[4px] -left-[4px] text-[9px] leading-none font-mono text-[#524C57] select-none">
      +
    </span>
    <span className="pointer-events-none absolute -top-[4px] -right-[4px] text-[9px] leading-none font-mono text-[#524C57] select-none">
      +
    </span>
    <span className="pointer-events-none absolute -bottom-[4px] -left-[4px] text-[9px] leading-none font-mono text-[#524C57] select-none">
      +
    </span>
    <span className="pointer-events-none absolute -bottom-[4px] -right-[4px] text-[9px] leading-none font-mono text-[#524C57] select-none">
      +
    </span>
    {children}
  </section>
);

// ============================================================================
// MINIMAL DARK STAFF ENGRAVER (Authentic Engraved SVG Notes, Beams & Rests)
// ============================================================================

function inferDurationType(ev: NoteEvent): NoteDurationType {
  if (ev.durationType) return ev.durationType;
  if (ev.beats >= 7) return 'breve';
  if (ev.beats >= 4) return 'whole';
  if (ev.beats >= 3) return 'dotted-half';
  if (ev.beats >= 2) return 'half';
  if (ev.beats >= 1.5) return 'dotted-quarter';
  if (ev.beats >= 1) return 'quarter';
  if (ev.beats >= 0.7) return 'dotted-eighth';
  if (ev.beats >= 0.45) return 'eighth';
  if (ev.beats >= 0.3) return 'triplet';
  if (ev.beats >= 0.2) return 'sixteenth';
  return 'thirty-second';
}

const MiniNoteGlyph: React.FC<{
  kind: NoteDurationType | 'rest-quarter' | 'rest-half' | 'rest-eighth';
  color?: string;
}> = ({ kind, color = '#58C4B6' }) => {
  if (kind === 'rest-quarter') {
    return (
      <svg viewBox="0 0 16 24" className="w-3.5 h-5 shrink-0">
        <path
          d="M 6 3 L 11 8 L 6 12 L 11 16 C 7 16 6 19 9 21"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'rest-half') {
    return (
      <svg viewBox="0 0 18 24" className="w-4 h-5 shrink-0">
        <line x1="2" y1="14" x2="16" y2="14" stroke="#6E6873" strokeWidth="1" />
        <rect x="5" y="10" width="8" height="4" fill={color} />
      </svg>
    );
  }
  if (kind === 'rest-eighth') {
    return (
      <svg viewBox="0 0 16 24" className="w-3.5 h-5 shrink-0">
        <circle cx="6" cy="8" r="2" fill={color} />
        <path d="M 6 8 Q 10 10 11 7 L 7 19" fill="none" stroke={color} strokeWidth="1.8" />
      </svg>
    );
  }

  const isWhole = kind === 'whole';
  const isOpen = kind === 'whole' || kind === 'half' || kind === 'dotted-half';
  const isDotted = kind === 'dotted-half' || kind === 'dotted-quarter';
  const hasFlag1 = kind === 'eighth' || kind === 'sixteenth';
  const hasFlag2 = kind === 'sixteenth';

  return (
    <svg viewBox="0 0 22 26" className="w-4 h-5 shrink-0">
      {!isWhole && (
        <line x1="12.5" y1="19" x2="12.5" y2="4" stroke={color} strokeWidth="1.6" />
      )}
      {hasFlag1 && (
        <path
          d="M 12.5 4 C 17 6 18 10 16 13"
          fill="none"
          stroke={color}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      )}
      {hasFlag2 && (
        <path
          d="M 12.5 8.5 C 17 10.5 18 14.5 16 17.5"
          fill="none"
          stroke={color}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      )}
      {isWhole ? (
        <g transform="translate(9, 14)">
          <ellipse cx="0" cy="0" rx="6" ry="4" fill="none" stroke={color} strokeWidth="1.8" />
          <ellipse cx="0" cy="0" rx="2.7" ry="3.3" transform="rotate(-24)" fill="#171519" />
        </g>
      ) : (
        <ellipse
          cx="8"
          cy="19"
          rx="4.8"
          ry="3.4"
          transform="rotate(-20 8 19)"
          fill={isOpen ? '#171519' : color}
          stroke={color}
          strokeWidth="1.7"
        />
      )}
      {isDotted && <circle cx="16.5" cy="18.5" r="1.6" fill={color} />}
    </svg>
  );
};

const DarkStaffRenderer: React.FC<{
  hymn: HymnEntry;
  customNotes: NoteEvent[];
  activeNoteIndex: number | null;
  transpose: number;
  showHarmony: boolean;
  onSelectBeat: (index: number) => void;
}> = ({ hymn, customNotes, activeNoteIndex, transpose, showHarmony, onSelectBeat }) => {
  const notes = customNotes;
  const noteGap = 48;
  const startX = 148;
  const NOTES_PER_LINE = 12;
  const SYSTEMS_PER_PAGE = 2;
  const width = startX + NOTES_PER_LINE * noteGap + 56; // fixed 780px -> always crisp & readable
  const [staffPage, setStaffPage] = useState(0);

  const pitchToY = (midi: number) => {
    const shifted = midi + transpose;
    return 94 - (shifted - 64) * 3;
  };

  const beamPairedWithNext = useMemo(() => {
    const pairs = new Array(notes.length).fill(false);
    for (let i = 0; i < notes.length - 1; i++) {
      const a = inferDurationType(notes[i]);
      const b = inferDurationType(notes[i + 1]);
      const aBeamable = (a === 'eighth' || a === 'sixteenth') && notes[i].midi !== null;
      const bBeamable = (b === 'eighth' || b === 'sixteenth') && notes[i + 1].midi !== null;
      if (aBeamable && bBeamable && !pairs[i - 1]) {
        pairs[i] = true;
      }
    }
    return pairs;
  }, [notes]);

  const beatsPerMeasure = hymn.timeSignature[0] || 4;

  const systems = useMemo(() => {
    const out: { startIdx: number; items: NoteEvent[]; startBeats: number }[] = [];
    let accBeats = 0;
    for (let s = 0; s < notes.length; s += NOTES_PER_LINE) {
      const slice = notes.slice(s, s + NOTES_PER_LINE);
      out.push({ startIdx: s, items: slice, startBeats: accBeats });
      for (const n of slice) accBeats += n.beats;
    }
    if (out.length === 0) out.push({ startIdx: 0, items: [], startBeats: 0 });
    return out;
  }, [notes]);

  const totalPages = Math.max(1, Math.ceil(systems.length / SYSTEMS_PER_PAGE));

  useEffect(() => {
    setStaffPage(0);
  }, [hymn.number, notes.length]);

  useEffect(() => {
    if (activeNoteIndex === null) return;
    const targetPage = Math.floor(activeNoteIndex / (NOTES_PER_LINE * SYSTEMS_PER_PAGE));
    if (targetPage >= 0 && targetPage < totalPages) setStaffPage(targetPage);
  }, [activeNoteIndex, totalPages]);

  const safePage = Math.min(staffPage, totalPages - 1);
  const visibleSystems = systems.slice(safePage * SYSTEMS_PER_PAGE, (safePage + 1) * SYSTEMS_PER_PAGE);

  return (
    <div className="w-full bg-[#0F0D10] border border-[#242026] px-3 py-3 space-y-2">
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-b border-[#242026] pb-2 font-mono text-[10px] text-[#A8A2AD]">
          <span>
            SYSTEMS {safePage * SYSTEMS_PER_PAGE + 1}–{Math.min(systems.length, (safePage + 1) * SYSTEMS_PER_PAGE)} OF {systems.length} ({notes.length} NOTES)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setStaffPage((p) => Math.max(0, p - 1))}
              className="px-2 py-0.5 border border-[#2E2A33] bg-[#141216] hover:border-[#F3C64F] disabled:opacity-35"
            >
              ‹ PREV
            </button>
            <span className="px-2 text-[#F3C64F]">PAGE {safePage + 1} / {totalPages}</span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setStaffPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-2 py-0.5 border border-[#2E2A33] bg-[#141216] hover:border-[#F3C64F] disabled:opacity-35"
            >
              NEXT ›
            </button>
          </div>
        </div>
      )}
      {visibleSystems.map((sys) => {
        let runningBeats = sys.startBeats;
        const isLastSystem = sys.startIdx + sys.items.length >= notes.length;
        const hasBassStaff = showHarmony && Boolean(hymn.parts.B?.length || hymn.parts.T?.length);
        const svgH = hasBassStaff ? 242 : 152;
        return (
          <svg
            key={sys.startIdx}
            viewBox={`0 0 ${width} ${svgH}`}
            className={`w-full ${hasBassStaff ? 'h-56' : 'h-40'} select-none`}
          >
        {/* Grand Staff Brace + RH/LH Hand Labels */}
        {hasBassStaff && (
          <>
            <line x1="22" y1="46" x2="22" y2="196" stroke="#F3C64F" strokeOpacity="0.45" strokeWidth="2" />
            <text x="14" y="40" fontSize="8.5" fontFamily="monospace" fontWeight="bold" fill="#F3C64F">RH</text>
            <text x="14" y="142" fontSize="8.5" fontFamily="monospace" fontWeight="bold" fill="#58C4B6">LH</text>
          </>
        )}
        {/* 5 Treble Staff Lines */}
        {[46, 58, 70, 82, 94].map((y) => (
          <line
            key={y}
            x1="28"
            y1={y}
            x2={width - 28}
            y2={y}
            stroke="#322E35"
            strokeWidth="1"
          />
        ))}
        {/* 5 Bass (LH) Staff Lines + Bass Clef */}
        {hasBassStaff && (
          <>
            {[148, 160, 172, 184, 196].map((y) => (
              <line key={`b-${y}`} x1="28" y1={y} x2={width - 28} y2={y} stroke="#2B2730" strokeWidth="1" />
            ))}
            <text x="36" y="188" fontSize="42" fontFamily="serif" fill="#76707C">𝄢</text>
          </>
        )}

        {/* Treble Clef */}
        <text x="36" y="88" fontSize="56" fontFamily="serif" fill="#9E98A3">
          𝄞
        </text>

        {/* Key Signature Sharps / Flats */}
        {hymn.keySharpsFlats > 0 &&
          [46, 64, 40].slice(0, hymn.keySharpsFlats).map((ky, i) => (
            <text
              key={`sharp-${i}`}
              x={76 + i * 9}
              y={ky + 4}
              fontSize="14"
              fontFamily="serif"
              fill="#8E8894"
            >
              ♯
            </text>
          ))}
        {hymn.keySharpsFlats < 0 &&
          [70, 52, 76].slice(0, Math.abs(hymn.keySharpsFlats)).map((ky, i) => (
            <text
              key={`flat-${i}`}
              x={76 + i * 9}
              y={ky + 4}
              fontSize="15"
              fontFamily="serif"
              fill="#8E8894"
            >
              ♭
            </text>
          ))}

        {/* Time Signature Stack (first system) */}
        {sys.startIdx === 0 && (
          <g fontFamily="serif" fontWeight="bold" fontSize="18" fill="#D5CFD9" textAnchor="middle">
            <text x="114" y="67">
              {hymn.timeSignature[0]}
            </text>
            <text x="114" y="91">
              {hymn.timeSignature[1]}
            </text>
          </g>
        )}

        {/* Engraved Notes, Beamed Groups, Vector Rests & Symbols */}
        {sys.items.map((ev, localIdx) => {
          const idx = sys.startIdx + localIdx;
          const x = startX + localIdx * noteGap;
          const isCurrent = activeNoteIndex === idx;
          const durType = inferDurationType(ev);
          const color = isCurrent ? '#F3C64F' : '#58C4B6';

          const prevBeats = runningBeats;
          runningBeats += ev.beats;
          const drawBarlineAfter =
            idx < notes.length - 1 &&
            Math.floor(runningBeats / beatsPerMeasure) > Math.floor(prevBeats / beatsPerMeasure);

          if (ev.midi === null) {
            return (
              <g key={idx} onClick={() => onSelectBeat(idx)} className="cursor-pointer">
                {isCurrent && (
                  <rect x={x - 14} y="22" width="28" height="104" fill="#F3C64F" fillOpacity="0.12" />
                )}

                {durType === 'whole' && (
                  <rect x={x - 6} y="58" width="12" height="5" fill={isCurrent ? '#F3C64F' : '#B8B2BD'} />
                )}
                {(durType === 'half' || durType === 'dotted-half') && (
                  <rect x={x - 6} y="65" width="12" height="5" fill={isCurrent ? '#F3C64F' : '#B8B2BD'} />
                )}
                {(durType === 'quarter' || durType === 'dotted-quarter') && (
                  <path
                    d={`M ${x - 3} 52 L ${x + 4} 60 L ${x - 3} 67 L ${x + 4} 75 C ${x - 2} 75 ${x - 3} 80 ${x + 2} 84`}
                    fill="none"
                    stroke={isCurrent ? '#F3C64F' : '#B8B2BD'}
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {durType === 'eighth' && (
                  <g stroke={isCurrent ? '#F3C64F' : '#B8B2BD'} fill={isCurrent ? '#F3C64F' : '#B8B2BD'}>
                    <circle cx={x - 2} cy="62" r="2.3" />
                    <path d={`M ${x - 2} 62 Q ${x + 3} 65 ${x + 5} 60 L ${x} 80`} fill="none" strokeWidth="2" />
                  </g>
                )}
                {durType === 'sixteenth' && (
                  <g stroke={isCurrent ? '#F3C64F' : '#B8B2BD'} fill={isCurrent ? '#F3C64F' : '#B8B2BD'}>
                    <circle cx={x - 2} cy="58" r="2.1" />
                    <circle cx={x - 3} cy="66" r="2.1" />
                    <path d={`M ${x - 2} 58 Q ${x + 3} 61 ${x + 5} 56 L ${x - 1} 82`} fill="none" strokeWidth="1.9" />
                  </g>
                )}

                {ev.syllable && (
                  <text
                    x={x}
                    y="136"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontFamily="monospace"
                    fill="#6E6873"
                  >
                    {ev.syllable}
                  </text>
                )}
                {drawBarlineAfter && (
                  <line
                    x1={x + noteGap / 2}
                    y1="46"
                    x2={x + noteGap / 2}
                    y2="94"
                    stroke="#3C3740"
                    strokeWidth="1"
                  />
                )}
              </g>
            );
          }

          const y = pitchToY(ev.midi);
          const isBreve = durType === 'breve';
          const isWhole = durType === 'whole' || isBreve;
          const isOpenHead = isWhole || durType === 'half' || durType === 'dotted-half';
          const isDotted =
            durType === 'dotted-half' || durType === 'dotted-quarter' || durType === 'dotted-eighth';
          const hasStem = !isWhole;

          const isBeamStart = beamPairedWithNext[idx];
          const isBeamEnd = idx > 0 && beamPairedWithNext[idx - 1];
          const isBeamed = isBeamStart || isBeamEnd;

          const pairAnchorY =
            isBeamEnd && notes[idx - 1].midi !== null ? pitchToY(notes[idx - 1].midi!) : y;
          const stemUp = pairAnchorY >= 70;
          const stemX = stemUp ? x + 5.6 : x - 5.6;
          const stemEndY = stemUp ? y - 30 : y + 30;
          const bassNote = hymn.parts.B?.[idx];

          const accidentalSymbol =
            ev.accidental === 'sharp'
              ? '♯'
              : ev.accidental === 'flat'
              ? '♭'
              : ev.accidental === 'natural'
              ? '♮'
              : null;

          return (
            <g key={idx} onClick={() => onSelectBeat(idx)} className="cursor-pointer">
              {isCurrent && (
                <rect x={x - 14} y="22" width="28" height="104" fill="#F3C64F" fillOpacity="0.12" />
              )}

              {ev.midi + transpose <= 60 && (
                <line x1={x - 10} y1="106" x2={x + 10} y2="106" stroke="#4D4752" strokeWidth="1.2" />
              )}
              {ev.midi + transpose >= 81 && (
                <line x1={x - 10} y1="34" x2={x + 10} y2="34" stroke="#4D4752" strokeWidth="1.2" />
              )}

              {showHarmony && bassNote?.midi && (
                <ellipse
                  cx={x}
                  cy={Math.min(104, pitchToY(bassNote.midi + 12))}
                  rx="4.2"
                  ry="3"
                  transform={`rotate(-18 ${x} ${Math.min(104, pitchToY(bassNote.midi + 12))})`}
                  fill="#6E6873"
                  opacity="0.5"
                />
              )}

              {accidentalSymbol && (
                <text
                  x={x - 14}
                  y={y + 5}
                  fontSize="15"
                  fontFamily="serif"
                  fill={isCurrent ? '#F3C64F' : '#E6E1E8'}
                >
                  {accidentalSymbol}
                </text>
              )}

              {hasStem && (
                <line
                  x1={stemX}
                  y1={y}
                  x2={stemX}
                  y2={stemEndY}
                  stroke={color}
                  strokeWidth="1.6"
                />
              )}

              {isBeamStart &&
                notes[idx + 1].midi !== null &&
                (() => {
                  const nextY = pitchToY(notes[idx + 1].midi!);
                  const nextStemX = stemUp ? x + noteGap + 5.6 : x + noteGap - 5.6;
                  const nextStemEndY = stemUp ? nextY - 30 : nextY + 30;
                  const nextDur = inferDurationType(notes[idx + 1]);
                  const bothSixteenth = durType === 'sixteenth' && nextDur === 'sixteenth';
                  const beamOffset = stemUp ? 5.5 : -5.5;

                  return (
                    <g>
                      <line
                        x1={stemX}
                        y1={stemEndY}
                        x2={nextStemX}
                        y2={nextStemEndY}
                        stroke={color}
                        strokeWidth="3.6"
                        strokeLinecap="butt"
                      />
                      {bothSixteenth && (
                        <line
                          x1={stemX}
                          y1={stemEndY + beamOffset}
                          x2={nextStemX}
                          y2={nextStemEndY + beamOffset}
                          stroke={color}
                          strokeWidth="3.2"
                          strokeLinecap="butt"
                        />
                      )}
                    </g>
                  );
                })()}

              {!isBeamed && (durType === 'eighth' || durType === 'dotted-eighth' || durType === 'triplet' || durType === 'sixteenth' || durType === 'thirty-second') && (
                <path
                  d={
                    stemUp
                      ? `M ${stemX} ${stemEndY} C ${stemX + 7} ${stemEndY + 3} ${stemX + 9} ${stemEndY + 10} ${stemX + 6} ${stemEndY + 15}`
                      : `M ${stemX} ${stemEndY} C ${stemX + 7} ${stemEndY - 3} ${stemX + 9} ${stemEndY - 10} ${stemX + 6} ${stemEndY - 15}`
                  }
                  fill="none"
                  stroke={color}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              )}
              {!isBeamed && (durType === 'sixteenth' || durType === 'thirty-second') && (
                <path
                  d={
                    stemUp
                      ? `M ${stemX} ${stemEndY + 6} C ${stemX + 7} ${stemEndY + 9} ${stemX + 9} ${stemEndY + 16} ${stemX + 6} ${stemEndY + 21}`
                      : `M ${stemX} ${stemEndY - 6} C ${stemX + 7} ${stemEndY - 9} ${stemX + 9} ${stemEndY - 16} ${stemX + 6} ${stemEndY - 21}`
                  }
                  fill="none"
                  stroke={color}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              )}
              {!isBeamed && durType === 'thirty-second' && (
                <path
                  d={
                    stemUp
                      ? `M ${stemX} ${stemEndY + 12} C ${stemX + 7} ${stemEndY + 15} ${stemX + 9} ${stemEndY + 22} ${stemX + 6} ${stemEndY + 27}`
                      : `M ${stemX} ${stemEndY - 12} C ${stemX + 7} ${stemEndY - 15} ${stemX + 9} ${stemEndY - 22} ${stemX + 6} ${stemEndY - 27}`
                  }
                  fill="none"
                  stroke={color}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              )}
              {durType === 'triplet' && (
                <text x={x} y={stemUp ? stemEndY - 5 : stemEndY + 11} textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#F3C64F">
                  3
                </text>
              )}

              {/* Ledger lines above (y <= 34) and below (y >= 106) the 5-line staff */}
              {[22, 34].filter((ly) => y <= ly).map((ly) => (
                <line key={`la-${ly}`} x1={x - 10} y1={ly} x2={x + 10} y2={ly} stroke="#5E5863" strokeWidth="1" />
              ))}
              {[106, 118].filter((ly) => y >= ly).map((ly) => (
                <line key={`lb-${ly}`} x1={x - 10} y1={ly} x2={x + 10} y2={ly} stroke="#5E5863" strokeWidth="1" />
              ))}

              {isWhole ? (
                <g transform={`translate(${x}, ${y})`}>
                  {isBreve && (
                    <>
                      <line x1="-10" y1="-6" x2="-10" y2="6" stroke={color} strokeWidth="2" />
                      <line x1="10" y1="-6" x2="10" y2="6" stroke={color} strokeWidth="2" />
                    </>
                  )}
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="7.4"
                    ry="4.8"
                    fill="none"
                    stroke={color}
                    strokeWidth="2.1"
                  />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="3.3"
                    ry="4.1"
                    transform="rotate(-24)"
                    fill="#0F0D10"
                  />
                </g>
              ) : (
                <ellipse
                  cx={x}
                  cy={y}
                  rx="6"
                  ry="4.2"
                  transform={`rotate(-20 ${x} ${y})`}
                  fill={isOpenHead ? '#0F0D10' : color}
                  stroke={color}
                  strokeWidth="1.9"
                />
              )}

              {isDotted && <circle cx={x + 10.5} cy={y - 1.5} r="2" fill={color} />}

              {ev.articulation === 'fermata' && (
                <g transform={`translate(${x}, ${Math.min(y - 16, 28)})`}>
                  <path d="M -8 4 A 8 7 0 0 1 8 4" fill="none" stroke="#F3C64F" strokeWidth="1.5" />
                  <circle cx="0" cy="2.5" r="1.5" fill="#F3C64F" />
                </g>
              )}
              {ev.articulation === 'accent' && (
                <text x={x} y={y - 12} textAnchor="middle" fontSize="12" fontFamily="monospace" fill="#F3C64F">
                  &gt;
                </text>
              )}
              {ev.articulation === 'staccato' && (
                <circle cx={x} cy={stemUp ? y + 9 : y - 9} r="1.8" fill="#F3C64F" />
              )}
              {ev.articulation === 'tenuto' && (
                <line
                  x1={x - 5}
                  y1={stemUp ? y + 9 : y - 9}
                  x2={x + 5}
                  y2={stemUp ? y + 9 : y - 9}
                  stroke="#F3C64F"
                  strokeWidth="1.6"
                />
              )}

              {ev.tieToNext && idx < notes.length - 1 && (
                <path
                  d={`M ${x + 5} ${y + 6} Q ${x + noteGap / 2} ${y + 15} ${x + noteGap - 5} ${y + 6}`}
                  fill="none"
                  stroke="#9E98A3"
                  strokeWidth="1.2"
                />
              )}

              {hasBassStaff && bassNote?.midi != null && (() => {
                const by = 172 - (bassNote.midi + transpose - 50) * 3;
                const bStemUp = by >= 172;
                return (
                  <g>
                    <ellipse
                      cx={x}
                      cy={by}
                      rx="5.5"
                      ry="3.9"
                      transform={`rotate(-20 ${x} ${by})`}
                      fill={isOpenHead ? '#0F0D10' : isCurrent ? '#F3C64F' : '#8E8894'}
                      stroke={isCurrent ? '#F3C64F' : '#8E8894'}
                      strokeWidth="1.7"
                    />
                    {!isWhole && (
                      <line
                        x1={bStemUp ? x + 5.2 : x - 5.2}
                        y1={by}
                        x2={bStemUp ? x + 5.2 : x - 5.2}
                        y2={bStemUp ? by - 26 : by + 26}
                        stroke={isCurrent ? '#F3C64F' : '#8E8894'}
                        strokeWidth="1.4"
                      />
                    )}
                  </g>
                );
              })()}

              {ev.dynamic && (
                <text
                  x={x}
                  y="119"
                  textAnchor="middle"
                  fontSize="11"
                  fontFamily="serif"
                  fontStyle="italic"
                  fontWeight="bold"
                  fill="#F3C64F"
                >
                  {ev.dynamic}
                </text>
              )}

              {ev.syllable && (
                <text
                  x={x}
                  y="136"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontFamily="monospace"
                  fill={isCurrent ? '#F3C64F' : '#7A7480'}
                >
                  {ev.syllable}
                </text>
              )}

              {drawBarlineAfter && (
                <line
                  x1={x + noteGap / 2}
                  y1="46"
                  x2={x + noteGap / 2}
                  y2="94"
                  stroke="#3C3740"
                  strokeWidth="1"
                />
              )}
            </g>
          );
        })}

        {isLastSystem ? (
          <>
            <line x1={width - 33} y1="46" x2={width - 33} y2="94" stroke="#4D4752" strokeWidth="1" />
            <line x1={width - 28} y1="46" x2={width - 28} y2="94" stroke="#9E98A3" strokeWidth="2.4" />
          </>
        ) : (
          <line x1={width - 28} y1="46" x2={width - 28} y2="94" stroke="#3C3740" strokeWidth="1" />
        )}
          </svg>
        );
      })}
    </div>
  );
};

// ============================================================================
// MAIN APPLICATION: SANCTUARY · VESPER // CADENCE HYMNAL
// ============================================================================

export default function HymnalApp() {
  const [activeTab, setActiveTab] = useState<StudioTab>('hymnal');
  const [instrument, setInstrument] = useState<InstrumentVoice>('PIPE ORGAN');
  const [transpose, setTranspose] = useState<number>(0);

  const [selectedNumber, setSelectedNumber] = useState<number>(HYMNAL_CATALOG[0].number);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeNoteIndex, setActiveNoteIndex] = useState<number | null>(null);
  const [loopPhrase, setLoopPhrase] = useState<boolean>(false);
  const loopStartRef = useRef<number>(0);
  const [bpm, setBpm] = useState<number>(HYMNAL_CATALOG[0].defaultTempo);
  const [harmonyMode, setHarmonyMode] = useState<boolean>(true);
  const [activeChordPad, setActiveChordPad] = useState<string | null>(null);
  const [editableNotes, setEditableNotes] = useState<NoteEvent[]>(HYMNAL_CATALOG[0].parts.S);
  const [showSymbolPalette, setShowSymbolPalette] = useState<boolean>(true);

  const [sustainPedal, setSustainPedal] = useState<boolean>(false);
  const [pressedMidis, setPressedMidis] = useState<number[]>([]);

  const [metroRunning, setMetroRunning] = useState<boolean>(false);
  const [metroBpm, setMetroBpm] = useState<number>(96);
  const [metroMeter, setMetroMeter] = useState<'2/4' | '3/4' | '4/4' | '6/8'>('4/4');
  const [metroBeat, setMetroBeat] = useState<number>(0);
  const [activeRefPitch, setActiveRefPitch] = useState<string | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  const [earStreak, setEarStreak] = useState<number>(0);
  const [archiveBooks, setArchiveBooks] = useState<{ id: string; title: string; language: string; count: number; pdf_count: number; json: string }[]>([]);
  const [activeArchiveId, setActiveArchiveId] = useState<string>('sda-hymnal');
  const [archiveHymns, setArchiveHymns] = useState<any[]>([]);
  const [archiveSearch, setArchiveSearch] = useState<string>('');
  const [activeArchiveHymn, setActiveArchiveHymn] = useState<any | null>(null);

  useEffect(() => {
    if (activeTab !== 'archive' || archiveBooks.length > 0) return;
    fetch('/resources/hymnals/index.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.hymnals) setArchiveBooks(d.hymnals);
      })
      .catch(() => {});
  }, [activeTab, archiveBooks.length]);

  useEffect(() => {
    if (activeTab !== 'archive') return;
    const bookMeta = archiveBooks.find((b) => b.id === activeArchiveId);
    const jsonPath = bookMeta ? `/resources/hymnals/${bookMeta.json}` : `/resources/hymnals/json/${activeArchiveId}.json`;
    fetch(jsonPath)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.hymns) {
          setArchiveHymns(d.hymns);
          setActiveArchiveHymn(d.hymns[0] || null);
        }
      })
      .catch(() => {});
  }, [activeTab, activeArchiveId, archiveBooks]);
  const [earTargetIdx, setEarTargetIdx] = useState<number>(0);
  const [earFeedback, setEarFeedback] = useState<string>(
    'Press HEAR ARPEGGIO or HEAR TOGETHER then identify the interval or triad!'
  );

  const audioCtxRef = useRef<AudioContext | null>(null);
  const hymnTimerRef = useRef<number | null>(null);
  const esp32WriterRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);
  const [esp32Connected, setEsp32Connected] = useState(false);
  const [customHymns, setCustomHymns] = usePersistedState<HymnEntry[]>('mazzaroth_cadence_custom_hymns_v1', []);
  const [importStatus, setImportStatus] = useState<string>('');
  const [isDragOver, setIsDragOver] = useState(false);
  const scoreInputRef = useRef<HTMLInputElement | null>(null);

  const catalog = useMemo(() => [...HYMNAL_CATALOG, ...customHymns], [customHymns]);

  const selectedHymn = useMemo(
    () => catalog.find((h) => h.number === selectedNumber) || catalog[0],
    [catalog, selectedNumber]
  );

  const filteredHymns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (h) =>
        String(h.number).startsWith(q) ||
        `#${h.number}` === q ||
        h.title.toLowerCase().includes(q) ||
        h.authorMeta.toLowerCase().includes(q)
    );
  }, [searchQuery, catalog]);

  const importScoreFile = async (file: File) => {
    const nextNum = (catalog.reduce((m, h) => Math.max(m, h.number), 0) || 100) + 1;
    const lower = file.name.toLowerCase();
    try {
      setImportStatus(`Transcribing ${file.name} in Pure Rust...`);
      let imported: HymnEntry;
      if (lower.endsWith('.musicxml') || lower.endsWith('.xml')) {
        imported = parseMusicXmlToHymn(await file.text(), file.name.replace(/\.[^.]+$/, ''), nextNum);
        setImportStatus(`✓ Imported MusicXML (${imported.parts.S.length} notes)`);
      } else if (lower.endsWith('.mid') || lower.endsWith('.midi')) {
        const buf = new Uint8Array(await file.arrayBuffer());
        imported = parseMidiToHymn(buf, file.name.replace(/\.[^.]+$/, ''), nextNum);
        setImportStatus(`✓ Imported MIDI (${imported.parts.S.length} notes)`);
      } else {
        const res = await transcribeSheetImageViaRustOmr(file, nextNum);
        imported = res.hymn;
        setImportStatus(`✓ Rust OMR: ${res.staves} staff(s), ${imported.parts.S.length} notes in ${res.ms}ms`);
      }
      setCustomHymns((prev) => [...prev, imported]);
      setSelectedNumber(imported.number);
      setEditableNotes(imported.parts.S);
      setBpm(imported.defaultTempo);
      awardHabitsXp(15, 5, `Digitized Score: ${imported.title}`);
    } catch (err: any) {
      setImportStatus(`Import error: ${err?.message || 'Unsupported score'}`);
    }
  };

  const sanctuaryBusRef = useRef<SanctuaryAudioBus | null>(null);
  const [reverbWet, setReverbWet] = useState<number>(0.28);
  const [partsEnabled, setPartsEnabled] = useState<{ S: boolean; A: boolean; T: boolean; B: boolean }>({
    S: true,
    A: true,
    T: true,
    B: true,
  });

  const getAudioContext = () => {
    if (!sanctuaryBusRef.current) {
      sanctuaryBusRef.current = createSanctuaryBus(reverbWet);
      audioCtxRef.current = sanctuaryBusRef.current.ctx;
    } else {
      sanctuaryBusRef.current.wetGain.gain.value = reverbWet;
    }
    if (sanctuaryBusRef.current.ctx.state === 'suspended') {
      sanctuaryBusRef.current.ctx.resume();
    }
    return sanctuaryBusRef.current.ctx;
  };

  const triggerTone = (midi: number, durationSec = 0.65, gainLevel = 0.12) => {
    getAudioContext();
    if (sanctuaryBusRef.current) {
      playExpressiveVoice(sanctuaryBusRef.current, instrument, midi, transpose, durationSec, gainLevel);
    }

    if (esp32WriterRef.current) {
      const ledMidi = midi + transpose;
      sendEsp32LedPacket(esp32WriterRef.current, ledMidi, true);
      window.setTimeout(() => sendEsp32LedPacket(esp32WriterRef.current, ledMidi, false), Math.max(80, durationSec * 900));
    }
  };

  const triggerChord = (midis: number[], durationSec = 0.9) => {
    midis.forEach((m, i) => {
      triggerTone(m, durationSec, i === 0 ? 0.11 : 0.075);
    });
  };

  const stopHymn = () => {
    setIsPlaying(false);
    setActiveNoteIndex(null);
    if (hymnTimerRef.current) {
      window.clearTimeout(hymnTimerRef.current);
      hymnTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!isPlaying) return;
    const notes = editableNotes;
    const idx = activeNoteIndex === null ? 0 : activeNoteIndex;

    if (idx >= notes.length) {
      stopHymn();
      return;
    }

    const current = notes[idx];
    const secPerBeat = 60 / bpm;
    const dur = current.beats * secPerBeat;

    if (current.midi !== null) {
      const noteDur = Math.max(0.14, dur * 0.95);
      if (partsEnabled.S) triggerTone(current.midi, noteDur, 0.13);
      if (harmonyMode) {
        const alto = selectedHymn.parts.A?.[idx]?.midi;
        const tenor = selectedHymn.parts.T?.[idx]?.midi;
        const bass = selectedHymn.parts.B?.[idx]?.midi;
        if (partsEnabled.A && alto) triggerTone(alto, noteDur, 0.075);
        if (partsEnabled.T && tenor) triggerTone(tenor, noteDur, 0.07);
        if (partsEnabled.B && bass) triggerTone(bass, noteDur, 0.09);
        if (!alto && !tenor && !bass) {
          const h = getDiatonicHarmony(current.midi, selectedHymn.keySharpsFlats);
          if (partsEnabled.A) triggerTone(h.alto, noteDur, 0.05);
          if (partsEnabled.B) triggerTone(h.bass, noteDur, 0.06);
        }
      }
    }

    hymnTimerRef.current = window.setTimeout(() => {
      const nextIdx = idx + 1;
      const loopEnd = Math.min(notes.length, loopStartRef.current + 8);
      if (loopPhrase && nextIdx >= loopEnd) {
        setActiveNoteIndex(loopStartRef.current);
      } else {
        setActiveNoteIndex(nextIdx);
      }
    }, dur * 1000);

    return () => {
      if (hymnTimerRef.current) window.clearTimeout(hymnTimerRef.current);
    };
  }, [isPlaying, activeNoteIndex, editableNotes, selectedHymn, bpm, transpose, harmonyMode, instrument, loopPhrase]);

  useEffect(() => {
    if (activeTab !== 'keyboard') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toUpperCase();
      const match = KEYBOARD_NOTES.find((k) => k.keyHint === key);
      if (match) {
        handlePlayKeyboardKey(match.midi);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  useEffect(() => {
    if (!metroRunning || activeTab !== 'metronome') {
      setMetroBeat(0);
      return;
    }
    const beatsPerBar = Number(metroMeter.split('/')[0]);
    let beatCounter = 1;

    const tick = () => {
      setMetroBeat(beatCounter);
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(beatCounter === 1 ? 880 : 587.3, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);

      beatCounter = beatCounter >= beatsPerBar ? 1 : beatCounter + 1;
    };

    tick();
    const interval = window.setInterval(tick, (60 / metroBpm) * 1000);
    return () => window.clearInterval(interval);
  }, [metroRunning, metroBpm, metroMeter, activeTab]);

  const handlePlayKeyboardKey = (midi: number) => {
    triggerTone(midi, sustainPedal ? 1.8 : 0.65, 0.14);
    setPressedMidis((prev) => [...prev, midi]);
    setTimeout(() => {
      setPressedMidis((prev) => prev.filter((m) => m !== midi));
    }, 240);
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const taps = [...tapTimesRef.current, now].slice(-4);
    tapTimesRef.current = taps;
    if (taps.length >= 2) {
      const diffs = taps.slice(1).map((t, i) => t - taps[i]);
      const avgMs = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const computedBpm = Math.min(208, Math.max(40, Math.round(60000 / avgMs)));
      setMetroBpm(computedBpm);
    }
  };

  const playEarChallenge = (mode: 'arpeggio' | 'together') => {
    const challenge = EAR_CHALLENGES[earTargetIdx];
    const rootMidi = 60;
    challenge.offsets.forEach((offset, i) => {
      const delayMs = mode === 'arpeggio' ? i * 360 : 0;
      window.setTimeout(() => {
        triggerTone(rootMidi + offset, 0.85, 0.12);
      }, delayMs);
    });
  };

  const handleGuessEar = (guessIndex: number) => {
    if (guessIndex === earTargetIdx) {
      setEarStreak((s) => s + 1);
      const nextIdx = (earTargetIdx + 1 + Math.floor(Math.random() * 4)) % EAR_CHALLENGES.length;
      setEarTargetIdx(nextIdx);
      setEarFeedback(`CORRECT — ${EAR_CHALLENGES[guessIndex].name.toUpperCase()}! Ready for next.`);
    } else {
      setEarStreak(0);
      setEarFeedback(`NOT QUITE — Listen again and compare the interval spacing.`);
    }
  };

  const beatsPerBar = Number(metroMeter.split('/')[0]);
  const pendulumAngle = !metroRunning || metroBeat === 0 ? 0 : metroBeat % 2 === 1 ? -22 : 22;

  return (
    <div className="min-h-screen bg-[#121013] text-[#E6E1E8] font-sans antialiased selection:bg-[#F3C64F] selection:text-[#121013] flex flex-col">
      {/* MINIMAL TOP HEADER */}
      <header className="border-b border-[#28242A] bg-[#141216] px-4 sm:px-8 py-3">
        <div className="max-w-[1520px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-bold text-base tracking-tight text-[#F3C64F]">
              Sanctuary · Vesper
            </span>
            <span className="text-[11px] font-mono text-[#7E7884]">CADENCE HYMNAL</span>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono text-[#58C4B6]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#58C4B6]" />
            <span>OFFLINE AUDIO ENGINE</span>
          </div>
        </div>
      </header>

      {/* STUDIO MODE TABS + GLOBAL VOICE & KEY TRANSPOSE CONTROLS */}
      <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 pt-5 pb-4 flex flex-wrap items-center justify-between gap-4">
        <nav className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'hymnal', label: '01 · HYMNAL & STAFF' },
              { id: 'keyboard', label: '02 · PIANO / ORGAN' },
              { id: 'metronome', label: '03 · METRONOME & TUNER' },
              { id: 'ear-training', label: '04 · EAR TRAINING' },
              { id: 'archive', label: '05 · ARCHIVE (5,397)' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.id !== 'hymnal') stopHymn();
                  setActiveTab(tab.id);
                }}
                className={`px-3.5 py-2 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                  active
                    ? 'bg-[#F3C64F] text-[#121013] border-[#F3C64F] font-bold'
                    : 'bg-[#171519] text-[#A8A2AD] border-[#2C282E] hover:border-[#4B454F] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <select
            value={instrument}
            onChange={(e) => setInstrument(e.target.value as InstrumentVoice)}
            className="bg-[#171519] border border-[#2C282E] text-[11px] font-mono text-[#E6E1E8] px-3 py-2 focus:outline-none focus:border-[#F3C64F]"
          >
            {INSTRUMENT_VOICES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setReverbWet((r) => (r === 0 ? 0.28 : r < 0.4 ? 0.55 : 0))}
            className="px-2.5 py-2 border border-[#2C282E] bg-[#171519] text-[10px] font-mono text-[#58C4B6] hover:border-[#58C4B6] transition-colors"
            title="Cycle Acoustic Space: Dry Studio -> Sanctuary -> Grand Cathedral"
          >
            {reverbWet === 0 ? 'ACOUSTIC: DRY' : reverbWet < 0.4 ? 'ACOUSTIC: SANCTUARY' : 'ACOUSTIC: CATHEDRAL'}
          </button>

          <div className="flex items-center border border-[#2C282E] bg-[#171519] text-[11px] font-mono">
            <button
              onClick={() => setTranspose((t) => Math.max(-6, t - 1))}
              className="px-2.5 py-2 text-[#A8A2AD] hover:text-white"
              title="Transpose Down"
            >
              -
            </button>
            <span className="px-2.5 py-2 text-[#E6E1E8] border-x border-[#2C282E]">
              KEY {transpose >= 0 ? `+${transpose}` : transpose}
            </span>
            <button
              onClick={() => setTranspose((t) => Math.min(6, t + 1))}
              className="px-2.5 py-2 text-[#A8A2AD] hover:text-white"
              title="Transpose Up"
            >
              +
            </button>
          </div>

          <select
            value={selectedHymn.keySharpsFlats}
            onChange={(e) => {
              const sharpsFlats = Number(e.target.value);
              const SHARP_ORDER = [5, 0, 7]; // F, C, G
              const FLAT_ORDER = [11, 4, 9]; // B, E, A
              const NAMES: Record<number, string> = {
                [-2]: 'Bb Major',
                [-1]: 'F Major',
                0: 'C Major',
                1: 'G Major',
                2: 'D Major',
              };
              const snapMidi = (m: number | null) => {
                if (m === null) return null;
                const pc = ((m % 12) + 12) % 12;
                const base = m - pc;
                // Normalize back to white-key C major first if accidental came from prior key
                let nat = pc;
                if ([6, 1, 8].includes(pc)) nat = pc - 1;
                if ([10, 3].includes(pc)) nat = pc + 1;
                if (sharpsFlats > 0 && SHARP_ORDER.slice(0, sharpsFlats).includes(nat)) return base + nat + 1;
                if (sharpsFlats < 0 && FLAT_ORDER.slice(0, Math.abs(sharpsFlats)).includes(nat)) return base + nat - 1;
                return base + nat;
              };
              setEditableNotes((prev) => prev.map((n) => ({ ...n, midi: snapMidi(n.midi) })));
              setCustomHymns((prev) =>
                prev.map((h) =>
                  h.number === selectedHymn.number
                    ? {
                        ...h,
                        keySharpsFlats: sharpsFlats,
                        keySignature: NAMES[sharpsFlats] || 'C Major',
                        parts: {
                          ...h.parts,
                          S: h.parts.S.map((n) => ({ ...n, midi: snapMidi(n.midi) })),
                          ...(h.parts.A ? { A: h.parts.A.map((n) => ({ ...n, midi: snapMidi(n.midi) })) } : {}),
                          ...(h.parts.T ? { T: h.parts.T.map((n) => ({ ...n, midi: snapMidi(n.midi) })) } : {}),
                          ...(h.parts.B ? { B: h.parts.B.map((n) => ({ ...n, midi: snapMidi(n.midi) })) } : {}),
                        },
                      }
                    : h
                )
              );
            }}
            title="Set Key Signature (snaps F/C/B/E for OMR & imported scores)"
            className="bg-[#171519] border border-[#2C282E] text-[10px] font-mono text-[#F3C64F] px-2.5 py-2 focus:outline-none focus:border-[#F3C64F]"
          >
            <option value={0}>C MAJ (0)</option>
            <option value={1}>G MAJ (1♯)</option>
            <option value={2}>D MAJ (2♯)</option>
            <option value={-1}>F MAJ (1♭)</option>
            <option value={-2}>Bb MAJ (2♭)</option>
          </select>

          <button
            onClick={async () => {
              if (esp32Connected) {
                try { await esp32WriterRef.current?.close(); } catch {}
                esp32WriterRef.current = null;
                setEsp32Connected(false);
                return;
              }
              const serialNav = (navigator as unknown as { serial?: { requestPort: () => Promise<{ open: (o: { baudRate: number }) => Promise<void>; writable: WritableStream<Uint8Array> | null }> } }).serial;
              if (!serialNav) {
                setImportStatus('WebSerial requires Chromium/Edge over HTTPS or localhost.');
                return;
              }
              try {
                const port = await serialNav.requestPort();
                await port.open({ baudRate: 115200 });
                esp32WriterRef.current = port.writable?.getWriter() || null;
                setEsp32Connected(true);
              } catch {
                // user cancelled
              }
            }}
            className={`px-2.5 py-2 border font-mono text-[10px] font-bold uppercase transition-colors ${
              esp32Connected
                ? 'border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4]'
                : 'border-[#2E2A33] bg-[#141216] text-[#A8A2AD] hover:text-white'
            }`}
            title="Connect ESP32 WS2812B Piano LED Strip via USB WebSerial (115200 baud)"
          >
            {esp32Connected ? '● ESP32 LED ON' : '○ ESP32 LED'}
          </button>
        </div>
      </div>

      {/* MAIN VIEWPORT CONTENT */}
      <main className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 pb-8 flex-1">
        {/* 01 · HYMNAL & STAFF */}
        {activeTab === 'hymnal' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <ArchitecturalFrame
              className={`lg:col-span-4 p-4 space-y-3 transition-colors ${isDragOver ? 'ring-1 ring-[#F3C64F] bg-[#1D1A16]/70' : ''}`}
            >
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isDragOver) setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={async (e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) await importScoreFile(file);
                }}
                className="space-y-3"
              >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#8E8894]">
                  HYMNAL INDEX ({filteredHymns.length})
                </span>
                <input
                  ref={scoreInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.musicxml,.xml,.mid,.midi"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) await importScoreFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  onClick={() => scoreInputRef.current?.click()}
                  className="px-2 py-1 border border-[#F3C64F]/70 bg-[#F3C64F]/15 text-[#F3C64F] font-mono text-[10px] font-bold uppercase hover:bg-[#F3C64F] hover:text-[#141218] transition-colors"
                  title="Drop or select a Sheet Music PNG/JPEG (Pure-Rust OMR), .musicxml, or .mid"
                >
                  + SHEET / SCORE
                </button>
              </div>
              {importStatus && (
                <div className="px-2.5 py-1.5 border border-[#4ECDC4]/40 bg-[#4ECDC4]/10 font-mono text-[10px] text-[#4ECDC4]">
                  {importStatus}
                </div>
              )}

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6E6873] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hymn # or title, or drop .png/.musicxml/.mid..."
                  className="w-full pl-9 pr-3 py-2 bg-[#110F12] border border-[#28242A] text-xs font-mono text-[#E6E1E8] placeholder:text-[#5E5863] focus:outline-none focus:border-[#F3C64F]"
                />
              </div>

              <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-0.5">
                {filteredHymns.map((hymn) => {
                  const isSelected = hymn.number === selectedHymn.number;
                  const isCustom = customHymns.some((c) => c.number === hymn.number);
                  return (
                    <div
                      key={hymn.number}
                      onClick={() => {
                        stopHymn();
                        setSelectedNumber(hymn.number);
                        setEditableNotes(hymn.parts.S);
                        setBpm(hymn.defaultTempo);
                      }}
                      className={`w-full text-left px-3.5 py-3 border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#1D1A16] border-[#F3C64F]'
                          : 'bg-[#141216] border-[#242026] hover:border-[#3E3942]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-medium ${
                            isSelected ? 'text-[#F3C64F]' : 'text-[#EAE5ED]'
                          }`}
                        >
                          {String(hymn.number).padStart(3, '0')} · {hymn.title}
                        </span>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setCustomHymns((prev) => prev.filter((c) => c.number !== hymn.number));
                              if (selectedNumber === hymn.number) {
                                setSelectedNumber(HYMNAL_CATALOG[0].number);
                                setEditableNotes(HYMNAL_CATALOG[0].parts.S);
                              }
                            }}
                            className="px-1.5 py-0.5 text-[10px] font-mono text-[#8E8894] hover:text-rose-400"
                            title="Remove imported score"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-[#76707C] mt-0.5">
                        {hymn.keySignature} · {hymn.authorMeta}
                      </p>
                    </div>
                  );
                })}
              </div>
              </div>
            </ArchitecturalFrame>

            <ArchitecturalFrame className="lg:col-span-8 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#8E8894] block">
                    HYMN #{String(selectedHymn.number).padStart(3, '0')} ·{' '}
                    {selectedHymn.keySignature.toUpperCase()} · {selectedHymn.timeSignature[0]}/
                    {selectedHymn.timeSignature[1]}
                  </span>
                  <h1 className="text-xl sm:text-2xl font-semibold text-white mt-0.5 tracking-tight">
                    {selectedHymn.title}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center border border-[#2C282E] bg-[#141216]" title="Toggle Soprano / Alto / Tenor / Bass vocal parts">
                    {(['S', 'A', 'T', 'B'] as const).map((part) => (
                      <button
                        key={part}
                        type="button"
                        onClick={() => setPartsEnabled((p) => ({ ...p, [part]: !p[part] }))}
                        className={`px-2 py-1.5 text-[10px] font-mono font-bold transition-colors ${
                          partsEnabled[part]
                            ? 'bg-[#58C4B6]/15 text-[#58C4B6]'
                            : 'text-[#5E5863] hover:text-[#A8A2AD]'
                        }`}
                      >
                        {part}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const bytes = exportHymnToMidiBytes(selectedHymn, editableNotes);
                      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/midi' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${selectedHymn.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.mid`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-2.5 py-1.5 text-[10px] font-mono uppercase border border-[#2E2A33] bg-[#141216] text-[#A8A2AD] hover:border-[#F3C64F] hover:text-[#F3C64F] transition-colors"
                    title="Export current score as Standard MIDI (.mid)"
                  >
                    EXPORT .MID
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !loopPhrase;
                      if (next) loopStartRef.current = activeNoteIndex ?? 0;
                      setLoopPhrase(next);
                    }}
                    className={`px-2.5 py-1.5 text-[10px] font-mono uppercase border transition-colors ${
                      loopPhrase
                        ? 'border-[#58C4B6] bg-[#58C4B6]/15 text-[#58C4B6]'
                        : 'border-[#2E2A33] bg-[#141216] text-[#A8A2AD] hover:border-[#58C4B6]'
                    }`}
                    title="Choir Practice Loop: repeat 8-note phrase from current beat"
                  >
                    {loopPhrase ? '↻ LOOPING 8' : '↻ LOOP 8'}
                  </button>
                  <button
                    onClick={() => setShowSymbolPalette((s) => !s)}
                    className={`px-2.5 py-1.5 text-[10px] font-mono uppercase border transition-colors ${
                      showSymbolPalette
                        ? 'border-[#58C4B6]/60 text-[#58C4B6] bg-[#142020]'
                        : 'border-[#2C282E] text-[#8E8894]'
                    }`}
                  >
                    SYMBOLS
                  </button>

                  <button
                    onClick={() => setHarmonyMode((h) => !h)}
                    className={`px-2.5 py-1.5 text-[10px] font-mono uppercase border transition-colors ${
                      harmonyMode
                        ? 'border-[#F3C64F]/60 text-[#F3C64F] bg-[#211D18]'
                        : 'border-[#2C282E] text-[#8E8894]'
                    }`}
                  >
                    {harmonyMode ? '4-PART' : 'SOLO'}
                  </button>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-[#A8A2AD]">{bpm} BPM</span>
                    <input
                      type="range"
                      min={60}
                      max={152}
                      value={bpm}
                      onChange={(e) => setBpm(Number(e.target.value))}
                      className="w-20 accent-[#F3C64F]"
                    />
                  </div>

                  <button
                    onClick={() => {
                      if (isPlaying) {
                        stopHymn();
                      } else {
                        setActiveNoteIndex(0);
                        setIsPlaying(true);
                      }
                    }}
                    className={`px-3.5 py-1.5 border text-[11px] font-mono uppercase tracking-wider flex items-center gap-2 transition-colors ${
                      isPlaying
                        ? 'bg-[#2B1B1E] border-[#E87A90] text-[#E87A90]'
                        : 'bg-[#172424] border-[#58C4B6] text-[#58C4B6] hover:bg-[#58C4B6] hover:text-[#121013]'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>STOP</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>PLAY</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <DarkStaffRenderer
                hymn={selectedHymn}
                customNotes={editableNotes}
                activeNoteIndex={activeNoteIndex}
                transpose={transpose}
                showHarmony={harmonyMode}
                onSelectBeat={(idx) => {
                  setActiveNoteIndex(idx);
                  setIsPlaying(true);
                }}
              />

              {showSymbolPalette && (
                <div className="bg-[#110F12] border border-[#242026] p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#8E8894]">
                    <span>NOTATION SYMBOL PALETTE (APPEND TO STAFF TO TEST TIMING & PITCH)</span>
                    <button
                      onClick={() => setEditableNotes(selectedHymn.parts.S)}
                      className="text-[#F3C64F] hover:underline flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>RESET SCORE</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { glyphKind: 'whole', label: 'Breve (8)', beats: 8, durationType: 'breve', midi: 67 },
                        { glyphKind: 'whole', label: 'Whole (4)', beats: 4, durationType: 'whole', midi: 67 },
                        { glyphKind: 'dotted-half', label: 'Dot Half (3)', beats: 3, durationType: 'dotted-half', midi: 69 },
                        { glyphKind: 'half', label: 'Half (2)', beats: 2, durationType: 'half', midi: 71 },
                        { glyphKind: 'dotted-quarter', label: 'Dot 1/4 (1.5)', beats: 1.5, durationType: 'dotted-quarter', midi: 72 },
                        { glyphKind: 'quarter', label: 'Quarter (1)', beats: 1, durationType: 'quarter', midi: 67 },
                        { glyphKind: 'eighth', label: 'Dot 1/8 (0.75)', beats: 0.75, durationType: 'dotted-eighth', midi: 69 },
                        { glyphKind: 'eighth', label: 'Eighth (0.5)', beats: 0.5, durationType: 'eighth', midi: 69 },
                        { glyphKind: 'eighth', label: 'Triplet (1/3)', beats: 0.33, durationType: 'triplet', midi: 71 },
                        { glyphKind: 'sixteenth', label: '16th (0.25)', beats: 0.25, durationType: 'sixteenth', midi: 71 },
                        { glyphKind: 'sixteenth', label: '32nd (0.125)', beats: 0.125, durationType: 'thirty-second', midi: 72 },
                        { glyphKind: 'rest-half', label: 'Whole Rest', beats: 4, durationType: 'whole', midi: null },
                        { glyphKind: 'rest-half', label: '1/2 Rest', beats: 2, durationType: 'half', midi: null },
                        { glyphKind: 'rest-quarter', label: '1/4 Rest', beats: 1, durationType: 'quarter', midi: null },
                        { glyphKind: 'rest-quarter', label: '1/8 Rest', beats: 0.5, durationType: 'eighth', midi: null },
                      ] as const
                    ).map((sym) => (
                      <button
                        key={sym.label}
                        onClick={() => {
                          if (sym.midi !== null) triggerTone(sym.midi, 0.35, 0.1);
                          setEditableNotes((prev) => [
                            ...prev,
                            {
                              midi: sym.midi,
                              beats: sym.beats,
                              durationType: sym.durationType,
                              syllable: sym.label.split(' ')[0],
                            },
                          ]);
                        }}
                        className="px-2.5 py-1 bg-[#171519] hover:bg-[#211E24] border border-[#2A262D] hover:border-[#58C4B6] text-xs font-mono text-[#E6E1E8] flex items-center gap-1.5 transition-colors"
                      >
                        <MiniNoteGlyph kind={sym.glyphKind} />
                        <span className="text-[10px] text-[#9E98A3]">{sym.label}</span>
                      </button>
                    ))}

                    {(
                      [
                        { glyph: '♯', label: 'Sharp', patch: { accidental: 'sharp' as AccidentalType } },
                        { glyph: '♭', label: 'Flat', patch: { accidental: 'flat' as AccidentalType } },
                        { glyph: '♮', label: 'Natural', patch: { accidental: 'natural' as AccidentalType } },
                        { glyph: '𝄐', label: 'Fermata', patch: { articulation: 'fermata' as ArticulationType } },
                        { glyph: '⌒', label: 'Tie', patch: { tieToNext: true } },
                        { glyph: 'f', label: 'Forte', patch: { dynamic: 'f' as DynamicMarking } },
                      ] as const
                    ).map((mod) => (
                      <button
                        key={mod.label}
                        onClick={() =>
                          setEditableNotes((prev) => {
                            if (prev.length === 0) return prev;
                            const copy = [...prev];
                            copy[copy.length - 1] = { ...copy[copy.length - 1], ...mod.patch };
                            return copy;
                          })
                        }
                        className="px-2 py-1 bg-[#171519] hover:bg-[#211D18] border border-[#2A262D] hover:border-[#F3C64F] text-[10px] font-mono text-[#F3C64F]"
                        title={`Apply ${mod.label} to last note`}
                      >
                        {mod.glyph} {mod.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1 pb-4 border-b border-[#242026]">
                <span className="text-[11px] font-mono uppercase text-[#76707C] mr-1">
                  CHORD PADS:
                </span>
                {selectedHymn.chordPads.map((chord, i) => {
                  const isActive = activeChordPad === `${chord}-${i}`;
                  return (
                    <button
                      key={`${chord}-${i}`}
                      onClick={() => {
                        const notes = CHORD_VOICINGS[chord] || [48, 60, 64, 67];
                        triggerChord(notes, 0.95);
                        setActiveChordPad(`${chord}-${i}`);
                        setTimeout(() => setActiveChordPad(null), 320);
                      }}
                      className={`px-3 py-1.5 text-xs font-mono border transition-colors ${
                        isActive
                          ? 'bg-[#F3C64F] text-[#121013] border-[#F3C64F] font-bold'
                          : 'bg-[#18161A] border-[#2E2A30] text-[#E6E1E8] hover:border-[#F3C64F]'
                      }`}
                    >
                      {chord}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-4 pt-1">
                {selectedHymn.verses.map((stanza, vIdx) => (
                  <div key={vIdx} className="space-y-1.5 font-serif italic text-base text-[#DCD7E0]">
                    {stanza.map((line, lIdx) => (
                      <p key={lIdx}>
                        {lIdx === 0 ? `${vIdx + 1}. ` : ''}
                        {line}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </ArchitecturalFrame>
          </div>
        )}

        {/* 02 · PIANO / ORGAN POLYPHONIC KEYBOARD */}
        {activeTab === 'keyboard' && (
          <ArchitecturalFrame className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs font-mono uppercase tracking-wider text-[#F3C64F]">
                POLYPHONIC MANUAL · CLICK OR KEYS A–L / W–U
              </span>

              <label className="flex items-center gap-2 text-xs font-mono text-[#E6E1E8] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sustainPedal}
                  onChange={(e) => setSustainPedal(e.target.checked)}
                  className="accent-[#F3C64F]"
                />
                <span>Sustain Pedal</span>
              </label>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-15 gap-1.5">
              {KEYBOARD_NOTES.map((keyObj) => {
                const isPressed = pressedMidis.includes(keyObj.midi);
                const freqHz = midiToFreq(keyObj.midi, transpose).toFixed(0);
                return (
                  <button
                    key={keyObj.note}
                    onMouseDown={() => handlePlayKeyboardKey(keyObj.midi)}
                    className={`h-44 sm:h-52 border flex flex-col items-center justify-between py-3 transition-all active:translate-y-0.5 select-none ${
                      keyObj.isBlack
                        ? isPressed
                          ? 'bg-[#2C2630] border-[#F3C64F] text-[#F3C64F]'
                          : 'bg-[#121013] border-[#2C282E] text-[#E6E1E8] hover:border-[#58C4B6]'
                        : isPressed
                        ? 'bg-[#F3C64F] border-[#F3C64F] text-[#121013]'
                        : 'bg-[#F3EFE4] border-[#D8D1C1] text-[#1A1715] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full px-1.5 text-[9px] font-mono opacity-65">
                      <span>[{keyObj.keyHint}]</span>
                      <span className={keyObj.midi < 60 ? 'text-[#58C4B6]' : 'text-[#F3C64F]'}>
                        {keyObj.midi < 60 ? 'LH' : 'RH'}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className="text-xs font-mono font-bold block">{keyObj.note}</span>
                      <span className="text-[9px] font-mono opacity-55">{freqHz}Hz</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#242026]">
              <span className="text-[11px] font-mono uppercase text-[#7E7884] mr-2">
                INSTANT TRIADS:
              </span>
              {['C', 'F', 'G', 'Am', 'D', 'Em', 'Eb', 'Bb'].map((triad) => (
                <button
                  key={triad}
                  onClick={() => triggerChord(CHORD_VOICINGS[triad], 1.1)}
                  className="px-3.5 py-1.5 bg-[#18161A] hover:bg-[#232026] border border-[#2E2A30] hover:border-[#F3C64F] text-xs font-mono text-white"
                >
                  {triad}
                </button>
              ))}
            </div>
          </ArchitecturalFrame>
        )}

        {/* 03 · METRONOME & TUNER */}
        {activeTab === 'metronome' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ArchitecturalFrame className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#F3C64F]">
                  PENDULUM METRONOME ({metroBpm} BPM)
                </span>

                <div className="flex items-center gap-1">
                  {(['2/4', '3/4', '4/4', '6/8'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMetroMeter(m)}
                      className={`px-2 py-1 text-[10px] font-mono border ${
                        metroMeter === m
                          ? 'bg-[#172424] border-[#58C4B6] text-[#58C4B6]'
                          : 'bg-[#18161A] border-[#2C282E] text-[#8E8894]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-36 bg-[#110F12] border border-[#262228] flex items-center justify-center relative overflow-hidden">
                <svg viewBox="0 0 120 110" className="w-28 h-28">
                  <polygon
                    points="60,10 42,102 78,102"
                    fill="none"
                    stroke="#3E3942"
                    strokeWidth="1.5"
                  />
                  <g
                    style={{
                      transform: `rotate(${pendulumAngle}deg)`,
                      transformOrigin: '60px 96px',
                      transition: 'transform 160ms ease-out',
                    }}
                  >
                    <line x1="60" y1="96" x2="60" y2="20" stroke="#F3C64F" strokeWidth="2" />
                    <rect x="54" y="42" width="12" height="10" fill="#58C4B6" />
                    <circle cx="60" cy="96" r="3.5" fill="#F3C64F" />
                  </g>
                </svg>
              </div>

              <div className="flex items-center justify-center gap-3">
                {Array.from({ length: beatsPerBar }, (_, i) => i + 1).map((b) => (
                  <div
                    key={b}
                    className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-mono transition-colors ${
                      metroBeat === b
                        ? b === 1
                          ? 'bg-[#F3C64F] text-[#121013] border-[#F3C64F] font-bold'
                          : 'bg-[#58C4B6] text-[#121013] border-[#58C4B6] font-bold'
                        : 'border-[#2E2A30] text-[#7E7884]'
                    }`}
                  >
                    {b}
                  </div>
                ))}
              </div>

              <input
                type="range"
                min={40}
                max={208}
                value={metroBpm}
                onChange={(e) => setMetroBpm(Number(e.target.value))}
                className="w-full accent-[#F3C64F]"
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setMetroRunning((r) => !r)}
                  className={`py-3 border text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 ${
                    metroRunning
                      ? 'bg-[#2B1B1E] border-[#E87A90] text-[#E87A90]'
                      : 'bg-[#18161A] border-[#2E2A30] text-white hover:border-[#58C4B6]'
                  }`}
                >
                  {metroRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{metroRunning ? 'STOP' : 'START'}</span>
                </button>

                <button
                  onClick={handleTapTempo}
                  className="py-3 bg-[#18161A] hover:bg-[#211D18] border border-[#F3C64F]/70 text-[#F3C64F] text-xs font-mono uppercase tracking-wider"
                >
                  TAP TEMPO
                </button>
              </div>
            </ArchitecturalFrame>

            <ArchitecturalFrame className="p-6 space-y-5">
              <span className="text-xs font-mono uppercase tracking-wider text-[#58C4B6] block">
                CHROMATIC REFERENCE PITCH FORK (A4 = 440 HZ)
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {REFERENCE_PITCHES.map((p) => {
                  const isActive = activeRefPitch === p.label;
                  return (
                    <button
                      key={p.label}
                      onClick={() => {
                        triggerTone(p.midi, 1.2, 0.14);
                        setActiveRefPitch(p.label);
                        setTimeout(() => setActiveRefPitch(null), 500);
                      }}
                      className={`p-3.5 border text-center transition-colors ${
                        isActive
                          ? 'bg-[#172424] border-[#58C4B6] text-[#58C4B6]'
                          : 'bg-[#18161A] border-[#2A262C] hover:border-[#F3C64F]'
                      }`}
                    >
                      <span className="text-xs font-mono font-bold text-white block">{p.label}</span>
                      <span className="text-[10px] font-mono text-[#7E7884] mt-1 block">
                        {p.freq.toFixed(1)}Hz
                      </span>
                    </button>
                  );
                })}
              </div>
            </ArchitecturalFrame>
          </div>
        )}

        {/* 04 · EAR TRAINING STUDIO */}
        {activeTab === 'ear-training' && (
          <div className="max-w-2xl mx-auto pt-4">
            <ArchitecturalFrame className="p-7 space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#F3C64F]">
                  INTERVAL & TRIAD STUDIO
                </span>

                <span className="px-3 py-1 bg-[#121F20] border border-[#58C4B6] text-[#58C4B6] text-xs font-mono">
                  STREAK: {earStreak}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => playEarChallenge('arpeggio')}
                  className="px-5 py-2.5 bg-[#172424] hover:bg-[#58C4B6] text-[#58C4B6] hover:text-[#121013] border border-[#58C4B6] text-xs font-mono uppercase tracking-wider flex items-center gap-2 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>HEAR ARPEGGIO</span>
                </button>

                <button
                  onClick={() => playEarChallenge('together')}
                  className="px-5 py-2.5 bg-[#18161A] hover:border-[#F3C64F] text-white border border-[#2E2A30] text-xs font-mono uppercase tracking-wider flex items-center gap-2 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>HEAR TOGETHER</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {EAR_CHALLENGES.map((item, idx) => (
                  <button
                    key={item.name}
                    onClick={() => handleGuessEar(idx)}
                    className="py-3 px-2 bg-[#18161A] hover:bg-[#211D18] border border-[#2C282E] hover:border-[#F3C64F] text-xs font-mono text-[#E6E1E8] transition-colors"
                  >
                    {item.name}
                  </button>
                ))}
              </div>

              <p className="text-center text-xs font-mono text-[#9A949E] pt-1">{earFeedback}</p>
            </ArchitecturalFrame>
          </div>
        )}

        {/* TAB 5: OFFLINE 10-HYMNAL ARCHIVE + 3,799 SHEET MUSIC PDFs */}
        {activeTab === 'archive' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <ArchitecturalFrame className="lg:col-span-4 bg-[#141216] border-[#29262C] p-4 flex flex-col gap-3 max-h-[76vh]">
              <select
                value={activeArchiveId}
                onChange={(e) => setActiveArchiveId(e.target.value)}
                className="w-full px-2.5 py-2 bg-[#1A171D] border border-[#2E2A30] text-xs font-mono text-[#F3C64F]"
              >
                {archiveBooks.length > 0 ? (
                  archiveBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.language.toUpperCase()} · {b.count} hymns · {b.pdf_count} PDFs)
                    </option>
                  ))
                ) : (
                  <option value="sda-hymnal">SDA Hymnal (EN · 695)</option>
                )}
              </select>
              <input
                value={archiveSearch}
                onChange={(e) => setArchiveSearch(e.target.value)}
                placeholder="Search hymn # or title..."
                className="w-full px-3 py-1.5 bg-[#1A171D] border border-[#2E2A30] text-xs font-mono text-white"
              />
              <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                {archiveHymns
                  .filter((h) => {
                    const q = archiveSearch.trim().toLowerCase();
                    if (!q) return true;
                    return `${h.number} ${h.title} ${h.tune || ''}`.toLowerCase().includes(q);
                  })
                  .slice(0, 120)
                  .map((h) => (
                    <button
                      key={`${h.number}-${h.title}`}
                      onClick={() => setActiveArchiveHymn(h)}
                      className={`w-full text-left px-2.5 py-2 border text-xs font-mono flex items-center justify-between gap-2 ${
                        activeArchiveHymn?.number === h.number
                          ? 'bg-[#F3C64F]/15 border-[#F3C64F] text-[#F3C64F]'
                          : 'bg-[#18161A] border-[#29262C] text-[#D7D2DC] hover:border-[#4B454F]'
                      }`}
                    >
                      <span className="truncate">#{h.number} · {h.title}</span>
                      {h.pdf && <span className="text-[9px] px-1 border border-[#58C4B6]/50 text-[#58C4B6] shrink-0">PDF</span>}
                    </button>
                  ))}
              </div>
            </ArchitecturalFrame>

            <ArchitecturalFrame className="lg:col-span-8 bg-[#141216] border-[#29262C] p-5 space-y-4 max-h-[76vh] overflow-y-auto">
              {activeArchiveHymn ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#29262C] pb-3">
                    <div>
                      <div className="text-[10px] font-mono text-[#58C4B6] uppercase">
                        #{activeArchiveHymn.number} · {activeArchiveHymn.tune || 'HYMN'} {activeArchiveHymn.meter ? `· ${activeArchiveHymn.meter}` : ''}
                      </div>
                      <h2 className="text-lg font-bold text-white mt-0.5">{activeArchiveHymn.title}</h2>
                      {activeArchiveHymn.scripture && (
                        <div className="text-xs font-mono text-[#F3C64F] mt-0.5">{activeArchiveHymn.scripture}</div>
                      )}
                    </div>
                    {activeArchiveHymn.pdf && (
                      <a
                        href={`/resources/hymnals/${activeArchiveHymn.pdf}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 border border-[#58C4B6] text-[#58C4B6] font-mono text-[10px] font-bold uppercase hover:bg-[#58C4B6] hover:text-[#121013]"
                      >
                        OPEN SHEET PDF ↗
                      </a>
                    )}
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <div className="space-y-3 text-xs leading-relaxed text-[#E6E1E8]">
                      {Array.isArray(activeArchiveHymn.verses) && activeArchiveHymn.verses.length > 0 ? (
                        activeArchiveHymn.verses.map((v: any, idx: number) => (
                          <div key={idx} className="p-3 bg-[#18161A] border border-[#29262C]">
                            <div className="font-mono text-[10px] text-[#F3C64F] uppercase mb-1">{v.label || `Verse ${idx + 1}`}</div>
                            <div className="whitespace-pre-line">{v.text}</div>
                          </div>
                        ))
                      ) : (
                        <div className="whitespace-pre-line p-3 bg-[#18161A] border border-[#29262C]">
                          {activeArchiveHymn.lyrics || 'Lyrics unavailable.'}
                        </div>
                      )}
                    </div>
                    {activeArchiveHymn.pdf && (
                      <div className="border border-[#29262C] bg-black/40 min-h-[420px] flex flex-col">
                        <div className="px-2.5 py-1 border-b border-[#29262C] font-mono text-[10px] text-[#9A949E]">
                          SHEET MUSIC PDF ({activeArchiveHymn.pdf})
                        </div>
                        <iframe
                          src={`/resources/hymnals/${activeArchiveHymn.pdf}`}
                          title={activeArchiveHymn.title}
                          className="w-full flex-1 min-h-[400px] bg-white"
                        />
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-xs font-mono text-[#9A949E]">Select a hymn from the archive to read lyrics &amp; sheet music.</div>
              )}
            </ArchitecturalFrame>
          </div>
        )}
      </main>
    </div>
  );
}