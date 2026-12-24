// GENIUS WORLD KING 3D ／ SURVIVAL KING 本体
'use strict';
{
const $ = i => document.getElementById(i), PI = Math.PI;
let E, W, Mo, S = null, terr = [], busy = 0, cine = null, T0 = 0, mv = [0, 0], face = 0, walk = 0, target = null, quality = 0, slow = 0;
const KEY = 'gwk-survival-v1', META = 'gwk-meta-v1';
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const meta = Object.assign({ grade: 3, ruby: null, snd: true, rest: 15, hist: [], cross: [], clears: 0 }, load(META) || {});
const saveMeta = () => store(META, meta), save = () => { if (S && !S.over) store(KEY, S); };
const wait = ms => new Promise(r => setTimeout(r, fast ? 0 : ms)); let fast = false;
const G = () => S.grade, dir = w => w ? '西' : '東', edir = w => w ? 'west' : 'east';

// ───── 音
let AC, noise; const Sfx = {
  on() { if (!meta.snd) return; if (AC) { AC.resume(); return; } try { AC = new AudioContext(); const b = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 3; } const s = AC.createBufferSource(); s.buffer = b; s.loop = true; noise = AC.createGain(); noise.gain.value = .04; s.connect(noise).connect(AC.destination); s.start(); } catch { AC = null; } },
  t(f, d = .12, v = .1, type = 'triangle', at = 0, to) { if (!AC || !meta.snd) return; const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g).connect(AC.destination); o.start(n); o.stop(n + d); },
  get() { this.t(660, .1); this.t(990, .16, .1, 'triangle', .07); }, chop() { this.t(170, .12, .22, 'square', 0, 70); }, tap() { this.t(520, .05, .06); },
  bad() { this.t(240, .3, .12, 'sawtooth', 0, 110); }, win() { [523, 659, 784, 1047].forEach((f, i) => this.t(f, .28, .1, 'triangle', i * .1)); }, splash() { this.t(500, .35, .12, 'sine', 0, 90); }
};

// ───── 能力の記録
const catOf = a => CATS.findIndex(c => c[2].includes(a));
function ab(a, text, n = 1) { S.ab[a] = (S.ab[a] || 0) + n; if (text) S.log.push([S.day, a, text]); if (S.log.length > 160) S.log.shift(); }
function bar(k, d) { S[k] = clamp(S[k] + d, 0, 100); }
function toast(s, ms = 2300) { const p = document.createElement('p'); p.innerHTML = T(s); $('toast').append(p); while ($('toast').children.length > 3) $('toast').firstChild.remove(); setTimeout(() => p.remove(), ms); }

// ───── 会話・画面
const WHO = { ミナ: '#d9476a', タク: '#0f7f8a', きみ: '#b37a00', オウム: '#d8402b', ラジオ: '#43566b', '': '' };
function panel(html, big) { busy++; const d = $('dlg'); d.className = big ? 'big' : ''; d.innerHTML = `<div class="pan" role="dialog" aria-modal="true">${html}</div>`; d.hidden = false; mv = [0, 0]; $('stick').hidden = true; return d.firstChild; }
function close() { busy = Math.max(0, busy - 1); $('dlg').hidden = true; $('dlg').innerHTML = ''; hud(); }
function say(who, text, ch = ['つぎへ'], big) {
  return new Promise(r => { const p = panel((who ? `<span class="who" style="--c:${WHO[who]}">${T(who)}</span>` : '') + `<p>${T(text)}</p><div class="ch">${ch.map((c, i) => `<button data-i="${i}">${T(c)}</button>`).join('')}</div>`, big);
    p.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { Sfx.tap(); close(); r(+b.dataset.i); }); p.scrollTop = 0; });
}
const dots = (n, per) => { let o = '', k = n; while (k > 0) { o += `<span>${'<i></i>'.repeat(Math.min(per, k))}</span>`; k -= per; } return `<div class="dots">${o}</div>`; };
// 数を打ちこむ問題。まちがえると図のヒントが出て、何度でも直せる
function calc(q) {
  return new Promise(r => {
    let v = '', miss = 0; const p = panel(`<h2>${T('夜の作戦会議')}</h2><p>${T(q.t)}</p><div id="chint"></div><div class="num" id="num" aria-live="polite"></div><div class="pad">${[7, 8, 9, 'けす', 4, 5, 6, '.', 1, 2, 3, 0].map(k => `<button data-k="${k}">${k}</button>`).join('')}<button data-k="skip" style="grid-column:span 2;font-size:15px">${T('仲間に聞く')}</button><button class="ok" data-k="ok">${T('決める')}</button></div>`, true);
    p.querySelector('.pad').onclick = e => {
      const k = e.target.closest('button')?.dataset.k; if (!k) return; Sfx.tap();
      if (k === 'けす') v = v.slice(0, -1); else if (k === 'skip') { close(); r({ ok: false, miss, skip: true }); return; }
      else if (k === 'ok') { if (v === '') return; if (Math.abs(+v - q.a) < .001) { Sfx.win(); close(); r({ ok: true, miss }); return; } miss++; v = ''; Sfx.bad(); $('chint').innerHTML = (q.pic || '') + `<p class="s">${T(q.h)}</p>`; }
      else if (v.length < 6 && !(k === '.' && v.includes('.'))) v += k; $('num').textContent = v;
    };
  });
}

