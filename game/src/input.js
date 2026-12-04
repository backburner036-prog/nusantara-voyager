// Input: keyboard (WASD/panah, E mining, Q pindai, R isi bahan bakar, U upgrade,
// C katalog, M misi, P jeda) dan mouse (klik planet = autopilot, klik angkasa = terbang).
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MINE = 'mine';
export const ACTION_SCAN = 'scan';
export const ACTION_REFUEL = 'refuel';
export const ACTION_UPGRADES = 'upgrades';
export const ACTION_CATALOG = 'catalog';
export const ACTION_MISSIONS = 'missions';

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  ' ': ACTION_CONFIRM,
  KeyE: ACTION_MINE,
  KeyQ: ACTION_SCAN,
  KeyR: ACTION_REFUEL,
  KeyU: ACTION_UPGRADES,
  KeyC: ACTION_CATALOG,
  KeyM: ACTION_MISSIONS,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
};

export function createInput(canvas, handlers) {
  const keys = new Set();
  const pressed = new Set();

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) {
      event.preventDefault();
      pressed.add(action);
      handlers.onAction?.(action);
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    handlers.onClick?.(
      (event.clientX - rect.left) * (canvas.width / rect.width),
      (event.clientY - rect.top) * (canvas.height / rect.height),
    );
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** Arah dorong dari tombol yang sedang ditekan (atau null). */
    thrustDirection() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x === 0 && y === 0) return null;
      return Math.atan2(y, x);
    },
    hasAction(action) {
      return pressed.has(action);
    },
    consumeAction(action) {
      pressed.delete(action);
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousedown', onMouseDown);
    },
  };
}
