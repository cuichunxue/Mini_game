/* GOAT FIGHT KING — sim.js
   格闘シミュレーション。描画なしで動く（自動対戦テストに使う）。固定刻み 1/120 秒。
   衝突は固定アニメーションではなく、速度・重量・角度・重心・摩擦から毎回計算する */
(function (G) {
'use strict';
const { clamp, lerp, sm, rng, noise, angd } = G.W, Q = G.Q4;
const DT = 1 / 120, GR = 22, RING = 20, SAFE = 6;

// ---------- ステージ：ボロノイ分割の岩塊 ----------
const R = rng(41), SITES = [];
for (const [r, n, j] of [[0, 1, 0], [4, 6, .35], [8.2, 10, .8], [12.2, 15, .9], [15.9, 20, .8], [19, 24, .6]]) { const o = R() * 6; for (let i = 0; i < n; i++) { const a = o + (i + (R() - .5) * .45) / n * 6.2832, q = r + (R() - .5) * j; SITES.push([Math.cos(a) * q, Math.sin(a) * q, r]); } }
const rim = a => RING - .35 + noise(Math.cos(a) * 3 + 5, Math.sin(a) * 3) * .7;
const height = (x, z) => noise(x * .16 + 9, z * .16) * .16 + noise(x * .55, z * .55 + 4) * .05;
const siteAt = (x, z) => { let b = 0, d = 1e9; for (let i = 0; i < SITES.length; i++) { const p = SITES[i], e = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (e < d) { d = e; b = i; } } return b; };
const LAST = SITES.map(s => s[2] <= SAFE); // 最後まで残る直径12mの中央

// ---------- 能力値 ----------
const SPEC = [
  { name: 'WHITE GOAT', kg: 50, gm: 1, run: 10.5, vmax: 22.2, jump: 8, r: .42, hl: .52, sc: 1.18, pow: 1, res: 1, acc: 62, turn: 13 },
  { name: 'BLACK TITAN', kg: 500, gm: 3.1, run: 7.2, vmax: 15.3, jump: 3, r: .82, hl: 1.05, sc: 2.25, pow: 1.24, res: 1.5, acc: 30, turn: 6.5 }];
const COST = { butt: 5, mega: 20, ham: 25, dodge: 15, wall: 30 }, CD = { butt: .5, mega: 3, ham: 4, lock: 2, dodge: 1.5 };
const GAUGE = { butt: 5, mega: 10, ham: 10, perfect: 15, counter: 20, lock: 15, wall: 30 };
const PTS = { butt: 100, mega: 500, ham: 500, perfect: 500, counter: 1000, lock: 1000, wall: 2000, gold: 3000, out: 5000, win: 10000, clean: 5000 };
const NOIN = { mx: 0, mz: 0, atk: 0, down: 0, up: 0, guard: 0, dodge: 0, gold: 0, ham: 0 };

class Goat {
  constructor(id) { this.id = id; this.s = SPEC[id]; this.gauge = 0; this.reset(); }
  reset() {
    const d = this.id ? 1 : -1; Object.assign(this, { x: d * 9, z: 0, y: 0, vx: 0, vy: 0, vz: 0, yaw: this.id ? -Math.PI / 2 : Math.PI / 2, st: 'idle', t: 0, sta: 100, cd: { butt: 0, mega: 0, ham: 0, lock: 0, dodge: 0 }, chg: 0, q: null, w: [0, 0, 0], gold: 0, goldUsed: 0, wallUsed: 0, ctr: 0, inv: 0, aid: 0, hitId: -1, eff: 0, gnd: true, rec: 0, dir: [d * -1, 0], paw: 0, fallT: 0, lastHit: null, perfId: -1, lean: 0, far: 0, bufA: 0, held: 0, hurt: 0, grd: 0, trip: 0, teeter: -9 });
    this.y = height(this.x, 0);
  }
  get spd() { return Math.hypot(this.vx, this.vz); }
  get fx() { return Math.sin(this.yaw); } get fz() { return Math.cos(this.yaw); }
  set(st) { this.st = st; this.t = 0; }
  get free() { return this.st === 'idle' || this.st === 'guard'; }
  get attacking() { return this.st === 'butt' && this.t < .24 || this.st === 'mega'; }
  get spdK() { return this.gold > 0 ? 1.5 : 1; }
}

class Sim {
  constructor(lvl = 1, seed = 1) { this.lvl = lvl; this.rand = rng(seed); this.g = [new Goat(0), new Goat(1)]; this.wins = [0, 0]; this.round = 0; this.ev = []; this.score = 0; this.time = 0; this.stats = { far: 0, combo: 0, best: 0, falls: 0, moves: {} }; this.comboT = 0; this.newRound(); }
  emit(t, o = {}) { this.ev.push({ t, ...o }); }
  newRound(redo) {
    if (!redo) this.round++; for (const g of this.g) g.reset(); this.left = 30; this.phase = 'intro'; this.pt = 0; this.lock = null; this.end = null; this.redo = false; this.wind = 0;
    this.ch = SITES.map((s, i) => ({ i, st: 0, t: 0, dmg: 0, y: 0, vy: 0, q: [0, 0, 0, 1], w: [0, 0, 0], ox: 0, oz: 0 }));
    // 崩壊の順番は毎ラウンド変わる。外周から中央へという規則は守る（予測可能にするため）
    const bias = this.rand() * 6.28, k = this.rand() < .5 ? 0 : 3.2; this.plan = SITES.map((s, i) => [i, s]).filter(([i]) => !LAST[i]).map(([i, s]) => ({ i, k: -s[2] + k * Math.cos(Math.atan2(s[1], s[0]) - bias) + this.rand() * 1.8 })).sort((a, b) => a.k - b.k);
    this.plan.forEach((p, n) => p.at = 27 - Math.pow(n / this.plan.length, .8) * 24); this.emit('round', { n: this.round });
  }
  solid(x, z) { const r = Math.hypot(x, z); if (r > RING + 1 || r > rim(Math.atan2(z, x))) return -1; const i = siteAt(x, z); return this.ch[i].st < 2 ? i : -1; }
  edge(a) { let r = 4; const c = Math.cos(a), s = Math.sin(a); while (r < 21 && this.solid(c * r, s * r) >= 0) r += .25; return r; } // その方角の崖までの距離
  crack(x, z, pw) { for (let i = 0; i < SITES.length; i++) { if (LAST[i] || this.ch[i].st) continue; const d = Math.hypot(SITES[i][0] - x, SITES[i][1] - z); if (d < 4.5) this.ch[i].dmg += pw * (1 - d / 5.5); if (this.ch[i].dmg >= 1 && SITES[i][2] >= 12) this.warn(i, .35); } }
  warn(i, extra = 0) { const c = this.ch[i]; if (c.st) return; c.st = 1; c.t = 1.5 + extra; this.emit('warn', { i, x: SITES[i][0], z: SITES[i][1] }); }

  step(inp) { // inp: [白の入力, 黒の入力]
    const dt = DT; this.time += dt; this.pt += dt; const [A, B] = this.g;
    if (this.phase === 'intro') { if (this.pt > (this.round === 1 && !this.redo ? 3 : 1.25)) { this.phase = 'fight'; this.pt = 0; this.emit('fight'); } }
    const live = this.phase === 'fight'; if (live) { this.left -= dt; this.wind = clamp((22 - this.left) / 18); for (const p of this.plan) if (p.at >= this.left && !p.d) { p.d = 1; this.warn(p.i); } }
    for (const c of this.ch) { if (c.st === 1) { c.t -= dt; if (c.t <= 0) { c.st = 2; c.vy = 0; const s = SITES[c.i]; c.w = [s[1] * .03 + (this.rand() - .5) * .5, (this.rand() - .5) * .4, -s[0] * .03 + (this.rand() - .5) * .5]; this.emit('fall', { i: c.i, x: s[0], z: s[1] }); } } else if (c.st === 2 && c.y > -240) { c.vy -= 15 * dt; c.y += c.vy * dt; c.q = Q.spin(c.q, c.w, dt); const s = SITES[c.i], l = Math.hypot(s[0], s[1]) || 1; c.ox += s[0] / l * 1.4 * dt; c.oz += s[1] / l * 1.4 * dt; } }
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.stats.combo = 0;
    if (this.lock) this.stepLock(inp, dt); this.g.forEach((g, i) => this.stepGoat(g, this.g[1 - i], live || this.phase === 'ko' && g.st !== 'win' ? (live ? inp[i] : NOIN) : NOIN, dt));
    if (!this.lock) this.contact(A, B, dt);
    if (live) this.judge(); else if (this.phase === 'ko' && this.pt > 2.3) { this.phase = 'over'; this.pt = 0; this.emit('roundEnd', this.end); }
  }

  // ---------- 行動 ----------
  stepGoat(g, o, i, dt) {
    const S = g.s, K = g.spdK; g.t += dt; for (const k in g.cd) g.cd[k] = Math.max(0, g.cd[k] - dt); g.ctr = Math.max(0, g.ctr - dt); g.inv = Math.max(0, g.inv - dt); g.hurt = Math.max(0, g.hurt - dt); if (g.gold > 0 && (g.gold -= dt) <= 0) this.emit('goldEnd', { id: g.id });
    if (i.down) g.bufA = .22; else g.bufA = Math.max(0, g.bufA - dt); g.held = i.atk ? g.held + dt : 0;
    const mag = Math.hypot(i.mx, i.mz), M = Math.min(1, mag), dx = mag > .05 ? i.mx / mag : 0, dz = mag > .05 ? i.mz / mag : 0, ox = o.x - g.x, oz = o.z - g.z, od = Math.hypot(ox, oz) || 1;
    if (['idle', 'guard', 'charge', 'stun'].includes(g.st) && this.phase === 'fight') g.sta = Math.min(100, g.sta + dt * (g.st === 'idle' ? 15 : g.st === 'guard' ? 4 : 0) * (g.id ? .85 : 1));
    const face = (x, z, k) => { const a = Math.atan2(x, z), d = angd(g.yaw, a); g.yaw += clamp(d, -k * dt, k * dt); };
    const drive = (x, z, v, a) => { const ex = x * v - g.vx, ez = z * v - g.vz, l = Math.hypot(ex, ez), m = Math.min(l, a * dt); if (l > 1e-5) { g.vx += ex / l * m; g.vz += ez / l * m; } };
    const aim = () => { let x = ox / od, z = oz / od; if (mag > .3 && dx * x + dz * z < .45) { x = dx; z = dz; } return [x, z]; };
    g.paw = Math.max(0, g.paw - dt); g.lean = lerp(g.lean, 0, dt * 6); g.grd = g.st === 'guard' ? g.grd + dt : 0;

    if (g.free && this.phase === 'fight') { // 入力の受付
      if (i.gold && g.gauge >= 100 && !g.goldUsed) { g.goldUsed = 1; g.gauge = 0; g.gold = 5; g.sta = Math.max(g.sta, 70); g.set('gold'); g.inv = .7; g.vx = g.vz = 0; this.emit('gold', { id: g.id, x: g.x, y: g.y, z: g.z }); this.pts(g, 'gold'); }
      else if (i.dodge && !g.cd.dodge && g.sta >= COST.dodge) { g.sta -= COST.dodge; g.cd.dodge = CD.dodge; let x = dx, z = dz; if (mag < .3) { const c = Math.hypot(g.x + oz / od * 4, g.z - ox / od * 4) < Math.hypot(g.x - oz / od * 4, g.z + ox / od * 4) ? 1 : -1; x = oz / od * c; z = -ox / od * c; } g.dir = [x, z]; g.set('dodge'); g.inv = .30; g.vx = x * 17 * Math.sqrt(K) * (g.id ? .72 : 1); g.vz = z * 17 * Math.sqrt(K) * (g.id ? .72 : 1); this.emit('dodge', { id: g.id }); }
      else if (g.bufA > 0 && i.ham && !g.cd.ham && g.sta >= COST.ham) { g.bufA = 0; g.sta -= COST.ham; g.cd.ham = CD.ham; g.set('hamUp'); g.aid++; this.emit('rear', { id: g.id }); }
      else if (g.bufA > 0 && !g.cd.butt && g.sta >= COST.butt) { g.bufA = 0; g.set('prep'); }
      else if (i.guard && g.st !== 'guard') g.set('guard'); else if (!i.guard && g.st === 'guard') g.set('idle');
      if (i.paw) g.paw = .15;
    }
    switch (g.st) {
      case 'idle': { let v = S.run * K * M; drive(dx, dz, v, mag > .05 ? S.acc : 42); if (this.phase === 'fight') { if (mag > .1) face(dx, dz, S.turn * (.6 + M)); else face(ox, oz, S.turn * .7); } this.brink(g); break; }
      case 'guard': drive(dx, dz, S.run * .28 * M, 40); face(ox, oz, S.turn * .8); this.brink(g); break;
      case 'prep': { if (this.hamCut(g, i)) break; const [x, z] = aim(); face(x, z, S.turn * 2.2); drive(dx, dz, S.run * .5 * M, S.acc); this.brink(g);
        if (!i.atk || g.t > .17 && (g.cd.mega || g.sta < COST.mega)) { g.sta -= COST.butt; g.cd.butt = CD.butt + .26; g.set('butt'); g.aid++; g.dir = aim(); g.yaw += clamp(angd(g.yaw, Math.atan2(g.dir[0], g.dir[1])), -.8, .8); g.dir = [g.fx, g.fz]; const v = (g.id ? 9.5 : 13) * Math.sqrt(K) * (g.ctr > 0 ? 1.55 : 1); g.vx = g.dir[0] * v; g.vz = g.dir[1] * v; this.emit('swing', { id: g.id }); }
        else if (g.t > .17) { g.set('charge'); g.chg = 0; this.emit('charge', { id: g.id }); } break; }
      case 'charge': { if (this.hamCut(g, i)) break; const [x, z] = aim(); face(x, z, S.turn * .9); g.chg = Math.min(1, g.t / .85); drive(dx, dz, S.run * .3 * M, 40); this.brink(g);
        if (i.guard || i.dodge) { g.set('idle'); this.emit('feint', { id: g.id }); } // ガードか回避で溜めを中断＝フェイント
        else if (!i.atk || g.t > 2.6) { g.sta -= COST.mega; g.cd.mega = CD.mega; g.set('mega'); g.aid++; g.dir = [g.fx, g.fz]; this.emit('dash', { id: g.id, c: g.chg }); } break; }
      case 'butt': if (g.t > .13) drive(0, 0, 0, 55); this.brink(g); if (g.t > .36) { if (g.trip > 0) { g.rec = g.trip; g.trip = 0; g.set('stun'); } else g.set('idle'); } break;
      case 'mega': { const top = S.vmax * K * lerp(.62, 1, g.chg); const [x, z] = [ox / od, oz / od]; if (x * g.fx + z * g.fz > .5) face(x, z, g.id ? .9 : 1.5); g.dir = [g.fx, g.fz]; const v = Math.min(top, g.spd + S.acc * (g.id ? 1 : .85) * dt); g.vx = lerp(g.vx, g.fx * v, .2); g.vz = lerp(g.vz, g.fz * v, .2); if (g.t > lerp(.55, 1.05, g.chg)) { g.set('skid'); } break; }
      case 'skid': drive(0, 0, 0, g.id ? 24 : 34); this.brink(g, 9); if (g.t > .42 && g.spd < 3 || g.t > .8) { if (g.trip > 0) { g.rec = g.trip; g.trip = 0; g.set('stun'); } else g.set('idle'); } break;
      case 'dodge': if (g.t > .2) drive(0, 0, 0, 110); face(ox, oz, 16); if (g.t > .30) g.set('idle'); if (g.t > .1) this.brink(g, 20); break;
      case 'hamUp': { const w = (g.id ? .62 : .34) * (g.gold > 0 ? 1.15 : 1); face(ox, oz, S.turn); drive(0, 0, 0, 60); if (g.t > w) { const H = S.jump * (g.gold > 0 ? 1.6 : 1) * (g.id ? 1 : .55), vy = Math.sqrt(2 * GR * H), T = 2 * vy / GR * .94; const rd = Math.min(od - .6, g.id ? 7.5 : 11); g.vy = vy; g.gnd = false; const lead = .35; g.vx = clamp((ox / od * rd + o.vx * T * lead) / T, -14, 14); g.vz = clamp((oz / od * rd + o.vz * T * lead) / T, -14, 14); g.set('hamAir'); this.emit('leap', { id: g.id, x: g.x, y: g.y, z: g.z }); } break; }
      case 'hamLand': drive(0, 0, 0, 80); if (g.t > .42) g.set('idle'); break;
      case 'gold': if (g.t > .75) g.set('idle'); break;
      case 'stun': drive(0, 0, 0, 13); if (g.t > g.rec && g.spd < 5) g.set('idle'); break;
      case 'tumble': if (g.gnd) { drive(0, 0, 0, g.id ? 15 : 12); const k = Math.exp(-dt * 3); g.w = g.w.map(x => x * k); if (g.spd < 3.2 && g.t > .45) { g.set('getup'); } } break;
      case 'getup': drive(0, 0, 0, 40); { const f = [2 * (g.q[0] * g.q[2] + g.q[1] * g.q[3]), 1 - 2 * (g.q[0] ** 2 + g.q[1] ** 2)]; if (g.t <= dt * 1.5) g.yaw = Math.atan2(f[0], f[1]); } g.q = Q.mix(g.q, Q.yaw(g.yaw), 1 - Math.exp(-dt * 13)); if (g.t > .34) { g.q = null; g.set('idle'); g.inv = .25; } break;
      case 'cling': { const a = Math.atan2(g.z, g.x), r = this.edge(a) + S.r * .9, k = 1 - Math.exp(-dt * 16); g.x = lerp(g.x, Math.cos(a) * r, k); g.z = lerp(g.z, Math.sin(a) * r, k); g.vx = g.vz = 0; g.vy = g.t < .16 ? (Math.max(g.y, -4) - g.y) * 18 : 15; g.yaw += angd(g.yaw, Math.atan2(-g.x, -g.z)) * k; g.q = null; if (g.y > .3 || g.t > 1.5) { g.set('hop'); g.vy = 8.5; g.vx = -Math.cos(a) * 9.5; g.vz = -Math.sin(a) * 9.5; g.inv = .5; this.emit('back', { id: g.id, x: g.x, y: g.y, z: g.z }); this.pts(g, 'wall'); this.gain(g, 'wall'); } break; }
      case 'win': drive(0, 0, 0, 30); break;
    }
    if (g.st === 'lock') return;
    // ---------- 並進・接地 ----------
    g.x += g.vx * dt; g.z += g.vz * dt; const hs = this.solid(g.x, g.z), h = hs >= 0 ? height(g.x, g.z) : -1e9, low = g.st === 'tumble' ? .0 : 0;
    if (g.st === 'cling') { g.y += g.vy * dt; g.gnd = false; }
    else if (g.gnd) { if (hs < 0) { g.gnd = false; g.vy = Math.min(g.vy, 0); if (!['hamAir', 'tumble'].includes(g.st)) { g.pre = g.st; g.set('fall'); } this.emit('slip', { id: g.id }); } else { g.y = h; g.vy = 0; } }
    if (!g.gnd && g.st !== 'cling') {
      g.vy -= GR * dt; g.y += g.vy * dt; if (g.q) g.q = Q.spin(g.q, g.w, dt);
      if (hs >= 0 && g.y <= h && g.y > h - 1.1 && g.vy <= 0) { const v = -g.vy; g.y = h;
        if (g.st === 'tumble' && v > 7) { g.vy = v * .34; g.w = g.w.map(x => x * .72); this.emit('bounce', { id: g.id, x: g.x, y: h, z: g.z, v }); }
        else { g.vy = 0; g.gnd = true; if (g.st === 'hamAir') this.slam(g, o); else if (g.st === 'fall' || g.st === 'hop') { g.set('idle'); this.emit('land', { id: g.id, v }); } else this.emit('land', { id: g.id, v }); } }
      else if (hs >= 0 && g.y < h - .3 && g.y > -9) { // 岩壁への衝突：反発する
        const a = Math.atan2(g.z, g.x), r = this.edge(a) + S.r; const vn = g.vx * Math.cos(a) + g.vz * Math.sin(a); g.x = Math.cos(a) * r; g.z = Math.sin(a) * r; if (vn < 0) { g.vx -= Math.cos(a) * vn * 1.4; g.vz -= Math.sin(a) * vn * 1.4; } }
    }
    // ---------- リング外：絶壁復帰 ----------
    if (g.y < -.8 && g.st !== 'cling' && g.st !== 'out') { g.fallT += dt; if (i.down && !g.wallUsed && g.fallT < 1.15 && this.phase === 'fight') { g.wallUsed = 1; g.sta = Math.max(0, g.sta - COST.wall); g.set('cling'); if (g.y < -13) g.y = -13; this.emit('cling', { id: g.id }); } }
    else if (g.gnd) g.fallT = 0;
    if (g.lastHit && (g.gnd && g.free || g.y < -6)) { const d = Math.hypot(g.x - g.lastHit.x, g.z - g.lastHit.z); if (g.id === 1) this.stats.far = Math.max(this.stats.far, d); g.far = d; if (g.gnd) g.lastHit = null; }
  }
  hamCut(g, i) { if (!i.flick || g.cd.ham || g.sta < COST.ham) return false; g.sta -= COST.ham; g.cd.ham = CD.ham; g.set('hamUp'); g.aid++; this.emit('rear', { id: g.id }); return true; } // ATTACKを上へ払う
  brink(g, max = 99) { // ヤギは自分の足では崖から落ちない
    if (!g.gnd || g.spd < .05 || g.spd > max) return; const k = .55 + g.s.r * .5, nx = g.x + g.vx / g.spd * k, nz = g.z + g.vz / g.spd * k; if (this.solid(nx, nz) >= 0) return; const r = Math.hypot(g.x, g.z) || 1, ux = g.x / r, uz = g.z / r, v = g.vx * ux + g.vz * uz; if (v > 0) { g.vx -= ux * v; g.vz -= uz * v; } else { g.vx *= .5; g.vz *= .5; } if (this.solid(g.x + g.vx * .03, g.z + g.vz * .03) < 0) g.vx = g.vz = 0; g.teeter = this.time;
  }

  // ---------- 衝突 ----------
  contact(A, B, dt) {
    // 頭突きの当たり：角の先端（前方の球）と相手の胴（カプセル）。高速時も1刻み20cm以下で連続判定する
    if (A.attacking && B.attacking) { const d = Math.hypot(A.x - B.x, A.z - B.z), f = A.fx * B.fx + A.fz * B.fz; if (f < -.55 && Math.abs(A.y - B.y) < 1.6 && d < A.s.hl + B.s.hl + A.s.r + B.s.r + .55 && A.hitId !== A.aid && B.hitId !== B.aid && !A.inv && !B.inv) return this.clash(A, B, d); }
    for (const [a, b] of [[A, B], [B, A]]) if (a.attacking && a.hitId !== a.aid && b.st !== 'out') {
      const hr = a.s.r * .62, hx = a.x + a.fx * (a.s.hl + a.s.r), hz = a.z + a.fz * (a.s.hl + a.s.r); const t = clamp((hx - b.x) * b.fx + (hz - b.z) * b.fz, -b.s.hl, b.s.hl), px = b.x + b.fx * t, pz = b.z + b.fz * t, d = Math.hypot(hx - px, hz - pz); if (Math.abs(a.y - b.y) > (b.st === 'hamAir' ? .9 : 1.9)) continue;
      if (b.inv > 0) { if (d < hr + b.s.r + (b.st === 'dodge' ? 1.5 : .4) && b.st === 'dodge' && b.perfId !== a.aid) this.perfect(b, a); continue; }
      if (d < hr + b.s.r) this.hit(a, b, a.st, [(hx + px) / 2, a.y + a.s.sc * .95, (hz + pz) / 2], t / b.s.hl);
    }
    // 胴体同士：貫通を解消し、重さに応じて押し合う
    if (Math.abs(A.y - B.y) > 1.7 || A.st === 'out' || B.st === 'out' || A.st === 'cling' || B.st === 'cling') return; let best = null; for (const s of [-1, 0, 1]) for (const u of [-1, 0, 1]) { const ax = A.x + A.fx * A.s.hl * s, az = A.z + A.fz * A.s.hl * s, bx = B.x + B.fx * B.s.hl * u, bz = B.z + B.fz * B.s.hl * u, d = Math.hypot(bx - ax, bz - az); const pen = A.s.r + B.s.r - d; if (pen > 0 && (!best || pen > best[0])) best = [pen, (bx - ax) / (d || 1), (bz - az) / (d || 1)]; }
    if (!best || A.st === 'dodge' && A.inv > 0) return; const [p, nx, nz] = best, wA = B.s.gm / (A.s.gm + B.s.gm), wB = 1 - wA; const k = Math.min(p, .12); A.x -= nx * k * wA; A.z -= nz * k * wA; B.x += nx * k * wB; B.z += nz * k * wB; const vn = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz; if (vn < 0) { const j = -vn * 1.15; A.vx -= nx * j * wA; A.vz -= nz * j * wA; B.vx += nx * j * wB; B.vz += nz * j * wB; }
  }
  perfect(g, foe) { g.perfId = foe.aid; g.ctr = 2; foe.trip = foe.id ? 1 : .45; g.sta = Math.min(100, g.sta + 12); g.cd.butt = 0; g.cd.mega = 0; this.emit('perfect', { id: g.id, x: g.x, y: g.y, z: g.z }); this.pts(g, 'perfect'); this.gain(g, 'perfect'); }
  hit(a, b, kind, p, off) {
    a.hitId = a.aid; const mega = kind === 'mega', gold = a.gold > 0, dirx = a.fx, dirz = a.fz; const rel = Math.max(0, (a.vx - b.vx) * dirx + (a.vz - b.vz) * dirz);
    const fc = -(dirx * b.fx + dirz * b.fz), flank = fc > .6 ? 1 : lerp(1.38, 1, clamp((fc + .4) / 1)); // 正面は耐えられ、横腹と背後は弱い
    let v = (mega ? 5.5 + rel * .72 * lerp(.75, 1, a.chg) : 4.3 + rel * .26) * a.s.pow; const ctr = a.ctr > 0; let mult = flank * (1 + (1 - b.sta / 100) * .5) * (ctr ? (a.id ? 1.4 : 1.9) : 1) * (gold ? (mega ? 2.6 : 2) : 1); v *= Math.min(5, mult); if (ctr) { v += b.spd * (a.id ? .3 : .6); a.ctr = 0; }
    const guard = b.st === 'guard' && fc > .25; if (guard) { v *= b.grd < .16 ? .12 : gold ? .55 : .3; b.sta = Math.max(0, b.sta - (mega ? 22 : 9)); }
    v /= b.s.res; if (b.gold > 0) v *= .7; v = Math.min(v, 46); this.knock(b, dirx, dirz, v, guard, off, a); a.vx *= .12; a.vz *= .12; if (mega) { a.set('skid'); a.t = .1; } a.eff += v; if (!guard) b.sta = Math.max(0, b.sta - v * .55);
    if (guard && b.grd < .16) { a.set('stun'); a.rec = .55; a.vx = -dirx * 6; a.vz = -dirz * 6; }
    const pw = clamp(v * b.s.res / 24); this.crack(p[0], p[2], mega ? .35 + pw * .6 : .06); const full = mega && a.chg >= 1 && rel > a.s.vmax * .7;
    this.emit('hit', { id: a.id, to: b.id, kind: ctr ? 'counter' : kind, base: kind, x: p[0], y: p[1], z: p[2], v, pw, guard, full, just: guard && b.grd < .16, gold, dx: dirx, dz: dirz }); if (!guard) { this.pts(a, kind); this.gain(a, kind); if (ctr) { this.pts(a, 'counter'); this.gain(a, 'counter'); } a.tech = ctr ? 'カウンター' : mega ? '超頭突き' : '頭突き'; } else this.pts(b, 'butt', .5);
  }
  knock(b, dx, dz, v, guard, off = 0, a) {
    b.vx = dx * v; b.vz = dz * v; b.hurt = .4; b.chg = 0; if (guard) { if (b.sta <= 0) { b.set('stun'); b.rec = .8; } return; }
    b.lastHit = { x: b.x, z: b.z }; b.yaw += off * .5 * (dx * b.fz - dz * b.fx > 0 ? 1 : -1) * (v > 8 ? 1 : .4); if (v > (b.id ? 8.5 : 9.5)) { b.q = Q.yaw(b.yaw); b.vy = 2.2 + v * .27; b.gnd = false; const s = Math.min(17, v * .62) / (b.id ? 1.5 : 1); b.w = [dz * s, off * v * .35 + (this.rand() - .5) * 3, -dx * s]; b.set('tumble'); } else { b.set('stun'); b.rec = .16 + v * .025; }
  }
  slam(g, o) {
    g.set('hamLand'); const gold = g.gold > 0, rad = (g.id ? 4.6 : 3.1) * (gold ? 1.3 : 1), dx = o.x - g.x, dz = o.z - g.z, d = Math.hypot(dx, dz) || 1; let hit = false; this.crack(g.x, g.z, g.id ? .95 : .6);
    if (d < rad + o.s.r && o.gnd && o.st !== 'out') { if (o.inv > 0) { if (o.st === 'dodge') this.perfect(o, g); } else { hit = true; let v = (g.id ? 13.5 : 16.5) * lerp(1, .55, d / (rad + o.s.r)) * g.s.pow * (1 + (1 - o.sta / 100) * .5) * (gold ? 2 : 1); const ctr = g.ctr > 0; if (ctr) { v *= 1.5; g.ctr = 0; } const gd = o.st === 'guard'; if (gd) v *= .55; v /= o.s.res; this.knock(o, dx / d, dz / d, v, gd, 0, g); o.sta = Math.max(0, o.sta - 12); g.eff += v; if (!gd) { this.pts(g, 'ham'); this.gain(g, 'ham'); if (ctr) { this.pts(g, 'counter'); this.gain(g, 'counter'); } g.tech = '天空頭突き'; } } }
    this.emit('slam', { id: g.id, x: g.x, y: g.y, z: g.z, hit, big: g.id, gold });
  }
  clash(A, B, d) {
    A.hitId = A.aid; B.hitId = B.aid; const mx = (A.x + A.fx * (A.s.hl + A.s.r) + B.x + B.fx * (B.s.hl + B.s.r)) / 2, mz = (A.z + A.fz * (A.s.hl + A.s.r) + B.z + B.fz * (B.s.hl + B.s.r)) / 2, my = A.y + 1.25; const pw = g => Math.pow(g.s.gm, .55) * (4 + g.spd) * (g.st === 'mega' ? lerp(.85, 1.15, g.chg) : .8) * (g.gold > 0 ? 2 : 1); const a = pw(A), b = pw(B), r = a / b;
    const big = clamp((A.spd + B.spd) / 34); this.crack(mx, mz, .3 + big * .6); this.emit('clash', { x: mx, y: my, z: mz, pw: .45 + big * .55 });
    if (r > .42 && r < 2.4 && !A.cd.lock && !B.cd.lock) return this.startLock(A, B);
    const [w, l] = r > 1 ? [A, B] : [B, A]; const v = (6 + l.spd * .3 + w.spd * .45) * w.s.pow / l.s.res * (w.gold > 0 ? 1.8 : 1); w.vx *= -.15; w.vz *= -.15; w.set('stun'); w.rec = .15; this.knock(l, w.fx, w.fz, v, false, 0, w); w.eff += v; w.tech = '正面激突'; this.pts(w, w.st === 'mega' ? 'mega' : 'butt');
  }

  // ---------- 角ロック：専用の拘束処理 ----------
  startLock(A, B) { const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1; for (const g of [A, B]) { g.set('lock'); g.vx = g.vz = 0; g.cd.lock = CD.lock; g.q = null; g.y = this.solid(g.x, g.z) >= 0 ? height(g.x, g.z) : g.y; g.gnd = true; } this.lock = { t: 0, p: 0, ph: this.rand() * 3, nx: dx / d, nz: dz / d, cx: (A.x + B.x) / 2, cz: (A.z + B.z) / 2, cd: [.3, .3], good: 0 }; this.emit('lock', { x: this.lock.cx, z: this.lock.cz }); }
  cursor() { return this.lock ? Math.sin(this.lock.ph) : 0; }
  stepLock(inp, dt) {
    const L = this.lock, [A, B] = this.g; L.t += dt; L.ph += dt * (4.1 + this.lvl * .45); const c = Math.sin(L.ph); this.zone = .34;
    [A, B].forEach((g, i) => { const s = i ? -1 : 1, n = inp[i]; L.cd[i] = Math.max(0, L.cd[i] - dt); g.sta = Math.max(0, g.sta - 5 * dt); const push = (n.mx * L.nx + n.mz * L.nz) * s; L.p += s * clamp(push, -.6, 1) * .13 * dt * (g.sta > 0 ? 1 : .3); if (n.down && !L.cd[i]) { L.cd[i] = .3; const ok = Math.abs(c) < this.zone; const k = ok ? (.25 + .06 * (1 - Math.abs(c) / this.zone)) * (g.gold > 0 ? 1.6 : 1) : -.07; L.p += s * k; if (ok) { L[i ? 'gb' : 'ga'] = L.t; } this.emit('push', { id: i, ok, x: L.cx, z: L.cz }); } });
    L.p -= .055 * dt * (1 + this.lvl * .3); // 体重差：何もしなければ少しずつ押される
    const v = clamp(L.p, -1, 1) * 2.6; L.cx += L.nx * v * dt; L.cz += L.nz * v * dt; const wob = Math.sin(L.t * 9) * .05, dA = A.s.hl + A.s.r + .30, dB = B.s.hl + B.s.r + .30; const k = 1 - Math.exp(-dt * 14); const T = [[A, -1, dA], [B, 1, dB]]; for (const [g, s, q] of T) { g.x = lerp(g.x, L.cx + L.nx * s * q, k); g.z = lerp(g.z, L.cz + L.nz * s * q, k); g.vx = L.nx * v; g.vz = L.nz * v; g.yaw += angd(g.yaw, Math.atan2(-L.nx * s, -L.nz * s)) * k; g.lean = L.p * -s + wob; if (this.solid(g.x, g.z) >= 0) g.y = height(g.x, g.z); }
    let w = null; if (this.solid(A.x, A.z) < 0) w = B; else if (this.solid(B.x, B.z) < 0) w = A; else if (L.p >= 1) w = A; else if (L.p <= -1) w = B; else if (L.t > 4.5 || this.phase !== 'fight') w = L.p > .12 ? A : L.p < -.12 ? B : 0; if (w === null) return; this.lock = null;
    if (w === 0) { A.set('stun'); B.set('stun'); A.rec = B.rec = .3; A.vx = -L.nx * 7; A.vz = -L.nz * 7; B.vx = L.nx * 4; B.vz = L.nz * 4; this.emit('unlock', {}); return; }
    const l = w === A ? B : A, s = w === A ? 1 : -1, pw = clamp(Math.abs(L.p), .5, 1); w.set('stun'); w.rec = .2; this.knock(l, L.nx * s, L.nz * s, (w === A ? 15.5 : 18) * pw, false, 0, w); l.gnd = false; w.eff += 12; l.sta = Math.max(0, l.sta - 15); w.tech = '角ロック投げ'; this.pts(w, 'lock'); this.gain(w, 'lock'); this.emit('lockWin', { id: w.id, x: L.cx, z: L.cz });
  }

  // ---------- 得点・勝敗 ----------
  pts(g, k, m = 1) { if (g.id) { if (['butt', 'mega', 'ham', 'counter', 'lock'].includes(k)) this.stats.combo = 0; return; } this.stats.moves[k] = (this.stats.moves[k] || 0) + 1; if (k === 'out' || k === 'win' || k === 'clean') m = 1; else { this.stats.combo++; this.stats.best = Math.max(this.stats.best, this.stats.combo); this.comboT = 4; } const p = Math.round(PTS[k] * m); this.score += p; this.emit('pts', { k, p }); }
  gain(g, k) { if (g.gold > 0) return; const b = g.gauge; g.gauge = Math.min(100, g.gauge + GAUGE[k]); if (b < 100 && g.gauge >= 100) this.emit('full', { id: g.id }); }
  judge() {
    const dead = g => g.y < -.8 && g.st !== 'cling' && g.st !== 'hop' && (g.fallT > (g.wallUsed ? .45 : 1.15) || g.y < -24); const a = dead(this.g[0]), b = dead(this.g[1]);
    if (a || b) { const soon = g => g.fallT > .3; if (a && b || a && Math.abs(this.g[1].fallT - this.g[0].fallT) < .35 && soon(this.g[1]) || b && Math.abs(this.g[1].fallT - this.g[0].fallT) < .35 && soon(this.g[0])) this.finish(-1, 'double'); else this.finish(a ? 1 : 0, 'out'); }
    else if (this.left <= 0) { const v = g => g.sta + g.eff * 1.6, d = v(this.g[0]) - v(this.g[1]); this.left = 0; this.finish(Math.abs(d) < 2 ? -1 : d > 0 ? 0 : 1, 'time', this.g.map(g => Math.round(v(g)))); }
  }
  finish(w, how, val) {
    this.lock = null; this.phase = 'ko'; this.pt = 0; const l = w < 0 ? null : this.g[1 - w]; if (w >= 0) { this.wins[w]++; if (how === 'out') { this.pts(this.g[w], 'out'); if (w === 1) this.stats.falls++; } if (w === 1) this.lost = 1; } else this.redo = true;
    for (const g of this.g) if (g.st === 'lock') g.set('stun'); const W = w >= 0 ? this.g[w] : null; if (W && W.gnd && !W.q) W.set('win'); if (l && how === 'out') { if (!l.q) l.q = Q.yaw(l.yaw); if (Math.hypot(...l.w) < 2) l.w = [this.rand() * 5, 1, this.rand() * 5 + 2]; l.set('out'); }
    this.match = this.wins[0] >= 3 || this.wins[1] >= 3; if (this.match && w === 0) { this.pts(this.g[0], 'win'); if (!this.lost) this.pts(this.g[0], 'clean'); }
    const tech = how === 'time' ? '判定' : how === 'double' ? '同時リングアウト' : W.tech && l.lastHit ? W.tech : '足場崩壊'; this.end = { w, how, tech, far: l ? l.far : 0, val, match: this.match }; this.emit('ko', this.end);
  }
}
G.FS = { Sim, SITES, LAST, SPEC, RING, DT, height, rim, siteAt, COST, NOIN, PTS };
})(globalThis);