// ───── 地面・海
const sea = () => { const h = S ? S.hr : 9, t = -.28 * Math.cos(PI * (h - 12) / 6); if (h > 19) { const n = Math.sin(clamp((h - 19) / 11, 0, 1) * PI); return mix(.28, 0, clamp((h - 19) / 4, 0, 1)) + n * (S.stormNow ? 1.75 : .92); } return t; };
function ground(x, z) { let y = W.h(x, z); const b = S?.bridge; if (b && Math.abs(z - b.z) < .85) { const c = W.cx(b.z), l = W.hw + 1.7; if (Math.abs(x - c) < l) { const u = (x - c + l) / (2 * l); y = Math.max(y, mix(W.h(c - l, b.z), W.h(c + l, b.z), u) + .12); } } return y; }
const okAt = (x, z) => sea() - ground(x, z) <= .3 && Math.hypot(x / 44, z / 34) < 1.12;
const dist = (a, b = [S.x, S.z]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const side = () => W.side(S.x, S.z);

// ───── 新しい島
function fresh(seed, grade) {
  return { v: 1, seed, grade, day: 1, hr: 7, x: 0, z: 0, life: 50, res: 50, team: 50, inv: { wood: 0, stone: 0, vine: 0, leaf: 0, shell: 0, cloth: 0, food: 3, water: 0, dirty: 0 }, it: {}, camp: null, bridge: null, raft: null, left: null, sig: [], job: {}, disc: {}, ev: [], q: { heard: {} }, hint: {}, ab: {}, log: [], cross: null, radio: false, code: '', read: {}, trade: 0, play: 0, crossed: {}, solved: {} };
}
function boot(st) {
  S = st; terr.forEach(m => E.free(m)); W = new World(S.seed); terr = W.terrain(E); E.heights((x, z) => W.h(x, z));
  if (!S.left) { S.left = W.nodes.map(n => n.left);[S.x, S.z] = W.start; const R = rng(S.seed + 3); S.code = Array.from({ length: S.grade < 3 ? 3 : S.grade < 5 ? 4 : 5 }, () => 1 + (R() * 9 | 0)).join(''); }
  W.nodes.forEach((n, i) => n.i = i); rubyOn = meta.ruby ?? S.grade <= 4; rcache.clear(); npcHome(); mapCv = null; labels(); hud();
}
const npc = { ミナ: { x: 0, z: 0, f: 0 }, タク: { x: 0, z: 0, f: 0 } };
function npcHome() { const c = S.camp || { x: W.start[0], z: W.start[1] - 2 }; const d = S.day === 4 && !S.q.done ? 3.6 : 2.3; for (const [k, s, o] of [['ミナ', -1, 1.4], ['タク', 1, 1.6]]) { let p = null; for (let i = 0; i < 16 && !p; i++) { const a = PI / 2 - s * .9 + s * i * .4, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d * .8 + o * .2; if (W.h(x, z) > .5 && Math.hypot(x - W.parrot[0], z - W.parrot[1]) > 3 && (s < 0 || Math.hypot(x - npc.ミナ.x, z - npc.ミナ.z) > 2.6)) p = [x, z]; } npc[k].x = p ? p[0] : c.x + s; npc[k].z = p ? p[1] : c.z + 1; npc[k].f = 0; } }

// ───── 目標
const drink = () => S.inv.water + S.inv.dirty;
const goals = () => ({
  1: [['飲み水を3こ', drink() >= 3 || S.solved.w], ['安全な場所にキャンプ', !!S.camp]],
  2: [['食べ物を6こ', S.inv.food >= 6 || S.solved.f], ['火をおこす道具を発明', !!S.it.fire]],
  3: [['川の東へわたる', !!S.cross], ['小屋の箱を開ける', S.radio]],
  4: [['二人のけんかを解決', !!S.q.done]],
  5: [['しょうこを2つ集める', S.ev.length >= 2], ['あらしが来るか話し合う', !!S.belief]],
  6: [['キャンプを強くする', S.camp?.lv >= 2], ['食べ物と水を3こずつ', S.inv.food >= 3 && drink() >= 3]]
}[S.day] || [['船への合図を作る', S.sig.length > 0], ['船に気づいてもらう', !!S.over]]);
const HINTS = {
  1: () => ['まわりを歩いてみよう。森の中に水場が2つあるよ。', '丘の岩から出る水は、とうめい。近くの池は、にごっている。キャンプは「つくる」の「たてる」から。', `夜は海の水が高くなるよ。しめった砂より高くて、水場に近い所をさがそう。木3本と葉2まいがいるよ。`],
  2: () => ['食べ物は、すなはまのヤシの木にあるよ。', '「つくる」の「ひらめき工作」で、材料のとくちょうを読んでみよう。火花が出るものと、もえるもの。', '石と木を組み合わせると、たき火ができる。つりざおは木とつるだよ。'],
  3: () => ['わたり方は一つじゃない。橋、いかだ、浅い所をさがす。どれがいい？', '川の岸に立つと、橋やいかだが作れるよ。北のほうには浅い所があるみたい。', '浅い所は、しおが引く9時から15時に歩いてわたれる。箱の番号は、西のすなはまのびんの手紙に書いてある。'],
  4: () => ['決める前に、二人の話を聞いてみよう。', '「大きいいかだがほしい」「木をのこしたい」。どうしてそう思うのかな？', '二人とも心配なことがある。両方の気持ちを伝えて、三人で考えてみよう。'],
  5: () => ['生き物、空、ラジオ、オウム。いろいろな所にしょうこがあるよ。', '丘の高い所で空を見よう。アリの巣も、いつもとちがうよ。', '「だれが、どうやって知ったのか」を考えると、たよりになるしょうこがわかるよ。'],
  6: () => [`あらしは${dir(W.stormW)}から来る。${dir(W.stormW)}がわに丘や高い土地があると、風がよわまるよ。`, 'キャンプは木2本とつる1本で強くなる。海の近くは波が心配。', '高すぎる丘は風が強い。中くらいの高さの所へ、うつすこともできるよ。'],
  7: () => ['船の人から見えるものは何だろう？ けむり、字、はた、ラジオ。', 'けむりとはたは、高い所だとよく見える。SOSの石文字は、広いすなはまがいい。', '一つより、いくつか組み合わせると気づいてもらいやすいよ。']
};
const wdist = p => Math.round(dist(p, [S.x, S.z]) * 1.5);

// ───── 時間
async function spend(min) { S.hr += min / 60; if (S.hr >= 19) { await wait(500); if (!busy) night(); } }
const clockStr = () => { const h = Math.floor(S.hr % 24), m = Math.floor(S.hr % 1 * 6) * 10; return `${h}:${String(m).padStart(2, '0')}`; };

// ───── 今できること
const NAME = { coco: 'ヤシの木', tree: '木', rock: '岩', vine: 'つる', leaf: '大きな葉', banana: 'バナナ', drift: '流れてきた木', shell: '貝', cloth: 'ぬの', bottle: 'びんの手紙' };
const VERB = { coco: ['実をとる', 20], tree: ['木を切る', 20], rock: ['石をとる', 20], vine: ['つるをとる', 15], leaf: ['葉をとる', 15], banana: ['バナナをとる', 15], drift: ['木をひろう', 5], shell: ['貝をひろう', 5], cloth: ['ぬのをひろう', 5], bottle: ['手紙を読む', 5] };
function find() {
  let b = null, bd = 9; const c = (p, r, l, f, sub, y = 1.6) => { const d = dist(p); if (d < r && d - (r > 2.6 ? .8 : 0) < bd) { bd = d; b = { p: [p[0], ground(...p) + y, p[1]], l, f, sub }; } };
  for (const n of W.nodes) if (S.left[n.i] > 0) c([n.x, n.z], 1.9, VERB[n.t][0], () => take(n), n.max > 1 ? `あと${S.left[n.i]}回` : '', n.t === 'tree' || n.t === 'coco' ? 4.4 : 2.3);
  for (const k in npc) c([npc[k].x, npc[k].z], 2.61, `${k}と話す`, () => talk(k), '', 2.1);
  c(W.spring, 3.3, '水をくむ', () => fill('water'), `${drink()}/${cap()}`); c(W.pond, 3.4, '池の水をくむ', () => fill('dirty'), `${drink()}/${cap()}`);
  if (!S.radio) c(W.hut, 2.9, '箱を調べる', box, '', 3.4); c(W.parrot, 2.1, 'オウムと話す', parrot, '', 2.6);
  if (S.day >= 5 && S.day < 7 && !S.ev.includes('ant')) c(W.ants, 2, 'アリを見る', ants, '', 1.4);
  if (S.day >= 5 && S.day < 7 && !S.ev.includes('sky') && ground(S.x, S.z) > 4.6) c([S.x, S.z], 9, '空を見る', sky, '', 2.6);
  if (S.camp) c([S.camp.x, S.camp.z], 2.3, 'ねる', askSleep, '夜の会議へ', 3);
  if (S.raft) { const p = raftPos(); c(p, 3.4, 'いかだに乗る', ride, '20分'); }
  const cd = Math.abs(S.x - W.cx(S.z)); if (!b && cd > W.hw - .5 && cd < W.hw + 2.8 && !S.bridge && Math.abs(S.z) < 26) b = { p: [S.x, ground(S.x, S.z) + 2.4, S.z], l: 'わたる方法を考える', f: river };
  if (!b && S.it.rod && sea() - ground(S.x, S.z) > -.55) b = { p: [S.x, ground(S.x, S.z) + 2.4, S.z], l: '魚をつる', f: fish, sub: '40分' };
  return b;
}
const cap = () => S.it.jar ? 9 : 3;
function pop(k, n) { S.inv[k] += n; hud(k); }
let anim = 0;
function take(n) {
  if (n.t === 'bottle') return letter(n);
  let [, min] = VERB[n.t], k = { coco: 'food', tree: 'wood', rock: 'stone', drift: 'wood', banana: 'food' }[n.t] || n.t, q = { coco: 1, tree: S.it.axe ? 2 : 1, vine: 1, leaf: 1 }[n.t] || 1;
  if (k === 'food' && S.it.basket) q++; S.left[n.i]--; anim = .4; n.shake = 1; pop(k, q); ['tree', 'rock', 'coco'].includes(n.t) ? (Sfx.chop(), setTimeout(() => Sfx.get(), 130)) : Sfx.get();
  toast(`${MAT[k][0]}を${q}こ手に入れた`, 1300); ab('観察力', '', .25);
  if (n.t === 'tree' && !S.left[n.i]) { S.cut = (S.cut || 0) + 1; if (!S.solved.stump) { S.solved.stump = 1; say('ミナ', 'この木は全部切ってしまったね。1回分残しておくと、また毎日そだつみたいだよ。'); } }
  save(); spend(min);
}
async function fill(k) {
  const n = cap() - drink(); if (n <= 0) { toast('いれものがいっぱい。もっと運べる道具があるといいな'); return; }
  pop(k, n); Sfx.splash(); if (S.day === 1 && drink() >= 3) S.solved.w = 1;
  if (k === 'dirty' && !S.solved.dirty) { S.solved.dirty = 1; await say('ミナ', S.it.fire ? 'にごっているけれど、たき火でわかせば飲めるね。' : 'この水、にごっているね。目に見えない小さな生き物がいるかも。火でわかせると安心なんだけど。'); ab('科学的思考力', '池の水がそのまま飲めるかを考えた'); }
  if (k === 'water' && !S.solved.spring) { S.solved.spring = 1; await say('きみ', '岩の間から、とうめいで冷たい水が出ている。これならそのまま飲めそうだ。'); ab('観察力', '丘のわき水を見つけた', 2); }
  save(); spend(10);
}
async function letter(n) {
  const w = W.nodes.filter(a => a.t === 'bottle'), east = W.side(n.x, n.z) === 'e', k = east ? 'C' : w.filter(a => W.side(a.x, a.z) === 'w').indexOf(n) ? 'B' : 'A'; S.left[n.i]--; S.read[k] = 1; Sfx.get();
  const L = { A: `「川の東に、わたしの小屋がある。箱のかぎの番号は<br><b style="font-size:30px;letter-spacing:.2em">${S.code}</b><br>忘れないように。」`, B: '「川の北のほうに、浅い所がある。昼は、しおが引いて水が低くなる。朝早くと夕方は、深くてわたれない。」', C: '「この島で夏を一回すごした。あらしは一度も来なかった。とても安全な島だ。（50年前の日記）」' };
  await say('', L[k] + (k === 'A' ? '<br>読んだとたん、ぬれた紙の字が消えてしまった！' : ''), ['おぼえた'], true); ab('国語力', { A: 'びんの手紙から、箱の番号を読みとった', B: 'びんの手紙から、川の浅い所と時間を読みとった', C: '50年前の日記を読んだ' }[k], 2); save(); spend(5);
}
async function box() {
  see('hut'); const r = await new Promise(r => { let v = ''; const n = S.code.length, p = panel(`<h2>${T('番号のかぎ')}</h2><p>${T(`数字が${n}つ。どこかで見なかった？`)}</p><div class="num" id="num"></div><div class="pad">${[7, 8, 9, 'けす', 4, 5, 6, 'メモ', 1, 2, 3, 'やめる'].map(k => `<button data-k="${k}" ${k.length > 1 ? 'style="font-size:14px"' : ''}>${k}</button>`).join('')}</div>`, true);
    p.querySelector('.pad').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; Sfx.tap(); if (k === 'やめる' || k === 'メモ') { close(); r(k); return; } v = k === 'けす' ? v.slice(0, -1) : v + k; $('num').textContent = v; if (v.length === n) { if (v === S.code) { close(); r('ok'); } else { Sfx.bad(); v = ''; setTimeout(() => $('num') && ($('num').textContent = ''), 300); } } }; });
  if (r === 'メモ') { if (S.read.A) { S.memo = 1; await say('ミナ', `手紙のこと？ わたし、メモしておいたよ。${S.code}だって。`); ab('協調性', '仲間のメモにたすけてもらった'); } else await say('ミナ', 'まだ番号は見つけていないね。西のすなはまに、びんが流れついていたよ。'); return; }
  if (r !== 'ok') return; Sfx.win(); S.radio = true; bar('res', 6); if (!S.memo) ab('記憶力', `${S.code.length}けたの番号をおぼえて箱を開けた`, 3);
  await say('', '箱の中に、小さなラジオが入っていた！ 遠くの声が聞けて、話すこともできる。'); save(); hud();
}
async function parrot() {
  see('parrot'); if (S.day >= 5 && !S.ev.includes('parrot')) { await say('オウム', 'アラシハ コナイ！ アラシハ コナイ！'); await say('きみ', '元気よく言っているけれど、だれかのまねかもしれない。'); S.ev.push('parrot'); save(); hud(); return; }
  const R = rng(S.seed + S.day * 9), a = 3 + (R() * 2 | 0), b = a + 1 + (R() * 2 | 0), f = R() < .5;  // 1こあたりで比べる買い物
  const o = f ? [[a, 1], [b + a, 3]] : [[a, 1], [a * 2 + 1, 2]];
  const i = await say('オウム', `イラッシャイ！ オウムの交換屋。木と食べ物を交換スルヨ。キミの木は${S.inv.wood}本ダネ。`, [`木${o[0][0]}本 → 食べ物${o[0][1]}こ`, `木${o[1][0]}本 → 食べ物${o[1][1]}こ`, '貝1こ → つる3本', '今日はやめておく']);
  if (i === 3) { ab('金融リテラシー', '本当に必要か考えて、交換をやめた'); return; }
  if (i === 2) { if (S.inv.shell < 1) { toast('貝が足りない'); return; } pop('shell', -1); pop('vine', 3); ab('金融リテラシー', '貝をつると交換した'); Sfx.get(); save(); return; }
  if (S.inv.wood < o[i][0]) { toast('木が足りない'); return; } pop('wood', -o[i][0]); pop('food', o[i][1]); Sfx.get(); S.trade++;
  const best = o[0][1] / o[0][0] > o[1][1] / o[1][0] ? 0 : 1; ab('金融リテラシー', `木${o[i][0]}本を食べ物${o[i][1]}こに交換した` + (i === best ? '（1こあたりが安いほう）' : ''), i === best ? 2 : 1); toast(i === best ? '1こあたりの木が少ない、おとくな交換！' : '交換できた。もう一つのほうが、1こあたりはおとくだったかも', 3200); save();
}
const evid = async (k, who, t, a, note) => { await say(who, t); S.ev.push(k); ab(a, note, 2); bar('res', 2); save(); hud(); };
async function ants() { see('ants'); await evid('ant', 'きみ', 'アリが、巣の入り口に土を高くつんでいる。たまごを上へ運んでいるアリもいる。雨にそなえているのかな。', '観察力', 'アリの巣のようすから、天気の変化に気づいた'); }
async function sky() { await evid('sky', 'きみ', `${dir(W.stormW)}の空に、黒い雲がならんでいる。風も${dir(W.stormW)}からふいていて、だんだん強くなってきた。`, '科学的思考力', '高い所から雲と風の向きをかんさつした'); }
async function radioEv() { await evid('radio', 'ラジオ', `“Storm warning. A big storm is coming from the <b>${edir(W.stormW)}</b> tomorrow night.”` + (G() < 5 ? `<br><span style="font-size:15px">storm＝あらし　${edir(W.stormW)}＝${dir(W.stormW)}　tomorrow night＝明日の夜</span>` : ''), '英語力', '英語の天気の知らせを聞きとった'); }

