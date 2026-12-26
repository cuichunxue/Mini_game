/* 物理・交通AI・ライバル5台との競争 */
const KMH = 3.6, VMAX = 400 / 3.6, VNOS = 501.5 / 3.6;
const TYPES = {
  kei: { L: 3.4, W: 1.48, H: 1.65, m: .85, v: [25, 30] }, sedan: { L: 4.7, W: 1.8, H: 1.45, m: 1.45, v: [29, 37] }, suv: { L: 4.75, W: 1.9, H: 1.8, m: 1.9, v: [28, 36] },
  truck: { L: 10.4, W: 2.45, H: 3.5, m: 5, v: [24, 28] }, sports: { L: 4.5, W: 1.88, H: 1.24, m: 1.4, v: [44, 58] }, apex: { L: 4.85, W: 2.05, H: 1.4, m: 1.35, v: [70, 90] },
};
/* 0-100km/h 2.2秒 / 最高400km/h。ニトロで500km/h */
const ACC = [[0, 13], [14, 13], [30, 10.5], [45, 8], [60, 6.2], [75, 4.7], [90, 3.1], [102, 1.5], [111.2, 0]];
const accel = v => { for (let i = 1; i < ACC.length; i++) if (v < ACC[i][0]) { const a = ACC[i - 1], b = ACC[i]; return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0])); } return 0; };
const GEAR = [0, 105, 170, 235, 300, 360, 430, 520], DT = 1 / 120;
/* ライバル: k 速さ / nk ニトロの頻度 / br 分岐を選ぶ割合 / bl 進路をふさぐ / ram 体当たり */
const RIV = [
  { n: 'ツバメ', t: '分岐が大好き', an: -45, k: .91, cu: .45, du: .93, nk: 1, br: .9, bl: 0, ram: 0 }, { n: 'ゴング', t: '前をふさぐ', an: 5, k: .93, cu: .6, du: .945, nk: .7, br: .3, bl: 1, ram: 0 }, { n: 'クロガネ', t: '体当たり', an: 60, k: .955, cu: .75, du: .96, nk: .8, br: .4, bl: 0, ram: 1 },
  { n: 'ハヤテ', t: 'ニトロ乱発', an: 125, k: .98, cu: .9, du: .985, nk: 1.9, br: .5, bl: 0, ram: 0 }, { n: 'ゼロ', t: '無敗の王者', an: 200, k: 1.01, cu: 1.1, du: 1, nk: 1.4, br: .6, bl: .5, ram: 0 },
];
/* POW 車の馬力 / VTOP ニトロの最高速 m/s / RATE ニトロのたまる速さ */
/* 難易度: 巡航の速さ / 追い上げの上限 / 前を走る時にどこまで待つか / 抜かれた後にニトロで追う強さ */
const DIF = [.8, .94, 1.08], CUP = [1.2, 1.65, 1.8], WAIT = [.72, .86, .93], HUNT = [0, 2.2, 4], DUEL = [0, 1.1, 1.15], DCAP = [0, 134, 145], LEAD = [.2, .9, 1.2], LAST = [0, 5, 7], POW = [1, 1.2, 1.3], VTOP = [137, 148, 156], RATE = [1, 2.2, 3], PLACE = [0, 8000, 5500, 4000, 2500, 1500, 500];

