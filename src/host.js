// Everything between the game and the people in it: who is connected, and what each of them is sent.
// It runs in Node (server.js) as well as in the big screen's own browser (public/local.js), so it may
// use nothing that only one of them has. A connection is { send(message, droppable), onmessage, onclose }.
import { Game } from './game.js';
import { FIELD, STATIONS } from './world.js';

const STEP = 0.05;

export class Host {
  /**
   * join: () => [{ url, qr, code? }], where phones can join.
   * speaksNames: true if lines with players' names can be recorded as well.
   * onPlayer: called once for each new name.
   */
  constructor({ join, speed = 1, speaksNames = false, onPlayer = () => {} }) {
    Object.assign(this, { join, speed, speaksNames, onPlayer });
    this.screens = new Set();
    this.phones = new Map(); // player -> Set of connections
    this.game = new Game((event, data) => this.toScreens({ t: event, d: data }), { speaksNames });
    this.met = new Set();
    this.sent = -1;
    this.beats = 0;
  }

  toScreens(message, droppable) { for (const c of this.screens) c.send(message, droppable); }

  /** The address for phones has changed. */
  moved() { this.toScreens({ t: 'join', d: this.join() }); }

  // ---------- who is there ----------

  /** A new connection says first what it is: a screen, a new player, or one who is coming back. */
  connect(conn) {
    conn.onmessage = (m) => {
      if (m.t === 'screen') return this.screen(conn);
      if (m.t === 'back') {
        const p = this.game.byToken(m.token);
        return p ? this.phone(conn, p) : conn.send({ t: 'gone' });
      }
      if (m.t === 'join') {
        const { player, error } = this.game.add(m.name);
        return player ? this.phone(conn, player) : conn.send({ t: 'error', text: error });
      }
    };
  }

  screen(conn) {
    const { game, screens } = this;
    screens.add(conn);
    game.screens = screens.size;
    conn.onclose = () => { screens.delete(conn); game.screens = screens.size; };
    conn.onmessage = (m) => {
      if (m.t === 'ack') game.ack(m.id);
      if (m.t === 'start') game.start();
      if (m.t === 'stop') game.stop();
      if (m.t === 'skip') game.skip();
      if (m.t === 'robot') game.addRobot();
      if (m.t === 'remove') {
        const p = game.players.find((q) => q.id === m.id);
        game.remove(m.id);
        if (p && !game.players.includes(p)) for (const c of this.phones.get(p) ?? []) c.send({ t: 'gone' });
      }
    };
    conn.send({ t: 'hello', stations: STATIONS, field: FIELD, join: this.join(), speaksNames: this.speaksNames, line: game.line });
    conn.send({ t: 'state', d: game.screenView() });
  }

  phone(conn, player) {
    const { game, phones } = this;
    const own = phones.get(player) ?? new Set();
    phones.set(player, own.add(conn));
    game.setOnline(player, true);
    conn.onclose = () => {
      own.delete(conn);
      if (!own.size) { phones.delete(player); game.setOnline(player, false); }
    };
    conn.onmessage = (m) => { if (game.players.includes(player)) game.input(player, m); };
    conn.send({ t: 'welcome', token: player.token, stations: STATIONS, field: FIELD });
    conn.send({ t: 'state', d: game.phoneView(player) });
  }

  // ---------- the clock ----------

  start() {
    let last = performance.now();
    this.timer = setInterval(() => {
      const now = performance.now();
      // After a pause, such as a sleeping laptop, carry on instead of racing to catch up.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      this.tick(dt);
    }, 16);
  }
  stop() { clearInterval(this.timer); }

  tick(seconds) {
    const { game, phones } = this;
    try {
      for (let left = seconds * this.speed; left > 0.0001; left -= STEP) game.tick(Math.min(left, STEP));
    } catch (e) {
      console.error(e);
      game.stop();
    }
    const fresh = this.sent !== game.version;
    this.sent = game.version;
    if (fresh) {
      for (const { name } of game.players) if (!this.met.has(name)) { this.met.add(name); this.onPlayer(name); }
      this.toScreens({ t: 'state', d: game.screenView() });
    }
    // The time lets the screen play positions back evenly.
    this.toScreens({ t: 'f', s: Math.round(performance.now() * 10) / 10, d: game.frame() }, true);
    const places = ++this.beats % 3 === 0 && ['hide', 'play', 'final'].includes(game.phase.name);
    for (const [p, conns] of phones) {
      if (!game.players.includes(p)) { for (const c of conns) c.send({ t: 'gone' }); continue; }
      const { buzz } = p;
      p.buzz = null;
      for (const c of conns) {
        if (buzz) c.send({ t: 'buzz', d: buzz });
        if (fresh) c.send({ t: 'state', d: game.phoneView(p) });
        if (places) c.send({ t: 'w', d: game.whereabouts(p) }, true);
      }
    }
  }
}