// ───── 仲間
async function talk(k) {
  const o = k === 'ミナ' ? 'タク' : 'ミナ';
  if (S.day === 4 && !S.q.done) return quarrel(k);
  const ch = [`仕事をたのむ${S.job[k] ? '（今は ' + { wood: '木', vine: 'つると葉', food: '食べ物', water: '水' }[S.job[k]] + '）' : ''}`, 'そうだんする']; if (S.day >= 5 && S.day < 7 && !S.belief) ch.push('あらしについて話し合う'); if (S.day >= 5 && S.radio && !S.ev.includes('radio')) ch.push('ラジオを聞く'); ch.push('またあとで');
  const i = await say(k, { ミナ: ['今日は何から始める？', 'つかれていない？ 水を飲んでね。'], タク: ['よし、ぼくも手つだうよ！', 'いいこと思いついたら教えて！'] }[k][S.day % 2], ch), c = ch[i];
  if (i === 0) { const j = await say(k, '何を集めようか？ 夕方に持って帰るね。', ['木', 'つると葉', '食べ物', '水']); S.job[k] = ['wood', 'vine', 'food', 'water'][j]; if (S.job[k] !== S.job[o] || !S.job[o]) bar('team', 2); ab('コミュニケーション力', `${k}に「${['木', 'つると葉', '食べ物', '水'][j]}」をたのんだ`); if (S.job[o]) ab('戦略的思考力', '仲間の仕事を分けて、足りないものに合わせた'); toast(`${k}が引きうけてくれた`); save(); }
  else if (i === 1) { bar('team', 1); ab('協調性', '仲間にそうだんした'); await say(k, advice(k)); }
  else if (c === 'ラジオを聞く') radioEv(); else if (c.startsWith('あらし')) discuss();
}
function advice(k) {
  const i = S.inv; if (S.day === 3 && !S.cross) return k === 'タク' ? '丸太をまっすぐつなぐとき、つなぎ目の数は、丸太の数より1つ少ないよ。長い橋は、真ん中にささえがないと、しずんじゃうかも。' : '川の水の高さ、朝と昼でちがわない？ 北のほうを昼に見てみたいな。';
  if (S.day === 6) return `あらしは${dir(W.stormW)}から来るんだよね。このキャンプ、${sheltered(S.camp) ? '丘が風をさえぎってくれそう。' : '風がまともに当たりそう。強くするか、うつすか考えよう。'}`;
  if (S.day >= 7) return '船からは、小さいものは見えないよ。高い所と、広い所。それから、けむりはどうかな。';
  if (i.food < 3) return '食べ物が少ないね。1日に3人で3こいるよ。'; if (drink() < 3) return '水が足りないかも。1日に3人で3こいるよ。'; if (!S.it.jar) return '貝はくぼんでいるから、水を入れられそう。ひもを付けたら運べるかな。'; if (!S.it.axe) return '石はかたいね。木のえだに、しばりつけたらどうなるかな。';
  return k === 'タク' ? 'いろいろ組み合わせると、思わぬものができるよ。失敗しても、何かわかるしね。' : '木を全部切らないで残すと、次の日も使えるよ。';
}
async function quarrel(k) {
  const h = S.q.heard;
  if (!h[k]) {
    const i = await say(k, k === 'タク' ? 'ミナは、ぼくのじゃまばかりする！ 木を全部使って、大きないかだを作りたいのに！' : 'タクは勝手だよ！ 木を全部使ったら、たき火ができなくなるのに！', ['どうして、そうしたいの？', 'それは、よくないよ', 'けんかは、やめて！']);
    if (i === 0) { h[k] = 1; await say(k, k === 'タク' ? '…家で、小さい妹が待っているんだ。早く帰らないと、心配していると思って。' : '…夜は暗くて寒いでしょう。本当は、火がないと、こわいの。'); ab('共感力', `${k}に理由をたずねて、本当の気持ちを聞いた`, 2); bar('team', 3); toast(`${k}の気持ちがわかった`); }
    else { bar('team', -2); await say(k, i === 1 ? '話も聞かないで決めないでよ…。' : 'やめてって言われても、気持ちはなくならないよ。'); toast('ことばを変えて、もう一度話してみよう'); }
    save(); hud(); return;
  }
  if (!(h.ミナ && h.タク)) { await say(k, `${k === 'ミナ' ? 'タク' : 'ミナ'}は、何て言っているの？`); return; }
  const n = 12, i = await say(k, '二人の話を聞いた。木は12本ある。どうする？', ['二人の本当の気持ちを伝えて、三人で考える', '12本を半分ずつに分ける', 'たき火の分を先にとって、残りをいかだに', '早く帰りたいから、いかだに全部']);
  if (i === 3) { bar('team', -5); await say('ミナ', 'やっぱり、わたしの話は聞いてくれないんだね…。', ['考えなおす']); S.q.redo = 1; hud(); return; }
  await say(...[['ミナ', '妹さんが待っていたんだね。知らなかった。タク「ぼくも、夜がこわいって知らなかった。じゃあ小さいたき火を三人でかこもう。残りで船への合図を作るよ。」'], ['タク', `6本ずつか。いかだは小さくなるけれど、たき火も消えない。ミナ「うん、それなら安心。」`], ['ミナ', '先にたき火で4本使うと、残りは8本だね。タク「8本なら、作れるものはあるよ。いいね！」']][i]);
  S.q.done = i + 1; bar('team', i === 0 ? 16 : 12); pop('wood', 4); ab('協調性', ['二人の気持ちを伝えて、三人で決めた', '12本を6本ずつに分ける案を出した', 'たき火の分を先にとり、残りを使う案を出した'][i] + (S.q.redo ? '（一度考えなおした）' : ''), 3); ab(i ? '計算力' : 'コミュニケーション力', '', 1); toast('仲なおり！ 木を4本もらった'); Sfx.win(); npcHome(); save(); hud();
}
const EV = { radio: 'ラジオの天気の知らせ', sky: '黒い雲と風', ant: 'アリの巣', parrot: 'オウムのことば', old: '50年前の日記' };
async function discuss() {
  if (S.ev.length < 2) { await say('タク', 'まだ、しょうこが少ないよ。もう少し調べてから決めよう。'); return; }
  const i = await say('ミナ', `見つけたしょうこ：${S.ev.map(e => EV[e]).join('、')}。明日の夜、あらしは来ると思う？`, ['西から来る', '東から来る', '来ない']);
  const l = [...S.ev]; if (S.read.C) l.push('old'); const j = await say('タク', 'そう考えた理由は？ 一番たよりになるしょうこは、どれ？', l.map(e => EV[e])), e = l[j];
  const right = i === (W.stormW ? 0 : 1), good = e === 'radio' || e === 'sky';
  if (!right) { bar('res', -1); await say('ミナ', i === 2 ? `オウムはまねをしているだけかも。日記も古いよね。今日のことを自分の目で見たしょうこは、ある？` : '来るのはわかるけれど、向きは合っているかな？ 丘の上で空を見るか、ラジオで確かめよう。'); return; }
  if (!good) { await say('タク', `${EV[e]}だけだと、向きまではわからないよ。どうやって知ったのかがはっきりしているしょうこは？`); return; }
  S.belief = 1; bar('team', 6); bar('res', 5); ab('批判的思考力', `「${EV[e]}」を理由に、うわさにまよわず、あらしは${dir(W.stormW)}から来ると判断した`, 3); ab('論理的思考力', '', 2); Sfx.win(); await say('ミナ', `うん、理由がはっきりしているね。${dir(W.stormW)}からの風にそなえよう！`); save(); hud();
}

// ───── つくる
function mix2(a) {
  const c = k => a.includes(k), only = (...k) => a.every(x => k.includes(x));
  if (c('stone') && c('wood') && c('vine')) return 'axe';
  if (c('leaf') && c('shell') || c('cloth') && c('shell') && c('wood')) return 'catch';
  if (c('shell') && c('vine')) return 'jar'; if (c('leaf') && c('vine') && only('leaf', 'vine')) return 'basket';
  if (c('stone') && c('wood') && !c('cloth')) return 'fire'; if (c('cloth') && c('wood') && !c('stone')) return 'flag'; if (c('wood') && c('vine') && only('wood', 'vine')) return 'rod'; return null;
}
function failMsg(a) {
  const c = k => a.includes(k); if (c('stone') && c('cloth')) return 'ぬのと石で水をこしてみた。にごりは取れたけれど、目に見えない小さな生き物は残る。やっぱり、わかすのが安全だ。';
  if (new Set(a).size === 1) return `${MAT[a[0]][0]}だけでは、形にならない。ちがうとくちょうの材料が必要だ。`; if (c('stone') && c('vine')) return '石をつるでしばれた！ でも、手に持つ長い部分がない。'; if (c('stone') && c('leaf')) return '石はかたくて、葉はやわらかい。葉がやぶれてしまった。'; if (c('shell') && c('stone')) return '貝がわれてしまった。かたいものを当てるとこわれる。'; if (c('shell') && c('wood')) return '貝に水はためられる。でも、雨を集めるには、もっと広いものがいる。';
  return 'うまくつながらない。しばるもの、ささえるもの、広いもの。何が足りないかな？';
}
function make() {
  if (busy) return; let slot = [], tab = 0; const draw = msg => {
    const known = Object.keys(S.it).filter(k => ITEM[k]), I = S.inv, nearCamp = S.camp && dist([S.camp.x, S.camp.z]) < 6;
    const cost = c => Object.entries(c).map(([k, n]) => `${MAT[k][0]}${n}（${I[k]}）`).join('　'), can = c => Object.entries(c).every(([k, n]) => I[k] >= n);
    const B = [['camp', S.camp ? 'キャンプをここへうつす' : 'キャンプをたてる', S.camp ? { wood: 1 } : { wood: 3, leaf: 2 }, true, look()]];
    if (S.camp) B.push(['up', `キャンプを強くする（今 ${S.camp.lv}/3）`, { wood: 2, vine: 1 }, nearCamp && S.camp.lv < 3, nearCamp ? '風に強くなる' : 'キャンプの近くでできる']);
    if (S.day >= 6) { B.push(['smoke', 'のろし（けむり）', { wood: 3, leaf: 2 }, !!S.it.fire, S.it.fire ? '高い所だと遠くから見える' : 'たき火の発明が必要']); B.push(['sos', '石でSOSの字', { stone: 6 }, true, '広いすなはまだとよく見える']); B.push(['flag', 'はたを立てる', { cloth: 1, wood: 1 }, !!S.it.flag, S.it.flag ? '高い所だとよく見える' : 'はたの発明が必要']); }
    const p = $('dlg').firstChild; p.innerHTML = `<button class="x" id="cx">${T('とじる')}</button><h2>${T(tab ? 'たてる' : 'ひらめき工作')}</h2><div class="set" style="margin-bottom:12px"><button id="t0" style="${tab ? '' : 'background:var(--sun)'}">${T('ひらめき工作')}</button><button id="t1" style="${tab ? 'background:var(--sun)' : ''}">${T('たてる')}</button></div>` +
      (tab ? `<div class="ch">${B.map((b, i) => `<button data-b="${i}" ${b[3] && can(b[2]) ? '' : 'disabled'}>${T(b[1])}<small>${T(cost(b[2]))}</small><small>${T(b[4])}</small></button>`).join('')}</div>`
        : `<p class="s">${T(msg || '材料を2つか3つえらんで、組み合わせよう。')}</p><div class="slots">${[0, 1, 2].map(i => `<button data-s="${i}" aria-label="えらんだ材料">${slot[i] ? MAT[slot[i]][1] : ''}</button>`).join('')}</div>
        <div class="mats">${['wood', 'stone', 'vine', 'leaf', 'shell', 'cloth'].map(k => `<button class="mat" data-m="${k}" ${I[k] - slot.filter(s => s === k).length > 0 ? '' : 'disabled'}>${MAT[k][1]}<span>${T(MAT[k][0])} ${I[k] - slot.filter(s => s === k).length}</span></button>`).join('')}</div>
        <p class="s" style="margin:10px 0">${T(slot.length ? MAT[slot.at(-1)][0] + '：' + MAT[slot.at(-1)][2] : '')}&nbsp;</p><button class="go" id="mx" ${slot.length > 1 ? '' : 'disabled'}>${T('組み合わせる')}</button>` + (known.length ? `<h3>${T('発明したもの')} ${known.length}/${Object.keys(ITEM).length}</h3><ul class="rep">${known.map(k => `<li>${T(ITEM[k][0])}<br><span style="font-weight:500;font-size:15px">${T(ITEM[k][1])}</span></li>`).join('')}</ul>` : ''));
    $('cx').onclick = () => { close(); }; $('t0').onclick = () => { tab = 0; draw(); }; $('t1').onclick = () => { tab = 1; draw(); };
    p.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (slot.length < 3) slot.push(b.dataset.m); Sfx.tap(); draw(); }); p.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { slot.splice(+b.dataset.s, 1); draw(); });
    p.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const q = B[+b.dataset.b]; close(); build(q[0], q[2]); });
    if ($('mx')) $('mx').onclick = async () => {
      const r = mix2(slot), a = slot; slot = []; if (r && S.it[r]) { draw(`${ITEM[r][0]}は、もう作ったよ。`); return; }
      if (r) { const need = [...new Set(a)]; for (const k of a) S.inv[k]--; S.it[r] = 1; Sfx.win(); bar('res', 4); ab('創造力', `${need.map(k => MAT[k][0]).join('＋')}で「${ITEM[r][0]}」を発明した` + (S.fails ? `（失敗${S.fails}回から）` : ''), 3); S.fails = 0; if (r === 'fire') ab('科学的思考力', '石の火花と木で火をおこした', 2); close(); save(); await say('', `<b style="font-size:24px">${ITEM[r][0]}</b><br>${ITEM[r][1]}`, ['やった！'], true); spend(30); }
      else { S.fails = (S.fails || 0) + 1; ab('創造力', '', .5); Sfx.bad(); draw('発見：' + failMsg(a)); }
    };
  }; panel('', true); draw();
}
const nearWater = (x, z) => Math.round(Math.min(dist(W.spring, [x, z]), dist(W.pond, [x, z])) * 1.5);
function look() { const y = W.h(S.x, S.z), a = y < 1 ? '足もとの砂がしめっていて、海そうが落ちている' : y < 1.75 ? 'かわいた砂。海がすぐ近くに見える' : y > 5 ? 'ながめがいい。でも風が強い' : 'まわりに木があって、しずか'; return `ここは：${a}。水場まで${nearWater(S.x, S.z)}歩くらい`; }
function sheltered(c) { if (!c) return false; const y = W.h(c.x, c.z), d = W.stormW ? -1 : 1; for (let i = 2; i < 17; i++) if (W.h(c.x + d * i, c.z) > y + 1.3) return true; return false; }
async function build(k, c) {
  const y = W.h(S.x, S.z), pos = [S.x, S.z - 1.8]; if (W.h(...pos) < .35 || Math.abs(pos[0] - W.cx(pos[1])) < W.hw + 1.5) { toast('ここは水に近すぎる'); return; }
  for (const m in c) S.inv[m] -= c[m]; Sfx.chop(); setTimeout(() => Sfx.win(), 250);
  if (k === 'camp') { const mvd = !!S.camp; S.camp = { x: pos[0], z: pos[1], lv: S.camp?.lv || 1 }; ab(mvd ? '問題解決力' : '判断力', `高さ${W.h(...pos).toFixed(1)}m、水場まで${nearWater(...pos)}歩の所に${mvd ? 'キャンプをうつした' : 'キャンプを決めた'}`, 2); bar('life', 3); npcHome(); toast('キャンプができた。中で「ねる」と夜になるよ', 3500); await spend(60); }
  else if (k === 'up') { S.camp.lv++; bar('life', 3); ab('問題解決力', 'キャンプを風に強くした', 2); toast(S.camp.lv === 2 ? 'ロープでしっかりはった' : '風よけのかべができた'); await spend(60); }
  else { S.sig.push({ k, x: pos[0], z: pos[1] }); ab('空間認識力', { smoke: 'のろし', sos: '石のSOS', flag: 'はた' }[k] + `を高さ${y.toFixed(1)}mの所に作った`, 2); if (new Set(S.sig.map(s => s.k)).size > 1) ab('戦略的思考力', 'ちがう種類の合図を組み合わせた', 2); await spend(45); }
  save(); hud();
}

