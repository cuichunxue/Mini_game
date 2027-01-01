/* 車の物理・ライバル・一般車・勝敗 */
const KMH = 3.6, DT = 1 / 120;
const TYPES = {
  kei: { L: 3.9, W: 1.7, H: 1.5, m: 1, v: [30, 36] }, sedan: { L: 4.8, W: 1.84, H: 1.46, m: 1.5, v: [36, 48] }, suv: { L: 4.8, W: 1.94, H: 1.76, m: 2, v: [33, 43] },
  truck: { L: 15.5, W: 2.5, H: 3.95, m: 14, v: [23, 25.5], big: 1 }, taxi: { L: 4.9, W: 1.88, H: 1.5, m: 1.6, v: [38, 50] }, van: { L: 7.6, W: 2.3, H: 3.2, m: 5, v: [28, 34], big: 1 }, bus: { L: 12.2, W: 2.55, H: 3.2, m: 11, v: [25, 29], big: 1 }, ramp: { L: 11.5, W: 2.6, H: 2.5, m: 12, v: [35, 35], big: 1 }, train: { L: 17.6, W: 2.9, H: 3.5, m: 30, v: [40, 40] }, cop: { L: 4.95, W: 1.94, H: 1.5, m: 1.9, v: [60, 120] }, sports: { L: 4.5, W: 1.9, H: 1.26, m: 1.5, v: [56, 70] }, apex: { L: 4.8, W: 2.0, H: 1.4, m: 1.4, v: [90, 120] },
};
const WALL = [300, 400, 450, 500, 550, 600];
const V0 = 33.4; /* 制限120km/h */
/* 最高速: 素の力 / ブースト / 車の真後ろ (m/s) */
const VM = { d: 6, c: .8 }; /* c: 連続すり抜け1回ごとに伸びる分(30回まで) */

/* 車ごとの個性。最高速は「出力と空気抵抗の釣り合い」、加速は「車重あたりの出力」から求める。
   ps 出力 / kg 車重 / cda 空気抵抗 / bx ブースト時の出力倍率 / tr 低速の食いつき(駆動方式) / mid 中速のトルク / tl ターボ依存 / lag ターボの立ち上がり秒 / sh 変速で力が抜ける秒
   m 実測値: 120→300km/hの秒 / 最高速 / ブースト最高速 / 300→100km/hの制動m / 1車線の移動秒
   hr ハンドルの応答 / hv 横へ動く速さ / bk ブレーキ / roll 車体の傾き / yb アクセルを抜くか制動で尾が出る量 / yt 踏むと尾が出る量 / dm 傷みやすさ / g 段数 / cam ボンネット視点の高さ */
const CARS = [
  { id: 'apex', m: [5.6, 389, 468, 132, .48], n: 'APEX 37', eng: 'V12 自然吸気', dr: 1, drv: 'MR', ps: 640, kg: 1250, cda: .622, bx: 1.744, tr: 1, mid: 1, tl: 0, lag: 0, sh: .04, hr: 7.5, hv: 1, bk: 1, roll: 1, yb: .012, yt: .008, dm: 1, g: 7, cam: 1.13, tx: 'くせがなく、どの速さでも思いどおりに動く。' },
  { id: 'gtr', m: [4.8, 382, 460, 139, .53], n: '35号車', eng: 'V6 ツインターボ', dr: 0.72, drv: '4WD', ps: 720, kg: 1600, cda: .74, bx: 1.744, tr: 1.5, mid: 1.04, tl: .22, lag: .35, sh: .03, hr: 6.1, hv: .95, bk: .93, roll: 1.25, yb: 0, yt: 0, dm: .74, g: 6, cam: 1.24, tx: '4輪で路面をつかみ、減速後の立ち上がりが最速。重くて丈夫。' },
  { id: 'p911', m: [5.6, 372, 458, 110, .44], n: '11号車', eng: '水平対向6気筒 自然吸気', dr: 1.18, drv: 'RR', ps: 560, kg: 1180, cda: .62, bx: 1.86, tr: 1.2, mid: .98, tl: 0, lag: 0, sh: .03, hr: 9.2, hv: 1.1, bk: 1.28, roll: .8, yb: .075, yt: 0, dm: 1.12, g: 7, cam: 1.16, tx: 'いちばん軽く、よく曲がり、よく止まる。曲げながらアクセルを抜くと尾が流れる。' },
  { id: 'm4', m: [5.9, 390, 470, 127, .48], n: '82号車', eng: '直列6気筒 ツインターボ', dr: 1.1, drv: 'FR', ps: 680, kg: 1470, cda: .655, bx: 1.744, tr: .92, mid: 1.2, tl: .15, lag: .25, sh: .05, hr: 7.1, hv: 1.02, bk: 1.05, roll: 1.1, yb: .01, yt: .035, dm: .9, g: 8, cam: 1.22, tx: '200km/hからの伸びが強い。踏み込むと尾がわずかに流れる。' },
  { id: 'supra', m: [6.4, 405, 487, 136, .5], n: '90号車', eng: '直列6気筒 大型シングルターボ', dr: 1.15, drv: 'FR', ps: 800, kg: 1420, cda: .69, bx: 1.744, tr: .8, mid: 1.02, tl: .5, lag: 1, sh: .16, hr: 6.8, hv: 1, bk: .96, roll: 1.15, yb: .01, yt: .055, dm: .95, g: 6, cam: 1.19, tx: '最高速はいちばん。ターボが効くまで一呼吸おくれるので、アクセルを抜かずに走る。' },
];
for (const c of CARS) { c.vn = Math.cbrt(c.ps * 735.5 * 2 / (1.2 * c.cda)); c.vb = c.vn * Math.cbrt(c.bx); c.A = (c.ps / c.kg / (640 / 1250)) ** .6; c.gr = Array.from({ length: c.g + 1 }, (_, i) => i ? 90 * (560 / 90) ** (((i - 1) / (c.g - 1)) ** .92) : 0); }

