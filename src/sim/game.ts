import { BALLS, BASE_MODS, BOON_ORDER, BOONS, ENEMIES, findRecipe } from './data';
import { Rng } from './rng';
import { endlessWave } from './waves';
import {
  COLS,
  MAX_STACK,
  ROWS,
  type Ball,
  type BallId,
  type BoonId,
  type Enemy,
  type EnemyId,
  type Flake,
  type GameEvent,
  type Hazard,
  type LevelDef,
  type Mods,
  type Mower,
  type Shot,
  type ShotKind,
  type Snowman,
  type Tile,
  type Wave,
} from './types';

export type PlaceCheck = 'ok' | 'snow' | 'cooldown' | 'puddle' | 'full' | 'blocked';
type HitKind = Extract<GameEvent, { type: 'hit' }>['kind'];

export const FULL_CHARGE = 100;
export const BELT_SIZE = 8;
export const FIRE_WARNING = 2.4;
const TEA_WARNING = 1.7;
const WIND_RANGE = 3.3;
const CONTACT = 0.72;
const SPAWN_X = 9.8;
const HOUSE_X = -0.15;
const ROLL_POWER = 16;
const LOB_TIME = 0.95;
const TOAST_TIME = 1.1;
const FLAKE_VALUE = 25;
const BOSS_STOP_X = 7.7;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** One running level. Pure logic: no drawing, sound or clock, only step(dt). */
export class Game {
  readonly level: LevelDef;
  readonly mods: Mods;
  readonly rng: Rng;

  status: 'playing' | 'won' | 'lost' = 'playing';
  time = 0;
  snow: number;
  charge = 0;
  snapFlash = 0;
  cooldowns: Record<BallId, number>;
  tiles: Tile[][];
  snowmen: Snowman[] = [];
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  flakes: Flake[] = [];
  hazards: Hazard[] = [];
  mowers: Mower[];
  belt: { uid: number; type: BallId }[] = [];

  waveIndex = -1;
  waveTimer: number;
  boonOptions: BoonId[] = [];
  boons: BoonId[] = [];

  ballsLost = 0;
  mowersUsed = 0;
  kills = 0;
  /** Player setting: landed flakes are taken without a touch. */
  autoCollect = false;

  private pending: { at: number; type: EnemyId; row: number }[] = [];
  private events: GameEvent[] = [];
  private nextUid = 1;
  private skyTimer: number;
  private beltTimer = 1;
  private lastRow = -1;
  private boonFor = -1;

  constructor(level: LevelDef, mods: Mods = BASE_MODS) {
    this.level = level;
    this.mods = { ...mods };
    this.rng = new Rng(level.seed);
    this.snow = level.conveyor ? 0 : level.startSnow + mods.startSnow;
    this.cooldowns = Object.fromEntries(Object.keys(BALLS).map((id) => [id, 0])) as Record<BallId, number>;
    this.tiles = Array.from({ length: ROWS }, () =>
      Array.from({ length: COLS }, (): Tile => ({ kind: 'snow', warmth: 0, timer: 0 })),
    );
    for (const [r, c] of level.puddles ?? []) this.tiles[r]![c] = { kind: 'puddle', warmth: 1, timer: 45 };
    this.mowers = Array.from({ length: ROWS }, (_, row) => ({
      row,
      state: level.rows.includes(row) ? 'ready' : 'gone',
      x: -0.55,
    }));
    this.waveTimer = level.firstWave;
    this.skyTimer = level.skyEvery * 0.5;
  }

  // ---------------------------------------------------------------- queries

  get totalWaves(): number {
    return this.level.endless ? Infinity : this.level.waves.length;
  }

  /** 0..1 over the whole level, for the progress bar. */
  get progress(): number {
    const n = this.level.waves.length;
    if (this.waveIndex < 0) return 0;
    const done = this.waveIndex + (this.waveIndex < n - 1 ? 1 - clamp(this.waveTimer / this.level.waveEvery, 0, 1) : 0);
    return clamp((done + 1) / n, 0, 1);
  }

  get choosing(): boolean {
    return this.boonOptions.length > 0;
  }

  snowmanAt(row: number, col: number): Snowman | undefined {
    return this.snowmen.find((s) => s.row === row && s.col === col);
  }

  snapshotStack(row: number, col: number): BallId[] {
    return this.snowmanAt(row, col)?.balls.map((b) => b.type) ?? [];
  }

  /** Checks only the cell, not the price. */
  canStand(row: number, col: number): PlaceCheck {
    if (!this.level.rows.includes(row) || col < 0 || col >= COLS) return 'blocked';
    const s = this.snowmanAt(row, col);
    if (s) return s.balls.length >= MAX_STACK ? 'full' : 'ok';
    return this.tiles[row]![col]!.kind === 'puddle' ? 'puddle' : 'ok';
  }

  canPlace(type: BallId, row: number, col: number): PlaceCheck {
    if (this.status !== 'playing' || !this.level.cards.includes(type)) return 'blocked';
    const cell = this.canStand(row, col);
    if (cell !== 'ok') return cell;
    if (this.cooldowns[type] > 0) return 'cooldown';
    return this.snow < BALLS[type].cost ? 'snow' : 'ok';
  }

