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
  autoCollect: string;
  install: string;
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
    'Three snow sunflowers in the first seconds pay back faster than you think.',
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
  autoCollect: 'Auto-collect',
  install: 'Install',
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
    flakesAuto: 'Snowflakes are money. They fly to you on their own!',
    stack: 'Now the trick: put the second ball right ON the snowman!',
    stacked: 'Yes! Every ball works on its own. A snowman holds three.',
    economy: 'The snow sunflower makes snowflakes. Put two of them at the back, near the tree.',
    order: 'Enemies melt the LOWEST ball first, the others drop down. Order matters!',
    ice: 'Ice is strong. Put it at the bottom: it covers those above.',
    recipe: 'A secret: stack a roller, a sunflower and ice in one snowman. That is a recipe!',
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
    flake: ['Snow sunflower', 'Makes snowflakes all the time. Plant a few of them first!'],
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
    stove: ['Old village stove', 'Breathes fire along a lane. Only ice can stop the fire!'],
  },
  recipeInfo: {
    classic: ['The Classic', 'Works 25% faster and repairs itself.'],
    avalanche: ['Avalanche', 'Every fifth snowball is giant: it crushes the lane and pushes back.'],
    queen: ['Snow Queen', 'Its snowflakes are 60% richer.'],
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
    snow: ['Snowfall', '+20% snow from snowflakes'],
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

const be: Dict = {
  title: 'Не растай!',
  subtitle: 'Навагодняя ноч. Адліга ідзе да ёлкі. Ляпі снегавікоў!',
  play: 'Гуляць',
  resume: 'Працягнуць',
  endless: 'Палярная ноч',
  endlessLocked: 'Адкрыецца пасля ўзроўню 1-5',
  endlessBest: (n) => (n ? `Рэкорд: хваля ${n}` : 'Бясконцыя хвалі і падарункі'),
  album: 'Альбом',
  workshop: 'Майстэрня',
  map: 'Карта',
  back: 'Назад',
  menu: 'У меню',
  retry: 'Яшчэ раз',
  next: 'Далей',
  fight: 'У бой!',
  pause: 'Паўза',
  level: 'Узровень',
  worlds: ['Двор', 'Вёска ўначы', 'Вялікая адліга'],
  newEnemy: 'Новы вораг',
  newBall: 'Новы шар',
  boss: 'Бос',
  conveyor: 'Канвеер',
  conveyorText: 'Снег збіраць не трэба: шары прыязджаюць самі. Стаў усё, што прыехала!',
  endlessText: 'Хвалі не скончацца. Пасля кожнай трэцяй выбіраеш падарунак. Колькі пратрымаешся?',
  win: 'Снегавікі выстаялі!',
  winLast: 'Зіма ўратавана!',
  winLastText: 'Печ астыла, ёлка ззяе агнямі, а снегавікі танчаць. З Новым годам! Цяпер збяры ўсе рэцэпты і правер сябе ў Палярнай ночы.',
  lose: 'Ёлка прамокла…',
  loseText: [
    'Стаў снежкі каля самай хаты: за доўгі шлях ком вырастае амаль утрая.',
    'Ільдзінка ўнізе беражэ ўсіх, хто стаіць на ёй: заўсёды плавяць ніжні шар.',
    'Не цісні Мароз адразу. Чым больш ворагаў у лужынах, тым мацнейшы ўдар.',
    'Тры снежныя сланечнікі ў першыя секунды акупляюцца хутчэй, чым здаецца.',
    'Поўны снегавік з трох шароў працуе хутчэй. А рэцэпт яшчэ лепшы.',
    'Хлапушку можна паставіць проста перад натоўпам: яна выбухне, як толькі яе крануць.',
  ],
  endlessOver: (n) => `Пратрымаліся да хвалі ${n}`,
  record: 'Новы рэкорд!',
  starRules: ['Перамога', 'Ніводзін вартавы ком не патрачаны', 'Растала не больш за 6 шароў'],
  wave: (n, total) => `Хваля ${n} з ${total}`,
  waveEndless: (n) => `Хваля ${n}`,
  bigWave: 'Хваля спёкі!',
  finalWave: 'Вялікая адліга!',
  ready: 'Рыхтуй снежкі!',
  snap: 'Мароз',
  snapHint: 'Прабел',
  broom: 'Мятла: прыбраць верхні шар',
  speed: 'Хуткасць',
  sound: 'Гукі',
  music: 'Музыка',
  autoCollect: 'Аўтазбор',
  install: 'Усталяваць',
  newRecipe: 'Новы рэцэпт',
  recipes: 'Рэцэпты',
  balls: 'Шары',
  enemies: 'Гарачыя',
  unknown: 'Не сабраны',
  recipeHint: 'Складзі гэтыя тры шары ў любым парадку',
  buy: 'Узяць',
  bought: 'Ёсць',
  starsLeft: (n) => `Вольных зорак: ${n}`,
  chooseBoon: 'Падарунак пад ёлкай',
  chooseBoonText: 'Выберы адзін. Ён застанецца да канца ночы.',
  rotate: 'Павярні тэлефон: снегавікам патрэбна месца',
  puddle: 'Тут лужына: пачакай, пакуль замерзне',
  full: 'Снегавік ужо поўны',
  noSnow: 'Не хапае снегу',
  cooldown: 'Яшчэ не злеплены',
  hot: 'горача',
  frozenCombo: (n) => `Замарожана: ${n}!`,
  resetAsk: 'Дакладна сцерці ўвесь прагрэс?',
  reset: 'Пачаць з нуля',
  tips: {
    pick: 'Вітаю! Я Сняжок. Да ёлкі паўзуць гарачыя рэчы. Вазьмі картку са снежным шарам!',
    place: 'Пастаў яго злева. Чым далей коціцца ком па снезе, тым ён большы і злейшы!',
    flakes: 'Сняжынкі гэта грошы. Проста правядзі па іх.',
    flakesAuto: 'Сняжынкі гэта грошы. Яны самі ляцяць да цябе!',
    stack: 'А цяпер фокус: пастаў другі шар проста НА снегавіка!',
    stacked: 'Вось так! Кожны шар працуе сам. У снегавіка змяшчаецца тры.',
    economy: 'Снежны сланечнік робіць сняжынкі. Пастаў пару ззаду, каля самай ёлкі.',
    order: 'Ворагі плавяць НІЖНІ шар першым, астатнія падаюць уніз. Парадак важны!',
    ice: 'Ільдзінка моцная. Стаў яе ўніз: яна прыкрые тых, хто зверху.',
    recipe: 'Сакрэт: складзі снежку, сланечнік і ільдзінку ў аднаго снегавіка. Будзе рэцэпт!',
    puddles: 'Ворагі топяць снег. На лужыне нельга ляпіць, і камы на ёй растаюць.',
    snap: 'Градуснік поўны! Цісні Мароз, калі ворагі стаяць у лужынах: яны замерзнуць!',
    cracker: 'Хлапушка выбухае, калі яе крануць. Стаў яе проста пад нос натоўпу.',
    lantern: 'Ліхтарык ляціць высока. Яго дастане мандарынка або любы стралок на ТРЭЦІМ паверсе.',
    dryer: 'Фен здзімае камы. Ледзяшам і мандарынам вецер не страшны.',
    coal: 'Вугельчык разганяе ўвесь снегавік, але патроху яго топіць. Мароз лечыць!',
    fire: 'Печ дыхае агнём па лініі. Агонь спыніць толькі снегавік з ільдзінкай!',
  },
  ballInfo: {
    roller: ['Снежка', 'Коціць ком па снезе. Ком расце на бягу, а пасля перамогі коціцца далей.'],
    flake: ['Снежны сланечнік', 'Увесь час робіць сняжынкі. Спачатку пасадзі некалькі такіх!'],
    ice: ['Ільдзінка', 'Вельмі моцная. Унізе снегавіка беражэ астатніх. Спыняе агонь печы.'],
    icicle: ['Ледзяш', 'Прабівае ўсю лінію наскрозь і не заўважае брані.'],
    cracker: ['Хлапушка', 'Выбухае, калі яе растопяць. Лепш ставіць пад нос натоўпу.'],
    mandarin: ['Мандарынка', 'Кідае мандарыны праз галовы: пырскі б’юць па суседзях і збіваюць ліхтарыкі.'],
    blizzard: ['Завіруха', 'Дзьме на тры клеткі: запавольвае, здзімае ліхтарыкі, гасіць запалкі і сушыць лужыны.'],
    coal: ['Вугельчык', 'Увесь снегавік працуе на 60% хутчэй, але патроху растае.'],
  },
  enemyInfo: {
    candle: ['Свечка', 'Простая і ўпартая. Ідзе і плавіць усё на шляху.'],
    match: ['Запалка', 'Бяжыць з усіх ног і ўспыхвае: дастаецца кожнаму шару снегавіка.'],
    kettle: ['Чайнік', 'Шмат здароўя. На палове закіпае і паскараецца ўдвая!'],
    toaster: ['Тостар', 'Страляе тостамі здалёк, цэліць у верхні шар.'],
    lantern: ['Ліхтарык', 'Ляціць над снегавікамі. Дастаюць мандарынкі і трэці паверх.'],
    dryer: ['Фен', 'Гарачы вецер тармозіць і сушыць снежныя камы перад ім.'],
    iron: ['Прас', 'Браня рэжа слабыя ўдары. Патрэбны вялікія камы, ледзяшы або хлапушка.'],
    heater: ['Батарэя', 'Грэе ўсё вакол: топіць снег і суседнія лініі.'],
    samovar: ['Самавар', 'Лье кіпень па пазнаках, кліча падмогу і ходзіць паміж лініямі.'],
    stove: ['Вясковая печ', 'Дыхае агнём уздоўж лініі. Агонь спыняе толькі ільдзінка!'],
  },
  recipeInfo: {
    classic: ['Класіка', 'Працуе на чвэрць хутчэй і сам сябе рамантуе.'],
    avalanche: ['Лавіна', 'Кожны пяты ком волатаўскі: мне ўсю лінію і штурхае назад.'],
    queen: ['Снежная каралева', 'Яе сняжынкі на 60% багацейшыя.'],
    fortress: ['Крэпасць', 'Хто яе кусае, той стыне і атрымлівае ўрон.'],
    porcupine: ['Дзікабраз', 'Ледзяшы ляцяць адразу па трох лініях.'],
    matryoshka: ['Матрошка', 'Кожны расталы шар выбухае.'],
    salute: ['Салют', 'Кожны чацвёрты мандарын гэта феерверк з патройным уронам.'],
    ded: ['Дзед Мароз', 'Дорыць па чарзе: снег, лячэнне лініі, замарозку лініі.'],
    frost: ['Зюзя', 'Раз на шэсць секунд замарожвае бліжэйшага ворага.'],
    stoker: ['Качагар', 'Вугельчык яго не топіць, а камы адразу вялікія.'],
    walrus: ['Морж', 'Не растае ад вугельчыка і лечыць усіх суседзяў.'],
    sniper: ['Трапны стралок', 'Падвойны ўрон па запаволеных і замёрзлых. Не растае.'],
  },
  upgradeInfo: {
    pantry: ['Склеп', '+50 снегу на старце'],
    broom: ['Новая мятла', 'Вяртае 80% цаны шара'],
    mittens: ['Цёплыя рукавіцы', 'Шары лепяцца на 18% хутчэй'],
    thermometer: ['Стары градуснік', 'Мароз назапашваецца на 25% хутчэй'],
    scarf: ['Бабулін шалік', '+20% здароўя ўсім шарам'],
    sled: ['Накатаная горка', 'Камы растуць на 30% хутчэй'],
    spare: ['Запасны ком', 'Адзін вартавы ком вернецца на месца'],
  },
  boonInfo: {
    growth: ['Ліпкі снег', 'Камы растуць на 35% хутчэй'],
    speed: ['Добры настрой', 'Усе шары працуюць на 12% хутчэй'],
    hp: ['Моцны мароз', '+25% здароўя шарам'],
    snow: ['Снегапад', '+20% снегу са сняжынак'],
    snap: ['Ртуць уніз', 'Мароз назапашваецца на 30% хутчэй'],
    freeze: ['Вечная мерзлата', 'Замарозка трымаецца на 35% даўжэй'],
    cooldown: ['Спрытныя рукі', 'Шары лепяцца на 20% хутчэй'],
    icicle: ['Вострыя ледзяшы', '+35% урону ледзяшоў'],
    cracker: ['Падвойны порах', '+50% урону выбухаў'],
    mandarin: ['Скрыня мандарынаў', '+35% урону мандарынак'],
    thaw: ['Моцны наст', 'Снег растае на 30% павольней'],
    mower: ['Новы вартаўнік', 'Вяртае адзін патрачаны ком'],
  },
};

const uk: Dict = {
  title: 'Не розтань!',
  subtitle: 'Новорічна ніч. Відлига йде до ялинки. Ліпи сніговиків!',
  play: 'Грати',
  resume: 'Продовжити',
  endless: 'Полярна ніч',
  endlessLocked: 'Відкриється після рівня 1-5',
  endlessBest: (n) => (n ? `Рекорд: хвиля ${n}` : 'Нескінченні хвилі та подарунки'),
  album: 'Альбом',
  workshop: 'Майстерня',
  map: 'Мапа',
  back: 'Назад',
  menu: 'У меню',
  retry: 'Ще раз',
  next: 'Далі',
  fight: 'До бою!',
  pause: 'Пауза',
  level: 'Рівень',
  worlds: ['Подвір’я', 'Село вночі', 'Велика відлига'],
  newEnemy: 'Новий ворог',
  newBall: 'Нова кулька',
  boss: 'Бос',
  conveyor: 'Конвеєр',
  conveyorText: 'Сніг збирати не треба: кульки приїжджають самі. Став усе, що приїхало!',
  endlessText: 'Хвилі не закінчаться. Після кожної третьої обираєш подарунок. Скільки протримаєшся?',
  win: 'Сніговики вистояли!',
  winLast: 'Зиму врятовано!',
  winLastText: 'Піч охолола, ялинка сяє вогнями, а сніговики танцюють. З Новим роком! Тепер збери всі рецепти й перевір себе в Полярній ночі.',
  lose: 'Ялинка промокла…',
  loseText: [
    'Став сніжки біля самої хати: за довгий шлях снігова куля виростає майже втричі.',
    'Крижинка внизу береже всіх, хто стоїть на ній: завжди топлять нижню кульку.',
    'Не тисни Мороз одразу. Що більше ворогів у калюжах, то сильніший удар.',
    'Три снігові соняшники в перші секунди окупаються швидше, ніж здається.',
    'Повний сніговик із трьох кульок працює швидше. А рецепт іще кращий.',
    'Хлопавку можна поставити просто перед натовпом: вона вибухне, щойно її торкнуться.',
  ],
  endlessOver: (n) => `Протрималися до хвилі ${n}`,
  record: 'Новий рекорд!',
  starRules: ['Перемога', 'Жодну вартову кулю не витрачено', 'Розтануло не більше 6 кульок'],
  wave: (n, total) => `Хвиля ${n} з ${total}`,
  waveEndless: (n) => `Хвиля ${n}`,
  bigWave: 'Хвиля спеки!',
  finalWave: 'Велика відлига!',
  ready: 'Готуй сніжки!',
  snap: 'Мороз',
  snapHint: 'Пробіл',
  broom: 'Мітла: прибрати верхню кульку',
  speed: 'Швидкість',
  sound: 'Звуки',
  music: 'Музика',
  autoCollect: 'Автозбір',
  install: 'Встановити',
  newRecipe: 'Новий рецепт',
  recipes: 'Рецепти',
  balls: 'Кульки',
  enemies: 'Гарячі',
  unknown: 'Не зібрано',
  recipeHint: 'Склади ці три кульки в будь-якому порядку',
  buy: 'Взяти',
  bought: 'Є',
  starsLeft: (n) => `Вільних зірок: ${n}`,
  chooseBoon: 'Подарунок під ялинкою',
  chooseBoonText: 'Обери один. Він залишиться до кінця ночі.',
  rotate: 'Поверни телефон: сніговикам потрібне місце',
  puddle: 'Тут калюжа: зачекай, поки замерзне',
  full: 'Сніговик уже повний',
  noSnow: 'Не вистачає снігу',
  cooldown: 'Ще не зліплено',
  hot: 'гаряче',
  frozenCombo: (n) => `Заморожено: ${n}!`,
  resetAsk: 'Точно стерти весь прогрес?',
  reset: 'Почати з нуля',
  tips: {
    pick: 'Привіт! Я Сніжок. До ялинки повзуть гарячі речі. Візьми картку зі сніговою кулькою!',
    place: 'Постав її ліворуч. Що далі снігова куля котиться по снігу, то вона більша й зліша!',
    flakes: 'Сніжинки це гроші. Просто проведи по них.',
    flakesAuto: 'Сніжинки це гроші. Вони самі летять до тебе!',
    stack: 'А тепер фокус: постав другу кульку просто НА сніговика!',
    stacked: 'Отак! Кожна кулька працює сама. У сніговику вміщається три.',
    economy: 'Сніговий соняшник робить сніжинки. Постав пару позаду, біля самої ялинки.',
    order: 'Вороги топлять НИЖНЮ кульку першою, решта падає вниз. Порядок важливий!',
    ice: 'Крижинка міцна. Став її вниз: вона прикриє тих, хто зверху.',
    recipe: 'Секрет: склади сніжку, соняшник і крижинку в одного сніговика. Буде рецепт!',
    puddles: 'Вороги топлять сніг. На калюжі не можна ліпити, і снігові кулі на ній тануть.',
    snap: 'Градусник повний! Тисни Мороз, коли вороги стоять у калюжах: вони замерзнуть!',
    cracker: 'Хлопавка вибухає, коли її торкнуться. Став її просто під ніс натовпу.',
    lantern: 'Ліхтарик летить високо. Його дістане мандаринка або будь-який стрілець на ТРЕТЬОМУ поверсі.',
    dryer: 'Фен здуває снігові кулі. Бурулькам і мандаринам вітер не страшний.',
    coal: 'Вуглинка розганяє всього сніговика, але потроху його топить. Мороз лікує!',
    fire: 'Піч дихає вогнем уздовж лінії. Вогонь зупинить лише сніговик із крижинкою!',
  },
  ballInfo: {
    roller: ['Сніжка', 'Котить снігову кулю. Вона росте на бігу, а після перемоги котиться далі.'],
    flake: ['Сніговий соняшник', 'Весь час робить сніжинки. Спершу посади кілька таких!'],
    ice: ['Крижинка', 'Дуже міцна. Внизу сніговика береже решту. Зупиняє вогонь печі.'],
    icicle: ['Бурулька', 'Пробиває всю лінію наскрізь і не помічає броні.'],
    cracker: ['Хлопавка', 'Вибухає, коли її розтоплять. Краще ставити під ніс натовпу.'],
    mandarin: ['Мандаринка', 'Кидає мандарини через голови: бризки б’ють по сусідах і збивають ліхтарики.'],
    blizzard: ['Хуртовина', 'Дме на три клітинки: сповільнює, здуває ліхтарики, гасить сірники й сушить калюжі.'],
    coal: ['Вуглинка', 'Увесь сніговик працює на 60% швидше, але потроху тане.'],
  },
  enemyInfo: {
    candle: ['Свічка', 'Проста й уперта. Іде і топить усе на шляху.'],
    match: ['Сірник', 'Біжить щодуху і спалахує: дістається кожній кульці сніговика.'],
    kettle: ['Чайник', 'Багато здоров’я. На половині закипає і прискорюється вдвічі!'],
    toaster: ['Тостер', 'Стріляє тостами здалеку, цілить у верхню кульку.'],
    lantern: ['Ліхтарик', 'Летить над сніговиками. Дістають мандаринки й третій поверх.'],
    dryer: ['Фен', 'Гарячий вітер гальмує і сушить снігові кулі перед ним.'],
    iron: ['Праска', 'Броня ріже слабкі удари. Потрібні великі снігові кулі, бурульки або хлопавка.'],
    heater: ['Батарея', 'Гріє все навколо: топить сніг і сусідні лінії.'],
    samovar: ['Самовар', 'Ллє окріп по позначках, кличе підмогу і ходить між лініями.'],
    stove: ['Сільська піч', 'Дихає вогнем уздовж лінії. Вогонь зупиняє лише крижинка!'],
  },
  recipeInfo: {
    classic: ['Класика', 'Працює на чверть швидше і сам себе лагодить.'],
    avalanche: ['Лавина', 'Кожна п’ята снігова куля велетенська: мне всю лінію і штовхає назад.'],
    queen: ['Снігова королева', 'Її сніжинки на 60% багатші.'],
    fortress: ['Фортеця', 'Хто її кусає, той холоне й отримує шкоду.'],
    porcupine: ['Дикобраз', 'Бурульки летять одразу по трьох лініях.'],
    matryoshka: ['Мотрійка', 'Кожна розтала кулька вибухає.'],
    salute: ['Салют', 'Кожен четвертий мандарин це феєрверк із потрійною шкодою.'],
    ded: ['Святий Миколай', 'Дарує по черзі: сніг, лікування лінії, заморозку лінії.'],
    frost: ['Морозенко', 'Раз на шість секунд заморожує найближчого ворога.'],
    stoker: ['Кочегар', 'Вуглинка його не топить, а снігові кулі одразу великі.'],
    walrus: ['Морж', 'Не тане від вуглинки й лікує всіх сусідів.'],
    sniper: ['Влучний стрілець', 'Подвійна шкода по сповільнених і замерзлих. Не тане.'],
  },
  upgradeInfo: {
    pantry: ['Льох', '+50 снігу на старті'],
    broom: ['Нова мітла', 'Повертає 80% ціни кульки'],
    mittens: ['Теплі рукавиці', 'Кульки ліпляться на 18% швидше'],
    thermometer: ['Старий градусник', 'Мороз накопичується на 25% швидше'],
    scarf: ['Бабусин шарф', '+20% здоров’я всім кулькам'],
    sled: ['Накатана гірка', 'Снігові кулі ростуть на 30% швидше'],
    spare: ['Запасна куля', 'Одна вартова куля повернеться на місце'],
  },
  boonInfo: {
    growth: ['Липкий сніг', 'Снігові кулі ростуть на 35% швидше'],
    speed: ['Гарний настрій', 'Усі кульки працюють на 12% швидше'],
    hp: ['Міцний мороз', '+25% здоров’я кулькам'],
    snow: ['Снігопад', '+20% снігу зі сніжинок'],
    snap: ['Ртуть униз', 'Мороз накопичується на 30% швидше'],
    freeze: ['Вічна мерзлота', 'Заморозка тримається на 35% довше'],
    cooldown: ['Спритні руки', 'Кульки ліпляться на 20% швидше'],
    icicle: ['Гострі бурульки', '+35% шкоди бурульок'],
    cracker: ['Подвійний порох', '+50% шкоди вибухів'],
    mandarin: ['Ящик мандаринів', '+35% шкоди мандаринок'],
    thaw: ['Міцний наст', 'Сніг тане на 30% повільніше'],
    mower: ['Новий вартовий', 'Повертає одну витрачену кулю'],
  },
};

export const DICTS = { en, be, uk };
export type Lang = keyof typeof DICTS;
export const LANG_NAMES: Record<Lang, string> = { be: 'Беларуская', uk: 'Українська', en: 'English' };

export let T: Dict = en;
export let lang: Lang = 'en';

export function setLang(next: Lang): void {
  lang = next;
  T = DICTS[next];
  document.documentElement.lang = next;
  document.title = T.title;
}

/** The saved choice if the game still has it, else the browser language, else English. */
export function pickLang(saved: string | null, browser: string): Lang {
  if (saved && saved in DICTS) return saved as Lang;
  const code = browser.slice(0, 2).toLowerCase();
  return code in DICTS ? (code as Lang) : 'en';
}
