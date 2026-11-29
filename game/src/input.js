// Keyboard and pointer input. Held keys give a turning direction; one-shot presses
// (begin, settle, begin again) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice. A drag turns the ring
// directly; a tap on a petal asks the ring to bring that petal's hollow to the gate.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  /** Horizontal drag since the last take, in canvas pixels. */
  let dragX = 0;
  /** The latest tap (a press with almost no drag), in canvas pixels, or null. */
  let tap = null;
  let downX = null;
  let downY = null;
  let moved = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    downX = null;
  });

  target.addEventListener('pointerdown', (event) => {
    downX = event.clientX;
    downY = event.clientY;
    moved = 0;
  });
  target.addEventListener('pointermove', (event) => {
    if (downX === null) return;
    const dx = event.clientX - downX;
    dragX += dx;
    moved += Math.abs(dx) + Math.abs(event.clientY - downY);
    downX = event.clientX;
    downY = event.clientY;
  });
  target.addEventListener('pointerup', (event) => {
    if (downX !== null && moved < 8) {
      tap = { x: event.clientX, y: event.clientY };
    }
    downX = null;
    downY = null;
  });
  target.addEventListener('pointercancel', () => {
    downX = null;
    downY = null;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Horizontal drag since the last call, in canvas pixels. */
    takeDrag() {
      const taken = dragX;
      dragX = 0;
      return taken;
    },
    /** The latest tap since the last call, in client pixels, or null. */
    takeTap() {
      const taken = tap;
      tap = null;
      return taken;
    },
  };
}
