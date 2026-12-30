import type { BallId, RecipeId } from '../sim/types';
import { drawBall, drawHat, type Mood } from './balls';
import { BALL_R, BALL_Y } from './layout';
import { ellipse, type Ctx } from './util';

/** A snowman for menus and the album: no game state behind it. Origin is the ground. */
export function drawStack(c: Ctx, balls: readonly BallId[], recipe: RecipeId | null, t: number, seed = 0, mood: Mood = 'calm', kick = 0): void {
  ellipse(c, 0, 0, 32, 9);
  c.fillStyle = 'rgba(28,40,83,.25)';
  c.fill();
  const top = balls.length - 1;
  balls.forEach((type, i) => {
    c.save();
    c.translate(Math.sin(t * 1.8 + seed + i * 0.6) * i * 1.1, -BALL_Y[i]! + Math.sin(t * 2.2 + seed) * i * 0.6);
    drawBall(c, { type, r: BALL_R[i]!, top: i === top, health: 1, mood, t, seed, kick: i === top ? kick : 0 });
    if (i === 2) {
      c.translate(0, -BALL_R[2] + 4);
      c.scale(0.92, 0.92);
      drawHat(c, recipe, t);
    }
    c.restore();
  });
}
