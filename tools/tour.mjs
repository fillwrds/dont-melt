// Clicks through the menus and takes screenshots. node tools/tour.mjs [url]
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:5199/';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const save = (over) => JSON.stringify({ version: 1, done: 0, stars: {}, recipes: [], upgrades: [], endlessBest: 0, lang: 'ru', sfx: true, music: true, ...over });
const mid = { done: 9, stars: { '1-1': 3, '1-2': 3, '1-3': 2, '1-4': 3, '1-5': 2, '2-1': 1, '2-2': 3, '2-3': 2, '2-4': 2 }, recipes: ['classic', 'avalanche', 'matryoshka'], upgrades: ['pantry'], endlessBest: 17 };
async function open(over, size = { width: 1280, height: 720 }) {
  const p = await b.newPage({ viewport: size });
  p.setDefaultTimeout(4000);
  p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  p.on('pageerror', (e) => console.log('pageerror:', e.message, e.stack));
  await p.addInitScript((s) => localStorage.setItem('dont-melt', s), save(over));
  await p.goto(url);
  await p.waitForSelector('.menu');
  await p.waitForTimeout(700);
  return p;
}
const shot = (p, name) => p.screenshot({ path: `shots/t-${name}.png` });
await Promise.all([
  (async () => {
    const p = await open({});
    await shot(p, 'menu0');
    await p.click('.btn.big');
    await p.waitForTimeout(400);
    await shot(p, 'intro');
    await p.click('.btn.big');
    await p.waitForTimeout(2600);
    await shot(p, 'first');
    await p.click('.card');
    await p.mouse.move(290, 420);
    await p.waitForTimeout(400);
    await shot(p, 'first2');
  })(),
  (async () => {
    const p = await open(mid);
    await shot(p, 'menu');
    await p.click('text=Карта');
    await p.waitForTimeout(400);
    await shot(p, 'map');
    await p.click('text=Назад');
    await p.click('text=Альбом');
    await p.waitForTimeout(400);
    await shot(p, 'album');
    await p.click('text=Горячие');
    await p.waitForTimeout(200);
    await shot(p, 'enemies');
    await p.click('text=Назад');
    await p.click('text=Мастерская');
    await p.waitForTimeout(400);
    await shot(p, 'workshop');
  })(),
]);
await b.close();