  stars(): number {
    return 1 + (this.mowersUsed === 0 ? 1 : 0) + (this.ballsLost <= 6 ? 1 : 0);
  }

  drain(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  // ---------------------------------------------------------------- player

  place(type: BallId, row: number, col: number): boolean {
    if (this.canPlace(type, row, col) !== 'ok') return false;
    this.snow -= BALLS[type].cost;
    this.cooldowns[type] = BALLS[type].cooldown * this.mods.cooldown;
    this.addBall(type, row, col);
    return true;
  }

  placeFromBelt(index: number, row: number, col: number): boolean {
    const card = this.belt[index];
    if (this.status !== 'playing' || !card || this.canStand(row, col) !== 'ok') return false;
    this.belt.splice(index, 1);
    this.addBall(card.type, row, col);
    return true;
  }

  private addBall(type: BallId, row: number, col: number): void {
    const def = BALLS[type];
    const hp = def.hp * this.mods.hp;
    let s = this.snowmanAt(row, col);
    if (!s) {
      s = { uid: this.uid(), row, col, balls: [], recipe: null, shots: 0, recipeTimer: 0, giftIndex: 0 };
      this.snowmen.push(s);
    }
    s.balls.push({ uid: this.uid(), type, hp, maxHp: hp, timer: def.first, age: 0 });
    this.emit({ type: 'place', ball: type, row, col, level: s.balls.length - 1 });
    this.updateRecipe(s);
  }

  /** The broom: takes the top ball away and returns part of the price. */
  removeTop(row: number, col: number): boolean {
    const s = this.snowmanAt(row, col);
    if (!s || this.status !== 'playing') return false;
    const ball = s.balls.pop()!;
    const refund = this.level.conveyor
      ? 0
      : Math.floor((BALLS[ball.type].cost * this.mods.refund * ball.hp) / ball.maxHp);
    this.snow += refund;
    this.emit({ type: 'removed', ball: ball.type, row, col, refund });
    this.afterLoss(s);
    return true;
  }

  collect(uid: number): boolean {
    const i = this.flakes.findIndex((f) => f.uid === uid);
    if (i < 0) return false;
    const f = this.flakes[i]!;
    this.flakes.splice(i, 1);
    this.snow += f.value;
    this.emit({ type: 'collect', x: f.x, y: f.y, value: f.value });
    return true;
  }

  coldSnap(): boolean {
    if (this.charge < FULL_CHARGE || this.status !== 'playing') return false;
    this.charge = 0;
    this.snapFlash = 1;
    let frozen = 0;
    for (const e of this.enemies) {
      const tile = this.tileAt(Math.round(e.row), e.x);
      const wet = !ENEMIES[e.type].flying && (tile?.kind === 'puddle' || ENEMIES[e.type].boss === true);
      if (wet) {
        this.freeze(e, 4.5 * this.mods.freeze);
        frozen++;
      }
      e.slow = Math.max(e.slow, 6);
    }
    for (const row of this.tiles)
      for (const t of row) {
        if (t.kind === 'puddle') Object.assign(t, { kind: 'ice', timer: 8 });
        t.warmth = 0;
      }
    for (const s of this.snowmen) this.healAll(s, 0.4);
    this.emit({ type: 'snap', frozen });
    return true;
  }

  chooseBoon(id: BoonId): void {
    if (!this.boonOptions.includes(id)) return;
    const hpBefore = this.mods.hp;
    BOONS[id](this.mods);
    if (this.mods.hp !== hpBefore)
      for (const s of this.snowmen)
        for (const b of s.balls) {
          b.maxHp *= this.mods.hp / hpBefore;
          b.hp *= this.mods.hp / hpBefore;
        }
    if (id === 'mower') this.useSpareMower();
    this.boons.push(id);
    this.boonOptions = [];
    this.waveTimer = 5;
  }

  // ---------------------------------------------------------------- step

  step(dt: number): void {
    if (this.status !== 'playing' || this.choosing) return;
    this.time += dt;
    this.snapFlash = Math.max(0, this.snapFlash - dt);
    for (const id in this.cooldowns) {
      const key = id as BallId;
      this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt);
    }
    if (!this.level.noSnap) this.addCharge(0.7 * dt);
    this.stepWaves(dt);
    this.stepSky(dt);
    this.stepBelt(dt);
    this.stepTiles(dt);
    for (const s of [...this.snowmen]) this.stepSnowman(s, dt);
    for (const e of [...this.enemies]) if (e.hp > 0) this.stepEnemy(e, dt);
    for (const s of [...this.shots]) this.stepShot(s, dt);
    this.stepHazards(dt);
    this.stepMowers(dt);
    this.stepFlakes(dt);
    this.checkEnd();
  }

  private stepWaves(dt: number): void {
    for (const p of this.pending) p.at -= dt;
    const due = this.pending.filter((p) => p.at <= 0);
    if (due.length) {
      this.pending = this.pending.filter((p) => p.at > 0);
      for (const p of due) this.spawn(p.type, p.row);
    }
    const quiet = !this.pending.length && !this.enemies.length;
    if (this.level.endless && quiet && this.waveIndex >= 0 && this.waveIndex % 3 === 2 && this.boonFor !== this.waveIndex) {
      this.boonFor = this.waveIndex;
      this.offerBoons();
      return;
    }
    if (this.waveIndex + 1 >= this.totalWaves) return;
    this.waveTimer -= dt;
    if (quiet && this.waveIndex >= 0) this.waveTimer = Math.min(this.waveTimer, 2.5);
    const holdForBoon = this.level.endless && this.waveIndex % 3 === 2 && this.boonFor !== this.waveIndex;
    if (this.waveTimer <= 0 && !holdForBoon) this.startWave();
  }

