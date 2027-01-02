/* FISH ADVANCE KING ゲームの中身 (描画なし)。長さの単位は「その海に来たときの自分の体長 = 1」 */
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const RNG = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, z) => { const a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v); return lerp(lerp(hash(a, b), hash(a + 1, b), f), lerp(hash(a, b + 1), hash(a + 1, b + 1), f), g); };
const WR = 110; /* 海の半径 */
/* 生き物: 名前, ふだんの速さ, 逃げる/襲う速さ, 性格 */
const SP = {
  ebi: ['アミエビ', 1, 3, 'prey'], fry: ['スズメダイの子', 2, 4.6, 'prey'], chofu: ['チョウチョウウオ', 2, 5, 'prey'], iwashi: ['イワシ', 3, 6, 'prey'], ika: ['イカ', 2.4, 7.2, 'prey'], tai: ['マダイ', 2.4, 5.4, 'prey'], aji: ['アジ', 3.2, 6.4, 'prey'], hadaka: ['ハダカイワシ', 2, 5, 'prey'], maguro: ['マグロ', 4, 7.4, 'prey'],
  hata: ['ハタ', 1.8, 8.6, 'hunt'], barra: ['カマス', 3.4, 9.6, 'hunt'], reef: ['メジロザメ', 3.6, 9, 'hunt'], anko: ['オニアンコウ', 1.4, 9, 'hunt'], shark: ['ホホジロザメ', 3.6, 9, 'hunt'], orca: ['シャチ', 4, 9.6, 'hunt'], kujira: ['マッコウクジラ', 3, 8.6, 'hunt'],
  utsubo: ['ヌシのウツボ', 3.4, 15, 'boss'], onikamasu: ['オニカマスの主', 4, 18, 'boss'], shumoku: ['シュモクザメの主', 4, 16.5, 'boss'], orcaB: ['シャチの女王', 4.4, 17.5, 'boss'], daiou: ['ダイオウイカの王', 3.6, 17, 'boss'],
  me0: ['ハナダイ'], me1: ['アジ'], me2: ['クロマグロ'], me3: ['ホホジロザメ'], me4: ['古代ザメ'],
};
/* 5つの海。fish: [種, 群れの数, 1群れの匹数, 体長]  hunt: [種, 数, 体長] */
const STAGE = [
  { jp: 'サンゴ礁', dep: 8, me: 'me0', m0: .06, m1: .18, H: 42, need: 34, fish: [['ebi', 5, 12, .24], ['fry', 7, 12, .5], ['chofu', 7, 4, .8]], hunt: [['hata', 2, 3.2], ['barra', 1, 1.55]], boss: ['utsubo', 7.5, 3], cover: 13 },
  { jp: '海藻の森', dep: 20, me: 'me1', m0: .22, m1: .55, H: 46, need: 40, fish: [['ebi', 4, 12, .26], ['iwashi', 5, 24, .52], ['ika', 5, 4, .85]], hunt: [['barra', 3, 3], ['hata', 2, 1.6]], boss: ['onikamasu', 6, 3], cover: 15 },
  { jp: '沈没船', dep: 45, me: 'me2', m0: .8, m1: 2.2, H: 52, need: 42, fish: [['aji', 6, 20, .46], ['tai', 5, 6, .78], ['ika', 4, 4, .9]], hunt: [['reef', 3, 3.1], ['barra', 2, 1.62]], boss: ['shumoku', 6, 4], cover: 4 },
  { jp: '外洋', dep: 120, me: 'me3', m0: 2.6, m1: 5.5, H: 110, need: 52, fish: [['iwashi', 3, 100, .32], ['maguro', 6, 7, .82]], hunt: [['orca', 2, 2.9], ['reef', 3, 1.6]], boss: ['orcaB', 4.6, 4], cover: 0 },
  { jp: '深海', dep: 1100, me: 'me4', m0: 8, m1: 16, H: 62, need: 48, fish: [['hadaka', 6, 20, .34], ['ika', 6, 5, .8], ['anko', 4, 1, .9]], hunt: [['kujira', 2, 2.7], ['shark', 3, 1.62]], boss: ['daiou', 6.5, 5], cover: 0 },
];
const DMG = [26, 28, 30, 32, 34];
class Sea { /* 地形・岩・隠れ場所 */
  constructor(k) {
    this.k = k; const G = this.G = STAGE[k], r = RNG(40 + k * 7); this.rock = []; this.cover = []; if (k === 3) return;
    const put = (n, a, b, sink) => { for (let i = 0; i < n; i++) { const q = r() * 2 * PI, d = 9 + Math.sqrt(r()) * (WR - 14), s = (a + r() * r() * (b - a)) * (i % 7 ? 1 : 1.7), x = Math.cos(q) * d, z = Math.sin(q) * d; this.rock.push([x, this.floor(x, z) + s * sink, z, s, r()]); } };
    put(k === 2 ? 20 : k === 4 ? 30 : 34, 1.6, k === 4 ? 8 : 6.4, .15);
    for (let i = 0; i < G.cover; i++) { const q = (i + r() * .6) / G.cover * 2 * PI, d = 14 + r() * 58, x = Math.cos(q) * d, z = Math.sin(q) * d; this.cover.push([x, this.floor(x, z) + (k === 1 ? 9 : 1.4), z, k === 1 ? 5 : 3.2]); }
    if (k === 2) { const h = this.hull = { x: 0, z: -24, a: .5, L: 34, y: this.floor(0, -24) + 2.6 }; for (let i = -4; i <= 4; i++) if (Math.abs(i) !== 1) this.rock.push([h.x + Math.sin(h.a) * i * 3.9, h.y + .6, h.z + Math.cos(h.a) * i * 3.9, 3.9 - Math.abs(i) * .28, -1]); this.cover.push([h.x + Math.sin(h.a) * 4, h.y + 1, h.z + Math.cos(h.a) * 4, 4.2], [h.x - Math.sin(h.a) * 4, h.y + 1, h.z - Math.cos(h.a) * 4, 4.2]); }
  }
  floor(x, z) { const G = this.G; if (this.k === 3) return -G.H - 30; const d = Math.hypot(x, z), a = [7.5, 6.5, 5.5, 0, 12][this.k]; return -G.H + (vn(x * .032 + 9, z * .032) - .5) * 2 * a + (vn(x * .11, z * .11 + 5) - .5) * a * .4 + ss(WR * .72, WR * 1.25, d) * [18, 15, 12, 0, 26][this.k]; }
  /* 砂と岩に潜り込まない */
  keep(p, r, v) { const f = this.floor(p[0], p[2]) + r; if (p[1] < f) { p[1] = lerp(p[1], f, .5); if (v) v.fl = 1; } if (p[1] > -r - .3) p[1] = -r - .3; let hit = 0; for (const o of this.rock) { const x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2], R = o[3] * .93 + r, q = x * x + y * y + z * z; if (q < R * R && q > 1e-6) { const l = Math.sqrt(q), k = (R - l) / l; p[0] += x * k; p[1] += y * k; p[2] += z * k; hit = 1; } } return hit; }
}
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
let UID = 0;
class Fish {
  constructor(sp, len) { this.id = UID++; this.sp = sp; this.len = len; this.p = [0, 0, 0]; this.d = [0, 0, -1]; this.v = 1; this.ph = this.id * 1.7 % 6.28; this.bend = 0; this.jaw = 0; this.alive = 1; this.t = 0; this.st = 'swim'; this.fear = 0; this.rim = 0; const s = SP[sp]; this.cr = s[1]; this.bu = s[2]; this.kind = s[3]; this.amp = 1; }
  turn(x, y, z, rate, dt) { const l = len3(x, y, z); if (l < 1e-5) return; const k = Math.min(1, rate * dt), d = this.d, ox = d[0], oz = d[2]; d[0] += (x / l - d[0]) * k; d[1] += (y / l - d[1]) * k; d[2] += (z / l - d[2]) * k; d[1] = clamp(d[1], -.9, .9); const m = len3(...d); if (m < .05) { d[0] = -oz; d[1] = 0; d[2] = ox; } else { d[0] /= m; d[1] /= m; d[2] /= m; } const cr = (ox * d[2] - oz * d[0]) / Math.max(dt, .001); this.bend += (clamp(cr * .32, -1, 1) - this.bend) * Math.min(1, dt * 7); }
  go(v, dt, k = 3) { this.v += (v - this.v) * Math.min(1, dt * k); const a = this.v * dt; this.p[0] += this.d[0] * a; this.p[1] += this.d[1] * a; this.p[2] += this.d[2] * a; this.ph += dt * (2.2 + this.v * 1.9 / Math.sqrt(this.len)); this.amp += (clamp(.55 + this.v / 9, .5, 1.5) - this.amp) * Math.min(1, dt * 4); }
}
class Game {
  constructor(seed = 1, stage = 0, carry = {}) {
    this.R = RNG(seed * 97 + stage); this.score = carry.score || 0; this.best = 0; this.T = carry.T || 0; this.eaten = carry.eaten || 0; this.maxC = carry.maxC || 0; this.cont = carry.cont || 0; this.golds = carry.golds || 0; this.as = carry.as; this.load(stage);
  }
  load(k) {
    const G = this.G = STAGE[k]; this.k = k; this.sea = new Sea(k); this.t = 0; this.ev = []; this.fish = []; this.sch = []; this.food = 0; this.g = 0; this.combo = 0; this.ct = 0; this.fr = 0; this.bs = null; this.over = ''; this.slow = 0; this.near = 0; this.item = []; this.pw = { big: 0, stop: 0, mag: 0 }; this.it = 7; this.ik = this.R() * 3 | 0; this.gt = 20; this.as = this.as === undefined ? 2 : this.as; this.aim = null; this.s0 = this.score; this.threat = 0; this.rv = {}; this.hits = 0; this.mc = 0; this.e0 = this.eaten;
    const p = this.p = new Fish(G.me, 1); p.kind = 'me'; p.p = [0, k === 3 ? -34 : -G.H * .5, 34]; this.home = [0, 20]; p.yaw = 0; p.pit = 0; p.hp = 100; p.sta = 1; p.inv = 2; p.x = 0; p.y = 0; p.dash = 0; p.v = 4; p.bite = 0;
    for (const [sp, n, m, L] of G.fish) for (let i = 0; i < n; i++) { const s = { sp, L, c: this.spot(8, k === 3 ? 48 : 46, L), d: [1, 0, 0], w: null, f: 0, r: L * Math.cbrt(m) * (sp === 'iwashi' ? .95 : 1.5) + .3, ph: this.R() * 9, ev: 0 }; s.w = this.spot(8, 48, L); this.sch.push(s); for (let j = 0; j < m; j++) { const f = new Fish(sp, L * (.86 + this.R() * .28)); f.s = s; f.o = this.ball(); f.p = s.c.map((v, i) => v + f.o[i] * s.r); f.d = [this.R() - .5, 0, this.R() - .5]; f.turn(1, 0, 0, 1, .016); this.fish.push(f); } }
    for (const [sp, n, L] of G.hunt) for (let i = 0; i < n; i++) { const f = new Fish(sp, L * (.95 + this.R() * .1)); f.p = this.spot(26, 54, L, 24); f.w = this.spot(10, 50, L); f.cool = 3 + i * 2; this.fish.push(f); }
  }
  ball() { let a, b, c; do { a = this.R() * 2 - 1; b = this.R() * 2 - 1; c = this.R() * 2 - 1; } while (a * a + b * b + c * c > 1); return [a, b * .6, c]; }
  spot(a, b, L, far = 9) { const G = this.G, P = this.p; let q; for (let i = 0; i < 20; i++) { const t = this.R() * 2 * PI, d = lerp(a, b, Math.sqrt(this.R())), hx = P && this.t > 0 ? P.p[0] : 0, hz = P && this.t > 0 ? P.p[2] : this.home ? 14 : 0; let x = hx + Math.cos(t) * d, z = hz + Math.sin(t) * d; const o = Math.hypot(x, z); if (o > WR - 10) { x *= (WR - 10) / o; z *= (WR - 10) / o; } const f = Math.max(this.sea.floor(x, z), -G.H - 12) + 1.2 + L, top = -2 - L, py = P ? P.p[1] : -G.H * .5; q = [x, this.k === 3 ? -6 - this.R() * 80 : clamp(i % 3 ? py + (this.R() - .5) * 20 : lerp(f, top, Math.pow(this.R(), 1.3) * .8), f, top), z]; if (this.k === 3 && i % 3) q[1] = clamp(py + (this.R() - .5) * 26, -90, -5); if (this.sea.rock.some(o => len3(q[0] - o[0], q[1] - o[1], q[2] - o[2]) < o[3] + L + .6)) continue; if (!P || len3(q[0] - P.p[0], q[1] - P.p[1], q[2] - P.p[2]) > far) break; } return q; }
  emit(k, o = {}) { o.k = k; this.ev.push(o); }
  size() { const G = this.G; return lerp(G.m0, G.m1, this.g); }
  can(f) { return f.kind !== 'boss' && f.len < this.p.len * .98; }
  step(inp, dt = 1 / 60) {
    if (this.over) { this.after(dt); return; } this.t += dt; this.T += dt; this.near = Math.max(0, this.near - dt);
    this.me(inp, dt); this.threat = 0; const sl = this.pw.stop > 0 ? dt * .22 : dt; for (const s of this.sch) this.school(s, sl); for (const f of this.fish) { if (!f.alive) { f.t -= dt; if (f.t <= 0) this.back(f); continue; } if (f.gold) { if (!this.flee(f, sl)) { this.fish.splice(this.fish.indexOf(f), 1); this.emit('lostg'); break; } } else if (f.s) this.prey(f, sl); else if (f.kind === 'hunt') { if (this.pw.stop > 0) { f.v *= .9; f.rim += ((this.can(f) ? 1 : 0) - f.rim) * .1; f.st = 'swim'; f.cool = Math.max(f.cool, 2); } else this.hunt(f, dt); } } if (this.bs) this.boss(this.bs, this.pw.stop > 0 ? dt * .3 : dt);
    if (this.ct > 0 && (this.ct -= dt) <= 0) this.combo = 0; if (this.fr > 0 && (this.fr -= dt) <= 0) this.emit('calm');
    const p = this.p; p.hp -= dt * (this.bs ? .5 : 1.05 + this.k * .08); if (p.hp <= 0) this.die('空腹');
  }
  after(dt) { /* 倒した・食べられた直後も海は動き続ける */ for (const s of this.sch) this.school(s, dt); for (const f of this.fish) if (f.alive && f.s) this.prey(f, dt); const p = this.p; if (this.over === 'clear') { p.turn(p.d[0], .12, p.d[2], 2, dt); p.go(3, dt); this.sea.keep(p.p, .4); } else { p.p[1] += dt * .25; p.v *= .97; } if (this.bs) { this.bs.t += dt; if (this.bs.alive) { this.bs.go(3, dt); this.sea.keep(this.bs.p, this.bs.len * .12); } } }
  /* ---- 自分 ---- */
  me(i, dt) {
    const p = this.p, k = Math.min(1, dt * 11); p.x += (clamp(i.x || 0, -1, 1) - p.x) * k; p.y += (clamp(i.y || 0, -1, 1) - p.y) * k; p.inv = Math.max(0, p.inv - dt); p.bite = Math.max(0, p.bite - dt);
    const fr = this.fr > 0, B = this.bs; for (const k in this.pw) this.pw[k] = Math.max(0, this.pw[k] - dt); p.len += ((1 + this.g * .85) * (this.pw.big > 0 ? 1.75 : 1) - p.len) * Math.min(1, dt * 5); p.safe = this.pw.big > 0;
    /* ダッシュは、押した瞬間に一かみ分。押し続ければ続く */
    if (i.d && !p.od && (p.sta > .12 || fr)) { p.lun = .5; if (!fr) p.sta = Math.max(0, p.sta - .1); } p.od = i.d; p.lun = Math.max(0, (p.lun || 0) - dt);
    if (p.lun > 0 || i.d && (p.sta > .1 || p.dash > 0 && p.sta > 0 || fr)) { if (p.dash <= 0) this.emit('dash'); p.dash = .1; if (!fr && p.lun <= 0) p.sta = Math.max(0, p.sta - dt / 2.2); } else { p.dash = Math.max(0, p.dash - dt); p.sta = Math.min(1, p.sta + dt / 2); } const on = p.dash > 0, as = this.as;
    /* ねらい: ボールを倒した先にいる獲物を選ぶ。一度ねらったら簡単には外れない */
    const wy = p.yaw + p.x * .75, wp = clamp(p.pit * .4 + p.y * .8, -1.2, 1.2), cp = Math.cos(wp), W = [Math.sin(wy) * cp, Math.sin(wp), -Math.cos(wy) * cp], far = as > 1 ? 19 : 13, cone = as > 1 ? .5 : .72; let tx = null, bd = 1e9, bl = 0;
    const look = (o, q, L, w, al) => { const x = q[0] - p.p[0], y = q[1] - p.p[1], z = q[2] - p.p[2], l = len3(x, y, z); if (l > far * al) return; const c = (x * W[0] + y * W[1] + z * W[2]) / (l + 1e-6); if (c < cone - (o === this.aim ? .3 : 0) && l > 1.6) return; const v = (l + 1.5) * (2.1 - c) * w * (o === this.aim ? .62 : 1); if (v < bd) { bd = v; bl = l; tx = { o, p: q, len: L }; } };
    if (as) { for (const f of this.fish) if (f.alive && this.can(f) && !(this.threat > .5 && f.kind === 'hunt' && !p.safe)) look(f, f.p, f.len, f.gold ? .45 : 1.1 - Math.min(.35, f.len * .35), f.gold ? 1.7 : 1); for (const o of this.item) look(o, o.p, .6, .6, 1.2); if (B && B.alive && B.st === 'tired') look(B, this.tail(B), 1, .2, 2); } this.aim = tx && tx.o; this.ap = tx;
    const rate = 2.75, sx = p.x; let wgt = 0, e = 0, pe = 0; if (tx) { const x = tx.p[0] - p.p[0], y = tx.p[1] - p.p[1], z = tx.p[2] - p.p[2], w = Math.atan2(x, -z); e = Math.atan2(Math.sin(w - p.yaw), Math.cos(w - p.yaw)); pe = clamp(Math.atan2(y, Math.hypot(x, z)), -1.2, 1.2); const same = sx * e >= 0 || Math.abs(sx) < .12; wgt = (on ? 1 : as > 1 ? .9 : .55) * (same ? 1 - .35 * Math.abs(sx) : Math.max(0, 1 - Math.abs(sx) * 1.9)) * (Math.abs(p.y) > .5 && (pe - p.pit) * p.y < 0 ? .25 : 1); }
    p.yaw += sx * rate * (1 - wgt * .8) * dt + clamp(e * (on ? 11 : 4.6), -4.2, 4.2) * wgt * dt; const pw = p.y * 1.08; p.pit += (lerp(pw, pe, wgt) - p.pit) * Math.min(1, dt * (on ? 9 : 4.6));
    const r = Math.hypot(p.p[0], p.p[2]); if (r > WR - 9) { const w = Math.atan2(-p.p[0], p.p[2]), e = Math.atan2(Math.sin(w - p.yaw), Math.cos(w - p.yaw)); p.yaw += clamp(e, -1, 1) * ss(WR - 9, WR, r) * 4 * dt; }
    if (this.k === 3 && p.p[1] < -92) p.pit = Math.max(p.pit, (-92 - p.p[1]) * .12);
    const c = Math.cos(p.pit); p.turn(Math.sin(p.yaw) * c, Math.sin(p.pit), -Math.cos(p.yaw) * c, 14, dt); const len = p.len; p.go((on ? 16 : 6.8) * (fr ? 1.15 : 1) * (.85 + len * .15), dt, on ? 9 : 2.8); if (r > WR - 2) { const q = (WR - 2) / r; p.p[0] = lerp(p.p[0], p.p[0] * q, .2); p.p[2] = lerp(p.p[2], p.p[2] * q, .2); } p.fl = 0; this.sea.keep(p.p, .28 * len, p); if (p.fl && p.pit < .05) p.pit += dt * 2;
    p.hide = 0; for (const o of this.sea.cover) if (len3(p.p[0] - o[0], p.p[1] - o[1], p.p[2] - o[2]) < o[3]) p.hide = 1;
    /* 口: 近い獲物で開き、吸い込んで閉じる */
    const M = [p.p[0] + p.d[0] * len * .46, p.p[1] + p.d[1] * len * .46, p.p[2] + p.d[2] * len * .46]; let open = 0, n = 0; const mag = this.pw.mag > 0, su = len * (mag ? 7 : fr ? 2.8 : 2.1);
    for (const f of this.fish) { if (!f.alive || !this.can(f)) continue; const x = M[0] - f.p[0], y = M[1] - f.p[1], z = M[2] - f.p[2], l = len3(x, y, z); if (l > su * 1.9 + f.len) continue; const fw = -(x * p.d[0] + y * p.d[1] + z * p.d[2]); if (fw > -.3 * len || mag) { open = Math.max(open, 1 - l / (su * 1.9 + f.len)); if (l < su) { const q = Math.min(1, dt * (mag ? 7 : fr ? 15 : 12) * (1 - l / su * .6)); f.p[0] += x * q; f.p[1] += y * q; f.p[2] += z * q; f.suck = 1; } } if (l < len * .4 + f.len * .42 && n < 3) { this.eat(f); n++; } }
    this.items(dt, M);
    p.jaw += ((p.bite > .1 ? .15 : open > 0 ? Math.min(1, open * 1.7) : 0) - p.jaw) * Math.min(1, dt * 16);
  }
  eat(f) {
    const p = this.p, big = f.kind === 'hunt'; f.alive = 0; if (f.gold) this.gold(f); f.t = big ? 22 : 5 + this.R() * 5; p.bite = .16; this.eaten++; this.combo++; this.ct = 3.2; this.maxC = Math.max(this.maxC, this.combo); this.mc = Math.max(this.mc, this.combo); const fd = Math.pow(f.len / p.len, 1.25) * (big ? 2.1 : 1.35), mul = 1 + Math.min(2, (this.combo - 1) * .1), pt = Math.round(fd * 60 * (1 + this.k * .6) * mul / 5) * 5; this.score += pt; p.hp = Math.min(100, p.hp + 2.5 + fd * 7); p.sta = Math.min(1, p.sta + .12);
    if (!this.bs) { this.food += fd + (f.gold ? this.G.need * .1 : 0); const g0 = this.g, g = Math.min(1, this.food / this.G.need), o = 1 + g0 * .85, n1 = 1 + g * .85; this.g = g; if (Math.floor(g * 4) > Math.floor(g0 * 4) && g < 1) this.emit('up', { n: Math.floor(g * 4) }); for (const q of this.fish) if (q.kind === 'hunt' && q.len >= o * .98 && q.len < n1 * .98 && !this.rv[q.sp]) { this.rv[q.sp] = 1; this.emit('turn', { f: q }); } if (g >= 1) this.callBoss(); }
    this.emit('eat', { f, pt, big, at: [...f.p], gold: f.gold }); if (f.gold) this.fish.splice(this.fish.indexOf(f), 1); if (this.combo % 24 === 0) { this.fr = 6.5; p.sta = 1; this.emit('frenzy'); }
  }
  /* ---- 力の真珠と金の魚 ---- */
  items(dt, M) {
    const p = this.p; this.it -= dt; this.gt -= dt; if (this.it <= 0 && this.item.length < 2 && !(this.bs && this.item.length)) { const ks = ['big', 'stop', 'mag'], k = ks[this.ik++ % 3], q = this.ahead(13 + this.R() * 7); this.item.push({ k, p: q, t: 0, id: UID++ }); this.it = 13; this.emit('pearl', { i: k, at: q }); }
    for (let i = this.item.length; i--;) { const o = this.item[i]; o.t += dt; const d = len3(M[0] - o.p[0], M[1] - o.p[1], M[2] - o.p[2]); if (d < 2.6 + p.len) for (let j = 0; j < 3; j++) o.p[j] += (M[j] - o.p[j]) * Math.min(1, dt * 7); if (d < .9 + p.len * .4) { this.item.splice(i, 1); this.pw[o.k] = o.k === 'big' ? 7 : o.k === 'stop' ? 5.5 : 8; this.score += 200 * (this.k + 1); p.hp = Math.min(100, p.hp + 12); if (o.k === 'big') p.inv = Math.max(p.inv, .1); this.emit('power', { i: o.k }); } else if (o.t > 40) this.item.splice(i, 1); }
    if (this.gt <= 0 && !this.bs) { const [sp] = this.G.fish[1], f = new Fish(sp, .62); f.gold = 1; f.p = this.ahead(15); f.w = this.spot(10, 46, 1, 12); f.life = 20; this.fish.push(f); this.gt = 38; this.emit('gold', { f }); }
  }
  ahead(r) { const p = this.p; let q; for (let i = 0; i < 24; i++) { const a = p.yaw + (this.R() - .5) * (1 + i * .2), x = p.p[0] + Math.sin(a) * r, z = p.p[2] - Math.cos(a) * r, f = this.sea.floor(x, z) + 2; q = [x, clamp(p.p[1] + (this.R() - .4) * 5, Math.max(f, this.k === 3 ? -88 : f), -2.5), z]; if (Math.hypot(x, z) < WR - 8 && !this.sea.rock.some(o => len3(q[0] - o[0], q[1] - o[1], q[2] - o[2]) < o[3] + 1.4)) break; } return q; }
  gold(f) { this.score += 1000 * (this.k + 1); this.p.hp = 100; this.p.sta = 1; this.fr = Math.max(this.fr, 6.5); this.golds++; this.emit('frenzy', { g: 1 }); }
  flee(f, dt) { const p = this.p, x = f.p[0] - p.p[0], y = f.p[1] - p.p[1], z = f.p[2] - p.p[2], l = len3(x, y, z), w = f.w, a = w[0] - f.p[0], b = w[1] - f.p[1], c = w[2] - f.p[2], m = len3(a, b, c), k = l < 9 ? 1.1 : .15; f.life -= dt; if (m < 3) f.w = this.spot(8, 46, 1, 14); f.turn(a / m + x / l * k, b / m + y / l * k * .5, c / m + z / l * k, 3.4, dt); f.go(l < 9 ? 7 : 3.2, dt, 4); if (this.sea.keep(f.p, .3)) f.w = this.spot(8, 46, 1, 10); f.rim = 2.4; return f.life > 0; }
  hurt(d, f) { const p = this.p; if (p.inv > 0 || this.over || p.safe) return 0; p.hp -= d; this.hits++; p.inv = 1.6; this.combo = 0; this.ct = 0; const x = p.p[0] - f.p[0], z = p.p[2] - f.p[2], l = Math.hypot(x, z) + .01; p.p[0] += x / l * .6; p.p[2] += z / l * .6; this.emit('hurt', { f, d }); if (p.hp <= 0) { p.hp = 0; this.die(SP[f.sp][0], f); } return 1; }
  die(by, f) { if (this.over) return; this.over = 'dead'; this.by = by; this.ok = 0; this.p.alive = f ? 0 : 1; this.emit('die', { by, f }); }
  /* ---- 群れ ---- */
  school(s, dt) {
    s.f = Math.max(0, s.f - dt); s.rest = Math.max(0, (s.rest || 0) - dt); const q = s.w, x = q[0] - s.c[0], y = q[1] - s.c[1], z = q[2] - s.c[2], l = len3(x, y, z); if (l < 4) s.w = this.spot(6, 50, s.L, 0); const k = Math.min(1, dt * (s.f > 0 ? 3 : .8)); if (s.f <= 0) { s.d[0] += (x / l - s.d[0]) * k; s.d[1] += (y / l * .6 - s.d[1]) * k; s.d[2] += (z / l - s.d[2]) * k; } const v = SP[s.sp][1] * (s.f > 0 ? 1.15 : .6) * dt; s.c[0] += s.d[0] * v; s.c[1] += s.d[1] * v; s.c[2] += s.d[2] * v; const r = Math.hypot(s.c[0], s.c[2]); if (r > WR - 8) { s.c[0] *= (WR - 8) / r; s.c[2] *= (WR - 8) / r; s.w = this.spot(4, 30, s.L, 0); } this.sea.keep(s.c, s.L + .5); s.ph += dt;
    const go = f => { const a = s.c[0] - f.p[0], b = s.c[1] - f.p[1], c = s.c[2] - f.p[2], m = len3(a, b, c), R = s.r + (f.kind === 'me' ? f.dash > 0 ? 3.4 : 1.4 : 3.2) + f.len * .6; if (m < R && (s.f > 0 || s.rest <= 0)) { if (s.f <= 0 && f.kind === 'me') this.emit('scatter', { s }); if (s.f <= 0) { s.f = 1.3; s.rest = 4; } s.d = [a / m, b / m * .5, c / m]; s.e = f; } }; if (this.p.alive) go(this.p); for (const f of this.fish) if (f.alive && f.kind === 'hunt' && f.len > s.L * 1.6) go(f); if (this.bs && this.bs.alive) go(this.bs);
  }
  prey(f, dt) {
    const s = f.s, a = s.ph * (s.f > 0 ? .9 : .35) + f.id, big = s.sp === 'iwashi', w = big ? s.ph * .8 : 0, cw = Math.cos(w), sw = Math.sin(w), R = s.r * (s.f > 0 ? 1.55 : 1), ox = f.o[0] * cw - f.o[2] * sw, oz = f.o[0] * sw + f.o[2] * cw; let x = s.c[0] + ox * R + Math.sin(a) * .3 - f.p[0], y = s.c[1] + f.o[1] * R + Math.sin(a * 1.3) * .2 - f.p[1], z = s.c[2] + oz * R + Math.cos(a * .9) * .3 - f.p[2]; const l = len3(x, y, z); let v = f.cr * (.5 + Math.min(1.4, l * .5)), rate = 3.2; if (l < s.r * 1.2) { x += s.d[0] * 2 + (big ? -oz * 1.6 : 0); y += s.d[1]; z += s.d[2] * 2 + (big ? ox * 1.6 : 0); }
    const e = s.f > 0 && s.e; f.fear = 0; if (e && e.alive) { const a = f.p[0] - e.p[0] - e.d[0] * e.len * .4, b = f.p[1] - e.p[1], c = f.p[2] - e.p[2] - e.d[2] * e.len * .4, m = len3(a, b, c); if (m < 4.5 + e.len) { const q = Math.sin(f.id * 2.4) > 0 ? 1 : -1, k = 5 / (m + .6); x = x * .25 + a * k - c * q * .9 * k; y = y * .25 + b * k + Math.cos(f.id) * k; z = z * .25 + c * k + a * q * .9 * k; v = f.bu * (this.aim === f ? .42 : .62); rate = 5; f.fear = 1; } }
    f.turn(x, y, z, rate, dt); f.go(v, dt, f.fear ? 9 : 2.5); this.sea.keep(f.p, f.len * .3); f.rim += ((this.can(f) ? 1 : 0) - f.rim) * Math.min(1, dt * 3);
  }
  back(f) { f.alive = 1; f.suck = 0; if (f.s) { const s = f.s; if (len3(s.c[0] - this.p.p[0], s.c[1] - this.p.p[1], s.c[2] - this.p.p[2]) < 20) { f.t = 1.5; f.alive = 0; return; } f.p = s.c.map((v, i) => v + f.o[i] * s.r); } else { f.p = this.spot(24, 54, f.len, 28); f.st = 'swim'; f.cool = 4; f.w = this.spot(10, 50, f.len); } }
  /* ---- 捕食者 ---- */
  mouth(f) { const a = f.len * .44; return [f.p[0] + f.d[0] * a, f.p[1] + f.d[1] * a, f.p[2] + f.d[2] * a]; }
  tail(f) { const a = f.len * .2; return [f.p[0] - f.d[0] * a, f.p[1] - f.d[1] * a, f.p[2] - f.d[2] * a]; }
  hunt(f, dt) {
    const p = this.p, x = p.p[0] - f.p[0], y = p.p[1] - f.p[1], z = p.p[2] - f.p[2], l = len3(x, y, z), c = (x * f.d[0] + y * f.d[1] + z * f.d[2]) / (l + .01), mine = this.can(f); f.cool -= dt; f.t += dt; f.rim += ((mine ? 1 : f.st === 'chase' || f.st === 'lunge' ? -1 : 0) - f.rim) * Math.min(1, dt * 4); let jaw = 0;
    if (mine) { f.fear = l < 9 ? 1 : 0; if (f.fear) { f.turn(-x, -y * .5, -z, 3, dt); f.go(f.bu * .72, dt); } else this.roam(f, dt); f.st = 'swim'; }
    else if (f.st === 'chase') { const q = this.sz(f); f.turn(x + p.d[0] * p.v * .25, y + p.d[1] * p.v * .25, z + p.d[2] * p.v * .25, 2.4 - f.len * .12, dt); f.go(lerp(7.5, 8.8, this.k / 4) * (1 + this.g * .08) * q, dt, 2); jaw = .3; this.threat = Math.max(this.threat, 1 - l / 22); if (l < 3 + f.len * .8 && c > .8) { f.st = 'lunge'; f.t = 0; f.nm = 9; this.emit('lunge', { f }); } else if (f.t > 6.5 || l > 24 || p.hide && l > 3) { f.st = 'swim'; f.cool = 3.5 + this.R() * 2.5; f.w = this.spot(10, 50, f.len, 20); this.emit('lost', { f }); } }
    else if (f.st === 'lunge') { jaw = f.t < .62 ? 1 : .2; if (f.t < .3) f.turn(x, y, z, 5, dt); f.go(f.bu * 1.5, dt, 9); this.threat = 1; const m = this.mouth(f), d = len3(m[0] - p.p[0], m[1] - p.p[1], m[2] - p.p[2]); f.nm = Math.min(f.nm, d); if (d < f.len * .1 + p.len * .42 && this.hurt(DMG[this.k] * (f.len > 2.8 ? 1.15 : 1), f)) { f.st = 'rest'; f.t = 0; } else if (f.t > .75) { if (f.nm < 1.5 + f.len * .25 && p.inv <= 0) this.dodge(f); f.st = 'rest'; f.t = 0; } }
    else if (f.st === 'rest') { this.roam(f, dt, .6); if (f.t > 2.4) { f.st = 'swim'; f.cool = 2.2 + this.R() * 2.4; } }
    else { this.roam(f, dt); const see = 18 + this.k + (p.dash > 0 ? 4 : 0); if (this.t > 5 && f.cool <= 0 && l < see && c > .1 && !p.hide && this.fish.filter(q => q !== f && q.alive && q.st === 'chase').length < (this.k > 1 && this.g > .45 ? 2 : 1) && !(this.bs && this.bs.alive) && p.inv <= 0) { f.st = 'chase'; f.t = 0; this.emit('spot', { f }); } }
    f.jaw += (jaw - f.jaw) * Math.min(1, dt * 12);
  }
  sz(f) { return f.len > 2.5 ? 1 : 1.06; }
  roam(f, dt, k = 1) { const w = f.w, x = w[0] - f.p[0], y = w[1] - f.p[1], z = w[2] - f.p[2]; if (len3(x, y, z) < f.len + 3) f.w = this.spot(8, 50, f.len, 0); f.turn(x, y, z, 1.1, dt); f.go(f.cr * k, dt, 1.5); if (this.sea.keep(f.p, f.len * .16)) f.w = this.spot(8, 50, f.len, 0); }
  dodge(f) { const pt = 150 * (this.k + 1); this.score += pt; this.near = .55; this.p.sta = Math.min(1, this.p.sta + .5); this.combo++; this.ct = Math.max(this.ct, 3.2); this.maxC = Math.max(this.maxC, this.combo); this.emit('dodge', { f, pt }); }
  /* ---- 海の主 ---- */
  callBoss() { const [sp, L, hp] = this.G.boss, f = this.bs = new Fish(sp, L), p = this.p; f.hp = f.hp0 = hp; f.st = 'enter'; f.t = 0; f.sgn = 1; f.no = 0; const a = p.yaw + .25; f.p = [p.p[0] + Math.sin(a) * 26, p.p[1] + 2, p.p[2] - Math.cos(a) * 26]; const r = Math.hypot(f.p[0], f.p[2]); if (r > WR - 6) { const b = Math.atan2(-p.p[0], p.p[2]); f.p = [p.p[0] + Math.sin(b) * 26, p.p[1] + 2, p.p[2] - Math.cos(b) * 26]; } this.sea.keep(f.p, 1); f.d = [0, 0, 0]; const x = p.p[0] - f.p[0], z = p.p[2] - f.p[2], l = Math.hypot(x, z); f.d = [x / l, 0, z / l]; for (const q of this.fish) if (q.kind === 'hunt') { q.st = 'swim'; q.cool = 99; } p.hp = Math.min(100, p.hp + 35); p.inv = Math.max(p.inv, 2.6); this.emit('boss', { f }); }
  boss(f, dt) {
    const p = this.p, x = p.p[0] - f.p[0], y = p.p[1] - f.p[1], z = p.p[2] - f.p[2], l = len3(x, y, z), rage = f.hp <= f.hp0 / 2; f.t += dt; f.no = Math.max(0, f.no - dt); let jaw = 0;
    if (f.st === 'enter') { f.turn(x, y, z, 2, dt); f.go(l > 10 ? 7 : 2, dt); jaw = f.t > 1 && f.t < 2 ? 1 : 0; if (f.t > 2.4) { f.st = 'circle'; f.t = 0; } }
    else if (f.st === 'circle') { const R = 11 + f.len * .4, k = (l - R) * .22, s = f.sgn; f.turn(x / l * k - z / l * s, y / l * .6, z / l * k + x / l * s, 2.2, dt); f.go(7.5, dt, 2); this.threat = .35; if (f.t > (rage ? 1.7 : 2.6)) { f.st = 'tele'; f.t = 0; f.n = rage ? 2 : 1; this.emit('tele', { f }); } }
    else if (f.st === 'tele') { f.turn(x, y, z, 5.5, dt); f.go(1.2, dt, 5); jaw = ss(.2, .6, f.t); this.threat = .8; if (f.t > (f.again ? .42 : rage ? .62 : .8)) { f.st = 'charge'; f.t = 0; f.nm = 9; f.again = 0; const q = l / f.bu * .55; f.a = [x + p.d[0] * p.v * q, y + p.d[1] * p.v * q, z + p.d[2] * p.v * q]; this.emit('charge', { f }); } }
    else if (f.st === 'charge') { const e = .9 + .05 * f.len; if (f.t < .22) f.turn(...f.a, 9, dt); f.go(f.bu, dt, 8); jaw = 1; this.threat = 1; const m = this.mouth(f), d = len3(m[0] - p.p[0], m[1] - p.p[1], m[2] - p.p[2]); f.nm = Math.min(f.nm, d); if (d < f.len * .09 + p.len * .42) this.hurt(DMG[this.k], f); const hit = this.sea.rock.some(o => o[3] > 2 && len3(f.p[0] - o[0], f.p[1] - o[1], f.p[2] - o[2]) < o[3] + f.len * .1); if (f.t > e || hit && f.t > .25) { if (f.nm < 2.6 && p.inv <= 0) this.dodge(f); if (--f.n > 0) { f.st = 'tele'; f.t = 0; f.again = 1; } else { f.st = 'tired'; f.t = 0; this.emit(hit ? 'crash' : 'tired', { f }); } } }
    else if (f.st === 'tired') { jaw = .35 + .15 * Math.sin(f.t * 6); f.turn(f.d[0], -.05, f.d[2], 1, dt); f.go(1.1, dt, 2.5); if (f.t > (rage ? 3.4 : 4)) { f.st = 'circle'; f.t = 0; f.sgn *= -1; } }
    else if (f.st === 'flinch') { f.turn(-x, .1, -z, 4, dt); f.go(10, dt, 6); jaw = .6; if (f.t > 1.1) { f.st = 'circle'; f.t = 0; f.sgn *= -1; } }
    const r = Math.hypot(f.p[0], f.p[2]); if (r > WR) { f.p[0] *= WR / r; f.p[2] *= WR / r; } this.sea.keep(f.p, f.len * .1); f.jaw += (jaw - f.jaw) * Math.min(1, dt * 11); f.rim += ((f.st === 'tired' ? 1.6 : f.st === 'tele' || f.st === 'charge' ? -1 : 0) - f.rim) * Math.min(1, dt * 7);
    /* かみつき: 疲れている間はどこでも、ふだんは後ろ半分だけ */
    if (f.no <= 0 && f.st !== 'enter' && f.st !== 'flinch') { const m = this.mouth(p); let d = 9, at = 0; for (const q of [-.42, -.28, -.14, 0, .14, .28, .4]) { const e = len3(m[0] - f.p[0] - f.d[0] * f.len * q, m[1] - f.p[1] - f.d[1] * f.len * q, m[2] - f.p[2] - f.d[2] * f.len * q); if (e < d) { d = e; at = q; } } if (d < p.len * .34 + f.len * .1 && (f.st === 'tired' || f.st === 'circle' && at < 0 && p.dash > 0)) { f.hp--; f.no = 1; p.bite = .2; p.jaw = 1; this.combo++; this.ct = 5; this.maxC = Math.max(this.maxC, this.combo); const pt = 300 * (this.k + 1); this.score += pt; p.hp = Math.min(100, p.hp + 9); p.sta = Math.min(1, p.sta + .4); this.emit('bite', { f, pt, at: m }); if (f.hp <= 0) this.clear(f); else { f.st = 'flinch'; f.t = 0; } } }
  }
  /* 評価: 速さ・無傷・れんぞく を 1〜3 点ずつ */
  rank() { const par = 80 + this.k * 12, a = this.t <= par ? 3 : this.t <= par * 1.5 ? 2 : 1, b = this.hits === 0 ? 3 : this.hits < 3 ? 2 : 1, c = this.mc >= 60 ? 3 : this.mc >= 30 ? 2 : 1, n = a + b + c; return { r: n > 8 ? 'S' : n > 6 ? 'A' : n > 4 ? 'B' : 'C', a, b, c, par }; }
  clear(f) { f.alive = 0; f.t = 0; const par = 75 + this.k * 10, tb = Math.max(0, Math.round((par * 2 - this.t) * 10)) * (this.k + 1), pt = 1500 * (this.k + 1); this.score += pt + tb; this.over = 'clear'; this.emit('clear', { f, pt, tb }); }
}
if (typeof module !== 'undefined') module.exports = { Game, STAGE, SP, Sea, WR, RNG, clamp, lerp, ss, len3, vn };
