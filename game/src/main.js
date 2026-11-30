// Boot and the loop. The world is grown from ?seed=N (7 when none is given), the loop reads the
// keyboard and mouse, steps the walker and the isle's light, and hands the numbers to the HUD and
// the renderer. ?shot=start|play|twin|win stages one of the screenshot scenes instead.
import { AIR, ALTAR_NEED, BLOCKS, HOTBAR, LIGHT_START, ORE } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { minePair, placePair, twinOf } from './mirror.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';
import { createShards } from './shards.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
// A fresh isle each visit; ?seed=N pins one for a screenshot or a repeatable test.
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const shotName = params.get('shot');
const shotMode = shotName !== null;

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const hud = createHud();
const audio = createAudio();
const input = createInput(canvas);
const shards = createShards();

let world = createWorld(createRandom(seed));
let player = createPlayer(world);
let mode = 'title';
let slot = 0;
let elapsed = 0;
let spawnAt = { x: 24, z: 40 };

const MAX_FRAME = 0.05;

function hudView() {
  return {
    shards: shards.run.shards,
    hearts: shards.run.hearts,
    light: shards.run.light,
    lightMax: LIGHT_START,
    altars: shards.run.altars,
    slot,
  };
}

/** A brand new isle from the same seed, a new walker, a fresh clock. */
function restart() {
  world = createWorld(createRandom(seed));
  player = createPlayer(world);
  player.spawn(spawnAt.x, spawnAt.z);
  shards.reset();
  renderer.setHighlight(null, null);
  mode = 'play';
  hud.show('play');
  hud.toast('Every block lands twice · mine the seam between');
  audio.ensure();
  if (!shotMode && canvas.requestPointerLock) {
    const asked = canvas.requestPointerLock();
    if (asked && asked.catch) asked.catch(() => {});
  }
}

function winRun() {
  mode = 'won';
  audio.sound.beacon();
  audio.sound.win();
  hud.setWinStats(shards.summary());
  hud.show('win');
  renderer.setHighlight(null, null);
  if (document.pointerLockElement) document.exitPointerLock();
}

function loseRun(reason) {
  mode = 'lost';
  audio.sound.lose();
  hud.setLoseReason(reason);
  hud.show('lose');
  renderer.setHighlight(null, null);
  if (document.pointerLockElement) document.exitPointerLock();
}

/** Take a block and its twin out of the isle, count the starshards and make the noise. */
function mineCell(cx, cy, cz) {
  if (world.guardedAt(cx, cy, cz)) {
    hud.toast('The altars are part of the isle');
    audio.sound.denied();
    return;
  }
  const before = world.get(cx, cy, cz);
  if (before === AIR) return;
  const result = minePair(world, cx, cy, cz);
  const color = BLOCKS[result.id === AIR ? result.twinId : result.id].base;
  audio.sound.mine(before);
  renderer.burst(cx + 0.5, cy + 0.5, cz + 0.5, color, 18, 3.2);
  renderer.burst(result.twin.x + 0.5, cy + 0.5, result.twin.z + 0.5, color, 12, 2.6);

  let found = 0;
  if (result.id === ORE) found += 1;
  if (result.twinId === ORE) found += 1;
  if (found > 0) {
    const taken = shards.add(found);
    audio.sound.shard();
    hud.toast(taken === 2 ? 'Starshard vein and its twin · +2' : 'Starshard +1 · its twin had already fallen');
  }
}

/** Put the selected block and its twin down, or say why not. */
function placeHere(cx, cy, cz) {
  const id = HOTBAR[slot];
  const result = placePair(world, cx, cy, cz, id, player.inBody);
  if (result === 'ok') {
    audio.sound.place();
    renderer.burst(cx + 0.5, cy + 0.5, cz + 0.5, BLOCKS[id].base, 8, 2.2);
    renderer.burst(47 - cx + 0.5, cy + 0.5, cz + 0.5, BLOCKS[id].base, 8, 2.2);
    return;
  }
  audio.sound.denied();
  if (result === 'blocked') hud.toast('You are standing where the twin would go');
  else if (result === 'twin-taken') hud.toast('The twin cell is already filled');
  else hud.toast('That cell is already filled');
}

function mineAimed() {
  const hit = renderer.pick(world);
  if (hit) mineCell(hit.cell.x, hit.cell.y, hit.cell.z);
}

