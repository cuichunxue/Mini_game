/* GOAT FIGHT KING — goat.js
   GOAT CLIMB KING のヤギ生成（SDF→サーフェスネット→スキニング＋IK）を格闘用に拡張。
   小型白ヤギと巨大黒ヤギは、同じ骨格に別々の体格・毛・角を与えて作る */
(function (G) {
'use strict';
const { clamp, lerp, sm, angd } = G.W, { sub, add, dot, cross, len, nrm } = G.V3, M = G.M4;
const B = { body: 0, chest: 1, neck: 2, head: 3, earL: 4, earR: 5, tail: 6, jaw: 7, FL: 8, FR: 10, RL: 12, RR: 14 }, NB = 16;
// 休息姿勢の関節（前=+Z, 上=+Y）
const J = { hipB: [0, .95, -.12], hipC: [0, .97, .1], neck: [0, 1.06, .44], head: [0, 1.47, .72], tail: [0, 1.06, -.62], jaw: [0, 1.44, .82], ear: [.09, 1.55, .72],
  F: [[.15, .84, .36], [.15, .45, .37], [.15, .06, .37]], R: [[.16, .84, -.42], [.16, .47, -.50], [.16, .06, -.45]] };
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
function build(R, big) {
  const wh = big ? [.022, .020, .024] : [.72, .69, .635], leg = big ? [.013, .012, .014] : [.50, .455, .39], dk = big ? [.028, .025, .025] : [.17, .14, .12], muz = big ? [.055, .045, .042] : [.78, .66, .58], g = []; const P = (a, b, ra, rb, bone, col = wh, o = {}) => g.push({ a, b, ra, rb, bone, col, ...o });
  const w = big ? 1.14 : 1, n = big ? 1.24 : 1;
  P([0, .93, -.44], [0, .95, -.08], .215 * w, .230 * w, B.body, wh, { sx: .92 }); P([0, .93, .0], [0, .97, .30], .235 * w, .230 * w, B.chest, wh, { sx: .9 }); P([0, .84, -.2], [0, .82, .1], .19 * w, .19 * w, B.body);
  if (big) { P([0, 1.12, .10], [0, 1.16, .34], .17, .19, B.chest, wh, { fur: 1.35 }); P([0, .72, .20], [0, .74, .42], .15, .15, B.chest, wh, { fur: 1.7 }); } // 盛り上がった肩と胸毛
  for (const s of [1, -1]) { P([s * .12 * w, .98, .30], [s * .135 * w, .80, .34], .125 * w, .10 * w, B.chest, wh, { k: .03 }); P([s * .10 * w, .97, -.38], [s * .125 * w, .80, -.42], .135 * w, .12 * w, B.body, wh, { k: .03 }); } // 肩・腿の筋肉
  P([0, 1.03, .40], [0, 1.40, .67], .170 * n, .108 * n, B.neck, wh, { sx: .85, fur: big ? 1.5 : 1.1 }); P([0, .93, .42], [0, 1.18, .60], .125 * n, .10 * n, B.neck, wh, { fur: big ? 1.7 : 1.25 });
  P([0, 1.49, .74], [0, 1.47, .86], .100 * (big ? 1.08 : 1), .084, B.head, wh, { sx: .92, fur: .35 }); P([0, 1.46, .88], [0, 1.39, 1.045], .074, .052, B.head, muz, { fur: .12, sx: .92 }); P([0, 1.385, 1.05], [0, 1.385, 1.075], .043, .037, B.head, big ? [.05, .04, .04] : [.55, .36, .34], { fur: 0, cs: 90 });
  P([0, 1.395, .86], [0, 1.345, 1.01], .046, .032, B.jaw, wh, { fur: .2 }); P([0, 1.33, .95], [0, big ? 1.02 : 1.14, .90], big ? .055 : .036, .010, B.jaw, wh, { fur: 1.4, k: .02 });
  P([0, 1.08, -.62], [0, 1.23, -.72], .050, .026, B.tail, wh, { fur: 1.4 });
  for (const s of [1, -1]) { const X = p => s > 0 ? p : mx(p), e = s > 0 ? B.earL : B.earR, ec = big ? [.07, .055, .05] : [.80, .66, .60]; P(X([.075, 1.545, .73]), X([.235, 1.50, .70]), .026, .020, e, ec, { fur: .3, k: .02 }); P(X([.15, 1.525, .715]), X([.205, 1.508, .705]), .036, .026, e, ec, { fur: .3, k: .02 });
    P(X([.050, 1.545, .800]), X([.088, 1.535, .850]), .026, .020, B.head, big ? [.02, .017, .017] : [.62, .55, .46], { fur: .1, k: .02, cs: 200 }); // 眉：真剣な顔
    const f = s > 0 ? B.FL : B.FR, r = s > 0 ? B.RL : B.RR, lw = big ? 1.28 : 1; P(X([.12, .92, .32]), X(J.F[1]), .118 * w, .054 * lw, f); P(X(J.F[1]), X([.15, .13, .37]), .049 * lw, .035 * lw, f + 1, leg, { fur: big ? .7 : .22 }); P(X([.15, .16, .37]), X([.15, .11, .378]), .040 * lw, .042 * lw, f + 1, dk, { fur: .15 });
    P(X([.12, .90, -.42]), X([.155, .66, -.42]), .168 * w, .104 * w, r); P(X([.155, .68, -.43]), X(J.R[1]), .090 * w, .052 * lw, r); P(X(J.R[1]), X([.16, .13, -.455]), .048 * lw, .035 * lw, r + 1, leg, { fur: big ? .7 : .22 }); P(X([.16, .16, -.455]), X([.16, .11, -.447]), .040 * lw, .042 * lw, r + 1, dk, { fur: .15 }); }
  const a = sdfMesh(g, .0245, .05, 1);
  // 角・蹄・目など、輪郭のはっきりした部品
  const V = a.V, I = a.I; const furN = I.length; const push = (o) => { const n = V.length / 14; for (const x of o.V) V.push(x); for (const x of o.I) I.push(x + n); };
  const tube = (pts, rad, seg, col, bone, rid = 0) => { const o = { V: [], I: [] }; pts.forEach((p, i) => { const d = nrm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(0, i - 1)])), x = nrm(cross(d, [.3, .1, 1])), y = cross(d, x); for (let j = 0; j <= seg; j++) { const t = j / seg * 6.2832, n = add(x.map(v => v * Math.cos(t)), y, Math.sin(t)), r = rad(i / (pts.length - 1)) * (1 + rid * (i % 2)); const c = col.map(v => v * (i % 2 && rid ? 1.35 : 1)); o.V.push(...add(p, n, r), ...n, ...c, 0, bone, bone, 1, 0); if (i && j) { const q = i * (seg + 1) + j; o.I.push(q, q - 1, q - seg - 1, q - 1, q - seg - 2, q - seg - 1); } } }); push(o); };
  const ball = (c, r, col, bone, sc = [1, 1, 1]) => { const o = { V: [], I: [] }, N = 10; for (let i = 0; i <= N; i++) for (let j = 0; j <= N * 2; j++) { const t = i / N * Math.PI, f = j / N * Math.PI, n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; o.V.push(c[0] + n[0] * r * sc[0], c[1] + n[1] * r * sc[1], c[2] + n[2] * r * sc[2], ...nrm([n[0] / sc[0], n[1] / sc[1], n[2] / sc[2]]), ...col, 0, bone, bone, 1, 0); if (i && j) { const q = i * (N * 2 + 1) + j, w = N * 2 + 1; o.I.push(q, q - 1, q - w, q - 1, q - w - 1, q - w); } } push(o); };
  for (const s of [1, -1]) { const X = p => s > 0 ? p : mx(p); const h = [], N = big ? 40 : 28; for (let i = 0; i <= N; i++) { const t = i / N, an = .25 + t * (big ? 3.5 : 2.2), rr = big ? .36 : .27; h.push(X([.048 + (big ? t * .30 + t * t * .16 : t * t * .12), 1.555 + Math.sin(an) * rr - .06, .78 - (1 - Math.cos(an)) * rr * .82])); } tube(h, t => lerp(big ? .062 : .038, .006, Math.pow(t, big ? 1.5 : 1.2)), 10, big ? [.062, .050, .042] : [.30, .235, .165], B.head, big ? .16 : .12);
    ball(X([.080, 1.503, .838]), .025, big ? [1.5, .32, .03] : [.92, .62, .14], B.head); ball(X([.0965, 1.503, .850]), .0135, [.01, .01, .01], B.head, [.7, .42, 1.25]); ball(X([.103, 1.512, .845]), .0045, [2.4, 2.4, 2.4], B.head); ball(X([.024, 1.40, 1.105]), .008, [.04, .02, .02], B.head, [1, .7, .6]);
    for (const [q, bn] of [[J.F[2], s > 0 ? B.FL : B.FR], [J.R[2], s > 0 ? B.RL : B.RR]]) for (const z of [1, -1]) { const lw = big ? 1.3 : 1, c = X([q[0] + z * .021 * lw, 0, q[2] + .012]); tube([[c[0], .115, c[2] - .012], [c[0], .06, c[2]], [c[0], .004, c[2] + .012], [c[0], 0, c[2] + .012]], t => t < .99 ? lerp(.024, .034, t) * lw : .001, 8, [.055, .045, .04], bn + 1); } }
  const m = R.skinMesh(V, I); m.fur = furN; return m;
}

