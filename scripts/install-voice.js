// Installs the neural voice: its program from npm, and the model (325 MB) from Hugging Face.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const REPO = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const REVISION = '1939ad2a8e416c0acfeecc08a694d14ef25f2231';
const MODEL_SHA256 = '8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb';
const home = fileURLToPath(new URL('../voice/', import.meta.url));
const files = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model.onnx'];

execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['ci', '--no-fund', '--no-audit'], { cwd: home, stdio: 'inherit', shell: process.platform === 'win32' });

for (const name of files) {
  const file = `${home}models/${REPO}/${name}`;
  if (existsSync(file)) continue;
  await mkdir(dirname(file), { recursive: true });
  const part = `${file}.part`;
  for (let attempt = 1; ; attempt++) { // a broken download continues where it stopped
    try {
      const have = await stat(part).then((s) => s.size, () => 0);
      const res = await fetch(`https://huggingface.co/${REPO}/resolve/${REVISION}/${name}`, { headers: have ? { Range: `bytes=${have}-` } : {} });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      console.log(have && res.status === 206 ? `Continuing ${name}` : `Downloading ${name}`);
      await pipeline(Readable.fromWeb(res.body), createWriteStream(part, { flags: res.status === 206 ? 'a' : 'w' }));
      break;
    } catch (e) {
      if (attempt === 5) throw e;
      console.log(`Interrupted (${e.message}). Trying again.`);
    }
  }
  if (name.endsWith('.onnx')) {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(part)) hash.update(chunk);
    if (hash.digest('hex') !== MODEL_SHA256) { await rm(part); throw new Error('The model arrived damaged. Please run this again.'); }
  }
  await rename(part, file);
}
await writeFile(`${home}models/README`, `${REPO} @ ${REVISION}, Apache 2.0\n`);
console.log('Jacek can now say your names.');
