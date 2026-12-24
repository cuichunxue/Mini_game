/* 物理・交通AI・ライバル・覆面パトカー */
const KMH = 3.6, VMAX = 350 / 3.6, VNOS = 400 / 3.6;
const TYPES = {
  kei: { L: 3.4, W: 1.48, H: 1.65, m: .85, v: [25, 30] }, sedan: { L: 4.7, W: 1.8, H: 1.45, m: 1.45, v: [29, 37] }, suv: { L: 4.75, W: 1.9, H: 1.8, m: 1.9, v: [28, 36] },
  truck: { L: 10.4, W: 2.45, H: 3.5, m: 8, v: [24, 28] }, sports: { L: 4.5, W: 1.88, H: 1.24, m: 1.4, v: [44, 58] }, apex: { L: 4.85, W: 2.05, H: 1.4, m: 1.35, v: [70, 90] },
};
/* 目標: 0-100km/h 3.2秒 / 0-200 9秒 / 0-300 22秒 / 最高350 */
const ACC = [[0, 9.6], [12, 9.4], [27.8, 7.0], [40, 4.9], [55.6, 3.45], [70, 2.3], [83.3, 1.42], [92, .75], [97.2, 0]];
const accel = v => { for (let i = 1; i < ACC.length; i++) if (v < ACC[i][0]) { const a = ACC[i - 1], b = ACC[i]; return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0])); } return 0; };
const GEAR = [0, 95, 150, 205, 262, 318, 405];
const DT = 1 / 120;

