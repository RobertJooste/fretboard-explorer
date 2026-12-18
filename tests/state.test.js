import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE, sanitize, toQuery, fromQuery } from '../src/state.js';

test('defaults survive a round trip through the query string', () => {
  assert.deepEqual(fromQuery(toQuery(DEFAULT_STATE)), sanitize(DEFAULT_STATE));
});

test('a customised state survives a round trip', () => {
  const state = sanitize({ mode: 'scale', root: 6, type: 'Dorian', tuning: 'DADGAD', frets: 22, labels: 'interval',
    flats: true, lefty: true, from: 5, to: 9, diatonic: 'sevenths', overlay: 3, speed: 'fast' });
  assert.deepEqual(fromQuery(`#${toQuery(state)}`), state);
});

test('garbage input falls back to safe defaults', () => {
  const state = fromQuery('m=banana&r=99&t=__proto__&u=nope&f=13&l=x&a=-4&z=abc&o=77&s=warp&b=maybe');
  assert.deepEqual(state, sanitize(DEFAULT_STATE));
});

test('the type must belong to the mode', () => {
  assert.equal(sanitize({ mode: 'chord', type: 'Dorian' }).type, 'Major');
  assert.equal(sanitize({ mode: 'scale', type: 'Major' }).type, 'Major (Ionian)');
});

test('fret range is clamped and ordered', () => {
  const outOfRange = sanitize({ frets: 12, from: 20, to: 5 }); // invalid from falls back to 0, valid to is kept
  assert.deepEqual([outOfRange.from, outOfRange.to], [0, 5]);
  const s = sanitize({ frets: 15, from: 7, to: 3 });
  assert.ok(s.from <= s.to && s.to <= 15);
});

test('chord overlay is only kept for 7-note scales', () => {
  assert.equal(sanitize({ type: 'Dorian', overlay: 2 }).overlay, 2);
  assert.equal(sanitize({ type: 'Minor pentatonic', overlay: 2 }).overlay, null);
  assert.equal(sanitize({ mode: 'chord', overlay: 2 }).overlay, null);
});
