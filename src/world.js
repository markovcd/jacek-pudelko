// The warehouse: every box, who steers it, and what Jacek has just shouted.
export const FIELD = { x0: 60, x1: 1540, y0: 250, y1: 850 };
export const SPEED = 170;
/** Boxes are at full speed, and stop again, within a tenth of a second. */
const PUSH = SPEED / 0.1;
const TURN = 16;
export const REACH = 88;
export const DWELL = 1.2;
const HOP = 0.55;
const DISOBEY = 0.06;

export const STATIONS = [
  { name: 'Pickles', icon: '🥒', x: 250, y: 340 }, { name: 'Cheese', icon: '🧀', x: 800, y: 320 },
  { name: 'Donuts', icon: '🍩', x: 1350, y: 340 }, { name: 'Bananas', icon: '🍌', x: 250, y: 750 },
  { name: 'Pretzels', icon: '🥨', x: 800, y: 770 }, { name: 'Pizza', icon: '🍕', x: 1350, y: 750 },
];

/** How long each order lasts, in seconds, and the floor area it sends boxes to. */
export const ORDERS = {
  freeze: { time: 5.5 },
  hop: { time: 4.8 },
  left: { time: 10.5, zone: [FIELD.x0 - 60, 540] },
  right: { time: 10.5, zone: [1060, FIELD.x1 + 60] },
  middle: { time: 9, zone: [530, 1070] },
};
/** Time everybody gets to notice an order before Jacek expects it to be followed. */
export const GRACE = 2.4;

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inZone = (p, zone) => p.x >= zone[0] && p.x <= zone[1];

export class World {
  constructor(count, { disobey = DISOBEY, slippery = false } = {}) {
    this.time = 0;
    this.disobey = disobey;
    this.push = slippery ? SPEED / 0.9 : PUSH;
    this.slippery = slippery;
    /** The station that draws a crowd, if there is one. */
    this.favourite = null;
    this.order = null;
    this.boxes = Array.from({ length: count }, (_, id) => ({
      id, x: rand(FIELD.x0, FIELD.x1), y: rand(FIELD.y0, FIELD.y1), heading: rand(0, 6.28),
      moving: false, v: 0, hop: 0, again: false, open: false, pilot: null, wobble: rand(0, 6.28),
      goal: null, wait: rand(0, 2.5), react: 0, obeys: true, hopped: false, fault: false,
    }));
  }

  get closed() {
    return this.boxes.filter((b) => !b.open);
  }

  /** `pilot` has `input()` returning an angle, null to stand still, or undefined to let the box think for itself. */
  board(pilot) {
    const free = this.closed.filter((b) => !b.pilot);
    if (!free.length) return null;
    const box = pick(free);
    box.pilot = pilot;
    return box;
  }

  hop(box) {
    // Pressed a little early? Then it hops again as soon as it lands.
    if (!box.open && box.hop > 0 && box.hop < 0.2) box.again = true;
    if (box.open || box.hop > 0) return false;
    box.hop = HOP;
    box.hopped = true;
    return true;
  }

  /** A trap is an order that nobody should follow. */
  shout(type, { trap = false } = {}) {
    this.order = { type, trap, left: trap ? 5 : ORDERS[type].time, age: 0 };
    for (const b of this.boxes) {
      b.react = rand(0.5, GRACE - 0.2);
      const fails = Math.random() < (b.pilot?.disobey ?? this.disobey);
      b.obeys = trap ? fails : !fails;
      b.hopped = false;
      b.fault = false;
    }
  }

  /** True when this box is visibly ignoring the current order. */
  breaking(box) {
    const o = this.order;
    if (!o) return false;
    if (o.trap) return o.type === 'hop' && o.age > 0.4 && box.hopped; // standing still, or walking left, may be a coincidence
    if (o.type === 'freeze') return o.age > GRACE && box.moving;
    if (o.left > 0) return false;
    if (o.type === 'hop') return !box.hopped;
    return !inZone(box, ORDERS[o.type].zone);
  }

  nearest(point, reach) {
    let best = null;
    for (const b of this.closed) {
      const d = Math.hypot(b.x - point.x, b.y - 26 - point.y);
      if (d <= reach && (!best || d < best.d)) best = { b, d };
    }
    return best?.b ?? null;
  }

  station(box) {
    return STATIONS.findIndex((s) => dist(s, box) <= REACH);
  }

