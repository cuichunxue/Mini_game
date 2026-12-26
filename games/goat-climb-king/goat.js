/* GOAT CLIMB KING — goat.js
   ヤギと子供のモデル（SDF→サーフェスネット→スキニング）と、IKによる四足アニメーション */
(function (G) {
'use strict';
const { clamp, lerp, sm, frame, toWorld } = G.W, { sub, add, dot, cross, len, nrm } = G.V3, M = G.M4;
const B = { body: 0, chest: 1, neck: 2, head: 3, earL: 4, earR: 5, tail: 6, jaw: 7, FL: 8, FR: 10, RL: 12, RR: 14, kt: 16, kh: 17, aL: 18, aR: 20, lL: 22, lR: 24, mouth: 26, eyes: 27 };
const NB = 28;
// 休息姿勢の関節（前=+Z, 上=+Y）
const J = { hipB: [0, .95, -.12], hipC: [0, .97, .1], neck: [0, 1.06, .44], head: [0, 1.47, .72], tail: [0, 1.06, -.62], jaw: [0, 1.44, .82], ear: [.09, 1.55, .72],
  F: [[.15, .84, .36], [.15, .45, .37], [.15, .06, .37]], R: [[.16, .84, -.42], [.16, .47, -.50], [.16, .06, -.45]],
  kp: [0, 1.24, -.08], kh: [0, 1.66, -.03], A: [[.135, 1.56, -.03], [.215, 1.40, .10], [.13, 1.36, .30]], L: [[.10, 1.24, -.05], [.27, 1.13, .14], [.30, .84, .08]] };
const mx = p => [-p[0], p[1], p[2]];

function sdfMesh(prims, res, pad, fur) {
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of prims) for (const [q, r] of [[p.a, p.ra], [p.b, p.rb]]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i] - r - pad); hi[i] = Math.max(hi[i], q[i] + r + pad); }
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / res) + 1), cap = (p, x, y, z) => { const bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1], bz = p.b[2] - p.a[2], ax = x - p.a[0], ay = y - p.a[1], az = z - p.a[2], l = bx * bx + by * by + bz * bz; const t = l ? clamp((ax * bx + ay * by + az * bz) / l) : 0; const dx = (ax - bx * t) / (p.sx || 1), dy = ay - by * t, dz = az - bz * t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - lerp(p.ra, p.rb, t); };
  const D = (x, y, z) => { let d = 9; for (const p of prims) { const e = cap(p, x, y, z), k = p.k || .05; const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; };
  const G1 = new Float32Array(n[0] * n[1] * n[2]).fill(1), id = (i, j, k) => (k * n[1] + j) * n[0] + i, S = 4;
  for (let k = 0; k < n[2]; k += S) for (let j = 0; j < n[1]; j += S) for (let i = 0; i < n[0]; i += S) { const c = D(lo[0] + (i + 1.5) * res, lo[1] + (j + 1.5) * res, lo[2] + (k + 1.5) * res); const far = Math.abs(c) > res * S * 1.1 + .03; for (let c1 = k; c1 < Math.min(k + S, n[2]); c1++) for (let b = j; b < Math.min(j + S, n[1]); b++) for (let a = i; a < Math.min(i + S, n[0]); a++) G1[id(a, b, c1)] = far ? c : D(lo[0] + a * res, lo[1] + b * res, lo[2] + c1 * res); }
  const V = [], I = [], map = new Int32Array(G1.length).fill(-1); const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const g = []; let m = 0; for (let c = 0; c < 8; c++) { const d = G1[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; g.push(d); if (d < 0) m |= 1 << c; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0; for (const [a, b] of E) if (g[a] < 0 !== g[b] < 0) { const t = g[a] / (g[a] - g[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); q++; }
    const p = [lo[0] + (i + x / q) * res, lo[1] + (j + y / q) * res, lo[2] + (k + z / q) * res], e = .008; const nn = nrm([D(p[0] + e, p[1], p[2]) - D(p[0] - e, p[1], p[2]), D(p[0], p[1] + e, p[2]) - D(p[0], p[1] - e, p[2]), D(p[0], p[1], p[2] + e) - D(p[0], p[1], p[2] - e)]);
    const w = {}; let col = [0, 0, 0], cw = 0, fl = 0; for (const r of prims) { const d = Math.max(0, cap(r, ...p)); const k = Math.exp(-d * 28); w[r.bone] = Math.max(w[r.bone] || 0, k); const kc = Math.exp(-d * (r.cs || 60)); for (let c = 0; c < 3; c++) col[c] += r.col[c] * kc; fl += (r.fur ?? fur) * kc; cw += kc; } const s = Object.entries(w).sort((a, b) => b[1] - a[1]); const b0 = +s[0][0], b1 = s[1] ? +s[1][0] : b0; const ww = s[1] ? Math.pow(s[0][1], 2) / (Math.pow(s[0][1], 2) + Math.pow(s[1][1], 2)) : 1;
    map[id(i, j, k)] = V.length / 14; V.push(...p, ...nn, ...col.map(c => c / cw), fl / cw, b0, b1, ww, 0);
    const f = (a, b, c, d, s) => { const A = map[a], Bq = map[b], C = map[c], Dq = map[d]; if (A < 0 || Bq < 0 || C < 0 || Dq < 0) return; s ? I.push(A, Bq, C, A, C, Dq) : I.push(A, C, Bq, A, Dq, C); };
    if (j && k && g[0] < 0 !== g[1] < 0) f(id(i, j, k), id(i, j - 1, k), id(i, j - 1, k - 1), id(i, j, k - 1), g[0] < 0);
    if (i && k && g[0] < 0 !== g[2] < 0) f(id(i, j, k), id(i, j, k - 1), id(i - 1, j, k - 1), id(i - 1, j, k), g[0] < 0);
    if (i && j && g[0] < 0 !== g[4] < 0) f(id(i, j, k), id(i - 1, j, k), id(i - 1, j - 1, k), id(i, j - 1, k), g[0] < 0);
  } return { V, I };
}
function build(R) {
  const wh = [.80, .76, .68], leg = [.62, .56, .47], dk = [.16, .13, .11], g = []; const P = (a, b, ra, rb, bone, col = wh, o = {}) => g.push({ a, b, ra, rb, bone, col, ...o });
  P([0, .93, -.44], [0, .95, -.08], .215, .235, B.body, wh, { sx: .92 }); P([0, .93, .0], [0, .96, .30], .235, .225, B.chest, wh, { sx: .9 }); P([0, .86, -.2], [0, .84, .1], .19, .19, B.body);
  P([0, 1.03, .40], [0, 1.40, .67], .165, .105, B.neck, wh, { sx: .85 }); P([0, .93, .42], [0, 1.18, .60], .12, .10, B.neck, wh);
  P([0, 1.49, .74], [0, 1.47, .86], .098, .082, B.head, wh, { sx: .9, fur: .35 }); P([0, 1.46, .88], [0, 1.39, 1.045], .072, .050, B.head, [.70, .62, .55], { fur: .12, sx: .92 }); P([0, 1.385, 1.05], [0, 1.385, 1.075], .042, .036, B.head, [.42, .30, .28], { fur: 0, cs: 90 });
  P([0, 1.395, .86], [0, 1.345, 1.01], .046, .032, B.jaw, wh, { fur: .2 }); P([0, 1.33, .95], [0, 1.13, .91], .040, .010, B.jaw, [.9, .88, .82], { fur: 1.3, k: .02 });
  P([0, 1.08, -.62], [0, 1.23, -.72], .050, .026, B.tail, wh, { fur: 1.4 });
  for (const s of [1, -1]) { const X = p => s > 0 ? p : mx(p), e = s > 0 ? B.earL : B.earR; P(X([.075, 1.545, .73]), X([.235, 1.50, .70]), .026, .020, e, [.74, .66, .58], { fur: .3, k: .02 }); P(X([.15, 1.525, .715]), X([.205, 1.508, .705]), .036, .026, e, [.74, .66, .58], { fur: .3, k: .02 });
    const f = s > 0 ? B.FL : B.FR, r = s > 0 ? B.RL : B.RR; P(X([.12, .92, .32]), X(J.F[1]), .115, .052, f); P(X(J.F[1]), X([.15, .13, .37]), .048, .034, f + 1, leg, { fur: .22 }); P(X([.15, .16, .37]), X([.15, .11, .378]), .040, .042, f + 1, dk, { fur: .15 });
    P(X([.12, .90, -.42]), X([.155, .66, -.42]), .165, .100, r); P(X([.155, .68, -.43]), X(J.R[1]), .088, .050, r); P(X(J.R[1]), X([.16, .13, -.455]), .047, .034, r + 1, leg, { fur: .22 }); P(X([.16, .16, -.455]), X([.16, .11, -.447]), .040, .042, r + 1, dk, { fur: .15 }); }
  const a = sdfMesh(g, .0255, .05, 1);
  // 子供
  const skin = [.86, .56, .40], coat = [.98, .42, .05], pant = [.10, .20, .42], boot = [.24, .12, .06], hair = [.13, .065, .035], hat = [.90, .09, .06], pack = [.14, .42, .30], k = []; const Q = (a, b, ra, rb, bone, col, o = {}) => k.push({ a, b, ra, rb, bone, col, k: .025, cs: 420, ...o });
  Q([0, 1.25, -.08], [0, 1.30, -.08], .118, .118, B.kt, pant); Q([0, 1.36, -.07], [0, 1.53, -.04], .125, .108, B.kt, coat, { sx: 1.12 }); Q([0, 1.60, -.035], [0, 1.68, -.03], .05, .05, B.kt, skin); Q([-.05, 1.605, -.03], [.05, 1.605, -.03], .078, .078, B.kt, [.98, .86, .30], { sx: 1.1 });
  Q([0, 1.40, -.215], [0, 1.53, -.20], .095, .085, B.kt, pack, { sx: 1.35 }); Q([-.1, 1.60, -.21], [.1, 1.60, -.21], .042, .042, B.kt, [.85, .72, .42]);
  Q([0, 1.80, -.02], [0, 1.775, .02], .142, .132, B.kh, skin); Q([0, 1.755, .145], [0, 1.755, .15], .018, .018, B.kh, [.9, .50, .36]); Q([0, 1.83, -.055], [0, 1.77, -.07], .142, .12, B.kh, hair, { k: .015 });
  Q([0, 1.885, -.035], [0, 1.895, -.03], .146, .125, B.kh, hat, { k: .01 }); Q([-.05, 1.875, .13], [.05, 1.875, .13], .036, .036, B.kh, [.75, .06, .04], { k: .02 });
  for (const s of [1, -1]) { const X = p => s > 0 ? p : mx(p), a = s > 0 ? B.aL : B.aR, l = s > 0 ? B.lL : B.lR; Q(X(J.A[0]), X(J.A[1]), .058, .050, a, coat); Q(X(J.A[1]), X([.145, 1.37, .24]), .050, .043, a + 1, coat); Q(X([.137, 1.365, .27]), X([.128, 1.36, .31]), .042, .038, a + 1, [.95, .82, .2]); Q(X(J.L[0]), X(J.L[1]), .082, .066, l, pant); Q(X(J.L[1]), X([.295, .92, .09]), .064, .052, l + 1, pant); Q(X([.297, .92, .085]), X([.30, .85, .08]), .060, .056, l + 1, boot); Q(X([.30, .83, .08]), X([.305, .825, .17]), .050, .044, l + 1, boot); Q(X([.142, 1.795, .0]), X([.146, 1.785, .0]), .026, .024, B.kh, skin); }
  const b = sdfMesh(k, .0185, .04, 0);
  // 角・蹄・目など、輪郭のはっきりした部品
  const V = a.V, I = a.I; const furN = I.length; const push = (o) => { const n = V.length / 14; for (const x of o.V) V.push(x); for (const x of o.I) I.push(x + n); }; push(b);
  const tube = (pts, rad, seg, col, bone, rid = 0) => { const o = { V: [], I: [] }; pts.forEach((p, i) => { const d = nrm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(0, i - 1)])), x = nrm(cross(d, [.3, .1, 1])), y = cross(d, x); for (let j = 0; j <= seg; j++) { const t = j / seg * 6.2832, n = add(x.map(v => v * Math.cos(t)), y, Math.sin(t)), r = rad(i / (pts.length - 1)) * (1 + rid * (i % 2)); const c = col.map(v => v * (i % 2 && rid ? 1.35 : 1)); o.V.push(...add(p, n, r), ...n, ...c, 0, bone, bone, 1, 0); if (i && j) { const q = i * (seg + 1) + j; o.I.push(q, q - 1, q - seg - 1, q - 1, q - seg - 2, q - seg - 1); } } }); push(o); };
  const ball = (c, r, col, bone, sc = [1, 1, 1]) => { const o = { V: [], I: [] }, N = 10; for (let i = 0; i <= N; i++) for (let j = 0; j <= N * 2; j++) { const t = i / N * Math.PI, f = j / N * Math.PI, n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; o.V.push(c[0] + n[0] * r * sc[0], c[1] + n[1] * r * sc[1], c[2] + n[2] * r * sc[2], ...nrm([n[0] / sc[0], n[1] / sc[1], n[2] / sc[2]]), ...col, 0, bone, bone, 1, 0); if (i && j) { const q = i * (N * 2 + 1) + j, w = N * 2 + 1; o.I.push(q, q - 1, q - w, q - 1, q - w - 1, q - w); } } push(o); };
  for (const s of [1, -1]) { const X = p => s > 0 ? p : mx(p); const h = []; for (let i = 0; i <= 26; i++) { const t = i / 26, an = .25 + t * 2.15; h.push(X([.045 + t * t * .13, 1.545 + Math.sin(an) * .30 - .055, .80 - .06 - (1 - Math.cos(an)) * .255 + .03])); } tube(h, t => lerp(.040, .006, Math.pow(t, 1.2)), 9, [.17, .125, .085], B.head, .13);
    ball(X([.078, 1.503, .835]), .024, [.86, .58, .16], B.head); ball(X([.0935, 1.504, .846]), .0135, [.01, .01, .01], B.head, [.7, .55, 1.15]); ball(X([.024, 1.40, 1.105]), .008, [.05, .03, .03], B.head, [1, .7, .6]);
    for (const [q, bn] of [[J.F[2], s > 0 ? B.FL : B.FR], [J.R[2], s > 0 ? B.RL : B.RR]]) for (const z of [1, -1]) { const c = X([q[0] + z * .021, 0, q[2] + .012]); tube([[c[0], .115, c[2] - .012], [c[0], .06, c[2]], [c[0], .004, c[2] + .012], [c[0], 0, c[2] + .012]], t => t < .99 ? lerp(.024, .034, t) : .001, 8, [.055, .045, .04], bn + 1); }
    ball(X([.052, 1.805, .134]), .031, [.96, .96, .96], B.eyes, [.9, 1.15, .6]); ball(X([.050, 1.803, .1480]), .0185, [.06, .03, .02], B.eyes, [.9, 1.15, .5]); ball(X([.045, 1.812, .1575]), .006, [2, 2, 2], B.eyes); tube([X([.028, 1.853, .127]), X([.055, 1.862, .121]), X([.080, 1.853, .106])], () => .0065, 5, hair, B.eyes); }
  ball([0, 1.712, .137], .027, [.42, .04, .04], B.mouth, [1.15, .8, .55]); ball([0, 1.721, .1465], .018, [.98, .97, .95], B.mouth, [1.1, .35, .5]);
  tube([[-.075, 1.30, .28], [0, 1.27, .42], [.075, 1.30, .28]], () => .012, 6, [.35, .10, .04], B.neck);
  R.goat = R.skinMesh(V, I); R.goatFur = furN; return { verts: V.length / 14, tris: I.length / 3 };
}

