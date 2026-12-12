// Input: WASD/arrows held-key movement, number-key pusaka, click and touch pointers.
export function createInputController(canvas, callbacks) {
  const held = new Set();
  const directionKeys = {
    arrowup: [0, -1], w: [0, -1],
    arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0],
    arrowright: [1, 0], d: [1, 0],
  };

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (key.startsWith('arrow') || key === ' ') event.preventDefault();
    if (!event.repeat) callbacks.onKeyDown(key);
    if (directionKeys[key]) held.add(key);
  }
  function onKeyUp(event) {
    held.delete(event.key.toLowerCase());
  }
  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  function onPointerDown(event) {
    event.preventDefault();
    const pos = pointerPosition(event);
    callbacks.onPointer(pos.x, pos.y);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    direction() {
      let x = 0;
      let y = 0;
      for (const key of held) {
        const vector = directionKeys[key];
        if (vector) {
          x += vector[0];
          y += vector[1];
        }
      }
      return { x: Math.sign(x), y: Math.sign(y) };
    },
    clearHeld() {
      held.clear();
    },
  };
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