  private offerBoons(): void {
    const pool = BOON_ORDER.filter((id) => id !== 'mower' || this.mowers.some((m) => m.state === 'gone'));
    const options: BoonId[] = [];
    while (options.length < 3) {
      const id = this.rng.pick(pool);
      if (!options.includes(id)) options.push(id);
    }
    this.boonOptions = options;
    this.emit({ type: 'boons', options });
  }

  private startWave(): void {
    this.waveIndex++;
    this.waveTimer = this.level.waveEvery;
    const wave: Wave = this.level.endless ? endlessWave(this.waveIndex) : this.level.waves[this.waveIndex]!;
    const units: EnemyId[] = [...(wave.extra ?? [])];
    let budget = wave.budget;
    while (budget > 0) {
      const affordable = Object.fromEntries(
        Object.entries(wave.pool).filter(([id]) => ENEMIES[id as EnemyId].points <= budget + 0.5),
      ) as Partial<Record<EnemyId, number>>;
      if (!Object.keys(affordable).length) break;
      const id = this.rng.weighted(affordable);
      units.push(id);
      budget -= ENEMIES[id].points;
    }
    const span = Math.min(this.level.waveEvery * 0.6, units.length * (wave.flag ? 0.75 : 1.5));
    units.forEach((type, i) => {
      const at = units.length > 1 ? (i / units.length) * span + this.rng.range(0, 1) : 0;
      this.pending.push({ at, type, row: this.nextRow() });
    });
    const final = this.waveIndex === this.totalWaves - 1;
    this.emit({ type: 'wave', index: this.waveIndex, total: this.totalWaves, flag: !!wave.flag, final });
  }

  /** A random lane, but never the same one twice in a row when there is a choice. */
  private nextRow(): number {
    const rows = this.level.rows.length > 1 ? this.level.rows.filter((r) => r !== this.lastRow) : this.level.rows;
    this.lastRow = this.rng.pick(rows);
    return this.lastRow;
  }

  spawn(type: EnemyId, row: number, x = SPAWN_X): Enemy {
    const def = ENEMIES[type];
    const scale = this.level.endless ? 1.1 ** Math.max(0, this.waveIndex - 4) : 1;
    const at = def.boss ? clamp(row, 1, 3) : row;
    const e: Enemy = {
      uid: this.uid(),
      type,
      row: at,
      x: def.boss && x === SPAWN_X ? 11 : x,
      hp: def.hp * scale,
      maxHp: def.hp * scale,
      frozen: 0,
      slow: 0,
      attackTimer: type === 'toaster' ? 1.2 : 0.3,
      attacking: false,
      boiling: false,
      age: 0,
      phase: 0,
      phaseTimer: 4,
      targetRow: at,
    };
    this.enemies.push(e);
    this.emit({ type: 'spawn', enemy: type, uid: e.uid, row: at });
    if (def.boss) this.emit({ type: 'boss', enemy: type });
    return e;
  }

  private stepSky(dt: number): void {
    if (!this.level.skyEvery || this.level.conveyor) return;
    this.skyTimer -= dt;
    if (this.skyTimer > 0) return;
    this.skyTimer = this.level.skyEvery;
    this.dropFlake(this.rng.range(0.8, COLS - 1), -1.2, this.rng.pick(this.level.rows) + this.rng.range(-0.2, 0.3), FLAKE_VALUE, false);
  }

  private dropFlake(x: number, y: number, landY: number, value: number, auto: boolean): void {
    const flake: Flake = { uid: this.uid(), x, y, landY, value: Math.round(value * this.mods.snow), life: 11, auto };
    this.flakes.push(flake);
    this.emit({ type: 'flake', uid: flake.uid, x, y });
  }

  private stepBelt(dt: number): void {
    const conveyor = this.level.conveyor;
    if (!conveyor) return;
    this.beltTimer -= dt;
    if (this.beltTimer > 0 || this.belt.length >= BELT_SIZE) return;
    this.beltTimer = conveyor.every;
    this.belt.push({ uid: this.uid(), type: this.rng.weighted(conveyor.pool) });
  }

  private stepTiles(dt: number): void {
    this.tiles.forEach((line, row) =>
      line.forEach((t, col) => {
        if (t.kind === 'snow') {
          t.warmth = Math.max(0, t.warmth - dt / this.level.refreeze);
          return;
        }
        t.timer -= dt;
        if (t.timer > 0) return;
        Object.assign(t, { kind: 'snow', warmth: 0, timer: 0 });
        this.emit({ type: 'refrozen', row, col });
      }),
    );
  }

  private heatTile(row: number, col: number, amount: number): void {
    const t = this.tiles[row]?.[col];
    if (!t || t.kind === 'ice') return;
    if (t.kind === 'puddle') {
      t.timer = Math.max(t.timer, this.level.refreeze);
      return;
    }
    t.warmth += amount * this.mods.thaw;
    if (t.warmth >= 1) this.thaw(row, col);
  }

