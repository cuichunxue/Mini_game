/* FACTORY KING — 画面。エンジンの状態 G を描画し、操作を計画 plan に変えてエンジンへ渡す */
(() => {
const D = FKData, E = FK, T = FKText, { PRODUCTS, CARD, PROD, RIVALS, SEGMENTS } = D, EV = E.EV, W = 1e4, ic = FKIcon, S = FKSound;
const $ = s => document.querySelector(s), app = $("#app"), hud = $("#hud"), panel = $("#panel"), tabs = $("#tabs"), foot = $("#foot"), show = $("#show"), dlg = $("#dlg");
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const store = { get(k) { try { return JSON.parse(localStorage.getItem("factory-king-" + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem("factory-king-" + k, JSON.stringify(v)); } catch {} } };
let opt = Object.assign({ lang: /^zh/.test(navigator.language) ? 2 : /^ja/.test(navigator.language) ? 0 : /^en/.test(navigator.language) ? 1 : 0, sound: true, level: 1 }, store.get("opt")), L = opt.lang; if (!opt.v2) { opt.level = 1; opt.v2 = 1; }
let G = null, plan = null, tab = "now", auto = true, scene = null, busy = false, skip = null, openPl = false;
const t = (k, v = {}) => (Array.isArray(k) ? k : T[k])[L].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const nm = x => x.n[L], me = () => G.co[0], num = n => Math.round(n).toLocaleString("en-US");
function yen(n) {
  const s = n < 0 ? "−" : "", a = Math.abs(n);
  if (L === 1) return s + "¥" + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2) + "M" : a >= 1e4 ? num(a / 1e3) + "k" : num(a));
  const u = L ? ["亿日元", "万日元", "日元"] : ["億円", "万円", "円"]; return s + (a >= 1e8 ? (a / 1e8).toFixed(2) + u[0] : a >= 1e4 ? num(a / 1e4) + u[1] : num(a) + u[2]);
}
const sg = n => (n > 0 ? "+" : "") + yen(n), cls = n => n < 0 ? "neg" : "pos", mo = n => t("mo", { n });
let toastT; const toast = m => { const e = $("#toast"); e.textContent = m; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 1900); };
let saveT; const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(save, 120); };
const save = () => G && store.set("save", { G, plan, auto });

// ── カードの説明文（データから自動生成するので、効果と表示がずれない）
function fxLines(id) {
  const k = CARD[id], F = T.fx, c = G ? me() : null, out = [];
  if (k.act) { const f = G && G.fallen.find(x => !x.taken); return [t(T.cd[id], { a: c ? yen(E.loanAmount(c)) : "", w: f ? f.name : "" })]; }
  if (k.cat === "ins") return [t(T.cd[id]), t("cover", { n: k.cover * 100 })];
  for (const x in k.fx) { const v = k.fx[x], pc = ["eff", "demand", "rdp"].includes(x) ? (v > 0 ? "+" : "") + Math.round(v * 100) : ["cap", "supply", "rework"].includes(x) ? v : ["license", "limit"].includes(x) ? yen(v) : ["q", "deliv", "tech", "credit"].includes(x) ? (v > 0 ? "+" : "") + v : Math.round(v * 100); out.push(t(F[x], { v: pc })); }
  const un = PRODUCTS.filter(p => p.need.includes(id)); if (un.length) out.unshift(t(T.cd.unlock, { p: un.map(nm).join(L ? ", " : "・") }));
  return out;
}
function subLine(id) {
  const k = CARD[id];
  if (k.cat === "rd") return `${mo(k.months)} ${t("prob", { n: Math.round(E.rdProb(me(), k) * 100) })}`;
  if (k.upkeep) return t("fee", { a: yen(k.upkeep) }); if (k.temp) return t("temp", { n: mo(k.temp) }); return "";
}
const noLoan = () => !!G && G.aim === "nodebt";
// 点線のことばを押すと説明が出る
const term = (k, label) => T.gl[k] ? `<button type="button" class="term" data-act="term" data-id="${k}" data-l="${esc(label)}">${label}</button>` : label;
let tipsCache = null; const advice = () => tipsCache && tipsCache.m === G.month && tipsCache.h === me().hand.join() ? tipsCache : (tipsCache = { m: G.month, h: me().hand.join(), ...E.picks(G, me(), noLoan(), G.focus) });
function kard(id, pin) {
  const c = me(), k = CARD[id], sel = plan.cards.filter(x => x === id).length, ok = sel || E.canPlay(G, c, id, plan.cards), cost = E.cardCost(G, c, id), best = advice().best.includes(id);
  return `<div class="wrap"><button class="kard ${sel ? "sel" : ""} ${ok ? "" : "no"}" data-c="${k.cat}" data-act="card" data-id="${id}" draggable="true" aria-pressed="${!!sel}"><div class="art">${ic(id)}</div><div class="bd"><b>${nm(k)}${sel > 1 ? " ×" + sel : ""}</b><ul>${fxLines(id).map(x => `<li>${x}</li>`).join("")}${subLine(id) ? `<li>${subLine(id)}</li>` : ""}</ul></div><div class="ft"><span>${id === "loan" ? "+" + yen(E.loanAmount(c)) : cost ? yen(cost) : ""}</span></div>${best ? `<span class="tag good">${t("advised")}</span>` : ""}</button><button class="inf" data-act="info" data-id="${id}" aria-label="${nm(k)}: ${t("more")}">?</button>${pin ? `<button class="pin ${plan.keep === id ? "on" : ""}" data-act="keep" data-id="${id}" aria-pressed="${plan.keep === id}">${t(plan.keep === id ? "kept" : "keep")}</button>` : ""}</div>`;
}

// ── 計画
function newPlan() { plan = { cards: [], boost: [], cancel: [], bids: [], repay: 0, stockUp: 0, prod: {}, price: {}, keep: null }; auto = true; replan(); }
function replan() { if (auto) Object.assign(plan, E.autoPlan(G, me(), plan)); else { const p = E.preview(G, me(), plan); for (const k in plan.prod) if (!E.unlocked(p.c, k, p.m)) delete plan.prod[k]; } }
function toggleCard(id) {
  const k = CARD[id], c = me(), has = plan.cards.includes(id), multi = k.cat === "equip" && (k.multi || 1) > 1;
  if (has && !(multi && plan.cards.length < 3 && E.canPlay(G, c, id, plan.cards))) { plan.cards = plan.cards.filter(x => x !== id); S.play("tap"); }
  else if (E.canPlay(G, c, id, plan.cards)) { plan.cards.push(id); S.play("card"); }
  else { S.play("no"); return toast(t(plan.cards.length >= 3 ? "full" : id === "loan" ? "noLoan" : "noMoney")); }
  // 融資を外して買えなくなったカードは外す
  let l = []; for (const x of [...plan.cards].sort((a, b) => (b === "loan") - (a === "loan"))) if (E.canPlay(G, c, x, l)) l.push(x); plan.cards = l;
  replan(); render();
}

