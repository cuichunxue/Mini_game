// お客様の注文。w = [形, 透明度, グラス, 仕上げ, 早さ] の重み(合計1)
const ORDERS = [
  { id: 'std',   tag: 'おまかせ',     w: [.40, .25, .20, .15, 0], say: 'おまかせで。いちばん良い一杯を。', how: '全体をバランスよく' },
  { id: 'shape', tag: '形にうるさい', w: [.65, .10, .15, .10, 0], say: '形の狂いは、すぐ分かりますよ。', how: '線の近くは「弱」で詰める' },
  { id: 'clear', tag: '透明度重視',   w: [.25, .50, .10, .15, 0], say: '向こうが透けるほど澄んだ氷を。', how: '気泡を残さず、ひびは絶対に入れない' },
  { id: 'gloss', tag: '鏡の艶',       w: [.25, .20, .15, .40, 0], say: '鏡のような艶が見たいのです。', how: '布でじっくり磨き上げる' },
  { id: 'rough', tag: '荒削り好き',   w: [.35, .15, .15, .35, 0], say: '磨きすぎは野暮。刃の跡を残してくれ。', how: '布は使わない。刃の跡を残す' },
  { id: 'small', tag: '小ぶり好き',   w: [.45, .20, .20, .15, 0], say: '手のひらに収まる、小さめがいい。', how: '完成線がひとまわり小さい。深く削る', small: true, upto: 6 },
  { id: 'haste', tag: 'お急ぎ',       w: [.35, .15, .10, .10, .30], say: '次の予定があってね。急いでくれ。', how: '制限時間内に。ピックと「強」が活きる' }
];
let lastOrder = '';
function pickOrder(lv, first) {
  const c = ORDERS.filter(o => o.id !== lastOrder && (o.upto === undefined || lv < o.upto));
  const o = first ? ORDERS[0] : c[Math.random() * c.length | 0]; lastOrder = o.id; return o;
}
const hasteLimit = V => Math.round(V.time * .7);
// 測定値 → [項目名, 点, 重み]
function scoreRows(o, V, m, fit, time) {
  const rough = o.id === 'rough', r = [
    [V.kind, m.shape, o.w[0]], ['透明度', rough ? m.clearRaw : m.clear, o.w[1]], ['グラスとの適合', fit, o.w[2]],
    rough ? ['荒々しさ', clamp(100 - Math.max(0, Math.abs(m.sm - 45) - 5) * 1.7, 0, 100), o.w[3]] : ['滑らかさ', m.sm, o.w[3]]];
  if (o.w[4]) r.push(['早さ', clamp(100 - Math.max(0, time - hasteLimit(V)) / hasteLimit(V) * 140, 0, 100), o.w[4]]);
  return r;
}
const sumRows = r => r.reduce((a, [, v, w]) => a + v * w, 0);
