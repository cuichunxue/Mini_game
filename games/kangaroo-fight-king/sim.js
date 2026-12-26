/* (c) 2026 Sai. All rights reserved. https://cuichunxue.github.io/Mini_game/terms.html */
/* ===== 試合の中身: 立ち回り・攻防・AI・ダウン（描画から独立。単位はm・秒） ===== */
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const angd = (a, b) => { let d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
const GRAV = 19, RING = 2.95, ATK = {
  punch: { su: .075, ac: .08, rec: .17, cost: 7, reach: 1.16, dmg: 5, cone: .62 },
  kick: { su: .42, ac: .13, rec: .30, miss: .64, cost: 24, reach: 1.55, dmg: 24, cone: .40 } };
const RUSH = { T0: .42, STEP: .088, N: 8, KICK: .16, END: .6 }; RUSH.TK = RUSH.T0 + RUSH.STEP * RUSH.N + RUSH.KICK;
const DIFF = [{ n: 'やさしい', L: -.18, hp: .8, up: .7 }, { n: 'ふつう', L: 0, hp: 1, up: 1 }, { n: 'つよい', L: .15, hp: 1.2, up: 1.15 }];
const STAGES = [
  { name: 'ジョーイ', en: 'JOEY', style: 'aggr', L: .12, pal: 1, venue: 0, up: .35, tag: '元気いっぱいの新人', tip: '大ぶりのキックを、横に回りこんでかわそう' },
  { name: 'ブーマー', en: 'BOOMER', style: 'def', L: .32, pal: 2, venue: 0, up: .5, tag: '鉄壁のガード職人', tip: 'ガードはキックで崩せる' },
  { name: 'ロキシー', en: 'ROXY', style: 'cnt', L: .52, pal: 3, venue: 1, up: .5, tag: 'カウンターの名手', tip: 'むやみに打つと反撃される。空振りを待とう' },
  { name: 'ダスティ', en: 'DUSTY', style: 'aggr', L: .72, pal: 4, venue: 1, up: .65, tag: '裏通りの暴れん坊', tip: '連打が激しい。ガード直後の反撃がチャンス' },
  { name: 'キング・ロー', en: 'KING ROO', style: 'mix', L: .95, pal: 5, venue: 2, hp: 125, up: .85, tag: '無敗の現チャンピオン', tip: '戦い方を次々に変える。最後まで気を抜くな' }];
let G = { phase: 'menu', P: null, E: null }, ATKID = 0; const EV = []; const ev = (k, d = {}) => EV.push([k, d]);
const newIt = () => ({ f: 0, s: 0, punch: 0, kick: 0, guard: 0, dodge: null, kickHold: 0, special: 0 });
function mkF(id, x, z, yaw, hp) {
  return { id, x, z, y: 0, vx: 0, vz: 0, vy: 0, yaw, hp, maxhp: hp, ghost: hp, st: 100, state: 'idle', t: 0, su: .1, ac: .1, recDur: 0, recAt: 0, act: false, atkId: 0, atkDone: false, atkHit: false, hand: 0, guardT: 0, stun: 0, inv: 0, counterT: 0, combo: 0, comboT: 0, charge: 0,
    rot: 0, spin: 0, ka: 0, time: rnd(0, 9), flash: 0, recBonus: 0, rest: false, win: false, mf: 0, ms: 0, ai: null, dummy: false, canCharge: false, sp: 0, spFull: false, chain: 0, chainT: 0, fin: '', rn: 0, rHit: false, rMiss: false, rFin: false, post: 0, downs: 0, rise: 0, hurt: 0, hx: 0, hs: 0, tough: .4, dk: 0 };
}
const dir = f => [Math.sin(f.yaw), Math.cos(f.yaw)], dist = () => Math.hypot(G.E.x - G.P.x, G.E.z - G.P.z);
const push = (f, a, v) => { f.vx = Math.sin(a) * v; f.vz = Math.cos(a) * v; };
function gainSP(f, v) { if (G.mode === 'fly' || f.dummy) return; f.sp = Math.min(100, f.sp + v); if (f.sp >= 100 && !f.spFull) { f.spFull = true; ev('ready', { f }); } }
function startAtk(f, type, v) {
  const A = ATK[type], cc = f.chainT > 0 ? f.chain : 0;
  Object.assign(f, { state: type, t: 0, act: false, atkDone: false, atkHit: false, atkId: ++ATKID, charge: 0, recDur: 0, recAt: 0, recBonus: 0, dk: 0 });
  f.fin = type === 'punch' && cc >= 2 ? 'upper' : type === 'kick' && cc >= 1 ? 'chain' : ''; if (v && f.fin !== 'chain') f.fin = v;
  f.ac = f.fin === 'drop' ? .42 : f.fin === 'flip' ? .24 : A.ac; let m = 1;
  if (f.counterT > 0) m = .55; else f.st -= A.cost;
  if (type === 'punch' && cc >= 1) m *= f.fin === 'upper' ? 1.3 : .8; if (f.fin === 'chain') m *= .5; if (f.ai && type === 'punch') m *= lerp(1.7, 1, f.ai.L);
  f.su = A.su * m; if (f.fin === 'drop') { f.su = .24; f.st -= 8; } if (f.fin === 'flip') { f.su = .08; f.inv = Math.max(f.inv, .22); f.st = Math.max(0, f.st + 6); }
  if (type === 'punch') f.hand ^= 1; ev('start', { f, type });
}
function startRush(f) { Object.assign(f, { sp: 0, spFull: false, state: 'rush', t: 0, rn: 0, rHit: false, rMiss: false, rFin: false, inv: .55, vx: 0, vz: 0, hand: 0, fin: '' }); ev('rush', { f }); }
function startDodge(f, o, d) { // d: [前, 横]
  const a = Math.atan2(o.x - f.x, o.z - f.z), l = Math.hypot(d[0], d[1]) || 1, F = d[0] / l, S = d[1] / l; f.state = 'dodge'; f.t = 0; f.df = F; f.ds = S; f.vx = (Math.sin(a) * F + Math.cos(a) * S) * 6.6; f.vz = (Math.cos(a) * F - Math.sin(a) * S) * 6.6; f.inv = .24; f.st -= 12; ev('dodge', { f }); }
const stat = (f, k, n = 1) => { const s = G.stats && G.stats[f.id]; if (s) s[k] += n; };
function perfect(d, a) { d.counterT = 1.5; d.st = Math.min(100, d.st + 30); gainSP(d, 25); G.slow = .5; stat(d, 'dodge'); ev('perfect', { f: d, a }); }
const setHit = (d, st, a, v, vy) => { d.state = 'hit'; d.t = 0; d.stun = st; push(d, a, v); if (vy) { d.vy = vy; d.y = Math.max(d.y, .01); } };
function tryHit(a, d) {
  if (a.atkDone || d.state === 'ko' || d.state === 'down' || d.state === 'rise') return; const A = ATK[a.state], dx = d.x - a.x, dz = d.z - a.z, D = Math.hypot(dx, dz), reach = a.fin === 'drop' ? 1.75 : a.fin === 'flip' ? 1.35 : a.fin === 'upper' ? 1.22 : A.reach;
  const off = Math.abs(angd(a.yaw, Math.atan2(dx, dz)));
  if (D > reach) return; if (off > A.cone + (D < .9 ? .25 : 0)) { if (!a.side && a.state === 'kick' && d.id === 0 && !d.dummy) { a.side = a.atkId; } return; } if (d.y > (a.fin === 'flip' ? 1.6 : .55)) return;
  a.atkDone = true; const kick = a.state === 'kick', k = a.yaw, hit = { a, d, kick, x: a.x + dx * .62, z: a.z + dz * .62, y: a.fin === 'upper' ? 1.45 : kick ? 1.02 : 1.28 };
  if (d.inv > 0) { perfect(d, a); return; }
  if (d.state === 'guard' && Math.abs(angd(d.yaw, Math.atan2(-dx, -dz))) < 1.2) {
    if (d.guardT < (kick ? .18 : .13)) { a.atkHit = true; a.state = 'stunned'; a.stun = .85; a.t = 0; a.act = false; push(a, k, -2.4); gainSP(d, 25); d.counterT = 1.3; G.hitstop = .12; G.slow = .4; stat(d, 'just'); ev('just', hit); return; }
    a.atkHit = true; a.recBonus = kick ? .12 : 0; gainSP(a, 3); stat(a, 'guarded'); d.st -= kick ? 26 : 9; d.hp = Math.max(1, d.hp - (kick ? 4 : 0)); push(d, k, kick ? 3.6 : 1.5); G.hitstop = .05; ev('guard', hit);
    if (d.st <= 0) { d.st = 0; d.state = 'exhaust'; d.stun = 1.3; d.t = 0; ev('break', { f: d }); } return;
  }
  a.atkHit = true; let m = 1; if (a.counterT > 0) { m = 1.8; a.counterT = 0; hit.counter = 1; } d.flash = .14;
  if (G.mode === 'fly') {
    if (!kick) { setHit(d, .2, k, 1.9); G.hitstop = .04; ev('punch', hit); return; }
    const acc = clamp(1 - Math.abs(D - 1.22) / .6, 0, 1), pw = (.45 + .85 * acc) * (1 + a.charge * .9); hit.acc = acc; hit.pw = pw; d.hp = 0; d.state = 'ko'; d.t = 0; d.rot = 0; d.rest = false; d.ka = k; push(d, k, (5.8 + 8.6 * pw) * 1.58); d.vy = (5.6 + 2.8 * Math.min(pw, 1.7)) * 1.58; d.spin = 10 + pw * 4;
    G.fly.launched = true; G.fly.x0 = a.x; G.fly.z0 = a.z; G.phase = 'ko'; G.koT = 0; G.winner = a; a.win = true; G.koKick = true; G.hitstop = .3; G.slow = .9; stat(a, 'kHit'); ev('launch', hit); return;
  }
  const dmg = A.dmg * m * (kick ? 1 + a.charge * .5 : 1) * (a.fin === 'upper' ? 2 : a.fin === 'chain' ? 1.2 : a.fin === 'drop' ? 1.15 : a.fin === 'flip' ? .8 : 1);
  d.hp -= dmg; hit.dmg = dmg; stat(a, kick ? 'kHit' : 'pHit'); d.hurt = Math.min(1, d.hurt + dmg / 130); d.hs = Math.sign(Math.sin(a.hand ? 1 : -1)); if (a.chainT <= 0) a.chain = 0; a.chain++; a.chainT = .6; hit.chain = a.chain; stat(a, 'max', 0); if (G.stats) G.stats[a.id].max = Math.max(G.stats[a.id].max, a.chain); hit.fin = a.fin; gainSP(a, kick ? 16 : 7); gainSP(d, dmg * .9); G.cheer = Math.min(1, G.cheer + (kick ? .5 : .15));
  if (d.hp <= 0) { knock(a, d, kick || a.fin === 'upper', hit); return; }
  if (a.fin === 'drop') { setHit(d, .95, k, 9.5, 3.6); d.combo = 0; a.vx *= -.12; a.vz *= -.12; G.hitstop = .22; G.slow = .35; }
  else if (a.fin === 'flip') { setHit(d, 1.05, k, 2.2, 7.8); d.combo = 0; G.hitstop = .16; G.slow = .4; }
  else if (a.fin === 'upper') { setHit(d, .8, k, 2.6, 5.6); d.combo = 0; G.hitstop = .16; }
  else if (!kick) { d.combo++; d.comboT = .9; setHit(d, Math.max(.1, .3 - .07 * d.combo), k, 1.4 + .6 * d.combo); if (d.combo >= 4) { push(d, k, 4.3); d.stun = .2; d.combo = 0; } G.hitstop = .07; }
  else { setHit(d, .65, k, 7 * (1 + a.charge * .3), 3); d.combo = 0; G.hitstop = .19; }
  ev(kick ? 'kick' : a.fin === 'upper' ? 'upper' : 'punch', hit);
}
/* 体力ゼロ: 1回目はダウン（10カウント）、2回目でKO。最後がキックなら場外へ */
function knock(a, d, big, hit) {
  const fin = d.downs >= 1 || G.phase !== 'fight', out = fin && hit.kick && G.phase === 'fight'; Object.assign(d, { state: fin ? 'ko' : 'down', t: 0, rot: 0, rest: false, hp: 0, ka: a.yaw, rise: 0, y: Math.max(d.y, .01) });
  push(d, a.yaw, out ? 11 : big ? 6.4 : 3.6); d.vy = out ? 8.2 : big ? 5.2 : 3.4; d.spin = out ? 11 : big ? 8.5 : 0; d.out = out; d.downs++; stat(a, 'kd'); d.combo = 0; hit.out = out; hit.big = big; hit.last = fin; G.hitstop = big ? .28 : .16; G.slow = fin ? 1.3 : .8; G.cheer = 1;
  if (G.phase === 'menu') { G.demoT = 2.6; return; }
  if (fin) { a.win = true; G.winner = a; G.koKick = big; G.phase = 'ko'; G.koT = 0; ev('ko', hit); } else { G.count = { f: d, t: -1.5, n: 0, done: false }; a.state = 'idle'; a.recDur = a.recAt = 0; a.act = false; a.fin = ''; ev('down', hit); }
}
function rushHit(f, o, i) { f.hand = i & 1; o.state = 'hit'; o.t = 0; o.stun = 1.5; o.hp = Math.max(1, o.hp - 3); o.flash = .07; o.x += Math.sin(f.yaw) * .02; o.z += Math.cos(f.yaw) * .02; o.hurt = Math.min(1, o.hurt + .03); G.hitstop = .025; G.cheer = Math.min(1, G.cheer + .1); stat(f, 'pHit'); ev('rhit', { a: f, d: o, i, x: lerp(f.x, o.x, .65), z: lerp(f.z, o.z, .65), y: 1.15 + rnd(-.25, .25) }); }
function rushFin(f, o) {
  const hit = { a: f, d: o, kick: true, fin: 'rush', dmg: 20, x: lerp(f.x, o.x, .7), z: lerp(f.z, o.z, .7), y: 1.05 }; o.hp -= 20; stat(f, 'kHit'); if (o.hp <= 0) { knock(f, o, true, hit); return; }
  setHit(o, .85, f.yaw, 8.6, 4.2); o.combo = 0; o.flash = .12; G.hitstop = .22; gainSP(o, 12); ev('kick', hit);
}
const hopIn = (f, inside) => { const L = RING; let hit = 0; if (Math.abs(f.x) > L) { hit = 1; f.x = Math.sign(f.x) * L; f.rx = Math.sign(f.x); f.rz = 0; } if (Math.abs(f.z) > L) { hit = 1; f.z = Math.sign(f.z) * L; f.rx = 0; f.rz = Math.sign(f.z); } return hit; };
function flyPhys(f, dt) {
  f.t += dt; f.x += f.vx * dt; f.z += f.vz * dt; f.vy -= GRAV * dt; f.y += f.vy * dt; if (f.y > 0) f.rot += f.spin * dt;
  const over = f.out && Math.max(Math.abs(f.x), Math.abs(f.z)) > RING + .35, gy = over ? -1.05 : 0;
  if (f.y <= gy) { f.y = gy; const v = Math.hypot(f.vx, f.vz); if (f.vy < -2.6) { ev('thud', { x: f.x, z: f.z, y: gy, v: -f.vy }); f.vy *= -.40; f.vx *= .68; f.vz *= .68; f.spin *= .6; } else { f.vy = 0; const k = v > 1e-3 ? Math.max(0, v - 9 * dt) / v : 0; f.vx *= k; f.vz *= k; if (v > 1.2 && Math.random() < .4) ev('dust', { x: f.x, z: f.z, y: gy }); const tg = Math.PI / 2 + TAU * Math.round((f.rot - Math.PI / 2) / TAU); f.rot += (tg - f.rot) * Math.min(1, dt * 11); } }
  if (G.ring && !f.out && hopIn(f)) { const v = Math.hypot(f.vx, f.vz); if (f.rx) f.vx *= -.5; else f.vz *= -.5; f.spin *= .5; if (v > 1) ev('rope', { f, v }); }
  if (f.out) { const r = Math.hypot(f.x, f.z); if (r > 7.3) { f.x *= 7.3 / r; f.z *= 7.3 / r; if (Math.hypot(f.vx, f.vz) > 1) ev('barrier', { f }); f.vx *= -.18; f.vz *= -.18; } }
  f.rest = f.y <= gy + 1e-4 && f.vy === 0 && Math.hypot(f.vx, f.vz) < .06 && f.t > .3;
}
function updF(f, o, it, dt) {
  f.time += dt; f.flash = Math.max(0, f.flash - dt); f.inv = Math.max(0, f.inv - dt); f.counterT = Math.max(0, f.counterT - dt); f.ghost = Math.max(f.hp, f.ghost - 35 * dt); if (f.comboT > 0 && (f.comboT -= dt) <= 0) f.combo = 0; f.chainT = Math.max(0, f.chainT - dt); f.post = Math.max(0, f.post - dt);
  if (f.state === 'ko' || f.state === 'down') { flyPhys(f, dt); return; }
  if (f.y > 0 || f.vy > 0) { f.vy -= GRAV * dt; f.y += f.vy * dt; if (f.y <= 0) { f.y = 0; f.vy = 0; } } f.x += f.vx * dt; f.z += f.vz * dt;
  const s = f.state, aim = Math.atan2(o.x - f.x, o.z - f.z), turn = r => { f.yaw += clamp(angd(f.yaw, aim), -r * dt, r * dt); }, damp = k => { const e = Math.exp(-k * dt); f.vx *= e; f.vz *= e; }; f.mf = f.ms = 0;
  if (s === 'rise') { f.t += dt; damp(8); turn(4); if (f.t > .85) { f.state = 'idle'; f.t = 0; f.inv = .9; } return; }
  if (s === 'idle' || s === 'guard') {
    turn(9); let w = null;
    if (it.special && f.sp >= 100 && G.mode !== 'fly' && o.state !== 'ko' && o.state !== 'down') w = 'rush'; else if (it.dodge && f.st >= 12) w = 'dodge'; else if (it.kick && (f.st >= 24 || f.counterT > 0)) w = 'kick'; else if (it.punch && (f.st >= 7 || f.counterT > 0)) w = 'punch';
    if (!w && (it.kick || it.punch || it.special) && f.id === 0) ev('no', { f, k: it.special ? 'sp' : 'st' });
    if (G.count && w) w = null;
    if (w === 'rush') startRush(f); else if (w === 'dodge') startDodge(f, o, it.dodge); else if (w === 'kick' && f.post > 0 && G.mode !== 'fly') startAtk(f, 'kick', 'flip'); else if (w === 'kick' && G.mode !== 'fly' && it.f > .4 && Math.hypot(o.x - f.x, o.z - f.z) > 1.4 && f.st >= 34) startAtk(f, 'kick', 'drop'); else if (w) startAtk(f, w);
    else if (it.guard && f.st > 0) { if (s !== 'guard') { f.state = 'guard'; f.t = 0; f.guardT = 0; } f.guardT += dt; f.st -= 5 * dt; move(.7); if (f.st <= 0) { f.st = 0; f.state = 'exhaust'; f.stun = 1.2; f.t = 0; ev('break', { f }); } }
    else { f.state = 'idle'; move(it.f > 0 ? 2.2 : 1.8); f.st = Math.min(100, f.st + (it.f || it.s ? 14 : 24) * (.55 + .45 * f.hp / f.maxhp) * dt); }
    function move(sp) { const a = f.yaw, l = Math.max(1, Math.hypot(it.f, it.s)), F = it.f / l * sp, S = it.s / l * sp * .92, k = Math.min(1, dt * 14); f.vx += (Math.sin(a) * F + Math.cos(a) * S - f.vx) * k; f.vz += (Math.cos(a) * F - Math.sin(a) * S - f.vz) * k; f.mf = it.f / l; f.ms = it.s / l; }
  } else if (s === 'punch' || s === 'kick') {
    const A = ATK[s], fin = f.fin; let adv = true; if (f.canCharge && s === 'kick' && !f.act && f.t >= f.su - .02 && it.kickHold && f.charge < 1.1) { f.charge += dt; adv = false; f.t = f.su - .02; } if (adv) f.t += dt;
    if (f.t < f.su * (s === 'kick' ? .42 : .9)) turn(s === 'kick' ? 5 : 9); if (!(fin === 'drop' && f.act && f.y > 0)) damp(9);
    if (!f.act && f.t >= f.su) { f.act = true; const a = f.yaw; if (fin === 'drop') { push(f, a, 8.6); f.vy = 3.8; f.y = .01; } else if (fin === 'flip') { push(f, a, 1.7); f.vy = 5.6; f.y = .01; } else push(f, a, s === 'kick' ? 5.2 + f.charge * 2.4 : 2.3); ev('swing', { f, type: s, fin }); }
    if (f.act && !f.atkDone && f.t >= f.su + f.ac * (fin === 'drop' ? .15 : fin === 'flip' ? .2 : s === 'kick' ? .5 : .3) && f.t <= f.su + f.ac) tryHit(f, o); if (f.state !== s) return;
    if (f.t >= f.su + f.ac && !f.recDur && (fin !== 'drop' && fin !== 'flip' || f.y <= 0)) { f.recDur = s === 'kick' ? f.atkHit ? A.rec + f.recBonus : A.miss * (fin === 'drop' ? 1.25 : fin === 'flip' ? .7 : 1) : A.rec; f.recAt = f.t; if (fin === 'drop' || fin === 'flip') ev('land', { f }); if (!f.atkDone) { stat(f, 'whiff'); if (f.side === f.atkId) { f.side = 0; o.counterT = Math.max(o.counterT, .9); ev('evade', { f: o }); } } f.side = 0; }
    if (f.recDur && f.t >= f.recAt + f.recDur) { f.state = 'idle'; f.t = 0; f.act = false; f.recDur = f.recAt = f.charge = 0; f.fin = ''; }
  } else if (s === 'rush') {
    f.t += dt; if (!f.rMiss) { f.vx = f.vz = 0; f.yaw = aim; } else damp(6);
    if (f.t >= RUSH.T0 && !f.rHit && !f.rMiss) { const D = Math.hypot(o.x - f.x, o.z - f.z); if (D < 2.3 && !['ko', 'down', 'rise'].includes(o.state) && o.inv <= 0 && o.y < .35) { f.rHit = true; f.x = o.x - Math.sin(aim) * .86; f.z = o.z - Math.cos(aim) * .86; o.vx = o.vz = o.vy = o.y = 0; o.yaw = aim + Math.PI; ev('dash', { f }); } else { f.rMiss = true; push(f, aim, 3.2); ev('miss', { f }); } }
    if (f.rHit) { const k = Math.floor((f.t - RUSH.T0) / RUSH.STEP); while (f.rn < RUSH.N && f.rn <= k) rushHit(f, o, f.rn++); if (f.rn >= RUSH.N && !f.rFin && f.t >= RUSH.TK) { f.rFin = true; rushFin(f, o); } }
    if (f.rHit && f.t >= RUSH.TK + RUSH.END || f.rMiss && f.t >= RUSH.T0 + .55) { f.state = 'idle'; f.t = 0; f.hand = 0; }
  } else if (s === 'dodge') { f.t += dt; damp(5.5); turn(6); if (it.kick && f.t > .1 && G.mode !== 'fly' && f.st >= 12) { f.yaw = aim; startAtk(f, 'kick', 'flip'); return; } if (f.t >= .34) { f.state = 'idle'; f.t = 0; f.post = .3; } }
  else if (s === 'hit' || s === 'stunned' || s === 'exhaust') { f.t += dt; damp(f.y > .02 ? 1.6 : 7); if (f.t >= f.stun && f.y <= .02) { if (s === 'exhaust') f.st = Math.max(f.st, 35); f.state = 'idle'; f.t = 0; } }
}
function separate() { const { P, E } = G; if (!P || P.state === 'ko' || E.state === 'ko' || P.state === 'down' || E.state === 'down') return; if (P.y > .7 || E.y > .7) return; const dx = E.x - P.x, dz = E.z - P.z, d = Math.hypot(dx, dz) || .01, m = .80; if (d < m) { const k = (m - d) / d / 2; P.x -= dx * k; P.z -= dz * k; E.x += dx * k; E.z += dz * k; } }
/* ===== AI ===== */
const STY = { aggr: { punch: .9, kick: .3, guard: .3, dodge: .05, side: .15, dist: 1.08 }, def: { punch: .45, kick: .28, guard: .85, dodge: .1, side: .1, dist: 1.5 }, cnt: { punch: .5, kick: .4, guard: .45, dodge: .85, side: .45, dist: 1.36 } };
const mkAI = (style, L) => ({ style, L, cur: 'aggr', sw: 0, cd: .4, gT: 0, pCD: 0, bCD: 0, seen: 0, seenT: 0, react: .3, done: false, pend: null, burst: 0, plan: null, rolled: '', can: false, sT: 0, sd: 1 });
function aiThink(f, o, dt) {
  const ai = f.ai, L = ai.L; let S; if (ai.style === 'mix') { ai.sw -= dt; if (ai.sw <= 0) { ai.sw = rnd(4, 8); ai.cur = pick(['aggr', 'def', 'cnt']); } S = STY[ai.cur]; } else S = STY[ai.style];
  const ps = G.phase === 'menu' ? 0 : clamp((42 - G.timer) / 22, 0, 1); if (ps > 0) S = { ...S, dist: S.dist * (1 - .3 * ps), punch: Math.min(1.2, S.punch + .45 * ps), kick: S.kick + .25 * ps, guard: S.guard * (1 - .55 * ps) };
  const it = newIt(); ai.cd -= dt; ai.gT -= dt; ai.pCD -= dt; ai.bCD -= dt; ai.sT -= dt; const D = Math.hypot(o.x - f.x, o.z - f.z), wall = Math.max(Math.abs(f.x), Math.abs(f.z)) > RING - .7;
  if (o.state === 'down' || G.count) { it.f = D < 2 ? -.6 : 0; return it; }
  if (f.state === 'dodge') { if (f.t > .12 && !ai.fd) { ai.fd = true; if (D < 2 && f.st >= 20 && Math.random() < lerp(.15, .55, L)) it.kick = 1; } return it; } ai.fd = false;
  if (f.state !== 'idle' && f.state !== 'guard') { ai.burst = 0; return it; }
  if (f.sp >= 100 && D < 2 && L > .15 && !['ko', 'down', 'rise'].includes(o.state) && Math.random() < .03) { it.special = 1; return it; }
  if (o.state === 'rise') { it.f = D < 1.5 ? -.4 : 0; it.guard = 1; return it; }
  if (o.state === 'punch' || o.state === 'kick') {
    if (ai.seen !== o.atkId) { ai.seen = o.atkId; ai.seenT = 0; ai.react = lerp(.4, .13, L) + rnd(-.04, .06); ai.done = false; ai.pend = null; } ai.seenT += dt;
    if (!ai.done && ai.seenT >= ai.react && D < (o.state === 'kick' ? 2.1 : 1.45)) { ai.done = true;
      if (o.state === 'kick') { if (f.st >= 12 && Math.random() < S.dodge * lerp(.35, 1, L)) ai.pend = 'dodge'; else if (Math.random() < S.side * lerp(.4, 1, L)) { ai.sT = .45; ai.sd = pick([1, -1]); } else if (Math.random() < lerp(.5, .92, L) * Math.min(1, S.guard + .25)) ai.pend = L > .4 && Math.random() < L * .9 ? 'jg' : 'g'; }
      else if (Math.random() < lerp(.3, .8, L) * S.guard * 1.2) ai.gT = .38; }
    if (ai.pend && o.state === 'kick') { if (ai.pend === 'g') { ai.gT = .7; ai.pend = null; } else if (ai.pend === 'jg' && o.t >= o.su - .07) { ai.gT = .5; ai.pend = null; } else if (ai.pend === 'dodge' && o.t >= o.su - .12) { it.dodge = wall || Math.random() < .5 ? [-.2, pick([1, -1])] : [-1, 0]; ai.pend = null; return it; } }
  } else ai.pend = null;
  if (ai.gT > 0 && f.st > 0) { it.guard = 1; return it; }
  const open = o.state === 'kick' && o.t > o.su + ATK.kick.ac || o.state === 'stunned' || o.state === 'exhaust' || o.state === 'hit' && o.combo < 3;
  if (open) { const k = o.atkId + o.state; if (ai.rolled !== k) { ai.rolled = k; ai.can = Math.random() < lerp(.3, .9, L); } if (ai.can && ai.pCD <= 0 && D < 1.55) { ai.pCD = .55; if (o.state === 'hit' || D < 1.05 || f.st < 24) it.punch = 1; else it.kick = 1; return it; } }
  if (f.counterT > 0 && D < 1.5 && Math.random() < .2) { it.kick = 1; return it; }
  if (ai.burst > 0 && ai.bCD <= 0 && D < 1.25 && f.st >= 7) { it.punch = 1; ai.burst--; ai.bCD = .34; return it; }
  if (ai.cd <= 0) { ai.cd = rnd(.1, .3) * lerp(1.4, .7, L); ai.plan = null;
    if (D > 1.6 && D < 2.5 && f.st >= 40 && Math.random() < lerp(.04, .12, L) * (1 + ps)) { it.f = 1; it.kick = 1; ai.cd += .4; return it; }
    const ar = lerp(.55, 1, L), r = Math.random();
    if (f.st < 22) ai.plan = 'bk'; else if (D <= 1.25 && r < S.punch * ar * .6) ai.burst = 1 + (Math.random() * 3 | 0); else if (D >= .85 && D <= 1.5 && f.st >= 30 && Math.random() < S.kick * ar * .5) { it.kick = 1; return it; } else if (D > S.dist + .35) ai.plan = 'ap'; else if (D < S.dist - .4 && ai.style !== 'aggr' && ps < .4) ai.plan = 'bk'; else if (Math.random() < S.guard * .3) ai.gT = rnd(.2, .45); else if (Math.random() < .10 + S.side * .3) { ai.sT = rnd(.4, 1); ai.sd = pick([1, -1]); } }
  if (ai.plan === 'ap') it.f = 1; else if (ai.plan === 'bk') { it.f = wall ? 0 : -1; if (wall) it.s = ai.sd; } if (ai.sT > 0) it.s = ai.sd * .9; return it;
}
const dummyThink = (f, dt) => { const it = newIt(); f.dm = (f.dm || 0) - dt; if (f.dm <= 0) { f.dm = rnd(1, 2.2); f.want = 1.5 + rnd(-.6, .6); } const e = f.want - f.x; if (Math.abs(e) > .08) it.f = -Math.sign(e) * .5; return it; };
/* ===== 試合の進行 ===== */
const mkStats = () => [0, 1].map(() => ({ pHit: 0, kHit: 0, just: 0, dodge: 0, guarded: 0, whiff: 0, max: 0, kd: 0 }));
function newMatch(c) {
  const fly = c.mode === 'fly', P = mkF(0, fly ? 0 : -1.3, 0, Math.PI / 2, 100), o = c.opp || {}, E = mkF(1, fly ? 1.5 : 1.3, 0, -Math.PI / 2, fly ? 1e9 : o.hp || 100); E.name = o.name || 'サンドバッグ'; E.pal = o.pal ?? 6; P.pal = 0; E.tough = clamp((o.up ?? .5), 0, .92);
  if (fly) { E.dummy = true; P.canCharge = true; } else if (o.style) E.ai = mkAI(o.style, o.L);
  G = { phase: 'intro', mode: c.mode, cfg: c, P, E, ring: !fly, pt: 0, timer: 75, elapsed: 0, hitstop: 0, slow: 0, koT: 0, cheer: 0, stats: mkStats(), fly: { n: 1, res: [], launched: false, dist: 0 }, winner: null, koKick: false, timeUp: false, count: null, demoT: 0, sudden: false }; EV.length = 0; return G;
}
function stepCount(it, dt) { const c = G.count, f = c.f; if (!f.rest) { if (c.t < -.35) c.t = Math.min(-.35, c.t + dt); } else c.t += dt; if (c.done) return;
  if (f.id === 0) { if (it.punch) { f.rise = Math.min(1, f.rise + .072); ev('mash', { f }); } else f.rise = Math.max(0, f.rise - .06 * dt); }
  else if (c.up === undefined) { const u = f.tough * (G.cfg.upk || 1); c.up = Math.random() < u ? 3 + (Math.random() * 5.5 | 0) : 99; }
  const n = Math.floor(c.t / .82); if (n > c.n && n <= 10) { c.n = n; ev('count', { n, f }); }
  const up = f.id === 0 ? f.rise >= 1 && f.rest : c.n >= c.up; if (f.id) f.rise = c.up < 99 ? clamp(c.t / .82 / c.up, 0, 1) : clamp(c.t / 11, 0, .7);
  if (up) { c.done = true; Object.assign(f, { state: 'rise', t: 0, hp: f.maxhp * (f.id ? .34 : .38), st: 80, vx: 0, vz: 0, y: 0, spin: 0 }); f.ghost = f.hp; f.sp = Math.min(100, f.sp + 25); G.count = null; ev('getup', { f }); }
  else if (c.n >= 10) { G.count = null; f.state = 'ko'; const a = f.id ? G.P : G.E; a.win = true; G.winner = a; G.koKick = false; G.phase = 'ko'; G.koT = 0; ev('tenko', { f, a }); } }
function stepSim(dt, itP) { const { P, E } = G, ph = G.phase; let iE = newIt(), iP = itP || newIt();
  if (ph === 'menu') { iP = aiThink(P, E, dt); iE = aiThink(E, P, dt); for (const f of [P, E]) if (f.state === 'ko' || f.state === 'down') { if ((G.demoT -= dt) <= 0) { Object.assign(f, { state: 'rise', t: 0, hp: f.maxhp, rot: 0, y: 0, downs: 0, vx: 0, vz: 0, vy: 0, hurt: 0 }); f.ghost = f.hp; } } }
  else if (ph === 'fight') { iE = E.dummy ? dummyThink(E, dt) : aiThink(E, P, dt); if (G.count) { stepCount(iP, dt); if (G.count) { const m = { ...newIt() }; if (G.count.f !== P) { m.f = iP.f; m.s = iP.s; } iP = m; } } else if (G.mode !== 'fly') { G.elapsed += dt; G.timer -= dt; if (G.timer <= 0 && P.state !== 'rush' && E.state !== 'rush') { G.timer = 0; G.timeUp = true; const a = P.hp / P.maxhp - P.downs * .6, b = E.hp / E.maxhp - E.downs * .6; G.winner = a >= b ? P : E; G.winner.win = true; G.phase = 'ko'; G.koT = 0; ev('time'); } } else G.elapsed += dt; }
  if (G.phase === 'ko' && G.timeUp) iP = newIt();
  updF(P, E, iP, dt); updF(E, P, iE, dt); separate();
  for (const f of [P, E]) if (G.ring && f.state !== 'ko' && f.state !== 'down') { const vx = f.vx, vz = f.vz, v = Math.hypot(vx, vz); if (hopIn(f) && v > 3 && f.state === 'hit') { if (f.rx) f.vx *= -.55; else f.vz *= -.55; f.stun += .12; ev('rope', { f, v }); } }
  G.cheer = Math.max(0, G.cheer - dt * .35);
}
if (typeof module !== 'undefined') module.exports = { get G() { return G; }, newMatch, stepSim, aiThink, mkAI, newIt, STAGES, DIFF, EV, dist };
