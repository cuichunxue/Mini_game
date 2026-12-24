// ===== 進行・操作・画面 =====
{
  const $ = s => document.querySelector(s), body = $('#body'), foot = $('#foot'), hud = $('#hud'), sheet = $('#sheet'), nav = $('#nav');
  const ic = { lens: '<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/>', light: '<path d="M4 9h7l5-4v14l-5-4H4z"/><path d="M20 8l2-1M20 12h2M20 16l2 1"/>', cam: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', micro: '<path d="M9 3l5 9M7 4l4-2M13 13l3-1.6M5 21h14M8 17h6M15 9a6 6 0 0 1 1 11"/>', rec: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>', kit: '<path d="M9 2h6M10 2v7L4 20a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V2M7 15h10"/>', drone: '<path d="M8 10h8v5H8zM8 11L5 7M16 11l3-4M2 6h6M16 6h6M10 15l-2 4M14 15l2 4"/>', pc: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 21h8M12 16v5M7 12l3-3 2 2 4-4"/>', back: '<path d="M15 5l-7 7 7 7"/>', book: '<path d="M5 3h13v18H5zM9 3v18M12 8h3M12 12h3"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', hint: '<path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0l-1 2H9z"/>', snd: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 0 1 0 6"/>', mute: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
  const I = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ic[k]}</svg>`, star = on => `<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.6 7L12 17.6 5.600 21.200l1.600-7L1.800 9.400 9 8.600z" fill="${on ? '#ffb300' : '#e6dcef'}"/></svg>`;
  const TOOL = { lens: '虫めがね', light: '特しゅライト', cam: 'カメラ', map: '探偵地図', micro: 'けんび鏡', rec: '録音機', kit: '実験セット', drone: 'ドローン', pc: '分析PC' }, GET = ['map', 'micro', 'rec', 'kit', 'drone', 'pc'];
  const MISS = { lens: '近くで見ても、よく分からない。', light: '光を当てても、何もうかび上がらない。', cam: '写真にとっても、かわったものはうつらない。', map: '地図では分からないようだ。', micro: '小さすぎて、かえって分からない。', rec: '音は何も聞こえない。', kit: 'ここで実験しても、何も起きない。', drone: '空から見ても分からない。', pc: 'データがなくて、分析できない。' };
  const RANK = [[0, 'F', '見習い探偵'], [150, 'E', '少年探偵'], [400, 'D', '優秀探偵'], [800, 'C', '上級探偵'], [1400, 'B', '名探偵'], [2200, 'A', '天才探偵'], [3200, 'S', '伝説の探偵'], [4500, 'SS', '世界最高の探偵']];
  const ABL = ['観察力', '論理的思考力', '推理力', '記憶力', '集中力', '読解力', '計算力', '空間認識力', '科学的思考力', '批判的思考力', 'コミュニケーション力', '創造力'];
  const KEY = 'genius-detective-king-3d-v1';
  let D = { xp: 0, done: {}, ab: {}, log: [], g: 1, rb: 1, snd: 1, fp: 0, rn: 0, cur: null };
  try { D = { ...D, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } };
  const F = s => D.rb ? ruby(String(s)) : String(s);
  const solved = () => CASES.filter(c => D.done[c.id]).length, own = t => 'lens light cam'.includes(t) || GET.indexOf(t) < solved() && GET.includes(t);
  const rank = xp => { let r = 0; RANK.forEach((q, i) => { if (xp >= q[0]) r = i; }); return r; };
  const gain = (n, v = 1) => { D.ab[n] = (D.ab[n] || 0) + v; };

  // --- 音 ---
  let ac, bgT = 0, bgI = 0; const tone = (f, t, d, v = .12, ty = 'triangle') => { if (!ac || !D.snd) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(0, ac.currentTime + t); g.gain.linearRampToValueAtTime(v, ac.currentTime + t + .01); g.gain.exponentialRampToValueAtTime(.0004, ac.currentTime + t + d); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + d + .05); };
  const sfx = { tap: () => tone(620, 0, .08, .06), get: () => [660, 880, 1320].forEach((f, i) => tone(f, i * .08, .25)), ok: () => [523, 659, 784].forEach((f, i) => tone(f, i * .09, .3)), no: () => { tone(230, 0, .18, .1); tone(190, .13, .25, .1); }, win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * .13, .45, .13)), step: () => tone(150, 0, .05, .025, 'sine'), boom: () => { tone(98, 0, .9, .16, 'sawtooth'); tone(147, .02, .9, .08); } };
  const BG = [220, 0, 262, 0, 330, 0, 262, 294, 0, 247, 0, 196, 220, 0, 0, 0, 175, 0, 220, 0, 262, 0, 220, 247, 0, 208, 0, 165, 220, 0, 0, 0];
  addEventListener('pointerdown', () => { if (!ac) try { ac = new (window.AudioContext || webkitAudioContext)(); } catch (e) { } else if (ac.state !== 'running') ac.resume(); }, true);

  // --- 状態 ---
  let mode = 'home', C = null, cur = null, sc = SC.town, T = 0, W = 1, H = 1, wide = 0;
  const pl = { x: 0, z: 3, ry: 0, v: 0, yaw: 3.14, pit: .28 }, cam = { eye: [0, 3, 9], look: [0, 1, 0], sx: 0, sy: 0 };
  let want = null, goal = null, goalT = 0, focus = null, propM = 'scene', act = null, snap = 1, dark = null, tab = 'case', hintAt = 0;
  const key = {}, st = { x: 0, y: 0, on: 0 };
  const cards = () => { const o = []; for (const s of C.spots) if (cur.f[s.id]) o.push({ id: s.id, t: s.t, d: s.d, b: s.bonus }); for (const n of C.npcs) n.q.forEach((q, i) => { if (q[2] && cur.f[n.id + 'ABC'[i]]) o.push({ id: n.id + 'ABC'[i], t: q[2][0], d: q[2][1], v: 1 }); }); return o; };
  const need = () => { let n = 0, a = 0; for (const s of C.spots) if (!s.bonus) { a++; if (cur.f[s.id]) n++; } for (const p of C.npcs) p.q.forEach((q, i) => { if (q[2]) { a++; if (cur.f[p.id + 'ABC'[i]]) n++; } }); return [n, a]; };
  const cardH = (c, tag = 'div', x = '') => `<${tag} ${x}><b class="${c.v ? 't' : ''}">${F(c.t)}</b>${F(c.d)}</${tag}>`;

  const show = (html, ft = '', h) => { sheet.hidden = false; body.innerHTML = html; foot.innerHTML = ft; body.scrollTop = 0; sheet.style.setProperty('--sh', (h || 60) + '%'); hud.classList.add('hs'); };
  const hide = () => { sheet.hidden = true; hud.classList.remove('hs'); };
  const on = (sel, fn, root = document) => root.querySelectorAll(sel).forEach((b, i) => b.addEventListener('click', e => { sfx.tap(); fn(b, i, e); }));
  let toastT; const toast = s => { let e = $('#toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); hud.append(e); } e.innerHTML = F(s); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3600); };
  const sndB = () => `<button class="rd" data-snd aria-label="音のオン・オフ">${I(D.snd ? 'snd' : 'mute')}</button>`, sndOn = () => on('[data-snd]', b => { D.snd ^= 1; b.innerHTML = I(D.snd ? 'snd' : 'mute'); save(); }, hud);

  // --- 事件の絵（一覧用） ---
  const pics = {};
  const shot = (c, w = 300, h = 200) => { const s = SC[c.place], k = { eye: [c.cam.e[0], c.cam.e[1], c.cam.e[2]], look: c.cam.l, fov: .95, R: 9 }; if (c.id == 'bike') { k.eye = [0, 1.6, 0]; k.look = [0, 2, 8]; } Object.assign(G.sky, s.sky, c.eve ? EVE : {}); G.eye = k.eye; for (let i = 0; i < 2; i++) G.render(k, 1.2, () => { s.draw(1.2); c.props(1.2, c.id == 'bike' ? 'act' : 'scene'); if (c.id == 'bike') bicycle(.3, 1.9, 9.4, 0, 1.6, 0); c.npcs.forEach(n => person(n.p[0], n.p[1], n.p[2], n.L, 0)); }, w, h, 1, 1); return G.cv.toDataURL('image/jpeg', .8); };

  // --- ホーム ---
  function home(t) {
    mode = 'home'; C = cur = null; act = null; propM = 'scene'; tab = t || tab; sc = SC.town; want = null; snap = 1; dark = null;
    hud.innerHTML = `<div class="ttl"><h1>GENIUS<br>DETECTIVE<br>KING 3D</h1></div><div class="top" style="left:auto">${sndB()}</div>`; sndOn();
    nav.hidden = false; nav.innerHTML = [['case', '事件'], ['rnd', 'おまかせ'], ['tool', '道具'], ['rec', '記録']].map(([k, n]) => `<button data-t="${k}" ${k == tab ? 'aria-current="page"' : ''}>${F(n)}</button>`).join(''); on('[data-t]', b => home(b.dataset.t), nav);
    const r = rank(D.xp), nx = RANK[r + 1];
    const rk = `<div class="rk"><div class="e">${RANK[r][1]}</div><div style="flex:1"><h2>${F(RANK[r][2])}</h2><div class="bar"><i style="width:${nx ? (D.xp - RANK[r][0]) / (nx[0] - RANK[r][0]) * 100 : 100}%"></i></div><p class="sm">${nx ? F('次のランクまで あと' + (nx[0] - D.xp) + '点') : F('最高ランク！')}</p></div></div>`;
    const G6 = `<div class="chips">${[1, 2, 3, 4, 5, 6].map(g => `<button data-g="${g}" aria-pressed="${g == D.g}">${F(g + '年生')}</button>`).join('')}</div>`;
    if (tab == 'case') {
      const res = D.cur ? `<button class="btn" id="res" style="width:100%;margin-bottom:14px">${F('続きから捜査する')}</button>` : '';
      show(rk + res + `<div class="cs">${CASES.map(c => { const d = D.done[c.id]; return `<button class="cc" data-c="${c.id}"><span class="ph" data-ph="${c.id}"></span><h3>${F(c.t)}</h3><small>${F(c.g + '年生から')}　<span class="st" aria-label="星${d ? d.s : 0}">${'★'.repeat(d ? d.s : 0)}${'☆'.repeat(3 - (d ? d.s : 0))}</span></small></button>`; }).join('')}</div>`, '', 62);
      on('[data-c]', b => start(CASES.find(c => c.id == b.dataset.c)), body); const e = $('#res'); if (e) on('#res', () => { const q = D.cur; start(q.r ? genCase(q.r[0], q.r[1]) : CASES.find(c => c.id == q.id), q); });
      const put = () => body.querySelectorAll('[data-ph]').forEach(p => { if (pics[p.dataset.ph]) p.outerHTML = `<img alt="" src="${pics[p.dataset.ph]}">`; }); put(); picQ = CASES.filter(c => !pics[c.id]); picDone = put;
    }
    if (tab == 'rnd') {
      show(`<h2>${F('おまかせ事件')}</h2><p>${F('人物・証拠・時こくが、毎回変わる事件。答えは必ず1人だけになるよ。')}</p><p class="h3"><b>${F('むずかしさ')}</b></p>${G6}<p class="sm">${F(['人物3人・証拠2つ。色と大きさをくらべよう。', '人物3人・証拠2つ。話を覚えてくらべよう。', '人物4人・証拠3つ。時こくの計算が出るよ。', '人物4人・証拠3つ。よごれから場所を推理しよう。', '人物5人・証拠4つ。速さと縮図の計算が出るよ。', '人物5人・証拠4つ。全部の情報を整理しよう。'][D.g - 1])}</p><p class="sm">${F('これまでに解決した数：' + D.rn + '件')}</p>`, `<button class="btn" id="go" style="width:100%">${F('事件を受ける')}</button>`, 62);
      on('[data-g]', b => { D.g = +b.dataset.g; save(); home('rnd'); }, body); on('#go', () => start(genCase(D.g, 1 + Math.floor(Math.random() * 99999))));
    }
    if (tab == 'tool') show(`<h2>${F('探偵の道具')}</h2><p>${F('新しい事件を1つ解決するたびに、道具が1つふえる。前の事件にもどると、かくれた証拠が見つかるよ。')}</p><div class="tl">${Object.keys(TOOL).map(k => `<div class="${own(k) ? '' : 'no'}">${I(k)}${F(TOOL[k])}<br>${own(k) ? '' : F('あと' + (GET.indexOf(k) + 1 - solved()) + '件')}</div>`).join('')}</div>`, '', 62);
    if (tab == 'rec') {
      const mx = Math.max(10, ...ABL.map(a => D.ab[a] || 0));
      show(rk + `<h2>${F('12の力')}</h2><div class="ab">${ABL.map(a => `<div>${F(a)}<div class="bar"><i style="width:${(D.ab[a] || 0) / mx * 100}%"></i></div></div>`).join('')}</div><h2>${F('おうちの方へ：推理の記録')}</h2><p class="sm">${F('速さは点数に入れていません。「どんな仮説を試し、どう直したか」をいっしょに話してみてください。')}</p>${D.log.length ? D.log.map(l => `<div class="lg"><b>${F(l.t)}</b>　<span class="st">${'★'.repeat(l.s)}</span><br>${l.d}　${F('証拠' + l.e + '%　まちがい' + l.m + '回　ヒント' + l.h + '回')}<br>${F('試した仮説：' + l.k.join(' → '))}</div>`).join('') : `<p class="lg">${F('まだ記録がありません。事件を1つ解決すると、ここに推理の道すじが残ります。')}</p>`}<div class="row" style="margin-top:14px"><button class="btn w" id="rb">${D.rb ? 'ふりがなを消す' : 'ふりがなをつける'}</button></div>`, '', 62);
      on('#rb', () => { D.rb ^= 1; save(); home('rec'); });
    }
  }
  let picQ = [], picDone = null;

  // --- 事件の始まり ---
  function start(c, q) {
    C = c; sc = SC[c.place]; nav.hidden = true; propM = 'scene'; act = null; dark = null; focus = null; goal = null;
    cur = q || { id: c.id, r: c.rnd ? [c.g, c.seed] : 0, f: {}, w: {}, b: 0, miss: 0, h: 0, tr: [], ph: 'walk' }; D.cur = cur; save();
    pl.x = c.start[0]; pl.z = c.start[1]; pl.ry = pl.yaw = c.start[2]; pl.pit = .28;
    if (q) return q.ph == 'walk' ? walk() : think();
    mode = 'intro'; hide(); snap = 1; sfx.boom(); let i = 0; act = { t0: T };
    const step = () => { hud.innerHTML = `<div class="top"><div class="nm"><span>${F(c.t)}</span><b>${F(c.nm || sc.n)}</b></div></div><div class="cap"><div class="in"><p>${F(c.intro[i])}</p><button class="btn" id="nx">${F(i < c.intro.length - 1 ? 'つぎへ' : '捜査を始める')}</button></div></div>`; on('#nx', () => { if (++i < c.intro.length) step(); else { act = null; walk(1); } }); }; step();
  }

  // --- 現場を歩く ---
  function walk(first) {
    mode = 'walk'; hide(); focus = null; propM = 'scene'; dark = null; want = null; cur.ph = 'walk'; save();
    const [n, a] = need(), all = n >= a;
    hud.innerHTML = `<div class="top"><button class="rd" id="bk" aria-label="事件一覧にもどる">${I('back')}</button><div class="nm"><span>${F(C.t)}</span><b>${n}/${a}</b></div>${sndB()}</div><div class="side"><button class="rd" id="nt" aria-label="証拠ノート">${I('book')}</button><button class="rd" id="vw" aria-label="見え方を変える">${I('eye')}</button><button class="rd" id="hn" aria-label="ヒント">${I('hint')}</button></div><div id="stick" aria-hidden="true"><i></i></div><div class="acts"><button class="btn w" id="ac" hidden></button>${all ? `<button class="btn" id="th">${F('推理を始める')}</button>` : ''}</div>`;
    sndOn(); on('#bk', () => home('case')); on('#nt', note); on('#vw', () => { D.fp ^= 1; save(); toast(D.fp ? '探偵の目で見る' : '後ろから見る'); }); on('#hn', hint); on('#th', () => { cur.ph = 'think'; think(); }); on('#ac', () => near && open(near)); stick();
    if (first) toast('スティックで歩き、気になる物をタップ！'); else if (all && !cur.told) { cur.told = 1; toast('証拠がそろった！ 推理を始めよう。'); }
  }
  function hint() { cur.h++; hintAt = T; const s = C.spots.find(s => !s.bonus && !cur.f[s.id]); if (s) { target = s; toast('「' + s.n + '」をまだ調べていないよ。光の柱を目指そう。'); return; } const n = C.npcs.find(n => n.q.some((q, i) => q[2] && !cur.f[n.id + 'ABC'[i]])); if (n) { target = n; toast(n.n + 'に、もっと質問してみよう。'); return; } target = null; toast('証拠は全部そろったよ。推理を始めよう！'); }
  let target = null, near = null;
  function note() { const c = cards(); mode = 'note'; show(`<h2>${F('証拠ノート')}</h2>${c.length ? `<div class="ev">${c.map(x => cardH(x)).join('')}</div>` : `<p>${F('まだ何もない。気になる場所を調べたり、人に話を聞いたりしよう。')}</p>`}`, `<button class="btn p" id="cl" style="width:100%">${F('捜査にもどる')}</button>`); on('#cl', () => walk()); }

  const posOf = o => o.L ? [o.p[0], 1, o.p[1]] : o.p;
  function open(o) { goal = null; target = null; if (o.L) talk(o); else inspect(o); }
  function inspect(s, msg) {
    mode = 'inspect'; focus = s; const p = s.p, e = s.e || [clamp(-p[0] * .1, -.4, .4), .75, 1.45]; want = { eye: [p[0] + e[0], Math.max(.35, p[1] + e[1]), p[2] + e[2]], look: p };
    hud.innerHTML = `<div class="top"><div class="nm"><span>${F(s.n)}</span></div></div>`;
    if (!cur.f[s.id] && s.tool != 'eye') {
      if (s.bonus && !own(s.tool)) { show(`<h2>${F('ふしぎな気配……')}</h2><p>${F('ここを調べるには「' + TOOL[s.tool] + '」が必要だ。新しい事件をあと' + (GET.indexOf(s.tool) + 1 - solved()) + '件解決すると手に入る。')}</p>`, `<button class="btn p" id="cl" style="width:100%">${F('もどる')}</button>`, 40); on('#cl', () => walk()); return; }
      const ts = Object.keys(TOOL).filter(own);
      show(`<h2>${F('どの道具で調べる？')}</h2>${msg ? `<div class="msg">${F(msg)}</div>` : ''}<div class="tl">${ts.map(k => `<button data-k="${k}">${I(k)}${F(TOOL[k])}</button>`).join('')}</div>`, `<button class="btn w" id="cl" style="width:100%">${F('もどる')}</button>`, 52); on('#cl', () => walk());
      on('[data-k]', b => { if (b.dataset.k == s.tool) { if (!cur.w[s.id]) gain('集中力'); if (s.tool == 'light') { propM = 'light'; dark = { t: '#1c1040', b: '#3a2470', stars: 0, sun: [.2, .8, .5], sc: [.75, .5, 1], amb: .42, fog: 40 }; } if (s.tool == 'lens') want.zoom = .62; got(s); } else { cur.w[s.id] = 1; sfx.no(); inspect(s, MISS[b.dataset.k] + ' ほかの道具を試そう。'); } }, body);
    } else got(s);
  }
  function got(s) { const nw = !cur.f[s.id]; if (nw) { cur.f[s.id] = 1; gain('観察力', s.bonus ? 2 : 1); if (s.id == 'track' || s.p[0] > 5 || s.p[0] < -5) gain('空間認識力'); save(); sfx.get(); } const [n, a] = need(); show(`<div class="msg ok">${F(nw ? '証拠を見つけた！' : '調べた証拠')}</div><h2>${F(s.t)}</h2><p>${F(s.d)}</p>`, `<button class="btn" id="cl" style="width:100%">${F(n >= a ? '証拠がそろった！' : '捜査を続ける')}</button>`, 44); on('#cl', () => walk()); }
  function talk(n, ans) {
    mode = 'talk'; focus = n; const h = (n.L.h || 1.35) * .8, a = Math.atan2(clamp(pl.x - n.p[0], -1.5, 1.5) * .35, 1); n._ry = a; want = { eye: [n.p[0] + Math.sin(a) * 1.75, h + .12, n.p[1] + Math.cos(a) * 1.75], look: [n.p[0], h - .06, n.p[1]] };
    hud.innerHTML = `<div class="top"><div class="nm"><span>${F(n.n)}</span></div></div>`;
    show(`<p style="font-size:18px;font-weight:700">「${F(ans || n.hi)}」</p><p class="h3"><b>${F('質問する')}</b></p><div class="op">${n.q.map((q, i) => `<button data-q="${i}">${cur.f[n.id + 'q' + i] ? '✓ ' : ''}${F(q[0])}</button>`).join('')}</div>`, `<button class="btn p" id="cl" style="width:100%">${F('話を終える')}</button>`, 54); on('#cl', () => walk());
    on('[data-q]', b => { const i = +b.dataset.q, q = n.q[i]; if (!cur.f[n.id + 'q' + i]) { cur.f[n.id + 'q' + i] = 1; gain('コミュニケーション力'); if (q[2]) { cur.f[n.id + 'ABC'[i]] = 1; gain('読解力'); sfx.get(); } save(); } talk(n, q[1]); if (q[2]) body.insertAdjacentHTML('afterbegin', `<div class="msg ok">${F('ノートに書いた：' + q[2][0])}</div>`); }, body);
  }

  // --- 推理 ---
  const steps = i => `<div class="stp">${['くらべる', '仮説と実験', '証明'].map((s, j) => `<span class="${j == i ? 'on' : j < i ? 'dn' : ''}">${F(s)}</span>`).join('')}</div>`;
  const thinkHud = () => { hud.innerHTML = `<div class="top"><button class="rd" id="bk" aria-label="現場にもどる">${I('back')}</button><div class="nm"><span>${F(C.t)}</span></div>${sndB()}</div>`; sndOn(); on('#bk', () => { act = null; walk(); }); };
  const overview = () => { want = { eye: C.cam.e, look: C.cam.l, k: 1.15 }; };
  function think() { cur.ph = 'think'; save(); propM = 'scene'; dark = null; act = null; focus = null; overview(); thinkHud(); if (cur.b < C.board.length) bd(); else if (cur.ok) proof(); else lab(); }
  function bd(msg) {
    mode = 'think'; const b = C.board[cur.b], cs = cards(); let sel = []; const bad = cur.bad || (cur.bad = {});
    show(steps(0) + `<h2>${F(b.q)}</h2><div id="mg">${msg ? `<div class="msg">${F(msg)}</div>` : ''}</div>` + (b.pair ? `<div class="ev">${cs.map(c => cardH(c, 'button', `data-i="${c.id}" aria-pressed="false"`)).join('')}</div>` : `<div class="op">${b.o.map((o, i) => `<button data-o="${i}" ${bad[cur.b + '-' + i] ? 'disabled' : ''}>${F(o)}</button>`).join('')}</div><details><summary><b>${F('証拠ノートを見る')}</b></summary><div class="ev">${cs.map(c => cardH(c)).join('')}</div></details>`), b.pair ? `<button class="btn" id="ck" style="width:100%" disabled>${F('この2まいで決まり')}</button>` : '', 66);
    const good = () => { if (b.pair) { gain('論理的思考力', 2); if (/食いちが|ではない|まちがい/.test(b.q)) gain('批判的思考力', 2); } else { gain(/\d/.test(b.why) && C.g > 2 ? '計算力' : '論理的思考力', 2); gain('記憶力'); } sfx.ok(); cur.b++; save(); show(steps(0) + `<div class="msg ok">${F('ひらめいた！')}</div><h2>${F(b.why)}</h2>`, `<button class="btn" id="nx" style="width:100%">${F(cur.b < C.board.length ? '次のなぞへ' : '仮説を立てる')}</button>`, 46); on('#nx', () => think()); };
    const ng = t => { cur.miss++; save(); sfx.no(); bd(t); };
    on('[data-o]', x => { const i = +x.dataset.o; if (i == b.a) good(); else { bad[cur.b + '-' + i] = 1; ng('おしい！ ' + b.h); } }, body);
    on('[data-i]', x => { const i = x.dataset.i; sel = sel.includes(i) ? sel.filter(s => s != i) : [...sel, i].slice(-2); body.querySelectorAll('[data-i]').forEach(y => y.setAttribute('aria-pressed', sel.includes(y.dataset.i))); $('#ck').disabled = sel.length != 2; }, body);
    on('#ck', () => { const L = [b.pair, ...(b.alt || [])]; if (L.some(p => p.every(i => sel.includes(i)))) good(); else ng((sel.some(i => b.pair.includes(i)) ? '1まいは合っている！ ' : 'この2まいでは、まだ言えない。 ') + b.h); });
  }

  // --- 仮説と再現実験 ---
  let hc = -1, hp = -1;
  function lab() {
    mode = 'think'; act = null; propM = 'scene'; overview(); thinkHud(); const tried = i => cur.tr.filter(t => t[0] == i);
    const draw = () => { show(steps(1) + `<h2>${F(C.rnd ? 'だれが持っていった？' : '何が起きたのだろう？')}</h2><p class="sm">${F('仮説をえらんで、3Dで再現してみよう。まちがえても、ヒントが見つかるよ。')}</p><div class="op">${C.causes.map((c, i) => `<button data-o="${i}" aria-pressed="${i == hc}">${F(c)}${tried(i).length ? `<span class="sm">　${F('実験ずみ')}</span>` : ''}</button>`).join('')}</div>${C.param ? `<p><b>${F('実験の条件：' + C.param.n)}</b></p><div class="chips" style="margin-top:8px">${C.param.o.map((c, i) => `<button data-p="${i}" aria-pressed="${i == hp}">${F(c)}</button>`).join('')}</div>` : ''}<details><summary><b>${F('証拠ノートを見る')}</b></summary><div class="ev">${cards().map(c => cardH(c)).join('')}</div></details>`, `<button class="btn" id="run" style="width:100%" ${hc < 0 || C.param && hp < 0 ? 'disabled' : ''}>${F('再現実験をする')}</button>`, 64); on('[data-o]', (b, i) => { hc = i; const y = body.scrollTop; draw(); body.scrollTop = y; }, body); on('[data-p]', (b, i) => { hp = i; const y = body.scrollTop; draw(); body.scrollTop = y; }, body); on('#run', run); }; draw();
  }
  function run() {
    const c = hc, p = Math.max(0, hp); hide(); mode = 'act'; propM = 'act'; act = { c, p, t0: T, d: 5.5 }; want = { eye: C.cam.e, look: C.cam.l, k: 1 }; dark = C.night ? NIGHT : null;
    hud.innerHTML = `<div class="top"><div class="nm"><span>${F('再現実験')}</span></div></div><div class="cap"><div class="in"><p>${F(C.causes[c] + (C.param ? '　（' + C.param.o[p] + '）' : ''))}</p></div></div>`;
    act.end = () => { act.end = null; const r = C.check(c, p), ok = r.every(Boolean); if (!cur.tr.some(t => t[0] == c && t[1] == p)) { cur.tr.push([c, p]); gain('科学的思考力', 2); if (cur.tr.length > 1) gain('創造力', 2); } if (ok) { cur.ok = 1; gain('推理力', 3); } save(); ok ? sfx.ok() : sfx.no(); const s = C.say[c], say = Array.isArray(s) ? s[p] : s; mode = 'actEnd'; thinkHud();
      show(steps(1) + `<div class="msg ${ok ? 'ok' : ''}">${F(ok ? '現場と全部同じになった！' : 'あれ？ 現場とちがう所がある。')}</div><p style="font-weight:700">${F(say)}</p><ul class="ck">${C.ck.map((k, i) => `<li class="${r[i] ? '' : 'x'}"><i>${r[i] ? '○' : '×'}</i><span>${F(k)}</span></li>`).join('')}</ul>`, ok ? `<button class="btn" id="nx" style="width:100%">${F('真相を証明する')}</button>` : `<div class="row"><button class="btn w" id="ag">${F('もう一度見る')}</button><button class="btn" id="rt">${F('仮説を直す')}</button></div>`, 52); on('#nx', () => proof()); on('#ag', run); on('#rt', lab); };
  }
  function proof(msg) {
    mode = 'think'; act = null; propM = 'scene'; dark = null; overview(); thinkHud(); let sel = []; const cs = cards();
    show(steps(2) + `<h2>${F('「' + C.causes[C.a] + '」と言える証拠を' + C.pn + 'つえらぼう。')}</h2>${msg ? `<div class="msg">${F(msg)}</div>` : ''}<div class="ev">${cs.map(c => cardH(c, 'button', `data-i="${c.id}" aria-pressed="false"`)).join('')}</div>`, `<button class="btn" id="ck" style="width:100%" disabled>${F('真相を発表する！')}</button>`, 66);
    on('[data-i]', x => { const i = x.dataset.i; sel = sel.includes(i) ? sel.filter(s => s != i) : [...sel, i].slice(-C.pn); body.querySelectorAll('[data-i]').forEach(y => y.setAttribute('aria-pressed', sel.includes(y.dataset.i))); $('#ck').disabled = sel.length != C.pn; }, body);
    on('#ck', () => { const n = sel.filter(i => C.proof.includes(i) || C.spots.some(s => s.bonus && s.id == i)).length; if (n == C.pn) { gain('論理的思考力', 2); truth(); } else { cur.miss++; save(); sfx.no(); proof(C.pn + 'つのうち、' + n + 'つは強い証拠だ。実験で○になったことと、つながるカードをさがそう。'); } });
  }
  function truth() {
    mode = 'truth'; hide(); propM = 'act'; dark = C.night ? NIGHT : null; act = { c: C.a, p: C.param ? C.pa : 0, t0: T, d: 6, loop: 1 }; want = { eye: (C.tcam || C.cam).e, look: (C.tcam || C.cam).l, k: .95, orb: 1 }; sfx.win(); let i = 0; const L = [...C.truth];
    const step = () => { const last = i == L.length; hud.innerHTML = `<div class="top"><div class="nm"><span>${F(last ? '探偵の知恵' : '真相')}</span></div></div><div class="cap"><div class="in"><p>${F(last ? C.learn : L[i])}</p><button class="btn" id="nx">${F(last ? '結果を見る' : 'つぎへ')}</button></div></div>`; on('#nx', () => { if (i++ < L.length) step(); else result(); }); }; step();
  }
  function result() {
    const c = C, tot = c.spots.length, ev = c.spots.filter(s => cur.f[s.id]).length, s = [ev >= tot - (c.rnd ? 0 : own(c.spots.find(q => q.bonus)?.tool) ? 0 : 1), cur.miss <= 1, cur.tr.length >= 2], n = 1 + (s[1] ? 1 : 0) + (s[0] && s[2] ? 1 : 0);
    const pt = 60 + c.g * 15 + n * 20 + (ev == tot ? 20 : 0), old = D.done[c.id], r0 = rank(D.xp), t0 = solved(), add = old && !c.rnd ? Math.max(15, pt - old.p) : pt; D.xp += add;
    if (c.rnd) D.rn++; else D.done[c.id] = { s: Math.max(n, old ? old.s : 0), p: Math.max(pt, old ? old.p : 0) };
    D.log.unshift({ t: c.t + (c.rnd ? '（おまかせ' + c.g + '年生）' : ''), d: new Date().toLocaleDateString('ja-JP'), s: n, e: Math.round(ev / tot * 100), m: cur.miss, h: cur.h, k: cur.tr.map(t => c.causes[t[0]] + (c.param ? '（' + c.param.o[t[1]] + '）' : '')) }); D.log.length = Math.min(D.log.length, 30); D.cur = null; save();
    const r1 = rank(D.xp), nt = !c.rnd && !old && GET[t0], next = CASES.find(q => !D.done[q.id] && q.g >= c.g) || CASES.find(q => !D.done[q.id]);
    mode = 'result'; hud.innerHTML = `<div class="top"><div class="nm"><span>${F('事件解決！')}</span><b>+${add}${F('点')}</b></div></div>`;
    show(`<div class="stars">${[1, 2, 3].map(i => star(i <= n)).join('')}</div><ul class="ck"><li><i>○</i><span>${F('真相を解き明かした')}</span></li><li class="${s[1] ? '' : 'x'}"><i>${s[1] ? '○' : '−'}</i><span>${F('推理の正かくさ：まちがい' + cur.miss + '回')}</span></li><li class="${s[0] && s[2] ? '' : 'x'}"><i>${s[0] && s[2] ? '○' : '−'}</i><span>${F('検証の質：実験' + cur.tr.length + '回' + (s[2] ? '' : '。ちがう仮説もくらべると、もっと強い証明になる') + (s[0] ? '' : '。まだ見つけていない証拠もある'))}</span></li></ul>${r1 > r0 ? `<div class="msg ok">${F('ランクアップ！ ' + RANK[r1][2] + '（' + RANK[r1][1] + '）になった！')}</div>` : ''}${nt ? `<div class="msg ok" style="display:flex;gap:12px;align-items:center"><svg class="i" style="width:44px;flex:none" viewBox="0 0 24 24">${ic[nt]}</svg><span>${F('新しい道具「' + TOOL[nt] + '」を手に入れた！')}</span></div>` : ''}`, `<div class="row"><button class="btn w" id="hm">${F('事件一覧')}</button><button class="btn" id="nx">${F(c.rnd ? '次のおまかせ' : next ? '次の事件へ' : 'おまかせ事件へ')}</button></div>`, 60);
    on('#hm', () => home(c.rnd ? 'rnd' : 'case')); on('#nx', () => { hc = hp = -1; if (c.rnd) start(genCase(c.g, 1 + Math.floor(Math.random() * 99999))); else if (next) start(next); else home('rnd'); });
  }
  const start0 = start; start = (c, q) => { hc = hp = -1; target = null; start0(c, q); };

  // --- 操作 ---
  function stick() { const e = $('#stick'), k = e.firstChild; const mv = ev => { const r = e.getBoundingClientRect(); let x = (ev.clientX - r.left - r.width / 2) / 46, y = (ev.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } st.x = x; st.y = y; goal = null; k.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; const up = () => { st.x = st.y = 0; st.on = 0; k.style.transform = ''; }; st.x = st.y = 0; e.onpointerdown = ev => { e.setPointerCapture(ev.pointerId); st.on = 1; mv(ev); }; e.onpointermove = ev => st.on && mv(ev); e.onpointerup = e.onpointercancel = up; }
  let dr = null; const cv = G.cv;
  cv.addEventListener('pointerdown', e => { dr = { x: e.clientX, y: e.clientY, m: 0, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
  cv.addEventListener('pointermove', e => { if (!dr || dr.id != e.pointerId) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y; dr.m += Math.abs(dx) + Math.abs(dy); dr.x = e.clientX; dr.y = e.clientY; if (mode == 'walk' && dr.m > 8) { pl.yaw -= dx * .0065; pl.pit = clamp(pl.pit + dy * .004, -.35, .9); } });
  cv.addEventListener('pointerup', e => { const d = dr; dr = null; if (!d || d.m > 10 || mode != 'walk') return; tapAt(e.clientX, e.clientY); });
  function tapAt(x, y) { let b = null, bd2 = 52; for (const o of [...C.spots, ...C.npcs]) { const p = posOf(o), q = G.proj(p[0], p[1], p[2], W, H); if (!q) continue; const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd2) { bd2 = d; b = o; } } if (b) { goal = { o: b, x: posOf(b)[0], z: posOf(b)[2] }; goalT = T; sfx.tap(); return; } const g = G.pick(x / W * 2 - 1, 1 - y / H * 2); if (g) { const B = sc.b; goal = { x: clamp(g[0], B[0], B[1]), z: clamp(g[1], B[2], B[3]) }; goalT = T; } }
  addEventListener('keydown', e => { key[e.key.toLowerCase()] = 1; if (mode == 'walk' && (e.key == 'e' || e.key == 'Enter') && near && e.target.tagName != 'BUTTON') { e.preventDefault(); open(near); } if (/^Arrow| $/.test(e.key) && mode == 'walk') e.preventDefault(); }); addEventListener('keyup', e => { key[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; });

  const blocked = (x, z) => { const B = sc.b; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) return 1; for (const c of [...sc.col, ...(C.col || [])]) if (Math.abs(x - c[0]) < c[2] / 2 + .26 && Math.abs(z - c[1]) < c[3] / 2 + .26) return 1; for (const n of C.npcs) if (Math.hypot(x - n.p[0], z - n.p[1]) < .55) return 1; return 0; };
  let stepT = 0;
  // 目的地までの道を、ますめで調べる（家具やかべをよけて歩く）
  const GS = .3; function route() { const B = sc.b, nx = Math.ceil((B[1] - B[0]) / GS) + 1, nz = Math.ceil((B[3] - B[2]) / GS) + 1, d = new Int16Array(nx * nz).fill(-1), Q = [], X = i => B[0] + (i % nx) * GS, Z = i => B[2] + (i / nx | 0) * GS; let ok = i => !blocked(X(i), Z(i)), r = goal.o ? 1.25 : .2; const N = nx * nz; while (!Q.length && r < 5) { for (let i = 0; i < N; i++) if (Math.hypot(X(i) - goal.x, Z(i) - goal.z) < r && ok(i)) { d[i] = 0; Q.push(i); } r += .35; } goal.r = r; for (let h = 0; h < Q.length; h++) { const i = Q[h], x = i % nx; for (const [q, c] of [[i - 1, x > 0], [i + 1, x < nx - 1], [i - nx, i >= nx], [i + nx, i < N - nx]]) if (c && d[q] < 0 && ok(q)) { d[q] = d[i] + 1; Q.push(q); } } goal.at = (x, z) => { const cx = Math.round((x - B[0]) / GS), cz = Math.round((z - B[2]) / GS); let b = null, bv = 1e9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = cx + i, c = cz + j; if (a < 0 || c < 0 || a >= nx || c >= nz) continue; const v = d[c * nx + a]; if (v < 0) continue; const w = v + Math.hypot(i, j) * .5; if (w < bv && !blocked((x + X(c * nx + a)) / 2, (z + Z(c * nx + a)) / 2)) { bv = w; b = [X(c * nx + a), Z(c * nx + a), v]; } } return b; }; }
  function move(dt) {
    let mx = st.x + (key.d || key.arrowright ? 1 : 0) - (key.a || key.arrowleft ? 1 : 0), my = st.y + (key.s || key.arrowdown ? 1 : 0) - (key.w || key.arrowup ? 1 : 0), l = Math.hypot(mx, my), vx = 0, vz = 0; if (l > 1) { mx /= l; my /= l; l = 1; }
    if (l > .08) { goal = null; const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw); vx = -my * s - mx * c; vz = -my * c + mx * s; pl.yaw -= mx * dt * 1.1 * (D.fp ? 1.3 : 1); }
    else if (goal) { if (!goal.at) route(); const q = goal.at(pl.x, pl.z) || [goal.x, goal.z, 9]; let dx = q[0] - pl.x, dz = q[1] - pl.z, d = Math.hypot(dx, dz); if (Math.hypot(goal.x - pl.x, goal.z - pl.z) < (goal.o ? 1.3 : .2) || q[2] == 0 && d < .16 || T - goalT > 9) { const o = goal.o; goal = null; if (o) return open(o); } else { vx = dx / (d || 1); vz = dz / (d || 1); l = 1; let a = Math.atan2(vx, vz) - pl.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); pl.yaw += a * Math.min(1, dt * 1.6); } }
    const sp = 3.3 * dt, ox = pl.x, oz = pl.z, stuck = blocked(pl.x, pl.z); if (vx || vz) { if (stuck || !blocked(pl.x + vx * sp, pl.z)) pl.x += vx * sp; if (stuck || !blocked(pl.x, pl.z + vz * sp)) pl.z += vz * sp; if (stuck) { pl.x = clamp(pl.x, sc.b[0], sc.b[1]); pl.z = clamp(pl.z, sc.b[2], sc.b[3]); } let a = Math.atan2(vx, vz) - pl.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); pl.ry += a * Math.min(1, dt * 12); }
    const mvd = Math.hypot(pl.x - ox, pl.z - oz) / (sp || 1); pl.v = lerp(pl.v, mvd > .15 ? 1 : 0, Math.min(1, dt * 12)); if (goal && mvd < .1 && T - goalT > 1.5) { const o = goal.o; goal = null; if (o) return open(o); } if (mvd > .3 && (stepT += dt) > .33) { stepT = 0; sfx.step(); }
    let nb = null, nd = 1.75; for (const o of [...C.spots, ...C.npcs]) { if (cur.f[o.id] && !o.L) continue; const p = posOf(o), d = Math.hypot(p[0] - pl.x, p[2] - pl.z); if (d < nd) { nd = d; nb = o; } } if (nb !== near || !$('#ac')?.innerHTML) { near = nb; const b = $('#ac'); if (b) { b.hidden = !nb; if (nb) b.innerHTML = F(nb.L ? nb.n + 'と話す' : nb.n + 'を調べる'); } }
  }

  // --- 毎フレーム ---
  function frame(dt) {
    T += dt; W = innerWidth; H = innerHeight; const w2 = W / H > 1.15; if (w2 != wide) { wide = w2; document.body.classList.toggle('wide', w2); }
    if (mode == 'walk') move(dt);
    // カメラ
    let e, l, sharp = 6; const fs = [Math.sin(pl.yaw), Math.cos(pl.yaw)], B = sc.b;
    if (mode == 'home') { const a = Math.sin(T * .16) * .5; e = [Math.sin(a) * 4.3, 1.55, 3.2 + Math.cos(a) * 4.3]; l = [0, wide ? 1.15 : 1.45, 2.4]; }
    else if (mode == 'intro') { const u = (T - act.t0) * .12, a = Math.sin(u) * .6, k = C.cam; const R = [k.e[0] - k.l[0], k.e[1] - k.l[1], k.e[2] - k.l[2]]; e = [k.l[0] + (R[0] * Math.cos(a) + R[2] * Math.sin(a)) * 1.1, k.l[1] + R[1] * 1.1 + .3, k.l[2] + (R[2] * Math.cos(a) - R[0] * Math.sin(a)) * 1.1]; l = k.l; }
    else if (want) { const f = want.k ? want.k * (W / H < .7 ? 1.32 : 1) : (want.zoom || 1) * (wide ? 1 : 1.12), o = want.orb ? Math.sin(T * .3) * .18 : 0, x = (want.eye[0] - want.look[0]) * f, z = (want.eye[2] - want.look[2]) * f; e = [want.look[0] + x * Math.cos(o) + z * Math.sin(o), want.look[1] + (want.eye[1] - want.look[1]) * f, want.look[2] + z * Math.cos(o) - x * Math.sin(o)]; l = want.look; sharp = 5; }
    else if (D.fp) { const c = Math.cos(pl.pit - .28); e = [pl.x, 1.18, pl.z]; l = [pl.x + fs[0] * c, 1.18 - Math.sin(pl.pit - .2), pl.z + fs[1] * c]; sharp = 30; }
    else { const d = 3.5 * Math.cos(pl.pit * .7), y = 1.3 + Math.sin(pl.pit + .12) * 3.2; e = [pl.x - fs[0] * d, Math.max(.5, y), pl.z - fs[1] * d]; l = [pl.x + fs[0] * .9, 1.05, pl.z + fs[1] * .9]; sharp = 12; }
    const k = snap ? 1 : 1 - Math.exp(-sharp * dt); for (let i = 0; i < 3; i++) { cam.eye[i] = lerp(cam.eye[i], e[i], k); cam.look[i] = lerp(cam.look[i], l[i], k); }
    const sh = !sheet.hidden, cp = hud.querySelector('.cap'), fy = sh && !wide ? sheet.offsetHeight / H : cp ? cp.offsetHeight / H : 0, fx = sh && wide ? sheet.offsetWidth / W : 0; cam.sy = lerp(cam.sy, -fy, snap ? 1 : k); cam.sx = lerp(cam.sx, fx, snap ? 1 : k); cam.fov = (mode == 'walk' ? (D.fp ? 1.15 : 1.0) : .85) + (W / H < .8 ? .12 : 0); cam.R = B[1] > 7 ? 13 : 9.5; cam.c = mode == 'walk' ? [clamp(pl.x, -4, 4), 0, clamp(pl.z, -3, 3)] : B[1] > 7 && want ? want.look : [0, 0, 0]; snap = 0;
    Object.assign(G.sky, dark || (C && C.eve ? EVE : sc.sky));
    // 描画
    let kk = 0; if (act && act.c !== undefined) { const u = (T - act.t0) / act.d; kk = act.loop ? Math.min(1, u % 1.25) : Math.min(1, u); if (u >= 1.08 && act.end) act.end(); }
    G.render(cam, T, () => {
      sc.draw(T);
      if (mode == 'home') { person(0, 3.6, Math.sin(T * .5) * .15, { ...HERO, up: 1 }, T); lens(.52, 1.32, 3.85, .7, .2); cat(-.95, 0, 3.9, .5, .85, T); person(-3.6, .6, .6, P.baker, T); person(3.2, .9, -.6, P.mio, T); for (let i = 0; i < 6; i++) paw(1 + i * .3, 5 - i * .2 + (i % 2) * .16, 1.9, 1, '#a97e62'); return; }
      C.props(T, propM);
      const inAct = act && act.c !== undefined; if (inAct) C.act(act.c, act.p, kk, T);
      if (!inAct) C.npcs.forEach(n => { if (focus && focus.L && focus !== n && Math.hypot(n.p[0] - focus.p[0], n.p[1] - focus.p[1]) < 1.2) return; person(n.p[0], n.p[1], focus === n ? n._ry : n.p[2], n.L, T); });
      if (mode == 'walk') {
        if (!D.fp) person(pl.x, pl.z, pl.ry, HERO, T, pl.v); if (goal && !goal.o) G.put('ring', goal.x, .03, goal.z, .22, .22, .2, '#8ff0cf', { rx: 1.5708, m: 5, ns: 1 });
        const rr = C.g < 3 ? 5 : 3.2; for (const s of C.spots) { const [x, y, z] = s.p, d = Math.hypot(x - pl.x, z - pl.z), f = cur.f[s.id]; if (f) { if (d < 2.6) G.label(x, y + .25, z, F(s.n), 'g'); } else { if (C.g < 5 || d < 4.5) { const b = .05 + .025 * Math.sin(T * 4 + x); for (const a of [0, .785]) G.put('box', x, y + .22, z + .05, b * 3.2, b * .6, b * .6, s.bonus ? '#d6a8ff' : '#ffffff', { ...glow, rz: a * 2 + T }); } if (d < rr) G.label(x, y + .42, z, F(s.bonus && !own(s.tool) ? '？' : s.n), 'y'); } }
        for (const n of C.npcs) { const lft = n.q.some((q, i) => q[2] && !cur.f[n.id + 'ABC'[i]]), d = Math.hypot(n.p[0] - pl.x, n.p[1] - pl.z); if (d < 7) G.label(n.p[0], (n.L.h || 1.35) * 1.02 + (n.L.hat ? .3 : .12), n.p[1], F(n.n), lft ? 'r' : 'g'); }
        if (target && T - hintAt < 9) { const p = posOf(target); G.put('cyl', p[0], 2.5, p[2], .22, 5, .22, '#8ff0cf', { m: 5, a: .35 + .15 * Math.sin(T * 5) }); }
      }
    }, W, H, Math.min(devicePixelRatio || 1, 2) * qual);
  }
  let last = 0, slow = 0, qual = 1, dead = 0;
  function loop(t) { requestAnimationFrame(loop); if (document.hidden || window.__stop) return; const dt = Math.min(.05, (t - last) / 1000 || .016), raw = t - last; last = t; if (raw > 34 && raw < 200) slow++; else if (slow > 0) slow -= .5; if (slow > 60 && qual > .55) { qual -= .2; slow = 0; }
    if (mode == 'home' && tab == 'case' && picQ.length) { const c = picQ.shift(); pics[c.id] = shot(c); picDone(); }
    frame(dt); if (ac && D.snd && mode != 'act' && T > bgT) { const f = BG[bgI++ % BG.length]; if (f) tone(f, 0, .28, .028, 'triangle'); bgT = T + .24; } }
  window.GDK = { frame, tapGo(o) { goal = { o, x: posOf(o)[0], z: posOf(o)[2] }; goalT = T; }, key, get s() { return { mode, C, cur, pl, near, D }; }, home, start: (c, q) => start(c, q), CASES, genCase, open, shot, set(k, v) { D[k] = v; } };
  if (!G.ok) { show('<h2>3Dを表示できません</h2><p>この端末またはブラウザが、3D表示（WebGL2）に対応していません。別のブラウザでお試しください。</p>'); }
  else { window.claude?.hot?.snapshot?.(() => ({ go: cur && D.cur ? 1 : 0 })); const boot = d => { home('case'); if (d && d.go && D.cur) $('#res')?.click(); requestAnimationFrame(loop); }; window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {}); }
}