// ───── 川をわたる
const LOG = () => G() <= 2 ? 2 : G() <= 4 ? 1.5 : 1.4;
async function river() {
  see('river'); const i = await say('きみ', `川はばは${W.width}m。水は深くて、歩いてはわたれない。どうする？`, ['橋をかける', 'いかだを作る', '浅い所をさがす', 'ほかのことをする']);
  if (i === 0) bridge(); else if (i === 1) raft(); else if (i === 2) { ab('問題解決力', '別の道がないか考えた'); await say('きみ', '川ぞいを歩いて、水の色がうすい所をさがそう。時間によって、水の高さも変わりそうだ。'); }
}
function designer(title, rows, draw, note) {
  return new Promise(r => {
    const v = rows.map(x => x[1]); const p = panel(`<h2>${T(title)}</h2><canvas class="view" width="560" height="190" id="vw"></canvas><p class="s">${T(note)}</p>${rows.map((x, i) => `<div class="step"><span>${T(x[0])}</span><button data-d="${i},-1" aria-label="へらす">−</button><b id="sv${i}"></b><button data-d="${i},1" aria-label="ふやす">＋</button></div>`).join('')}<button class="go" id="go">${T('作ってみる')}</button><button class="lnk" id="no">${T('やめる')}</button>`, true);
    const up = () => { rows.forEach((x, i) => $('sv' + i).textContent = v[i]); draw($('vw').getContext('2d'), v); }; p.onclick = e => { const d = e.target.dataset.d; if (d) { const [i, s] = d.split(',').map(Number); v[i] = clamp(v[i] + s, 0, rows[i][2]); Sfx.tap(); up(); } }; $('go').onclick = () => { close(); r(v); }; $('no').onclick = () => { close(); r(null); }; up();
  });
}
async function bridge() {
  const L = LOG(), w = W.width, k = 420 / w, x0 = 70;
  const v = await designer('橋の設計', [[`丸太（1本${L}m）`, 2, 8], ['つなぎ目のつる', 1, 9], ['石のささえ（石2こ）', 0, 3]], (g, v) => {
    g.clearRect(0, 0, 560, 190); g.fillStyle = '#7cc043'; g.fillRect(0, 70, x0, 120); g.fillRect(x0 + 420, 70, 90, 120); g.fillStyle = '#1ba3c4'; g.fillRect(x0, 105, 420, 85); g.strokeStyle = '#14323d'; g.lineWidth = 2; g.font = '700 20px sans-serif'; g.fillStyle = '#14323d'; g.textAlign = 'center'; g.fillText(w + ' m', 280, 180); g.beginPath(); g.moveTo(x0, 160); g.lineTo(x0 + 420, 160); g.stroke();
    for (let i = 0; i <= w; i++) { g.beginPath(); g.moveTo(x0 + i * k, 154); g.lineTo(x0 + i * k, 166); g.stroke(); }
    g.fillStyle = '#9a948a'; for (let i = 1; i <= v[2]; i++) { const x = x0 + 420 * i / (v[2] + 1); g.beginPath(); g.moveTo(x - 15, 150); g.lineTo(x + 15, 150); g.lineTo(x + 10, 70); g.lineTo(x - 10, 70); g.fill(); }
    for (let i = 0; i < v[0]; i++) { g.fillStyle = i % 2 ? '#a87a4a' : '#c08f59'; g.fillRect(x0 + i * L * k, 54, L * k - 2, 17); } g.fillStyle = '#2f8f56'; for (let i = 1; i <= v[1]; i++) g.fillRect(x0 + (i <= v[0] - 1 ? i * L * k : -20 - (i - v[0]) * 12) - 5, 48, 9, 28);
  }, `丸太を${w}mまでつなごう。強くするには何がいる？ 今あるもの：木${S.inv.wood}、つる${S.inv.vine}、石${S.inv.stone}`); if (!v) return;
  const [n, t, s] = v; if (S.inv.wood < n || S.inv.vine < t || S.inv.stone < s * 2) { toast('材料が足りない。もう少し集めよう'); return; }
  const len = n * L, short = len < w - .001, loose = t < n - 1, sag = w / (s + 1) > 4; await spend(60);
  if (short || loose || sag) {
    S.inv.wood -= Math.ceil(n / 3); S.inv.vine -= Math.ceil(t / 3); S.fb = (S.fb || 0) + 1; Sfx.splash(); hud(); ab('問題解決力', `橋に挑戦して、${short ? '長さ' : loose ? 'つなぎ目' : 'ささえ'}が足りないことを見つけた`);
    await say('タク', short ? `ばしゃーん！ ${n}本では、向こうの岸にとどかなかった。1本${L}mを何本つなぐと${w}mになるかな？` : loose ? `つなぎ目がはずれた！ 丸太${n}本のつなぎ目は、いくつある？` : '真ん中がしずんで、おれちゃった！ 長いところに、ささえがいるみたい。', ['もう一度考える']); toast('流された材料は少しだけ。残りは回収できた', 3000); return;
  }
  S.inv.wood -= n; S.inv.vine -= t; S.inv.stone -= s * 2; S.bridge = { z: S.z, n, s, tough: t > n - 1 || s > 1 }; Sfx.win(); bar('res', 5); ab('計算力', `${w}mの川に、${L}mの丸太を${n}本つないで橋をかけた` + (S.fb ? `（${S.fb}回の失敗を直して）` : ''), 3); ab('創造力', '', 1); toast('橋ができた！ 歩いてわたってみよう', 3000); save(); hud();
}
async function raft() {
  const kg = G() <= 2 ? 10 : G() <= 4 ? 15 : 12.5, me = 30;
  const v = await designer('いかだの設計', [['丸太', 2, 12], ['しばるつる', 1, 6], ['乗る人（1人30kg）', 1, 3]], (g, v) => {
    const over = v[2] * me > v[0] * kg; g.clearRect(0, 0, 560, 190); g.fillStyle = '#1ba3c4'; const y = over ? 84 : 104; g.fillStyle = '#a87a4a'; for (let i = 0; i < v[0]; i++) { g.beginPath(); g.arc(280 + (i - (v[0] - 1) / 2) * 34, y, 17, 0, 7); g.fillStyle = i % 2 ? '#a87a4a' : '#c08f59'; g.fill(); } for (let i = 0; i < v[2]; i++) { const x = 280 + (i - (v[2] - 1) / 2) * 60; g.fillStyle = ['#ffd23f', '#ff7a93', '#3ec0c9'][i]; g.fillRect(x - 13, y - 58, 26, 42); g.fillStyle = '#ffd2a8'; g.beginPath(); g.arc(x, y - 70, 16, 0, 7); g.fill(); } g.fillStyle = 'rgba(27,163,196,.8)'; g.fillRect(0, 100, 560, 90);
  }, `丸太1本で${kg}kgまでうく。つるは2本以上。今あるもの：木${S.inv.wood}、つる${S.inv.vine}`); if (!v) return;
  const [n, t, p] = v; if (S.inv.wood < n || S.inv.vine < t) { toast('材料が足りない。もう少し集めよう'); return; } if (!p) { toast('だれが乗る？'); return; } await spend(60);
  if (n * kg < p * me || t < 2) { S.inv.wood -= Math.ceil(n / 3); hud(); Sfx.splash(); ab('科学的思考力', t < 2 ? 'いかだは、しばる力が足りないとばらばらになるとわかった' : 'いかだの、うく力と重さのちがいに気づいた'); await say('ミナ', t < 2 ? '丸太がばらばらになっちゃった！ 両はしをしばらないと。' : `しずんじゃった！ ${p}人で${p * me}kg。丸太${n}本でうくのは、${n * kg}kgまで。`, ['もう一度考える']); return; }
  S.inv.wood -= n; S.inv.vine -= t; const d = side(); S.raft = { z: S.z, d, p }; Sfx.win(); bar('res', 5); bar('team', (p - 1) * 2); ab('計算力', `${p * me}kgをうかせるために、丸太${n}本のいかだを作った`, 3); ab('科学的思考力', '', 1); toast('いかだができた！', 2500); save(); hud();
}
const raftPos = () => { const r = S.raft, c = W.cx(r.z), k = r.t ?? (r.d === 'w' ? 0 : 1); return [mix(c - W.hw + .9, c + W.hw - .9, k), r.z]; };
async function ride() { const r = S.raft, from = r.d === 'w' ? 0 : 1; busy++; for (let i = 0; i <= 40; i++) { r.t = mix(from, 1 - from, sst(0, 1, i / 40));[S.x, S.z] = raftPos(); face = from ? -PI / 2 : PI / 2; await wait(45); } r.d = from ? 'w' : 'e'; r.t = undefined; for (let i = 0; i < 60; i++) { S.x += (from ? -1 : 1) * .1; if (W.h(S.x, S.z) > .5 && Math.abs(S.x - W.cx(S.z)) > W.hw + 1.2) break; } busy--; crossed(); await spend(20); save(); }
function crossed() {
  if (S.cross || side() !== 'e' || Math.abs(S.x - W.cx(S.z)) < W.hw + .6) return; const how = S.bridge && Math.abs(S.z - S.bridge.z) < 3 ? '橋' : S.raft && Math.abs(S.z - S.raft.z) < 4 ? 'いかだ' : '浅い所を歩く';
  S.cross = how; if (!meta.cross.includes(how)) { meta.cross.push(how); saveMeta(); } Sfx.win(); bar('life', 4); if (how[0] === '浅') { ab('観察力', 'しおの引く時間に、浅い所を歩いてわたった', 3); ab('社会的知識', '川と海の地形を読んで道を見つけた', 2); } ab('問題解決力', `「${how}」方法で川をわたった`, 2); toast(`「${how}」方法で東へわたった！`, 3500); save(); hud();
}

