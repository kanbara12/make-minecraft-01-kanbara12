// Everything the screen shows: the three.js scene, the block meshes, the glowing seam, the twin
// beacons, the crosshair boxes and the small block chips that fly when something is mined.
//
// Block faces are merged into one geometry per block kind, and a face is only built when the
// neighbour is empty, so the isle stays a few tens of thousands of triangles. Textures are drawn
// here on small canvases at run time: the game loads no image from anywhere.
import * as THREE from 'three';
import { BLOCKS, HEIGHT, PICK_COLOR, REACH, SEAM, SIZE, TWIN_COLOR } from './config.js';

// One cube face: which neighbour empties it, its four corners, its texture corners and how much
// light its direction gets. Shade is baked into vertex colours so the isle reads as solid.
const FACES = [
  { n: [1, 0, 0], shade: 0.76, corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], uvs: [[0, 0], [0, 1], [1, 1], [1, 0]] },
  { n: [-1, 0, 0], shade: 0.76, corners: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], uvs: [[0, 0], [0, 1], [1, 1], [1, 0]] },
  { n: [0, 1, 0], shade: 1.0, corners: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], uvs: [[0, 0], [0, 1], [1, 1], [1, 0]] },
  { n: [0, -1, 0], shade: 0.46, corners: [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]], uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] },
  { n: [0, 0, 1], shade: 0.65, corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] },
  { n: [0, 0, -1], shade: 0.65, corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] },
];

