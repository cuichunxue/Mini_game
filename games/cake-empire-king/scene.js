// ケーキ・動物・お店のモデル。前作 CAKE SHOP KING の scene.js と同じ（ショーケースのケーキだけ、まとめて描く形に変更）
const { D, at, cam } = GL, PI = Math.PI;
const BASE = {
  plain: { n: 'プレーン', c: '#f6d48f', need: { flour: 1, egg: 1 }, v: 110 },
  choco: { n: 'チョコ', c: '#7a4426', need: { flour: 1, egg: 1, choco: 1 }, v: 150 },
  tart: { n: 'タルト', c: '#d99a4e', need: { flour: 1, egg: 1 }, v: 130 },
  pink: { n: 'いちご', c: '#f79ab0', need: { flour: 1, egg: 1, berry: 1 }, v: 138 },
  rainbow: { n: 'にじ色', c: '#ffffff', need: { flour: 1, egg: 1, deco: 2 }, v: 160 }
};
const CREAM = { white: { n: '白', c: '#fff8ee' }, choco: { n: 'チョコ', c: '#8a5232' }, pink: { n: 'ピンク', c: '#ffb3c6' }, sky: { n: '空色', c: '#9fdcf5' }, green: { n: 'まっちゃ', c: '#b9d68a' } };
const TOPS = {
  berry: { n: 'いちご', need: { berry: 1 }, v: 35 }, blue: { n: 'ブルーベリー', need: { fruit: 1 }, v: 38 }, kiwi: { n: 'キウイ', need: { fruit: 1 }, v: 38 }, orange: { n: 'オレンジ', need: { fruit: 1 }, v: 38 },
  choco: { n: 'チョコ', need: { choco: 1 }, v: 42 }, whip: { n: 'クリーム', need: { cream: 1 }, v: 30 }, candle: { n: 'ろうそく', need: { deco: 1 }, v: 16 }, star: { n: '星', need: { deco: 1 }, v: 18 }, tree: { n: 'ツリー', need: { deco: 1 }, v: 22 }
};
const drawTop = (t, M, i = 0) => {
  if (t === 'berry') { D('berry', at(M, 0, .27, 0, [.17, .2, .17], i, PI), '#e8283f', { p: 2 }); D('whip', at(M, 0, 0, 0, [.17, .06, .17]), '#fff8ee'); for (let k = 0; k < 5; k++) D('sph', at(M, Math.cos(k * 1.257) * .06, .28, Math.sin(k * 1.257) * .06, [.06, .018, .035], -k * 1.257), '#5aa845'); }
  else if (t === 'blue') for (let k = 0; k < 3; k++) { D('sph', at(M, Math.cos(k * 2.1 + i) * .09, .08, Math.sin(k * 2.1 + i) * .09, .092), '#3c4f9e'); D('tor', at(M, Math.cos(k * 2.1 + i) * .09, .165, Math.sin(k * 2.1 + i) * .09, .03), '#263472'); }
  else if (t === 'kiwi') { D('disc', at(M, 0, .12, 0, [.19, .06, .19], i, .5), '#8fc93a', { p: 7, d: '#f4f5c8' }); }
  else if (t === 'orange') { D('disc', at(M, 0, .12, 0, [.2, .06, .2], i, .5), '#ff9a2b', { p: 6, d: '#ffe2ad' }); }
  else if (t === 'choco') { D('box', at(M, 0, .17, 0, [.3, .32, .06], i * .7, -.2), '#5b2f1a'); for (let a = -1; a < 2; a += 2) for (let b = -1; b < 2; b += 2) D('soft', at(M, 0, .17, 0, 1, i * .7, -.2) && at(at(M, 0, .17, 0, 1, i * .7, -.2), a * .067, b * .073, .03, [.11, .12, .03]), '#7a4426'); }
  else if (t === 'whip') D('whip', at(M, 0, 0, 0, [.15, .19, .15], i), '#fffaf2');
  else if (t === 'candle') { D('cyl', at(M, 0, .2, 0, [.045, .42, .045]), ['#ff7d9c', '#5cc4e8', '#ffd04d', '#8bd37b', '#c59bf0'][i % 5], { p: 9 }); D('sph', at(M, 0, .49, 0, [.045, .085, .045]), '#ffb52e', { g: 1, ns: 1 }); }
  else if (t === 'star') D('star', at(M, 0, .2, 0, .42, i * .5), '#ffd23e', { g: .15 });
  else if (t === 'tree') { for (let k = 0; k < 3; k++) D('cone', at(M, 0, .05 + k * .12, 0, [.19 - k * .045, .22, .19 - k * .045]), '#3f9a57'); D('star', at(M, 0, .56, 0, .15), '#ffd23e', { g: .4 }); }
};
const tiers = d => { const o = []; let y = 0; for (let i = 0; i < d.tiers; i++) { const h = d.base === 'tart' && !i ? .4 : .62; o.push({ r: 1 - .28 * i, y, h, top: y + h + .05 * d.amt }); y += h + .05 * d.amt - .01; } return o; };
// raw 0..1 = how risen; tone overrides the sponge color (oven)
const drawCake = (d, M, o = {}) => {
  const B = BASE[d.base], C = CREAM[d.cream].c, T = tiers(d);
  if (!o.bare) { D('disc', at(M, 0, -.05, 0, [1.28, .07, 1.28]), o.plate || '#ffffff'); }
  T.forEach((t, i) => {
    if (d.base === 'tart' && !i) { D('crust', at(M, 0, t.y + t.h / 2, 0, [t.r, t.h, t.r]), B.c); if (d.amt) D('disc', at(M, 0, t.y + t.h * .92, 0, [t.r * .95, .06 + d.amt * .05, t.r * .95]), d.cream === 'white' ? '#ffe9a8' : C); return; }
    D('cake', at(M, 0, t.y + t.h / 2, 0, [t.r, t.h, t.r]), B.c, { p: d.base === 'rainbow' ? 4 : d.amt ? 1 : 0, d: C });
    if (!d.amt) return;
    D('disc', at(M, 0, t.y + t.h + .01, 0, [t.r * 1.03, .06 + .06 * d.amt, t.r * 1.03]), C, { p: 10, r: d.cream === 'choco' ? .6 : .3 });
    for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI + i, l = .1 + .09 * ((k * 7) % 4) / 3 * d.amt; D('sph', at(M, Math.cos(a) * t.r * .985, t.y + t.h - l * .6, Math.sin(a) * t.r * .985, [.1, l, .1]), C, { r: d.cream === 'choco' ? .6 : .3 }); }
    if (d.amt > 1 && !o.lo) { const n = Math.round(12 * t.r); for (let k = 0; k < n; k++) { const a = k / n * 2 * PI; D('whip', at(M, Math.cos(a) * t.r * .87, t.top - .02, Math.sin(a) * t.r * .87, d.amt > 2 ? [.13, .15, .13] : [.1, .11, .1]), C); } }
  });
  (o.lo ? d.tops.slice(0, 9) : d.tops).forEach((p, i) => { const t = T[Math.min(p.i, T.length - 1)]; drawTop(p.t, at(M, p.x, t.top - .02, p.z), i); });
};
let ingP = 0; const ING3 = {
  flour: () => { D('soft', at(ingP, 0, .5, 0, [.95, 1.15, .6]), '#fff4e0'); D('soft', at(ingP, 0, 1.08, 0, [.8, .2, .4]), '#e9cfa2'); D('disc', at(ingP, 0, .5, .3, [.28, .06, .28], 0, PI / 2), '#e8a93c'); },
  egg: () => { D('sph', at(ingP, -.32, .42, .1, [.36, .47, .36]), '#fff3e2'); D('sph', at(ingP, .38, .38, .2, [.34, .43, .34]), '#f2c79c'); },
  cream: () => { D('bowl', at(ingP, 0, 0, 0, .85), '#7fc8e8'); D('whip', at(ingP, 0, .38, 0, [.68, .62, .68]), '#fffaf0'); },
  berry: () => { D('berry', at(ingP, 0, 1.15, 0, [.6, .8, .6], .3, PI), '#e8283f', { p: 2 }); for (let k = 0; k < 6; k++) D('sph', at(ingP, Math.cos(k * 1.05) * .22, 1.16, Math.sin(k * 1.05) * .22, [.24, .05, .11], -k * 1.05), '#5aa845'); },
  choco: () => { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) D('soft', at(ingP, (a - 1) * .42, .5 + (b - 1) * .42, 0, [.4, .4, .22]), '#7a4426'); },
  fruit: () => { D('disc', at(ingP, -.35, .5, 0, [.46, .16, .46], 0, PI / 2 - .2), '#ff9a2b', { p: 6, d: '#ffe2ad' }); D('disc', at(ingP, .42, .42, .25, [.38, .16, .38], 0, PI / 2 - .2), '#8fc93a', { p: 7, d: '#f4f5c8' }); D('sph', at(ingP, 0, .15, .6, .17), '#3c4f9e'); },
  deco: () => { D('star', at(ingP, .15, .65, 0, 1.15), '#ffd23e', { g: .2 }); D('cyl', at(ingP, -.55, .42, .2, [.09, .85, .09]), '#ff7d9c', { p: 9 }); D('sph', at(ingP, -.55, .98, .2, [.1, .17, .1]), '#ffb52e', { g: 1 }); }
};
// ---- animal townsfolk
const FUR = { bear: '#b9793f', rabbit: '#fbeee6', cat: '#f0a64c', panda: '#ffffff', frog: '#8ccf5a', pig: '#ffb9bd', alien: '#9ee07a', king: '#e9b98a' };
const drawFolk = (k, M, t, o = {}) => {
  const f = FUR[k], hp = Math.abs(Math.sin(t * 9)), hop = o.happy ? hp * .2 : o.walk ? Math.abs(Math.sin(t * 11)) * .05 : 0, sq = o.happy ? 1 + (hp - .55) * .12 : 1 + Math.sin(t * 2.4 + (o.s || 0)) * .014, B = at(M, 0, hop, 0, [2 - sq, sq, 2 - sq]), sw = o.walk ? Math.sin(t * 11) * .5 : 0;
  D('sph', at(M, -.15, .07 + Math.max(0, sw) * .12, sw * .16, [.13, .08, .19]), '#5b3524'); D('sph', at(M, .15, .07 + Math.max(0, -sw) * .12, -sw * .16, [.13, .08, .19]), '#5b3524');
  D('body', at(B, 0, .1, 0, [.36, .42, .32]), o.c || '#5cc4e8');
  D('sph', at(B, -.36, .42 + (o.happy ? .22 : 0), .06, [.1, .19, .1], 0, 0, o.happy ? 2.4 : -.5), o.c || '#5cc4e8'); D('sph', at(B, .36, .42 + (o.happy ? .22 : 0), .06, [.1, .19, .1], 0, 0, o.happy ? -2.4 : .5), o.c || '#5cc4e8');
  const h = at(B, 0, .98, 0, 1, 0, o.sad ? .18 : 0, o.walk ? Math.sin(t * 5.5) * .05 : 0);
  D('sph', at(h, 0, 0, 0, [.44, .4, .4]), f);
  const ear = (x, y, s, c, rz = 0) => D('sph', at(h, x, y, 0, s, 0, 0, rz), c);
  if (k === 'bear' || k === 'panda') for (const s of [-1, 1]) { ear(s * .3, .32, .14, k === 'panda' ? '#3c3340' : f); if (k === 'panda') D('sph', at(h, s * .16, .04, .34, [.1, .12, .06], 0, 0, s * .4), '#3c3340'); }
  if (k === 'rabbit') for (const s of [-1, 1]) { ear(s * .16, .56, [.09, .3, .07], f, -s * .15); D('sph', at(h, s * .165, .56, .045, [.05, .22, .04], 0, 0, -s * .15), '#ffb3c0'); }
  if (k === 'cat' || k === 'pig') for (const s of [-1, 1]) D('cone', at(h, s * .27, .24, 0, [.13, .28, .1], 0, 0, -s * .35), f);
  if (k === 'frog') for (const s of [-1, 1]) { ear(s * .2, .36, .14, f); }
  if (k === 'alien') for (const s of [-1, 1]) { D('cyl', at(h, s * .2, .48, 0, [.02, .35, .02], 0, 0, -s * .3), f); ear(s * .26, .66, .08, '#ffd23e'); }
  if (k === 'king') { D('cyl', at(h, 0, .38, 0, [.27, .13, .27]), '#ffc62e'); for (let i = 0; i < 6; i++) D('cone', at(h, Math.cos(i * 1.047) * .24, .43, Math.sin(i * 1.047) * .24, [.07, .17, .07]), '#ffc62e'); D('sph', at(h, 0, -.24, .2, [.3, .24, .22]), '#ffffff'); }
  const ey = k === 'frog' ? .37 : .05, ez = k === 'frog' ? .11 : .37, ex = k === 'frog' ? .2 : .155, bl = Math.sin(t * 1.3 + (o.s || 0)) > .985 ? .15 : 1;
  for (const s of [-1, 1]) { D('sph', at(h, s * ex, ey, ez, [.048, (o.happy ? .025 : .062) * bl, .035]), '#2f1d1a'); if (!o.happy) D('sph', at(h, s * ex + .016, ey + .025, ez + .03, .015), '#ffffff', { g: 1 }); D('sph', at(h, s * .27, -.07, .3, [.07, .045, .03]), '#ff8f9c'); }
  if (k !== 'king') D('sph', at(h, 0, -.09, .36, [.13, .09, .08]), k === 'pig' ? '#ff939c' : k === 'frog' ? '#c9ec9a' : '#fff3e4'); D('sph', at(h, 0, -.05, .43, [.04, .028, .03]), '#5b2f2a');
  if (k !== 'king') { if (o.happy) D('sph', at(h, 0, -.17, .355, [.07, .062, .05]), '#b5304a'); else for (const s of [-1, 1]) D('sph', at(h, s * .032, -.135 - (o.sad ? .02 : 0), .435, [.036, .012, .014], 0, 0, (o.sad ? -1 : 1) * s * .5), '#5b2f2a', { ns: 1 }); }
  if (!o.chef && k !== 'king') D('tor', at(B, 0, .63, .01, [.245, .32, .22]), o.sc || '#fff3df', { r: .08 }); if (k === 'king') D('body', at(B, 0, .06, -.09, [.41, .44, .3]), '#c4213f'); if (o.star) D('star', at(h, 0, k === 'rabbit' ? 1.08 : .78, 0, .3, t * 2), '#ffd23e', { g: .7, ns: 1 });
  if (o.chef) { D('tor', at(B, 0, .63, .01, [.245, .4, .22]), '#ee5577', { r: .1 }); D('hat', at(h, 0, .3, -.02, [.29, .34, .29]), '#ffffff'); D('soft', at(B, 0, .38, .27, [.4, .42, .12]), '#ffffff'); }
  if (o.box) { D('soft', at(B, 0, .45, .42, [.38, .28, .3]), '#ffffff'); D('box', at(B, 0, .45, .42, [.08, .3, .32]), '#ee3f66'); D('sph', at(B, 0, .62, .42, [.1, .05, .06]), '#ee3f66'); }
};
// soft shapes shared by the shop
const TOD = { v: .15 }, lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const setLight = w => { const v = TOD.v, d = w === 'rain' || w === 'snow' || w === 'cloud' ? .8 : 1, e = Math.max(0, (v - .55) / .45); GL.lite.k = lerp3(lerp3([1.12, 1.0, .84], [1.14, 1.04, .94], Math.min(1, v * 2)), [1.3, .74, .46], e).map(x => x * d); GL.lite.h = lerp3([.6, .64, .76], [.58, .48, .62], e); GL.lite.d = [-.75 + v * 1.1, 1.05 - e * .3, .66]; };
const drawTown = (t, w) => { const e = Math.max(0, (TOD.v - .55) / .45), sky = w === 'rain' ? '#8fa6bd' : w === 'snow' ? '#cfdcea' : w === 'cloud' ? '#b9d3e6' : mixH(w === 'hot' ? '#5cc0f5' : '#8fd6f7', '#ff9a68', e); const n = { nr: 1, ns: 1 }, g = { nr: 1, ns: 1, g: .12 };
  D('box', at(0, -3, 1.5, -15, [26, 14, .2]), sky, { ...n, g: .1, r: 0 }); D('box', at(0, -3, -1.1, -9, [26, .4, 12]), w === 'snow' ? '#ffffff' : '#a6d987', n);
  if (w === 'sun' || w === 'hot') D('sph', at(0, -3.7, 2.5 - e * .9, -14, .55), e > .3 ? '#ff7a3d' : '#fff0a0', { ...n, g: 1 });
  for (let i = 0; i < 4; i++) { const x = ((i * 2.7 + t * .12) % 9) - 7.5; for (let k = 0; k < 3; k++) D('sph', at(0, x + k * .42, 2.05 + (i % 2) * .35 + (k === 1 ? .12 : 0), -13, [.42, .26, .2]), '#ffffff', g); }
  for (let i = 0; i < 4; i++) D('sph', at(0, -7 + i * 2.4, -1.2, -11.5, [1.9, 1.9 + (i % 2) * .5, .8]), w === 'snow' ? '#eef5fb' : i % 2 ? '#7fc07a' : '#93cd80', n);
  for (let i = 0; i < 4; i++) { const x = -5.6 + i * 1.75, c = ['#ffd98a', '#f7a8a0', '#a9c8ee', '#f4e3c4'][i]; D('box', at(0, x, -.1, -8, [1.25, 1.7, 1]), c, n); D('cone', at(0, x, .72, -8, [1.05, .85, .9], .78), ['#d9603f', '#7a5a9a', '#3f77a8', '#c0503f'][i], n); D('box', at(0, x, .1, -7.47, [.4, .42, .05]), e > .25 ? '#ffd873' : '#dff3ff', { ...n, g: e > .25 ? .8 : .1 }); }
  if (w === 'rain' || w === 'snow') for (let i = 0; i < 46; i++) { const sp = w === 'rain' ? 5 : .9, y = 3.6 - ((t * sp + i * .37) % 3.4), x = -3.6 + (i * .618 % 1) * 3.6 + (w === 'snow' ? Math.sin(t + i) * .12 : 0); w === 'rain' ? D('box', at(0, x, y, -4.2 - i % 3, [.018, .24, .018]), '#e6f3ff', g) : D('sph', at(0, x, y, -4.2 - i % 3, .05), '#ffffff', g); } };
