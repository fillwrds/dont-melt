import { ENEMIES } from '../sim/data';
import type { Game } from '../sim/game';
import { COLS, ROWS, type Ball, type BallId, type Enemy, type EnemyId, type GameEvent, type Shot, type Snowman } from '../sim/types';
import { BALL_COLOR, drawBall, drawHat, type Mood } from './balls';
import { drawTile, drawTreeLights, paintBackdrop, THEMES } from './backdrop';
import { drawEnemy, ENEMY_HEIGHT, ENEMY_WIDTH } from './enemies';
import { BALL_R, BALL_Y, BOARD, px, py, STAGE } from './layout';
import { Particles } from './particles';
import { circle, clamp, damp, easeOutBack, ellipse, flame, INK, ink, lerp, line, poly, rand, rgrad, rr, setSpriteScale, snowflake, TAU, vgrad, type Ctx } from './util';

interface BallView {
  y: number;
  r: number;
  vy: number;
  squash: number;
  kick: number;
  shake: number;
}
interface EnemyView {
  walk: number;
  kick: number;
  flash: number;
  x: number;
  y: number;
}
interface Corpse {
  type: EnemyId;
  x: number;
  y: number;
  t: number;
  seed: number;
}
interface Token {
  x: number;
  y: number;
  fx: number;
  fy: number;
  t: number;
}

export interface Pointer {
  row: number;
  col: number;
  tool: 'none' | 'ball' | 'broom';
  ball?: BallId;
  ok: boolean;
  /** Free pointer position, for the dragged picture. */
  x: number;
  y: number;
}

const HIT_WORDS_MIN = 60;
export const SNOW_COUNTER = { x: 66, y: 52 };

export class Renderer {
  readonly fx = new Particles();
  shake = 0;
  private c: Ctx;
  private backdrop: HTMLCanvasElement | null = null;
  private backdropKey = '';
  private scale = 1;
  private mx = 0;
  private my = 0;
  private t = 0;
  private balls = new Map<number, BallView>();
  private enemies = new Map<number, EnemyView>();
  private corpses: Corpse[] = [];
  private tokens: Token[] = [];
  private fires: { row: number; col: number; t: number }[] = [];
  private snapT = 9;
  private snowfall = Array.from({ length: 70 }, () => ({ x: rand(-0.3, 1.3), y: rand(0, 1), z: rand(0.4, 1), p: rand(0, 6) }));

  constructor(private canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d', { alpha: false })!;
  }

