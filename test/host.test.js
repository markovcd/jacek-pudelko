// The layer between the game and its connections, with connections that are only arrays.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Host } from '../src/host.js';

const wire = () => { const got = []; return { got, send: (m) => got.push(JSON.parse(JSON.stringify(m))), onmessage() {}, onclose() {}, last: (t) => got.findLast((m) => m.t === t) }; };
const open = (host, first) => { const c = wire(); host.connect(c); c.onmessage(first); return c; };
const host = (o) => new Host({ join: () => [{ url: 'x', qr: null }], ...o });

test('a screen is told everything it needs at once', () => {
  const c = open(host(), { t: 'screen' });
  assert.equal(c.got[0].t, 'hello');
  assert.equal(c.got[0].stations.length, 6);
  assert.deepEqual(c.got[0].join, [{ url: 'x', qr: null }]);
  assert.equal(c.got[1].d.phase, 'lobby');
});

test('a phone can leave, come back, and be removed', () => {
  const h = host();
  const screen = open(h, { t: 'screen' });
  const a = open(h, { t: 'join', name: 'Ola' });
  const { token } = a.last('welcome');
  a.onclose();
  h.tick(0.016);
  assert.equal(screen.last('state').d.players[0].online, false);
  const b = open(h, { t: 'back', token });
  h.tick(0.016);
  assert.equal(b.last('state').d.me.name, 'Ola');
  assert.equal(screen.last('state').d.players[0].online, true);
  screen.onmessage({ t: 'remove', id: screen.last('state').d.players[0].id });
  assert.ok(b.last('gone'));
  assert.ok(open(h, { t: 'back', token: 'nonsense' }).last('gone'));
});

test('two phones with one token are one player', () => {
  const h = host();
  const a = open(h, { t: 'join', name: 'Ola' });
  const b = open(h, { t: 'back', token: a.last('welcome').token });
  a.onclose();
  assert.equal(h.game.players[0].online, true);
  b.onclose();
  assert.equal(h.game.players[0].online, false);
});

test('each new name is announced once', () => {
  const names = [];
  const h = host({ onPlayer: (n) => names.push(n) });
  open(h, { t: 'join', name: 'Ola' });
  h.tick(0.016);
  open(h, { t: 'join', name: 'Kuba' });
  h.tick(0.016);
  h.tick(0.016);
  assert.deepEqual(names, ['Ola', 'Kuba']);
});

test('only phones in hiding learn where their box is, and the screen never does', () => {
  const h = host();
  const screen = open(h, { t: 'screen' });
  const phones = Array.from({ length: 5 }, (_, i) => open(h, { t: 'join', name: `P${i}` }));
  screen.onmessage({ t: 'start' });
  screen.onmessage({ t: 'skip' });
  for (let i = 0; i < 4000 && h.game.phase.name !== 'play'; i++) h.tick(0.05);
  for (let i = 0; i < 6; i++) h.tick(0.016);
  const spots = phones.map((p) => p.last('w').d.x);
  assert.equal(spots.filter((x) => x === null).length, 1, 'only the inspector has no box');
  assert.ok(!screen.got.some((m) => m.t === 'w'));
});

test('without recorded names, Jacek only says lines that are on the shelf', async () => {
  const { fixedLines } = await import('../src/lines.js');
  const said = [];
  const h = host({ speed: 1 });
  const c = open(h, { t: 'screen' });
  const send = c.send;
  c.send = (m) => { if (m.t === 'line') { said.push(m.d.text); h.game.ack(m.d.id); } send(m); };
  for (let i = 0; i < 5; i++) c.onmessage({ t: 'robot' });
  c.onmessage({ t: 'start' });
  for (let i = 0; i < 40000 && h.game.phase.name !== 'podium'; i++) h.tick(0.05);
  assert.equal(h.game.phase.name, 'podium');
  const shelf = new Set(fixedLines());
  assert.deepEqual(said.filter((t) => !shelf.has(t)), []);
});