  /** Where a box that steers itself wants to go: an angle, or null to stand still. */
  think(b, dt) {
    const o = this.order;
    const zone = o && ORDERS[o.type].zone;
    let listening = false;
    if (o && b.obeys) {
      b.react -= dt;
      listening = b.react <= 0;
    }
    if (listening && o.type === 'freeze') return null;
    if (listening && o.type === 'hop') {
      if (!b.hopped) this.hop(b);
      return null;
    }
    if (listening && zone && !inZone(b.goal ?? b, [zone[0] + 30, zone[1] - 30])) {
      b.goal = { x: rand(Math.max(FIELD.x0, zone[0] + 50), Math.min(FIELD.x1, zone[1] - 50)), y: rand(FIELD.y0, FIELD.y1) };
      b.wait = 0;
    }
    if (b.wait > 0) {
      b.wait -= dt;
      return null;
    }
    if (!b.goal) {
      const errand = b.pilot?.errand?.();
      const spot = errand ?? (this.favourite !== null && Math.random() < 0.45 ? STATIONS[this.favourite] : Math.random() < 0.65 ? pick(STATIONS) : { x: rand(FIELD.x0, FIELD.x1), y: rand(FIELD.y0, FIELD.y1) });
      const spread = errand ? 55 : 75;
      b.goal = { x: clamp(spot.x + rand(-spread, spread), FIELD.x0, FIELD.x1), y: clamp(spot.y + rand(-spread, spread) * 0.8, FIELD.y0, FIELD.y1) };
      if (listening && zone && !inZone(b.goal, zone)) b.goal = null;
      if (!b.goal) return null;
    }
    if (dist(b, b.goal) < 12) {
      b.goal = null;
      b.wait = b.pilot ? rand(DWELL + 0.1, DWELL + 1.2) : rand(0.7, 3.6);
      return null;
    }
    const straight = Math.atan2(b.goal.y - b.y, b.goal.x - b.x);
    return straight + Math.sin(this.time * 1.7 + b.wobble) * 0.3 * Math.min(1, dist(b, b.goal) / 150);
  }

  step(dt) {
    this.time += dt;
    const closed = this.closed;
    for (const b of closed) {
      b.hop = Math.max(0, b.hop - dt);
      if (b.again && !b.hop) { b.again = false; this.hop(b); }
      const input = b.pilot?.input();
      const wish = input === undefined ? this.think(b, dt) : input;
      b.moving = wish !== null;
      // Everyone turns, starts and stops in the same way, so steering style gives nobody away.
      if (this.slippery) { this.slide(b, wish, dt); continue; }
      if (b.moving) {
        const turn = Math.atan2(Math.sin(wish - b.heading), Math.cos(wish - b.heading));
        if (b.v === 0) b.heading = wish;
        else b.heading += clamp(turn, -TURN * dt, TURN * dt);
      }
      b.v = clamp(b.v + (b.moving ? PUSH : -PUSH) * dt, 0, SPEED);
      if (!b.v) continue;
      b.x = clamp(b.x + Math.cos(b.heading) * b.v * dt, FIELD.x0, FIELD.x1);
      b.y = clamp(b.y + Math.sin(b.heading) * b.v * dt, FIELD.y0, FIELD.y1);
    }
    if (this.order?.type !== 'freeze') this.spread(closed, dt);
    if (this.order) {
      this.order.age += dt;
      this.order.left -= dt;
    }
  }

  /** On a waxed floor, boxes keep going where they were going. */
  slide(b, wish, dt) {
    const want = b.moving ? { x: Math.cos(wish) * SPEED, y: Math.sin(wish) * SPEED } : { x: 0, y: 0 };
    const now = { x: Math.cos(b.heading) * b.v, y: Math.sin(b.heading) * b.v };
    const gap = Math.hypot(want.x - now.x, want.y - now.y);
    const k = gap ? Math.min(1, (this.push * dt) / gap) : 0;
    const x = now.x + (want.x - now.x) * k;
    const y = now.y + (want.y - now.y) * k;
    b.v = Math.hypot(x, y);
    if (b.v > 1) b.heading = Math.atan2(y, x);
    b.x = clamp(b.x + x * dt, FIELD.x0, FIELD.x1);
    b.y = clamp(b.y + y * dt, FIELD.y0, FIELD.y1);
    if ((b.x === FIELD.x0 || b.x === FIELD.x1 || b.y === FIELD.y0 || b.y === FIELD.y1) && !b.moving) b.v = 0;
  }

  /** True when this box stands still, and is not only sliding. */
  still(box) { return !box.moving && box.v < 15; }

  spread(boxes, dt) {
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const dx = b.x - a.x || 0.01;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 46) continue;
      const push = ((46 - d) * 3 * dt) / d;
      a.x = clamp(a.x - dx * push, FIELD.x0, FIELD.x1);
      b.x = clamp(b.x + dx * push, FIELD.x0, FIELD.x1);
      a.y = clamp(a.y - dy * push, FIELD.y0, FIELD.y1);
      b.y = clamp(b.y + dy * push, FIELD.y0, FIELD.y1);
    }
  }

  /** Lifts the order and lets everyone drift off again, a little unevenly. */
  relax() {
    this.order = null;
    for (const b of this.boxes) b.wait = Math.max(b.wait, rand(0, 1.2));
  }
}
