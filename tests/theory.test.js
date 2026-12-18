import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCALES, CHORDS, TUNINGS, pitchSet, analyze, diatonicChords, buildFretboard, noteName, noteIndex,
  mod12, midiToFrequency, scalePath, chordNotes, lowestMidiWithPc, spellPitch, intervalLabel,
} from '../src/theory.js';

const names = (rootName, kind, intervals) =>
  [...analyze(noteIndex(rootName), rootName, intervals, kind).values()].map((n) => n.name);

test('C major contains the seven natural notes', () => {
  const pcs = [...pitchSet(0, SCALES['Major (Ionian)']).keys()].sort((a, b) => a - b);
  assert.deepEqual(pcs, [0, 2, 4, 5, 7, 9, 11]);
});

test('standard tuning: low E fret 5 is A, open high E is E', () => {
  const board = buildFretboard(TUNINGS['Standard (EADGBE)'], 12);
  assert.equal(noteName(board[0][5].pc), 'A');
  assert.equal(noteName(board[5][0].pc), 'E');
  assert.equal(board.length, 6);
  assert.equal(board[0].length, 13);
});

test('DADGAD open strings spell D A D G A D', () => {
  const board = buildFretboard(TUNINGS['DADGAD'], 0);
  assert.deepEqual(board.map((s) => noteName(s[0].pc)), ['D', 'A', 'D', 'G', 'A', 'D']);
});

test('wrap-around and flats', () => {
  assert.equal(noteName(1, true), 'Db');
  assert.equal(mod12(-1), 11);
});

test('A4 is 440 Hz', () => assert.ok(Math.abs(midiToFrequency(69) - 440) < 1e-9));

// ---- spelling ----
test('F# major is spelled with E#, not F', () => {
  assert.deepEqual(names('F#', 'scale', SCALES['Major (Ionian)']), ['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#']);
});

test('Db major and Eb natural minor use flats', () => {
  assert.deepEqual(names('Db', 'scale', SCALES['Major (Ionian)']), ['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C']);
  assert.deepEqual(names('Eb', 'scale', SCALES['Natural minor']), ['Eb', 'F', 'Gb', 'Ab', 'Bb', 'Cb', 'Db']);
});

test('modes and non-heptatonic scales keep one letter per degree where it applies', () => {
  assert.deepEqual(names('D', 'scale', SCALES['Lydian']), ['D', 'E', 'F#', 'G#', 'A', 'B', 'C#']);
  assert.deepEqual(names('C', 'scale', SCALES['Blues']), ['C', 'Eb', 'F', 'Gb', 'G', 'Bb']);
  assert.deepEqual(names('A', 'scale', SCALES['Minor pentatonic']), ['A', 'C', 'D', 'E', 'G']);
});

test('chord spelling: C dim7 has Bbb, C aug has G#, Cmaj7 is C E G B', () => {
  assert.deepEqual(names('C', 'chord', CHORDS['Diminished 7']), ['C', 'Eb', 'Gb', 'Bbb']);
  assert.deepEqual(names('C', 'chord', CHORDS['Augmented']), ['C', 'E', 'G#']);
  assert.deepEqual(names('C', 'chord', CHORDS['Major 7']), ['C', 'E', 'G', 'B']);
});

test('Add9 wraps the ninth into the octave and is labelled 9', () => {
  const info = analyze(0, 'C', CHORDS['Add9'], 'chord');
  assert.equal(info.get(2).name, 'D');
  assert.equal(info.get(2).label, '9');
});

test('interval labels', () => {
  assert.equal(intervalLabel(3, 3), 'b3');
  assert.equal(intervalLabel(6, 4), '#4');
  assert.equal(intervalLabel(8, 5), '#5');
  assert.equal(intervalLabel(0, 1), '1');
  assert.equal(spellPitch('C', 0, 9, 7), 'Bbb');
});

// ---- diatonic chords ----
test('C major triads: C Dm Em F G Am Bdim, numerals I ii iii IV V vi vii°', () => {
  const chords = diatonicChords(0, 'C', SCALES['Major (Ionian)']);
  assert.deepEqual(chords.map((c) => c.name), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']);
  assert.deepEqual(chords.map((c) => c.numeral), ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
});

test('C major sevenths: Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bm7b5', () => {
  const chords = diatonicChords(0, 'C', SCALES['Major (Ionian)'], true);
  assert.deepEqual(chords.map((c) => c.name), ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']);
});

test('A harmonic minor sevenths include the augmented major seventh and dim7', () => {
  const chords = diatonicChords(9, 'A', SCALES['Harmonic minor'], true);
  assert.deepEqual(chords.map((c) => c.name), ['Am(maj7)', 'Bm7b5', 'Cmaj7#5', 'Dm7', 'E7', 'Fmaj7', 'G#dim7']);
});

test('F# major triads are spelled correctly', () => {
  const chords = diatonicChords(6, 'F#', SCALES['Major (Ionian)']);
  assert.deepEqual(chords.map((c) => c.name), ['F#', 'G#m', 'A#m', 'B', 'C#', 'D#m', 'E#dim']);
});

test('diatonic chords exist only for 7-note scales', () => {
  assert.deepEqual(diatonicChords(0, 'C', SCALES['Minor pentatonic']), []);
});

test('every 7-note scale yields only known chord qualities', () => {
  for (const [name, intervals] of Object.entries(SCALES)) {
    if (intervals.length !== 7) continue;
    for (const sevenths of [false, true]) {
      for (const chord of diatonicChords(0, 'C', intervals, sevenths)) {
        assert.ok(!chord.name.endsWith('?'), `${name} degree ${chord.degree + 1} (${sevenths ? '7th' : 'triad'}): ${chord.intervals}`);
      }
    }
  }
});

// ---- playback helpers ----
test('scalePath goes up an octave and back down, top note once', () => {
  assert.deepEqual(scalePath(40, [0, 2, 4]), [40, 42, 44, 52, 44, 42, 40]);
});

test('lowest root and chord notes', () => {
  const board = buildFretboard(TUNINGS['Standard (EADGBE)'], 12);
  assert.equal(lowestMidiWithPc(board, noteIndex('G')), 43); // low E string, fret 3
  assert.deepEqual(chordNotes(43, [0, 4, 7]), [43, 47, 50]);
  // within frets 4-12 the lowest G is fret 5 on the D string (open low-E-string G at fret 3 is excluded)
  assert.equal(lowestMidiWithPc(board, noteIndex('G'), { from: 4, to: 12 }), 55);
  // no G anywhere on fret 4 in standard tuning
  assert.equal(lowestMidiWithPc(board, noteIndex('G'), { from: 4, to: 4 }), null);
});
