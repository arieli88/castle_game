// Level definitions + a seeded map generator (same map every time for a given seed).
export const W = 960, H = 540, ROW_H = 160, PLAT_H = 22;
const START_X = 250; // clear of the phone d-pad in the bottom-left corner

export const LEVELS = [
  { key: 'campus', name: 'קמפוס בר-אילן', rows: 7, seed: 12, gapChance: 0.3, floats: 2, walkerChance: 0.8, walker: ['exam', 'lecturer'], flyers: 6, flyer: 'clock', wide: 1.5, trap: { kind: 'shelf', count: 4, w: 100 },
    boss: 'prof', bossName: "פרופ' דדליין", bossHp: 20, hazard: 'book', throwEvery: 3.6, hazardSpeed: 135, papers: true, powers: ['coffee', 'rapid', 'heart', 'shield'],
    tip: "פרופ' דדליין זורק ספרים, מרצים זורקים מבחנים, והשעון מתקתק עד המבחן!" },
  { key: 'night', name: 'בר-אילן בלילה', rows: 8, seed: 31, gapChance: 0.3, floats: 2, walkerChance: 0.85, walker: ['zombie', 'jack'], flyers: 9, flyer: ['ghost', 'bat'], wide: 1.5,
    boss: 'nightlec', bossName: 'ד״ר כזה-מן', bossHp: 28, hazard: 'pumpkin', throwEvery: 3.2, hazardSpeed: 150, rain: 'spider', rainEvery: [1.2, 2.0], powers: ['shield', 'spread', 'heart', 'rapid'],
    tip: 'ערפל בקמפוס… זומבים של שבוע מבחנים, עכבישים מהתקרה, וד״ר כזה-מן מחכה למעלה עם המקל!' },
  { key: 'petah', name: 'פתח תקווה – החור השחור', rows: 8, seed: 44, gapChance: 0.35, floats: 3, walkerChance: 0.85, walker: 'fan', flyers: 9, flyer: 'pigeon', wide: 1.5, trap: { kind: 'hole', count: 6, w: 84 },
    boss: 'blackhole', bossName: 'החור השחור', bossHp: 34, hazard: 'ball', throwEvery: 3.0, hazardSpeed: 160, rain: 'cup', rainEvery: [1.0, 1.7], pull: true, powers: ['shield', 'spread', 'heart', 'rapid', 'coffee'],
    tip: 'פתח תקווה נבלעת! אוהדים בצהוב-שחור ובאדום-לבן זורקים כוסות, והחור מושך אליו!' },
  { key: 'road4', name: 'כביש 4 – ההפגנה', rows: 8, seed: 77, gapChance: 0.3, floats: 2, walkerChance: 0.9, walker: 'haredi', flyers: 8, wide: 1.5, flyer: 'drone', trap: { kind: 'manhole', count: 5, w: 68 },
    boss: 'police', bossName: 'השוטר הרכוב', bossHp: 36, hazard: 'tire', throwEvery: 3.0, hazardSpeed: 160, protest: true, powers: ['shield', 'rapid', 'heart', 'spread'],
    tip: 'כביש 4 חסום! כולם צועקים "גוועלד!" ו"עד מתי?!", והשוטר הרכוב מחכה למעלה עם מכת״זית!' },
  { key: 'farm', name: 'החווה בגבעת אלה', rows: 8, seed: 63, gapChance: 0.3, floats: 2, walkerChance: 0.9, walker: ['farmer', 'cow', 'farmer', 'horse'], flyers: 7, wide: 1.5, flyer: 'stork', trap: { kind: 'swamp', count: 5, w: 190 },
    boss: 'wannabe', bossName: 'ובאנב מען', bossHp: 38, hazard: 'instrument', throwEvery: 2.9, hazardSpeed: 162, powers: ['shield', 'coffee', 'heart', 'spread'],
    tip: 'עמק יזרעאל: פרות וסוסים מסתערים, ציפורים מפילות ביצים, וובאנב מען מנגן לכם על העצבים!' },
  { key: 'castle', name: 'חומות הטירה', rows: 9, seed: 5, gapChance: 0.35, floats: 2, walkerChance: 0.75, walker: 'knight', flyers: 9, wide: 1.5, flyer: 'ghost',
    boss: 'wizard', bossName: 'המכשף האפל', bossHp: 40, hazard: 'barrel', throwEvery: 2.8, hazardSpeed: 165, fireballs: true, final: true, powers: ['spread', 'shield', 'heart', 'rapid', 'heart'],
    tip: 'המכשף האפל כלא את {who} ואת הדיפלומה שלך בראש הטירה!' },
];

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// the longest part of a row's segments inside [lo, hi]
const longest = (segs, lo, hi) => segs.map(([a, b]) => [Math.max(a, lo), Math.min(b, hi)]).reduce((m, s) => (s[1] - s[0] > m[1] - m[0] ? s : m));
const inSeg = (row, x, m) => row.segs.some(([a, b]) => x >= a + m && x <= b - m);

