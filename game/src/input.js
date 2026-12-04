// Starlight Survey — keyboard and mouse input.
// Tracks held keys (WASD and arrows), one-shot key presses, and mouse
// clicks in world coordinates so the game can set a navigation target.

export function createInput() {
  return {
    keys: { up: false, down: false, left: false, right: false },
    pressed: new Set(), // keys pressed since the last frame was read
    mouse: { x: 0, y: 0, clicked: false, worldX: 0, worldY: 0 },
    wheel: 0,
  };
}

const KEY_MAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

export function bindInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    const mapped = KEY_MAP[event.code];
    if (mapped) {
      input.keys[mapped] = true;
      event.preventDefault();
    }
    if (event.code === 'Space') event.preventDefault();
    if (!event.repeat) input.pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    const mapped = KEY_MAP[event.code];
    if (mapped) input.keys[mapped] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
    input.mouse.clicked = true;
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    input.wheel += event.deltaY > 0 ? 1 : -1;
  }, { passive: false });
  window.addEventListener('blur', () => {
    input.keys.up = input.keys.down = input.keys.left = input.keys.right = false;
  });
}

// True once for a key pressed since the last call; consumes it.
export function wasPressed(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

export function endFrameInput(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
  input.wheel = 0;
}
