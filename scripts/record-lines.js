// Records all of Jacek's unchanging lines into public/voice: npm run voice:record
// Needs the neural voice (npm run voice:install) and ffmpeg. Run it after changing src/lines.js.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { fixedLines, speedOf } from '../src/lines.js';
import { record, startVoice, stopVoice } from '../src/speech.js';

const shelf = fileURLToPath(new URL('../public/voice/', import.meta.url));
if (!await startVoice()) { console.error('The neural voice is not installed. First run: npm run voice:install'); process.exit(1); }
await mkdir(shelf, { recursive: true });
const before = new Set(await readdir(shelf));
const files = {};
for (const text of fixedLines()) {
  const file = `${createHash('sha1').update(`${speedOf(text)}|${text}`).digest('hex').slice(0, 12)}.mp3`;
  files[text] = file;
  if (before.has(file) && !process.argv.includes('--all')) continue;
  const wav = await record(text);
  if (!wav) { console.error(`Could not record: ${text}`); process.exit(1); }
  const draft = join(tmpdir(), `${file}.wav`);
  await writeFile(draft, wav);
  await promisify(execFile)('ffmpeg', ['-v', 'error', '-y', '-i', draft, '-ac', '1', '-b:a', '64k', '-map_metadata', '-1', join(shelf, file)]);
  await rm(draft);
  console.log(text);
}
for (const old of before) if (old.endsWith('.mp3') && !Object.values(files).includes(old)) await rm(join(shelf, old));
await writeFile(join(shelf, 'lines.json'), `${JSON.stringify(files, null, 1)}\n`);
console.log(`${Object.keys(files).length} lines are in public/voice.`);
stopVoice();
