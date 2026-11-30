// The walker: a small box that falls, jumps and slides along the block grid, plus the eyes the
// camera sits behind. Movement is resolved one axis at a time and the look angles are kept here
// so a screenshot can pose the same body the player controls.
import { FALL_LIMIT, LOOK, PLAYER } from './config.js';

const EPS = 1e-4;

export function createPlayer(world) {
  const body = { x: 24, y: 20, z: 40.5, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, onGround: false };

  /** Whether the player's body box would overlap a solid block at this foot position. */
  function blockedAt(x, y, z) {
    const r = PLAYER.radius;
    const x0 = Math.floor(x - r);
    const x1 = Math.floor(x + r - EPS);
    const y0 = Math.floor(y + EPS);
    const y1 = Math.floor(y + PLAYER.height - EPS);
    const z0 = Math.floor(z - r);
    const z1 = Math.floor(z + r - EPS);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cz = z0; cz <= z1; cz += 1) {
        for (let cx = x0; cx <= x1; cx += 1) {
          if (world.solidAt(cx, cy, cz)) return true;
        }
      }
    }
    return false;
  }

  /** Whether a whole block cell is inside the player's body (so it cannot be placed there). */
  function inBody(cx, cy, cz) {
    const r = PLAYER.radius;
    return cx + 1 > body.x - r && cx < body.x + r
      && cz + 1 > body.z - r && cz < body.z + r
      && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** Stand on the first free spot above the column's highest block. */
  function spawn(x = 24, z = 40) {
    const top = world.topAt(x, z);
    body.x = x + 0.5;
    body.z = z + 0.5;
    body.y = Math.max(2, top + 1.02);
    let guard = 0;
    while (blockedAt(body.x, body.y, body.z) && guard < 60) {
      body.y += 1;
      guard += 1;
    }
    body.vx = 0;
    body.vy = 0;
    body.vz = 0;
    body.yaw = 0;
    body.pitch = -0.08;
    body.onGround = false;
  }

  /** Turn the view; pixel deltas of the mouse. */
  function look(dx, dy, sensitivity = LOOK.sensitivity) {
    body.yaw = (body.yaw - dx * sensitivity) % (Math.PI * 2);
    body.pitch = Math.max(-LOOK.maxPitch, Math.min(LOOK.maxPitch, body.pitch - dy * sensitivity));
  }

  const eye = () => ({ x: body.x, y: body.y + PLAYER.eye, z: body.z });

  /** One step of walking. `intent` is forward/strafe (-1..1), jump and sprint. */
  function update(dt, intent) {
    let wishX = 0;
    let wishZ = 0;
    const forward = intent.forward ?? 0;
    const strafe = intent.strafe ?? 0;
    if (forward !== 0 || strafe !== 0) {
      const length = Math.hypot(forward, strafe);
      const sin = Math.sin(body.yaw);
      const cos = Math.cos(body.yaw);
      wishX = (-sin * forward + cos * strafe) / length;
      wishZ = (-cos * forward - sin * strafe) / length;
    }
    const speed = intent.sprint ? PLAYER.sprint : PLAYER.walk;
    const accel = Math.min(1, (body.onGround ? PLAYER.accelGround : PLAYER.accelAir) * dt);
    body.vx += (wishX * speed - body.vx) * accel;
    body.vz += (wishZ * speed - body.vz) * accel;

    body.onGround = blockedAt(body.x, body.y - 0.02, body.z);
    if (intent.jump && body.onGround) {
      body.vy = PLAYER.jump;
      body.onGround = false;
    }
    body.vy = Math.max(-42, body.vy - PLAYER.gravity * dt);

    // Move in small slices so a fast fall never skips through a block.
    const slices = Math.max(1, Math.ceil((Math.max(Math.abs(body.vx), Math.abs(body.vy), Math.abs(body.vz)) * dt) / 0.35));
    const step = dt / slices;
    for (let s = 0; s < slices; s += 1) {
      const nextX = body.x + body.vx * step;
      if (!blockedAt(nextX, body.y, body.z)) body.x = nextX;
      else body.vx = 0;

      const nextZ = body.z + body.vz * step;
      if (!blockedAt(body.x, body.y, nextZ)) body.z = nextZ;
      else body.vz = 0;

      const nextY = body.y + body.vy * step;
      if (!blockedAt(body.x, nextY, body.z)) {
        body.y = nextY;
        body.onGround = false;
      } else {
        if (body.vy < 0) body.onGround = true;
        body.vy = 0;
      }
    }

    if (body.y < FALL_LIMIT) return 'fell';
    return null;
  }

  spawn();

  return { body, spawn, look, eye, update, blockedAt, inBody };
}
