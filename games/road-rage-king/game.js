/* 進行・カメラ・ミラー・HUD・エンディング・結果 */
const $ = i => document.getElementById(i), fmt = n => Math.round(n).toLocaleString('ja-JP'), rgb = h => new T3.Color(h).convertSRGBToLinear().toArray();
const PORTAL = 'https://cuichunxue.github.io/Mini_game/';
let shareText = '';
// 共有ボタンが使えない端末向けに、結果の文をコピーする
async function copyText() {
  const say = m => { $('cp').textContent = m; setTimeout(() => $('cp').textContent = '文をコピー', 1800); };
  try { await navigator.clipboard.writeText(shareText); say('コピーしました'); } catch {
    const a = document.createElement('textarea'); a.value = shareText; a.style.cssText = 'position:fixed;opacity:0;user-select:text;-webkit-user-select:text'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); say(ok ? 'コピーしました' : 'コピーできません');
  }
}
const sv = { snd: true, bgm: true, shake: true, q: 'auto', best: 0, top: 0, lv: 0, dist: 0, plays: 0, clears: 0, fails: 0 }; try { Object.assign(sv, JSON.parse(localStorage.getItem('rrk1') || '{}')); } catch { } const save = () => { try { localStorage.setItem('rrk1', JSON.stringify(sv)); } catch { } };
let gfx, S, W, me, boss, lane, mode = 'load', acc = 0, last = 0, T = 0, ts = 1, tsT = 1, slow = 0, shake = 0, flash = 0, red = 0, fov = 62, camS = 0, camX = 0, endT = 0, C = { x: 0 }, tmp = {}, mf = 0, mfov = 24, mh = 1, fpul = 0, bt = 0, beep = 0, zoomT = 0, snap = null, snapIn = 0, E = null, demo = { s: 120, lv: 1, t: 0 }, bot = null, told = {}, newBest = false;
const keys = {}, touch = { x: 0, boost: 0, brake: 0 };

/* ---------- 準備 ---------- */
function org(s) { const o = S.tr.at(s, tmp); ORG.x = o.X; ORG.z = o.Z; }
const place = (s, x, y) => { const o = S.tr.pos(s, x, tmp); return V3(o.x - ORG.x, y, o.z - ORG.z); };
function fresh() { acc = 0; ts = tsT = 1; slow = shake = flash = red = fpul = zoomT = 0; endT = 0; snap = null; snapIn = 0; E = null; bot = null; told = {}; fogK = null; mfov = 24; boss.v.rg = 0; for (const k in boss.v) if (k !== 'eye') boss.v[k] = 0; boss.v.eye = 1; gfx.smoke.clear(); gfx.skid.clear(); Snd.hush(false); $('pops').textContent = ''; $('ono').textContent = ''; $('ban').hidden = true; for (const c of ['caught', 'end', 'cine']) document.body.classList.remove(c); }
function start(seed) { S.reset(seed ?? 1 + Math.floor(Math.random() * 9999), Math.min(3, sv.fails)); fresh(); C.x = camX = S.p.x; org(0); W.update(0, 700, 99, 230); mode = 'play'; show(null); document.body.classList.add('play'); sv.plays++; save(); say(sv.plays < 4 ? (coarse ? '左側をスライドして、車をよけろ' : '← → でよける　Space でブースト') : '安全地帯まで 3km 逃げきれ', 3.4); }
function title() { mode = 'title'; S.reset(7); fresh(); demo = { s: 130, lv: 1, t: 0 }; S.cars.length = 0; org(demo.s); W.update(demo.s, 420, 99, 260); document.body.classList.remove('play'); show('title'); $('bst').innerHTML = sv.best ? `ベスト <b>${fmt(sv.best)}</b>　<b>${rankOf(sv.best)}</b>` : sv.dist ? `最長記録 <b>${fmt(sv.dist)}m</b>　安全地帯まであと${fmt(3000 - sv.dist)}m` : ''; }
function show(id) { for (const q of ['title', 'how', 'opt', 'pause', 'res']) $(q).hidden = q !== id; }
const coarse = matchMedia('(pointer:coarse)').matches, buzz = n => { if (sv.shake) try { navigator.vibrate?.(n); } catch { } };

/* ---------- 文字演出 ---------- */
function pop(t, cls = '') { const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = t; const P = $('pops'); P.append(d); while (P.children.length > 3) P.firstChild.remove(); setTimeout(() => d.remove(), 1300); }
function ono(t, cls = '') { const d = document.createElement('span'); d.textContent = t; d.className = cls; d.style.left = 12 + Math.random() * 50 + '%'; d.style.top = 8 + Math.random() * 40 + '%'; $('ono').append(d); if ($('ono').children.length > 4) $('ono').firstChild.remove(); setTimeout(() => d.remove(), 900); }
function banner(a, b, cls = '', t = 1500) { const n = $('ban'); n.className = cls; $('bA').textContent = a; $('bB').textContent = b; n.hidden = false; n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; clearTimeout(banner.t); banner.t = setTimeout(() => n.hidden = true, t); }
function say(t, d = 2.6) { const n = $('say'); n.textContent = t; n.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => n.hidden = true, d * 1000); }
const once = (k, t, d) => { if (!told[k] && sv.clears < 1) { told[k] = 1; say(t, d); } };

/* ---------- 粒子 ---------- */
function spark(s, x, y, n, sp = 1, v = S.p.v) { const o = S.tr.pos(s, x, {}), fx = Math.sin(o.h), fz = -Math.cos(o.h); for (let i = 0; i < n; i++) { const k = v * (.35 + Math.random() * .6), l = (Math.random() - .5) * 9 * sp; gfx.smoke.add(o.x, y + Math.random() * .3, o.z, fx * k + Math.cos(o.h) * l, (Math.random() - .2) * 5 * sp, fz * k + Math.sin(o.h) * l, .04 + Math.random() * .05 * sp, 0, .3 + Math.random() * .5, 1.4, 1); } }
function puff(s, x, y, size, grow, life, a, v = 0, up = .8) { const o = S.tr.pos(s, x, {}); gfx.smoke.add(o.x, y, o.z, Math.sin(o.h) * v, up, -Math.cos(o.h) * v, size, grow, life, a); }

