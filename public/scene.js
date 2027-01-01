// The warehouse on the big screen: floor, lamps, boxes, and everything that flies about.
// Boxes are all drawn by the same code from the same data, so nothing here can give a player away.
import { ANIMALS, INK, KRAFT, SNACKS, animal, asImage, claw, snack } from './art.js';

const W = 1600;
const H = 900;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const rand = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const spring = (t, wobble = 9, fade = 5) => (t <= 0 ? 0 : 1 - Math.cos(t * wobble) * Math.exp(-t * fade));

/** Draws fewer pixels on a computer that cannot keep up, so that everything still moves smoothly. */
export const pace = {
  quality: 1, slow: 0, last: 0,
  tick(ms) {
    const gap = ms - this.last;
    this.last = ms;
    if (gap > 90 || gap <= 0) return; // a page in the background, not a slow computer
    this.slow = Math.max(0, this.slow + (gap > 24 ? gap : -gap * 0.7));
    if (this.slow > 1800 && this.quality > 0.5) { this.quality -= 0.17; this.slow = 0; }
  },
};

function sheet(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'));
  return c;
}
function glow(size, stops) {
  return sheet(size, size, (g) => {
    const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [at, color] of stops) r.addColorStop(at, color);
    g.fillStyle = r;
    g.fillRect(0, 0, size, size);
  });
}

// ---------- one box ----------

const fronts = new WeakMap(); // a gradient belongs to one canvas
function poly(c, color, ...p) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) (i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]));
  c.closePath();
  c.fill();
  c.stroke();
}

/**
 * Draws a box standing at 0,0. `face` turns it from left (-1) to right (1), `open` lifts the flaps,
 * and `inside` is drawn between the back and the front of an open box.
 */
export function box(c, { face = 1, open = 0, blink = 0, step = 0, look = 0, glowing = null, inside = null }) {
  const d = 13 * face;
  const a = Math.abs(d);
  const l = -d / 2 - (60 - a) / 2;
  const r = l + 60 - a;
  const e = d >= 0 ? r : l; // the edge where the side begins
  c.strokeStyle = INK;
  c.lineWidth = 3.4;
  c.lineJoin = 'round';
  c.fillStyle = INK;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * 13 - d / 4, 0 - Math.max(0, step * s) * 7, 8.5, 5, 0, 0, TAU);
    c.fill();
  }
  c.translate(0, -5 - Math.abs(step) * 2);
  if (glowing) { c.shadowColor = glowing; c.shadowBlur = 30; }
  if (open > 0) {
    poly(c, KRAFT.deep, l, -46, r, -46, r + d, -59, l + d, -59);
    c.shadowBlur = 0;
    const up = open * 15;
    poly(c, KRAFT.dark, l + d, -59, r + d, -59, r + d + 3, -59 - up, l + d - 3, -59 - up);
    inside?.();
    const out = open * 21;
    poly(c, KRAFT.mid, l, -46, l + d, -59, l + d - out, -66 - open * 5, l - out, -53 - open * 5);
    poly(c, KRAFT.mid, r, -46, r + d, -59, r + d + out, -66 - open * 5, r + out, -53 - open * 5);
  } else {
    poly(c, '#f0cb96', l, -46, r, -46, r + d, -59, l + d, -59);
    c.shadowBlur = 0;
    const m = (l + r) / 2;
    c.fillStyle = KRAFT.tape;
    c.beginPath();
    c.moveTo(m - 6, -46); c.lineTo(m + 6, -46); c.lineTo(m + 6 + d, -59); c.lineTo(m - 6 + d, -59);
    c.fill();
  }
  if (a > 0.8) {
    poly(c, KRAFT.dark, e, 0, e + d, -13, e + d, -59, e, -46);
    c.fillStyle = 'rgba(60,32,10,.16)';
    c.beginPath();
    c.moveTo(e, 0); c.lineTo(e + d, -13); c.lineTo(e + d, -26); c.lineTo(e, -14);
    c.fill();
  }
  let front = fronts.get(c);
  if (!front) {
    front = c.createLinearGradient(0, -46, 12, 0);
    front.addColorStop(0, '#e3b277');
    front.addColorStop(1, '#bf8545');
    fronts.set(c, front);
  }
  poly(c, front, l, -46, r, -46, r, 0, l, 0);
  c.strokeStyle = 'rgba(109,67,32,.55)'; // "this way up"
  c.lineWidth = 1.8;
  c.beginPath();
  for (const x of [r - 15, r - 8]) { c.moveTo(x, -5); c.lineTo(x, -12); c.moveTo(x - 2.4, -9.500); c.lineTo(x, -12.500); c.lineTo(x + 2.4, -9.500); }
  c.stroke();
  const m = (l + r) / 2 - look * 2;
  c.fillStyle = KRAFT.tape;
  c.fillRect((l + r) / 2 - 6, -45, 12, 7);
  if (open < 0.5) {
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(m - 18, -35, 36, 13, 6);
    c.fill();
    c.fillStyle = '#fff';
    for (const s of [-7.500, 7.500]) { c.beginPath(); c.ellipse(m + s + look * 4, -28.500, 3.3, 3.3 * (1 - blink), 0, 0, TAU); c.fill(); }
  }
}

// ---------- the floor, painted once ----------

