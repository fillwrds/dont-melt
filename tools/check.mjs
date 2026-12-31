// Screens and devices the main run does not cover. node tools/check.mjs [url]
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:5199/';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
async function open(name, done, ctx = {}, over = {}) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, ...ctx });
  const p = await c.newPage();
  p.setDefaultTimeout(4000);
  p.on('console', (m) => m.type() === 'error' && console.log(name, 'console:', m.text()));
  p.on('pageerror', (e) => console.log(name, 'pageerror:', e.message, e.stack));
  await p.addInitScript((s) => localStorage.getItem('dont-melt') ?? localStorage.setItem('dont-melt', s), JSON.stringify({ version: 1, done, stars: {}, recipes: [], upgrades: [], endlessBest: 0, lang: 'be', sfx: true, music: true, ...over }));
  await p.goto(url);
  await p.waitForSelector('.menu');
  return p;
}
const shot = (p, n) => p.screenshot({ path: `shots/c-${n}.png` });
const wind = (p, seconds, until = 'false') =>
  p.evaluate(async ([seconds, until]) => {
    const { Bot } = await import('/src/sim/bot.ts');
    const g = app.game;
    const bot = new Bot(g, 0.6, 0.05);
    const test = new Function('g', `return ${until}`);
    for (let i = 0; i < seconds * 60 && g.status === 'playing' && !test(g); i++) { bot.tick(1 / 60); g.step(1 / 60); if (!g.choosing) g.drain(); }
  }, [seconds, until]);
