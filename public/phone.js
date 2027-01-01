import { cleanCode, openLink, serverless } from './link.js';
import { SNACKS, animal, asImage, claw, cutter, jacek, megaphone, peeking, snack, twistArt } from './art.js';

const $ = (id) => document.getElementById(id);
// "/play?seat=2" lets one browser hold several players, which helps when testing.
const SEAT = new URLSearchParams(location.search).get('seat') ?? '';
/** The code of the big screen, which is in the address of the QR code. Only sites without a server need it. */
let room = serverless ? cleanCode(location.hash) : '';
const key = () => `jp2-token${SEAT}${room && `#${room}`}`;
let memory = null;
const store = {
  get: () => { try { return localStorage.getItem(key()); } catch { return memory; } },
  set: (v) => { memory = v; try { if (v) localStorage.setItem(key(), v); else localStorage.removeItem(key()); } catch { /* private mode */ } },
};

let link = null;
let token = store.get();
let wantedName = null;
let view = null;
let where = null;
let stations = [];
let portrait = null;
const send = (m) => link?.send(m);
/** Colours have names within a page, and those of a hidden picture do not work. So each picture gets its own. */
const painted = (svg, name) => svg.replace(/(id="|url\(#)jk/g, `$1${name}-jk`);

// ---------- what to show ----------

const ARROW = {
  left: 'M6 30 L32 8 V21 H54 V39 H32 V52 Z', right: 'M54 30 L28 8 V21 H6 V39 H28 V52 Z', hop: 'M30 5 L53 32 H39 V54 H21 V32 H7 Z',
  middle: 'M26 30 L10 14 V24 H2 V36 H10 V46 Z M34 30 L50 14 V24 H58 V36 H50 V46 Z', freeze: 'M19 4 H41 L56 19 V41 L41 56 H19 L4 41 V19 Z M17 25 V35 H43 V25 Z',
};
const orderIcon = (type) => `<svg class="order-icon ${type}" viewBox="0 0 60 60" aria-hidden="true"><path fill-rule="evenodd" d="${ARROW[type]}"/></svg>`;

/** What the inspector should keep in mind, for the twists that change it. */
const INSPECT = { dark: 'Your torch is the only light.', says: 'Who obeys without “Jacek says”?', opposite: 'Real boxes do the opposite.', ice: 'Everything slides. Aim ahead!' };

/** What to show right now: title, text, controls (walk, inspect, map or none), a picture, and a mood. */
function scene(v) {
  const { phase, role } = v;
  const me = peeking(v.me.animal);
  if (phase === 'lobby') {
    if (v.countdown) return { title: 'Here we go!', text: 'Look at the big screen.', pic: me, mood: 'party' };
    if (v.online < v.min) return { title: 'You are in the box', text: `${v.min - v.online} more needed. You can press Ready already.`, pic: me };
    return v.me.ready ? { title: 'Ready!', text: `${v.ready} of ${v.online} are ready.`, pic: me, mood: 'party' } : { title: 'Everybody here?', text: 'The game starts when everyone has pressed Ready.', pic: me };
  }
  if (phase === 'rules') return { title: 'Look at the big screen', text: 'Jacek is explaining the rules. He will not repeat himself.', pic: jacek() };
  if (phase === 'card') return v.final ? { title: 'The last shift', text: 'Everybody hides. Jacek is watching.', pic: jacek() }
    : role === 'inspector' ? { title: 'You are the inspector!', text: 'Find the animals. Cut open their boxes.', pic: cutter() } : { title: 'Get in the box', text: `${v.inspector} is the inspector.`, pic: me };
  if (phase === 'twist') return { title: v.twist.title, text: v.twist.text, pic: twistArt(v.twist.id) };
  if (phase === 'reveal') return v.gain ? { title: `+${v.gain}`, text: 'points this shift', pic: me, mood: 'party' } : { title: 'Nothing!', text: 'No points this shift.', pic: me };
  if (phase === 'board') return { title: `Place ${v.place}`, text: `${v.me.score} points`, pic: me, mood: v.place === 1 ? 'party' : '' };
  if (phase === 'awards') return { title: 'Awards', text: 'Look at the big screen.', pic: me };
  if (phase === 'podium') return v.place === 1 ? { title: 'You won!', text: `${v.me.score} points`, pic: me, mood: 'party' } : { title: `Place ${v.place} of ${v.of}`, text: `${v.me.score} points`, pic: me };
  if (role === 'inspector') return phase === 'hide' ? { title: 'Lights out', text: 'They are hiding. Get ready.', pic: cutter() } : { title: `${v.scans} ${v.scans === 1 ? 'cut' : 'cuts'} left`, text: v.twist?.hint && ['dark', 'says', 'opposite', 'ice'].includes(v.twist.id) ? INSPECT[v.twist.id] : 'Who walks like an animal? Who ignores orders?', controls: 'inspect' };
  if (!role) return { title: 'You join the next shift', text: 'Watch the big screen until then.', pic: me };
  if (role === 'out') return { title: 'Recycled!', text: 'Jacek saw you. Your snacks still count.', pic: me, mood: 'shut' };
  if (phase === 'hide' && v.twist?.id === 'blind') return { title: 'No signal', text: 'Find yourself on the big screen.', controls: 'map' };
  if (phase === 'hide') return { title: 'This is you', text: 'Remember where your box stands.', controls: 'map' };
  if (v.order) return { title: v.order.text, text: role === 'bait' ? 'You are bait. Disobey, if you like!' : v.order.type ? 'Do it, or everyone will see you.' : v.twist?.id === 'says' ? 'Did Jacek say “Jacek says”?' : v.twist?.id === 'opposite' ? 'Listen. Then do the opposite!' : 'Listen to Jacek!', controls: 'walk', pic: v.order.type ? orderIcon(v.order.type) : megaphone() };
  if (role === 'bait') return v.boxed ? { title: 'You are bait!', text: 'Act suspicious. If the inspector opens you: +150.', controls: 'walk', pic: animal(v.me.animal) } : { title: 'Caught!', text: 'Finding you a new box. Now you want to be opened.', pic: me };
  return { title: `Steal: ${stations[v.snack].name}`, text: v.twist?.hint ?? 'Walk there, then stand still.', controls: 'walk', pic: snack(v.snack) };
}

let shown = '';
let points = null;
function render() {
  const { title, text, controls = '', pic = '', mood = '' } = scene(view);
  $('join').hidden = true;
  $('app').hidden = false;
  const app = $('app').classList;
  app.toggle('calm', !controls || controls === 'map');
  app.toggle('party', mood === 'party');
  app.toggle('shut', mood === 'shut');
  $('who').textContent = view.me.name;
  const { score } = view.me;
  if (points !== null && score > points) {
    $('pop').innerHTML = `<b>+${score - points}</b>`;
    $('score').classList.remove('up');
    void $('score').offsetWidth;
    $('score').classList.add('up');
  }
  points = score;
  $('score').textContent = score;
  if (portrait?.i !== view.me.animal) {
    portrait = { i: view.me.animal, img: asImage(animal(view.me.animal)) };
    $('face').innerHTML = animal(view.me.animal);
  }
  const key = `${title}|${view.phase}`;
  if ($('pic').dataset.is !== `${key}${pic.length}`) { $('pic').innerHTML = pic; $('pic').dataset.is = `${key}${pic.length}`; }
  $('title').textContent = title;
  $('text').textContent = text;
  if (key !== shown) { // a fresh instruction makes an entrance
    shown = key;
    app.remove('new');
    void $('app').offsetWidth;
    app.add('new');
  }
  $('frame').hidden = controls !== 'walk' && controls !== 'map';
  $('walk').hidden = controls !== 'walk';
  $('inspect').hidden = controls !== 'inspect';
  $('ready').hidden = view.phase !== 'lobby';
  $('ready').textContent = view.me.ready ? 'Wait, not ready' : 'Ready';
  $('ready').classList.toggle('on', view.me.ready);
  document.body.dataset.role = ['hide', 'play', 'card'].includes(view.phase) ? view.role ?? '' : '';
  if (view.order && controls === 'walk' && view.role === 'thief') document.body.dataset.order = view.order.type ?? 'any';
  else delete document.body.dataset.order;
  if (controls !== 'walk') release();
}

// ---------- the private map ----------

const map = $('map');
const c = map.getContext('2d');
const icons = SNACKS.map((_, i) => asImage(snack(i)));
const dot = { x: null, y: null, d: 0, trail: [] };
let last = 0;
const SPEED = 170; // the same as in src/world.js

/** The floor as seen from above. Only redrawn when the map changes size. */
let plan = null;
function floor(w, h) {
  if (plan?.width === w && plan.height === h) return plan;
  plan = document.createElement('canvas');
  plan.width = w;
  plan.height = h;
  const g = plan.getContext('2d');
  g.setTransform(w / 1600, 0, 0, h / 720, 0, (-185 * h) / 720);
  const base = g.createLinearGradient(0, 185, 0, 905);
  base.addColorStop(0, '#2c7d6d');
  base.addColorStop(1, '#1b5448');
  g.fillStyle = base;
  g.fillRect(0, 0, 1600, 910);
  g.strokeStyle = 'rgba(4,30,25,.4)';
  g.lineWidth = 4;
  g.beginPath();
  for (let x = 200; x < 1600; x += 200) { g.moveTo(x, 0); g.lineTo(x, 910); }
  for (let y = 360; y < 900; y += 180) { g.moveTo(0, y); g.lineTo(1600, y); }
  g.stroke();
  g.strokeStyle = 'rgba(255,207,51,.6)';
  g.lineWidth = 10;
  g.strokeRect(30, 212, 1540, 662);
  for (const s of stations) { g.fillStyle = 'rgba(5,28,24,.42)'; g.beginPath(); g.roundRect(s.x - 108, s.y - 84, 216, 168, 22); g.fill(); }
  return plan;
}

/** The map still shows the snacks, but not you. */
function noSignal(now) {
  for (let i = 0; i < 90; i++) { const r = Math.random(); c.fillStyle = `rgba(${r < 0.5 ? '255,255,255' : '4,24,20'},${0.1 + Math.random() * 0.2})`; c.fillRect(Math.random() * 1600, 185 + Math.random() * 720, 30 + Math.random() * 170, 5 + Math.random() * 9); }
  if ((now * 1.4) % 1 > 0.72) return;
  c.font = '700 150px "DIN Condensed", "Roboto Condensed", "Arial Narrow", sans-serif';
  c.textAlign = 'center';
  c.lineJoin = 'round';
  c.lineWidth = 26;
  c.strokeStyle = '#1b1410';
  c.strokeText('WHERE ARE YOU?', 800, 600);
  c.fillStyle = '#ff8a5a';
  c.fillText('WHERE ARE YOU?', 800, 600);
}

function draw(ms) {
  requestAnimationFrame(draw);
  const now = ms / 1000;
  const dt = Math.min(0.1, now - last);
  last = now;
  const clock = $('clock');
  clock.hidden = !view || where?.t == null || !['play', 'final'].includes(view.phase);
  if (!clock.hidden) { clock.textContent = where.t; clock.classList.toggle('hot', where.t <= 10); }
  $('cut').disabled = Boolean(where?.j) || !view?.scans;
  $('face').classList.toggle('walking', angle !== null);
  if ($('frame').hidden || !view) return;
  const w = Math.round(map.clientWidth * devicePixelRatio);
  const h = Math.round(map.clientHeight * devicePixelRatio);
  if (!w || !h) return;
  if (map.width !== w || map.height !== h) { map.width = w; map.height = h; }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(floor(w, h), 0, 0);
  c.setTransform(w / 1600, 0, 0, h / 720, 0, (-185 * h) / 720);
  const zone = { left: [0, 540], right: [1060, 1600], middle: [530, 1070] }[view.order?.type];
  if (zone) {
    c.save();
    c.beginPath();
    c.rect(zone[0], 185, zone[1] - zone[0], 720);
    c.clip();
    c.fillStyle = `rgba(255,214,60,${0.42 + 0.14 * Math.sin(now * 9)})`;
    c.fillRect(0, 185, 1600, 720);
    c.strokeStyle = 'rgba(255,240,170,.4)';
    c.lineWidth = 34;
    c.beginPath();
    for (let x = -800 + ((now * 90) % 100); x < 1700; x += 100) { c.moveTo(x, 905); c.lineTo(x + 720, 185); }
    c.stroke();
    c.restore();
  }
  const steal = view.role === 'thief' && view.phase !== 'hide' && !view.order;
  const goal = steal ? stations[view.snack] : null;
  if (where?.x != null) {
    // Your own box answers at once on your phone. What the server says then corrects it gently.
    const ice = view.twist?.id === 'ice'; // nobody can predict that
    const walking = !ice && angle !== null && ['play', 'final'].includes(view.phase);
    dot.v = Math.min(SPEED, Math.max(0, (dot.v ?? 0) + (walking ? 1 : -1) * 1700 * dt));
    if (walking) dot.a = angle;
    const jump = dot.x === null || Math.hypot(where.x - dot.x, where.y - dot.y) > 260;
    const k = jump ? 1 : 1 - Math.exp(-dt * (ice ? 14 : dot.v ? 3.5 : 9));
    const ahead = jump ? 0 : dot.v * 0.06; // the news is always a little old
    const go = (v, to, unit) => (jump ? to : v + unit * dot.v * dt + (to + unit * ahead - v) * k);
    dot.x = Math.min(1540, Math.max(60, go(dot.x, where.x, Math.cos(dot.a ?? 0))));
    dot.y = Math.min(850, Math.max(250, go(dot.y, where.y, Math.sin(dot.a ?? 0))));
    dot.d += (where.d - dot.d) * Math.min(1, dt * 12);
    const t = dot.trail.at(-1);
    if (!t || Math.hypot(t.x - dot.x, t.y - dot.y) > 34) dot.trail.push({ x: dot.x, y: dot.y, at: now });
    dot.trail = dot.trail.filter((p) => now - p.at < 1.6);
  } else { dot.x = null; dot.trail = []; }
  stations.forEach((s, i) => {
    const wanted = goal === s;
    if (wanted) {
      const grow = 9 + 9 * Math.sin(now * 6);
      c.fillStyle = '#ffd23a';
      c.strokeStyle = '#fff';
      c.lineWidth = 9;
      c.beginPath();
      c.roundRect(s.x - 108 - grow, s.y - 84 - grow, 216 + grow * 2, 168 + grow * 2, 26);
      c.fill();
      c.stroke();
    }
    c.globalAlpha = wanted || !steal ? 1 : 0.5;
    const size = wanted ? 158 : 128;
    if (icons[i].width) c.drawImage(icons[i], s.x - size / 2, s.y - size / 2, size, size);
    c.globalAlpha = 1;
  });
  if (dot.x === null) { if (view.twist?.id === 'blind') noSignal(now); return; }
  for (const p of dot.trail) { c.fillStyle = `rgba(255,232,150,${0.4 * (1 - (now - p.at) / 1.6)})`; c.beginPath(); c.arc(p.x, p.y, 15, 0, 7); c.fill(); }
  const { x } = dot;
  const y = dot.y - 20 - (angle !== null ? Math.abs(Math.sin(now * 11)) * 11 : 0);
  const pulse = (now * 0.9) % 1;
  c.strokeStyle = `rgba(255,222,90,${1 - pulse})`;
  c.lineWidth = 10;
  c.beginPath();
  c.arc(x, y, 58 + pulse * (view.phase === 'hide' ? 200 : 70), 0, 7);
  c.stroke();
  c.fillStyle = '#ffd23a';
  c.strokeStyle = '#1b1410';
  c.lineWidth = 9;
  c.beginPath();
  c.arc(x, y, 60, 0, 7);
  c.fill();
  c.stroke();
  if (portrait?.img.width) c.drawImage(portrait.img, x - 46, y - 46, 92, 87);
  if (dot.d > 0.03) {
    for (const [width, color] of [[30, '#1b1410'], [18, '#b9ef72']]) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, 80, -Math.PI / 2, -Math.PI / 2 + dot.d * Math.PI * 2); c.stroke(); }
  }
}