// ───── つり（うきが深くしずんだときだけ引く）
async function fish() {
  const r = await new Promise(r => {
    const p = panel(`<h2>${T('魚つり')}</h2><div class="fish"><i id="fl"></i></div><p class="s">${T('小さなゆれにまどわされず、うきが深くしずんだら引こう。')}</p><button class="go" id="pull">${T('引く！')}</button>`, true); let st = 0, dead = false, n = 0; const real = 2 + (Math.random() * 3 | 0);
    const end = v => { if (dead) return; dead = true; close(); r(v); }; const run = async () => { while (!dead) { await wait(650 + Math.random() * 1100); if (dead || !$('fl')) return; const big = n++ === real; st = big ? 1 : 0; $('fl').style.transform = `translateY(${big ? 62 : 13}px)`; if (big) Sfx.splash(); else Sfx.tap(); await wait(big ? 950 : 260); if (dead || !$('fl')) return; $('fl').style.transform = ''; if (big) end('late'); st = 0; } }; run(); $('pull').onclick = () => end(st ? 'ok' : 'early');
  });
  if (r === 'ok') { const n = S.it.basket ? 3 : 2; pop('food', n); Sfx.win(); toast(`魚がつれた！ 食べ物が${n}こふえた`); ab('集中力', 'うきの動きを見きわめて魚をつった', 2); } else { toast(r === 'early' ? '早すぎた！ 小さなゆれだった' : 'にげられた！ 次は、もう少し早く'); ab('集中力', '', .5); } save(); spend(40);
}

// ───── 夜
function question() {
  const f = S.inv.food, n = S.day, g = G(), left = Math.max(2, 7 - n), k = f + 0;
  if (g === 1) return f >= 3 ? { t: `食べ物が${f}こ。今夜、三人で3こ食べる。残りは何こ？`, a: f - 3, h: '3こを引いて数えよう。', pic: dots(f, 5) } : { t: `食べ物が${f}こ。三人で3こいる。あと何こ足りない？`, a: 3 - f, h: '3こになるまで数えよう。', pic: dots(f, 3) };
  if (g === 2) return { t: `1日に三人で3こ食べる。${left + n % 3}日分だと、食べ物は何こいる？`, a: 3 * (left + n % 3), h: '3こずつのまとまりが、日の数だけあるよ。かけ算が使える。', pic: dots(3 * (left + n % 3), 3) };
  if (g === 3) return { t: `食べ物が${k}こ。1日に三人で3こ食べると、何日分ある？（あまりは考えない）`, a: Math.floor(k / 3), h: '3こずつのまとまりを数えよう。あまった分では1日分にならないよ。', pic: dots(k, 3) };
  if (g === 4) { const d = left + 1, h = 2 + n % 2; return { t: `1人が1日に、食べ物${h}こと水3こを使う。三人で${d}日間くらすには、合わせて何こいる？`, a: (h + 3) * 3 * d, h: `まず1人の1日分を合わせる。${h}＋3＝${h + 3}。それを三人分、${d}日分にするよ。` }; }
  if (g === 5) { const L = [1.2, 1.5, 1.8, 2.4, 1.6, 2.5][n % 6], d = left + 1; return { t: `1人が1日に水を${L}L飲む。三人で${d}日間だと、何Lいる？`, a: +(L * 3 * d).toFixed(2), h: `1日に三人で${L}×3＝${+(L * 3).toFixed(1)}L。それが${d}日分だよ。` }; }
  return [{ t: '船は時速24km。島まで18kmの所にいる。着くまで何分かかる？', a: 45, h: '時速24kmは、60分で24km。1kmは何分かな？ 60÷24を考えよう。' }, { t: '木とつるを3：2の比で使ってキャンプを強くする。木を12本使うとき、つるは何本？', a: 8, h: '木が3から12へ4倍。つるも同じ倍にするよ。' }, { t: 'ロープ1本で、1か所の3/4をしばれる。同じように3か所を全部しばるには、ロープは何本いる？', a: 4, h: '3÷3/4を考えよう。わる分数は、ひっくり返してかけるよ。' }, { t: '小屋まで1.2km。分速60mで歩くと何分かかる？', a: 20, h: '1.2km＝1200m。道のり÷速さで求めよう。' }][n % 4];
}
async function askSleep() { const g = goals(), l = g.filter(a => !a[1]); const i = await say('ミナ', l.length ? `まだ「${l[0][0]}」が残っているよ。今日は終わりにする？` : '今日の目標は全部できたね。休もうか。', ['休む', 'まだ続ける']); if (i === 0) { ab('自己管理能力', S.hr >= 15 ? '時間を見て、早めに休むと決めた' : ''); night(); } }
async function night() {
  if (busy || S.over) return; const g = goals(), fin = g.filter(a => a[1]).length;
  if (!S.camp) await say('', '日がくれた。まだキャンプがない。今夜は、ここで休むしかない。');
  else if (dist([S.camp.x, S.camp.z]) > 8) await say('タク', 'おーい、暗くなる前にむかえに来たよ。キャンプへ帰ろう！');
  const q = await calc(question()); if (q.ok) { bar('res', q.miss ? 3 : 6); ab('計算力', q.miss ? `夜の会議の計算を、図のヒントで${q.miss + 1}回目に解いた` : '夜の会議の計算を、自分で解いた', q.miss ? 1 : 2); } else ab('協調性', '計算を仲間といっしょに考えた');
  const c = S.camp || { x: S.x, z: S.z }, storm = S.stormNow = S.day === 6; const H = W.h(c.x, c.z), rep = [], I = S.inv; busy++; $('hud').hidden = true; cine = { t: [c.x, H + .6, c.z], d: 13, h: 7, a: .5, spin: .05 };
  const s0 = S.hr = Math.max(S.hr, 18.5); npcHome(); if (S.camp) { S.x = c.x; S.z = c.z + 2.6; if (W.h(S.x, S.z) < .5) S.z = c.z - 2; }
  let done = false; const rate = storm ? 1.35 : 1.9; for (let t = 0; !done;) { await wait(33); t += .033; S.hr = s0 + t * rate; if (S.hr >= 30.4 || fast) done = true; }
  busy--; cine = null;
  // 仕事
  for (const k of ['ミナ', 'タク']) { const j = S.job[k]; if (!j) continue; const n = (S.team < 40 ? 1 : S.team > 70 ? 3 : 2); if (j === 'wood') I.wood += n; else if (j === 'vine') { I.vine += n; I.leaf += n; } else if (j === 'food') I.food += n; else I.water += n; rep.push(['g', `${k}が${{ wood: '木', vine: 'つると葉', food: '食べ物', water: '水' }[j]}を${n}${j === 'vine' ? 'こずつ' : 'こ'}集めてくれた`]); } S.job = {};
  // 食事と水
  if (I.food >= 3) { I.food -= 3; bar('life', 3); rep.push(['g', '三人で食べ物を3こ食べた']); } else { bar('life', -(3 - I.food) * 5); rep.push(['r', `食べ物が${3 - I.food}こ足りず、おなかがすいた`]); I.food = 0; }
  { let need = 3; const a = Math.min(need, I.water); I.water -= a; need -= a; const b = Math.min(need, I.dirty); I.dirty -= b; need -= b; if (b && S.it.fire) rep.push(['g', '池の水を、たき火でわかして飲んだ']); else if (b) { bar('life', -8); rep.push(['r', 'にごった水をそのまま飲んで、おなかがいたい。わかす方法があるといいな']); } else if (!need) rep.push(['g', 'きれいな水を飲んだ']); if (need) { bar('life', -need * 6); rep.push(['r', `水が${need}こ足りなかった`]); } else bar('life', 2); }
  // キャンプ
  if (!S.camp) { bar('life', -10); rep.push(['r', '屋根がなくて、ゆっくりねむれなかった']); }
  else if (storm) {
    const sh = sheltered(c), need = 1 + (sh ? 0 : 1) + (H > 5 ? 1 : 0);
    if (H < 1.75) { bar('life', -16); I.food = I.food >> 1; S.camp.lv = 1; rep.push(['r', '高い波がキャンプまで来た。食べ物が半分流された']); }
    if (c.lv >= need) { bar('life', 10); rep.push(['g', sh ? `丘が${dir(W.stormW)}の風をさえぎって、キャンプは無事だった` : '強くしておいたキャンプが、あらしにたえた']); ab('判断力', 'あらしの夜を、そなえで乗りこえた', 3); } else { bar('life', -12); S.camp.lv = 1; rep.push(['r', `${H > 5 ? '丘の上は風が強く、' : ''}${dir(W.stormW)}の風で屋根がとんだ。強さが${need - c.lv}つ足りなかった`]); }
    if (S.bridge && !S.bridge.tough) { S.bridge = null; rep.push(['r', '橋が流された']); } if (S.raft) { S.raft = null; rep.push(['r', 'いかだが流された']); } S.sig = S.sig.filter(s => s.k === 'sos' && W.h(s.x, s.z) > 1.7); I.water += S.it.catch ? 4 : 0;
  } else if (H < .95) { bar('life', -12); I.leaf >>= 1; I.food = Math.floor(I.food / 2); rep.push(['r', '夜中に海の水が上がって、キャンプがびしょぬれ。食べ物も流された。もっと高い所へうつそう']); S.solved.flood = 1; ab('科学的思考力', '夜に海の水が高くなることを発見した', 2); } else { bar('life', 4); if (S.solved.flood === 1) { S.solved.flood = 2; ab('問題解決力', '失敗をもとに、海の水が来ない場所をえらんだ', 3); } rep.push(['g', H > 5 ? '風の音は大きかったけれど、ぬれずにすんだ' : 'ぬれずに、ぐっすりねむれた']); }
  if (S.it.fire && S.camp) bar('life', 2); if (S.it.catch) { I.water += 2; rep.push(['g', '雨水とりに、水が2こたまった']); } bar('res', fin === g.length ? 5 : 0);
  // 森は残した分だけ育つ
  let gr = 0; W.nodes.forEach(n => { if (n.max > 1 && S.left[n.i] > 0 && S.left[n.i] < n.max) { S.left[n.i]++; gr++; } else if ((n.t === 'coco' || n.t === 'banana') && !S.left[n.i] && (n.i + S.day) % 2) S.left[n.i] = 1; else if (n.t === 'drift' && !S.left[n.i] && Math.sin(n.i * 7 + S.day * 3) > .3) S.left[n.i] = 1; }); if (gr) rep.push(['g', `残しておいた${gr}か所の木や実が、またそだった`]);
  const trees = W.nodes.filter(n => n.t === 'tree'), gone = trees.filter(n => !S.left[n.i]).length; if (gone >= 6) rep.push(['r', `森の木が${gone}本なくなった。残す量も考えよう`]);
  S.log.push([S.day, '', `目標 ${fin}/${g.length} を達成`]); S.day++; S.hr = 7; S.stormNow = false; S.cool = 0; save(); $('hud').hidden = false; hud();
  await new Promise(r => { const p = panel(`<h2>${T(storm ? 'あらしが通りすぎた' : `${S.day}日目の朝`)}</h2><ul class="rep">${rep.map(a => `<li class="${a[0]}">${T(a[1])}</li>`).join('')}</ul><button class="go" id="ok">${T('朝をむかえる')}</button>`, true); $('ok').onclick = () => { close(); r(); }; });
  if (meta.rest && S.play - (S.rested || 0) > meta.rest * 60) { S.rested = S.play; const i = await say('ミナ', `${meta.rest}分くらい遊んだね。ここまで記録したよ。目と体を休めて、続きはまた今度にする？`, ['今日はここまで', 'もう少し']); ab('自己管理能力', i ? '' : '時間を決めて休けいした', 2); if (i === 0) { save(); titleOn(); return; } }
  morning();
}
async function morning() {
  const d = S.day; npcHome(); hud(); const s = {
    1: [['ミナ', '船が流されて、わたしたち、無人島に着いちゃった…。'], ['タク', 'だいじょうぶ、三人いっしょだ。まず、何がいるかな。暗くなる前に決めよう！'], ['きみ', '飲み水と、安全な場所。画面をゆびでなぞって歩き、右下のボタンで調べよう。']],
    2: [['タク', 'おなかがすいた…。食べ物と、火がほしいな。'], ['ミナ', '材料を組み合わせたら、道具を発明できるかも。「つくる」をためしてみよう。']],
    3: [['タク', '川の東に、小屋の屋根が見えた！ 何か役に立つものがあるかも。'], ['ミナ', '川は深いよ。どうやってわたる？ 方法は一つじゃないと思う。']],
    4: [['きみ', 'キャンプで、大きな声が聞こえる。タクとミナがけんかをしている…。']],
    5: [['ミナ', '空気がむしむしする。オウムは「あらしは来ない」って言っていたけれど…。'], ['タク', '本当かな？ うわさだけで決めないで、しょうこを集めよう。']],
    6: [['タク', `今夜、${dir(W.stormW)}からあらしが来る！ 日がくれるまでに、できるだけそなえよう。`], ['ミナ', '時間も材料も限られている。何を先にするか決めてね。']],
    7: [['タク', '見て！ 遠くに船が見えた。毎日14時に、島の南を通るみたい。'], ['ミナ', '助けてもらえるように、合図を作ろう！ どんな合図なら、遠くから見えるかな。']]
  }[d] || [['ミナ', '今日も14時に船が来るよ。昨日の合図を、もっと見つけやすくしよう。']];
  for (const a of s) await say(...a); save();
}

