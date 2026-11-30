# TWINHOLM

[![Make Minecraft (with a twist!)](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/kanbara12/make-minecraft-01-kanbara12/rank.svg)](https://make.fun/bounty/make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/kanbara12/make-minecraft-01-kanbara12/reward.svg)](https://make.fun/bounty/make-minecraft-01)

TWINHOLM is a 3D voxel sandbox in the browser. You get one small floating island to explore,
mine and build on, plus eight starshards to collect. What makes it different is the glowing
seam running down the middle: the island is a mirror. Every block you place shows up on the
far side at the same moment, and every block you mine vanishes from both sides. You never
build one tower. You build two.

This is the entry for make.fun's **Make Minecraft (with a twist!)** bounty,
`make-minecraft-01`, which takes entries until 30 November 2026. It was built with Freebuff.

## Play it

```
node serve.ts
```

Then open <http://localhost:8080> in desktop Chrome. You do need to serve the folder over
HTTP: the page uses ES modules and an import map, and browsers block both on `file://`.
There is no build step, no install and no download, because three.js is already in
`game/vendor/`.

## How a run goes

Your goal is 8 starshards. They sit in four ore veins, and each vein is a mirrored pair, so
mining one vein gives you both shards. Carry them to the two glass altars on the seam and
press **E** at each one. Four shards fill an altar and light its beacon. Light both beacons
and the run is won.

The isle's light is a four-minute clock (`4:00`) at the top of the screen. When it reaches
zero the isle falls and the run is lost. Falling off the edge costs one of three hearts;
lose all three and the run is lost.

To start over, press **R**, or use the button on the win or lose screen. A run always starts
from the title screen.

## Controls

| Input | Action |
| --- | --- |
| WASD | walk |
| Mouse | look (pointer lock; click the isle to grab it) |
| Space | jump |
| Shift | sprint |
| Left mouse | mine the block under the crosshair, and its twin |
| Right mouse | place the selected block, and its twin |
| 1 to 5 | select grass, dirt, stone, wood or leaf |
| E | feed the altar you are standing next to |
| M | mute or unmute |
| R | restart |

Placing costs nothing and there is no inventory to fill. The only things you carry are
starshards. The HUD shows starshards, the light clock, hearts, both altar meters, the
selected block and a crosshair. When you aim at a block, a white box marks it and a cyan box
marks the cell that mirrors it, so you can see the second half of every action before you
take it.

## The isle

There is one island, 48 by 48 blocks and up to 40 blocks tall, floating in a starfield. The
left half is generated first from the seed, then copied across the seam, so the terrain is
symmetric before the player arrives. You get rolling grass hills, dirt and stone cliffs,
trees, a plank deck on posts and four starshard sinkholes, one of which opens into a cave
pocket with its vein on the floor. Two glass altars stand on the seam, one on each side,
with light columns over them. A new visit grows a new island; `?seed=N` pins one island for
a repeatable scene or test.

The eight block kinds are grass, dirt, stone, starshard ore, wood, leaf, plank and
mirrorglass, plus empty air. A two-block strip of mirrorglass runs along the top of the
seam from end to end and glows in the dark.

Every texture is drawn on a 16 by 16 canvas when the game loads, and every sound is made
with WebAudio oscillators and filtered noise. Nothing in `game/` is fetched from the
network, and no image, font or audio file is loaded.

## Screenshots

There are four real renders, 1280 by 720 JPEGs, each under 256 KiB. `shots.json` records the
scene behind each one.

- `1-cover.jpg`: both altars fed, twin towers and bridge on the plateau, beacons lit.
- `2-title.jpg`: the title screen over the isle.
- `3-mining.jpg`: a dug-out starshard vein under the crosshair, 2 of 8 shards in hand.
- `4-win.jpg`: the win screen after both beacons are lit.

A scene is staged with `?shot=start|play|twin|win&seed=7`, and a plain visit starts from a
random seed. The page sets `window.__shotReady` once a staged frame is painted.

## Files

The page itself is `game/index.html`: the CSS, the HUD markup, the title and end screens,
and the import map.

The game runs from twelve modules in `game/src/`. `main.js` handles boot, the frame loop,
modes, mining and placing, and the win and lose paths. `config.js` keeps the grid size, seam
position, player numbers, block table and hotbar. `random.js` holds the seeded mulberry32
random and a shuffle helper. `world.js` is the block grid: island generation, reading,
digging and placing. `mirror.js` is the twist itself: the twin cell, paired mining and
paired placement. `player.js` is the walker, with gravity, jumping, block collision and look
angles. `input.js` covers the keyboard, mouse buttons, pointer lock and one-shot key
presses. `render.js` builds the three.js scene, the canvas textures, the merged block
meshes, the seam, the beacons and the chips. `shards.js` holds the run numbers: shards,
altars, light clock and hearts. `hud.js` writes those numbers into the page and switches
screens. `audio.js` makes the synthesized notes and noise bursts for mining, building and
the ending. `shots.js` stages the four screenshot scenes.

Outside that folder, `game/vendor/three.min.js` is the three.js r160 minified build,
downloaded with `npm pack`. `main.ts` copies `game/` and `screenshots/` to the output and
writes `dossier.json`. `serve.ts` is the starter's local static server for `game/`, and
`shots.json` records which query produced each screenshot.

`main.js` also exposes a small `window.__twinholm` handle with the world, player and the
same mine and place calls the mouse makes. The local headless playtest uses it.

## Hand-in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/game/`, `out/screenshots/` and `out/dossier.json` using the vendored
`vendor/makefun-game.ts`, with the scorer's caps: 160 KiB of dossier text, 4 screenshots of
at most 256 KiB each, 993 files in `game/`, 48 MiB of game files. `main.ts` clears its output
folders first, so a rerun does not keep stale screenshots. Two runs on the same tree write
byte-identical dossiers.

The game was played in headless Chromium during the build: title, walking, mining and
placing (including the mirrored twin), all eight starshards, both altars, the win screen,
the R restart, a fall, the clock reaching zero and the lose screen. The page logged no
console errors and made no request outside `localhost:8080`.

## Licence

MIT, as in `LICENSE`. The game code and art in `game/` were written for this entry; three.js
keeps its own MIT licence.
