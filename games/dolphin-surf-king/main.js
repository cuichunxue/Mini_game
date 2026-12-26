/* main.js : 入力・画面・記録・メインループ */
(function (D) {
'use strict';
const $ = i => document.getElementById(i), { game: G, view: W, audio: A, R, E, clamp } = D, cv = $('c'), I = G.inp;
const DEF = { snd: 1, shk: 1, slo: 1, tip: 1, q: 'auto', diff: 1, skin: 'blue', un: ['blue'], rec: {} }; let sv = { ...DEF };
try { sv = { ...DEF, ...JSON.parse(localStorage.getItem('dolphin-surf-king') || '{}') }; } catch (e) { }
if (!localStorageSafe() && matchMedia('(prefers-reduced-motion:reduce)').matches) sv.shk = sv.slo = 0;
function localStorageSafe() { try { return localStorage.getItem('dolphin-surf-king'); } catch (e) { return null; } }
const save = () => { try { localStorage.setItem('dolphin-surf-king', JSON.stringify(sv)); } catch (e) { } };
const show = (id, v = true) => { $(id).hidden = !v; }, touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; document.body.classList.toggle('nt', !touch);
let ready = false, q = 0, scale = 1, cw = 0, ch = 0, need = true;

// ---------- 画質 ----------
const QN = { auto: '自動', high: '高', mid: '中', low: '低' };
function fit() { need = false; cw = innerWidth; ch = innerHeight; const d = Math.min(devicePixelRatio || 1, 2), big = Math.max(cw, ch) * d; let s = sv.q === 'high' ? 1 : sv.q === 'mid' ? .78 : sv.q === 'low' ? .56 : scale; q = sv.q === 'high' ? 0 : sv.q === 'mid' ? 1 : sv.q === 'low' ? 2 : s > .85 && !touch ? 0 : s > .62 ? 1 : 2; s *= Math.min(1, 1920 / big); const w = Math.max(320, Math.round(cw * d * s)), h = Math.max(180, Math.round(ch * d * s)); cv.width = w; cv.height = h; R.resize(w, h, q); }
addEventListener('resize', () => { need = true; });
let ft = 0, fn = 0; function adapt(dt) { if (sv.q !== 'auto' || G.state !== 'play') return; ft += dt; fn++; if (fn < 75) return; const a = ft / fn; ft = fn = 0; if (a > .0235 && scale > .42) { scale = Math.max(.42, scale * (a > .034 ? .76 : .87)); need = true; } }

// ---------- 入力 ----------
const K = {}; let stick = null, sx = 0, sy = 0; const hold = {}; let sw = null;
const ST = $('stk'), act = { bJ: () => { I.jump = 1; }, bD: () => { hold.dive = 1; }, bA: () => { I.dash = 1; }, bS: () => { I.sonar = 1; }, bG: () => { I.gold = 1; } };
for (const id in act) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); A.unlock(); act[id](); b.classList.add('p'); try { b.setPointerCapture(e.pointerId); } catch (_) { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('p'); if (id === 'bD') hold.dive = 0; }); }
cv.addEventListener('pointerdown', e => { A.unlock(); if (e.pointerType === 'mouse' || G.state !== 'play') return; if (e.clientX < cw * .46 && !stick) { stick = { id: e.pointerId, x: Math.max(70, e.clientX), y: Math.min(ch - 70, e.clientY) }; ST.style.left = stick.x + 'px'; ST.style.top = stick.y + 'px'; show('stk'); mv(e); } else sw = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
const mv = e => { let x = (e.clientX - stick.x) / 52, y = (e.clientY - stick.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } sx = Math.abs(x) < .1 ? 0 : x; sy = Math.abs(y) < .15 ? 0 : -y; ST.firstElementChild.style.transform = `translate(${x * 42}px,${y * 42}px)`; };
addEventListener('pointermove', e => { if (stick && e.pointerId === stick.id) mv(e); else if (sw && e.pointerId === sw.id) { const x = e.clientX - sw.x, y = e.clientY - sw.y; if (Math.hypot(x, y) > 34) { I.trick = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down'); sw.x = e.clientX; sw.y = e.clientY; } } });
const end = e => { if (stick && e.pointerId === stick.id) { stick = null; sx = sy = 0; show('stk', false); } if (sw && e.pointerId === sw.id) sw = null; }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => { const k = e.code; if (/^(Space|Arrow)/.test(k) && G.state === 'play') e.preventDefault(); if (e.repeat) return; A.unlock(); K[k] = 1; if (k === 'Escape' || k === 'KeyP') { const m = ['how', 'set', 'skin'].find(i => !$(i).hidden); if (m) show(m, false); else if (G.state === 'play') pause(); else if (G.state === 'pause') cont(); return; }
  if (G.state === 'play') { if (k === 'Space') I.jump = 1; if (k === 'KeyJ') I.dash = 1; if (k === 'KeyK') I.sonar = 1; if (k === 'KeyE') I.gold = 1; if (G.P.mode === 'air' && k.startsWith('Arrow')) I.trick = k.slice(5).toLowerCase(); } else if (k === 'KeyR' && !$('res').hidden) begin(); });
addEventListener('keyup', e => { K[e.code] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; hold.dive = 0; if (G.state === 'play') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'play') pause(); A.pause(true); } else A.pause(false); });
function input() { const ar = G.P.mode !== 'air'; I.x = clamp(sx + (K.KeyD || (ar && K.ArrowRight) ? 1 : 0) - (K.KeyA || (ar && K.ArrowLeft) ? 1 : 0), -1, 1); I.y = clamp(sy + (K.KeyW || (ar && K.ArrowUp) ? 1 : 0) - (K.KeyS || (ar && K.ArrowDown) ? 1 : 0), -1, 1); I.dive = !!(hold.dive || K.ShiftLeft || K.ShiftRight); }

// ---------- 画面の文字 ----------
const box = $('msg'); let zt = 0, tt = 0, lastD = 0, prevBest = 0, bestShown = false;
G.msg = (t, type = 'good', dur = 1.3, pts) => { const el = document.createElement('div'); el.className = type; el.textContent = t; if (pts) { const s = document.createElement('small'); s.textContent = '+' + pts.toLocaleString(); el.append(s); } box.append(el); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, dur * 1000); };
G.snd = (n, v) => { if (n === 'over') setTimeout(() => A.play(n), 250); else A.play(n, v); };
G.ev = (n, a, b) => { if (n === 'zone') { $('zone').firstElementChild.textContent = a < 6 ? 'ZONE ' + a : 'FINAL'; $('zone').lastElementChild.textContent = b; $('zone').classList.add('on'); zt = 2.2; } else if (n === 'tip') { if (!sv.tip) return; $('tip').textContent = touch ? a : a.replace('DIVE で', 'Shift で').replace('指を離すと', '離すと').replace('空中でスワイプすると', '空中で矢印キーを押すと').replace('JUMP', 'Space'); $('tip').classList.add('on'); tt = b; } else if (n === 'ready') G.msg(touch ? '覚醒ゲージ 100%！' : '覚醒ゲージ 100%！ Eキー', 'gold', 1.8); else if (n === 'bossWarn') G.msg(a, 'danger', 1.7); else if (n === 'tired') G.msg('スタミナ切れ', 'bad', .7); else if (n === 'over' || n === 'goal') fin = n === 'goal' ? 5.4 : .9; };
let fin = 0; const mks = Array.from({ length: 6 }, () => { const e = document.createElement('div'); e.className = 'mk d'; e.textContent = '!'; e.hidden = true; $('mks').append(e); return e; });
const hud = { hp: -1 }, el = { st: $('bst').querySelector('i'), ox: $('box').querySelector('i'), pg: $('pg').querySelector('i'), pu: $('pg').querySelector('u'), km: $('km').firstElementChild, gap: $('gap'), sp: $('sp').firstElementChild, sc: $('sc') };
const txt = (e, t) => { if (e.textContent !== t) e.textContent = t; };
function drawHud(dt) {
  const P = G.P; if (hud.hp !== P.hp || hud.m !== G.df.hp) { hud.hp = P.hp; hud.m = G.df.hp; $('hp').innerHTML = Array.from({ length: G.df.hp }, (_, i) => `<i class="${i < P.hp ? '' : 'x'}"></i>`).join(''); }
  el.st.style.transform = `scaleX(${P.st / 100})`; el.ox.style.transform = `scaleX(${P.ox / 100})`; $('bst').classList.toggle('low', P.st < 20); $('box').classList.toggle('low', P.ox < 35); const pr = clamp(P.s / G.GOAL) * 100; el.pg.style.width = el.pu.style.left = pr + '%'; txt(el.km, '島まで ' + Math.max(0, Math.ceil(G.GOAL - P.s)).toLocaleString() + 'm'); txt(el.gap, G.chase && G.chase.H > 12 && !E.barrel ? '／ 後ろの波 ' + Math.max(0, Math.round(G.gap)) + 'm' : ''); txt(el.sp, String(Math.round(P.spd * 3.6))); txt(el.sc, Math.floor(G.score).toLocaleString());
  for (const [id, k] of [['bJ', 'jump'], ['bD', 'dive'], ['bA', 'dash'], ['bS', 'sonar']]) { const [c, cd] = G.TECH[k]; $(id).style.setProperty('--cd', P.st < c * (P.gold > 0 ? .4 : 1) ? 1 : (P.cd[k] / cd).toFixed(2)); } const sky = G.canSky(); if (hud.sky !== sky) { hud.sky = sky; $('bJ').classList.toggle('sky', sky); $('bJ').textContent = sky ? 'SKY!' : 'JUMP'; } $('bG').style.setProperty('--q', P.gauge.toFixed(0)); $('bG').classList.toggle('on', P.gauge >= 100 && P.gold <= 0);
  if (zt > 0 && (zt -= dt) <= 0) $('zone').classList.remove('on'); if (tt > 0 && (tt -= dt) <= 0) $('tip').classList.remove('on');
  if (!bestShown && prevBest && G.score > prevBest && G.state === 'play') { bestShown = true; G.msg('自己ベスト更新中！', 'gold', 2); A.play('best'); }
  let n = 0; const mark = (a, big) => { if (n >= 6) return; const p = W.project([a.x, Math.max(a.y, D.surf(a.x, a.s)) + (big ? 5 : 2.4), -a.s], cw, ch), m = mks[n++], off = !p || !p.f || p.x < 34 || p.x > cw - 34, x = off ? ((p && p.f ? p.x < cw / 2 : a.x < P.x) ? 34 : cw - 34) : p.x, y = off ? ch * .46 : clamp(p.y, 60, ch - 80); m.hidden = false; m.classList.toggle('e', off); m.style.transform = `translate(${x | 0}px,${y | 0}px)` + (off ? ` rotate(${x < cw / 2 ? 45 : -135}deg)` : ''); };
  if (G.state === 'play' && !(G.cine > 0)) { for (const a of G.sharks) if (['spot', 'leap', 'ahead', 'lunge'].includes(a.st) || (a.st === 'chase' && a.t > a.wait - .8)) if (!a.fin && a.s > P.s - 30) mark(a); const b = G.boss; if (b && (b.st === 'breach' && b.t < b.dur || b.st === 'sweep' && b.t < b.dur)) mark(b, 1); } for (; n < 6; n++) mks[n].hidden = true;
}

// ---------- 進行 ----------
function begin() { A.unlock(); A.play('ui'); for (const s of ['title', 'res', 'pause']) show(s, false); show('hud'); box.textContent = ''; $('tip').classList.remove('on'); $('zone').classList.remove('on'); G.slowOK = !!sv.slo; W.shakeOK = !!sv.shk; prevBest = (sv.rec['d' + sv.diff] || {}).score || 0; bestShown = false; fin = 0; I.jump = I.dash = I.sonar = I.gold = 0; I.trick = null; G.start(sv.diff); W.reset(); hud.hp = -1; if (document.activeElement) document.activeElement.blur(); }
function toTitle() { G.start(sv.diff, 5); G.state = 'title'; G.msgT = 0; W.reset(); for (const s of ['hud', 'res', 'pause']) show(s, false); show('title'); const r = sv.rec['d' + sv.diff]; $('bestT').textContent = r ? `${G.DIFF[sv.diff].n}の自己ベスト ${r.score.toLocaleString()}点` + (r.time ? `・${r.time.toFixed(1)}秒` : '') : (touch && innerHeight > innerWidth ? '横向きだと海が広く見えます' : ''); }
function pause() { G.state = 'pause'; show('pause'); stick = null; sx = sy = 0; show('stk', false); A.pause(true); } function cont() { show('pause', false); G.state = 'play'; last = 0; A.pause(false); }
let copyT = '';
function result() {
  const win = G.state === 'goal', b = G.best, id = 'd' + sv.diff, o = sv.rec[id] || {}, r = { ...o }, nw = {}, up = (k, v, less) => { if (o[k] == null || (less ? v < o[k] : v > o[k])) { r[k] = v; nw[k] = o[k] != null || k === 'score'; } }; up('score', Math.floor(G.score)); up('spd', b.spd); up('jump', b.jump); up('ride', b.ride); up('dive', b.dive); up('dodge', G.dodge); if (win) up('time', G.t, true); sv.rec[id] = r;
  const un = [], add = (k, v) => { if (v && !sv.un.includes(k)) { sv.un.push(k); un.push(W.SKINS.find(a => a.id === k).n); } }; add('pink', win); add('white', win && !G.hits); add('black', G.near >= 3); add('green', win && sv.diff >= 2); save();
  $('rT').textContent = win ? (G.hits ? '島に到達！' : 'PERFECT CLEAR！') : `${Math.floor(G.P.s).toLocaleString()}m まで進んだ！`; $('rS').textContent = (win ? '仲間のイルカといっしょに、夕日の島へ。' : 'イルカが子供を安全な海まで運んでくれた。') + (un.length ? ` 新しい色「${un.join('」「')}」が使えるようになった！` : '');
  const f = [['スコア', Math.floor(G.score).toLocaleString(), 'score'], [win ? 'タイム' : '進んだ距離', win ? G.t.toFixed(1) + '秒' : Math.floor(G.P.s).toLocaleString() + 'm', win ? 'time' : ''], ['最高速度', Math.round(b.spd) + 'km/h', 'spd'], ['最大ジャンプ', Math.round(b.jump) + 'm', 'jump'], ['最大波乗り', Math.round(b.ride) + 'm', 'ride'], ['サメ回避', G.dodge + '回', 'dodge']]; const dl = $('rD'); dl.textContent = ''; for (const [n, v, k] of f) { const w = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = n; dd.textContent = v; dd.className = 'd'; if (nw[k]) { const e = document.createElement('em'); e.textContent = '自己ベスト更新'; dd.append(e); } w.append(dt, dd); dl.append(w); }
  if (nw.score) A.play('best'); copyT = `DOLPHIN SURF KING（${G.df.n}）\n${win ? (G.hits ? '島に到達' : 'ノーミスで島に到達') + ` ${G.t.toFixed(1)}秒` : Math.floor(G.P.s) + 'mまで'}・${Math.floor(G.score).toLocaleString()}点\n最高${Math.round(b.spd)}km/h・ジャンプ${Math.round(b.jump)}m・サメ回避${G.dodge}回\n逃げるな。巨大波に乗れ！\nhttps://cuichunxue.github.io/Mini_game/#/play/dolphin-surf-king`; $('cpy').textContent = '結果をコピー'; show('hud', false); show('res');
}
const seg = (id, L, cur, f) => { const g = $(id); g.textContent = ''; for (const [k, n, dis] of L) { const b = document.createElement('button'); b.textContent = n; b.disabled = !!dis; b.setAttribute('aria-pressed', String(k === cur())); b.onclick = () => { A.unlock(); A.play('ui'); f(k); save(); for (const x of g.children) x.setAttribute('aria-pressed', String(x === b)); }; g.append(b); } };
function wire() {
  seg('df', G.DIFF.map((d, i) => [i, d.n]), () => sv.diff, k => { sv.diff = k; toTitle(); }); seg('oQ', Object.entries(QN), () => sv.q, k => { sv.q = k; scale = 1; need = true; });
  $('go').onclick = $('again').onclick = $('rst').onclick = () => { A.pause(false); begin(); }; $('toT').onclick = $('quit').onclick = () => { A.pause(false); toTitle(); }; $('cont').onclick = cont; $('pa').onclick = pause;
  document.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { A.unlock(); if (b.dataset.o === 'skin') skins(); show(b.dataset.o); }; }); document.querySelectorAll('.x').forEach(b => { b.onclick = () => { b.closest('section').hidden = true; }; });
  for (const [i, k, f] of [['oSnd', 'snd', v => A.set(v)], ['oShk', 'shk', v => { W.shakeOK = v; }], ['oSlo', 'slo', v => { G.slowOK = v; }], ['oTip', 'tip', () => { }]]) { $(i).checked = !!sv[k]; f(!!sv[k]); $(i).onchange = () => { sv[k] = $(i).checked ? 1 : 0; f(!!sv[k]); save(); }; }
  $('cpy').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(copyT); ok = true; } catch (e) { const t = document.createElement('textarea'); t.value = copyT; t.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text'; document.body.append(t); t.select(); t.setSelectionRange(0, 9999); try { ok = document.execCommand('copy'); } catch (_) { } t.remove(); } $('cpy').textContent = ok ? 'コピーしました' : 'コピーできませんでした'; };
  const T = touch ? [['左の画面', '指をすべらせて左右に移動。海中では上下も'], ['JUMP', 'ジャンプ。空中でもう一度押すと二段ジャンプ'], ['DIVE', '押しているあいだ潜る。離すと浮かぶ'], ['DASH', '加速。海中では螺旋回転で突き進む'], ['SONAR', 'サメや障害物が透けて見える'], ['右側をスワイプ', '空中で回転技'], ['雷ボタン', 'ゲージ100%で黄金覚醒（8秒）']] : [['A・D', '左右に移動'], ['W・S', '海中で上下に移動'], ['Space', 'ジャンプ。空中でもう一度押すと二段ジャンプ'], ['Shift', '押しているあいだ潜る。離すと浮かぶ'], ['J', '加速。海中では螺旋回転で突き進む'], ['K', '超音波でサメや障害物が透けて見える'], ['矢印キー', '空中で回転技'], ['E', 'ゲージ100%で黄金覚醒（8秒）'], ['Esc', '一時停止']];
  for (const r of T) { const tr = $('keys').insertRow(); for (const c of r) tr.insertCell().textContent = c; }
}
function skins() { seg('sk', W.SKINS.map(s => [s.id, sv.un.includes(s.id) ? s.n : '？？？', !sv.un.includes(s.id)]), () => sv.skin, k => { sv.skin = k; W.skin(k); }); $('skH').textContent = (l => l && 'まだの色の出し方: ' + l)(W.SKINS.filter(s => !sv.un.includes(s.id)).map(s => s.how).join('／')) || 'すべての色がそろいました。'; }

