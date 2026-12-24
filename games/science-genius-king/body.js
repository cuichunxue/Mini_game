'use strict';
/* HUMAN BODY KING：赤血球になって血管を進み、手がかりを集めて、なぞを解く */
const CASES = [
  { t: 'ドキドキの真犯人', q: '走ると、心臓がドキドキするのはなぜ？', org: '筋肉', oc: '#d9534a',
    clue: ['走っている筋肉は、ふだんよりずっと多くの酸素を使っていた。', '心臓が1分間に打つ回数は、70回くらいから140回くらいにふえていた。', '呼吸の回数もふえ、肺で酸素を急いで取り入れていた。'],
    g: [['酸素をもらえるのは？', '肺', '胃', 0, '酸素は、肺で空気から血液に入る。'], ['走る足へ行こう。どっち？', '筋肉へ', '胃へ', 0, '体を動かすのは筋肉。']],
    a: ['心臓がつかれて、さぼっているから', '筋肉に、酸素をたくさん運ぶため', '血液の量が急に2倍になったから'], y: '運動すると筋肉が酸素をたくさん使う。だから心臓は速く動いて、血液をどんどん送り出す。' },
  { t: '止まった血のなぞ', q: 'ひざをすりむいた。でも血は自然に止まった。なぜ？', org: '皮ふ', oc: '#e8a07c',
    clue: ['傷ついた血管のかべに、小さな「血小板」が集まっていた。', '細い糸のようなものが、あみのように広がっていた。', 'あみに赤血球がからまり、かたまって「ふた」になっていた。'],
    g: [['全身へ血液を送り出す血管は？', '静脈', '動脈', 1, '心臓から出る血液が通るのが動脈。もどる血液が通るのが静脈。'], ['血液を送り出すポンプは？', '心臓', '肝臓', 0, '心臓がちぢんだり広がったりして、血液を送る。']],
    a: ['血液がなくなったから', '血小板と糸のあみが、傷をふさいだから', '皮ふが血液を吸いこんだから'], ok: 1, y: '血小板が集まり、糸のあみ（フィブリン）が血液を固める。かわいたものが「かさぶた」。' },
  { t: '消えたおにぎり', q: '食べたおにぎりの養分は、どこで体に入った？', org: '小腸', oc: '#f0a3a0',
    clue: ['胃の中では、食べ物がまだドロドロのままだった。', '小腸の内がわには、とても小さな出っぱり（じゅう毛）がびっしり。', '小腸を通った後の血液には、養分がふえていた。'],
    g: [['酸素を受け取る場所は？', '小腸', '肺', 1, '酸素は肺、養分は小腸から血液に入る。'], ['口から入った食べ物の通り道は？', '口→胃→小腸', '口→肺→小腸', 0, '食べ物は、口→食道→胃→小腸→大腸と進む。']],
    a: ['胃で、すべて血液に入った', '大腸で、初めて消化された', '小腸のじゅう毛から、血液に入った'], ok: 2, y: '食べ物は消化されて小さくなり、おもに小腸のじゅう毛から血液に入る。' },
  { t: 'いらない物を追え', q: '体の中のいらない物は、どこで取りのぞかれる？', org: 'じん臓', oc: '#a8504a',
    clue: ['こしの少し上、背中がわに、ソラマメの形の臓器が2つあった。', 'そこを通った後の血液は、いらない物がへっていた。', 'こし取られた物は「にょう」になり、ぼうこうへ流れていた。'],
    g: [['すう息より、はく息に多いのは？', '二酸化炭素', '酸素', 0, '二酸化炭素は肺から出る。ほかのいらない物は、別の臓器がこし取る。'], ['ソラマメの形の臓器は？', '胃', 'じん臓', 1, 'じん臓は、背中がわに左右1つずつある。']],
    a: ['じん臓が、血液からこし取る', '心臓が、血液を洗う', '脳が、いらない物を集める'], ok: 0, y: 'じん臓は、血液のいらない物と余分な水をこし取って、にょうを作る。' },
  { t: 'ばいきん事件', q: '傷口に入った細菌が、へっていた。だれのしわざ？', org: '指先', oc: '#e6947a', germ: 1,
    clue: ['細菌のまわりに、赤血球より大きくて白っぽい細胞が集まっていた。', 'その細胞は形を変えながら、細菌を包みこんでいた。', '包みこまれた細菌は、しばらくすると分解されていた。'],
    g: [['酸素を運ぶのは？', '白血球', '赤血球', 1, '赤血球の中のヘモグロビンが、酸素と結びつく。'], ['肺からもどった血液は、どこへ？', '心臓', '小腸', 0, '肺で酸素をもらった血液は、心臓にもどってから全身へ出る。']],
    a: ['赤血球が、細菌に酸素をあげた', '白血球が、細菌を包んで分解した', '血小板が、細菌を外へ投げた'], ok: 1, y: '白血球は、体に入った細菌などから体を守る。血液の中には、いろいろな仕事の細胞がいる。' }
];
CASES[0].ok = 1;