// ── 上部
function drawHud() {
  const c = me(), r = E.ranking(G).indexOf(c) + 1;
  hud.innerHTML = `<div><small>${t("month", { m: G.month })}</small><b>${esc(c.name)}</b></div><div><small>${t("cash")}</small><b class="${c.cash < 0 ? "neg" : ""}">${yen(c.cash)}</b></div><div><small>${t("cum")}</small><b class="${c.cum < 0 ? "neg" : ""}">${sg(c.cum)}</b></div><div><small>${t("rank")}</small><b>${r} / 4</b></div><button data-act="menu" aria-label="${t("menu")}"><svg viewBox="0 0 20 20" width="20"><path d="M3 5h14M3 10h14M3 15h14" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg></button><div class="bar"><i style="width:${G.month / 36 * 100}%"></i></div>`;
}
const dark = () => { const a = document.documentElement.dataset.theme; return a ? a === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
function sceneState(c, extra = {}) {
  const inv = PRODUCTS.reduce((s, p) => s + c.stock[p.id].cost, 0) + c.mat.cost;
  return { equip: c.equip.map(e => ({ id: e.id, down: e.down })), own: [...c.equip.map(e => e.id), ...c.own], workers: c.workers, stock: Math.min(1, inv / (250 * W)), rd: c.rd.length, tech: c.tech.length, util: c.last ? c.last.R.util : .5, night: dark() ? 1 : 0, rivals: G.co.slice(1).map((r, i) => ({ cap: r.alive ? E.capacity(E.mods(r)) : 300, color: RIVALS[i].color, alive: r.alive })), ...extra };
}
function drawScene(extra) { if (!scene) return; const c = G ? me() : null; let st = c && sceneState(c, extra); if (c && plan && G.phase === "plan" && plan.cards.length) { const p = E.preview(G, c, plan).c; st = sceneState(p, extra); } scene.set(st || demo()); }
const demo = () => ({ equip: ["starter", "speed", "press", "robotarm", "speed", "fiveaxis", "vision", "basic", "measure"].map(id => ({ id })), own: ["conveyor", "solar", "ware"], workers: 6, stock: .5, rd: 1, tech: 2, util: .9, night: dark() ? 1 : 0, rivals: RIVALS.map((r, i) => ({ cap: [3500, 1500, 2200][i], color: r.color, alive: true })) });

// ── 各タブ
const spark = a => { const h = a.slice(-13), lo = Math.min(...h) - .02, hi = Math.max(...h) + .02; return `<svg viewBox="0 0 70 28" aria-hidden="true"><polyline points="${(h.length < 2 ? [h[0], h[0]] : h).map((v, i, q) => `${(i / (q.length - 1) * 66 + 2).toFixed(1)},${(26 - (v - lo) / (hi - lo) * 24).toFixed(1)}`)}" fill="none" stroke="var(--good)" stroke-width="2.5" stroke-linejoin="round"/></svg>`; };
const needText = (p, c, m) => { const a = p.need.filter(x => !c.tech.includes(x)).map(x => nm(CARD[x])); if (m.quality < p.minQ) a.push(t("qNeed", { n: p.minQ })); return a.join(L === 1 ? ", " : "・"); };
function newsItem(n) {
  const e = EV[n.id]; if (n.id === "special") return "";
  const tip = n.st === "omen" ? (e.tip || e.ins) : null, tag = n.st === "omen" ? "omen" : n.st === "end" ? "" : n.st;
  const txt = n.st === "omen" ? t(e.omen) : n.st === "alert" ? t("alertMsg", { n: nm(e) }) : n.st === "start" ? t("startMsg", { d: mo(e.dur) }) : t("endMsg");
  return `<li class="news"><span class="tag ${tag}">${t({ omen: "omen", start: "started", end: "ended", alert: "alert" }[n.st])}</span>${n.st === "omen" ? "" : `<b>${nm(e)}</b>`}<span>${txt}</span>${tip || (n.st === "alert" && e.ins) ? `<span class="sub">${t("prep", { n: nm(CARD[tip || e.ins]) })}</span>` : ""}</li>`;
}
function whyText(id) { const w = E.why(G, me(), id); return { w: t("w_" + w.k, { p: PN(w), n: w.n || "", q: w.q ? num(w.q) : "", e: w.e ? nm(EV[w.e]) : "" }), pay: !["tech", "quality"].includes(w.k) && w.pay >= 5000 && w.back <= 36 ? t("payS", { a: "+" + yen(w.pay), n: w.back }) : "" }; }
const fxKeys = id => { const k = CARD[id]; return k.fx ? Object.keys(k.fx) : []; };
function explain(id) { const L1 = fxLines(id), keys = fxKeys(id), off = L1.length - keys.length, y = whyText(id); return `<ul class="exp">${L1.map((x, i) => `<li><b>${x}</b>${keys[i - off] && T.gl[keys[i - off]] && !CARD[id].act ? `<span>${t(T.gl[keys[i - off]])}</span>` : ""}</li>`).join("")}${subLine(id) ? `<li><b>${subLine(id)}</b></li>` : ""}${y.pay ? `<li><b>${y.pay}</b></li>` : ""}</ul>`; }
function cand(id, rec) {
  const fit = !rec && G.focus && (G.focus.ids || []).includes(id);
  const c = me(), k = CARD[id], on = plan.cards.includes(id), ok = on || E.canPlay(G, c, id, plan.cards), cost = E.cardCost(G, c, id);
  return `<li class="cand ${on ? "on" : ""}" data-c="${k.cat}"><div class="art">${ic(id)}</div><div class="cb"><b>${nm(k)}</b>${rec ? ` <span class="tag good">${t("advised")}</span>` : fit ? ` <span class="tag omen">${t("forMi")}</span>` : ""}<p>${whyText(id).w}</p><b class="pr1">${id === "loan" ? "+" + yen(E.loanAmount(c)) : k.cat === "ins" ? t("perMo", { a: yen(cost) }) : yen(cost)}</b></div><button class="alt ${on ? "on" : ""} ${ok ? "" : "no"}" data-act="card" data-id="${id}" aria-pressed="${on}">${t(on ? "picked" : "pick")}</button><details><summary>${t("more")}</summary>${explain(id)}</details></li>`;
}
const miText = g => t(G.month === 1 && g.k === "profit" ? "mi_first" : "mi_" + g.k, { c: g.id ? nm(CARD[g.id]) : "", e: g.e ? nm(EV[g.e]) : "", p: PN(g), n: g.n });
const aimName = id => t("m_" + id, { a: opt.best == null ? "" : yen(opt.best) }), aimSt = id => E.aimState(G, me(), id, G.bestWas), aimTag = s => `<span class="tag ${s === "ok" ? "good" : s === "ng" ? "" : "omen"}">${t("a_" + s)}</span>`;
const TAB = {
  now() {
    const c = me(), g = G.focus, urgent = G.news.filter(n => n.st !== "end" && n.id !== "special" && n.st !== "start" || n.st === "start" && n.id !== "special" && EV[n.id].bad).map(newsItem).join(""), P = advice(), ids = [...P.ids, ...plan.cards.filter(x => !P.ids.includes(x))];
    const mi = `<section class="focus"><small>${t("miT")}</small><b>${miText(g)}</b><p>${t("ms_" + g.k, { v: g.v, n: g.n, q: g.q ? g.k === "save" ? yen(g.q) : num(g.q) : "", a: yen(g.n || 0), p: PN(g) })}</p>${g.k === "save" && c.hand.includes(g.id) && !plan.cards.includes(g.id) ? `<button class="alt" data-act="keep" data-id="${g.id}" aria-pressed="${plan.keep === g.id}">${plan.keep === g.id ? "✓ " + t("keptIt") : t("keepIt")}</button>` : ""}${g.k === "quality" ? `<div class="meter"><i style="width:${Math.min(100, g.v / g.n * 100)}%"></i></div>` : ""}</section>`;
    const aim = G.aim ? `<p class="aim">${t("aimNow")}: ${aimName(G.aim)} ${aimTag(aimSt(G.aim))}</p>` : "";
    const head = mi + aim + (G.month === 1 && c.contracts.some(k => k.first) ? `<p class="sub" style="margin-top:8px">${t("coach0")}</p>` : "") + (urgent ? `<ul class="rows" style="margin-top:12px">${urgent}</ul>` : "");
    const lab = c.rd.length ? `<p class="sub" style="margin-top:8px">${t("rdT")}: ${c.rd.map(r => `${nm(CARD[r.id])}（${t("rdLeft", { n: mo(r.left) })}）`).join(L === 1 ? ", " : "・")}</p>` : "";
    const ord = G.orders.length ? `<button class="alt wide" data-act="tab" data-id="market">${t("ordHint", { n: G.orders.length })}・${t("see")}</button>` : "";
    if (opt.all) return head + TAB.cards() + `<button class="alt wide" data-act="all">${t("allOff")}</button>`;
    return `${head}<h2>${t("candT")}<span class="sub">${plan.cards.length}/3</span></h2>${P.ids.length ? `${P.rec.length ? `<button class="alt wide" style="margin:0 0 8px" data-act="advice">${t("recAll", { n: P.rec.length })}</button>` : ""}<p class="sub">${t("candSub")}</p>` : `<p>${t("candNone")}</p>`}<ul class="rows" style="margin-top:8px">${ids.map(id => cand(id, P.rec.includes(id))).join("")}</ul><button class="alt wide" data-act="all">${t("allOn")}</button>${ord}${lab}`;
  },
  market() {
    const c = me(), pv = E.preview(G, c, plan), news = G.news.map(newsItem).join("");
    return `<h2>${t("news")}</h2><ul class="rows">${news || `<li>${t("noNews")}</li>`}</ul>
<h2>${term("orders", t("orders"))}</h2><ul class="rows">${G.orders.map(o => { const can = E.unlocked(pv.c, o.p, pv.m), on = plan.bids.includes(o.id); return `<li class="ord">${ic(o.p)}<div><b>${nm(PROD[o.p])}</b> ${o.big ? `<span class="tag hot">${t("big")}</span>` : ""}<div class="sub">${t("orderSub", { q: num(o.q), u: yen(o.unit), d: mo(o.due) })}・${nm(SEGMENTS.find(s => s.id === o.seg))}</div></div>${can ? `<button class="alt ${on ? "on" : ""}" data-act="bid" data-id="${o.id}" aria-pressed="${on}">${t(on ? "bidOn" : "bid")}</button>` : `<span class="sub">${t("cantMake")}</span>`}</li>`; }).join("") || `<li>${t("noOrders")}</li>`}</ul>
<h2>${t("prices")}</h2><ul class="rows">${PRODUCTS.map(p => { const h = G.mhist[p.id], d = (h.at(-1) / (h.at(-2) || h.at(-1)) - 1) * 100, ok = E.unlocked(c, p.id); return `<li class="pr ${ok ? "" : "off"}">${ic(p.id)}<div><b>${nm(p)}</b><div class="sub">${ok ? t("demand", { q: num(E.demandOf(G, p.id)) }) : t("need", { n: needText(p, c, E.mods(c)) })}</div></div>${spark(h)}<div class="v">${yen(E.priceOf(G, p.id))}<small class="${cls(d)}">${Math.abs(d) < .05 ? "±" : d > 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(1)}%</small></div></li>`; }).join("")}</ul>`;
  },
  cards() {
    const c = me(), hand = c.hand, al = E.alwaysCards(c).filter(id => CARD[id].cat !== "ins");
    const slots = [0, 1, 2].map(i => { const id = plan.cards[i]; return id ? `<button class="slot fill" data-act="drop" data-i="${i}">${ic(id)}<span>${nm(CARD[id])}</span></button>` : `<div class="slot none">${t("empty")}</div>`; }).join("");
    return `<h2>${t("picks", { n: plan.cards.length })}<button class="alt" data-act="advice">${t("adviceBtn")}</button></h2><div class="slots" id="slots">${slots}</div>
${c.rd.length ? `<h2>${t("rdT")}</h2><ul class="rows">${c.rd.map(r => { const on = plan.boost.includes(r.id), b = r.boost + on; return `<li class="ord rdr">${ic(r.id)}<div><b>${nm(CARD[r.id])}</b><div class="sub">${t("rdLeft", { n: mo(r.left) })}・${t("prob", { n: Math.round(E.rdProb(c, CARD[r.id], b) * 100) })}</div></div>${r.boost < 2 ? `<button class="alt ${on ? "on" : ""}" data-act="boost" data-id="${r.id}" aria-pressed="${on}">${t("boost", { a: yen(CARD[r.id].cost * .25) })}</button>` : ""}</li>`; }).join("")}</ul>` : ""}
<h2>${t("hand")}${c.rerolled ? "" : `<button class="alt" data-act="reroll">${t("reroll")}</button>`}</h2><div class="grid">${hand.map(id => kard(id, !["fusion"].includes(CARD[id].cat) && id !== "acquire")).join("")}</div>
<h2>${t("always")}</h2><div class="grid">${al.map(id => kard(id)).join("")}</div>
<h2>${t("insT")}</h2><ul class="rows">${D.CARDS.filter(k => k.cat === "ins").map(k => { const inn = c.ins.includes(k.id), can = plan.cancel.includes(k.id), on = plan.cards.includes(k.id), hot = G.warnNow && EV[G.warnNow].ins === k.id; return `<li class="insr">${ic(k.id)}<div><b>${nm(k)}</b> ${hot ? `<span class="tag hot">${t("alert")}</span>` : ""}<div class="sub">${t("perMo", { a: yen(k.fee) })}・${t(T.cd[k.id])} ${t("cover", { n: k.cover * 100 })}</div></div>${inn ? `<button class="alt ${can ? "" : "on"}" data-act="cancel" data-id="${k.id}" aria-pressed="${!can}">${t(can ? "canceling" : "inForce")}</button>` : `<button class="alt ${on ? "on" : ""}" data-act="card" data-id="${k.id}" aria-pressed="${on}">${on ? "✓" : "＋"}</button>`}</li>`; }).join("")}</ul>`;
  },
  prod() {
    const c = me(), f = E.forecast(G, c, plan), cap = f.cap, ok = PRODUCTS.filter(p => E.unlocked(f.x, p.id, f.m)), lock = PRODUCTS.filter(p => !ok.includes(p));
    return `<h2>${t("capT")}<button class="alt ${auto ? "on" : ""}" data-act="auto" aria-pressed="${auto}">${t("auto")}</button></h2><div class="stack"><div class="meter" id="capbar"><i></i></div><p class="sub" id="capsub"></p></div>
${c.contracts.length ? `<h2>${t("contract")}</h2><ul class="rows">${c.contracts.map(k => `<li>${t("contractSub", { p: nm(PROD[k.p]), q: num(k.left), d: mo(k.due) })}</li>`).join("")}</ul>` : ""}
<ul class="rows" style="margin-top:14px">${ok.map(p => { const mx = Math.max(1, Math.floor(cap / p.load)); return `<li class="make" data-p="${p.id}">${ic(p.id)}<div><b>${nm(p)}</b><div class="sub" data-o="hint"></div></div><div class="sub" data-o="mg" style="text-align:right"></div><label>${t("qty")}<input type="range" id="q-${p.id}" data-k="prod" min="0" max="${mx}" value="${Math.min(mx, plan.prod[p.id] || 0)}"><output data-o="q"></output></label><label>${t("price")}<input type="range" id="p-${p.id}" data-k="price" min="70" max="140" step="5" value="${Math.round((plan.price[p.id] || 1) * 100)}"><output data-o="p"></output></label></li>`; }).join("")}
${lock.map(p => `<li class="pr off" style="grid-template-columns:48px 1fr">${ic(p.id)}<div><b>${nm(p)}</b><div class="sub">${t("need", { n: needText(p, f.x, f.m) })}</div></div></li>`).join("")}</ul>
<h2>${t("stockUp")}</h2><div class="seg">${[0, 1, 2].map(n => `<button class="alt ${plan.stockUp === n ? "on" : ""}" data-act="stockup" data-id="${n}" aria-pressed="${plan.stockUp === n}">${n ? "+" + mo(n) : t("none")}</button>`).join("")}</div><p class="sub" style="margin-top:6px">${t("stockUpSub", { a: yen(c.mat.cost) })}</p>`;
  },
  fin() {
    const c = me(), l = c.last;
    return figures() + `<h2>${t("debt")}</h2>${c.debt ? `<div class="stack"><p>${t("debtSub", { a: yen(c.debt), b: yen(Math.max(0, E.debtLimit(c) - c.debt)) })}</p><label style="display:grid;grid-template-columns:auto 1fr 96px;gap:10px;align-items:center;font-weight:700">${t("repay")}<input type="range" id="repay" min="0" max="${Math.max(0, Math.min(c.debt, Math.max(0, c.cash)))}" step="10000" value="${plan.repay}"><output id="repayo" style="text-align:right">${yen(plan.repay)}</output></label></div>` : `<p>${t("noDebt")}</p>`}` + (l ? `<h2>${t("pl")}</h2>${ledger(l)}` : `<h2>${t("plNow")}</h2><p>${t("noPl")}</p>`);
  },
  co() {
    const c = me(), m = E.mods(c), g = [["quality", m.quality], ["deliv", E.delivery(G, c, m)], ["tech", m.techScore], ["credit", c.credit]], eq = {}; c.equip.forEach(e => { (eq[e.id] = eq[e.id] || []).push(e.dur); });
    const chip = (id, x = "") => `<li>${ic(id)}${nm(CARD[id])}${x}</li>`;
    return `<h2>${t("strength")}</h2><div class="g4">${g.map(([k, v]) => `<div><span>${term(k, t(k))}</span><span class="meter"><i style="width:${v}%"></i></span><span>${Math.round(v)}</span></div>`).join("")}<div><span>${term("defect", t("defect"))}</span><span></span><span>${(m.defRate * 100).toFixed(1)}%</span></div></div>
<h2>${t("rivals")}</h2><ul class="rows">${rankRows()}</ul>
<h2>${t("assets")}</h2><ul class="chips">${Object.entries(eq).map(([id, a]) => chip(id, ` ×${a.length} <span class="sub">${t("dur", { n: Math.round(a.reduce((s, x) => s + x, 0) / a.length) })}</span>`)).join("")}</ul>
${c.tech.length + c.own.length + c.temps.length ? `<h2>${t("know")}</h2><ul class="chips">${[...c.tech, ...c.own].map(id => chip(id)).join("")}${c.temps.filter(x => CARD[x.id]).map(x => chip(x.id, ` <span class="sub">${mo(x.left)}</span>`)).join("")}</ul>` : ""}
<h2>${t("fusionT")}</h2><p class="sub">${t("fusionSub")}</p><ul class="rows" style="margin-top:8px">${D.CARDS.filter(k => k.cat === "fusion").map(k => { const h = k.of.map(x => E.has(c, x)), n = h[0] + h[1], done = c.own.includes(k.id); return `<li class="fus ${n || done ? "" : "un"}">${ic(k.id)}<div><b>${n || done ? nm(k) : "？？？"}</b> ${done ? `<span class="tag good">✓</span>` : ""}<div class="sub">${k.of.map((x, i) => h[i] ? `<b class="pos">${nm(CARD[x])}</b>` : n ? nm(CARD[x]) : t(T.cat[CARD[x].cat])).join(" ＋ ")}</div>${n ? `<div class="sub">${fxLines(k.id).join(L === 1 ? ", " : "・")}</div>` : ""}</div></li>`; }).join("")}</ul>
<h2>${t("custT")}</h2><ul class="rows">${SEGMENTS.map(s => `<li><b>${nm(s)}</b> <span class="sub">${["price", "quality", "deliv", "tech", "credit"].map((k, i) => `${t(k)}${Math.round(s.w[i] * 100)}%`).join("・")}</span></li>`).join("")}</ul>`;
  },
};
// ── 経営の数字（資金タブ）
let trend = "s";
function figures() {
  const c = me(), e = E.economics(G, c, plan), mx = Math.max(1, ...e.prod.map(p => p.per)), top = Math.max(e.rev, e.be || 0) * 1.12 || 1, gap = e.be == null ? 0 : e.rev - e.be, L1 = c.last;
  return `<details class="num" id="numbox" ${opt.num ? "open" : ""}><summary>${t("numT")}</summary><p class="sub">${t("numSub")} ${t("tapWord")}</p>
<h2>${term("be", t("beT"))}</h2><div class="g1"><p><b>${e.be == null ? t("beNone") : gap >= 0 ? t("beOk", { a: yen(gap) }) : t("beNg", { a: yen(-gap) })}</b></p>${e.be == null ? "" : `<div class="bep" role="img" aria-label="${t("beSales")} ${yen(e.rev)}, ${t("beLine")} ${yen(e.be)}"><i style="width:${e.rev / top * 100}%"></i><u style="left:${e.be / top * 100}%"></u></div><div class="bel"><span>${t("beSales")} <b>${yen(e.rev)}</b></span><span>${t("beLine")} <b>${yen(e.be)}</b></span></div>`}<div class="bel"><span>${term("fix", t("beFix"))} <b>${yen(e.fix)}</b></span><span>${term("vari", t("beVar"))} <b>${e.rev ? Math.round((1 - e.ratio) * 100) + "%" : "–"}</b></span></div>${L1 && L1.L.sales ? `<div class="bel"><span>${term("maker", t("maker"))} <b>${Math.round(E.makerMargin(L1.L) * 100)}%</b></span></div>` : ""}</div>
<h2>${t("prT")}</h2><p class="sub">${t("prSub")}</p><ul class="rows" style="margin-top:8px">${e.prod.map(p => `<li class="prf"><div class="rvh"><b>${nm(PROD[p.p])}</b><b class="${cls(p.per)}">${yen(p.per)}</b></div><div class="meter thin"><i style="width:${Math.max(0, p.per / mx * 100)}%"></i></div><div class="sub">${t("prUnit", { a: yen(p.price), b: yen(p.mat), c: yen(p.work), d: yen(p.unit), r: Math.round(p.rate) })}</div></li>`).join("")}</ul>
<h2>${t("trT")}</h2>${c.hist.length ? `<div class="seg">${[["s", "sales"], ["p", "profit"], ["cash", "cash"]].map(([k, n]) => `<button class="alt ${trend === k ? "on" : ""}" data-act="trend" data-id="${k}" aria-pressed="${trend === k}">${t(n)}</button>`).join("")}</div><div class="trv" id="trv"></div><svg id="trend" role="img" aria-label="${t("trT")}"></svg>` : `<p>${t("trNone")}</p>`}</details>`;
}
function drawTrend(sel) {
  const svg = $("#trend"); if (!svg || !svg.clientWidth) return; const h = me().hist, w = svg.clientWidth, H = 150, v = h.map(x => x[trend]), lo = Math.min(0, ...v), hi = Math.max(1e4, ...v), Y = a => 8 + (hi - a) / (hi - lo) * (H - 32), bw = (w - 8) / 36, i0 = sel == null ? h.length - 1 : sel;
  svg.innerHTML = h.map((x, i) => { const y = Y(Math.max(0, x[trend])), b = Math.max(2, Math.abs(Y(x[trend]) - Y(0))); return `<rect class="hit" data-i="${i}" x="${4 + i * bw}" y="0" width="${bw}" height="${H}" fill="transparent"/><rect pointer-events="none" x="${4 + i * bw + 1}" y="${y}" width="${Math.max(2, bw - 2)}" height="${b}" rx="2" fill="${x[trend] < 0 ? "var(--red)" : "var(--good)"}" opacity="${i === i0 ? 1 : .55}"/>`; }).join("") + `<line x1="4" x2="${w - 4}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--sub)"/>${[1, 12, 24, 36].map(m => `<text x="${4 + (m - .5) * bw}" y="${H - 4}" font-size="13" text-anchor="${m === 1 ? "start" : m === 36 ? "end" : "middle"}" fill="var(--sub)">${m}</text>`).join("")}`;
  $("#trv").innerHTML = `${t("month", { m: h[i0].m })} <b class="${cls(h[i0][trend])}">${yen(h[i0][trend])}</b>`;
}
const color = c => c.id === "you" ? "var(--yel)" : RIVALS.find(r => r.id === c.id).color;
const rankRows = () => E.ranking(G).map((c, i) => `<li class="rv"><b>${i + 1}</b><div><b>${esc(c.name)}</b><div class="sub">${c.ai ? nm(RIVALS.find(r => r.id === c.id)) : t("own")}</div></div><div class="v" style="text-align:right"><i style="display:inline-block;background:${color(c)};width:12px;height:12px"></i> <b class="${c.alive ? cls(c.cum) : "neg"}">${c.alive ? sg(c.cum) : t("broke")}</b></div></li>`).join("");
function ledger(l) {
  const X = l.L, row = (k, v, b) => v || b ? `<div class="${b ? "t" : ""}"><dt>${term(k, t(k))}</dt><dd class="${v < 0 && b ? "neg" : ""}">${yen(v)}</dd></div>` : "";
  return `<dl class="led">${row("sales", X.sales, 1)}${row("other", X.other)}${row("claims", X.claims)}${["cogs", "labor", "base", "energy", "maint", "ins", "rd", "sga", "stor", "dep", "interest", "loss", "tax"].map(k => row(k, -X[k])).join("")}${row("profit", l.profit, 1)}</dl>
<h2>${t("cf")}</h2><dl class="led">${row("op", l.F.op, 1)}${row("invst", l.F.inv, 1)}${row("fin", l.F.fin, 1)}${row("change", l.F.op + l.F.inv + l.F.fin, 1)}</dl>
<h2>${t("bs")}</h2><dl class="led">${row("cash", l.bs.cash, 1)}${row("ar", l.bs.ar)}${row("inv", l.bs.inv)}${row("fixed", l.bs.fixed)}${row("dev", l.bs.dev || 0)}${row("debt", -l.bs.debt)}${row("equity", l.bs.equity, 1)}</dl>`;
}
function liveProd() {
  const c = me(), f = E.forecast(G, c, plan), over = f.load >= f.cap * .999 && Object.entries(plan.prod).reduce((s, [p, q]) => s + (f && E.unlocked(f.x, p, f.m) ? q * PROD[p].load : 0), 0) > f.cap * 1.005, bar = $("#capbar");
  if (bar) {
    bar.firstElementChild.style.width = Math.min(100, f.load / Math.max(1, f.cap) * 100) + "%"; bar.classList.toggle("hot", over);
    $("#capsub").textContent = `${num(f.load)} / ${num(f.cap)}（${Math.round(f.load / Math.max(1, f.cap) * 100)}%）・${t("people", { n: f.workers })}・${over ? t("over") : t(auto ? "autoOn" : "manual")}`;
    for (const li of panel.querySelectorAll(".make")) { const p = li.dataset.p, q = plan.prod[p] || 0, mu = plan.price[p] || 1, o = E.expectedOrders(G, f.x, p, mu, f.m), st = c.stock[p].q, set = (k, v) => { li.querySelector(`[data-o=${k}]`).textContent = v; };
      set("q", num(q)); set("p", yen(E.priceOf(G, p) * mu)); set("hint", t("expct", { q: num(o) }) + (st ? "・" + t("stock", { q: num(st) }) : "")); set("mg", t("margin", { a: yen(E.priceOf(G, p) * mu - E.matCost(G, f.x, p, f.m) / (1 - f.m.defRate) - E.laborUnit(G, f.m) * PROD[p].load) })); }
  }
  const w = E.cashAlert(G, c, plan), al = foot.querySelector("#al"); al.hidden = !w;
  if (w) { al.className = "full" + (w.sure ? " sure" : ""); al.innerHTML = `<span>${alertText(w)}</span><button data-act="fix">${t("alFix")}</button>`; }
  foot.querySelector("#fc").innerHTML = `<small>${t("endCash")}</small><b class="${cls(f.cash)}">${yen(f.cash)}</b><small>${t("estP")} <button type="button" class="term ${cls(f.profit)}" data-act="nums" aria-label="${t("estP")} ${sg(f.profit)} ${t("openNum")}">${sg(f.profit)}</button></small>`;
}
// 描き直しても、キーボードの位置を同じボタンに戻す
const focusKey = () => { const a = document.activeElement; return a && app.contains(a) && a !== document.body ? a.id ? "#" + a.id : a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.id ? `[data-id="${a.dataset.id}"]` : ""}` : a.tagName === "SUMMARY" ? "@" + [...panel.querySelectorAll("summary")].indexOf(a) : "" : ""; };
const refocus = k => { if (!k) return; const e = k[0] === "@" ? panel.querySelectorAll("summary")[+k.slice(1)] : app.querySelector(k) || panel.querySelector("button"); if (e) e.focus({ preventScroll: true }); };
let byKey = false; addEventListener("keydown", () => { byKey = true; }, true); addEventListener("pointerdown", () => { byKey = false; }, true);
const toGo = () => { if (byKey) { const b = foot.querySelector(".go"); if (b) b.focus({ preventScroll: true }); } };
const alertText = w => t(w.sure ? "alSure" : "alMay", { t: t("al" + w.when, { a: yen(w.a) }) });
function render(keepScroll = true) {
  const back = focusKey();
  const y = panel.scrollTop; app.className = "work"; drawHud();
  const dots = { market: G.orders.length, now: plan.cards.length };
  tabs.innerHTML = [["now", "tNow"], ["market", "tMarket"], ["prod", "tProd"], ["fin", "tFin"], ["co", "tCo"]].map(([k, n]) => `<button role="tab" aria-selected="${tab === k}" data-act="tab" data-id="${k}">${t(n)}${dots[k] ? `<span class="dot">${dots[k]}</span>` : ""}</button>`).join("");
  panel.innerHTML = TAB[tab](); foot.innerHTML = `<div id="al" class="full" role="status" hidden></div><div id="fc"></div><button class="go" data-act="confirm">${t("confirm")}</button>`; liveProd(); panel.scrollTop = keepScroll ? y : 0; if (tab === "fin") drawTrend();
  refocus(back); saveSoon();
}

// ── 月の実行演出 → 決算
const plate = (h, p, s = t("skip")) => { show.innerHTML = `<div class="plate"><h2 class="big">${h}</h2><p>${p}</p><small>${s}</small></div>`; show.classList.add("on"); };
const wait = ms => new Promise(r => { const id = setTimeout(done, ms); function done() { clearTimeout(id); skip = null; r(); } skip = done; });
const PN = k => k.p ? nm(PROD[k.p]) : "";
function logText(l) {
  const b = l.back ? t("l_back", { b: yen(l.back) }) : "", e = EV[l.k];
  if (l.inc) return [t(l.a ? "l_inc" : "l_incE", { n: nm(e), a: yen(l.a), b }), "bad"];
  const kind = ["breakdown", "late", "rdNg", "rescue"].includes(l.k) ? "bad" : ["award", "media", "delivered", "rdOk", "fusion", "acquire", "grantOk", "won", "suitWin", "strikeSafe"].includes(l.k) ? "good" : "";
  return [t("l_" + l.k, { n: l.id ? nm(CARD[l.id] || EV[l.id]) : "", a: l.a ? yen(l.a) : "", b, p: PN(l), q: l.q ? num(l.q) : "", w: esc(l.who || "") }), kind];
}
async function runMonth() {
  if (busy) return; busy = true; app.className = ""; S.play("build"); G.focus0 = G.focus; const bought = plan.cards.some(id => CARD[id].cat === "equip" || CARD[id].cat === "fusion"), fused = plan.cards.some(id => CARD[id].cat === "fusion");
  E.resolveMonth(G, plan); save(); const c = me(), R = c.R || c.last.R, log = c.log || c.last.log, X = c.L || c.last.L;
  tabs.innerHTML = ""; foot.innerHTML = `<button class="go full" data-act="skip">${t("skip")}</button>`; toGo();
  S.hum(1); drawScene({ util: R.util }); if (fused) S.play("fuse");
  const made = Object.entries(R.made); panel.innerHTML = `<ul class="rows">${made.map(([p, m]) => `<li class="ord">${ic(p)}<b>${nm(PROD[p])}</b><b>${num(m.q)}</b></li>`).join("")}</ul>`; panel.scrollTop = 0;
  S.play("work"); plate(t("phProd"), t("madeN", { q: num(made.reduce((s, [, m]) => s + m.q - m.bad, 0)) })); await wait(bought ? 1500 : 1100);
  S.play("coin"); plate(t("phSell"), `${t("sales")} ${yen(X.sales)}`); panel.innerHTML = `<ul class="rows">${soldRows(R)}</ul>`; await wait(1200);
  const inc = log.filter(l => l.inc || ["breakdown", "award", "media", "suitWin", "strikeSafe", "rdOk", "rdNg", "dodged"].includes(l.k));
  if (inc.length) { const hard = inc.find(l => l.inc); S.play(hard ? "alarm" : inc.some(l => ["award", "rdOk"].includes(l.k)) ? "good" : "tap"); drawScene({ util: R.util, fire: hard && hard.k === "fire", rain: hard && hard.k === "flood" }); panel.innerHTML = `<ul class="log">${inc.map(l => { const [x, k] = logText(l); return `<li class="${k}">${x}</li>`; }).join("")}</ul>`; const [x] = logText(hard || inc[0]); plate(t("phEv"), x); await wait(hard ? 2600 : 1700); }
  show.classList.remove("on"); S.hum(0); busy = false; phase();
}
const soldRows = R => Object.entries(R.sold).filter(([, s]) => s.q || s.ord).map(([p, s]) => `<li class="ord">${ic(p)}<div><b>${nm(PROD[p])}</b><div class="sub">${t("soldSub", { q: num(s.q), a: yen(s.rev) })}</div>${R.miss[p] > s.q * .05 && R.miss[p] > 2 ? `<div class="sub neg">${t("missed", { q: num(R.miss[p]) })}</div>` : ""}</div></li>`).join("");
function tipText(a) { const n = a.id ? nm(CARD[a.id]) : ""; return t("a_" + a.k, { n: a.k === "unlock" ? [...a.need.map(x => nm(CARD[x])), a.q ? t("qNeed", { n: a.q }) : ""].filter(Boolean).join(L === 1 ? ", " : "・") : n, e: a.e ? nm(EV[a.e]) : "", p: PN(a), q: a.k === "capacity" ? num(a.q) : "", u: a.u, r: a.r }); }
function report() {
  const c = me(), l = c.last; app.className = ""; drawHud(); tabs.innerHTML = ""; const dead = G.fallen.filter(f => f.month === G.month), adv = E.advise(G, c).tips;
  const f0 = G.focus0, fd = f0 && E.missionDone(G, c, f0);
  panel.innerHTML = `<div class="score ${l.profit < 0 ? "loss" : ""}"><p>${t("report", { m: G.month })}・${t(l.profit < 0 ? "red" : "black")}</p><div class="big">${sg(l.profit)}</div><p>${t("sales")} ${yen(l.L.sales)}　${t("util")} ${Math.round(l.R.util * 100)}%</p></div>${f0 ? `<p class="aim">${t("miT")}: ${miText(f0)} <span class="tag ${fd ? "good" : ""}">${t(fd ? "miOk" : "miNg")}</span></p>` : ""}
${l.log.length || dead.length ? `<h2>${t("happened")}</h2><ul class="log">${dead.map(f => `<li class="good">${t("l_dead", { w: f.name })}</li>`).join("")}${l.log.map(x => { const [a, k] = logText(x); return `<li class="${k}">${a}</li>`; }).join("")}</ul>` : ""}
${adv.length ? `<h2>${t("adv")}</h2><ul class="rows">${adv.map(a => `<li>${tipText(a)}</li>`).join("")}</ul>` : ""}
<h2>${t("soldT")}</h2><ul class="rows">${soldRows(l.R)}</ul>
<h2>${t("rivalT")}</h2><ul class="rows">${G.co.slice(1).map(r => r.alive || r.deadMonth === G.month ? `<li class="rv"><i style="background:${color(r)}"></i><div><b>${r.name}</b><div class="sub">${r.last.R.cards.map(id => nm(CARD[id])).join(L === 1 ? ", " : "・") || t("idleR")}</div></div><b class="${r.alive ? cls(r.last.profit) : "neg"}">${r.alive ? sg(r.last.profit) : t("broke")}</b></li>` : "").join("")}</ul>
<details><summary>${t("showPl")}</summary><h2>${t("plNow")}</h2>${ledger(l)}</details>`;
  panel.scrollTop = 0; foot.innerHTML = `<div><small>${t("cash")}</small><b class="${cls(c.cash)}">${yen(c.cash)}</b></div><button class="go" data-act="next">${G.phase === "end" ? t("final") : t("next", { m: G.month + 1 })}</button>`; toGo(); drawScene(); S.play(l.profit < 0 ? "bad" : "good");
  if (G.aim && !G.aimHit && aimSt(G.aim) === "ok") { G.aimHit = 1; toast(t("aimGot", { n: aimName(G.aim) })); S.play("win"); save(); }
}
function rescue() {
  const c = me(); app.className = ""; drawHud(); tabs.innerHTML = ""; const o = E.rescueOptions(G, c).filter(x => x.gain > 0), ok = c.cash >= 0;
  const lab = x => x.k === "sell" ? t("rSell", { n: nm(CARD[x.id]) }) : x.k === "quit" ? t("rQuit", { n: nm(PROD[x.p]) }) : t({ loan: "rLoan", dump: "rDump", rd: "rRd" }[x.k]);
  panel.innerHTML = `<div class="score ${ok ? "" : "loss"}"><p>${t(ok ? "clear" : "short")}</p><div class="big">${yen(Math.abs(c.cash))}</div></div>${ok ? "" : `<p>${t("rescueSub", { a: yen(-c.cash) })}</p>`}<ul class="rows" style="margin-top:12px">${o.map((x, i) => `<li class="ord">${ic(x.id || x.p || { loan: "loan", dump: "stockopt", rd: "nano" }[x.k])}<b>${lab(x)}</b><button class="alt" data-act="res" data-id="${i}">+${yen(x.gain)}</button></li>`).join("")}</ul>`;
  rescue.o = o; foot.innerHTML = `<button class="go full" data-act="resend">${t(ok ? "rOk" : "rNg")}</button>`; if (byKey) { const b = panel.querySelector("button"); (ok || !b ? foot.querySelector(".go") : b).focus({ preventScroll: true }); }
}
// ── 最終結果
function headline() {
  const c = me(), s = c.stats, r = E.ranking(G).indexOf(c) + 1;
  if (!c.alive) return s.sales > 5000 * W ? t("h_sales", { a: yen(s.sales) }) : s.loss > 400 * W && s.claims < 50 * W ? t("h_ins", { a: yen(s.loss) }) : t("h_dead", { m: c.deadMonth });
  if (s.minCash < 30 * W && c.cum > 1000 * W) return t("h_come", { a: yen(Math.max(0, s.minCash)), b: yen(c.cum) }); if (r === 1) return t("h_win1"); if (c.cum < 0) return t("h_minus", { a: yen(c.cum) });
  if (!s.maxDebt) return t("h_clean", { a: yen(c.cum) }); return t("h_mid", { a: yen(c.cum) });
}
const shareText = () => { const c = me(), r = E.ranking(G).indexOf(c) + 1; return t("share", { h: headline(), c: c.name, r: c.alive ? t("sRank", { n: r }) : t("sBroke"), p: sg(c.cum), q: num(c.stats.made), d: c.stats.rd, s: G.seed }); };
const statList = () => { const c = me(), s = c.stats; return [["sMade", t("pcs", { q: num(s.made) })], ["sales", yen(s.sales)], ["sDef", ((s.def || 0) * 100).toFixed(2) + "%"], ["sRd", t("cnt", { q: s.rd })], ["sFus", t("cnt", { q: s.fusion })], ["sDebt", yen(s.maxDebt)]]; };
function lineChart(svg) {
  const w = svg.clientWidth || 340, h = 190, all = G.co.flatMap(c => c.hist.map(x => x.cum)).concat(0), lo = Math.min(...all), hi = Math.max(...all, 1e6), X = m => 12 + (m - 1) / 35 * (w - 104), Y = v => h - 24 - (v - lo) / (hi - lo) * (h - 44); let lab = [];
  const s = G.co.map(c => { const e = c.hist.at(-1); if (!e) return ""; lab.push([Y(e.cum), c.ai ? c.name : t("own"), color(c), X(e.m)]); return `<polyline points="${c.hist.map(x => X(x.m).toFixed(1) + "," + Y(x.cum).toFixed(1))}" fill="none" stroke="${color(c)}" stroke-width="${c.ai ? 2.5 : 5}" stroke-linejoin="round" stroke-linecap="round"/>`; }).reverse().join("");
  lab.sort((a, b) => a[0] - b[0]); for (let i = 1; i < lab.length; i++) lab[i][0] = Math.max(lab[i][0], lab[i - 1][0] + 16); const ov = lab.at(-1)[0] - (h - 12); if (ov > 0) lab.forEach(l => l[0] -= ov);
  svg.innerHTML = `<line x1="12" x2="${w - 92}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--line)" stroke-width="2"/>${s}${lab.map(l => `<rect x="${w - 86}" y="${l[0] - 5}" width="9" height="9" rx="2" fill="${l[2]}"/><text x="${w - 73}" y="${l[0] + 4}" font-size="13" font-weight="700" fill="var(--ink)">${esc(l[1])}</text>`).join("")}<text x="12" y="${h - 6}" font-size="13" fill="var(--sub)">1</text><text x="${w - 104}" y="${h - 6}" font-size="13" fill="var(--sub)">36</text>`;
}
function aimHtml() { return `${G.aim ? `<p class="aim">${t("aimNow")}: ${G.aim === "best" && G.bestWas != null ? t("m_best", { a: yen(G.bestWas) }) : aimName(G.aim)} ${aimTag(aimSt(G.aim))}</p>` : ""}${G.newAims && G.newAims.length ? `<h2>${t("aimNew")}</h2><ul class="chips">${G.newAims.map(x => `<li class="ach">${x === "best" ? t("m_best", { a: yen(G.bestWas) }) : aimName(x)}</li>`).join("")}</ul>` : ""}<p class="sub" style="margin-top:8px">${t("aimAll", { n: G.aimCnt || 0 })}</p>`; }
function reviewHtml() {
  const c = me(), r = E.review(G, c); if (!r) return ""; const e = r.end, win = c.alive && E.ranking(G)[0] === c;
  const bad = r.bad.slice(0, win ? 1 : 3).map(b => `<li><div class="rvh"><b>${T["b_" + b.k][L]}</b><b class="neg">−${yen(b.a)}</b></div><div class="sub">${t("next1", { x: T["b_" + b.k][L + 3].replace("{n}", b.id ? nm(CARD[b.id]) : "") })}</div></li>`).join("");
  const good = r.good.map(g => `<li><div class="rvh"><b>${t("g_" + g.k, { p: PN(g), q: g.q })}</b>${["fusion", "nodebt"].includes(g.k) ? "" : `<b class="pos">+${yen(g.a)}</b>`}</div></li>`).join("");
  const B = bad && `<h3>${t("rvBad")}</h3><ul class="rows">${bad}</ul>`, Q = good && `<h3>${t("rvGood")}</h3><ul class="rows">${good}</ul>`, amt = e && { inv: e.iv, acc: e.x, op: e.op }[e.k];
  return `<h2>${t("rvT")}</h2>${e ? `<p>${amt > 0 ? t("end_" + e.k, { n: e.n, a: yen(amt) }) : t("end_low")}</p>` : ""}${win ? Q + B : B + Q}<p class="sub">${t("rvEst")}</p>`;
}
function finale() {
  record(); const c = me(), r = E.ranking(G).indexOf(c) + 1, win = c.alive && r === 1; app.className = ""; drawHud(); tabs.innerHTML = ""; S.mood(0); S.play(win ? "win" : c.alive ? "good" : "lose");
  panel.innerHTML = `<div class="score ${c.alive ? "" : "loss"}"><p class="big" style="font-size:24px">${c.alive ? win ? t("winT") : t("endT", { n: r }) : t("overT")}</p><div class="big">${sg(c.cum)}</div><p>${headline()}</p></div>${c.alive ? "" : `<p>${t("overSub", { m: c.deadMonth })}</p>`}
${aimHtml()}${reviewHtml()}
<div class="btns"><button class="go" data-act="image">${t("img")}</button><button class="alt" data-act="copy">${t("copy")}</button><a class="alt" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText())}">${t("postX")}</a></div><div id="txt"></div>
<ul class="rows">${rankRows()}</ul><h2>${t("chart")}</h2><svg id="line" role="img" aria-label="${t("chart")}"></svg><ul class="stats">${statList().map(([k, v]) => `<li><small>${t(k)}</small><b>${v}</b></li>`).join("")}</ul>${c.last ? `<details><summary>${t("showPl")}</summary>${ledger(c.last)}</details>` : ""}`;
  panel.scrollTop = 0; foot.innerHTML = `<button class="alt" data-act="same">${t("same")}</button><button class="go" data-act="again">${t("again")}</button>`; drawScene(); lineChart($("#line"));
}
async function resultImage() {
  const w = 1080, h = 1350, cv = document.createElement("canvas"); cv.width = w; cv.height = h; const x = cv.getContext("2d"), c = me(), win = c.alive; try { await document.fonts.load('60px "Dela Gothic One"', headline() + shareText()); await document.fonts.load('700 30px "Zen Kaku Gothic New"', shareText()); } catch {}
  const F = '"Dela Gothic One","Zen Kaku Gothic New","Hiragino Sans","Noto Sans CJK JP",sans-serif', N = '"Zen Kaku Gothic New","Hiragino Sans","Noto Sans CJK JP",sans-serif', fit = (s, f, z, mw) => { do { x.font = `${f === N ? "700 " : ""}${z}px ${f}`; z -= 2; } while (x.measureText(s).width > mw && z > 18); };
  x.fillStyle = "#d8402a"; x.fillRect(0, 0, w, 150); x.fillStyle = "#fff"; fit("FACTORY KING", F, 84, 860); x.fillText("FACTORY KING", 56, 106);
  x.fillStyle = dark() ? "#12363d" : "#8fcbd3"; x.fillRect(0, 150, w, 520); if (scene) { const s = scene.shot(), k = Math.max(w / s.width, 520 / s.height), iw = s.width * k, ih = s.height * k; x.save(); x.beginPath(); x.rect(0, 150, w, 520); x.clip(); x.drawImage(s, (w - iw) / 2, 150 + (520 - ih) / 2, iw, ih); x.restore(); }
  x.fillStyle = win ? "#14474f" : "#6f2418"; x.fillRect(0, 670, w, 290); x.fillStyle = "#fff"; fit(headline(), F, 52, w - 112); x.fillText(headline(), 56, 745); x.fillStyle = "#f5c93c"; fit(sg(c.cum), F, 110, w - 112); x.fillText(sg(c.cum), 56, 870); x.fillStyle = "#d5e8e8"; fit(`${c.name}  ${t("cum")}`, N, 32, w - 112); x.fillText(`${c.name}  ${t("cum")}`, 56, 925);
  x.fillStyle = "#eef3f1"; x.fillRect(0, 960, w, 390); E.ranking(G).forEach((r, i) => { const y = 1015 + i * 52; x.fillStyle = r.ai ? RIVALS.find(v => v.id === r.id).color : "#f5c93c"; x.fillRect(56, y - 24, 26, 26); x.fillStyle = "#14282d"; x.font = `700 32px ${N}`; x.fillText(i + 1, 100, y); fit(r.name, N, 32, 440); x.fillText(r.name, 140, y); const v = r.alive ? sg(r.cum) : t("broke"); x.font = `700 32px ${N}`; x.fillStyle = r.alive && r.cum >= 0 ? "#14282d" : "#cf3a22"; x.textAlign = "right"; x.fillText(v, w - 56, y); x.textAlign = "left"; });
  statList().slice(0, 4).forEach(([k, v], i) => { const px = 56 + i * 246; x.fillStyle = "#4b6167"; fit(t(k), N, 26, 230); x.fillText(t(k), px, 1258); x.fillStyle = "#14282d"; fit(v, N, 38, 230); x.fillText(v, px, 1304); }); return cv;
}
async function showImage() {
  const cv = await resultImage(), url = cv.toDataURL("image/png"); open(`<img src="${url}" alt="${esc(headline())}"><div class="btns"><button class="go" id="dl">${t("saveImg")}</button><button class="alt" data-act="shut">${t("close")}</button></div><p class="sub">${t("imgHint")}</p>`);
  const blob = await new Promise(r => cv.toBlob(r, "image/png")), name = "factory-king-" + G.seed + ".png"; let dl = null; const inside = !!(window.claude && claude.use); if (inside) { try { dl = await claude.use("downloads"); } catch {} }
  const b = $("#dl"); if (!b) return; if (inside && !dl) { b.remove(); return; }
  b.onclick = async () => { try { if (dl) await dl.save({ filename: name, data: blob }); else { const f = new File([blob], name, { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text: shareText() }); else { const a = document.createElement("a"); a.href = url; a.download = name; a.click(); } } toast(t("saved")); } catch { toast(t("saveNg")); } };
}
// ── 進行
function phase() { if (G.phase === "plan") { render(false); drawScene(); } else if (G.phase === "rescue") { S.play("alarm"); S.mood(1); rescue(); drawScene(); } else if (G.phase === "report") report(); else if (G.phase === "end" && !G.seen) report(); else finale(); }
function begin() { E.startMonth(G); G.focus = E.mission(G, me(), noLoan()); newPlan(); tab = "now"; S.mood(G.active.some(a => EV[a.id].bad) || me().cash < 80 * W ? 1 : 0); save(); phase(); if (G.news.some(n => n.st === "alert" || n.st === "omen" && EV[n.id].bad)) S.play("alarm"); }
function found(name, seed, level) { G = E.newGame(seed, name, level); G.bestWas = opt.best ?? null; S.start(); S.play("win"); begin(); chooseAim(); }
// 難しさの違う目標を1つずつ。まだ達成していないものを優先する
function chooseAim() {
  const done = opt.aims || [], ok = a => (a.id !== "best" || opt.best != null) && (a.id !== "win2" || G.level === 2), pickA = lv => { const l = E.AIMS.filter(a => a.lv === lv && ok(a)), n = l.filter(a => !done.includes(a.id)), p = n.length ? n : l; return p[G.seed % p.length]; };
  open(`<h2>${t("aimT")}</h2><p class="sub">${t("aimSub")}</p><div class="stack" style="margin-top:12px">${[1, 2, 3].map(lv => { const a = pickA(lv); return `<button class="alt aimb" data-act="aim" data-id="${a.id}"><span class="sub">${t("aimLv" + lv)}</span><b>${aimName(a.id)}</b></button>`; }).join("")}<button class="alt" data-act="shut">${t("aimSkip")}</button></div>`);
}
// 結果を記録（自己ベスト・達成した目標・次の強さのおすすめ）
function record() {
  if (G.rec) return; const c = me(), hit = E.AIMS.filter(a => aimSt(a.id) === "ok").map(a => a.id), old = opt.aims || []; G.newAims = hit.filter(x => !old.includes(x)); G.aimCnt = new Set([...old, ...hit]).size; opt.aims = [...new Set([...old, ...hit])];
  opt.last = { lv: G.level, win: c.alive && E.ranking(G)[0] === c, bad: !c.alive || c.cum < 0 }; G.aimName = G.aim ? aimName(G.aim) : ""; if (c.alive) opt.best = Math.max(opt.best ?? -1e12, c.cum); G.rec = 1; store.set("opt", opt); save();
}
const open = h => { dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); };
function setLang(n) { opt.lang = L = n; store.set("opt", opt); document.documentElement.lang = ["ja", "en", "zh"][n]; }
const langBtns = () => `<div class="lang">${["日本語", "English", "中文"].map((n, i) => `<button type="button" class="alt ${L === i ? "on" : ""}" data-act="lang" data-id="${i}" aria-pressed="${L === i}">${n}</button>`).join("")}</div>`;
function title() {
  const sv = store.get("save"), can = sv && sv.G && sv.G.v === 1 && !["over"].includes(sv.G.phase) && !sv.G.seen, val = $("#nm") ? $("#nm").value : opt.name || t("coDef"); G = null; app.className = "title"; $("#catch").textContent = t("catch"); S.mood(0);
  $("#found").innerHTML = `${can ? `<button type="button" class="go" data-act="cont">${esc(sv.G.co[0].name)}: ${t("cont", { m: sv.G.month })}</button>` : ""}<label>${t("coName")}<input id="nm" maxlength="14" value="${esc(val)}" autocomplete="off"></label><div class="two"><label>${t("level")}<select id="lv"><option value="1" ${opt.level === 1 ? "selected" : ""}>${t("lv1")}</option><option value="2" ${opt.level !== 1 ? "selected" : ""}>${t("lv2")}</option></select></label><label>${t("seed")}<input id="sd" inputmode="numeric" maxlength="7" value="${Math.floor(Math.random() * 9e5 + 1e5)}"></label></div>${opt.last && (opt.last.win && opt.last.lv === 1 || opt.last.bad && opt.last.lv === 2) ? `<p class="sub">${t(opt.last.win ? "lvTry" : "lvEase")}</p>` : ""}<button class="${can ? "alt" : "go"}">${t("start")}</button><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">${langBtns()}<button type="button" class="alt" data-act="how">${t("how")}</button></div>`;
  drawScene();
}
const how = () => open(`<h2>${t("how")}</h2><ol>${t("howto").split("|").map(x => `<li>${x}</li>`).join("")}</ol><button class="go" data-act="shut">${t("close")}</button>`);
const menu = () => open(`<div class="stack"><h2>${t("menu")}</h2><button class="alt" data-act="snd">${t("sound")}: ${t(opt.sound ? "on" : "off")}</button><button class="alt" data-act="gfx">${t("draw")}: ${t(scene && scene.kind === "three" ? "draw3" : "draw2")}</button><button class="alt" data-act="how">${t("how")}</button>${langBtns()}<p class="sub">${t("seed")}: ${G ? G.seed : ""}</p><button class="alt" data-act="home">${t("back")}</button><button class="go" data-act="shut">${t("close")}</button></div>`);
const ACT = {
  tab(id) { tab = id; S.play("tap"); render(false); }, card(id) { toggleCard(id); drawScene(); }, drop(_, e) { plan.cards.splice(+e.dataset.i, 1); replan(); render(); drawScene(); },
  keep(id) { plan.keep = plan.keep === id ? null : id; render(); }, reroll() { if (E.reroll(G, me())) { plan.cards = plan.cards.filter(x => me().hand.includes(x) || CARD[x].always); replan(); S.play("card"); save(); render(); } else toast(t("noMoney")); },
  advice() { plan.cards = []; const a = advice(), ins = a.tips.filter(x => x.k === "insure").map(x => x.id); for (const id of [...ins, ...a.best]) if (E.canPlay(G, me(), id, plan.cards)) plan.cards.push(id); replan(); S.play("card"); render(); drawScene(); if (!plan.cards.length) toast(t("a_cash")); },
  bid(id) { id = +id; plan.bids = plan.bids.includes(id) ? plan.bids.filter(x => x !== id) : [...plan.bids, id]; S.play("tap"); render(); }, boost(id) { if (!plan.boost.includes(id) && me().cash < CARD[id].cost * .25) return toast(t("noMoney")); plan.boost = plan.boost.includes(id) ? plan.boost.filter(x => x !== id) : [...plan.boost, id]; replan(); render(); },
  cancel(id) { plan.cancel = plan.cancel.includes(id) ? plan.cancel.filter(x => x !== id) : [...plan.cancel, id]; render(); }, auto() { auto = !auto; replan(); render(); }, stockup(id) { plan.stockUp = +id; render(); },
  term(id, e) { open(`<h2>${esc(e.dataset.l)}</h2><p>${t(T.gl[id])}</p><button class="go" style="width:100%;margin-top:14px" data-act="shut">${t("close")}</button>`); },
  info(id) { open(`<h2>${nm(CARD[id])}</h2><p>${whyText(id).w}</p>${explain(id)}<button class="go" style="width:100%;margin-top:14px" data-act="shut">${t("close")}</button>`); },
  all() { opt.all = !opt.all; store.set("opt", opt); S.play("tap"); render(false); }, trend(id) { trend = id; const y = panel.scrollTop; render(); panel.scrollTop = y; }, nums() { opt.num = true; store.set("opt", opt); tab = "fin"; render(false); }, aim(id) { G.aim = id; tipsCache = null; dlg.close(); save(); render(); },
  confirm() { const w = E.cashAlert(G, me(), plan); if (w && w.sure && w.when === 0) open(`<div class="stack"><h2>${alertText(w)}</h2><p>${t("alQ")}</p><button class="go" data-act="fix">${t("alFix")}</button><button class="alt" data-act="force">${t("alGo")}</button></div>`); else runMonth(); },
  force() { dlg.close(); runMonth(); },
  fix() { dlg.close(); const b = E.cashAlert(G, me(), plan), f = E.cashFix(G, me(), plan, noLoan()), same = f.cards.join() === plan.cards.join() && !plan.stockUp && !plan.repay && !plan.boost.length && auto; if (!same || f.ok) { plan.cards = f.cards; plan.stockUp = plan.repay = 0; plan.boost = []; auto = true; replan(); } const a = E.cashAlert(G, me(), plan); toast(t(!a ? "alDone" : same || a.a >= b.a ? "alNone" : "alHalf")); S.play(a ? "no" : "card"); save(); render(); drawScene(); }, skip() { if (skip) skip(); }, next() { if (G.phase === "end") { G.seen = 1; save(); finale(); } else begin(); }, res(id) { E.doRescue(G, me(), rescue.o[+id]); S.play("coin"); save(); rescue(); drawScene(); }, resend() { E.closeMonth(G); if (G.phase === "over") G.seen = 1; save(); phase(); },
  menu, how, shut() { dlg.close(); }, snd() { opt.sound = !opt.sound; S.set(opt.sound); store.set("opt", opt); menu(); }, gfx() { if (scene) { opt.flat = scene.kind === "three"; scene.swap(opt.flat); store.set("opt", opt); } menu(); }, home() { dlg.close(); save(); busy = false; title(); },
  lang(id) { setLang(+id); if (dlg.open) menu(); if (!G) { $("#nm").value = T.coDef.includes($("#nm").value) ? t("coDef") : $("#nm").value; title(); } else if (!busy) phase(); },
  cont() { const s = store.get("save"); G = s.G; plan = s.plan; auto = s.auto; tab = "now"; if (!G.focus && G.phase === "plan") G.focus = E.mission(G, me(), noLoan()); if (G.phase === "plan") plan.cards = plan.cards || []; S.start(); phase(); }, again() { title(); }, same() { found(me().name, G.seed, G.level); }, image: showImage,
  async copy() { try { await navigator.clipboard.writeText(shareText()); toast(t("copied")); } catch { $("#txt").innerHTML = `<p class="sub">${t("copyNg")}</p><textarea rows="7" readonly></textarea>`; const a = $("#txt textarea"); a.value = shareText(); a.select(); } },
};
document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b) { S.start(); if (busy && !["skip", "menu", "shut", "snd", "how", "gfx"].includes(b.dataset.act)) return; ACT[b.dataset.act](b.dataset.id, b); } });
show.addEventListener("click", () => skip && skip());
$("#found").addEventListener("submit", e => { e.preventDefault(); const go = () => { const n = $("#nm").value.trim() || t("coDef"); opt.level = +$("#lv").value; opt.name = n; store.set("opt", opt); found(n, Math.max(1, parseInt($("#sd").value.replace(/\D/g, ""), 10) || 1), opt.level); };
  if ($("[data-act=cont]")) { open(`<h2>${t("resetQ")}</h2><div class="btns"><button class="go" id="yes">${t("yes")}</button><button class="alt" data-act="shut">${t("no")}</button></div>`); $("#yes").onclick = () => { dlg.close(); go(); }; } else go(); });
