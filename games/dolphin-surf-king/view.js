/* view.js : カメラ・動き・しぶき・天候。game.js の状態を絵にする */
(function (D) {
'use strict';
const { clamp, lerp, sm, damp, rng, V, M, E, R, surf, swellAt, barrelWall, cave, floorH, islandH } = D, G = D.game, S = Math.sin, C = Math.cos, abs = Math.abs;
const W = D.view = { shakeOK: true, ready: false };
const cam = [0, 4, 9], at = [0, 1, -10]; let up = [0, 1, 0], fov = 1.05, sky = D.copySky(D.SKY.day), skyName = 'day', camUnder = false, drops = 0, flash = 0, hitF = 0, spF = 0, goldF = 0, rainF = 0, cavF = 0, exT = 0, vt = 0, wash = 0, bars = 0, introT = 9, joy = 0, fear = 0, armR = 0, cineOn = 0;

// ---------- 読み込み（少しずつ。進み具合を返す） ----------
const SKINS = W.SKINS = [
  { id: 'blue', n: 'ブルー', how: 'はじめから', c: null }, { id: 'pink', n: 'コーラル', how: '1回クリア', c: ['#b8325a', '#ff9bb0'] }, { id: 'white', n: 'スノー', how: 'ノーミスクリア', c: ['#93b4c8', '#f2fbff'] },
  { id: 'black', n: 'ミッドナイト', how: 'ギリギリ回避を1回の冒険で3回', c: ['#090d1c', '#3a4470'] }, { id: 'green', n: 'エメラルド', how: 'むずかしい以上でクリア', c: ['#04553f', '#2fd39a'] }];
let baseD; W.skin = id => { const k = SKINS.find(a => a.id === id) || SKINS[0], m = { ...baseD, c: baseD.c.slice() }; if (k.c) { const a = D.hex(k.c[0]), b = D.hex(k.c[1]); for (let i = 0; i < m.c.length; i += 4) { const r = m.c[i], g = m.c[i + 1], l = m.c[i + 2]; if (l > r * 1.35 && l > .06) { const t = clamp((g - .04) / .2), q = clamp((l / (r + .001) - 1.35) / 1.2); for (let j = 0; j < 3; j++) m.c[i + j] = lerp(m.c[i + j], lerp(a[j], b[j], t), q); } } } R.G.dol = D.upload(m); };
W.load = function* (skin) {
  const g = R.G, O = D.models; yield .04; baseD = O.dolphin(); W.skin(skin); yield .2; const k = O.kid(); for (const n in k) g['k_' + n] = D.upload(k[n]); yield .36;
  let p = .36; for (const n of ['white', 'ham', 'fast', 'meg']) { g[n] = D.upload(O.shark(n)); yield p += .11; }
  g.fish = D.instancer(O.fish(), 130); g.rock = D.instancer(O.rock(), 60); g.log = D.upload(O.log()); g.coral = D.instancer(O.coral(), 90); g.brain = D.instancer(O.brain(), 60); g.ring = D.instancer(O.ring(), 60); g.crystal = D.instancer(O.crystal(), 60); yield .88;
  g.cave = D.upload(O.cave(cave.path, cave.a - 14, cave.b + 14)); g.island = D.upload(O.island(islandH)); const pm = g.palm = D.instancer(O.palm(), 240), r = rng(3); let n = 0; for (let i = 0; i < 3000 && n < 230; i++) { const x = (r() - .5) * 420, s = 5010 + r() * 300, y = islandH(x, s); if (y < 1.6 || y > 34 || r() > (y < 7 ? 1 : .35)) continue; pm.data.set([x, y - .2, -s, .8 + r() * .7, r() * 6.28, 1, -1, r()], n++ * 8); } pm.count = n; yield 1; W.ready = true;
};

// ---------- 粒子 ----------
const N = 1500, px = new Float32Array(N * 14); let pi = 0; const pts = new Float32Array(N * 9);
// [x,y,z,vx,vy,vz,寿命,最大寿命,大きさ,種類,r,g,b,伸び]
function emit(x, y, s, vx, vy, vs, life, size, kind = 0, c = [1, 1, 1], gr = 1) { px.set([x, y, -s, vx, vy, -vs, life, life, size, kind, c[0], c[1], c[2], gr], (pi = (pi + 1) % N) * 14); }
const q = () => Math.random() - .5;
G.fx = {
  splash(x, y, s, p) { const n = Math.min(170, 34 * p + 10), sc = Math.sqrt(p); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = Math.random() * 5 * sc; emit(x + C(a) * sc * .7, y, s + S(a) * sc * .7, C(a) * v, (3 + Math.random() * 9) * sc, S(a) * v + (G.P ? G.P.spd * .45 : 0), .7 + Math.random() * .7 * sc, (.12 + Math.random() * .42) * sc, 0, [1, 1, 1], 1.5); } if (s && G.P && abs(s - G.P.s) < 16) drops = Math.max(drops, clamp(p * .3)); },
  burst(x, y, s, n) { for (let i = 0; i < n; i++) emit(x + q() * 1.6, y + q() * 1.2, s + q() * 3, q() * 4, 1 + Math.random() * 3, q() * 6 + G.P.spd * .3, .8 + Math.random(), .08 + Math.random() * .2, y < surf(x, s) - .5 ? 1 : 0); },
  ring(x, y, s) { for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28; emit(x + C(a) * 1.9, y + S(a) * 1.9, s, C(a) * 4, S(a) * 4, G.P.spd * .8, .6, .5, 2, [1, .6, .12]); } },
  gold(x, y, s, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 4 + Math.random() * 13; emit(x, y + .4, s, C(a) * v, S(a) * v, G.P.spd + q() * 14, .5 + Math.random() * .8, .4 + Math.random() * .8, 2, [1, .55, .1]); } }
};
function particles(dt) {
  let n = 0; const wr = (i, g) => { const t = px[i + 6] / px[i + 7], k = px[i + 9], o = n++ * 9; pts[o] = px[i]; pts[o + 1] = px[i + 1]; pts[o + 2] = px[i + 2]; pts[o + 3] = px[i + 8] * (1 + (1 - t) * px[i + 13]) * 2; pts[o + 4] = px[i + 10] * (g ? t : 1); pts[o + 5] = px[i + 11] * (g ? t : 1); pts[o + 6] = px[i + 12] * (g ? t : 1); pts[o + 7] = Math.min(1, t * 1.6) * (k ? .9 : .7); pts[o + 8] = k; };
  for (let i = 0; i < N * 14; i += 14) { if (px[i + 6] <= 0) continue; px[i + 6] -= dt; const k = px[i + 9]; if (k === 0) { px[i + 4] -= 13 * dt; px[i + 3] *= 1 - .9 * dt; px[i + 5] *= 1 - .7 * dt; } else if (k === 1) { px[i + 4] = damp(px[i + 4], 3, 2, dt); px[i + 3] *= 1 - 2 * dt; px[i + 5] *= 1 - 1.5 * dt; } for (let j = 0; j < 3; j++) px[i + j] += px[i + 3 + j] * dt; if (k < 2 && px[i + 6] > 0) wr(i, 0); }
  const g = n; for (let i = 0; i < N * 14; i += 14) if (px[i + 6] > 0 && px[i + 9] === 2) wr(i, 1); return [n, g];
}
let acc = 0;
function trails(P, dt, wy) {
  acc += dt * 60; const n = Math.floor(acc); acc -= n; if (G.state === 'title') { const w = E.waves[0]; for (let i = 0; w && i < 2; i++) { const x = q() * 160; emit(x, surf(x, w.s0) * .97, w.s0 + w.H * .5, q() * 4, 3 + Math.random() * 6, 6, 1.4, 1 + Math.random() * 2.4, 0, [1, 1, 1], 1.6); } return; } const sp = P.spd / 33;
  for (let i = 0; i < n; i++) {
    if (P.mode === 'surf') { for (const d of [-1, 1, -1, 1]) if (Math.random() < sp) emit(P.x + d * .35, P.y + .05, P.s + .9 - Math.random(), d * (1.5 + Math.random() * 3) * sp, 1.5 + Math.random() * 3.6 * sp, P.spd * .4, .45 + Math.random() * .4, .07 + Math.random() * .13 * sp, 0, [1, 1, 1], 1.6); }
    else if (P.mode === 'under') { if (Math.random() < .55 + (P.dash > 0 ? 1 : 0)) emit(P.x + q() * .5, P.y + .2 + q() * .4, P.s - 1 + q(), q(), 1, P.spd * .3, 1 + Math.random(), .04 + Math.random() * .12, 1); if (P.spin) { const a = E.T * 26; emit(P.x + C(a), P.y + S(a), P.s, 0, 0, P.spd * .5, .7, .16, 1); } }
    else if (Math.random() < .35) emit(P.x + q() * .4, P.y, P.s - 1, q(), -1, P.spd * .6, .5, .12, 0);
    if (P.gold > 0) for (let j = 0; j < 2; j++) emit(P.x + q() * 1.5, P.y + q() * 1.3 + .3, P.s - Math.random() * 2, q() * 3, 1 + q() * 4, P.spd * .7, .3 + Math.random() * .4, .1 + Math.random() * .28, 2, [1, .5 + Math.random() * .25, .08]);
    for (const w of E.waves) { if (w.H < 9 || Math.random() > .75) continue; const x = P.x + q() * (w.H * 2 + 40), z = w.s0 + w.dir * w.H * (w.curl ? .5 : .04); if (abs(z - P.s) > 420) continue; emit(x, surf(x, w.s0) * .97, z, q() * 4, 2 + Math.random() * 7, w.dir * w.H * .1 + q() * 8, 1.1 + Math.random() * 1.1, w.H * (.035 + Math.random() * .06) + .4, 0, [1, 1, 1], 2.2); }
    if (E.barrel && G.inB) { const b = E.barrel; emit(b.x + b.R * .8 + q() * 5, b.R * 1.15 + q() * 3, P.s + 4 + Math.random() * 60, -1 - Math.random() * 3, -4 - Math.random() * 6, 5, .9, .3 + Math.random() * .7, 0, [1, 1, 1], 1.4); const z = b.col + q() * 4; emit(b.x + q() * b.R * 1.5, Math.random() * b.R * 1.5, z, q() * 6, 4 + q() * 9, 30, .8, 2 + Math.random() * 2.4, 0, [1, 1, 1], 1); }
    for (const a of G.sharks) if (a.y > surf(a.x, a.s) - 1.6 && a.kind !== 'white' && Math.random() < .5) emit(a.x + q(), surf(a.x, a.s) + .2, a.s, q() * 3, 2 + Math.random() * 3, a.kind === 'ham' ? 6 : P.spd * .5, .5, .3 + Math.random() * .4);
    const b = G.boss; if (b && b.y > surf(b.x, b.s) - 9) for (let j = 0; j < 2; j++) emit(b.x + q() * 9, surf(b.x, b.s) + .3, b.s + q() * 14, q() * 7, 3 + Math.random() * 8, P.spd * .5, .6, .4 + Math.random() * .7);
  }
}

