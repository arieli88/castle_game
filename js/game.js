// Game engine: physics, entities, camera, HUD and the menu backdrop.
import { W, H, ROW_H, PLAT_H, LEVELS, buildLevel } from './levels.js';
import { makeWorld } from './backgrounds.js';
import * as A from './art.js';
import { sfx, playMusic, stopMusic } from './audio.js';

const G = 1800, JUMP_V = 690, RUN = 265, CLIMB = 175, HERO_S = 0.88;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const overlap = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
const footBox = (x, y, w, h) => ({ x1: x - w / 2, x2: x + w / 2, y1: y - h, y2: y });
const midBox = (x, y, w, h) => ({ x1: x - w / 2, x2: x + w / 2, y1: y - h / 2, y2: y + h / 2 });
const inBox = (x, y, b, m = 0) => x > b.x1 - m && x < b.x2 + m && y > b.y1 - m && y < b.y2 + m;

const ENEMY = {
  goblin: { w: 34, h: 50, hp: 2, speed: 55 }, exam: { w: 32, h: 54, hp: 2, speed: 72 }, lecturer: { w: 30, h: 84, hp: 3, speed: 48 }, beetle: { w: 46, h: 34, hp: 3, speed: 45 }, knight: { w: 30, h: 82, hp: 4, speed: 60, charge: 1.6 },
  jack: { w: 40, h: 52, hp: 2, speed: 62 }, zombie: { w: 30, h: 80, hp: 3, speed: 36, charge: 1.6 }, fan: { w: 30, h: 84, hp: 3, speed: 55 }, haredi: { w: 30, h: 86, hp: 3, speed: 50 },
  farmer: { w: 30, h: 84, hp: 3, speed: 50 }, cow: { w: 66, h: 56, hp: 4, speed: 32, charge: 2.6 }, horse: { w: 58, h: 72, hp: 3, speed: 60, charge: 2.7 }, stork: { w: 38, h: 22, hp: 1 },
  wasp: { w: 34, h: 24, hp: 1 }, clock: { w: 38, h: 36, hp: 1 }, bat: { w: 42, h: 24, hp: 1 }, ghost: { w: 32, h: 36, hp: 2 }, pigeon: { w: 36, h: 24, hp: 1 }, drone: { w: 44, h: 26, hp: 1 },
};
const HAZ = { boulder: { r: 18, hp: 2, bounce: 0 }, book: { r: 13, hp: 1, bounce: 0.5 }, crystal: { r: 15, hp: 2, bounce: 0 }, barrel: { r: 17, hp: 3, bounce: 0 }, pumpkin: { r: 16, hp: 2, bounce: 0 }, ball: { r: 14, hp: 2, bounce: 0.55 }, tire: { r: 17, hp: 2, bounce: 0.3 }, instrument: { r: 17, hp: 2, bounce: 0.4 } };
const BOSS = {
  troll: { w: 80, h: 165, shot: 'pebble' }, prof: { w: 62, h: 160, shot: 'bin' },
  golem: { w: 90, h: 160, shot: 'shard' }, wizard: { w: 70, h: 190, shot: 'fire' },
  nightlec: { w: 60, h: 175, shot: 'plane' }, blackhole: { w: 110, h: 150, shot: 'pebble' },
  police: { w: 150, h: 235, shot: 'water' }, wannabe: { w: 70, h: 185, shot: 'note' },
};
const BINARY = ['110', '111', '1000011']; // 6, 7 and 67: only the professor (boss 1) uses them
const TAUNTS = {
  troll: ['גררר!', 'סלע בשבילך!', 'אף אחד לא עובר!'],
  prof: ['110!', '111!', '1000011!', '110… 111!', 'בוחן פתע!', 'זה יהיה במבחן!'],
  golem: ['קררררק…', 'רוּוּם…', 'קריסטלים!'],
  wizard: ['חה חה חה!', 'לעולם לא תגיעו!', 'הכלוב שלי!'],
  nightlec: ['כזה מן…', 'פייתון!', 'תקשורת מחשבים!', 'בהצלחה לכם תלמידים!', 'כזה מן… פייתון!'],
  police: ['פנו את הכביש!', 'ההפגנה לא חוקית!', 'מכת״זית, אש!', 'לזוז! לזוז!', 'עוד צעד ואתם רטובים!'],
  wannabe: ['אני לא גר בחווה', 'דו חוגי לנצח', 'קונסרבטריון'],
  blackhole: ['שלוווווורפ…', 'הכל נבלע!', 'אין יציאה מפ״ת!', 'עוד קצת… תתקרבו…'],
};
const LECTURER_LINES = ['מי שלא הגיש – נכשל!', 'זה יהיה במבחן!', 'נוכחות חובה!', 'תפתחו את ה-Python', 'בוחן פתע!', 'איפה הפרויקט ב-AI?'];
const FAN_LINES = [['אוֹלֶה, אוֹלֶה!', 'שופט, משקפיים!', 'יאללה צהובים!', 'צהוב-שחור!'], ['אוֹלֶה, אוֹלֶה!', 'שופט, משקפיים!', 'יאללה אדומים!', 'אדום-לבן!']]; // by team (e.v)
const PROTEST_LINES = ['גוועלד!', 'עד מתי?!', 'גוועלד!!!', 'עד מתייי?!', 'לא זזים!', 'גוווועלד!'];
const EASY_SLOW = 0.85; // phones: enemies, their shots and rolling objects run at this speed
const EXAM_TIME = 120; // 2:00, the levels are 1.5x wide
const POWER_TEXT = { spread: 'יריה משולשת!', rapid: 'יריה מהירה!', shield: 'מגן!', heart: 'חיים נוספים!', coffee: 'קפה! מהירות!' };
export const RESCUE_NAME = { princess: 'הנסיכה', prince: 'הנסיך' };

