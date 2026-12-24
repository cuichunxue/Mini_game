const $ = i => document.getElementById(i), yen = v => '¥' + Math.round(v).toLocaleString('ja-JP');
const N = 88, HV = 2 * L / N, N2 = N * N, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv = $('gl'), fx = $('fx'), fc = fx.getContext('2d');

// ---- 保存 ----
let save = { best: Array(10).fill(0), cash: 0, open: 1, up: {}, mute: false };
try { save = Object.assign(save, JSON.parse(localStorage.getItem('iceball.v1') || '{}')); } catch (e) {}
const store = () => { try { localStorage.setItem('iceball.v1', JSON.stringify(save)); } catch (e) {} };
const SHOP = [
  { id: 'knife', name: '名工のナイフ', text: '氷がきしみにくくなる', cost: 5000 },
  { id: 'pure', name: '純氷の仕入れ', text: '気泡が半分になる', cost: 30000 },
  { id: 'cool', name: '真鍮の保冷台', text: '氷がゆっくり溶ける', cost: 200000 }
];
const GLASS = [
  { name: '小ぶりロック', Ri: .95, H: 1.85, cut: 0 }, { name: '江戸切子', Ri: 1.04, H: 1.9, cut: 1 }, { name: '大ぶり縦彫り', Ri: 1.13, H: 1.95, cut: 2 }
];

// ---- 査定 (形40% 透明度25% グラス20% 滑らかさ15%、5乗で価格へ) ----
// 企画書の例 98/95/100/96 → 97.35点、上限10万円なら約¥87,434
const priceOf = (lv, t) => LEVELS[lv].max * Math.pow(clamp(t, 0, 100) / 100, 5 * (LEVELS[lv].strict || 1));

// ---- 3x3行列 (列優先) ----
const mul = (a, b) => { const r = new Float32Array(9); for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r[c * 3 + i] = a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2]; return r; };
const rotY = a => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)]);
const rotX = a => new Float32Array([1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)]);
const rotZ = a => new Float32Array([Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1]);
const toLocal = (R, v) => [0, 1, 2].map(i => R[i * 3] * v[0] + R[i * 3 + 1] * v[1] + R[i * 3 + 2] * v[2]);
const toWorld = (R, v) => [0, 1, 2].map(i => R[i] * v[0] + R[3 + i] * v[1] + R[6 + i] * v[2]);
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };

// スマホ横向き: 左に氷、右に操作パネル(幅PW)
const PW = 290, land = () => innerHeight <= 500 && innerWidth > innerHeight, midX = () => (innerWidth - (land() ? PW : 0)) / 2;
let rd, G = null, mode = 'title', view = null, now = 0, last = 0, titleTex, thumbQ = [];

// ---- 氷の塊 ----
function newGame(lv, order) {
  const V = LEVELS[lv]; if (G) rd.free(G.tF, G.tT, G.tS, G.tP);
  const T = bake(V.make(), N); if (order.small) for (let i = 0; i < T.length; i++) T[i] += .07;
  const f = new Float32Array(N * N2), s = new Uint8Array(N * N2).fill(95), b = V.block, r = .05;
  const a1 = Math.random() * 6, a2 = Math.random() * 6;
  for (let k = 0, i = 0; k < N; k++) for (let j = 0; j < N; j++) for (let q = 0; q < N; q++, i++) {
    const x = -L + (q + .5) * HV, y = -L + (j + .5) * HV, z = -L + (k + .5) * HV;
    const w = .008 * (Math.sin(x * 7 + a1) * Math.sin(y * 6 + a2) + Math.sin(z * 8 + a2));
    const ax = Math.abs(x) - b + r, ay = Math.abs(y) - b + r, az = Math.abs(z) - b + r;
    const X = Math.max(ax, 0), Y = Math.max(ay, 0), Z = Math.max(az, 0);
    const box = Math.sqrt(X * X + Y * Y + Z * Z) + Math.min(Math.max(ax, ay, az), 0) - r + w;
    f[i] = Math.max(box, -.4);
    if (T[i] < 0 && f[i] > -.012) T[i] = Math.max(T[i], f[i]); // 完成形は塊の内側に収める
  }
  G = { lv, V, order, mult: 1, last: null, T, f, s, melt: 0, time: 0, stress: 0, cracks: [], bub: [], R: mul(rotX(.42), rotY(-.62)), tool: 'knife', pow: 1, guide: true, noLine: false, dirty: null, split: 0, broken: false, met: null, shown: 0, guest: Math.random() * 3 | 0, vel: [0, 0] };
  const nb = save.up.pure ? Math.ceil(V.bub / 2) : V.bub;
  for (let t = 0; t < 4000 && G.bub.length < nb; t++) { // 気泡は完成形の外側〜きわに散らす
    const p = [0, 1, 2].map(() => (Math.random() * 2 - 1) * (b - .1)), e = sample(T, p), R = .03 + Math.random() * .045;
    if (e > R * .2 && e < .34 && G.bub.every(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > .22)) G.bub.push([...p, R]);
  }
  const pts = []; for (let k = 0, i = 0; k < N; k++) for (let j = 0; j < N; j++) for (let q = 0; q < N; q++, i++) if (Math.abs(T[i]) < HV * .5 && (q + j + k) % 2) pts.push(-L + (q + .5) * HV, -L + (j + .5) * HV, -L + (k + .5) * HV);
  G.pts = new Float32Array(pts); G.flow = 0; G.zone = 0; G.kick = [0, 0]; G.mile = 0; clearPile(); curls = []; curl = line = slash = null; pops = []; puffs = [];
  G.tF = rd.vol(N, f); G.tT = rd.vol(N, T); G.tS = rd.vol(N, s, true);
  measure(); G.shown = G.met.price; G.start = G.met.price;
}
// ---- 大包丁: 画面に引いた線がそのまま3Dの切断面になる ----
function planeFrom(a, b) {
  const h = innerHeight, w = innerWidth, dir = ([x, y]) => toLocal(G.R, [((x / w * 2 - 1) * w / h - view[0]) / view[2] * .42, ((1 - y / h * 2) - view[1]) / view[2] * .42, -1]);
  const p = dir(a), q = dir(b), c = toLocal(G.R, [0, 0, 6.2]); let n = unit([p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]), d = n[0] * c[0] + n[1] * c[1] + n[2] * c[2];
  if (d < 0) { n = n.map(v => -v); d = -d; }
  let s = -9; for (let i = 0; i < G.pts.length; i += 3) { const v = G.pts[i] * n[0] + G.pts[i + 1] * n[1] + G.pts[i + 2] * n[2]; if (v > s) s = v; } // 完成形の一番外
  s += HV * .5; const dip = s - d, snap = G.guide && dip < .11 && dip > -.13; return { n, d: snap ? s : d, dip, snap };
}
function cleave(a, b) {
  const { n, d, dip, snap } = planeFrom(a, b), { f, s, melt } = G; if (dip > .42) { say('深すぎます。氷の角をねらって。', 2); snd.low(); return; }
  let cnt = 0, c = [0, 0, 0]; if (!G.tP) G.tP = rd.vol(N, f); else rd.patch(G.tP, N, f, false, [0, 0, 0, N - 1, N - 1, N - 1]);
  for (let k = 0, i = 0; k < N; k++) for (let j = 0; j < N; j++) for (let q = 0; q < N; q++, i++) {
    const x = -L + (q + .5) * HV, y = -L + (j + .5) * HV, z = -L + (k + .5) * HV, e = x * n[0] + y * n[1] + z * n[2] - d; if (e < -.4) continue;
    if (e > 0 && f[i] + melt < 0) { cnt++; c[0] += x; c[1] += y; c[2] += z; }
    if (e - melt > f[i]) { f[i] = e - melt; if (Math.abs(e) < HV * 2.5) s[i] = 55; } // 一太刀の断面は澄んでいる
  }
  G.dirty = [0, 0, 0, N - 1, N - 1, N - 1]; if (cnt < 25) { snd.burst(5200, 1, .15, .12); return; }
  c = c.map(v => v / cnt); const wn = toWorld(G.R, n), w = toWorld(G.R, c), big = clamp(cnt / 14000, .12, 1);
  G.piece = { n, d, c, w, R: G.R.slice(), v: [wn[0] * 1.05, wn[1] * .9 + 1.5, wn[2] * 1.2 + .5], ax: unit([-wn[1] + .2, wn[0], wn[0] * .4]), sp: 2.2 + 2.6 * (1 - big), t: 0, big };
  G.cut = true; G.lt = .05; G.kick = [wn[0] * -.10 * big, wn[1] * .10 * big]; shake = .012 + .02 * big; punch = .045 * big + .015; hold = calm ? 0 : .06 + .05 * big; slash = { a, b, t: 0, snap };
  snd.cleave(snap); try { navigator.vibrate?.(snap ? [18, 30, 12] : 28); } catch (e) {} const p = toScreen(w); spray(p[0], p[1], 10 + big * 22, 420, 1.1); mist(p[0], p[1], 6 + big * 8);
  if (snap) { G.nice = (G.nice || 0) + 1; addFlow(.16); pop(p, G.nice > 1 ? `ぴたり ×${G.nice}` : 'ぴたり'); } else { G.nice = 0; addFlow(.05); if (dip > .11 || (!G.guide && dip > .02)) { pop(p, '削りすぎ', true); snd.creak(); } }
  addStress(9 + 8 * big, c.map((v, i) => v - n[i] * .2), n);
}
function toScreen(w) { const k = 6.2 / (6.2 - w[2]) / (6.2 * .42) * view[2] * innerHeight / 2; return [innerWidth / 2 + view[0] * innerHeight / 2 + w[0] * k, innerHeight / 2 * (1 - view[1]) - w[1] * k]; }
function stepPiece(dt) {
  const q = G.piece; if (!q) return; q.t += dt; q.v[1] -= 7.5 * dt; q.w = q.w.map((v, i) => v + q.v[i] * dt); const a = q.sp * dt, [x, y, z] = q.ax, c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  q.R = mul(new Float32Array([c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k]), q.R);
  if (q.w[1] < -1.5) { const p = toScreen(q.w); spray(p[0], Math.min(p[1], floorY()), 16 + q.big * 30, 420, 1.5); mist(p[0], floorY(), 8); snd.burst(300, .8, .35, .1); snd.pick(1); shake = Math.max(shake, .008 * q.big + .004); G.piece = null; }
}
// ---- 冴え: 途切れず削るほど溜まり、満ちると刃が軽くなる ----
function addFlow(v) {
  if (G.zone > 0) return; const o = G.flow; G.flow = Math.min(1, G.flow + v); if ((o * 10 | 0) !== (G.flow * 10 | 0)) snd.note(G.flow * 10 | 0);
  if (G.flow >= 1) { G.zone = 7; G.stress = 0; punch = .05; snd.chime(5); say('冴えた！ 7秒間、刃が軽く、氷がきしまない。', 3); }
}
let shake = 0, punch = 0, hold = 0, slash = null, pops = [], puffs = [], curls = [], curl = null, line = null;
const floorY = () => innerHeight * (innerWidth < innerHeight ? .725 : .74);
function pop(p, text, bad) { pops.push({ x: clamp(p[0], 80, innerWidth - 80), y: clamp(p[1], land() ? 60 : 210, innerHeight * .66), text, bad, t: 0 }); }
function mist(x, y, n) { if (calm) return; for (let i = 0; i < n && puffs.length < 40; i++) puffs.push({ x, y, vx: (Math.random() - .5) * 190, vy: -Math.random() * 90, r: 14 + Math.random() * 26, t: 0 }); }
const pile = document.createElement('canvas'); let pileOn = 0;
function clearPile() { pile.width = innerWidth; pile.height = 90; pileOn = 0; }
function sample(a, p) { // 三線形補間
  const x = clamp((p[0] + L) / HV - .5, 0, N - 1.001), y = clamp((p[1] + L) / HV - .5, 0, N - 1.001), z = clamp((p[2] + L) / HV - .5, 0, N - 1.001);
  const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, o = k * N2 + j * N + i;
  const q = o => mix(mix(a[o], a[o + 1], u), mix(a[o + N], a[o + N + 1], u), v);
  return mix(q(o), q(o + N2), w);
}
const grad = (a, p, e) => unit([sample(a, [p[0] + e, p[1], p[2]]) - sample(a, [p[0] - e, p[1], p[2]]), sample(a, [p[0], p[1] + e, p[2]]) - sample(a, [p[0], p[1] - e, p[2]]), sample(a, [p[0], p[1], p[2] + e]) - sample(a, [p[0], p[1], p[2] - e])]);

