import {
  SCALES, CHORDS, TUNINGS, noteName, analyze, diatonicChords, buildFretboard,
  lowestMidiWithPc, scalePath, chordNotes,
} from './theory.js';
import { fromQuery, toQuery, sanitize } from './state.js';
import { renderFretboard, highlightMidis } from './fretboard.js';
import { findVoicings, fretString } from './voicings.js';
import { chordDiagram } from './diagram.js';
import { playNote, playSequence, stop as stopAudio, isPlaying } from './audio.js';

const STORAGE_KEY = 'fretboard-explorer:v1';
const STEP_SECONDS = { slow: 0.7, medium: 0.45, fast: 0.28 };
const ROOT_LABELS = ['C', 'C#/Db', 'D', 'D#/Eb', 'E', 'F', 'F#/Gb', 'G', 'G#/Ab', 'A', 'A#/Bb', 'B'];

const $ = (id) => document.getElementById(id);
const els = Object.fromEntries(['mode', 'root', 'type', 'type-label', 'tuning', 'frets', 'from', 'to', 'labels',
  'flats', 'lefty', 'speed', 'play', 'share', 'summary', 'board', 'diatonic', 'diatonic-kind', 'diatonic-buttons',
  'voicings', 'voicings-title', 'voicing-row']
  .map((id) => [id, $(id)]));

// ---- state: URL hash first (shareable), then localStorage, then defaults ----
function loadState() {
  let saved = '';
  try { saved = localStorage.getItem(STORAGE_KEY) ?? ''; } catch { /* storage blocked: fine */ }
  return fromQuery(location.hash.slice(1) || saved);
}
let state = loadState();

function persist() {
  const query = toQuery(state);
  history.replaceState(null, '', `#${query}`);
  try { localStorage.setItem(STORAGE_KEY, query); } catch { /* ignore */ }
}

function update(patch) {
  stopAudio();
  state = sanitize({ ...state, ...patch });
  render();
  persist();
}

// ---- derived data ----
function derive() {
  const rootName = noteName(state.root, state.flats);
  const intervals = (state.mode === 'scale' ? SCALES : CHORDS)[state.type];
  const info = analyze(state.root, rootName, intervals, state.mode);
  const diatonic = state.mode === 'scale' ? diatonicChords(state.root, rootName, intervals, state.diatonic === 'sevenths') : [];
  const overlay = state.overlay === null ? null : diatonic[state.overlay] ?? null;
  const board = buildFretboard(TUNINGS[state.tuning], state.frets);
  return { rootName, intervals, info, diatonic, overlay, board };
}

// ---- rendering ----
function fillSelect(select, options, selected) {
  select.replaceChildren(...options.map(([value, label]) => {
    const option = document.createElement('option');
    option.value = String(value);
    option.textContent = label;
    return option;
  }));
  select.value = String(selected);
}

function render() {
  const d = derive();
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, String(from + i)]);

  fillSelect(els.root, ROOT_LABELS.map((label, pc) => [pc, label]), state.root);
  const source = state.mode === 'scale' ? SCALES : CHORDS;
  fillSelect(els.type, Object.keys(source).map((k) => [k, k]), state.type);
  fillSelect(els.tuning, Object.keys(TUNINGS).map((k) => [k, k]), state.tuning);
  fillSelect(els.from, range(0, state.frets), state.from);
  fillSelect(els.to, range(0, state.frets), state.to);
  els.mode.value = state.mode;
  els['type-label'].textContent = state.mode === 'scale' ? 'Scale' : 'Chord';
  els.frets.value = String(state.frets);
  els.labels.value = state.labels;
  els.speed.value = state.speed;
  els.flats.checked = state.flats;
  els.lefty.checked = state.lefty;
  els['diatonic-kind'].value = state.diatonic;
  els.play.textContent = '▶ Play';

  renderDiatonic(d);
  renderVoicings(d);

  renderFretboard(els.board, {
    board: d.board, frets: state.frets, from: state.from, to: state.to,
    lefty: state.lefty, labels: state.labels, info: d.info,
    chordPcs: d.overlay ? new Set(d.overlay.pcs) : null,
    onPlay: playClicked,
  });

  const names = [...d.info.values()].map((n) => n.name).join(' ');
  const overlayText = d.overlay ? `. Highlighted: ${d.overlay.name} (${d.overlay.pcs.map((pc) => d.info.get(pc).name).join(' ')})` : '';
  els.summary.textContent = `${d.rootName} ${state.type}: ${names}${overlayText}`;
}

function renderDiatonic(d) {
  els.diatonic.hidden = d.diatonic.length === 0;
  els['diatonic-buttons'].replaceChildren(...d.diatonic.map((chord) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(state.overlay === chord.degree));
    const numeral = document.createElement('small');
    numeral.textContent = chord.numeral;
    button.append(numeral, chord.name);
    button.addEventListener('click', () => toggleChord(chord));
    return button;
  }));
}

