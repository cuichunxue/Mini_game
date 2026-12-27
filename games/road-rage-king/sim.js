/* 逃走ロジック: 自車・一般車・煽り車AI・ANGER ENGINE・得点 (描画なしで動く) */
const DT = 1 / 120, KMH = 3.6, V0 = 80 / 3.6, VN = 120 / 3.6, VB = 200 / 3.6, VBR = 62 / 3.6, VT = 60 / 3.6;
const TYPES = {
  kei: { L: 3.4, W: 1.48, H: 1.65 }, sedan: { L: 4.7, W: 1.8, H: 1.45 }, taxi: { L: 4.7, W: 1.8, H: 1.45 }, suv: { L: 4.75, W: 1.9, H: 1.8 }, sports: { L: 4.5, W: 1.88, H: 1.24 },
  truck: { L: 10.4, W: 2.45, H: 3.5 }, bus: { L: 11, W: 2.5, H: 3.2 }, apex: { L: 4.85, W: 2.05, H: 1.4 },
};
/* 怒り5段階: 大きいほど詰めるのは速いが、横に動けない */
const LEVELS = [null,
  { n: 'イライラ', at: 0, k: 1, close: 2.2, lat: 7, lunge: 0 },
  { n: '怒り', at: 20, k: 1.2, close: 2.7, lat: 6, lunge: 9 },
  { n: '激怒', at: 40, k: 1.5, close: 3.1, lat: 4.8, lunge: 8 },
  { n: '大激怒', at: 60, k: 2, close: 3.5, lat: 3.7, lunge: 7 },
  { n: '完全暴走', at: 80, k: 3, close: 3.9, lat: 2.7, lunge: 6 }];
const BOSS = { L: 4.9, W: 2.08, H: 1.95 };
/* 区間ごとの怒りの下限と上限: 誰が遊んでも全段階を順番に見られる */
const FLOOR = [[0, 0, 19], [380, 20, 39], [860, 40, 59], [1420, 60, 79], [2060, 72, 100], [2440, 90, 100]];
const PT = { m: 2, pass: 100, clean: 300, boost: 300, near: 200, dodge: 800, shield: 700, lv5: 1000, goal: 3000, perfect: 8000 };
const RANKS = [['SSS', 50000], ['SS', 40000], ['S', 31000], ['A', 20000], ['B', 10000], ['C', 0]];
const rankOf = s => RANKS.find(r => s >= r[1])[0];

class Sim {
  constructor(seed = 1) { this.tr = new Track(STAGE); this.reset(seed); }
  reset(seed, ease = 0) { this.ease = ease;
    this.seed = seed; this.r = RNG(seed * 31 + 5); this.t = 0; this.ev = []; this.over = null;
    this.p = { s: 0, x: this.tr.laneX(1), v: V0, vx: 0, L: 4.85, W: 1.95, boost: 0, cd: 0, inv: 0, brake: 0, yaw: 0, yo: 0, roll: 0, pitch: 0, st: 0, a: 0, spin: 0, wall: 0, hop: 0, rpm: .5, slip: 0 };
    this.b = { f: -95, x: this.p.x, vx: 0, v: V0, k: 1, st: 'hide', t: 0, cool: 6, tx: 0, on: null, yaw: 0, roll: 0, y: 0 };
    this.anger = 0; this.lv = 1; this.maxLv = 1; this.gap = 95; this.minGap = 99; this.farT = 0; this.nearT = 0;
    this.cars = []; this.row = 0; this.free = [0, 1, 2, 3]; this.front = 205; this.id = 1;
    this.top = V0; this.clean = 0; this.hits = 0; this.score = { run: 0, pass: 0, clean: 0, boost: 0, near: 0, dodge: 0, shield: 0, lv5: 0, goal: 0, perfect: 0 }; this.n = { pass: 0, near: 0, dodge: 0, shield: 0, boost: 0 }; this.chain = 0; this.chainT = 0; this.bHit = false;
    while (this.front < 420) this.spawn();
  }
  get total() { let n = 0; for (const k in this.score) n += this.score[k]; return Math.round(n); }
  emit(k, o) { this.ev.push({ k, ...o }); }
  L(lv = this.lv) { return LEVELS[lv]; }
  bw() { return BOSS.W * this.b.k; }