const PICK_R = [.32, .46, .58], KNIFE_R = [.27, .37, .46];
// 工具を1回当てる。p:当たった点 n:法線 (ローカル) → 削れた体積
function stamp(p, n) {
  const { f, T, s, pow, tool, melt } = G, cloth = tool === 'cloth', pick = tool === 'pick';
  const R = cloth ? .40 : pick ? PICK_R[pow] : KNIFE_R[pow] * (G.zone > 0 ? 1.3 : 1);
  const depth = pick ? [.14, .28, .40][pow] : [.07, .14, .23][pow];
  const over = pick ? [.008, .03, .09][pow] : [.001, .009, .05][pow]; // 完成線をどこまで割り込めるか
  const lo = p.map(v => clamp(Math.floor((v - R + L) / HV - .5), 1, N - 2)), hi = p.map(v => clamp(Math.ceil((v + R + L) / HV - .5), 1, N - 2));
  let vol = 0; const a = Math.random() * 6;
  for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let q = lo[0]; q <= hi[0]; q++) {
    const dx = -L + (q + .5) * HV - p[0], dy = -L + (j + .5) * HV - p[1], dz = -L + (k + .5) * HV - p[2], r2 = (dx * dx + dy * dy + dz * dz) / (R * R);
    if (r2 >= 1) continue; const i = k * N2 + j * N + q, old = f[i];
    if (cloth) {
      if (Math.abs(old + melt) > .13) continue; const w = 1 - r2, k1 = [.45, .7, 1][pow];
      s[i] = Math.max(0, s[i] - 105 * w * k1);
      const av = (f[i - 1] + f[i + 1] + f[i - N] + f[i + N] + f[i - N2] + f[i + N2]) / 6;
      let v = old + (av - old) * w * [.25, .5, .8][pow] + (pow === 2 ? .0012 * w : 0);
      const e = T[i] - melt; if (Math.abs(v - e) < .035) v += (e - v) * w * .4; // なじませる
      f[i] = Math.max(v, old); continue; // 磨いても氷は増えない
    }
    const h = dx * n[0] + dy * n[1] + dz * n[2];
    const jag = pick ? .022 * Math.sin(dx * 38 + a) * Math.sin(dy * 33 + a * 2) * Math.sin(dz * 41 + 1) : .004 * Math.sin((dx * n[1] - dy * n[0] + dz) * 60 + a);
    let S = Math.min(h + depth * (1 - r2) + jag, R * (1 - Math.sqrt(r2)));
    if (G.guide) S = Math.min(S, T[i] + over);
    S -= melt;
    if (S > old) { f[i] = S; if (old < 0) vol += (clamp(S, -HV, HV) - clamp(old, -HV, HV)) / HV / 2; if (S > -HV * 2.2) s[i] = pick ? 215 : [120, 165, 200][pow]; }
  }
  const d = G.dirty; G.dirty = d ? [0, 1, 2].map(i => Math.min(d[i], lo[i])).concat([0, 1, 2].map(i => Math.max(d[3 + i], hi[i]))) : [...lo, ...hi];
  return vol;
}
function measure() { // 実際の3D形状から品質を測る
  const { f, T, s, melt, V } = G; let vt = 0, ex = 0, df = 0, fr = 0, fn = 0; const K = 1 / HV;
  for (let i = 0; i < f.length; i++) {
    const a = f[i] + melt, b = T[i]; if (a > HV && b > HV) continue;
    const oa = clamp(.5 - a * K, 0, 1), ob = clamp(.5 - b * K, 0, 1); vt += ob;
    if (oa > ob) ex += oa - ob; else df += ob - oa;
    if (a > -HV && a < HV * .5) { fr += s[i]; fn++; }
  }
  const shape = 100 * clamp((vt - df * 2.2) / (vt + ex * 1.1), 0, 1), frost = fn ? fr / fn / 255 : 1;
  G.bub = G.bub.filter(q => sample(f, q) + melt < .0);
  const clear = clamp(100 - G.bub.length * 2.6 - G.cracks.length * 11 - frost * 14, 0, 100), sm = clamp(100 - frost * 78, 0, 100);
  const m = G.met = { shape, clear, clearRaw: clamp(clear + frost * 14, 0, 100), sm, over: df / vt }; m.rows = scoreRows(G.order, V, m, 100, G.time); m.price = bonus(priceOf(G.lv, sumRows(m.rows)));
}
const bonus = p => Math.min(LEVELS[G.lv].max, p * (G.noLine ? 1.1 : 1)); // 線なしで仕上げたら10%増し

