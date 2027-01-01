/* AUTOBAHN KING — コース生成 (右側通行: x が小さいほど中央分離帯に近い追い越し車線) */
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const RNG = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

const FREE = 420; /* 速度制限の解除標識 */
const STAGE = { id: 11, len: 16600, lanes: 3, lw: 3.75, R: 1750, sec: [['feld', 3200], ['wald', 5500], ['wind', 8000], ['tunnel', 9700], ['tal', 11600], ['wald', 12600], ['stadt', 1e9]] };
const CHAP = [{ n: 1, jp: '速度無制限', at: FREE }, { n: 2, jp: '黒い森', at: 3200 }, { n: 3, jp: '風車の丘', at: 5500 }, { n: 4, jp: 'トンネル', at: 8000 }, { n: 5, jp: '天空の橋', at: 9700 }, { n: 6, jp: '最後の直線', at: 12600 }];
const STEP = 5, MED = 3.4, EDGE = .9, SHO = 3.2; /* 分離帯 / 左の余白 / 路肩 */
const TAL = [9860, 11440, 64]; /* 谷の始まり・終わり・深さ */
/* コースごとの違い。fin 最後の直線の始まり / kc カーブを置く範囲 / tal 橋の始まり・終わり・下の深さ / say 区間に入った時の声 / rk ランクの最高速 */
const TRAPS = [2600, 6900, 10950, 15300]; /* 速度の計測ポイント */
Object.assign(STAGE, { co: 0, n: 'ドイツ', fin: 12600, kc: [900, 13600], rmul: 1.4, tal: TAL, chap: CHAP, traps: TRAPS, say: { 4: 'tun', 5: 'tal', 6: 'last' }, rk: [590, 565, 535, 520] });
/* ニューヨーク: 川岸 → つり橋 → 摩天楼の谷間 → 川底トンネル → れんが街と高架電車 → ネオン街。急なカーブと高架の起伏が続く */
const NY = { co: 1, n: 'ニューヨーク', id: 12, len: 15600, lanes: 3, lw: 3.75, R: 1020, sec: [['ufer', 2300], ['hbr', 4300], ['mid', 7600], ['tunnel', 9000], ['brick', 11700], ['neon', 1e9]], fin: 11700, kc: [760, 13300], rmul: 1.1, tal: [2300, 4300, 46],
  chap: [{ n: 1, jp: '制限解除', at: FREE }, { n: 2, jp: '光のつり橋', at: 2300 }, { n: 3, jp: '摩天楼の谷間', at: 4300 }, { n: 4, jp: '川底トンネル', at: 7600 }, { n: 5, jp: '高架電車の街', at: 9000 }, { n: 6, jp: 'ネオン街', at: 11700 }], traps: [1900, 6300, 10900, 14500], say: { 2: 'tal', 4: 'tun', 6: 'last' }, rk: [575, 550, 525, 505] };
const COURSES = [STAGE, NY], HBR = [2780, 3820, 92]; /* つり橋の2本の塔の位置と高さ */

