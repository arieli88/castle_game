// All characters, enemies, bosses, hazards and items are drawn here with Canvas paths.
// Convention: draw functions get (x, y) = bottom-center (feet) in world units, face = 1 right / -1 left.

export const OUT = '#1a0f2e';
export const TAU = Math.PI * 2;

// ---------- helpers ----------
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
export function rrect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fs(ctx, fill, lw = 2.5) {
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke();
}
function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); }
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
const seg = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l];
function limb(ctx, pts, w, color, outline = true) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (outline) { ctx.strokeStyle = OUT; ctx.lineWidth = w + 3.5; ctx.stroke(); }
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}
export function starPath(ctx, x, y, r1, r2, n = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1, a = rot + (i * Math.PI) / n;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
function glow(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function eye(ctx, ex, ey, rx, ry, iris, opts = {}) {
  if (opts.blink) {
    ctx.beginPath(); ctx.moveTo(ex - rx, ey); ctx.quadraticCurveTo(ex, ey + 2, ex + rx, ey);
    ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke(); return;
  }
  if (opts.x) {
    ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.beginPath();
    ctx.moveTo(ex - rx, ey - ry * 0.6); ctx.lineTo(ex + rx, ey + ry * 0.6);
    ctx.moveTo(ex + rx, ey - ry * 0.6); ctx.lineTo(ex - rx, ey + ry * 0.6); ctx.stroke(); return;
  }
  ell(ctx, ex, ey, rx, ry); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.save(); ctx.clip();
  const lx = opts.lx ?? 0.35, ly = opts.ly ?? 0.1;
  circ(ctx, ex + rx * lx, ey + ry * ly, ry * 0.66); ctx.fillStyle = iris; ctx.fill();
  circ(ctx, ex + rx * lx + 0.3, ey + ry * ly, ry * 0.33); ctx.fillStyle = OUT; ctx.fill();
  circ(ctx, ex + rx * lx - ry * 0.25, ey - ry * 0.28, ry * 0.2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.restore();
  ell(ctx, ex, ey, rx, ry); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke();
}

// ---------- people (heroes & royals) ----------
export const HEROES = {
  boy: { skin: '#f1c19b', hair: '#3b2314', hairStyle: 'spiky', top: '#ff3e6c', pants: '#27407a', shoes: '#ffcf3a', scarf: '#ffd23f', eye: '#2f7de1', outfit: 'hoodie', backpack: '#18b6a3', wand: '#ffd23f' },
  girl: { skin: '#e9b48d', hair: '#8a3b16', hairStyle: 'ponytail', top: '#8b5cf6', pants: '#2b2a6b', skirt: '#ff5fa8', shoes: '#22e4ff', scarf: '#22e4ff', eye: '#1f9d55', outfit: 'hoodie', backpack: '#ffb020', wand: '#22e4ff', accent: '#ff5fa8' },
};
export const ROYALS = {
  princess: { skin: '#f6cfae', hair: '#ffd45c', hairStyle: 'long', top: '#ff7ac8', gown: '#ff7ac8', outfit: 'gown', crown: 'tiara', eye: '#3a7bd5', pants: '#ffffff', shoes: '#ffffff' },
  prince: { skin: '#d9a27c', hair: '#241b33', hairStyle: 'short', top: '#2952d9', pants: '#f3efe6', shoes: '#5b3416', outfit: 'tunic', crown: 'crown', cape: '#d7263d', eye: '#6b3e1e' },
};

export function heroPose(state, phase, t, shooting = false) {
  const P = { bt: -0.08, bs: -0.12, ft: 0.08, fs: 0.03, bu: 0.18, bf: 0.5, fu: -0.12, ff: 0.3, bob: 0, lean: 0 };
  const s = Math.sin(phase), c = Math.cos(phase);
  if (state === 'run') {
    P.ft = 0.78 * s; P.fs = P.ft - (0.15 + 1.05 * Math.max(0, c));
    P.bt = -0.78 * s; P.bs = P.bt - (0.15 + 1.05 * Math.max(0, -c));
    P.fu = -0.75 * s; P.ff = P.fu + 1.35; P.bu = 0.75 * s; P.bf = P.bu + 1.35;
    P.bob = -Math.abs(c) * 3; P.lean = 0.09;
  } else if (state === 'idle') {
    const b = Math.sin(t * 3);
    P.bob = b * 0.8; P.fu = -0.15 + b * 0.05; P.bu = 0.15 - b * 0.05;
  } else if (state === 'jump') {
    P.ft = 1.05; P.fs = -0.25; P.bt = -0.2; P.bs = -1.1;
    P.fu = 2.45; P.ff = 2.85; P.bu = -2.25; P.bf = -2.6; P.lean = 0.05;
  } else if (state === 'fall') {
    P.ft = 0.45; P.fs = 0.05; P.bt = -0.3; P.bs = -0.55;
    P.fu = 1.9 + s * 0.1; P.ff = 2.3; P.bu = -1.9; P.bf = -2.3;
  } else if (state === 'climb') {
    P.fu = 2.85 + 0.35 * s; P.ff = 3.1 + 0.3 * s; P.bu = 2.85 - 0.35 * s; P.bf = 3.1 - 0.3 * s;
    P.ft = 0.45 + 0.55 * Math.max(0, s); P.fs = P.ft - 0.25 - 1.3 * Math.max(0, s);
    P.bt = 0.45 + 0.55 * Math.max(0, -s); P.bs = P.bt - 0.25 - 1.3 * Math.max(0, -s);
  } else if (state === 'crouch') { // kneeling crawl: front knee up, back knee on the ground
    P.bob = 18; P.lean = 0.3;
    P.ft = 1.3 + 0.18 * s; P.fs = 0; P.bt = 0.3 - 0.18 * s; P.bs = -1.57;
    P.fu = 0.9; P.ff = 1.5; P.bu = 0.6; P.bf = 1.2;
  } else if (state === 'hurt') {
    P.fu = 2.0; P.ff = 2.7; P.bu = -2.0; P.bf = -2.7; P.ft = 0.5; P.fs = 0; P.bt = -0.4; P.bs = -0.8; P.lean = -0.25;
  } else if (state === 'wave') {
    P.fu = 2.65 + Math.sin(t * 9) * 0.3; P.ff = 3.05 + Math.sin(t * 9 + 0.5) * 0.35;
  } else if (state === 'cheer') {
    const h = Math.abs(Math.sin(t * 7));
    P.fu = 2.7; P.ff = 3.0; P.bu = -2.7; P.bf = -3.0; P.bob = -h * 4;
  }
  if (shooting === 'up' && state !== 'climb') { P.fu = 2.95; P.ff = 3.05; }
  else if (shooting && state !== 'climb') { P.fu = 1.5; P.ff = 1.6; }
  return P;
}

function drawScarf(ctx, p, t, speed, col) {
  const sp = Math.min(1, speed / 260), amp = 0.8 + sp * 2.6;
  const pts = [[p[0] - 2, p[1] + 1]];
  let x = p[0] - 2, y = p[1] + 1;
  for (let i = 1; i <= 6; i++) {
    x -= 1.4 + sp * 4.6; y += 3.6 - sp * 3.3 + Math.sin(t * (6 + sp * 8) - i * 0.95) * amp;
    pts.push([x, y]);
  }
  limb(ctx, pts, 5, col);
  limb(ctx, pts.slice(0, 4).map(([a, b], i) => [a + 1, b + 3 + i]), 4, shade(col, -0.15));
}
function drawCape(ctx, sh, t, speed, col) {
  const sp = Math.min(1, speed / 260);
  ctx.beginPath();
  ctx.moveTo(sh[0] - 8, sh[1]);
  ctx.lineTo(sh[0] + 4, sh[1]);
  const by = sh[1] + 50 - sp * 10;
  for (let i = 0; i <= 5; i++) {
    const k = i / 5;
    ctx.lineTo(sh[0] + 2 - k * (22 + sp * 18), by + Math.sin(t * 9 + k * 5) * (2 + sp * 4) - k * sp * 8);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(sh[0], sh[1], sh[0] - 20, by);
  g.addColorStop(0, col); g.addColorStop(1, shade(col, -0.4));
  fs(ctx, g);
}
function drawLeg(ctx, hip, ta, sa, c, back) {
  const knee = seg(hip, ta, 16), foot = seg(knee, sa, 16);
  if (c.peg && !back) { // wooden leg
    limb(ctx, [knee, [foot[0], foot[1] + 3]], 5, '#a8703f'); limb(ctx, [hip, knee], 9, c.pants);
    rrect(ctx, knee[0] - 5.5, knee[1] - 2, 11, 6, 2); fs(ctx, '#6b3f22', 1.8);
    return;
  }
  if (c.barefoot) { // torn shorts, bare legs and feet
    const skin = back ? shade(c.skin, -0.25) : c.skin, cloth = back ? shade(c.pants, -0.28) : c.pants;
    limb(ctx, [hip, knee, foot], 7.5, skin);
    ctx.save(); ctx.translate(foot[0], foot[1]); ctx.rotate(Math.max(-0.7, Math.min(0.7, -sa * 0.55))); rrect(ctx, -4, -2.5, 13, 6, 3); fs(ctx, skin, 1.8); ctx.restore();
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(-ta);
    ctx.beginPath(); ctx.moveTo(-6, -1); ctx.lineTo(6, -1); ctx.lineTo(6.5, 13); ctx.lineTo(3.5, 10); ctx.lineTo(1, 15); ctx.lineTo(-2, 11); ctx.lineTo(-5, 14.5); ctx.closePath(); fs(ctx, cloth, 1.8);
    ctx.restore();
    return;
  }
  limb(ctx, [hip, knee, foot], 9, back ? shade(c.pants, -0.28) : c.pants);
  ctx.save(); ctx.translate(foot[0], foot[1]); ctx.rotate(Math.max(-0.7, Math.min(0.7, -sa * 0.55)));
  rrect(ctx, -5, -3.5, 15, 7.5, 3.5); fs(ctx, back ? shade(c.shoes, -0.25) : c.shoes, 2);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-4, 2, 13, 1.6);
  ctx.restore();
}
function drawArm(ctx, sh, ua, fa, c, front, o) {
  const el = seg(sh, ua, 13), hand = seg(el, fa, 12);
  limb(ctx, [sh, el, hand], 8, front ? c.top : shade(c.top, -0.28));
  if (front && c.wand) {
    const tip = seg(hand, fa, 17);
    limb(ctx, [hand, tip], 3, '#6b3b1f');
    const hue = ((o.t || 0) * 220) % 360;
    glow(ctx, tip[0], tip[1], o.shooting ? 18 : 11, `hsla(${hue},100%,70%,1)`, 0.9);
    starPath(ctx, tip[0], tip[1], o.shooting ? 6 : 4.5, 2, 5, (o.t || 0) * 4);
    fs(ctx, c.wand, 1.4);
  }
  if (front && c.pointer) { // teacher's pointer stick
    const tip = seg(hand, fa, 44);
    limb(ctx, [hand, tip], 2.6, '#8a5a30'); circ(ctx, tip[0], tip[1], 2.6); fs(ctx, '#e0142f', 1);
  }
  circ(ctx, hand[0], hand[1], 4.3); fs(ctx, front ? c.skin : shade(c.skin, -0.15), 2);
}
function drawTorso(ctx, hip, sh, c, t) {
  const [hx, hy] = hip, [sx, sy] = sh, my = (hy + sy) / 2;
  if (c.outfit === 'hoodie') { ell(ctx, sx - 7, sy + 1, 7, 4.5); fs(ctx, shade(c.top, -0.12), 2); }
  ctx.beginPath();
  ctx.moveTo(hx - 9, hy + 3);
  ctx.quadraticCurveTo(hx - 12, my, sx - 11, sy + 3);
  ctx.quadraticCurveTo(sx - 6, sy - 3, sx + 1, sy - 3);
  ctx.quadraticCurveTo(sx + 9, sy - 2, sx + 12, sy + 4);
  ctx.quadraticCurveTo(hx + 13, my, hx + 10, hy + 3);
  ctx.closePath();
  const g = ctx.createLinearGradient(hx - 12, 0, hx + 12, 0);
  g.addColorStop(0, shade(c.top, -0.3)); g.addColorStop(0.6, c.top); g.addColorStop(1, shade(c.top, 0.25));
  fs(ctx, g);
  if (c.outfit === 'hoodie') {
    ctx.beginPath(); ctx.moveTo(hx - 3, hy - 2); ctx.quadraticCurveTo(hx + 5, hy - 12, hx + 11, hy - 3);
    ctx.lineWidth = 1.6; ctx.strokeStyle = shade(c.top, -0.35); ctx.stroke();
    starPath(ctx, sx + 5, sy + 11, 5, 2.2); fs(ctx, '#ffe066', 1.3);
    if (c.backpack) { // strap
      ctx.beginPath(); ctx.moveTo(sx - 2, sy - 1); ctx.quadraticCurveTo(sx + 4, my, hx - 6, hy - 3);
      ctx.lineWidth = 3.2; ctx.strokeStyle = shade(c.backpack, -0.3); ctx.stroke();
    }
    ctx.fillStyle = shade(c.pants, -0.3); ctx.fillRect(hx - 9, hy - 1, 19, 3.5);
  } else if (c.outfit === 'jacket') {
    const open = c.tie === 'none' ? 4 : 0; // no tie: a wider white shirt shows
    ctx.beginPath(); ctx.moveTo(sx - 4 - open, sy - 2); ctx.lineTo(sx + 7 + open, sy - 2); ctx.lineTo(sx + 2, sy + 15 + open * 2); ctx.closePath(); fs(ctx, '#ffffff', 1.4);
    if (c.tie !== 'none') { ctx.beginPath(); ctx.moveTo(sx + 1.5, sy - 1); ctx.lineTo(sx + 4, sy + 4); ctx.lineTo(sx + 3, sy + 16); ctx.lineTo(sx + 1, sy + 4); ctx.closePath(); fs(ctx, c.tie || '#d7263d', 1.2); }
    ctx.strokeStyle = shade(c.top, -0.4); ctx.lineWidth = 1.6; ctx.beginPath();
    ctx.moveTo(sx - 5, sy - 1); ctx.lineTo(sx - 1, sy + 16); ctx.lineTo(hx - 2, hy); ctx.moveTo(sx + 8, sy - 1); ctx.lineTo(sx + 5, sy + 16); ctx.stroke();
    ctx.fillStyle = shade(c.pants, -0.3); ctx.fillRect(hx - 9, hy - 1, 19, 3);
  } else if (c.outfit === 'toga') { // ragged cloth over one shoulder (or straight across), rope belt, torn hem
    ctx.beginPath();
    if (c.straightToga) { ctx.moveTo(sx - 11, sy + 4); ctx.lineTo(sx + 12, sy + 4); } else { ctx.moveTo(sx - 10, sy + 14); ctx.lineTo(sx + 2, sy - 4); ctx.lineTo(sx + 11, sy + 1); }
    ctx.lineTo(hx + 12, hy); ctx.lineTo(hx + 13, hy + 9);
    [[9, 6], [6, 12], [2, 7], [-2, 13], [-6, 8], [-9, 12], [-12, 7]].forEach(([a, b]) => ctx.lineTo(hx + a, hy + b));
    ctx.lineTo(hx - 10, hy); ctx.closePath(); fs(ctx, c.toga, 2);
    ctx.strokeStyle = shade(c.toga, -0.3); ctx.lineWidth = 1.3; ctx.beginPath();
    ctx.moveTo(sx + 3, sy + 2); ctx.lineTo(hx - 4, hy - 3); ctx.moveTo(sx + 8, sy + 5); ctx.lineTo(hx + 3, hy - 3); ctx.moveTo(hx - 3, hy + 2); ctx.lineTo(hx - 5, hy + 8); ctx.moveTo(hx + 5, hy + 2); ctx.lineTo(hx + 6, hy + 9); ctx.stroke();
    rrect(ctx, hx + 2, hy - 13, 6, 6, 1); ctx.fillStyle = shade(c.toga, -0.18); ctx.fill(); ctx.setLineDash([1.5, 1.5]); ctx.stroke(); ctx.setLineDash([]); // patch
    limb(ctx, [[hx - 10, hy - 2], [hx + 11, hy - 2]], 2.4, '#a8703f'); limb(ctx, [[hx + 6, hy - 2], [hx + 8, hy + 6]], 1.8, '#a8703f');
  } else if (c.outfit === 'overalls') { // shirt under denim bib and straps
    ctx.beginPath(); ctx.moveTo(hx - 9.5, hy + 3); ctx.lineTo(hx - 9, my + 1); ctx.lineTo(hx + 11, my + 1); ctx.lineTo(hx + 10, hy + 3); ctx.closePath(); fs(ctx, c.pants, 1.8);
    ctx.strokeStyle = c.pants; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(hx - 6, my + 1); ctx.lineTo(sx - 5, sy); ctx.moveTo(hx + 8, my + 1); ctx.lineTo(sx + 6, sy); ctx.stroke();
    for (const bx of [-6, 8]) { circ(ctx, hx + bx, my + 2, 1.6); ctx.fillStyle = '#ffd23f'; ctx.fill(); }
  } else if (c.outfit === 'startup') { // t-shirt with a code logo and a badge on a lanyard
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.beginPath();
    ctx.moveTo(sx - 1, sy + 7); ctx.lineTo(sx - 4, sy + 10); ctx.lineTo(sx - 1, sy + 13); ctx.moveTo(sx + 6, sy + 7); ctx.lineTo(sx + 9, sy + 10); ctx.lineTo(sx + 6, sy + 13); ctx.moveTo(sx + 4, sy + 6); ctx.lineTo(sx + 1, sy + 14); ctx.stroke();
    ctx.strokeStyle = '#22e4ff'; ctx.beginPath(); ctx.moveTo(sx - 4, sy - 2); ctx.lineTo(sx + 2, sy + 15); ctx.lineTo(sx + 7, sy - 2); ctx.stroke();
    rrect(ctx, sx - 2, sy + 15, 8, 9, 1.5); fs(ctx, '#ffffff', 1.3); ctx.fillStyle = '#ff3e6c'; ctx.fillRect(sx - 0.5, sy + 17, 5, 2);
  } else if (c.outfit === 'tunic') {
    ctx.beginPath(); ctx.moveTo(hx - 10, hy - 2); ctx.lineTo(hx + 11, hy - 2); ctx.lineTo(hx + 14, hy + 9); ctx.lineTo(hx - 13, hy + 9); ctx.closePath();
    fs(ctx, shade(c.top, -0.1), 2);
    ctx.fillStyle = '#ffcc33'; ctx.fillRect(hx - 10, hy - 4, 21, 4);
    ctx.strokeStyle = '#ffcc33'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx + 1, sy - 2); ctx.lineTo(sx + 1, hy - 4); ctx.stroke();
    for (let i = 0; i < 3; i++) { circ(ctx, sx + 1, sy + 6 + i * 7, 1.5); ctx.fillStyle = '#ffcc33'; ctx.fill(); }
  } else if (c.outfit === 'gown') {
    const sway = Math.sin(t * 3) * 2;
    ctx.beginPath(); ctx.moveTo(hx - 9, hy - 6); ctx.lineTo(hx + 10, hy - 6);
    ctx.quadraticCurveTo(hx + 18, hy + 10, hx + 22 + sway, 38 + hy);
    for (let i = 0; i <= 6; i++) ctx.lineTo(hx + 22 + sway - i * 7.3, 38 + hy + (i % 2 ? 3 : 0));
    ctx.quadraticCurveTo(hx - 18, hy + 10, hx - 9, hy - 6); ctx.closePath();
    const gg = ctx.createLinearGradient(0, hy - 6, 0, hy + 40);
    gg.addColorStop(0, shade(c.gown, 0.2)); gg.addColorStop(1, shade(c.gown, -0.25));
    fs(ctx, gg);
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(hx + i * 4, hy); ctx.lineTo(hx + i * 10 + sway, hy + 34); ctx.stroke(); }
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(hx - 9, hy - 8, 19, 3);
  }
  if (c.skirt) {
    ctx.beginPath(); ctx.moveTo(hx - 10, hy - 3); ctx.lineTo(hx + 11, hy - 3); ctx.lineTo(hx + 15, hy + 10); ctx.lineTo(hx - 14, hy + 10); ctx.closePath();
    fs(ctx, c.skirt, 2);
    ctx.strokeStyle = shade(c.skirt, -0.3); ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx + i * 4, hy - 1); ctx.lineTo(hx + i * 5.4, hy + 9); ctx.stroke(); }
  }
}
function drawBackpack(ctx, sh, c) {
  rrect(ctx, sh[0] - 21, sh[1] + 1, 11, 24, 4); fs(ctx, c.backpack);
  rrect(ctx, sh[0] - 23, sh[1] + 12, 7, 10, 2.5); fs(ctx, shade(c.backpack, -0.2), 1.8);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(sh[0] - 19, sh[1] + 3, 2, 18);
}
function drawHair(ctx, x, y, c, t, front, speed) {
  const g = ctx.createLinearGradient(x, y - 20, x, y + 8);
  g.addColorStop(0, shade(c.hair, 0.25)); g.addColorStop(1, shade(c.hair, -0.2));
  if (c.hairStyle === 'spiky') {
    if (!front) return;
    const P = [[-13, 7], [-15, 0], [-21, -6], [-15, -9], [-19, -17], [-9, -15], [-7, -25], [0, -17], [7, -24], [8, -16], [17, -17], [13, -10], [18, -5], [11, -6], [9, -1], [5, -6], [2, -1], [-1, -6], [-5, 1], [-8, -2], [-9, 5]];
    ctx.beginPath(); P.forEach(([a, b], i) => (i ? ctx.lineTo(x + a, y + b) : ctx.moveTo(x + a, y + b))); ctx.closePath();
    fs(ctx, g, 2.2);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 3, y - 15); ctx.lineTo(x + 4, y - 12); ctx.moveTo(x - 10, y - 10); ctx.lineTo(x - 5, y - 9); ctx.stroke();
    return;
  }
  if (!front) { // things behind the head
    if (c.hairStyle === 'ponytail') {
      const a = Math.sin(t * 7) * 0.25 + Math.min(1, speed / 260) * 0.6;
      const L = 24, tx = x - 12 - Math.cos(a) * L, ty = y - 10 + Math.sin(0.9 - a * 0.8) * L;
      ctx.beginPath(); ctx.moveTo(x - 10, y - 15);
      ctx.quadraticCurveTo(x - 26, y - 18, tx, ty);
      ctx.quadraticCurveTo(x - 20, y - 2, x - 13, y - 6); ctx.closePath();
      fs(ctx, g, 2.2);
      circ(ctx, x - 12, y - 11, 3.2); fs(ctx, c.accent || '#ff5fa8', 1.6);
    } else if (c.hairStyle === 'long') {
      const sw = Math.sin(t * 2.5) * 2;
      ctx.beginPath(); ctx.moveTo(x - 12, y - 12);
      ctx.quadraticCurveTo(x - 22, y + 10, x - 16 + sw, y + 34);
      ctx.lineTo(x + 2 + sw, y + 30); ctx.quadraticCurveTo(x + 4, y + 14, x + 6, y + 2); ctx.closePath();
      fs(ctx, g, 2.2);
    }
    return;
  }
  // front cap + bangs
  ctx.beginPath(); ctx.moveTo(x - 14, y + 6);
  ctx.quadraticCurveTo(x - 18, y - 12, x - 2, y - 17);
  ctx.quadraticCurveTo(x + 14, y - 18, x + 16, y - 4);
  const bangs = c.hairStyle === 'short' ? [[12, -7], [8, -4], [4, -8], [-2, -5], [-6, 0], [-9, 6]] : [[12, -5], [10, 0], [7, -6], [4, -1], [1, -7], [-3, -2], [-7, 3], [-10, 8]];
  bangs.forEach(([a, b]) => ctx.lineTo(x + a, y + b));
  ctx.closePath(); fs(ctx, g, 2.2);
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y - 2, 12, -2.2, -1.4); ctx.stroke();
  if (c.hairStyle === 'ponytail') { starPath(ctx, x + 7, y - 13, 3.6, 1.6); fs(ctx, '#ffe066', 1.2); }
}
function drawCrown(ctx, x, y, kind, t) {
  if (kind === 'tiara') {
    ctx.beginPath(); ctx.moveTo(x - 9, y - 14); ctx.lineTo(x - 6, y - 21); ctx.lineTo(x - 2, y - 17); ctx.lineTo(x + 1, y - 25); ctx.lineTo(x + 4, y - 17); ctx.lineTo(x + 8, y - 21); ctx.lineTo(x + 10, y - 14); ctx.closePath();
    fs(ctx, '#ffd23f', 1.6);
    circ(ctx, x + 1, y - 19, 2); ctx.fillStyle = `hsl(${(t * 120) % 360},90%,65%)`; ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(x - 11, y - 14); ctx.lineTo(x - 12, y - 26); ctx.lineTo(x - 6, y - 20); ctx.lineTo(x, y - 29); ctx.lineTo(x + 6, y - 20); ctx.lineTo(x + 12, y - 26); ctx.lineTo(x + 11, y - 14); ctx.closePath();
    fs(ctx, '#ffd23f', 1.8);
    ['#ff3e6c', '#22e4ff', '#7cff6b'].forEach((col, i) => { circ(ctx, x - 6 + i * 6, y - 17, 1.8); ctx.fillStyle = col; ctx.fill(); });
  }
}
function drawHead(ctx, x, y, c, o) {
  const t = o.t || 0;
  rrect(ctx, x - 4, y + 9, 8, 9, 2); fs(ctx, shade(c.skin, -0.1), 2);
  drawHair(ctx, x, y, c, t, false, o.speed || 0);
  ell(ctx, x, y, 13.5, 14.5);
  const g = ctx.createRadialGradient(x + 5, y - 6, 2, x, y, 16);
  g.addColorStop(0, shade(c.skin, 0.25)); g.addColorStop(0.7, c.skin); g.addColorStop(1, shade(c.skin, -0.15));
  fs(ctx, g);
  ell(ctx, x - 4, y + 1, 3, 4); fs(ctx, shade(c.skin, -0.05), 1.6);
  // nose
  ctx.beginPath(); ctx.moveTo(x + 12.8, y - 1); ctx.quadraticCurveTo(x + 17, y + 2.5, x + 12.6, y + 4);
  ctx.fillStyle = c.skin; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke();
  // blush
  ell(ctx, x + 5, y + 5, 3.2, 1.8); ctx.fillStyle = 'rgba(255,90,120,.35)'; ctx.fill();
  const ex = o.expression || 'happy';
  const blink = o.blink, hurt = ex === 'hurt';
  eye(ctx, x + 5, y - 2, 3.4, 4.6, c.eye, { blink, x: hurt });
  eye(ctx, x + 11.2, y - 2, 2.2, 4.3, c.eye, { blink, x: hurt, lx: 0.2 });
  // brows
  const browCol = shade(c.hair, -0.35);
  ctx.strokeStyle = browCol; ctx.lineWidth = 2.1; ctx.lineCap = 'round'; ctx.beginPath();
  if (ex === 'focus') { ctx.moveTo(x + 2, y - 9); ctx.lineTo(x + 8, y - 6.5); ctx.moveTo(x + 10, y - 7); ctx.lineTo(x + 13, y - 8.5); }
  else if (hurt || ex === 'scared') { ctx.moveTo(x + 2, y - 7); ctx.lineTo(x + 8, y - 9.5); ctx.moveTo(x + 10, y - 9.5); ctx.lineTo(x + 13, y - 7.5); }
  else { ctx.moveTo(x + 2, y - 8.5); ctx.quadraticCurveTo(x + 5, y - 10.5, x + 8, y - 8.5); ctx.moveTo(x + 10, y - 8.5); ctx.lineTo(x + 13, y - 9); }
  ctx.stroke();
  // mouth
  ctx.lineWidth = 1.7; ctx.strokeStyle = OUT;
  if (ex === 'wow' || hurt || ex === 'scared') {
    ell(ctx, x + 9, y + 8, 2.3, hurt ? 2 : 3); ctx.fillStyle = '#7a1f2b'; ctx.fill(); ctx.stroke();
  } else if (ex === 'focus') {
    ctx.beginPath(); ctx.moveTo(x + 6, y + 8); ctx.lineTo(x + 11.5, y + 7); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(x + 5.5, y + 6.5); ctx.quadraticCurveTo(x + 9, y + 11, x + 12.5, y + 6);
    ctx.closePath(); ctx.fillStyle = '#7a1f2b'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 6.5, y + 6.6, 5, 1.4);
  }
  if (c.glasses) {
    ctx.lineWidth = 1.7; ctx.strokeStyle = OUT; ctx.fillStyle = 'rgba(190,230,255,.35)';
    circ(ctx, x + 5, y - 2, 5); ctx.fill(); ctx.stroke();
    circ(ctx, x + 11.6, y - 2, 3.6); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 10, y - 3); ctx.lineTo(x + 8, y - 3); ctx.moveTo(x, y - 2); ctx.lineTo(x - 4, y - 1); ctx.stroke();
  }
  if (c.stubble) { // short dots along the jaw and over the lip
    ctx.save(); ell(ctx, x, y, 13, 14); ctx.clip(); ctx.fillStyle = 'rgba(20,14,20,.2)'; ctx.beginPath(); ctx.moveTo(x - 6, y + 2); ctx.quadraticCurveTo(x, y + 7, x + 5, y + 4.5); ctx.lineTo(x + 14, y + 4.5); ctx.lineTo(x + 14, y + 16); ctx.lineTo(x - 8, y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#120c12';
    for (const [a, b] of [[-5, 5], [-3, 8], [-1, 6], [0, 10], [2, 8], [3, 12], [5, 11.5], [7, 13], [9, 12], [11, 10.5], [-2, 11], [1, 13], [4.5, 5], [7, 4.8], [9.5, 4.8], [-4.5, 10], [6, 9.8 + 4], [12, 8]]) ctx.fillRect(x + a, y + b, 1.1, 1.1);
    ctx.restore();
  }
  if (c.beard) { // full beard under the mouth, from ear to chin
    ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.quadraticCurveTo(x - 5, y + 20, x + 6, y + 22); ctx.quadraticCurveTo(x + 15, y + 19, x + 14.5, y + 8);
    ctx.lineTo(x + 12.5, y + 10); ctx.quadraticCurveTo(x + 9, y + 13.5, x + 5, y + 11); ctx.quadraticCurveTo(x + 1, y + 9, x - 1, y + 2); ctx.closePath();
    fs(ctx, c.beard, 1.8);
  }
  if (c.payot) { // sidelock curl in front of the ear
    ctx.strokeStyle = c.hair; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 1, y - 5);
    for (let i = 1; i <= 6; i++) ctx.lineTo(x - 1 + (i % 2 ? 2.6 : -1.4), y - 5 + i * 3.4);
    ctx.stroke();
  }
  drawHair(ctx, x, y, c, t, true, o.speed || 0);
  if (c.hat === 'black') { // wide-brimmed black hat
    ctx.beginPath(); ctx.moveTo(x - 11, y - 11); ctx.lineTo(x - 10, y - 25); ctx.quadraticCurveTo(x + 1, y - 21, x + 12, y - 25); ctx.lineTo(x + 13, y - 11); ctx.closePath(); fs(ctx, '#17141d', 2);
    ctx.fillStyle = '#34303c'; ctx.fillRect(x - 10.5, y - 16, 23, 3.5);
    ell(ctx, x + 1, y - 11, 20, 4.2); fs(ctx, '#17141d', 2);
  } else if (c.hat === 'straw') {
    ctx.beginPath(); ctx.moveTo(x - 11, y - 10); ctx.quadraticCurveTo(x - 10, y - 25, x + 1, y - 25); ctx.quadraticCurveTo(x + 13, y - 25, x + 13, y - 10); ctx.closePath(); fs(ctx, '#e8c25a', 2);
    ctx.fillStyle = c.band || '#d7263d'; ctx.fillRect(x - 10.5, y - 14.5, 23, 3.5);
    ell(ctx, x + 1, y - 10, 22, 4.5); fs(ctx, '#f0d070', 2);
    ctx.strokeStyle = 'rgba(150,105,30,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x + 1, y - 10, 15, 2.6, 0, 0, TAU); ctx.stroke();
  } else if (c.hat === 'police') { // peaked police cap
    ctx.beginPath(); ctx.moveTo(x - 13, y - 9); ctx.quadraticCurveTo(x - 14, y - 24, x + 1, y - 25); ctx.quadraticCurveTo(x + 16, y - 24, x + 14, y - 9); ctx.closePath(); fs(ctx, '#1b2d55', 2);
    ctx.fillStyle = '#e8e8ee'; ctx.fillRect(x - 12, y - 13, 26, 3);
    ell(ctx, x + 13, y - 9, 9, 3, 0.15); fs(ctx, '#0d0d12', 1.8);
    starPath(ctx, x + 2, y - 18, 4, 1.8); fs(ctx, '#ffd23f', 1);
  }
  if (c.crown) drawCrown(ctx, x + 1, y, c.crown, t);
  if (o.gradCap) drawGradCap(ctx, x + 1, y - 13, 1, -0.12);
}