const seen = new Uint8Array(N * N2), queue = new Int32Array(N * N2);
function dropLoose() { // 本体から切り離された欠片は落とす
  const { f, T, melt } = G; let c = 0; for (let i = 0; i < f.length; i++) if (T[i] + Math.max(f[i], -.3) < T[c] + Math.max(f[c], -.3)) c = i;
  if (f[c] + melt >= 0) return; seen.fill(0); let a = 0, b = 0, n = 0; queue[b++] = c; seen[c] = 1;
  while (a < b) { const i = queue[a++]; for (const d of [1, -1, N, -N, N2, -N2]) { const j = i + d; if (j >= 0 && j < f.length && !seen[j] && f[j] + melt < 0) { seen[j] = 1; queue[b++] = j; } } }
  for (let i = 0; i < f.length; i++) if (!seen[i] && f[i] + melt < 0) { f[i] = HV * .7 - melt; n++; }
  if (n) { G.dirty = [0, 0, 0, N - 1, N - 1, N - 1]; if (n > 12) { spray(midX(), innerHeight * .5, 8, 260, 1.5); snd.pick(0); } }
}
function hitIce(ex, ey) { // 画面座標 → 氷の表面
  const o = view, w = innerWidth, h = innerHeight, ux = ((ex / w * 2 - 1) * w / h - o[0]) / o[2], uy = ((1 - ey / h * 2) - o[1]) / o[2];
  const d = toLocal(G.R, unit([ux * .42, uy * .42, -1])), c = toLocal(G.R, [0, 0, 6.2]); let t = 4.2;
  for (let i = 0; i < 160 && t < 8.4; i++) {
    const p = [0, 1, 2].map(k => c[k] + d[k] * t), out = Math.max(...p.map(Math.abs)) - L * .985;
    const v = out > 0 ? out + .01 : sample(G.f, p) + G.melt; if (out <= 0 && v < .004) return { p, d }; t += Math.max(v * .8, .006);
  }
  return null;
}

// ---- 破片 ----
let chips = [];
function spray(x, y, n, sp, big = 1) {
  if (calm) n = Math.ceil(n / 4);
  for (let i = 0; i < n && chips.length < 260; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = sp * (.3 + Math.random()), r = (1.5 + Math.random() * Math.random() * 11) * big; chips.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, a: Math.random() * 6, w: (Math.random() - .5) * 14, l: 1, p: Array.from({ length: 5 }, (_, k) => [k / 5 * 6.28, .5 + Math.random() * .6]) }); }
}
function drawChips(dt) {
  const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  if (fx.width !== (W * d | 0) || fx.height !== (H * d | 0)) { fx.width = W * d | 0; fx.height = H * d | 0; }
  fc.setTransform(d, 0, 0, d, 0, 0); fc.clearRect(0, 0, W, H); const floor = floorY();
  for (const c of chips) {
    c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt; c.l -= dt * .75;
    if (c.y > floor && c.vy > 0 && !c.b && ['carve', 'last'].includes(mode)) { // 台に積もる
      c.b = 1; const g = pile.getContext('2d'), far = Math.random(), py = 24 + far * 58; c.r *= .55 + far * .6; c.x += (midX() - c.x) * (.25 + (1 - far) * .25); pileOn++; if (Math.random() < .7) { g.save(); g.translate(c.x, py); g.rotate(c.a); for (const [m, col] of [[5, '#a8cfdc'], [3, '#eefaff']]) { g.beginPath(); for (const [a, r] of c.p.slice(0, m)) g.lineTo(Math.cos(a) * r * c.r * .9, Math.sin(a) * r * c.r * .7); g.closePath(); g.fillStyle = col; g.fill(); } g.restore(); c.l = 0; continue; }
    }
    if (c.y > floor && c.vy > 0) { c.vy *= -.35; c.vx *= .6; c.w *= .4; c.y = floor; }
    fc.save(); fc.translate(c.x, c.y); fc.rotate(c.a); fc.globalAlpha = clamp(c.l * 1.6, 0, .9); fc.beginPath(); for (const [a, r] of c.p) fc.lineTo(Math.cos(a) * r * c.r, Math.sin(a) * r * c.r); fc.closePath(); fc.fillStyle = '#bfe3ee'; fc.fill(); fc.beginPath(); fc.moveTo(0, 0); for (const [a, r] of c.p.slice(0, 3)) fc.lineTo(Math.cos(a) * r * c.r, Math.sin(a) * r * c.r); fc.closePath(); fc.fillStyle = '#ffffff'; fc.fill(); fc.restore();
  }
  chips = chips.filter(c => c.l > 0 && c.x > -40 && c.x < W + 40);
}

