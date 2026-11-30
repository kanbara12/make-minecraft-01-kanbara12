// Every number TWINHOLM's rules share: the grid, the seam, the player's body, the clock, the
// block kinds and their hotbar order.
//
// The isle is SIZE x SIZE blocks wide and HEIGHT tall. The mirror plane sits at x = SEAM, so the
// twin of a cell is its reflection in that plane: x -> SIZE - 1 - x (see mirror.js).

/** The isle, in blocks. */
export const SIZE = 48;
export const HEIGHT = 40;
/** The mirror plane, in world units: the boundary between cell 23 and cell 24. */
export const SEAM = SIZE / 2;
/** The height the rolling half-island is built from. */
export const SURFACE = 15;

/** How far a pick reaches, in blocks. */
export const REACH = 6.5;
/** Seconds of isle light at the start of a run. */
export const LIGHT_START = 240;
export const HEART_MAX = 3;
/** Starshards a run must gather, and how many one altar holds. */
export const SHARD_GOAL = 8;
export const ALTAR_NEED = 4;
/** Falling below this height counts as falling off the isle. */
export const FALL_LIMIT = -12;

/** Mouse look: radians per pixel, and how far up or down the neck turns. */
export const LOOK = { sensitivity: 0.0022, maxPitch: Math.PI / 2 - 0.02 };

/** The player's body and walk: blocks per second, blocks per second squared. */
export const PLAYER = {
  radius: 0.32,
  height: 1.78,
  eye: 1.6,
  walk: 4.9,
  sprint: 8.2,
  jump: 9.1,
  gravity: 26,
  accelGround: 14,
  accelAir: 4,
};

/** Block ids. AIR is empty; every other id is a block kind. */
export const AIR = 0;
export const GRASS = 1;
export const DIRT = 2;
export const STONE = 3;
export const ORE = 4;
export const WOOD = 5;
export const LEAF = 6;
export const PLANK = 7;
export const GLASS = 8;

/**
 * Every block kind: its name for the HUD, whether it stops the player, which procedural texture
 * it wears, and the three colours that texture is drawn from.
 */
export const BLOCKS = [
  { id: AIR, name: 'air', label: 'Air', solid: false, pattern: 'none', base: '#000000', fleck: '#000000', accent: '#000000' },
  { id: GRASS, name: 'grass', label: 'Grass', solid: true, pattern: 'grass', base: '#5d9b61', fleck: '#3d7447', accent: '#8cc07f' },
  { id: DIRT, name: 'dirt', label: 'Dirt', solid: true, pattern: 'soil', base: '#7a573a', fleck: '#5b3f29', accent: '#956f4c' },
  { id: STONE, name: 'stone', label: 'Stone', solid: true, pattern: 'rock', base: '#838a94', fleck: '#666d77', accent: '#a6adb6' },
  { id: ORE, name: 'ore', label: 'Starshard', solid: true, pattern: 'ore', base: '#767d88', fleck: '#555c66', accent: '#ffd479' },
  { id: WOOD, name: 'wood', label: 'Wood', solid: true, pattern: 'bark', base: '#7d5533', fleck: '#5c3c23', accent: '#9a6c44' },
  { id: LEAF, name: 'leaf', label: 'Leaf', solid: true, pattern: 'leaf', base: '#3f8a6d', fleck: '#2b6652', accent: '#6cb691' },
  { id: PLANK, name: 'plank', label: 'Plank', solid: true, pattern: 'plank', base: '#b58a5e', fleck: '#8b6641', accent: '#d3ab7e' },
  { id: GLASS, name: 'glass', label: 'Mirrorglass', solid: true, pattern: 'glass', base: '#79d7de', fleck: '#47a8b2', accent: '#e2feff' },
];

/** The blocks keys 1 to 5 build, in hotbar order. */
export const HOTBAR = [GRASS, DIRT, STONE, WOOD, LEAF];

/** The outline colour of the cell under the crosshair, and of its twin across the seam. */
export const PICK_COLOR = 0xf2ffff;
export const TWIN_COLOR = 0x6ff0ff;
