// The sheet music. All original. 16 steps to a bar.
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], 6: [0, 4, 7, 9], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m7b5: [0, 3, 6, 10], m6: [0, 3, 7, 9] };
const split = (s) => s.match(/^([A-G]#?)(.*)$/).slice(1);

export function melody(text) {
  let step = 0;
  const notes = [];
  for (const token of text.trim().split(/\s+/)) {
    const [n, l] = token.split(':');
    if (n !== '-') { const [k, o] = split(n); notes.push({ step, midi: NOTE[k] + 12 * (Number(o) + 1), len: Number(l) }); }
    step += Number(l);
  }
  if (step !== 16) throw new Error(`"${text}" is ${step} steps long`);
  return notes;
}

/** Bars as ['chord', 'melody']. Chords are voiced so that the hand moves as little as possible. */
function song(bars) {
  let centre = 62;
  return bars.map(([chord, text]) => {
    const [root, quality] = split(chord);
    const tones = QUALITY[quality].map((i) => (NOTE[root] + i) % 12);
    let best = null;
    for (let low = 52; low < 64; low++) {
      const v = tones.map((t) => low + ((t - low) % 12 + 12) % 12).sort((a, b) => a - b);
      const mid = v.reduce((a, b) => a + b, 0) / v.length;
      if (!best || Math.abs(mid - centre) < Math.abs(best.mid - centre)) best = { v, mid };
    }
    centre = best.mid * 0.5 + 31;
    return { root: NOTE[root], tones: QUALITY[quality], voicing: best.v, lead: melody(text) };
  });
}

/*
 * parts: drum patterns are loudness 1-9 per step. `from` is the tension (0-3) at which a part joins in.
 * bass: r root, t third, f fifth, s seventh, o octave, a = a semitone below the next root.
 * comp: x plays the chord. arp: digits pick chord notes, going up into the next octave.
 */
export const TUNES = {
  // The lobby: a bossa for people who are waiting for other people.
  lobby: {
    bpm: 112, swing: 0.06, level: 1,
    leads: [['flute'], ['vibes'], ['flute', 'vibes']],
    bass: [{ who: 'upright', steps: 'r..f..f.r..f..a.', len: 2.6 }],
    comp: [{ who: 'guitar', steps: 'x..x..x...x..x..', len: 1.8, level: 1 }],
    arp: [],
    drums: [
      { who: 'kick', steps: '6..3....6..3....' }, { who: 'rim', steps: '7..7..7...7..7..' }, { who: 'shaker', steps: '6363736363637363' },
      { who: 'conga', steps: '..............55' }, { who: 'bongo', steps: '....4......4....' },
    ],
    bars: song([
      ['Am7', '-:2 E5:2 A5:3 G5:1 E5:4 C5:4'], ['D7', 'F#5:3 E5:3 D5:2 A4:8'], ['Gmaj7', '-:2 B4:2 D5:3 F#5:1 E5:4 D5:4'], ['Cmaj7', 'E5:3 D5:3 B4:2 G4:8'],
      ['F#m7b5', '-:2 A4:2 C5:3 E5:1 A5:4 F#5:4'], ['B7', 'D#5:3 F#5:3 A5:2 G5:4 F#5:4'], ['Em7', 'B5:3 G5:3 E5:2 D5:4 B4:4'], ['E7', '-:4 G#4:2 B4:2 D5:2 F5:2 E5:4'],
      ['Am7', 'C5:2 E5:2 G5:2 B5:2 A5:8'], ['D7', 'F#5:2 A5:2 C6:2 B5:2 A5:4 F#5:4'], ['Bm7', 'D5:2 F#5:2 A5:2 D6:2 B5:8'], ['E7', 'G#5:3 F5:3 E5:2 D5:4 B4:4'],
      ['Am7', 'C5:3 B4:3 A4:2 E5:8'], ['B7', 'D#5:3 C5:3 B4:2 F#5:8'], ['Em7', 'G5:3 F#5:3 E5:2 B4:4 D5:4'], ['Em7', 'E5:8 -:8'],
    ]),
  },
  // The shift: tiptoeing in cardboard shoes. More of the band joins as the time runs out.
  sneak: {
    bpm: 116, swing: 0.3, level: 1.05,
    leads: [['pizz', 'bassoon-12'], ['trumpet'], ['pizz', 'twang-12'], ['trumpet', 'bassoon-12']],
    bass: [{ who: 'upright', steps: 'r...t...f...a...', len: 3.4 }],
    comp: [{ who: 'marimba', steps: '..x...x...x..x..', len: 1, level: 0.6, from: 1 }, { who: 'shiver', steps: 'x...............', len: 15, level: 0.9, from: 2 }],
    arp: [{ who: 'pizz', steps: '0.1.2.3.4.3.2.1.', level: 0.35, from: 3 }],
    drums: [
      { who: 'snap', steps: '....8.......8...' }, { who: 'brush', steps: '5..25..25..25.35' },
      { who: 'ride', steps: '6...6..46...6..4', from: 1 }, { who: 'kick', steps: '4.......4..3....', from: 1 },
      { who: 'bongo', steps: '..3...5...3..54.', from: 2 }, { who: 'conga', steps: '......4.......56', from: 2 },
      { who: 'clock', steps: '9...6...9...6...', from: 3 }, { who: 'tom', steps: '6.....4.6...4.5.', from: 3 },
    ],
    bars: song([
      ['Em', 'E4:2 -:2 G4:2 -:2 A#4:2 A4:2 G4:4'], ['Em', '-:8 B4:2 A#4:2 A4:2 G4:2'], ['Am', 'A4:2 -:2 C5:2 -:2 D#5:2 D5:2 C5:4'], ['Em', '-:10 E4:2 F#4:2 G4:2'],
      ['C', 'C5:2 -:2 E5:2 -:2 G5:2 F#5:2 E5:4'], ['B7', 'D#5:4 -:4 A4:2 G4:2 F#4:4'], ['Em', 'E4:2 -:2 B4:2 -:2 A#4:2 A4:2 G4:4'], ['B7', 'F#4:2 -:2 D#4:4 -:8'],
      ['Am7', 'E5:2 -:2 C5:2 -:2 A4:2 B4:2 C5:4'], ['Em', 'B4:2 -:2 G4:2 -:2 E4:2 F#4:2 G4:4'], ['F#m7b5', 'A4:2 -:2 C5:2 -:2 E5:2 D#5:2 E5:4'], ['B7', 'D#5:2 F#5:2 A5:2 F#5:2 D#5:4 B4:4'],
      ['Em', 'E5:1 F#5:1 E5:2 -:4 B4:1 C5:1 B4:2 -:4'], ['C7', 'C5:2 E5:2 G5:2 A#5:2 A5:2 G5:2 E5:4'], ['F#m7b5', 'F#5:2 E5:2 C5:2 A4:2 F#4:4 A4:4'], ['B7', 'B4:2 -:2 A4:2 -:2 F#4:2 D#4:2 B3:4'],
    ]),
  },
  // The last shift: everybody runs.
  final: {
    bpm: 152, swing: 0, level: 0.95,
    leads: [['brass'], ['twang', 'brass']],
    bass: [{ who: 'synthbass', steps: 'r.rr.rr.r.rr.ro.', len: 0.9 }],
    comp: [{ who: 'organ', steps: '..x...x...x...x.', len: 1, level: 0.9 }],
    arp: [{ who: 'strings', steps: '0121021201210212', level: 0.85 }],
    drums: [
      { who: 'kick', steps: '9...2.9.9...2.7.' }, { who: 'snare', steps: '....9..2....9.24' }, { who: 'hat', steps: '7.4.7.4.7.4.7.4.' }, { who: 'open', steps: '..5...5...5...5.' },
      { who: 'tom', steps: '............5556', every: 4 }, { who: 'crash', steps: '8...............', every: 8 }, { who: 'clock', steps: '5...5...5...5...', from: 3 }, { who: 'shaker', steps: '6464646464646464', from: 2 },
    ],
    bars: song([
      ['Em', 'E5:2 E5:2 G5:2 E5:2 B5:4 A5:4'], ['C', 'G5:2 G5:2 E5:2 C5:2 G5:4 E5:4'], ['D', 'F#5:2 F#5:2 A5:2 F#5:2 D6:4 C6:4'], ['B7', 'B5:2 A5:2 F#5:2 D#5:2 B4:8'],
      ['Em', 'E5:2 G5:2 B5:2 E6:2 D6:4 B5:4'], ['C', 'C6:2 B5:2 G5:2 E5:2 C5:4 E5:4'], ['Am', 'A5:2 G5:2 E5:2 C5:2 A4:4 C5:4'], ['B7', 'D#5:2 F#5:2 A5:2 B5:2 D#6:8'],
      ['Em', 'B5:6 A5:2 G5:4 F#5:4'], ['C', 'G5:6 E5:2 C5:4 E5:4'], ['Am', 'A5:6 G5:2 E5:4 C5:4'], ['B7', 'F#5:4 D#5:4 B4:4 D#5:4'],
      ['Em', 'E5:2 F#5:2 G5:2 A5:2 B5:4 E6:4'], ['D', 'D6:4 A5:4 F#5:4 A5:4'], ['C', 'G5:4 C6:4 E6:4 C6:4'], ['B7', 'B5:4 A5:4 F#5:4 D#5:4'],
    ]),
  },
  // Scores: a slow strut with an organ.
  board: {
    bpm: 100, swing: 0.22, level: 1,
    leads: [['marimba+12', 'vibes'], ['trumpet']],
    bass: [{ who: 'upright', steps: 'r..r..f.o...s.a.', len: 1.8 }],
    comp: [{ who: 'organ', steps: '....x..x....x...', len: 1.2, level: 1.1 }, { who: 'guitar', steps: '..x...x...x...x.', len: 0.6, level: 0.7 }],
    arp: [],
    drums: [{ who: 'kick', steps: '8......3..8.....' }, { who: 'snap', steps: '....8.......8...' }, { who: 'brush', steps: '....6..2.2..6..2' }, { who: 'hat', steps: '7.5.7.5.7.5.7.55' }],
    bars: song([
      ['Em7', 'E5:2 G5:2 -:2 A5:2 B5:4 -:4'], ['A7', 'A5:2 G5:2 -:2 E5:2 C#5:4 -:4'], ['Em7', 'E5:2 G5:2 -:2 A5:2 B5:2 D6:2 B5:4'], ['A7', 'C#6:4 A5:4 G5:4 E5:4'],
      ['Cmaj7', 'G5:3 E5:3 C5:2 B4:4 E5:4'], ['B7', 'F#5:3 D#5:3 B4:2 A4:4 D#5:4'], ['Em7', 'E5:2 G5:2 B5:4 -:8'], ['B7', '-:8 D#5:2 F#5:2 A5:2 B5:2'],
    ]),
  },
  // Prizes: a brass band that was promised cheese.
  win: {
    bpm: 132, swing: 0.16, level: 0.95,
    leads: [['brass', 'flute+12'], ['trumpet', 'vibes']],
    bass: [{ who: 'bassoon', steps: 'r.......f.......', len: 2.6, level: 1.2 }, { who: 'upright', steps: 'r...o...f...a...', len: 2.5 }],
    comp: [{ who: 'guitar', steps: '....x.x.....x.x.', len: 1, level: 1.1 }, { who: 'organ', steps: '....x.......x...', len: 1.5 }],
    arp: [],
    drums: [{ who: 'kick', steps: '8.......8.......' }, { who: 'snare', steps: '....8.33....8.45' }, { who: 'hat', steps: '6.4.6.4.6.4.6.4.' }, { who: 'crash', steps: '7...............', every: 8 }, { who: 'shaker', steps: '5353535353535353' }],
    bars: song([
      ['G', 'G5:3 G5:1 G5:4 B5:4 D6:4'], ['C', 'C6:4 B5:2 A5:2 G5:4 E5:4'], ['G', 'D5:3 D5:1 G5:4 B5:4 G5:4'], ['D7', 'A5:6 F#5:2 D5:8'],
      ['Em', 'G5:3 G5:1 B5:4 E6:4 B5:4'], ['C', 'C6:3 B5:1 C6:4 G5:4 E5:4'], ['D7', 'F#5:3 F#5:1 A5:4 C6:4 A5:4'], ['G', 'G5:4 B5:4 G5:8'],
    ]),
  },
};

const bassNote = (root) => 28 + ((root + 8) % 12); // E1 to D#2: the range of a double bass

/** Everything that sounds at one step: [instrument, midi or null for a drum, length in steps, loudness]. */
export function notesAt(tune, step, tension = 0) {
  const out = [];
  const at = Math.floor(step / 16);
  const bar = tune.bars[at % tune.bars.length];
  const next = tune.bars[(at + 1) % tune.bars.length];
  const s = step % 16;
  const pass = Math.floor(at / tune.bars.length);
  const on = (p) => (p.from ?? 0) <= tension;
  for (const p of tune.bass) {
    const k = p.steps[s];
    if (k === '.' || !on(p)) continue;
    const low = bassNote(bar.root);
    const midi = k === 'a' ? bassNote(next.root) - 1 : low + { r: 0, t: bar.tones[1], f: bar.tones[2], s: bar.tones[3] ?? 10, o: 12 }[k];
    out.push([p.who, p.who === 'bassoon' ? midi + 12 : midi, p.len, (p.level ?? 1) * (s === 0 ? 1 : 0.85)]);
  }
  for (const p of tune.comp) if (p.steps[s] === 'x' && on(p)) for (const m of bar.voicing) out.push([p.who, m, p.len, p.level ?? 1]);
  for (const p of tune.arp) if (p.steps[s] !== '.' && on(p)) {
    const i = Number(p.steps[s]);
    const n = bar.tones.length;
    out.push([p.who, 60 + bar.root - (bar.root > 7 ? 12 : 0) + bar.tones[i % n] + 12 * Math.floor(i / n), 1, p.level * (s % 4 ? 0.75 : 1)]);
  }
  for (const voice of tune.leads[pass % tune.leads.length]) {
    const [, who, shift] = voice.match(/^([a-z]+)([+-]\d+)?$/);
    for (const n of bar.lead) if (n.step === s) out.push([who, n.midi + Number(shift ?? 0), n.len * 0.92, shift ? 0.6 : 1]);
  }
  for (const p of tune.drums) {
    const k = p.steps[s];
    if (k !== '.' && on(p) && (!p.every || (at + (s ? 1 : 0)) % p.every === 0)) out.push([p.who, null, 1, (Number(k) / 9) ** 1.4]);
  }
  return out;
}
