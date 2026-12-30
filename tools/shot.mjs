// node tools/shot.mjs <url> <out.png> [width] [height]
import { chromium } from 'playwright-core';
const [url, out, w = 1280, h = 1640] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
p.on('pageerror', (e) => console.log('pageerror:', e.message));
await p.goto(url);
await p.waitForFunction(() => document.title === 'ready', null, { timeout: 20000 }).catch(() => console.log('not ready'));
await p.screenshot({ path: out });
await b.close();