/* ---------- 出来事 ---------- */
function event(e) {
  const near = clamp(1 - S.gap / 70, .15, 1), lv = S.lv;
  switch (e.k) {
    case 'enter': banner('うしろ！', '巨大SUVが来た', 'r', 1700); Snd.honk(3, 1, true); shake = .25; ono('パッパーー！', 'b'); setTimeout(() => mode === 'play' && Snd.honk(1, .8), 700); break;
    case 'level': zoomT = 1.5; fpul = 1; flash = .1; slow = .55; shake = Math.max(shake, .3 + e.lv * .08); banner('LEVEL ' + e.lv, LEVELS[e.lv].n, 'l' + e.lv, 1700); Snd.roar(e.lv); Snd.hit(.35); buzz(60 + e.lv * 25); ono(['', '', 'ピキッ', 'ブチッ', 'ドーーン', 'グオオオ'][e.lv], 'b'); snapIn = .75; { const s = S.b.f - 2 * S.b.k; for (let i = 0; i < 16; i++) puff(s + (Math.random() - .5) * 6, S.b.x + (Math.random() - .5) * 3 * e.lv, .4, .5, 3.5, .8, .35, 30, 1 + Math.random() * 3); } if (e.lv === 5) say('最終形態。3倍だが、曲がれない', 2.6); break;
    case 'tell': Snd.honk(lv, 1, true); ono('ブォォン', 'b'); once('t', '赤い帯から外へ逃げろ！', 2.6); document.body.classList.add('tell'); buzz(40); break;
    case 'lock': Snd.warn(1); break;
    case 'lunge': Snd.roar(Math.min(lv, 4)); shake = Math.max(shake, .22); ono('突進！', 'b'); break;
    case 'whiff': document.body.classList.remove('tell'); if (e.good) { pop(`突進をかわした +${PT.dodge}`, 'g'); slow = Math.max(slow, .42); fpul = .8; } Snd.noise(1500, 5, .7, .8, 'bandpass', 0, null, e.side * .7); shake = Math.max(shake, .3); break;
    case 'shield': document.body.classList.remove('tell'); pop(`${e.lunge ? '突進を誘って盾！' : '盾！'} +${fmt(e.pt)}${e.chain > 1 ? `  ${e.chain}連続` : ''}`, 'y'); Snd.boing(e.big); Snd.good(); ono(e.big ? 'ドムッ！' : 'ボヨン！', 'b'); shake = Math.max(shake, .3); spark(e.s, e.x, 1, 14, 1.4, 20); zoomT = Math.max(zoomT, .9); setTimeout(() => { if (mode === 'play') { Snd.honk(S.lv, .8); ono('どけーー！'); } }, 260); buzz(30); break;
    case 'shove': Snd.boing(false); ono('ポヨーン'); break;
    case 'boost': Snd.shift(true); Snd.tone(90, .5, .7, 'sawtooth', 0, 340, null, 1200); fpul = .7; shake = Math.max(shake, .16); buzz(25); break;
    case 'boostok': pop(`ブースト成功 +${PT.boost}`); break;
    case 'near': Snd.pass(e.side, e.big); pop(`すり抜け +${PT.near}`); shake = Math.max(shake, .08); break; case 'pass': Snd.pass(e.side, e.big); break;
    case 'clean': pop(`無接触10秒 +${PT.clean}`, 'g'); break;
    case 'hit': Snd.hit(e.head ? .6 : .35); Snd.boing(e.big); spark(e.s, e.x, .6, 26, 1.2); shake = Math.max(shake, .8); flash = .1; slow = .22; pop('接触！ 減速', 'r'); buzz(120); break;
    case 'rub': Snd.hit(.4); spark(S.p.s, S.p.x + e.side, .6, 20, 1.2); shake = Math.max(shake, .5); buzz(50); break;
    case 'over': document.body.classList.remove('tell'); if (e.why === 'caught') { mode = 'caught'; endT = 0; $('say').hidden = true; $('pops').textContent = ''; Snd.hit(.8); Snd.honk(lv, 1, true); Snd.hush(true); shake = 1; flash = .22; ts = .25; buzz(260); banner('追突！', `逃走距離 ${fmt(S.p.s)}m`, 'r', 2400); document.body.classList.add('caught'); } else ending(); break;
  }
}

