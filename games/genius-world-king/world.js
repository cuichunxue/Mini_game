// 島の地形・もの・人の形。たね(seed)ごとに川・浅瀬・資源の場所が変わる
'use strict';
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

class World {
  constructor(seed) {
    const R = rng(seed); this.seed = seed;
    this.ph = R() * 6; this.width = R() < .5 ? 6 : 7; this.hw = this.width / 2;
    this.ford = -20 + R() * 6; this.stormW = R() < .5;           // あらしは西から？
    this.off = R() * 50;
    this.spring = [-17 - R() * 3, -1 + R() * 3]; this.pond = [-5 - R() * 3, 13 + R() * 2];
    this.hut = [23 + R() * 4, 7 + R() * 3]; this.look = [27, -6];
    this.parrot = [-9 - R() * 3, 4 + R() * 2]; this.ants = [-16 - R() * 4, 13 + R() * 2]; this.start = [-13, 25.5];
    this.pads = []; for (const [p, r, d] of [[this.spring, 2, 0], [this.pond, 2.4, -.25], [this.hut, 3, 0], [this.look, 2.5, 0]]) { const y = this.h(...p); this.pads.push([p[0], p[1], r, y + d]); }
    this.nodes = []; this.place(R);
  }
  n2(x, z) { const f = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + this.off) * 43758.5; return v - Math.floor(v); }; const i = Math.floor(x), j = Math.floor(z), u = sst(0, 1, x - i), v = sst(0, 1, z - j); return mix(mix(f(i, j), f(i + 1, j), u), mix(f(i, j + 1), f(i + 1, j + 1), u), v); }
  cx(z) { return 6 + 2.2 * Math.sin(z * .1 + this.ph); }
  h(x, z) {
    const e = 1 - Math.hypot(x / 44, z / 34) - (this.n2(x * .12, z * .12) - .5) * .16;
    let y = e < 0 ? Math.max(e * 11, -3) : Math.min(e * 9, 1.15) + sst(.16, .42, e) * 1.5;
    const k = sst(.05, .35, e), g = (a, b, s) => Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (2 * s * s));
    y += k * (7 * g(-22, -10, 8) + 6 * g(27, -6, 6.5) + (this.n2(x * .3, z * .3) - .4) * .7);
    for (const p of this.pads || []) { const d = Math.hypot(x - p[0], z - p[1]); if (d < p[2] * 2) y = mix(p[3], y, sst(p[2], p[2] * 2, d)); }
    const d = Math.abs(x - this.cx(z)), c = sst(this.hw + 1.3, this.hw - 1, d); if (c > 0) { const f = mix(-.3, -1.8, sst(2, 4.5, Math.abs(z - this.ford))); y = mix(y, Math.min(y, f), c); }
    return y;
  }
  side(x, z) { return x < this.cx(z) ? 'w' : 'e'; }
  place(R) {
    const put = (t, n, left, ok, gap = 2.2) => { for (let k = 0, c = 0; c < n && k < 900; k++) { const x = R() * 84 - 42, z = R() * 66 - 33, y = this.h(x, z), cd = Math.abs(x - this.cx(z)); if (y < .45 || cd < this.hw + 2.2 || !ok(x, y, z)) continue; if (this.nodes.some(o => Math.hypot(o.x - x, o.z - z) < gap)) continue; if ([this.spring, this.pond, this.hut, this.look, this.start, this.parrot, this.ants].some(p => Math.hypot(p[0] - x, p[1] - z) < 3.4)) continue; this.nodes.push({ t, x, z, y, left, max: left, ry: R() * 6.28, s: .85 + R() * .35 }); c++; } };
    const W = (x, z) => x < this.cx(z);
    put('coco', 6, 2, (x, y, z) => y < 1.9 && W(x, z)); put('coco', 3, 2, (x, y, z) => y < 1.9 && !W(x, z));
    put('tree', 20, 3, (x, y, z) => y > 1.7 && y < 7 && W(x, z), 2.6); put('tree', 11, 3, (x, y, z) => y > 1.7 && y < 6 && !W(x, z), 2.6);
    put('rock', 10, 3, (x, y, z) => y > 1 && W(x, z)); put('rock', 4, 3, (x, y, z) => y > 1 && !W(x, z));
    put('vine', 9, 2, (x, y, z) => y > 1.6 && W(x, z)); put('vine', 4, 2, (x, y, z) => y > 1.6 && !W(x, z));
    put('leaf', 9, 2, (x, y, z) => y > 1.4 && y < 5 && W(x, z)); put('leaf', 4, 2, (x, y, z) => y > 1.4 && !W(x, z));
    put('banana', 5, 3, (x, y, z) => y > 1.6 && y < 5 && !W(x, z));
    put('drift', 7, 1, (x, y, z) => y < 1.2 && z > 5); put('shell', 5, 1, (x, y, z) => y < 1.2 && z > 0 && W(x, z)); put('cloth', 2, 1, (x, y, z) => y < 1.2 && z > 10 && W(x, z));
    put('bottle', 2, 1, (x, y, z) => y < 1.3 && W(x, z)); put('bottle', 1, 1, (x, y, z) => y < 1.3 && !W(x, z));
  }
  terrain(E) {
    const s = .8, X = 58, Z = 48, nx = X * 2 / s | 0, nz = Z * 2 / s | 0, hs = new Float32Array((nx + 3) * (nz + 3)), H = (i, j) => hs[(j + 1) * (nx + 3) + i + 1];
    for (let j = -1; j <= nz + 1; j++) for (let i = -1; i <= nx + 1; i++) hs[(j + 1) * (nx + 3) + i + 1] = this.h(i * s - X, j * s - Z);
    const d = new Float32Array(nx * nz * 60); let o = 0;
    const sand = hex(0xf6d794), sand2 = hex(0xe9bf74), gr = hex(0x7cc043), gr2 = hex(0x4c9a3a), gr3 = hex(0xa9d34f), rk = hex(0x9a8a78), bed = hex(0xc9b98a);
    const v = (i, j) => {
      const x = i * s - X, z = j * s - Z, y = H(i, j), n = V.nor([H(i - 1, j) - H(i + 1, j), 2 * s, H(i, j - 1) - H(i, j + 1)]), q = this.n2(x * .5, z * .5), q2 = this.n2(x * .16 + 9, z * .16);
      let c = mix3(sand, sand2, q); if (y < 0) c = mix3(c, bed, clamp(-y, 0, 1));
      const g = mix3(mix3(gr, gr2, sst(.35, .75, q2)), gr3, sst(.6, .9, q) * .7); c = mix3(c, g, sst(1.15, 1.65, y + (q - .5) * .7));
      c = mix3(c, rk, sst(.80, .66, n[1])); d.set([x, y, z, ...n, ...c, 0], o); o += 10;
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { v(i, j); v(i, j + 1); v(i + 1, j + 1); v(i, j); v(i + 1, j + 1); v(i + 1, j); }
    const deco = new Shape(), R = rng(this.seed + 7), fl = [0xffffff, 0xff7a59, 0xffd23f, 0xf59ac0];
    for (let k = 0; k < 900; k++) {
      const x = R() * 84 - 42, z = R() * 66 - 33, y = this.h(x, z); if (y < 1.6 || Math.hypot(x - this.pond[0], z - this.pond[1]) < 3.5) continue;
      deco.m = null; const a = R() * 6.28;
      if (R() < .22) { deco.sway = 0; const c = hex(fl[R() * 4 | 0]); deco.at(x, y, z, a, .9); deco.cyl(0, 0, 0, .02, .02, .22, 3, 0x4c9a3a); deco.sph(0, .26, 0, .1, .07, .1, c, 5, 3); }
      else { deco.at(x, y, z, a, .7 + R() * .8); const c = mix3(hex(0x5aa93c), hex(0x9ad04a), R()); for (let b = 0; b < 4; b++) { const t = b * 1.6, cx = Math.cos(t), sz = Math.sin(t); deco.tri([cx * .05 - sz * .05, 0, sz * .05 + cx * .05], [cx * .05 + sz * .05, 0, sz * .05 - cx * .05], [cx * .2, .34 + b * .03, sz * .2], c, [0, 1, 0], [0, 1, 0], [0, 1, 0]); } }
    }
    const f = new Shape(); // 水場・小屋・見はらし台
    { const [x, z] = this.spring, y = this.h(x, z); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28; f.sph(x + Math.cos(a) * 1.5, y + .1, z + Math.sin(a) * 1.5, .42, .32, .38, i % 2 ? 0xa7a39a : 0x8d897f, 6, 4); } f.cyl(x, y + .02, z, 1.4, 1.4, .1, 14, 0x57d6ee); f.sph(x - .3, y + .5, z - 1.9, 1.1, 1, .7, 0x8d897f, 7, 5); f.box(x - .3, y + .5, z - 1.18, .3, .9, .12, 0xbdf2fb); }
    { const [x, z] = this.pond, y = this.h(x, z); f.cyl(x, y + .02, z, 2.1, 2.1, .06, 16, 0x7f8a4a); for (let i = 0; i < 9; i++) { const a = i * 2.4; f.cyl(x + Math.cos(a) * 2.1, y, z + Math.sin(a) * 2.1, .04, .02, .8 + (i % 3) * .25, 4, 0x6d7f2f); } f.sph(x + .5, y + .1, z + .3, .35, .04, .3, 0x4f8f3a); f.sph(x - .8, y + .1, z - .5, .4, .04, .34, 0x5c9c40); }
    { const [x, z] = this.hut, y = this.h(x, z); f.at(x, y, z, -.25); for (const a of [-1.2, 1.2]) for (const b of [-.9, .9]) f.cyl(a, 0, b, .1, .1, 2, 5, 0x7a5a3c); f.box(0, .2, 0, 2.7, .14, 2.1, 0xa47a4e); f.box(0, 1.1, -.95, 2.6, 1.7, .1, 0xb98d5c); f.box(-1.25, 1.1, 0, .1, 1.7, 1.9, 0xa9804f); f.quad([-1.7, 1.85, 1.4], [1.7, 1.85, 1.4], [1.7, 2.7, 0], [-1.7, 2.7, 0], hex(0xd8b45c)).quad([1.7, 1.85, -1.4], [-1.7, 1.85, -1.4], [-1.7, 2.7, 0], [1.7, 2.7, 0], hex(0xc49b47)); f.box(.4, .55, -.5, .9, .6, .5, 0x8b5f3a); f.m = null; }
    { const [x, z] = this.look, y = this.h(x, z); f.at(x, y, z, .3); f.sph(0, .1, 0, 1.3, .5, 1, 0x9a948a, 8, 5); f.cyl(.9, 0, .4, .07, .06, 1.5, 5, 0x8a6844); f.box(1, 1.25, .45, 1, .35, .08, 0xc89a62); f.m = null; }
    { const [x, z] = this.ants, y = this.h(x, z); f.cyl(x, y, z, .7, .12, .55, 8, 0xa8713f); }
    return [E.mesh({ d }), E.mesh(deco), E.mesh(f)];
  }
}