  /* ---------- 一般車: 全車が同じ速さで流れるので、隊列の抜け道は最後まで消えない ---------- */
  spawn() {
    const n = this.row++, r = RNG(this.seed * 1009 + n * 7717), s = this.front, meet = (s - this.p.s) / (VN - VT) * VN + this.p.s, tr = this.tr; /* だいたいどこで追いつくか */
    const sec = meet < 330 ? 0 : meet < 1000 ? 1 : meet < 1480 ? 2 : meet < 2000 ? 3 : meet < 2480 ? 4 : 5;
    this.front += [44, 31, 32, 34, 40, 33][sec] * (.88 + r() * .3); if (s > tr.len + 60) return;
    let cnt = r() < [0, .42, .45, .3, .2, .4][sec] ? 2 : 1, big = r() < [0, .26, .3, .42, .3, .4][sec]; if (n === 1) { big = true; cnt = 1; }
    const lanes = [0, 1, 2, 3], used = []; for (let i = 0; i < cnt; i++) used.push(lanes.splice(Math.floor(r() * lanes.length), 1)[0]); if (n === 1) { used[0] = 1; }
    const open = [0, 1, 2, 3].filter(l => !used.includes(l));
    /* 直前の列の抜け道から、必ず隣の車線までで次の抜け道に入れる */
    if (!this.free.every(a => open.some(b => Math.abs(a - b) <= 1))) used.length = 1;
    this.free = [0, 1, 2, 3].filter(l => !used.includes(l));
    used.forEach((l, i) => { const q = r(), type = big && !i ? (r() < .42 ? 'bus' : 'truck') : q < .24 ? 'kei' : q < .5 ? 'sedan' : q < .72 ? 'taxi' : q < .88 ? 'suv' : 'sports', T = TYPES[type]; this.cars.push({ id: this.id++, type, L: T.L, W: T.W, H: T.H, big: T.L > 8, s: s + i * 3, x: tr.laneX(l), lane: l, v: VT, vx: 0, y: 0, vy: 0, yaw: 0, sp: 0, roll: 0, brake: 0, bl: 0, st: 0, done: 0, col: type === 'taxi' ? 8 + Math.floor(r() * 2) : type === 'bus' ? 10 + Math.floor(r() * 2) : Math.floor(r() * 8) }); });
  }
  bump(c, dir, vy, vx) { c.st = 1; c.vy = vy; c.vx = dir * vx; c.sp = dir * (1.2 + this.r() * 1.5); c.bl = dir; c.y = .02; }

  addAnger(d, why) { this.want = (this.want ?? this.anger) + d; if (why) this.emit('anger', { d, why }); }
  angerStep(dt) {
    let f = 0, c = 19; for (const q of FLOOR) if (this.p.s >= q[0]) [, f, c] = q;
    const w = clamp((this.want ?? this.anger) + (this.b.st === 'hide' ? 0 : .8 * dt), f, c); this.want = w; this.anger += clamp(w - this.anger, -30 * dt, 34 * dt);
    let l = 1; for (let i = 5; i > 0; i--) if (this.anger >= LEVELS[i].at - .01) { l = i; break; }
    if (l > this.lv && !['lunge', 'tell', 'whiff'].includes(this.b.st)) { this.lv++; this.maxLv = this.lv; this.b.st = 'grow'; this.b.t = 1.25; this.b.on = null; this.emit('level', { lv: this.lv }); if (this.lv === 5) this.score.lv5 = PT.lv5; }
  }

