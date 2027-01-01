// Just enough of the Chrome DevTools Protocol to drive pages without any packages.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PLACES = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
export const findChrome = () => PLACES.find((p) => p && existsSync(p));
export const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

export async function launch(program) {
  const profile = mkdtempSync(join(tmpdir(), 'jacek-chrome-'));
  const chrome = spawn(program, ['--headless=new', '--mute-audio', '--no-first-run', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((resolve, reject) => {
    let text = '';
    const limit = setTimeout(() => reject(new Error(`Chrome did not start: ${text.slice(-300)}`)), 20000);
    chrome.stderr.on('data', (d) => { text += d; const m = text.match(/ws:\/\/\S+/); if (m) { clearTimeout(limit); resolve(m[0]); } });
  });
  const ws = new WebSocket(address);
  await new Promise((r) => { ws.onopen = r; });
  const errors = [];
  const waiting = new Map();
  let id = 0;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  };
  const call = (method, params = {}, sessionId) => new Promise((resolve, reject) => { waiting.set(++id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  return {
    errors,
    /** Opens a page in a browser profile of its own, like a separate device. */
    async open(url, width, height) {
      const { browserContextId } = await call('Target.createBrowserContext');
      const { targetId } = await call('Target.createTarget', { url: 'about:blank', browserContextId, width, height });
      const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
      const c = (m, p) => call(m, p, sessionId);
      await c('Runtime.enable');
      await c('Page.enable');
      await c('Emulation.setFocusEmulationEnabled', { enabled: true });
      const page = {
        async run(code) {
          const r = await c('Runtime.evaluate', { expression: `(async () => { const $ = (i) => document.getElementById(i); ${code} })()`, awaitPromise: true, returnByValue: true, userGesture: true });
          if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description);
          return r.result.value;
        },
        async until(condition, ms = 30000) {
          for (const end = Date.now() + ms; Date.now() < end; await sleep(80)) if (await page.run(`return Boolean(${condition})`).catch(() => false)) return;
          throw new Error(`Waited in vain for: ${condition}\nThe page says: ${await page.run('return document.body.innerText.slice(0, 300)')}`);
        },
        go: (to) => c('Page.navigate', { url: to }),
        /** Runs code in every document before its own scripts. */
        before: (source) => c('Page.addScriptToEvaluateOnNewDocument', { source }),
        async picture() { return Buffer.from((await c('Page.captureScreenshot', { format: 'png' })).data, 'base64'); },
        close: () => call('Target.closeTarget', { targetId }),
      };
      await page.go(url);
      return page;
    },
    async close() {
      await call('Browser.close').catch(() => {});
      await new Promise((r) => { if (chrome.exitCode !== null) r(); else chrome.once('exit', r); });
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
