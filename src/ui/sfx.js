// Tiny synthesised sound effects (Web Audio oscillators; no audio files). Muted with prefs.sound.
import { prefs } from './prefs.js';

let ctx = null;
// [frequency Hz, start s, length s, wave, volume]
const SOUNDS = {
  good: [[660, 0, 0.09, 'triangle', 0.18], [880, 0.08, 0.14, 'triangle', 0.18]],
  perfect: [[660, 0, 0.08, 'triangle', 0.2], [880, 0.07, 0.08, 'triangle', 0.2], [1320, 0.14, 0.25, 'triangle', 0.2]],
  bad: [[200, 0, 0.22, 'square', 0.07], [150, 0.12, 0.25, 'square', 0.07]],
  walkout: [[330, 0, 0.12, 'sawtooth', 0.05], [220, 0.1, 0.2, 'sawtooth', 0.05]],
  arrive: [[1180, 0, 0.05, 'sine', 0.07]],
  machine: [[520, 0, 0.05, 'sine', 0.05]],
  end: [[523, 0, 0.12, 'triangle', 0.16], [659, 0.1, 0.12, 'triangle', 0.16], [784, 0.2, 0.3, 'triangle', 0.16]],
};

export function sfx(kind) {
  if (!prefs.sound || !SOUNDS[kind]) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    for (const [f, start, len, wave, vol] of SOUNDS[kind]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = wave; o.frequency.value = f;
      g.gain.setValueAtTime(vol, t0 + start);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + len);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + start); o.stop(t0 + start + len + 0.02);
    }
  } catch { /* no audio available */ }
}