/* ---------- エンディング ---------- */
function ending() { $('say').hidden = true; $('pops').textContent = ''; mode = 'end'; E = { t: 0, p0: S.p.s, v0: S.p.v, px: S.p.x, b0: Math.max(S.b.f, S.p.s - 34), bx: S.b.x, f: {}, k: S.b.k, a: 100 }; S.cars.length = 0; slow = .3; document.body.classList.add('end', 'cine'); banner('ESCAPE!', '安全地帯に到着', 'g', 1500); Snd.win(); gfx.smoke.clear(); }
const fire = (k, t, f) => { if (E && E.t >= t && !E.f[k]) { E.f[k] = 1; f(); } };
function endStep(dt) {
  E.t += dt; const t = E.t, L = S.tr.len, p = S.p, b = S.b, e = (a, c) => ss(a, c, t); const q = clamp(t / 1.5, 0, 1), q2 = 1 - (1 - q) ** 2; p.s = lerp(E.p0, L + 52, q2); p.v = (1 - q) * 45; p.x = lerp(E.px, -1.6, ss(0, .8, q)); p.brake = q < 1 ? 1 : 0; p.yaw = 0; p.yo = 0; p.pitch = q < 1 ? -.04 : 0; p.boost = 0;
  if (t < 3) { b.f = Math.min(lerp(E.b0, L + 44.5, 1 - (1 - clamp(t / 1.7, 0, 1)) ** 2), p.s - 3); b.x = lerp(E.bx, -.6, e(0, 1.4)); b.v = t < 1.7 ? 30 : 0; }
  if (S.cars.length < 2) { S.cars = [-5.2, 4.6].map((x, i) => ({ type: 'sedan', L: 4.7, W: 1.8, H: 1.45, s: L + 43 - i * 3, x, v: 0, vx: 0, y: 0, yaw: PI + (i ? .3 : -.3), brake: 0, bl: 0, col: 12, cop: 1, face: 1, done: 1, st: 1 })); }
  fire('stop', 1.75, () => { Snd.hush(true); Snd.whistle(); for (const c of S.cars) c.cop = 2; shake = 0; });
  fire('meter', 2.45, () => { $('em').hidden = false; });
  if (t > 2.6) { const a = Math.max(0, 100 - Math.floor((t - 2.6) / .7 * 100)); if (Math.floor(a / 9) !== Math.floor(E.a / 9)) Snd.drop(11 - a / 9); E.a = a; $('emN').textContent = a; $('emB').style.transform = `scaleX(${a / 100})`; S.anger = a; }
  fire('def', 3.4, () => { Snd.deflate(); }); fire('hide', 4.3, () => { $('em').hidden = true; });
  if (t > 3.4) { const k = clamp((t - 3.4) / 1.1, 0, 1); b.k = lerp(3, .34, ss(0, 1, k)) * (1 + Math.sin(k * 26) * .13 * (1 - k)); b.f = L + 44.5 - 0; if (k < 1 && Math.random() < .8) puff(b.f - 3 * b.k, b.x + (Math.random() - .5) * 5 * b.k, 1 + b.k, .3, 2, .8, .4, 0, 2); }
  fire('pon', 4.5, () => { E.sad = 1; for (let i = 0; i < 14; i++) puff(b.f - 1, b.x + (Math.random() - .5) * 1.6, .3, .15, 1, .7, .5, (Math.random() - .5) * 3, .6); }); fire('toot', 5.35, () => { Snd.toot(); E.hop = 1; }); fire('msg', 5.8, () => { $('cap').hidden = false; $('cap').innerHTML = '<span>さっきまでの勢いは、</span><span>どこへ？</span>'; });
  fire('run', 7.7, () => { Snd.toot(); Snd.hush(true); $('cap').innerHTML = '<span>追う側が、</span><span>追われる側に。</span>'; });
  if (t > 7.6) { const u = t - 7.6; b.turn = Math.min(1, u / .5); b.f = L + 44.5 - Math.max(0, u - .4) ** 1.7 * 5; b.v = -9; const c = S.cars[0]; c.yaw = PI; c.x = lerp(-5.2, b.x - .4, ss(.5, 1.7, u)); c.s = L + 43 - Math.max(0, u - .7) ** 1.7 * 5; E.sir = 1; }
  if (t > 11) finish();
}
function finish() { if (mode !== 'end') return; $('em').hidden = true; $('cap').hidden = true; E = null; S.b.turn = 0; result(true); }
const TITLES = { SSS: '逃走の達人', SS: '盾さばきの名手', S: '冷静なドライバー', A: '車間の守り人', B: '滑り込みランナー', C: '仮免ランナー' };
function result(ok) {
  const s = S.total, r = ok ? rankOf(s) : null; mode = 'result'; Snd.hush(false); newBest = ok && s > sv.best; if (ok) { sv.clears++; sv.fails = 0; sv.best = Math.max(sv.best, s); } else sv.fails++; sv.dist = Math.max(sv.dist, Math.min(3000, Math.floor(S.p.s))); sv.top = Math.max(sv.top, Math.round(S.top * KMH)); sv.lv = Math.max(sv.lv, S.maxLv); save();
  const d = ok ? 3000 : Math.floor(S.p.s), top = Math.round(S.top * KMH); $('res').className = 'panel ' + (ok ? 'ok' : 'ng'); $('rT').textContent = ok ? 'ESCAPE SUCCESS!' : '追いつかれた'; $('rR').textContent = ok ? r : ''; $('rP').textContent = fmt(s); $('rL').textContent = ok ? 'FINAL SCORE' : 'SCORE'; $('rN').textContent = ok ? `称号  ${TITLES[r]}${newBest ? '　自己ベスト更新' : sv.best ? `　ベスト ${fmt(sv.best)}` : ''}` : d > 2300 ? `安全地帯まで、あと${fmt(3000 - d)}mだった` : `安全地帯まで あと${fmt(3000 - d)}m`;
  const mx = LEVELS[S.maxLv]; $('rG').innerHTML = [['最高速度', top, 'km/h'], ['走行距離', fmt(d), 'm'], ['最大怒り', 'LEVEL ' + S.maxLv, mx.n], ['最大サイズ', mx.k.toFixed(1), '倍']].map(q => `<div><span>${q[0]}</span><b>${q[1]}<small>${q[2]}</small></b></div>`).join('');
  $('rB').innerHTML = [['走行距離', '', S.score.run], ['一般車を通過', S.n.pass + '台', S.score.pass], ['すり抜け', S.n.near + '回', S.score.near], ['盾にした', S.n.shield + '回', S.score.shield], ['突進をかわした', S.n.dodge + '回', S.score.dodge], ['ブースト成功', S.n.boost + '回', S.score.boost], ['無接触走行', '', S.score.clean], ['怒りLEVEL 5', '', S.score.lv5], ['ゴール', '', S.score.goal], ['完全無接触', '', S.score.perfect]].filter(q => q[2]).map(q => `<li><span>${q[0]} <i>${q[1]}</i></span><b>${fmt(q[2])}</b></li>`).join('');
  $('tip').textContent = ok ? '' : S.n.shield < 1 ? 'トラックを抜いたら、その前に入ろう。煽り車が突っかえて距離が開く。' : S.n.boost < 1 ? '車間が10mを切ったらブースト。3秒で一気に引き離せる。' : S.hits > 2 ? '一般車にぶつかると大きく減速する。2台先を見て車線を選ぼう。' : '赤い帯は突進の合図。帯の外に出れば、煽り車は空振りする。'; $('tip').hidden = ok;
  if (snap) { $('rI').src = snap; $('rF').hidden = false; $('rC').textContent = `ミラーに映った ${mx.n}（${mx.k}倍）`; } else $('rF').hidden = true;
  $('xs').href = 'https://x.com/intent/post?text=' + encodeURIComponent(shareText = ok ? `ROAD RAGE KING\n逃走成功！ ${fmt(s)}点 ${r}ランク\n称号「${TITLES[r]}」\n煽り車が3倍の怪物になった。\n#ROADRAGEKING\n${PORTAL}#/play/road-rage-king` : `ROAD RAGE KING\n煽り車が${mx.k}倍に巨大化して、${fmt(d)}mで追いつかれた。\n#ROADRAGEKING\n${PORTAL}#/play/road-rage-king`); show('res'); $('res').scrollTop = 0; document.body.classList.remove('play', 'caught', 'end', 'cine', 'tell'); $('ban').hidden = true;
}

