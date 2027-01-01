/* バイク物理・暴走車AI・一般車・応援部隊・採点 */
const KMH = 3.6, DT = 1 / 120, GRV = 9.81;
const TYPES = {
  kei: { L: 3.4, W: 1.48, H: 1.65, m: .85, v: [24, 28] }, sedan: { L: 4.7, W: 1.8, H: 1.45, m: 1.45, v: [26, 32] }, suv: { L: 4.75, W: 1.9, H: 1.8, m: 1.9, v: [25, 31] },
  truck: { L: 10.4, W: 2.45, H: 3.5, m: 8, v: [22, 26] }, sports: { L: 4.5, W: 1.88, H: 1.24, m: 1.4, v: [30, 38] }, apex: { L: 4.8, W: 2.0, H: 1.4, m: 1.35, v: [70, 90] },
};
const GEAR = [0, 88, 132, 176, 218, 258, 320];
const rainAt = s => s < 6692 ? 0 : s < 7000 ? ss(6692, 6800, s) : 1 - .6 * ss(9000, 10200, s);
const VB = [0, 0, 51, 73, 66, 58, 54]; /* 章ごとの暴走車の巡航速度 m/s */

class Chase {
  constructor(seed) { this.seed = seed; this.st = STAGE; this.tr = new Track(STAGE, seed); this.reset(); }
  reset() {
    const t = this.tr; this.r = RNG(this.seed * 31 + 5); this.t = 0; this.tick = 0; this.ev = [];
    this.p = { s: 40, x: .75 - t.half, v: 0, vx: 0, a: 0, st: 0, lean: 0, lv: 0, pitch: 0, pv: 0, zf: 0, zfv: 0, zr: 0, zrv: 0, yo: 0, yv: 0, slip: 0, hang: 0, up: 1, tuck: 0, brake: 0, gear: 1, rpm: .2, hp: 100, down: 0, inv: 0, wall: 0, wob: 0, draft: 0, L: 2.15, W: .6, me: true }; this.order = 0; this.lead = 0; this.led = 0; this.splits = 0;
    this.cars = []; this.front = 170; this.slot = 0; this.over = null; this.ch = 1; this.G = 0; this.grip = 1; this.rain = 0;
    this.civ = 0; this.walls = 0; this.falls = 0; this.hits = 0; this.tech = 6; this.dodge = 0; this.near = 0; this.top = 0; this.combo = 0; this.comboT = 0; this.ye = 0; this.yeT = 0; this.lost = 0; this.side = 0; this.far = 0; this.wave = 0;
    const e = this.e = this.mk('apex', 0, 3, 0); e.foe = 1; e.s = -900; e.on = 0; this.ef = 0; e.act = null; e.think = 2.4; e.smoke = 0;
    this.mem = { brake: .5, follow: .5, right: .5, seen: {} }; this.sup = []; while (this.front < 700) this.spawn();
  }
  emit(k, o) { this.ev.push({ k, ...o }); }
  mk(type, s, lane, v) { const T = TYPES[type], c = { type, L: T.L, W: T.W, H: T.H, m: T.m, s, x: this.tr.laneX(lane), lane, to: lane, v, v0: v, a: 0, vx: 0, lt: 1 + this.r() * 3, bl: 0, brake: 0, yaw: 0, yv: 0, col: 0, sd: this.r(), cop: 0, spun: 0, inv: 0, slow: 0 }; this.cars.push(c); return c; }
  spawn() {
    const st = this.st, tr = this.tr, n = this.slot++, r = this.r, s = this.front, k = tr.sec(s).k, gp = s < 1600 ? 56 : s < 4690 ? 82 : s < 6690 ? 90 : s < 8310 ? 86 : 140, f = tr.fork(s); this.front += gp * (.55 + r() * .9) * (n < 4 ? 1.3 : 1);
    if (s > tr.len + 500) return; const q = r(); let type = q < .2 ? 'kei' : q < .52 ? 'sedan' : q < .72 ? 'suv' : q < .92 ? 'truck' : 'sports';
    let lane = Math.floor(r() * st.lanes); if (type === 'truck' && lane === 3) lane--; const T = TYPES[type], v = lerp(T.v[0], T.v[1], r()) * (f && lane >= 2 ? 1.15 : 1);
    for (let i = 0; i < st.lanes; i++) { const l = (lane + i) % st.lanes; if (this.cars.every(c => Math.abs(c.s - s) > (c.L + T.L) / 2 + (c.lane === l || c.to === l ? 9 : 0) || c.lane !== l && c.to !== l) && !this.full(s, T.L, l, null)) { const c = this.mk(type, s, l, v); c.col = Math.floor(r() * 8); break; } }
    for (const m of tr.merges) if (!m.done && s > m.a) { m.done = 1; for (let i = 0; i < 3; i++) { const c = this.mk(['sedan', 'kei', 'suv'][i], m.a + 20 + i * 52, 0, 24); c.lane = c.to = -1; c.x = tr.laneX(0) - st.lw; c.v0 = 25 + i * 2; c.bl = 1; c.col = i * 3; } }
  }
  full(s, L, lane, self, span = 13) { let m = 1 << lane; for (const c of this.cars) if (c !== self && !c.foe && !c.pol && Math.abs(c.s - s) < (c.L + L) / 2 + span) { if (c.lane >= 0) m |= 1 << c.lane; if (c.to >= 0) m |= 1 << c.to; } const n = this.st.lanes; if (m === (1 << n) - 1) return true; const f = this.tr.fork(s + 40) || this.tr.fork(s); return !!f && ((m & 3) === 3 && lane < 2 || (m & 12) === 12 && lane > 1); }
  /* すき間走行: 白線の上にいれば、その白線の番号(1..3)。車と車の間を抜けている状態 */
  onLine(x, s) { const j = Math.round((x + this.tr.W / 2) / this.st.lw), X = j * this.st.lw - this.tr.W / 2; return j > 0 && j < this.st.lanes && Math.abs(x - X) < .8 && !(j === 2 && (this.tr.fork(s) || this.tr.fork(s + 60))) ? j : 0; }
  /* 手を離した時の落ち着き先: 車線の中央か、車と車の間。前をふさぐ車の真後ろより、空いたすき間を選ぶ */
  rest(p) {
    const tr = this.tr, lw = this.st.lw, W = tr.W / 2, B = []; for (const c of this.cars) { if (c.foe && !this.lead) continue; const d = c.s - p.s, r = p.v - c.v; if (d > -(c.L + p.L) / 2 - 2 && d < 16 + Math.max(0, r) * 1.6) B.push(c); }
    let bx = p.x, bs = 1e9; for (let j = 1; j < this.st.lanes * 2; j++) { let X = j * lw / 2 - W; const line = j % 2 === 0; if (Math.abs(X - p.x) > 1.9 || line && !this.onLine(X, p.s)) continue;
      let l = -1e9, r = 1e9, hit = 0; for (const c of B) { const x = c.x + c.vx * .3; if (Math.abs(x - X) < (c.W + p.W) / 2 + .08) hit = 1; if (x < X) l = Math.max(l, x + c.W / 2); else r = Math.min(r, x - c.W / 2); }
      if (line && l > X - 2.2 && r < X + 2.2) X = clamp((l + r) / 2, X - .55, X + .55); const q = Math.abs(X - p.x) + hit * 1.5 + (line && !B.length ? .15 : 0); if (q < bs) { bs = q; bx = X; } }
    return bx; }
  laneOf(x) { return clamp(Math.floor((x + this.tr.W / 2) / this.st.lw), 0, this.st.lanes - 1); }
  leader(c, lane) { let b = null, g = 1e9; for (const o of this.cars) if (o !== c && !o.foe && (o.lane === lane || o.to === lane) && o.s > c.s) { const d = o.s - c.s - (o.L + c.L) / 2; if (d < g) { g = d; b = o; } } const p = this.p; if (p.s > c.s && !p.down && Math.abs(p.x - this.tr.laneX(lane)) < 1.5) { const d = p.s - c.s - (p.L + c.L) / 2; if (d < g) { g = d; b = p; } } return [b, g]; }
  clear(c, l) { const p = this.p, e = this.e; if (this.full(c.s, c.L, l, c, 9)) return false; for (const o of this.cars) if (o !== c && (o.lane === l || o.to === l)) { const d = o.s - c.s, g = Math.abs(d) - (o.L + c.L) / 2, cl = d > 0 ? c.v - o.v : o.v - c.v; if (g < 7 + Math.max(0, cl) * 1.5) return false; } for (const q of [p, e]) { const d = c.s - q.s; if (Math.abs(q.x - this.tr.laneX(l)) < 2.4 && d > -12 && d < 12 + Math.max(0, q.v - c.v) * 1.5) return false; } return true; }
  /* 一般車: 車間を保って走り、サイレンを聞くと道をあける */
  ai(dt) {
    const p = this.p, st = this.st, tr = this.tr, pl = this.laneOf(p.x), ln = this.onLine(p.x, p.s);
    this.cars = this.cars.filter(c => c.foe || c.pol || c.s > p.s - 120 && c.s < p.s + 1300);
    for (const c of this.cars) {
      if (c.foe) continue; if (c.pol) { this.support(c, dt); continue; }
      const d = c.s - p.s, hear = d > -5 && d < (this.yeT > 0 ? 330 : 110) && p.v > 20;
      /* 白バイが白線の上に来ると、両側の車が少しずつ外へ寄ってすき間を広げる */ c.off = hear && ln && c.to === c.lane && (c.lane === ln - 1 || c.lane === ln) ? (c.lane === ln ? 1 : -1) * (this.yeT > 0 ? .5 : .3) : hear ? c.off || 0 : 0; let v0 = c.v0; if (this.order && d > 2 && d < 260) v0 = Math.max(v0, 46); /* 停止命令のあとは、応援が前の一般車を先へ逃がす */ else if (hear && this.yeT > 0) v0 *= .82; if (c.slow > 0) { c.slow -= dt; v0 *= .5; } if (c.spun > 0) { c.spun -= dt; v0 = 5; }
      const [ld, g] = this.leader(c, c.to), gg = Math.max(.6, g), dv = ld ? c.v - ld.v : 0, sst = 2.5 + Math.max(0, c.v * 1.05 + c.v * dv / 5.2); let a = 1.9 * (1 - (c.v / v0) ** 4 - (ld ? (sst / gg) ** 2 : 0));
      if (c.lane === -1) { const m = tr.merges.find(m => c.s < m.b && c.s > m.a - 300); if (m && m.b - c.s < 110 && c.to === -1) a = Math.min(a, -(c.v * c.v) / (2 * Math.max(5, m.b - 95 - c.s))); }
      c.a = clamp(a, -8, this.order ? 5 : 2.2); c.brake = c.a < -1 ? 1 : 0; c.lt -= dt; const lim = tr.fork(c.s + 60) || tr.fork(c.s);
      if (hear && !ln && !c.yl && c.lane >= 0 && c.to === c.lane && (this.yeT > 0 ? Math.abs(c.lane - pl) < 1 : c.lane === pl && c.sd < .32)) { c.yl = 1; for (const q of c.lane < 2 ? [-1, 1] : [1, -1]) { const l = c.lane + q; if (l < 0 || l > 3 || lim && (l > 1) !== (c.lane > 1)) continue; if (this.clear(c, l)) { c.want = l; c.wt = this.yeT > 0 ? .15 : .5; c.bl = q; c.fast = 1; break; } } }
      if (c.yl && c.s < p.s - 10) c.yl = 0;
      if (c.to === c.lane && c.want == null && c.lt < 0 && !c.spun) { c.lt = .7 + c.sd; const slow = ld && ld.v < c.v0 - 2 && g < 34; let k = 0; if (c.lane === -1) k = 1; else if (slow || this.r() < .02) k = this.r() < .5 ? 1 : -1; for (const q of k ? (c.lane === -1 ? [1] : [k, -k]) : []) { const l = c.lane + q; if (l < 0 || l >= st.lanes || lim && (l > 1) !== (c.lane > 1) && c.lane >= 0) continue; if (this.clear(c, l)) { c.want = l; c.wt = .9; c.bl = q; break; } } }
      if (c.want != null) { c.wt -= dt; if (c.wt < 0) { if (this.clear(c, c.want)) c.to = c.want; c.want = null; if (c.to === c.lane && c.lane >= 0) c.bl = 0; } }
      if (c.to !== c.lane && Math.abs(c.x - tr.laneX(c.to) - (c.off || 0)) < .15) { c.lane = c.to; c.bl = 0; c.fast = 0; c.lt = 2.5 + c.sd * 4; }
    }
    for (const c of this.cars) if (!c.foe && !c.pol && c.s > p.s && c.s < p.s + 420 && c.lane >= 0 && c.slow <= 0 && this.full(c.s, c.L, c.lane, c, 7)) { let b = c; for (const o of this.cars) if (!o.foe && !o.pol && o.slow <= 0 && Math.abs(o.s - c.s) < 20 && o.s < b.s) b = o; b.slow = 1.6; }
  }
  /* 先の空き具合で車線に点を付ける */
  pick(c, look, bias) { let b = c.to, bs = -1e9; const f = this.tr.fork(c.s + 70) || this.tr.fork(c.s); for (let l = 0; l < 4; l++) { if (f && (l > 1) !== (c.x > 0) && c.s > f.a - 16) continue; let g = look, sd = 0; const X = this.tr.laneX(l); for (const o of this.cars) { if (o === c || c.pol && o.foe) continue; if (Math.abs(o.x - X) > (o.W + c.W) / 2 + .35 && !(o.to === l && o.to !== o.lane)) continue; const d = o.s - c.s - (o.L + c.L) / 2; if (d > 0) g = Math.min(g, d + (o.v - c.v) * .6 + Math.max(0, o.v - 20) * 1.2); else if (d > -(o.L + c.L) - 3) sd = 1; } const sc = g - Math.abs(X - c.x) * 5 - sd * 240 + (bias ? bias(X, l) : 0); if (sc > bs) { bs = sc; b = l; } } return b; }
  drive(c, vt, up, dt, look, bias) {
    c.lt -= dt; if (c.lt < 0) { c.lt = .14; c.to = this.pick(c, look, bias); }
    let g = 1e9, o = null; for (const q of this.cars) if (q !== c && !(c.pol && q.foe) && !(c.foe && q.pol) && Math.abs(q.x - c.x) < (q.W + c.W) / 2 + .15 && q.s > c.s) { const d = q.s - c.s - (q.L + c.L) / 2; if (d < g) { g = d; o = q; } }
    if (o) vt = Math.min(vt, o.v + Math.sqrt(Math.max(0, g - 2) * 26)); c.a = clamp((vt - c.v) * 2.2, -16, up); c.lane = this.laneOf(c.x);
  }
  /* ---------- 暴走車: 状況を見て手を選び、効いた手を覚える ---------- */
  foe(dt) {
    const e = this.e, p = this.p, tr = this.tr, g = this.gap = e.s - p.s, ch = this.ch, near = g > 0 && g < 38, dx = p.x - e.x, same = Math.abs(dx) < 1.5, weak = 1 - this.G * .0012;
    let vt = VB[ch] * weak, up = 8.5, bias = null; e.brake = 0;
    /* 離れたら早めに速度を緩め、追いつける距離を保つ */ if (g > 40) vt = Math.min(vt * lerp(1, .68, clamp((g - 40) / 90, 0, 1)), Math.max(p.v * lerp(.98, .8, clamp((g - 40) / 100, 0, 1)), 26)); else if (g < 14 && g > -12) vt += 4; if (g < -4) vt += 9;
    if (ch === 6) vt = this.order ? Math.min(vt, lerp(44, 14, clamp((this.G - 75) / 25, 0, 1))) : lerp(vt, 44, clamp((this.G - 55) / 20, 0, 1)); /* 追い詰められるほど速度が落ちる */ if (p.down) vt = Math.min(vt, 42);
    /* 前をふさがれると抜けない。白バイが速度を落とすと、対象も落とすしかない */ this.led = Math.max(0, this.led - dt); if (p.down) this.lead = this.led = 0; if (this.lead) { vt = Math.min(vt, p.v + (-g - 7.5) * .7); e.act = null; } if (this.led) e.lt = .3;
    vt = Math.min(vt, Math.sqrt(23 * (.55 + .45 * this.grip) / Math.max(1e-5, Math.abs(tr.at(e.s + 55).k))));
    /* 分岐: 相手の位置を見て反対側へ。ときどき直前まで逆を向く */
    const f = tr.forks.find(f => e.s > f.a - 300 && e.s < f.a); if (f) { if (!f.side) { const away = p.x > 0 ? -1 : 1; f.side = this.r() < .5 + .35 * this.mem.follow ? away : -away; f.fe = g < 70 && this.r() < .55; f.say = 0; } const sd = f.fe && e.s < f.a - 105 ? -f.side : f.side; if (!f.say && e.s > f.a - (f.fe ? 100 : 230)) { f.say = 1; this.emit('act', { a: f.side < 0 ? 'forkL' : 'forkR' }); } if (e.act && e.act.k !== 'brake') e.act = null; bias = X => X * sd > 0 ? 190 : 0; }
    const fk = tr.fork(p.s); if (fk && fk.side && !fk.seen && p.s > fk.a + 40) { fk.seen = 1; const ok = p.x * fk.side > 0; this.mem.follow = lerp(this.mem.follow, ok ? 1 : 0, .4); if (ok) { this.skill(1.5); this.emit('dodge', { t: '同じルートに食らいついた' }); } }
    /* 行動の選択 */
    e.think -= dt; if (this.lead && e.think < 0 && !e.act && !this.over) { /* 横へ逃げようとする */ e.think = 3.4 + this.r() * 1.6; const l0 = this.laneOf(e.x), sd = p.x > e.x ? -1 : 1; if (e.v > 20) for (const l of [l0 + sd, l0 - sd]) if (l >= 0 && l < 4 && !this.cars.some(c => c !== e && Math.abs(c.s - e.s) < (c.L + e.L) / 2 + 5 && Math.abs(c.x - tr.laneX(l)) < 2)) { e.to = l; this.emit('act', { a: 'lane' }); break; } }
    if (!this.lead && !e.act && !f && e.think < 0 && !this.over) {
      const u = [], R = () => this.r() * .55, m = this.mem, tk = this.cars.find(c => !c.pol && !c.foe && c.type === 'truck' && c.s > e.s + 45 && c.s < e.s + 170 && c.lane >= 0);
      if (near) { u.push(['sprint', .5 + (g < 16 ? .25 : 0) + R()]); if (same && g > 7 && p.v > e.v - 6) u.push(['brake', .35 + m.brake * .6 + R()]); u.push(['lane', .35 + (same ? .2 : 0) + R()]); if (ch > 2) u.push(['weave', .25 + (g < 22 ? .15 : 0) + R()]); if (tk && !tr.fork(tk.s)) u.push(['shield', .5 + (same ? .25 : 0) + R()]); }
      else if (g > -7 && g <= 0 && Math.abs(dx) < 5) { u.push(['ram', .75 + R()], ['sprint', .3 + R()], ['brake', .3 + R()]); } else u.push(['none', .5], ['sprint', g < 60 ? .2 + R() : 0]);
      for (const q of u) if (q[0] === m.last) q[1] -= .32; u.sort((a, b) => b[1] - a[1]); const k = u[0][0]; m.last = k; e.think = lerp(3.6, 1.7, (ch - 2) / 4) * (.7 + this.r() * .7);
      if (k !== 'none') { const T = { sprint: 2.5, brake: 1.35, lane: .9, weave: 2.1, shield: 5, ram: 1.1 }[k]; e.act = { k, t: T, T, g0: g, same, hits: this.hits, x0: p.x, tk, d: this.r() < .5 ? -1 : 1 }; if (k !== 'shield') this.emit('act', { a: k }); }
    }
    /* 前へ出ようとする白バイが横にいる間は、そちらへ寄らない */ if (this.order && !this.lead && g < 18 && g > -14) { e.act = null; e.think = Math.max(e.think, .8); vt -= 4; bias = X => Math.abs(X - e.x) > 1.2 && (X - e.x) * dx > 0 || Math.abs(X - p.x) < 2.3 ? -400 : 0; }
    const A = e.act; if (A) { A.t -= dt; const q = A.T - A.t;
      if (A.k === 'sprint') { const q = clamp(1 - (g - 25) / 40, 0, 1); vt += (ch === 3 ? 10 : 7) * q; up = 8.5 + 3 * q; }
      if (A.k === 'brake') { if (q < .42) { e.brake = Math.sin(this.t * 60) > 0 ? 1 : 0; } else if (e.v > 22) { vt = 18; e.brake = 1; } }
      if (A.k === 'lane') bias = X => Math.abs(X - A.x0) > 1.8 ? 140 : 0;
      if (A.k === 'weave') { const w = Math.floor(q / .52) % 2 ? A.d : -A.d; bias = X => (X - e.x) * w > .8 && Math.abs(X - e.x) < 5 ? 170 : 0; }
      if (A.k === 'ram') { bias = X => -Math.abs(X - p.x) * 45; vt = p.v; }
      if (A.k === 'shield') { const c = A.tk, d = c.s - e.s; if (!this.cars.includes(c) || d < 12) A.t = 0; else { const go = d < 13 + (e.v - c.v) * .62; if (go && !A.go) { A.go = 1; this.emit('act', { a: 'lane' }); } bias = go ? X => Math.abs(X - c.x) < 1.7 ? -900 : 0 : X => Math.abs(X - c.x) < 1.7 ? 420 : 0; } }
      if (A.t <= 0) { const hit = this.hits > A.hits; if (A.k === 'brake' && A.same && A.g0 < 38) { this.mem.brake = clamp(this.mem.brake + (hit ? .3 : -.18), 0, 1); if (!hit && !this.p.down) { this.dodge++; this.skill(1.5); this.emit('dodge', { t: '急減速をかわした' }); } } if (A.k === 'shield' && A.go && !hit && g < 45) { this.dodge++; this.skill(1.5); this.emit('dodge', { t: 'トラックの罠を見切った' }); } if (A.k === 'ram' && !hit) { this.dodge++; this.skill(1); this.emit('dodge', { t: '体当たりを回避' }); } e.act = null; } }
    if (this.over === 'clear') return; this.drive(e, vt, up, dt, 260, bias); if (A && A.k === 'brake' && A.T - A.t > .42) e.a = Math.max(e.a, -11.5); if (e.a < -4) e.brake = 1;
    /* 追い詰め度 */
    const side = fk && (p.x > 0) !== (e.x > 0); this.side = 0; if (!this.over && !p.down && e.on) { let r = 0; if (!side) { r = g > 0 ? 1.25 * clamp(1 - (g - 20) / 100, 0, 1) : g > -9 ? .8 : 0; if (this.ch === 6) { const al = Math.abs(g) < 11 && Math.abs(dx) < 6; /* 1: 並んで停止命令 */ if (this.G < 75) { if (al) { this.side = 1; r = 8; } else r = g > -14 && g < 32 ? 4 : this.G < 60 ? r * 1.6 : 0; } else { if (!this.order) { this.order = 1; this.emit('order', {}); } this.side = al ? 1 : 0; r = al ? 2.1 : g > 0 && g < 20 && Math.abs(dx) < 6 ? 1.1 : 0; }
        /* 2: 横に付き続けると観念して止まる。前に出てふさぐと早く、そこでブレーキを使うとさらに早い */ this.lead = this.order && g < -3.4 && g > -38 && Math.abs(dx) < 3 ? 1 : 0; if (this.lead) { if (!this.led) this.emit('lead', {}); this.led = 1.2; r = 3.4 + 3.6 * p.brake; } } } else this.lead = 0; this.G = clamp(this.G + (r > 0 ? r : g > 110 ? -.35 : 0) * dt, 0, this.order ? 100 : this.ch === 6 ? 75 : 60); this.split = !!side; }
    if (this.G >= 100 && !this.over) this.end('clear');
    /* 見失い */
    if (!this.over && e.on && g > 330) { this.lost += dt; if (this.lost > 9) this.end('lost'); } else this.lost = Math.max(0, this.lost - dt * 2); this.far = g > 130 ? this.far + dt : 0; if (this.far > 4 && this.far < 4 + dt * 1.5) this.emit('far', {});
    if (!this.over && p.s > tr.len) this.end('lost');
  }
  /* 応援パトカー: 前をふさぐ車と、反対側から挟む車 */
  support(c, dt) {
    const e = this.e, p = this.p; if (this.over === 'clear') { const T = this.sf - (c.role === 1 ? 9 : c.role === 2 ? 17 : -20), d = T - c.s; c.a = clamp((Math.sqrt(Math.max(0, d) * 13) - c.v) * 3, -15, 6); c.brake = 1; c.to = 0; return; }
    const o = c.role ? -Math.sign(p.x - e.x) || 1 : 0, ts = c.role ? e.s - 1.5 - (this.G < 72 ? 13 : 0) - (c.role === 2 ? 5 : 0) : e.s + (this.order ? 70 : 34); let l = clamp(this.laneOf(e.x) + o, 0, 3); if (c.role && l === this.laneOf(e.x)) l = clamp(l - o, 0, 3);
    const vt = clamp(e.v + (ts - c.s) * .55, 12, 84); this.drive(c, vt, 13, dt, 130, X => -Math.abs(X - this.tr.laneX(l)) * 14 - (Math.abs(X - p.x) < 2 && Math.abs(c.s - p.s) < 14 ? 260 : 0)); c.brake = c.a < -3 ? 1 : 0;
  }
  callSup() { for (const [role, s, l, v] of [[1, this.p.s - 95, 0, 80], [0, this.e.s + 330, 2, 46], [1, this.p.s - 140, 3, 80]]) { const c = this.mk('sedan', s, l, v); c.cop = 3; c.pol = 1; c.role = role; if (this.sup.some(o => o.role === role)) c.role = 2; this.sup.push(c); } this.emit('sup', {}); }
  threat() { const p = this.p; let t = 9; for (const c of this.cars) { if (c.pol || c.foe && !c.on) continue; const d = c.s - p.s - (c.L + p.L) / 2, r = p.v - c.v; if (d < 0 || r < 7 || Math.abs(c.x - p.x) > (c.W + p.W) / 2 + .05) continue; t = Math.min(t, d / r); } return t; }
  /* 接近の見張り: このまま進むとぶつかる車と、左右の逃げ道を返す。横から入ってくる車も先読みする */
  look() { const p = this.p, tr = this.tr; let b = null; for (const c of this.cars) { if (c.pol || c.foe && (!c.on || this.side)) continue; const d = c.s - p.s - (c.L + p.L) / 2, r = p.v - c.v; if (d < -.5 || d > 110 || r < (c.foe ? 5 : 2)) continue; const w = (c.W + p.W) / 2 + .08, x0 = c.x - p.x, x1 = x0 + c.vx * .4 - p.vx * .18; if (Math.abs(x1) > w || Math.abs(x0) > w && c.vx * x0 >= 0 && p.vx * x0 <= 0) continue; const g = Math.max(0, d), t = g / Math.max(r, 5) * (c.foe ? 1.5 : 1); if (!b || t < b.t) b = { t, d: g, c, r }; }
    if (b) { const l = this.laneOf(p.x), free = n => { if (n < 0 || n >= this.st.lanes) return false; const X = tr.laneX(n), f = tr.fork(p.s + 30) || tr.fork(p.s); if (f && X * p.x < 0) return false; for (const c of this.cars) { const x = Math.abs(c.x + c.vx * .4 - X), L = (c.L + p.L) / 2 + 1; if (x > (c.W + p.W) / 2 + .2) continue; const q = c.s - p.s, q2 = q - (p.v - c.v) * .9; if (Math.min(q, q2) < L && Math.max(q, q2) > -L) return false; } return true; }; b.l = free(l - 1); b.r_ = free(l + 1); } return b; }
  skill(d) { this.tech = clamp(this.tech + d, 0, 20); }
  yelp() { if (this.ye > 0 || this.over || this.p.down) return false; this.ye = 7; this.yeT = 2.6; this.emit('yelp', {}); return true; }
  end(why) { if (this.over || this.god && why !== 'clear') return; this.over = why; this.endT = this.t; const e = this.e; if (why === 'clear') { this.G = 100; e.act = null; e.vs = e.v; e.xs = e.x; e.brake = 1; this.sf = e.s + e.v * e.v / 7; /* 路肩に寄って止まる位置 */ } this.emit('over', { why }); }
  hpc() { const h = this.p.hp; return h >= 99 ? 100 : Math.ceil(h); } // 画面に出す車体の残り。100と出るときは必ず満点にする（軽くかすった程度は無傷の扱い）
  hurt(d) { const p = this.p; if (this.over || this.god) return; p.hp = Math.max(0, p.hp - d * .52); this.combo = 0; }
  fall(sg, k = 1) { const p = this.p; if (p.down || p.inv > 0 || this.over) return; p.down = 1.7; p.ds = sg || 1; this.falls++; this.skill(-4); this.hurt(12 * k); this.emit('down', { sg }); if (p.hp <= 0) this.end('down'); }
  step(i) {
    const p = this.p, tr = this.tr, dt = DT, at = tr.at(p.s, this.tmp || (this.tmp = {})), e = this.e; this.t += dt; if (this.over) i = { st: 0, br: 0, tk: 0 }; this.rain = rainAt(p.s); this.grip = 1 - .3 * this.rain; this.ye = Math.max(0, this.ye - dt); this.yeT = Math.max(0, this.yeT - dt); if (i.ye) this.yelp();
    while (this.ch < 6 && p.s >= CHAP[this.ch].at && this.started) { this.ch++; this.emit('chap', { n: this.ch }); if (this.ch === 6) this.callSup(); }
    if (this.tick++ % 4 === 0) { this.ai(dt * 4); if (e.on) this.foe(dt * 4); while (this.front < p.s + 700) this.spawn(); }
    /* 暴走車の登場: 後ろから追い抜いていく */
    if (this.started && !e.on && this.t > this.started + 1.6) { e.on = 1; e.s = p.s - 120; e.v = Math.max(74, p.v + 34); e.x = tr.laneX(2); e.to = e.lane = 2; e.boost = 3.2; e.think = 5; this.emit('foe', {}); }
    const grip = this.grip; p.inv = Math.max(0, p.inv - dt); p.wob *= Math.exp(-dt * 2.2);
    /* ---- 縦: 出力 - 空気抵抗(速度の2乗) - 転がり。伏せると抵抗が減る。前走車の後ろはスリップストリーム */
    /* 衝突軽減: 伏せていない時は、前の車に迫ると自動で軽く減速する */ if (this.tick % 6 === 1) this.ttc = this.threat(); this.aeb = this.assist !== false && this.ttc < (i.tk ? .7 : 1.05) && this.started && !this.over; const g = e.s - p.s, foll = e.on && g > (this.order ? -45 : -9) && g < 75; this.ev_ = (this.ev_ ?? 50) + (e.v - (this.ev_ ?? 50)) * dt * 1.15; p.tuck += ((i.tk ? 1 : 0) - p.tuck) * Math.min(1, dt * 7); p.brake += (Math.max(i.br || 0, this.aeb ? clamp(1.35 - this.ttc, .35, .9) : 0) - p.brake) * Math.min(1, dt * (16 + 30 * (this.focus || 0)));
    let dr = 0; for (const c of this.cars) { const d = c.s - p.s; if (d > 3 && d < 42 && Math.abs(c.x - p.x) < 1.3) dr = Math.max(dr, (1 - d / 42) * (c.type === 'truck' ? 1 : .8)); } p.draft += (dr - p.draft) * dt * 4; const cd = lerp(.00128, .00083, p.tuck) * (1 - .38 * p.draft), drag = cd * p.v * p.v + .12;
    let th = i.th ?? 1; if (!i.br && !i.tk && foll && i.th === undefined && this.started) { const tv = this.order && g < -3.4 ? this.ev_ + clamp((g + (this.lead ? 11 : 4)) * .8, -6, 6) : Math.abs(g) < 6.5 ? this.ev_ + clamp(g * .35, -1.5, 1.5) : this.ev_ + clamp((g - 11) * .8, -5, 26); th = clamp((tv - p.v) * .8 + drag / 9, 0, 1); if (p.v > tv + 3) th = 0; }
    if (!this.started || i.br || this.aeb) th = 0; p.thr = th; const chs = e.on && !this.over ? 1 + .4 * clamp((g - 22) / 45, 0, 1) : 1; /* 離れているほど加速が伸びる */ let a = Math.min(9.4 * grip ** .5, 545 / Math.max(p.v, 6)) * chs * th * (p.hp < 30 ? .95 : 1) - drag - (th < .05 ? 1.6 + p.v * .012 : 0) - p.brake * (9.6 + p.v * .022) * grip * (this.lead ? .62 : 1) - p.slip * 2.2; if (this.started && p.v < 20 && !i.br && !p.down && !this.over) a = Math.max(a, 6.5);
    if (p.down) { p.down -= dt; a = -11 * grip; p.x += clamp(tr.laneX(this.laneOf(p.x)) - p.x, -1, 1) * dt; if (p.down <= 0) { p.down = 0; p.inv = 3; p.v = Math.max(p.v, 34); p.vx = 0; p.yo = p.yv = 0; p.lean = 0; let l = 0, bs = -1; for (let k = 0; k < 4; k++) { const f = tr.fork(p.s); if (f && (k > 1) !== (p.x > 0)) continue; let q = 200; for (const c of this.cars) if (Math.abs(c.x - tr.laneX(k)) < 2.2 && c.s > p.s - 14) q = Math.min(q, Math.abs(c.s - p.s)); if (q > bs) { bs = q; l = k; } } p.x = tr.laneX(l); this.emit('up', {}); } }
    if (this.over === 'clear') { const d = this.sf + 6.5 - p.s; a = clamp((Math.min(Math.max(p.v, 6), Math.sqrt(Math.max(0, d) * 6.5) + (d > 0 ? .2 : 0)) - p.v) * 5, -14, 4); p.brake = p.v > 1 ? .7 : 1; } else if (this.over) a = -7;
    p.a += (a - p.a) * Math.min(1, dt * 12); p.v = Math.max(0, p.v + a * dt); if (!this.started && p.v < .05) p.v = 0;
    /* ---- 横: ハンドル → 目標の横移動 → 必要な横加速度 → 車体を傾ける。g·tan(傾き) が曲がる力になる */
    const fz = this.focus || 0; p.st += (i.st - p.st) * Math.min(1, dt * (13 + 30 * fz)); /* 車線ごとの操作: はじくと1車線ずれ、その車線の中央に止まる。押し続けると自由に曲がれる */
    if (i.ln && !this.over && !p.down) { const from = p.tl ?? this.laneOf(p.x), l = clamp(from + i.ln, 0, this.st.lanes - 1); p.tl = l; i.ln = 0; } if (Math.abs(i.st) >= .08 || p.down || this.over) p.tl = null;
    const v = p.v, cen = at.k * v * v, gu = tr.gust(p.s), wf = gu ? gu.f * (.7 + .3 * Math.sin(this.t * 7)) * .8 : 0; let vt = p.st * Math.min(v * .4, 3.4 + v * .1) * (1 - .26 * p.tuck) * (1 - p.slip * .35) * (1 + .3 * fz);
    if (Math.abs(i.st) < .08 && v > 14 && !this.over && this.assist !== false) { const fx = e.x + e.vx * .25, blk = this.order && g < -3.4 && g > -38 && Math.abs(fx - p.x) < 4.6 && !this.cars.some(c => !c.foe && !c.pol && c.s > p.s - 3 && c.s < p.s + 26 && Math.abs(c.x - fx) < 1.7), ln = p.tl != null && !blk, X = blk ? fx : ln ? tr.laneX(p.tl) : this.rest(p); /* 前に出たあとは、手を離すと対象の正面を保つ */ vt = ln ? clamp((X - p.x) * 3.2 - p.vx * .15, -8, 8) - p.drift * .9 || 0 : clamp((X - p.x) * (blk ? 2.2 : 1.5), -2.6, 2.6) - wf * .55; } { const F = tr.forks.find(f => p.s > f.a - 30 - v * 1.1 && p.s < f.b + 4); if (F && Math.abs(p.x) < 2.6 && !this.over) { const q = p.x < 0 ? -1 : 1, k = (2.6 - Math.abs(p.x)) / 1.6; if (vt * q < 2 && (p.s > F.a - 26 || Math.abs(i.st) < .3)) vt = q * (1 + k * 5); } } if (this.over === 'clear') { const X = -tr.half + 1.7, B = tr.half - 1.2; vt = clamp((clamp(X, -B, B) - p.x) * 2.2, -5, 5) * clamp(v / 4, 0, 1); }
    const lim = 14.5 * grip * (1 + .4 * fz), al = clamp((vt - p.vx) * lerp(4.2, 7.2, grip) * (1 + .5 * fz), -lim, lim), use = Math.hypot(cen + al * .8 / (1 + .5 * fz), p.brake * 10 + Math.max(0, a) * .5) / (13.6 * grip); p.slip += (clamp((use - .92) * 1.7, 0, 1) - p.slip) * dt * (use > .92 ? 5 : 3); if (!p.down) p.vx += al * dt * (1 - p.slip * .35); p.drift = (p.drift || 0) + ((-cen * .14 * (1 + p.slip) + wf) - (p.drift || 0)) * dt * 3; p.x += (p.vx + p.drift * Math.min(1, v / 25)) * dt * (p.down ? .3 : 1); p.s += v * Math.cos(clamp(p.yo, -.9, .9) * .4) * dt * (1 + p.x * -at.k);
    if (v < 1.5 && !this.started) p.vx = 0; const lt = p.down ? 1.42 * p.ds : clamp(Math.atan((cen + al) / GRV), -.98, .98) * clamp(v / 9, 0, 1) + (v < 3 ? .075 : 0); p.lv += ((lt - p.lean) * (p.down ? 60 : 92) - p.lv * (p.down ? 12 : 15.5)) * dt; p.lean += p.lv * dt;
    p.yv += (-p.yo * 30 - p.yv * 6 * grip + p.slip * Math.sign(cen + al) * 5 + Math.sin(this.t * 34) * p.wob * 30) * dt; if (p.down) p.yv += p.ds * dt * 9; p.yo += p.yv * dt; p.yaw = Math.atan2(p.vx, Math.max(v, 12)) * .9; p.hang += (clamp(p.lean * 1.5, -1, 1) - p.hang) * dt * 5.5; const up = this.over ? 1 : clamp(.42 + p.brake * .75 - p.tuck * 1.05 - (v / 90) * .22 + (v < 12 ? .5 : 0), 0, 1); p.up += (up - p.up) * dt * 5;
    /* ---- 姿勢: 加速で前が浮き、減速で沈む。サスペンションは前後別のばね */
    const pt = p.down ? 0 : clamp(a > 6.5 && v < 46 && v > 6 ? (a - 6.5) * .05 : 0, 0, .14) + (p.brake > .5 && v > 25 ? -.028 * grip : 0); p.pv += ((pt - p.pitch) * 60 - p.pv * 11) * dt; p.pitch += p.pv * dt; const sec = tr.sec(p.s).k, ro = (sec === 'bridge' ? 1.35 : 1) * clamp(v / 30, 0, 2), jt = q => { const m = ((q % 40) + 40) % 40 - 20; return sec !== 'tunnel' && Math.abs(m) < v * dt * .5 + .01 ? 1 : 0; }, nz = q => Math.sin(q * 1.9) * .5 + Math.sin(q * 4.7 + 1.3) * .32 + Math.sin(q * 11.3) * .16;
    const Ff = -p.a * .85 + Math.abs(p.lean) * 6 + nz(p.s) * ro * 5.5, Fr = p.a * .7 + Math.abs(p.lean) * 6 + nz(p.s - 1.46) * ro * 5.5; if (jt(p.s)) { p.zfv += .42; this.emit('joint', {}); } if (jt(p.s - 1.46)) p.zrv += .42; p.zfv += (Ff - p.zf * 210 - p.zfv * 17) * dt; p.zf = clamp(p.zf + p.zfv * dt, -.045, .085); p.zrv += (Fr - p.zr * 230 - p.zrv * 18) * dt; p.zr = clamp(p.zr + p.zrv * dt, -.045, .08);
    /* ---- 壁 */
    const hw = p.W / 2 + .19; p.wall = Math.max(0, p.wall - dt); p.scr = 0; const L0 = -tr.half - tr.extra(p.s) + hw, R0 = tr.half - hw; let w = p.x < L0 ? -1 : p.x > R0 ? 1 : 0; const fh = tr.forkHalf(p.s); if (fh) { const f = tr.fork(p.s), m = fh + hw; if (Math.abs(p.x) < m) { const sd = p.x < 0 ? -1 : 1; if (p.s - f.a < 3 + v * dt * 2 && !p.inv) { this.emit('hit', { f: 1, x: p.x, s: p.s + 1 }); p.v *= .4; this.fall(sd, 1.2); } else w = -sd; p.x = sd * m; } }
    if (w) { if (!fh || Math.abs(p.x) > fh + hw + .1) p.x = clamp(p.x, L0, R0); const into = Math.max(0, (p.vx + (p.drift || 0)) * w); if (p.wall <= 0 && into > .9 && !p.down) { this.walls++; this.skill(-1.5); this.hurt(1.5 + into * .9); p.wob = Math.min(1, into / 7); this.emit('wall', { f: clamp(into / 8, .2, 1), w }); p.v *= .965; if (into > 13 && v > 30) this.fall(-w, .8); } p.scr = w; p.wall = .5; p.vx = -w * into * .45; p.drift = 0; }
    /* ---- 他車 */
    for (const c of this.cars) {
      if (c.boost > 0) { c.boost -= dt; c.a = c.s < p.s + 30 ? 4 : c.a; } c.v = Math.max(0, c.v + c.a * dt);
      if (c.foe && this.over === 'clear') { const q = this.t - this.endT; c.v = Math.max(0, c.vs - 3.5 * q); const X = -tr.half + 1.35, x0 = c.x; c.x += clamp((X - c.x) * 2.2, -5, 5) * dt * clamp(c.v / 5, 0, 1); c.vx = (c.x - x0) / dt; c.yaw *= 1 - dt * 3; c.a = c.v > .1 ? -3.5 : 0; c.brake = 1; c.s += c.v * dt; continue; }
      c.s += c.v * dt; const X = tr.laneX(c.to) + (c.off || 0), q = c.foe && this.led ? 4.6 : c.foe || c.pol ? 9.5 : c.fast ? 4 : 2.1; if (c.spun > 0) { c.x += c.vx * dt; c.vx *= 1 - dt * 1.2; } else if (!(c.lane === -1 && c.to === -1)) { const vq = clamp((X - c.x) * (q > 3 ? 4 : 1.6), -q, q); c.vx += (vq - c.vx) * Math.min(1, dt * (q > 5 ? 9 : 20)); c.x += c.vx * dt; }
      const lo = -tr.half - tr.extra(c.s) + c.W / 2, hi = tr.half - c.W / 2; if (c.x > hi) { c.x = hi; c.vx *= -.3; } if (c.x < lo && c.lane !== -1) { c.x = lo; c.vx *= -.3; } if (c.foe) { const h = tr.forkHalf(c.s); if (h && Math.abs(c.x) < h + 1.05) c.x = (c.x < 0 ? -1 : 1) * (h + 1.05); }
      c.yv += (-(c.spun > 0 ? c.yaw * 5 : c.yaw * 20) - c.yv * 3.5) * dt; c.yaw += c.yv * dt; c.inv = Math.max(0, c.inv - dt); if (p.down || p.inv > 0 || this.over || c.foe && !c.on) { c.pd = p.s - c.s; continue; }
      const ds = p.s - c.s; if (Math.abs(ds) > 14) { c.pd = ds; continue; } const ox = (p.W + c.W) / 2 - Math.abs(p.x - c.x), os = (p.L + c.L) / 2 - Math.abs(ds), rel = p.v - c.v;
      /* 味方のパトカーは白バイをよける */ if (c.pol) { if (ox > -.25 && os > -1) { const q = Math.sign(c.x - p.x) || 1; c.vx = q * 5; c.x += q * Math.max(0, ox + .05); } c.pd = ds; continue; }
      if (ox > 0 && os > 0) this.bump(c, ox, os, rel, ds); else if (os > 0 && !c.foe && !c.pol && c.pd < 0 && ds >= 0 && rel > 12 && c.inv <= 0) { const gp = -ox; if (gp < 1.7) { this.combo = Math.min(9, this.combo + 1); this.comboT = 3.2; this.near++; const both = this.cars.some(o => o !== c && !o.foe && Math.abs(o.s - p.s) < (o.L + p.L) / 2 + 5 && (o.x - p.x) * (c.x - p.x) < 0 && Math.abs(o.x - p.x) - (o.W + p.W) / 2 < 1.5); if (both) this.splits++; this.skill(both ? .8 : .35); this.emit('near', { both, combo: this.combo, side: Math.sign(c.x - p.x), g: gp, big: c.type === 'truck' }); } }
      if (os > 0 || c.pd === undefined || Math.abs(ds) > .5) c.pd = ds;
    }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; } if (!this.over && this.started) { if (p.draft > .25 && g < 45 && g > 0) this.skill(dt * .22); if (p.slip > .5) this.skill(-dt * .8); }
    const k = v * KMH; this.top = Math.max(this.top, k); let gr = 1; while (gr < 6 && k > GEAR[gr]) gr++; if (gr < p.gear && k > GEAR[gr] * .92) gr = p.gear; if (gr !== p.gear) { this.emit('shift', { up: gr > p.gear }); p.gear = gr; } const rp = v < 2 ? .16 + (i.rev || 0) : clamp((k - GEAR[gr - 1] * .5) / (GEAR[gr] - GEAR[gr - 1] * .5) * .76 + .24, .16, 1.02); p.rpm += (rp - p.rpm) * dt * 15;
  }
  bump(c, ox, os, rel, ds) {
    /* 転ぶのは、車の後ろへ真っすぐ強く突っ込んだ時だけ。角をかすめた時は横へ受け流し、軽い追突はふらつきと減速ですむ。対象の車とは触れても転ばない */
    const p = this.p, sg = Math.sign(p.x - c.x) || 1, front = ox > .5 && os < Math.abs(rel) * DT * 2.5 + .35, new_ = c.inv <= 0, civ = !c.foe && !c.pol;
    if (front) { if (ds < 0 !== rel > 0) { p.s = c.s + (ds < 0 ? -1 : 1) * ((p.L + c.L) / 2 + .02); return; } const J = Math.abs(rel); p.s = c.s + (ds < 0 ? -1 : 1) * ((p.L + c.L) / 2 + .03); if (rel > 0) p.v = Math.max(0, c.v - 1.5); else p.v += Math.min(4, J * .4); if (new_) { this.hits++; if (civ) this.civ++; c.v += rel * .18 / c.m; c.yv -= sg * J * .05 / c.m; this.emit('hit', { f: clamp(J / 26, .15, 1), x: p.x, s: p.s + 1, c, civ }); if (!c.foe && rel > 30) { if (civ && J > 20) c.spun = 1.6; this.fall(sg, c.foe ? .8 : 1); } else { this.hurt(c.foe ? 1 + J * .25 : 2 + J * .5); p.wob = Math.min(.9, .3 + J / 16); p.vx += sg * 3.2; this.skill(-1.5); } } c.inv = 1; }
    else { const rv = p.vx - c.vx, into = Math.max(0, -rv * sg); p.x += sg * ox; p.vx = c.vx + sg * (into * .5 + .6); if (new_) { this.hits++; if (civ) this.civ++; this.skill(-1.5); this.hurt(c.foe ? .8 + into * .3 : 1.5 + into * .7); p.wob = Math.min(.9, .2 + into / 12); this.emit('hit', { f: clamp(into / 12, .15, .7), x: (p.x + c.x) / 2, s: p.s, c, side: 1, civ }); if (!c.foe && into > 16) this.fall(sg, .8); } c.inv = .6; if (c.foe && this.e.act && this.e.act.k === 'ram') this.e.act.t = 0; } }
  /* 100点: 確保30 安全30 技術20 時間10 損傷10 */
  score() {
    const cl = this.over === 'clear', T = this.clock(), b = { cap: cl ? 30 : Math.round(this.G * .2), safe: Math.max(0, 30 - this.civ * 6), tech: Math.round(this.tech), time: cl ? clamp(10 - Math.max(0, Math.ceil((T - 194) / 3)), 0, 10) : 0, dmg: this.hpc() === 100 ? 10 : Math.min(9, Math.round(this.p.hp / 10)) }; if (!cl) { b.safe = Math.round(b.safe * this.G / 100); b.tech = Math.round(b.tech * this.G / 100); b.dmg = this.over === 'down' ? 0 : Math.round(b.dmg * this.G / 100); }
    b.total = b.cap + b.safe + b.tech + b.time + b.dmg; b.rank = b.total >= 100 ? 'SSS' : b.total >= 95 ? 'SS' : b.total >= 90 ? 'S' : b.total >= 80 ? 'A' : 'B'; return b; }
  clock() { return 13.6 + Math.max(0, (this.endT || this.t) - (this.started || this.t)); }
}
/* 自動運転: タイトルのデモと動作テスト用 */
class Bot { constructor(k = 1, seed = 1) { this.k = k; this.l = 1; this.t = 0; this.r = RNG(seed); this.lag = []; }
  safe(S, X, w0) { const p = S.p; let v = 120, near = 1e9; for (const c of S.cars) { if (c.foe) continue; const w = (c.W + p.W) / 2 + w0, tx = c.want != null ? S.tr.laneX(c.want) : S.tr.laneX(Math.max(0, c.to)), a = Math.min(c.x, c.lane < 0 ? c.x : tx) - w, b = Math.max(c.x, tx) + w; if (X < a || X > b) continue; const d = c.s - p.s - (c.L + p.L) / 2; if (d < -(c.L + p.L)) continue; near = Math.min(near, d); v = Math.min(v, c.v + Math.sqrt(2 * 6.5 * S.grip * Math.max(0, d - 3 - p.v * .08))); } return [v, near]; }
  go(S) { const p = S.p, tr = S.tr, e = S.e, g = e.s - p.s; if (!S.started) return { st: 0, br: 0, tk: 0 };
    if ((this.t -= DT) < 0) { this.t = lerp(.3, .06, this.k); let bs = -1e9; const f = tr.fork(p.s + 150) || tr.fork(p.s), fs = f && p.s < f.a ? (e.s > f.a - 60 ? Math.sign(e.x) : 0) : 0;
      for (let l = 0; l < 4; l++) { const X = tr.laneX(l); if (tr.fork(p.s + 12) && (l > 1) !== (p.x > 0)) continue; let [v, n] = this.safe(S, X, .3), m = 0; const sgn = Math.sign(X - p.x), need = Math.abs(X - p.x), tt = need / 7 + .25; for (const c of S.cars) { const w = (c.W + p.W) / 2 + .25, off = (c.x - p.x) * sgn; if (off + w < 0 || off - w > need || Math.abs(c.x - p.x) < w && need > .6 && (c.x - p.x) * sgn < 0) continue; if (Math.abs(X - c.x) < w && c.s > p.s + 40) continue; const d = c.s - p.s, L = (c.L + p.L) / 2 + 1.5, rel = p.v - c.v, d2 = d - rel * tt; if (Math.min(d, d2) < L && Math.max(d, d2) > -L && need > .5) m = 1; }
        let b = 0; const ex = Math.abs(X - e.x); if (S.order && g < 4) b = g < -4.5 ? (ex < 1.9 ? 260 : -ex * 20) : ex > 2.4 && ex < 5.6 ? 60 : -90; else if (S.ch === 6 && g < 30) b = ex > 2.4 && ex < 5.6 ? 90 : ex < 2 ? -120 : 0; else if (g < 60) b = ex < 1.8 ? (e.brake || g < 9 ? -90 : 30) : 0; if (fs) b += X * fs > 0 ? 400 : 0; const sc = Math.min(v, 92) * 4 + Math.min(n, 260) * .12 - need * 3 - m * 300 + (l === this.l ? 10 : 0) + b + (1 - this.k) * this.r() * 60; if (sc > bs) { bs = sc; this.l = l; } } }
    const X = tr.laneX(this.l), er = X - p.x, st = clamp(er * .55 - p.vx * .13, -1, 1), vs = this.safe(S, p.x, .1)[0]; let br = p.v > vs + 1.5 ? 1 : 0, tk = 0; if (e.on) { if (S.order && g < 12) { tk = g > -8 ? 1 : 0; if (S.lead && g < -6.5) br = 1; } else if (S.ch === 6 && g < 40) { const tv = e.v + clamp(g * .9, -8, 14); tk = p.v < tv - 1 ? 1 : 0; if (p.v > tv + 4) br = 1; } else tk = g > 20 + (1 - this.k) * 14 ? 1 : 0; if (Math.abs(e.x - p.x) < 1.5 && g > 0 && g < 30 && p.v - e.v > Math.max(1, (g - 5) * .55)) { br = 1; tk = 0; } } if (br) tk = 0; return { st: Math.abs(er) < .15 ? 0 : st, br, tk, ye: S.ye <= 0 && S.cars.some(c => !c.foe && !c.pol && c.s > p.s + 30 && c.s < p.s + 200 && Math.abs(c.x - p.x) < 2) ? 1 : 0 }; } }
if (typeof module !== 'undefined') module.exports = {};
