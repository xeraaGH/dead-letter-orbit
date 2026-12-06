// Keyboard and mouse for the tug: WASD/arrows burn, holding the mouse
// burns toward the cursor, SPACE scans, E docks, TAB re-plots the route.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = {
    thrustX: 0, thrustY: 0, brake: false, burnToward: null,
    mouse: { x: 0, y: 0, down: false },
  };

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ') hooks.onScan();
    if (k === 'e') hooks.onDock();
    if (k === 'tab') hooks.onReplot();
    if (k === 'm') hooks.onMute();
    if (k === 'enter') hooks.onConfirm();
    if (k === 'r') hooks.onRestart();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('pointermove', (e) => { input.mouse.x = e.clientX; input.mouse.y = e.clientY; });
  canvas.addEventListener('pointerdown', (e) => {
    input.mouse.down = true; input.mouse.x = e.clientX; input.mouse.y = e.clientY;
    hooks.onPointerDown(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', () => { input.mouse.down = false; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); hooks.onZoom(e.deltaY < 0 ? 1.12 : 0.89); }, { passive: false });

  // Called once per frame with the world position under the cursor.
  input.poll = (cursorWorld) => {
    input.thrustX = (keys.has('d') || keys.has('arrowright') ? 1 : 0)
      - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    input.thrustY = (keys.has('s') || keys.has('arrowdown') ? 1 : 0)
      - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    input.brake = keys.has('x') || keys.has('shift');
    input.burnToward = input.mouse.down && !input.thrustX && !input.thrustY ? cursorWorld : null;
    return input;
  };
  return input;
}
