// Puts together a version for GitHub Pages, or any other place that only serves files: npm run build
import { cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = process.argv[2] ?? `${root}site`;
const SHARED = ['host.js', 'game.js', 'twists.js', 'world.js', 'lines.js', 'qr.js']; // the game itself, which then runs in the browser

await rm(site, { recursive: true, force: true });
await cp(`${root}public`, site, { recursive: true });
await mkdir(`${site}/src`);
for (const f of SHARED) await cp(`${root}src/${f}`, `${site}/src/${f}`);

const edit = async (file, change) => writeFile(`${site}/${file}`, change(await readFile(`${site}/${file}`, 'utf8')));
await edit('local.js', (s) => s.replaceAll("'../src/", "'./src/"));
const marks = `<meta name="jacek-host" content="browser">${process.env.JP_BROKER ? `\n<meta name="jacek-broker" content="${process.env.JP_BROKER}">` : ''}`;
for (const page of ['tv.html', 'phone.html']) await edit(page, (s) => s.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n${marks}`));
await rename(`${site}/tv.html`, `${site}/index.html`);
await rename(`${site}/phone.html`, `${site}/play.html`);
await writeFile(`${site}/.nojekyll`, '');
console.log(`The site is in ${site}`);