// ---------- controls ----------

let angle = null;
let sentAngle = null;
let origin = null;
const keys = new Set();

const steer = (a) => { const was = angle; angle = a; if (a === null || was === null) flush(); }; // starting and stopping cannot wait
function flush() {
  const turned = angle === null || sentAngle === null ? angle !== sentAngle : Math.abs(Math.atan2(Math.sin(angle - sentAngle), Math.cos(angle - sentAngle))) > 0.03;
  if (!turned) return;
  sentAngle = angle;
  send({ t: 'move', a: angle === null ? null : Math.round(angle * 100) / 100 });
}
const knob = (x, y) => { $('knob').style.transform = `translate(${x}px, ${y}px)`; };
function release() {
  origin = null;
  $('stick').classList.remove('held');
  keys.clear();
  knob(0, 0);
  steer(null);
}

const stick = $('stick');
function settle() {
  const r = stick.getBoundingClientRect();
  for (const part of [$('knob'), $('ring')]) { part.style.left = `${origin.x - r.left}px`; part.style.top = `${origin.y - r.top}px`; }
}
stick.addEventListener('pointerdown', (e) => {
  stick.setPointerCapture(e.pointerId);
  // The stick comes to the thumb, so nobody has to look for it.
  origin = { id: e.pointerId, x: e.clientX, y: e.clientY };
  settle();
  stick.classList.add('held');
  knob(0, 0);
});
stick.addEventListener('pointermove', (e) => {
  if (origin?.id !== e.pointerId) return;
  let dx = e.clientX - origin.x;
  let dy = e.clientY - origin.y;
  const d = Math.hypot(dx, dy);
  if (d > 46) { // the stick is pulled along, so turning back answers at once however far the thumb has gone
    const k = 46 / d;
    origin.x = e.clientX - dx * k;
    origin.y = e.clientY - dy * k;
    dx *= k;
    dy *= k;
    settle();
  }
  knob(dx, dy);
  steer(d < 8 ? null : Math.atan2(dy, dx));
});
for (const type of ['pointerup', 'pointercancel']) stick.addEventListener(type, (e) => { if (origin?.id === e.pointerId) release(); });