export function drawGradCap(ctx, x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rrect(ctx, -9, -2, 18, 8, 2); fs(ctx, '#1b1530', 2);
  ctx.beginPath(); ctx.moveTo(-19, -3); ctx.lineTo(0, -10); ctx.lineTo(19, -3); ctx.lineTo(0, 4); ctx.closePath(); fs(ctx, '#2a2145', 2);
  circ(ctx, 0, -3, 1.8); ctx.fillStyle = '#ffd23f'; ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(13, 0); ctx.lineTo(14, 9); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(12.5, 8, 3, 5);
  ctx.restore();
}
export function drawDiploma(ctx, x, y, t, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2) * 0.08); ctx.scale(s, s);
  glow(ctx, 0, 0, 60, `hsla(${(t * 80) % 360},100%,65%,1)`, 0.55);
  rrect(ctx, -26, -9, 52, 18, 9); const g = ctx.createLinearGradient(0, -9, 0, 9);
  g.addColorStop(0, '#fffbe8'); g.addColorStop(1, '#e8dcb5'); fs(ctx, g, 2.2);
  ell(ctx, -26, 0, 4, 9); fs(ctx, '#f3e8c6', 1.8); ell(ctx, 26, 0, 4, 9); fs(ctx, '#f3e8c6', 1.8);
  ctx.fillStyle = '#d7263d'; ctx.fillRect(-4, -9.5, 8, 19);
  ctx.beginPath(); ctx.moveTo(-2, 8); ctx.lineTo(-7, 20); ctx.lineTo(-2, 17); ctx.lineTo(1, 21); ctx.lineTo(2, 8); ctx.fill();
  starPath(ctx, 0, 0, 7, 3.4, 8); fs(ctx, '#ffd23f', 1.5);
  ctx.restore();
}
export const LECTURERS = [
  { skin: '#e8b996', hair: '#b9b9c6', hairStyle: 'short', top: '#7a5a3c', pants: '#4a4f5c', shoes: '#2a1a12', eye: '#3a4a6a', outfit: 'jacket', glasses: true, tie: '#2952d9' },
  { skin: '#d9a27c', hair: '#2a1a2e', hairStyle: 'long', top: '#2f6f6a', pants: '#33354a', shoes: '#5b2a2a', eye: '#4a2a1a', outfit: 'jacket', glasses: true, tie: '#ff3e8a' },
];
export function drawLecturer(ctx, x, y, face, t, v = 0, throwing = false) {
  drawPerson(ctx, x, y, face, LECTURERS[v % 2], heroPose('run', t * 6, t, throwing), { t, s: 0.92, speed: 60, expression: 'focus' });
}