  step(inp) {
    const dt = DT, p = this.p, b = this.b; this.t += dt; if (this.over) { this.after(dt); return; }
    /* 自車 */
    p.cd = Math.max(0, p.cd - dt); p.inv = Math.max(0, p.inv - dt); if (inp.boost && p.cd <= 0 && p.boost <= 0) { p.boost = 3; p.cd = 0; this.bHit = false; this.emit('boost'); }
    let vt = this.t < 4 ? lerp(V0, VN, this.t / 4) : VN; p.brake = 0; if (p.boost > 0) { p.boost -= dt; vt = VB; if (p.boost <= 0) { p.boost = 0; p.cd = 8; if (!this.bHit) { this.n.boost++; this.score.boost += PT.boost; this.addAnger(8); this.emit('boostok'); } } } else if (inp.brake) { vt = VBR; p.brake = 1; }
    const v1 = p.v; p.v += clamp((vt - p.v) * (p.boost > 0 ? 3.2 : p.brake ? 3 : 1.5), p.brake ? -20 : -13, p.boost > 0 ? 26 : 12) * dt; p.a = (p.v - v1) / dt; this.top = Math.max(this.top, p.v);
    const k = this.tr.at(p.s, this.o || (this.o = {})).k, lat = 11.5 * clamp(p.v / VN, .75, 1.12) * (p.spin > 0 ? .5 : 1); p.vx += (clamp(inp.x, -1, 1) * lat - p.vx) * Math.min(1, dt * 10); p.x += (p.vx - k * p.v * p.v * .055) * dt; p.spin = Math.max(0, p.spin - dt * 1.5);
    const lim = this.tr.W / 2 + .1; p.wall = 0; if (Math.abs(p.x) > lim) { p.wall = Math.sign(p.x); p.x = p.wall * lim; if (p.vx * p.wall > 0) p.vx = 0; p.v -= Math.max(0, p.v - 24) * .5 * dt; }
    p.s += p.v * dt; p.st = p.vx / 11.5; p.yaw += (p.vx / Math.max(12, p.v) * .85 - p.yaw) * Math.min(1, dt * 12); p.yo = Math.sin(p.spin * 14) * .3 * p.spin; p.roll += (-p.vx * .0085 - p.roll) * Math.min(1, dt * 9); p.pitch += (clamp(p.a * .0022, -.045, .04) - p.pitch) * Math.min(1, dt * 8); p.slip = clamp(Math.abs(p.vx) / 11.5 - .5, 0, 1) * .5 + p.spin + p.brake * .3; p.rpm = clamp(.42 + (p.v - 20) / 60 + (p.boost > 0 ? .1 : 0), .3, 1);
    this.score.run = Math.min(p.s, this.tr.len) * PT.m;

    /* 一般車 */
    if (this.front < p.s + 330) this.spawn();
    for (const c of this.cars) {
      if (c.st) { c.x += c.vx * dt; c.vx *= 1 - dt * .8; c.vy -= 13 * dt; c.y += c.vy * dt; if (c.y < 0) { c.y = 0; c.vy = c.vy < -2 ? -c.vy * .42 : 0; c.sp *= .5; } c.yaw += c.sp * dt; if (!c.y) c.yaw *= 1 - dt * 4; c.roll = c.vx * .02 + c.y * .1 * Math.sign(c.vx || 1); const e = this.tr.W / 2 - c.W / 2 + .4; if (Math.abs(c.x) > e) { c.x = Math.sign(c.x) * e; c.vx *= -.2; } c.v += (VT * .82 - c.v) * dt * .7; }
      c.s += c.v * dt; const ds = p.s - c.s, dx = Math.abs(p.x - c.x), ls = (p.L + c.L) / 2, lw = (p.W + c.W) / 2;
      if (!c.st && Math.abs(ds) < ls - .25 && dx < lw - .14 && p.inv <= 0 && c.y < 1) { const side = Math.sign(c.x - p.x) || 1, head = ds < -ls + 1.4; this.hits++; this.clean = 0; this.chain = 0; if (p.boost > 0) { p.boost = 0; p.cd = 8; } p.v *= head ? .55 : .74; p.vx = -side * 6; p.spin = head ? 1 : .6; p.inv = 1.4; c.done = 1; this.bump(c, side, 4.2, c.big ? 1.6 : 5); this.b.mercy = 1.3; this.emit('hit', { s: (p.s + c.s) / 2, x: (p.x + c.x) / 2, big: c.big, head }); }
      if (!c.done && ds > ls) { c.done = 1; this.n.pass++; this.score.pass += PT.pass; if (dx < lw + .85) { this.n.near++; this.score.near += PT.near; if (p.cd > 0) p.cd = Math.max(0, p.cd - 1); this.emit('near', { side: Math.sign(c.x - p.x), big: c.big }); } else this.emit('pass', { side: Math.sign(c.x - p.x), big: c.big }); }
    }
    if (this.cars.length && this.cars[0].s < p.s - 170) this.cars.shift();
    this.clean += dt; if (this.clean >= 10) { this.clean = 0; this.score.clean += PT.clean; this.emit('clean'); } this.chainT -= dt; if (this.chainT < 0) this.chain = 0;
    this.angerStep(dt); this.boss(dt);
    if (p.s >= this.tr.len && !this.over) { this.score.goal = PT.goal; if (!this.hits) this.score.perfect = PT.perfect; this.over = 'clear'; this.emit('over', { why: 'clear' }); }
  }