/* 勝ち抜き戦の相手。q 最後の直線の速さ / v 道中の速さ / sg 抜き返しに来るまでの秒 / gp 交通の間隔 / ct 割り込みの間隔 / blk 前をふさぐ / day 時間帯 / k 星2の最高速 / c 星3の連続すり抜け */
const RIV = [
  { n: 'ハヤテ', t: '駆け出しの走り屋', car: 2, col: ['#1f6fd0', '#f2f6ff'], q: .85, v: .92, sg: 7, gp: 1.22, pk: .7, ct: 1.5, day: [0, .3], k: 500, c: 14, foe: 'おさきに。ついて来られる？', on: '速いね。でも、まだまだ。', win: '負けた……。この先はもっと速い人がいるよ。', lose: 'ほらね。もう一回やる？' },
  { n: 'ミラ', t: '霧の峠の女王', car: 3, col: ['#7a2fb0', '#ffd6f4'], q: .93, v: .97, sg: 5.5, gp: 1.08, pk: .85, ct: 1.2, day: [.1, .55], k: 525, c: 20, foe: 'ハヤテを抜いた人ね。見せてもらう。', on: 'いい抜き方。返すわよ。', win: '完敗。気持ちのいい走りだった。', lose: '惜しかった。次は分からないわね。' },
  { n: 'ガルド', t: '前をゆずらない男', car: 1, col: ['#3a3f46', '#ff8a1f'], q: 1, v: 1, sg: 5, gp: 1, pk: .95, ct: 1, blk: 1, day: [.3, .85], k: 545, c: 28, foe: '俺の前は走らせん。', on: '横から来たか。', win: 'この俺を、抜き切るとはな。', lose: '壁は越えられなかったな。' },
  { n: 'シオン', t: '直線の魔術師', car: 4, col: ['#e8eef4', '#19b7c9'], q: 1.07, v: 1.03, sg: 3.8, gp: .96, pk: 1, ct: .9, day: [.55, 1], k: 565, c: 34, foe: '一瞬で終わらせるよ。', on: 'その差、3秒で消える。', win: '計算が、狂った。', lose: '予定どおり。' },
  { n: 'クロガネ', t: 'アウトバーンの王', car: 0, col: ['#08080c', '#d0101c'], q: 1.2, v: 1.07, sg: 3.2, gp: .9, pk: 1.05, ct: .8, blk: 1, day: [.82, 1], k: 580, c: 40, foe: 'ここまで来たか。王座を取ってみろ。', on: '面白い。本気で行く。', win: '今夜から、おまえが王だ。', lose: '王座は、まだ遠い。' },

  /* ---- ニューヨークの5人 */
  { co: 1, n: 'ジェイ', t: '夜を運ぶ配達人', car: 3, col: ['#128a3e', '#f4fff6'], q: .9, v: .95, sg: 6, gp: 1.08, pk: .75, ct: 1.2, cop: 2, day: [0, .55], k: 490, c: 16, foe: 'この街は、止まったら負けだ。', on: 'やるね。でも近道は知らないだろ。', win: '参った。橋の向こうまで届けてくれ。', lose: '配達完了。次は急ぎなよ。' },
  { co: 1, n: 'ルナ', t: '橋の上の流れ星', car: 2, col: ['#e9e4ff', '#8a5bff'], q: .97, v: 1, sg: 5, gp: 1, pk: .85, ct: 1.1, cop: 2, day: [.15, .7], k: 515, c: 22, foe: '橋の灯りが消えるまでに、捕まえて。', on: 'まぶしい走り。気に入った。', win: '流れ星は、そっちだったね。', lose: 'おやすみ。いい夢を。' },
  { co: 1, n: 'レイ', t: '渋滞の支配者', car: 1, col: ['#20252c', '#3fe07a'], q: 1.03, v: 1.02, sg: 4.6, gp: .93, pk: .95, ct: .9, blk: 1, cop: 3, day: [.35, .85], k: 535, c: 30, foe: 'すき間は全部、俺のものだ。', on: 'どこから抜いた。', win: '道を、あけるしかないな。', lose: '渋滞にはまったな。' },
  { co: 1, n: 'ノヴァ', t: '摩天楼の稲妻', car: 4, col: ['#0a3ad0', '#ffe14a'], q: 1.1, v: 1.05, sg: 3.6, gp: .9, pk: 1, ct: .85, cop: 3, day: [.6, 1], k: 555, c: 36, foe: '光ったら、もう遅い。', on: '雷より速いって？', win: '負けたのに、しびれてる。', lose: 'ほら、見えなかった。' },
  { co: 1, n: 'ゼロ', t: '眠らない街の王', car: 0, col: ['#050507', '#ff2f92'], q: 1.2, v: 1.07, sg: 3, gp: .86, pk: 1.05, ct: .75, blk: 1, cop: 3, day: [.85, 1], k: 570, c: 42, foe: 'この街の夜は、私のものだ。', on: 'そうだ。全力で来い。', win: '夜が明ける。王冠は、きみに。', lose: '街は、まだ私を選んでいる。' },
];