  private thaw(row: number, col: number): void {
    const t = this.tiles[row]?.[col];
    if (!t || t.kind === 'puddle') return;
    Object.assign(t, { kind: 'puddle', warmth: 1, timer: this.level.refreeze });
    this.emit({ type: 'puddle', row, col });
  }

  // ---------------------------------------------------------------- snowmen

  /** How fast the balls of this snowman work. */
  tempo(s: Snowman): number {
    let k = this.mods.speed;
    if (s.balls.length === MAX_STACK) k *= 1.15;
    if (s.recipe === 'classic') k *= 1.25;
    if (s.balls.some((b) => b.type === 'coal')) k *= 1.6;
    return k;
  }

  private stepSnowman(s: Snowman, dt: number): void {
    const tempo = this.tempo(s);
    const hot = s.balls.some((b) => b.type === 'coal') && !['stoker', 'walrus', 'sniper'].includes(s.recipe ?? '');
    s.balls.forEach((ball, level) => {
      ball.age += dt;
      if (!BALLS[ball.type].every) return;
      ball.timer -= dt * tempo;
      if (ball.timer <= 0 && this.act(s, ball, level)) ball.timer = BALLS[ball.type].every;
      ball.timer = Math.max(0, ball.timer);
    });
    this.stepRecipe(s, dt);
    if (hot) for (const b of [...s.balls]) this.damageBall(s, b, 1.3 * dt);
    if (s.balls.length && this.tiles[s.row]![s.col]!.kind === 'puddle') this.damageBall(s, s.balls[0]!, 3 * dt);
  }

  private stepRecipe(s: Snowman, dt: number): void {
    switch (s.recipe) {
      case 'classic':
        this.healFlat(s, 4 * dt);
        return;
      case 'walrus':
        for (const o of this.snowmen)
          if (Math.abs(o.row - s.row) <= 1 && Math.abs(o.col - s.col) <= 1) this.healFlat(o, 6 * dt);
        return;
      case 'frost': {
        s.recipeTimer -= dt;
        const target = this.firstAhead(s.row, s.col + 0.5, true, WIND_RANGE);
        if (s.recipeTimer > 0 || !target) return;
        s.recipeTimer = 6;
        this.freeze(target, 2.2 * this.mods.freeze);
        return;
      }
      case 'ded':
        s.recipeTimer += dt;
        if (s.recipeTimer < 13) return;
        s.recipeTimer = 0;
        this.gift(s);
        return;
      default:
    }
  }

  private gift(s: Snowman): void {
    const kind = (['snow', 'heal', 'freeze'] as const)[s.giftIndex++ % 3]!;
    this.emit({ type: 'gift', kind, row: s.row, col: s.col });
    if (kind === 'snow') this.dropFlake(s.col + 0.9, s.row, s.row + 0.35, 50, true);
    if (kind === 'heal') for (const o of this.snowmen) if (o.row === s.row) this.healAll(o, 0.4);
    if (kind === 'freeze')
      for (const e of this.enemies) if (this.covers(e, s.row)) this.freeze(e, 2.5 * this.mods.freeze);
  }

  /** One action of a ball. Returns false when there is nobody to act on. */
  private act(s: Snowman, ball: Ball, level: number): boolean {
    const x = s.col + 0.5;
    const top = level === MAX_STACK - 1;
    switch (ball.type) {
      case 'flake': {
        const queen = s.recipe === 'queen';
        this.dropFlake(x + this.rng.range(-0.25, 0.25), s.row - 0.3 * level, s.row + 0.35, FLAKE_VALUE * (queen ? 1.6 : 1), queen);
        return true;
      }
      case 'roller': {
        const high = top && !!this.firstFlier(s.row, x);
        if (!high && !this.firstAhead(s.row, x, false)) return false;
        s.shots++;
        const giant = s.recipe === 'avalanche' && s.shots % 5 === 0;
        const start = s.recipe === 'stoker' ? 1.7 : 1;
        this.fire(giant ? 'giant' : 'roll', s.row, x + 0.35, ROLL_POWER * (giant ? 3.5 : start), level, high);
        return true;
      }
      case 'icicle': {
        const wide = s.recipe === 'porcupine';
        const high = top && !!this.firstFlier(s.row, x);
        const lanes = (wide ? [s.row - 1, s.row, s.row + 1] : [s.row]).filter((r) => this.level.rows.includes(r));
        if (!high && !lanes.some((r) => this.firstAhead(r, x, false))) return false;
        const sniper = s.recipe === 'sniper';
        for (const r of lanes)
          this.fire('icicle', r, x + 0.35, 18 * this.mods.icicle * (sniper ? 1.3 : 1), level, high && r === s.row, sniper ? 2 : 1);
        return true;
      }
      case 'mandarin': {
        const target = this.firstAhead(s.row, x, true);
        if (!target) return false;
        s.shots++;
        const big = s.recipe === 'salute' && s.shots % 4 === 0;
        const shot = this.fire(big ? 'firework' : 'mandarin', s.row, x, 36 * this.mods.mandarin * (big ? 3 : 1), level);
        shot.toX = Math.max(x + 0.4, target.x - this.speedOf(target) * LOB_TIME);
        return true;
      }
      case 'blizzard': {
        let any = false;
        for (const e of [...this.enemies]) {
          if (!this.covers(e, s.row) || e.x < x || e.x > x + WIND_RANGE + this.halfWidth(e)) continue;
          any = true;
          e.slow = Math.max(e.slow, 1.3);
          if (ENEMIES[e.type].flying) e.x = Math.min(SPAWN_X, e.x + 0.12);
          this.hurt(e, 4, 'wind', true);
        }
        if (!any) return false;
        for (let c = s.col; c <= s.col + 3 && c < COLS; c++) {
          const t = this.tiles[s.row]![c]!;
          if (t.kind === 'puddle') t.timer -= 0.5;
          else t.warmth = Math.max(0, t.warmth - 0.12);
        }
        this.emit({ type: 'wind', row: s.row, col: s.col, level });
        return true;
      }
      default:
        return false;
    }
  }