/* ---------- 光と空気 ---------- */
let fogK = null;
function envFx(s, dt) {
  const tr = S.tr, k = tr.sec(s).k, L = tr.light(s, [0, 0, 0]), tun = k === 'tunnel', H = W.th[1], f = tun ? L.map(v => v * .05) : H.map(v => v * .5), d = tun ? .0028 : .0016, a = tun ? L.map(v => v * .09 + .008) : [.058, .044, .075], n = [...f, d, ...a], q = Math.min(1, dt * 3); if (!fogK) fogK = [...n]; n.forEach((v, i) => fogK[i] += (v - fogK[i]) * q); SH.uFog.value.setRGB(fogK[0], fogK[1], fogK[2]); SH.uFd.value = fogK[3]; SH.uAmb.value.setRGB(fogK[4], fogK[5], fogK[6]);
  gfx.hemi.intensity = tun ? .4 : .75; const nr = Math.round(s / 40) * 40, w = tun ? .8 : Math.max(0, 1 - Math.abs(s - nr) / 21) ** .8; gfx.pl.forEach((l, i) => { const o = tr.pos(tun ? s + 1.5 : nr, (i ? 1 : -1) * (tr.half - 1.4), tmp); l.position.set(o.x - ORG.x, tun ? 4.8 : 8.6, o.z - ORG.z); l.color.setRGB(L[0], L[1], L[2]); l.intensity = w * (tun ? 1.3 : 2.4); });
  const cp = SH.uCop.value; gfx.red.position.set(cp.x, cp.y + .4, cp.z); gfx.red.intensity = cp.w * (E ? .8 : 6); SH.uCopL.value.setRGB(cp.w * (E ? .05 : .2), 0, 0); if (E) cp.w *= .3;
}
function putCar(p, dt) {
  const tr = S.tr, o = tr.pos(p.s, p.x, {}), L = tr.light(p.s, [0, 0, 0]), tun = tr.sec(p.s).k === 'tunnel' ? 1 : 0; me.root.position.set(o.x - ORG.x, p.hop || 0, o.z - ORG.z); me.root.rotation.set(0, -(o.h + p.yaw + p.yo), 0); me.tilt.rotation.set(p.pitch, 0, p.roll + (p.hop || 0) * .12); me.tilt.position.y = sv.shake ? Math.sin(T * 47) * .005 * p.v / 55 : 0; me.sh.position.y = .015 - (p.hop || 0); me.spin = (me.spin || 0) - p.v * dt / .37; me.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -p.st * .3 : 0; w.children[0].rotation.x = me.spin; });
  for (const m of [me.mat, me.wm]) { m.u.uLs.value = ((p.s % CH) + CH) % CH; m.u.uLc.value.setRGB(L[0], L[1], L[2]); m.u.uTh.value = o.h; m.u.uTun.value = tun; m.envMapIntensity = lerp(m.envMapIntensity, tun ? .15 : 1, Math.min(1, dt * 8)); } me.light(1, p.brake); for (const l of me.lamps) if (!l.back) l.material.opacity = p.s > camS ? 0 : .3;
}
/* 煽り車を置く。bf: 前端の位置 */
function putBoss(o) {
  const L = BOSS.L * o.k, c = S.tr.pos(o.f - L / 2, o.x, {}), tun = S.tr.sec(o.f).k === 'tunnel', lv = o.lv; bt += o.dt * (o.freeze ? 0 : 1); boss.set({ x: c.x - ORG.x, z: c.z - ORG.z, y: 0, yaw: -(c.h + (o.yaw || 0)) + (o.turn || 0) * PI, k: o.k, lv, v: o.v, t: bt, dt: o.dt, lookX: o.look, st: o.st, sad: o.sad, roar: o.roar, roll: o.roll, shake: sv.shake, sq: tun && o.k > 2.1 ? .76 : 1 });
  const h = S.tr.pos(o.f + 1, o.x, tmp), g = o.sad ? 0 : [0, 0, .03, .16, .26, .32][lv] * (.8 + .2 * Math.sin(T * 13)) * (o.st === 'tell' || o.st === 'lunge' ? 1.6 : 1); if (g > 0) SH.uCop.value.set(h.x - ORG.x, 1.1 * o.k, h.z - ORG.z, g);
  key.position.copy(place(o.f + 3.5 + o.k * 1.5, o.x + 1.5, 1.8 + o.k * 1.5)); key.intensity = (o.sad ? 1.1 : .75) + o.k * .22; key.distance = 9 + o.k * 5;
  if (o.dt <= 0 || o.sad) return; const n = o.dt * 60, back = o.f - .6 * o.k;
  if (lv > 3 && !o.freeze) { if (Math.random() < n * .4) { const s = Math.random() < .5 ? -1 : 1; puff(back - .8 * o.k, o.x + s * .95 * o.k, 1.5 * o.k, .25 * o.k, 1.1 * o.k, .7, .34, o.v * .8, 3.5 + lv); } if (lv > 4) for (const a of boss.arms) { if (a.hit && !a.was) { spark(o.f + 1.6 * o.k, o.x + a.sd * 1.25 * o.k, .1, 9, 1.4, o.v); const nr = clamp(1 - (S.p.s - o.f) / 45, 0, 1); shake = Math.max(shake, .16 * nr); if (nr > .1 && mode === 'play') Snd.tone(62, .55 * nr, .16, 'sine', 0, 34); } a.was = a.hit; } }
  if (tun && o.k > 1.7 && Math.random() < n * .8) for (const s of [-1, 1]) spark(o.f - .6 * o.k, o.x + s * .75 * o.k, 5.3, 2, .8, o.v);
}