// ---------- ループ ----------
let last = 0;
function frame(now, force) {
  if (!window.__noloop) requestAnimationFrame(frame); if (!ready) return; const raw = last ? (now - last) / 1000 : 1 / 60; last = now; const dt = clamp(raw, .001, .05); if (need) fit(); const P = G.P; if (G.state === 'pause') { return; }
  let g = dt; if (G.state === 'title') { E.T += dt; P.s += 0; P.y = D.surf(P.x, P.s); P.ph += dt * 6; const w = E.waves[0]; if (w) { w.H = 46; w.s0 = -86; w.F = 72; } P.joy = 0; P.spd = 22; P.pitch = Math.atan((D.surf(0, P.s + 1.5) - D.surf(0, P.s - 1.5)) / 3) * .8; } else { input(); g = G.update(dt); }
  W.frame(g, cw, ch, P); if (G.state !== 'title') drawHud(dt); if (fin > 0 && (G.state === 'goal' || G.state === 'over') && (fin -= Math.min(raw, .4)) <= 0) result(); if (raw < .2) adapt(raw);
  const s = P.s; A.mode(G.state === 'title' ? 'title' : G.state === 'goal' || G.crest && P.gold <= 0 ? 'goal' : G.state === 'over' ? 'off' : P.gold > 0 ? 'gold' : G.boss || s > 3500 ? 'boss' : P.cave ? 'cave' : G.inB ? 'tunnel' : G.sharks.some(a => !['leave', 'tired'].includes(a.st)) ? 'danger' : 'adv'); A.tick(P, G, dt);
}
W.tick = frame;
(function boot() {
  let ok = false; const fail = t => { $('lm').textContent = t; }; try { ok = R.init(cv); } catch (e) { console.error(e); return fail('この端末では3D表示を準備できませんでした。別のブラウザで開いてみてください。'); } if (!ok) return fail('このゲームには WebGL2 が必要です。ブラウザを最新にして開いてください。');
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; $('load').hidden = false; fail('画面が止まりました。ページを読み込み直してください。'); });
  if (!sv.un.includes(sv.skin)) sv.skin = 'blue'; const it = W.load(sv.skin), bar = $('load').querySelector('i');
  const go = () => { let r; try { r = it.next(); } catch (e) { console.error(e); return fail('読み込みに失敗しました。ページを読み込み直してください。'); } if (!r.done) { bar.style.width = r.value * 100 + '%'; return setTimeout(go, 0); } wire(); toTitle(); ready = true; window.__ready = 1; $('load').hidden = true; requestAnimationFrame(frame); }; setTimeout(go, 30);
})();
})(window.DSK);
