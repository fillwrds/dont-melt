import { execFile } from 'node:child_process';
import { availableParallelism, loadavg } from 'node:os';
import { modsFrom, UPGRADES } from '../src/sim/data';
import { Game } from '../src/sim/game';
import { endlessLevel, LEVELS, unlockedBalls } from '../src/sim/levels';
import type { LevelDef } from '../src/sim/types';
import { Bot } from '../src/sim/bot';

/**
 * npm run balance [seeds] [scale]: each level runs in its own process, several at a time.
 * A child gets the level id as the third argument and prints one line.
 */
const SEEDS = Number(process.argv[2] ?? 8);
const SCALE = Number(process.argv[3] ?? 1);
const ONLY = process.argv[4];
const DT = 1 / 30;

function play(level: LevelDef, react: number, limit = 1500, stars = 0) {
  const bought: string[] = [];
  let left = stars;
  for (const u of UPGRADES) if (u.cost <= left) (left -= u.cost), bought.push(u.id);
  const g = new Game(level, modsFrom(bought as never));
  g.autoCollect = true;
  const bot = new Bot(g, react);
  while (g.status === 'playing' && g.time < limit) {
    g.step(DT);
    bot.tick(DT);
    g.drain();
  }
  return g;
}

const avg = (list: number[]) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

function report(level: LevelDef): string {
  const scaled = { ...level, waves: level.waves.map((w) => ({ ...w, budget: w.budget * SCALE })) };
  const cells: string[] = [];
  for (const react of [0.7, 1.6]) {
    const runs = Array.from({ length: SEEDS }, (_, i) => play({ ...scaled, seed: level.seed + i * 101 }, react, 600, Math.floor(level.index * 1.5)));
    const won = runs.filter((g) => g.status === 'won');
    cells.push(
      `react ${react}: win ${String(Math.round((won.length / SEEDS) * 100)).padStart(3)}% stars ${avg(won.map((g) => g.stars())).toFixed(1)} ` +
        `lost ${avg(runs.map((g) => g.ballsLost)).toFixed(1).padStart(4)} mowers ${avg(runs.map((g) => g.mowersUsed)).toFixed(1)} ` +
        `time ${avg(runs.map((g) => g.time)).toFixed(0).padStart(3)}s snow left ${avg(runs.map((g) => g.snow)).toFixed(0)}`,
    );
  }
  return level.id.padEnd(5) + cells.join(' | ');
}

function reportEndless(): string {
  const runs = Array.from({ length: SEEDS }, (_, i) => play(endlessLevel(unlockedBalls(15), 500 + i), 0.9, 1100, 20));
  return 'endless waves: ' + runs.map((g) => `${g.waveIndex + 1}${g.status === 'lost' ? '' : '+'}`).join(' ');
}

if (ONLY) {
  console.log(ONLY === 'endless' ? reportEndless() : report(LEVELS.find((l) => l.id === ONLY)!));
} else {
  const jobs = ['endless', ...LEVELS.map((l) => l.id).reverse()];
  const lines = new Map<string, string>();
  const free = Math.floor(availableParallelism() - loadavg()[0]!);
  const worker = async () => {
    for (let id = jobs.shift(); id; id = jobs.shift()) {
      const name = id;
      const args = ['node_modules/vite-node/dist/cli.mjs', 'tools/balance.ts', String(SEEDS), String(SCALE), name];
      await new Promise<void>((done) =>
        execFile(process.execPath, args, (err, out, stderr) => {
          lines.set(name, err ? `${name} FAILED ${stderr.slice(0, 400)}` : out.trim());
          done();
        }),
      );
    }
  };
  await Promise.all(Array.from({ length: Math.min(8, Math.max(2, free - 2)) }, worker));
  for (const id of [...LEVELS.map((l) => l.id), 'endless']) console.log(lines.get(id));
}
