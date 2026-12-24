/* DRIFT PARKING KING — 物理とレベル定義（描画に依存しない）
   座標: x=前進方向, z=右, y=上。h=向き(rad)、前方ベクトルは (cos h, sin h)。 */
const HL = 2.36, HW = 1.04, DT = 1 / 120, PI = Math.PI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };

/* 車種ごとのゲーム内価格（円） */
const PRICE = { gtr: 148e6, p911: 186e6, m4: 92e6, supra: 124e6 };
const TYPES = Object.keys(PRICE);
const PAINT = {
  red: [.62, .012, .02], blue: [.01, .06, .42], yellow: [.85, .42, .01], white: [.78, .79, .8], black: [.012, .013, .016],
  silver: [.42, .44, .47], green: [.01, .16, .08], orange: [.8, .13, .01], purple: [.16, .02, .28], teal: [.0, .24, .28]
};
const car = (x, z, h, type, paint, flip) => ({ x, z, h: h + (flip ? PI : 0), type, paint });
const wall = (x, z, hl, hw, ht = 3, look = 'wall', h = 0) => ({ x, z, h, hl, hw, ht, look });
const hues = Object.keys(PAINT);
const rowZ = (xs, z, h, s = 0) => xs.map((x, i) => car(x, z, h, TYPES[(i * 3 + s) % 4], hues[(i * 3 + s) % hues.length], (i + s) % 2));

