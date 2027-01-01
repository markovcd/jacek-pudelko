// Nobody can listen during a test, but a lot of what makes music wrong can be calculated.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DRUMS, PLAYERS, SR, hz, makeDrum, makeNote } from '../public/band.js';
import { LENGTH, score } from '../public/filmscore.js';
import { TUNES, melody, notesAt } from '../public/tunes.js';

test('bars are complete', () => {
  assert.throws(() => melody('E4:4 G4:4'), /8 steps/);
  for (const [name, t] of Object.entries(TUNES)) {
    for (const p of [...t.bass, ...t.comp, ...t.arp, ...t.drums]) assert.equal(p.steps.length, 16, `${name}: ${p.who} ${p.steps}`);
  }
});

test('every note can be played by somebody, in a sensible range', () => {
  const check = (who, midi, where) => {
    assert.ok(midi === null ? DRUMS[who] : PLAYERS[who], `${where}: ${who}`);
    if (midi !== null) assert.ok(midi >= 23 && midi <= 108, `${where}: ${who} ${midi}`);
  };
  for (const [name, t] of Object.entries(TUNES)) for (let i = 0; i < t.bars.length * 16 * t.leads.length; i++) for (const [who, midi] of notesAt(t, i, 3)) check(who, midi, name);
  for (const [at, who, midi, , loud] of score()) { check(who, midi, 'film'); assert.ok(at >= 0 && at < LENGTH && loud >= 0); }
});

test('more of the band joins as the tension rises', () => {
  const count = (tension) => Array.from({ length: 64 }, (_, i) => notesAt(TUNES.sneak, i, tension).length).reduce((a, b) => a + b);
  assert.ok(count(0) < count(1) && count(1) < count(2) && count(2) < count(3));
});

test('instruments make sound without clipping or nonsense', () => {
  for (const d of Object.keys(DRUMS)) { const s = makeDrum(d); assert.ok(s.every((v) => Math.abs(v) <= 0.91), d); assert.ok(s.some((v) => Math.abs(v) > 0.5), d); }
  for (const p of Object.keys(PLAYERS)) { const s = makeNote(p, 57, 0.3); assert.ok(s.every((v) => Math.abs(v) <= 0.91), p); assert.ok(s.some((v) => Math.abs(v) > 0.5), p); }
});

test('the strings are in tune', () => {
  for (const [who, midi] of [['upright', 35], ['guitar', 64], ['twang', 64], ['pizz', 64]]) { // within six cents, by autocorrelation
    const d = makeNote(who, midi, 0.5);
    const period = SR / hz(midi);
    const from = Math.floor(SR * 0.08);
    const like = (lag) => { let a = 0; for (let i = from; i < from + 4000; i++) a += d[i] * d[i + lag]; return a; };
    let best = Math.floor(period * 7.8);
    for (let lag = best; lag < period * 8.2; lag++) if (like(lag) > like(best)) best = lag;
    assert.ok(Math.abs(1200 * Math.log2((period * 8) / best)) < 6, `${who} ${midi}`);
  }
});
