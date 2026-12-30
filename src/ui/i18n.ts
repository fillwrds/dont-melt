import type { UpgradeId } from '../sim/data';
import type { BallId, BoonId, EnemyId, RecipeId } from '../sim/types';

type Named = [name: string, text: string];

interface Dict {
  title: string;
  subtitle: string;
  play: string;
  resume: string;
  endless: string;
  endlessLocked: string;
  endlessBest: (n: number) => string;
  album: string;
  workshop: string;
  map: string;
  back: string;
  menu: string;
  retry: string;
  next: string;
  fight: string;
  pause: string;
  level: string;
  worlds: [string, string, string];
  newEnemy: string;
  newBall: string;
  boss: string;
  conveyor: string;
  conveyorText: string;
  endlessText: string;
  win: string;
  winLast: string;
  winLastText: string;
  lose: string;
  loseText: string[];
  endlessOver: (n: number) => string;
  record: string;
  starRules: [string, string, string];
  wave: (n: number, total: number) => string;
  waveEndless: (n: number) => string;
  bigWave: string;
  finalWave: string;
  ready: string;
  snap: string;
  snapHint: string;
  broom: string;
  speed: string;
  sound: string;
  music: string;
  newRecipe: string;
  recipes: string;
  balls: string;
  enemies: string;
  unknown: string;
  recipeHint: string;
  buy: string;
  bought: string;
  starsLeft: (n: number) => string;
  chooseBoon: string;
  chooseBoonText: string;
  rotate: string;
  puddle: string;
  full: string;
  noSnow: string;
  cooldown: string;
  hot: string;
  frozenCombo: (n: number) => string;
  resetAsk: string;
  reset: string;
  tips: Record<string, string>;
  ballInfo: Record<BallId, Named>;
  enemyInfo: Record<EnemyId, Named>;
  recipeInfo: Record<RecipeId, Named>;
  upgradeInfo: Record<UpgradeId, Named>;
  boonInfo: Record<BoonId, Named>;
}

