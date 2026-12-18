// Chord voicing finder: playable fingerings for a chord in any tuning. Pure functions.
import { mod12 } from './theory.js';

/**
 * Find root-position voicings (lowest played note is the root).
 *
 * Rules: 4+ strings played with no gaps, fretted notes within `maxSpan + 1` frets,
 * every chord tone present (the fifth may be dropped from 4-note chords), and open
 * strings only in shapes near the nut (no fretted note above `maxOpenFret`).
 *
 * Returns [{ frets: (number|null)[] low string first (null = muted), midis, base, score }]
 * sorted by neck position. By default only the best shape per position is kept.
 */
export function findVoicings(tuningMidi, rootPc, intervals, { maxFret = 12, maxSpan = 3, maxOpenFret = 4, limit = 8, perPosition = 1 } = {}) {
  const chordPcs = new Set(intervals.map((iv) => mod12(rootPc + iv)));
  const required = new Set(chordPcs);
  if (intervals.length >= 4) required.delete(mod12(rootPc + 7)); // fifth is optional in 7th/add9 chords
  const fifthPc = mod12(rootPc + 7);

  const strings = tuningMidi.length;
  const minPlayed = Math.min(4, strings);
  const options = tuningMidi.map((open) => {
    const list = [null];
    for (let fret = 0; fret <= maxFret; fret++) if (chordPcs.has(mod12(open + fret))) list.push(fret);
    return list;
  });

  const found = [];
  const frets = new Array(strings).fill(null);

  function evaluate() {
    const played = frets.map((f, s) => (f === null ? null : { s, f, pc: mod12(tuningMidi[s] + f) })).filter(Boolean);
    if (played.length < minPlayed || played[0].pc !== rootPc) return;
    const pcs = new Set(played.map((n) => n.pc));
    for (const pc of required) if (!pcs.has(pc)) return;

    const fretted = played.filter((n) => n.f > 0).map((n) => n.f);
    const minFretted = fretted.length ? Math.min(...fretted) : 0;
    const span = fretted.length ? Math.max(...fretted) - minFretted : 0;
    const opens = played.length - fretted.length;
    if (opens > 0 && fretted.length && Math.max(...fretted) > maxOpenFret) return; // no open strings up the neck
    const score = (strings - played.length) * 2 + span * 0.5 + minFretted * 0.15 - opens * 0.5 + (pcs.has(fifthPc) ? 0 : 0.5);
    found.push({ frets: [...frets], midis: played.map((n) => tuningMidi[n.s] + n.f), base: minFretted, score });
  }

  function search(s, started, ended, min, max) {
    if (s === strings) { evaluate(); return; }
    for (const fret of options[s]) {
      if (fret === null) {
        frets[s] = null;
        search(s + 1, started, started, min, max); // a mute after playing ends the block
        continue;
      }
      if (ended) continue; // no playing after a gap
      let nextMin = min, nextMax = max;
      if (fret > 0) {
        nextMin = Math.min(min, fret);
        nextMax = Math.max(max, fret);
        if (nextMax - nextMin > maxSpan) continue;
      }
      frets[s] = fret;
      search(s + 1, true, false, nextMin, nextMax);
    }
    frets[s] = null;
  }
  search(0, false, false, Infinity, -Infinity);

  found.sort((a, b) => a.score - b.score);
  const perBase = new Map();
  const kept = [];
  for (const v of found) {
    const count = perBase.get(v.base) ?? 0;
    if (count >= perPosition) continue;
    perBase.set(v.base, count + 1);
    kept.push(v);
  }
  return kept.slice(0, limit).sort((a, b) => a.base - b.base || a.score - b.score);
}

/** "x32010" style text; uses dashes when any fret has two digits. */
export function fretString(frets) {
  const cells = frets.map((f) => (f === null ? 'x' : String(f)));
  return cells.some((c) => c.length > 1) ? cells.join('-') : cells.join('');
}
