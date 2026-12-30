// Opens the built file without a server: node tools/built.mjs
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.setDefaultTimeout(4000);
const outside = [];
let errors = 0;
p.on('request', (r) => /^https?:/.test(r.url()) && outside.push(r.url()));
p.on('console', (m) => m.type() === 'error' && (errors++, console.log('console:', m.text())));
p.on('pageerror', (e) => (errors++, console.log('pageerror:', e.message)));
await p.goto('file://' + resolve('dist/index.html'));
await p.click('.btn.big');
await p.click('.btn.big');
await p.click('.card');
await p.mouse.click(286, 420);
await p.waitForTimeout(1500);
console.log('built file: snow', await p.textContent('.snowbox b'), '| errors', errors, '| outside requests', outside.length, '| font', await p.evaluate(() => document.fonts.check('20px "Rubik Variable"')));
await b.close();
