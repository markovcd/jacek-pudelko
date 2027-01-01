// The band. Every instrument is calculated note by note into a short recording, then played back.
// That sounds far richer than live oscillators and costs almost nothing while the game runs.
export const SR = 44100;
const TAU = Math.PI * 2;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);

let seed = 7;
const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741824 - 1; };
const buf = (seconds) => new Float32Array(Math.ceil(seconds * SR));
const fadeOut = (d, seconds = 0.01) => { const n = Math.min(d.length, Math.floor(seconds * SR)); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; return d; };
function normal(d, peak = 0.9) {
  let m = 0;
  for (const v of d) m = Math.max(m, Math.abs(v));
  if (m) for (let i = 0; i < d.length; i++) d[i] *= peak / m;
  return d;
}

/** A plucked string (Karplus-Strong): a burst of noise going round a loop that dulls it. */
function string(midi, seconds, { soft = 0.5, ring = 0.995, pick = 0.2, tone = 0.5 }) {
  const f = hz(midi);
  const d = buf(seconds);
  const period = SR / f - tone;
  const whole = Math.floor(period);
  const part = period - whole;
  const n = whole + 2;
  const loop = new Float32Array(n);
  let low = 0;
  for (let i = 0; i < n; i++) { low += (noise() - low) * (1 - soft); loop[i] = low; }
  const gap = Math.max(1, Math.floor(n * pick)); // where the finger plucks
  const burst = loop.slice();
  for (let i = 0; i < n; i++) loop[i] = burst[i] - burst[(i + gap) % n];
  let mean = 0;
  for (const v of loop) mean += v / n;
  for (let i = 0; i < n; i++) loop[i] -= mean;
  let w = 0;
  let before = 0;
  for (let i = 0; i < d.length; i++) {
    const a = loop[(w + n - whole) % n];
    const b = loop[(w + n - whole - 1) % n];
    const now = a + (b - a) * part;
    const out = ring * ((1 - tone) * now + tone * before);
    before = now;
    d[i] = out;
    loop[w] = out;
    w = (w + 1) % n;
  }
  return d;
}

/** Sum of harmonics with a moving brightness: winds, brass, bowed strings, organ. */
function blown(midi, seconds, { partials, attack = 0.03, release = 0.08, vibrato = 0.004, rate = 5.3, late = 0.25, voices = [0], open = 6, shut = 2, bloom = 0.08, breath = 0, scoop = 0, tremble = 0 }) {
  const f = hz(midi);
  const d = buf(seconds + release);
  const SIZE = 2048;
  // Two wavetables, dark and bright. The sound moves between them as the note opens up.
  const table = (bright) => {
    const t = new Float32Array(SIZE);
    partials.forEach((level, k) => {
      if (!level || f * (k + 1) > 15000) return;
      const a = level * Math.exp(-k / bright);
      for (let i = 0; i < SIZE; i++) t[i] += a * Math.sin((TAU * (k + 1) * i) / SIZE + k * k * 0.7);
    });
    return t;
  };
  const dark = table(shut);
  const bright = table(open);
  let hiss = 0;
  voices.forEach((cents, v) => {
    let phase = (v * 0.37 + 0.11) % 1;
    const tune = 2 ** (cents / 1200);
    for (let i = 0; i < d.length; i++) {
      const s = i / SR;
      const vib = vibrato * Math.min(1, Math.max(0, (s - late) * 4)) * Math.sin(TAU * rate * s + v);
      phase += (f * tune * (1 + vib - scoop * Math.exp(-s * 28))) / SR;
      phase -= Math.floor(phase);
      const x = phase * SIZE;
      const j = x | 0;
      const k = (j + 1) % SIZE;
      const m = x - j;
      const o = 1 - Math.exp(-s / bloom);
      d[i] += (dark[j] + (dark[k] - dark[j]) * m) * (1 - o) + (bright[j] + (bright[k] - bright[j]) * m) * o;
    }
  });
  for (let i = 0; i < d.length; i++) {
    const s = i / SR;
    const env = Math.min(1, s / attack) * (0.72 + 0.28 * Math.exp(-s * 5)) * (s > seconds ? Math.max(0, 1 - (s - seconds) / release) : 1);
    hiss += (noise() - hiss) * 0.35;
    d[i] = (d[i] + hiss * breath * (1 + 3 * Math.exp(-s * 30))) * env * (tremble ? 0.65 + 0.35 * Math.sin(TAU * tremble * s) : 1);
  }
  return d;
}