const Q = PI / 2;
const LEVELS = [
  { name: '高級車の間', brief: '2台の間へ90°ドリフト。', theme: 'sunset', v: 13, mu: 1, start: [-44, -2.2, 0],
    goal: { x: 0, z: 8.2, h: Q, L: 5.3, W: 3.4, entry: 'long', dir: 1 },
    cars: [car(-3.05, 8.2, Q, 'gtr', 'yellow'), car(3.05, 8.2, Q, 'supra', 'silver', 1), ...rowZ([-11, -8, 8, 11, 14], 8.2, Q, 1), ...rowZ([-14, -11, -5, 0, 5, 8], -9.6, Q, 2)],
    walls: [wall(0, 12.6, 40, .4, .9, 'hedge'), wall(0, -14, 40, .4, .9, 'hedge'), wall(26, 0, .4, 14, .9, 'hedge')], floor: [[-90, 60, -40, 40, 0]] },
  { name: '極限の縦列駐車', brief: '余裕は前後合わせてわずか20cm。横滑りで入れ。', theme: 'city', v: 12, mu: 1, start: [-46, -1.6, 0],
    goal: { x: 0, z: 3.4, h: 0, L: 4.92, W: 2.6, entry: 'lat', dir: 1 },
    cars: [car(-4.82, 3.4, 0, 'm4', 'white'), car(4.82, 3.4, 0, 'p911', 'red'), car(-10.6, 3.4, 0, 'gtr', 'black'), car(10.6, 3.4, 0, 'supra', 'teal'), car(-16, 3.4, 0, 'm4', 'orange'), car(16, 3.4, 0, 'p911', 'silver')],
    walls: [wall(0, 5.5, 80, .5, .18, 'curb'), wall(0, -6.6, 80, .5, .18, 'curb')], floor: [[-110, 90, -40, 40, 0]] },
  { name: '地下駐車場', brief: '180°回転して、バックで収めろ。', theme: 'garage', v: 13, mu: .95, start: [-78, 0, 0],
    goal: { x: 0, z: 0, h: PI, L: 5.3, W: 3.1, entry: 'long', dir: -1, oneway: true },
    cars: [car(0, -2.85, PI, 'gtr', 'purple'), car(0, 2.85, PI, 'supra', 'yellow'), car(0, -5.8, 0, 'm4', 'white'), car(0, 5.8, 0, 'p911', 'blue'), ...rowZ([-52, -46, -34, -28], 9.4, Q, 0), ...rowZ([-58, -43, -37, -25], -9.4, Q, 1)],
    walls: [wall(-60, 2.1, .45, .45, 3.2, 'pillar'), wall(-46, -2.1, .45, .45, 3.2, 'pillar'), wall(-32, 2.1, .45, .45, 3.2, 'pillar'), wall(-15, 5.9, .45, .45, 3.2, 'pillar'), wall(-15, -5.9, .45, .45, 3.2, 'pillar'),
      wall(5.6, 0, 2, 16, 3.2, 'wall'), wall(-42, 14.6, 50, 2, 3.2, 'wall'), wall(-42, -14.6, 50, 2, 3.2, 'wall')], floor: [[-95, 10, -17, 17, 0]] },
  { name: '豪雨の駐車場', brief: '視界不良。濡れた路面は止まらない。', theme: 'rain', v: 12.5, mu: .66, start: [-48, -3, 0],
    goal: { x: 0, z: 9.2, h: Q, L: 5.3, W: 2.95, entry: 'long', dir: 1 },
    cars: [car(-2.7, 9.2, Q, 'gtr', 'black'), car(2.7, 9.2, Q, 'supra', 'orange'), ...rowZ([-11, -8, 5.8, 8.9, 14], 9.2, Q, 2), ...rowZ([-9, -3, 0, 6, 12], -10.6, Q, 0)],
    walls: [wall(0, 13.4, 44, .3, 1.1, 'rail'), wall(0, -15, 44, .3, 1.1, 'rail'), wall(30, 0, .3, 15, 1.1, 'rail')], floor: [[-95, 60, -40, 40, 0]] },
  { name: '氷上駐車', brief: 'ブレーキは効かない。早めに向きを変えろ。', theme: 'ice', v: 9.5, mu: .34, start: [-46, -4, 0],
    goal: { x: 0, z: 10, h: Q, L: 5.4, W: 3.3, entry: 'long', dir: 1 },
    cars: [car(-2.9, 10, Q, 'm4', 'red'), car(2.9, 10, Q, 'p911', 'green'), car(-8.4, 10, Q, 'gtr', 'teal'), car(8.4, 10, Q, 'supra', 'black', 1)],
    walls: [wall(0, 14.8, 40, .7, 1, 'snow'), wall(0, -12, 60, .7, 1, 'snow'), wall(28, 1, .7, 14, 1, 'snow')], floor: [[-95, 60, -50, 50, 0]] },
  { name: '走行中のトラック', brief: '走る荷台へ飛び乗り、真横に停めろ。', theme: 'highway', v: 19, mu: 1, start: [-40, 0, 0],
    truck: { x: 0, z: 0, v: 9, L: 17, W: 7, y: 1, ramp: 6 },
    goal: { x: 1.8, z: 0, h: Q, L: 5.4, W: 2.9, entry: 'lat', dir: -1 }, truckCars: [[6.2, 0, Q, 'm4', 'red']],
    cars: [], walls: [wall(260, 9, 400, .3, .9, 'rail'), wall(260, -9, 400, .3, .9, 'rail')], floor: [[-140, 660, -60, 60, 0]] },
  { name: '超高層ビルの屋上', brief: '枠の先は地上300m。止まれなければ落ちる。', theme: 'roof', v: 13, mu: 1, start: [-42, 1, 0],
    goal: { x: 0, z: 13.3, h: Q, L: 5.2, W: 2.95, entry: 'long', dir: 1 },
    cars: [car(-2.68, 13.3, Q, 'p911', 'blue'), car(2.68, 13.3, Q, 'gtr', 'red'), car(-8.2, 13.3, Q, 'supra', 'white', 1), car(8.2, 13.3, Q, 'm4', 'purple')],
    walls: [wall(20, -8, 4, 5, 4, 'block'), wall(-10, -10.5, 3, 2, 2.4, 'block')], floor: [[-52, 30, -16, 16.35, 0]], drop: 90 },
  { name: '閉まるエレベーター', brief: 'ドアが閉まる前に滑り込め。', theme: 'elevator', v: 13, mu: 1, start: [-42, -2.4, 0],
    goal: { x: 0, z: 9, h: Q, L: 5.4, W: 3.3, entry: 'long', dir: 1, gate: 6.6 }, doors: { x: 0, z: 5.7, half: 1.95, t0: 3.2, t1: 8.2 },
    cars: [car(-9, -8.2, 0, 'p911', 'silver'), car(9, -8.2, 0, 'gtr', 'black')],
    walls: [wall(-26.1, 5.7, 24.15, .3, 4, 'marble'), wall(16.1, 5.7, 14.15, .3, 4, 'marble'), wall(-2.15, 9.2, .2, 3.4, 4, 'steel'), wall(2.15, 9.2, .2, 3.4, 4, 'steel'), wall(0, 13.3, 2.3, 1, 4, 'steel'), wall(0, -11.4, 50, 1.4, 4, 'marble'), wall(25, -2, 1.4, 8.5, 4, 'marble')], floor: [[-80, 27, -13, 15, 0]] },
  { name: '空中ドリフト駐車', brief: '跳べ。空中で180°回って、着地で決めろ。', theme: 'jump', v: 22, mu: 1, start: [-62, 0, 0],
    goal: { x: 51, z: 0, h: PI, L: 5.4, W: 3.2, entry: 'long', dir: -1, oneway: true },
    cars: [car(51, -2.85, 0, 'supra', 'orange'), car(51, 2.85, 0, 'm4', 'white'), car(51, -5.9, PI, 'p911', 'blue'), car(51, 5.9, PI, 'gtr', 'black')],
    walls: [wall(56.5, 0, .4, 12, 1, 'hedge')], floor: [[-90, 0, -9, 9, 0], [22, 58, -13, 13, 0]], ramp: { x0: -10, x1: 0, z: 4, y: 2.5 }, drop: 70 },
  { name: '神業駐車', brief: '超高級車の列を抜け、360°スピンから一発で。', theme: 'king', v: 16, mu: 1, start: [-64, 0, 0], spin: 330,
    goal: { x: 0, z: 0, h: 0, L: 5.2, W: 2.85, entry: 'long', dir: 1, oneway: true },
    cars: [car(0, -2.66, 0, 'supra', 'red'), car(0, 2.66, 0, 'm4', 'black'), car(6, 0, Q, 'p911', 'yellow'), car(6, -5, Q, 'gtr', 'white'), car(6, 5, Q, 'supra', 'blue'), car(0, -5.5, 0, 'm4', 'silver'), car(0, 5.5, 0, 'p911', 'purple'),
      ...[-34, -28.5, -23, -17.5, -12].flatMap((x, i) => [car(x, -6.9, 0, 'gtr', hues[i]), car(x, 6.9, 0, 'supra', hues[9 - i])])],
    walls: [], floor: [[-100, 60, -40, 40, 0]] }
];