// ---------- 航跡の帯 ----------
const hist = [], hist3 = [], rb1 = { d: new Float32Array(400 * 6), n: 0, col: [1, 1, 1, .8] }, rb2 = { d: new Float32Array(400 * 6), n: 0, col: [1, .5, .08, -1] };
function strip(r, pts, wid, wt) { let n = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)], c = pts[Math.max(i - 1, 0)]; let dx = b[0] - c[0], ds = b[2] - c[2]; const l = Math.hypot(dx, ds) || 1; dx /= l; ds /= l; const w = wid(a, i / pts.length), f = a[4] ? 0 : wt(a, i / pts.length); for (const e of [-1, 1]) { const x = a[0] + ds * w * e, s = a[2] - dx * w * e; r.d.set([x, r === rb1 ? surf(x, s) + .05 : a[1] + e * w * .25, -s, f, e, a[2]], n++ * 6); } } r.n = n; }
function ribbons(P, dt) {
  if (dt > 0) { const l = hist[hist.length - 1], on = P.mode === 'surf'; if (!l || abs(P.s - l[2]) > .9) hist.push([P.x, 0, P.s, 0, !on]); while (hist.length > 44) hist.shift(); for (const h of hist) h[3] += dt; const m = hist3[hist3.length - 1]; if (!m || abs(P.s - m[2]) > .8) hist3.push([P.x, P.y + .1, P.s, 0, !(P.gold > 0 || (P.mode === 'air' && P.spd > 30))]); while (hist3.length > 26) hist3.shift(); }
  strip(rb1, hist, (a, t) => .34 + (1 - t) * 1.5, (a, t) => sm(0, .5, t) * (1 - sm(.97, 1, t) * .6)); strip(rb2, hist3, (a, t) => .15 + t * .5, (a, t) => t * t * (P.gold > 0 ? 1.1 : .28)); rb2.col = P.gold > 0 ? [1, .5, .08, -1] : [.5, .75, .9, -1];
}