  /* x へ寄せると T 秒以内に一般車へ当たるか (0なら安全、それ以外は当たるまでの短さ) */
  danger(x, T, m = .3, v = this.p.v) { const p = this.p; let w = 0; for (const c of this.cars) { if (c.st) continue; const rv = Math.max(3, v - c.v), ls = (p.L + c.L) / 2 + .8, d = c.s - p.s, a = Math.max(0, (d - ls) / rv), e = (d + ls) / rv; if (e < 0 || a > T) continue; const lw = (p.W + c.W) / 2 + m; for (let t = a; t <= Math.min(e, T) + .001; t += .08) { const q = p.x + Math.sign(x - p.x) * Math.min(Math.abs(x - p.x), Math.max(0, t - .06) * 10); if (Math.abs(q - c.x) < lw) { w = Math.max(w, 1 / (.3 + t)); break; } } } return w; }
  /* 突進は、よけ先が残っている時だけ許す */
  fair() { const p = this.p, need = (this.bw() + p.W) / 2 + .5, lim = this.tr.W / 2; for (const d of [-1, 1]) for (let x = p.x + d * need; Math.abs(x) <= lim; x += d * .8) if (!this.danger(x, 3.1, .25, VN)) return true; return false; }
  /* ---------- 煽り車AI ----------
     hide → enter → chase ⇄ tell → lunge → whiff / blocked、段階が上がると grow */
  boss(dt) {
    const p = this.p, b = this.b, L = this.L(), rear = p.s - p.L / 2; b.t -= dt; b.k += (L.k - b.k) * Math.min(1, dt * (b.st === 'grow' ? 4.5 : 2)); b.mercy = Math.max(0, (b.mercy || 0) - dt); b.wise = Math.max(0, (b.wise || 0) - dt);
    let gap = rear - b.f, v = VN, tx = p.x, lat = L.lat; const base = p.v < VN ? lerp(p.v, VN, .7) : VN, fin = p.s > 2440;
    if (b.st === 'hide') { v = p.v; b.f = rear - 95; if (this.t > 1.3) { b.st = 'enter'; b.f = rear - 72; this.emit('enter'); } }
    else if (b.st === 'enter') { v = p.v + clamp((gap - 25) * 1.1, 0, 26); if (gap < 26.5) { b.st = 'chase'; b.cool = 7; } }
    else if (b.st === 'grow') { v = base - 1.5; lat *= .3; if (b.t <= 0) { b.st = 'chase'; b.cool = Math.min(b.cool, 3.2); if (this.lv === 2) b.cool = 2.2; } }
    else if (b.st === 'tell') { v = base + 1; const lk = b.t <= .5; if (!lk) { b.tx = clamp(p.x, b.x - 5, b.x + 5); } else if (!b.lock) this.emit('lock'); b.lock = lk; lat = Math.max(lat, 6); tx = b.tx; if (b.t <= 0) { b.st = 'lunge'; b.t = 1.7; b.v0 = Math.max(17, gap / .78); b.lock = false; this.emit('lunge'); } }
    else if (b.st === 'lunge') { v = VN + b.v0; tx = b.tx; lat = Math.max(lat, 5); if (b.t <= 0 || gap < -4.2) { b.st = 'whiff'; b.t = 1.5; const good = gap < 9; if (good) { this.n.dodge++; this.score.dodge += PT.dodge; } this.emit('whiff', { good, side: Math.sign(b.x - p.x) }); } }
    else if (b.st === 'whiff') { v = Math.min(p.v, VN) - (gap < 16 ? 15 : 3); lat *= .15; if (b.t <= 0) { b.st = 'chase'; b.cool = L.lunge * (fin ? .55 : .8 + this.r() * .5); } }
    else if (b.st === 'blocked') { v = b.on.v; tx = b.on.x; b.f = Math.min(b.f, b.on.s - b.on.L / 2 + .2); if (b.t <= 0) { const c = b.on, d = c.x > 0 ? 1 : c.x < 0 ? -1 : 1; this.bump(c, d, this.lv > 3 ? 9 : 4, this.lv > 3 ? 7 : 4); b.st = 'chase'; b.on = null; b.cool = Math.max(b.cool, 2.4); this.emit('shove', { s: c.s, x: c.x }); } }
    if (b.st === 'chase') {
      let c = (L.close + (fin ? 1 : 0)) * (1 - this.ease * .1); if (gap < 12) c *= .62; if (gap > 26) c += (gap - 26) * .3; if (b.mercy > 0) c = -1; v = base + c;
      /* 前の一般車はよける。ただし自車がその車の前に隠れると、カッとなって突っ込む = 盾 */
      for (const q of this.cars) { const d = q.s - q.L / 2 - b.f; if (d < 0 || d > 26 || q.st || Math.abs(q.x - b.x) > (q.W + this.bw()) / 2 + .3) continue; if (Math.abs(p.x - q.x) > 1.9 || b.wise > 0) { lat *= 1.5; tx = q.x + Math.sign(p.x - q.x) * ((q.W + this.bw()) / 2 + .9); if (Math.abs(tx) > this.tr.W / 2 + .7 - this.bw() / 2) tx = 2 * q.x - tx; } break; }
      b.cool -= dt * (1 - this.ease * .12); if (L.lunge && b.cool <= 0 && gap > 7 && gap < 42 && p.s < this.tr.len - 60 && p.spin <= 0 && this.fair()) { b.st = 'tell'; b.t = this.lv > 3 ? 1.15 : 1.25; this.emit('tell'); }
      if (gap > 45) { if (!this.farT) { this.farT = 1; this.addAnger(5, 'far'); } } else if (gap < 34) this.farT = 0;
      if (gap < 8) { if (!this.nearT) { this.nearT = 1; this.addAnger(-5, 'near'); } } else if (gap > 15) this.nearT = 0;
    }
    const e = this.tr.W / 2 + .7 - this.bw() / 2; tx = clamp(tx, -e, e); const w = clamp((tx - b.x) * 3.2, -lat, lat); b.vx += (w - b.vx) * Math.min(1, dt * (7 / b.k ** .7)); b.x = clamp(b.x + b.vx * dt, -e, e);
    b.v += (v - b.v) * Math.min(1, dt * (b.st === 'blocked' ? 14 : b.st === 'lunge' ? 7 : b.st === 'enter' ? 6 : 3.2)); if (b.st !== 'hide') b.f += b.v * dt; b.yaw = b.vx / Math.max(14, b.v) * .9; b.roll = -b.vx * .012;
    /* 盾: 一般車に突っ込む */
    if (!['hide', 'enter', 'grow', 'blocked'].includes(b.st)) for (const q of this.cars) { const d = q.s - q.L / 2 - b.f; if (q.st || d > .5 || d < -5 || Math.abs(q.x - b.x) > (q.W + this.bw()) / 2 - .25) continue; const s0 = b.st;
      /* 盾になるのは、自車がその車の前にいる時か、突進を誘い込んだ時。それ以外は跳ね飛ばして進む */
      if (b.wise > 0 || !(s0 === 'lunge' || Math.abs(p.x - q.x) < 2 && p.s > q.s) || !q.big && this.lv > 3 && s0 !== 'lunge') { this.bump(q, Math.sign(q.x - b.x) || 1, this.lv > 3 ? 8 : 4, this.lv > 3 ? 8 : 5); b.v -= q.big ? 7 : 3; this.emit('shove', { s: q.s, x: q.x }); continue; }
      b.wise = 5.5; b.st = 'blocked'; b.on = q; b.t = q.big ? 1.9 : 1.1; b.cool = L.lunge * .8 || 5; this.chain = Math.min(this.chain + 1, 5); this.chainT = 14; const pt = Math.round(PT.shield * (q.big ? 1.3 : .7) * (1 + (this.chain - 1) * .25) * (s0 === 'lunge' ? 1.5 : 1) / 10) * 10; this.n.shield++; this.score.shield += pt; this.addAnger(10); this.emit('shield', { big: q.big, pt, chain: this.chain, s: q.s, x: q.x, lunge: s0 === 'lunge' }); break; }
    gap = rear - b.f; if (gap > 80) { b.f = rear - 80; gap = 80; } this.gap = gap; if (b.st !== 'hide') this.minGap = Math.min(this.minGap, gap);
    const ov = (p.W + this.bw()) / 2 - .3 - Math.abs(p.x - b.x);
    /* 横に並んだ時の接触は押し返すだけ。捕まるのは後ろから追突された時 */
    if (ov > 0 && gap < -1.6 && gap > -(p.L + BOSS.L * b.k) && b.st !== 'hide') { const d = Math.sign(p.x - b.x) || 1; p.vx = d * 7; b.x -= d * ov * .5; p.x += d * ov * .5; if (p.inv <= 0) { p.inv = .8; this.clean = 0; this.emit('rub', { side: -d }); } }
    else if (ov > 0 && gap <= 0 && gap > -1.7 && b.st !== 'hide' && b.st !== 'whiff') { this.over = 'caught'; this.emit('over', { why: 'caught' }); }
  }
  after(dt) { const p = this.p, b = this.b; b.t -= dt; if (this.over === 'caught') { p.v += (6 - p.v) * dt * 1.6; p.s += p.v * dt; b.v += (4 - b.v) * dt * 2.4; b.f = Math.min(b.f + b.v * dt, p.s - p.L / 2 - .2); p.hop = Math.abs(Math.sin(Math.min(1.9, this.et = (this.et || 0) + dt) * 5)) * Math.exp(-this.et * 1.6) * 1.4; p.yo = this.et < 2 ? this.et * 1.6 : 3.2; for (const c of this.cars) c.s += c.v * dt; } }
}