// ---- アニメーション ----

const rotAt = (p, ax, a, s = 1) => { const c = Math.cos(a), n = Math.sin(a); const m = ax === 0 ? [1, 0, 0, 0, 0, c, n, 0, 0, -n, c, 0] : ax === 1 ? [c, 0, -n, 0, 0, 1, 0, 0, n, 0, c, 0] : [c, n, 0, 0, -n, c, 0, 0, 0, 0, 1, 0]; const o = new Float32Array(16); for (let i = 0; i < 12; i++) o[i] = m[i] * s; o[15] = 1; const q = M.pt(o, p); o[12] = p[0] - q[0]; o[13] = p[1] - q[1]; o[14] = p[2] - q[2]; return o; };
function seg(a, b, A, Bp) { // 休息の線分a→bを、姿勢の線分A→Bへ回す
  const d = nrm(sub(b, a)), e = nrm(sub(Bp, A)); const c = dot(d, e), x = cross(d, e), k = 1 / (1 + Math.max(c, -.98)); const m = new Float32Array([c + x[0] * x[0] * k, x[2] + x[0] * x[1] * k, -x[1] + x[0] * x[2] * k, 0, -x[2] + x[0] * x[1] * k, c + x[1] * x[1] * k, x[0] + x[1] * x[2] * k, 0, x[1] + x[0] * x[2] * k, -x[0] + x[1] * x[2] * k, c + x[2] * x[2] * k, 0, 0, 0, 0, 1]); const q = M.pt(m, a); m[12] = A[0] - q[0]; m[13] = A[1] - q[1]; m[14] = A[2] - q[2]; return m; }