function paintGround(stations, head) {
  const S = 1.6;
  let n = 3;
  const r = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  return sheet(W * S, H * S, (g) => {
    g.scale(S, S);
    const base = g.createLinearGradient(0, 170, 0, H);
    base.addColorStop(0, '#256b5d');
    base.addColorStop(0.5, '#2a7869');
    base.addColorStop(1, '#1d5a4e');
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { // worn and stained patches
      const x = r() * W;
      const y = 200 + r() * 700;
      const size = 60 + r() * 220;
      const p = g.createRadialGradient(x, y, 0, x, y, size);
      const dark = r() < 0.55;
      p.addColorStop(0, dark ? 'rgba(6,36,31,.13)' : 'rgba(150,230,205,.07)');
      p.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = p;
      g.fillRect(x - size, y - size, size * 2, size * 2);
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(4,28,24,.16)' : 'rgba(190,245,225,.09)'; const s = 0.6 + r() * 1.7; g.fillRect(r() * W, 190 + r() * 710, s, s); }
    for (const [color, off] of [['rgba(5,32,27,.5)', 0], ['rgba(170,240,215,.11)', 2.2]]) { // joints
      g.strokeStyle = color;
      g.lineWidth = 2.2;
      g.beginPath();
      for (let x = 200; x < W; x += 200) { g.moveTo(x + off, 180); g.lineTo(x + off, H); }
      for (let y = 360; y < H; y += 180) { g.moveTo(0, y + off); g.lineTo(W, y + off); }
      g.stroke();
    }
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { // tyre marks of a forklift
      g.strokeStyle = 'rgba(8,26,23,.15)';
      g.lineWidth = 7;
      const x = r() * W;
      const y = 300 + r() * 560;
      const q = 120 + r() * 260;
      const a = r() * 6;
      for (const o of [0, 32]) { g.beginPath(); g.arc(x, y, q + o, a, a + 0.5 + r()); g.stroke(); }
    }
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(200,250,232,${0.04 + r() * 0.09})`; g.lineWidth = 0.8 + r(); const x = r() * W; const y = 240 + r() * 640; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 50); g.stroke(); }
    // Painted lines and letters, rubbed off here and there.
    const paint = sheet(W * S, H * S, (p) => {
      p.scale(S, S);
      p.strokeStyle = '#ffcf33';
      p.lineWidth = 9;
      p.strokeRect(34, 236, W - 68, H - 262);
      p.textAlign = 'center';
      p.fillStyle = 'rgba(235,255,247,.55)';
      p.font = `700 150px ${head}`;
      p.fillText('BAY 4', 800, 595);
      p.font = `700 34px ${head}`;
      p.fillText('BOXES ONLY. NO ANIMALS.', 800, 640);
      for (const s of stations) {
        p.save();
        p.translate(s.x, s.y);
        p.beginPath();
        p.roundRect(-104, -78, 208, 156, 16);
        p.fillStyle = 'rgba(255,207,51,.2)';
        p.fill();
        p.clip();
        p.lineWidth = 34;
        p.strokeStyle = '#ffcf33';
        p.stroke();
        p.globalCompositeOperation = 'source-atop';
        p.beginPath();
        p.roundRect(-87, -61, 174, 122, 8);
        p.restore();
        p.save();
        p.translate(s.x, s.y);
        p.beginPath();
        p.roundRect(-104, -78, 208, 156, 16);
        p.roundRect(-87, -61, 174, 122, 6);
        p.clip('evenodd');
        p.strokeStyle = '#17201d';
        p.lineWidth = 11;
        for (let x = -260; x < 260; x += 31) { p.beginPath(); p.moveTo(x, 90); p.lineTo(x + 180, -90); p.stroke(); }
        p.restore();
      }
      p.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 5200; i++) { p.globalAlpha = 0.2 + r() * 0.6; const s = 0.7 + r() * 3; p.fillRect(r() * W, 200 + r() * 700, s * (1 + r() * 3), s); }
    });
    g.globalAlpha = 0.82;
    g.drawImage(paint, 0, 0, W, H);
    g.globalAlpha = 1;
    for (const s of stations) { // a pallet under each snack
      g.save();
      g.translate(s.x, s.y);
      g.fillStyle = 'rgba(3,22,18,.4)';
      g.beginPath();
      g.roundRect(-74, -44, 156, 104, 6);
      g.fill();
      for (let i = 0; i < 5; i++) {
        g.fillStyle = ['#a9743d', '#b98249', '#9c6a36', '#b47c43', '#a5703a'][i];
        g.strokeStyle = '#3f2712';
        g.lineWidth = 2.4;
        g.beginPath();
        g.rect(-78, -50 + i * 20, 156, 17);
        g.fill();
        g.stroke();
        g.strokeStyle = 'rgba(70,40,15,.4)';
        g.lineWidth = 1;
        for (let k = 0; k < 3; k++) { const y = -46 + i * 20 + k * 5; g.beginPath(); g.moveTo(-74 + r() * 30, y); g.bezierCurveTo(-20, y + 2 - r() * 4, 20, y - 2 + r() * 4, 74 - r() * 30, y); g.stroke(); }
        g.fillStyle = '#3f2712';
        for (const x of [-70, 0, 70]) { g.beginPath(); g.arc(x, -41.500 + i * 20, 1.8, 0, TAU); g.fill(); }
      }
      g.restore();
    }
    // The back wall with its racks.
    g.fillStyle = '#0c1f1c';
    g.fillRect(0, 0, W, 212);
    const wall = g.createLinearGradient(0, 212, 0, 262);
    wall.addColorStop(0, 'rgba(2,16,13,.75)');
    wall.addColorStop(1, 'rgba(2,16,13,0)');
    for (let x = -20; x < W; x += 30 + r() * 46) { // sleeping stock
      const w = 26 + r() * 46;
      const h = 14 + r() * 26;
      g.fillStyle = ['#5b4024', '#4b351f', '#664a2b', '#3f4f4a', '#54402c'][Math.floor(r() * 5)];
      g.fillRect(x, 204 - h, w, h);
      g.fillStyle = 'rgba(255,240,200,.1)';
      g.fillRect(x + w / 2 - 3, 204 - h, 6, h);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(x + w - 5, 204 - h, 5, h);
    }
    g.fillStyle = '#d9622a';
    g.fillRect(0, 203, W, 7);
    g.fillStyle = '#8d3c17';
    g.fillRect(0, 210, W, 3);
    for (let x = 60; x < W; x += 246) { g.fillStyle = '#2c6fa8'; g.fillRect(x, 160, 13, 66); g.fillStyle = '#1c4a73'; g.fillRect(x + 9, 160, 4, 66); }
    g.fillStyle = wall;
    g.fillRect(0, 212, W, 50);
    const edge = g.createRadialGradient(800, 560, 420, 800, 540, 1020);
    edge.addColorStop(0, 'rgba(3,20,17,0)');
    edge.addColorStop(1, 'rgba(3,20,17,.55)');
    g.fillStyle = edge;
    g.fillRect(0, 0, W, H);
  });
}

// ---------- the scene ----------

export function createScene(canvas, over) {
  const c = canvas.getContext('2d');
  const o = over.getContext('2d');
  const head = getComputedStyle(document.documentElement).getPropertyValue('--head');
  const portraits = ANIMALS.map((_, i) => asImage(animal(i)));
  const claws = [false, true].map((shut) => asImage(claw(shut).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"')));
  const snacks = SNACKS.map((_, i) => asImage(snack(i)));
  const torch = glow(1024, [[0, 'rgba(3,15,13,0)'], [0.1, 'rgba(3,15,13,0)'], [0.24, 'rgba(3,15,13,.5)'], [0.4, 'rgba(3,15,13,.64)'], [1, 'rgba(3,15,13,.66)']]);
  const night = glow(1024, [[0, 'rgba(1,7,6,0)'], [0.07, 'rgba(1,7,6,.05)'], [0.13, 'rgba(1,7,6,.9)'], [0.2, 'rgba(1,7,6,.975)'], [1, 'rgba(1,7,6,.975)']]);
  const warm = glow(256, [[0, 'rgba(255,226,150,.55)'], [0.4, 'rgba(255,214,120,.2)'], [1, 'rgba(255,200,90,0)']]);
  const lamp = glow(256, [[0, 'rgba(255,240,200,.5)'], [0.35, 'rgba(230,240,200,.22)'], [1, 'rgba(150,220,190,0)']]);
  const frost = sheet(400, 225, (g) => {
    const r = g.createRadialGradient(200, 120, 70, 200, 112, 225);
    r.addColorStop(0, 'rgba(170,225,255,.05)');
    r.addColorStop(0.55, 'rgba(160,220,255,.2)');
    r.addColorStop(1, 'rgba(225,246,255,.85)');
    g.fillStyle = r;
    g.fillRect(0, 0, 400, 225);
  });

  let ground = null;
  let stations = [];
  let state = null;
  let players = new Map();
  let order = null;
  let chill = 0;
  let cursor = null;
  let faces = new Map();
  let facesAt = 0;
  let light = 1;
  let flickerAt = -9;
  let now = performance.now() / 1000;
  const boxes = new Map();
  let opened = [];
  let bits = []; // things that fly and fall
  let floats = []; // words that rise
  let tags = []; // names, written last so that no box covers them
  const thefts = []; // when each station was last robbed
  const camera = { x: 800, y: 480, z: 1, shake: 0, until: 0, fx: 800, fy: 480 };
  let paper = []; // confetti above everything

  const bit = (b) => { if (bits.length < 500) bits.push({ vx: 0, vy: 0, z: 0, vz: 0, g: 900, r: 4, turn: rand(0, 6), spin: rand(-8, 8), life: 1, born: now, kind: 'dust', color: '#cfe8df', ...b }); };
  const dust = (x, y, n, force = 60) => { for (let i = 0; i < n; i++) { const a = rand(0, TAU); bit({ x, y, vx: Math.cos(a) * force * rand(0.4, 1), vy: Math.sin(a) * force * 0.4, r: rand(4, 9), life: rand(0.35, 0.7), g: 0, z: rand(0, 6), vz: rand(8, 30) }); } };
  const bump = (v) => { if (!calm) camera.shake = Math.min(18, camera.shake + v); };

  // ---------- drawing parts ----------

  function word(text, x, y, color, size = 27, tilt = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.font = `700 ${size}px ${head}`;
    const w = c.measureText(text).width + size * 0.85;
    c.fillStyle = 'rgba(3,18,15,.45)';
    c.beginPath();
    c.roundRect(-w / 2 + 3, 4, w, size * 1.24, 6);
    c.fill();
    c.fillStyle = color;
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(-w / 2, 0, w, size * 1.24, 6);
    c.fill();
    c.stroke();
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.fillText(text, 0, size * 0.98);
    c.restore();
  }

  function shadow(x, y, lift) {
    const k = 1 - Math.min(0.5, lift / 110);
    c.fillStyle = `rgba(2,20,16,${0.42 * k + 0.08})`;
    c.beginPath();
    c.ellipse(x + 5, y + 3, 40 * k, 13 * k, 0, 0, TAU);
    c.fill();
  }

  /** The claw of Jacek's crane, which hangs from the roof. */
  function hook(y, shut) {
    const img = claws[shut ? 1 : 0];
    if (!img.width) return;
    for (const [w, color] of [[8, INK], [3.5, '#8d9ca1']]) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(0, y - 900); c.lineTo(0, y - 36); c.stroke(); }
    c.drawImage(img, -62, y - 62, 124, 124);
  }

  /** An animal standing in a box. `rise` is 0 to 1 and may overshoot. `lift` is how far it has been pulled out. */
  function popUp(p, rise, wave, lift = 0) {
    const img = portraits[p.animal];
    if (!img.width) return;
    c.save();
    c.beginPath();
    c.rect(-150, -330, 300, 330 - 47 + lift);
    c.clip();
    c.translate(0, -44 - 76 * rise + 84);
    c.rotate(Math.sin(wave * 9) * 0.09);
    c.scale(2 - Math.max(0.8, Math.min(1.2, rise)), Math.max(0.8, Math.min(1.2, rise)));
    c.drawImage(img, -48, -92, 96, 91);
    c.restore();
  }

  function walker(b) {
    const hopping = b.hop > 0;
    const t = b.hop / 100;
    const lift = Math.sin(t * Math.PI) * 52;
    const land = Math.max(0, 1 - (now - b.land) / 0.28);
    const stretch = hopping ? 1 + Math.sin(t * Math.PI) * 0.1 - (t > 0.9 || t < 0.1 ? 0.12 : 0) : 1 - Math.sin(land * Math.PI * 2.2) * land * 0.2;
    const face = revealed() && faces.get(b.id);
    const p = face && players.get(face.id);
    const since = now - facesAt - (b.id % 7) * 0.09;
    shadow(b.x, b.y, lift);
    c.save();
    c.translate(b.x, b.y - lift - (p && since > 0.5 ? Math.abs(Math.sin(since * 7)) * 12 : 0));
    c.rotate(b.lean);
    c.scale(2 - stretch, stretch);
    const blink = (now * 0.9 + b.id * 1.37) % 3.7 < 0.13 ? 0.9 : 0;
    const open = p ? clamp(spring(since, 12, 7), 0, 1.15) : 0;
    const aimed = cursor && !cursor.jam && cursor.target === b.id;
    box(c, { face: b.face, step: b.walk ? Math.sin(b.stride) * b.walk : 0, look: b.face, blink, open, glowing: aimed ? '#ff4a2a' : null, inside: p && since > 0 ? () => popUp(p, spring(since, 11, 5), since) : null });
    c.restore();
    if (p && since > 0.1) tags.push([p.name, b.x, b.y + 8, face.role === 'bait' ? '#ff9dbb' : '#ffd23a']);
  }
  const revealed = () => state?.phase === 'reveal';

  function remains(r) { // what is left of a box once it has been cut
    c.save();
    c.translate(r.x, r.y - 4);
    c.rotate(r.tilt);
    c.fillStyle = 'rgba(2,20,16,.3)';
    c.fillRect(-45, -14, 98, 36);
    c.strokeStyle = 'rgba(27,20,16,.75)';
    c.lineWidth = 2.6;
    poly(c, '#a9753f', -26, -14, 26, -14, 30, -30, -30, -30);
    poly(c, '#9b6934', -26, 13, 26, 13, 31, 29, -31, 29);
    poly(c, '#b57f46', -26, -14, -50, -11, -50, 10, -26, 13);
    poly(c, '#b57f46', 26, -14, 50, -11, 50, 10, 26, 13);
    poly(c, '#c38d52', -26, -14, 26, -14, 26, 13, -26, 13);
    c.fillStyle = 'rgba(244,227,184,.8)';
    c.fillRect(-5, -14, 10, 27);
    c.restore();
  }

  function opening(r) {
    const age = now - r.at;
    const p = r.id && players.get(r.id);
    if (age < 0.16) { // the blade goes across
      shadow(r.x, r.y, 0);
      c.save();
      c.translate(r.x + rand(-3, 3), r.y);
      box(c, { face: r.face, look: 0 });
      c.restore();
      const k = age / 0.16;
      c.strokeStyle = '#fff';
      c.lineWidth = 9 * (1 - k * 0.6);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(r.x - 74, r.y - 66);
      c.lineTo(mix(r.x - 74, r.x + 78, k), mix(r.y - 66, r.y - 6, k));
      c.stroke();
      return;
    }
    const t = age - 0.16;
    const gone = clamp((age - 2.9) / 0.35, 0, 1);
    const jump = p && t < 0.6 ? Math.sin((t / 0.6) * Math.PI) * 26 : 0;
    shadow(r.x, r.y, jump);
    c.save();
    c.translate(r.x, r.y - jump);
    c.scale(1 + gone * 0.25, 1 - gone * 0.8);
    c.globalAlpha = 1 - gone * 0.6;
    const lift = r.crane ? Math.max(0, t - 1.15) ** 2 * 620 : 0; // the crane takes the animal away
    box(c, { face: r.face, open: clamp(spring(t, 15, 7), 0, 1.25), inside: p ? () => { c.save(); c.translate(lift ? Math.sin(now * 45) * 2 : 0, -lift); popUp(p, spring(t, 12, 5) * (1 - gone), t, lift); c.restore(); } : null });
    if (r.crane && t > 0.45) hook(-118 - lift - (1 - clamp((t - 0.45) / 0.5, 0, 1)) ** 2 * 700, t > 1.02);
    c.restore();
    c.globalAlpha = 1;
    if (gone < 0.5) {
      const s = clamp(t * 7, 0, 1);
      const label = p ? (r.kind === 'bait' ? `${p.name} was bait!` : p.name) : 'Just a box';
      word(label, r.x, r.y + 10, p ? (r.kind === 'bait' ? '#ff9dbb' : '#ffd23a') : '#fbf7ec', 30 * s + 1, Math.sin(t * 5) * 0.03);
    }
  }

  function drawBit(b) {
    const age = (now - b.born) / b.life;
    c.save();
    c.translate(b.x, b.y - b.z);
    if (b.kind === 'dust') {
      c.globalAlpha = 0.34 * (1 - age);
      c.fillStyle = b.color;
      c.beginPath();
      c.arc(0, 0, b.r * (1 + age * 1.2), 0, TAU);
      c.fill();
    } else {
      c.globalAlpha = age > 0.8 ? (1 - age) * 5 : 1;
      c.rotate(b.turn);
      c.fillStyle = b.color;
      if (b.kind === 'peanut') { // foam, shaped like an S
        c.strokeStyle = '#b9b08c';
        c.lineWidth = b.r * 1.5 + 2.500;
        c.lineCap = 'round';
        const path = () => { c.beginPath(); c.moveTo(-b.r, -b.r * 0.4); c.quadraticCurveTo(0, b.r * 1.1, b.r, -b.r * 0.3); c.stroke(); };
        path();
        c.strokeStyle = b.color;
        c.lineWidth = b.r * 1.5;
        path();
      } else c.fillRect(-b.r, -b.r * 0.5, b.r * 2, b.r);
    }
    c.restore();
  }

  function zoneMarks() {
    const k = order.ease;
    const [a, b] = [Math.max(0, order.zone[0]), Math.min(W, order.zone[1])];
    c.save();
    c.beginPath();
    c.rect(a, 236, b - a, H);
    c.clip();
    c.globalAlpha = k;
    c.fillStyle = `rgba(255,210,50,${0.2 + 0.08 * Math.sin(now * 8)})`;
    c.fillRect(a, 200, b - a, H);
    c.strokeStyle = 'rgba(255,220,80,.2)';
    c.lineWidth = 26;
    c.beginPath();
    for (let x = a - 760 + ((now * 60) % 76); x < b + 76; x += 76) { c.moveTo(x, H); c.lineTo(x + 700, 200); }
    c.stroke();
    c.strokeStyle = '#ffdf5a';
    c.lineWidth = 12;
    c.strokeRect(a + 6, 242, b - a - 12, H - 248);
    c.restore();
    // Arrows run across the rest of the floor.
    c.save();
    c.globalAlpha = k;
    c.lineWidth = 15;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const run = (x0, x1, way) => {
      const span = Math.abs(x1 - x0);
      for (let i = 0; i < Math.round(span / 130); i++) {
        const u = ((i * 130 + now * 260) % span) / span;
        c.strokeStyle = `rgba(255,223,90,${0.75 * Math.sin(u * Math.PI)})`;
        const x = x0 + (x1 - x0) * u;
        for (const y of [400, 550, 700]) { c.beginPath(); c.moveTo(x - way * 17, y - 27); c.lineTo(x + way * 17, y); c.lineTo(x - way * 17, y + 27); c.stroke(); }
      }
    };
    if (a > 60) run(30, a - 20, 1);
    if (b < W - 60) run(W - 30, b + 20, -1);
    c.restore();
  }

  /** A waxed floor: moving streaks of light. */
  function wax() {
    c.fillStyle = 'rgba(165,232,255,.17)';
    c.fillRect(0, 236, W, H);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const x = ((i * 290 + now * 46) % 2100) - 280;
      const g = c.createLinearGradient(x, 0, x + 130, 0);
      g.addColorStop(0, 'rgba(210,245,255,0)');
      g.addColorStop(0.5, `rgba(210,245,255,${0.13 + 0.05 * Math.sin(now * 2 + i)})`);
      g.addColorStop(1, 'rgba(210,245,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x + 250, 236); c.lineTo(x + 380, 236); c.lineTo(x + 130, H); c.lineTo(x, H);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }

  /** The one place with a snack. */
  function delivery(st) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.75 + 0.2 * Math.sin(now * 5);
    c.drawImage(warm, st.x - 230, st.y - 190, 460, 380);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    const y = st.y - 118 + Math.sin(now * 6) * 11;
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.lineJoin = 'round';
    poly(c, '#ffd23a', st.x - 15, y - 34, st.x + 15, y - 34, st.x + 15, y - 10, st.x + 32, y - 10, st.x, y + 20, st.x - 32, y - 10, st.x - 15, y - 10);
  }

  /** In the dark, only eyes can be seen. All of them, so they say nothing about who is inside. */
  function glints() {
    c.fillStyle = 'rgba(255,255,255,.5)';
    for (const b of boxes.values()) {
      if (Math.hypot(b.x - cursor.x, b.y - 26 - cursor.y) < 200 || (now * 0.9 + b.id * 1.37) % 3.7 < 0.9) continue;
      for (const d of [-7.5, 7.5]) { c.beginPath(); c.arc(b.x + d + b.face * 2, b.y - 33 - Math.sin((b.hop / 100) * Math.PI) * 52, 2.7, 0, TAU); c.fill(); }
    }
  }

  function aim() {
    const hot = cursor.target >= 0 && !cursor.jam;
    cursor.grip = mix(cursor.grip ?? 0, hot ? 1 : 0, 0.25);
    const r = 52 - cursor.grip * 9;
    c.save();
    c.translate(cursor.x, cursor.y);
    for (const [width, color] of [[11, 'rgba(10,20,18,.75)'], [5.500, cursor.jam ? '#9db0aa' : hot ? '#ff5a35' : '#fff']]) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.lineCap = 'round';
      c.save();
      c.rotate(now * 0.8 + cursor.grip);
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, r, i * TAU / 4 + 0.22, (i + 1) * TAU / 4 - 0.22); c.stroke(); }
      c.restore();
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4; c.beginPath(); c.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9)); c.lineTo(Math.cos(a) * (r + 13), Math.sin(a) * (r + 13)); c.stroke(); }
    }
    c.fillStyle = hot ? '#ff5a35' : '#fff';
    c.beginPath();
    c.arc(0, 0, 4, 0, TAU);
    c.fill();
    if (cursor.jam) { // the blade is being changed
      c.strokeStyle = '#ffd23a';
      c.lineWidth = 7;
      c.beginPath();
      c.arc(0, 0, r + 1, -TAU / 4, -TAU / 4 + TAU * clamp((now - (cursor.jammed ?? now)) / 1.6, 0, 1));
      c.stroke();
    }
    c.restore();
  }

  // ---------- each frame ----------

  // Positions arrive about sixty times a second, but never quite evenly. So each box keeps its last few,
  // and the picture shows where everything was a fraction of a second ago, exactly in between.
  const LATE = 40;
  let lag = null; // between the server's clock and ours
  const replay = () => performance.now() - (lag ?? 0) - LATE;
  function place(b, at) {
    const p = b.path;
    while (p.length > 2 && p[1].s <= at) p.shift();
    const [from, to] = p;
    if (!to) { b.x = from.x; b.y = from.y; return; }
    const k = clamp((at - from.s) / (to.s - from.s), 0, 1.6); // a little beyond the last one, if the next is late
    b.x = from.x + (to.x - from.x) * k;
    b.y = from.y + (to.y - from.y) * k;
  }

  function move(dt) {
    const at = replay();
    for (const b of boxes.values()) {
      const px = b.x;
      const py = b.y;
      place(b, at);
      const vx = (b.x - px) / Math.max(dt, 0.001);
      const speed = Math.hypot(vx, (b.y - py) / Math.max(dt, 0.001));
      b.walk += ((b.moving ? 1 : 0) - b.walk) * Math.min(1, dt * 14);
      const before = Math.sin(b.stride);
      b.stride += dt * 15 * (b.moving ? 1 : 0.4);
      if (b.moving && before > 0 !== Math.sin(b.stride) > 0 && Math.random() < 0.3) dust(b.x, b.y, 1, 26);
      if (Math.abs(vx) > 30) b.turn = Math.sign(vx);
      b.face += clamp(b.turn - b.face, -dt * 9, dt * 9);
      // A box leans into its walk and wobbles when it stops.
      const want = clamp(vx / 150, -1, 1) * 0.075 * (speed > 20 ? 1 : 0) + Math.sin(b.stride) * 0.05 * b.walk;
      b.leanV += ((want - b.lean) * 260 - b.leanV * 13) * Math.min(dt, 0.03);
      b.lean += b.leanV * Math.min(dt, 0.03);
      if (b.was > 0 && b.hop === 0) { b.land = now; dust(b.x, b.y, 6, 90); }
      b.was = b.hop;
    }
    if (cursor) { const k = 1 - Math.exp(-dt * 38); cursor.x += (cursor.tx - cursor.x) * k; cursor.y += (cursor.ty - cursor.y) * k; }
    for (const b of bits) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.vz -= b.g * dt;
      b.turn += b.spin * dt;
      if (b.z < 0) { b.z = 0; b.vz *= -0.35; b.vx *= 0.5; b.vy *= 0.5; b.spin *= 0.3; }
    }
    bits = bits.filter((b) => now - b.born < b.life);
    floats = floats.filter((f) => now - f.at < 1.4);
    camera.shake *= Math.exp(-dt * 8);
    const near = now < camera.until && !calm;
    const k = 1 - Math.exp(-dt * (near ? 9 : 4));
    camera.z = mix(camera.z, near ? 1.09 : 1, k);
    camera.x = clamp(mix(camera.x, near ? camera.fx : 800, k), 800 / camera.z, W - 800 / camera.z);
    camera.y = clamp(mix(camera.y, near ? camera.fy : 480, k), 480 / camera.z, H - 420 / camera.z);
  }

  function lights(dt) {
    const phase = state.phase;
    const want = { hide: 0.05, card: 0.3, rules: 0.42, board: 0.3, awards: 0.3, podium: 0.38, lobby: 0.62 }[phase] ?? 1;
    light = mix(light, want, 1 - Math.exp(-dt * 7));
    let level = light;
    const f = now - flickerAt;
    if (f < 0.75) level *= f < 0.06 ? 0.9 : f < 0.17 ? 0.08 : f < 0.24 ? 0.8 : f < 0.4 ? 0.14 : f < 0.46 ? 1 : f < 0.52 ? 0.45 : 1;
    if (level < 0.99) { c.fillStyle = `rgba(3,14,12,${(1 - level) * 0.96})`; c.fillRect(-100, -100, W + 200, H + 200); }
    return level;
  }

  function resize(el) {
    const scale = Math.min(devicePixelRatio, 2400 / el.clientWidth || 1) * pace.quality;
    const w = Math.round(el.clientWidth * scale);
    const h = Math.round(el.clientHeight * scale);
    if (w && (el.width !== w || el.height !== h)) { el.width = w; el.height = h; }
  }

  function draw(ms, beat) {
    const dt = Math.min(0.1, ms / 1000 - now);
    now = ms / 1000;
    if (!ground || !state) return;
    resize(canvas);
    move(Math.max(0, dt));
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    const s = camera.shake;
    c.translate(800 + Math.sin(now * 71) * s, 480 + Math.cos(now * 83) * s);
    c.scale(camera.z, camera.z);
    c.translate(-camera.x, -camera.y);
    c.drawImage(ground, 0, 0, W, H);

    const twist = ['play', 'final', 'reveal'].includes(state.phase) ? state.twist?.id : null;
    if (twist === 'ice') wax();
    c.globalCompositeOperation = 'lighter'; // lamps on long cables
    for (let i = 0; i < (twist === 'dark' && state.phase === 'play' ? 0 : 5); i++) {
      const x = 160 + i * 320 + Math.sin(now * 0.7 + i * 1.9) * 16;
      c.globalAlpha = (state.phase === 'final' ? 0.34 : 0.56) + (state.phase === 'lobby' ? 0.12 * (1 - beat) : 0);
      c.drawImage(lamp, x - 300, 270 + (i % 2) * 210 - 120, 600, 440);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';

    if (order) order.ease = Math.min(1, order.ease + dt * 5);
    if (order?.zone) zoneMarks();
    if (order?.type === 'hop') for (let i = 0; i < 3; i++) {
      const u = (now * 1.3 + i / 3) % 1;
      c.strokeStyle = `rgba(255,223,90,${0.4 * (1 - u) * order.ease})`;
      c.lineWidth = 16;
      c.beginPath();
      c.ellipse(800, 560, 860 * u, 380 * u, 0, 0, TAU);
      c.stroke();
    }

    stations.forEach((st, i) => {
      const t = now - (thefts[i] ?? -9);
      const robbed = t < 1;
      if (robbed) {
        c.strokeStyle = `rgba(255,255,255,${1 - t})`;
        c.lineWidth = 12 * (1 - t) + 2;
        c.beginPath();
        c.roundRect(st.x - 104 - t * 60, st.y - 78 - t * 60, 208 + t * 120, 156 + t * 120, 20 + t * 30);
        c.stroke();
      }
      const img = snacks[i];
      if (!img.width) return;
      if (state.hot != null && state.hot !== i) return; // an empty pallet
      if (state.hot === i) delivery(st);
      const wob = robbed ? Math.sin(t * 24) * 0.22 * (1 - t) : Math.sin(now * 1.4 + i) * 0.025;
      const size = 112 * (robbed ? 1 + Math.sin(Math.min(1, t * 4) * Math.PI) * 0.22 : 1);
      c.fillStyle = 'rgba(40,20,5,.35)';
      c.beginPath();
      c.ellipse(st.x + 4, st.y + 41, 46, 11, 0, 0, TAU);
      c.fill();
      c.save();
      c.translate(st.x, st.y + 46);
      c.rotate(wob);
      c.drawImage(img, -size / 2, -size, size, size);
      c.restore();
    });

    for (const r of opened) if (now - r.at > 3.05) remains(r);
    for (const b of bits) if (b.kind === 'dust' || b.z < 1) drawBit(b);
    const things = [...boxes.values(), ...opened.filter((r) => now - r.at <= 3.25)].sort((a, b) => a.y - b.y);
    tags = [];
    for (const t of things) if (t.kind) opening(t); else walker(t);
    for (const t of tags) word(...t);
    for (const b of bits) if (b.kind !== 'dust' && b.z >= 1) drawBit(b);

    chill = mix(chill, order?.type === 'freeze' ? 1 : 0, 1 - Math.exp(-dt * (order ? 14 : 5)));
    if (chill > 0.01) { c.globalAlpha = chill * 0.85; c.drawImage(frost, -60, -40, W + 120, H + 80); c.globalAlpha = 1; }

    if (state.phase === 'final') { // alarm lights sweep the floor
      c.globalCompositeOperation = 'lighter';
      for (const [x, way] of [[0, 1], [W, -1]]) {
        const a = Math.sin(now * 1.5 + way) * 0.55 + 0.62;
        const dir = way > 0 ? a : Math.PI - a;
        const g = c.createRadialGradient(x, 190, 20, x, 190, 1150);
        g.addColorStop(0, 'rgba(255,60,30,.5)');
        g.addColorStop(1, 'rgba(255,40,20,0)');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, 190);
        c.arc(x, 190, 1150, dir - 0.17, dir + 0.17);
        c.fill();
      }
      c.globalCompositeOperation = 'source-over';
    }
    if (cursor && state.phase === 'play') {
      c.drawImage(twist === 'dark' ? night : torch, cursor.x - 1750, cursor.y - 1750, 3500, 3500);
      if (twist === 'dark') glints();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.6;
      c.drawImage(warm, cursor.x - 330, cursor.y - 330, 660, 660);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
    const level = lights(dt);
    if (state.phase === 'hide') for (let i = 0; i < 24; i++) { // eyes in the dark
      if ((now * 0.8 + i * 0.77) % 3 < 0.16 || level > 0.5) continue;
      const x = 90 + ((i * 683) % 1420) + Math.sin(now * 0.9 + i * 2) * 26;
      const y = 270 + ((i * 367) % 560) + Math.cos(now * 0.7 + i) * 12;
      const look = Math.sin(now * 1.3 + i * 5) * 2.500;
      for (const d of [-9, 9]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + d, y, 5.500, 0, TAU); c.fill(); c.fillStyle = '#03100d'; c.beginPath(); c.arc(x + d + look, y, 2.3, 0, TAU); c.fill(); }
    }
    for (const f of floats) { const t = now - f.at; c.globalAlpha = Math.min(1, (1.4 - t) * 3); word(f.text, f.x, f.y - 70 * (1 - Math.exp(-t * 3)), f.color, 34 * clamp(t * 8, 0.05, 1)); c.globalAlpha = 1; }
    if (cursor && state.phase === 'play') aim();
    confetti(dt);
  }

  function confetti(dt) {
    if (!paper.length) { if (over.width > 1) over.width = 1; return; }
    if (over.width !== 1280) { over.width = 1280; over.height = 720; }
    o.clearRect(0, 0, 1280, 720);
    for (const p of paper) {
      p.vy += 420 * dt;
      p.vy *= 1 - 1.7 * dt;
      p.vx *= 1 - 1.2 * dt;
      p.x += (p.vx + Math.sin(now * 3 + p.a) * 40) * dt;
      p.y += p.vy * dt;
      p.a += p.s * dt;
      o.save();
      o.translate(p.x, p.y);
      o.rotate(p.a);
      o.scale(1, Math.cos(p.a * 2.3));
      o.fillStyle = p.color;
      o.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
      o.restore();
    }
    paper = paper.filter((p) => p.y < 760);
  }

  return {
    draw,
    setStations(list) { stations = list; ground = paintGround(list, head); },
    state(s) {
      const was = state?.phase;
      state = s;
      players = new Map(s.players.map((p) => [p.id, p]));
      if (was === 'hide' && (s.phase === 'play' || s.phase === 'final')) { flickerAt = now; light = 1; }
      if (was !== s.phase && s.phase === 'reveal') { flickerAt = -9; light = 1; }
    },
    frame(f, s) {
      const delay = performance.now() - s;
      lag = lag === null || Math.abs(delay - lag) > 500 ? delay : delay < lag ? delay : lag + (delay - lag) * 0.01;
      const seen = new Set();
      for (const [id, x, y, moving, hop] of f.b) {
        seen.add(id);
        const b = boxes.get(id);
        if (b) {
          Object.assign(b, { moving, hop });
          b.path.push({ s, x, y });
          if (b.path.length > 12) b.path.shift();
        } else boxes.set(id, { id, x, y, path: [{ s, x, y }], moving, hop, was: 0, land: -9, face: Math.random() < 0.5 ? -1 : 1, turn: 1, lean: 0, leanV: 0, walk: 0, stride: Math.random() * 6 });
      }
      for (const id of boxes.keys()) if (!seen.has(id)) boxes.delete(id);
      if (f.c) {
        const [tx, ty, target, jam] = f.c;
        cursor = { ...cursor, x: cursor?.x ?? tx, y: cursor?.y ?? ty, tx, ty, target, jam, jammed: jam ? (cursor?.jam ? cursor.jammed : now) : null };
      } else cursor = null;
    },
    order(d) { order = d && { ...d, ease: 0 }; if (d) bump(7); },
    world() { boxes.clear(); opened = []; bits = []; faces = new Map(); },
    reveal(list) { faces = new Map(list.map((r) => [r.box, r])); facesAt = now; },
    open(d) {
      opened.push({ ...d, at: now, tilt: rand(-0.5, 0.5), face: boxes.get(d.box)?.face ?? 1 });
      camera.until = now + 0.9;
      camera.fx = mix(800, d.x, 0.5);
      camera.fy = mix(480, d.y, 0.5);
      setTimeout(() => {
        bump(d.kind === 'empty' ? 7 : 14);
        dust(d.x, d.y, 10, 130);
        const n = d.kind === 'empty' ? 42 : 20;
        for (let i = 0; i < n; i++) {
          const a = rand(0, TAU);
          const v = rand(40, 230);
          bit({ x: d.x, y: d.y, z: 52, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.45, vz: rand(170, 480), r: d.kind === 'empty' ? rand(5, 8) : rand(4, 7), life: d.kind === 'empty' ? rand(4, 7) : rand(1.2, 2.4), kind: d.kind === 'empty' ? 'peanut' : 'scrap', color: d.kind === 'empty' ? ['#fffbe6', '#f3f7d9', '#ffe9ef'][i % 3] : ['#ffd23a', '#ff6a3d', '#eabf85', '#fff'][i % 4] });
        }
        if (d.kind !== 'empty' && !d.crane) floats.push({ text: d.kind === 'bait' ? 'Fooled!' : '+200', x: d.x, y: d.y - 120, at: now, color: d.kind === 'bait' ? '#ff9dbb' : '#b9ef72' });
      }, 160);
    },
    /** Every box shakes, so that nobody can tell between which ones somebody moved. */
    shuffle() {
      flickerAt = now;
      for (const b of boxes.values()) { b.leanV += Math.random() < 0.5 ? -7 : 7; b.land = now; dust(b.x, b.y, 3, 70); }
    },
    snack(i) {
      thefts[i] = now;
      const s = stations[i];
      const color = ['#7fb52d', '#ffc62e', '#ff86b4', '#ffdc42', '#c87a33', '#ffd257'][i];
      for (let k = 0; k < 16; k++) { const a = rand(0, TAU); bit({ x: s.x, y: s.y + 20, z: 50, vx: Math.cos(a) * rand(40, 170), vy: Math.sin(a) * rand(20, 80), vz: rand(160, 380), r: rand(3, 6), life: rand(0.9, 1.8), kind: 'scrap', color }); }
      floats.push({ text: 'Stolen!', x: s.x, y: s.y - 96, at: now, color: '#fbf7ec' });
    },
    confetti(n = 160) {
      if (calm) return;
      for (let i = 0; i < n; i++) { const left = i % 2; paper.push({ x: left ? -10 : 1290, y: rand(330, 560), vx: (left ? 1 : -1) * rand(200, 1150), vy: -rand(350, 1000), a: rand(0, 6), s: rand(-7, 7), r: rand(5, 10), color: ['#ffd23a', '#ff6a3d', '#6cc43c', '#5fd0ff', '#ff86b4', '#eabf85', '#fff'][i % 7] }); }
    },
    get cursor() { return cursor; },
  };
}