/** A struck bar. Each partial is [ratio, level, seconds to fade]. */
function bar(midi, seconds, partials, knock = 0) {
  const f = hz(midi);
  const d = buf(seconds);
  for (const [ratio, level, fade] of partials) {
    if (f * ratio > 16000) continue;
    for (let i = 0; i < d.length; i++) { const s = i / SR; d[i] += level * Math.sin(TAU * f * ratio * s) * Math.exp((-s * 4.6) / fade); }
  }
  for (let i = 0; i < SR * 0.006; i++) d[i] += noise() * knock * (1 - i / (SR * 0.006));
  const ramp = Math.floor(SR * 0.0015);
  for (let i = 0; i < ramp; i++) d[i] *= i / ramp;
  return d;
}

const saw = Array.from({ length: 24 }, (_, k) => 1 / (k + 1));
const reed = Array.from({ length: 20 }, (_, k) => (k % 2 ? 0.35 : 1) / (k + 1) ** 0.8);
const muted = Array.from({ length: 18 }, (_, k) => Math.exp(-(((k - 4) / 3.2) ** 2)) + (k === 0 ? 0.5 : 0.05));

/** Pitched instruments: level, echo in the hall (0-1), place from left (-1) to right (1). */
export const PLAYERS = {
  upright: { level: 0.62, hall: 0.05, pan: 0, make(m, l) { // double bass
    const d = string(m, Math.max(0.5, l * 1.6), { soft: 0.86, ring: 0.9975, pick: 0.28 });
    let thump = 0;
    for (let i = 0; i < d.length; i++) { const s = i / SR; if (s < 0.05) thump += (noise() - thump) * 0.08; d[i] = d[i] * Math.min(1, s * 400) + Math.sin(TAU * hz(m) * s) * 0.12 * Math.exp(-s * 5) + (s < 0.05 ? thump * 0.25 * (1 - s / 0.05) : 0); }
    return fadeOut(d, 0.08);
  } },
  synthbass: { level: 0.5, hall: 0, pan: 0, make: (m, l) => blown(m, l, { partials: saw, attack: 0.004, release: 0.05, vibrato: 0, voices: [-5, 5], open: 1.6, shut: 9, bloom: 0.07 }) },
  guitar: { level: 0.2, hall: 0.2, pan: -0.35, make: (m, l) => fadeOut(string(m, Math.max(0.6, l * 1.5), { soft: 0.55, ring: 0.994, pick: 0.3 }), 0.1) }, // nylon strings
  twang: { level: 0.3, hall: 0.35, pan: 0.25, make(m, l) { // surf guitar
    const d = string(m, Math.max(0.9, l * 1.4), { soft: 0.15, ring: 0.998, pick: 0.12 });
    for (let i = 0; i < d.length; i++) d[i] *= 0.78 + 0.22 * Math.sin((TAU * 7 * i) / SR);
    return fadeOut(d, 0.15);
  } },
  pizz: { level: 0.42, hall: 0.4, pan: 0.15, make(m) { // plucked orchestra strings
    const a = string(m, 0.42, { soft: 0.5, ring: 0.975, pick: 0.25 });
    const b = string(m + 0.06, 0.42, { soft: 0.6, ring: 0.97, pick: 0.35 });
    for (let i = 0; i < a.length; i++) a[i] += b[i] * 0.8;
    return fadeOut(a, 0.1);
  } },
  vibes: { level: 0.3, hall: 0.35, pan: 0.3, make(m, l) {
    const d = bar(m, Math.max(1.3, l * 1.3), [[1, 1, 2.6], [4, 0.22, 0.7], [10, 0.06, 0.12]], 0.08);
    for (let i = 0; i < d.length; i++) d[i] *= 0.82 + 0.18 * Math.sin((TAU * 5.2 * i) / SR);
    return fadeOut(d, 0.3);
  } },
  marimba: { level: 0.34, hall: 0.25, pan: -0.25, make: (m) => bar(m, 0.55, [[1, 1, 0.5], [3.93, 0.25, 0.14], [9.2, 0.08, 0.05]], 0.2) },
  flute: { level: 0.27, hall: 0.35, pan: 0.2, make: (m, l) => blown(m, l, { partials: [1, 0.32, 0.14, 0.05, 0.03], attack: 0.045, release: 0.09, vibrato: 0.006, breath: 0.13, open: 9, shut: 4 }) },
  trumpet: { level: 0.27, hall: 0.3, pan: -0.1, make: (m, l) => blown(m, l, { partials: muted, attack: 0.018, release: 0.06, vibrato: 0.006, open: 30, shut: 8, bloom: 0.05, scoop: 0.03 }) }, // with a mute
  bassoon: { level: 0.3, hall: 0.25, pan: -0.3, make: (m, l) => blown(m, l, { partials: reed, attack: 0.02, release: 0.05, vibrato: 0.004, open: 4, shut: 2, breath: 0.03, scoop: 0.02 }) },
  brass: { level: 0.3, hall: 0.3, pan: -0.2, make: (m, l) => blown(m, l, { partials: saw, attack: 0.022, release: 0.08, vibrato: 0.004, voices: [-8, 0, 7], open: 7, shut: 1.6, bloom: 0.06, scoop: 0.025 }) },
  strings: { level: 0.16, hall: 0.4, pan: 0.35, make: (m, l) => blown(m, l, { partials: saw, attack: 0.012, release: 0.07, vibrato: 0.003, voices: [-9, 3, 10], open: 5, shut: 8, bloom: 0.05, breath: 0.1 }) },
  shiver: { level: 0.11, hall: 0.5, pan: 0.4, make: (m, l) => blown(m, l, { partials: saw, attack: 0.15, release: 0.25, vibrato: 0.004, voices: [-11, 0, 9], open: 4, shut: 2, breath: 0.1, tremble: 11 }) }, // tremolo strings
  choir: { level: 0.2, hall: 0.7, pan: 0, make(m, l) { // "aah": the harmonics near the resonances of a mouth are the loudest
    const f = hz(m);
    const partials = Array.from({ length: 30 }, (_, k) => [[650, 130, 1], [1080, 150, 0.6], [2650, 260, 0.22], [3300, 300, 0.12]].reduce((a, [c, w, g]) => a + g * Math.exp(-(((f * (k + 1) - c) / w) ** 2)), 0.06 / (k + 1)));
    return blown(m, l, { partials, attack: 0.16, release: 0.35, vibrato: 0.006, rate: 5, late: 0.1, voices: [-14, -6, 2, 9, 15], open: 60, shut: 14, bloom: 0.25, breath: 0.05 });
  } },
  horns: { level: 0.34, hall: 0.45, pan: -0.3, make: (m, l) => blown(m, l, { partials: saw, attack: 0.045, release: 0.14, vibrato: 0.003, voices: [-7, 0, 6], open: 3.2, shut: 1.2, bloom: 0.12 }) },
  celli: { level: 0.24, hall: 0.3, pan: -0.4, make: (m, l) => blown(m, l, { partials: saw, attack: 0.01, release: 0.06, vibrato: 0.002, voices: [-7, 6], open: 4.5, shut: 9, bloom: 0.04, breath: 0.16 }) },
  bells: { level: 0.3, hall: 0.6, pan: 0.15, make: (m) => bar(m, 3, [[1, 0.7, 2.8], [2, 0.5, 2.2], [2.76, 0.45, 1.5], [4.07, 0.25, 1], [5.4, 0.16, 0.7], [8.9, 0.08, 0.3]], 0.15) },
  timpani: { level: 0.75, hall: 0.35, pan: 0.1, make(m) { const d = bar(m, 1.3, [[1, 1, 1.1], [1.5, 0.45, 0.7], [1.98, 0.3, 0.5], [2.44, 0.14, 0.3]], 0.5); let l = 0; for (let i = 0; i < SR * 0.05; i++) { l += (noise() - l) * 0.12; d[i] += l * 1.6 * (1 - i / (SR * 0.05)); } return d; } },
  organ: { level: 0.13, hall: 0.25, pan: 0.3, make: (m, l) => blown(m, l, { partials: [1, 0.9, 0.5, 0.5, 0, 0.25, 0, 0.3], attack: 0.006, release: 0.04, vibrato: 0.005, rate: 6.4, late: 0, open: 30, shut: 30, breath: 0.02 }) },
};