class Sim {
  constructor(si, seed, dif = 1) { this.si = si; this.st = STAGES[si]; this.seed = seed; this.dif = dif; this.tr = new Track(this.st, seed); this.reset(); }
  reset() {
    const t = this.tr; this.r = RNG(this.seed * 31 + 5); this.t = 0; this.tick = 0; this.ev = [];
    this.p = { s: 0, x: t.laneX(1), v: 0, vx: 0, push: 0, yaw: 0, yo: 0, yv: 0, hp: 100, fuel: .5, nos: false, dr: 0, gear: 1, rpm: 0, slip: 0, st: 0, wall: 0, brake: 0, roll: 0, pitch: 0, a: 0, L: TYPES.apex.L, W: TYPES.apex.W, inv: 0, me: true };
    this.cars = []; this.front = 210; this.slot = 0; this.pi = 0; this.got = new Set();
    this.top = 0; this.bonus = 0; this.combo = 0; this.comboT = 0; this.near = 0; this.take = 0; this.gates = 0; this.t500 = 0; this.drT = 0; this.over = null; this.hits = 0; this.fin = 0;
    /* 6台グリッドの最後尾から */
    this.rivals = RIV.map((q, i) => { const c = this.mk('apex', 9 + i * 9, [2, 1, 3, 0, 2][i], 0); c.rival = i + 1; c.q = q; c.v0 = this.st.rv * q.k * DIF[this.dif]; c.col = 1 + i; c.nt = 5 + this.r() * 8; c.nos = 0; c.bz = {}; for (const f of t.forks) c.bz[f.i] = this.r() < q.br; return c; });
    this.rank = this.lastRank = 6; this.pace = 0; while (this.front < 900) this.spawn();
  }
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
    this.cars = this.cars.filter(c => c.rival || c.s > p.s - 130 && c.s < tr.len + 1100 && c.s < p.s + 1300 && !(c.lane < 0 && !tr.fork(c.s + 60) && Math.abs(c.s - p.s) > 150));
    this.pace += (p.v - this.pace) * Math.min(1, dt / 9); /* 自分の最近の平均の速さ */
    for (const c of this.cars) {
      if (c.rival) { this.race(c, dt); continue; }
      let v0 = c.v0; for (const j of tr.jams) if (c.s > j.a - 40 && c.s < j.b) v0 = Math.min(v0, 21 + c.sd * 4); if (c.slow > 0) { c.slow -= dt; v0 *= .5; } if (c.spun > 0) { c.spun -= dt; v0 = 6; }
      const [ld, g] = this.leader(c, c.to), gg = Math.max(.6, g), dv = ld ? c.v - ld.v : 0, sst = 2.5 + Math.max(0, c.v * 1.05 + c.v * dv / 5.2), a = 1.9 * (1 - (c.v / v0) ** 4 - (ld ? (sst / gg) ** 2 : 0));
      c.a = clamp(a, -8, 2.2); c.brake = c.a < -1 ? 1 : 0;
      if (c.lane < 0 && !tr.fork(c.s) && c.to === c.lane) { c.to = c.lane + 1; c.bl = 1; c.want = null; }
      /* 車線変更: 指示器を出してから動く。プレイヤーの直前には割り込まない */
      c.lt -= dt;
      if (c.to === c.lane && !c.want && c.lt < 0 && !c.spun) {
        c.lt = .5 + c.sd; const slow = ld && ld.v < c.v0 - 2 && g < 34, idle = this.r() < .01 * st.id; let d = 0; if (slow || idle) d = this.r() < .5 ? 1 : -1;
        for (const q of d ? [d, -d] : []) { const l = c.lane + q; if (l >= st.lanes || l < 0 !== c.lane < 0 || l < -BL) continue; if (this.clear(c, l)) { c.want = l; c.wt = 1; c.bl = q; break; } }
      }
      if (c.want !== undefined && c.want !== null) { c.wt -= dt; if (c.wt < 0) { if (this.clear(c, c.want)) c.to = c.want; c.want = null; if (c.to === c.lane) c.bl = 0; } }
      if (c.to !== c.lane && Math.abs(c.x - tr.laneX(c.to)) < .2) { c.lane = c.to; c.bl = 0; c.lt = 2.5 + c.sd * 4; }
    }
    /* 回避不能の壁を作らない: 横一列になりそうなら後ろの車を減速 */
    for (const c of this.cars) if (!c.rival && c.s > p.s && c.s < p.s + 620 && c.slow <= 0 && this.full(c.s, c.L, c.lane, c, 8)) { let b = c; for (const o of this.cars) if (!o.rival && o.lane < 0 === c.lane < 0 && o.slow <= 0 && Math.abs(o.s - c.s) < 20 && o.s < b.s) b = o; b.slow = 1.8; }
  }
  clear(c, l) { const p = this.p; if (this.full(c.s, c.L, l, c, 10)) return false; for (const o of this.cars) if (o !== c && (o.lane === l || o.to === l)) { const d = o.s - c.s, g = Math.abs(d) - (o.L + c.L) / 2, cl = d > 0 ? c.v - o.v : o.v - c.v; if (g < 7 + Math.max(0, cl) * 1.6) return false; } const d = c.s - p.s; if (Math.abs(p.x - this.tr.laneX(l)) < 2.6 && d > -14 && d < 14 + Math.max(0, p.v - c.v) * (this.st.id > 4 ? 1.7 : 2.1)) return false; return true; }
  /* ライバルの車線選び: 先の空き具合で点を付ける */
  pick(c, look, bias) { let b = c.to, bs = -1e9; const tr = this.tr, f = tr.fork(c.s), lo = tr.wide(c.s) ? -BL : 0, cars = this.cars;
    for (let l = lo; l < this.st.lanes; l++) { if (f && l < 0 !== c.x < tr.mid) continue; let g = look, sd = 0; const X = tr.laneX(l); for (let i = -1; i < cars.length; i++) { const o = i < 0 ? this.p : cars[i]; if (o === c || Math.abs(o.x - X) > (o.W + c.W) / 2 + .35) continue; const d = o.s - c.s - (o.L + c.L) / 2; if (d > 0) g = Math.min(g, d + (o.v - c.v) * .7 + Math.max(0, o.v - 20) * 1.3); else if (d > -(o.L + c.L) - 3) sd = 1; } const sc = g - Math.abs(X - c.x) * 5 - sd * 200 + (bias ? bias(X, l) : 0); if (sc > bs) { bs = sc; b = l; } } return b; }
  drive(c, vt, up, dt, look, bias) {
    c.lt -= dt; if (c.lt < 0) { c.lt = .14; c.to = this.pick(c, look, bias); }
    const hb = Math.min(1, (c.hu || 0) * .5); /* 追う時はすり抜けも鋭い */
    let g = 1e9, o = null; for (const q of this.cars) if (q !== c && q.s > c.s && Math.abs(q.x - c.x) < (q.W + c.W) / 2 + .15) { const d = q.s - c.s - (q.L + c.L) / 2; if (d < g) { g = d; o = q; } }
    if (this.p.s > c.s && Math.abs(this.p.x - c.x) < 2.1) { const d = this.p.s - c.s - 4.9; if (d < g) { g = d; o = this.p; } }
    if (o) vt = Math.min(vt, o.v + Math.sqrt(Math.max(0, g - 2) * (30 + hb * 40)));
    c.a = clamp((vt - c.v) * 2.2, -20 - hb * 18, Math.min(up, accel(c.v / (POW[this.dif] + .08 * hb)) * 1.1 * POW[this.dif] ** 2 + .3 + (c.hu || 0) * 1.1 + (c.nos > 0 ? 11 * POW[this.dif] : 0))); c.brake = c.a < -2 ? 1 : 0; c.lane = this.tr.laneOf(c.x, c.s);
  }
  race(c, dt) {
    const p = this.p, tr = this.tr, q = c.q, D = this.dif, sr = D === 1 ? clamp((this.pace - 90) / 20, 0, 1) : 1, /* ふつう: 速く走る相手にほど本気を出す */ b0 = Math.max(c.v0, Math.min(DCAP[D], this.pace * lerp(D === 1 ? .95 : DUEL[D], DUEL[D], sr)) * q.du), /* 速い相手には、同じ速さで張り合って前を取りに来る */ d = c.s - p.s, k = Math.abs(tr.at(c.s + 80, this.ta || (this.ta = {})).k); const e = d - q.an * (1 - (1 - LEAD[D] * lerp(.35, 1, sr)) * clamp(p.s / tr.len, 0, 1)); /* それぞれの持ち場。終盤ほど接戦になる */ let v = b0 * (e > 0 ? lerp(1, WAIT[this.dif], clamp((e - 15) / 330, 0, 1)) : lerp(1, 1 + (CUP[this.dif] - 1) * q.cu, clamp((-e - 25) / 260, 0, 1)));
    const hu = lerp(.4, 1, sr) * HUNT[D] * q.cu * clamp((-d - 5) / 60, 0, 1); /* 抜かれると、ニトロをためて追ってくる */ c.hu = hu; c.nt -= dt * (1 + hu) * RATE[D]; if (c.nos > 0) { c.nos -= dt; v = Math.max(v, b0) + 21; if (c.nos <= 0) c.nt = (8 + this.r() * 9) / q.nk; } else if (c.nt < 0 && !c.spun && c.v > 55 && e < 40 && d > -700 && k < .0006 && this.leader(c, c.lane)[1] > (d < -100 ? 90 : 150) - hu * 14) { c.nos = 1.8 + this.r() * 1.4; if (Math.abs(d) < 90 && !this.over) this.emit('rnos', { c }); }
    if (LAST[D] && !c.last && q.du > .98 && !c.spun && d < 130 && tr.len - c.s < 1300 && k < .0008) { c.last = 1; c.nos = Math.max(c.nos, LAST[D]); if (Math.abs(d) < 90 && !this.over) this.emit('rnos', { c }); } /* 強い2台は、最後の直線にニトロを残している */
    v = Math.min(v, VTOP[D], Math.sqrt(33 * this.st.grip ** .5 / Math.max(1e-5, k))); if (c.s > tr.len) { v = 60; c.nos = 0; if (!c.fin) c.fin = ++this.fin; } if (c.spun > 0) { c.spun = Math.max(0, c.spun - dt); v = 38; c.nos = 0; }
    const z = tr.zone(c.s), want = z && c.bz[z.i] && c.s < z.b, hunt = !this.over && !c.spun, bias = (X, l) => (z && !tr.fork(c.s) ? (want === l < 0 ? 170 : c.s > z.b ? -Math.abs(l) * 60 : 0) : 0) + (hunt && q.bl && d > 6 && d < 75 ? -Math.abs(X - p.x) * 9 * q.bl : 0) + (hunt && q.ram && Math.abs(d) < 9 ? -Math.abs(X - p.x) * 16 + (Math.abs(X - p.x) < 2 ? 200 : 0) : 0);
    this.drive(c, v, 20, dt, 340, bias);
  }
  end(why) { if (this.over || this.god && why !== 'clear') return; this.over = why; this.emit('over', { why }); }
  /* 接近の見張り: このまま進むとぶつかる車と、左右の逃げ道を返す。横から入ってくる車も先読みする */
  look() { const p = this.p, tr = this.tr; let b = null; for (const c of this.cars) { const d = c.s - p.s - (c.L + p.L) / 2, r = p.v - c.v; if (d < -.5 || d > 190 || r < (c.rival ? 14 : 11)) continue; const w = (c.W + p.W) / 2 + .15, x0 = c.x - p.x, x1 = x0 + c.vx * .35 - p.vx * .15; if (Math.abs(x1) > w || Math.abs(x0) > w && c.vx * x0 >= 0 && p.vx * x0 <= 0) continue; const g = Math.max(0, d), t = g / Math.max(r, 6); if (!b || t < b.t) b = { t, d: g, c, r }; }
    if (b) { const l = tr.laneOf(p.x, p.s), wd = tr.wide(p.s), on = !!tr.on(p.s, p.x), free = n => { if (n < (wd ? -BL : 0) || n >= this.st.lanes || on && n >= 0) return false; const X = tr.laneX(n), f = tr.fork(p.s + 40) || tr.fork(p.s), B = tr.bounds(p.s + Math.min(b.d + 20, 90), X); if (f && (X < tr.mid) !== (p.x < tr.mid) || X < B[0] + 1 || X > B[1] - 1) return false; for (const c of this.cars) { const x = Math.abs(c.x + c.vx * .35 - X), L = (c.L + p.L) / 2 + 1.5; if (x > (c.W + p.W) / 2 + .2) continue; const q = c.s - p.s, q2 = q - (p.v - c.v) * .8; if (Math.min(q, q2) < L && Math.max(q, q2) > -L) return false; } return true; }; b.l = free(l - 1); b.r_ = free(l + 1); } return b; }
  hurt(d) { const p = this.p; if (this.over || this.god) return; p.hp = Math.max(0, p.hp - d); if (d > .5) { this.combo = 0; this.hits++; } if (p.hp <= 0) this.end('crash'); }
  charge(v) { this.p.fuel = Math.min(1, this.p.fuel + v * 1.2); }
  step(i) {
    const p = this.p, tr = this.tr, st = this.st, dt = DT, at = tr.pos(p.s, p.x, this.tmp || (this.tmp = {})), fk = tr.fork(p.s), br = fk && p.x < tr.mid ? fk : null, dry = tr.kind(p.s, br) === 'tunnel', grip = dry ? 1 : st.grip; this.t += dt; if (this.over) i = { st: 0, th: 0, br: this.over === 'clear' ? .2 : .8, ni: 0 };
    if (this.tick++ % 4 === 0) { this.ai(dt * 4); while (this.front < p.s + 900) this.spawn(); }
    /* スリップストリーム: 前の車の真後ろで加速し、ニトロがたまる */
    let dr = 0; if (p.v > 55) for (const c of this.cars) { const d = c.s - p.s; if (d > 4 && d < 62 && Math.abs(c.x - p.x) < 1.35 && c.v > 40) { dr = 1; break; } } const pd = p.dr; p.dr += clamp(dr - p.dr, -dt * 2.4, dt * 1.8); if (p.dr > .5) { this.charge(dt * .13); this.drT += dt; if (pd <= .5) this.emit('draft', {}); }
    /* 縦方向 */
    const dmg = p.hp < 25 ? .95 : 1, on = i.ni && p.v > 8 && p.fuel > (p.nos ? 0 : .06); if (on && !p.nos) this.emit('nos', {}); if (p.nos && !on && i.ni) this.emit('empty', {}); p.nos = !!on; if (on) p.fuel = Math.max(0, p.fuel - dt / 6); else p.fuel = Math.min(1, p.fuel + dt * .014);
    const vm = (on ? VNOS : (VMAX + p.dr * 7) * dmg), th = on ? 1 : i.th; let a = 0; if (th > 0) a += on ? Math.max(accel(p.v) + 13, 0) * clamp((VNOS - p.v) / 1.5, 0, 1) : accel(p.v / dmg - p.dr * 7) * th; else a -= 1 + p.v * p.v * .0004;
    if (p.v > vm + .1) a -= 2.4 + (p.v - vm) * .2; if (i.br) a -= (16 + p.v * .1) * (.5 + .5 * grip) * i.br;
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
    /* ニトロゲート */
    while (this.pi < tr.pads.length && tr.pads[this.pi].s < p.s) { const g = tr.pads[this.pi++]; if (Math.abs(p.x - tr.laneX(g.l)) < 2.1 && !this.over) { this.got.add(g); this.gates++; this.charge(.34); this.bonus += 150; this.emit('gate', { g }); } }
    /* 他車 */
    for (const c of this.cars) {
      const cf = c.rival && tr.on(c.s, c.x); c.v = Math.max(0, c.v + c.a * dt); c.s += c.v * dt * (cf ? cf.cut : 1); const X = tr.laneX(c.to), q = c.rival ? 10 : 2.1; if (c.spun > 0) { c.x += c.vx * dt; c.vx *= 1 - dt * 1.4; } else { c.vx += (clamp((X - c.x) * (c.rival ? 4 : 1.6), -q, q) - c.vx) * Math.min(1, dt * 14); c.x += c.vx * dt; }
      const b = tr.bounds(c.s, c.x), lo = b[0] + c.W / 2, hi = b[1] - c.W / 2; if (c.x > hi) { c.x = hi; c.vx *= -.3; } if (c.x < lo) { c.x = lo; c.vx *= -.3; }
      c.yv += (-(c.spun > 0 ? c.yaw * 5 : c.yaw * 20) - c.yv * 3.5) * dt; c.yaw += c.yv * dt; c.inv = Math.max(0, c.inv - dt);
      const ds = p.s - c.s; if (Math.abs(ds) > 14 || fk && p.x < tr.mid !== c.x < tr.mid) { c.pd = ds; continue; } const ox = (p.W + c.W) / 2 - Math.abs(p.x - c.x), os = (p.L + c.L) / 2 - Math.abs(ds), rel = p.v - c.v;
      if (ox > 0 && os > 0) this.bump(c, ox, os, rel, ds, dt);
      else if (os > 0 && !this.over && c.pd !== undefined && c.pd < 0 && ds >= 0 && rel > (c.rival ? 2 : 14) && c.inv <= 0) { const g = -ox; if (g < 1.5) { this.combo = Math.min(9, this.combo + 1); this.comboT = 3.4; this.near++; const pt = Math.round((50 + 100 * (1 - g / 1.5)) * (1 + (this.combo - 1) * .2)); this.bonus += pt; this.charge(.055 + .008 * this.combo); this.emit('near', { pt, combo: this.combo, side: Math.sign(c.x - p.x), g, big: c.type === 'truck' }); } }
      if (os > 0 || c.pd === undefined || Math.abs(ds) > .5) c.pd = ds;
    }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    const k = p.v * KMH; this.top = Math.min(500, Math.max(this.top, k)); if (k >= 499.5) { if (!this.t500) this.emit('max', {}); this.t500 += dt; }
    let g = 1; while (g < 7 && k > GEAR[g]) g++; if (g < p.gear && k > GEAR[g] * .93) g = p.gear; if (g !== p.gear) { this.emit('shift', { up: g > p.gear }); p.gear = g; } p.rpm += ((k - GEAR[g - 1] * .52) / (GEAR[g] - GEAR[g - 1] * .52) * .8 + .2 - p.rpm) * dt * 14; p.rpm = clamp(p.rpm, .1, 1.02);
    if (!this.over) { this.rank = 1 + this.rivals.filter(c => c.s > p.s).length; if (this.rank !== this.lastRank) { this.rkT = (this.rkT || 0) + dt; if (this.rkT > .35) { this.emit('rank', { up: this.rank < this.lastRank, r: this.rank }); this.lastRank = this.rank; this.rkT = 0; } } else this.rkT = 0; if (p.s >= tr.len) this.end('clear'); }
  }
  takeout(c) { if (c.tk > this.t || this.over) return; c.tk = this.t + 5; this.take++; this.bonus += 800; this.charge(.3); this.emit('take', { c, pt: 800 }); }
  bump(c, ox, os, rel, ds, dt) {
    const p = this.p, sg = Math.sign(p.x - c.x) || 1, front = os < Math.abs(rel) * dt * 2.5 + .4, mp = 1.35;
    if (front) {
      const f = clamp(ox / Math.min(p.W, c.W), .1, 1), J = Math.abs(rel) * 1.1 * c.m / (mp + c.m), dv = J * (.4 + .5 * f), dir = Math.sign(rel); p.s = c.s + (ds < 0 ? -1 : 1) * ((p.L + c.L) / 2 + .03); if (ds < 0 !== rel > 0) return;
      p.v = Math.max(0, p.v - dir * dv); c.v = Math.max(0, c.v + dir * J * mp / c.m); const sp = clamp(dv / 24, 0, 1.3); p.yv += sg * (1.15 - f) * 8 * sp; p.vx += sg * (1 - f) * 7 * sp; c.yv -= sg * (1.1 - f * .7) * 7 * sp / Math.sqrt(c.m); c.vx = -sg * (1.1 - f * .6) * 8 * sp / Math.sqrt(c.m); if (sp > .3) { c.spun = c.rival ? 1.5 : 2.4; c.to = c.lane; c.want = null; if (c.rival && dir > 0) this.takeout(c); }
      if (c.inv <= 0) { this.hurt(Math.min(38, .013 * dv * dv + dv * .16) * (dir > 0 ? 1 : .15) * (c.rival ? .35 : 1)); this.emit('hit', { f: clamp(dv / 40, .1, 1), x: (p.x + c.x) / 2, s: p.s + (ds < 0 ? 2.3 : -2.3), c }); } c.inv = .3;
    } else {
      const rv = p.vx + p.push - c.vx, into = Math.max(0, -rv * sg), k = c.m / (mp + c.m); p.x += sg * ox * k; c.x -= sg * ox * (1 - k); p.vx = p.vx + sg * into * 1.25 * k; c.vx -= sg * into * (1 - k) * (c.rival ? 1.6 : 1); if (c.inv <= 0 && into > .5) { this.hurt(into * (c.rival ? .4 : .9)); p.yv += sg * into * .1; p.v *= .99; this.emit('hit', { f: clamp(into / 16, .08, .6), x: (p.x + c.x) / 2, s: p.s, c, side: 1 }); c.inv = .35; if (into > 4) c.yv -= sg * into * .3; if (c.rival && Math.abs(p.vx) > 0 && into > 6 && -p.vx * sg + into * 1.25 * k > 3) { c.spun = 1.4; c.yv -= sg * 4; this.takeout(c); } }
    }
  }
  /* 進路上の前方車までの余裕時間 */
  threat() { const p = this.p; let t = 9, car = null; for (const c of this.cars) { const d = c.s - p.s - (c.L + p.L) / 2; if (d < -1 || d > 170) continue; if (Math.abs(c.x + c.vx * .3 - p.x - p.vx * .12) > (c.W + p.W) / 2 + .1) continue; const r = p.v - c.v; if (r < (c.rival ? 28 : 12)) continue; const q = Math.max(0, d) / r; if (q < t) { t = q; car = c; } } return { t, car }; }
  score() { const p = this.p, km = Math.min(this.st.km, p.s / 1000), clear = this.over === 'clear', par = this.tr.len / 88, b = { place: clear ? PLACE[this.rank] : 0, top: Math.round(this.top * 5), time: clear ? Math.round(Math.max(0, par - this.t) * 60) : Math.round(km * 200), hp: clear ? Math.round(p.hp * 15) : 0, style: this.bonus }; b.total = b.place + b.top + b.time + b.hp + b.style; b.rank = !clear ? 'D' : this.rank === 1 ? (this.top >= 499.5 && p.hp >= 40 ? 'S' : 'A') : this.rank < 4 ? 'B' : 'C'; return b; }
}
/* 自動運転: タイトルのデモと動作テスト用 */
class Bot { constructor(k = 1, ag = 0, br = 0, nos = 0) { this.k = k; this.ag = ag; this.br = br; this.nos = nos; this.l = 1; this.t = 0; }
  safe(S, X, w0) { const p = S.p; let v = 150, near = 1e9; for (const c of S.cars) { const w = (c.W + p.W) / 2 + w0, tx = S.tr.laneX(c.want != null ? c.want : c.to), a = Math.min(c.x, tx) - w, b = Math.max(c.x, tx) + w; if (X < a || X > b) continue; const d = c.s - p.s - (c.L + p.L) / 2; if (d < -(c.L + p.L)) continue; near = Math.min(near, d); v = Math.min(v, c.v + Math.sqrt(2 * (12 + this.ag * 26) * S.st.grip * Math.max(0, d - 3 - p.v * .06 * (1 - this.ag)))); } return [v, near]; }
  go(S) { const p = S.p, tr = S.tr, st = S.st, z = tr.zone(p.s), f = tr.fork(p.s);
    if ((this.t -= DT) < 0) { this.t = .06; let bs = -1e9; const lo = tr.wide(p.s) ? -BL : 0;
      for (let l = lo; l < st.lanes; l++) { const X = tr.laneX(l); if (f && l < 0 !== p.x < tr.mid || !f && z && p.s > z.a - 110 && p.s < z.a && l < 0 !== p.x < tr.mid) continue; let [v, n] = this.safe(S, X, .3), m = 0; const sgn = Math.sign(X - p.x), need = Math.abs(X - p.x), tt = need / 8 + .25;
        for (const c of S.cars) { const w = (c.W + p.W) / 2 + .25, off = (c.x - p.x) * sgn; if (off + w < 0 || off - w > need || Math.abs(c.x - p.x) < w && need > .6 && (c.x - p.x) * sgn < 0) continue; if (Math.abs(X - c.x) < w && c.s > p.s + 40) continue; const d = c.s - p.s, L = (c.L + p.L) / 2 + 1.5, rel = p.v - c.v, d2 = d - rel * tt; if (Math.min(d, d2) < L && Math.max(d, d2) > -L && need > .5) m = 1; }
        const sc = Math.min(v, 125 * this.k) * 4 + Math.min(n, 300) * .12 - need * 3 - m * 300 + (l === this.l ? 10 : 0) + (z && !f ? (p.s < z.a && this.br && l < 0 ? 200 : p.s > z.b && l < 0 ? -80 : 0) : 0); if (sc > bs) { bs = sc; this.l = l; } } }
    const X = tr.laneX(this.l), e = X - p.x, at = tr.pos(p.s + p.v * .2, p.x, {}), lat = at.k * p.v * p.v, gu = tr.gust(p.s, p.x), stt = clamp(e * .5 - (p.vx + p.push) * .1 + lat * .01 / st.grip ** .5 - (gu ? gu.f * .06 : 0), -1, 1);
    const vk = Math.sqrt(46 * st.grip / Math.max(1e-5, Math.abs(tr.at(p.s + p.v * 1.2).k))), [vh, n] = this.safe(S, p.x, .1), vt = Math.min(146 * this.k, vk, vh); return { st: stt, th: p.v < vt - .5 ? 1 : 0, br: p.v > vt + 1.5 ? 1 : 0, ni: this.nos && vt > p.v + 6 && n > 150 && p.fuel > (p.nos ? .02 : .35) ? 1 : 0 }; } }
if (typeof module !== 'undefined') module.exports = { STAGES, Track, Sim, Bot, accel, DT, clamp };
