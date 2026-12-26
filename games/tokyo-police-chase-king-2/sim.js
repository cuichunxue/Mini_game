/* 物理・交通AI・暴走車・応援部隊・採点 */
const KMH = 3.6, VMAX = 330 / 3.6, VNOS = 401 / 3.6;
const TYPES = {
  kei: { L: 3.4, W: 1.48, H: 1.65, m: .85, v: [25, 30] }, sedan: { L: 4.7, W: 1.8, H: 1.45, m: 1.45, v: [29, 37] }, suv: { L: 4.75, W: 1.9, H: 1.8, m: 1.9, v: [28, 36] },
  truck: { L: 10.4, W: 2.45, H: 3.5, m: 5, v: [24, 28] }, sports: { L: 4.5, W: 1.88, H: 1.24, m: 1.4, v: [44, 58] }, apex: { L: 4.85, W: 2.05, H: 1.4, m: 1.35, v: [70, 90] },
};
/* 最高330km/h。ブーストで400km/h */
const ACC = [[0, 13], [12, 13], [25, 10.5], [37, 8], [50, 6.2], [62, 4.7], [74, 3.1], [84, 1.5], [91.7, 0]];
const accel = v => { for (let i = 1; i < ACC.length; i++) if (v < ACC[i][0]) { const a = ACC[i - 1], b = ACC[i]; return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0])); } return 0; };
const GEAR = [0, 88, 140, 195, 248, 297, 352, 430], DT = 1 / 120;
/* 暴走車: k 速さ / hp 逃げる力 / acts 得意技 / br 分岐を選ぶ割合 */
const FOE = [
  { n: 'ムササビ', t: '車の間を縫って逃げる', k: 1, hp: 90, acts: ['weave'], br: .6 }, { n: 'ハリネズミ', t: '急ブレーキで追突を誘う', k: .99, hp: 100, acts: ['brake', 'weave'], br: .4 },
  { n: 'イノシシ', t: '横から体当たりしてくる', k: .99, hp: 115, acts: ['ram', 'ram', 'brake'], br: .3 }, { n: 'ハヤブサ', t: '加速で一気に引き離す', k: 1.03, hp: 95, acts: ['nos', 'weave'], br: .6 },
  { n: 'クマ', t: '荷物を落とす暴走トラック', k: .9, hp: 150, acts: ['cargo', 'cargo', 'weave'], br: 0, type: 'truck' }, { n: 'クロヒョウ', t: '高速の王を名乗る。煙幕も使う', k: 1.04, hp: 170, acts: ['smoke', 'nos', 'ram', 'brake', 'weave'], br: .6 },
];
const DIF = [.9, 1, 1.06], DHP = [.75, 1, 1.25], SUP = ['heli', 'spike', 'block'];