/* PACK 車列の濃さ / RG 車列の後の間 / HD 1回の接触の重さ */
const PACK = .7, RG = 105, HD = .7;
class Race {
  constructor(seed, car = 0, rv = 2) { this.K = CARS[car]; this.R = RIV[rv]; this.seed = seed; this.co = this.R.co | 0; this.tr = new Track(seed, this.co); this.st = this.tr.st; this.reset(); }
  reset() {
    const t = this.tr; this.r = RNG(this.seed * 31 + 5); this.t = 0; this.tick = 0; this.ev = []; this.started = 0;
    this.p = { s: 40, x: t.laneX(0), v: V0, vx: 0, a: 0, st: 0, roll: 0, rv: 0, pitch: 0, pv: 0, yaw: 0, yo: 0, yv: 0, h: 0, hv: 0, slip: 0, brake: 0, bo: .45, on: 0, draft: 0, gear: 2, rpm: .4, sp: .6, cut: 0, yk: 0, dd: 0, dl: 0, dT: 0, dq: 0, sl: 0, hp: 100, down: 0, inv: 0, tb: 0, gt: 0, ki: 0, wall: 0, wob: 0, zn: 0, L: 4.8, W: 2.0, me: true };
    this.cars = []; this.front = 130; this.over = null; this.ch = 0; this.near = 0; this.hits = 0; this.crash = 0; this.top = 0; this.topS = 0; this.wl = 0; this.combo = this.comboT = this.maxC = 0; this.ye = this.yeT = 0; this.lead = 0; this.passed = 0; this.slot = 0; this.gap = 0; this.sc = 1500; this.sn = 0; this.ct = 5; this.ti = 0; this.traps = []; this.dash = 0; this.zt = 10; this.zones = 0; this.op = 0; this.drs = 0; this.drB = 0; this.rs = 1500; this.rn = 0; this.jmp = this.jmB = this.outs = 0; this.cop = null; this.cq = this.co ? [2900, 6000, 10000, 12600].slice(0, this.R.cop + 1) : []; this.p.air = this.p.y = this.p.vy = 0;
    const e = this.e = this.mk('apex', -400, 0, 70); e.foe = 1; e.on = 0; e.bo = 1; while (this.front < 1200) this.spawn();
  }
  emit(k, o) { this.ev.push({ k, ...o }); }
  mk(type, s, lane, v) { const T = TYPES[type], c = { type, big: T.big, L: T.L, W: T.W, H: T.H, m: T.m, s, x: this.tr.laneX(lane), lane, to: lane, v, v0: v, a: 0, vx: 0, lt: 1 + this.r() * 3, bl: 0, brake: 0, yaw: 0, yv: 0, col: 0, sd: this.r(), spun: 0, inv: 0, slow: 0 }; this.cars.push(c); return c; }
  /* 車の流れ: 右端はトラック、左へ行くほど速い。先へ行くほど混む */
  spawn() {
    if (this.co) return this.spawnNY();
    const r = this.r, s = this.front, k = this.tr.sec(s).k, n = this.slot++, gp = s < 1200 ? 125 : s < 3200 ? 116 : k === 'wald' ? 106 : k === 'wind' ? 98 : k === 'tunnel' ? 108 : k === 'tal' ? 104 : 94; this.front += gp * this.R.gp * (.5 + r()) * (n < 3 ? 1.2 : 1);
    if (s > this.tr.len - 250) return; if (s > this.sc && s < this.tr.len - 700) return this.canyon(s); const q = r(), type = q < .3 ? 'truck' : q < .46 ? 'kei' : q < .74 ? 'sedan' : q < .91 ? 'suv' : 'sports', z = r();
    let lane = type === 'truck' ? (z < .82 ? 2 : 1) : type === 'kei' ? (z < .5 ? 2 : 1) : type === 'sports' ? 0 : z < .22 ? 2 : z < .68 ? 1 : 0; const T = TYPES[type], v = lerp(T.v[0], T.v[1], r()) + (lane === 0 && type !== 'sports' ? 9 : lane === 1 && type !== 'truck' ? 3 : 0);
    for (let i = 0; i < 3; i++) { const l = (lane + i) % 3; if (!l && (type === 'truck' || s < 800)) continue; if (!this.cars.some(c => Math.abs(c.s - s) < (c.L + T.L) / 2 + 10 && (c.lane === l || c.to === l)) && !this.full(s, T.L, l, null)) { this.mk(type, s, l, v).col = Math.floor(r() * 8); this.mate(s, l, v, T.L); break; } }
  }
  /* ニューヨーク: 黄色いタクシー、バス、箱形トラック。ときどき、荷台を下げた運搬車がジャンプ台になる */
  spawnNY() {
    const r = this.r, s = this.front, k = this.tr.sec(s).k, n = this.slot++, L = this.tr.len, gp = s < 1200 ? 120 : k === 'ufer' ? 106 : k === 'hbr' ? 100 : k === 'mid' ? 92 : k === 'tunnel' ? 102 : k === 'brick' ? 92 : 88; this.front += gp * this.R.gp * (.5 + r()) * (n < 3 ? 1.2 : 1);
    if (s > L - 250) return; if (s > this.rs && s < L - 900) return this.ramp(s); if (s > this.sc + 900 && s < L - 900) { this.sc -= 400; return this.canyon(s); }
    const q = r(), type = q < .34 ? 'taxi' : q < .5 ? 'sedan' : q < .64 ? 'suv' : q < .76 ? 'van' : q < .86 ? 'bus' : q < .93 ? 'truck' : 'sports', T = TYPES[type], z = r(), lane = T.big ? (z < .8 ? 2 : 1) : type === 'sports' ? 0 : z < .24 ? 2 : z < .66 ? 1 : 0, v = lerp(T.v[0], T.v[1], r()) + (T.big ? 0 : lane === 0 ? 8 : lane === 1 ? 3 : 0);
    for (let i = 0; i < 3; i++) { const l = (lane + i) % 3; if (!l && (T.big || s < 800)) continue; if (!this.cars.some(c => Math.abs(c.s - s) < (c.L + T.L) / 2 + 10 && (c.lane === l || c.to === l)) && !this.full(s, T.L, l, null)) { this.mk(type, s, l, v).col = Math.floor(r() * 8); this.mate(s, l, v, T.L); break; } }
  }
  /* ジャンプ台: 前後に車を置かず、必ずよく見えるようにする。3回に1回は両わきをトラックが走る */
  ramp(s) { const r = this.r, n = this.rn++, side = n % 3 === 2, l = n % 3 === 0 || side ? 1 : r() < .5 ? 0 : 2, c = this.mk('ramp', s + 130, l, 35); c.lock = 1; if (side) for (const q of [0, 2]) { const t = this.mk('truck', s + 190, q, 35); t.lock = 1; t.col = Math.floor(r() * 8); } else ['taxi', 'bus', 'taxi'].forEach((k, i) => { const t = this.mk(k, s + 162 + i * 19, l, 35); t.lock = t.said = 1; t.col = Math.floor(r() * 8); }); this.front = s + 430; this.rs = s + 1750 + r() * 650; }
  /* パトカー: 後ろから並びかけ、体当たりしてくる。加速か減速か車線変更でかわす。前の車に突っ込ませれば脱落 */
  patrol(dt) {
    const p = this.p, tr = this.tr; let c = this.cop;
    if (!c) { if (this.cq.length && p.s > this.cq[0] && !this.over && !p.down && !p.air && tr.sec(p.s).k !== 'tunnel') { this.cq.shift(); c = this.cop = this.mk('cop', p.s - 105, 1, p.v + 20); c.foe = c.cop = c.on = 1; c.st = 0; c.n = 0; c.ct = 0; c.al = 0; c.sdx = 1; this.emit('cop', {}); } return; }
    const d = c.s - p.s, l = this.laneOf(p.x), fast = 127; c.ct += dt; c.al += dt; c.lane = this.laneOf(c.x);
    if (c.out) { c.a = c.v > 24 ? -30 : 0; c.brake = 1; if (d < -190 || d > 600) this.drop(c); return; }
    if (this.over || p.down) { c.a = c.v > 50 ? -14 : 0; if (d < -190) this.drop(c); return; }
    /* 前をふさぐ車 */ let o = null, g = 1e9; for (const q of this.cars) if (q !== c && Math.abs(q.x - c.x) < (q.W + c.W) / 2 + .1 && q.s > c.s) { const e = q.s - c.s - (q.L + c.L) / 2; if (e < g) { g = e; o = q; } }
    if (o && !o.foe && c.st && g < Math.max(0, c.v - o.v) * .11 + .6) { c.out = 1; c.spun = 3; c.yv = (c.x > p.x ? 1 : -1) * 5; c.vx = (c.x > p.x ? 1 : -1) * 2; c.v = Math.min(c.v, o.v + 6); o.v += 6; c.brake = 1; this.outs++; this.charge(.3); this.emit('copout', { s: c.s, x: c.x, hit: 1 }); return; }
    if (c.leave || c.n >= 3 || d < -230 || c.al > 24) { if (!c.leave) { c.leave = 1; this.outs++; this.charge(.2); this.emit('copout', { far: d < -60 }); } c.a = -11; c.brake = 1; c.to = c.lane; if (d < -190) this.drop(c); return; }
    const free = m => m >= 0 && m < 4 && Math.abs(m - l) === 1; let vt;
    if (c.st === 0) { const m = [c.lane, l + 1, l - 1].find(m => free(m) && !this.cars.some(q => q !== c && !q.foe && Math.abs(q.x - tr.laneX(m)) < 2.3 && q.s > p.s - 20 && q.s < p.s + 70)) ?? (l < 2 ? l + 1 : l - 1); if (d < -14 || Math.abs(c.to - l) !== 1) c.to = d < -14 && g < 90 && o && !o.foe ? this.pick(c, 260) : m; vt = p.v + clamp((1 - d) * 1.3, -22, 34); if (Math.abs(d) < 5 && Math.abs(c.x - tr.laneX(c.to)) < 1.2 && Math.abs(c.x - p.x) < 5.2) { c.st = 1; c.ct = 0; c.sdx = Math.sign(p.x - c.x) || 1; this.emit('copside', { side: -c.sdx }); } }
    else if (c.st === 1) { vt = p.v + (1 - d) * 2; if (Math.abs(d) > 12 || Math.abs(c.x - p.x) > 6.5) { c.st = 0; c.ct = 0; this.dodge(c); } else if (c.ct > .85) { c.st = 2; c.ct = 0; c.h0 = this.hits; c.to = clamp(l, 0, 2); c.tx = p.x; } }
    else if (c.st === 2) { vt = p.v * .99; if (c.ct > .7) { c.st = 3; c.ct = 0; if (this.hits > c.h0) c.n++; else this.dodge(c); } }
    else { vt = p.v - 9; c.to = clamp(c.lane, 0, 2); if (c.ct > 1.5) { c.st = 0; c.ct = 0; } }
    if (o && !o.foe && c.st === 0) vt = Math.min(vt, o.v + Math.sqrt(Math.max(0, g - 4) * 30)); vt = Math.min(vt, fast); c.a = clamp((vt - c.v) * 2.2, -26, 22); c.brake = c.a < -5 ? 1 : 0;
  }
  dodge(c) { c.n++; this.combo = Math.min(99, this.combo + 2); this.maxC = Math.max(this.maxC, this.combo); this.comboT = 3.5; this.charge(.16); this.emit('copmiss', { combo: this.combo }); }
  drop(c) { this.cars = this.cars.filter(q => q !== c); this.cop = null; }
  /* 車列: 同じ車線に2〜4台が連なる。時々その横にも1台。開いた車線は必ず1本残り、しばらく続く */
  mate(s, l, v, L) {
    const r = this.r; if (s < 1000) return; const w = PACK * this.R.pk, put = (T, type, a, m) => { if (a > this.tr.len - 250 || this.cars.some(c => Math.abs(c.s - a) < (c.L + T.L) / 2 + 9 && (c.lane === m || c.to === m)) || this.cars.some(c => c.lock && Math.abs(c.s - a) < 280) || this.full(a, T.L, m, null)) return 0; const c = this.mk(type, a, m, v); c.col = Math.floor(r() * 8); c.cv = 1; return 1; };
    let n = 0, a = s + L / 2; while (n < 3 && r() < w) { const q = r(), type = this.co ? l === 2 ? q < .35 ? 'bus' : q < .7 ? 'van' : 'taxi' : q < .6 ? 'taxi' : q < .85 ? 'suv' : 'sedan' : l === 2 ? q < .5 ? 'truck' : q < .75 ? 'kei' : 'suv' : q < .5 ? 'sedan' : q < .8 ? 'suv' : 'sports', T = TYPES[type]; a += 11 + r() * 9 + T.L / 2; if (!put(T, type, a, l)) break; a += T.L / 2; n++; }
    if (r() < .2 * w) { if (this.op === l || r() < .3) this.op = l === 1 ? r() < .5 ? 0 : 2 : 1; const m = 3 - l - this.op, type = m === 2 ? this.co ? 'bus' : 'truck' : 'suv'; if (m !== l) put(TYPES[type], type, s + 4, m); }
    if (n) this.cars.find(c => c.s === s).cv = 1; this.front = Math.max(this.front, a + RG);
  }
  /* トラックの谷間: 左右に並んだトラックの間を走り抜ける見せ場。真ん中は必ず通れる */
  canyon(s) { const n = 2 + Math.min(2, this.sn++); for (let i = 0; i < n; i++) for (const l of [0, 2]) { const c = this.mk('truck', s + 60 + i * 25, l, 35); c.lock = 1; c.col = Math.floor(this.r() * 8); } this.cz = s + 60; this.front = s + 60 + n * 25 + 260; this.sc = s + 2500 + this.r() * 700; }
  /* 割り込み: 迫ったところで、隣の車が合図を出して前へ入ってくる。逃げ道がある時だけ */
  cutin(dt) { const p = this.p, k0 = this.cars.find(c => c.lock && !c.said && c.s > p.s && c.s - p.s < (p.v - c.v) * 4); if (k0 && p.v > 50) { for (const c of this.cars) if (c.lock && c.s - k0.s < 120) c.said = 1; this.emit(k0.type === 'ramp' ? 'ramp' : 'canyon', {}); } if ((this.ct -= dt) > 0 || p.s < 1100 || p.down || this.over || p.v < 62) return; const l = this.laneOf(p.x); for (const c of this.cars) { if (c.foe || c.lock || c.to !== c.lane || c.want != null || c.yl || c.spun > 0 || Math.abs(c.lane - l) !== 1 || c.big && !l) continue; const d = c.s - p.s - (c.L + p.L) / 2, t = d / Math.max(1, p.v - c.v); if (t < 2.3 || t > 3.1 || this.full(c.s, c.L, l, c, 30)) continue; if (this.cars.some(o => o !== c && !o.foe && (o.lane === l || o.to === l) && Math.abs(o.s - c.s) < (o.L + c.L) / 2 + 7) || this.cars.some(o => o.lock && Math.abs(o.s - c.s) < 260)) continue; c.want = l; c.wt = .45; c.bl = l - c.lane; c.cut = 1; this.ct = (lerp(8, 5, clamp(p.s / 12000, 0, 1)) + this.r() * 3) * this.R.ct; this.emit('cut', { side: Math.sign(c.x - p.x) }); return; } }
  /* 3車線が横一列にふさがるかどうか */
  full(s, L, lane, self, span = 45) { let m = 1 << lane; for (const c of this.cars) if (c !== self && !c.foe && Math.abs(c.s - s) < (c.L + L) / 2 + span) m |= 1 << c.lane | 1 << c.to; return m === 7; }
  laneOf(x) { return clamp(Math.floor((x + this.tr.W / 2) / this.st.lw), 0, 2); }
  leader(c, lane) { let b = null, g = 1e9; for (const o of this.cars) if (o !== c && !o.foe && (o.lane === lane || o.to === lane) && o.s > c.s) { const d = o.s - c.s - (o.L + c.L) / 2; if (d < g) { g = d; b = o; } } return [b, g]; }
  clear(c, l) {
    if (this.full(c.s, c.L, l, c, c.yl2 ? 6 : 30)) return false; for (const o of this.cars) if (o !== c && !o.foe && (o.lane === l || o.to === l)) { const d = o.s - c.s, g = Math.abs(d) - (o.L + c.L) / 2, cl = d > 0 ? c.v - o.v : o.v - c.v; if (g < 6 + Math.max(0, cl) * 1.3) return false; }
    for (const q of [this.p, this.e]) { const d = c.s - q.s; if (q.foe && !q.on) continue; if (Math.abs(q.x - this.tr.laneX(l)) < 2.6 && d > -12 && d < 14 + Math.max(0, q.v - c.v) * (c.wt !== undefined && c.yl ? 1 : 3)) return false; } return true; }
  /* 一般車: 車間を保って走る。パッシングされると右へよける */
  ai(dt) {
    const p = this.p, e = this.e, tr = this.tr; this.cars = this.cars.filter(c => c.foe || c.s > p.s - 200 && c.s < p.s + 1900);
    for (const c of this.cars) {
      if (c.foe) continue; if (c.lock) { c.a = (35 - c.v) * .5; c.brake = 0; continue; } const d = c.s - p.s, de = c.s - e.s, me = this.yeT > 0 && d > 0 && d < 420 && Math.abs(c.x - p.x) < 2.2, fo = e.on && de > 8 && de < 230 && e.v > 70 && Math.abs(c.x - e.x) < 2;
      let v0 = c.v0; if (c.slow > 0) { c.slow -= dt; v0 *= .6; } /* 谷間へは一般車を入れない: 後ろの車は手前で控え、中や先の車は急いで離れる */ let back = 0; for (const o of this.cars) if (o.lock && Math.abs(o.s - c.s) < 260) { if (o.s > c.s + 20) back = 1; else { back = 0; v0 = Math.max(v0, 50); c.slow = 0; break; } } if (back) v0 = Math.min(v0, 29);
      const [ld, g] = this.leader(c, c.to), gg = Math.max(.6, g), dv = ld ? c.v - ld.v : 0, sst = 3 + Math.max(0, c.v * .6 + c.v * dv / 6); c.a = clamp(1.9 * (1 - (c.v / v0) ** 4 - (ld ? (sst / gg) ** 2 : 0)), -8, 2.4); c.brake = c.a < -1 ? 1 : 0; c.lt -= dt;
      if ((me || fo) && !c.yl && c.to === c.lane) { for (const q of c.lane === 0 ? [1] : [1, -1]) { const l = c.lane + q; if (l > 2 || c.big && !l) continue; c.yl2 = me; if (this.clear(c, l)) { c.yl = 1; c.want = l; c.wt = me ? .12 : .25; c.bl = q; c.fast = 1; c.me = me; break; } } }
      if (c.yl && c.s < Math.min(p.s, e.s) - 10) c.yl = 0;
      if (c.to === c.lane && c.want == null && c.lt < 0 && !c.spun && !c.cv) { c.lt = .9 + c.sd; const slow = ld && ld.v < c.v0 - 2 && g < 48; for (const q of slow && !c.big ? [-1] : c.lane < 2 && !c.yl && this.r() < .1 && c.type !== 'sports' ? [1] : []) { const l = c.lane + q; if (l < 0 || c.big && !l) continue; if (this.clear(c, l)) { c.want = l; c.wt = 1; c.bl = q; break; } } }
      if (c.want != null) { c.wt -= dt; if (c.wt < 0) { if (c.cut || this.clear(c, c.want)) { c.to = c.want; if (c.cut) { c.fast = 1; c.cut = 0; } if (c.me) this.emit('gave', {}); } c.me = 0; c.yl2 = 0; c.want = null; if (c.to === c.lane) c.bl = 0; } }
      if (c.to !== c.lane && Math.abs(c.x - tr.laneX(c.to)) < .15) { c.lane = c.to; c.bl = 0; c.fast = 0; c.lt = 2.5 + c.sd * 4; }
    }
    for (const c of this.cars) if (!c.foe && c.s > p.s && c.s < p.s + 900 && c.slow <= 0 && this.full(c.s, c.L, c.lane, c, 36)) { let b = c; for (const o of this.cars) if (!o.foe && o.slow <= 0 && Math.abs(o.s - c.s) < 60 && o.s < b.s) b = o; if (!b.lock && !this.cars.some(o => o.lock && Math.abs(o.s - c.s) < 130)) b.slow = 2; }
  }
  pick(c, look) { let b = c.to, bs = -1e9; for (let l = 0; l < 3; l++) { let g = look, sd = 0; const X = this.tr.laneX(l); for (const o of this.cars) { if (o === c) continue; if (Math.abs(o.x - X) > (o.W + c.W) / 2 + .35 && !(o.to === l && o.to !== o.lane)) continue; const d = o.s - c.s - (o.L + c.L) / 2; if (d > 0) g = Math.min(g, d + Math.max(0, o.v - 20) * 1.5); else if (d > -(o.L + c.L) - 3) sd = 1; } const q = this.p, dp = q.s - c.s; if (Math.abs(q.x - X) < 2 && dp > -8 && dp < 30) sd = 1; if (c.foe && Math.abs(q.x - X) < 2 && dp <= -8 && dp > -130) g -= 190; const sc = g - Math.abs(X - c.x) * 6 - sd * 400; if (sc > bs) { bs = sc; b = l; } } return b; }
  /* ライバル: 前に出て誘い、抜かれると追い返す。最後の直線では手加減しない */
  foe(dt) {
    const e = this.e, p = this.p, g = this.gap = e.s - p.s, fin = e.s > this.st.fin; let vt = [0, 96, 109, 115, 113, 118, 124][this.ch] || 88, up = 7; vt *= this.R.v;
    if (!fin) { if (g > 30) vt = Math.min(vt, Math.max(p.v * lerp(1.0, .7, clamp((g - 30) / 240, 0, 1)), 48)); else if (g > 10) vt = Math.min(vt, Math.max(p.v - 2.5, 48)); else if (g < -25) { vt = Math.max(vt, p.v + 9 + Math.min(16, -g * .08)); up = 17; } else if (g < 0) { vt += 5; up = 11; } } else { const q = this.R.q; vt = (g > 0 ? 126 : 131) * q; if (g > 110) vt = Math.min(vt, p.v * (.94 + Math.max(0, q - 1) * .5) + 5); if (g < -110) vt += g < -240 ? 11 : 7; up = 10; }
    /* 抜かれて数秒たつと、勢いをつけて抜き返しに来る */ e.bk = g < 0 ? (e.bk || 0) + dt : 0; if (!fin && e.bk > this.R.sg && g > -70) { e.sg = 5; e.bk = -4; this.emit('surge', {}); } if (e.sg > 0) { e.sg -= dt; vt = p.v + 20; up = 18; if (g > 28) e.sg = 0; } vt = Math.min(vt, e.sg > 0 ? 148 : 142 + Math.max(0, this.R.q - 1) * 60); e.bst = vt > 110 || g < 0 && vt > p.v ? 1 : 0;
    e.lt -= dt; if (e.lt < 0) { e.lt = .12; e.to = this.pick(e, 520); /* 前をふさぐ相手 */ if (this.R.blk && g > 11 && g < 55 && !this.over) { const l = this.laneOf(p.x); if (l !== e.to && !this.cars.some(o => o !== e && (o.lane === l || o.to === l) && o.s > e.s - 12 && o.s < e.s + 90)) { e.to = l; e.lt = .7; } } } let o = null, gg = 1e9; for (const q of this.cars) if (q !== e && Math.abs(q.x - e.x) < (q.W + e.W) / 2 + .15 && q.s > e.s) { const d = q.s - e.s - (q.L + e.L) / 2; if (d < gg) { gg = d; o = q; } } if (Math.abs(p.x - e.x) < 2.1 && p.s > e.s && !p.down) { const d = p.s - e.s - 4.8; if (d < gg) { gg = d; o = p; } }
    /* 画面の外まで離れたら、ほかの車に詰まらず追いついてくる */ if (!fin && g < -45 && o !== p) o = null;
    if (o) vt = Math.min(vt, o.v + Math.sqrt(Math.max(0, gg - 4) * 34)); e.a = clamp((vt - e.v) * 2, -22, up); e.brake = e.a < -4 ? 1 : 0; e.lane = this.laneOf(e.x);
    const ld = g < 0 ? 1 : 0; if (ld !== this.lead && Math.abs(g) > 5 && !this.over) { this.lead = ld; this.emit('lead', { on: ld }); if (ld) this.passed++; }
  }
  /* 接近の見張り: このまま進むとぶつかる車と、左右の逃げ道 */
  look() {
    const p = this.p, tr = this.tr, rp = this.co && this.cars.some(c => c.type === 'ramp' && c.s - p.s < 140 && this.onRamp(c)); let b = null; for (const c of this.cars) { if (c.foe && !c.on || c.out || p.air || this.onRamp(c) || rp && c.lock) continue; const d = c.s - p.s - (c.L + p.L) / 2, r = p.v - c.v; if (d < -.5 || d > 260 || r < 4) continue; const w = (c.W + p.W) / 2 + .08, x0 = c.x - p.x, x1 = x0 + c.vx * .4 - p.vx * .18; if (Math.abs(x1) > w || Math.abs(x0) > w && c.vx * x0 >= 0 && p.vx * x0 <= 0) continue; const g = Math.max(0, d), t = g / Math.max(r, 5); if (!b || t < b.t) b = { t, d: g, c, r }; }
    if (b) { const l = this.laneOf(p.x), free = n => { if (n < 0 || n > 3) return false; const X = n === 3 ? tr.W / 2 + 1.7 : tr.laneX(n); for (const c of this.cars) { if (Math.abs(c.x + c.vx * .4 - X) > (c.W + p.W) / 2 + .2) continue; const L = (c.L + p.L) / 2 + 2, q = c.s - p.s, q2 = q - (p.v - c.v) * 1.1; if (Math.min(q, q2) < L && Math.max(q, q2) > -L) return false; } return true; }; b.l = free(l - 1); b.r_ = free(l + 1); } return b; }
  /* 荷台の真後ろから十分な速さで入れば、ぶつからずに飛べる */
  onRamp(c) { const p = this.p; return c.type === 'ramp' && Math.abs(c.x - p.x) < 1.35 && p.v - c.v > 10 && p.s < c.s; }
  flash() { if (this.ye > 0 || this.over || this.p.down) return false; this.ye = 2.2; this.yeT = .9; this.emit('flash', {}); return true; }
  end(why) { if (this.over) return; this.over = why; this.endT = this.t; this.win = why === 'goal' && this.p.s > this.e.s; this.mg = Math.abs(this.e.s - this.p.s) / Math.max(40, this.e.v); this.emit('over', { why, win: this.win }); }
  hurt(d) { d *= this.K.dm * HD; const p = this.p; if (this.over || this.god) return; p.hp = Math.max(0, p.hp - d); }
  charge(q) { const p = this.p; p.bo = Math.min(1, p.bo + q); }
  /* 時間の計測は標識を通ってから */
  clock() { return this.started ? (this.over ? this.endT : this.t) - this.started : 0; }
  /* dt は可変(最大1/120秒)。画面1コマの時間をちょうど割り切って進め、進み方のむらを無くす */
  step(i, dt = DT) {
    const p = this.p, tr = this.tr, at = tr.at(p.s, this.tmp || (this.tmp = {})), e = this.e; this.t += dt; if (this.over) i = { st: 0, br: 0, tk: 0, gas: 0 }; this.ye = Math.max(0, this.ye - dt); this.yeT = Math.max(0, this.yeT - dt); if (i.ye) this.flash();
    if (!this.started && p.s >= FREE) { this.started = this.t; this.emit('free', {}); }
    /* アクセル: 押している間だけ加速。標識の瞬間に踏み込むとスタートダッシュ */ const gas = i.gas === undefined || i.gas || i.tk ? 1 : 0; p.gt = gas && i.gas !== undefined && !p.on ? p.gt + dt : gas ? 9 : 0; if (this.started && !this.dash && this.t - this.started < .4 && !this.over) { if (p.gt > 0 && p.gt < .45) { this.dash = 1; p.v += 12; this.charge(.3); p.tb = 1; this.emit('dash', {}); } else if (p.gt >= .45) this.dash = 2; }
    while (this.ti < this.st.traps.length && this.st.traps[this.ti] < p.s) { if (!this.over) { this.traps.push(Math.floor(p.v * KMH)); this.emit('trap', { n: this.ti, v: Math.floor(p.v * KMH) }); } this.ti++; }
    p.tb = Math.max(0, p.tb - dt); p.ki = Math.max(0, p.ki - dt); while (this.ch < 6 && p.s >= this.st.chap[this.ch].at) { this.ch++; this.emit('chap', { n: this.ch }); if (this.ch > 1 && p.hp < 100 && !this.over) { p.hp = Math.min(100, p.hp + 15); this.emit('heal', {}); } }
    this.ait = (this.ait || 0) + dt; if (this.tick++ % 4 === 0) { const q = this.ait; this.ait = 0; this.ai(q); if (this.started) this.cutin(q); if (e.on) this.foe(q); if (this.co) this.patrol(q); while (this.front < p.s + 1300) this.spawn(); }
    if (this.started && !e.on && this.t > this.started + 2.6) { e.on = 1; e.s = p.s - 100; e.v = p.v + 40; const q = this.laneOf(p.x); e.to = e.lane = q === 1 ? 2 : 1; e.x = tr.laneX(e.to); e.lt = .5; e.sg = 9; this.emit('foe', {}); }
    p.inv = Math.max(0, p.inv - dt); p.wob *= Math.exp(-dt * 2.4); const fz = this.focus || 0, v = p.v, free = this.started && !this.over;
    /* ---- ドリフト: 急ハンドルで軽く流れ(1)、ブレーキ+ハンドルか素早い切り返しで大きく流れる(2)。戻すと終わり */
    { const x = i.tx != null ? clamp(p.vx / 12, -1, 1) : i.st, d0 = x - p.sl, a = Math.abs(x), g = Math.sign(x); p.sl += d0 * Math.min(1, dt * 5.5);
      const ok = free && !p.down && v > 36, big = ok && a > .4 && (p.brake > .35 || d0 * g > 1.25), sm = ok && a > .6 && d0 * g > .62; p.dq = a < .22 || !ok ? p.dq + dt : 0;
      if (big && (p.dl < 2 || p.dd !== g)) { if (p.dl === 2) this.emit('swing', {}); else { p.dT = 0; this.drs++; this.emit('drift', { d: g }); } p.dl = 2; p.dd = g; } else if (sm && !p.dl) { p.dl = 1; p.dd = g; p.dT = 0; this.emit('slide', {}); }
      if (p.dl) { p.dT += dt; if (p.dl === 2) p.bo = Math.min(1, p.bo + dt * .13); if (p.dq > .09 || p.dl === 1 && p.dT > .5 || a > .3 && g !== p.dd && !big) { if (p.dl === 2 && p.dT > .3 && ok) { const k = Math.min(1, p.dT / 1.4); this.drB = Math.max(this.drB, p.dT); p.tb = Math.max(p.tb, .35 + k * .5); if (gas) p.v += 2 + k * 3; this.emit('dexit', { k, t: p.dT }); } p.dl = 0; } } }
    /* ---- 縦: 最高速へ近づくほど伸びが鈍る。ブーストと前の車の真後ろで上限が上がる */
    let dr = 0; for (const c of this.cars) { const d = c.s - p.s - (c.L + p.L) / 2; if (d > 0 && d < 60 && Math.abs(c.x - p.x) < 1.2) dr = Math.max(dr, (1 - d / 60) * (c.big ? 1 : .8)); } p.draft += (dr - p.draft) * dt * 4; if (p.draft > .5 && !this.dfl) { this.dfl = 1; this.emit('draft', {}); } else if (p.draft < .15) this.dfl = 0;
    const bst = free && i.tk && !i.br && !p.down && p.bo > 0 && (p.on || p.bo > .06) ? 1 : 0; if (bst !== p.on) { p.on = bst; if (bst && p.bo > .3) p.ki = .55; this.emit('boost', { on: bst }); } p.bo = clamp(p.bo + (bst ? -dt / 6.5 : dt * (.012 + p.draft * .16)), 0, 1); p.brake += ((i.br || 0) - p.brake) * Math.min(1, dt * (12 + 30 * fz));
    /* ターボの過給 */ const K = this.K; p.sp += ((gas || bst ? 1 : 0) - p.sp) * Math.min(1, dt / Math.max(.05, K.lag * (gas || bst ? .6 : .35))); p.cut = Math.max(0, p.cut - dt); const tq = K.A * lerp(1, K.tr, clamp((82 - v) / 30, 0, 1)) * lerp(1, K.mid, clamp(1 - Math.abs(v - 84) / 34, 0, 1)) * (1 - K.tl * (1 - p.sp)) * (p.cut > 0 ? .25 : 1);
    if (p.zn > 0) { p.zn -= dt; this.comboT = Math.max(this.comboT, 1.2); if (p.zn <= 0) { p.zn = 0; this.zt = this.combo + 14; this.emit('zoneout', {}); } }
    const sho = p.x > tr.W / 2 + .9 ? 1 : 0; this.sho = sho; const fa = bst || p.tb > 0 || p.zn > 0, vm = (p.zn > 0 ? 7 : 0) + (fa ? K.vb + Math.min(30, this.combo) * VM.c : K.vn) + p.draft * VM.d - sho * 22; let a = free ? (v < vm ? tq * (fa ? 21 : 12.6) * (1 - (v / vm) ** (fa ? 2.6 : 2.4)) + (p.ki > 0 && v < vm ? 13 : 0) * (v < 60 ? 1.15 : 1) : -Math.min(9, (v - vm) * .32 + .6)) : (V0 - v) * .8; if (free && !gas && !fa) a = -Math.max(0, Math.min((v - 28) * .5, 3.5 + v * .05)); a -= p.brake * (13 + v * .09) * K.bk * (p.dl === 2 ? .5 : 1) + p.slip * 3 + (p.dl === 2 ? 2.2 : 0); if (p.hp < 30) a -= v > 100 ? .5 : 0;
    if (p.down) { p.down -= dt; a = v > 46 ? -34 : 0; if (p.down <= 0) { p.down = 0; p.inv = 2.6; p.v = Math.max(p.v, 58); p.vx = 0; p.yo = p.yv = 0; let l = 0, bs = -1; for (let k = 0; k < 3; k++) { let q = 400; for (const c of this.cars) if (Math.abs(c.x - tr.laneX(k)) < 2.4 && c.s > p.s - 20) q = Math.min(q, Math.abs(c.s - p.s)); if (q > bs) { bs = q; l = k; } } p.x = tr.laneX(l); p.tl = null; this.emit('up', {}); } }
    if (this.over === 'down') a = -13; else if (this.over) a = -7.5;
    p.a += (a - p.a) * Math.min(1, dt * 12); p.v = Math.max(0, p.v + a * dt);
    /* ---- 横: i.tx=指やキーが示す位置へ遅れなく寄せる。tc=スロー中も手応えを変えないための倍率 */ const tc = this.tc || 1;
    p.st += (i.st - p.st) * Math.min(1, dt * (13 + 30 * fz)); if (i.ln) { if (!this.over && !p.down) { const from = p.tl ?? (p.x > tr.W / 2 + .9 ? 3 : this.laneOf(p.x)); p.tl = clamp(from + i.ln, 0, 3); } i.ln = 0; } if (Math.abs(i.st) >= .08 || p.down || this.over) p.tl = null;
    const cen = at.k * v * v, wf = tr.gust(p.s) * (1250 / K.kg) * (.75 + .25 * Math.sin(this.t * 6)); let vt = p.st * Math.min(v * .4, 5 + v * .06) * tc;
    if (i.tx != null && !p.down && !this.over) p.tl = null;
    else if (Math.abs(i.st) < .08 && this.assist !== false && !p.down) { const l = p.tl ?? this.laneOf(p.x), X = l === 3 ? tr.W / 2 + 1.7 : tr.laneX(l); vt = clamp((X - p.x) * (p.tl != null ? 7.5 : 2.2) * tc, -13 * tc, 13 * tc) - p.drift * .85 || 0; }
    /* 指に付いてくる動き: 行きすぎないばね。指の速さも先取りするので、動かしている間の遅れがほとんど無い */
    const fo = i.tx != null && !p.down && !this.over, om = (i.w || 16) * tc, lim = (fo ? 260 : 48) * tc * tc, al = fo ? clamp(om * om * (i.tx - p.x) + 2 * om * ((i.tv || 0) * tc * .9 - p.vx - (p.drift || 0)), -lim, lim) : clamp((vt - p.vx) * 19 * tc, -lim, lim); p.la = (p.la || 0) + (al / tc / tc - (p.la || 0)) * Math.min(1, dt * 14);
    const v0x = p.vx, use = Math.hypot(cen * .55 + (fo || this.hk ? 0 : al / tc / tc * .26), p.brake * 9) / 15; p.slip += (clamp((use - .95) * 1.5, 0, 1) - p.slip) * dt * 5; if (!p.down) p.vx = clamp(p.vx + al * dt * (fo ? 1 : 1 - p.slip * .3), -32 * tc, 32 * tc);
    /* ハンドル方式 (TOKYO HIGHWAY KING と同じ手応え): 倒した量だけ横へ進み、離すとゆるやかに車線の中央へ */
    const hk = this.hk && !p.down && !this.over; if (hk) { p.hs = (p.hs || 0) + (i.st - (p.hs || 0)) * Math.min(1, dt * 14 * tc); let q = p.hs * Math.min(v * .42, 3.6 + Math.min(v, 118) * .098) * tc * K.hv * (p.dl === 2 ? 1.3 : p.dl ? 1.08 : 1); if (this.assist !== false && Math.abs(i.st) < .08) q = clamp((tr.laneX(this.laneOf(p.x)) - p.x) * 1.7 - (p.drift || 0) * .85, -3.2, 3.2) * tc; p.hq = q; p.vx = v0x + (q - v0x) * Math.min(1, dt * K.hr * (1 - p.slip * .45) * tc); } else p.hs = 0;
    p.drift = (p.drift || 0) + (-cen * .11 * (1 + p.slip) + wf - (p.drift || 0)) * dt * 3; p.x += (p.vx + p.drift * Math.min(1, v / 25)) * dt * (p.down ? .3 : 1); p.s += v * dt * (1 - p.x * at.k);
    /* ---- 姿勢: 後輪駆動は踏むと、後ろが重い車はアクセルを抜くか制動で、曲げた側へ尾が流れる */ { const q = p.down ? 0 : clamp(p.vx / tc / 9, -1, 1), lift = Math.max(p.brake, gas ? 0 : .7), y = q * (K.yb * lift + K.yt * (bst ? 1 : gas * .45)) * clamp((v - 25) / 40, 0, 1) + (p.dl && !p.down ? p.dd * (p.dl === 2 ? .44 : .17) * K.dr : 0); p.yk += (y - p.yk) * Math.min(1, dt * (p.dl ? 16 : 6)); p.sk = clamp((Math.abs(p.yk) - .018) / .04, 0, 1); p.v -= p.sk * 1.1 * dt; }
    p.rv += ((clamp(-(cen + p.la * (fo ? .2 : .5)) * .0028, -.07, .07) - p.roll) * 90 - p.rv * 12) * dt; if (!hk) p.roll += p.rv * dt; p.pv += ((clamp(-p.a * .0019, -.03, .045) - p.pitch) * 80 - p.pv * 11) * dt; p.pitch += p.pv * dt; p.yaw += hk ? (Math.atan2(p.vx / tc, Math.max(v, 14)) * 1.15 + p.hs * .025 - p.yaw) * Math.min(1, dt * 9 * tc) : (clamp(Math.atan2(p.vx / tc, Math.max(v, 30)) * 1.3, -.16, .16) - p.yaw) * Math.min(1, dt * 18); if (hk) { p.roll += (clamp((cen + (p.hq - p.vx) / tc * 3) * .0032 * K.roll, -.09, .09) - p.roll) * Math.min(1, dt * 6); p.rv = 0; } p.yv += (p.down ? p.ds * 26 * Math.min(1, v / 40) - p.yv * 2.2 : (p.yk - p.yo) * (p.dl ? 130 : 46) - p.yv * (p.dl ? 17 : 9) + Math.sin(this.t * 34) * p.wob * 22) * dt; p.yo += p.yv * dt;
    const g2 = (tr.slope(p.s + 2) - tr.slope(p.s - 2)) / 4 * v * v, rf = Math.sin(p.s * .9) * .4 + Math.sin(p.s * 2.3) * .3; p.hv += (-(g2 * .9) + rf * Math.min(1, v / 60) * 1.6 - p.h * 120 - p.hv * 10) * dt; p.h = clamp(p.h + p.hv * dt, -.05, .09); this.g2 = g2;
    if (Math.floor(p.s / 25) !== this.jn) { this.jn = Math.floor(p.s / 25); if (at && ['tal', 'hbr'].includes(tr.sec(p.s).k) && !p.air) { p.hv -= .35; this.emit('joint', {}); } }
    /* ---- ガードレール */
    const hw = p.W / 2 + .1, lo = tr.L0 + hw, hi = tr.R0 - hw, w = p.x < lo ? -1 : p.x > hi ? 1 : 0; p.wall = Math.max(0, p.wall - dt); p.scr = 0; if (w) { p.x = clamp(p.x, lo, hi); const into = Math.min(9, Math.max(0, (p.vx + (p.drift || 0)) * w)); if (p.wall <= 0 && into > 1 && !p.down) { this.hits++; this.hurt(2 + into * .6); p.wob = Math.min(1, into / 8); this.emit('wall', { f: clamp(into / 9, .25, 1), w }); p.v *= .94; this.combo = 0; } p.scr = w; p.wall = .5; p.vx = -w * into * .4; p.drift = 0; }
    /* ---- ジャンプ: 空中では車に当たらず、飛び越した分も連続に数える。車の上に下りたら、もう一度はねる */
    if (p.air) { p.at += dt; p.y += p.vy * dt; p.vy -= 16 * dt; if (p.y <= 0 && p.vy < 0) { const u = this.cars.find(c => !c.foe && Math.abs(c.x - p.x) < (c.W + p.W) / 2 && Math.abs(c.s - p.s) < (c.L + p.L) / 2 + 1); if (u) { p.y = .1; p.vy = 7; u.slow = 2; this.emit('hop', {}); } else { p.y = p.vy = p.air = 0; this.jmB = Math.max(this.jmB, p.at); p.tb = Math.max(p.tb, 1); this.charge(.25); p.hv = -1.2; this.emit('land', { t: p.at, n: p.jn }); } } }
    /* ---- ほかの車 */
    for (const c of this.cars) {
      c.v = Math.max(0, c.v + c.a * dt); c.s += c.v * dt; const X = tr.laneX(c.to), q = c.foe ? 11 : c.fast ? 5.2 : 2.3; if (c.spun > 0) { c.x += c.vx * dt; c.vx *= 1 - dt * 1.2; } else { const vq = clamp((X - c.x) * (q > 3 ? 4 : 1.6), -q, q); c.vx += (vq - c.vx) * Math.min(1, dt * (q > 5 ? 9 : 20)); c.x += c.vx * dt; } c.x = clamp(c.x, tr.L0 + c.W / 2, tr.R0 - c.W / 2);
      c.yv += (-(c.spun > 0 ? c.yaw * 4 : c.yaw * 20) - c.yv * 3.5) * dt; c.yaw += c.yv * dt; c.inv = Math.max(0, c.inv - dt); const ds = p.s - c.s; if (p.down || p.inv > 0 || this.over || c.foe && !c.on || c.out || Math.abs(ds) > 24) { c.pd = ds; continue; }
      if (c.type === 'ramp' && !p.air && ds < 0 && this.onRamp(c) && -ds < (p.L + c.L) / 2 + .3) { p.air = 1; p.at = 0; p.y = .25; p.vy = 14; p.jn = 0; p.dl = 0; c.inv = 3; this.jmp++; this.emit('jump', {}); }
      if (p.air) { if (c.pd < 0 && ds >= 0 && Math.abs(p.x - c.x) < 3.2 && c.type !== 'ramp') { p.jn++; this.near++; this.combo = Math.min(99, this.comboT > 0 ? this.combo + 1 : 1); this.maxC = Math.max(this.maxC, this.combo); this.charge(.05); this.emit('over_', { n: p.jn }); } this.comboT = Math.max(this.comboT, 2); c.pd = ds; continue; }
      const ox = (p.W + c.W) / 2 - Math.abs(p.x - c.x), os = (p.L + c.L) / 2 - Math.abs(ds), rel = v - c.v; if (ox > 0 && os > 0) { this.bump(c, ox, os, rel, ds); c.pd = p.s - c.s; continue; }
      if (c.pd < 0 && ds >= 0 && rel > 14 && c.inv <= 0 && -ox < 2.4) { const gp = -ox; this.combo = this.comboT > 0 ? Math.min(99, this.combo + 1) : 1; this.maxC = Math.max(this.maxC, this.combo); if (this.combo === 1) this.zt = 10; if (p.zn <= 0 && this.combo >= this.zt && !this.over) { p.zn = 6.5; this.zones++; this.emit('zone', {}); } this.comboT = 3.5; this.near++; const both = this.cars.some(o => o !== c && !o.foe && Math.abs(o.s - p.s) < (o.L + p.L) / 2 + 9 && (o.x - p.x) * (c.x - p.x) < 0 && Math.abs(o.x - p.x) < 4.6); if (p.dl === 2) { this.combo = Math.min(99, this.combo + 1); this.maxC = Math.max(this.maxC, this.combo); } this.charge((p.dl === 2 ? .08 : 0) + (both ? .13 : gp < 1 ? .1 : .055) + Math.min(this.combo, 8) * .006); if (gas && p.v < vm + 4) p.v += both ? 1.5 : gp < 1 ? .8 : .3; if (both) p.tb = Math.max(p.tb, .5); this.emit('near', { both, close: gp < 1, dr: p.dl === 2, combo: this.combo, side: Math.sign(c.x - p.x), big: c.big, foe: c.foe }); } c.pd = ds;
    }
    if (p.zn > 0 && !this.combo) { p.zn = 0; this.emit('zoneout', { hit: 1 }); }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    const k = p.v * KMH; if (!this.over && this.started && k > this.top) { this.top = k; this.topS = p.s; } while (!this.over && this.wl < WALL.length && k >= WALL[this.wl]) this.emit('wallv', { v: WALL[this.wl++] });
    const GR = K.gr; let gr = 1; while (gr < K.g && k > GR[gr]) gr++; if (gr < p.gear && k > GR[gr] * .93) gr = p.gear; if (gr !== p.gear) { if (gr > p.gear) p.cut = K.sh; this.emit('shift', { up: gr > p.gear }); p.gear = gr; } p.rpm += (clamp((k - GR[gr - 1] * .55) / (GR[gr] - GR[gr - 1] * .55) * .74 + .26, .16, 1.02) - p.rpm) * dt * 15;
    if (!this.over && p.s > tr.len) this.end('goal');
  }
  bump(c, ox, os, rel, ds) {
    this.p.dl = 0; const p = this.p, sg = Math.sign(p.x - c.x) || 1, front = ox > .35 && os < Math.abs(rel) * DT * 2.5 + .5, nw = c.inv <= 0;
    if (front) { p.s = c.s + (ds < 0 ? -1 : 1) * ((p.L + c.L) / 2 + .04); if (ds < 0 && rel > 0) { const J = rel; p.v = Math.max(20, c.v + rel * .12); if (nw) { this.hits++; this.combo = 0; c.v += rel * .3 / c.m; c.yv += -sg * Math.min(4, J * .06) / c.m; this.emit('hit', { f: clamp(J / 50, .2, 1), x: p.x, s: p.s + 2, c }); if (J > 26 && !c.foe) { c.spun = 2; c.vx = -sg * 3; this.boom(sg); } else { this.hurt(3 + J * .3); p.wob = .6; } } } else if (ds > 0 && rel < 0) { p.v += 2; if (nw) { this.hurt(3); this.emit('hit', { f: .3, x: p.x, s: p.s - 2, c }); } } c.inv = 1; }
    else { const into = Math.min(9, Math.max(0, -(p.vx - c.vx) * sg)); p.x += sg * ox; p.vx = c.vx + sg * (into * .5 + .8); if (nw) { this.hits++; this.combo = 0; this.hurt(c.foe ? 1.5 + into * .3 : 3 + into * .6); p.v *= .965; p.wob = Math.min(.9, .2 + into / 12); this.emit('hit', { f: clamp(into / 12, .2, .6), x: (p.x + c.x) / 2, s: p.s, c, side: 1 }); } c.inv = .7; }
    if (p.hp <= 0) this.end('down');
  }
  boom(sg) { const p = this.p; if (p.down) return; p.down = 1.25; p.ds = sg; this.crash++; this.hurt(14); this.emit('crash', {}); if (p.hp <= 0) this.end('down'); }
  /* 星: 勝つ / 最高速 / 連続すり抜け。どれもゴールした時だけ */
  stars() { const g = this.over === 'goal'; return [g && this.win, g && Math.floor(this.top) >= this.R.k, g && this.maxC >= this.R.c]; }
  /* 得点は最高速度そのもの。ランクは勝敗と最高速度で決まる */
  rank() { const k = Math.floor(this.top); return this.over !== 'goal' ? 'C' : this.win ? (k >= this.st.rk[0] ? 'SSS' : k >= this.st.rk[1] ? 'SS' : k >= this.st.rk[2] ? 'S' : 'A') : k >= this.st.rk[3] ? 'A' : 'B'; }
}
/* 自動運転: タイトルのデモと動作テスト用。k=腕前 0..1 */
class Bot {
  constructor(k = 1, seed = 1) { this.k = k; this.t = 0; this.l = 0; this.r = RNG(seed); this.sv = 0; }
  go(S) {
    const p = S.p, tr = S.tr, o = { st: 0, br: 0, tk: 0, ye: 0 }; if (!S.started || S.over) return o;
    if ((this.t -= DT) < 0) {
      this.t = lerp(.42, .07, this.k); const see = lerp(190, 620, this.k); let bs = -1e9, bl = this.l; const cur = p.tl ?? S.laneOf(p.x);
      for (let l = 0; l < 3; l++) { const X = tr.laneX(l); let n = see, m = 0; for (const c of S.cars) { const d = c.s - p.s - (c.L + p.L) / 2, rel = Math.max(1, p.v - c.v), L = c.L + p.L; if (d < -L - 4) continue; const ins = Math.abs(c.x - X) < (c.W + p.W) / 2 + .3 || (c.to === l && c.lane !== l) || this.k > .6 && c.want === l; if (ins) n = Math.min(n, d / rel * 70 + (c.type === 'ramp' && this.k > .5 ? 400 : 0)); const q = l !== cur && (c.x - p.x) * (X - p.x) > -.5 && Math.abs(c.x - p.x) < Math.abs(X - p.x) + 2; if (q && d < rel * .55 + 2 && d > -L - 2) m = 1; } const sc = Math.max(n, 0) - Math.abs(l - cur) * 14 - m * 900 + (l === this.l ? 12 : 0) + (1 - this.k) * (this.r() - .5) * 120; if (sc > bs) { bs = sc; bl = l; } }
      if (S.cars.some(c => c.lock && c.type !== 'ramp' && c.s > p.s - 12 && c.s - p.s < (p.v - c.v) * lerp(2, 4, this.k))) bl = 1;
      this.l = bl; if (bl !== cur) o.ln = Math.sign(bl - cur);
    }
    const lk = S.look(); if (lk) { if (lk.t < 3.4 && S.ye <= 0 && this.r() < this.k * .2) o.ye = 1; if (lk.t < lerp(.5, 1.1, this.k)) o.br = 1; if (this.k > .5 && lk.t < .95 && S.tick % 30 === 0) { const c0 = p.tl ?? S.laneOf(p.x); if (lk.l && c0 === S.laneOf(p.x)) { o.ln = -1; this.l = c0 - 1; } else if (lk.r_ && c0 === S.laneOf(p.x)) { o.ln = 1; this.l = c0 + 1; } } }
    if (p.bo > .85 || this.sv && p.bo > .02) { this.sv = 1; if (!lk || lk.t > 1.6) o.tk = 1; } else this.sv = 0; if (p.s > S.tr.len - 1600 && p.bo > .02 && !o.br) o.tk = 1; return o;
  }
}
if (typeof module !== 'undefined') module.exports = {};
