import { DWELL, GRACE, ORDERS, STATIONS, World } from './world.js';
import { FINAL_TWIST, OPPOSITE, TWISTS, planTwists } from './twists.js';
import { inspectorLine, say, winnerLine, LINES } from './lines.js';

export const MIN = 5;
export const MAX = 8;
export const POINTS = { snack: 100, catch: 200, clean: 200, bait: 150, escape: 100, rushSnack: 200, finalSnack: 200, survive: 300 };
const fine = (v) => Math.round(v * 10) / 10;
const ROUND = 70;
const FINAL = 75;
/** Silence after Jacek has finished, before anything new happens. */
const BREATH = 0.9;
const AIM = 72;
const ROBOT_NAMES = ['Robo Ryszard', 'Robo Basia', 'Robo Kevin', 'Robo Halina', 'Robo Steve', 'Robo Grażyna', 'Robo Bob', 'Robo Wanda'];

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const cleanName = (raw) => String(raw ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();

/**
 * The whole game, moved forward only by `tick(dt)`. `emit(event, data)` goes to the big
 * screen; phones read `phoneView(player)` whenever `version` changes.
 */
export class Game {
  constructor(emit = () => {}, { speaksNames = true } = {}) {
    this.emit = emit;
    this.speaksNames = speaksNames; // otherwise Jacek says his lines without them
    this.players = [];
    this.version = 0;
    this.lineId = 0;
    this.acked = 0;
    this.screens = 0;
    this.say(say('welcome'));
    this.twist = null;
    this.plan = [];
    this.lobby();
  }

  // ---------- people ----------

  add(rawName, robot = false) {
    const name = cleanName(rawName);
    if (!name) return { error: 'Write a name first.' };
    if (this.players.length >= MAX) {
      const spare = this.players.find((p) => p.robot) ?? this.players.find((p) => !p.online);
      if (robot || !spare || this.phase.name !== 'lobby') return { error: 'All eight boxes are taken.' };
      this.remove(spare.id);
    }
    const taken = new Set(this.players.map((p) => p.name.toLowerCase()));
    let unique = name;
    for (let i = 2; taken.has(unique.toLowerCase()); i++) unique = `${name.slice(0, 10)} ${i}`;
    const used = new Set(this.players.map((p) => p.animal));
    const player = {
      id: crypto.randomUUID().slice(0, 8), token: crypto.randomUUID(), name: unique, robot, online: robot, ready: robot,
      animal: shuffle([0, 1, 2, 3, 4, 5, 6, 7]).find((a) => !used.has(a)),
      ...fresh(),
    };
    player.pilot = {
      player,
      // Robots, and people whose phone has gone to sleep, leave the steering to the box.
      input: () => (player.robot || !player.online ? undefined : player.angle),
      errand: () => (player.role === 'thief' && player.snack !== null ? STATIONS[player.snack] : null),
      disobey: 0.05,
    };
    this.players.push(player);
    if (this.queue) this.queue.push(player);
    this.changed();
    return { player };
  }

  addRobot() {
    const used = new Set(this.players.map((p) => p.name));
    const name = ROBOT_NAMES.find((n) => !used.has(n.slice(0, 12).trim()));
    return this.add(name, true);
  }

  remove(id) {
    if (this.phase.name !== 'lobby') return;
    this.players = this.players.filter((p) => p.id !== id);
    this.changed();
  }

  setOnline(player, online) {
    player.online = online;
    player.angle = null;
    if (!online) player.ready = false;
    this.changed();
  }

  byToken(token) {
    return this.players.find((p) => p.token === token && !p.robot);
  }

  get active() {
    return this.players.filter((p) => p.online);
  }

  // ---------- input ----------

  input(player, m) {
    if (m.t === 'ready' && this.phase.name === 'lobby') {
      player.ready = !player.ready;
      this.changed();
    } else if (m.t === 'move') {
      player.angle = Number.isFinite(m.a) ? m.a : null;
    } else if (m.t === 'hop') {
      if (this.playing && player.box && this.world.hop(player.box)) this.emit('sound', 'hop');
    } else if (m.t === 'aim' && this.phase.name === 'play' && player === this.inspector) {
      if (Number.isFinite(m.x) && Number.isFinite(m.y)) this.aim(m.x, m.y);
    } else if (m.t === 'open' && player === this.inspector) {
      this.cut();
    }
  }

  aim(dx, dy) {
    this.cursor.x = clamp(this.cursor.x + clamp(dx, -600, 600), 20, 1580);
    this.cursor.y = clamp(this.cursor.y + clamp(dy, -600, 600), 190, 860);
  }

  start() {
    if (this.phase.name !== 'lobby' || this.active.length < MIN) return false;
    this.players = this.active;
    for (const p of this.players) Object.assign(p, fresh());
    this.queue = shuffle(this.players);
    this.round = 0;
    this.plan = planTwists(this.queue.length);
    if (this.world.order) this.world.relax();
    this.emit('order', null);
    this.enter('rules', { step: 0 });
    return true;
  }

  stop() {
    if (this.phase.name !== 'lobby') {
      this.say(say('again'));
      this.lobby();
    }
  }

  skip() {
    if (this.phase.name === 'rules') this.nextRound();
  }

  ack(id) {
    if (Number.isInteger(id) && id <= this.lineId) this.acked = Math.max(this.acked, id);
  }

  // ---------- phases ----------

  get playing() {
    return this.phase.name === 'play' || this.phase.name === 'final';
  }

  changed() {
    this.version++;
  }

  /** `shout` is for orders, which come through the megaphone. */
  say(text, shout = false) {
    this.line = { id: ++this.lineId, text, shout, ms: 700 + text.split(/\s+/).length * 360 };
    this.lineAge = 0;
    this.silence = 0;
    this.emit('line', this.line);
  }

  /** A comment, which must not drown out an order that is still being shouted. */
  remark(text) {
    if (!this.line.shout || this.spoken) this.say(text);
  }

  get spoken() {
    const s = this.line.ms / 1000;
    return this.acked >= this.line.id || this.lineAge > (this.screens ? s * 1.7 + 3 : s);
  }

  enter(name, data = {}) {
    this.phase = { name, age: 0, ...data };
    this.changed();
    if (name === 'rules') this.say(LINES.rules[data.step]);
    this.emit('phase', name);
  }

  lobby() {
    this.queue = null;
    this.twist = null;
    this.hot = null;
    this.inspector = null;
    this.countdown = null;
    for (const p of this.players) { p.ready = p.robot; p.box = null; p.role = null; }
    this.newWorld(24);
    this.orderIn = 14;
    this.enter('lobby');
  }

  newWorld(count, options) {
    this.world = new World(count, options);
    for (const p of this.players) { p.box = null; p.angle = null; p.dwell = 0; }
    this.emit('order', null);
    this.emit('world', null);
  }

  nextRound() {
    while (this.queue.length && !this.queue[0].online) this.queue.shift();
    for (const p of this.players) { p.gain = 0; p.role = null; }
    if (!this.queue.length || this.active.length < 3) return this.beginFinal();
    this.round++;
    this.twist = this.plan[this.round - 1] ?? null;
    this.inspector = this.queue.shift();
    const thieves = this.active.filter((p) => p !== this.inspector);
    this.scans = thieves.length + 2;
    this.inspector.role = 'inspector';
    for (const p of thieves) p.role = 'thief';
    this.say(this.speaksNames ? inspectorLine(this.inspector.name) : say('inspector'));
    this.enter('card');
  }

  beginFinal() {
    this.inspector = null;
    this.twist = FINAL_TWIST;
    for (const p of this.active) p.role = 'thief';
    this.say(say('finale'));
    this.enter('card', { final: true });
  }

  hide(final) {
    const thieves = this.active.filter((p) => p.role === 'thief');
    this.newWorld(22 + thieves.length, { slippery: this.twist === 'ice', ...(final && { disobey: 0.03 }) });
    this.hot = null;
    for (const p of thieves) {
      p.box = this.world.board(p.pilot);
      p.snack = Math.floor(Math.random() * STATIONS.length);
    }
    if (this.twist === 'rush') this.deliver();
    this.moveIn = rand(11, 15);
    this.cursor = { x: 800, y: 540 };
    this.robotPlan = null;
    this.say(say('ready'));
    this.enter('hide', { final });
  }

  /** Late delivery: the only snack is somewhere else now, and everybody is told where. */
  deliver() {
    this.hot = pick(STATIONS.map((_, i) => i).filter((i) => i !== this.hot));
    this.hotFor = 20;
    this.world.favourite = this.hot;
    for (const p of this.players) if (p.role === 'thief') { p.snack = this.hot; p.dwell = 0; }
  }

  /** Moving day: every hidden player continues in another box. */
  shuffleBoxes() {
    for (const p of this.players) {
      if (!p.box) continue;
      const old = p.box;
      p.box = this.world.board(p.pilot) ?? old;
      if (p.box !== old) old.pilot = null;
      p.dwell = 0;
      p.buzz = 'moved';
    }
    this.emit('shuffle', null);
  }

  /** What a twist does while a shift is going on. */
  twistTick(dt) {
    if (this.twist === 'rush' && (this.hotFor -= dt) <= 0) { this.deliver(); this.changed(); }
    if (this.twist === 'moving' && !this.world.order && !this.ending && (this.moveIn -= dt) <= 0) { this.moveIn = rand(11, 15); this.shuffleBoxes(); }
  }

  play(final) {
    this.clock = final ? FINAL : ROUND;
    this.orderIn = final ? 9 : 13;
    this.orderCount = 0;
    this.jam = 0;
    this.snacks = 0;
    this.away = 0;
    this.ending = null;
    this.say(say('go'));
    this.enter(final ? 'final' : 'play');
  }

  /** Opens all remaining boxes to show who was where. */
  reveal(line) {
    const final = this.phase.name === 'final';
    const hiding = this.players.filter((p) => p.box && p.role === 'thief');
    for (const p of hiding) this.award(p, final ? POINTS.survive : POINTS.escape);
    this.world.order = null;
    this.emit('order', null);
    this.emit('reveal', this.players.filter((p) => p.box).map((p) => ({ box: p.box.id, id: p.id, role: p.role })));
    this.say(line);
    this.enter('reveal', { final });
  }

  award(p, points) {
    p.score += points;
    p.gain += points;
  }

  // ---------- rounds ----------

  /** The inspector uses the box cutter. */
  cut() {
    if (this.phase.name !== 'play' || this.jam > 0 || this.scans <= 0 || this.ending) return;
    const box = this.world.nearest(this.cursor, AIM);
    if (!box) return;
    this.scans--;
    this.jam = 1.6;
    const p = box.pilot?.player;
    if (!p) {
      this.openBox(box, 'empty');
      this.remark(say('empty'));
    } else if (p.role === 'bait') {
      this.openBox(box, 'bait', p);
      this.award(p, POINTS.bait);
      p.baits++;
      p.boardIn = 2;
      this.remark(say('bait'));
    } else {
      this.openBox(box, 'caught', p);
      this.award(this.inspector, POINTS.catch);
      this.inspector.catches++;
      p.role = 'bait';
      p.boardIn = 2.5;
      const left = this.players.some((q) => q.role === 'thief');
      if (left) this.remark(say('caught'));
      else {
        this.award(this.inspector, POINTS.clean);
        this.ending = { in: 1.8, line: say('allCaught') };
      }
    }
    if (this.scans === 0 && !this.ending) this.ending = { in: 2.5, line: say('noScans') };
    this.changed();
  }

  openBox(box, kind, player = null) {
    box.open = true;
    box.pilot = null;
    if (player) { player.box = null; player.buzz = kind; }
    this.emit('open', { box: box.id, x: Math.round(box.x), y: Math.round(box.y), kind, id: player?.id ?? null });
  }

  grab(dt) {
    const final = this.phase.name === 'final';
    for (const p of this.players) {
      if (p.role !== 'thief' || !p.box) continue;
      const there = this.world.still(p.box) && this.world.station(p.box) === p.snack;
      p.dwell = there ? p.dwell + dt : 0;
      if (p.dwell < DWELL) continue;
      const rush = this.twist === 'rush';
      this.award(p, final ? POINTS.finalSnack : rush ? POINTS.rushSnack : POINTS.snack);
      p.snacks++;
      this.snacks++;
      p.dwell = 0;
      const taken = p.snack;
      if (rush) this.deliver(); // first come, first served
      else p.snack = pick(STATIONS.map((_, i) => i).filter((i) => i !== taken));
      p.buzz = 'snack';
      // Everyone sees which shelf was robbed, but not by whom.
      this.emit('snack', taken);
      this.changed();
    }
  }

  orders(dt, { every, first }) {
    const { order } = this.world;
    if (order) {
      if (this.phase.name === 'final') this.punish();
      if (order.left <= 0) {
        if (order.trap) this.emit('trap', null);
        this.world.relax();
        this.orderIn = rand(...every);
        this.emit('order', null);
        this.changed();
      }
      return;
    }
    this.orderIn -= dt;
    // One thing at a time: an order waits until Jacek has finished what he was saying.
    // And no new order in the last moments, because there would be no time to follow it.
    if (this.orderIn > 0 || this.silence < BREATH || (this.playing && this.clock < 11)) return;
    const twist = this.playing ? this.twist : null;
    const options = Object.keys(ORDERS).filter((o) => o !== this.lastOrder && (twist !== 'opposite' || OPPOSITE[o]));
    // The first order of a night is never a trap, and the second one always is. Mostly it is the kind that shows.
    const trap = twist === 'says' && (this.orderCount === 1 || (this.orderCount > 1 && Math.random() < 0.5));
    const type = first && this.orderCount === 0 ? 'freeze' : trap && Math.random() < 0.5 ? 'hop' : pick(options);
    this.lastOrder = type;
    this.orderCount++;
    this.world.shout(twist === 'opposite' ? OPPOSITE[type] : type, { trap });
    this.say(say(twist === 'says' && !trap ? `says_${type}` : type), true);
    // On opposite night the floor is not marked, because that would give the answer away.
    this.emit('order', { type, text: this.line.text, zone: twist === 'opposite' ? null : ORDERS[type].zone ?? null, time: this.world.order.left, grace: GRACE });
    this.changed();
  }

  /** In the last shift Jacek removes every box that breaks an order, animal or not. */
  punish() {
    let someone = false;
    for (const box of this.world.closed) {
      if (!this.world.breaking(box)) continue;
      const p = box.pilot?.player;
      this.openBox(box, p ? 'caught' : 'empty', p);
      if (p) { p.role = 'out'; someone = true; }
    }
    if (someone) { this.remark(say('jacekCaught')); this.changed(); }
  }

  board(dt) {
    for (const p of this.players) {
      if (p.role !== 'bait' || p.box) continue;
      p.boardIn -= dt;
      if (p.boardIn <= 0) {
        p.box = this.world.board(p.pilot);
        p.boardIn = 1;
        this.changed();
      }
    }
  }

  robotInspector(dt) {
    if (this.inspector.online && !this.inspector.robot) return;
    if (!this.inspector.robot) { this.away += dt; return; }
    this.robotPlan ??= { wait: rand(4, 8), box: null };
    const plan = this.robotPlan;
    if (plan.wait > 0) { plan.wait -= dt; return; }
    const thieves = this.world.closed.filter((b) => b.pilot);
    if (!plan.box || plan.box.open) plan.box = Math.random() < 0.45 && thieves.length ? pick(thieves) : pick(this.world.closed);
    const dx = plan.box.x - this.cursor.x;
    const dy = plan.box.y - 26 - this.cursor.y;
    const d = Math.hypot(dx, dy);
    if (d > 18) {
      const step = Math.min(d, 420 * dt) / d;
      this.aim(dx * step, dy * step);
    } else {
      this.cut();
      this.robotPlan = { wait: rand(3, 7), box: null };
    }
  }

  // ---------- time ----------

  tick(dt) {
    const { phase } = this;
    phase.age += dt;
    this.lineAge += dt;
    this.silence = this.spoken ? this.silence + dt : 0;
    const after = (min, next) => { if (phase.age >= min && this.silence >= BREATH) next(); };

    if (phase.name === 'lobby') {
      this.world.step(dt);
      this.orders(dt, { every: [14, 20] });
      const here = this.active;
      const all = here.length >= MIN && here.every((p) => p.ready) && here.some((p) => !p.robot);
      if (!all) {
        if (this.countdown !== null) { this.countdown = null; this.changed(); }
      } else {
        const before = this.countdown;
        this.countdown = (this.countdown ?? 5) - dt;
        if (before === null) this.changed();
        if (this.countdown <= 0) this.start();
      }
    } else if (phase.name === 'rules') {
      this.world.step(dt);
      after(4.5, () => (phase.step < LINES.rules.length - 1 ? this.enter('rules', { step: phase.step + 1 }) : this.nextRound()));
    } else if (phase.name === 'card') {
      after(5, () => {
        if (!this.twist) return this.hide(false);
        this.say(say(phase.final ? 'twist_final' : `twist_${this.twist}`));
        this.enter('twist', { final: phase.final });
      });
    } else if (phase.name === 'twist') {
      after(5.5, () => this.hide(phase.final));
    } else if (phase.name === 'hide') {
      // The lights are off: the boxes are already shuffled, and everyone can find themselves on the phone.
      after(6, () => this.play(phase.final));
    } else if (phase.name === 'play') {
      this.world.step(dt);
      this.jam = Math.max(0, this.jam - dt);
      this.twistTick(dt);
      this.grab(dt);
      this.board(dt);
      this.orders(dt, { every: [10, 14], first: this.round === 1 });
      if (!this.ending) this.robotInspector(dt);
      this.clock -= dt;
      if (this.ending) {
        this.ending.in -= dt;
        if (this.ending.in <= 0) this.reveal(this.ending.line);
      } else if (this.clock <= 0 || this.away > 8) this.reveal(say('time'));
    } else if (phase.name === 'final') {
      this.world.step(dt);
      this.grab(dt);
      this.orders(dt, { every: [6, 8] });
      this.clock -= dt;
      const left = this.players.some((p) => p.role === 'thief' && p.online);
      if (this.clock <= 0 || !left) this.reveal(say('finalEnd'));
    } else if (phase.name === 'reveal') {
      after(7, () => this.enter('board', { final: phase.final }));
    } else if (phase.name === 'board') {
      after(8.5, () => {
        if (!phase.final) return this.nextRound();
        this.say(say('awards'));
        this.enter('awards', { list: this.awards() });
      });
    } else if (phase.name === 'awards') {
      after(9, () => {
        const best = Math.max(...this.players.map((p) => p.score));
        const winners = this.players.filter((p) => p.score === best).map((p) => p.name);
        this.say(this.speaksNames ? winnerLine(winners) : say(winners.length === 1 ? 'winner' : 'tie'));
        this.enter('podium');
      });
    } else if (phase.name === 'podium') {
      after(13, () => { this.say(say('again')); this.lobby(); });
    }
  }

  awards() {
    const top = (key, title, unit) => {
      const best = Math.max(...this.players.map((p) => p[key]));
      if (best < 1) return null;
      const ids = this.players.filter((p) => p[key] === best).map((p) => p.id);
      return { title, ids, text: `${best} ${best === 1 ? unit[0] : unit[1]}` };
    };
    return [
      top('snacks', 'Stickiest paws', ['snack', 'snacks']),
      top('catches', 'Sharpest blade', ['catch', 'catches']),
      top('baits', 'Most convincing idiot', ['time as bait', 'times as bait']),
    ].filter(Boolean);
  }

  // ---------- views ----------

  ranking() {
    return [...this.players].sort((a, b) => b.score - a.score)
      .map((p) => ({ id: p.id, score: p.score, gain: p.gain, place: 1 + this.players.filter((q) => q.score > p.score).length }));
  }

  /** What the big screen may know. It never says which box belongs to whom. */
  screenView() {
    const { name, step, final, list } = this.phase;
    return {
      phase: name, step: step ?? null, final: Boolean(final) || name === 'final', round: this.round ?? 0, awards: list ?? null,
      rounds: this.queue ? this.round + this.queue.filter((p) => p.online).length : 0,
      twist: this.tonight(), hot: this.playing ? this.hot ?? null : null,
      countdown: this.countdown === null ? null : Math.ceil(this.countdown), min: MIN, max: MAX,
      inspector: this.inspector?.id ?? null, scans: this.scans ?? 0, snacks: this.snacks ?? 0,
      ranking: ['board', 'podium', 'awards'].includes(name) ? this.ranking() : null,
      players: this.players.map((p) => ({
        id: p.id, name: p.name, animal: p.animal, robot: p.robot, online: p.online, ready: p.ready,
        status: p.role === 'bait' || p.role === 'out' ? 'caught' : p.role,
      })),
    };
  }

  /** The twist of this shift, in words, from the moment it is announced. */
  tonight() {
    if (!this.twist || !['twist', 'hide', 'play', 'final', 'reveal'].includes(this.phase.name)) return null;
    return { id: this.twist, ...TWISTS[this.twist] };
  }

  /** Positions, sixty times a second: [id, x, y, moving, hop]. */
  frame() {
    const aiming = this.phase.name === 'play';
    return {
      b: ['hide', 'card', 'twist'].includes(this.phase.name) ? []
        : this.world.closed.map((b) => [b.id, fine(b.x), fine(b.y), b.moving ? 1 : 0, Math.round((b.hop / 0.55) * 100)]),
      c: aiming ? [fine(this.cursor.x), fine(this.cursor.y), this.world.nearest(this.cursor, AIM)?.id ?? -1, this.jam > 0 ? 1 : 0] : null,
      t: this.playing ? Math.max(0, Math.ceil(this.clock)) : null,
    };
  }

  phoneView(p) {
    const row = this.phase.name === 'podium' || this.phase.name === 'board' ? this.ranking().find((r) => r.id === p.id) : null;
    const o = this.world.order;
    return {
      me: { id: p.id, name: p.name, animal: p.animal, score: p.score, ready: p.ready },
      phase: this.phase.name, final: this.screenView().final, role: p.role, boxed: Boolean(p.box),
      inspector: this.inspector?.name ?? null, scans: this.scans ?? 0, snack: p.snack, gain: p.gain,
      twist: this.tonight(),
      // Only the first shift explains orders on the phone. After that, people have to listen to Jacek.
      order: !this.playing || !o ? null : this.round === 1 && !this.twist ? { type: o.type, text: this.orderText(o.type) } : { type: null, text: 'ORDER!' },
      online: this.active.length, ready: this.active.filter((q) => q.ready).length, min: MIN, countdown: this.countdown !== null,
      place: row?.place ?? null, of: this.players.length,
    };
  }

  orderText(type) {
    return { freeze: 'FREEZE!', hop: 'HOP!', left: 'GO LEFT!', right: 'GO RIGHT!', middle: 'TO THE MIDDLE!' }[type];
  }

  /** The private part of a phone's picture: where its own box is. */
  whereabouts(p) {
    const box = this.twist === 'blind' ? null : p.box;
    return {
      x: box ? fine(box.x) : null, y: box ? fine(box.y) : null,
      d: p.dwell > 0 ? Math.min(1, p.dwell / DWELL) : 0, t: this.playing ? Math.max(0, Math.ceil(this.clock)) : null,
      j: p === this.inspector && this.jam > 0 ? 1 : 0,
    };
  }
}

const fresh = () => ({
  score: 0, gain: 0, snacks: 0, catches: 0, baits: 0, role: null, box: null, angle: null, snack: null, dwell: 0, boardIn: 0, buzz: null,
});
