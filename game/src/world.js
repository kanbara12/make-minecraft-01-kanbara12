// The isle itself: one block grid, grown from a seed. The left half is shaped first (hills, a
// cave pocket, four starshard sinkholes, trees, a plank deck) and then copied across the seam,
// so the whole island is born a twin. The glowing seam strip and the two altars go on top.
import {
  AIR, BLOCKS, DIRT, GLASS, GRASS, HEIGHT, LEAF, ORE, PLANK, SEAM, SIZE, STONE, SURFACE, WOOD,
} from './config.js';
import { shuffle } from './random.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createWorld(random) {
  const cells = new Uint8Array(SIZE * SIZE * HEIGHT);
  const guarded = new Set();
  const altars = [];
  const ores = [];
  const pits = [];
  const state = { version: 0, candidates: 0 };

  const index = (x, y, z) => (y * SIZE + z) * SIZE + x;
  const inside = (x, y, z) => x >= 0 && x < SIZE && y >= 0 && y < HEIGHT && z >= 0 && z < SIZE;
  const get = (x, y, z) => (inside(x, y, z) ? cells[index(x, y, z)] : AIR);
  const put = (x, y, z, id) => {
    if (!inside(x, y, z)) return;
    cells[index(x, y, z)] = id;
    state.version += 1;
  };
  const solidAt = (x, y, z) => BLOCKS[get(x, y, z)].solid;

  /** The highest solid block of a column, or -1 over a hole. */
  function topAt(x, z) {
    for (let y = HEIGHT - 1; y >= 0; y -= 1) if (solidAt(x, y, z)) return y;
    return -1;
  }

  /** Carve one sinkhole: a 3 by 3 shaft two deep with a starshard resting on its floor. The last
   *  sinkhole opens into a cave pocket and hides its starshard down there. */
  function carveSinkhole(x, z, withCave) {
    const lip = topAt(x, z);
    if (lip < 8) return;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -1; dz <= 1; dz += 1) {
        put(x + dx, lip, z + dz, AIR);
        put(x + dx, lip - 1, z + dz, AIR);
      }
    }
    let oreY = lip - 1;
    if (withCave) {
      const cy = lip - 5;
      for (let dx = -3; dx <= 3; dx += 1) {
        for (let dy = -2; dy <= 2; dy += 1) {
          for (let dz = -3; dz <= 3; dz += 1) {
            if ((dx * dx) / 9 + (dy * dy) / 4 + (dz * dz) / 9 > 1) continue;
            put(x + dx, cy + dy, z + dz, AIR);
          }
        }
      }
      // Drop the starshard onto the floor of the pocket, where the shaft lets you see it.
      let floor = lip - 1;
      while (floor > 2 && get(x, floor, z) === AIR) floor -= 1;
      oreY = floor + 1;
    }
    put(x, oreY, z, ORE);
  }

  /** A little plank platform on wood posts, on the first flat 3 by 3 spot clear of pits and trees. */
  function plantDeck(pits, trees) {
    for (let z = 44; z >= 6; z -= 1) {
      for (let x = 6; x <= 17; x += 1) {
        if (pits.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4)) continue;
        if (trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 3)) continue;
        const base = topAt(x, z);
        if (base < 10 || base > 18) continue;
        let flat = true;
        for (let dx = -1; dx <= 1 && flat; dx += 1) {
          for (let dz = -1; dz <= 1; dz += 1) {
            if (Math.abs(topAt(x + dx, z + dz) - base) > 1) {
              flat = false;
              break;
            }
          }
        }
        if (!flat) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          for (let dz = -1; dz <= 1; dz += 1) {
            if (Math.abs(dx) === 1 && Math.abs(dz) === 1) {
              for (let y = topAt(x + dx, z + dz) + 1; y < base + 1; y += 1) put(x + dx, y, z + dz, WOOD);
            }
            put(x + dx, base + 1, z + dz, PLANK);
          }
        }
        for (let dx = -1; dx <= 1; dx += 2) put(x + dx, base + 2, z + 2, PLANK);
        return true;
      }
    }
    return false;
  }

  /** A trunk and a rounded crown, planted where nothing else has been built. */
  function plantTree(x, z) {
    const base = topAt(x, z);
    if (base < 6) return;
    const trunk = 4 + Math.floor(random() * 2);
    for (let i = 1; i <= trunk; i += 1) put(x, base + i, z, WOOD);
    for (let dy = -1; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        for (let dz = -2; dz <= 2; dz += 1) {
          if (dx * dx + dz * dz > 5) continue;
          if (dy === 2 && Math.abs(dx) + Math.abs(dz) > 1) continue;
          if (get(x + dx, base + trunk + dy, z + dz) === AIR) put(x + dx, base + trunk + dy, z + dz, LEAF);
        }
      }
    }
  }

  /** Flatten a plateau around the seam, raise the two glass altars and remember their centres. */
  function buildAltars() {
    const h0 = SURFACE + 1;
    for (let x = 19; x <= 28; x += 1) {
      for (let z = 28; z <= 36; z += 1) {
        for (let y = h0 + 1; y < HEIGHT; y += 1) put(x, y, z, AIR);
        for (let y = 1; y <= h0; y += 1) {
          const id = y === h0 ? GRASS : y >= h0 - 2 ? DIRT : STONE;
          put(x, y, z, id);
        }
      }
    }
    const pedestals = [[21, 31], [22, 31], [21, 32], [22, 32], [25, 31], [26, 31], [25, 32], [26, 32]];
    for (const [x, z] of pedestals) {
      put(x, h0 + 1, z, GLASS);
      guarded.add(index(x, h0 + 1, z));
    }
    altars.push({ x: 22, y: h0 + 1, z: 32 }, { x: 26, y: h0 + 1, z: 32 });
  }

  function generate() {
    cells.fill(AIR);
    state.version = 0;
    guarded.clear();
    altars.length = 0;
    ores.length = 0;
    pits.length = 0;

    // Half the isle: a rolling top, thin at the rim and thick under the middle.
    for (let x = 0; x < SEAM; x += 1) {
      for (let z = 0; z < SIZE; z += 1) {
        const dx = x + 0.5 - SEAM;
        const dz = z + 0.5 - SEAM;
        const reach = Math.hypot(dx, dz) / 21.5;
        if (reach > 1 + (random() - 0.5) * 0.1) continue;
        const hill = Math.sin(dx * 0.27) * 1.9 + Math.cos(dz * 0.21) * 1.6 + Math.sin((dx + dz) * 0.14) * 1.2;
        let surfaceY = Math.round(SURFACE + hill);
        if (reach > 0.7) surfaceY -= Math.round((reach - 0.7) ** 2 * 95);
        surfaceY = clamp(surfaceY, 6, HEIGHT - 9);
        const thickness = 3 + Math.round((1 - reach) * (1 - reach) * 9);
        const floorY = Math.max(1, surfaceY - thickness);
        for (let y = floorY; y <= surfaceY; y += 1) {
          let id = y === surfaceY ? (reach > 0.9 ? DIRT : GRASS) : y > surfaceY - 3 ? DIRT : STONE;
          if (y <= floorY + 1) id = STONE;
          put(x, y, z, id);
        }
      }
    }

    // Four sinkholes, kept off the altar plateau and away from each other. Candidates are
    // shuffled and taken greedily, so every isle holds exactly four starshard veins.
    const candidates = [];
    for (let x = 3; x <= 17; x += 1) {
      for (let z = 3; z < SIZE; z += 1) {
        if (z > 24 && z < 40) continue;
        if (Math.hypot(x + 0.5 - SEAM, z + 0.5 - SEAM) / 21.5 > 0.9) continue;
        if (topAt(x, z) < 9) continue;
        candidates.push([x, z]);
      }
    }
    shuffle(random, candidates);
    state.candidates = candidates.length;
    for (const [x, z] of candidates) {
      if (pits.some((p) => Math.hypot(p[0] - x, p[1] - z) < 6)) continue;
      pits.push([x, z]);
      carveSinkhole(x, z, pits.length === 4);
      if (pits.length === 4) break;
    }

    // Trees, clear of the pits and the plateau.
    const trees = [];
    for (let tries = 0; tries < 500 && trees.length < 7; tries += 1) {
      const x = 4 + Math.floor(random() * 16);
      const z = 4 + Math.floor(random() * 40);
      if (z > 25 && z < 39) continue;
      if (pits.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4)) continue;
      if (trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 6)) continue;
      if (Math.hypot(x + 0.5 - SEAM, z + 0.5 - SEAM) / 21.5 > 0.7) continue;
      trees.push([x, z]);
      plantTree(x, z);
    }
    plantDeck(pits, trees);

    // The twin: every block of the left half appears reflected across the seam.
    for (let x = 0; x < SEAM; x += 1) {
      for (let y = 0; y < HEIGHT; y += 1) {
        for (let z = 0; z < SIZE; z += 1) {
          const id = cells[index(x, y, z)];
          if (id !== AIR) put(SIZE - 1 - x, y, z, id);
        }
      }
    }

    buildAltars();

    // The glowing seam: a two-block strip of mirrorglass along the top of the middle.
    for (let z = 0; z < SIZE; z += 1) {
      for (const x of [SEAM - 1, SEAM]) {
        const y = topAt(x, z);
        if (y > 0 && solidAt(x, y, z)) put(x, y, z, GLASS);
      }
    }

    // Every starshard vein left standing, read back from the grid.
    for (let y = 0; y < HEIGHT; y += 1) {
      for (let z = 0; z < SIZE; z += 1) {
        for (let x = 0; x < SIZE; x += 1) {
          if (get(x, y, z) === ORE) ores.push([x, y, z]);
        }
      }
    }
    state.version += 1;
  }

  /** Whether this cell is part of an altar and cannot be mined. */
  const guardedAt = (x, y, z) => guarded.has(index(x, y, z));

  /** Take the block out of a cell; AIR when there was nothing to take (or it is altar glass). */
  function dig(x, y, z) {
    if (!inside(x, y, z) || guardedAt(x, y, z)) return AIR;
    const id = get(x, y, z);
    if (id === AIR) return AIR;
    put(x, y, z, AIR);
    const i = ores.findIndex((o) => o[0] === x && o[1] === y && o[2] === z);
    if (i >= 0) ores.splice(i, 1);
    return id;
  }

  /** Put block `id` into an empty cell; false when the cell is taken, guarded or off the grid. */
  function place(x, y, z, id) {
    if (!inside(x, y, z) || guardedAt(x, y, z) || get(x, y, z) !== AIR) return false;
    put(x, y, z, id);
    return true;
  }

  const forEachSolid = (visit) => {
    for (let y = 0; y < HEIGHT; y += 1) {
      for (let z = 0; z < SIZE; z += 1) {
        for (let x = 0; x < SIZE; x += 1) {
          const id = cells[index(x, y, z)];
          if (id !== AIR) visit(x, y, z, id);
        }
      }
    }
  };

  generate();

  return {
    state, altars, ores, pits, generate, get, put, solidAt, topAt, dig, place, guardedAt, forEachSolid,
    width: SIZE, height: HEIGHT, size: SIZE, seam: SEAM,
  };
}
