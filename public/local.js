// The whole game inside the big screen's own page, for sites without a server.
import { Host } from '../src/host.js';
import { qr } from '../src/qr.js';
import { openRoom } from './peer.js';

let host = null;

export function hostHere(link) {
  if (!host) {
    let code = null;
    const join = () => {
      if (!code) return [{ url: 'Opening a room…', qr: null, code: null }];
      const url = new URL(`play#${code}`, location.href.replace(/[?#].*/, '')).href;
      return [{ url, qr: qr(url), code }];
    };
    host = new Host({ join });
    host.start();
    openRoom((conn) => host.connect(conn), (now) => { code = now; host.moved(); });
  }
  // The screen is connected like any other, only without a wire. Messages are copied, as a wire would.
  const conn = { send: (m) => { const copy = structuredClone(m); queueMicrotask(() => link.onmessage(copy)); }, onmessage() {}, onclose() {} };
  host.connect(conn);
  link.send = (m) => conn.onmessage(m);
  link.isOpen = true;
  link.onopen();
}