const mixH = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
const LOOK = [
  { w: '#ffc4cf', d: '#fff0f0', f: '#fff6ea', g: '#f3b6bf', k: '#ee5577' }, { w: '#a9dfe0', d: '#eafafa', f: '#fff6ea', g: '#8fcfd0', k: '#2f9ea6' }, { w: '#ffd77c', d: '#fff3cf', f: '#fffaf0', g: '#f2a65c', k: '#e8693a' },
  { w: '#b7d9f7', d: '#eef7ff', f: '#ffffff', g: '#a9c8ea', k: '#3f77c9' }, { w: '#5b2a4e', d: '#7c3f6a', f: '#f7e9da', g: '#c99a6a', k: '#e0b04a' }, { w: '#ff9fb0', d: '#ffe1e6', f: '#ffffff', g: '#ff8199', k: '#d92f56' }, { w: '#2e3f86', d: '#4159ac', f: '#fff3d6', g: '#e7c15a', k: '#f0b429' }];
const drawShop = (lv, items, t, o = {}) => {
  const L = LOOK[lv - 1];
  setLight(o.w); drawTown(t, o.w);
  D('box', at(0, 0, -.25, 0, [16, .5, 12]), L.f, { p: 3, d: L.g, fl: .85, r: .5 });
  const W1 = { p: 11, d: mixH(L.w, L.d, .55), r: .05 }; D('box', at(0, -5.4, 3, -3, [5.7, 7, .4]), L.w, W1); D('box', at(0, 3.8, 3, -3, [8.7, 7, .4]), L.w, W1); D('box', at(0, -1.55, .7, -3, [2, 1.5, .4]), L.w, W1); D('box', at(0, -1.55, 4.95, -3, [2, 3.2, .4]), L.w, W1);
  for (const q of [[-1.55, 1.44, 2.3, .13], [-1.55, 3.38, 2.2, .12], [-1.55, 2.4, 1.9, .05]]) D('soft', at(0, q[0], q[1], -2.74, [q[2], q[3], .2]), '#ffffff'); for (const x of [-2.55, -1.55, -.55]) D('soft', at(0, x, 2.4, -2.74, [x === -1.55 ? .05 : .12, 2, .18]), '#ffffff');
  for (let i = 0; i < 4; i++) { D('sph', at(0, -2.25 + i * .47, 1.62, -2.55, [.17, .13, .13]), '#6cb765'); D('sph', at(0, -2.25 + i * .47, 1.76 + (i % 2) * .05, -2.5, .075), ['#ff6f91', '#ffd23e', '#ffffff', '#c59bf0'][i]); } D('box', at(0, 0, .45, -2.77, [16, .95, .1]), L.d);
  D('box', at(0, 0, .97, -2.74, [16, .09, .16]), L.k);
  for (let i = -3; i <= 3; i++) D('soft', at(0, i * 1.02, 4.45, -2.45, [1.02, .3, 1], 0, .45), i % 2 ? '#ffffff' : L.k);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) D('soft', at(0, -1.55 + s * (1.12 - k * .1), 2.75 - k * .3, -2.62, [.24 + k * .02, .95 - k * .2, .12], 0, 0, s * k * .1), k ? L.k : '#ffffff', { r: .1 });
  // shelf with goods
  D('box', at(0, 1.55, 2.2, -2.5, [2.1, .1, .6]), '#b57548', { p: 8, d: '#8a4f2c' }); D('box', at(0, 1.55, 3.1, -2.5, [2.1, .1, .6]), '#b57548', { p: 8, d: '#8a4f2c' });
  for (let i = 0; i < 4; i++) { D('cyl', at(0, .8 + i * .5, 2.5, -2.5, [.17, .46, .17]), ['#ff8ba3', '#ffd66b', '#8bd0b0', '#a9b8f5'][i]); D('disc', at(0, .8 + i * .5, 2.76, -2.5, [.18, .08, .18]), '#ffffff'); }
  for (let i = 0; i < 3; i++) D('sph', at(0, .95 + i * .6, 3.32, -2.5, [.24, .17, .17]), '#d99a4e');
  if (lv > 1) for (const s of [-1, 1]) { const x = s * 3.25; D('cup', at(0, x, .4, -1.6, [.36, .75, .36]), '#ffffff'); for (let i = 0; i < 6; i++) D('sph', at(0, x + Math.cos(i * 1.05) * .28, 1.15 + (i % 3) * .24, -1.6 + Math.sin(i * 1.05) * .28, [.3, .34, .3]), i % 2 ? '#5fae5e' : '#7cc472'); }
  if (lv > 3) for (let i = 0; i < 3; i++) { D('cyl', at(0, -2 + i * 2, 4.3, -.6, [.02, 1.2, .02]), '#8a5a38'); D('sph', at(0, -2 + i * 2, 3.7, -.6, .24), '#fff1b8', { g: .9, ns: 1 }); }
  if (o.xmas) { for (let k = 0; k < 4; k++) D('cone', at(0, -3, .3 + k * .5, -1.2, [.85 - k * .18, .95, .85 - k * .18]), '#2f8a50'); D('star', at(0, -3, 2.9, -1.2, .6, t), '#ffd23e', { g: .5 }); for (let i = 0; i < 9; i++) D('sph', at(0, -3 + Math.cos(i * 2.4) * (.72 - i * .055), .6 + i * .2, -1.2 + Math.sin(i * 2.4) * (.72 - i * .055), .08), ['#ff4a5f', '#ffd23e', '#5cc4e8'][i % 3], { g: .5 }); }
  // showcase
  const n = Math.max(1, items.length); D('soft', at(0, 0, .42, -.75, [4.1, .84, 1.15]), L.k); D('box', at(0, 0, .42, -.16, [3.7, .5, .05]), '#ffffff'); D('box', at(0, 0, .86, -.75, [4.1, .07, 1.2]), '#ffffff');
  for (let i = 0; i < 8; i++) { const it = items[i % n]; if (!it || i >= Math.ceil(it.left / Math.max(1, it.made) * 8 - 1e-6) && it.left < it.made) continue; if (!it.left) continue; put(once('sc' + JSON.stringify(it.d), () => drawCake(it.d, at(0), { lo: 1 })), at(0, -1.62 + (i % 8) * .463, .97, -.62, .19, i)); }
  D('box', at(0, 0, 1.7, -.75, [4.1, .06, 1.15]), '#ffffff'); for (const s of [-1, 1]) D('box', at(0, s * 2.02, 1.28, -.75, [.06, .85, 1.15]), '#ffffff');
  D('box', at(0, 0, 1.28, -.18, [4, .8, .03]), '#c9f1ff', { a: .12, ns: 1, r: 1 });
  for (const y of [.93, 1.66]) D('box', at(0, 0, y, -.2, [3.96, .03, .03]), '#fff3c4', { g: .35, ns: 1 }); for (let i = 0; i < 9; i++) D('sph', at(0, -1.95 + i * .4875, .8, -.17, [.25, .13, .05]), '#ffffff', { r: .2 });
  // string lights
  for (let i = 0; i < 15; i++) { const x = -3.6 + i * .52, y = 4.02 - Math.abs(Math.sin(i / 14 * PI * 3)) * .24; D('sph', at(0, x, y, -1.9, .065), ['#ffe08a', '#ff9db5', '#a9e6ff'][i % 3], { g: .55 + .45 * Math.sin(t * 2 + i), ns: 1 }); }
  for (let i = 0; i < (o.staff || 0); i++) drawFolk(['cat', 'panda', 'pig', 'rabbit'][i], at(0, [-.75, 1.05, -1.5, 1.85][i], .85, -1.7, .92), t + i * 2, { chef: 1, c: '#ffffff', s: i * 3, happy: o.cheer });
  // register
  D('soft', at(0, 1.55, 1.93, -.75, [.62, .4, .5]), '#ffffff'); D('box', at(0, 1.55, 2.15, -.88, [.5, .28, .08], 0, -.3), '#3d5a4c');
  if (items[0]) drawCake(items[0].d, at(0, -1.3, 1.82, -.75, .34, t * .3), {});
  drawFolk('bear', at(0, .15, .95, -1.5, 1), t, { chef: 1, c: '#ffffff', happy: o.cheer, s: 2 });
};
const drawTable = (c = '#ffc9d3', w = '#fff3f4') => { D('box', at(0, 0, -.62, 0, [22, 1, 14]), c, { p: 3, d: w, r: .3 }); D('disc', at(0, 0, -.1, 0, [1.55, .1, 1.55]), '#ffffff', { r: .7 }); D('tor', at(0, 0, -.06, 0, [1.36, .2, 1.36]), '#f0b9c4', { r: .7 }); D('cyl', at(0, 0, .6, -4.2, [6, 1.5, .1]), c, { r: 0 }); for (let i = 0; i < 7; i++) D('sph', at(0, -4.5 + i * 1.5, 1.5 + (i % 3) * .55, -4, .28), ['#ffe08a', '#ff9db5', '#bfeaff'][i % 3], { g: .8, ns: 1 }); };
