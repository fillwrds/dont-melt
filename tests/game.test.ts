import { describe, expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { BALLS, ENEMIES, findRecipe } from '../src/sim/data';
import type { BallId, LevelDef } from '../src/sim/types';

const sandbox = (over: Partial<LevelDef> = {}): LevelDef => ({
  id: 'test',
  world: 1,
  index: 0,
  rows: [0, 1, 2, 3, 4],
  cards: ['roller', 'flake', 'ice', 'icicle', 'cracker', 'mandarin', 'blizzard', 'coal'],
  startSnow: 5000,
  skyEvery: 0,
  firstWave: 9999,
  waveEvery: 30,
  waves: [{ budget: 1, pool: { candle: 1 } }],
  seed: 1,
  refreeze: 14,
  ...over,
});

const make = (over: Partial<LevelDef> = {}) => new Game(sandbox(over));

const run = (g: Game, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) g.step(1 / 60);
};

/** Places balls without waiting for cooldowns. */
const build = (g: Game, row: number, col: number, ...balls: BallId[]) => {
  for (const b of balls) {
    g.cooldowns[b] = 0;
    expect(g.place(b, row, col)).toBe(true);
  }
  return g.snowmanAt(row, col)!;
};

describe('building snowmen', () => {
  it('stacks up to three balls, each on top of the last', () => {
    const g = make();
    const s = build(g, 2, 1, 'ice', 'flake', 'roller');
    expect(s.balls.map((b) => b.type)).toEqual(['ice', 'flake', 'roller']);
    g.cooldowns.ice = 0;
    expect(g.place('ice', 2, 1)).toBe(false);
  });

  it('takes snow and starts the cooldown', () => {
    const g = make({ startSnow: 120 });
    expect(g.place('roller', 0, 0)).toBe(true);
    expect(g.snow).toBe(20);
    expect(g.cooldowns.roller).toBeCloseTo(BALLS.roller.cooldown);
    expect(g.canPlace('flake', 0, 0)).toBe('snow');
    run(g, 1);
    g.snow = 500;
    expect(g.canPlace('roller', 0, 0)).toBe('cooldown');
  });

  it('refuses a new snowman on a puddle, but allows to grow one that stands there', () => {
    const g = make();
    g.tiles[1]![3]!.kind = 'puddle';
    expect(g.canPlace('roller', 1, 3)).toBe('puddle');
    build(g, 1, 4, 'ice');
    g.tiles[1]![4]!.kind = 'puddle';
    expect(g.canPlace('roller', 1, 4)).toBe('ok');
  });

  it('refuses closed lanes and cards the level does not have', () => {
    const g = make({ rows: [2], cards: ['roller'] });
    expect(g.canPlace('roller', 1, 0)).toBe('blocked');
    expect(g.canPlace('ice', 2, 0)).toBe('blocked');
  });

  it('gives part of the price back when the top ball is removed', () => {
    const g = make({ startSnow: 1000 });
    build(g, 0, 0, 'ice', 'roller');
    const before = g.snow;
    g.removeTop(0, 0);
    expect(g.snapshotStack(0, 0)).toEqual(['ice']);
    expect(g.snow).toBe(before + 35);
  });
});

describe('recipes', () => {
  it('does not depend on the order of balls', () => {
    expect(findRecipe(['flake', 'ice', 'roller'])).toBe('classic');
    expect(findRecipe(['roller', 'flake', 'ice'])).toBe('classic');
    expect(findRecipe(['roller', 'flake', 'cracker'])).toBeNull();
  });

  it('announces a finished recipe and drops it when a ball is lost', () => {
    const g = make();
    const s = build(g, 0, 0, 'roller', 'roller', 'roller');
    expect(s.recipe).toBe('avalanche');
    expect(g.drain().some((e) => e.type === 'recipe' && e.id === 'avalanche')).toBe(true);
    g.damageBottom(s, 1000);
    expect(s.recipe).toBeNull();
  });
});

