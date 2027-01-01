import { ANIMALS, animal, closedBox, cutter, jacek, megaphone, peeking, snack, twistArt } from './art.js';
import { Sound, recorded, rehearse } from './audio.js';
import { LENGTH, SPEECH } from './filmscore.js';
import { createIntro } from './intro.js';
import { openLink, serverless } from './link.js';
import { createScene, pace } from './scene.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const store = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

let link = null;
let hello = null;
let state = null; // what is on the screen
let coming = null; // what will be, once the flaps are shut
let sound = null;
let line = null;
let order = null;
let address = 0;
let secondsLeft = null;
let longest = 0;
let visit = null;
let trapped = false;
const scene = createScene($('floor'), $('fx'));
const send = (m) => link?.send(m);
const player = (id) => state.players.find((p) => p.id === id);

// ---------- panels ----------

const RULES = [
  ['You are the thieves', 'Every player is an animal with a serious snack problem.', () => `<div class="pic p1">${[0, 2, 1].map((a, i) => animal(a).replace('<svg', `<svg style="--i:${i}"`)).join('')}</div>`],
  ['Hide in a box', 'All boxes look alike. The map on your phone shows which one is yours.', () => `<div class="pic p2">${closedBox()}${peeking(5)}${closedBox()}</div>`],
  ['Steal, or inspect', 'Stand still at your snack to steal it. The inspector looks for boxes that act like animals.', () => `<div class="pic p3">${snack(1)}${closedBox()}${cutter()}</div>`],
  ['Obey Jacek', 'When he shouts an order, real boxes obey. Get caught, and you become bait: now you want to be opened!', () => `<div class="pic p4">${jacek()}${megaphone()}</div>`],
];

