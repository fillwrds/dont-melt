import { BALL_ORDER, ENEMY_ORDER, RECIPE_ORDER, RECIPES, UPGRADES } from '../sim/data';
import type { Game } from '../sim/game';
import { ENDLESS_AFTER, LEVELS, unlockedBalls } from '../sim/levels';
import type { BoonId, LevelDef } from '../sim/types';
import { canInstall, install, onInstallChange } from '../pwa';
import type { App } from './app';
import { h } from './dom';
import { LANG_NAMES, lang, T, type Lang } from './i18n';
import { ballIcon, enemyIcon, lockIcon, recipeIcon, stackIcon, starIcon } from './pictures';
import { freshSave, totalStars } from './save';

const button = (app: App, text: string, go: () => void, cls = '') =>
  h(`button.btn${cls}`, { onclick: () => { app.audio.sfx('click'); go(); } }, text);

const starRow = (n: number, size: number) => h('div.stars', {}, ...[1, 2, 3].map((i) => starIcon(size, i <= n)));

const freeStars = (app: App) =>
  totalStars(app.save) - UPGRADES.filter((u) => app.save.upgrades.includes(u.id)).reduce((a, u) => a + u.cost, 0);

const header = (app: App, title: string, extra: HTMLElement | null, back: () => void) =>
  h('header', {}, button(app, `← ${T.back}`, back, '.small'), h('h2', {}, title), extra ?? h('span'));

const starCount = (n: number) => h('div.count', {}, starIcon(26, true), h('b', {}, String(n)));

const toggles = (app: App) => {
  const make = (kind: 'sfx' | 'music' | 'autoCollect', label: string) => {
    const el = h('button.toggle', { onclick: () => { app.setOption(kind, !app.save[kind]); app.audio.sfx('click'); paint(); } }, label);
    const paint = () => el.classList.toggle('on', app.save[kind]);
    paint();
    return el;
  };
  return h('div.toggles', {}, make('sfx', T.sound), make('music', T.music), make('autoCollect', T.autoCollect));
};

// ------------------------------------------------------------------ menus

export function menu(app: App): HTMLElement {
  const endlessOpen = app.save.done >= ENDLESS_AFTER;
  const next = LEVELS[Math.min(app.save.done, LEVELS.length - 1)]!;
  const fresh = app.save.done === 0;
  const installButton = button(app, T.install, () => void install(), '.install');
  const refresh = () => installButton.toggleAttribute('hidden', !canInstall());
  onInstallChange(refresh);
  refresh();
  return h(
    'div.screen.menu',
    {},
    h('div.brand', {}, h('h1', { 'data-text': T.title }, T.title), h('p', {}, T.subtitle)),
    h('div.heroes', {}, recipeIcon('avalanche', 120, 178), recipeIcon('classic', 140, 208), recipeIcon('salute', 120, 178)),
    h(
      'div.buttons',
      {},
      button(app, fresh ? T.play : `${T.play} · ${next.id}`, () => app.showIntro(next), '.big'),
      fresh ? null : button(app, T.map, () => app.showMap()),
      h(
        `button.btn.night${endlessOpen ? '' : '.locked'}`,
        { onclick: () => { app.audio.sfx(endlessOpen ? 'click' : 'deny'); if (endlessOpen) app.playEndless(); } },
        T.endless,
        h('small', {}, endlessOpen ? T.endlessBest(app.save.endlessBest) : T.endlessLocked),
      ),
      h('div.pair', {}, button(app, T.album, () => app.showAlbum()), button(app, T.workshop, () => app.showWorkshop())),
    ),
    h(
      'div.corner',
      {},
      installButton,
      toggles(app),
      h('div.toggles', {}, ...(['be', 'uk', 'en'] as Lang[]).map((id) => h(`button.toggle${id === lang ? '.on' : ''}`, { lang: id, onclick: () => app.setLang(id) }, LANG_NAMES[id]))),
    ),
  );
}

export function map(app: App): HTMLElement {
  const worlds = [0, 1, 2].map((w) =>
    h(
      `section.world.w${w + 1}`,
      {},
      h('h3', {}, T.worlds[w]!),
      h(
        'div.path',
        {},
        ...LEVELS.slice(w * 5, w * 5 + 5).map((l) => {
          const open = l.index <= app.save.done;
          const face = !open ? lockIcon(44) : l.boss ? enemyIcon(l.boss, 76, 84) : l.newEnemy ? enemyIcon(l.newEnemy, 76, 76) : ballIcon(l.cards[l.index % l.cards.length]!, 76);
          return h(
            `button.node${open ? '' : '.locked'}${l.index === app.save.done ? '.next' : ''}${l.boss ? '.boss' : ''}`,
            { onclick: () => { app.audio.sfx(open ? 'click' : 'deny'); if (open) app.showIntro(l); } },
            face,
            h('b', {}, l.id),
            starRow(app.save.stars[l.id] ?? 0, 24),
          );
        }),
      ),
    ),
  );
  return h('div.screen.sheet', {}, header(app, T.map, starCount(totalStars(app.save)), () => app.showMenu()), h('div.worlds', {}, ...worlds));
}

