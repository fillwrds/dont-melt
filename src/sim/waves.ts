import type { EnemyId, Wave } from './types';

/** Enemy kinds and the endless wave from which they appear. */
const ENTRY: [EnemyId, number, number][] = [
  ['candle', 0, 5],
  ['match', 2, 2.5],
  ['kettle', 3, 2.5],
  ['toaster', 5, 2],
  ['lantern', 6, 1.8],
  ['dryer', 8, 1.6],
  ['iron', 10, 1.6],
  ['heater', 12, 1.4],
];

/** Wave number n (from 0) of the endless Polar Night. */
export function endlessWave(n: number): Wave {
  const pool = Object.fromEntries(ENTRY.filter(([, from]) => n >= from).map(([id, , w]) => [id, w]));
  const flag = n % 6 === 5;
  const budget = (2.5 + n * 1.7 + (n * n) / 12) * (flag ? 1.5 : 1);
  const extra: EnemyId[] = [];
  if (n % 24 === 11) extra.push('samovar');
  if (n % 24 === 23) extra.push('stove');
  return { budget: extra.length ? budget * 0.5 : budget, pool, flag, extra };
}
