'use strict';
/* ===== Office world: colliders, navigation grid, furniture, procedural stages ===== */
const MT = {
  wallA: mat('#e9dfcf', { p: PAT.WALL, r: .8, b: 0, l: 'nc' }), wallB: mat('#cfd8d2', { p: PAT.WALL, r: .8, b: 0, l: 'nc' }), wallC: mat('#e6cfc4', { p: PAT.WALL, r: .8, b: 0, l: 'nc' }),
  ceil: mat('#d8d3ca', { p: PAT.CEIL, r: .9, b: 0, l: 'nc' }), win: mat('#000000', { p: PAT.WINDOW, b: 0, l: 'nc' }),
  cGreen: mat('#4d6a60', { p: PAT.CARPET, r: .95, b: 0, l: 'nc' }), cBlue: mat('#4a5876', { p: PAT.CARPET, r: .95, b: 0, l: 'nc' }), cRed: mat('#7c3b3a', { p: PAT.CARPET, r: .95, b: 0, l: 'nc' }), cGrey: mat('#6d6a66', { p: PAT.CARPET, r: .95, b: 0, l: 'nc' }),
  tile: mat('#9c9385', { p: PAT.TILE, r: .1, b: 0, l: 'nc' }), tileD: mat('#6b6f78', { p: PAT.TILE, r: .1, b: 0, l: 'nc' }), snow: mat('#8797b0', { p: PAT.SNOW, r: .9, b: 0, l: 'nc' }), wfloor: mat('#a9713f', { p: PAT.WOOD, r: .3, b: 0, l: 'nc' }),
  oak: mat('#c08a52', { p: PAT.WOOD, r: .35 }), walnut: mat('#6a4128', { p: PAT.WOOD, r: .3 }), white: mat('#e8e6e0', { r: .35 }), cream: mat('#f1e7d3', { r: .6 }), grey: mat('#9a9fa3', { r: .45 }), dark: mat('#23262b', { r: .35 }), black: mat('#101114', { r: .22 }),
  steel: mat('#c3c8cd', { r: .28, metal: 1 }), chrome: mat('#e6e9ec', { r: .12, metal: 1 }), gold: mat('#f0b53a', { r: .2, metal: 1 }), goldS: mat('#f0b53a', { r: .2, metal: 1, b: .5 }),
  red: mat('#c4152c', { r: .3 }), redS: mat('#c4152c', { r: .25, b: .5 }), green: mat('#1f7a46', { r: .4 }), teal: mat('#1f6f78', { r: .5 }), blue: mat('#2c5aa0', { r: .4 }), orange: mat('#e8772e', { r: .5 }), pink: mat('#f08a9b', { r: .4 }), yellow: mat('#f2c230', { r: .4 }),
  carton: mat('#b98a57', { r: .9, b: .006 }), cartonD: mat('#8f653a', { r: .9, b: .003 }), tape: mat('#d9b77d', { r: .4, b: .002 }), paper: mat('#f5f3ec', { r: .8, b: .002 }), fabric: mat('#54708a', { r: .95, b: .03 }), fabric2: mat('#8a4a4a', { r: .95, b: .06 }), leather: mat('#3b2a24', { r: .35, b: .06 }),
  leaf: mat('#23703a', { p: PAT.TREE, r: .8 }), leaf2: mat('#4f9a4a', { r: .7, b: .1 }), pot: mat('#d8d2c6', { r: .3 }), soil: mat('#3a2a1e', { r: 1 }),
  glass: mat('#bfe0e6', { r: .04, b: -.16, l: 'gl' }), glassD: mat('#a8d4dc', { r: .04, b: -.3, l: 'gl' }), cakeW: mat('#efdcc6', { r: .55, b: .05 }), cakeP: mat('#f3b2bd', { r: .5, b: .04 }), berry: mat('#d31733', { r: .2 }),
  skin: mat('#e9b48f', { r: .6 }), led: mat('#37e08a', { e: 2.4 }), ledR: mat('#ff3b30', { e: 2.4 }), ledB: mat('#39b8ff', { e: 2 }), warm: mat('#ffd489', { e: 1.8 }), hedge: mat('#2c6b3a', { p: PAT.TREE, r: .9, l: 'nc' }), sky: mat('#000000', { p: PAT.WINDOW, b: 0, l: 'nc', q: 1 }), gate: mat('#2fd487', { e: 1 }), cord: mat('#1b1b1e', { r: .5, b: .5 }), cordY: mat('#f2b61d', { r: .5, b: .5 }),
  robot: mat('#f3f3f1', { r: .18 }), sack: mat('#a3122a', { r: .85, b: .3 }), sackT: mat('#f4efe4', { r: .95 }), shut: mat('#a7adb3', { r: .35, metal: 1, b: .01 })
};
const sign = (i, e = 0, o = {}) => mat(o.c || '#d8d4ca', { p: PAT.SIGN, q: i, e, r: o.r ?? .5, b: .004, l: o.l || 'nc' });
const tw = (hex, q) => mat(hex, { p: PAT.TWINKLE, q, l: 'nc', r: .3 });
const TWK = [tw('#ff4a3d', 0), tw('#ffc63b', .3), tw('#3bd16f', .6), tw('#4aa8ff', .85)];

