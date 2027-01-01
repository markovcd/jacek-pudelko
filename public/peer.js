// Connects phones to a big screen without a server of our own, by WebRTC.
// Somebody has to introduce the two to each other first. That is a "broker": the public one of the PeerJS
// project, or your own (https://github.com/peers/peerjs-server). It only passes on the first handshake.
// Names, steering and everything else in the game go straight from phone to screen, encrypted.
const own = document.querySelector('meta[name="jacek-broker"]')?.content; // such as wss://example.com:9000/path
const PREFIX = 'jacek-pudelko-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // without those that look alike
const MAX_MESSAGE = 4096;
const MAX_PHONES = 24;

const random = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => LETTERS[b % LETTERS.length]).join('');

/** The PeerJS library (MIT licence, see vendor/). Only loaded here, where it is needed. */
const library = new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = 'vendor/peerjs.min.js';
  s.onload = () => resolve(window.Peer);
  s.onerror = () => reject(new Error('PeerJS could not be loaded'));
  document.head.append(s);
});
async function meet(id, token) {
  const Peer = await library;
  const options = { debug: 0, token, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } };
  if (own) { const u = new URL(own); Object.assign(options, { host: u.hostname, port: Number(u.port) || (u.protocol === 'wss:' ? 443 : 80), path: u.pathname, secure: u.protocol === 'wss:' }); }
  return new Peer(id, options);
}

/** Calls `lost` once, when a connection is gone for good. Short gaps are common on Wi-Fi. */
function watch(channel, lost) {
  let timer = null;
  let over = false;
  const end = () => { if (over) return; over = true; clearTimeout(timer); channel.close(); lost(); };
  channel.on('close', end);
  channel.on('error', end);
  const pc = channel.peerConnection;
  pc?.addEventListener('connectionstatechange', () => {
    clearTimeout(timer);
    if (['failed', 'closed'].includes(pc.connectionState)) end();
    if (pc.connectionState === 'disconnected') timer = setTimeout(end, 5000);
  });
  return end;
}

/** Opens a room. `onCode` is told its code, `onPhone` gets a connection for each phone. */
export function openRoom(onPhone, onCode) {
  let room = null;
  try { room = JSON.parse(sessionStorage.getItem('jp-room')); } catch { /* private mode */ } // the code survives a reload
  let phones = 0;
  let pause = 1000;

  const open = async (fresh) => {
    if (fresh || !room?.code) {
      room = { code: random(5), token: random(16) };
      try { sessionStorage.setItem('jp-room', JSON.stringify(room)); } catch { /* private mode */ }
    }
    const later = (again) => { setTimeout(again, pause); pause = Math.min(15000, pause * 2); };
    let peer;
    try { peer = await meet(PREFIX + room.code, room.token); } catch (e) { console.error(e); return; }
    peer.on('open', () => { pause = 1000; onCode(room.code); });
    // Phones that are already connected do not need the broker, so a gap here does not disturb the game.
    peer.on('disconnected', () => later(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }));
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') { peer.destroy(); later(() => open(true)); }
    });
    peer.on('close', () => later(() => open(false)));
    peer.on('connection', (channel) => {
      if (phones >= MAX_PHONES) { channel.on('open', () => channel.close()); return; }
      channel.on('open', () => {
        phones++;
        const conn = {
          onmessage() {}, onclose() {},
          send(data, droppable) { if (channel.open && !(droppable && channel.dataChannel.bufferedAmount > 65536)) channel.send(JSON.stringify(data)); },
        };
        watch(channel, () => { phones--; conn.onclose(); });
        channel.on('data', (text) => {
          if (typeof text !== 'string' || text.length > MAX_MESSAGE) return;
          let m;
          try { m = JSON.parse(text); } catch { return; }
          if (m && typeof m === 'object' && m.t !== 'screen') conn.onmessage(m); // nobody else may run the show
        });
        onPhone(conn);
      });
    });
  };
  open(false);
}

/** Joins a room. The link closes with the reason 'room' if nobody has opened it. */
export async function joinRoom(code, link) {
  const peer = await meet(`${PREFIX}phone-${random(12)}`, random(16));
  let reason;
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    clearTimeout(limit);
    peer.destroy();
    link.isOpen = false;
    link.onclose(reason);
  };
  const limit = setTimeout(() => { reason = 'slow'; end(); }, 20000);
  link.close = end;
  peer.on('error', (e) => { if (e.type === 'peer-unavailable') reason = 'room'; if (!link.isOpen) end(); });
  peer.on('open', () => {
    const channel = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
    channel.on('open', () => {
      clearTimeout(limit);
      watch(channel, end);
      channel.on('data', (text) => link.onmessage(JSON.parse(text)));
      link.send = (m) => { if (channel.open) channel.send(JSON.stringify(m)); };
      link.isOpen = true;
      peer.disconnect(); // only from the broker, which has done its part
      link.onopen();
    });
  });
}
