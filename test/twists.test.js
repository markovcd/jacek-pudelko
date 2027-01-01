import assert from 'node:assert/strict';
import test from 'node:test';
import { Game, POINTS } from '../src/game.js';
import { LINES } from '../src/lines.js';
import { OPPOSITE, TWISTS, planTwists } from '../src/twists.js';
import { ORDERS, STATIONS, World } from '../src/world.js';

/** A shift with a given twist, just begun. Everybody is a robot, and the events are kept. */
function shift(twist, players = 6) {
  const events = [];
  const game = new Game((event, d) => events.push({ event, d }));
  for (let i = 0; i < players; i++) game.addRobot();
  game.start();
  game.plan = [twist];
  const until = (name) => { for (let i = 0; i < 9000 && game.phase.name !== name; i++) game.tick(0.05); assert.equal(game.phase.name, name); };
  until('play');
  events.length = 0;
  return { game, events, until, run: (seconds) => { for (let t = 0; t < seconds; t += 0.05) game.tick(0.05); } };
}

test('every game begins plainly, and then no twist comes twice', () => {
  for (let shifts = 5; shifts <= 8; shifts++) for (let i = 0; i < 40; i++) {
    const plan = planTwists(shifts);
    assert.equal(plan.length, shifts);
    assert.equal(plan[0], null);
    assert.equal(new Set(plan).size, shifts);
    const levels = plan.slice(1).map((t) => TWISTS[t].level);
    assert.deepEqual(levels, [...levels].sort(), 'from easy to hard');
    assert.ok(plan.includes('says'), 'the last shift needs to be learned first');
  }
});

test('each twist is announced in words and by Jacek', () => {
  for (const [id, t] of Object.entries(TWISTS)) { assert.ok(t.title && t.text && t.hint, id); assert.ok(LINES[`twist_${id}`].length, id); }
  for (const o of Object.keys(ORDERS)) assert.ok(LINES[`says_${o}`].every((l) => l.startsWith('Jacek says: ')), o);
  const { game } = shift('ice');
  assert.equal(game.screenView().twist.id, 'ice');
  assert.equal(game.phoneView(game.players[0]).twist.title, TWISTS.ice.title);
});

test('fresh wax: boxes slide on, and sliding past a snack does not count as standing', () => {
  const stop = (slippery) => {
    const w = new World(1, { slippery });
    const [b] = w.boxes;
    let angle = 0;
    Object.assign(b, { x: 300, y: 500, pilot: { input: () => angle } });
    for (let i = 0; i < 100; i++) w.step(0.02);
    angle = null;
    const from = b.x;
    w.step(0.02);
    const sliding = !w.still(b);
    for (let i = 0; i < 100; i++) w.step(0.02);
    assert.ok(w.still(b));
    return { way: b.x - from, sliding };
  };
  assert.ok(stop(false).way < 12);
  const wax = stop(true);
  assert.ok(wax.way > 50 && wax.way < 110, `${wax.way}`);
  assert.ok(wax.sliding);
});

test('late delivery: one snack for all, double points, and it moves on when taken', () => {
  const { game } = shift('rush');
  const thieves = game.players.filter((p) => p.role === 'thief');
  assert.ok(thieves.every((p) => p.snack === game.hot));
  const [thief] = thieves;
  const before = game.hot;
  const score = thief.score;
  const s = STATIONS[before];
  for (const p of thieves) if (p !== thief) Object.assign(p.box, { x: 800, y: 540 });
  thief.robot = false;
  thief.angle = null;
  for (let i = 0; i < 40 && thief.score === score; i++) { Object.assign(thief.box, { x: s.x, y: s.y, v: 0 }); game.tick(0.05); }
  assert.equal(thief.score - score, POINTS.rushSnack);
  assert.notEqual(game.hot, before);
  assert.ok(thieves.every((p) => p.snack === game.hot));
});