export function drawPerson(ctx, x, y, face, c, P, o = {}) {
  const s = o.s || 1, t = o.t || 0;
  ctx.save();
  ctx.translate(x, y); ctx.scale(face * s, s); ctx.rotate(P.lean || 0);
  const bob = P.bob || 0;
  const hip = [0, -36 + bob], sh = [1, -62 + bob];
  if (c.cape) drawCape(ctx, sh, t, o.speed || 0, c.cape);
  if (c.scarf) drawScarf(ctx, [sh[0] - 1, sh[1] - 1], t, o.speed || 0, c.scarf);
  drawArm(ctx, [sh[0] - 3, sh[1] + 2], P.bu, P.bf, c, false, o);
  if (c.backpack) drawBackpack(ctx, sh, c);
  if (c.outfit !== 'gown') {
    drawLeg(ctx, [hip[0] - 3, hip[1]], P.bt, P.bs, c, true);
    drawLeg(ctx, [hip[0] + 3, hip[1]], P.ft, P.fs, c, false);
  }
  drawTorso(ctx, hip, sh, c, t);
  drawHead(ctx, sh[0] + 1, sh[1] - 17, c, o);
  drawArm(ctx, [sh[0] + 3, sh[1] + 2], P.fu, P.ff, c, true, o);
  ctx.restore();
}

export function drawShield(ctx, x, y, t, s = 1) {
  const r = 52 * s, cy = y - 44 * s;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, cy, r * 0.6, x, cy, r);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `hsla(${(t * 160) % 360},100%,65%,.55)`);
  ctx.fillStyle = g; circ(ctx, x, cy, r); ctx.fill();
  ctx.strokeStyle = `hsla(${(t * 160 + 120) % 360},100%,75%,.8)`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, cy, r - 2, t * 3, t * 3 + 2); ctx.stroke();
  ctx.restore();
}

// ---------- walkers ----------
export function drawGoblin(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const st = Math.sin(t * 12);
  limb(ctx, [[-6, -14], [-6 + st * 5, -1]], 6, '#5a3220'); limb(ctx, [[6, -14], [6 - st * 5, -1]], 6, '#6e4029');
  ell(ctx, -6 + st * 5, 0, 5, 3); fs(ctx, '#2c1a12', 1.5); ell(ctx, 6 - st * 5, 0, 5, 3); fs(ctx, '#2c1a12', 1.5);
  ell(ctx, 0, -22, 13, 13); fs(ctx, '#f6e7c8');
  limb(ctx, [[10, -24], [17, -18 + st * 2]], 5, '#f6e7c8');
  eye(ctx, 3, -24, 3.6, 4.2, '#d01d3a'); eye(ctx, 10, -24, 2.6, 4, '#d01d3a', { lx: 0.1 });
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-1, -31); ctx.lineTo(7, -28); ctx.moveTo(9, -28); ctx.lineTo(14, -31); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1, -15); ctx.lineTo(13, -16); ctx.lineTo(11, -12); ctx.lineTo(3, -12); ctx.closePath(); fs(ctx, '#5a0f1f', 1.5);
  ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(3 + i * 3.4, -15.6); ctx.lineTo(4.6 + i * 3.4, -13); ctx.lineTo(6.2 + i * 3.4, -15.8); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-24, -30); ctx.quadraticCurveTo(-22, -58, 2, -58); ctx.quadraticCurveTo(26, -58, 25, -30); ctx.quadraticCurveTo(0, -36, -24, -30); ctx.closePath();
  const g = ctx.createLinearGradient(0, -58, 0, -30); g.addColorStop(0, '#ff5a6e'); g.addColorStop(1, '#b3122e'); fs(ctx, g);
  [[-12, -42, 5], [3, -50, 4], [14, -40, 4.5], [-2, -38, 3]].forEach(([a, b, r]) => { ell(ctx, a, b, r, r * 0.8); ctx.fillStyle = '#fff6e0'; ctx.fill(); });
  ctx.restore();
}
export function drawExamMonster(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const st = Math.sin(t * 13);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(-6 + st * 6, -2); ctx.moveTo(6, -14); ctx.lineTo(6 - st * 6, -2); ctx.stroke();
  ell(ctx, -5 + st * 6, -1, 5, 3); fs(ctx, '#ff3e6c', 1.5); ell(ctx, 7 - st * 6, -1, 5, 3); fs(ctx, '#ff3e6c', 1.5);
  ctx.rotate(Math.sin(t * 6) * 0.06);
  ctx.beginPath(); ctx.moveTo(-17, -56); ctx.lineTo(9, -56); ctx.lineTo(17, -48); ctx.lineTo(17, -12); ctx.lineTo(-17, -12); ctx.closePath(); fs(ctx, '#fffdf4');
  ctx.beginPath(); ctx.moveTo(9, -56); ctx.lineTo(9, -48); ctx.lineTo(17, -48); ctx.closePath(); fs(ctx, '#dcd6c4', 1.5);
  ctx.strokeStyle = '#8fb3ff'; ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-14, -46 + i * 5); ctx.lineTo(14, -46 + i * 5); ctx.stroke(); }
  ctx.strokeStyle = '#ff6b8a'; ctx.beginPath(); ctx.moveTo(-11, -54); ctx.lineTo(-11, -13); ctx.stroke();
  ctx.strokeStyle = '#e0142f'; ctx.lineWidth = 2; circ(ctx, -3, -48, 6); ctx.stroke();
  ctx.fillStyle = '#e0142f'; ctx.font = 'bold 9px Rubik, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('56', -3, -47.5);
  eye(ctx, 2, -34, 4, 4.5, '#111'); eye(ctx, 11, -34, 3, 4.3, '#111', { lx: 0.1 });
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-3, -41); ctx.lineTo(5, -38); ctx.moveTo(8, -38); ctx.lineTo(15, -41); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-3, -24); for (let i = 0; i <= 6; i++) ctx.lineTo(-3 + i * 3, i % 2 ? -20 : -25); ctx.lineTo(15, -18); ctx.lineTo(-3, -18); ctx.closePath(); fs(ctx, '#3d0a14', 1.5);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(17, -30); ctx.lineTo(25, -36 + st * 4); ctx.moveTo(-17, -30); ctx.lineTo(-24, -24 - st * 4); ctx.stroke();
  ctx.restore();
}
export function drawBeetle(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) { const a = Math.sin(t * 14 + i * 2) * 4; ctx.beginPath(); ctx.moveTo(-12 + i * 12, -8); ctx.lineTo(-15 + i * 12 + a, 0); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-24, -6); ctx.quadraticCurveTo(-24, -34, 2, -34); ctx.quadraticCurveTo(24, -34, 24, -6); ctx.closePath();
  const g = ctx.createLinearGradient(0, -34, 0, -6); g.addColorStop(0, '#6b5b8f'); g.addColorStop(1, '#2d2347'); fs(ctx, g);
  const hue = (t * 90) % 360;
  [[-12, -30, 9], [0, -36, 12], [11, -31, 8]].forEach(([a, b, h], i) => {
    ctx.beginPath(); ctx.moveTo(a - 4, b + 4); ctx.lineTo(a, b - h); ctx.lineTo(a + 4, b + 4); ctx.closePath();
    fs(ctx, `hsl(${(hue + i * 60) % 360},95%,65%)`, 1.5);
  });
  glow(ctx, 0, -34, 22, `hsla(${hue},100%,60%,1)`, 0.35);
  ell(ctx, 22, -12, 9, 8); fs(ctx, '#3c3060');
  circ(ctx, 25, -14, 2.4); ctx.fillStyle = '#ff3e3e'; ctx.fill(); glow(ctx, 25, -14, 7, '#ff3e3e', 0.8);
  ctx.restore();
}
export function drawKnight(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const st = Math.sin(t * 9);
  limb(ctx, [[-5, -26], [-5 + st * 6, -13], [-5 + st * 7, -2]], 9, '#8d97ad');
  limb(ctx, [[5, -26], [5 - st * 6, -13], [5 - st * 7, -2]], 9, '#b7c0d3');
  // spear
  limb(ctx, [[16, -72], [18, 0]], 3, '#6b3b1f');
  ctx.beginPath(); ctx.moveTo(13, -72); ctx.lineTo(16.5, -86); ctx.lineTo(20, -72); ctx.closePath(); fs(ctx, '#e6ecf5', 1.8);
  ctx.beginPath(); ctx.moveTo(-13, -26); ctx.lineTo(13, -26); ctx.lineTo(15, -56); ctx.quadraticCurveTo(0, -62, -15, -56); ctx.closePath();
  const g = ctx.createLinearGradient(-15, 0, 15, 0); g.addColorStop(0, '#6c768d'); g.addColorStop(0.55, '#d7deea'); g.addColorStop(1, '#8a94aa'); fs(ctx, g);
  ctx.fillStyle = '#7a1730'; ctx.fillRect(-13, -30, 26, 4);
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(6, -44); ctx.lineTo(0, -36); ctx.lineTo(-6, -44); ctx.closePath(); fs(ctx, '#b3122e', 1.6);
  limb(ctx, [[10, -52], [16, -40], [17, -32]], 7, '#c5cddc');
  rrect(ctx, -12, -82, 24, 24, 8); fs(ctx, g);
  ctx.fillStyle = OUT; ctx.fillRect(-2, -74, 15, 4);
  glow(ctx, 8, -72, 10, '#ff2d55', 0.9); ctx.fillStyle = '#ff5c7a'; ctx.fillRect(3, -73, 8, 2);
  ctx.beginPath(); ctx.moveTo(-4, -82); ctx.quadraticCurveTo(-18, -98 + st * 2, -26, -86); ctx.quadraticCurveTo(-14, -88, -6, -80); ctx.closePath(); fs(ctx, '#ff3e6c', 1.8);
  ctx.restore();
}