  private updateRecipe(s: Snowman): void {
    const id = s.balls.length === MAX_STACK ? findRecipe(s.balls.map((b) => b.type)) : null;
    if (id && id !== s.recipe) {
      s.recipeTimer = id === 'ded' ? 8 : 0;
      s.shots = 0;
      this.emit({ type: 'recipe', id, row: s.row, col: s.col });
    }
    s.recipe = id;
  }

  damageBottom(s: Snowman, damage: number): void {
    const ball = s.balls[0];
    if (ball) this.damageBall(s, ball, damage);
  }

  damageTop(s: Snowman, damage: number): void {
    const ball = s.balls[s.balls.length - 1];
    if (ball) this.damageBall(s, ball, damage);
  }

  damageAll(s: Snowman, damage: number): void {
    for (const ball of [...s.balls]) this.damageBall(s, ball, damage);
  }

  private damageBall(s: Snowman, ball: Ball, damage: number): void {
    const index = s.balls.indexOf(ball);
    if (index < 0) return;
    ball.hp -= damage;
    if (ball.hp > 0) return;
    s.balls.splice(index, 1);
    if (ball.type !== 'cracker') this.ballsLost++;
    const nesting = s.recipe === 'matryoshka';
    this.emit({ type: 'lost', ball: ball.type, row: s.row, col: s.col, index });
    this.afterLoss(s);
    if (ball.type === 'cracker') this.explode(s.row, s.col + 0.5, 1.5, 420 * this.mods.cracker);
    else if (nesting) this.explode(s.row, s.col + 0.5, 1.5, 260 * this.mods.cracker);
  }

  private afterLoss(s: Snowman): void {
    this.updateRecipe(s);
    if (!s.balls.length) this.snowmen = this.snowmen.filter((o) => o !== s);
  }