test('moving day: everybody in hiding gets another box of their own, and the screen is not told which', () => {
  const { game, events, run } = shift('moving');
  const before = new Map(game.players.map((p) => [p, p.box]));
  game.moveIn = 0.01;
  run(0.1);
  const hidden = game.players.filter((p) => p.box);
  assert.ok(hidden.length >= 4);
  for (const p of hidden) { assert.notEqual(p.box, before.get(p)); assert.equal(p.box.pilot, p.pilot); }
  assert.equal(new Set(hidden.map((p) => p.box)).size, hidden.length);
  assert.equal(game.world.boxes.filter((b) => b.pilot).length, hidden.length, 'the old boxes are ordinary again');
  assert.deepEqual(events.filter((e) => e.event === 'shuffle'), [{ event: 'shuffle', d: null }]);
});

test('Jacek says: real orders begin with it, and boxes ignore the others', () => {
  let traps = 0;
  let real = 0;
  for (let i = 0; i < 12; i++) {
    const { game, run, events } = shift('says');
    game.players.forEach((p) => { p.role = p.role === 'inspector' ? p.role : 'thief'; });
    for (let t = 0; t < 60 && game.phase.name === 'play'; t += 0.05) {
      const had = game.world.order;
      run(0.05);
      const o = game.world.order;
      if (!o || o === had) continue;
      const { text } = events.findLast((e) => e.event === 'order' && e.d).d;
      assert.equal(text.startsWith('Jacek says'), !o.trap, text);
      const obeying = game.world.boxes.filter((b) => b.obeys).length / game.world.boxes.length;
      if (o.trap) { traps++; assert.ok(obeying < 0.4); } else { real++; assert.ok(obeying > 0.6); }
    }
  }
  assert.ok(traps > 3 && real > 10, `${traps} traps, ${real} orders`);
});

test('a trap only convicts those who surely fell for it', () => {
  const w = new World(3);
  const [hopper, walker, still] = w.boxes;
  for (const b of w.boxes) b.pilot = { input: () => (b === walker ? 0 : null) };
  w.shout('hop', { trap: true });
  w.hop(hopper);
  for (let i = 0; i < 20; i++) w.step(0.05);
  assert.deepEqual([hopper, walker, still].map((b) => w.breaking(b)), [true, false, false]);
  w.relax();
  w.shout('freeze', { trap: true });
  for (let i = 0; i < 80; i++) w.step(0.05);
  assert.ok(w.boxes.every((b) => !w.breaking(b)));
});

test('opposite night: boxes do the contrary, and the floor does not show it', () => {
  const { game, events } = shift('opposite');
  for (let t = 0; t < 60 && game.phase.name === 'play'; t += 0.05) game.tick(0.05);
  const orders = events.filter((e) => e.event === 'order' && e.d).map((e) => e.d);
  assert.ok(orders.length >= 2);
  for (const o of orders) { assert.ok(OPPOSITE[o.type], o.type); assert.equal(o.zone, null); }
  const world = new World(1);
  world.shout(OPPOSITE.left);
  assert.equal(world.order.type, 'right');
});

test('no signal: the phone does not know where its box is', () => {
  const { game } = shift('blind');
  const thief = game.players.find((p) => p.box);
  const { x, y } = game.whereabouts(thief);
  assert.deepEqual([x, y], [null, null]);
});

test('from the second shift on, phones do not repeat what Jacek has shouted', () => {
  const { game } = shift('dark');
  game.world.shout('left');
  const thief = game.players.find((p) => p.box);
  assert.deepEqual(game.phoneView(thief).order, { type: null, text: 'ORDER!' });
  game.twist = null;
  assert.equal(game.phoneView(thief).order.type, 'left');
});

test('a comment never drowns out an order', () => {
  const { game } = shift('says');
  game.screens = 1;
  game.say('Jacek says: hop!', true);
  game.scans = 3;
  game.jam = 0;
  const box = game.world.closed.find((b) => !b.pilot);
  Object.assign(game.cursor, { x: box.x, y: box.y - 26 });
  for (const b of game.world.closed) if (b !== box) b.x = box.x > 800 ? 60 : 1540;
  game.cut();
  assert.equal(box.open, true);
  assert.equal(game.line.text, 'Jacek says: hop!');
  game.ack(game.line.id);
  game.remark('That was no box.');
  assert.equal(game.line.text, 'That was no box.');
});
