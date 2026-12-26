/* GOAT CLIMB KING — rivals.js
   山頂まで競争するライバルのヤギ4頭（描画なしで動くので、自動テストできる） */
(function (G) {
'use strict';
const { clamp, lerp, sm, rng, surf, frame, lane, CHASM, DEAD, chasmW, VTOP } = G.W;
/* L ルート / an 持ち場(自分との差m) / du 速さ / slip 足を滑らせやすさ / ram 体当たりに来る / gold 終盤に黄金覚醒 */
const DEF = [
  { n: 'ドンガ', t: '落ちない堅実派', c: [.62, .36, .18], hex: '#c98148', L: 0, o: 3, an: -30, du: .95, slip: .25, ram: 0, gold: 0 },
  { n: 'ハネ', t: '大ジャンプが得意', c: [.45, .85, 1.3], hex: '#63c8ff', L: 1, o: -4, an: 10, du: .98, slip: .8, ram: 0, gold: 0 },
  { n: 'アカツノ', t: '体当たりしてくる', c: [1.25, .22, .14], hex: '#ff5a43', L: 2, o: 3, an: 25, du: 1, slip: 1, ram: 1, gold: 0 },
  { n: 'ヨルオウ', t: '山の王者', c: [.1, .09, .14], hex: '#c79bff', L: 1, o: 5, an: 60, du: 1.05, slip: .3, ram: .4, gold: 1 }];
/* 強さごとの: 遅い相手への最低の速さ / 速い相手についていける上限 / 全体の速さ */
const LV = [{ lo: 7, hi: 21, k: .86, m: 1.02 }, { lo: 8.5, hi: 33, k: 1, m: 1.12 }, { lo: 17, hi: 40, k: 1.08, m: 1.4 }];
G.PTS.butt = 800;

class Rivals {
  constructor(o = {}) {
    this.on = o.on || (() => { }); this.lv = LV[o.lv ?? 1]; this.R = rng(o.seed || (Math.random() * 1e9)); this.pace = 0; this.fin = 0; this.rank = 5; this.done = 0; this.t = 0; this.rkT = 0; this.shown = 5;
    this.list = DEF.map((q, i) => { const u = [-9, -4.5, 4.5, 9][i], r = { q, i, u, v: 2, h: 0, su: 0, sv: 0, sh: 0, head: 0, mode: 'ground', charge: -1, impact: 0, stT: 0, big: 0, n: [0, 1, 0], slabs: [], tv: 2, cd: 0, slipT: 9 + this.R() * 10, goldT: 0, used: 0, ground: (a, b) => surf(a, b, true), normal: G.Sim.prototype.normal, k: 1, wob: this.R() * 9 }; r.h = r.ground(u, 2); r.normal(r.n, 1); return r; });
  }
  tu(r, v) { const d = DEAD.find(d => v > d[0] - 70 && v < d[0] + 22); return lane(r.q.L, v) + (d && r.q.L === 1 ? 20 : r.q.o * sm(0, 120, v)) + Math.sin(v / 37 + r.wob) * 1.6; }
  hop(r, len, sp, hi) { r.mode = 'air'; r.airT = 0; r.j = { v: r.v, len, T: Math.max(.45, len / sp), hi, h: r.h, h1: r.ground(this.tu(r, r.v + len), r.v + len) }; r.big = clamp(hi / 9); }
  tumble(r, why) { r.mode = 'fall'; r.fallT = 0; r.sv = -6; r.sh = 7; r.goldT = 0; r.need = why ? 1.35 : 1.05; r.cd = 3; this.on('rfall', { r, why }); }
  step(dt, S) {
    if (dt <= 0) return; this.t += dt;
    const prog = clamp(S.v / VTOP), last = sm(.84, .9, prog);
    if (!S.done) { const p = Math.max(0, (S.v - (this.pv ?? S.v)) / dt); this.pace += (Math.min(p, 60) - this.pace) * Math.min(1, dt / 14); if (this.t < 14) this.pace = Math.max(this.pace, 14); } this.pv = S.v;
    for (const r of this.list) this.one(r, dt, S, prog, last);
    // 順位
    if (!S.done) { this.rank = 1 + this.list.filter(r => r.fin || r.v > S.v).length; if (this.rank !== this.shown) { if ((this.rkT += dt) > .3) { this.on('rank', { up: this.rank < this.shown, r: this.rank }); this.shown = this.rank; this.rkT = 0; } } else this.rkT = 0; }
    else if (!this.done) { this.done = 1; this.rank = this.shown = 1 + this.fin; }
  }
  one(r, dt, S, prog, last) {
    const q = r.q, lv = this.lv, f = frame(r.v), st = sm(.7, 1.3, f.th); r.cd = Math.max(0, r.cd - dt);
    if (r.fin) { // 山頂で待つ
      const tv = VTOP + 10 + r.fin * 1.5, tu = [-7, 9, -11, 13][r.i], d = Math.hypot(tv - r.v, tu - r.u); r.mode = 'ground'; r.goldT = 0; const k = d > .6 ? Math.min(9, d * 1.5) / d : 0; r.su = (tu - r.u) * k; r.sv = (tv - r.v) * k; r.u += r.su * dt; r.v += r.sv * dt; r.h = r.ground(r.u, r.v); if (k) r.head = Math.atan2(r.su, r.sv); else r.head += Math.atan2(Math.sin(2.6 - r.head), Math.cos(2.6 - r.head)) * Math.min(1, dt * 3); r.normal(r.n, Math.min(1, dt * 12)); return;
    }
    const pu = r.u, pv = r.v;
    // 自分の調子に合わせて張り合う。終盤は手加減も追い上げも小さくなり、実力の勝負になる
    const net = S.v / Math.max(20, S.t); /* 落ちて戻った分も含めた、実際の進み */
    const e = r.v - S.v - q.an * (1 - .5 * prog) * lv.k, slow = lerp(.55, .86, last), fast = lerp(1.75, 1.3, last);
    let V = clamp(Math.min(this.pace, net * lv.m), lv.lo, lv.hi) * q.du * lv.k * (S.done ? 1 : e > 0 ? lerp(1, slow, clamp(e / 170)) : lerp(1, fast, clamp(-e / 130)));
    if (r.v < 60) V = Math.min(V, 16 + r.i); if (S.wind.f > .3 && r.v > 1850 && r.v < 2690) V *= .8;
    if (q.gold && !r.used && r.v > VTOP - 620 && !S.done && e < 60) { r.used = 1; r.goldT = lv.k > 1 ? 4.6 : lv.k < 1 ? 2 : 3.6; this.on('rgold', { r }); }
    if (r.goldT > 0) { r.goldT -= dt; V = Math.max(V, 48); }
    r.tv += V * dt; r.tv = clamp(r.tv, r.v - 3, r.v + 45);
    if (r.mode === 'fall') {
      r.fallT += dt; r.sh -= 18 * dt; r.sv = Math.max(-46, r.sv - 34 * dt); r.v = Math.max(3, r.v + r.sv * dt); r.h = Math.max(r.h + r.sh * dt, r.ground(r.u, r.v) + 1.6); r.tv = r.v;
      if (r.fallT > r.need) { r.mode = 'ground'; r.sv = 0; r.sh = 0; r.h = r.ground(r.u, r.v); r.impact = 9; r.stT = .9; }
    } else if (r.mode === 'air') {
      const j = r.j; r.airT += dt; const k = clamp(r.airT / j.T); r.v = j.v + j.len * k; const w = Math.sin(k * Math.PI) * j.hi, base = lerp(j.h, j.h1, k); r.h = Math.max(base + w, r.ground(r.u, r.v) + Math.min(w, .4)); r.sh = Math.cos(k * Math.PI) * j.hi * Math.PI / j.T; r.sv = j.len / j.T; r.u += clamp((this.tu(r, r.v + 8) - r.u) * 2, -14, 14) * dt;
      if (k >= 1) { r.mode = 'ground'; r.impact = 8; r.h = r.ground(r.u, r.v); r.sh = 0; this.on('rland', { r }); }
    } else {
      r.stT = Math.max(0, r.stT - dt); let tu = this.tu(r, r.v + 10); const du = S.u - r.u, dv = S.v - r.v, near = q.ram && !S.done && r.cd <= 0 && Math.abs(dv) < 16 && Math.abs(du) < 26 && r.v > 60; if (near) tu = lerp(tu, S.u, q.ram); // 体当たりをねらう
      let sp = Math.min(V, r.goldT > 0 ? 48 : lerp(15, 21, st)) * (r.stT > 0 ? .25 : 1); if (r.tv - r.v < -1) sp *= .8;
      r.sv += (sp - r.sv) * Math.min(1, dt * 5); r.v += r.sv * dt; r.u += clamp((tu - r.u) * 1.6, -13, 13) * dt; r.h = r.ground(r.u, r.v); r.sh = 0;
      const c = CHASM.find(([a, w]) => r.v > a - 8 && r.v < a + chasmW(w, r.u)); if (c) this.hop(r, c[0] + chasmW(c[1], r.u) + 7 - r.v, 34, 8);
      else if (r.stT <= 0 && r.tv - r.v > (r.i === 1 ? 7 : 11) && r.v < VTOP - 50 && !CHASM.some(([a, w]) => a > r.v && a < r.v + 48)) { const len = clamp((r.tv - r.v) * 1.9 + this.R() * 8, 18, 46); this.hop(r, len, Math.max(33, V * 1.35), len * .17); }
      // 足を滑らせる。見えている時ほど起きやすい
      if (st > .6 && r.goldT <= 0 && (r.slipT -= dt * q.slip * (dv < 0 && dv > -130 ? 1 : .35) * (1 - last * .7)) < 0) { r.slipT = 14 + this.R() * 14; if (r.v > 300) this.tumble(r); }
    }
    // 体当たり
    if (!S.done && r.cd <= 0 && r.mode !== 'fall' && ['ground', 'air'].includes(S.mode) && S.v > 25 && Math.abs(S.u - r.u) < 2.2 && Math.abs(S.v - r.v) < 2.6 && Math.abs(S.h - r.h) < 3) {
      const win = S.goldT > 0 || r.goldT <= 0 && (S.mode === 'air' || S.sv > r.sv + 5); r.cd = 2.6;
      if (win) { this.tumble(r, 1); S.add('butt', `${q.n}を頭突き`, 14); }
      else if (S.inv <= 0) { S.grip = Math.max(8, S.grip - (S.n[1] < .56 ? 12 : 0)); S.sv = Math.min(S.sv, 0) * .5 - 3; S.su = (Math.sign(S.u - r.u) || 1) * 11; S.combo = 0; this.on('butted', { r }); }
    }
    r.su = (r.u - pu) / dt; const vv = (r.v - pv) / dt; if (r.mode !== 'fall') { const a = Math.atan2(r.su, Math.max(3, vv)); r.head += (a - r.head) * Math.min(1, dt * 9); }
    r.normal(r.n, Math.min(1, dt * 12));
    if (r.v >= VTOP) { r.fin = ++this.fin; r.ft = this.t; r.mode = 'ground'; if (!S.done) this.on('rgoal', { r }); }
  }
}
G.Rivals = Rivals; G.RIVAL_DEF = DEF;
})(globalThis);