function placeAimed() {
  const hit = renderer.pick(world);
  if (hit) placeHere(hit.place.x, hit.place.y, hit.place.z);
}

/** E: feed whichever altar is in reach from the starshards in the pack. */
function interact() {
  for (let side = 0; side < 2; side += 1) {
    const altar = world.altars[side];
    const near = Math.hypot(player.body.x - altar.x, player.body.y - altar.y, player.body.z - altar.z) < 4;
    if (!near) continue;
    if (shards.run.altars[side] >= ALTAR_NEED) {
      hud.toast('This altar is already full');
      return;
    }
    const taken = shards.deposit(side);
    if (taken === 0) {
      hud.toast(`The altar wants ${ALTAR_NEED - shards.run.altars[side]} more starshards`);
      return;
    }
    audio.sound.altar();
    hud.toast(`Altar fed ${shards.run.altars[side]} / ${ALTAR_NEED}${shards.bothLit() ? ' · the beacons answer' : ''}`);
    if (shards.bothLit()) winRun();
    return;
  }
  hud.toast('No altar in reach · both sit on the seam');
}

function fell() {
  audio.sound.hurt();
  const left = shards.hurt();
  if (left <= 0) {
    loseRun('Three falls into the dark. The isle had nothing left to hold you.');
    return;
  }
  player.spawn(spawnAt.x, spawnAt.z);
  hud.toast(`Off the edge · ${left} ${left === 1 ? 'heart' : 'hearts'} left`);
}

function readKeys() {
  for (let i = 0; i < HOTBAR.length; i += 1) {
    if (input.takePressed(`Digit${i + 1}`)) slot = i;
  }
  if (input.takePressed('KeyM')) hud.toast(audio.toggleMute() ? 'Sound off' : 'Sound on');
  if (input.takePressed('KeyR') && mode !== 'title') restart();
  if (mode === 'play' && input.takePressed('KeyE')) interact();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(MAX_FRAME, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  elapsed += dt;

  const look = input.takeLook();
  readKeys();

  if (mode === 'play') {
    player.look(look.x, look.y);
    const move = input.move();
    const jumpedFromGround = player.body.onGround && input.jump();
    const event = player.update(dt, {
      forward: move.forward,
      strafe: move.strafe,
      jump: input.jump(),
      sprint: input.sprint(),
    });
    if (jumpedFromGround) audio.sound.jump();
    if (event === 'fell') fell();
    if (mode === 'play' && shards.drain(dt)) {
      loseRun('The isle\'s light ran out. It slipped off into the dark.');
    }
    if (mode === 'play') {
      const hit = renderer.pick(world);
      if (hit) renderer.setHighlight(hit.cell, twinOf(hit.cell.x, hit.cell.y, hit.cell.z));
      else renderer.setHighlight(null, null);
    }
    for (const button of input.takeClicks()) {
      if (button === 0) mineAimed();
      else if (button === 2) placeAimed();
    }
    renderer.playerCamera(player.eye(), player.body.yaw, player.body.pitch);
  } else {
    input.takeClicks();
    if (mode === 'title') {
      const angle = elapsed * 0.06;
      renderer.poseCamera(
        [24 + Math.cos(angle) * 34, 30, 24 + Math.sin(angle) * 40],
        [24, 15, 26],
      );
    }
  }

  renderer.draw(world, dt, elapsed, shards.run.altars);
  hud.update(hudView());
}
frame.last = performance.now();

document.addEventListener('visibilitychange', () => {
  frame.last = performance.now();
});

hud.bind({ start: restart, restart });

if (shotMode) {
  stageShot(shotName, {
    get world() { return world; },
    get player() { return player; },
    shards, renderer, hud, audio,
    setMode: (next) => { mode = next; },
    get mode() { return mode; },
  });
  let painted = 0;
  const paint = () => {
    renderer.draw(world, 0.016, 1.4, shards.run.altars);
    hud.update(hudView());
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  hud.show('title');
  requestAnimationFrame(frame);
}

// A small handle for the local checks: the same calls the mouse makes, without the mouse.
window.__twinholm = {
  get world() { return world; },
  get player() { return player; },
  get mode() { return mode; },
  shards,
  renderer,
  mineCell,
  placeHere,
  interact,
  restart,
  setSlot: (next) => { slot = next; },
  eye: () => player.eye(),
};
