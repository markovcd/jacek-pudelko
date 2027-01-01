import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, MAX, MIN, POINTS, cleanName } from '../src/game.js';
import { FIELD, GRACE, ORDERS, STATIONS, World } from '../src/world.js';

function run(game, until, limit = 3000) {
  for (let t = 0; t < limit; t += 0.05) {
    if (until()) return t;
    game.tick(0.05);
  }
  throw new Error(`Still in ${game.phase.name} after ${limit} s`);
}
function seat(game, n) {
  return Array.from({ length: n }, (_, i) => {
    const { player } = game.add(`P${i}`);
    game.setOnline(player, true);
    return player;
  });
}
const clean = (v) => assert.ok(!/undefined|NaN/.test(JSON.stringify(v)), JSON.stringify(v));

for (let n = MIN; n <= MAX; n++) test(`a whole game with ${n} robots`, () => {
  const seen = new Set();
  const inspectors = [];
  const game = new Game((event, d) => { if (event === 'phase') seen.add(d); });
  for (let i = 0; i < n; i++) assert.ok(game.addRobot().player);
  assert.equal(game.start(), true);
  const length = run(game, () => {
    if (game.phase.name === 'card' && game.inspector && inspectors.at(-1) !== game.inspector.id) inspectors.push(game.inspector.id);
    clean(game.screenView());
    clean(game.frame());
    for (const p of game.players) { clean(game.phoneView(p)); clean(game.whereabouts(p)); }
    return game.phase.name === 'podium';
  });
  assert.equal(new Set(inspectors).size, n, 'everyone inspects exactly once');
  assert.equal(inspectors.length, n);
  for (const s of ['rules', 'card', 'hide', 'play', 'reveal', 'board', 'final', 'awards', 'podium']) assert.ok(seen.has(s), s);
  assert.ok(length < 20 * 60, `${length} s is too long`);
  assert.ok(game.players.some((p) => p.snacks > 0) && game.players.some((p) => p.score > 0));
  run(game, () => game.phase.name === 'lobby');
  assert.equal(game.start(), true, 'can be played again');
});

test('five are needed and eight is the limit', () => {
  const game = new Game();
  seat(game, 4);
  assert.equal(game.start(), false);
  seat(game, 4);
  assert.match(game.add('Nine').error, /taken/);
  assert.equal(new Set(game.players.map((p) => p.animal)).size, 8);
  assert.equal(new Set(game.players.map((p) => p.name)).size, 8);
});

test('a person takes the place of a robot when the room is full', () => {
  const game = new Game();
  for (let i = 0; i < 8; i++) game.addRobot();
  assert.ok(game.add('Ania').player);
  assert.equal(game.players.length, 8);
});

test('the game starts by itself once everyone is ready', () => {
  const game = new Game();
  const people = seat(game, 5);
  for (const p of people.slice(1)) game.input(p, { t: 'ready' });
  run(game, () => game.world.time > 8);
  assert.equal(game.phase.name, 'lobby');
  game.input(people[0], { t: 'ready' });
  run(game, () => game.phase.name === 'rules', 7);
});

function toPlay(n = 5) {
  const events = [];
  const game = new Game((event, d) => events.push([event, d]));
  const people = seat(game, n);
  game.start();
  game.skip();
  run(game, () => game.phase.name === 'play');
  return { game, people, events, thieves: people.filter((p) => p !== game.inspector) };
}

test('phones steer: walking moves the box, standing at the shelf steals', () => {
  const { game, thieves: [p] } = toPlay();
  game.orderIn = 999;
  Object.assign(p.box, { x: 800, y: 540, heading: 0 });
  game.input(p, { t: 'move', a: 0 });
  for (let i = 0; i < 20; i++) game.tick(0.05);
  assert.ok(p.box.x > 920 && p.box.moving, `x is ${p.box.x}`);
  const s = STATIONS[p.snack];
  Object.assign(p.box, { x: s.x, y: s.y });
  for (let i = 0; i < 40; i++) game.tick(0.05);
  assert.equal(p.snacks, 0, 'not while walking');
  game.input(p, { t: 'move', a: null });
  const again = STATIONS[p.snack];
  Object.assign(p.box, { x: again.x, y: again.y });
  for (let i = 0; i < 27; i++) game.tick(0.05);
  assert.equal(p.snacks, 1);
  assert.equal(p.score, POINTS.snack);
  assert.notEqual(STATIONS[p.snack], again);
});

test('the inspector catches thieves, wastes blades, and is fooled by bait', () => {
  const { game, thieves } = toPlay();
  game.orderIn = 999;
  const cutAt = (box) => {
    for (const b of game.world.boxes) if (b !== box && Math.hypot(b.x - box.x, b.y - box.y) < 90) b.y = b.y > 540 ? FIELD.y0 : FIELD.y1;
    game.cursor = { x: box.x, y: box.y - 26 };
    game.jam = 0;
    game.input(game.inspector, { t: 'open' });
    assert.ok(box.open);
  };
  const scans = game.scans;
  cutAt(game.world.closed.find((b) => !b.pilot));
  assert.equal(game.scans, scans - 1);
  assert.equal(game.inspector.score, 0);
  const [p] = thieves;
  cutAt(p.box);
  assert.equal(game.inspector.score, POINTS.catch);
  assert.equal(p.role, 'bait');
  assert.equal(game.screenView().players.find((q) => q.id === p.id).status, 'caught');
  run(game, () => p.box, 5);
  cutAt(p.box);
  assert.equal(p.score, POINTS.bait);
  for (const q of thieves.slice(1)) cutAt(q.box);
  assert.equal(game.inspector.score, 4 * POINTS.catch + POINTS.clean);
  run(game, () => game.phase.name === 'reveal', 5);
});