/* ---------- sign atlas (4 x 8 cells, 256x128) ---------- */
function makeAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d'); const F = '"M PLUS Rounded 1c","Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",sans-serif';
  const cell = (i, bg, fn) => { c.save(); c.translate(i % 4 * 256, (i >> 2) * 128); c.beginPath(); c.rect(0, 0, 256, 128); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, 256, 128); fn(); c.restore(); };
  const T = (s, x, y, z, col, al = 'center', w = 800) => { c.fillStyle = col; c.font = `${w} ${z}px ${F}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y, 240); };
  cell(0, '#0a8f4e', () => { T('出口', 90, 66, 64, '#fff'); T('EXIT', 205, 50, 32, '#fff'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(180, 78); c.lineTo(215, 78); c.lineTo(215, 68); c.lineTo(238, 88); c.lineTo(215, 108); c.lineTo(215, 98); c.lineTo(180, 98); c.fill(); });
  cell(1, '#a80f26', () => { T('MERRY', 128, 40, 44, '#ffe6b0'); T('CHRISTMAS', 128, 88, 42, '#fff'); });
  cell(2, '#f4f8f5', () => { c.fillStyle = '#1d7a4b'; c.fillRect(0, 0, 256, 18); for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { c.fillStyle = y ? ((x * 7 + y * 5) % 11 == 0 ? '#ffd9d2' : '#fff') : '#d6eadf'; c.fillRect(x * 43 + 1, 20 + y * 13.5, 41, 12); c.fillStyle = '#6a7a72'; c.fillRect(x * 43 + 6, 25 + y * 13.5, 10 + (x * 13 + y * 17) % 24, 3); } });
  cell(3, '#14213a', () => { T('12月 売上', 60, 18, 17, '#dce8ff'); [40, 52, 36, 66, 58, 80, 92].forEach((h, i) => { c.fillStyle = i == 6 ? '#ff7a5c' : '#4d9fff'; c.fillRect(18 + i * 33, 118 - h, 22, h); }); });
  cell(4, '#fff', () => { c.fillStyle = '#e8edf6'; c.fillRect(0, 0, 70, 128); T('件名：至急！', 160, 24, 22, '#c21d32'); for (let i = 0; i < 6; i++) { c.fillStyle = '#b9c2cf'; c.fillRect(84, 46 + i * 13, 90 + i * 37 % 70, 5); c.fillRect(10, 14 + i * 18, 46, 6); } });
  cell(5, '#fafafa', () => { T('年末目標', 60, 24, 24, '#1a4fa0'); c.strokeStyle = '#d02b3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(20, 108); c.lineTo(80, 84); c.lineTo(130, 92); c.lineTo(230, 36); c.stroke(); T('全員で定時退社', 150, 114, 17, '#222'); });
  [[6, '営業部', 'SALES'], [7, '総務部', 'ADMIN'], [8, 'コピー室', 'COPY'], [9, '会議室', 'MEETING'], [10, '忘年会 会場', 'YEAR-END PARTY'], [11, '倉庫', 'STORAGE'], [12, '受付', 'RECEPTION'], [17, '休憩室', 'BREAK ROOM'], [20, '開発部', 'DEV'], [21, '社長室', 'PRESIDENT']].forEach(([i, a, b]) => cell(i, '#1d3b36', () => { T(a, 128, 50, a.length > 5 ? 38 : 50, '#fff6e2'); T(b, 128, 100, 20, '#f0c060', 'center', 700); }));
  cell(13, '#f5c927', () => { T('整理整頓', 128, 52, 52, '#1c1c1c'); T('走らない！', 128, 104, 24, '#b3122a'); });
  cell(14, '#fffdf4', () => { T('仕事納めまで', 128, 38, 30, '#222'); T('残 業', 128, 86, 52, '#c0142c'); });
  cell(15, '#16407c', () => { for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) { c.fillStyle = ['#e33', '#fc3', '#3b8', '#fff', '#f83', '#6cf'][(x * 5 + y * 3) % 6]; c.fillRect(12 + x * 26, 10 + y * 38, 16, 26); c.fillStyle = '#ffe9a8'; c.fillRect(12 + x * 26, 39 + y * 38, 16, 4); } });
  cell(16, '#2a2d33', () => { T('▲ ▼', 128, 44, 46, '#ffb03a'); T('ELEVATOR', 128, 98, 26, '#fff'); });
  cell(18, '#fff', () => { c.fillStyle = '#0b8a4a'; c.fillRect(108, 14, 40, 100); c.fillRect(78, 44, 100, 40); T('安全第一', 128, 64, 30, '#fff'); });
  cell(19, '#fff', () => { c.fillStyle = '#c4152c'; c.fillRect(0, 0, 256, 34); T('12月', 128, 18, 24, '#fff'); T('24', 128, 84, 78, '#222'); });
  cell(22, '#12161c', () => { T('防火シャッター', 128, 44, 32, '#ffb03a'); T('開閉中・注意', 128, 92, 30, '#fff'); });
  cell(23, '#e7f0f7', () => { T('メリークリスマス', 128, 46, 28, '#c4152c'); T('★ 本日 忘年会 ★', 128, 92, 24, '#1f7a46'); });
  cell(24, '#0d2f52', () => { T('全社員', 128, 44, 48, '#ffd257'); T('VS プレゼント', 128, 96, 32, '#fff'); });
  return cv;
}

/* ---------- world state ---------- */
const NAV = .5;
const W = {
  H: 3.2, w: 0, d: 0, cols: [], ch: new Map(), stamp: 0,
  reset() { this.cols = []; this.ch = new Map(); this.inter = []; this.doors = []; this.bodies0 = []; this.fans = []; this.homes = []; this.lights = []; this.spawns = []; this.bounce = []; },
  key(i, j) { return i * 4096 + j; },
  col(x, y, z, sx, sy, sz, o = {}) { // box collider from centre + size
    const c = { x0: x - sx / 2, x1: x + sx / 2, y0: y - sy / 2, y1: y + sy / 2, z0: z - sz / 2, z1: z + sz / 2, on: true, s: 0, ...o }; this.cols.push(c);
    for (let i = Math.floor(c.x0 / 2); i <= Math.floor(c.x1 / 2); i++) for (let j = Math.floor(c.z0 / 2); j <= Math.floor(c.z1 / 2); j++) { const k = this.key(i + 50, j + 50); let a = this.ch.get(k); if (!a) this.ch.set(k, a = []); a.push(c); } return c;
  },
  query(x0, z0, x1, z1, fn) { const st = ++this.stamp; for (let i = Math.floor(x0 / 2); i <= Math.floor(x1 / 2); i++) for (let j = Math.floor(z0 / 2); j <= Math.floor(z1 / 2); j++) { const a = this.ch.get(this.key(i + 50, j + 50)); if (a) for (const c of a) if (c.s !== st) { c.s = st; if (c.on && c.x1 > x0 && c.x0 < x1 && c.z1 > z0 && c.z0 < z1) if (fn(c)) return c; } } return null; },
  overlap(x0, y0, z0, x1, y1, z1) { return this.query(x0, z0, x1, z1, c => c.y1 > y0 && c.y0 < y1); },
  // first hit fraction of a segment against (inflated) colliders
  seg(ax, ay, az, bx, by, bz, r = 0, skip) {
    const dx = bx - ax, dy = by - ay, dz = bz - az; let best = 1; const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.5));
    for (let k = 0; k < n; k++) {
      const x0 = ax + dx * k / n, x1 = ax + dx * (k + 1) / n, z0 = az + dz * k / n, z1 = az + dz * (k + 1) / n;
      this.query(Math.min(x0, x1) - r, Math.min(z0, z1) - r, Math.max(x0, x1) + r, Math.max(z0, z1) + r, c => {
        if (skip && c[skip]) return; let t0 = 0, t1 = best;
        for (const [o, d, lo, hi] of [[ax, dx, c.x0 - r, c.x1 + r], [ay, dy, c.y0 - r, c.y1 + r], [az, dz, c.z0 - r, c.z1 + r]]) { if (Math.abs(d) < 1e-7) { if (o < lo || o > hi) return; } else { let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return; } }
        if (t0 < best) best = t0;
      }); if (best < 1) return best;
    } return 1;
  },
  /* navigation grid + cached distance fields */
  buildNav() {
    const nx = this.nx = Math.ceil(this.w / NAV), nz = this.nz = Math.ceil(this.d / NAV), g = this.nav = new Uint8Array(nx * nz), r = NAV / 2 - .001;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) * NAV, z = (j + .5) * NAV; g[j * nx + i] = this.query(x - r, z - r, x + r, z + r, c => !c.door && c.y0 < 1.6 && c.y1 > .3) ? 0 : 1; }
    this.fields = new Map();
  },
  walk(x, z) { const i = Math.floor(x / NAV), j = Math.floor(z / NAV); return i >= 0 && j >= 0 && i < this.nx && j < this.nz && this.nav[j * this.nx + i] === 1; },
  nearCell(x, z, R = 8) { const i = clamp(Math.floor(x / NAV), 0, this.nx - 1), j = clamp(Math.floor(z / NAV), 0, this.nz - 1); if (this.nav[j * this.nx + i]) return j * this.nx + i; let b = -1, bd = 1e9; for (let r = 1; r <= R && b < 0; r++) for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(c)) !== r) continue; const u = i + a, v = j + c; if (u < 0 || v < 0 || u >= this.nx || v >= this.nz || !this.nav[v * this.nx + u]) continue; const d = a * a + c * c; if (d < bd) { bd = d; b = v * this.nx + u; } } return b; },
  cellPos(k) { return [(k % this.nx + .5) * NAV, (Math.floor(k / this.nx) + .5) * NAV]; },
  compute(cell) {
    const { nx, nz, nav } = this, D = new Uint16Array(nx * nz).fill(65535), Q = Array.from({ length: 16 }, () => []); D[cell] = 0; Q[0].push(cell); let left = 1;
    for (let d = 0; left > 0; d++) { const q = Q[d & 15]; while (q.length) { const k = q.pop(); left--; if (D[k] !== d) continue; const i = k % nx, j = (k / nx) | 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const m = v * nx + u; if (!nav[m]) continue; if (a && b && (!nav[j * nx + u] || !nav[v * nx + i])) continue; const nd = d + (a && b ? 7 : 5); if (nd < D[m]) { D[m] = nd; Q[nd & 15].push(m); left++; } } } }
    return D;
  },
  budget: 0,
  field(x, z, force) { const c = this.nearCell(x, z); if (c < 0) return null; const nx = this.nx, q = ((c / nx | 0) >> 1) * 4096 + ((c % nx) >> 1); let f = this.fields.get(q); if (f) { f.t = this.tick; return f.D; } if (this.budget <= 0 && !force) return null; this.budget--; f = { D: this.compute(c), t: this.tick }; this.fields.set(q, f); if (this.fields.size > 28) { let ok, ot = 1e9; for (const [k, v] of this.fields) if (!v.pin && v.t < ot) { ot = v.t; ok = k; } this.fields.delete(ok); } return f.D; },
  // steer direction downhill on field D from x,z
  flow(D, x, z, out) { const nx = this.nx, c = this.nearCell(x, z, 3); if (c < 0) return false; const i = c % nx, j = c / nx | 0; let b = D[c], bi = i, bj = j; if (b === 65535) return false; for (let s = 0; s < 2; s++) { const ci = bi, cj = bj; for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) { const u = ci + a, v = cj + e; if (u < 0 || v < 0 || u >= nx || v >= this.nz) continue; const m = v * nx + u; if (!this.nav[m] || (a && e && (!this.nav[cj * nx + u] || !this.nav[v * nx + ci]))) continue; if (D[m] < b) { b = D[m]; bi = u; bj = v; } } if (s === 0 && !this.walk(x, z)) break; } out[0] = (bi + .5) * NAV - x; out[1] = (bj + .5) * NAV - z; const l = Math.hypot(out[0], out[1]) || 1; out[0] /= l; out[1] /= l; return true; }
};

/* ---------- dynamic body types: half extents, mass, restitution, friction ---------- */
const MONS = [sign(2, .75, { c: '#1a1c20', r: .2, l: 'op' }), sign(3, .75, { c: '#1a1c20', r: .2, l: 'op' }), sign(4, .75, { c: '#1a1c20', r: .2, l: 'op' })];
const BALLS = ['#d3202f', '#f0b53a', '#2f9a57', '#3a78c9', '#e9e6df'].map(h => mat(h, { r: .12, metal: h !== '#e9e6df' }));
const BALLO = ['#e23b45', '#f5c13c', '#3fae6b', '#4a90d9', '#f08ab0'].map(h => mat(h, { r: .15 }));
const GIFTB = ['#2b7a4b', '#2f5da8', '#e0a52c', '#8b3fa0', '#e9e1d2'].map(h => mat(h, { r: .25 }));
const BT = {
  chair: { h: [.25, .42, .25], m: 8, e: .2, f: 2.4, up: 1, draw(k, R, x, y, z, b) { const f = b.v % 2 ? MT.fabric : MT.dark; k.fr('box', f, R, x, y, z, 0, .02, 0, .46, .08, .44); k.fr('rbox', f, R, x, y, z, 0, .3, -.2, .42, .46, .07); k.fr('cyl', MT.steel, R, x, y, z, 0, -.15, 0, .05, .3, .05); k.fr('box', MT.dark, R, x, y, z, 0, -.34, 0, .5, .04, .06); k.fr('box', MT.dark, R, x, y, z, 0, -.34, 0, .06, .04, .5); for (const [a, c] of [[.23, 0], [-.23, 0], [0, .23], [0, -.23]]) k.fr('sph', MT.black, R, x, y, z, a, -.385, c, .06, .06, .06); } },
  monitor: { h: [.27, .2, .06], m: 4, e: .15, f: 5, draw(k, R, x, y, z, b) { k.fr('box', MONS[b.v % 3], R, x, y, z, 0, .05, 0, .54, .32, .035); k.fr('box', MT.dark, R, x, y, z, 0, -.13, -.02, .05, .12, .03); k.fr('box', MT.dark, R, x, y, z, 0, -.19, 0, .22, .015, .14); } },
  mug: { h: [.045, .05, .045], m: .3, e: .3, f: 3, draw(k, R, x, y, z, b) { k.fr('cyl', BALLO[b.v % 5], R, x, y, z, 0, 0, 0, .08, .1, .08); k.fr('cyl', MT.soil, R, x, y, z, 0, .047, 0, .066, .01, .066); } },
  carton: { h: [.2, .16, .2], m: 2, e: .15, f: 4, draw(k, R, x, y, z) { k.fr('box', MT.carton, R, x, y, z, 0, 0, 0, .4, .32, .4); k.fr('box', MT.tape, R, x, y, z, 0, .005, 0, .06, .325, .404); } },
  bin: { h: [.15, .2, .15], m: 1.5, e: .3, f: 2.5, draw(k, R, x, y, z) { k.fr('cyl', MT.steel, R, x, y, z, 0, 0, 0, .3, .4, .3); k.fr('cyl', MT.black, R, x, y, z, 0, .19, 0, .26, .03, .26); } },
  ball: { h: [.055, .055, .055], m: .3, e: .6, f: .35, round: 1, draw(k, R, x, y, z, b) { k.fr('sph', BALLS[b.v % 5], R, x, y, z, 0, 0, 0, .11, .11, .11); k.fr('cyl', MT.gold, R, x, y, z, 0, .055, 0, .03, .03, .03); } },
  balloon: { h: [.15, .17, .15], m: .1, e: .7, f: 1, round: 1, g: -1.2, draw(k, R, x, y, z, b) { k.add('sph', BALLO[b.v % 5], x, y, z, .3, .36, .3); k.box(MT.paper, x, y - .35, z, .006, .36, .006); } },
  gift: { h: [.13, .1, .13], m: 1, e: .3, f: 3, draw(k, R, x, y, z, b) { k.fr('box', GIFTB[b.v % 5], R, x, y, z, 0, 0, 0, .26, .2, .26); k.fr('box', MT.gold, R, x, y, z, 0, 0, 0, .04, .205, .265); k.fr('box', MT.gold, R, x, y, z, 0, 0, 0, .265, .205, .04); k.fr('sph', MT.gold, R, x, y, z, .04, .12, 0, .09, .05, .05); k.fr('sph', MT.gold, R, x, y, z, -.04, .12, 0, .09, .05, .05); } },
  plate: { h: [.11, .03, .11], m: .3, e: .2, f: 2, draw(k, R, x, y, z, b) { k.fr('cyl', MT.white, R, x, y, z, 0, -.015, 0, .22, .018, .22); const f = b.v % 3; if (f === 0) { k.fr('sph', MT.orange, R, x, y, z, .02, .02, 0, .1, .08, .07); k.fr('cyl', MT.cream, R, x, y, z, -.05, .02, .02, .02, .02, .1); } else if (f === 1) { k.fr('sph', MT.berry, R, x, y, z, 0, .02, .02, .05, .05, .05); k.fr('box', MT.cakeW, R, x, y, z, 0, .015, -.03, .1, .06, .07); } else { k.fr('sph', MT.green, R, x, y, z, 0, .005, 0, .15, .05, .15); k.fr('sph', MT.red, R, x, y, z, .03, .03, .02, .035, .035, .035); } } },
  books: { h: [.12, .05, .09], m: 1, e: .1, f: 5, draw(k, R, x, y, z, b) { k.fr('box', [MT.blue, MT.red, MT.teal][b.v % 3], R, x, y, z, 0, -.025, 0, .24, .045, .18); k.fr('box', MT.paper, R, x, y, z, .01, .025, 0, .21, .04, .16); } },
  flap: { h: [.12, .03, .12], m: .3, e: .4, f: 2, draw(k, R, x, y, z) { k.fr('rbox', mat('#c8142c', { r: .2 }), R, x, y, z, 0, 0, 0, .24, .05, .24); k.fr('box', MT.gold, R, x, y, z, 0, 0, 0, .05, .055, .245); } }
};

/* ---------- stages ---------- */
// rooms are listed row by row; links: "c,r,E|S" doorway, optional :type (A auto door, S shutter) and offset
const STAGES = [
  { n: { ja: '事務所からの脱出', en: 'Escape the Office' }, cols: [14, 12], rows: [11, 10], rooms: ['office', 'break', 'storage', 'office'], links: ['0,0,E', '1,0,S', '0,0,S:slit', '0,1,E'], start: [0, 0], exit: [1, 1, 'E'], count: 5, time: 60, mix: { staff: 3, young: 1, clerk: 1 }, seed: 11, first: 1, skills: ['heli', 'clone'] },
  { n: { ja: '大規模オフィス', en: 'The Big Floor' }, cols: [13, 13, 13], rows: [11, 11], rooms: ['office', 'copy', 'office', 'meeting', 'office', 'lobby'], links: ['0,0,S', '0,1,E', '1,0,S:A', '1,0,E', '2,0,S', '0,0,E:slit', '1,1,E:slit'], start: [0, 0], exit: [2, 1, 'E'], count: 20, time: 90, mix: { staff: 10, young: 4, clerk: 2, manager: 2, cleaner: 2 }, seed: 22, first: .6, skills: ['heli', 'clone', 'box'] },
  { n: { ja: 'クリスマス忘年会', en: 'Year-End Party' }, cols: [13, 22, 13], rows: [12, 13], rooms: ['office', 'party', 'copy', 'break', 'party', 'lobby'], links: ['0,0,S', '0,1,E:A', '1,0,S', '1,0,E:A', '2,0,S', '0,0,E:slit'], start: [0, 0], exit: [2, 1, 'E'], count: 50, time: 90, mix: { staff: 27, young: 10, clerk: 4, manager: 5, cleaner: 4 }, seed: 33, first: .5, skills: ['flip', 'giant', 'heli', 'clone'] },
  { n: { ja: '本社ビル大脱走', en: 'Headquarters Breakout' }, cols: [14, 14, 14, 14], rows: [11, 12, 11], rooms: ['office', 'storage', 'office', 'meeting', 'break', 'lobby', 'copy', 'office', 'office', 'office', 'storage', 'lobby'], links: ['0,0,S:A', '0,1,S', '0,2,E', '1,1,S:S', '1,0,S', '1,0,E:A', '2,0,S:S', '2,0,E', '2,1,S:A', '2,2,E:slit', '3,0,S:A', '3,1,S:S', '1,1,E', '0,0,E:slit'], start: [0, 0], exit: [3, 2, 'E'], count: 100, time: 120, mix: { staff: 50, young: 18, clerk: 7, manager: 8, cleaner: 6, guard: 11 }, seed: 44, first: .42, elev: 1, skills: ['flip', 'giant', 'heli', 'clone', 'box'] },
  { n: { ja: '全社員 VS プレゼント', en: 'Everyone vs. One Present' }, cols: [16, 18, 18, 16], rows: [14, 15, 14], rooms: ['office', 'party', 'office', 'meeting', 'office', 'lobby', 'party', 'office', 'storage', 'office', 'office', 'lobby'], links: ['0,0,S', '0,1,S', '0,2,E', '1,1,S', '1,0,S', '0,1,E:A', '1,0,E:A', '2,0,S', '2,0,E', '1,1,E', '2,1,S', '3,0,S:A', '3,1,S:S', '2,1,E:slit'], start: [0, 0], exit: [3, 2, 'E'], count: 300, time: 120, mix: { staff: 170, young: 55, clerk: 16, manager: 24, cleaner: 14, guard: 20, president: 1 }, seed: 55, first: .3, santa: 1, elev: 1, skills: ['giant', 'flip', 'heli', 'clone', 'box'] }
];
STAGES.push({ ...STAGES[4], n: { ja: '無限逃走モード', en: 'Endless Escape' }, endless: 1, time: 0, first: .12, seed: 77 });

function buildStage(S) {
  W.reset(); const R = rng(S.seed), pick = a => a[R() * a.length | 0], rr = (a, b) => a + R() * (b - a), H = W.H, TW = .16;
  const cx = [0], cz = [0]; for (const w of S.cols) cx.push(cx.at(-1) + w); for (const d of S.rows) cz.push(cz.at(-1) + d); W.w = cx.at(-1); W.d = cz.at(-1);
  const chunks = [], outSink = new Sink(); const rooms = []; const keep = [], solid = [];
  const free = (x, z, w, d, m = .75) => { for (const k of keep) if (Math.abs(x - k.x) < (w + k.w) / 2 && Math.abs(z - k.z) < (d + k.d) / 2) return false; for (const k of solid) if (Math.abs(x - k.x) < (w + k.w) / 2 + m && Math.abs(z - k.z) < (d + k.d) / 2 + m) return false; return true; };
  const claim = (x, z, w, d, m) => free(x, z, w, d, m) && !!solid.push({ x, z, w, d });
  const body = (t, x, y, z, yaw = 0, v = R() * 99 | 0) => W.bodies0.push({ t, x, y: y + BT[t].h[1], z, yaw, v });
  let K = outSink;
  const B = (m, x, y, z, sx, sy, sz, yaw = 0, o) => { K.box(m, x, y, z, sx, sy, sz, yaw); if (o !== 0) { const r = Math.abs(Math.sin(yaw)) > .7; W.col(x, y, z, r ? sz : sx, sy, r ? sx : sz, o || {}); } };
  for (let r = 0; r < S.rows.length; r++) for (let c = 0; c < S.cols.length; c++) { const k = new Sink(); const m = { c, r, t: S.rooms[r * S.cols.length + c], x0: cx[c], x1: cx[c + 1], z0: cz[r], z1: cz[r + 1], sink: k, wallM: pick([MT.wallA, MT.wallB, MT.wallC]) }; m.cx = (m.x0 + m.x1) / 2; m.cz = (m.z0 + m.z1) / 2; rooms.push(m); chunks.push({ sink: k, x0: m.x0 - .3, x1: m.x1 + .3, z0: m.z0 - .3, z1: m.z1 + .3 }); }
  const room = (c, r) => rooms[r * S.cols.length + c];
  /* walls with openings */
  const wallRun = (m, ax, a0, a1, p, gaps, mt, outer) => { // ax 'x': wall runs along x at z=p ; 'z': along z at x=p
    K = m.sink; const seg = (u0, u1, y0, y1, th = TW) => { if (u1 - u0 < .01) return; const u = (u0 + u1) / 2, l = u1 - u0; ax === 'x' ? B(mt, u, (y0 + y1) / 2, p, l, y1 - y0, th, 0, { wall: 1 }) : B(mt, p, (y0 + y1) / 2, u, th, y1 - y0, l, 0, { wall: 1 }); };
    let u = a0; for (const g of gaps.sort((a, b) => a.u - b.u)) { seg(u, g.u - g.w / 2, 0, H); if (g.slit) { seg(g.u - g.w / 2, g.u + g.w / 2, .09, H); } else if (g.win) { seg(g.u - g.w / 2, g.u + g.w / 2, 0, .9); seg(g.u - g.w / 2, g.u + g.w / 2, 2.5, H); } else seg(g.u - g.w / 2, g.u + g.w / 2, g.h || 2.3, H, TW + .04); u = g.u + g.w / 2; } seg(u, a1, 0, H);
  };
  const st = room(...S.start), ex = room(S.exit[0], S.exit[1]);
  W.start = { x: st.x0 + 2.6, z: st.z0 + 2.4 }; W.exit = { x: ex.x1, z: ex.cz + .5, room: ex }; keep.push({ x: W.start.x + .3, z: W.start.z + .6, w: 3.2, d: 4 }, { x: ex.x1 - 1.6, z: W.exit.z, w: 4, d: 3.4 });
  const gaps = new Map(), gk = (m, s) => m.c + ',' + m.r + s, addGap = (m, s, g) => { const k = gk(m, s); if (!gaps.has(k)) gaps.set(k, []); gaps.get(k).push(g); };
  for (const L of S.links) {
    const [pos, ty] = L.split(':'), [c, r, s] = pos.split(','), m = room(+c, +r); const along = s === 'E' ? [m.z0, m.z1] : [m.x0, m.x1], u = lerp(along[0], along[1], ty === 'slit' ? .25 : rr(.38, .68)), w = ty === 'slit' ? 1.4 : ty ? 2.2 : 2; const x = s === 'E' ? m.x1 : u, z = s === 'E' ? u : m.z1;
    addGap(m, s, { u, w, slit: ty === 'slit' }); keep.push(s === 'E' ? { x, z, w: 3.6, d: w + .4 } : { x, z, w: w + .4, d: 3.6 }); K = m.sink; const ex = s === 'E';
    if (ty === 'slit') { for (const o of [-1, 1]) K.box(tw('#ffc63b', .2), x + (ex ? o * .1 : 0), .3, z + (ex ? 0 : o * .1), ex ? .02 : w, .03, ex ? w : .02); W.slits = 1; continue; }
    for (const o of [-1, 1]) K.box(MT.walnut, x + (ex ? 0 : o * (w / 2 + .03)), 1.17, z + (ex ? o * (w / 2 + .03) : 0), ex ? .26 : .08, 2.34, ex ? .08 : .26);
    const nm = room(ex ? m.c + 1 : m.c, ex ? m.r : m.r + 1), lab = { office: [6, 7, 20][(nm.c + nm.r) % 3], copy: 8, meeting: 9, party: 10, storage: 11, lobby: 12, break: 17 };
    K.box(sign(lab[nm.t], .35), x - (ex ? .13 : 0), 2.55, z - (ex ? 0 : .13), 1.1, .42, .03, ex ? -Math.PI / 2 : Math.PI); K.box(sign(lab[m.t], .35), x + (ex ? .13 : 0), 2.55, z + (ex ? 0 : .13), 1.1, .42, .03, ex ? Math.PI / 2 : 0);
    if (ty) W.doors.push({ x, z, w, ex, ty, open: 0, ph: R() * 5, col: W.col(x, 1.15, z, ex ? .1 : w, 2.3, ex ? w : .1, { door: 1, see: ty === 'A' }) });
  }
  addGap(ex, 'E', { u: W.exit.z, w: 2.6 });
  const wx = (m, s, a0, a1) => { const n = Math.floor((a1 - a0) / 3.4); for (let i = 0; i < n; i++) { const u = a0 + (i + .5) * (a1 - a0) / n; if ((gaps.get(gk(m, s)) || []).some(g => Math.abs(g.u - u) < 2.7)) continue; addGap(m, s, { u, w: 2.3, win: 1 }); } };
  for (const m of rooms) {
    if (m.c === 0) wx(m, 'W', m.z0, m.z1); if (m.c === S.cols.length - 1) wx(m, 'E', m.z0, m.z1); if (m.r === 0) wx(m, 'N', m.x0, m.x1); if (m.r === S.rows.length - 1) wx(m, 'S', m.x0, m.x1);
    wallRun(m, 'z', m.z0, m.z1, m.x1, gaps.get(gk(m, 'E')) || [], m.wallM); wallRun(m, 'x', m.x0, m.x1, m.z1, gaps.get(gk(m, 'S')) || [], m.wallM);
    if (m.c === 0) wallRun(m, 'z', m.z0, m.z1, m.x0, gaps.get(gk(m, 'W')) || [], m.wallM); if (m.r === 0) wallRun(m, 'x', m.x0, m.x1, m.z0, gaps.get(gk(m, 'N')) || [], m.wallM);
    for (const s of 'NSEW') for (const g of gaps.get(gk(m, s)) || []) if (g.win) { const v = s === 'E' || s === 'W', p = { N: m.z0, S: m.z1, E: m.x1, W: m.x0 }[s], x = v ? p : g.u, z = v ? g.u : p, ins = s === 'E' || s === 'S' ? -1 : 1; K = m.sink; B(MT.win, x, 1.7, z, v ? .05 : g.w, 1.6, v ? g.w : .05, 0, { wall: 1 }); K.box(MT.white, x, 1.7, z, v ? .1 : .05, 1.6, v ? .05 : .1); K.box(MT.white, x + (v ? ins * .08 : 0), .9, z + (v ? 0 : ins * .08), v ? .22 : g.w, .05, v ? g.w : .22); K.box(MT.white, x, 2.5, z, v ? .2 : g.w, .06, v ? g.w : .2); K.box(MT.fabric2, x + (v ? ins * .14 : 0), 2.45, z + (v ? 0 : ins * .14), v ? .06 : g.w + .3, .3, v ? g.w + .3 : .06); }
    K = m.sink; const fl = { office: pick([MT.cGreen, MT.cBlue, MT.cGrey]), meeting: MT.cBlue, copy: MT.tileD, break: MT.wfloor, party: MT.cRed, lobby: MT.tile, storage: MT.tileD }[m.t]; K.box(fl, m.cx, -.1, m.cz, m.x1 - m.x0, .2, m.z1 - m.z0); K.box(MT.ceil, m.cx, H + .1, m.cz, m.x1 - m.x0, .2, m.z1 - m.z0);
    // garlands of coloured lights + skirting
    const gar = (ax, p, a0, a1, o) => { const n = Math.round((a1 - a0) / .42); for (let i = 0; i <= n; i++) { const t = i / n, u = lerp(a0, a1, t), y = 2.86 - Math.abs(Math.sin(t * n / 7 * Math.PI)) * .28, mm = TWK[i % 4]; if (ax === 'x') { K.add('sph', mm, u, y, p + o, .075, .09, .075); if (i % 1 === 0) K.box(MT.hedge, u, y + .05, p + o * .8, .44, .07, .06); } else { K.add('sph', mm, p + o, y, u, .075, .09, .075); K.box(MT.hedge, p + o * .8, y + .05, u, .06, .07, .44); } } };
    gar('x', m.z0, m.x0 + .2, m.x1 - .2, .13); gar('x', m.z1, m.x0 + .2, m.x1 - .2, -.13); gar('z', m.x0, m.z0 + .2, m.z1 - .2, .13); gar('z', m.x1, m.z0 + .2, m.z1 - .2, -.13);
  }
  /* exit */
  K = ex.sink; const X = W.exit; K.box(sign(0, 1.6), X.x - .16, 2.62, X.z, 1.3, .5, .05, -Math.PI / 2); K.box(MT.snow, X.x + 4, -.1, X.z, 8, .2, 9); W.lights.push({ x: X.x - .8, y: 1.9, z: X.z, R: 4, c: [.08, .6, .28] }); for (const o of [-1, 1]) { K.box(MT.gate, X.x - .05, 1.15, X.z + o * 1.3, .24, 2.3, .05); W.col(X.x + 4, 1.5, X.z + o * 1.42, 8, 3, .2, { wall: 1 }); K.add('cone', MT.leaf, X.x + 2.6, .9, X.z + o * 2.6, 1.2, 1.8, 1.2); K.add('cone', MT.leaf, X.x + 2.6, 1.6, X.z + o * 2.6, .85, 1.3, .85); }
  W.col(X.x + 6, 1.5, X.z, .3, 3, 4, { wall: 1 });
  K.box(MT.sky, X.x + 7.9, 3, X.z, .1, 9, 16); chunks[rooms.indexOf(ex)].x1 += 8;

  /* ----- furniture ----- */
  const inter = (type, x, z, r, o = {}) => { const i = { type, x, z, r, cd: 0, ...o }; W.inter.push(i); return i; };
  const deskUnit = (x, z, f) => { B(MT.oak, x, .7, z, 1.38, .045, .7); for (const s of [-1, 1]) B(MT.grey, x + s * .66, .34, z, .035, .68, .62); B(MT.white, x + .44, .3, z - f * .02, .36, .56, .5); K.box(MT.grey, x + .44, .42, z + f * .235, .16, .02, .02); K.box(MT.grey, x + .44, .24, z + f * .235, .16, .02, .02); body('monitor', x - .12, .725, z - f * .17, f > 0 ? 0 : Math.PI); K.box(MT.dark, x - .12, .735, z + f * .12, .42, .02, .14); K.box(MT.white, x + .2, .735, z + f * .12, .05, .02, .08); if (R() < .6) body('mug', x + .4, .725, z + f * .1); if (R() < .5) body('books', x + .47, .725, z - f * .16, rr(-.4, .4)); if (R() < .4) K.box(MT.paper, x - .5, .728, z + f * .08, .2, .008, .28, rr(-.3, .3)); if (R() < .3) K.add('cone', MT.leaf, x - .56, .82, z - f * .2, .14, .22, .14); if (R() < .85) body('chair', x + rr(-.12, .12), 0, z + f * .72, f > 0 ? Math.PI : 0); W.homes.push({ x, z: z + f * 1.25, yaw: f > 0 ? Math.PI : 0 }); };
  const items = {
    shelf(x, z, y) { const v = Math.abs(Math.sin(y)) > .5; for (const [o, h] of [[-.6, .7], [0, 1.36], [.6, 2.02]]) { const px = x + (v ? 0 : o), pz = z + (v ? o : 0); B(MT.grey, px, h / 2, pz, v ? .45 : .6, h, v ? .6 : .45); for (let k = 0; k < Math.round(h / .33); k++) { K.box(MT.white, px + Math.sin(y) * .23, .17 + k * .33, pz + Math.cos(y) * .23, v ? .015 : .54, .28, v ? .54 : .015); K.box(MT.dark, px + Math.sin(y) * .245, .2 + k * .33, pz + Math.cos(y) * .245, v ? .02 : .16, .02, v ? .16 : .02); } } body('carton', x + (v ? 0 : .6), 2.02, z + (v ? .6 : 0)); inter('climb', x + Math.sin(y) * .5, z + Math.cos(y) * .5, 1, { tx: x, tz: z, ty: 2.05 }); },
    plant(x, z) { K.add('cyl', MT.pot, x, .2, z, .42, .4, .42); W.col(x, .2, z, .36, .4, .36); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = .3 + i % 3 * .12; K.bone(MT.leaf2, x, .4, z, x + Math.cos(a) * l, .85 + i % 4 * .14, z + Math.sin(a) * l, .13, .025, -Math.sin(a), 0, Math.cos(a), 'sph'); } },
    trash(x, z) { K.add('cyl', MT.teal, x, .3, z, .46, .6, .46); K.add('cyl', MT.dark, x, .6, z, .4, .03, .4); K.add('cyl', MT.chrome, x, .56, z, .48, .04, .48); W.col(x, .3, z, .4, .6, .4); inter('trash', x, z, .95); },
    copier(x, z, y) { const v = Math.abs(Math.sin(y)) > .5; B(MT.white, x, .5, z, .95, 1, .62, y); K.box(MT.dark, x, 1.03, z, .9, .07, .58, y); const fx = Math.sin(y), fz = Math.cos(y); K.box(MT.ledB, x + fx * .3 + (v ? 0 : .3), 1.08, z + fz * .24 + (v ? .3 : 0), .16, .02, .1, y); K.box(MT.dark, x + fx * .3, .3, z + fz * .3, v ? .04 : .7, .03, v ? .7 : .04); K.box(MT.dark, x + fx * .3, .55, z + fz * .3, v ? .04 : .7, .03, v ? .7 : .04); K.box(MT.paper, x + fx * .42, .72, z + fz * .42, .32, .02, .3, y); inter('copier', x + fx * .55, z + fz * .55, 1.1, { tx: x, tz: z }); },
    vending(x, z, y) { B(MT.red, x, .95, z, 1, 1.9, .7, y); K.box(sign(15, 1), x + Math.sin(y) * .36, 1.3, z + Math.cos(y) * .36, .86, .9, .02, y); K.box(MT.dark, x + Math.sin(y) * .36, .4, z + Math.cos(y) * .36, .7, .25, .02, y); W.lights.push({ x: x + Math.sin(y) * .8, y: 1.2, z: z + Math.cos(y) * .8, R: 3, c: [.4, .6, 1] }); },
    sofa(x, z, y) { const v = Math.abs(Math.sin(y)) > .5, fx = Math.sin(y), fz = Math.cos(y); B(MT.fabric2, x, .22, z, 1.7, .42, .75, y); B(MT.fabric2, x - fx * .3, .55, z - fz * .3, 1.7, .5, .22, y); for (const s of [-1, 1]) B(MT.fabric2, x + (v ? 0 : s * .8), .38, z + (v ? s * .8 : 0), .2, .6, .75, y); K.add('rbox', { ...MT.gold, bev: .08, ro: .8 }, x + .3 * (v ? 0 : 1), .55, z + .3 * (v ? 1 : 0), .34, .34, .14, y + .2); },
    water(x, z) { B(MT.white, x, .5, z, .32, 1, .32); K.add('cyl', { ...MT.ledB, e: .25 }, x, 1.2, z, .27, .4, .27); },
    boxes(x, z) { for (let i = 0; i < 5; i++) body('carton', x + rr(-.35, .35), i > 2 ? .33 : 0, z + rr(-.35, .35), rr(0, 1)); },
    gifts(x, z) { for (let i = 0; i < 4; i++) body('gift', x + rr(-.3, .3), i > 2 ? .22 : 0, z + rr(-.3, .3), rr(0, 1.5)); }
  };
  const WD = { shelf: [1.9, .5], plant: [.5, .5], trash: [.55, .55], copier: [1, .7], vending: [1, .75], sofa: [1.8, .85], water: [.4, .4], boxes: [1, 1], gifts: [.9, .9] };
  const wallItem = (m, name) => { for (let k = 0; k < 26; k++) { const s = R() * 4 | 0, [w, d] = WD[name], v = s > 1, L = v ? m.z1 - m.z0 : m.x1 - m.x0, u = rr(w / 2 + .3, L - w / 2 - .3), off = d / 2 + .12; const x = v ? (s === 2 ? m.x0 + off : m.x1 - off) : m.x0 + u, z = v ? m.z0 + u : (s === 0 ? m.z0 + off : m.z1 - off), y = [0, Math.PI, Math.PI / 2, -Math.PI / 2][s]; if (claim(x, z, v ? d : w, v ? w : d, .12)) { items[name](x, z, y); return true; } } return false; };
  const midItem = (m, w, d, fn, mg = .9, n = 30, pad = 1.2) => { for (let k = 0; k < n; k++) { const x = rr(m.x0 + w / 2 + pad, m.x1 - w / 2 - pad), z = rr(m.z0 + d / 2 + pad, m.z1 - d / 2 - pad); if (claim(x, z, w, d, mg)) { fn(x, z); return true; } } return false; };
  const roundTable = (x, z, r = .55) => { K.add('cyl', MT.oak, x, .7, z, r * 2, .05, r * 2); W.col(x, .7, z, r * 1.6, .05, r * 1.6); K.add('cyl', MT.steel, x, .35, z, .08, .7, .08); W.col(x, .35, z, .1, .7, .1); K.add('cyl', MT.dark, x, .015, z, .5, .03, .5); };
  const vac = (m) => midItem(m, .5, .5, (x, z) => { solid.pop(); inter('vac', x, z, .9, { yaw: R() * 6, move: 1 }); }, .3);
  const cart = (m) => midItem(m, .8, 1.1, (x, z) => { solid.pop(); inter('cart', x, z, 1, { yaw: R() * 6, move: 1 }); }, .3);
  const spin = (m) => midItem(m, .7, .7, (x, z) => inter('spin', x, z, .95, { a: 0 }), .5);
  const fan = (m) => midItem(m, 1.3, 1.3, (x, z) => { K.box(MT.dark, x, .004, z, 1.3, .008, 1.3); for (let i = -5; i <= 5; i++) K.box(MT.chrome, x + i * .11, .012, z, .03, .014, 1.2); K.box(MT.ledB, x, .012, z + .63, 1.3, .016, .03); K.box(MT.ledB, x, .012, z - .63, 1.3, .016, .03); W.fans.push({ x, z }); }, .3);
  const cord = (m) => midItem(m, 3, .5, (x, z) => { solid.pop(); K.box(MT.dark, x - 1.45, .05, z, .16, .1, .16); K.box(MT.dark, x + 1.45, .05, z, .16, .1, .16); inter('cord', x, z, 1.3, { hw: 1.45, on: 0 }); }, .2);
  const tree = (m, big) => midItem(m, 1.9, 1.9, (x, z) => { const h = big ? 2.7 : 2.3; K.add('cyl', MT.walnut, x, .25, z, .3, .5, .3); K.add('cyl', MT.red, x, .12, z, .8, .24, .8); for (let i = 0; i < 4; i++) { const t = i / 4, w = lerp(1.75, .7, t); K.add('cone', MT.leaf, x, .55 + t * (h - .75) + .35, z, w, .95, w); for (let k = 0; k < 9 - i * 1.6; k++) { const a = k / (9 - i * 1.6) * TAU + i; K.add('sph', TWK[(k + i) % 4], x + Math.cos(a) * w * .45, .62 + t * (h - .75), z + Math.sin(a) * w * .45, .07, .07, .07); K.add('sph', BALLS[(k + i * 2) % 5], x + Math.cos(a + .35) * w * .4, .72 + t * (h - .75), z + Math.sin(a + .35) * w * .4, .12, .12, .12); } } K.add('sph', MT.warm, x, h + .25, z, .16, .16, .16); W.col(x, .5, z, .7, 1, .7); W.col(x, 1.4, z, .5, 1.6, .5); inter('tree', x, z, 1.5, { n: 2 }); W.lights.push({ x, y: 1.5, z, R: 5.5, c: [1.3, .75, .3] }); for (let i = 0; i < 5; i++) { const a = i * 1.3 + .4; body('gift', x + Math.cos(a) * .95, 0, z + Math.sin(a) * .95, a); } }, .8);
  let sacks = [], elev = [];
  const sack = (m) => midItem(m, .9, .9, (x, z) => { K.add('sph', MT.sack, x, .36, z, .95, .86, .95); K.add('cone', MT.sack, x, .85, z, .55, .5, .55); K.add('sph', MT.sackT, x, .78, z, .42, .14, .42); K.add('sph', MT.gold, x, .74, z + .2, .14, .1, .08); W.col(x, .3, z, .6, .6, .6); sacks.push(inter('sack', x, z, 1.15)); }, .5);
  const poster = (m) => { const v = R() < .5, i = pick([13, 18, 19, 23, 1]); const x = v ? pick([m.x0 + .1, m.x1 - .1]) : rr(m.x0 + 1, m.x1 - 1), z = v ? rr(m.z0 + 1, m.z1 - 1) : pick([m.z0 + .1, m.z1 - .1]); if (W.overlap(x - .5, 1.3, z - .5, x + .5, 2, z + .5)?.wall && !gapsNear(m, x, z)) K.box(sign(i, .05), x, 1.68, z, 1, .5, .02, v ? (x < m.cx ? Math.PI / 2 : -Math.PI / 2) : (z < m.cz ? 0 : Math.PI)); };
  const gapsNear = (m, x, z) => 'NSEW'.split('').some(s => (gaps.get(gk(m, s)) || []).some(g => (s === 'E' || s === 'W') ? Math.abs((s === 'E' ? m.x1 : m.x0) - x) < .3 && Math.abs(g.u - z) < g.w / 2 + .6 : Math.abs((s === 'S' ? m.z1 : m.z0) - z) < .3 && Math.abs(g.u - x) < g.w / 2 + .6));
  const fill = {
    office(m) { for (let z = m.z0 + 3; z < m.z1 - 2; z += 4) for (let x = m.x0 + 3; x < m.x1 - 2.2; x += 4.4) if (claim(x, z, 2.8, 2.6, .7)) { for (const s of [-.7, .7]) { deskUnit(x + s, z + .37, 1); deskUnit(x + s, z - .37, -1); } B(MT.fabric, x, .93, z, 2.7, .42, .04); } else if (claim(x, z, 1.5, 2.2, .6)) deskUnit(x, z - .2, 1); vac(m); spin(m); if (R() < .6) cord(m); wallItem(m, 'shelf'); wallItem(m, 'trash'); wallItem(m, 'plant'); wallItem(m, 'shelf'); wallItem(m, 'plant'); wallItem(m, 'boxes'); if (R() < .4) fan(m); },
    meeting(m) { const w = Math.min(5.4, m.x1 - m.x0 - 5), d = 1.7; const x = m.cx, z = m.cz; if (claim(x, z, w + 1.4, d + 1.4, .5)) { B(MT.walnut, x, .71, z, w, .07, d); for (const s of [-1, 1]) B(MT.dark, x + s * (w / 2 - .7), .34, z, .12, .68, .9); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const px = x - w / 2 + .7 + i * (w - 1.4) / 3; body('chair', px, 0, z + s * 1.15, s > 0 ? Math.PI : 0); if (R() < .6) body('mug', px, .75, z + s * .6); K.box(MT.paper, px + .2, .75, z + s * .6, .2, .008, .28); W.homes.push({ x: px, z: z + s * 1.75, yaw: s > 0 ? Math.PI : 0 }); } K.box(sign(3, .9), x, .98, z, .01, .01, .01); } K.box(sign(5, .1), m.x0 + .12, 1.6, m.z0 + 2.2, 2, 1, .04, Math.PI / 2); fan(m); wallItem(m, 'shelf'); wallItem(m, 'plant'); wallItem(m, 'plant'); wallItem(m, 'trash'); spin(m); vac(m); },
    copy(m) { wallItem(m, 'copier'); wallItem(m, 'copier'); wallItem(m, 'copier'); midItem(m, 2.6, .95, (x, z) => { B(MT.white, x, .86, z, 2.6, .06, .95); B(MT.grey, x, .4, z, 2.4, .8, .8); for (let i = 0; i < 4; i++) body('books', x - .9 + i * .6, .89, z, rr(0, 1)); }); cart(m); cart(m); midItem(m, 1.9, .5, (x, z) => items.shelf(x, z, 0)); wallItem(m, 'boxes'); wallItem(m, 'boxes'); wallItem(m, 'trash'); wallItem(m, 'shelf'); cord(m); vac(m); },
    break(m) { tree(m); wallItem(m, 'vending'); wallItem(m, 'vending'); wallItem(m, 'sofa'); wallItem(m, 'water'); wallItem(m, 'plant'); wallItem(m, 'trash'); for (let i = 0; i < 3; i++) midItem(m, 1.7, 1.7, (x, z) => { roundTable(x, z); for (let k = 0; k < 3; k++) { const a = k * 2.1 + i; body('chair', x + Math.cos(a) * .85, 0, z + Math.sin(a) * .85, Math.atan2(-Math.cos(a), -Math.sin(a))); } body('mug', x + .2, .73, z); body('plate', x - .15, .73, z + .1); }, .6); vac(m); spin(m); },
    storage(m) { for (let x = m.x0 + 2.3; x < m.x1 - 1.6; x += 3) for (const z of [m.z0 + (m.z1 - m.z0) * .3, m.z0 + (m.z1 - m.z0) * .72]) if (claim(x, z, .7, 2.6, .85)) { for (const o of [-1.25, 1.25]) for (const s of [-.3, .3]) K.box(MT.steel, x + s, 1.05, z + o, .05, 2.1, .05); for (const y of [.5, 1.2, 1.95]) { B(MT.steel, x, y, z, .66, .04, 2.56); for (let i = 0; i < 4; i++) if (R() < .75 && y < 1.9) K.box(MT.carton, x + rr(-.05, .05), y + .2, z - .95 + i * .62, .44, .34, .44, rr(-.2, .2)); } for (let i = 0; i < 2; i++) body('carton', x, 1.97, z + rr(-.8, .8)); } cart(m); sack(m); wallItem(m, 'boxes'); wallItem(m, 'boxes'); wallItem(m, 'trash'); cart(m); fan(m); },
    party(m) {
      const cake = (x, z) => { let y = 0; for (const [r, h, c] of [[2.1, .55, MT.cakeW], [1.5, .5, MT.cakeP], [.9, .45, MT.cakeW]]) { K.add('cyl', c, x, y + h / 2, z, r, h, r); W.col(x, y + h / 2, z, r * .82, h, r * .82, { cake: 1 }); const n = Math.round(r * 9); for (let i = 0; i < n; i++) { const a = i / n * TAU; K.add('sph', MT.cream, x + Math.cos(a) * r * .46, y + h, z + Math.sin(a) * r * .46, .13, .1, .13); if (i % 2) K.add('sph', MT.berry, x + Math.cos(a) * r * .46, y + h + .08, z + Math.sin(a) * r * .46, .1, .11, .1); } y += h; } K.add('sph', MT.warm, x, y + .16, z, .14, .2, .14); K.add('cyl', MT.red, x, y + .04, z, .06, .16, .06); W.lights.push({ x, y: 2.3, z, R: 4.5, c: [.6, .33, .16] }); };
      if (claim(m.cx, m.cz, 2.4, 2.4, 1)) cake(m.cx, m.cz); else midItem(m, 2.4, 2.4, cake, 1);
      for (let z = m.z0 + 2.6; z < m.z1 - 1.8; z += 3.4) for (let x = m.x0 + 3.4; x < m.x1 - 2.6; x += 5) if (claim(x, z, 3.4, 1, .85)) { B(MT.white, x, .72, z, 3.4, .05, 1); K.box(MT.red, x, .725, z, 3.42, .052, .34); for (const s of [-1.5, 1.5]) B(MT.grey, x + s, .35, z, .06, .7, .8); for (let i = 0; i < 6; i++) body('plate', x - 1.4 + i * .56, .75, z + (i % 2 ? .28 : -.28)); for (let i = 0; i < 3; i++) body('mug', x - 1 + i, .75, z + rr(-.1, .1)); W.homes.push({ x: x - 1, z: z + 1, yaw: Math.PI }, { x: x + 1, z: z - 1, yaw: 0 }, { x, z: z + 1, yaw: Math.PI }); }
      for (let i = 0; i < 9; i++) body('balloon', rr(m.x0 + 1, m.x1 - 1), 2.2, rr(m.z0 + 1, m.z1 - 1)); tree(m, 1); spin(m); sack(m); cart(m); wallItem(m, 'trash'); wallItem(m, 'gifts'); wallItem(m, 'gifts'); wallItem(m, 'plant'); fan(m);
      for (const v of [0, 1]) K.box(sign(1, .5), m.cx + (v ? 4 : -4), 2.62, m.cz, 2.2, .62, .03, 0);
    },
    lobby(m) { tree(m, 1); midItem(m, 3, .9, (x, z) => { B(MT.walnut, x, .5, z, 3, 1, .3); B(MT.white, x, 1.02, z, 3.1, .05, .45); K.box(sign(12, .4), x, .55, z + .17, 1.2, .5, .02); W.homes.push({ x, z: z - 1, yaw: 0 }); }); wallItem(m, 'sofa'); wallItem(m, 'sofa'); wallItem(m, 'plant'); wallItem(m, 'plant'); cart(m); fan(m); sack(m); spin(m); cord(m); wallItem(m, 'trash'); vac(m); wallItem(m, 'gifts'); }
  };
  /* opening desk in the start room */
  K = st.sink; { const { x, z } = W.start; B(MT.walnut, x, .7, z, 1.7, .06, .85); for (const s of [-1, 1]) B(MT.walnut, x + s * .8, .34, z, .05, .68, .75); K.box(MT.paper, x - .5, .735, z + .1, .21, .01, .3, .2); K.box(sign(19, .1), x + .6, .85, z - .2, .26, .22, .03); solid.push({ x, z, w: 1.7, d: .85 }); W.homes.push({ x: x + .2, z: z - 1, yaw: 0 }); }
  if (S.elev) for (const m of rooms) if (m.r === 0 && m.c % 2 || m.r === S.rows.length - 1 && !(m.c % 2)) { K = m.sink; const top = m.r === 0, z = top ? m.z0 + .1 : m.z1 - .1, f = top ? 1 : -1; let x = m.x0 + 2.4; if (claim(x, z, 2, .8, .2)) { K.box(MT.dark, x, 1.15, z + f * .02, 1.8, 2.3, .1); for (const s of [-1, 1]) K.box(MT.chrome, x + s * .4, 1.08, z + f * .08, .77, 2.12, .05); K.box(sign(16, .9), x, 2.48, z + f * .06, .8, .3, .05, top ? 0 : Math.PI); elev.push(inter('elev', x, z + f * .6, 1.3)); W.spawns.push({ x, z: z + f * 1 }); } }
  for (const m of rooms) { K = m.sink; fill[m.t](m); poster(m); poster(m); }
  sacks.forEach((s, i) => s.to = sacks[(i + 1) % sacks.length]); W.inter = W.inter.filter(i => i.type !== 'sack' || i.to !== i); elev.forEach((s, i) => s.to = elev[(i + 1) % elev.length]);
  W.buildNav(); W.tick = 0; W.budget = 5; const ec = W.nearCell(X.x - .6, X.z); W.exitF = W.compute(ec);
  W.reach = (x, z) => { const c = W.nearCell(x, z, 2); return c >= 0 && W.exitF[c] < 65535; };
  W.rand = (r = R, minD = 0, px = 0, pz = 0) => { for (let i = 0; i < 80; i++) { const x = r() * W.w, z = r() * W.d; if (W.walk(x, z) && W.reach(x, z) && (!minD || Math.hypot(x - px, z - pz) > minD)) return [x, z]; } return W.cellPos(ec); };
  W.homes = W.homes.filter(h => W.walk(h.x, h.z) && W.reach(h.x, h.z)); if (!W.spawns.length) W.spawns.push(...rooms.filter(m => m !== st).map(m => { const c = W.cellPos(W.nearCell(m.cx, m.cz, 12)); return { x: c[0], z: c[1] }; }));
  W.rooms = rooms; return chunks;
}
