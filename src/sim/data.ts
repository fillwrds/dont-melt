import type { BallId, BoonId, EnemyId, Mods, RecipeId } from './types';

export interface BallDef {
  cost: number;
  cooldown: number;
  hp: number;
  /** Seconds between actions; 0 means the ball is passive. */
  every: number;
  first: number;
}

export const BALLS: Record<BallId, BallDef> = {
  roller: { cost: 100, cooldown: 4, hp: 90, every: 1.5, first: 0.5 },
  flake: { cost: 50, cooldown: 6, hp: 80, every: 17, first: 5 },
  ice: { cost: 50, cooldown: 13, hp: 560, every: 0, first: 0 },
  icicle: { cost: 150, cooldown: 6, hp: 90, every: 1.9, first: 0.6 },
  cracker: { cost: 125, cooldown: 18, hp: 40, every: 0, first: 0 },
  mandarin: { cost: 200, cooldown: 7, hp: 90, every: 2.9, first: 0.8 },
  blizzard: { cost: 125, cooldown: 7, hp: 110, every: 0.5, first: 0.3 },
  coal: { cost: 50, cooldown: 10, hp: 100, every: 0, first: 0 },
};

export const BALL_ORDER = Object.keys(BALLS) as BallId[];

export interface EnemyDef {
  hp: number;
  speed: number;
  /** Damage per bite and seconds between bites. */
  bite: number;
  biteEvery: number;
  /** Flat damage cut for every hit that does not pierce. */
  armor: number;
  /** How fast it thaws the ground, 1 = a tile in about 2.4 s. */
  heat: number;
  flying?: boolean;
  boss?: boolean;
  /** Price in the wave budget. */
  points: number;
}

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  candle: { hp: 190, speed: 0.22, bite: 15, biteEvery: 0.5, armor: 0, heat: 1, points: 1 },
  match: { hp: 90, speed: 0.55, bite: 0, biteEvery: 1, armor: 0, heat: 0.6, points: 1.2 },
  kettle: { hp: 650, speed: 0.18, bite: 20, biteEvery: 0.5, armor: 0, heat: 1.4, points: 3 },
  toaster: { hp: 330, speed: 0.2, bite: 15, biteEvery: 0.5, armor: 0, heat: 1, points: 2.6 },
  lantern: { hp: 150, speed: 0.24, bite: 0, biteEvery: 1, armor: 0, heat: 0, flying: true, points: 2 },
  dryer: { hp: 400, speed: 0.19, bite: 15, biteEvery: 0.5, armor: 0, heat: 1.4, points: 3 },
  iron: { hp: 850, speed: 0.19, bite: 95, biteEvery: 1.3, armor: 12, heat: 1.6, points: 5 },
  heater: { hp: 600, speed: 0.15, bite: 15, biteEvery: 0.5, armor: 0, heat: 2.2, points: 4.4 },
  samovar: { hp: 8500, speed: 0.5, bite: 120, biteEvery: 0.6, armor: 0, heat: 2, boss: true, points: 40 },
  stove: { hp: 15000, speed: 0.5, bite: 160, biteEvery: 0.6, armor: 4, heat: 3, boss: true, points: 80 },
};

export const ENEMY_ORDER = Object.keys(ENEMIES) as EnemyId[];

/** Balls of a recipe; order in the snowman does not matter. */
export const RECIPES: Record<RecipeId, [BallId, BallId, BallId]> = {
  classic: ['roller', 'flake', 'ice'],
  avalanche: ['roller', 'roller', 'roller'],
  queen: ['flake', 'flake', 'flake'],
  fortress: ['ice', 'ice', 'ice'],
  porcupine: ['icicle', 'icicle', 'icicle'],
  matryoshka: ['ice', 'ice', 'cracker'],
  salute: ['mandarin', 'mandarin', 'cracker'],
  ded: ['mandarin', 'blizzard', 'flake'],
  frost: ['blizzard', 'blizzard', 'icicle'],
  stoker: ['roller', 'roller', 'coal'],
  walrus: ['ice', 'coal', 'flake'],
  sniper: ['icicle', 'icicle', 'coal'],
};

export const RECIPE_ORDER = Object.keys(RECIPES) as RecipeId[];

const recipeKey = (balls: readonly BallId[]): string => [...balls].sort().join('+');
const RECIPE_BY_KEY = new Map(RECIPE_ORDER.map((id) => [recipeKey(RECIPES[id]), id]));

export function findRecipe(balls: readonly BallId[]): RecipeId | null {
  return RECIPE_BY_KEY.get(recipeKey(balls)) ?? null;
}

export const BASE_MODS: Mods = {
  growth: 1,
  speed: 1,
  hp: 1,
  snow: 1,
  snap: 1,
  freeze: 1,
  cooldown: 1,
  icicle: 1,
  cracker: 1,
  mandarin: 1,
  thaw: 1,
  refund: 0.35,
  startSnow: 0,
  spareMower: 0,
};

export interface UpgradeDef {
  id: UpgradeId;
  cost: number;
  apply: (m: Mods) => void;
}
export type UpgradeId = 'pantry' | 'broom' | 'mittens' | 'thermometer' | 'scarf' | 'sled' | 'spare';

export const UPGRADES: UpgradeDef[] = [
  { id: 'pantry', cost: 3, apply: (m) => (m.startSnow += 50) },
  { id: 'broom', cost: 3, apply: (m) => (m.refund = 0.8) },
  { id: 'mittens', cost: 4, apply: (m) => (m.cooldown *= 0.82) },
  { id: 'thermometer', cost: 5, apply: (m) => (m.snap *= 1.25) },
  { id: 'scarf', cost: 6, apply: (m) => (m.hp *= 1.2) },
  { id: 'sled', cost: 7, apply: (m) => (m.growth *= 1.3) },
  { id: 'spare', cost: 8, apply: (m) => (m.spareMower += 1) },
];

export const BOONS: Record<BoonId, (m: Mods) => void> = {
  growth: (m) => (m.growth *= 1.35),
  speed: (m) => (m.speed *= 1.12),
  hp: (m) => (m.hp *= 1.25),
  snow: (m) => (m.snow *= 1.2),
  snap: (m) => (m.snap *= 1.3),
  freeze: (m) => (m.freeze *= 1.35),
  cooldown: (m) => (m.cooldown *= 0.8),
  icicle: (m) => (m.icicle *= 1.35),
  cracker: (m) => (m.cracker *= 1.5),
  mandarin: (m) => (m.mandarin *= 1.35),
  thaw: (m) => (m.thaw *= 0.7),
  mower: (m) => (m.spareMower += 1),
};
export const BOON_ORDER = Object.keys(BOONS) as BoonId[];

export function modsFrom(upgrades: readonly UpgradeId[]): Mods {
  const mods = { ...BASE_MODS };
  for (const u of UPGRADES) if (upgrades.includes(u.id)) u.apply(mods);
  return mods;
}