const ru: Dict = {
  title: 'Не растай!',
  subtitle: 'Новый год. Оттепель идёт к ёлке. Лепи снеговиков!',
  play: 'Играть',
  resume: 'Продолжить',
  endless: 'Полярная ночь',
  endlessLocked: 'Откроется после уровня 1-5',
  endlessBest: (n) => (n ? `Рекорд: волна ${n}` : 'Бесконечные волны и подарки'),
  album: 'Альбом',
  workshop: 'Мастерская',
  map: 'Карта',
  back: 'Назад',
  menu: 'В меню',
  retry: 'Ещё раз',
  next: 'Дальше',
  fight: 'В бой!',
  pause: 'Пауза',
  level: 'Уровень',
  worlds: ['Двор', 'Деревня ночью', 'Большая оттепель'],
  newEnemy: 'Новый враг',
  newBall: 'Новый шар',
  boss: 'Босс',
  conveyor: 'Конвейер',
  conveyorText: 'Снег копить не нужно: шары приезжают сами. Ставь всё, что приехало!',
  endlessText: 'Волны не кончатся. После каждой третьей выбираешь подарок. Сколько продержишься?',
  win: 'Снеговики устояли!',
  winLast: 'Зима спасена!',
  winLastText: 'Печка остыла, ёлка горит огнями, а снеговики танцуют. С Новым годом! Теперь собери все рецепты и проверь себя в Полярной ночи.',
  lose: 'Ёлка промокла…',
  loseText: [
    'Ставь снежки у самого дома: за длинный путь ком вырастает почти втрое.',
    'Льдышка внизу бережёт всех, кто стоит на ней: плавят всегда нижний шар.',
    'Не жми Мороз сразу. Чем больше врагов в лужах, тем сильнее удар.',
    'Три снежинки в ранние секунды окупаются быстрее, чем кажется.',
    'Полный снеговик из трёх шаров работает быстрее. А рецепт ещё лучше.',
    'Хлопушку можно поставить прямо перед толпой: она взорвётся, как только её тронут.',
  ],
  endlessOver: (n) => `Ты продержался до волны ${n}`,
  record: 'Новый рекорд!',
  starRules: ['Победа', 'Ни один сторожевой ком не потрачен', 'Растаяло не больше 6 шаров'],
  wave: (n, total) => `Волна ${n} из ${total}`,
  waveEndless: (n) => `Волна ${n}`,
  bigWave: 'Волна жара!',
  finalWave: 'Большая оттепель!',
  ready: 'Готовь снежки!',
  snap: 'Мороз',
  snapHint: 'Пробел',
  broom: 'Метла: убрать верхний шар',
  speed: 'Скорость',
  sound: 'Звуки',
  music: 'Музыка',
  newRecipe: 'Новый рецепт',
  recipes: 'Рецепты',
  balls: 'Шары',
  enemies: 'Горячие',
  unknown: 'Не собран',
  recipeHint: 'Сложи эти три шара в любом порядке',
  buy: 'Взять',
  bought: 'Есть',
  starsLeft: (n) => `Свободных звёзд: ${n}`,
  chooseBoon: 'Подарок под ёлкой',
  chooseBoonText: 'Выбери один. Он останется до конца ночи.',
  rotate: 'Поверни телефон: снеговикам нужно место',
  puddle: 'Здесь лужа: подожди, пока замёрзнет',
  full: 'Снеговик уже полный',
  noSnow: 'Не хватает снега',
  cooldown: 'Ещё не слеплен',
  hot: 'горячо',
  frozenCombo: (n) => `Заморожено: ${n}!`,
  resetAsk: 'Точно стереть весь прогресс?',
  reset: 'Начать с нуля',
  tips: {
    pick: 'Привет! Я Снежок. К ёлке ползут горячие вещи. Возьми карточку со снежным шаром!',
    place: 'Поставь его слева. Чем дальше катится ком по снегу, тем он больше и злее!',
    flakes: 'Снежинки это деньги. Просто проведи по ним.',
    stack: 'А теперь фокус: поставь второй шар прямо НА снеговика!',
    stacked: 'Вот так! Каждый шар работает сам. В снеговика влезает три.',
    economy: 'Новый шар приносит снег. Поставь пару снежинок сзади, у самой ёлки.',
    order: 'Враги плавят НИЖНИЙ шар первым, остальные падают вниз. Порядок важен!',
    ice: 'Льдышка крепкая. Ставь её вниз: она прикроет тех, кто сверху.',
    recipe: 'Секрет: сложи снежок, снежинку и льдышку в одного снеговика. Будет рецепт!',
    puddles: 'Враги топят снег. На луже нельзя лепить, и комья на ней тают.',
    snap: 'Градусник полон! Жми Мороз, когда враги стоят в лужах: они замёрзнут насмерть.',
    cracker: 'Хлопушка взрывается, когда её тронут. Ставь её прямо под нос толпе.',
    lantern: 'Фонарик летит высоко. Его достанет мандаринка или любой стрелок на ТРЕТЬЕМ этаже.',
    dryer: 'Фен сдувает комья. Сосулькам и мандаринам ветер не страшен.',
    coal: 'Уголёк разгоняет весь снеговик, но понемногу его топит. Мороз лечит!',
    fire: 'Печка дышит огнём по линии. Огонь остановит только снеговик с льдышкой!',
  },
  ballInfo: {
    roller: ['Снежок', 'Катит ком по снегу. Ком растёт на бегу, а после победы катится дальше.'],
    flake: ['Снежинка', 'Приносит снег. Без неё ничего не построить.'],
    ice: ['Льдышка', 'Очень крепкая. Внизу снеговика бережёт остальных. Останавливает огонь печки.'],
    icicle: ['Сосулька', 'Пробивает всю линию насквозь и не замечает брони.'],
    cracker: ['Хлопушка', 'Взрывается, когда её растопят. Лучше ставить под нос толпе.'],
    mandarin: ['Мандаринка', 'Кидает мандарины навесом: брызги бьют по соседям и сбивают фонарики.'],
    blizzard: ['Вьюга', 'Дует на три клетки: замедляет, сдувает фонарики, гасит спички и сушит лужи.'],
    coal: ['Уголёк', 'Весь снеговик работает в полтора раза быстрее, но понемногу тает.'],
  },
  enemyInfo: {
    candle: ['Свечка', 'Простая и упрямая. Идёт и плавит всё на пути.'],
    match: ['Спичка', 'Бежит со всех ног и вспыхивает: достаётся каждому шару снеговика.'],
    kettle: ['Чайник', 'Много здоровья. На половине закипает и ускоряется вдвое!'],
    toaster: ['Тостер', 'Стреляет тостами издалека, целит в верхний шар.'],
    lantern: ['Фонарик', 'Летит над снеговиками. Достают мандаринки и третий этаж.'],
    dryer: ['Фен', 'Горячий ветер тормозит и сушит снежные комья перед ним.'],
    iron: ['Утюг', 'Броня режет слабые удары. Нужны большие комья, сосульки или хлопушка.'],
    heater: ['Батарея', 'Греет всё вокруг: топит снег и соседние линии.'],
    samovar: ['Самовар', 'Льёт кипяток по отметкам, зовёт подмогу и ходит между линиями.'],
    stove: ['Русская печь', 'Дышит огнём вдоль линии. Огонь останавливает только льдышка!'],
  },
  recipeInfo: {
    classic: ['Классика', 'Работает на четверть быстрее и сам себя чинит.'],
    avalanche: ['Лавина', 'Каждый пятый ком гигантский: сминает всю линию и толкает назад.'],
    queen: ['Снежная королева', 'Снежинки на 60% богаче и собираются сами.'],
    fortress: ['Крепость', 'Кто её кусает, тот стынет и получает урон.'],
    porcupine: ['Дикобраз', 'Сосульки летят сразу по трём линиям.'],
    matryoshka: ['Матрёшка', 'Каждый растаявший шар взрывается.'],
    salute: ['Салют', 'Каждый четвёртый мандарин это фейерверк с тройным уроном.'],
    ded: ['Дед Мороз', 'Дарит по очереди: снег, лечение линии, заморозку линии.'],
    frost: ['Морозко', 'Раз в шесть секунд замораживает ближайшего врага.'],
    stoker: ['Кочегар', 'Уголёк его не топит, а комья сразу большие.'],
    walrus: ['Морж', 'Не тает от уголька и лечит всех соседей.'],
    sniper: ['Меткий стрелок', 'Двойной урон по замедленным и замёрзшим. Не тает.'],
  },
  upgradeInfo: {
    pantry: ['Погреб', '+50 снега на старте'],
    broom: ['Новая метла', 'Возвращает 80% цены шара'],
    mittens: ['Тёплые варежки', 'Шары лепятся на 18% быстрее'],
    thermometer: ['Старый градусник', 'Мороз копится на 25% быстрее'],
    scarf: ['Бабушкин шарф', '+20% здоровья всем шарам'],
    sled: ['Накатанная горка', 'Комья растут на 30% быстрее'],
    spare: ['Запасной ком', 'Один сторожевой ком вернётся на место'],
  },
  boonInfo: {
    growth: ['Липкий снег', 'Комья растут на 35% быстрее'],
    speed: ['Горячий азарт', 'Все шары работают на 12% быстрее'],
    hp: ['Крепкий мороз', '+25% здоровья шарам'],
    snow: ['Снегопад', '+20% снега со снежинок'],
    snap: ['Ртуть вниз', 'Мороз копится на 30% быстрее'],
    freeze: ['Вечная мерзлота', 'Заморозка держится на 35% дольше'],
    cooldown: ['Ловкие руки', 'Шары лепятся на 20% быстрее'],
    icicle: ['Острые сосульки', '+35% урона сосулек'],
    cracker: ['Двойной порох', '+50% урона взрывов'],
    mandarin: ['Ящик мандаринов', '+35% урона мандаринок'],
    thaw: ['Крепкий наст', 'Снег тает на 30% медленнее'],
    mower: ['Новый сторож', 'Возвращает один потраченный ком'],
  },
};