const tests = {
  async touch() {
    const p = await open('touch', 3, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await p.tap('.btn.big'); await p.tap('.btn.big'); await p.waitForTimeout(400);
    await p.tap('.card >> nth=0');
    const at = (row, col) => p.evaluate(([row, col]) => { const s = Math.min(innerWidth / 1280, innerHeight / 720); return [(innerWidth - 1280 * s) / 2 + (232 + (col + 0.5) * 109) * s, (innerHeight - 720 * s) / 2 + (158 + (row + 0.6) * 105) * s]; }, [row, col]);
    await p.touchscreen.tap(...(await at(2, 1)));
    await p.waitForTimeout(700);
    await shot(p, 'touch');
    console.log('touch: snowmen', await p.evaluate(() => app.game.snowmen.map((s) => [s.row, s.col, s.balls.length].join())));
  },
  async portrait() { const p = await open('portrait', 3, { viewport: { width: 390, height: 844 } }); await shot(p, 'portrait'); },
  async drag() {
    const p = await open('drag', 3); await p.click('.btn.big'); await p.click('.btn.big');
    const box = await p.locator('.card').first().boundingBox();
    await p.mouse.move(box.x + 30, box.y + 30); await p.mouse.down(); await p.mouse.move(400, 400, { steps: 5 }); await p.mouse.up();
    await p.waitForTimeout(100);
    console.log('drag: snowmen', await p.evaluate(() => app.game.snowmen.length), 'tool cleared', await p.evaluate(() => !document.body.classList.contains('holding')));
    await p.keyboard.press('KeyP'); await p.waitForTimeout(400); await shot(p, 'pause');
    const t = await p.evaluate(() => app.game.time); await p.waitForTimeout(300);
    console.log('pause holds the clock', t === (await p.evaluate(() => app.game.time)));
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    console.log('resumed', t < (await p.evaluate(() => app.game.time)));
  },
  async boons() {
    const p = await open('boons', 9, { viewport: { width: 1600, height: 720 } });
    await p.click('.btn.night'); await p.click('.btn.big');
    await wind(p, 400, 'g.choosing'); await p.waitForTimeout(700); await shot(p, 'boons');
    await p.click('.present'); await p.waitForTimeout(300);
    console.log('boon taken', await p.evaluate(() => app.game.boons), 'goes on', await p.evaluate(() => !app.game.choosing && !document.querySelector('.panel')));
  },
  async lose() {
    const p = await open('lose', 3); await p.click('.btn.big'); await p.click('.btn.big');
    await p.evaluate(() => { const g = app.game; g.mowers.forEach((m) => (m.state = 'gone')); g.spawn('kettle', 2, 0.2); });
    await p.waitForSelector('.panel.lose', { timeout: 9000 }); await p.waitForTimeout(400); await shot(p, 'lose');
    await p.click('.btn.big'); console.log('retry', await p.evaluate(() => app.game.status));
  },
  async snap() {
    const p = await open('snap', 8, {}, { recipes: ['avalanche'] }); await p.click('.btn.big'); await p.click('.btn.big');
    await wind(p, 170, 'g.enemies.length > 9 && g.time > 90');
    await p.evaluate(() => { app.game.charge = 100; }); await p.waitForTimeout(100);
    await p.keyboard.press('Space'); await p.waitForTimeout(330); await shot(p, 'snap'); await p.waitForTimeout(900); await shot(p, 'snap2');
    const ms = await p.evaluate(() => { const r = app.renderer; const t = performance.now(); for (let i = 0; i < 120; i++) r.draw(app.game, null, 1 / 60, false); r.c.getImageData(0, 0, 1, 1); return (performance.now() - t) / 120; });
    console.log('frame', ms.toFixed(2), 'ms, software drawing');
  },
  async final() {
    const p = await open('final', 14); await p.click('.btn.big'); await p.click('.btn.big');
    await p.evaluate(() => { app.game.status = 'won'; app.game.emit({ type: 'win', stars: 3 }); });
    await p.waitForSelector('.panel.win', { timeout: 6000 }); await p.waitForTimeout(1700); await shot(p, 'final');
    await p.click('.panel .btn'); await p.waitForTimeout(400); await shot(p, 'map');
  },
  async sound() {
    const p = await open('sound', 9); await p.click('.toggle >> nth=1'); await p.click('.toggle >> nth=1');
    const r = await p.evaluate(async () => {
      const a = app.audio; const an = a.ctx.createAnalyser(); an.fftSize = 2048; a.master.connect(an);
      const buf = new Float32Array(2048);
      const peak = async (ms) => { let m = 0; const t = performance.now(); while (performance.now() - t < ms) { an.getFloatTimeDomainData(buf); for (const v of buf) m = Math.max(m, Math.abs(v)); await new Promise((r) => setTimeout(r, 25)); } return +m.toFixed(3); };
      const out = {}; a.play('boss'); out.bossMusic = await peak(2500); a.musicOn = false; a.apply(); await peak(1500);
      for (const id of ['place', 'throw', 'flake', 'recipe', 'boom', 'snap', 'lost', 'win', 'bite', 'wind', 'fire']) { a.sfx(id); out[id] = await peak(280); await peak(600); }
      return out;
    });
    console.log('sound peaks', JSON.stringify(r));
  },
  async autoCollect() {
    const p = await open('autoCollect', 3); await p.click('.btn.big'); await p.click('.btn.big');
    const r = await p.evaluate(() => { const g = app.game; const run = () => { g.flakes = []; const s = g.snow; for (let i = 0; i < 60 * 25; i++) { g.step(1 / 60); g.drain(); } return g.snow - s; }; const on = run(); app.setOption('autoCollect', false); return { on, off: run() }; });
    console.log('auto collect: snow with it', r.on, 'without it', r.off);
  },
  async ukrainian() { const p = await open('ukrainian', 9, {}, { lang: 'uk' }); await shot(p, 'uk-menu'); await p.click('text=Альбом'); await p.waitForTimeout(400); await shot(p, 'uk-album'); await p.click('text=Кульки'); await p.waitForTimeout(200); await shot(p, 'uk-balls'); },
  async english() { const p = await open('english', 9, {}, { lang: 'en' }); await shot(p, 'english'); await p.click('text=Workshop'); await p.waitForTimeout(400); await shot(p, 'workshop'); },
};
await Promise.all(Object.entries(tests).map(async ([n, f]) => { try { await f(); } catch (e) { console.log(n, 'FAILED', e.message.split('\n')[0]); } }));
await b.close();
