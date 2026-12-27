/* コース: 曲がる中心線と、筒状の道路のパネル配置 */
const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const RNG = s => { s = (s * 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const R = 8, NL = 14, LA = TAU / NL, LW = LA * R, TL = 12, STEP = 4; /* 半径 / 車線数 / 1車線の角度 / 幅 / パネル長 */
const wrap = a => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; }, mod = (a, n) => ((a % n) + n) % n;
/* パネルの種類: 0道路 1穴 2加速 3赤くひび割れ(近づくと落ちる) */
const HOLE = 1, PAD = 2, CRACK = 3;
/* pat: [型, 出やすさ]。v: 開始→終盤の巡航速度(m/s) */
const STAGES = [
  { id: 1, name: 'BAY LOOP', jp: '湾岸スパイラル', len: 6000, v: [74, 94], R: 620, d: [0, .42], pat: [['isle', 3], ['spiral', 2], ['gate', 2], ['cars', 2]], tip: '左右で道路を回す。穴のない面へ', look: 'bay' },
  { id: 2, name: 'NEON BARREL', jp: '新宿ネオンバレル', len: 7000, v: [82, 104], R: 520, d: [.25, .68], pat: [['isle', 2], ['spiral', 3], ['gate', 2], ['cars', 3], ['crack', 2]], tip: '赤くひび割れた面は、近づくと落ちる', look: 'neon' },
  { id: 3, name: 'DEEP BLUE', jp: '海底アクアチューブ', len: 7600, v: [86, 110], R: 560, d: [.35, .78], pat: [['isle', 2], ['spiral', 2], ['strip', 3], ['twist', 3], ['cars', 2]], tip: '道路が勝手に回る区間がある。逆へ切って耐えろ', look: 'sea' },
  { id: 4, name: 'THUNDER RING', jp: '雷雲リング', len: 8400, v: [92, 118], R: 480, d: [.45, .9], pat: [['crack', 3], ['spiral', 2], ['gate', 3], ['twist', 2], ['strip', 2], ['cars', 1]], tip: 'ニトロ中は、1枚ぶんの穴を飛びこせる', look: 'storm' },
  { id: 5, name: 'SKY CROWN', jp: '天空の王冠', len: 9600, v: [98, 128], R: 560, d: [.55, 1], pat: [['spiral', 3], ['gate', 2], ['crack', 2], ['twist', 3], ['strip', 2], ['isle', 1], ['cars', 1]], tip: '夜明けの空へ。最後まで残った者が王', look: 'sky' },
  { id: 6, name: 'ENDLESS FALL', jp: '無限崩壊', len: 60000, v: [80, 138], R: 540, d: [.15, 1], pat: [['isle', 2], ['spiral', 3], ['gate', 2], ['crack', 2], ['twist', 2], ['strip', 2], ['cars', 2]], tip: 'ゴールはない。どこまで逃げきれるか', look: 'neon', endless: 1 }];

class Track {
  constructor(st, seed) {
    this.st = st; this.len = st.len; const r = this.r = RNG(seed * 7919 + st.id * 31); this.pre = 400;
    /* 中心線: 左右と上下のなめらかな曲がりを積み重ねる */
    const n = this.n = Math.ceil((st.len + this.pre + 1600) / STEP) + 2, K = new Float32Array(n), Q = new Float32Array(n), X = this.X = new Float64Array(n), Y = this.Y = new Float64Array(n), Z = this.Z = new Float64Array(n), H = this.H = new Float32Array(n), G = this.G = new Float32Array(n); this.K = K;
    for (let s = 560, h = 0, last = 1; s < st.len + 700;) { const Rr = st.R * (1 + r() * r() * 1.8), dir = Math.abs(h) > .9 ? -Math.sign(h) : r() < .66 ? -last : last, L = clamp((.25 + r() * .5) * Rr * 1.5, 140, 560), i0 = Math.round((s + this.pre) / STEP), m = Math.round(L / STEP); last = dir; for (let i = 0; i <= m && i0 + i < n; i++) K[i0 + i] = dir / Rr * ss(0, .3, i / m) * ss(1, .7, i / m); h += dir * L * .7 / Rr; s += L + 30 + r() * 180; }
    const a1 = r() * 9, a2 = r() * 9; for (let i = 0; i < n; i++) { const s = i * STEP; Q[i] = ss(500, 900, s) * (.05 * Math.sin(s / 260 + a1) + .035 * Math.sin(s / 131 + a2)); }
    X[0] = 0; Y[0] = 90; Z[0] = 0; for (let i = 1; i < n; i++) { H[i] = H[i - 1] + (K[i] + K[i - 1]) / 2 * STEP; G[i] = Q[i] + clamp((90 - Y[i - 1]) * .0025, -.05, .05); const h = (H[i] + H[i - 1]) / 2, c = Math.cos(G[i]); X[i] = X[i - 1] + Math.sin(h) * c * STEP; Y[i] = Y[i - 1] + Math.sin(G[i]) * STEP; Z[i] = Z[i - 1] - Math.cos(h) * c * STEP; }
    this.rings = Math.ceil(st.len / TL); this.g = new Uint8Array(this.rings * NL); this.glass = new Uint8Array(this.rings * NL); this.safe = new Float32Array(this.rings); this.wid = new Float32Array(this.rings); this.spin = new Float32Array(this.rings); this.kind = new Uint8Array(this.rings); this.cars = []; this.lay();
  }
  get(i, l) { return i < 0 || i >= this.rings ? 0 : this.g[i * NL + mod(l, NL)]; }
  at(s, o = {}) { const f = clamp((s + this.pre) / STEP, 0, this.n - 1.001), i = f | 0, k = f - i; o.X = lerp(this.X[i], this.X[i + 1], k); o.Y = lerp(this.Y[i], this.Y[i + 1], k); o.Z = lerp(this.Z[i], this.Z[i + 1], k); o.h = lerp(this.H[i], this.H[i + 1], k); o.g = lerp(this.G[i], this.G[i + 1], k); o.k = lerp(this.K[i], this.K[i + 1], k); return o; }
  spinAt(s) { const i = Math.floor(s / TL); return i < 0 || i >= this.rings ? 0 : this.spin[i]; }
  /* パネル配置。安全な帯 c を先に決め、その外だけに穴をあけるので、必ず通れる */
  lay() {
    const { r, st, rings: N, g } = this, set = (i, l, v) => { if (i >= 0 && i < N) g[i * NL + mod(l, NL)] = v; }, inBand = (l, c, w) => { let d = Math.abs(mod(l + .5 - c + NL / 2, NL) - NL / 2); return d < w / 2; };
    let c = .5, i = 0, dir = 1, lastP = ''; const mark = (i, w) => { if (i < N) { this.safe[i] = c; this.wid[i] = w; } }, step = (q, w) => { c += q; mark(i, w); }, D = () => { const p = st.endless ? Math.min(1, i * TL / 14000) : i / N; return lerp(st.d[0], st.d[1], Math.min(1, p * 1.1)); };
    const pad = () => { const l = Math.floor(c); for (let k = 0; k < 2; k++) if (this.get(i + k, l) === 0) set(i + k, l, PAD); }, bag = st.pat.flatMap(([k, n]) => Array(n).fill(k));
    const start = 26, end = N - 9;
    for (; i < start; i++) mark(i, NL);
    while (i < end) {
      const d = D(), v = lerp(st.v[0], st.v[1], st.endless ? Math.min(1, i * TL / 20000) : i / N), qm = 9.5 / v * TL / LW * (.75 + .45 * d); /* 1枚進む間に、人が無理なく動ける車線数 */
      let k; do k = bag[Math.floor(r() * bag.length)]; while (k === lastP && r() < .85); lastP = k; if (r() < .6) dir = -dir; const w = Math.max(2.6, 5.2 - 2.7 * d), a = i;
      if (k === 'isle' || k === 'crack' || k === 'twist') {
        const L = Math.round(16 + r() * 10); let left = 0; if (k === 'twist') { const om = dir * (.45 + .45 * d); for (let j = 0; j < L && i + j < N; j++) this.spin[i + j] = om * ss(0, 3, j) * ss(L, L - 3, j); }
        const T = k === 'crack' ? CRACK : HOLE, dens = k === 'twist' ? .1 + .13 * d : .16 + .22 * d; let sh = 0;
        for (let j = 0; j < L && i < end; j++, i++) { if (left-- <= 0) { sh = (r() * 2 - 1) * qm * .8; left = 4 + r() * 5; } step(sh, w); if (j < 1) continue; for (let l = 0; l < NL; l++) if (!inBand(l, c, w + .6) && this.get(i, l) === 0 && r() < dens * .6) { const n = 1 + Math.floor(r() * 3); for (let q = 0; q < n; q++) if (i + q < end && q < L - j) this.pend(i + q, l, T); } }
      } else if (k === 'spiral') { /* らせん: 帯だけが残り、天井まで回りこむ */
        const L = Math.round(18 + 12 * d + r() * 8), sh = dir * qm * (.62 + .3 * d), ww = w + .5; for (let j = 0; j < L && i < end; j++, i++) { const e = ss(0, 4, j); step(sh * e, ww); if (j < 3) continue; for (let l = 0; l < NL; l++) if (!inBand(l, c, ww + 1 + (1 - ss(2, 8, j)) * 8)) set(i, l, HOLE); this.kind[i] = 1; }
      } else if (k === 'gate') { /* 輪切り: 一周まるごと抜け、開いた所だけ通れる */
        const n = 3 + Math.round(d * 2), gap = Math.round(8 - 2.4 * d); for (let q = 0; q < n && i < end - gap; q++) { const go = (r() < .7 ? dir : -dir) * Math.min(qm * gap * .72, 1.2 + r() * 3.2); for (let j = 0; j < gap; j++, i++) step(go / gap, w); for (let l = 0; l < NL; l++) if (!inBand(l, c, w + .5)) set(i, l, HOLE); mark(i, w); i++; }
      } else if (k === 'strip') { /* 細道: 三車線ほどだけ残る */
        const L = Math.round(12 + 8 * d); const f = r() * 6; for (let j = 0; j < L && i < end; j++, i++) { step(Math.sin(j * .5 + f) * qm * .55, w); if (j < 2) continue; for (let l = 0; l < NL; l++) if (!inBand(l, c, w + (j < 5 ? 5 : .4))) set(i, l, HOLE); }
      } else { /* 無人トラックの群れ */
        const L = Math.round(14 + r() * 8); let sh = 0; for (let j = 0; j < L && i < end; j++, i++) { if (j % 5 === 0) sh = (r() * 2 - 1) * qm * .6; step(sh, w); if (j > 1 && j < L - 2) for (let q = 0; q < (r() < .4 + d * .5 ? 2 : 1); q++) { const l = Math.floor(r() * NL); if (!inBand(l, c, w + 1.6)) this.cars.push({ s: (i + r()) * TL, l, big: r() < .45 }); } }
      }
      if (r() < .75 && i < end - 3) { i++; mark(i - 1, NL); pad(); } const rest = Math.round(4 - 2 * d + r() * 2); for (let j = 0; j < rest && i < end; j++, i++) mark(i, NL);
      if (a === i) i++;
    }
    for (; i < N; i++) { mark(i, NL); for (let l = 0; l < NL; l++) set(i, l, 0); }
    /* 帯の上は必ず走れるようにする */
    for (let j = 0; j < N; j++) for (let l = 0; l < NL; l++) if (this.wid[j] < NL && inBand(l, this.safe[j], this.wid[j]) && (this.get(j, l) === HOLE || this.get(j, l) === CRACK)) set(j, l, 0);
    /* ガラスの面 */ const gl = st.look === 'sea' ? .62 : .42; for (let j = 0; j < N;) { const L = 6 + Math.floor(r() * 16), M = [...Array(NL)].map(() => r() < gl); for (let q = 0; q < L && j < N; q++, j++) for (let l = 0; l < NL; l++) this.glass[j * NL + l] = M[l] ? 1 : 0; }
    this.cars = this.cars.filter(q => { const i = Math.floor(q.s / TL); return ![0, 1].some(k => this.get(i + k, q.l) === HOLE); });
  }
  pend(i, l, v) { if (i < this.rings) this.g[i * NL + mod(l, NL)] = v; }
}
if (typeof module !== 'undefined') module.exports = { Track, STAGES };
