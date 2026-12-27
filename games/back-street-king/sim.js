/* 走行、バスとの駆け引き、街の仕掛け。描画には依存しない */
const DT = 1 / 120, G = 14, CAR = { L: 3.4, W: 1.5 }, GMAX = 25, LOOK = 1.5, COOL = 4;
/* 三人称: 道を見ると詰められ、バスを見ると離せる。ミラー: 振り向くと道は広く見えるが、一気に詰められる */
const RATE = { tp: { road: -.5, look: 3 }, mr: { road: -.35, look: -2.2 } };
/* むずかしさ。road: 詰められる速さ(m/s, 序盤→終盤) look: 見て離す速さ dr: ドリフトで離れる距離 wall: こすった時 sg: 突進の場所 */
const LV = [
  { road: [.4, .4], look: 3, cool: 4, dr: [0, 4, 7, 10], near: 2, wall: 2, spd: 1, mercy: 2, sg: [], dash: 0, warn: 1, auto: 1.15 },
  { road: [.45, 1.65], look: 1.8, cool: 4.5, dr: [0, 2, 4, 6], near: 1.5, wall: 2.5, spd: 1.07, mercy: 1, sg: [276, 690, 846, 1112, 1212], dash: 6, warn: 1.05, auto: .5 },
  { road: [.7, 1.95], look: 2, cool: 4, dr: [0, 2, 4, 6], near: 1.5, wall: 3, spd: 1.12, mercy: 0, sg: [160, 276, 575, 690, 790, 885, 1105, 1185, 1262], dash: 5.5, warn: .95, auto: .4 }];
