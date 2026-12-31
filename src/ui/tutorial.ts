import type { Game } from '../sim/game';
import type { GameEvent } from '../sim/types';
import { BOARD, px, py } from '../render/layout';
import type { Hud, Tool } from './hud';

export interface Tip {
  id: string;
  /** Where the bouncing arrow points, stage pixels. */
  at?: { x: number; y: number };
  /** Stays until the step is done; otherwise fades by itself. */
  hold?: boolean;
}

const cell = (row: number, col: number) => ({ x: px(col + 0.5), y: py(row) - BOARD.ch * 0.75 });

/** Decides which hint to show now. Each hint appears once per level run. */
export class Tutorial {
  private seen = new Set<string>();
  private queue: Tip[] = [];
  private current: Tip | null = null;
  private left = 0;
  private flakesTaken = 0;

  constructor(private g: Game, private hud: Hud) {
    const id = g.level.id;
    if (id === '1-2') this.say('economy');
    if (id === '1-3') this.say('ice');
    if (id === '1-5') this.say('cracker');
    if (id === '2-4') this.say('coal');
  }

  /** The very first level waits for the player: nothing moves until the first ball is down. */
  get waiting(): boolean {
    return this.g.level.id === '1-1' && this.g.snowmen.length === 0 && this.g.time < 0.5;
  }

  private say(id: string): void {
    if (this.seen.has(id)) return;
    this.seen.add(id);
    this.queue.push({ id });
  }

  onEvent(e: GameEvent): void {
    const id = this.g.level.id;
    if (e.type === 'collect') this.flakesTaken++;
    if (id === '1-2' && e.type === 'bite') this.say('order');
    if (id === '1-3' && e.type === 'wave' && e.index === 1) this.say('recipe');
    if (id === '1-4' && e.type === 'puddle') this.say('puddles');
    if (id === '1-4' && e.type === 'snapReady') this.say('snap');
    if (id === '2-1' && e.type === 'spawn' && e.enemy === 'lantern') this.say('lantern');
    if (id === '2-2' && e.type === 'spawn' && e.enemy === 'dryer') this.say('dryer');
    if (id === '3-5' && e.type === 'hazard' && e.kind === 'fire') this.say('fire');
  }

  update(dt: number, tool: Tool): Tip | null {
    if (this.g.level.id === '1-1') {
      const first = this.firstLevel(tool);
      if (first) return first;
    }
    if (this.current) {
      this.left -= dt;
      const done = this.current.id === 'snap' && this.g.charge < 100;
      if (this.left <= 0 || done) this.current = null;
    }
    if (!this.current && this.queue.length) {
      this.current = this.queue.shift()!;
      this.left = this.current.id === 'snap' ? 25 : 9;
      if (this.current.id === 'snap') this.current.at = { x: 975, y: 112 };
    }
    return this.current;
  }

  private firstLevel(tool: Tool): Tip | null {
    const g = this.g;
    const card = this.hud.cards.get('roller')!;
    const cardAt = { x: card.offsetLeft + (card.offsetParent as HTMLElement).offsetLeft + card.offsetWidth / 2, y: 118 };
    const s = g.snowmen[0];
    if (!s) return tool.kind === 'ball' ? { id: 'place', at: cell(2, 0), hold: true } : { id: 'pick', at: cardAt, hold: true };
    if (this.flakesTaken < 3) {
      const f = g.flakes.find((o) => o.life < 11.4);
      return f ? { id: g.autoCollect ? 'flakesAuto' : 'flakes', at: { x: px(f.x), y: py(f.y) - 62 }, hold: true } : null;
    }
    if (g.snowmen.every((o) => o.balls.length < 2)) {
      if (g.snow < 100) return null;
      return { id: 'stack', at: tool.kind === 'ball' ? { x: px(s.col + 0.5), y: py(s.row) - 90 } : cardAt, hold: true };
    }
    this.say('stacked');
    return null;
  }
}
