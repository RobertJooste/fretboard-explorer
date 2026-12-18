// App state: validation and (de)serialisation to a URL query string.
import { SCALES, CHORDS, TUNINGS } from './theory.js';

export const FRET_OPTIONS = [12, 15, 22];
export const LABEL_OPTIONS = ['note', 'interval', 'none'];
export const SPEED_OPTIONS = ['slow', 'medium', 'fast'];
export const DIATONIC_OPTIONS = ['triads', 'sevenths'];

export const DEFAULT_STATE = Object.freeze({
  mode: 'scale', root: 0, type: 'Major (Ionian)', tuning: 'Standard (EADGBE)',
  frets: 15, labels: 'note', flats: false, lefty: false, from: 0, to: 15,
  diatonic: 'triads', overlay: null, speed: 'medium',
});

const KEYS = { mode: 'm', root: 'r', type: 't', tuning: 'u', frets: 'f', labels: 'l', flats: 'b',
  lefty: 'h', from: 'a', to: 'z', diatonic: 'd', overlay: 'o', speed: 's' };

const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
const int = (value, min, max, fallback) => (Number.isInteger(value) && value >= min && value <= max ? value : fallback);

/** Turn any (possibly hostile or outdated) object into a valid state. */
export function sanitize(raw = {}) {
  const d = DEFAULT_STATE;
  const mode = pick(raw.mode, ['scale', 'chord'], d.mode);
  const source = mode === 'scale' ? SCALES : CHORDS;
  const type = Object.hasOwn(source, raw.type) ? raw.type : Object.keys(source)[0];
  const frets = pick(raw.frets, FRET_OPTIONS, d.frets);
  const from = int(raw.from, 0, frets, 0);
  const to = int(raw.to, from, frets, frets);
  const canOverlay = mode === 'scale' && source[type].length === 7;
  return {
    mode, type, frets, from, to,
    root: int(raw.root, 0, 11, d.root),
    tuning: Object.hasOwn(TUNINGS, raw.tuning) ? raw.tuning : d.tuning,
    labels: pick(raw.labels, LABEL_OPTIONS, d.labels),
    flats: raw.flats === true,
    lefty: raw.lefty === true,
    diatonic: pick(raw.diatonic, DIATONIC_OPTIONS, d.diatonic),
    overlay: canOverlay ? int(raw.overlay, 0, 6, null) : null,
    speed: pick(raw.speed, SPEED_OPTIONS, d.speed),
  };
}

export function toQuery(state) {
  const params = new URLSearchParams();
  for (const [key, short] of Object.entries(KEYS)) {
    const v = state[key];
    if (v === null || v === undefined) continue;
    params.set(short, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  }
  return params.toString();
}

export function fromQuery(query) {
  const params = new URLSearchParams(query.replace(/^[#?]/, ''));
  const text = (key) => params.get(KEYS[key]) ?? undefined;
  const num = (key) => (params.has(KEYS[key]) ? Number(params.get(KEYS[key])) : undefined);
  const flag = (key) => (params.has(KEYS[key]) ? params.get(KEYS[key]) === '1' : undefined);
  return sanitize({
    mode: text('mode'), type: text('type'), tuning: text('tuning'), labels: text('labels'),
    diatonic: text('diatonic'), speed: text('speed'),
    root: num('root'), frets: num('frets'), from: num('from'), to: num('to'), overlay: num('overlay'),
    flats: flag('flats'), lefty: flag('lefty'),
  });
}