/* お手本ドライバーのパラメーター（探索で得た値） */
const DEMO = [
  { x: -11.8, z: -2.9, R: Q, tol: .4 }, { x: -11.1, z: -1.17, R: 0, tol: .14, kick: [.31, .56] },
  { x: -21.5, z: .2, R: -PI, tol: .3, way: [[-60, -1.7], [-46, 1.7], [-32, -1.4]] }, { x: -15.3, z: -3.9, R: Q, tol: .4 },
  { x: -13.2, z: -3.8, R: Q, tol: .4 }, { x: -7.5, z: 0, R: -Q, tol: .47 }, { x: -12.4, z: .8, R: Q, tol: .35 },
  { x: -11.3, z: -3.2, R: Q, tol: .3 }, { x: -5, z: 0, R: PI, tol: .25 }, { x: -35, z: 0, R: 2 * PI, tol: .35 }
];

/* 反応の遅れ（0.2〜0.35秒）込みで探索した値。PRESS=押す位置、CUE=[合図を出す角度, 離してよい範囲の下限, 上限] */
const PRESS = [-10.7, -5.1, -20.5, -13.3, -14.2, -7.5, -11.8, -12.1, -13, -30];
const CUE = [[45, 60, 115], [3, 12, 44], [100, 130, 165], [15, 45, 75], [3, 24, 48], [81, 90, 112], [27, 60, 92], [3, 25, 50], [110, 140, 170], [290, 332, 362]];
/* 合図から離すまでの理想の秒数（スローモーション中は短くなる） */
const REL = [.27, .1, .27, .27, .27, .27, .27, .27, .15, .23];
/* 仕上げのブレーキ: 枠の手前 ZONE m から GLIDE m/s で滑り込み、残り STOP m で踏めばぴったり */
const ZONE = 2.9, STOP = .8, GLIDE = 3.6;