class Sim {
  constructor(tr, seed, view = 'tp', lv = 1) { this.tr = tr; this.seed = seed; this.view = view; this.lv = lv; this.L = LV[lv]; this.assist = 1; this.reset(); }
  reset() {
    const r = this.r = RNG(this.seed * 7919 + 13), L = this.L; this.t = 0; this.ev = []; this.over = null; this.gap = 14;
    this.p = { s: 0, x: 0, v: 0, vx: 0, st: 0, y: this.tr.y(0), vy: 0, air: 0, yaw: 0, yv: 0, boost: 0, brake: 0, slip: 0, roll: 0, pitch: 0, scr: 0 };
    this.b = { s: -16, x: 0, y: this.tr.y(-16), vy: 0, air: 0, sway: 0, ram: 0, slow: 0 };
    this.look = 0; this.lookT = 0; this.cool = 0; this.looks = 0; this.dr = 0; this.drS = 0; this.drW = 0; this.grace = 0; this.mercy = L.mercy; this.sg = null; this.sgi = 0; this.blocks = 0; this.stale = 0; this.combo = 0; this.comboT = 0; this.near5 = 0; this.push = 0;
    this.pts = { near: 0, drift: 0, dare: 0, ball: 0, horn: 0, jump: 0, block: 0 }; this.hits = 0; this.fruit = 0; this.lost = []; this.shirt = 0; this.shirts = 0; this.wet = 0; this.drifts = 0; this.hornN = 0; this.hornT = -9; this.top = 0; this.jumped = 0; this.minGap = 14;
    this.ob = this.place(r); this.sgs = L.sg.map(s => s + (r() - .5) * 24);
  }
  place(r) {
    const O = [], tr = this.tr, j = a => (r() - .5) * 2 * a, sd = () => r() < .5 ? -1 : 1; let k = sd();
    const add = (t, s, x, hw, hl, o) => O.push({ t, s, x, hw, hl, id: O.length, hit: 0, ...o }), side = (t, s, q, hw, hl, m = 0) => add(t, s, q * (tr.w(s) / 2 - hw - m), hw, hl, { side: q });
    side('stall', 152 + j(4), k, .8, 1.2); add('wash', 176 + j(3), -k * .95, .9, .25, { side: -k }); side('pot', 193 + j(3), k, .3, .3); add('ball', 229, j(.7), .24, .24, { vx: 0, vs: 0, y: .24, vy: 0 });
    k = sd(); side('stall', 250 + j(3), k, .8, 1.2); side('barrel', 268 + j(2), -k, .34, .34); add('wash', 288 + j(3), k * 1, .9, .25, { side: k });
    for (const s of [371, 438]) { k = sd(); side('pot', s, k, .32, .32, .3); side('pot', s + 2, -k, .32, .32); }
    k = sd(); side('stall', 512 + j(3), k, .8, 1.2); side('barrel', 541 + j(3), -k, .34, .34, .3); add('jet', 584, 0, 1.3, .8); side('barrel', 591 + j(2), sd(), .34, .34);
    k = sd(); add('wash', 657, k * 1.4, .9, .25, { side: k }); side('crate', 694 + j(3), k, .5, .5, .4); side('stall', 716 + j(4), -k, .8, 1.2); side('barrel', 736 + j(3), k, .34, .34, .4);
    k = sd(); for (let i = 0; i < 4; i++) side(['crate', 'barrel', 'pot', 'stall'][i], 792 + i * 27 + j(5), i % 2 ? k : -k, [.5, .34, .32, .8][i], [.5, .34, .32, 1.2][i], i < 3 ? .7 : 0);
    if (this.lv) { /* 後半の街にも障害物を増やす */ k = sd(); side('barrel', 1108 + j(4), k, .34, .34, 1.6); side('crate', 1136 + j(4), -k, .5, .5, 1.8); side('stall', 1166 + j(4), k, .8, 1.2, 1.2); side('barrel', 1218 + j(4), -k, .34, .34, 1.9); side('pot', 1286 + j(4), sd(), .32, .32, 2.1); }
    if (this.lv > 1) { k = sd(); side('crate', 640 + j(3), k, .5, .5, 1.4); side('barrel', 905 + j(4), k, .34, .34, 1.4); side('crate', 936 + j(4), -k, .5, .5, 1.6); side('crate', 1194 + j(4), -k, .5, .5, 2.2); side('stall', 1252 + j(4), k, .8, 1.2, 1.6); }
    return O;
  }
  emit(k, o) { this.ev.push({ k, ...o }); }
  add(kind, pt, gap, name) { this.pts[kind] += pt; if (gap) this.gap = Math.min(GMAX, this.gap + gap); this.emit('get', { kind, pt, gap, name }); }
  lose(m, kind) { this.combo = 0; this.hits++; if (this.grace > 0) return; this.grace = 1; this.gap -= m; this.emit('lose', { m, kind }); }
  end(k) { if (!this.over) { this.over = k; this.emit('over', { why: k }); } }
  horn() { const d = this.t - this.hornT; if (d < .25) return; this.hornN = d < 1.7 ? this.hornN + 1 : 1; this.hornT = this.t; this.emit('horn', { n: this.hornN }); if (this.hornN === 4) { this.add('horn', 800, 1, '警笛セッション'); } }
  vert(q, v, dt) { /* 坂、段差、ジャンプ */ const g = this.tr.y(q.s); if (q.s >= JUMP && !q.lip) { q.lip = 1; q.vy = 5.4; q.air = .11; q.y += .12; } q.vy -= G * dt; q.y += q.vy * dt; const up = q.y - g; if (up <= 0) { const a = q.air; q.y = g; q.vy = (this.tr.y(q.s + .6) - this.tr.y(q.s - .6)) / 1.2 * v; q.air = 0; return a; } if (up > .1) q.air += dt; return 0; }
  step(i) {
    const p = this.p, b = this.b, tr = this.tr, dt = DT; this.t += dt; if (this.over === 'goal') i = { st: 0, br: 0, look: 0 };
    /* 視線 */
    this.cool = Math.max(0, this.cool - dt); this.stale = Math.max(0, this.stale - dt / 9); const mr = this.view === 'mr', can = mr || this.cool <= 0;
    if (i.look && !this.look && can && !p.air && !this.over) { this.look = 1; this.lookT = 0; this.looks++; this.eff = this.lv ? Math.max(.3, 1 - .25 * this.stale) : 1; this.stale++; /* 続けて見るほど効き目が落ちる */ this.emit('look', {}); }
    if (this.look) { this.lookT += dt; if (!i.look && this.lookT > .25 || !mr && this.lookT >= LOOK || p.air > .1) { this.look = 0; if (!mr) this.cool = this.L.cool; this.emit('unlook', {}); } }
    /* 速度: 坂がアクセル */
    const base = knots(SPEED, p.s) / 3.6 * this.L.spd; p.boost = Math.max(0, p.boost - dt * 2.4); const vt = this.over === 'caught' ? 0 : (base + p.boost) * (1 - .55 * i.br); p.brake = i.br; p.v += clamp((vt - p.v) * 1.5, -11, this.t < 3 ? 6 : 11) * dt; if (p.air) p.v = Math.max(p.v, p.v); this.top = Math.max(this.top, p.v * 3.6);
    /* 横 */
    const v = p.v, k = tr.k(p.s), lat = k * v * v; let st = clamp(i.st, -1, 1); p.st += (st - p.st) * Math.min(1, dt * 15); const dd = tr.drift(p.s), air = p.air > .08;
    if (!this.dr) { if (dd && st * dd > .5 && v > 8 && !air && !this.look) { this.drW += dt; if (this.drW > .1) { this.dr = dd; this.drS = 0; this.emit('drift', {}); } } else this.drW = 0; }
    else { this.drS += dt; const out = st * this.dr < .22 || !dd || this.over; if (out) { const T = this.drS, l = T > 1.5 ? 3 : T > 1 ? 2 : T > .5 ? 1 : 0; this.dr = 0; this.drW = -.25; if (l) { this.drifts++; p.boost = [0, 2.5, 4, 6][l]; this.add('drift', 300 * l, this.L.dr[l], ['', 'バックドリフト', 'ロングドリフト', '極上ドリフト'][l]); this.emit('drifted', { l }); } } }
    const w = tr.w(p.s), need = -lat * .30; let tx = st * Math.min(3 + v * .24, 8.5); const as = this.assist * (this.look ? this.L.auto : .55);
    if (this.look && !mr) { tx = tx * .35; } if (Math.abs(st) < .1 || this.look && !mr) tx += clamp(-p.x * 1.1, -3, 3) * as - need * Math.min(1, as * .9);
    const push = air ? 0 : this.dr ? need * .2 - this.dr * .4 + clamp(-p.x * .7, -1.4, 1.4) : need; if (this.dr) tx = (st - this.dr * .62) * 5; if (air) tx *= .45; if (p.s > GOAL) tx = -p.x;
    p.vx += (tx + push - p.vx) * Math.min(1, dt * (this.dr ? 4 : 7.5)); p.x += p.vx * dt; p.s += v * dt * (1 + p.x * -k);
    const yt = this.dr ? this.dr * (.75 + .35 * ss(0, 1, this.drS)) : clamp(p.vx * .035, -.3, .3); p.yv += ((yt - p.yaw) * 60 - p.yv * 9) * dt; p.yaw += p.yv * dt; p.slip += ((this.dr ? 1 : Math.min(1, Math.abs(lat) / 26)) - p.slip) * dt * 8;
    const a = this.vert(p, v, dt); if (a > .15) { this.emit('land', { a }); if (a > 1.2) { this.jumped = 1; const ok = Math.abs(p.yaw) < .24 && Math.abs(p.x) < w * .3; if (ok) { this.add('jump', 1000, 8, '完璧な着地'); } else this.emit('msg', { t: '着地が乱れた' }); } } else if (p.air > .3 && !this.airS) { this.airS = 1; this.emit('air', {}); } if (!p.air) this.airS = 0;
    /* 壁 */
    const hw = CAR.W / 2 + Math.abs(Math.sin(p.yaw)) * .55, L = w / 2 - hw; p.scr = 0; this.grace = Math.max(0, this.grace - dt);
    if (Math.abs(p.x) > L && p.s < GOAL) { const q = Math.sign(p.x), into = p.vx * q; p.x = q * L; p.scr = q; if (into > .5) { if (this.grace <= 0) { this.emit('wall', { q, f: clamp(into / 6, .25, 1) }); p.v *= .87; this.lose(this.L.wall, 'wall'); if (this.dr) { this.dr = 0; this.drW = -.6; } } p.vx = -q * Math.min(2, into * .4); p.yv -= q * 2; } }
    this.things(dt, w);
    /* バス */
    const R = RATE[mr ? 'mr' : 'tp']; const LL = this.L, prog = clamp(p.s / 1100, 0, 1); let g = this.look ? (mr ? R.look : LL.look * this.eff) : -lerp(LL.road[0], LL.road[1], prog) * (mr ? .7 : 1); const scare = p.s > 512 && p.s < 565; if (scare && this.gap > 6.5 && !this.look) g = -4.2; 
    /* 突進: 警笛のあとに一気に詰めてくる。始まるまでに「見る」と止まる */
    if (!this.sg && this.sgi < this.sgs.length && p.s > this.sgs[this.sgi] && !this.over) { this.sgi++; if (p.s < 980 || p.s > 1085) { this.sg = { k: 'warn', t: 0 }; this.emit('sgwarn', {}); } }
    if (this.sg) { const q = this.sg; q.t += dt; if (this.look && this.lookT < .5) { this.sg = null; this.blocks++; this.stale = 0; this.add('block', 300, 3, '突進を止めた'); } else if (q.k === 'warn') { if (q.t > LL.warn) { q.k = 'dash'; q.t = 0; this.emit('dash', {}); } } else { g -= LL.dash; if (q.t > 1.2) this.sg = null; } }
    if (i.br) g -= Math.max(0, base - v) * .9; if (b.slow > 0) { b.slow -= dt; g = Math.max(g, 1); } if (air || b.air > .08 || p.s < 20) g = 0;
    if (!this.over) { const o = this.gap; this.gap = clamp(this.gap + g * dt, 0, GMAX); if (scare) this.gap = Math.max(this.gap, 2.5); if (o >= 5 && this.gap < 5) { if (this.mercy > 0) { this.mercy--; b.slow = 2.5; } this.emit('close', {}); } this.minGap = Math.min(this.minGap, this.gap); if (this.gap < 5) { this.near5 += dt; if (this.near5 > 3) { this.near5 = -2; this.add('dare', 500, 0, '紙一重で耐えた'); } } else this.near5 = Math.max(0, this.near5 - dt); if (this.gap <= 0) this.end('caught'); }
    b.s = p.s - this.gap - CAR.L / 2; b.x += (p.x * .55 * ss(4.2, 9, tr.w(b.s)) - b.x) * dt * 2; this.vert(b, v, dt); this.comboT -= dt; if (this.comboT < 0) this.combo = 0; this.shirt = Math.max(0, this.shirt - dt * (.18 + Math.abs(p.vx) * .16)); this.wet = Math.max(0, this.wet - dt / 2);
    if (p.s >= GOAL && !this.over) this.end('goal');
  }
  things(dt, w) {
    const p = this.p; for (const o of this.ob) {
      if (o.t === 'ball') { if (o.go) { o.s += o.vs * dt; o.x += o.vx * dt; o.vy -= 12 * dt; o.y += o.vy * dt; if (o.y < .24) { o.y = .24; o.vy *= -.6; } const L = this.tr.w(o.s) / 2 - .24; if (Math.abs(o.x) > L) { o.x = Math.sign(o.x) * L; o.vx *= -.7; } o.vs *= 1 - dt * .5; } else if (!this.over && p.s > 185) o.x += Math.sin(this.t * 1.3) * .35 * dt; }
      if (o.done) continue; const ds = p.s - o.s; if (Math.abs(ds) > 6) continue; const g = Math.abs(p.x - o.x) - CAR.W / 2 - o.hw, r = Math.abs(ds) < CAR.L / 2 + o.hl;
      if (r && g < 0 && p.air < .1) { o.done = 1; o.hit = this.t; const q = Math.sign(p.x - o.x) || 1;
        if (o.t === 'ball') { const d = p.x - o.x, good = Math.abs(d) < .62; o.go = 1; o.vs = p.v * 1.55; o.vx = -d * 3; o.vy = 4.5; this.emit('kick', {}); if (good) { o.goal = 1; this.add('ball', 500, 1, '路地サッカー ゴール'); } continue; }
        if (o.t === 'jet') { this.wet = 1; this.emit('splash', {}); continue; } if (o.t === 'wash') { this.shirt = 1; this.shirts++; this.shirtSide = o.side; this.emit('wash', { o }); continue; }
        if (o.t === 'stall') { this.fruit = Math.min(18, this.fruit + 9); this.emit('stall', { o, q }); p.v *= .9; this.lose(1.5, 'stall'); }
        else { this.emit('smash', { o, q }); p.v *= .93; if (this.lost.length < 4) { const n = ['bumperB', 'doorL', 'bumperF', 'doorR'][this.lost.length]; this.lost.push(n); this.lose(1.5, 'pot'); this.gap = Math.min(GMAX, this.gap + 5); this.b.slow = 1; this.emit('part', { n, q }); } else this.lose(2, 'pot'); } p.vx += q * 1.2; continue; }
      if (ds > CAR.L / 2 + o.hl) { o.done = 1; if (g < .5 && g >= 0 && p.air < .1 && !['wash', 'jet', 'ball'].includes(o.t)) { this.combo = Math.min(5, this.combo + 1); this.comboT = 9; this.add('near', 100 * this.combo, this.L.near, 'すれすれ'); } } }
  }
  score() { const m = Math.max(0, Math.min(GOAL, this.p.s)) | 0, b = { m, dist: m * 10, goal: this.over === 'goal' ? 5000 : 0, ...this.pts }; b.total = b.dist + b.goal + b.near + b.drift + b.dare + b.ball + b.horn + b.jump + b.block; b.rank = this.over !== 'goal' ? (b.total > 9000 ? 'C' : 'D') : b.total > (this.lv ? 25800 : 24500) ? 'S' : b.total > (this.lv ? 22800 : 21500) ? 'A' : 'B'; return b; }
  title() { const f = this.fruit, l = this.lost.length; if (!this.hits && this.over === 'goal') return '後ろ向きの達人'; if (f >= 18) return '動く果物屋'; if (l >= 4) return '骨組みドライバー'; if (this.shirts >= 3) return '走る洗濯物'; if (this.drifts >= 4) return 'バックドリフト職人'; if (this.pts.horn) return '警笛のソリスト'; if (this.looks < 3) return '振り返らない人'; return '坂道の常連'; }
}