test('only the inspector can aim and cut', () => {
  const { game, thieves: [p] } = toPlay();
  const before = { ...game.cursor };
  game.input(p, { t: 'aim', x: 100, y: 0 });
  game.input(p, { t: 'open' });
  assert.deepEqual(game.cursor, before);
  game.input(game.inspector, { t: 'aim', x: 100, y: 0 });
  assert.equal(game.cursor.x, before.x + 100);
  for (const bad of [{ t: 'aim', x: 'a' }, { t: 'aim' }, { t: 'move', a: 'x' }, { t: 'nope' }, {}]) game.input(game.inspector, bad);
  clean(game.frame());
});

test('Jacek notices broken orders', () => {
  for (const type of Object.keys(ORDERS)) {
    const world = new World(30, { disobey: 0 });
    const rebel = world.boxes[0];
    rebel.pilot = { input: () => (type === 'freeze' ? 0 : null) };
    if (ORDERS[type].zone) rebel.x = type === 'left' ? FIELD.x1 : FIELD.x0;
    world.shout(type);
    const caught = new Set();
    while (world.order.left > 0) { world.step(0.05); for (const b of world.closed) if (world.breaking(b)) caught.add(b.id); }
    assert.ok(caught.has(0), `${type}: the rebel is seen`);
    assert.ok(caught.size <= 3, `${type}: ${caught.size} caught, so honest boxes cannot keep up`);
  }
  assert.ok(GRACE > 1);
});

test('an honest box can always reach its zone in time', () => {
  for (const type of ['left', 'right', 'middle']) {
    const [x0, x1] = ORDERS[type].zone;
    const far = Math.max(x0 - FIELD.x0, FIELD.x1 - x1);
    assert.ok(far / 150 + 0.9 < ORDERS[type].time, type);
  }
});

test('a sleeping phone hands its box over, and a lost inspector ends the round', () => {
  const { game, thieves: [p] } = toPlay();
  game.setOnline(p, false);
  const from = { x: p.box.x, y: p.box.y };
  for (let i = 0; i < 200; i++) game.tick(0.05);
  assert.ok(Math.hypot(p.box.x - from.x, p.box.y - from.y) > 1);
  game.setOnline(game.inspector, false);
  run(game, () => game.phase.name === 'reveal', 12);
});

test('the big screen is never told who is in which box', () => {
  const { game, people, events } = toPlay(6);
  run(game, () => { assert.ok(!('box' in game.screenView().players[0])); return game.phase.name === 'reveal'; });
  const before = events.slice(0, events.findIndex(([e]) => e === 'reveal'));
  for (const [e, d] of before) if (e !== 'line' && e !== 'open') assert.ok(!people.some((p) => JSON.stringify(d ?? '').includes(p.id)), e);
  assert.equal(game.frame().b[0].length, 5);
});

test('names are cleaned', () => {
  assert.equal(cleanName('  <b>Łucja\n\u0007  Żak '), 'bŁucja Żak');
  assert.equal(cleanName({}).length <= 12, true);
  assert.equal(cleanName(null), '');
});

test('an order from the lobby does not hang over the game', () => {
  const g = new Game();
  const seen = [];
  const emit = g.emit;
  g.emit = (name, data) => { if (name === 'order') seen.push(data); return emit?.call(g, name, data); };
  for (let i = 0; i < 5; i++) g.addRobot();
  g.world.shout('freeze');
  assert.ok(g.start());
  assert.equal(g.world.order, null);
  assert.equal(seen.at(-1), null);
  assert.equal(seen.length > 0, true);
});

test('orders never come in a rush', () => {
  const log = [];
  let now = 0;
  let game = null;
  game = new Game((event, d) => { if (!game) return; if (event === 'order') log.push({ now, what: d ? 'order' : 'over', phase: game.phase.name }); });
  for (let i = 0; i < 6; i++) game.addRobot();
  game.start();
  run({ get phase() { return game.phase; }, tick(dt) { now += dt; game.tick(dt); } }, () => game.phase.name === 'podium');
  const play = log.filter((e) => ['play', 'final'].includes(e.phase));
  let orders = 0;
  play.forEach((e, i) => {
    if (e.what !== 'order') return;
    orders++;
    const over = play.slice(0, i).findLast((x) => x.what === 'over');
    if (over) assert.ok(e.now - over.now >= 5.9, `only ${e.now - over.now} s since the last order`);
  });
  assert.ok(orders >= 12, `${orders} orders`);
});
