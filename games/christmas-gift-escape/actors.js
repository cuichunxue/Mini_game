'use strict';
/* ===== Characters: gift hero, employees, ragdolls, props ===== */
const GM = {
  wrap: mat('#c9102b', { p: PAT.WRAP, b: .014 }), lid: mat('#d8152f', { p: PAT.WRAP, b: .012 }), eye: mat('#ffffff', { r: .08, b: .5 }), pup: mat('#17120f', { r: .05, b: .5 }), hi: mat('#ffffff', { e: 1.2, b: .5, l: 'nc' }), brow: mat('#7a0c1a', { r: .5, b: .5 }), mouth: mat('#4a0710', { r: .4, b: .05 }), tongue: mat('#ff6d7d', { r: .4, b: .05 }),
  limb: mat('#2a1d1a', { r: .4, b: .5 }), glove: mat('#fbfaf5', { r: .45, b: .5 }), shoe: mat('#f0b53a', { r: .25, b: .5 }), rib: mat('#f2b93f', { r: .18, metal: 1, b: .004 }), ribS: mat('#f2b93f', { r: .18, metal: 1, b: .5 }), blush: mat('#ff8f8f', { r: .6, b: .5 })
};
const _R = new Float32Array(9), wrapMat = q => ({ ...GM.wrap, q }), lidMat = q => ({ ...GM.lid, q });
/* g: x,y,z(feet), yaw,pitch,roll,s,sy, ph(run phase), run(0..1), peel(0..1), mood('fear','angry','joy','calm'), rotor, arms('run','up','wave'), blink, look, tail[] */
function drawGift(K, g) {
  const s = g.s || 1, sy = s * (g.sy || 1), run = g.run || 0, ph = g.ph || 0, wob = Math.sin(ph) * .16 * run + (g.roll || 0), bob = Math.abs(Math.cos(ph)) * .025 * run;
  const R = eulerR(g.yaw, (g.pitch || 0) + run * .12, wob + (g.flip ? Math.PI : 0), _R), up = g.flip ? -1 : 1;
  const base = g.legs === 0 ? 0 : .075, X = g.x, Y = g.y + up * (base + bob) * sy, Z = g.z, S = (geo, m, ox, oy, oz, sx, sy2, sz) => K.fr(geo, m, R, X, Y, Z, ox * s, oy * sy, oz * s, sx * s, sy2 * sy, sz * s);
  const wm = wrapMat(g.peel || 0), lm = lidMat(g.peel || 0);
  if (g.box) { S('box', MT.carton, 0, .1, 0, .3, .27, .3); S('box', MT.tape, 0, .101, 0, .05, .274, .304); if (run > .1) for (const o of [-.06, .06]) S('sph', GM.shoe, o, -.05 + Math.max(0, Math.sin(ph + (o > 0 ? 3.1 : 0))) * .03, .03, .07, .05, .1); else S('box', MT.dark, 0, .15, .151, .12, .025, .004); return; }
  S('box', wm, 0, .085, 0, .22, .17, .22); if (!g.open) { S('box', lm, 0, .19, 0, .242, .055, .242); S('box', GM.rib, 0, .19, 0, .05, .0565, .2455); S('box', GM.rib, 0, .19, 0, .2455, .0565, .05); }
  S('box', GM.rib, 0, .085, 0, .046, .171, .2235); S('box', GM.rib, 0, .085, 0, .2235, .171, .046);
  if (!g.open) { // bow or rotor
    const ry = g.rotor || 0;
    if (g.rotor) { for (let i = 0; i < 4; i++) { const a = ry + i * Math.PI / 2, c = Math.cos(a), q = Math.sin(a); K.bone(GM.ribS, X + R[3] * .25 * s, Y + R[4] * .25 * s, Z + R[5] * .25 * s, X + R[3] * .27 * s + c * .3 * s, Y + R[4] * .27 * s, Z + q * .3 * s, .07 * s, .012 * s, -q, .25, c, 'rbox', 0); } }
    else { const fl = Math.sin(ph * 2) * .15 * run; for (const o of [-1, 1]) { S('sph', GM.ribS, o * .055, .245 + fl * .04 * o, 0, .1, .062, .06); S('sph', GM.brow, o * .066, .245 + fl * .04 * o, .012, .05, .03, .045); } }
    S('sph', GM.ribS, 0, .24, 0, .045, .045, .045);
  }
  // face
  const m = g.mood || 'calm', ex = clamp(g.look || 0, -1, 1) * .012, big = m === 'fear' ? 1.18 : 1, bl = g.blink ? .12 : (m === 'joy' ? .55 : 1);
  for (const o of [-1, 1]) {
    S('sph', GM.eye, o * .048, .108, .11, .074 * big, .086 * big * bl, .036); if (bl > .3) { const p = m === 'fear' ? .026 : .038; S('sph', GM.pup, o * .046 + ex, .106, .1235, p, p * 1.15 * Math.max(bl, .7), .016); S('sph', GM.hi, o * .046 + ex + .009, .118, .131, .011, .011, .006); }
    const A = m === 'angry' ? -.5 * o : m === 'fear' ? .4 * o : .12 * o, c = Math.cos(A), q = Math.sin(A); const bx = o * .05, by = .108 + .052 * big + (m === 'joy' ? .008 : 0), L = .027; const P = (u, v) => [X + (R[0] * u + R[3] * v + R[6] * .122) * s, Y + (R[1] * u + R[4] * v + R[7] * .122) * sy, Z + (R[2] * u + R[5] * v + R[8] * .122) * s]; const a = P(bx - c * L, by + q * L), b = P(bx + c * L, by - q * L); K.bone(GM.brow, ...a, ...b, .013 * s, .012 * s, 0, 1, 0);
    if (m === 'joy') S('sph', GM.blush, o * .085, .068, .108, .035, .02, .012);
  }
  if (m === 'joy') { S('sph', GM.mouth, 0, .05, .11, .07, .05, .014); S('sph', GM.tongue, 0, .04, .114, .04, .022, .012); } else if (m === 'fear') { S('rbox', GM.mouth, 0, .048, .111, .075, .034 + .008 * Math.sin(ph * 3), .01); S('box', GM.eye, 0, .06, .115, .062, .009, .006); } else if (m === 'angry') S('rbox', GM.eye, 0, .048, .111, .07, .02, .01); else S('sph', GM.mouth, 0, .05, .11, .04, .014, .012);
  // limbs
  const W3 = (u, v, w) => [X + (R[0] * u + R[3] * v + R[6] * w) * s, Y + (R[1] * u + R[4] * v + R[7] * w) * sy, Z + (R[2] * u + R[5] * v + R[8] * w) * s];
  if (g.legs !== 0) for (const o of [-1, 1]) { const a = ph + (o > 0 ? Math.PI : 0), sw = Math.sin(a) * .1 * run, li = Math.max(0, Math.cos(a)) * .055 * run + (g.air ? .03 : 0), d = g.dance ? Math.sin(g.dance * 9 + o) * .03 : 0; const h = W3(o * .055, .01, 0), k = W3(o * .06, -.025 + li * .6, sw * .5 + .03 * run), f = W3(o * .058 + d, -.06 + li, sw); K.bone(GM.limb, ...h, ...k, .026 * s, .026 * s); K.bone(GM.limb, ...k, ...f, .024 * s, .024 * s); const t = W3(o * .058 + d, -.062 + li, sw + .02); K.fr('sph', GM.shoe, R, ...t, 0, 0, 0, .06 * s, .042 * sy, .09 * s); }
  if (g.legs !== 0) for (const o of [-1, 1]) { const a = ph + (o > 0 ? 0 : Math.PI); let h = [o * (.175 + .02 * run), .1 + Math.sin(a) * .05 * run, Math.sin(a) * .1 * run + .02]; const T = g.arms; if (T === 'up' || g.air && !T) h = [o * .17, .24 + Math.sin(ph * 3 + o) * .02, 0]; if (T === 'dance') h = [o * .17, .16 + Math.sin(g.dance * 9 + o * 1.6) * .1, .04]; if (T === 'panic') h = [o * (.16 + Math.sin(ph * 4) * .03), .25 + Math.cos(ph * 5 + o) * .04, .03]; const S0 = W3(o * .112, .11, 0), e = W3(o * .16, (h[1] + .1) / 2 - .02, h[2] * .4 - .02), q = W3(...h); K.bone(GM.limb, ...S0, ...e, .024 * s, .024 * s); K.bone(GM.limb, ...e, ...q, .022 * s, .022 * s); K.fr('sph', GM.glove, R, ...q, 0, 0, 0, .055 * s, .055 * s, .055 * s); }
}
/* fluttering ribbon tails: small verlet ropes */
class Tail { constructor(o) { this.o = o; this.p = null; }
  step(ax, ay, az, dt, s) { const n = 7, L = .034 * s; if (!this.p) { this.p = []; for (let i = 0; i < n; i++) this.p.push([ax, ay - i * L, az, ax, ay - i * L, az]); } const P = this.p; P[0][0] = ax; P[0][1] = ay; P[0][2] = az; for (let i = 1; i < n; i++) { const q = P[i]; const vx = (q[0] - q[3]) * .93, vy = (q[1] - q[4]) * .93, vz = (q[2] - q[5]) * .93; q[3] = q[0]; q[4] = q[1]; q[5] = q[2]; q[0] += vx; q[1] += vy - 5 * dt * dt; q[2] += vz; } for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) { const a = P[i - 1], b = P[i]; let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1e-5, f = (l - L) / l; if (i === 1) { b[0] -= dx * f; b[1] -= dy * f; b[2] -= dz * f; } else { f *= .5; a[0] += dx * f; a[1] += dy * f; a[2] += dz * f; b[0] -= dx * f; b[1] -= dy * f; b[2] -= dz * f; } } if (Math.hypot(P[6][0] - ax, P[6][2] - az) > 2) this.p = null; }
  draw(K, s) { const P = this.p; if (P) for (let i = 1; i < P.length; i++) K.bone(GM.rib, P[i - 1][0], P[i - 1][1], P[i - 1][2], P[i][0], P[i][1], P[i][2], .034 * s, .005 * s, 1, .1, .3, 'box', .006); } }

