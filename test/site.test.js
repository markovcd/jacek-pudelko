// The serverless version must work from any folder, with nothing but files.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

test('the built site is complete and refers to itself by relative paths', (t) => {
  const site = mkdtempSync(join(tmpdir(), 'jacek-site-'));
  t.after(() => rmSync(site, { recursive: true }));
  execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/build-site.js', import.meta.url)), site]);
  const files = [...readdirSync(site), ...readdirSync(join(site, 'src')).map((f) => `src/${f}`)];
  for (const page of ['index.html', 'play.html']) {
    const html = readFileSync(join(site, page), 'utf8');
    assert.match(html, /<meta name="jacek-host" content="browser">/);
    for (const [, ref] of html.matchAll(/(?:src|href)="(?!data:)([^"#]+)"/g)) assert.ok(!ref.startsWith('/') && (existsSync(join(site, ref)) || existsSync(join(site, `${ref}.html`))), `${page}: ${ref}`);
  }
  for (const f of files.filter((n) => n.endsWith('.js'))) {
    const code = readFileSync(join(site, f), 'utf8');
    for (const [, ref] of code.matchAll(/(?:from |import\()'([^']+)'/g)) {
      assert.ok(ref.startsWith('./'), `${f} imports ${ref}`);
      assert.ok(existsSync(join(site, dirname(f), ref)), `${f} imports ${ref}`);
    }
    assert.ok(!/fetch\(['`]\//.test(code), `${f} fetches from the root`);
  }
  for (const f of ['voice/lines.json', 'vendor/peerjs.min.js', 'vendor/peerjs.LICENSE.txt']) assert.ok(existsSync(join(site, f)), f);
});