// ---- アニメーション ----
const I4 = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const rotAt = (p, ax, a, s = 1) => { const c = Math.cos(a), n = Math.sin(a); const m = ax === 0 ? [1, 0, 0, 0, 0, c, n, 0, 0, -n, c, 0] : ax === 1 ? [c, 0, -n, 0, 0, 1, 0, 0, n, 0, c, 0] : [c, n, 0, 0, -n, c, 0, 0, 0, 0, 1, 0]; const o = new Float32Array(16); for (let i = 0; i < 12; i++) o[i] = m[i] * s; o[15] = 1; const q = M.pt(o, p); o[12] = p[0] - q[0]; o[13] = p[1] - q[1]; o[14] = p[2] - q[2]; return o; };
function seg(a, b, A, Bp) { // 休息の線分a→bを、姿勢の線分A→Bへ回す
  const d = nrm(sub(b, a)), e = nrm(sub(Bp, A)); const c = dot(d, e), x = cross(d, e), k = 1 / (1 + Math.max(c, -.98)); const m = new Float32Array([c + x[0] * x[0] * k, x[2] + x[0] * x[1] * k, -x[1] + x[0] * x[2] * k, 0, -x[2] + x[0] * x[1] * k, c + x[1] * x[1] * k, x[0] + x[1] * x[2] * k, 0, x[1] + x[0] * x[2] * k, -x[0] + x[1] * x[2] * k, c + x[2] * x[2] * k, 0, 0, 0, 0, 1]); const q = M.pt(m, a); m[12] = A[0] - q[0]; m[13] = A[1] - q[1]; m[14] = A[2] - q[2]; return m; }
