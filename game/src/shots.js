// The four screenshot scenes behind ?shot=start|play|twin|win&seed=N. Each one builds a real
// world from the seed, plays the real rules into a good pose, and leaves the camera where the
// picture should be taken. window.__shotReady is set by main.js once the frame is painted.
//
//   start  the title screen over the isle
//   play   the cover: twin towers and a bridge, both beacons lit
//   twin   a starshard vein under the crosshair, two shards already in the pack
//   win    the win screen with both altars burning
import { GLASS, PLANK, SHARD_GOAL, WOOD } from './config.js';
import { mirrorX, placePair } from './mirror.js';

/** Put one block and its twin down for a staged build; the scene is not a game action. */
function put(world, x, y, z, id) {
  placePair(world, x, y, z, id, () => false);
}

/** A 2 by 2 stepped tower of wood, plank and mirrorglass, always built as a twin. */
function twinTower(world, x, z, baseY, height) {
  for (let dx = 0; dx < 2; dx += 1) {
    for (let dz = 0; dz < 2; dz += 1) {
      for (let level = 1; level <= height; level += 1) {
        const id = level === height ? GLASS : level % 2 === 0 ? PLANK : WOOD;
        put(world, x + dx, baseY + level, z + dz, id);
      }
    }
  }
}

/** The short bridge that joins the two towers over the seam. */
function twinBridge(world, y, z) {
  for (let x = 22; x <= 25; x += 1) {
    put(world, x, y, z, PLANK);
    put(world, x, y, z + 1, PLANK);
    if (x % 2 === 0) put(world, x, y + 1, z, WOOD);
  }
}

export function stageShot(name, game) {
  const { world, shards, renderer, hud } = game;
  shards.reset();

  if (name === 'start') {
    game.setMode('title');
    hud.show('title');
    renderer.poseCamera([43, 27, 53], [24, 15, 28]);
    return;
  }

  if (name === 'win') {
    game.setMode('won');
    shards.run.altars = [4, 4];
    shards.run.light = 96;
    hud.show('win');
    hud.setWinStats('eight starshards carried · two beacons lit');
    renderer.poseCamera([44, 27, 55], [24, 17, 31]);
    return;
  }

  game.setMode('play');
  hud.show('play');

  if (name === 'twin') {
    // The shallowest vein: the cave one sits too deep to see from the rim.
    const ore = world.ores.slice().sort((a, b) => b[1] - a[1])[0] ?? [22, 12, 20];
    const [ox, oy, oz] = ore;
    shards.run.shards = 2;
    shards.run.light = 173;
    // Cut a working trench down into the sinkhole (and its twin, as the rule says) so the vein is
    // in plain sight, then look along the trench at it.
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = 1; dz <= 4; dz += 1) {
        for (let dy = 0; dy <= 3; dy += 1) {
          world.dig(ox + dx, oy + dy, oz + dz);
          world.dig(mirrorX(ox) + dx, oy + dy, oz + dz);
        }
      }
    }
    renderer.poseCamera([ox + 0.5, oy + 3.2, oz + 4.6], [ox + 0.5, oy + 0.5, oz + 0.5]);
    renderer.setHighlight(
      { x: ox, y: oy, z: oz },
      { x: mirrorX(ox), y: oy, z: oz },
    );
    renderer.burst(ox + 0.5, oy + 0.5, oz + 0.5, '#ffd479', 26, 2.4);
    return;
  }

  // play: the cover. Both altars fed, two towers on the plateau's north edge with a bridge
  // between them, and the seam running under everything.
  const base = 16;
  twinTower(world, 20, 28, base, 6);
  twinBridge(world, base + 5, 28);
  shards.run.shards = SHARD_GOAL;
  shards.run.altars = [4, 4];
  shards.run.light = 186;
  renderer.poseCamera([29, 24, 51], [24, 18, 31]);
}
