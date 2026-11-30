// The twist, in one small module: the rule that a cell across the seam is its twin.
//
// The seam is the plane x = SEAM, so cell x's twin is cell SIZE - 1 - x at the same y and z.
// Mining takes both blocks; placing fills both cells or refuses the whole job. Nothing else in
// the game is allowed to write a block without coming through here.
import { SIZE } from './config.js';

/** The x of the cell on the other side of the seam. */
export const mirrorX = (x) => SIZE - 1 - x;

/** The twin cell of (x, y, z). */
export const twinOf = (x, y, z) => ({ x: mirrorX(x), y, z });

/**
 * Mine a cell and its twin. Returns the two block ids (AIR when that side was empty) and the two
 * cells, so the caller can count starshards on either side.
 */
export function minePair(world, x, y, z) {
  const twin = twinOf(x, y, z);
  const id = world.dig(x, y, z);
  const twinId = world.dig(twin.x, twin.y, twin.z);
  return { id, twinId, cell: { x, y, z }, twin };
}

/**
 * Place block `id` at a cell and at its twin. Both cells must be free and clear of the player,
 * so a placement either lands as a perfect pair or not at all: `blocked` is a predicate the
 * caller supplies for anywhere the player's body is standing.
 *
 * Returns 'ok'; 'occupied' when the cell you aimed at already holds a block; 'twin-taken' when
 * that cell is free but the far side of the seam is not; or 'blocked' when the player is in the
 * way of either one.
 */
export function placePair(world, x, y, z, id, blocked) {
  const twin = twinOf(x, y, z);
  const free = (cx, cy, cz) => world.get(cx, cy, cz) === 0 && !world.guardedAt(cx, cy, cz);
  if (!free(x, y, z)) return 'occupied';
  if (!free(twin.x, twin.y, twin.z)) return 'twin-taken';
  if (blocked(x, y, z) || blocked(twin.x, twin.y, twin.z)) return 'blocked';
  if (!world.place(x, y, z, id)) return 'occupied';
  if (!world.place(twin.x, twin.y, twin.z, id)) return 'twin-taken';
  return 'ok';
}
