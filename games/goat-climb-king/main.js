/* GOAT CLIMB KING — main.js  ゲーム進行・カメラ・演出・入力・画面 */
(function () {
'use strict';
const { clamp, lerp, sm, frame, toWorld, surf, AREAS, LANES, PICK, SLABS, VTOP, iceAt } = W, { add, sub, nrm, len, cross, dot } = V3, $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('gck.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('gck.' + k, JSON.stringify(v)); } catch { } } };
const opt = Object.assign({ bgm: 70, se: 90, shake: 60, nomiss: '0', q: 'auto', ghost: '1', rv: '1', skin: 0 }, store.get('opt', {}));
const best = Object.assign({ score: 0, time: 0, alt: 0, jump: 0, speed: 0, combo: 0, clears: 0, nomiss: 0, plays: 0 }, store.get('best', {}));
const SKINS = [['白', [1, 1, 1], () => true, 'はじめから'], ['黒', [.13, .12, .13], b => b.clears >= 1, '1回登頂'], ['夕焼け', [1.15, .58, .28], b => b.combo >= 10, 'コンボ10倍'], ['氷河', [.55, .85, 1.25], b => b.time && b.time <= 150, '2分30秒以内に登頂'], ['王者の金', [1.5, 1.02, .28], b => b.nomiss >= 1, 'ノーミス登頂']];
const save = () => { store.set('opt', opt); };
let RV = null, rrig = [], rkFl = 0; let R, A = new GameAudio(), S, rig = new GoatRig(), grig = new GoatRig(), mode = 'load', prev, T = 0, slow = 1, pausedFrom = null, intro = 0, goalT = 0, shake = 0, hitStop = 0, ghostRec = [], ghostBest = store.get('ghost', null), trail = [], fovK = 0, camYaw = 0, camPit = 0, camHold = 0, side = .5, bleatT = 0, tut = {}, danger = 0, look = 0;
const cam = { p: [0, 3, 10], t: [0, 0, 0], u: 0 };

// ---- 入力 ----
const K = {}, In = { x: 0, y: 0, jump: false, grip: false, jp: false, gp: false, gold: false };
addEventListener('keydown', e => { if (e.repeat) return; const k = e.code; K[k] = 1; if (mode === 'play') { if (k === 'Space') In.jp = true; if (/^Shift/.test(k)) In.gp = true; if (k === 'KeyE') In.gold = true; if (k === 'Escape' || k === 'KeyP') pause(); if (k === 'Space' || /^Arrow/.test(k)) e.preventDefault(); } else if (mode === 'pause' && (k === 'Escape' || k === 'KeyP')) resume(); });
addEventListener('keyup', e => { K[e.code] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
const ptr = { stick: null, look: null }; const stick = $('stick'), nub = $('nub');
const hold = (el, on, off) => { el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch { } el.classList.add('dn'); on(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => { el.classList.remove('dn'); off(); }); el.addEventListener('contextmenu', e => e.preventDefault()); };
hold($('bJ'), () => { In.jp = true; In.jump = true; }, () => { In.jump = false; }); hold($('bG'), () => { In.gp = true; In.grip = true; }, () => { In.grip = false; }); hold($('bE'), () => { In.gold = true; }, () => { });
addEventListener('pointerdown', e => { if (mode !== 'play' || e.target.closest('button')) return; e.preventDefault(); if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .46 && ptr.stick === null) { ptr.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; const r = 62; stick.style.left = clamp(e.clientX - r, 4, innerWidth * .5) + 'px'; stick.style.bottom = 'auto'; stick.style.top = clamp(e.clientY - r, 90, innerHeight - r * 2 - 4) + 'px'; ptr.stick.x = clamp(e.clientX, r + 4, innerWidth * .5 + r); } else if (!ptr.look) ptr.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, { passive: false });
addEventListener('pointermove', e => { const s = ptr.stick, l = ptr.look; if (s && s.id === e.pointerId) { let x = (e.clientX - s.x) / 50, y = (s.y - e.clientY) / 50; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } In.x = Math.abs(x) < .14 ? 0 : x; In.y = Math.abs(y) < .12 ? 0 : y; nub.style.transform = `translate(${x * 40}px,${-y * 40}px)`; } else if (l && l.id === e.pointerId) { camYaw = clamp(camYaw - (e.clientX - l.x) * .006, -1.25, 1.25); camPit = clamp(camPit + (e.clientY - l.y) * .005, -.6, .7); l.x = e.clientX; l.y = e.clientY; camHold = 1.6; } });
const pup = e => { if (ptr.stick?.id === e.pointerId) { ptr.stick = null; In.x = In.y = 0; nub.style.transform = ''; stick.style.cssText = ''; } if (ptr.look?.id === e.pointerId) ptr.look = null; }; addEventListener('pointerup', pup); addEventListener('pointercancel', pup);
document.addEventListener('touchmove', e => { if (!e.target.closest('.card')) e.preventDefault(); }, { passive: false }); document.addEventListener('contextmenu', e => e.preventDefault());
const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0; if (!touch) $('ctl').style.display = 'none';
function input() { let x = In.x, y = In.y; if (K.KeyA || K.ArrowLeft) x -= 1; if (K.KeyD || K.ArrowRight) x += 1; if (K.KeyW || K.ArrowUp) y += 1; if (K.KeyS || K.ArrowDown) y -= 1; return { x: clamp(x, -1, 1), y: clamp(y, -1, 1), jumpHeld: In.jump || !!K.Space, jumpPress: In.jp, grip: In.grip || !!K.ShiftLeft || !!K.ShiftRight, gripPress: In.gp, gold: In.gold }; }

// ---- 画面 ----
const show = id => { document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); $('hud').classList.toggle('on', mode === 'play' || mode === 'pause'); };
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`, num = n => Math.round(n).toLocaleString('ja-JP');
let back = 'title';
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; A.init(); A.fx('ui'); if (b.dataset.open) { back = mode === 'pause' ? 'pz' : 'title'; if (b.dataset.open === 'rec') drawRec(); show(b.dataset.open); } if ('close' in b.dataset) show(back); const g = b.parentElement.dataset.k; if (g) { opt[g] = b.dataset.v; save(); drawSet(); if (g === 'q') quality(true); } if (b.dataset.skin) { opt.skin = +b.dataset.skin; save(); drawRec(); } });
function drawSet() { for (const [id, k] of [['sB', 'bgm'], ['sE', 'se'], ['sK', 'shake']]) { $(id).value = opt[k]; $(id).nextElementSibling.textContent = opt[k]; } document.querySelectorAll('[data-k]').forEach(d => [...d.children].forEach(b => b.setAttribute('aria-pressed', String(opt[d.dataset.k]) === b.dataset.v))); A.bgm = opt.bgm / 100; A.se = opt.se / 100; A.vol(); }
for (const [id, k] of [['sB', 'bgm'], ['sE', 'se'], ['sK', 'shake']]) $(id).addEventListener('input', e => { opt[k] = +e.target.value; save(); drawSet(); });
const rows = l => l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
function drawRec() { $('recs').innerHTML = rows([['最高スコア', num(best.score)], ['最速登頂', best.time ? fmt(best.time) : 'まだなし'], ['最高到達', num(best.alt) + 'm'], ['最大ジャンプ', num(best.jump) + 'm'], ['最高速度', num(best.speed) + 'km/h'], ['最大コンボ', '×' + best.combo], ['登頂回数', best.clears + '回'], ['ノーミス登頂', best.nomiss + '回'], ['優勝', (best.wins || 0) + '回'], ['最高順位', best.rank ? best.rank + '位' : 'まだなし']]); $('skins').innerHTML = SKINS.map(([n, , ok], i) => `<button data-skin="${i}" aria-pressed="${opt.skin === i}" ${ok(best) ? '' : 'disabled'}>${n}</button>`).join(''); const l = SKINS.filter(s => !s[2](best)); $('skh').textContent = l.length ? '未解放：' + l.map(s => `${s[0]}（${s[3]}）`).join('、') : 'すべて解放しました。'; }
$('bPlay').onclick = () => start(); $('pause').onclick = () => pause(); $('zR').onclick = () => resume(); $('zT').onclick = $('rR').onclick = () => start(true); $('zH').onclick = $('rH').onclick = () => title();
$('rC').onclick = async () => { const t = shareText; try { await navigator.clipboard.writeText(t); $('rC').textContent = 'コピーしました'; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); $('rC').textContent = ok ? 'コピーしました' : 'コピーできません'; } setTimeout(() => $('rC').textContent = '結果をコピー', 1800); }; let shareText = '';
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); if (A.c) document.hidden ? A.c.suspend() : A.c.resume(); });
function pause() { if (mode !== 'play' || S.done) return; mode = 'pause'; show('pz'); } function resume() { mode = 'play'; show(''); }
function title() { mode = 'title'; RV = null; S = new Sim({ seed: 3 }); S.v = -22; S.u = 3; S.h = S.ground(S.u, S.v); S.normal(S.n, 1); rig = new GoatRig(); A.music('title'); A.wind(0, 0); R.parts = []; R.fx = []; T = 0; show('title'); }
function start(quick) {
  A.init(); mode = 'play'; S = new Sim({ on: ev, nomiss: opt.nomiss === '1' }); RV = opt.rv === 'off' ? null : new Rivals({ lv: +opt.rv, on: rev }); rrig = RIVAL_DEF.map(() => new GoatRig()); rkFl = 0; last.mt = 0; $('rk').className = ''; $('rk').hidden = !RV; $('hud').classList.toggle('rv', !!RV); if (RV) S.u = 0; rig = new GoatRig(); grig = new GoatRig(); intro = quick ? 0 : 2.8; goalT = 0; trail = []; ghostRec = []; R.parts = []; R.fx = []; shake = hitStop = 0; camYaw = camPit = 0; cam.init = false; In.jp = In.gp = In.gold = false; best.plays++; tut = {}; ended = false; gi = 0; A.music('play'); A.int = 0; A.gold = 0; show(''); $('pop').innerHTML = ''; if (quick) { if (!RV) area(0); } else A.yell('wow');
  if (best.plays <= 3) msg(touch ? 'スティックを上へ。山頂をめざせ！' : 'Wで前進。山頂をめざせ！', 4);
}
let msgT = 0, msgHot = 0; function msg(t, d = 2.6, hot) { if (msgHot && !hot && msgT > 0) return; $('mT').textContent = t; $('msg').style.opacity = 1; $('msg').classList.toggle('hot', !!hot); msgHot = hot; msgT = d; }
function pop(t, g) { const d = document.createElement('div'); d.textContent = t; if (g) d.className = 'g'; const p = $('pop'); while (p.children.length > 2) p.firstChild.remove(); p.append(d); setTimeout(() => d.remove(), 1150); }
function area(i) { $('aN').textContent = AREAS[i].name; $('aS').textContent = AREAS[i].sub; const a = $('area'); a.classList.remove('go'); void a.offsetWidth; a.classList.add('go'); }

// ---- 演出 ----
const wp = (u, v, h) => toWorld(u, v, h, [0, 0, 0]), rn = (a, b) => a + Math.random() * (b - a);
const dustC = v => v < 250 ? [.55, .47, .33] : v < 1000 ? [.62, .58, .52] : v < 1800 ? [.78, .50, .32] : [.86, .92, 1];
function dust(p, n, s, spd = 2, N = [0, 0, 1]) { const c = dustC(S.v); for (let i = 0; i < n; i++) R.part(add(p, [rn(-.4, .4), rn(-.3, .3), rn(-.3, .3)]), [rn(-spd, spd) + N[0] * spd * .6, rn(-spd, spd) * .7 + N[1] * spd * .6, rn(-spd, spd) + N[2] * spd * .6], s * rn(.6, 1.3), [...c, rn(.25, .5)], rn(.5, 1.1), 0, { gr: 2.3, dr: 2.4 }); }
function chips(p, n, s, spd, c) { for (let i = 0; i < n; i++) R.part(p, [rn(-spd, spd), rn(-spd * .3, spd), rn(0, spd)], s * rn(.4, 1.3), [...c, 1], rn(.6, 1.3), 2, { g: 16, dr: .5 }); }
function spark(p, n, spd, c, s = .16, l = .7) { for (let i = 0; i < n; i++) R.part(p, [rn(-spd, spd), rn(-spd, spd), rn(-spd, spd)], s * rn(.5, 1.5), [...c, 1], rn(l * .5, l * 1.4), 1, { dr: 2.5, gr: .5 }); }
const plane = (p, N, up, s, s2 = s) => { const x = nrm(cross(up, N)), y = cross(N, x); return M4.basis(x.map(v => v * s), y.map(v => v * s2), N, p); };
function ring(p, N, s0, s1, L, c) { R.fx.push({ t: 0, L, k: 0, m: f => plane(p, N, Math.abs(N[1]) > .95 ? [0, 0, 1] : [0, 1, 0], lerp(s0, s1, 1 - Math.pow(1 - f.t / L, 3))), col: f => [...c, 1 - f.t / L], a: () => .92 }); }
const LAB = { perfect: '完璧な着地', wallkick: '壁キック', near: 'ギリギリ回避', miracle: '奇跡の復帰', gold: '黄金覚醒' };
function ev(n, d) {
  const p = rig.pos || [0, 0, 0], N = S?.n || [0, 1, 0];
  switch (n) {
    case 'jump': A.fx(d.c > .55 ? 'big' : 'jump'); dust(p, 5 + d.c * 10, .4 + d.c * .5, 3 + d.c * 3, N); if (d.c > .55) { ring(add(p, N, .2), N, 1, 7, .5, [1, .95, .85]); shake = .35; A.yell('yeah'); if (Math.random() < .4) A.bleat(.8, 1.1); } break;
    case 'land': A.fx('land', clamp(d.imp / 18, .4, 1.2)); dust(p, 4 + d.imp * .5, .5, 3.4, N); shake = Math.max(shake, d.imp * .016); if (d.perfect) { A.fx('perfect'); ring(add(p, N, .2), N, .6, 5, .45, [1, .8, .2]); spark(p, 12, 6, [1.6, 1.1, .3]); } break;
    case 'score': pop(`${d.label} +${num(d.p)}`, d.kind !== 'near'); break;
    case 'kick': { const q = wp(d.u, d.v, d.h); A.fx('kick'); hitStop = d.miracle ? .13 : .07; shake = .8; chips(q, 22, .2 * d.r, 11, dustC(S.v).map(x => x * .7)); dust(q, 14, 1.1 * d.r, 7); const F = nrm(sub(cam.p, q)); ring(q, F, 1, 11, .5, [1.4, 1.1, .7]); spark(q, 14, 14, [2, 1.3, .5], .2); A.bleat(.7, 1.2); if (d.miracle) { A.yell('yeah'); ring(q, F, 1, 20, .8, [2, 1.3, .3]); } break; }
    case 'wallkick': A.fx('kick'); dust(p, 10, .6, 5, N); shake = .35; break;
    case 'bump': A.fx('land', .5); dust(p, 3, .4, 2, N); break;
    case 'slip': A.fx('slip'); A.yell('scare'); msg('GRIP!', 2.4, 1); break;
    case 'stumble': A.fx('crumble'); A.fx('slip'); A.bleat(.4, 1.35); chips(add(p, rig.Fw || N, .6), 14, .16, 5, dustC(S.v).map(x => x * .7)); dust(p, 6, .5, 3, N); shake = Math.max(shake, .45); msg('足場が崩れた！ GRIP!', .8, 1); break;
    case 'hold': A.fx('save'); dust(p, 6, .4, 3, N); msgT = 0; msgHot = 0; $('msg').style.opacity = 0; break;
    case 'save': A.fx('save'); dust(p, 10, .5, 4, N); msgT = 0; msgHot = 0; hitStop = .06; break;
    case 'fall': fallV = S.alt; A.yell('scare'); A.bleat(1, 1.3); shake = .7; if (d.why === 'rock') A.fx('kick'); dust(p, 12, .8, 6, N); break;
    case 'miss': A.bleat(1.2, .75); A.fx('gust'); msg('メェ〜〜〜！', 1.6, 1); break;
    case 'respawn': R.flash = .4; msgT = 0; msgHot = 0; msg('すぐ再挑戦！', 1.4); dust(wp(S.u, S.v, S.h), 14, .7, 4); cam.init = false; trail = []; rig.vh = null; rig.tw = 0; break;
    case 'gold': A.fx('gold'); A.gold = 1; A.bleat(1.3, 1.35); A.yell('yeah'); shake = .9; hitStop = .16; R.flash = .5; ring(p, nrm(sub(cam.p, p)), 1, 26, 1, [2.4, 1.5, .3]); spark(add(p, N), 40, 16, [2.4, 1.5, .4], .25, 1); break;
    case 'goldEnd': A.gold = 0; break;
    case 'pick': A.fx('pick'); spark(wp(d.q.u, d.q.v, d.q.h), 8, 4, [1.8, 1.3, .3]); break;
    case 'check': if (S.cp) { A.fx('check'); pop('チェックポイント'); } break;
    case 'area': area(d.i); A.int = d.i; if (RV) $('aS').textContent = `${RV.rank}位で到達`; if (RV && d.i === 4) msg('ここから最後の勝負！', 2.4); break;
    case 'rockwarn': A.fx('rumble'); if (d.r.r > 1.9) A.fx('warn'); break;
    case 'rockhit': { const q = wp(d.r.u, d.r.v, d.r.h - d.r.r); if (Math.abs(d.r.v - S.v) < 60) { dust(q, 3, .8 * d.r.r, 3); } break; }
    case 'smash': { const q = wp(d.r.u, d.r.v, d.r.h); A.fx('kick'); chips(q, 20, .3, 13, [.6, .5, .4]); spark(q, 12, 12, [2, 1.4, .4]); shake = .5; break; }
    case 'hit': A.fx('land', 1.2); shake = .6; chips(p, 8, .2, 7, [.5, .45, .4]); break;
    case 'crack': A.fx('crumble'); msg('足場が崩れる！', 1.2); break;
    case 'collapse': { const s = d.s; for (let i = 0; i < 6; i++) { const q = wp(s.u + rn(-5, 5), s.v + rn(-s.hv, s.hv), S.slabH(s, s.v) - 1); chips(q, 4, .5, 5, [.5, .32, .2]); dust(q, 2, 2, 3); } A.fx('crumble'); break; }
    case 'windwarn': A.fx('warn'); break; case 'gust': A.fx('gust'); break;
    case 'boltwarn': A.fx('warn'); break;
    case 'bolt': { const b = wp(d.b.u, d.b.v, d.b.h); A.fx('thunder'); R.flash = 1.1; shake = .8; let q = [...b]; for (let i = 0; i < 70; i++) { const nq = add(q, [rn(-1.5, 1.5), 1.9, rn(-.6, 1.4)]); R.part(q, [0, 0, 0], .75, [2.6, 2.8, 4.2, 1], rn(.16, .32), 1, { gr: .4, w: .5 }); q = nq; } spark(b, 24, 13, [1.8, 2, 3], .25); dust(b, 10, 1.4, 6); break; }
    case 'goal': goalT = 0; A.music('win'); A.gold = 0; A.yell('yeah'); A.bleat(1.4, 1); R.flash = .35; ghostSave(); break;
    case 'over': setTimeout(() => finish(false), 700); break;
  }
}
// ライバルの出来事
function rev(n, d) {
  const r = d.r, p = r && r.q ? wp(r.u, r.v, r.h) : null, nr = p && Math.abs(r.v - S.v) < 70;
  switch (n) {
    case 'rank': rkFl = d.up ? .9 : -.9; if (d.up) A.fx(d.r === 1 ? 'perfect' : 'pick'); else A.fx('warn'); break;
    case 'rfall': if (d.why) { A.fx('kick'); A.bleat(.8, .8); hitStop = .08; shake = .6; ring(add(p, S.n, 1), nrm(sub(cam.p, p)), 1, 9, .45, [1.5, 1.1, .6]); chips(p, 14, .18, 9, dustC(S.v).map(x => x * .7)); } else if (nr) { A.fx('crumble'); A.bleat(.4, .9); } if (nr) dust(p, 12, .8, 6, r.n); break;
    case 'rland': if (nr) dust(p, 5, .5, 3, r.n); break;
    case 'butted': A.fx('land', 1.2); A.bleat(.6, 1.3); shake = .7; dust(rig.pos, 10, .6, 5, S.n); msg('体当たりされた！', 1, 1); break;
    case 'rgold': A.fx('gold'); msg(`${r.q.n}が黄金覚醒！`, 1.8); break;
    case 'rgoal': A.fx('gust'); msg(d.r.fin === 1 ? `${r.q.n}が一番乗り… まだ${d.r.fin + 1}位をねらえる！` : `${r.q.n}が${d.r.fin}位で到着`, 2.4); break;
  }
}
function ghostSave() { if (!best.time || S.t < best.time) { ghostBest = ghostRec; store.set('ghost', ghostRec); } }
let ended = false;
function finish(win) {
  if (ended) return; ended = true; mode = 'result'; const nb = S.score > best.score, nt = win && (!best.time || S.t < best.time); const pre = SKINS.map(s => s[2](best));
  best.score = Math.max(best.score, S.score); best.alt = Math.max(best.alt, S.best); best.jump = Math.max(best.jump, S.maxJump); best.speed = Math.max(best.speed, S.maxSpeed); best.combo = Math.max(best.combo, S.maxCombo); if (win) { best.clears++; if (nt) best.time = S.t; if (S.miss === 0) best.nomiss++; } store.set('best', best); const un = SKINS.filter((s, i) => !pre[i] && s[2](best)).map(s => s[0]);
  const l = S.laneM.indexOf(Math.max(...S.laneM)); $('rN').textContent = (win ? '登頂成功' : '登頂失敗') + (nb ? '・自己ベスト更新' : '') + (un.length ? `・毛色「${un.join('」「')}」を解放` : ''); $('rS').textContent = num(S.score);
  const rk = RV && win ? RV.rank : 0; if (rk) { best.wins = (best.wins || 0) + (rk === 1 ? 1 : 0); best.rank = Math.min(best.rank || 9, rk); store.set('best', best); $('rS').textContent = rk === 1 ? '優勝！' : rk + '位'; $('rN').textContent = ['', '山の王者になった', 'あと一歩', '表彰台に入った', '次は勝てる', '次は勝てる'][rk] + (nb ? '・自己ベスト更新' : '') + (un.length ? `・毛色「${un.join('」「')}」を解放` : ''); }
  $('rL').innerHTML = rows([...(rk ? [['スコア', num(S.score)]] : []), [win ? 'クリアタイム' : '到達高度', win ? fmt(S.t) : num(S.best) + 'm'], ['主なルート', LANES[l].name], ['最高速度', num(S.maxSpeed) + 'km/h'], ['最大ジャンプ', num(S.maxJump) + 'm'], ['最大コンボ', '×' + S.maxCombo], ['落石キック', S.kickN + '回'], ['完璧な着地', S.perfN + '回'], ['ミス', S.miss + '回']]);
  shareText = `GOAT CLIMB KING ${win ? '登頂成功 ' + fmt(S.t) + (rk ? `／5頭中${rk}位` : '') : '到達 ' + num(S.best) + 'm'}\nスコア ${num(S.score)}／最大ジャンプ ${num(S.maxJump)}m／コンボ ×${S.maxCombo}\n人間には絶壁。ヤギには道路。\nhttps://cuichunxue.github.io/Mini_game/#/play/goat-climb-king`; show('res');
}

// ---- カメラ ----
// ヤギ a からカメラ b までの線が岩にどれだけ埋まるか（0より大きいと隠れる）。first=true なら、ふさがる手前までの割合を返す
function blocked(a, b, f, p, first) { let m = -9; for (let i = 1; i <= 8; i++) { const k = i / 8, q = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k - p[j]), d = surf(clamp(p[0] + q[0], -75, 75), S.v + q[1] * f.s - q[2] * f.c) + .35 - (S.h + q[1] * f.c + q[2] * f.s); if (d > m) m = d; if (first && d > 0) return (i - 1) / 8; } return first ? 1 : m; }
// ヤギが画面の端やボタンの下へ行かないように、見る向きを直す
function keepIn(e, t, g, fov, port, st) {
  for (let i = 0; i < 2; i++) {
    const d = sub(t, e), L = len(d), F = nrm(d), X = nrm(cross(F, [0, 1, 0])), U = cross(X, F), q = sub(g, e), z = dot(q, F), k = Math.tan(fov / 2), ka = k * innerWidth / innerHeight; if (z < .3 * len(q)) { t = [...g]; continue; }
    const sx = dot(q, X) / z / ka, sy = dot(q, U) / z / k, cx = clamp(sx, port ? -.36 : -.4, port ? .22 : .3), cy = clamp(sy, port ? -.32 : -.45, port ? .3 : .16); t = add(add(t, X, (sx - cx) * ka * L * st), U, (sy - cy) * k * L * st);
  } return t;
}
const av = { y: 0, e: 0, k: 1, pick: 0 }; let peek = 0, beatT = 0, fallV = 0, pebT = 0;
function camera(dt, port) {
  const f = { ...frame(S.v) }, N = [0, f.c, f.s], TT = [0, f.s, -f.c], th = f.th, st = sm(.6, 1.45, th), p = rig.pos, fall = S.mode === 'fall' || S.mode === 'dead', gold = S.goldT > 0 ? 1 : 0;
  const spd = clamp(S.speed / 200), big = S.mode === 'air' ? clamp(S.big || 0) : 0; if (camHold > 0) camHold -= dt; else { camYaw *= Math.exp(-2.5 * dt); camPit *= Math.exp(-2.5 * dt); }
  const tgSide = (Math.sin(S.v / 260 + .9) > 0 ? 1 : -1) * (port ? 1.12 : .95); side = lerp(side, tgSide, 1 - Math.exp(-.7 * dt)); const yaw0 = side * st + camYaw, dist = lerp(6.6, port ? 9.8 : 10.4, st) + big * 3 + gold * 1.5 + (fall ? 2 : 0) + (port ? 1.4 : 0) + spd * 1.6;
  // のぞき込み：しがみつき・滑り・落下のあいだは、上から谷底を見下ろす
  const pk = st > .5 ? (fall ? 1 : S.mode === 'slip' ? .8 : S.stT > 0 ? .3 : S.clingT > .35 || S.mode === 'ground' && S.speed < 6 && S.t > 1 ? .85 : 0) : 0; peek = lerp(peek, pk, 1 - Math.exp(-(fall || S.mode === 'slip' ? 5 : 2.6) * dt));
  // 平地：背後の低い位置／絶壁：壁の外の真横寄りに出て、上の道と足元の谷を同時に見せる
  const el0 = lerp(.30, port ? 1.05 : 1.15, st) + peek * (fall ? 1.0 : .72) + camPit, ce = add(p, N, 1.4), off = (yaw, el) => { const back = Math.cos(el), out = Math.sin(el); const d = add(TT.map(x => -x * back * dist), N, out * dist); return add(d.map(x => x * Math.cos(yaw)), [1, 0, 0], Math.sin(yaw) * dist); };
  // 岩でヤギが隠れるときは、見える側へ回り込む
  let ty = 0, te = 0; if (st > .3 && !fall) { const C = [[0, 0], [-yaw0 * .35, 0], [-yaw0 * 1.65, 0], [-yaw0 * 2, 0], [-yaw0, .1]]; let bi = 0, bm = 1e9; for (const i of [0, av.pick, 1, 2, 3, 4]) { const m = blocked(ce, add(ce, off(yaw0 + C[i][0], el0 + C[i][1])), f, p); if (m < bm - .05) { bm = m; bi = i; } if (m <= -.3) break; } av.pick = bi; [ty, te] = C[bi]; } else av.pick = 0;
  { const a = 1 - Math.exp(-(av.pick ? 5 : 2) * dt); av.y = lerp(av.y, ty, a); av.e = lerp(av.e, te, a); } const d = off(yaw0 + av.y, el0 + av.e);
  const lead = lerp(3.2, (port ? 3.8 : 3.5) + clamp(S.sv * .05, -1, 1.2), st) - peek * (fall ? 7 : 5.5), tg = add(add(add(ce, TT, lead), N, st * (port ? 2.2 : 1.6) * (1 - peek * .5)), [1, 0, 0], S.su * .05); let ep = add(ce, d); // 岩へのめり込み防止
  { const du = ep[0], dz = sub(ep, p), v2 = S.v + dz[1] * f.s - dz[2] * f.c, h2 = S.h + dz[1] * f.c + dz[2] * f.s, g = surf(clamp(du, -75, 75), v2) + 1.5; if (h2 < g) ep = add(ep, N, g - h2); }
  if (!cam.init) { cam.p = ep; cam.t = tg; cam.init = true; cam.pp = p; } else { const mv = sub(p, cam.pp); if (len(mv) < 30) { cam.p = add(cam.p, mv, .93); cam.t = add(cam.t, mv, .96); } cam.pp = p; const a = 1 - Math.exp(-(fall ? 3 : 6.5) * dt), b = 1 - Math.exp(-9 * dt); cam.p = cam.p.map((x, i) => lerp(x, ep[i], a)); cam.t = cam.t.map((x, i) => lerp(x, tg[i], b)); }
  fovK = lerp(fovK, spd * .5 + big * .22 + gold * .28, 1 - Math.exp(-4 * dt)); { const k = st > .3 && !fall ? Math.max(.3, blocked(ce, cam.p, f, p, true)) : 1; av.k = k < av.k ? k : lerp(av.k, k, 1 - Math.exp(-3 * dt)); } // それでも隠れるなら近づく
  const eye = cam.p.map((x, i) => lerp(ce[i], x, av.k)), fov = lerp(port ? 66 : 56, port ? 87 : 76, st) * Math.PI / 180 * (1 + fovK * .28);
  return { eye, target: keepIn(eye, [...cam.t], ce, fov, port, st), fov };
}

// ---- 毎フレーム ----
let gi = 0, quT = 0, frames = [];
function tick(dt) {
  T += dt; let I = null, sdt = dt; const port = innerHeight > innerWidth; let view; const hasS = !!S;
  if (hitStop > 0) { hitStop -= dt; sdt = dt * .06; }
  if (mode === 'play') {
    if (intro > 0) { intro -= dt; if (In.jp || In.jump || K.Space) intro = Math.min(intro, .5); if (intro <= 0 && !RV) area(0); In.jp = In.gp = In.gold = false; }
    else { I = globalThis.__bot ? globalThis.__bot.input(S, dt) : input(); let q = sdt * slow, n = Math.max(1, Math.ceil(q / .0167)); for (let i = 0; i < n; i++) { slow = lerp(slow, S.step(q / n, i ? { ...I, jumpPress: false, gripPress: false, gold: false } : I), .35); if (!S || mode !== 'play') break; } if (hitStop <= 0 || I.jumpPress) In.jp = In.gp = In.gold = false; }
    if (RV && intro <= 0) { RV.step(sdt * slow, S); if (S.t > 3 && !tut.go) { tut.go = 1; if (!S.area) { area(0); $('aS').textContent = '山頂へ一番乗りをめざせ！'; } } }
    if (!S.done && intro <= 0) { const k = Math.floor(S.t * 8); if (ghostRec.length / 3 <= k) ghostRec.push(+S.u.toFixed(1), +S.v.toFixed(1), +S.h.toFixed(1)); }
    if (S.mode === 'goal') { goalT += dt; if (goalT > 9.5) finish(true); if (goalT > 1.2 && (In.jp || In.gp)) { finish(true); } In.jp = In.gp = false; }
  } else if (mode === 'result') { goalT += dt; if (S.mode === 'goal') { S.step(dt, { x: 0, y: 0 }); if (RV) RV.step(dt, S); } }
  if (mode === 'pause') dt = sdt = 0;
  const ga = mode === 'result' && S.mode === 'goal' || S.mode === 'goal', eat = ga ? sm(3.2, 4.2, goalT) : mode === 'title' ? sm(.3, .8, Math.sin(T * .4)) : 0;
  if (mode === 'title' && (bleatT -= dt) < 0) { bleatT = 7; } look = lerp(look, mode === 'title' ? Math.sin(T * .5) * .5 * (1 - eat) : clamp(S.su * .02, -.3, .3), 1 - Math.exp(-4 * dt));
  if (mode === 'result' && S.mode !== 'goal') { S.mode = 'ground'; }
  rig.update(S, Math.max(1e-4, sdt * slow), T, { cling: I?.grip && S.mode === 'ground' && S.n[1] < .56 && S.v > 250, cheer: ga ? 1 : 0, eat, look, lookUp: mode === 'title' || intro > 0 ? .9 : 0 });
  if (ga && eat > .8 && Math.random() < dt * 1.6) A.fx('munch');
  effects(sdt * slow, I); R.t = T; R.step(sdt * lerp(1, slow, .6));
  // カメラ
  if (mode === 'title') { const p = rig.pos, a = Math.sin(T * .12) * .18; view = port ? { eye: add(p, [2.3 + a * 3, 1.25, 6.4]), target: add(p, [.35 + a * 2, 3.0, -4]), fov: 1.2 } : { eye: add(p, [-2.4 + a * 3, 1.5, 7]), target: add(p, [-4.2 + a * 2, 4.1, -4]), fov: .98 }; }
  else if (ga) { const p = rig.pos, a = .5 + goalT * .69, k = sm(0, 2.4, goalT), D = lerp(9, 6.4, sm(1, 6, goalT)) + (port ? 1.6 : 0); const c = camera(dt, port), e = add(p, [Math.sin(a) * D, 1.6 + 2.6 * Math.sin(goalT * .35 + .4), Math.cos(a) * D]); view = { eye: c.eye.map((x, i) => lerp(x, e[i], k)), target: c.target.map((x, i) => lerp(x, p[i] + (i === 1 ? mode === 'result' && port ? -1.6 : 1.7 : 0), k)), fov: lerp(c.fov, 1.02, k) }; if (view.eye[1] < p[1] + 1.2) view.eye[1] = p[1] + 1.2; }
  else { view = camera(dt, port); if (intro > 0) { const k = 1 - sm(0, 2.5, 2.8 - intro + .25), p = rig.pos; const e = add(p, [3.6, 1.0, 5.5]), t = add(p, [-2, 42, -52]); view.eye = view.eye.map((x, i) => lerp(x, e[i], k)); view.target = view.target.map((x, i) => lerp(x, t[i], k)); } }
  if (shake > .005) { const s = shake * shake * .5 * opt.shake / 60; view.eye = add(view.eye, [rn(-s, s), rn(-s, s), rn(-s, s)]); shake *= Math.exp(-6 * dt); }
  if (mode === 'result' && !port) { const r = nrm(cross(sub(view.target, view.eye), [0, 1, 0])); view.target = add(view.target, r, len(sub(view.target, view.eye)) * .42); }
  Object.assign(view, { v: S.v, focus: rig.pos, bones: rig.bones, tint: SKINS[opt.skin][1], furLen: .062 }); danger = lerp(danger, S.mode === 'slip' ? .9 : S.mode === 'fall' ? 1 : mode === 'play' && S.grip < 25 && S.mode === 'ground' && !S.done ? .4 : 0, 1 - Math.exp(-8 * Math.max(dt, .001)));
  { const hb = mode === 'play' && !S.done && (S.mode === 'slip' || S.mode === 'ground' && S.grip < 35 && S.n[1] < .56); if (hb && dt > 0) { if ((beatT -= dt) < 0) { beatT = S.mode === 'slip' ? .36 : lerp(.42, .85, S.grip / 35); A.fx('beat'); } } else beatT = 0; }
  if (S.v > 300 && !S.done) view.fogMul = .62; view.danger = danger; view.gold = S.goldT > 0 ? Math.min(1, S.goldT * 2) : 0; view.blur = mode === 'play' ? clamp((S.speed - 110) / 130) * .6 + (S.goldT > 0 ? .3 : 0) : 0; view.weather = weather(); view.ghosts = []; view.decals = [];
  if (S.goldT > 0 && trail.length) for (let i = 1; i < 4; i++) { const b = trail[trail.length - 1 - i * 2]; if (b) view.ghosts.push({ b, c: [2, 1.15, .25, .55 / i] }); }
  if (mode === 'play' && opt.ghost === '1' && ghostBest && !S.done && intro <= 0) { const k = S.t * 8, i = Math.floor(k) * 3, g = ghostBest; if (i + 5 < g.length) { const q = k % 1, o = { u: lerp(g[i], g[i + 3], q), v: lerp(g[i + 1], g[i + 4], q), h: lerp(g[i + 2], g[i + 5], q), su: (g[i + 3] - g[i]) * 8, sv: (g[i + 4] - g[i + 1]) * 8, sh: 0, mode: 'ground', charge: -1, impact: 0, n: [0, 0, 0], ground: S.ground, slabs: [] }; o.ground = (u, v) => surf(u, v); o.mode = o.h > surf(o.u, o.v) + .8 ? 'air' : 'ground'; const f = frame(o.v); o.n = [0, f.c, f.s]; o.head = Math.atan2(o.su, Math.max(.1, o.sv)); if (Math.abs(o.v - S.v) < 220) { grig.update(o, Math.max(dt, 1e-3), T, {}); view.ghosts.push({ b: grig.bones, c: [.5, .9, 1.6, .55] }); } } }
  view.rivals = []; if (RV) RV.list.forEach((r, i) => { const dv = r.v - S.v; if (dv < -90 || dv > 300) return; const g = rrig[i]; g.update(r, Math.max(1e-4, sdt * slow), T + i * 3, { cheer: r.fin === 1 ? 1 : 0 }); const d = len(sub(g.pos, view.eye)); if (d > 3) view.rivals.push({ b: g.bones, tint: r.q.c, gold: r.goldT > 0 ? Math.min(1, r.goldT * 2) : 0, p: g.pos, d }); if (r.goldT > 0 && dt > 0) R.part(add(g.pos, g.U, rn(.2, 2)), [rn(-1, 1), rn(-1, 2), rn(0, 2)], rn(.15, .5), [2.2, 1.35, .3, .9], rn(.4, .9), 1, { gr: .5 }); });
  scene(view); hud(dt, port, view); A.wind(mode === 'play' ? S.mode === 'fall' || S.mode === 'dead' ? 260 : S.speed : 0, S.wind.f + (mode === 'play' ? sm(280, 2300, S.v) * .3 : 0)); A.danger = danger; return view;
}
function effects(dt, I) {
  if (dt <= 0) return; const p = rig.pos, run = S.mode === 'ground' && Math.hypot(S.su, S.sv) > 5; if (rig.stepSound && mode === 'play') { A.fx(iceAt(S.v) > .5 ? 'ice' : 'hoof', run ? 1 : .5); if (run) dust(add(p, rig.Fw, -.5), 2, .32, 1.6, S.n); }
  if (S.mode === 'slip') { dust(add(p, rig.Fw, .5), 2, .4, 2.5, S.n); if (Math.random() < dt * 14) chips(p, 2, .13, 3, dustC(S.v).map(x => x * .6)); }
  // 蹴った小石が谷へ落ちていく
  if (run && mode === 'play' && S.n[1] < .5 && (pebT -= dt) < 0) { pebT = rn(.25, .7); chips(add(p, rig.Fw, -.7), 2, .11, 2.2, dustC(S.v).map(x => x * .65)); } if (S.goldT > 0) { trail.push(new Float32Array(rig.bones)); if (trail.length > 9) trail.shift(); for (let i = 0; i < 3; i++) R.part(add(add(p, rig.U, rn(.2, 2)), [rn(-.6, .6), 0, 0]), [rn(-1, 1), rn(-1, 2), rn(0, 2)], rn(.12, .4), [2.2, 1.35, .3, .9], rn(.4, .9), 1, { gr: .5 }); }
  if (I && S.charge > .2) { const c = clamp((S.charge - .16) / .75); if (Math.random() < .7) R.part(add(add(p, S.n, .2), [rn(-1.2, 1.2), rn(-1, 1), rn(0, .6)]), S.n.map(x => x * 3), .12 + c * .14, [1.6, 1.2 - c * .4, .5, .9], .4, 1); if (c >= 1 && !tut.full) { tut.full = 1; A.fx('pick'); ring(add(p, S.n, .2), S.n, 4, 1, .25, [1.8, 1.2, .3]); } } else tut.full = 0;
  for (const r of S.rocks) if (r.warn > 0) { if (Math.random() < dt * 22) dust(wp(r.u + rn(-2, 2), r.v, r.h), 1, .9, 3); } else if (Math.random() < dt * 14 && Math.abs(r.v - S.v) < 90) dust(wp(r.u, r.v, r.h), 1, .5 * r.r, 1); if (S.wind.f > .2) for (let i = 0; i < 2; i++) { const q = wp(S.u + rn(-16, 16) - S.wind.dir * 8, S.v + rn(-9, 14), S.h + rn(.5, 7)); R.part(q, [S.wind.dir * rn(26, 42), rn(-1, 1), 0], rn(.07, .13), [.9, .95, 1, .55], .5, 2, { w: 9 }); }
  if (S.mode === 'goal' && goalT < 7 && Math.random() < dt * 26) R.part(add(p, [rn(-7, 7), rn(5, 9), rn(-7, 7)]), [rn(-1, 1), -1.5, rn(-1, 1)], .075, [[1.2, .16, .1, 1], [1.2, .85, .1, 1], [.2, .55, 1.1, 1], [1, 1, .95, 1]][Math.random() * 4 | 0], 3.2, 2, { g: .6, dr: .8, w: 1.7 });
}
function weather() { const v = S.v, sn = sm(1700, 1950, v) * (1 - sm(2720, 3000, v)), g = S.wind.f * S.wind.dir; if (sn > .03) return { a: .85 * sn, c: [.95, .98, 1.05, .055], v: [1.5 + g * 24, -5.5, 2.5], n: 2600 }; if (v > 1020 && v < 1780) return { a: .4, c: [1.1, .72, .42, .035], v: [2.5, .5, 1], n: 900 }; if (v > 2950) return { a: .7, c: [1.7, 1.25, .6, .04], v: [.6, .7, .4], n: 700 }; if (v < 420) return { a: .5 * (1 - sm(250, 420, v)), c: [1.2, 1.2, .8, .035], v: [.7, .25, .5], n: 420 }; return null; }
const tmpN = v => { const f = frame(v); return { N: [0, f.c, f.s], T: [0, f.s, -f.c] }; };
function scene(view) {
  const row = Renderer.row, L = [[], [], []]; for (const r of S.rocks) if (r.warn <= 0) { const a = r.rot, b = r.ax, c = Math.cos(a), s = Math.sin(a), d = Math.cos(b), e = Math.sin(b); const can = S.v > 1030 && S.v < 1800, ice = S.v >= 1800 && S.v < 2700; L[r.k].push(row(M4.basis([d, 0, e], [-e * s, c, d * s], [-e * c, -s, d * c], wp(r.u, r.v, r.h), r.r * 1.12), can ? [1.5, .82, .5] : ice ? [1.2, 1.6, 1.9] : [1, 1, 1], .2)); }
  if (S.rescue && S.mode === 'fall') { const k = clamp(S.fallT / S.rescue.need, 0, 1.3), q = add(add(rig.pos, [Math.sin(S.v) * 4 * (1 - k), 19 * (1 - k) - 1.2, .8]), [0, 0, 0]), a = T * 5; L[1].push(row(M4.basis([Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)], q, 1.7), [1.5, 1, .55], .2)); view.rq = q; }
  L.forEach((l, i) => R.setInst(R.rockM[i], l));
  R.setInst(R.slabM, S.slabs.filter(s => !s.gone && Math.abs(s.v - S.v) < 700).map(s => { const { N, T: t } = tmpN(s.v), h = S.slabH(s, s.v) - 1.6 - s.off, sh = s.t >= 0 ? rn(-.06, .06) : 0; const m = M4.basis([(s.hu + 1.2), 0, 0], t.map(x => x * (s.hv + 1.6)), N.map(x => -x * 2.1), wp(s.u + sh, s.v, h)); return row(m, s.t >= 0 ? [1.4, .7, .55] : S.v > 1800 ? [1, 1.4, 1.8] : [1.15, .95, .8], .2); }));
  const pk = []; for (let i = 0; i < PICK.length && pk.length < 40; i++) { const q = PICK[i]; if (S.picks[i] || q.v < S.v - 25 || q.v > S.v + 260) continue; const { N } = tmpN(q.v), a = T * 1.8 + i, x = [Math.cos(a), 0, 0], y = nrm(add(N, [0, .5, 0])), z = nrm(cross([1, 0, 0], y)); const X = add([1, 0, 0].map(k => k * Math.cos(a)), z, Math.sin(a)), Z = cross(X, y); pk.push(row(M4.basis(X, y, Z, wp(q.u, q.v, q.h - .35 + Math.sin(T * 2.4 + i) * .16), 1.25), [1, 1, 1], 1)); } R.setInst(R.pickM, pk);
  for (const r of S.rocks) if (r.warn > 0) { const { N, T: t } = tmpN(S.v + 14); view.decals.push({ k: 2, m: () => plane(wp(r.u, S.v + 17, surf(clamp(r.u, -60, 60), S.v + 17, true) + 2.2), N, t, r.r + .7, 19), col: () => [2, .35, .12, .75 * Math.min(1, r.warn * 3)], a: () => 0 }); }
  for (const b of S.bolts) if (!b.hit) { const { N, T: t } = tmpN(b.v), k = b.t / 1.25; view.decals.push({ k: 1, m: () => plane(wp(b.u, b.v, b.h + .8), N, t, 4.8), col: () => k > .7 && Math.sin(b.t * 60) > 0 ? [3, 3, 3.4, 1] : [1.1, 1.5, 3, 1], a: () => k }); }
  if (S.mode === 'air' && S.airT > .15) { const g = S.ground(S.u, S.v), h = S.h - g; if (h > .8) view.decals.push({ k: 0, m: () => plane(wp(S.u, S.v, g + .35), S.n, tmpN(S.v).T, 1 + clamp(h / 9) * 1.8), col: () => S.sh < 0 && h < 4.5 ? [2, 1.3, .2, .9] : [1, 1, 1, .4], a: () => .85 }); }
}
// ---- HUD ----
const arc = k => { const a0 = 2.36, a1 = lerp(a0, a0 + 1.57, k), r = 40; return `M${Math.cos(a0) * r} ${Math.sin(a0) * r}A${r} ${r} 0 0 1 ${Math.cos(a1) * r} ${Math.sin(a1) * r}`; }; $('gB').setAttribute('d', arc(1)); let last = {}; const txt = (id, t) => { if (last[id] !== t) { last[id] = t; $(id).textContent = t; } };
const proj = p => { const m = R.VP; if (!m) return null; const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return w > 0 ? [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * innerWidth, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * innerHeight] : null; };
const RC = RIVAL_DEF.map(q => { const i = document.createElement('i'), u = document.createElement('u'); i.style.setProperty('--c', q.hex); u.textContent = q.n; i.append(u); i.hidden = true; $('tags').append(i); return i; });
function race(dt) { // 順位と、前後の相手。走行中は名前を出さず、色の三角だけ
  const nm = S.t < 3; $('tags').classList.toggle('nm', nm); const W0 = innerWidth, H0 = innerHeight;
  RC.forEach((e, i) => { const r = RV && RV.list[i], g = rrig[i], d = r ? Math.abs(r.v - S.v) : 0; let q = null; if (r && !S.done && !r.fin && intro <= 0 && d < 260 && r.v > S.v - 60 && (nm || d > 3) && g.pos) q = proj(add(g.pos, [0, 3.1, 0])); if (!q || q[0] < 12 || q[0] > W0 - 12 || q[1] < 70 || q[1] > H0 - 40) { if (!e.hidden) e.hidden = true; return; } e.hidden = false; e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; });
  if (!RV) return; txt('rkN', String(RV.rank)); let a = null, b = null; for (const r of RV.list) { if (r.fin) continue; const d = r.v - S.v; if (d > 0 && (!a || d < a.v - S.v)) a = r; if (d <= 0 && (!b || d > b.v - S.v)) b = r; }
  for (const [id, r, t] of [['rkA', a, '前'], ['rkB', b, '後']]) { const s = r ? `${r.q.n} ${Math.abs(Math.round(r.v - S.v))}m` : '−', key = id + (r ? r.i : ''); if (last[id] !== s) { last[id] = s; $(id).innerHTML = `${t} ${r ? `<em style="background:${r.q.hex}"></em>` : ''}${s}`; } }
  if (rkFl) { $('rk').className = rkFl > 0 ? 'up' : 'dn'; rkFl = Math.abs(rkFl) <= dt ? 0 : rkFl - Math.sign(rkFl) * dt; if (!rkFl) $('rk').className = ''; }
  RV.list.forEach((r, i) => { const m = $('mr' + i); if (m) m.setAttribute('transform', `translate(13 ${$('mt').clientHeight * (1 - Math.min(3000, frame(r.v).y * W.ALT) / 3000)})`); });
}
function hud(dt, port, view) {
  if (msgT > 0 && (msgT -= dt) <= 0) { $('msg').style.opacity = 0; msgHot = 0; } if (mode !== 'play') return; const a = Math.min(3000, S.alt); txt('hA', num(a) + 'm'); const dn = S.mode === 'dead' || S.mode === 'fall'; $('hA').style.color = dn ? '#ff6a50' : ''; txt('hR', dn ? `▼ ${num(Math.max(0, fallV - a))}m 落下中` : S.done ? '登頂！' : `山頂まで ${num(3000 - S.best)}m`); txt('hS', `${num(S.speed)} km/h`); txt('hP', num(S.score)); txt('hT', fmt(S.t));
  race(dt); $('hud').style.opacity = intro > 0 ? 0 : S.done ? 0 : 1; $('ctl').style.pointerEvents = S.done ? 'none' : ''; $('combo').style.opacity = S.combo > 1 ? 1 : 0; if (S.combo > 1) { txt('hC', '×' + S.mult); $('hCb').style.width = S.comboT / 7 * 90 + 'px'; }
  const q = proj(add(rig.pos, rig.U || [0, 1, 0], 1.2)); if (q) $('grip').style.transform = `translate(${q[0] - 34}px,${q[1]}px)`; const g = S.grip / 100; $('grip').style.opacity = S.mode === 'ground' && g >= 1 || S.goldT > 0 || S.mode === 'fall' || S.mode === 'dead' ? 0 : 1; $('gF').setAttribute('d', arc(Math.max(.01, g))); $('gF').setAttribute('stroke', g < .25 ? '#ff4a33' : g < .5 ? '#ffc21f' : '#fff');
  $('eF').setAttribute('stroke-dashoffset', 207 * (1 - (S.goldT > 0 ? S.goldT / 5 : S.gauge / 100))); const full = S.gauge >= 100; $('bE').classList.toggle('full', full); $('eI').setAttribute('fill', full || S.goldT > 0 ? '#ffc21f' : '#ffffff80'); if (full && !tut.gold) { tut.gold = 1; msg(touch ? '雷ボタンで黄金覚醒！' : 'Eキーで黄金覚醒！', 3.5); } if (!full) tut.gold = tut.gold && S.goldT > 0;
  const c = $('cue'); if (S.mode === 'fall' && S.rescue && view.rq) { const r = proj(rig.pos) || [innerWidth / 2, innerHeight / 2]; c.style.display = 'block'; c.style.transform = `translate(${clamp(r[0], 90, innerWidth - 90)}px,${clamp(r[1], 120, innerHeight - 240)}px)`; const k = S.fallT / S.rescue.need; $('cR').setAttribute('r', Math.max(20, lerp(90, 36, k))); $('cR').setAttribute('stroke', S.kicked ? '#889' : Math.abs(S.fallT - S.rescue.need) < .26 ? '#fff' : '#ffc21f'); } else c.style.display = 'none';
  const w = S.wind, wn = w.warn || w.f > .3; $('wind').style.display = wn && !S.done ? 'block' : 'none'; if (wn) txt('wT', (w.dir > 0 ? '強風 →→' : '←← 強風') + (w.f > .3 ? ' GRIPで耐えろ' : ''));
  if (best.plays <= 3 && S.mode !== 'fall') { if (S.v > 95 && !tut.j) { tut.j = 1; msg(touch ? 'JUMP長押しで大ジャンプ' : 'Space長押しで大ジャンプ', 3); } if (S.v > 300 && !tut.g) { tut.g = 1; msg('壁ではグリップが減る。黄金の草で回復', 3.4); } if (S.grip < 35 && S.mode === 'ground' && S.n[1] < .56 && !tut.r) { tut.r = 1; msg('GRIP長押しで休める', 3); } if (S.v > 1060 && !tut.k) { tut.k = 1; msg('空中で岩に近づいたらJUMP', 3.4); } } for (const [v] of W.DEAD) if (Math.abs(S.u - W.lane(1, v)) < 16 && S.v > v - 75 && S.v < v - 8) msg('行き止まり！ 左右の尾根へ壁キック', .4); for (const [v] of W.CHASM) if (S.v > v - 95 && S.v < v - 40 && S.mode !== 'fall' && S.mode !== 'dead' && W.laneOf(S.u, S.v) > 0) msg('巨大な亀裂！ 溜めジャンプ', .4);
  if (!last.mt || last.mth !== innerHeight) { last.mth = innerHeight; last.mt = 1; const h = $('mt').clientHeight; if (h > 40) { let s = `<path d="M0 ${h}L13 0L26 ${h}Z" fill="#17222e73"/>`; AREAS.forEach((e, i) => { if (i) { const y = h * (1 - frame(e.v).y * W.ALT / 3000); s += `<path d="M4 ${y}H22" stroke="#fff9" stroke-width="2"/>`; } }); $('mts').innerHTML = s + RIVAL_DEF.map((q, i) => RV ? `<g id="mr${i}"><circle r="5" fill="${q.hex}" stroke="#fff" stroke-width="1.5"/></g>` : '').join('') + `<g id="mg"><path d="M22 0l13-8v16z" fill="#e23a24" stroke="#fff" stroke-width="2"/></g>`; } } const mg = $('mg'); if (mg) mg.setAttribute('transform', `translate(0 ${$('mt').clientHeight * (1 - a / 3000)})`);
}
// ---- 画質の自動調整 ----
function quality(force) { const low = opt.q === 'low' || (opt.q === 'auto' && R.auto < .75), dpr = Math.min(devicePixelRatio || 1, opt.q === 'high' ? 2 : low ? 1.15 : 1.7) * (opt.q === 'auto' ? lerp(.72, 1, clamp(R.auto)) : opt.q === 'low' ? .8 : 1); const q = low ? 0 : 1; if (R.q !== q) { R.q = q; R.w = 0; } R.resize(innerWidth * dpr, innerHeight * dpr); }
function autoQ(ms) { if (opt.q !== 'auto' || mode !== 'play') return; frames.push(ms); if (frames.length < 50) return; frames.sort((a, b) => a - b); const m = frames[25]; frames = []; if (m > 24 && R.auto > 0) { R.auto = Math.max(0, R.auto - (m > 34 ? .4 : .2)); quality(); } }
addEventListener('resize', () => R?.chunks && quality());
function loop(t) { requestAnimationFrame(loop); if (globalThis.__hold) return; const raw = Math.min(200, t - (prev || t)); prev = t; autoQ(raw); draw(Math.min(.05, raw / 1000)); }
function draw(dt) { const v = tick(dt); R.render(v, S); }
async function boot() {
  try { R = new Renderer($('cv')); } catch (e) { $('err').style.display = 'block'; if (e.message !== 'webgl2') $('errt').textContent = '描画の初期化に失敗しました：' + e.message.slice(0, 160); console.error(e.message); return; }
  R.auto = 1; const nap = () => new Promise(r => setTimeout(r)); let t0 = performance.now(); for (const p of R.buildTerrain()) if (performance.now() - t0 > 40) { $('ldb').style.width = p * 78 + '%'; await nap(); t0 = performance.now(); }
  $('ldt').textContent = '木と草を植えています'; await nap(); R.buildFar(); R.buildProps(); $('ldb').style.width = '90%'; $('ldt').textContent = 'ヤギの毛をとかしています'; await nap(); buildGoat(R); drawSet(); if (!SKINS[opt.skin] || !SKINS[opt.skin][2](best)) opt.skin = 0; quality(); title(); prev = 0; requestAnimationFrame(loop); globalThis.__ready = 1;
}
if (globalThis.__test) globalThis.__g = { get S() { return S; }, get mode() { return mode; }, tick, draw, start, finish, title, sim: n => { const r = R.render; for (let i = 0; i < n; i++) tick(1 / 60); }, set intro(v) { intro = v; }, R: () => R, rig: () => rig, cam };
boot();
})();
