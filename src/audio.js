// Short sounds synthesized at runtime with WebAudio (CLAUDE.md: no audio files, mute in Settings). Every sound is a
// few oscillators or a burst of filtered noise with an envelope. Safe to import in node (tests): it does nothing there.
import { B } from './balance.js';

let ctx = null, master = null, settings = { mute: false, volume: B.audio.volume };
const A = B.audio;

export function configureAudio(s) { settings = s; if (master) master.gain.value = s.mute ? 0 : (s.volume ?? A.volume); }
// Browsers only allow audio after a user gesture: create the context on the first click or key.
export function initAudio() {
  if (typeof window === 'undefined') return;
  const start = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
      configureAudio(settings);
    }
    if (ctx.state === 'suspended') ctx.resume();
  };
  window.addEventListener('pointerdown', start, { capture: true });
  window.addEventListener('keydown', start, { capture: true });
}
const live = () => ctx && master && !settings.mute && ctx.state === 'running';

// One note: frequency (Hz), length (s), wave, peak gain, optional slide to another frequency, start delay (s).
function tone(f, dur, { type = 'sine', gain = 0.3, to = null, delay = 0, attack = 0.005 } = {}) {
  const t0 = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
}
let noiseBuf = null;
function noiseSource() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s;
}
// A burst of filtered noise (thuds, rattles, swishes).
function noise(dur, { freq = 1200, q = 1, gain = 0.25, type = 'bandpass', delay = 0 } = {}) {
  const t0 = ctx.currentTime + delay, s = noiseSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.02);
}
const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G4: 392, C4: 261.63, E4: 329.63 };
const arp = (notes, step, opts) => notes.forEach((f, i) => tone(f, opts.dur ?? 0.18, { ...opts, delay: i * step }));

const SOUNDS = {
  click: () => tone(1400, 0.04, { type: 'square', gain: 0.05 }),
  coin: () => { tone(N.E6, 0.08, { type: 'square', gain: 0.08 }); tone(N.G5 * 2, 0.22, { type: 'square', gain: 0.07, delay: 0.06 }); },
  good: () => arp([N.C5, N.E5, N.G5], 0.05, { type: 'triangle', gain: 0.18, dur: 0.16 }),
  perfect: () => { arp([N.C5, N.E5, N.G5, N.C6], 0.06, { type: 'triangle', gain: 0.2, dur: 0.2 }); tone(N.E6, 0.4, { gain: 0.08, delay: 0.24 }); },
  bad: () => tone(220, 0.25, { type: 'sawtooth', gain: 0.1, to: 140 }),
  star: () => { tone(N.A5, 0.12, { type: 'triangle', gain: 0.15 }); tone(N.E6, 0.3, { type: 'sine', gain: 0.12, delay: 0.08 }); },
  levelup: () => { arp([N.C5, N.E5, N.G5, N.C6, N.E6], 0.08, { type: 'square', gain: 0.09, dur: 0.22 }); tone(N.C6, 0.6, { type: 'triangle', gain: 0.12, delay: 0.42 }); },
  plant: () => { noise(0.12, { freq: 400, gain: 0.25, type: 'lowpass' }); tone(330, 0.1, { type: 'triangle', gain: 0.1, to: 440, delay: 0.05 }); },
  harvest: () => { noise(0.08, { freq: 3000, gain: 0.12 }); arp([N.G4, N.C5, N.E5], 0.05, { type: 'triangle', gain: 0.14, dur: 0.14 }); },
  hit: () => { noise(0.18, { freq: 180, gain: 0.5, type: 'lowpass' }); tone(110, 0.2, { type: 'square', gain: 0.15, to: 55 }); tone(N.E5, 0.08, { type: 'square', gain: 0.06, delay: 0.03 }); },
  miss: () => { tone(180, 0.12, { type: 'square', gain: 0.1 }); tone(150, 0.2, { type: 'square', gain: 0.1, delay: 0.12 }); },
  bossDown: () => { arp([N.C4, N.E4, N.G4, N.C5, N.E5, N.G5, N.C6], 0.07, { type: 'square', gain: 0.08, dur: 0.3 }); noise(0.6, { freq: 6000, gain: 0.08, type: 'highpass', delay: 0.4 }); },
  rattle: () => { for (let i = 0; i < 4; i++) noise(0.05, { freq: 900 + 300 * i, q: 3, gain: 0.2, delay: i * 0.07 }); },
  crate: (rarity = 0) => {
    noise(0.15, { freq: 500, gain: 0.3, type: 'lowpass' });
    const notes = [N.C5, N.E5, N.G5, N.C6, N.E6].slice(0, 2 + rarity);
    arp(notes, 0.07, { type: 'triangle', gain: 0.16, dur: 0.25, delay: 0.1 });
    if (rarity >= 2) noise(0.8, { freq: 7000, gain: 0.06, type: 'highpass', delay: 0.3 });
  },
  buy: () => { tone(N.G5, 0.06, { type: 'square', gain: 0.07 }); tone(N.C6, 0.12, { type: 'square', gain: 0.07, delay: 0.05 }); },
  renovate: () => { [N.C4, N.E4, N.G4, N.C5].forEach(f => tone(f, 0.9, { type: 'triangle', gain: 0.1, attack: 0.05 })); arp([N.C5, N.E5, N.G5, N.C6], 0.1, { type: 'square', gain: 0.06, dur: 0.3, delay: 0.3 }); },
  unlock: () => arp([N.G4, N.C5, N.E5, N.G5], 0.09, { type: 'triangle', gain: 0.16, dur: 0.3 }),
  receipt: () => { for (let i = 0; i < 3; i++) noise(0.04, { freq: 2500, q: 2, gain: 0.12, delay: i * 0.05 }); tone(N.E6, 0.15, { gain: 0.08, delay: 0.18 }); },
};
export function sfx(name, arg) {
  if (!live() || !SOUNDS[name]) return;
  try { SOUNDS[name](arg); } catch { /* audio is decoration: never break the game */ }
}

// Held sounds: the pour (liquid hiss) and the extruder (hum). Start on hold, stop on release.
let held = null;
export function holdSound(kind) {
  stopHoldSound();
  if (!live()) return;
  const t0 = ctx.currentTime, g = ctx.createGain(), nodes = [];
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(kind === 'trickle' ? 0.05 : 0.1, t0 + 0.05);
  if (kind === 'extrude') {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 70; o.frequency.linearRampToValueAtTime(140, t0 + 3);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; o.connect(f); f.connect(g); o.start(); nodes.push(o);
  } else {
    const s = noiseSource(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = kind === 'trickle' ? 2600 : 1400; f.Q.value = 0.8;
    s.connect(f); f.connect(g); s.start(); nodes.push(s);
  }
  g.connect(master);
  held = { g, nodes };
}
export function stopHoldSound() {
  if (!held || !ctx) return;
  const { g, nodes } = held, t0 = ctx.currentTime;
  g.gain.cancelScheduledValues(t0); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
  for (const n of nodes) n.stop(t0 + 0.1);
  held = null;
}
