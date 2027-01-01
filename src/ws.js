// A small WebSocket server (RFC 6455) for short text messages, so the game needs no packages.
import { createHash } from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_MESSAGE = 4096;
const MAX_BACKLOG = 128 * 1024;

function frame(opcode, payload) {
  const n = payload.length;
  let head;
  if (n < 126) head = Buffer.from([0x80 | opcode, n]);
  else if (n < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | opcode; head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([head, payload]);
}

export class Connection {
  constructor(socket) {
    this.socket = socket;
    this.open = true;
    this.buffer = Buffer.alloc(0);
    this.parts = [];
    this.heard = Date.now();
    this.onmessage = () => {};
    this.onclose = () => {};
    socket.setNoDelay(true);
    socket.on('data', (d) => this.read(d));
    socket.on('error', () => this.end());
    socket.on('close', () => this.end());
    this.beat = setInterval(() => {
      if (Date.now() - this.heard > 12000) this.end();
      else if (this.open) socket.write(frame(9, Buffer.alloc(0)));
    }, 4000);
  }

  /** `droppable` messages are skipped when the other side cannot keep up. */
  send(data, droppable = false) {
    if (!this.open || (droppable && this.socket.writableLength > MAX_BACKLOG)) return;
    this.socket.write(frame(1, Buffer.from(JSON.stringify(data))));
  }

  end() {
    if (!this.open) return;
    this.open = false;
    clearInterval(this.beat);
    this.socket.destroy();
    this.onclose();
  }

  read(data) {
    this.heard = Date.now();
    this.buffer = this.buffer.length ? Buffer.concat([this.buffer, data]) : data;
    while (this.open && this.buffer.length >= 2) {
      const b = this.buffer;
      const opcode = b[0] & 15;
      let length = b[1] & 127;
      let at = 2;
      if (length === 126) { if (b.length < 4) return; length = b.readUInt16BE(2); at = 4; }
      // Clients must mask, and nothing in this game comes close to needing 64-bit lengths.
      if (!(b[1] & 128) || length === 127 || length > MAX_MESSAGE) return this.end();
      if (b.length < at + 4 + length) return;
      const mask = b.subarray(at, at + 4);
      const body = Buffer.from(b.subarray(at + 4, at + 4 + length));
      for (let i = 0; i < length; i++) body[i] ^= mask[i & 3];
      this.buffer = b.subarray(at + 4 + length);
      if (opcode === 8) { this.socket.write(frame(8, body.subarray(0, 2))); return this.end(); }
      if (opcode === 9) { this.socket.write(frame(10, body)); continue; }
      if (opcode > 1) continue;
      this.parts.push(body);
      if (this.parts.length > 16) return this.end();
      if (b[0] & 128) {
        const text = Buffer.concat(this.parts).toString();
        this.parts = [];
        let message;
        try { message = JSON.parse(text); } catch { continue; }
        if (message && typeof message === 'object') this.onmessage(message);
      }
    }
  }
}

/** Accepts upgrades on `path`, but only from pages that this server itself served. */
export function webSockets(server, path, onConnection) {
  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    let sameSite = true;
    try { if (req.headers.origin) sameSite = new URL(req.headers.origin).host === req.headers.host; } catch { sameSite = false; }
    if (new URL(req.url, 'http://x').pathname !== path || !key || !sameSite) {
      socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
      return;
    }
    const accept = createHash('sha1').update(key + GUID).digest('base64');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    onConnection(new Connection(socket), new URL(req.url, 'http://x'));
  });
}
