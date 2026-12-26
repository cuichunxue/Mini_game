/* game.js : ルール・物理・サメAI・コース進行（描画に依存しない） */
(function (D) {
'use strict';
const { clamp, lerp, sm, damp, rng, E, surf, bigH, barrelWall, barrelOpen, cave, floorH } = D, abs = Math.abs;
const GOAL = 5000, KMH = 3.6;
const DIFF = [
  { n: 'やさしい', hp: 5, sp: .93, lock: 1.25, gap: 1.45, swarm: 2, mul: .8 }, { n: 'ふつう', hp: 3, sp: 1, lock: 1, gap: 1, swarm: 3, mul: 1 },
  { n: 'むずかしい', hp: 3, sp: 1.08, lock: .82, gap: .78, swarm: 4, mul: 1.4 }, { n: '伝説', hp: 2, sp: 1.15, lock: .68, gap: .6, swarm: 5, mul: 2 }];
const TECH = { sky: [20, 3], dive: [10, 1], sonar: [15, 5], dash: [25, 4], jump: [5, .5] };
const nop = () => { }, G = { state: 'title', fx: { splash: nop, burst: nop, ring: nop, gold: nop, foam: nop }, snd: nop, msg: nop, ev: nop, GOAL, DIFF, TECH, slowOK: true };
let P, r, ev, evi;

const wave = (s0, H, dir = 1, o = {}) => { const w = { x0: 0, s0, H: .1, H1: H, hw: 420, dir, curl: dir < 0 ? 1 : 0, B: H * (dir < 0 ? 2.6 : 3.4), F: H * (dir < 0 ? 1.25 : 1.65), c: dir < 0 ? -9 : 9, ...o }; E.waves.push(w); return w; };
const rings = (s, n, gap, f) => { for (let i = 0; i < n; i++) { const [x, y] = f(i / Math.max(1, n - 1), i); G.rings.push({ x, y, s: s + i * gap }); } };
const lane = () => (r() - .5) * 44;
const shark = (kind, o = {}) => { const a = { kind, st: 'lurk', t: 0, x: lane(), y: -14, s: P.s + 130, vx: 0, vy: 0, yaw: 0, pitch: 0, roll: 0, sc: kind === 'fast' ? 1.05 : kind === 'ham' ? 1.25 : 1.3, minD: 99, n: 0, ph: r() * 6, sh: 0, ...o }; G.sharks.push(a); return a; };

// ---- コース ----
function course() {
  const L = [], at = (s, f) => L.push({ s, f }), j = v => (r() - .5) * v, warnWave = (t, s) => { G.msg(t, 'warn', 1.7); G.snd('rumble'); };
  const rock = (s, x, sc, y = 0) => G.obs.push({ k: 'rock', s, x, y, sc, rot: r() * 6, r: sc * .95 });
  const logs = (s, n) => { for (let i = 0; i < n; i++) G.obs.push({ k: 'log', s: s + i * 26 + j(8), x: lane() * .8, y: 0, sc: 1.15, rot: j(1.4), r: 1.7 }); };
  // ZONE 1
  at(0, () => { G.zone(1, '青い大海原'); wave(155, 5); rings(60, 6, 11, t => [Math.sin(t * 3.1) * 9, 0]); G.tip('左右に動いて 光の輪をくぐろう', 4); });
  at(120, () => { wave(P.s + 150, 10); G.tip('波のてっぺんで JUMP！', 4); });
  at(270, () => { logs(350, 4); rings(345, 5, 10, t => [14 * Math.cos(t * 4), -7 - 3 * Math.sin(t * 3)]); G.tip('DIVE で海中へ。指を離すと浮かぶ', 4); });
  at(380, () => { wave(P.s + 150, 12 + r() * 4); rings(P.s + 300, 4, 12, t => [0, 13 + 5 * Math.sin(t * 3.14)]); G.tip('空中でスワイプすると回転技。着水で加速！', 4); });
  // ZONE 2
  at(500, () => { G.zone(2, 'サメの海域'); shark('white', { x: P.x * .5 + j(10) }); G.tip('黒い影と背びれが見えたら よけろ！', 4); });
  at(640, () => shark('ham', { side: r() < .5 ? -1 : 1 }));
  at(730, () => { wave(P.s + 170, 14); logs(P.s + 60, 2); });
  at(840, () => { warnWave('向かい波！ もぐれ！'); wave(P.s + 260, 12, -1); });
  at(950, () => shark('fast', { side: r() < .5 ? -1 : 1 }));
  at(1060, () => { for (let i = 0; i < 5; i++) rock(1150 + i * 32, (i % 2 ? 1 : -1) * (6 + r() * 16), 3.4 + r() * 2); rings(1150, 6, 26, (t, i) => [(i % 2 ? -1 : 1) * 9, 0]); });
  at(1210, () => { shark('white'); shark('white', { s: P.s + 165 }); });
  at(1310, () => { G.msg('サメの群れに囲まれた！', 'danger', 2); for (let i = 0; i < G.df.swarm; i++) shark('fast', { side: i % 2 ? 1 : -1, wait: 1.2 + i * 1.5 * G.df.gap, runs: 1, circ: i }); });
  // ZONE 3
  at(1470, () => { G.zone(3, '巨大波のトンネル'); E.barrel = { a: 1640, b: 1920, x: 0, R: 15, col: 1500, on: 0 }; rings(1560, 5, 14, () => [0, 0]); });
  at(1600, () => G.tip('波の中へ！ 崩れる前に駆け抜けろ', 3));
  at(1935, () => { warnWave('高さ30mの巨大波！ もぐるか飛べ！'); wave(P.s + 330, 30, -1); });
  at(2060, () => { wave(P.s + 190, 30); });
  at(2180, () => { E.barrel = { a: 2300, b: 2545, x: 6, R: 16, col: 2150, on: 0 }; if (r() < .7) shark('white', { s: P.s + 95 }); });
  // ZONE 4
  at(2500, () => { G.zone(4, '海底洞窟'); G.tip('光る洞窟へもぐれ！ 海流に乗って大加速', 5); rings(2620, 8, 11, t => [lerp(P.x, 0, t), lerp(-3, -21, sm(0, .9, t))]);
    rings(2720, 26, 19.5, (t, i) => { const s = 2720 + i * 19.5, c = cave.path(s), a = i * .9; return [c[0] + Math.cos(a) * 3.4, c[1] + Math.sin(a) * 3.4]; });
    for (let i = 0; i < 9; i++) { const s = 2770 + i * 50, c = cave.path(s), a = r() * 6.28; G.obs.push({ k: 'rock', cave: 1, s, x: c[0] + Math.cos(a) * 7, y: c[1] + Math.sin(a) * 7, sc: 2.6 + r() * .9, rot: r() * 6, r: 2.7 }); } for (let i = 0; i < 5; i++) { const s = 2800 + i * 85, c = cave.path(s); G.air.push({ x: c[0], y: c[1], s }); } });
  at(2700, () => { if (!P.cave) { warnWave('高さ50mの超巨大波！'); wave(P.s + 420, 50, -1); } });
  at(2860, () => { if (!P.cave) shark('ham', { side: 1 }); }); at(3000, () => { if (!P.cave) { shark('white'); shark('fast', { side: -1 }); } });
  at(3270, () => { wave(P.s + 210, 26); logs(P.s + 80, 2); });
  // ZONE 5
  at(3500, () => { G.zone(5, 'メガロドン海域'); G.boss = { st: 'shadow', t: 0, x: 0, y: -26, s: P.s - 60, yaw: 0, pitch: 0, roll: 0, sc: 5, jaw: 0, n: 0, minD: 99, sh: 0 }; G.msg('なにか 巨大なものが いる…', 'danger', 3); G.snd('boss'); });
  at(3760, () => { for (let i = 0; i < 3; i++) rock(P.s + 170 + i * 75, lane(), 4 + r() * 2); });
  at(3960, () => { if (E.waves.length < 3) wave(P.s + 230, 32); });
  at(4140, () => rings(P.s + 60, 7, 18, t => [Math.sin(t * 6) * 14, 0]));
  // FINAL
  at(4140, () => { wave(4690, 100, 1, { final: 1, B: 270, F: 170, c: 0 }); });
  at(4270, () => { G.zone(6, '100mの巨大波'); G.msg('逃げるな。巨大波に乗れ！', 'gold', 3); G.snd('rumble'); });
  at(4530, () => { rings(4545, 7, 17, t => [0, 0]); G.tip('頂上で JUMP → 黄金覚醒で突き抜けろ！', 4); });
  L.sort((a, b) => a.s - b.s); return L;
}

G.zone = (n, name) => { G.z = n; G.ev('zone', n, name); G.snd('zone'); };
G.tip = (t, d) => { if (G.tipsOK !== false) G.ev('tip', t, d); };
function award(t, pts, gauge = 0, type = 'good') { pts = Math.round(pts * G.df.mul); G.score += pts; addG(gauge); G.msg(t, type, 1.2, pts); }
function addG(v) { if (P.gold > 0 || !v) return; const a = P.gauge; P.gauge = Math.min(100, P.gauge + v); if (a < 100 && P.gauge >= 100) { G.ev('ready'); G.snd('ready'); } }

G.start = function (diff = 1, seed = (Math.random() * 1e9) | 0) {
  r = rng(seed); G.seed = seed; G.diff = diff; G.df = DIFF[diff]; E.T = r() * 60; E.waves = []; E.barrel = null; E.swell = 1;
  P = G.P = { x: 0, y: 0, s: 0, vx: 0, vy: 0, spd: 26, mode: 'surf', hp: G.df.hp, st: 100, ox: 100, gauge: 0, gold: 0, dash: 0, inv: 2, roll: 0, pitch: 0, yaw: 0, spin: 0, flip: 0, trick: null, combo: 0, cd: { sky: 0, dive: 0, sonar: 0, dash: 0, jump: 0 }, surfT: 0, airT: 0, y0: 0, ph: 0, cave: false, joy: 0, fear: 0, skyT: 0, hurt: 0 };
  Object.assign(G, { state: 'play', t: 0, score: 0, sharks: [], obs: [], rings: [], air: [], boss: null, z: 0, sonar: 0, slow: 0, shake: 0, dodge: 0, combo: 0, comboT: 0, hits: 0, endT: 0, near: 0, friends: 0, crestT: 0, crest: false, cine: 0, techs: {}, done: null,
    best: { spd: 0, jump: 0, ride: 0, dive: 0 }, chase: null });
  G.chase = wave(-88, 40, 1, { H: 40, curl: 1, chase: 1, B: 150, F: 66, c: 23 });
  ev = course(); evi = 0; G.ev('start');
};
G.inp = { x: 0, y: 0, dive: false, jump: 0, dash: 0, sonar: 0, gold: 0, trick: null };
const near = () => { let c = 0, H = 0, best = null; for (const w of E.waves) { if (w.dir < 0 || w.chase) continue; const u = P.s - w.s0, k = u < 0 ? sm(-w.B * .55, -w.B * .1, u) : sm(w.F * .3, 0, u); if (k * w.H > c * H) { c = k; H = w.H; best = w; } } return [c, H, best]; };
G.canSky = () => { const [c, H] = near(); return P.mode === 'surf' && c > .3 && H >= 9 && P.st >= TECH.sky[0] && P.cd.sky <= 0; };
const spend = k => { const [c, cd] = TECH[k], m = P.gold > 0 ? .4 : 1; if (P.st < c * m || P.cd[k] > 0) { if (P.st < c * m) G.ev('tired'); return false; } P.st -= c * m; P.cd[k] = cd * (P.gold > 0 ? .4 : 1); return true; };

function launch(v, name) { P.mode = 'air'; P.vy = v; P.airT = 0; P.y0 = P.y; P.trick = null; P.combo = 0; P.jumpName = name; P.big = v > 45; G.fx.splash(P.x, P.y, P.s, clamp(v / 22, .6, 3)); G.snd(name === 'sky' ? 'sky' : 'jump', v); }
function jump() {
  const [c, H, w] = near(), g = P.gold > 0;
  if (P.mode === 'surf') {
    if (G.canSky()) { P.cd.jump = .5; spend('sky'); P.skyT = 1; let v = 20 + 14 * c * Math.min(H, 30) / 30; if (g) v += 12 + (H > 40 ? 6 : 0); if (w.final) v = g ? 77 : 47; launch(v, 'sky'); if (c > .8) { P.spd += 6; award('パーフェクト天空ジャンプ', 800, 6); } else award('天空ジャンプ', 400, 3); G.techs.sky = 1; }
    else if (spend('jump')) launch((g ? 24 : 16) + clamp((P.spd - 27) * .25, 0, 4), 'jump');
  } else if (P.mode === 'under') { if (P.cave) { P.vy = 12; return; } if (spend('jump')) { P.vy = g ? 34 : 25; P.breach = 1.2; G.fx.burst(P.x, P.y, P.s, 14); G.snd('dive'); } }
  else if (P.mode === 'air' && P.airT < .55 && P.jumpName === 'jump' && P.st >= 20 && P.cd.sky <= 0) { spend('sky'); P.vy = g ? 38 : 27; P.jumpName = 'sky'; P.skyT = 1; G.fx.gold(P.x, P.y, P.s, 10); G.snd('sky'); award('二段・天空ジャンプ', 400, 3); }
}
function doTrick(d) { if (P.mode !== 'air' || P.trick || P.y - surf(P.x, P.s) < 1.2) return; if (P.st < 5) return; P.st -= 5; P.trick = { d, t: 0, dur: P.gold > 0 ? .42 : .55 }; G.snd('trick', P.combo); }
G.hurt = function (why, lose = true) {
  if (P.inv > 0 || G.state !== 'play') return false; if (P.gold > 0) { P.inv = .8; G.shake = .5; G.fx.gold(P.x, P.y, P.s, 30); G.snd('bump'); return false; }
  P.inv = 2.2; P.hurt = 1; P.spd = Math.max(16, P.spd * .55); G.shake = 1; G.combo = 0; P.trick = null; G.fx.splash(P.x, P.y, P.s, 2); G.snd('hit'); if (!lose) { G.msg(why, 'bad', 1.1); return true; }
  G.hits++; P.hp--; G.ev('hp'); G.msg(why, 'bad', 1.3); if (P.hp <= 0) { G.state = 'over'; G.endT = 0; G.ev('over'); G.snd('over'); } return true;
};
function dodge(d, big, name) { // サメの攻撃をかわした評価
  G.dodge++; G.combo++; G.comboT = 6; P.joy = 1; const m = 1 + Math.min(G.combo - 1, 5) * .2;
  if (d < (big ? 5 : 3)) { award('ギリギリ回避！', 1500 * m, 20, 'gold'); P.spd += 5; if (G.slowOK) G.slow = .5; G.near++; G.snd('near'); G.ev('near'); } else award(name || 'サメ回避', 500 * m, 10);
}
// 線分（サメの体）とプレイヤーの距離
function capD(a, half) { const cy = Math.cos(a.pitch || 0), dx = Math.sin(a.yaw) * cy, ds = Math.cos(a.yaw) * cy, dy = Math.sin(a.pitch || 0), px = P.x - a.x, py = P.y + .3 - a.y, ps = P.s - a.s, t = clamp(px * dx + py * dy + ps * ds, -half, half); return Math.hypot(px - dx * t, py - dy * t, ps - ds * t); }

function sharkAI(a, dt) {
  a.t += dt; a.ph += dt * (a.st === 'tired' ? 4 : 9); const ds = a.s - P.s, sy = surf(a.x, a.s), L = G.df.lock; let attack = false;
  if (a.kind === 'white') {
    if (a.st === 'lurk') { a.y = damp(a.y, sy - 12, 2, dt); a.yaw = Math.PI; a.sh = .3; if (ds < 100) { a.st = 'spot'; a.t = 0; G.warn(a); } }
    else if (a.st === 'spot') { a.sh = damp(a.sh, 1, 3, dt); a.y = damp(a.y, sy - 6, 3, dt); a.x += clamp(P.x - a.x, -9 / L * dt, 9 / L * dt); a.x = clamp(a.x, -44, 44); const tc = ds / P.spd; if (tc < 1.0 * L + .1) { a.st = 'leap'; a.t = 0; a.tc = Math.max(.35, tc); a.yT = clamp(P.y, -26, sy + 5); a.y1 = a.y; if (P.y > sy - 3) a.yT = sy + 4.2; G.snd('growl'); a.out = 0; } }
    else if (a.st === 'leap') { const k = a.t / a.tc; attack = true; a.yaw = Math.PI; if (k < 1) { a.y = lerp(a.y1, a.yT, 1 - Math.pow(1 - k, 1.7)); a.pitch = lerp(1.25, 0, k); a.s -= 5 * dt; } else { a.vy = (a.vy || 0) - 22 * dt; a.y += a.vy * dt; a.pitch = damp(a.pitch, -1.1, 3, dt); a.s -= 7 * dt; } if (!a.out && a.y > sy) { a.out = 1; G.fx.splash(a.x, sy, a.s, 2.2); G.snd('splash'); } if (a.out === 1 && k > 1 && a.y < sy) { a.out = 2; G.fx.splash(a.x, sy, a.s, 2.4); } a.sh = 1 - clamp(k); }
    if (ds < -30) a.dead = 1;
  } else if (a.kind === 'ham') {
    if (a.st === 'lurk') { a.st = 'ahead'; a.x = a.side * 62; a.s = P.s + P.spd * 2.7; a.tc = 2.7; G.warn(a); a.tx = P.x; }
    a.y = damp(a.y, (P.mode === 'under' ? clamp(P.y, -16, sy - 1) : sy - .5), 1.6, dt); a.sh = 1; const left = a.tc - a.t; if (left > .75 * L) a.tx = P.x + P.vx * .25; if (left > .5) a.s = P.s + P.spd * left; // 先回り
    const v = left > .15 ? (a.tx - a.x) / left : a.vx; a.vx = clamp(v, -52, 52); a.x += a.vx * dt; a.yaw = Math.atan2(a.vx, 5); a.roll = -a.side * .3; attack = left < .8; if (abs(a.x) > 90 || ds < -40) a.dead = 1;
  } else { // 高速サメ・群れ
    a.sh = .9; a.yaw = 0; const n = a.n;
    if (a.st === 'lurk') { a.st = 'chase'; a.s = P.s - 26; a.x = P.x + a.side * 18; a.runs = a.runs || (G.diff > 1 ? 3 : 2); G.warn(a); a.wait = a.wait || 1.6 * G.df.gap; }
    if (a.st === 'chase') { a.sh = 1; const wob = a.circ != null ? Math.sin(a.t * 1.7 + a.circ * 2) * 5 : 0, tx = P.x + a.side * (11 + (a.circ || 0) * 1.5) + wob, ts = P.s + 4 + (a.circ != null ? Math.cos(a.t * 1.3 + a.circ * 2.1) * 9 : 0); a.x += clamp(tx - a.x, -26 * dt, 26 * dt); a.s += (P.spd + clamp((ts - a.s) * 1.6, -16, 20)) * dt; a.y = damp(a.y, (P.mode === 'under' ? P.y : sy - .9), 2.4, dt); if (P.mode === 'air') a.y = Math.min(a.y, sy - .9); if (a.t > a.wait && abs(ds) < 9) { a.st = 'lunge'; a.t = 0; a.x0 = a.x; a.s1 = a.s - P.s; a.n++; a.tx = P.x + P.vx * .12; a.ty = P.mode === 'air' ? sy + 1 : a.y; G.snd('growl'); G.ev('dir', a.side); } if (ds < -120) { a.st = 'leave'; } }
    else if (a.st === 'lunge') { const w = .42 * L, k = (a.t - w) / .6; a.s = P.s + damp(a.s - P.s, 1.5, 4, dt) + 0; a.sh = 1; if (k < 0) { a.roll = damp(a.roll, a.side * .6, 6, dt); a.x += a.side * 3 * dt; } else { attack = true; a.x = lerp(a.x0 + a.side * 1.5, a.tx - a.side * 15, k); a.y = (surf(a.x, a.s) - .6) * (P.mode === 'under' ? 0 : 1) + (P.mode === 'under' || a.uw ? a.ty : 0); a.yaw = -a.side * .95; a.roll = damp(a.roll, 0, 6, dt); if (k > 1) { a.side *= -1; a.x = a.tx + a.side * 15; if (a.n >= a.runs) { a.st = 'tired'; } else { a.st = 'chase'; a.wait = 1.5 * G.df.gap; } a.t = 0; a.end = 1; } } }
    else { a.s += P.spd * .55 * dt; a.y = damp(a.y, sy - 7, .7, dt); a.sh = damp(a.sh, 0, 1, dt); if (ds < -45) a.dead = 1; } // 疲労・離脱
  }
  if (attack && !a.fin) { a.att = 1; const d = capD(a, 2.4 * a.sc) - .62 * a.sc; a.minD = Math.min(a.minD, d); if (d < 1.0 && !a.bit) { a.bit = 1; if (P.dash > 0 && P.spin) { award('螺旋で突破！', 700, 10); a.dead2 = 1; } else if (!G.hurt('サメに ぶつかった！') && P.gold > 0) award('黄金の突破！', 800); } }
  if (a.att && (a.end || (a.kind !== 'fast' && ds < -7))) { if (!a.bit && G.state === 'play') dodge(a.minD - .4, false); a.att = 0; a.end = 0; a.bit = 0; a.minD = 99; if (a.kind !== 'fast') a.fin = 1; }
}
G.warn = a => { G.ev('warn', a); G.snd('warn'); P.fear = 1; };

function bossAI(b, dt) {
  b.t += dt; const sy = surf(b.x, b.s), ds = b.s - P.s, L = G.df.lock; let att = false; b.sh = 1; b.ph = (b.ph || 0) + dt * 4.5;
  if (b.st === 'shadow') { b.s += (P.spd + 24) * dt; b.x = damp(b.x, P.x * .5, 1, dt); b.y = -20 + b.t * 1.2; b.jaw = 0; if (b.t > 4.2) { b.st = 'cruise'; b.t = 0; b.wait = 2; G.msg('メガロドン出現！', 'danger', 2.4); G.snd('roar'); G.shake = .7; b.side = 1; } }
  else if (b.st === 'cruise') {
    b.x = damp(b.x, P.x + b.side * 19, 1.5, dt); b.s = damp(b.s, P.s + 31, 2.4, dt) + 0; b.y = damp(b.y, surf(b.x, b.s) - 2.4, 2.2, dt); b.yaw = damp(b.yaw, -b.side * .12, 3, dt); b.pitch = damp(b.pitch, 0, 3, dt); b.roll = 0; b.jaw = damp(b.jaw, .12, 2, dt);
    if (P.s > 4395) { b.st = 'tail'; b.t = 0; } else if (b.t > b.wait) { b.n++; b.t = 0; b.bit = 0; b.minD = 99; b.st = b.n % 2 ? 'dive1' : 'side1'; }
  }
  else if (b.st === 'dive1') { b.y -= 34 * dt; b.pitch = damp(b.pitch, -.9, 4, dt); b.s += (P.spd + 12) * dt; if (b.t > .8) { b.st = 'breach'; b.t = 0; b.dur = 1.75; b.x = P.x; b.out = 0; G.ev('bossWarn', '真下から来る！ 左右へよけろ'); G.snd('warn2'); } }
  else if (b.st === 'breach') {
    const k = b.t / b.dur, left = b.dur - b.t; if (left > .85 * L) { b.x += clamp(P.x + P.vx * .3 - b.x, -20 * dt, 20 * dt); } if (left > .25) b.s = P.s + P.spd * left; b.yaw = 0; b.sh = .3 + k;
    if (k < 1) { b.pitch = 1.35; b.y = lerp(-62, sy + 1, Math.pow(k, 2.2)); b.jaw = .75 * sm(.5, .9, k); } else { const u = b.t - b.dur; b.y = sy + 1 + 24 * u - 15 * u * u; b.pitch = lerp(1.35, -.6, sm(0, 1.9, u)); b.jaw = lerp(.75, .1, sm(0, .4, u)); if (b.y < sy - 13) { G.fx.splash(b.x, sy, b.s, 6); endAtt(b); } } att = k > .84; if (!b.out && k > .86) { b.out = 1; G.fx.splash(b.x, sy, b.s, 8); G.snd('roar'); G.shake = .9; }
  }
  else if (b.st === 'side1') { b.y -= 9 * dt; b.s += (P.spd + 6) * dt; if (b.t > .5) { b.st = 'sweep'; b.t = 0; b.dur = 2.1; b.side = b.n % 4 < 2 ? 1 : -1; b.x = b.side * 78; G.ev('bossWarn', (b.side > 0 ? '右' : '左') + 'から来る！ もぐるか飛べ'); G.ev('dir', b.side); G.snd('warn2'); } }
  else if (b.st === 'sweep') { const left = b.dur - b.t; if (left > .4) b.s = P.s + P.spd * left + 1; if (left > .3 * L) b.tx = P.x; b.vx = left > .1 ? (b.tx - b.x) / left : b.vx; b.vx = clamp(b.vx, -60, 60); if (abs(b.vx) < 24) b.vx = -b.side * 24; b.x += b.vx * dt; b.y = damp(b.y, sy - 1.9, 4, dt); b.yaw = -b.side * Math.PI / 2; b.pitch = 0; b.jaw = .5 * sm(1.3, .3, left); att = left < .5; if (left < -1.5) endAtt(b); }
  else if (b.st === 'tail') { const fw = E.waves.find(w => w.final); b.x = damp(b.x, P.x, 1.6, dt); b.s = P.s - lerp(70, 27, sm(0, 4, b.t)); b.y = surf(b.x, b.s) - 1.5; b.yaw = 0; b.pitch = Math.atan((surf(b.x, b.s + 3) - surf(b.x, b.s - 3)) / 6); b.jaw = .35 + .25 * Math.sin(b.t * 6); }
  else if (b.st === 'final') { const u = b.t; b.s += lerp(P.spd * .9, 14, sm(0, 1.5, u)) * dt; b.vy -= 20 * dt; b.y += b.vy * dt; b.pitch = lerp(.9, -1, sm(0, 3.4, u)); b.jaw = lerp(.85, .1, sm(.5, 1, u)); if (b.y < surf(b.x, b.s) - 12) { G.fx.splash(b.x, surf(b.x, b.s), b.s, 8); G.boss = null; G.snd('splash'); return; } }
  if (att) { const d = capD(b, 10.5) - 3.3; b.minD = Math.min(b.minD, d); if (d < 1 && !b.bit) { b.bit = 1; if (!G.hurt('メガロドンの体当たり！') && P.gold > 0) award('黄金の突破！', 1500); } }
}
function endAtt(b) { if (!b.bit) dodge(b.minD - 1, true, 'メガロドン回避'); b.st = 'cruise'; b.t = 0; b.wait = 1.5 * G.df.gap; b.side = b.x > P.x ? 1 : -1; b.roll = 0; b.y = Math.min(b.y, -10); }

G.step = function (dt) {
  if (G.state === 'pause' || G.state === 'title') return; const I = G.inp; E.T += dt; G.t += G.state === 'play' ? dt : 0; const play = G.state === 'play', gold = P.gold > 0;
  // 波
  const sw = E.barrel && P.s > E.barrel.a - 90 && P.s < E.barrel.b ? .28 : P.s < 500 ? 1 : P.s < 1500 ? 1.35 : P.s < 2500 ? 1.15 : P.s < 3500 ? 1.7 : P.s < 4690 ? 2 : 1; E.swell = damp(E.swell, G.state === 'goal' ? .7 : sw, sw < .3 ? 1.3 : .5, dt);
  for (const w of E.waves) {
    if (w.chase) continue; w.H = damp(w.H, w.H1, w.final ? .7 : 1.2, dt); if (w.final) { w.s0 = P.s < 4690 ? 4690 - (4690 - P.s) * .16 : w.s0 + 7 * dt; } else w.s0 += w.c * dt;
    if (w.dir < 0 && !w.done && P.s > w.s0 - w.F * .55 && play) { // 向かい波との衝突
      w.done = 1; const top = surf(P.x, w.s0), dep = P.y; if (P.mode === 'under' && dep < -4 || P.cave) { if (w.H > 20) award('巨大波を もぐって突破！', 700, 10); else award('波の下をくぐった', 300, 5); } else if (P.y > top * .9) award('波を飛び越えた！', 1000, 15); else if (w.H1 > 15) G.hurt('巨大波に のまれた！'); else G.hurt('波に正面衝突！', false);
    }
  }
  E.waves = E.waves.filter(w => w.chase ? w.H > .5 : w.s0 + (w.dir > 0 ? w.F : w.B) > P.s - 260);
  const cw = G.chase; if (cw) { // 背後から追ってくる大波
    const gap = P.s - (cw.s0 + cw.F); cw.s0 += (E.barrel && P.s > E.barrel.a - 60 ? P.spd - 2 : lerp(22, 27, sm(20, 140, gap)) * G.df.sp) * dt; if (P.s - cw.s0 > 230) cw.s0 = P.s - 230; if (P.s > 2560) { cw.H1 = 0; cw.H = damp(cw.H, 0, .5, dt); } G.gap = gap;
    if (gap < 0 && P.mode !== 'air' && play && cw.H > 20) { const u = P.s - cw.s0; if (u < cw.F * .3 && P.y > -9) { if (P.inv <= 0) { G.hurt('巨大波に のまれた！'); } cw.s0 = P.s - 175; P.spd = Math.max(P.spd, 30); P.rode = 0; } else if (u < cw.F * .62) P.rode = 1; } else if (P.rode && gap > 6) { P.rode = 0; award('巨大波から脱出！', 2000, 20, 'gold'); }
    if (cw.H <= .6) G.chase = null; }
  // トンネル
  const b = E.barrel; let inB = false; if (b) {
    if (P.s > b.a - 170 && P.s < b.a + 40) P.x = damp(P.x, clamp(P.x, b.x - 7, b.x + 6), 2.2 * sm(b.a - 170, b.a - 40, P.s), dt);
    inB = P.s > b.a + 12 && P.s < b.b - 6; if (P.s > b.a && !b.on) { b.on = 1; b.col = P.s - 46; b.v = P.spd + 1.5; G.ev('tunnel', 1); G.snd('tunnel'); }
    if (b.on) { b.v = damp(b.v, [35, 36.5, 37, 37.4][G.diff], 1.2, dt); b.col += b.v * dt; if (b.on === 1 && P.s > b.b) { b.on = 2; const g = P.s - b.col; G.ev('tunnel', 0); if (!b.hit) { if (g < 24) award('崩壊直前に脱出！ パーフェクト', 3000, 30, 'gold'); else award('巨大波サーフィン', 2000, 20); } P.spd += 6; G.snd('perfect'); } if (b.on === 1 && P.s - b.col < 5) { b.hit = 1; G.hurt('波のトンネルが崩れた！'); b.col = P.s - 42; b.v = 31; } }
    if (P.s > b.b + 120) E.barrel = null;
  } G.inB = inB;
  if (!play) return after(dt);
  while (evi < ev.length && P.s >= ev[evi].s) ev[evi++].f();
  // 資源
  for (const k in P.cd) P.cd[k] = Math.max(0, P.cd[k] - dt); P.st = Math.min(100, P.st + (gold ? 22 : 13) * dt); P.inv -= dt; P.dash -= dt; P.hurt = Math.max(0, P.hurt - dt); P.joy = Math.max(0, P.joy - dt * .7); P.fear = Math.max(0, P.fear - dt * .5); P.skyT -= dt; P.breach = (P.breach || 0) - dt; G.sonar = Math.max(0, G.sonar - dt); G.shake = Math.max(0, G.shake - dt * 1.6); G.comboT -= dt; if (G.comboT < 0) G.combo = 0;
  if (P.gold > 0) { P.gold -= dt; P.gauge = clamp(P.gold / 8) * 100; if (P.gold <= 0) { P.gauge = 0; G.ev('goldEnd'); } }
  if (I.gold) { if (P.gauge >= 100 && !gold) { P.gold = 8; P.spd = Math.max(P.spd, 46); award('黄金覚醒！', 5000, 0, 'gold'); G.fx.gold(P.x, P.y, P.s, 70); G.snd('gold'); G.ev('gold'); G.shake = .6; G.techs.gold = 1; if (P.mode === 'air') P.vy = Math.max(P.vy, 16); } I.gold = 0; }
  if (I.sonar) { if (spend('sonar')) { G.sonar = 4.5; G.sonarT = E.T; G.snd('sonar'); G.ev('sonar'); G.techs.sonar = 1; } I.sonar = 0; }
  if (I.dash) { if (spend('dash')) { P.dash = 1.05; P.spin = P.mode === 'under' ? 1 : 0; P.spd += gold ? 10 : 9; G.fx.burst(P.x, P.y, P.s, P.mode === 'under' ? 26 : 8); G.snd('dash'); G.ev('dash'); G.techs.dash = 1; } I.dash = 0; }
  if (I.jump > 0) { jump(); I.jump = 0; } if (I.trick) { doTrick(I.trick); I.trick = null; }
  // 速度
  const cap = gold ? 55.5 : 33.33, base = gold ? 50 : (P.dash > 0 ? 33.3 : P.cave ? 32 : inB ? 33 : 27) * (gold ? 1 : G.df.sp); P.spd += P.spd < base ? 9 * dt : -(P.spd - base) * .32 * dt; P.cap = Math.max(cap, (P.cap || cap) - 9 * dt); P.spd = Math.min(P.spd, P.cap); if (P.ox <= 0) P.spd = Math.min(P.spd, 18);
  // 横移動
  const lat = (P.mode === 'air' ? 13 : 18) * (gold ? 1.25 : 1); P.vx = damp(P.vx, I.x * lat, P.mode === 'air' ? 3 : 6, dt); P.x += P.vx * dt; P.s += P.spd * dt;
  if (inB) { P.x = clamp(P.x, b.x - b.R * .82, b.x + b.R * .62); if (abs(P.x - b.x) > b.R * .3 && P.mode === 'surf') P.vx -= (P.x - b.x) * .9 * dt; } else P.x = damp(P.x, clamp(P.x, -44, 44), 4, dt);
  const wy = surf(P.x, P.s) + barrelWall(P.x, P.s), fy = floorH(P.x, P.s), slope = (surf(P.x, P.s + 1) - surf(P.x, P.s - 1)) / 2;
  const cp = P.s > cave.a - 6 && P.s < cave.b ? cave.path(P.s) : null; if (cp && !P.cave && Math.hypot(P.x - cp[0], P.y - cp[1]) < cp[2] + 1 && P.s < cave.a + 14) { P.cave = true; G.ev('cave', 1); G.snd('cave'); } if (P.cave && !cp) { P.cave = false; P.vy = 14; G.ev('cave', 0); award('海底洞窟 突破！', 3000, 25, 'gold'); G.techs.cave = 1; }
  if (P.mode === 'surf') {
    P.y = damp(P.y, wy, 22, dt); P.vy = slope * P.spd; P.ox = Math.min(100, P.ox + 60 * dt); P.spd -= clamp(slope, -1.4, 1) * (slope < 0 ? 15 : 8) * dt; P.spd = Math.max(P.spd, gold ? 42 : 21);
    let ride = false; for (const w of E.waves) { const u = (P.s - w.s0) * w.dir; if (w.dir > 0 && w.H > 8 && u > 2 && u < w.F * .8) ride = w; } G.ride = !!ride || inB; if (ride || inB) { P.surfT += dt; G.best.ride = Math.max(G.best.ride, ride ? bigH(ride, P.x, P.s) : 30); if (ride && !ride.paid && P.surfT > .55) { ride.paid = 1; award('巨大波サーフィン', 2000, 20); P.spd += 4; G.techs.wave = 1; } } else P.surfT = 0;
    if (near()[2]) G.best.ride = Math.max(G.best.ride, wy);
    const fw = E.waves.find(w => w.final); if (fw && !G.crest && P.s > fw.s0 - 4) { crest(false); launch(20, 'sky'); }
    if ((I.dive || I.y < -.75) && !inB && !(fw && P.s > fw.s0 - 235) && P.cd.dive <= 0 && spend('dive')) { P.mode = 'under'; P.vy = -17; G.fx.splash(P.x, P.y, P.s, .9); G.snd('dive'); G.techs.dive = 1; }
    P.pitch = damp(P.pitch, Math.atan(slope) * .92, 9, dt);
  } else if (P.mode === 'under') {
    P.ox = Math.max(0, P.ox - (gold ? 2.5 : P.cave ? 4 : 6.5) * dt); const deep = Math.min(wy - P.y, -P.y), max = gold ? 50 : 30; let tv = P.ox <= 0 ? 14 : I.dive ? -17 : abs(I.y) > .18 ? I.y * 15 : P.cave ? 0 : 6.5; const fwv = E.waves.find(w => w.final); if (fwv && P.s > fwv.s0 - 235) { P.y = damp(P.y, wy, 4, dt); tv = 20; } if (deep > max) tv = Math.max(tv, 3); if (P.breach > 0) tv = Math.max(P.vy, 16); else P.vy = damp(P.vy, tv, 5, dt); P.y += P.vy * dt;
    G.best.dive = Math.max(G.best.dive, deep); if (P.ox <= 0 && !P.gasp) { P.gasp = 1; G.msg('息つぎが必要！', 'bad', 1.4); G.snd('bump'); } if (P.ox > 40) P.gasp = 0;
    if (P.cave) { const dx = P.x - cp[0], dy = P.y - cp[1], q = Math.hypot(dx, dy); if (q > cp[2]) { P.x = cp[0] + dx / q * cp[2]; P.y = cp[1] + dy / q * cp[2]; P.vx *= .8; } } else if (P.y < fy + 1.6) { P.y = fy + 1.6; P.vy = Math.max(P.vy, 0); }
    if (!P.cave && P.y >= wy - .15) { if (P.vy > 10) { launch(P.vy + (P.breach > 0 ? 0 : 2), P.breach > 0 ? 'sky' : 'jump'); P.y0 = wy; } else { P.mode = 'surf'; G.fx.splash(P.x, wy, P.s, .7); G.snd('surface'); } P.breach = 0; }
    if (fwv && !G.crest && P.s > fwv.s0 - 4) { crest(false); launch(24, 'sky'); }
    P.pitch = damp(P.pitch, clamp(P.vy / 26, -.9, .9), 7, dt); G.ride = false;
  } else {
    P.airT += dt; const fall = P.vy < 0; P.vy -= (P.big ? (I.dive ? 60 : 30) : fall ? (I.dive ? 60 : 25) : 20) * dt; P.vy = Math.max(P.vy, -52); P.y += P.vy * dt; P.ox = Math.min(100, P.ox + 60 * dt); G.ride = false; if (inB) { const top = 24; if (P.y > top) { P.y = top; P.vy = Math.min(P.vy, 0); } }
    G.best.jump = Math.max(G.best.jump, P.y - P.y0); P.pitch = damp(P.pitch, clamp(P.vy / 34, -.95, .85), 5, dt);
    const fw = E.waves.find(w => w.final); if (fw && !G.crest && P.s > fw.s0 - 4) crest(true);
    if (P.trick) { const q = P.trick; q.t += dt; if (q.t >= q.dur) { P.combo++; award(({ up: 'バックフリップ', down: 'フロントフリップ', left: '左スピン', right: '右スピン' })[q.d] + (P.combo > 1 ? ' ×' + P.combo : ''), 300 * P.combo, 5); P.trick = null; P.joy = 1; } }
    if (P.y <= wy && P.airT > .12) { const pow = clamp(-P.vy / 20, .5, 3.2); G.fx.splash(P.x, wy, P.s, pow); G.snd('splash', pow); G.shake = Math.max(G.shake, pow * .18);
      if (P.trick && P.trick.t > .16 && P.trick.t < P.trick.dur * .8) { P.trick = null; P.spd *= .68; G.msg('着水失敗…', 'bad', 1); G.shake = .5; } else { P.trick = null; if (P.combo) { P.spd += 3 + P.combo * 2; G.msg('着水成功！ 加速', 'good', .9); G.snd('perfect'); } if (P.jumpName) award('ジャンプ成功', 100, 3); } P.combo = 0; P.jumpName = '';
      if (I.dive || P.vy < -40) { P.mode = 'under'; P.vy = Math.max(P.vy * .5, -22); P.cd.dive = 1; } else P.mode = 'surf'; P.y = wy; }
  }
  P.roll = damp(P.roll, -I.x * .55 + (inB ? clamp((P.x - b.x) / b.R, -.8, .8) * .8 : 0), 6, dt); P.yaw = damp(P.yaw, P.vx / 34, 7, dt); P.ph += dt * (5 + P.spd * .2) * (P.mode === 'air' ? .45 : 1);
  if (P.dash <= 0) P.spin = 0;
  // 拾う・ぶつかる
  for (const q of G.rings) { if (q.got || q.s < P.s - 3) continue; if (q.s < P.s + 160 && !q.fix) { q.fix = 1; q.surf = q.y === 0; } if (q.surf) q.y = surf(q.x, q.s) + barrelWall(q.x, q.s) + .8; if (abs(q.s - P.s) < 1.6 && Math.hypot(q.x - P.x, q.y - P.y - .4) < 3) { q.got = 1; G.score += 50; addG(1.5); P.spd += 1.6; P.joy = .7; G.fx.ring(q.x, q.y, q.s); G.snd('ring'); } }
  for (const q of G.air) if (!q.got && abs(q.s - P.s) < 2 && Math.hypot(q.x - P.x, q.y - P.y) < 6) { q.got = 1; P.ox = Math.min(100, P.ox + 40); G.snd('ring'); G.fx.burst(q.x, q.y, q.s, 16); }
  for (const q of G.obs) { if (q.k === 'log') q.y = surf(q.x, q.s); if (q.hit || abs(q.s - P.s) > q.r + 1.5) continue; const dy = q.k === 'log' ? abs(P.y - q.y) / 1.1 : q.cave ? abs(P.y - q.y) / 1.35 : Math.max(0, P.y - q.sc * 1.05); if (Math.hypot(q.x - P.x, q.s - P.s, dy) < q.r + .55) { q.hit = 1; if (G.hurt(q.k === 'log' ? '流木に ぶつかった' : '岩に ぶつかった', false)) P.vx = (P.x < q.x ? -1 : 1) * 16; } }
  for (const a of G.sharks) sharkAI(a, dt); G.sharks = G.sharks.filter(a => !a.dead && a.s > P.s - 150); if (G.boss) bossAI(G.boss, dt);
  if (P.s % 1 < P.spd * dt) { G.rings = G.rings.filter(q => !q.got && q.s > P.s - 8); G.obs = G.obs.filter(q => q.s > P.s - 40); G.air = G.air.filter(q => !q.got && q.s > P.s - 9); }
  P.spd = Math.min(P.spd, P.cap); G.best.spd = Math.max(G.best.spd, P.spd * KMH); G.score += P.spd * dt * .8;
  if (P.s >= GOAL && G.state === 'play') { G.state = 'goal'; G.endT = 0; E.waves = E.waves.filter(w => w.final); if (G.boss) G.boss = null; G.sharks = []; award('島に到達！', 20000, 0, 'gold'); if (!G.hits) award('ノーミスクリア', 10000, 0, 'gold'); P.trick = null; G.ev('goal'); G.snd('goal'); }
};
// 実時間を受けとり、スローモーションと演出の時間を進める
G.update = function (dt) {
  let k = 1; if (G.cine > 0) { k = .5; G.cine = Math.max(0, G.cine - dt / 1.7); } if (G.crest && !(G.cine > .75)) G.crestT = Math.min(1, G.crestT + dt * .6); if (G.slow > 0) { G.slow -= dt; k = Math.min(k, .35); }
  dt *= k; const n = Math.max(1, Math.ceil(dt / .0175)); for (let i = 0; i < n; i++) G.step(dt / n); return dt;
};
function crest(jumped) { // 100mの波の頂上
  G.crest = true; const b = G.boss, ok = jumped || P.gold > 0 || P.dash > 0; G.friends = 1; G.ev('crest'); G.snd('crest');
  if (b) { b.st = 'final'; b.t = 0; b.s = P.s - 25; b.x = P.x + (ok ? 5 : 1); b.y = surf(b.x, b.s) + 1; b.vy = 26; G.fx.splash(b.x, b.y, b.s, 8); G.snd('roar'); G.shake = 1; if (!ok) G.hurt('メガロドンに 追いつかれた！'); }
  if (G.state === 'play') { award('メガロドン突破！', 10000, 0, 'gold'); if (G.slowOK) G.cine = 1; }
}
function after(dt) { // 結果画面へ向かう演出中
  G.endT += dt; P.ph += dt * 5; P.joy = G.state === 'goal' ? 1 : 0; G.shake = 0; P.hurt = 0; P.gold = 0; const goal = G.state === 'goal', wy = surf(P.x, P.s); G.ride = false; P.trick = null;
  if (P.mode === 'air' && P.y > wy) { P.vy -= 24 * dt; P.y += P.vy * dt; if (P.y <= wy) { P.mode = 'surf'; G.fx.splash(P.x, wy, P.s, 1.4); G.snd('splash', 1); } } else { P.mode = 'surf'; P.y = damp(P.y, wy + .06, 5, dt); }
  P.spd = damp(P.spd, goal ? clamp((5016 - P.s) * .5, 0, 16) : 3.5, goal ? 3 : 1.6, dt); P.s += P.spd * dt; P.vx = 0; P.x = damp(P.x, goal ? 0 : P.x, .8, dt); P.roll = damp(P.roll, 0, 3, dt); P.yaw = damp(P.yaw, 0, 3, dt); P.pitch = damp(P.pitch, P.mode === 'air' ? clamp(P.vy / 34, -.9, .8) : 0, 4, dt);
  for (const a of G.sharks) { a.y -= 3 * dt; a.sh *= .97; } if (G.boss) { G.boss.y -= 12 * dt; G.boss.pitch = -.5; }
}
D.game = G;
})(window.DSK);
