import { BALLS, ENEMIES, findRecipe } from '../sim/data';
import { BELT_SIZE, FULL_CHARGE, type Game } from '../sim/game';
import type { BallId } from '../sim/types';
import { px, py } from '../render/layout';
import { h, setText } from './dom';
import { T } from './i18n';
import { ballIcon, broomIcon, enemyIcon, flakeIcon } from './pictures';

export type Tool = { kind: 'none' } | { kind: 'ball'; ball: BallId; belt?: number } | { kind: 'broom' };

export interface HudActions {
  pick(ball: BallId, e: PointerEvent): void;
  pickBelt(uid: number, e: PointerEvent): void;
  broom(): void;
  snap(): void;
  pause(): void;
  speed(): void;
}

/** What a TV remote can point at in the top bar, from left to right. */
export type Target = { el: HTMLElement } & (
  | { kind: 'card'; ball: BallId }
  | { kind: 'belt'; uid: number }
  | { kind: 'broom' | 'snap' | 'speed' | 'pause' }
);

/** Cards, counters and bars over the field. Rebuilt for every level, then only patched. */
export class Hud {
  readonly root = h('div.hud');
  readonly cards = new Map<BallId, HTMLElement>();
  readonly snapButton: HTMLElement;
  readonly broomButton: HTMLElement;
  readonly snowBox: HTMLElement;
  private snow = h('b', {}, '0');
  private belt: HTMLElement | null = null;
  private beltItems = new Map<number, HTMLElement>();
  private speedButton: HTMLElement;
  private pauseButton: HTMLElement;
  private aimed: HTMLElement | null = null;
  private bar = h('i');
  private barHead: HTMLElement;
  private barBox: HTMLElement;
  private waveText = h('span', {}, '');
  private bossBox: HTMLElement;
  private bossFill = h('i');
  private bossName = h('span');
  private hint = h('div.hint');
  private shownSnow = 0;

  constructor(game: Game, private actions: HudActions, private known: () => readonly string[]) {
    const { level } = game;
    this.shownSnow = game.snow;
    this.snowBox = h('div.snowbox', {}, flakeIcon(38), this.snow);
    const deck = h('div.deck');
    if (level.conveyor) {
      this.belt = h('div.belt');
      deck.append(this.belt);
      this.snowBox.style.display = 'none';
    } else {
      level.cards.forEach((ball, i) => {
        const [name, text] = T.ballInfo[ball];
        const card = h(
          'div.card',
          { onpointerdown: (e: PointerEvent) => actions.pick(ball, e) },
          h('kbd', {}, String(i + 1)),
          ballIcon(ball, 62),
          h('span.cost', {}, String(BALLS[ball].cost)),
          h('i.wait'),
          h('div.about', {}, h('b', {}, name), text),
        );
        this.cards.set(ball, card);
        deck.append(card);
      });
    }
    this.broomButton = h('button.tool', { onclick: () => actions.broom(), title: T.broom }, broomIcon(46), h('kbd', {}, 'Q'));
    this.snapButton = h('button.snap', { onclick: () => actions.snap() }, h('i.mercury'), h('b', {}, T.snap), h('small', {}, h('span.keys', {}, T.snapHint), h('span.tv', {}, '▼ + OK')));
    if (level.noSnap) this.snapButton.style.display = 'none';
    this.speedButton = h('button.round.speed', { onclick: () => actions.speed(), title: `${T.speed} (F)` }, '×1');
    this.pauseButton = h('button.round', { onclick: () => actions.pause(), title: `${T.pause} (P)` }, h('i.bars'));
    this.barHead = h('div.head', {}, enemyIcon('candle', 26, 34));
    this.barBox = h('div.bar', {}, this.bar, this.barHead);
    if (level.endless) this.barBox.style.display = 'none';
    else
      level.waves.forEach((w, i) => {
        if (w.flag) this.barBox.append(h('div.flag', { style: `right:${((i + 1) / level.waves.length) * 100}%` }));
      });
    this.bossBox = h('div.bossbar', { style: 'display:none' }, this.bossName, h('div', {}, this.bossFill));
    this.root.append(
      h('div.top', {}, this.snowBox, deck, this.broomButton, this.snapButton, h('div.right', {}, this.speedButton, this.pauseButton)),
      h('div.bottom', {}, this.waveText, this.barBox),
      this.bossBox,
      this.hint,
    );
  }

  targets(g: Game): Target[] {
    const cards: Target[] = g.level.conveyor
      ? g.belt.flatMap(({ uid }) => (this.beltItems.has(uid) ? [{ kind: 'belt' as const, uid, el: this.beltItems.get(uid)! }] : []))
      : [...this.cards].map(([ball, el]) => ({ kind: 'card' as const, ball, el }));
    return [
      ...cards,
      { kind: 'broom', el: this.broomButton },
      ...(g.level.noSnap ? [] : [{ kind: 'snap' as const, el: this.snapButton }]),
      { kind: 'speed', el: this.speedButton },
      { kind: 'pause', el: this.pauseButton },
    ];
  }

