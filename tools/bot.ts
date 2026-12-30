import { BALLS, ENEMIES } from '../src/sim/data';
import type { Game } from '../src/sim/game';
import { Rng } from '../src/sim/rng';
import { COLS, type BallId, type Snowman } from '../src/sim/types';

/**
 * A plain player for balance checks: thinks every `react` seconds, misses some flakes,
 * builds flakes behind, shooters next and ice in front. It knows nothing about future waves.
 */
export class Bot {
  private wait = 0;
  private rng = new Rng(7);
  constructor(
    private g: Game,
    private react = 0.9,
    private miss = 0.12,
  ) {}

  tick(dt: number): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = this.react * this.rng.range(0.7, 1.3);
    const g = this.g;
    if (g.choosing) g.chooseBoon(g.boonOptions[0]!);
    const flake = g.flakes.find((f) => f.life < 10.8);
    for (const f of flake ? g.flakes.filter((o) => o.life < 10.8) : []) if (this.rng.next() > this.miss) g.collect(f.uid);
    this.snap();
    if (g.level.conveyor) this.playBelt();
    else this.playCards();
  }

  private snap(): void {
    const g = this.g;
    if (g.charge < 100) return;
    const wet = g.enemies.filter((e) => !ENEMIES[e.type].flying && g.tiles[Math.round(e.row)]?.[Math.floor(e.x)]?.kind === 'puddle');
    const danger = g.enemies.some((e) => e.x < 2.5);
    if (wet.length >= 4 || (danger && wet.length) || g.enemies.some((e) => ENEMIES[e.type].boss)) g.coldSnap();
  }

  private threat(row: number): number {
    return this.g.enemies
      .filter((e) => this.g.covers(e, row))
      .reduce((sum, e) => sum + (e.hp / 150) * (1.6 - e.x / 12), 0);
  }

  private power(row: number): number {
    const worth: Partial<Record<BallId, number>> = { roller: 1, icicle: 1.3, mandarin: 1.3, blizzard: 0.5 };
    return this.g.snowmen
      .filter((s) => s.row === row)
      .reduce((sum, s) => sum + s.balls.reduce((p, b) => p + (worth[b.type] ?? 0), 0), 0);
  }

  private has(row: number, type: BallId): boolean {
    return this.g.snowmen.some((s) => s.row === row && s.balls.some((b) => b.type === type));
  }

  private worstRow(): number {
    const rows = [...this.g.level.rows];
    return rows.sort((a, b) => this.need(b) - this.need(a))[0]!;
  }

  private need(row: number): number {
    return this.threat(row) * 1.2 + 1.2 - this.power(row);
  }

  /** First cell in the row, from the given column on, that can take one more ball. */
  private cell(row: number, from: number, to: number, skip?: (s: Snowman) => boolean): number | null {
    for (let c = from; c <= to; c++) {
      if (this.g.canStand(row, c) !== 'ok') continue;
      const s = this.g.snowmanAt(row, c);
      if (s && skip?.(s)) continue;
      return c;
    }
    return null;
  }

  private put(type: BallId, row: number, col: number | null): boolean {
    return col !== null && this.g.place(type, row, col);
  }

  private playCards(): void {
    const g = this.g;
    const ready = (t: BallId) => g.level.cards.includes(t) && g.cooldowns[t] <= 0 && g.snow >= BALLS[t].cost;
    const flakes = g.snowmen.flatMap((s) => s.balls).filter((b) => b.type === 'flake').length;
    const flakeGoal = Math.min(12, 3 + Math.floor(g.time / 14));
    const row = this.worstRow();
    const urgent = this.need(row) > 1.5;

    if (ready('cracker')) {
      for (const r of g.level.rows) {
        const crowd = g.enemies.filter((e) => Math.abs(e.row - r) <= 1 && !ENEMIES[e.type].flying && e.x < 7);
        const lead = crowd.filter((e) => e.row === r).sort((a, b) => a.x - b.x)[0];
        const hp = crowd.reduce((s, e) => s + Math.min(400, e.hp), 0);
        if (lead && hp > 550) {
          const c = Math.max(0, Math.floor(lead.x - 0.9));
          if (this.put('cracker', r, c < COLS && g.canStand(r, c) === 'ok' ? c : null)) return;
        }
      }
    }
    if (!urgent && flakes < flakeGoal && ready('flake')) {
      const r = [...g.level.rows].sort((a, b) => this.threat(a) - this.threat(b))[0]!;
      if (this.put('flake', r, this.cell(r, 0, 0))) return;
      for (const o of g.level.rows) if (this.put('flake', o, this.cell(o, 0, 0))) return;
    }
    if (ready('ice') && (this.threat(row) > 1 || g.time > 70)) {
      const r = g.level.rows.filter((o) => !this.has(o, 'ice')).sort((a, b) => this.threat(b) - this.threat(a))[0];
      if (r !== undefined && this.put('ice', r, this.cell(r, 4, 5))) return;
    }
    if (flakes < 3 && !urgent && g.level.cards.includes('flake')) return;
    const flier = g.enemies.some((e) => e.row === row && ENEMIES[e.type].flying);
    if (flier && ready('mandarin') && this.put('mandarin', row, this.cell(row, 1, 3))) return;
    const wish: BallId[] = this.power(row) >= 2 ? ['mandarin', 'icicle', 'roller', 'blizzard'] : ['roller', 'icicle', 'mandarin'];
    if (this.need(row) > -1.5 - g.time / 60)
      for (const t of wish) {
        if (t === 'blizzard' && this.has(row, 'blizzard')) continue;
        if (ready(t) && this.put(t, row, this.cell(row, t === 'blizzard' ? 3 : 1, 3))) return;
      }
  }

  private playBelt(): void {
    const g = this.g;
    if (!g.belt.length) return;
    const rows = [...g.level.rows].sort((a, b) => this.need(b) - this.need(a));
    for (let i = 0; i < g.belt.length; i++) {
      const type = g.belt[i]!.type;
      for (const row of rows) {
        let col: number | null = null;
        if (type === 'ice') col = this.has(row, 'ice') && g.belt.length < 6 ? null : this.cell(row, 4, 5);
        else if (type === 'cracker') {
          const lead = g.enemies.filter((e) => e.row === row && !ENEMIES[e.type].flying && e.x < 7.5).sort((a, b) => a.x - b.x)[0];
          const c = lead ? Math.max(0, Math.floor(lead.x - 0.9)) : -1;
          col = c >= 0 && g.canStand(row, c) === 'ok' ? c : g.belt.length >= 7 ? this.cell(row, 5, 6) : null;
        } else if (type === 'coal') col = g.belt.length < 6 ? null : this.cell(row, 0, 3);
        else if (type === 'blizzard') col = this.cell(row, 2, 4);
        else col = this.cell(row, 0, 3);
        if (col !== null && g.placeFromBelt(i, row, col)) return;
      }
    }
  }
}
