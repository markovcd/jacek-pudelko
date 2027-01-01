// Plays the band, the warehouse noises and Jacek's voice. There are no samples: see band.js.
import { DRUMS, PLAYERS, SR, hall, makeDrum, makeNote } from './band.js';
import { spoken } from './spoken.js';
import { score } from './filmscore.js';
import { TUNES, notesAt } from './tunes.js';

/** Jacek's recorded lines: text to file. */
export const recorded = fetch('voice/lines.json').then((r) => r.json()).catch(() => ({}));

/** Recordings of single notes, shared by every Sound. They are made before they are needed. */
const shelf = new Map();
const key = (who, midi, seconds) => (midi === null ? who : `${who} ${midi} ${seconds.toFixed(2)}`);
function recording(who, midi, seconds) {
  const k = key(who, midi, seconds);
  if (!shelf.has(k)) shelf.set(k, midi === null ? makeDrum(who) : makeNote(who, midi, seconds));
  return shelf.get(k);
}
const stepOf = (tune) => 15 / tune.bpm;

/** Lets the band rehearse in small pieces, so that the page never stutters. */
export async function rehearse(names = Object.keys(TUNES), pause = true) {
  let since = performance.now();
  const jobs = new Map();
  for (const d of Object.keys(DRUMS)) jobs.set(d, [d, null, 0]);
  for (const name of names) {
    if (name === 'intro') { for (const [, who, midi, len] of score()) jobs.set(key(who, midi, len), [who, midi, len]); continue; }
    const t = TUNES[name];
    for (let i = 0; i < t.bars.length * 16 * t.leads.length; i++) for (const [who, midi, len] of notesAt(t, i, 3)) jobs.set(key(who, midi, len * stepOf(t)), [who, midi, len * stepOf(t)]);
  }
  for (const job of jobs.values()) {
    recording(...job);
    if (pause && performance.now() - since > 9) { await new Promise((r) => setTimeout(r, 4)); since = performance.now(); }
  }
  return jobs.size;
}