/** A stable 0..1 value per cell, so neighbouring blocks are not quite the same shade of stone. */
function cellJitter(x, y, z) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Draw a 16 by 16 texture for one block kind and one part of its cube: `top`, `side` or `bottom`. */
function blockTexture(block, part) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const g = canvas.getContext('2d');
  const soil = { base: '#7a573a', fleck: '#5b3f29', accent: '#956f4c' };
  const look = block.pattern === 'grass' && part !== 'top' ? { ...soil, pattern: 'soil' } : block;
  g.fillStyle = look.base;
  g.fillRect(0, 0, 16, 16);
  const dot = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const at = (i, salt = 0) => (Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453) % 1;
  const rnd = (i, salt) => Math.abs(at(i, salt));
  switch (look.pattern) {
    case 'grass':
      for (let i = 0; i < 44; i += 1) {
        const x = Math.floor(rnd(i, 1) * 16);
        const y = Math.floor(rnd(i, 2) * 16);
        dot(x, y, 1, 1, rnd(i, 3) > 0.5 ? look.fleck : look.accent);
      }
      for (let i = 0; i < 5; i += 1) dot(Math.floor(rnd(i, 4) * 15), Math.floor(rnd(i, 5) * 15), 1, 2, look.accent);
      break;
    case 'soil':
      for (let i = 0; i < 34; i += 1) {
        const x = Math.floor(rnd(i, 6) * 16);
        const y = Math.floor(rnd(i, 7) * 16);
        dot(x, y, rnd(i, 8) > 0.75 ? 2 : 1, 1, rnd(i, 9) > 0.5 ? look.fleck : look.accent);
      }
      for (let i = 0; i < 4; i += 1) dot(Math.floor(rnd(i, 10) * 14), Math.floor(rnd(i, 11) * 14), 2, 2, look.accent);
      if (block.pattern === 'grass' && part === 'side') {
        // A green lip over the soil, so a grass block read from the side is not a green cube.
        for (let x = 0; x < 16; x += 1) {
          const height = 3 + Math.round(rnd(x, 22) * 2);
          dot(x, 0, 1, height, block.base);
          dot(x, height, 1, 1, block.fleck);
        }
        for (let i = 0; i < 6; i += 1) dot(Math.floor(rnd(i, 23) * 16), 1, 1, 2, block.accent);
      }
      break;
    case 'rock':
      for (let i = 0; i < 26; i += 1) {
        dot(Math.floor(rnd(i, 12) * 16), Math.floor(rnd(i, 13) * 16), 1, 1, rnd(i, 14) > 0.4 ? look.fleck : look.accent);
      }
      dot(3, 4, 6, 1, look.fleck);
      dot(8, 5, 1, 4, look.fleck);
      dot(5, 10, 5, 1, look.fleck);
      dot(12, 2, 1, 5, look.accent);
      break;
    case 'ore': {
      for (let i = 0; i < 22; i += 1) dot(Math.floor(rnd(i, 15) * 16), Math.floor(rnd(i, 16) * 16), 1, 1, look.fleck);
      const stars = [[3, 3], [10, 5], [6, 11], [12, 12]];
      for (const [sx, sy] of stars) {
        dot(sx, sy, 2, 2, look.accent);
        dot(sx - 1, sy, 1, 1, look.accent);
        dot(sx + 2, sy, 1, 1, look.accent);
        dot(sx, sy - 1, 1, 1, '#ffffff');
      }
      break;
    }
    case 'bark':
      for (let x = 0; x < 16; x += 1) {
        if (x % 3 === 0) dot(x, 0, 1, 16, look.fleck);
        if (x % 5 === 2) dot(x, 0, 1, 16, look.accent);
      }
      dot(4, 6, 1, 4, look.fleck);
      dot(11, 2, 1, 5, look.fleck);
      break;
    case 'leaf':
      for (let i = 0; i < 40; i += 1) {
        const x = Math.floor(rnd(i, 17) * 16);
        const y = Math.floor(rnd(i, 18) * 16);
        dot(x, y, 1, 1, rnd(i, 19) > 0.45 ? look.accent : look.fleck);
      }
      dot(2, 2, 2, 1, '#203f35');
      dot(9, 7, 1, 2, '#203f35');
      dot(12, 12, 2, 1, '#203f35');
      break;
    case 'plank':
      for (let y = 0; y < 16; y += 1) {
        if (y % 5 === 0) dot(0, y, 16, 1, look.fleck);
        if (y % 5 === 1) dot(0, y, 16, 1, look.accent);
      }
      dot(5, 2, 1, 2, look.fleck);
      dot(11, 7, 1, 3, look.fleck);
      break;
    case 'glass':
      dot(0, 0, 16, 1, look.accent);
      dot(0, 15, 16, 1, look.accent);
      dot(0, 0, 1, 16, look.accent);
      dot(15, 0, 1, 16, look.accent);
      dot(3, 3, 1, 1, '#ffffff');
      dot(4, 4, 1, 1, '#ffffff');
      dot(5, 5, 2, 2, '#ffffff');
      for (let i = 0; i < 6; i += 1) dot(Math.floor(rnd(i, 20) * 12) + 2, Math.floor(rnd(i, 21) * 12) + 2, 1, 1, look.accent);
      break;
    default:
      break;
  }
  return canvas;
}