// ───── 船
function sigScore() { let n = 0, seen = {}; const l = []; for (const s of S.sig) { const h = W.h(s.x, s.z), open = !W.nodes.some(a => (a.t === 'tree' || a.t === 'coco') && Math.hypot(a.x - s.x, a.z - s.z) < 3.5); let v = s.k === 'smoke' ? (h > 3.6 ? 3 : 2) : s.k === 'sos' ? (h < 2 && open ? 2 : 1) : h > 3.6 ? 2 : 1; if (v > (seen[s.k] || 0)) { n += v - (seen[s.k] || 0); seen[s.k] = v; } l.push([s, v]); } return n; }
let shipOn = null;
async function shipPass() {
  if (S.shipDay === S.day) return; S.shipDay = S.day; let sc = sigScore(); busy++; $('hud').hidden = true; shipOn = { x: -46, z: 52 }; S.hr = Math.max(S.hr, 14); Sfx.t(110, 1.2, .2, 'sawtooth'); Sfx.t(82, 1.4, .2, 'sawtooth', .1);
  cine = { t: [-40, 1, 46], d: 34, h: 12, a: .25, spin: .02 }; for (let i = 0; i < 80 && !fast; i++) { shipOn.x += .42; cine.t[0] = shipOn.x; await wait(33); } busy--;
  if (S.radio) {
    const ns = S.z < 0, w = S.x < 0, nm = (n, w) => `We are in the ${n ? 'north' : 'south'}-${w ? 'west' : 'east'} of the island.`, o = [[ns, w], [!ns, w], [ns, !w], [!ns, !w]]; const R = rng(S.seed + S.day); o.sort(() => R() - .5); let miss = 0;
    for (; ;) { const i = await say('ラジオ', '“Hello! Where are you on the island?”' + (G() < 5 ? '<br><span style="font-size:15px">島のどこにいるの？　north＝北　south＝南　east＝東　west＝西</span>' : '') + `${mapImg()}`, o.map(a => nm(...a)), true); if (o[i][0] === ns && o[i][1] === w) break; miss++; await say('ミナ', '地図で、きみの黄色いしるしを見て。上が北だよ。'); if (miss > 2) break; }
    if (miss < 3) { sc += 2; ab('英語力', '英語で自分たちの場所を船に伝えた' + (miss ? '（地図で確かめて言いなおした）' : ''), 3); ab('空間認識力', '', 1); }
  }
  const need = S.day > 7 ? 3 : 4; if (sc >= need) return ending(sc);
  busy++; for (let i = 0; i < 60 && !fast; i++) { shipOn.x += .6; await wait(33); } busy--; shipOn = null; cine = null; $('hud').hidden = false;
  const has = new Set(S.sig.map(s => s.k)); await say('タク', !S.sig.length && !S.radio ? 'ああ、行ってしまった…。合図がないと、気づいてもらえないね。' : `ああ、行ってしまった…。もう少しで気づいてもらえたのに。${!has.has('smoke') ? 'けむりがあると、遠くから見えるかも。' : S.sig.some(s => s.k !== 'sos' && W.h(s.x, s.z) < 3.6) ? 'もっと高い所だと、よく見えるかも。' : 'ちがう合図も合わせてみよう。'}`, ['もう一度ためす']); ab('問題解決力', '船に気づかれず、合図を見なおした'); toast('船は明日の14時にもう一度来る', 3500); save(); hud();
}
async function ending(sc) {
  S.over = true; busy++; const zx = S.x < W.cx(20) ? -14 : 18; shipOn = { x: zx, z: 41, near: 1 }; cine = { t: [zx, 1, 35], d: 30, h: 10, a: .7, spin: .04 }; Sfx.win(); await wait(2600); busy--;
  const tot = CATS.map(c => c[2].reduce((a, k) => a + (S.ab[k] || 0), 0)), top = tot.indexOf(Math.max(...tot)), ttl = ['知識を使いこなす博士', 'ひらめきの作戦家', '島を見ぬく名探検家', '心をつなぐリーダー', '先を見て動く計画家'][top], sg = [...new Set(S.sig.map(s => ({ smoke: 'のろし', sos: '石のSOS', flag: 'はた' }[s.k])))]; if (S.radio) sg.push('ラジオ');
  meta.hist.push({ tot, d: Date.now(), g: S.grade }); meta.hist = meta.hist.slice(-12); meta.clears++; saveMeta(); try { localStorage.removeItem(KEY); } catch { } meta.last = { ab: S.ab, log: S.log, play: S.play }; saveMeta();
  const ways = ['橋', 'いかだ', '浅い所を歩く'].filter(w => !meta.cross.includes(w));
  panel(`<h2 class="end">${T('助かった！')}</h2><p style="font-size:24px;line-height:1.5">${T(ttl)}</p><ul class="rep"><li>${T(`川のわたり方：${S.cross || 'わたらずにくらした'}`)}</li><li>${T(`船への合図：${sg.join('、')}`)}</li><li>${T(`けんかの解決：${S.q.done ? ['', '気持ちを伝えて三人で', '半分ずつに分ける', '大切な分を先にとる'][S.q.done] : 'まだ'}`)}</li><li>${T(`発明したもの：${Object.keys(S.it).length}こ`)}</li></ul>${S3()}${ways.length ? `<p>${T(`まだためしていないわたり方：${ways.join('、')}`)}</p>` : ''}<button class="go" id="e1">${T('新しい島へ行く')}</button><button class="go b" id="e2">${T('能力の記録を見る')}</button><p class="s" style="margin-top:12px">${T('スコアはゲーム内の評価で、実際の能力を測定するものではありません。')}</p>`, true);
  $('e1').onclick = () => { close(); S = null; shipOn = null; titleOn(); }; $('e2').onclick = () => { const h = $('dlg').firstChild; dash(() => { $('dlg').hidden = false; $('dlg').className = 'big'; $('dlg').replaceChildren(h); busy++; }); };
}
const S3 = () => `<div class="ab" style="margin-bottom:12px">${[['安全・生活', S.life, '#ff5a3c'], ['資源管理', S.res, '#e2a400'], ['チームワーク', S.team, '#1f9a5b']].map(a => `<span>${T(a[0])}</span><u style="--v:${a[1]}%;--c:${a[2]}"></u><b>${Math.round(a[1])}</b>`).join('')}</div>`;

// ───── 地図
let mapCv; function mapImg() { return `<img class="view" alt="島の地図" style="margin-top:10px" src="${drawMap()}">`; }
function drawMap() {
  if (!mapCv) { mapCv = document.createElement('canvas'); mapCv.width = 384; mapCv.height = 304; const g = mapCv.getContext('2d'), im = g.createImageData(384, 304); for (let j = 0; j < 304; j++) for (let i = 0; i < 384; i++) { const x = i / 4 - 48, z = j / 4 - 38, y = W.h(x, z); let c = y < -1.2 ? [40, 160, 200] : y < -.6 ? [80, 190, 215] : y < 0 ? [150, 222, 228] : y < 1.4 ? [246, 217, 150] : y < 3 ? [140, 200, 90] : y < 5 ? [105, 175, 75] : y < 7 ? [160, 160, 95] : [185, 165, 130]; const k = Math.floor(y / 1.5) !== Math.floor(W.h(x, z + .5) / 1.5) && y > 1 ? .86 : 1; im.data.set([c[0] * k, c[1] * k, c[2] * k, 255], (j * 384 + i) * 4); } g.putImageData(im, 0, 0); }
  const c = document.createElement('canvas'); c.width = 768; c.height = 608; const g = c.getContext('2d'); g.drawImage(mapCv, 0, 0, 768, 608); const P = (x, z) => [(x + 48) * 8, (z + 38) * 8]; g.font = '900 25px "Zen Maru Gothic","Noto Sans CJK JP",sans-serif'; g.textAlign = 'center';
  const dot = (p, col, t, r = 10) => { const [x, y] = P(...p); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); if (t) { g.lineWidth = 6; g.strokeText(t, x, y - 17); g.fillStyle = '#14323d'; g.fillText(t, x, y - 17); } };
  for (const [k, n] of Object.entries(LM)) if (S.disc[k]) dot(k === 'ford' ? [W.cx(W.ford), W.ford] : W[k], '#06506b', n); if (S.bridge) dot([W.cx(S.bridge.z), S.bridge.z], '#8a6240', '橋'); if (S.camp) dot([S.camp.x, S.camp.z], '#1f9a5b', 'キャンプ'); dot([S.x, S.z], '#ffd23f', 'きみ', 13); g.fillStyle = '#14323d'; g.fillText('北', 730, 34); g.beginPath(); g.moveTo(730, 44); g.lineTo(744, 76); g.lineTo(716, 76); g.fill(); return c.toDataURL('image/jpeg', .88);
}
const LM = { spring: 'わき水', pond: '池', hut: '小屋', look: '見はらし台', parrot: 'オウム', ants: 'アリの巣', ford: '浅い所' };
function see(k) { if (S.disc[k]) return; S.disc[k] = 1; if (LM[k]) { toast(`発見：${LM[k]}`); ab('観察力', `「${LM[k]}」を見つけた`); } labels(); }
function labels() { $('tags').innerHTML = S ? Object.keys(LM).filter(k => S.disc[k]).map(k => `<div class="tag" data-k="${k}">${T(LM[k])}</div>`).join('') : ''; }
function showMap() { if (busy) return; ab('空間認識力', '', .3); const p = panel(`<button class="x" id="cx">${T('とじる')}</button><h2>${T('島の地図')}</h2>${mapImg()}<p class="s">${T('見つけた場所が書きこまれていくよ。線がこまかい所は、坂がきゅうな所。')}</p>`, true); $('cx').onclick = close; }
async function hint() { if (busy) return; const l = HINTS[Math.min(S.day, 7)](), n = S.hint[S.day] || 0; S.hint[S.day] = Math.min(n + 1, l.length); if (!n) ab('自己管理能力', 'こまったときに、自分からヒントを使った'); await say('ミナ', l[Math.min(n, l.length - 1)], ['わかった']); save(); }