  aim(el: HTMLElement | null): void {
    if (el === this.aimed) return;
    this.aimed?.classList.remove('aim');
    el?.classList.add('aim');
    this.aimed = el;
  }

  setSpeed(n: number): void {
    setText(this.speedButton, `×${n}`);
    this.speedButton.classList.toggle('on', n > 1);
  }

  bump(): void {
    this.snowBox.classList.remove('bump');
    void this.snowBox.offsetWidth;
    this.snowBox.classList.add('bump');
  }

  deny(ball: BallId): void {
    const card = this.cards.get(ball);
    if (!card) return;
    card.classList.remove('deny');
    void card.offsetWidth;
    card.classList.add('deny');
  }

  update(g: Game, tool: Tool, hover: { row: number; col: number } | null, dt: number): void {
    this.shownSnow += (g.snow - this.shownSnow) * Math.min(1, dt * 14);
    if (Math.abs(g.snow - this.shownSnow) < 1) this.shownSnow = g.snow;
    setText(this.snow, String(Math.round(this.shownSnow)));
    for (const [ball, el] of this.cards) {
      const wait = g.cooldowns[ball] / (BALLS[ball].cooldown * g.mods.cooldown);
      (el.querySelector('.wait') as HTMLElement).style.transform = `scaleY(${Math.max(0, Math.min(1, wait)).toFixed(3)})`;
      el.classList.toggle('poor', g.snow < BALLS[ball].cost);
      el.classList.toggle('ready', wait <= 0 && g.snow >= BALLS[ball].cost);
      el.classList.toggle('on', tool.kind === 'ball' && tool.ball === ball);
    }
    if (this.belt) this.updateBelt(g, tool);
    this.broomButton.classList.toggle('on', tool.kind === 'broom');
    const charge = Math.min(1, g.charge / FULL_CHARGE);
    (this.snapButton.firstElementChild as HTMLElement).style.transform = `scaleX(${charge.toFixed(3)})`;
    this.snapButton.classList.toggle('full', charge >= 1);
    const n = g.waveIndex + 1;
    setText(this.waveText, n === 0 ? T.ready : g.level.endless ? T.waveEndless(n) : T.wave(n, g.totalWaves));
    if (!g.level.endless) {
      const p = `${(g.progress * 100).toFixed(1)}%`;
      this.bar.style.width = p;
      this.barHead.style.right = p;
    }
    const boss = g.enemies.find((e) => ENEMIES[e.type].boss);
    this.bossBox.style.display = boss ? '' : 'none';
    if (boss) {
      setText(this.bossName, T.enemyInfo[boss.type][0]);
      this.bossFill.style.width = `${(Math.max(0, boss.hp / boss.maxHp) * 100).toFixed(1)}%`;
    }
    this.updateHint(g, tool, hover);
  }

  /** A known recipe is announced before the third ball is put down. */
  private updateHint(g: Game, tool: Tool, hover: { row: number; col: number } | null): void {
    let text = '';
    if (hover && tool.kind === 'ball') {
      const stack = g.snapshotStack(hover.row, hover.col);
      const id = stack.length === 2 ? findRecipe([...stack, tool.ball]) : null;
      if (id && g.canStand(hover.row, hover.col) === 'ok') text = this.known().includes(id) ? T.recipeInfo[id][0] : '???';
      if (text) {
        this.hint.style.left = `${px(hover.col + 0.5)}px`;
        this.hint.style.top = `${py(hover.row) - 178}px`;
      }
    }
    setText(this.hint, text);
    this.hint.style.display = text ? '' : 'none';
  }

  private updateBelt(g: Game, tool: Tool): void {
    const alive = new Set<number>();
    g.belt.forEach((item, i) => {
      alive.add(item.uid);
      let el = this.beltItems.get(item.uid);
      if (!el) {
        el = h('div.card.ready', { onpointerdown: (e: PointerEvent) => this.actions.pickBelt(item.uid, e) }, ballIcon(item.type, 62), h('div.about', {}, h('b', {}, T.ballInfo[item.type][0]), T.ballInfo[item.type][1]));
        el.style.left = `${BELT_SIZE * 78 + 40}px`;
        this.belt!.append(el);
        void el.offsetWidth;
        this.beltItems.set(item.uid, el);
      }
      el.style.left = `${8 + i * 78}px`;
      el.classList.toggle('on', tool.kind === 'ball' && tool.belt === item.uid);
    });
    for (const [uid, el] of this.beltItems)
      if (!alive.has(uid)) {
        el.remove();
        this.beltItems.delete(uid);
      }
  }
}

