// SVG fretboard renderer. Pure function of its input: no module-level state.
const SVG_NS = 'http://www.w3.org/2000/svg';

const FRET_W = 64;
const STRING_GAP = 34;
const PAD_X = 40;
const PAD_Y = 26;
const NUT_W = 7;
const NOTE_R = 12;
const SINGLE_MARKERS = new Set([3, 5, 7, 9, 15, 17, 19, 21]);
const DOUBLE_MARKERS = new Set([12]);

const COLORS = { root: '#f2b134', scale: '#4aa3df', chord: '#9b6bff' };

function el(name, attrs = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

/**
 * view = {
 *   board, frets, from, to, lefty, labels ('note'|'interval'|'none'),
 *   info: Map(pc -> {name, label, interval}),   // notes to show
 *   chordPcs: Set<number> | null,               // optional chord overlay on top of a scale
 *   onPlay(midi)
 * }
 */
export function renderFretboard(svg, view) {
  const { board, frets, from, to, lefty, labels, info, chordPcs, onPlay } = view;
  const strings = board.length;
  const width = PAD_X + frets * FRET_W + 20;
  const height = PAD_Y * 2 + (strings - 1) * STRING_GAP + 14;
  const flip = (x) => (lefty ? width - x : x);
  const fretX = (fret) => flip(fret === 0 ? PAD_X - 20 : PAD_X + (fret - 0.5) * FRET_W);
  const rowY = (stringIdx) => PAD_Y + (strings - 1 - stringIdx) * STRING_GAP; // high string on top
  const midY = PAD_Y + ((strings - 1) * STRING_GAP) / 2;

  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', width);
  svg.setAttribute('height', height);

  for (let f = 1; f <= frets; f++) {
    const x = flip(PAD_X + f * FRET_W);
    svg.append(el('line', { x1: x, x2: x, y1: PAD_Y, y2: PAD_Y + (strings - 1) * STRING_GAP, stroke: '#a89880', 'stroke-width': 2 }));
  }
  const nutX = flip(PAD_X);
  svg.append(el('rect', { x: lefty ? nutX : nutX - NUT_W, y: PAD_Y - 4, width: NUT_W, height: (strings - 1) * STRING_GAP + 8, fill: '#e6dccb' }));

  for (let f = 1; f <= frets; f++) {
    if (SINGLE_MARKERS.has(f)) svg.append(el('circle', { cx: fretX(f), cy: midY, r: 5, fill: '#5a4636' }));
    if (DOUBLE_MARKERS.has(f)) {
      svg.append(el('circle', { cx: fretX(f), cy: midY - STRING_GAP, r: 5, fill: '#5a4636' }));
      svg.append(el('circle', { cx: fretX(f), cy: midY + STRING_GAP, r: 5, fill: '#5a4636' }));
    }
    if (SINGLE_MARKERS.has(f) || DOUBLE_MARKERS.has(f)) {
      const label = el('text', { x: fretX(f), y: height - 4, 'text-anchor': 'middle', 'font-size': 11, fill: '#bfae96' });
      label.textContent = f;
      svg.append(label);
    }
  }
  for (let s = 0; s < strings; s++) {
    svg.append(el('line', { x1: 8, x2: width - 8, y1: rowY(s), y2: rowY(s), stroke: '#d8d8d8', 'stroke-width': 1 + (strings - 1 - s) * 0.35 }));
  }

  board.forEach((row, s) => {
    for (const cell of row) {
      const note = info.get(cell.pc);
      if (!note || cell.fret < from || cell.fret > to) continue;

      const isRoot = note.interval === 0;
      const inChord = chordPcs?.has(cell.pc) ?? false;
      const dimmed = chordPcs && !inChord;
      const fill = isRoot ? COLORS.root : inChord ? COLORS.chord : COLORS.scale;
      const textColor = inChord && !isRoot ? '#fff' : '#111';
      const name = note.name;

      const group = el('g', {
        class: 'note', tabindex: 0, role: 'button', 'data-midi': cell.midi,
        'aria-label': `${name}, string ${s + 1}, fret ${cell.fret}`,
        opacity: dimmed ? 0.3 : 1,
      });
      group.append(el('circle', {
        cx: fretX(cell.fret), cy: rowY(s), r: inChord ? NOTE_R + 1 : NOTE_R, fill,
        stroke: inChord ? '#fff' : '#0c0c0c', 'stroke-width': inChord ? 2.5 : 1.5,
      }));
      if (labels !== 'none') {
        const text = el('text', { x: fretX(cell.fret), y: rowY(s) + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: textColor });
        text.textContent = labels === 'note' ? name : note.label;
        group.append(text);
      }
      group.addEventListener('click', () => onPlay(cell.midi));
      group.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPlay(cell.midi); }
      });
      svg.append(group);
    }
  });
}

/** Light up every note with one of these MIDI numbers (used while a sequence plays). */
export function highlightMidis(svg, midis = []) {
  svg.querySelectorAll('.note.playing').forEach((n) => n.classList.remove('playing'));
  for (const midi of midis) svg.querySelectorAll(`.note[data-midi="${midi}"]`).forEach((n) => n.classList.add('playing'));
}
