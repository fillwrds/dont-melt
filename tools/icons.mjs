// Draws the app icons with the game's own art. Needs the dev server: node tools/icons.mjs [url]
import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage();
await p.goto(process.argv[2] ?? 'http://localhost:5199/');
for (const [name, size, zoom, round] of [['icon-192', 192, 1, true], ['icon-512', 512, 1, true], ['maskable-512', 512, 0.78, false], ['apple-180', 180, 0.92, false]]) {
  const url = await p.evaluate(async ([size, zoom, round]) => {
    const { drawStack } = await import('/src/render/stack.ts');
    const { circle, rr, vgrad } = await import('/src/render/util.ts');
    const el = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const c = el.getContext('2d');
    c.scale(size / 200, size / 200);
    c.lineJoin = 'round';
    if (round) { rr(c, 0, 0, 200, 200, 44); c.clip(); }
    c.fillStyle = vgrad(c, 0, 200, '#24336b', '#6a7fe0');
    c.fillRect(0, 0, 200, 200);
    c.fillStyle = '#fff';
    for (const [x, y, r] of [[28, 40, 4], [60, 20, 3], [168, 34, 5], [180, 92, 3], [20, 104, 3], [150, 66, 3]]) { circle(c, x, y, r); c.fill(); }
    c.beginPath(); c.ellipse(100, 206, 150, 44, 0, 0, 7); c.fillStyle = '#eaf2ff'; c.fill();
    c.translate(100, 100); c.scale(zoom, zoom); c.translate(0, 82); c.scale(1.2, 1.2);
    drawStack(c, ['ice', 'flake', 'roller'], 'classic', 1, 2, 'happy');
    return el.toDataURL('image/png');
  }, [size, zoom, round]);
  await writeFile(`public/icons/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
await b.close();