export function album(app: App): HTMLElement {
  const known = app.save.recipes;
  const have = unlockedBalls(app.save.done);
  const body = h('div.body');
  const show = (tab: 'recipes' | 'balls' | 'enemies') => {
    for (const b of tabs.children) b.classList.toggle('on', (b as HTMLElement).dataset.tab === tab);
    body.scrollTop = 0;
    if (tab === 'recipes')
      body.replaceChildren(
        ...RECIPE_ORDER.map((id) => {
          const found = known.includes(id);
          const can = RECIPES[id].every((b) => have.includes(b));
          const [name, text] = T.recipeInfo[id];
          const art = recipeIcon(id, 74, 110);
          if (!found) art.classList.add('shadow');
          return h(
            `div.entry${found ? '' : '.dim'}`,
            {},
            art,
            h(
              'div',
              {},
              h('b', {}, found ? name : '???'),
              h('p', {}, found ? text : can ? T.recipeHint : T.unknown),
              h('div.mix', {}, ...RECIPES[id].map((b) => (found || can ? ballIcon(b, 34) : h('i.unknown', {}, '?')))),
            ),
          );
        }),
      );
    else if (tab === 'balls')
      body.replaceChildren(
        ...BALL_ORDER.map((id) => {
          const open = have.includes(id);
          const art = ballIcon(id, 84);
          if (!open) art.classList.add('shadow');
          return h(`div.entry${open ? '' : '.dim'}`, {}, art, h('div', {}, h('b', {}, open ? T.ballInfo[id][0] : '???'), h('p', {}, open ? T.ballInfo[id][1] : T.unknown)));
        }),
      );
    else
      body.replaceChildren(
        ...ENEMY_ORDER.map((id) => {
          const first = LEVELS.find((l) => l.newEnemy === id);
          const open = !first || first.index <= app.save.done;
          const art = enemyIcon(id, 88, 96);
          if (!open) art.classList.add('shadow');
          return h(`div.entry${open ? '' : '.dim'}`, {}, art, h('div', {}, h('b', {}, open ? T.enemyInfo[id][0] : '???'), h('p', {}, open ? T.enemyInfo[id][1] : `${T.level} ${first.id}`)));
        }),
      );
  };
  const tabs = h(
    'div.tabs',
    {},
    ...(['recipes', 'balls', 'enemies'] as const).map((t) => h('button.toggle', { 'data-tab': t, onclick: () => { app.audio.sfx('click'); show(t); } }, T[t])),
  );
  show('recipes');
  const count = h('div.count', {}, h('b', {}, `${known.length}/${RECIPE_ORDER.length}`));
  return h('div.screen.sheet', {}, header(app, T.album, count, () => app.showMenu()), tabs, body);
}

export function workshop(app: App): HTMLElement {
  const free = freeStars(app);
  const items = UPGRADES.map((u) => {
    const mine = app.save.upgrades.includes(u.id);
    const [name, text] = T.upgradeInfo[u.id];
    const buy = () => {
      if (mine || freeStars(app) < u.cost) return app.audio.sfx('deny');
      app.save.upgrades.push(u.id);
      app.store();
      app.audio.sfx('recipe');
      app.showWorkshop();
    };
    return h(
      `div.entry.upgrade${mine ? '.mine' : ''}`,
      {},
      h('div', {}, h('b', {}, name), h('p', {}, text)),
      mine ? h('span.owned', {}, `✓ ${T.bought}`) : h(`button.btn.price${free >= u.cost ? '' : '.locked'}`, { onclick: buy }, starIcon(22, true), String(u.cost)),
    );
  });
  let armed = false;
  const reset = h('button.toggle', {
    onclick: () => {
      if (!armed) {
        armed = true;
        reset.textContent = T.resetAsk;
        return;
      }
      app.save = { ...freshSave(), lang: app.save.lang, autoCollect: app.save.autoCollect, sfx: app.save.sfx, music: app.save.music };
      app.store();
      app.showMenu();
    },
  }, T.reset);
  return h(
    'div.screen.sheet',
    {},
    header(app, T.workshop, h('div.count', {}, starIcon(26, true), h('b', {}, T.starsLeft(free))), () => app.showMenu()),
    h('div.body', {}, ...items),
    h('footer', {}, reset),
  );
}

// ------------------------------------------------------------------ around a level