// ---------- イルカと子供 ----------
function pose(x, y, s, yaw, pitch, roll, sc = 1) { return M.chain(M.t(x, y, -s), M.ry(-yaw), M.rx(pitch), M.rz(roll), M.s(sc)); }
const L0 = [-1.33, 2.75];
function dolphin(out, m, ph, amp, bend, wy, gold, main) { out.push({ g: 'dol', m, B: [amp, 0, ph, bend], L: L0, wy, gold, main }); }
function rider(out, m, P, ph, amp, bend, wy, dt, gold) {
  const z = .43, t = (z - L0[0]) / L0[1], f = ph - t * 3.7, a = .05 + t * t, sv = a * S(f), dv = (2 * t * S(f) - 3.7 * a * C(f)) / L0[1];
  joy = damp(joy, P.joy > .25 ? 1 : 0, 6, dt); fear = damp(fear, P.fear > .3 || P.hurt > .2 ? 1 : 0, 6, dt);
  const seat = M.chain(m, M.t(bend * t * t, .205 + sv * amp, z), M.rx(-Math.atan(dv * amp) * .7)), air = P.mode === 'air', acc = clamp((P.spd - 26) / 26), lean = -(.28 + acc * .34 + (P.mode === 'under' ? .4 : 0) + fear * .12 - joy * .25 - (air ? .1 : 0)) + S(ph) * .05, side = clamp(-P.roll * .45, -.35, .35);
  const it = { wy, gold }, tor = M.chain(seat, M.rz(side), M.rx(lean)); out.push({ g: 'k_legs', m: seat, ...it }, { g: 'k_torso', m: tor, ...it });
  out.push({ g: 'k_head', m: M.chain(tor, M.t(0, .63, -.015), M.rx(-lean * .75 + S(ph - .8) * .05 - joy * .15), M.ry(-P.vx * .025), M.rz(-side * .6)), ...it });
  const inv = M.inv(tor); for (const e of [-1, 1]) { const sh = [e * .168, .365, -.02]; let g = M.pt(M.mul(inv, seat), [e * .045, .29, -.42]); if (e > 0 && joy > .01) { const u = [.32, .82 + S(vt * 11) * .05, -.1]; g = V.lerp(g, u, joy); } const d = V.sub(g, sh), l = V.len(d); out.push({ g: 'k_arm', m: M.chain(tor, M.aim(sh, d), M.s(1, 1, l / .385)), ...it }); }
}
const DM = (P) => { let fl = 0, rl = 0, yw = 0; if (P.trick) { const k = P.trick.t / P.trick.dur, e = k * k * (3 - 2 * k) * 6.28318; if (P.trick.d === 'up') fl = e; if (P.trick.d === 'down') fl = -e; if (P.trick.d === 'left') rl = e; if (P.trick.d === 'right') rl = -e; } if (P.spin && P.dash > 0) rl += (1.05 - P.dash) / 1.05 * 12.566; const o = P.mode === 'surf' ? .3 + S(P.ph * .5) * .06 : 0; return M.chain(pose(P.x, P.y + o, P.s, P.yaw + yw, 0, 0), M.rx(P.pitch + fl), M.rz(P.roll + rl)); };