export function buildLevel(idx) {
  const def = LEVELS[idx], rng = mulberry32(def.seed);
  const n = def.rows, wide = def.wide || 1, LW = W * wide; // wide levels scroll sideways
  const slices = Array.from({ length: Math.ceil(wide) }, (_, k) => [k * W, Math.min((k + 1) * W, LW)]); // one screen-wide slice per k (last may be half)
  const height = n * ROW_H + 260, groundY = height - 40;
  const R = (a, b) => a + rng() * (b - a);
  const pick = (v) => (Array.isArray(v) ? v[Math.floor(rng() * v.length)] : v);

  // rows alternate their open end, so rolling hazards zig-zag down like a staircase
  const rows = [];
  for (let i = 0; i < n; i++) {
    const y = groundY - i * ROW_H;
    let x1 = 0, x2 = LW, open = 0;
    if (i > 0) { if (i % 2) { x2 = LW - 120; open = 1; } else { x1 = 120; open = -1; } }
    let segs = [[x1, x2]];
    if (i > 1 && i < n - 1 && rng() < def.gapChance) { const gx = R(320, LW - 380); segs = [[x1, gx], [gx + 80, x2]]; }
    rows.push({ i, y, segs, open });
  }
  const top = rows[n - 1];
  const bossX = top.open === 1 ? 190 : LW - 190;
  const cageX = top.open === 1 ? 70 : LW - 70;

  const ladders = [];
  let prevX = START_X;
  for (let i = 0; i < n - 1; i++) {
    const lo = rows[i], hi = rows[i + 1], last = i === n - 2;
    const count = last ? 1 : (rng() < 0.45 ? 2 : 1) + Math.round(wide - 1);
    const placed = [];
    for (let tries = 0; tries < 400 && placed.length < count; tries++) {
      const x = Math.round(R(60, LW - 60));
      if (!inSeg(lo, x, 40) || !inSeg(hi, x, 40)) continue;
      if (!placed.length && tries < 250 && Math.abs(x - prevX) < 240) continue; // prefer walking between ladders, but never block the level
      if (placed.some((p) => Math.abs(p - x) < 200)) continue;
      if (last && Math.abs(x - bossX) < 380) continue;
      placed.push(x);
    }
    if (!placed.length) throw new Error(`level ${idx}: no ladder between rows ${i} and ${i + 1}`);
    placed.forEach((x) => ladders.push({ x, top: hi.y, bottom: lo.y }));
    prevX = placed[0];
  }
  const nearLadder = (x, y, d) => ladders.some((l) => Math.abs(l.x - x) < d && y <= l.bottom + 2 && y >= l.top - 2);

  const platforms = [];
  rows.forEach((r) => r.segs.forEach(([a, b]) => platforms.push({ x1: a, x2: b, y: r.y, row: r.i })));

  const gems = [], coins = [], powerups = [], walkers = [], flyers = [], decor = [];
  // floating bonus platforms with a gem on top
  let placedFloats = 0;
  for (let tries = 0; tries < 200 && placedFloats < def.floats; tries++) {
    const r = rows[1 + Math.floor(rng() * (n - 2))];
    const x = R(140, LW - 250), y = r.y - 58;
    if (!inSeg(r, x, 0) || !inSeg(r, x + 110, 0) || nearLadder(x + 55, r.y - 10, 120)) continue;
    if (platforms.some((p) => p.float && Math.abs(p.y - y) < 10)) continue;
    platforms.push({ x1: x, x2: x + 110, y, row: r.i, float: true });
    gems.push({ x: x + 55, y: y - 30, hue: Math.floor(rng() * 360) });
    placedFloats++;
  }
  for (let i = 0; i < n - 1; i++) {
    const r = rows[i];
    for (const [lo, hi] of slices) {
      const [a, b] = wide === 1 ? r.segs[Math.floor(rng() * r.segs.length)] : longest(r.segs, lo, hi); // keeps the old maps of the 1-screen levels
      if (b - a > 260) { const x0 = R(a + 40, b - 190); for (let k = 0; k < 4; k++) coins.push({ x: x0 + k * 38, y: r.y - 32 }); }
    }
    for (let k = 0; k < Math.round(3 * wide); k++) {
      const [sa, sb] = r.segs[Math.floor(rng() * r.segs.length)];
      const x = R(sa + 30, sb - 30);
      if (!nearLadder(x, r.y - 5, 40)) decor.push({ x, y: r.y, v: Math.floor(rng() * 1000) });
    }
  }
  def.powers.forEach((kind) => {
    for (let tries = 0; tries < 50; tries++) {
      const r = rows[1 + Math.floor(rng() * (n - 2))], x = R(80, LW - 80);
      if (!inSeg(r, x, 30)) continue;
      powerups.push({ kind, x, y: r.y - 34 }); break;
    }
  });
  for (let i = 1; i < n - 1; i++) {
    if (rng() > def.walkerChance) continue;
    const r = rows[i];
    for (const [lo, hi] of slices) { // one walker per screen-wide slice of the row
      const [a, b] = longest(r.segs, lo, hi);
      if (b - a < 200) continue;
      walkers.push({ type: pick(def.walker), x: R(a + 40, b - 40), y: r.y, x1: a + 24, x2: b - 24 });
    }
  }
  if (idx > 0) walkers.push({ type: pick(def.walker), x: W * 0.6, y: rows[0].y, x1: 300, x2: LW - 40 });
  for (let k = 0; k < def.flyers; k++) {
    const r = rows[1 + Math.floor(rng() * (n - 2))];
    flyers.push({ type: pick(def.flyer), x: R(100, LW - 100), y0: r.y - 80, ph: rng() * 6 });
  }

  // floor traps: middle rows only, away from ladders and floats, with floor below. Own rng, so the maps stay as they were
  const traps = [];
  if (def.trap) {
    const { kind, count, w } = def.trap, tr = mulberry32(def.seed * 31);
    for (let tries = 0; tries < 600 && traps.length < count; tries++) {
      const i = 1 + Math.floor(tr() * (n - 2)), r = rows[i], x = Math.round(120 + tr() * (LW - 240));
      if (!inSeg(r, x, w / 2 + 30) || !inSeg(rows[i - 1], x, w / 2)) continue;
      if (ladders.some((l) => Math.abs(l.x - x) < w / 2 + 60 && (l.top === r.y || l.bottom === r.y))) continue;
      if (platforms.some((p) => p.float && p.row === i && p.x2 > x - w / 2 - 30 && p.x1 < x + w / 2 + 30)) continue;
      if (traps.some((q) => q.y === r.y && Math.abs(q.x - x) < w + 160) || traps.filter((q) => q.y === r.y).length > 1) continue;
      traps.push({ kind, x, y: r.y, w, ph: tr() * 7 });
    }
  }

  return {
    traps, def, idx, width: LW, height, groundY, rows, platforms, ladders, coins, gems, powerups, walkers, flyers, decor,
    boss: { type: def.boss, x: bossX, y: top.y, face: top.open, hp: def.bossHp },
    cageX, topY: top.y, start: { x: START_X, y: groundY },
  };
}
