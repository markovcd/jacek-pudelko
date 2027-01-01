// The opening film. A small 3D stage, a camera that never stops, and eight thieves.
// It is cut to public/filmscore.js, so the times below are the times of the music.
import { ANIMALS, INK, KRAFT, SNACKS, animal, asImage, jacek, megaphone, snack } from './art.js';
import { LENGTH } from './filmscore.js';
import { box, pace } from './scene.js';

const W = 1600;
const H = 900;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const out = (k) => 1 - (1 - clamp(k)) ** 3;
const smooth = (k) => { const x = clamp(k); return x * x * (3 - 2 * x); };
const span = (t, a, b) => clamp((t - a) / (b - a));
const spring = (t, speed = 13, fade = 6) => (t <= 0 ? 0 : 1 - Math.cos(t * speed) * Math.exp(-t * fade));
const luck = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const [CAT, FROG, PIG, GOOSE, CRAB, RABBIT, BEAR, CHICK] = [0, 1, 2, 3, 4, 5, 6, 7];

function canvasOf(w, h, paint) {
  const s = document.createElement('canvas');
  s.width = w;
  s.height = h;
  paint(s.getContext('2d'));
  return s;
}
/** Soft light, painted once per colour. */
const lights = new Map();
function light(color) {
  if (!lights.has(color)) lights.set(color, canvasOf(256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [at, a] of [[0, 1], [0.15, 0.72], [0.35, 0.34], [0.6, 0.11], [1, 0]]) r.addColorStop(at, `rgba(${color},${a})`);
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  }));
  return lights.get(color);
}