// Chord shapes for the chord on screen: the selected chord in Chord mode, or the highlighted chord in a key.
function renderVoicings(d) {
  const chord = state.mode === 'chord'
    ? { name: `${d.rootName} ${state.type}`, rootPc: state.root, intervals: d.intervals }
    : d.overlay && { name: d.overlay.name, rootPc: d.overlay.rootPc, intervals: d.overlay.intervals };
  const tuningMidi = TUNINGS[state.tuning];
  const voicings = chord ? findVoicings(tuningMidi, chord.rootPc, chord.intervals, { maxFret: Math.min(state.frets, 15) }) : [];

  els.voicings.hidden = voicings.length === 0;
  if (voicings.length === 0) return;
  els['voicings-title'].textContent = `Ways to play ${chord.name}`;
  els['voicing-row'].replaceChildren(...voicings.map((voicing) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `${chord.name} shape ${fretString(voicing.frets)}, play`);
    const caption = document.createElement('span');
    caption.textContent = fretString(voicing.frets);
    button.append(chordDiagram(voicing, { tuningMidi, rootPc: chord.rootPc }), caption);
    button.addEventListener('click', () => runSequence([{ midis: voicing.midis, duration: 1.2, strum: true }]));
    return button;
  }));
}

// ---- playback ----
function playClicked(midi) {
  if (isPlaying()) return;
  playNote(midi);
  highlightMidis(els.board, [midi]);
  setTimeout(() => { if (!isPlaying()) highlightMidis(els.board, []); }, 350);
}

function runSequence(steps) {
  playSequence(steps, {
    onStep: (step) => highlightMidis(els.board, step.midis),
    onEnd: () => { highlightMidis(els.board, []); els.play.textContent = '▶ Play'; },
  });
  els.play.textContent = '■ Stop';
}

function arpeggioThenStrum(startMidi, intervals, step) {
  const notes = chordNotes(startMidi, intervals);
  return [...notes.map((midi) => ({ midis: [midi], duration: step })), { midis: notes, duration: step * 3, strum: true }];
}

function togglePlay() {
  if (isPlaying()) { stopAudio(); return; }
  const d = derive();
  const start = lowestMidiWithPc(d.board, state.root, { from: state.from, to: state.to });
  if (start === null) return;
  const step = STEP_SECONDS[state.speed];
  runSequence(state.mode === 'scale'
    ? scalePath(start, d.intervals).map((midi) => ({ midis: [midi], duration: step }))
    : arpeggioThenStrum(start, d.intervals, step));
}

function toggleChord(chord) {
  const selecting = state.overlay !== chord.degree;
  update({ overlay: selecting ? chord.degree : null });
  if (!selecting) return;
  const start = lowestMidiWithPc(derive().board, chord.rootPc, { from: state.from, to: state.to }) ?? lowestMidiWithPc(derive().board, chord.rootPc);
  if (start !== null) runSequence([{ midis: chordNotes(start, chord.intervals), duration: 1.2, strum: true }]);
}

async function copyLink() {
  const original = els.share.textContent;
  try {
    await navigator.clipboard.writeText(location.href);
    els.share.textContent = 'Copied!';
  } catch {
    els.share.textContent = 'Copy from the address bar';
  }
  setTimeout(() => { els.share.textContent = original; }, 1800);
}

// ---- wiring ----
const listen = (el, handler) => el.addEventListener('change', handler);
listen(els.mode, () => update({ mode: els.mode.value, overlay: null }));
listen(els.root, () => update({ root: Number(els.root.value) }));
listen(els.type, () => update({ type: els.type.value }));
listen(els.tuning, () => update({ tuning: els.tuning.value }));
listen(els.frets, () => {
  const frets = Number(els.frets.value);
  update({ frets, to: state.to === state.frets ? frets : Math.min(state.to, frets), from: Math.min(state.from, frets) });
});
listen(els.from, () => { const from = Number(els.from.value); update({ from, to: Math.max(state.to, from) }); });
listen(els.to, () => { const to = Number(els.to.value); update({ to, from: Math.min(state.from, to) }); });
listen(els.labels, () => update({ labels: els.labels.value }));
listen(els.flats, () => update({ flats: els.flats.checked }));
listen(els.lefty, () => update({ lefty: els.lefty.checked }));
listen(els.speed, () => update({ speed: els.speed.value }));
listen(els['diatonic-kind'], () => update({ diatonic: els['diatonic-kind'].value }));
els.play.addEventListener('click', togglePlay);
els.share.addEventListener('click', copyLink);
window.addEventListener('hashchange', () => { state = fromQuery(location.hash.slice(1)); stopAudio(); render(); });

render();
persist();
