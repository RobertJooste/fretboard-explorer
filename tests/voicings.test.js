import test from 'node:test';
import assert from 'node:assert/strict';
import { findVoicings, fretString } from '../src/voicings.js';
import { CHORDS, TUNINGS, noteIndex, mod12 } from '../src/theory.js';

const STD = TUNINGS['Standard (EADGBE)'];
const all = (root, chord, tuning = STD) =>
  findVoicings(tuning, noteIndex(root), CHORDS[chord], { maxFret: 12, limit: 999, perPosition: 999 });
const shapes = (voicings) => voicings.map((v) => fretString(v.frets));

test('finds the classic open shapes', () => {
  assert.ok(shapes(all('C', 'Major')).includes('x32010'));
  assert.ok(shapes(all('G', 'Major')).includes('320003'));
  assert.ok(shapes(all('E', 'Minor')).includes('022000'));
  assert.ok(shapes(all('A', 'Minor')).includes('x02210'));
  assert.ok(shapes(all('D', 'Major')).includes('xx0232'));
  assert.ok(shapes(all('C', 'Major 7')).includes('x32000'));
  assert.ok(shapes(all('G', 'Dominant 7')).includes('320001'));
});

test('every voicing obeys the rules', () => {
  for (const [root, chord] of [['C', 'Major'], ['F#', 'Minor 7'], ['Bb', 'Dominant 7'], ['E', 'Sus4'], ['A', 'Diminished 7']]) {
    const intervals = CHORDS[chord];
    const rootPc = noteIndex(root);
    const chordPcs = new Set(intervals.map((i) => mod12(rootPc + i)));
    for (const v of all(root, chord)) {
      const played = v.frets.map((f, s) => (f === null ? null : { s, f })).filter(Boolean);
      assert.ok(played.length >= 4, `${root} ${chord} ${fretString(v.frets)}: at least 4 strings`);
      assert.equal(mod12(STD[played[0].s] + played[0].f), rootPc, 'root in the bass');
      const contiguous = played.every((n, i) => i === 0 || n.s === played[i - 1].s + 1);
      assert.ok(contiguous, `${fretString(v.frets)} has no gaps`);
      const fretted = played.filter((n) => n.f > 0).map((n) => n.f);
      if (fretted.length) assert.ok(Math.max(...fretted) - Math.min(...fretted) <= 3, 'within 4 frets');
      for (const n of played) assert.ok(chordPcs.has(mod12(STD[n.s] + n.f)), 'only chord tones');
    }
  }
});

test('open strings only appear in shapes near the nut', () => {
  for (const [root, chord] of [['C', 'Major'], ['A', 'Minor 7'], ['E', 'Dominant 7']]) {
    for (const v of all(root, chord)) {
      const fretted = v.frets.filter((f) => f > 0);
      if (v.frets.includes(0) && fretted.length) assert.ok(Math.max(...fretted) <= 4, `${root} ${chord} ${fretString(v.frets)}`);
    }
  }
});

test('the default result is varied across the neck and limited', () => {
  const result = findVoicings(STD, noteIndex('A'), CHORDS['Minor'], { maxFret: 12 });
  assert.ok(result.length > 0 && result.length <= 8);
  const bases = result.map((v) => v.base);
  assert.deepEqual(bases, [...bases].sort((a, b) => a - b), 'sorted by position');
  assert.equal(new Set(bases).size, bases.length, 'one shape per position');
});

test('works in other tunings (DADGAD open D chord is all open strings)', () => {
  assert.ok(shapes(all('D', 'Sus4', TUNINGS['DADGAD'])).includes('000000'));
});

test('fretString formats muted, open and two-digit frets', () => {
  assert.equal(fretString([null, 3, 2, 0, 1, 0]), 'x32010');
  assert.equal(fretString([null, 10, 12, 12, 11, null]), 'x-10-12-12-11-x');
});