panel.addEventListener("input", e => { const i = e.target; if (i.dataset.k) { const p = i.closest("[data-p]").dataset.p; if (auto) { auto = false; const b = $("[data-act=auto]"); b.classList.remove("on"); b.setAttribute("aria-pressed", false); } plan[i.dataset.k][p] = i.dataset.k === "price" ? i.value / 100 : +i.value; liveProd(); } else if (i.id === "repay") { plan.repay = +i.value; $("#repayo").textContent = yen(plan.repay); liveProd(); } });
panel.addEventListener("change", e => { if (e.target.id === "repay") { replan(); liveProd(); } save(); });
panel.addEventListener("toggle", e => { if (e.target.id === "numbox") { opt.num = e.target.open; store.set("opt", opt); drawTrend(); } }, true);
for (const n of ["pointermove", "click"]) panel.addEventListener(n, e => { const r = e.target.closest && e.target.closest("#trend .hit"); if (r) drawTrend(+r.dataset.i); });
// ドラッグでスロットへ（マウス）。タップでも同じ操作ができる
let drag = null; panel.addEventListener("dragstart", e => { const k = e.target.closest("[data-act=card]"); if (k) { drag = k.dataset.id; e.dataTransfer.setData("text/plain", drag); const s = $("#slots"); s && s.classList.add("over"); } });
panel.addEventListener("dragover", e => { if (drag && e.target.closest("#slots")) e.preventDefault(); }); panel.addEventListener("drop", e => { if (drag && e.target.closest("#slots")) { e.preventDefault(); if (!plan.cards.includes(drag) || (CARD[drag].multi || 1) > 1) toggleCard(drag); drawScene(); } }); panel.addEventListener("dragend", () => { drag = null; const s = $("#slots"); s && s.classList.remove("over"); });
for (const n of ["pagehide", "visibilitychange"]) addEventListener(n, () => { if (G && saveT) save(); }, true);
addEventListener("resize", () => { const s = $("#line"); if (s && G) lineChart(s); drawTrend(); }); new MutationObserver(() => drawScene()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
// ── 起動：Three.js（同梱）を読み、5秒以内に来なければ2.5D描画で始める
setLang(L); S.set(opt.sound); title();
const boot = () => { if (scene) return; scene = FKScene.create($("#view"), opt.flat); drawScene(); }, s3 = document.createElement("script"); s3.src = "../shared/three.min.js"; s3.onload = s3.onerror = boot; document.head.append(s3); setTimeout(boot, 5000);
window.FKDebug = { get G() { return G; }, get scene() { return scene; }, set(g) { G = g; phase(); } };
})();