const hop = () => { send({ t: 'hop' }); navigator.vibrate?.(25); };
$('hop').addEventListener('pointerdown', hop);
$('hop').addEventListener('click', (e) => { if (e.detail === 0) hop(); }); // keyboard users

let finger = null;
let pull = { x: 0, y: 0 };
const track = $('track');
const shine = (e) => { const r = track.getBoundingClientRect(); $('spot').style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`; };
track.addEventListener('pointerdown', (e) => { track.setPointerCapture(e.pointerId); finger = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp }; shine(e); track.classList.add('held'); });
track.addEventListener('pointermove', (e) => {
  if (finger?.id !== e.pointerId) return;
  shine(e);
  // Slow fingers aim precisely, quick ones cross the whole floor.
  const dx = e.clientX - finger.x;
  const dy = e.clientY - finger.y;
  const speed = Math.hypot(dx, dy) / Math.max(4, e.timeStamp - finger.at);
  finger.at = e.timeStamp;
  const gain = (1500 / Math.min(700, track.clientWidth)) * (0.6 + Math.min(1.3, speed * 0.9));
  pull.x += dx * gain;
  pull.y += dy * gain;
  finger.x = e.clientX;
  finger.y = e.clientY;
});
for (const type of ['pointerup', 'pointercancel']) track.addEventListener(type, () => { finger = null; track.classList.remove('held'); });
const cut = () => { aim(); send({ t: 'open' }); navigator.vibrate?.(40); };
function aim() {
  if (!pull.x && !pull.y) return;
  send({ t: 'aim', x: Math.round(pull.x), y: Math.round(pull.y) });
  pull = { x: 0, y: 0 };
}
$('cut').addEventListener('pointerdown', () => { if (!$('cut').disabled) cut(); });
$('cut').addEventListener('click', (e) => { if (e.detail === 0) cut(); });
$('ready').addEventListener('click', () => send({ t: 'ready' }));

// Arrow keys and space also work, for a player on a laptop.
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function arrows() {
  const [x, y] = [...keys].reduce(([a, b], k) => [a + ARROWS[k][0], b + ARROWS[k][1]], [0, 0]);
  return { x, y };
}
addEventListener('keydown', (e) => {
  if (!view || $('app').hidden) return;
  if (e.key === ' ' && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { if (!$('walk').hidden) hop(); else if (!$('inspect').hidden) cut(); }
  if (!ARROWS[e.key]) return;
  e.preventDefault();
  keys.add(e.key);
  if (!$('walk').hidden) { const { x, y } = arrows(); steer(x || y ? Math.atan2(y, x) : null); }
});
addEventListener('keyup', (e) => {
  if (!keys.delete(e.key) || $('walk').hidden) return;
  const { x, y } = arrows();
  steer(x || y ? Math.atan2(y, x) : null);
});
setInterval(() => {
  flush();
  if (!$('inspect').hidden && keys.size) { const { x, y } = arrows(); pull.x += x * 9; pull.y += y * 9; }
  aim();
}, 16);
addEventListener('blur', release);
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---------- connection ----------

function showJoin(problem = '') {
  token = null;
  view = null;
  store.set(null);
  $('app').hidden = true;
  $('join').hidden = false;
  $('problem').textContent = problem;
  $('roomrow').hidden = !serverless || Boolean(room);
  $('room').required = serverless && !room;
  points = null;
  document.body.dataset.role = '';
  delete document.body.dataset.order;
}

const ON = {
  welcome(m) { token = m.token; store.set(token); wantedName = null; stations = m.stations; plan = null; sentAngle = null; $('name').blur(); },
  state(m) { view = m.d; render(); },
  w(m) { where = m.d; },
  gone() { showJoin(); },
  error(m) { wantedName = null; $('problem').textContent = m.text; },
  buzz(m) {
    navigator.vibrate?.({ snack: 60, caught: [30, 20, 30, 20, 30, 20, 30, 90, 350, 120, 180], bait: [60, 50, 60, 50, 60, 50, 200], moved: [40, 40, 40] }[m.d] ?? 50);
    if (m.d === 'moved') { dot.x = null; $('pop').innerHTML = '<b>MOVED!</b>'; return; }
    if (m.d !== 'snack') return opened(m.d);
    document.body.classList.add('snack');
    setTimeout(() => document.body.classList.remove('snack'), 500);
  },
};

// ---------- somebody opens your box ----------

/**
 * Seen from inside the box. In a shift, the blade comes through the cardboard and Jacek looks in.
 * In the last shift his crane pulls you out. And as bait, the joke is on them.
 */
let over = null;
function opened(kind) {
  const boss = painted(jacek(), 'grab');
  const final = view?.phase === 'final';
  const me = view?.me.animal ?? 0;
  const box = $('grab');
  clearTimeout(over);
  const board = '<i class="board a"></i><i class="board b"></i><i class="slit"></i>';
  box.className = kind === 'bait' ? 'fooled' : final ? 'crane' : 'cut';
  box.innerHTML = {
    cut: `<i class="beam"></i><div class="boss">${boss}</div><div class="me">${animal(me)}<i class="sweat"></i><i class="sweat"></i></div>${board}<div class="knife">${cutter()}</div><strong>CAUGHT!</strong>`,
    crane: `<i class="beam"></i><div class="boss">${boss}</div><div class="crate">${peeking(me)}</div><div class="hook open">${claw()}</div><div class="hook shut">${claw(true)}</div><strong>RECYCLED!</strong>`,
    fooled: `<i class="beam"></i><div class="me">${animal(me)}<i class="tongue"></i></div>${board}<div class="knife">${cutter()}</div>${Array.from({ length: 22 }, (_, i) => `<i class="bit" style="--i:${i};--x:${((i * 37) % 100) - 50};--c:${['#ffd23a', '#ff6a3d', '#6cc43c', '#5fd0ff', '#fff'][i % 5]}"></i>`).join('')}<strong>FOOLED YOU!</strong>`,
  }[box.className];
  box.hidden = false;
  over = setTimeout(() => { box.hidden = true; box.innerHTML = ''; }, 2900);
}

let retry = null;
function connect() {
  clearTimeout(retry);
  if (serverless && !room) return;
  const mine = openLink('phone', room);
  link = mine;
  mine.onopen = () => {
    $('offline').hidden = true;
    if (token) send({ t: 'back', token });
    else if (wantedName) send({ t: 'join', name: wantedName });
  };
  mine.onmessage = (m) => { if (link === mine) ON[m.t]?.(m); };
  mine.onclose = (reason) => {
    if (link !== mine) return;
    if (reason === 'room' && !view) { // a wrong or an old code
      wantedName = null;
      room = '';
      showJoin('There is no such room. Check the code on the big screen.');
      return;
    }
    $('offline').hidden = false;
    retry = setTimeout(connect, 1000);
  };
}
// Phones drop the connection when the screen locks, sometimes without noticing.
document.addEventListener('visibilitychange', () => {
  release();
  if (document.hidden) return;
  stayAwake();
  const old = link;
  connect();
  if (old !== link) old?.close();
});
const stayAwake = () => navigator.wakeLock?.request('screen').catch(() => {});
addEventListener('hashchange', () => location.reload());

$('join').addEventListener('submit', (e) => {
  e.preventDefault();
  $('problem').textContent = '';
  wantedName = $('name').value;
  stayAwake();
  if (serverless && !room) {
    room = cleanCode($('room').value);
    if (room.length < 5) { room = ''; $('problem').textContent = 'The code has five letters or digits.'; return; }
    history.replaceState(null, '', `#${room}`);
    connect();
  } else if (link?.isOpen) send({ t: 'join', name: wantedName });
  if (!link?.isOpen) $('problem').textContent = 'Connecting…';
});

$('art').innerHTML = painted(jacek(), 'join');
$('blade').innerHTML = cutter();
document.querySelector('h1 span').innerHTML = [...'Pudełko'].map((l, i) => `<i style="--i:${i}">${l}</i>`).join('');
if (!token) showJoin();
connect();
requestAnimationFrame(draw);
