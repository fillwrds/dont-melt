import { RECIPES } from '../sim/data';
import type { BallId, EnemyId, RecipeId } from '../sim/types';
import { drawBall, type Mood } from '../render/balls';
import { drawEnemy, ENEMY_HEIGHT, ENEMY_WIDTH } from '../render/enemies';
import { drawStack } from '../render/stack';
import { circle, ink, INK, line, rgrad, rr, snowflake, star, type Ctx } from '../render/util';
import { icon } from './dom';

export const ballIcon = (type: BallId, size: number, mood: Mood = 'calm') =>
  icon(size, size, (c) => {
    c.translate(size / 2 - size * 0.03, size / 2 + size * 0.03);
    drawBall(c, { type, r: size * 0.33, top: true, health: 1, mood, t: 1, seed: 1, kick: 0 });
  });

export const stackIcon = (balls: readonly BallId[], recipe: RecipeId | null, w: number, h: number, mood: Mood = 'calm') =>
  icon(w, h, (c) => {
    const k = h / 166;
    c.translate(w / 2, h - 12 * k);
    c.scale(k, k);
    drawStack(c, balls, recipe, 1, 2, mood);
  });

export const recipeIcon = (id: RecipeId, w: number, h: number) => stackIcon(RECIPES[id], id, w, h, 'happy');

export const enemyIcon = (type: EnemyId, w: number, h: number) =>
  icon(w, h, (c) => {
    const lift = type === 'lantern' ? 52 : 0;
    const top = type === 'match' || type === 'candle' ? 26 : 8;
    const k = Math.min((h - 10) / (ENEMY_HEIGHT[type] - lift + top), (w - 8) / (ENEMY_WIDTH[type] * 1.25));
    c.translate(w / 2, h - 6 + lift * k);
    c.scale(k, k);
    drawEnemy(c, { type, walk: 1.3, t: 2, seed: 3, health: 1, attacking: false, boiling: false, frozen: false, kick: 0 });
  });

export const flakeIcon = (size: number) =>
  icon(size, size, (c) => {
    const m = size / 2;
    circle(c, m, m, m - 2);
    ink(c, rgrad(c, m - 5, m - 6, size * 0.7, '#ffffff', '#a9ddff', '#5fa8ee'), 2.4);
    snowflake(c, m, m, m * 0.62, '#ffffff', size * 0.09, 0.3);
  });

export const starIcon = (size: number, on: boolean) =>
  icon(size, size, (c) => {
    star(c, size / 2, size / 2 + size * 0.03, size * 0.43);
    ink(c, on ? '#ffd23f' : 'rgba(255,255,255,.28)', size * 0.07);
  });

export const broomIcon = (size: number) =>
  icon(size, size, (c) => {
    c.scale(size / 48, size / 48);
    line(c, [35, 8, 21, 27], 8, INK);
    line(c, [35, 8, 21, 27], 4, '#c98a4b');
    c.beginPath();
    c.moveTo(14, 22);
    c.lineTo(27, 31);
    c.lineTo(20, 44);
    c.lineTo(5, 34);
    c.closePath();
    ink(c, '#ffd23f', 2.6);
    for (const i of [0, 1, 2]) line(c, [17 + i * 3, 27 + i * 2.2, 11 + i * 4, 36 + i * 2.5], 1.6, '#c98a1e');
    line(c, [14, 22, 27, 31], 5, '#e4404f');
  });

export const guardIcon = (size: number, c0 = '#ffffff') =>
  icon(size, size, (c: Ctx) => {
    circle(c, size / 2, size / 2, size * 0.4);
    ink(c, c0, 2.4);
  });

export const lockIcon = (size: number) =>
  icon(size, size, (c) => {
    c.scale(size / 32, size / 32);
    c.beginPath();
    c.arc(16, 14, 6, Math.PI, 0);
    c.lineWidth = 4;
    c.strokeStyle = INK;
    c.stroke();
    rr(c, 7, 14, 18, 14, 4);
    ink(c, '#aebbdc', 2.4);
  });
