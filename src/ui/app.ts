import { AudioEngine } from '../audio/audio';
import { Renderer, type Pointer } from '../render/renderer';
import { cellAt, px, py, STAGE } from '../render/layout';
import { Bot } from '../sim/bot';
import { BALL_ORDER, ENEMIES, modsFrom, RECIPES } from '../sim/data';
import { FULL_CHARGE, Game } from '../sim/game';
import { endlessLevel, LEVELS, unlockedBalls } from '../sim/levels';
import { COLS, type BallId, type BoonId, type GameEvent, type LevelDef, type RecipeId } from '../sim/types';
import { h, setText } from './dom';
import { Hud, type Target, type Tool } from './hud';
import { pickLang, setLang, T, type Lang } from './i18n';
import { recipeIcon, stackIcon } from './pictures';
import { QualityGuard } from './quality';
import { nearest, remoteKey, type Direction, type RemoteKey } from './remote';
import { loadSave, storeSave } from './save';
import * as screens from './screens';
import { Tutorial } from './tutorial';

const STEP = 1 / 60;
const FLAKE_REACH = 46;

export class App {
  save = loadSave();
  audio = new AudioEngine();
  game: Game | null = null;
  private renderer: Renderer;
  private hud: Hud | null = null;
  private tutorial: Tutorial | null = null;
  private bot: Bot | null = null;
  private level: LevelDef | null = null;
  private tool: Tool = { kind: 'none' };
  private hover: { row: number; col: number } | null = null;
  private mouse = { x: -99, y: -99 };
  private dragging = false;
  private paused = false;
  private speed = 1;
  private acc = 0;
  private last = 0;
  private endIn = 0;
  private scale = 1;
  private overlay: HTMLElement | null = null;
  private overlayId = '';
  private hudLayer = h('div.layer');
  private overlayLayer = h('div.layer.over');
  private tip = h('div.tip', { style: 'display:none' });
  private tipText = h('span');
  private arrow = h('div.arrow', { style: 'display:none' });
  private toastBox = h('div.toast');
  private banner = h('div.banner');
  private toastTimer = 0;
  private quality = new QualityGuard();
  /** Arrow keys are in use: a TV remote or a keyboard. The pointer switches it off. */
  private remote = false;
  private zone: 'field' | 'bar' = 'bar';
  private cursor = { row: 2, col: 0 };
  private aimAt = 0;
  private introEndless = false;

  constructor(private canvas: HTMLCanvasElement, private stage: HTMLElement) {
    this.renderer = new Renderer(canvas);
    this.audio.sfxOn = this.save.sfx;
    this.audio.musicOn = this.save.music;
    setLang(pickLang(this.save.lang, navigator.language));
  }

  start(): void {
    this.tip.append(stackIcon(['roller', 'roller', 'roller'], null, 62, 84, 'happy'), this.tipText);
    this.stage.append(this.hudLayer, this.tip, this.arrow, this.banner, this.toastBox, this.overlayLayer);
    document.getElementById('rotate')!.append(h('div', {}, stackIcon(['roller', 'flake', 'ice'], 'classic', 110, 170, 'worried'), h('p', {}, T.rotate)));
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    window.addEventListener('pointercancel', () => (this.dragging = false));
    this.canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    window.addEventListener('pointerdown', () => this.audio.unlock(), { capture: true });
    window.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.setTool({ kind: 'none' });
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('popstate', () => {
      if (this.back()) this.guardBack();
    });
    for (const type of ['pointerup', 'keyup']) window.addEventListener(type, () => this.guardBack());
    document.addEventListener('visibilitychange', () => {
      this.audio.hidden(document.hidden);
      if (document.hidden) this.pause();
    });
    this.showMenu();
    requestAnimationFrame((t) => {
      this.last = t;
      this.frame(t);
    });
  }

  store(): void {
    storeSave(this.save);
  }