// 薄く巻いて落ちる削りくず
function feedCurl(x, y, pw) {
  if (!curl) curl = { x, y, len: 0, w: 3 + pw * 2.5, dir: 0 }; const dx = x - curl.x, dy = y - curl.y, l = Math.hypot(dx, dy); if (l > 1) curl.dir = Math.atan2(dy, dx);
  curl.x = x; curl.y = y; curl.len += Math.min(l, 40); if (curl.len > 250) dropCurl();
}
function dropCurl() { if (curl && curl.len > 45 && curls.length < 24) { const a = curl.dir; curls.push({ ...curl, vx: -Math.cos(a) * 60 + (Math.random() - .5) * 120, vy: -190 - Math.random() * 90, a: 0, vr: (Math.random() - .5) * 9 }); } curl = null; }
function drawCurl(c, a) { // 螺旋にほどける薄いリボン
  const n = Math.min(64, 14 + c.len / 4 | 0), turns = c.len / 46, r0 = 5 + c.w * .7, L1 = 10 + c.len * .26; fc.save(); fc.translate(c.x, c.y); fc.rotate(c.dir + Math.PI + a); fc.lineCap = 'round'; fc.lineJoin = 'round';
  for (const [w, col, o] of [[c.w * .75 + 2, '#5f97aa88', 1], [c.w * .75, '#d9f1f8c8', 0], [c.w * .22, '#ffffff', -.8]]) { fc.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n, q = t * turns * 6.283, r = r0 * (1 + t * .5); fc.lineTo(t * L1 + Math.sin(q) * r, -r + Math.cos(q) * r * .85 - t * L1 * .25 + o); } fc.lineWidth = w; fc.strokeStyle = col; fc.stroke(); }
  fc.restore();
}
function drawFeel(dt) {
  const fy = floorY(); if (pileOn && ['carve', 'last'].includes(mode)) fc.drawImage(pile, 0, fy - 62);
  for (const q of puffs) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= .97; q.r += dt * 46; const a = clamp(.30 * (1 - q.t / .9), 0, 1), g = fc.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r); g.addColorStop(0, `rgba(222,243,250,${a})`); g.addColorStop(1, 'rgba(222,243,250,0)'); fc.fillStyle = g; fc.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); } puffs = puffs.filter(q => q.t < .9);
  if (curl) drawCurl(curl, 0);
  for (const c of curls) { c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.vr * dt; drawCurl(c, c.a); if (c.y > fy && c.vy > 0) c.dead = true; } curls = curls.filter(c => !c.dead);
  if (slash) { slash.t += dt; const k = slash.t / .28; if (k > 1) slash = null; else lineAcross(slash.a, slash.b, 7 * (1 - k), slash.snap ? '#a9e4f3' : '#ffffff', 1 - k); }
  if (line) { const l = Math.hypot(line.b[0] - line.a[0], line.b[1] - line.a[1]); if (l > 24) { const q = planeFrom(line.a, line.b), red = q.dip > .11 || (!G.guide && q.dip > .02); lineAcross(line.a, line.b, q.snap ? 5 : 3, red ? '#ff8a73' : q.snap ? '#a9e4f3' : '#ffffff', 1); if (q.snap && !line.s) snd.tick(); line.s = q.snap; } }
  if (G?.zone > 0 && mode === 'carve') { const g = fc.createRadialGradient(midX(), innerHeight * .46, innerHeight * .28, midX(), innerHeight * .46, innerHeight * .62), a = .34 * Math.min(1, G.zone); g.addColorStop(0, 'rgba(169,228,243,0)'); g.addColorStop(1, `rgba(169,228,243,${a})`); fc.fillStyle = g; fc.fillRect(0, 0, innerWidth, innerHeight); }
  for (const p of pops) { p.t += dt; const k = p.t / 1.1, s = p.t < .12 ? .6 + p.t / .12 * .5 : 1.1 - Math.min(.1, (p.t - .12) * .6); fc.save(); fc.globalAlpha = clamp(2.4 - k * 2.4, 0, 1); fc.translate(p.x, p.y - 46 * k); fc.scale(s, s); fc.font = '800 30px "Shippori Mincho B1","Hiragino Mincho ProN",serif'; fc.textAlign = 'center'; fc.lineWidth = 6; fc.strokeStyle = '#24090ad0'; fc.lineJoin = 'round'; fc.strokeText(p.text, 0, 0); fc.fillStyle = p.bad ? '#ff8a73' : '#e6f9ff'; fc.fillText(p.text, 0, 0); fc.restore(); } pops = pops.filter(p => p.t < 1.1);
}
function lineAcross(a, b, w, c, al) { const d = Math.atan2(b[1] - a[1], b[0] - a[0]), e = 40; fc.save(); fc.globalAlpha = al; fc.lineCap = 'round'; for (const [q, col] of [[w + 5, '#24090a88'], [w, c]]) { fc.beginPath(); fc.moveTo(a[0] - Math.cos(d) * e, a[1] - Math.sin(d) * e); fc.lineTo(b[0] + Math.cos(d) * e, b[1] + Math.sin(d) * e); fc.lineWidth = q; fc.strokeStyle = col; fc.stroke(); } fc.restore(); }

