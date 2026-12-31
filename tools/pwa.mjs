// Checks the built app the way GitHub Pages serves it, from a subfolder: node tools/pwa.mjs [url]
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (q, r) => {
  const path = new URL(q.url, 'http://x').pathname;
  try {
    if (!path.startsWith('/dont-melt/')) throw 0;
    const file = path.slice(11) || 'index.html';
    const body = await readFile(`dist/${file}`);
    r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'text/plain' }).end(body);
  } catch { r.writeHead(404).end(); }
});
let url = process.argv[2];
if (!url) { await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); url = `http://127.0.0.1:${server.address().port}/dont-melt/`; }
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, locale: 'be-BY' });
const p = await c.newPage();
p.setDefaultTimeout(8000);
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
p.on('pageerror', (e) => console.log('pageerror:', e.message));
p.on('response', (r) => r.status() >= 400 && console.log('bad response', r.status(), r.url()));
await p.goto(url);
await p.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise((ok) => (navigator.serviceWorker.controller ? ok() : navigator.serviceWorker.addEventListener('controllerchange', ok)))));
const cdp = await c.newCDPSession(p);
const m = await cdp.send('Page.getAppManifest');
const parsed = JSON.parse(m.data);
console.log('manifest', m.url, 'errors', JSON.stringify(m.errors), parsed.display, parsed.orientation);
console.log('install problems', JSON.stringify((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors));
for (const i of parsed.icons) { const r = await c.request.get(new URL(i.src, m.url).href); console.log('icon', i.sizes, i.purpose, r.status()); }
await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = async () => { window.prompted = true; }; window.dispatchEvent(e); });
await p.waitForTimeout(200);
await p.screenshot({ path: 'shots/pwa.png' });
await p.tap('.install');
console.log('install button asks the browser', await p.evaluate(() => window.prompted === true), 'then hides', !(await p.isVisible('.install')));
server.close(); server.closeAllConnections();
await c.setOffline(true);
await p.reload();
await p.tap('.btn.big');
await p.tap('.btn.big');
await p.waitForSelector('.card');
console.log('offline: starts and plays, language', await p.evaluate(() => document.documentElement.lang));
await b.close();