  private resize(): void {
    const w = window.innerWidth;
    const hh = window.innerHeight;
    this.renderer.resize(w, hh, this.quality.level);
    this.scale = Math.min(w / STAGE.w, hh / STAGE.h);
    this.stage.style.transform = `translate(${(w - STAGE.w * this.scale) / 2}px, ${(hh - STAGE.h * this.scale) / 2}px) scale(${this.scale})`;
  }

  private toStage(e: PointerEvent): { x: number; y: number } {
    return {
      x: (e.clientX - (window.innerWidth - STAGE.w * this.scale) / 2) / this.scale,
      y: (e.clientY - (window.innerHeight - STAGE.h * this.scale) / 2) / this.scale,
    };
  }

  // ---------------------------------------------------------------- loop

  private frame(now: number): void {
    if (this.quality.push(now - this.last)) this.resize();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const live = !!this.game && !this.paused && !(this.tutorial?.waiting ?? false);
    if (this.game && live) this.advance(this.game, dt);
    const pointer = this.pointer();
    this.renderer.draw(this.game, pointer, dt, !this.paused);
    if (this.game && this.hud) {
      const aiming = this.remote && this.canAct && this.zone === 'bar';
      this.hud.aim(aiming ? this.target().el : null);
      this.hud.update(this.game, this.tool, this.hover, dt);
      this.updateTip(this.paused ? 0 : dt);
    }
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) this.toastBox.classList.remove('show');
    requestAnimationFrame((t) => this.frame(t));
  }

  private advance(g: Game, dt: number): void {
    this.acc += dt * (this.bot ? 1 : this.speed);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.bot?.tick(STEP);
      g.step(STEP);
      for (const e of g.drain()) this.onEvent(e, g);
      if (this.game !== g || this.paused) return;
    }
    if (this.bot) {
      if (g.status !== 'playing' || g.time > 240) this.startDemo();
      return;
    }
    this.heat(g);
    if (this.endIn > 0 && (this.endIn -= dt) <= 0) this.finish(g);
  }

  /** The more trouble on the field, the more layers the music plays. */
  private heat(g: Game): void {
    let score = 0;
    for (const e of g.enemies) score += (ENEMIES[e.type].points ?? 1) * (e.x < 4 ? 1.6 : 1);
    const goal = Math.min(1, score / 18);
    this.audio.intensity += (goal - this.audio.intensity) * 0.01;
  }

  private pointer(): Pointer | null {
    const g = this.game;
    if (!g || this.bot || this.paused || !this.hover) return null;
    const { row, col } = this.hover;
    const base = { row, col, x: this.mouse.x, y: this.mouse.y };
    if (this.tool.kind === 'ball') return { ...base, tool: 'ball', ball: this.tool.ball, ok: g.canStand(row, col) === 'ok' };
    if (this.tool.kind === 'broom') return { ...base, tool: 'broom', ok: !!g.snowmanAt(row, col) };
    if (this.remote && this.zone === 'field') return { ...base, tool: 'none', ok: true };
    return null;
  }

  // ---------------------------------------------------------------- events

  private onEvent(e: GameEvent, g: Game): void {
    this.renderer.onEvent(e, g, { recipe: (id) => T.recipeInfo[id as RecipeId][0] });
    if (this.bot) return;
    this.tutorial?.onEvent(e);
    const a = this.audio;
    switch (e.type) {
      case 'place': a.sfx('place'); break;
      case 'shoot': a.sfx(e.kind === 'icicle' ? 'icicle' : e.kind === 'roll' || e.kind === 'giant' ? 'throw' : 'lob'); break;
      case 'wind': a.sfx('wind'); break;
      case 'splat': a.sfx('splat'); break;
      case 'hit': if (e.kind === 'icicle' || e.kind === 'giant') a.sfx('splat'); break;
      case 'bite': a.sfx('bite'); break;
      case 'lost': a.sfx('lost'); break;
      case 'removed': a.sfx('broom'); break;
      case 'explode': a.sfx('boom'); break;
      case 'burst': a.sfx('burst'); break;
      case 'whistle': a.sfx('whistle'); break;
      case 'die': a.sfx(e.shattered ? 'shatter' : 'die'); break;
      case 'collect':
        a.sfx('flake');
        setTimeout(() => this.hud?.bump(), 450);
        break;
      case 'snap':
        a.sfx('snap');
        if (e.frozen > 0) this.showBanner(T.frozenCombo(e.frozen), 'cold');
        break;
      case 'snapReady': a.sfx('ready'); break;
      case 'mower': a.sfx('mower'); break;
      case 'gift': a.sfx('gift'); break;
      case 'hazard': a.sfx('warn'); break;
      case 'hazardHit': a.sfx(e.kind === 'fire' ? 'fire' : 'burst'); break;
      case 'recipe': this.onRecipe(e.id); break;
      case 'wave':
        if (e.flag) {
          a.sfx('wave');
          this.showBanner(e.final ? T.finalWave : T.bigWave, 'hot');
        }
        break;
      case 'boss':
        a.sfx('boss');
        a.play('boss');
        this.showBanner(T.enemyInfo[e.enemy][0] + '!', 'hot');
        break;
      case 'boons':
        this.showBoons(e.options);
        break;
      case 'win':
        a.sfx('win');
        this.endIn = 2.6;
        this.setTool({ kind: 'none' });
        break;
      case 'lose':
        a.sfx('lose');
        this.endIn = 1.8;
        this.setTool({ kind: 'none' });
        break;
      default:
    }
  }

  private onRecipe(id: RecipeId): void {
    this.audio.sfx('recipe');
    if (this.save.recipes.includes(id)) return;
    this.save.recipes.push(id);
    this.store();
    const [name, text] = T.recipeInfo[id];
    this.toastBox.replaceChildren(recipeIcon(id, 70, 100), h('div', {}, h('small', {}, `${T.newRecipe} · ${this.save.recipes.length}/${Object.keys(RECIPES).length}`), h('b', {}, name), h('span', {}, text)));
    this.toastBox.classList.add('show');
    this.toastTimer = 5.5;
  }

  private showBanner(text: string, kind: 'hot' | 'cold' | 'plain'): void {
    this.banner.className = `banner ${kind}`;
    setText(this.banner, text);
    void this.banner.offsetWidth;
    this.banner.classList.add('show');
  }

  private updateTip(dt: number): void {
    const tip = this.paused ? null : (this.tutorial?.update(dt, this.tool) ?? null);
    this.tip.style.display = tip ? '' : 'none';
    this.arrow.style.display = tip?.at ? '' : 'none';
    if (!tip) return;
    setText(this.tipText, T.tips[tip.id] ?? '');
    if (tip.at) {
      this.arrow.style.left = `${tip.at.x}px`;
      this.arrow.style.top = `${tip.at.y}px`;
      this.arrow.classList.toggle('up', tip.at.y < 130);
    }
  }

  // ---------------------------------------------------------------- input

  private setTool(tool: Tool): void {
    this.tool = tool;
    document.body.classList.toggle('holding', tool.kind !== 'none');
  }

  private get canAct(): boolean {
    return !!this.game && !this.bot && !this.paused && this.game.status === 'playing';
  }

  private pick(ball: BallId, dragging: boolean): void {
    const g = this.game;
    if (!g || !this.canAct) return;
    if (this.tool.kind === 'ball' && this.tool.ball === ball) return this.setTool({ kind: 'none' });
    this.setTool({ kind: 'ball', ball });
    this.dragging = dragging;
    this.audio.sfx('pick');
  }

  private pickBelt(uid: number, dragging: boolean): void {
    const item = this.game?.belt.find((b) => b.uid === uid);
    if (!item || !this.canAct) return;
    if (this.tool.kind === 'ball' && this.tool.belt === uid) return this.setTool({ kind: 'none' });
    this.setTool({ kind: 'ball', ball: item.type, belt: uid });
    this.dragging = dragging;
    this.audio.sfx('pick');
  }

  private toggleBroom(): void {
    if (!this.canAct) return;
    this.setTool(this.tool.kind === 'broom' ? { kind: 'none' } : { kind: 'broom' });
    this.audio.sfx('pick');
  }

  private snap(): void {
    if (!this.canAct || this.game!.level.noSnap) return;
    if (!this.game!.coldSnap()) this.audio.sfx('deny');
  }

  private use(row: number, col: number, keep: boolean): void {
    const g = this.game;
    if (!g || !this.canAct) return;
    if (this.tool.kind === 'broom') {
      if (g.removeTop(row, col) && !keep) this.setTool({ kind: 'none' });
      return;
    }
    if (this.tool.kind !== 'ball') return;
    const { ball, belt } = this.tool;
    const fits = g.canStand(row, col);
    const index = belt === undefined ? -1 : g.belt.findIndex((b) => b.uid === belt);
    const done = belt === undefined ? g.place(ball, row, col) : g.placeFromBelt(index, row, col);
    if (done) {
      if (!keep || belt !== undefined) this.setTool({ kind: 'none' });
      return;
    }
    this.audio.sfx('deny');
    const why = fits === 'ok' ? g.canPlace(ball, row, col) : fits;
    const text = why === 'puddle' ? T.puddle : why === 'full' ? T.full : why === 'snow' ? T.noSnow : why === 'cooldown' ? T.cooldown : '';
    if (why === 'snow' || why === 'cooldown') this.hud?.deny(ball);
    if (text) this.renderer.fx.text(px(col + 0.5), py(row) - 60, text, '#ffd9d2', 20, 1.3);
  }

  private onDown(e: PointerEvent): void {
    this.setRemote(false);
    this.onMove(e);
    if (e.button !== 0 || !this.canAct) return;
    if (this.tool.kind === 'none') return;
    if (this.hover) this.use(this.hover.row, this.hover.col, e.shiftKey);
    else this.setTool({ kind: 'none' });
  }

  private onUp(e: PointerEvent): void {
    if (!this.dragging) return;
    this.dragging = false;
    this.onMove(e);
    // A card dragged onto the field is placed on release; a plain click leaves it in hand.
    if (this.hover && this.tool.kind === 'ball') this.use(this.hover.row, this.hover.col, false);
  }

  private onMove(e: PointerEvent): void {
    // Browsers repeat the event under a still pointer when the page changes below it.
    if (this.remote && !e.movementX && !e.movementY) return;
    this.setRemote(false);
    this.mouse = this.toStage(e);
    this.hover = cellAt(this.mouse.x, this.mouse.y);
    const g = this.game;
    if (!g || !this.canAct) return;
    for (const f of [...g.flakes])
      if (Math.hypot(px(f.x) - this.mouse.x, py(f.y) - 24 - this.mouse.y) < FLAKE_REACH) g.collect(f.uid);
  }

  private onKey(e: KeyboardEvent): void {
    const remote = remoteKey(e);
    if (e.repeat && !(remote && /up|down|left|right/.test(remote))) return remote ? e.preventDefault() : undefined;
    this.audio.unlock();
    if (remote) {
      if (remote === 'back' && !this.back()) return;
      e.preventDefault();
      return this.onRemote(remote);
    }
    if (e.code === 'KeyP') return this.togglePause();
    if (!this.canAct) return;
    if (e.code === 'Space') {
      e.preventDefault();
      this.snap();
    } else if (e.code === 'KeyQ') this.toggleBroom();
    else if (e.code === 'KeyF') this.cycleSpeed();
    else if (/^Digit[1-9]$/.test(e.code) || /^[1-9]$/.test(e.key)) {
      const i = Number(e.code[5] ?? e.key) - 1;
      const g = this.game!;
      if (g.level.conveyor) {
        const item = g.belt[i];
        if (item) this.pickBelt(item.uid, false);
      } else if (g.level.cards[i]) this.pick(g.level.cards[i]!, false);
    }
  }

  // ---------------------------------------------------------------- TV remote

  private setRemote(on: boolean): void {
    if (on === this.remote) return;
    this.remote = on;
    document.body.classList.toggle('remote', on);
  }

  private onRemote(key: RemoteKey): void {
    if (key === 'back') return;
    if (key === 'pause') return this.togglePause();
    const first = !this.remote;
    this.setRemote(true);
    if (this.overlay) return key === 'speed' || key === 'snap' ? undefined : this.moveFocus(key, first);
    if (!this.canAct) return;
    if (key === 'speed') return this.cycleSpeed();
    if (key === 'snap') return this.snap();
    if (this.zone === 'bar') this.inBar(key);
    else this.onField(key);
    this.hover = this.zone === 'field' ? this.cursor : null;
    this.mouse = { x: px(this.cursor.col + 0.5), y: py(this.cursor.row) - 40 };
  }

  private target(): Target {
    const all = this.hud!.targets(this.game!);
    return all[Math.min(this.aimAt, all.length - 1)]!;
  }

  private inBar(key: Exclude<RemoteKey, 'back' | 'pause'>): void {
    const count = this.hud!.targets(this.game!).length;
    this.aimAt = Math.min(this.aimAt, count - 1);
    if (key === 'left') this.aimAt = (this.aimAt + count - 1) % count;
    if (key === 'right') this.aimAt = (this.aimAt + 1) % count;
    if (key === 'down') this.zone = 'field';
    if (key !== 'ok') return;
    const t = this.target();
    if (t.kind === 'speed') return this.cycleSpeed();
    if (t.kind === 'pause') return this.pause();
    if (t.kind === 'snap') this.snap();
    else {
      this.setTool({ kind: 'none' });
      if (t.kind === 'card') this.pick(t.ball, false);
      else if (t.kind === 'belt') this.pickBelt(t.uid, false);
      else this.toggleBroom();
    }
    this.zone = 'field';
  }

  private onField(key: Exclude<RemoteKey, 'back' | 'pause'>): void {
    const g = this.game!;
    const { rows } = g.level;
    let { row, col } = this.cursor;
    if (key === 'ok') {
      if (this.tool.kind === 'none') this.zone = 'bar';
      else this.use(row, col, false);
      return;
    }
    if (key === 'left') col = Math.max(0, col - 1);
    if (key === 'right') col = Math.min(COLS - 1, col + 1);
    if (key === 'up') {
      if (row === Math.min(...rows)) this.zone = 'bar';
      else row--;
    }
    if (key === 'down') {
      if (row < Math.max(...rows)) row++;
      else if (g.charge >= FULL_CHARGE) {
        this.aimAt = this.hud!.targets(g).findIndex((t) => t.kind === 'snap');
        this.zone = 'bar';
      }
    }
    this.cursor = { row, col };
  }

  private buttons(): HTMLElement[] {
    return [...this.overlayLayer.querySelectorAll<HTMLElement>('button')].filter((b) => b.offsetParent);
  }

  private focusDefault(): void {
    const el = this.overlayLayer.querySelector<HTMLElement>('.node.next, .btn.big') ?? this.buttons()[0];
    el?.focus();
  }

  private moveFocus(key: Direction | 'ok', first: boolean): void {
    const all = this.buttons();
    const now = all.find((b) => b === document.activeElement);
    if (!now || (first && key !== 'ok')) return this.focusDefault();
    if (key === 'ok') return now.click();
    const body = this.overlay!.querySelector<HTMLElement>('.body');
    const scroll = body && !body.contains(now) && (key === 'up' ? body.scrollTop > 0 : key === 'down');
    const next = all[nearest(now.getBoundingClientRect(), all.map((b) => b.getBoundingClientRect()), key)];
    if (next && !(scroll && key === 'up')) {
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    } else if (scroll) body.scrollBy({ top: key === 'down' ? 276 : -276, behavior: 'smooth' });
  }

  /** One step back, as the Back button means it. False when only leaving the game is left. */
  private back(): boolean {
    switch (this.overlayId) {
      case 'menu': return false;
      case 'map': case 'album': case 'workshop': this.showMenu(); return true;
      case 'intro': if (this.introEndless) this.showMenu(); else this.showMap(); return true;
      case 'pause': this.resume(); return true;
      case 'end': if (this.level?.endless) this.showMenu(); else this.showMap(); return true;
      case 'boons': return true;
      default:
    }
    if (this.tool.kind !== 'none') this.setTool({ kind: 'none' });
    else if (this.remote && this.zone === 'bar') this.zone = 'field';
    else this.pause();
    return true;
  }

  /** Android sends Back as a step in the history, so there must be a step to take. */
  private guardBack(): void {
    if (this.overlayId === 'menu' || history.state === 'guard') return;
    history.pushState('guard', '');
  }

  private cycleSpeed(): void {
    this.speed = (this.speed % 3) + 1;
    this.hud?.setSpeed(this.speed);
    this.audio.sfx('click');
  }

  // ---------------------------------------------------------------- flow

  private open(id: string, el: HTMLElement): void {
    const same = id === this.overlayId ? this.buttons().indexOf(document.activeElement as HTMLElement) : -1;
    this.overlayId = id;
    this.overlay = el;
    this.overlayLayer.replaceChildren(el);
    document.body.dataset.screen = id;
    if (!this.remote) return;
    if (same >= 0) this.buttons()[same]?.focus();
    else this.focusDefault();
  }

  private close(): void {
    this.overlay = null;
    this.overlayId = '';
    this.overlayLayer.replaceChildren();
    document.body.dataset.screen = 'play';
  }

  private clearHud(): void {
    this.hud = null;
    this.tutorial = null;
    this.hudLayer.replaceChildren();
    this.tip.style.display = 'none';
    this.arrow.style.display = 'none';
    this.toastBox.classList.remove('show');
    this.banner.className = 'banner';
    this.setTool({ kind: 'none' });
  }

  /** A bot plays behind the menus. */
  private startDemo(): void {
    const world = (Math.min(2, Math.floor(this.save.done / 5)) + 1) as 1 | 2 | 3;
    const demo: LevelDef = { ...endlessLevel(BALL_ORDER, Math.floor(Math.random() * 1e6)), world, startSnow: 1200, firstWave: 4, waveEvery: 12 };
    this.renderer.reset();
    this.game = new Game(demo);
    this.bot = new Bot(this.game, 0.5, 0);
    this.paused = false;
    this.acc = 0;
    for (let i = 0; i < 60 * 25; i++) {
      this.bot.tick(STEP);
      this.game.step(STEP);
    }
    this.game.drain();
  }

  showMenu(): void {
    if (!this.bot) {
      this.clearHud();
      this.startDemo();
    }
    this.audio.play('menu');
    this.open('menu', screens.menu(this));
  }

  showMap(): void {
    if (!this.bot) {
      this.clearHud();
      this.startDemo();
    }
    this.audio.play('menu');
    this.open('map', screens.map(this));
  }

  showAlbum(): void {
    this.open('album', screens.album(this));
  }

  showWorkshop(): void {
    this.open('workshop', screens.workshop(this));
  }

  /** Level card with the new ball and the new enemy, then the fight. */
  showIntro(level: LevelDef): void {
    this.introEndless = !!level.endless;
    this.open('intro', screens.intro(this, level));
  }

  playEndless(): void {
    this.showIntro(endlessLevel(unlockedBalls(this.save.done), Math.floor(Math.random() * 1e9)));
  }

  play(level: LevelDef): void {
    this.bot = null;
    this.clearHud();
    this.renderer.reset();
    this.level = level;
    const g = new Game(level, modsFrom(this.save.upgrades));
    g.autoCollect = this.save.autoCollect;
    this.game = g;
    this.paused = false;
    this.acc = 0;
    this.endIn = 0;
    this.zone = 'bar';
    this.aimAt = 0;
    this.cursor = { row: level.rows[Math.floor(level.rows.length / 2)]!, col: 0 };
    this.hover = null;
    this.audio.intensity = 0;
    this.audio.play(level.world === 1 ? 'yard' : level.world === 2 ? 'night' : 'thaw');
    this.hud = new Hud(
      g,
      {
        pick: (ball, e) => {
          if (e.button === 0) this.pick(ball, true);
        },
        pickBelt: (uid, e) => {
          if (e.button === 0) this.pickBelt(uid, true);
        },
        broom: () => this.toggleBroom(),
        snap: () => this.snap(),
        pause: () => this.togglePause(),
        speed: () => this.cycleSpeed(),
      },
      () => this.save.recipes,
    );
    this.hud.setSpeed(this.speed);
    this.hudLayer.replaceChildren(this.hud.root);
    this.tutorial = new Tutorial(g, this.hud);
    this.tip.classList.toggle('slim', level.rows.includes(4));
    this.close();
    this.showBanner(level.endless ? T.endless : `${T.level} ${level.id}`, 'plain');
  }

  retry(): void {
    if (!this.level) return;
    if (this.level.endless) this.play({ ...this.level, seed: Math.floor(Math.random() * 1e9) });
    else this.play(this.level);
  }

  private togglePause(): void {
    if (this.overlayId === 'pause') this.resume();
    else this.pause();
  }

  pause(): void {
    if (!this.game || this.bot || this.overlay || this.game.status !== 'playing') return;
    this.paused = true;
    this.audio.pause(true);
    this.setTool({ kind: 'none' });
    this.open('pause', screens.pause(this));
  }

  resume(): void {
    this.paused = false;
    this.audio.pause(false);
    this.close();
  }

  private showBoons(options: BoonId[]): void {
    this.setTool({ kind: 'none' });
    this.paused = true;
    this.audio.sfx('gift');
    this.recordEndless();
    this.open(
      'boons',
      screens.boons(options, (id) => {
        this.game?.chooseBoon(id);
        this.audio.sfx('star');
        this.resume();
      }),
    );
  }

  private recordEndless(): boolean {
    const wave = this.game!.waveIndex + 1;
    if (wave <= this.save.endlessBest) return false;
    this.save.endlessBest = wave;
    this.store();
    return true;
  }

  private finish(g: Game): void {
    const level = this.level!;
    this.paused = true;
    if (level.endless) {
      const before = this.save.endlessBest;
      this.recordEndless();
      return this.open('end', screens.endlessOver(this, g, g.waveIndex + 1 > before));
    }
    if (g.status === 'lost') return this.open('end', screens.lose(this));
    const stars = g.stars();
    const first = this.save.done === level.index;
    this.save.done = Math.max(this.save.done, level.index + 1);
    this.save.stars[level.id] = Math.max(this.save.stars[level.id] ?? 0, stars);
    this.store();
    this.open('end', screens.win(this, g, level, stars, first));
    for (let i = 0; i < stars; i++) setTimeout(() => this.audio.sfx('star'), 500 + i * 350);
  }

  nextLevel(): void {
    const next = LEVELS[this.level!.index + 1];
    if (next) this.showIntro(next);
    else this.showMap();
  }

  setLang(next: Lang): void {
    this.save.lang = next;
    this.store();
    setLang(next);
    document.querySelector('#rotate p')!.textContent = T.rotate;
    this.showMenu();
  }

  setOption(kind: 'sfx' | 'music' | 'autoCollect', on: boolean): void {
    this.save[kind] = on;
    if (this.game && !this.bot) this.game.autoCollect = this.save.autoCollect;
    this.audio.sfxOn = this.save.sfx;
    this.audio.musicOn = this.save.music;
    this.audio.apply();
    this.store();
  }
}