/* ---------- employees ---------- */
const SK = ['#f0c3a0', '#e3ab84', '#c98d63', '#a86d48', '#f3cfb2'].map(h => mat(h, { r: .55, b: .5 })), HR = ['#191412', '#2a1d18', '#4a3022', '#6e6a68', '#1c1a22'].map(h => mat(h, { r: .45, b: .5 }));
const cl = (h, b = .5, r = .75) => mat(h, { r, b }); const SUITS = ['#2b3650', '#3b3d44', '#5a4a3d', '#26343a', '#6d7480', '#473349'].map(h => cl(h)), SHIRT = ['#f2f1ec', '#dbe6f1', '#f3dfe1', '#e6ecd9'].map(h => cl(h)), TIES = ['#c4152c', '#2f6f4c', '#2f5ea8', '#e0a52c'].map(h => cl(h, .02, .4));
const CM = { shoe: cl('#17130f', .5, .25), white: cl('#f7f4ee', .5, .9), santa: cl('#c1142a', .5, .85), guard: cl('#20304d'), guardS: cl('#7fa3cf'), clean: cl('#4d9aa0'), eyeW: GM.eye, eyeB: GM.pup, mouth: mat('#5a1a18', { r: .5, b: .5 }), glass: mat('#111111', { r: .2, b: .5 }), cap: cl('#1a2740'), gold: MT.goldS, belt: cl('#101010', .01, .3), apron: cl('#c8405a'), horn: cl('#6b4326') };
const ROLES = { staff: { v: 3.05, r: .5, turn: 9 }, young: { v: 4.25, r: .48, turn: 2.6 }, manager: { v: 2.15, r: .95, turn: 5 }, clerk: { v: 2.7, r: .48, turn: 8 }, cleaner: { v: 2.6, r: .62, turn: 7 }, guard: { v: 3.5, r: .6, turn: 8 }, president: { v: 2, r: .7, turn: 5 }, santa: { v: 3.7, r: .75, turn: 7 } };
let AID = 0;
function mkAgent(role, x, z, yaw = 0, rnd = Math.random) {
  const i = AID++, p = a => a[rnd() * a.length | 0], fem = role === 'clerk' || rnd() < .4; const a = { id: i, role, R: ROLES[role], x, y: 0, z, yaw, vx: 0, vz: 0, h: role === 'santa' ? 1.12 : role === 'manager' ? 1.0 : .93 + rnd() * .13, fat: role === 'santa' ? 1.7 : role === 'manager' ? 1.45 : role === 'president' ? 1.3 : .92 + rnd() * .25, st: 'idle', t: rnd() * 4, aw: 0, ns: rnd() * .3, ph: rnd() * 6, lk: null, cd: 0, dcd: 2 + rnd() * 3, fall: 0, sp: 0, home: { x, z, yaw }, fem, idle: rnd() * 3 | 0, sk: p(SK), hr: p(HR), hs: rnd() * 4 | 0, suit: p(SUITS), sh: p(SHIRT), tie: p(TIES), hat: rnd() < .3 ? 1 : rnd() < .12 ? 2 : 0, jk: rnd() < .55, spd: .92 + rnd() * .16, J: null, dir: [0, 0] };
  if (role === 'santa') { a.suit = CM.santa; a.sh = CM.santa; a.hr = CM.white; a.hat = 1; a.jk = 1; a.leg = CM.santa; } if (role === 'guard') { a.suit = CM.guard; a.sh = CM.guardS; a.jk = 0; a.hat = 3; } if (role === 'cleaner') { a.suit = CM.clean; a.sh = CM.clean; a.jk = 0; a.hat = 4; } if (role === 'president') { a.suit = SUITS[1]; a.jk = 1; a.hr = HR[3]; a.hat = 0; a.hs = 3; a.tie = CM.gold; } if (role === 'clerk') { a.suit = CM.apron; a.jk = 1; a.leg = SUITS[1]; } if (role === 'manager') { a.jk = 1; a.hs = 3; a.hat = rnd() < .3 ? 1 : 0; } return a;
}
/* joints: 0 pelvis 1 neck 2 head 3/4 shoulder L R 5/6 elbow 7/8 hand 9/10 hip 11/12 knee 13/14 foot */
const NJ = 15, _J = new Float32Array(NJ * 3);
function ik(J, a, b, m, l1, l2, px, py, pz) { const ax = J[a * 3], ay = J[a * 3 + 1], az = J[a * 3 + 2]; let dx = J[b * 3] - ax, dy = J[b * 3 + 1] - ay, dz = J[b * 3 + 2] - az, L = Math.hypot(dx, dy, dz) || 1e-4; const mx = (l1 + l2) * .995; if (L > mx) { const f = mx / L; dx *= f; dy *= f; dz *= f; J[b * 3] = ax + dx; J[b * 3 + 1] = ay + dy; J[b * 3 + 2] = az + dz; L = mx; } const ux = dx / L, uy = dy / L, uz = dz / L, u = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)); const d = px * ux + py * uy + pz * uz; px -= ux * d; py -= uy * d; pz -= uz * d; const q = Math.hypot(px, py, pz) || 1; J[m * 3] = ax + ux * u + px / q * h; J[m * 3 + 1] = ay + uy * u + py / q * h; J[m * 3 + 2] = az + uz * u + pz / q * h; }
function pose(a, J, T) {
  const H = a.h * 1.0, s = Math.sin(a.yaw), c = Math.cos(a.yaw), run = clamp(a.sp / 3, 0, 1.25), ph = a.ph, st = a.st === 'dive' && a.t < 0 ? 'reach' : a.st; // f=(s,0,c) l=(c,0,-s)
  const lean = st === 'dive' ? 1.1 : run * .2 + (st === 'reach' ? .45 : 0) + (st === 'grab' ? .1 : 0), hipY = (.86 - .04 * run + Math.abs(Math.sin(ph)) * .045 * run) * H, X = a.x, Y = a.y, Z = a.z;
  const set = (i, l, y, f) => { J[i * 3] = X + c * l + s * f; J[i * 3 + 1] = Y + y; J[i * 3 + 2] = Z - s * l + c * f; };
  const sl = Math.sin(lean), cl2 = Math.cos(lean), tw = Math.sin(ph) * .1 * run, sw = a.fat; const up = (y, f0 = 0) => [hipY + y * cl2 * H - f0 * sl, y * sl * H + f0 * cl2];
  set(0, 0, hipY, 0); let [y, f] = up(.5); set(1, 0, y, f);[y, f] = up(.72, .02); set(2, 0, y + Math.sin(ph * 2) * .01, f); const sx = .19 * (a.fem ? .9 : 1.02) * H * (1 + (sw - 1) * .35);[y, f] = up(.45); set(3, sx, y, f + tw); set(4, -sx, y, f - tw); set(9, .095 * H, hipY - .03, 0); set(10, -.095 * H, hipY - .03, 0);
  for (const o of [0, 1]) { const q = ph + (o ? Math.PI : 0), stp = Math.sin(q) * .36 * run * H, li = Math.max(0, Math.cos(q)) * .26 * run * H; set(13 + o, (o ? -1 : 1) * .1 * H, .07 + li, stp - .02); if (st === 'dive') set(13 + o, (o ? -1 : 1) * .12, hipY + .1 + o * .1, -.75); ik(J, 9 + o, 13 + o, 11 + o, .42 * H, .4 * H, s, .05, c); }
  const chase = st === 'chase' || st === 'dive' || st === 'reach';
  for (const o of [0, 1]) { const g = o ? -1 : 1, q = ph + (o ? 0 : Math.PI); let l = g * (sx + .05), yy = hipY + .02 * H, ff = Math.sin(q) * .3 * run + .04;[y, f] = up(.45); const w = Math.sin(T * 7 + a.id + o * 2) * .06;
    if (st === 'dive') { yy = y - .02; ff = f + .55; l = g * .14; } else if (st === 'reach') { yy = .85; ff = .62; l = g * .12; } else if (chase) { yy = lerp(y - .28, y + .0, a.sp > 1 ? .8 : 1) + w; ff = f + .47; l = g * (.17 + w); } else if (st === 'grab') { yy = 1.14 + w * .4; ff = .4; l = g * .15; } else if (st === 'flee') { yy = y + .42 + w; ff = f + .1; l = g * .26; } else if (st === 'call') { if (o) { yy = y + .22; ff = f + .12; l = -.14; } else { yy = y + .25; ff = f + .3; l = .3 + w; } } else if (st === 'search' || st === 'look') { if (!o) { yy = y + .2; ff = f + .16; l = .1; } } else if (st === 'cheer') { yy = y + .45 + w; ff = f + .1; l = g * .3; } else if (st === 'guard') { yy = y - .1 + w * .2; ff = f + .2; l = g * .5; } else if (st === 'idle' && run < .1) { if (a.idle === 1) { yy = hipY + .22; ff = .3; l = g * (.13 - (o ? .1 : 0)); } else if (a.idle === 2 && o) { yy = y - .1 + Math.max(0, Math.sin(T * .7 + a.id)) * .2; ff = .3; l = -.16; } }
    if (a.role === 'cleaner' && st !== 'dive') { yy = o ? 1.05 : .75; ff = .34 + Math.sin(T * 5) * .05; l = o ? -.06 : .06; }
    set(7 + o, l, yy, ff); ik(J, 3 + o, 7 + o, 5 + o, .27 * H, .27 * H, -s * .5 + c * g * .7, -.8, -c * .5 - s * g * .7); }
  if (a.fall) { const A = a.fall * 1.5, ca = Math.cos(A), sa = Math.sin(A), D = a.fdir || 1; for (let i = 0; i < NJ; i++) { const dx = J[i * 3] - X, dz = J[i * 3 + 2] - Z, dy = J[i * 3 + 1] - Y; const ff = dx * s + dz * c, l = dx * c - dz * s, y2 = dy * ca + Math.abs(ff) * .1, f2 = ff * ca + dy * sa * D; J[i * 3] = X + c * l + s * f2; J[i * 3 + 1] = Y + Math.max(.09, y2 + .1 * a.fall); J[i * 3 + 2] = Z - s * l + c * f2; } }
}
function drawAgent(K, a, J, lod, T) {
  const g = i => [J[i * 3], J[i * 3 + 1], J[i * 3 + 2]], P = g(0), N = g(1), H = g(2), sL = g(3), sR = g(4), h = a.h; let lx = sL[0] - sR[0], ly = sL[1] - sR[1], lz = sL[2] - sR[2], q = Math.hypot(lx, ly, lz) || 1; lx /= q; ly /= q; lz /= q;
  const top = a.jk ? a.suit : a.sh, leg = a.leg || (a.role === 'cleaner' ? a.suit : a.jk ? a.suit : SUITS[a.id % 4]), w = a.fat, B = (m, i, j, r, e) => K.bone(m, J[i * 3], J[i * 3 + 1], J[i * 3 + 2], J[j * 3], J[j * 3 + 1], J[j * 3 + 2], r, r, lx, ly, lz, 'rbox', e ?? r);
  const mid = (t, o = 0) => [lerp(P[0], N[0], t) + fx * o, lerp(P[1], N[1], t) + fy * o, lerp(P[2], N[2], t) + fz * o];
  let ux = N[0] - P[0], uy = N[1] - P[1], uz = N[2] - P[2], ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const fx = ly * uz - lz * uy, fy = lz * ux - lx * uz, fz = lx * uy - ly * ux; // forward = left x up
  const tb = (m, t0, t1, wd, dp, e = .06, geo = 'rbox') => { const a0 = mid(t0), a1 = mid(t1); K.bone(m, ...a0, ...a1, wd, dp, lx, ly, lz, geo, e); };
  const geoT = 'rbox', tm = { ...top, bev: .11 };
  tb(tm, .12, .9, .37 * h * (1 + (w - 1) * .4), .235 * w * h, .12, geoT); if (w > 1.25) K.add('sph', top, ...mid(.32, .06), .38 * w * h * .85, .42 * h, .33 * w * h); tb({ ...leg, bev: .09 }, -.08, .14, .32 * h * (1 + (w - 1) * .4), .22 * w * h, .08);
  for (const o of [0, 1]) { B(leg, 9 + o, 11 + o, .15 * h * (1 + (w - 1) * .3), .06); B(leg, 11 + o, 13 + o, .12 * h, .02); if (lod < 2) { B(top, 3 + o, 5 + o, .115 * h); B(top, 5 + o, 7 + o, .092 * h, .02); } else B(top, 3 + o, 7 + o, .1 * h); }
  // head frame
  let hx = H[0] - N[0], hy = H[1] - N[1], hz = H[2] - N[2]; q = Math.hypot(hx, hy, hz) || 1; hx /= q; hy /= q; hz /= q; const gx = ly * hz - lz * hy, gy = lz * hx - lx * hz, gz = lx * hy - ly * hx; const R = _R; R[0] = lx; R[1] = ly; R[2] = lz; R[3] = hx; R[4] = hy; R[5] = hz; R[6] = gx; R[7] = gy; R[8] = gz; const S = (geo, m, ox, oy, oz, sx, sy, sz) => K.fr(geo, m, R, H[0], H[1], H[2], ox * h, oy * h, oz * h, sx * h, sy * h, sz * h);
  S('sph', a.sk, 0, .03, .01, .25, .285, .255); if (a.hs !== 3) { S('sph', a.hr, 0, .075, -.025, .275, .26, .265); if (a.fem) S('rbox', a.hr, 0, -.03, -.085, .25, .26, .1); } else { S('sph', a.hr, 0, .02, -.045, .272, .14, .22); }
  if (a.hat === 1) { const m = CM.santa; S('cyl', CM.white, 0, .12, -.01, .29, .06, .29); S('cone', m, 0, .23, -.02, .26, .2, .26); S('sph', CM.white, 0, .33, -.05, .075, .075, .075); } else if (a.hat === 2) for (const o of [-1, 1]) { S('cyl', CM.horn, o * .08, .22, 0, .02, .14, .02); S('cyl', CM.horn, o * .12, .24, 0, .08, .018, .018); } else if (a.hat === 3) { S('cyl', CM.cap, 0, .145, -.005, .28, .1, .28); S('rbox', CM.shoe, 0, .105, .14, .2, .02, .12); S('sph', CM.gold, 0, .15, .14, .05, .05, .02); } else if (a.hat === 4) S('sph', CM.clean, 0, .11, -.01, .285, .18, .28);
  for (const o of [0, 1]) K.fr('rbox', CM.shoe, eulerR(Math.atan2(fx, fz), 0, 0, _F), J[39 + o * 3], J[40 + o * 3], J[41 + o * 3], 0, -.02, .05, .1 * h, .085, .26 * h);
  if (lod < 2) for (const o of [0, 1]) K.fr('sph', a.role === 'santa' || a.role === 'guard' ? CM.white : a.sk, R, J[21 + o * 3], J[22 + o * 3], J[23 + o * 3], 0, 0, 0, .095, .11, .095);
  if (lod === 0) {
    const mad = a.st === 'chase' || a.st === 'dive' || a.st === 'grab', sc = a.st === 'flee' || a.rag; for (const o of [-1, 1]) { S('sph', CM.eyeW, o * .05, .04, .118, .052, sc ? .07 : .05, .03); S('sph', CM.eyeB, o * .048, .04, .131, .022, .026, .014); S('rbox', a.hr, o * .052, .085 + (sc ? .015 : 0) - (mad ? .008 : 0), .128, .062, .014, .02); S('sph', a.sk, o * .128, .025, 0, .04, .07, .05); } S('sph', a.sk, 0, .005, .14, .034, .042, .04); if (mad || sc) S('sph', CM.mouth, 0, -.055, .115, .07, .055, .03); else S('sph', CM.mouth, 0, -.05, .12, .06, .014, .02);
    if (a.role === 'manager' || a.id % 5 === 1) { for (const o of [-1, 1]) S('cyl', CM.glass, o * .052, .04, .122, .012, .012, .012); S('box', CM.glass, 0, .046, .148, .17, .008, .006); for (const o of [-1, 1]) { S('box', CM.glass, o * .052, .014, .146, .06, .006, .006); } }
    if (!a.fem && a.role !== 'santa' && a.role !== 'cleaner') { const p0 = mid(.9, .115 * w * h), p1 = mid(.35, .125 * w * h); if (a.jk) { const u0 = mid(.92, .1 * w * h), u1 = mid(.5, .115 * w * h); K.bone(a.sh, ...u0, ...u1, .13, .03, lx, ly, lz, 'box', 0); } K.bone(a.tie, ...p0, ...p1, .055, .022, lx, ly, lz, 'box', 0); }
    B(a.sk, 1, 2, .1 * h, -.1);
  }
  if (a.role === 'santa') { S('sph', CM.white, 0, -.075, .06, .25, .24, .2); S('sph', CM.white, 0, -.035, .13, .15, .045, .05); const b = mid(.12, 0); K.bone(CM.belt, b[0] - ux * .03, b[1] - uy * .03, b[2] - uz * .03, b[0] + ux * .03, b[1] + uy * .03, b[2] + uz * .03, .62 * h, .48 * h, lx, ly, lz, 'cyl', 0); K.add('rbox', CM.gold, ...mid(.13, .25 * h), .1, .1, .05, a.yaw); const wb = mid(.98); K.add('sph', CM.white, wb[0], wb[1], wb[2], .3, .1, .28); }
  if (a.role === 'cleaner' && !a.rag) { const hd = g(8), s = Math.sin(a.yaw), c = Math.cos(a.yaw), t = Math.sin(T * 5) * .15; const ex = a.x + s * .85 + c * t, ez = a.z + c * .85 - s * t; K.bone(MT.cordY, hd[0] - s * .1, 1.35, hd[2] - c * .1, ex, .1, ez, .035, .035); K.add('rbox', CM.white, ex, .06, ez, .42, .1, .18, a.yaw); }
  if (a.role === 'guard' && lod < 2) K.add('box', MT.gold, ...mid(.72, .125 * w * h), .06, .06, .02, a.yaw); if (a.role === 'president' && lod < 2) S('cone', MT.gold, 0, .22, 0, .16, .1, .16);
}
const _F = new Float32Array(9);

