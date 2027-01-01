// Records the lines with players' names in them, if the neural voice is installed (see voice/).
// All other lines are in public/voice already, so the game can speak without it.
import { fork } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { speedOf } from './lines.js';

const at = (path) => fileURLToPath(new URL(`../voice/${path}`, import.meta.url));
const MODEL = 'models/onnx-community/Kokoro-82M-v1.0-ONNX/onnx/model.onnx';

let worker = null;
let number = 0;
let busy = false;
const waiting = new Map();
const cache = new Map();
const jobs = { urgent: [], later: [] };

/** Resolves with true once the voice is ready, or with false if it is not installed or does not start. */
export function startVoice() {
  if (process.env.JP_VOICE === 'off' || !existsSync(at('node_modules/kokoro-js')) || !existsSync(at(MODEL))) return Promise.resolve(false);
  return new Promise((resolve) => {
    const limit = setTimeout(() => { console.error('The neural voice did not start in time.'); stopVoice(); resolve(false); }, 30000);
    const done = (ok) => { clearTimeout(limit); resolve(ok); };
    worker = fork(at('worker.js'), { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
    worker.on('message', (m) => {
      if (m.failed) console.error('The neural voice did not start:', m.failed);
      if (m.ready || m.failed) return done(Boolean(m.ready));
      waiting.get(m.id)?.(m);
      waiting.delete(m.id);
    });
    worker.on('error', () => done(false));
    worker.on('exit', () => {
      worker = null;
      for (const answer of waiting.values()) answer({ error: 'the neural voice has stopped' });
      waiting.clear();
      done(false);
    });
  });
}
export function stopVoice() { worker?.kill(); }

/** Resolves with WAV data, or null. Every line is recorded only once. Urgent ones jump the queue. */
export function record(text, { urgent = true, names = [] } = {}) {
  if (!worker) return Promise.resolve(null);
  if (cache.has(text)) {
    const i = urgent ? jobs.later.findIndex((j) => j.text === text) : -1;
    if (i >= 0) jobs.urgent.push(...jobs.later.splice(i, 1));
    return cache.get(text);
  }
  const promise = new Promise((resolve) => { jobs[urgent ? 'urgent' : 'later'].push({ text, names, resolve }); });
  cache.set(text, promise);
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  promise.then((wav) => { if (!wav) cache.delete(text); });
  work();
  return promise;
}

async function work() {
  if (busy) return;
  busy = true;
  for (let job; (job = jobs.urgent.shift() ?? jobs.later.shift());) job.resolve(await speak(job));
  busy = false;
}

async function speak({ text, names }) {
  const m = await new Promise((resolve) => {
    if (!worker) return resolve({ error: 'the neural voice is not running' });
    const id = ++number;
    const limit = setTimeout(() => { waiting.delete(id); resolve({ error: 'this line took too long' }); }, 20000);
    waiting.set(id, (answer) => { clearTimeout(limit); resolve(answer); });
    worker.send({ id, text, names, speed: speedOf(text) });
  });
  if (m.error) { console.error('Narration:', m.error); return null; }
  return Buffer.from(m.wav, 'base64');
}
