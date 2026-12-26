/* models.js : イルカ・子供・サメ・魚・珊瑚・岩・椰子など。前方は -Z。色の4番目は光沢（1を超える分は発光） */
(function (D) {
'use strict';
const { V, M, lerp, sm, clamp, smin, nets, join, xform, ball, tube } = D, H = Math.hypot, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const hex = (h, a = .5) => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)).concat(a);
// 半径表 [z, 幅, 高さ, 中心y] をなめらかに補間
function table(T) { return z => { let i = 0; while (i < T.length - 2 && z > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], h = b[0] - a[0], t = clamp((z - a[0]) / h), o = [0, 0, 0]; for (let k = 1; k < 4; k++) { const p = T[i - 1] || a, q = T[i + 2] || b, m0 = (b[k] - p[k]) / (b[0] - p[0] || 1) * h, m1 = (q[k] - a[k]) / (q[0] - a[0] || 1) * h, t2 = t * t, t3 = t2 * t; o[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1; } return o; }; }
function loft(R, z0, z1) { return (x, y, z) => { const zc = clamp(z, z0, z1), [w, h, c] = R(zc), dz = z - zc, r = Math.min(w, h); return H((H(x / w, (y - c) / h) - 1) * r > 0 ? (H(x / w, (y - c) / h) - 1) * r : 0, dz) + Math.min(0, (H(x / w, (y - c) / h) - 1) * r); }; }
// ひれ: h=根元からの距離, c=前後位置（後ろが正）, t=厚み方向
function fin(h, c, t, L, half, sweep, th) { const u = h / L, v = clamp(u, 0, .995), k = half * Math.pow(1 - Math.pow(v, 1.7), .62), q = H((c - sweep * v * v) / Math.max(k, .001), t / (th * (1 - v * .45))); return Math.max((q - 1) * th, (u - 1) * L, -h - half * .5); }
// 表面に貼り付く線（口・えら）
function onSkin(f, pts, dir, lift = 0) { return pts.map(p => { let q = p.slice(); for (let i = 0; i < 40; i++) { const d = f(...q); if (Math.abs(d) < .0008) break; q = V.add(q, V.mul(dir, -d * .7)); } return V.add(q, V.mul(dir, lift)); }); }

const O = {};
// ================= BLUE DOLPHIN =================
O.dolphin = () => {
  const R = table([[-1.33, .022, .02, -.075], [-1.27, .05, .036, -.075], [-1.08, .075, .058, -.07], [-1.0, .115, .1, -.045], [-.88, .19, .195, .0], [-.62, .255, .265, .0], [-.25, .29, .305, -.01], [.12, .265, .28, -.005], [.5, .185, .2, .02], [.85, .1, .125, .035], [1.1, .05, .07, .04], [1.24, .03, .035, .04]]);
  const body = loft(R, -1.32, 1.24);
  const f = (x, y, z) => {
    const ax = Math.abs(x); let d = body(x, y, z);
    d = smin(d, fin(y - .22, z + .2, x, .34, .19, .24, .034), .07);
    const a = .62, cx = ax - .2, cy = y + .16, h = cx * Math.cos(a) - cy * Math.sin(a), t = cx * Math.sin(a) + cy * Math.cos(a);
    d = smin(d, fin(h, z + .5, t, .5, .13, .3, .03), .05);
    d = smin(d, fin(ax, z - 1.2, y - .04, .42, .13, .24, .026), .05);
    return d;
  };
  const b0 = hex('#164f86', .85), b1 = hex('#4391c6', .85), w = hex('#eef7fa', .8), dk = hex('#0f3a63', .8);
  const col = (x, y, z, n) => { const wob = .03 * Math.sin(z * 5 + .6), side = y + .02 + wob + sm(.2, 1.1, z) * -.12, belly = sm(-.02, -.13, side) * (Math.abs(x) > .33 ? .25 : 1), back = sm(.0, .2, y + .05); let c = mix(b1, b0, back); c = mix(c, w, belly); if (z > 1.05 || (y > .36 && z > -.5)) c = mix(c, dk, .55); if (z < -1.0 && y > -.07) c = mix(c, b0, .5); return c; };
  const m = nets(f, col, [-.72, -.55, -1.4], [.72, .66, 1.52], D.fine ? .021 : .027);
  const parts = [m];
  for (const s of [-1, 1]) {
    const e = onSkin(f, [[s * .3, .03, -.93]], [s, 0, 0], -.012)[0];
    parts.push(ball(e, [.02, .04, .045], hex('#e9f4f8', .9), 10), ball([e[0] + s * .008, e[1], e[2] - .004], [.017, .03, .034], hex('#07131f', 1), 10), ball([e[0] + s * .022, e[1] + .013, e[2] - .014], .0085, [2, 2, 2, 1.6], 6));
    const mouth = []; for (let i = 0; i <= 14; i++) { const t = i / 14; mouth.push([s * .3, -.075 - .018 * Math.sin(t * 3) + .055 * t * t, -1.31 + t * .4]); }
    parts.push(tube(onSkin(f, mouth, [s, 0, 0], .001), t => .0065 * Math.sin(Math.min(1, t * 1.1 + .08) * 3), hex('#0b2747', .3), 5));
  }
  parts.push(ball([0, .235, -.72], [.028, .012, .03], hex('#071c33', .3), 8));
  return join(...parts);
};
// ================= LITTLE RIDER =================（部品ごと。原点は関節）
O.kid = () => {
  const skin = hex('#f2b48c', .35), hair = hex('#4a2a17', .45), vest = hex('#ff5a12', .4), whi = hex('#fff6e6', .4), sh = hex('#1552a8', .35), cap = (a, b, r0, r1) => (x, y, z) => { const p = [x - a[0], y - a[1], z - a[2]], d = V.sub(b, a), t = clamp(V.dot(p, d) / V.dot(d, d)); return H(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - lerp(r0, r1, t); };
  const torso = (x, y, z) => { let d = (H(x / .145, (y - .2) / .27, z / .115) - 1) * .115; d = smin(d, (H(x / .165, (y - .24) / .17, z / .135) - 1) * .135, .05); return smin(d, cap([0, .38, 0], [0, .5, -.01], .055, .05)(x, y, z), .05); };
  const tcol = (x, y, z) => y > .425 ? skin : y < .06 ? sh : Math.abs(y - .25) < .025 ? whi : Math.abs(x) < .012 && z < 0 ? hex('#33211a') : vest;
  const T = join(nets(torso, tcol, [-.22, -.12, -.2], [.22, .52, .2], .0125), ball([0, .43, -.01], [.082, .03, .078], hex('#ffd23b', .4), 10));
  const hd = (x, y, z) => { let d = (H(x / .172, y / .178, z / .168) - 1) * .168; d = smin(d, (H(x / .12, (y + .1) / .09, (z + .06) / .1) - 1) * .09, .07); d = smin(d, H(x, y + .025, z + .178) - .021, .025); return Math.min(d, smin(d, (H((Math.abs(x) - .175) / .028, (y + .01) / .045, (z - .01) / .036) - 1) * .028, .015)); };
  const face = (x, y, z) => { const ck = Math.exp(-((Math.abs(x) - .092) ** 2 + (y + .052) ** 2) * 900) * (z < 0 ? 1 : 0); return mix(skin, hex('#ee7a62', .35), ck * .65); };
  const lock = (a, b, r0, r1) => cap(a, b, r0, r1), locks = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, c = Math.cos(a), s = Math.sin(a); locks.push(lock([c * .13, .1, s * .12 + .03], [c * .2, .06 + .05 * Math.sin(i * 2.3), s * .17 + .09], .06, .012)); }
  locks.push(lock([-.05, .13, -.12], [-.1, .075, -.175], .055, .016), lock([.04, .14, -.12], [.055, .075, -.18], .055, .016), lock([.0, .17, .0], [.05, .27, .07], .06, .008), lock([.0, .17, .02], [-.05, .25, .12], .06, .008));
  const hairF = (x, y, z) => { let d = Math.max((H(x / .188, (y - .015) / .19, (z - .016) / .185) - 1) * .185, -(y * .75 + z * 1 + .06)); d = Math.max(d, -(y + .11)); for (const l of locks) d = smin(d, l(x, y, z), .035); return d; };
  const parts = [nets(hd, face, [-.23, -.23, -.24], [.23, .22, .22], .0125), nets(hairF, () => hair, [-.27, -.17, -.24], [.27, .33, .3], .0135)];
  for (const s of [-1, 1]) parts.push(ball([s * .066, .012, -.153], [.03, .036, .017], hex('#ffffff', .8), 10), ball([s * .063, .01, -.163], [.021, .028, .012], hex('#26150c', 1), 10), ball([s * .063 + .008, .021, -.1735], .0072, [2, 2, 2, 1.5], 6), tube([[s * .036, .088, -.16], [s * .066, .096, -.153], [s * .098, .074, -.146]], .0065, hair, 5));
  const sm1 = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * 2 - 1; sm1.push([t * .058, -.085 + t * t * .03, -.166 + t * t * .018]); }
  parts.push(tube(sm1, .011, hex('#8e2226', .5), 6));
  const leg = s => { const a = cap([s * .07, .02, 0], [s * .27, -.06, -.17], .078, .058), b = cap([s * .27, -.06, -.17], [s * .275, -.31, .03], .052, .038), c = cap([s * .275, -.33, .03], [s * .28, -.35, -.1], .04, .028); return nets((x, y, z) => smin(smin(a(x, y, z), b(x, y, z), .03), c(x, y, z), .03), (x, y, z) => Math.abs(x) < .24 ? sh : skin, [s < 0 ? -.36 : -.05, -.42, -.27], [s < 0 ? .05 : .36, .13, .13], .015); };
  const arm = nets((x, y, z) => smin(cap([0, 0, 0], [0, -.012, -.17], .05, .038)(x, y, z), smin(cap([0, -.012, -.17], [0, 0, -.33], .037, .028)(x, y, z), H(x, y, z + .355) - .042, .03), .02), (x, y, z) => z > -.075 ? hex('#fff6e6') : skin, [-.08, -.08, -.42], [.08, .08, .08], .0125);
  return { torso: T, head: join(...parts), legs: join(leg(-1), leg(1)), arm };
};
// ================= サメ =================
O.shark = kind => {
  const meg = kind === 'meg', ham = kind === 'ham', fast = kind === 'fast', L = 3, k = meg ? 1.22 : fast ? .8 : 1;
  const R = table([[-3.0, .05, .05, .04], [-2.88, .17 * k, .12 * k, .04], [-2.5, .37 * k, .3 * k, .02], [-1.9, .54 * k, .54 * k, 0], [-1.1, .64 * k, .7 * k, 0], [-.2, .62 * k, .7 * k, 0], [.7, .44 * k, .5 * k, .03], [1.6, .22 * k, .26 * k, .06], [2.2, .13 * k, .13 * k, .08], [2.5, .09, .1, .1]]);
  const body = loft(R, -2.99, 2.5), mz = -2.28, my = -.27 * k, cutf = (x, y, z) => (H(x / (.36 * k), (y - my + (z - mz) * .1) / ((meg ? .17 : .11) * k), (z - mz) / .5) - 1) * .11 * k;
  const base = (x, y, z) => {
    const ax = Math.abs(x); let d = body(x, y, z);
    if (ham) d = smin(d, (H(x / 1.02, (y - .03) / .1, (z + 2.72 - ax * ax * .12) / .24) - 1) * .1, .16);
    d = smin(d, fin(y - .5 * k, z + .35, x, .95 * k, .5 * k, .72, .06 * k), .14);
    d = smin(d, fin(y - .2, z - 1.55, x, .3, .13, .2, .05), .06);
    const a = .38, cx = ax - .42 * k, cy = y + .28 * k, h = cx * Math.cos(a) - cy * Math.sin(a), t = cx * Math.sin(a) + cy * Math.cos(a);
    d = smin(d, fin(h, z + 1.15, t, 1.3 * k, .36 * k, 1.0, .06 * k), .12);
    d = smin(d, fin(-y - .1, z - 1.1, H(ax - .1) - .02, .38, .16, .22, .05), .06);
    d = smin(d, fin(y - .08, z - 2.42, x, 1.12 * k, .25 * k, .85, .055 * k), .08); d = smin(d, fin(.12 - y, z - 2.42, x, .8 * k, .22 * k, .5, .055 * k), .08);
    return d;
  };
  const f = (x, y, z) => Math.max(base(x, y, z), z < -1.6 ? -cutf(x, y, z) : -9);
  const [c0, c1] = meg ? ['#34424b', '#64747e'] : ham ? ['#4b4a34', '#7a7657'] : fast ? ['#0d2c66', '#2f63b4'] : ['#3a4850', '#6d7f88'], top = hex(c0, .7), mid = hex(c1, .7), bel = hex(meg ? '#c9cdc4' : '#eef1ee', .6), red = hex('#8e1f28', .8);
  const col = (x, y, z) => { if (z < -1.7 && cutf(x, y, z) < .035) return mix(hex('#5a0d16', .8), red, sm(-2.0, -2.6, z)); const n = Math.sin(z * 7 + x * 4) * .5 + Math.sin(z * 13.7 - y * 9 + x * 6) * .5, e = y / k + .1 + n * .025, c = mix(bel, mix(mid, top, sm(-.05, .5, e)), sm(-.05, .03, e)); if (meg) { const s = Math.sin(z * 3.1 + y * 5) * Math.sin(z * 9 + x * 3 + y * 2); return mix(c, hex('#101619', .7), sm(.45, .95, s) * .6); } return c; };
  const parts = [nets(f, col, [-1.62 * k, -1.35 * k, -3.12], [1.62 * k, 1.75 * k, 3.7], D.fine ? .056 : .068)];
  for (const s of [-1, 1]) {
    const ez = ham ? -2.62 : -2.42, e = ham ? [s * 1.0, .03, ez] : onSkin(base, [[s * .9, .1 * k, ez]], [s, 0, 0], -.02)[0];
    parts.push(ball(e, [.05, .058, .062].map(v => v * (meg ? 1.15 : 1)), hex(meg ? '#d9a11c' : '#0a0d10', 1), 10), ball([e[0] + s * .03, e[1], e[2] - .008], [.032, meg ? .055 : .03, .03], hex('#020304', 1), 8));
    for (let g = 0; g < 5; g++) { const z = -1.62 + g * .13, q = []; for (let i = 0; i <= 6; i++) q.push([s * 1.1 * k, (-.22 + i / 6 * .42) * k, z + Math.sin(i / 6 * 3.1) * .05]); parts.push(tube(onSkin(base, q, [s, 0, 0]), t => .013 * k * Math.sin(t * 3.1), hex('#11181c', .3), 5)); }
  }
  // 歯
  const n = 15; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = lerp(-1.25, 1.25, i / (n - 1)), x = Math.sin(a) * .3 * k, z = mz + .12 - Math.cos(a) * .52, h = (meg ? .12 : .085) * k * (1 - Math.abs(a) * .25), y0 = my + (j ? -.1 : .1) * k * (meg ? 1.35 : 1); parts.push(tube([[x, y0, z], [x * .98, y0 + (j ? 1 : -1) * h, z + .03]], t => .034 * k * (1 - t) + .001, hex('#fbf7ea', j ? .8 : .9), 4)); }
  return join(...parts);
};
// ================= 小物 =================
const nz = (x, y, z) => Math.sin(x * 2.1 + y * 1.3) * Math.sin(y * 1.9 + z * 1.7) * Math.sin(z * 2.3 - x * .9) + .5 * Math.sin(x * 4.7 + 2) * Math.sin(y * 4.1 + z) * Math.sin(z * 5.1);
O.fish = () => { const R = table([[-.5, .02, .03, 0], [-.3, .07, .15, 0], [0, .09, .19, 0], [.3, .05, .09, 0], [.42, .02, .04, 0]]), b = loft(R, -.5, .42); return join(nets((x, y, z) => smin(Math.min(b(x, y, z), fin(Math.abs(y), z - .4, x, .22, .09, .16, .024)), fin(y - .1, z, x, .16, .14, .16, .024), .03), (x, y, z) => { const s = sm(.4, .6, Math.sin(z * 16) * .5 + .5); return [lerp(1, .95, s), lerp(1, .95, s), lerp(1, .95, s), .8]; }, [-.14, -.28, -.55], [.14, .32, .66], .036), ball([.055, .04, -.33], .026, [.01, .01, .01, 1], 6), ball([-.055, .04, -.33], .026, [.01, .01, .01, 1], 6)); };
O.rock = () => nets((x, y, z) => (H(x, y * .72, z) - 1 + nz(x * 1.6, y * 1.6, z * 1.6) * .2 + Math.abs(Math.sin(y * 7 + x)) * .04) * .7, (x, y, z, n) => mix(hex('#3b352f', .35), hex('#8c7b63', .2), clamp(n[1] * .6 + .35 + nz(x * 4, y * 4, z * 4) * .3)), [-1.35, -1.75, -1.35], [1.35, 1.75, 1.35], .1);
O.log = () => { const w = hex('#6b4324', .3), a = join(tube([[-1.6, 0, 0], [1.6, 0, 0]], .34, t => mix(w, hex('#8d6037', .3), Math.sin(t * 40) * .5 + .5), 12), ball([-1.6, 0, 0], [.03, .34, .34], hex('#d3a56b', .2), 10), ball([1.6, 0, 0], [.03, .34, .34], hex('#d3a56b', .2), 10)), P = [a, xform(a, M.chain(M.t(.1, -.02, .66), M.ry(.04))), xform(a, M.chain(M.t(-.12, .02, -.66), M.ry(-.05)))]; for (const x of [-1, 1]) P.push(tube([[x, .2, -1.05], [x + .03, .4, 0], [x, .2, 1.05]], .06, hex('#c9b184', .2), 6)); return join(...P); };
O.coral = () => { const P = [], r = D.rng(5), go = (p, d, l, w, n) => { const q = V.add(p, V.mul(d, l)); P.push(tube([p, V.lerp(p, q, .5), q], t => w * (1 - t * .3), t => [1, 1, 1, .3].map((v, i) => i < 3 ? .5 + (4 - n + t) * .13 : v), 6)); if (!n) { P.push(ball(q, w * .9, [1.1, 1.1, 1.1, .3], 5)); return; } for (let i = 0; i < (n > 2 ? 4 : 2); i++) go(q, V.norm([d[0] + (r() - .5) * 1.7, d[1] * .8 + .25, d[2] + (r() - .5) * 1.7]), l * .74, w * .72, n - 1); }; go([0, -.1, 0], [0, 1, 0], .5, .13, 3); return join(...P); };
O.brain = () => nets((x, y, z) => (H(x, y * 1.3, z) - .9 + Math.sin(x * 9 + Math.sin(z * 6) * 2) * .05) * .8, (x, y, z) => { const g = Math.sin(x * 9 + Math.sin(z * 6) * 2) * .3 + .65; return [g, g, g, .3]; }, [-1.1, -.4, -1.1], [1.1, .85, 1.1], .085);
O.palm = () => { const P = [], tr = []; for (let i = 0; i <= 10; i++) { const t = i / 10; tr.push([t * t * 1.7, t * 7, 0]); } P.push(tube(tr, t => .24 - t * .11, t => mix(hex('#5d4329', .2), hex('#a07b4e', .2), Math.sin(t * 75) * .5 + .5), 7)); const c = tr[10];
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, up = .55 + (i % 3) * .22, m = { p: [], n: [], c: [], i: [] }; for (let j = 0; j <= 9; j++) { const t = j / 9, r = t * 3.3, y = up * r - t * t * 3.6 * up - t * .5, w = .5 * Math.sin(Math.min(1, t * 1.05 + .06) * 3.1) + .02; for (const s of [-1, 0, 1]) { const x = Math.cos(a) * r - Math.sin(a) * w * s, z = Math.sin(a) * r + Math.cos(a) * w * s; m.p.push(c[0] + x, c[1] + y - Math.abs(s) * w * .55, z); m.n.push(...V.norm([-Math.sin(a) * s * .6, 1, Math.cos(a) * s * .6])); m.c.push(...mix(hex('#1d6a23', .5), hex('#7fb63a', .5), t * .7 + Math.abs(s) * .15)); } if (j < 9) { const q = j * 3; m.i.push(q, q + 1, q + 3, q + 3, q + 1, q + 4, q + 1, q + 2, q + 4, q + 4, q + 2, q + 5); } } P.push(m); }
  for (const a of [0, 2, 4]) P.push(ball([c[0] + Math.cos(a) * .24, c[1] - .2, Math.sin(a) * .24], .17, hex('#5a3717', .4), 7)); return join(...P); };
