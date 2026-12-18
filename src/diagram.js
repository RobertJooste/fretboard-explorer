// Small chord-box diagram (SVG) for one voicing.
import { mod12 } from './theory.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const ROWS = 4, STRING_GAP = 16, FRET_GAP = 20, LEFT = 26, TOP = 26;

function el(name, attrs = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

export function chordDiagram(voicing, { tuningMidi, rootPc }) {
  const strings = voicing.frets.length;
  const fretted = voicing.frets.filter((f) => f > 0);
  const startFret = fretted.length && Math.max(...fretted) > ROWS ? Math.min(...fretted) : 1;
  const width = LEFT + (strings - 1) * STRING_GAP + 14;
  const height = TOP + ROWS * FRET_GAP + 10;

  const svg = el('svg', { viewBox: `0 0 ${width} ${height}`, width, height, 'aria-hidden': 'true' });
  const x = (s) => LEFT + s * STRING_GAP;

  svg.append(el('rect', { x: x(0) - 1, y: TOP - (startFret === 1 ? 3 : 0), width: (strings - 1) * STRING_GAP + 2, height: startFret === 1 ? 3 : 1, fill: '#e8e8ea' }));
  for (let r = 1; r <= ROWS; r++) {
    svg.append(el('line', { x1: x(0), x2: x(strings - 1), y1: TOP + r * FRET_GAP, y2: TOP + r * FRET_GAP, stroke: '#6b7280', 'stroke-width': 1 }));
  }
  for (let s = 0; s < strings; s++) {
    svg.append(el('line', { x1: x(s), x2: x(s), y1: TOP, y2: TOP + ROWS * FRET_GAP, stroke: '#9aa0aa', 'stroke-width': 1 }));
  }
  if (startFret > 1) {
    const label = el('text', { x: 2, y: TOP + FRET_GAP * 0.65, 'font-size': 11, fill: '#9aa0aa' });
    label.textContent = `${startFret}fr`;
    svg.append(label);
  }

  voicing.frets.forEach((fret, s) => {
    if (fret === null || fret === 0) {
      const mark = el('text', { x: x(s), y: TOP - 8, 'text-anchor': 'middle', 'font-size': 11, fill: '#9aa0aa' });
      mark.textContent = fret === null ? '×' : '○';
      svg.append(mark);
      return;
    }
    const isRoot = mod12(tuningMidi[s] + fret) === rootPc;
    svg.append(el('circle', { cx: x(s), cy: TOP + (fret - startFret + 0.5) * FRET_GAP, r: 6.5, fill: isRoot ? '#f2b134' : '#4aa3df', stroke: '#0c0c0c' }));
  });
  return svg;
}
