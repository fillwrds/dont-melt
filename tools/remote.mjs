// Plays with the keys of a TV remote only: node tools/remote.mjs [url]
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:5199/';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
async function open(name, done) {
  const c = await b.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 });
  const p = await c.newPage();
  p.setDefaultTimeout(4000);
  p.on('console', (m) => m.type() === 'error' && console.log(name, 'console:', m.text()));
  p.on('pageerror', (e) => console.log(name, 'pageerror:', e.message, e.stack));
  await p.addInitScript((s) => localStorage.getItem('dont-melt') ?? localStorage.setItem('dont-melt', s), JSON.stringify({ version: 1, done, stars: {}, recipes: ['classic'], upgrades: [], endlessBest: 0, lang: 'be', autoCollect: true, sfx: false, music: false }));
  await p.goto(url);
  await p.waitForSelector('.menu');
  return p;
}
const press = async (p, keys) => { for (const k of keys.split(' ')) { await p.keyboard.press({ U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight', OK: 'Enter', B: 'Escape' }[k]); await p.waitForTimeout(40); } };
const screen = (p) => p.evaluate(() => document.body.dataset.screen);
const focus = (p) => p.evaluate(() => document.activeElement?.textContent.slice(0, 24));
const men = (p) => p.evaluate(() => app.game.snowmen.map((s) => `${s.row},${s.col},${s.balls.length}`).join(' '));
const shot = (p, n) => p.screenshot({ path: `shots/r-${n}.png` });
const tests = {
  async firstLevel() {
    const p = await open('firstLevel', 0);
    await press(p, 'D'); await shot(p, 'menu');
    await press(p, 'OK'); await press(p, 'OK'); await p.waitForTimeout(300); await shot(p, 'bar');
    await press(p, 'OK R R'); await shot(p, 'field'); await press(p, 'OK');
    console.log('first ball at', await men(p));
    await press(p, 'OK R R OK OK');
    const t0 = Date.now(); let left = 6;
    while (Date.now() - t0 < 52000 && (await screen(p)) === 'play') {
      if (left && (await p.$('.card.ready')) && (await p.evaluate(() => app.zone)) === 'field') { await press(p, 'OK OK OK'); if (--left === 4 || left === 1) await press(p, 'R'); }
      await p.waitForTimeout(250);
    }
    console.log('1-1 with the remote only:', await screen(p), await p.textContent('.panel h2'), '| snowmen', await men(p));
    await press(p, 'OK'); console.log('OK on the win screen opens', await screen(p), await p.textContent('.panel h2'));
  },
  async menus() {
    const p = await open('menus', 9);
    await press(p, 'D D'); const seen = [await focus(p)];
    for (const k of ['D', 'D', 'R', 'D', 'D', 'L']) { await press(p, k); seen.push(await focus(p)); }
    console.log('menu focus:', seen.join(' > '));
    await p.reload(); await p.waitForSelector('.menu');
    await press(p, 'D D OK'); await p.waitForTimeout(200); await shot(p, 'map');
    console.log('map focus', await focus(p)); await press(p, 'L U'); console.log('moved to', await focus(p));
    await press(p, 'B D D D OK'); await p.waitForTimeout(200);
    console.log('screen', await screen(p)); await press(p, 'D D'); await p.waitForTimeout(500);
    console.log('album scrolled by', await p.evaluate(() => document.querySelector('.body').scrollTop));
    await p.goBack().catch(() => {}); await p.waitForTimeout(200);
    console.log('Back as a history step leads to', await screen(p));
  },
  async battle() {
    const p = await open('battle', 9);
    await press(p, 'D'); await press(p, 'OK'); await p.waitForTimeout(100); await press(p, 'OK');
    await p.waitForTimeout(300); console.log('conveyor level', await p.evaluate(() => app.game.level.id));
    await p.waitForTimeout(2500); await press(p, 'OK R D OK'); console.log('from the belt:', await men(p));
    await p.evaluate(() => { app.game.charge = 100; }); await press(p, 'D D D D'); await shot(p, 'snap'); await press(p, 'OK');
    console.log('Down from the last row and OK used Cold Snap', await p.evaluate(() => app.game.charge < 50));
    await press(p, 'B'); console.log('Back:', await screen(p)); await press(p, 'B'); console.log('Back again:', await screen(p));
    await p.goBack().catch(() => {}); await p.waitForTimeout(200); console.log('history Back in a fight:', await screen(p));
    await p.mouse.move(300, 300); await p.mouse.move(320, 320); console.log('mouse turns the remote mode off', await p.evaluate(() => !document.body.classList.contains('remote')));
  },
  async slow() {
    const p = await open('slow', 9);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.waitForTimeout(25000);
    console.log('slow device: picture level', await p.evaluate(() => [app.quality.level, app.canvas.width]));
  },
};
await Promise.all(Object.entries(tests).map(async ([n, f]) => { try { await f(); } catch (e) { console.log(n, 'FAILED', e.message.split('\n')[0]); } }));
await b.close();
