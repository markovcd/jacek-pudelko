// How a page reaches the game. On a home network that is a WebSocket to server.js. On a static site such as
// GitHub Pages there is no server: the big screen hosts the game itself, and phones connect to it directly.
// Both look the same from outside: { send(message), close(), isOpen, onopen, onmessage(message), onclose(reason) }.
export const serverless = document.querySelector('meta[name="jacek-host"]')?.content === 'browser';

/** What people type as a room code, tidied up. */
export const cleanCode = (text) => String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

/** kind is 'screen' or 'phone'. `room` is the code of the big screen, which only a serverless phone needs. */
export function openLink(kind, room) {
  const link = { isOpen: false, send() {}, close() {}, onopen() {}, onmessage() {}, onclose() {} };
  if (serverless) {
    const start = kind === 'screen' ? import('./local.js').then((m) => m.hostHere(link)) : import('./peer.js').then((m) => m.joinRoom(room, link));
    start.catch((e) => { console.error(e); link.onclose(); });
    return link;
  }
  const socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  socket.onopen = () => { link.isOpen = true; link.onopen(); };
  socket.onmessage = (e) => link.onmessage(JSON.parse(e.data));
  socket.onclose = () => { link.isOpen = false; link.onclose(); };
  link.send = (m) => { if (socket.readyState === 1) socket.send(JSON.stringify(m)); };
  link.close = () => socket.close();
  return link;
}
