/* FACTORY KING — 経営シミュレーションエンジン（画面から独立・DOM不使用・シード付き乱数）
   状態 G は素のJSON。流れ: newGame → startMonth → (各社の計画) → resolveMonth → [rescue] → closeMonth → startMonth … */
(function (root) {
const D = typeof module !== "undefined" ? require("./data.js") : root.FKData;
const { W, PRODUCTS, CARDS, CARD, PROD, EVENTS, INCIDENTS, SEGMENTS } = D;
const MONTHS = 36, START_CASH = 1000 * W, MAX_CARDS = 3, WORKER_CAP = 400, WAGE = 20 * W, HIRE = 8 * W, DEP = 60;
CARD.starter = { id: "starter", cat: "equip", cost: 100 * W, fx: { cap: 260 }, n: ["創業時の工作機械", "Founding machine", "创业机床"] };
const EV = Object.fromEntries([...EVENTS, ...INCIDENTS].map(e => [e.id, e]));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const clone = o => JSON.parse(JSON.stringify(o));

// ── 乱数（mulberry32）。状態は G.rng に保存されるので、同じシードと同じ操作なら同じ結果になる
function rnd(G) {
  G.rng = (G.rng + 0x6D2B79F5) | 0;
  let t = G.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const chance = (G, p) => rnd(G) < p;
function pickW(G, list, w) {
  let r = rnd(G) * sum(list, w);
  for (const x of list) if ((r -= w(x)) <= 0) return x;
  return list[list.length - 1];
}

// ── 会社
function newCompany(id, name, ai) {
  return { id, name, ai, cash: START_CASH, debt: 0, ar: 0, cum: 0, nol: 0, credit: 50, workers: 1,
    equip: [{ id: "starter", price: 100 * W, book: 0, dur: 85 }], ins: [], rd: [], tech: [], own: [], temps: [], fails: {}, quit: [],
    mat: { q: 0, cost: 0 }, stock: Object.fromEntries(PRODUCTS.map(p => [p.id, { q: 0, cost: 0 }])),
    contracts: [], hand: [], keep: null, price: Object.fromEntries(PRODUCTS.map(p => [p.id, 1])), alive: true,
    stats: { made: 0, maxDebt: 0, rd: 0, fusion: 0, sales: 0, minCash: START_CASH, loss: 0, claims: 0, util: 0, bestMonth: 0 }, hist: [], last: null };
}
function newGame(seed, name, level) {
  const G = { v: 1, level: level === 1 ? 1 : 2, seed, rng: seed | 0, month: 0, phase: "new", mkt: {}, trend: {}, active: [], pending: null, warn: null, news: [], orders: [], oid: 1, offers: {}, mhist: {}, fallen: [],
    co: [newCompany("you", name || "YOUR COMPANY", null), ...D.RIVALS.map(r => newCompany(r.id, r.short, r.id))] };
  for (const p of PRODUCTS) { G.mkt[p.id] = 1; G.trend[p.id] = 1; G.mhist[p.id] = [1]; }
  // 創業祝いの試作受注：全社が同じ条件で3カ月分を受け持つ
  for (const c of G.co) c.contracts.push({ p: "bolt", left: 900, q: 900, unit: 2500, due: 3, first: 1 });
  return G;
}
const has = (c, id) => c.own.includes(id) || c.tech.includes(id) || c.equip.some(e => e.id === id);
const count = (c, id) => c.equip.filter(e => e.id === id).length;

// 所有カードの効果を合計する。「減」系は掛け算、「点・率」系は足し算
function mods(c) {
  const m = { cap: 0, eff: 0, labor: 1, defect: 1, power: 1, mat: 1, brk: 1, maint: 1, stor: 1, q: 0, deliv: 0, tech: 0, demand: 0, license: 0, rdp: 0, early: 0, rate: 1, limit: 0, guard: 1, supply: 0, rework: 0, upkeep: 0 };
  const add = (fx, noCap) => { for (const k in fx) {
    if (k === "credit") continue;
    if (["labor", "defect", "power", "mat", "brk", "maint", "stor", "rate", "guard"].includes(k)) m[k] *= 1 - fx[k];
    else if (k === "cap" && noCap) m.cap += fx.cap * .4; else m[k] += fx[k];
  } };
  for (const e of c.equip) add(CARD[e.id].fx, e.down);
  for (const id of c.tech) add(CARD[id].fx);
  for (const id of c.own) { const k = CARD[id]; if (k.of && !k.of.every(x => has(c, x))) continue; add(k.fx); m.upkeep += k.upkeep || 0; }
  for (const t of c.temps) add(t.fx);
  m.eff = clamp(m.eff, -.7, 2.2);
  m.quality = m.q >= 0 ? Math.round((48 + 52 * (1 - Math.exp(-m.q / 45))) * 10) / 10 : Math.max(5, 48 + m.q);
  m.defRate = clamp(.085 * m.defect * (1.5 - m.quality / 100), .0008, .2);
  m.techScore = clamp(35 + m.tech, 0, 100);
  return m;
}
const capacity = m => Math.floor(m.cap * .92 * (1 + m.eff));
const equity = c => START_CASH + c.cum;
const debtLimit = c => Math.max(0, Math.round((800 * W + Math.max(0, equity(c)) * .7 + mods(c).limit) * clamp(c.credit / 50, .3, 1.6) / W) * W);
const loanAmount = c => { const room = Math.max(0, debtLimit(c) - c.debt); return room < 50 * W ? 0 : Math.round(Math.min(room, Math.max(300 * W, debtLimit(c) * .3)) / (10 * W)) * 10 * W; };
function unlocked(c, pid, m) {
  const p = PROD[pid]; m = m || mods(c);
  return !c.quit.includes(pid) && m.quality >= p.minQ && p.need.every(t => c.tech.includes(t));
}
const evMul = (G, key, pid) => G.active.reduce((x, a) => { const t = EV[a.id][key]; return t ? x * (t[pid] || t.all || 1) : x; }, 1);
const evNum = (G, key, d = 1) => G.active.reduce((x, a) => EV[a.id][key] ? x * EV[a.id][key] : x, d);
const demandOf = (G, pid) => PROD[pid].demand * G.trend[pid] * evMul(G, "dem", pid) * (1 + G.month * .012);
const priceOf = (G, pid) => PROD[pid].price * G.mkt[pid];
// 1個あたり材料費（イベントによる高騰分は仕入先分散で半減、ヘッジ保険で半額補償）
function matCost(G, c, pid, m) {
  let e = evMul(G, "mat", pid);
  if (e > 1) { if (m.supply) e = 1 + (e - 1) * .5; if (c.ins.includes("iMat")) e = 1 + (e - 1) * .5; }
  return PROD[pid].mat * m.mat * e;
}
const delivery = (G, c, m) => clamp(62 + m.deliv + G.active.reduce((s, a) => s + (EV[a.id].deliv || 0), 0) - c.equip.filter(e => e.down).length * 6 - (c.late || 0), 5, 100);
const scores = (G, c, m) => ({ q: m.quality, d: delivery(G, c, m), t: m.techScore, c: clamp(c.credit, 0, 100) });
const boostDemand = (G, c, m) => 1 + m.demand + (c.own.includes("overseas") ? G.active.reduce((s, a) => s + (EV[a.id].overseas || 0), 0) : 0);

// ── 受注競争。offers: [{who,q,mult,s,b}]。外部の輸入品も競争相手になる
function weight(seg, o) {
  const ps = clamp(100 - (o.mult - .7) * 130, 0, 100);
  const s = seg.w[0] * ps + seg.w[1] * o.s.q + seg.w[2] * o.s.d + seg.w[3] * o.s.t + seg.w[4] * o.s.c;
  return Math.pow(s / 50, 4) * Math.pow(o.mult, -2) * (o.b || 1);
}
function allocate(G, pid, offers) {
  const dem = demandOf(G, pid), got = offers.map(() => 0);
  const tier = PRODUCTS.findIndex(p => p.id === pid), outs = { mult: 1, s: { q: 56 + tier * 4, d: 56, t: 46 + tier * 5, c: 56 }, b: 1.1 + tier * .22 };
  for (const seg of SEGMENTS) {
    let rest = dem * seg.share;
    const wt = offers.map(o => weight(seg, o)), wo = weight(seg, outs);
    for (let r = 0; r < 4 && rest > .5; r++) {
      const open = offers.map((o, i) => o.q - got[i] > .5), tot = wo + sum(wt, w => w) - offers.reduce((s, o, i) => s + (open[i] ? 0 : wt[i]), 0);
      let spill = 0;
      offers.forEach((o, i) => { if (!open[i]) return;
        const a = rest * wt[i] / tot, take = Math.min(a, o.q - got[i]); got[i] += take; spill += a - take; });
      rest = spill;
    }
  }
  return got.map(Math.floor);
}
// 自社の予想受注数（競合は先月と同じ動きをすると仮定）
function expectedOrders(G, c, pid, mult, m) {
  m = m || mods(c);
  const off = (G.offers[pid] || []).filter(o => o.who !== c.id);
  const me = { who: c.id, q: 1e9, mult, s: scores(G, c, m), b: boostDemand(G, c, m) };
  return allocate(G, pid, [me, ...off])[0];
}

// ── カード
function drawable(G, c, k) {
  if (k.special || k.always || k.cat === "fusion" || k.cat === "ins") return false;
  if (k.cat === "equip") return count(c, k.id) < (k.multi || 1);
  if (k.cat === "rd") return !c.tech.includes(k.id) && !c.rd.some(r => r.id === k.id) && k.months < MONTHS - G.month + 1;
  return k.repeat || !c.own.includes(k.id);
}
function drawHand(G, c) {
  if (G.month === 1 && !c.rerolled) { c.hand = ["qc", "conveyor", "light", "fine", "process", "measure"]; return; }
  const pool = CARDS.filter(k => drawable(G, c, k) && k.id !== c.keep), hand = [];
  if (c.keep && drawable(G, c, CARD[c.keep])) hand.push(c.keep);
  const take = (cat) => { const l = pool.filter(k => (!cat || k.cat === cat) && !hand.includes(k.id)); if (l.length) hand.push(pickW(G, l, k => k.cost <= c.cash ? 3 : 1).id); };
  take("equip"); take("rd"); take("rd"); take("kaizen"); take("kaizen"); take();
  while (hand.length < 6 && hand.length < pool.length) take();
  const extra = CARDS.filter(k => k.cat === "fusion" && !c.own.includes(k.id) && k.of.every(x => has(c, x))).map(k => k.id);
  if (G.fallen.some(f => !f.taken)) extra.push("acquire");
  c.hand = [...extra, ...hand.slice(0, 6)];
}
const alwaysCards = c => CARDS.filter(k => k.always && !(k.cat === "ins" && c.ins.includes(k.id))).map(k => k.id);
function cardCost(G, c, id) {
  const k = CARD[id];
  if (id === "acquire") { const f = G.fallen.find(x => !x.taken); return f ? f.price : Infinity; }
  if (k.cat === "ins") return k.fee;
  if (k.cat === "rd" && c.fails[id]) return Math.round(k.cost * .5);
  return k.cost || 0;
}
function canPlay(G, c, id, chosen = []) {
  const k = CARD[id];
  if (!k || chosen.length >= MAX_CARDS) return false;
  if (!c.hand.includes(id) && !(k.always)) return false;
  if (k.cat === "ins" && (c.ins.includes(id) || chosen.includes(id))) return false;
  if (k.cat === "equip" && count(c, id) + chosen.filter(x => x === id).length >= (k.multi || 1)) return false;
  if (k.cat !== "equip" && chosen.includes(id)) return false;
  if (id === "loan" && !loanAmount(c)) return false;
  const loan = chosen.includes("loan") || id === "loan" ? loanAmount(c) : 0;
  return sum(chosen, x => x === "loan" ? 0 : cardCost(G, c, x)) + (id === "loan" ? 0 : cardCost(G, c, id)) <= c.cash + loan;
}
const rdProb = (c, k, boost = 0) => clamp(k.prob + mods(c).rdp + (c.fails[k.id] ? .15 : 0) + boost * .1, 0, .97);

// ── 会計。L=当月の損益, F=資金の流れ
const newLedger = () => ({ sales: 0, other: 0, cogs: 0, labor: 0, base: 0, energy: 0, maint: 0, ins: 0, rd: 0, sga: 0, stor: 0, dep: 0, interest: 0, loss: 0, claims: 0, tax: 0 });
const preTax = L => L.sales + L.other + L.claims - L.cogs - L.labor - L.base - L.energy - L.maint - L.ins - L.rd - L.sga - L.stor - L.dep - L.interest - L.loss;
function pay(c, key, amt) { amt = Math.round(amt); c.L[key] += amt; c.cash -= amt; c.F.op -= amt; }
function earn(c, key, amt) { amt = Math.round(amt); c.L[key] += amt; c.cash += amt; c.F.op += amt; }
const note = (c, k, v = {}) => c.log.push({ k, ...v });
function claim(c, ins, loss) {
  if (!c.ins.includes(ins)) return 0;
  const x = Math.round(loss * CARD[ins].cover); earn(c, "claims", x); c.stats.claims += x; return x;
}

function applyCards(G, c, plan) {
  // 保険の解約・借入を先に処理
  for (const id of plan.cancel || []) c.ins = c.ins.filter(x => x !== id);
  const chosen = []; const list = [...(plan.cards || [])].sort((a, b) => (b === "loan") - (a === "loan"));
  for (const id of list) {
    // 借入を先に反映しているので、残高だけで判定する
    const k = CARD[id];
    if (!k || chosen.length >= MAX_CARDS || !(c.hand.includes(id) || k.always)) continue;
    if (k.cat !== "equip" && chosen.includes(id)) continue;
    if (k.cat === "ins" ? c.ins.includes(id) : k.cat === "equip" ? count(c, id) >= (k.multi || 1) : k.cat !== "rd" && !k.repeat && c.own.includes(id)) continue;
    const cost = cardCost(G, c, id);
    if (k.cat !== "ins" && id !== "loan" && cost > c.cash) continue;
    chosen.push(id);
    if (k.fx && k.fx.credit) c.credit = clamp(c.credit + k.fx.credit, 0, 100);
    if (k.cat === "equip") { c.cash -= cost; c.F.inv -= cost; c.equip.push({ id, price: cost, book: cost, dur: 100 }); }
    else if (k.cat === "ins") c.ins.push(id);
    else if (k.cat === "rd") { c.cash -= cost; c.F.op -= cost; c.rd.push({ id, left: k.months, spent: cost, boost: 0, book: cost }); }
    else if (k.cat === "fusion") { pay(c, "sga", cost); c.own.push(id); c.stats.fusion++; note(c, "fusion", { id }); }
    else if (id === "loan") { const a = loanAmount(c); c.cash += a; c.debt += a; c.F.fin += a; c.credit = clamp(c.credit - 3, 0, 100); note(c, "loan", { a }); }
    else if (id === "acquire") {
      const f = G.fallen.find(x => !x.taken); f.taken = c.id;
      c.cash -= cost; c.F.inv -= cost;
      const bookSum = sum(f.equip, e => e.price); f.equip.forEach(e => c.equip.push({ id: e.id, price: e.price, book: Math.round(cost * e.price / bookSum), dur: 70 }));
      const diff = cost - sum(f.equip, e => Math.round(cost * e.price / bookSum)); if (diff) c.equip[c.equip.length - 1].book += diff;
      if (f.tech && !c.tech.includes(f.tech)) { c.tech.push(f.tech); c.L.rd += sum(c.rd.filter(r => r.id === f.tech), r => r.book || 0); c.rd = c.rd.filter(r => r.id !== f.tech); }
      c.credit = clamp(c.credit + 5, 0, 100); note(c, "acquire", { who: f.name });
    } else {
      pay(c, "sga", cost);
      if (k.act === "grant") { if (chance(G, k.prob)) { earn(c, "other", k.amount); note(c, "grantOk", { a: k.amount }); } else note(c, "grantNg"); }
      else if (k.act === "repair") { c.equip.forEach(e => { e.dur = Math.min(100, e.dur + 45); }); }
      else if (k.temp) c.temps.push({ id, fx: k.fx, left: k.temp });
      else c.own.push(id);
    }
  }
  for (const id of plan.boost || []) {
    const r = c.rd.find(x => x.id === id), cost = r && Math.round(CARD[id].cost * .25);
    if (r && r.boost < 2 && c.cash >= cost) { c.cash -= cost; c.F.op -= cost; r.spent += cost; r.book = (r.book || 0) + cost; r.boost++; }
  }
  if (plan.repay > 0) { const a = Math.round(Math.min(plan.repay, c.debt, Math.max(0, c.cash))); c.cash -= a; c.debt -= a; c.F.fin -= a; }
  return chosen;
}
// カード適用後の姿を試算する（元の会社は変えない）
function preview(G, c, plan) {
  const g = { rng: 1, fallen: clone(G.fallen), month: G.month, active: G.active }, x = clone(c);
  x.L = newLedger(); x.F = { op: 0, inv: 0, fin: 0 }; x.log = [];
  applyCards(g, x, { ...plan, cards: (plan.cards || []).filter(id => id !== "grant") });
  const m = mods(x);
  return { c: x, m, cap: capacity(m), labor: laborCap(x, m) };
}
const laborCap = (c, m) => Math.floor((c.workers + 6) * WORKER_CAP / m.labor);

// ── 生産・価格の自動計画（AI各社と、プレイヤーの「参謀おまかせ」で共通）
const MULTS = [.8, .85, .9, .95, 1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3];
function autoPlan(G, c, plan, bias = 0) {
  const { c: x, m, cap } = preview(G, c, plan);
  let room = Math.min(cap, laborCap(x, m)); const out = { prod: {}, price: {} };
  const opts = PRODUCTS.filter(p => unlocked(x, p.id, m)).map(p => {
    const unit = matCost(G, x, p.id, m) / (1 - m.defRate) + laborUnit(G, m) * p.load; let best = null;
    for (const mu of MULTS) {
      const o = expectedOrders(G, x, p.id, mu, m), mg = priceOf(G, p.id) * mu - unit;
      const v = mg * Math.min(o, room / p.load) * (1 - Math.abs(mu - 1 - bias) * .25);
      if (!best || v > best.v) best = { p, mu, o, mg, v, unit };
    }
    return best;
  }).sort((a, b) => b.mg / b.p.load - a.mg / a.p.load);
  // 資金の範囲で仕入れる
  let purse = Math.max(80 * W, (x.cash + x.ar) * 2);
  for (const b of opts) {
    const pid = b.p.id, due = sum(x.contracts.filter(k => k.p === pid), k => Math.ceil(k.left / Math.max(1, k.due)));
    let want = Math.max(0, (b.mg > 0 ? b.o : 0) + due - x.stock[pid].q) / (1 - m.defRate), mc = matCost(G, x, pid, m);
    want = Math.floor(Math.min(want, room / b.p.load, purse / Math.max(1, mc)));
    // 能力不足で受注に応えきれないなら値上げして利幅を取る
    let mu = b.mu; const have = want + x.stock[pid].q - due;
    for (const t of MULTS) if (t > mu && expectedOrders(G, x, pid, t, m) >= have) mu = t;
    out.prod[pid] = Math.max(0, want); out.price[pid] = mu; room -= want * b.p.load; purse -= want * mc;
  }
  return out;
}
const laborUnit = (G, m) => WAGE / WORKER_CAP * m.labor + 100 * evNum(G, "power") * m.power;

// ── 月初：市場・ニュース・特注・手札
function startMonth(G) {
  G.month++; G.news = [];
  const ended = G.active.filter(a => --a.left <= 0); G.active = G.active.filter(a => a.left > 0);
  ended.forEach(a => G.news.push({ id: a.id, st: "end" }));
  if (G.pending) { G.active.push({ id: G.pending, left: EV[G.pending].dur }); G.news.unshift({ id: G.pending, st: "start" }); G.pending = null; }
  G.warnNow = G.warn; G.warn = null;
  for (const p of PRODUCTS) G.trend[p.id] = clamp(G.trend[p.id] * (1 + (rnd(G) - .49) * .07), .75, 1.5);
  if (G.month >= 2 && G.month < MONTHS - 1) {
    if (G.active.length < 2 && chance(G, .34)) {
      const l = EVENTS.filter(e => (e.from || 3) <= G.month + 1 && !G.active.some(a => a.id === e.id) && e.id !== G.lastEv);
      const e = pickW(G, l, e => e.w); G.pending = G.lastEv = e.id; G.news.push({ id: e.id, st: "omen" });
    }
    if (G.month >= 5 && chance(G, .32)) { const e = pickW(G, INCIDENTS.filter(e => e.warn && e.id !== G.lastWarn), e => e.w); G.warn = G.lastWarn = e.id; G.news.push({ id: e.id, st: "omen" }); }
  }
  if (G.warnNow) G.news.push({ id: G.warnNow, st: "alert" });
  G.fallen = G.fallen.filter(f => f.taken || f.until >= G.month);
  // 特注：作れる会社がある製品から出る。競合倒産の直後は必ず出る
  G.orders = [];
  const makeable = PRODUCTS.filter(p => G.co.some(c => c.alive && unlocked(c, p.id)));
  const n = G.month < 2 ? 0 : (chance(G, .6) ? 1 : 0) + (chance(G, .25) ? 1 : 0) + (G.rush ? 1 : 0); G.rush = 0;
  for (let i = 0; i < n; i++) {
    const p = pickW(G, makeable, p => 1 + PRODUCTS.indexOf(p)), big = chance(G, .22);
    if (G.orders.some(o => o.p === p.id)) continue;
    const q = Math.max(3, Math.round(demandOf(G, p.id) * (big ? .32 : .08 + rnd(G) * .1)));
    G.orders.push({ id: G.oid++, p: p.id, q, unit: Math.round(priceOf(G, p.id) * (big ? 1.28 : 1.1 + rnd(G) * .12) / 10) * 10, due: big ? 3 : 2, big, seg: pickW(G, SEGMENTS, s => s.share).id });
    if (big) G.news.push({ id: "special", st: "start", p: p.id });
  }
  for (const c of G.co) if (c.alive) { drawHand(G, c); c.rerolled = false; }
  G.phase = "plan";
}
function reroll(G, c) { if (c.rerolled || c.cash < 8 * W) return false; c.cash -= 8 * W; c.preSga = (c.preSga || 0) + 8 * W; c.rerolled = true; drawHand(G, c); return true; }

// ── 月の実行
function resolveMonth(G, playerPlan) {
  const live = G.co.filter(c => c.alive), plans = {};
  for (const c of live) plans[c.id] = c.ai ? aiPlan(G, c) : playerPlan;
  for (const c of live) {
    c.L = newLedger(); c.F = { op: 0, inv: 0, fin: 0 }; c.log = []; c.R = { cash0: c.cash + (c.preSga || 0), made: {}, sold: {}, miss: {}, won: [], cards: [] };
    if (c.preSga) { c.L.sga += c.preSga; c.F.op -= c.preSga; c.preSga = 0; }
    // 売掛金の入金
    c.cash += c.ar; c.F.op += c.ar; c.R.collected = c.ar; c.ar = 0;
    c.R.cards = applyCards(G, c, plans[c.id]);
    c.keep = playerPlan && !c.ai ? playerPlan.keep || null : null;
  }
  // 特注の入札
  for (const o of G.orders) {
    const bidders = live.filter(c => (plans[c.id].bids || []).includes(o.id) && unlocked(c, o.p));
    if (!bidders.length) continue;
    const seg = SEGMENTS.find(s => s.id === o.seg);
    const w = pickW(G, bidders, c => { const m = mods(c); return Math.pow(weight(seg, { mult: 1, s: scores(G, c, m) }), 2); });
    w.contracts.push({ p: o.p, left: o.q, q: o.q, unit: o.unit, due: o.due }); o.won = w.id; w.R.won.push(o.id); note(w, "won", { p: o.p, q: o.q });
    bidders.forEach(b => { if (b !== w) note(b, "lostBid", { p: o.p, who: w.name }); });
  }
  for (const c of live) produce(G, c, plans[c.id]);
  sell(G, live, plans);
  for (const c of live) { fixedCosts(G, c); incidents(G, c); research(G, c); }
  for (const c of live) taxAndDebt(G, c);
  // 支払い不能 → 最終救済フェーズ（AIは自動、プレイヤーは選択）
  for (const c of live) if (c.ai && c.cash < 0) autoRescue(G, c);
  const me = G.co[0];
  G.phase = me.alive && me.cash < 0 ? "rescue" : "close";
  if (G.phase === "close") closeMonth(G);
}

function produce(G, c, plan) {
  for (const e of c.equip) {
    e.down = 0; e.dur = Math.max(5, e.dur - 1.6);
  }
  let m = mods(c);
  if (G.month > 1) for (const e of c.equip) if (chance(G, .018 * (1 + (100 - e.dur) / 22) * m.brk)) {
    e.down = 1; const cost = e.price * .12; pay(c, "loss", cost); e.dur = Math.min(100, e.dur + 15);
    note(c, "breakdown", { id: e.id, a: Math.round(cost), back: claim(c, "iEquip", cost) });
  }
  m = mods(c); const cap = Math.min(capacity(m), laborCap(c, m));
  const ids = PRODUCTS.map(p => p.id).filter(p => plan.prod && plan.prod[p] > 0 && unlocked(c, p, m));
  let load = sum(ids, p => plan.prod[p] * PROD[p].load); const scale = load > cap ? cap / load : 1; load = 0;
  let matBase = 0;
  for (const p of ids) {
    const q = Math.floor(plan.prod[p] * scale + 1e-6); if (q <= 0) continue;
    // 手持ちの材料在庫から使い、足りない分を時価で買う
    const base = q * PROD[p].mat, use = Math.min(c.mat.q, base), fromStock = c.mat.q ? Math.round(c.mat.cost * use / c.mat.q) : 0;
    c.mat.q -= use; c.mat.cost -= fromStock;
    const buy = Math.round((base - use) / PROD[p].mat * matCost(G, c, p, m)); c.cash -= buy; c.F.op -= buy;
    const bad = Math.min(q, Math.round(q * m.defRate + (rnd(G) - .5) * .9)), nb = Math.max(0, bad), good = q - nb, cost = buy + fromStock, s = c.stock[p];
    if (good) { s.q += good; s.cost += cost; } else c.L.cogs += cost;
    if (nb) earn(c, "other", nb * priceOf(G, p) * (m.rework ? .45 : .06));
    c.R.made[p] = { q, bad: nb }; c.stats.made += good; load += q * PROD[p].load; matBase += base;
  }
  // 材料の買い増し（翌月以降の値上がりに備える）
  if (plan.stockUp > 0 && matBase > 0) {
    const mix = ids.reduce((s, p) => s + matCost(G, c, p, m) / PROD[p].mat, 0) / ids.length, q = matBase * plan.stockUp, cost = Math.round(q * mix);
    if (cost <= c.cash) { c.cash -= cost; c.F.op -= cost; c.mat.q += q; c.mat.cost += cost; }
  }
  const need = Math.max(1, Math.ceil(load * m.labor / WORKER_CAP)), hire = Math.max(0, need - c.workers), cut = Math.max(0, c.workers - need);
  c.workers = need + Math.floor(cut / 2); // 削減は段階的
  pay(c, "labor", c.workers * WAGE + hire * HIRE);
  c.R.cap = cap; c.R.load = load; c.R.util = cap ? load / Math.max(1, capacity(m)) : 0; c.R.def = m.defRate; c.R.quality = m.quality;
}

function sellUnits(c, pid, q, unit, m) {
  const s = c.stock[pid], cost = q >= s.q ? s.cost : Math.round(s.cost * q / s.q), rev = Math.round(q * unit), later = Math.round(rev * Math.max(.1, .5 - m.early));
  s.q -= q; s.cost -= cost; c.L.cogs += cost; c.L.sales += rev; c.ar += later; const gp = c.stats.gp = c.stats.gp || {}; gp[pid] = (gp[pid] || 0) + rev - cost; c.cash += rev - later; c.F.op += rev - later;
  return rev;
}
function sell(G, live, plans) {
  const M = Object.fromEntries(live.map(c => [c.id, mods(c)]));
  for (const c of live) {
    for (const k of c.contracts) {
      const q = Math.min(k.left, c.stock[k.p].q); if (q > 0) { sellUnits(c, k.p, q, k.unit, M[c.id]); k.left -= q; c.R.sold[k.p] = { q, rev: q * k.unit, ord: q }; }
      k.due--;
      if (k.left <= 0) { c.credit = clamp(c.credit + 4, 0, 100); note(c, "delivered", { p: k.p, q: k.q }); }
      else if (k.due <= 0) { const f = Math.round(k.left * k.unit * .15); pay(c, "loss", f); c.credit = clamp(c.credit - 7, 0, 100); c.late = 12; note(c, "late", { p: k.p, a: f }); }
    }
    c.contracts = c.contracts.filter(k => k.left > 0 && k.due > 0);
  }
  for (const p of PRODUCTS) {
    const pid = p.id;
    const offers = live.filter(c => c.stock[pid].q > 0 && !c.quit.includes(pid)).map(c => ({ who: c.id, q: c.stock[pid].q, mult: clamp(plans[c.id].price && plans[c.id].price[pid] || 1, .7, 1.4), s: scores(G, c, M[c.id]), b: boostDemand(G, c, M[c.id]) }));
    const got = allocate(G, pid, offers), want = offers.map((o, i) => allocate(G, pid, offers.map((x, j) => j === i ? { ...x, q: 1e9 } : x))[i]);
    offers.forEach((o, i) => {
      const c = live.find(x => x.id === o.who), unit = Math.round(priceOf(G, pid) * o.mult); c.price[pid] = o.mult;
      const r = c.R.sold[pid] || (c.R.sold[pid] = { q: 0, rev: 0, ord: 0 });
      if (got[i] > 0) { r.rev += sellUnits(c, pid, got[i], unit, M[c.id]); r.q += got[i]; }
      r.unit = unit; r.ord += want[i]; c.R.miss[pid] = Math.max(0, want[i] - got[i]);
    });
    // 需給で翌月の相場が動く
    const sup = sum(offers, o => o.q), dem = demandOf(G, pid), target = Math.pow(clamp(dem / (sup + p.demand * .42), .3, 3.2), .32);
    G.nextMkt = G.nextMkt || {}; G.nextMkt[pid] = clamp(G.mkt[pid] + (target - G.mkt[pid]) * .35 + (rnd(G) - .5) * .06, .68, 1.5);
    G.offers[pid] = offers;
  }
}

function fixedCosts(G, c) {
  const m = mods(c), load = c.R.load;
  c.R.fixed = 0; const f = (k, a) => { pay(c, k, a); c.R.fixed += a; };
  f("base", 18 * W + c.equip.length * W + c.L.sales * .03 + Math.max(0, c.L.sales - 700 * W) * .13);
  f("maint", sum(c.equip, e => e.price) * .008 * m.maint + m.upkeep);
  pay(c, "energy", (3 * W + load * 100) * evNum(G, "power") * m.power);
  f("ins", sum(c.ins, id => CARD[id].fee));
  pay(c, "stor", (sum(PRODUCTS, p => c.stock[p.id].cost) + c.mat.cost) * .03 * m.stor);
  if (m.license) earn(c, "other", m.license);
  for (const e of c.equip) if (e.book > 0) { const d = Math.min(e.book, Math.round(e.price / DEP)); e.book -= d; c.L.dep += d; }
  pay(c, "interest", c.debt * .008 * m.rate * evNum(G, "rate"));
}

function incidents(G, c) {
  const m = mods(c), g = m.guard;
  const hit = id => {
    const e = EV[id], cl = (a) => claim(c, e.ins, a);
    if (id === "fire") {
      const l = c.equip.filter(x => x.id !== "starter"); if (!l.length) return;
      const x = pickW(G, l, x => x.book + 1), keep = true, write = Math.min(500 * W, Math.round(x.book * .6 * g)), clean = Math.round(40 * W * g);
      if (keep) x.book -= write; else { if (x.book > write) c.L.loss += x.book - write; c.equip.splice(c.equip.indexOf(x), 1); }
      c.L.loss += write; pay(c, "loss", clean); c.temps.push({ id, fx: { eff: -.25 * g }, left: 2 });
      note(c, id, { inc: 1, a: write + clean, back: cl(write + clean), x: keep ? null : x.id });
    } else if (id === "flood") {
      let l = 0; for (const p of PRODUCTS) { const s = c.stock[p.id], q = Math.floor(s.q * .5 * g), k = s.q ? Math.round(s.cost * q / s.q) : 0; s.q -= q; s.cost -= k; l += k; }
      const ml = Math.round(c.mat.cost * .5 * g); c.mat.q *= 1 - .5 * g; c.mat.cost -= ml; if (!c.mat.cost) c.mat.q = 0; l += ml; c.L.loss += l;
      const fix = Math.round(Math.min(150 * W, 35 * W + sum(c.equip, e => e.price) * .03) * g); pay(c, "loss", fix); note(c, id, { inc: 1, a: l + fix, back: cl(l + fix) });
    } else if (id === "recall") {
      const a = Math.round(Math.min(600 * W, 20 * W + c.L.sales * .35) * g); pay(c, "loss", a); c.credit = clamp(c.credit - 10, 0, 100); note(c, id, { inc: 1, a, back: cl(a) });
    } else if (id === "default") {
      const a = Math.round(Math.min(500 * W, c.ar * .6) * g); if (a < W) return; c.ar -= a; c.L.loss += a; note(c, id, { inc: 1, a, back: cl(a) });
    } else if (id === "cyber") {
      const a = Math.round(Math.min(200 * W, 40 * W + c.L.sales * .06) * g); pay(c, "loss", a); c.temps.push({ id, fx: { eff: -.3 * g }, left: 2 }); note(c, id, { inc: 1, a, back: cl(a) });
    } else if (id === "strike") {
      if (m.supply) return note(c, "strikeSafe"); c.temps.push({ id, fx: { eff: -.5 * g }, left: 2 });
      note(c, id, { inc: 1, a: 0, back: cl(c.R.fixed + c.L.labor) });
    } else if (id === "retire") { if (c.own.includes("multi")) return; c.temps.push({ id, fx: { eff: -.12 }, left: 3 }); note(c, id, { inc: 1, a: 0 }); }
    else if (id === "suit") { if (c.tech.includes("patent")) { earn(c, "other", 100 * W); note(c, "suitWin", { a: 100 * W }); } else { const a = Math.round(90 * W * g); pay(c, "loss", a); note(c, id, { inc: 1, a }); } }
    else if (id === "award") { if (m.quality < 74) return; earn(c, "other", 50 * W); c.credit = clamp(c.credit + 6, 0, 100); note(c, id, { good: 1, a: 50 * W }); }
    else if (id === "media") { c.credit = clamp(c.credit + 4, 0, 100); c.temps.push({ id, fx: { demand: .12 }, left: 3 }); note(c, id, { good: 1 }); }
  };
  if (G.warnNow) { const e = EV[G.warnNow]; let p = e.p; if (e.id === "recall") p *= clamp(m.defRate / .04, .1, 1.9); if (e.id === "fire") p *= c.own.includes("prevent") ? .6 : 1; if (chance(G, p)) hit(e.id); else if (!c.ai) note(c, "dodged", { id: e.id }); }
  if (G.month >= 4 && chance(G, .13)) { const e = pickW(G, INCIDENTS.filter(e => !e.warn && (e.from || 0) <= G.month), e => e.w); hit(e.id); }
  if (c.late) c.late = Math.max(0, c.late - 3);
}

function research(G, c) {
  for (const r of c.rd) {
    // 開発費は開発期間で按分して費用にする（現金は着手時に出ていく）
    const d = r.left <= 1 ? r.book || 0 : Math.round((r.book || 0) / r.left); r.book = (r.book || 0) - d; c.L.rd += d;
    if (--r.left > 0) continue;
    const k = CARD[r.id];
    if (chance(G, rdProb(c, k, r.boost))) { c.tech.push(r.id); c.stats.rd++; delete c.fails[r.id]; note(c, "rdOk", { id: r.id }); }
    else { c.fails[r.id] = 1; note(c, "rdNg", { id: r.id, a: r.spent }); }
  }
  c.rd = c.rd.filter(r => r.left > 0);
  c.temps.forEach(t => t.left--); c.temps = c.temps.filter(t => t.left > 0);
}

function taxAndDebt(G, c) {
  const p = preTax(c.L);
  if (p > 0) { const base = Math.max(0, p - c.nol); c.nol = Math.max(0, c.nol - p); pay(c, "tax", base * .3); } else c.nol -= p;
  const min = Math.min(c.debt, Math.round(c.debt * .02)); c.cash -= min; c.debt -= min; c.F.fin -= min;
}

// ── 最終救済フェーズ
function rescueOptions(G, c) {
  const o = [], seen = {};
  c.equip.forEach((e, i) => { if (seen[e.id]) return; seen[e.id] = 1; o.push({ k: "sell", i, id: e.id, gain: Math.round(Math.max(e.book * .55, e.price * .08)) }); });
  const la = Math.round(loanAmount(c) * .7); if (la > 0 && !c.rescueLoan) o.push({ k: "loan", gain: la });
  const inv = sum(PRODUCTS, p => c.stock[p.id].cost) + c.mat.cost; if (inv > W) o.push({ k: "dump", gain: Math.round(inv * .5) });
  if (c.rd.length) o.push({ k: "rd", gain: Math.round(sum(c.rd, r => r.spent) * .3) });
  const pr = PRODUCTS.filter(p => unlocked(c, p.id)); if (pr.length > 1) o.push({ k: "quit", p: pr[0].id, gain: (30 + 50 * PRODUCTS.indexOf(pr[0])) * W });
  return o;
}
function doRescue(G, c, o) {
  const got = o.gain, cf = (t) => { c.cash += got; c.F[t] += got; }; note(c, "rescue", { how: o.k, a: got }); if (c.stats.rescM !== G.month) { c.stats.rescM = G.month; c.stats.resc = (c.stats.resc || 0) + 1; }
  if (o.k === "sell") { const e = c.equip.splice(o.i, 1)[0]; cf("inv"); if (e.book > got) c.L.loss += e.book - got; else c.L.other += got - e.book; }
  else if (o.k === "loan") { cf("fin"); c.debt += got; c.credit = clamp(c.credit - 8, 0, 100); c.rescueLoan = 1; }
  else if (o.k === "dump") { let k = c.mat.cost; for (const p of PRODUCTS) { k += c.stock[p.id].cost; c.stock[p.id] = { q: 0, cost: 0 }; } c.mat = { q: 0, cost: 0 }; cf("op"); c.L.loss += k - got; }
  else if (o.k === "rd") { cf("op"); c.L.other += got; c.L.loss += sum(c.rd, r => r.book || 0); c.rd = []; }
  else if (o.k === "quit") { cf("op"); c.L.other += got; c.quit.push(o.p); const s = c.stock[o.p]; c.L.loss += s.cost; c.stock[o.p] = { q: 0, cost: 0 }; c.contracts = c.contracts.filter(k => k.p !== o.p); }
}
function autoRescue(G, c) {
  const order = ["loan", "dump", "rd", "sell", "quit"];
  for (let i = 0; i < 40 && c.cash < 0; i++) {
    const l = rescueOptions(G, c).filter(o => o.gain > 0).sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)); if (!l.length) break; doRescue(G, c, l[0]);
  }
}

// ── 月次決算の確定
function closeMonth(G) {
  for (const c of G.co) {
    if (!c.alive || !c.L) continue;
    const profit = preTax(c.L) - c.L.tax; c.cum += profit; c.rescueLoan = 0;
    c.credit = clamp(c.credit + (profit > 0 ? .7 : -1.4), 0, 100);
    const m = mods(c);
    c.last = { month: G.month, L: c.L, F: c.F, R: c.R, log: c.log, profit, cash: c.cash,
      bs: { cash: c.cash, ar: c.ar, inv: sum(PRODUCTS, p => c.stock[p.id].cost) + c.mat.cost, fixed: sum(c.equip, e => e.book), dev: sum(c.rd, r => r.book || 0), debt: c.debt, equity: equity(c) } };
    c.hist.push({ m: G.month, p: profit, cum: c.cum, cash: c.cash, s: c.L.sales, o: c.F.op, i: c.F.inv, f: c.F.fin, x: c.L.loss - c.L.claims });
    const T = c.stats.tot = c.stats.tot || { from: G.month, idle: 0, bare: 0, miss: 0, rdBad: 0 }; for (const k in c.L) T[k] = (T[k] || 0) + c.L[k];
    T.idle += (c.L.dep + c.L.maint) * Math.max(0, .85 - c.R.util); T.miss += sum(PRODUCTS, p => (c.R.miss[p.id] || 0) * p.price * .35);
    for (const l of c.log) { if (l.inc && l.a && !l.back && EV[l.k] && EV[l.k].ins) { T.bare += l.a; T.bareId = EV[l.k].ins; } if (l.k === "rdNg") T.rdBad += l.a; if (l.k === "late") T.late = (T.late || 0) + l.a; }
    const s = c.stats; s.maxDebt = Math.max(s.maxDebt, c.debt); s.sales += c.L.sales; s.minCash = Math.min(s.minCash, c.cash); s.loss += c.L.loss; s.util += c.R.util; s.bestMonth = Math.max(s.bestMonth, profit); s.def = m.defRate;
    delete c.L; delete c.F; delete c.R; delete c.log;
    if (c.cash < 0) {
      c.alive = false; c.deadMonth = G.month; G.rush = 1;
      const eq = c.equip.filter(e => e.id !== "starter").sort((a, b) => b.price - a.price).slice(0, 4).map(e => ({ id: e.id, price: e.price })); if (!eq.length) eq.push({ id: "basic", price: 100 * W });
      G.fallen.push({ id: c.id, name: c.name, month: G.month, until: G.month + 4, equip: eq, tech: c.tech.filter(t => CARD[t].cat === "rd").pop() || null, price: Math.round((sum(eq, e => e.price) * .3 + 60 * W) / W) * W });
    }
  }
  if (G.nextMkt) { Object.assign(G.mkt, G.nextMkt); G.nextMkt = null; }
  for (const p of PRODUCTS) { G.mhist[p.id].push(+G.mkt[p.id].toFixed(3)); }
  G.phase = !G.co[0].alive ? "over" : G.month >= MONTHS ? "end" : "report";
}
function ranking(G) {
  return [...G.co].sort((a, b) => (b.alive - a.alive) || (a.alive ? b.cum - a.cum : (b.deadMonth || 0) - (a.deadMonth || 0)));
}

// ── カード価値の見積り（AIの判断と、プレイヤーへの参謀の助言に使う）
function cardValue(G, c, id) {
  const k = CARD[id], left = MONTHS - G.month + 1, m = mods(c), cost = cardCost(G, c, id), L = c.last ? c.last.L : null;
  const sales = L ? Math.max(L.sales, 60 * W) : 60 * W, mat = L ? Math.max(L.cogs, 25 * W) : 25 * W, labor = L ? L.labor : WAGE, energy = L ? L.energy : 4 * W, gm = Math.max(20 * W, sales - mat);
  // 需要に対して能力が足りているか
  let need = 0, per = 0; for (const p of PRODUCTS) if (unlocked(c, p.id, m)) { const mg = (priceOf(G, p.id) * 1.02 - matCost(G, c, p.id, m) * 1.05) / p.load - laborUnit(G, m), o = expectedOrders(G, c, p.id, 1.02, m); need += o * p.load; per += mg * o * p.load; }
  per = need ? per / need : 1200; const cap = capacity(m), short = Math.max(0, need - cap), tight = clamp(need / Math.max(1, cap), .15, 1);
  let v = 0; const fx = k.fx || {}, hor = Math.min(left, 20);
  if (fx.cap) v += Math.min(fx.cap * .92 * (1 + m.eff), short * .85) * per * hor;
  if (fx.eff) v += Math.min(cap * fx.eff / (1 + m.eff), short) * per * hor;
  v += ((fx.labor || 0) * labor + (fx.mat || 0) * mat + (fx.power || 0) * energy + (fx.defect || 0) * m.defRate * sales * .9 + (fx.stor || 0) * (L ? Math.max(1.5 * W, L.stor * .9) : W) + (fx.rework ? m.defRate * sales * .4 : 0)) * hor;
  v += ((fx.q || 0) * .011 + (fx.deliv || 0) * .006 + (fx.tech || 0) * .003 + (fx.credit || 0) * .003 + (fx.demand || 0) * .45) * gm * hor * clamp(cap / Math.max(1, need), .3, 1.1);
  v += ((fx.brk || 0) * (2 * W + sum(c.equip, e => e.price) * .012) + (fx.guard || 0) * 9 * W + (fx.supply || 0) * 5 * W + (fx.maint || 0) * sum(c.equip, e => e.price) * .008 + (fx.license || 0)) * hor;
  if (fx.rdp) v += 40 * W; if (fx.rate) v += c.debt * .008 * .35 * hor; if (fx.early) v += sales * .04;
  // 新製品の解放
  for (const p of PRODUCTS) if (!unlocked(c, p.id, m) && !c.quit.includes(p.id)) {
    const missT = p.need.filter(t => !c.tech.includes(t)), missQ = Math.max(0, p.minQ - m.quality), helpsT = missT.includes(id), helpsQ = missQ && fx.q > 0;
    if (!helpsT && !helpsQ) continue; if (k.temp) continue;
    const steps = missT.length + (missQ > 0 ? missQ / 7 : 0), o = expectedOrders(G, c, p.id, 1, { ...m, quality: Math.max(m.quality, p.minQ) }), mg = p.price * G.mkt[p.id] - p.mat - laborUnit(G, m) * p.load;
    const gain = mg * o - Math.min(cap, o * p.load) * per * .4, h = Math.max(0, left - 1 - (k.months || 0) - steps);
    v += Math.max(0, gain) * h * .5 / Math.max(1, steps) * (helpsT ? 1 : Math.min(1, fx.q / missQ));
  }
  if (k.upkeep) v -= k.upkeep * hor;
  if (k.cat === "rd") v *= rdProb(c, k) * clamp((left - k.months) / hor, 0, 1);
  if (k.temp) v *= k.temp / hor;
  if (id === "grant") v = 15 * W; if (id === "repair") v = c.equip.reduce((s, e) => s + (e.dur < 60 ? e.price * .06 : 0), 0);
  if (id === "acquire") { const f = G.fallen.find(x => !x.taken); v = f ? sum(f.equip, e => cardValue(G, c, e.id).v * .8) + (f.tech ? 80 * W : 0) : 0; }
  if (k.cat === "ins") {
    const risk = G.warn === null && G.warnNow ? EV[G.warnNow] : null, hot = risk && risk.ins === id;
    const size = { iFire: 200 * W, iCredit: c.ar * .6, iRecall: sales * .35, iEquip: 25 * W, iStop: 60 * W, iCyber: 60 * W + sales * .06, iMat: 0 }[id];
    let p = hot ? risk.p * (id === "iRecall" ? clamp(m.defRate / .04, .1, 1.9) : 1) : .025; if (id === "iEquip") p = .018 * c.equip.length * m.brk * 1.6;
    v = size * k.cover * p; if (id === "iMat") { const e = G.active.concat(G.pending ? [{ id: G.pending }] : []).find(a => EV[a.id].mat && EV[a.id].bad); v = e ? mat * .2 : 0; }
    return { v, roi: v / k.fee, cost: k.fee, hot: !!hot };
  }
  // 設備は減価償却で少しずつ費用化されるため、残存月数ぶんだけを費用とみなす
  const eco = k.cat === "equip" ? cost * Math.min(1, left / DEP + .15) : cost;
  return { v, roi: eco > 0 ? v / eco : 0, cost, pay: cost > 0 ? v / hor : 0 };
}

const STYLE = {
  titan:    { reserve: 50 * W,  min: 1.15, w: { equip: 1.5, rd: .8, kaizen: .8, fusion: 1, ins: .45 }, bias: -.06, borrow: 1 },
  nova:     { reserve: 170 * W, min: 1.25, w: { equip: .62, rd: 1.9, kaizen: .9, fusion: 1.2, ins: .7 }, bias: .08, borrow: .35 },
  fortress: { reserve: 150 * W, min: 1.15,  w: { equip: 1.35, rd: 1.2, kaizen: 1.1, fusion: 1.1, ins: 1.7 }, bias: .02, borrow: .3 },
};
function aiPlan(G, c) {
  const S = { ...STYLE[c.ai] }; S.reserve = S.reserve * clamp(.35 + G.month * .05, 0, 1) + (c.last ? Math.min(c.last.L.cogs * .4, 150 * W) : 0); const left = MONTHS - G.month, plan = { cards: [], boost: [], cancel: [], bids: [], repay: 0, stockUp: 0 };
  let cash = c.cash + c.ar; const list = [...new Set([...c.hand, ...alwaysCards(c)])].filter(id => id !== "loan");
  const val = list.map(id => { const x = cardValue(G, c, id); return { id, ...x, s: x.roi * (S.w[CARD[id].cat] || 1) }; }).filter(x => x.s > S.min).sort((a, b) => b.s - a.s);
  const wish = val[0]; const room = loanAmount(c);
  if (room && left > 5 && wish && ((S.borrow && cash < S.reserve + (wish.cost || 0) && c.debt < debtLimit(c) * S.borrow * .9 && CARD[wish.id].cat !== "ins") || cash < 60 * W)) { plan.cards.push("loan"); cash += room; }
  let spendable = Math.min(cash - S.reserve, c.cash + (plan.cards.length ? room : 0));
  for (const x of val) {
    while (plan.cards.length < (G.level === 1 ? 2 : MAX_CARDS) && x.cost <= spendable && (!plan.cards.includes(x.id) || (CARD[x.id].cat === "equip" && x.s > S.min * 1.8 && count(c, x.id) + plan.cards.filter(y => y === x.id).length < (CARD[x.id].multi || 1)))) { plan.cards.push(x.id); spendable -= x.cost; if (CARD[x.id].cat !== "equip") break; }
  }
  // 研究の追加投資・保険の見直し
  if (c.ai === "nova") for (const r of c.rd) if (r.boost < 2 && CARD[r.id].cost * .25 < spendable) { plan.boost.push(r.id); spendable -= CARD[r.id].cost * .25; }
  for (const id of c.ins) { const x = cardValue(G, { ...c, ins: c.ins.filter(y => y !== id) }, id); if (x.v / CARD[id].fee * S.w.ins < .35 && !x.hot && !(G.warn && EV[G.warn].ins === id)) plan.cancel.push(id); }
  if (c.debt > 0 && spendable > 250 * W) plan.repay = Math.min(c.debt, spendable * .5);
  const pv = preview(G, c, plan);
  for (const o of G.orders) if (unlocked(pv.c, o.p, pv.m) && o.q * PROD[o.p].load < pv.cap * .55 * o.due && !pv.c.contracts.some(k => k.p === o.p)) plan.bids.push(o.id);
  Object.assign(plan, autoPlan(G, c, plan, S.bias));
  return plan;
}

// 参謀のおすすめ。見込み効果の高い順に、資金繰りを確かめながら最大3枚選ぶ
const planOf = (G, c, cards) => { const p = { cards }; return Object.assign(p, autoPlan(G, c, p)); };
const outlook = (G, c, cards) => forecast(G, c, planOf(G, c, cards));
const VETO = 30 * W;
function bestCards(G, c, noLoan) {
  const early = (G.month === 3 || G.month === 2 && G.level === 1) && !c.hist.some(h => h.p > 0), L = c.last, keepCash = 40 * W + (L ? Math.min(L.L.cogs * .4, 150 * W) : 0), rich = MONTHS - G.month;
  const l = [...new Set([...c.hand, "basic", "speed"])].map(id => ({ id, ...cardValue(G, c, id) })).filter(x => x.roi > 1.2 && x.cost > 0 || x.id === "acquire" && x.v > x.cost)
    .map(x => ({ ...x, net: x.v - x.v / Math.max(.01, x.roi) })).sort((a, b) => b.net - a.net);
  const out = [], room = noLoan ? 0 : loanAmount(c); let cash = c.cash + Math.min(c.ar, L ? L.L.sales * .3 : 0) - keepCash, real = c.cash, f = outlook(G, c, []);
  const low = f => Math.min(f.cash, f.cash2) - f.risk;
  if (room && rich > 0 && (low(f) < 0 || l[0] && rich > 6 && c.debt < debtLimit(c) * .6 && (cash < l[0].cost && l[0].roi > 1.8 || c.cash < 50 * W))) { out.push("loan"); cash += room; real += room; f = outlook(G, c, out); }
  for (const x of l) {
    if (out.length >= MAX_CARDS || x.cost > cash || x.cost > real || !canPlay(G, c, x.id, out)) continue;
    const g = outlook(G, c, [...out, x.id]);
    if (CARD[x.id].cat === "rd" && G.month <= 3 && (c.rd.length || out.some(y => CARD[y].cat === "rd"))) continue;
    if (early && g.profit < 15 * W && g.profit < f.profit) continue; // 3カ月目までに初黒字を出す
    if (Math.min(g.cash, g.cash2) < VETO && low(g) < low(f)) continue; // 2カ月先の資金が危うくなる投資は勧めない
    out.push(x.id); cash -= x.cost; real -= x.cost; f = g;
  }
  return out;
}
// 今の計画のままだと何カ月後に資金が尽きるか。立て直し案（高いカードから外す→融資）も作る
function cashAlert(G, c, plan) { const f = forecast(G, c, plan); const a = f.risk - f.cash, b = f.risk - f.cash2; return a > 0 ? { when: 0, a, sure: f.cash < 0 } : b > 0 ? { when: 1, a: b, sure: f.cash2 < 0 } : null; }
function cashFix(G, c, plan, noLoan) {
  let cards = [...plan.cards]; const p = () => ({ ...plan, cards, stockUp: 0, repay: 0, boost: [] }), bad = () => { const q = p(); return cashAlert(G, c, Object.assign(q, autoPlan(G, c, q))); };
  if (!noLoan && bad() && !cards.includes("loan") && cards.length < MAX_CARDS && canPlay(G, c, "loan", cards)) cards = ["loan", ...cards];
  while (bad()) { const l = cards.filter(x => x !== "loan" && CARD[x].cat !== "ins").sort((a, b) => cardCost(G, c, b) - cardCost(G, c, a)); if (!l.length) break; cards = cards.filter((x, i) => i !== cards.indexOf(l[0])); if (!noLoan && !cards.includes("loan") && canPlay(G, c, "loan", cards)) cards = ["loan", ...cards]; }
  return { cards, stockUp: 0, repay: 0, boost: [], ok: !bad() };
}
// ── 今月の課題と候補カード
// 課題は「今月の手札で実際に取り組める」ものだけを出す。ids はその課題に効くカード
function mission(G, c, noLoan) {
  const m = mods(c), L = c.last, warn = G.warnNow && EV[G.warnNow], base = { cards: [], boost: [] }; Object.assign(base, autoPlan(G, c, base));
  const next = PRODUCTS.find(p => !unlocked(c, p.id, m) && !c.quit.includes(p.id)), al = cashAlert(G, c, base), avail = [...new Set([...c.hand, "basic", "speed"])];
  const safe = id => { if (!canPlay(G, c, id, [])) return false; const f = outlook(G, c, [id]); return Math.min(f.cash, f.cash2) > f.risk; };
  const find = t => avail.filter(id => CARD[id].cat !== "ins" && id !== "loan" && t(CARD[id].fx || {}, id)).map(id => ({ id, r: cardValue(G, c, id).roi })).sort((a, b) => b.r - a.r).map(x => x.id).filter(safe);
  if (al && al.sure) return { k: "cash", ids: noLoan || !canPlay(G, c, "loan", []) ? [] : ["loan"] };
  if (warn && warn.ins && !c.ins.includes(warn.ins)) return { k: "insure", e: G.warnNow, id: warn.ins, ids: [warn.ins] };
  const forQ = () => { const l = find((f, id) => f.q > 0 && !CARD[id].temp); return l.length ? { k: "quality", p: next.id, n: next.minQ, v: Math.floor(m.quality), ids: l } : null; };
  if (next && next.id === "gear") { const q = forQ(); if (q) return q; }
  if (L) {
    const miss = Object.entries(L.R.miss).map(([p, q]) => [p, q, q * PROD[p].price]).sort((a, b) => b[2] - a[2])[0];
    if (L.R.util > .9 && miss && miss[2] > L.L.sales * .2) { const l = find(f => f.cap || f.eff); if (l.length) return { k: "capacity", p: miss[0], q: miss[1], n: capacity(m), ids: l }; }
    if (L.R.util < .5) { const l = find(f => f.demand || f.q > 0 || f.deliv); if (l.length) return { k: "idle", n: Math.round(L.R.util * 100), ids: l }; }
  }
  if (next && MONTHS - G.month > 5) {
    const need = next.need.filter(t => !c.tech.includes(t) && !c.rd.some(r => r.id === t)), inHand = need.filter(t => c.hand.includes(t)), go = inHand.filter(safe);
    if (go.length) return { k: "tech", p: next.id, need, ids: go };
    if (m.quality < next.minQ) { const q = forQ(); if (q) return q; }
    if (inHand.length) return { k: "save", p: next.id, id: inHand[0], q: cardCost(G, c, inHand[0]), n: c.cash, ids: [] };
  }
  return { k: "profit", n: L ? L.profit : 0, ids: [] };
}
function missionDone(G, c, g) {
  const m = mods(c), L = c.last; if (!L) return false;
  return { save: () => c.cash > g.n, cash: () => c.cash >= 0 && !L.log.some(l => l.k === "rescue"), insure: () => c.ins.includes(g.id), quality: () => m.quality >= g.n, capacity: () => capacity(m) > g.n, idle: () => L.R.util * 100 > g.n + 5, tech: () => g.need.some(t => c.tech.includes(t) || c.rd.some(r => r.id === t)), profit: () => L.profit > g.n }[g.k]();
}
function why(G, c, id) {
  const k = CARD[id], m = mods(c), fx = k.fx || {}, val = cardValue(G, c, id), next = PRODUCTS.find(p => !unlocked(c, p.id, m) && !c.quit.includes(p.id));
  const pay = k.cat !== "ins" && val.cost > 0 && val.v > 0 ? Math.round(val.v / Math.min(MONTHS - G.month + 1, 20)) : 0, out = { pay, back: pay ? Math.ceil(val.cost / pay) : 0 };
  const set = (w, v = {}) => Object.assign(out, { k: w }, v);
  if (k.cat === "ins") return val.hot ? set("ins", { e: G.warnNow }) : set("insAny");
  if (id === "loan") return set("loan"); if (k.cat === "fusion") return set("fusion"); if (id === "acquire") return set("acquire");
  const forP = PRODUCTS.find(p => p.need.includes(id) && !c.tech.includes(id) && !c.quit.includes(p.id));
  if (forP) return set("tech", { p: forP.id });
  if (next && fx.q > 0 && !k.temp && m.quality < next.minQ) return set("quality", { p: next.id, n: next.minQ });
  if (fx.cap || fx.eff) { const L = c.last, miss = L && Object.entries(L.R.miss).sort((a, b) => b[1] * PROD[b[0]].price - a[1] * PROD[a[0]].price)[0]; return miss && miss[1] > 2 ? set("miss", { p: miss[0], q: miss[1] }) : set("cap"); }
  if (fx.demand) return set("demand"); if (fx.defect) return set("defect"); if (fx.labor || fx.mat || fx.power || fx.stor || fx.maint) return set("cost"); if (fx.brk || fx.guard || fx.supply) return set("guard");
  return set("score");
}
// 迷ったときの3枚。警戒中の保険 → 参謀のおすすめ → 次点の順
function picks(G, c, noLoan, focus) {
  const a = advise(G, c, noLoan), rec = [...new Set([...a.tips.filter(t => t.k === "insure").map(t => t.id), ...a.best])].slice(0, 3), out = [...rec];
  if (out.length < 3) { const l = [...new Set([...c.hand, "basic", "speed"])].filter(id => !out.includes(id) && CARD[id].act !== "repair" && canPlay(G, c, id, [])).map(id => ({ id, ...cardValue(G, c, id) })).filter(x => x.roi > 1.1 && x.cost < c.cash * .7).sort((x, y) => y.roi - x.roi); 
    // 次点は、加えても2カ月先の資金が保てるものだけ
    for (const x of l) { if (out.length >= 3) break; const f = outlook(G, c, [...rec.filter(id => id !== "loan"), x.id].slice(0, 3)); if (Math.min(f.cash, f.cash2) - f.risk > 30 * W) out.push(x.id); } }
  // 今月の課題に効くカードを必ず1枚は含める（推奨が3枚あるときは4枚目に足す）
  const fit = focus && focus.ids || []; if (fit.length && !out.some(id => fit.includes(id))) { if (out.length > rec.length && out.length >= 3) out.pop(); out.push(fit[0]); }
  return { ids: out, rec, tips: a.tips, best: a.best };
}
// ── 経営の数字：損益分岐点と製品別採算（今の計画をもとにした概算）
function economics(G, c, plan) {
  const f = forecast(G, c, plan), ratio = f.rev > 0 ? 1 - f.vari / f.rev : 0, be = ratio > .02 ? f.fix / ratio : null;
  const prod = PRODUCTS.filter(p => unlocked(f.x, p.id, f.m)).map(p => { const mu = plan.price[p.id] || 1, price = priceOf(G, p.id) * mu, mat = matCost(G, f.x, p.id, f.m) / (1 - f.m.defRate), work = laborUnit(G, f.m) * p.load, unit = price - mat - work; return { p: p.id, price, mat, work, unit, per: unit / p.load * 100, q: plan.prod[p.id] || 0, rate: unit / price * 100 }; }).sort((a, b) => b.per - a.per);
  return { rev: f.rev, vari: f.vari, fix: f.fix, ratio, be, room: be != null && f.rev ? (f.rev - be) / f.rev : null, prod };
}
const makerMargin = L => L.sales > 0 ? (L.sales - L.cogs - L.labor - L.energy - L.maint - L.dep) / L.sales : 0;
// ── 選べる目標
const streak = c => { let b = 0, n = 0; for (const h of c.hist) { n = h.p > 0 ? n + 1 : 0; b = Math.max(b, n); } return b; };
const soldKinds = c => Object.values(c.stats.gp || {}).filter(v => v > 0).length;
const AIMS = [
  { id: "live", lv: 1, end: 1, ok: (G, c) => c.alive }, { id: "fuse", lv: 1, ok: (G, c) => c.stats.fusion >= 1 }, { id: "sensor", lv: 1, ok: (G, c) => (c.stats.gp || {}).sensor > 0 }, { id: "streak", lv: 1, ok: (G, c) => streak(c) >= 3 },
  { id: "best", lv: 2, end: 1, ok: (G, c, b) => c.alive && b != null && c.cum > b }, { id: "calm", lv: 2, end: 1, ok: (G, c) => c.alive && !c.stats.resc, lost: (G, c) => c.stats.resc > 0 }, { id: "p3000", lv: 2, ok: (G, c) => c.cum >= 3000 * W }, { id: "kinds", lv: 2, ok: (G, c) => soldKinds(c) >= 4 },
  { id: "nodebt", lv: 3, end: 1, ok: (G, c) => c.alive && !c.stats.maxDebt && c.cum >= 1000 * W, lost: (G, c) => c.stats.maxDebt > 0 }, { id: "zero", lv: 3, end: 1, ok: (G, c) => c.alive && mods(c).defRate <= .001 }, { id: "win2", lv: 3, end: 1, ok: (G, c) => G.level === 2 && ranking(G)[0] === c && c.alive }, { id: "oku", lv: 3, ok: (G, c) => c.cum >= 1e8 },
];
const over = G => G.phase === "end" || G.phase === "over";
const aimState = (G, c, id, best) => { const a = AIMS.find(x => x.id === id); if (a.lost && a.lost(G, c) || !c.alive) return a.ok(G, c, best) ? "ok" : "ng"; const ok = a.ok(G, c, best); return a.end ? over(G) ? ok ? "ok" : "ng" : "go" : ok ? "ok" : over(G) ? "ng" : "go"; };
// ── 参謀の助言（決算結果からのフィードバック）
function advise(G, c, noLoan) {
  const out = [], L = c.last, m = mods(c);
  if (G.warnNow && EV[G.warnNow].ins && !c.ins.includes(EV[G.warnNow].ins)) out.push({ k: "insure", id: EV[G.warnNow].ins, e: G.warnNow, hot: 1 });
  if (L) {
    const burn = L.F.op;
    if (c.cash + c.ar < Math.max(80 * W, -burn * 2)) out.push({ k: "cash", hot: 1 });
    const miss = Object.entries(L.R.miss).map(([p, q]) => [p, q, q * PROD[p].price]).sort((a, b) => b[2] - a[2])[0];
    if (miss && miss[2] > L.L.sales * .15) out.push({ k: "capacity", p: miss[0], q: miss[1] });
    if (L.R.util < .55 && L.R.cap) out.push({ k: "idle", u: Math.round(L.R.util * 100) });
    if (m.defRate > .055) out.push({ k: "defect", r: (m.defRate * 100).toFixed(1) });
    if (L.bs.inv > L.L.sales * .8 && L.bs.inv > 40 * W) out.push({ k: "stock" });
  }
  const next = PRODUCTS.find(p => !unlocked(c, p.id, m) && !c.quit.includes(p.id));
  if (next) out.push({ k: "unlock", p: next.id, q: m.quality < next.minQ ? next.minQ : 0, need: next.need.filter(t => !c.tech.includes(t)) });
  const best = bestCards(G, c, noLoan);
  return { tips: out.slice(0, 3), best };
}
// 月末残高と利益の見込み（事故や故障は含まない）
function forecast(G, c, plan) {
  const { c: x, m, cap, labor } = preview(G, c, plan); let load = 0, mat = 0, rev = 0, cogs = 0;
  const want = sum(PRODUCTS, p => (plan.prod && plan.prod[p.id] || 0) * p.load), sc = Math.min(1, Math.min(cap, labor) / Math.max(1, want));
  for (const p of PRODUCTS) { if (!unlocked(x, p.id, m)) continue; const q = Math.floor((plan.prod[p.id] || 0) * sc), mu = plan.price[p.id] || 1, mc = matCost(G, x, p.id, m), own = x.stock[p.id];
    const good = q * (1 - m.defRate), s = Math.min(own.q + good, expectedOrders(G, x, p.id, mu, m)) * .88, cost = q * mc; load += q * p.load; mat += cost; rev += s * priceOf(G, p.id) * mu; if (own.q + good > 0) cogs += (own.cost + cost) * s / (own.q + good); }
  const need = Math.max(1, Math.ceil(load * m.labor / WORKER_CAP)), lab = need * WAGE + Math.max(0, need - x.workers) * HIRE, stock = mat * (plan.stockUp || 0);
  const run = lab + 18 * W + x.equip.length * W + rev * .03 + Math.max(0, rev - 700 * W) * .13 + sum(x.equip, e => e.price) * .008 * m.maint + m.upkeep + (3 * W + load * 100) * evNum(G, "power") * m.power + sum(x.ins, id => CARD[id].fee) + x.debt * .008 * m.rate * evNum(G, "rate") - m.license;
  const dep = sum(x.equip, e => Math.min(e.book, e.price / DEP)), pre = rev - cogs - run - dep - sum(x.rd, r => (r.book || 0) / Math.max(1, r.left)) - x.L.sga, tax = Math.max(0, pre - x.nol) * .3;
  // 翌月は「今月の売掛が入り、同じ規模で続く」と仮定。出ている兆候（不況など）も織り込む
  const e2 = G.pending && EV[G.pending], dm = e2 && e2.dem ? Math.min(1, e2.dem.all || 1) : 1, mm = e2 && e2.mat && e2.bad ? 1.15 : 1;
  const cash1 = x.cash + c.ar + rev * (1 - Math.max(.1, .5 - m.early)) - mat - stock - run - tax - x.debt * .02, late = rev * Math.max(.1, .5 - m.early);
  const cash2 = cash1 + late + rev * dm * (1 - Math.max(.1, .5 - m.early)) - mat * dm * mm - (run - Math.max(0, need - x.workers) * HIRE) - x.debt * .02;
  const varAdmin = rev * .03 + Math.max(0, rev - 700 * W) * .13, varPower = load * 100 * evNum(G, "power") * m.power, rdNow = sum(x.rd, r => (r.book || 0) / Math.max(1, r.left));
  const vari = cogs + varAdmin + varPower, fix = run - varAdmin - varPower + dep + rdNow + x.L.sga;
  return { vari, fix, cash2: Math.round(cash2), run, risk: 25 * W + rev * .08, cash: Math.round(x.cash + c.ar + rev * (1 - Math.max(.1, .5 - m.early)) - mat - stock - run - tax - x.debt * .02), profit: Math.round(pre - tax), rev, cap: Math.min(cap, labor), load, workers: need, m, x };
}
// 最終結果の振り返り：累計額から、足を引っ張った判断と効いた判断を選ぶ
function review(G, c) {
  const T = c.stats.tot; if (!T || T.from !== 1) return null; const inv = c.last ? c.last.bs.inv : 0, bad = [], good = [], add = (l, k, a, v = {}) => { if (a >= 15 * W) l.push({ k, a: Math.round(a), ...v }); };
  const m = mods(c), high = PRODUCTS.slice(2).filter(p => (c.stats.gp || {})[p.id] > 0), wasted = T.sga + T.rd;
  add(bad, "idle", T.idle); add(bad, "bare", T.bare, { id: T.bareId }); add(bad, "rdBad", T.rdBad); add(bad, "interest", T.interest); add(bad, "late", T.late || 0); add(bad, "stock", T.stor + (c.alive ? inv * .5 : 0));
  add(bad, "miss", T.miss * .4); if (!high.length && G.month > 9) add(bad, "tier", T.sales * .25 + 100 * W); if (T.sales < wasted * 4) add(bad, "spend", wasted * .5, { t: Math.round(wasted) }); if (m.defRate > .04) add(bad, "defect", T.cogs * m.defRate);
  const gp = Object.entries(c.stats.gp || {}).sort((a, b) => b[1] - a[1])[0]; if (gp) add(good, "prod", gp[1], { p: gp[0] });
  add(good, "claims", T.claims); if (c.stats.fusion) good.push({ k: "fusion", a: c.stats.fusion * 60 * W, q: c.stats.fusion }); if (!c.stats.maxDebt && c.alive) good.push({ k: "nodebt", a: 50 * W }); if (T.other > 200 * W) add(good, "other", T.other);
  let end = null; if (!c.alive) { const h = c.hist.slice(-3); if (h.length && h[0].o != null) { const op = sum(h, x => x.o), iv = sum(h, x => x.i), x = sum(h, y => y.x || 0); end = { n: h.length, op: Math.round(-op), iv: Math.round(-iv), x: Math.round(x), k: x > 80 * W && x > -iv ? "acc" : -iv > Math.max(80 * W, -op) ? "inv" : "op" }; } }
  const by = (a, b) => b.a - a.a; return { bad: bad.sort(by).slice(0, 3), good: good.sort(by).slice(0, 2), end };
}
const audit = c => { const inv = sum(PRODUCTS, p => c.stock[p.id].cost) + c.mat.cost; return c.cash + c.ar + inv + sum(c.equip, e => e.book) + sum(c.rd, r => r.book || 0) - c.debt - equity(c); };

const API = { MONTHS, MAX_CARDS, START_CASH, EV, newGame, startMonth, resolveMonth, closeMonth, reroll, mods, capacity, laborCap, unlocked, preview, autoPlan, aiPlan, expectedOrders, matCost, priceOf, demandOf, cardCost, canPlay, alwaysCards, loanAmount, debtLimit, rdProb, rescueOptions, doRescue, autoRescue, ranking, advise, mission, missionDone, why, picks, economics, makerMargin, AIMS, aimState, review, cashAlert, cashFix, forecast, cardValue, audit, delivery, has, count, equity, laborUnit, STYLE };
if (typeof module !== "undefined") module.exports = API; else root.FK = API;
})(typeof window !== "undefined" ? window : globalThis);