const shaped = (seconds, f) => { const d = buf(seconds); for (let i = 0; i < d.length; i++) d[i] = f(i / SR, i); return fadeOut(d, 0.005); };
const band = (freq, q) => { // resonant filter for noise
  const w = TAU * freq / SR;
  const r = 1 - w / (2 * q);
  let a = 0;
  let b = 0;
  return (x) => { const y = x * (1 - r) + 2 * r * Math.cos(w) * a - r * r * b; b = a; a = y; return y; };
};
const sweepSine = (from, to, speed) => { let p = 0; return (s) => { p += (to + (from - to) * Math.exp(-s * speed)) / SR; return Math.sin(TAU * p); }; };
const metal = () => { const f = [2051, 3097, 3719, 4523, 5411, 7331]; return (s) => f.reduce((a, h) => a + Math.sign(Math.sin(TAU * h * s)), 0) / 6; };
const highOnly = () => { let l = 0; return (x) => { l += (x - l) * 0.55; return x - l; }; };

/** Drums: level, echo, place, and how to make one. */
export const DRUMS = {
  kick: { level: 0.62, hall: 0.03, pan: 0, make() { const o = sweepSine(165, 46, 32); return shaped(0.34, (s) => o(s) * Math.exp(-s * 10) + noise() * 0.25 * Math.exp(-s * 300)); } },
  snare: { level: 0.34, hall: 0.2, pan: 0.05, make() { const o = sweepSine(300, 185, 40); const h = highOnly(); return shaped(0.26, (s) => o(s) * 0.6 * Math.exp(-s * 24) + h(noise()) * Math.exp(-s * 19)); } },
  brush: { level: 0.15, hall: 0.2, pan: 0.15, make() { const h = highOnly(); return shaped(0.24, (s) => h(noise()) * Math.min(1, s * 40) * Math.exp(-s * 15)); } },
  rim: { level: 0.24, hall: 0.25, pan: -0.2, make() { const a = band(1750, 14); const b = band(820, 10); return shaped(0.09, (s) => { const n = s < 0.003 ? noise() : 0; return (a(n) + b(n)) * Math.exp(-s * 40); }); } },
  hat: { level: 0.1, hall: 0.05, pan: 0.3, make() { const m = metal(); const h = highOnly(); return shaped(0.07, (s) => h(m(s) + noise() * 0.7) * Math.exp(-s * 70)); } },
  open: { level: 0.09, hall: 0.1, pan: 0.3, make() { const m = metal(); const h = highOnly(); return shaped(0.34, (s) => h(m(s) + noise() * 0.7) * Math.exp(-s * 11)); } },
  ride: { level: 0.08, hall: 0.15, pan: 0.35, make() { const m = metal(); const h = highOnly(); return shaped(0.6, (s) => h(m(s) * 0.5 + noise() * 0.3) * (Math.exp(-s * 40) + 0.3 * Math.exp(-s * 6))); } },
  shaker: { level: 0.1, hall: 0.08, pan: -0.4, make() { const h = highOnly(); return shaped(0.085, (s) => h(noise()) * Math.sin(Math.min(1, s / 0.085) * Math.PI) ** 2); } },
  snap: { level: 0.34, hall: 0.45, pan: -0.15, make() { const a = band(1900, 5); const b = band(2900, 4); return shaped(0.16, (s) => { const g = (s < 0.004 ? 0.5 : 0) + (s > 0.011 ? Math.exp(-(s - 0.011) * 75) : 0); const n = noise() * g; return a(n) + b(n); }); } },
  tom: { level: 0.42, hall: 0.2, pan: -0.25, make() { const o = sweepSine(150, 88, 14); return shaped(0.4, (s) => o(s) * Math.exp(-s * 9) + noise() * 0.1 * Math.exp(-s * 90)); } },
  bongo: { level: 0.26, hall: 0.2, pan: 0.35, make() { const o = sweepSine(480, 365, 60); return shaped(0.16, (s) => o(s) * Math.exp(-s * 26) + noise() * 0.15 * Math.exp(-s * 300)); } },
  conga: { level: 0.3, hall: 0.2, pan: 0.45, make() { const o = sweepSine(290, 222, 50); return shaped(0.24, (s) => o(s) * Math.exp(-s * 17) + noise() * 0.15 * Math.exp(-s * 250)); } },
  clock: { level: 0.24, hall: 0.35, pan: 0, make() { const a = band(2600, 22); const b = band(1150, 16); return shaped(0.08, (s) => { const n = s < 0.002 ? noise() : 0; return a(n) + b(n) * 0.7; }); } },
  crash: { level: 0.2, hall: 0.3, pan: 0.2, make() { const m = metal(); const h = highOnly(); return shaped(1.6, (s) => h(m(s) * 0.5 + noise()) * Math.exp(-s * 3.2)); } },
  // For the film
  boom: { level: 1, hall: 0.3, pan: 0, make() { const o = sweepSine(92, 31, 7); return shaped(2.2, (s) => Math.tanh(o(s) * 1.6) * Math.exp(-s * 1.9) + noise() * 0.12 * Math.exp(-s * 40)); } },
  riser: { level: 0.3, hall: 0.3, pan: 0, make() { let p = 0; let l = 0; return shaped(1.5, (s) => { const k = s / 1.5; p += (180 + 1500 * k * k) / SR; l += (noise() - l) * (0.05 + 0.75 * k * k); return (l * 0.9 + Math.sin(TAU * p) * 0.16) * k ** 1.8; }); } },
  whoosh: { level: 0.4, hall: 0.2, pan: 0, make() { let l = 0; let l2 = 0; return shaped(0.42, (s) => { const k = s / 0.42; const e = Math.sin(k * Math.PI) ** 2; l += (noise() - l) * (0.06 + 0.5 * e); l2 += (l - l2) * 0.02; return (l - l2) * e; }); } },
  thunder: { level: 0.7, hall: 0.6, pan: -0.2, make() { let l = 0; let g = 1; return shaped(3, (s, i) => { if (i % 2200 === 0) g = 0.4 + Math.abs(noise()) * 0.9; l += (noise() - l) * (0.02 + 0.5 * Math.exp(-s * 9)); return Math.tanh(l * 5) * g * Math.min(1, s * 90) * Math.exp(-s * 1.3); }); } },
  clang: { level: 0.5, hall: 0.5, pan: 0.1, make: () => bar(67, 1.3, [[1, 0.6, 0.5], [2.32, 0.8, 0.9], [3.85, 0.6, 0.8], [5.9, 0.4, 0.5], [8.2, 0.25, 0.3]], 1) },
  boing: { level: 0.4, hall: 0.2, pan: 0, make() { let p = 0; return shaped(0.5, (s) => { p += (190 + 90 * Math.sin(TAU * 13 * s) * Math.exp(-s * 5) + 120 * s) / SR; return (Math.sin(TAU * p) + 0.4 * Math.sin(TAU * p * 2.01)) * Math.exp(-s * 7); }); } },
  fall: { level: 0.2, hall: 0.2, pan: 0, make() { let p = 0; return shaped(0.55, (s) => { p += (2100 - 2300 * s + 25 * Math.sin(TAU * 7 * s)) / SR; return Math.sin(TAU * p) * Math.min(1, s * 30) * (1 - s * 0.5); }); } },
  gulp: { level: 0.5, hall: 0.1, pan: 0, make() { const o = sweepSine(120, 420, 16); const q = sweepSine(300, 130, 22); return shaped(0.3, (s) => (s < 0.13 ? o(s) * Math.sin((s / 0.13) * Math.PI) : q(s - 0.13) * Math.exp(-(s - 0.13) * 22))); } },
  // Warehouse noises
  thud: { level: 0.7, hall: 0.25, pan: 0, make() { const o = sweepSine(120, 62, 30); const b = band(420, 2); return shaped(0.22, (s) => o(s) * Math.exp(-s * 20) + b(noise()) * 2 * Math.exp(-s * 45)); } }, // an empty box landing
  rip: { level: 0.5, hall: 0.15, pan: 0, make() { const a = band(2600, 1.6); const b = band(900, 2); return shaped(0.34, (s, i) => { const teeth = 0.55 + 0.45 * Math.sign(Math.sin(TAU * (90 + 260 * s) * s)); const n = noise() * teeth; return (a(n) * 1.4 + b(n)) * Math.min(1, s * 60) * (1 - s / 0.34) * (i % 2 ? 1 : 0.9); }); } },
  crunch: { level: 0.55, hall: 0.12, pan: 0, make() { const a = band(1500, 1.5); const b = band(3300, 1.5); return shaped(0.13, (s) => { const n = (Math.abs(noise()) > 0.72 ? noise() * 2.4 : 0) * Math.exp(-s * 24); return a(n) + b(n); }); } },
  clunk: { level: 0.7, hall: 0.6, pan: 0, make() { const o = sweepSine(85, 50, 20); const a = band(640, 30); const b = band(1480, 30); return shaped(0.5, (s) => { const n = s < 0.004 ? noise() * 4 : 0; return o(s) * Math.exp(-s * 12) + a(n) + b(n); }); } }, // the big light switch
  spill: { level: 0.3, hall: 0.2, pan: 0, make() { const a = band(3000, 2.5); return shaped(0.7, (s) => a(Math.abs(noise()) > 0.9 ? noise() * 3 : 0) * Math.min(1, s * 20) * Math.exp(-s * 4)); } }, // packing peanuts
};

/** One note, ready to play. All of them get the same loudness, so that the levels above mean something. */
export function makeNote(who, midi, seconds) { return normal(PLAYERS[who].make(midi, seconds)); }
export function makeDrum(name) { return normal(DRUMS[name].make()); }

/** The echo of the warehouse, for a given sample rate: a convolver accepts only that of its context. */
export function hall(rate, seconds = 1.5) {
  return [0, 1].map(() => {
    const d = new Float32Array(Math.ceil(seconds * rate));
    let l = 0;
    let power = 0;
    for (let i = 0; i < d.length; i++) {
      const s = i / rate;
      l += (noise() - l) * (0.75 * Math.exp(-s * 2.2) + 0.08);
      d[i] = s < 0.012 ? 0 : l * Math.exp(-s * 4.2);
      power += d[i] * d[i];
    }
    const k = 1 / Math.sqrt(power);
    for (let i = 0; i < d.length; i++) d[i] *= k;
    return d;
  });
}