O.ring = () => { const q = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832; q.push([Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0]); } return tube(q, .1, [1.6, .95, .18, 1.7], 8); };
O.crystal = () => { const P = []; for (const [x, z, h, t] of [[0, 0, 1.5, 0], [.35, .1, .9, .4], [-.3, .2, 1, -.4], [.05, -.35, .8, .2]]) P.push(tube([[x, -.2, z], [x + t * h * .6, h * .75, z], [x + t * h * .8, h, z]], u => u < .6 ? .2 : .0, [1, 1, 1, 1.9], 5)); return join(...P); };
// 海底洞窟: 中心線に沿う岩の筒
O.cave = (path, s0, s1) => { const m = { p: [], n: [], c: [], i: [] }, K = 30, S = 4, N = Math.round((s1 - s0) / S), at = (j, i) => { const s = s0 + j * S, [cx, cy, r] = path(s), a = (i % K) / K * 6.2832, X = Math.cos(a), Y = Math.sin(a), n = nz(X * 2.4 + s * .13, Y * 2.4 + s * .07, s * .21) * 1.5 + nz(X * 6, Y * 6 + s * .3, s * .5) * .6, q = r * 1.12 + 1.2 + n; return [cx + X * q, cy + Y * q, -s]; };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= K; i++) { const p = at(j, i), a = V.sub(at(j, i + 1), at(j, i + K - 1)), b = V.sub(at(j + 1, i), at(Math.max(0, j - 1), i)); m.p.push(...p); let n = V.norm(V.cross(a, b)); const [cx, cy] = path(s0 + j * S); if (n[0] * (cx - p[0]) + n[1] * (cy - p[1]) < 0) n = V.mul(n, -1); m.n.push(...n); const g = clamp(.45 + nz(p[0], p[1], p[2] * .7) * .4); m.c.push(...mix(hex('#1b2a38', .5), hex('#6a6f78', .35), g)); if (j < N && i < K) { const q = j * (K + 1) + i, w = q + K + 1; m.i.push(q, q + 1, w, w, q + 1, w + 1); } } return m; };
// 島: 高さ関数から作る固定地形
O.island = h => { const m = { p: [], n: [], c: [], i: [] }, N = 130, X0 = -420, S0 = 4880, dx = 840 / N, ds = 640 / N, sand = hex('#ffe3a8', .15), wet = hex('#c9a468', .5), g0 = hex('#1f5c22', .15), g1 = hex('#5f9a35', .15), rk = hex('#7a6753', .15);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = X0 + i * dx, s = S0 + j * ds, y = h(x, s), n = V.norm([-(h(x + 2, s) - h(x - 2, s)) / 4, 1, (h(x, s + 2) - h(x, s - 2)) / 4]); m.p.push(x, y, -s); m.n.push(...n); const q = nz(x * .06, 1, s * .06); let c = mix(wet, sand, sm(.2, 1.5, y)); c = mix(c, mix(g0, g1, clamp(.5 + q * .6)), sm(4, 9, y + q * 3)); c = mix(c, rk, sm(.72, .55, n[1]) * sm(8, 20, y)); m.c.push(...c); if (i < N && j < N) { const a = j * (N + 1) + i, b = a + N + 1; m.i.push(a, a + 1, b, b, a + 1, b + 1); } } return m; };
D.models = O; D.hex = hex;
})(window.DSK);