/* ---------- カメラ ---------- */
const vfov = h => { const a = clamp(gfx.cam.aspect, .4, 1.9); return a > 1 ? 2 * Math.atan(Math.tan(h * PI / 360) / Math.min(a, 1.78)) * 180 / PI : h * .86; };
function aim(pos, tgt, f, roll = 0) { const c = gfx.cam; c.position.copy(pos); c.up.set(0, 1, 0); c.lookAt(tgt); if (roll) c.rotateZ(roll); c.fov = f; c.updateProjectionMatrix(); }
function camera(dt) {
  const p = S.p, b = S.b, port = gfx.cam.aspect < 1, sh = sv.shake ? shake : shake * .15, jx = (Math.sin(T * 61) + Math.sin(T * 37.3)) * .16 * sh, jy = (Math.sin(T * 53.7) + Math.sin(T * 71)) * .13 * sh;
  if (mode === 'title' || mode === 'load') { const s = demo.s, q = Math.sin(T * .22), land = !port; camS = s + 9.4; aim(place(s + 8.6, (land ? -3.4 : 1.6) + q * .8, land ? 1.25 : 1.1), place(s - 5, land ? .4 : 0, land ? 2.5 : port ? 3.1 : 2), port ? 64 : 46); return { rad: .1, vp: [.5, .5], cc: [.5, .3] }; }
  if (mode === 'caught' || mode === 'result' && !S.score.goal) { const q = ss(0, 1.1, endT); camS = p.s + 8; const h = 1.9 * b.k; aim(place(p.s + lerp(6.5, 8.6, q) + b.k * .8, p.x + (p.x > 0 ? -1 : 1) * (2.4 + b.k * .5), 1.1 + jy), place(p.s - 3, (p.x + b.x) / 2 + jx, .5 + h * .42), port ? 66 : 48); return { rad: .08, vp: [.5, .5], cc: [.5, .3] }; }
  if (E || mode === 'result') { const L = S.tr.len, t = E ? E.t : 99; if (t < 3.4) { const q = ss(0, 1.6, t), z = ss(1.7, 3.2, t); camS = p.s + 9; aim(place(p.s + 9.4 - z * 1.2, p.x + 3.4 - z * 1.2 + jx, 1 + q * .3 + jy), place(p.s - 6, lerp(p.x, b.x, .7), 2.7 + z * .5), port ? 80 : 52); return { rad: 0, vp: [.5, .5], cc: [.5, .3] }; } const z = ss(3.5, 4.8, t), w = ss(7.6, 9, t), B = L + 44.5; camS = B + lerp(9, 3, z); aim(place(B + lerp(9, 2.7, z) + w * 1.5, b.x + lerp(1.4, .75, z) + w * .8, lerp(1.4, .62, z) + w * 1.1), place(B - lerp(5, .8, z) - w * 12, b.x, lerp(3, port ? .3 : .42, z)), lerp(port ? 80 : 52, port ? 50 : 34, z) + w * (port ? 26 : 10)); return { rad: 0, vp: [.5, .5], cc: [.5, .4] }; }
  const k = clamp((p.v - 20) / 36, 0, 1.1), bo = p.boost > 0 ? 1 : 0, ov = Math.abs(C.x - b.x) < S.bw() / 2 + .9; fov += (vfov(74 + 17 * k + bo * 9) - fov) * Math.min(1, dt * 4.5); C.x += (p.x - C.x) * Math.min(1, dt * 9); const dist = (port ? 8.2 : 7) - k * .5 - (ov ? clamp((9 - S.gap) * .35, 0, 2.1) : 0); C.d = C.d ? C.d + (dist - C.d) * Math.min(1, dt * 5) : dist;
  const kk = S.tr.at(p.s + 26, tmp).k; camS = p.s - C.d; aim(place(camS, clamp(C.x * .96, -S.tr.half + .5, S.tr.half - .5) + jx, (port ? 3.05 : 2.5) - k * .25 + jy), place(p.s + 15, C.x * .9 + (p.x - C.x) * .5, port ? -.9 : -.35), fov, -kk * p.v * p.v * .0012 - p.vx * .0016);
  const vp = place(p.s + 120, 0, 1).project(gfx.cam), cc = place(p.s, p.x, .7).project(gfx.cam); return { rad: .06 + .2 * k ** 2 + bo * .22, vp: [clamp(vp.x * .5 + .5, .1, .9), clamp(vp.y * .5 + .5, .2, .8)], cc: [cc.x * .5 + .5, cc.y * .5 + .5] };
}
function mirror(dt) {
  if (mode !== 'play') return null; const p = S.p, b = S.b, r = $('mir').getBoundingClientRect(), c = gfx.cam2, hid = b.st === 'hide', d = Math.max(.6, S.gap) + 1, H = 1.95 * S.b.k * (S.lv > 2 ? 1.42 : 1.12); c.aspect = r.width / r.height; const wantH = hid ? 1.5 : H; mh += (wantH - mh) * Math.min(1, dt * 5); const want = hid ? 24 : clamp(2 * Math.atan(mh * .5 / (d + .4 * S.b.k)) * 180 / PI * 1.32, zoomT > 0 ? 6 : 10, 74); mfov += (want - mfov) * Math.min(1, dt * 6); c.fov = mfov; const j = sv.shake ? Math.sin(T * 57) * .012 * (S.lv - 1 + shake * 8) : 0; c.up.set(0, 1, 0); c.position.copy(place(p.s - 2.6, p.x, 1.3 + j)); c.lookAt(place(p.s - 3 - d, hid ? p.x : lerp(p.x, b.x, .72), hid ? 1 : Math.max(.7, mh * .47))); c.updateProjectionMatrix(); return { x: r.left, y: r.top, ww: r.width, hh: r.height, w: gfx.cv.clientWidth, flip: 1 };
}