function buildModels(E) {
  const m = {}, S = () => new Shape();
  const palm = (coco) => {
    const s = S(); let x = 0, y = 0; const bend = [.05, .1, .16, .2, .22]; for (let i = 0; i < 5; i++) { s.sway = i * .06; s.cyl(x, y, 0, .2 - i * .022, .19 - i * .022, .72, 7, i % 2 ? 0xb58a5a : 0xa27a4c, bend[i]); x += bend[i]; y += .7; }
    s.sway = .5; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + .2, c = Math.cos(a), t = Math.sin(a), g = hex(i % 2 ? 0x3f9b3c : 0x5bb544), px = -t, pz = c; let pr = [x, y, 0], pw = .1; for (let k = 1; k <= 4; k++) { const r = k * .5, q = [x + c * r, y + .42 * Math.sin(k * .75) - k * k * .055, t * r], w = [.1, .32, .36, .26, .02][k]; for (const sd of [1, -1]) { const e = [pr[0] + px * pw * sd, pr[1] - pw * .45, pr[2] + pz * pw * sd], f = [q[0] + px * w * sd, q[1] - w * .45, q[2] + pz * w * sd]; sd > 0 ? s.quad(pr, q, f, e, g) : s.quad(q, pr, e, f, g); } pr = q; pw = w; } }
    if (coco) for (let i = 0; i < 3; i++) s.sph(x + Math.cos(i * 2.1) * .24, y - .12, Math.sin(i * 2.1) * .24, .17, .18, .17, 0x8a5a2e, 6, 4); return s;
  };
  m.coco = E.mesh(palm(1)); m.coco0 = E.mesh(palm(0));
  { const s = S(); s.cyl(0, 0, 0, .3, .2, 1.5, 7, 0x8a6240); s.sway = .25; s.sph(0, 2.3, 0, 1.15, .95, 1.1, 0x3f9440, 8, 6).sph(.6, 1.9, .4, .7, .55, .7, 0x57ad45, 7, 5).sph(-.6, 2.05, -.2, .75, .6, .7, 0x4aa043, 7, 5).sph(.1, 2.95, .1, .7, .55, .7, 0x6cbf4c, 7, 5); m.tree = E.mesh(s); }
  m.tree0 = E.mesh(S().cyl(0, 0, 0, .34, .28, .4, 7, 0x8a6240).cyl(0, .4, 0, .26, .26, .02, 7, 0xe2be86));
  m.rock = E.mesh(S().sph(0, .3, 0, .7, .5, .6, 0xa09a90, 7, 5).sph(.55, .2, .35, .36, .3, .34, 0xb4aea2, 6, 4).sph(-.5, .16, .4, .3, .24, .3, 0x8e887e, 6, 4)); m.rock0 = E.mesh(S().sph(0, .05, 0, .3, .1, .3, 0x8e887e, 6, 4));
  { const s = S(); s.cyl(0, 0, 0, .1, .07, 1.7, 5, 0x6f5638, .2); s.sway = .3; for (let i = 0; i < 6; i++) { const a = i * 1.05; s.cyl(.2 + Math.cos(a) * .42, .25 + (i % 3) * .15, Math.sin(a) * .42, .035, .035, 1.45 - (i % 3) * .15, 4, i % 2 ? 0x2f8f56 : 0x57b36a, -Math.cos(a) * .34, -Math.sin(a) * .34); } s.sph(.2, 1.75, 0, .6, .28, .6, 0x2f8f56, 7, 4); m.vine = E.mesh(s); m.vine0 = E.mesh(S().cyl(0, 0, 0, .1, .07, 1.3, 5, 0x6f5638, .2)); }
  { const f = n => { const s = S(); s.sway = .25; for (let i = 0; i < n; i++) { const a = i / n * 6.28, c = Math.cos(a), t = Math.sin(a), g = hex(i % 2 ? 0x2fa65a : 0x54c06a); s.quad([0, .1, 0], [c * .45 - t * .3, .75, t * .45 + c * .3], [c * 1.05, .8, t * 1.05], [c * .45 + t * .3, .75, t * .45 - c * .3], g); } return E.mesh(s); }; m.leaf = f(8); m.leaf0 = f(3); }
  { const s = S(); s.cyl(0, 0, 0, .2, .14, 1.4, 6, 0x9bb052); s.sway = .3; for (let i = 0; i < 7; i++) { const a = i * .9, c = Math.cos(a), t = Math.sin(a), g = hex(i % 2 ? 0x6fc04a : 0x4faa45); s.quad([0, 1.4, 0], [c * .7 - t * .26, 2.05, t * .7 + c * .26], [c * 1.5, 1.5, t * 1.5], [c * .7 + t * .26, 2.05, t * .7 - c * .26], g); } m.banana0 = E.mesh(s); const b = S(); b.d = s.d.slice(); for (let i = 0; i < 8; i++) { const a = i * .78; b.cyl(.2 + Math.cos(a) * .13, .85 + (i % 2) * .16, .25 + Math.sin(a) * .13, .06, .05, .24, 5, 0xffd43a, Math.cos(a) * .06, Math.sin(a) * .06); } m.banana = E.mesh(b); }
  m.drift = E.mesh(S().at(0, .15, 0, 0, 1, 0, 1.5).cyl(0, -.8, 0, .14, .11, 1.6, 6, 0xc7a984).at(.3, .2, .1, .6, 1, 0, 1.1).cyl(0, 0, 0, .06, .04, .5, 5, 0xb89871));
  { const s = S(); for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4, b = a + .4; s.tri([0, .05, .25], [Math.sin(a) * .42, .22, .25 - Math.cos(a) * .5], [Math.sin(b) * .42, .22, .25 - Math.cos(b) * .5], hex(i % 2 ? 0xffb7a0 : 0xfff0dc)); } s.sph(0, .07, 0, .32, .1, .28, 0xffd9c4, 8, 4); m.shell = E.mesh(s); }
  m.cloth = E.mesh(S().sph(0, .1, 0, .5, .14, .36, 0xffffff, 7, 4).sph(.25, .16, .1, .28, .14, .22, 0xff6a4d, 6, 4)); m.bottle = E.mesh(S().at(0, .16, 0, 0, 1, .5, 1.1).cyl(0, 0, 0, .13, .13, .4, 8, 0x5ed3b0).cyl(0, .4, 0, .12, .05, .12, 8, 0x5ed3b0).cyl(0, .52, 0, .05, .05, .1, 6, 0xc08a50).cyl(0, .05, 0, .06, .06, .3, 6, 0xfff3d0));
  const tent = lv => { const s = S(); const c1 = hex(0x4cb05a), c2 = hex(0x3a9a4c); s.quad([-1.3, .05, 1.1], [1.3, .05, 1.1], [1.3, 1.7, 0], [-1.3, 1.7, 0], c1).quad([1.3, .05, -1.1], [-1.3, .05, -1.1], [-1.3, 1.7, 0], [1.3, 1.7, 0], c2); for (const x of [-1.3, 1.3]) { s.at(x, 0, 0, 0, 1, .55).cyl(0, 0, -.95, .06, .05, 2.2, 5, 0x8a6240).at(x, 0, 0, 0, 1, -.55).cyl(0, 0, .95, .06, .05, 2.2, 5, 0x8a6240); } s.m = null; s.box(0, 1.72, 0, 3, .1, .1, 0x8a6240); if (lv > 1) { for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) s.cyl(x, 0, z, .07, .05, .5, 5, 0x6f4d2f).cyl(x, .35, z, .025, .025, 1.3, 4, 0xe8d59a, -x * .13, -z); } if (lv > 2) for (let i = -2; i < 3; i++) s.box(i * .62, .3, -1.6, .55, .6, .22, 0x9a7048); return E.mesh(s); }; m.tent1 = tent(1); m.tent2 = tent(2); m.tent3 = tent(3);
  { const s = S(); for (let i = 0; i < 8; i++) { const a = i * .785; s.sph(Math.cos(a) * .5, .08, Math.sin(a) * .5, .15, .12, .14, 0x8e887e, 5, 4); } for (let i = 0; i < 3; i++) s.at(0, .12, 0, i * 1.05, 1, 0, 1.4).cyl(0, -.4, 0, .07, .06, .8, 5, 0x7a5030); m.fire = E.mesh(s); m.flame = E.mesh(S().sph(0, .4, 0, .24, .5, .24, 0xff7a1f, 6, 5).sph(.05, .3, .04, .15, .34, .15, 0xffe04a, 6, 5)); }
  m.puff = E.mesh(S().sph(0, 0, 0, 1, .9, 1, 0xffffff, 8, 6)); m.cloud = E.mesh(S().sph(0, 0, 0, 4, 1.3, 2.4, 0xffffff, 9, 6).sph(3, -.2, .4, 2.4, .9, 1.8, 0xffffff, 8, 5).sph(-3, -.2, -.3, 2.6, 1, 1.8, 0xffffff, 8, 5).sph(.8, 1, 0, 2, 1.2, 1.6, 0xffffff, 8, 5));
  m.log = E.mesh(S().at(0, 0, 0, 0, 1, 0, 1.5708).cyl(0, -.5, 0, .16, .16, 1, 7, 0xa87a4a)); m.pile = E.mesh(S().sph(0, 0, 0, .55, 1, .5, 0x9a948a, 7, 5));
  { const s = S(); for (let i = 0; i < 5; i++) s.at(0, 0, -.72 + i * .36, 0, 1, 0, 1.5708).cyl(0, -1.1, 0, .18, .18, 2.2, 7, i % 2 ? 0xa87a4a : 0xb98a58); s.m = null; for (const x of [-.7, .7]) s.box(x, .19, 0, .1, .06, 1.9, 0xe8d59a); m.raft = E.mesh(s); }
  m.flag = E.mesh(S().cyl(0, 0, 0, .06, .05, 2.6, 5, 0x8a6240).box(.65, 2.2, 0, 1.2, .75, .05, 0xffffff).box(.65, 2.2, 0, .5, .4, .08, 0xff4d3a)); m.catch = E.mesh(S().cyl(0, 0, 0, .3, .5, .55, 8, 0xc99a68).cyl(0, .5, 0, .4, .4, .02, 8, 0x62d5ee).cyl(-.8, 0, 0, .05, .05, 1.5, 4, 0x8a6240).quad([-1, 1.5, -.5], [-1, 1.5, .5], [.1, .8, .4], [.1, .8, -.4], hex(0x54c06a)));
  { const s = S(), L = { S: ['111', '100', '111', '001', '111'], O: ['111', '101', '101', '101', '111'] }; ['S', 'O', 'S'].forEach((c, k) => L[c].forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') s.sph((k - 1) * 2.1 + (i - 1) * .55, .1, (j - 2) * .55, .27, .16, .25, 0x5f5a54, 6, 4); }))); m.sos = E.mesh(s); }
  { const s = S(); s.sph(0, .3, 0, .16, .26, .16, 0xff4d3a, 7, 5).sph(0, .58, .04, .13, .13, .13, 0xff4d3a, 7, 5).cyl(0, .54, .16, .05, .01, .1, 5, 0xffd23f).sph(.15, .3, -.03, .05, .2, .12, 0x2f8fe0, 5, 4).sph(-.15, .3, -.03, .05, .2, .12, 0x2f8fe0, 5, 4).box(0, .05, -.18, .1, .3, .06, 0xffd23f).box(.06, .62, .15, .03, .04, .03, 0x111111).box(-.06, .62, .15, .03, .04, .03, 0x111111); m.parrot = E.mesh(s); }
  m.post = E.mesh(S().cyl(0, 0, 0, .1, .08, 1.3, 5, 0x8a6240).at(0, 1.3, 0, 0, 1, 0, 1.57).cyl(0, -.4, 0, .05, .05, .8, 5, 0x8a6240));
  { const s = S(); s.quad([-5, 0, 1.3], [5, 0, 1.3], [6.4, 2, 1.5], [-5.4, 2, 1.5], hex(0xe8432e)).quad([5, 0, -1.3], [-5, 0, -1.3], [-5.4, 2, -1.5], [6.4, 2, -1.5], hex(0xe8432e)).quad([-5, 0, -1.3], [-5, 0, 1.3], [-5.4, 2, 1.5], [-5.4, 2, -1.5], hex(0xc93824)).quad([5, 0, 1.3], [5, 0, -1.3], [6.4, 2, -1.5], [6.4, 2, 1.5], hex(0xf0563f)); s.box(.4, 2, 0, 11.4, .12, 3, 0xf3dcb4).box(-1.5, 3, 0, 4.6, 2, 2.2, 0xffffff).box(-1, 4.4, 0, 2.8, .9, 1.8, 0xffffff).box(.42, 4.45, 0, .06, .5, 1.6, 0x2b6f96).box(-1.5, 3.2, 1.12, 3.8, .5, .04, 0x2b6f96).cyl(-2.4, 4.8, 0, .5, .45, 1.5, 9, 0xffd23f); m.ship = E.mesh(s); }
  m.mark = E.mesh(S().at(0, 0, 0, 0, 1, Math.PI).cyl(0, 0, 0, .26, 0, .5, 4, 0xffd23f));
  // 人：からだ・うで・あし
  const kid = (sh, sh2, hair, pants, style) => { const b = S(), sk = 0xffd2a8; b.cyl(0, .42, 0, .23, .19, .46, 9, sh).cyl(0, .52, 0, .222, .214, .1, 9, sh2); b.sph(0, 1.18, 0, .33, .32, .31, sk, 12, 9); b.sph(0, 1.27, -.05, .36, .31, .34, hair, 12, 8); b.sph(0, 1.16, .17, .28, .2, .19, sk, 11, 8); for (const x of [-.11, .11]) b.sph(x, 1.17, .35, .035, .055, .02, 0x2b2320, 6, 4); for (const x of [-.18, .18]) b.sph(x, 1.08, .315, .045, .03, .02, 0xff9f8a, 6, 4); b.box(0, 1.06, .357, .08, .02, .02, 0xb5523a); if (style === 1) for (const x of [-.36, .36]) b.sph(x, 1.12, -.1, .11, .2, .11, hair, 7, 5).sph(x * .93, 1.27, -.08, .06, .06, .06, 0xffd23f, 6, 4); if (style === 0) b.cyl(0, 1.38, 0, .37, .3, .16, 12, 0xff5a3c).sph(0, 1.53, 0, .3, .12, .3, 0xff5a3c, 11, 4).box(0, 1.41, .36, .4, .04, .26, 0xd8432a); if (style === 2) for (let i = 0; i < 5; i++) b.cyl(-.2 + i * .1, 1.48, .06, .08, 0, .2, 5, hair); return { b: E.mesh(b), a: E.mesh(S().cyl(0, -.34, 0, .055, .075, .34, 6, sh).sph(0, -.36, 0, .07, .07, .07, sk, 6, 4)), l: E.mesh(S().cyl(0, -.4, 0, .075, .1, .42, 6, pants).box(0, -.4, .05, .15, .09, .25, 0x5a3a28)) }; };
  m.me = kid(0xffd23f, 0xffffff, 0x4a2f22, 0x2f6fb5, 0); m.mina = kid(0xff7a93, 0xffffff, 0x6b3b22, 0x6a4fa8, 1); m.taku = kid(0x3ec0c9, 0x0f7f8a, 0x1f1a1a, 0xc98b3a, 2);
  return m;
}