export class Game {
  constructor(canvas, input, hooks) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.in = input; this.hooks = hooks;
    this.running = false; this.paused = false; this.t = 0; this.acc = 0;
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas); // also catches the phone layout (side columns, rotation)
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }
  resize() {
    const r = { width: this.cv.clientWidth, height: this.cv.clientHeight }; // layout size, also right when the page is rotated
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = Math.max(1, Math.round(r.width * dpr));
    this.cv.height = Math.max(1, Math.round(r.height * dpr));
    this.k = this.cv.width / W;
  }
  frame = (now) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now; this.t += dt;
    if (this.in.pauseHit) { this.in.pauseHit = false; if (this.running) this.setPaused(!this.paused); }
    if (this.running && !this.paused) {
      this.acc += dt;
      while (this.acc >= 1 / 60) { this.update(1 / 60); this.acc -= 1 / 60; if (!this.running) break; }
    }
    this.render();
    requestAnimationFrame(this.frame);
  };
  setPaused(v) {
    if (!this.running || this.state === 'dying') return;
    this.paused = v; this.acc = 0; this.in.reset();
    this.hooks.onPause?.(v);
  }

  // ---------- lifecycle ----------
  // easy = touch controls: more forgiving input, slower threats and one extra heart (not counted in the bonus)
  start(hero, rescue, level = 0, easy = false) {
    this.hero = hero; this.rescue = rescue; this.easy = easy;
    this.score = 0; this.lives = easy ? 5 : 4; this.levelIdx = level; this.god = false; this.cheated = false;
    this.aimSkill = { straight: 1, lead: 1, low: 1, triple: 1 }; // what works on this player; carries over from boss to boss
    this.in.reset(); this.paused = false;
    this.load(level);
    this.running = true;
  }
  // cheats: jump to a level / toggle god mode. Cheated runs are not saved to the leaderboard.
  skipTo(i) {
    if (!this.running || this.state === 'dying' || !LEVELS[i]) return;
    this.cheated = true; this.paused = false; this.levelIdx = i; this.load(i);
  }
  toggleGod() {
    if (!this.running) return;
    this.god = !this.god; this.cheated = true;
    this.text(this.p.x, this.p.y - 110, this.god ? 'GOD MODE' : 'GOD OFF', '#ffd23f', 28);
  }
  quit() { this.running = false; this.paused = false; stopMusic(); }
  load(i) {
    const L = (this.L = buildLevel(i));
    this.world = makeWorld(L.def.key, L);
    this.p = { x: L.start.x, y: L.start.y, vx: 0, vy: 0, face: 1, onGround: true, climbing: null, coyote: 0, jumpBuf: 0, hopT: 0, cool: 0, shootT: 0, inv: 0, hurtT: 0, phase: 0, state: 'idle', blinkT: 2, blink: 0, shield: 0, rot: 0, power: { spread: 0, rapid: 0, coffee: 0 } };
    this.coins = L.coins.map((c) => ({ ...c }));
    this.gems = L.gems.map((g) => ({ ...g }));
    this.powerups = L.powerups.map((p) => ({ ...p }));
    this.enemies = [
      ...L.walkers.map((w) => ({ ...w, kind: 'walker', dir: Math.random() < 0.5 ? 1 : -1, hp: ENEMY[w.type].hp, flash: 0, t: Math.random() * 5, v: Math.floor(Math.random() * 4), shootCd: rand(1.5, 3), throwT: 0, sayT: 0 })),
      ...L.flyers.map((f) => ({ ...f, kind: 'flyer', y: f.y0, yOff: 0, dir: Math.random() < 0.5 ? 1 : -1, hp: ENEMY[f.type].hp, flash: 0, t: f.ph, x1: Math.max(60, f.x - 420), x2: Math.min(L.width - 60, f.x + 420), swoop: 0, swoopCd: rand(1, 4) })),
    ];
    this.traps = L.traps.map((q) => ({ ...q, stand: 0, broken: 0 }));
    this.hazards = []; this.bullets = []; this.shots = []; this.papers = []; this.stalas = []; this.parts = []; this.texts = [];
    this.boss = { ...L.boss, max: L.boss.hp, timer: 2.2, shotTimer: 3.5, throwT: 0, flash: 0, dead: false, gone: false, deathT: 0, taunt: null, tauntT: 0, t: 0 };
    this.portal = null;
    this.cage = L.def.final ? { x: L.cageX, y: L.topY, open: 0, rx: L.cageX, face: L.boss.face } : null;
    this.cam = { x: 0, y: L.height - H }; this.shake = 0;
    this.state = 'intro'; this.stateT = 0; this.levelTime = 0; this.bonus = 0;
    this.paperT = 1.2; this.stalaT = 3; this.shoutT = 1;
    this.examT = L.def.papers ? EXAM_TIME : 0; this.diploma = null;
    playMusic(L.def.key);
  }
  finish(win) {
    this.running = false;
    stopMusic();
    this.hooks.onEnd?.({ win, score: Math.round(this.score), level: this.levelIdx + 1, hero: this.hero, cheated: this.cheated });
  }

  // ---------- update ----------
  update(dt) {
    this.stateT += dt;
    const p = this.p;
    if (this.state === 'intro') { if (this.stateT > 2.4) { this.state = 'play'; this.stateT = 0; } }
    else if (this.state === 'play') {
      this.levelTime += dt;
      this.updatePlayer(dt);
      this.updateTraps(dt);
      const threatDt = this.easy ? dt * EASY_SLOW : dt;
      this.updateEnemies(threatDt);
      this.updateHazards(threatDt);
      this.updateBoss(dt);
      this.updateExtras(dt);
      this.updateBullets(dt);
      this.updateItems(dt);
      this.updateGoal(dt);
    } else if (this.state === 'dying') {
      p.vy += G * dt; p.y += p.vy * dt; p.rot += dt * 9;
      if (this.stateT > 2) this.finish(false);
    } else if (this.state === 'clear') {
      if (this.stateT > 3.2) {
        if (this.levelIdx < LEVELS.length - 1) { this.levelIdx++; this.load(this.levelIdx); }
        else this.finish(true);
      }
    } else if (this.state === 'rescue') {
      const c = this.cage, tx = p.x - c.face * 46;
      c.rx += clamp(tx - c.rx, -120 * dt, 120 * dt);
      if (Math.random() < 0.35) this.burst(this.cam.x + rand(60, W - 60), this.cam.y + rand(40, 260), 1, ['#ff3e6c', '#ff9ec7'], 60, { type: 'heart', g: -40, life: 2 });
      if (Math.random() < 0.25) this.burst(this.cam.x + rand(40, W - 40), this.cam.y - 20, 1, ['#2a2145'], 40, { type: 'cap', g: 160, life: 3.5 });
      if (this.stateT % 0.6 < dt) this.firework(this.cam.x + rand(120, W - 120), this.cam.y + rand(60, 220));
      if (this.stateT > 5.5) this.finish(true);
    }
    // blink
    p.blinkT -= dt; if (p.blinkT < 0) { p.blink = 0.12; p.blinkT = rand(2, 4.5); } p.blink = Math.max(0, p.blink - dt);
    this.updateParticles(dt);
    const target = clamp(p.y - H * 0.62, 0, this.L.height - H);
    this.cam.y += (target - this.cam.y) * Math.min(1, dt * 6);
    const tx = clamp(p.x - W / 2, 0, this.L.width - W); // follows the hero sideways in wide levels
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 6);
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  ladderAt(x, y) { return this.L.ladders.find((l) => Math.abs(l.x - x) < (this.easy ? 28 : 16) && y >= l.top - 2 && y <= l.bottom + 2); }
  landOn(x, prevY, y, m) {
    let best = null;
    for (const pl of this.L.platforms) {
      if (x >= pl.x1 - m && x <= pl.x2 + m && prevY <= pl.y + 0.01 && y >= pl.y && (!best || pl.y < best.y)) best = pl;
    }
    return best;
  }
  platformUnder(x, footY) { return this.L.platforms.find((pl) => x >= pl.x1 && x <= pl.x2 && Math.abs(pl.y - footY) < 2); }
  playerBox() {
    const { x, y, crouch } = this.p;
    return this.easy ? footBox(x, y, 20, crouch ? 44 : 66) : footBox(x, y, 26, crouch ? 50 : 72);
  }

  updatePlayer(dt) {
    const p = this.p, I = this.in;
    const jumpHit = I.jumpHit; I.jumpHit = false;
    // phones: a press just before landing still jumps
    p.jumpBuf = jumpHit && this.easy ? 0.12 : Math.max(0, p.jumpBuf - dt); p.hopT = Math.max(0, p.hopT - dt);
    p.inv = Math.max(0, p.inv - dt); p.hurtT = Math.max(0, p.hurtT - dt); p.cool -= dt; p.shootT -= dt;
    p.shield = Math.max(0, p.shield - dt);
    for (const k in p.power) p.power[k] = Math.max(0, p.power[k] - dt);
    const swamp = p.onGround && !p.climbing && this.trapUnder()?.kind === 'swamp';
    const spd = RUN * (p.power.coffee > 0 ? 1.35 : 1) * (swamp ? 0.4 : 1);
    const dir = (I.right ? 1 : 0) - (I.left ? 1 : 0);

    if (p.climbing) {
      const l = p.climbing;
      p.x = l.x; p.vx = 0; p.vy = 0;
      const v = I.up ? -CLIMB : I.down ? CLIMB : 0;
      p.y += v * dt; if (v) p.phase += dt * 9;
      if (p.y <= l.top) { p.y = l.top; p.climbing = null; p.onGround = true; }
      else if (p.y >= l.bottom) { p.y = l.bottom; p.climbing = null; p.onGround = true; }
      if (jumpHit && dir) { p.climbing = null; p.onGround = false; p.vy = -JUMP_V * 0.65; p.vx = dir * spd; p.face = dir; sfx('jump'); }
      p.state = p.climbing ? 'climb' : 'idle';
    } else {
      const target = dir * spd, acc = p.onGround ? 2600 : 1500;
      p.vx = p.vx < target ? Math.min(target, p.vx + acc * dt) : Math.max(target, p.vx - acc * dt);
      if (dir) p.face = dir;
      const lad = this.ladderAt(p.x, p.y);
      // up + fire means "aim up", so it doesn't grab a ladder
      if (lad && ((I.up && !I.fire && p.y > lad.top + 1) || (I.down && p.onGround && Math.abs(p.y - lad.top) < 3))) {
        p.climbing = lad; p.x = lad.x; p.vx = 0; p.vy = 0; p.jumpBuf = 0; p.onGround = false; p.crouch = false;
        if (I.down) p.y += 3;
        p.state = 'climb';
      } else {
        // down on the ground (not at a ladder top) = crouch; with left/right = crawl slowly
        p.crouch = I.down && p.onGround && !jumpHit;
        if (p.crouch) p.vx = clamp(p.vx, -spd * 0.4, spd * 0.4);
        p.coyote = p.onGround ? 0.1 : p.coyote - dt;
        if ((jumpHit || p.jumpBuf > 0) && p.coyote > 0) {
          if (!jumpHit) p.hopT = 0.1; // the button may already be up: still give a usable hop
          p.jumpBuf = 0;
          p.vy = -JUMP_V * (swamp ? 0.78 : 1); p.onGround = false; p.coyote = 0; sfx('jump');
          this.burst(p.x, p.y, 6, ['#fff', '#ffe9c2'], 90, { g: 200, size: 4 });
        }
        if (!I.jump && p.hopT <= 0 && p.vy < -260) p.vy = -260;
        p.vy = Math.min(p.vy + G * dt, 950);
        const prevY = p.y;
        p.x = clamp(p.x + p.vx * dt, 16, this.L.width - 16);
        p.y += p.vy * dt;
        const was = p.onGround; p.onGround = false;
        if (p.vy >= 0) {
          const pl = this.landOn(p.x, prevY, p.y, 6);
          if (pl) { p.y = pl.y; p.vy = 0; p.onGround = true; if (!was) { sfx('land'); this.burst(p.x, p.y, 5, ['#fff'], 70, { g: 150, size: 3 }); } }
        }
        p.state = !p.onGround ? (p.vy < 0 ? 'jump' : 'fall') : p.crouch ? 'crouch' : Math.abs(p.vx) > 20 ? 'run' : 'idle';
        if (p.state === 'run' || p.state === 'crouch') p.phase += (dt * Math.abs(p.vx)) / 22;
      }
    }
    if (I.fire && p.cool <= 0 && !p.climbing) this.shoot();
  }
  // ---------- floor traps: all of them drop the hero to the floor below, without costing a heart ----------
  trapUnder() { const p = this.p; return this.traps.find((q) => Math.abs(p.y - q.y) < 2 && Math.abs(p.x - q.x) < q.w / 2 - 6); }
  // black holes: 0 closed, a small swirl as a warning, then 1 = open
  holeOpen(q) {
    const c = (this.levelTime + q.ph) % 7;
    return c < 3 ? 0 : c < 4.2 ? 0.3 : c < 4.4 ? 0.3 + (c - 4.2) * 3.5 : c < 6.8 ? 1 : (7 - c) * 5;
  }
  updateTraps(dt) {
    const p = this.p, on = p.onGround && !p.climbing ? this.trapUnder() : null;
    for (const q of this.traps) {
      q.broken = Math.max(0, q.broken - dt);
      if (q !== on) { q.stand = Math.max(0, q.stand - dt * 2); continue; }
      if (q.kind === 'swamp') { q.stand = p.crouch ? q.stand + dt : Math.max(0, q.stand - dt * 2); if (q.stand > 2) this.dropPlayer(q); } // sinks only while crouching
      else if (q.kind === 'manhole') { q.stand = p.crouch ? q.stand + dt : 0; if (q.stand > 0.25) this.dropPlayer(q); }
      else if (q.kind === 'hole') { if (this.holeOpen(q) >= 1) this.dropPlayer(q); }
      else if (q.kind === 'shelf') { // loose bookshelf: gives way after a second and is refilled 3 seconds later
        q.stand += dt;
        if (q.broken > 0 || q.stand > 1) {
          if (!q.broken) { q.broken = 3; this.burst(q.x, q.y + 8, 22, ['#ff5fa8', '#ffd23f', '#22e4ff', '#7cff6b', '#fff'], 190, { g: 700, size: 7 }); sfx('thud'); }
          this.dropPlayer(q);
        }
      }
    }
  }
  dropPlayer(q) {
    const p = this.p;
    q.stand = 0; p.y = q.y + 4; p.vy = 60; p.vx = 0; p.onGround = false; p.crouch = false; p.coyote = 0; p.jumpBuf = 0; p.state = 'fall';
    this.burst(p.x, q.y, 10, q.kind === 'swamp' ? ['#5d5a2a', '#8a8640'] : ['#a06bff', '#fff', '#8b90ad'], 150);
    this.text(p.x, q.y - 60, 'נופלים!', '#ffd23f', 24); sfx('throw');
  }
  shoot() {
    const p = this.p;
    p.cool = p.power.rapid > 0 ? 0.1 : 0.22; p.shootT = 0.16;
    p.aimUp = this.in.up && !p.crouch;
    const x = p.x + p.face * (p.aimUp ? 9 : 40), y = p.y - (p.aimUp ? 94 : p.crouch ? 30 : 53);
    const base = p.aimUp ? -Math.PI / 2 : this.easy ? this.assistAngle(x, y) : p.face > 0 ? 0 : Math.PI;
    const angs = p.power.spread > 0 ? [-0.2, 0, 0.2] : [0];
    const top = p.y <= this.L.topY + 4; // only shots fired from the boss's own floor can hurt it
    angs.forEach((a) => this.bullets.push({ x, y, top, vx: Math.cos(base + a) * 820, vy: Math.sin(base + a) * 820, life: 0.9, hue: (this.t * 300) % 360 }));
    sfx('shoot');
  }
  // phones: tilt the shot (up to ~24°) toward the target closest to the line of fire; straight if one is already on it
  assistAngle(x, y) {
    const { face } = this.p, b = this.boss;
    const boxes = this.enemies.filter((e) => e.hp > 0 && e.box).map((e) => e.box);
    for (const h of this.hazards) boxes.push(midBox(h.x, h.y, h.r * 2, h.r * 2));
    if (!b.dead && b.box && this.p.y <= this.L.topY + 4) boxes.push(b.box);
    let slope = 0.45, dy = 0, dx = 1;
    for (const o of boxes) {
      const ox = ((o.x1 + o.x2) / 2 - x) * face, off = Math.abs(clamp(y, o.y1, o.y2) - y) / ox;
      if (ox < 10 || ox > 380 || off >= slope) continue;
      slope = off; dx = ox; dy = off ? (o.y1 + o.y2) / 2 - y : 0;
    }
    return Math.atan2(dy, dx * face);
  }
  hurtPlayer(rolling = false) {
    const p = this.p;
    if (p.inv > 0 || this.god || this.state !== 'play') return;
    if (p.climbing && !rolling) return; // on a ladder only rolling/falling objects can hit you
    // the shield blocks every hit until its timer runs out; inv only throttles the effect
    if (p.shield > 0) { p.inv = 0.4; sfx('shield'); this.burst(p.x, p.y - 44, 12, ['#22e4ff', '#fff'], 260); return; }
    this.lives--; p.inv = 2.5; p.hurtT = 0.45; this.shake = 12; sfx('hurt');
    this.burst(p.x, p.y - 44, 16, ['#ff3e6c', '#ffd23f', '#fff'], 240);
    this.text(p.x, p.y - 100, 'אאוץ׳!', '#ff5c7a', 26);
    if (!p.climbing) { p.vy = -380; p.vx = -p.face * 220; p.onGround = false; }
    if (this.lives <= 0) {
      this.state = 'dying'; this.stateT = 0; p.climbing = null; p.vy = -560; stopMusic(); sfx('over');
    }
  }

  updateEnemies(dt) {
    const pb = this.playerBox(), p = this.p;
    for (const e of this.enemies) {
      e.t += dt; e.flash = Math.max(0, e.flash - dt);
      const S = ENEMY[e.type];
      let box;
      if (e.kind === 'walker') {
        const near = S.charge && Math.abs(p.y - e.y) < 8 && Math.abs(p.x - e.x) < 260; // runs at the hero
        if (near) e.dir = Math.sign(p.x - e.x) || e.dir;
        if (e.type === 'farmer') this.updateFarmer(e, dt, pb);
        if (!(e.whipT > 0)) e.x += e.dir * S.speed * (near ? S.charge : 1) * dt;
        if (e.x < e.x1) { e.x = e.x1; e.dir = 1; } if (e.x > e.x2) { e.x = e.x2; e.dir = -1; }
        if (e.type === 'lecturer' || e.type === 'fan') {
          e.shootCd -= dt; e.throwT = Math.max(0, e.throwT - dt); e.sayT -= dt;
          if (e.shootCd <= 0 && Math.abs(p.y - e.y) < 40 && Math.abs(p.x - e.x) < 430) {
            e.dir = Math.sign(p.x - e.x) || e.dir; e.throwT = 0.3; e.shootCd = rand(3, 4.6);
            const fan = e.type === 'fan', lines = fan ? FAN_LINES[e.v % 2] : LECTURER_LINES;
            this.shots.push({ x: e.x + e.dir * 22, y: e.y - 58, vx: e.dir * 300, vy: fan ? -120 : 0, g: fan ? 300 : 0, kind: fan ? 'cup' : 'plane', life: 3 });
            if (Math.random() < 0.5) { e.say = lines[Math.floor(Math.random() * lines.length)]; e.sayT = 2; }
            sfx('throw');
          }
        }
        if (e.type === 'haredi') {
          e.sayT -= dt; e.shootCd -= dt;
          if (e.shootCd <= 0) { e.say = PROTEST_LINES[Math.floor(Math.random() * PROTEST_LINES.length)]; e.sayT = 1.6; e.shootCd = rand(2.2, 4.5); }
        }
        box = footBox(e.x, e.y, S.w, S.h);
      } else if (e.type === 'stork') { // flies above head height and drops eggs instead of diving
        e.x += e.dir * 95 * dt;
        if (e.x < e.x1) { e.x = e.x1; e.dir = 1; } if (e.x > e.x2) { e.x = e.x2; e.dir = -1; }
        e.y = e.y0 - 25 + Math.sin(e.t * 2.2) * 8;
        e.swoopCd -= dt;
        if (e.swoopCd <= 0 && Math.abs(p.x - e.x) < 150 && p.y > e.y && p.y - e.y < 230) {
          e.swoopCd = rand(1.8, 3.2);
          this.shots.push({ x: e.x, y: e.y + 12, vx: e.dir * 60, vy: 0, g: 420, kind: 'egg', life: 4 });
        }
        box = midBox(e.x, e.y, S.w, S.h);
      } else {
        e.x += e.dir * 80 * dt;
        if (e.x < e.x1) { e.x = e.x1; e.dir = 1; } if (e.x > e.x2) { e.x = e.x2; e.dir = -1; }
        e.swoopCd -= dt; e.swoop = Math.max(0, e.swoop - dt);
        if (e.swoopCd <= 0 && Math.abs(p.x - e.x) < 170 && p.y > e.y && p.y - e.y < 230) { e.swoop = 1.3; e.swoopCd = rand(3.5, 6); }
        const tgt = e.swoop > 0 ? p.y - 45 - e.y0 : 0;
        e.yOff += (tgt - e.yOff) * Math.min(1, dt * 3);
        e.y = e.y0 + e.yOff + Math.sin(e.t * 2.2) * 24;
        box = midBox(e.x, e.y, S.w, S.h);
      }
      e.box = box;
      if (overlap(box, pb)) this.hurtPlayer();
    }
  }

  // whip when the hero is close (jump over it or step back during the wind-up), pitchfork from afar (duck)
  updateFarmer(e, dt, pb) {
    const p = this.p, dist = Math.abs(p.x - e.x), level = Math.abs(p.y - e.y);
    e.throwT = Math.max(0, e.throwT - dt); e.shootCd -= dt; e.whipCd = Math.max(0, (e.whipCd || 0) - dt);
    e.near = level < 40 && dist < A.WHIP_REACH + 20; // swaps the pitchfork for the whip
    if (e.whipT > 0) {
      const before = e.whipT; e.whipT -= dt;
      if (before >= A.WHIP_HIT && e.whipT < A.WHIP_HIT) sfx('whip');
      const x2 = e.x + e.dir * A.WHIP_REACH;
      if (e.whipT > 0 && e.whipT < A.WHIP_HIT && overlap({ x1: Math.min(e.x, x2), x2: Math.max(e.x, x2), y1: e.y - 64, y2: e.y - 28 }, pb)) this.hurtPlayer();
    } else if (e.near) {
      if (e.whipCd <= 0) { e.dir = Math.sign(p.x - e.x) || e.dir; e.whipT = A.WHIP_TIME; e.whipCd = rand(1.7, 2.4); }
    } else if (e.shootCd <= 0 && level < 40 && dist < 430) {
      e.dir = Math.sign(p.x - e.x) || e.dir; e.throwT = 0.35; e.shootCd = rand(2.8, 4.4); sfx('throw');
      this.shots.push({ x: e.x + e.dir * 22, y: e.y - 60, vx: e.dir * 300, vy: 0, kind: 'fork', life: 3 });
    }
  }
  spawnHazard(x, y, dir) {
    const kind = this.L.def.hazard, h = HAZ[kind];
    this.hazards.push({ kind, x, y, r: h.r, vx: dir * this.L.def.hazardSpeed * 0.7, vy: -140, mode: 'fall', rot: 0, hp: h.hp, flash: 0, jumped: false, lastLad: null, hue: Math.floor(Math.random() * 360) });
  }
  updateHazards(dt) {
    const L = this.L, p = this.p, pb = this.playerBox(), speed = L.def.hazardSpeed;
    for (const h of this.hazards) {
      h.flash = Math.max(0, h.flash - dt);
      if (h.mode === 'roll') {
        h.x += h.vx * dt; h.rot += (h.vx * dt) / h.r;
        const foot = h.y + h.r;
        if (!this.platformUnder(h.x, foot)) { h.mode = 'fall'; h.vy = 0; }
        else for (const l of L.ladders) {
          if (Math.abs(l.x - h.x) < 5 && Math.abs(l.top - foot) < 3 && h.lastLad !== l) {
            h.lastLad = l;
            if (Math.random() < 0.2) { h.mode = 'ladder'; h.x = l.x; h.lad = l; }
            break;
          }
        }
      } else if (h.mode === 'fall') {
        h.vy = Math.min(h.vy + G * 0.85 * dt, 900);
        const prev = h.y + h.r;
        h.y += h.vy * dt; h.x += h.vx * dt; h.rot += (h.vx * dt) / h.r;
        const pl = this.landOn(h.x, prev, h.y + h.r, 0);
        if (pl) {
          h.y = pl.y - h.r;
          const bounce = HAZ[h.kind].bounce;
          if (bounce && h.vy > 260) { h.vy = -h.vy * bounce; }
          else {
            const row = L.rows[pl.row];
            const d = pl.float ? Math.sign(h.vx) || 1 : row.open || Math.sign(h.vx) || 1;
            h.mode = 'roll'; h.vy = 0; h.vx = d * speed;
          }
          if (Math.abs(h.y - p.y) < 400) { sfx('thud'); this.burst(h.x, pl.y, 4, ['#d9c7a8', '#fff'], 80, { g: 200, size: 3 }); }
          if (this.L.def.key === 'campus') sfx('paper');
          if (h.kind === 'instrument' && Math.abs(h.y - p.y) < 400) sfx('note');
        }
      } else if (h.mode === 'ladder') {
        h.y += 150 * dt; h.rot += dt * 3;
        if (h.y + h.r >= h.lad.bottom) { h.y = h.lad.bottom - h.r; h.mode = 'roll'; h.vx = (Math.random() < 0.5 ? -1 : 1) * speed; }
      }
      // collide with the player (circle vs box)
      const nx = clamp(h.x, pb.x1, pb.x2), ny = clamp(h.y, pb.y1, pb.y2);
      if ((nx - h.x) ** 2 + (ny - h.y) ** 2 < (h.r - 3) ** 2) this.hurtPlayer(true);
      if (!h.jumped && !p.onGround && !p.climbing && Math.abs(h.x - p.x) < 20 && h.y > p.y && h.y - p.y < 120) {
        h.jumped = true; this.addScore(30, h.x, h.y - 30);
      }
    }
    this.hazards = this.hazards.filter((h) => h.hp > 0 && h.y < L.height + 100 && h.x > -60 && h.x < L.width + 60);
  }

  updateBoss(dt) {
    const b = this.boss, p = this.p, def = this.L.def;
    b.t += dt; b.flash = Math.max(0, b.flash - dt); b.tauntT -= dt;
    if (b.dead) {
      b.deathT += dt;
      if (b.deathT < 1.6 && Math.random() < 0.5) { this.burst(b.x + rand(-40, 40), b.y - rand(20, 140), 8, ['#ffd23f', '#ff6a1f', '#fff', '#ff3e6c'], 260); this.shake = 6; }
      if (b.deathT > 1.6 && !b.gone) {
        b.gone = true; sfx('door');
        if (this.cage) { this.text(this.cage.x, this.cage.y - 170, `${RESCUE_NAME[this.rescue]} חופשי/ה!`, '#ffd23f', 28); }
        else this.portal = { x: b.x, y: b.y, open: 0 };
        this.firework(b.x, b.y - 120);
      }
      return;
    }
    const phase2 = b.hp < b.max / 2;
    b.timer -= dt;
    if (b.throwT > 0) {
      const prev = b.throwT; b.throwT -= dt;
      if (prev > 0.2 && b.throwT <= 0.2) { this.spawnHazard(b.x + b.face * 50, b.y - 120, b.face); sfx('throw'); }
    } else if (b.timer <= 0 && this.hazards.length < 3) { // at most 3 rolling items at once
      b.throwT = 0.5;
      b.timer = def.throwEvery * (phase2 ? 0.7 : 1) * rand(0.8, 1.25);
      if (Math.random() < 0.6) { const list = TAUNTS[b.type]; b.taunt = list[Math.floor(Math.random() * list.length)]; b.tauntT = 2; }
    }
    b.shotTimer -= dt;
    // the boss only shoots at its own floor
    if (b.shotTimer <= 0 && p.y <= this.L.topY + 4) {
      this.bossShoot();
      b.shotTimer = rand(1.6, 2.8) * (phase2 ? 0.7 : 1);
      sfx(b.type === 'wannabe' ? 'note' : 'throw');
    }
    if (b.type === 'wannabe') this.updateParrot(dt);
    // the black hole drags the player toward it on its row (fight back by running away)
    if (def.pull && p.y <= this.L.topY + 5 && !p.climbing) p.x += Math.sign(b.x - p.x) * 70 * dt;
    b.box = footBox(b.x, b.y, BOSS[b.type].w, BOSS[b.type].h);
    if (overlap(b.box, this.playerBox())) this.hurtPlayer();
  }

  // picks the shot that fits what the player is doing now, weighted by what has hit this player so far
  pickShot() {
    const p = this.p, b = this.boss, recent = (b.recent ||= []);
    const fit = {
      straight: p.crouch ? 0.2 : 1, // head height: crouch to dodge
      // where the player is running to: jump to dodge. Someone running away is nearly as fast as the shot
      lead: Math.abs(p.vx) < 60 || p.crouch ? 0.2 : p.vx * (b.x - p.x) > 0 ? 2.5 : 1,
      low: p.crouch ? 3 : 0.5, // knee height: jump to dodge
      triple: recent.includes('triple') ? 0 : p.onGround ? 0.7 : 1.8, // never more than one in three shots
    };
    const kinds = Object.keys(fit), w = kinds.map((k) => fit[k] * this.aimSkill[k] * (recent[1] === k ? 0.4 : 1));
    let roll = Math.random() * w.reduce((sum, v) => sum + v, 0);
    const kind = kinds.find((k, i) => (roll -= w[i]) < 0) || 'straight';
    b.recent = [...recent, kind].slice(-2);
    return kind;
  }
  bossShoot() {
    const p = this.p, b = this.boss, kind = this.pickShot(), sp = 270;
    const sx = b.x + b.face * 30, sy = b.y - BOSS[b.type].h * 0.7;
    let tx = p.x, ty = p.y - 62;
    if (kind === 'low') ty = this.L.topY - 24;
    if (kind === 'lead') {
      // time until shot and player meet; running at the boss shortens it, running away stretches it
      const real = this.easy ? sp * EASY_SLOW : sp, away = p.vx * Math.sign(p.x - sx);
      const flight = Math.min(1.2, Math.abs(p.x - sx) / Math.max(60, real - away));
      tx = clamp(p.x + p.vx * flight, 16, this.L.width - 16); ty = this.L.topY - 62;
    }
    const dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 1, volley = { kind, done: false };
    for (const a of kind === 'triple' ? [-0.3, 0, 0.3] : [0]) {
      this.shots.push({ x: sx, y: sy, vx: (Math.cos(a) * dx - Math.sin(a) * dy) / d * sp, vy: (Math.sin(a) * dx + Math.cos(a) * dy) / d * sp, kind: BOSS[b.type].shot, txt: BINARY[Math.floor(Math.random() * BINARY.length)], v: Math.floor(Math.random() * 4), life: 5, volley });
    }
    b.shotN = (b.shotN || 0) + 1;
    if (b.type === 'wannabe' && b.shotN % 3 === 0) b.echoT = 0.9;
  }
  // the parrot repeats every third shot of its owner: a single, slower and smaller note
  updateParrot(dt) {
    const b = this.boss, p = this.p;
    b.parrotT = Math.max(0, (b.parrotT || 0) - dt);
    this.updateParrotDive(dt);
    if (b.dive) return;
    if (!(b.echoT > 0)) return;
    b.echoT -= dt;
    if (b.echoT > 0 || p.y > this.L.topY + 4) return;
    const x = b.x - b.face * 26, y = b.y - 140, dx = p.x - x, dy = p.y - 62 - y, d = Math.hypot(dx, dy) || 1;
    this.shots.push({ x, y, vx: (dx / d) * 200, vy: (dy / d) * 200, kind: 'note', v: 1, s: 0.75, life: 5 });
    b.parrotT = 1.1; b.parrotSay = (b.taunt || TAUNTS.wannabe[0]).split(' ').pop(); sfx('note');
  }
  // at 30% health the parrot leaves the shoulder and dives once or twice at head height: duck or move away
  updateParrotDive(dt) {
    const b = this.boss, p = this.p, home = { x: b.x - b.face * 26, y: b.y - 132 };
    if (b.hp <= b.max * 0.3 && b.divesLeft === undefined) { b.divesLeft = Math.random() < 0.5 ? 1 : 2; b.diveWait = 0.1; }
    if (!b.dive) {
      if (!b.divesLeft || (b.diveWait -= dt) > 0 || p.y > this.L.topY + 4) return;
      b.divesLeft--; b.dive = { ...home, leg: 0, wait: 0.45, face: b.face };
      b.parrotT = 0.9; b.parrotSay = 'קונסרבטריון'; sfx('note');
    }
    const d = b.dive, sp = this.easy ? 430 * EASY_SLOW : 430;
    if (d.leg === 0) { // flaps up as a warning, then locks on where the hero stands
      d.wait -= dt; d.y -= 40 * dt; d.face = Math.sign(p.x - d.x) || d.face;
      if (d.wait > 0) return;
      const ty = this.L.topY - 64; d.path = [{ x: p.x, y: ty }, { x: p.x + d.face * 90, y: ty }, { x: p.x + d.face * 170, y: ty - 110 }, home]; d.leg = 1; sfx('throw');
    }
    const to = d.path[d.leg - 1], dx = to.x - d.x, dy = to.y - d.y, dist = Math.hypot(dx, dy), step = sp * dt;
    if (dist > step) { d.x += (dx / dist) * step; d.y += (dy / dist) * step; if (Math.abs(dx) > 5) d.face = Math.sign(dx); }
    else { d.x = to.x; d.y = to.y; if (++d.leg > d.path.length) { b.dive = null; b.diveWait = 0.8; return; } }
    if (overlap(midBox(d.x, d.y, 30, 18), this.playerBox())) this.hurtPlayer();
  }
  // one lesson per volley: a hit makes that shot likelier, a dodge makes it rarer
  learnShot(volley, hit) {
    if (volley.done) return;
    volley.done = true;
    this.aimSkill[volley.kind] = clamp(this.aimSkill[volley.kind] * (hit ? 1.5 : 0.8), 0.4, 2.5);
  }

  updateExtras(dt) {
    const p = this.p, L = this.L, pb = this.playerBox(), cy = this.cam.y;
    // enemy projectiles
    const shotDt = this.easy ? dt * EASY_SLOW : dt;
    for (const s of this.shots) {
      if (s.g) s.vy += s.g * shotDt;
      s.x += s.vx * shotDt; s.y += s.vy * shotDt; s.life -= shotDt;
      if (inBox(s.x, s.y, pb, 4)) { s.life = 0; if (s.volley && p.inv <= 0) this.learnShot(s.volley, true); this.hurtPlayer(); }
      else if (s.kind === 'egg' && this.landOn(s.x, s.y - s.vy * shotDt, s.y, 0)) { s.life = 0; this.burst(s.x, s.y, 9, ['#fff3dc', '#ffd23f', '#ffb020'], 110, { g: 500, size: 4 }); sfx('land'); }
      else if (s.volley && (s.x - p.x) * Math.sign(s.vx) > 30) this.learnShot(s.volley, false); // flew past the player
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (L.def.protest) { this.shoutT -= dt; if (this.shoutT <= 0) { sfx('shout'); this.shoutT = rand(1.4, 2.8); } }
    if (L.def.key === 'farm') { this.shoutT -= dt; if (this.shoutT <= 0) { sfx('moo'); this.shoutT = rand(5, 10); } }
    // things falling from the sky: exam papers (campus), spiders (night), cups (Petah Tikva)
    if (L.def.papers || L.def.rain) {
      if (L.def.papers) {
        // exam countdown: when it runs out the exam "starts" and papers rain twice as fast
        const before = this.examT;
        this.examT = Math.max(0, this.examT - dt);
        if (before > 0 && this.examT === 0) { this.text(p.x, p.y - 130, 'המבחן התחיל!', '#ff3e6c', 40); this.shake = 10; sfx('hurt'); }
        if (before > 10 && this.examT <= 10) this.text(p.x, p.y - 130, '10 שניות למבחן!', '#ffd23f', 30);
      }
      this.paperT -= dt;
      if (this.paperT <= 0) {
        const kind = L.def.rain || 'paper';
        this.papers.push({ kind, x: this.cam.x + rand(40, W - 40), y: cy - 30, vy: kind === 'spider' ? rand(80, 120) : rand(55, 90), rot: rand(0, 6), flip: rand(0, 6), ph: rand(0, 6), grade: ['F', '56', '43', 'AI', '61', 'SQL'][Math.floor(Math.random() * 6)] });
        this.paperT = L.def.rainEvery ? rand(...L.def.rainEvery) : this.examT > 0 ? rand(1.1, 1.9) : rand(0.6, 1.0);
      }
      for (const q of this.papers) {
        q.y += q.vy * dt; q.rot += dt * 1.5; q.flip += dt * 4;
        if (q.kind !== 'spider') q.x += Math.sin(this.t * 2 + q.ph) * 50 * dt;
        if (inBox(q.x, q.y, pb, 6)) { q.dead = true; this.hurtPlayer(); }
      }
      this.papers = this.papers.filter((q) => !q.dead && q.y < cy + H + 40);
    }
    // stalactites (cave)
    if (L.def.stalactites) {
      this.stalaT -= dt;
      if (this.stalaT <= 0) {
        this.stalaT = rand(2, 3.4);
        const x = clamp(p.x + rand(-110, 110), 30, L.width - 30);
        let ceil = null;
        for (const pl of L.platforms) if (!pl.float && x > pl.x1 + 10 && x < pl.x2 - 10 && pl.y < p.y - 60 && (!ceil || pl.y > ceil.y)) ceil = pl;
        if (ceil) this.stalas.push({ x, y: ceil.y + PLAT_H, len: 36, warn: 0.9, vy: 0 });
      }
      for (const s of this.stalas) {
        if (s.warn > 0) { s.warn -= dt; continue; }
        const prev = s.y + s.len;
        s.vy += G * dt; s.y += s.vy * dt;
        if (inBox(s.x, s.y + s.len, pb, 4)) { s.dead = true; this.hurtPlayer(); }
        const pl = this.landOn(s.x, prev, s.y + s.len, 0);
        if (pl || s.y > L.height) { s.dead = true; this.burst(s.x, s.y + s.len, 10, ['#b49cff', '#e5dbff', '#fff'], 200, { g: 600 }); if (Math.abs(s.y - p.y) < 400) sfx('thud'); }
      }
      this.stalas = this.stalas.filter((s) => !s.dead);
    }
  }

  updateBullets(dt) {
    const b = this.boss;
    for (const u of this.bullets) {
      u.x += u.vx * dt; u.y += u.vy * dt; u.life -= dt;
      if (u.x < this.cam.x - 20 || u.x > this.cam.x + W + 20 || u.y < this.cam.y - 40) u.life = 0;
      if (u.life <= 0) continue;
      for (const e of this.enemies) {
        if (e.hp > 0 && e.box && inBox(u.x, u.y, e.box, 6)) {
          u.life = 0; e.hp--; e.flash = 0.12; sfx('hit');
          this.burst(u.x, u.y, 6, ['#fff', `hsl(${u.hue},100%,70%)`], 160);
          if (e.hp <= 0) {
            sfx('kill'); this.addScore(100, e.x, e.y - 50);
            this.burst(e.x, (e.box.y1 + e.box.y2) / 2, 22, ['#ffd23f', '#ff3e6c', '#22e4ff', '#fff'], 300);
            if (Math.random() < 0.25) this.coins.push({ x: e.x, y: (e.box.y1 + e.box.y2) / 2 });
          }
          break;
        }
      }
      if (u.life <= 0) continue;
      for (const h of this.hazards) {
        if ((u.x - h.x) ** 2 + (u.y - h.y) ** 2 < (h.r + 6) ** 2) {
          u.life = 0; h.hp--; h.flash = 0.1; sfx('hit');
          if (h.hp <= 0) { this.addScore(50, h.x, h.y - 20); this.burst(h.x, h.y, 16, h.kind === 'book' ? ['#fff', '#8fb3ff', `hsl(${h.hue},70%,55%)`] : ['#c9b49a', '#fff', '#ffd23f'], 250, { g: 500 }); }
          break;
        }
      }
      if (u.life <= 0) continue;
      for (const q of this.papers) {
        if ((u.x - q.x) ** 2 + (u.y - q.y) ** 2 < 18 ** 2) { u.life = 0; q.dead = true; this.addScore(20, q.x, q.y); sfx('paper'); this.burst(q.x, q.y, 8, ['#fff', '#fffdf4'], 160, { type: 'paper', g: 120 }); break; }
      }
      if (u.life <= 0) continue;
      for (const s of this.shots) {
        if ((u.x - s.x) ** 2 + (u.y - s.y) ** 2 < 16 ** 2) { u.life = 0; s.life = 0; this.addScore(25, s.x, s.y); this.burst(s.x, s.y, 8, ['#fff', '#ffd23f'], 160); if (s.kind === 'bin') this.text(s.x, s.y - 34, `${s.txt} = ${parseInt(s.txt, 2)}`, '#22e4ff', 20); break; }
      }
      if (u.life <= 0) continue;
      if (!b.dead && b.box && inBox(u.x, u.y, b.box, 4)) {
        if (!u.top) {
          u.life = 0; this.burst(u.x, u.y, 5, ['#22e4ff', '#fff'], 140);
          if (this.t > (this.floorMsgT || 0)) { this.floorMsgT = this.t + 2.5; this.text(u.x, u.y - 30, 'עלו לקומה של הבוס!', '#22e4ff', 22); }
          continue;
        }
        u.life = 0; b.hp--; b.flash = 0.1; sfx('hit');
        this.burst(u.x, u.y, 8, ['#fff', '#ffd23f'], 200);
        if (b.hp <= 0) { b.dead = true; this.addScore(2000, b.x, b.y - 180); sfx('explode'); this.shake = 18; this.shots = []; }
      }
    }
    this.bullets = this.bullets.filter((u) => u.life > 0);
    this.papers = this.papers.filter((q) => !q.dead);
  }

  updateItems() {
    const p = this.p, px = p.x, py = p.y - 40;
    const near = (o, r) => (o.x - px) ** 2 + (o.y - py) ** 2 < r * r;
    for (const c of this.coins) if (!c.taken && near(c, 36)) { c.taken = true; this.score += 10; sfx('coin'); this.burst(c.x, c.y, 6, ['#ffd23f', '#fff'], 120); }
    for (const g of this.gems) if (!g.taken && near(g, 40)) { g.taken = true; this.addScore(50, g.x, g.y - 20); sfx('gem'); this.burst(g.x, g.y, 14, [`hsl(${g.hue},90%,65%)`, '#fff'], 200); }
    for (const u of this.powerups) {
      if (u.taken || !near(u, 40)) continue;
      u.taken = true; sfx('power');
      if (u.kind === 'heart') this.lives = Math.min(this.easy ? 6 : 5, this.lives + 1);
      else if (u.kind === 'shield') p.shield = 12;
      else p.power[u.kind] = u.kind === 'coffee' ? 10 : 12;
      this.text(u.x, u.y - 30, POWER_TEXT[u.kind], A.POWER_COLORS[u.kind], 24);
      this.burst(u.x, u.y, 18, [A.POWER_COLORS[u.kind], '#fff'], 220);
    }
  }

  updateGoal(dt) {
    const p = this.p;
    if (this.portal) {
      this.portal.open = Math.min(1, this.portal.open + dt);
      if (Math.abs(p.x - this.portal.x) < 34 && Math.abs(p.y - this.portal.y) < 12) {
        this.bonus = Math.max(0, Math.round(3000 - this.levelTime * 6));
        this.score += this.bonus; this.state = 'clear'; this.stateT = 0; sfx('door'); stopMusic();
      }
    }
    if (this.cage && this.boss.gone) {
      this.cage.open = Math.min(1, this.cage.open + dt * 0.7);
      if (this.cage.open > 0.6 && Math.abs(p.x - this.cage.x) < 90 && Math.abs(p.y - this.cage.y) < 12) {
        this.bonus = Math.max(0, Math.round(3000 - this.levelTime * 6)) + (this.easy ? this.lives - 1 : this.lives) * 1000;
        this.score += this.bonus; this.state = 'rescue'; this.stateT = 0; stopMusic(); sfx('win');
        p.vx = 0; p.face = Math.sign(this.cage.x - p.x) || 1;
      }
    }
  }

  // ---------- effects ----------
  addScore(n, x, y) { this.score += n; this.text(x, y, `+${n}`, n >= 1000 ? '#ffd23f' : '#fff', n >= 1000 ? 34 : 20); }
  text(x, y, str, color, size) { this.texts.push({ x, y, str, color, size, life: 1.2 }); }
  burst(x, y, n, colors, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.type === 'heart' ? 30 : 0), life: o.life || rand(0.4, 0.9), max: o.life || 0.9, color: colors[i % colors.length], size: o.size || rand(2.5, 5.5), g: o.g ?? 300, type: o.type || 'dot', rot: Math.random() * 6 });
    }
    if (this.parts.length > 500) this.parts.splice(0, this.parts.length - 500);
  }
  firework(x, y) {
    const hue = Math.random() * 360;
    this.burst(x, y, 34, [`hsl(${hue},100%,65%)`, `hsl(${(hue + 60) % 360},100%,70%)`, '#fff'], 330, { g: 160, life: 1.3 });
    sfx('explode');
  }
  updateParticles(dt) {
    for (const q of this.parts) { q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.985; q.life -= dt; q.rot += dt * 5; }
    this.parts = this.parts.filter((q) => q.life > 0);
    for (const s of this.texts) { s.y -= 45 * dt; s.life -= dt; }
    this.texts = this.texts.filter((s) => s.life > 0);
  }

  // ---------- render ----------
  label(c, str, x, y, size, color, align = 'center', weight = 800) {
    c.font = `${weight} ${size}px Rubik, Arial, sans-serif`;
    c.textAlign = align; c.textBaseline = 'middle'; c.direction = 'rtl';
    c.lineJoin = 'round'; c.lineWidth = Math.max(3, size / 5); c.strokeStyle = A.OUT; c.strokeText(str, x, y);
    c.fillStyle = color; c.fillText(str, x, y);
  }
  render() {
    const c = this.ctx;
    c.setTransform(this.k, 0, 0, this.k, 0, 0);
    if (!this.running) { this.renderMenu(c); return; }
    const L = this.L, t = this.t, cy = this.cam.y, p = this.p;
    this.world.drawBack(c, cy, t);
    if (this.world.thunder) { this.world.thunder = false; sfx('thunder'); }
    const sx = this.shake ? rand(-1, 1) * this.shake : 0, sy = this.shake ? rand(-1, 1) * this.shake : 0;
    const cx = this.cam.x;
    c.save(); c.translate(-cx + sx, -cy + sy);
    const vis = (y, m = 80) => y > cy - m && y < cy + H + m;

    for (const l of L.ladders) if (l.bottom > cy - 20 && l.top < cy + H + 20) this.world.drawLadder(c, l, t);
    for (const pl of L.platforms) {
      if (!vis(pl.y)) continue;
      let x1 = pl.x1; // loose shelves are drawn on their own, so the floor is drawn around them
      if (!pl.float) for (const q of this.traps.filter((q) => q.kind === 'shelf' && q.y === pl.y && q.x > pl.x1 && q.x < pl.x2).sort((a, b) => a.x - b.x)) { this.world.drawPlatform(c, { ...pl, x1, x2: q.x - q.w / 2 }, t); x1 = q.x + q.w / 2; }
      this.world.drawPlatform(c, { ...pl, x1 }, t);
    }
    for (const q of this.traps) {
      if (!vis(q.y)) continue;
      if (q.kind === 'swamp') { A.drawSwamp(c, q, t, false); A.drawSwamp(c, q, t, true); }
      else if (q.kind === 'hole') A.drawFloorHole(c, q, t, this.holeOpen(q));
      else if (q.kind === 'manhole') A.drawManhole(c, q, t);
      else if (!q.broken) { c.save(); c.translate(q.x, q.y + 5); c.rotate(Math.sin(t * (q.stand > 0 ? 45 : 2.2)) * 0.02 + 0.025); this.world.drawPlatform(c, { x1: -q.w / 2 + 3, x2: q.w / 2 - 3, y: 0 }, t); c.restore(); }
    }
    for (const d of L.decor) if (vis(d.y)) this.world.drawDecor(c, d, t);

    if (this.portal) A.drawPortal(c, this.portal.x, this.portal.y, t, this.portal.open);
    if (this.cage && vis(this.cage.y, 200)) {
      const r = A.ROYALS[this.rescue], st = this.state === 'rescue' ? 'cheer' : this.cage.open > 0.5 ? 'cheer' : 'wave';
      A.drawPerson(c, this.cage.rx, this.cage.y, this.cage.face, r, A.heroPose(st, 0, t), { t, s: 0.92, expression: this.boss.gone ? 'happy' : 'scared' });
      A.drawCage(c, this.cage.x, this.cage.y, this.cage.open);
      if (!this.boss.gone) this.bubble(c, this.cage.x, this.cage.y - 150, 'הצילו!', t);
      // the diploma floats over the cage, then flies to the hero
      const dx = this.cage.x - this.cage.face * 110;
      if (this.state === 'rescue') {
        const k = Math.min(1, this.stateT / 1.2);
        A.drawDiploma(c, dx + (p.x - dx) * k, this.cage.y - 190 + (p.y - 130 - (this.cage.y - 190)) * k, t, 1.2);
      } else {
        A.drawDiploma(c, dx, this.cage.y - 190 + Math.sin(t * 2) * 6, t, 1.2);
        this.label(c, 'הדיפלומה', dx, this.cage.y - 225, 16, '#ffd23f');
      }
    }

    for (const g of this.coins) if (!g.taken && vis(g.y)) A.drawCoin(c, g.x, g.y, t + g.x * 0.01);
    for (const g of this.gems) if (!g.taken && vis(g.y)) A.drawGem(c, g.x, g.y, t, g.hue);
    for (const u of this.powerups) if (!u.taken && vis(u.y)) A.drawPowerup(c, u.kind, u.x, u.y, t);
    for (const s of this.stalas) A.drawStalactite(c, s.x + (s.warn > 0 ? Math.sin(t * 80) * 2 : 0), s.y, s.len);

    for (const e of this.enemies) {
      if (e.hp <= 0 || !vis(e.y)) continue;
      if (e.flash > 0 && Math.floor(t * 40) % 2) continue;
      A.ENEMY_DRAW[e.type](c, e.x, e.y, e.dir, e.t, e.v, e.throwT > 0, e.whipT, e.near);
      if (e.sayT > 0) this.bubble(c, e.x, e.y - 115, e.say, t);
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);

    for (const h of this.hazards) {
      if (!vis(h.y) || (h.flash > 0 && Math.floor(t * 40) % 2)) continue;
      if (h.kind === 'boulder') A.drawBoulder(c, h.x, h.y, h.r, h.rot);
      else if (h.kind === 'book') A.drawBook(c, h.x, h.y, h.r, h.rot, h.hue);
      else if (h.kind === 'crystal') A.drawCrystalBall(c, h.x, h.y, h.r, h.rot);
      else if (h.kind === 'pumpkin') A.drawPumpkinBall(c, h.x, h.y, h.r, h.rot, t);
      else if (h.kind === 'ball') A.drawFootball(c, h.x, h.y, h.r, h.rot);
      else if (h.kind === 'instrument') A.drawInstrument(c, h.x, h.y, h.r, h.rot, h.hue % 4);
      else if (h.kind === 'tire') A.drawTire(c, h.x, h.y, h.r, h.rot, t);
      else A.drawBarrel(c, h.x, h.y, h.r, h.rot, t);
    }

    const b = this.boss;
    if (!b.gone && vis(b.y, 260)) {
      const k = b.throwT > 0 ? 1 - b.throwT / 0.5 : 0;
      if (!(b.flash > 0 && Math.floor(t * 40) % 2)) {
        c.save();
        if (b.dead) { c.globalAlpha = Math.max(0, 1 - b.deathT / 1.6); c.translate(rand(-4, 4), b.deathT * 20); }
        A.BOSS_DRAW[b.type](c, b.x, b.y, b.face, b.t, k, b.dive ? 'away' : b.parrotT > 0 ? 'open' : '');
        c.restore();
      }
      if (b.tauntT > 0 && !b.dead) this.bubble(c, b.x + b.face * 30, b.y - BOSS[b.type].h - 30, b.taunt, t);
      if (b.dive && !b.dead) { c.save(); c.translate(b.dive.x, b.dive.y); c.scale(b.dive.face * 1.9, 1.9); c.rotate(0.9); A.drawParrot(c, 0, 5, t, true); c.restore(); }
      if (b.parrotT > 0 && !b.dead) this.bubble(c, b.x - b.face * 40, b.y - 262, `${b.parrotSay}! ${b.parrotSay}!`, t);
    }

    if (!(p.inv > 0 && this.state === 'play' && Math.floor(t * 15) % 2)) {
      const shooting = p.shootT > 0 ? (p.aimUp ? 'up' : true) : false;
      const st = this.state === 'dying' || p.hurtT > 0 ? 'hurt' : this.state === 'rescue' ? 'cheer' : this.state === 'clear' ? 'cheer' : p.state;
      const exp = st === 'hurt' ? 'hurt' : shooting ? 'focus' : st === 'jump' ? 'wow' : 'happy';
      const mud = p.onGround && !p.climbing && this.trapUnder(), sink = mud && mud.kind === 'swamp' ? 7 + mud.stand * 20 : 0;
      c.save();
      if (sink) { c.beginPath(); c.rect(p.x - 200, p.y - 300, 400, 314); c.clip(); c.translate(0, sink); }
      if (this.state === 'dying') { c.translate(p.x, p.y - 40); c.rotate(p.rot); c.translate(-p.x, -(p.y - 40)); }
      if (this.state === 'clear') { const s = Math.max(0, 1 - this.stateT / 1.2); c.translate(p.x, p.y - 40); c.rotate(this.stateT * 8); c.scale(s, s); c.translate(-p.x, -(p.y - 40)); }
      const gradCap = this.state === 'rescue' && this.stateT > 1.2;
      A.drawPerson(c, p.x, p.y, p.face, (A.LEVEL_HERO[L.def.key] || A.HEROES)[this.hero], A.heroPose(st, p.phase, t, shooting), { t, s: HERO_S, speed: Math.abs(p.vx), shooting, expression: exp, blink: p.blink > 0, gradCap });
      c.restore();
      if (sink) A.drawSwamp(c, mud, t, true);
      if (p.shield > 0) A.drawShield(c, p.x, p.y, t);
    }

    for (const q of this.papers) {
      if (q.kind === 'spider') A.drawSpider(c, q.x, q.y, cy - 10, t + q.ph);
      else if (q.kind === 'cup') A.drawCup(c, q.x, q.y, q.rot);
      else A.drawPaper(c, q.x, q.y, q.rot, q.flip, q.grade);
    }
    for (const s of this.shots) {
      if (s.kind === 'fire') A.drawFireball(c, s.x, s.y, t);
      else if (s.kind === 'bin') A.drawBinary(c, s.x, s.y, s.txt, t);
      else if (s.kind === 'cup') A.drawCup(c, s.x, s.y, t * 9);
      else if (s.kind === 'plane') A.drawPlane(c, s.x, s.y, Math.atan2(s.vy, s.vx));
      else if (s.kind === 'note') A.drawNote(c, s.x, s.y, s.v, t, s.s);
      else if (s.kind === 'fork') A.drawPitchfork(c, s.x, s.y, Math.atan2(s.vy, s.vx));
      else if (s.kind === 'egg') A.drawEgg(c, s.x, s.y, Math.sin(t * 6) * 0.3);
      else if (s.kind === 'water') A.drawWater(c, s.x, s.y, Math.atan2(s.vy, s.vx), t);
      else if (s.kind === 'shard') A.drawShard(c, s.x, s.y, Math.atan2(s.vy, s.vx), t);
      else A.drawBoulder(c, s.x, s.y, 9, t * 8);
    }
    for (const u of this.bullets) A.drawStarShot(c, u.x, u.y, u.vx, u.vy, u.hue, t);

    for (const q of this.parts) {
      c.globalAlpha = Math.max(0, Math.min(1, q.life / q.max * 1.5));
      if (q.type === 'heart') A.drawHeart(c, q.x, q.y, 0.9, q.color);
      else if (q.type === 'cap') A.drawGradCap(c, q.x, q.y, 1.1, Math.sin(q.rot) * 0.6);
      else if (q.type === 'paper') { c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.fillStyle = q.color; c.fillRect(-5, -6, 10, 12); c.restore(); }
      else { c.fillStyle = q.color; c.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size); }
    }
    c.globalAlpha = 1;
    for (const s of this.texts) { c.globalAlpha = Math.min(1, s.life * 2); this.label(c, s.str, s.x, s.y, s.size, s.color); }
    c.globalAlpha = 1;
    c.restore();

    this.world.drawFront(c, t);
    this.drawHUD(c);
    this.drawOverlay(c);
  }
  bubble(c, x, y, str, t) {
    c.font = '800 17px Rubik, Arial, sans-serif'; c.direction = 'rtl';
    const w = c.measureText(str).width + 26, bx = clamp(x, this.cam.x + w / 2 + 6, this.cam.x + W - w / 2 - 6), by = y + Math.sin(t * 4) * 3;
    A.rrect(c, bx - w / 2, by - 18, w, 36, 14); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = A.OUT; c.stroke();
    c.beginPath(); c.moveTo(x - 8, by + 16); c.lineTo(x, by + 30); c.lineTo(x + 8, by + 16); c.fillStyle = '#fff'; c.fill();
    c.fillStyle = A.OUT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(str, bx, by + 1);
  }
  drawHUD(c) {
    const p = this.p, t = this.t;
    A.rrect(c, 10, 10, Math.max(3, this.lives) * 30 + 12, 38, 12); c.fillStyle = 'rgba(20,10,46,.55)'; c.fill();
    for (let i = 0; i < Math.max(3, this.lives); i++) A.drawHeart(c, 30 + i * 30, 30, 1.25, i < this.lives ? '#ff3e6c' : 'rgba(255,255,255,.18)');
    this.label(c, `${Math.round(this.score).toLocaleString('en-US')}`, W - 20, 30, 28, '#ffd23f', 'right', 900);
    this.label(c, `שלב ${this.levelIdx + 1}/${LEVELS.length} · ${this.L.def.name}`, W / 2, 26, 18, '#fff');
    if (this.god) this.label(c, 'GOD', Math.max(3, this.lives) * 30 + 34, 30, 20, '#ffd23f', 'left', 900);
    if (this.L.def.papers) {
      const s = Math.ceil(this.examT), urgent = s <= 10 && Math.floor(t * 4) % 2;
      const txt = s > 0 ? `⏱ המבחן ב-AI מתחיל בעוד ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '📝 המבחן התחיל! הדפים נופלים!';
      this.label(c, txt, W / 2, 52, 17, s > 10 ? '#22e4ff' : urgent ? '#fff' : '#ff3e6c');
      this.world.ticker = s > 0 ? `מבחן ב-AI · אולם 301 · בעוד ${s} שניות` : 'המבחן התחיל · בהצלחה!';
    }
    let ix = 30;
    const timers = [['spread', p.power.spread, 12], ['rapid', p.power.rapid, 12], ['coffee', p.power.coffee, 10], ['shield', p.shield, 12]];
    for (const [k, v, max] of timers) {
      if (v <= 0) continue;
      c.beginPath(); c.arc(ix, 72, 17, 0, Math.PI * 2); c.fillStyle = 'rgba(20,10,46,.65)'; c.fill();
      c.beginPath(); c.arc(ix, 72, 17, -Math.PI / 2, -Math.PI / 2 + (v / max) * Math.PI * 2); c.lineWidth = 4; c.strokeStyle = A.POWER_COLORS[k]; c.stroke();
      A.drawPowerIcon(c, k, ix, 72, t, 12); ix += 42;
    }
    const b = this.boss;
    if (!b.dead && this.p.y < this.L.topY + ROW_H * 2.5) {
      const w = 340, x = W / 2 - w / 2, y = H - 34;
      A.rrect(c, x - 4, y - 4, w + 8, 22, 9); c.fillStyle = 'rgba(20,10,46,.8)'; c.fill();
      const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#ff3e6c'); g.addColorStop(1, '#ffd23f');
      A.rrect(c, x, y, Math.max(0, (b.hp / b.max) * w), 14, 6); c.fillStyle = g; c.fill();
      this.label(c, this.L.def.bossName, W / 2, y - 16, 16, '#fff');
    }
  }
  drawOverlay(c) {
    const s = this.stateT;
    if (this.state === 'intro') {
      const a = Math.min(1, s * 3) * Math.min(1, (2.4 - s) * 3);
      c.globalAlpha = Math.max(0, a);
      c.fillStyle = 'rgba(14,4,36,.72)'; c.fillRect(0, H / 2 - 95, W, 190);
      const sl = (1 - Math.min(1, s * 2.5)) * 200;
      this.label(c, `שלב ${this.levelIdx + 1}`, W / 2 + sl, H / 2 - 52, 30, '#22e4ff');
      this.label(c, this.L.def.name, W / 2 - sl, H / 2 - 6, 54, '#ffd23f', 'center', 900);
      this.label(c, this.L.def.tip.replace('{who}', RESCUE_NAME[this.rescue]), W / 2, H / 2 + 52, 19, '#fff', 'center', 600);
      c.globalAlpha = 1;
    } else if (this.state === 'clear') {
      c.fillStyle = `rgba(14,4,36,${Math.min(0.75, s)})`; c.fillRect(0, 0, W, H);
      this.label(c, 'השלב הושלם!', W / 2, H / 2 - 40, 58, '#ffd23f', 'center', 900);
      if (s > 0.6) this.label(c, `בונוס זמן +${this.bonus}`, W / 2, H / 2 + 30, 28, '#22e4ff');
    } else if (this.state === 'rescue' && s > 1) {
      this.label(c, 'קיבלת את הדיפלומה! 🎓', W / 2, 110, 48, '#ffd23f', 'center', 900);
      this.label(c, 'תואר במדעי המידע ויישומי בינה מלאכותית', W / 2, 160, 24, '#22e4ff');
      this.label(c, `והצלת את ${RESCUE_NAME[this.rescue]}!  בונוס +${this.bonus}`, W / 2, 198, 22, '#fff');
    }
  }

  // ---------- menu backdrop ----------
  renderMenu(c) {
    if (!this.menuWorld) { this.menuL = buildLevel(0); this.menuWorld = makeWorld(LEVELS[0].key, this.menuL); }
    const camMax = this.menuL.height - H, t = this.t;
    this.menuWorld.drawBack(c, camMax * (0.5 + 0.5 * Math.sin(t * 0.15)), t);
    this.menuWorld.drawPlatform(c, { x1: -10, x2: W + 10, y: H - 36 }, t);
    const phase = t * 11;
    A.drawPerson(c, W * 0.37, H - 36, 1, A.HEROES.boy, A.heroPose('run', phase, t), { t, s: 1.15, speed: 260 });
    A.drawPerson(c, W * 0.63, H - 36, -1, A.HEROES.girl, A.heroPose('run', phase + 1.5, t), { t, s: 1.15, speed: 260 });
    this.menuWorld.drawFront(c, t);
  }
}
