# Don't Melt! · Не растай! · Не розтань!

A lane defence game in the browser. It is New Year's Eve, the thaw is coming, and angry household things
(candles, kettles, irons, a samovar, an old village stove on chicken legs) march to your New Year's tree.
You stop them with snowmen.

![Battle](docs/battle.jpg)

| Map | Cold Snap |
| --- | --- |
| ![Map](docs/map.jpg) | ![Cold Snap](docs/snap.jpg) |

## What makes it different

- **Snow sunflowers feed you.** They make snowflakes, and snowflakes fly to the counter on their own. Auto-collect can be turned off.
- **You build defenders, not place them.** Every card is a ball. Up to three balls stack in one snowman, and each ball works on its own. Enemies melt the lowest ball first, so the order matters.
- **12 recipes.** The right three balls make a hero with a hat and a power: Snow Queen, Avalanche, Matryoshka, Father Frost and others. They are collected in the album.
- **Snowballs grow.** A snowball gets bigger while it rolls on snow, shrinks on puddles, and rolls on with what is left after a kill.
- **The field melts.** Enemies turn snow into puddles, where you cannot build. Then **Cold Snap** freezes everyone who stands in a puddle, and frozen enemies break into pieces that hurt their neighbours.
- **Three floors.** Only a shooter on the third floor, a mandarin or wind can reach a flying lantern.

15 levels in 3 worlds, 2 bosses, conveyor levels, 7 upgrades for stars, and the endless Polar Night with a gift after every third wave. Belarusian, Ukrainian and English. Mouse, keyboard, touch and TV remote.

## Install on a phone

The game is a PWA: it opens in fullscreen without the address bar and works offline.

- Android, Chrome: the green Install button in the menu, or browser menu, Install app.
- iPhone, Safari: Share, Add to Home Screen.

## Run

```sh
npm install
npm run dev      # development server
npm run build    # one file: dist/index.html, opens without a server
```

## Controls

| Action | Mouse / touch | Key |
| --- | --- | --- |
| Take a card | click, or drag to a cell | `1`-`8` |
| Put a ball | click a cell (`Shift` keeps the card in hand) | |
| Collect snowflakes (auto-collect off) | move over them or tap | |
| Cold Snap | button | `Space` |
| Broom | button | `Q` |
| Speed ×1 / ×2 / ×3 | button | `F` |
| Pause | button | `P` or `Esc` |

## Play on a TV

Arrows, OK and Back are enough. Tested with key presses in a browser, sized like an Android TV box.

| Remote | In a fight | In menus |
| --- | --- | --- |
| Arrows | move over the field; Up from the first row goes to the cards | move between buttons |
| OK | take a card, put a ball; with empty hands goes to the cards | press |
| Down from the last row | goes to a full Cold Snap | |
| Back | drop the card, then pause | one screen back |

Play/Pause, Fast Forward (speed) and digits (cards) work too if the remote has them. On a slow box the game lowers the picture resolution by itself.

## How it is made

TypeScript and Canvas 2D, no game engine and no asset files: every picture is drawn and every sound is synthesised by code. The only runtime dependency is the Rubik font.

| Path | What is there |
| --- | --- |
| `src/sim` | The game rules, levels and a bot. No drawing, no clock: `step(dt)` plus a list of events. The same seed gives the same level. |
| `src/render` | Canvas drawing: field, snowmen, enemies, particles. Reads the game, never changes it. |
| `src/audio` | Sound effects and the music sequencer. |
| `src/ui` | Screens, HUD, input, hints, texts, saves. |
| `src/pwa.ts`, `public` | Install button, manifest, icons, offline worker. |
| `tools` | Balance runs and browser checks. |

## Checks

```sh
npm test                 # game rules
npm run balance          # the bot plays every level, about 10 s
npm run dev -- --port 5199 &
node tools/play.mjs      # level 1-1 with real clicks, later levels with the bot
node tools/check.mjs     # touch, drag, pause, gifts, loss, final, sound level
node tools/remote.mjs    # TV remote keys only, slow device
node tools/pwa.mjs       # after a build: install and offline play
```

The browser scripts expect Chromium at `/usr/bin/chromium` and save screenshots to `shots/`.