  private healAll(s: Snowman, share: number): void {
    for (const b of s.balls) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * share);
  }

  private healFlat(s: Snowman, hp: number): void {
    for (const b of s.balls) b.hp = Math.min(b.maxHp, b.hp + hp);
  }

  // ---------------------------------------------------------------- enemies

  covers(e: Enemy, row: number): boolean {
    return ENEMIES[e.type].boss ? Math.abs(e.row - row) <= 1.25 : e.row === row;
  }

  private halfWidth(e: Enemy): number {
    return ENEMIES[e.type].boss ? 0.95 : 0.3;
  }

  private firstAhead(row: number, x: number, fliers: boolean, range = 99): Enemy | undefined {
    let best: Enemy | undefined;
    for (const e of this.enemies) {
      if (!this.covers(e, row) || e.x < x || e.x > Math.min(9.3 + this.halfWidth(e), x + range)) continue;
      if (!fliers && ENEMIES[e.type].flying) continue;
      if (!best || e.x < best.x) best = e;
    }
    return best;
  }

  private firstFlier(row: number, x: number): Enemy | undefined {
    return this.enemies.find((e) => e.row === row && ENEMIES[e.type].flying && e.x >= x && e.x <= 9.3);
  }

  speedOf(e: Enemy): number {
    if (e.frozen > 0 || e.attacking) return 0;
    let v = ENEMIES[e.type].speed;
    if (e.boiling) v *= 2;
    if (e.slow > 0) v *= 0.5;
    if (e.type === 'iron' && this.tileAt(e.row, e.x)?.kind === 'ice') v *= 1.8;
    return v;
  }

  private freeze(e: Enemy, seconds: number): void {
    e.frozen = Math.max(e.frozen, ENEMIES[e.type].boss ? seconds * 0.45 : seconds);
  }

  hurt(e: Enemy, damage: number, kind: HitKind, pierce = false): number {
    if (e.hp <= 0) return 0;
    let d = damage;
    const armor = ENEMIES[e.type].armor;
    if (armor && !pierce && kind !== 'blast' && kind !== 'mower') d = Math.max(d * 0.2, d - armor);
    if (e.frozen > 0) d *= 1.5;
    e.hp -= d;
    this.emit({ type: 'hit', kind, row: e.row, x: e.x, damage: d, enemy: e.uid });
    if (e.type === 'kettle' && !e.boiling && e.hp > 0 && e.hp < e.maxHp * 0.5) {
      e.boiling = true;
      this.emit({ type: 'whistle', row: e.row, x: e.x });
    }
    if (e.hp <= 0) this.kill(e);
    return d;
  }

  private kill(e: Enemy): void {
    e.hp = Math.min(0, e.hp);
    this.enemies = this.enemies.filter((o) => o !== e);
    this.kills++;
    const shattered = e.frozen > 0;
    this.addCharge(Math.min(30, ENEMIES[e.type].points * 2.6));
    this.emit({ type: 'die', enemy: e.type, uid: e.uid, row: e.row, x: e.x, shattered });
    if (!shattered) return;
    for (const o of [...this.enemies])
      if (Math.abs(o.x - e.x) < 1.2 && Math.abs(o.row - e.row) <= 1) this.hurt(o, 40, 'blast');
  }

  private addCharge(amount: number): void {
    if (this.level.noSnap || this.charge >= FULL_CHARGE) return;
    this.charge = Math.min(FULL_CHARGE, this.charge + amount * this.mods.snap);
    if (this.charge >= FULL_CHARGE) this.emit({ type: 'snapReady' });
  }

  private tileAt(row: number, x: number): Tile | undefined {
    return this.tiles[row]?.[Math.floor(x)];
  }

  private stepEnemy(e: Enemy, dt: number): void {
    e.age += dt;
    e.slow = Math.max(0, e.slow - dt);
    if (e.frozen > 0) {
      e.frozen -= dt;
      return;
    }
    const def = ENEMIES[e.type];
    if (def.boss) {
      this.stepBoss(e, dt);
      return;
    }
    if (def.flying) {
      e.x -= this.speedOf(e) * dt;
      this.checkBreach(e);
      return;
    }
    this.heatTile(e.row, Math.floor(e.x), (def.heat * dt) / 2.4);
    if (e.type === 'heater') this.radiate(e, dt);

    const wall = this.snowmen.find((s) => s.row === e.row && e.x - (s.col + 0.5) >= -0.1 && e.x - (s.col + 0.5) < CONTACT);
    if (e.type === 'match' && wall) {
      this.damageAll(wall, e.slow > 0 ? 25 : 72);
      this.emit({ type: 'burst', row: e.row, x: e.x });
      this.kill(e);
      return;
    }
    const range = e.type === 'toaster' && e.x < 9 ? this.toastTarget(e) : undefined;
    e.attacking = !!wall || !!range;
    if (!e.attacking) {
      e.attackTimer = Math.max(e.attackTimer - dt, 0.2);
      e.x -= this.speedOf(e) * dt;
      this.checkBreach(e);
      return;
    }
    e.attackTimer -= dt * (e.slow > 0 ? 0.6 : 1);
    if (e.attackTimer > 0) return;
    if (wall) {
      e.attackTimer = def.biteEvery;
      this.emit({ type: 'bite', row: wall.row, col: wall.col });
      if (wall.recipe === 'fortress') {
        e.slow = Math.max(e.slow, 1.5);
        this.hurt(e, 9, 'touch', true);
      }
      this.damageBottom(wall, def.bite);
    } else if (range) {
      e.attackTimer = 2.9;
      const shot = this.fire('toast', e.row, e.x - 0.1, 36, 0);
      shot.toX = range.col + 0.5;
    }
  }

  private toastTarget(e: Enemy): Snowman | undefined {
    let best: Snowman | undefined;
    for (const s of this.snowmen) {
      const d = e.x - (s.col + 0.5);
      if (s.row === e.row && d > 0 && d < 4.6 && (!best || s.col > best.col)) best = s;
    }
    return best;
  }

  private radiate(e: Enemy, dt: number): void {
    const col = Math.floor(e.x);
    for (let r = e.row - 1; r <= e.row + 1; r++)
      for (let c = col - 1; c <= col + 1; c++) this.heatTile(r, c, (dt * 0.9) / 2.4);
    for (const s of [...this.snowmen])
      if (Math.abs(s.row - e.row) <= 1 && Math.abs(s.col + 0.5 - e.x) < 1.7) this.damageBottom(s, 7 * dt);
  }

  private stepBoss(e: Enemy, dt: number): void {
    const def = ENEMIES[e.type];
    const pace = e.slow > 0 ? 0.6 : 1;
    if (e.x > BOSS_STOP_X) e.x = Math.max(BOSS_STOP_X, e.x - def.speed * dt * pace);
    else e.x -= 0.012 * dt * pace;
    const dr = e.targetRow - e.row;
    e.row += Math.sign(dr) * Math.min(Math.abs(dr), 0.6 * dt * pace);
    for (let r = 0; r < ROWS; r++)
      if (this.covers(e, r)) for (const c of [-0.9, 0, 0.9]) this.heatTile(r, Math.floor(e.x + c), (def.heat * dt) / 2.4);

    e.attackTimer -= dt;
    if (e.attackTimer <= 0) {
      e.attackTimer = def.biteEvery;
      for (const s of [...this.snowmen])
        if (this.covers(e, s.row) && s.col + 0.5 > e.x - 1.35) {
          this.emit({ type: 'bite', row: s.row, col: s.col });
          this.damageBottom(s, def.bite);
        }
    }
    if (e.x > BOSS_STOP_X + 0.1) return;
    e.phaseTimer -= dt * pace;
    if (e.phaseTimer > 0) return;
    const enraged = e.hp < e.maxHp * 0.5;
    const plan =
      e.type === 'samovar' ? ['tea', 'summon', 'shift', 'tea', 'shift', 'summon'] : ['fire', 'summon', 'shift', 'tea', 'fire', 'summon', 'shift'];
    const action = plan[e.phase % plan.length]!;
    e.phase++;
    e.phaseTimer = action === 'shift' ? 2.5 : enraged ? 4.2 : 6;
    if (action === 'tea') this.pourTea(enraged ? 5 : 3);
    if (action === 'fire') {
      this.breatheFire(clamp(Math.round(e.row), 0, ROWS - 1));
      if (enraged) this.breatheFire(clamp(Math.round(e.row) + this.rng.pick([-1, 1]), 0, ROWS - 1));
    }
    if (action === 'shift') e.targetRow = this.rng.pick([1, 2, 3].filter((r) => r !== Math.round(e.row)));
    if (action === 'summon') {
      const pool: EnemyId[] =
        e.type === 'samovar' ? ['candle', 'candle', 'match', 'kettle'] : ['match', 'candle', 'kettle', 'iron', 'toaster', 'lantern'];
      const n = (e.type === 'samovar' ? 3 : 4) + (enraged ? 2 : 0);
      for (let i = 0; i < n; i++) this.pending.push({ at: i * 0.9, type: this.rng.pick(pool), row: this.nextRow() });
    }
  }

  private pourTea(count: number): void {
    const cells = this.snowmen.map((s) => ({ row: s.row, col: s.col }));
    for (let i = 0; i < count; i++) {
      const cell = cells.length ? cells.splice(this.rng.int(cells.length), 1)[0]! : { row: this.rng.pick(this.level.rows), col: this.rng.int(7) };
      this.hazards.push({ uid: this.uid(), kind: 'tea', ...cell, time: TEA_WARNING + i * 0.15, total: TEA_WARNING + i * 0.15 });
      this.emit({ type: 'hazard', kind: 'tea', ...cell });
    }
  }

  /** Marks a lane; after the warning fire runs along it until an ice ball stops it. */
  breatheFire(row: number): void {
    this.hazards.push({ uid: this.uid(), kind: 'fire', row, col: -1, time: FIRE_WARNING, total: FIRE_WARNING });
    this.emit({ type: 'hazard', kind: 'fire', row, col: -1 });
  }

  private stepHazards(dt: number): void {
    if (!this.hazards.length) return;
    for (const h of this.hazards) h.time -= dt;
    const due = this.hazards.filter((h) => h.time <= 0);
    if (!due.length) return;
    this.hazards = this.hazards.filter((h) => h.time > 0);
    for (const h of due) {
      if (h.kind === 'tea') {
        this.emit({ type: 'hazardHit', kind: 'tea', row: h.row, col: h.col });
        this.thaw(h.row, h.col);
        const s = this.snowmanAt(h.row, h.col);
        if (s) this.damageTop(s, 80);
        continue;
      }
      let col = COLS - 1;
      for (; col >= 0; col--) {
        const s = this.snowmanAt(h.row, col);
        this.thaw(h.row, col);
        if (!s) continue;
        if (s.balls.some((b) => b.type === 'ice')) {
          this.damageBottom(s, 170);
          break;
        }
        this.damageAll(s, 60);
      }
      this.emit({ type: 'hazardHit', kind: 'fire', row: h.row, col: Math.max(0, col) });
    }
  }

  private checkBreach(e: Enemy): void {
    if (e.x > HOUSE_X) return;
    const mower = this.mowers[e.row]!;
    if (mower.state === 'ready') {
      mower.state = 'rolling';
      this.mowersUsed++;
      this.emit({ type: 'mower', row: e.row });
    } else if (mower.state === 'gone') {
      this.status = 'lost';
      this.emit({ type: 'lose', row: e.row });
    }
  }

  private stepMowers(dt: number): void {
    for (const m of this.mowers) {
      if (m.state !== 'rolling') continue;
      m.x += 5.5 * dt;
      for (const e of [...this.enemies])
        if (this.covers(e, m.row) && e.x - this.halfWidth(e) < m.x + 0.35)
          this.hurt(e, ENEMIES[e.type].boss ? 30 : 99999, 'mower');
      if (m.x > COLS + 1.5) {
        m.state = 'gone';
        this.useSpareMower();
      }
    }
  }

  private useSpareMower(): void {
    const gone = this.mowers.find((m) => m.state === 'gone' && this.level.rows.includes(m.row));
    if (!gone || this.mods.spareMower < 1) return;
    this.mods.spareMower--;
    gone.state = 'ready';
    gone.x = -0.55;
  }

  // ---------------------------------------------------------------- shots

  fire(kind: ShotKind, row: number, x: number, power: number, level: number, high = false, bonus = 1): Shot {
    const shot: Shot = { uid: this.uid(), kind, row, x, fromX: x, toX: x, t: 0, power, base: power, high, level, hit: [], bonus };
    this.shots.push(shot);
    this.emit({ type: 'shoot', kind, row, x, level });
    return shot;
  }

  private stepShot(s: Shot, dt: number): void {
    if (s.kind === 'mandarin' || s.kind === 'firework' || s.kind === 'toast') {
      s.t += dt / (s.kind === 'toast' ? TOAST_TIME : LOB_TIME);
      s.x = s.fromX + (s.toX - s.fromX) * Math.min(1, s.t);
      if (s.t >= 1) this.landLob(s);
      return;
    }
    if (s.kind === 'icicle') s.x += 8 * dt;
    else this.roll(s, dt);
    if (s.x > COLS + 0.8) {
      this.dropShot(s);
      return;
    }
    const targets = this.enemies
      .filter((e) => {
        const half = this.halfWidth(e);
        const flying = !!ENEMIES[e.type].flying;
        return this.covers(e, s.row) && flying === s.high && !s.hit.includes(e.uid) && s.x >= e.x - half && s.x <= e.x + half + 0.3;
      })
      .sort((a, b) => a.x - b.x);
    for (const e of targets) if (!this.strike(s, e)) return;
  }

  /** Snowballs gain power on snow and lose it on puddles and in hot wind. */
  private roll(s: Shot, dt: number): void {
    const wind = this.enemies.some((e) => e.type === 'dryer' && e.row === s.row && e.frozen <= 0 && s.x < e.x && e.x - s.x < 2.7);
    const dx = (s.kind === 'giant' ? 5 : 4.3) * (wind && s.kind !== 'giant' ? 0.5 : 1) * dt;
    s.x += dx;
    if (s.high) return;
    const wet = this.tileAt(s.row, s.x)?.kind === 'puddle';
    s.power += wet ? -0.2 * s.base * dx : 0.2 * this.mods.growth * s.base * dx;
    if (wind) s.power -= 0.9 * s.base * dt;
    s.power = Math.max(s.power, s.base * 0.35);
  }

  /** Returns false when the shot is used up. */
  private strike(s: Shot, e: Enemy): boolean {
    s.hit.push(e.uid);
    if (s.kind === 'icicle') {
      this.hurt(e, s.power * (e.frozen > 0 || e.slow > 0 ? s.bonus : 1), 'icicle', true);
      return true;
    }
    if (s.kind === 'giant') {
      this.hurt(e, s.power, 'giant');
      if (!ENEMIES[e.type].boss) e.x = Math.min(SPAWN_X, e.x + 0.35);
      return true;
    }
    const before = e.hp;
    const dealt = this.hurt(e, s.power, 'roll');
    const left = s.power * (1 - before / Math.max(dealt, 0.001));
    if (e.hp <= 0 && left >= 6) {
      s.power = left;
      s.base = Math.min(s.base, left);
      return true;
    }
    this.emit({ type: 'splat', kind: 'roll', row: s.row, x: s.x });
    this.dropShot(s);
    return false;
  }

  private landLob(s: Shot): void {
    this.dropShot(s);
    this.emit({ type: 'splat', kind: s.kind, row: s.row, x: s.toX });
    if (s.kind === 'toast') {
      const target = this.snowmanAt(s.row, Math.floor(s.toX));
      if (target) this.damageTop(target, s.power);
      return;
    }
    if (s.kind === 'firework') {
      this.explode(s.row, s.toX, 1.8, s.power);
      return;
    }
    for (const e of [...this.enemies]) {
      const dr = ENEMIES[e.type].boss ? (this.covers(e, s.row) ? 0 : 9) : Math.abs(e.row - s.row);
      const dx = Math.max(0, Math.abs(e.x - s.toX) - this.halfWidth(e));
      if (dr > 1 || dx > 0.85) continue;
      this.hurt(e, s.power * (dr === 0 && dx < 0.3 ? 1 : 0.5), 'mandarin');
    }
  }

  private explode(row: number, x: number, radius: number, damage: number): void {
    this.emit({ type: 'explode', row, x, radius });
    for (const e of [...this.enemies]) {
      const dr = Math.max(0, Math.abs(e.row - row) - (ENEMIES[e.type].boss ? 1 : 0));
      const dx = Math.max(0, Math.abs(e.x - x) - (ENEMIES[e.type].boss ? 0.9 : 0));
      if (Math.hypot(dx, dr) <= radius) this.hurt(e, damage, 'blast');
    }
  }

  private dropShot(s: Shot): void {
    this.shots = this.shots.filter((o) => o !== s);
  }

  // ---------------------------------------------------------------- misc

  private stepFlakes(dt: number): void {
    for (const f of [...this.flakes]) {
      if (f.y < f.landY) f.y = Math.min(f.landY, f.y + 0.75 * dt);
      else f.life -= dt;
      if ((f.auto || this.autoCollect) && f.life < 10.2) this.collect(f.uid);
      else if (f.life <= 0) this.flakes = this.flakes.filter((o) => o !== f);
    }
  }

  private checkEnd(): void {
    if (this.status !== 'playing' || this.level.endless) return;
    if (this.waveIndex < this.level.waves.length - 1 || this.pending.length || this.enemies.length) return;
    this.status = 'won';
    this.emit({ type: 'win', stars: this.stars() });
  }

  private uid(): number {
    return this.nextUid++;
  }

  private emit(e: GameEvent): void {
    this.events.push(e);
  }
}
