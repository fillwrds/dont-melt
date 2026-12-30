import { BALL_ORDER, ENEMY_ORDER, RECIPE_ORDER, RECIPES } from '../src/sim/data';
import { Game } from '../src/sim/game';
import { LEVELS } from '../src/sim/levels';
import { drawBall } from '../src/render/balls';
import { drawEnemy } from '../src/render/enemies';
import { Renderer } from '../src/render/renderer';
import { drawStack } from '../src/render/stack';
import { setSpriteScale } from '../src/render/util';

const a = document.getElementById('a') as HTMLCanvasElement;
a.width = 1280;
a.height = 900;
const c = a.getContext('2d')!;
setSpriteScale(2);
BALL_ORDER.forEach((type, i) => {
  c.save();
  c.translate(70 + i * 105, 70);
  drawBall(c, { type, r: 40, top: true, health: 1, mood: (['calm', 'fierce', 'worried', 'happy'] as const)[i % 4]!, t: 1, seed: i, kick: 0, glow: 1 });
  c.restore();
});
RECIPE_ORDER.forEach((id, i) => {
  c.save();
  c.translate(60 + i * 105, 290);
  drawStack(c, RECIPES[id], id, 1, i, 'fierce');
  c.restore();
});
ENEMY_ORDER.slice(0, 8).forEach((type, i) => {
  c.save();
  c.translate(80 + i * 130, 450);
  c.scale(1.2, 1.2);
  drawEnemy(c, { type, walk: 1.3, t: 2, seed: i, health: 1, attacking: false, boiling: false, frozen: false, kick: 0 });
  c.restore();
});
ENEMY_ORDER.slice(8).forEach((type, i) => {
  c.save();
  c.translate(200 + i * 330, 880);
  c.scale(1.1, 1.1);
  drawEnemy(c, { type, walk: 1.3, t: 2, seed: i, health: i ? 0.4 : 1, attacking: false, boiling: false, frozen: false, kick: 0 });
  c.restore();
});

const level = LEVELS[Number(new URLSearchParams(location.search).get('level') ?? 8)]!;
const g = new Game({ ...level, conveyor: undefined, startSnow: 99999, cards: BALL_ORDER });
const put = (row: number, col: number, ...types: (typeof BALL_ORDER)[number][]) => {
  for (const t of types) {
    g.cooldowns[t] = 0;
    g.tiles[row]![col]!.kind = 'snow';
    g.place(t, row, col);
  }
};
put(0, 0, 'flake', 'flake', 'flake');
put(0, 1, 'roller', 'roller', 'roller');
put(0, 3, 'ice', 'icicle');
put(1, 0, 'flake', 'flake');
put(1, 1, 'mandarin', 'blizzard', 'flake');
put(1, 4, 'ice', 'ice', 'cracker');
put(2, 0, 'flake', 'roller', 'ice');
put(2, 2, 'icicle', 'icicle', 'icicle');
put(3, 1, 'roller', 'coal', 'roller');
put(3, 3, 'blizzard', 'blizzard', 'icicle');
put(4, 0, 'flake');
put(4, 2, 'mandarin', 'mandarin', 'cracker');
for (const [t, r, x] of [['candle', 0, 6], ['match', 0, 7.7], ['kettle', 1, 6.4], ['lantern', 1, 7.8], ['toaster', 2, 7.4], ['dryer', 3, 6.2], ['iron', 3, 8], ['heater', 4, 6.8], ['candle', 4, 8.3]] as const) g.spawn(t, r, x);
if (level.boss) g.spawn(level.boss, 2, 8);
const r = new Renderer(document.getElementById('b') as HTMLCanvasElement);
r.resize(1280, 720);
for (let i = 0; i < 60 * 4; i++) {
  g.step(1 / 60);
  for (const e of g.drain()) r.onEvent(e, g, { recipe: (id) => id });
  r.draw(g, { row: 4, col: 4, tool: 'ball', ball: 'ice', ok: true, x: 0, y: 0 }, 1 / 60, true);
}
document.title = 'ready';