describe('melting', () => {
  it('melts the lowest ball first and keeps the upper balls whole', () => {
    const g = make();
    const s = build(g, 0, 3, 'roller', 'ice');
    g.damageBottom(s, BALLS.roller.hp + 50);
    expect(s.balls.map((b) => b.type)).toEqual(['ice']);
    expect(s.balls[0]!.hp).toBe(BALLS.ice.hp);
  });

  it('lets a candle walk up to a snowman, stop and melt it', () => {
    const g = make();
    build(g, 0, 5, 'flake');
    const e = g.spawn('candle', 0, 6.6);
    run(g, 3);
    expect(e.attacking).toBe(true);
    expect(e.x).toBeGreaterThan(5.5);
    run(g, 6);
    expect(g.snowmanAt(0, 5)).toBeUndefined();
  });

  it('blows up a cracker when it melts', () => {
    const g = make();
    const s = build(g, 1, 4, 'cracker');
    const near = g.spawn('candle', 1, 5);
    const beside = g.spawn('candle', 2, 4.6);
    const far = g.spawn('candle', 4, 5);
    g.damageBottom(s, 100);
    expect(near.hp).toBeLessThanOrEqual(0);
    expect(beside.hp).toBeLessThanOrEqual(0);
    expect(far.hp).toBe(ENEMIES.candle.hp);
  });

  it('makes a match burst on contact and hurt every ball', () => {
    const g = make();
    const s = build(g, 0, 4, 'ice', 'ice');
    g.spawn('match', 0, 5.6);
    run(g, 2);
    expect(g.enemies).toHaveLength(0);
    expect(s.balls.every((b) => b.hp < b.maxHp)).toBe(true);
  });
});

describe('rolling snowballs', () => {
  const powerAfter = (thawed: boolean) => {
    const g = make();
    if (thawed) for (const t of g.tiles[2]!) Object.assign(t, { kind: 'puddle', warmth: 1, timer: 60 });
    const shot = g.fire('roll', 2, 0.8, 16, 0);
    run(g, 1.7);
    return shot.power;
  };

  it('grow on snow and shrink on thawed ground', () => {
    const snow = powerAfter(false);
    const wet = powerAfter(true);
    expect(snow).toBeGreaterThan(30);
    expect(wet).toBeLessThan(16);
  });

  it('roll on with what is left after a kill', () => {
    const g = make();
    const a = g.spawn('candle', 2, 4);
    const b = g.spawn('candle', 2, 5);
    a.hp = 5;
    g.fire('roll', 2, 1, 40, 0);
    run(g, 1.5);
    expect(g.enemies).not.toContain(a);
    expect(b.hp).toBeLessThan(b.maxHp);
  });

  it('do not wake up without a target', () => {
    const g = make();
    build(g, 2, 0, 'roller');
    run(g, 4);
    expect(g.shots).toHaveLength(0);
  });
});

describe('height', () => {
  it('only the third floor reaches flying lanterns', () => {
    const low = make();
    build(low, 0, 0, 'roller', 'roller');
    const a = low.spawn('lantern', 0, 6);
    run(low, 4);
    expect(a.hp).toBe(a.maxHp);

    const tall = make();
    build(tall, 0, 0, 'ice', 'ice', 'roller');
    const b = tall.spawn('lantern', 0, 6);
    run(tall, 4);
    expect(b.hp).toBeLessThan(b.maxHp);
  });

  it('lanterns fly over snowmen', () => {
    const g = make();
    build(g, 0, 4, 'ice');
    const e = g.spawn('lantern', 0, 5);
    run(g, 6);
    expect(e.x).toBeLessThan(4);
  });
});

