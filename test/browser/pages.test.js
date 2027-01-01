// Plays the serverless version in a real browser: one big screen and two phones, connected by WebRTC.
// Run with: npm run test:browser (needs Chrome; CHROME=/path/to/it if it is somewhere unusual)
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { findChrome, launch } from './chrome.js';
import { serveSite } from './site-server.js';

const PORT = 4397;
const HOME = `http://localhost:${PORT}/jacek-pudelko/`;
const program = findChrome();

test('a party without a server', { skip: !program && 'Chrome was not found', timeout: 120000 }, async (t) => {
  const site = mkdtempSync(join(tmpdir(), 'jacek-pages-'));
  execFileSync(process.execPath, [fileURLToPath(new URL('../../scripts/build-site.js', import.meta.url)), site], { env: { ...process.env, JP_BROKER: `ws://localhost:${PORT}/broker` } });
  const server = await serveSite(site, '/jacek-pudelko/', PORT);
  const chrome = await launch(program);
  t.after(async () => { await chrome.close(); server.closeAllConnections(); server.close(); rmSync(site, { recursive: true }); });

  const tv = await chrome.open(HOME, 1280, 720);
  await tv.until("document.querySelector('.join svg')");
  const code = await tv.run("return document.querySelector('.join b').textContent");
  assert.match(code, /^[A-Z2-9]{5}$/);
  await tv.run("$('open').click()");
  await tv.until("!$('film').hidden", 8000);
  await tv.run("$('film').click()");
  await tv.until("$('film').hidden", 3000);

  // One phone scans the code, the other one types it, wrongly at first.
  const scan = await chrome.open(`${HOME}play#${code}`, 390, 844);
  await scan.until("!$('join').hidden && $('roomrow').hidden");
  await scan.run("$('name').value = 'Ola'; $('join').requestSubmit()");
  await scan.until("!$('app').hidden && $('who').textContent === 'Ola'");
  const type = await chrome.open(`${HOME}play`, 390, 844);
  await type.until("!$('roomrow').hidden");
  await type.run("$('room').value = 'zzzzz'; $('name').value = 'Kuba'; $('join').requestSubmit()");
  await type.until("/no such room/.test($('problem').textContent)");
  await type.run(`$('room').value = '${code.toLowerCase()}'; $('join').requestSubmit()`);
  await type.until("!$('app').hidden && $('who').textContent === 'Kuba'");

  // A phone that reloads is still the same player.
  await scan.run('location.reload()');
  await scan.until("!$('app').hidden && $('who').textContent === 'Ola'");
  await tv.until("document.querySelectorAll('.slot:not(.free):not(.off)').length === 2");

  await tv.run("for (let i = 0; i < 4; i++) { document.querySelector('[data-do=robot]').click(); await new Promise((r) => setTimeout(r, 150)); } document.querySelector('[data-do=start]').click()");
  await tv.until("!$('skip').hidden", 8000);
  await tv.run("$('skip').click()");
  for (const p of [scan, type]) await p.until("!$('walk').hidden || !$('inspect').hidden");
  await tv.until("!$('clock').hidden");
  assert.ok(await scan.run("return !$('walk').hidden") || await type.run("return !$('walk').hidden"), 'at most one of the two can be the inspector');
  assert.deepEqual(chrome.errors, []);
});
