// Keyboard + mouse input. Keys are tracked as a live set; the mouse gives
// a world position (canvas is letterboxed, so clicks are scaled in) and a
// click queue the update step consumes for the pulse blast.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };
  let anyKey = false;

  function keyName(e) {
    const k = e.key.toLowerCase();
    if (k === ' ') return 'space';
    return k;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'space'].includes(k)) e.preventDefault();
    if (!e.repeat) { keys.add(k); anyKey = true; }
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());

  function toWorld(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = toWorld(e);
    mouse.x = p.x; mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toWorld(e);
    mouse.x = p.x; mouse.y = p.y; mouse.down = true; mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    keys,
    mouse,
    isDown(...names) { return names.some((n) => keys.has(n)); },
    consumeClick() { const c = mouse.clicked; mouse.clicked = false; return c; },
    consumeAnyKey() { const a = anyKey; anyKey = false; return a; },
  };
}
