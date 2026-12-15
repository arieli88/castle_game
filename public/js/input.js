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
      ids.add(e.pointerId); if (!s[k]) navigator.vibrate?.(8); press(k); btn.classList.add('on');
    });
    const up = (e) => { ids.delete(e.pointerId); if (!ids.size) { s[k] = false; btn.classList.remove('on'); } };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, up));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  // joystick: the knob follows the thumb inside the ring; direction from the thumb's angle to its centre; diagonals between 37° and 60°
  const pad = root.querySelector('.pad');
  if (pad) {
    const knob = pad.querySelector('.knob');
    let id = null;
    const set = (on) => { for (const k of ['left', 'right', 'up', 'down']) { if (on[k] && !s[k]) navigator.vibrate?.(8); s[k] = !!on[k]; } };
    const move = (e) => {
      if (e.pointerId !== id) return;
      const r = pad.getBoundingClientRect(), sx = e.clientX - (r.left + r.width / 2), sy = e.clientY - (r.top + r.height / 2), d = Math.hypot(sx, sy);
      // when CSS turns the game -90° (phone upright), screen up is game right
      const rot = getComputedStyle(pad.parentElement).transform !== 'none', dx = rot ? -sy : sx, dy = rot ? sx : sy;
      const c = Math.min(1, r.width * 0.24 / (d || 1));
      knob.style.transform = `translate(${dx * c}px, ${dy * c}px)`;
      if (d < r.width * 0.1) return set({});
      set({ left: dx / d < -0.5, right: dx / d > 0.5, up: dy / d < -0.6, down: dy / d > 0.6 });
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; pad.classList.add('on'); move(e); try { pad.setPointerCapture(id); } catch {} });
    pad.addEventListener('pointermove', move);
    const end = (e) => { if (e.pointerId === id) { id = null; set({}); knob.style.transform = ''; pad.classList.remove('on'); } };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => pad.addEventListener(ev, end));
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  s.reset = () => { for (const k of Object.values(KEYS)) s[k] = false; s.jumpHit = s.pauseHit = false; };
  return s;
}