/* ---------- 毎フレーム ---------- */
function control() { let k = 0; if (keys.a || keys.arrowleft) k--; if (keys.d || keys.arrowright) k++; return { x: k || touch.x, boost: keys[' '] || touch.boost ? 1 : 0, brake: keys.s || keys.arrowdown || touch.brake ? 1 : 0 }; }
function tick(dt) {
  T += dt; const p = S.p, b = S.b; slow = Math.max(0, slow - dt); tsT = mode === 'caught' ? (endT < .5 ? .25 : .7) : slow > 0 ? .42 : 1; ts += (tsT - ts) * Math.min(1, dt * 12); const sdt = dt * ts;
  if (mode === 'play' || mode === 'caught') { acc += sdt; let n = 0; while (acc >= DT && n++ < 16) { acc -= DT; S.step(mode === 'play' ? (bot ? bot.go(S) : control()) : { x: 0 }); if (mode === 'play' && S.over) break; } if (n > 15) acc = 0; for (const e of S.ev.splice(0)) event(e); }
  if (mode === 'caught') { endT += dt; if (endT > 2) result(false); } if (mode === 'end') endStep(sdt);
  if (mode === 'title') { demo.s += 33.3 * dt; if (demo.s > 940) { demo.s = 130; } demo.t += dt; if (demo.t > 2.3) { demo.t = 0; demo.lv = demo.lv % 5 + 1; if (demo.lv > 1) { shake = .3; } } p.s = demo.s; p.x = 0; p.v = 33.3; p.yaw = Math.sin(T * .8) * .02; p.roll = 0; p.pitch = 0; p.st = 0; p.brake = 0; p.hop = 0; p.yo = 0; }
  const live = mode === 'play' || mode === 'title' || mode === 'caught' || mode === 'end', vdt = live ? sdt : 0; org(p.s); W.update(p.s, gfx.tier ? 760 : 560, 1, mode === 'play' ? 230 : 280); gfx.traffic.pv = p.v; gfx.traffic.draw(S.tr, S.cars.map(c => c.st && !c.cop ? c : { ...c, yaw: c.yaw + c.vx * .02 }), p.s, T, vdt); putCar(p, vdt);
  if (mode === 'title') { demo.k = (demo.k || 1) + (LEVELS[demo.lv].k * .92 - (demo.k || 1)) * Math.min(1, dt * 7); putBoss({ f: demo.s - 4.6, x: Math.sin(T * .9) * .5, k: demo.k, lv: demo.lv, v: 33, dt: vdt, look: Math.sin(T * .7) * .5, st: 'chase', roar: demo.t < .5 && demo.lv > 1, yaw: 0 }); boss.root.visible = true; }
  else if (E) { const t = E.t, sad = E.sad, lv = sad ? 1 : t > 3.4 ? Math.max(1, 5 - Math.floor((t - 3.4) / .24)) : 5; if (E.hop) { E.hop = Math.max(0, E.hop - dt * 2.4); } putBoss({ f: b.f, x: b.x, k: b.k, lv, v: b.v, dt: vdt, look: t > 1.75 && t < 3.4 ? (Math.sin(t * 5) > 0 ? 1 : -1) : sad ? .2 : 0, st: 'x', sad, roar: t > .7 && t < 1.75, freeze: t > 1.75 && t < 3.4, turn: b.turn }); if (E.hop) boss.root.position.y = Math.sin(E.hop * PI) * .12; }
  else { boss.root.visible = b.st !== 'hide'; if (boss.root.visible) putBoss({ f: b.f, x: b.x, k: b.k, lv: mode === 'result' && S.score.goal ? 1 : S.lv, v: b.v, dt: vdt, look: (p.x - b.x) / 4, st: b.st, yaw: b.yaw, roll: b.roll, roar: b.st === 'grow' || mode === 'caught', sad: mode === 'result' && S.score.goal }); }
  if (mode === 'result' && S.score.goal) boss.root.visible = false;
  envFx(p.s, dt); fx(vdt); const cm = camera(dt), bw = BOSS.W * b.k / 2, out = mode === 'play' && b.f > camS - .6 && Math.abs(gfx.cam.position.x - boss.root.position.x) < 99 && Math.abs(C.x * .96 - b.x) < bw + .55;
  laneFx(dt); const o = S.tr.at(p.s, tmp), h = o.h + p.yaw + p.yo, px = me.root.position; SH.uHead.value.set(px.x + Math.sin(h) * 2, px.z - Math.cos(h) * 2, h, 1.15); SH.uT.value = T; const fw = V3(Math.sin(o.h), 0, -Math.cos(o.h)), u = gfx.dust.material.uniforms; u.t.value = T; u.c.value.copy(gfx.cam.position); u.o.value.set(ORG.x % 26, 0, ORG.z % 64); u.d.value.set(fw.x * p.v * .07, 0, fw.z * p.v * .07); u.a.value = clamp((p.v - 22) / 34, 0, 1) * .8;
  gfx.smoke.update(vdt, { x: gfx.cam.position.x + ORG.x, y: gfx.cam.position.y, z: gfx.cam.position.z + ORG.z }); if (mode === 'play') for (let i = 0; i < 2; i++) { const e = i ? .85 : -.85, q = S.tr.pos(p.s - 1.4, p.x + e, {}); gfx.skid.put(i, q.x, 0, q.z, Math.cos(q.h), Math.sin(q.h), clamp((p.slip - .35) * 1.4, 0, .8)); const w = S.tr.pos(b.f - 3.9 * b.k, b.x + e * b.k * 1.1, {}); if (b.st !== 'hide') gfx.skid.put(i + 2, w.x, 0, w.z, Math.cos(w.h), Math.sin(w.h), b.st === 'whiff' || b.st === 'grow' ? .8 : 0); } gfx.skid.mesh.position.set(-ORG.x, 0, -ORG.z);
  shake *= Math.exp(-dt * 5); flash *= Math.exp(-dt * 7); fpul = Math.max(0, fpul - dt * 1.9); const g = S.gap, rd = mode === 'play' && b.st !== 'hide' ? (g < 5 ? .75 + .25 * Math.sin(T * 18) : ['tell', 'lunge'].includes(b.st) ? .4 + .2 * Math.sin(T * 24) : g < 10 ? .25 + .1 * Math.sin(T * 9) : 0) : 0; red += (rd - red) * Math.min(1, dt * 10);
  gfx.size(gfx.cv.clientWidth || innerWidth, gfx.cv.clientHeight || innerHeight); const sub = mirror(dt); mf++;
  gfx.render({ t: T, ex: 1.2, rad: sv.shake ? cm.rad : cm.rad * .4, fp: fpul, wd: mode === 'play' ? clamp((p.v - 27) / 28, 0, 1.2) ** 1.5 * (sv.shake ? .42 : .16) + (p.boost > 0 ? .2 : 0) : 0, sub, subNew: mf % (gfx.tier > 1 ? 2 : 3) === 0, subHide: [me.root], boss: boss.root, bossOut: out || !boss.root.visible, vp: cm.vp, cc: cm.cc, ca: shake * .35 + (p.boost > 0 ? .12 : 0), fl: flash, red, wet: 0 });
  if (sub && snapIn > 0 && (snapIn -= dt) <= 0) grab(sub);
  sound(dt); hud(dt);
}
function grab(b) { try { const k = gfx.W / b.w, c = document.createElement('canvas'); c.width = 720; c.height = Math.round(720 * b.hh / b.ww); c.getContext('2d').drawImage(gfx.cv, b.x * k, b.y * k, b.ww * k, b.hh * k, 0, 0, c.width, c.height); snap = c.toDataURL('image/jpeg', .82); } catch { } }
/* 自車のブースト炎・タイヤの煙・壁の火花 */
function fx(dt) { const p = S.p; if (!dt || !(mode === 'play')) return; const n = dt * 60; if (p.slip > .4 && Math.random() < n * .4) puff(p.s - 1.6, p.x + (Math.random() < .5 ? -.9 : .9), .2, .35, 1.6, .6, p.slip * .3, p.v * .5); if (p.wall && Math.random() < n * .8) spark(p.s, p.x + p.wall, .5, 2); if (S.b.st === 'whiff' && Math.random() < n) puff(S.b.f - 3 * S.b.k, S.b.x + (Math.random() - .5) * 2 * S.b.k, .3, .6, 2.4, .8, .32, S.b.v * .5);
  if (p.boost > 0) { const o = S.tr.pos(p.s - 2.6, p.x, tmp), X = o.x - ORG.x, Z = o.z - ORG.z, c = Math.cos(o.h), s = Math.sin(o.h), G = gfx.traffic, r = .8 + Math.random() * .5; for (const e of [-.52, .52]) { for (let i = 0; i < 4; i++) G.gl(X + c * e - s * i * .28, .3, Z + s * e + c * i * .28, (.4 - i * .07) * r, .5 + i * .8, 1.3, 4 - i * .8); G.gl(X + c * e, .3, Z + s * e, .22 * r, 4, 5, 7); } G.glow.geometry.instanceCount = G.ng; } }
