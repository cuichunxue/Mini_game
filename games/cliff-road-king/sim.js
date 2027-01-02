/* CLIFF ROAD KING — 山道・剛体物理・敵AI・勝敗 (描画に依存しない)
   座標: 前 = (sin h, 0, -cos h) / 右 = (cos h, 0, sin h)。車体の向きは四元数、前は車体の -z */
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const RNG = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const HURT = .27; /* 自車が押される強さ */
const AIQ = 6, ALAT = 1; /* 敵の横の動きと曲がる速さ */
const HZ = 60, SUB = 2, DT = 1 / HZ, G0 = 9.81, MU = 2.05, LAT = 15.5; /* 速いまま曲がれるよう、タイヤは現実より強くしてある */

/* 区間: 道幅はだんだん狭くなる。r/l = 右と左が崖(0)か岩壁(1)か */
const LEN = 1830, AR = { R: [27, 20, 13, 7.5], N: 12 }; /* 山頂の円い足場。外側の3つの輪は12枚ずつ崩れる */
const AREAS = [
  { n: 1, jp: '山岳入口', a: 0, w: 12, r: 0, l: 1 }, { n: 2, jp: '九十九折り', a: 330, w: 9, r: 0, l: 1 }, { n: 3, jp: '絶壁道路', a: 820, w: 7, r: 1, l: 0 },
  { n: 4, jp: '雲海道路', a: 1290, w: 6, r: 0, l: 0 }, { n: 5, jp: '山頂決戦', a: 1690, w: 5, r: 0, l: 0 }];
/* 車種: 表の相対性能 sp 速度 / pw パワー / hd 操作性 / st 安定性。m 質量 / L W H 寸法 / cg 重心の高さ / wb 前後の車輪 / tw 左右 / r 車輪 */
const TYPES = {
  sports: { jp: 'スポーツカー', sp: 95, pw: 45, hd: 95, st: 50, m: 1300, L: 4.55, W: 1.92, H: 1.3, cg: .5, wb: 1.34, tw: .8, r: .34, cl: .16 },
  suv: { jp: 'SUV', sp: 75, pw: 75, hd: 80, st: 85, m: 2000, L: 4.75, W: 1.98, H: 1.82, cg: .7, wb: 1.42, tw: .83, r: .4, cl: .27 },
  pickup: { jp: 'ピックアップ', sp: 65, pw: 90, hd: 60, st: 80, m: 2500, L: 5.35, W: 2.04, H: 1.9, cg: .74, wb: 1.66, tw: .86, r: .43, cl: .3 },
  dump: { jp: '大型ダンプ', sp: 40, pw: 100, hd: 35, st: 95, m: 5600, L: 7.1, W: 2.9, H: 3.5, cg: 1.25, wb: 2.05, tw: 1.14, r: .82, cl: .6 },
};
/* 性格: ag 攻撃性 / mg 崖から取る余裕(m) / pl 自車を狙う割合 */
const MIND = { attack: { jp: '攻撃型', ag: 1, mg: .42, pl: .5 }, balance: { jp: 'バランス型', ag: .5, mg: .6, pl: .32 }, flee: { jp: '逃走型', ag: .12, mg: .95, pl: .1 }, heavy: { jp: '重量級', ag: .7, mg: .62, pl: .4 }, boss: { jp: 'ボス', ag: .9, mg: .9, pl: .6 } };
/* 19台の割り当て: 攻撃6 バランス5 逃走4 重量3 ボス1 */
const ROSTER = [...Array(6).fill(0).map((_, i) => ['attack', i % 3 === 2 ? 'sports' : i % 3 ? 'pickup' : 'suv']), ...Array(5).fill(0).map((_, i) => ['balance', i % 2 ? 'sports' : 'suv']), ...Array(4).fill(0).map((_, i) => ['flee', i % 2 ? 'suv' : 'sports']), ...Array(3).fill(0).map(() => ['heavy', 'pickup']), ['boss', 'dump']];

