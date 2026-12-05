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
  whirr: [[180, 0, 0.18, 'sawtooth', 0.03], [240, 0.06, 0.16, 'sawtooth', 0.03]],          // a machine starts an order
  served: [[988, 0, 0.07, 'sine', 0.09], [1319, 0.06, 0.16, 'sine', 0.08]],               // ...and hands it over: ka-ching
  end: [[523, 0, 0.12, 'triangle', 0.16], [659, 0.1, 0.12, 'triangle', 0.16], [784, 0.2, 0.3, 'triangle', 0.16]],
  gavel: [[95, 0, 0.12, 'square', 0.12], [70, 0.02, 0.2, 'sine', 0.2], [95, 0.22, 0.1, 'square', 0.1], [70, 0.24, 0.18, 'sine', 0.18]], // bang bang
  stamp: [[140, 0, 0.06, 'square', 0.12], [880, 0.05, 0.08, 'triangle', 0.12], [1320, 0.12, 0.2, 'triangle', 0.12]],      // thunk, ding
  tab: [[740, 0, 0.04, 'sine', 0.05]],
  fanfare: [[523, 0, 0.14, 'triangle', 0.16], [659, 0.12, 0.14, 'triangle', 0.16], [784, 0.24, 0.14, 'triangle', 0.16], [1047, 0.36, 0.45, 'triangle', 0.18]],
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

// A sound that plays while a make button is held. set(frac) follows how full or big the thing is
// (0 = empty, 1 = the vessel's capacity; the pizza press goes well past 1). Returns null when muted.
//   pour    — running liquid: filtered noise whose pitch rises as the vessel fills, like a bottle
//   extrude — a wobbly low squelch
//   press   — a hum that climbs as the pizza grows
export function sfxHold(kind, mode = 'fast') {
  if (!prefs.sound) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    const out = ctx.createGain(), t = ctx.currentTime, slow = mode !== 'fast';
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(slow ? 0.05 : 0.11, t + 0.05);
    out.connect(ctx.destination);
    const nodes = [];
    let set;
    if (kind === 'pour') {
      const len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = slow ? 14 : 6;
      src.connect(bp).connect(out); src.start(); nodes.push(src);
      set = f => bp.frequency.setTargetAtTime(350 + 1700 * Math.min(1, f), ctx.currentTime, 0.05);
    } else if (kind === 'extrude') {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      const lfo = ctx.createOscillator(), depth = ctx.createGain(); lfo.frequency.value = slow ? 4 : 9; depth.gain.value = 18;
      lfo.connect(depth).connect(o.frequency);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
      o.connect(lp).connect(out); o.start(); lfo.start(); nodes.push(o, lfo);
      set = f => o.frequency.setTargetAtTime(70 + 50 * Math.min(f, 3), ctx.currentTime, 0.05);
    } else {
      const o = ctx.createOscillator(); o.type = 'triangle';
      const o2 = ctx.createOscillator(); o2.type = 'sine';
      o.connect(out); o2.connect(out); o.start(); o2.start(); nodes.push(o, o2);
      set = f => {
        const hz = 110 * Math.pow(2, Math.log2(Math.max(f, 0.05) * 12.5) * 0.6);
        o.frequency.setTargetAtTime(hz, ctx.currentTime, 0.03); o2.frequency.setTargetAtTime(hz * 1.01, ctx.currentTime, 0.03);
      };
    }
    return {
      set,
      stop() {
        const now = ctx.currentTime;
        out.gain.cancelScheduledValues(now); out.gain.setValueAtTime(out.gain.value, now); out.gain.linearRampToValueAtTime(0, now + 0.06);
        for (const n of nodes) n.stop(now + 0.08);
      },
    };
  } catch { return null; }
}