/* 自動走行: 初心者から上級者まで。k = 腕前 0〜1 */
class Bot {
  constructor(k, seed) { this.k = k; this.r = RNG(seed * 97 + 3); this.t = 0; this.tx = 0; this.o = { x: 0, boost: 0, brake: 0 }; }
  go(S) {
    const p = S.p, b = S.b, k = this.k; this.t -= DT; if (this.t <= 0) {
      this.t = lerp(.34, .09, k) * (.7 + this.r() * .6); let best = -1e9; const see = this.r() < lerp(.55, 1, k), hw = S.tr.W / 2 - .2;
      for (let i = 0; i <= 12; i++) { const x = -hw + i / 12 * hw * 2; let sc = -Math.abs(x - p.x) * .35; sc -= S.danger(x, lerp(1.2, 2.6, k), .2) * 60;
        if (see && ['tell', 'lunge'].includes(b.st)) { const m = Math.abs(x - b.tx) - (S.bw() + p.W) / 2; if (m < .4) sc -= 45; }
        else if (see && k > .45) for (const c of S.cars) if (!c.st && c.s < p.s - 4 && c.s > b.f + 2 && Math.abs(x - c.x) < 1.5) sc += (c.big ? 9 : 4) * k;
        if (sc > best) { best = sc; this.tx = x; } }
      this.tx += (this.r() - .5) * lerp(1.1, .15, k); this.o.boost = S.gap < lerp(9, 24, k) && this.r() < lerp(.3, .8, k) ? 1 : 0;
    }
    this.o.x = clamp((this.tx - p.x) * 1.4, -1, 1); return this.o;
  }
}
if (typeof module !== 'undefined') module.exports = { Sim, Bot, DT, rankOf, LEVELS };
