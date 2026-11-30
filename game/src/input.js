// Keyboard, mouse and pointer lock, read into the few things the game asks for each frame:
// a walk direction, a jump, a look delta, clicks, and one-shot key presses.
const CAPTURED = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight',
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'KeyE', 'KeyM', 'KeyR',
]);

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const clicks = [];
  let lookX = 0;
  let lookY = 0;

  // A focused button keeps Space and Enter for itself, so a screen button can never fire while
  // the player is jumping around the isle.
  const onButton = (event) => {
    const tag = event.target?.tagName;
    return tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA';
  };

  window.addEventListener('keydown', (event) => {
    if (onButton(event) && (event.code === 'Space' || event.code === 'Enter')) return;
    if (CAPTURED.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    down.add(event.code);
    pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    down.delete(event.code);
  });
  window.addEventListener('blur', () => down.clear());

  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    clicks.push(event.button);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  document.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== canvas) return;
    lookX += event.movementX;
    lookY += event.movementY;
  });
  document.addEventListener('pointerlockchange', () => {
    // A look delta from the moment the lock changed would spin the view on re-entry.
    lookX = 0;
    lookY = 0;
  });

  canvas.addEventListener('click', () => {
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      const asked = canvas.requestPointerLock();
      if (asked && asked.catch) asked.catch(() => {});
    }
  });

  const locked = () => document.pointerLockElement === canvas;

  return {
    /** Forward and strafe, each -1, 0 or 1. */
    move() {
      return {
        forward: (down.has('KeyW') ? 1 : 0) - (down.has('KeyS') ? 1 : 0),
        strafe: (down.has('KeyD') ? 1 : 0) - (down.has('KeyA') ? 1 : 0),
      };
    },
    sprint: () => down.has('ShiftLeft') || down.has('ShiftRight'),
    jump: () => down.has('Space'),
    /** Mouse movement since the last call; consumed. */
    takeLook() {
      const out = { x: lookX, y: lookY };
      lookX = 0;
      lookY = 0;
      return out;
    },
    /** The mouse buttons pressed since the last call; consumed. */
    takeClicks() {
      const out = clicks.slice();
      clicks.length = 0;
      return out;
    },
    /** True once for each press of a key. */
    takePressed(code) {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    },
    clearPressed() {
      pressed.clear();
    },
    locked,
  };
}