function ik(h, t, l1, l2, pole) { let d = sub(t, h), L = len(d); const mxl = (l1 + l2) * .995; if (L > mxl) { t = add(h, d, mxl / L); d = sub(t, h); L = mxl; } L = Math.max(L, Math.abs(l1 - l2) + .02); const n = nrm(d), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), k = Math.sqrt(Math.max(0, l1 * l1 - a * a)); let p = sub(pole, n.map(x => x * dot(pole, n))); p = nrm(p); return [add(add(h, n, a), p, k), t]; }

class Rig {
  constructor(id, sc) { this.id = id; this.sc = sc; this.bones = new Float32Array(NB * 12); this.ph = 0; this.p = { cr: 0, hd: 0, rear: 0, roll: 0, air: 0, gait: 0, run: 0, look: 0, eat: 0, brace: 0, bleat: 0 }; this.sq = 0; this.sqV = 0; this.pv = [0, 0]; this.vh = null; this.ear = 0; this.earV = 0; this.last = 0; this.foot = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; }
  impact(k) { this.sqV -= k; }
  update(g, foe, dt, t, sim, o = {}) {
    const p = this.p, S = this.sc, K = (k, v, r) => p[k] = lerp(p[k], v, 1 - Math.exp(-r * dt)); const st = g.st, spd = Math.hypot(g.vx, g.vz), rag = !!g.q || st === 'fall', cling = st === 'cling', air = !g.gnd && !cling;
    const win = st === 'win' && o.eat; const head = { prep: .8, charge: 1, butt: 1.05, mega: 1, guard: .95, lock: 1.02, skid: .45 }[st] || (g.paw > 0 ? .85 : 0), rear = st === 'hamUp' ? 1 : st === 'hamAir' ? (g.vy > 0 ? .8 : -.12) : st === 'gold' ? .85 * sm(0, .3, g.t) * (1 - sm(.55, .75, g.t)) : 0;
    K('cr', { charge: .55 + .45 * g.chg, prep: .45, guard: .7, lock: .55 + .12 * Math.sin(t * 8 + this.id), stun: .35, hamLand: .8 * (1 - clamp(g.t / .4)) }[st] || (cling ? .3 : 0), 13); K('hd', st === 'hamAir' && g.vy < 3 ? 1.15 : head, st === 'butt' ? 40 : 15); K('rear', rear, st === 'hamAir' ? 11 : 12); K('air', air ? 1 : 0, 14); K('eat', win ? 1 : 0, 3.5); K('brace', st === 'guard' || st === 'lock' || st === 'charge' || st === 'skid' ? 1 : 0, 12); K('bleat', o.bleat ? 1 : 0, 20);
    this.sqV += (-this.sq * 210 - this.sqV * 17) * dt; this.sq = clamp(this.sq + this.sqV * dt, -.42, .22);
    // 進行方向と体の向きの差（横歩き・後退を脚に反映）
    const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw), fv = (g.vx * fx + g.vz * fz) / S, sv = (g.vx * fz - g.vz * fx) / S; const ax = clamp((g.vx - this.pv[0]) / Math.max(dt, .004), -90, 90), az = clamp((g.vz - this.pv[1]) / Math.max(dt, .004), -90, 90); this.pv = [g.vx, g.vz]; const la = ax * fz - az * fx, fa = ax * fx + az * fz;
    K('roll', st === 'dodge' ? clamp(-sv * .03, -.42, .42) : clamp(la * -.006, -.3, .3) + (g.lean || 0) * .3, 9); K('look', foe && !rag && head < .3 && !win ? clamp(angd(g.yaw, Math.atan2(foe.x - g.x, foe.z - g.z)), -1, 1) : 0, 8);
    let hh = g.y; if (this.vh == null || dt > .1 || air || cling || Math.abs(this.vh - hh) > 1.2) this.vh = hh; else this.vh = lerp(this.vh, hh, 1 - Math.exp(-30 * dt)); const pos = [g.x, this.vh, g.z]; let W;
    if (g.q) W = (() => { const c = add(pos, [0, .9 * S, 0]), m = M.quat(g.q, [0, 0, 0], [0, 0, 0], S), k = M.pt(m, [0, .9, 0]); m[12] = c[0] - k[0]; m[13] = c[1] - k[1]; m[14] = c[2] - k[2]; return m; })();
    else if (cling) { const a = Math.atan2(g.z, g.x), up = [Math.cos(a), 0, Math.sin(a)], fw = [0, 1, 0]; W = M.basis(cross(up, fw), up, fw, add(pos, up, -g.s.r * .95), S); }
    else { let up = [0, 1, 0], fw = [fx, 0, fz], X = cross(up, fw); if (air && st !== 'hamAir') { const a = clamp(g.vy * .02, -.5, .4); up = add([0, Math.cos(a), 0], fw, -Math.sin(a)); fw = cross(X, up); } const c = Math.cos(p.roll), n = Math.sin(p.roll), X2 = add(X.map(x => x * c), up, n); up = add(up.map(x => x * c), X, -n); W = M.basis(X2, up, fw, pos, S); }
    this.world = W;
    // 歩容：並足 → 駆け足 → 全力疾走
    const v = cling ? 12 : spd / S, run = clamp(v / 5), gait = clamp((v - 3.4) / 5), stride = lerp(.55, 1.3, gait), hz = rag || air || v < .25 || st === 'skid' ? 0 : clamp(v / (stride * 2.1), .9, this.id ? 3.3 : 4.6); this.ph += hz * dt; const ph = this.ph, w = Math.sin(ph * 6.2832), cw = Math.cos(ph * 6.2832), gd = 1 - p.air;
    const bob = gd * gait * Math.abs(w) * .07 * run, pitch = gd * gait * w * .11 + this.sq * -.1 + p.eat * .16 + clamp(-fa * .0022, -.14, .16) * gd, trem = st === 'charge' ? Math.sin(t * 60) * .006 * g.chg : st === 'lock' ? Math.sin(t * 34 + this.id) * .008 : 0;
    const drop = -p.cr * .20 + this.sq * .55, br = Math.sin(t * 2.4 + this.id) * .008; const ra = Math.max(0, p.rear) * 1.12, rf = Math.min(0, p.rear);
    let bd = M.mul(rotAt([0, .84, -.42], 0, -ra - rf * 1.2), rotAt(J.hipB, 0, pitch + p.cr * .06)); bd[13] += bob + drop + br; bd[12] += trem; bd[14] -= p.cr * .06 * (st === 'charge' ? 1.4 : 1); const flex = air ? .1 : gait * cw * .13; const ch = M.mul(bd, rotAt(J.hipC, 0, flex - ra * .12));
    const hd = p.hd, eat = p.eat; const ne = M.mul(ch, M.mul(rotAt(J.neck, 1, p.look * .45), rotAt(J.neck, 0, -.05 + gait * .28 * (1 - hd) - gait * w * .08 + hd * (this.id ? .62 : .74) + eat * 1.75 + ra * .38 + (rag ? Math.sin(t * 11) * .35 : 0)))); const h = M.mul(ne, M.mul(rotAt(J.head, 1, p.look * .5 + (rag ? Math.sin(t * 13) * .3 : 0)), rotAt(J.head, 0, (this.id ? .40 : .24) * (1 - hd) * (1 - eat) - .10 * gait * (1 - hd) + hd * .62 - eat * .35 + (eat > .8 ? Math.sin(t * 9) * .05 : 0) + ra * .25 - p.bleat * .3)));
    this.earV += ((-fa * .006 - this.ear) * 120 - this.earV * 9) * dt; this.ear = clamp(this.ear + this.earV * dt, -.8, .8); const fl = p.air * .5 + gait * .4 + this.ear + Math.sin(t * 7 + 1) * .04 + (rag ? Math.sin(t * 17) * .6 : 0);
    const bone = []; const set = (i, m) => bone[i] = m; set(0, bd); set(1, ch); set(2, ne); set(3, h); set(B.earL, M.mul(h, rotAt(J.ear, 2, fl))); set(B.earR, M.mul(h, rotAt(mx(J.ear), 2, -fl))); set(B.tail, M.mul(bd, M.mul(rotAt(J.tail, 1, Math.sin(t * (hd > .5 ? 14 : 6)) * .3), rotAt(J.tail, 0, gait * -.35 - p.air * .5)))); set(B.jaw, M.mul(h, rotAt(J.jaw, 0, p.bleat * .48 + (rag ? .3 : 0) + (eat > .8 ? .12 + Math.sin(t * 13) * .12 : 0))));
    const legs = [[B.FL, J.F, 1, ch, .10], [B.FR, J.F, -1, ch, .30], [B.RL, J.R, 1, bd, .62], [B.RR, J.R, -1, bd, .80]], IW = M.inv(W); const sd0 = clamp(sv / Math.max(v, .1), -1, 1), fd = clamp(fv / Math.max(v, .1), -1, 1);
    legs.forEach(([b, jj, sd, par, off], li) => {
      const rest = sd > 0 ? jj : jj.map(mx), hip = M.pt(par, rest[0]), front = li < 2; let ft = [...rest[2]];
      if (rag || air && st !== 'hamAir') { const a = t * (this.id ? 11 : 16) + li * 1.7; const u = M.pt(par, [rest[2][0] * 1.5, .22 + Math.cos(a) * .22, rest[2][2] + Math.sin(a) * .38 + (st === 'hop' ? (front ? .28 : -.25) : 0)]); ft = u; }
      else if (front && ra > .08) { const k = clamp(ra * 1.4); const tk = M.pt(ch, [rest[2][0], .47 + Math.sin(t * 9 + li * 2) * .04, rest[2][2] + .20 + (li ? .07 : 0)]); ft = [0, 1, 2].map(i => lerp(rest[2][i], tk[i], k)); }
      else if (st === 'hamAir') ft = M.pt(par, [rest[2][0], front ? .16 : .12, rest[2][2] + (front ? .30 : -.20)]);
      else {
        const q0 = (ph + off * lerp(1, .6, gait)) % 1, sf = lerp(.6, .42, gait); let z = 0, y = 0; if (hz) { if (q0 < sf) z = lerp(.5, -.5, q0 / sf); else { const q = (q0 - sf) / (1 - sf); z = lerp(-.5, .5, q * q * (3 - 2 * q)); y = Math.sin(q * Math.PI); } } const am = stride * run * .62; ft[0] *= 1 + p.brace * .45; ft[0] += z * am * sd0 * .7; ft[2] += z * am * (cling ? 1 : fd) + p.brace * (front ? .10 : -.14); let lift = y * lerp(.12, .30, gait) * run;
        if (li === 0 && (g.paw > 0 || st === 'charge') && !hz) { const q = (t * 2.6) % 1; lift += Math.max(0, Math.sin(q * 6.28)) * .24; ft[2] += Math.cos(q * 6.28) * .17; }
        if (!cling) { const wp = M.pt(W, ft), i = sim ? sim.solid(wp[0], wp[2]) : 0; const gh = i >= 0 ? G.FS.height(wp[0], wp[2]) : pos[1] - .12; ft = M.pt(IW, [wp[0], clamp(gh, pos[1] - .5 * S, pos[1] + .4 * S), wp[2]]); } ft[1] += lift + .06;
      }
      const l1 = len(sub(rest[1], rest[0])), l2 = len(sub(rest[2], rest[1])); const [kn, fo] = ik(hip, ft, l1, l2, front ? [0, .1, 1] : [0, .1, -1]); set(b, seg(rest[0], rest[1], hip, kn)); set(b + 1, seg(rest[1], rest[2], kn, fo)); this.foot[li] = M.pt(W, [fo[0], fo[1] - .05, fo[2]]);
    });
    for (let i = 0; i < NB; i++) { const m = M.mul(W, bone[i]), b = i * 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) this.bones[b + r * 4 + c] = m[c * 4 + r]; if (i === 3) this.headM = m; }
    const n = Math.floor(ph * 4); this.step = hz && n !== this.last ? 1 + (n & 3) : 0; this.last = n; this.horn = M.pt(this.headM, [0, 1.62, .86]); this.mouth = M.pt(this.headM, [0, 1.40, 1.1]);
  }
}
G.GoatRig = Rig; G.buildGoat = build; G.NB = NB;
})(globalThis);
