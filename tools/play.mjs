// Plays through the real page. Needs the dev server: node tools/play.mjs [url]
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:5199/';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--autoplay-policy=no-user-gesture-required', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
const all = ['classic', 'avalanche', 'queen', 'fortress', 'porcupine', 'stoker', 'matryoshka', 'salute', 'ded', 'frost', 'walrus'];
async function open(done, recipes = all) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await c.newPage();
  p.setDefaultTimeout(4000);
  p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  p.on('pageerror', (e) => console.log('pageerror:', e.message, e.stack));
  await p.addInitScript((s) => localStorage.getItem('dont-melt') ?? localStorage.setItem('dont-melt', s), JSON.stringify({ version: 1, done, stars: {}, recipes, upgrades: [], endlessBest: 0, lang: 'ru', sfx: true, music: true }));
  await p.goto(url);
  await p.waitForSelector('.menu');
  return p;
}
const shot = (p, name) => p.screenshot({ path: `shots/p-${name}.png` });

/** First level by hand: real clicks and mouse moves only. */
async function byHand() {
  const p = await open(0, []);
  await p.click('.btn.big');
  await p.click('.btn.big');
  await p.click('.speed');
  await p.click('.speed');
  const spots = [[286, 420], [286, 420], [286, 420], [395, 420], [395, 420], [395, 420], [504, 420], [504, 420]];
  const t0 = Date.now();
  let shots = 0;
  while (Date.now() - t0 < 55000 && !(await p.$('.panel'))) {
    for (const f of await p.evaluate(() => app.game.flakes.map((f) => [232 + f.x * 109, 158 + (f.y + 1) * 105 - 41]))) await p.mouse.move(...f);
    if (spots.length && (await p.$('.card.ready'))) {
      await p.click('.card.ready');
      const [x, y] = spots.shift();
      await p.mouse.click(x, y);
    }
    await p.waitForTimeout(120);
    if (++shots === 60) await shot(p, 'hand');
  }
  await p.waitForTimeout(1800);
  await shot(p, 'hand-end');
  console.log('1-1 by hand:', await p.textContent('.panel h2'), 'balls left to place', spots.length, 'save', await p.evaluate(() => localStorage.getItem('dont-melt')));
  await p.click('.panel .btn.big');
  await p.waitForTimeout(500);
  await shot(p, 'hand-next');
}

/** Later levels: the bot thinks, the page draws. Wind the clock, then watch. */
async function byBot(level, seconds, name, until) {
  const p = await open(Math.min(level, 14));
  await p.evaluate(async ({ level, seconds, until }) => {
    const { Bot } = await import('/src/sim/bot.ts');
    const { LEVELS } = await import('/src/sim/levels.ts');
    if (level === 100) app.playEndless();
    else app.showIntro(LEVELS[level]);
    document.querySelector('.btn.big').click();
    const g = app.game;
    const bot = new Bot(g, 0.6, 0.05);
    const test = until ? new Function('g', `return ${until}`) : () => false;
    for (let i = 0; i < seconds * 60 && !test(g) && g.status === 'playing' && !g.choosing; i++) {
      bot.tick(1 / 60);
      g.step(1 / 60);
      if (i < seconds * 60 - 60) g.drain();
    }
    setInterval(() => app.paused || bot.tick(0.1), 100);
  }, { level, seconds, until });
  await p.waitForTimeout(2300);
  await shot(p, `${name}-a`);
  await p.waitForTimeout(1700);
  await shot(p, `${name}-b`);
  console.log(name, await p.evaluate(() => `${app.game.status} t=${app.game.time.toFixed(0)} enemies=${app.game.enemies.length} men=${app.game.snowmen.length}`));
}
await Promise.all([
  byHand(),
  byBot(4, 130, 'toaster', 'g.enemies.length > 9'),
  byBot(7, 100, 'conveyor', 'g.enemies.length > 12'),
  byBot(9, 200, 'samovar', 'g.enemies.some(e => e.type === "samovar" && e.x < 8)'),
  byBot(14, 300, 'stove', 'g.hazards.some(h => h.kind === "fire")'),
  byBot(100, 400, 'endless', 'g.choosing'),
]);
await b.close();