/* ---------- ragdolls (verlet) ---------- */
const STK = [[0, 1], [0, 3], [0, 4], [1, 3], [1, 4], [3, 4], [0, 9], [0, 10], [9, 10], [3, 9], [4, 10], [3, 10], [4, 9], [1, 2], [2, 3], [2, 4], [3, 5], [5, 7], [4, 6], [6, 8], [9, 11], [11, 13], [10, 12], [12, 14], [1, 9], [1, 10]];
const RAGS = [];
function ragify(a, vx, vy, vz, dur = 1.5) {
  if (a.rag || a.st === 'down') return false; const J = new Float32Array(NJ * 3); pose(a, J, 0); a.pst = a.st; a.t = 0; a.sp = 0; a.vx = a.vz = 0;
  if (RAGS.length >= 26) { a.st = 'down'; a.fdir = Math.random() < .5 ? 1 : -1; a.dn = dur + .6; return true; }
  const Q = J.slice(), L = STK.map(([i, j]) => Math.hypot(J[i * 3] - J[j * 3], J[i * 3 + 1] - J[j * 3 + 1], J[i * 3 + 2] - J[j * 3 + 2])), dt = 1 / 60; for (let i = 0; i < NJ; i++) { const k = .55 + J[i * 3 + 1] * .5 + Math.random() * .25; Q[i * 3] -= vx * k * dt; Q[i * 3 + 1] -= vy * (.7 + Math.random() * .5) * dt; Q[i * 3 + 2] -= vz * k * dt; }
  a.rag = { J, Q, L, dur }; a.st = 'rag'; RAGS.push(a); return true;
}
function stepRag(a, dt) {
  const { J, Q, L } = a.rag; for (let i = 0; i < NJ * 3; i += 3) for (let k = 0; k < 3; k++) { const v = clamp((J[i + k] - Q[i + k]) * .992, -.25, .25); Q[i + k] = J[i + k]; J[i + k] += v + (k === 1 ? -13 * dt * dt : 0); }
  for (let it = 0; it < 4; it++) { for (let s = 0; s < STK.length; s++) { const [i, j] = STK[s], A = i * 3, B = j * 3; const dx = J[B] - J[A], dy = J[B + 1] - J[A + 1], dz = J[B + 2] - J[A + 2], l = Math.hypot(dx, dy, dz) || 1e-5, f = (l - L[s]) / l * .5; J[A] += dx * f; J[A + 1] += dy * f; J[A + 2] += dz * f; J[B] -= dx * f; J[B + 1] -= dy * f; J[B + 2] -= dz * f; }
    for (let i = 0; i < NJ; i++) { const A = i * 3, r = i === 2 ? .13 : i < 5 ? .1 : .06; if (J[A + 1] < r) { J[A + 1] = r; Q[A] = lerp(Q[A], J[A], .22); Q[A + 2] = lerp(Q[A + 2], J[A + 2], .22); } if (J[A + 1] > W.H - r) J[A + 1] = W.H - r; } }
  for (let i = 0; i < NJ; i++) { const A = i * 3, r = .06, x = J[A], y = J[A + 1], z = J[A + 2]; const c = W.query(x - r, z - r, x + r, z + r, c => c.y1 > y - r && c.y0 < y + r); if (c) { const d = [x + r - c.x0, c.x1 - x + r, z + r - c.z0, c.z1 - z + r, c.y1 - y + r]; let m = 0; for (let k = 1; k < 5; k++) if (d[k] < d[m]) m = k; if (m === 0) J[A] -= d[0]; else if (m === 1) J[A] += d[1]; else if (m === 2) J[A + 2] -= d[2]; else if (m === 3) J[A + 2] += d[3]; else { J[A + 1] += d[4]; Q[A] = lerp(Q[A], J[A], .3); Q[A + 2] = lerp(Q[A + 2], J[A + 2], .3); } } }
  a.x = J[0]; a.z = J[2];
}
/* rigid-ish dynamic props */
function qmul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
const nrm4 = q => { const l = Math.hypot(...q) || 1; return q.map(v => v / l); };
function mkBody(o) { return { ...o, B: BT[o.t], q: [0, Math.sin(o.yaw / 2), 0, Math.cos(o.yaw / 2)], R: quatR([0, Math.sin(o.yaw / 2), 0, Math.cos(o.yaw / 2)], new Float32Array(9)), vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, wx: o.wx || 0, wy: o.wy || 0, wz: o.wz || 0, aw: !!(o.vx || o.vy || o.vz), sl: 0 }; }
function ext(b, i) { const R = b.R, h = b.B.h; return Math.abs(R[i]) * h[0] + Math.abs(R[3 + i]) * h[1] + Math.abs(R[6 + i]) * h[2]; }
function kick(b, vx, vy, vz, w = 6) { b.vx += vx; b.vy += vy; b.vz += vz; b.wx += (Math.random() - .5) * w + vz * 2; b.wy += (Math.random() - .5) * w; b.wz += (Math.random() - .5) * w - vx * 2; b.aw = true; b.sl = 0; }
function stepBody(b, dt) {
  const B = b.B; b.vy -= (B.g ?? 13) * dt; if (B.g) { const k = Math.exp(-1.5 * dt); b.vx *= k; b.vz *= k; b.vy *= k; } const sp = Math.hypot(b.vx, b.vy, b.vz), n = Math.max(1, Math.min(6, Math.ceil(sp * dt / .08))); let imp = 0, gr = false; const ex = ext(b, 0), ey = ext(b, 1), ez = ext(b, 2);
  for (let s = 0; s < n; s++) { const d = dt / n;
    for (const ax of ['x', 'z']) { const v = 'v' + ax; const o = b[ax]; b[ax] += b[v] * d; const y0 = b.y - ey + .03, c = W.overlap(b.x - ex, y0, b.z - ez, b.x + ex, b.y + ey, b.z + ez); if (c) { b[ax] = o; imp = Math.max(imp, Math.abs(b[v])); b[v] *= -B.e - .1; b.wy += (Math.random() - .5) * 6; } }
    b.y += b.vy * d; let g = -1e9; if (b.y - ey < 0) g = 0; const c = W.overlap(b.x - ex * .8, b.y - ey, b.z - ez * .8, b.x + ex * .8, b.y + ey, b.z + ez * .8); if (c) { if (b.vy <= 0 && c.y1 - (b.y - ey) < .25) g = Math.max(g, c.y1); else if (b.vy > 0) { b.y = c.y0 - ey - .001; b.vy *= -.3; } else if (c.y1 - (b.y - ey) >= .25) { b.x += Math.sign(b.x - (c.x0 + c.x1) / 2) * .02; b.z += Math.sign(b.z - (c.z0 + c.z1) / 2) * .02; } }
    if (b.y + ey > W.H) { b.y = W.H - ey; b.vy = -Math.abs(b.vy) * .3; }
    if (g > -1e8) { b.y = g + ey; gr = true; imp = Math.max(imp, -b.vy); b.vy = b.vy < -1 ? -b.vy * B.e : 0; } }
  if (gr) { const f = Math.exp(-B.f * dt); b.vx *= f; b.vz *= f; if (B.round) { const r = B.h[1]; b.wx = lerp(b.wx, b.vz / r, .3); b.wz = lerp(b.wz, -b.vx / r, .3); b.wy *= f; } else { b.wx = lerp(b.wx, b.vz * 1.5, .12) * f; b.wz = lerp(b.wz, -b.vx * 1.5, .12) * f; b.wy *= f; if (sp < 1.6) { let bi = 1, bv = -1; for (let i = 0; i < 3; i++) { const v = Math.abs(b.R[i * 3 + 1]); if (v > bv) { bv = v; bi = i; } } const sg = Math.sign(b.R[bi * 3 + 1]) || 1, ax = b.R[bi * 3] * sg, az = b.R[bi * 3 + 2] * sg; b.wx -= az * 60 * dt * 1; b.wz += ax * 60 * dt; b.wx *= .86; b.wz *= .86; } } }
  const w = Math.hypot(b.wx, b.wy, b.wz); if (w > 1e-3) { const cw = Math.min(w, 25), h = cw * dt / 2, s = Math.sin(h) / w; b.q = nrm4(qmul([b.wx * s, b.wy * s, b.wz * s, Math.cos(h)], b.q)); quatR(b.q, b.R); }
  if (gr && sp < .12 && w < .25) { b.sl += dt; if (b.sl > .4) { b.aw = false; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; } } else b.sl = 0; if (B.g && sp < .05) b.sl += dt; if (b.sl > 2) b.aw = false; return imp;
}
/* small prop drawers used by the game loop */
const GLOW = mat('#ffffff', { p: PAT.SOFT, l: 'ad', q: .5 });
const DRAW = {
  vac(K, x, y, z, yaw) { const R = eulerR(yaw, 0, 0, _F); K.fr('cyl', MT.robot, R, x, y + .05, z, 0, 0, 0, .38, .085, .38); K.fr('cyl', MT.dark, R, x, y + .05, z, 0, .045, 0, .2, .01, .2); K.fr('box', MT.led, R, x, y + .05, z, 0, .05, .13, .08, .01, .02); K.fr('sph', MT.black, R, x, y + .05, z, .07, .01, .175, .04, .04, .03); K.fr('sph', MT.black, R, x, y + .05, z, -.07, .01, .175, .04, .04, .03); },
  cart(K, x, y, z, yaw) { const R = eulerR(yaw, 0, 0, _F); K.fr('box', MT.blue, R, x, y, z, 0, .13, 0, .58, .035, .88); K.fr('box', MT.dark, R, x, y, z, 0, .15, 0, .54, .01, .84); for (const a of [-.24, .24]) { for (const b of [-.36, .36]) K.fr('sph', MT.black, R, x, y, z, a, .05, b, .06, .1, .1); K.fr('cyl', MT.chrome, R, x, y, z, a, .5, -.43, .03, .75, .03); } K.fr('cyl', MT.chrome, R, x, y, z, 0, .87, -.43, .03, .03, .03); K.fr('box', MT.chrome, R, x, y, z, 0, .87, -.43, .5, .03, .03); K.fr('box', MT.red, R, x, y, z, 0, .5, -.43, .46, .24, .012); },
  spin(K, x, y, z, a) { const R = eulerR(a, 0, 0, _F); K.fr('rbox', MT.redS && { ...MT.red, bev: .04 }, R, x, y, z, 0, .46, 0, .5, .1, .5); K.fr('rbox', { ...MT.red, bev: .05 }, R, x, y, z, 0, .78, -.22, .46, .5, .08); K.fr('cyl', MT.chrome, R, x, y, z, 0, .24, 0, .06, .4, .06); for (let i = 0; i < 5; i++) { const b = a + i * TAU / 5; K.bone(MT.chrome, x, y + .08, z, x + Math.sin(b) * .28, y + .06, z + Math.cos(b) * .28, .045, .03); K.add('sph', MT.black, x + Math.sin(b) * .28, y + .035, z + Math.cos(b) * .28, .07, .07, .07); } }
};
