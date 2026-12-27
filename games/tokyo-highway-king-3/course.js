/* コース: 空へ巻き上がる高速道路の中心線と、路面のパネル配置 */
const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const RNG = s => { s = (s * 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
/* 横位置は a (LA で1車線)。R を掛けるとメートル。自分の側は NL 車線、中央分離帯の右に対向 NO 車線 */
const R = 8, NL = 8, NO = 4, LA = TAU / 14, LW = LA * R, TL = 12, STEP = 4, XL = -21, MED = 2, XO = XL + NL * LW + MED, EDL = XL - 1.4, EDR = XO + NO * LW + 1.4, PRE = 400, POST = 1800, BASE = 46;
const wrap = a => a, mod = (a, n) => ((a % n) + n) % n;
/* パネルの種類: 0道路 1穴 2加速 3ひび割れ(近づくと落ちる) */
const HOLE = 1, PAD = 2, CRACK = 3;
/* feat: S 渦(巻き数) L 宙返り C ひねり。v: 開始→終盤の巡航速度(m/s) */
const STAGES = [
  { id: 1, name: 'BLUE SKY SPIRAL', jp: '青空スパイラル', feat: ['S2', 'L1', 'S2'], v: [74, 94], d: [0, .42], pat: [['isle', 3], ['spiral', 2], ['gate', 2], ['cars', 2]], tip: '道路が空へ巻き上がる。天井も走れ', look: 'day' },
  { id: 2, name: 'SUNSET SCREW', jp: '夕焼けスクリュー', feat: ['S2', 'C1', 'L1', 'S2'], v: [82, 104], d: [.25, .68], pat: [['isle', 2], ['spiral', 3], ['gate', 2], ['cars', 3], ['crack', 2]], tip: '頭の上に、もうひとつの街がある', look: 'dusk' },
  { id: 3, name: 'CLOUD SEA VORTEX', jp: '雲海の三重渦', feat: ['S3', 'C1', 'L1', 'S2'], v: [86, 110], d: [.35, .78], pat: [['isle', 2], ['spiral', 2], ['strip', 3], ['twist', 3], ['cars', 2]], tip: '道路が傾く区間がある。逆へ切って耐えろ', tw: 3, look: 'cloud' },
  { id: 4, name: 'THUNDER COIL', jp: '雷雲コイル', feat: ['L1', 'C1', 'S3', 'C1', 'S2'], v: [92, 118], d: [.45, .9], pat: [['crack', 3], ['spiral', 2], ['gate', 3], ['twist', 2], ['strip', 2], ['cars', 1]], tip: '宙返りから始まる。速すぎると外へふくらむ', tw: 3, look: 'storm' },
  { id: 5, name: 'NIGHT CROWN', jp: '夜の王冠', feat: ['S3', 'C1', 'S2', 'L1', 'S3'], v: [98, 126], d: [.48, .9], pat: [['spiral', 3], ['gate', 2], ['crack', 2], ['twist', 3], ['strip', 2], ['isle', 1], ['cars', 1]], tip: '夜空にも街が光る。灯の渦を抜けろ', tw: 4, look: 'night' },
  { id: 6, name: 'ENDLESS FALL', jp: '無限崩壊', feat: 'S2 C1 L1 S3 S2 C1 S2 L1 S3 C1 S2 S3 L1 S2 C1 S3 S2 L1 S3 C1'.split(' '), v: [80, 138], d: [.15, 1], pat: [['isle', 2], ['spiral', 3], ['gate', 2], ['crack', 2], ['twist', 2], ['strip', 2], ['cars', 2]], tip: 'ゴールはない。どこまで逃げきれるか', look: 'day', endless: 1 }];
/* 渦の半径: 外から内へ縮み、また外へ */
const coil = { S2: [185, 78, 2], S3: [215, 70, 3], L1: [190, 120, 1] }, RUN = 760, LINK = 800;
const radius = (c, u) => { const e = 1 - Math.abs(u * 2 - 1); return c[0] * Math.pow(c[1] / c[0], ss(0, 1, e)); };
for (const st of STAGES) { let s = RUN; st.seg = st.feat.map(f => { let L; if (f[0] === 'C') L = 720; else { const c = coil[f]; let k = 0; for (let i = 0; i < 200; i++) { const u = (i + .5) / 200; k += ss(0, .1, u) * ss(1, .9, u) / radius(c, u); } L = c[2] * TAU / (k / 200); } L = Math.round(L / STEP) * STEP; const o = { f, s, L }; s += L + LINK; return o; }); st.len = Math.round((s - LINK + 420) / TL) * TL; }

class Track {
  constructor(st, seed) {
    this.st = st; this.len = st.len; const r = this.r = RNG(seed * 7919 + st.id * 31), n = this.n = Math.ceil((st.len + PRE + POST) / STEP) + 2; this.F = new Float32Array(n * 9); /* 位置 右 上 */ this.bank = new Float32Array(n);
    this.rings = Math.ceil(st.len / TL); const N = this.rings; this.g = new Uint8Array(N * NL); this.dirty = 1; this.safe = new Float32Array(N); this.wid = new Float32Array(N); this.spin = new Float32Array(N); this.kind = new Uint8Array(N); this.cars = []; this.lay();
    /* 傾く区間は、道路を本当に傾ける */ for (let i = 0; i < n; i++) { const q = (i * STEP - PRE) / TL, k = Math.floor(q); let b = 0; for (let j = -3; j <= 3; j++) b += (this.spin[k + j] || 0) / 7; this.bank[i] = -b * .55; }
    this.seg = st.seg.map((q, k) => ({ ...q, i0: Math.round((q.s + PRE) / STEP), n: q.L / STEP, sg: k % 2 ? 1 : -1, m: 1, b: .48 + r() * .08 })); for (const q of this.seg) { q.K = 0; const c = coil[q.f]; if (c) for (let j = 0; j < q.n; j++) { const w = (j + .5) / q.n; q.K += ss(0, .1, w) * ss(1, .9, w) / radius(c, w); } } this.turn = this.seg.map(q => -q.sg * (q.f[0] === 'C' ? .5 : 1.38 + r() * .1)); /* 渦の正面が見えるよう、手前で大きく曲がってから巻き上がる。2つ目からは、逆へ振ってから曲がるS字 */ this.bends = this.seg.map((q, k) => { const t = this.turn[k], p = k ? Math.sign(t) * .75 : 0, m = k ? 110 : 88, b = [{ i: q.i0 - 6 - m, n: m, t: t + p }]; if (k) b.push({ i: q.i0 - 12 - m - 60, n: 60, t: -p }); return b; }); this.run(0, n - 1, null); this.bendK(); this.fdirty = 1;
  }
  /* 中心線を積み上げる。m<1 の区間は、平らな道路が巻き上がる途中 */
  run(a, b, only, m = 1) {
    const F = this.F, st = { p: [0, BASE, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, -1] }; if (only) Object.assign(st, JSON.parse(only.st)); const { p, r, u, f } = st, P = this.P || (this.P = new Float64Array(this.n * 3)), RR = this.RR || (this.RR = new Float32Array(this.n * 3)); let si = only ? this.seg.indexOf(only) : 0, o0 = null;
    const rot = (ax, ay, az, t) => { const c = Math.cos(t), s = Math.sin(t); for (const v of [r, u, f]) { const d = (ax * v[0] + ay * v[1] + az * v[2]) * (1 - c), x = v[0] * c + (ay * v[2] - az * v[1]) * s + ax * d, y = v[1] * c + (az * v[0] - ax * v[2]) * s + ay * d, z = v[2] * c + (ax * v[1] - ay * v[0]) * s + az * d; v[0] = x; v[1] = y; v[2] = z; } };
    for (let i = a; i <= b; i++) {
      while (si < this.seg.length && i >= this.seg[si].i0 + this.seg[si].n) si++; const q = this.seg[si]; P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; RR[i * 3] = r[0]; RR[i * 3 + 1] = r[1]; RR[i * 3 + 2] = r[2];
      const f0 = [...f]; let dx = 0; if (q && i >= q.i0) {
        const j = i - q.i0, w = (j + .5) / q.n; if (j === 0) { q.st = JSON.stringify(st); if (!only) { o0 = 1; } q.r0 = [...r]; }
        if (q.f[0] === 'C') { const t = TAU * m * q.sg * STEP / q.L * 1.5 * (1 - (2 * w - 1) ** 2); rot(f[0], f[1], f[2], t); const y = .9 / q.L * STEP * Math.sin(w * TAU) * m; rot(0, 1, 0, y * q.sg); }
        else { const c = coil[q.f], t = c[2] * TAU * m / q.K * ss(0, .1, w) * ss(1, .9, w) / radius(c, w), cb = Math.cos(q.b), sb = Math.sin(q.b) * q.sg; rot(cb * r[0] - sb * u[0], cb * r[1] - sb * u[1], cb * r[2] - sb * u[2], t); dx = (c[2] === 1 ? 86 : 92 * c[2]) * m * q.sg * STEP / q.L * 1.5 * (1 - (2 * w - 1) ** 2); }
        p[0] += q.r0[0] * dx; p[1] += q.r0[1] * dx; p[2] += q.r0[2] * dx; if (!only && j === q.n - 1) { /* 誤差を落とし、水平へ戻す */ const h = Math.hypot(f[0], f[2]); f[0] /= h; f[2] /= h; f[1] = 0; r[0] = -f[2]; r[1] = 0; r[2] = f[0]; u[0] = 0; u[1] = 1; u[2] = 0; }
      } else if (q) { for (const e of this.bends[si]) { const w = (i - e.i + .5) / e.n; if (w > 0 && w < 1) rot(0, 1, 0, -e.t / e.n * 1.5 * (1 - (2 * w - 1) ** 2)); } if (!only) p[1] += (BASE - p[1]) * .02; }
      p[0] += (f[0] + f0[0]) / 2 * STEP; p[1] += (f[1] + f0[1]) / 2 * STEP; p[2] += (f[2] + f0[2]) / 2 * STEP;
    }
    for (let i = a; i <= b; i++) { const j = Math.min(i, b - 1), k = i * 3; let fx = P[j * 3 + 3] - P[j * 3], fy = P[j * 3 + 4] - P[j * 3 + 1], fz = P[j * 3 + 5] - P[j * 3 + 2]; const h = Math.hypot(fx, fy, fz) || 1; fx /= h; fy /= h; fz /= h; let x = RR[k], y = RR[k + 1], z = RR[k + 2]; const d = x * fx + y * fy + z * fz; x -= fx * d; y -= fy * d; z -= fz * d; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; let ux = y * fz - z * fy, uy = z * fx - x * fz, uz = x * fy - y * fx; const c = Math.cos(this.bank[i]), s = Math.sin(this.bank[i]), o = i * 9; F[o] = P[k]; F[o + 1] = P[k + 1]; F[o + 2] = P[k + 2]; F[o + 3] = x * c + ux * s; F[o + 4] = y * c + uy * s; F[o + 5] = z * c + uz * s; F[o + 6] = ux * c - x * s; F[o + 7] = uy * c - y * s; F[o + 8] = uz * c - z * s; }
    this.fdirty = 1;
  }
  /* 路面の上で見たカーブの強さ (右が正、-1〜1)。渦も、路面の上では大きなカーブになっている */
  bendK() { const n = this.n, F = this.F, K = new Float32Array(n), o = this.bk = new Float32Array(n); for (let i = 1; i < n - 1; i++) { const a = i * 9, d = [0, 1, 2].map(j => (F[a + 9 + j] - F[a + j]) - (F[a + j] - F[a - 9 + j])); K[i] = (d[0] * F[a + 3] + d[1] * F[a + 4] + d[2] * F[a + 5]) / (STEP * STEP); } for (let i = 0; i < n; i++) { let v = 0, c = 0; for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) { v += K[j]; c++; } o[i] = clamp(v / c * 150, -1, 1); } }
  bend(s) { return this.bk[clamp(Math.round((s + PRE) / STEP), 0, this.n - 1)]; }
  /* k 番目の区間の巻き上がりぐあい (0 平ら → 1 完成) */
  curl(k, m) { const q = this.seg[k]; if (!q || q.m === m) return; q.m = m; this.run(q.i0, q.i0 + q.n, q, m); }
  get(i, l) { return l < 0 || l >= NL ? 9 : i < 0 || i >= this.rings ? 0 : this.g[i * NL + l]; }
  /* s の位置の、中心・右・上・前 */
  at(s, o = {}) { const f = clamp((s + PRE) / STEP, 0, this.n - 1.001), i = f | 0, k = f - i, F = this.F, a = i * 9, b = a + 9, g = j => F[a + j] + (F[b + j] - F[a + j]) * k; o.X = g(0); o.Y = g(1); o.Z = g(2); let x = g(3), y = g(4), z = g(5), l = Math.hypot(x, y, z); o.rx = x / l; o.ry = y / l; o.rz = z / l; x = g(6); y = g(7); z = g(8); l = Math.hypot(x, y, z); o.ux = x / l; o.uy = y / l; o.uz = z / l; o.fx = o.uy * o.rz - o.uz * o.ry; o.fy = o.uz * o.rx - o.ux * o.rz; o.fz = o.ux * o.ry - o.uy * o.rx; return o; }
  spinAt(s) { const i = Math.floor(s / TL); return i < 0 || i >= this.rings ? 0 : this.spin[i]; }
  /* パネル配置。安全な帯 c を先に決め、その外だけに穴をあけるので、必ず通れる */
  /* レース用の道: 穴もひび割れもない。一般車の群れと加速パネル、傾く区間だけ */
  race() {
    const { r, st, rings: N } = this, car = (i, l, big) => { if (i > 24 && i < N - 14) this.cars.push({ s: (i + .5) * TL, l, big }); }, end = N - 14; let i = 26, gapL = 3, last = -1, tw = st.tw || 0, n = 0; this.safe.fill(NL / 2); this.wid.fill(NL);
    while (i < end) { const d = lerp(st.d[0], st.d[1], i / N) * .62, k = Math.floor(r() * 4), kk = k === last ? (k + 1) % 4 : k; last = kk; n++;
      if (kk === 0) for (let j = 0; j < 3 + d * 3; j++) car(i + j * 3 + r() * 1.4, Math.floor(r() * NL), r() < .25);
      else if (kk === 1) { /* 車の壁: すき間は3〜4車線 */ const w = d > .45 ? 3 : 4; gapL = clamp(gapL + Math.round((r() * 2 - 1) * 3), 0, NL - w); for (let l = 0; l < NL; l++) if (l < gapL || l >= gapL + w) if (r() < .5 + d * .35) car(i + 3 + r() * .9, l, r() < .35); }
      else if (kk === 2) { /* トラックの列のあいだを抜ける */ const a = 1 + Math.floor(r() * (NL - 4)); for (let j = 0; j < 3 + d * 3; j++) { car(i + j * 2, a, r() < .7); car(i + j * 2 + .6, a + 3, r() < .7); } }
      else { /* 互いちがい */ let l = Math.floor(r() * NL); for (let j = 0; j < 3 + d * 3; j++) { car(i + j * 3.4, l, r() < .2); l = (l + 3) % NL;  } }
      i += Math.round(17 + 9 * (1 - d) + r() * 5); if (n % 2) { const l = clamp(Math.floor(r() * NL), 1, NL - 2); for (let j = 0; j < 3; j++) if (i + j < end) this.g[(i + j) * NL + l] = PAD; i += 5; }
    }
    /* 傾く区間は、カーブとカーブの間のまっすぐな所に置く */ for (let k = 0; k < tw; k++) { const q = st.seg[k + 1 < st.seg.length ? k + 1 : 0], a = Math.floor((q.s - 640) / TL), L = 20, om = (k % 2 ? 1 : -1) * (.5 + .3 * st.d[1]); if (a > 30) for (let j = 0; j < L; j++) this.spin[a + j] = om * ss(0, 4, j) * ss(L, L - 4, j); }
  }
  lay() {
    if (!this.st.endless) return this.race();
    const { r, st, rings: N, g } = this, set = (i, l, v) => { if (i >= 0 && i < N && l >= 0 && l < NL) g[i * NL + l] = v; }, inBand = (l, c, w) => Math.abs(l + .5 - c) < w / 2;
    let c = NL / 2 - .5, i = 0, dir = 1, lastP = '', W = NL; const mark = (i, w) => { if (i >= 0 && i < N) { this.safe[i] = c; this.wid[i] = w; } }, step = (q, w) => { c += q; const lo = w / 2, hi = NL - w / 2; if (c < lo) { c = lo * 2 - c; dir = 1; } if (c > hi) { c = hi * 2 - c; dir = -1; } c = clamp(c, lo, hi); mark(i, w); }, D = () => { const p = st.endless ? Math.min(1, i * TL / 14000) : i / N; return lerp(st.d[0], st.d[1], Math.min(1, p * 1.1)); };
    const pad = () => { const l = Math.floor(c); for (let k = 0; k < 2; k++) if (this.get(i + k, l) === 0) set(i + k, l, PAD); }, bag = st.pat.flatMap(([k, n]) => Array(n).fill(k)), start = 30, end = N - 9;
    for (; i < start; i++) mark(i, NL);
    while (i < end) {
      const d = D(), v = lerp(st.v[0], st.v[1], st.endless ? Math.min(1, i * TL / 20000) : i / N), qm = 9.5 / v * TL / LW * (.75 + .45 * d); /* 1枚進む間に、人が無理なく動ける車線数 */
      let k; do k = bag[Math.floor(r() * bag.length)]; while (k === lastP && r() < .85); lastP = k; if (r() < .4) dir = -dir; const w = Math.max(2.4, 4 - 1.7 * d), a = i; c = clamp(c, w / 2, NL - w / 2);
      if (k === 'isle' || k === 'crack' || k === 'twist') {
        const L = Math.round(16 + r() * 10); let left = 0; if (k === 'twist') { const om = dir * (.42 + .4 * d); for (let j = 0; j < L && i + j < N; j++) this.spin[i + j] = om * ss(0, 3, j) * ss(L, L - 3, j); }
        const T = k === 'crack' ? CRACK : HOLE, dens = k === 'twist' ? .12 + .14 * d : .2 + .24 * d; let sh = 0;
        for (let j = 0; j < L && i < end; j++, i++) { if (left-- <= 0) { sh = (r() * 2 - 1) * qm * .8; left = 4 + r() * 5; } step(sh, w); if (j < 1) continue; for (let l = 0; l < NL; l++) if (!inBand(l, c, w + .6) && this.get(i, l) === 0 && r() < dens * .6) { const n = 1 + Math.floor(r() * 3); for (let q = 0; q < n; q++) if (i + q < end && q < L - j) set(i + q, l, T); } }
      } else if (k === 'spiral') { /* 蛇行: 帯だけが残り、端から端へうねる */
        const L = Math.round(18 + 12 * d + r() * 8), sh = qm * (.62 + .3 * d), ww = w + .5; for (let j = 0; j < L && i < end; j++, i++) { const e = ss(0, 4, j); step(dir * sh * e, ww); if (j < 3) continue; for (let l = 0; l < NL; l++) if (!inBand(l, c, ww + 1 + (1 - ss(2, 8, j)) * 6)) set(i, l, HOLE); this.kind[i] = 1; }
      } else if (k === 'gate') { /* 断裂: 横一列に抜け、開いた所だけ通れる */
        const n = 3 + Math.round(d * 2), gap = Math.round(8 - 2.4 * d); for (let q = 0; q < n && i < end - gap; q++) { const go = Math.min(qm * gap * .72, 1.2 + r() * 3.2); for (let j = 0; j < gap; j++, i++) step(dir * go / gap, w); for (let l = 0; l < NL; l++) if (!inBand(l, c, w + .5)) set(i, l, HOLE); mark(i, w); i++; if (r() < .5) dir = -dir; }
      } else if (k === 'strip') { /* 細道 */
        const L = Math.round(12 + 8 * d), f = r() * 6; for (let j = 0; j < L && i < end; j++, i++) { step(Math.sin(j * .5 + f) * qm * .55, w); if (j < 2) continue; for (let l = 0; l < NL; l++) if (!inBand(l, c, w + (j < 5 ? 5 : .4))) set(i, l, HOLE); }
      } else { /* 無人車の群れ */
        const L = Math.round(16 + r() * 8); let sh = 0; for (let j = 0; j < L && i < end; j++, i++) { if (j % 5 === 0) sh = (r() * 2 - 1) * qm * .6; step(sh, w); if (j > 1 && j < L - 2) for (let q = 0; q < (r() < .3 + d * .4 ? 2 : 1); q++) { const l = Math.floor(r() * NL); if (!inBand(l, c, w + 1.2)) this.cars.push({ s: (i + r()) * TL, l, big: r() < .3 }); } }
      }
      if (r() < .75 && i < end - 3) { i++; mark(i - 1, NL); pad(); } const rest = Math.round(4 - 2 * d + r() * 2); for (let j = 0; j < rest && i < end; j++, i++) mark(i, NL); if (a === i) i++;
    }
    for (; i < N; i++) { mark(i, NL); for (let l = 0; l < NL; l++) set(i, l, 0); }
    for (let j = 0; j < N; j++) for (let l = 0; l < NL; l++) if (this.wid[j] < NL && inBand(l, this.safe[j], this.wid[j]) && (this.get(j, l) === HOLE || this.get(j, l) === CRACK)) set(j, l, 0);
    this.cars = this.cars.filter(q => { const i = Math.floor(q.s / TL); return ![0, 1].some(k => this.get(i + k, q.l) === HOLE); });
  }
  pend(i, l, v) { if (i < this.rings && l >= 0 && l < NL) { this.g[i * NL + l] = v; this.dirty = 1; } }
}
if (typeof module !== 'undefined') module.exports = { Track, STAGES };