describe('thaw and Cold Snap', () => {
  it('turns the ground under an enemy into a puddle that freezes back', () => {
    const g = make();
    const e = g.spawn('candle', 3, 6.9);
    run(g, 4);
    expect(g.tiles[3]![6]!.kind).toBe('puddle');
    g.enemies.splice(g.enemies.indexOf(e), 1);
    run(g, 16);
    expect(g.tiles[3]![6]!.kind).toBe('snow');
  });

  it('needs a full charge', () => {
    const g = make();
    g.charge = 50;
    expect(g.coldSnap()).toBe(false);
    g.charge = 100;
    expect(g.coldSnap()).toBe(true);
    expect(g.charge).toBe(0);
  });

  it('freezes solid those who stand on puddles and only slows the rest', () => {
    const g = make();
    const wet = g.spawn('candle', 0, 6.5);
    const dry = g.spawn('candle', 1, 6.5);
    g.tiles[0]![6]!.kind = 'puddle';
    g.charge = 100;
    g.coldSnap();
    expect(wet.frozen).toBeGreaterThan(3);
    expect(dry.frozen).toBe(0);
    expect(dry.slow).toBeGreaterThan(0);
    expect(g.tiles[0]![6]!.kind).toBe('ice');
  });

  it('heals snowmen', () => {
    const g = make();
    const s = build(g, 0, 0, 'ice');
    g.damageBottom(s, 300);
    const before = s.balls[0]!.hp;
    g.charge = 100;
    g.coldSnap();
    expect(s.balls[0]!.hp).toBeGreaterThan(before);
  });
});

describe('special balls', () => {
  it('coal speeds up its snowman but melts it', () => {
    const count = (balls: BallId[]) => {
      const g = make();
      const s = build(g, 0, 0, ...balls);
      const e = g.spawn('stove', 1, 8);
      e.frozen = 100;
      let shots = 0;
      for (let i = 0; i < 60 * 12; i++) {
        g.step(1 / 60);
        shots += g.drain().filter((x) => x.type === 'shoot').length;
      }
      return { shots, hp: s.balls[0]!.hp };
    };
    const plain = count(['roller']);
    const hot = count(['roller', 'coal']);
    expect(hot.shots).toBeGreaterThan(plain.shots * 1.3);
    expect(hot.hp).toBeLessThan(plain.hp);
  });

  it('icicles pass through a whole line', () => {
    const g = make();
    const list = [4, 5, 6].map((x) => g.spawn('candle', 0, x));
    g.fire('icicle', 0, 1, 18, 0);
    run(g, 1.2);
    expect(list.every((e) => e.hp < e.maxHp)).toBe(true);
  });

  it('icicles ignore armour, snowballs do not', () => {
    const g = make();
    const a = g.spawn('iron', 0, 5);
    const b = g.spawn('iron', 1, 5);
    a.frozen = b.frozen = 0;
    g.fire('icicle', 0, 4, 18, 0);
    g.fire('roll', 1, 4, 18, 0);
    run(g, 0.6);
    expect(a.maxHp - a.hp).toBeGreaterThan(b.maxHp - b.hp);
  });

  it('mandarins splash neighbours and reach fliers', () => {
    const g = make();
    build(g, 2, 0, 'mandarin');
    const a = g.spawn('lantern', 2, 6);
    const b = g.spawn('candle', 1, 6);
    run(g, 2.5);
    expect(a.hp).toBeLessThan(a.maxHp);
    expect(b.hp).toBeLessThan(b.maxHp);
  });

  it('blizzard slows enemies in front', () => {
    const g = make();
    build(g, 0, 2, 'blizzard');
    const e = g.spawn('kettle', 0, 4.8);
    run(g, 1);
    expect(e.slow).toBeGreaterThan(0);
  });

  it('flakes bring snow that must be caught', () => {
    const g = make({ startSnow: 50 });
    build(g, 0, 0, 'flake');
    run(g, 6);
    expect(g.flakes).toHaveLength(1);
    expect(g.snow).toBe(0);
    g.collect(g.flakes[0]!.uid);
    expect(g.snow).toBe(25);
  });
});

describe('end of a level', () => {
  it('rolls the giant snowball once, then the level is lost', () => {
    const g = make();
    const first = g.spawn('candle', 2, 0.1);
    run(g, 4);
    expect(g.enemies).not.toContain(first);
    expect(g.mowers[2]!.state).toBe('gone');
    expect(g.status).toBe('playing');
    g.spawn('candle', 2, 0.1);
    run(g, 3);
    expect(g.status).toBe('lost');
  });

  it('is won when all waves are dead', () => {
    const g = make({ firstWave: 0.5, waves: [{ budget: 2, pool: { candle: 1 } }] });
    for (let i = 0; i < 60 * 30 && g.status === 'playing'; i++) {
      g.step(1 / 60);
      for (const e of g.enemies) g.hurt(e, 999, 'blast');
    }
    expect(g.status).toBe('won');
    expect(g.stars()).toBe(3);
  });

  it('gives the same run for the same seed', () => {
    const play = () => {
      const g = make({ firstWave: 1, waves: [{ budget: 9, pool: { candle: 2, match: 1, kettle: 1 } }] });
      run(g, 20);
      return g.enemies.map((e) => [e.type, e.row, e.x.toFixed(4)]);
    };
    expect(play()).toEqual(play());
  });
});