function ik(h, t, l1, l2, pole) { let d = sub(t, h), L = len(d); const mxl = (l1 + l2) * .995; if (L > mxl) { t = add(h, d, mxl / L); d = sub(t, h); L = mxl; } L = Math.max(L, Math.abs(l1 - l2) + .02); const n = nrm(d), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), k = Math.sqrt(Math.max(0, l1 * l1 - a * a)); let p = sub(pole, n.map(x => x * dot(pole, n))); p = nrm(p); return [add(add(h, n, a), p, k), t]; }
class Rig {
  constructor() { this.bones = new Float32Array(NB * 12); this.ph = 0; this.sw = [0, 0]; this.sv = [0, 0]; this.ps = [0, 0]; this.cr = 0; this.squ = 0; this.squV = 0; this.tw = 0; this.arm = 0; this.air = 0; this.scale = 1.22; this.vh = null; this.roll = 0; this.eye = 1; this.mo = .4; }
  update(s, dt, t, o = {}) {
    const f = { ...frame(s.v) }, air = s.mode === 'air', fall = s.mode === 'fall' || s.mode === 'dead', slip = s.mode === 'slip' || s.stT > 0, spd = Math.hypot(s.su, s.sv);
    if (this.vh == null || dt > .2 || Math.abs(this.vh - s.h) > 6 || air || fall) this.vh = s.h; else this.vh = lerp(this.vh, s.h, 1 - Math.exp(-26 * dt));
    const K = (a, b, r) => lerp(a, b, 1 - Math.exp(-r * dt));
    const cling = o.cling && !air && !fall; this.air = K(this.air, air ? 1 : 0, 12); this.cr = K(this.cr, s.charge > .12 ? Math.min(1, s.charge * 1.4) : cling ? .55 : 0, 12);
    if (s.impact) { this.squV -= Math.min(7, s.impact * .28); s.impact = 0; } this.squV += (-this.squ * 190 - this.squV * 17) * dt; this.squ += this.squV * dt; this.squ = clamp(this.squ, -.42, .2);
    // 基底：法線を上、進行方向を前に
    let U = s.n, T = [0, f.s, -f.c], fw = add([Math.sin(s.head), 0, 0], T, Math.cos(s.head)); fw = nrm(sub(fw, U.map(x => x * dot(fw, U)))); let up = [...U];
    if (air) { const pt = clamp(s.sh * .022, -.38, .42); const nf = add(fw.map(x => x * Math.cos(pt)), up, Math.sin(pt)); up = add(up.map(x => x * Math.cos(pt)), fw, -Math.sin(pt)); fw = nf; }
    this.roll = K(this.roll, air ? clamp(-s.su * .02, -.5, .5) : 0, 6); if (fall) this.tw += dt * 7; else this.tw = K(this.tw % 6.283 > 3.14 ? this.tw % 6.283 - 6.283 : this.tw % 6.283, 0, 9);
    let X = cross(up, fw); { const c = Math.cos(this.roll), n = Math.sin(this.roll); const X2 = add(X.map(x => x * c), up, n); up = add(up.map(x => x * c), X, -n); X = X2; } if (this.tw) { const c = Math.cos(this.tw), n = Math.sin(this.tw); const f2 = add(fw.map(x => x * c), up, -n); up = add(up.map(x => x * c), fw, n); fw = f2; }
    const pos = toWorld(s.u, s.v, this.vh, [0, 0, 0]); if (o.offset) pos.splice(0, 3, ...add(pos, o.offset)); const S = this.scale; const pv = fall || Math.abs(this.tw) > .05 ? 1.1 : 0; const base = pv ? add(add(pos, s.n, pv), up, -pv) : pos; const W = M.basis(X, up, fw, base, S); this.world = W; this.pos = pos; this.U = up; this.Fw = fw; this.X = X;
    // 歩容
    const run = clamp(spd / 9), gait = clamp((spd - 5) / 8), stride = lerp(.55, 1.15, gait), hz = spd < .4 ? 0 : clamp(spd / (stride * 2.1), 1, 4.1); this.ph += hz * dt; const ph = this.ph, w = Math.sin(ph * 6.2832), cw = Math.cos(ph * 6.2832);
    const bob = air || fall ? 0 : gait * Math.abs(w) * .07 * run, pitch = (air || fall ? 0 : gait * w * .11) + this.squ * -.1 + (o.eat || 0) * .16, drop = -this.cr * .27 + this.squ * .55 - (slip ? .16 : 0);
    const br = Math.sin(t * 2.4) * .008; let bd = rotAt(J.hipB, 0, pitch); bd[13] += bob + drop + br; const flex = air ? lerp(-.16, .16, clamp(.5 - s.sh / 24)) : gait * cw * .13; const ch = M.mul(bd, rotAt(J.hipC, 0, flex)); const eat = o.eat || 0;
    const look = o.look || 0; const ne = M.mul(ch, M.mul(rotAt(J.neck, 1, look * .4), rotAt(J.neck, 0, -.05 + gait * .28 - gait * w * .10 + (air ? -.1 : 0) + eat * 1.75 + (slip ? -.25 : 0) + this.cr * .25))); const hd = M.mul(ne, M.mul(rotAt(J.head, 1, look * .5), rotAt(J.head, 0, -.12 * gait + gait * w * .06 - eat * .35 + (eat > .8 ? Math.sin(t * 9) * .05 : 0))));
    const bone = [], set = (i, m) => bone[i] = m; set(0, bd); set(1, ch); set(2, ne); set(3, hd); const fl = (air ? .5 : 0) + gait * .35 + Math.sin(t * 7 + 1) * .05 + gait * w * .25; set(B.earL, M.mul(hd, rotAt(J.ear, 2, fl))); set(B.earR, M.mul(hd, rotAt(mx(J.ear), 2, -fl))); set(B.tail, M.mul(bd, M.mul(rotAt(J.tail, 1, Math.sin(t * 9) * .3), rotAt(J.tail, 0, gait * -.35 + (air ? -.5 : 0))))); set(B.jaw, M.mul(hd, rotAt(J.jaw, 0, o.bleat ? .42 : eat > .8 ? .12 + Math.sin(t * 13) * .12 : 0)));
    // 脚：地形をサンプリングして接地
    const legs = [[B.FL, J.F, 1, ch, .10], [B.FR, J.F, -1, ch, .30], [B.RL, J.R, 1, bd, .62], [B.RR, J.R, -1, bd, .80]], IW = M.inv(W);
    legs.forEach(([b, jj, sd, par, off], li) => {
      const rest = sd > 0 ? jj : jj.map(mx), hip = M.pt(par, rest[0]); let ft = [...rest[2]]; const front = li < 2;
      if (air || fall) { const a = this.air, u = clamp(s.sh / 13, -1, 1); const fz = fall ? Math.sin(t * 15 + li * 1.7) * .35 : front ? lerp(.34, .20, u * .5 + .5) : lerp(-.05, -.42, u * .5 + .5), fy = fall ? .28 + Math.cos(t * 15 + li * 1.7) * .16 : front ? lerp(.05, .46, u * .5 + .5) : lerp(.10, .16, u * .5 + .5); ft = [rest[2][0] * 1.1, fy, rest[2][2] + fz]; ft[1] += .06; }
      else {
        const p0 = (ph + off * lerp(1, .55, gait) + (front ? 0 : 0)) % 1, st = .42; let z = 0, y = 0; if (hz) { if (p0 < st) z = lerp(.5, -.5, p0 / st); else { const q = (p0 - st) / (1 - st); z = lerp(-.5, .5, q * q * (3 - 2 * q)); y = Math.sin(q * Math.PI); } } const am = stride * run * .62; ft[0] *= 1 + this.cr * .6 + (slip ? .7 : 0); ft[2] += z * am + (cling ? (front ? .12 : -.06) : 0) + (slip ? Math.sin(t * 26 + li * 2) * .12 : 0); const lift = y * lerp(.12, .30, gait) * run;
        const wp = M.pt(W, ft), dw = sub(wp, pos), du = dw[0], dv = dw[1] * f.s - dw[2] * f.c; const gh = s.ground(s.u + du, s.v + dv); const gp = toWorld(s.u + du, s.v + dv, clamp(gh, this.vh - .55, this.vh + .5) + .0, [0, 0, 0]); if (o.offset) gp.splice(0, 3, ...add(gp, o.offset)); ft = M.pt(IW, gp); ft[1] = clamp(ft[1], -.4, .45) + lift + .06;
      }
      const l1 = len(sub(rest[1], rest[0])), l2 = len(sub(rest[2], rest[1])); const [kn, fo] = ik(hip, ft, l1, l2, front ? [0, .1, 1] : [0, .1, -1]); set(b, seg(rest[0], rest[1], hip, kn)); set(b + 1, seg(rest[1], rest[2], kn, fo)); if (li === 0) this.foot = M.pt(W, fo);
    });
    // 子供：慣性で上体が揺れる
    const ax = clamp((s.su - this.ps[0]) / Math.max(dt, .008), -80, 80), ay = clamp((s.sv - this.ps[1]) / Math.max(dt, .008), -80, 80); this.ps = [s.su, s.sv]; const tgt = [-ax * .004, -ay * .005 - (air ? .1 : 0)]; for (let i = 0; i < 2; i++) { this.sv[i] += ((tgt[i] - this.sw[i]) * 90 - this.sv[i] * 9) * dt; this.sw[i] = clamp(this.sw[i] + this.sv[i] * dt, -.55, .55); }
    const cheer = o.cheer || 0, big = air && s.big > .55 && s.sh > -6 ? 1 : 0; this.arm = K(this.arm, fall ? .95 : Math.max(cheer, big), 8);
    const sad = bd; const kt = M.mul(sad, M.mul(rotAt(J.kp, 2, this.sw[0] + Math.sin(t * 3) * .02), rotAt(J.kp, 0, this.sw[1] + .10 + gait * .20 - cheer * .2 + gait * w * .07 - (fall ? .35 : 0)))); kt[13] += gait * Math.max(0, cw) * .035 + (cheer ? Math.abs(Math.sin(t * 8)) * .09 * cheer : 0) + (fall ? .10 : 0); set(B.kt, kt);
    const kh = M.mul(kt, M.mul(rotAt(J.kh, 1, look + Math.sin(t * 1.3) * .08 * (1 - gait)), rotAt(J.kh, 0, -.06 - gait * .20 - (o.lookUp || 0) * .5 - this.sw[1] * .6))); set(B.kh, kh); const scare = fall || slip; this.eye = K(this.eye, scare ? 1.45 : big ? 1.25 : 1, 14); this.mo = K(this.mo, scare ? 1.7 : big || cheer ? 1.45 : o.blinkM ?? .55, 12); const bk = Math.sin(t * .9) > .985 && !scare ? .12 : 1; const es = rotAt([0, 1.805, .134], 0, 0, this.eye); es[5] *= bk; es[13] = 1.805 - 1.805 * es[5]; set(B.eyes, M.mul(kh, es)); const ms = rotAt([0, 1.712, .137], 0, 0, this.mo); ms[5] *= scare ? 1.35 : .85; ms[13] = 1.712 - 1.712 * ms[5]; set(B.mouth, M.mul(kh, ms));
    for (const sd of [1, -1]) { const A = sd > 0 ? J.A : J.A.map(mx), L = sd > 0 ? J.L : J.L.map(mx), a = sd > 0 ? B.aL : B.aR, l = sd > 0 ? B.lL : B.lR; const sh = M.pt(kt, A[0]); const grab = M.pt(ne, [sd * .075, 1.30, .27]); const wv = fall ? Math.sin(t * 19 + sd) * .16 : Math.sin(t * 11 + sd) * .07; const upH = M.pt(kt, [sd * (.33 + wv), 1.93 + (fall ? .02 : .05), .05 + wv]); const k = clamp(this.arm * (sd > 0 || fall || cheer ? 1 : .0)); const hand = [0, 1, 2].map(i => lerp(grab[i], upH[i], k)); const [el, hp] = ik(sh, hand, len(sub(A[1], A[0])), len(sub(A[2], A[1])), [sd * .8, -.5, -.2]); set(a, seg(A[0], A[1], sh, el)); set(a + 1, seg(A[1], A[2], el, hp)); const hip = M.pt(kt, L[0]), fo = M.pt(bd, [L[2][0] * (fall ? 1.5 : 1.02 + this.air * .15), L[2][1] + this.air * .07 + (fall ? .15 : 0), L[2][2] + this.sw[1] * .35 + this.air * .08]); const [kn, f2] = ik(hip, fo, len(sub(L[1], L[0])), len(sub(L[2], L[1])), [sd * .7, .1, .8]); set(l, seg(L[0], L[1], hip, kn)); set(l + 1, seg(L[1], L[2], kn, f2)); }
    for (let i = 0; i < NB; i++) { const m = M.mul(W, bone[i] || I4()); const b = i * 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) this.bones[b + r * 4 + c] = m[c * 4 + r]; }
    this.stepSound = hz && !air && !fall && Math.floor(ph * 4) !== this.lastStep ? 1 : 0; this.lastStep = Math.floor(ph * 4);
  }
}
G.GoatRig = Rig; G.buildGoat = build;
})(globalThis);
