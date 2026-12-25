// 経営シミュレーション。画面とは独立した計算だけのファイル（node でもそのまま動く）。
'use strict';
const SIM = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = a => a.reduce((x, y) => x + y, 0), DAYS = 30;
  let rng = Math.random; const rnd = (a, b) => a + rng() * (b - a), pick = a => a[Math.floor(rng() * a.length)];
  // ---- 出店できる場所。t:1日の客数 w:高くても買う度合い e:値段への敏感さ rent:1日の家賃 like:人気の特ちょう lux:高級品の受け入れやすさ
  const LOCAL = {
    hon: { n: '本店', t: 110, w: 1, e: 1.6, rent: 4000, cost: 0, s: '商店街の まん中。はじまりの お店', like: 'fruit', x: 0, z: 1 },
    eki: { n: '駅前店', t: 150, w: 1.02, e: 1.7, rent: 11000, cost: 150, s: '人が とても多い。でも 家賃が高い', like: 'choco', x: 3.2, z: 1 },
    juu: { n: '住宅街店', t: 104, w: 1, e: 1.4, rent: 3000, cost: 110, s: '家族が 何度も 買いに来る', like: 'fruit', x: -3.2, z: 1 },
    sho: { n: '小学校前店', t: 128, w: .88, e: 2.1, rent: 2800, cost: 100, s: '子どもが多い。安いほど よく売れる', like: 'cute', x: -3.2, z: 4.6 },
    kou: { n: '公園前店', t: 112, w: .97, e: 1.6, rent: 3400, cost: 115, s: '休みの日に にぎわう', like: 'fruit', x: 0, z: 4.6 },
    mal: { n: 'モール店', t: 168, w: 1, e: 1.8, rent: 14500, cost: 190, s: '客数は いちばん。家賃も いちばん', like: 'cute', x: 3.2, z: 4.6 },
    dai: { n: '大学前店', t: 124, w: .92, e: 1.9, rent: 4200, cost: 120, s: '新しいものが 大すきな 学生の町', like: 'new', x: -3.2, z: -2.6 },
    byo: { n: '病院前店', t: 96, w: 1.1, e: 1.2, rent: 4600, cost: 125, s: 'おみまいの 上品なケーキが 人気', like: 'rich', x: 0, z: -2.6 },
    kan: { n: '観光地店', t: 118, w: 1.18, e: 1.2, rent: 8800, cost: 165, s: '旅の人は 少し高くても 買う', like: 'rich', x: 3.2, z: -2.6 },
    min: { n: '港町店', t: 106, w: 1.03, e: 1.5, rent: 3600, cost: 118, s: 'さわやかな フルーツが 人気', like: 'fruit', x: 0, z: -6.2 }
  };
  const AREA = {
    hok: { n: '北海道', cap: 45, t: 112, w: 1.02, rent: 4000, cost: 150, like: 'rich', at: [142.8, 43.4] }, toh: { n: '東北', cap: 45, t: 104, w: .97, rent: 3200, cost: 140, like: 'fruit', at: [140.6, 39] },
    kan2: { n: '関東', cap: 130, t: 138, w: 1.06, rent: 8800, cost: 200, like: 'new', at: [139.8, 36] }, chu: { n: '中部', cap: 80, t: 118, w: 1, rent: 5000, cost: 165, like: 'choco', at: [137.4, 35.8] },
    kin: { n: '近畿', cap: 90, t: 128, w: 1, rent: 6400, cost: 180, like: 'cute', at: [135.4, 34.7] }, cgk: { n: '中国地方', cap: 35, t: 106, w: .98, rent: 3400, cost: 145, like: 'fruit', at: [132.8, 34.8] },
    shi: { n: '四国', cap: 25, t: 102, w: .98, rent: 3000, cost: 140, like: 'fruit', at: [133.5, 33.7] }, kyu: { n: '九州・沖縄', cap: 60, t: 114, w: .99, rent: 3900, cost: 150, like: 'cute', at: [130.8, 32.6] },
    fr: { n: 'フランス', cap: 95, t: 112, w: 1.25, rent: 8000, cost: 260, like: 'rich', at: [2.5, 47], over: 1, entry: 6000, lux: 1, s: '高級洋菓子の国。ブランド★4.0以上だと 信用される', need: 'brand', foods: 'マカロンや ミルフィーユは フランス生まれ' },
    us: { n: 'アメリカ', cap: 210, t: 150, w: 1.05, rent: 7200, cost: 240, like: 'big', at: [-98, 39], over: 1, entry: 6000, s: '大きなケーキが 人気。たくさん 作れる力が必要', need: 'big', foods: '感謝祭には 家族で パイを 食べる 地いきが多い' },
    cn: { n: '中国', cap: 230, t: 146, w: 1, rent: 5600, cost: 210, like: 'fruit', at: [110, 33], over: 1, entry: 6000, s: 'とても広い市場。フルーツと おくりものが 人気', need: 'variety', foods: '月をながめる お祭りには 月餅を おくりあう' },
    kr: { n: '韓国', cap: 80, t: 126, w: 1.05, rent: 6400, cost: 210, like: 'cute', at: [127.8, 36.4], over: 1, entry: 4000, s: '流行が 早くかわる。新しい デザインケーキで 勝負', need: 'new', foods: 'お米で作る もちもちの「トック」が 昔から ある' },
    uk: { n: 'イギリス', cap: 85, t: 114, w: 1.1, rent: 7000, cost: 240, like: 'tea', at: [-1.8, 53], over: 1, entry: 5000, s: '午後の お茶に合う チョコや タルトが 人気', need: 'variety', foods: '紅茶と スコーンを 楽しむ 午後のお茶の 習かんが ある' },
    me: { n: '中東', cap: 75, t: 104, w: 1.45, rent: 9000, cost: 300, like: 'rich', at: [50, 25], over: 1, entry: 7000, lux: 1, s: 'おくりもの用の 高級品が よろこばれる', need: 'rich', foods: 'ナツメヤシの実や ナッツの お菓子が 親しまれている' }
  };
  for (const k in AREA) AREA[k].e = AREA[k].e || 1.6;
  const PL = k => LOCAL[k] || AREA[k], isArea = k => !!AREA[k];
  const LIKE = { fruit: 'フルーツ', choco: 'チョコ', cute: 'かわいい見た目', new: '新しい商品', rich: '高級感', big: '大きさ', tea: 'お茶に合う味' };
  // ---- 商品
  const BC = { plain: [70, 235], choco: [92, 285], tart: [82, 265], pink: [84, 262], rainbow: [104, 300] }, TC = { berry: [15, 45], blue: [16, 47], kiwi: [15, 44], orange: [15, 44], choco: [17, 50], whip: [9, 30], candle: [7, 18], star: [8, 24], tree: [9, 26] };
  const GRADE = [{ n: 'お手ごろ', k: .84, v: .84, q: 55 }, { n: 'ふつう', k: 1, v: 1, q: 70 }, { n: '上質', k: 1.36, v: 1.3, q: 83 }, { n: '最高級', k: 2.15, v: 1.85, q: 92 }];
  const evalCake = (d, g) => {
    const T = [1, 1.75, 2.35][d.tiers - 1], b = BC[d.base], n = {}; let c = b[0] * T + 25 * d.amt * T, v = (b[1] + [0, 60, 110, 125][d.amt]) * T;
    d.tops.forEach(t => { const m = n[t.t] = (n[t.t] || 0) + 1; c += TC[t.t][0]; v += TC[t.t][1] * .9 ** (m - 1); }); const kinds = Object.keys(n); v += Math.max(0, kinds.length - 1) * 22;
    const tag = new Set(), fr = sum(['berry', 'blue', 'kiwi', 'orange'].map(k => n[k] || 0)); if (fr > 3) tag.add('fruit'); if (d.base === 'choco' || n.choco) tag.add('choco'); if (['pink', 'sky'].includes(d.cream) || d.base === 'rainbow' || d.base === 'pink' || n.star) tag.add('cute'); if (g > 1) tag.add('rich'); if (d.tiers > 1) tag.add('big'); if (d.base === 'tart' || d.base === 'choco' || d.cream === 'green') tag.add('tea');
    return { c: Math.round(c * GRADE[g].k), v: Math.round(v * GRADE[g].v / 10) * 10, tag: [...tag], kinds: kinds.length };
  };
  const mkItem = (S, n, d, g, o = {}) => { const x = evalCake(d, g); return { id: 'i' + S.nid++, n, d, g, c: x.c, v: x.v, tag: x.tag, q: clamp(GRADE[g].q + (o.q || 0), 0, 96), life: d.base === 'tart' ? 1 : d.amt > 2 ? 1 : d.base === 'choco' ? 3 : 2, uniq: clamp(o.uniq ?? 30, 0, 100), nov: clamp(o.uniq ?? 30, 0, 100), pop: o.pop ?? 1, price: Math.round(x.v / 10) * 10, on: true, age: 0, own: o.own || 0 }; };
  // ---- 段階
  const LV = [
    { n: '人気ケーキ屋', goal: 1, un: '本店の経営', hq: 0, slots: 1 }, { n: '地域チェーン', goal: 3, un: '出店・店長', hq: 3, slots: 2 }, { n: '県内チェーン', goal: 10, un: '商品開発部', hq: 25, slots: 3 }, { n: 'ケーキメーカー', goal: 30, un: '製造工場・全国の地方', hq: 120, slots: 4 },
    { n: '全国チェーン', goal: 100, un: '物流センター', hq: 500, slots: 4 }, { n: '大手企業', goal: 300, un: 'ロボット・本部の組織', hq: 2600, slots: 5 }, { n: 'グローバル企業', goal: 500, un: '海外市場', hq: 8000, slots: 5 }, { n: 'スイーツ帝国', goal: 1000, un: '世界企業ランキング', hq: 14000, slots: 6 }];
  const NEED = [
    S => [['月の利益', S.last ? S.last.prof : 0, 400000, 'yen']],
    S => [['店舗数', stores(S), 3, '店'], ['お客さんの満足度', S.cs, 64, '%'], ['赤字の店', reds(S), 0, '店', 1]],
    S => [['店舗数', stores(S), 10, '店'], ['製品品質', S.q, 74, '点'], ['お客さんの満足度', S.cs, 68, '%']],
    S => [['店舗数', stores(S), 30, '店'], ['従業員の満足度', S.es, 66, '%'], ['利益率', margin(S), 8, '%']],
    S => [['店舗数', stores(S), 100, '店'], ['ブランド', S.brand, 4, '★'], ['食品ロス', loss(S), 8, '%', 1]],
    S => [['店舗数', stores(S), 300, '店'], ['従業員の満足度', S.es, 72, '%'], ['利益率', margin(S), 12, '%']],
    S => [['店舗数', stores(S), 500, '店'], ['ブランド', S.brand, 4.4, '★'], ['進出した海外の国・地域', overs(S), 3, 'か所']],
    S => [['店舗数', stores(S), 1000, '店'], ['総合経営力', score(S).all, 90, '点'], ['会社全体の利益', S.last ? S.last.prof : 0, 1, 'yen'], ['ブランド', S.brand, 4.8, '★'], ['お客さんの満足度', S.cs, 90, '%'], ['従業員の満足度', S.es, 80, '%']]];
  const met = ([, v, g, , less]) => less ? v <= g : v >= g - 1e-9;
  const STRAT = {
    none: { n: 'バランス', s: 'とくに 強みも 弱みも ない' }, low: { n: '低価格', s: '安くすると 客が もっとふえる。ブランドは 上がりにくい' }, high: { n: '高品質', s: '品質が 上がる。材料費が 6%ふえる' }, diff: { n: '差別化', s: '新商品の 人気が 長もち。開発費が 高い' },
    local: { n: '地域特化', s: '場所の 好みに 合うと よく売れる。海外では 弱い' }, auto: { n: '自動化', s: '人件費が 15%へる。従業員の満足度は 下がる' }, world: { n: '世界展開', s: '海外の 客が ふえ、進出費が 安い。国内は 少し弱い' }
  };
  const RIVAL = [
    { id: 'budget', n: 'BUDGET CAKE', k: 'pig', s: '低価格・大量販売', lv: 1, a: 6, m: 760, tip: '値段が 高めの店から 客を とっていく' }, { id: 'royal', n: 'ROYAL CAKE', k: 'king', s: '高級ブランド', lv: 2, a: 3, m: 260, tip: '品質80点未満だと 客を とられやすい' }, { id: 'viral', n: 'VIRAL SWEETS', k: 'cat', s: 'SNS・新商品', lv: 3, a: 4, m: 420, tip: '古い商品ばかりだと 客を とられやすい' },
    { id: 'robot', n: 'ROBOT CAKE', k: 'alien', s: '自動化・低原価', lv: 5, a: 10, m: 640, tip: '1個を 作る費用が 高いと 負けやすい' }, { id: 'global', n: 'GLOBAL CAKE', k: 'frog', s: '世界規模の出店', lv: 6, a: 60, m: 940, tip: '海外で 強い。ブランドで 対抗しよう' }];
  const UP = { oven: { n: 'オーブン', s: ['1日 120個まで', '1日 180個まで', '1日 260個まで'], c: [60, 130] }, show: { n: 'ショーケース', s: ['ふつう', '客が 10%ふえる', '客が 20%ふえる'], c: [45, 100] }, cafe: { n: 'カフェ', s: ['なし', '売上 8%アップ・満足度アップ'], c: [90] }, rest: { n: '休憩室', s: ['なし', '従業員の 満足度アップ'], c: [35] } }, OV = [120, 180, 260];
  const ROLE = { mgr: { n: '店長', s: '売れる数を 予想して 店を回す' }, rd: { n: '商品開発部', s: '品質と 新商品の 成功率を 上げる', lv: 3 }, fac: { n: '生産部', s: '工場の 速さを 上げる', lv: 4 }, log: { n: '物流部', s: '配送費を へらす', lv: 5 }, fin: { n: '経営管理部', s: '本部の費用と 利子を へらす', lv: 3 }, ad: { n: '宣伝部', s: 'ブランドを 上げる', lv: 3 } };
  const PROC = ['混合', '焼成', '装飾', '検査', '包装'], BASE_RATE = [120, 80, 100, 110, 130];
  // ---- 初期状態
  const ring = (t, n, r = .5, i = 0, o = 0) => Array.from({ length: n }, (_, k) => ({ t, i, x: Math.cos(k / n * 6.2832 + o) * r, z: Math.sin(k / n * 6.2832 + o) * r }));
  const CLASSIC = {
    short: { n: 'ショートケーキ', d: { base: 'plain', cream: 'white', amt: 2, tiers: 1, tops: ring('berry', 4, .45) } },
    choco: { n: 'チョコケーキ', lv: 2, d: { base: 'choco', cream: 'choco', amt: 2, tiers: 1, tops: ring('choco', 3, .42) } },
    tart: { n: 'フルーツタルト', lv: 2, d: { base: 'tart', cream: 'white', amt: 1, tiers: 1, tops: [...ring('kiwi', 2, .5), ...ring('orange', 2, .5, 0, 1.57), ...ring('blue', 2, .55, 0, .785)] } } };
  const NAMES = ['ミミ', 'モカ', 'ポン', 'リリ', 'クルミ', 'ソラ', 'ハナ', 'レオ', 'ココ', 'ルル', 'マル', 'チャチャ', 'ノア', 'ベリー', 'トト', 'スズ', 'ラテ', 'ピノ', 'ユズ', 'キナコ'], KIND = ['rabbit', 'cat', 'panda', 'frog', 'pig', 'bear'], SPEC = ['mgr', 'rd', 'fac', 'log', 'fin', 'ad'];
  const person = (S, lv = S.lv) => { const sk = Math.round(clamp(rnd(30, 52) + lv * 3, 20, 80)); return { id: 'p' + S.nid++, n: pick(NAMES), k: pick(KIND), sk, ex: 0, hp: 90, sat: 70, sp: pick(SPEC), wage: Math.round(18 + sk * .22), edu: 0, role: null, at: null }; };
  const mkStore = (k, n = 1, o = {}) => ({ k, n, make: 60, staff: 2, adj: 0, auto: false, up: { oven: 0, show: 0, cafe: 0, rest: 0 }, cs: 62, r: null, hist: [], ...o });
  const fresh = () => { const S = { v: 1, grade: 0, name: 'ケーキ本店', t: 0, lv: 1, cash: 1200000, loan: 0, nid: 1, st: [], items: [], ppl: [], cand: [], brand: 3, cs: 62, es: 66, q: 70, rush: 0, strat: 'none', pol: { pay: 1, rest: 1, ad: 0 }, edu: 0, F: { on: 0, up: [0, 0, 0, 0, 0], h: 1, qc: 0, robot: 0 }, L: { on: 0, truck: 0, cold: 0, route: 0, auto: 0 }, self: 0, riv: {}, last: null, hist: [], ev: null, mod: {}, pend: [], quiz: [0, 0], cleared: 0, awards: 0, res: 0, seen: {}, rescued: 0, acq: {}, med: {}, open1: 0 }; S.st.push(mkStore('hon')); S.items.push(mkItem(S, CLASSIC.short.n, CLASSIC.short.d, 1)); RIVAL.forEach(r => S.riv[r.id] = r.a); return S; };
  // ---- 集計
  const stores = S => sum(S.st.map(s => s.n)), reds = S => sum(S.st.map(s => s.r && s.r.prof < 0 ? s.n : 0)), overs = S => S.st.filter(s => AREA[s.k] && AREA[s.k].over).length, margin = S => S.last && S.last.rev ? S.last.prof / S.last.rev * 100 : 0, loss = S => S.last ? S.last.loss : 0;
  const head = (S, r) => S.ppl.find(p => p.role === r), hk = (S, r) => { const p = head(S, r); return p ? (p.sk + (p.sp === r ? 12 : 0)) / 100 * (.6 + .4 * p.hp / 100) : 0; }, mgrOf = (S, s) => S.ppl.find(p => p.role === 'mgr' && p.at === s.k);
  const month = S => (S.t + 3) % 12 + 1, year = S => Math.floor((S.t + 3) / 12) + 1, season = m => m < 3 || m === 12 ? '冬' : m < 6 ? '春' : m < 9 ? '夏' : '秋';
  const skill = (S, s) => { const m = mgrOf(S, s), b = .42 + S.edu * .07 - S.rush * .5; return clamp(isArea(s.k) ? b + .08 + (m ? m.sk / 500 : 0) : m ? b * .5 + (m.sk + (m.sp === 'mgr' ? 10 : 0)) / 100 * .55 * (.6 + .4 * m.hp / 100) : b, .15, 1); };
  const slots = S => LV[S.lv - 1].slots, menu = S => S.items.filter(i => i.on);
  const qOf = (S, i) => clamp(i.q + (S.acq && S.acq.royal ? 2 : 0) + S.F.qc * 2 * (S.F.on ? 1 : 0) + hk(S, 'rd') * 4 + S.edu * .6 + (S.strat === 'high' ? 4 : 0) - S.rush * 14 + (S.mod.q || 0), 0, 100);
  const bulk = (S, k) => (S.strat === 'high' ? 1.06 : 1) * (S.acq && S.acq.budget ? .97 : 1) * (S.mod.c || 1) * (AREA[k] ? AREA[k].over ? 1 : .82 : 1);
  // ---- 需要：客数 × 値段 × 品質 × ブランド × 季節 × 競合
  const respond = (S, s, i, adj = s.adj) => { const p = PL(s.k), q = qOf(S, i), ref = i.v * p.w * (.79 + .3 * q / 100), x = i.price * (1 + adj / 100) / ref; let e = p.e + .25, f = 1; if (S.strat === 'low' && x < .92) f *= 1.13; const hit = p.like === 'new' ? i.nov > 55 : i.tag.includes(p.like); if (hit) f *= S.strat === 'local' ? 1.24 : 1.13; const m = month(S); if (season(m) === '夏' && i.tag.includes('fruit')) f *= 1.07; if (m === 2 && i.tag.includes('choco')) f *= 1.35; if (m === 12 && i.tag.includes('big')) f *= 1.3; return { x, k: Math.min(2.4, Math.exp(-e * (x - 1))) * f * i.pop * (1 + .16 * i.nov / 100) * (500 / i.v) ** (p.lux ? .85 : 1.2) }; };
  const press = (S, s) => { const M = menu(S), av = M.length ? sum(M.map(i => i.price / i.v)) / M.length : 1, nov = Math.max(0, ...M.map(i => i.nov)), o = {}; for (const r of RIVAL) { if (S.lv < r.lv) continue; let v = .008; if (r.id === 'budget' && av > .94) v = .05; if (r.id === 'royal' && S.q < 80) v = .045; if (r.id === 'viral' && nov < 45) v = .05; if (r.id === 'robot' && !(S.F.robot || S.F.up.filter(Boolean).length > 2)) v = .04; if (r.id === 'global' && AREA[s.k] && AREA[s.k].over) v = S.brand < 4.3 ? .09 : .02; o[r.id] = v * (.8 + S.lv * .08); } return o; };
  const fit = (S, s) => { const a = AREA[s.k]; if (!a || !a.over) return S.strat === 'world' ? .97 : 1; let ok = 1; const M = menu(S); if (a.need === 'brand') ok = S.brand >= 4; if (a.need === 'big') ok = M.some(i => i.tag.includes('big')); if (a.need === 'variety') ok = M.length > 3; if (a.need === 'new') ok = M.some(i => i.nov > 45); if (a.need === 'rich') ok = M.some(i => i.tag.includes('rich')); return (ok ? 1.05 : .74) * (S.acq && S.acq.global ? 1.06 : 1) * (S.strat === 'world' ? 1.12 : S.strat === 'local' ? .93 : 1); };
  const demand = (S, s, adj = s.adj) => {
    const p = PL(s.k), M = menu(S), R = M.map(i => respond(S, s, i, adj)), tot = sum(R.map(r => r.k)); if (!tot) return { D: 0, mix: [], price: 0, c: 0, x: 1 };
    const w = R.map(r => r.k / tot), mean = sum(R.map((r, j) => r.k * w[j])), sat = isArea(s.k) ? 1 - .3 * (s.n / p.cap) ** 2 : 1, sea = [1.02, 1.06, 1, 1, 1.03, .95, .92, .92, .98, 1.03, 1, 1.3][month(S) - 1], ev = S.mod.d || 1, at = S.mod.at && S.mod.at.k === s.k ? S.mod.at.d : 1;
    const D = p.t * mean * (1 + .06 * (M.length - 1)) * (.7 + .1 * S.brand) * (.8 + .2857 * s.cs / 100) * sat * sea * ev * at * (1 + .1 * s.up.show) * fit(S, s) * (1 - sum(Object.values(press(S, s))));
    return { D, mix: w, price: sum(M.map((i, j) => Math.round(i.price * (1 + adj / 100)) * w[j])), c: sum(M.map((i, j) => i.c * w[j])) * bulk(S, s.k), x: sum(R.map((r, j) => r.x * w[j])), life: sum(M.map((i, j) => i.life * w[j])) };
  };
  const wageDay = S => 6000 * [.88, 1, 1.15][S.pol.pay] * [.96, 1, 1.06][S.pol.rest] * (S.strat === 'auto' ? .85 : 1);
  const staffCap = (S, s, n = s.staff) => n * 55 * (.75 + .5 * skill(S, s)) * (isArea(s.k) ? 1.35 : 1) * (S.self ? 1.25 : 1) * [1.06, 1, .97][S.pol.rest] * (S.mod.staff || 1);
  const upMul = s => isArea(s.k) ? s.n * .6 : 1;
  const ship = (S, s) => { const a = AREA[s.k]; if (!a) return 0; if (a.over) return 24; const own = truckCap(S), need = areaNeed(S), k = need ? Math.min(1, own / need) : 0; return (35 * (1 - k)) * (1 - .3 * hk(S, 'log')); };
  const truckCap = S => S.L.on ? S.L.truck * 4000 * (.8 + .2 * S.L.route) * (S.mod.truck || 1) : 0, areaNeed = S => sum(S.st.filter(s => AREA[s.k] && !AREA[s.k].over).map(s => s.n * Math.min(s.make, OV[s.up.oven] * 1.3)));
  const rates = S => BASE_RATE.map((b, i) => Math.round(b * (1 + .5 * S.F.up[i]) * (1 + .25 * hk(S, 'fac')) * (S.F.robot ? 1.5 : 1) * (S.acq && S.acq.robot ? 1.12 : 1))), line = S => Math.min(...rates(S)), facCap = S => S.F.on ? line(S) * 60 * S.F.h * (S.mod.fac || 1) : 0;
  // 1日ぶんの店の結果。make/staff/adj を変えた「もしも」にも使う
  const day = (S, s, o = {}) => {
    const q = { ...s, ...o }, d = demand(S, s, q.adj), D = d.D * (o.noise ?? 1), a = isArea(s.k), sup = a && !AREA[s.k].over ? o.sup ?? 1 : 1, prod = Math.max(0, Math.round(Math.min(q.make, OV[s.up.oven] * (a ? 1.3 : 1)) * sup)), cap = staffCap(S, s, q.staff), sold = Math.round(Math.min(prod, D, cap)), left = prod - sold;
    const keep = clamp([0, 1, .62, .42][Math.round(clamp(d.life, 1, 3))] * (S.L.cold && a ? .6 : 1), .2, 1), waste = left * keep, rev = sold * d.price * (s.up.cafe ? 1.08 : 1), mat = Math.round(sold * d.c), wc = waste * d.c, wage = q.staff * wageDay(S), rent = PL(s.k).rent, del = prod * ship(S, s);
    return { D: Math.round(D), prod, sold, left, waste, miss: Math.max(0, Math.round(D) - sold), cap: Math.round(cap), price: d.price, c: d.c, x: d.x, rev, mat, wc, wage, rent, del, prof: rev - mat - wc - wage - rent - del, load: sold / Math.max(1, cap), mix: d.mix };
  };
  const autoSet = (S, s) => { const m = mgrOf(S, s), sk = skill(S, s), f = demand(S, s).D * (1 + rnd(-1, 1) * .16 * (1 - sk)); s.make = Math.max(10, Math.round(f * 1.02 / 5) * 5); s.make = Math.min(s.make, OV[s.up.oven] * (isArea(s.k) ? 1.3 : 1)); s.staff = 1; while (s.staff < 8 && staffCap(S, s) * .93 < s.make) s.staff++; };
  const canAuto = (S, s) => isArea(s.k) || !!mgrOf(S, s);
  const hqCost = S => (LV[S.lv - 1].hq * 1e4 + Math.max(0, stores(S) - 10) * 15e4) * (1 - .25 * hk(S, 'fin')) + sum(S.ppl.map(p => p.wage * 1e4 * [.88, 1, 1.15][S.pol.pay])) * .5;
  const adCost = S => (S.last ? S.last.rev : 1.5e6) * [0, .01, .02, .035][S.pol.ad];
  // ---- 1か月すすめる
  const step = S => {
    S.st.forEach(s => { if (s.auto && canAuto(S, s)) autoSet(S, s); if (isArea(s.k) && !s.auto) s.staff = Math.max(1, s.staff); });
    const need = areaNeed(S), fc = facCap(S), sup = need ? Math.min(1, fc / need) : 1, T = { rev: 0, mat: 0, wc: 0, wage: 0, rent: 0, del: 0, sold: 0, prod: 0, waste: 0, D: 0, miss: 0 };
    let csw = 0, load = 0, n = 0; const soldBy = {};
    S.st.forEach(s => { const r = day(S, s, { noise: rnd(.95, 1.05), sup }); s.r = r; for (const k in T) T[k] += r[k] * s.n * DAYS; menu(S).forEach((i, j) => soldBy[i.id] = (soldBy[i.id] || 0) + r.sold * r.mix[j] * s.n * DAYS); s.hist.push(Math.round(r.prof * DAYS * s.n)); if (s.hist.length > 6) s.hist.shift(); load += r.load * s.n; n += s.n; });
    load /= n; const M = menu(S), tw = sum(Object.values(soldBy)) || 1; S.q = clamp(sum(M.map(i => qOf(S, i) * (soldBy[i.id] || 0))) / tw - Math.max(0, load - .97) * 40, 0, 100) || S.q; S.sold = soldBy;
    // 従業員の満足度
    const rs = sum(S.st.map(s => s.up.rest * s.n)) / n; const et = clamp(62 + [-20, 0, 13][S.pol.pay] + [-13, 0, 9][S.pol.rest] + S.edu * 1.6 + rs * 7 - Math.max(0, load - .85) * 70 - S.rush * 18 - (S.strat === 'auto' ? 6 : 0) + (S.mod.es || 0), 5, 100); S.es += (et - S.es) * .4;
    // お客さんの満足度
    const novB = Math.max(0, ...M.map(i => i.nov)) / 100; S.st.forEach(s => { const r = s.r, val = clamp(1.6 - r.x, 0, 1), svc = 1 - clamp((r.load - .75) / .4, 0, 1) * .5, mr = r.miss / Math.max(1, r.D); const t = 100 * clamp(.27 * val + .37 * S.q / 100 + .19 * svc + .19 * S.es / 100 + .02 * novB + .03 * s.up.cafe - .3 * mr, 0, 1); s.cs += (t - s.cs) * .5; csw += s.cs * s.n; }); S.cs = csw / n;
    // 会社の費用
    const F = S.F, fab = F.on ? DAYS * (20000 + F.h * 60000 * (F.robot ? .55 : 1) * (S.strat === 'auto' ? .85 : 1)) + Math.min(need, fc) * DAYS * F.qc * 1.2 : 0, trucks = S.L.on ? DAYS * S.L.truck * 40000 * (S.L.auto ? .55 : 1) + 600000 : 0, hq = hqCost(S), ad = adCost(S), int = S.loan * .008 * (1 - .4 * hk(S, 'fin'));
    T.del += trucks; T.fab = fab; T.hq = hq; T.ad = ad; T.int = int; T.extra = S.mod.cash || 0;
    T.op = T.rev - T.mat - T.wc - T.wage - T.rent - T.del - fab - hq - ad; T.prof = T.op - int + T.extra; T.loss = T.prod ? T.waste / T.prod * 100 : 0; T.sup = sup; T.load = load; T.t = S.t; T.stores = n; T.invest = S.inv || 0; T.cash0 = S.cash + T.invest;
    S.cash += T.prof; T.cash = S.cash; T.util = fc ? clamp(need / fc, 0, 1) : clamp(sum(S.st.map(s => s.r.prod / OV[s.up.oven] * s.n)) / n, 0, 1); S.inv = 0; S.last = T;
    const bt = 1 + 4 * clamp((.5 * S.cs / 100 + .29 * S.q / 100 + .09 * novB + .12 * [0, .5, .8, 1][S.pol.ad] + .05 * hk(S, 'ad') - (S.strat === 'low' ? .025 : 0)) * 1.05 + S.awards * .012, 0, 1); S.brand = clamp(S.brand + (bt - S.brand) * .3 + (S.mod.brand || 0), 1, 5);
    M.forEach(i => { i.age++; i.nov = Math.max(5, i.nov - (S.strat === 'diff' ? 3.5 : 6) * (S.acq && S.acq.viral ? .75 : 1)); }); S.items.filter(i => !i.on).forEach(i => i.nov = Math.min(i.uniq * .7, i.nov + 3));
    S.ppl.forEach(p => { const st = p.role === 'mgr' && S.st.find(s => s.k === p.at), l = st && st.r ? st.r.load : .8; p.hp = clamp(p.hp + [-9, 3, 9][S.pol.rest] - Math.max(0, l - .85) * 40 + (p.role ? 0 : 12), 5, 100); p.sat = clamp(p.sat + ([-9, 1, 6][S.pol.pay] + [-6, 0, 4][S.pol.rest] + (p.role === p.sp ? 2 : 0) - (p.hp < 40 ? 8 : 0)) * .6 + (66 - p.sat) * .1, 0, 100); if (p.role) { p.ex++; p.sk = Math.min(98, p.sk + (p.ex % 2 ? .8 : 1.4)); } });
    const quit = S.ppl.filter(p => p.sat < 15); S.ppl = S.ppl.filter(p => p.sat >= 15); S.st.forEach(s => { if (!canAuto(S, s)) s.auto = false; }); S.quit = quit;
    RIVAL.forEach(r => { const pw = clamp(S.t / 58, 0, 1) ** 1.6; S.riv[r.id] = Math.round(r.a + (r.m - r.a) * pw * (S.acq[r.id] ? .8 : 1)); });
    S.rush *= .45; S.mod = S.pend.shift() || {}; S.ev = null; S.t++;
    S.hist.push({ t: S.t, n, prof: Math.round(T.prof), rev: Math.round(T.rev), cash: Math.round(S.cash), cs: Math.round(S.cs), es: Math.round(S.es), q: Math.round(S.q), lv: S.lv, sc: score(S).all }); if (S.hist.length > 240) S.hist.shift();
    S.help = 0; if (S.cash < 0) { const a = Math.ceil((-S.cash + Math.max(6e5, T.rev * .08)) / 1e5) * 1e5; S.loan += a; S.cash += a; S.help = a; S.rescued++; }
    S.cand = [0, 1, 2].map(() => person(S)); return T;
  };
  // ---- 総合経営力 100点
  const score = S => { const L = S.last; if (!L) return { all: 0, p: [0, 0, 0, 0, 0, 0] }; const k = (v, a, b, m) => clamp((v - a) / (b - a), 0, 1) * m; const p = [k(margin(S), 0, 18, 25), k(stores(S) / LV[S.lv - 1].goal, S.lv > 1 ? LV[S.lv - 2].goal / LV[S.lv - 1].goal * .6 : 0, 1, 20), k(S.q, 40, 94, 20), k(S.cs, 40, 90, 15), k(S.es, 35, 82, 10), k(-L.loss, -14, -2.5, 10)].map(v => Math.round(v * 10) / 10); return { all: Math.round(sum(p)), p }; };
  const SCORE = [['収益性', 25], ['成長性', 20], ['製品品質', 20], ['顧客満足度', 15], ['従業員満足度', 10], ['食品ロス削減', 10]];
  // ---- 投資の費用（円）と実行。足りなければ false
  const pay = (S, c) => { if (S.cash < c) return false; S.cash -= c; S.inv = (S.inv || 0) + c; return true; };
  const openCost = (S, k, n = 1) => { const p = PL(k), have = S.st.find(s => s.k === k); return Math.round((p.cost * 1e4 * n + (p.over && !have ? p.entry * 1e4 * (S.strat === 'world' ? .7 : 1) : 0)) * (S.mod.open || 1)); };
  const canOpen = (S, k) => { const a = AREA[k]; if (!a) return S.lv < 2 ? 'Lv.2で 出店できる' : S.st.some(s => s.k === k) ? 'もう お店がある' : ''; if (a.over) return S.lv < 7 ? 'Lv.7で 進出できる' : ''; return S.lv < 4 ? 'Lv.4で 出店できる' : !S.F.on ? '先に 工場を たてよう' : ''; };
  const open = (S, k, n = 1) => { const have = S.st.find(s => s.k === k), a = AREA[k]; if (canOpen(S, k)) return false; if (a) n = Math.min(n, a.cap - (have ? have.n : 0)); if (n < 1 || !pay(S, openCost(S, k, n))) return false; const before = stores(S); if (have) { have.cs = (have.cs * have.n + 60 * n) / (have.n + n); have.n += n; } else S.st.push(mkStore(k, n, { make: 90, auto: !!a, cs: a ? 66 : 62 })); if (before > 5) S.rush = clamp(S.rush + Math.max(0, n / before - .02) * .55, 0, .6); return n; };
  const close = (S, k) => { const s = S.st.find(x => x.k === k); if (!s || k === 'hon') return false; const n = isArea(k) ? Math.min(s.n, Math.max(1, Math.round(s.n * .2))) : 1; S.cash += n * PL(k).cost * 2000; s.n -= n; if (s.n < 1) { S.st = S.st.filter(x => x !== s); S.ppl.forEach(p => { if (p.at === k) { p.role = null; p.at = null; } }); } return n; };
  const upCost = (S, s, u) => { const c = UP[u].c[s.up[u]]; return c ? Math.round(c * 1e4 * upMul(s)) : 0; };
  const upgrade = (S, s, u) => { const c = upCost(S, s, u); if (!c || !pay(S, c)) return false; s.up[u]++; return true; };
  const INV = {
    factory: { n: 'ケーキ工場を たてる', lv: 4, c: () => 12e6, ok: S => !S.F.on, do: S => S.F.on = 1 }, center: { n: '物流センターを たてる', lv: 5, c: () => 25e6, ok: S => !S.L.on, do: S => { S.L.on = 1; S.L.truck = 1; } }, truck: { n: 'トラックを 1台 買う', lv: 5, c: () => 4e6, ok: S => S.L.on && S.L.truck < 24, do: S => S.L.truck++ },
    cold: { n: '冷蔵設備', lv: 5, c: () => 18e6, ok: S => S.L.on && !S.L.cold, do: S => S.L.cold = 1 }, robot: { n: 'ロボット工場', lv: 6, c: () => 12e7, ok: S => S.F.on && !S.F.robot, do: S => S.F.robot = 1 }, autotruck: { n: '自動配送車', lv: 6, c: () => 6e7, ok: S => S.L.on && !S.L.auto, do: S => S.L.auto = 1 }, self: { n: '自動レジ', lv: 6, c: S => 25e4 * stores(S), ok: S => !S.self, do: S => S.self = 1 },
    qc: { n: '品質検査の 強化', lv: 4, c: S => [6e6, 3e7, 9e7][S.F.qc], ok: S => S.F.on && S.F.qc < 3, do: S => S.F.qc++ }, edu: { n: '社員教育', lv: 2, c: S => Math.round(25e4 * (S.edu + 1) * stores(S) ** .85 / 1e4) * 1e4, ok: S => S.edu < 6, do: S => { S.edu++; S.es = Math.min(100, S.es + 2); S.ppl.forEach(p => { p.sk = Math.min(98, p.sk + 4); p.edu++; }); } } };
  const procCost = (S, i) => Math.round(8e6 * 1.9 ** S.F.up[i]), procUp = (S, i) => S.F.up[i] < 6 && pay(S, procCost(S, i)) && !!++S.F.up[i];
  const invest = (S, k) => { const v = INV[k]; return S.lv >= v.lv && v.ok(S) && pay(S, v.c(S)) && (v.do(S), true); };
  const loanMax = S => Math.max(2e6, Math.round((S.last ? S.last.rev : 0) * 1.2 / 1e6) * 1e6);
  const devCost = S => Math.round(25e4 * stores(S) ** .72 * (S.strat === 'diff' ? 1.3 : 1) / 1e4) * 1e4;
  const taste = (S, d, g, like, up = {}) => { const x = evalCake(d, g), bal = clamp(1 - Math.hypot(sum(d.tops.map(p => p.x)), sum(d.tops.map(p => p.z))) / Math.max(1, d.tops.length) * 2, 0, 1); const rd = hk(S, 'rd') * 10; return { taste: Math.round(clamp(GRADE[g].q - 6 + rd + (up.t || 0) + (d.amt === 2 ? 5 : d.amt ? 0 : -14), 5, 100)), look: Math.round(clamp(30 + (up.l || 0) + 18 * bal + 9 * Math.min(3, x.kinds) + Math.min(12, d.tops.length * 1.5) + rd * .5 + (d.tiers - 1) * 4, 5, 100)), cost: Math.round(clamp(100 - (x.c / x.v - .2) * 190, 5, 100)), rare: Math.round(clamp(18 + (up.r || 0) + (d.base === 'rainbow' ? 24 : d.base === 'plain' ? 0 : 10) + (d.cream === 'white' ? 0 : 12) + x.kinds * 8 + (d.tiers - 1) * 8 + rd * .7, 5, 100)), like: like === 'new' || x.tag.includes(like) }; };
  const launch = (S, n, d, g, like, up = {}) => { const t = taste(S, d, g, like, up), it = mkItem(S, n, d, g, { q: (up.t || 0) * .5 + (t.look - 60) * .08, uniq: t.rare + (S.strat === 'diff' ? 12 : 0), pop: clamp(.86 + (t.taste + t.look + (t.like ? 90 : 45)) / 300 * .3, .85, 1.18), own: 1 }); if (menu(S).length >= slots(S)) it.on = false; S.items.push(it); if (S.items.length > 14) { const k = S.items.findIndex(i => !i.on && i !== it); if (k >= 0) S.items.splice(k, 1); } return it; };
  // 企業買収：相手の店の一部と、得意な技術を 受けつぐ
  const PERK = { budget: '材料費 3%ダウン', royal: '品質 ＋2点', viral: '新しさが 長もちする', robot: '工場の速さ 12%アップ', global: '海外の客 6%アップ' };
  const deal = (S, id) => { const room = S.st.filter(s => AREA[s.k] && s.n < AREA[s.k].cap), cap = sum(room.map(s => AREA[s.k].cap - s.n)), n = Math.min(cap, Math.max(5, Math.round(S.riv[id] * .12))); return { n, c: n * 26e5 + 3e8, ok: !S.acq[id] && n > 0 && S.lv >= 6 }; };
  const acquire = (S, id) => { const d = deal(S, id); if (!d.ok || !pay(S, d.c)) return 0; const b = stores(S); let left = d.n, g = 0; while (left > 0 && g++ < 999) for (const s of S.st) if (left > 0 && AREA[s.k] && s.n < AREA[s.k].cap) { s.cs = (s.cs * s.n + 56) / (s.n + 1); s.n++; left--; } S.riv[id] -= d.n; S.acq[id] = 1; S.rush = clamp(S.rush + d.n / b * .6, 0, .6); return d.n; };
  const MEDAL = [['first', 'はじめての 黒字', S => S.last && S.last.prof > 0], ['clean', '1か月 食品ロス 1%以下', S => S.last && S.lv > 1 && S.last.loss <= 1], ['shop3', '3店舗', S => stores(S) >= 3], ['town', '街の 全部の場所に 出店', S => Object.keys(LOCAL).every(k => S.st.some(s => s.k === k))], ['own', 'オリジナル商品を 発売', S => S.res > 0], ['own5', '新商品を 5回 発売', S => S.res > 4], ['q90', '製品品質 90点', S => S.q >= 90], ['cs85', '顧客満足度 85%', S => S.cs >= 85], ['es85', '従業員満足度 85%', S => S.es >= 85], ['fac', '自分の 工場を もつ', S => S.F.on], ['japan', '日本の 全部の地方に 出店', S => Object.keys(AREA).filter(k => !AREA[k].over).every(k => S.st.some(s => s.k === k))], ['route', '配送ルートの 近道を 発見', S => S.L.route > .985], ['prize', '世界ケーキ大会で 入賞', S => S.awards > 0], ['math10', '社長の計算 10問 正解', S => S.quiz[0] >= 10], ['back', 'きんきゅう融資から 黒字に 復活', S => S.rescued > 0 && S.last && S.last.prof > 0 && !S.help], ['world', '海外の 全部の市場に 進出', S => overs(S) >= 6], ['deal', '企業買収に 成功', S => Object.keys(S.acq).length > 0], ['king', '世界1,000店舗', S => stores(S) >= 1000]];
  const medals = S => MEDAL.filter(([k, , f]) => !S.med[k] && f(S)).map(m => { S.med[m[0]] = S.t + 1; return m; });
  const levelUp = S => { if (!S.last || !NEED[S.lv - 1](S).every(met)) return false; if (S.lv === 8) { if (S.cleared) return false; S.cleared = S.t; return 9; } S.lv++; return S.lv; };
  const share = S => { const n = stores(S), r = RIVAL.filter(r => S.lv >= r.lv).map(r => ({ n: r.n, v: S.riv[r.id], k: r.k })); return [...r, { n: 'CAKE EMPIRE', v: n, me: 1 }].sort((a, b) => b.v - a.v); };
  return { clamp, sum, DAYS, LOCAL, AREA, PL, isArea, LIKE, GRADE, evalCake, mkItem, LV, NEED, met, STRAT, RIVAL, UP, OV, ROLE, PROC, BASE_RATE, ring, CLASSIC, person, mkStore, fresh, stores, reds, overs, margin, loss, head, hk, mgrOf, month, year, season, skill, slots, menu, qOf, demand, day, autoSet, canAuto, staffCap, wageDay, ship, truckCap, areaNeed, rates, line, facCap, hqCost, adCost, step, score, SCORE, pay, openCost, canOpen, open, close, upCost, upgrade, INV, procCost, procUp, invest, loanMax, devCost, taste, launch, levelUp, share, press, fit, PERK, deal, acquire, MEDAL, medals, set rng(f) { rng = f; } };
})();
if (typeof module !== 'undefined') module.exports = SIM;