  resize(width: number, height: number, quality = 1): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
    const fit = Math.min(width / STAGE.w, height / STAGE.h);
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.scale = fit * dpr;
    this.mx = (width / fit - STAGE.w) / 2;
    this.my = (height / fit - STAGE.h) / 2;
    this.backdropKey = '';
    setSpriteScale(this.scale);
  }

  reset(): void {
    this.balls.clear();
    this.enemies.clear();
    this.corpses = [];
    this.tokens = [];
    this.fires = [];
    this.fx.clear();
    this.snapT = 9;
    this.shake = 0;
  }

  // ---------------------------------------------------------------- events

  onEvent(e: GameEvent, game: Game, words: { recipe: (id: string) => string }): void {
    const fx = this.fx;
    switch (e.type) {
      case 'place': {
        const x = px(e.col + 0.5);
        const y = py(e.row) - BALL_Y[e.level]!;
        fx.burst('snow', x, y + 14, 12, 150, { life: 0.5, size: 6 });
        break;
      }
      case 'recipe': {
        const x = px(e.col + 0.5);
        const y = py(e.row) - 60;
        fx.add('ring', x, y, { size: 90, life: 0.6, color: '#ffe27a' });
        fx.burst('star', x, y, 16, 260, { life: 0.9, size: 9, color: '#ffe27a' });
        fx.text(x, y - 82, words.recipe(e.id), '#ffe27a', 25, 1.9);
        break;
      }
      case 'shoot': {
        if (e.kind === 'toast') {
          const from = game.enemies.find((o) => o.type === 'toaster' && o.row === e.row && Math.abs(o.x - e.x) < 0.3);
          if (from) this.enemyView(from).kick = 1;
          break;
        }
        const type: BallId = e.kind === 'roll' || e.kind === 'giant' ? 'roller' : e.kind === 'icicle' ? 'icicle' : 'mandarin';
        const s = game.snowmanAt(e.row, Math.floor(e.x));
        const ball = s?.balls[e.level]?.type === type ? s.balls[e.level] : undefined;
        if (ball) this.ballView(ball, e.level).kick = 1;
        break;
      }
      case 'wind': {
        const s = game.snowmanAt(e.row, e.col);
        const ball = s?.balls[e.level];
        if (ball) this.ballView(ball, e.level).kick = 1;
        for (let i = 0; i < 2; i++)
          fx.add('streak', px(e.col + 0.9) + rand(0, 30), py(e.row) - BALL_Y[e.level]! + rand(-24, 24), {
            vx: 380, life: 0.75, max: 0.75, size: 3.4, color: i ? '#ffffff' : '#bfe2ff',
          });
        fx.add('flake', px(e.col + 1), py(e.row) - rand(20, 80), { vx: rand(240, 400), vy: rand(-30, 30), life: 0.8, size: 6, spin: 5 });
        break;
      }
      case 'hit':
        this.onHit(e, game);
        break;
      case 'splat': {
        const x = px(e.x);
        const y = py(e.row) - 22;
        if (e.kind === 'mandarin') {
          fx.burst('drop', x, y, 14, 230, { life: 0.5, size: 6, g: 500, color: '#ffae3a' });
          fx.burst('snow', x, y, 5, 120, { life: 0.4, size: 7, color: '#ffe0a0' });
        } else if (e.kind === 'toast') fx.burst('confetti', x, y - 40, 9, 180, { life: 0.5, size: 5, g: 500, color: '#c98a45' });
        else if (e.kind === 'roll') fx.burst('snow', x, y, 9, 190, { life: 0.45, size: 7, g: 260 });
        break;
      }
      case 'die':
        this.onDeath(e);
        break;
      case 'bite': {
        const s = game.snowmanAt(e.row, e.col);
        if (s?.balls[0]) this.ballView(s.balls[0], 0).shake = 1;
        fx.burst('drop', px(e.col + 0.75), py(e.row) - 26, 4, 110, { life: 0.45, size: 5, g: 420, color: '#9fd2ff', floor: py(e.row) });
        for (const o of game.enemies) if (game.covers(o, e.row) && Math.abs(o.x - e.col - 0.9) < 1.3) this.enemyView(o).kick = 1;
        break;
      }
      case 'lost': {
        const x = px(e.col + 0.5);
        const y = py(e.row) - BALL_Y[Math.min(2, e.index)]!;
        fx.burst('drop', x, y, 18, 220, { life: 0.7, size: 7, g: 560, color: BALL_COLOR[e.ball], floor: py(e.row) + 4 });
        fx.burst('snow', x, y, 10, 150, { life: 0.5, size: 8 });
        this.shake = Math.max(this.shake, 3);
        break;
      }
      case 'removed':
        fx.burst('snow', px(e.col + 0.5), py(e.row) - 40, 16, 170, { life: 0.5, size: 7 });
        if (e.refund) fx.text(px(e.col + 0.5), py(e.row) - 90, `+${e.refund}`, '#bfe8ff', 24);
        break;
      case 'explode': {
        const x = px(e.x);
        const y = py(e.row) - 30;
        fx.add('ring', x, y, { size: e.radius * BOARD.cw * 1.05, life: 0.45, color: '#fff3b0' });
        fx.burst('spark', x, y, 30, 620, { life: 0.5, size: 9, color: '#ffd65c' });
        for (const color of ['#ff5a6e', '#ffd65c', '#6be0ff', '#b98aff', '#7df09a'])
          fx.burst('confetti', x, y, 9, 420, { life: 1.2, size: 6, g: 420, color, vy: -160 });
        fx.burst('smoke', x, y, 9, 130, { life: 0.8, size: 20, color: '#ffffff' });
        this.shake = Math.max(this.shake, 11);
        break;
      }
      case 'burst': {
        const x = px(e.x);
        const y = py(e.row) - 40;
        fx.burst('fire', x, y, 26, 330, { life: 0.55, size: 14 });
        fx.add('ring', x, y, { size: 84, life: 0.35, color: '#ff9a3a' });
        this.shake = Math.max(this.shake, 6);
        break;
      }
      case 'whistle':
        fx.burst('smoke', px(e.x) - 40, py(e.row) - 66, 12, 160, { life: 0.9, size: 13, vy: -60 });
        break;
      case 'collect':
        this.tokens.push({ x: px(e.x), y: py(e.y) - 24, fx: px(e.x), fy: py(e.y) - 24, t: 0 });
        fx.text(px(e.x), py(e.y) - 44, `+${e.value}`, '#d8f0ff', 21, 0.7);
        break;
      case 'snap':
        this.onSnap(game);
        break;
      case 'puddle':
        fx.burst('drop', px(e.col + 0.5), py(e.row) - 28, 7, 120, { life: 0.5, size: 5, g: 420, color: '#8cc8f0', floor: py(e.row) });
        break;
      case 'refrozen':
        for (let i = 0; i < 4; i++) fx.add('flake', px(e.col + rand(0.1, 0.9)), py(e.row) - rand(10, 60), { vy: -14, life: 0.9, size: 6, spin: 1 });
        break;
      case 'mower':
        this.shake = Math.max(this.shake, 9);
        break;
      case 'boss':
        this.shake = 16;
        break;
      case 'gift': {
        const x = px(e.col + 0.5);
        const y = py(e.row) - 70;
        fx.burst('star', x, y, 12, 220, { life: 0.8, size: 8, color: e.kind === 'heal' ? '#8df0a5' : '#a8e6ff' });
        if (e.kind !== 'snow') {
          const color = e.kind === 'heal' ? '#8df0a5' : '#a8e6ff';
          for (let i = 0; i < 26; i++)
            fx.add(e.kind === 'heal' ? 'star' : 'flake', px(rand(0, 9)), py(e.row) - rand(0, 80), { vy: -40, life: rand(0.6, 1.3), size: 7, color, spin: 2 });
        }
        break;
      }
      case 'hazardHit': {
        if (e.kind === 'tea') {
          const x = px(e.col + 0.5);
          const y = py(e.row) - 18;
          fx.burst('drop', x, y, 24, 330, { life: 0.6, size: 8, g: 640, color: '#c9682f', floor: y + 16 });
          fx.burst('smoke', x, y, 7, 80, { life: 1, size: 16, vy: -50 });
          this.shake = Math.max(this.shake, 6);
        } else {
          this.fires.push({ row: e.row, col: e.col, t: 0 });
          this.shake = Math.max(this.shake, 14);
        }
        break;
      }
      case 'lose':
        this.shake = 18;
        fx.burst('smoke', px(-0.3), py(e.row) - 30, 20, 200, { life: 1.4, size: 24 });
        break;
      case 'win':
        for (let i = 0; i < 130; i++)
          fx.add('confetti', rand(0, STAGE.w), rand(-260, -10), {
            vy: rand(130, 260), vx: rand(-40, 40), life: rand(2.5, 4.5), size: rand(5, 9), spin: rand(-6, 6),
            color: ['#ff5a6e', '#ffd65c', '#6be0ff', '#b98aff', '#7df09a'][i % 5]!,
          });
        break;
      default:
    }
  }

  private onHit(e: Extract<GameEvent, { type: 'hit' }>, game: Game): void {
    const target = game.enemies.find((o) => o.uid === e.enemy);
    if (target) this.enemyView(target).flash = 1;
    const boss = target && ENEMIES[target.type].boss;
    const x = px(e.x) - (boss ? 60 : 12);
    const y = py(e.row) - (target && ENEMIES[target.type].flying ? 95 : 34);
    if (e.kind === 'icicle') this.fx.burst('shard', x, y, 4, 190, { life: 0.4, size: 6, color: '#bff4ff', g: 400 });
    if (e.kind === 'giant' || e.kind === 'mower') {
      this.fx.burst('snow', x, y, 16, 320, { life: 0.6, size: 10, g: 300 });
      this.shake = Math.max(this.shake, 6);
    }
    if (e.damage >= HIT_WORDS_MIN && e.kind !== 'mower' && e.kind !== 'wind')
      this.fx.text(x + rand(-10, 10), y - 36, String(Math.round(e.damage)), e.kind === 'blast' ? '#ffd65c' : '#ffffff', e.damage > 200 ? 30 : 22, 0.7);
  }

  private onDeath(e: Extract<GameEvent, { type: 'die' }>): void {
    const boss = ENEMIES[e.enemy].boss;
    const flying = ENEMIES[e.enemy].flying;
    const x = px(e.x);
    const y = py(e.row) - (flying ? 95 : 36);
    this.enemies.delete(e.uid);
    if (boss) {
      for (let i = 0; i < 9; i++) {
        const dx = rand(-90, 90);
        const dy = rand(-250, 30);
        this.fx.burst('spark', x + dx, y + dy, 16, 500, { life: 0.7, size: 11, color: '#ffd65c', delay: i * 0.16 });
        this.fx.burst('smoke', x + dx, y + dy, 7, 160, { life: 1.2, size: 28, delay: i * 0.16 });
        this.fx.burst('star', x + dx, y + dy, 6, 320, { life: 1, size: 12, color: '#fff0a8', delay: i * 0.16 });
      }
      this.shake = 26;
    }
    if (e.shattered) {
      const n = boss ? 60 : 18;
      this.fx.burst('shard', x, y, n, boss ? 560 : 330, { life: 0.9, size: boss ? 18 : 11, g: 720, color: '#a8e8ff', floor: py(e.row) + 2 });
      this.fx.burst('snow', x, y, 10, 200, { life: 0.5, size: 9 });
      this.fx.add('ring', x, y, { size: 100, life: 0.4, color: '#d8f8ff' });
      return;
    }
    this.corpses.push({ type: e.enemy, x, y: py(e.row), t: 0, seed: e.uid });
    this.fx.burst('smoke', x, y, 8, 90, { life: 0.9, size: 14, color: '#dfe6f7', vy: -50 });
    this.fx.burst('spark', x, y, 7, 220, { life: 0.4, size: 6, color: '#ffb04a' });
  }

  private onSnap(game: Game): void {
    this.snapT = 0;
    this.shake = 13;
    for (let i = 0; i < 90; i++)
      this.fx.add('flake', rand(-60, STAGE.w), rand(100, STAGE.h), {
        vx: rand(200, 620), vy: rand(-60, 60), life: rand(0.6, 1.5), size: rand(6, 15), spin: rand(-5, 5), color: i % 3 ? '#ffffff' : '#a8e6ff',
      });
    for (const e of game.enemies)
      if (e.frozen > 0) this.fx.burst('shard', px(e.x), py(e.row) - 40, 9, 200, { life: 0.6, size: 8, g: 400, color: '#d8f8ff' });
  }

  // ---------------------------------------------------------------- frame

  /** `alpha` time is real seconds; the game may run faster or stand still. */
  draw(game: Game | null, pointer: Pointer | null, dt: number, playing: boolean): void {
    this.t += dt;
    this.fx.update(dt);
    this.snapT += dt;
    const c = this.c;
    const world = game?.level.world ?? 1;
    c.setTransform(1, 0, 0, 1, 0, 0);
    this.drawBackdrop(world);
    this.shake = damp(this.shake, 0, 7, dt);
    const sx = Math.sin(this.t * 71) * this.shake;
    const sy = Math.cos(this.t * 57) * this.shake * 0.7;
    c.setTransform(this.scale, 0, 0, this.scale, (this.mx + sx) * this.scale, (this.my + sy) * this.scale);
    drawTreeLights(c, this.t, !!game && game.enemies.some((e) => e.x < 1.5));
    if (game) this.drawGame(c, game, pointer, playing ? dt : 0, world);
    this.fx.draw(c);
    this.drawTokens(c, dt);
    this.drawSnowfall(c, world, dt);
    if (this.snapT < 1.2) this.drawFrost(c);
  }

  private drawBackdrop(world: 1 | 2 | 3): void {
    const key = `${world}:${this.canvas.width}x${this.canvas.height}`;
    if (key !== this.backdropKey) {
      this.backdrop ??= document.createElement('canvas');
      this.backdrop.width = this.canvas.width;
      this.backdrop.height = this.canvas.height;
      const b = this.backdrop.getContext('2d')!;
      b.setTransform(this.scale, 0, 0, this.scale, this.mx * this.scale, this.my * this.scale);
      paintBackdrop(b, world, this.mx, this.my);
      this.backdropKey = key;
    }
    this.c.drawImage(this.backdrop!, 0, 0);
  }

  private drawGame(c: Ctx, game: Game, pointer: Pointer | null, dt: number, world: 1 | 2 | 3): void {
    for (let r = 0; r < ROWS; r++) {
      const open = game.level.rows.includes(r);
      for (let col = 0; col < COLS; col++) drawTile(c, game.tiles[r]![col]!, r, col, open, world, this.t);
    }
    this.drawGlow(c, game, THEMES[world].glow);
    this.drawHazardMarks(c, game);
    if (pointer) this.drawPointerCell(c, game, pointer);

    for (let r = 0; r < ROWS; r++) {
      this.drawMower(c, game, r);
      const men = game.snowmen.filter((s) => s.row === r).sort((a, b) => a.col - b.col);
      for (const s of men) this.drawSnowman(c, game, s, dt);
      if (pointer?.row === r) this.drawGhost(c, game, pointer);
      for (const o of this.corpses) if (Math.abs(o.y - py(r)) < 1) this.drawCorpse(c, o, dt);
      for (const e of game.enemies)
        if (Math.round(e.row) === r && !ENEMIES[e.type].flying && !ENEMIES[e.type].boss) this.drawFoe(c, e, dt);
      for (const s of game.shots) if (s.row === r) this.drawShot(c, s);
    }
    this.corpses = this.corpses.filter((o) => o.t < 0.55);
    for (const e of game.enemies) if (ENEMIES[e.type].boss) this.drawFoe(c, e, dt);
    for (const e of game.enemies) if (ENEMIES[e.type].flying) this.drawFoe(c, e, dt);
    this.drawHazards(c, game, dt);
    for (const f of game.flakes) this.drawFlake(c, f.x, f.y, f.life, f.uid, f.value);
  }

  /** Hot things light the snow around them. */
  private drawGlow(c: Ctx, game: Game, power: number): void {
    c.save();
    c.globalCompositeOperation = 'soft-light';
    for (const e of game.enemies) {
      if (e.frozen > 0) continue;
      const boss = ENEMIES[e.type].boss;
      const r = boss ? 330 : 120;
      const x = px(e.x);
      const y = py(e.row) - (boss ? 60 : 16);
      c.globalAlpha = power;
      circle(c, x, y, r);
      c.fillStyle = rgrad(c, x, y, r, 'rgba(255,140,40,1)', 'rgba(255,150,60,.5)', 'rgba(255,150,60,0)');
      c.fill();
    }
    c.restore();
  }

  private drawPointerCell(c: Ctx, game: Game, p: Pointer): void {
    if (p.row < 0 || !game.level.rows.includes(p.row)) return;
    const { x, y, cw, ch } = BOARD;
    c.fillStyle = 'rgba(255,255,255,.16)';
    c.fillRect(x, y + p.row * ch, cw * COLS, ch);
    c.fillRect(x + p.col * cw, y, cw, ch * ROWS);
    rr(c, x + p.col * cw + 3, y + p.row * ch + 3, cw - 6, ch - 6, 12);
    c.lineWidth = 4;
    c.strokeStyle = p.tool === 'ball' ? (p.ok ? '#4fd08a' : '#ff5a6e') : '#ffd65c';
    if (p.tool !== 'none') c.setLineDash([12, 8]);
    c.lineDashOffset = -this.t * 30;
    c.stroke();
    c.setLineDash([]);
  }

  private drawGhost(c: Ctx, game: Game, p: Pointer): void {
    if (p.tool !== 'ball' || !p.ball || !p.ok) return;
    const level = game.snowmanAt(p.row, p.col)?.balls.length ?? 0;
    if (level > 2) return;
    c.save();
    c.globalAlpha = 0.6;
    c.translate(px(p.col + 0.5), py(p.row) - BALL_Y[level]! + Math.sin(this.t * 5) * 3);
    drawBall(c, { type: p.ball, r: BALL_R[level]!, top: true, health: 1, mood: 'happy', t: this.t, seed: 1, kick: 0 });
    c.restore();
  }

  private ballView(b: Ball, level: number): BallView {
    let v = this.balls.get(b.uid);
    if (!v) {
      v = { y: BALL_Y[level]! + 60, r: BALL_R[level]!, vy: 0, squash: 0, kick: 0, shake: 0 };
      this.balls.set(b.uid, v);
    }
    return v;
  }

  private mood(game: Game, s: Snowman): Mood {
    if (game.status === 'won') return 'happy';
    let near = 99;
    for (const e of game.enemies) if (game.covers(e, s.row) && e.x > s.col) near = Math.min(near, e.x - s.col);
    if (near < 1.8) return 'worried';
    return near < 9 ? 'fierce' : 'calm';
  }

  private drawSnowman(c: Ctx, game: Game, s: Snowman, dt: number): void {
    const x = px(s.col + 0.5);
    const y = py(s.row);
    const mood = this.mood(game, s);
    ellipse(c, x, y + 1, 34, 10);
    c.fillStyle = 'rgba(28,40,83,.28)';
    c.fill();
    if (s.recipe) {
      c.globalAlpha = 0.55 + 0.2 * Math.sin(this.t * 3 + s.uid);
      ellipse(c, x, y + 1, 43, 14);
      c.lineWidth = 3.5;
      c.strokeStyle = '#ffe27a';
      c.stroke();
      c.globalAlpha = 1;
    }
    let lean = 0;
    s.balls.forEach((b, i) => {
      const v = this.ballView(b, i);
      const goal = BALL_Y[i]!;
      if (dt > 0) {
        if (v.y > goal + 0.5 || v.vy) {
          v.vy -= 1500 * dt;
          v.y += v.vy * dt;
          if (v.y <= goal) {
            v.squash = clamp(-v.vy / 520, 0.15, 0.7);
            v.y = goal;
            v.vy = 0;
          }
        } else v.y = goal;
        v.r = damp(v.r, BALL_R[i]!, 9, dt);
        v.squash = damp(v.squash, 0, 8, dt);
        v.kick = damp(v.kick, 0, 9, dt);
        v.shake = damp(v.shake, 0, 7, dt);
      }
      lean += Math.sin(this.t * 1.8 + s.uid) * 0.8;
      c.save();
      c.translate(x + lean * i + Math.sin(this.t * 60) * v.shake * 3 - v.kick * 3, y - v.y);
      c.scale(1 + v.squash * 0.35, 1 - v.squash * 0.35);
      const top = i === s.balls.length - 1;
      drawBall(c, {
        type: b.type, r: v.r, top, health: b.hp / b.maxHp, mood, t: this.t, seed: b.uid, kick: v.kick,
        glow: b.type === 'flake' ? clamp(1 - b.timer / 3) : 0,
      });
      if (i === 2) {
        c.translate(0, -v.r + 4 - v.squash * 6);
        c.scale(0.92, 0.92);
        drawHat(c, s.recipe, this.t);
      }
      c.restore();
    });
    const low = s.balls[0]!;
    if (low.hp < low.maxHp * 0.98) this.bar(c, x, y + 9, 46, low.hp / low.maxHp, '#6be0ff');
    if (s.balls.some((b) => b.type === 'coal') && Math.random() < 0.06)
      this.fx.add('drop', x + rand(-20, 20), y - rand(30, 70), { vy: 20, g: 300, life: 0.5, size: 4, color: '#9fd2ff', floor: y });
  }

  private bar(c: Ctx, x: number, y: number, w: number, k: number, color: string): void {
    rr(c, x - w / 2, y - 3, w, 6, 3);
    c.fillStyle = 'rgba(28,40,83,.65)';
    c.fill();
    rr(c, x - w / 2 + 1, y - 2, Math.max(3, (w - 2) * clamp(k)), 4, 2);
    c.fillStyle = color;
    c.fill();
  }

  private enemyView(e: Enemy): EnemyView {
    let v = this.enemies.get(e.uid);
    if (!v) {
      v = { walk: rand(0, 6), kick: 0, flash: 0, x: e.x, y: 0 };
      this.enemies.set(e.uid, v);
    }
    return v;
  }

  private drawFoe(c: Ctx, e: Enemy, dt: number): void {
    const v = this.enemyView(e);
    const def = ENEMIES[e.type];
    const moved = Math.abs(v.x - e.x);
    v.walk += Math.min(moved, 0.2) * (def.boss ? 3 : e.type === 'match' ? 2.2 : 3.6);
    v.x = e.x;
    if (dt > 0) {
      v.kick = damp(v.kick, 0, 6, dt);
      v.flash = damp(v.flash, 0, 10, dt);
    }
    const x = px(e.x);
    const y = py(e.row);
    const w = ENEMY_WIDTH[e.type];
    ellipse(c, x, y + 1, w * (def.flying ? 0.32 : 0.5), def.flying ? 6 : def.boss ? 22 : 10);
    c.fillStyle = 'rgba(28,40,83,.28)';
    c.fill();
    c.save();
    c.translate(x + (e.frozen > 0 && e.frozen < 0.8 ? Math.sin(this.t * 60) * 2 : 0), y);
    if (def.boss) c.scale(1.02, 1.02);
    const sq = v.flash * (def.boss ? 0.02 : 0.1);
    c.scale(1 + sq, 1 - sq);
    drawEnemy(c, {
      type: e.type, walk: v.walk, t: e.frozen > 0 ? e.age : this.t, seed: e.uid % 17, health: clamp(e.hp / e.maxHp),
      attacking: e.attacking, boiling: e.boiling, frozen: e.frozen > 0, kick: v.kick,
    });
    const h = ENEMY_HEIGHT[e.type];
    if (e.frozen > 0) this.drawIceBlock(c, w, h, clamp(e.frozen / 0.4));
    else if (e.slow > 0) {
      c.globalAlpha = clamp(e.slow) * 0.9;
      const base = def.flying ? -62 : 0;
      for (let i = 0; i < 3; i++) snowflake(c, Math.cos(this.t * 2 + i * 2.1) * w * 0.55, base - 14 + Math.sin(this.t * 2 + i * 2.1) * 9, 7, '#c9f0ff', 2, this.t);
      c.globalAlpha = 1;
    }
    c.restore();
    if (!def.boss && e.hp < e.maxHp * 0.98) this.bar(c, x, y - h - (e.type === 'match' ? 24 : 12), 44, e.hp / e.maxHp, e.hp / e.maxHp > 0.4 ? '#ffb03a' : '#ff5a5a');
    if (e.boiling && e.frozen <= 0 && Math.random() < 0.2) this.fx.add('smoke', x + rand(-20, 20), y - 70, { vy: -60, life: 0.7, size: 10 });
  }

  private drawIceBlock(c: Ctx, w: number, h: number, k: number): void {
    const a = w * 0.62;
    c.globalAlpha = 0.62 * k;
    poly(c, [-a, 4, -a * 1.08, -h * 0.55, -a * 0.72, -h - 6, a * 0.55, -h - 12, a * 1.05, -h * 0.7, a, 4]);
    c.fillStyle = vgrad(c, -h, 0, '#e6fbff', '#8fd8f8', '#5fb4e6');
    c.fill();
    c.globalAlpha = 0.95 * k;
    c.lineWidth = 3;
    c.strokeStyle = '#ffffff';
    c.lineJoin = 'round';
    c.stroke();
    line(c, [-a * 0.7, -h * 0.35, -a * 0.35, -h * 0.85], 5, 'rgba(255,255,255,.85)');
    line(c, [-a * 0.45, -h * 0.3, -a * 0.2, -h * 0.6], 3, 'rgba(255,255,255,.7)');
    c.globalAlpha = 1;
  }

  private drawCorpse(c: Ctx, o: Corpse, dt: number): void {
    o.t += dt;
    const k = clamp(o.t / 0.55);
    c.save();
    c.translate(o.x + k * 14, o.y);
    c.rotate(k * 0.5);
    c.globalAlpha = 1 - k * k;
    c.scale(1 + k * 0.25, 1 - k * 0.75);
    drawEnemy(c, { type: o.type, walk: 0, t: 0, seed: o.seed % 17, health: 0.05, attacking: false, boiling: false, frozen: true, kick: 0 });
    c.restore();
  }

  private drawMower(c: Ctx, game: Game, row: number): void {
    const m = game.mowers[row]!;
    if (m.state === 'gone') return;
    const rolling = m.state === 'rolling';
    const x = px(m.x + 0.12);
    const r = rolling ? lerp(27, 58, clamp((m.x + 0.5) / 7)) : 27;
    const y = py(row) - r + 6;
    ellipse(c, x, py(row) + 3, r, r * 0.3);
    c.fillStyle = 'rgba(28,40,83,.28)';
    c.fill();
    this.snowball(c, x, y, r, rolling ? this.t * 9 : 0.4);
    if (rolling) this.fx.burst('snow', x - r * 0.6, py(row) - 4, 2, 130, { life: 0.5, size: 9, vy: -50 });
    else {
      // Sleeping face: it wakes up when somebody reaches the house.
      const breath = Math.sin(this.t * 2 + row) * 1.2;
      for (const s of [-6, 8]) {
        c.beginPath();
        c.arc(x + s, y - 2 + breath, 4, 0.15 * Math.PI, 0.85 * Math.PI);
        c.lineWidth = 2.6;
        c.strokeStyle = INK;
        c.stroke();
      }
      circle(c, x + 1, y + 9 + breath, 2.6);
      c.fillStyle = INK;
      c.fill();
    }
  }

  private snowball(c: Ctx, x: number, y: number, r: number, rot: number): void {
    circle(c, x, y, r);
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#e8f1ff');
    g.addColorStop(1, '#a9c4ee');
    ink(c, g, Math.min(3, 1.5 + r * 0.05));
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.strokeStyle = 'rgba(110,145,205,.6)';
    c.lineWidth = Math.max(1.4, r * 0.09);
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, r * 0.62, 0.3, 1.5);
    c.moveTo(Math.cos(2.7) * r * 0.45, Math.sin(2.7) * r * 0.45);
    c.arc(0, 0, r * 0.45, 2.7, 4.1);
    c.moveTo(Math.cos(4.7) * r * 0.7, Math.sin(4.7) * r * 0.7);
    c.arc(0, 0, r * 0.7, 4.7, 5.5);
    c.stroke();
    c.restore();
  }

  private drawShot(c: Ctx, s: Shot): void {
    const x = px(s.x);
    const ground = py(s.row);
    const start = BALL_Y[s.level] ?? 30;
    switch (s.kind) {
      case 'roll':
      case 'giant': {
        const r = s.kind === 'giant' ? clamp(12 + s.power * 0.3, 26, 48) : clamp(6 + s.power * 0.36, 7, 34);
        const fall = clamp((s.x - s.fromX) / 0.55);
        const y = s.high ? ground - 98 : lerp(ground - start, ground - r + 5, fall * fall);
        ellipse(c, x, ground + 2, r * 0.9, r * 0.28);
        c.fillStyle = 'rgba(28,40,83,.22)';
        c.fill();
        this.snowball(c, x, y, r, (s.x * BOARD.cw) / r);
        if (!s.high && fall >= 1 && Math.random() < 0.3) this.fx.add('snow', x - r, ground - 3, { vx: -30, vy: -40, g: 200, life: 0.35, size: 4 });
        break;
      }
      case 'icicle': {
        const y = s.high ? ground - 98 : lerp(ground - start, ground - 34, clamp((s.x - s.fromX) / 1.2));
        c.globalAlpha = 0.45;
        line(c, [x - 58, y, x - 10, y], 5, '#c9f7ff');
        c.globalAlpha = 1;
        poly(c, [x - 17, y - 6, x + 21, y, x - 17, y + 6, x - 11, y]);
        ink(c, s.bonus > 1 ? '#ffe9a8' : '#c9f7ff', 2.2);
        break;
      }
      default: {
        const toast = s.kind === 'toast';
        const arc = Math.sin(clamp(s.t) * Math.PI) * (toast ? 110 : 150);
        const y = ground - lerp(toast ? 62 : start, toast ? 60 : 18, clamp(s.t)) - arc;
        ellipse(c, x, ground, 12, 4);
        c.fillStyle = 'rgba(28,40,83,.22)';
        c.fill();
        c.save();
        c.translate(x, y);
        c.rotate(s.t * (toast ? -11 : 7));
        if (toast) {
          rr(c, -13, -14, 26, 28, 7);
          ink(c, '#b06a2f', 2.4);
          rr(c, -8, -9, 16, 18, 4);
          c.fillStyle = '#ffce85';
          c.fill();
        } else if (s.kind === 'firework') {
          rr(c, -9, -18, 18, 34, 5);
          ink(c, '#e4404f', 2.4);
          c.fillStyle = '#ffd65c';
          c.fillRect(-8, -6, 16, 7);
          this.fx.burst('spark', x, y, 1, 160, { life: 0.4, size: 6, color: '#ffd65c' });
        } else {
          circle(c, 0, 0, 13);
          ink(c, rgrad(c, -4, -5, 18, '#ffd98a', '#ff9420', '#e06a10'), 2.4);
          ellipse(c, 2, -13, 7, 3.4, 0.5);
          ink(c, '#5fbf52', 1.8);
        }
        c.restore();
      }
    }
  }

  private drawFlake(c: Ctx, x: number, y: number, life: number, uid: number, value: number): void {
    const cx = px(x);
    const cy = py(y) - 24 + Math.sin(this.t * 3 + uid) * 3;
    const r = value >= 50 ? 27 : 22;
    const blink = life < 3 ? 0.55 + 0.45 * Math.sin(this.t * 12) : 1;
    c.globalAlpha = blink;
    circle(c, cx, cy, r * 1.9);
    c.fillStyle = rgrad(c, cx, cy, r * 1.9, 'rgba(255,255,255,.9)', 'rgba(150,220,255,.45)', 'rgba(150,220,255,0)');
    c.fill();
    circle(c, cx, cy, r);
    ink(c, rgrad(c, cx - 6, cy - 7, r * 1.4, '#ffffff', '#a9ddff', '#5fa8ee'), 2.4);
    snowflake(c, cx, cy, r * 0.68, '#ffffff', 3.4, this.t * 0.8 + uid);
    c.globalAlpha = 1;
  }

  private drawTokens(c: Ctx, dt: number): void {
    for (const k of this.tokens) {
      k.t += dt * 2.1;
      const e = clamp(k.t) ** 2;
      const x = lerp(k.fx, SNOW_COUNTER.x, e);
      const y = lerp(k.fy, SNOW_COUNTER.y, e) - Math.sin(e * Math.PI) * 40;
      snowflake(c, x, y, 17 * (1 - e * 0.4), '#5fa8ee', 6, this.t * 5);
      snowflake(c, x, y, 17 * (1 - e * 0.4), '#ffffff', 3, this.t * 5);
    }
    this.tokens = this.tokens.filter((k) => k.t < 1);
  }

  private drawHazardMarks(c: Ctx, game: Game): void {
    for (const h of game.hazards) {
      const k = 1 - h.time / h.total;
      const pulse = 0.35 + 0.25 * Math.sin(this.t * 16);
      if (h.kind === 'fire') {
        const y = BOARD.y + h.row * BOARD.ch;
        c.globalAlpha = pulse + 0.15;
        c.fillStyle = '#ff5a2b';
        c.fillRect(BOARD.x, y + 5, BOARD.cw * COLS, BOARD.ch - 10);
        c.globalAlpha = 0.85;
        for (let i = 0; i < 9; i++) {
          const x = BOARD.x + BOARD.cw * COLS - ((i * 109 + this.t * 190) % (BOARD.cw * COLS));
          poly(c, [x + 14, y + 32, x - 12, y + BOARD.ch / 2, x + 14, y + BOARD.ch - 32, x + 4, y + BOARD.ch / 2]);
          c.fillStyle = '#fff0a8';
          c.fill();
        }
        c.globalAlpha = 1;
        continue;
      }
      const x = px(h.col + 0.5);
      const y = py(h.row) - 8;
      c.globalAlpha = 0.85;
      ellipse(c, x, y, 46, 27);
      c.lineWidth = 5;
      c.strokeStyle = '#ff5a2b';
      c.stroke();
      ellipse(c, x, y, 46 * k, 27 * k);
      c.fillStyle = 'rgba(255,90,43,.5)';
      c.fill();
      c.globalAlpha = 1;
    }
  }

  private drawHazards(c: Ctx, game: Game, dt: number): void {
    for (const h of game.hazards) {
      if (h.kind !== 'tea' || h.time > 0.75) continue;
      const x = px(h.col + 0.5);
      const y = py(h.row) - 20 - h.time * 900;
      ellipse(c, x, y, 17, 26);
      ink(c, vgrad(c, y - 26, y + 26, '#ffb56b', '#a84a1f'), 3);
    }
    for (const f of this.fires) {
      f.t += dt;
      const left = px(f.col);
      const right = px(COLS);
      const front = lerp(right, left, clamp(f.t / 0.25));
      const fade = clamp(1 - (f.t - 0.5) / 0.35);
      c.globalAlpha = fade;
      for (let x = front; x < right; x += 30) flame(c, x + 15, py(f.row) + 8, 74 + Math.sin(x + this.t * 30) * 20, this.t * 2, x);
      c.globalAlpha = 1;
      if (f.t < 0.5) this.fx.burst('fire', rand(front, right), py(f.row) - 30, 2, 160, { life: 0.5, size: 13, vy: -100 });
    }
    this.fires = this.fires.filter((f) => f.t < 0.85);
  }

  private drawSnowfall(c: Ctx, world: number, dt: number): void {
    const n = world === 3 ? 18 : this.snowfall.length;
    const w = STAGE.w + this.mx * 2;
    const h = STAGE.h + this.my * 2;
    const boost = this.snapT < 1.5 ? 9 : 1;
    c.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) {
      const s = this.snowfall[i]!;
      s.y += dt * 0.055 * s.z;
      s.x += dt * (0.012 * Math.sin(this.t + s.p) + 0.045 * s.z * (boost - 0.7));
      if (s.y > 1.03) s.y = -0.03;
      if (s.x > 1.05) s.x = -0.05;
      c.globalAlpha = 0.35 + s.z * 0.45;
      circle(c, s.x * w - this.mx, s.y * h - this.my, 1.2 + s.z * 2.2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  private drawFrost(c: Ctx): void {
    const k = clamp(1.2 - this.snapT);
    const w = STAGE.w + this.mx * 2;
    const h = STAGE.h + this.my * 2;
    c.save();
    c.translate(-this.mx, -this.my);
    c.globalAlpha = k * 0.95;
    const g = c.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, w * 0.62);
    g.addColorStop(0, 'rgba(190,235,255,0)');
    g.addColorStop(1, 'rgba(225,247,255,.95)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    if (this.snapT < 0.16) {
      c.globalAlpha = 0.6 * (1 - this.snapT / 0.16);
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, w, h);
    }
    const front = easeOutBack(clamp(this.snapT / 0.7)) * w;
    c.globalAlpha = k * 0.6;
    c.lineWidth = 26;
    c.strokeStyle = '#ffffff';
    c.beginPath();
    c.arc(0, h * 0.6, front, 0, TAU);
    c.stroke();
    c.restore();
  }
}
