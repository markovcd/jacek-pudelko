// The music of the opening film, written against the clock. Times are in seconds.
/** What Jacek says: [when, text, through the megaphone?]. The texts are also in src/lines.js. */
export const SPEECH = [
  [0.9, 'Every night, my warehouse goes dark.'],
  [8.1, 'Every night, somebody steals the snacks.'],
  [18.9, 'But tonight, one box says no.'],
  [24.5, 'Freeze!', true],
  [42.1, 'One of these boxes is you.'],
];
export const LENGTH = 46.5;

/** [when, instrument, midi or null, seconds, loudness] */
export function score() {
  const out = [];
  const n = (at, who, midi, len, loud = 1) => { for (const m of [midi].flat()) out.push([at, who, m, len, loud]); };
  const d = (at, who, loud = 1) => out.push([at, who, null, 0, loud]);

  // 1. Rain, a bell, and the tune of the whole film for the first time (0-6).
  d(0, 'boom', 0.9);
  n(0, 'celli', [28, 40], 2.9, 0.9); n(3, 'celli', [24, 36], 2.8, 0.9);
  n(0.2, 'shiver', [52, 59, 64], 2.7, 1.1); n(3, 'shiver', [52, 60, 64], 2.8, 1.4);
  n(1.5, 'choir', [52, 59], 1.5, 0.5); n(3, 'choir', [55, 60, 64], 2.6, 0.8);
  [[0.5, 64], [1, 67], [1.5, 70], [2, 69], [2.5, 67], [3, 72], [4, 71], [4.5, 67], [5, 66]].forEach(([t, m]) => n(t, 'bells', m + 12, 1, 0.55));
  d(3.5, 'thunder', 1); n(3.5, 'timpani', 40, 1, 0.8);
  d(4.6, 'riser', 0.8); d(5.6, 'whoosh', 1);

  // 2. Inside. The lamps go out, and something begins to walk (6-12).
  for (let i = 0; i < 4; i++) { d(6 + i / 2, 'clunk', 1); n(6 + i / 2, 'timpani', 40 - i, 1, 0.45); }
  n(6, 'shiver', [52, 55, 59], 1.9, 0.8);
  const tip = [64, 67, 70, 69, 67, 71, 70, 67];
  tip.forEach((m, i) => { const t = 8 + i / 4; n(t, 'pizz', m, 0.3, 1); n(t, 'bassoon', m - 24, 0.12, 0.8); d(t, i % 2 ? 'brush' : 'snap', 0.5); });
  [28, 34, 33, 31].forEach((m, i) => n(8 + i / 2, 'upright', m, 0.4, 1));
  d(10, 'clunk', 0.7); // who was that?
  n(10.4, 'marimba', 88, 0.1, 0.5); n(10.6, 'marimba', 88, 0.1, 0.35);
  [64, 67, 70, 71].forEach((m, i) => { const t = 11 + i / 8; n(t, 'pizz', [m, m + 12], 0.2, 1.1); n(t, 'bassoon', m - 24, 0.1, 0.9); });
  d(11.5, 'whoosh', 1.1); d(11.62, 'gulp', 1.2); n(11.5, 'trumpet', [70, 76], 0.14, 1); d(11.85, 'crunch', 0.9);

  // 3. Six thefts in six seconds, each a step higher (12-18).
  for (let i = 0; i < 6; i++) {
    const t = 12 + i;
    const r = 52 + i;
    [0, 3, 6, 5].forEach((k, j) => { n(t + j / 8, 'pizz', r + 12 + k, 0.2, 1); n(t + j / 8, 'celli', r - 12 + k, 0.1, 0.9); d(t + j / 8, 'hat', 0.8); });
    d(t, 'kick', 1); n(t, 'synthbass', r - 24, 0.4, 0.9); d(t + 0.25, 'snap', 0.9);
    n(t + 0.5, 'brass', [r, r + 7, r + 12, r + 15], 0.15, 0.95); d(t + 0.5, 'snare', 0.9); d(t + 0.5, 'kick', 0.9);
    d(t + 0.55, ['whoosh', 'gulp', 'whoosh', 'rim', 'whoosh', 'thud'][i], 1.2); d(t + 0.72, 'crunch', 0.9);
    d(t + 0.8, 'whoosh', 0.9);
  }
  d(12, 'crash', 0.9); d(15, 'crash', 0.8);
  for (let i = 0; i < 6; i++) d(17.6 + i / 16, 'snare', 0.35 + i * 0.1);

  // 4. Nothing left. One box (18-26).
  n(18, 'timpani', 28, 1, 0.9); d(18, 'boom', 0.8); d(18.45, 'crunch', 0.25);
  for (const t of [19, 20, 21, 22, 23]) { d(t, 'kick', 0.45); d(t + 0.18, 'kick', 0.3); }
  n(18.5, 'celli', 28, 2.9, 0.7); n(21.5, 'celli', [28, 35], 2.4, 1);
  n(20, 'shiver', [64, 65], 1.4, 0.6);
  n(21.5, 'bells', 88, 1, 0.9); n(21.5, 'shiver', [59, 64, 67], 1.4, 1.1); // the eyes
  d(22, 'boing', 1); d(22.25, 'boing', 1.1); // the moustache, one side at a time
  d(22.68, 'fall', 1); d(23.25, 'clang', 1); d(23.25, 'thud', 1); // the helmet
  d(23.75, 'clunk', 1); n(23.75, 'choir', [52, 59, 64, 68], 0.6, 1.3); d(23.05, 'riser', 1); d(23.9, 'snare', 0.5); // the lamp
  n(24.5, 'brass', [40, 47, 52, 59, 64, 67], 0.35, 1); n(24.5, 'choir', [64, 67, 71], 0.4, 1); n(24.5, 'timpani', 28, 1, 1.2); d(24.5, 'boom', 1.1); d(24.5, 'crash', 1.3);
  n(25.35, 'bells', 100, 1, 0.3); d(25.35, 'rim', 0.3); // one crumb
  n(25.65, 'marimba', 91, 0.1, 0.5); n(25.78, 'marimba', 91, 0.1, 0.4); // one blink

  // 5. The chase: six bars of a second and a half (26-35).
  const B = 1.5;
  const S = B / 16;
  const bars = [
    { r: 28, v: [59, 64, 67], run: [64, 71, 67, 71], tune: [[0, 71, 4], [4, 76, 4], [8, 79, 6], [14, 78, 2]] },
    { r: 24, v: [60, 64, 67], run: [64, 72, 67, 72], tune: [[0, 76, 8], [8, 79, 4], [12, 84, 4]] },
    { r: 31, v: [59, 62, 67], run: [62, 71, 67, 71], tune: [[0, 83, 6], [6, 81, 2], [8, 79, 4], [12, 74, 4]] },
    { r: 26, v: [57, 62, 66], run: [62, 69, 66, 69], tune: [[0, 78, 8], [8, 81, 4], [12, 78, 4]] },
    { r: 33, v: [57, 60, 64], run: [64, 72, 69, 72], tune: [[0, 81, 4], [4, 84, 4], [8, 88, 6], [14, 86, 2]] },
    { r: 35, v: [59, 63, 66], run: [63, 71, 66, 71], tune: [[0, 87, 8], [8, 83, 4], [12, 87, 4]] },
  ];
  bars.forEach((b, k) => {
    const t = 26 + k * B;
    for (let i = 0; i < 16; i++) {
      n(t + i * S, 'strings', b.run[i % 4] + (i >= 8 && k > 3 ? 12 : 0), S * 0.9, i % 4 ? 0.9 : 1.3);
      if (i % 2 === 0) n(t + i * S, 'celli', b.r + 12 + (i % 8 === 6 ? 12 : 0), S * 1.4, i % 4 ? 0.9 : 1.2);
      if (i % 2 === 0) d(t + i * S, 'hat', i % 4 ? 0.55 : 0.9);
      d(t + i * S, 'shaker', i % 2 ? 0.45 : 0.8);
    }
    for (const i of [0, 6, 8, 14]) { d(t + i * S, 'kick', i === 0 ? 1 : 0.8); n(t + i * S, 'synthbass', b.r, S * 2, 0.95); }
    for (const i of [4, 12]) d(t + i * S, 'snare', 1);
    n(t, 'timpani', b.r + 12, 1, 0.9); n(t + 12 * S, 'timpani', b.r + 12, 1, 0.6);
    n(t, 'choir', b.v.map((m) => m + 12), B * 0.95, 0.75); n(t, 'horns', b.v, B * 0.9, 0.6);
    for (const [i, m, l] of b.tune) { n(t + i * S, 'brass', m - 12, l * S * 0.92, 1); n(t + i * S, 'trumpet', m, l * S * 0.9, 0.55); }
    if (k % 2 === 0) d(t, 'crash', 1);
  });
  for (let i = 0; i < 8; i++) { d(34.25 + i * S, 'tom', 0.5 + i * 0.07); d(34.25 + i * S, 'snare', 0.3 + i * 0.08); }

  // 6. Everybody jumps. For one second, nothing weighs anything (35-36).
  d(35, 'boom', 0.9); d(35, 'crash', 0.9); n(35, 'choir', [64, 69, 76], 0.9, 1); n(35, 'shiver', [76, 81, 88], 0.9, 1.2);
  for (let i = 0; i < 7; i++) n(35.1 + i * 0.12, 'vibes', [76, 81, 84, 88, 93, 96, 100][i], 0.5, 0.45);
  // The letters come down: C, D, and then the sun rises in E major (36-42).
  const land = [60, 64, 67, 72, 74, 78, 81];
  land.forEach((m, i) => { const t = 36 + i / 4; d(t, 'thud', 1.1); d(t, 'kick', 1); n(t, 'timpani', i < 4 ? 36 : 38, 1, 0.55 + i * 0.05); n(t, 'marimba', m, 0.3, 1.2); });
  n(36, 'horns', [48, 55, 60, 64], 0.95, 0.9); n(37, 'horns', [50, 57, 62, 66], 0.95, 1); n(36, 'choir', [60, 64, 67], 0.95, 0.9); n(37, 'choir', [62, 66, 69], 0.95, 1.1); n(36, 'celli', [24, 36], 0.9, 1); n(37, 'celli', [26, 38], 0.9, 1);
  for (let i = 0; i < 8; i++) d(37.5 + i / 16, 'snare', 0.3 + i * 0.09);
  const chord = (t, root, notes, len, loud = 1) => { n(t, 'brass', notes, len, 0.62 * loud); n(t, 'horns', notes.map((m) => m - 12), len, 0.7 * loud); n(t, 'choir', notes.slice(-3), len, 0.95 * loud); n(t, 'synthbass', root, len, 0.9); n(t, 'celli', root + 12, len, 1.1); n(t, 'timpani', root + 12, 1, 1.1); d(t, 'kick', 1); d(t, 'crash', loud); };
  chord(38, 28, [59, 64, 68, 71], 1.9, 1.1); d(38, 'boom', 1);
  chord(40, 33, [57, 64, 69, 73], 0.95); chord(41, 35, [59, 63, 66, 71], 0.95); chord(42, 28, [59, 64, 68, 76], 1.9, 1.2); d(42, 'boom', 1);
  [[38, 76, 2], [38.5, 80, 1], [38.75, 81, 1], [39, 83, 3], [39.75, 80, 1], [40, 81, 2], [40.5, 85, 2], [41, 83, 1], [41.25, 82, 1], [41.5, 83, 1], [41.75, 87, 1], [42, 88, 7]].forEach(([t, m, q]) => { n(t, 'trumpet', m, q * 0.23, 1.1); n(t, 'brass', m - 12, q * 0.23, 0.7); });
  for (let i = 0; i < 32; i++) { const t = 38 + i / 8; const tones = t < 40 ? [64, 68, 71, 76] : t < 41 ? [64, 69, 73, 76] : [63, 66, 71, 75]; n(t, 'strings', tones[i % 4] + 12, 0.11, 0.9); d(t, 'hat', i % 2 ? 0.4 : 0.8); }
  for (let i = 0; i < 4; i++) { d(38.5 + i, 'snare', 1); d(38.25 + i, 'kick', 0.7); }
  for (let i = 0; i < 7; i++) n(39 + i / 8, 'marimba', [76, 80, 83, 88, 92, 95, 100][i], 0.2, 0.9); // seven lids
  d(39.6, 'fall', 0.8); d(40, 'thud', 1.2); d(40.25, 'boing', 0.8); // Jacek arrives
  for (let i = 0; i < 8; i++) n(42.25 + i / 8, 'vibes', [88, 92, 95, 100][i % 4], 0.4, 0.35);
  // And then nobody was ever there.
  d(44.6, 'thud', 1.2); d(44.66, 'thud', 0.8); d(44.6, 'flap', 0);
  [64, 67, 70, 69].forEach((m, i) => { n(44.9 + i / 8, 'pizz', m, 0.25, 0.9); n(44.9 + i / 8, 'bassoon', m - 24, 0.1, 0.7); });
  n(45.5, 'pizz', [52, 64], 0.3, 1.1); n(45.5, 'upright', 28, 0.5, 1); n(45.9, 'marimba', 91, 0.1, 0.35);
  return out.filter((e) => e[1] !== 'flap').sort((a, b) => a[0] - b[0]);
}