describe('conveyor', () => {
  it('hands out free balls and takes the used one off the belt', () => {
    const g = make({ conveyor: { every: 1, pool: { roller: 1 } }, startSnow: 0 });
    run(g, 2.5);
    const n = g.belt.length;
    expect(n).toBeGreaterThan(1);
    expect(g.placeFromBelt(0, 0, 0)).toBe(true);
    expect(g.belt).toHaveLength(n - 1);
    expect(g.snapshotStack(0, 0)).toEqual(['roller']);
  });
});

describe('bosses', () => {
  it('samovar comes in, attacks and can be killed', () => {
    const g = make({ firstWave: 0.5, boss: 'samovar', waves: [{ budget: 0, pool: { candle: 1 }, extra: ['samovar'] }] });
    build(g, 2, 2, 'ice');
    run(g, 20);
    const boss = g.enemies.find((e) => e.type === 'samovar')!;
    expect(boss.x).toBeLessThan(8.5);
    expect(g.drain().some((e) => e.type === 'hazard')).toBe(true);
    g.hurt(boss, 99999, 'blast');
    for (const e of [...g.enemies]) g.hurt(e, 99999, 'blast');
    run(g, 1);
    expect(g.status).toBe('won');
  });

  it('ice stops the fire of the stove', () => {
    const g = make();
    const back = build(g, 2, 1, 'flake');
    const wall = build(g, 2, 5, 'ice');
    const front = build(g, 2, 7, 'roller');
    g.breatheFire(2);
    run(g, 3);
    expect(back.balls[0]!.hp).toBe(back.balls[0]!.maxHp);
    expect(wall.balls[0]!.hp).toBeLessThan(wall.balls[0]!.maxHp);
    expect(front.balls[0]!.hp).toBeLessThan(front.balls[0]!.maxHp);
  });
});

describe('endless mode', () => {
  it('stops for a boon after every third wave and applies the choice', () => {
    const g = make({ endless: true, firstWave: 0.2, waveEvery: 5 });
    let options: string[] = [];
    for (let i = 0; i < 60 * 200 && !options.length; i++) {
      g.step(1 / 60);
      for (const e of [...g.enemies]) g.hurt(e, 99999, 'blast');
      for (const ev of g.drain()) if (ev.type === 'boons') options = ev.options;
    }
    expect(new Set(options).size).toBe(3);
    const time = g.time;
    run(g, 1);
    expect(g.time).toBe(time);
    g.chooseBoon(g.boonOptions[0]!);
    run(g, 1);
    expect(g.time).toBeGreaterThan(time);
  });
});

describe('stars', () => {
  it('does not count a blown cracker as a melted ball', () => {
    const g = make();
    const s = build(g, 2, 3, 'cracker');
    g.damageBottom(s, 999);
    expect(g.snowmen).toHaveLength(0);
    expect(g.ballsLost).toBe(0);
  });
});

describe('snowflakes', () => {
  it('collects every flake by itself when auto collect is on', () => {
    const g = make({ startSnow: 0, skyEvery: 5 });
    g.autoCollect = true;
    run(g, 20);
    expect(g.snow).toBeGreaterThanOrEqual(50);
  });

  it('leaves flakes on the ground when auto collect is off', () => {
    const g = make({ startSnow: 0, skyEvery: 5 });
    g.autoCollect = false;
    run(g, 20);
    expect(g.snow).toBe(0);
    expect(g.flakes.length).toBeGreaterThan(0);
  });

  it('pays back a snow sunflower on its own', () => {
    const g = make({ startSnow: 50 });
    g.autoCollect = true;
    build(g, 2, 0, 'flake');
    expect(g.snow).toBe(0);
    run(g, 45);
    expect(g.snow).toBeGreaterThanOrEqual(50);
  });
});