// ---------- flyers ----------
export function drawWasp(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const f = Math.sin(t * 40);
  ctx.globalAlpha = 0.65; ell(ctx, -4, -14, 10, 5 + f * 3, -0.5); fs(ctx, '#d7f6ff', 1.5); ell(ctx, 3, -14, 9, 4 + f * 3, -0.2); fs(ctx, '#e8fbff', 1.5); ctx.globalAlpha = 1;
  ell(ctx, -6, 0, 12, 8, 0.2);
  ctx.save(); ctx.clip(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-20, -10, 30, 20); ctx.fillStyle = OUT; for (let i = 0; i < 3; i++) ctx.fillRect(-15 + i * 7, -10, 3.5, 20); ctx.restore();
  ell(ctx, -6, 0, 12, 8, 0.2); ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-17, 3); ctx.lineTo(-25, 6); ctx.lineTo(-16, 7); ctx.closePath(); fs(ctx, '#333', 1.5);
  circ(ctx, 9, -3, 7.5); fs(ctx, '#ffd23f');
  eye(ctx, 11, -4, 3, 3.8, '#d01d3a');
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(11, -10); ctx.quadraticCurveTo(14, -17, 18, -15); ctx.stroke();
  ctx.restore();
}
export function drawClock(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y);
  const f = Math.sin(t * 30), shake = Math.sin(t * 60) * 1.2;
  ctx.save(); ctx.translate(-16, -4); ctx.rotate(-0.4 - f * 0.4); ell(ctx, -10, 0, 14, 6); fs(ctx, '#fff', 1.8); ctx.restore();
  ctx.save(); ctx.translate(16, -4); ctx.rotate(0.4 + f * 0.4); ell(ctx, 10, 0, 14, 6); fs(ctx, '#fff', 1.8); ctx.restore();
  ctx.translate(shake, 0);
  circ(ctx, -10, -18, 6); fs(ctx, '#ffd23f', 2); circ(ctx, 10, -18, 6); fs(ctx, '#ffd23f', 2);
  limb(ctx, [[0, -16], [0, -22]], 3, '#ffd23f');
  circ(ctx, 0, 0, 17); fs(ctx, '#ff3e6c', 2.6);
  circ(ctx, 0, 0, 12.5); fs(ctx, '#fffdf4', 1.6);
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.stroke(); }
  ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * 8) * 9, Math.sin(t * 8) * 9); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * 1.3) * 6, Math.sin(t * 1.3) * 6); ctx.stroke();
  ell(ctx, -5 * face, -4, 2.2, 2.6); ctx.fillStyle = OUT; ctx.fill(); ell(ctx, 5 * face, -4, 2.2, 2.6); ctx.fill();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(-3, -7); ctx.moveTo(9, -9); ctx.lineTo(3, -7); ctx.stroke();
  ctx.fillStyle = '#e0142f'; ctx.font = 'bold 7px Rubik, Arial'; ctx.textAlign = 'center'; ctx.fillText('23:59', 0, 8);
  ctx.restore();
}
export function drawBat(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const f = Math.sin(t * 22);
  for (const sd of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(sd * 14, -14 - f * 10, sd * 30, -8 - f * 14);
    ctx.quadraticCurveTo(sd * 24, -2 - f * 6, sd * 22, 2 - f * 4);
    ctx.quadraticCurveTo(sd * 16, -1, sd * 13, 5);
    ctx.quadraticCurveTo(sd * 8, 0, 0, 4); ctx.closePath();
    fs(ctx, '#3b1d5e', 2);
  }
  ell(ctx, 0, 0, 9, 10); fs(ctx, '#4b2777');
  ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(-7, -16); ctx.lineTo(-2, -9); ctx.moveTo(6, -7); ctx.lineTo(7, -16); ctx.lineTo(2, -9); fs(ctx, '#4b2777', 1.6);
  glow(ctx, -3, -2, 8, '#ff2d7a', 0.9); glow(ctx, 4, -2, 8, '#ff2d7a', 0.9);
  circ(ctx, -3, -2, 2); ctx.fillStyle = '#ffd1e3'; ctx.fill(); circ(ctx, 4, -2, 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(-2, 8); ctx.lineTo(-1, 4); ctx.moveTo(1, 4); ctx.lineTo(2, 8); ctx.lineTo(3, 4); ctx.fill();
  ctx.restore();
}
export function drawGhost(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  glow(ctx, 0, -2, 34, 'rgba(140,220,255,1)', 0.35);
  ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.moveTo(-16, 10); ctx.lineTo(-16, -6); ctx.quadraticCurveTo(-16, -26, 0, -26); ctx.quadraticCurveTo(16, -26, 16, -6); ctx.lineTo(16, 10);
  for (let i = 0; i <= 4; i++) ctx.lineTo(16 - i * 8, 10 + Math.sin(t * 8 + i) * 4 + (i % 2 ? 5 : 0));
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -26, 0, 14); g.addColorStop(0, '#f4fbff'); g.addColorStop(1, '#8fd3ff'); fs(ctx, g, 2.2);
  ctx.globalAlpha = 1;
  ell(ctx, 1, -10, 3.4, 5); ctx.fillStyle = OUT; ctx.fill(); ell(ctx, 9, -10, 3, 4.6); ctx.fill();
  ell(ctx, 5, 0, 3, 4 + Math.sin(t * 5)); ctx.fill();
  ctx.restore();
}

// ---------- bosses ----------
function throwArm(k) { return k <= 0 ? 0.35 : k < 0.5 ? 0.35 + (-2.6 - 0.35) * (k * 2) : -2.6 + (2.1 + 2.6) * ((k - 0.5) * 2); }