class Sim {
  constructor(si, seed) { this.si = si; this.st = STAGES[si]; this.seed = seed; this.tr = new Track(this.st, seed); this.reset(); }
  reset() {
    const t = this.tr; this.r = RNG(this.seed * 31 + 5); this.t = 0; this.tick = 0; this.ev = [];
    this.p = { s: 0, x: t.laneX(1), v: 0, vx: 0, push: 0, yaw: 0, yo: 0, yv: 0, hp: 100, heat: 0, over: 0, nos: false, gear: 1, rpm: 0, slip: 0, st: 0, wall: 0, brake: 0, roll: 0, pitch: 0, a: 0, L: TYPES.apex.L, W: TYPES.apex.W, inv: 0, me: true };
    this.cars = []; this.front = 130; this.slot = 0; this.alert = 0; this.level = 1; this.cap = 0; this.chase = null; this.act = null; this.calm = 6; this.esc = 0; this.chaseT = 0;
    this.top = 0; this.bonus = 0; this.combo = 0; this.comboT = 0; this.near = 0; this.evade = 0; this.beat = 0; this.over = null; this.rank = 1; this.hits = 0;
    this.rivals = []; for (let i = 0; i < this.st.rivals; i++) { const c = this.mk('apex', 16 + i * 13, (i * 2) % this.st.lanes, 0); c.rival = i + 1; c.v0 = this.st.rv * (1 + i * .035); c.col = 1 + i; this.rivals.push(c); }
    while (this.front < 650) this.spawn();
  }
  emit(k, o) { this.ev.push({ k, ...o }); }
  mk(type, s, lane, v) { const T = TYPES[type], c = { type, L: T.L, W: T.W, H: T.H, m: T.m, s, x: this.tr.laneX(lane), lane, to: lane, v, v0: v, a: 0, vx: 0, lt: 1 + this.r() * 3, bl: 0, blT: 0, brake: 0, yaw: 0, yv: 0, col: 0, sd: this.r(), cop: 0, spun: 0, seen: 0, inv: 0, slow: 0 }; this.cars.push(c); return c; }
  /* 交通の生成: コース位置ごとの乱数なので、同じシードなら同じ配置になる */
  spawn() {
    const st = this.st, tr = this.tr, n = this.slot++, r = RNG(this.seed * 1009 + n * 7717), f = tr.fork(this.front), jam = tr.jams.some(j => this.front > j.a - 60 && this.front < j.b);
    const s = this.front; this.front += st.gap * (jam ? .55 : 1) * (.55 + r() * .9) * (n < 5 ? 1.5 : 1);
    if (s > tr.len + 500) return;
    const q = r(); let type = q < .2 ? 'kei' : q < .56 ? 'sedan' : q < .74 ? 'suv' : q < .9 ? 'truck' : 'sports'; if (st.id === 1 && type === 'truck' && r() < .4) type = 'sedan';
    let lane = Math.floor(r() * st.lanes); if (type === 'truck' && lane === st.lanes - 1) lane--; if (type === 'sports') lane = st.lanes - 1; else if (lane === st.lanes - 1 && r() < .45) lane--;
    const T = TYPES[type], v = lerp(T.v[0], T.v[1], r()) * (f && lane >= 2 ? 1.25 : 1), cr = r(), lead = n > 3;
    for (let k = 0; k < st.lanes; k++) { const l = (lane + k) % st.lanes; if (this.cars.every(c => Math.abs(c.s - s) > (c.L + T.L) / 2 + (c.lane === l || c.to === l ? 9 : 0) || c.lane !== l && c.to !== l) && !this.full(s, T.L, l, null)) { lane = l; const c = this.mk(type, s, l, v); c.v0 = v; c.col = Math.floor(r() * 8); if (lead && (type === 'sedan' || type === 'suv') && cr < st.cop * (f && l >= 2 ? 5 : 2.2)) { c.cop = 1; c.keen = r() < .8; } break; } }
    for (const m of tr.merges) if (!m.done && s > m.a) { m.done = 1; for (let i = 0; i < 3; i++) { const c = this.mk(['sedan', 'kei', 'suv'][i], m.a + 20 + i * 52, 0, 24); c.lane = c.to = -1; c.x = tr.laneX(0) - st.lw; c.v0 = 25 + i * 2; c.bl = 1; c.col = i * 3; } }
  }
  /* その位置に車を置くと全車線がふさがるか */
  full(s, L, lane, self, span = 13) { let m = 1 << lane; for (const c of this.cars) if (c !== self && !c.rival && c.cop < 2 && Math.abs(c.s - s) < (c.L + L) / 2 + span) { if (c.lane >= 0) m |= 1 << c.lane; if (c.to >= 0) m |= 1 << c.to; } const n = this.st.lanes; if (m === (1 << n) - 1) return true; const f = this.tr.fork(s + 40) || this.tr.fork(s); return !!f && n === 4 && ((m & 3) === 3 && lane < 2 || (m & 12) === 12 && lane > 1); }
  laneOf(x) { return clamp(Math.floor((x + this.tr.W / 2) / this.st.lw), 0, this.st.lanes - 1); }
  leader(c, lane) { let b = null, g = 1e9; for (const o of this.cars) if (o !== c && (o.lane === lane || o.to === lane) && o.s > c.s) { const d = o.s - c.s - (o.L + c.L) / 2; if (d < g) { g = d; b = o; } } const p = this.p; if (c.cop < 2 && p.s > c.s && Math.abs(p.x - this.tr.laneX(lane)) < 1.9) { const d = p.s - c.s - (p.L + c.L) / 2; if (d < g) { g = d; b = p; } } return [b, g]; }
  ai(dt) {
    const p = this.p, st = this.st, tr = this.tr;
    this.cars = this.cars.filter(c => c.rival || c.cop > 1 || c.s > p.s - 130 && c.s < tr.len + 900 && c.s < p.s + 1100);
    for (const c of this.cars) {
      if (c.rival) { this.race(c, dt); continue; } if (c.cop > 1) { this.hunt(c, dt); continue; }
      let v0 = c.v0; for (const j of tr.jams) if (c.s > j.a - 40 && c.s < j.b) v0 = Math.min(v0, 19 + c.sd * 4); if (c.slow > 0) { c.slow -= dt; v0 *= .45; } if (c.spun > 0) { c.spun -= dt; v0 = 4; }
      const [ld, g] = this.leader(c, c.to), gg = Math.max(.6, g), dv = ld ? c.v - ld.v : 0, sst = 2.5 + Math.max(0, c.v * 1.05 + c.v * dv / 5.2); let a = 1.9 * (1 - (c.v / v0) ** 4 - (ld ? (sst / gg) ** 2 : 0));
      if (c.lane === -1) { const m = tr.merges.find(m => c.s < m.b && c.s > m.a - 300); if (m && m.b - c.s < 110 && c.to === -1) a = Math.min(a, -(c.v * c.v) / (2 * Math.max(5, m.b - 95 - c.s))); }
      c.a = clamp(a, -8, 2.2); c.brake = c.a < -1 ? 1 : 0;
      /* 車線変更: 指示器を出してから動く。プレイヤーの直前には割り込まない */
      c.lt -= dt; const lim = tr.fork(c.s + 60) || tr.fork(c.s);
      if (c.to === c.lane && !c.want && c.lt < 0 && !c.spun) {
        c.lt = .5 + c.sd; const slow = ld && ld.v < c.v0 - 2 && g < 34, idle = this.r() < .012 * st.id; let d = 0;
        if (c.lane === -1) d = 1; else if (slow || idle) d = this.r() < .5 ? 1 : -1;
        for (const q of d ? (c.lane === -1 ? [1] : [d, -d]) : []) { const l = c.lane + q; if (l < 0 || l >= st.lanes || lim && (l > 1) !== (c.lane > 1) && c.lane >= 0) continue; if (this.clear(c, l)) { c.want = l; c.wt = .85; c.bl = q; break; } }
      }
      if (c.want !== undefined && c.want !== null) { c.wt -= dt; if (c.wt < 0) { if (this.clear(c, c.want)) c.to = c.want; c.want = null; if (c.to === c.lane && c.lane >= 0) c.bl = 0; } }
      if (c.to !== c.lane && Math.abs(c.x - tr.laneX(c.to)) < .15) { c.lane = c.to; c.bl = 0; c.lt = 2.5 + c.sd * 4; }
    }
    /* 回避不能の壁を作らない: 横一列になりそうなら後ろの車を減速 */
    for (const c of this.cars) if (!c.rival && c.cop < 2 && c.s > p.s && c.s < p.s + 420 && c.lane >= 0 && c.slow <= 0 && this.full(c.s, c.L, c.lane, c, 7)) { let b = c; for (const o of this.cars) if (!o.rival && o.cop < 2 && o.slow <= 0 && Math.abs(o.s - c.s) < 20 && o.s < b.s) b = o; b.slow = 1.6; }
  }
  clear(c, l) { const p = this.p; if (this.full(c.s, c.L, l, c, 9)) return false; for (const o of this.cars) if (o !== c && (o.lane === l || o.to === l)) { const d = o.s - c.s, g = Math.abs(d) - (o.L + c.L) / 2, cl = d > 0 ? c.v - o.v : o.v - c.v; if (g < 7 + Math.max(0, cl) * 1.6) return false; } const d = c.s - p.s, pl = this.laneOf(p.x); if ((pl === l || Math.abs(p.x - this.tr.laneX(l)) < 2.4) && d > -14 && d < 12 + Math.max(0, p.v - c.v) * (this.st.id > 4 ? 1.35 : 1.8)) return false; return true; }
  /* ライバルと追跡車の車線選び: 先の空き具合で点を付ける */
  pick(c, look, bias) { let b = c.to, bs = -1e9; const f = this.tr.fork(c.s + 70) || this.tr.fork(c.s); for (let l = 0; l < this.st.lanes; l++) { if (f && (l > 1) !== (c.x > 0) && c.s > f.a - 25) continue; let g = look, sd = 0; const X = this.tr.laneX(l); for (const o of [...this.cars, this.p]) { if (o === c || o.me && c.cop > 1) continue; if (Math.abs(o.x - X) > (o.W + c.W) / 2 + .35) continue; const d = o.s - c.s - (o.L + c.L) / 2; if (d > 0) g = Math.min(g, d + (o.v - c.v) * .6 + Math.max(0, o.v - 20) * 1.2); else if (d > -(o.L + c.L) - 3) sd = 1; } const sc = g - Math.abs(X - c.x) * 5 - sd * 200 + (bias ? bias(X) : 0); if (sc > bs) { bs = sc; b = l; } } return [b, bs]; }
  drive(c, vt, up, dt, look) {
    c.lt -= dt; if (c.lt < 0) { c.lt = .16; [c.to] = this.pick(c, look, c.cop > 1 ? X => -Math.abs(X - this.p.x) * 3 : null); }
    let g = 1e9, o = null; for (const q of this.cars) if (q !== c && Math.abs(q.x - c.x) < (q.W + c.W) / 2 + .15 && q.s > c.s) { const d = q.s - c.s - (q.L + c.L) / 2; if (d < g) { g = d; o = q; } }
    if (!c.cop && this.p.s > c.s && Math.abs(this.p.x - c.x) < 2.1) { const d = this.p.s - c.s - 4.9; if (d < g) { g = d; o = this.p; } }
    if (o) { const safe = o.v + Math.sqrt(Math.max(0, g - 2) * 26); vt = Math.min(vt, safe); }
    c.a = clamp((vt - c.v) * 2.2, -16, Math.min(up, c.rival ? accel(c.v) * 1.12 + .3 : up)); c.brake = c.a < -2 ? 1 : 0; c.lane = this.laneOf(c.x);
  }
  race(c, dt) { const d = c.s - this.p.s; let v = c.v0 * (d > 260 ? .8 : d > 90 ? .93 : d < -220 ? 1.2 : d < -70 ? 1.1 : 1); v = Math.min(v, Math.sqrt(24 * this.st.grip ** .5 / Math.max(1e-5, Math.abs(this.tr.at(c.s + 60).k)))); if (c.s > this.tr.len) v = 45; if (c.spun > 0) { c.spun -= dt; v = 25; } this.drive(c, v, 9, dt, 230); }
  hunt(c, dt) {
    const p = this.p, g = p.s - c.s, cap = [84, 82, 86, 83, 80, 84][this.si]; let v;
    if (c.cop === 4) { c.v0 = 22; v = 22; if (c.s < p.s - 250) c.dead = 1; } else if (c.cop === 2) v = Math.min(cap, p.v * .75); else v = clamp(p.v + clamp((g - 9) * .3, -9, 24), 12, g > 160 ? cap + 7 : cap);
    if (c.spun > 0) { c.spun -= dt; v = 20; } this.drive(c, v, c.cop === 3 ? 15 : 8, dt, 130);
  }
  /* 警戒システム: NORMAL → SUSPICIOUS → ALERT → PURSUIT → CRITICAL */
  police(dt) {
    const p = this.p, k = p.v * KMH, st = this.st, e = this.t; let near = null, nd = 150; this.calm -= dt;
    for (const c of this.cars) if (c.cop === 1 && c.keen) { const d = Math.abs(c.s - p.s); if (d < nd) { nd = d; near = c; } }
    if (this.chase) {
      let d = 1e9; for (const c of this.cars) if (c.cop === 3) d = Math.min(d, Math.abs(p.s - c.s)); this.dist = d; this.chaseT += dt; const rate = [7, 8.5, 8.5, 9, 8, 7.2][this.si];
      if (d < 48) this.cap += (1 - d / 48) * rate * dt + (p.v < 28 ? 22 * dt : 0); else this.cap -= (d > 90 ? 8 : 3) * dt; this.cap = clamp(this.cap, 0, 100);
      this.esc = d > 140 ? this.esc + dt : Math.max(0, this.esc - dt); this.level = this.cap > 60 ? 5 : 4;
      if (this.cap >= 100) { this.end('caught'); return; }
      if (this.esc > 2 || this.chaseT > 20 && this.cap < 70 && d > 22 || this.chaseT > 38) this.flee();
      if (st.copN > 1 && near && this.cars.filter(c => c.cop === 3).length < st.copN && nd < 60 && this.chaseT > 5) { near.cop = 3; this.emit('join', { c: near }); }
      return;
    }
    if (this.act) {
      const c = this.act; this.level = 3; this.actT -= dt; this.quiet = k < 185 ? this.quiet + dt : 0; this.alert = clamp(this.alert + (k < 185 ? -25 : 8) * dt, 45, 99); this.dist = Math.abs(p.s - c.s);
      if (this.quiet > 1.1) { c.cop = 4; this.act = null; this.alert = 20; this.calm = 9; this.bonus += 800; this.emit('pass', { c, pt: 800 }); }
      else if (this.actT < 0) { c.cop = 3; this.act = null; this.chase = c; this.cap = 8; this.chaseT = 0; this.esc = 0; this.emit('pursuit', { c }); }
      return;
    }
    if (near && this.calm < 0 && e > 7) { const o = clamp((k - 195) / 140, -.6, 1.1); this.alert += (o > 0 ? o * (34 + st.id * 2) * (p.nos ? 1.5 : 1) : o * 30) * dt * (1.15 - nd / 170); } else this.alert -= 7 * dt;
    this.alert = clamp(this.alert, 0, 100); this.level = this.alert > 18 ? 2 : 1; if (this.level === 2 && !this.sus) this.emit('suspect', {}); this.sus = this.level === 2;
    if (this.alert > 62 && near && p.s < this.tr.len - 500) { this.act = near; near.cop = 2; this.actT = 3.4; this.quiet = 0; this.level = 3; this.emit('alert', { c: near }); }
  }
  flee() { for (const c of this.cars) if (c.cop === 3 || c.cop === 2) c.cop = 4; this.chase = null; this.act = null; this.alert = 0; this.cap = 0; this.calm = 12; this.level = 1; this.evade++; this.bonus += 2000; this.p.hp = Math.min(100, this.p.hp + 12); this.emit('escape', { pt: 2000 }); }
  end(why) { if (this.over || this.god && why !== 'clear') return; this.over = why; this.level = why === 'caught' ? 5 : this.level; this.emit('over', { why }); }
  hurt(d, kind, x) { const p = this.p; if (this.over || this.god) return; p.hp = Math.max(0, p.hp - d); this.combo = 0; this.hits++; if (p.hp <= 0) this.end('crash'); }
  step(i) {
    const p = this.p, tr = this.tr, st = this.st, dt = DT, at = tr.at(p.s, this.tmp || (this.tmp = {})); this.t += dt; if (this.over) i = { st: 0, th: 0, br: this.over === 'clear' ? .25 : .8, ni: 0 };
    if (this.tick++ % 4 === 0) { this.ai(dt * 4); if (!this.over) this.police(dt * 4); while (this.front < p.s + 650) this.spawn(); this.cars = this.cars.filter(c => !c.dead); }
    /* 縦方向 */
    const grip = st.grip, dmg = p.hp < 30 ? .93 : 1; p.nos = i.ni && !p.over && p.v > 8; if (p.nos) { p.heat += dt / 4; if (p.heat >= 1) { p.heat = 1; p.over = 1; p.nos = false; this.emit('heat', {}); } } else { p.heat = Math.max(0, p.heat - dt / (p.over ? 6 : 13)); if (p.over && p.heat < .02) { p.over = 0; this.emit('cool', {}); } }
    const th = p.nos ? 1 : i.th, vm = (p.nos ? VNOS : VMAX) * dmg; let a = 0; if (th > 0) a += p.nos ? (p.v < VNOS ? Math.max(accel(p.v) + 7, 0) * clamp((VNOS - p.v) / 3, 0, 1) : 0) : accel(p.v / dmg) * th * (p.over ? .8 : 1); else a -= 1 + p.v * p.v * .00045;
    if (p.v > vm + .1) a -= 3.2 + (p.v - vm) * .25; if (i.br) a -= (15 + p.v * .09) * (.45 + .55 * grip) * i.br;
    const sl = Math.abs(p.yo) > .3 ? Math.abs(p.yo) * 9 : 0; a -= sl; p.a += (a - p.a) * .08; p.v = Math.max(0, p.v + a * dt); p.brake = i.br;
    /* 横方向: カーブの外へ流れる力 + 風 + 操舵。グリップを超えると滑る */
    p.st += (i.st - p.st) * Math.min(1, dt * 14); const v = p.v, lat = at.k * v * v, gu = tr.gust(p.s), wf = gu ? gu.f * (.75 + .25 * Math.sin(this.t * 7)) : 0, ctl = 1 - clamp(Math.abs(p.yo) * 1.2, 0, .7);
    const lim = 27 * grip, need = Math.abs(lat) + Math.abs(p.st) * v * .1; p.slip += (clamp((need - lim * .72) / (lim * .7), 0, 1) - p.slip) * dt * 8; if (i.br && v > 40) p.slip = Math.max(p.slip, .35 * i.br);
    let vt = p.st * Math.min(v * .42, 3.6 + v * .098) * ctl * (this.focus ? 1.3 : 1); if (this.assist && Math.abs(i.st) < .08 && v > 20 && !this.over) { const X = tr.laneX(this.laneOf(p.x)), e = X - p.x; if (!tr.forkHalf(p.s) || Math.abs(X) > 1) vt = clamp(e * 1.7 - p.push * .85, -3.2, 3.2); } p.vx += (vt - p.vx) * Math.min(1, dt * lerp(2.6, 7.5, grip) * (1 - p.slip * .45) * (this.focus ? 2.3 : 1)); p.push += (-lat * .165 * (1 + p.slip * .7) / (.6 + .4 * grip) + wf - p.push) * Math.min(1, dt * 4); p.v -= p.slip * 2.2 * dt * (v > 30 ? 1 : 0);
    const dx = p.vx + p.push * Math.min(1, v / 25); p.x += dx * dt; p.s += v * Math.cos(clamp(p.yo, -.9, .9) * .5) * dt * (1 + p.x * -at.k);
    p.yv += (-p.yo * 26 - p.yv * 5.2 * grip) * dt; p.yo += p.yv * dt; p.yaw += (Math.atan2(p.vx, Math.max(v, 14)) * 1.15 + p.st * .025 + p.slip * Math.sign(p.st || lat) * .05 - p.yaw) * dt * 9;
    p.roll += (clamp((lat + (vt - p.vx) * 3) * .0032, -.08, .08) - p.roll) * dt * 6; p.pitch += (clamp(-p.a * .0032, -.03, .055) - p.pitch) * dt * 7;
    /* 壁 */
    const hw = p.W / 2; p.wall = Math.max(0, p.wall - dt); p.inv = Math.max(0, p.inv - dt); p.scr = 0; const L0 = -tr.half - tr.extra(p.s) + hw, R0 = tr.half - hw; let w = 0; if (p.x < L0) { w = -1; } else if (p.x > R0) w = 1;
    const fh = tr.forkHalf(p.s); if (fh) { const f = tr.fork(p.s), m = fh + hw; if (Math.abs(p.x) < m) { if (p.s - f.a < 3 + v * dt * 2) { const d = clamp(v * v * .011, 10, 90); this.hurt(d); this.emit('hit', { f: clamp(v / 50, .4, 1), x: p.x, s: p.s + 2 }); p.v *= .35; p.yv += (p.x < 0 ? -1 : 1) * 7; p.x = (p.x < 0 ? -1 : 1) * (m + .05); } else { w = p.x < 0 ? 1 : -1; p.x = -w * m; } } }
    if (w) { if (w === -1 && !fh || p.x < L0) p.x = Math.max(p.x, L0); if (p.x > R0) p.x = R0; const into = Math.max(0, dx * w); if (p.wall <= 0 && into > 1.2) { const d = into * 1.15 + v * .025; this.hurt(d); this.emit('wall', { f: clamp(into / 12, .15, 1), w }); p.v *= 1 - clamp(into * .012, 0, .16); p.yv -= w * into * .16; } else this.hurt(dt * 3.2 * (v / 60)); p.scr = w; p.wall = .3; p.vx = -w * into * .3; p.push *= .3; p.v -= Math.min(p.v, dt * 7); }
    /* 他車 */
    for (const c of this.cars) {
      c.v = Math.max(0, c.v + c.a * dt); c.s += c.v * dt; const X = tr.laneX(c.to), q = c.rival || c.cop > 1 ? 9 : 2.1; if (c.spun > 0 && !c.rival) { c.x += c.vx * dt; c.vx *= 1 - dt * 1.2; } else if (!(c.lane === -1 && c.to === -1)) c.vx = clamp((X - c.x) * (q > 3 ? 4 : 1.6), -q, q), c.x += c.vx * dt;
      const lo = -tr.half - tr.extra(c.s) + c.W / 2, hi = tr.half - c.W / 2; if (c.x > hi) { c.x = hi; c.vx *= -.3; } if (c.x < lo && c.lane !== -1) { c.x = lo; c.vx *= -.3; }
      c.yv += (-(c.spun > 0 ? c.yaw * 5 : c.yaw * 20) - c.yv * 3.5) * dt; c.yaw += c.yv * dt; c.inv = Math.max(0, c.inv - dt);
      const ds = p.s - c.s; if (Math.abs(ds) > 14) { c.pd = ds; continue; } const ox = (p.W + c.W) / 2 - Math.abs(p.x - c.x), os = (p.L + c.L) / 2 - Math.abs(ds), rel = p.v - c.v;
      if (ox > 0 && os > 0) this.bump(c, ox, os, rel, ds, dt);
      else if (os > 0 && !this.over && c.pd !== undefined && c.pd < 0 && ds >= 0 && rel > 12 && c.inv <= 0) { const g = -ox; if (g < 1.35) { this.combo = Math.min(9, this.combo + 1); this.comboT = 3.2; this.near++; const zone = tr.fork(p.s) && p.x > 0 ? 2 : 1, pt = Math.round((60 + 140 * (1 - g / 1.35)) * (1 + (this.combo - 1) * .25)) * zone; this.bonus += pt; p.heat = p.over ? p.heat : Math.max(0, p.heat - .06); if (c.cop === 1 && c.keen) this.alert += 16; this.emit('near', { pt, combo: this.combo, side: Math.sign(c.x - p.x), g, big: c.type === 'truck' }); } }
      if (os > 0 || c.pd === undefined || Math.abs(ds) > .5) c.pd = ds;
    }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.top = Math.max(this.top, p.v * KMH); const k = p.v * KMH; let g = 1; while (g < 6 && k > GEAR[g]) g++; if (g < p.gear && k > GEAR[g] * .93) g = p.gear; if (g !== p.gear) { this.emit('shift', { up: g > p.gear }); p.gear = g; } p.rpm += ((k - GEAR[g - 1] * .52) / (GEAR[g] - GEAR[g - 1] * .52) * .8 + .2 - p.rpm) * dt * 14; p.rpm = clamp(p.rpm, .1, 1.02);
    this.rank = 1 + this.rivals.filter(c => c.s > p.s).length; if (!this.over && p.s >= tr.len) { this.beat = this.rivals.filter(c => c.s < p.s).length; this.end('clear'); }
  }
  bump(c, ox, os, rel, ds, dt) {
    const p = this.p, sg = Math.sign(p.x - c.x) || 1, front = os < Math.abs(rel) * dt * 2.5 + .4; const mp = 1.35;
    if (front) {
      const f = clamp(ox / Math.min(p.W, c.W), .1, 1), J = Math.abs(rel) * 1.22 * c.m / (mp + c.m), dv = J * (.42 + .58 * f), dir = Math.sign(rel); p.s = c.s + (ds < 0 ? -1 : 1) * ((p.L + c.L) / 2 + .03); if (ds < 0 !== rel > 0) return;
      p.v = Math.max(0, p.v - dir * dv); c.v = Math.max(0, c.v + dir * J * mp / c.m); const sp = clamp(dv / 22, 0, 1.4); p.yv += sg * (1.15 - f) * 9 * sp; p.vx += sg * (1 - f) * 7 * sp; c.yv -= sg * (1.1 - f * .7) * 7 * sp / Math.sqrt(c.m); c.vx = -sg * (1 - f * .6) * 6 * sp / Math.sqrt(c.m); if (sp > .35) { c.spun = 2.4; c.to = c.lane; c.want = null; }
      if (c.inv <= 0) { const d = Math.min(95, .042 * dv * dv + dv * .18) * (dir > 0 ? 1 : .25) * (c.cop > 1 ? .5 : 1); this.hurt(d); this.emit('hit', { f: clamp(dv / 34, .1, 1), x: (p.x + c.x) / 2, s: p.s + (ds < 0 ? 2.3 : -2.3), c }); } c.inv = .3;
    } else {
      const rv = p.vx + p.push - c.vx, into = Math.max(0, -rv * sg), k = c.m / (mp + c.m); p.x += sg * ox * k; c.x -= sg * ox * (1 - k); p.vx = p.vx + sg * into * 1.3 * k; c.vx -= sg * into * (1 - k); if (c.inv <= 0 && into > .5) { this.hurt(into * 1.05); p.yv += sg * into * .12; p.v *= .985; this.emit('hit', { f: clamp(into / 14, .08, .6), x: (p.x + c.x) / 2, s: p.s, c, side: 1 }); c.inv = .35; if (into > 4) c.yv -= sg * into * .3; }
    }
  }
  /* 進路上の前方車までの余裕時間 */
  threat() { const p = this.p; let t = 9, car = null; for (const c of this.cars) { const d = c.s - p.s - (c.L + p.L) / 2; if (d < -1 || d > 110) continue; if (Math.abs(c.x + c.vx * .3 - p.x - p.vx * .12) > (c.W + p.W) / 2 + .1) continue; const r = p.v - c.v; if (r < 9) continue; const q = Math.max(0, d) / r; if (q < t) { t = q; car = c; } } return { t, car }; }
  score() { const p = this.p, km = Math.min(this.st.km, p.s / 1000), clear = this.over === 'clear', b = { top: Math.round(this.top * 10), km: Math.round(km * 500), hp: clear ? Math.round(p.hp * 20) : 0, clear: clear ? 5000 : 0, rival: clear ? this.beat * 1000 : 0, style: this.bonus }; b.total = b.top + b.km + b.hp + b.clear + b.rival + b.style; const base = 5000 + this.st.km * 500, q = b.total - b.style + Math.min(600, b.style * .3); b.rank = !clear ? (b.total > base * .75 ? 'C' : 'D') : q >= base + 4900 ? 'S' : q > base + 3900 ? 'A' : 'B'; return b; }
}
/* 自動運転: タイトルのデモと動作テスト用。車線ごとに「止まれる速度」を計算し、横移動の経路も確認する */
class Bot { constructor(k = 1, ag = 0) { this.k = k; this.ag = ag; this.l = 1; this.t = 0; }
  safe(S, X, w0) { const p = S.p; let v = 120, near = 1e9; for (const c of S.cars) { const w = (c.W + p.W) / 2 + w0, tx = c.want != null ? S.tr.laneX(c.want) : S.tr.laneX(Math.max(0, c.to)), a = Math.min(c.x, c.lane < 0 ? c.x : tx) - w, b = Math.max(c.x, tx) + w; if (X < a || X > b) continue; const d = c.s - p.s - (c.L + p.L) / 2; if (d < -(c.L + p.L)) continue; near = Math.min(near, d); v = Math.min(v, c.v + Math.sqrt(2 * (11 + this.ag * 26) * S.st.grip * Math.max(0, d - 3 - p.v * .06 * (1 - this.ag)))); } return [v, near]; }
  go(S) { const p = S.p, tr = S.tr, st = S.st;
    if ((this.t -= DT) < 0) { this.t = .06; let bs = -1e9; const f = tr.fork(p.s + 200) || tr.fork(p.s);
      for (let l = 0; l < st.lanes; l++) { const X = tr.laneX(l); if (f && (l > 1) !== (p.x > 0)) continue; let [v, n] = this.safe(S, X, .3), m = 0; const sgn = Math.sign(X - p.x), need = Math.abs(X - p.x), tt = need / 7 + .25;
        for (const c of S.cars) { const w = (c.W + p.W) / 2 + .25, off = (c.x - p.x) * sgn; if (off + w < 0 || off - w > need || Math.abs(c.x - p.x) < w && need > .6 && (c.x - p.x) * sgn < 0) continue; if (Math.abs(X - c.x) < w && c.s > p.s + 40) continue; const d = c.s - p.s, L = (c.L + p.L) / 2 + 1.5, rel = p.v - c.v, d2 = d - rel * tt; if (Math.min(d, d2) < L && Math.max(d, d2) > -L && need > .5) m = 1; }
        const sc = Math.min(v, 98 * this.k) * 4 + Math.min(n, 300) * .12 - need * 3 - m * 300 + (l === this.l ? 10 : 0); if (sc > bs) { bs = sc; this.l = l; } } }
    const X = tr.laneX(this.l), e = X - p.x, lat = tr.at(p.s + p.v * .2).k * p.v * p.v, gu = tr.gust(p.s), stt = clamp(e * .5 - (p.vx + p.push) * .1 + lat * .014 / st.grip ** .5 - (gu ? gu.f * .07 : 0), -1, 1);
    const vk = Math.sqrt(30 * st.grip / Math.max(1e-5, Math.abs(tr.at(p.s + p.v * 1.2).k))), vh = this.safe(S, p.x, .1)[0], vt = Math.min(97.5 * this.k, vk, vh, Math.abs(e) < 1 ? 200 : 200); return { st: stt, th: p.v < vt - .5 ? 1 : 0, br: p.v > vt + 1.5 ? 1 : 0, ni: 0 }; } }
if (typeof module !== 'undefined') module.exports = { STAGES, Track, Sim, Bot, accel, DT };
