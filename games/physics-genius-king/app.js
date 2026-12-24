// ===== 画面・進行・保存 =====
{
  const $ = i => document.getElementById(i), body = $('body'), hud = $('hud'), nav = $('nav'), app = $('app');
  const act = document.createElement('div'); act.id = 'act'; $('panel').insertBefore(act, nav);
  const rb = s => s.replace(/\{([^|}]+)\|([^}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>'), plain = s => s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1');
  const GAMES = M.filter(m => !m.extra), mode = id => M.find(m => m.id === id), GR = ['すべて', '1年', '2年', '3年', '4年', '5年', '6年', '発展'];
  const IC = { back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', on: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/></svg>' };

  // --- セーブ ---
  const KEY = 'pgk3d'; let D = { st: {}, tr: {}, hit: {}, snd: true, tre: [] }; try { Object.assign(D, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } };
  const stars = id => Object.values(D.st[id] || {}).reduce((a, b) => a + b, 0), clears = id => Object.keys(D.st[id] || {}).length, total = () => GAMES.reduce((a, m) => a + stars(m.id), 0);
  const RANK = [[0, '見習い研究員'], [5, 'ジュニア研究員'], [20, '実験名人'], [60, '発明家'], [150, '天才発明家'], [400, '物理の王']];
  const rank = () => { const t = total(); let i = 0; while (RANK[i + 1] && t >= RANK[i + 1][0]) i++; return [RANK[i][1], RANK[i + 1]]; };

  // --- 音 ---
  let ac; const tone = (f, d = .15, type = 'triangle', v = .16, at = 0) => { if (!D.snd) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch (e) { } };
  const sfx = { tap: () => tone(620, .06), go: () => [392, 523].forEach((f, i) => tone(f, .12, 'square', .06, i * .08)), win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .28, 'triangle', .18, i * .1)), ng: () => [330, 262].forEach((f, i) => tone(f, .25, 'triangle', .14, i * .16)) };
  const string = f => { tone(f, 1.6, 'triangle', .22); tone(f * 2, 1, 'sine', .08); };

  // --- 状態 ---
  let scr = 'home', gr = 0, m = null, L = 1, P = null, v = null, S = null, t0 = 0, guess = -1, shown = true, fails = 0, orbit = { y: 0, p: 0, z: 1 }, thumbs = {};
  const setV = h => { app.style.setProperty('--vh', h); };
  const sndBtn = () => `<button class="rd" id="snd" aria-label="音">${D.snd ? IC.on : IC.off}</button>`;
  const bindSnd = () => { const b = $('snd'); if (b) b.onclick = () => { D.snd = !D.snd; b.innerHTML = D.snd ? IC.on : IC.off; save(); sfx.tap(); }; };

  function shell(s) {
    scr = s; m = s === 'play' ? m : null; S = null; setV('38%'); act.innerHTML = ''; nav.hidden = false; hud.innerHTML = `<div class="ttl"><h1>PHYSICS<br>GENIUS KING 3D</h1></div><div class="snd">${sndBtn()}</div>`; bindSnd();
    nav.innerHTML = [['home', 'ゲーム'], ['lab', '実験室'], ['book', '図鑑'], ['log', '記録']].map(([k, n]) => `<button data-s="${k}" ${k == s ? 'aria-current="page"' : ''}>${n}</button>`).join(''); nav.querySelectorAll('button').forEach(b => b.onclick = () => { sfx.tap(); ({ home, lab, book, log })[b.dataset.s](); }); body.scrollTop = 0; orbit = { y: 0, p: 0, z: 1 };
  }
  const card = g => `<button class="card" data-id="${g.id}">${thumbs[g.id] ? `<img alt="" src="${thumbs[g.id]}">` : `<span class="ph" data-ph="${g.id}"></span>`}<h3>${rb(g.jp)}</h3><small>${rb(g.f)}</small>${g.extra ? '' : `<span class="st">★${stars(g.id)}<small> / 60</small></span>`}</button>`;
  const bindCards = () => body.querySelectorAll('.card').forEach(b => b.onclick = () => { sfx.tap(); const g = mode(b.dataset.id); g.extra ? play(g, 1) : stage(g); });
  function home() {
    shell('home'); const [r, n] = rank();
    body.innerHTML = `<div class="rank"><h2>${r}</h2><span class="st">★${total()}</span>${n ? `<span class="sm">あと${n[0] - total()}こで「${n[1]}」</span>` : ''}</div><div class="chips" role="group" aria-label="学年">${GR.map((g, i) => `<button aria-pressed="${i == gr}" data-g="${i}">${g}</button>`).join('')}</div><div class="cards">${GAMES.filter(g => !gr || g.g.includes(gr)).map(card).join('')}</div>`;
    body.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { gr = +b.dataset.g; sfx.tap(); const x = body.querySelector('.chips').scrollLeft; home(); body.querySelector('.chips').scrollLeft = x; }); bindCards();
  }
  function lab() { shell('lab'); body.innerHTML = `<h2 style="margin-bottom:12px">自由に実験しよう</h2><div class="cards">${[mode('treasure'), mode('glab')].map(card).join('')}</div><p class="sm" style="margin-top:14px">自分の機械を自由に作るなら、下のボタンから。</p><button class="btn b" id="fr" style="width:100%">自由発明を始める</button>`; bindCards(); $('fr').onclick = () => { sfx.tap(); play(mode('inventor'), 'free'); }; }

  // --- 図鑑：20の物理 ---
  const LAW = [['{重力|じゅうりょく}', 'gravity', '地球が物を引っぱる力。月では地球の約6分の1。'], ['{摩擦力|まさつりょく}', 'friction', '物がこすれ合う時、動きをじゃまする力。靴がすべらないのも摩擦のおかげ。'], ['{慣性|かんせい}', 'friction', '動く物は動き続け、止まっている物は止まり続けようとする性質。'], ['{弾性|だんせい}', 'spring', '力を加えると形が変わり、はなすと元にもどろうとする性質。'], ['{磁力|じりょく}', 'magnet', '同じ極はしりぞけ合い、ちがう極は引き合う。'], ['電気', 'electric', '電気の通り道がひとつの輪（{回路|かいろ}）になると、電流が流れる。'], ['光の{反射|はんしゃ}', 'light', '入ってきた角度と同じ角度で、かがみからはね返る。'], ['音・{振動|しんどう}', 'sound', '物がふるえると音が出る。速くふるえるほど高い音。'], ['風の力', 'wind', '風は、空気の動き。ほや風車をおして、物を動かす。'], ['ゴムの力', 'spring', 'ゴムものばすとエネルギーをためる。長くのばすほど、車は遠くまで走る。'], ['{浮力|ふりょく}', 'float', 'おしのけた水の重さと同じ力で、水が物をおし上げる。'], ['{水圧|すいあつ}', 'float', '水の中では、深いほど強くおされる。{潜水艦|せんすいかん}がじょうぶなのはこのため。'], ['てこ', 'lever', '支点から遠い所をおすほど、小さな力で物を動かせる。'], ['{滑車|かっしゃ}', 'crane', '動く滑車を使うと力は小さくてすむ。そのぶん長く引く。'], ['{振|ふ}り{子|こ}', 'pendulum', '1往復の時間は、長さで決まる。重さでは変わらない。'], ['熱と温度', 'temp', '水は0℃でこおり、100℃でふっとうする。'], ['エネルギー', 'inventor', '形は変わっても、全体の量は変わらない。高さ、速さ、バネ、熱、電気…どれもエネルギー。'], ['{衝突|しょうとつ}', 'chain', 'ぶつかると、動く勢いが相手に伝わる。'], ['光の{屈折|くっせつ}', 'light', '光は、空気から水やガラスに入る時に折れ曲がる。水の中の物が浅く見えるのはこのため。', 3], ['空気{圧|あつ}', 'temp', '空気もまわりをおしている。とじこめておしちぢめると、強くおし返す。', 3]];
  function book() { shell('book'); const ok = l => clears(l[1]) >= (l[3] || 1), n = LAW.filter(ok).length; body.innerHTML = `<div class="rank"><h2>発見図鑑</h2><span class="st">${n} / 20</span></div>` + LAW.map(l => ok(l) ? `<div class="law"><h3>${rb(l[0])}</h3><p>${rb(l[2])}</p></div>` : `<div class="law no"><h3>？？？</h3><p>「${rb(mode(l[1]).jp)}」を${l[3] || 1}ステージクリアすると発見</p></div>`).join(''); }
  function log() {
    shell('log'); const T = GAMES.reduce((a, g) => a + (D.tr[g.id] || 0), 0), H = GAMES.reduce((a, g) => a + (D.hit[g.id] || 0), 0), pc = (h, t) => t ? Math.round(h / t * 100) + '%' : '−';
    body.innerHTML = `<h2>保護者の方へ：学習の記録</h2><p style="margin:6px 0 12px">予想正解率が上がっていれば、しくみを理解して使えているサインです。</p><div class="big3"><div><b>${GAMES.reduce((a, g) => a + clears(g.id), 0)}</b>クリアしたステージ</div><div><b>${T}</b>実験した回数</div><div><b>${pc(H, T)}</b>予想正解率</div></div><div class="rec"><span>単元</span><span>クリア</span><span>実験</span><span>予想正解率</span>${GAMES.map(g => `<span>${plain(g.f)}</span><span>${clears(g.id)}/20</span><span>${D.tr[g.id] || 0}回</span><span>${pc(D.hit[g.id] || 0, D.tr[g.id] || 0)}</span>`).join('')}</div><p class="sm">記録はこの端末のこのブラウザだけに保存され、ほかには送られません。</p><button class="btn w" id="rs">記録を消す</button>`;
    let c = 0; $('rs').onclick = e => { if (!c++) { e.target.textContent = 'もう一度おすと、全部消えます'; return; } D = { st: {}, tr: {}, hit: {}, snd: D.snd, tre: [] }; save(); log(); };
  }
  function stage(g) {
    shell('home'); m = g; load(g, 1); hud.innerHTML = `<div class="bar"><button class="rd" id="bk" aria-label="もどる">${IC.back}</button><h2>${g.en}</h2>${sndBtn()}</div>`; bindSnd(); $('bk').onclick = () => { sfx.tap(); home(); }; scr = 'stage';
    const st = D.st[g.id] || {}, mx = Math.max(0, ...Object.keys(st).map(Number)), op = Math.min(20, mx + 3);
    body.innerHTML = `<h2>${rb(g.jp)}</h2><p style="margin:4px 0 0;font-weight:700">学ぶこと：${rb(g.f)}</p><div class="lv">${Array.from({ length: 20 }, (_, i) => `<button data-l="${i + 1}" ${i + 1 > op ? 'disabled aria-label="まだ遊べません"' : ''}>${i + 1}<small>${'★'.repeat(st[i + 1] || 0)}</small></button>`).join('')}</div><button class="btn b" id="rnd" style="width:100%">${g.build ? '自由発明' : 'ランダムミッション'}</button>`;
    body.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { sfx.tap(); play(g, +b.dataset.l); }); $('rnd').onclick = () => { sfx.tap(); play(g, g.build ? 'free' : 'random'); };
  }

  // --- プレイ ---
  function load(g, l) {
    m = g; L = l; const seed = l === 'random' ? Date.now() % 1e9 : M.indexOf(g) * 1000 + (+l || 1); P = l === 'free' ? { sx: -4.5, sy: 6, bx: 4.5, by: 0, ob: [], sol: { ps: [] }, par: 99 } : g.gen(l === 'random' ? 8 + seed % 13 : l, rng(seed), +l || 0);
    v = g.build ? { ps: [], sel: -1 } : {}; if (!g.build) g.ctl(P).forEach(c => v[c.k] = c.d); S = null; fails = 0; orbit = { y: 0, p: 0, z: 1 };
  }
  function play(g, l) { scr = 'play'; load(g, l); nav.hidden = true; setV('43%'); hud.innerHTML = `<div class="bar"><button class="rd" id="bk" aria-label="もどる">${IC.back}</button><h2>${typeof l == 'number' && !g.extra ? 'ステージ' + l : l === 'random' ? 'ランダム' : l === 'free' ? '自由発明' : plain(g.jp)}</h2>${sndBtn()}</div>`; bindSnd(); $('bk').onclick = () => { sfx.tap(); g.extra || l === 'free' ? lab() : stage(g); }; panel(); }
  const fmt = (c, x) => (c.step < 1 ? x.toFixed(c.step < .1 ? 2 : 1) : x) + '<small> ' + c.u + '</small>';
  function panel() {
    S = null; shown = true; body.scrollTop = 0; const cs = m.ctl(P); if (m.build) return buildPanel();
    body.innerHTML = `<p class="ms">${rb(m.say(P))}</p>` + (m.listen ? `<div class="row" style="margin-bottom:12px"><button class="btn w" id="ls">お手本を聞く</button><button class="btn w" id="my">今の音を聞く</button></div>` : '') + cs.map(c => c.opts ? `<div class="ct"><div class="l"><span>${rb(c.l)}</span></div><div class="op" data-k="${c.k}">${c.opts.map((o, i) => `<button data-i="${i}" aria-pressed="${v[c.k] == i}">${o}</button>`).join('')}</div></div>` : `<div class="ct"><div class="l"><label for="c_${c.k}">${rb(c.l)}</label><output id="o_${c.k}">${fmt(c, v[c.k])}</output></div><div class="sl"><button data-d="-1" data-k="${c.k}" aria-label="へらす">−</button><input type="range" id="c_${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v[c.k]}"><button data-d="1" data-k="${c.k}" aria-label="ふやす">＋</button></div></div>`).join('') + hintBtn() + (m.id == 'treasure' ? treTable() : '');
    const set = (c, x) => { v[c.k] = clamp(rd(x, c.step), c.min, c.max); $('c_' + c.k).value = v[c.k]; $('o_' + c.k).innerHTML = fmt(c, v[c.k]); };
    cs.forEach(c => { if (c.opts) body.querySelectorAll(`.op[data-k=${c.k}] button`).forEach(b => b.onclick = () => { v[c.k] = +b.dataset.i; sfx.tap(); b.parentNode.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); }); else { $('c_' + c.k).oninput = e => set(c, +e.target.value); body.querySelectorAll(`.sl button[data-k=${c.k}]`).forEach(b => b.onclick = () => { sfx.tap(); set(c, v[c.k] + c.step * b.dataset.d); }); } });
    if (m.listen) { $('ls').onclick = () => string(P.f); $('my').onclick = () => string(m.fr(v)); } bindHint(() => { const k = cs.find(c => Math.abs(v[c.k] - P.sol[c.k]) > 1e-6); if (k) v[k.k] = P.sol[k.k]; }); ask();
  }
  const hintBtn = () => fails >= 2 && Object.keys(P.sol).length && L !== 'free' ? `<button class="btn w" id="hn" style="width:100%">ヒント：${m.build ? 'お手本の部品を1つおく' : '1つだけお手本に合わせる'}</button>` : '';
  const bindHint = f => { const h = $('hn'); if (h) h.onclick = () => { sfx.tap(); f(); panel(); }; };
  function ask() { act.innerHTML = m.free ? `<button class="btn" data-o="0" style="width:100%">落とす！</button>` : `<p>どうなる？ 予想をおして実験スタート</p><div class="row">${m.outs.map((o, i) => `<button class="btn" data-o="${i}" style="font-size:15px;padding:6px 8px">${o.replace(/^(岩が|高さが|お手本より|明るすぎて|天じょうに|ちょうどよく|ぴったり|時間内に|おそい・|暗い・|手前で|手前に|とちゅうで)/, "$1<wbr>")}</button>`).join('')}</div>`; act.querySelectorAll('[data-o]').forEach(b => b.onclick = () => go(+b.dataset.o)); }
  function go(i) { guess = i; if (m.build) v.sel = -1; S = m.run(v, P); t0 = performance.now(); shown = false; sfx.go(); if (m.id == 'sound') setTimeout(() => S && m.id == 'sound' && string(S.f), 160); act.innerHTML = '<p style="margin:0;text-align:center;padding:12px">実験中…</p>'; body.querySelectorAll('button,input').forEach(e => e.disabled = true); }
  function result() {
    shown = true; const R = S, win = m.free || (R.win ?? R.o === m.win), hit = guess === R.o, star = win && R.star; let n = 0;
    if (!m.extra) { D.tr[m.id] = (D.tr[m.id] || 0) + 1; if (hit) D.hit[m.id] = (D.hit[m.id] || 0) + 1; }
    if (win) { n = 1 + hit + !!star; if (typeof L == 'number' && !m.extra) { const s = D.st[m.id] = D.st[m.id] || {}; s[L] = Math.max(s[L] || 0, n); } } else fails++;
    if (m.id == 'treasure' && win && !D.tre.some(q => q[0] == R.nm)) { D.tre.push([R.nm, ...R.rec]); D.tre = D.tre.slice(-8); }
    save(); win ? sfx.win() : sfx.ng(); const gm = {}; R.bars.forEach(b => { gm[b[2]] = Math.max(gm[b[2]] || 0, Math.abs(b[1])); });
    body.innerHTML = `<div class="res"><h2>${m.free ? '結果' : m.outs[R.o]}</h2>${m.free ? '' : win ? `<span class="big" aria-label="星${n}こ">${'★'.repeat(n)}<i>${'☆'.repeat(3 - n)}</i></span>` : ''}</div>` + (m.free ? '' : `<ul class="ck"><li class="${win ? 'ok' : ''}">${win ? 'ミッションクリア' : 'ミッションはまだ。失敗は発見のもと！'}</li><li class="${hit ? 'ok' : ''}">${hit ? '予想が当たった' : `予想は「${m.outs[guess]}」だった`}</li>${win && P.par !== 99 ? `<li class="${star ? 'ok' : ''}">${m.goal}</li>` : ''}</ul>`) + `<div class="bars">${R.bars.filter(b => b[1] !== 99).map(b => `<div><span>${b[0]}</span><b>${b[1] >= 1000 ? Math.round(b[1]).toLocaleString() : b[2] == '秒' ? b[1].toFixed(2) : f1(b[1])}${b[2] && ' ' + b[2]}</b><i style="width:${Math.max(1, Math.abs(b[1]) / (gm[b[2]] || 1) * 100)}%"></i></div>`).join('')}</div><p class="why">${rb(R.why)}</p>` + (m.id == 'treasure' ? treTable() : ''); body.scrollTop = 0;
    const nx = win && typeof L == 'number' && !m.extra && L < 20, rn = win && L === 'random'; act.innerHTML = `<div class="row"><button class="btn w" id="rp">見直す</button><button class="btn ${nx || rn ? 'w' : ''}" id="ag">${win ? 'ちがう<wbr>方法で' : '変えて<wbr>もう一度'}</button>${nx || rn ? `<button class="btn" id="nx">次へ</button>` : ''}</div>`;
    $('ag').onclick = () => { sfx.tap(); panel(); }; $('rp').onclick = () => { sfx.go(); t0 = performance.now(); if (m.id == 'sound') string(S.f); }; if ($('nx')) $('nx').onclick = () => { sfx.tap(); play(m, rn ? 'random' : L + 1); };
  }
  const treTable = () => !D.tre.length ? '' : `<h3 style="margin:14px 0 8px">成功した作戦くらべ</h3>` + D.tre.map(q => { const mx = i => Math.max(...D.tre.map(z => z[i])); return `<div class="bars"><strong>${q[0]}</strong>${[['力', 1, 'kgf'], ['時間', 3, '秒'], ['エネルギー', 4, 'J']].map(([n, i, u]) => `<div><span>${n}</span><b>${Math.round(q[i]).toLocaleString()} ${u}</b><i style="width:${q[i] / mx(i) * 100}%"></i></div>`).join('')}</div>`; }).join('');
  // --- 発明モード ---
  function buildPanel() {
    const s = v.sel >= 0 ? v.ps[v.sel] : null, need = new Set(P.sol.ps.map(p => p.k)), T = total(); body.innerHTML = `<p class="ms">${m.say(P)}<br><span class="sm">部品をえらぶ → 3D画面でドラッグして動かす</span></p><div class="tray">${Object.entries(PARTS).map(([k, p]) => { const ok = T >= p[1] || need.has(k); return `<button data-p="${k}" ${ok ? '' : 'disabled'}>${p[0]}${ok ? '' : `<br><small>★${p[1]}で開放</small>`}</button>`; }).join('')}</div>` + (s ? `<div class="ct"><div class="l"><span>${PARTS[s.k][0]}の向き</span><output>${s.a}°</output></div><div class="row" style="margin:6px 0"><button class="btn b" id="rl">↺ 左へ</button><button class="btn b" id="rr">↻ 右へ</button><button class="btn w" id="dl">けす</button></div></div>` : '') + hintBtn() + (v.ps.length ? `<button class="btn w" id="cl" style="width:100%;margin-top:10px">全部かたづける</button>` : '');
    body.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (v.ps.length >= 14) return; sfx.tap(); const k = b.dataset.p; v.ps.push({ k, x: (v.ps.length % 5 - 2) * .6, y: k == 'domino' ? .5 : 2.5, a: 0 }); v.sel = v.ps.length - 1; keep(); });
    const tr = d => { sfx.tap(); s.a = ((s.a + d + 540) % 360) - 180; keep(); }; if (s) { $('rl').onclick = () => tr(5); $('rr').onclick = () => tr(-5); $('dl').onclick = () => { v.ps.splice(v.sel, 1); v.sel = -1; keep(); }; } if ($('cl')) $('cl').onclick = () => { v.ps = []; v.sel = -1; keep(); };
    bindHint(() => { const q = P.sol.ps.find(p => !v.ps.some(z => z.k == p.k && Math.hypot(z.x - p.x, z.y - p.y) < .05 && z.a == p.a)); if (q) { v.ps.push({ ...q }); v.sel = -1; } }); ask();
  }
  const keep = () => { const x = body.querySelector('.tray')?.scrollLeft || 0; buildPanel(); const t = body.querySelector('.tray'); if (t) t.scrollLeft = x; };

  // --- 画面操作：回転・拡大・部品の移動 ---
  const cv = G.cv, pts = new Map(); let drag = null, pd = 0;
  const wpos = e => { const r = cv.getBoundingClientRect(); return G.pick((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (scr == 'play' && m.build && !S && pts.size == 1) { const [x, y] = wpos(e); let b = -1, bd = 1.1; v.ps.forEach((p, i) => { const a = p.a * PI / 180, dx = x - p.x, dy = y - p.y, u = Math.cos(a) * dx + Math.sin(a) * dy, w = -Math.sin(a) * dx + Math.cos(a) * dy, hl = { plank: 1.2, seesaw: 1.4 }[p.k] || .2, d = Math.hypot(Math.max(0, Math.abs(u) - hl), w) - (i == v.sel ? .2 : 0); if (d < bd) { bd = d; b = i; } }); if (b >= 0) { v.sel = b; drag = [v.ps[b].x - x, v.ps[b].y - y]; keep(); } } });
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); if (drag && !S) { const [x, y] = wpos(e), q = v.ps[v.sel]; if (q) { q.x = rd(clamp(x + drag[0], -6, 6), .1); q.y = rd(clamp(y + drag[1], .1, 7), .1); if (q.k == 'domino' && q.y < .9 && !q.a) q.y = .5; } return; } if (pts.size == 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pd) orbit.z = clamp(orbit.z * pd / d, .5, 1.5); pd = d; return; } orbit.y -= dx * .007; orbit.p = clamp(orbit.p + dy * .005, -.5, .9); });
  const up = e => { pts.delete(e.pointerId); pd = 0; drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); orbit.z = clamp(orbit.z * (1 + e.deltaY * .001), .5, 1.5); }, { passive: false });

  // --- 描画ループ ---
  const cam = c => ({ ...c, top: scr == 'play' || scr == 'stage' ? 66 : 50, yaw: c.yaw + orbit.y, pitch: clamp(c.pitch + orbit.p, .02, 1.45), zoom: orbit.z });
  const scene = (g, p, vv, t, s) => () => { typeof g.env == 'string' ? env[g.env]() : g.env(p); g.draw(p, vv, t, s); };
  const queue = M.slice(); let gen = 0;
  function thumb() { const g = queue.shift(); if (!g) return; const p = g.gen(4, rng(M.indexOf(g) * 1000 + 4), 4), vv = g.build ? { ps: p.sol.ps, sel: -1 } : {}; if (!g.build) g.ctl(p).forEach(c => vv[c.k] = p.sol[c.k] ?? c.d); const c = g.cam; G.render({ ...c, zoom: .82 }, NOW, scene(g, p, vv, -1, null), 330, 220, 1, true); thumbs[g.id] = G.cv.toDataURL('image/jpeg', .82); const h = body.querySelector(`[data-ph=${g.id}]`); if (h) { const i = new Image(); i.alt = ''; i.src = thumbs[g.id]; h.replaceWith(i); } }
  function drawNow(now) {
    NOW = now / 1000; const w = $('view').clientWidth, h = $('view').clientHeight; if (!w || !h) return; if (queue.length && (++gen % 3 == 0)) thumb(); const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (m && P) { const t = S ? (now - t0) / 1000 : -1; if (S && !shown && t > S.d + .35) result(); G.render(cam({ ...m.cam, ...P.cam }), NOW, scene(m, P, v, S ? Math.min(t, S.d + 3) : -1, S), w, h, dpr); }
    else G.render(cam({ ...HOME.cam, yaw: HOME.cam.yaw + Math.sin(NOW * .15) * .3 }), NOW, HOME.draw, w, h, dpr);
  }
  let stop = false; const loop = n => { if (!stop) { drawNow(n); requestAnimationFrame(loop); } };
  window.PGK = { M, drawNow, play, go, home, lab, book, log, stage, mode, D, result, setInv: x => { INV = x; }, st: () => ({ m, P, v, S, L }), setT: x => { t0 = performance.now() - x * 1000; }, stop: () => { stop = true; } };
  home(); if (!G.ok) { body.innerHTML = '<h2>3Dを表示できません</h2><p>このブラウザは3D表示（WebGL2）に対応していません。別のブラウザか、新しい端末でためしてください。</p>'; } else requestAnimationFrame(loop);
  // 更新されても、遊んでいたステージにもどる
  window.claude?.hot?.snapshot?.(() => scr == 'play' ? { id: m.id, L, v } : {}); const back = d => { if (d && d.id && mode(d.id)) { play(mode(d.id), d.L); if (d.L !== 'random') { v = d.v; panel(); } } }; window.claude?.hot?.ready ? window.claude.hot.ready(back) : back(window.claude?.hot?.data);
}
