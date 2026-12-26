/* GOAT CLIMB KING — world.js
   山は「登山曲線」P(v) に沿った面として表す。u=横位置, v=登る距離, h=面からの高さ。
   この座標なら 90度の壁も 110度のオーバーハングも、同じ計算で貫通なしに走れる。 */
(function (G) {
'use strict';
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- ノイズ ----
const TB = new Float32Array(65536); { const r = rng(77); for (let i = 0; i < 65536; i++) TB[i] = r() * 2 - 1; }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let a = x - xi, b = y - yi;
  a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10);
  const x0 = xi & 255, x1 = xi + 1 & 255, y0 = (yi & 255) << 8, y1 = (yi + 1 & 255) << 8;
  const p = TB[y0 | x0], q = TB[y0 | x1], r = TB[y1 | x0], s = TB[y1 | x1];
  return p + (q - p) * a + (r - p + (p - q - r + s) * a) * b;
}
const fbm = (x, y, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; };

// ---- 登山曲線 ----
const KEY = [[-160, 3], [0, 6], [50, 14], [130, 32], [210, 48], [330, 90], [950, 90], [1030, 74], [1200, 81], [1350, 70], [1500, 86], [1650, 74], [1780, 88],
  [1880, 92], [2050, 110], [2190, 110], [2320, 90], [2450, 104], [2550, 106], [2680, 84], [2800, 66], [2900, 84], [3040, 74], [3150, 78], [3270, 0], [3500, 0]];
const V0 = -160, V1 = 3440, STEP = 2, N = (V1 - V0) / STEP + 1;
const TH = new Float32Array(N), PY = new Float32Array(N), PZ = new Float32Array(N);
function thetaAt(v) { let i = 0; while (i < KEY.length - 2 && v > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1]; return lerp(a[1], b[1], sm(a[0], b[0], v)) * Math.PI / 180; }
{ let y = 0, z = 0; for (let i = 0; i < N; i++) { TH[i] = thetaAt(V0 + i * STEP); PY[i] = y; PZ[i] = z; const t = thetaAt(V0 + (i + .5) * STEP); y += Math.sin(t) * STEP; z -= Math.cos(t) * STEP; } }
{ const i0 = -V0 / STEP, y0 = PY[i0], z0 = PZ[i0]; for (let i = 0; i < N; i++) { PY[i] -= y0; PZ[i] -= z0; } }
const VTOP = 3262;
const YTOP = PY[Math.round((VTOP - V0) / STEP)];
const ALT = 3000 / YTOP;             // 表示高度への換算（ほぼ等倍）
const F = { y: 0, z: 0, th: 0, s: 0, c: 1 };
function frame(v, o = F) {
  let f = (v - V0) / STEP; f = clamp(f, 0, N - 1.001); const i = f | 0; f -= i;
  o.th = lerp(TH[i], TH[i + 1], f); o.y = lerp(PY[i], PY[i + 1], f); o.z = lerp(PZ[i], PZ[i + 1], f);
  o.s = Math.sin(o.th); o.c = Math.cos(o.th); return o;
}
/* 接線 T=(0,s,-c)  法線 N=(0,c,s) */
// 外側の岩稜は、法線方向ではなく水平方向へ後退させる（面が折り重ならない）
function recede(u, v) { const w = Math.abs(u) - 64; if (w <= 0) return 0; const st = sm(.35, 1.2, frame(v).th), hi = sm(600, 3200, v); return st * Math.pow(w, 1.22) * lerp(.44, .7, hi) + sm(VTOP - 160, VTOP, v) * Math.pow(w, 1.2) * .5; }
function toWorld(u, v, h, o) { const f = frame(v); o[0] = u; o[1] = f.y + f.c * h; o[2] = f.z + f.s * h - recede(u, v); if (u > 64 || u < -64) { const f2 = frame(v); o[1] -= sm(VTOP - 200, VTOP, v) * Math.pow(Math.abs(u) - 64, 1.15) * .75; } return o; }

const AREAS = [
  { v: -999, name: '草原の山', sub: 'ウォームアップ' },
  { v: 250, name: '悪魔の絶壁', sub: '90度。ヤギには道路。' },
  { v: 1030, name: '崩壊渓谷', sub: '落ちてくる岩を蹴れ' },
  { v: 1800, name: '氷の絶壁', sub: '強風が来たらGRIP' },
  { v: 2700, name: '神々の山頂', sub: '光る輪は落雷の合図' }];
const areaAt = v => { let i = 4; while (i && v < AREAS[i].v) i--; return i; };
const iceAt = v => sm(1790, 1850, v) * (1 - sm(2690, 2760, v));

// ---- 3つのルート ----
const LANES = [
  { id: 0, name: '安全', col: [.25, .85, .35] }, { id: 1, name: '技術', col: [1, .78, .12] }, { id: 2, name: '最短', col: [1, .2, .16] }];
function lane(i, v) {
  const e = sm(20, 170, v) * (1 - sm(VTOP - 130, VTOP - 20, v)) * .85 + .15;
  return (i === 0 ? -37 + 9 * Math.sin(v / 62) : i === 1 ? 7 * Math.sin(v / 90 + 1) : 38 + 4 * Math.sin(v / 130)) * e;
}
const laneOf = (u, v) => { let b = 0, bd = 1e9; for (let i = 0; i < 3; i++) { const d = Math.abs(u - lane(i, v)); if (d < bd) { bd = d; b = i; } } return b; };

