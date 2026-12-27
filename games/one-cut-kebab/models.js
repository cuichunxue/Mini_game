'use strict';
/* すべてのモデルとキャンバス質感 */
const W3 = [1,1,1];
const MAT = { meat: { k: 4 }, wood: { k: 1, c: [.30,.135,.055], r: .5 }, dark: { k: 1, c: [.105,.045,.022], r: .42 }, steel: { k: 3, c: [.52,.52,.52], r: .30, me: 1 }, blade: { k: 3, c: [.86,.87,.88], r: .13, me: 1 }, black: { c: [.022,.02,.02], r: .4 }, hot: { k: 5, c: [1.55,.16,.012], r: 1, ns: true }, bread: { k: 2, c: W3, r: .62 }, veg: { k: 7, c: W3, r: .34 }, bowl: { c: W3, r: .16 }, sauce: { k: 8, r: .14 }, skin: { c: W3, r: .6 }, cloth: { k: 9, c: W3, r: .9 }, hair: { k: 10, c: W3, r: .45 }, paper: { k: 9, c: W3, r: .8 }, gold: { k: 3, c: [.85,.58,.20], r: .22, me: 1 }, silver: { k: 3, c: [.74,.75,.77], r: .2, me: 1 }, rivet: { k: 3, c: [.8,.62,.3], r: .25, me: 1 } };
const SAUCE = [[.80,.60,.42],[.72,.17,.03],[.42,.012,.008]];