const en: Dict = {
  title: "Don't Melt!",
  subtitle: "New Year's Eve. The thaw is coming for the tree. Stack your snowmen!",
  play: 'Play',
  resume: 'Resume',
  endless: 'Polar Night',
  endlessLocked: 'Opens after level 1-5',
  endlessBest: (n) => (n ? `Best: wave ${n}` : 'Endless waves and gifts'),
  album: 'Album',
  workshop: 'Workshop',
  map: 'Map',
  back: 'Back',
  menu: 'Menu',
  retry: 'Try again',
  next: 'Next',
  fight: 'Fight!',
  pause: 'Pause',
  level: 'Level',
  worlds: ['The Yard', 'Village at Night', 'The Big Thaw'],
  newEnemy: 'New enemy',
  newBall: 'New ball',
  boss: 'Boss',
  conveyor: 'Conveyor',
  conveyorText: 'No need to save snow: balls arrive on the belt. Use everything you get!',
  endlessText: 'The waves never end. After every third one you choose a gift. How long can you hold?',
  win: 'The snowmen held!',
  winLast: 'Winter is saved!',
  winLastText: 'The stove is cold, the tree is bright and the snowmen dance. Happy New Year! Now find every recipe and try the Polar Night.',
  lose: 'The tree got wet…',
  loseText: [
    'Put rollers close to the house: on a long way a snowball grows almost three times.',
    'Ice at the bottom protects the balls above: enemies always melt the lowest one.',
    'Do not use Cold Snap at once. More enemies in puddles make it stronger.',
    'Three flakes in the first seconds pay back faster than you think.',
    'A full snowman of three balls works faster. A recipe is even better.',
    'Put a cracker right in front of a crowd: it blows up when somebody touches it.',
  ],
  endlessOver: (n) => `You held until wave ${n}`,
  record: 'New record!',
  starRules: ['Victory', 'No guard snowball used', 'No more than 6 balls melted'],
  wave: (n, total) => `Wave ${n} of ${total}`,
  waveEndless: (n) => `Wave ${n}`,
  bigWave: 'Heat wave!',
  finalWave: 'The big thaw!',
  ready: 'Get your snow ready!',
  snap: 'Cold Snap',
  snapHint: 'Space',
  broom: 'Broom: remove the top ball',
  speed: 'Speed',
  sound: 'Sounds',
  music: 'Music',
  newRecipe: 'New recipe',
  recipes: 'Recipes',
  balls: 'Balls',
  enemies: 'Hot ones',
  unknown: 'Not found yet',
  recipeHint: 'Stack these three balls in any order',
  buy: 'Get',
  bought: 'Yours',
  starsLeft: (n) => `Free stars: ${n}`,
  chooseBoon: 'A gift under the tree',
  chooseBoonText: 'Choose one. It stays until the end of the night.',
  rotate: 'Turn your phone: snowmen need more space',
  puddle: 'This is a puddle: wait until it freezes',
  full: 'This snowman is full',
  noSnow: 'Not enough snow',
  cooldown: 'Not ready yet',
  hot: 'hot',
  frozenCombo: (n) => `Frozen: ${n}!`,
  resetAsk: 'Erase all progress?',
  reset: 'Start from zero',
  tips: {
    pick: "Hi! I am Snowy. Hot things are coming for the tree. Take the card with the snowball!",
    place: 'Put it on the left. The longer a snowball rolls on snow, the bigger it gets!',
    flakes: 'Snowflakes are money. Just move over them.',
    stack: 'Now the trick: put the second ball right ON the snowman!',
    stacked: 'Yes! Every ball works on its own. A snowman holds three.',
    economy: 'The new ball brings snow. Put two of them at the back, near the tree.',
    order: 'Enemies melt the LOWEST ball first, the others drop down. Order matters!',
    ice: 'Ice is strong. Put it at the bottom: it covers those above.',
    recipe: 'A secret: stack a roller, a flake and ice in one snowman. That is a recipe!',
    puddles: 'Enemies melt the snow. You cannot build on a puddle, and snowballs shrink on it.',
    snap: 'The thermometer is full! Use Cold Snap when enemies stand in puddles: they freeze solid.',
    cracker: 'A cracker blows up when somebody touches it. Put it right in front of a crowd.',
    lantern: 'The lantern flies high. A mandarin or any shooter on the THIRD floor can hit it.',
    dryer: 'The dryer blows snowballs away. Icicles and mandarins do not care.',
    coal: 'Coal speeds up the whole snowman but slowly melts it. Cold Snap heals!',
    fire: 'The stove breathes fire along a lane. Only a snowman with ice can stop it!',
  },
  ballInfo: {
    roller: ['Roller', 'Rolls a snowball. It grows on the way and rolls on after a kill.'],
    flake: ['Flake', 'Brings snow. You cannot build without it.'],
    ice: ['Ice', 'Very strong. At the bottom it protects the others. Stops the fire of the stove.'],
    icicle: ['Icicle', 'Goes through the whole lane and ignores armour.'],
    cracker: ['Cracker', 'Blows up when it melts. Best right in front of a crowd.'],
    mandarin: ['Mandarin', 'Throws fruit over heads: the splash hits neighbours and lanterns.'],
    blizzard: ['Blizzard', 'Blows three cells far: slows, pushes lanterns, puts out matches, dries puddles.'],
    coal: ['Coal', 'The whole snowman works 60% faster but slowly melts.'],
  },
  enemyInfo: {
    candle: ['Candle', 'Simple and stubborn. Walks and melts everything on its way.'],
    match: ['Match', 'Runs fast and bursts: every ball of the snowman gets hurt.'],
    kettle: ['Kettle', 'A lot of health. At half of it the kettle boils and gets twice as fast!'],
    toaster: ['Toaster', 'Shoots toast from far away, aims at the top ball.'],
    lantern: ['Sky lantern', 'Flies over snowmen. Mandarins and the third floor can reach it.'],
    dryer: ['Hair dryer', 'Hot wind slows and shrinks the snowballs in front of it.'],
    iron: ['Iron', 'Armour cuts weak hits. Use big snowballs, icicles or a cracker.'],
    heater: ['Heater', 'Warms everything around: melts snow and the lanes beside it.'],
    samovar: ['Samovar', 'Pours boiling tea on marked cells, calls help and changes lanes.'],
    stove: ['Russian stove', 'Breathes fire along a lane. Only ice can stop the fire!'],
  },
  recipeInfo: {
    classic: ['The Classic', 'Works 25% faster and repairs itself.'],
    avalanche: ['Avalanche', 'Every fifth snowball is giant: it crushes the lane and pushes back.'],
    queen: ['Snow Queen', 'Flakes are 60% richer and collect themselves.'],
    fortress: ['Fortress', 'Whoever bites it gets cold and hurt.'],
    porcupine: ['Porcupine', 'Icicles fly along three lanes at once.'],
    matryoshka: ['Matryoshka', 'Every melted ball explodes.'],
    salute: ['Fireworks', 'Every fourth mandarin is a rocket with triple damage.'],
    ded: ['Father Frost', 'Gives in turn: snow, healing for the lane, frost for the lane.'],
    frost: ['Jack Frost', 'Every six seconds freezes the nearest enemy.'],
    stoker: ['Stoker', 'Coal does not melt it, and its snowballs start big.'],
    walrus: ['Walrus', 'Does not melt from coal and heals all neighbours.'],
    sniper: ['Sharpshooter', 'Double damage to slowed and frozen enemies. Does not melt.'],
  },
  upgradeInfo: {
    pantry: ['Cellar', '+50 snow at the start'],
    broom: ['New broom', 'Gives back 80% of the price'],
    mittens: ['Warm mittens', 'Balls are ready 18% faster'],
    thermometer: ['Old thermometer', 'Cold Snap fills 25% faster'],
    scarf: ["Grandma's scarf", '+20% health for all balls'],
    sled: ['Smooth slope', 'Snowballs grow 30% faster'],
    spare: ['Spare snowball', 'One guard snowball comes back'],
  },
  boonInfo: {
    growth: ['Sticky snow', 'Snowballs grow 35% faster'],
    speed: ['Good mood', 'All balls work 12% faster'],
    hp: ['Hard frost', '+25% health for balls'],
    snow: ['Snowfall', '+20% snow from flakes'],
    snap: ['Mercury down', 'Cold Snap fills 30% faster'],
    freeze: ['Permafrost', 'Enemies stay frozen 35% longer'],
    cooldown: ['Quick hands', 'Balls are ready 20% faster'],
    icicle: ['Sharp icicles', '+35% icicle damage'],
    cracker: ['Double powder', '+50% explosion damage'],
    mandarin: ['Box of mandarins', '+35% mandarin damage'],
    thaw: ['Hard crust', 'Snow melts 30% slower'],
    mower: ['New guard', 'Returns one used guard snowball'],
  },
};

const DICTS = { ru, en };
export type Lang = keyof typeof DICTS;

export let T: Dict = ru;
export let lang: Lang = 'ru';

export function setLang(next: Lang): void {
  lang = next;
  T = DICTS[next];
  document.documentElement.lang = next;
  document.title = T.title;
}

/** Russian for the languages of the neighbours, English for the rest. */
export function guessLang(): Lang {
  return /^(ru|be|uk|kk)/i.test(navigator.language) ? 'ru' : 'en';
}