// ---------- 毎フレーム ----------
const cell = (k, j) => { const h = S(k * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); };
W.cut = () => { cineOn = 0; };
W.reset = () => { introT = 0; hist.length = hist3.length = 0; camUnder = false; sky = D.copySky(D.SKY.day); px.fill(0); drops = hitF = flash = 0; wash = 0; W.snap = true; };
W.frame = function (dt, cw, ch, P) {
  const st = G.state, T = E.T, title = st === 'title', wy = surf(P.x, P.s), port = ch > cw; vt += dt; introT += dt;
  // 天候
  const s = P.s; skyName = title ? 'day' : st === 'goal' || G.crest ? 'sunset' : s < 500 ? 'day' : s < 1480 ? 'haze' : s < 2520 ? 'tunnel' : s < 3480 ? 'gray' : 'storm'; D.toward(sky, skyName, 1 - Math.exp(-dt * (skyName === 'sunset' ? 1.5 : .8)));
  const storm = skyName === 'storm'; rainF = damp(rainF, storm ? 1 : skyName === 'gray' ? .35 : 0, 1.4, dt); flash = Math.max(0, flash - dt * 2.6); if (storm && Math.random() < dt * .3) { flash = 1; G.snd('thunder'); } cavF = damp(cavF, P.cave ? 1 : 0, 3, dt); goldF = damp(goldF, P.gold > 0 ? 1 : 0, 5, dt); hitF = Math.max(0, damp(hitF, P.hurt > 0 ? P.hurt : 0, 8, dt)); spF = damp(spF, clamp((P.spd - 29) / 24) * (P.mode === 'surf' || P.mode === 'air' ? 1 : .8) + (P.dash > 0 ? .3 : 0), 5, dt); drops = Math.max(0, drops - dt * .8);
  // カメラ
  const deep = wy - P.y; if (P.mode === 'under' ? deep > 1.7 : P.cave) { if (!camUnder) { camUnder = true; drops = .5; } } else if (camUnder && (P.mode !== 'under' || deep < 1.1)) { camUnder = false; drops = 1; wash = .35; } wash = Math.max(0, wash - dt * 1.6);
  const sp = clamp((P.spd - 24) / 32); let dist = (port ? 7.6 : 6) + sp * 1, hgt = port ? 3.3 : 2.5, c, a, uu = [0, 1, 0], want = lerp(port ? 1.28 : 1.0, port ? 1.6 : 1.5, sp), k = 9;
  if (P.mode === 'air') { dist += 2 + clamp(P.y - wy, 0, 60) * .06; hgt += .8; want += .1; }
  if (P.cave) { dist = 6; hgt = 1.5; }
  const slope = (surf(P.x, s + 5) - surf(P.x, s - 5)) / 10, ax = P.x * .9;
  c = [lerp(P.x, 0, .06) - P.vx * .05, P.y + hgt, s - dist]; a = [P.x + P.vx * .1, P.y + 1.1 + (P.mode === 'surf' ? slope * 9 : clamp(P.vy * .1, -3.6, 2.5)), s + 11];
  if (E.barrel && G.inB) { c[0] = lerp(P.x, E.barrel.x, .35); c[1] = P.y + 2.3; want += .12; uu = [clamp((P.x - E.barrel.x) * -.018, -.2, .2) + .06, 1, 0]; }
  if (G.boss && P.mode !== 'under' && G.boss.st !== 'tail') { dist += 2; c[1] += 1.5; c[2] = s - dist - 1.5; a[0] = lerp(a[0], G.boss.x, .1); want += .06; }
  uu[0] += P.vx * .0035;
  a[1] -= port ? 1.4 : ch < 480 ? 1.3 : 0; // ボタンに隠れないようイルカを少し上に写す
  let cine = false;
  if (title) { const w = .55 + S(vt * .13) * .5; c = [P.x + S(w) * (port ? 5.4 : 4.6), P.y + 1.25 + S(vt * .2) * .25, s + C(w) * (port ? 5.6 : 4.4)]; const kx = port ? 0 : 2.1; a = [P.x + C(w) * kx, P.y + (port ? .5 : .9), s - S(w) * kx]; want = port ? 1.15 : .92; k = 60; }
  else if (st === 'play' && introT < 3.2) { const u = sm(1.7, 3.2, introT), w = lerp(2.75, 0, u); const d2 = lerp(6.2, dist, u); c = [P.x + S(w) * d2, P.y + lerp(1.1, hgt, u) + S(u * 3.14) * 2, s - C(w) * d2]; a = [lerp(P.x, a[0], u), P.y + lerp(2.4, 1.1, u), lerp(s - (port ? .5 : 1.5), a[2], Math.pow(u, port ? 8 : 3))]; want = lerp(.98, want, u); k = 60; }
  else if (G.cine > 0) { if (!cineOn) { cineOn = 1; W.snap = true; } cine = true; const u = 1 - G.cine; c = [P.x + 7 + u * 2, P.y + 4.5 - u, s + 15 + u * 3]; a = [P.x - 1.5, P.y + .5, s - 9]; want = port ? 1.35 : 1.0; k = 30; }
  else if (cineOn) { cineOn = 0; W.snap = true; }
  if (st === 'goal') { const u = sm(1.5, 7, G.endT), w = lerp(0, .62, u); c = [P.x + S(w) * 11, P.y + lerp(3, 2.1, u), s - C(w) * 9.5]; a = [P.x * (1 - u), P.y + lerp(2, 3.2, u), s + 14]; want = port ? 1.25 : 1.0; k = 2.5; } if (st === 'over') { const w = G.endT * .35 + .4; c = [P.x + S(w) * 7, P.y + 3, s - C(w) * 7]; a = [P.x, P.y + .6, s]; k = 3; want = .95; }
  bars = damp(bars, cine || (st === 'play' && introT < 1.9) ? (port ? .04 : .08) : 0, 6, dt);
  // 位置を追従（進行方向は遅れさせない）
  if (W.snap) { cam[0] = c[0]; cam[1] = c[1]; cam[2] = -c[2]; at[0] = a[0]; at[1] = a[1]; at[2] = -a[2]; W.snap = false; W.off = c[2] - s; W.offA = a[2] - s; }
  W.off = damp(W.off ?? -7, c[2] - s, k, dt); W.offA = damp(W.offA ?? 11, a[2] - s, k, dt);
  cam[0] = damp(cam[0], c[0], Math.max(k * .9, 7), dt); cam[1] = damp(cam[1], c[1], P.mode === 'air' || k > 20 ? Math.max(k, 11) : 8, dt); cam[2] = -(s + W.off); at[0] = damp(at[0], a[0], Math.max(k, 8), dt); at[1] = damp(at[1], a[1], Math.max(k * .8, 7), dt); at[2] = -(s + W.offA);
  const cs = -cam[2], cy = surf(cam[0], cs) + barrelWall(cam[0], cs); let under = false;
  if (P.cave) { const [x, y, r] = cave.path(cs), dx = cam[0] - x, dy = cam[1] - y, l = Math.hypot(dx, dy); if (l > r - 1) { cam[0] = x + dx / l * (r - 1); cam[1] = y + dy / l * (r - 1); } under = true; }
  else if (camUnder) { cam[1] = Math.min(cam[1], cy - .75); cam[1] = Math.max(cam[1], floorH(cam[0], cs) + 1); under = true; } else { cam[1] = Math.max(cam[1], cy + (title ? .8 : 1.15)); if (cs > 4990) cam[1] = Math.max(cam[1], islandH(cam[0], cs) + 1.5); }
  fov = damp(fov, want, k > 20 ? 20 : 4, dt); const e = [cam[0], cam[1], cam[2]]; if (W.shakeOK && G.shake > 0) { const h = G.shake * G.shake * .5; e[0] += S(vt * 61) * h; e[1] += S(vt * 73 + 1) * h; uu[0] += S(vt * 53) * h * .06; } up = V.lerp(up, uu, 1 - Math.exp(-5 * dt));

  // 描くもの
  const items = [], gold = goldF * (P.gold > 0 && P.gold < 1.5 ? .5 + .5 * S(vt * 25) : 1), m = M.mul(DM(P), M.s(1.32)), amp = P.mode === 'air' ? .2 : P.mode === 'under' ? .4 : .27, bend = clamp(P.vx * .014, -.3, .3), vis = !(P.inv > 0 && P.inv < 2.1 && st === 'play' && P.hurt <= 0.2 && S(vt * 30) > .55 && G.t > 3 && P.gold <= 0);
  const pw = P.mode === 'air' ? -99 : wy; if (vis || true) { dolphin(items, m, P.ph, amp, bend, pw, gold, true); rider(items, m, P, P.ph, amp, bend, pw, dt, gold); }
  const xs = st === 'play' && G.sonar > 0 ? clamp(G.sonar) : 0, sh = [];
  for (const a of G.sharks) { const w = surf(a.x, a.s); items.push({ g: a.kind === 'ham' ? 'ham' : a.kind, m: pose(a.x, a.y, a.s, a.yaw, a.pitch, a.roll, a.sc), B: [0, a.st === 'leap' ? .3 : .55, a.ph, 0], L: [-3, 6.4], wy: w, jaw: a.st === 'leap' || a.st === 'lunge' ? .3 : 0, x: [1.4, .25, .15] }); if (sh.length < 5 && a.y < w + 1) sh.push([a.x, a.s, abs(S(a.yaw)) > .7 ? -7.4 : 7.4, a.sh * .85]); }
  const b = G.boss; if (b) { const w = surf(b.x, b.s); items.push({ g: 'meg', m: pose(b.x, b.y, b.s, b.yaw, b.pitch, b.roll, b.sc), B: [0, .42, b.ph || 0, 0], L: [-3, 6.4], wy: w, jaw: b.jaw || 0, x: [1.5, .12, .1] }); if (b.y < w + 2) sh.push([b.x, b.s, abs(S(b.yaw)) > .7 ? -27 : 27 * (b.st === 'breach' ? .45 + .4 * clamp(b.t / b.dur) : 1), Math.min(1, b.sh) * .95]); }
  if (G.friends) { const g = st === 'goal'; for (let i = 0; i < 7; i++) { const e2 = i % 2 ? 1 : -1, pr = 2.1 + cell(i, 1) * .7, f = ((vt + cell(i, 2) * pr) % pr) / pr, air = P.mode === 'air' && !g; let x = P.x + e2 * (4.5 + i * 2.3), z = s + 6 + cell(i, 3) * 15 - i * .6, yaw = 0; if (g) { const w = G.endT * .32 + i * .9, rr = 11 + i * 1.6; x = P.x + S(w) * rr; z = s + 12 + C(w) * rr * .55; yaw = w + 1.57; } const w0 = surf(x, z), hh = air ? P.y - w0 : 0, y = w0 + (f < .62 ? S(f / .62 * 3.14159) * 3.2 : -1.2) - .5 + Math.max(0, hh) * .72 * sm(0, 1, G.crestT || 0); dolphin(items, pose(x, y, z, yaw, f < .62 ? C(f / .62 * 3.14159) * .85 : -.3, 0, 1), vt * 9 + i, .28, 0, w0, 0); } }
  for (const o of G.obs) if (o.k === 'log') items.push({ g: 'log', m: M.chain(M.t(o.x, o.y + .05, -o.s), M.ry(o.rot), M.rx(S(T + o.s) * .1), M.s(o.sc)), wy: o.y, x: [.1, .9, 1.2] });
  if (s > cave.a - 260 && s < cave.b + 60 && (under || s < cave.b)) items.push({ g: 'cave', m: M.id(), wy: 0, two: 1, rough: 1 }); if (s > 2900) items.push({ g: 'island', m: M.id(), wy: 0, rough: .6 });
  // 群れ・珊瑚
  const g = R.G, put = (n, ...v) => { const o = g[n]; if (o.count < o.max) o.data.set(v, o.count++ * 8); }; for (const n of ['fish', 'rock', 'coral', 'brain', 'ring', 'crystal']) g[n].count = 0;
  for (const o of G.obs) if (o.k === 'rock' && o.s < s + 900) put('rock', o.x, o.y, -o.s, o.sc, o.rot, 0, -1, 0);
  for (const o of G.rings) if (!o.got && o.s < s + 210) put('ring', o.x, o.y, -o.s, 1 + S(vt * 5 + o.s) * .05, 0, 0, -1, 0);
  if (under || title === false && s > 4800) { for (let n = Math.floor((s - 20) / 9); n < (s + 150) / 9; n++) for (let j = 0; j < 4; j++) { const x = (cell(n, j) - .5) * 130, z = n * 9 + cell(n, j + 9) * 9; if (z > 4870 || (z > 2684 && z < 3256 && abs(x) < 34)) continue; const y = floorH(x, z), k = cell(n, j + 20), sc = 1.2 + cell(n, j + 30) * 2.6; put(k < .55 ? 'coral' : 'brain', x, y - .1, -z, sc, k * 40, k < .55 ? .4 : 0, cell(n, j + 40), k); if (k > .84) put('rock', x + 6, y, -z, sc * 1.3, k * 9, 0, -1, 0); }
    for (let n = Math.floor((s - 10) / 55); n < (s + 130) / 55; n++) { if (P.cave || n * 55 > 4780) break; const x0 = (cell(n, 50) - .5) * 40, h0 = cell(n, 52), y0 = -6 - cell(n, 51) * 14, dir = cell(n, 53) > .5 ? 1 : -1; for (let i = 0; i < 26; i++) { const t = vt * 1.3 + i, x = x0 + ((vt * 2.5 * dir + cell(i, 5) * 14) % 60) + S(t * .7) * .8 - 20 * dir, y = Math.max(y0 + (cell(i, 6) - .5) * 5 + S(t) * .3, floorH(x, n * 55) + 2), z = n * 55 + cell(i, 7) * 11; put('fish', x, y, -z, .75 + cell(i, 8) * .6, -dir * 1.5708, 1, h0 < .33 ? .11 : h0 < .66 ? .55 : .93, cell(i, 9)); } } }
  if (s > 2500 && s < 3260) for (let n = 0; n < 46; n++) { const z = cave.a - 8 + n * 12, [x, y, r] = cave.path(z), w = cell(n, 60) * 6.28; if (z < s - 12) continue; put('crystal', x + C(w) * (r + .9), y + S(w) * (r + .9), -z, 1.1 + cell(n, 61) * 1.3, cell(n, 62) * 6, 0, cell(n, 63) < .5 ? .5 : .85, 0); }
  if (dt > 0) trails(P, dt, wy); const [pn, pg] = particles(dt); ribbons(P, dt);
  const sonR = G.sonar > 0 ? (T - G.sonarT) * 75 : 0;
  W.VP = R.render({ cam: e, at, up, fov, sky, under, flash, caveK: under ? cavF : 0, pl: [P.x, P.y, -P.s], items, inst: [{ g: 'rock', wy: 0, rough: 1 }, { g: 'fish', fish: 1, wy: 0 }, { g: 'coral', wy: 0 }, { g: 'brain', wy: 0 }, { g: 'ring', wy: -99 }, { g: 'crystal', wy: 0 }, ...(s > 3600 ? [{ g: 'palm', two: 1 }] : [])],
    pts, ptn: pn, ptg: pg, ribbons: under ? [rb2] : [rb1, rb2], shadows: sh, goldSea: goldF, sonR, xray: xs, sp: st === 'play' && introT > 2.4 ? spF : 0, gold: goldF, rain: under ? 0 : rainF, hit: hitF, drops: under ? 0 : drops, wash, bars, noSea: P.cave && cavF > .8 }, cw, ch);
  return W.VP;
};
W.project = (p, w, h) => { const m = W.VP; if (!m) return null; const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], q = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return { x: (x / q * .5 + .5) * w, y: (.5 - y / q * .5) * h, f: q > 0 }; };
})(window.DSK);
