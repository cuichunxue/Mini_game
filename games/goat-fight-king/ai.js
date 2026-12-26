/* GOAT FIGHT KING — ai.js
   CPU対戦AI。相手の「入力」は読まず、反応時間だけ遅れた「見た目の状態」から判断する */
(function (G) {
'use strict';
const { clamp, lerp, angd } = G.W;
const LV = [ // 難易度は反応時間・判断精度・戦術の幅で決まる
  { react: .46, wind: 1.05, acc: .42, aggr: .42, feint: 0, guard: .16, dodge: .08, punish: .15, ret: .35, lock: .32, herd: .1, rest: [.8, 1.5], gold: .4 },
  { react: .33, wind: .74, acc: .62, aggr: .62, feint: .08, guard: .34, dodge: .2, punish: .4, ret: .6, lock: .5, herd: .3, rest: [.45, 1.0], gold: .7 },
  { react: .25, wind: .58, acc: .8, aggr: .8, feint: .24, guard: .46, dodge: .34, punish: .7, ret: .82, lock: .66, herd: .55, rest: [.22, .6], gold: .9 },
  { react: .20, wind: .5, acc: .9, aggr: .92, feint: .30, guard: .5, dodge: .42, punish: .85, ret: .93, lock: .76, herd: .7, rest: [.12, .4], gold: 1 }];
class AI {
  constructor(sim, id, lvl, rand) { this.s = sim; this.me = id; this.L = LV[lvl]; this.king = lvl === 3; this.r = rand || Math.random; this.h = []; this.mode = 'observe'; this.t = 0; this.dur = .6; this.side = 1; this.seen = -1; this.act = null; this.hab = { butt: 1, mega: 1, ham: 1, dodge: 1, guard: 1, n: 5 }; this.last = ''; this.retT = -1; this.lp = 0; this.wasAtk = 0; }
  go(m, d) { this.mode = m; this.t = 0; this.dur = d; this.act = null; }
  habit(k) { return this.king ? this.hab[k] / this.hab.n : .2; } // KING：プレイヤーの行動傾向
  think(dt) {
    const S = this.s, g = S.g[this.me], f = S.g[1 - this.me], L = this.L, r = this.r, o = { mx: 0, mz: 0, atk: 0, down: 0, guard: 0, dodge: 0, gold: 0, ham: 0, paw: 0 }; this.t += dt;
    this.h.push({ x: f.x, z: f.z, vx: f.vx, vz: f.vz, st: f.st, aid: f.aid, y: f.y, yaw: f.yaw, chg: f.chg, inv: f.inv, gold: f.gold }); const n = Math.round(L.react * 120); if (this.h.length > n + 1) this.h.shift(); const e = this.h[0];
    if (e.st !== this.last) { if (this.hab[e.st] != null) { this.hab[e.st]++; this.hab.n++; } this.last = e.st; }
    if (S.phase !== 'fight') { this.go('observe', .15 + r() * .4); this.retT = -1; return this.done(o); }
    // 角ロック：タイミングを精度に応じて狙う
    if (S.lock) { const c = S.cursor(), L2 = S.lock; const s = this.me ? -1 : 1; o.mx = L2.nx * s * L.lock; o.mz = L2.nz * s * L.lock; const near = Math.abs(c) < .3; if (near && !this.lp) { this.lp = 1; if (r() < L.lock * .72) o.down = 1; } if (!near) { if (this.lp && r() < (1 - L.lock) * .012) o.down = 1; if (Math.abs(c) > .6) this.lp = 0; } this.go('observe', .3); return this.done(o); }
    // 復帰：壁を蹴る
    if (g.y < -.8 && g.st !== 'cling') { if (this.retT < 0) this.retT = r() < L.ret ? L.react + r() * .4 : 9; else if ((this.retT -= dt) <= 0) { o.down = 1; this.retT = 9; } return this.done(o); } else if (g.gnd) this.retT = -1;
    const ex = e.x + e.vx * L.react * L.acc, ez = e.z + e.vz * L.react * L.acc, dx = ex - g.x, dz = ez - g.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, gr = Math.hypot(g.x, g.z), re = S.edge(Math.atan2(g.z, g.x)), room = re - gr; const reach = g.s.hl + g.s.r * 1.6 + f.s.r + (g.id ? 1.9 : 2.0);
    const go = (x, z, k = 1) => { const l = Math.hypot(x, z) || 1; o.mx = x / l * k; o.mz = z / l * k; };
    const facing = Math.abs(angd(g.yaw, Math.atan2(ux, uz)));
    // 目の前の攻撃への反応（1回の攻撃につき1度だけ判断）
    const inc = (e.st === 'mega' || e.st === 'hamAir' || e.st === 'butt') && e.aid !== this.seen && d < (e.st === 'mega' ? 11 : 5);
    if (inc && (g.free || g.st === 'charge')) { this.seen = e.aid; const m = 1 + (this.king ? (this.habit(e.st) - .2) * 1.5 : 0), k = r(); if (e.st === 'mega' && k < L.dodge * m && !g.cd.dodge) this.go('dodge', .2); else if (k < (L.dodge + L.guard) * m) this.go(e.st === 'hamAir' && r() < .6 ? 'evade' : 'guard', .35 + r() * .3); else if (e.st === 'mega' && r() < L.aggr * .4 && !g.cd.butt) this.go('clash', .3); }
    // 相手の隙：空振り・着地・カウンターチャンス
    if (g.free && this.mode !== 'punish' && (g.ctr > .3 || (e.st === 'skid' || e.st === 'hamLand') && d < 7) && r() < L.punish * dt * 9) this.go('punish', .9);
    if (g.free && !g.goldUsed && g.gauge >= 100 && r() < L.gold * dt * ((S.wins[1 - this.me] > S.wins[this.me] || room < 5 || S.left < 14) ? 2 : .3)) o.gold = 1;
    // 崖際と崩れそうな岩からは離れる
    const cs = S.ch[Math.max(0, G.FS.siteAt(g.x, g.z))]; const danger = room < (g.id ? 2.6 : 2.2) || cs.st === 1 && cs.t < 1.5 - L.react * 1.5; if (danger && g.free && !['punish', 'clash', 'butt'].includes(this.mode) && r() < L.acc) { go(-g.x + uz * 3 * this.side, -g.z - ux * 3 * this.side); if (this.mode === 'windup' || this.mode === 'observe') this.t = 0; if (e.st !== 'mega') return this.done(o); }
    const hold = v => { o.atk = v; };
    switch (this.mode) {
      case 'observe': { const want = g.id ? 6.5 : 7; go(uz * this.side + ux * clamp((d - want) * .35, -1, 1), -ux * this.side + uz * clamp((d - want) * .35, -1, 1), .55); if (r() < dt * .5) this.side *= -1; if (this.t > this.dur) this.pick(d, reach, g, e, S, room); break; }
      case 'threat': o.paw = 1; if (this.t > this.dur) this.pick(d, reach, g, e, S, room); break;
      case 'approach': go(ux, uz); if (d < reach) this.go('butt', .4); else if (this.t > this.dur) this.go('observe', .3); break;
      case 'butt': if (g.st === 'prep') hold(this.t < .1 * L.wind ? 1 : 0); else if (g.free && !this.act) { if (facing > .5) { go(ux, uz, .3); } else { o.down = 1; hold(1); this.act = 1; this.t = 0; } } if (this.t > this.dur) { if (r() < L.aggr * .45 && d < reach && g.sta > 25) this.go('butt', .45); else this.rest(); } break;
      case 'runup': if (d < 7.5 && room > 3 && this.t < this.dur) go(-ux, -uz); else this.go('windup', L.wind * (.8 + r() * .5) + .17); break;
      case 'windup': if (!this.act) { if (g.free) { o.down = 1; hold(1); this.act = 1; this.t = 0; } } else if (g.st === 'prep' || g.st === 'charge') { hold(1); o.paw = 1; if (this.t > this.dur && (facing < .25 || this.t > this.dur + .6)) hold(0); } else if (this.t > .3) { if (g.st === 'idle') this.rest(); } else if (this.t < .05) hold(1); break;
      case 'feint': if (!this.act) { if (g.free) { o.down = 1; hold(1); this.act = 1; this.t = 0; } } else if (g.st === 'prep' || g.st === 'charge') { hold(1); if (this.t > this.dur) { o.guard = 1; hold(0); this.go(r() < .5 ? 'approach' : 'windup', r() < .5 ? .9 : .4); } } else if (this.t < .05) hold(1); else if (this.t > .5) this.rest(); break;
      case 'hammer': if (!this.act && g.free) { o.down = 1; o.ham = 1; this.act = 1; } if (this.t > .3 && g.st === 'idle') this.rest(); break;
      case 'guard': o.guard = 1; if (this.t > this.dur) d < reach && r() < L.punish ? this.go('butt', .4) : this.go('observe', .2); break;
      case 'dodge': { if (!this.act) { this.act = 1; const a = (-g.x) * uz + (-g.z) * -ux > 0 ? 1 : -1; go(uz * a, -ux * a); o.dodge = 1; } if (this.t > this.dur) this.go(g.ctr > 0 ? 'punish' : 'observe', .8); break; }
      case 'evade': { const a = (-g.x) * uz + (-g.z) * -ux > 0 ? 1 : -1; go(uz * a - ux * .5, -ux * a - uz * .5); if (this.t > this.dur) this.go('observe', .2); break; }
      case 'clash': if (d < reach + 3) { if (!this.act) { o.down = 1; this.act = 1; } } if (this.t > this.dur) this.go('observe', .3); break;
      case 'punish': if (d < reach) this.go('butt', .4); else if (!g.cd.mega && g.sta > 30 && d > 3.5) this.go('windup', .17 + .28 * L.wind); else go(ux, uz); if (this.t > this.dur) this.go('observe', .2); break;
      case 'herd': { // 相手が崖と自分の間に入るように回り込み、押し出す
        const er = Math.hypot(ex, ez) || 1, px = ex - ex / er * 4.2, pz = ez - ez / er * 4.2; go(px - g.x, pz - g.z); const al = (ux * ex + uz * ez) / er; if (al > .72 && d < 9 && er > 5) { const k = r(); this.go(k < .55 && !g.cd.mega ? 'windup' : k < .75 && !g.cd.ham ? 'hammer' : 'approach', L.wind * .8 + .17); } else if (this.t > this.dur) this.pick(d, reach, g, e, S, room); break; }
    }
    return this.done(o);
  }
  done(o) { return o; }
  rest() { const a = this.L.rest; this.go('observe', lerp(a[0], a[1], this.r())); }
  pick(d, reach, g, e, S, room) {
    const L = this.L, r = this.r, W = []; const add = (k, w) => w > 0 && W.push([k, w]); const st = g.sta;
    if (r() > L.aggr + .15) add('threat', 1.2); add('observe', st < 30 ? 3 : (1 - L.aggr) * 1.4); if (st > 10) add('approach', d < 9 ? 1.1 : .4);
    if (!g.cd.mega && st > 25) { add('runup', (d > 5 ? 2.6 : 1.5) * (1 + (this.habit('guard') - .2))); add('feint', L.feint * 3 * (1 + (this.habit('dodge') - .2) * 4)); }
    if (!g.cd.ham && st > 30 && d < 9) add('hammer', .75 + (this.habit('guard') + this.habit('butt') - .4) * 2); add('herd', L.herd * 2); if (this.king) add('guard', this.habit('butt') > .35 ? 1.4 : 0);
    let q = r() * W.reduce((a, b) => a + b[1], 0), k = 'observe'; for (const [n, w] of W) if ((q -= w) <= 0) { k = n; break; }
    this.go(k, { threat: .7 + r() * .5, observe: .4 + r() * .6, approach: 1.6, runup: 1.1, feint: .35 + r() * .3, hammer: 1.4, herd: 1.8, guard: .5 }[k]);
  }
}
G.FightAI = AI;
})(globalThis);
