/* ゲーム進行・カメラ・HUD・リプレイ */
{
const $ = i => document.getElementById(i), yen = n => '¥' + Math.round(n).toLocaleString('ja-JP');
const CARS = { gtr: ['No.35', '四駆の安定感'], p911: ['No.11', 'リアエンジンの切れ味'], m4: ['No.82', '長い鼻先と太いトルク'], supra: ['No.90', 'ドリフトの申し子'] };
const COL = [['ライム', [.012, .014, .018], [.3, .74, .008], '#111419', '#b8ff12'], ['スノー', [.78, .8, .83], [.75, .02, .03], '#eef1f5', '#e02230'], ['ブルー', [.01, .05, .5], [.1, .72, 1], '#1246d6', '#5fe0ff'], ['レッド', [.6, .008, .02], [.015, .016, .02], '#c81226', '#15171b'], ['アンバー', [.9, .33, .005], [.02, .02, .024], '#f79a12', '#15171b'], ['シルバー', [.42, .45, .5], [.3, .74, .008], '#aab2bd', '#b8ff12']];
let sv = { best: {}, sc: {}, star: {}, worst: {}, top: [], car: 'supra', col: 0, assist: true, cue: true, ghost: 'auto', snd: true, q: 'auto', lv: 0, seen: false }; try { Object.assign(sv, JSON.parse(localStorage.getItem('dpk1') || '{}')); } catch (e) { }
const save = () => { try { localStorage.setItem('dpk1', JSON.stringify(sv)); } catch (e) { } };
let g, W, S, me, others = [], mode = 'load', lv = clamp(sv.lv | 0, 0, 9), acc = 0, last = 0, T = 0, ts = 1, slowT = 0, shake = 0, camY = 0, camP = null, lookP = null, demo = null, rec = [], evs = [], rp = null, beatT = 0, flash = 0, gone = 0, frameT = 0, cnt = 0, fade = 0, resT = 0;
let endT = 0, camH = 0, phase = false, popK;
let log = [], tail0 = 0, hold = 0, fails = 0, trk = null, gh = null, ring = null, why = null, cueT = 0, cueOn = 0, booked = false;
const inp = { steer: 0, drift: false, brake: false, gas: false }, key = {}, tch = { steer: null };
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---- レベル構築 ---- */
function build(i) {
  lv = i; sv.lv = i; if (W) { me.root.parent.remove(me.root); me.dispose(); others.forEach(o => { o.v.root.parent.remove(o.v.root); o.v.dispose(); }); W.dispose(); }
  W = new World(g, i); trk = Coach.track(i); fails = 0; aids(); skin(); reset(); others = S.bodies.filter(b => !b.me).map(b => { const v = makeCar(b.type, PAINT[b.paint], [.02, .02, .02], false); W.root.add(v.root); v.light(0, 0); return { b, v }; });
}
function skin() { if (me) { me.root.parent?.remove(me.root); me.dispose(); } const c = COL[sv.col] || COL[0]; me = makeCar(sv.car, c[1], c[2], true, true); W.root.add(me.root); }
/* お手本の影（半透明の車）と、足元の角度目盛り */
function aids() {
  gh = new T3.Mesh(carGeo.supra.lod, new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-normalize(p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;uniform float a;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(vec3(.25,.95,1.)*(.35+1.5*f),a*(.22+.7*f));}' })); gh.renderOrder = 8; gh.visible = false; gh.frustumCulled = false; W.root.add(gh); W.hide.push(gh);
  const p = new T3.PlaneGeometry(8.6, 8.6); p.rotateX(-PI / 2); ring = new T3.Mesh(p, new T3.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, uniforms: { lo: { value: 1 }, hi: { value: 2 }, cur: { value: 0 }, dir: { value: 1 }, st: { value: 0 }, a: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;uniform float lo,hi,cur,dir,st,a;const float P=6.28318;void main(){float r=length(p),t=mod(dir*atan(p.y,p.x),P);float band=smoothstep(3.05,3.12,r)*smoothstep(4.1,4.03,r);float s=step(mod(t-lo+P,P),hi-lo);float thin=smoothstep(3.45,3.5,r)*smoothstep(3.7,3.65,r);float prog=step(t,min(cur,P));vec3 good=mix(vec3(.45,1.3,.04),vec3(.8,2.4,.1),step(.5,st)*step(st,1.5));vec3 c=mix(vec3(.55),good,s);float al=max(thin*(.25+.4*prog),band*s*(.55+.4*step(.5,st)));float d=abs(mod(t-cur+P*.5,P)-P*.5)*r;float nd=smoothstep(.16,.09,d)*smoothstep(2.7,2.8,r)*smoothstep(4.28,4.2,r);c=mix(c,st>1.5?vec3(2.2,.12,.05):vec3(2.),nd);al=max(al,nd);float bk=smoothstep(2.95,3.1,r)*smoothstep(4.2,4.05,r)*.5;c=c*al/max(.001,al+bk*(1.-al));al=al+bk*(1.-al);gl_FragColor=vec4(c,al*a);}` })); ring.renderOrder = 5; ring.visible = false; W.root.add(ring); W.hide.push(ring);
}
function aid(dt, p) {
  const show = !demo && (sv.ghost === 'on' || sv.ghost === 'auto' && fails > 0); gh.visible = false; if (show && !S.crashed && !S.fell) { const f = (S.t + .4) * 60, i = Math.min(trk.length - 2, Math.floor(f)), a = trk[i], b = trk[i + 1], k = clamp(f - i, 0, 1), m = j => a[j] + (b[j] - a[j]) * k; gh.position.set(m(0), m(1), m(2)); gh.rotation.y = -m(3) - PI / 2; const d = Math.hypot(m(0) - p.x, m(2) - p.z); gh.material.uniforms.a.value = smooth(1.2, 4, d) * .85; gh.visible = d > 1.2; }
  const u = ring.material.uniforms, on = sv.cue && !demo && S.drifted && !S.crashed && !S.fell, [cu, lo, hi] = CUE[lv], z = Math.abs(S.spin) * 57.3, held = !!cur.drift; if (held && on) { u.dir.value = Math.sign(S.spin) || 1; u.a.value = Math.min(1, u.a.value + dt * 9); } else u.a.value = Math.max(0, u.a.value - dt * 4);
  u.lo.value = lo / 57.3; u.hi.value = hi / 57.3; u.cur.value = z / 57.3; const st = !held || !on ? 0 : z < cu ? 0 : z <= hi + 12 ? 1 : 2; u.st.value = st; ring.visible = u.a.value > .01; ring.position.set(p.x, Math.max(p.y, 0) + .045, p.z);
  if (st !== cueOn) { cueOn = st; const e = $('cue'); e.classList.toggle('on', st > 0); e.dataset.k = st; $('bd').classList.toggle('rel', st === 1); if (st === 1) { e.textContent = '離せ！'; Snd.tone(1480, .16, .14, 'square'); Snd.tone(2217, .1, .18, 'triangle', .05); } else if (st === 2) { e.textContent = '回しすぎ'; Snd.tone(330, .12, .2, 'sawtooth'); } }
}
/* 修理代の記録（巻き戻しても残す） */
function book(cost, n) { if (demo || booked || !cost) return false; booked = true; const nw = cost > (sv.worst[lv] || 0); if (nw) sv.worst[lv] = cost; sv.top.push([cost, lv, n]); sv.top.sort((a, b) => b[0] - a[0]); sv.top.length = Math.min(5, sv.top.length); save(); return nw; }
function rewind() {
  if (demo || !log.length) return; book(S.cost, S.wrecked.size); const n = Coach.from(log, S), keep = log.slice(0, n), as = S.assist; if (mode === 'play') fails++; mode = 'play'; reset(Coach.resume(lv, as, keep, n)); log = keep; hold = .75; ts = 0; document.body.dataset.m = 'play'; $('res').hidden = $('rpbar').hidden = true; inp.drift = inp.brake = inp.gas = false; tch.steer = null; $('stk').style.transform = ''; toast('ここから', 750); Snd.noise(900, 2, .3, .35); Snd.tone(240, .2, .35, 'sawtooth', 0, 900);
}
function reset(from) {
  S = from || new Sim(lv, demo ? true : sv.assist); log = []; hold = 0; booked = false; cueOn = 0; $('cue').classList.remove('on'); $('bd').classList.remove('rel'); $('rw').hidden = true; if (ring) { ring.visible = gh.visible = false; ring.material.uniforms.a.value = 0; } why = null; others.forEach((o, i) => { o.b = S.bodies[i + 1]; o.v.dents([]); }); me.dents([]); for (const b of S.bodies) { b.px = b.x; b.py = b.y; b.pz = b.z; b.ph = b.h; b.dl = []; }
  rec = []; evs = []; rp = null; acc = 0; ts = 1; slowT = 0; shake = 0; g.smoke.clear(); g.skid.clear(); camP = null; camH = 0; endT = 0; big(false); $('pop').classList.remove('on'); $('rg').hidden = $('br').hidden = true; document.body.dataset.as = S.assist ? 1 : 0; gone = 0; flash = 0; W.mk.visible = sv.assist && mode === 'play'; const d = DEMO[lv]; W.mk.position.set(PRESS[lv] + 1, S.tk ? 1.04 : .03, LEVELS[lv].start[1]);
}
function start(isDemo) {
  mode = 'play'; demo = isDemo ? { ...DEMO[lv], t0: null, rel: false } : null; reset(); document.body.dataset.m = 'play'; $('res').hidden = true; $('rpbar').hidden = true; Snd.start(); inp.steer = 0; inp.drift = inp.brake = inp.gas = false; tch.steer = null; $('lvn').textContent = `LEVEL ${lv + 1}`; $('lvt').textContent = LEVELS[lv].name; $('demo').hidden = !isDemo; toast(LEVELS[lv].brief + (!isDemo && CUE[lv][0] < 10 ? '\nドリフトは一瞬だけ！' : ''), 2400); $('stk').style.transform = '';
  $('tr').dataset.d = DEMO[lv].R < 0 ? 'l' : 'r';
}
function menu() { mode = 'menu'; demo = null; document.body.dataset.m = 'menu'; $('res').hidden = true; $('rpbar').hidden = true; reset(); cards(); info(); save(); }
let toastK; function toast(s, ms) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastK); toastK = setTimeout(() => e.classList.remove('on'), ms); }

/* ---- ステップ ---- */
function readInput() {
  if (demo) return pilot(S, demo);
  const k = (key.ArrowRight || key.KeyD ? 1 : 0) - (key.ArrowLeft || key.KeyA ? 1 : 0); inp.steer = tch.steer != null ? tch.steer : k; return { steer: inp.steer, drift: !phase && (inp.drift || key.Space), brake: inp.brake || phase && key.Space || key.ArrowDown || key.KeyS, gas: inp.gas || key.ArrowUp || key.KeyW };
}
let cur = inp;
/* 大きいボタンは、離して枠へ滑り込む間だけブレーキになる */
function big(v) { if (v === phase) return; phase = v; const b = $('bd'); b.textContent = v ? 'ブレーキ' : 'ドリフト'; b.classList.toggle('stop', v); inp.drift = inp.brake = false; b.classList.remove('on'); }
function pop(i) {
  if (demo || !S.assist) return; const r = Coach.grade(S), q = r.q[i], e = $('pop'); e.dataset.k = q >= 1 ? 2 : q > .55 ? 1 : 0; e.innerHTML = `<small>${['押す', '離す', '止める'][i]}</small>${word(q, r.e[i])}`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(popK); popK = setTimeout(() => e.classList.remove('on'), 800);
  if (q >= 1) { Snd.tone(1047, .14, .3, 'triangle'); Snd.tone(1568, .12, .4, 'triangle', .06); navigator.vibrate?.(25); } else if (q > .55) Snd.tone(880, .1, .2, 'triangle');
}
const word = (q, e) => e == null ? 'なし' : q >= 1 ? 'ぴったり！' : q > .55 ? 'いいね' : e > 0 ? '遅い' : '早い';
/* 重なる輪（押す・止めるタイミング）と、慣れるまでの案内 */
const pv = V3(0, 0, 0);
function guide(p) {
  const live = !demo && S.assist && !S.crashed && !S.fell && !S.done, x = S.p.x - (S.tk ? S.tk.x : 0), v = LEVELS[lv].v - (S.tk ? S.tk.v : 0), tp = (PRESS[lv] - x) / v; big(live && (S.sz || S.glide)); let k = null;
  if (live && !S.drifted && tp < 1.1 && tp > -.14) k = Math.max(0, tp) / 1.1; else if (live && S.sz && S.stopE == null && S.rem > .4) k = clamp((S.rem - STOP) / (ZONE - STOP), 0, 1);
  const on = k != null && sv.cue, a = $('rg'), b = $('br'); a.hidden = b.hidden = !on; if (on) { pv.set(p.x, Math.max(0, p.y) + .6, p.z).project(g.cam); a.style.left = (pv.x * .5 + .5) * innerWidth + 'px'; a.style.top = (.5 - pv.y * .5) * innerHeight + 'px'; a.dataset.h = b.dataset.h = k < .07 ? 1 : 0; a.dataset.s = S.sz ? 1 : 0; a.style.setProperty('--s', 1 + k * 1.3); b.style.setProperty('--s', 1 + k * .9); }
  const t = $('tip'), m = !live || !sv.cue || Object.keys(sv.sc).length > 1 && !fails ? '' : !S.drifted ? `輪が重なったら「ドリフト」＋ハンドル${DEMO[lv].R < 0 ? '◀' : '▶'}` : S.relT == null ? '「離せ！」で両方を離す' : S.stopE == null ? '輪が重なったら「ブレーキ」' : ''; if (t.dataset.m !== m) { t.dataset.m = m; t.textContent = m; t.hidden = !m; }
}
function sim(dt) {
  if (S.done) return; acc += Math.min(.05, dt) * ts; while (acc >= DT) { acc -= DT; for (const b of S.bodies) { b.px = b.x; b.py = b.y; b.pz = b.z; b.ph = b.h; } S.pt = S.tk ? S.tk.x : 0; cur = readInput(); if (!demo) log.push({ steer: +cur.steer || 0, drift: !!cur.drift, brake: !!cur.brake, gas: !!cur.gas }); S.step(cur); if (S.events.length) { S.events.forEach(event); S.events.length = 0; } if (S.done) break; }
}
function event(e) {
  evs.push({ ...e, t: S.t }); fx(e, 1); if (e.k === 'hit') for (const b of S.bodies) if (b.dents.length) b.dl.push([S.t, b.dents.map(d => [...d])]);
  if (e.k === 'drift') { pop(0); $('toast').classList.remove('on'); } else if (e.k === 'rel') pop(1); else if (e.k === 'stop') { pop(2); shake = Math.max(shake, .12); Snd.noise(1500, 3, .5, .3); }
  if (e.k === 'crash') { slowT = -1; flash = .35; toast('', 1); } if (navigator.vibrate) try { e.k === 'hit' && navigator.vibrate(clamp(e.v * 12, 8, 120)); } catch (x) { }
}
function fx(e, live) {
  if (e.k === 'hit') { shake = Math.max(shake, clamp(e.v * .07, 0, .7)); Snd.hit(e.v); const n = clamp(e.v * 5, 2, 46) | 0; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = 1 + Math.random() * e.v * .9; g.smoke.add(e.x, e.y + Math.random() * .3, e.z, Math.cos(a) * s, 1 + Math.random() * 4, Math.sin(a) * s, .02 + Math.random() * .035, 0, .4 + Math.random() * .8, 1, i % 3 ? 1 : 2); } if (e.v > 3) for (let i = 0; i < 6; i++) g.smoke.add(e.x, e.y, e.z, Math.random() * 2 - 1, 1, Math.random() * 2 - 1, .3, 1.2, 1.4, .3); }
  if (e.k === 'land') { shake = .35; Snd.hit(3); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.3, p = live ? S.p : rp.pose; g.smoke.add(p.x, .2, p.z, Math.cos(a) * 4, .4, Math.sin(a) * 4, .5, 1.6, 1.3, .32); } }
}

/* ---- 見た目 ---- */
const lerpA = (a, b, k) => a + wrap(b - a) * k;
function emit(dt, p, slip, sp, plat) {
  const c = Math.cos(p.h), s = Math.sin(p.h), G = carGeo[sv.car].wheels; G.forEach((w, i) => { const f = -w.c.z, r = w.c.x, x = p.x + c * f - s * r, z = p.z + s * f + c * r, rear = i > 1; if (!plat) g.skid.put(i, x, p.y, z, -s, c, p.y < .05 || LEVELS[lv].ramp ? slip * (rear ? .85 : .5) * (p.y > .3 ? 0 : 1) : 0); p.em = p.em || 0; if (slip > .12 && Math.random() < slip * dt * (rear ? 62 : 22)) g.smoke.add(x, p.y + .18, z, (plat || 0) * .8 + p.vx * .16 + (Math.random() - .5) * 1.6, .5 + Math.random() * .7, p.vz * .16 + (Math.random() - .5) * 1.6, .32, 1.15 + Math.random() * 1.25, 1.1 + Math.random() * 1.2, .07 + slip * .21); });
}
function wheels(sp, steer, dt, lock) { me.roll += lock ? sp * dt * .15 : sp / .37 * dt; me.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -steer * .52 : 0; w.children[0].rotation.x = -me.roll; }); }
function draw(ps, tx, doors, brake, steer) {
  me.place(ps[0], S.tk && ps[0].y > .9 ? 1 : 0); others.forEach((o, i) => o.v.place(ps[i + 1], S.tk ? ps[i + 1].y : 0)); const dark = THEMES[LEVELS[lv].theme].lamp; me.light(dark, brake);
  if (W.truckG) { W.truckG.position.x = tx; W.tw.forEach(w => w.rotation.z = -tx / .46); } if (W.dg) W.dg.forEach((d, i) => d.position.set(doors[i], 0, 5.7));
  const go = LEVELS[lv].goal; if (S.tk) W.mk.position.x = PRESS[lv] + 1 + tx; W.tg.position.set(go.x + tx, S.tk ? S.tk.y : 0, go.z); W.tg.rotation.y = -go.h;
  const p = me.root.position, c = Math.cos(ps[0].h), s = Math.sin(ps[0].h); g.head.intensity = dark > .4 && !W.T.roof ? 1.5 * dark : dark > .4 ? .9 : 0; g.head.position.set(p.x + c * 2, p.y + .7, p.z + s * 2); g.head.target.position.set(p.x + c * 14, p.y - .2, p.z + s * 14);
  for (const o of others) { const d = o.v.root.position.distanceTo(g.cam.position), f = g.tier > 0 && d < (g.tier > 1 ? 11 : 7); o.v.full.visible = f; o.v.lod.visible = !f; o.far = d > (g.tier > 1 ? 34 : 20); o.v.lod.geometry = carGeo[o.b.type][o.far ? 'far' : 'lod']; } me.full.visible = true; me.lod.visible = false; me.body.castShadow = true;
}
const pre = () => others.forEach(o => { o.k = o.v.full.visible; o.v.full.visible = false; o.v.lod.visible = true; if (g.tier < 2) o.v.lod.geometry = carGeo[o.b.type].far; }), post = () => others.forEach(o => { o.v.full.visible = o.k; o.v.lod.visible = !o.k; o.v.lod.geometry = carGeo[o.b.type][o.far ? 'far' : 'lod']; });
function light() { const c = me.root.position, s = g.sun; const tx = 38 / 2048, x = Math.round(c.x / tx / 8) * tx * 8, z = Math.round(c.z / tx / 8) * tx * 8; s.target.position.set(x, 0, z); s.position.set(x + W.kd.x * 50, W.kd.y * 50, z + W.kd.z * 50); }
function chase(dt, p, near) {
  const L = LEVELS[lv], port = g.cam.aspect < 1, go = S.g, T = W.T, side = L.goal.h === Q && L.goal.entry === 'long' ? .95 : L.theme === 'city' ? .55 : 0; const dx = go.x - p.x, y0 = dx < 20 ? side * smooth(20, 1, Math.max(0, dx)) : 0; let yT = y0;
  /* 縦画面: 駐車枠が画面の横にはみ出さない向きまでカメラを回す */
  if (port && !S.fell && !S.air) { const dz = go.z - p.z, th = Math.atan2(dz, Math.max(.5, dx)), D = Math.hypot(dx, dz), R = 9.4, sg = Math.sign(th) || 1; let y = Math.abs(y0); while (y < Math.min(Math.abs(th), 1.25) && D * Math.sin(Math.abs(th) - y) > .2 * (R + D * Math.cos(Math.abs(th) - y))) y += .02; if (side || Math.abs(dz) > 3) { camH = Math.max(camH, y); yT = sg * camH; } }
  if (L.theme === 'elevator' && (S.glide || S.sz)) yT = 1.5;
  camY += (yT - camY) * (1 - Math.exp(-dt * (port ? 4 : 2.4))); if (!camP) camY = yT; const c = Math.cos(camY), s = Math.sin(camY), sp = Math.hypot(p.vx, p.vz) / 22; let d = (port ? 9.6 : 7.8) + sp * 1.2 - near * 1.2, h = (port ? 4.7 : 3.3) + near * (port ? 2.6 : 1.7); d -= Math.min(1.4, endT * 1.8); if (S.air && p.y > .3) { d += 2; h += .6; } if (S.fell && L.drop) { h += 5; }
  const y = Math.max(p.y, S.fell ? -3 : 0); if (T.camY) h = Math.min(h, T.camY - y); const want = V3(p.x - c * d, y + h, p.z - s * d), look = V3(p.x + c * 3.2, p.y * .8 + (port ? .1 : .8), p.z + s * 3.2);
  if (L.theme === 'elevator') { want.z = clamp(want.z, -8.6, 4.4); want.x = clamp(want.x, -74, 20); } if (L.theme === 'garage') want.x = Math.min(want.x, 2);
  if (!camP) { camP = want.clone(); lookP = look.clone(); } camP.lerp(want, 1 - Math.exp(-dt * 11)); if (S.tk || sp > .2) { camP.x += (want.x - camP.x) * .5; } lookP.lerp(look, 1 - Math.exp(-dt * 16)); const cam = g.cam; cam.position.copy(camP); if (shake > .002 && !reduce) { cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake; cam.position.z += (Math.random() - .5) * shake; }
  cam.lookAt(lookP); const f = (port ? 66 : 54) + sp * 7 - near * 4; cam.fov += (f - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix();
}
function orbit(t) { const g0 = LEVELS[lv].goal, port = g.cam.aspect < 1, r = port ? 6.6 : 6.4, a = heroA() + Math.sin(t * .16) * .3, x = g0.x, z = g0.z, y = S.tk ? 1 : 0, cm = g.cam; let px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (LEVELS[lv].theme === 'elevator') { px = x + Math.sin(t * .16) * 1.6; pz = -1.2; } if (LEVELS[lv].theme === 'garage') { px = x - 7 + Math.sin(t * .2); pz = Math.sin(t * .16) * 3.4; } cm.position.set(px, y + 1.5 + Math.sin(t * .11) * .25, pz); cm.lookAt(x, y + (port ? .55 : .3), z); cm.fov = port ? 64 : 46; cm.updateProjectionMatrix(); }

const heroH = () => { const L = LEVELS[lv]; return L.goal.h === Q && L.goal.entry === 'long' ? -Q : L.theme === 'city' ? PI : L.theme === 'highway' ? -Q : L.goal.h === 0 ? PI : L.goal.h; }, heroA = () => { const L = LEVELS[lv]; return L.theme === 'city' ? -Q - .55 : L.theme === 'highway' ? -2.2 : heroH() + (L.goal.h === Q ? .5 : .42); };
/* ---- 記録とリプレイ ---- */
function record(ps, tx, slip, st, br) { const f = [S.t]; for (const p of ps) f.push(p.x, p.y, p.z, p.h, p.pitch || 0, p.roll || 0); f.push(tx, S.dr ? S.dr[0].x : 0, S.dr ? S.dr[1].x : 0, slip, st, br ? 1 : 0); rec.push(f); }
function replayStart() { if (rec.length < 5) return; rp = { t: Math.max(0, rec[rec.length - 1][0] - 7), i: 0, pose: { x: 0, y: 0, z: 0, h: 0 }, cut: 0 }; g.smoke.clear(); g.skid.clear(); me.dents([]); others.forEach(o => o.v.dents([])); rp.dn = S.bodies.map(() => 0); rp.ev = evs.findIndex(e => e.t >= rp.t); if (rp.ev < 0) rp.ev = evs.length; }
function replay(dt) {
  const end = rec[rec.length - 1][0], tm = evs.find(e => e.k === 'crash')?.t ?? end - 1.1; const sl = Math.abs(rp.t - tm) < .55 ? .3 : 1; rp.t += dt * sl; if (rp.t > end + 1.3) { replayStart(); }
  let i = rp.i; while (i < rec.length - 2 && rec[i + 1][0] < rp.t) i++; rp.i = i; const a = rec[i], b = rec[Math.min(i + 1, rec.length - 1)], k = clamp((rp.t - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1), n = S.bodies.length, ps = []; for (let q = 0; q < n; q++) { const o = 1 + q * 6, m = j => a[o + j] + (b[o + j] - a[o + j]) * k; ps.push({ x: m(0), y: m(1), z: m(2), h: m(3), pitch: m(4), roll: m(5) }); } const o = 1 + n * 6, tx = a[o] + (b[o] - a[o]) * k;
  const p = ps[0], vx = (b[1] - a[1]) / Math.max(1e-3, b[0] - a[0]), vz = (b[3] - a[3]) / Math.max(1e-3, b[0] - a[0]); p.vx = vx; p.vz = vz; rp.pose = p; const pl = S.tk && p.y > .5 ? S.tk.v : 0, run = rp.t < end;
  while (rp.ev < evs.length && evs[rp.ev].t <= rp.t) fx(evs[rp.ev++], 0); S.bodies.forEach((q, j) => { const d = q.dl; while (rp.dn[j] < d.length && d[rp.dn[j]][0] <= rp.t) { (j ? others[j - 1].v : me).dents(d[rp.dn[j]][1]); rp.dn[j]++; } });
  draw(ps, tx, [a[o + 1], a[o + 2]], a[o + 5], a[o + 4]); wheels(run ? Math.hypot(vx - pl, vz) : 0, a[o + 4], dt * sl, a[o + 5]); if (run) emit(dt * sl, p, a[o + 3], 0, pl); ts = sl;
  /* 3台のカメラを切り替え */
  const L = LEVELS[lv], q = rp.t - (end - 7), cut = T3 && L.theme === 'elevator' ? (q < 3.4 ? 3 : 4) : L.theme === 'garage' ? (q < 3.6 ? 0 : 3) : q < 2.4 ? 0 : q < 4.6 ? 1 : 2, cm = g.cam, gx = L.goal.x + tx, gz = L.goal.z, gy = S.tk ? 1 : 0, port = cm.aspect < 1; let tg = V3(p.x, Math.max(p.y, -20) + .6, p.z), f = port ? 58 : 40;
  if (cut === 0) { cm.position.set(p.x + 6.4, Math.max(.75, p.y + .75), p.z - 2.8); if (L.theme === 'garage') cm.position.set(-7.5, 1, 3.6); f = port ? 66 : 48; } else if (cut === 1) { const an = q * .35; cm.position.set(gx - Math.cos(an) * 9, gy + 3.4, gz - 7 - Math.sin(an) * 2); } else if (cut === 2) { const an = q * .3 + 1.2; cm.position.set(gx - Math.cos(an) * 6.6, gy + 1.35, gz - Math.sin(an) * 6.6); if (S.fell && L.drop) cm.position.set(p.x - 6, Math.max(p.y + 5, -40), p.z - 7); } else if (cut === 3) cm.position.set(L.theme === 'garage' ? -8 : clamp(p.x + 5, -40, 9), 1.5, L.theme === 'garage' ? 2 : -6.6); else { cm.position.set(1.2, 2.3, -1.6); tg = V3(p.x, p.y + .7, p.z); }
  if (cut === 0 && L.theme !== 'garage') for (const c of others) { const r = c.v.root.position; if (Math.abs(r.z - cm.position.z) < 1.6 && Math.abs(r.x - cm.position.x) < 2.8) cm.position.y = 2.1; }
  cm.lookAt(tg); cm.fov = f; cm.updateProjectionMatrix();
}

/* ---- HUD ---- */
const mini = $('mini'), mx = mini.getContext('2d'); let hudT = 0;
function hud(dt) {
  const p = S.p, v = Math.hypot(p.vx, p.vz) * 3.6; $('kmh').textContent = Math.round(v); $('bar').style.transform = `scaleX(${clamp(v / 90, 0, 1)})`; const e = S.err(), dist = Math.hypot(e.l, e.c), al = clamp(1 - dist / 5, 0, 1) * clamp(1 - Math.abs(e.a) / 1.2, 0, 1), c = W.tm.uniforms.c.value; const ins = S.inside(); al > .55 ? c.lerp(new T3.Color(.05, 1, .25), .15) : al > .15 ? c.lerp(new T3.Color(1, .62, .02), .12) : c.lerp(new T3.Color(1, .1, .05), .1); if (ins) c.setRGB(.05, 1.2, .25); W.bm.uniforms.a.value = smooth(3, 14, dist);
  const gp = $('gap'), show = S.drifted && S.gap < 1.2 && !S.fell && !$('pop').classList.contains('on'); gp.classList.toggle('on', show); if (show) { const cm = S.gap * 100; $('gapv').textContent = cm < 10 ? cm.toFixed(1) : Math.round(cm); gp.dataset.k = cm < 12 ? 2 : cm < 40 ? 1 : 0; }
  const sp = $('spin'), L = LEVELS[lv]; const need = L.spin ? 360 : L.goal.oneway ? 180 : 0; sp.hidden = !need; if (need) $('spinv').textContent = `${Math.min(999, Math.round(Math.abs(S.spin) * 57.3))}° / ${need}°`;
  const d = $('door'); d.hidden = !L.doors; if (L.doors) $('doorv').style.transform = `scaleX(${1 - (S.close || 0)})`; $('bill').hidden = !S.cost; if (S.cost) $('billv').textContent = yen(S.cost);
  if ((hudT -= dt) > 0) return; hudT = .05; const w = mini.width, k = w / 21, gx = S.g.x, gz = S.g.z, up = L.goal.h === Q && L.goal.entry === 'long' ? PI : -PI / 2; mx.setTransform(1, 0, 0, 1, 0, 0); mx.clearRect(0, 0, w, w); mx.translate(w / 2, w / 2); const far = Math.hypot(p.x - gx, p.z - gz) > 12; mx.rotate(up); mx.scale(k, k); const R = (b, fs, sk) => { mx.save(); mx.translate(b.x - gx, b.z - gz); mx.rotate(b.h); if (fs) { mx.fillStyle = fs; mx.fillRect(-b.hl, -b.hw, b.hl * 2, b.hw * 2); } if (sk) { mx.strokeStyle = sk; mx.lineWidth = .22; mx.strokeRect(-b.hl, -b.hw, b.hl * 2, b.hw * 2); } mx.restore(); };
  for (const b of S.walls) if (Math.abs(b.z - gz) < b.hw + 12) R(b, 'rgba(255,255,255,.28)'); for (const b of S.bodies) if (!b.me) R(b, S.wrecked.has(b) ? '#ff4b3a' : 'rgba(255,255,255,.72)'); R({ x: gx, z: gz, h: S.g.h, hl: L.goal.L / 2, hw: L.goal.W / 2 }, null, ins ? '#3dff7a' : '#ffd21e'); R(p, '#b8ff12'); mx.fillStyle = '#101a0d'; mx.save(); mx.translate(p.x - gx, p.z - gz); mx.rotate(p.h); mx.fillRect(.5, -.75, .7, 1.5); mx.restore(); mini.style.opacity = far ? .5 : 1;
}

/* ---- 結果 ---- */
const starS = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const rank = a => a >= 97 ? ['GOD PARKING!', '神業'] : a >= 90 ? ['PERFECT!', '完璧'] : a >= 80 ? ['GREAT!', '見事'] : ['PARKED', '成功'];
function finish() {
  const d = S.done, ok = d.k === 'ok', gr = ok && Coach.grade(S), sc = ok ? gr.score : 0, st = ok ? Coach.stars(sc) : 0; d.sc = sc; big(false); $('rg').hidden = $('br').hidden = $('tip').hidden = true; $('tip').dataset.m = ''; mode = 'res'; W.mk.visible = false; document.body.dataset.m = 'res'; let t, sub; if (ok) { [t, sub] = rank(sc); if (d.cost) sub += '（傷あり）'; } else if (d.k === 'fall') { t = 'SKY FALL!'; sub = '落下。車は二度と戻らない'; } else if (d.k === 'crash') { t = d.cost >= 3e7 ? 'BANKRUPT!' : 'CRASH!'; sub = d.cost >= 3e7 ? '破産' : '接触事故'; } else if (d.k === 'nospin') { t = 'NO SPIN'; sub = '枠には入ったが、360°回っていない'; } else { t = 'MISS'; sub = S.fell ? '荷台から落ちた' : '枠の外で停止'; }
  const old = sv.sc[lv] || 0; let nb = false; const nw = book(d.cost, d.wrecked); if (!demo && ok) { sv.best[lv] = Math.max(sv.best[lv] || 0, d.acc); sv.star[lv] = Math.max(sv.star[lv] || 0, st); if (sc > old) { sv.sc[lv] = sc; nb = true; } save(); }
  $('rst').hidden = !ok || demo; $('rst').innerHTML = [0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}" style="animation-delay:${.25 + i * .22}s">★</i>`).join('') + (ok && st < 3 ? `<small>★${st + 1}まで あと${((st < 2 ? 90 : 97) - sc).toFixed(1)}点</small>` : '');
  gh.visible = ring.visible = false; $('cue').classList.remove('on'); $('bd').classList.remove('rel'); $('rw').hidden = true; const coach = !ok && !demo; if (coach) { fails++; why = Coach.why(lv, S.assist, log, S); $('ht').textContent = '原因を確認中'; $('hf').textContent = ''; } $('hint').hidden = !coach; $('rew').hidden = !coach;
  const bad = !ok && d.cost > 0; $('res').dataset.k = ok ? 'ok' : bad ? 'bad' : 'miss'; $('rt').textContent = t; $('rs').textContent = demo ? 'お手本 ' + sub : sub; $('rl').textContent = bad ? 'ゲーム内修理代' : ok && !demo ? '駐車スコア' : '駐車精度'; $('rn').hidden = !(bad ? nw : nb); $('rn').textContent = bad ? '最高額を更新' : '自己ベスト更新';
  const li = bad ? [['駐車精度', d.acc.toFixed(2) + '%'], ['破壊車両', d.wrecked + '台'], ['タイム', d.t.toFixed(2) + '秒']] : ok && !demo ? [...['押す', '離す', '止める'].map((n, i) => { const q = gr.q[i], e = gr.e[i]; return [n, !S.assist && i === 2 ? Math.round(q * 100) + '%' : q >= 1 || e == null ? word(q, e) : Math.abs(e).toFixed(2) + '秒' + (e > 0 ? '遅い' : '早い'), q >= 1 ? 2 : q > .55 ? 1 : 0]; }), ['最小車間', d.gap > 9 ? '—' : (d.gap * 100).toFixed(1) + 'cm']] : [['最小車間', d.gap > 9 ? '—' : (d.gap * 100).toFixed(1) + 'cm'], ['修理代', d.cost ? yen(d.cost) : '0円'], ['タイム', d.t.toFixed(2) + '秒']]; $('rd').innerHTML = li.map(q => `<div data-g="${q[2] ?? ''}"><dt>${q[0]}</dt><dd>${q[1]}</dd></div>`).join('');
  $('next').hidden = lv > 8; $('next').className = ok ? 'main' : ''; $('again').className = ok || coach ? '' : 'main'; $('again').textContent = coach ? '最初から' : 'もう一度'; $('res').hidden = false; resT = 0; $('res').v = [bad ? d.cost : ok && !demo ? sc : d.acc, bad, ok && !demo];  $('copy').textContent = '結果をコピー'; ok ? Snd.win(sc >= 97) : Snd.lose(); replayStart();
}
function count(dt) { const v = $('res').v; if (!v || resT > 1.25) return; resT += dt; const k = 1 - (1 - clamp(resT / 1.1, 0, 1)) ** 3; $('rv').textContent = v[1] ? yen(v[0] * k / 1e4 | 0 ? Math.round(v[0] * k / 1e4) * 1e4 : 0) : v[2] ? (v[0] * k).toFixed(1) + '点' : (v[0] * k).toFixed(2) + '%'; if ((cnt += dt) > .06 && k < .98) { cnt = 0; Snd.tick(); } if (resT > 1.25 && v[1]) Snd.cash(); }

/* ---- ループ ---- */
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; if (document.hidden) return; tick(dt);
}
function tick(dt) {
  T += dt; const w = g.cv.clientWidth, h = g.cv.clientHeight; g.size(w, h); shake *= Math.exp(-dt * 6); flash = Math.max(0, flash - dt * 1.6); fade = Math.max(0, fade - dt * 2.6); let rad = 0;
  if (mode === 'menu') { const go = LEVELS[lv].goal, y = S.tk ? 1 : 0; draw([{ x: go.x, y, z: go.z, h: heroH() }, ...S.bodies.slice(1)], 0, S.dr ? [-2.6, 2.6] : null, 0, 0); wheels(0, .3, dt, true); orbit(T); Snd.engine(.1, -1, 0, 0, 1); }
  else if (mode === 'play') {
    const p = S.p, sp = Math.hypot(p.vx - S.g.v, p.vz), d = Math.hypot(p.x - S.g.x, p.z - S.g.z), near = S.drifted && !S.crashed && !S.fell ? smooth(13, 5, d) : 0; let want = 1; if (S.crashed && S.t - S.crashT < .5) want = .22; else if (S.sz && S.stopE == null && S.rem > .4 && !demo) want = .45; else if (near > .55 && sp > 1.1 && slowT < .7 && !S.crashed) { want = .4; slowT += dt; if (T > beatT) { beatT = T + .62; Snd.beat(); } } if (S.air && p.y > .8 && !S.fell) want = .55; if ((hold -= dt) > 0) { want = 0; ts = 0; } ts += (want - ts) * (1 - Math.exp(-dt * (S.n < 2 || hold > -.5 ? 5 : 14))); rad = (1 - ts) * .34 + (sp > 17 ? .12 : 0);
    sim(dt); const k = acc / DT, I = b => ({ x: b.px + (b.x - b.px) * k, y: b.py + (b.y - b.py) * k, z: b.pz + (b.z - b.pz) * k, h: b.ph + (b.h - b.ph) * k, pitch: b.pitch, roll: b.roll, vx: b.vx, vz: b.vz }), ps = S.bodies.map(I), tx = S.tk ? S.pt + (S.tk.x - S.pt) * k : 0, br = cur.brake || S.crashed; draw(ps, tx, S.dr && S.dr.map(q => q.x), br, S.steer); S.bodies.forEach((b, i) => { if (b.dents.length !== b.dn || b.dents.s !== S.cost) { b.dn = b.dents.length; b.dents.s = S.cost; (i ? others[i - 1].v : me).dents(b.dents); } });
    const pl = S.onTruck(p) ? S.tk.v : 0, rs = Math.hypot(p.vx - pl, p.vz); wheels(rs, S.steer, dt * ts, br || cur.drift); emit(dt * ts, ps[0], S.air ? 0 : S.slip, rs, pl); record(ps, tx, S.air ? 0 : S.slip, S.steer, br); hud(dt); Snd.engine(clamp(rs / 24 + (cur.gas || !S.drifted ? .16 : 0), .05, 1), S.crashed ? 0 : cur.gas || !S.drifted ? .8 : .2, S.air ? 0 : S.slip, W.wx && W.T.wx === 'rain' ? .2 : sp * .0016, ts); chase(dt, ps[0], near); aid(dt, ps[0]); guide(ps[0]); $('rw').hidden = !!demo || !((S.crashed || S.fell) && S.t - S.crashT > .08); if (S.done && (S.done.k !== 'ok' || (endT += dt) > .8)) finish();
  } else if (mode === 'res') { count(dt); if (why) for (const t0 = performance.now(); performance.now() - t0 < 7;) { const r = why.next(); if (r.done) { why = null; $('ht').textContent = r.value.t; $('hf').textContent = r.value.f; break; } } if (rp) replay(dt); const p = rp && rp.pose, i = rec[rp ? rp.i : 0]; Snd.engine(.15, -1, rp && rp.t < rec[rec.length - 1][0] ? i[1 + S.bodies.length * 6 + 3] * .5 : 0, 0, ts); }
  W.tg.visible = mode === 'play'; light(); W.update(T, dt, g.cam); g.smoke.update(dt * (mode === 'menu' ? 1 : ts), g.cam.position); g.render({ pre, post, floor: W.floor, hide: W.hide, ex: W.T.ex * (1 - fade), rad: reduce ? 0 : rad, ca: S.crashed && mode === 'play' && !reduce ? .5 : 0, fl: flash * .5, t: T });
  if (sv.q === 'auto' && mode === 'play') { frameT += dt; if (++cnt >= 45) { const f = frameT / cnt; frameT = cnt = 0; if (f > .024 && g.scale > .55) g.scale = Math.max(.55, g.scale - .12); else if (f > .03 && g.tier > 0) { g.tier--; g.scale = .85; } else if (f < .0145 && g.scale < 1) g.scale = Math.min(1, g.scale + .04); } }
}

/* ---- メニュー ---- */
function cards() { $('lv').innerHTML = LEVELS.map((l, i) => { const b = sv.best[i], w = sv.worst[i]; return `<button class="lc${i === lv ? ' on' : ''}" data-i="${i}" aria-pressed="${i === lv}"><b>${i + 1}</b><span>${l.name}</span><small>${sv.sc[i] ? `${starS(sv.star[i] || 1)} ${sv.sc[i].toFixed(0)}点` : b ? 'クリア済み' : w ? `修理代 ${Math.round(w / 1e4).toLocaleString()}万円` : '未挑戦'}</small></button>`; }).join(''); const o = $('lv'), k = o.children[lv]; o.scrollLeft = k.offsetLeft - o.offsetLeft - (o.clientWidth - k.offsetWidth) / 2; }
function info() { $('mt').textContent = LEVELS[lv].name; $('mb').textContent = LEVELS[lv].brief; const n = Object.keys(sv.best).length; $('prog').textContent = `${n} / 10 クリア　★${Object.values(sv.star).reduce((a, b) => a + b, 0)} / 30`; $('dots').innerHTML = COL.map((c, i) => `<button data-c="${i}" aria-label="${c[0]}" aria-pressed="${i === sv.col}" style="background:linear-gradient(135deg,${c[3]} 50%,${c[4]} 50%)"></button>`).join(''); $('cn').textContent = CARS[sv.car][0]; $('cs').textContent = CARS[sv.car][1]; }
let bt; function pick(i) { if (i === lv && W) return; lv = i; [...$('lv').children].forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); info(); fade = 1; clearTimeout(bt); bt = setTimeout(() => { build(i); fade = 1; save(); }, 30); }
function records() { const a = Object.entries(sv.sc).sort((x, y) => y[1] - x[1]).slice(0, 5); $('rg').innerHTML = a.length ? a.map(([i, v]) => `<li><span>${LEVELS[i].name}</span><b>${v.toFixed(1)}点</b></li>`).join('') : '<li>まだ記録がありません</li>'; $('rb').innerHTML = sv.top.length ? sv.top.map(q => `<li><span>${LEVELS[q[1]].name}・${q[2]}台</span><b>${yen(q[0])}</b></li>`).join('') : '<li>まだ誰も壊していません</li>'; }
function sets() { for (const b of document.querySelectorAll('[data-s]')) { const [k, v] = b.dataset.s.split(':'); b.setAttribute('aria-pressed', String(sv[k]) === v); } }
const dlg = (id, f) => { f && f(); $(id).showModal(); };
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Snd.start(); Snd.ui(); if (b.dataset.i) pick(+b.dataset.i); if (b.dataset.c) { sv.col = +b.dataset.c; skin(); info(); save(); } if (b.dataset.car) { const k = TYPES, i = (k.indexOf(sv.car) + +b.dataset.car + 4) % 4; sv.car = k[i]; skin(); info(); save(); } if (b.dataset.close != null) b.closest('dialog').close(); if (b.dataset.s) { const [k, v] = b.dataset.s.split(':'); sv[k] = v === 'true' ? true : v === 'false' ? false : v; if (k === 'snd') Snd.set(sv.snd); if (k === 'q') quality(); sets(); save(); } });
function quality() { g.scale = 1; g.tier = sv.q === 'low' ? 0 : sv.q === 'high' ? 2 : matchMedia('(pointer:coarse)').matches ? 1 : 2; }
$('go').onclick = () => { clearTimeout(bt); if (W.L !== LEVELS[lv]) build(lv); start(); }; $('dm').onclick = () => { clearTimeout(bt); if (W.L !== LEVELS[lv]) build(lv); start(true); }; $('again').onclick = () => start(); $('rew').onclick = $('rw').onclick = rewind; $('next').onclick = () => { build(lv + 1); start(); }; $('home').onclick = $('quit').onclick = $('rhome').onclick = menu; $('retry').onclick = () => start(!!demo); $('rec').onclick = () => dlg('drec', records); $('set').onclick = () => dlg('dset', sets); $('how').onclick = () => dlg('dhow');
$('view').onclick = () => { $('res').hidden = true; $('rpbar').hidden = false; }; $('back').onclick = () => { $('res').hidden = false; $('rpbar').hidden = true; };
$('copy').onclick = async () => { const d = S.done, s = d.k === 'ok' ? `【DRIFT PARKING KING】LEVEL ${lv + 1} ${LEVELS[lv].name}\n${rank(d.sc)[0]} ${starS(Coach.stars(d.sc))} ${d.sc.toFixed(1)}点 / 最小車間 ${(d.gap * 100).toFixed(1)}cm` : `【DRIFT PARKING KING】LEVEL ${lv + 1} ${LEVELS[lv].name}\n${$('rt').textContent} ゲーム内修理代 ${yen(d.cost)} / 破壊車両 ${d.wrecked}台`; try { await navigator.clipboard.writeText(s); $('copy').textContent = 'コピーしました'; } catch (e) { $('copy').textContent = 'コピーできません'; } };
addEventListener('keydown', e => { if (document.querySelector('dialog[open]')) return; if (/Arrow|Space/.test(e.code) && mode === 'play') e.preventDefault(); if (e.repeat) return; key[e.code] = true; if (demo && mode === 'play' && /Arrow|Space|Key[WASD]/.test(e.code)) return; if (e.code === 'KeyR' && mode !== 'menu') start(); if ((e.code === 'KeyZ' || e.code === 'Backspace') && (S.crashed || S.fell || mode === 'res' && S.done.k !== 'ok')) rewind(); if (e.code === 'Escape' && mode !== 'menu') menu(); }); addEventListener('keyup', e => key[e.code] = false); document.addEventListener('visibilitychange', () => { if (Snd.c) document.hidden ? Snd.c.suspend() : Snd.c.resume(); }); addEventListener('blur', () => { for (const k in key) key[k] = false; inp.drift = inp.brake = inp.gas = false; tch.steer = null; });
/* タッチ操作 */
{ const p = $('pad'); let id = null, x0 = 0; const R = 62; const mv = e => { const d = clamp((e.clientX - x0) / R, -1, 1); if (Math.abs(e.clientX - x0) > R) x0 = e.clientX - Math.sign(d) * R; tch.steer = Math.sign(d) * Math.abs(d) ** 1.25; $('stk').style.transform = `translateX(${d * 46}px)`; }; const up = e => { if (e.pointerId !== id) return; id = null; tch.steer = null; $('stk').style.transform = ''; }; p.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; x0 = e.clientX; try { p.setPointerCapture(id); } catch (x) { } mv(e); }); p.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
  for (const [i, k] of [['bd', 'drift'], ['bb', 'brake'], ['bg', 'gas']]) { const b = $(i), s = v => { if (k === 'drift') { inp.drift = v && !phase; inp.brake = v && phase; } else inp[k] = v; b.classList.toggle('on', v); }; b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } s(true); }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(q, () => s(false)); } document.addEventListener('contextmenu', e => { if (e.target.closest('#ctl')) e.preventDefault(); }); document.addEventListener('touchmove', e => { if (mode === 'play' && !e.target.closest('dialog')) e.preventDefault(); }, { passive: false }); }

/* ---- 起動 ---- */
async function boot(st) {
  if (st && st.lv >= 0) lv = st.lv; try { g = new Gfx($('cv')); } catch (e) { $('ld').textContent = 'この端末ではWebGL2の3D表示を開始できませんでした。'; return; }
  try { await loadCars(k => { $('lb').style.transform = `scaleX(${k})`; $('lp').textContent = Math.round(k * 100) + '%'; }); } catch (e) { $('ld').textContent = '車両データを読み込めませんでした。ページを再読み込みしてください。'; return; }
  Snd.on = sv.snd; if (!CARS[sv.car]) sv.car = 'supra'; quality(); g.size(g.cv.clientWidth, g.cv.clientHeight); mode = 'menu'; build(lv); menu(); $('lv').children[lv].scrollIntoView({ inline: 'center', block: 'nearest' }); tick(.016); document.body.classList.add('ready'); setTimeout(() => $('load').remove(), 500); if (!window.__test) requestAnimationFrame(frame);
}
window.__g = { tick, start, build, pick, menu, get S() { return S; }, get g() { return g; }, get W() { return W; }, get mode() { return mode; } };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ lv })); hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
}
