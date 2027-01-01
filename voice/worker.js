// Jacek's voice: Kokoro-82M, a neural voice that runs on this computer, without the internet.
// It lives in its own process, so that the game never waits for it.
import { env } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';
import { setPriority } from 'node:os';
import { phonemize } from 'phonemizer';
import { looksPolish, polish } from './polish.js';

const VOICE = process.env.JP_KOKORO || 'bm_george';
env.allowRemoteModels = false;
env.localModelPath = new URL('./models/', import.meta.url).pathname;
setPriority(process.pid, 10);

const ready = KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });

/** Turns a line into phonetic symbols: Polish words by our own rules, all others as British English. */
async function symbols(text, names) {
  const own = new Set(['Jacek', 'Pudełko', ...names.flatMap((n) => n.split(/\s+/)).filter(looksPolish)]);
  let out = '';
  for (const part of text.replace(/’/g, "'").split(/([;:,.!?…]+\s*)/)) {
    if (/^[;:,.!?…]/.test(part)) { out += part; continue; }
    let english = [];
    const pieces = [];
    const flush = async () => { if (english.length) pieces.push((await phonemize(english.join(' '), 'en')).join(' ')); english = []; };
    for (const word of part.split(/\s+/).filter(Boolean)) {
      if (own.has(word)) { await flush(); pieces.push(polish(word)); } else english.push(word);
    }
    await flush();
    out += pieces.join(' ');
  }
  return out.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l').trim();
}

/** Cuts the silence at both ends, evens out the loudness and packs it all as a WAV file. */
function wav(audio, rate) {
  let a = 0;
  let z = audio.length - 1;
  while (a < z && Math.abs(audio[a]) < 0.012) a++;
  while (z > a && Math.abs(audio[z]) < 0.006) z--;
  a = Math.max(0, a - rate * 0.02);
  z = Math.min(audio.length, z + rate * 0.12);
  const d = audio.subarray(Math.floor(a), Math.floor(z));
  let sum = 0;
  let loud = 0;
  for (const v of d) if (Math.abs(v) > 0.01) { sum += v * v; loud++; }
  const gain = 0.16 / (Math.sqrt(sum / Math.max(1, loud)) || 1);
  const out = Buffer.alloc(44 + d.length * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + d.length * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(d.length * 2, 40);
  // Loud peaks are rounded off, not chopped.
  for (let i = 0; i < d.length; i++) { const v = d[i] * gain; out.writeInt16LE(Math.round(32000 * (Math.abs(v) < 0.6 ? v : Math.sign(v) * (0.6 + 0.4 * Math.tanh((Math.abs(v) - 0.6) / 0.4)))), 44 + i * 2); }
  return out;
}

process.on('message', async ({ id, text, names, speed }) => {
  try {
    const tts = await ready;
    const { input_ids: ids } = tts.tokenizer(await symbols(text, names), { truncation: true });
    const { audio, sampling_rate: rate } = await tts.generate_from_ids(ids, { voice: VOICE, speed });
    process.send({ id, wav: wav(audio, rate).toString('base64') });
  } catch (e) {
    process.send({ id, error: String(e.message ?? e).slice(0, 200) });
  }
});
process.on('disconnect', () => process.exit());
ready.then(() => process.send({ ready: true }), (e) => { process.send({ failed: String(e.message).slice(0, 200) }); process.exit(1); });