function cvs(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function backdrop() { return cvs(1024, 1024, (x, W, H) => { // 夜の市場のボケ
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b0f16'); g.addColorStop(.4, '#4a1d1a'); g.addColorStop(.62, '#6d2f1a'); g.addColorStop(1, '#1d0d0a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = rng(5), blob = (a, b, s, c, k = .8) => { const q = x.createRadialGradient(a, b, 0, a, b, s); q.addColorStop(0, c+'ff'); q.addColorStop(k, c+'b0'); q.addColorStop(1, c+'00'); x.fillStyle = q; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); };
  for (let i = 0; i < 26; i++) { x.globalAlpha = .28; const a = r()*W, w = 40+r()*90; const q = x.createLinearGradient(a, 0, a+w, 0); q.addColorStop(0, '#0000'); q.addColorStop(.5, ['#0d0a12','#7a3a1c','#12262b'][i%3]); q.addColorStop(1, '#0000'); x.fillStyle = q; x.fillRect(a, 300+r()*120, w, 480); }
  x.globalCompositeOperation = 'lighter'; const C = ['#ffb14a','#ff7a2e','#ffd98a','#2bb3a8','#e8432d','#4d7dff'];
  for (let i = 0; i < 90; i++) { x.globalAlpha = .06+r()*.3; blob(r()*W, 120+Math.pow(r(), .8)*640, 10+r()*46, C[(r()*r()*C.length)|0], .82); }
  for (let i = 0; i < 9; i++) { const a = 60+i*113, b = 90+Math.sin(i*2.1)*60; x.globalAlpha = .55; blob(a, b, 46, C[(i*2+3)%6], .5); x.globalAlpha = .9; blob(a, b, 17, '#fff0c8', .3); x.globalAlpha = .5; x.fillStyle = '#a06a3a'; x.fillRect(a-1, 0, 2, b-30); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; const q = x.createLinearGradient(0, 760, 0, H); q.addColorStop(0, '#1d0d0a00'); q.addColorStop(1, '#140806'); x.fillStyle = q; x.fillRect(0, 760, W, 264); }); }
function tile() { return cvs(512, 512, (x, W) => { // 青いタイル
  x.fillStyle = '#e9efe9'; x.fillRect(0, 0, W, W); const n = 4, s = W/n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.save(); x.translate((i+.5)*s, (j+.5)*s); x.fillStyle = '#f4f6ef'; x.fillRect(-s/2+3, -s/2+3, s-6, s-6);
    for (let k = 0; k < 8; k++) { x.rotate(Math.PI/4); x.fillStyle = k%2 ? '#0f8f93' : '#164a8c'; x.beginPath(); x.ellipse(0, -30, k%2 ? 8 : 11, k%2 ? 16 : 25, 0, 0, 7); x.fill(); } x.fillStyle = '#c4161c'; x.beginPath(); x.arc(0, 0, 11, 0, 7); x.fill();
    for (const [a, b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { x.fillStyle = '#0f8f93'; x.beginPath(); x.arc(a*s/2, b*s/2, 22, 0, 7); x.fill(); } x.restore(); } }); }
function led(cv, str, col = '#ff3b1f') { const x = cv.getContext('2d'); x.fillStyle = '#120505'; x.fillRect(0, 0, 512, 128); const M = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '?': 'abge', '-': 'g', ' ': '' };
  const digit = (ch, X) => { const on = M[ch] || '', w = 54, h = 92, y = 18, S = { a: [X+8,y,w-16,0], g: [X+8,y+h/2,w-16,0], d: [X+8,y+h,w-16,0], f: [X,y+7,h/2-14,1], b: [X+w,y+7,h/2-14,1], e: [X,y+h/2+7,h/2-14,1], c: [X+w,y+h/2+7,h/2-14,1] };
    for (const k in S) { const [a, b, l, v] = S[k]; x.strokeStyle = on.includes(k) ? col : '#2c0b08'; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(v ? a : a+l, v ? b+l : b); x.stroke(); } };
  const s = str.replace('.', ''), dot = str.indexOf('.'); let X = 420-s.length*78; for (let i = 0; i < s.length; i++) { digit(s[i], X); if (dot === i+1) { x.fillStyle = col; x.beginPath(); x.arc(X+66, 112, 8, 0, 7); x.fill(); } X += 78; } x.fillStyle = col; x.font = '900 62px sans-serif'; x.fillText('g', 440, 104); }

/* お客様：顔は2Dで描き、頭部に投影 */
const CH = [
  { skin: '#e9b48c', hair: '#2a1a14', style: 0, cloth: [.02,.20,.24], brow: 8 }, { skin: '#f2c7a2', hair: '#5b2c16', style: 1, cloth: [.55,.05,.05], brow: 5, lash: 1 },
  { skin: '#b87a50', hair: '#17110f', style: 2, cloth: [.60,.36,.05], brow: 9, beard: 1 }, { skin: '#f0cfae', hair: '#8f8a86', style: 3, cloth: [.10,.13,.30], brow: 6, old: 1 }, { skin: '#8a5636', hair: '#120c0b', style: 4, cloth: [.05,.30,.14], brow: 5, lash: 1 } ];
function face(x, S, ch, ex, ph = 0) { // ex: happy surprise confused satisfied unhappy neutral chew
  x.save(); x.scale(S/256, S/256); x.fillStyle = ch.skin; x.fillRect(0, 0, 256, 256); x.lineCap = 'round'; x.lineJoin = 'round';
  const D = '#2a1512', eye = (cx, s) => { const cy = 128;
    if (ex === 'happy' || ex === 'satisfied') { x.strokeStyle = D; x.lineWidth = 7; x.beginPath(); if (ex === 'happy') x.arc(cx, cy+8, 14, Math.PI*1.1, Math.PI*1.9); else x.arc(cx, cy-6, 14, Math.PI*.1, Math.PI*.9); x.stroke(); }
    else { const big = ex === 'surprise' ? 1.32 : 1; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx, cy, 15*big, 17*big, 0, 0, 7); x.fill(); x.fillStyle = '#3b1f12'; x.beginPath(); x.arc(cx+(ex === 'confused' ? 4 : 0), cy+2, ex === 'surprise' ? 9 : 11, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx+4, cy-3, 4, 0, 7); x.fill(); if (ex === 'unhappy') { x.fillStyle = ch.skin; x.fillRect(cx-22, cy-24, 44, 16); } x.strokeStyle = D; x.lineWidth = 5; x.beginPath(); x.ellipse(cx, cy-1, 16*big, 17*big, 0, Math.PI*1.1, Math.PI*1.9); x.stroke(); }
    if (ch.lash) { x.strokeStyle = D; x.lineWidth = 4; x.beginPath(); x.moveTo(cx+s*15, cy-6); x.lineTo(cx+s*23, cy-13); x.stroke(); }
    x.strokeStyle = ch.hair; x.lineWidth = ch.brow; const b = { surprise: [-46,-46], happy: [-36,-38], confused: [s > 0 ? -42 : -30, s > 0 ? -40 : -30], unhappy: [-24,-36], satisfied: [-34,-36] }[ex] || [-34,-35]; x.beginPath(); x.moveTo(cx-s*13, cy+b[0]); x.quadraticCurveTo(cx, cy+Math.min(...b)-5, cx+s*15, cy+b[1]+3); x.stroke(); };
  x.fillStyle = '#e0503a'; for (const s of [-1, 1]) { x.globalAlpha = ex === 'happy' || ex === 'satisfied' ? .34 : .16; x.beginPath(); x.ellipse(128+s*56, 158, 17, 11, 0, 0, 7); x.fill(); } x.globalAlpha = 1;
  if (ch.beard) { x.fillStyle = ch.hair; x.globalAlpha = .9; x.beginPath(); x.moveTo(60, 140); x.quadraticCurveTo(72, 262, 128, 262); x.quadraticCurveTo(184, 262, 196, 140); x.quadraticCurveTo(178, 168, 128, 164); x.quadraticCurveTo(78, 168, 60, 140); x.fill(); x.globalAlpha = 1; }
  if (ch.old) { x.strokeStyle = '#0002'; x.lineWidth = 3; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(128+s*28, 158); x.quadraticCurveTo(128+s*44, 172, 128+s*42, 190); x.stroke(); } }
  eye(90, -1); eye(166, 1); const my = 184;
  if (ex === 'happy') { x.fillStyle = '#6b1515'; x.beginPath(); x.moveTo(98, my-8); x.quadraticCurveTo(128, my-2, 158, my-8); x.quadraticCurveTo(152, my+28, 128, my+28); x.quadraticCurveTo(104, my+28, 98, my-8); x.fill(); x.fillStyle = '#fff'; x.fillRect(107, my-4, 42, 7); x.fillStyle = '#e8705f'; x.beginPath(); x.ellipse(128, my+20, 14, 7, 0, 0, 7); x.fill(); }
  else if (ex === 'surprise' || ex === 'open') { x.fillStyle = '#6b1515'; x.beginPath(); x.ellipse(128, my+8, 17, 21, 0, 0, 7); x.fill(); }
  else if (ex === 'chew') { x.strokeStyle = '#7a2a22'; x.lineWidth = 6; x.beginPath(); x.ellipse(128+Math.sin(ph)*5, my+4, 13, 4+3*Math.sin(ph*2), 0, 0, 7); x.stroke(); }
  else { x.strokeStyle = '#7a2a22'; x.lineWidth = 7; x.beginPath(); if (ex === 'unhappy') x.arc(128, my+22, 20, Math.PI*1.2, Math.PI*1.8); else if (ex === 'confused') { x.moveTo(110, my+6); x.quadraticCurveTo(119, my-5, 128, my+4); x.quadraticCurveTo(137, my+12, 147, my+2); } else x.arc(128, my-14, 22, Math.PI*.18, Math.PI*.82); x.stroke(); }
  x.restore(); }