/* 突進コースの赤い帯 */
function laneFx(dt) { const b = S.b, on = mode === 'play' && (b.st === 'tell' || b.st === 'lunge'), u = lane.material.uniforms; u.a.value += ((on ? 1 : 0) - u.a.value) * Math.min(1, dt * 10); lane.visible = u.a.value > .02; if (!lane.visible) return; const a = Math.max(b.f, S.p.s - 14), len = S.p.s + 34 - a, P = lane.geometry.attributes.position, w = S.bw() / 2 + .1; if (on) lane.x = b.tx; for (let i = 0; i <= lane.N; i++) { const s = a + len * i / lane.N, l = S.tr.pos(s, clamp(lane.x - w, -7.6, 7.6), tmp); P.setXYZ(i * 2, l.x - ORG.x, .035, l.z - ORG.z); const r = S.tr.pos(s, clamp(lane.x + w, -7.6, 7.6), tmp); P.setXYZ(i * 2 + 1, r.x - ORG.x, .035, r.z - ORG.z); } P.needsUpdate = true; u.t.value = T % 100; u.l.value = len; u.k.value = b.lock || b.st === 'lunge' ? 1 : 0; }
function sound(dt) {
  const p = S.p, g = S.gap, play = mode === 'play', k = S.tr.sec(p.s).k; if (play && S.b.st !== 'hide' && g < 10) { beep -= dt; if (beep < 0) { beep = g < 5 ? .13 : .3; Snd.warn(g < 5 ? 1 : 0); } } Snd.set({ rpm: p.rpm, load: p.boost > 0 ? 1 : p.brake ? .1 : .5, slip: clamp(p.slip - .3, 0, 1), eng: play ? .9 : 0, v: play ? p.v : 0, rain: 0, nos: p.boost > 0 && play ? 1 : 0, scr: p.wall && play ? 1 : 0, tun: k === 'tunnel' ? 1 : k === 'deck' ? .4 : 0, siren: E && E.sir ? .35 : 0, t: T, ts }); const lv = S.lv;
  Snd.tick(mode === 'title' || mode === 'result' ? 1 : play ? (S.b.st === 'hide' ? 0 : lv > 2 ? 3 : lv > 1 ? 1 : 2) : 0, lv, play && S.b.st !== 'hide' ? clamp(1 - g / 70, .12, 1) : 0);
}
const H = {}; const put = (id, v) => { if (H[id] !== v) { H[id] = v; $(id).textContent = v; } }, cls = (id, c) => { if (H[id + 'c'] !== c) { H[id + 'c'] = c; $(id).className = c; } }, sty = (id, k, v) => { if (H[id + k] !== v) { H[id + k] = v; $(id).style[k] = v; } };
let shown = 0;
function hud(dt) {
  if (mode !== 'play') { shown = 0; return; } const p = S.p, b = S.b, g = Math.max(0, S.gap), hid = b.st === 'hide'; zoomT = Math.max(0, zoomT - dt); cls('mir', (zoomT > 0 ? 'big ' : '') + (['tell', 'lunge'].includes(b.st) ? 'hot ' : '') + (g < 5 && !hid ? 'near' : ''));
  put('lvN', 'LEVEL ' + S.lv); put('lvT', LEVELS[S.lv].n); cls('ang', 'l' + S.lv); sty('agB', 'transform', `scaleX(${(S.anger / 100).toFixed(3)})`); put('gap', hid ? '--' : g >= 79.5 ? '80+' : g.toFixed(0)); cls('gapW', g < 5 && !hid ? 'x' : g < 10 && !hid ? 'w' : ''); put('spd', Math.round(p.v * KMH)); put('left', fmt(Math.max(0, S.tr.len - p.s))); sty('prB', 'transform', `scaleX(${clamp(p.s / S.tr.len, 0, 1).toFixed(3)})`); const tot = S.total; shown += (tot - shown) * Math.min(1, dt * 9); put('sco', fmt(Math.abs(tot - shown) < 3 ? tot : shown));
  const c = p.boost > 0 ? p.boost / 3 : 1 - p.cd / 8; sty('bRing', 'strokeDashoffset', ((1 - c) * 276).toFixed(0)); cls('boost', p.boost > 0 ? 'on' : p.cd > 0 ? 'cd' : 'rdy'); put('bTx', p.boost > 0 ? '加速中' : p.cd > 0 ? Math.ceil(p.cd) + '秒' : 'BOOST');
  /* 最初の数回だけ、その場面で一言教える */
  if (S.t > 5 && S.n.shield < 1) { const c = S.cars.find(c => c.big && c.s - p.s < 34 && c.s > p.s - 4); if (c) once('s', 'トラックを抜いて前に入れ。盾になる！', 3.4); } if (g < 11 && p.cd <= 0 && b.st === 'chase' && S.t > 9) once('b', coarse ? '追いつかれる！ BOOSTを押せ' : '追いつかれる！ Spaceでブースト', 2.6); if (!told.f && p.s > 2450) { told.f = 1; say('最終追跡。安全地帯まで550m！', 2.6); p.cd = 0; }
}