class Track {
  constructor(seed) {
    const r = this.r = RNG(seed * 7919 + 3), ST = this.ST = 2, n = this.n = LEN / ST + 60, ph = r() * .5; this.N0 = 20; /* スタートより手前の分 */
    const X = this.X = new Float64Array(n), Z = this.Z = new Float64Array(n), H = this.H = new Float64Array(n), K = this.K = new Float64Array(n), W = this.W = new Float32Array(n), WL = this.WL = new Float32Array(n), WR = this.WR = new Float32Array(n), Y = this.Y = new Float64Array(n);
    let u = ph; for (let i = 0; i < n; i++) {
      const s = (i - this.N0) * ST, t = k => ss(k - 30, k + 30, s), a = lerp(lerp(lerp(lerp(.34, 1.02, t(345)), .78, t(840)), .6, t(1290)), .1, ss(1600, 1700, s)), la = lerp(lerp(lerp(270, 236, t(345)), 222, t(840)), 210, t(1290)); u += ST / la * 2 * PI;
      H[i] = a * Math.sin(u) * ss(20, 110, s); const w = k => ss(k - 14, k + 14, s); W[i] = lerp(lerp(lerp(lerp(12, 9, w(330)), 7, w(820)), 6, w(1290)), 5, w(1690));
      WL[i] = 1 - ss(806, 826, s); WR[i] = ss(786, 806, s) * (1 - ss(1276, 1300, s)); /* 820m付近は両側が岩の切り通し */
      Y[i] = s * .058 + 3.2 * Math.sin(s / 62) * ss(60, 200, s) * ss(1720, 1600, s) + ss(1240, 1700, s) * 16;
    }
    for (let i = 1; i < n; i++) { K[i] = (H[i] - H[i - 1]) / ST; const m = (H[i] + H[i - 1]) / 2; X[i] = X[i - 1] + Math.sin(m) * ST; Z[i] = Z[i - 1] - Math.cos(m) * ST; }
    const q = this.at(LEN, {}); this.C = { x: q.X + Math.sin(q.h) * (AR.R[0] - 1), z: q.Z - Math.cos(q.h) * (AR.R[0] - 1), y: q.y, h: q.h }; this.L = LEN;
    this.rails = []; for (let s = 24; s < 620; s += 6) { const on = s < 330 ? (s % 96) < 54 : (s % 120) < 30; if (on) this.rails.push({ s, on: 1 }); } this.railAt = new Map(this.rails.map(q => [Math.floor(q.s / 6), q]));
    this.cut = 0; this.tile = new Int8Array(AR.N * 3); this.tT = new Float32Array(AR.N * 3);
  }
  at(s, o) { const f = clamp(s / this.ST + this.N0, 0, this.n - 1.001), i = f | 0, k = f - i; o.X = lerp(this.X[i], this.X[i + 1], k); o.Z = lerp(this.Z[i], this.Z[i + 1], k); o.h = lerp(this.H[i], this.H[i + 1], k); o.k = lerp(this.K[i], this.K[i + 1], k); o.w = lerp(this.W[i], this.W[i + 1], k); o.wl = lerp(this.WL[i], this.WL[i + 1], k); o.wr = lerp(this.WR[i], this.WR[i + 1], k); o.y = lerp(this.Y[i], this.Y[i + 1], k); o.i = i; return o; }
  /* 世界座標 → 道のりs と横位置x。h は前回の道のり */
  proj(x, z, h) { let s = h; for (let k = 0; k < 4; k++) { const o = this.at(s, T0), d = (x - o.X) * Math.sin(o.h) - (z - o.Z) * Math.cos(o.h), c = (x - o.X) * Math.cos(o.h) + (z - o.Z) * Math.sin(o.h), e = d / Math.max(.35, 1 - c * o.k); s += clamp(e, -12, 12); if (Math.abs(e) < .05) break; } const o = this.at(s, T0); PR.s = s; PR.x = (x - o.X) * Math.cos(o.h) + (z - o.Z) * Math.sin(o.h); return PR; }
  /* 道の端からの距離 d に対する高さ。岩壁か崖か */
  side(d, wall, s) { const lip = d < .7 ? -d * .32 : -.22 - (d - .7) * 5.2 + 3 * Math.sin(s * .21 + d * .9) * ss(1.5, 9, d); if (wall < .01) return lip; const up = d < .5 ? d * .25 : .12 + (d - .5) * 4; return wall > .99 ? up : lerp(lip, up, ss(.35, .75, wall)); }
  tileOf(x, z) { const dx = x - this.C.x, dz = z - this.C.z, r = Math.hypot(dx, dz); if (r > AR.R[0]) return -2; if (r < AR.R[3]) return -1; let a = (Math.atan2(dz, dx) + 2 * PI) % (2 * PI); return (r > AR.R[1] ? 0 : r > AR.R[2] ? 1 : 2) * AR.N + Math.min(AR.N - 1, Math.floor(a / (2 * PI) * AR.N)); }
  arena(x, z) { const r = Math.hypot(x - this.C.x, z - this.C.z); if (r > AR.R[0]) return this.C.y - .22 - (r - AR.R[0]) * 5.2; const t = this.tileOf(x, z); return t >= 0 && this.tile[t] === 2 ? this.C.y - 2 - (r - AR.R[1 + (t / AR.N | 0)]) * 5.2 : this.C.y; }
  /* 地面の高さ */
  gy(x, z, hint) { const p = this.proj(x, z, hint), o = T0, s = p.s, ax = Math.abs(p.x), hw = o.w / 2; let y = ax <= hw ? o.y : o.y + this.side(ax - hw, p.x > 0 ? o.wr : o.wl, s); if (this.cut && s > LEN - this.cut) y = -999; if (s > LEN - 40) { if (s > LEN + 1) y = -999; y = Math.max(y, this.arena(x, z)); } G.s = s; G.x = p.x; G.w = o.w; return y; }
  ground(x, z, hint) { const y = this.gy(x, z, hint), s = G.s, px = G.x, w = G.w, e = .12, a = this.gy(x + e, z, hint), b = this.gy(x, z + e, hint), nx = clamp((y - a) / e, -9, 9), nz = clamp((y - b) / e, -9, 9), l = Math.hypot(nx, 1, nz); G.y = y; G.nx = nx / l; G.ny = 1 / l; G.nz = nz / l; G.s = s; G.x = px; G.w = w; return G; }
  area(s) { let k = 0; for (let i = 0; i < 5; i++) if (s >= AREAS[i].a) k = i; return k; }
}
const T0 = {}, PR = {}, G = {};

/* ---------- 剛体の車 ---------- */
let CID = 0;
class Car {
  constructor(type, s, x, tr, o = {}) {
    const T = this.T = TYPES[type]; this.type = type; this.id = CID++; this.mk = o.mk || 1; const m = this.m = T.m * this.mk; this.im = 1 / m; this.hx = T.W / 2; this.hz = T.L / 2; this.pw = T.pw / 75; this.st = T.st / 80;
    const a = T.W ** 2, b = T.H ** 2, c = T.L ** 2; this.iI = [12 / (m * (b + c) * 1.1), 12 / (m * (a + c)), 12 / (m * (a + b) * 1.35)]; this.R = new Float64Array(9); this.mind = null; this.w = []; for (const z of [-1, 1]) for (const k of [-1, 1]) this.w.push({ x: k * T.tw, z: z * T.wb, c: 0, on: 0, sp: 0, v: 0, sl: 0, y: 0 });
    this.pts = []; const y0 = T.cl - T.cg, y1 = T.H - T.cg; for (const X of [-1, 1]) for (const Z of [-1, 1]) this.pts.push([X * this.hx, y0, Z * this.hz], [X * this.hx * .78, y1, Z * this.hz * (Z < 0 ? .25 : .75)]); for (const q of [[-1, 0], [1, 0], [0, -.5], [0, .5], [-1, .5], [1, .5], [-1, -.5], [1, -.5]]) this.pts.push([q[0] * this.hx * .98, y0, q[1] * this.hz]);
    this.put(tr, s, x); this.alive = 1; this.reset_();
  }
  reset_() { this.dent = [0, 0, 0, 0]; this.dmg = 0; this.grip = 1; this.tag = null; this.in = 0; this.br = 0; this.fallT = 0; this.spin = 0; this.dr = 0; this.da = 0; this.rl = 0; this.sg = 0; this.q_ = 0; this.roll = 0; this.flip = 0; this.hitT = -9; this.edge = 9; this.ix = 0; this.air = 0; this.gone = 0; }
  put(tr, s, x, v = 0) { const o = tr.at(s, {}); this.s = s; this.x = x; this.p = [o.X + Math.cos(o.h) * x, o.y + this.T.cg + .02, o.Z + Math.sin(o.h) * x]; const h = -o.h / 2; this.q = [0, Math.sin(h), 0, Math.cos(h)]; this.v = [Math.sin(o.h) * v, 0, -Math.cos(o.h) * v]; this.o = [0, 0, 0]; this.mat(); this.h = o.h; }
  mat() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); }
  pt(l, o) { const R = this.R, p = this.p; o[0] = p[0] + R[0] * l[0] + R[1] * l[1] + R[2] * l[2]; o[1] = p[1] + R[3] * l[0] + R[4] * l[1] + R[5] * l[2]; o[2] = p[2] + R[6] * l[0] + R[7] * l[1] + R[8] * l[2]; return o; }
  vel(P, o) { const a = P[0] - this.p[0], b = P[1] - this.p[1], c = P[2] - this.p[2], w = this.o, v = this.v; o[0] = v[0] + w[1] * c - w[2] * b; o[1] = v[1] + w[2] * a - w[0] * c; o[2] = v[2] + w[0] * b - w[1] * a; return o; }
  iw(x, y, z, o) { const R = this.R, I = this.iI, a = (R[0] * x + R[3] * y + R[6] * z) * I[0], b = (R[1] * x + R[4] * y + R[7] * z) * I[1], c = (R[2] * x + R[5] * y + R[8] * z) * I[2]; o[0] = R[0] * a + R[1] * b + R[2] * c; o[1] = R[3] * a + R[4] * b + R[5] * c; o[2] = R[6] * a + R[7] * b + R[8] * c; return o; }
  imp(jx, jy, jz, P) { const a = P[0] - this.p[0], b = P[1] - this.p[1], c = P[2] - this.p[2], m = this.im, v = this.v; v[0] += jx * m; v[1] += jy * m; v[2] += jz * m; const t = this.iw(b * jz - c * jy, c * jx - a * jz, a * jy - b * jx, TQ); this.o[0] += t[0]; this.o[1] += t[1]; this.o[2] += t[2]; }
  /* 点Pを方向nに押した時の動きやすさ */
  k(nx, ny, nz, P) { const a = P[0] - this.p[0], b = P[1] - this.p[1], c = P[2] - this.p[2], x = b * nz - c * ny, y = c * nx - a * nz, z = a * ny - b * nx, t = this.iw(x, y, z, TQ); return this.im + t[0] * x + t[1] * y + t[2] * z; }
  get up() { return this.R[4]; }
  get kmh() { return Math.hypot(this.v[0], this.v[2]) * 3.6; }
}
const TQ = [0, 0, 0], PA = [0, 0, 0], PB = [0, 0, 0], VA = [0, 0, 0], VB = [0, 0, 0];