// ───── 記録（保護者向け）
function radar(a, b) {
  const mx = Math.max(6, ...a, ...(b || [])), P = (v, i) => { const t = -PI / 2 + i * PI * .4, r = v / mx * 88; return [160 + Math.cos(t) * r, 118 + Math.sin(t) * r]; }, pg = v => v.map((x, i) => P(x, i).map(n => n.toFixed(1)).join()).join(' ');
  return `<svg viewBox="0 0 320 236" role="img" aria-label="5分野のレーダーチャート" style="display:block;width:100%;max-width:440px;margin:auto">${[.33, .66, 1].map(k => `<polygon points="${pg(Array(5).fill(mx * k))}" fill="none" stroke="#d8c891" stroke-width="1.500"/>`).join('')}${b ? `<polygon points="${pg(b)}" fill="none" stroke="#55707a" stroke-width="2.500" stroke-dasharray="6 4"/>` : ''}<polygon points="${pg(a)}" fill="#ff5a3c55" stroke="#ff5a3c" stroke-width="3.500" stroke-linejoin="round"/>${CATS.map((c, i) => { const p = P(mx * 1.21, i); return `<text x="${p[0].toFixed(0)}" y="${(p[1] + 5).toFixed(0)}" text-anchor="middle" font-size="16" font-weight="900" fill="#14323d">${c[0]}</text>`; }).join('')}</svg>`;
}
function dash(back) {
  const src = S ? { ab: S.ab, log: S.log, play: S.play } : meta.last || { ab: {}, log: [], play: 0 }, o = rubyOn; rubyOn = false; const tot = CATS.map(c => c[2].reduce((a, k) => a + (src.ab[k] || 0), 0)), hs = S && !S.over ? meta.hist : meta.hist.slice(0, -1), prev = hs.at(-1)?.tot, mx = Math.max(4, ...Object.values(src.ab)), any = src.log.length;
  const p = panel(`<button class="x" id="cx">とじる</button><h2>能力の記録</h2><p class="s">ゲームの中で、どの力を使う場面に何度取り組んだかの記録です。学力や知能を測定するものではなく、ほかの子との比較もしません。</p>${any ? `${radar(tot, prev)}<p class="s" style="text-align:center">${prev ? '赤：今回　点線：前回の冒険' : '今回の冒険'}　遊んだ時間 約${Math.round(src.play / 60)}分　救助 ${meta.clears}回</p>
    ${CATS.map(c => `<h3 style="color:${c[1] === '#e2a400' ? '#8a6200' : c[1]}">${c[0]}</h3><div class="ab">${c[2].map(k => `<span>${k}</span><u style="--v:${(src.ab[k] || 0) / mx * 100}%;--c:${c[1]}"></u><b>${Math.round(src.ab[k] || 0)}</b>`).join('')}</div>`).join('')}
    <h3>挑戦と工夫</h3><ul class="rep">${src.log.filter(l => l[2]).slice().reverse().map(l => `<li><span style="font-size:14px;font-weight:500">${l[0]}日目${l[1] ? '　' + l[1] : ''}</span><br>${l[2]}</li>`).join('')}</ul>` : '<p>まだ記録がありません。島での行動が、ここにたまっていきます。</p>'}`, true); rubyOn = o; $('cx').onclick = () => { close(); back?.(); };
}
function menu() {
  if (busy) return; const f = () => { const p = panel(`<button class="x" id="cx">${T('とじる')}</button><h2>${T('メニュー')}</h2>${S3()}<div class="set"><button id="m1">${T('能力の記録（おうちの人へ）')}</button><button id="m2">${T('音')}：${meta.snd ? 'オン' : 'オフ'}</button><button id="m3">ふりがな：${rubyOn ? 'オン' : 'オフ'}</button><button id="m4">${T('休みの合図')}：${meta.rest ? T(meta.rest + '分') : 'なし'}</button><button id="m5">${T('記録して終わる')}</button></div><p class="s" style="margin-top:12px">${T('自動で記録されます。ほかの端末には引きつがれません。')}</p>`, true); $('cx').onclick = close; $('m1').onclick = () => { close(); dash(f); }; $('m2').onclick = () => { meta.snd = !meta.snd; saveMeta(); if (meta.snd) Sfx.on(); if (noise) noise.gain.value = meta.snd ? .04 : 0; close(); f(); }; $('m3').onclick = () => { rubyOn = meta.ruby = !rubyOn; saveMeta(); rcache.clear(); labels(); close(); f(); }; $('m4').onclick = () => { meta.rest = { 10: 15, 15: 20, 20: 0, 0: 10 }[meta.rest]; saveMeta(); close(); f(); }; $('m5').onclick = () => { save(); close(); titleOn(); }; }; f();
}

// ───── HUD
function hud(popk) {
  if (!S || $('hud').hidden) return; $('day').textContent = `${S.day}日目`; $('goal').innerHTML = goals().map(g => `<i class="${g[1] ? 'on' : ''}">${T(g[0])}</i>`).join('');
  $('bars').innerHTML = [['安全・生活', S.life, '#ff7a5c'], ['資源管理', S.res, '#ffd23f'], ['チームワーク', S.team, '#5fd68b']].map(b => `<div>${b[0]}<u style="--v:${b[1]}%;--c:${b[2]}"></u></div>`).join('');
  $('bag').innerHTML = Object.keys(MAT).filter(k => S.inv[k] > 0 || k === 'food' || k === 'water').map(k => `<span class="${k === popk ? 'pop' : ''}" title="${MAT[k][0]}">${MAT[k][1]}${S.inv[k]}</span>`).join('');
  const w = $('wait'); w.hidden = !(S.day >= 7 && S.shipDay !== S.day); if (!w.hidden) w.innerHTML = T('14時の船を待つ');
}
let actL = ''; function hudTick() { $('time').textContent = clockStr(); const l = target ? T(target.l) + (target.sub ? `<small>${T(target.sub)}</small>` : '') : T('近くのものを調べる'); if (l !== actL) { actL = l; $('act').innerHTML = l; $('act').className = target ? '' : 'off'; } }
const act = () => { if (busy || !target || anim > 0 || !S) return; Sfx.on(); target.f(); };

// ───── 光
const SKY = [[0, 0x2a4a86, 0x24406f, 0x10204a, 0x3d5c94, 0x1b2c5a], [5, 0x2a4a86, 0x2d4a80, 0x182a50, 0x54689a, 0x1b2c5a], [6, 0xffc796, 0xa09cbc, 0x74645e, 0xffd8b0, 0x5fa6d8], [7.6, 0xfff0cf, 0x9fc4dc, 0x7a7a5c, 0xc4ecf3, 0x3aa6e0], [15.5, 0xfff0cf, 0x9fc4dc, 0x7a7a5c, 0xc4ecf3, 0x3aa6e0], [17.6, 0xffb066, 0xa88fae, 0x755848, 0xffc48a, 0x5a86c4], [18.9, 0xff6a4a, 0x6d5f96, 0x3f3354, 0xf08a78, 0x33498f], [20, 0x2a4a86, 0x2d4a80, 0x182a50, 0x3d5c94, 0x1b2c5a], [24, 0x2a4a86, 0x24406f, 0x10204a, 0x3d5c94, 0x1b2c5a]];
function light() { const h = (S ? S.hr : 9.2) % 24; let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), c = k => mix3(hex(a[k]), hex(b[k]), t); let sunC = c(1), amb = c(2), gnd = c(3), fog = c(4), top = c(5); const day = h > 5 && h < 19.4, th = day ? (h - 5) / 14.4 * PI : PI * .35; const st = S?.stormNow ? clamp((S.hr - 19) / 2, 0, 1) * clamp((29 - S.hr) / 2, 0, 1) : S?.day === 6 ? .3 : 0; const g = [.32, .38, .45]; sunC = mix3(sunC, [.2, .25, .35], st * .8).map(v => v * v * .98); fog = mix3(fog, g, st * .75); top = mix3(top, [.16, .2, .28], st * .8); const fl = st > .8 && Math.sin(T0 * 1.3) > .985 ? 1.6 : 0; amb = amb.map(v => v * v * .86 + .035 + fl); return { sunC, amb, gnd: gnd.map(v => v * v * .9), fog, top, st, sun: V.nor([-Math.cos(th) * .8, Math.max(.32, Math.sin(th)), .5]) }; }