function avatar(cv, ch, ex) { const x = cv.getContext('2d'), S = cv.width; x.clearRect(0, 0, S, S); x.save(); x.beginPath(); x.arc(S/2, S/2, S/2, 0, 7); x.clip(); x.fillStyle = '#f3c46a'; x.fillRect(0, 0, S, S); x.fillStyle = `rgb(${ch.cloth.map(v => Math.sqrt(v)*255|0)})`; x.beginPath(); x.ellipse(S/2, S*1.05, S*.42, S*.26, 0, 0, 7); x.fill();
  if (ch.style === 1 || ch.style === 4) { x.fillStyle = ch.hair; x.beginPath(); x.ellipse(S/2, S*.56, S*.37, S*.42, 0, 0, 7); x.fill(); }
  x.save(); x.beginPath(); x.ellipse(S/2, S*.54, S*.29, S*.34, 0, 0, 7); x.clip(); x.translate(S*.16, S*.16); face(x, S*.68, ch, ex); x.restore();
  x.fillStyle = ch.style === 2 ? '#c4161c' : ch.hair; x.beginPath(); x.ellipse(S/2, S*.30, S*.31, S*.17, 0, Math.PI, 0); x.quadraticCurveTo(S*.62, S*.24, S*.5, S*.29); x.quadraticCurveTo(S*.36, S*.24, S*.19, S*.31); x.fill(); x.restore(); }