class Sim {
  constructor(idx, assist = true) {
    const L = this.L = LEVELS[idx]; this.idx = idx; this.assist = assist;
    this.t = 0; this.n = 0; this.events = [];
    const s = L.start;
    this.p = { x: s[0], z: s[1], y: 0, h: s[2], vx: L.v * .75, vz: 0, vy: 0, w: 0, hl: HL, hw: HW, m: 1500, price: 48e6, type: 'supra', paint: 'player', me: true, dyn: true, dents: [], pitch: 0, roll: 0, awake: true };
    this.steer = 0; this.drifted = false; this.slip = 0; this.spin = 0; this.air = false; this.cost = 0; this.wrecked = new Set(); this.crashed = false; this.crashT = 0;
    this.minGap = 99; this.gap = 99; this.still = 0; this.done = null; this.fell = false; this.airTime = 0;
    this.pressX = this.relT = this.cueT = this.stopE = null; this.sz = this.glide = this.auto = this.bk = false; this.rem = 99;
    this.bodies = [this.p];
    for (const c of L.cars) this.bodies.push(this.mk(c));
    if (L.truck) { this.tk = { ...L.truck }; for (const c of L.truckCars) { const b = this.mk(car(c[0], c[1], c[2], c[3], c[4])); b.y = L.truck.y; b.vx = L.truck.v; b.onTruck = true; this.bodies.push(b); } }
    this.walls = L.walls.map(w => ({ ...w, wall: true, m: Infinity, vx: 0, vz: 0, w: 0, y: 0 }));
    if (L.doors) { const d = L.doors; this.dr = [-1, 1].map(s => ({ x: d.x + s * d.half * 1.5, z: d.z, h: 0, hl: d.half / 2, hw: .12, ht: 4, look: 'door', wall: true, m: Infinity, vx: 0, vz: 0, w: 0, y: 0, s })); this.walls.push(...this.dr); }
    if (this.tk) { this.cab = { x: this.tk.x + this.tk.L / 2 + 1.6, z: 0, h: 0, hl: 1.5, hw: 1.5, ht: 3.4, look: 'cab', wall: true, m: Infinity, vx: this.tk.v, vz: 0, w: 0, y: 0 }; this.walls.push(this.cab); }
    this.updateGoal();
  }
  mk(c) { return { ...c, y: 0, vx: 0, vz: 0, vy: 0, w: 0, hl: HL, hw: HW, m: 1500, price: PRICE[c.type], dyn: true, dents: [], pitch: 0, roll: 0, awake: false }; }
  updateGoal() { const g = this.L.goal; this.g = this.tk ? { ...g, x: g.x + this.tk.x, z: g.z + this.tk.z, y: this.tk.y, v: this.tk.v } : { ...g, y: 0, v: 0 }; }
  /* 接地面の高さ。床がなければ -Infinity */
  ground(x, z, y) {
    let best = -Infinity; const L = this.L;
    for (const f of L.floor) if (x >= f[0] && x <= f[1] && z >= f[2] && z <= f[3]) best = Math.max(best, f[4]);
    const r = L.ramp; if (r && x > r.x0 && x <= r.x1 && Math.abs(z) < r.z) best = Math.max(best, (x - r.x0) / (r.x1 - r.x0) * r.y);
    const t = this.tk; if (t && Math.abs(z - t.z) < t.W / 2) {
      const a = x - (t.x - t.L / 2); let q = -1;
      if (a >= 0 && a <= t.L) q = t.y; else if (a < 0 && a > -t.ramp) q = t.y * (1 + a / t.ramp);
      if (q >= 0 && y > q - .55) best = Math.max(best, q);
    }
    return best;
  }
  onTruck(b) { const t = this.tk; return t && b.y > .12 && Math.abs(b.z - t.z) < t.W / 2 && b.x > t.x - t.L / 2 - t.ramp && b.x < t.x + t.L / 2; }
  vert(b, dt) {
    const g = this.ground(b.x, b.z, b.y), old = b.y;
    if (b.y > g + .06 && !(b.vy <= .01 && b.y - g < .12)) {
      b.vy -= 12.5 * dt; b.y += b.vy * dt;
      if (b.y <= g) { const imp = -b.vy; b.y = g; b.vy = 0; b.air = false; if (b.me && imp > 2) { this.events.push({ k: 'land', v: imp }); if (imp > 11) this.hit(b, null, imp); } } else b.air = true;
    } else if (g > -1e5) { b.vy = clamp((g - b.y) / dt, -20, 9); b.y = g; b.air = false; if (Math.abs(b.vy) < .02 || b.vy < 0) b.vy = Math.min(0, b.vy) > -.5 ? 0 : 0; }
    else { b.air = true; b.vy -= 12.5 * dt; b.y += b.vy * dt; }
    const c = Math.cos(b.h), s = Math.sin(b.h);
    if (!b.air) {
      const f = this.ground(b.x + c * 1.4, b.z + s * 1.4, b.y + .5), k = this.ground(b.x - c * 1.4, b.z - s * 1.4, b.y + .5);
      const tp = f > -9 && k > -9 ? Math.atan2(clamp(f - k, -1.2, 1.2), 2.8) : 0; b.pitch += (tp - b.pitch) * Math.min(1, dt * 14); b.tumble = 0;
    } else if (b.y < -1.5) { b.pitch -= dt * .9; b.roll += dt * .35; } else b.pitch += (-.06 - b.pitch) * dt * 1.2;
    return old;
  }
  step(inp) {
    if (this.done) return; const dt = DT, L = this.L, p = this.p; this.t += dt; this.n++;
    if (this.tk) { this.tk.x += this.tk.v * dt; this.cab.x += this.tk.v * dt; }
    if (this.dr) { const d = L.doors, blk = Math.abs(p.x - d.x) < d.half && Math.abs(p.z - d.z) < 2.7; if (this.t > d.t0 && !blk) this.dk = Math.min(1, (this.dk || 0) + dt / (d.t1 - d.t0)); const k = this.dk || 0; this.close = k; for (const w of this.dr) { w.x = d.x + w.s * d.half * (1.5 - k); w.vx = this.t > d.t0 && k < 1 && !blk ? -w.s * d.half / (d.t1 - d.t0) : 0; } }
    this.updateGoal();
    const ctl = !this.crashed && !this.fell, st = ctl ? clamp(inp.steer, -1, 1) : 0;
    this.steer += (st - this.steer) * Math.min(1, dt * 11);
    const plat = this.onTruck(p) ? this.tk.v : 0; let rx = p.vx - plat, rz = p.vz;
    const c = Math.cos(p.h), s = Math.sin(p.h); let vf = rx * c + rz * s, vl = -rx * s + rz * c, sp = Math.hypot(rx, rz);
    const drift = ctl && inp.drift && sp > .8, tap = ctl && inp.brake && !this.bk, fin = this.assist && (this.sz || this.glide), brake = this.crashed || (ctl && inp.brake && !fin), gas = ctl && (inp.gas && !fin || this.push(drift, vf, sp)); this.bk = !!inp.brake;
    if (drift && !this.drifted) { this.drifted = true; this.pressX = p.x - (this.tk ? this.tk.x : 0); this.events.push({ k: 'drift' }); }
    if (this.drifted && this.cueT == null && Math.abs(this.spin) * 57.3 >= CUE[this.idx][0]) this.cueT = this.t; if (this.drifted && !drift && this.relT == null && ctl) { this.relT = this.t; this.events.push({ k: 'rel' }); }
    const mu = L.mu * (plat ? 1 : 1); this.slip = 0;
    if (!p.air) {
      const slip = Math.abs(Math.atan2(vl, Math.abs(vf) + .01)), sliding = slip > .3 && sp > 3;
      const fast = drift && Math.abs(p.w) > 2.2 && L.goal.oneway, free = this.freeT > this.t - .03, aL = (free ? 0 : fast ? 4 : drift ? 7.5 : sliding ? 10.5 : 17) * mu, d = clamp(-vl * 12 * dt, -aL * dt, aL * dt);
      vl += d; vf += Math.sign(vf || 1) * Math.abs(d) * (fast ? .1 : drift ? .55 : .45);
      let ns = Math.hypot(vf, vl); if (ns > sp && ns > 0) { vf *= sp / ns; vl *= sp / ns; ns = sp; }
      let dec = drift ? 3.4 * mu : .5; if (brake) dec += 13 * mu; else if (this.drifted && !gas && !drift) dec += 2.2 * mu;
      if (ns > 0) { const k = Math.max(0, ns - dec * dt) / ns; vf *= k; vl *= k; }
      const top = L.v - (plat || 0) * (plat ? 1 : 0);
      if (ctl && !this.drifted && !brake && vf < top) vf += 9 * dt; if (gas && !brake && vf < top + 3) vf += 10 * mu * dt;
      let wt, rate;
      if (drift) { wt = this.steer * 3.5 * Math.min(1, ns / 5); rate = 5.5; } else { const lim = Math.min(1.7, mu * 15 / Math.max(3, ns)); wt = clamp(this.steer * (this.drifted ? Math.abs(vf) : vf) * .2, -lim, lim); rate = sliding ? 6 * Math.sqrt(mu) : 11; }
      p.w += (wt - p.w) * Math.min(1, rate * dt); if (this.crashed) p.w *= 1 - 2 * dt;
      rx = vf * c - vl * s; rz = vf * s + vl * c; this.slip = drift || sliding ? clamp((Math.abs(vl) + (drift ? 2 : 0)) / 7, 0, 1) * Math.min(1, ns / 3) : brake && ns > 2 ? .35 : 0;
      p.roll += (clamp(-vl * .012 - p.w * .018, -.1, .1) - p.roll) * Math.min(1, 8 * dt);
    } else { this.airTime += dt; if (p.y > -1) p.w += ((drift ? this.steer * 3.3 : this.steer * .8) - p.w) * Math.min(1, 5 * dt); }
    p.vx = rx + plat; p.vz = rz;
    if (this.assist && ctl && this.drifted && L.goal.oneway) {
      const e = this.err(); if (p.air) { if (p.y > -1 && Math.abs(e.a) < 1.2 && Math.abs(this.spin) > 1.2) p.w += clamp(-e.a * 26 - p.w * 9, -18, 18) * dt; }
      else if (Math.abs(e.c) < 4) { if (!drift && Math.abs(e.a) < .8 && Math.abs(this.spin) > 1.5) p.w += clamp(-e.a * 14 - p.w * 7, -12, 12) * dt; const q = clamp(-e.c * 5 - (-p.vx * Math.sin(this.g.h) + p.vz * Math.cos(this.g.h)) * 4, -7, 7) * dt; p.vx -= Math.sin(this.g.h) * q; p.vz += Math.cos(this.g.h) * q; }
    }
    if (this.assist && ctl && this.drifted && !gas && !p.air) this.help(dt, plat, tap, drift);
    p.x += p.vx * dt; p.z += p.vz * dt; p.h += p.w * dt; this.spin += p.w * dt; this.air = this.vert(p, dt) !== undefined && p.air;
    for (const b of this.bodies) {
      if (b.me) continue; const pl = b.onTruck && this.onTruck(b) ? this.tk.v : 0;
      if (b.onTruck && !b.awake) { b.x += this.tk.v * dt; continue; } if (!b.awake) continue;
      const vx = b.vx - pl, v = Math.hypot(vx, b.vz); const k = b.air ? 1 : v > 0 ? Math.max(0, v - 6 * mu * dt) / v : 0;
      b.vx = vx * k + pl; b.vz *= k; if (!b.air) b.w *= Math.max(0, 1 - 2.6 * dt); b.x += b.vx * dt; b.z += b.vz * dt; b.h += b.w * dt; this.vert(b, dt);
    }
    for (let i = 0; i < this.bodies.length; i++) {
      const a = this.bodies[i]; if (!a.awake) continue;
      for (let j = 0; j < this.bodies.length; j++) if (j !== i && (j > i || !this.bodies[j].awake)) this.col(a, this.bodies[j]);
      for (const w of this.walls) this.col(a, w);
    }
    if (this.n % 2 === 0) this.prox();
    if (p.y < -4 && !this.fell) { this.fell = true; this.crashT = this.t; this.events.push({ k: 'fall' }); }
    if (L.truck && this.drifted && p.y < .1 && !this.onTruck(p) && p.x > this.tk.x - this.tk.L / 2 && !this.fell && !this.crashed) { this.fell = true; this.crashT = this.t; }
    this.judge(sp);
  }
  /* 枠に対する誤差 */
  err() {
    const g = this.g, p = this.p, dx = p.x - g.x, dz = p.z - g.z, c = Math.cos(g.h), s = Math.sin(g.h); let a = wrap(p.h - g.h);
    if (!g.oneway && Math.abs(a) > PI / 2) a = wrap(a + PI);
    return { l: dx * c + dz * s, c: -dx * s + dz * c, a };
  }
  /* アシスト: 枠まで届かない勢いのときだけ自動で後押しする */
  push(drift, vf, sp) {
    if (!this.assist || !this.drifted || drift || this.p.air || sp > 2.4 || this.stopE != null) return false; const g = this.g, e = this.err(), h = this.p.h, d = Math.hypot(e.l, e.c);
    if (d < 5.5 || d > 16 || Math.abs(e.a) < 1.15 && Math.abs(e.c) < 2.6 && d < 9) return false; return (Math.cos(h) * (g.x - this.p.x) + Math.sin(h) * (g.z - this.p.z)) / d > .5;
  }
  help(dt, plat, tap, drift) {
    const g = this.g, p = this.p, e = this.err(); if (this.L.spin && Math.abs(this.spin) * 57.3 < this.L.spin - 45) return;
    if (Math.abs(e.a) > 1.15) return;
    const lat = g.entry === 'lat', c = Math.cos(g.h), s = Math.sin(g.h); let vL = (p.vx - g.v) * c + p.vz * s, vC = -(p.vx - g.v) * s + p.vz * c;
    const eE = (lat ? e.c : e.l) * g.dir, eC = lat ? e.l : e.c, rem = -eE; let vE = (lat ? vC : vL) * g.dir, vX = lat ? vL : vC;
    if (rem < -.6 || rem > 9 || Math.abs(eC) > 2.6) return;
    const k = Math.min(1, .45 + this.L.mu * .6), mar = (lat ? g.L / 2 - HL : g.W / 2 - HW), gate = g.gate || (lat ? 2.5 : 5.4);
    if (this.q == null) this.q = clamp(Math.abs(eC) / 1.8 * .6 + Math.abs(e.a) / 1.1 * .5, 0, 1);
    const dC = Math.min(.008 + .1 * this.q, mar * .35), dA = Math.min(.003 + .035 * this.q, mar * .12), dL = .01 + .13 * this.q, soft = (v, d) => Math.sign(v) * Math.max(0, Math.abs(v) - d);
    p.w += clamp(-soft(e.a, dA) * 46 - p.w * 11, -20, 20) * k * dt;
    vX += clamp(-soft(eC, dC) * 30 - vX * 10, -15, 15) * k * dt;
    if (lat && Math.abs(eC) < 1 && Math.abs(vX) < 2.5) vX += clamp(-soft(eC, dC) * 5 - vX, -30 * dt, 30 * dt); /* 縦列は幅の余裕が小さいので位置合わせを速める */
    const aligned = Math.abs(eC) < mar * .75 && Math.abs(e.a) < (lat ? mar / 2.6 : mar / 2.2) + .01, stop = rem > gate && !aligned ? rem - gate : Math.max(0, rem - dL);
    const lim = Math.sqrt(2 * 9 * k * stop); this.rem = rem; this.glide = !drift && aligned && rem < 6;
    if (!this.sz && !drift && rem < ZONE && rem > STOP + .5 && Math.abs(eC) < mar * 1.6 && Math.abs(e.a) < .2) { this.sz = true; this.events.push({ k: 'zone' }); }
    if (this.sz && this.stopE == null && rem > .4) {
      if (tap) { this.stopE = rem - STOP; this.stopA = Math.max(3, vE * vE / (2 * Math.max(.1, rem - .02))); this.events.push({ k: 'stop' }); }
      vE += clamp(GLIDE - vE, -30 * dt, 24 * dt); if (lat) this.freeT = this.t;
    } else if (this.stopE != null && rem > .02) { vE = Math.min(vE, Math.max(.12, Math.sqrt(2 * this.stopA * Math.max(0, rem - .02)))); if (lat) this.freeT = this.t; if (vE < .3 && rem > .06) vE = .3; }
    else if (vE > lim) vE -= Math.min(vE - lim, 17 * k * dt); else if (aligned && rem > dL && (!lat || (this.freeT = this.t))) vE += Math.min((lat ? 24 : 9) * dt, Math.max(0, Math.min(rem > ZONE ? Math.min(6.2, Math.sqrt(GLIDE * GLIDE + 14 * k * (rem - ZONE))) : lat ? 4.4 : 3.6, lim * .8) - vE)); else if (rem < -.1) vE -= 4 * dt;
    if (lat) { vC = vE * g.dir; vL = vX; } else { vL = vE * g.dir; vC = vX; }
    p.vx = vL * c - vC * s + g.v; p.vz = vL * s + vC * c; this.helping = this.t;
  }
  corners(b) { const c = Math.cos(b.h), s = Math.sin(b.h), r = []; for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) r.push([b.x + c * b.hl * i - s * b.hw * j, b.z + s * b.hl * i + c * b.hw * j]); return r; }
  pdist(q, b) { const c = Math.cos(b.h), s = Math.sin(b.h), dx = q[0] - b.x, dz = q[1] - b.z; return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - b.hl), Math.max(0, Math.abs(-dx * s + dz * c) - b.hw)); }
  prox() {
    const p = this.p; let m = 99; this.near = null; const pc = this.corners(p);
    for (const list of [this.bodies, this.walls]) for (const b of list) {
      if (b.me || b.look === 'curb' || Math.abs(b.x - p.x) > b.hl + b.hw + 5 || Math.abs(b.z - p.z) > b.hl + b.hw + 5 || (!b.wall && Math.abs(b.y - p.y) > 1.3) || p.y > 1.5 && b.wall) continue;
      let d = 99; for (const q of pc) d = Math.min(d, this.pdist(q, b)); for (const q of this.corners(b)) d = Math.min(d, this.pdist(q, p)); if (d < m) { m = d; this.near = b; }
    }
    this.gap = m; if (this.drifted && !this.crashed) this.minGap = Math.min(this.minGap, m);
  }
  col(a, b) {
    const R = a.hl + a.hw + b.hl + b.hw, dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > R || Math.abs(dz) > R || (b.wall ? a.y > (b.ht || 3) || a.y < -2 : Math.abs(a.y - b.y) > 1.2)) return;
    let best = 1e9, nx = 0, nz = 0;
    for (const o of [a.h, a.h + Q, b.h, b.h + Q]) {
      const x = Math.cos(o), z = Math.sin(o), r = q => q.hl * Math.abs(Math.cos(q.h) * x + Math.sin(q.h) * z) + q.hw * Math.abs(-Math.sin(q.h) * x + Math.cos(q.h) * z);
      const d = dx * x + dz * z, ov = r(a) + r(b) - Math.abs(d); if (ov <= 0) return; if (ov < best) { best = ov; const s = d < 0 ? -1 : 1; nx = x * s; nz = z * s; }
    }
    if (b.look === 'curb') { if (a.me && best > .02) { a.vz *= .97; const k = Math.sign(b.z); if (a.vz * k > 0) a.vz *= .9; if (best > .5) { a.z -= k * (best - .5); a.vz = Math.min(0, a.vz * k) * k; } } return; }
    let px = 0, pz = 0, n = 0; for (const q of this.corners(a)) if (this.pdist(q, b) < .02) { px += q[0]; pz += q[1]; n++; } for (const q of this.corners(b)) if (this.pdist(q, a) < .02) { px += q[0]; pz += q[1]; n++; }
    if (n) { px /= n; pz /= n; } else { px = a.x + nx * a.hw; pz = a.z + nz * a.hw; }
    const ia = 1 / a.m, ib = 1 / b.m, Ia = 3 / (a.m * (a.hl ** 2 + a.hw ** 2)), Ib = b.wall ? 0 : 3 / (b.m * (b.hl ** 2 + b.hw ** 2));
    const ax = px - a.x, az = pz - a.z, bx = px - b.x, bz = pz - b.z;
    const vx = b.vx - b.w * bz - a.vx + a.w * az, vz = b.vz + b.w * bx - a.vz - a.w * ax, vn = vx * nx + vz * nz;
    const cor = best / (ia + ib); a.x -= nx * cor * ia; a.z -= nz * cor * ia; if (!b.wall) { b.x += nx * cor * ib; b.z += nz * cor * ib; }
    if (vn >= 0) return;
    const ra = ax * nz - az * nx, rb = bx * nz - bz * nx, soft = -vn < 1.2, j = -(1 + (soft ? .05 : .22)) * vn / (ia + ib + ra * ra * Ia + rb * rb * Ib);
    const tx = -nz, tz = nx, vt = vx * tx + vz * tz, ta = ax * tz - az * tx, tb = bx * tz - bz * tx, jt = clamp(-vt / (ia + ib + ta * ta * Ia + tb * tb * Ib), -.35 * j, .35 * j);
    const jx = nx * j + tx * jt, jz = nz * j + tz * jt;
    a.vx -= jx * ia; a.vz -= jz * ia; a.w -= (ax * jz - az * jx) * Ia; if (!b.wall) { b.vx += jx * ib; b.vz += jz * ib; b.w += (bx * jz - bz * jx) * Ib; if (-vn > .25) b.awake = true; }
    if (-vn > .35 && !(this.t - (a.hitT?.get(b) ?? -9) < .15)) { (a.hitT ||= new Map()).set(b, this.t); this.hit(a, b, -vn, px, pz); if (!b.wall) this.hit(b, a, -vn, px, pz, true); }
  }
  hit(b, o, v, x = b.x, z = b.z, second) {
    const c = Math.cos(b.h), s = Math.sin(b.h), dx = x - b.x, dz = z - b.z;
    const yen = Math.round(b.price * Math.min(.6, ((v - .2) / 11) ** 1.35 * .6) / 1e4) * 1e4; this.cost += yen; if (yen > 0) this.wrecked.add(b);
    if (v > .8) { b.dents.push([dx * c + dz * s, -dx * s + dz * c, Math.min(.42, v * .045)]); if (b.dents.length > 4) { b.dents.sort((m, n) => n[2] - m[2]); b.dents.length = 4; } }
    if (!second) this.events.push({ k: 'hit', v, x, z, y: b.y + .5, wall: !o || o.wall });
    if ((b.me || (o && o.me)) && !this.crashed && v > (o && o.wall ? 3 : 1.5)) { this.crashed = true; this.crashT = this.t; this.events.push({ k: 'crash', v }); }
  }
  inside() { const g = this.g, c = Math.cos(g.h), s = Math.sin(g.h); return this.corners(this.p).every(q => { const dx = q[0] - g.x, dz = q[1] - g.z; return Math.abs(dx * c + dz * s) < g.L / 2 + .03 && Math.abs(-dx * s + dz * c) < g.W / 2 + .03; }); }
  accuracy() { const e = this.err(); return 100 * Math.exp(-(Math.abs(e.c) * .5 + Math.abs(e.l) * .32 + Math.abs(e.a) * 57.3 * .013)); }
  judge() {
    const p = this.p, rv = Math.hypot(p.vx - (this.onTruck(p) ? this.tk.v : 0), p.vz);
    if (this.fell) { if (this.t - this.crashT > (this.L.drop ? 2.2 : 1.4)) this.finish(this.L.drop ? 'fall' : 'miss'); return; }
    if (this.crashed) { if (this.t - this.crashT > 2.6) this.finish('crash'); return; }
    if (rv < .14 && Math.abs(p.w) < .12 && !p.air && (this.drifted || this.inside()) && !(this.helping > this.t - .05 && !this.inside() && this.t - (this.helpT ||= this.t) < 4)) this.still += DT; else this.still = 0;
    if (this.still > .3) { const inb = this.inside(), sp = !this.L.spin || Math.abs(this.spin) * 57.3 >= this.L.spin, e = this.err(); this.finish(inb && sp && Math.abs(e.a) < .5 ? 'ok' : inb && !sp ? 'nospin' : 'miss'); }
    else if (this.t > 30) this.finish('miss');
  }
  finish(k) {
    const raw = this.accuracy(); let acc = raw; if (k !== 'ok') acc = Math.min(raw * (k === 'miss' ? .5 : .1), 49.99);
    if (k === 'fall') { this.cost += this.p.price; this.wrecked.add(this.p); acc = 0; }
    this.done = { k, acc, cost: this.cost, wrecked: this.wrecked.size, gap: this.minGap, spin: Math.abs(this.spin) * 57.3, t: this.t };
  }
}