export function intro(app: App, level: LevelDef): HTMLElement {
  const newBall = level.index > 0 && level.index < 100 ? LEVELS[level.index - 1]!.unlock : undefined;
  const cards: HTMLElement[] = [];
  if (newBall) cards.push(h('div.news.good', {}, h('small', {}, T.newBall), ballIcon(newBall, 120, 'happy'), h('b', {}, T.ballInfo[newBall][0]), h('p', {}, T.ballInfo[newBall][1])));
  if (level.newEnemy) {
    const [name, text] = T.enemyInfo[level.newEnemy];
    cards.push(h('div.news.bad', {}, h('small', {}, level.boss ? T.boss : T.newEnemy), enemyIcon(level.newEnemy, 140, 120), h('b', {}, name), h('p', {}, text)));
  }
  if (level.conveyor) cards.push(h('div.news.good', {}, h('small', {}, T.conveyor), ballIcon('mandarin', 120, 'fierce'), h('p', {}, T.conveyorText)));
  if (level.endless) cards.push(h('div.news.good', {}, h('small', {}, T.endlessBest(app.save.endlessBest)), recipeIcon('ded', 100, 140), h('p', {}, T.endlessText)));
  if (!cards.length) cards.push(h('div.news.good', {}, recipeIcon('frost', 100, 140), h('p', {}, T.loseText[level.index % T.loseText.length]!)));
  return h(
    'div.screen.panel.intro',
    {},
    h('h2', {}, level.endless ? T.endless : `${T.level} ${level.id}`),
    level.endless ? null : h('p.where', {}, T.worlds[level.world - 1]!),
    h('div.cards', {}, ...cards),
    h('div.row', {}, button(app, T.back, () => (level.endless ? app.showMenu() : app.showMap())), button(app, T.fight, () => app.play(level), '.big')),
  );
}

export function pause(app: App): HTMLElement {
  return h(
    'div.screen.panel',
    {},
    h('h2', {}, T.pause),
    toggles(app),
    h('div.column', {}, button(app, T.resume, () => app.resume(), '.big'), button(app, T.retry, () => app.retry()), button(app, T.map, () => app.showMap()), button(app, T.menu, () => app.showMenu())),
  );
}

export function win(app: App, g: Game, level: LevelDef, stars: number, first: boolean): HTMLElement {
  const last = level.index === LEVELS.length - 1;
  const checks = [true, g.mowersUsed === 0, g.ballsLost <= 6];
  return h(
    'div.screen.panel.win',
    {},
    h('h2', {}, last ? T.winLast : T.win),
    h('div.stars.pop', {}, ...[1, 2, 3].map((i) => starIcon(84, i <= stars))),
    h('ul', {}, ...T.starRules.map((r, i) => h(`li${checks[i] ? '.ok' : ''}`, {}, `${checks[i] ? '✓' : '·'} ${r}`))),
    last ? h('p.where', {}, T.winLastText) : null,
    first && level.index === ENDLESS_AFTER - 1 ? h('p.gift', {}, `★ ${T.endless}`) : null,
    first && level.unlock ? h('div.unlock', {}, ballIcon(level.unlock, 74, 'happy'), h('div', {}, h('small', {}, T.newBall), h('b', {}, T.ballInfo[level.unlock][0]))) : null,
    h('div.row', {}, button(app, T.map, () => app.showMap()), button(app, T.retry, () => app.retry()), last ? null : button(app, T.next, () => app.nextLevel(), '.big')),
  );
}

export function lose(app: App): HTMLElement {
  const tip = T.loseText[Math.floor(Math.random() * T.loseText.length)]!;
  return h(
    'div.screen.panel.lose',
    {},
    h('h2', {}, T.lose),
    stackIcon(['roller', 'flake', 'ice'], 'classic', 110, 160, 'worried'),
    h('p.where', {}, tip),
    h('div.row', {}, button(app, T.map, () => app.showMap()), button(app, T.retry, () => app.retry(), '.big')),
  );
}

export function endlessOver(app: App, g: Game, record: boolean): HTMLElement {
  return h(
    'div.screen.panel.lose',
    {},
    h('h2', {}, T.endlessOver(g.waveIndex + 1)),
    record ? h('p.gift', {}, `★ ${T.record}`) : h('p.where', {}, T.endlessBest(app.save.endlessBest)),
    recipeIcon('ded', 120, 170),
    h('div.row', {}, button(app, T.menu, () => app.showMenu()), button(app, T.retry, () => app.retry(), '.big')),
  );
}

export function boons(options: BoonId[], choose: (id: BoonId) => void): HTMLElement {
  return h(
    'div.screen.panel.boons',
    {},
    h('h2', {}, T.chooseBoon),
    h('p.where', {}, T.chooseBoonText),
    h(
      'div.cards',
      {},
      ...options.map((id, i) =>
        h(`button.present.p${i}`, { onclick: () => choose(id) }, h('i.lid'), h('b', {}, T.boonInfo[id][0]), h('p', {}, T.boonInfo[id][1])),
      ),
    ),
  );
}