function qrSvg(rows) {
  const d = rows.flatMap((r, y) => [...r].map((c, x) => (c === '1' ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return `<svg viewBox="-3 -3 35 35" shape-rendering="crispEdges" role="img" aria-label="QR code to join"><path d="${d}"/></svg>`;
}

const scoreRow = (r, i, { gain = false, from = 0 } = {}) => {
  const p = player(r.id);
  if (!p) return '';
  const best = Math.max(1, state.ranking[0].score);
  return `<div class="label score ${r.place === 1 ? 'top' : ''}" style="--i:${i};--from:${from};--w:${r.score / best};--c:${ANIMALS[p.animal].color}"><i>${r.place}</i>${animal(p.animal)}<span>${esc(p.name)}</span>${gain && r.gain ? `<em>+${r.gain}</em>` : ''}<b data-to="${r.score}" data-from="${gain ? r.score - r.gain : r.score}">${gain ? r.score - r.gain : r.score}</b></div>`;
};

const PANELS = {
  lobby() {
    const here = state.players.filter((p) => p.online).length;
    const need = state.min - here;
    const j = hello.join[address % hello.join.length];
    const note = state.countdown !== null ? `Starting in ${state.countdown}…` : need > 0 ? `${need} more ${need === 1 ? 'player' : 'players'} needed` : 'Press Ready on every phone, or start here';
    return `<div class="lobby"><div class="label taped join"><h2>Scan to get in a box</h2>${j.qr ? qrSvg(j.qr) : ''}<p>${esc(j.url.replace(/^https?:\/\//, ''))}</p>${j.code ? `<p>Room <b>${esc(j.code)}</b></p>` : '<p>Use the same Wi-Fi</p>'}
      ${hello.join.length > 1 ? '<button data-do="address">Not loading? Try another address</button>' : ''}</div>
    <div class="side"><h1 class="logo" aria-label="Jacek Pudełko"><b>Jacek</b>${[...'Pudełko'].map((l, i) => `<span style="--i:${i}">${l}</span>`).join('')}</h1><p class="tagline">One of these boxes is you.</p>
      <div class="crew">${Array.from({ length: state.max }, (_, i) => {
        const p = state.players[i];
        if (!p) return `<div class="slot free">${i < state.min ? 'Waiting…' : 'Free box'}</div>`;
        return `<section style="--i:${i}" data-key="${p.id}" class="label slot ${p.ready ? 'ready' : ''} ${p.online ? '' : 'off'}">${animal(p.animal)}<span>${esc(p.name)}<small>${p.robot ? 'Robot' : !p.online ? 'Phone asleep' : p.ready ? 'Ready' : 'Not ready'}</small></span><button data-do="remove" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">✕</button></section>`;
      }).join('')}</div>
      <div class="row"><button class="btn" data-do="start" ${need > 0 ? 'disabled' : ''}>Start</button><button class="btn plain" data-do="robot" ${state.players.length >= state.max ? 'disabled' : ''}>Add a robot</button><span>${note}</span></div></div></div>`;
  },
  rules() {
    const [title, text, pic] = RULES[state.step];
    return `<div class="center"><div class="label taped rule" data-key="rule${state.step}">${pic()}<div><h2>${title}</h2><p>${text}</p></div></div></div>`;
  },
  card() {
    const p = player(state.inspector);
    return state.final || !p
      ? `<div class="center"><div class="label taped card">${jacek()}<h2>The last shift</h2><p>Snacks are worth double. Break an order, and you are out.</p></div></div>`
      : `<div class="center"><div class="label taped card">${animal(p.animal)}<p>Shift ${state.round} of ${state.rounds}. Tonight’s inspector:</p><h2>${esc(p.name)}</h2>${cutter()}</div></div>`;
  },
  twist: () => `<div class="center"><div class="label taped notice">${twistArt(state.twist.id)}<div><p>${state.final ? 'The last shift' : 'Tonight'}</p><h2>${state.twist.title}</h2><p>${state.twist.text}</p></div></div></div>`,
  hide: () => `<div class="center dark"><h2>Find your box</h2><p>${state.twist?.id === 'blind' ? 'Your phone cannot help you.' : 'The map on your phone shows where you are.'}</p></div>`,
  board() {
    // Everybody starts where they stood before this shift and then climbs or sinks.
    const before = [...state.ranking].sort((a, b) => (b.score - b.gain) - (a.score - a.gain)).map((r) => r.id);
    return `<div class="center"><div class="scores moving"><h2>${state.final ? 'After the last shift' : `After shift ${state.round}`}</h2>${state.ranking.map((r, i) => scoreRow(r, i, { gain: true, from: before.indexOf(r.id) - i })).join('')}</div></div>`;
  },
  awards: () => `<div class="center"><div class="awards">${state.awards.map((a, i) => `<div class="label taped award" style="--i:${i}"><div class="who">${a.ids.map((id) => animal(player(id).animal)).join('')}</div><h3>${a.title}</h3><p>${a.ids.map((id) => esc(player(id).name)).join(', ')}</p><p>${a.text}</p></div>`).join('')}</div></div>`,
  podium() {
    const list = state.ranking.filter((r) => player(r.id));
    const step = (r, order) => {
      if (!r) return '<div></div>';
      const p = player(r.id);
      const k = Math.min(r.place, 3) - 1;
      return `<div class="step" style="order:${order};--h:${[17, 12, 8.5][k]};--s:${[19, 15, 13][k]};--d:${[1.1, 0.6, 0.1][k]}s">${peeking(p.animal)}<div><h2>${esc(p.name)}</h2><strong>${r.score}</strong></div></div>`;
    };
    const rest = list.slice(3);
    return `<div class="podium ${rest.length ? '' : 'solo'}"><div class="steps">${step(list[0], 2)}${step(list[1], 1)}${step(list[2], 3)}</div>${rest.length ? `<div class="rest">${rest.map((r, i) => scoreRow(r, i)).join('')}</div>` : ''}</div>`;
  },
};

/** Changes only what differs, so that running animations are not started again. */
function morph(from, to) {
  const a = [...from.childNodes];
  const b = [...to.childNodes];
  b.forEach((n, i) => {
    const old = a[i];
    if (!old) return from.append(n);
    if (old.nodeType !== n.nodeType || old.nodeName !== n.nodeName || old.dataset?.key !== n.dataset?.key) return old.replaceWith(n);
    if (n.nodeType === 3) { if (old.data !== n.data) old.data = n.data; return; }
    for (const { name, value } of [...n.attributes]) if (old.getAttribute(name) !== value) old.setAttribute(name, value);
    for (const { name } of [...old.attributes]) if (!n.hasAttribute(name)) old.removeAttribute(name);
    morph(old, n);
  });
  a.slice(b.length).forEach((n) => n.remove());
}

function countUp() {
  const all = [...$('panel').querySelectorAll('b[data-to]')].filter((b) => b.dataset.to !== b.dataset.from);
  if (!all.length) return;
  const began = performance.now() + 700;
  let ticks = 0;
  const run = () => {
    const k = Math.min(1, Math.max(0, (performance.now() - began) / 800));
    for (const b of all) b.textContent = Math.round(+b.dataset.from + (b.dataset.to - b.dataset.from) * (1 - (1 - k) ** 3));
    if (k * 9 > ticks) { ticks++; sound?.fx('count'); }
    if (k < 1 && all[0].isConnected) requestAnimationFrame(run);
  };
  run();
}

let shown = '';
let shownPhase = '';
function render() {
  const html = PANELS[state.phase]?.() ?? '';
  if (html !== shown) {
    const t = document.createElement('template');
    t.innerHTML = html;
    if (shownPhase === state.phase) morph($('panel'), t.content);
    else { $('panel').replaceChildren(t.content); if (state.phase === 'board') countUp(); }
    shown = html;
    shownPhase = state.phase;
  }
  const on = state.twist && ['play', 'final'].includes(state.phase);
  $('tonight').hidden = !on;
  if (on) $('tonight').innerHTML = `${twistArt(state.twist.id)}<b>${state.twist.title}</b> ${state.twist.text}`;
  $('skip').hidden = state.phase !== 'rules';
  $('stop').hidden = state.phase === 'lobby';
  $('again').hidden = state.phase !== 'lobby';
  const p = state.inspector && ['play', 'hide', 'reveal'].includes(state.phase) && player(state.inspector);
  const total = state.players.filter((q) => q.status && q.status !== 'inspector').length + 2;
  const status = p ? `${animal(p.animal)}<div><b>${esc(p.name)}</b><div class="blades">${Array.from({ length: total }, (_, i) => cutter(i >= state.scans)).join('')}</div></div>`
    : state.phase === 'final' ? `<div><b>${state.players.filter((q) => q.status === 'thief').length} still hiding</b></div>` : '';
  const t = document.createElement('template');
  t.innerHTML = status;
  morph($('status'), t.content);
  music();
}

function music() {
  if (!sound || !state || film) return;
  const { phase } = state;
  if (phase === 'final') return sound.play('final', { rate: secondsLeft !== null && secondsLeft <= 15 ? 1.06 : 1, tension: secondsLeft === null ? 0 : secondsLeft <= 15 ? 3 : secondsLeft <= 35 ? 2 : 1 });
  if (['hide', 'play', 'reveal', 'card', 'twist'].includes(phase)) {
    const t = phase === 'play' ? secondsLeft ?? 99 : 99;
    return sound.play('sneak', { rate: t <= 15 ? 1.12 : 1, tension: t <= 15 ? 3 : t <= 30 ? 2 : t <= 46 ? 1 : 0 });
  }
  sound.play(phase === 'board' ? 'board' : phase === 'awards' || phase === 'podium' ? 'win' : 'lobby');
}

// ---------- narration ----------

const words = (text) => text.split(' ').map((w, i) => `<i style="--i:${i}">${esc(w)} </i>`).join('');

async function narrate(next) {
  line = next;
  if (film) return; // he speaks when the film is over
  const caption = $('caption');
  if (!order || next.shout) { caption.innerHTML = words(next.text); caption.classList.remove('quiet'); }
  if (!sound) return;
  document.body.classList.remove('talking');
  await sound.say(next, { on: $('talk').checked, names: hello.speaksNames }, () => document.body.classList.add('talking'));
  send({ t: 'ack', id: next.id });
  if (line !== next) return;
  document.body.classList.remove('talking');
  setTimeout(() => { if (line === next && !order) caption.classList.add('quiet'); }, 1500);
}

// ---------- messages from the warehouse ----------

/** Scenes that begin behind closed flaps. In the others the lights change instead. */
const FLAPS = ['rules', 'card', 'twist', 'board', 'awards', 'podium', 'lobby'];
function change(next) {
  if (coming) { coming = next; return; }
  if (!state || state.phase === next.phase || !FLAPS.includes(next.phase)) { show(next); return; }
  coming = next;
  const doors = $('doors');
  doors.classList.remove('go');
  void doors.offsetWidth;
  doors.classList.add('go');
  sound?.fx('flaps');
  setTimeout(() => { const s = coming; coming = null; show(s); }, 290);
}
function show(next) {
  const before = state;
  state = next;
  scene.state(next);
  if (before && next.phase === 'lobby' && next.players.length > before.players.length) sound?.fx('join');
  if (before?.phase !== next.phase && next.phase === 'podium') {
    for (const wait of [1900, 3100, 5200]) setTimeout(() => { if (state.phase === 'podium') scene.confetti(wait === 1900 ? 220 : 120); }, wait);
  }
  render();
}

const ON = {
  hello(m) {
    hello = m;
    line = m.line;
    scene.setStations(m.stations);
  },
  join(m) { hello.join = m.d; address = 0; if (state) render(); },
  state(m) { change(m.d); },
  f(m) {
    scene.frame(m.d, m.s);
    const { t } = m.d;
    if (t === secondsLeft) return;
    secondsLeft = t;
    const clock = $('clock');
    clock.hidden = t === null;
    if (t === null) { longest = 0; return; }
    clock.textContent = t;
    clock.style.setProperty('--left', t / (longest = Math.max(t, longest)));
    clock.classList.toggle('hot', t <= 10);
    if (t <= 10 && t > 0) {
      clock.classList.remove('tick');
      void clock.offsetWidth;
      clock.classList.add('tick');
      sound?.fx('tick');
    }
    music();
  },
  line(m) { narrate(m.d); },
  order(m) {
    const was = order;
    order = m.d;
    scene.order(order);
    document.body.classList.toggle('shouting', Boolean(order));
    const caption = $('caption');
    caption.classList.toggle('order', Boolean(order));
    if (order) { caption.innerHTML = words(order.text); caption.classList.remove('quiet'); sound?.fx('whistle'); } else if (was) {
      const text = trapped ? 'I did not say “Jacek says”.' : 'Thank you. Carry on.';
      trapped = false;
      caption.textContent = text;
      setTimeout(() => { if (!order && caption.textContent === text) caption.classList.add('quiet'); }, 2500);
      sound?.fx('relax');
    }
    sound?.freeze(order?.type === 'freeze');
  },
  trap() { trapped = true; },
  shuffle() { scene.shuffle(); sound?.fx('shuffle'); },
  world() { scene.world(); },
  phase(m) {
    if (m.d === 'hide') sound?.fx('off');
    if (m.d === 'play' || m.d === 'final') sound?.fx('lights');
    if (m.d === 'podium') setTimeout(() => sound?.fx('fanfare'), 300);
  },
  open(m) {
    const { kind, id, x } = m.d;
    const crane = kind === 'caught' && state?.phase === 'final';
    scene.open({ ...m.d, crane });
    sound?.fx('cut');
    setTimeout(() => sound?.fx(kind), 230);
    if (crane) setTimeout(() => sound?.fx('crane'), 650);
    const p = id && player(id);
    if (!p) return;
    // He appears on the side where nothing is happening.
    $('gotcha').innerHTML = `<div class="${x > 800 ? 'from-left' : 'from-right'} ${kind === 'bait' ? 'fooled' : ''}">${jacek()}<div class="poster">${animal(p.animal)}<p>${esc(p.name)}</p><b>${kind === 'bait' ? 'BAIT!' : crane ? 'RECYCLED' : 'CAUGHT!'}</b></div></div>`;
    clearTimeout(visit);
    visit = setTimeout(() => { $('gotcha').innerHTML = ''; }, 2400);
  },
  snack(m) { scene.snack(m.d); sound?.fx('snack'); },
  reveal(m) { scene.reveal(m.d); },
  sound(m) { sound?.fx(m.d); },
};

function connect() {
  link = openLink('screen');
  link.onopen = () => { $('offline').hidden = true; send({ t: 'screen' }); };
  link.onmessage = (m) => ON[m.t]?.(m);
  link.onclose = () => { $('offline').hidden = false; setTimeout(connect, 1500); };
}

// ---------- the opening film ----------

let film = null;
const intro = createIntro($('film').firstElementChild);
const words4film = new Map(); // recordings, fetched before the first click
recorded.then((files) => {
  for (const [, text] of SPEECH) if (files[text]) words4film.set(text, fetch(`voice/${files[text]}`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
});

async function playFilm() {
  if (film) return;
  film = { stop() {} };
  const mine = film;
  sound.hush?.();
  sound.stop();
  $('film').hidden = false;
  $('stage').style.visibility = 'hidden'; // no need to animate what nobody can see
  const soon = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms, null))]);
  await soon(sound.ctx.resume(), 600);
  const lines = $('talk').checked ? (await soon(Promise.all(SPEECH.map(async ([at, text, shout]) => {
    const data = await words4film.get(text);
    return data && [at, await sound.ctx.decodeAudioData(data.slice(0)), shout];
  })), 1500).catch(() => null) ?? []).filter(Boolean) : [];
  if (film !== mine) return;
  mine.stop = sound.film(lines);
  mine.from = performance.now() + 120;
}
function endFilm() {
  if (!film) return;
  film.stop();
  film = null;
  $('film').hidden = true;
  $('stage').style.visibility = '';
  const doors = $('doors');
  doors.classList.remove('go');
  void doors.offsetWidth;
  doors.classList.add('open');
  setTimeout(() => doors.classList.remove('open'), 700);
  sound.fx('flaps');
  music();
  if (line) narrate(line);
}

// ---------- each frame ----------

const face = $('monitor').style;
let mouth = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  pace.tick(ms);
  if (film) {
    if (!film.from) return;
    const t = Math.max(0, (ms - film.from) / 1000);
    // A game that starts meanwhile matters more.
    if (t >= LENGTH || state?.phase !== 'lobby') endFilm(); else return intro.paint(t);
  }
  const talking = document.body.classList.contains('talking');
  const level = sound && talking ? sound.mouth || Math.abs(Math.sin(ms / 70)) * 0.7 : 0;
  mouth += (level - mouth) * 0.45;
  face.setProperty('--m', mouth.toFixed(2));
  const { cursor } = scene; // Jacek watches the inspector work
  face.setProperty('--lx', (cursor ? (cursor.x - 500) / 800 : Math.sin(ms / 1700)).toFixed(2));
  face.setProperty('--ly', cursor ? (cursor.y / 900).toFixed(2) : '0');
  scene.draw(ms, sound?.beat ?? 0);
}

// ---------- controls ----------

$('panel').onclick = (e) => {
  const b = e.target.closest('[data-do]');
  if (!b) return;
  if (b.dataset.do === 'address') { address++; render(); } else send({ t: b.dataset.do, id: b.dataset.id });
};
$('skip').onclick = () => send({ t: 'skip' });
$('talk').checked = store.get('jp-talk', '1') === '1';
$('talk').onchange = (e) => { store.set('jp-talk', e.target.checked ? '1' : '0'); if (!e.target.checked) sound?.hush?.(); };
$('volume').value = store.get('jp-volume', '50');
$('volume').oninput = (e) => { store.set('jp-volume', e.target.value); if (sound) sound.volume.gain.value = e.target.value / 100; };
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
let armed = null;
const disarm = () => { clearTimeout(armed); armed = null; $('stop').textContent = 'End game'; };
$('stop').onclick = () => {
  if (armed) { disarm(); send({ t: 'stop' }); return; }
  $('stop').textContent = 'Really end it?';
  armed = setTimeout(disarm, 3000);
};
let sleepy;
document.addEventListener('mousemove', () => {
  document.body.classList.add('awake');
  clearTimeout(sleepy);
  sleepy = setTimeout(() => document.body.classList.remove('awake'), 2500);
});

$('monitor').innerHTML = jacek();
$('horn').innerHTML = megaphone();
$('open').firstElementChild.innerHTML = jacek();
$('open').onclick = () => {
  const ctx = new AudioContext();
  ctx.resume();
  sound = new Sound(ctx);
  sound.volume.gain.value = $('volume').value / 100;
  sound.fx('lights');
  $('open').hidden = true;
  $('phonelink').hidden = true;
  sound.preload();
  navigator.wakeLock?.request('screen').catch(() => {});
  if (state?.phase === 'lobby') return playFilm();
  music();
  if (line) narrate(line);
};
$('film').onclick = endFilm;
addEventListener('keydown', (e) => { if (film && ['Escape', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); endFilm(); } });
$('again').onclick = () => { if (sound && state?.phase === 'lobby') playFilm(); };
if (serverless) { // the game lives in this page, so closing it ends the party
  $('phonelink').hidden = false;
  addEventListener('beforeunload', (e) => { if (state?.players.some((p) => !p.robot && p.online)) e.preventDefault(); });
}
rehearse(['intro', 'lobby', 'sneak', 'board', 'final', 'win']);
connect();
requestAnimationFrame(frame);