export function drawTroll(ctx, x, y, face, t, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const b = Math.sin(t * 2.5) * 2;
  limb(ctx, [[-16, -48], [-20, -24], [-18, -6]], 18, '#3f6b22'); limb(ctx, [[16, -48], [20, -24], [18, -6]], 18, '#4f8a2b');
  ell(ctx, -16, -3, 15, 7); fs(ctx, '#2b4a17'); ell(ctx, 20, -3, 15, 7); fs(ctx, '#3a5f1f');
  const ua = throwArm(k);
  limb(ctx, [[-30, -100 + b], [-40, -74], [-36, -52]], 15, '#3f6b22');
  ell(ctx, 0, -84 + b, 44, 46); const g = ctx.createRadialGradient(10, -100, 10, 0, -84, 50);
  g.addColorStop(0, '#8be05a'); g.addColorStop(1, '#3a6a1f'); fs(ctx, g, 3);
  ell(ctx, 10, -74 + b, 27, 28); fs(ctx, '#b6e88a', 2.2);
  ctx.strokeStyle = 'rgba(60,90,30,.6)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(10, -60 + b - i * 12, 16 - i * 2, 0.4, 2.7); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-40, -50); ctx.lineTo(40, -50); ctx.lineTo(34, -30); ctx.lineTo(18, -38); ctx.lineTo(4, -26); ctx.lineTo(-12, -38); ctx.lineTo(-30, -28); ctx.closePath(); fs(ctx, '#7a4a22', 2.4);
  // head
  const hy = -140 + b;
  ell(ctx, -18, hy - 2, 8, 5, -0.6); fs(ctx, '#5f9f35');
  ell(ctx, 6, hy, 28, 24); const hg = ctx.createRadialGradient(14, hy - 10, 4, 6, hy, 30);
  hg.addColorStop(0, '#9be86a'); hg.addColorStop(1, '#46802a'); fs(ctx, hg, 3);
  ctx.beginPath(); ctx.moveTo(-8, hy - 22); ctx.quadraticCurveTo(0, hy - 40, 4, hy - 22); ctx.quadraticCurveTo(10, hy - 38, 16, hy - 22); fs(ctx, '#3b2314', 2);
  ell(ctx, 22, hy + 2, 8, 6); fs(ctx, '#6fbf45', 2);
  eye(ctx, 8, hy - 8, 4, 4, '#ff2020', { lx: 0.4 }); eye(ctx, 20, hy - 8, 3, 3.6, '#ff2020', { lx: 0.2 });
  ctx.strokeStyle = OUT; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(2, hy - 16); ctx.lineTo(25, hy - 13); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, hy + 10); ctx.quadraticCurveTo(16, hy + (k > 0 ? 24 : 16), 30, hy + 8); ctx.closePath(); fs(ctx, '#4a0d16', 2);
  ctx.beginPath(); ctx.moveTo(6, hy + 11); ctx.lineTo(9, hy + 1); ctx.lineTo(12, hy + 12); ctx.moveTo(22, hy + 11); ctx.lineTo(25, hy + 1); ctx.lineTo(27, hy + 10); fs(ctx, '#fffbe8', 1.6);
  // front arm (throwing)
  const sh = [26, -108 + b], el = seg(sh, ua, 30), hd = seg(el, ua + 0.5, 26);
  limb(ctx, [sh, el, hd], 16, '#5fa035');
  if (k < 0.6) drawBoulder(ctx, hd[0], hd[1] - 6, 18, t);
  circ(ctx, hd[0], hd[1], 10); fs(ctx, '#5fa035', 2.5);
  ctx.restore();
}
export function drawProf(ctx, x, y, face, t, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face * 1.8, 1.8);
  const b = Math.sin(t * 2) * 1;
  limb(ctx, [[-5, -36], [-6, -18], [-6, -3]], 10, '#3c404b'); limb(ctx, [[5, -36], [6, -18], [6, -3]], 10, '#555b69');
  rrect(ctx, -12, -5, 13, 6, 3); fs(ctx, '#111', 1.6); rrect(ctx, 1, -5, 14, 6, 3); fs(ctx, '#1d1d1d', 1.6);
  // back arm: stack of exams
  limb(ctx, [[-9, -58 + b], [-14, -44], [-8, -34]], 8, '#6e4a33');
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(-6, -36 - i * 2.5); ctx.rotate((i % 2 ? 0.06 : -0.05)); rrect(ctx, -9, -2, 18, 3, 1); fs(ctx, i === 3 ? '#fff' : '#f1ecdc', 1); ctx.restore(); }
  // body
  ctx.beginPath(); ctx.moveTo(-12, -32); ctx.quadraticCurveTo(-15, -50, -10, -62 + b); ctx.lineTo(12, -62 + b); ctx.quadraticCurveTo(20, -46, 13, -32); ctx.closePath();
  const g = ctx.createLinearGradient(-14, 0, 16, 0); g.addColorStop(0, '#5e3d27'); g.addColorStop(0.6, '#8a5a3b'); g.addColorStop(1, '#a67352'); fs(ctx, g);
  ctx.strokeStyle = 'rgba(40,20,10,.35)'; ctx.lineWidth = 0.8;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-12 + i * 4.5, -60); ctx.lineTo(-14 + i * 5, -33); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-2, -62 + b); ctx.lineTo(6, -62 + b); ctx.lineTo(3, -46); ctx.closePath(); fs(ctx, '#fff', 1.2);
  ctx.beginPath(); ctx.moveTo(2, -60 + b); ctx.lineTo(4.5, -54); ctx.lineTo(3, -42); ctx.lineTo(1, -54); ctx.closePath(); fs(ctx, '#d7263d', 1.2);
  // head
  const hx = 2, hy = -76 + b;
  rrect(ctx, hx - 3.5, hy + 9, 7, 7, 2); fs(ctx, '#e9b892', 1.6);
  for (const [a, bb, r] of [[-12, -2, 6], [-14, 4, 5], [-10, 9, 5], [-9, -8, 5]]) { circ(ctx, hx + a, hy + bb, r); fs(ctx, '#f4f4f4', 1.6); }
  ell(ctx, hx, hy, 13, 14);
  const hg = ctx.createRadialGradient(hx + 4, hy - 8, 1, hx, hy, 15); hg.addColorStop(0, '#ffe2c8'); hg.addColorStop(1, '#d99e78'); fs(ctx, hg);
  ell(ctx, hx + 2, hy - 10, 5, 2.5, -0.3); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
  // beard & mustache
  ctx.beginPath(); ctx.moveTo(hx - 6, hy + 3); ctx.quadraticCurveTo(hx + 2, hy + (k > 0 ? 22 : 18), hx + 13, hy + 4); ctx.quadraticCurveTo(hx + 6, hy + 8, hx - 6, hy + 3); fs(ctx, '#f4f4f4', 1.6);
  if (k > 0) { ell(ctx, hx + 7, hy + 9, 3, 3.5); ctx.fillStyle = '#4a0d16'; ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(hx + 1, hy + 4); ctx.quadraticCurveTo(hx + 8, hy, hx + 15, hy + 5); ctx.quadraticCurveTo(hx + 8, hy + 3, hx + 1, hy + 4); fs(ctx, '#fff', 1.4);
  ctx.beginPath(); ctx.moveTo(hx + 12.6, hy - 2); ctx.quadraticCurveTo(hx + 18, hy + 1, hx + 13, hy + 3); ctx.fillStyle = '#e9b892'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; ctx.stroke();
  // glasses
  ctx.lineWidth = 1.8; ctx.strokeStyle = OUT;
  circ(ctx, hx + 5, hy - 4, 4.2); ctx.fillStyle = 'rgba(190,230,255,.5)'; ctx.fill(); ctx.stroke();
  circ(ctx, hx + 13, hy - 4, 3.4); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx + 9.2, hy - 4); ctx.lineTo(hx + 9.8, hy - 4); ctx.moveTo(hx + 1, hy - 4); ctx.lineTo(hx - 5, hy - 2); ctx.stroke();
  circ(ctx, hx + 5.5, hy - 3.5, 1.4); ctx.fillStyle = OUT; ctx.fill(); circ(ctx, hx + 13.3, hy - 3.5, 1.2); ctx.fill();
  const gl = (Math.sin(t * 3) + 1) / 2;
  ctx.strokeStyle = `rgba(255,255,255,${gl})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hx + 3, hy - 7); ctx.lineTo(hx + 6, hy - 6); ctx.stroke();
  ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx + 1, hy - 11); ctx.lineTo(hx + 9, hy - 8.5); ctx.moveTo(hx + 10.5, hy - 9); ctx.lineTo(hx + 16, hy - 11); ctx.stroke();
  // throwing arm with a book
  const ua = throwArm(k), sh = [8, -58 + b], el = seg(sh, ua, 12), hd = seg(el, ua + 0.6, 11);
  limb(ctx, [sh, el, hd], 8, '#8a5a3b');
  if (k < 0.6) drawBook(ctx, hd[0], hd[1] - 5, 9, t * 2, 200);
  circ(ctx, hd[0], hd[1], 3.8); fs(ctx, '#e9b892', 1.6);
  ctx.restore();
}
export function drawGolem(ctx, x, y, face, t, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const b = Math.sin(t * 2) * 2, hue = (t * 60) % 360;
  for (let i = 0; i < 5; i++) { const a = t * 1.5 + (i * TAU) / 5; const rx = Math.cos(a) * 62, ry = -90 + Math.sin(a) * 20; ctx.beginPath(); ctx.moveTo(rx - 5, ry); ctx.lineTo(rx, ry - 6); ctx.lineTo(rx + 6, ry + 1); ctx.lineTo(rx, ry + 5); ctx.closePath(); fs(ctx, '#5d5577', 1.5); }
  const rock = (pts, col) => { ctx.beginPath(); pts.forEach(([a, c], i) => (i ? ctx.lineTo(a, c) : ctx.moveTo(a, c))); ctx.closePath(); fs(ctx, col, 3); };
  rock([[-28, -50], [-12, -52], [-10, 0], [-34, 0]], '#4c4466'); rock([[10, -52], [28, -50], [32, 0], [8, 0]], '#5d5577');
  rock([[-40, -50], [-46, -100 + b], [-24, -124 + b], [24, -126 + b], [46, -104 + b], [38, -50], [0, -42]], '#6b6390');
  ctx.strokeStyle = 'rgba(20,10,40,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30, -70); ctx.lineTo(-12, -80); ctx.lineTo(-18, -96); ctx.moveTo(24, -64); ctx.lineTo(14, -84); ctx.stroke();
  glow(ctx, 0, -88 + b, 50, `hsla(${hue},100%,60%,1)`, 0.6 + Math.sin(t * 5) * 0.2);
  ctx.beginPath(); ctx.moveTo(0, -108 + b); ctx.lineTo(12, -88 + b); ctx.lineTo(0, -68 + b); ctx.lineTo(-12, -88 + b); ctx.closePath(); fs(ctx, `hsl(${hue},100%,70%)`, 2);
  for (const sd of [-1, 1]) rock([[sd * 26, -122 + b], [sd * 34, -150 + b], [sd * 40, -118 + b]], `hsl(${(hue + 120) % 360},90%,65%)`);
  rock([[-16, -124 + b], [-18, -150 + b], [18, -154 + b], [22, -126 + b]], '#7a72a0');
  glow(ctx, 2, -140 + b, 12, '#22e4ff', 1); glow(ctx, 14, -140 + b, 12, '#22e4ff', 1);
  ctx.fillStyle = '#cffaff'; ctx.fillRect(-2, -142 + b, 7, 3); ctx.fillRect(10, -142 + b, 7, 3);
  const ua = throwArm(k), sh = [34, -112 + b], el = seg(sh, ua, 28), hd = seg(el, ua + 0.4, 24);
  limb(ctx, [sh, el, hd], 18, '#5d5577');
  if (k < 0.6) drawCrystalBall(ctx, hd[0], hd[1] - 10, 16, t);
  rock([[hd[0] - 10, hd[1] - 8], [hd[0] + 10, hd[1] - 9], [hd[0] + 12, hd[1] + 8], [hd[0] - 9, hd[1] + 9]], '#7a72a0');
  ctx.restore();
}
export function drawWizard(ctx, x, y, face, t, k) {
  ctx.save(); ctx.translate(x, y - 12 + Math.sin(t * 2) * 6); ctx.scale(face, 1);
  const hue = (t * 90) % 360;
  glow(ctx, 0, -70, 90, `hsla(${(hue + 200) % 360},100%,55%,1)`, 0.35);
  ctx.beginPath(); ctx.moveTo(-18, -112); ctx.lineTo(18, -112);
  ctx.quadraticCurveTo(30, -60, 38, 0);
  for (let i = 0; i <= 8; i++) ctx.lineTo(38 - i * 9.5, Math.sin(t * 6 + i) * 4 + (i % 2 ? 6 : 0));
  ctx.quadraticCurveTo(-30, -60, -18, -112); ctx.closePath();
  const g = ctx.createLinearGradient(0, -112, 0, 0); g.addColorStop(0, '#4b1d8f'); g.addColorStop(1, '#14062e'); fs(ctx, g, 3);
  ctx.fillStyle = '#ffd23f';
  [[-14, -70], [10, -50], [-6, -28], [18, -90], [-20, -18], [16, -16]].forEach(([a, b], i) => { starPath(ctx, a, b, 4 + (i % 2) * 2, 1.8, 5, t + i); ctx.fill(); });
  ctx.beginPath(); ctx.arc(-4, -40, 6, 0.6, 5.2); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
  // beard
  ctx.beginPath(); ctx.moveTo(-8, -118); ctx.quadraticCurveTo(-4, -70 + Math.sin(t * 3) * 3, 10, -64); ctx.quadraticCurveTo(14, -90, 14, -118); ctx.closePath(); fs(ctx, '#cfcfe0', 2.2);
  // hood
  ctx.beginPath(); ctx.moveTo(-26, -108); ctx.quadraticCurveTo(-30, -150, -6, -172); ctx.quadraticCurveTo(-20, -190, -40, -186);
  ctx.quadraticCurveTo(-8, -196, 14, -168); ctx.quadraticCurveTo(32, -146, 24, -112); ctx.quadraticCurveTo(0, -102, -26, -108); ctx.closePath();
  const hg = ctx.createLinearGradient(-30, -190, 20, -110); hg.addColorStop(0, '#5f27b3'); hg.addColorStop(1, '#22094a'); fs(ctx, hg, 3);
  ell(ctx, 4, -136, 15, 17); ctx.fillStyle = '#07020f'; ctx.fill();
  glow(ctx, 0, -140, 12, '#ffe14d', 1); glow(ctx, 12, -140, 12, '#ffe14d', 1);
  ell(ctx, 0, -140, 3, 2); ctx.fillStyle = '#fff6b0'; ctx.fill(); ell(ctx, 12, -140, 3, 2); ctx.fill();
  // staff arm
  const ua = throwArm(k), sh = [16, -106], el = seg(sh, ua * 0.8 + 0.3, 22), hd = seg(el, ua * 0.8 + 0.9, 20);
  limb(ctx, [[hd[0] - 6, hd[1] + 50], [hd[0] + 8, hd[1] - 46]], 5, '#6b3b1f');
  const ox = hd[0] + 9, oy = hd[1] - 54;
  glow(ctx, ox, oy, 40, `hsla(${hue},100%,60%,1)`, 0.9);
  circ(ctx, ox, oy, 10); fs(ctx, `hsl(${hue},100%,72%)`, 2.2);
  circ(ctx, ox - 3, oy - 3, 3); ctx.fillStyle = '#fff'; ctx.fill();
  limb(ctx, [sh, el, hd], 13, '#3a1676');
  circ(ctx, hd[0], hd[1], 5); fs(ctx, '#c9b6e8', 2);
  ctx.restore();
}

// ---------- hazards & projectiles ----------
export function drawBoulder(ctx, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, rr = r * (0.88 + ((i * 7) % 3) * 0.06); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath();
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r); g.addColorStop(0, '#c9b49a'); g.addColorStop(1, '#6b5643'); fs(ctx, g, 2.5);
  ctx.strokeStyle = 'rgba(40,25,15,.6)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.2); ctx.lineTo(0, r * 0.1); ctx.lineTo(r * 0.2, r * 0.5); ctx.moveTo(r * 0.3, -r * 0.5); ctx.lineTo(r * 0.45, -r * 0.1); ctx.stroke();
  ell(ctx, r * 0.35, r * 0.35, r * 0.25, r * 0.15); ctx.fillStyle = '#5c8f3a'; ctx.fill();
  ctx.restore();
}
export function drawBook(ctx, x, y, r, rot, hue) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const w = r * 1.5, h = r * 1.9;
  rrect(ctx, -w / 2 + 3, -h / 2 + 2, w - 3, h - 4, 1.5); fs(ctx, '#fffaf0', 1.5);
  rrect(ctx, -w / 2, -h / 2, w - 3, h, 2.5); fs(ctx, `hsl(${hue},75%,50%)`, 2);
  ctx.fillStyle = `hsl(${hue},75%,32%)`; ctx.fillRect(-w / 2, -h / 2, 3.5, h);
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(-w / 2 + 6, -h / 4, w - 12, 2); ctx.fillRect(-w / 2 + 6, -h / 4 + 4, w - 15, 1.5);
  ctx.restore();
}
export function drawPaper(ctx, x, y, rot, flip, grade) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(Math.cos(flip), 1);
  rrect(ctx, -11, -14, 22, 28, 1.5); fs(ctx, '#fffdf4', 1.6);
  ctx.strokeStyle = '#8fb3ff'; ctx.lineWidth = 0.8;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-8, -6 + i * 4.5); ctx.lineTo(8, -6 + i * 4.5); ctx.stroke(); }
  ctx.fillStyle = '#e0142f'; ctx.font = 'bold 9px Rubik, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(grade || 'F', 4, -9);
  ctx.restore();
}
export function drawPlane(ctx, x, y, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-12, -9); ctx.lineTo(-6, 0); ctx.lineTo(-12, 8); ctx.closePath(); fs(ctx, '#fffdf4', 1.6);
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-6, 0); ctx.lineTo(-9, 4); ctx.closePath(); fs(ctx, '#e2dccb', 1.2);
  ctx.fillStyle = '#e0142f'; ctx.font = 'bold 7px Rubik, Arial'; ctx.fillText('F', -4, -2);
  ctx.restore();
}
export function drawCrystalBall(ctx, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const hue = (rot * 40 + 180) % 360;
  glow(ctx, 0, 0, r * 2, `hsla(${hue},100%,60%,1)`, 0.5);
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath();
  fs(ctx, `hsl(${hue},90%,62%)`, 2.2);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.4; ctx.beginPath();
  for (let i = 0; i < 6; i += 2) { const a = (i / 6) * TAU; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke();
  ctx.restore();
}
export function drawStalactite(ctx, x, y, len) {
  ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.lineTo(x + 2, y + len * 0.7); ctx.lineTo(x, y + len); ctx.lineTo(x - 3, y + len * 0.6); ctx.closePath();
  const g = ctx.createLinearGradient(x, y, x, y + len); g.addColorStop(0, '#4a3e6b'); g.addColorStop(1, '#b49cff'); fs(ctx, g, 2);
}
export function drawBarrel(ctx, x, y, r, rot, t) {
  ctx.save(); ctx.translate(x, y);
  for (let i = 0; i < 3; i++) {
    const fl = Math.sin(t * 20 + i * 2) * 3;
    ctx.beginPath(); ctx.moveTo(-8 + i * 8 - 5, -r + 4); ctx.quadraticCurveTo(-8 + i * 8 + fl, -r - 16 - (i === 1 ? 8 : 0), -8 + i * 8 + 5, -r + 4); ctx.closePath();
    ctx.fillStyle = i === 1 ? '#ffd23f' : '#ff6a1f'; ctx.fill();
  }
  glow(ctx, 0, -r, 26, 'rgba(255,120,30,1)', 0.7);
  ctx.rotate(rot);
  circ(ctx, 0, 0, r); const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, r); g.addColorStop(0, '#c98a4b'); g.addColorStop(1, '#7a4720'); fs(ctx, g, 2.5);
  ctx.strokeStyle = '#3d3d4a'; ctx.lineWidth = 3; circ(ctx, 0, 0, r * 0.62); ctx.stroke();
  ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(60,30,10,.7)'; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
  ctx.restore();
}
export function drawFireball(ctx, x, y, t) {
  glow(ctx, x, y, 26, 'rgba(255,90,20,1)', 0.9);
  circ(ctx, x, y, 8 + Math.sin(t * 30)); ctx.fillStyle = '#ffd23f'; ctx.fill();
  circ(ctx, x, y, 4); ctx.fillStyle = '#fff'; ctx.fill();
}
export function drawShard(ctx, x, y, ang, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  glow(ctx, 0, 0, 18, '#22e4ff', 0.8);
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(0, -5); ctx.lineTo(-10, 0); ctx.lineTo(0, 5); ctx.closePath(); fs(ctx, '#bff7ff', 1.6);
  ctx.restore();
}
export function drawStarShot(ctx, x, y, vx, vy, hue, t) {
  const sp = Math.hypot(vx, vy) || 1, dx = -vx / sp, dy = -vy / sp;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 1; i <= 5; i++) { circ(ctx, x + dx * i * 7, y + dy * i * 7, 6 - i); ctx.fillStyle = `hsla(${(hue + i * 25) % 360},100%,65%,${0.5 - i * 0.08})`; ctx.fill(); }
  ctx.restore();
  glow(ctx, x, y, 16, `hsla(${hue},100%,65%,1)`, 0.9);
  starPath(ctx, x, y, 7, 3, 5, t * 12); ctx.fillStyle = '#fff'; ctx.fill();
}

// ---------- items ----------
export function drawCoin(ctx, x, y, t) {
  const w = Math.abs(Math.cos(t * 4)) * 8 + 1.5;
  glow(ctx, x, y, 16, 'rgba(255,210,60,1)', 0.45);
  ell(ctx, x, y, w, 9); fs(ctx, '#ffd23f', 2);
  ell(ctx, x, y, w * 0.6, 6); ctx.strokeStyle = '#c98a00'; ctx.lineWidth = 1.5; ctx.stroke();
}
export function drawGem(ctx, x, y, t, hue = 300) {
  const b = Math.sin(t * 3) * 3; y += b;
  glow(ctx, x, y, 24, `hsla(${(hue + t * 60) % 360},100%,60%,1)`, 0.6);
  ctx.beginPath(); ctx.moveTo(x - 10, y - 4); ctx.lineTo(x - 5, y - 10); ctx.lineTo(x + 5, y - 10); ctx.lineTo(x + 10, y - 4); ctx.lineTo(x, y + 10); ctx.closePath();
  fs(ctx, `hsl(${(hue + t * 60) % 360},90%,62%)`, 2);
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 10, y - 4); ctx.lineTo(x + 10, y - 4); ctx.moveTo(x - 3, y - 10); ctx.lineTo(x - 4, y - 4); ctx.lineTo(x, y + 10); ctx.stroke();
}
export function drawHeart(ctx, x, y, s = 1, fill = '#ff3e6c') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-12, -2, -8, -12, 0, -6); ctx.bezierCurveTo(8, -12, 12, -2, 0, 6); ctx.closePath();
  fs(ctx, fill, 2 / s);
  ell(ctx, -4, -5, 2, 1.3, -0.5); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
  ctx.restore();
}
export const POWER_COLORS = { spread: '#ff5fa8', rapid: '#ffd23f', shield: '#22e4ff', heart: '#ff3e6c', coffee: '#c98a4b' };
export function drawPowerIcon(ctx, kind, x, y, t, r = 14) {
  const col = POWER_COLORS[kind];
  ctx.save(); ctx.translate(x, y);
  if (kind === 'heart') { drawHeart(ctx, 0, 1, 1.3); ctx.restore(); return; }
  if (kind === 'spread') { for (let i = -1; i <= 1; i++) { starPath(ctx, Math.cos(i * 0.6 - Math.PI / 2 + Math.PI / 2) * 0 + i * 7, -i * i * 3 + 2, 5, 2.2); fs(ctx, col, 1.3); } }
  else if (kind === 'rapid') { ctx.beginPath(); ctx.moveTo(3, -r + 3); ctx.lineTo(-6, 1); ctx.lineTo(0, 1); ctx.lineTo(-3, r - 3); ctx.lineTo(7, -3); ctx.lineTo(1, -3); ctx.closePath(); fs(ctx, col, 1.6); }
  else if (kind === 'shield') { ctx.beginPath(); ctx.moveTo(0, -r + 3); ctx.lineTo(r - 4, -6); ctx.quadraticCurveTo(r - 4, 8, 0, r - 2); ctx.quadraticCurveTo(-r + 4, 8, -r + 4, -6); ctx.closePath(); fs(ctx, col, 1.8); }
  else if (kind === 'coffee') {
    rrect(ctx, -7, -5, 12, 13, 2.5); fs(ctx, '#fff', 1.6); ctx.beginPath(); ctx.arc(6, 1, 3.5, -1.2, 1.2); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(-6, -4, 10, 3);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-3, -8); ctx.quadraticCurveTo(-1 + Math.sin(t * 6), -12, -3, -15); ctx.moveTo(2, -8); ctx.quadraticCurveTo(4, -12, 2, -15); ctx.stroke();
  }
  ctx.restore();
}
export function drawPowerup(ctx, kind, x, y, t) {
  y += Math.sin(t * 3 + x) * 4;
  const col = POWER_COLORS[kind];
  glow(ctx, x, y, 30, col, 0.6);
  circ(ctx, x, y, 16); ctx.fillStyle = 'rgba(20,10,46,.55)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = col; ctx.stroke();
  drawPowerIcon(ctx, kind, x, y, t);
}
export function drawPortal(ctx, x, y, t, open) {
  const cy = y - 50;
  ctx.save(); ctx.globalAlpha = open;
  glow(ctx, x, cy, 80, `hsla(${(t * 120) % 360},100%,60%,1)`, 0.8);
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = `hsla(${(t * 120 + i * 50) % 360},100%,${60 + i * 5}%,.85)`; ctx.lineWidth = 4;
    ctx.beginPath(); ell(ctx, x, cy, 30 - i * 4, 46 - i * 6, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, cy, 26 - i * 3, t * (3 + i) , t * (3 + i) + 1.4); ctx.stroke();
  }
  ctx.restore();
}
export function drawCage(ctx, x, y, open) {
  const w = 80, h = 120, top = y - h - (open * 140);
  ctx.save();
  ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, top - 30); ctx.lineTo(x, top); ctx.stroke();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, top - 30); ctx.lineTo(x, top); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - w / 2, top + 16); ctx.quadraticCurveTo(x, top - 18, x + w / 2, top + 16); ctx.lineWidth = 8; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = '#e8c547'; ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const bx = x - w / 2 + (i * w) / 6, by = top + 16 - Math.sin((i / 6) * Math.PI) * 14;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, top + h); ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#e8c547'; ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 4, top + h); ctx.lineTo(x + w / 2 + 4, top + h); ctx.lineWidth = 9; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = '#c9a227'; ctx.stroke();
  ctx.restore();
}

// ---------- night campus (Halloween) ----------
function pumpkin(ctx, x, y, rx, ry, t) {
  glow(ctx, x, y, rx * 1.6, 'rgba(255,150,30,1)', 0.3);
  [[-rx * 0.42, rx * 0.6], [rx * 0.42, rx * 0.6], [0, rx * 0.58]].forEach(([dx, w]) => { ell(ctx, x + dx, y, w, ry); fs(ctx, '#ff8a1f', Math.max(1.5, rx * 0.07)); });
  rrect(ctx, x - rx * 0.1, y - ry - rx * 0.28, rx * 0.2, rx * 0.34, 2); fs(ctx, '#3f7a2a', 1.5);
  const lit = `hsl(${48 + Math.sin(t * 9) * 6},100%,${62 + Math.sin(t * 13) * 8}%)`;
  ctx.fillStyle = lit;
  for (const ex of [-rx * 0.36, rx * 0.3]) { ctx.beginPath(); ctx.moveTo(ex - rx * 0.17, y - ry * 0.08); ctx.lineTo(ex, y - ry * 0.48); ctx.lineTo(ex + rx * 0.17, y - ry * 0.08); ctx.closePath(); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(x - rx * 0.55, y + ry * 0.18);
  for (let i = 1; i <= 6; i++) ctx.lineTo(x - rx * 0.55 + i * rx * 0.183, y + ry * (i % 2 ? 0.34 : 0.18));
  ctx.quadraticCurveTo(x, y + ry * 0.85, x - rx * 0.55, y + ry * 0.18); ctx.closePath(); ctx.fill();
}
export function drawJack(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const st = Math.sin(t * 12);
  limb(ctx, [[-7, -14], [-7 + st * 6, -1]], 5, '#3f7a2a'); limb(ctx, [[7, -14], [7 - st * 6, -1]], 5, '#4e8f35');
  limb(ctx, [[-18, -30], [-27, -22 - st * 5]], 4, '#4e8f35'); limb(ctx, [[18, -30], [27, -38 + st * 5]], 4, '#4e8f35');
  pumpkin(ctx, 0, -30, 23, 19, t);
  ctx.restore();
}
const ZOMBIES = [
  { skin: '#a3c98f', hair: '#2b2b2b', hairStyle: 'spiky', top: '#5c6378', pants: '#3a3550', shoes: '#2a1a12', eye: '#e0142f', outfit: 'hoodie', backpack: '#6b4f3a' },
  { skin: '#b6d39c', hair: '#5a2a14', hairStyle: 'ponytail', top: '#7a3b5c', pants: '#2b2a40', skirt: '#4a2a3a', shoes: '#333', eye: '#e0142f', outfit: 'hoodie' },
];
export function drawZombie(ctx, x, y, face, t, v = 0) {
  glow(ctx, x, y - 70, 30, 'rgba(120,255,120,1)', 0.2);
  drawPerson(ctx, x, y, face, ZOMBIES[v % 2], heroPose('run', t * 4, t, true), { t, s: 0.9, speed: 20, expression: 'hurt' });
}
export function drawSpider(ctx, x, y, top, t) {
  ctx.strokeStyle = 'rgba(230,230,255,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, y - 8); ctx.stroke();
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = Math.sin(t * 10 + i) * 2;
    ctx.beginPath(); ctx.moveTo(0, -2 + i * 2); ctx.lineTo(sd * (10 + i), -8 + i * 4 + a); ctx.lineTo(sd * (15 + i * 1.5), 2 + i * 4 - a); ctx.stroke();
  }
  circ(ctx, 0, 4, 9); fs(ctx, '#2a1240', 2); circ(ctx, 0, -6, 5.5); fs(ctx, '#3b1d5e', 2);
  glow(ctx, -2, -6, 6, '#ff2d55', 1); glow(ctx, 2, -6, 6, '#ff2d55', 1);
  ctx.fillStyle = '#ff5c7a'; ctx.fillRect(-3.5, -7, 2, 2); ctx.fillRect(1.5, -7, 2, 2);
  ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(0, 9); ctx.lineTo(3, 4); ctx.fill();
  ctx.restore();
}
export function drawPumpkinBall(ctx, x, y, r, rot, t) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); pumpkin(ctx, 0, 0, r * 1.05, r * 0.92, t); ctx.restore(); }
// night boss: a lecturer with a pointer stick ("כזה מן…")
const NIGHT_LEC = { skin: '#e9b48d', hair: '#2a1a2e', hairStyle: 'long', top: '#5b2a86', pants: '#2b2a40', skirt: '#3a1a5c', shoes: '#1a1020', eye: '#4a2a1a', outfit: 'jacket', glasses: true, tie: '#ff8a1f', pointer: true };
export function drawNightLec(ctx, x, y, face, t, k) {
  glow(ctx, x, y - 95, 110, 'rgba(160,90,255,1)', 0.3);
  const P = heroPose('idle', 0, t);
  if (k > 0) { P.fu = throwArm(k); P.ff = P.fu + 0.3; }
  else { P.fu = 1.45 + Math.sin(t * 2.2) * 0.35; P.ff = P.fu + 0.15; } // points the stick at the class
  P.bu = -0.3; P.bf = 0.9;
  drawPerson(ctx, x, y, face, NIGHT_LEC, P, { t, s: 1.9, expression: k > 0 ? 'focus' : 'happy', blink: t % 3.1 < 0.12 });
}
// binary numbers the bosses shoot: 110 (6), 111 (7), 1000011 (67)
export function drawBinary(ctx, x, y, txt, t) {
  ctx.save();
  ctx.font = '800 15px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr';
  const w = ctx.measureText(txt).width + 12;
  glow(ctx, x, y, w * 0.8, 'rgba(34,228,255,1)', 0.45);
  rrect(ctx, x - w / 2, y - 11, w, 22, 8); ctx.fillStyle = 'rgba(6,20,40,.85)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#22e4ff'; ctx.stroke();
  ctx.fillStyle = `hsl(${150 + Math.sin(t * 10) * 20},100%,70%)`; ctx.fillText(txt, x, y + 1);
  ctx.restore();
}

// ---------- Petah Tikva (black hole) ----------
// fans of two made-up teams (colours only, no real club names or badges): yellow-black and red-white
const FANS = [
  { skin: '#e2a77f', hair: '#1d1410', hairStyle: 'short', top: '#ffd23f', pants: '#111', shoes: '#fff', eye: '#3a2a1a', outfit: 'hoodie', scarf: '#111' },
  { skin: '#c98c66', hair: '#3b2314', hairStyle: 'spiky', top: '#e0142f', pants: '#f4f4f4', shoes: '#e0142f', eye: '#2a1a0a', outfit: 'hoodie', scarf: '#fff' },
];
export function drawFan(ctx, x, y, face, t, v = 0, throwing = false) {
  const P = heroPose('run', t * 6, t, throwing);
  if (!throwing) { const w = Math.sin(t * 8) * 0.25; P.fu = 2.7 + w; P.ff = 3.0 + w; P.bu = -2.7 - w; P.bf = -3.0 - w; } // chanting, hands up
  drawPerson(ctx, x, y, face, FANS[v % 2], P, { t, s: 0.92, speed: 80, expression: throwing ? 'focus' : 'wow' });
}
export function drawPigeon(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const f = Math.sin(t * 20);
  const wing = (dir, col) => { ctx.beginPath(); ctx.moveTo(-3, -3); ctx.quadraticCurveTo(-8, -18 + f * 10 * dir, -21, -12 + f * 12 * dir); ctx.quadraticCurveTo(-11, 1, -3, 2); ctx.closePath(); fs(ctx, col, 2); };
  wing(-1, '#8c93a8');
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-24, -3); ctx.lineTo(-24, 5); ctx.closePath(); fs(ctx, '#6c7389', 1.8);
  ell(ctx, 0, 0, 15, 9, -0.1); fs(ctx, '#a9b0c4');
  ell(ctx, 9, -5, 6, 6); fs(ctx, '#6fbf9a', 1.6);
  circ(ctx, 14, -10, 6); fs(ctx, '#9aa1b6', 2);
  eye(ctx, 16, -11, 2.2, 2.4, '#ff7a1a');
  ctx.beginPath(); ctx.moveTo(19, -10); ctx.lineTo(24, -8); ctx.lineTo(19, -7); ctx.closePath(); fs(ctx, '#e6b35a', 1.4);
  wing(1, '#c3c9d8');
  ctx.restore();
}
function poly(ctx, x, y, r, n, rot) { ctx.beginPath(); for (let i = 0; i < n; i++) ctx.lineTo(x + Math.cos(rot + (i * TAU) / n) * r, y + Math.sin(rot + (i * TAU) / n) * r); ctx.closePath(); }
export function drawFootball(ctx, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  circ(ctx, 0, 0, r); fs(ctx, '#fff', 2.4);
  ctx.save(); circ(ctx, 0, 0, r); ctx.clip(); ctx.fillStyle = OUT;
  poly(ctx, 0, 0, r * 0.36, 5, -Math.PI / 2); ctx.fill();
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5 + Math.PI / 5; poly(ctx, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.3, 5, a); ctx.fill(); }
  ctx.restore(); ctx.restore();
}
export function drawCup(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.moveTo(-9, -11); ctx.lineTo(9, -11); ctx.lineTo(6, 11); ctx.lineTo(-6, 11); ctx.closePath(); fs(ctx, '#fff', 1.8);
  ctx.fillStyle = '#7c3aed'; ctx.fillRect(-7.6, -3, 15.2, 5);
  limb(ctx, [[3, -11], [7, -20]], 2, '#a3e635', false);
  ctx.restore();
}
export function drawBlackHole(ctx, x, y, face, t, k) {
  ctx.save(); ctx.translate(x, y - 95 + Math.sin(t * 1.6) * 8); ctx.scale(face, 1);
  const pulse = 1 + (k > 0 ? Math.sin(k * Math.PI) * 0.12 : 0); ctx.scale(pulse, pulse);
  glow(ctx, 0, 0, 150, 'rgba(150,60,255,1)', 0.35);
  const disk = (front) => {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.ellipse(0, 0, 70 + i * 12, 18 + i * 4, -0.25, front ? 0 : Math.PI, front ? Math.PI : TAU);
      ctx.strokeStyle = `hsla(${(20 + i * 25 + t * 60) % 360},100%,${62 - i * 5}%,${0.85 - i * 0.15})`; ctx.lineWidth = 7 - i; ctx.stroke();
    }
    ctx.restore();
  };
  disk(false);
  glow(ctx, 0, 0, 64, 'rgba(255,170,80,1)', 0.6);
  circ(ctx, 0, 0, 48); ctx.fillStyle = '#000'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffb35c'; ctx.stroke();
  ctx.save(); circ(ctx, 0, 0, 46); ctx.clip(); ctx.strokeStyle = 'rgba(150,90,255,.45)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); for (let a = 0; a < 6; a += 0.3) { const r = 46 - a * 7, b = a + t * 2 + i * 1.26; ctx.lineTo(Math.cos(b) * r, Math.sin(b) * r); } ctx.stroke(); }
  ctx.restore();
  for (const ex of [-16, 14]) { glow(ctx, ex, -10, 16, '#ff3e8a', 1); ell(ctx, ex, -10, 8, 4); ctx.fillStyle = '#ffe0f4'; ctx.fill(); }
  ctx.strokeStyle = '#ff3e8a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-26, -22); ctx.lineTo(-8, -16); ctx.moveTo(24, -22); ctx.lineTo(6, -16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, 12); for (let i = 1; i <= 8; i++) ctx.lineTo(-20 + i * 5, i % 2 ? 20 : 12); ctx.quadraticCurveTo(0, 30, -20, 12); ctx.closePath(); ctx.fillStyle = '#ff3e8a'; ctx.fill();
  disk(true);
  for (let i = 0; i < 6; i++) { const a = t * 1.5 + i * 1.05; rrect(ctx, Math.cos(a) * 98 - 4, Math.sin(a) * 28 - 4, 8, 8, 2); ctx.fillStyle = i % 2 ? '#8b90ad' : '#c9b49a'; ctx.fill(); }
  ctx.restore();
}

export const ENEMY_DRAW = { goblin: drawGoblin, exam: drawExamMonster, lecturer: drawLecturer, beetle: drawBeetle, knight: drawKnight, wasp: drawWasp, clock: drawClock, bat: drawBat, ghost: drawGhost, jack: drawJack, zombie: drawZombie, fan: drawFan, pigeon: drawPigeon, haredi: drawHaredi, drone: drawDrone, farmer: drawFarmer, cow: drawCow, horse: drawHorse, stork: drawStork };
export const BOSS_DRAW = { troll: drawTroll, prof: drawProf, golem: drawGolem, wizard: drawWizard, nightlec: drawNightLec, blackhole: drawBlackHole, police: drawPoliceHorse, wannabe: drawWannabe };

// ---------- Route 4 protest (made-up characters) ----------
const SUIT = { pants: '#17141d', top: '#17141d', shoes: '#0b0b0e', outfit: 'jacket', tie: 'none', hairStyle: 'short' };
const HAREDIM = [
  { ...SUIT, skin: '#f0c8a8', hair: '#1a1410', eye: '#3a2a1a', hat: 'black', beard: '#1a1410', payot: true },
  { ...SUIT, skin: '#e8b996', hair: '#8f8f9a', eye: '#3a4a6a', hat: 'black', beard: '#c9c9d2', glasses: true },
  { ...SUIT, skin: '#f3d0b4', hair: '#a8441a', eye: '#2f6b3a', hat: 'black', beard: '#b5501f', payot: true },
  { ...SUIT, skin: '#e2b08c', hair: '#241a14', eye: '#3a2a1a', hat: 'black', payot: true }, // young, no beard
];
// in the protest level the hero dresses the same: black suit, white shirt (and a hat and sidelocks for the boy)
export const PROTEST_HERO = {
  boy: { ...HEROES.boy, ...SUIT, scarf: null, backpack: null, hat: 'black', payot: true },
  girl: { ...HEROES.girl, top: '#17141d', pants: '#17141d', skirt: '#24202c', shoes: '#0b0b0e', outfit: 'jacket', tie: 'none', scarf: null, backpack: null },
};
export function drawHaredi(ctx, x, y, face, t, v = 0) {
  const P = heroPose('run', t * 5, t), w = Math.sin(t * 9 + v) * 0.3;
  P.fu = 2.8 + w; P.ff = 3.1 + w; // fist in the air
  drawPerson(ctx, x, y, face, HAREDIM[v % HAREDIM.length], P, { t, s: 0.92, speed: 50, expression: 'wow', blink: (t + v) % 3.3 < 0.12 });
}
export function drawDrone(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(20, -4); ctx.stroke();
  for (const px of [-20, 20]) { ell(ctx, px, -8, 11 * Math.abs(Math.sin(t * 40 + px)), 2); ctx.fillStyle = 'rgba(220,230,255,.7)'; ctx.fill(); }
  rrect(ctx, -12, -6, 24, 13, 5); fs(ctx, '#e9ecf4', 2);
  ctx.fillStyle = '#1b2d55'; ctx.fillRect(-12, 0, 24, 3);
  const on = Math.floor(t * 6) % 2;
  glow(ctx, -6, -7, 9, on ? '#2f7dff' : '#ff2d55', 0.9); glow(ctx, 6, -7, 9, on ? '#ff2d55' : '#2f7dff', 0.9);
  circ(ctx, 0, 9, 3.5); fs(ctx, '#222', 1.5);
  ctx.restore();
}
export function drawTire(ctx, x, y, r, rot, t) {
  ctx.save(); ctx.translate(x, y);
  glow(ctx, 0, -r * 0.6, r * 1.6, 'rgba(255,120,30,1)', 0.35);
  for (let i = 0; i < 3; i++) { // flames stay upright while the tire rolls
    const fx = (i - 1) * r * 0.55, h = r * (1 + 0.35 * Math.sin(t * 14 + i * 2));
    ctx.beginPath(); ctx.moveTo(fx - 5, -r * 0.6); ctx.quadraticCurveTo(fx + Math.sin(t * 10 + i) * 4, -r * 0.6 - h * 1.4, fx + 5, -r * 0.6); ctx.closePath();
    ctx.fillStyle = i === 1 ? '#ffd23f' : '#ff6a1f'; ctx.fill();
  }
  ctx.rotate(rot);
  circ(ctx, 0, 0, r); fs(ctx, '#1d1b22', 2.4);
  circ(ctx, 0, 0, r * 0.45); fs(ctx, '#8b90ad', 2);
  ctx.strokeStyle = '#3a3742'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62); ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); ctx.stroke(); }
  ctx.restore();
}
export function drawWater(ctx, x, y, ang, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  glow(ctx, 0, 0, 22, 'rgba(90,190,255,1)', 0.45);
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.quadraticCurveTo(4, -9, -16, -2 + Math.sin(t * 30) * 1.5); ctx.quadraticCurveTo(4, 9, 14, 0); ctx.closePath();
  fs(ctx, '#5cc8ff', 2);
  ell(ctx, 6, -2, 4, 1.6); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
  ctx.restore();
}
// level 4 boss: a mounted police officer on a giant horse, with a water cannon
const COP = { skin: '#e2a77f', hair: '#2a1d14', hairStyle: 'short', top: '#4f7fc4', pants: '#1b2a4a', shoes: '#0d0d12', eye: '#3a2a1a', hat: 'police' };
export function drawPoliceHorse(ctx, x, y, face, t, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face * 1.3, 1.3);
  const step = Math.sin(t * 5), rear = k > 0 ? Math.sin(k * Math.PI) : 0; // rears up when it throws
  ctx.rotate(-rear * 0.22);
  const horse = '#6b4226', dark = '#4a2c18', mane = '#22150c';
  // tail
  ctx.beginPath(); ctx.moveTo(-52, -100); ctx.quadraticCurveTo(-78, -90 + step * 4, -70, -52); ctx.quadraticCurveTo(-62, -80, -48, -92); ctx.closePath(); fs(ctx, mane, 2);
  // legs (back pair darker)
  const leg = (lx, ph, col, front) => {
    const lift = front ? rear * 22 : 0, a = Math.sin(t * 5 + ph) * 0.25;
    const knee = [lx + Math.sin(a) * 18 + lift * 0.6, -50 - lift], hoof = [knee[0] + Math.sin(-a * 0.6) * 20 + lift * 0.4, -6 - lift * 1.4];
    limb(ctx, [[lx, -80], knee, hoof], 11, col);
    rrect(ctx, hoof[0] - 7, hoof[1] - 2, 14, 8, 2); fs(ctx, '#1a1410', 1.8);
  };
  leg(-38, 1.6, dark, false); leg(34, 0, dark, true);
  // body
  ell(ctx, 0, -92, 60, 28); const g = ctx.createLinearGradient(0, -120, 0, -64); g.addColorStop(0, shade(horse, 0.2)); g.addColorStop(1, dark); fs(ctx, g);
  leg(-30, 0, horse, false); leg(42, 1.6, horse, true);
  // neck and head
  ctx.beginPath(); ctx.moveTo(30, -112); ctx.quadraticCurveTo(48, -150, 62, -162); ctx.lineTo(78, -150); ctx.quadraticCurveTo(66, -118, 52, -84); ctx.closePath(); fs(ctx, horse, 2.5);
  ctx.save(); ctx.translate(76, -160); ctx.rotate(0.55); ell(ctx, 10, 0, 24, 12); fs(ctx, horse, 2.5);
  ell(ctx, 30, 2, 7, 8); fs(ctx, shade(horse, -0.15), 1.8); circ(ctx, 31, -1, 1.6); ctx.fillStyle = OUT; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(64, -172); ctx.lineTo(66, -186); ctx.lineTo(72, -171); ctx.closePath(); fs(ctx, horse, 2);
  eye(ctx, 78, -165, 3, 3.6, '#2a1a10');
  // mane
  ctx.beginPath(); ctx.moveTo(30, -114); for (let i = 0; i <= 6; i++) ctx.lineTo(32 + i * 5.5 + (i % 2 ? -7 : 0), -118 - i * 8 + Math.sin(t * 6 + i) * 2); ctx.lineTo(66, -168); ctx.quadraticCurveTo(48, -146, 38, -110); ctx.closePath(); fs(ctx, mane, 2);
  // police saddle cloth
  rrect(ctx, -32, -122, 58, 56, 5); fs(ctx, '#1b2d55', 2.2); // hangs below the rider's leg, so the text stays visible
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-31, -72, 56, 4);
  ctx.font = '900 16px Rubik, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl'; ctx.fillStyle = '#fff';
  ctx.save(); ctx.scale(face, 1); ctx.fillText('משטרה', -3 * face, -83); ctx.restore();
  // water tank and hose
  rrect(ctx, -56, -126, 22, 30, 7); fs(ctx, '#c7ccd9', 2); ctx.fillStyle = '#5cc8ff'; ctx.fillRect(-52, -110, 14, 10);
  // rider holding the nozzle forward
  const P = heroPose('idle', 0, t);
  P.ft = 1.45; P.fs = 0.15; P.bt = 1.3; P.bs = 0.05; P.fu = 1.45 - rear * 0.4; P.ff = 1.55 - rear * 0.4; P.bu = 1.3; P.bf = 1.6;
  drawPerson(ctx, -2, -86, 1, COP, P, { t, s: 1, expression: k > 0 ? 'focus' : 'happy', blink: t % 2.8 < 0.12 });
  const hand = [22, -125 + rear * 6];
  ctx.strokeStyle = '#2a2a33'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-45, -126); ctx.quadraticCurveTo(-6, -150, hand[0], hand[1]); ctx.stroke();
  rrect(ctx, hand[0] - 4, hand[1] - 5, 26, 10, 3); fs(ctx, '#8b90ad', 2); rrect(ctx, hand[0] + 20, hand[1] - 6, 6, 12, 2); fs(ctx, '#ffd23f', 1.6);
  // flashing police light over the cap
  const on = Math.floor(t * 5) % 2; glow(ctx, 2, -190, 14, on ? '#2f7dff' : '#ff2d55', 0.7);
  ctx.restore();
}

// ---------- the farm (made-up characters) ----------
const FARMERS = [
  { skin: '#6f4527', hair: '#17100c', hairStyle: 'short', top: '#d7263d', pants: '#3a66a8', shoes: '#4a2c18', eye: '#3a2414', outfit: 'overalls', hat: 'straw', band: '#d7263d' },
  { skin: '#5a3620', hair: '#120c09', hairStyle: 'short', top: '#f2e6c8', pants: '#35557f', shoes: '#2a1a12', eye: '#2f1d10', outfit: 'overalls', hat: 'straw', band: '#2f9e44', beard: '#120c09' },
  { skin: '#80522f', hair: '#1c120c', hairStyle: 'long', top: '#ffb020', pants: '#4a5fa0', shoes: '#5b3416', eye: '#4a2a14', outfit: 'overalls', hat: 'straw', band: '#8b5cf6' },
  { skin: '#4c2d1a', hair: '#8f8f9a', hairStyle: 'short', top: '#2f9e8a', pants: '#3b4b6b', shoes: '#2a1a12', eye: '#2a1a10', outfit: 'overalls', hat: 'straw', band: '#22557f', glasses: true },
];
const RAGS = { outfit: 'toga', toga: '#e6d8b4', pants: '#7a6242', barefoot: true, scarf: null, backpack: null };
// what the hero wears in each level that changes the look (default: HEROES)
export const LEVEL_HERO = {
  road4: PROTEST_HERO,
  farm: {
    boy: { ...HEROES.boy, skin: '#6b4226', top: '#6b4226', hair: '#17100c', hairStyle: 'short', eye: '#3a2414', ...RAGS },
    girl: { ...HEROES.girl, skin: '#74492b', top: '#74492b', hair: '#1c120c', eye: '#3a2414', ...RAGS, straightToga: true, skirt: null },
  },
};
// (x, y) = middle of the shaft, pointing along ang
export function drawPitchfork(ctx, x, y, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  limb(ctx, [[-28, 0], [16, 0]], 3, '#a8703f');
  for (const [w, c] of [[5, OUT], [2.4, '#d9dce6']]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(30, -8); ctx.lineTo(18, -8); ctx.lineTo(18, 8); ctx.lineTo(30, 8); ctx.moveTo(16, 0); ctx.lineTo(31, 0); ctx.stroke();
  }
  ctx.restore();
}
export const WHIP_TIME = 0.8, WHIP_HIT = 0.32, WHIP_REACH = 112; // wind-up, then the lash is dangerous for the last WHIP_HIT seconds
export function drawFarmer(ctx, x, y, face, t, v = 0, throwing = false, whipT = 0, near = false) {
  const P = heroPose(whipT > 0 ? 'idle' : 'run', t * 5, t), s = 0.92, lash = whipT > 0 && whipT < WHIP_HIT;
  if (whipT > 0) { P.fu = lash ? 1.5 : -2.5; P.ff = lash ? 1.6 : -2.9; P.bob = 0; } else { P.fu = throwing ? 1.7 : 0.5; P.ff = throwing ? 1.7 : 1.2; }
  const hand = seg(seg([4, -60 + (P.bob || 0)], P.fu, 13), P.ff, 12);
  drawPerson(ctx, x, y, face, FARMERS[v % FARMERS.length], P, { t, s, speed: 50, expression: whipT > 0 || throwing ? 'focus' : 'happy', blink: (t + v) % 3.1 < 0.12 });
  ctx.save(); ctx.translate(x, y); ctx.scale(face * s, s);
  if (whipT > 0) {
    const k = lash ? Math.min(1, (WHIP_HIT - whipT) / 0.08) : 0, tip = lash ? [hand[0] + (WHIP_REACH / s - hand[0]) * k, hand[1] + 12] : [hand[0] - 34, hand[1] + 40 + Math.sin(t * 20) * 4];
    for (const [w, c] of [[6, OUT], [3, '#8a4b22']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hand[0], hand[1]);
      ctx.bezierCurveTo(hand[0] + (lash ? 25 : -22), hand[1] - 22, hand[0] + (lash ? 45 : -38), hand[1] + (lash ? 22 : 8), tip[0], tip[1]); ctx.stroke();
    }
    if (lash && k === 1) { starPath(ctx, tip[0], tip[1], 9, 4, 6, t * 9); fs(ctx, '#ffe066', 1.6); }
  } else if (near) { // coiled whip in the hand
    for (const [w, c] of [[5, OUT], [2.4, '#8a4b22']]) { ctx.strokeStyle = c; ctx.lineWidth = w; for (const r of [7, 10]) { circ(ctx, hand[0] + 3, hand[1] + 7, r); ctx.stroke(); } }
  } else if (!throwing) drawPitchfork(ctx, hand[0] + 5, hand[1] - 3, -0.75);
  ctx.restore();
}
function farmLegs(ctx, xs, top, t, sp, col, hoof, amp) {
  xs.forEach((lx, i) => {
    const a = Math.sin(t * sp + (i % 2) * Math.PI + (i > 1 ? 0.8 : 0)) * amp;
    limb(ctx, [[lx, top], [lx + a * 0.5, top / 2], [lx + a, -4]], 7, i % 2 ? shade(col, -0.25) : col);
    rrect(ctx, lx + a - 5, -6, 10, 6, 2); fs(ctx, hoof, 1.5);
  });
}
export function drawCow(ctx, x, y, face, t, v = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const spot = v % 2 ? '#8a4b22' : '#241d2a';
  limb(ctx, [[-31, -42], [-39, -30], [-37 + Math.sin(t * 5) * 4, -16]], 3, '#f7f2ea'); circ(ctx, -37 + Math.sin(t * 5) * 4, -14, 3.6); fs(ctx, spot, 1.5);
  farmLegs(ctx, [-20, -25, 17, 22], -22, t, 8, '#f7f2ea', '#3a2a24', 5);
  ell(ctx, -10, -19, 7, 5); fs(ctx, '#ffb3c1', 1.6);
  rrect(ctx, -34, -53, 62, 34, 15); fs(ctx, '#fbf7f0');
  ctx.save(); rrect(ctx, -34, -53, 62, 34, 15); ctx.clip(); ctx.fillStyle = spot;
  [[-22, -48, 12, 9], [2, -30, 11, 8], [18, -50, 9, 9], [-32, -26, 8, 7]].forEach(([a, b, c, d]) => { ell(ctx, a, b, c, d, 0.4); ctx.fill(); }); ctx.restore();
  ctx.save(); ctx.translate(33, -47 + Math.sin(t * 8) * 1.5); ctx.rotate(0.12);
  limb(ctx, [[-4, -10], [-7, -18]], 3, '#efe2c0'); limb(ctx, [[5, -11], [9, -18]], 3, '#efe2c0');
  ell(ctx, -11, -7, 7, 3.6, -0.4); fs(ctx, spot, 1.6);
  rrect(ctx, -9, -13, 19, 26, 8); fs(ctx, '#fbf7f0', 2.2); ell(ctx, 4, 9, 10, 7); fs(ctx, '#ffb3c1', 2);
  ctx.fillStyle = OUT; circ(ctx, 2, 8, 1.4); ctx.fill(); circ(ctx, 9, 8, 1.4); ctx.fill();
  eye(ctx, -1, -4, 3, 3.6, '#2a1a10'); eye(ctx, 6, -4, 2.4, 3.4, '#2a1a10', { lx: 0.1 });
  ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-5, -10); ctx.lineTo(2, -8); ctx.moveTo(4, -8); ctx.lineTo(9, -10); ctx.stroke();
  ctx.restore();
  rrect(ctx, 21, -30, 9, 9, 2); fs(ctx, '#ffd23f', 1.6);
  ctx.restore();
}
export function drawHorse(ctx, x, y, face, t, v = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const col = ['#8a5230', '#c98a4b', '#4a3428', '#d9d2c8'][v % 4], mane = v % 4 === 1 ? '#fff0cf' : '#22150c', b = Math.sin(t * 9) * 2;
  ctx.beginPath(); ctx.moveTo(-28, -52 + b); ctx.quadraticCurveTo(-46, -50 + b, -42 + Math.sin(t * 7) * 4, -22); ctx.quadraticCurveTo(-34, -36, -26, -42 + b); ctx.closePath(); fs(ctx, mane, 2);
  farmLegs(ctx, [-18, -23, 15, 20], -32, t, 11, col, '#1a1410', 9);
  ell(ctx, -2, -44 + b, 30, 15); fs(ctx, col);
  ctx.beginPath(); ctx.moveTo(10, -52 + b); ctx.quadraticCurveTo(20, -70, 28, -78 + b); ctx.lineTo(38, -70 + b); ctx.quadraticCurveTo(32, -54, 26, -38 + b); ctx.closePath(); fs(ctx, col);
  ctx.save(); ctx.translate(36, -74 + b); ctx.rotate(0.6); ell(ctx, 4, 0, 14, 7.5); fs(ctx, col, 2.2); ell(ctx, 15, 1, 5, 5.5); fs(ctx, shade(col, -0.2), 1.6); ctx.restore();
  ctx.beginPath(); ctx.moveTo(28, -80 + b); ctx.lineTo(30, -90 + b); ctx.lineTo(35, -80 + b); ctx.closePath(); fs(ctx, col, 1.8);
  eye(ctx, 37, -77 + b, 2.6, 3, '#2a1a10');
  ctx.beginPath(); ctx.moveTo(8, -54 + b); for (let i = 0; i <= 5; i++) ctx.lineTo(9 + i * 4 - (i % 2 ? 7 : 0), -57 - i * 5 + b + Math.sin(t * 8 + i) * 2); ctx.lineTo(31, -80 + b); ctx.quadraticCurveTo(24, -66, 14, -51 + b); ctx.closePath(); fs(ctx, mane, 1.8);
  ctx.restore();
}
export function drawStork(ctx, x, y, face, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const f = Math.sin(t * 10);
  const wing = (d) => {
    ctx.beginPath(); ctx.moveTo(-7, -2); ctx.quadraticCurveTo(-8, -20 * f * d - 4, -24, -24 * f * d - 2); ctx.quadraticCurveTo(-14, 2, 5, 1); ctx.closePath(); fs(ctx, '#ffffff', 1.8);
    ctx.beginPath(); ctx.moveTo(-14, -14 * f * d - 3); ctx.lineTo(-24, -24 * f * d - 2); ctx.lineTo(-12, -4 * f * d + 1); ctx.closePath(); ctx.fillStyle = '#241d2a'; ctx.fill();
  };
  wing(0.7);
  limb(ctx, [[-10, 3], [-27, 7]], 2, '#ff6a3a'); ell(ctx, -2, 1, 14, 7.5, 0.05); fs(ctx, '#fdfdfd', 2);
  limb(ctx, [[8, -2], [15, -9]], 5, '#fdfdfd'); circ(ctx, 17, -11, 5); fs(ctx, '#fdfdfd', 1.8);
  ctx.beginPath(); ctx.moveTo(20, -13); ctx.lineTo(35, -8); ctx.lineTo(20, -8.5); ctx.closePath(); fs(ctx, '#ff6a3a', 1.5);
  circ(ctx, 18, -12, 1.5); ctx.fillStyle = OUT; ctx.fill();
  wing(1);
  ctx.restore();
}
export function drawEgg(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.bezierCurveTo(8, -9, 9, 8, 0, 8); ctx.bezierCurveTo(-9, 8, -8, -9, 0, -10); ctx.closePath(); fs(ctx, '#fff3dc', 2);
  ell(ctx, -2.5, -3, 1.6, 2.6, 0.3); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
  ctx.restore();
}
// rolling instruments: drum, guitar, tambourine, accordion
export function drawInstrument(ctx, x, y, r, rot, kind) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (kind === 0) {
    circ(ctx, 0, 0, r); fs(ctx, '#d7263d'); circ(ctx, 0, 0, r * 0.76); fs(ctx, '#fff6e0', 2);
    ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; circ(ctx, Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, 2); ctx.fill(); }
    starPath(ctx, 0, 0, r * 0.42, r * 0.18); fs(ctx, '#2f6fd6', 1.4);
  } else if (kind === 1) {
    limb(ctx, [[0, 0], [0, -r * 1.35]], 4, '#5b3416'); rrect(ctx, -4, -r * 1.65, 8, 8, 2); fs(ctx, '#3a2010', 1.6);
    circ(ctx, 0, -1, r * 0.55); fs(ctx, '#e08a35', 2); circ(ctx, 0, r * 0.42, r * 0.68); fs(ctx, '#e08a35', 2);
    circ(ctx, 0, r * 0.2, r * 0.24); ctx.fillStyle = '#3a2010'; ctx.fill();
    ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 0.9; ctx.beginPath(); for (const a of [-1.5, 0, 1.5]) { ctx.moveTo(a, -r * 1.3); ctx.lineTo(a, r * 0.75); } ctx.stroke();
  } else if (kind === 2) {
    circ(ctx, 0, 0, r); fs(ctx, '#c98a4b'); circ(ctx, 0, 0, r * 0.7); fs(ctx, '#fdf3dc', 1.8);
    for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; ell(ctx, Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 4, 2.4, a + Math.PI / 2); fs(ctx, '#ffe066', 1.2); }
  } else {
    rrect(ctx, -r, -r * 0.72, r * 0.6, r * 1.44, 3); fs(ctx, '#2f9e44', 2); rrect(ctx, r * 0.4, -r * 0.72, r * 0.6, r * 1.44, 3); fs(ctx, '#2f9e44', 2);
    rrect(ctx, -r * 0.4, -r * 0.6, r * 0.8, r * 1.2, 1); fs(ctx, '#ff5fa8', 1.8);
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.beginPath(); for (const a of [-0.2, 0, 0.2]) { ctx.moveTo(a * r, -r * 0.6); ctx.lineTo(a * r, r * 0.6); } ctx.stroke();
    ctx.fillStyle = '#fff'; for (const a of [-0.45, -0.1, 0.25]) ctx.fillRect(r * 0.62, a * r, r * 0.28, r * 0.2);
  }
  ctx.restore();
}
// music notes: quarter, eighth, two beamed eighths, sharp
export function drawNote(ctx, x, y, v, t, s = 1) {
  const col = `hsl(${(t * 160 + v * 90) % 360},95%,68%)`;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); glow(ctx, 0, 0, 22, col, 0.5); ctx.rotate(Math.sin(t * 8 + v) * 0.2);
  const path = () => {
    ctx.beginPath();
    if (v === 3) { ctx.moveTo(-4, -11); ctx.lineTo(-4, 12); ctx.moveTo(4, -12); ctx.lineTo(4, 11); ctx.moveTo(-10, -3); ctx.lineTo(10, -6); ctx.moveTo(-10, 6); ctx.lineTo(10, 3); }
    else if (v === 2) { ctx.moveTo(-4, 8); ctx.lineTo(-4, -11); ctx.lineTo(11, -14); ctx.lineTo(11, 5); }
    else { ctx.moveTo(4, 8); ctx.lineTo(4, -14); if (v === 1) ctx.quadraticCurveTo(6, -6, 13, -5); }
  };
  ctx.lineCap = ctx.lineJoin = 'round';
  const heads = v === 3 ? [] : v === 2 ? [[-8, 9], [7, 6]] : [[-0.5, 9]];
  path(); ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.stroke(); heads.forEach(([a, b]) => { ell(ctx, a, b, 6, 4.5, -0.35); fs(ctx, col, 3); });
  path(); ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.restore();
}
export function drawParrot(ctx, x, y, t, open) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 4) * 0.6);
  ctx.beginPath(); ctx.moveTo(-4, 1); ctx.lineTo(-11, 17); ctx.lineTo(-3, 13); ctx.lineTo(2, 2); ctx.closePath(); fs(ctx, '#2f6fd6', 1.6);
  ell(ctx, 0, -5, 6.5, 9.5, 0.15); fs(ctx, '#2fbf5a', 2);
  ell(ctx, -3, -4, 4, 7.5, 0.35 + (open ? Math.sin(t * 25) * 0.4 : 0)); fs(ctx, '#ffd23f', 1.5);
  circ(ctx, 2, -16, 6); fs(ctx, '#ff3e4e', 2);
  ctx.beginPath(); ctx.moveTo(6, -19); ctx.quadraticCurveTo(13, -18, 11, -12); ctx.lineTo(7, -15); ctx.closePath(); fs(ctx, '#ffb020', 1.4);
  if (open) { ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(10, -9); ctx.lineTo(5, -11); ctx.closePath(); fs(ctx, '#3a2a24', 1.2); }
  circ(ctx, 3.5, -17.5, 2.2); ctx.fillStyle = '#fff'; ctx.fill(); circ(ctx, 4.2, -17.5, 1.1); ctx.fillStyle = OUT; ctx.fill();
  ctx.restore();
}
// level 5 boss: a hi-tech guy with a wooden leg and a parrot. Not a pirate.
const TECHIE = { skin: '#e2ae86', hair: '#17121a', hairStyle: 'short', top: '#3b3f52', pants: '#35507a', shoes: '#ffffff', eye: '#2f6b8a', outfit: 'startup', stubble: true, peg: true };
export function drawWannabe(ctx, x, y, face, t, k, parrot = '') { // parrot: '' sits, 'open' talks, 'away' is diving
  const P = heroPose('idle', 0, t), s = 2;
  P.ft = 0.02; P.fs = 0; P.fu = throwArm(k); P.ff = P.fu + 0.35; P.bu = 0.5; P.bf = 1.75;
  ctx.save(); ctx.translate(x, y); ctx.scale(face * s, s);
  drawPerson(ctx, 0, 0, 1, TECHIE, P, { t, s: 1, expression: k > 0 ? 'focus' : 'happy', blink: t % 2.9 < 0.12 });
  // laptop held in front
  ctx.save(); ctx.translate(17, -45); ctx.rotate(-0.12); rrect(ctx, -9, 0, 20, 3, 1); fs(ctx, '#b8bdd6', 1.4); ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(15, -14); ctx.lineTo(17.5, -13); ctx.lineTo(12, 1); ctx.closePath(); fs(ctx, '#8b90ad', 1.4); glow(ctx, 8, -8, 12, '#22e4ff', 0.4); ctx.restore();
  if (parrot !== 'away') drawParrot(ctx, -13, -66, t, parrot === 'open');
  ctx.restore();
}

// ---------- floor traps (tr.x = middle, tr.y = floor, tr.w = width) ----------
export function drawSwamp(ctx, tr, t, front) {
  const l = tr.x - tr.w / 2, r = tr.x + tr.w / 2;
  ctx.beginPath(); ctx.moveTo(l - 6, tr.y - 4);
  if (front) for (let x = l; x <= r; x += 10) ctx.lineTo(x, tr.y - 1 + Math.sin(x * 0.12 + t * 2) * 1.5); else ctx.lineTo(r, tr.y - 5);
  ctx.lineTo(r + 6, tr.y - 4); ctx.lineTo(r - 4, tr.y + 17); ctx.lineTo(l + 4, tr.y + 17); ctx.closePath();
  ctx.fillStyle = front ? '#5d5a2a' : '#3d3b1c'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.stroke();
  if (!front) { // reeds behind the hero
    for (const [k, h] of [[0.06, 30], [0.12, 22], [0.9, 26], [0.96, 34]]) {
      const x = l + tr.w * k, sw = Math.sin(t * 2 + k * 9) * 2;
      limb(ctx, [[x, tr.y], [x + sw, tr.y - h]], 1.8, '#5f8f3a'); limb(ctx, [[x + sw, tr.y - h], [x + sw, tr.y - h + 9]], 3.6, '#6b3f22');
    }
    return;
  }
  for (let i = 0; i < 4; i++) { const k = (t * 0.7 + i * 0.27) % 1; circ(ctx, l + tr.w * (0.18 + i * 0.21), tr.y + 5 - k * 5, 1.5 + k * 3); ctx.lineWidth = 1.4; ctx.strokeStyle = `rgba(200,205,130,${1 - k})`; ctx.stroke(); }
}
// open 0..1 grows the hole; a small swirl warns before it opens
export function drawFloorHole(ctx, tr, t, open) {
  const rx = (tr.w / 2) * open; if (rx < 2) return;
  glow(ctx, tr.x, tr.y, rx * 1.5, 'rgba(150,60,255,1)', 0.6);
  ell(ctx, tr.x, tr.y + 4, rx, 11 * Math.sqrt(open)); ctx.fillStyle = '#000'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffb35c'; ctx.stroke();
  for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; ctx.beginPath(); ctx.ellipse(tr.x, tr.y + 4, rx * (0.8 - i * 0.2), 8 * open * (0.8 - i * 0.2), 0, a, a + 2.4); ctx.lineWidth = 2; ctx.strokeStyle = i % 2 ? '#ff3e8a' : '#a06bff'; ctx.stroke(); }
}
export function drawManhole(ctx, tr, t) {
  const rx = tr.w / 2;
  ell(ctx, tr.x, tr.y + 3, rx, 8); fs(ctx, '#6b7088', 2.2); ell(ctx, tr.x, tr.y + 3, rx - 5, 5.5); ctx.fillStyle = '#07060c'; ctx.fill();
  ctx.save(); ctx.translate(tr.x + rx * 0.62, tr.y - 1); ell(ctx, 0, 3, rx - 4, 6.5); fs(ctx, '#3a3d4d', 2); ell(ctx, 0, 0, rx - 4, 6.5); fs(ctx, '#8b90ad', 2);
  ctx.strokeStyle = '#4b4f63'; ctx.lineWidth = 1.5; ctx.beginPath(); for (const k of [-12, -4, 4, 12]) { ctx.moveTo(k - 2, -4); ctx.lineTo(k + 2, 4); } ctx.stroke(); ctx.restore();
  for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; circ(ctx, tr.x - rx * 0.4 + Math.sin(t * 2 + i) * 4, tr.y - k * 34, 3 + k * 6); ctx.fillStyle = `rgba(190,215,150,${0.35 * (1 - k)})`; ctx.fill(); }
}
