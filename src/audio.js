// Tiny Web Audio synth. The AudioContext is created on first use because browsers
// only allow audio after a user gesture.
import { midiToFrequency } from './theory.js';

let ctx = null;
let active = null; // { timers, voices, onEnd } for the running sequence

function context() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume(); // Safari starts suspended
  return ctx;
}

function voice(c, midi, when, duration, level) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.value = midiToFrequency(midi);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(level, when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(gain).connect(c.destination);
  osc.start(when);
  osc.stop(when + duration + 0.05);
  return gain;
}

export function playNote(midi) {
  const c = context();
  voice(c, midi, c.currentTime, 1.2, 0.3);
}

export const isPlaying = () => active !== null;

export function stop() {
  if (!active) return;
  const run = active;
  active = null;
  run.timers.forEach(clearTimeout);
  run.voices.forEach((g) => g.disconnect()); // silences notes that are scheduled but not yet played
  run.onEnd?.();
}

/**
 * Play steps one after another. A step is { midis: number[], duration: seconds, strum?: boolean }.
 * onStep(step) fires as each step starts (used to light up notes); onEnd() fires when done or stopped.
 */
export function playSequence(steps, { onStep, onEnd } = {}) {
  stop();
  const c = context();
  const voices = [];
  const timers = [];
  let t = c.currentTime + 0.05;
  for (const step of steps) {
    step.midis.forEach((midi, i) => {
      const offset = step.strum ? i * 0.035 : 0;
      voices.push(voice(c, midi, t + offset, step.duration * (step.strum ? 3 : 1.6), steps.length > 4 ? 0.25 : 0.2));
    });
    timers.push(setTimeout(() => onStep?.(step), Math.max(0, (t - c.currentTime) * 1000)));
    t += step.duration;
  }
  timers.push(setTimeout(() => { active = null; onEnd?.(); }, Math.max(0, (t - c.currentTime) * 1000)));
  active = { timers, voices, onEnd };
}