export function createIntro(canvas) {
  const c = canvas.getContext('2d');
  const head = getComputedStyle(document.documentElement).getPropertyValue('--head');
  const sized = (svg, w, h) => asImage(svg.replace(/ xmlns="[^"]*"| width="200"| height="200"/g, '').replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"`));
  const beasts = ANIMALS.map((_, i) => sized(animal(i), 330, 312));
  const loot = SNACKS.map((_, i) => sized(snack(i), 480, 480));
  const face = Object.fromEntries(['body', 'helmet', 'eyes', 'brows', 'mouth', 'tash'].map((p) => [p, sized(jacek([p]), 960, 928)]));
  const horn = sized(megaphone(), 400, 360);
  const truck = sized(`<svg viewBox="0 0 300 260"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><rect x="30" y="196" width="48" height="58" rx="12" fill="#232a2c"/><rect x="222" y="196" width="48" height="58" rx="12" fill="#232a2c"/><path d="M24 120 Q24 96 46 96 H254 Q276 96 276 120 V222 H24 Z" fill="#ff8a1f"/><path d="M24 168 H276 V190 H24 Z" fill="#1b1410"/><path d="M40 190 l16 -22 h22 l-16 22 Z M92 190 l16 -22 h22 l-16 22 Z M144 190 l16 -22 h22 l-16 22 Z M196 190 l16 -22 h22 l-16 22 Z M248 190 l12 -17 v17 Z" fill="#ffd023" stroke="none"/><path d="M96 4 V232 M204 4 V232" stroke-width="15"/><path d="M96 6 V230 M204 6 V230" stroke="#8d9ca1" stroke-width="6"/><path d="M92 226 h-10 v20 h46 v-9 h-36 Z M208 226 h10 v20 h-46 v-9 h36 Z" fill="#b9c6ca"/><circle cx="54" cy="134" r="19" fill="#fff8cf"/><circle cx="246" cy="134" r="19" fill="#fff8cf"/></g></svg>`, 900, 780);
  const dark = new Map(); // the same pictures as silhouettes
  const shade = (img) => { if (!dark.has(img) && img.width) dark.set(img, canvasOf(img.width, img.height, (g) => { g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#04110f'; g.fillRect(0, 0, img.width, img.height); })); return dark.get(img); };
  const vignette = canvasOf(400, 225, (g) => { const r = g.createRadialGradient(200, 112, 90, 200, 112, 240); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.62)'); g.fillStyle = r; g.fillRect(0, 0, 400, 225); });

  let now = 0;

  // ---------- drawing flat things ----------

  const glow = (x, y, r, color, a = 1) => { if (a <= 0 || r <= 0) return; c.globalAlpha = Math.min(1, a); c.drawImage(light(color), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
  const add = (f) => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; };
  const stand = (img, x, y, w, h = w) => { if (img?.width) c.drawImage(img, x - w / 2, y - h, w, h); };
  const wash = (color) => { c.fillStyle = color; c.fillRect(-400, -400, W + 800, H + 800); };
  const shake = (k) => { if (!calm && k > 0) c.translate(Math.sin(now * 91) * 22 * k, Math.cos(now * 77) * 22 * k); };
  const ground = (x, y, w, a = 0.45) => { c.fillStyle = `rgba(0,10,8,${a})`; c.beginPath(); c.ellipse(x, y, w, w * 0.17, 0, 0, TAU); c.fill(); };
  function burst(x, y, a, b, turn, n = 18) {
    wash(a);
    c.fillStyle = b;
    c.beginPath();
    for (let i = 0; i < n; i++) { const k = turn + (i * TAU) / n; c.moveTo(x, y); c.lineTo(x + Math.cos(k) * 2200, y + Math.sin(k) * 2200); c.lineTo(x + Math.cos(k + TAU / n / 2) * 2200, y + Math.sin(k + TAU / n / 2) * 2200); }
    c.fill();
  }
  function letters(text, x, y, size, { color = '#fff', edge = INK, t = 1, tilt = -0.03 } = {}) {
    if (t <= 0) return;
    const k = out(t / 0.15);
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(1 + (1 - k) * 1.8, 1 + (1 - k) * 1.8);
    c.globalAlpha *= k;
    c.font = `700 ${size}px ${head}`;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.lineWidth = size * 0.2;
    c.strokeStyle = edge;
    c.strokeText(text, 0, size * 0.07);
    c.fillStyle = color;
    c.fillText(text, 0, 0);
    c.restore();
  }
  function subtitle(text, t, length) {
    if (t < 0 || t > length) return;
    c.save();
    c.globalAlpha = Math.min(1, t * 5, (length - t) * 4);
    c.font = '600 40px "Avenir Next", "Segoe UI", Roboto, Arial, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.fillText(text, W / 2, H - 29);
    c.restore();
  }

  /** A box with somebody in it. x, y is where it stands, size its height. */
  function crate(x, y, size, { who = null, open = 0, rise = open, turn = 1, step = 0, blink = 0, tilt = 0, squash = 0, hold = null, look = null, dim = 0, feet = true, sway = 0 } = {}) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    const s = size / 59;
    c.scale(s * (1 + squash), s * (1 - squash));
    if (!feet) { c.beginPath(); c.rect(-200, -400, 400, 396); c.clip(); }
    const inside = who === null && hold === null ? null : () => {
      c.save();
      c.beginPath();
      c.rect(-120, -260, 240, 212);
      c.clip();
      if (who !== null) { c.save(); c.translate(0, 40 - 77 * rise); c.rotate(sway); stand(beasts[who], 0, 0, 60, 57); c.restore(); }
      c.restore();
    };
    box(c, { face: turn, open, blink, step, look: look ?? turn, inside });
    if (hold !== null) { c.translate(24 * (turn || 1), -62 - 20 * rise); c.rotate(0.3 * turn + sway); stand(loot[hold], 0, 14, 34); }
    c.restore();
    if (dim > 0) { c.save(); c.translate(x, y); c.rotate(tilt); c.fillStyle = `rgba(3,17,15,${dim})`; c.fillRect(-32 * s, -60 * s, 64 * s, 61 * s); c.restore(); }
  }

  /** Jacek as a puppet: each part of his face moves by itself. Height h, standing on x, y. */
  function boss(x, y, h, { eyes = 1, brow = 0, left = 1, right = 1, helmet = 0, mouth = 0, look = 0, tilt = 0, squash = 0, horned = 0, lamp = 0 } = {}) {
    const u = h / 232;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(u * (1 + squash), u * (1 - squash));
    c.translate(-112, -222);
    const part = (p) => { if (face[p].width) c.drawImage(face[p], 0, 0, 240, 232); };
    part('body');
    if (eyes > 0.02) {
      c.save();
      c.translate(0, 128);
      c.scale(1, eyes);
      c.translate(0, -128);
      part('eyes');
      if (Math.abs(look) > 0.05) { // he looks sideways
        for (const e of [74, 142]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(e, 128, 18, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(e + look * 8, 130, 10, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(e + look * 8 + 4, 126, 3.5, 0, TAU); c.fill(); }
      }
      c.restore();
      c.save();
      c.translate(0, brow * 9);
      part('brows');
      c.restore();
    } else { c.fillStyle = INK; c.beginPath(); c.roundRect(44, 112, 124, 34, 16); c.fill(); c.fillStyle = '#fff'; for (const e of [78, 134]) { c.beginPath(); c.arc(e, 129, 8, 0, TAU); c.fill(); } }
    if (mouth > 0.02) { c.save(); c.translate(0, 168); c.scale(1, mouth); c.translate(0, -168); part('mouth'); c.restore(); }
    for (const [k, from, side] of [[left, 0, -1], [right, 108, 1]]) { // the moustache unrolls, half by half
      if (k <= 0.02) continue;
      c.save();
      c.translate(108, 160);
      c.rotate(side * (1 - k) * -0.9);
      c.scale(Math.max(0.01, k), Math.min(1.2, 0.4 + k * 0.6));
      c.translate(-108, -160);
      c.beginPath();
      c.rect(from, 0, from ? 132 : 108, 232);
      c.clip();
      part('tash');
      c.restore();
    }
    if (helmet !== null) { c.save(); c.translate(0, helmet); part('helmet'); c.restore(); }
    c.restore();
    if (horned > 0) { c.save(); c.translate(x + h * 0.5, y - h * 0.3); c.rotate(-0.1 + Math.sin(now * 40) * 0.02 * horned); c.scale(horned, horned); stand(horn, 0, h * 0.24, h * 0.5, h * 0.45); c.restore(); }
    if (lamp > 0 && helmet !== null) add(() => { glow(x - 4 * u, y - 170 * u + helmet * u, h * 0.5 * lamp, '255,246,205', 0.95); glow(x - 4 * u, y - 170 * u + helmet * u, h * 1.5 * lamp, '255,226,140', 0.38); });
  }

  // ---------- the stage in three dimensions: x to the right, y down, z away from us ----------

  const cam = { x: 0, y: -170, z: 0, yaw: 0, roll: 0, zoom: 1 };
  const NEAR = 24;
  const view = (x, y, z) => { const dx = x - cam.x; const dz = z - cam.z; const s = Math.sin(cam.yaw); const k = Math.cos(cam.yaw); return [dx * k - dz * s, y - cam.y, dx * s + dz * k]; };
  const flat = ([x, y, z]) => { const s = (900 * cam.zoom) / z; return [W / 2 + x * s, H / 2 + y * s, s]; };
  /** Where a point lands on the screen, and how big things are there. Null if it is behind us. */
  const at = (x, y, z) => { const v = view(x, y, z); return v[2] < NEAR ? null : flat(v); };
  const far = (z) => view(cam.x, 0, z)[2];

  let haze = { r: 6, g: 24, b: 22, from: 500, to: 3800 };
  const tint = (r, g, b, z, lit = 1) => { const k = clamp((z - haze.from) / (haze.to - haze.from)) ** 0.8; return `rgb(${mix(r * lit, haze.r, k) | 0},${mix(g * lit, haze.g, k) | 0},${mix(b * lit, haze.b, k) | 0})`; };
  /** A flat surface with corners anywhere, cut off where it passes the lens. */
  function plane(points, color) {
    const v = points.map((p) => view(...p));
    const shape = [];
    v.forEach((a, i) => {
      const b = v[(i + 1) % v.length];
      if (a[2] >= NEAR) shape.push(a);
      if (a[2] >= NEAR !== b[2] >= NEAR) { const k = (NEAR - a[2]) / (b[2] - a[2]); shape.push([mix(a[0], b[0], k), mix(a[1], b[1], k), NEAR]); }
    });
    if (shape.length < 3) return;
    c.fillStyle = color;
    c.beginPath();
    for (const p of shape) { const [x, y] = flat(p); c.lineTo(clamp(x, -9000, 9000), clamp(y, -9000, 9000)); }
    c.fill();
  }
  function block(x, y, z, w, h, d, [r, g, b], lit = 1) { // x, z: centre of the front; y: the bottom
    const a = x - w / 2;
    const e = x + w / 2;
    const q = far(z);
    if (q < -d) return;
    if (cam.y < y - h) plane([[a, y - h, z], [e, y - h, z], [e, y - h, z + d], [a, y - h, z + d]], tint(r * 1.16, g * 1.16, b * 1.16, q, lit));
    if (cam.x > e) plane([[e, y, z], [e, y - h, z], [e, y - h, z + d], [e, y, z + d]], tint(r * 0.66, g * 0.66, b * 0.66, q, lit));
    if (cam.x < a) plane([[a, y, z], [a, y - h, z], [a, y - h, z + d], [a, y, z + d]], tint(r * 0.66, g * 0.66, b * 0.66, q, lit));
    plane([[a, y, z], [e, y, z], [e, y - h, z], [a, y - h, z]], tint(r, g, b, q, lit));
  }

  /** A hall with racks on both sides. `shift` moves it past us, `power` says how bright the lamp at a given z is. */
  function hall({ shift = 0, power = () => 1, wide = 520, depth = 3900, falling = 0 }) {
    const base = c.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, `rgb(${haze.r},${haze.g},${haze.b})`);
    base.addColorStop(1, `rgb(${haze.r},${haze.g},${haze.b})`);
    wash(base);
    const from = Math.floor((cam.z - shift) / 300) * 300 + shift;
    const room = Math.ceil(depth / 300);
    for (let i = room; i >= -1; i--) { // the floor, from far to near
      const z = from + i * 300;
      const lit = 0.24 + 0.76 * power(z + 150);
      plane([[-2400, 0, z], [2400, 0, z], [2400, 0, z + 301], [-2400, 0, z + 301]], tint(38, 112, 97, far(z + 150), lit));
      const n = Math.round((z - shift) / 300);
      if (n % 2) plane([[-9, -0.5, z + 50], [9, -0.5, z + 50], [9, -0.5, z + 250], [-9, -0.5, z + 250]], tint(255, 207, 51, far(z), lit));
      for (const s of [-1, 1]) plane([[s * (wide - 66), -0.5, z], [s * (wide - 50), -0.5, z], [s * (wide - 50), -0.5, z + 301], [s * (wide - 66), -0.5, z + 301]], tint(255, 207, 51, far(z), lit * 0.8));
    }
    add(() => { for (let i = room; i >= 0; i--) { const n = Math.round((from - shift) / 300) + i; if (n % 2) continue; const z = from + i * 300 + 150; const p = at(0, 0, z); const k = power(z) * clamp(1.15 - far(z) / haze.to); if (p && k > 0.02) { c.save(); c.translate(p[0], p[1]); c.scale(1, 0.3); glow(0, 0, 480 * p[2], '210,235,190', 0.42 * k); c.restore(); } } });
    for (let i = room; i >= -1; i--) {
      const z = from + i * 300;
      const n = Math.round((z - shift) / 300);
      const lit = 0.17 + 0.83 * power(z + 150);
      for (const s of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          const y = -18 - k * 190;
          block(s * (wide + 120), y, z + 30, 240, 12, 262, [214, 96, 42], lit);
          for (let b = 1; b >= 0; b--) {
            const q = luck(n * 13 + k * 5 + b * 3 + (s > 0 ? 50 : 0));
            if (q < 0.1) continue;
            const tone = [[190, 134, 74], [170, 116, 62], [206, 150, 88], [150, 104, 58]][Math.floor(q * 97) % 4];
            let fx = 0;
            let fy = 0;
            if (falling && k > 1 && q > 0.72) { const f = Math.max(0, falling - q * 1.4) * 1.3; fx = -s * f * 420; fy = f * f * 900; if (fy > 190 * k) continue; }
            block(s * (wide + 104 + q * 20) + fx, y - 12 + fy, z + 50 + b * 128, 150 + q * 44, 84 + q * 74, 104, tone, lit);
          }
        }
        block(s * (wide + 4), 0, z + 8, 18, 800, 18, [52, 120, 178], lit);
      }
      if (n % 2 === 0) { // a lamp on its cable
        const p = at(0, -640, z + 150);
        if (p && far(z + 150) > 80) {
          const on = power(z + 150);
          const swing = Math.sin(now * 1.6 + n) * 16 * p[2];
          c.strokeStyle = '#050f0d';
          c.lineWidth = Math.max(1, 5 * p[2]);
          c.beginPath();
          c.moveTo(p[0], p[1] - 420 * p[2]);
          c.lineTo(p[0] + swing, p[1]);
          c.stroke();
          c.fillStyle = tint(60, 74, 72, far(z));
          c.beginPath();
          c.moveTo(p[0] + swing - 24 * p[2], p[1]); c.lineTo(p[0] + swing + 24 * p[2], p[1]); c.lineTo(p[0] + swing + 68 * p[2], p[1] + 46 * p[2]); c.lineTo(p[0] + swing - 68 * p[2], p[1] + 46 * p[2]);
          c.fill();
          const clear = on * clamp(1.1 - far(z) / haze.to) ** 2; // lamps further away sink into the haze
          if (on > 0.02) add(() => { glow(p[0] + swing, p[1] + 48 * p[2], 170 * p[2], '255,240,190', clear); glow(p[0] + swing, p[1] + 48 * p[2], 520 * p[2], '255,232,170', clear * 0.2); });
        }
      }
    }
  }

  // ---------- 1. The warehouse at night (0-6) ----------

  function outside(t) {
    const strike = t > 3.5 ? Math.exp(-(t - 3.5) * 5) + (t > 3.72 ? 0.8 * Math.exp(-(t - 3.72) * 7) : 0) : 0;
    const go = smooth(t / 6.4);
    Object.assign(cam, { x: Math.sin(t * 0.55) * 90 * (1 - span(t, 3.5, 5.4)), y: mix(-560, -150, smooth(t / 3.6)), z: mix(-700, 3460, go * go * 0.35 + go * 0.65), yaw: Math.sin(t * 0.55) * -0.035 * (1 - span(t, 3.5, 5.4)), roll: 0, zoom: 1 });
    haze = { r: 14 + strike * 90, g: 34 + strike * 110, b: 58 + strike * 120, from: 900, to: 6200 };
    const horizon = H / 2;
    const sky = c.createLinearGradient(0, -200, 0, horizon + 120);
    sky.addColorStop(0, strike > 0.05 ? `rgb(${8 + strike * 90},${18 + strike * 110},${42 + strike * 130})` : '#050e22');
    sky.addColorStop(1, `rgb(${34 + strike * 120},${74 + strike * 110},${98 + strike * 110})`);
    wash(sky);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + 0.6 * Math.abs(Math.sin(now * 1.7 + i))})`; const s = 1 + luck(i + 300) * 2.4; c.fillRect(luck(i) * W - cam.yaw * 900, luck(i + 99) * 420, s, s); }
    const mx = 1160 - cam.yaw * 900;
    const my = 250 - (cam.y + 150) * 0.12;
    add(() => glow(mx, my, 430, '255,232,170', 0.5));
    c.fillStyle = '#fff3cd';
    c.beginPath();
    c.arc(mx, my, 108, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(208,184,124,.5)';
    for (const [x, y, r] of [[-38, -25, 20], [30, 27, 28], [41, -42, 12], [-25, 52, 12]]) { c.beginPath(); c.arc(mx + x, my + y, r, 0, TAU); c.fill(); }
    for (let i = 0; i < 7; i++) { const x = ((i * 390 + now * (16 + i * 5)) % 2500) - 400; const y = 130 + luck(i) * 250; c.fillStyle = `rgba(${20 + strike * 160},${44 + strike * 160},${70 + strike * 160},.55)`; c.beginPath(); for (const [dx, r] of [[0, 60], [80, 88], [175, 70], [250, 44]]) { c.moveTo(x + dx + r * 1.5, y); c.ellipse(x + dx, y, r * 1.5, r * 0.42, 0, 0, TAU); } c.fill(); }
    for (let i = 13; i >= 0; i--) for (const s of [-1, 1]) { // the town on both sides of the road
      const z = i * 470 + (s > 0 ? 180 : 0);
      if (z > 3300 && i < 9) continue;
      const q = luck(i * 3 + (s > 0 ? 40 : 0));
      const h = 420 + q * 900;
      const x = s * (980 + q * 300);
      block(x, 0, z, 480, h, 380, [26, 44, 70]);
      const p = at(x, -h, z);
      if (p && far(z) > 200) for (let k = 0; k < 16; k++) if (luck(i * 31 + k + s) > 0.6) { c.fillStyle = `rgba(255,212,120,${0.75 * clamp(1.3 - far(z) / 5200)})`; c.fillRect(p[0] + (-190 + (k % 4) * 100) * p[2], p[1] + (60 + Math.floor(k / 4) * 110) * p[2], 46 * p[2], 60 * p[2]); }
    }
    for (let i = 14; i >= -2; i--) { const z = i * 300; plane([[-4000, 0, z], [4000, 0, z], [4000, 0, z + 301], [-4000, 0, z + 301]], tint(20, 32, 46, far(z + 150))); plane([[-420, -0.5, z], [420, -0.5, z], [420, -0.5, z + 301], [-420, -0.5, z + 301]], tint(30, 42, 56, far(z + 150))); if (i % 2) plane([[-8, -1, z], [8, -1, z], [8, -1, z + 190], [-8, -1, z + 190]], tint(220, 220, 200, far(z))); }
    // The house itself stands at z = 3600.
    const Z = 3600;
    const wall = [24, 62, 54];
    plane([[-1150, 0, Z], [-250, 0, Z], [-250, -900, Z], [-1150, -760, Z]], tint(...wall, far(Z)));
    plane([[250, 0, Z], [1150, 0, Z], [1150, -760, Z], [250, -900, Z]], tint(...wall, far(Z)));
    plane([[-250, -430, Z], [250, -430, Z], [250, -900, Z], [0, -950, Z], [-250, -900, Z]], tint(...wall, far(Z)));
    plane([[-250, 0, Z + 1], [250, 0, Z + 1], [250, -430, Z + 1], [-250, -430, Z + 1]], '#03100e');
    for (let i = -11; i <= 11; i++) if (Math.abs(i) > 2) plane([[i * 100, 0, Z - 1], [i * 100 + 20, 0, Z - 1], [i * 100 + 20, -750, Z - 1], [i * 100, -750, Z - 1]], tint(15, 44, 38, far(Z)));
    for (const s of [-1, 1]) plane([[s * 250, 0, Z - 3], [s * 274, 0, Z - 3], [s * 274, -446, Z - 3], [s * 250, -446, Z - 3]], tint(255, 207, 51, far(Z)));
    plane([[-274, -430, Z - 3], [274, -430, Z - 3], [274, -454, Z - 3], [-274, -454, Z - 3]], tint(255, 207, 51, far(Z)));
    const roof = (x) => -950 + Math.abs(x) * 0.165;
    if (far(Z) > 200) ANIMALS.forEach((_, i) => { // only the lightning shows who sits on the roof
      const x = (i - 3.5) * 190;
      const p = at(x, roof(x), Z);
      const up = spring(t - 1.2 - i * 0.1, 9, 5) * (1 - smooth((t - 4.15) / 0.15));
      if (!p || up <= 0) return;
      const size = 150 * p[2];
      c.save();
      c.beginPath();
      c.rect(p[0] - size, p[1] - size * 2, size * 2, size * 2 + 2);
      c.clip();
      const y = p[1] + size * (1 - up) + 3;
      stand(shade(beasts[i]), p[0], y, size, size * 0.95);
      if (strike > 0.1) { c.globalAlpha = clamp(strike); stand(beasts[i], p[0], y, size, size * 0.95); c.globalAlpha = 1; } else { c.fillStyle = '#fff'; if ((now + i) % 2.3 > 0.12) for (const d of [-0.17, 0.17]) { c.beginPath(); c.arc(p[0] + d * size, y - size * 0.45, size * 0.05, 0, TAU); c.fill(); } }
      c.restore();
    });
    const sign = at(0, -560, Z);
    if (sign && far(Z) > 130) {
      c.font = `700 ${150 * sign[2]}px ${head}`;
      c.textAlign = 'left';
      const full = c.measureText('PUDEŁKO').width * 1.1;
      let x = sign[0] - full / 2;
      [...'PUDEŁKO'].forEach((l, i) => {
        const w = c.measureText(l).width;
        const on = i === 4 ? Math.sin(now * 37) + Math.sin(now * 23) > -0.2 : t > 0.5 + i * 0.05; // one letter is tired
        if (on) add(() => glow(x + w / 2, sign[1] - 52 * sign[2], 150 * sign[2], '255,96,50', 0.55));
        c.fillStyle = on ? '#ffe3c2' : '#3c2a22';
        c.fillText(l, x, sign[1]);
        x += w * 1.1;
      });
    }
    for (let i = 7; i >= 0; i--) for (const s of [-1, 1]) { // street lamps, mirrored in the wet road
      const z = 200 + i * 460;
      const p = at(s * 470, 0, z);
      if (!p || z > 3400 || far(z) < 60) continue;
      const k = p[2];
      c.strokeStyle = '#0a141d';
      c.lineWidth = 13 * k;
      c.beginPath();
      c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 400 * k); c.quadraticCurveTo(p[0], p[1] - 440 * k, p[0] - s * 90 * k, p[1] - 440 * k);
      c.stroke();
      const lx = p[0] - s * 96 * k;
      add(() => { glow(lx, p[1] - 430 * k, 64 * k, '255,236,180', 1); glow(lx, p[1] - 430 * k, 360 * k, '255,190,100', 0.42); c.save(); c.translate(lx, p[1] + 120 * k); c.scale(0.28, 1.1); glow(0, 0, 330 * k, '255,190,100', 0.4); c.restore(); });
    }
    c.strokeStyle = `rgba(190,220,240,${0.26 + strike * 0.3})`; // rain
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 150; i++) { const v = 1500 + luck(i) * 900; const x = luck(i + 7) * 2000 - 200 - ((now * 130) % 200); const y = ((luck(i + 21) * 1100 + now * v) % 1100) - 100; c.moveTo(x, y); c.lineTo(x - 7, y + 30 + luck(i) * 34); }
    c.stroke();
    if (strike > 0.25) { // the bolt
      c.strokeStyle = `rgba(240,250,255,${clamp(strike)})`;
      c.lineWidth = 7;
      c.beginPath();
      let x = 430;
      c.moveTo(x, -20);
      for (let y = 40; y < 440; y += 48) { x += (luck(y + Math.floor(t * 9)) - 0.42) * 110; c.lineTo(x, y); }
      c.stroke();
      add(() => glow(x, 330, 620, '180,215,255', strike * 0.5));
    }
  }

  // ---------- 2. Inside: who is walking there? (6-12) ----------

  const NEST = 2450;
  function inside(t) {
    const k = smooth(t / 5.2);
    Object.assign(cam, { x: Math.sin(t * 0.5) * 34, y: mix(-260, -150, k), z: mix(-500, NEST - 800, k) + Math.max(0, t - 5.2) * 30, yaw: Math.sin(t * 0.5) * -0.03, roll: 0, zoom: 1 + 0.16 * smooth((t - 5) / 0.5) });
    haze = { r: 4, g: 19, b: 17, from: 500, to: 3900 };
    const alarm = t > 4 && t < 4.95;
    const power = (z) => { // one lamp after the other goes out, until one is left
      const d = z - NEST;
      if (Math.abs(d) < 320) return t > 1.5 ? (alarm ? 1.25 : 0.95) : 1;
      const off = [0, 0.5, 1, 1.5][clamp(Math.floor((z + 300) / 680), 0, 3)];
      return t < off ? 1 : t < off + 0.05 ? 0.4 : alarm ? 0.22 : 0.03;
    };
    hall({ power, depth: 3600 });
    for (let i = 0; i < 9; i++) { // perfectly ordinary boxes
      const s = i % 2 ? 1 : -1;
      const z = NEST + 560 - i * 190;
      const p = at(s * (300 + luck(i + 5) * 80), 0, z);
      if (!p || far(z) < 120) continue;
      const lit = power(z);
      ground(p[0], p[1], 74 * p[2]);
      crate(p[0], p[1], 118 * p[2], { turn: -s, feet: false, look: 0, blink: t > 2 && (now * 0.7 + i * 0.9) % 2.4 < 2.1 ? 0 : 1, dim: 0.72 * (1 - clamp(lit)) });
      if (lit < 0.5 && t > 2 && (now * 0.7 + i * 0.9) % 2.4 < 2.1) add(() => { for (const d of [-7.5, 7.5]) glow(p[0] + (d + s * 6 - s * 4) * 2 * p[2], p[1] - 68 * p[2], 13 * p[2], '255,255,255', 0.9); });
    }
    const pallet = at(0, 0, NEST);
    const gone = t > 5.55;
    if (pallet) {
      const k2 = pallet[2];
      block(0, 0, NEST - 40, 250, 22, 130, [176, 122, 66]);
      add(() => glow(pallet[0], pallet[1] - 130 * k2, 330 * k2, '255,236,170', 0.4));
      if (!gone) { const pull = smooth((t - 5.44) / 0.1); c.save(); c.translate(pallet[0], pallet[1] - 22 * k2 - pull * 120 * k2); c.rotate(pull * 2); stand(loot[1], 0, 0, 170 * k2 * (1 - pull * 0.5)); c.restore(); }
    }
    [[CAT, -1, 0], [PIG, 1, 0.1], [RABBIT, -1, 0.22]].forEach(([who, s, lag], i) => {
      const steps = clamp((t - 2 - lag) * 4, 0, 8) + clamp((t - 5) * 8, 0, 4); // on tiptoe, one step for each note
      const n = Math.floor(steps);
      const u = steps - n;
      const walked = (n + smooth(u)) / 12;
      const x = s * mix(410 - i * 20, 150 + i * 34, walked);
      const z = NEST - 60 - i * 130 - (i === 2 ? 80 : 0);
      const p = at(x, 0, z);
      if (!p) return;
      const caught = t > 3.96 && t < 4.95;
      const lid = caught ? 1 - smooth((t - 3.96) / 0.09) : clamp(spring(t - 1.9 - lag, 11, 6));
      const grab = i === 0 ? smooth((t - 5.4) / 0.08) * (1 - smooth((t - 5.6) / 0.1)) : 0;
      const full = i === 0 && t > 5.6 ? Math.sin((t - 5.6) * 26) * 0.2 * Math.exp(-(t - 5.6) * 7) : 0;
      const shut = i === 0 && t > 5.6 ? 1 - smooth((t - 5.6) / 0.08) : 1;
      const lift = caught || steps === 0 || steps >= 12 ? 0 : Math.abs(Math.sin(u * Math.PI)) * 15;
      ground(p[0], p[1], 86 * p[2]);
      crate(p[0] - s * grab * 60 * p[2], p[1] - lift * p[2], 146 * p[2], { who, open: lid * shut, rise: lid * shut * (1 + grab * 0.3), turn: -s, feet: !caught, step: caught ? 0 : Math.sin(steps * Math.PI), tilt: caught ? 0 : Math.sin(steps * Math.PI) * 0.07, squash: full, sway: Math.sin(now * 5 + i) * 0.05, look: caught ? 0 : -s });
    });
    if (alarm && t < 4.9) add(() => { if (pallet) glow(pallet[0], pallet[1] - 520 * pallet[2], 900 * pallet[2], '255,246,210', 0.35); });
    if (t < 0.5) wash(`rgba(3,16,14,${1 - t * 2})`);
  }

  // ---------- 3. Six thefts, one long pan (12-18) ----------

  const STALLS = [[1, CAT, '#c93a2b', '#e0553f'], [2, FROG, '#2b7fc4', '#469bdc'], [5, GOOSE, '#2f9150', '#48ad69'], [3, CRAB, '#8b4fc4', '#a46adb'], [4, RABBIT, '#178579', '#2fa295'], [0, PIG, '#e07a10', '#fb9a30']];
  const WIDE = 1750;
  function thefts(t) {
    const i = Math.min(5, Math.floor(t));
    const u = t - i;
    const travel = (v) => { const n = Math.floor(v); const f = v - n; return n + (f > 0.8 ? smooth((f - 0.8) / 0.4) : n > 0 || f < 0.2 ? smooth((f + 0.2) / 0.4) - (f < 0.2 ? 1 : 1) + (f >= 0.2 ? 0 : 0) : 0); };
    const x = clamp(travel(t), -0.5, 5);
    const speed = Math.abs(travel(t + 0.02) - travel(t - 0.02)) * 25;
    const near = Math.round(x);
    const stall = STALLS[clamp(near, 0, 5)];
    burst(W / 2 - (x - near) * 900, 430, stall[2], stall[3], now * 0.5);
    c.fillStyle = 'rgba(0,0,0,.2)';
    c.fillRect(-400, 640, W + 800, 600);
    c.save();
    if (!calm) { const zoom = 1 + 0.07 * smooth(u / 0.5) + 0.05 * Math.exp(-Math.max(0, u - 0.5) * 12) * (u > 0.5 ? 1 : 0); c.translate(800, 560); c.scale(zoom, zoom); c.rotate((i % 2 ? 1 : -1) * 0.012 * u); c.translate(-800, -560); }
    shake(u > 0.5 ? 0.5 * Math.exp(-(u - 0.5) * 9) : 0);
    for (let n = Math.max(0, near - 1); n <= Math.min(5, near + 1); n++) robbery(n, W / 2 + (n - x) * WIDE, t - n);
    c.restore();
    if (speed > 1.2 && !calm) { // everything smears while the camera whips round
      c.globalAlpha = clamp(speed / 22);
      for (let n = 0; n < 26; n++) { c.fillStyle = n % 3 ? stall[3] : '#fff'; const y = luck(n + i * 40) * H; c.fillRect(-100, y, W + 200, 3 + luck(n + 9) * 20); }
      c.globalAlpha = 1;
    }
  }
  function robbery(n, x, u) {
    const [what, who] = STALLS[n];
    const y = 690;
    const size = 250;
    ground(x, y + 6, 190, 0.35);
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.fillStyle = '#b98249';
    c.beginPath();
    c.roundRect(x - 165, y - 34, 330, 40, 6);
    c.fill();
    c.stroke();
    c.fillStyle = '#8d5d2c';
    for (const d of [-130, 0, 130]) { c.beginPath(); c.rect(x + d - 22, y + 2, 44, 28); c.fill(); c.stroke(); }
    const top = y - 34;
    const g = smooth((u - 0.47) / 0.1);
    const thing = (px, py, s = 1, turn = 0) => { c.save(); c.translate(px, py - (size * s) / 2); c.rotate(turn); stand(loot[what], 0, (size * s) / 2, size * s); c.restore(); };
    const wait = Math.sin(now * 9) * 0.03;
    if (who === CAT) { // out of its own box, paw first
      const k = spring(u - 0.12, 12, 6) * (1 - smooth((u - 0.68) / 0.08));
      const gulp = u > 0.72 ? Math.sin((u - 0.72) * 30) * 0.16 * Math.exp(-(u - 0.72) * 8) : 0;
      const bx = x - 360;
      ground(bx, y + 30, 150);
      crate(bx, y + 30, 270, { who, open: k, rise: k * (1 + 0.25 * g), turn: 1, squash: gulp, sway: 0.12 * g });
      const back = smooth((u - 0.56) / 0.12);
      if (back < 1) { const px = mix(x, bx, back); thing(px, top - Math.sin(back * Math.PI) * 210 - back * 190, 1 - back * 0.55, -back * 3 + wait); }
      if (u > 0.3 && back < 1) { const reach = smooth((u - 0.3) / 0.2) * (1 - back); c.strokeStyle = INK; c.lineWidth = 52; c.lineCap = 'round'; const draw = () => { c.beginPath(); c.moveTo(bx + 50, y - 270); c.quadraticCurveTo(bx + 170, y - 360, bx + 50 + reach * 260, y - 250 + reach * 60); c.stroke(); }; draw(); c.strokeStyle = '#ff8b2b'; c.lineWidth = 36; draw(); }
    } else if (who === FROG) { // the longest tongue in the building
      const bx = x + 470;
      const k = spring(u - 0.05, 12, 6);
      const reach = smooth((u - 0.4) / 0.1) * (1 - smooth((u - 0.58) / 0.12));
      const back = smooth((u - 0.58) / 0.12);
      ground(bx, y + 30, 150);
      crate(bx, y + 30, 270, { who, open: k, rise: k, turn: -1, squash: back >= 1 ? Math.sin((u - 0.7) * 30) * 0.18 * Math.exp(-(u - 0.7) * 8) : 0 });
      const mx = bx - 10;
      const my = y - 262;
      const tx = mix(mx, x + 50, reach);
      const ty = mix(my, top - 130, reach);
      if (reach > 0.01) { for (const [w, color] of [[38, INK], [24, '#ff6f9c']]) { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx, my); c.quadraticCurveTo((mx + tx) / 2, Math.min(my, ty) - 50 * reach, tx, ty); c.stroke(); } c.fillStyle = '#ff6f9c'; c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(tx, ty, 29, 0, TAU); c.fill(); c.stroke(); }
      if (back < 1) { if (back > 0) thing(tx, ty + 90 * (1 - back), 1 - back * 0.6, back * 2); else thing(x, top, 1, wait); }
    } else if (who === GOOSE) { // from above, on a rope
      const down = smooth(u / 0.45);
      const up = smooth((u - 0.6) / 0.25);
      const by = mix(-60, 375, down) - up * 620;
      c.strokeStyle = INK;
      c.lineWidth = 13;
      c.beginPath();
      c.moveTo(x, -300); c.lineTo(x, by - 250);
      c.stroke();
      c.strokeStyle = '#e6c88e';
      c.lineWidth = 6;
      c.stroke();
      c.save();
      c.translate(x, by - 130);
      c.rotate(Math.PI + Math.sin(u * 14) * 0.07);
      crate(0, 130, 250, { who, open: 1, rise: 1 + g * 0.1, turn: 1, feet: true });
      c.restore();
      if (up > 0) thing(x, by + 300, 1, 0.2); else thing(x, top, 1, wait);
    } else if (who === CRAB) { // snip, snip
      const k = spring(u - 0.1, 12, 6) * (1 - smooth((u - 0.74) / 0.1));
      const snip = u > 0.3 && u < 0.56 ? Math.abs(Math.sin(u * 38)) : 0.2;
      const cut = smooth((u - 0.5) / 0.16);
      ground(x + 20, y + 120, 170);
      if (cut < 1) thing(x, top + cut * 190, 1 - cut * 0.35, cut * 1.4 + wait);
      crate(x + 10, y + 190 - 60 * k, 300, { who, open: clamp(k), rise: k, turn: 1, feet: false });
      for (const s of [-1, 1]) { const cx = x + 10 + s * 150; const cy = y - 90 - 160 * k; c.strokeStyle = INK; c.lineWidth = 32; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s * 60, y - 60); c.quadraticCurveTo(cx + s * 60, y - 120, cx, cy); c.stroke(); c.strokeStyle = '#ef3e2f'; c.lineWidth = 19; c.stroke(); c.save(); c.translate(cx, cy); c.rotate(-s * 0.5); c.fillStyle = '#ef3e2f'; c.strokeStyle = INK; c.lineWidth = 8; for (const o of [-1, 1]) { c.save(); c.rotate(o * (0.16 + snip * 0.42)); c.beginPath(); c.ellipse(o * 21, -46, 24, 62, o * 0.22, 0, TAU); c.fill(); c.stroke(); c.restore(); } c.restore(); }
    } else if (who === RABBIT) { // too fast to see
      const run = (u - 0.5) * 4600;
      const over = run > -130;
      if (!over) thing(x, top, 1, wait);
      if (Math.abs(run) < 1700) { for (let k = 5; k >= 0; k--) { c.globalAlpha = k ? 0.13 : 1; crate(x + run - k * 74, y + 20, 270, { who, open: 1, rise: 1, turn: 1, step: Math.sin(now * 40), tilt: 0.2, hold: over ? what : null, sway: -0.16 }); } c.globalAlpha = 1; }
      if (over) for (let k = 0; k < 9; k++) { const f = u - 0.5; c.fillStyle = '#ffe9c0'; c.beginPath(); c.arc(x + (luck(k) - 0.3) * 520 * f * 2, top - 110 - Math.sin(f * 5) * 130 * luck(k + 4) + f * f * 900, 7 + luck(k + 2) * 6, 0, TAU); c.fill(); }
    } else { // what jar? I have always been standing here
      const drop = smooth((u - 0.38) / 0.12) ** 2;
      const walk = smooth((u - 0.66) / 0.34);
      const by = mix(-240, top, drop);
      if (drop < 1) thing(x, top, 1, wait);
      const flatness = u > 0.5 ? Math.sin((u - 0.5) * 26) * 0.2 * Math.exp(-(u - 0.5) * 7) : 0;
      crate(x + walk * 560, by - Math.abs(Math.sin(walk * 11)) * 30 + (walk > 0.3 ? 50 : 0), 320, { who, open: u > 0.6 ? spring(u - 0.6, 14, 6) : 0, rise: u > 0.6 ? spring(u - 0.6, 14, 6) : 0, turn: 1, step: Math.sin(walk * 22), squash: flatness, tilt: Math.sin(walk * 22) * 0.06 });
    }
  }

  // ---------- 4. One box (18-26) ----------

  function alone(t) {
    Object.assign(cam, { x: 215 * out((t - 6.45) / 0.22), y: -150, z: mix(-150, 440, smooth(t / 6)), yaw: Math.sin(t * 0.3) * 0.02, roll: 0, zoom: 1 });
    haze = { r: 3, g: 14, b: 13, from: 300, to: 2900 };
    const lit = t > 5.75 ? 1 : 0;
    const Z = 1120;
    hall({ power: (z) => (Math.abs(z - Z) < 300 ? 0.62 + lit * 0.5 : 0.04 + lit * 0.3), depth: 2700 });
    const p = at(0, 0, Z);
    const k = p[2];
    const hit = t > 6.5 ? t - 6.5 : -1;
    c.save();
    shake(hit >= 0 ? 1.7 * Math.exp(-hit * 3.5) : t > 5.25 ? 0.5 * Math.exp(-(t - 5.25) * 9) : 0);
    if (lit) add(() => { glow(p[0], p[1] - 180 * k, 900 * k, '255,190,90', 0.34 + 0.2 * Math.sin(now * 3)); });
    c.save(); // a cone of light from above
    c.globalCompositeOperation = 'lighter';
    const cone = c.createLinearGradient(0, 0, 0, p[1]);
    cone.addColorStop(0, 'rgba(255,240,190,.3)');
    cone.addColorStop(1, 'rgba(255,240,190,.03)');
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(p[0] - 40, -60); c.lineTo(p[0] + 40, -60); c.lineTo(p[0] + 330 * k, p[1] + 20); c.lineTo(p[0] - 330 * k, p[1] + 20);
    c.fill();
    c.restore();
    for (let i = 0; i < 34; i++) { const x = p[0] + (luck(i) - 0.5) * 520 * k + Math.sin(now * 0.5 + i) * 24; const y = ((luck(i + 50) * 700 + now * (9 + luck(i) * 14)) % 700) + 40; c.fillStyle = `rgba(255,246,214,${0.1 + 0.28 * Math.abs(Math.sin(now + i))})`; c.beginPath(); c.arc(x, y, 1.4 + luck(i + 9) * 2.3, 0, TAU); c.fill(); }
    ground(p[0], p[1], 190 * k, 0.6);
    const h = 330 * k;
    const eyes = t < 3.5 ? 0 : spring(t - 3.5, 16, 7);
    const clang = t > 5.25 ? Math.sin((t - 5.25) * 30) * 0.13 * Math.exp(-(t - 5.25) * 8) : 0;
    const shout = hit >= 0 ? Math.exp(-hit * 2.2) : 0;
    const look = t > 3.6 && t < 3.95 ? -0.9 : t > 4.5 && t < 5.1 ? 0.01 : 0;
    boss(p[0], p[1], h * (1 + 0.1 * smooth((t - 6.2) / 0.3)), {
      eyes: Math.max(0, eyes), brow: hit >= 0 ? 1 : t > 5.9 ? 0.5 : 0, left: t > 4 ? spring(t - 4, 14, 6) : 0, right: t > 4.25 ? spring(t - 4.25, 14, 6) : 0,
      helmet: t < 4.7 ? null : t < 5.25 ? -420 * (1 - ((t - 4.7) / 0.55) ** 2) : 0, mouth: hit >= 0 && hit < 0.75 ? 1.25 + Math.sin(now * 60) * 0.1 : 0, look,
      squash: clang + (t > 6.25 && hit < 0 ? 0.07 * smooth((t - 6.25) / 0.2) : 0) - shout * 0.05, tilt: Math.sin(now * 50) * 0.012 * shout, horned: spring(t - 6.1, 14, 7), lamp: lit * (t < 5.83 ? 0.5 : 1),
    });
    c.restore();
    if (t > 0.35 && t < 2.2) { const f = span(t, 0.35, 1.1); for (let i = 0; i < 4; i++) { c.fillStyle = '#ffd98c'; c.beginPath(); c.arc(p[0] + (i - 1.5) * 46 * k + 210 * k, p[1] - 4, 5 * k * f, 0, TAU); c.fill(); } }
    if (hit >= 0) {
      for (let i = 0; i < 5; i++) { const u = hit * 1.5 - i * 0.11; if (u < 0 || u > 1) continue; c.strokeStyle = `rgba(255,225,90,${(1 - u) * 0.9})`; c.lineWidth = 34 * (1 - u) + 4; c.beginPath(); c.arc(p[0] + h * 0.68, p[1] - h * 0.3, 40 + u * 1300, 0, TAU); c.stroke(); }
      letters('FREEZE!', 1090, 330, 300, { color: '#ffd23a', t: hit, tilt: -0.06 });
      if (hit < 0.12) wash(`rgba(255,255,255,${1 - hit / 0.12})`);
    }
  }
  /** Everybody caught in the middle of something (25.05-26). */
  function statues(t) {
    wash('#0e3a4a');
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#124b60');
    g.addColorStop(0.68, '#2f8ea3');
    g.addColorStop(0.69, '#1d6577');
    g.addColorStop(1, '#0d3b49');
    wash(g);
    for (let i = 0; i < 5; i++) add(() => glow(160 + i * 320, 40, 420, '190,240,255', 0.3));
    c.save();
    c.translate(800, 450);
    c.scale(1 + t * 0.05, 1 + t * 0.05);
    c.translate(-800, -450);
    [[CAT, 1, 170, -0.16, 1], [GOOSE, 5, 470, 0.13, -1], [PIG, 0, 800, -0.1, 1], [FROG, 2, 1120, 0.17, -1], [RABBIT, 4, 1420, -0.13, -1]].forEach(([who, what, x, tilt, turn], i) => {
      ground(x, 700, 130);
      const wink = i === 2 && ((t > 0.6 && t < 0.67) || (t > 0.73 && t < 0.8));
      crate(x, 696 - (i % 2) * 26, 245, { who, open: 1, rise: wink ? 0.94 : 1, turn, step: i % 2 ? 1 : -1, tilt, hold: what });
    });
    const f = clamp((t - 0.02) / 0.3) ** 2; // one crumb
    c.fillStyle = '#ffe3a0';
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(905, mix(430, 697, f) - (t > 0.32 ? Math.abs(Math.sin((t - 0.32) * 15)) * 26 * Math.exp(-(t - 0.32) * 8) : 0), 11, 0, TAU);
    c.fill();
    c.stroke();
    c.restore();
  }

  // ---------- 5. Run (26-35) ----------

  const CREW = [[CAT, 1, -235, 640], [GOOSE, 5, 225, 720], [PIG, 0, -250, 900], [FROG, 2, 290, 980], [RABBIT, 4, -330, 1130], [CRAB, 3, 330, 1220], [BEAR, null, -30, 840]];
  function chase(t) {
    const shot = t < 3 ? 0 : t < 6 ? 1 : 2;
    const u = t - shot * 3;
    const drift = smooth(u / 3);
    Object.assign(cam, [
      { x: mix(-70, 60, drift), y: mix(-60, -210, drift), z: 0, yaw: mix(0.05, -0.05, drift), zoom: mix(1.15, 0.95, drift) },
      { x: mix(-330, 300, drift), y: mix(-360, -120, drift), z: mix(-60, 120, drift), yaw: mix(0.34, -0.3, drift), zoom: 1 },
      { x: mix(120, 0, drift), y: mix(-130, -270, drift), z: mix(-40, 90, drift), yaw: mix(-0.06, 0, drift), zoom: mix(0.92, 1.06, drift) },
    ][shot]);
    haze = { r: 18, g: 14, b: 16, from: 900, to: 3900 };
    const siren = Math.sin(t * 13);
    c.save();
    if (!calm) { c.translate(800, 450); c.rotate(Math.sin(t * 2.4) * 0.02 + (shot === 1 ? 0.045 * Math.sin(u) : 0)); c.scale(1.08, 1.08); c.translate(-800, -450 + Math.abs(Math.sin(t * 16)) * 7); }
    if (t > 8.1) shake(0.9 * Math.exp(-(t - 8.1) * 4));
    hall({ shift: (t * 1500) % 600, power: () => 0.9, depth: 3600, falling: shot === 1 ? u * 1.1 : 0 });
    add(() => { glow(200, 200, 900, siren > 0 ? '255,60,30' : '60,90,255', 0.2); glow(1400, 200, 900, siren > 0 ? '60,90,255' : '255,60,30', 0.2); });
    [['HIDE.', 0.25, '#fff'], ['STEAL.', 3.2, '#b9ef72'], ['OBEY.', 6.15, '#ff8a5a']].forEach(([word, from, color]) => { // signs that hang from the roof and rush by
      const s = t - from;
      if (s < 0 || s > 2.5) return;
      const p = at(cam.x * 0.5, cam.y - 118, 600 + s * s * 380 + s * 160);
      if (!p) return;
      c.globalAlpha = clamp((2.5 - s) * 3);
      c.strokeStyle = '#07110f';
      c.lineWidth = 8 * p[2];
      c.beginPath();
      for (const d of [-190, 190]) { c.moveTo(p[0] + d * p[2], p[1] - 700 * p[2]); c.lineTo(p[0] + d * p[2], p[1] - 100 * p[2]); }
      c.stroke();
      letters(word, p[0], p[1] + 60 * p[2], 195 * p[2], { color, t: s, tilt: Math.sin(t * 5) * 0.04 });
      c.globalAlpha = 1;
    });
    const gap = [1900, 1650, 1420][shot] - drift * [200, 250, 470][shot];
    const truckAt = at(Math.sin(t * 2.1) * 90, 0, gap);
    if (truckAt) { // Jacek has found the forklift
      const [x, y0, k] = truckAt;
      const y = y0 - Math.abs(Math.sin(t * 15)) * 10 * k;
      const splat = t - 8.05;
      ground(x, y0, 270 * k, 0.6);
      c.save();
      c.translate(x, y);
      c.rotate(Math.sin(t * 2.1 + 1) * 0.035);
      boss(6 * k, -190 * k, 300 * k, { brow: splat > 0 ? -1.4 : 1, mouth: splat > 0 ? 0.7 : 0.7 + 0.6 * Math.sin(t * 21), squash: Math.sin(t * 30) * 0.015 + (splat > 0 ? 0.12 * Math.exp(-splat * 7) : 0), lamp: 0.7, tilt: Math.sin(t * 17) * 0.02 });
      stand(truck, 0, 0, 480 * k, 416 * k);
      if (splat > 0) { c.save(); c.translate(0, -330 * k + splat * splat * 90 * k); c.rotate(0.3); stand(loot[1], 0, 90 * k, 210 * k); c.restore(); }
      c.restore();
      add(() => { for (const d of [-154, 154]) { glow(x + d * k, y - 200 * k, 120 * k, '255,250,215', 1); glow(x + d * k, y - 200 * k, 560 * k, '255,236,170', 0.34); } glow(x, y - 560 * k, 420 * k, siren > 0 ? '255,70,40' : '80,110,255', 0.75); });
    }
    [...CREW].reverse().forEach(([who, what, x, z], i) => {
      const n = CREW.length - 1 - i;
      const room = shot === 2 ? 1 + 0.5 * drift : 1; // they make way for the forklift, which has no brakes
      const px = x * room + Math.sin(t * 2.2 + n * 1.7) * 60;
      if (who === BEAR && shot === 2) return;
      const pz = z + Math.sin(t * 1.3 + n * 2.1) * 90 + (shot === 2 ? drift * 40 : 0);
      const p = at(px, 0, pz);
      if (!p || far(pz) < 90) return;
      const k = p[2];
      const jump = Math.max(0, Math.sin(t * 5.4 + n * 1.9)) ** 1.5 * 120;
      const ph = t * 21 + n * 1.3;
      ground(p[0], p[1], (88 - jump * 0.25) * k, 0.5);
      crate(p[0], p[1] - jump * k, 156 * k, { who, open: 1 + Math.sin(ph) * 0.14, rise: 1 + Math.sin(ph) * 0.06, turn: Math.sin(t * 2.2 + n * 1.7 + 1.57) * 0.9, step: Math.sin(ph), tilt: Math.sin(ph * 0.5) * 0.1, sway: Math.sin(ph * 0.5 + 1) * 0.14, hold: n === 0 && t > 7.6 ? null : what, squash: -Math.sin(ph) * 0.03 });
      if (jump < 12) add(() => glow(p[0] - 30 * k, p[1], 70 * k, '190,225,215', 0.16));
    });
    for (let i = 0; i < 7; i++) { // things that fly at the lens
      const s = ((t * 0.75 + i * 0.37) % 1.3) / 1.3;
      const q = Math.floor(t * 0.75 + i * 0.37) + i * 7;
      const p = at((luck(q) - 0.5) * 900, -130 - Math.sin(s * Math.PI) * 330, mix(1100, 60, s));
      if (!p) continue;
      c.save();
      c.translate(p[0], p[1]);
      c.rotate(s * 9 + i);
      c.globalAlpha = clamp((1 - s) * 5);
      stand(loot[q % 6], 0, 34 * p[2], 68 * p[2]);
      c.restore();
    }
    if (t > 7.62 && t < 8.07 && truckAt) { const s = span(t, 7.62, 8.07); const a = at(-190, -190, 640); c.save(); c.translate(mix(a[0], truckAt[0], s), mix(a[1], truckAt[1] - 440 * truckAt[2], s) - Math.sin(s * Math.PI) * 210); c.rotate(s * 11); stand(loot[1], 0, 70, 140 * mix(1.5, truckAt[2] * 1.4, s)); c.restore(); }
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.28)';
    for (let i = 0; i < 30; i++) { const a = luck(i) * TAU; const s = (luck(i + 5) + t * 2.1) % 1; const r = 420 + (1 - s) * 900; c.lineWidth = 1.5 + luck(i + 3) * 4; c.beginPath(); c.moveTo(800 + Math.cos(a) * r, 450 + Math.sin(a) * r * 0.7); c.lineTo(800 + Math.cos(a) * (r + 120), 450 + Math.sin(a) * (r + 120) * 0.7); c.stroke(); }
    const bar = (t % 3) / 0.09; // a flash on each cut
    if (bar < 1) wash(`rgba(255,246,220,${0.75 * (1 - bar)})`);
  }

  // ---------- 6. The name (35-46.5) ----------

  const NAME = [...'PUDEŁKO'];
  const GUESTS = [CAT, FROG, PIG, null, GOOSE, CRAB, RABBIT];
  const paper = Array.from({ length: 190 }, (_, i) => ({ x: luck(i) * W, v: 150 + luck(i + 500) * 330, d: luck(i + 900) * 1100, s: 5 + luck(i + 77) * 10, color: ['#ffd23a', '#ff6a3d', '#6cc43c', '#5fd0ff', '#ff86b4', '#eabf85', '#fff'][i % 7] }));
  const SIZE = 182;
  const slot = (i) => 800 + (i - 3) * (SIZE + 13);

  function leap(t) { // nothing weighs anything
    const s = out(t / 1);
    burst(800, 620, '#f0a81c', '#ffc640', now * 0.1, 22);
    c.fillStyle = '#fff6d6';
    c.beginPath();
    c.arc(800, 560, 330 + t * 40, 0, TAU);
    c.fill();
    add(() => glow(800, 560, 900, '255,220,120', 0.5));
    NAME.forEach((_, i) => {
      const a = (i - 3) * 0.36;
      const x = 800 + Math.sin(a) * (330 + s * 330);
      const y = 1010 - s * (760 - Math.abs(i - 3) * 60) + t * t * 40;
      const who = GUESTS[i] ?? CHICK;
      crate(x, y, 205, { who, open: 1, rise: 1, turn: i < 3 ? -0.8 : i > 3 ? 0.8 : 0, tilt: a * 0.5 + (i % 2 ? 1 : -1) * t * 0.35, step: i % 2 ? 1 : -1, sway: Math.sin(t * 4 + i) * 0.14 });
      c.save();
      c.translate(x + Math.sin(i * 2.4) * 120, y - 250 - t * 50);
      c.rotate(t * 1.5 + i);
      stand(loot[i % 6], 0, 42, 84);
      c.restore();
    });
    if (t < 0.14) wash(`rgba(255,255,255,${1 - t / 0.14})`);
    if (t > 0.86) wash(`rgba(255,255,255,${(t - 0.86) / 0.14})`);
  }

  /** One letter of the name, which is of course a box. */
  function tile(letter, x, y, { squash = 0, tilt = 0, open = 0, who = null, rise = 0, peep = 0 }) {
    const s = SIZE;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(1 + squash, 1 - squash);
    c.strokeStyle = INK;
    c.lineWidth = 9;
    c.lineJoin = 'round';
    const poly = (color, ...p) => { c.fillStyle = color; c.beginPath(); for (let j = 0; j < p.length; j += 2) c.lineTo(p[j], p[j + 1]); c.closePath(); c.fill(); c.stroke(); };
    const d = 27;
    if (open > 0.02 || peep > 0.02) {
      const o = Math.max(open, peep * 0.3);
      poly(KRAFT.deep, -s / 2, -s, s / 2, -s, s / 2 + d, -s - d, -s / 2 + d, -s - d);
      if (who !== null && rise > 0.02) { c.save(); c.beginPath(); c.rect(-s, -s - 420, s * 2 + 60, 420 - 4); c.clip(); stand(beasts[who], 12, -s + 165 - 178 * rise, 158, 150); c.restore(); }
      if (peep > 0.02) { c.fillStyle = '#fff'; if ((now * 1.3) % 1 > 0.09) for (const e of [-22, 22]) { c.beginPath(); c.arc(e + 10, -s - 15, 11, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(e + 10 + Math.sin(now * 5) * 4, -s - 14, 5, 0, TAU); c.fill(); c.fillStyle = '#fff'; } }
      poly('#dcae70', -s / 2, -s, -s / 2 + d, -s - d, -s / 2 + d - 62 * o, -s - d - 32 * o, -s / 2 - 62 * o, -s - 32 * o);
      poly('#dcae70', s / 2, -s, s / 2 + d, -s - d, s / 2 + d + 62 * o, -s - d - 32 * o, s / 2 + 62 * o, -s - 32 * o);
    } else poly('#f6d7a6', -s / 2, -s, s / 2, -s, s / 2 + d, -s - d, -s / 2 + d, -s - d);
    poly(KRAFT.dark, s / 2, 0, s / 2 + d, -d, s / 2 + d, -s - d, s / 2, -s);
    const g = c.createLinearGradient(0, -s, 50, 0);
    g.addColorStop(0, '#efc68b');
    g.addColorStop(1, '#bd8242');
    poly(g, -s / 2, -s, s / 2, -s, s / 2, 0, -s / 2, 0);
    c.fillStyle = 'rgba(246,230,190,.9)';
    c.fillRect(-16, -s + 5, 32, 30);
    c.font = `700 ${s * 0.95}px ${head}`;
    c.textAlign = 'center';
    c.fillStyle = 'rgba(255,240,205,.55)';
    c.fillText(letter, 3, -21);
    c.fillStyle = INK;
    c.fillText(letter, 0, -24);
    c.restore();
  }

  function title(t) { // t = 0 when the first letter lands
    const sun = clamp((t - 2) * 3);
    const quiet = smooth((t - 8.55) / 0.25); // and then nobody was ever there
    burst(800, 560, quiet > 0.5 ? '#123f37' : '#1a6354', quiet > 0.5 ? '#154a40' : '#247868', now * 0.13 * (1 - quiet), 20);
    add(() => { glow(800, 540, 980, '255,200,90', 0.5 * sun * (1 - quiet)); });
    c.save();
    if (!calm) { const z = 1 + 0.035 * Math.sin(t * 0.5) + 0.1 * (1 - smooth(t / 2.2)); c.translate(800, 620); c.scale(z, z); c.translate(-800, -620); }
    const last = NAME.reduce((a, _, i) => (t > i / 4 ? i / 4 : a), -9);
    shake(Math.max(0.55 * Math.exp(-(t - last) * 9), t > 2 ? 1.5 * Math.exp(-(t - 2) * 4) : 0, t > 4 ? 1.1 * Math.exp(-(t - 4) * 5) : 0, t > 6 ? Math.exp(-(t - 6) * 5) : 0, t > 8.6 ? 0.6 * Math.exp(-(t - 8.6) * 9) : 0));
    const fl = c.createLinearGradient(0, 760, 0, H);
    fl.addColorStop(0, 'rgba(4,26,22,.55)');
    fl.addColorStop(1, 'rgba(4,26,22,.1)');
    c.fillStyle = fl;
    c.fillRect(-300, 790, W + 600, 400);
    if (t > 2) { // fireworks on the beat
      add(() => { for (let b = 0; b < 12; b++) { const u = t - 2 - b * 0.5; if (u < 0 || u > 1.3 || quiet > 0) continue; const x = 160 + luck(b * 3) * 1280; const y = 110 + luck(b * 5) * 240; const col = ['255,210,58', '255,106,61', '108,196,60', '95,208,255', '255,134,180'][b % 5]; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; const r = 250 * out(u / 0.9) * (0.75 + luck(i + b) * 0.35); glow(x + Math.cos(a) * r, y + Math.sin(a) * r + u * u * 90, 19 * (1.3 - u), col, 1.3 - u); } glow(x, y, 230 * (1 - u), col, 0.5 * (1 - u)); } });
      const s = t - 2;
      letters('JACEK', 800, 292, 272, { color: '#ffd23a', t: s, tilt: -0.02 + Math.sin(t * 2) * 0.006 });
    }
    NAME.forEach((l, i) => {
      const s = t - i / 4;
      if (s < -0.2) return;
      const k = clamp((s + 0.2) / 0.2);
      const bounce = s > 0 ? Math.sin(s * 24) * 0.17 * Math.exp(-s * 7) : 0;
      const beat = t > 2 && !quiet ? Math.max(0, Math.sin((t * 2 - i * 0.12) * Math.PI)) ** 8 * 17 : 0;
      const pop = t > 3 + i / 8 ? spring(t - 3 - i / 8, 12, 5) * (1 - smooth((t - 8.55) / 0.07)) : 0;
      const jolt = i === 3 && t > 4 ? Math.sin((t - 4) * 24) * 0.13 * Math.exp(-(t - 4) * 7) : 0;
      if (s > 0) ground(slot(i) + 10, 806, 118, 0.4);
      const who = GUESTS[i];
      tile(l, slot(i), 800 - (1 - k * k) * 1000 - beat, { squash: bounce + jolt, tilt: (luck(i + 4) - 0.5) * (0.06 + (1 - k) * 0.9), open: who === null ? 0 : clamp(pop, 0, 1.15), rise: who === null ? 0 : pop, who, peep: i === 5 ? smooth((t - 9.45) / 0.12) * (1 - smooth((t - 10.1) / 0.08)) : 0 });
      if (s > 0 && s < 0.5) for (const d of [-1, 1]) glow(slot(i) + d * (80 + s * 260), 806, 70 + s * 90, '235,250,240', 0.8 - s * 1.6);
    });
    if (t > 3.6) { // the boss comes down on the middle of his own name
      const s = t - 4;
      const k = clamp((s + 0.4) / 0.4);
      const y = 800 - SIZE - 14 - (1 - k * k) * 900 - (s > 0 && !quiet ? Math.max(0, Math.sin((t * 2 - 0.36) * Math.PI)) ** 8 * 17 : 0);
      const h = 218;
      const look = quiet > 0 ? (t < 9.1 ? -1 : t < 9.6 ? 1 : 0) : Math.sin(t * 1.7) * 0.7;
      boss(slot(3) + 10, y, h, { squash: s > 0 ? Math.sin(s * 26) * 0.16 * Math.exp(-s * 7) : -0.07, look, brow: quiet > 0 ? 0.9 : t > 6.2 && t < 8.5 ? -0.5 : 0, mouth: t > 6.2 && t < 8.5 ? 0.35 + 0.8 * Math.abs(Math.sin(t * 15)) : 0, lamp: 0.55 * (1 - quiet), tilt: Math.sin(t * 2) * 0.02 });
      const ck = spring(t - 4.7, 12, 6) * (1 - smooth((t - 8.55) / 0.08)); // there is always one who dares
      if (ck > 0.02) { const top = y - h * 0.86; c.save(); c.translate(slot(3) + 6, top); c.scale(1, ck); c.rotate(Math.sin(t * 6) * 0.08); stand(beasts[CHICK], 0, 7, 92, 87); c.restore(); }
    }
    c.restore();
    if (t > 2 && !quiet) for (const p of paper) { const y = (t - 2) * p.v - p.d * 0.4 - 60; if (y < -40 || y > H) continue; c.save(); c.translate(p.x + Math.sin(t * 3 + p.d) * 34, y); c.rotate(t * 4 + p.d); c.scale(1, Math.cos(t * 7 + p.d)); c.fillStyle = p.color; c.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2); c.restore(); }
    if (t > 6.3) letters('ONE OF THESE BOXES IS YOU.', 800, 880, 62, { t: t - 6.3, tilt: 0 });
    if (t < 0.12) wash(`rgba(255,255,255,${1 - t / 0.12})`);
    if (t > 2 && t < 2.2) wash(`rgba(255,255,255,${1 - (t - 2) * 5})`);
  }

  const SCENES = [[0, outside], [6, inside], [12, thefts], [18, alone], [25.05, statues], [26, chase], [35, leap], [36, title]];

  return {
    /** Paints the film at a given second. */
    paint(t) {
      now = t;
      const k = Math.min(devicePixelRatio, 2400 / canvas.clientWidth || 1) * pace.quality;
      const w = Math.round(canvas.clientWidth * k);
      const h = Math.round(canvas.clientHeight * k);
      if (!w) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      c.setTransform(w / W, 0, 0, h / H, 0, 0);
      c.globalAlpha = 1;
      const [from, act] = SCENES.findLast(([s]) => t >= s) ?? SCENES[0];
      c.save();
      act(t - from);
      c.restore();
      if (t < 35) c.drawImage(vignette, 0, 0, W, H);
      const bars = 76 * (t < 35 ? 1 : 1 - smooth((t - 35) / 0.5)); // cinema, until everybody jumps
      c.fillStyle = '#000';
      if (bars > 0) { c.fillRect(0, 0, W, bars); c.fillRect(0, H - bars, W, bars); }
      subtitle('Every night, my warehouse goes dark.', t - 0.9, 3.1);
      subtitle('Every night, somebody steals the snacks.', t - 8.1, 3.2);
      subtitle('But tonight, one box says no.', t - 18.9, 2.8);
      if (t > 5.75 && t < 6) wash(`rgba(3,16,14,${(t - 5.75) * 4})`);
      if (t < 0.7) wash(`rgba(0,0,0,${1 - t / 0.7})`);
      if (t > LENGTH - 0.35) wash(`rgba(4,14,12,${clamp((t - LENGTH + 0.35) / 0.35)})`);
    },
  };
}
