// Parallax backgrounds, platforms, ladders and decorations for each world.
import { W, H, PLAT_H, mulberry32 } from './levels.js';
import { OUT, TAU, rrect, starPath, shade, drawSeal } from './art.js';

const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function makeWorld(key, L) {
  const camMax = L.height - H;
  const rng = mulberry32(L.def.seed * 97);
  const par = (camY, f) => (camMax - camY) * f;
  // scattered items that cover the whole climb: y in [-camMax*f, H]
  const scatter = (count, f, extra = () => ({})) => Array.from({ length: count }, () => ({ x: rng() * W, y: -camMax * f + rng() * (H + camMax * f), p: rng() * TAU, s: 0.5 + rng(), ...extra() }));
  let vignette = null;
  const world = { key, flash: 0, thunder: false };

  world.drawFront = (ctx, t) => {
    if (!vignette) {
      vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
      vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(8,0,24,.55)');
    }
    ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
    if (world.flash > 0) { ctx.fillStyle = `rgba(230,220,255,${world.flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
  };

  if (key === 'forest') {
    const mountains = Array.from({ length: 14 }, (_, i) => [i * (W / 12) - 40, 60 + rng() * 110]);
    const trees = Array.from({ length: 11 }, (_, i) => ({ x: i * 95 + rng() * 40, h: 140 + rng() * 120, hue: Math.floor(rng() * 360), mush: rng() < 0.35 }));
    const flies = scatter(36, 0.5);
    world.drawBack = (ctx, camY, t) => {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, `hsl(${265 + Math.sin(t * 0.2) * 15},65%,16%)`); sky.addColorStop(0.55, `hsl(${318 + Math.sin(t * 0.3) * 12},70%,42%)`); sky.addColorStop(1, '#ffb05c');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // retro psychedelic sun
      const sx = 700, sy = 190 + par(camY, 0.04);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.12); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) { ctx.rotate(TAU / 18); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-22, -420); ctx.lineTo(22, -420); ctx.closePath(); ctx.fillStyle = `hsla(${(i * 20 + t * 40) % 360},100%,70%,.07)`; ctx.fill(); }
      ctx.restore();
      const sg = ctx.createLinearGradient(0, sy - 90, 0, sy + 90); sg.addColorStop(0, '#fff6b0'); sg.addColorStop(0.5, '#ffb347'); sg.addColorStop(1, '#ff3e8a');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 90, 0, TAU); ctx.fill();
      ctx.fillStyle = `hsl(${318 + Math.sin(t * 0.3) * 12},70%,42%)`;
      for (let i = 0; i < 6; i++) { const yy = sy + 10 + i * 14 + ((t * 10) % 14); ctx.fillRect(sx - 95, yy, 190, 3 + i * 0.8); }
      // mountains
      const my = H * 0.6 + par(camY, 0.1);
      ctx.beginPath(); ctx.moveTo(-40, H + 400);
      mountains.forEach(([x, h]) => ctx.lineTo(x, my - h));
      ctx.lineTo(W + 60, H + 400); ctx.closePath();
      const mg = ctx.createLinearGradient(0, my - 170, 0, my + 200); mg.addColorStop(0, '#7b3fa8'); mg.addColorStop(1, '#25103f');
      ctx.fillStyle = mg; ctx.fill();
      // trees and giant mushrooms
      const ty = H * 0.88 + par(camY, 0.22);
      trees.forEach((tr) => {
        const x = tr.x, hue = (tr.hue + t * 12) % 360;
        if (tr.mush) {
          ctx.fillStyle = '#6e4a7a'; ctx.fillRect(x - 9, ty - tr.h * 0.7, 18, tr.h * 0.7 + 300);
          ctx.beginPath(); ctx.ellipse(x, ty - tr.h * 0.7, 58, 34, 0, Math.PI, 0); ctx.fillStyle = `hsl(${hue},85%,55%)`; ctx.fill();
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, x, ty - tr.h * 0.75, 80, `hsla(${hue},100%,60%,.35)`); ctx.restore();
          for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x - 30 + k * 20, ty - tr.h * 0.7 - 12 - (k % 2) * 10, 5, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill(); }
        } else {
          ctx.fillStyle = '#2a1430'; ctx.fillRect(x - 7, ty - tr.h, 14, tr.h + 300);
          for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + (k - 1.5) * 22, ty - tr.h - 10 + (k % 2) * 18, 34, 0, TAU); ctx.fillStyle = `hsl(${(hue + k * 12) % 360},55%,${26 + k * 3}%)`; ctx.fill(); }
        }
      });
      // near hills
      const hy = H + 10 + par(camY, 0.38);
      ctx.fillStyle = '#170a26'; ctx.beginPath(); ctx.moveTo(0, H + 500);
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, hy - 40 - Math.sin(x * 0.012) * 30 - Math.sin(x * 0.03) * 10);
      ctx.lineTo(W, H + 500); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      flies.forEach((f) => { const x = f.x + Math.sin(t * f.s + f.p) * 30, y = f.y + par(camY, 0.5) + Math.cos(t * f.s * 0.7 + f.p) * 20; if (y > -20 && y < H + 20) glowDot(ctx, x, y, 9 + Math.sin(t * 4 + f.p) * 3, 'rgba(210,255,120,.8)'); });
      ctx.restore();
    };
  }

  if (key === 'campus') {
    const clouds = Array.from({ length: 7 }, () => ({ x: rng() * (W + 300), y: 30 + rng() * 160, s: 8 + rng() * 14, w: 70 + rng() * 80 }));
    const skyline = Array.from({ length: 20 }, (_, i) => ({ x: i * 50, w: 40 + rng() * 30, h: 40 + rng() * 120 }));
    const buildings = [
      { x: 10, w: 170, h: 200, c: '#e9e1cf', type: 'block', ticker: true },
      { x: 200, w: 120, h: 330, c: '#f4efe4', type: 'tower', sign: 'אוניברסיטת בר-אילן' },
      { x: 345, w: 200, h: 170, c: '#d9cdb3', type: 'round', sign: ['מדעי המידע', 'ויישומי בינה מלאכותית'] },
      { x: 565, w: 150, h: 240, c: '#ece6da', type: 'block', sign: 'ספרייה' },
      { x: 735, w: 210, h: 190, c: '#dfd4bd', type: 'block' },
    ];
    const palms = [190, 335, 555, 725, 945].map((x) => ({ x, h: 90 + rng() * 50 }));
    const SAY = ['יש מועד ב׳?', 'מי הביא סיכומים?', 'ChatGPT לא עזר!', 'מה יהיה במבחן?', 'הגשתי ב-23:59!', 'אני אוהב AI', 'איפה אולם 301?'];
    const students = Array.from({ length: 11 }, (_, i) => ({ x: rng() * W, d: rng() < 0.5 ? 1 : -1, s: 18 + rng() * 25, c: `hsl(${Math.floor(rng() * 360)},70%,55%)`, bag: `hsl(${Math.floor(rng() * 360)},60%,45%)`, skin: ['#f1c19b', '#d9a27c', '#a86b4a', '#f6cfae'][i % 4], hair: ['#3b2314', '#111', '#8a3b16', '#e0b04a'][Math.floor(rng() * 4)], laptop: rng() < 0.35, say: i % 3 === 0 ? SAY[i % SAY.length] : null, p: rng() * 12 }));
    const bgPapers = scatter(26, 0.45);
    world.drawBack = (ctx, camY, t) => {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#2b7fff'); sky.addColorStop(0.6, `hsl(${195 + Math.sin(t * 0.2) * 10},90%,72%)`); sky.addColorStop(1, '#ffe2b0');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, 820, 90 + par(camY, 0.03), 140, 'rgba(255,240,180,.8)'); ctx.restore();
      ctx.fillStyle = '#fff8d6'; ctx.beginPath(); ctx.arc(820, 90 + par(camY, 0.03), 42, 0, TAU); ctx.fill();
      clouds.forEach((c) => {
        const x = ((c.x + t * c.s) % (W + 300)) - 150, y = c.y + par(camY, 0.06);
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + k * c.w * 0.25, y - (k % 2) * 14, c.w * 0.22, 0, TAU); ctx.fill(); }
      });
      const sy = H * 0.62 + par(camY, 0.09);
      ctx.fillStyle = 'rgba(90,120,170,.55)';
      skyline.forEach((b) => ctx.fillRect(b.x, sy - b.h, b.w, b.h + 400));
      const by = H * 0.93 + par(camY, 0.2);
      buildings.forEach((b) => {
        const top = by - b.h;
        if (b.type === 'round') {
          ctx.beginPath(); ctx.moveTo(b.x, by + 300); ctx.lineTo(b.x, top + 40); ctx.quadraticCurveTo(b.x + b.w / 2, top - 40, b.x + b.w, top + 40); ctx.lineTo(b.x + b.w, by + 300); ctx.closePath();
          ctx.fillStyle = b.c; ctx.fill(); ctx.strokeStyle = '#a89d86'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = 'rgba(60,140,220,.55)';
          for (let k = 0; k < 9; k++) ctx.fillRect(b.x + 12 + k * 21, top + 50, 12, 90);
        } else {
          ctx.fillStyle = b.c; ctx.fillRect(b.x, top, b.w, b.h + 300);
          ctx.fillStyle = shade('#e9e1cf', -0.2); ctx.fillRect(b.x, top, b.w, 6);
          for (let r = 0; r < Math.floor(b.h / 26) - 1; r++) for (let c = 0; c < Math.floor(b.w / 24); c++) {
            const lit = hash(b.x + r * 13 + c * 7) > 0.7;
            ctx.fillStyle = lit ? '#ffe9a0' : 'rgba(60,130,210,.6)';
            ctx.fillRect(b.x + 8 + c * 24, top + 16 + r * 26, 14, 16);
          }
        }
        const cx = b.x + b.w / 2;
        if (b.type === 'tower') drawSeal(ctx, cx, top + 50, 34, t);
        if (b.sign) {
          const lines = [].concat(b.sign);
          ctx.font = `700 ${b.type === 'block' ? 17 : 15}px Rubik, Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
          const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18, hh = lines.length * 20 + 8;
          const cy = top + (b.type === 'tower' ? 112 : b.type === 'round' ? 34 : 26);
          rrect(ctx, cx - tw / 2, cy - hh / 2, tw, hh, 6); ctx.fillStyle = '#0d4f8b'; ctx.fill();
          ctx.fillStyle = '#fff'; lines.forEach((l, i) => ctx.fillText(l, cx, cy - hh / 2 + 15 + i * 20));
        }
        if (b.ticker && world.ticker) { // LED exam countdown board
          const bx = b.x + 10, bw = b.w - 20, ty = top + 22;
          rrect(ctx, bx - 3, ty - 3, bw + 6, 32, 5); ctx.fillStyle = '#2a2a33'; ctx.fill();
          ctx.fillStyle = '#0b0b12'; ctx.fillRect(bx, ty, bw, 26);
          ctx.save(); ctx.beginPath(); ctx.rect(bx, ty, bw, 26); ctx.clip();
          ctx.font = '800 16px Rubik, Arial'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.direction = 'rtl';
          const tw = ctx.measureText(world.ticker).width, off = (t * 70) % (tw + bw);
          ctx.fillStyle = '#ff6a3c'; ctx.shadowColor = '#ff3c1f'; ctx.shadowBlur = 8;
          ctx.fillText(world.ticker, bx + bw - off, ty + 14);
          ctx.restore();
        }
      });
      palms.forEach((p) => {
        const x = p.x, y = by + 10;
        ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y + 200); ctx.quadraticCurveTo(x + 10, y - p.h / 2, x + 4, y - p.h); ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU + Math.sin(t + k) * 0.08;
          ctx.strokeStyle = k % 2 ? '#2f9e44' : '#40c057'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(x + 4, y - p.h); ctx.quadraticCurveTo(x + 4 + Math.cos(a) * 30, y - p.h - 22, x + 4 + Math.cos(a) * 50, y - p.h + Math.abs(Math.sin(a)) * 16 + 6); ctx.stroke();
        }
      });
      const ly = H + 5 + par(camY, 0.36);
      ctx.fillStyle = '#5cbf5a'; ctx.fillRect(0, ly - 40, W, 500);
      ctx.fillStyle = '#c9bfa8'; ctx.fillRect(0, ly - 22, W, 12);
      students.forEach((s) => {
        const x = ((s.x + t * s.s * s.d) % (W + 60) + W + 60) % (W + 60) - 30, y = ly - 20, b = Math.abs(Math.sin(t * 8 + s.p)) * 2, st = Math.sin(t * 8 + s.p) * 3;
        ctx.strokeStyle = OUT; ctx.lineWidth = 1.5;
        ctx.fillStyle = '#2b3a67'; ctx.fillRect(x - 4 + st * 0.5, y - 14, 3.5, 14); ctx.fillRect(x + 1 - st * 0.5, y - 14, 3.5, 14);
        rrect(ctx, x - 5 - s.d * 6, y - 33 - b, 6, 13, 2); ctx.fillStyle = s.bag; ctx.fill(); ctx.stroke();
        rrect(ctx, x - 5.5, y - 34 - b, 11, 21, 3); ctx.fillStyle = s.c; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y - 40 - b, 6, 0, TAU); ctx.fillStyle = s.skin; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y - 42 - b, 6.2, Math.PI, 0); ctx.fillStyle = s.hair; ctx.fill();
        if (s.laptop) { ctx.fillStyle = '#c9ced8'; ctx.fillRect(x + s.d * 4, y - 27 - b, s.d * 10, 7); ctx.fillStyle = '#22e4ff'; ctx.fillRect(x + s.d * 5, y - 26 - b, s.d * 8, 3); }
        if (s.say && (t + s.p) % 11 < 2.6) {
          ctx.font = '700 12px Rubik, Arial'; ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const w = ctx.measureText(s.say).width + 14;
          rrect(ctx, x - w / 2, y - 74 - b, w, 20, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
          ctx.fillStyle = OUT; ctx.fillText(s.say, x, y - 63 - b);
        }
      });
      bgPapers.forEach((p) => {
        const x = (p.x + t * 25 * p.s) % W, y = p.y + par(camY, 0.45) + Math.sin(t * 2 + p.p) * 12;
        if (y < -20 || y > H + 20) return;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * p.s + p.p); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-5, -6, 10, 12); ctx.restore();
      });
    };
  }

  if (key === 'cave') {
    const crystals = scatter(28, 0.25, () => ({ hue: rng() * 360, h: 30 + rng() * 70 }));
    const pillars = Array.from({ length: 8 }, (_, i) => ({ x: i * 130 + rng() * 40, w: 40 + rng() * 40 }));
    const embers = scatter(40, 0.6);
    world.drawBack = (ctx, camY, t) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0b0216'); g.addColorStop(0.6, '#24093b'); g.addColorStop(1, '#4a0d2a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const py = par(camY, 0.12);
      ctx.fillStyle = '#160629';
      pillars.forEach((p) => { ctx.beginPath(); ctx.moveTo(p.x, -50); ctx.lineTo(p.x + p.w, -50); ctx.lineTo(p.x + p.w * 0.7, H + 50); ctx.lineTo(p.x + p.w * 0.3, H + 50); ctx.closePath(); ctx.fill(); });
      for (let x = 0; x < W; x += 48) { const l = 40 + hash(x) * 70; ctx.beginPath(); ctx.moveTo(x, -10 + (py % 60)); ctx.lineTo(x + 24, -10 + (py % 60)); ctx.lineTo(x + 12, l + (py % 60)); ctx.closePath(); ctx.fill(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      crystals.forEach((c) => {
        const y = c.y + par(camY, 0.25); if (y < -100 || y > H + 100) return;
        const hue = (c.hue + t * 30) % 360;
        glowDot(ctx, c.x, y - c.h / 2, c.h * 1.2, `hsla(${hue},100%,55%,.35)`);
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath(); ctx.moveTo(c.x + k * 12 - 7, y); ctx.lineTo(c.x + k * 14, y - c.h * (k ? 0.65 : 1)); ctx.lineTo(c.x + k * 12 + 7, y); ctx.closePath();
          ctx.fillStyle = `hsla(${(hue + k * 25) % 360},100%,65%,.55)`; ctx.fill();
        }
      });
      embers.forEach((e) => { const y = ((e.y + par(camY, 0.6) - t * 30 * e.s) % (H + 200) + H + 200) % (H + 200) - 100, x = e.x + Math.sin(t + e.p) * 15; glowDot(ctx, x, y, 6, `hsla(${20 + e.p * 6},100%,60%,.9)`); });
      const lava = Math.max(0, 1 - (camMax - camY) / 400);
      if (lava > 0) { const lg = ctx.createLinearGradient(0, H - 160, 0, H); lg.addColorStop(0, 'rgba(255,60,0,0)'); lg.addColorStop(1, `rgba(255,90,20,${0.45 * lava})`); ctx.fillStyle = lg; ctx.fillRect(0, H - 160, W, 160); }
      ctx.restore();
    };
  }

  if (key === 'castle') {
    const stars = scatter(110, 0.15);
    const towers = [[40, 120, 40], [150, 200, 60], [290, 150, 46], [420, 260, 70], [560, 170, 50], [690, 230, 64], [830, 140, 44]];
    const bats = Array.from({ length: 6 }, () => ({ x: rng() * W, y: 40 + rng() * 200, s: 40 + rng() * 60, p: rng() * 6 }));
    let next = 4;
    world.drawBack = (ctx, camY, t) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#04021a'); g.addColorStop(0.6, '#1b0b42'); g.addColorStop(1, '#4b1a63');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      stars.forEach((s) => { const y = s.y + par(camY, 0.15); if (y < 0 || y > H) return; ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 * s.s + s.p)); ctx.fillStyle = '#fff'; ctx.fillRect(s.x, y, 2, 2); });
      ctx.globalAlpha = 1;
      // aurora
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const base = 120 + k * 45 + par(camY, 0.05);
        ctx.beginPath(); ctx.moveTo(0, base + 120);
        for (let x = 0; x <= W; x += 30) ctx.lineTo(x, base + Math.sin(x * 0.008 + t * 0.6 + k * 2) * 35);
        ctx.lineTo(W, base + 120); ctx.closePath();
        const ag = ctx.createLinearGradient(0, base - 40, 0, base + 120);
        ag.addColorStop(0, `hsla(${(t * 25 + k * 70) % 360},100%,60%,.28)`); ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag; ctx.fill();
      }
      ctx.restore();
      const mx = 210, my = 130 + par(camY, 0.03);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, mx, my, 170, 'rgba(200,210,255,.45)'); ctx.restore();
      ctx.fillStyle = '#f2efff'; ctx.beginPath(); ctx.arc(mx, my, 62, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(160,150,200,.5)'; [[-20, -10, 12], [18, 14, 9], [10, -24, 7], [-14, 22, 6]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(mx + a, my + b, r, 0, TAU); ctx.fill(); });
      bats.forEach((b) => {
        const x = ((b.x + t * b.s) % (W + 80)) - 40, y = b.y + Math.sin(t * 3 + b.p) * 10 + par(camY, 0.08), f = Math.sin(t * 18 + b.p) * 6;
        ctx.fillStyle = '#0a0418'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y - 4 - f); ctx.lineTo(x - 5, y + 2); ctx.lineTo(x, y + 3); ctx.lineTo(x + 5, y + 2); ctx.lineTo(x + 10, y - 4 - f); ctx.closePath(); ctx.fill();
      });
      const cy = H * 0.82 + par(camY, 0.14);
      ctx.fillStyle = '#12082a';
      ctx.fillRect(0, cy - 70, W, 600);
      towers.forEach(([x, h, w]) => {
        ctx.fillRect(x, cy - 70 - h, w, h + 10);
        ctx.beginPath(); ctx.moveTo(x - 6, cy - 70 - h); ctx.lineTo(x + w / 2, cy - 70 - h - w * 0.9); ctx.lineTo(x + w + 6, cy - 70 - h); ctx.closePath(); ctx.fill();
        for (let k = 0; k < 3; k++) if (hash(x + k) > 0.3) { ctx.fillStyle = `rgba(255,200,90,${0.6 + Math.sin(t * 3 + x + k) * 0.3})`; ctx.fillRect(x + w / 2 - 4, cy - 50 - h + k * 34, 8, 14); ctx.fillStyle = '#12082a'; }
      });
      for (let x = 0; x < W; x += 30) ctx.fillRect(x, cy - 86, 16, 18);
      // lightning
      next -= 1 / 60;
      if (next <= 0) { world.flash = 1; world.thunder = true; next = 5 + rng() * 7; }
      world.flash = Math.max(0, world.flash - 0.03);
    };
  }

  // ---------- platforms / ladders / decor ----------
  world.drawPlatform = (ctx, p, t) => {
    const { x1, x2, y } = p, w = x2 - x1, h = p.float ? 16 : PLAT_H;
    if (key === 'forest') {
      rrect(ctx, x1, y, w, h, 8);
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#8a5a35'); g.addColorStop(1, '#4a2a18');
      ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.fillStyle = 'rgba(30,15,5,.35)';
      for (let x = x1 + 14; x < x2 - 10; x += 34) { ctx.beginPath(); ctx.ellipse(x + hash(x + y) * 10, y + h * 0.6, 4, 2.5, 0, 0, TAU); ctx.fill(); }
      rrect(ctx, x1 - 2, y - 4, w + 4, 9, 5); ctx.fillStyle = '#4cd964'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7dff8c';
      for (let x = x1 + 4; x < x2 - 4; x += 9) { const hh = 4 + hash(x * 3 + y) * 5; ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x + 2 + Math.sin(t * 2 + x) * 1.5, y - 2 - hh); ctx.lineTo(x + 4, y - 2); ctx.fill(); }
    } else if (key === 'campus') {
      rrect(ctx, x1, y, w, h, 3); ctx.fillStyle = '#6b3f22'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.rect(x1 + 4, y + 4, w - 8, h - 7); ctx.clip();
      let x = x1 + 4;
      while (x < x2 - 4) { const bw = 5 + hash(x + y) * 7, hue = Math.floor(hash(x * 1.7 + y) * 360); ctx.fillStyle = `hsl(${hue},65%,${45 + hash(x) * 15}%)`; ctx.fillRect(x, y + 4 + hash(x * 2) * 3, bw - 1, h); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + 1, y + 8, bw - 3, 1.5); x += bw; }
      ctx.restore();
      ctx.fillStyle = '#a8703f'; ctx.fillRect(x1, y - 3, w, 6); ctx.strokeRect(x1, y - 3, w, 6);
    } else if (key === 'cave') {
      rrect(ctx, x1, y, w, h, 6);
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#5a4c80'); g.addColorStop(1, '#2a2045');
      ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `hsla(${(t * 40 + y) % 360},100%,65%,.7)`; ctx.lineWidth = 2;
      ctx.beginPath(); for (let x = x1 + 10; x < x2 - 10; x += 26) { ctx.moveTo(x, y + 4 + hash(x) * 6); ctx.lineTo(x + 13, y + 10 + hash(x + 1) * 6); } ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#8576b3'; ctx.fillRect(x1 + 4, y, w - 8, 3);
    } else {
      ctx.fillStyle = '#5b5f78'; ctx.fillRect(x1, y, w, h); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.strokeRect(x1, y, w, h);
      ctx.strokeStyle = 'rgba(20,15,40,.6)'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(x1, y + h / 2); ctx.lineTo(x2, y + h / 2);
      for (let x = x1; x < x2; x += 32) { ctx.moveTo(x, y); ctx.lineTo(x, y + h / 2); ctx.moveTo(x + 16, y + h / 2); ctx.lineTo(x + 16, y + h); }
      ctx.stroke();
      ctx.fillStyle = '#8b90ad'; ctx.fillRect(x1, y, w, 3);
    }
  };

  world.drawLadder = (ctx, l, t) => {
    const top = l.top - 4, bot = l.bottom, x = l.x;
    const rail = key === 'forest' ? '#2f9e44' : key === 'campus' ? '#8a5530' : key === 'cave' ? '#d9b98a' : '#8b90ad';
    const rung = key === 'forest' ? '#51cf66' : key === 'campus' ? '#b07a45' : key === 'cave' ? '#e8d1a8' : '#b8bdd6';
    ctx.lineCap = 'round';
    for (const sx of [-14, 14]) {
      ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + sx, top); ctx.lineTo(x + sx, bot); ctx.stroke();
      ctx.strokeStyle = rail; ctx.lineWidth = 4; ctx.stroke();
    }
    for (let y = top + 14; y < bot - 4; y += 18) {
      const sag = key === 'cave' ? 3 : 0;
      ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.quadraticCurveTo(x, y + sag, x + 14, y); ctx.stroke();
      ctx.strokeStyle = rung; ctx.lineWidth = 3; ctx.stroke();
    }
    if (key === 'forest') for (let y = top + 20; y < bot; y += 36) { ctx.fillStyle = '#69db7c'; ctx.beginPath(); ctx.ellipse(x - 18, y, 6, 3, -0.6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + 18, y + 14, 6, 3, 0.6, 0, TAU); ctx.fill(); }
  };

  const NOTES = ['מבחן מחר!', 'הגשה עד 23:59', 'בוחן פתע', 'אין הארכות!', 'שבוע מבחנים', 'ממוצע: 56', 'מועד ב׳', 'פרויקט AI להגשה', 'בוחן SQL', 'Python ב-8:00', 'סמינר צ׳טבוטים'];
  world.drawDecor = (ctx, d, t) => {
    const { x, y, v } = d, kind = v % 3;
    if (key === 'forest') {
      if (kind === 0) { // glowing flower
        ctx.strokeStyle = '#2f9e44'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y - 22); ctx.stroke();
        const hue = (v + t * 50) % 360;
        for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + t; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 5, y - 24 + Math.sin(a) * 5, 4, 3, a, 0, TAU); ctx.fillStyle = `hsl(${hue},90%,65%)`; ctx.fill(); }
        ctx.beginPath(); ctx.arc(x, y - 24, 3, 0, TAU); ctx.fillStyle = '#fff6b0'; ctx.fill();
      } else if (kind === 1) {
        ctx.fillStyle = '#f2dfc0'; ctx.fillRect(x - 3, y - 14, 6, 12);
        ctx.beginPath(); ctx.ellipse(x, y - 14, 11, 8, 0, Math.PI, 0); ctx.fillStyle = `hsl(${v % 360},80%,55%)`; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.stroke();
      } else { ctx.fillStyle = '#4cd964'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * 4 - 2, y - 3); ctx.lineTo(x + k * 5, y - 14 - Math.abs(k) * -2); ctx.lineTo(x + k * 4 + 2, y - 3); ctx.fill(); } }
    } else if (key === 'campus') {
      if (kind === 0) { // notice board
        ctx.fillStyle = '#5c3a1e'; ctx.fillRect(x - 2, y - 28, 4, 26);
        const msg = NOTES[v % NOTES.length];
        ctx.font = '700 11px Rubik, Arial'; const w = ctx.measureText(msg).width + 14;
        ctx.save(); ctx.translate(x, y - 40); ctx.rotate(Math.sin(v) * 0.08);
        rrect(ctx, -w / 2, -12, w, 24, 3); ctx.fillStyle = '#fff3b0'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#d7263d'; ctx.beginPath(); ctx.arc(0, -10, 3, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1a0f2e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(msg, 0, 1);
        ctx.restore();
      } else if (kind === 1) { // coffee cup
        rrect(ctx, x - 7, y - 16, 14, 16, 3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#c98a4b'; ctx.fillRect(x - 7, y - 10, 14, 5);
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(x - 2, y - 19); ctx.quadraticCurveTo(x + 2 + Math.sin(t * 4 + v) * 2, y - 24, x - 1, y - 30); ctx.stroke();
      } else { // stack of books
        for (let k = 0; k < 3; k++) { rrect(ctx, x - 12 + k * 2, y - 8 - k * 7, 24 - k * 3, 7, 1.5); ctx.fillStyle = `hsl(${(v * 37 + k * 90) % 360},70%,50%)`; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); }
      }
    } else if (key === 'cave') {
      const hue = (v * 13 + t * 40) % 360;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, x, y - 12, 30, `hsla(${hue},100%,60%,.5)`); ctx.restore();
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * 7 - 4, y); ctx.lineTo(x + k * 8, y - (k ? 14 : 24)); ctx.lineTo(x + k * 7 + 4, y); ctx.closePath(); ctx.fillStyle = `hsl(${(hue + k * 30) % 360},95%,65%)`; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); }
    } else {
      if (kind === 2) { // banner
        ctx.fillStyle = '#5c3a1e'; ctx.fillRect(x - 2, y - 46, 4, 44);
        ctx.beginPath(); ctx.moveTo(x + 2, y - 46); ctx.lineTo(x + 26 + Math.sin(t * 3 + v) * 3, y - 42); ctx.lineTo(x + 2, y - 30); ctx.closePath(); ctx.fillStyle = '#7b2cbf'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke();
      } else { // torch
        ctx.fillStyle = '#5c3a1e'; ctx.fillRect(x - 2.5, y - 24, 5, 22);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, x, y - 30, 45, 'rgba(255,140,40,.55)'); ctx.restore();
        ctx.beginPath(); ctx.moveTo(x - 6, y - 24); ctx.quadraticCurveTo(x + Math.sin(t * 15 + v) * 4, y - 46, x + 6, y - 24); ctx.closePath(); ctx.fillStyle = '#ff8a1f'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 3, y - 24); ctx.quadraticCurveTo(x + Math.sin(t * 18 + v) * 2, y - 36, x + 3, y - 24); ctx.closePath(); ctx.fillStyle = '#ffe066'; ctx.fill();
      }
    }
  };
  return world;
}