/** A soft vertical sheet of light for the seam, and a square blob for the block chips. */
function seamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(80, 220, 235, 0)');
  grad.addColorStop(0.35, 'rgba(120, 240, 250, 0.35)');
  grad.addColorStop(0.55, 'rgba(190, 255, 255, 0.85)');
  grad.addColorStop(0.75, 'rgba(120, 240, 250, 0.35)');
  grad.addColorStop(1, 'rgba(80, 220, 235, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 128);
  return canvas;
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08111c);
  scene.fog = new THREE.FogExp2(0x08111c, 0.0065);

  const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.08, 500);
  camera.rotation.order = 'YXZ';

  scene.add(new THREE.HemisphereLight(0x9fd8ff, 0x271a2c, 1.9));
  scene.add(new THREE.AmbientLight(0x3c5a6d, 0.9));
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.3);
  sun.position.set(-26, 58, 34);
  scene.add(sun);

  // A field of stars, drawn in the scene rather than the CSS.
  const starPositions = new Float32Array(700 * 3);
  let starSeed = 12345;
  const starRandom = () => {
    starSeed = (starSeed * 1103515245 + 12345) & 0x7fffffff;
    return starSeed / 0x7fffffff;
  };
  for (let i = 0; i < 700; i += 1) {
    const theta = starRandom() * Math.PI * 2;
    const phi = Math.acos(starRandom() * 1.6 - 0.6);
    const r = 240;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({
    color: 0xcdeeff, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0.85, fog: false,
  }));
  scene.add(stars);

  // The seam: a low additive ribbon of light standing on the middle of the isle, following the
  // ground block by block so it hugs the hills instead of hanging over the whole sky.
  const seamMap = new THREE.CanvasTexture(seamTexture());
  seamMap.colorSpace = THREE.SRGBColorSpace;
  const seamMaterial = new THREE.MeshBasicMaterial({
    map: seamMap, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const seam = new THREE.Mesh(new THREE.BufferGeometry(), seamMaterial);
  seam.frustumCulled = false;
  scene.add(seam);

  /** One four-and-a-half block tall sheet per column along the seam, standing on the surface. */
  function buildSeam(world) {
    const positions = [];
    const uvs = [];
    for (let z = 0; z < SIZE; z += 1) {
      const top = Math.max(world.topAt(SEAM - 1, z), world.topAt(SEAM, z));
      if (top < 1) continue;
      const y0 = top + 1;
      const y1 = Math.min(HEIGHT + 6, y0 + 6);
      const quad = [[y0, z], [y0, z + 1], [y1, z + 1], [y1, z]];
      for (const index of [0, 1, 2, 0, 2, 3]) {
        const [y, cz] = quad[index];
        positions.push(SEAM, y, cz);
        uvs.push(index === 1 || index === 2 ? 1 : 0, index >= 2 ? 1 : 0);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    seam.geometry.dispose();
    seam.geometry = geometry;
  }

  // Materials and meshes: a material per block kind and cube part, built when the world changes.
  const materials = new Map();
  const meshes = new Map();
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const materialFor = (block, part) => {
    const key = `${block.id}:${part}`;
    let material = materials.get(key);
    if (material) return material;
    const map = new THREE.CanvasTexture(blockTexture(block, part));
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const glowing = block.id === 4 || block.id === 8;
    material = new THREE.MeshLambertMaterial({
      map,
      vertexColors: true,
      emissive: new THREE.Color(glowing ? block.accent : '#000000'),
      emissiveIntensity: block.id === 4 ? 0.6 : 0.4,
    });
    materials.set(key, material);
    return material;
  };

  const beaconGroup = new THREE.Group();
  scene.add(beaconGroup);
  const beacons = [];
  let altarSignature = '';
  let builtVersion = -1;

  /** Rebuild the merged face geometry of every block kind from the world grid. */
  function rebuild(world) {
    for (const mesh of meshes.values()) {
      worldGroup.remove(mesh);
      mesh.geometry.dispose();
    }
    meshes.clear();
    const buckets = new Map();
    world.forEachSolid((x, y, z, id) => {
      const block = BLOCKS[id];
      for (const face of FACES) {
        const [nx, ny, nz] = face.n;
        if (world.solidAt(x + nx, y + ny, z + nz)) continue;
        const part = face.n[1] > 0 ? 'top' : face.n[1] < 0 ? 'bottom' : 'side';
        const key = `${id}:${part}`;
        let bucket = buckets.get(key);
        if (bucket === undefined) {
          bucket = { block, part, pos: [], norm: [], uv: [], col: [] };
          buckets.set(key, bucket);
        }
        const shade = face.shade * (0.93 + cellJitter(x, y, z) * 0.07);
        // Two triangles per face, wound the same way as the four corners.
        for (const cornerIndex of [0, 1, 2, 0, 2, 3]) {
          const [cx, cy, cz] = face.corners[cornerIndex];
          bucket.pos.push(x + cx, y + cy, z + cz);
          bucket.norm.push(nx, ny, nz);
          bucket.uv.push(face.uvs[cornerIndex][0], face.uvs[cornerIndex][1]);
          bucket.col.push(shade, shade, shade);
        }
      }
    });
    for (const [key, bucket] of buckets) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(bucket.pos, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(bucket.norm, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(bucket.uv, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(bucket.col, 3));
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, materialFor(bucket.block, bucket.part));
      mesh.frustumCulled = true;
      worldGroup.add(mesh);
      meshes.set(key, mesh);
    }
  }

  /** Two light columns, one over each altar, with a pool of light and a point light of their own. */
  function rebuildBeacons(world) {
    while (beaconGroup.children.length > 0) {
      const child = beaconGroup.children.pop();
      child.geometry?.dispose();
      child.material?.dispose();
    }
    beacons.length = 0;
    for (const altar of world.altars) {
      const group = new THREE.Group();
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.42, 8.5, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xffc978, transparent: true, opacity: 0.04, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide, fog: false,
        }),
      );
      beam.position.set(altar.x, altar.y + 4.9, altar.z);
      group.add(beam);
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.15, 8.5, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfff1c4, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide, fog: false,
        }),
      );
      core.position.copy(beam.position);
      group.add(core);
      const pool = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 1.7, 30),
        new THREE.MeshBasicMaterial({
          color: 0x8ff3ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide,
        }),
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(altar.x, altar.y + 1.03, altar.z);
      group.add(pool);
      const light = new THREE.PointLight(0xffd88f, 0, 16, 2);
      light.position.set(altar.x, altar.y + 2.6, altar.z);
      group.add(light);
      beaconGroup.add(group);
      beacons.push({ altar, beam, core, pool, light });
    }
  }

  /** Bring the meshes up to date with the world, rebuilding only when a block has changed. */
  function updateWorld(world) {
    const signature = world.altars.map((a) => `${a.x},${a.y},${a.z}`).join(';');
    if (signature !== altarSignature) {
      altarSignature = signature;
      rebuildBeacons(world);
    }
    if (world.state.version !== builtVersion) {
      builtVersion = world.state.version;
      rebuild(world);
      buildSeam(world);
    }
  }

  // The two boxes around the cell under the crosshair and the cell that mirrors it.
  const boxGeometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008, 1.008, 1.008));
  const pickBox = new THREE.LineSegments(boxGeometry, new THREE.LineBasicMaterial({
    color: PICK_COLOR, transparent: true, opacity: 0.95,
  }));
  const twinBox = new THREE.LineSegments(boxGeometry, new THREE.LineBasicMaterial({
    color: TWIN_COLOR, transparent: true, opacity: 0.8,
  }));
  scene.add(pickBox);
  scene.add(twinBox);

  function setHighlight(cell, twin) {
    pickBox.visible = cell !== null;
    twinBox.visible = twin !== null;
    if (cell) pickBox.position.set(cell.x + 0.5, cell.y + 0.5, cell.z + 0.5);
    if (twin) twinBox.position.set(twin.x + 0.5, twin.y + 0.5, twin.z + 0.5);
  }

  // Block chips: a small points cloud recycled for every dig and placement.
  const MAX_CHIPS = 260;
  const chips = [];
  const chipPositions = new Float32Array(MAX_CHIPS * 3);
  const chipColors = new Float32Array(MAX_CHIPS * 3);
  for (let i = 0; i < MAX_CHIPS; i += 1) {
    chips.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, color: new THREE.Color(0xffffff) });
    chipPositions[i * 3 + 1] = -999;
  }
  const chipGeometry = new THREE.BufferGeometry();
  chipGeometry.setAttribute('position', new THREE.BufferAttribute(chipPositions, 3));
  chipGeometry.setAttribute('color', new THREE.BufferAttribute(chipColors, 3));
  const chipCloud = new THREE.Points(chipGeometry, new THREE.PointsMaterial({
    size: 0.19, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true,
  }));
  chipCloud.frustumCulled = false;
  scene.add(chipCloud);
  let chipCursor = 0;

  /** Throw `count` chips out of a block. */
  function burst(x, y, z, color, count = 16, speed = 3.4) {
    const base = new THREE.Color(color);
    for (let i = 0; i < count; i += 1) {
      const chip = chips[chipCursor];
      chipCursor = (chipCursor + 1) % MAX_CHIPS;
      chip.x = x + 0.2 + Math.random() * 0.6;
      chip.y = y + 0.2 + Math.random() * 0.6;
      chip.z = z + 0.2 + Math.random() * 0.6;
      chip.vx = (Math.random() - 0.5) * speed;
      chip.vy = Math.random() * speed * 0.9 + 0.8;
      chip.vz = (Math.random() - 0.5) * speed;
      chip.life = 0.55 + Math.random() * 0.4;
      chip.color.copy(base);
    }
  }

  function updateChips(dt) {
    for (let i = 0; i < MAX_CHIPS; i += 1) {
      const chip = chips[i];
      if (chip.life > 0) {
        chip.life -= dt;
        chip.vy -= 17 * dt;
        chip.x += chip.vx * dt;
        chip.y += chip.vy * dt;
        chip.z += chip.vz * dt;
        if (chip.life <= 0) chip.y = -999;
      }
      chipPositions[i * 3] = chip.x;
      chipPositions[i * 3 + 1] = chip.y;
      chipPositions[i * 3 + 2] = chip.z;
      chipColors[i * 3] = chip.color.r;
      chipColors[i * 3 + 1] = chip.color.g;
      chipColors[i * 3 + 2] = chip.color.b;
    }
    chipGeometry.attributes.position.needsUpdate = true;
    chipGeometry.attributes.color.needsUpdate = true;
  }

  /** How full each altar is (0..4), so the beacons can answer it. */
  function setBeacons(fills) {
    for (let i = 0; i < beacons.length; i += 1) {
      const fill = fills[i] ?? 0;
      const lit = fill >= 4 ? 1 : 0;
      const warmth = 0.06 + (fill / 4) * 0.94;
      beacons[i].beam.material.opacity = 0.04 + warmth * 0.2;
      beacons[i].core.material.opacity = 0.03 + warmth * 0.3;
      beacons[i].pool.material.opacity = lit * 0.55;
      beacons[i].light.intensity = lit * 7;
    }
  }

  /** Put the camera where the player's eyes are, facing yaw and pitch. */
  function playerCamera(position, yaw, pitch) {
    camera.position.set(position.x, position.y, position.z);
    camera.rotation.set(pitch, yaw, 0);
  }

  /** Put the camera at a posed spot for a screenshot, looking at a point. */
  function poseCamera(position, target) {
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(target[0], target[1], target[2]);
  }

  /** The first block the crosshair meets, and the empty cell against the face we hit. */
  function pick(world) {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    raycaster.far = REACH + 1.5;
    const hit = raycaster.intersectObjects([...meshes.values()], false)[0];
    if (!hit || !hit.face) return null;
    const n = hit.face.normal;
    const cell = {
      x: Math.floor(hit.point.x - n.x * 0.5 + 1e-4),
      y: Math.floor(hit.point.y - n.y * 0.5 + 1e-4),
      z: Math.floor(hit.point.z - n.z * 0.5 + 1e-4),
    };
    return {
      cell,
      place: { x: cell.x + n.x, y: cell.y + n.y, z: cell.z + n.z },
      point: { x: hit.point.x, y: hit.point.y, z: hit.point.z },
      distance: hit.distance,
    };
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  /** Paint one frame. */
  function draw(world, dt, elapsed, fills) {
    updateWorld(world);
    setBeacons(fills);
    updateChips(dt);
    seamMaterial.opacity = 0.68 + Math.sin(elapsed * 1.8) * 0.1;
    stars.rotation.y = elapsed * 0.004;
    renderer.render(scene, camera);
  }

  return {
    draw, updateWorld, setHighlight, setBeacons, burst, pick, resize,
    playerCamera, poseCamera, camera, renderer, scene,
  };
}