/* ---------- 品質の自動調整・ループ ---------- */
const perf = { t: 0, n: 0 }; function quality() { gfx.tier = sv.q === 'auto' ? (coarse ? 1 : 2) : +sv.q; gfx.scale = 1; }
function loop(now) { requestAnimationFrame(loop); if (window.MANUAL) return; const raw = (now - last) / 1000; last = now; if (document.hidden || raw <= 0 || mode === 'pause') return; tick(Math.min(raw, .05)); if (sv.q === 'auto' && raw < .3) { perf.t += raw; perf.n++; if (perf.t > 1.3) { const ms = perf.t / perf.n * 1000; if (ms > 21) { if (gfx.scale > .75) gfx.scale -= .12; else if (gfx.tier > 0) { gfx.tier--; gfx.scale = .95; } else if (ms > 30 && gfx.scale > .5) gfx.scale -= .1; } perf.t = perf.n = 0; } } }
function pause(on) { if (on && mode === 'play') { mode = 'pause'; show('pause'); Snd.hush(true); if (Snd.c) Snd.set({ rpm: 0, load: 0, slip: 0, eng: 0, v: 0, rain: 0, nos: 0, scr: 0, tun: 0, siren: 0, t: 0 }); } else if (!on && mode === 'pause') { mode = 'play'; show(null); Snd.hush(false); last = performance.now(); } }
let from = 'title';
const ACT = { copy() { copyText(); }, go() { start(); }, retry() { start(); }, menu() { title(); }, how() { from = mode === 'pause' ? 'pause' : 'title'; show('how'); }, opt() { from = mode === 'pause' ? 'pause' : 'title'; opts(); show('opt'); }, back() { show(from); }, pause() { pause(true); }, resume() { pause(false); }, skip() { if (E && E.t > 1) finish(); } };
function opts() { document.querySelectorAll('[data-set]').forEach(b => { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(sv[k]) === v); }); }
function bind() {
  document.addEventListener('click', e => { const s = e.target.closest('[data-set]'), a = e.target.closest('[data-a]'); if (!s && !a) return; Snd.on = sv.snd; Snd.bgm = sv.bgm; Snd.start(); Snd.ui(); if (s) { const [k, v] = s.dataset.set.split(':'); sv[k] = v === 'true' ? true : v === 'false' ? false : v; save(); opts(); if (k === 'snd') Snd.vol(sv.snd); if (k === 'bgm') Snd.music(sv.bgm); if (k === 'q') quality(); } else ACT[a.dataset.a]?.(); });
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && mode === 'play') e.preventDefault(); if (e.repeat) return; keys[k] = 1; if (k === 'escape') { if (mode === 'play') pause(true); else if (mode === 'pause') pause(false); } if ((k === ' ' || k === 'enter') && !e.target.closest('button,a')) { if (mode === 'title' && !$('title').hidden || mode === 'result') { e.preventDefault(); Snd.on = sv.snd; Snd.bgm = sv.bgm; Snd.start(); keys[k] = 0; start(); } else if (mode === 'end') ACT.skip(); } }); addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; touch.x = touch.boost = touch.brake = 0; }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
  const pad = $('pad'), st = $('stick'), nb = $('nub'); let id = null, x0 = 0; const end = e => { if (e.pointerId !== id) return; id = null; touch.x = 0; st.classList.remove('on'); nb.style.transform = ''; st.style.left = st.style.top = ''; };
  pad.addEventListener('pointerdown', e => { if (id !== null || mode !== 'play') return; id = e.pointerId; try { pad.setPointerCapture(id); } catch { } x0 = e.clientX; st.style.left = clamp(e.clientX, 70, innerWidth - 70) + 'px'; st.style.top = clamp(e.clientY, 70, innerHeight - 70) + 'px'; st.classList.add('on'); }); pad.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let d = e.clientX - x0; if (Math.abs(d) > 58) { x0 = e.clientX - Math.sign(d) * 58; d = Math.sign(d) * 58; } touch.x = Math.abs(d) < 5 ? 0 : clamp(d / 44, -1, 1); nb.style.transform = `translateX(${clamp(d, -46, 46)}px)`; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, end);
  for (const [i, k] of [['boost', 'boost'], ['brake', 'brake']]) { const n = $(i); n.addEventListener('pointerdown', e => { e.preventDefault(); touch[k] = 1; n.classList.add('dn'); try { n.setPointerCapture(e.pointerId); } catch { } }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) n.addEventListener(q, () => { touch[k] = 0; n.classList.remove('dn'); }); } document.addEventListener('contextmenu', e => e.preventDefault());
}
let key;
async function boot() {
  try {
    gfx = new Gfx($('cv')); const b = atob(window.APEX37), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); window.APEX37 = ''; await loadCar(u.buffer); try { await Promise.race([Promise.all([document.fonts.load('900 40px "M PLUS 1p"', '安全地帯雷神月夜珈琲車間距離激怒'), document.fonts.load('900 40px Overpass', 'TOKYO 0123'), document.fonts.load('400 40px "Dela Gothic One"', '完全暴走')]), new Promise(r => setTimeout(r, 2200))]); } catch { }
    makeAtlas(); quality(); S = new Sim(1); W = gfx.world; W.set(S.tr); gfx.traffic.reset(STAGE); me = makeCar('apex', rgb('#0b53c9'), rgb('#f4f8ff'), true, true); me.lod.visible = false; gfx.scene.add(me.root); boss = new Boss(gfx.scene); lane = makeLane(); gfx.scene.add(lane); key = new T3.PointLight(0xfff0e0, 3, 20, 1.3); gfx.scene.add(key); fogK = null; org(130); gfx.env(); bind(); title(); tick(.016); document.body.classList.add('ready'); last = performance.now(); requestAnimationFrame(loop);
  } catch (e) { console.error(e); $('load').innerHTML = '<p>3D描画を開始できませんでした。<br>ブラウザを更新するか、別のブラウザで開いてください。</p>'; }
}
