/* GOAT CLIMB KING — sim.js
   ゲームルールとアーケード物理（描画なしで動くので、自動テストできる） */
(function (G) {
'use strict';
const { clamp, lerp, sm, rng, surf, frame, lane, laneOf, inChasm, iceAt, areaAt, SLABS, PICK, CHECK, VTOP, ALT, DEAD } = G.W;
const DR = 9.4;
const T = { run: 11.1, wall: 22.2, gold: 55.5, cling: 6, jumpN: 12, jumpH: 24, magnet: 22, slip: 2.3 };
const PTS = { perfect: 300, wallkick: 500, rock: 1000, near: 500, hold: 400, miracle: 2000, gold: 3000, summit: 10000 };

const v0ok = v => { if (v < 340) return false; for (const [c] of G.W.CHASM) if (v > c - 50 && v < c + 60) return false; return true; };
class Sim {
  constructor(o = {}) { this.on = o.on || (() => { }); this.nomiss = !!o.nomiss; this.R = rng(o.seed || (Math.random() * 1e9)); this.reset(); }
  reset() {
    Object.assign(this, { mode: 'ground', t: 0, u: 0, v: 0, su: 0, sv: 0, sh: 0, head: 0, grip: 100, gauge: 0, goldT: 0, charge: -1, boost: 0, inv: 0,
      score: 0, combo: 0, comboT: 0, maxCombo: 0, best: 0, maxSpeed: 0, maxJump: 0, miss: 0, miraCd: 0, slipT: 0, fallT: 0, deadT: 0, wallT: 0, wallDir: 0, buf: 0,
      slow: 1, gripAge: 9, cp: 0, area: 0, rockT: 3, rocks: [], bolts: [], boltT: 2.5, wind: { t: 0, dir: 1, f: 0, warn: 0 }, laneM: [0, 0, 0], done: false, rescue: null, rescueCd: 0, speed: 0, jumpFrom: null, n: [0, 1, 0], perfN: 0, kickN: 0 });
    this.stT = 0; this.stN = 6; this.clingT = 0; this.slabs = SLABS.map(s => ({ ...s, t: -1, off: 0, gone: false })); this.picks = PICK.map(() => 0);
    this.h = surf(0, 0); this.normal(this.n, 1);
  }
  get alt() { return Math.max(0, frame(this.v).y * ALT); }
  get mult() { return clamp(this.combo, 1, 10); }
  ground(u, v) {
    let d = surf(u, v);
    for (const s of this.slabs) if (!s.gone && Math.abs(u - s.u) < s.hu && Math.abs(v - s.v) < s.hv) d = Math.max(d, this.slabH(s, v) - s.off);
    return d;
  }
  slabH(s, v) { if (s.a == null) { s.a = surf(s.u, s.v - s.hv, true); s.b = surf(s.u, s.v + s.hv, true); } const k = clamp((v - s.v + s.hv) / (2 * s.hv)); return lerp(s.a, s.b, k) + .15 + Math.sin(k * Math.PI) * s.d; }
  normal(o, k) { // 接地面の世界法線（なめらかに追従）
    const e = 1.1, { u, v } = this, gu = clamp((this.ground(u + e, v) - this.ground(u - e, v)) / (2 * e), -1.2, 1.2), gv = clamp((this.ground(u, v + e) - this.ground(u, v - e)) / (2 * e), -1.2, 1.2), f = frame(v);
    let x = -gu, y = f.c - gv * f.s, z = f.s + gv * f.c; const l = Math.hypot(x, y, z);
    if (this.mode !== 'ground' && this.mode !== 'slip') { x = 0; y = f.c * l; z = f.s * l; }
    o[0] = lerp(o[0], x / l, k); o[1] = lerp(o[1], y / l, k); o[2] = lerp(o[2], z / l, k); const m = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= m; o[1] /= m; o[2] /= m;
  }
  add(kind, label, gauge = 8) {
    this.combo++; this.comboT = 7; this.maxCombo = Math.max(this.maxCombo, this.mult);
    const p = PTS[kind] * this.mult; this.score += p; if (this.goldT <= 0) this.gauge = Math.min(100, this.gauge + gauge * .6);
    this.on('score', { kind, label, p, mult: this.mult });
  }
  jump(c, x, y) {
    const m = Math.hypot(x, y), g = this.goldT > 0 ? 1.35 : 1; let dx = 0, dy = 1; if (m > .3) { dx = x / m; dy = y / m; }
    const steep = clamp(frame(this.v).s), sp = lerp(25, 47, c) * lerp(.7, 1, steep) * g;
    this.su = dx * sp * .8; this.sv = dy * sp; this.sh = lerp(T.jumpN, T.jumpH, c); this.mode = 'air'; this.stT = 0; this.airT = 0; this.big = c; this.jumpFrom = [this.u, this.v]; this.charge = -1; this.h += .3; if (this.goldT <= 0 && steep > .8) this.grip = Math.max(2, this.grip - lerp(3, 11, c));
    this.on('jump', { c });
  }
  knock(why) {
    if (this.inv > 0 || this.goldT > 0 || this.mode === 'fall' || this.mode === 'dead' || this.done) return;
    this.mode = 'fall'; this.fallT = 0; this.stT = 0; this.sh = 13; this.sv = Math.min(this.sv * .2, 0) - 5; this.su *= .3; this.charge = -1; this.kicked = false; this.combo = 0; this.why = why;
    this.rescue = this.rescueCd <= 0 ? { need: 1.0 } : null; this.rescueCd = 9;
    this.on('fall', { why, rescue: !!this.rescue });
  }
  die() { this.mode = 'dead'; this.deadT = 0; this.miss++; this.combo = 0; this.rescue = null; this.on('miss', {}); }
  respawn() {
    const c = CHECK[this.cp], l = this.cpLane ?? 1; this.v = c.v; this.u = lane(l, c.v); this.su = this.sv = this.sh = 0; this.h = this.ground(this.u, this.v); this.mode = 'ground'; this.stT = 0; this.clingT = 0; this.stN = 5; this.grip = 100; this.inv = 2; this.head = 0; this.rocks = this.rocks.filter(r => Math.abs(r.v - this.v) > 60); this.bolts = [];
    this.slabs.forEach(s => { s.gone = false; s.t = -1; s.off = 0; }); this.wind.t = 0; this.normal(this.n, 1); this.on('respawn', {});
  }
  step(dt, I) {
    const wasV = this.v, wasU = this.u, wh = this.h; this.t += this.done ? 0 : dt;
    this.gripAge = I.gripPress ? 0 : this.gripAge + dt;
    for (const k of ['inv', 'miraCd', 'rescueCd', 'boost', 'wallT', 'buf', 'comboT']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    if (this.comboT <= 0) this.combo = 0;
    if (this.goldT > 0) { this.goldT -= dt; if (this.goldT <= 0) this.on('goldEnd', {}); }
    this.slow = 1;
    if (I.gold && this.gauge >= 100 && this.goldT <= 0 && !['dead', 'goal'].includes(this.mode)) {
      if (this.mode === 'fall' || this.mode === 'slip') { this.mode = 'air'; this.sh = -4; this.sv = 30; this.airT = 0; this.rescue = null; this.add('miracle', '奇跡の覚醒', 0); }
      this.gauge = 0; this.goldT = 5; this.grip = 100; this.add('gold', '黄金覚醒', 0); this.on('gold', {});
    }
    const f = frame(this.v), over = Math.max(0, f.th - 1.65), ice = iceAt(this.v), gold = this.goldT > 0;
    let x = I.x, y = I.y; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    this.world(dt);
    const wind = this.wind.f * this.wind.dir;

    if (this.mode === 'ground') {
      const L = laneOf(this.u, this.v), steep = this.n[1] < .56 && f.th > .8, cling = I.grip && steep;
      let mx = gold ? T.gold : steep ? T.wall * (L === 2 ? 1.12 : 1) : T.run + 3 * sm(.2, .8, f.th); if (this.boost > 0) mx *= 1.22; if (cling && !gold) mx = T.cling; if (this.charge >= 0) mx *= .72;
      if (y < 0) y *= .6;
      const ac = (gold ? 90 : lerp(42, 15, ice)) * dt, tx = x * mx * (gold ? .5 : .72), ty = y * mx;
      const dx = tx - this.su, dy = ty - this.sv, dl = Math.hypot(dx, dy) || 1, k = Math.min(1, ac / dl); this.su += dx * k; this.sv += dy * k;
      if (!cling && !gold) this.su += wind * 30 * dt;
      // グリップ
      if (gold) this.grip = 100;
      else if (!steep) this.grip += 45 * dt;
      else {
        let dr; if (cling) dr = lerp(-15, 3.5, Math.max(ice, sm(0, .15, over)));
        else dr = lerp(DR, DR + 2.4, ice) * (.45 + .55 * Math.min(1, m)) * [.72, 1, 1.18][L] + sm(0, .2, over) * 3 + Math.abs(wind) * 6;
        this.grip -= dr * dt;
      }
      this.clingT = cling ? this.clingT + dt : 0;
      // 足場が欠ける：GRIPでこらえれば無傷、間に合わないと少しずり落ちて握力を失う
      if (steep && !gold && !cling && this.inv <= 0 && this.charge < 0 && m > .3 && this.stT <= 0 && v0ok(this.v)) { this.stN -= dt; if (this.stN <= 0) { this.stN = 9 + this.R() * 7; this.stT = .8; this.on('stumble', {}); } }
      if (this.stT > 0) { this.stT -= dt; if (I.gripPress) { this.stT = 0; this.grip += 10; this.add('hold', 'ふんばった', 6); this.on('hold', {}); } else { const k = 1 - Math.exp(-7 * dt); this.sv = lerp(this.sv, -7, k); this.su *= 1 - k * .6; this.grip -= 15 * dt; } }
      this.grip = clamp(this.grip, 0, 100);
      if (this.grip <= 0) { this.mode = 'slip'; this.slipT = 0; this.charge = -1; this.on('slip', {}); }
      this.move(dt, f);
      if (this.mode === 'ground') {
        if (I.jumpPress || this.buf > 0) { this.charge = 0; this.buf = 0; }
        if (this.charge >= 0) { this.charge += dt; if (!I.jumpHeld) this.jump(clamp((this.charge - .16) / .75), x, y); }
      }
    } else if (this.mode === 'slip') {
      this.slipT += dt; this.slow = .55; this.sv = lerp(this.sv, -15, 1 - Math.exp(-3 * dt)); this.su = lerp(this.su, x * 5, 1 - Math.exp(-3 * dt)); this.move(dt, f);
      if (I.gripPress) { if (this.miraCd <= 0) { this.mode = 'ground'; this.grip = 45; this.sv = this.su = 0; this.miraCd = 7; this.add('miracle', '神グリップ', 14); this.on('save', {}); } else { this.mode = 'ground'; this.grip = 18; this.sv = 0; this.on('save', { weak: 1 }); } }
      else if (this.mode === 'slip' && this.n[1] > .62) { this.mode = 'ground'; this.grip = 12; }
      else if (this.slipT > T.slip) this.knock('slip');
    } else if (this.mode === 'air') {
      this.airT += dt;
      const g = gold ? 13 : T.magnet * (1 - sm(0, .4, over) * .15);
      this.sh -= g * dt; this.sv -= 5.5 * f.s * dt * (gold ? .2 : 1); this.su += x * 26 * dt; this.sv += y * 9 * dt; this.su *= 1 - .5 * dt; this.su += wind * 13 * dt; this.grip = Math.min(100, this.grip + 5 * dt);
      if (this.sh < -26) this.sh = -26;
      if (I.jumpPress && !this.tryKick(x)) this.buf = .16;
      this.move(dt, f);
    } else if (this.mode === 'fall') {
      this.fallT += dt; this.slow = this.fallT > .3 && this.rescue ? .5 : .85;
      this.sh -= 9 * dt; this.sv = Math.max(-34, this.sv - 22 * dt); this.v += this.sv * dt; this.u = clamp(this.u + this.su * dt, -64, 64); this.h = Math.max(this.h + this.sh * dt, surf(this.u, this.v, true) + 2.5);
      if (this.v < 2) this.v = 2;
      if (this.rescue) {
        const d = this.fallT - this.rescue.need;
        if (I.jumpPress && !this.kicked) {
          if (Math.abs(d) < .26) { this.mode = 'air'; this.airT = 0; this.big = .8; this.sv = 47; this.sh = 3; this.grip = 70; this.inv = 1.2; this.jumpFrom = [this.u, this.v]; this.kickN++; this.on('kick', { u: this.u, v: this.v - 1, h: this.h - 1.6, r: 2, miracle: true }); this.add('rock', '落石キック', 14); this.add('miracle', '奇跡の復帰', 16); this.rescue = null; }
          else if (d > -.75) this.kicked = true;
        }
        if (this.mode === 'fall' && d > .27) this.die();
      } else if (this.fallT > .7) this.die();
    } else if (this.mode === 'dead') {
      this.deadT += dt; this.sv = Math.max(-95, this.sv - 62 * dt); this.v = Math.max(2, this.v + this.sv * dt); this.h = Math.max(this.h + 3 * dt, surf(this.u, this.v, true) + 3);
      if (this.deadT > 1.45) { if (this.nomiss) { this.mode = 'over'; this.done = true; this.on('over', {}); } else this.respawn(); }
    } else if (this.mode === 'goal') {
      const d = VTOP + 14 - this.v, k = 1 - Math.exp(-2 * dt); this.sv = lerp(this.sv, clamp(d * 1.2, 0, 11), k); this.su = lerp(this.su, clamp((3 - this.u) * .8, -11, 11), k); if (d < .8) { this.sv *= .8; this.su *= .8; }
      this.u += this.su * dt; this.v += this.sv * dt; const g = this.ground(this.u, this.v); this.sh -= 22 * dt; this.h = Math.max(g, this.h + this.sh * dt); if (this.h <= g) this.sh = 0;
    }
    const sp = Math.hypot(this.su, this.sv); if (sp > .6 && this.mode !== 'fall' && this.mode !== 'dead') { let a = Math.atan2(this.su, this.sv) - this.head; a = Math.atan2(Math.sin(a), Math.cos(a)); if (this.mode !== 'slip') this.head += a * (1 - Math.exp(-(this.mode === 'air' ? 5 : 10) * dt)); }
    this.normal(this.n, 1 - Math.exp(-14 * dt));
    { const cap = this.goldT > 0 ? T.gold : 52, q = Math.hypot(this.su, this.sv); if (this.mode === 'air' && q > cap) { this.su *= cap / q; this.sv *= cap / q; } }
    this.speed = Math.min(200, Math.hypot(this.u - wasU, this.v - wasV) / dt * 3.6);
    if (['ground', 'air'].includes(this.mode)) {
      this.maxSpeed = Math.max(this.maxSpeed, this.speed);
      if (this.v > wasV) this.laneM[laneOf(this.u, this.v)] += this.v - wasV;
      const a = Math.min(3000, this.alt); if (a > this.best) { const n = Math.floor(a) - Math.floor(this.best); this.score += n * 10; if (this.goldT <= 0) this.gauge = Math.min(100, this.gauge + n * .022); this.best = a; }
      const ar = areaAt(this.v); if (ar > this.area) { this.area = ar; this.on('area', { i: ar }); }
      while (this.cp < CHECK.length - 1 && this.v > CHECK[this.cp + 1].v) { this.cp++; this.cpLane = laneOf(this.u, this.v); this.on('check', { i: this.cp }); }
      this.picks.forEach((p, i) => { if (p) return; const q = PICK[i]; if (Math.abs(q.v - this.v) < 3.6 && Math.abs(q.u - this.u) < 3.4 && Math.abs(q.h - this.h) < 5) { this.picks[i] = 1; this.grip = Math.min(100, this.grip + 16); if (this.goldT <= 0) this.gauge = Math.min(100, this.gauge + 1.6); this.on('pick', { q }); } });
      if (this.v >= VTOP && !this.done) { this.done = true; this.best = 3000; this.mode = 'goal'; this.goldT = 0; this.score += PTS.summit; this.rocks = []; this.bolts = []; this.on('goal', {}); }
    }
    return this.slow;
  }
  /* 地形との接触。先に進めるかを調べ、急な壁なら止まるか滑る */
  move(dt, f) {
    const steps = Math.max(1, Math.ceil(Math.hypot(this.su, this.sv) * dt / .9)), d = dt / steps;
    for (let i = 0; i < steps; i++) {
      let nu = this.u + this.su * d, nv = this.v + this.sv * d; if (Math.abs(nu) > 64) { nu = clamp(nu, -64, 64); this.su *= -.2; } if (nv < -40) { nv = -40; this.sv = 0; }
      if (this.mode === 'air') {
        this.h += this.sh * d; const g = this.ground(nu, nv);
        if (this.h < g - 1.7) { // 横から岩にぶつかった
          const gu = this.ground(nu, this.v), gv = this.ground(this.u, nv);
          if (gv <= this.h + 1.7) { this.wallDir = -Math.sign(this.su) || 1; this.wallT = .45; this.su *= -.15; nu = this.u; }
          else if (gu <= this.h + 1.7) { this.wallDir = Math.sign(-this.u) || 1; this.wallT = .45; this.sv = Math.min(this.sv, 0) * .5; nv = this.v; this.sh = Math.max(this.sh, 1.5); }
          else { this.wallT = .45; this.wallDir = Math.sign(-this.u) || 1; nu = this.u; nv = this.v; this.su = 0; this.sv = Math.min(this.sv, 0); this.sh = Math.max(this.sh, 2); }
          this.on('bump', {});
        }
        this.u = nu; this.v = nv; const g2 = this.ground(nu, nv); if (this.h < g2 && this.sh >= 3) this.h = g2;
        if (this.h <= g2 && this.sh < 3) { if (this.voidAt(nu, nv, g2)) { this.knock('chasm'); return; } this.land(g2); return; }
        if (inChasm(nu, nv) && this.h < surf(nu, nv, true) - 6 && this.goldT <= 0) { this.inv = 0; this.knock('chasm'); return; }
      } else {
        const g0 = this.h, g = this.ground(nu, nv), dist = Math.hypot(nu - this.u, nv - this.v) || 1e-4;
        if (g - g0 > 1.75 * dist + .05) { // 登れない段差
          if (this.sv >= 0 && (inChasm(nu, nv) || inChasm(nu, nv - 5))) { this.h = Math.min(g, this.h + 16 * d); this.sv = Math.max(this.sv * .8, 1); return; } // 亀裂の縁はよじ登る
          const gv = this.ground(this.u, nv), gu = this.ground(nu, this.v);
          if (gv - g0 < 1.75 * Math.abs(nv - this.v) + .05) { nu = this.u; this.su *= .3; } else if (gu - g0 < 1.75 * Math.abs(nu - this.u) + .05) { nv = this.v; this.sv *= .3; } else { this.sv *= .2; this.su *= .2; this.wallT = .3; this.wallDir = Math.sign(-this.u) || 1; // 小さな段は脚で乗り越える
            if (g - g0 < 2.2) this.h = Math.min(g, this.h + 9 * d); return; }
        }
        const gg = this.ground(nu, nv); this.u = nu; this.v = nv;
        if (gg < g0 - .55 - dist * .9) { this.mode = 'air'; this.airT = 0; this.big = 0; this.sh = 1.5; this.jumpFrom = null; this.lip = true; this.charge = -1; return; }
        this.h = gg;
      }
    }
    // 崩れる足場
    for (const s of this.slabs) if (!s.gone && s.t < 0 && this.mode === 'ground' && Math.abs(this.u - s.u) < s.hu && Math.abs(this.v - s.v) < s.hv) { s.t = 0; this.on('crack', { s }); }
  }
  voidAt(u, v, g) { return inChasm(u, v) && g < surf(u, v, true) - 9; }
  land(g) {
    const imp = -this.sh; this.h = g; this.sh = 0; this.mode = 'ground'; this.impact = imp;
    const perfect = this.gripAge < .34 && this.airT > .35;
    if (this.jumpFrom) { const d = Math.hypot(this.u - this.jumpFrom[0], this.v - this.jumpFrom[1]); if (d > this.maxJump) this.maxJump = d; }
    if (perfect) { this.boost = 1.6; this.grip = Math.min(100, this.grip + 22); this.perfN++; this.add('perfect', '完璧な着地', 9); }
    else if (this.airT > .4) { this.grip = Math.min(100, this.grip + 3); this.sv *= .8; this.su *= .6; }
    this.jumpFrom = null; this.on('land', { imp, perfect });
  }
  tryKick(x) {
    let b = null, bd = 1e9; for (const r of this.rocks) { if (r.dead || r.warn > 0) continue; const d = Math.hypot(r.u - this.u, r.v - this.v, (r.h - this.h) * .7) - r.r; if (d < 6.5 && d < bd) { bd = d; b = r; } }
    if (b) { b.dead = true; this.sv = Math.min(46, Math.max(this.sv, 0) * .55 + 27); this.sh = 11.5; this.su = this.su * .4 + x * 12; this.airT = 0; this.big = .5; this.grip = Math.min(100, this.grip + 18); this.kickN++; this.inv = Math.max(this.inv, .5); this.add('rock', '落石キック', 18); this.on('kick', { u: b.u, v: b.v, h: b.h, r: b.r }); return true; }
    if (this.wallT <= 0) { // 尾根の横を通過中でも壁キックできる
      for (const s of [-1, 1]) if (this.ground(this.u + s * 2.6, this.v) > this.h + .6) { this.wallT = .1; this.wallDir = -s; }
    }
    if (this.wallT > 0) { this.wallT = 0; const s = Math.abs(x) > .3 ? Math.sign(x) : this.wallDir; this.su = s * 19; this.sv = 23; this.sh = 12.5; this.airT = 0; this.big = .3; this.add('wallkick', '壁キック', 10); this.on('wallkick', {}); return true; }
    return false;
  }
  world(dt) {
    const v = this.v, act = !this.done;
    // 落石
    const dens = v > 330 && v < 1030 ? .45 : v >= 1030 && v < 1800 ? 1 : v >= 1800 && v < 2700 ? .4 : v >= 2700 && v < 3120 ? .5 : 0;
    if (act && dens && this.mode !== 'dead') { this.rockT -= dt * dens * (laneOf(this.u, v) === 1 ? 1.35 : 1); if (this.rockT <= 0) { this.rockT = 1.15 + this.R() * 1.5; const big = this.R() < .35, rr = big ? 2 + this.R() * 1.1 : 1 + this.R() * .6; this.spawn(clamp(this.u + this.su * .8 + (this.R() - .5) * 20, -58, 58), v + 75 + this.R() * 25, rr); } }
    for (const r of this.rocks) {
      if (r.warn > 0) { r.warn -= dt; continue; }
      r.age += dt; r.sv = Math.max(-25, r.sv - 13 * dt); r.v += r.sv * dt; r.u += r.su * dt; r.sh -= 24 * dt; r.h += r.sh * dt; const g = surf(r.u, r.v, true) + r.r * .8; if (r.h < g) { if (r.sh < -5) this.on('rockhit', { r }); r.h = g; r.sh = Math.abs(r.sh) * .45 + 3 + r.b * 3; r.su += (this.R() - .5) * 5; }
      r.rot += r.sp * dt;
      const d = Math.hypot(r.u - this.u, r.v - this.v, r.h - this.h - .8);
      if (act && !r.dead) {
        if (d < r.r + .85 && ['ground', 'air', 'slip'].includes(this.mode)) { r.dead = true; if (this.goldT > 0) { this.on('smash', { r }); this.add('near', '岩石粉砕', 0); } else if (this.inv <= 0) { this.on('hit', { r }); if (r.r < 1.7) { this.grip = Math.max(5, this.grip - 24); this.sv = -4; this.combo = 0; this.inv = .8; } else this.knock('rock'); } }
        else if (d < r.r + 2.9) r.close = true; else if (r.close && !r.near && r.v < this.v - 3) { r.near = true; if (['ground', 'air'].includes(this.mode)) this.add('near', 'ギリギリ回避', 7); }
      }
    }
    this.rocks = this.rocks.filter(r => !r.dead && r.v > v - 70 && r.age < 12);
    // 強風（周期的。予兆のあとに吹く）
    const w = this.wind; if (v > 1850 && v < 2690 && act) { w.t += dt; const p = w.t % 7.5; const was = w.warn; w.warn = p > 3.2 && p < 4.6 ? 1 : 0; if (w.warn && !was) { w.dir = this.R() < .5 ? -1 : 1; this.on('windwarn', { dir: w.dir }); } const tgt = p >= 4.6 && p < 7 ? 1 : 0; if (tgt && w.f < .02) this.on('gust', { dir: w.dir }); w.f += (tgt - w.f) * Math.min(1, dt * 5); if (w.f < .01) w.f = 0; } else { w.warn = 0; w.f *= .95; if (w.f < .01) w.f = 0; }
    // 雷
    if (v > 2730 && v < VTOP - 70 && act) { this.boltT -= dt; if (this.boltT <= 0) { this.boltT = 2.1 + this.R() * 1.1; const u = clamp(this.u + this.su * .9 + (this.R() - .5) * 7, -60, 60), bv = this.v + Math.max(0, this.sv) * 1.05 + (this.R() - .4) * 8; this.bolts.push({ u, v: bv, h: surf(u, bv, true), t: 0 }); this.on('boltwarn', {}); } }
    for (const b of this.bolts) { b.t += dt; if (b.t > 1.25 && !b.hit) { b.hit = true; this.on('bolt', { b }); const d = Math.hypot(b.u - this.u, b.v - this.v); if (act && this.mode !== 'fall' && this.mode !== 'dead') { if (d < 4.6 && this.h - b.h < 9) this.knock('bolt'); else if (d < 10) this.add('near', 'ギリギリ回避', 7); } } }
    this.bolts = this.bolts.filter(b => b.t < 1.6);
    for (const s of this.slabs) if (s.t >= 0 && !s.gone) { s.t += dt; s.off = s.t > 1.0 ? (s.t - 1.0) ** 2 * 14 : Math.sin(s.t * 60) * .04; if (s.t > 1.25) { s.gone = true; this.on('collapse', { s }); } } else if (s.gone && (s.t += dt) > 5) { s.gone = false; s.t = -1; s.off = 0; }
  }
  spawn(u, v, r) { const o = { u, v, r, h: surf(u, v, true) + r + 3, su: (this.R() - .5) * 3, sv: -4, sh: 4, warn: .9, age: 0, rot: this.R() * 6, sp: 2 + this.R() * 3, ax: this.R() * 6, b: this.R(), k: this.R() * 3 | 0 }; this.rocks.push(o); this.on('rockwarn', { r: o }); return o; }
}
G.Sim = Sim; G.PTS = PTS;

/* 自動操縦（テストとタイトル背景用） */
G.Bot = class {
  constructor(l, skill = 1) { this.l = l; this.skill = skill; this.hold = 0; this.stuck = 0; }
  input(s, dt) {
    const I = { x: 0, y: 1, jumpHeld: false, jumpPress: false, grip: false, gripPress: false, gold: s.gauge >= 100 && s.v > 900 };
    let l = this.l, dead = DEAD.find(d => s.v > d[0] - 70 && s.v < d[0] + 22); let tu = lane(l, s.v + 18); if (dead && l === 1) tu = lane(1, s.v) + 20;
    I.x = clamp((tu - s.u) / 6, -1, 1);
    const prev = this.pj; let want = false;
    if (s.mode === 'ground') {
      let gap = null; for (const [v0, w] of G.W.CHASM) if (s.v < v0 && v0 - s.v < 45) gap = [v0 - s.v, G.W.chasmW(w, s.u)];
      if (this.hold > 0) { this.hold -= dt; want = this.hold > 0; if (gap && l && gap[0] > 7 && want === false && this.gapj) { want = true; this.hold = .01; } if (!want) this.gapj = false; }
      else if (gap && l) { if (gap[0] < 34) { this.hold = .95; want = true; this.gapj = true; } }
      else if (gap) { }
      else if (!(l === 0) && Math.random() < dt * .7) { this.hold = l === 2 ? .7 : .2; want = true; }
      if (s.wind.f > .3 || s.grip < 14) { I.grip = true; if (s.grip < 14) this.rest = true; }
      if (this.rest) { I.grip = true; I.y = .5; if (s.grip > 45 || iceAt(s.v) > .5 && (this.rt = (this.rt || 0) + dt) > .5) { this.rest = false; this.rt = 0; } }
      if (s.speed < 6) { this.stuck += dt; if (this.stuck > .8) { this.hold = .8; want = true; this.stuck = 0; } } else this.stuck = 0;
      if (!prev && want) I.jumpPress = true;
    } else {
      this.hold = 0; this.gapj = false;
      if (s.mode === 'slip') { I.grip = I.gripPress = s.slipT > .3; }
      if (s.mode === 'air') { if (s.sh < 0 && s.h + s.sh * .15 < s.ground(s.u, s.v) && s.gripAge > .5 && this.skill > .5) I.gripPress = I.grip = true; if (s.rocks.some(r => r.warn <= 0 && Math.hypot(r.u - s.u, r.v - s.v, r.h - s.h) < r.r + 5) || s.wallT > .2) { I.jumpPress = !this.pk; } this.pk = I.jumpPress; }
      if (s.mode === 'fall' && s.rescue && Math.abs(s.fallT - s.rescue.need) < .1 && this.skill > .3) I.jumpPress = true;
    }
    I.jumpHeld = want; this.pj = want; return I;
  }
};
})(globalThis);