class Game {
  constructor(seed = 1, type = 'suv') { this.seed = seed; this.ptype = type; this.reset(); }
  reset() {
    CID = 0; const r = this.r = RNG(this.seed * 31 + 7), tr = this.tr = new Track(7); /* 地形はBlenderで作り込んだ1本の山道。相手の並びと動きは毎回変わる */ this.t = 0; this.ev = []; this.over = null; this.kills = 0; this.score = 0; this.chain = 0; this.chainB = 0; this.chT = -9; this.ch2 = 0; this.rocks = []; this.rkS = 640; this.area = 0; this.arT = 0; this.crT = 0; this.alive = 20; this.order = []; this.hits = 0; this.slowT = 0; this.final = 0;
    this.cars = []; const p = this.p = new Car(this.ptype, 14, 0, tr); p.me = 1; this.cars.push(p);
    /* スタートの並び: 自車のまわりに散らす。すぐ横に1台、体当たりの相手がいる */
    const R = ROSTER.map((q, i) => [q, r()]).sort((a, b) => a[1] - b[1]).map(q => q[0]), bi = R.findIndex(q => q[0] === 'boss'); R.push(...R.splice(bi, 1)); const fi = R.findIndex(q => q[1] === 'sports'); [R[0], R[fi]] = [R[fi], R[0]];
    const slot = [[1.5, 3.3]]; for (let j = 0; j < 7; j++) for (const x of [-3.9, 0, 3.9]) { const s = 14 + (j - 2) * 8.5; if (j === 2 && x >= 0) continue; slot.push([s - 14 + (x ? 2 : 0), x]); } R.forEach((q, i) => { const c = new Car(q[1], 14 + (i === 18 ? 54 : slot[i][0]), i === 18 ? -1 : slot[i][1] * .95, tr, { mk: q[0] === 'heavy' ? 1.35 : 1 }); c.mind = q[0]; const M = MIND[q[0]]; c.ai = { ag: M.ag * (.8 + r() * .4), mg: M.mg, t: r() * .3, tx: c.x, st: 0, sT: 0, slot: q[0] === 'boss' ? 46 : slot[i][0] * (.6 + r() * .5), home: clamp(slot[i][1] / 4, -1, 1), cd: 3 + r() * 5, tg: null }; c.boss = q[0] === 'boss'; c.nm = i + 2; this.cars.push(c); }); for (const c of this.cars) { const a = tr.at(c.s, {}); c.v = [Math.sin(a.h) * 19, 0, -Math.cos(a.h) * 19]; }
  }
  emit(k, o) { this.ev.push({ k, ...o }); }
  /* 進み具合に対して残っていてほしい台数。多すぎればAI同士が激しくなり、少なすぎれば慎重になる */
  want(s) { return s < 330 ? lerp(20, 16.5, s / 330) : s < 820 ? lerp(16.5, 12, (s - 330) / 490) : s < 1290 ? lerp(12, 8, (s - 820) / 470) : s < 1690 ? lerp(8, 5, (s - 1290) / 400) : this.arT ? lerp(5, 2, clamp(this.arT / 40, 0, 1)) : 5; }
  /* ---------- AI ---------- */
  think(c, dt) {
    const A = c.ai, tr = this.tr, p = this.p, r = this.r, M = MIND[c.mind]; A.t -= dt; A.cd -= dt; A.sT -= dt; if (A.t > 0) return; A.t = .1 + r() * .08;
    const ex = clamp((this.alive - this.want(p.s)) * .22, -.8, 1.6), ag = A.ag * (1 + ex); if (c.ar) return this.thinkA(c, ag); const o = tr.at(c.s + 6, T1), hw = o.w / 2; let mg = clamp(A.mg * clamp(1 - ex * .35, .6, 1.7), .12, hw - c.hx - .15); if (c.boss) mg = Math.min(mg, hw - c.hx - .1); const dr = o.wr < .5, dl = o.wl < .5, hi = hw - c.hx - (dr ? mg : .2), lo = -(hw - c.hx - (dl ? mg : .2)); A.hi = hi; A.lo = lo;
    /* 攻撃中 */
    if (A.st === 1) { const g = A.tg; if (A.sT < 0 || !g || !g.alive || Math.abs(g.s - c.s) > 6.5) { A.st = 0; A.cd = (1.6 + r() * 3) / (.5 + ag); } else { const e = Math.sign(g.x - c.x) || A.dir, risk = .5 * A.ag; A.tx = clamp(g.x + e * 1.2, lo - (dl ? mg * risk : 0), hi + (dr ? mg * risk : 0)); return; } }
    /* 危ない側へ押されている時は内側へ逃げる */
    let tx = A.home * Math.max(0, (hi - lo) / 2 - .2) + (hi + lo) / 2; if (c.mind === 'flee' || this.t - c.hitT < 1.2) { if (dr && !dl) tx = lo + .1; else if (dl && !dr) tx = hi - .1; else tx *= .2; }
    let best = null, bs = 0, hunt = null, hs = 0; for (const q of this.cars) { if (q === c || !q.alive || q.ar) continue; const ds = q.s - c.s, dx = q.x - c.x, ad = Math.abs(ds); if (ad > 26) continue; if (ad < c.hz + q.hz + 1 && ds > 0 && Math.abs(dx) < c.hx + q.hx - .2) tx = c.x + (dx > 0 ? -1 : 1) * 1.6;
      const ed = dx > 0 ? dr ? hw - q.x : 99 : dl ? hw + q.x : 99; /* 相手から崖までの距離 */ let w = ed < 90 ? 2.2 - ed * .25 : 0; if (w <= 0) continue; if (q.me) { w *= .6 + M.pl * 1.6; if (this.t < 7 || this.atk() >= 1 + (this.area > 1)) w = 0; } else w *= 1 + ex * .5; if (q.T.m * q.mk > c.m * 1.6) w *= .4;
      if (ad < 4 && Math.abs(dx) < 5.2) { if (w > bs) { bs = w; best = q; } } else if (ad < 24 && w * (1 - ad / 40) > hs) { hs = w; hunt = q; } }
    A.hunt = null; if (A.cd < 0) { if (best && r() < .22 + ag * .4) { A.st = 1; A.tg = best; A.sT = .9 + r() * .7; A.dir = Math.sign(best.x - c.x) || 1; if (best.me) this.emit('aim', { c, side: -A.dir }); } else if (hunt && r() < ag * .5) { A.hunt = hunt; const e = dr && !dl ? -1 : dl && !dr ? 1 : hunt.x > 0 ? -1 : 1; tx = clamp(hunt.x + e * (c.hx + hunt.hx + .5), lo, hi); } }
    A.tx = clamp(tx, lo, hi);
  }
  atk() { let n = 0; for (const c of this.cars) if (c.alive && c.ai && c.ai.st === 1 && c.ai.tg === this.p) n++; return n; }
  /* 山頂: 相手を内側から外へ押し出す。足元がなくなる方向は避ける */
  thinkA(c, ag) {
    const A = c.ai, tr = this.tr, C = tr.C, r = this.r, v = Math.max(3, Math.hypot(c.v[0], c.v[2])), f = c.fw(), look = (a, d) => { const X = c.p[0] + Math.sin(c.h + a) * d, Z = c.p[2] - Math.cos(c.h + a) * d, t = tr.tileOf(X, Z); return t === -1 ? 1 : t === -2 ? 0 : tr.tile[t] ? 0 : 1; };
    const d = 3.4 + v * (.62 + c.ai.mg * .2); let bad = !look(0, d) || !look(0, c.hz + 2); const ca = Math.atan2(C.x - c.p[0], -(C.z - c.p[2])), an = a => Math.atan2(Math.sin(a - c.h), Math.cos(a - c.h));
    if (bad || tr.tile[Math.max(0, tr.tileOf(c.p[0], c.p[2]))] === 1 && tr.tileOf(c.p[0], c.p[2]) >= 0) { A.in = clamp(an(ca) * 2.2, -1, 1) || 1; if (Math.abs(an(ca)) > 2.6) A.in = 1; A.brk = v > 5.5 ? 1 : 0; return; } A.brk = 0;
    if (!A.tg || !A.tg.alive || !A.tg.ar || A.sT < 0) { A.sT = 2.5 + r() * 3; let b = null, bs = -9; for (const q of this.cars) { if (q === c || !q.alive || !q.ar) continue; const R = Math.hypot(q.p[0] - C.x, q.p[2] - C.z), D = Math.hypot(q.p[0] - c.p[0], q.p[2] - c.p[2]); let w = R * .12 - D * .06 + r() * 1.5 + (q.me ? MIND[c.mind].pl : 0); if (w > bs) { bs = w; b = q; } } A.tg = b; }
    const g = A.tg; if (!g || !this.arT || c.mind === 'flee' && this.alive > 3 && r() < .6) { A.in = clamp(an(ca + 1.25) * 1.5, -1, 1); return; }
    const gx = g.p[0] - C.x, gz = g.p[2] - C.z, gr = Math.hypot(gx, gz) || 1, D = Math.hypot(g.p[0] - c.p[0], g.p[2] - c.p[2]), k = clamp(D - 4, 0, 4) * .8, X = g.p[0] - gx / gr * k + g.v[0] * .25, Z = g.p[2] - gz / gr * k + g.v[2] * .25; A.in = clamp(an(Math.atan2(X - c.p[0], -(Z - c.p[2]))) * 2, -1, 1);
  }
  /* ---------- 操作 → 力 ---------- */
  drive(c, dt) {
    const tr = this.tr, T = c.T, p = this.p, o = tr.at(c.s + 2 + Math.hypot(c.v[0], c.v[2]) * .22, T1), k = Math.max(Math.abs(o.k), Math.abs(tr.at(c.s + Math.hypot(c.v[0], c.v[2]) * (c.me ? .6 : .9), T2).k)), ar = c.ar; let vt, inp = c.in, br = c.br;
    const sp = .5 + T.sp / 150; /* 75で1.0 */ vt = Math.min((c.me ? c.gas === 1 ? 41 : 36 : 34) * lerp(1, sp, .45), Math.sqrt(LAT * (c.me ? 1.22 : ALAT) / Math.max(k, .004)) * lerp(1, .6 + T.hd / 200, .4)); if (!ar && c.s > 1700) vt = Math.min(vt, lerp(34, 15, ss(1700, 1815, c.s))); /* 山頂の手前は自然に減速 */
    if (c.ai) { const A = c.ai; if (ar) { inp = A.in || 0; br = A.brk || 0; } else { const L = clamp((A.tx - c.x) * (A.st === 1 ? 1.1 : .55) - c.vx * (A.st === 1 ? .05 : .16), -1, 1); inp = L; br = 0; const g = A.hunt ? A.hunt.s + .5 - c.s : A.st === 1 && A.tg ? A.tg.s - c.s : p.s + A.slot * (this.area > 2 ? .6 : 1) - c.s; let m = 1 + clamp(g * .035, -.42, A.hunt || A.st === 1 ? .3 : .5); if (!p.alive) m = 1; if (g > 30 && !c.boss) m = 1.9; if (c.s > LEN - 90 && g < 0) m = Math.max(m, .95); vt = Math.max(4, vt * m); if (Math.abs(c.x) > o.w / 2 - c.hx + .25 && (c.x > 0 ? o.wr : o.wl) < .5) vt *= .8; } }
    if (ar) vt = (10 + T.sp * .03) * (c.me ? 1 : .86) * (Math.abs(inp) > .5 ? .88 : 1); if (c.me && c.gas !== 2) vt = c.gas ? vt * (ar ? 1.15 : 1) : Math.min(vt, ar ? 3.5 : 14); if (br) vt = c.me ? 0 : ar ? 2.5 : 5; if (this.t < .5) inp *= this.t * 2; c.vt = vt; c.inp = inp;
    const f = c.fw(), v = c.v[0] * f[0] + c.v[2] * f[1], yr = -c.o[1]; /* 右回りが正 */ c.vf = v; let d; if (c.me) this.handle(c, o, dt, v); else if (!ar && c.on > 1) { const q = c.q_ = clamp(inp, -1, 1) * Math.min(Math.max(v, 0) * .35, c.ai.st === 1 ? 6 : 4.6), a = (q - c.vx) * Math.min(1, dt * AIQ * clamp(c.grip, .12, 1)); c.v[0] += Math.cos(o.h) * a; c.v[2] += Math.sin(o.h) * a; }
    if (ar) { const rd = inp * (1.3 + T.hd * .0095) * (1 + .75 * (c.rl || 0)) * clamp(v / 5, -.6, 1); d = Math.atan(2 * T.wb * rd / Math.max(3, Math.abs(v))) + (rd - yr) * .22; } else { const ps = c.me ? Math.atan2(lerp(c.vx, c.q_ || 0, .25), Math.max(v, 9)) + (c.sg || 0) * c.da - o.k * Math.max(v, 0) * .17 /* 先読みの分を戻し、つかんでいる間は進む向きのまま */ : Math.atan2(c.q_ || 0, Math.max(v, 9)) * 1.15, e = Math.atan2(Math.sin(o.h + ps - c.h), Math.cos(o.h + ps - c.h)); /* ぶつけられて向きが乱れても、切った方へすぐ立て直す */ c.ye = e; if (c.on > 1) { const g = clamp(c.grip, .25, 1), R = c.me ? 1 : .45; c.o[1] += (-clamp(e * 6, -3.4, 3.4) - v * o.k - c.o[1]) * Math.min(1, dt * 8 * g * R); } d = Math.atan(2 * T.wb * o.k) + e * (c.dr ? 2.6 : 1.9) - (yr - v * o.k) * (c.dr ? .22 : .16); }
    c.sa = (c.sa || 0) + (clamp(d, -.55, .55) - (c.sa || 0)) * Math.min(1, dt * 16); c.ac = clamp((vt - v) * (br ? 3.2 : 2), br ? -15 + 7 * (c.rl || 0) : ar && c.me ? -12 : c.me && c.gas === 0 ? -4.5 : -8, (c.me ? 11 * (1 - .6 * c.rl) : 10) * (v > 26 ? .75 : 1)); c.bk = c.ac < -1.5 ? 1 : 0;
  }
  /* 自車のハンドル。rl = 後輪がグリップを失った割合(0〜1)
     ブレーキ+ハンドル: 重さが前へ移り、軽くなった後輪が外へ流れる
     アクセル: 重さが後ろへ戻り、後輪が路面をつかんで姿勢が戻る。アクセルだけでは滑らない
     どちらも離す: 滑りがゆっくり収まる */
  handle(c, o, dt, v) {
    const T = c.T, s = c.inp0 = c.in, sp = Math.hypot(c.v[0], c.v[2]), on = c.on > 1, lo = c.ar ? 4 : 8; if (!c.alive) { c.dr = 0; c.rl = 0; c.q_ = c.vx; return; }
    if (!on) { c.q_ = c.vx; return; }
    const turn = Math.abs(s) > .22 && (!c.sg || s * c.sg > 0), go = c.br && turn && sp > lo && (c.rl > .1 || sp > lo * 1.5);
    if (go) { if (!c.sg) c.sg = Math.sign(s); c.rl += (1 - c.rl) * Math.min(1, dt * 4.5); } else c.rl = Math.max(0, c.rl - dt * (c.gas && !c.br ? 2.6 : s * c.sg < -.15 || sp < lo ? 3.2 : .9));
    if (c.rl < .02) { c.rl = 0; c.sg = 0; } const was = c.dr; c.dr = c.rl > .22 ? c.sg : 0; if (c.dr && !was) this.emit('drift', {});
    c.da += (c.rl * (.42 + .5 * Math.abs(s)) - c.da) * Math.min(1, dt * 9); if (c.ar) { if (c.rl) c.grip = Math.min(c.grip, 1 - .28 * c.rl); return; }
    const g = clamp(c.grip, .25, 1), q = c.q_ = s * Math.min(v * .42, 5.2 + T.hd * .045), a = (q - c.vx) * Math.min(1, dt * (5.5 + T.hd * .05) * (Math.abs(s) < .1 ? 1.5 : 1) * g * (1 - .6 * c.rl));
    /* 速すぎるカーブでは前輪が負けて外へふくらむ */ const ex = Math.max(0, v * v * Math.abs(o.k) - LAT * .95) * Math.sign(o.k) * .4 * dt * (1 - c.rl); c.v[0] += Math.cos(o.h) * (a - ex); c.v[2] += Math.sin(o.h) * (a - ex);
  }
  /* ---------- 1/120秒の剛体ステップ ---------- */
  body(c, dt) {
    const tr = this.tr, T = c.T, R = c.R, v = c.v, w = c.o; v[1] -= G0 * dt; const up = R[4]; let on = 0, rough = 0;
    if (c.alive || c.p[1] > tr.at(c.s, T1).y - 3) if (up > .25) { const rest = T.cg + .13, kk = c.m * G0 / 4 / .13, cc = 2 * Math.sqrt(kk * c.m / 4) * .5, grip = (c.alive ? c.grip : .3) * MU, dr = c.ar ? 1 : c.rl > .05 ? 1 - .7 * c.rl : c.me && Math.abs(c.ye || 0) > .22 ? .25 : 1;
      for (let i = 0; i < 4; i++) { const q = c.w[i], P = c.pt([q.x, 0, q.z], PA), g = tr.ground(P[0], P[2], c.s), gap = (P[1] - g.y) / Math.max(.5, up), cm = rest - gap; q.sl = 0; q.y = clamp(gap, 0, rest + .1); if (cm <= 0 || g.ny < .55) { q.on = 0; q.c = 0; q.v += (c.vf - q.v) * dt * 2; continue; } q.on = 1; on++; const V = c.vel(P, VA), N = clamp(kk * Math.min(cm, .34) + (cm > .26 ? kk * 4 * (cm - .26) : 0) - cc * V[1], 0, c.m * 22); q.c = cm;
        /* タイヤ */ const sa = i < 2 ? c.sa : 0, f = c.fw(), ca = Math.cos(sa), sn = Math.sin(sa), fx = f[0] * ca - f[1] * sn, fz = f[1] * ca + f[0] * sn, rx = -fz, rz = fx, vl = V[0] * rx + V[2] * rz, vf = V[0] * fx + V[2] * fz; let Fl = -vl * c.m / 4 / dt * .16 * dr, Ff = c.ac * c.m / 4; const mx = grip * N, l = Math.hypot(Fl, Ff); if (c.rl > .1) q.sl = i > 1 ? c.rl : c.rl * .25; if (l > mx) { const k = mx / l; Fl *= k; Ff *= k; q.sl = Math.max(q.sl, clamp((l / mx - 1) * .5, 0, 1)); } if (c.me && c.alive && c.grip > .8 && !(c.rl > .1)) q.sl *= c.br ? .3 : .12; /* つかんでいる間は煙も音も出さない */ q.v = vf; const ax = (rx * Fl + fx * Ff) * dt, az = (rz * Fl + fz * Ff) * dt; PB[0] = P[0]; PB[1] = c.p[1] - T.cg * .42; PB[2] = P[2]; c.imp(0, N * dt, 0, P); c.imp(ax, 0, az, PB); rough = Math.max(rough, q.sl * Math.min(1, Math.abs(vl) * .5)); } }
    c.on = on; c.skid = rough; c.air = on ? 0 : c.air + dt;
    /* 車体の角と腹が地面・岩壁に当たる */
    let hit = 0; const low = c.p[1] - 260; for (const l of c.pts) { const P = c.pt(l, PA); const y = tr.gy(P[0], P[2], c.s); if (y - P[1] < 0 || y < -900) continue; const g = tr.ground(P[0], P[2], c.s), pen = Math.min((g.y - P[1]) * g.ny, .5); if (pen <= 0) continue; const V = c.vel(P, VA), vn = V[0] * g.nx + V[1] * g.ny + V[2] * g.nz, wall = g.ny < .5; if (vn < 0) { const e = c.alive ? .05 : .32, J = -(1 + e) * vn / c.k(g.nx, g.ny, g.nz, P), tx = V[0] - vn * g.nx, ty = V[1] - vn * g.ny, tz = V[2] - vn * g.nz, tl = Math.hypot(tx, ty, tz) || 1, mf = Math.min(J * (c.alive ? wall ? .12 : .35 : .5), tl / c.k(tx / tl, ty / tl, tz / tl, P) * .6); c.imp(g.nx * J - tx / tl * mf, g.ny * J - ty / tl * mf, g.nz * J - tz / tl * mf, P); if (-vn > 1.1) hit = Math.max(hit, -vn); if (wall && c.alive) c.scr = .12; } const k = pen * .22; c.p[0] += g.nx * k; c.p[1] += g.ny * k; c.p[2] += g.nz * k; }
    if (hit > 2.2 && this.t - (c.gh || -9) > .18) { c.gh = this.t; this.emit('rockhit', { c, f: clamp(hit / 14, .1, 1) }); c.dmg = Math.min(1, c.dmg + hit * .012); const i = Math.floor(this.r() * 4); c.dent[i] = Math.min(1, c.dent[i] + hit * .02); }
    c.scr = Math.max(0, (c.scr || 0) - dt);
    /* 道の上でひっくり返ったら起き上がる */ if (c.alive && up < .6) { c.flip += dt; if (c.flip > .7) { const ax = R[1], az = R[7]; const s = 2.6; w[0] += (-az * s * 1 - w[0]) * dt * 5; w[2] += (ax * s - w[2]) * dt * 5; if (Math.abs(ax) + Math.abs(az) < .1) w[2] += dt * 6; v[1] += dt * 4; } } else c.flip = 0;
    const da = c.alive ? on ? .6 : .05 : .02; for (let i = 0; i < 3; i += 2) w[i] *= 1 - da * dt * (c.alive && on > 1 ? 3 : 1); w[1] *= 1 - dt * da; const wl = Math.hypot(...w), wm = c.alive ? 7 : 9; if (wl > wm) for (let i = 0; i < 3; i++) w[i] *= wm / wl;
    for (let i = 0; i < 3; i++) c.p[i] += v[i] * dt; const q = c.q, [x, y, z, s] = q, h = dt / 2; q[0] += h * (w[0] * s + w[1] * z - w[2] * y); q[1] += h * (w[1] * s + w[2] * x - w[0] * z); q[2] += h * (w[2] * s + w[0] * y - w[1] * x); q[3] += h * (-w[0] * x - w[1] * y - w[2] * z); const n = 1 / Math.hypot(q[0], q[1], q[2], q[3]); q[0] *= n; q[1] *= n; q[2] *= n; q[3] *= n; c.mat(); if (!c.alive) c.spin += wl * dt;
  }
  rail(c) { const tr = this.tr; if (c.s > 660 || !c.alive) return; for (const Z of [-1, 1]) { const P = c.pt([c.hx, 0, Z * c.hz * .9], PA), g = tr.proj(P[0], P[2], c.s), q = tr.railAt.get(Math.floor(g.s / 6)); if (!q || !q.on) continue; const o = T0, e = g.x - (o.w / 2 + .05); if (e < 0 || e > 1.3) continue; const nx = -Math.cos(o.h), nz = -Math.sin(o.h), V = c.vel(P, VA), vn = V[0] * nx + V[2] * nz; if (vn >= 0) continue; if (-vn * Math.sqrt(c.m / 2000) > (c.me ? 3.9 : 3.3)) { q.on = 0; this.emit('rail', { s: q.s, c, v: -vn }); c.v[0] += nx * .9; c.v[2] += nz * .9; continue; } const J = -vn * 1.15 / c.k(nx, 0, nz, P); c.imp(nx * J, 0, nz * J, P); c.p[0] += nx * e * .5; c.p[2] += nz * e * .5; c.scr = .12; } }
  /* ---------- 車どうし: 上から見た長方形の重なりで判定し、3Dの力積で返す ---------- */
  pair(a, b, dt) {
    const dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2], rr = a.hz + b.hz; if (dx * dx + dz * dz > (rr + 1) ** 2 || Math.abs(b.p[1] - a.p[1]) > (a.T.H + b.T.H) * .55) return; const fa = a.fw(), fb = b.fw(), ax = [[fa[0], fa[1]], [-fa[1], fa[0]], [fb[0], fb[1]], [-fb[1], fb[0]]]; let best = 1e9, nx = 0, nz = 0, ai = 0;
    for (let i = 0; i < 4; i++) { const u = ax[i], e = (f, c) => Math.abs(f[0] * u[0] + f[1] * u[1]) * c.hz + Math.abs(-f[1] * u[0] + f[0] * u[1]) * c.hx, d = dx * u[0] + dz * u[1], ov = e(fa, a) + e(fb, b) - Math.abs(d); if (ov <= 0) return; if (ov < best - .01) { best = ov; const s = d < 0 ? -1 : 1; nx = u[0] * s; nz = u[1] * s; ai = i; } }
    /* 接触点: 互いの内側に入った角の平均 */ let X = 0, Z = 0, n = 0; const inn = (c, f, x, z) => { const u = x - c.p[0], w = z - c.p[2]; return Math.abs(u * f[0] + w * f[1]) < c.hz + .02 && Math.abs(-u * f[1] + w * f[0]) < c.hx + .02; }; for (const [c, f, o, g] of [[a, fa, b, fb], [b, fb, a, fa]]) for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = c.p[0] + f[0] * c.hz * i - f[1] * c.hx * j, z = c.p[2] + f[1] * c.hz * i + f[0] * c.hx * j; if (inn(o, g, x, z)) { X += x; Z += z; n++; } } if (n) { X /= n; Z /= n; } else { X = (a.p[0] + b.p[0]) / 2; Z = (a.p[2] + b.p[2]) / 2; }
    const P = [X, Math.min(a.p[1], b.p[1]) - .05, Z], V1 = a.vel(P, VA), V2 = b.vel(P, VB), rx = V2[0] - V1[0], rz = V2[2] - V1[2], vn = rx * nx + rz * nz, M = a.im + b.im, pc = Math.max(0, best - .02) * .35; a.p[0] -= nx * pc * a.im / M; a.p[2] -= nz * pc * a.im / M; b.p[0] += nx * pc * b.im / M; b.p[2] += nz * pc * b.im / M;
    const sd = Math.abs(nx * -fa[1] + nz * fa[0]) > .7 ? 1 : 0, key = a.id * 32 + b.id; if (vn < 0) { const J = -(1.22) * vn / (a.k(nx, 0, nz, P) + b.k(nx, 0, nz, P)), tx = rx - vn * nx, tz = rz - vn * nz, tl = Math.hypot(tx, tz) || 1, F = Math.min(J * .28, tl / M * .3); a.imp(-nx * J + tx / tl * F, 0, -nz * J + tz / tl * F, P); b.imp(nx * J - tx / tl * F, 0, nz * J - tz / tl * F, P); }
    /* 体当たり: 横から押した側のパワーと、押された側の安定性で効き目が変わる。押された車はタイヤが滑る */
    const ls = (c, d) => { const r = c.inp || 0, f = c === a ? fa : fb; return r * (d[0] * -f[1] + d[1] * f[0]); }, pa = ls(a, [nx, nz]), pb = ls(b, [-nx, -nz]), vr = -vn, T = this.t, last = this.cm.get(key) ?? -9, fresh = T - last > .35; this.cm.set(key, T);
    for (const [c, d, p, s] of [[a, b, pa, 1], [b, a, pb, -1]]) { if (p < .25 || !sd) continue; const pw = c.pw * Math.sqrt(c.mk) / d.st * (d.me ? HURT : 1) * (d.boss ? .6 : 1) * (c.me ? 1.25 * (1 + .35 * c.rl) : 1); if (fresh && vr > .35) { const dv = clamp((.9 + vr * .62) * pw, 0, 5.4); d.v[0] += nx * s * dv; d.v[2] += nz * s * dv; c.v[0] -= nx * s * dv * .3 * d.m / (c.m + d.m); c.v[2] -= nz * s * dv * .3 * d.m / (c.m + d.m); d.grip = Math.min(d.grip, clamp(1 - dv * .2, .18, 1) * (d.me ? .8 : .66)); d.hitT = T; } else { const f = 2.6 * pw * p * dt; d.v[0] += nx * s * f; d.v[2] += nz * s * f; d.grip = Math.min(d.grip, d.me ? .55 : .42); } }
    const f = vr > .5 ? vr : 0; if (f) { const loc = (c, x, z) => { const u = x - c.p[0], w = z - c.p[2], g = c.fw(); const l = (u * g[0] + w * g[1]) / c.hz, r = (-u * g[1] + w * g[0]) / c.hx; return Math.abs(l) > Math.abs(r) ? l > 0 ? 0 : 1 : r < 0 ? 2 : 3; }; for (const c of [a, b]) { const i = loc(c, X, Z); c.dent[i] = Math.min(1, c.dent[i] + f * .05); c.dmg = Math.min(1, c.dmg + f * .018); } }
    if (fresh && vr > .35) { this.emit('hit', { a, b, f: clamp(vr / 7, .08, 1), p: P, me: a.me || b.me ? 1 : 0 }); if (a.me || b.me) this.hits++; }
    /* 接触の履歴: 自車 → 相手 → その先へ伝わる */ const tag = (x, y, p) => { if (x.me) { if (p > .25 || vr > 1.2) y.tag = { t: T, lv: 0 }; } else if (x.tag && x.tag.lv < 2 && T - x.tag.t < 1.6 && (!y.tag || T - y.tag.t > 1.6) && !y.me) y.tag = { t: T, lv: x.tag.lv + 1 }; }; if (vr > .2 || pa > .25 || pb > .25) { tag(a, b, pa); tag(b, a, pb); }
  }
  rock(dt) {
    const p = this.p, tr = this.tr, r = this.r; if (p.alive && !p.ar && p.s > this.rkS && p.s < 1240 && this.rocks.length < 3) { const s = p.s + p.vf * 1.9 + r() * 7 - 1, o = tr.at(s, {}), x = (r() - .5) * (o.w - 2.4); this.rocks.push({ s, x, y: o.y + 30, t: 0, r: .85 + r() * .45, v: [0, 0, 0], st: 0, p: [o.X + Math.cos(o.h) * x, o.y + 38, o.Z + Math.sin(o.h) * x], gy: o.y, a: r() * 6 }); this.emit('rockw', { s, x }); this.rkS = p.s + (p.s < 820 ? 90 : 62) + r() * 30; }
    for (const k of this.rocks) { k.t += dt; if (k.t < .65) continue; k.v[1] -= 24 * dt; for (let i = 0; i < 3; i++) k.p[i] += k.v[i] * dt; const g = tr.ground(k.p[0], k.p[2], k.s); k.s = g.s; if (k.p[1] < g.y + k.r && g.y > -900) { const vn = k.v[0] * g.nx + k.v[1] * g.ny + k.v[2] * g.nz; k.p[1] = Math.max(k.p[1], g.y + k.r * (g.ny > .5 ? 1 : .2)); if (vn < 0) { const e = 1.34; k.v[0] -= e * vn * g.nx; k.v[1] -= e * vn * g.ny; k.v[2] -= e * vn * g.nz; } if (!k.st) { k.st = 1; const o = tr.at(k.s, T1), d = o.wr < .5 ? 1 : -1; k.v[0] += Math.cos(o.h) * d * 4.2; k.v[2] += Math.sin(o.h) * d * 4.2; this.emit('rockl', { p: [...k.p] }); } }
      if (k.st || k.p[1] < k.gy + 3.4) for (const c of this.cars) { if (!c.alive || k.hitc === c) continue; const u = k.p[0] - c.p[0], w = k.p[2] - c.p[2], f = c.fw(), l = u * f[0] + w * f[1], q = -u * f[1] + w * f[0], cl = clamp(l, -c.hz, c.hz), cq = clamp(q, -c.hx, c.hx), e = Math.hypot(l - cl, q - cq); if (e < k.r && Math.abs(k.p[1] - c.p[1]) < k.r + 1) { k.hitc = c; const o = tr.at(c.s, T1), d = o.wr < .5 ? 1 : -1, dv = 2.3 * Math.sqrt(2000 / c.m) * (c.me ? .7 : 1); c.v[0] += Math.cos(o.h) * d * dv; c.v[2] += Math.sin(o.h) * d * dv; c.v[1] += .6; c.o[2] += (this.r() - .5) * 2; c.grip = .35; c.hitT = this.t; c.dmg = Math.min(1, c.dmg + .2); c.dent[Math.floor(this.r() * 4)] = .9; this.emit('hit', { a: c, b: c, f: .8, p: [...k.p], me: c.me, rock: 1 }); k.v[1] = Math.max(k.v[1], 3); } } }
    this.rocks = this.rocks.filter(k => k.p[1] > k.gy - 120 && k.t < 9);
  }
  /* 山頂の足場: 外側から1枚ずつ、予告のあとに崩れ落ちる */
  crumble(dt) {
    const tr = this.tr, p = this.p; if (!this.arT) { if (p.ar && p.s > LEN + 1 && p.alive) { this.arT = 1e-3; this.emit('arena', {}); } return; } this.arT += dt; const t = this.arT; if (t > 5 && tr.cut < 46) { if (!tr.cut) this.emit('cut', {}); tr.cut = Math.min(46, tr.cut + dt * 34); }
    /* 1段目 9-30秒 / 2段目 34-52秒 / 3段目 57-72秒。残り2台になったら早める */ const N = AR.N, q = this.crT = (this.crT || 0) + dt * (this.alive < 3 ? 1.5 : 1), f = (a, b) => q < a ? 0 : Math.min(N, Math.floor((q - a) / (b - a) * N) + 1), want = f(9, 30) + f(34, 52) + f(57, 72); let n = 0; for (let i = 0; i < 3 * N; i++) if (tr.tile[i]) n++; if (n < want) { const k0 = Math.floor(n / N) * N, L = []; for (let i = 0; i < N; i++) if (!tr.tile[k0 + i]) L.push(k0 + i); const i = L[Math.floor(this.r() * L.length)]; tr.tile[i] = 1; tr.tT[i] = t; this.emit('crack', { i }); } for (let i = 0; i < 3 * N; i++) if (tr.tile[i] === 1 && t - tr.tT[i] > 2.4) { tr.tile[i] = 2; this.emit('crumble', { i }); }
  }
  down(c) {
    c.alive = 0; c.fallT = this.t; c.rank = this.alive; this.alive--; c.o[0] += (this.r() - .5) * 1.5; if (c.me) { this.finish('lose'); return; }
    const g = c.tag, by = g && this.t - g.t < 4.5 && !this.over; if (by) { this.kills++; this.chain = this.t - this.chT < 2.6 ? this.chain + 1 : 1; this.chT = this.t; this.chainB = Math.max(this.chainB, this.chain); this.slowT = .5; } c.by = by ? 1 : 0; this.emit('fall', { c, by, lv: by ? g.lv : 0, chain: by ? this.chain : 0, left: this.alive });
  }
  finish(why) {
    if (this.over) return; this.over = why; this.endT = this.t; const rank = this.rank = why === 'win' ? 1 : this.p.rank; this.pts = { kill: this.kills * 1000, rank: (20 - rank) * 200, win: why === 'win' ? 5000 : 0 }; this.score = this.pts.kill + this.pts.rank + this.pts.win; this.emit('over', { why });
  }
  title() { return this.over === 'win' ? 'CLIFF KING' : this.p.spin > 4 * PI ? 'FLYING CAR' : this.rank === 2 ? 'あと一歩' : this.chainB >= 5 ? 'DOMINO MASTER' : this.kills >= 5 ? '絶壁ハンター' : this.rank <= 6 ? '崖っぷちの生存者' : this.hits < 3 ? '静かなる落下' : '谷底ダイバー'; }
  /* ---------- 固定60Hz ---------- */
  step(i) {
    const dt = DT, tr = this.tr, p = this.p; this.t += dt; { const st = this.over ? 0 : i.st !== undefined ? i.st : (i.r ? 1 : 0) - (i.l ? 1 : 0); p.in += (st - p.in) * Math.min(1, dt * 14); } /* g: アクセル (なし=自動) */ p.gas = i.g === undefined ? 2 : i.g && !i.b ? 1 : 0; p.br = i.b && !this.over ? 1 : 0; this.cm = this.cm || new Map(); if (this.t < .05) this.cm.clear();
    for (const c of this.cars) { if (c.gone) continue; const R = c.R; c.h = Math.atan2(-R[2], R[8]); const g = tr.proj(c.p[0], c.p[2], c.s); c.s = g.s; c.x = g.x; const o = T0; c.vx = c.v[0] * Math.cos(o.h) + c.v[2] * Math.sin(o.h); c.grip += (1 - c.grip) * Math.min(1, dt * 1.9);
      /* 岩壁や車に挟まって止まったら、道の向きへ自然に抜け出す */ if (c.alive && !c.ar && this.t > 2) { const fv = c.v[0] * Math.sin(o.h) - c.v[2] * Math.cos(o.h); c.stk = fv < 2.2 && !(c.me && (c.br || !c.gas) && c.up > .8) ? (c.stk || 0) + dt : Math.max(0, (c.stk || 0) - dt * 2); if (c.stk > .8 && c.on > 1) { const e = Math.atan2(Math.sin(o.h - c.h), Math.cos(o.h - c.h)); c.o[1] += (-clamp(e * 2.5, -1.8, 1.8) - c.o[1]) * Math.min(1, dt * 12); const a = 15 * dt, b = clamp(-c.x, -1, 1) * 9 * dt; c.v[0] += Math.sin(o.h) * a + Math.cos(o.h) * b; c.v[2] += -Math.cos(o.h) * a + Math.sin(o.h) * b; c.grip = .4; } /* 崖のふちに引っかかったら、そのまま落ちる */ else if (c.stk > 1.6 && Math.abs(c.x) > o.w / 2 - .3) { const k = Math.sign(c.x) * 7 * dt; c.v[0] += Math.cos(o.h) * k; c.v[2] += Math.sin(o.h) * k; c.v[1] += 2 * dt; } } if (c.alive) { const a = Math.hypot(c.p[0] - tr.C.x, c.p[2] - tr.C.z); if (!c.ar && a < AR.R[0] - 2) c.ar = 1; if (c.ai) this.think(c, dt); this.drive(c, dt); if (c.rl && !c.ar && c.on > 1) { const K = tr.at(c.s, T1).k * c.vf * c.vf * dt * .75 * c.rl; c.v[0] += Math.cos(o.h) * K; c.v[2] += Math.sin(o.h) * K; } /* 崖までの距離 */ if (c.ar) { let e = 9; for (let k = 0; k < 8; k++) { const q = k / 8 * 2 * PI; for (let d = 1.5; d < 6; d += .75) { const t = tr.tileOf(c.p[0] + Math.cos(q) * d, c.p[2] + Math.sin(q) * d); if (t === -2 || t >= 0 && tr.tile[t] === 2) { e = Math.min(e, d - 1); break; } } } c.edge = e; c.es = 0; } else { const r = o.wr < .5 ? o.w / 2 - c.x - c.hx : 9, l = o.wl < .5 ? o.w / 2 + c.x - c.hx : 9; c.edge = Math.min(r, l); c.es = r < l ? 1 : -1; } } else c.ac = 0; }
    const h = dt / SUB; for (let k = 0; k < SUB; k++) { const A = this.cars; for (let a = 0; a < A.length; a++) if (A[a].alive) for (let b = a + 1; b < A.length; b++) if (A[b].alive) this.pair(A[a], A[b], h); for (const c of A) if (!c.gone) { this.rail(c); this.body(c, h); } }
    this.rock(dt); this.crumble(dt);
    /* 転落の判定: 自車を先に見る */ for (const c of this.cars) if (c.alive) { const y = c.ar || c.s > LEN + .5 ? tr.C.y : tr.at(c.s, T1).y; if (c.p[1] < y - 1.1) this.down(c); else if (!c.me && p.alive && !c.ar && !this.over) { /* 大きく遅れた車は、見えない後方から戻す */ if (c.s < p.s - 62 || c.p[1] > y + 9) { const s = p.s - 34 - this.r() * 8; if (!this.cars.some(q => q !== c && q.alive && Math.abs(q.s - s) < 7)) { c.put(tr, s, 0, (p.vf || 12) + 4); c.ai.st = 0; } } } }
    for (const c of this.cars) if (!c.alive && !c.gone && this.t - c.fallT > 9) c.gone = 1; const a = tr.area(p.s); if (a > this.area && p.alive) { this.area = a; this.emit('area', { a }); } if (this.alive === 2 && !this.final && p.alive && !this.over) { this.final = 1; this.emit('final', {}); } if (!this.over && this.alive === 1 && p.alive) this.finish('win');
  }
}
Car.prototype.fw = function () { const x = -this.R[2], z = -this.R[8], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
const T1 = {}, T2 = {};
if (typeof module !== 'undefined') module.exports = { Game, Track, TYPES, AREAS, LEN, ROSTER };
