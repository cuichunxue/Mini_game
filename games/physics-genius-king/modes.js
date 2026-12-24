// ===== 15の物理ゲーム＋総合ミッション =====
// 各モード: gen(L,r)=ステージ生成 / ctl(P)=操作 / run(v,P)=物理計算 / draw(P,v,t,S)=3D表示
const { put, beam, grp, label } = G, PI = Math.PI, g0 = 9.8;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ez = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const rd = (x, s) => +(Math.round(x / s) * s).toFixed(4), pick = (a, r) => a[Math.floor(r() * a.length)], qf = L => Math.min(1, (L - 1) / 19);
const C = { red: '#e8412c', yel: '#ffc51f', blu: '#1f74e0', wht: '#fbf7ee', ink: '#2a2f45', wood: '#d9994f', dwood: '#9a5f2e', steel: '#c3ccd6', dark: '#4a5266', grn: '#5fbf4a', stone: '#a39b90', skin: '#ffd2ab', org: '#ff8a1f', sand: '#efd59a', ice: '#c9efff', wat: '#1f9fd0' };
let NOW = 0;

// ---- キャラクターと風景 ----
function hero(x, y, z, ry = 0, o = {}) { // はかせ見習い「リキ」
  const s = o.s || 1, w = o.walk ? Math.sin(NOW * 10) * .5 : 0, bob = o.walk ? Math.abs(Math.sin(NOW * 10)) * .06 : Math.sin(NOW * 2.4) * .012, al = o.al ?? .25, ar = o.ar ?? .25;
  grp(x, y, z, ry, o.rz || 0, s, () => {
    for (const k of [-1, 1]) { put('cyl', k * .15, .2, k * w * .2, .1, .34, .1, C.blu, { rx: k * w }); put('box', k * .15, .06, .06 + k * w * .25, .2, .13, .34, C.red); }
    put('cyl', 0, .62 + bob, 0, .31, .62, .25, C.wht); put('box', 0, .66 + bob, .235, .05, .5, .04, '#d9d2c2'); put('box', 0, .84 + bob, .235, .22, .16, .04, C.red, { rz: PI / 4 });
    for (const k of [-1, 1]) { const a = k > 0 ? ar : al, hx = k * (.36 + Math.sin(a) * .3), hy = .82 - Math.cos(a) * .36 + bob; beam([k * .28, .84 + bob, 0], [hx, hy, .1], .085, C.wht); put('sph', hx, hy, .12, .1, .1, .1, C.skin); }
    put('sph', 0, 1.24 + bob, 0, .36, .35, .34, C.skin); put('sph', 0, 1.34 + bob, -.05, .385, .33, .36, '#5a3420');
    put('sph', 0, 1.42 + bob, -.02, .4, .26, .38, C.yel, { gl: .8 }); put('cyl', 0, 1.4 + bob, .07, .42, .05, .42, C.yel, { gl: .8 });
    for (const k of [-1, 1]) { put('sph', k * .13, 1.22 + bob, .31, .05, NOW % 3.7 < .12 ? .008 : .068, .035, C.ink, { gl: 1 }); put('sph', k * .22, 1.12 + bob, .27, .06, .035, .03, '#ff9c86'); put('ring', k * .13, 1.45 + bob, .345, .1, .1, .12, C.ink); put('sph', k * .13, 1.45 + bob, .335, .09, .09, .03, '#7fe0ff', { gl: 1 }); }
    put('sph', 0, 1.1 + bob, .325, .07, o.win ? .055 : .018, .02, '#a33b2c');
  });
}
const tree = (x, z, s = 1, c = '#3f9e46', y = 0) => { put('cyl', x, y + .5 * s, z, .13 * s, 1 * s, .13 * s, C.dwood, { m: 1 }); const w = Math.sin(NOW * 1.3 + x) * .04; put('sph', x + w, y + 1.45 * s, z, .75 * s, .72 * s, .75 * s, c, { gl: .1 }); put('sph', x + .35 * s + w, y + 1.95 * s, z + .1, .5 * s, .48 * s, .5 * s, G.mix(c, '#c8e05a', .3), { gl: .1 }); };
const pine = (x, z, s = 1) => { put('cyl', x, .3 * s, z, .12 * s, .6 * s, .12 * s, C.dwood); for (let i = 0; i < 3; i++) put('cone', x, (1 + i * .55) * s, z, (.8 - i * .2) * s, .9 * s, (.8 - i * .2) * s, i == 2 ? '#ffffff' : '#4f9a8f', { gl: .1 }); };
const cloud = (x, y, z, s) => { const d = ((x + NOW * .25 + 40) % 80) - 40; for (const [a, b, r] of [[0, 0, 1], [1, -.15, .75], [-1.05, -.2, .7], [.45, .35, .7]]) put('sph', d + a * s, y + b * s, z, r * s, r * s * .72, r * s * .8, '#ffffff', { gl: 0 }); };
const sky = (t, b, o = {}) => Object.assign(G.sky, { t, b, stars: 0, sun: [.45, .78, .5], sc: [1, .93, .8], amb: 1, fog: 40 }, o);
const ground = (c, m = 2) => put('box', 0, -.5, 0, 240, 1, 240, c, { m, gl: .05 });
const env = {
  grass() { sky('#2b9fe8', '#dff4f2'); ground('#7cc748'); for (const [x, z, r] of [[-17, -24, 9], [3, -30, 12], [22, -25, 10], [-34, -28, 13]]) put('sph', x, -2, z, r, r * .55, r * .7, '#8fcf55', { gl: 0 }); [[-7, -7, 1.3], [-9.5, -5, 1], [7.5, -8, 1.5], [10, -5.5, 1.1], [1.5, -11, 1.3], [-3, -10, 1.1], [13, -9, 1.6], [-14, -9, 1.7]].forEach(a => tree(...a)); cloud(-9, 9, -20, 1.7); cloud(10, 11, -24, 2.2); cloud(28, 8, -20, 1.6); for (let i = 0; i < 14; i++) { const x = (i * 37 % 23) - 11, z = -(i * 17 % 7) - 2.2; put('sph', x, .1, z, .1, .1, .1, i % 3 ? '#ffffff' : C.yel); put('sph', x + .2, .06, z + .2, .22, .14, .2, '#5aa83a'); } },
  sea() { sky('#239fe6', '#e2f7f5'); ground(C.wat, 3); cloud(-9, 8, -24, 1.8); cloud(12, 10, -26, 2.3); for (const [x, z, r] of [[-24, -30, 5], [20, -34, 7]]) { put('sph', x, -1, z, r, r * .5, r * .6, '#7fc26a'); } },
  town() { sky('#1c2f66', '#f08a5c', { sun: [-.5, .55, .6], sc: [.75, .6, .75], amb: .62, stars: 1 }); ground('#5c7a52'); for (let i = 0; i < 12; i++) { const x = i * 3.3 - 18, h = 2 + (i * 7 % 5); put('box', x, h / 2, -13 - (i % 3) * 2, 2.4, h, 2, '#3b4372'); } },
  lab() { sky('#ffd98a', '#fff3d6', { sun: [.35, .85, .45], fog: 60 }); ground('#f0c98d', 7); put('box', 0, 6, -8, 60, 13, .5, '#f7ead0'); put('box', 0, .5, -7.6, 60, 1, .3, C.wood, { m: 1 }); for (const x of [-7, 6.5]) { put('box', x, 6.2, -7.7, 5, 4, .2, C.dwood, { m: 1 }); put('box', x, 6.2, -7.58, 4.6, 3.6, .1, '#8fdcff', { gl: 1 }); put('box', x, 6.2, -7.5, .14, 3.6, .1, C.dwood); put('box', x, 6.2, -7.5, 4.6, .14, .1, C.dwood); } for (let i = 0; i < 6; i++) { put('cyl', -2.4 + i * .9, 5.65, -7.2, .24, .7 + (i % 3) * .3, .24, [C.red, C.yel, C.blu, C.grn][i % 4], { gl: .9 }); } put('box', 0, 5.2, -7.3, 6, .16, .9, C.wood, { m: 1 }); },
  top(c = '#e9b873') { sky('#ffe0a0', '#ffe9c2', { sun: [.4, .85, -.35], fog: 80 }); ground('#c97f45', 1); put('box', 0, -.12, 0, 13, .3, 9, c, { m: 1, gl: .3 }); },
  space(c, tc, st) { sky(tc || '#0a1030', st || '#2c3566', { stars: 1, sun: [.6, .6, .45], amb: .75, sc: [1.1, 1.05, 1] }); ground(c, 2); for (let i = 0; i < 10; i++) { const x = (i * 29 % 27) - 13, z = -3 - (i * 13 % 11); put('sph', x, 0, z, .3 + (i % 4) * .25, .25 + (i % 3) * .2, .4, G.mix(c, '#444444', .25), { m: 6 }); } for (const [x, z, r] of [[-15, -26, 7], [12, -30, 9]]) put('sph', x, -2, z, r, r * .6, r * .7, G.mix(c, '#222233', .3), { m: 2 }); },
  snow() { sky('#4fb2ea', '#eaf7fb'); ground('#f2f8fc'); for (const [x, z, r] of [[-15, -24, 9], [14, -27, 11]]) put('cone', x, 3, z, r, 12, r, '#dcecf6', { gl: 0 });[[-8, -6, 1.3], [-10, -9, 1.7], [8, -7, 1.4], [11, -10, 1.8], [3, -12, 1.4], [-3, -11, 1.3]].forEach(a => pine(...a)); cloud(4, 9, -20, 1.8); }
};
const flag = (x, y, z, c = C.red) => { put('cyl', x, y + .8, z, .04, 1.6, .04, C.wht); put('box', x + .36, y + 1.35 + Math.sin(NOW * 5) * .02, z, .7, .42, .05, c, { ry: Math.sin(NOW * 4) * .15 }); };
const spark = (x, y, z, k = 1) => { for (let i = 0; i < 10; i++) { const a = i * .628 + NOW * 2, r = .7 + .5 * Math.sin(NOW * 5 + i); put('sph', x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z + .3, .07 * k, .07 * k, .07 * k, [C.yel, '#ffffff', C.org][i % 3], { m: 5 }); } };
const weight = (x, y, z, s, t) => { put('cyl', x, y + .35 * s, z, .42 * s, .7 * s, .42 * s, C.dark, { m: 4 }); put('ring', x, y + .82 * s, z, .16 * s, .16 * s, .3 * s, C.dark); if (t) label(x, y + .4 * s, z + .5 * s, t, 'w'); };
const arrow = (a, b, c = C.red, r = .07) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = d.map(q => q / l), m = [b[0] - u[0] * .3, b[1] - u[1] * .3, b[2] - u[2] * .3]; beam(a, m, r, c); for (let i = 0; i < 5; i++) { const k = i / 5; beam(m.map((q, j) => q + u[j] * .3 * k), m.map((q, j) => q + u[j] * .3 * (k + .2)), r * 2.6 * (1 - k), c); } };
const bulb = (x, y, z, on, s = 1) => { put('cyl', x, y + .1 * s, z, .16 * s, .22 * s, .16 * s, C.steel, { m: 4 }); put('sph', x, y + .45 * s, z, .3 * s, .32 * s, .3 * s, on ? '#fff2a0' : '#e6ecef', on ? { m: 5 } : { gl: 1 }); if (on) { put('sph', x, y + .45 * s, z, .55 * s, .55 * s, .55 * s, '#ffe066', { m: 5, a: .28 }); put('sph', x, y + .45 * s, z, .95 * s, .95 * s, .95 * s, '#ffd43a', { m: 5, a: .14 }); } };
const isl = (x, z, r, c = '#7cc748', y = 0) => { put('cyl', x, y - .15, z, r * 1.12, .5, r * .95, C.sand, { gl: .05 }); put('cyl', x, y + .12, z, r, .3, r * .82, c, { gl: .05 }); };
const sl = (k, l, min, max, step, u, d) => ({ k, l, min, max, step, u, d }), op = (k, l, opts, d) => ({ k, l, opts, d });
const f1 = x => x >= 100 ? Math.round(x) : +x.toFixed(1);