class Sim {
  constructor(si, seed, dif = 1) { this.si = si; this.st = STAGES[si]; this.seed = seed; this.dif = dif; this.tr = new Track(this.st, seed); this.reset(); }
  reset() {
    const t = this.tr; this.r = RNG(this.seed * 31 + 5); this.t = 0; this.tick = 0; this.ev = [];
    this.p = { s: 0, x: t.laneX(1), v: 0, vx: 0, push: 0, yaw: 0, yo: 0, yv: 0, hp: 100, fuel: .5, nos: false, dr: 0, gear: 1, rpm: 0, slip: 0, st: 0, wall: 0, brake: 0, roll: 0, pitch: 0, a: 0, L: TYPES.apex.L, W: TYPES.apex.W, inv: 0, me: true };
    this.cars = []; this.front = 210; this.slot = 0; this.pi = 0; this.got = new Set();
    this.top = 0; this.bonus = 0; this.combo = 0; this.comboT = 0; this.near = 0; this.over = null; this.hits = 0; this.drT = 0;
    this.caps = 0; this.civ = 0; this.pits = 0; this.rams = 0; this.calls = 0; this.sup = .55; this.six = 0; this.heli = 0; this.strip = null; this.crates = []; this.blk = 0; this.wave = -1; this.wt = 0; this.lost = 0; this.pitc = null; this.tgt = null; this.contact = 0;
    this.foes = this.st.foes.flatMap((w, wi) => w.map((k, i) => { const q = FOE[k], ty = q.type || 'apex', T = TYPES[ty], c = { type: ty, L: T.L, W: T.W, H: T.H, m: ty === 'truck' ? 4 : 1.4, s: -900, x: 0, lane: 2, to: 2, v: 0, a: 0, vx: 0, lt: 0, bl: 0, brake: 0, yaw: 0, yv: 0, col: 1, sd: .5, spun: 0, inv: 0, slow: 0, rival: k + 1, q, wv: wi, wi: i, on: 0, cap: 0, nos: 0, act: null, think: 4 + i * 2, pt: 0, bz: {} }; c.mhp = c.hp = q.hp * 1.3 * DHP[this.dif]; c.v0 = this.st.rv * q.k * DIF[this.dif]; for (const f of t.forks) c.bz[f.i] = this.r() < q.br; return c; }));
    while (this.front < 900) this.spawn();
  }
  get rivals() { return this.foes.filter(c => c.on && !c.cap); }
  /* 次の組を出す。最初の組は後ろから追い抜いていく */
  next() { this.wave++; const p = this.p, w = this.foes.filter(c => c.wv === this.wave); w.forEach((c, i) => { c.on = 1; c.lane = c.to = this.wave ? 1 + i : 2 + i; if (this.tr.fork(p.s + 400) || !this.wave) { } c.s = this.wave ? p.s + 380 + i * 45 : p.s - 34 - i * 24; c.v = this.wave ? c.v0 * .8 : p.v + 34; c.x = this.tr.laneX(c.lane); c.nos = this.wave ? 0 : 1.6; this.cars = this.cars.filter(o => o.rival || Math.abs(o.s - c.s) > 16 || Math.abs(o.x - c.x) > 2.4); this.cars.push(c); }); this.emit('wave', { w, n: this.wave }); }
  emit(k, o) { this.ev.push({ k, ...o }); }
  mk(type, s, lane, v) { const T = TYPES[type], c = { type, L: T.L, W: T.W, H: T.H, m: T.m, s, x: this.tr.laneX(lane), lane, to: lane, v, v0: v, a: 0, vx: 0, lt: 1 + this.r() * 3, bl: 0, brake: 0, yaw: 0, yv: 0, col: 0, sd: this.r(), spun: 0, inv: 0, slow: 0 }; this.cars.push(c); return c; }
  /* 交通の生成: コース位置ごとの乱数なので、同じシードなら同じ配置になる */
  spawn() {
    const st = this.st, tr = this.tr, n = this.slot++, r = RNG(this.seed * 1009 + n * 7717), jam = tr.jams.some(j => this.front > j.a - 60 && this.front < j.b);
    const s = this.front; this.front += st.gap * (jam ? .5 : 1) * (.55 + r() * .9) * (n < 5 ? 1.6 : 1);
    if (s > tr.len + 700) return;
    const q = r(); let type = q < .2 ? 'kei' : q < .56 ? 'sedan' : q < .74 ? 'suv' : q < .89 ? 'truck' : 'sports'; if (st.id === 1 && type === 'truck' && r() < .4) type = 'sedan';
    let lane = Math.floor(r() * st.lanes); if (type === 'truck' && lane === st.lanes - 1) lane--; if (type === 'sports') lane = st.lanes - 1; else if (lane === st.lanes - 1 && r() < .45) lane--;
    const T = TYPES[type], v = lerp(T.v[0], T.v[1], r());
    for (let k = 0; k < st.lanes; k++) { const l = (lane + k) % st.lanes; if (this.cars.every(c => Math.abs(c.s - s) > (c.L + T.L) / 2 + (c.lane === l || c.to === l ? 9 : 0) || c.lane !== l && c.to !== l) && !this.full(s, T.L, l, null)) { const c = this.mk(type, s, l, v); c.v0 = v; c.col = Math.floor(r() * 8); break; } }
    const f = tr.fork(s); if (f && s > f.a + 260 && s < f.b - 420 && r() < (f.k === 'under' ? .66 : .26)) { const ty = r() < .5 ? 'sedan' : r() < .6 ? 'kei' : 'suv', l = -1 - Math.floor(r() * BL), c = this.mk(ty, s + 30, l, 30 + r() * 8); c.v0 = c.v; c.col = Math.floor(r() * 8); }
  }
  /* その位置に車を置くと全車線がふさがるか (本線と分岐路は別々に数える) */
  full(s, L, lane, self, span = 13) { const n = lane < 0 ? BL : this.st.lanes, b = lane < 0 ? BL : 0; let m = 1 << lane + b; for (const c of this.cars) if (c !== self && !c.rival && Math.abs(c.s - s) < (c.L + L) / 2 + span) { if (c.lane < 0 === lane < 0) m |= 1 << c.lane + b; if (c.to < 0 === lane < 0) m |= 1 << c.to + b; } return m === (1 << n) - 1; }
  leader(c, lane) { let b = null, g = 1e9; for (const o of this.cars) if (o !== c && (o.lane === lane || o.to === lane) && o.s > c.s) { const d = o.s - c.s - (o.L + c.L) / 2; if (d < g) { g = d; b = o; } } const p = this.p; if (p.s > c.s && Math.abs(p.x - this.tr.laneX(lane)) < 1.9) { const d = p.s - c.s - (p.L + c.L) / 2; if (d < g) { g = d; b = p; } } return [b, g]; }
  ai(dt) {
    const p = this.p, st = this.st, tr = this.tr;
    this.cars = this.cars.filter(c => c.rival && !c.cap || c.s > p.s - 130 && c.s < tr.len + 1100 && c.s < p.s + 1300 && !(c.lane < 0 && !tr.fork(c.s + 60) && Math.abs(c.s - p.s) > 150));
    for (const c of this.cars) {
      if (c.cap || c.scr) continue; if (c.rival) { this.flee(c, dt); continue; } if (c.pol) { this.police(c, dt); continue; }
      let v0 = c.v0; for (const j of tr.jams) if (c.s > j.a - 40 && c.s < j.b) v0 = Math.min(v0, 21 + c.sd * 4); if (c.slow > 0) { c.slow -= dt; v0 *= .5; } if (c.spun > 0) { c.spun -= dt; v0 = 6; }
      const [ld, g] = this.leader(c, c.to), gg = Math.max(.6, g), dv = ld ? c.v - ld.v : 0, sst = 2.5 + Math.max(0, c.v * 1.05 + c.v * dv / 5.2), a = 1.9 * (1 - (c.v / v0) ** 4 - (ld ? (sst / gg) ** 2 : 0));
      c.a = clamp(a, -8, 2.2); c.brake = c.a < -1 ? 1 : 0;
      if (c.lane < 0 && !tr.fork(c.s) && c.to === c.lane) { c.to = c.lane + 1; c.bl = 1; c.want = null; }
      /* サイレンが近づくと、同じ車線の車の多くが横へよける */
      const hd = c.s - p.s; if (hd > 0 && hd < 190 && p.v > 25 && !c.yl && c.want == null && c.to === c.lane && !c.spun && c.lane === tr.laneOf(p.x, p.s)) { c.yl = 1; if (c.sd < (c.type === 'truck' ? .3 : .55)) for (const q of c.lane >= st.lanes / 2 ? [-1, 1] : [1, -1]) { const l = c.lane + q; if (l >= st.lanes || l < 0 !== c.lane < 0 || l < -BL) continue; if (this.clear(c, l)) { c.want = l; c.wt = .25; c.bl = q; c.fast = 1; break; } } }
      /* 車線変更: 指示器を出してから動く。プレイヤーの直前には割り込まない */
      c.lt -= dt;
      if (c.to === c.lane && !c.want && c.lt < 0 && !c.spun) {
        c.lt = .5 + c.sd; const slow = ld && ld.v < c.v0 - 2 && g < 34, idle = this.r() < .01 * st.id; let d = 0; if (slow || idle) d = this.r() < .5 ? 1 : -1;
        for (const q of d ? [d, -d] : []) { const l = c.lane + q; if (l >= st.lanes || l < 0 !== c.lane < 0 || l < -BL) continue; if (this.clear(c, l)) { c.want = l; c.wt = 1; c.bl = q; break; } }
      }
      if (c.want !== undefined && c.want !== null) { c.wt -= dt; if (c.wt < 0) { if (this.clear(c, c.want)) c.to = c.want; c.want = null; if (c.to === c.lane) c.bl = 0; } }
      if (c.to !== c.lane && Math.abs(c.x - tr.laneX(c.to)) < .2) { c.lane = c.to; c.bl = 0; c.fast = 0; c.lt = 2.5 + c.sd * 4; }
    }
    /* 回避不能の壁を作らない: 横一列になりそうなら後ろの車を減速 */
    for (const c of this.cars) if (!c.rival && c.s > p.s && c.s < p.s + 620 && c.slow <= 0 && this.full(c.s, c.L, c.lane, c, 8)) { let b = c; for (const o of this.cars) if (!o.rival && o.lane < 0 === c.lane < 0 && o.slow <= 0 && Math.abs(o.s - c.s) < 20 && o.s < b.s) b = o; b.slow = 1.8; }
  }
  clear(c, l) { const p = this.p; if (this.full(c.s, c.L, l, c, 10)) return false; for (const o of this.cars) if (o !== c && (o.lane === l || o.to === l)) { const d = o.s - c.s, g = Math.abs(d) - (o.L + c.L) / 2, cl = d > 0 ? c.v - o.v : o.v - c.v; if (g < 7 + Math.max(0, cl) * 1.6) return false; } const d = c.s - p.s; if (Math.abs(p.x - this.tr.laneX(l)) < 2.6 && d > -14 && d < 14 + Math.max(0, p.v - c.v) * 1.9) return false; return true; }
  /* ライバルの車線選び: 先の空き具合で点を付ける */
  pick(c, look, bias) { let b = c.to, bs = -1e9; const tr = this.tr, f = tr.fork(c.s), lo = tr.wide(c.s) ? -BL : 0, cars = this.cars;
    for (let l = lo; l < this.st.lanes; l++) { if (f && l < 0 !== c.x < tr.mid) continue; let g = look, sd = 0; const X = tr.laneX(l); for (let i = -1; i < cars.length; i++) { const o = i < 0 ? this.p : cars[i]; if (o === c || Math.abs(o.x - X) > (o.W + c.W) / 2 + .35) continue; const d = o.s - c.s - (o.L + c.L) / 2; if (d > 0) g = Math.min(g, d + (o.v - c.v) * .7 + Math.max(0, o.v - 20) * 1.3); else if (d > -(o.L + c.L) - 3) sd = 1; } const sc = g - Math.abs(X - c.x) * 5 - sd * 200 + (bias ? bias(X, l) : 0); if (sc > bs) { bs = sc; b = l; } } return b; }
  drive(c, vt, up, dt, look, bias) {
    c.lt -= dt; if (c.lt < 0) { c.lt = .14; c.to = this.pick(c, look, bias); }
    let g = 1e9, o = null; for (const q of this.cars) if (q !== c && q.s > c.s && Math.abs(q.x - c.x) < (q.W + c.W) / 2 + .15) { const d = q.s - c.s - (q.L + c.L) / 2; if (d < g) { g = d; o = q; } }
    if (this.p.s > c.s && Math.abs(this.p.x - c.x) < 2.1) { const d = this.p.s - c.s - 4.9; if (d < g) { g = d; o = this.p; } }
    if (o) vt = Math.min(vt, o.v + Math.sqrt(Math.max(0, g - 2) * 30));
    c.a = clamp((vt - c.v) * 2.2, -20, Math.min(up, accel(c.v) * 1.1 + .3 + (c.nos > 0 ? 11 : 0))); c.brake = c.a < -2 ? 1 : 0; c.lane = this.tr.laneOf(c.x, c.s);
  }
  /* 暴走車: 自車の少し先を保って逃げながら、得意技を使う */
  flee(c, dt) {
    const p = this.p, tr = this.tr, q = c.q, d = c.s - p.s, near = d > -14 && d < 62, k = Math.abs(tr.at(c.s + 80, this.ta || (this.ta = {})).k), e = d - 30 - c.wi * 26; let bias = null, up = 16; c.brake = 0;
    let v = c.v0 * (.93 + .07 * c.hp / c.mhp) * (c.flat ? .95 : 1) * (this.heli > 0 && c === this.ht ? .93 : 1) * (e > 0 ? lerp(1, .64, clamp((e - 10) / 300, 0, 1)) : lerp(1, 1.17, clamp((-e - 14) / 110, 0, 1)) + (d < -160 ? .25 : 0));
    if (c.nos > 0) { c.nos -= dt; v = Math.max(v, c.v0) + 17; up = 24; } v = Math.min(v, 118, Math.sqrt(33 * this.st.grip ** .5 / Math.max(1e-5, k))); c.pt = Math.max(0, c.pt - dt);
    if (c.spun > 0) { c.spun = Math.max(0, c.spun - dt); v = Math.min(v, 56); c.nos = 0; c.act = null; }
    const z = tr.zone(c.s), want = z && c.bz[z.i] && c.s < z.b; if (z && want && !c.said && c.s > z.a - 40 && c.s < z.a + 60) { c.said = z.i + 1; this.emit('fork', { c }); } if (!z) c.said = 0;
    if (!this.over && !c.spun && (c.think -= dt) < 0 && !c.act) { c.think = lerp(3.4, 2, this.si / 5) * (.75 + this.r() * .7) * [1.35, 1, .85][this.dif]; if (near && !(z && !tr.fork(c.s))) { const k2 = q.acts[Math.floor(this.r() * q.acts.length)], ok = { weave: 1, brake: d > 7 && Math.abs(p.x - c.x) < 3, ram: d < 26 && d > -14, nos: c.nos <= 0 && d < 45, cargo: d > 9 && !tr.on(c.s, c.x), smoke: d > 6 }[k2]; if (ok) { const T = { weave: 2.2, brake: 1.35, ram: 2, nos: .1, cargo: 1.4, smoke: 2.6 }[k2]; c.act = { k: k2, t: T, T, d: this.r() < .5 ? -1 : 1, n: 0 }; if (k2 === 'nos') c.nos = 2.1; this.emit('act', { a: k2, c }); } } }
    const A = c.act; if (A) { A.t -= dt; const w = A.T - A.t;
      if (A.k === 'weave') { const s = Math.floor(w / .55) % 2 ? A.d : -A.d; bias = X => (X - c.x) * s > .8 && Math.abs(X - c.x) < 5.5 ? 150 : 0; }
      if (A.k === 'brake') { if (w < .4) c.brake = Math.sin(this.t * 60) > 0 ? 1 : 0; else { v = Math.min(v, Math.max(34, p.v - 24)); c.brake = 1; } }
      if (A.k === 'ram') { v = Math.max(40, p.v - d * 1.1); bias = X => -Math.abs(X - p.x) * 42; }
      if (A.k === 'cargo' && w > .35 + A.n * .4 && A.n < 3) { A.n++; this.crates.push({ s: c.s - 6, x: c.x + (this.r() - .5) * 2.4, v: c.v * .72, vx: (this.r() - .5) * 5, y: 2.2, vy: 1.5, r: this.r() * 6, t: 0, L: 1.1, W: 1.1, H: 1.1, crate: 1 }); }
      if (A.t <= 0) c.act = null; }
    const b2 = bias, bs = (X, l) => (z && !tr.fork(c.s) ? (want === l < 0 ? 190 : c.s > z.b ? -Math.abs(l) * 60 : 0) : 0) + (b2 ? b2(X, l) : 0); this.drive(c, v, up, dt, 300, bs); if (A && A.k === 'brake' && A.T - A.t > .4) { c.a = Math.max(c.a, -15); c.brake = 1; }
    if (!this.over && c.s > tr.len) this.end('border');
  }
  /* 応援パトカー: 前に並んで壁を作る */
  police(c, dt) { const T = this.tgt, tr = this.tr; if (this.over || this.blk <= 0 || !T) { this.drive(c, 40, 8, dt, 120, X => X * 3); return; } const l = clamp(tr.laneOf(T.x, T.s), 0, this.st.lanes - 1), o = clamp(l + (c.role ? (l > 1 ? -1 : 1) : 0), 0, 3), g = T.s + 15 + c.role * 5 - c.s; this.drive(c, clamp(T.v + g * .5, 42, Math.max(56, T.v0 * .8)), 13, dt, 90, X => -Math.abs(X - tr.laneX(o)) * 22); }
  /* 応援要請: ヘリ、スパイク、封鎖を順番に呼ぶ */
  supKind() { for (let i = 0; i < 3; i++) { const k = SUP[(this.six + i) % 3], T = this.tgt; if (k === 'heli' && T && this.tr.kind(T.s, T.x) === 'tunnel') continue; if (k === 'block' && T && (this.tr.zone(T.s + 200) || this.tr.on(T.s, T.x))) continue; return k; } return 'spike'; }
  call() {
    const T = this.tgt, p = this.p; if (this.over || this.sup < 1 || !T || T.s < p.s - 30 || T.s > this.tr.len - 700) return false; const k = this.supKind(); this.six = (SUP.indexOf(k) + 1) % 3; this.sup = 0; this.calls++;
    if (k === 'heli') { this.heli = 10; this.ht = T; } else if (k === 'spike') this.strip = { s: T.s + Math.max(210, T.v * 2.9), t: 0, c: T, x: T.x };
    else { this.blk = 8.5; for (let i = 0; i < 2; i++) { const l = i ? 2 : 1, s = T.s + 190 + i * 14; this.cars = this.cars.filter(o => o.rival || Math.abs(o.s - s) > 14 || Math.abs(o.x - this.tr.laneX(l)) > 2.4); const c = this.mk('sedan', s, l, 52); c.pol = 1; c.role = i; c.col = 0; } }
    this.emit('sup', { a: k }); return true;
  }
  damage(c, d, k) { if (c.cap || this.over) return; c.hp -= d * (this.heli > 0 && c === this.ht ? 1.4 : 1); this.sup = Math.min(1, this.sup + .05); if (c.hp <= 0) this.capture(c); }
  capture(c) {
    c.cap = this.t || .01; c.hp = 0; c.act = null; c.nos = 0; c.brake = 1; const p = this.p, dir = c.x > p.x ? 1 : -1; c.dir = dir; c.vx = dir * 5; c.yv += dir * 3.4 / Math.sqrt(c.m); this.caps++; this.bonus += 3000; p.hp = Math.min(100, p.hp + 25); this.charge(.3); if (this.ht === c) this.heli = 0; const left = this.foes.filter(q => !q.cap); this.emit('cap', { c, left: left.length });
    if (!left.length) { this.last = c; this.end('clear'); for (let i = 0; i < 2; i++) { const q = this.mk('sedan', p.s - 45 - i * 30, i ? 3 : 0, 95); q.pol = 1; q.scr = 1; q.role = i; q.col = 0; } } else if (!left.some(q => q.wv === c.wv)) this.wt = 2.4;
  }
  end(why) { if (this.over || this.god && why !== 'clear') return; this.over = why; this.emit('over', { why }); }
  /* 接近の見張り: このまま進むとぶつかる車と、左右の逃げ道を返す。横から入ってくる車も先読みする */
  look() { const p = this.p, tr = this.tr; let b = null; for (const c of this.crates.length ? [...this.cars, ...this.crates] : this.cars) { if (c.rival || c.pol) continue; const d = c.s - p.s - (c.L + p.L) / 2, r = p.v - c.v; if (d < -.5 || d > 190 || r < 11) continue; const w = (c.W + p.W) / 2 + .15, x0 = c.x - p.x, x1 = x0 + c.vx * .35 - p.vx * .15; if (Math.abs(x1) > w || Math.abs(x0) > w && c.vx * x0 >= 0 && p.vx * x0 <= 0) continue; const g = Math.max(0, d), t = g / Math.max(r, 6); if (!b || t < b.t) b = { t, d: g, c, r }; }
    if (b) { const l = tr.laneOf(p.x, p.s), wd = tr.wide(p.s), on = !!tr.on(p.s, p.x), free = n => { if (n < (wd ? -BL : 0) || n >= this.st.lanes || on && n >= 0) return false; const X = tr.laneX(n), f = tr.fork(p.s + 40) || tr.fork(p.s), B = tr.bounds(p.s + Math.min(b.d + 20, 90), X); if (f && (X < tr.mid) !== (p.x < tr.mid) || X < B[0] + 1 || X > B[1] - 1) return false; for (const c of this.cars) { if (c.cap) continue; const x = Math.abs(c.x + c.vx * .35 - X), L = (c.L + p.L) / 2 + 1.5; if (x > (c.W + p.W) / 2 + .2) continue; const q = c.s - p.s, q2 = q - (p.v - c.v) * .8; if (Math.min(q, q2) < L && Math.max(q, q2) > -L) return false; } return true; }; b.l = free(l - 1); b.r_ = free(l + 1); } return b; }
  hurt(d) { const p = this.p; if (this.over || this.god) return; p.hp = Math.max(0, p.hp - d); if (d > .5) { this.combo = 0; this.hits++; } if (p.hp <= 0) this.end('crash'); }
  charge(v) { this.p.fuel = Math.min(1, this.p.fuel + v * 1.2); }
  step(i) {
    const p = this.p, tr = this.tr, st = this.st, dt = DT, at = tr.pos(p.s, p.x, this.tmp || (this.tmp = {})), fk = tr.fork(p.s), br = fk && p.x < tr.mid ? fk : null, dry = tr.kind(p.s, br) === 'tunnel', grip = dry ? 1 : st.grip; this.t += dt; if (this.over) i = { st: 0, th: 0, br: this.over === 'clear' ? .2 : .8, ni: 0 };
    if (this.tick++ % 4 === 0) { this.chase(dt * 4); this.ai(dt * 4); while (this.front < p.s + 900) this.spawn(); }
    /* スリップストリーム: 前の車の真後ろで加速し、ニトロがたまる */
    let dr = 0; if (p.v > 55) for (const c of this.cars) { const d = c.s - p.s; if (d > 4 && d < 62 && Math.abs(c.x - p.x) < 1.35 && c.v > 40) { dr = 1; break; } } const pd = p.dr; p.dr += clamp(dr - p.dr, -dt * 2.4, dt * 1.8); if (p.dr > .5) { this.charge(dt * .13); this.drT += dt; if (pd <= .5) this.emit('draft', {}); }
    /* 縦方向 */
    const dmg = p.hp < 25 ? .95 : 1, on = i.ni && p.v > 8 && p.fuel > (p.nos ? 0 : .06); if (on && !p.nos) this.emit('nos', {}); if (p.nos && !on && i.ni) this.emit('empty', {}); p.nos = !!on; if (on) p.fuel = Math.max(0, p.fuel - dt / 6); else p.fuel = Math.min(1, p.fuel + dt * .014);
    const vm = (on ? VNOS : (VMAX + p.dr * 5) * dmg), th = on ? 1 : i.th; this.pace = !on && this.tgt && this.gap > -5 && this.gap < 15 && Math.abs(this.tgt.x - p.x) < 5.6 && !this.over ? this.tgt.v + (this.gap > 4.9 ? 7 : this.gap > .4 ? 3.5 : -1.5) : 1e9; let a = 0; if (th > 0 && !on && p.v > this.pace) a -= clamp((p.v - this.pace) * 1.6, 0, 9); else if (th > 0) a += on ? Math.max(accel(p.v) + 13, 0) * clamp((VNOS - p.v) / 1.5, 0, 1) : accel(p.v / dmg - p.dr * 5) * th; else a -= 1 + p.v * p.v * .0004;
    if (p.v > vm + .1) a -= 2.4 + (p.v - vm) * .2; if (i.br) a -= (16 + p.v * .1) * (.5 + .5 * grip) * i.br;
    if (this.over === 'clear') { const d = this.last.s - 9.5 - p.s; a = clamp((Math.min(p.v, d > 0 ? Math.sqrt(d * 46) : 0) - p.v) * 6, -34, 0); if (d > 2 && p.v < 7) a = 4; i = { st: 0, th: 0, br: p.v > 1 ? .6 : 1, ni: 0 }; }
    a -= Math.abs(p.yo) > .3 ? Math.abs(p.yo) * 9 : 0; p.a += (a - p.a) * .08; p.v = Math.max(0, p.v + a * dt); p.brake = i.br;
    /* 横方向: カーブの外へ流れる力 + 風 + 操舵。グリップを超えると滑る */
    p.st += (i.st - p.st) * Math.min(1, dt * 14); const v = p.v, lat = at.k * v * v, gu = tr.gust(p.s, p.x), wf = gu ? gu.f * (.75 + .25 * Math.sin(this.t * 7)) : 0, ctl = 1 - clamp(Math.abs(p.yo) * 1.2, 0, .7);
    const lim = 42 * grip, need = Math.abs(lat) + Math.abs(p.st) * v * .1; p.slip += (clamp((need - lim * .72) / (lim * .7), 0, 1) - p.slip) * dt * 8; if (i.br && v > 40) p.slip = Math.max(p.slip, .35 * i.br);
    let vt = p.st * Math.min(v * .42, 4.4 + v * .092) * ctl * (this.focus ? 1.25 : 1); if (this.assist && Math.abs(i.st) < .08 && v > 20 && !this.over) { const e = tr.laneX(tr.laneOf(p.x, p.s)) - p.x; vt = clamp(e * 1.9 - p.push * .9, -5, 5); } p.vx += (vt - p.vx) * Math.min(1, dt * lerp(2.8, 7.8, grip) * (1 - p.slip * .45) * (this.focus ? 2.1 : 1)); p.push += (-lat * .13 * (1 + p.slip * .7) / (.6 + .4 * grip) + wf - p.push) * Math.min(1, dt * 4); p.v -= p.slip * 2.2 * dt * (v > 30 ? 1 : 0);
    const dx = p.vx + p.push * Math.min(1, v / 25), s0 = p.s; p.x += dx * dt; p.s += v * Math.cos(clamp(p.yo, -.9, .9) * .5) * dt * (br ? br.cut : 1);
    p.yv += (-p.yo * 26 - p.yv * 5.2 * grip) * dt; p.yo += p.yv * dt; p.yaw += (Math.atan2(p.vx, Math.max(v, 14)) * 1.15 + p.st * .025 + p.slip * Math.sign(p.st || lat) * .05 - p.yaw) * dt * 9;
    p.roll += (clamp((lat + (vt - p.vx) * 3) * .0026, -.08, .08) - p.roll) * dt * 6; p.pitch += (clamp(-p.a * .0032, -.035, .055) - p.pitch) * dt * 7;
    /* 分岐の先端 */
    const hw = p.W / 2; p.wall = Math.max(0, p.wall - dt); p.inv = Math.max(0, p.inv - dt); p.scr = 0;
    for (const f of tr.forks) if (s0 <= f.a && p.s > f.a) { const e = p.x - tr.mid; if (Math.abs(e) < hw + .35) { if (Math.abs(e) < hw - .1) { this.hurt(clamp(v * .3, 8, 34)); this.emit('hit', { f: clamp(v / 60, .4, 1), x: p.x, s: p.s + 2 }); p.v *= .5; p.yv += (e < 0 ? -1 : 1) * 5; } p.x = tr.mid + (e < 0 ? -1 : 1) * (hw + .7); p.vx = 0; } this.emit('route', { f, br: p.x < tr.mid }); }
    /* 壁 */
    const B = tr.bounds(p.s, p.x), L0 = B[0] + hw, R0 = B[1] - hw, w = p.x < L0 ? -1 : p.x > R0 ? 1 : 0;
    if (w) { p.x = w < 0 ? L0 : R0; const into = Math.max(0, dx * w); if (p.wall <= 0 && into > 1.4) { this.hurt(into * .9 + v * .014); this.emit('wall', { f: clamp(into / 14, .15, 1), w }); p.v *= 1 - clamp(into * .01, 0, .14); p.yv -= w * into * .13; } else this.hurt(dt * 2 * (v / 90)); p.scr = w; p.wall = .3; p.vx = -w * into * .35; p.push *= .3; p.v -= Math.min(p.v, dt * 8); }
    /* 落とし物とスパイク */
    if (this.crates.length) { for (const q of this.crates) { q.t += dt; q.v = Math.max(0, q.v - 17 * dt); q.s += q.v * dt; q.x = clamp(q.x + q.vx * dt, -tr.half + 1, tr.half - 1); q.vx *= 1 - dt * 1.5; q.vy -= 12 * dt; q.y += q.vy * dt; if (q.y < 0) { q.y = 0; q.vy *= -.4; } q.r += q.v * dt * .12; if (!q.hit && Math.abs(q.s - p.s) < 3 && Math.abs(q.x - p.x) < 1.55 && !tr.on(p.s, p.x)) { q.hit = 1; q.v = p.v * 1.1; q.vx = (q.x - p.x || .1) * 8; q.vy = 6; p.v *= .88; this.hurt(4); this.emit('hit', { f: .4, x: q.x, s: p.s + 2.4, box: 1 }); } } this.crates = this.crates.filter(q => q.s > p.s - 60 && q.t < 14); }
    if (this.strip) { const q = this.strip, c = q.c; q.t += dt; if (!q.res && c.s > q.s) { q.res = q.t; const g = c.s - p.s, ok = !c.cap && this.r() < (g < 75 ? .95 : .6); if (ok) { c.spun = 1; c.flat = 1; c.yv += (this.r() < .5 ? -1 : 1) * 2.4 / Math.sqrt(c.m); this.bonus += 500; this.emit('flat', { c }); this.damage(c, 34, 'spike'); } else this.emit('miss', {}); } if (q.res && q.t > q.res + .4 || q.t > 9 || c.cap) this.strip = null; }
    /* 他車 */
    for (const c of this.cars) {
      if (c.cap) { const q = this.t - c.cap; c.v = Math.max(0, c.v - (c === this.last ? 24 : c.type === 'truck' ? 13 : 16) * dt); c.s += c.v * dt; const b = tr.bounds(c.s, c.x), w = c.W / 2 + .15 + Math.abs(Math.sin(c.yaw)) * c.L * .32; c.x = clamp(c.x + c.vx * dt, b[0] + w, b[1] - w); c.vx *= 1 - dt * .9; if (c.v > 1) c.yaw += c.yv * dt * Math.min(1, c.v / 30); c.yv *= 1 - dt * .5; c.brake = 1; c.pd = undefined; continue; }
      if (c.scr) { const d = (c.role ? this.last.s + 9 : this.last.s - 3) - c.s; c.v = Math.min(c.v, Math.sqrt(Math.max(0, d) * 40)); c.s += c.v * dt; const L = this.last.x, X = clamp(c.role ? L : L + (p.x > L ? -3.6 : 3.6), -tr.half + 1.1, tr.half - 1.1); c.x += clamp((X - c.x) * 1.5, -6, 6) * dt * Math.min(1, c.v / 20); c.yaw = c.role ? -.35 * clamp(1 - c.v / 30, 0, 1) : 0; c.brake = 1; continue; }
      const cf = c.rival && tr.on(c.s, c.x); c.v = Math.max(0, c.v + c.a * dt); c.s += c.v * dt * (cf ? cf.cut : 1); const X = tr.laneX(c.to), q = c.rival ? (c.type === 'truck' ? 6 : 9) : c.pol ? 8 : c.fast ? 4 : 2.1; if (c.spun > 0) { c.x += c.vx * dt; c.vx *= 1 - dt * 1.4; } else { c.vx += (clamp((X - c.x) * (c.rival || c.pol ? 4 : 1.6), -q, q) - c.vx) * Math.min(1, dt * 14); c.x += c.vx * dt; }
      const b = tr.bounds(c.s, c.x), lo = b[0] + c.W / 2, hi = b[1] - c.W / 2; if (c.x > hi) { c.x = hi; c.vx *= -.3; } if (c.x < lo) { c.x = lo; c.vx *= -.3; }
      c.yv += (-(c.spun > 0 ? c.yaw * 5 : c.yaw * 20) - c.yv * 3.5) * dt; c.yaw += c.yv * dt; c.inv = Math.max(0, c.inv - dt);
      const ds = p.s - c.s; if (Math.abs(ds) > 14 || fk && p.x < tr.mid !== c.x < tr.mid) { c.pd = ds; continue; } const ox = (p.W + c.W) / 2 - Math.abs(p.x - c.x), os = (p.L + c.L) / 2 - Math.abs(ds), rel = p.v - c.v;
      if (ox > 0 && os > 0) this.bump(c, ox, os, rel, ds, dt);
      else if (os > 0 && !this.over && c.pd !== undefined && c.pd < 0 && ds >= 0 && rel > 14 && !c.rival && !c.pol && c.inv <= 0) { const g = -ox; if (g < 1.5) { this.combo = Math.min(9, this.combo + 1); this.comboT = 3.4; this.near++; const pt = Math.round((50 + 100 * (1 - g / 1.5)) * (1 + (this.combo - 1) * .2)); this.bonus += pt; this.charge(.055 + .008 * this.combo); this.sup = Math.min(1, this.sup + .035); this.emit('near', { pt, combo: this.combo, side: Math.sign(c.x - p.x), g, big: c.type === 'truck' }); } }
      if (os > 0 || c.pd === undefined || Math.abs(ds) > .5) c.pd = ds;
    }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    const k = p.v * KMH; this.top = Math.min(400, Math.max(this.top, k));
    let g = 1; while (g < 7 && k > GEAR[g]) g++; if (g < p.gear && k > GEAR[g] * .93) g = p.gear; if (g !== p.gear) { this.emit('shift', { up: g > p.gear }); p.gear = g; } p.rpm += ((k - GEAR[g - 1] * .52) / (GEAR[g] - GEAR[g - 1] * .52) * .8 + .2 - p.rpm) * dt * 14; p.rpm = clamp(p.rpm, .1, 1.02);
    if (!this.over && p.s >= tr.len) this.end('border');
  }
  /* 追跡の状況: いちばん近い相手、PITの好機、見失い、県境 */
  chase(dt) {
    const p = this.p, tr = this.tr; if (this.over) return; if (this.wt > 0 && (this.wt -= dt) <= 0) this.next(); this.heli = Math.max(0, this.heli - dt); this.blk = Math.max(0, this.blk - dt);
    let T = null, b = 1e9; for (const c of this.foes) if (c.on && !c.cap) { const d = c.s - p.s, g = d < -8 ? 60 - d : d; if (g < b) { b = g; T = c; } } this.tgt = T; this.gap = T ? T.s - p.s : 0; this.pitc = null; if (!T) return; const g = this.gap;
    if (g > -20 && g < 90) this.sup = Math.min(1, this.sup + dt * .03); const dx = T.x - p.x, sp = Math.abs(dx) - (T.W + p.W) / 2, sm = !!tr.on(p.s, p.x) === !!tr.on(T.s, T.x);
    if (sm && T.pt <= 0 && !T.spun && g > 1 && g < (T.L + p.L) / 2 + .4 && sp > -.2 && sp < 2.6) this.pitc = Math.sign(dx);
    /* 前に出て進路をふさぐ */ if (sm && g < 0 && g > -17 && Math.abs(dx) < 1.5) { this.damage(T, dt * 7, 'block'); if (!this.bkt || this.t > this.bkt) { this.bkt = this.t + 4; this.emit('front', { c: T }); } }
    this.lost = g > 520 || g < -420 ? this.lost + dt : Math.max(0, this.lost - dt * 2); if (this.lost > 10) this.end('lost'); this.far = g > 220 && this.t > 8 ? (this.far || 0) + dt : 0; if (this.far > 4 && this.far < 4 + dt * 1.5) this.emit('far', {}); if (!this.bor && p.s > tr.len - 2000) { this.bor = 1; this.emit('bor', {}); }
  }
  bump(c, ox, os, rel, ds, dt) {
    const p = this.p, tr2 = this.tr, sg = Math.sign(p.x - c.x) || 1, front = os < Math.abs(rel) * dt * 2.5 + .4, mp = 1.35;
    if (front) {
      const f = clamp(ox / Math.min(p.W, c.W), .1, 1), J = Math.abs(rel) * 1.1 * c.m / (mp + c.m), dv = J * (.4 + .5 * f), dir = Math.sign(rel); p.s = c.s + (ds < 0 ? -1 : 1) * ((p.L + c.L) / 2 + .03); if (ds < 0 !== rel > 0) return;
      p.v = Math.max(0, p.v - dir * dv); c.v = Math.max(0, c.v + dir * J * mp / c.m); const sp = clamp(dv / 24, 0, 1.3); p.yv += sg * (1.15 - f) * 8 * sp; p.vx += sg * (1 - f) * 7 * sp; c.yv -= sg * (1.1 - f * .7) * 7 * sp / Math.sqrt(c.m); c.vx = -sg * (1.1 - f * .6) * 8 * sp / Math.sqrt(c.m); if (c.rival) { if (c.inv <= 0 && dir > 0) { const D = clamp(5 + rel * 1.35, 6, 34) * (.55 + .45 * f); if (rel > 15 && c.type !== 'truck') { c.spun = .8; c.to = c.lane; } this.rams++; this.bonus += Math.round(D * 8); this.emit('ram', { c, D }); this.damage(c, D, 'ram'); } } else if (sp > .3) { c.spun = c.pol ? .8 : 2.4; c.to = c.lane; c.want = null; }
      if (c.inv <= 0) { this.hurt(Math.min(38, .013 * dv * dv + dv * .16) * (dir > 0 ? 1 : .15) * (c.rival ? (c.type === 'truck' ? .13 : .26) : c.pol ? .4 : 1)); if (!c.rival && !c.pol) this.accident(c, dv); this.emit('hit', { f: clamp(dv / 40, .1, 1), x: (p.x + c.x) / 2, s: p.s + (ds < 0 ? 2.3 : -2.3), c }); } c.inv = c.rival ? .55 : .3;
    } else {
      const rv = p.vx + p.push - c.vx, into = Math.max(0, -rv * sg), k = c.m / (mp + c.m); p.x += sg * ox * k; c.x -= sg * ox * (1 - k); p.vx = p.vx + sg * into * 1.25 * k; c.vx -= sg * into * (1 - k) * (c.rival ? 1.6 : 1); const B = tr2.bounds(c.s, c.x), wl = sg > 0 ? c.x - c.W / 2 - B[0] < .3 : B[1] - c.x - c.W / 2 < .3;
      if (c.rival && wl && !this.over) { if (this.t > (c.pwT || 0)) c.pw = 0; if ((c.pw = (c.pw || 0) + dt * 17) < 20) this.damage(c, dt * 17, 'wall'); c.pwT = this.t + 5; this.contact = .15; c.v -= dt * 6; if (!this.wlt || this.t > this.wlt) { this.wlt = this.t + 3; this.bonus += 200; this.emit('press', { c }); } }
      if (c.inv <= 0 && into > .5) { this.hurt(into * (c.rival ? .25 : c.pol ? .3 : .9)); p.yv += sg * into * .1; p.v *= .995; c.inv = .35; if (into > 4) c.yv -= sg * into * .3;
        if (c.rival) { const ph = ds < -1 && ds > -(p.L + c.L) / 2, act = -(p.vx + p.push) * sg; if (ph && c.pt <= 0 && (act > 1.4 || into > 3)) { const tk = c.type === 'truck'; c.pt = 3.4; c.spun = tk ? .5 : 1.35; c.yv += sg * (tk ? 1 : 5.2); c.vx = -sg * (tk ? 2 : 5); c.to = c.lane; this.pits++; this.bonus += 400; this.emit('pit', { c, tk }); this.damage(c, tk ? 24 : 40, 'pit'); } else this.damage(c, clamp(into * 1.6, 1, 14), 'side'); }
        else if (!c.pol && into > 2) this.accident(c, into);
        this.emit('hit', { f: clamp(into / 16, .08, .6), x: (p.x + c.x) / 2, s: p.s, c, side: 1 }); }
    }
  }
  /* 一般車との事故は始末書になる */
  accident(c, f) { if (this.over || c.acc > this.t) return; c.acc = this.t + 3; this.civ++; this.emit('civ', { n: this.civ }); }
  /* 進路上の前方車までの余裕時間 */
  threat() { const p = this.p; let t = 9, car = null; for (const c of this.cars) { const d = c.s - p.s - (c.L + p.L) / 2; if (d < -1 || d > 170) continue; if (Math.abs(c.x + c.vx * .3 - p.x - p.vx * .12) > (c.W + p.W) / 2 + .1) continue; const r = p.v - c.v; if (r < (c.rival ? 28 : 12)) continue; const q = Math.max(0, d) / r; if (q < t) { t = q; car = c; } } return { t, car }; }
  score() { const p = this.p, clear = this.over === 'clear', left = Math.max(0, this.tr.len - p.s) / 1000, b = { cap: this.caps * 3000, tech: Math.round(this.bonus - this.caps * 3000), dist: clear ? Math.round(left * 500) : 0, hp: clear ? Math.round(p.hp * 20) : 0, civ: -this.civ * 700 }; b.total = Math.max(0, b.cap + b.tech + b.dist + b.hp + b.civ); b.rank = !clear ? 'D' : this.civ === 0 && p.hp >= 50 ? 'S' : this.civ <= 2 ? 'A' : this.civ <= 5 ? 'B' : 'C'; return b; }
}
/* 自動運転: タイトルのデモと動作テスト用 */
class Bot { constructor(k = 1, ag = 0, br = 0, nos = 0) { this.k = k; this.ag = ag; this.br = br; this.nos = nos; this.l = 1; this.t = 0; }
  safe(S, X, w0) { const p = S.p; let v = 150, near = 1e9; for (const c of S.cars) { if (c.rival || c.pol) continue; const w = (c.W + p.W) / 2 + w0, tx = S.tr.laneX(c.want != null ? c.want : c.to), a = Math.min(c.x, tx) - w, b = Math.max(c.x, tx) + w; if (X < a || X > b) continue; const d = c.s - p.s - (c.L + p.L) / 2; if (d < -(c.L + p.L)) continue; near = Math.min(near, d); v = Math.min(v, c.v + Math.sqrt(2 * (12 + this.ag * 26) * S.st.grip * Math.max(0, d - 3 - p.v * .06 * (1 - this.ag)))); } return [v, near]; }
  go(S) { const p = S.p, tr = S.tr, st = S.st, z = tr.zone(p.s), f = tr.fork(p.s);
    if ((this.t -= DT) < 0) { this.t = .06; let bs = -1e9; const lo = tr.wide(p.s) ? -BL : 0;
      for (let l = lo; l < st.lanes; l++) { const X = tr.laneX(l); if (f && l < 0 !== p.x < tr.mid || !f && z && p.s > z.a - 110 && p.s < z.a && l < 0 !== p.x < tr.mid) continue; let [v, n] = this.safe(S, X, .3), m = 0; const G = S.tgt, gd = G ? G.s - p.s : 0, hunt = this.ag > .3 && G && gd > -9 && gd < 130, fl = hunt ? tr.laneOf(G.x, G.s) : -9; const sgn = Math.sign(X - p.x), need = Math.abs(X - p.x), tt = need / 8 + .25;
        for (const c of S.cars) { if (c.rival || c.pol) continue; const w = (c.W + p.W) / 2 + .25, off = (c.x - p.x) * sgn; if (off + w < 0 || off - w > need || Math.abs(c.x - p.x) < w && need > .6 && (c.x - p.x) * sgn < 0) continue; if (Math.abs(X - c.x) < w && c.s > p.s + 40) continue; const d = c.s - p.s, L = (c.L + p.L) / 2 + 1.5, rel = p.v - c.v, d2 = d - rel * tt; if (Math.min(d, d2) < L && Math.max(d, d2) > -L && need > .5) m = 1; }
        const sc = Math.min(v, 112 * this.k) * 4 + Math.min(n, 300) * .12 - need * 3 - m * 300 + (l === this.l ? 10 : 0) + (hunt && fl === l ? 170 : hunt ? -Math.abs(X - G.x) * 6 : 0) + (z && !f ? (p.s < z.a && this.br && l < 0 ? 200 : p.s > z.b && l < 0 ? -80 : 0) : 0); if (sc > bs) { bs = sc; this.l = l; } } }
    let X = tr.laneX(this.l); { const G = S.tgt; if (this.ag > .3 && G && !!tr.on(G.s, G.x) === !!tr.on(p.s, p.x)) { const gd = G.s - p.s; if (Math.abs(G.x - X) < 2.4 && gd > 0 && gd < 40) X = G.x; if (gd > 0 && gd < 5 && Math.abs(G.x - p.x) > 1.9 && Math.abs(G.x - p.x) < 5) X = G.x; } } const e = X - p.x, at = tr.pos(p.s + p.v * .2, p.x, {}), lat = at.k * p.v * p.v, gu = tr.gust(p.s, p.x), stt = clamp(e * .5 - (p.vx + p.push) * .1 + lat * .01 / st.grip ** .5 - (gu ? gu.f * .06 : 0), -1, 1);
    const vk = Math.sqrt(46 * st.grip / Math.max(1e-5, Math.abs(tr.at(p.s + p.v * 1.2).k))), [vh, n] = this.safe(S, p.x, .1), vt = Math.min(120 * this.k, vk, vh, S.tgt && this.ag > .3 && S.gap < -1 && S.gap > -60 ? S.tgt.v - 7 : 999); return { st: stt, th: p.v < vt - .5 ? 1 : 0, br: p.v > vt + 1.5 ? 1 : 0, ca: this.nos && S.sup >= 1 && S.gap > 0 && S.gap < 90, ni: this.nos && vt > p.v + 6 && n > 110 && (!S.tgt || S.gap > 9) && p.fuel > (p.nos ? .02 : .35) ? 1 : 0 }; } }
if (typeof module !== 'undefined') module.exports = { STAGES, Track, Sim, Bot, accel, DT, clamp };
