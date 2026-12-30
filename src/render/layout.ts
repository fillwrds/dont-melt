import { COLS, ROWS } from '../sim/types';

/** The whole game lives in a 1280x720 stage; the page scales it. */
export const STAGE = { w: 1280, h: 720 };
export const BOARD = { x: 232, y: 158, cw: 109, ch: 105 };

export const px = (x: number) => BOARD.x + x * BOARD.cw;
/** Ground line of a lane. */
export const py = (row: number) => BOARD.y + (row + 1) * BOARD.ch - 17;

export function cellAt(x: number, y: number): { row: number; col: number } | null {
  const col = Math.floor((x - BOARD.x) / BOARD.cw);
  const row = Math.floor((y - BOARD.y) / BOARD.ch);
  return col >= 0 && col < COLS && row >= 0 && row < ROWS ? { row, col } : null;
}

export const BALL_R = [26, 21.5, 18.5] as const;
/** Centre of the ball above the ground for each floor. */
export const BALL_Y = [24, 58, 88] as const;