function buildModels(gl) {
  const G = Geo, X = M4, m = {}, S = (k, g) => m[k] = gl.mesh(g);
  // 店
  S('counter', G.box(260, 5, 150, .8)); S('tileFront', G.quadTex(1, 1));
  S('plate', G.lathe([[0,-1.2],[12.6,-1.2],[13.3,-.8],[13.4,.1],[13,.5],[12.4,.3],[0,.3]], 56)); S('post', G.lathe([[7,0],[7,1],[4.2,2],[3.6,10],[5,12]], 32)); S('spit', G.lathe([[.9,0],[.9,60],[.3,63],[0,63]], 14));
  S('heat', G.join(...[0,1,2].map(i => G.xf(G.box(40, 15, .6, .2), X.t(0, 23+i*17.5, 0))))); S('frame', G.join(...[0,1,2,3].map(i => G.xf(G.box(48, 2.2, 3, .4), X.t(0, 14.2+i*17.5, .8))), G.xf(G.box(2.6, 62, 4, .5), X.t(-22, 41, .8)), G.xf(G.box(2.6, 62, 4, .5), X.t(22, 41, .8)), G.xf(G.box(50, 70, 1, .3), X.t(0, 38, -1.5)), ...[-1,1].map(s => G.xf(G.box(1, 62, 20, .3), X.chain(X.t(s*28, 41, 8), X.ry(s*.35))))));
  { const bars = []; for (let i = 0; i < 3; i++) for (let k = -4; k <= 4; k++) bars.push(G.xf(G.box(.5, 15.5, .5, .15), X.t(k*4.4, 23+i*17.5, 1.2))); S('grate', G.join(...bars)); }
  // はかり
  S('scale', G.join(G.xf(G.box(33, 3.6, 21, 1), X.t(0, 2.1, 21)), G.xf(G.box(19, 4.2, 2.2, .7), X.chain(X.t(0, 2.3, 31.6), X.rx(-.25)))));
  S('tray', G.join(G.xf(G.box(29.5, .5, 19.5, .25), X.t(0, 5.2, 21)), ...[[0,11.4,30.4,.7],[0,30.6,30.4,.7]].map(a => G.xf(G.box(a[2], 2.8, a[3], .3), X.t(a[0], 6.4, a[1]))), ...[-15,15].map(x => G.xf(G.box(.7, 2.8, 19.8, .3), X.t(x, 6.4, 21)))));
  S('led', G.quadTex(15.4, 3.3));
  // 包丁：刃先 y=0
  const bl = (u, v) => { const x = -13+34*u, tip = Math.sqrt(clamp(u/.2)), h = .35+3.7*tip*(1-.12*u), f = v < .5 ? v*2 : 2-v*2, y = h*f+(1-tip)*2.1, z = .13*Math.min(1, f*h/1.0)*(v < .5 ? 1 : -1); return [x, y, z]; };
  S('blade', G.grid(48, 24, bl)); S('bolster', G.xf(G.box(1.8, 3, 1.5, .5), X.t(21.6, 2.4, 0)));
  S('grip', G.xf(G.lathe([[0,0],[1.1,.1],[1.25,1.5],[1.05,5],[1.35,9],[1.5,11.3],[1.1,12.3],[0,12.5]], 20, () => W3, 1, .75), X.chain(X.t(22, 2.4, 0), X.rz(-Math.PI/2)))); S('rivet', G.join(...[25,28.5,32].map(x => G.xf(G.sphere(.32, 10, 8), X.chain(X.t(x, 2.4, .72), X.s(1,1,.5))))));
  // パン
  const crust = [.62,.33,.12], cr2 = [.42,.18,.055], cream = [.90,.74,.50];
  const curve = (P, n) => { const o = []; for (let i = 0; i < P.length-1; i++) for (let k = 0; k < n; k++) { const t = k/n, a = P[Math.max(0, i-1)], b = P[i], c = P[i+1], d = P[Math.min(P.length-1, i+2)]; o.push([0,1].map(e => Math.max(e ? -9 : 0, .5*((2*b[e])+(-a[e]+c[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t*t+(-a[e]+3*b[e]-3*c[e]+d[e])*t*t*t)))); } o.push(P[P.length-1]); return o; };
  S('bunL', G.lathe(curve([[0,0],[6.5,0],[9,.22],[10.1,.9],[10.4,1.7],[10.05,2.3],[9.3,2.5],[8.3,2.4],[5,2.2],[0,2.15]], 4), 96, t => V.mix(crust, cream, smooth(.60, .70, t)), 1, .8));
  const seeds = []; { const r = rng(9); for (let i = 0; i < 90; i++) { const a = r()*6.28, q = Math.sqrt(r())*7.8, y = 5.28-q*q*.0235; seeds.push(G.xf(G.sphere(.23, 7, 5, 0, Math.PI, () => [.93,.78,.52]), X.chain(X.t(Math.sin(a)*q, y, Math.cos(a)*q*.8), X.ry(r()*6), X.s(1.55,.6,.85)))); } }
  S('bunU', G.join(G.lathe(curve([[0,.35],[5,.22],[8.6,.03],[9.8,.22],[10.4,.95],[10.25,1.95],[9.3,3.05],[7.2,4.1],[4.6,4.85],[2.2,5.2],[0,5.3]], 4), 96, t => t < .22 ? cream : V.mix(V.mix(cream, crust, smooth(.22, .34, t)), cr2, smooth(.45, 1, t)*.62), 1, .8), ...seeds));
  // 野菜
  const ruff = s => (u, v) => { const a = u*2-1, b = v*2-1, r = Math.hypot(a, b); return [a*4.2*(1-.12*b*b), Math.sin(a*9+s+b*3)*.5*r*r+Math.sin(b*11+s*2)*.42*r*r+r*r*.5, b*2.7*(1-.12*a*a)]; };
  S('lettuce', G.grid(34, 22, ruff(1), (u, v) => { const r = Math.hypot(u*2-1, (v*2-1)); return V.mix([.62,.72,.22], [.10,.36,.035], smooth(.15, 1.1, r)); })); S('lettuce2', G.grid(34, 22, ruff(4), (u, v) => V.mix([.55,.68,.20], [.075,.29,.03], smooth(.1, 1.1, Math.hypot(u*2-1, v*2-1)))));
  S('tomato', G.lathe([[0,0],[2,0],[2.3,.1],[2.35,.25],[2.3,.4],[2,.5],[1.6,.49],[1.2,.45],[.7,.5],[0,.5]], 48, (t, w, r) => { const s = Math.abs(Math.sin(w*2.5)); return r > 1.95 ? [.52,.022,.010] : r > .6 && r < 1.8 && s > .42 ? [.66,.16,.03] : [.70,.075,.035]; }));
  S('onion', G.join(...[2,1.45,.95].map((q, i) => G.tube(Array.from({ length: 33 }, (_, k) => [Math.sin(k/32*6.283)*q, .22+i*.12, Math.cos(k/32*6.283)*q*.9]), .23, 8, (t, w) => V.mix([.88,.80,.78], [.42,.06,.20], smooth(.2, .9, Math.cos(w)))))));
  S('cabbage', G.join(...Array.from({ length: 9 }, (_, i) => { const r = rng(i+20), a = r()*6.28, x = r()*3-1.5, z = r()*2.4-1.2; return G.xf(G.tube(Array.from({ length: 12 }, (_, k) => [(k/11-.5)*4, .3+Math.sin(k*.7+i)*.45+i*.05, Math.sin(k*.5+i*2)*.5]), .17, 6, t => V.mix([.30,.03,.22], [.78,.60,.74], smooth(.3, .7, Math.abs(Math.sin(t*5+i))))), X.chain(X.t(x, 0, z), X.ry(a))); })));
  S('bowl', G.lathe([[0,0],[2,0],[2.2,.3],[3.4,1.6],[4,3.1],[3.95,3.3],[3.7,3.2],[3.1,1.7],[2,.7],[0,.6]], 40, t => t > .3 && t < .62 ? [.015,.27,.30] : [.86,.84,.78]));
  S('bottle', G.lathe([[0,0],[2.1,0],[2.4,.4],[2.4,6],[2,6.9],[1.1,7.4],[.95,8],[.35,9.8],[.2,10.2],[0,10.2]], 32)); S('band', G.lathe([[2.44,2],[2.46,2.1],[2.46,4.7],[2.44,4.8]], 32));
  S('board', G.box(27, 1.6, 23, .7));   S('dish', G.lathe(curve([[0,0],[7.2,0],[7.8,.15],[8.3,.5],[11.4,1.25],[13.1,1.75],[13.35,1.95],[13.1,2.02],[11.3,1.6],[8.4,.85],[7.2,.62],[0,.6]], 4), 96, t => t > .655 && t < .705 ? [.02,.25,.29] : t > .72 && t < .735 ? [.45,.06,.05] : [.84,.83,.79], 1, .84));
  if (0) S('drip', G.join(...[-6,-3.4,-1,1.8,4.6,6.6].map((x, i) => G.tube([[x,1.4,5.5],[x,.9,7.4],[x+.1,-.2,8.3],[x,-1.8-i%3*.7,8.6],[x,-2.4-i%3*.8,8.5]], t => .5+.28*t, 8)), G.xf(G.sphere(1, 24, 10), X.chain(X.t(1, -3.7, 9), X.s(5.5,.35,2.4)))));
  // 唐辛子の振り入れ缶
  S('shaker', G.lathe([[0,0],[1.9,0],[2,.2],[2,5.6],[1.9,5.8]], 32)); S('shCap', G.lathe([[2.08,5.4],[2.12,5.6],[2.12,6.6],[1.8,7.2],[.9,7.5],[0,7.55]], 32));
  // 研ぎ棒・鉄板・へら・トング
  S('rod', G.lathe([[.1,-13],[.42,-12.4],[.46,9],[.46,9.2]], 18)); S('rodH', G.lathe([[.5,9],[1.5,9.1],[1.5,9.7],[.95,10],[1.15,13],[1.3,17],[.9,18.4],[0,18.6]], 24));
  S('griddle', G.join(G.box(56, 2.4, 32, .7), G.xf(G.box(56, 6, 1.2, .4), X.t(0, 2.6, -15.8)), ...[-1,1].map(s => G.xf(G.box(1.2, 4, 32, .4), X.t(s*27.6, 1.4, 0))))); S('flame', G.box(50, 1.6, 1, .3));
  S('spat', G.join(G.xf(G.box(6, .22, 6.5, .1), X.t(0, .3, 0)), G.tube([[0,.4,3],[0,1.6,5],[0,5,11],[0,7.5,16]], .38, 8)));
  S('tongs', G.join(...[-1,1].map(s => G.tube([[s*.9,0,0],[s*1.5,2.4,.3],[s*1.35,7,1.6],[s*.6,12.5,3.4],[0,14.6,4]], t => t < .12 ? .62 : .34, 10))));
  // 包み紙・硬貨
  S('coin', G.lathe([[0,0],[1.0,0],[1.18,.05],[1.2,.16],[1.12,.21],[1.0,.2],[.95,.16],[.3,.16],[.25,.13],[0,.13]], 36));
  // お客様
  S('head', (() => { const g = G.sphere(8, 40, 30); for (let k = 0; k < g.v.length; k += 12) { const z = g.v[k+2]; g.v[k+9] = z > -1 ? clamp(g.v[k]/16+.5, .02, .98) : .02; g.v[k+10] = z > -1 ? clamp(.5-g.v[k+1]/16, .02, .98) : .3; g.v[k+11] = 0; } return g; })());
  S('ball', G.sphere(1, 24, 18)); S('hair', G.xf(G.sphere(8.55, 40, 20, 1.42, Math.PI), X.rx(-.62))); S('long', G.lathe([[7.6,-13],[8.6,-11],[9,-4],[8.7,3],[6,7]], 32)); S('hat', G.join(G.xf(G.sphere(8.7, 36, 16, 1.62, Math.PI), X.rx(-.22)), G.xf(G.lathe([[8.5,0],[9.1,.2],[9.2,1.2],[8.6,1.6]], 36), X.chain(X.t(0, .2, 0), X.rx(-.22)))));
  S('torso', G.lathe([[10.5,-26],[11.5,-14],[12.6,-5],[12,-1.5],[9,.8],[4.2,2],[3.4,3.2]], 40, () => W3, 1, .62)); S('neck', G.lathe([[3.2,0],[3,5]], 20));
  return m;
}
/* 盛り付け用の折り重なった肉 */
function foldRibbon(gl, seed, w, th, cook) {
  const r = rng(seed), n = 22, p = new Float32Array(n*9), f = 1.6+r()*1.3, ph = r()*6; const A = [], B = [], C = [], K = [], Y = [];
  for (let i = 0; i < n; i++) { const t = i/(n-1), x = (t-.5)*7.5, y = Math.sin(t*f*6.28+ph)*Math.max(.18, .95-th*.6), z = Math.cos(t*f*3.1+ph)*.7; for (let c = 0; c < 3; c++) p.set([x+Math.cos(ph)*(c-1)*.3, y+(c-1)*.35*Math.sin(t*5+ph), z+(c-1)*w*.5], i*9+c*3); A.push(w); B.push(th); C.push(cook+(r()-.5)*.12); K.push(0); Y.push(20+seed*3+t*4); }
  const g = stripGeo(n, p, A, B, C, K, Y); return gl.mesh({ v: Array.from(g.v), i: Array.from(g.i) });
}

/* ソースの筋・噴流：点列を太さのあるロープにする */
const SK = 7, RP = 1200, SVB = new Float32Array(RP*(SK+1)*12), SIB = new Uint32Array(RP*SK*6);
function rope(mesh, P, flat) {
  let v = 0, ni = 0; const n = Math.min(P.length, RP-4);
  for (let j = 0; j < n; j++) { const p0 = P[j], a = j && !p0.brk ? P[j-1] : p0, nx = j+1 < n && !P[j+1].brk ? P[j+1] : p0, end = a === p0 || nx === p0, p = flat && !end ? { x: (a.x+nx.x+p0.x*1.4)/3.4, y: (a.y+nx.y+p0.y*1.4)/3.4, z: (a.z+nx.z+p0.z*1.4)/3.4, r: p0.r, k: p0.k } : p0; let t = [nx.x-a.x, nx.y-a.y, nx.z-a.z]; if (V.len(t) < 1e-3) t = [1,0,0]; t = V.norm(t); let x = V.cross([0,1,0], t); if (V.len(x) < .05) x = [1,0,0]; x = V.norm(x); const y = V.cross(t, x), r = p.r*(end ? .45 : 1), c = SAUCE[p.k];
    for (let i = 0; i <= SK; i++) { const w = i/SK*6.2832, C = Math.cos(w)*(flat ? 1.28 : 1), Q = Math.sin(w)*(flat ? .72 : 1), e = end && p0 === a ? -r*.6 : end ? r*.6 : 0; SVB[v] = p.x+x[0]*C*r+y[0]*Q*r+t[0]*e; SVB[v+1] = p.y+x[1]*C*r+y[1]*Q*r+t[1]*e; SVB[v+2] = p.z+x[2]*C*r+y[2]*Q*r+t[2]*e; const N = V.norm(V.add(V.mul(x, C), V.mul(y, Q))); SVB[v+3] = N[0]; SVB[v+4] = N[1]; SVB[v+5] = N[2]; SVB[v+6] = c[0]; SVB[v+7] = c[1]; SVB[v+8] = c[2]; SVB[v+9] = p.x+N[0]*r*1.4; SVB[v+10] = p.y+N[1]*r*1.4; SVB[v+11] = p.z+N[2]*r*1.4; v += 12; }
    if (j && !p0.brk) { const A = (j-1)*(SK+1), B = j*(SK+1); for (let i = 0; i < SK; i++) { SIB.set([A+i, B+i, A+i+1, A+i+1, B+i, B+i+1], ni); ni += 6; } } }
  if (ni) mesh.set(SVB.subarray(0, v), SIB.subarray(0, ni), ni); else mesh.n = 0; mesh.nv = v;
}

/* 唐辛子フレーク：小さな薄片をまとめて1つのメッシュに */
const FKV = new Float32Array(260*4*12), FKI = new Uint32Array(260*6), FKC = [[.42,.018,.008],[.62,.05,.012],[.26,.012,.006],[.66,.24,.05]];
function flakes(mesh, L) { let v = 0, n = 0; const q = Math.min(L.length, 256); for (let i = 0; i < q; i++) { const f = L[i], c = Math.cos(f.a), s = Math.sin(f.a), w = f.s, h = f.s*.62, t = f.t, C = FKC[i%4]; for (const [a, b] of [[-1,-.7],[.8,-1],[1,.8],[-.7,1]]) { FKV.set([f.x+a*w*c-b*h*s, f.y+a*t*w, f.z+a*w*s+b*h*c, -t*c*.7, 1, -t*s*.7, C[0], C[1], C[2], f.x+a, f.y, f.z+b], v); v += 12; } const e = i*4; FKI.set([e,e+1,e+2,e,e+2,e+3], n); n += 6; } if (n) mesh.set(FKV.subarray(0, v), FKI.subarray(0, n), n); else mesh.n = 0; }
