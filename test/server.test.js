// Real connections over the network address that phones use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import { networkInterfaces } from 'node:os';

const PORT = 4391;
const lan = Object.values(networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal)?.address ?? '127.0.0.1';
const base = `${lan}:${PORT}`;

function client(first) {
  const ws = new WebSocket(`ws://${base}/ws`);
  const got = {};
  const c = { ws, got, count: {}, send: (m) => ws.send(JSON.stringify(m)) };
  ws.onopen = () => c.send(first);
  ws.onmessage = (e) => { const m = JSON.parse(e.data); got[m.t] = m; c.count[m.t] = (c.count[m.t] ?? 0) + 1; c.on?.(m); };
  return c;
}
async function until(cond, ms = 15000) {
  const end = Date.now() + ms;
  while (!cond()) { if (Date.now() > end) throw new Error(`Timed out: ${cond}`); await new Promise((r) => setTimeout(r, 20)); }
}

test('eight phones play over the network', { timeout: 60000 }, async (t) => {
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, JP_SPEED: 6, JP_VOICE: 'off' }, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => server.kill());
  await once(server.stdout, 'data');
  for (const path of ['/', '/play', '/tv.js', '/phone.js', '/link.js', '/tv.css', '/phone.css', '/voice/lines.json']) assert.equal((await fetch(`http://${base}${path}`)).status, 200, path);
  for (const path of ['/server.js', '/../package.json', '/constructor', '/say?id=999', '/src/game.js', '/voice/../../package.json', '/voice/%2e%2e%2ftv.js']) assert.equal((await fetch(`http://${base}${path}`)).status, 404, path);

  const tv = client({ t: 'screen' });
  await until(() => tv.got.state);
  assert.ok(tv.got.hello.join[0].url.endsWith('/play'));
  tv.on = (m) => { if (m.t === 'line') setTimeout(() => tv.send({ t: 'ack', id: m.d.id }), 20); };
  const phones = Array.from({ length: 8 }, (_, i) => client({ t: 'join', name: `Gość ${i}` }));
  await until(() => phones.every((p) => p.got.state));
  const ninth = client({ t: 'join', name: 'Late' });
  await until(() => ninth.got.error);
  ninth.ws.close();

  for (const p of phones) p.send({ t: 'ready' });
  await until(() => tv.got.state.d.phase === 'rules');
  tv.send({ t: 'skip' });
  await until(() => tv.got.state.d.phase === 'play' && phones.every((p) => p.got.w && p.got.state.d.phase === 'play'));
  const inspector = phones.find((p) => p.got.state.d.role === 'inspector');
  const thieves = phones.filter((p) => p !== inspector);
  assert.equal(thieves.filter((p) => p.got.state.d.role === 'thief').length, 7);

  const [walker] = thieves;
  const x = walker.got.w.d.x;
  walker.send({ t: 'move', a: x > 800 ? Math.PI : 0 });
  await until(() => Math.abs(walker.got.w.d.x - x) > 60);
  walker.send({ t: 'move', a: null });
  inspector.send({ t: 'aim', x: 150, y: 0 });
  await until(() => tv.got.f.d.c?.[0] === 950);

  const { token } = walker.got.welcome;
  walker.ws.close();
  await until(() => tv.got.state.d.players.filter((p) => !p.online).length === 1);
  const back = client({ t: 'back', token });
  await until(() => back.got.state);
  assert.equal(back.got.state.d.me.name, walker.got.state.d.me.name);

  // Rubbish must not disturb anybody.
  const raw = net.connect(PORT, lan);
  raw.on('error', () => {});
  raw.write('GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: abc\r\n\r\n');
  await once(raw, 'data');
  raw.write(Buffer.from([0x81, 0xff, 1, 2, 3, 4, 5, 6, 7, 8]));
  const foreign = await fetch(`http://${base}/ws`);
  assert.equal(foreign.status, 404);
  back.ws.send('{{{');
  back.send({ t: 'move', a: { b: 1 } });
  back.send([]);

  await until(() => tv.got.state.d.phase === 'board', 30000);
  tv.send({ t: 'stop' });
  await until(() => tv.got.state.d.phase === 'lobby');
  assert.equal(server.exitCode, null);
  for (const c of [tv, back, ...phones]) c.ws.close();
});
