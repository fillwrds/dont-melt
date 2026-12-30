export const COLS = 9;
export const ROWS = 5;
export const MAX_STACK = 3;

export type BallId = 'roller' | 'flake' | 'ice' | 'icicle' | 'cracker' | 'mandarin' | 'blizzard' | 'coal';

export type EnemyId =
  | 'candle'
  | 'match'
  | 'kettle'
  | 'toaster'
  | 'lantern'
  | 'dryer'
  | 'iron'
  | 'heater'
  | 'samovar'
  | 'stove';

export type RecipeId =
  | 'classic'
  | 'avalanche'
  | 'queen'
  | 'fortress'
  | 'porcupine'
  | 'stoker'
  | 'matryoshka'
  | 'salute'
  | 'ded'
  | 'frost'
  | 'walrus'
  | 'sniper';

export type BoonId =
  | 'growth'
  | 'speed'
  | 'hp'
  | 'snow'
  | 'snap'
  | 'freeze'
  | 'cooldown'
  | 'icicle'
  | 'cracker'
  | 'mandarin'
  | 'thaw'
  | 'mower';

export interface Ball {
  uid: number;
  type: BallId;
  hp: number;
  maxHp: number;
  /** Seconds until the next action. */
  timer: number;
  /** Seconds the ball has existed, for the drop-in animation. */
  age: number;
}

export interface Snowman {
  uid: number;
  row: number;
  col: number;
  /** From the ground up: balls[0] is the lowest and melts first. */
  balls: Ball[];
  recipe: RecipeId | null;
  shots: number;
  recipeTimer: number;
  giftIndex: number;
}

export interface Enemy {
  uid: number;
  type: EnemyId;
  /** Lane; fractional only while a boss moves between lanes. */
  row: number;
  /** Column units, the middle of the body. */
  x: number;
  hp: number;
  maxHp: number;
  frozen: number;
  slow: number;
  attackTimer: number;
  attacking: boolean;
  boiling: boolean;
  age: number;
  /** Boss only. */
  phase: number;
  phaseTimer: number;
  targetRow: number;
}

export type ShotKind = 'roll' | 'giant' | 'icicle' | 'mandarin' | 'firework' | 'toast';

export interface Shot {
  uid: number;
  kind: ShotKind;
  row: number;
  x: number;
  fromX: number;
  toX: number;
  /** 0..1 progress for lobbed shots. */
  t: number;
  power: number;
  base: number;
  /** Shot from the third floor: may hit flying enemies. */
  high: boolean;
  level: number;
  hit: number[];
  bonus: number;
}

export interface Flake {
  uid: number;
  x: number;
  y: number;
  landY: number;
  value: number;
  life: number;
  auto: boolean;
}

export interface Tile {
  kind: 'snow' | 'puddle' | 'ice';
  /** 0 = cold snow, 1 = about to become a puddle. */
  warmth: number;
  timer: number;
}

export interface Hazard {
  uid: number;
  kind: 'tea' | 'fire';
  row: number;
  col: number;
  time: number;
  total: number;
}

export interface Mower {
  row: number;
  state: 'ready' | 'rolling' | 'gone';
  x: number;
}

export interface Mods {
  growth: number;
  speed: number;
  hp: number;
  snow: number;
  snap: number;
  freeze: number;
  cooldown: number;
  icicle: number;
  cracker: number;
  mandarin: number;
  thaw: number;
  refund: number;
  startSnow: number;
  spareMower: number;
}

export interface Wave {
  budget: number;
  pool: Partial<Record<EnemyId, number>>;
  flag?: boolean;
  /** Extra units that always come in this wave. */
  extra?: EnemyId[];
}

export interface LevelDef {
  id: string;
  world: 1 | 2 | 3;
  index: number;
  rows: number[];
  cards: BallId[];
  unlock?: BallId;
  startSnow: number;
  skyEvery: number;
  firstWave: number;
  waveEvery: number;
  waves: Wave[];
  seed: number;
  /** Seconds for a puddle to freeze back. */
  refreeze: number;
  puddles?: [row: number, col: number][];
  conveyor?: { every: number; pool: Partial<Record<BallId, number>> };
  boss?: EnemyId;
  newEnemy?: EnemyId;
  endless?: boolean;
  /** Early levels before Cold Snap is introduced. */
  noSnap?: boolean;
}

export type GameEvent =
  | { type: 'place'; ball: BallId; row: number; col: number; level: number }
  | { type: 'recipe'; id: RecipeId; row: number; col: number }
  | { type: 'shoot'; kind: ShotKind; row: number; x: number; level: number }
  | { type: 'wind'; row: number; col: number; level: number }
  | { type: 'hit'; kind: ShotKind | 'wind' | 'touch' | 'mower' | 'blast'; row: number; x: number; damage: number; enemy: number }
  | { type: 'splat'; kind: ShotKind; row: number; x: number }
  | { type: 'die'; enemy: EnemyId; uid: number; row: number; x: number; shattered: boolean }
  | { type: 'spawn'; enemy: EnemyId; uid: number; row: number }
  | { type: 'bite'; row: number; col: number }
  | { type: 'lost'; ball: BallId; row: number; col: number; index: number }
  | { type: 'removed'; ball: BallId; row: number; col: number; refund: number }
  | { type: 'explode'; row: number; x: number; radius: number }
  | { type: 'burst'; row: number; x: number }
  | { type: 'whistle'; row: number; x: number }
  | { type: 'flake'; uid: number; x: number; y: number }
  | { type: 'collect'; x: number; y: number; value: number }
  | { type: 'snap'; frozen: number }
  | { type: 'snapReady' }
  | { type: 'puddle'; row: number; col: number }
  | { type: 'refrozen'; row: number; col: number }
  | { type: 'mower'; row: number }
  | { type: 'wave'; index: number; total: number; flag: boolean; final: boolean }
  | { type: 'boss'; enemy: EnemyId }
  | { type: 'gift'; kind: 'snow' | 'heal' | 'freeze'; row: number; col: number }
  | { type: 'hazard'; kind: 'tea' | 'fire'; row: number; col: number }
  | { type: 'hazardHit'; kind: 'tea' | 'fire'; row: number; col: number }
  | { type: 'boons'; options: BoonId[] }
  | { type: 'win'; stars: number }
  | { type: 'lose'; row: number };
