// The server for a home network: it serves the pages and hosts the game for everyone on the Wi-Fi.
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { networkInterfaces } from 'node:os';
import { Host } from './src/host.js';
import { personalLines } from './src/lines.js';
import { qr } from './src/qr.js';
import { record, startVoice } from './src/speech.js';
import { webSockets } from './src/ws.js';

const PORT = Number(process.env.PORT) || 4242;
const PAGES = { '/': 'tv.html', '/play': 'phone.html' };
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', mp3: 'audio/mpeg' };

/** Addresses that phones on the Wi-Fi can reach, home-network ranges first. */
function addresses() {
  const rank = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 2 : 3);
  const found = [];
  for (const [name, list] of Object.entries(networkInterfaces())) {
    if (/^(utun|docker|br-|bridge|veth|vmnet|llw|awdl)/.test(name)) continue;
    for (const i of list) if (i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.')) found.push(i.address);
  }
  return found.sort((a, b) => rank(a) - rank(b));
}
const join = () => {
  const urls = process.env.JP_URL ? [process.env.JP_URL] : addresses().map((h) => `http://${h}:${PORT}/play`);
  if (!urls.length) urls.push(`http://localhost:${PORT}/play`);
  return urls.map((url) => ({ url, qr: qr(url) }));
};

const host = new Host({
  join,
  speed: Number(process.env.JP_SPEED) || 1, // for testing
  speaksNames: await startVoice(),
  // Nobody should have to wait for their own name.
  onPlayer: (name) => { for (const text of personalLines(name)) record(text, { urgent: false, names: [name] }); },
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (code, type, body) => {
    res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(body);
  };
  try {
    if (url.pathname === '/say') { // only what Jacek is saying right now can be requested
      const { line, players } = host.game;
      const wav = Number(url.searchParams.get('id')) === line.id ? await record(line.text, { names: players.map((p) => p.name) }) : null;
      return wav ? send(200, 'audio/wav', wav) : send(404, 'text/plain', 'Nothing to say.');
    }
    const file = Object.hasOwn(PAGES, url.pathname) ? PAGES[url.pathname] : url.pathname.slice(1);
    // Plain names only, in public/ and public/voice/. So no path can lead anywhere else.
    if (!/^(voice\/)?[a-z0-9-]+\.(html|js|css|json|mp3)$/.test(file)) return send(404, 'text/plain', 'No such shelf.');
    return send(200, TYPES[file.split('.')[1]], await readFile(new URL(`./public/${file}`, import.meta.url)));
  } catch (e) {
    if (e.code === 'ENOENT') return send(404, 'text/plain', 'No such shelf.');
    console.error(e);
    if (!res.headersSent) send(500, 'text/plain', 'Something fell off a shelf.');
  }
});
webSockets(server, '/ws', (conn) => host.connect(conn));

// The computer may move to another network while the game is open, and the QR code has to follow.
const urls = () => join().map((j) => j.url).join('\n               ');
let shown = urls();
setInterval(() => {
  const now = urls();
  if (now === shown) return;
  shown = now;
  console.log(`  New address: ${now}`);
  host.moved();
}, 3000);

server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.error(`Port ${PORT} is busy. Try: PORT=${PORT + 1} npm start`);
  process.exit(1);
});
// 0.0.0.0 means every network this computer is on, the Wi-Fi included.
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  JACEK PUDEŁKO\n\n  Big screen:  http://localhost:${PORT}\n  Phones:      ${urls()}\n`);
  host.start();
});
