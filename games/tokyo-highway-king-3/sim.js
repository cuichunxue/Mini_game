/* 走行の計算 (描画なしでも動く)。a は道路の左端からの横位置 (R を掛けるとメートル) */
const DT = 1 / 120, KMH = 3.6;
const RIV = [{ n: 'KAZE', c: '#38b6ff' }, { n: 'RAIDEN', c: '#ffd23d' }, { n: 'TSUKI', c: '#c79bff' }, { n: 'HOMURA', c: '#ff5a7a' }, { n: 'GIN', c: '#7dffc0' }];
const AMIN = .95 / R, AMAX = NL * LA - .95 / R, laneOf = a => clamp(Math.floor(a / LA), 0, NL - 1), laneA = l => (l + .5) * LA;
/* 終盤のライバルの速さ (面ごと) */
const RP = [-2, -3, -3.5, -5, -7, 0];
class Sim {
  constructor(si, seed, dif = 1) {
    this.si = si; this.st = STAGES[si]; /* race: 崩れず穴もない道の順位争い */ this.race = !this.st.endless; this.dif = dif; this.tr = new Track(this.st, seed); this.r = RNG(seed * 131 + 7); this.t = 0; this.tick = 0; this.ev = []; this.over = null; this.go = false; this.assist = true;
    this.p = { s: 0, a: LA * 3.5, v: 46, w: 0, st: 0, nit: .35, nos: 0, bo: 0, life: [6, 4, 3][dif], fall: 0, inv: 0, wob: 0, lean: 0, air: 0, hop: 0, brake: 0, df: 0, dt: 0, dh: 0, dg: 0, dx: 0, lv: 0, yaw: 0, ch: 0, cT: 0, gas: 1, brk: 0, wide: 0 }; this.scr = 0; this.dSum = 0; this.dMax = 0; this.dN = 0;
    this.f = { s: -190, v: 0, sur: 0, k: 0, sw: 0, nx: 7 }; this.ck = 0; this.last = 0; this.near = 0; this.combo = 0; this.comT = 0; this.take = 0; this.falls = 0; this.hits = 0; this.jump = 0; this.top = 0; this.min = 999; this.nextOut = 0; this.passT = 0;
    this.riv = RIV.map((q, k) => ({ id: k, s: 14 + (k % 3) * 9 - (k > 2 ? 34 : 0), a: LA * (3.5 + [-2, 1, 3, -3, 4][k]), v: 46, w: 0, tl: null, th: k * .04, off: 0, nos: 0, out: 0, trouble: 0, push: 0, fall: 0, sk: [.0, .5, .9, .75, .3][k], hold: 0 }));
    this.cars = this.tr.cars.map(q => ({ s: q.s, a: laneA(q.l), l: q.l, v: this.st.endless ? 34 : 34 + this.st.v[0] * .2 + (q.big ? -4 : 3), big: q.big, L: q.big ? 8 : 4.8, W: q.big ? 2.5 : 1.95, inv: 0, out: 0, fly: 0 })); this.surge = 2600; this.alive = 6; if (this.race) this.f.s = -1e5;
  }
  launch() { this.go = true; if (!this.race) { this.f.s = this.p.s - 150; this.f.v = this.base(); } this.p.v = Math.max(this.p.v, 58); this.emit('go'); }
  prog(s = this.p.s) { return this.st.endless ? Math.min(1, s / 20000) : clamp(s / this.st.len, 0, 1); }
  base(s = this.p.s) { return lerp(this.st.v[0], this.st.v[1], this.prog(s)) * [.88, 1, 1.05][this.dif]; }
  emit(k, o = {}) { this.ev.push({ k, ...o }); }
  bad(i, l) { const k = this.tr.get(i, l); return k === HOLE || k === CRACK; }
  gap() { return this.p.s - this.f.s; }
  rank() { let r = 1; for (const q of this.riv) if (!q.out && q.s > this.p.s) r++; return r; }
  /* 何秒後に落ちる・ぶつかるか */
  look() { const p = this.p; if (p.fall || p.inv > 0) return null; for (let t = .04; t < .8; t += .04) { const s = p.s + p.v * t, a = p.a + p.w * Math.min(t, .3); if (this.bad(Math.floor(s / TL), laneOf(a))) return { t, hole: 1 }; for (const c of this.cars) if (!c.out && Math.abs(c.s + c.v * t - s) < c.L / 2 + 2.4 && Math.abs(wrap(c.a - a)) * R < c.W / 2 + .8) return { t, c }; } return null; }
  /* 先を読む: 車線ごとの損を先から順に足し、いちばん安全な車線を選ぶ */
  plan(s, a, v, H = 14, err = 0, self = null) {
    v = Math.max(24, v); const i0 = Math.floor(s / TL), C = new Float32Array(NL), N = new Float32Array(NL), mv = 13 / v * TL / LW; let first = null;
    for (let h = H; h >= 1; h--) { const i = i0 + h, sp = Math.max(1, Math.ceil(mv)); for (let l = 0; l < NL; l++) { let b = 1e9; for (let d = -sp; d <= sp; d++) { if (l + d < 0 || l + d >= NL) continue; const c = C[l + d] + Math.abs(d) * (mv < 1 ? .55 / mv : .4); if (c < b) b = c; } let q = 0; const k = this.tr.get(i, l); if (k === HOLE || k === CRACK) q = 60; else { if (this.bad(i, l - 1)) q += .5; if (this.bad(i, l + 1)) q += .5; if (k === PAD) q -= 1.4; } N[l] = b + q; } for (const c of this.cars) { if (c.out) continue; const t = (h * TL) / Math.max(20, v - c.v), sc = c.s + c.v * (h * TL / v), j = Math.floor(sc / TL); if (Math.abs(j - i) <= (c.big ? 1 : 1)) { N[laneOf(c.a)] += 30; } } C.set(N); if (h === 2) first = Float32Array.from(N); }
    const l0 = laneOf(a); let best = l0, bv = 1e9; for (let d = -4; d <= 4; d++) { const l = l0 + d; if (l < 0 || l >= NL) continue; let q = first[l] + Math.abs(d) * 1.1 + (err ? (this.r() - .5) * err : 0); /* 途中の車線を横切る時の穴 */const n = Math.abs(d); for (let e = 1; e <= n; e++) { const j = i0 + Math.floor(e * .8 / mv * .6); if (this.bad(j, l0 + Math.sign(d) * e)) q += 25; if (this.bad(i0 + 1, l0 + Math.sign(d) * e)) q += e < 2 ? 30 : 0; } if (q < bv) { bv = q; best = l; } } return best;
  }
  step(i) {
    const p = this.p, tr = this.tr, dt = DT; this.tick++; this.t += this.go && !this.over ? dt : 0; const B = this.base(), pr = this.prog();
    /* 縦: アクセルで加速、離すとゆるく減速、ブレーキで急減速 */
    const run = this.go && !this.over, brk = run && i.brk ? 1 : 0, gas = !run || !brk && (i.gas === undefined || i.gas || p.nos > 0 || i.ni && p.nit > .12) ? 1 : 0; p.gas = gas; p.brk = brk; if (brk) { p.nos = 0; p.bo = 0; }
    const cv = this.vsafe(p.s), k0 = tr.bend(p.s); let vt = this.go ? B : 46; if (this.over === 'clear') vt = 40; if (p.nos > 0) vt += 30; if (p.bo > 0) { vt += 13; p.bo -= dt; } const slip = this.slip(); this.dr = slip; if (slip) { vt += 5; p.nit = Math.min(1, p.nit + dt * .05); }
    if (p.df) vt += 3; if (p.fall) vt = B * .5; if (brk && !p.fall) p.v = Math.max(0, p.v - (p.df ? 30 : 46) * dt); else if (!gas && !p.fall) p.v = Math.max(0, p.v - (5 + p.v * .05) * dt); else p.v += clamp(vt - p.v, -26, p.nos > 0 ? 46 : 20) * dt * (p.v > vt ? 1 : 1.5); p.s += p.v * dt; if (!p.fall) this.top = Math.max(this.top, p.v * KMH);
    if (this.go && !this.over) { if (i.ni && !brk && p.nit > .12 && !p.nos && !p.fall) { p.nos = .01; this.emit('nos'); } if (p.nos > 0) { p.nit -= dt / 2.9; p.nos = .01; if (p.nit <= 0 || !i.ni && p.nit < .9 && (p.hold = (p.hold || 0) + dt) > .25) { p.nos = 0; p.hold = 0; p.nit = Math.max(0, p.nit); } if (i.ni) p.hold = 0; } else p.nit = Math.min(1, p.nit + dt * .012); }
    /* 横: 道路を回す */
    const free = !p.fall && this.over !== 'eaten' && this.over !== 'fall'; p.st += ((free ? clamp(i.st || 0, -1, 1) : 0) - p.st) * Math.min(1, dt * 30); const sp = tr.spinAt(p.s), bk = this.bk = tr.bend(p.s); this.drift(p.st, bk, dt); let wt = p.df ? p.st * 1.9 - p.df * .8 : p.st * 2.6 - (Math.abs(p.st) > .1 ? bk * .3 : 0); /* ドリフト中は外へ流れる力とつり合う */
    /* 速すぎるカーブは外へふくらむ。ブレーキで落とすか、ドリフトで曲がる */ const ov = run && !p.fall && Math.abs(k0) > .26 ? clamp((p.v / cv) ** 2 - 1, 0, 1.1) : 0; p.wide = p.df ? 0 : ov; wt -= Math.sign(k0) * ov * (p.df ? .55 : 2.9); const lo_ = Math.min(1, p.v / 26); /* 止まりかけでは横へ動かない */ wt *= lo_; this.spin = sp * lo_; if (free) wt += sp * lo_; p.yaw += ((p.df ? p.df * (.4 + .16 * Math.min(1, p.dt) + .14 * Math.max(0, p.st * p.df)) : p.w * .105) - p.yaw) * Math.min(1, dt * (p.df ? 6 : 8));
    if (this.assist && free && !p.df && Math.abs(i.st || 0) < .06 && !sp) wt += clamp((laneA(laneOf(clamp(p.a + p.w * .1, AMIN, AMAX))) - p.a) * 7, -1.5, 1.5); /* 離したら、流れていく先の車線へ吸いつく */ p.w += (wt - p.w) * Math.min(1, dt * (p.df ? 7 : 14)); if (p.wob > 0) { p.wob -= dt; p.w += Math.sin(this.t * 34) * p.wob * .9 * dt * 20; } p.a += p.w * dt; const ex = 1.05 * Math.cos(p.yaw) + 2.42 * Math.abs(Math.sin(p.yaw)), lo = Math.max(AMIN, (ex - .85) / R), hi = Math.min(AMAX, NL * LA - (ex - .4) / R); if (p.a < lo || p.a > hi) { const sd = p.a < lo ? -1 : 1; p.a = clamp(p.a, lo, hi); if (Math.abs(p.w) > .5 && !p.fall && !p.df) { this.wall = sd; p.v -= p.v * (p.wide > .1 ? .34 : .22) * dt; if (this.tick - this.scr > 14) { this.scr = this.tick; this.emit('scr', { side: sd }); } } if (p.w * sd > 0) p.w *= p.df ? 0 : -.12; } else this.wall = 0; p.lean += (p.st - p.lean) * Math.min(1, dt * 9); if (p.inv > 0) p.inv -= dt;
    this.hole(dt); this.traffic(dt); this.rivals(dt); this.solid(); this.front(dt); if (this.comT > 0 && (this.comT -= dt) <= 0) this.combo = 0;
    if (!this.over && !this.st.endless && p.s >= this.st.len) { this.pos = this.rank(); this.over = 'clear'; this.emit('over', { why: 'clear' }); }
  }
  /* そのカーブを、すべらずに曲がれる速さ */
  vsafe(s) { const k = Math.abs(this.tr.bend(s)); return this.base(s) * (1.1 - .38 * k); }
  /* ドリフト: カーブの内側へ切り続けると後輪が流れる。長く続けるほど、終えた時の加速が大きい */
  drift(st, k, dt) {
    const p = this.p, ok = this.go && !this.over && !p.fall && p.v > 40; if (p.cT > 0 && (p.cT -= dt) <= 0) p.ch = 0;
    if (!p.df) { const d = Math.sign(k); if (ok && Math.abs(k) > .26 && st * d > (p.brk ? .3 : .55)) p.dh += dt * (p.brk ? 3 : 1); /* ブレーキをまぜると、すぐ滑り出す */ else p.dh = ok && Math.abs(k) > .26 && st * d > -.2 ? Math.max(0, p.dh - dt * .6) : 0; /* 小刻みに押しても貯まる */ if (p.dh > .25) { p.df = d; p.dt = p.dg = p.dx = p.lv = p.dh = 0; this.emit('drift'); } return; }
    const q = st * p.df; if (!ok) return this.dend(0); if (q > .2) { p.dg = 0; p.dt += dt; this.dSum += dt; p.nit = Math.min(1, p.nit + dt * .055); } else p.dg += dt; p.dx = k * p.df < .1 ? p.dx + dt : 0;
    const l = p.dt > 2.4 ? 3 : p.dt > 1.4 ? 2 : p.dt > .6 ? 1 : 0; if (l > p.lv) { p.lv = l; this.emit('dlv', { l }); } if (q < -.3 || p.dg > .42 || p.dx > .4) this.dend(1);
  }
  dend(pay) { const p = this.p; if (!p.df) return; p.df = 0; if (!pay || !p.lv) { if (!pay) p.ch = 0; return; } p.ch++; p.cT = 2.4; this.dN++; this.dMax = Math.max(this.dMax, p.dt); const x = 1 + Math.min(3, p.ch - 1) * .2; p.bo = Math.max(p.bo, [0, .45, .8, 1.25][p.lv] * x); p.nit = Math.min(1, p.nit + [0, .05, .1, .18][p.lv] * x); this.emit('dend', { l: p.lv, t: p.dt, ch: p.ch }); }
  slip() { const p = this.p; for (const q of this.riv) if (!q.out && !q.fall && q.s - p.s > 5 && q.s - p.s < 34 && Math.abs(wrap(q.a - p.a)) * R < 1.5) return 1; return 0; }
  bonus(k, t, big) { const p = this.p; this.near++; this.combo++; this.comT = 2.6; p.nit = Math.min(1, p.nit + k * (1 + Math.min(4, this.combo) * .12)); this.emit('near', { t, combo: this.combo, big }); }
  hole(dt) {
    const p = this.p, i = Math.floor(p.s / TL);
    if (p.fall) { p.fall += dt; if (p.fall > 1.05 && !this.over) this.back(); return; } if (this.over) return;
    const f = p.a / LA, l = Math.floor(f), q = (f - l - .5) * LW; /* 車線の中心からのずれ(m) */let on = this.bad(i, l); if (on && Math.abs(q) > LW / 2 - .55 && !this.bad(i, l + Math.sign(q))) on = false; /* 片輪が乗っていれば落ちない */
    if (on && p.inv <= 0) { p.air += dt; const lim = p.nos > 0 ? 14.5 / p.v : .062; if (p.nos > 0) p.hop = Math.min(1, p.hop + dt * 9); if (p.air > lim) { p.fall = .001; p.nos = 0; p.life--; this.falls++; this.combo = 0; this.emit('fall', { left: p.life }); if (p.life <= 0) { this.over = 'fall'; this.pos = this.alive; this.emit('over', { why: 'fall' }); } } }
    else { if (p.air > .05 && p.nos > 0) { this.jump++; this.bonus(.14, 'ジャンプ', 1); } p.air = 0; p.hop = Math.max(0, p.hop - dt * 4); }
    if (tr_(this, i, l) === PAD && p.bo < .7) { if (p.bo <= 0) this.emit('pad'); p.bo = 1.1; p.nit = Math.min(1, p.nit + .07); }
    /* 穴のふちをすれすれで抜ける */ if (i !== this.li) { this.li = i; if (!on && p.inv <= 0 && this.go && this.t - (this.eT || 0) > .55) { const sd = Math.sign(q) || 1, e = LW / 2 - Math.abs(q); if (e < 1.7 && this.bad(i, l + sd)) { this.eT = this.t; this.bonus(.06, 'ふちギリギリ'); } } }
  }
  back() { const p = this.p, i = Math.floor(p.s / TL) + 1; p.fall = 0; p.air = 0; p.inv = 2.4; p.v = this.base() * .72; p.w = 0; const l0 = laneOf(p.a); let b = l0, bv = 1e9; for (let l = 0; l < NL; l++) { let c = Math.abs(wrap(laneA(l) - p.a)) * .6; for (let k = 0; k < 16; k++) if (this.bad(i + k, l)) c += 20 / (k + 1); if (c < bv) { bv = c; b = l; } } p.a += wrap(laneA(b) - p.a); this.f.s = Math.min(this.f.s, p.s - [70, 48, 40][this.dif]); this.emit('back'); }
  traffic(dt) {
    const p = this.p; for (const c of this.cars) {
      if (c.out) { c.out += dt; if (c.fly) { c.s += c.fv * dt; c.a += c.fly * dt * .75; } continue; } if (c.s < this.f.s) { c.out = .001; continue; } if (c.s - p.s > 700) continue; if (this.go) c.s += c.v * dt; if (c.inv > 0) c.inv -= dt; const i = Math.floor((c.s + c.L / 2 + 4) / TL); /* 無人車は穴の手前で車線を替える */
      if (this.bad(i, c.l) || this.bad(i + 1, c.l)) { const d = c.l < NL - 1 && !this.bad(i, c.l + 1) && !this.bad(i + 1, c.l + 1) ? 1 : c.l > 0 && !this.bad(i, c.l - 1) && !this.bad(i + 1, c.l - 1) ? -1 : 0; if (d) c.l = clamp(c.l + d, 0, NL - 1); else { c.v = Math.max(0, c.v - 60 * dt); } } c.a += clamp(wrap(laneA(c.l) - c.a), -1.6 * dt, 1.6 * dt); if (this.bad(Math.floor(c.s / TL), laneOf(c.a))) { c.out = .001; continue; }
      if (p.fall || this.over) continue; const g = c.s - p.s, dx = wrap(c.a - p.a) * R, o = (c.L + 4.9) / 2 + .1 - Math.abs(g); if (o > 0 && Math.abs(dx) < c.W / 2 + 1.1 + Math.abs(Math.sin(p.yaw)) * 1.5 && c.inv <= 0 && p.inv <= 0) { c.inv = 1.2; this.hits++; this.combo = 0; this.dend(0); const side = Math.abs(dx) > c.W / 2 + .45; const ag = this.t - (p.hT || -9) < 1.6; /* 立て続けの衝突では、二重に急減速しない */ p.hT = this.t; const v0 = p.v; p.v = side ? p.v * (ag ? .97 : .86) : Math.max(c.v, p.v * (ag ? .9 : .56)); p.nos = 0; p.wob = side ? .25 : .5; p.w -= Math.sign(dx || 1) * (side ? 1.2 : 1.9); c.v += 26; c.out = side ? 0 : .001; c.fly = side ? 0 : Math.sign(dx) || (p.a > AMAX / 2 ? -1 : 1); c.fv = v0 * .96; this.emit('hit', { f: side ? .4 : 1, side: Math.sign(dx) }); }
      if (!c.ps && g < -2) { c.ps = 1; if (Math.abs(dx) < c.W / 2 + 2.1 && c.inv <= 0 && p.inv <= 0) this.bonus(.085, 'すれすれ', c.big); }
    }
  }
  /* 崩壊が迫る波: 先走りのひび割れが、自分から遠い面だけを先に落とす */
  crackAhead(k) { const p = this.p, tr = this.tr, i0 = Math.floor(p.s / TL), l0 = laneOf(p.a); for (let i = i0 + 7; i < Math.min(tr.rings - 9, i0 + 17); i++) for (let l = 0; l < NL; l++) { const far = Math.abs(l - l0), bd = Math.abs(l + .5 - tr.safe[i]); if (far >= 2 && bd > Math.min(tr.wid[i], 3) / 2 + .8 && tr.get(i, l) === 0 && this.r() < k) tr.pend(i, l, CRACK); } }
  /* 崩壊の先頭。離しすぎると追い上げ、近すぎると少しだけ手をゆるめる */
  front(dt) {
    const f = this.f, p = this.p; if (!this.go) return; if (this.race) { if (this.over) return; const c = Math.floor(p.s / this.st.len * 3); if (c > this.ck && c < 3) { this.ck = c; p.nit = Math.min(1, p.nit + .3); this.emit('chk', { left: this.st.len - p.s, r: this.rank() }); } if (!this.last && this.st.len - p.s < 1000) { this.last = 1; this.emit('last'); } return; } if (this.over === 'clear') { f.v += (170 - f.v) * dt * 3; f.s = Math.min(p.s - 30, f.s + f.v * dt); return; } if (this.over) { f.s += Math.max(60, f.v) * dt * .8; return; }
    const B = this.base(), g = this.gap(), want = lerp([145, 98, 84][this.dif], [92, 54, 46][this.dif], this.prog()); let k = .985; if (g > want) k += Math.min(.3, (g - want) / 300); else if (g < 30) k = [.86, .92, .95][this.dif]; else if (g < 48) k = .965;
    /* 寄せては返す波。始まって7秒で一度、足もとまで迫る */
    if (this.t > f.nx && !f.sur) { f.sw = 4.6; f.nx = this.t + [21, 16, 13][this.dif]; this.crackAhead(.34); this.emit('swell'); } if (f.sw > 0) { const to = [44, 32, 27][this.dif]; if (g < to + 9) f.sw -= dt * 2; else f.sw -= dt * .45; k = g > to ? p.v / B + clamp((g - to) / 90, .03, .42) : .96; if (p.fall || p.inv > 0) f.sw = 0; } else if (g < want * .62 && !f.sur) k = Math.min(k, .93);
    if (!this.st.endless) { const c = Math.floor(p.s / this.st.len * 3); if (c > this.ck && c < 3) { this.ck = c; p.nit = Math.min(1, p.nit + .3); const fix = this.dif < 2 && p.life < [6, 4][this.dif] ? 1 : 0; p.life += fix; this.emit('chk', { left: this.st.len - p.s, fix }); } if (!this.last && this.st.len - p.s < 1000) { this.last = 1; this.emit('last'); } }
    if (p.s > this.surge) { this.surge += this.st.endless ? 2600 : this.st.len * .27; f.sur = 6; p.nit = Math.min(1, p.nit + .35); this.crackAhead(.45); this.emit('surge'); } if (f.sur > 0) { f.sur -= dt; k += [.05, .09, .12][this.dif]; if (this.dif < 2 && g < 34) k = Math.min(k, .97); } if (g < 30 && !p.fall) k = Math.min(k, (p.v + [1.5, 2.5, 6][this.dif]) / B); /* 足もとまで来たら詰め寄る速さに上限。一度の接触では飲まれない */ if (p.fall) k *= .7;
    f.v += (B * k - f.v) * Math.min(1, dt * 2.5); f.s += f.v * dt; if (this.t > 3) this.min = Math.min(this.min, g); if (g < 4) { this.pos = this.alive; this.over = 'eaten'; p.fall = .001; this.emit('over', { why: 'eaten' }); }
  }
  rivals(dt) {
    const p = this.p, B = this.base(), pr = this.prog(), L = this.riv; const live = L.filter(q => !q.out);
    /* 脱落: 決まった場所で、いちばん後ろのライバルの車が不調になる */
    const cut = [.1, .22, .36, .55, .8]; if (!this.race && this.go && this.nextOut < cut.length && pr > cut[this.nextOut]) { this.nextOut++; if (live.length > (this.st.endless ? 0 : 2)) { const q = live.reduce((a, b) => a.s - a.sk * 60 < b.s - b.sk * 60 ? a : b); q.trouble = 1; } }
    for (const q of L) {
      if (q.out) { q.out += dt; continue; } if (q.fall) { q.fall += dt; if (q.fall > 1.1) { q.out = .001; this.lose(q, q.push > -9 && q.hitT && this.t - q.hitT < 2.6); } q.s += q.v * .6 * dt; continue; }
      /* ペース: 序盤は自分のまわりで競り合い、終盤は自分の力で走る */
      const e = [-1, 1.6, 3.8][this.dif] + q.sk * 3.4 + (this.race ? RP[this.si] : 0), g = q.s - p.s; if (this.tick % 240 === q.id * 40) q.off = (this.r() - .35) * 60 + q.sk * 26; let vt = B + 1; if (pr < .66 || this.st.endless) vt += clamp((q.off - g) * .16, this.race ? -16 : -7, 11); else { vt += e; if (g > 95) vt -= this.race ? Math.min(12, (g - 95) * .1) : (g - 95) * .09; if (g < -60) vt += Math.min(9, (-60 - g) * .07); if (this.r() < dt * .34 && q.nos <= 0) q.nos = 1.8; } if (q.nos > 0) { q.nos -= dt; vt += 17; } if (q.s - this.f.s < 42 && !(q.hitT && this.t - q.hitT < 2)) vt = Math.max(vt, this.f.v + 7); /* 元気な車は自力で逃げる */ if (q.trouble) vt = B * .62; if (this.race && this.go && q.nos <= 0) vt *= 1 - .07 * Math.max(0, Math.abs(this.tr.bend(q.s)) - .3) * (1.4 - q.sk); if (!this.go) vt = 46; if (this.over === 'clear') vt = 44; q.brake = q.trouble ? 1 : 0;
      q.v += clamp(vt - q.v, -24, 24) * dt * 1.3; q.s += q.v * dt; if (q.inv > 0) q.inv -= dt;
      if ((q.th -= dt) < 0) { q.th = .13; q.tl = this.plan(q.s, q.a, q.v, 13); /* 体当たり: 並んだら幅寄せ */ if (this.go && pr > .15 && this.dif > 0 && Math.abs(g) < 5 && Math.abs(wrap(q.a - p.a)) * R < 6 && this.r() < .06 * this.dif && !this.bad(Math.floor(q.s / TL) + 1, laneOf(p.a))) q.tl = laneOf(p.a); else if (Math.abs(g) < 10 && q.tl === laneOf(p.a)) { const l = laneOf(q.a), i = Math.floor(q.s / TL), sd = Math.sign(wrap(q.a - p.a)) || 1, a = l === q.tl ? clamp(l + sd, 0, NL - 1) : l; if (![1, 2, 3].some(k => this.bad(i + k, a))) q.tl = a; } }
      let w = q.tl === null ? 0 : clamp(wrap(laneA(q.tl) - q.a) * 6, -2.3, 2.3); if (q.push) { w += q.push; q.push *= Math.exp(-dt * 3.4); if (Math.abs(q.push) < .1) q.push = 0; } q.w += (w - q.w) * Math.min(1, dt * 10); q.a += q.w * dt; if (q.a < AMIN || q.a > AMAX) { q.a = clamp(q.a, AMIN, AMAX); q.w *= -.2; }
      const li = laneOf(q.a), ri = Math.floor(q.s / TL), fr = (q.a / LA - Math.floor(q.a / LA) - .5) * LW; if (this.bad(ri, li) && Math.abs(fr) < LW / 2 - .6) { q.airT = (q.airT || 0) + dt; if (q.airT > .06) { if (q.hitT && this.t - q.hitT < 2) q.fall = .001; else { /* 自分のミスでは落ちず、ふらついて遅れる */ q.airT = 0; } } } else q.airT = 0;
      if (q.s < this.f.s + 3) { q.out = .001; this.lose(q, false); continue; }
    }
    for (const q of L) if (!q.out) { const bk = this.tr.bend(q.s), t = !q.fall && this.go && Math.abs(bk) > .34 ? bk * .42 : 0; q.yaw = (q.yaw || 0) + (t - (q.yaw || 0)) * Math.min(1, dt * 4); }
    for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) { const x = L[a], y = L[b]; if (x.out || y.out || Math.abs(x.s - y.s) > 5) continue; const d = wrap(y.a - x.a); if (Math.abs(d) * R < 2.3) { const k = Math.sign(d || 1) * dt * 1.5, z = x.s < y.s ? x : y; x.a = clamp(x.a - k, AMIN, AMAX); y.a = clamp(y.a + k, AMIN, AMAX); if (Math.abs(x.s - y.s) > 1.5) z.v -= 26 * dt; /* 重なって走らない */ } }
    if (this.go && !this.over) { const r = this.rank(); if (this.lr && r !== this.lr && this.t - this.passT > .6) { this.passT = this.t; this.emit('rank', { r, up: r < this.lr }); } this.lr = r; }
  }
  /* 車体は固い: 向きも入れた四角どうしで調べ、重なったぶんを毎回その場で押し戻す */
  solid() {
    const p = this.p, B = this.bd || (this.bd = []); let n = 0; const add = (o, k, y, hl, hw, m) => { const b = B[n] || (B[n] = {}); n++; b.o = o; b.k = k; b.c = Math.cos(y); b.n = Math.sin(y); b.hl = hl; b.hw = hw; b.m = m; };
    if (!p.fall && this.over !== 'eaten' && this.over !== 'fall') add(p, 0, p.yaw, 2.42, 1.04, 1); for (const q of this.riv) if (!q.out && !q.fall) add(q, 1, (q.yaw || 0) + q.w * .105, 2.42, 1.04, 1); for (const c of this.cars) if (!c.out && c.s - p.s > -160 && c.s - p.s < 260) add(c, 2, 0, c.L / 2, c.W / 2, c.big ? 5 : 1.6);
    for (let it = 0; it < 3; it++) { let any = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = B[i], b = B[j], ds = b.o.s - a.o.s, dx = (b.o.a - a.o.a) * R; if (Math.abs(ds) > a.hl + b.hl + 1 || Math.abs(dx) > 5.4) continue; let m = 1e9, U = 0, V = 0;
      for (let k = 0; k < 4; k++) { const P = k < 2 ? a : b, u = k & 1 ? -P.n : P.c, v = k & 1 ? P.c : P.n, r = Q => Q.hl * Math.abs(Q.c * u + Q.n * v) + Q.hw * Math.abs(Q.c * v - Q.n * u), d = ds * u + dx * v, o = r(a) + r(b) - Math.abs(d); if (o <= 0) { m = 0; break; } /* 横へよけるほうを少し優先 */ const w = o * (Math.abs(u) > .7 ? 1.25 : 1); if (w < m) { m = w; const g = (d < 0 ? -1 : 1) * o; U = u * g; V = v * g; } }
      if (!m) continue; any = 1; if (!it) this.touch(a, b, U, V); const t = b.m / (a.m + b.m); a.o.s -= U * t; b.o.s += U * (1 - t); const x0 = a.o.a - V * t / R, y0 = b.o.a + V * (1 - t) / R, x1 = clamp(x0, AMIN, AMAX), y1 = clamp(y0, AMIN, AMAX); a.o.a = clamp(x1 + (y1 - y0), AMIN, AMAX); b.o.a = clamp(y1 + (x1 - x0), AMIN, AMAX); /* 壁ぎわでは、押し戻せないぶんを相手が動く */
    } if (!any) break; }
  }
  /* 触れた瞬間の速度のやりとり */
  touch(a, b, U, V) {
    const A = a.o, C = b.o, rear = Math.abs(U) > Math.abs(V); if (a.k === 0 && b.k === 1 && !this.over && !(C.inv > 0)) this.bump(C, Math.sign(V || C.a - A.a) || 1, rear);
    /* ぶつかった直後にまた一般車へ当たった: 相手をはじき飛ばし、二重の急減速はしない */ if (rear && a.k < 2 && b.k === 2 && C.s > A.s && A.v > C.v + 6) { C.out = .01; C.fly = Math.sign(V || C.a - A.a) || 1; C.fv = A.v * .98; A.v *= .9; if (!a.k) this.emit('bump', { f: .8, side: C.fly }); return; }
    if (rear) { const [r, f] = C.s > A.s ? [a, b] : [b, a]; if (r.o.v > f.o.v) { const t = f.m / (r.m + f.m), d = r.o.v - f.o.v; r.o.v -= d * t; f.o.v += d * (1 - t); } } else if (a.k < 2) { /* 横どうしは、押し合う向きの速さだけを消す */ const g = Math.sign(V), wa = A.w || 0, wb = C.w || 0; if ((wa - wb) * g > 0) { const v = b.k === 2 ? 0 : (wa + wb) / 2; A.w = v; if (b.k < 2) C.w = v; } }
    if (a.k === 0 && this.tick - (this.gT || 0) > 11) { this.gT = this.tick; this.emit('grind', { side: Math.sign(V), rear }); }
  }
  /* 接触: 横から押すと相手がはじけ、穴へ落とせる */
  bump(q, sg, rear) { const p = this.p; q.inv = 1.1; const pw = clamp((p.w * sg) - (q.w * sg), 0, 4); if (rear) { if (q.s > p.s) { p.v = Math.max(Math.min(p.v, q.v - 1), p.v * .9); q.v += 6; } else { q.v = Math.min(q.v, p.v - 1); p.v += 3; } } q.push = sg * ((rear ? 1 : 2.6) + pw * 1.6 + (p.nos > 0 ? 1.5 : 0)); if (pw > 1.3 || p.nos > 0 && pw > .5) q.hitT = this.t; /* 自分から押した時だけ落とせる */ if (this.race && pw > 1.1) { q.v -= 13; q.spn = 1; this.take++; this.p.nit = Math.min(1, this.p.nit + .2); this.emit('knock', { q }); } p.w -= sg * (pw > 1 ? .7 : 1.7); this.emit('bump', { f: .35 + pw * .15, side: sg }); }
  lose(q, by) { this.alive--; if (by) { this.take++; this.p.nit = Math.min(1, this.p.nit + .5); } this.emit('out', { q, by, left: this.alive }); }
  score() {
    if (this.race) { const p = this.p, w = this.pos, place = [0, 5000, 3600, 2700, 2000, 1500, 1200][w] || 0, par = this.st.len / ((this.st.v[0] + this.st.v[1]) / 2), dist = Math.round(clamp((par * 1.35 - this.t) / (par * .35), 0, 1.2) * 2500), life = Math.max(0, 2000 - this.hits * 250), sty = Math.min(4000, this.near * 60 + Math.round(this.dSum * 60)) + this.take * 250, total = Math.round((place + dist + life + sty) * [.8, 1, 1.25][this.dif]); return { place, dist, life, sty, total, rank: w === 1 ? (this.hits <= 5 ? 'S' : 'A') : w < 4 ? 'B' : w < 6 ? 'C' : 'D' }; }
    const c = this.over === 'clear', p = this.p, E = this.st.endless; const place = c ? [0, 4000, 2800, 2000, 1500, 1200, 1000][this.pos] : 0, dist = Math.round(E ? p.s : Math.min(1, p.s / this.st.len) * 2500), life = c ? p.life * [200, 400, 700][this.dif] : 0, sty = Math.min(4000, this.near * 60 + this.jump * 120 + Math.round(this.dSum * 60)) + this.take * 600; let total = place + dist + life + sty; total = Math.round(total * [.8, 1, 1.25][this.dif]);
    let rank = E ? p.s > 16000 ? 'S' : p.s > 10000 ? 'A' : p.s > 6000 ? 'B' : p.s > 3000 ? 'C' : 'D' : !c ? 'D' : this.pos === 1 ? (this.falls === 0 ? 'S' : 'A') : this.pos === 2 ? 'B' : 'C'; return { place, dist, life, sty, total, rank };
  }
}
const tr_ = (S, i, l) => S.tr.get(i, l);
/* 自動運転 (デモと検証用)。k: 判断のおそさと迷い */
class Bot { constructor(k = 0, seed = 1) { this.k = k; this.r = RNG(seed * 17 + 3); this.t = 0; this.l = null; this.ni = 0; } go(S) { const p = S.p; if ((this.t -= DT) < 0) { this.t = .07 + this.k * .16 * this.r(); this.l = S.plan(p.s, p.a, p.v, Math.round(14 - this.k * 6), this.k * 9); const g = S.race ? 999 : S.gap(); this.ni = p.nit > .5 && (g < 75 || S.race && Math.abs(S.bk || 0) < .3 && p.nit > .6 || S.prog() > .72 || this.r() < .02) || p.nos && p.nit > .03 ? 1 : 0; } const d = wrap(laneA(this.l ?? 0) - p.a) * R; let st = clamp(d * .55 - p.w * .12 - (S.spin || 0) * .39 + (S.race && !p.df ? Math.sign(S.bk || 0) * (p.wide || 0) * 1.1 : 0), -1, 1); /* カーブでは内側へ切ってドリフトを保つ */ const k = S.bk || 0, c = Math.sign(k); if (!this.nd && this.k < .6 && S.go && Math.abs(k) > .3 && !S.spin) { if (p.df) st = clamp(p.df * .42 + d * .4 - p.w * .1, -1, 1); else if (d * c > -.6 && !S.bad(Math.floor(p.s / TL) + 1, laneOf(p.a) + c) && (c > 0 ? p.a < AMAX - LA : p.a > AMIN + LA)) st = c * .62; } /* 速さ: ドリフトに入れない時と、前がふさがっている時はブレーキ */ let brk = 0, gas = 1; if (S.race && S.go && !p.nos) { const vs = S.vsafe(p.s + p.v * .35); if (!p.df && p.v > vs * (1.12 + this.k * .1) && Math.abs(k) > .3 && this.k >= .6) brk = 1; const lk = S.look(); if (lk && lk.c && lk.t < .3 && Math.abs(lk.c.a - p.a) * R < 1.2 && this.r() < .5) brk = 1; } return { st, ni: this.ni, gas, brk }; } }
if (typeof module !== 'undefined') module.exports = { Sim, Bot };
