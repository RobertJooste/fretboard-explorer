// Pure music-theory helpers. No DOM, no audio: easy to test.

export const NOTES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const NOTES_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];

export const SCALES = {
  'Major (Ionian)':   [0, 2, 4, 5, 7, 9, 11],
  'Natural minor':    [0, 2, 3, 5, 7, 8, 10],
  'Major pentatonic': [0, 2, 4, 7, 9],
  'Minor pentatonic': [0, 3, 5, 7, 10],
  'Blues':            [0, 3, 5, 6, 7, 10],
  'Dorian':           [0, 2, 3, 5, 7, 9, 10],
  'Phrygian':         [0, 1, 3, 5, 7, 8, 10],
  'Lydian':           [0, 2, 4, 6, 7, 9, 11],
  'Mixolydian':       [0, 2, 4, 5, 7, 9, 10],
  'Locrian':          [0, 1, 3, 5, 6, 8, 10],
  'Harmonic minor':   [0, 2, 3, 5, 7, 8, 11],
  'Melodic minor':    [0, 2, 3, 5, 7, 9, 11],
};

export const CHORDS = {
  'Major':              [0, 4, 7],
  'Minor':              [0, 3, 7],
  'Dominant 7':         [0, 4, 7, 10],
  'Major 7':            [0, 4, 7, 11],
  'Minor 7':            [0, 3, 7, 10],
  'Half-diminished 7':  [0, 3, 6, 10],
  'Diminished':         [0, 3, 6],
  'Diminished 7':       [0, 3, 6, 9],
  'Augmented':          [0, 4, 8],
  'Minor/major 7':      [0, 3, 7, 11],
  'Sus2':               [0, 2, 7],
  'Sus4':               [0, 5, 7],
  'Add9':               [0, 4, 7, 14],
};

// Open-string MIDI note numbers, listed low string to high string.
export const TUNINGS = {
  'Standard (EADGBE)':  [40, 45, 50, 55, 59, 64],
  'Drop D':             [38, 45, 50, 55, 59, 64],
  'Half step down':     [39, 44, 49, 54, 58, 63],
  'DADGAD':             [38, 45, 50, 55, 57, 62],
  'Open G (DGDGBD)':    [38, 43, 50, 55, 59, 62],
  'Open D (DADF#AD)':   [38, 45, 50, 54, 57, 62],
};

export const mod12 = (n) => ((n % 12) + 12) % 12;

export function noteName(pitchClass, useFlats = false) {
  return (useFlats ? NOTES_FLAT : NOTES_SHARP)[mod12(pitchClass)];
}

export function noteIndex(name) {
  const i = NOTES_SHARP.indexOf(name);
  return i >= 0 ? i : NOTES_FLAT.indexOf(name);
}

// Plain pitch-class set: Map of pitch class -> semitones above the root.
export function pitchSet(rootPc, intervals) {
  const set = new Map();
  for (const iv of intervals) {
    const pc = mod12(rootPc + iv);
    if (!set.has(pc)) set.set(pc, mod12(iv));
  }
  return set;
}

// ---- note spelling -------------------------------------------------------------
// A scale or chord spells each note with its own letter (F# major has E#, not F),
// so we assign a scale degree to every interval and derive the letter from it.

const ACCIDENTALS = { '-2': 'bb', '-1': 'b', '0': '', '1': '#', '2': '##' };
const MAJOR_SEMITONES = [0, 2, 4, 5, 7, 9, 11];
// Degree to use for an interval when the set is not a 7-note scale.
const CHORD_DEGREE = { 0: 1, 2: 2, 3: 3, 4: 3, 5: 4, 6: 5, 7: 5, 8: 5, 9: 7, 10: 7, 11: 7 };
const SCALE_DEGREE = { 0: 1, 1: 2, 2: 2, 3: 3, 4: 3, 5: 4, 6: 5, 7: 5, 8: 6, 9: 6, 10: 7, 11: 7 };

export function spellPitch(rootName, rootPc, interval, degree) {
  const letterIdx = (LETTERS.indexOf(rootName[0]) + degree - 1) % 7;
  const target = mod12(rootPc + interval);
  const diff = mod12(target - NATURAL_PC[letterIdx] + 6) - 6;
  const accidental = ACCIDENTALS[diff];
  return accidental === undefined ? noteName(target, rootName.includes('b')) : LETTERS[letterIdx] + accidental;
}