// ---- 操作 ----
const ptr = new Map(); let act = null, sayT = 0;
function say(t, s = 3) { $('say').textContent = t; $('say').style.opacity = 1; sayT = s; }
function turn(dx, dy) { G.R = mul(mul(rotX(dy), rotY(dx)), G.R); }
function strike(x, y, speed = .5) {
  const h = hitIce(x, y); if (!h) { G.touch = null; return false; }
  const { p } = h; let n = grad(G.f, p, .05); const nt = grad(G.T, p, .06);
  if (G.guide && G.tool !== 'cloth') n = unit(n.map((v, i) => v + nt[i] * .7));
  if (n[0] * h.d[0] + n[1] * h.d[1] + n[2] * h.d[2] > .1) n = h.d.map(v => -v);
  const vol = stamp(p, n), pw = G.pow; G.touch = p; G.touchR = G.tool === 'cloth' ? .40 : G.tool === 'pick' ? PICK_R[pw] : KNIFE_R[pw] * (G.zone > 0 ? 1.3 : 1);
  if (G.tool === 'cloth') { snd.wipe(); if (Math.random() < .3) snd.ping(1500 + G.met.sm * 14 + Math.random() * 90, .012, .12); return true; }
  if (vol > 3) {
    G.cut = true;
    if (G.tool === 'pick') { const w = toWorld(G.R, n); G.kick = [-w[0] * .03 * (pw + 1), w[1] * .03 * (pw + 1)]; shake = .006 + pw * .005; punch = .012 + pw * .01; mist(x, y, 3 + pw * 2); addFlow(.05); snd.pick(pw); spray(x, y, 14 + pw * 9, 420 + pw * 160, 1.25 + pw * .3); try { navigator.vibrate?.(18 + pw * 14); } catch (e) {} }
    else { snd.scrape(speed, pw, G.flow); snd.shave(pw); addFlow(.0065); feedCurl(x, y, pw); spray(x, y, 1 + pw + Math.min(3, vol / 120), 240 + pw * 110, .55 + pw * .2); }
    const cold = 1 + clamp(-temp() / 15, 0, 1) * .5;
    addStress((G.tool === 'pick' ? [4, 10, 21] : [.2, .5, 2.6])[pw] * cold * (save.up.knife ? .65 : 1) * (G.lv >= 8 ? 1.2 : 1), p, n);
  }
  return true;
}
const temp = () => Math.min(0, -15 + G.time / G.V.time * 15);
function addStress(v, p, n) {
  if (G.zone > 0) return;
  const b = G.stress; G.stress += v;
  if (b < 62 && G.stress >= 62) { snd.creak(); say('氷がきしんでいます。少し休ませて。', 2); }
  if (G.stress < 100) return;
  const t = unit([Math.random() - .5, Math.random() - .5, Math.random() - .5]), k = t[0] * n[0] + t[1] * n[1] + t[2] * n[2], m = unit(t.map((q, i) => q - n[i] * k * .9)); // 当てた方向に沿う割れ面
  G.cracks.push({ p: p.map((q, i) => q - n[i] * .12), n: m, r: .02, to: .55 + Math.random() * .25 }); G.stress = 48; G.flow = 0; G.nice = 0; shake = .03;
  try { navigator.vibrate?.([40, 30, 60]); } catch (e) {}
  if (G.cracks.length >= 3) shatter(p, m); else { snd.crack(); say(G.cracks.length === 1 ? 'ひびが入りました。あと2回で割れます。' : 'もう限界です。次は真っ二つ。', 3); }
  measure();
}
function shatter(p, m) {
  G.cracks = [{ p: p.map(q => q * .25), n: m, r: 1.6, to: 1.6 }]; G.broken = true; G.touch = null; G.piece = null; line = null; dropCurl(); act = null; snd.smash(); spray(midX(), innerHeight * .45, 70, 700, 1.8);
  say('割れてしまいました……', 3); setTimeout(() => { if ((mode === 'carve' || mode === 'last') && G.broken) judge(); }, 1900);
}
cv.addEventListener('pointerdown', e => {
  snd.init(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (mode === 'pour' || mode === 'title') { act = 'tilt'; return; }
  if (mode === 'last') { cutNow(); return; }
  if (mode !== 'carve' || G.broken) return;
  if (ptr.size > 1 || G.tool === 'turn' || e.button === 2) { line = null; act = 'turn'; G.touch = null; return; }
  if (G.tool === 'cleave') { act = 'line'; line = { a: [e.clientX, e.clientY], b: [e.clientX, e.clientY] }; return; }
  act = strike(e.clientX, e.clientY) ? (G.tool === 'pick' ? 'tap' : 'cut') : 'turn';
});
cv.addEventListener('pointermove', e => {
  const o = ptr.get(e.pointerId); if (!o) return; const x = e.clientX, y = e.clientY, dx = x - o[0], dy = y - o[1];
  if (act === 'turn') { const k = .0085 / (ptr.size || 1); turn(dx * k, dy * k); G.vel = [dx * k, dy * k]; ptr.set(e.pointerId, [x, y]); }
  else if (act === 'line' && line) { line.b = [x, y]; ptr.set(e.pointerId, [x, y]); }
  else if (act === 'tilt') { if (S) { S.tv[0] += dx * .006; S.tv[1] += dy * .004; } ptr.set(e.pointerId, [x, y]); }
  else if (act === 'cut' && mode === 'carve') {
    const l = Math.hypot(dx, dy), step = clamp(innerHeight * .021, 13, 22); if (l < step) return;
    const n = Math.min(7, l / step | 0); for (let i = 1; i <= n && act === 'cut'; i++) strike(o[0] + dx * i / n, o[1] + dy * i / n, clamp(l / 70, .1, 1)); ptr.set(e.pointerId, [x, y]);
  }
});
const up = e => { ptr.delete(e.pointerId); if (line) { const q = line; line = null; if (e.type === 'pointerup' && mode === 'carve' && !G.broken && Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) > 50) cleave(q.a, q.b); } dropCurl(); if (!ptr.size) { act = null; if (G) G.touch = null; } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (mode === 'carve') { e.preventDefault(); turn(e.deltaX * .003 + (e.shiftKey ? e.deltaY * .003 : 0), e.shiftKey ? 0 : e.deltaY * .003); } }, { passive: false });
addEventListener('keydown', e => {
  if (mode === 'last' && (e.key === ' ' || e.key === 'Enter') && G.last?.on) { e.preventDefault(); if (!e.repeat) cutNow(); return; }
  if (mode !== 'carve') return; const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key];
  if (k) { turn(...k); e.preventDefault(); } const t = ['cleave', 'pick', 'knife', 'cloth', 'turn'][+e.key - 1]; if (t) setTool(t); const p = { q: 0, w: 1, e: 2 }[e.key]; if (p >= 0) setPow(p);
});
const press = (box, k, v) => document.querySelectorAll(`#${box} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(v)));
function setTool(t) { G.tool = t; G.touch = null; line = null; $('power').style.opacity = t === 'cleave' || t === 'turn' ? .45 : 1; press('tools', 't', t); say({ cleave: '氷を横切る線を引いて、角をスパッと落とす。線が青く光れば、ぴたり。', pick: 'タップで大きく欠く。きしみに注意。', knife: '氷をなぞって削る。', cloth: 'くるくる磨くと、くもりが取れて透き通る。', turn: '氷を360°回す。氷の外をなぞっても回せます。' }[t], 2.5); }
function setPow(p) { G.pow = p; press('power', 'p', p); }
$('tools').onclick = e => { const b = e.target.closest('button'); if (b) setTool(b.dataset.t); };
$('power').onclick = e => { const b = e.target.closest('button'); if (b) { setPow(+b.dataset.p); say(['弱：線でぴたりと止まる仕上げ用', '中：線を少し割り込むことがある', '強：早いが、削りすぎと割れに注意'][G.pow], 2.5); } };
$('bguide').onclick = () => { G.guide = !G.guide; $('bguide').setAttribute('aria-pressed', G.guide); if (G.guide) G.noLine = false; else if (G.time < 6) G.noLine = true; say(G.guide ? '完成線を表示。弱い力なら線で止まります。' : G.noLine ? '完成線なし。このまま仕上げれば査定10%増し。' : '完成線を消しました。', 3); };

// ---- 画面遷移 ----
function show(id) { for (const s of ['title', 'order', 'carve', 'last', 'serve', 'judge']) $(s).classList.toggle('on', s === id); }
function start(lv) {
  snd.init(); newGame(lv, pickOrder(lv, lv === 0 && !save.best[0])); S = null; chips = []; const o = G.order;
  mode = 'order'; show('order'); $('oguest').innerHTML = guestSVG(G.guest, o.id === 'haste' ? 1 : 2); $('osay').textContent = `「${o.say}」`; $('ohow').textContent = o.how + (o.w[4] ? `（目安 ${hasteLimit(G.V)}秒）` : ''); $('otag').textContent = o.tag;
  $('obars').innerHTML = scoreRows(o, G.V, G.met, 0, 0).map(([n, , w]) => `<div><span>${n}</span><i style="--w:${w / .65 * 100}%"></i><b>${Math.round(w * 100)}%</b></div>`).join('');
  $('third').textContent = o.id === 'rough' ? '荒々しさ' : '滑らかさ'; $('ordtag').textContent = '注文：' + o.tag; hudT = 0;
  $('lvname').textContent = `レベル${lv + 1}　${G.V.name}`; $('kind').textContent = G.V.kind; $('bguide').setAttribute('aria-pressed', true); setPow(1); setTool('cleave');
}
$('bbegin').onclick = () => { mode = 'carve'; show('carve'); say('氷を横切る線を引いて、角をスパッと落とす。指2本か「回す」で向きを変えられます。', 6); };
function home() { mode = 'title'; S = titleScene(); show('title'); renderLevels(); }
let S = null; // グラスの場面
const scene = o => Object.assign({ glass: GLASS[1], ice: [0, 6, 0], iv: 0, tilt: [0, 0], tv: [0, 0], rip: 0, level: .22, pour: 0, line: 1.05, R: rotY(0), yaw: 0 }, o);
function titleScene() { return scene({ level: 1.0, ice: [0, 1.12, 0], glass: GLASS[1], title: true }); }

$('bquit').onclick = home;
$('bdone').onclick = () => {
  if (G.broken) return; dropLoose(); upload(); measure();
  if (G.met.price < G.V.max * .02 && !G.sure) { G.sure = true; say('まだほとんど四角いままです。出すならもう一度「完成」を。', 4); return; }
  if (G.met.price >= G.V.max * .3) offerLast(); else toGlass();
};
function toGlass() {
  let y0 = 9, y1 = -9, r = 0; const f = G.f; // 仕上がり寸法
  for (let k = 0, i = 0; k < N; k++) for (let j = 0; j < N; j++) for (let q = 0; q < N; q++, i++) if (f[i] + G.melt < 0) { const x = -L + (q + .5) * HV, y = -L + (j + .5) * HV, z = -L + (k + .5) * HV; y0 = Math.min(y0, y); y1 = Math.max(y1, y); r = Math.max(r, x * x + z * z); }
  G.ext = { y0, y1, r: Math.sqrt(r) + HV * .4 };
  mode = 'glass'; show('serve'); $('glassbox').hidden = false; $('glassbox').style.display = ''; $('pourbox').style.display = 'none'; $('svh').textContent = 'グラスを選ぶ'; $('svp').textContent = '縁に少しだけ余裕がある一杯が美しい。';
  $('glasses').innerHTML = GLASS.map((g, i) => `<button class="on2" data-g="${i}">${g.name}<small>${fits(i) ? '' : '入りません'}</small></button>`).join('');
  S = scene({}); pickGlass([1, 2, 0].find(fits) ?? 2);
}
// ---- 最後の一削り: 揺れる刃が氷の「目」に重なった瞬間に切る ----
function offerLast() {
  mode = 'last'; act = null; G.touch = null; const win = clamp(12 - G.cracks.length * 3 - G.lv * .4, 4, 12), w2 = win * Math.PI / 180;
  G.last = { on: false, win: w2, eye: (Math.random() * 2 - 1) * .55, t: 0, ang: -1.1, end: 0 };
  show('last'); $('lask').style.display = ''; $('lh').textContent = '最後の一削り'; $('lp').textContent = `いまの見立ては ${yen(G.met.price)}。成功で2倍、外せば真っ二つで¥0。${G.cracks.length ? 'ひびのぶん、狙える幅が狭まっています。' : ''}`;
}
$('bsafe').onclick = () => toGlass();
$('bdare').onclick = () => { snd.init(); snd.creak(); G.last.on = true; G.last.t = 0; $('lask').style.display = 'none'; $('lh').textContent = '重なった瞬間にタップ'; $('lp').textContent = '白い刃が、青く光る氷の目に重なるときを狙う。'; };
function cutNow() {
  const l = G.last; if (!l?.on || l.end || l.t < .5) return; l.on = false; l.end = .001; l.win0 = Math.abs(l.ang - l.eye) <= l.win;
  const n = toLocal(G.R, [Math.cos(l.ang), -Math.sin(l.ang), 0]);
  if (l.win0) {
    G.mult = 2; if (G.order.id !== 'rough') { G.s.fill(0); G.dirty = [0, 0, 0, N - 1, N - 1, N - 1]; } upload(); measure(); // 一太刀で表面のくもりが消える
    snd.burst(5200, .9, .5, .35); snd.chime(5); spray(midX(), innerHeight * .46, 26, 520, .9); $('lh').textContent = '決まった！ 価格2倍'; $('lp').textContent = '氷が鳴いた。見事な一太刀です。'; try { navigator.vibrate?.(25); } catch (e) {}
    const run = G; setTimeout(() => { if (mode === 'last' && G === run) toGlass(); }, 1700);
  } else { $('lh').textContent = '目を外した……'; $('lp').textContent = `ずれは ${Math.round(Math.abs(l.ang - l.eye) * 57.3)}°。許されるのは ${Math.round(l.win * 57.3)}°まででした。`; shatter([0, 0, 0], n); }
}
function stepLast(dt) {
  const l = G.last; if (l.on) { l.t += dt; l.ang = -1.1 * Math.cos(l.t * 2.5); } if (l.end) l.end += dt; // 往復 約2.5秒
  if (G.broken) G.split = Math.min(.3, G.split + dt * (.55 - G.split)); upload();
}
function drawLast() {
  const l = G.last; if (!l || (!l.on && !l.end)) return; const v = view, h = innerHeight, cx = innerWidth / 2 + v[0] * h / 2, cy = h / 2 * (1 - v[1]), R = 1.32 / (6.2 * .42) * v[2] * h / 2, a = l.end ? clamp(1 - l.end * 1.2, 0, 1) : 1;
  if (a <= 0) return; fc.save(); fc.translate(cx, cy); fc.globalAlpha = a; fc.lineCap = 'round';
  fc.fillStyle = '#a9e4f359'; for (const s of [0, Math.PI]) { fc.beginPath(); fc.moveTo(0, 0); fc.arc(0, 0, R, -Math.PI / 2 + l.eye - l.win + s, -Math.PI / 2 + l.eye + l.win + s); fc.closePath(); fc.fill(); }
  const ray = (an, r, w, c) => { fc.strokeStyle = c; fc.lineWidth = w; fc.beginPath(); fc.moveTo(Math.sin(an) * r, -Math.cos(an) * r); fc.lineTo(-Math.sin(an) * r, Math.cos(an) * r); fc.stroke(); };
  ray(l.eye, R, 2, '#a9e4f3'); ray(l.ang, R * 1.12, 9, '#24090a99'); ray(l.ang, R * 1.12, 5, '#ffffff'); fc.restore();
}
const ratio = i => G.ext.r / GLASS[i].Ri, fits = i => ratio(i) <= .995 || (i === 2 && GLASS.every(g => G.ext.r / g.Ri > .995));
const glassFit = i => clamp(100 - Math.max(0, Math.abs(ratio(i) - (G.order.small ? .80 : .87)) - .035) * 330, 0, 100);
function pickGlass(i) { G.glass = i; S.glass = GLASS[i]; S.ice = [0, 2.75 - G.ext.y0 * .2, 0]; press('glasses', 'g', i); snd.clink(.35); }
$('glasses').onclick = e => { const b = e.target.closest('button'); if (b) { const i = +b.dataset.g; if (fits(i)) pickGlass(i); else { $('svp').textContent = '氷が縁につかえて入りません。'; snd.low(); } } };
$('bdrop').onclick = () => { mode = 'pour'; S.drop = true; S.iv = 0; $('glassbox').style.display = 'none'; $('pourbox').style.display = ''; $('bserve').disabled = true; $('svh').textContent = 'ウイスキーを注ぐ'; $('svp').textContent = '金の線でぴたりと止める。画面をなぞるとグラスが揺れます。'; S.pour = 1; };
const pour = on => { if (mode !== 'pour' || !S) return; S.on = on && S.level < 1.62; S.pour = S.on ? 2 : 1; snd.pour(S.on); if (S.on) $('bserve').disabled = false; };
$('bpour').addEventListener('pointerdown', e => { snd.init(); try { $('bpour').setPointerCapture(e.pointerId); } catch (x) {} pour(true); });
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) $('bpour').addEventListener(k, () => pour(false));
$('bpour').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) pour(true); } }); $('bpour').addEventListener('keyup', () => pour(false)); $('bpour').addEventListener('contextmenu', e => e.preventDefault());
$('bserve').onclick = () => judge();

function judge() {
  pour(false); snd.pour(false); const b = G.broken, m = G.met, fit = b ? 0 : clamp(glassFit(G.glass) - Math.max(0, Math.abs(S.level - S.line) - .025) * 90, 0, 100);
  const sr = b ? [] : scoreRows(G.order, G.V, m, fit, G.time), t = sumRows(sr), p = b ? 0 : Math.floor(bonus(priceOf(G.lv, t))) * G.mult, rate = p / G.V.max, mood = b ? 0 : rate > .8 ? 3 : rate > .45 ? 2 : rate > .15 ? 1 : 0;
  mode = 'judge'; if (S) S.pour = 0; show('judge'); $('jb').style.visibility = 'hidden'; $('bcard').disabled = b;
  $('guest').innerHTML = guestSVG(G.guest, 4); $('line').textContent = LINES[4][G.guest]; $('final').textContent = '¥ —'; $('bars').innerHTML = '';
  const rows = b ? [] : [...sr, ['総合評価', t]], run = G; let i = 0;
  const step = () => {
    if (mode !== 'judge' || G !== run) return;
    if (i < rows.length) { const [n, v] = rows[i++]; $('bars').insertAdjacentHTML('beforeend', `<div><span>${n}</span><i style="--w:${v}%"></i><b>${v.toFixed(i === rows.length ? 1 : 0)}</b></div>`); snd.tick(); setTimeout(step, 330); return; }
    const t0 = performance.now(), D = p ? 1500 : 400; (function roll() {
      if (mode !== 'judge' || G !== run) return; const k = clamp((performance.now() - t0) / D, 0, 1), e = 1 - Math.pow(1 - k, 3); $('final').textContent = yen(p * e); if (Math.random() < .3 && k < .9) snd.tick();
      if (k < 1) return requestAnimationFrame(roll);
      if (G.mult > 1 && !b) $('bars').insertAdjacentHTML('beforeend', '<p style="margin:4px 0;color:var(--ice);font-weight:700">最後の一削り成功で、価格2倍</p>');
      $('final').textContent = yen(p); $('guest').innerHTML = guestSVG(G.guest, mood); $('line').textContent = b ? '価値のない氷の破片になりました。' : LINES[mood][G.guest]; $('guest').style.transform = mood === 3 ? 'scale(1.08) translateY(-6px)' : mood === 0 ? 'translateY(8px)' : ''; mood > 1 ? snd.chime(mood + 2) : snd.low();
      const rec = p > (save.best[G.lv] || 0); if (rec && p) { save.best[G.lv] = p; $('line').textContent += '（自己最高）'; } if (p) save.open = Math.max(save.open, Math.min(10, G.lv + 2)); save.cash += p; G.result = { p, t, m, fit }; store();
      $('bnext').disabled = G.lv > 8 || save.open < G.lv + 2; $('jb').style.visibility = '';
    })();
  };
  $('guest').style.transform = ''; setTimeout(step, b ? 500 : 800);
}
$('bagain').onclick = () => start(G.lv); $('bnext').onclick = () => start(G.lv + 1); $('bhome').onclick = home;

// ---- 作品カード ----
// 画像の保存: スマホは共有シート、パソコンはダウンロード
$('bsave').hidden = false; $('bsave').textContent = '保存';
async function saveCard(b) {
  const f = new File([b], 'iceball.jpg', { type: 'image/jpeg' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = 'iceball.jpg'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000);
  $('cardnote').textContent = '保存できないときは、絵を長押ししてください。';
}
$('bcard').onclick = async () => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), r = G.result, w = cv.width, h = cv.height;
  rd.resize(720, 900); const s = Object.assign({}, S, { off: [0, .16, .92], pour: 0 }); frame3d('serve', s); g.drawImage(cv, 0, 0, 1080, 1350); rd.resize(w, h); render();
  const q = g.createLinearGradient(0, 850, 0, 1350); q.addColorStop(0, '#24090a00'); q.addColorStop(.45, '#24090ae8'); q.addColorStop(1, '#24090a'); g.fillStyle = q; g.fillRect(0, 850, 1080, 500);
  const F = '"Shippori Mincho B1","Hiragino Mincho ProN",serif'; g.fillStyle = '#fbf1e0'; g.font = `800 150px ${F}`; g.textBaseline = 'alphabetic'; let fs = 150; while (g.measureText(yen(r.p)).width > 960) g.font = `800 ${fs -= 6}px ${F}`; g.fillText(yen(r.p), 60, 1175);
  g.font = `600 46px ${F}`; g.fillText(`${G.V.name}　${r.t.toFixed(1)}点`, 64, 1245); g.fillStyle = '#a9e4f3'; g.font = `600 34px ${F}`; g.fillText('ICE BALL MASTER 3D', 64, 1300);
  $('cardimg').src = c.toDataURL('image/jpeg', .9); G.card = c; G.blob = null; const run = G; c.toBlob(b => { run.blob = b; }, 'image/jpeg', .92); $('cardnote').textContent = 'ゲーム内の架空の価格です。'; $('card').classList.add('on');
};
$('bsave').onclick = () => { G.blob ? saveCard(G.blob) : G.card.toBlob(saveCard, 'image/jpeg', .92); };
$('bcopy').onclick = async () => { const r = G.result, t = `ICE BALL MASTER 3D｜${G.V.name}を「${G.order.tag}」のお客様に${yen(r.p)}で販売（${r.t.toFixed(1)}点）`; try { await navigator.clipboard.writeText(t); $('cardnote').textContent = 'コピーしました。'; } catch (e) { $('cardnote').textContent = t; } };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.modal').classList.remove('on'));

// ---- タイトル ----
function renderLevels() {
  const el = $('levels'); if (!el.children.length) { el.innerHTML = LEVELS.map((v, i) => `<button data-l="${i}"><canvas width="236" height="192"></canvas><b>${v.name}</b><span class="max"></span><span class="best"></span></button>`).join(''); thumbQ = LEVELS.map((_, i) => i); }
  [...el.children].forEach((b, i) => { const o = i < save.open; b.disabled = !o; b.querySelector('.max').textContent = '相場 〜' + yen(LEVELS[i].max); b.querySelector('.best').textContent = !o ? '未開放' : save.best[i] ? '記録 ' + yen(save.best[i]) : '未販売'; });
  $('cash').textContent = yen(save.cash);
}
$('levels').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) start(+b.dataset.l); };
function thumb() {
  const i = thumbQ.shift(), n = 52, T = bake(LEVELS[i].make(), n), t = rd.vol(n, T), s = rd.vol(n, new Uint8Array(n ** 3).fill(i > 5 ? 70 : 22), true), w = cv.width, h = cv.height;
  rd.resize(236, 192); rd.draw('carve', { tF: t, tT: t, tS: s, R: mul(rotX(.22), rotY([0, 0, 0, 0, .25, .2, 0, 0, 0, 0][i])), off: [0, .0, 2.3], soft: +(i > 5) }); $('levels').children[i].querySelector('canvas').getContext('2d').drawImage(cv, 0, 0); rd.free(t, s); rd.resize(w, h);
}
function renderShop() { $('items').innerHTML = SHOP.map(s => `<div class="item"><p><b>${s.name}</b>${s.text}</p><button data-b="${s.id}" ${save.up[s.id] || save.cash < s.cost ? 'disabled' : ''}>${save.up[s.id] ? '所有' : yen(s.cost)}</button></div>`).join(''); $('bunlock').disabled = save.open >= 10; }
$('bshop').onclick = () => { renderShop(); $('shop').classList.add('on'); };
$('items').onclick = e => { const s = SHOP.find(q => q.id === e.target.dataset.b); if (s && save.cash >= s.cost && !save.up[s.id]) { save.cash -= s.cost; save.up[s.id] = 1; store(); snd.init(); snd.chime(3); renderShop(); renderLevels(); } };
$('bunlock').onclick = () => { save.open = 10; store(); renderShop(); renderLevels(); };
const muteUI = () => document.querySelectorAll('.mute').forEach(b => b.textContent = save.mute ? '音 オフ' : '音 オン');
document.querySelectorAll('.mute').forEach(b => b.onclick = () => { save.mute = !save.mute; snd.init(); snd.setMute(save.mute); store(); muteUI(); });

// ---- 毎フレーム ----
function upload() { if (G?.dirty) { rd.patch(G.tF, N, G.f, false, G.dirty); rd.patch(G.tS, N, G.s, true, G.dirty); G.dirty = null; } }
let mT = 0, hudT = 0;
function stepCarve(dt) {
  if (G.broken) { G.split = Math.min(.3, G.split + dt * (.55 - G.split)); }
  else {
    G.time += dt; G.stress = Math.max(0, G.stress - dt * 13); if (G.zone > 0) { G.zone -= dt; if (G.zone <= 0) G.flow = 0; } else if (!act) G.flow = Math.max(0, G.flow - dt * .035);
    G.melt += dt * (.00006 + .0009 * smooth(.75, 1.7, G.time / G.V.time)) * (save.up.cool ? .5 : 1);
  }
  if (!act) { turn(G.vel[0], G.vel[1]); G.vel[0] *= .9; G.vel[1] *= .9; }
  stepPiece(dt); if (G.kick) { turn(G.kick[0] * dt * 14, G.kick[1] * dt * 14); G.kick = G.kick.map(v => v * Math.exp(-dt * 11)); }
  for (const c of G.cracks) c.r += (c.to - c.r) * Math.min(1, dt * 7);
  if (G.cut && (G.lt = (G.lt || 1) - dt) < 0) { G.lt = 1; G.cut = false; if (!G.broken) dropLoose(); }
  sayT -= dt; if (sayT < 0) $('say').style.opacity = 0;
  upload(); mT -= dt; if (mT < 0 && !G.broken) { mT = .3; const o = G.met.price; measure(); const d = G.met.price - o, ms = [60, 70, 80, 90, 95].filter(v => G.met.shape >= v).length; if (ms > G.mile) { G.mile = ms; pop([midX(), innerHeight * .3], `${G.V.kind} ${[60, 70, 80, 90, 95][ms - 1]}%`); snd.chime(1 + ms); } if (Math.abs(d) > G.V.max * .0004) { $('delta').textContent = (d > 0 ? '+' : '−') + yen(Math.abs(d)); $('delta').style.color = d > 0 ? 'var(--ice)' : 'var(--bad)'; $('price').classList.toggle('dn', d < 0); } else { $('delta').textContent = ''; $('price').classList.remove('dn'); } }
  G.shown += ((G.broken ? 0 : G.met.price) - G.shown) * Math.min(1, dt * 9); hudT -= dt; if (hudT > 0) return; hudT = .06;
  $('price').textContent = yen(G.shown); const hs = G.order.w[4] ? hasteLimit(G.V) - G.time : null; $('temp').textContent = hs !== null ? (hs > 0 ? `残り ${Math.ceil(hs)}秒` : 'お待たせ中') : temp() < -.5 ? `氷温 ${temp().toFixed(0)}℃` : '溶けています'; $('temp').style.color = (hs !== null ? hs > 8 : temp() < -3) ? '' : 'var(--bad)';
  [0, 1, 3].map(k => G.met.rows[k][1]).forEach((v, i) => { $('v' + i).textContent = Math.floor(v) + '%'; $('b' + i).style.setProperty('--v', v / 100); });
  $('bs').style.setProperty('--v', Math.min(1, G.stress / 100)); $('bf').style.setProperty('--v', G.zone > 0 ? G.zone / 7 : G.flow); $('flow').classList.toggle('zone', G.zone > 0); $('stress').classList.toggle('hot', G.stress > 62); $('stlabel').textContent = G.cracks.length ? `氷のきしみ（ひび ${G.broken ? 3 : G.cracks.length}/3）` : '氷のきしみ';
}
function stepServe(dt) {
  S.yaw += dt * (S.title ? .25 : .16); S.R = rotY(S.yaw);
  if (S.drop) { // 落下→カラン→小さく弾む
    const rest = .24 - G.ext.y0 + Math.max(0, S.level - .7) * .06; S.iv -= 14 * dt; S.ice[1] += S.iv * dt;
    if (S.ice[1] < rest) { S.ice[1] = rest; if (S.iv < -.7) { snd.clink(clamp(-S.iv / 6, .2, 1)); try { navigator.vibrate?.(15); } catch (e) {} S.rip = Math.min(.05, S.rip + .03); S.wob = .12; } S.iv = S.iv < -.7 ? -S.iv * .32 : 0; }
    S.wob = (S.wob || 0) * Math.exp(-dt * 3); S.R = mul(rotZ(Math.sin(now * 13) * S.wob * .6 + S.tilt[0] * .25), S.R); S.ice[0] = S.tilt[0] * .06;
  } else if (mode === 'glass') S.ice[1] = 2.75 - G.ext.y0 * .2 + Math.sin(now * 1.6) * .03;
  if (S.on) { S.level += dt * .24; S.rip = Math.min(.035, S.rip + dt * .2); S.tv[0] += (Math.random() - .5) * dt * 2; if (S.level > 1.62) pour(false); if (snd.ps) snd.ps.b.frequency.value = 500 + S.level * 700; }
  for (let i = 0; i < 2; i++) { S.tv[i] += (-52 * S.tilt[i] - 2.1 * S.tv[i]) * dt; S.tilt[i] = clamp(S.tilt[i] + S.tv[i] * dt, -.3, .3); } // 液面の揺れ=減衰振動
  S.rip *= Math.exp(-dt * (S.on ? .5 : 1.3));
}
function offs() {
  const h = innerHeight, a = innerWidth / h;
  if (land()) {
    const x = -PW / h, k = (innerWidth - PW) / h;
    if (mode === 'title') return [a * .6, .56, .36];
    if (mode === 'order' || mode === 'judge') return [(Math.min(innerWidth - PW - 80, 330) - innerWidth / 2) * 2 / h, .1, .42];
    if (mode === 'carve') return [x, .06, clamp(k * .82, .5, .98)];
    return [x, .04, clamp(k * .75, .5, .84)];
  }
  if (mode === 'last') return [0, a < .8 ? .02 : .06, clamp(a * 1.62, .5, .86)];
  if (mode === 'order') return [0, a < .8 ? .42 : .3, clamp(a * 1.2, .4, .5)];
  if (mode === 'carve') return [0, a < .8 ? .07 : .06, clamp(a * 1.62, .5, .92)];
  if (mode === 'title') return [0, a < .8 ? .17 : .16, clamp(a * 1.7, .5, .74)];
  if (mode === 'judge') return [Math.min(a * .46, .42), a < .8 ? .50 : .46, clamp(a * .95, .36, .56)];
  return [0, a < .8 ? .02 : .08, clamp(a * 1.72, .5, .86)];
}
function frame3d(m, s) { const t = s.title ? titleTex : G; rd.draw(m, Object.assign({ soft: s.title ? 0 : +(G.lv > 5), tF: t.tF, tT: t.tT, tS: t.tS, melt: s.title ? 0 : G.melt, bub: s.title ? [] : G.bub, cracks: s.title ? [] : G.cracks, time: now }, s)); }
function render() {
  view = offs(); if (shake > .0004 && !calm) { view[0] += Math.sin(now * 91) * shake; view[1] += Math.cos(now * 77) * shake; } if (!calm) view[2] *= 1 + punch;
  if (S && !(mode === 'carve')) frame3d('serve', Object.assign({}, S, { off: view }));
  else if (G) frame3d('carve', { R: G.R, off: view, guide: G.guide && mode !== 'last' && !G.broken ? 1 : 0, split: G.split, touch: G.touch, touchR: G.touchR, piece: mode === 'carve' ? G.piece : null, tP: G.tP });
}
let slow = 0, cnt = 0;
function fit() { const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight, k = Math.min(d, Math.sqrt(1.1e6 / (w * h))) * rd.scale; rd.resize(w * k, h * k); }
function tick(ms) {
  requestAnimationFrame(tick); const raw = (ms - last) / 1000; last = ms; if (document.hidden) return; let dt = clamp(raw, .001, .05); shake *= Math.exp(-dt * 11); punch *= Math.exp(-dt * 9); if (hold > 0) { hold -= dt; dt *= .06; } now += dt; // 当たりの瞬間だけ時間を止める
  if (raw < .4) { slow += raw; if (++cnt >= 24) { const a = slow / cnt; if (a > .027) rd.scale = Math.max(.34, rd.scale * .82); else if (a < .0175 && rd.scale < 1) rd.scale = Math.min(1, rd.scale * 1.06); slow = cnt = 0; } } // 端末に合わせて解像度を調整
  if (mode === 'title' && thumbQ.length) { thumb(); cnt = slow = 0; }
  if (mode === 'carve') stepCarve(dt); else if (mode === 'last') stepLast(dt); else if (mode === 'order') turn(dt * .25, 0); else if (S) stepServe(dt);
  fit(); render(); drawChips(dt); drawFeel(dt); if (mode === 'last') drawLast();
}
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { pour(false); ptr.clear(); act = null; } });

setTimeout(() => {
  try {
    rd = new Renderer(cv); const n = 56, T = bake(sphere(.9), n); titleTex = { tF: rd.vol(n, T), tT: rd.vol(n, T), tS: rd.vol(n, new Uint8Array(n ** 3), true) };
    snd.mute = save.mute; muteUI(); home(); $('fatal').hidden = true; requestAnimationFrame(tick);
  } catch (e) { console.error(e); $('fatalmsg').textContent = 'このブラウザでは3D表示（WebGL2）が使えません。別のブラウザでお試しください。'; }
}, 30);
cv.addEventListener('webglcontextlost', () => { $('fatal').hidden = false; $('fatalmsg').textContent = '3D表示が中断されました。ページを開き直してください。'; });