class Track {
  constructor(seed, co = 0) {
    const st = this.st = COURSES[co], TAL = st.tal; this.co = co; { const q = st.sec.findIndex(e => e[0] === 'tunnel'); this.ta = st.sec[q - 1][1]; this.tb = st.sec[q][1]; } this.len = st.len; this.W = st.lanes * st.lw; this.L0 = -this.W / 2 - EDGE; this.R0 = this.W / 2 + SHO; this.OC = -(this.W + EDGE * 2 + MED); this.half = this.W / 2 + 2;
    const pre = this.pre = 300, n = this.n = Math.ceil((this.len + pre + 2200) / STEP) + 2, X = this.X = new Float64Array(n), Z = this.Z = new Float64Array(n), H = this.H = new Float64Array(n), K = this.K = new Float64Array(n), r = RNG(seed * 7919 + st.id);
    this.secs = []; let a = -pre; for (const [k, b] of st.sec) { this.secs.push({ k, a, b }); a = b; }
    /* 大きな半径のカーブ。山形の曲率でつなぐ */
    let s = st.kc[0], h = 0, last = r() < .5 ? 1 : -1;
    while (s < st.kc[1]) {
      const R = st.R * (1 + r() * r() * st.rmul), dir = Math.abs(h) > .5 ? -Math.sign(h) : r() < .7 ? -last : last, L = clamp((.16 + r() * .3) * R * 1.6, 320, 1100), i0 = Math.round((s + pre) / STEP), m = Math.round(L / STEP); last = dir;
      for (let i = 0; i <= m && i0 + i < n; i++) { const q = i / m; K[i0 + i] = dir / R * ss(0, .35, q) * ss(1, .65, q); }
      h += dir * L * .65 / R; s += L + 60 + r() * 260;
    }
    for (let i = 1; i < n; i++) { H[i] = H[i - 1] + (K[i] + K[i - 1]) / 2 * STEP; const m = (H[i] + H[i - 1]) / 2; X[i] = X[i - 1] + Math.sin(m) * STEP; Z[i] = Z[i - 1] - Math.cos(m) * STEP; }
    this.ph = r() * 6; this.gusts = []; for (let q = TAL[0] + 120; q < TAL[1] - 250; q += 420 + r() * 160) this.gusts.push({ a: q, b: q + 230, f: (r() < .5 ? -1 : 1) * (1.5 + r()) });
  }
  sec(s) { for (const q of this.secs) if (s < q.b) return q; return this.secs[this.secs.length - 1]; }
  /* 起伏: 丘の頂上では体がふっと浮く。トンネル・橋・街は平ら */
  y(s) { if (this.co) return 15 * ss(2150, 3300, s) * ss(4450, 3300, s) + (3.4 * Math.sin(s / 118 + this.ph) + 2.2 * Math.sin(s / 71)) * ss(4500, 4900, s) * ss(7300, 6900, s) - 9 * ss(7450, 8000, s) * ss(9150, 8600, s) + 2.6 * Math.sin(s / 96 + this.ph) * ss(9300, 9700, s) * ss(11500, 11100, s); const A = ss(450, 1500, s) * ss(7900, 7100, s) + ss(11500, 11900, s) * ss(12700, 12200, s) * .5; return A ? A * (7 * Math.sin(s / 270 + this.ph) + 4 * Math.sin(s / 190 + 1)) : 0; }
  slope(s) { return (this.y(s + 2) - this.y(s - 2)) / 4; }
  at(s, o = {}) { const f = clamp((s + this.pre) / STEP, 0, this.n - 1.001), i = f | 0, k = f - i; o.X = lerp(this.X[i], this.X[i + 1], k); o.Z = lerp(this.Z[i], this.Z[i + 1], k); o.h = lerp(this.H[i], this.H[i + 1], k); o.k = lerp(this.K[i], this.K[i + 1], k); o.Y = this.y(s); return o; }
  pos(s, x, o = {}) { this.at(s, o); o.x = o.X + Math.cos(o.h) * x; o.z = o.Z + Math.sin(o.h) * x; return o; }
  laneX(l) { return -this.W / 2 + (l + .5) * this.st.lw; }
  gust(s) { for (const g of this.gusts) if (s > g.a && s < g.b) return g.f * ss(g.a, g.a + 50, s) * ss(g.b, g.b - 50, s); return 0; }
  /* 照明の色: 街とトンネルだけに灯りがある */
  light(s, o) { const k = this.sec(s).k; if (this.co && k !== 'tunnel') { const c = k === 'neon' ? NEO[Math.floor(s / 240) % 5] : k === 'hbr' ? [.62, .8, 1.05] : k === 'mid' ? [1.02, .84, .62] : [1.12, .7, .36], a = k === 'ufer' ? .75 : 1; o[0] = c[0] * a; o[1] = c[1] * a; o[2] = c[2] * a; } else if (k === 'tunnel') { const c = TUN[Math.floor(s / 425) % 4]; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; } else { const a = k === 'stadt' ? ss(12600, 12900, s) : 0; o[0] = 1.15 * a; o[1] = .74 * a; o[2] = .4 * a; } return o; }
}
const NEO = [[1.2, .3, .72], [.25, .85, 1.2], [1.2, .62, .2], [.72, .38, 1.25], [.3, 1.05, .72]];
const TUN = [[1.15, .62, .22], [.85, .98, 1.05], [.95, 1, .9], [1.15, .5, .2]];
if (typeof module !== 'undefined') module.exports = { Track, STAGE, CHAP, COURSES };