export class Sound {
  constructor(ctx) {
    this.ctx = ctx;
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const out = ctx.createDynamicsCompressor();
    out.threshold.value = -9;
    out.knee.value = 8;
    out.ratio.value = 10;
    out.attack.value = 0.004;
    out.release.value = 0.16;
    out.connect(ctx.destination);
    this.volume = gain(0.5, out);
    this.duck = gain(1, this.volume);
    this.sfx = gain(0.8, out);
    this.speech = gain(0.9, out);
    this.ears = ctx.createAnalyser(); // drives Jacek's mouth
    this.ears.fftSize = 512;
    this.speech.connect(this.ears);
    this.wave = new Float32Array(512);
    // Music and effects share the echo of the warehouse. It rings on when the band stops dead.
    const room = ([l, r]) => { const b = ctx.createBuffer(2, l.length, ctx.sampleRate); b.copyToChannel(l, 0); b.copyToChannel(r, 1); return b; };
    const ir = room(hall(ctx.sampleRate));
    const echo = (to) => { const c = ctx.createConvolver(); c.normalize = false; c.buffer = ir; c.connect(gain(0.5, to)); return c; };
    this.music = { dry: gain(1, this.duck), wet: gain(1, echo(this.duck)) };
    this.gate = { dry: gain(1, this.music.dry), wet: gain(1, this.music.wet) };
    this.effects = { dry: this.sfx, wet: echo(this.sfx) };
    // Jacek speaks from his booth, and shouts through a megaphone.
    const filter = (type, freq, db, to, q = 0.8) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.gain.value = db; f.Q.value = q; f.connect(to); return f; };
    const roomy = echo(this.speech);
    const talk = gain(1, this.speech);
    talk.connect(gain(0.1, roomy));
    this.booth = filter('highpass', 85, 0, filter('peaking', 230, 4, filter('peaking', 3200, 3, talk)));
    const shout = gain(0.9, this.speech);
    shout.connect(gain(0.4, roomy));
    const crush = ctx.createWaveShaper();
    crush.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.6) * 0.72);
    crush.oversample = '2x';
    crush.connect(filter('peaking', 1500, 6, filter('lowpass', 4300, 0, shout)));
    this.horn = filter('highpass', 380, 0, crush);
    this.tapes = new Map();
    this.rate = 1;
    this.tension = 0;
    this.saved = new Map();
  }

  /** How wide Jacek's mouth is right now, 0 to 1. */
  get mouth() {
    this.ears.getFloatTimeDomainData(this.wave);
    let sum = 0;
    for (const v of this.wave) sum += v * v;
    return Math.min(1, Math.sqrt(sum / 512) * 5);
  }

  // ---------- narration ----------

  async load(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    return this.ctx.decodeAudioData(await res.arrayBuffer());
  }

  /** Fetches the recorded lines beforehand, so that Jacek's orders come without delay. */
  async preload() {
    const files = await recorded;
    for (const [text, file] of Object.entries(files)) {
      if (!this.saved.has(text)) await this.load(`voice/${file}`).then((b) => this.saved.set(text, b), () => {});
    }
  }
  /** The recording of a line: from the shelf, or from the server if that can say names. */
  async voiceOf(line, names) {
    const file = (await recorded)[line.text];
    if (!this.saved.has(line.text) && !file && !names) throw new Error('not recorded');
    return this.saved.get(line.text) ?? this.load(file ? `voice/${file}` : `say?id=${line.id}`);
  }

  /** Speaks a line and resolves when it is over. A newer line cuts an older one off. */
  say(line, { on, names }, onStart) {
    this.hush?.();
    return new Promise((resolve) => {
      let over = false;
      let timer = null;
      let stop = null;
      const end = () => { if (over) return; over = true; clearTimeout(timer); stop?.(); this.talk(false); resolve(); };
      const wait = (ms) => { clearTimeout(timer); timer = setTimeout(end, ms); };
      this.hush = end;
      const begin = () => { onStart(); this.talk(on); };
      const silent = () => { begin(); wait(line.ms); };
      const browser = () => {
        const voices = (window.speechSynthesis?.getVoices() ?? []).filter((v) => v.lang.startsWith('en'));
        if (!voices.length) return silent();
        const u = new SpeechSynthesisUtterance(spoken(line.text));
        const began = performance.now();
        u.voice = voices.find((v) => /Google UK English Male|Ryan|Daniel|George/.test(v.name)) ?? voices[0];
        u.pitch = 0.8;
        u.onend = () => wait(Math.max(0, line.ms * 0.55 - (performance.now() - began)));
        u.onerror = () => wait(line.ms);
        this.utterance = u; // keeps Chrome from forgetting it before it ends
        stop = () => speechSynthesis.cancel();
        begin();
        wait(line.ms * 1.8 + 2500);
        speechSynthesis.speak(u);
      };
      if (!on) return silent();
      wait(line.ms * 1.8 + 3000);
      this.voiceOf(line, names).then((buffer) => {
        if (over) return;
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = 0.95;
        src.connect(line.shout ? this.horn : this.booth);
        src.onended = end;
        stop = () => { src.onended = null; src.stop(); };
        src.start();
        begin();
      }).catch(() => { if (!over) browser(); });
    });
  }

  talk(on) { this.duck.gain.setTargetAtTime(on ? 0.35 : 1, this.ctx.currentTime, 0.08); }

  // ---------- music ----------

  /** Changes the tune, or just its speed and how much of the band plays (0-3). */
  play(name, { rate = 1, tension = 0 } = {}) {
    this.rate = rate;
    this.tension = tension;
    const tune = TUNES[name];
    if (this.tune === tune) return;
    const now = this.ctx.currentTime;
    this.tune = tune;
    this.step = 0;
    this.next = now + (this.bus ? 0.25 : 0.1);
    const old = this.bus;
    if (old) {
      for (const g of [old.dry, old.wet]) g.gain.setTargetAtTime(0, now, 0.09);
      setTimeout(() => { old.dry.disconnect(); old.wet.disconnect(); }, 1200);
    }
    const part = (to) => { const g = this.ctx.createGain(); g.gain.value = tune.level; g.connect(to); return g; };
    this.bus = { dry: part(this.gate.dry), wet: part(this.gate.wet) };
    this.loop ??= setInterval(() => this.schedule(document.hidden ? 1.5 : 0.2), 40);
  }

  /** Plays the music of the opening film and the words over it. Returns a function that stops both. */
  film(lines) {
    const from = this.ctx.currentTime + 0.12;
    const part = (to) => { const g = this.ctx.createGain(); g.connect(to); return g; };
    const bus = { dry: part(this.duck), wet: part(this.music.wet) };
    for (const [at, who, midi, len, loud] of score()) this.sound(who, midi, len, from + at, loud, bus);
    const voices = [];
    for (const [at, buffer, shout] of lines) {
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const speed = shout ? 0.95 : 0.9; // a voice from a film trailer
      src.playbackRate.value = speed;
      src.connect(shout ? this.horn : this.booth);
      src.start(from + at);
      voices.push(src);
      for (const g of [bus.dry, bus.wet]) { g.gain.setTargetAtTime(0.5, from + at - 0.1, 0.08); g.gain.setTargetAtTime(1, from + at + buffer.duration / speed, 0.15); }
    }
    return () => {
      for (const v of voices) try { v.stop(); } catch { /* already over */ }
      for (const g of [bus.dry, bus.wet]) { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12); }
      setTimeout(() => { bus.dry.disconnect(); bus.wet.disconnect(); }, 2500);
    };
  }

  /** The band stops playing until the next play(). */
  stop() {
    clearInterval(this.loop);
    this.loop = null;
    this.tune = null;
    const old = this.bus;
    this.bus = null;
    if (!old) return;
    for (const g of [old.dry, old.wet]) g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    setTimeout(() => { old.dry.disconnect(); old.wet.disconnect(); }, 1200);
  }

  /** When Jacek shouts "freeze", the band freezes too. */
  freeze(on) { for (const g of [this.gate.dry, this.gate.wet]) g.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, on ? 0.012 : 0.05); }

  /** Position within the beat, 0 to 1, for things that bounce along. */
  get beat() {
    if (!this.tune) return 0;
    const b = (this.ctx.currentTime - this.next) / (stepOf(this.tune) / this.rate) + this.step;
    return ((b / 4) % 1 + 1) % 1;
  }

  schedule(ahead) {
    const now = this.ctx.currentTime;
    if (this.next < now - 0.5) this.next = now + 0.05;
    while (this.next < now + ahead) {
      const t = this.tune;
      const len = stepOf(t);
      const dur = len / this.rate;
      const swing = this.step % 4 === 2 ? t.swing * dur * 1.3 : this.step % 4 === 3 ? t.swing * dur * 0.6 : 0;
      for (const [who, midi, steps, loud] of notesAt(t, this.step, this.tension)) {
        // Nobody in a real band plays exactly on time or equally loud.
        const late = midi === null ? Math.random() * 0.004 : Math.random() * 0.009;
        this.sound(who, midi, steps * len, this.next + swing + late, loud * (0.92 + Math.random() * 0.16), this.bus);
      }
      this.step = (this.step + 1) % (t.bars.length * 16 * t.leads.length);
      this.next += dur;
    }
  }

  /** Plays one recorded note or drum. */
  sound(who, midi, seconds, at, loud = 1, to = this.effects, speed = 1) {
    const { level, hall: wet, pan } = (midi === null ? DRUMS : PLAYERS)[who];
    const k = key(who, midi, seconds);
    let tape = this.tapes.get(k);
    if (!tape) {
      const d = recording(who, midi, seconds);
      tape = this.ctx.createBuffer(1, d.length, SR);
      tape.copyToChannel(d, 0);
      this.tapes.set(k, tape);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = tape;
    src.playbackRate.value = speed;
    const g = this.ctx.createGain();
    g.gain.value = level * loud;
    const p = this.ctx.createStereoPanner();
    p.pan.value = pan;
    src.connect(g).connect(p).connect(to.dry);
    if (wet) { const send = this.ctx.createGain(); send.gain.value = wet; p.connect(send).connect(to.wet); }
    src.start(Math.max(0, at));
    return src;
  }

  // ---------- effects ----------

  /** A bouncy slide, such as a hop. */
  slide(from, to, len, level, at, type = 'sine') {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(this.sfx);
    o.start(at);
    o.stop(at + len + 0.02);
  }

  fx(name) {
    const t = this.ctx.currentTime + 0.01;
    const drum = (who, at = 0, loud = 1, speed = 1) => this.sound(who, null, 0, t + at, loud, this.effects, speed);
    const tune = (who, notes, gap, len, loud = 1) => notes.forEach((n, i) => n && this.sound(who, n, len, t + i * gap, loud));
    const chord = (who, notes, at, len, loud = 1) => notes.forEach((n) => this.sound(who, n, len, t + at, loud));
    ({
      hop: () => { const v = 0.9 + Math.random() * 0.25; this.slide(210 * v, 560 * v, 0.16, 0.16, t); drum('thud', 0.5, 0.45, v); },
      tick: () => drum('clock', 0, 2.6),
      snack: () => { for (let i = 0; i < 3; i++) drum('crunch', i * 0.11, 1 - i * 0.2, 0.9 + Math.random() * 0.3); tune('vibes', [79, 84, 88], 0.08, 0.3, 0.7); },
      cut: () => { drum('rip', 0, 1, 1.1); drum('thud', 0.2, 0.9); },
      caught: () => { drum('crash', 0, 0.8); tune('brass', [64, 68, 71, 76], 0.085, 0.13, 0.9); chord('brass', [64, 68, 71, 76], 0.36, 0.5, 0.6); },
      empty: () => { drum('spill', 0, 1.2); tune('trumpet', [58, 57, 56], 0.24, 0.2, 1); this.sound('trumpet', 55, 0.8, t + 0.72, 1.1); },
      crane: () => { drum('clunk', 0, 0.7, 1.3); drum('clang', 0.28, 0.7); this.slide(140, 520, 0.9, 0.09, t + 0.4, 'sawtooth'); drum('whoosh', 0.9, 1); },
      shuffle: () => { drum('whoosh', 0, 1.2, 0.7); drum('whoosh', 0.18, 1.2); tune('marimba', [88, 83, 79, 76, 81, 85], 0.06, 0.1, 0.9); drum('thud', 0.42, 0.9); },
      bait: () => { tune('marimba', [76, 72, 76, 72, 79, 84], 0.075, 0.1, 1.1); drum('crash', 0.45, 0.5); },
      whistle: () => { for (const d of [0, 0.17]) for (const f of [2300, 2390]) this.slide(f, f * 1.02, d ? 0.34 : 0.13, 0.05, t + d, 'square'); drum('thud', 0, 0.8); },
      relax: () => tune('vibes', [76, 71], 0.1, 0.3, 0.6),
      lights: () => { drum('clunk'); this.slide(95, 102, 0.5, 0.05, t + 0.05, 'sawtooth'); },
      off: () => { drum('clunk', 0, 1, 0.8); this.slide(180, 40, 0.7, 0.12, t, 'triangle'); },
      flaps: () => { drum('thud', 0.16, 0.7); drum('rip', 0.3, 0.22, 0.7); },
      join: () => { drum('thud', 0, 0.8, 1.2); tune('marimba', [67, 72, 79], 0.07, 0.1, 0.9); },
      count: () => tune('marimba', [84], 0, 0.1, 0.6),
      fanfare: () => { tune('brass', [67, 67, 67, 71, 74], 0.13, 0.12, 1); chord('brass', [67, 71, 74, 79], 0.68, 1.1, 0.7); drum('crash', 0.68); for (let i = 0; i < 6; i++) drum('tom', i * 0.11, 0.5 + i * 0.1, 0.9 + i * 0.05); },
    })[name]?.();
  }
}
