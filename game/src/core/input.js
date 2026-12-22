// Keyboard and mouse driving input. Both are real: keys steer and
// drift, mouse position steers gently, click fires the held item.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    steer: 0,
    throttle: 0,
    brake: false,
    driftHeld: false,
    itemPressed: false,
    mouseSteer: 0,
    mouseActive: false,
  };

  function onKeyDown(e) {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') {
      state.itemPressed = true;
      e.preventDefault();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onMouseMove(e) {
    const w = window.innerWidth || 1;
    state.mouseSteer = Math.max(-1, Math.min(1, (e.clientX / w - 0.5) * 2.4));
    state.mouseActive = true;
  }
  function onMouseDown(e) {
    if (e.button === 0) state.itemPressed = true;
  }
  function onTouch(e) {
    const t = e.touches[0];
    if (!t) return;
    const w = window.innerWidth || 1;
    state.mouseSteer = Math.max(-1, Math.min(1, (t.clientX / w - 0.5) * 2.4));
    state.mouseActive = true;
    state.throttle = 1;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('touchstart', onTouch, { passive: true });
  canvas.addEventListener('touchmove', onTouch, { passive: true });

  function poll() {
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    let steer = (right ? 1 : 0) - (left ? 1 : 0);
    if (steer === 0 && state.mouseActive) steer = state.mouseSteer * 0.85;
    state.steer = steer;
    state.throttle = up ? 1 : 0;
    state.brake = down;
    state.driftHeld = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyK');
    const item = state.itemPressed;
    state.itemPressed = false;
    return {
      steer: state.steer,
      throttle: state.throttle,
      brake: state.brake,
      driftHeld: state.driftHeld,
      itemPressed: item,
    };
  }

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
  }

  return { poll, dispose, keys };
}

export const CONTROL_HELP = [
  'WASD or arrow keys: drive',
  'SHIFT: drift to charge a boost',
  'SPACE or mouse click: use item',
  'Mouse position: gentle steering',
];
