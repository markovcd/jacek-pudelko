// Stands in for GitHub Pages and for the PeerJS broker, so that the test needs no internet.
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { join } from 'node:path';
import { webSockets } from '../../src/ws.js';

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', mp3: 'audio/mpeg' };

export async function serveSite(folder, base, port) {
  const server = http.createServer(async (req, res) => {
    let path = new URL(req.url, 'http://x').pathname;
    if (!path.startsWith(base)) { res.writeHead(404); return res.end(); }
    path = path.slice(base.length) || 'index.html';
    if (!path.includes('.')) path += '.html'; // as GitHub Pages does
    const body = await readFile(join(folder, path)).catch(() => null);
    res.writeHead(body ? 200 : 404, { 'Content-Type': TYPES[path.split('.').pop()] ?? 'text/plain' });
    return res.end(body ?? 'Not found');
  });
  const people = new Map();
  webSockets(server, '/broker/peerjs', (conn, url) => {
    const id = url.searchParams.get('id');
    const token = url.searchParams.get('token');
    if (people.has(id) && people.get(id).token !== token) { conn.send({ type: 'ID-TAKEN' }); return conn.end(); }
    people.set(id, { conn, token });
    conn.onclose = () => { if (people.get(id)?.conn === conn) people.delete(id); };
    conn.onmessage = (m) => {
      if (m.type === 'HEARTBEAT') return;
      const to = people.get(m.dst);
      if (to) to.conn.send({ type: m.type, src: id, dst: m.dst, payload: m.payload });
      else if (m.type !== 'LEAVE') conn.send({ type: 'EXPIRE', src: m.dst, dst: id });
    };
    conn.send({ type: 'OPEN' });
  });
  await new Promise((r) => { server.listen(port, '127.0.0.1', r); });
  return server;
}