// "b3", "#4", "bb7", "9" ... relative to the major scale built on the same root.
export function intervalLabel(interval, degree) {
  const shown = interval >= 12 ? degree + 7 : degree;
  const diff = mod12(interval) - MAJOR_SEMITONES[degree - 1];
  const prefix = { '-2': 'bb', '-1': 'b', '0': '', '1': '#' }[diff] ?? '';
  return prefix + shown;
}

/**
 * Analyse a scale or chord.
 * Returns Map(pitch class -> { interval, degree, label, name }) in the order of `intervals`.
 */
export function analyze(rootPc, rootName, intervals, kind) {
  const isHeptatonic = kind === 'scale' && intervals.length === 7;
  const fallback = kind === 'chord' ? CHORD_DEGREE : SCALE_DEGREE;
  const out = new Map();
  intervals.forEach((interval, i) => {
    const semis = mod12(interval);
    const degree = isHeptatonic ? i + 1 : fallback[semis];
    const pc = mod12(rootPc + interval);
    if (out.has(pc)) return;
    out.set(pc, {
      interval: semis,
      degree,
      label: intervalLabel(interval, degree),
      name: spellPitch(rootName, rootPc, interval, degree),
    });
  });
  return out;
}

// ---- diatonic chords -----------------------------------------------------------

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const QUALITIES = {
  '0,4,7':    { suffix: '',        upper: true,  mark: '' },
  '0,3,7':    { suffix: 'm',       upper: false, mark: '' },
  '0,3,6':    { suffix: 'dim',     upper: false, mark: '°' },
  '0,4,8':    { suffix: 'aug',     upper: true,  mark: '+' },
  '0,4,7,11': { suffix: 'maj7',    upper: true,  mark: '' },
  '0,3,7,10': { suffix: 'm7',      upper: false, mark: '' },
  '0,4,7,10': { suffix: '7',       upper: true,  mark: '' },
  '0,3,6,10': { suffix: 'm7b5',    upper: false, mark: 'ø' },
  '0,3,6,9':  { suffix: 'dim7',    upper: false, mark: '°' },
  '0,3,7,11': { suffix: 'm(maj7)', upper: false, mark: '' },
  '0,4,8,11': { suffix: 'maj7#5',  upper: true,  mark: '+' },
};

/** Chords built by stacking thirds on each degree of a 7-note scale. [] for other scales. */
export function diatonicChords(rootPc, rootName, scaleIntervals, sevenths = false) {
  if (scaleIntervals.length !== 7) return [];
  const names = analyze(rootPc, rootName, scaleIntervals, 'scale');
  const stack = sevenths ? [0, 2, 4, 6] : [0, 2, 4];
  return scaleIntervals.map((iv, i) => {
    const picks = stack.map((k) => (i + k) % 7);
    const intervals = picks.map((j) => mod12(scaleIntervals[j] - iv));
    const quality = QUALITIES[intervals.join(',')] ?? { suffix: '?', upper: true, mark: '' };
    const chordRootPc = mod12(rootPc + iv);
    const numeral = quality.upper ? NUMERALS[i] : NUMERALS[i].toLowerCase();
    return {
      degree: i,
      rootPc: chordRootPc,
      intervals,
      pcs: picks.map((j) => mod12(rootPc + scaleIntervals[j])),
      name: names.get(chordRootPc).name + quality.suffix,
      numeral: numeral + quality.mark,
    };
  });
}

// ---- fretboard -----------------------------------------------------------------

// frets + 1 cells per string (fret 0 = open string). Strings low to high.
export function buildFretboard(tuningMidi, frets) {
  return tuningMidi.map((open) =>
    Array.from({ length: frets + 1 }, (_, fret) => ({ fret, midi: open + fret, pc: mod12(open + fret) }))
  );
}

// Lowest note with this pitch class, optionally only within a fret range.
export function lowestMidiWithPc(board, pc, { from = 0, to = Infinity } = {}) {
  let lowest = Infinity;
  for (const strings of board) {
    for (const cell of strings) {
      if (cell.pc === pc && cell.fret >= from && cell.fret <= to && cell.midi < lowest) lowest = cell.midi;
    }
  }
  return lowest === Infinity ? null : lowest;
}

// Up one octave then back down (the top note is played once).
export function scalePath(startMidi, intervals) {
  const up = [...intervals, 12].map((iv) => startMidi + iv);
  return [...up, ...up.slice(0, -1).reverse()];
}

export const chordNotes = (startMidi, intervals) => intervals.map((iv) => startMidi + iv);

export const midiToFrequency = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