/* お手本ドライバー: 経由点を追従 → 指定位置でドリフト開始 → 向きが合ったら解放 */
function pilot(sim, d) {
  const p = sim.p, inp = { steer: 0, drift: false, brake: false, gas: false }, x = p.x - (sim.tk ? sim.tk.x : 0), v = Math.hypot(p.vx - sim.g.v, p.vz);
  if (d.t0 == null) {
    if (x < d.x) { const w = (d.way || []).find(q => q[0] > x + 1) || [x + 14, d.z ?? sim.L.start[1]]; const a = wrap(Math.atan2(w[1] - p.z, Math.max(3, w[0] - x)) - p.h); inp.steer = clamp(a * 3.2, -1, 1); return inp; }
    d.t0 = sim.t;
  }
  const t = sim.t - d.t0, kick = d.kick && t < d.kick[1], e = (kick ? d.kick[0] : d.R) - sim.spin, er = sim.err(), lat = sim.g.entry === 'lat', rem = -(lat ? er.c : er.l) * sim.g.dir;
  if (sim.sz) { inp.brake = sim.stopE == null && sim.rem <= STOP + .03; return inp; }
  inp.steer = clamp(e * 1.7 - p.w * .3, -1, 1); d.rel ||= !kick && Math.abs(e) < (d.tol || .3); inp.drift = !d.rel;
  if (d.rel) { if (!lat && rem > 5.5 && v < 4) inp.gas = true; inp.brake = v * v > 22 * sim.L.mu * Math.max(.3, rem) || rem < -.3; }
  return inp;
}
if (typeof module !== 'undefined') module.exports = { Sim, LEVELS, DEMO, pilot, DT, PRESS, CUE, STOP };