// ---- 亀裂 / 行き止まり / 崩れる足場 ----
const CHASM = [[1190, 20], [1420, 24], [1640, 26], [2385, 20], [2985, 46]];
const chasmW = (w, u) => w * (1 + .55 * clamp(u / 38, -1, 1));
const DEAD = [[720, 13, 15], [1540, 13, 15]];     // 技術ルートの行き止まり [v, 半幅, 高さ]
const SLABS = [];
CHASM.forEach(([v0, w]) => { const u = lane(0, v0 + w * .3), len = chasmW(w, u); SLABS.push({ u, v: v0 + len / 2, hu: 6.5, hv: len / 2 + 2.5, d: 1.1 }); });
const inChasm = (u, v) => { for (const [v0, w] of CHASM) if (v > v0 && v < v0 + chasmW(w, u)) return true; return false; };

/* 面の凹凸 d(u,v)。メッシュも当たり判定もこの1つの関数を使う */
const LEDGE = [[56, 3.6], [92, 4.2], [168, 3.2]];
function surf(u, v, noChasm) {
  const f = frame(v), steep = sm(.25, 1.1, f.th), top = 1 - sm(VTOP - 60, VTOP - 12, v);
  const c0 = lane(0, v), c1 = lane(1, v), c2 = lane(2, v), au = Math.abs(u);
  const near = Math.min(Math.abs(u - c0), Math.abs(u - c1), Math.abs(u - c2));
  const off = sm(6, 15, near), ice = iceAt(v);
  const rough = lerp(.4, 1, off) * lerp(1, .55, ice);
  let d = (fbm(u / 31, v / 37, 2) * (2 + 5 * steep) * lerp(.55, 1, off) + fbm(u / 9.5 + 40, v / 10.5, 2) * 2.1 * (.35 + steep * .65) * rough);
  // 縦の岩溝
  const rib = 1 - Math.abs(noise(u / 13 + noise(u / 30, v / 60) * 1.5, v / 90 + 7)); d += (rib * rib * 3 - 1) * steep * rough * (1 - ice * .4);
  // ルートの間の尾根（ところどころ切れ目があり、乗り換えられる）
  for (let k = 0; k < 2; k++) {
    const m = k ? (c1 + c2) / 2 : (c0 + c1) / 2, gate = sm(-.15, .25, noise(v / 55 + k * 31, 3.3));
    const x = (u - m) / 5.2; if (x > -1 && x < 1) { const b = (1 - x * x); d += b * b * 8.5 * gate * steep; }
  }
  // 棚（ゆるく張り出し、上が休憩できる足場になる）
  const li = u < (c0 + c1) / 2 ? 0 : u < (c1 + c2) / 2 ? 1 : 2, L = LEDGE[li];
  if (steep > .3) {
    const q = (v + li * 23 + noise(li * 9.1, u / 16) * 5), p = q - Math.floor(q / L[0]) * L[0];
    const A = L[1] * steep * (.75 + .5 * noise(Math.floor(q / L[0]) * 3.7, li + .5));
    const a0 = L[0] - 17, a1 = L[0] - 2.6;
    const s = p < a0 ? 0 : p < a1 ? sm(a0, a1, p) : 1 - sm(a1, L[0], p);
    d += A * s * (1 - .5 * sm(7, 14, near));
  }
  // 行き止まり
  for (const [dv, hw, H] of DEAD) { const x = Math.abs(u - lane(1, dv)); if (x < hw + 3 && v > dv - 2 && v < dv + 26) d += H * (1 - sm(hw - 1, hw + 3, x)) * sm(dv - 2, dv + 2.5, v) * (1 - sm(dv + 8, dv + 26, v)); }
  d *= top * .97 + .03;
  // 外側：巨大な岩稜として後退していく
  if (au > 64) {
    const w = au - 64, big = fbm(u / 95 + 5, v / 120, 4);
    d += steep * (sm(0, 9, w) * 7 * top + big * 40 * sm(10, 110, w)) + (1 - steep) * (big * 22 * sm(5, 90, w) + sm(0, 200, w) * 24);
  }
  if (v < -60) d -= Math.pow(-60 - v, 1.6) * .06;
  if (au > 7) d -= sm(VTOP - 70, VTOP, v) * Math.pow(Math.min(au, 90) - 7, 1.25) * .36; // 山頂は細い尾根
  if (v > VTOP + 22) d -= Math.pow(v - VTOP - 22, 1.6) * .5;
  if (!noChasm) for (const [v0, w] of CHASM) {
    if (v < v0 - 4 || v > v0 + 80) continue;
    const jag = noise(u / 6, v0) * 1.5, W = chasmW(w, u);
    const m = sm(v0 - 1.8, v0 + .4, v + jag * .5) * (1 - sm(v0 + W - .4, v0 + W + 1.8, v + jag * .5));
    d -= m * 30;
  }
  return d;
}

// ---- 黄金の草（グリップ回復＋ゲージ。ルートの道しるべ） ----
const PICK = [];
{ const r = rng(5), gap = [30, 46, 74];
  for (let l = 0; l < 3; l++) for (let v = 40 + l * 9; v < VTOP - 40; v += gap[l] * (.85 + r() * .3)) {
    if (inChasm(lane(l, v), v) || DEAD.some(d => l === 1 && v > d[0] - 26 && v < d[0] + 28)) continue;
    const u = lane(l, v) + (r() - .5) * 5; PICK.push({ u, v, h: surf(u, v) + .9, l });
  } }
// ---- チェックポイント ----
const CHECK = [0, 265, 520, 790, 1040, 1290, 1530, 1805, 2080, 2300, 2520, 2710, 2900, 3080].map((v, i) => ({ v, i }));

G.W = { clamp, lerp, sm, rng, noise, fbm, frame, toWorld, recede, surf, lane, laneOf, inChasm, chasmW, AREAS, areaAt, iceAt, LANES, CHASM, DEAD, SLABS, PICK, CHECK, V0, V1, VTOP, YTOP, ALT };
})(globalThis);
