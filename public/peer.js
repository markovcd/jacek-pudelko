// Connects phones to a big screen without a server of our own, by WebRTC.
// Somebody has to introduce the two to each other first. That is a "broker": the public one of the PeerJS
// project, or your own (https://github.com/peers/peerjs-server). It only passes on the first handshake.
// Names, steering and everything else in the game go straight from phone to screen, encrypted.
const meta = (name) => document.querySelector(`meta[name="${name}"]`)?.content;
const BROKER = meta('jacek-broker') || 'wss://0.peerjs.com/peerjs';
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const PREFIX = 'jacek-pudelko-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // without those that look alike
const MAX_MESSAGE = 4096;
const MAX_PHONES = 24;

const random = (n, letters = LETTERS) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => letters[b % letters.length]).join('');

function callBroker(id, token, on) {
  const socket = new WebSocket(`${BROKER}?key=peerjs&id=${encodeURIComponent(id)}&token=${token}&version=1.5.4`);
  const beat = setInterval(() => { if (socket.readyState === 1) socket.send('{"type":"HEARTBEAT"}'); }, 5000);
  socket.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } on(m); };
  socket.onclose = () => { clearInterval(beat); on({ type: 'CLOSED' }); };
  return {
    send: (type, dst, payload) => { if (socket.readyState === 1) socket.send(JSON.stringify({ type, dst, payload })); },
    close: () => { socket.onclose = null; clearInterval(beat); socket.close(); },
  };
}

/** Collects route suggestions until the other side's description is known. */
function routes(pc) {
  let waiting = [];
  const add = (c) => pc.addIceCandidate(c).catch(() => {});
  return { add: (c) => (waiting ? waiting.push(c) : add(c)), ready: () => { const list = waiting ?? []; waiting = null; list.forEach(add); } };
}

/** Calls `lost` once, when the connection is gone for good. Short gaps are common on Wi-Fi. */
function watch(pc, channel, lost) {
  let timer = null;
  let over = false;
  const end = () => { if (over) return; over = true; clearTimeout(timer); pc.close(); lost(); };
  channel.onclose = end;
  pc.onconnectionstatechange = () => {
    clearTimeout(timer);
    if (['failed', 'closed'].includes(pc.connectionState)) end();
    if (pc.connectionState === 'disconnected') timer = setTimeout(end, 5000);
  };
  return end;
}

// ---------- the big screen ----------

/** Opens a room. `onCode` is told its code, `onPhone` gets a connection for each phone. */
export function openRoom(onPhone, onCode) {
  const keep = (v) => { try { sessionStorage.setItem('jp-room', JSON.stringify(v)); } catch { /* private mode */ } };
  let room = null;
  try { room = JSON.parse(sessionStorage.getItem('jp-room')); } catch { /* private mode */ } // the code survives a reload
  const fresh = () => { room = { code: random(5), token: random(16) }; keep(room); };
  if (!room?.code) fresh();
  const phones = new Map();
  let broker = null;
  let pause = 1000;

  const dial = () => {
    broker = callBroker(PREFIX + room.code, room.token, async (m) => {
      if (m.type === 'OPEN') { pause = 1000; onCode(room.code); }
      if (m.type === 'ID-TAKEN') fresh();
      // Phones that are already connected do not need the broker, so a gap here does not disturb the game.
      if (m.type === 'CLOSED') { setTimeout(dial, pause); pause = Math.min(15000, pause * 2); }
      if (m.type === 'CANDIDATE') phones.get(m.src)?.routes.add(m.payload);
      if (m.type === 'OFFER' && !phones.has(m.src) && phones.size < MAX_PHONES) answer(m.src, m.payload).catch((e) => { console.error(e); phones.delete(m.src); });
    });
  };

  async function answer(id, offer) {
    const pc = new RTCPeerConnection(ICE);
    const known = { routes: routes(pc) };
    phones.set(id, known);
    pc.onicecandidate = (e) => { if (e.candidate) broker.send('CANDIDATE', id, e.candidate.toJSON()); };
    const limit = setTimeout(() => { phones.delete(id); pc.close(); }, 25000);
    pc.ondatachannel = ({ channel }) => {
      const conn = {
        onmessage() {}, onclose() {},
        send(data, droppable) { if (channel.readyState === 'open' && !(droppable && channel.bufferedAmount > 65536)) channel.send(JSON.stringify(data)); },
      };
      watch(pc, channel, () => { phones.delete(id); conn.onclose(); });
      channel.onmessage = (e) => {
        if (typeof e.data !== 'string' || e.data.length > MAX_MESSAGE) return;
        let m;
        try { m = JSON.parse(e.data); } catch { return; }
        if (m && typeof m === 'object' && m.t !== 'screen') conn.onmessage(m); // nobody else may run the show
      };
      clearTimeout(limit);
      onPhone(conn);
    };
    await pc.setRemoteDescription(offer);
    known.routes.ready();
    await pc.setLocalDescription();
    broker.send('ANSWER', id, { type: pc.localDescription.type, sdp: pc.localDescription.sdp });
  }
  dial();
}

// ---------- a phone ----------

/** Joins a room. The link closes with the reason 'room' if nobody has opened it. */
export async function joinRoom(code, link) {
  const host = PREFIX + code;
  const pc = new RTCPeerConnection(ICE);
  const channel = pc.createDataChannel('jacek');
  const found = routes(pc);
  let broker = null;
  let reason;
  const end = watch(pc, channel, () => { clearTimeout(limit); broker?.close(); link.isOpen = false; link.onclose(reason); });
  const limit = setTimeout(() => { reason ??= 'slow'; end(); }, 20000);
  link.close = end;
  link.send = (m) => { if (channel.readyState === 'open') channel.send(JSON.stringify(m)); };
  channel.onmessage = (e) => link.onmessage(JSON.parse(e.data));
  channel.onopen = () => { clearTimeout(limit); broker?.close(); link.isOpen = true; link.onopen(); };

  const mine = [];
  pc.onicecandidate = (e) => { if (e.candidate) { if (broker?.ready) broker.send('CANDIDATE', host, e.candidate.toJSON()); else mine.push(e.candidate.toJSON()); } };
  await pc.setLocalDescription();
  broker = callBroker(`${PREFIX}phone-${random(12)}`, random(16), async (m) => {
    if (m.type === 'OPEN') {
      broker.send('OFFER', host, { type: pc.localDescription.type, sdp: pc.localDescription.sdp });
      broker.ready = true;
      for (const c of mine) broker.send('CANDIDATE', host, c);
    }
    if (m.type === 'ANSWER') { await pc.setRemoteDescription(m.payload); found.ready(); }
    if (m.type === 'CANDIDATE') found.add(m.payload);
    if (m.type === 'EXPIRE') { reason = 'room'; end(); }
    if (m.type === 'CLOSED' && !link.isOpen) { reason ??= 'broker'; end(); }
  });
}
