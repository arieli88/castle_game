// Keyboard + on-screen touch buttons, merged into one state object.
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyZ: 'jump', KeyK: 'jump', KeyX: 'fire', KeyJ: 'fire', ControlLeft: 'fire', ControlRight: 'fire',
};

export function createInput(root) {
  const s = { left: false, right: false, up: false, down: false, jump: false, fire: false, jumpHit: false, pauseHit: false };
  const press = (k) => { if (k === 'jump' && !s.jump) s.jumpHit = true; s[k] = true; };

  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    const k = KEYS[e.code];
    if (k) { press(k); e.preventDefault(); }
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) s.pauseHit = true;
  });
  addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) s[k] = false; });
  addEventListener('blur', () => { for (const k of Object.values(KEYS)) s[k] = false; });

  root.querySelectorAll('[data-key]').forEach((btn) => {
    const k = btn.dataset.key, ids = new Set();
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.setPointerCapture?.(e.pointerId);
      ids.add(e.pointerId); press(k); btn.classList.add('on');
    });
    const up = (e) => { ids.delete(e.pointerId); if (!ids.size) { s[k] = false; btn.classList.remove('on'); } };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, up));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  s.reset = () => { for (const k of Object.values(KEYS)) s[k] = false; s.jumpHit = s.pauseHit = false; };
  return s;
}