const M = [];
// 1 てこ ------------------------------------------------
M.push({
  id: 'lever', en: 'LEVER KING', jp: '{巨大岩|きょだいいわ}を持ち上げろ', f: 'てこの{原理|げんり}', g: [6], cam: { x: 0, y: 1.4, w: 8.6, h: 4.8, yaw: .32, pitch: .2 }, env: 'grass',
  outs: ['岩が持ち上がる', '力がたりない', '高さがたりない'], win: 0, goal: '小さな力でクリア（ひつような力の1.15倍まで）',
  gen(L, r) { const M = 100 + Math.round(qf(L) * 60 + r() * 20) * 10, k = lerp(2, 7, qf(L)) + r() * 1.5, Len = rd(lerp(3, 5, qf(L)) + r() * .8, .1), a = Math.max(.3, rd(Len / (1 + k), .1)), n = M * a / (Len - a), F = Math.ceil(n / 5) * 5; return { M, need: Math.floor(100 * a / (Len - a) * .9), Fm: Math.max(40, F + 20), sol: { Len, a, F } }; },
  say: P => `${P.M}kgの岩を <b>${P.need}cm</b> より高く持ち上げよう。`,
  ctl: P => [sl('a', '{支点|してん}から岩まで', .3, 2.5, .1, 'm', 1.5), sl('Len', 'ぼうの長さ', 3, 6, .1, 'm', 3.4), sl('F', 'おす力', 5, P.Fm, 5, 'kgf', 20)],
  run(v, P) { const b = v.Len - v.a, need = P.M * v.a / b, h = 100 * v.a / b, o = v.F < need ? 1 : h < P.need ? 2 : 0; return { o, d: 2.6, star: v.F <= Math.max(need * 1.15, need + 5), h, need, b, bars: [['ひつような力', need, 'kgf'], ['きみの力', v.F, 'kgf'], ['岩が上がる高さ', o == 1 ? 0 : h, 'cm']], why: `{支点|してん}から手までは${f1(b)}m、岩までは${f1(v.a)}m。手のほうが${f1(b / v.a)}倍長いので、力は<b>${f1(b / v.a)}分の1</b>ですむ。そのかわり、岩が上がる高さも小さくなるよ。` }; },
  draw(P, v, t, S) {
    const Z = S || this.run(v, P), Lx = v.Len / 2, px = -Lx + v.a, k = v.a / Z.b, e = t < 0 ? 0 : Z.o == 1 ? .06 * Math.abs(Math.sin(t * 9)) * (t < 2) : ez(t / 1.6), hy = lerp(.5, -.5, e), ry = -hy * k, y0 = .8, th = Math.atan2(hy - ry, v.Len), R = .52 * Math.cbrt(P.M / 100), rb = y0 - .5 * k;
    put('box', -Lx, (rb - .1) / 2, 0, 1.1, Math.max(.05, rb - .1), 1.2, C.stone, { m: 6 }); put('wedge', px - .2, y0 / 2 - .05, 0, .4, y0 - .1, .7, C.red, { ry: PI }); put('wedge', px + .2, y0 / 2 - .05, 0, .4, y0 - .1, .7, C.red);
    grp((-Lx + Lx) / 2 + 0, y0 + (hy + ry) / 2 + .05, 0, 0, th, 1, () => { put('box', 0, 0, 0, v.Len * 1.01, .14, .5, C.wood, { m: 1 }); for (let i = 1; i < v.Len; i++) put('box', -Lx + i, .075, 0, .03, .02, .5, C.dwood); });
    const by = y0 + ry + .12 + R * .8; put('sph', -Lx, by, 0, R, R * .85, R, C.stone, { m: 6, gl: .1 }); put('sph', -Lx + R * .4, by + R * .3, .1, R * .6, R * .5, R * .7, '#b5aca0', { m: 6 }); label(-Lx + .2, by + R + .25, 0, P.M + 'kg', 'w');
    const ty = y0 - .5 * k + P.need / 100 + .12; beam([-Lx - R - .5, ty, .4], [-Lx + .3, ty, .4], .025, C.yel, { m: 5 }); label(-Lx - R - .5, ty + .28, .4, 'ここまで', 'y');
    hero(Lx + .15, 0, .75, -2.3, { al: 1.7 - e * .7, ar: 1.7 - e * .7, win: t > 2 && Z.o == 0 }); arrow([Lx, y0 + hy + 1.2, 0], [Lx, y0 + hy + .25, 0]); label(Lx, y0 + hy + 1.4, 0, v.F + 'kgf', 'r'); label(px, .3, .6, '支点', 'w');
    if (t > 1.7 && Z.o == 0) spark(-Lx, by + R, .4);
  }
});
// 2 磁力 ------------------------------------------------
M.push({
  id: 'magnet', en: 'MAGNET KING', jp: '{磁力|じりょく}マスター', f: '{磁力|じりょく}・{磁極|じきょく}', g: [3], cam: { x: 0, y: 0, w: 12.4, h: 8.5, yaw: 0, pitch: 1.05 }, env: 'top',
  outs: ['おくへそれる', 'ゴールに入る', '手前へそれる'], win: 1, goal: 'ゴールのまんなかを通る',
  gen(L, r) { for (; ;) { const n = L > 7 ? 3 : 2, X = n == 3 ? [-2.4, 0, 2.4] : [-1.6, 1.6], P = { mg: X.map((x, i) => [x, (i % 2 ? 1 : -1) * (r() < .75 ? 1 : -1) * rd(1.5 + r() * .6, .1)]), z0: rd((r() - .5) * 2, .1), gz: 0, gw: lerp(.75, .5, qf(L)) }; const v = { s: 1 + Math.floor(r() * 5) }; P.mg.forEach((_, i) => v['m' + i] = r() < .5 ? 0 : 1); const p = this.path(v, P), e = p[p.length - 1]; if (e[0] < 4.9 || Math.abs(e[1]) > 2.6) continue; P.gz = e[1]; P.sol = v; const d = this.path({ m0: 0, m1: 0, m2: 0, s: 1 }, P).pop(); if (Math.abs(d[1] - e[1]) < P.gw + .25) continue; return P; } },
  say: P => `すべる<b>N{極|きょく}</b>の磁石を、黄色いゴールへ入れよう。`,
  ctl: P => [...P.mg.map((_, i) => op('m' + i, `磁石${'ABC'[i]}の{極|きょく}`, ['N極', 'S極'], 0)), sl('s', '磁石の強さ', 1, 5, 1, '', 1)],
  path(v, P) { let x = -5, z = P.z0, a = 3, b = 0; const o = [[x, z]]; for (let i = 0; i < 900 && x < 5 && Math.abs(z) < 3.6; i++) { let fx = 0, fz = 0; P.mg.forEach((m, j) => { const dx = x - m[0], dz = z - m[1], r2 = dx * dx + dz * dz + .25, f = (v['m' + j] ? -1 : 1) * v.s * .62 / r2 / Math.sqrt(r2); fx += f * dx; fz += f * dz; }); a += fx * .0167; b += fz * .0167; x += a * .0167; z += b * .0167; o.push([x, z]); } return o; },
  run(v, P) { const p = this.path(v, P), e = p[p.length - 1], dz = e[1] - P.gz, o = e[0] >= 5 && Math.abs(dz) < P.gw ? 1 : dz < 0 ? 0 : 2; return { o, p, d: p.length / 60 + .4, star: Math.abs(dz) < P.gw * .5, bars: [['ゴールとのずれ', Math.abs(dz), 'm']], why: '<b>同じ極</b>（NとN）はしりぞけ合い、<b>ちがう極</b>（NとS）は引き合う。磁石に近いほど、力は強くはたらくよ。' }; },
  draw(P, v, t, S) {
    P.mg.forEach((m, i) => { const s = v['m' + i]; put('cyl', m[0], .45, m[1], .5, .8, .5, s ? C.blu : C.red, { gl: .8 }); put('cyl', m[0], .87, m[1], .5, .06, .5, C.steel, { m: 4 }); label(m[0], 1, m[1], 'ABC'[i] + '：' + (s ? 'S' : 'N'), s ? 'b' : 'r'); for (let k = 0; k < 3; k++) { const q = (NOW * .5 + k / 3) % 1, R = .6 + q * v.s * .32; put('ring', m[0], .1, m[1], R, R, .12, s ? '#5aa4ff' : '#ff8a78', { rx: PI / 2, m: 5, a: (1 - q) * .5 }); } });
    const w = P.gw; for (const k of [-1, 1]) put('box', 5.2, .5, P.gz + k * (w + .15), .3, 1, .25, C.yel); put('box', 5.2, 1.05, P.gz, .34, .16, w * 2 + .55, C.yel); put('box', 5.2, .05, P.gz, .8, .04, w * 2, '#fff27a', { m: 5 });
    const i = S ? Math.min(S.p.length - 1, Math.max(0, t * 60 | 0)) : 0, p = S ? S.p[i] : [-5, P.z0]; if (S) for (let k = 0; k < i; k += 9) put('sph', S.p[k][0], .08, S.p[k][1], .06, .04, .06, '#ffffff', { m: 5 });
    put('cyl', p[0], .22, p[1], .36, .32, .36, C.red, { gl: .9 }); put('cyl', p[0], .4, p[1], .22, .06, .22, '#ffffff'); label(p[0], .5, p[1], 'N', 'r'); if (!S) arrow([-4.5, .3, P.z0], [-3.5, .3, P.z0], C.org);
    if (S && S.o == 1 && t > S.d - .5) spark(5, .8, P.gz);
  }
});
// 3 摩擦 ------------------------------------------------
const SURF = [['氷', .1, '#c9efff', 8], ['砂', .55, '#ecca80', 2], ['草', .35, '#6fbd43', 2], ['アスファルト', .7, '#5b606c', 0]];
M.push({
  id: 'friction', en: 'FRICTION KING', jp: '{摩擦|まさつ}レース', f: '{摩擦力|まさつりょく}・{慣性|かんせい}', g: [1, 7], cam: { x: 0, y: .6, w: 17, h: 5, yaw: .18, pitch: .42 }, env: 'grass',
  outs: ['手前で止まる', 'ぴったり止まる', '行きすぎる'], win: 1, goal: 'わくのまんなかに止める',
  gen(L, r) { const n = 1 + Math.min(3, Math.floor(L / 4)), seg = []; let last = -1; for (let i = 0; i < n; i++) { let k; do k = Math.floor(r() * 4); while (k == last || (i == n - 1 && k == 0)); last = k; seg.push([k, i < n - 1 ? rd(2 + r() * 4, .5) : 99]); } const v = { v: Math.round(lerp(24, 48, qf(L)) + r() * 8), m: 200 }, P = { seg }; let x = this.stop(v, P); if (x > 38) { v.v = 26; x = this.stop(v, P); } P.x = rd(x, .1); const mu = SURF[this.at(x, P)][1]; P.w = Math.max(1.1, .8 * v.v / 12.96 / (mu * g0)); P.sol = v; return P; },
  at(x, P) { let a = 0; for (const s of P.seg) { a += s[1]; if (x < a) return s[0]; } return P.seg.at(-1)[0]; },
  stop(v, P) { return this.sim(v, P).at(-1); },
  sim(v, P) { let x = 0, s = v.v / 3.6; const o = [0]; for (; s > 0 && o.length < 900;) { for (let k = 0; k < 10; k++) { s -= SURF[this.at(x, P)][1] * g0 / 600; if (s <= 0) break; x += s / 600; } o.push(x); } return o; },
  say: P => `急ブレーキをかけて、黄色いわく（${f1(P.x)}m）に止まろう。`,
  ctl: P => [sl('v', 'スタートの速さ', 10, 70, 1, 'km/h', 15), sl('m', 'のせる荷物', 0, 500, 100, 'kg', 100)],
  run(v, P) { const p = this.sim(v, P), x = p.at(-1), o = x < P.x - P.w ? 0 : x > P.x + P.w ? 2 : 1; return { o, p, d: p.length / 60 + .5, star: Math.abs(x - P.x) < P.w * .5, bars: [['止まったところ', x, 'm'], ['ゴール', P.x, 'm']], why: `車は急に止まれない。動き続けようとする<b>{慣性|かんせい}</b>があるからだ。それを止めるのが{路面|ろめん}の<b>{摩擦力|まさつりょく}</b>。氷はすべりやすく、アスファルトはすべりにくい。荷物を重くしても、止まるきょりはほとんど変わらないよ（かんたんなモデル）。` }; },
  draw(P, v, t, S) {
    const k = .4, X = x => -7.4 + x * k; let a = 0; for (const s of P.seg) { const l = Math.min(s[1], 40 - a), q = SURF[s[0]]; put('box', X(a + l / 2), .03, 0, l * k, .16, 3, q[2], { m: q[3], gl: s[0] ? .05 : 1 }); label(X(a + Math.min(l, 8) / 2), .1 + P.seg.indexOf(s) % 2 * 1.3, -2, S ? '' : q[0], S ? 'm' : 'w'); a += l; }
    for (const e of [-1, 1]) put('box', X(P.x + e * P.w), .14, 0, .1, .08, 3, C.yel, { m: 5 }); put('box', X(P.x), .12, 0, P.w * 2 * k, .03, 3, C.yel, { a: .45 }); flag(X(P.x), .1, -1.6); for (let i = 0; i <= 40; i += 10) label(X(i), .1, 2.5, i + 'm', 'm');
    const i = S ? Math.min(S.p.length - 1, Math.max(0, t * 60 | 0)) : 0, x = S ? S.p[i] : 0, mv = S && i < S.p.length - 1; grp(X(x), .11, 0, 0, mv ? -.05 : 0, 1, () => { put('box', 0, .34, 0, 1.5, .3, .8, C.red, { gl: .9 }); put('box', -.3, .6, 0, .7, .32, .7, C.red, { gl: .9 }); put('box', -.28, .63, 0, .5, .24, .74, '#9be3ff', { gl: 1 }); for (const a of [-.48, .48]) for (const b of [-.4, .4]) { put('cyl', a, .2, b, .2, .16, .2, C.ink, { rx: PI / 2 }); put('cyl', a, .2, b * 1.16, .1, .06, .1, C.steel, { rx: PI / 2, m: 4 }); } for (let j = 0; j < v.m / 100; j++) put('box', -.55 + (j % 3) * .28, .9 + (j / 3 | 0) * .26, 0, .25, .25, .4, C.wood, { m: 1 }); }); label(X(x), 1.7, 0, S ? f1(x) + 'm' : v.v + 'km/h', 'r');
    if (mv) for (let j = 0; j < 8; j++) { const q = (NOW * 3 + j / 8) % 1; put('sph', X(x) - .8 - q * 1.2, .2 + q * .5, (j % 3 - 1) * .4, .1 + q * .2, .1 + q * .2, .1 + q * .2, '#ffffff', { a: .5 * (1 - q) }); } if (S && S.o == 1 && !mv) spark(X(x), 1.2, .5);
  }
});
// 4 光 ------------------------------------------------
M.push({
  id: 'light', en: 'LIGHT KING', jp: '光の{迷宮|めいきゅう}', f: '光の{直進|ちょくしん}・{反射|はんしゃ}', g: [3], cam: { x: 0, y: 0, w: 12.4, h: 8.8, yaw: 0, pitch: 1.12 }, env: 'top',
  outs: ['とびらに当たる', 'はずれる'], win: 0, goal: 'とびらのまんなかに当てる',
  gen(L, r) { const n = L < 5 ? 1 : L < 13 ? 2 : 3; for (; ;) { const q = [], sg = r() < .5 ? 1 : -1; for (let i = 0; i < n + 2; i++) q.push([-4.8 + 9.6 * i / (n + 1) + (i && i <= n ? (r() - .5) * 1.4 : 0), (i % 2 ? 1 : -1) * sg * (1 + r() * 1.8)]); const P = { q, n, sol: {} }; for (let i = 1; i <= n; i++) { const a = nrm(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]), b = nrm(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]); const N = nrm(b[0] - a[0], b[1] - a[1]); P.sol['a' + i] = (Math.round(Math.atan2(-N[0], -N[1]) * 180 / PI) % 180 + 180) % 180; } const R = this.run(P.sol, P), D = {}; for (let i = 1; i <= n; i++) D['a' + i] = 90; if (R.o == 0 && R.star && this.run(D, P).o == 1) return P; } },
  say: P => `かがみ${P.n}まいの角度を変えて、とびらに光を当てよう。`,
  ctl: P => Array.from({ length: P.n }, (_, i) => sl('a' + (i + 1), `かがみ${'ABC'[i]}の角度`, 0, 179, 1, '°', 90)),
  trace(v, P) { let p = P.q[0], d = nrm(P.q[1][0] - p[0], P.q[1][1] - p[1]); const o = [p]; let hit = 0, miss = 9, last = -1; const T = P.q[P.n + 1]; for (let k = 0; k < 7; k++) { let bt = 12, bi = -1; for (let i = 1; i <= P.n; i++) { if (i == last) continue; const a = v['a' + i] * PI / 180, u = [Math.cos(a), -Math.sin(a)], m = P.q[i], D = d[0] * u[1] - d[1] * u[0]; if (Math.abs(D) < 1e-4) continue; const w = [m[0] - p[0], m[1] - p[1]], t = (w[0] * u[1] - w[1] * u[0]) / D, s = (w[0] * d[1] - w[1] * d[0]) / D; if (t > .02 && Math.abs(s) < .75 && t < bt) { bt = t; bi = i; } } const w = [T[0] - p[0], T[1] - p[1]], tt = w[0] * d[0] + w[1] * d[1], ds = Math.abs(w[0] * d[1] - w[1] * d[0]); if (tt > 0 && tt < bt) { miss = Math.min(miss, ds); if (ds < .45) { o.push([p[0] + d[0] * tt, p[1] + d[1] * tt]); return { o, hit: 1, miss: ds }; } } const e = [p[0] + d[0] * bt, p[1] + d[1] * bt]; o.push(e); if (bi < 0) break; const a = v['a' + bi] * PI / 180, N = [Math.sin(a), Math.cos(a)], c = d[0] * N[0] + d[1] * N[1]; d = [d[0] - 2 * c * N[0], d[1] - 2 * c * N[1]]; p = e; last = bi; } return { o, hit, miss }; },
  run(v, P) { const R = this.trace(v, P); return { o: R.hit ? 0 : 1, p: R.o, d: 1.2 + R.o.length * .35, star: R.miss < .22, bars: [['とびらとのずれ', Math.min(R.miss, 5) * 10, 'cm']], why: '光はまっすぐ進み、かがみに当たるとはね返る。このとき<b>入ってきた角度と、出ていく角度は同じ</b>。だから、かがみを1°回すと、光の向きは2°変わるんだ。' }; },
  draw(P, v, t, S) {
    const y = .5, s = P.q[0], e = P.q[P.n + 1], A = (p, q, r, c, a = 1) => beam([p[0], y, p[1]], [q[0], y, q[1]], r, c, { m: 5, a }), ry = Math.atan2(-(P.q[1][1] - s[1]), P.q[1][0] - s[0]); put('cyl', s[0], .15, s[1], .5, .3, .5, C.ink); grp(s[0], y, s[1], ry, 0, 1, () => { put('cyl', -.1, 0, 0, .26, .9, .26, C.red, { rz: PI / 2, gl: .9 }); put('cyl', .38, 0, 0, .32, .16, .32, C.steel, { rz: PI / 2, m: 4 }); });
    const on = S && S.o == 0 && t > S.d - .8; put('box', e[0] + .2, .7, e[1], .5, 1.5, 1.5, C.stone, { m: 6 }); put('cyl', e[0] - .02, y, e[1], .45, .14, .45, on ? '#fff27a' : C.org, { rz: PI / 2, m: on ? 5 : 0 }); label(e[0], 1.6, e[1], 'とびら', 'y');
    for (let i = 1; i <= P.n; i++) { const m = P.q[i], a = v['a' + i] * PI / 180; put('cyl', m[0], .08, m[1], .62, .14, .62, C.dwood, { m: 1 }); put('box', m[0], y, m[1], 1.5, .8, .09, '#dff6ff', { ry: a, m: 4 }); put('box', m[0], .98, m[1], 1.56, .1, .16, C.blu, { ry: a }); label(m[0], 1.3, m[1] + .1, 'ABC'[i - 1] + ' ' + v['a' + i] + '°', 'b'); }
    if (S) { let r = t * 14; for (let i = 1; i < S.p.length && r > 0; i++) { const a = S.p[i - 1], b = S.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(1, r / l), q = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; A(a, q, .05, '#fffbe0'); A(a, q, .14, '#ffe14a', .4); r -= l; } if (on) spark(e[0] - .3, 1, e[1]); }
    else { A(s, P.q[1], .04, '#ffe14a'); for (let i = 1; i <= P.n; i++) { const p = P.q[i], q = P.q[i - 1], d = nrm(p[0] - q[0], p[1] - q[1]), a = v['a' + i] * PI / 180, N = [Math.sin(a), Math.cos(a)], c = d[0] * N[0] + d[1] * N[1], u = [d[0] - 2 * c * N[0], d[1] - 2 * c * N[1]]; for (let k = 1; k < 5; k++) A([p[0] + u[0] * k * .38, p[1] + u[1] * k * .38], [p[0] + u[0] * (k * .38 + .2), p[1] + u[1] * (k * .38 + .2)], .05, C.org); } }
  }
});
function nrm(x, y) { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
// 5 電気 ------------------------------------------------
const MAT = [['ゴム', 0], ['アルミ', 1], ['木', 0], ['鉄くぎ', 1], ['ガラス', 0], ['10円玉', 1]];
M.push({
  id: 'electric', en: 'ELECTRIC KING', jp: '{停電|ていでん}した町を{救|すく}え', f: '電気{回路|かいろ}・{直列|ちょくれつ}・{並列|へいれつ}', g: [3, 4], cam: { x: 0, y: 1.7, w: 10.6, h: 6, yaw: .1, pitch: .36 }, env: 'town',
  outs: ['ちょうどよく光る', '暗い・つかない', '明るすぎて切れる'], win: 0, goal: 'いちばん少ない電池でクリア',
  B: (v, P) => { const V = v.bc ? 1 : v.n, I = v.hc ? V : V / P.h; return I * I * 100; },
  gen(L, r) { for (; ;) { const P = { h: 2 + Math.floor(r() * 2 + qf(L) * 1.2), mt: [0, 1, 2].map(() => 0) }; const c = [1, 3, 5][Math.floor(r() * 3)], z = [0, 2, 4].sort(() => r() - .5).slice(0, 2); P.mt = [...z, c].sort(() => r() - .5); const v = { mt: P.mt.indexOf(c), n: 1 + Math.floor(r() * 4), bc: r() < .4 ? 1 : 0, hc: r() < .5 ? 1 : 0 }; const b = this.B(v, P); if (b < 20 || (L > 1 && b == 100 && r() < .7)) continue; P.lo = Math.round(b * .85); P.hi = Math.round(b * 1.2); let m = 9; for (let n = 1; n <= 4; n++) for (const bc of [0, 1]) for (const hc of [0, 1]) { const q = this.B({ n, bc, hc }, P); if (q >= P.lo && q <= P.hi && n < m) { m = n; Object.assign(v, { n, bc, hc }); } } P.min = m; P.sol = v; const D = { mt: 0, n: 1, bc: 0, hc: 0 }; if (this.run(D, P).o == 0) continue; return P; } },
  say: P => `家${P.h}けんの明るさを <b>${P.lo}〜${P.hi}</b> にしよう。すきまには、電気を通す物を入れてね。`,
  ctl: P => [sl('n', '電池の数', 1, 4, 1, 'こ', 1), op('bc', '電池のつなぎ方', ['直列', '並列'], 0), op('hc', '電球のつなぎ方', ['直列', '並列'], 0), op('mt', 'すきまに入れる物', P.mt.map(i => MAT[i][0]), 0)],
  run(v, P) { const ok = MAT[P.mt[v.mt]][1], b = ok ? this.B(v, P) : 0, o = b < P.lo ? 1 : b > P.hi ? 2 : 0; return { o, b, ok, d: 2.4, star: v.n <= P.min, bars: [['きみの明るさ', b, ''], ['いちばん暗くてOK', P.lo, ''], ['いちばん明るくてOK', P.hi, '']], why: ok ? `電池を<b>直列</b>にふやすと、電気を流すはたらきが強くなって明るくなる。<b>並列</b>だと明るさは同じで、長もちする。電球は<b>直列</b>だと暗く、<b>並列</b>だと1この時と同じ明るさだよ。（電池1こ・電球1こを100とした、かんたんなモデル）` : `<b>${MAT[P.mt[v.mt]][0]}</b>は電気を通さないので、回路がとぎれて電流が流れない。鉄・銅・アルミニウムなどの<b>金ぞく</b>をえらぼう。` }; },
  draw(P, v, t, S) {
    const go = S && t > .7, br = go ? S.b : 0, burn = go && S.o == 2 && t > 1.3, on = br > 0 && !burn, lit = clamp(br / 100, .15, 1), y = .16, W = (a, b) => beam(a, b, .055, go && S.ok ? '#ffd23a' : C.red, { m: go && S.ok ? 5 : 0 });
    put('box', 0, .03, 1.7, 9.6, .1, 4.4, '#8a929b', { gl: .1 });
    for (let i = 0; i < P.h; i++) { const x = (i - (P.h - 1) / 2) * 2.35, c = ['#f08a5d', '#6fb7d9', '#f3c14b', '#9fcf74'][i]; put('box', x, .8, -1.2, 1.7, 1.6, 1.4, c); put('wedge', x + .5, 1.95, -1.2, 1, .75, 1.7, C.red); put('wedge', x - .5, 1.95, -1.2, 1, .75, 1.7, C.red, { ry: PI }); const wc = on ? G.mix('#5a4a30', '#fff0a0', lit) : '#39415f'; for (const k of [-.42, .42]) put('box', x + k, .95, -.48, .5, .55, .06, wc, { m: on ? 5 : 0, gl: 1 }); put('box', x, .35, -.48, .4, .7, .08, C.dwood, { m: 1 }); if (on) put('sph', x, 1, -.3, 1.3 * lit + .3, 1 * lit + .3, .5, '#ffd43a', { m: 5, a: .22 * lit }); bulb(x, .1, .35, on, .9); if (on) label(x, 1.2, .5, String(Math.round(br)), 'y'); if (burn) for (let k = 0; k < 4; k++) { const q = (NOW * .6 + k / 4) % 1; put('sph', x, 1 + q * 1.6, .4, .15 + q * .3, .15 + q * .3, .15 + q * .3, '#555', { a: .5 * (1 - q) }); } }
    const X = (P.h - 1) / 2 * 2.35 + .7; if (v.hc) { W([-X, y, .75], [X, y, .75]); W([-X, y, 1.15], [X, y, 1.15]); for (let i = 0; i < P.h; i++) { const x = (i - (P.h - 1) / 2) * 2.35; W([x - .12, y, .4], [x - .12, y, .75]); W([x + .12, y, .4], [x + .12, y, 1.15]); } W([X, y, .75], [X, y, 3.1]); W([-X, y, 1.15], [-X, y, 3.1]); } else { W([-X, y, .4], [X, y, .4]); W([X, y, .4], [X, y, 3.1]); W([-X, y, .4], [-X, y, 3.1]); }
    const bt = (x, z) => { put('cyl', x, .36, z, .25, .72, .25, C.ink, { rz: PI / 2, gl: .8 }); put('cyl', x + .22, .36, z, .255, .3, .255, C.yel, { rz: PI / 2, gl: .8 }); put('cyl', x + .42, .36, z, .09, .12, .09, C.steel, { rz: PI / 2, m: 4 }); }; const x0 = -1; if (v.bc) for (let i = 0; i < v.n; i++) { bt(x0, 3.1 - i * .58); W([x0 - .8, y, 3.1 - i * .58], [x0 + .7, y, 3.1 - i * .58]); } else for (let i = 0; i < v.n; i++) bt(x0 + (i - (v.n - 1) / 2) * .8, 3.1); if (v.bc && v.n > 1) for (const k of [-.8, .7]) W([x0 + k, y, 3.1], [x0 + k, y, 3.1 - (v.n - 1) * .58]);
    W([-X, y, 3.1], [x0 - .3, y, 3.1]); W([x0, y, 3.1], [1.6, y, 3.1]); W([2.5, y, 3.1], [Math.max(X, 2.5), y, 3.1]); const m = P.mt[v.mt], mc = ['#30343d', '#dfe6ec', C.wood, '#8c96a3', '#bff0ff', '#b8683a'][m]; put(m == 5 ? 'cyl' : 'box', 2.05, .3, 3.1, m == 5 ? .4 : .95, m == 5 ? .12 : .26, m == 5 ? .4 : .3, mc, { m: m == 1 || m == 3 || m == 5 ? 4 : m == 2 ? 1 : 0, a: m == 4 ? .6 : 1 }); label(2.05, .85, 3.1, MAT[m][0], 'w'); if (go && !S.ok) label(2.05, 1.5, 3.1, '×電気が止まった', 'r');
    hero(4, .08, 2.2, -.5, { win: on && S.o == 0, ar: on && S.o == 0 ? 2.7 : .3 });
  }
});
// 6 浮力 ------------------------------------------------
const HULL = [['木', 600, C.wood, 1], ['アルミ', 2700, '#d5dde5', 4], ['鉄', 7800, '#7c8796', 4]];
M.push({
  id: 'float', en: 'FLOAT KING', jp: '{沈|しず}まない船を作れ', f: '{浮力|ふりょく}・重さ・{体積|たいせき}', g: [1, 2, 7], cam: { x: 0, y: .6, w: 9, h: 5.6, yaw: .55, pitch: .3 }, env: 'sea',
  outs: ['ういて運べる', 'しずむ', 'ひっくり返る'], win: 0, goal: '船のざいりょうを少なくする',
  calc(v, P) { const L = 5, A = L * v.W + 2 * (L + v.W) * v.D, m = A * .05 * HULL[v.m][1] / 1000, T = m + P.load, d = T / (L * v.W), KG = (m * v.D * .38 + P.load * .6) / T, GM = d / 2 + v.W * v.W / (12 * d) - KG; return { m, T, d, GM, cap: L * v.W * v.D }; },
  gen(L, r) { for (; ;) { const v = { W: rd(1.6 + r() * 2.2, .1), D: rd(.7 + r() * 1.1, .1), m: L < 4 ? pick([0, 1], r) : Math.floor(r() * 3) }, P = { load: 1 }; const k = this.calc(v, P); P.load = rd((k.cap - k.m) * lerp(.72, .92, qf(L)), .5); if (P.load < 1.5) continue; const c = this.calc(v, P); if (c.d > v.D || c.GM < .15) continue; P.sol = v; P.ref = c.m; if (this.run({ W: 1.2, D: .6, m: 2 }, P).o == 0) continue; return P; } },
  say: P => `荷物 <b>${P.load}トン</b> をのせてもしずまない船を作ろう。船の長さは5m。`,
  ctl: P => [sl('W', '船のはば', 1, 4, .1, 'm', 1.2), sl('D', '船の深さ', .5, 2, .1, 'm', .6), op('m', 'ざいりょう', HULL.map(h => h[0]), 2)],
  run(v, P) { const c = this.calc(v, P), o = c.d > v.D ? 1 : c.GM < 0 ? 2 : 0; return { o, c, d: 3, star: c.m <= P.ref * 1.1, bars: [['船＋荷物の重さ', c.T, 'トン'], ['おしのけられる水', c.cap, 'トン'], ['船だけの重さ', c.m, 'トン']], why: o == 2 ? 'おしのけた水の重さは足りているけれど、船が<b>細くて重心が高い</b>ので、ぐらっとたおれた。はばを広くすると安定するよ。' : '船は、<b>おしのけた水の重さと同じ大きさ</b>の力で水からおし上げられる（{浮力|ふりょく}）。鉄でも、大きな入れ物の形にすれば、たくさんの水をおしのけるのでうくんだ。' }; },
  draw(P, v, t, S) {
    const c = S ? S.c : this.calc(v, P), e = t < 0 ? 0 : ez(t / 1.5), o = S ? S.o : 0; let base = lerp(.5, -Math.min(c.d, v.D * 1.05), e), roll = Math.sin(NOW * 1.6) * .03; if (o == 1 && t > 1.4) { base -= (t - 1.4) * 1.1; } if (o == 2 && t > 1.2) roll = -ez((t - 1.2) / 1.2) * 1.9;
    const h = HULL[v.m], q = { m: h[3] }; grp(0, base + (o == 2 ? v.D * .4 : 0), 0, 0, 0, 1, () => grp(0, 0, 0, PI / 2, roll, 1, () => { const W = v.W, D = v.D; put('box', 0, .04, 0, W, .1, 5, h[2], q); for (const k of [-1, 1]) { put('box', k * W / 2, D / 2, 0, .1, D, 5, h[2], q); put('box', 0, D / 2, k * 2.5, W, D, .1, h[2], q); put('box', k * W / 2, D, 0, .16, .1, 5.1, C.red); } put('box', 0, D, 2.5, W + .1, .1, .16, C.red); put('box', 0, D, -2.5, W + .1, .1, .16, C.red); const fl = o == 1 && t > 1.4 ? .1 : Math.max(.1, Math.min(D * .9, .05 - base)); put('box', 0, fl / 2, 0, W - .08, fl, 4.9, G.mix(h[2], '#2a2f45', .35)); const n = Math.min(12, Math.ceil(P.load / 1.5)), cl = [C.red, C.yel, C.blu, C.grn]; for (let i = 0; i < n; i++) { const nx = W > 2.2 ? 2 : 1, a = i % nx, b = (i / nx | 0) % 4, u = i / nx / 4 | 0; put('box', nx == 1 ? 0 : (a - .5) * .95, fl + .3 + u * .62, -1.7 + b * 1.12, .86, .58, 1, cl[i % 4]); } }));
    put('cyl', -3.6, .2, -2.6, .5, 1.4, .5, C.red); put('cone', -3.6, 1.3, -2.6, .5, .9, .5, C.wht); isl(4.6, -3.4, 1.6); hero(4.2, .28, -2.9, -.5, { win: S && t > 2 && o == 0, ar: S && t > 2 && o == 0 ? 2.7 : .3 }); label(0, base + v.D + 1.3, 0, '荷物 ' + P.load + 'トン', 'w');
    if (o == 1 && t > 1.5) for (let k = 0; k < 9; k++) { const u = (NOW * .8 + k / 9) % 1; put('sph', Math.sin(k * 4) * 1.6, u * .5, Math.cos(k * 7), .18 * (1 - u) + .03, .18 * (1 - u), .18 * (1 - u), '#ffffff', { a: .7 }); } if (o == 0 && t > 1.8) spark(0, 2.4, 0);
  }
});
// 7 風 ------------------------------------------------
M.push({
  id: 'wind', en: 'WIND KING', jp: '風を{操|あやつ}る{冒険|ぼうけん}', f: '風の力・エネルギー', g: [2, 3], cam: { x: 0, y: .8, w: 13.5, h: 7.5, yaw: 0, pitch: .85 }, env: 'sea',
  outs: ['時間内にゴール', 'おそい・進まない', '風でたおれる'], win: 0, goal: 'せいげん時間の9わりより速い',
  calc(v, P) { const w = P.w * PI / 180, p = v.p * PI / 180, W = [Math.cos(w), Math.sin(w)], n = [-Math.sin(p), Math.cos(p)], c = W[0] * n[0] + W[1] * n[1], F = .62 * v.A * P.V * P.V * c * Math.abs(c), fx = F * n[0], fy = F * n[1]; return { fx, fy, sp: fx > 0 ? Math.sqrt(fx / 42) : 0, over: Math.abs(fy) > 820 }; },
  gen(L, r) { for (; ;) { const P = { w: 5 * Math.round((r() * 30 + qf(L) * 75) / 5) * (r() < .5 ? -1 : 1), V: Math.round(5 + r() * 5 + qf(L) * 3) }; let b = null, bs = 0; for (let A = 2; A <= 20; A++) for (let p = 0; p < 180; p += 5) { const c = this.calc({ A, p }, P); if (!c.over && c.sp > bs) { bs = c.sp; b = { p, A }; } } P.dist = 100; P.T = Math.ceil(100 / bs * lerp(1.35, 1.12, qf(L))); P.sol = b; if (this.run({ p: 0, A: 6 }, P).o == 0) continue; return P; } },
  say: P => `風の力だけで100m先の島へ。<b>${P.T}秒</b>より速くつこう。風は{秒速|びょうそく}${P.V}m。`,
  ctl: P => [sl('p', 'ほの向き', 0, 175, 5, '°', 0), sl('A', 'ほの大きさ', 2, 20, 1, 'm²', 6)],
  run(v, P) { const c = this.calc(v, P), T = c.sp ? 100 / c.sp : 999, o = c.over ? 2 : T <= P.T ? 0 : 1; return { o, c, T, d: 3.4, star: T <= P.T * .9 || (v.p == P.sol.p && v.A == P.sol.A), bars: [['きみの時間', Math.min(T, 300), '秒'], ['せいげん時間', P.T, '秒']], why: o == 2 ? 'ほが大きすぎたり、横向きの力が強すぎたりすると、船はたおれてしまう。風が強い日は、ほを小さくするんだ。' : '風が<b>ほをまっすぐおす</b>ほど、力は大きい。でも船を進めるのは、<b>前向きの力</b>だけ。横風の時は、ほをななめにして、風の力を前向きに変えよう。' }; },
  draw(P, v, t, S) {
    const c = S ? S.c : this.calc(v, P), o = S ? S.o : 1, pr = S ? o == 0 ? ez(t / 3) : o == 1 ? ez(t / 3.2) * clamp(P.T / S.T, 0, .82) : ez(t / 3) * .4 : 0, x = lerp(-4.6, 4.2, pr), tip = S && o == 2 ? ez((t - .9) / .8) * 1.35 : clamp(c.fy / 820, -1, 1) * .14, p = v.p * PI / 180, s = .75 + Math.sqrt(v.A) * .3;
    isl(6.2, 0, 1.5); tree(6.7, -.4, .8, undefined, .25); flag(5.6, .27, .2); isl(-6.6, .3, 1.1); for (let i = 1; i < 5; i++) put('sph', -4.6 + i * 1.76, .02, 1.8, .13, .13, .13, i % 2 ? C.red : C.wht);
    grp(x, Math.sin(NOW * 2) * .04, 0, 0, 0, 1, () => { grp(0, 0, 0, PI / 2, tip, 1, () => { put('sph', 0, .12, 0, .42, .34, 1.05, C.red, { gl: .8 }); put('box', 0, .34, -.1, .62, .08, 1.3, C.wood, { m: 1 }); }); const m = [Math.sin(tip) * 0, 0]; const ly = Math.cos(tip), lz = Math.sin(tip); beam([0, .3, 0], [0, .3 + 2.5 * ly, 2.5 * lz], .05, C.dwood); grp(0, .3 + 1.35 * ly, 1.35 * lz, 0, 0, 1, () => { put('box', 0, 0, 0, s, 1.7 * ly + .1, .06, C.wht, { ry: p, rx: 0, gl: .1 }); put('box', 0, -.1, 0, s * 1.01, .3 * ly, .08, C.blu, { ry: p }); }); if (tip < .8) hero(-.65, .3, 0, 1.2, { s: .6, win: S && o == 0 && t > 2.8 }); });
    const w = P.w * PI / 180, d = [Math.cos(w), -Math.sin(w)]; for (let i = 0; i < 16; i++) { const q = ((NOW * P.V * .05 + i * .618) % 1) * 12 - 6, k = (i * 2.4 % 8) - 4, a = [d[0] * q - d[1] * k, .9 + (i % 3) * .4, d[1] * q + d[0] * k]; beam(a, [a[0] + d[0] * .9, a[1], a[2] + d[1] * .9], .025, '#ffffff', { m: 5, a: .7 }); } arrow([-3.9 - d[0], 1.2, -2.7 - d[1]], [-3.9 + d[0], 1.2, -2.7 + d[1]], C.yel, .1); label(-3.9, 1.9, -2.7, '風 ' + P.V + 'm/s', 'y'); if (!S) { if (c.fx > 5) arrow([x + .9, .7, 0], [x + 1 + clamp(c.fx / 400, .4, 2.4), .7, 0], C.red); label(x + 1.6, 1.2, .1, c.fx > 5 ? '前向きの力' : '前に進まない', 'r'); }
    if (S && o == 0 && t > 3) spark(4.4, 2, 0);
  }
});
// 8 滑車 ------------------------------------------------
M.push({
  id: 'crane', en: 'CRANE KING', jp: '{巨大|きょだい}クレーン', f: '{滑車|かっしゃ}・力の{伝達|でんたつ}', g: [7], cam: { x: .2, y: 3, w: 8, h: 7, yaw: .28, pitch: .1 }, env: 'grass',
  outs: ['ぴったり持ち上がる', '力がたりない', '高さがずれる'], win: 0, goal: 'ひつような力ぎりぎりで引く',
  gen(L, r) { const n = Math.min(3, Math.floor(r() * 2 + qf(L) * 3)), m = rd(lerp(40, 400, qf(L)) + r() * 60, 10), k = n ? 2 * n : 1, h = rd(1.5 + r() * 2.5, .5), F = Math.ceil(m / k / 5) * 5; return { M: m, h, Fm: Math.max(50, Math.min(F + 20, 150)), sol: { n, F, l: h * k } }; },
  say: P => `${P.M}kgの荷物を、${P.h}mの高さの台まで持ち上げよう。`,
  ctl: P => [op('n', '{動滑車|どうかっしゃ}の数', ['0', '1', '2', '3'], 0), sl('F', '引く力', 5, P.Fm, 5, 'kgf', 20), sl('l', 'ロープを引く長さ', .5, 26, .5, 'm', 1)],
  run(v, P) { const k = v.n ? 2 * v.n : 1, need = P.M / k, h = v.l / k, o = v.F < need ? 1 : Math.abs(h - P.h) > .26 ? 2 : 0; return { o, h, k, need, d: 3, star: v.F < need + 6, bars: [['ひつような力', need, 'kgf'], ['きみの力', v.F, 'kgf'], ['ロープを引く長さ', v.l, 'm'], ['荷物が上がる高さ', o == 1 ? 0 : h, 'm']], why: `ロープ${k}本で荷物をささえるので、力は<b>${k == 1 ? 'そのまま' : k + '分の1'}</b>。でもロープは、上げたい高さの<b>${k}倍</b>引かないといけない。力で得をすると、長さで損をするんだ。` }; },
  draw(P, v, t, S) {
    const k = v.n ? 2 * v.n : 1, top = 6, e = S && S.o != 1 ? ez(t / 2.3) : S ? .02 * Math.abs(Math.sin(t * 12)) * (t < 2) : 0, y = e * Math.min(4.2, S ? S.h : 0), s = .7 + Math.min(.5, P.M / 700), hy = y + s + .55;
    for (const x of [-2.3, 2.6]) for (const z of [-.6, .6]) put('box', x, top / 2, z, .22, top, .22, C.yel); put('box', .15, top + .1, 0, 5.4, .35, 1.6, C.yel); for (let i = 0; i < 5; i++) for (const x of [-2.3, 2.6]) beam([x, i * 1.2, i % 2 ? .6 : -.6], [x, i * 1.2 + 1.2, i % 2 ? -.6 : .6], .05, C.org);
    put('box', -1.55, P.h / 2, -1.9, 2, P.h, 1.6, C.wood, { m: 1 }); beam([-2.3, P.h, .75], [.9, P.h, .75], .03, C.yel, { m: 5 }); label(1.35, P.h, .75, P.h + 'm', 'y');
    put('box', -.6, y + s / 2, 0, s * 1.25, s, s, C.dwood, { m: 1 }); put('box', -.6, y + s / 2, 0, s * 1.28, .1, s * 1.03, C.steel, { m: 4 }); label(-.6, y + s / 2, s / 2, P.M + 'kg', 'w');
    const wh = (x, y, z, sp) => { put('cyl', x, y, z, .3, .16, .3, C.red, { rx: PI / 2, gl: .8 }); put('cyl', x, y, z, .1, .2, .1, C.steel, { rx: PI / 2, m: 4 }); put('box', x, y, z + .09, .42, .06, .02, C.wht, { rz: sp }); }, rp = (a, b) => beam(a, b, .035, '#f5ead2'), sp = -y * k * 3, n = Math.max(1, v.n);
    beam([-.6, y + s, 0], [-.6, hy, 0], .05, C.steel, { m: 4 }); for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * .26; wh(-.6 + (v.n ? 0 : .3), top - .3, z, sp); if (v.n) { wh(-.6, hy + .1, z, sp * .7); rp([-.9, hy + .1, z], [-.9, top - .3, z]); rp([-.3, hy + .1, z], [-.3, top - .3, z]); } else rp([-.6, hy, 0], [-.6, top - .3, 0]); } wh(1.9, top - .3, 0, sp); rp([v.n ? -.5 : -.3, top, 0], [1.9, top, 0]); const p = S && S.o != 1 ? Math.sin(t * 9) * .15 * (t < 2.3) : 0; rp([2.2, top - .3, 0], [2.45, 1.35 + p, .95]);
    hero(2.75, 0, 1.05, -.9, { al: 1.3 + p * 2, ar: 1.5 + p * 2, win: S && t > 2.4 && S.o == 0 }); arrow([3.3, 2.5, 1], [3.3, 1.5, 1]); label(3.4, 2.75, 1, v.F + 'kgf', 'r'); if (S && S.o == 0 && t > 2.4) spark(-.6, y + s + .3, .7);
  }
});
// 9 バネ ------------------------------------------------
M.push({
  id: 'spring', en: 'SPRING KING', jp: '{超|ちょう}ジャンプ', f: '{弾性|だんせい}・エネルギー', g: [7], cam: { x: 0, y: 2.2, w: 13, h: 7.5, yaw: .12, pitch: .16 }, env: 'sea',
  outs: ['手前に落ちる', '島に着地', '飛びこえる'], win: 1, goal: 'できるだけ小さいエネルギーでとどく',
  R: v => { const V2 = v.k * v.x * v.x / 40, a = v.a * PI / 180; return { V: Math.sqrt(V2), a, R: V2 * Math.sin(2 * a) / g0, E: v.k * v.x * v.x / 2 }; },
  hitW(v, P) { if (!P.wall) return false; const r = this.R(v), x = P.D / 2, y = x * Math.tan(r.a) - g0 * x * x / (2 * r.V ** 2 * Math.cos(r.a) ** 2); return r.R > x && y < P.wall; },
  gen(L, r) { for (; ;) { const P = { D: rd(lerp(4, 15, qf(L)) + r() * 3, .5), w: lerp(1, .7, qf(L)), wall: L > 6 && r() < .6 ? rd(1 + r() * lerp(1, 3.5, qf(L)), .5) : 0 }; let b = null, be = 1e9; for (let a = 30; a <= 75; a += 5) for (let x = .2; x < 1.01; x += .05) for (let k = 1000; k <= 8000; k += 500) { const v = { a, x: rd(x, .05), k }, q = this.R(v); if (Math.abs(q.R - P.D) < P.w * .8 && !this.hitW(v, P) && q.E < be) { be = q.E; b = v; } } if (!b || this.run({ k: 2000, x: .4, a: 45 }, P).o == 1) continue; P.sol = b; P.E = be; return P; } },
  say: P => `バネの力で、${P.D}m先の島へジャンプ！${P.wall ? `とちゅうに高さ${P.wall}mの岩があるよ。` : ''}`,
  ctl: P => [sl('k', 'バネのかたさ', 1000, 8000, 500, 'N/m', 2000), sl('x', 'ちぢめる長さ', .2, 1, .05, 'm', .4), sl('a', '飛び出す角度', 30, 75, 5, '°', 45)],
  run(v, P) { const q = this.R(v), W = this.hitW(v, P), o = W || q.R < P.D - P.w ? 0 : q.R > P.D + P.w ? 2 : 1, T = 2 * q.V * Math.sin(q.a) / g0; return { o, q, W, T, d: .7 + T + .7, star: q.E <= P.E * 1.12, bars: [['飛んだきょり', W ? P.D / 2 : q.R, 'm'], ['島まで', P.D, 'm'], ['バネにためたエネルギー', q.E, 'J']], why: W ? 'とちゅうの岩にぶつかった！角度を大きくすると、もっと高く飛べるよ。' : 'バネは、ちぢめるとエネルギーをためる。ちぢめる長さを<b>2倍</b>にすると、エネルギーは<b>4倍</b>！同じ速さなら、45°くらいで飛ぶといちばん遠くへ行ける。' }; },
  draw(P, v, t, S) {
    const s = 9 / P.D, x0 = -4.8, X = x => x0 + x * s, z = S || this.run(v, P), u = t < 0 ? 0 : t, cp = t < 0 || t < .7 ? v.x * (t < 0 ? 1 : ez(t / .5)) : 0, a = v.a * PI / 180, y0 = .55; isl(x0 - .3, 0, 1.2); isl(X(P.D), 0, Math.max(.7, P.w * s)); flag(X(P.D) + .2, .27, -.3); if (P.wall) { put('cyl', X(P.D / 2), P.wall * s / 2 - .3, 0, .4, P.wall * s + .6, .6, C.stone, { m: 6 }); label(X(P.D / 2), P.wall * s + .3, .3, P.wall + 'm', 'w'); }
    const len = 1.35 - cp * .75, dr = [Math.cos(a), Math.sin(a)], sr = .17 + v.k / 60000; put('box', x0 - .1, .35, 0, .9, .16, .9, C.dark, { m: 4, rz: a - PI / 2 }); for (let i = 0; i < 7; i++) { const q = .1 + i / 6 * (len - .15); put('ring', x0 + dr[0] * q, .3 + dr[1] * q, 0, sr * 1.7, sr * 1.7, .3 + v.k / 14000, C.red, { rx: PI / 2, rz: a - PI / 2, gl: .8 }); } put('cyl', x0 + dr[0] * len, .3 + dr[1] * len, 0, .42, .1, .42, C.yel, { rz: a - PI / 2 });
    let hx = x0 + dr[0] * (len + .05), hy = .3 + dr[1] * (len + .05), f = 0; if (S && t > .7) { f = Math.min(t - .7, S.T * (S.W ? .5 : 1)); const bx = x0 + dr[0] * 1.4, by = .3 + dr[1] * 1.4, w = f / S.T; hx = bx + (X(z.q.V * Math.cos(a) * f) - x0) - (bx - x0) * w; hy = lerp(by, y0 - .25, w) + (z.q.V * Math.sin(a) * f - g0 * f * f / 2) * s; if (S.W && t > .7 + S.T / 2) hy = Math.max(-1.5, hy - ((t - .7 - S.T / 2) * 5) ** 2 / 4); else if (S.o != 1 && w >= 1) hy = -1.4; }
    for (let i = 1; i < 16; i++) if (S) { const q = S.T * i / 16; if (q < f) put('sph', X(z.q.V * Math.cos(a) * q), y0 + (z.q.V * Math.sin(a) * q - g0 * q * q / 2) * s, 0, .06, .06, .06, '#ffffff', { m: 5 }); } else if (i < 6) put('sph', x0 + dr[0] * (1.6 + i * .28), .3 + dr[1] * (1.6 + i * .28), 0, .06, .06, .06, C.org, { m: 5 });
    hero(hx, hy, 0, .8, { s: .8, al: f ? 2.5 : .5, ar: f ? 2.5 : .5, win: S && S.o == 1 }); label((x0 + X(P.D)) / 2, -.1, 1.6, P.D + 'm', 'w'); if (S && S.o == 1 && f >= S.T) spark(hx, hy + 1, .3);
  }
});
// 10 振り子 ------------------------------------------------
M.push({
  id: 'pendulum', en: 'PENDULUM KING', jp: '{振|ふ}り{子|こ}アドベンチャー', f: '振り子の{周期|しゅうき}', g: [5], cam: { x: 0, y: 3.6, w: 9.5, h: 7.6, yaw: .1, pitch: .06 }, env: 'grass',
  outs: ['早すぎる', 'ぴったり', 'おそすぎる'], win: 1, goal: 'ずれを0.05秒より小さくする',
  T: v => { const q = v.a * PI / 180; return 2 * PI * Math.sqrt(v.l / g0) * (1 + q * q / 16); },
  gen(L, r) { const v = { l: rd(1.5 + r() * lerp(4, 10, qf(L)), .1), m: 40, a: 20 }; if (Math.abs(v.l - 3) < .6) v.l += 1.2; v.l = rd(v.l, .1); return { t: rd(this.T(v) / 2, .01), w: lerp(.09, .06, qf(L)), sol: v }; },
  say: P => `光のとびらは <b>${P.t.toFixed(2)}秒後</b> に開く。その時ちょうど、向こうの{岸|きし}につこう。`,
  ctl: P => [sl('l', '振り子の長さ', 1, 12, .1, 'm', 3), sl('m', 'おもりの重さ', 20, 80, 10, 'kg', 40), sl('a', '振れはば', 10, 30, 5, '°', 20)],
  run(v, P) { const t = this.T(v) / 2, e = t - P.t, o = e < -P.w ? 0 : e > P.w ? 2 : 1; return { o, t, d: t + 1, star: Math.abs(e) < .05, bars: [['向こう岸につく時間', t, '秒'], ['とびらが開く時間', P.t, '秒']], why: '振り子が1往復する時間は、<b>振り子の長さ</b>だけで決まる（振れはばが小さい時）。おもりの重さや振れはばを変えても、ほとんど変わらない。長いほど、ゆっくりゆれるよ。' }; },
  draw(P, v, t, S) {
    const s = .47, top = 6.6, l = v.l * s + .2, A = v.a * PI / 180, T = this.T(v), f = S ? clamp(t, 0, T / 2) : 0, q = -A * Math.cos(2 * PI * f / T), x = Math.sin(q) * l, y = top - Math.cos(q) * l, w = Math.sin(A) * l, yb = top - Math.cos(A) * l;
    put('box', 0, -.1, 0, 60, .5, 3, C.wat, { m: 3 }); for (const k of [-1, 1]) { put('box', k * (w + 2.2), (yb - .1) / 2 - .4, -.2, 3, Math.max(.3, yb + .7), 2.6, C.stone, { m: 6 }); put('box', k * (w + 2.2), yb - .02, -.2, 3.1, .22, 2.7, C.grn); } put('box', 0, top + .15, 0, 2.2, .3, .5, C.wood, { m: 1 }); for (const k of [-1, 1]) beam([k * .9, top + .1, 0], [k * 2.6, top + 1.6, -4], .1, C.dwood, { m: 1 });
    beam([0, top, 0], [x, y + .3, 0], .045, '#f7e7c0'); put('sph', 0, top, 0, .14, .14, .14, C.red); const r = .16 + v.m / 400; hero(x, y - .72, .05, 1, { s: .62, al: 2.9, ar: 2.9, rz: q, win: S && S.o == 1 && t > S.t }); put('sph', x, y - .78, 0, r, r, r, C.dark, { m: 4 }); label(x, y - 1.15, .3, v.m + 'kg', 'w'); label(-.15 + x / 2, (top + y) / 2, .1, v.l + 'm', 'b');
    const open = S && Math.abs(t - P.t) < .16 || S && S.o == 1 && t > P.t, dx = w + 1.4; put('ring', dx, yb + 1, 0, .85, .85, 1.2, open ? '#fff27a' : C.dark, { ry: .7, m: open ? 5 : 4 }); if (open) put('sph', dx, yb + 1, 0, .72, .72, .1, '#ffe14a', { ry: .7, m: 5, a: .6 }); else put('sph', dx, yb + 1, 0, .72, .72, .08, C.red, { ry: .7, a: .8 }); label(dx, yb + 2.15, 0, S ? Math.min(t, S.d).toFixed(2) + '秒' : 'とびら', 'y'); if (S && S.o == 1 && t > S.t) spark(dx, yb + 1, .3);
  }
});
// 11 重力 ------------------------------------------------
const PL = { 月: [1.62, '#c9c6bd', '#070b22', '#1b2348'], 火星: [3.71, '#c9673a', '#a5623f', '#eeb283'], 地球: [9.8, '#7cc748'], 水星: [3.7, '#a08f80', '#0a0d20', '#33303f'], 金星: [8.87, '#d9a14a', '#c98a35', '#f7dc93'], 木星: [24.8, '#d8ab80', '#7d5340', '#e8c49b'] };
M.push({
  id: 'gravity', en: 'GRAVITY KING', jp: '{重力|じゅうりょく}のちがう{惑星|わくせい}', f: '重力・{落下|らっか}', g: [7], cam: { x: 0, y: 3.1, w: 7.2, h: 7.6, yaw: .3, pitch: .08 }, env(P) { P.pl == '地球' ? env.grass() : env.space(PL[P.pl][1], PL[P.pl][2], PL[P.pl][3]); },
  outs: ['とどかない', '台にのれる', '天じょうにぶつかる'], win: 1, goal: 'ぎりぎりの速さでのる',
  gen(L, r) { const pl = pick(L < 4 ? ['月', '地球', '火星'] : Object.keys(PL), r), g = PL[pl][0], v = rd(3 + r() * 5, .1), h = v * v / 2 / g; const w = lerp(.24, .12, qf(L)); return { pl, g, H: +(h * .97).toFixed(2), top: +(h * (1 + w)).toFixed(2), sol: { v, m: 0 } }; },
  say: P => `ここは<b>${P.pl}</b>。高さ${P.H}mの台にとびのろう。${P.top}mには天じょうがあるよ。`,
  ctl: P => [sl('v', 'ジャンプの速さ', 1, 10, .1, 'm/s', 2), sl('m', 'せおう荷物', 0, 50, 10, 'kg', 0)],
  run(v, P) { const h = v.v * v.v / 2 / P.g, o = h < P.H ? 0 : h > P.top ? 2 : 1, H = g => v.v * v.v / 2 / g, T = v.v / P.g; return { o, h, T, d: 3, star: h < P.H * 1.06, bars: [['月なら', H(1.62), 'm'], ['火星なら', H(3.71), 'm'], ['地球なら', H(9.8), 'm'], ['木星なら', H(24.8), 'm']], why: `${P.pl}の重力は、地球の<b>約${f1(P.g / 9.8)}倍</b>。同じ速さでジャンプしても、重力が弱い星ほど高くとべる。とび出す速さが同じなら、荷物の重さで高さは変わらないよ。${P.pl == '木星' ? '（木星には地面がないので、ここは想像の実験場）' : ''}` }; },
  draw(P, v, t, S) {
    const s = 3.6 / P.H, u = S ? clamp((t - .4) / 2, 0, 1) * 2 : 0, pk = S ? S.h : 0, p = S && S.o == 2 ? Math.min(P.top, 1e9) : pk, Y = P.H * s; let y = 0; if (S) { y = pk * (1 - (1 - u) ** 2) * s; if (S.o == 2) y = Math.min(y, P.top * s); if (S.o == 1 && u > 1) y = Math.max(y, Y + .1); y = Math.max(0, y); }
    const x = S && S.o == 1 ? lerp(-.6, .9, ez((u - .8) / .5)) : -.6; put('box', 1.7, Y - .1, 0, 2.2, .3, 1.5, C.wood, { m: 1 }); for (const k of [.9, 2.5]) put('cyl', k, Y / 2 - .1, -.5, .08, Y, .08, C.dwood); put('box', .6, P.top * s + 1.4 + .15, 0, 4.2, .28, 1.6, C.red); for (let i = 0; i < 8; i++) put('cone', -1.2 + i * .52, P.top * s + 1.4 - .1, .4, .16, .3, .16, C.steel, { rx: PI, m: 4 }); for (let i = 0; i <= 4; i++) { const h = P.H * i / 4; beam([-2, h * s, 0], [-1.7, h * s, 0], .025, C.wht, { m: 5 }); label(-2.4, h * s, 0, h.toFixed(P.H < 2 ? 2 : 1) + 'm', 'm'); } beam([-1.85, 0, 0], [-1.85, Y + .3, 0], .03, C.wht);
    hero(x, y, .1, .5, { s: .92, al: y > .1 ? 2.6 : .3, ar: y > .1 ? 2.6 : .3, win: S && S.o == 1 && u > 1.3 }); if (v.m) put('box', x - .15, y + .65, -.25, .5, .3 + v.m / 90, .35, C.org); if (!S) { arrow([.3, .3, .3], [.3, .6 + v.v * .18, .3]); label(.7, .6, .4, v.v + 'm/s', 'r'); } flag(2.3, Y + .05, -.3); if (S && S.o == 1 && u > 1.4) spark(x, y + 1, .4); label(1.7, Y - .1, .9, P.pl, 'y');
  }
});
// 12 連鎖反応 ------------------------------------------------
// 記録つきシミュレーション
function record(W, sec, hit) { const dy = W.b.filter(b => b.im || b.ii), F = [], t0 = hit; let at = -1; for (let f = 0; f < sec * 60; f++) { const a = new Float32Array(dy.length * 3); dy.forEach((b, i) => { a[i * 3] = b.x; a[i * 3 + 1] = b.y; a[i * 3 + 2] = b.a; }); F.push(a); if (at >= 0 && f > at + 70) break; let mv = 0; for (let k = 0; k < 4; k++) { W.hits.length = 0; W.step(1 / 240); if (at < 0 && t0(W)) at = f; } for (const b of dy) mv = Math.max(mv, Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.w)); if (at < 0 && f > 60 && mv < .04) { if (++W.still > 40) break; } else W.still = 0; } return { F, at, dy }; }
const frame = (S, t, i) => { const f = S.F[Math.min(S.F.length - 1, Math.max(0, t * 60 | 0))]; return [f[i * 3], f[i * 3 + 1], f[i * 3 + 2]]; };
// 作って確かめておいたステージ [ボタンx, 坂の高さ, ドミノの数, 間, 大きさ]（その場で作ると1秒以上かかるため）
const CH = [[1.45,1.5,4,0.7,0],[1.75,1.3,4,0.8,0],[2.65,2.1,6,0.7,0],[0.55,1.5,2,0.7,0],[1.85,1,5,0.7,0],[4.3,2.1,7,0.7,1],[2.2,1.7,5,0.75,0],[2.65,1.8,5,0.7,1],[3.6,1.5,6,0.75,1],[1.3,1.7,4,0.7,0],[3.6,1.5,6,0.75,1],[4.65,0.9,8,0.8,0],[2.9,0.9,6,0.75,0],[2.55,1.6,5,0.8,0],[4.25,1.2,8,0.7,0],[2.65,1.1,6,0.7,0],[3.85,1.3,6,0.8,1],[3.45,2.2,7,0.7,0],[3.6,2.1,7,0.75,0],[4.55,1.8,8,0.75,0],[2.55,1.5,5,0.8,0],[3.6,2.2,6,0.75,1],[3.55,0.9,7,0.7,0],[4.25,1.7,8,0.7,0],[4.45,1.6,8,0.75,0],[3.95,1.8,6,0.8,1],[1.4,2.1,4,0.7,1],[3.25,0.8,6,0.8,0],[2.5,2,5,0.7,1],[2.95,1.6,5,0.8,1],[2.9,1.2,6,0.75,0],[2,2.1,4,0.8,1],[2.25,2,5,0.75,0],[2.25,1.8,5,0.75,0],[3.6,1.5,7,0.75,0],[4,1.5,7,0.8,0],[4,0.9,7,0.8,0],[2.9,1.3,6,0.75,0],[3.25,1.5,6,0.7,1],[2.3,2.1,5,0.75,0],[3.55,2.2,6,0.7,1],[1.3,2.1,4,0.7,0],[3.25,2,6,0.8,0],[2.75,1.4,5,0.75,1]];
const DC = ['#e8412c', '#ff8a1f', '#ffc51f', '#5fbf4a', '#1f74e0', '#8a5fd0'];
const button = (x, y, on) => { put('box', x, y + .06, 0, 1.1, .14, 1, C.dark, { m: 4 }); put('cyl', x, y + (on ? .16 : .24), 0, .38, .2, .38, on ? '#ffe14a' : C.red, { m: on ? 5 : 0, gl: .9 }); };
M.push({
  id: 'chain', en: 'CHAIN REACTION KING', jp: '{連鎖|れんさ}{反応|はんのう}', f: '{衝突|しょうとつ}・エネルギーの{伝達|でんたつ}', g: [1, 2, 7], cam: { x: .1, y: 1.6, w: 11.8, h: 5, yaw: .3, pitch: .24 }, env: 'lab',
  outs: ['電球が光る', 'とちゅうで止まる'], win: 0, goal: 'ドミノの数を少なくする',
  world(v, P) { const W = new World(), gr = v.g ? 1.1 : 1; W.still = 0; const h = v.h, x0 = -4.6, x1 = -2.6; W.box(0, -.5, 40, 1); const a = Math.atan2(h, x1 - x0), l = Math.hypot(h, x1 - x0); W.box((x0 + x1) / 2 - Math.sin(a) * .1, h / 2 - Math.cos(a) * .1, l, .2, -a); W.ball(x0 + .1 + Math.sin(a) * .3, h - .1 * h / 2 + Math.cos(a) * .3 + .02, .3, 2); for (let i = 0; i < v.n; i++) { const H = gr ** i; W.box(-2 + i * v.s, H / 2, .18 * H, H, 0, 1, { fr: .4, re: 0 }); } W.box(P.bx + .1, .12, .7, .24, 0, 0, { btn: 1 }); return W; },
  gen(L, r, i) { const q = CH[i ? i - 1 : 20 + Math.floor(r() * (CH.length - 20))]; return { H: 1, bx: q[0], min: q[2], sol: { h: q[1], n: q[2], s: q[3], g: q[4] } }; },
  make(L, r) { for (; ;) { const v = { h: rd(.8 + r() * 1.5, .1), n: 4 + Math.floor(r() * 4 + qf(L) * 4), s: rd(.4 + r() * .3, .05), g: L > 5 && r() < .6 ? 1 : 0 }, P = { H: 1 }; const e = -2 + (v.n - 1) * v.s, H = (v.g ? 1.1 : 1) ** (v.n - 1); P.bx = rd(e + H * .75 + .3, .05); if (P.bx > 5) continue; P.sol = v; const S = this.run(v, P); if (S.o) continue; for (let n = 2; n < v.n; n++) for (const s of [.7, .75, .8]) { const q = { ...v, n, s }; if (this.run(q, P).o == 0) { P.sol = q; n = 99; break; } } P.min = P.sol.n; if (this.run({ h: .5, n: 3, s: .4, g: 0 }, P).o == 0) continue; return P; } },
  say: P => `玉をころがしてドミノをたおし、赤いボタンをおして電球を光らせよう。`,
  ctl: P => [sl('h', '坂の高さ', .3, 3, .1, 'm', .5), sl('n', 'ドミノの数', 2, 12, 1, 'こ', 3), sl('s', 'ドミノの間', .3, 1.4, .05, 'm', .4), op('g', 'ドミノの大きさ', ['全部同じ', 'だんだん大きく'], 0)],
  run(v, P) { const W = this.world(v, P), b = W.b.find(q => q.btn), k = record(W, 9, w => w.hits.some(h => (h[0] === b || h[1] === b) && w.t > .1)); return { o: k.at >= 0 ? 0 : 1, F: k.F, at: k.at, dy: k.dy.map(q => [q.r, q.hx, q.hy]), d: k.F.length / 60, star: v.n <= P.min, bars: [['使ったドミノ', v.n, 'こ'], ['お手本のドミノ', P.min, 'こ']], why: '高い所の玉は<b>エネルギー</b>を持っている。ころがると動くエネルギーに変わり、ぶつかると次のドミノへ<b>伝わる</b>。間が広すぎると、とどかない。ドミノをだんだん大きくすると、小さな玉から大きな力を引き出せるよ。' }; },
  draw(P, v0, t, S) {
    const v = v0, gr = v.g ? 1.1 : 1, on = S && S.at >= 0 && t * 60 > S.at, h = v.h; put('wedge', -3.6, h / 2, 0, 2, h, 1.2, C.wood, { m: 1 });
    if (S) S.dy.forEach((d, i) => { const [x, y, a] = frame(S, t, i); if (d[0]) { put('sph', x, y, 0, d[0], d[0], d[0], C.steel, { m: 4 }); } else put('box', x, y, 0, d[1] * 2, d[2] * 2, .7 * d[2] * 2, DC[(i - 1) % 6], { rz: a, gl: .6 }); });
    else { const a = Math.atan2(h, 2); put('sph', -4.5 + Math.sin(a) * .3, h * .95 + Math.cos(a) * .3, 0, .3, .3, .3, C.steel, { m: 4 }); for (let i = 0; i < v.n; i++) { const H = gr ** i; put('box', -2 + i * v.s, H / 2, 0, .18 * H, H, .7 * H, DC[i % 6], { gl: .6 }); } }
    button(P.bx + .1, 0, on); beam([P.bx + .1, .1, -.4], [P.bx + .1, .1, -2], .04, C.ink); put('cyl', P.bx + .1, 1.2, -2.2, .09, 2.4, .09, C.dark, { m: 4 }); bulb(P.bx + .1, 2.4, -2.2, on, 1.6); hero(-5.6, 0, 1.2, .7, { win: on, ar: on ? 2.7 : .4 }); if (on) spark(P.bx + .1, 3.2, -1.8);
  }
});
// 13 音 ------------------------------------------------
const NOTE = [['ド', 261.6], ['レ', 293.7], ['ミ', 329.6], ['ファ', 349.2], ['ソ', 392], ['ラ', 440], ['シ', 493.9], ['高いド', 523.3]];
M.push({
  id: 'sound', en: 'SOUND KING', jp: '音の{秘密|ひみつ}{基地|きち}', f: '音・{振動|しんどう}・音の高さ', g: [2, 3], cam: { x: 0, y: 1.6, w: 9.4, h: 5.4, yaw: 0, pitch: .3 }, env: 'lab',
  outs: ['お手本より低い', 'ぴったり同じ', 'お手本より高い'], win: 1, goal: '音のずれを1%より小さくする',
  fr: v => Math.sqrt(v.T / (v.w ? .002 : .001)) / (2 * v.l / 100),
  gen(L, r) { for (; ;) { const i = L < 4 ? (L * 2) % 8 : Math.floor(r() * 8), f = NOTE[i][1], v = { l: 25 + Math.floor(r() * 40), w: L > 6 && r() < .5 ? 1 : 0 }; v.T = rd((f * 2 * v.l / 100) ** 2 * (v.w ? .002 : .001), 1); if (v.T < 10 || v.T > 120) continue; const P = { i, f, sol: v }; if (Math.abs(this.fr(v) / f - 1) > .01 || this.run({ l: 60, T: 40, w: 0 }, P).o == 1) continue; return P; } },
  say: P => `げんの音を「<b>${NOTE[P.i][0]}</b>」に合わせて、ひみつのとびらを開けよう。`, listen: 1,
  ctl: P => [sl('l', 'げんの長さ', 20, 80, 1, 'cm', 60), sl('T', 'げんを引っぱる力', 10, 120, 1, 'N', 40), op('w', 'げんの太さ', ['細い', '太い'], 0)],
  run(v, P) { const f = this.fr(v), e = f / P.f - 1, o = e < -.025 ? 0 : e > .025 ? 2 : 1; return { o, f, d: 2, star: Math.abs(e) < .01, bars: [['きみの音', f, 'Hz'], ['お手本', P.f, 'Hz']], why: `音は、物が<b>ふるえる</b>と出る。1秒に${Math.round(f)}回ふるえたよ。げんを<b>短く</b>、<b>強くはり</b>、<b>細く</b>すると、ふるえる回数がふえて音が高くなる。` }; },
  draw(P, v, t, S) {
    put('box', 0, .8, 0, 7, .5, 1.7, C.wood, { m: 1, gl: .8 }); for (const x of [-3, 3]) for (const z of [-.6, .6]) put('cyl', x, .3, z, .12, .7, .12, C.dwood); put('cyl', 0, 1.05, 0, .55, .04, .55, '#4a2a14'); const L = v.l / 100 * 6.6, x0 = -3, x1 = x0 + L, y = 1.45; put('box', x0, 1.2, 0, .12, .5, 1, C.wht); put('box', x1, 1.2, 0, .16, .5, 1, C.red); beam([x1, y, 0], [3.3, y, 0], v.w ? .035 : .02, C.steel); put('cyl', 3.4, y - .05, 0, .2, .5, .2, C.yel, { rx: PI / 2 }); weight(3.75, .1, 0, .5 + v.T / 160, v.T + 'N'); beam([3.6, y, 0], [3.75, .6, 0], .02, C.steel);
    const am = S ? .24 * Math.exp(-t * 1.2) : 0, f = S ? S.f : 0; let p = [x0, y, 0]; for (let i = 1; i <= 18; i++) { const u = i / 18, n = [x0 + L * u, y + am * Math.sin(PI * u) * Math.sin(t * f / 5), 0]; beam(p, n, v.w ? .045 : .024, '#fff0b8', { m: 4 }); p = n; } if (S && t < 1.6) for (let k = 0; k < 4; k++) { const q = (t * f / 260 * .9 + k / 4) % 1; put('ring', x0 + L / 2, y + .2, 0, .4 + q * 3, .4 + q * 3, .2, C.yel, { m: 5, a: .6 * (1 - q) }); }
    label(x0 + L / 2, 1.05, 1, v.l + 'cm', 'b'); const ok = S && S.o == 1 && t > 1.2, sl = ok ? ez((t - 1.2) / .6) * 1.1 : 0; put('box', 0, 2, -5, 4.4, 4, .4, C.stone, { m: 6 }); if (ok) put('box', 0, 1.8, -4.78, 2.6, 3.4, .1, '#fff27a', { m: 5 }); for (const k of [-1, 1]) put('box', k * (.68 + sl), 1.8, -4.65, 1.36, 3.4, .16, C.blu); label(0, 3.4, -4.3, NOTE[P.i][0], 'y'); hero(-3.5, 0, 1.6, .6, { al: 1.4, ar: S && t < .3 ? 1.9 : 1.4, win: ok }); if (ok) spark(0, 2, -4);
  }
});
// 14 温度 ------------------------------------------------
M.push({
  id: 'temp', en: 'TEMPERATURE KING', jp: '氷と{蒸気|じょうき}の世界', f: '熱・{状態変化|じょうたいへんか}', g: [4], cam: { x: 0, y: 1.6, w: 9, h: 6, yaw: .22, pitch: .22 }, env: 'snow',
  outs: ['ぜんぶ氷', '氷と水', 'ぜんぶ水', 'ふっとうする'], win: 0, goal: '熱をむだに使わない',
  calc(Q, P) { const m = P.m; let T = P.T0, ice = T < 0 ? 1 : 0, st = 0; const mv = (c, to) => { const n = m * c * (to - T); if (Math.sign(n) == Math.sign(Q) && Math.abs(n) <= Math.abs(Q)) { Q -= n; T = to; return true; } T += Q / (m * c); Q = 0; return false; }; if (Q > 0) { if (T < 0) { if (mv(2.1, 0)) { const n = m * 334, u = Math.min(Q, n); ice = 1 - u / n; Q -= u; } } if (Q > 0 && ice < 1e-6) { ice = 0; if (mv(4.2, 100)) { st = Math.min(1, Q / (m * 2257)); } } } else if (Q < 0) { if (T >= 0) { if (mv(4.2, 0)) { const n = m * 334, u = Math.min(-Q, n); ice = u / n; Q += u; } } if (Q < 0) mv(2.1, -60); } return { T, ice, st }; },
  st: c => c.st > .02 ? 3 : c.ice > .995 ? 0 : c.ice > .005 ? 1 : 2,
  gen(L, r) { const k = [2, 0, 3][(L + 1) % 3], m = rd(1 + r() * lerp(.6, 3, qf(L)), .5), T0 = k == 0 ? 5 + Math.floor(r() * 25) : k == 2 ? -5 - Math.floor(r() * 15) : pick([20, -10, 10], r), P = { k, m, T0, cam: k == 3 ? { y: 3.1, h: 7.4 } : {} }; let b = null, be = 1e9; for (let w = -2000; w <= 3000; w += 500) for (let t = 1; t <= 25; t++) { if (!w) continue; const Q = w * t * .06; if (Math.abs(Q) < be && this.st(this.calc(Q, P)) == k) { be = Math.abs(Q); b = { w, t }; } } P.sol = b; P.Q = be; return P; },
  say: P => `${P.T0}℃の${P.T0 < 0 ? '氷' : '水'}が${P.m}kg。<b>${['ぜんぶこおらせて、上をわたろう。', '', '氷のかべをぜんぶ水にとかして、道を開けよう。', 'ふっとうさせて、水じょう気の力で橋を持ち上げよう。'][P.k]}</b>`,
  ctl: P => [sl('w', '火の強さ（−は冷やす）', -2000, 3000, 500, 'W', 500), sl('t', '時間', 1, 25, 1, '分', 3)],
  run(v, P) { const Q = v.w * v.t * .06, c = this.calc(Q, P), o = this.st(c); return { o, Q, c, win: o == P.k, d: 3.6, star: Math.abs(Q) <= P.Q * 1.3, bars: [['使った熱', Math.abs(Q), 'kJ'], ['お手本の熱', P.Q, 'kJ'], ['さいごの温度', c.T, '℃']], why: '水は<b>0℃</b>でこおり、<b>100℃</b>でふっとうする。氷がとけている間は、熱を加えても温度は<b>0℃のまま</b>。熱が「とかすこと」に使われているからだ。ふっとうすると水じょう気になり、体積がとても大きくなるよ。' }; },
  draw(P, v, t, S) {
    const e = S ? clamp(t / 2.6) : 0, c = this.calc(S ? S.Q * e : 0, P), hot = v.w > 0; put('box', -3.4, .35, 0, 3.4, .9, 3, '#e4eef5'); put('box', 3.4, .35, 0, 3.4, .9, 3, '#e4eef5'); const y = .8, ok = S && S.win && t > 2.7, u = ok ? ez((t - 2.7) / .8) : 0; flag(4.4, y, -.6);
    if (P.k == 2) { put('box', 0, .35, 0, 3.6, .9, 3, '#8ba0b0'); const q = c.ice; if (q > .01) { put('box', 0, y + 1.3 * q, 0, 1.4 * (.4 + .6 * q), 2.6 * q, 2.4, '#a9e4fb', { m: 8, a: .88 }); } if (q < .99) put('cyl', 0, y + .02, .1, 1.6 * (1 - q) + .2, .05, 1.3 * (1 - q) + .1, '#4fc0ea', { m: 3, a: .85 }); for (const x of [-1.15, 1.15]) fire(x, y, .9, v.w, S); hero(lerp(-2.7, 2.8, u), y, .2, 1.2, { walk: u > 0 && u < 1, win: ok }); }
    else if (P.k == 0) { put('box', 0, .1, 0, 3.5, .8, 2.8, G.mix('#2f9fd6', '#d2f3ff', c.ice), { m: c.ice > .99 ? 8 : 3 }); if (c.ice > .02) put('box', 0, .55, 0, 3.45, .12 + .12 * c.ice, 2.75, '#e2f8ff', { m: 8, a: .3 + .7 * c.ice }); fire(0, .1, 1.8, v.w, S); hero(lerp(-2.7, 2.8, u), y - (u > .25 && u < .75 ? .08 : 0), .2, 1.2, { walk: u > 0 && u < 1, win: ok }); }
    else { put('box', 0, .1, 0, 3.6, .5, 3, '#8ba0b0'); const L = clamp(c.st * 12) * 1.6; put('cyl', 0, 1, 0, 1, 1.3, 1, '#cfe9f3', { a: .45, gl: 1 }); put('cyl', 0, .85, 0, .93, .9, .93, c.ice > .5 ? '#c6efff' : '#3fb0e2', { m: c.ice > .5 ? 8 : 3, a: .9 }); put('cyl', 0, 1.75 + L, 0, .98, .16, .98, C.steel, { m: 4 }); beam([0, 1.8 + L, 0], [0, 2.4 + L, 0], .12, C.steel, { m: 4 }); put('box', 0, 2.45 + L, 0, 3.4, .16, 1.6, C.red); put('box', -3.4, 2.25, 0, 3.4, 3.4, 1.6, '#b8cbd8', { m: 6 }); put('box', 3.4, 2.25, 0, 3.4, 3.4, 1.6, '#b8cbd8', { m: 6 }); label(0, 2.9 + L, .9, L > 1.5 ? 'つながった' : '橋', 'w'); fire(0, .3, 1.35, v.w, S); hero(lerp(-2.7, 2.8, u), 4 + (u > .2 && u < .8 ? .1 : 0), .2, 1.2, { walk: u > 0 && u < 1, win: ok }); if (c.st > .001) for (let k = 0; k < 12; k++) { const q = (NOW * .7 + k / 12) % 1; put('sph', Math.sin(k * 5) * 1.1, 1.6 + q * 2.2, 1 + Math.cos(k * 3) * .3, .12 + q * .3, .12 + q * .3, .12 + q * .3, '#ffffff', { a: .5 * (1 - q) }); } }
    label(P.k == 3 ? 0 : 1.9, P.k == 3 ? 1.1 : 2.6, 1.3, Math.round(c.T) + '℃', hot ? 'r' : 'b'); if (ok) spark(2.8, P.k == 3 ? 5 : 2.2, .4);
  }
});
function fire(x, y, z, w, S) { const n = Math.abs(w) / 500; if (w > 0) { put('cyl', x, y + .08, z, .32, .16, .32, C.dark, { m: 4 }); for (let i = 0; i < n * 2; i++) { const q = (NOW * 1.6 + i * .37) % 1; put('sph', x + Math.sin(i * 4) * .18, y + .2 + q * (.35 + n * .1), z, .17 * (1 - q) + .02, .26 * (1 - q) + .02, .17 * (1 - q) + .02, i % 2 ? '#ffd23a' : '#ff6a1f', { m: 5, a: .9 }); } } else if (w < 0) for (let i = 0; i < n * 5; i++) { const q = (NOW * .7 + i * .29) % 1; put('sph', x + Math.sin(i * 7) * 1.1, y + 1.6 * (1 - q) + .5, z + Math.cos(i * 3) * .5, .05, .05, .05, '#ffffff', { m: 5 }); } }
// 15 発明 ------------------------------------------------
const PARTS = { plank: ['板', 0, 2.6], bounce: ['バネ台', 0, 1.3], domino: ['ドミノ', 0, .5], fan: ['せんぷうき', 5, .8], magnet: ['磁石', 12, .8], seesaw: ['シーソー', 20, 3.2], block: ['ブロック', 0, 1] };
M.push({
  id: 'inventor', en: 'PHYSICS INVENTOR KING', jp: '天才{発明家|はつめいか}', f: '{総合物理|そうごうぶつり}・{創造力|そうぞうりょく}', g: [1, 2, 3, 4, 5, 6, 7], cam: { x: 0, y: 3.1, w: 12.4, h: 8.4, yaw: 0, pitch: .06 }, env: 'lab', build: 1,
  outs: ['電球が光る', '光らない'], win: 0, goal: '少ない部品で光らせる',
  world(ps, P) {
    const W = new World(); W.still = 0; W.box(0, -.5, 40, 1); for (const o of P.ob) W.box(o[0], o[1], o[2], o[3]); W.btn = W.box(P.bx, P.by + .12, .8, .24, 0, 0, { btn: 1 }); if (P.by) W.box(P.bx, P.by / 2, 1.1, P.by); W.main = W.ball(P.sx, P.sy, .3, 2, { steel: 1 }); const fans = [], mags = [];
    ps.forEach((p, i) => { const a = p.a * PI / 180; if (p.k == 'plank') W.box(p.x, p.y, 2.6, .18, a); if (p.k == 'block') W.box(p.x, p.y, 1, 1, a); if (p.k == 'bounce') W.box(p.x, p.y, 1.3, .3, a, 0, { spring: [-Math.sin(a), Math.cos(a)] }); if (p.k == 'domino') { W.box(p.x, p.y, .2, 1, a, 1, { fr: .4, re: 0, pi: i, far: Math.hypot(p.x - P.bx, p.y - P.by) > 1.3 }); } if (p.k == 'seesaw') { W.box(p.x, p.y, 3.2, .16, a, .7, { im: 0, pi: i, seesaw: 1 }); } if (p.k == 'fan') { W.box(p.x, p.y, .5, .8, a); fans.push([p.x, p.y, Math.cos(a), Math.sin(a)]); } if (p.k == 'magnet') { W.box(p.x, p.y, .8, .5, a); mags.push([p.x, p.y]); } });
    W.force = (b, dt) => { for (const f of fans) { const dx = b.x - f[0], dy = b.y - f[1], u = dx * f[2] + dy * f[3], s = Math.abs(dy * f[2] - dx * f[3]); if (u > .2 && u < 5 && s < .75) { const k = 17 * (1 - u / 6) * dt; b.vx += f[2] * k; b.vy += f[3] * k; } } if (b.steel) for (const m of mags) { const dx = m[0] - b.x, dy = m[1] - b.y, r2 = dx * dx + dy * dy; if (r2 < 9) { const k = 26 / (r2 + .5) * dt / Math.sqrt(r2 + .01); b.vx += dx * k; b.vy += dy * k; } } }; return W;
  },
  run(v, P) { const W = this.world(v.ps, P), k = record(W, 12, w => { let r = false; for (const h of w.hits) { for (const [a, b] of [[h[0], h[1]], [h[1], h[0]]]) { if (a === w.btn && (b === w.main || b.far)) r = true; if (a.spring && b.im) { const n = a.spring, vn = b.vx * n[0] + b.vy * n[1], sd = (b.x - a.x) * n[0] + (b.y - a.y) * n[1]; if (sd > 0 && vn < 7.5 && vn > -30) { b.vx += n[0] * (7.5 - vn); b.vy += n[1] * (7.5 - vn); } } } } return r; }); return { o: k.at >= 0 ? 0 : 1, F: k.F, at: k.at, dy: k.dy.map(b => ({ r: b.r, hx: b.hx, hy: b.hy, pi: b.pi, seesaw: b.seesaw })), d: k.F.length / 60, star: v.ps.length <= P.par, bars: [['使った部品', v.ps.length, 'こ'], ['お手本の部品', P.par, 'こ']], why: '高い所の玉が持つ<b>エネルギー</b>が、坂・バネ・風・磁石を通して形を変え、さいごにボタンをおす。うまくいかない時は、<b>部品を1つだけ</b>変えてためすのが、発明家のコツだよ。' }; },
  gen(L) { const D = INV[(L - 1) % INV.length]; return { sx: D[0], sy: D[1], bx: D[2], by: D[3], ob: D[4], sol: { ps: D[5].map(p => ({ k: p[0], x: p[1], y: p[2], a: p[3] })) }, par: D[5].length }; },
  say: P => `部品をおいて、玉でボタンをおし、電球を光らせよう。`, ctl: () => [],
  draw(P, v, t, S) {
    const on = S && S.at >= 0 && t * 60 > S.at; put('box', 0, 3.4, -.75, 13, 7.6, .2, '#fff6df'); for (let i = -6; i <= 6; i++) put('box', i, 3.4, -.64, .02, 7.4, .02, '#e5cf9f'); for (let i = 0; i <= 7; i++) put('box', 0, i, -.64, 12.8, .02, .02, '#e5cf9f');
    for (const o of P.ob) put('box', o[0], o[1], 0, o[2], o[3], 1, C.stone, { m: 6 }); if (P.by) put('box', P.bx, P.by / 2, 0, 1.1, P.by, 1, C.dwood, { m: 1 }); button(P.bx, P.by, on); bulb(P.bx, P.by + .9, -.9, on, 1.3);
    v.ps.forEach((p, i) => { let x = p.x, y = p.y, a = p.a * PI / 180; if (S) { const j = S.dy.findIndex(d => d.pi === i); if (j >= 0) [x, y, a] = frame(S, t, j); } part(p.k, x, y, a, p); if (!S && v.sel === i) for (let j = 0; j < 14; j++) { const q = j / 14 * 6.283 + NOW, r = .5 + PARTS[p.k][2] * .4; put('sph', x + Math.cos(q) * r, y + Math.sin(q) * r, .5, .07, .07, .07, C.org, { m: 5 }); } });
    let x = P.sx, y = P.sy, a = 0; if (S) [x, y, a] = frame(S, t, S.dy.findIndex(d => d.r)); put('sph', x, y, 0, .3, .3, .3, C.blu, { gl: 1 }); put('box', x, y, 0, .64, .08, .08, C.yel, { rz: a }); if (!S) { put('box', P.sx, P.sy - .38, 0, .7, .08, .7, C.yel); label(P.sx, P.sy + .6, 0, 'スタート', 'y'); label(P.bx, P.by - .15, .7, 'ゴール', 'r'); } if (on) spark(P.bx, P.by + 1.5, 0);
  }
});
function part(k, x, y, a) {
  if (k == 'plank') { put('box', x, y, 0, 2.6, .18, .9, C.wood, { rz: a, m: 1 }); for (const q of [-1.1, 1.1]) put('cyl', x + Math.cos(a) * q, y + Math.sin(a) * q, .46, .06, .05, .06, C.steel, { rx: PI / 2, m: 4 }); }
  if (k == 'block') put('box', x, y, 0, 1, 1, .9, C.blu, { rz: a });
  if (k == 'domino') put('box', x, y, 0, .2, 1, .7, C.org, { rz: a, gl: .6 });
  if (k == 'bounce') grp(x, y, 0, 0, a, 1, () => { put('box', 0, .1, 0, 1.3, .1, .8, C.yel); put('box', 0, -.12, 0, 1.3, .08, .8, C.dark); for (const q of [-.4, 0, .4]) put('ring', q, 0, 0, .13, .13, .8, C.red, { rx: PI / 2 }); });
  if (k == 'magnet') { grp(x, y, 0, 0, a, 1, () => { put('box', -.2, 0, 0, .4, .5, .6, C.red, { gl: .8 }); put('box', .2, 0, 0, .4, .5, .6, C.blu, { gl: .8 }); }); const q = 1 - NOW * .6 % 1; put('ring', x, y, .2, .5 + q * 1.6, .5 + q * 1.6, .1, '#ff8a78', { m: 5, a: .5 * (1 - q) }); }
  if (k == 'fan') grp(x, y, 0, 0, a, 1, () => { put('box', -.1, 0, 0, .3, .8, .8, C.blu); put('cyl', .12, 0, 0, .1, .14, .1, C.yel, { rz: PI / 2 }); for (let i = 0; i < 3; i++) put('box', .12, 0, 0, .05, .74, .16, C.wht, { rx: NOW * 14 + i * 1.047 }); for (let i = 0; i < 6; i++) { const q = (NOW * 1.2 + i * .37) % 1; beam([.4 + q * 4, (i / 5 - .5) * 1.1, .2], [.8 + q * 4, (i / 5 - .5) * 1.1, .2], .02, '#6fc4ff', { m: 5, a: .7 * (1 - q) }); } });
  if (k == 'seesaw') { put('box', x, y, 0, 3.2, .16, .9, C.grn, { rz: a }); put('cyl', x, y, 0, .16, 1.1, .16, C.red, { rx: PI / 2 }); beam([x, y, -.4], [x, y, -.7], .12, C.dark); }
}
// [玉x,玉y,ボタンx,ボタンy,障害物[x,y,w,h],お手本の部品]（お手本は自動検証ずみ）
let INV = [
  [-4, 5, 0.5, 0, [], [["plank", -5, 3.9, -5]]],
  [-4, 5, 3, 0, [], [["plank", -5.3, 2.3, -10]]],
  [-4, 4, 4.5, 0, [], [["plank", -3.4, 1.7, -20]]],
  [-4.5, 5, 2, 0, [[-1, 0.5, 0.6, 1]], [["plank", -3.8, 2.9, -20]]],
  [-4, 3.5, 1, 2, [], [["bounce", -4.5, 1.9, -45]]],
  [-4.5, 5, 3.5, 1.5, [], [["bounce", -4.2, 2.9, -30]]],
  [-4.5, 5.5, 4, 0, [[0, 1, 0.6, 2]], [["bounce", -4.7, 2.2, -15]]],
  [4, 5, -3, 0, [], [["plank", 3.8, 1.9, 5]]],
  [-4, 4, 2, 3, [], [["bounce", -4, 2.2, -30]]],
  [-4.5, 6, 4.5, 0, [[-1.5, 1, 0.6, 2], [2, 0.75, 0.6, 1.5]], [["bounce", -4.4, 5, -40]]],
  [-3, 3, 4.5, 1, [], [["magnet", -1.7, 3.9, 0], ["fan", -4.2, 2, 15]]],
  [0, 6, 0, 0, [[0, 3, 2.4, 0.4]], [["magnet", -1.6, 2, 0]]],
  [-4.5, 3, 3, 0, [[0, 1.25, 0.5, 2.5]], [["bounce", -5.1, 1.8, -40]]],
  [-5, 5, 5, 3, [], [["bounce", -2.1, 3.3, -25], ["bounce", -4.4, 3.2, -20]]],
  [4.5, 5.5, -4.5, 1.5, [[0, 1.2, 0.6, 2.4]], [["bounce", 4.6, 3.9, 40]]],
  [-4.5, 2.5, 2, 3.5, [], [["bounce", -4, 1.3, -5]]],
  [-4.5, 6, 4.8, 0, [[-2, 1.5, 0.5, 3], [1.5, 1.2, 0.5, 2.4]], [["bounce", -5.1, 2.2, -30]]],
  [-1, 5.5, -1, 1, [[-1, 3.4, 2.6, 0.4]], [["magnet", -2.1, 2, 0], ["magnet", -2.4, 2.3, 0]]],
  [-5, 3, 5, 2.5, [[0, 1.5, 0.6, 3]], [["fan", -4.6, 1.9, 35], ["magnet", -3.8, 4.8, 0]]],
  [-5, 6, 5, 4, [[-1, 2, 0.6, 4], [2.4, 1.2, 0.6, 2.4]], [["bounce", -4.7, 1.8, -20], ["bounce", 0.5, 3.4, 0]]]
];
// 総合ミッション ------------------------------------------------
M.push({
  id: 'treasure', en: 'TREASURE MISSION', jp: '100kgの{宝箱|たからばこ}を山の上へ', f: '{斜面|しゃめん}・滑車・{摩擦|まさつ}・つり合い', g: [1, 2, 3, 4, 5, 6, 7], extra: 1, cam: { x: 0, y: 2.6, w: 13, h: 7.2, yaw: .24, pitch: .2 }, env: 'grass',
  outs: ['山の上にとどく', '力がたりない'], win: 0, goal: '力も時間も使いすぎない作戦',
  gen: () => ({ sol: { r: 2, w: 1, n: 0, c: 0 } }), say: () => `きみが出せる力は<b>30kgf</b>まで。道具を組み合わせて運ぼう。{正解|せいかい}は1つじゃない！`,
  ctl: () => [op('r', '坂の長さ', ['なし', '6m', '12m'], 0), op('w', '車輪', ['なし', 'つける'], 0), op('n', '動滑車', ['0', '1', '2'], 0), sl('c', 'つり合いのおもり', 0, 80, 10, 'kg', 0)],
  run(v) { const L = [3, 6, 12][v.r], s = 3 / L, c = v.r ? Math.sqrt(1 - s * s) : 0, mu = v.r ? v.w ? .04 : .5 : 0, k = v.n ? 2 * v.n : 1, F = Math.max(0, (100 * (s + mu * c) - v.c)) / k, D = L * k, T = D / .5 + 5 * (v.n + v.w + (v.c ? 1 : 0)) + L, o = F > 30 ? 1 : 0; return { o, F, d: 3.6, star: !o && F * D < 360 && T < 60, nm: [['まっすぐ', '6mの坂', '12mの坂'][v.r], v.w ? '車輪' : '', v.n ? `滑車${v.n}` : '', v.c ? `おもり${v.c}kg` : ''].filter(Boolean).join('＋'), rec: [F, D, T, F * D * 9.8], bars: [['ひつような力', F, 'kgf'], ['引くきょり', D, 'm'], ['かかる時間', T, '秒'], ['使うエネルギー', F * D * 9.8, 'J']], why: '坂を長くすると力は小さくなるけれど、引くきょりは長くなる。車輪は{摩擦|まさつ}をへらし、おもりは自分の重さで手伝ってくれる。いろいろな作戦をためして、くらべてみよう。（時間は、1秒に0.5m引き、道具の組み立て時間を足した計算）' }; },
  draw(P, v, t, S) {
    const L = [0, 6, 12][v.r], bs = v.r ? Math.min(8.2, Math.sqrt(L * L - 9)) : 0, xe = 2.4, xs = xe - bs, e = S ? S.o ? .06 * Math.abs(Math.sin(t * 8)) * (t < 2.4) : ez(t / 3) : 0; put('box', 5, 1.5, -.2, 5.2, 3, 4, '#a87f55', { m: 6 }); put('box', 5, 3.02, -.2, 5.3, .2, 4.1, C.grn); if (v.r) put('wedge', xe - bs / 2, 1.5, 0, bs, 3, 1.8, C.sand, { ry: PI });
    const a = v.r ? Math.atan2(3, bs) : 0, top = e > .92 ? ez((e - .92) / .08) : 0, q = Math.min(1, e / .92), bx = v.r ? lerp(xs + .2, xe, q) + top * .9 : xe - .75 + top * 1.7, by = q * 3 + (v.r ? 0 : 0) + (v.w ? .15 : 0) + top * .12; grp(bx, by, 0, 0, v.r && !top ? a : 0, 1, () => { put('box', 0, .45, 0, 1.2, .7, .85, C.dwood, { m: 1 }); put('cyl', 0, .8, 0, .43, 1.2, .43, C.red, { rz: PI / 2 }); for (const k of [-.45, .45]) put('box', k, .55, 0, .12, .95, .92, C.yel, { m: 4 }); put('box', .0, .75, .46, .2, .25, .06, C.yel, { m: 4 }); if (v.w) for (const x of [-.4, .4]) for (const z of [-.42, .42]) put('cyl', x, 0, z, .18, .12, .18, C.ink, { rx: PI / 2 }); }); label(bx, by + 1.5, .4, '100kg', 'w');
    put('box', 4.5, 4, -.3, .2, 2, .2, C.dwood); put('box', 4, 5, -.3, 1.6, .2, .2, C.dwood); for (let i = 0; i <= v.n; i++) put('cyl', 3.6 + i * .5, 4.75, 0, .22, .14, .22, C.red, { rx: PI / 2 }); beam([bx + .3, by + .9, 0], [3.5, 4.8, 0], .03, '#f5ead2'); if (v.c) { const y = lerp(2.4, .1, q); beam([3.6, 4.7, 1.9], [3.6, y + .8, 1.9], .03, '#f5ead2'); weight(3.6, y, 2.2, .7 + v.c / 200, v.c + 'kg'); } hero(5.2, 3.1, .5, -1.2, { al: 1.4 + Math.sin(NOW * 8) * .2 * (e > 0 && e < 1), ar: 1.4, win: S && !S.o && e >= 1 }); beam([3.9, 4.8, 0], [5, 4, .4], .03, '#f5ead2'); flag(6.6, 3.1, -.8); label(1.9 - (v.r ? bs * .2 : 0), 3.3, 1.2, '高さ3m', 'y'); if (S && !S.o && e >= 1) spark(bx, by + 1.2, .4);
  }
});
// 自由実験：落下 ------------------------------------------------
M.push({
  id: 'glab', en: 'GRAVITY LAB', jp: '{重力|じゅうりょく}実験室', f: '{自由落下|じゆうらっか}', g: [], extra: 1, free: 1, cam: { x: 0, y: 3.2, w: 9.4, h: 8.6, yaw: .12, pitch: .1 }, env(P) { env.space('#b9b4c9', '#1a2258', '#8d7fc2'); }, outs: ['落としてみる'], win: 0, goal: '',
  gen: () => ({ sol: {} }), say: () => '同じ高さから、4つの星で同時に落とそう。どれがいちばん早い？', ctl: () => [sl('h', '落とす高さ', 1, 50, 1, 'm', 10), sl('m', '玉の重さ', 1, 20, 1, 'kg', 5)],
  G: [['月', 1.62], ['火星', 3.71], ['地球', 9.8], ['木星', 24.8]],
  run(v) { const T = this.G.map(g => Math.sqrt(2 * v.h / g[1])); return { o: 0, T, d: T[0] + .5, bars: this.G.map((g, i) => [g[0], T[i], '秒']), why: `重力が強い星ほど、早く落ちる。地面につく時の速さは、${this.G.map((g, i) => `${g[0]}で{時速|じそく}${f1(g[1] * T[i] * 3.6)}km`).join('、')}。玉の重さを変えても、落ちる時間は同じだよ。（{空気抵抗|くうきていこう}のない理想のモデル。木星には固い地面がないので、想像の実験場）` }; },
  draw(P, v, t, S) { this.G.forEach((g, i) => { const x = (i - 1.5) * 2, c = ['#d5d2c8', '#d0683c', '#63b84a', '#dfb084'][i], T = S ? S.T[i] : 1, u = S ? Math.min(t, T) : 0, y = .55 + 5 * (1 - u * u / T / T), r = .22 + v.m / 90; put('cyl', x, .1, 0, .85, .3, .85, c, { m: 6 }); put('box', x, 3, -.7, .12, 6, .12, C.steel, { m: 4 }); put('sph', x, 6.3, -.7, .42, .42, .42, c, { m: 6 }); put('sph', x, y - .3 + r, 0, r, r, r, [C.wht, C.red, C.blu, C.yel][i], { gl: .9 }); label(x, 7, -.5, g[0], 'w'); if (S) label(x, .1, 1, u.toFixed(2) + '秒', u >= T ? 'y' : 'm'); }); label(-4.4, 5.4, 0, v.h + 'm', 'b'); }
});
// ホームの3D研究所 ------------------------------------------------
const HOME = {
  cam: { x: 0, y: 1.9, w: 9.4, h: 6.6, yaw: .5, pitch: .24 },
  draw() {
    env.sea(); isl(0, 0, 4.6); tree(-3.4, -1.6, 1.1, undefined, .25); tree(3.5, -1.7, .9, undefined, .25);
    grp(-.4, .27, -1.2, 0, 0, 1, () => { put('box', 0, 1, 0, 3, 2, 2, C.wht); put('box', 0, .15, .02, 3.1, .3, 2.1, C.stone); put('box', 0, 2.05, 0, 3.2, .2, 2.2, C.red); put('sph', .5, 2.1, 0, .95, .95, .95, C.yel, { gl: .9 }); beam([.5, 2.6, .2], [1.2, 3.4, .9], .16, C.steel, { m: 4 }); put('box', -.8, .75, 1.02, .7, 1.3, .1, C.blu); for (const x of [.2, 1]) put('box', x, 1.2, 1.02, .55, .6, .08, '#9be3ff', { gl: 1 }); });
    beam([-2.7, .2, .2], [-2.7, 2.9, .2], .1, C.wht); for (let i = 0; i < 4; i++) { const a = NOW * 1.4 + i * PI / 2; put('box', -2.7 + Math.cos(a) * .62, 2.9 + Math.sin(a) * .62, .36, 1.15, .24, .04, i % 2 ? C.red : C.wht, { rz: a }); } put('sph', -2.7, 2.9, .4, .14, .14, .14, C.yel);
    const q = Math.sin(NOW * 2.2) * .45; for (const x of [1.7, 3.1]) beam([x, .25, .9], [2.4, 2.5, .9], .06, C.dwood); beam([2.4, 2.5, .9], [2.4 + Math.sin(q) * 1.6, 2.5 - Math.cos(q) * 1.6, .9], .03, C.ink); put('sph', 2.4 + Math.sin(q) * 1.6, 2.5 - Math.cos(q) * 1.6, .9, .26, .26, .26, C.steel, { m: 4 });
    const s = Math.sin(NOW * 1.5) * .22; put('cone', .1, .5, 2.3, .28, .5, .28, C.red); grp(.1, .8, 2.3, 0, s, 1, () => { put('box', 0, 0, 0, 2.3, .1, .5, C.wood, { m: 1 }); put('sph', -.9, .32, 0, .27, .25, .27, C.stone, { m: 6 }); put('sph', .95, .2, 0, .15, .15, .15, C.org); }); for (let i = 0; i < 5; i++) put('box', 1.7 + i * .3, .5, 2.2 - i * .16, .08, .5, .3, DC[i], { ry: .4 }); hero(-1.5, .27, 1.6, .5, { ar: 2.4 + Math.sin(NOW * 4) * .3, win: 1 });
  }
};
