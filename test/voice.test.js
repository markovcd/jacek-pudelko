import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import test from 'node:test';
import { LENGTH, SPEECH } from '../public/filmscore.js';
import { fixedLines, personalLines, speedOf } from '../src/lines.js';
import { looksPolish, polish } from '../voice/polish.js';

const shelf = new URL('../public/voice/', import.meta.url);

test('every unchanging line is recorded, and nothing else (npm run voice:record)', async () => {
  const files = JSON.parse(await readFile(new URL('lines.json', shelf)));
  assert.deepEqual(Object.keys(files).sort(), fixedLines().sort());
  const there = (await readdir(shelf)).filter((f) => f.endsWith('.mp3'));
  assert.deepEqual(there.sort(), Object.values(files).sort());
  for (const f of there) assert.ok((await stat(new URL(f, shelf))).size > 3000, f);
});

test('the film only uses recorded lines, within its length', () => {
  for (const [at, text] of SPEECH) { assert.ok(fixedLines().includes(text), text); assert.ok(at < LENGTH); }
});

test('personal lines contain the name', () => {
  for (const line of personalLines('Zosia')) assert.match(line, /Zosia/);
  assert.ok(speedOf('Freeze! Nobody moves!') > 1);
});

test('Polish words are spelled out as they sound', () => {
  assert.equal(polish('Pudełko'), 'pudˈɛwkɔ');
  assert.equal(polish('Jacek'), 'jˈaʦɛk');
  assert.equal(polish('Grażyna'), 'ɡɾaʒˈɨna');
  assert.equal(polish('Łucja'), 'wˈuʦja');
  assert.deepEqual(['Grażyna', 'Basia', 'Krzysiek', 'Steve', 'Kevin'].map(looksPolish), [true, true, true, false, false]);
});