// ───── 描く
let cam = null; const flameN = [];
function person(L, m, x, z, f, w, sw, y = ground(x, z)) { y = Math.max(y, sea() - .3); const b = Math.abs(Math.sin(w)) * .05 * sw, base = M4.trs(x, y + b, z, f), s = Math.sin(w) * .75 * sw; L.push([m.b, base, x, z]); const add = (g, px, py, rx, rz = 0) => L.push([g, M4.mul(base, M4.trs(px, py, 0, 0, 1, rx, rz)), x, z]); add(m.l, -.11, .42, s); add(m.l, .11, .42, -s); const up = m === Mo.me && anim > 0 ? -2.2 * Math.sin(anim / .4 * PI) : 0; add(m.a, -.25, .84, -s + up, -.22); add(m.a, .25, .84, s + up, .22); }
function frame(dt) {
  T0 += dt; const F = light(), L = terr.map(m => [m]); F.T = T0; F.W = 1 + F.st * 3.2; F.sea = sea(); F.rain = S?.stormNow ? F.st * .42 : 0; F.fogD = .0105 + F.st * .008; F.deep = hex(0x0b7fae); F.shal = hex(0x4fdcd8); F.fire = [0, -99, 0, 0]; terr[1] && (L[1][5] = 1);
  const camp = S?.camp, sleep = S && S.hr > 20 && S.hr < 29.6;
  for (const n of W.nodes) { const l = S ? S.left[n.i] : n.left; let m = Mo[n.t]; if (!l) { m = Mo[n.t + '0']; if (!m) continue; } if (camp && Math.hypot(n.x - camp.x, n.z - camp.z) < 1.6) continue; if (n.shake > 0) n.shake -= dt * 3; const sh = n.shake > 0 ? Math.sin(n.shake * 22) * .06 * n.shake : 0; L.push([m, M4.trs(n.x, n.y - .04, n.z, n.ry, n.s, sh, sh), n.x, n.z]); }
  for (let i = 0; i < 6; i++) { const x = ((i * 31 + T0 * (.5 + F.st * 2)) % 170) - 85, dk = 1 - F.st * .6; L.push([Mo.cloud, M4.trs(x, 19 + i % 3 * 3, -48 - i % 2 * 14, 0, 1.3 + i % 3 * .3), undefined, 0, .35 * dk, 1]); }
  L.push([Mo.parrot, M4.trs(W.parrot[0], W.h(...W.parrot) + 1.36, W.parrot[1], .4 + Math.sin(T0) * .3, 1.3, 0, Math.sin(T0 * 3) * .06), W.parrot[0], W.parrot[1]], [Mo.post, M4.trs(W.parrot[0], W.h(...W.parrot), W.parrot[1], 0), W.parrot[0], W.parrot[1]]);
  if (S) {
    if (S.day >= 5 && S.day < 7) for (let i = 0; i < 4; i++) { const s = W.stormW ? -1 : 1; L.push([Mo.puff, M4.trs(s * (58 + i * 4), 15 + i % 2 * 3, -30 + i * 14, 0, [9, 4, 7]), undefined, 0, -.32, 1]); }
    if (camp) { const y = W.h(camp.x, camp.z); L.push([Mo['tent' + camp.lv], M4.trs(camp.x, y, camp.z, 0), camp.x, camp.z]); if (S.it.catch) L.push([Mo.catch, M4.trs(camp.x + 2.4, W.h(camp.x + 2.4, camp.z - .6), camp.z - .6), camp.x, camp.z]); if (S.it.fire) { const fx = camp.x - .2, fz = camp.z + 2.2, fy = W.h(fx, fz); L.push([Mo.fire, M4.trs(fx, fy, fz), fx, fz]); if (S.hr > 17 && F.st < .5) { const k = 1 + Math.sin(T0 * 13) * .12; L.push([Mo.flame, M4.trs(fx, fy + .1, fz, T0 * 3, [k, 1.1 + Math.sin(T0 * 17) * .2, k]), fx, fz, .9, 1]); F.fire = [fx, fy + .7, fz, .9 + Math.sin(T0 * 11) * .12]; } } }
    if (S.bridge) { const b = S.bridge, c = W.cx(b.z), l = W.hw + 1.7, ya = W.h(c - l, b.z), yb = W.h(c + l, b.z), n = Math.max(4, b.n); for (let i = 0; i < n; i++) for (const o of [-.45, 0, .45]) { const u = (i + .5) / n, x = c - l + u * 2 * l; L.push([Mo.log, M4.trs(x, mix(ya, yb, u) - .02, b.z + o, 0, [2 * l / n * .98, 1.35, 1.35], 0, Math.atan2(yb - ya, 2 * l)), x, b.z]); } for (let i = 1; i <= b.s; i++) { const x = c - W.hw + 2 * W.hw * i / (b.s + 1), y = W.h(x, b.z); L.push([Mo.pile, M4.trs(x, y, b.z, 0, [1, Math.max(.5, mix(ya, yb, .5) - y - .1), 1.3]), x, b.z]); } }
    if (S.raft) { const [x, z] = raftPos(); L.push([Mo.raft, M4.trs(x, F.sea + .04 + Math.sin(T0 * 1.4) * .03, z, 0, 1, 0, Math.sin(T0) * .03), x, z]); }
    for (const s of S.sig) { const y = W.h(s.x, s.z); if (s.k === 'sos') L.push([Mo.sos, M4.trs(s.x, y + .05, s.z), s.x, s.z]); else if (s.k === 'flag') L.push([Mo.flag, M4.trs(s.x, y, s.z, Math.sin(T0 * 2) * .2, 1.25), s.x, s.z]); else { L.push([Mo.fire, M4.trs(s.x, y, s.z, 0, 1.3), s.x, s.z], [Mo.flame, M4.trs(s.x, y + .1, s.z, T0 * 3, 1.2), s.x, s.z, .9, 1]); for (let i = 0; i < 8; i++) { const u = (T0 * .16 + i / 8) % 1; L.push([Mo.puff, M4.trs(s.x + u * u * 3 * (W.stormW ? 1 : -1), y + 1 + u * 11, s.z + Math.sin(i * 2) * .3, i, .3 + u * 1.25), s.x, s.z, .1, 1]); } } }
    if (!sleep) { person(L, Mo.me, S.x, S.z, face, walk, Math.min(1, Math.hypot(...mv)) * (busy ? 0 : 1), S.raft?.t !== undefined ? F.sea + .2 : undefined); for (const k in npc) { const p = npc[k], d = dist([p.x, p.z]); const f = d < 5 ? Math.atan2(S.x - p.x, S.z - p.z) : S.day === 4 && !S.q.done ? (k === 'ミナ' ? -1.4 : 1.4) : Math.sin(T0 * .3 + p.x) * .8; p.f += Math.atan2(Math.sin(f - p.f), Math.cos(f - p.f)) * Math.min(1, dt * 6); person(L, k === 'ミナ' ? Mo.mina : Mo.taku, p.x, p.z, p.f, T0 * 5, S.day === 4 && !S.q.done ? .35 : 0); } }
    if (target && !busy) L.push([Mo.mark, M4.trs(target.p[0], target.p[1] + .5 + Math.sin(T0 * 4) * .12, target.p[2], T0 * 2, 1.2), target.p[0], target.p[2], .5, 1]);
  } else { const [x, z] = W.start; person(L, Mo.me, x, z, Math.sin(T0 * .5) * .3, T0 * 4, .15); person(L, Mo.mina, x - 1.3, z + .3, .3, T0 * 4 + 1, .12); person(L, Mo.taku, x + 1.3, z + .2, -.3, T0 * 4 + 2, .12); }
  if (shipOn) L.push([Mo.ship, M4.trs(shipOn.x, F.sea - .5 + Math.sin(T0) * .1, shipOn.z, 0, 1.1, Math.sin(T0 * .9) * .02), shipOn.x, shipOn.z]);
  // カメラ
  const por = innerHeight > innerWidth; F.fov = por ? .95 : .72; let t, e;
  if (cine) { cine.a += cine.spin * dt; t = cine.t; e = [t[0] + Math.sin(cine.a) * cine.d, t[1] + cine.h, t[2] + Math.cos(cine.a) * cine.d]; }
  else if (!S) { const [x, z] = W.start, y = W.h(x, z), a = Math.sin(T0 * .12) * .16; t = por ? [x, y + 1.05, z] : [x - 3.4, y + 1.2, z]; const d = por ? 8.4 : 8.6; e = [t[0] + Math.sin(a) * d, y + 2.5, t[2] + Math.cos(a) * d]; }
  else { const y = ground(S.x, S.z); t = [S.x, y + .9, S.z - 1.2]; e = [S.x, y + 11.4, S.z + 12.4]; }
  if (!cam) cam = { t: [...t], e: [...e] }; const k = fast ? 1 : 1 - Math.exp(-dt * (cine ? 2.2 : 6)); for (let i = 0; i < 3; i++) { cam.t[i] += (t[i] - cam.t[i]) * k; cam.e[i] += (e[i] - cam.e[i]) * k; } cam.e[1] = Math.max(cam.e[1], W.h(cam.e[0], cam.e[2]) + .8);
  F.tgt = cam.t; F.eye = cam.e; F.focus = [cam.t[0], cam.t[1], cam.t[2] - 3]; const dy = cam.e[1] - cam.t[1], dh = Math.hypot(cam.e[0] - cam.t[0], cam.e[2] - cam.t[2]); F.pit = -Math.atan2(dy, dh) / F.fov * 1 ; E.render(F, L);
  if (S && noise) noise.gain.value = meta.snd ? .035 + F.st * .16 : 0;
  for (const g of $('tags').children) { const k = g.dataset.k, p = k === 'ford' ? [W.cx(W.ford), W.ford] : W[k], d = S ? dist(p) : 99, q = !busy && !cine && d < 15 && d > 2.8 && E.project([p[0], W.h(...p) + 2.4, p[1]]); g.style.display = q && q[1] > innerHeight * .3 ? '' : 'none'; if (q) g.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%)`; }
}
function update(dt) {
  if (anim > 0) anim -= dt; if (!S || cine) return; if (document.visibilityState === 'visible') S.play += dt; if (busy) return;
  const l = Math.hypot(...mv); if (l > .12 && anim <= 0) {
    const sp = 5.4 * Math.min(1, l), f = Math.atan2(mv[0], mv[1]); face += Math.atan2(Math.sin(f - face), Math.cos(f - face)) * Math.min(1, dt * 14); walk += dt * 11 * Math.min(1, l); S.hr += dt * 1.5 / 60; const nx = S.x + mv[0] / l * sp * dt, nz = S.z + mv[1] / l * sp * dt;
    if (okAt(nx, S.z) || ground(nx, S.z) > ground(S.x, S.z)) S.x = nx; if (okAt(S.x, nz) || ground(S.x, nz) > ground(S.x, S.z)) S.z = nz;
    const push = (x, z, r) => { const d = Math.hypot(S.x - x, S.z - z); if (d < r && d > .001) { S.x = x + (S.x - x) / d * r; S.z = z + (S.z - z) / d * r; } }; for (const n of W.nodes) if (S.left[n.i] || n.t === 'tree') if (['tree', 'coco', 'rock', 'banana', 'vine'].includes(n.t)) push(n.x, n.z, n.t === 'rock' ? .85 : .5); push(...W.spring, 1.9); push(...W.ants, .8); push(...W.parrot, .5); for (const k in npc) push(npc[k].x, npc[k].z, .6); if (S.camp) push(S.camp.x, S.camp.z, 1.3); push(...W.hut, 1.7);
  }
  for (const k of ['spring', 'pond', 'hut', 'look', 'parrot', 'ants']) if (!S.disc[k] && dist(W[k]) < 6.5) see(k); if (!S.disc.ford && dist([W.cx(W.ford), W.ford]) < 7) see('ford');
  if (S.solved.w !== 1 && S.day === 1 && drink() >= 3) S.solved.w = 1; if (S.day === 2 && S.inv.food >= 6) S.solved.f = 1; crossed(); target = find(); hudTick();
  if (S.day >= 7 && S.hr >= 14 && S.shipDay !== S.day) { shipPass(); return; } if (S.hr >= 19) night();
}

// ───── 操作
const cv = $('cv'), keys = {}; let pid = null, ox = 0, oy = 0;
cv.addEventListener('pointerdown', e => { Sfx.on(); if (busy || !S || pid !== null) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch { } ox = e.clientX; oy = e.clientY; const s = $('stick'); s.hidden = false; s.style.left = ox + 'px'; s.style.top = oy + 'px'; s.firstElementChild.style.transform = ''; });
cv.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; let x = (e.clientX - ox) / 52, y = (e.clientY - oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } mv = [x, y]; $('stick').firstElementChild.style.transform = `translate(${x * 46}px,${y * 46}px)`; });
const up = e => { if (e.pointerId !== pid) return; pid = null; mv = [0, 0]; $('stick').hidden = true; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, up);
const kv = () => { const k = a => a.some(x => keys[x]) ? 1 : 0; mv = [k(['ArrowRight', 'd']) - k(['ArrowLeft', 'a']), k(['ArrowDown', 's']) - k(['ArrowUp', 'w'])]; };
addEventListener('keydown', e => { if (!S || busy) return; if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); act(); return; } if (/^Arrow|^[wasd]$/.test(e.key)) { keys[e.key] = 1; kv(); e.preventDefault(); } }); addEventListener('keyup', e => { if (keys[e.key]) { delete keys[e.key]; if (pid === null) kv(); } }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; mv = [0, 0]; });
$('act').onclick = act; $('bmap').onclick = showMap; $('bhint').onclick = hint; $('bmake').onclick = make; $('menu').onclick = menu; $('wait').onclick = async () => { if (busy) return; const i = await say('ミナ', S.sig.length || S.radio ? '船の時間まで待つ？ 合図のじゅんびは、これでいい？' : 'まだ合図がないよ。このまま船を待つ？', ['船を待つ', 'まだじゅんびする']); if (i === 0) { S.hr = Math.max(14, S.hr); shipPass(); } };

// ───── タイトル
function titleOn() { save(); S = null; cine = null; shipOn = null; cam = null; target = null; busy = 0; $('dlg').hidden = true; $('hud').hidden = true; $('title').hidden = false; labels(); const s = load(KEY); $('cont').hidden = !s; if (s) $('cont').innerHTML = T(`${s.day}日目の続きから（${s.grade}年生）`); $('new').innerHTML = T('新しい島へ行く'); $('grades').innerHTML = [1, 2, 3, 4, 5, 6].map(g => `<button data-g="${g}" aria-pressed="${g === meta.grade}" aria-label="${g}年生">${g}</button>`).join(''); }
$('grades').onclick = e => { const g = e.target.dataset.g; if (!g) return; meta.grade = +g; meta.ruby = null; saveMeta(); rubyOn = meta.grade <= 4; rcache.clear(); titleOn(); };
function enter(st) { Sfx.on(); $('title').hidden = true; $('hud').hidden = false; cam = null; busy = 0; boot(st); rubyOn = meta.ruby ?? S.grade <= 4; hud(); }
$('new').onclick = async () => { if (load(KEY)) { const i = await say('', '今の島の記録は消えて、新しい島になります。', ['新しい島へ行く', 'もどる'], true); if (i) return; } enter(fresh(1 + Math.random() * 1e6 | 0, meta.grade)); morning(); };
$('cont').onclick = () => { const s = load(KEY); if (s) { enter(s); toast(`${s.day}日目の続きから`); } }; $('parent0').onclick = () => dash();
$('worlds').onclick = () => { panel(`<button class="x" id="cx">${T('とじる')}</button><h2>${T('15の世界')}</h2><p class="s">${T('今遊べるのは無人島。発明、推理、けんかの解決など、ほかの世界の要素も島の中に入っています。')}</p><ul class="wl">${WORLDS.map(w => `<li class="${w[2] ? 'on' : ''}"><span>${T(w[0])}<small>${w[1]}</small></span>${w[2] ? T('遊べます') : 'これから'}</li>`).join('')}</ul>`, true); $('cx').onclick = close; };
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); setInterval(() => { if (S && !busy) save(); }, 8000);

try {
  E = new Engine(cv); Mo = buildModels(E); W = new World(20261224); terr = W.terrain(E); W.nodes.forEach((n, i) => n.i = i); E.heights((x, z) => W.h(x, z)); rubyOn = meta.ruby ?? meta.grade <= 4; titleOn();
  let last = performance.now(); const loop = n => { if (window.__hold) return; const dt = Math.min(.05, (n - last) / 1000); if (n - last > 34) { if (++slow > 45 && E.dpr > .8) { E.dpr = Math.max(.8, E.dpr * .8); slow = 0; } } else slow = Math.max(0, slow - 1); last = n; if (document.visibilityState === 'visible') { update(dt); frame(dt); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
} catch (e) { console.error(e); $('title').querySelector('p').textContent = 'この端末では3D画面を表示できませんでした。別のブラウザでお試しください。'; }
window.GWK = { get S() { return S; }, get W() { return W; }, get busy() { return busy; }, get target() { return target; }, frame, update, enter, fresh, morning, night, shipPass, goals, find, set fast(v) { fast = v; }, sheltered, npc, mv: v => mv = v, make, dash, question, act, hud, sigScore, set hrs(v) { S.hr = v; } };
}