const Body = (() => {
  let S = null;
  const SEG = { v: ['静脈', '#7a2438', '#5a1a30'], l: ['肺', '#f08fa0', '#ffd0d6'], h: ['心臓', '#c22f3c', '#8a1f30'], a: ['動脈', '#e0453f', '#b32a35'] };
  function start(i, cb) {
    const c = CASES[i]; let z = 0; const seg = [], ob = [], put = (k, d, x, y, o = {}) => ob.push({ k, d, x, y, ...o }), add = (k, len, nm, col, col2) => { const [n, a, b] = SEG[k] || [nm, col, mixc(col, '#000000', .3)]; seg.push({ k, a: z, b: z + len, n: nm || n, c: a, c2: b }); z += len };
    const ring = (n, s, k, a0, gap) => { for (let j = 0; j < n; j++) { const a = a0 + j * .42, R = 1.35; put(k, s + j * gap, Math.cos(a) * R, Math.sin(a) * R) } };
    add('v', 46); ring(5, 14, 'co2', .5, 3.4); put('gate', 45, 0, 0, { g: 0 });
    add('l', 64); ring(8, 58, 'o2', 2, 3.2); ring(6, 88, 'o2', 5, 3);
    add('h', 34); add('a', 84); put('clue', 156, .9, .3, { i: 0 }); for (let j = 0; j < 7; j++) put(j % 3 === 2 || !c.germ && j % 2 ? 'wall' : 'germ', 168 + j * 7.5, Math.cos(j * 2.2 + i) * 1.25, Math.sin(j * 2.2 + i) * 1.25); put('gate', 226, 0, 0, { g: 1 });
    add('o', 92, c.org, c.oc); ring(6, 240, 'cell', 1 + i, 5.2); put('clue', 276, -.8, .5, { i: 1 }); ring(4, 284, 'cell', 4 + i, 5); put('clue', 308, .6, -.6, { i: 2 });
    S = { i, c, seg, ob, len: z, d: 0, x: 0, y: 0, tx: 0, ty: 0, o2: 0, co2: 0, del: 0, clue: [], hurt: 0, sp: 9, slow: 0, cb, msg: '', mt: 0, on: 1, bonk: 0, wrong: 0, pop: [] };
    say(`${c.org}へ酸素を届けよう。指でスライドして動く。`, 4); return S;
  }
  const say = (t, s = 3.2) => { S.msg = t; S.mt = s; S.cb('msg', t) };
  function step(dt) {
    if (!S || !S.on) return; const s = S; const g = s.ob.find(o => o.k === 'gate' && !o.done && o.d > s.d), near = g && g.d - s.d < 24; if (near && !g.said) { g.said = 1; s.cb('gate', s.c.g[g.g]) }
    const beat = 1 + .28 * Math.max(0, Math.sin(s.d * .5)); const tgt = s.slow > 0 ? 3.4 : near ? 5 : 9.5; s.slow -= dt; s.sp += (tgt - s.sp) * Math.min(1, dt * 3); s.d += s.sp * beat * dt; s.bonk = Math.max(0, s.bonk - dt * 2);
    s.tx = cl(s.tx, -1.9, 1.9); s.ty = cl(s.ty, -1.6, 1.6); const k = Math.min(1, dt * 9); s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; if (s.mt > 0) { s.mt -= dt; if (s.mt <= 0) s.cb('msg', '') }
    for (const o of s.ob) {
      if (o.done || o.d > s.d + .2) continue; o.done = 1; const near = Math.hypot(o.x - s.x, o.y - s.y);
      if (o.k === 'gate') { const q = s.c.g[o.g], pick = s.x < 0 ? 0 : 1; if (pick === q[3]) { s.cb('good'); say('正かい！ ' + q[4], 4) } else { s.wrong++; s.cb('bad'); s.bonk = 1; o.done = 0; o.said = 0; for (const m of s.ob) if (!m.done && m !== o && m.d > s.d) m.d += 26; for (const m of s.seg) { if (m.b >= o.d) m.b += 26; if (m.a > o.d) m.a += 26 } s.len += 26; o.d += 26; say('そっちじゃなかった。' + q[4], 4) } s.cb('gate', null); continue }
      if (near > (o.k === 'clue' ? 1.5 : o.k === 'cell' ? 1.05 : .85)) continue;
      if (o.k === 'o2' && s.o2 < 10) { s.o2++; o.hit = 1; s.cb('get') } else if (o.k === 'co2') { s.co2++; o.hit = 1 } else if (o.k === 'cell') { if (s.o2 > 0) { s.o2--; s.del++; o.fed = 1; s.cb('get') } else say('酸素がない！ 肺でもっと集めよう。', 2) }
      else if (o.k === 'clue') { s.clue.push(o.i); o.hit = 1; s.slow = 2.6; s.cb('good'); say('手がかり：' + s.c.clue[o.i], 5) } else { s.bonk = 1; s.hurt++; if (s.o2 > 0) s.o2--; s.cb('bad'); say(o.k === 'germ' ? '細菌にぶつかった！ 酸素を1つ落とした。' : 'かべの出っぱりにぶつかった！', 2) }
      s.cb('hud');
    }
    const q = s.seg.find(q => s.d < q.b); if (q && q !== s.cur) { s.cur = q; s.cb('seg', q.n); if (q.k === 'l') { s.co2 = 0; say('肺だ！ 青い酸素を集めよう。二酸化炭素は外へ。', 3.4) } if (q.k === 'h') say('心臓が、血液を全身へ送り出す！', 3); if (q.k === 'o') say(`${q.n}に着いた！ 細胞の輪をくぐって酸素を届けよう。`, 3.6) }
    if (s.d >= s.len - 6) { s.on = 0; s.cb('end') }
  }
  function draw(T) {
    const s = S, d = s.d, cur = s.cur || s.seg[0], bx = Math.sin(d * .021) * .0022, by = Math.cos(d * .017) * .0015; const lung = cur.k === 'l';
    G.begin({ top: mixc(cur.c, '#ffffff', .2), bot: mixc(cur.c2, '#000000', .15), fogC: mixc(cur.c, '#000000', .25), fog: [16, 62], sun: [.2, .7, 1], sunC: [.62, .58, .55], amb: [.62, .56, .58], gnd: [.5, .34, .38], shadow: 0, bend: [bx, by], eye: [s.x * .55, s.y * .5 + 1.15, 5.6], tgt: [s.x * .6, s.y * .5 - .1, -4], fov: G.cv.width < G.cv.height ? 1.35 : 1.05 });
    const pu = 1 + .025 * Math.sin(d * .5); for (const q of s.seg) if (q.b > d - 9 && q.a < d + 75) { let a = Math.max(q.a, d - 9); const b = Math.min(q.b, d + 75); A('tube', 0, 0, -(a - d), 3.35 * pu, 3.35 * pu, b - a, q.c, { g: .5 }); if (q.a > d - 8) for (let k = 0; k < 12; k++) { const u = k / 12 * 6.283; A('sph', Math.cos(u) * 3.3, Math.sin(u) * 3.3, -(q.a - d), 1.1, 1.1, .9, mixc(q.c, '#ffffff', .25)) } }
    for (let i = 0; i < 9; i++) { const z = 3 - (i * 8 + 8 - d % 8), q = s.seg.find(q => d - z < q.b) || cur; A('tor', 0, 0, z, 6.55, 4, 6.55, mixc(q.c, '#ffffff', .16), { rx: 1.5708 }) }
    for (let i = 0; i < 46; i++) { const L = 70, z = ((i * 7.3 - d * .62) % L + L) % L, a = i * 2.4, R = 2.1 + rnd(i) * .75, big = i % 11 === 5; big ? A('sph', Math.cos(a) * R, Math.sin(a) * R, -z + 1, 1.05, 1, 1.05, '#fff1dc', { g: .5 }) : A('rbc', Math.cos(a) * R, Math.sin(a) * R, -z + 1, .7, .7, .7, cur.k === 'v' ? '#8f2233' : '#d92f35', { rx: T * .6 + i, ry: i, g: .6 }) }
    for (const o of s.ob) {
      const z = -(o.d - d); if (z < -62 || z > 1.6 || o.hit) continue; const p = Math.sin(T * 4 + o.d) * .08;
      if (o.k !== 'gate' && z > .8 && o.done) continue; if (o.k === 'o2') { A('sph', o.x - .17, o.y + p, z, .46, .46, .46, '#56b8ff', { e: .55, g: 1 }); A('sph', o.x + .17, o.y + p, z, .46, .46, .46, '#8fd4ff', { e: .55, g: 1 }) } else if (o.k === 'co2') { A('sph', o.x, o.y + p, z, .36, .36, .36, '#3c3f4a', { g: .8 }); for (const k of [-.3, .3]) A('sph', o.x + k, o.y + p, z, .3, .3, .3, '#ff8a5a', { g: .8 }) }
      else if (o.k === 'cell') { A('tor', o.x, o.y, z, 2, 1.6, 2, o.fed ? '#ffe27a' : '#ffb9a0', { rx: 1.57, e: o.fed ? .9 : .25 }); for (let k = 0; k < 6; k++) { const a = k * 1.047; A('sph', o.x + Math.cos(a) * 1.05, o.y + Math.sin(a) * 1.05, z, .5, .5, .4, o.fed ? '#ff9d6a' : '#c98a90', { g: .4 }) } } else if (o.k === 'clue') { A('box', o.x, o.y + p, z, .8, .8, .8, '#ffd91a', { ry: T * 1.5, rx: .4, e: .5, g: 1 }); A('tor', o.x, o.y + p, z, 1.7, .6, 1.7, '#ffffff', { rx: 1.57 + Math.sin(T) * .5, ry: T, e: .8 }); if (z > -40) G.label(o.x, o.y + 1.15, z, '手がかり') }
      else if (o.k === 'germ') { A('sph', o.x, o.y + p, z, .95, .8, .85, '#7fc241', { g: .6 }); for (let k = 0; k < 9; k++) { const a = k * .7 + T; A('cone', o.x + Math.cos(a) * .5, o.y + p + Math.sin(a) * .45, z, .18, .36, .18, '#5a9a2a', { rz: a - 1.57 }) } for (const k of [-.18, .18]) A('sph', o.x + k, o.y + p + .08, z + .4, .16, .2, .08, '#1e2a14') } else if (o.k === 'wall') { const a = Math.atan2(o.y, o.x); for (let k = 0; k < 4; k++) A('sph', Math.cos(a) * (3.1 - k * .55), Math.sin(a) * (3.1 - k * .55), z, 1.5 - k * .22, 1.5 - k * .22, 1.3, '#f2d9a0', { g: .5 }) }
      else if (o.k === 'gate') { const q = s.c.g[o.g]; for (const k of [0, 1]) { const x = k ? 1.55 : -1.55; A('tor', x, 0, z, 2.7, 1.5, 2.7, k ? '#ff8a3d' : '#3f8ff0', { rx: 1.57, e: .55 }); A('cyl', x, 0, z, 2.5, .04, 2.5, k ? '#ffb27a' : '#8fc0ff', { rx: 1.57, a: .28, e: 1 }); if (z > -10) G.label(x * 1.15, k ? -.95 : .95, z, q[1 + k], 'big') } }
    }
    G.push(s.x, s.y, 0, { rx: .55 + (s.ty - s.y) * .3 + s.bonk * Math.sin(T * 30) * .4, rz: (s.x - s.tx) * .5, s: .68 }); const c = mixc('#8c1f33', '#ff3b34', .15 + s.o2 / 8); A('rbc', 0, 0, 0, 1.5, 1.5, 1.5, c, { g: .9, e: .12 }); for (const k of [-.2, .2]) { A('tor', k, .3, .3, .36, .4, .36, '#ffd91a', { rx: .9 }); A('sph', k, .31, .32, .25, .22, .25, '#ffffff'); A('sph', k, .36, .4, .12, .16, .12, '#1c2433') } for (let i = 0; i < s.o2; i++) { const a = i / Math.max(1, s.o2) * 6.283 + T * 1.5; A('sph', Math.cos(a) * .92, .02, Math.sin(a) * .92, .25, .25, .25, '#7fcbff', { e: .7 }) } G.pop();
  }
  return { start, step, draw, get s() { return S }, move(dx, dy) { if (S) { S.tx += dx; S.ty += dy } }, stop() { S = null } };
})();
