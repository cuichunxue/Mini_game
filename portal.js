/* Mini Game Arcade — 一覧・さがす・マイページ・感想・プレイ画面 */
(() => {
  "use strict";

  /* ---------- storage ---------- */
  const LS_CUSTOM = "arcade.customGames";
  const LS_HIDDEN = "arcade.hiddenGames";
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  // IndexedDB for uploaded HTML files (can be larger than localStorage allows)
  const idb = (() => {
    let p;
    const open = () => p ??= new Promise((res, rej) => {
      const r = indexedDB.open("arcade", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("files");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = async (mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction("files", mode);
        const req = fn(t.objectStore("files"));
        t.oncomplete = () => res(req && req.result);
        t.onerror = () => rej(t.error);
      });
    };
    return {
      get: k => tx("readonly", s => s.get(k)),
      put: (k, v) => tx("readwrite", s => s.put(v, k)),
      del: k => tx("readwrite", s => s.delete(k)),
    };
  })();

  /* ---------- data ---------- */
  const V = encodeURIComponent(window.GAMES_VERSION || "");
  const VER = window.VERSIONS || {}; // 中身ごとの印。変わったゲームだけ読み直しになる（tools/build.py が作る）
  const verGame = id => VER[id]?.[0] || V, verImg = id => VER[id]?.[1] || V;
  const REPO = "https://github.com/cuichunxue/mini_game";
  const CAT = window.CATALOG || {};
  const GENRES = {
    race: ["🏁", "レース・滑走"], sport: ["🏆", "スポーツ"], battle: ["⚔️", "たたかう"], sky: ["✈️", "空・高い所"],
    food: ["🍳", "たべもの"], skill: ["🎯", "職人・タイミング"], chaos: ["🌪️", "大さわぎ"], story: ["🧭", "人生・経営・冒険"],
  };
  const MOODS = {
    l: ["😆", "笑いたい", "おバカ全開"], s: ["💥", "スカッと", "斬る・壊す"], v: ["💨", "スピード", "とにかく速い"],
    q: ["⏱️", "すぐ終わる", "すき間時間に"], e: ["👆", "かんたん操作", "タップや長押し"], z: ["🧠", "じっくり", "腰をすえて"],
    p: ["👥", "みんなで", "1台で対戦"],
  };
  // 小学生の学習: 教科と学年（catalog.js の KIDS）
  const KIDS = window.KIDS || {};
  const SUBJECTS = { math: ["🔢", "算数"], jp: ["✏️", "国語・漢字"], sci: ["🔬", "理科・物理"], type: ["⌨️", "タイピング"], all: ["🧩", "総合"] };
  const GRADES = [1, 2, 3, 4, 5, 6];
  const kidGrade = g => { const [, a, b] = KIDS[g.id]; return a === b ? `小${a}` : `小${a}〜${b}`; };
  const kidLabel = g => `${kidGrade(g)} ${SUBJECTS[KIDS[g.id][0]][1].split("・")[0]}`;
  const byGrade = list => [...list].sort((x, y) => { const a = KIDS[x.id], b = KIDS[y.id]; return (a[2] - a[1]) - (b[2] - b[1]) || a[1] - b[1]; }); // その学年だけのものを先に
  const NEW_COUNT = 12;
  const builtin = (window.GAMES || []).map((g, i, a) => {
    const c = CAT[g.id] || [];
    return { ...g, builtin: true, idx: i, isNew: i >= a.length - NEW_COUNT, genre: c[0] || "", moods: c[1] || "", hook: c[2] || "", kw: c[3] || "" };
  });
  let custom = lsGet(LS_CUSTOM, []);
  let hidden = new Set(lsGet(LS_HIDDEN, []));
  let manage = false;
  const allGames = () => [...builtin.filter(g => !hidden.has(g.id)), ...custom];
  const findGame = id => allGames().find(g => g.id === id);

  // このブラウザに残す記録
  let favs = lsGet("arcade.favs", []);
  let hist = lsGet("arcade.hist", {});   // id -> { n: 回数, t: 最後に遊んだ時刻 }
  let votes = lsGet("arcade.votes", {}); // id -> { v: "g"|"o"|"b", r: [理由] }
  let days = lsGet("arcade.days", {});   // "2026-12-24" -> [その日に遊んだ id]
  const played = g => !!hist[g.id];

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const view = $("#view"), home = $("#home"), player = $("#player"), frame = $("#frame"), sheet = $("#sheet");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeColor = c => /^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "#3b2690";
  const fmtN = n => Number(n || 0).toLocaleString("ja-JP");
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  // 検索用: 全角半角・大文字小文字・カタカナひらがな の違いをなくす
  const norm = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const seeded = str => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0; let t = Math.imul(h ^ (h >>> 13), 3266489909); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }; };
  const playHref = g => "#/play/" + encodeURIComponent(g.id);
  const searchText = new Map();
  const textOf = g => {
    if (!searchText.has(g.id)) searchText.set(g.id, norm([g.title, g.hook, g.kw, g.description, KIDS[g.id] ? "小学生 学習 " + kidLabel(g) + GRADES.filter(n => KIDS[g.id][1] <= n && n <= KIDS[g.id][2]).map(n => ` 小${n} ${n}年生`).join("") : "", (GENRES[g.genre] || [])[1], ...[...(g.moods || "")].map(m => MOODS[m]?.[1])].join(" ")));
    return searchText.get(g.id);
  };

  /* ---------- counter (Abacus) ----------
   * 遊ばれた回数と感想の数を、登録不要の無料カウンター https://abacus.jasoncameron.dev に置く。
   * 個人を特定する情報は送らない（どのゲームに何が押されたか、の合計だけ）。
   * 1人あたり10秒に30回までなので、すべての通信をまとめて数え、10秒27回までに抑える。 */
  const COUNTER_API = "https://abacus.jasoncameron.dev";
  const COUNTER_NS = window.ARCADE_COUNTER_NS || "cuichunxue-mini-game-arcade";
  const IS_LOCAL = /^(localhost|127\.|\[::1\])/.test(location.hostname); // 開発中の確認で本番の数字を増やさない
  const queue = [], urgentQ = [], sent = [];
  let pumping = 0;
  function pump() {
    clearTimeout(pumping); pumping = 0;
    const now = Date.now();
    while (sent.length && now - sent[0] > 10500) sent.shift();
    const go = q => { sent.push(now); q.shift()(); };
    while (urgentQ.length && sent.length < 27) go(urgentQ);
    while (queue.length && sent.length < 13) go(queue); // 裏での読み込みは半分まで。残りは感想や投票のために空けておく
    if (queue.length || urgentQ.length) pumping = setTimeout(pump, Math.max(200, 10600 - (now - sent[0])));
  }
  function counter(kind, key, urgent) {
    return new Promise((res, rej) => {
      const run = async () => {
        try {
          const r = await fetch(`${COUNTER_API}/${kind}/${COUNTER_NS}/${encodeURIComponent(key)}`, { cache: "no-store", keepalive: kind === "hit" });
          if (r.status === 404 && kind === "get") return res(0); // まだ一度も押されていない
          if (!r.ok) throw new Error("counter " + r.status);
          res(Number((await r.json()).value) || 0);
        } catch (e) { rej(e); }
      };
      (urgent ? urgentQ : queue).push(run);
      pump();
    });
  }

  const LS_COUNTS = "arcade.counts2";
  const counts = { ...(window.COUNT_SNAPSHOT || {}) }; // 初めて来た人にもすぐ順位が出るように、公開時点の数字を持っておく
  let countT = {};
  { const c = lsGet(LS_COUNTS, null); if (c) { for (const k in c.counts) counts[k] = Math.max(counts[k] || 0, c.counts[k]); countT = c.t || {}; } }
  const saveCounts = () => lsSet(LS_COUNTS, { t: countT, counts });
  let loadingCounts = false;
  async function loadCounts() {
    if (loadingCounts) return;
    const stale = builtin.filter(g => Date.now() - (countT[g.id] || 0) > 30 * 60e3).sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0));
    if (!stale.length) return;
    loadingCounts = true;
    let done = 0;
    await Promise.all(stale.map(g => counter("get", g.id).then(n => {
      counts[g.id] = Math.max(n, counts[g.id] || 0); countT[g.id] = Date.now();
      document.querySelectorAll(`[data-n="${g.id}"]`).forEach(e => e.textContent = fmtN(counts[g.id]));
      if (++done % 12 === 0) saveCounts();
    }).catch(() => {})));
    saveCounts(); loadingCounts = false;
  }
  function countPlay(g) {
    let last = null;
    try { last = JSON.parse(sessionStorage.getItem("arcade.lastHit")); } catch {}
    if (last && last.id === g.id && Date.now() - last.t < 5000) return; // 再読み込みなどの二重カウントを防ぐ
    try { sessionStorage.setItem("arcade.lastHit", JSON.stringify({ id: g.id, t: Date.now() })); } catch {}
    const h = hist[g.id] || { n: 0 };
    hist[g.id] = { ...h, n: h.n + 1, t: Date.now() }; lsSet("arcade.hist", hist);
    const k = dayKey(), d = days[k] ||= [];
    if (!d.includes(g.id)) d.push(g.id);
    lsSet("arcade.days", days);
    if (!g.builtin || IS_LOCAL) return;
    counts[g.id] = (counts[g.id] || 0) + 1;
    counter("hit", g.id, true).then(n => { counts[g.id] = Math.max(n, counts[g.id]); saveCounts(); }).catch(() => {});
  }

  /* 感想の送信箱: 押した内容はまず端末に置き、送れたら消す（圏外でもなくならない）。
   * 選び直せるように、実際に送るのは画面を閉じたとき。 */
  let outbox = lsGet("arcade.outbox", []);
  let flushing = false;
  async function flush() {
    if (flushing) return;
    flushing = true;
    while (outbox.length) {
      if (!IS_LOCAL) { try { await counter("hit", outbox[0], true); } catch { setTimeout(flush, 20000); break; } }
      outbox.shift(); lsSet("arcade.outbox", outbox);
    }
    flushing = false;
  }
  const post = keys => { outbox.push(...keys); lsSet("arcade.outbox", outbox); flush(); };

  const byPopular = list => [...list].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) || (a.idx ?? 1e4) - (b.idx ?? 1e4));
  const byNew = list => [...list].sort((a, b) => (b.idx ?? 1e4) - (a.idx ?? 1e4));

  /* ---------- おすすめ ---------- */
  function likeScore(g, base) {
    let s = 0;
    const cmp = (o, w) => { if (o.genre === g.genre) s += 2 * w; for (const m of g.moods || "") if ((o.moods || "").includes(m)) s += w; };
    if (base) { cmp(base, 1); const kw = (base.kw || "").split(" "); for (const k of (g.kw || "").split(" ")) if (k && kw.includes(k)) s += 1.5; }
    else {
      for (const id of favs) { const o = findGame(id); if (o) cmp(o, 1); }
      for (const id in votes) { const o = findGame(id); if (o) cmp(o, { g: 1, o: 0, b: -.8 }[votes[id].v] || 0); }
      for (const id in hist) { const o = findGame(id); if (o) cmp(o, Math.min(hist[id].n, 5) * .15); }
    }
    return s;
  }
  function recommend(base, n, other) { // other: 気に入らなかったので、ちがう系統から出す
    const rnd = seeded(dayKey() + (base?.id || ""));
    return allGames().filter(g => g.builtin && g.id !== base?.id && votes[g.id]?.v !== "b")
      .filter(g => !other || g.genre !== base.genre)
      .map(g => [likeScore(g, base) * (other ? -.4 : 1) + (other ? Math.log1p(counts[g.id] || 0) * .8 : 0) - (played(g) ? 3 : 0) + rnd() * 1.2 + Math.log1p(counts[g.id] || 0) * .15, g])
      .sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
  }
  function dailyThree() {
    const out = [], used = new Set();
    for (const g of shuffle(builtin, seeded("daily" + dayKey()))) {
      if (hidden.has(g.id) || used.has(g.genre)) continue;
      used.add(g.genre); out.push(g);
      if (out.length === 3) break;
    }
    return out;
  }
  function streak() {
    let n = 0; const d = new Date();
    if (!days[dayKey(d)]) d.setDate(d.getDate() - 1); // 今日まだでも、昨日までの連続は保つ
    while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /* ---------- 部品 ---------- */
  const heart = `<svg aria-hidden="true"><use href="#i-heart"/></svg>`;
  const pic = g => `<span class="emoji" aria-hidden="true">${esc(g.emoji || "🎮")}</span>${g.builtin ? `<img src="thumbs/${encodeURIComponent(g.id)}.webp?v=${verImg(g.id)}" alt="" loading="lazy" decoding="async" width="480" height="360">` : ""}`;
  const favBtn = g => `<button class="fav" data-fav="${esc(g.id)}" aria-pressed="${favs.includes(g.id)}" aria-label="${esc(g.title)} をお気に入りに入れる">${heart}</button>`;
  function card(g, opt = {}) {
    const flag = opt.flag || (played(g) ? "" : g.isNew ? `<span class="flag">新着</span>` : "");
    return `<article class="card">
      <a class="thumb" href="${playHref(g)}" style="--c:${safeColor(g.color)}" aria-label="${esc(g.title)} で遊ぶ">${pic(g)}${manage ? "" : flag}${KIDS[g.id] ? `<span class="kid">${kidLabel(g)}</span>` : ""}<span class="play"></span>${opt.stamp ? `<span class="stamp"></span>` : ""}</a>
      ${favBtn(g)}
      ${manage ? `<button class="del" data-del="${esc(g.id)}" aria-label="${esc(g.title)} を削除">✕</button>` : ""}
      <button class="info" data-info="${esc(g.id)}" aria-label="${esc(g.title)} のくわしい説明"><b>${esc(g.title)}</b><span>${esc(g.hook || g.description || "")}</span><em>くわしく</em></button>
    </article>`;
  }
  const sec = (title, link, body, note) => `<section class="sec"><header><h2>${title}</h2>${link || ""}</header>${note ? `<p class="note">${note}</p>` : ""}${body}</section>`;
  const more = (href, t = "すべて見る") => `<a class="link" href="${href}">${t}</a>`;

  /* ---------- ホーム ---------- */
  const POLL = [["animal", "🐶 動物"], ["ride", "🚗 乗り物"], ["cook", "🍳 料理・お店"], ["ninja", "🥷 忍者・侍"], ["duel", "👥 2人対戦"], ["scary", "👻 ホラー・びっくり"], ["puzzle", "🧩 パズル"], ["music", "🎵 音楽・リズム"]];
  let pollN = null;
  function pollHtml() {
    const mine = lsGet("arcade.poll1", null), max = Math.max(1, ...Object.values(pollN || {}));
    return `<div class="poll">${POLL.map(([k, t]) => `<button data-poll="${k}" aria-pressed="${mine === k}" ${mine ? "disabled" : ""}>${mine && pollN ? `<i style="width:${Math.round((pollN[k] || 0) / max * 100)}%"></i>` : ""}<span>${t}</span>${mine && pollN ? `<span class="num">${fmtN(pollN[k])}票</span>` : ""}</button>`).join("")}</div>`;
  }
  async function loadPoll() {
    if (pollN || !lsGet("arcade.poll1", null)) return;
    const mine = lsGet("arcade.poll1", null);
    const r = await Promise.all(POLL.map(([k]) => counter("get", "poll1-" + k, true).catch(() => null)));
    if (r.every(x => x === null)) return;
    pollN = Object.fromEntries(POLL.map(([k], i) => [k, r[i] || 0]));
    pollN[mine] = Math.max(1, pollN[mine]);
    const el = $("#poll"); if (el) el.innerHTML = pollHtml();
  }
  const issueUrl = (title, body) => `${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;

  let noask = lsGet("arcade.noask", []);
  function askHtml() {
    const id = Object.keys(hist).sort((a, b) => hist[b].t - hist[a].t).find(id => findGame(id)?.builtin);
    if (!id || votes[id] || noask.includes(id) || (hist[id].s || 0) < 15) return "";
    const g = findGame(id);
    return `<section class="ask" id="ask"><p>「${esc(g.title)}」はどうでしたか？</p><div>${Object.entries(FACES).map(([k, f]) => `<button data-quick="${k}" data-id="${esc(id)}"><i>${f[0]}</i>${f[1]}</button>`).join("")}</div><button class="link" data-noask="${esc(id)}">いまは答えない</button></section>`;
  }
  function renderHome() {
    const all = allGames(), pop = byPopular(all.filter(g => g.builtin)), d3 = dailyThree(), today = days[dayKey()] || [];
    // 一面: 写真映えするゲームから日替わり（きょうの3本とは重ねない）
    const pool = (window.HEROES || []).map(findGame).filter(g => g && !d3.includes(g));
    const top = pool[Math.floor(seeded("top" + dayKey())() * pool.length)];
    const recent = Object.keys(hist).sort((a, b) => hist[b].t - hist[a].t).map(findGame).filter(Boolean).slice(0, 10);
    const nDone = d3.filter(g => today.includes(g.id)).length, st = streak();
    const now = new Date(), kids = byGrade(all.filter(g => KIDS[g.id]));
    view.innerHTML = `
    ${top ? `<section class="hero"><div class="wrap">
      <a class="pic" href="${playHref(top)}" aria-label="${esc(top.title)} で遊ぶ"><img src="thumbs/big-${encodeURIComponent(top.id)}.webp?v=${V}" alt="" width="960" height="720" fetchpriority="high"><span class="date">${now.getMonth() + 1}月${now.getDate()}日の一面</span></a>
      <div class="txt"><h1>${esc(top.hook || top.title)}</h1><p class="ttl">${esc(top.title)}</p>
      <div class="cta"><a class="btn primary" href="${playHref(top)}">いますぐ遊ぶ</a><button class="btn" data-info="${esc(top.id)}">くわしく</button></div></div>
    </div></section>` : ""}
    <div class="wrap">
      ${recent.length ? askHtml() : `<p class="intro">登録なし・無料で遊べる${all.length}本。</p>`}
      ${recent.length ? sec("つづきから遊ぶ", more("#/my", "記録を見る"), `<div class="shelf">${recent.map(g => card(g)).join("")}</div>`) : ""}
      ${kids.length ? sec("🎒 小学生の学習", more("#/find?k=a"), `<div class="grades">${GRADES.map(n => `<a href="#/find?k=${n}"><b>${n}</b>年生</a>`).join("")}</div><div class="shelf">${kids.map(g => card(g)).join("")}</div>`, "算数・漢字・理科などを、遊びながら。") : ""}
      ${sec("いまの気分は？", "", `<div class="moods">${Object.entries(MOODS).map(([k, m]) => `<a class="mood" href="#/find?m=${k}"><i>${m[0]}</i><span>${m[1]}<small>${m[2]}</small></span></a>`).join("")}<button class="mood" data-act="random"><i>🎲</i><span>おまかせ<small>選ばずに1本</small></span></button></div>`)}
      ${sec("きょうの3本", "", `<p class="note">毎日入れかわる3本。遊ぶとスタンプがつきます。</p><div class="daily">${d3.map(g => card(g, { stamp: today.includes(g.id), flag: " " })).join("")}</div>
        <p class="streak">${nDone === 3 ? "3本達成！ またあした、新しい3本が届きます。" : `あと${3 - nDone}本で達成。`}${st > 1 ? `<br><b class="num">${st}</b>日連続で遊んでいます` : ""}</p>`)}
      ${pop.length ? sec("人気ランキング", more("#/find?s=pop"), `<ol class="rank">${pop.slice(0, 10).map((g, i) => `<li><a href="${playHref(g)}"><span class="no">${i + 1}</span><span class="thumb" style="--c:${safeColor(g.color)}">${pic(g)}</span><span><b>${esc(g.title)}</b><small>${esc(g.hook)}</small></span><span class="n num"><span data-n="${esc(g.id)}">${fmtN(counts[g.id])}</span>回</span></a></li>`).join("")}</ol>`) : ""}
      ${favs.length || Object.keys(hist).length > 1 ? sec("あなたへのおすすめ", "", `<div class="shelf">${recommend(null, 10).map(g => card(g)).join("")}</div>`) : ""}
      ${sec("新着", more("#/find?s=new"), `<div class="shelf">${byNew(all.filter(g => g.builtin)).slice(0, 10).map(g => card(g, { flag: " " })).join("")}</div>`)}
      ${sec("ジャンルから選ぶ", "", `<div class="chips wraps">${Object.entries(GENRES).map(([k, g]) => `<a class="chip" style="display:inline-flex;align-items:center;min-height:44px" href="#/find?g=${k}">${g[0]} ${g[1]}</a>`).join("")}</div>`)}
      ${sec("次に遊びたいのは？", "", `<div id="poll">${pollHtml()}</div>
        <div class="voice"><a class="btn" target="_blank" rel="noopener" href="${issueUrl("【要望】", "ほしいゲーム・直してほしいところを書いてください：\n\n")}">要望をことばで送る</a><p class="hint">GitHubのページが開きます（アカウントが必要・内容は公開されます）</p></div>`, "選んだものは、これから作るゲームの参考にします。")}
    </div>`;
    loadPoll();
  }

  /* ---------- さがす ---------- */
  let F = { q: "", g: "", m: "", s: "", u: "", k: "", j: "" }; // k: 小学生の学習（a=全学年, 1〜6=学年） j: 教科
  const findHash = () => { const p = new URLSearchParams(); for (const k in F) if (F[k]) p.set(k, F[k]); const s = p.toString(); return "#/find" + (s ? "?" + s : ""); };
  function filtered() {
    const words = norm(F.q).split(/\s+/).filter(Boolean);
    let list = allGames().filter(g =>
      words.every(w => textOf(g).includes(w)) && (!F.g || g.genre === F.g) &&
      [...F.m].every(m => (g.moods || "").includes(m)) && (!F.u || !played(g)) &&
      (!F.k || (KIDS[g.id] && (F.k === "a" || (KIDS[g.id][1] <= +F.k && +F.k <= KIDS[g.id][2])) && (!F.j || KIDS[g.id][0] === F.j))));
    if (F.s === "pop") return byPopular(list);
    if (F.s === "new") return byNew(list);
    if (F.k && !words.length) return byGrade(list);
    if (words.length) { const r = g => words.reduce((s, w) => s + (norm(g.title).includes(w) ? 3 : 0) + (norm(g.kw + g.hook).includes(w) ? 2 : 0), 0); return [...byPopular(list)].sort((a, b) => r(b) - r(a)); }
    return byPopular(list);
  }
  const nodeCache = new Map();
  function cardNode(g) {
    let n = nodeCache.get(g.id);
    if (!n) { const t = document.createElement("template"); t.innerHTML = card(g).trim(); n = t.content.firstChild; nodeCache.set(g.id, n); }
    return n;
  }
  function renderResults() {
    const list = filtered(), any = F.q || F.g || F.m || F.u || F.k;
    $("#cnt").textContent = any ? `${list.length}本` : `全${list.length}本`;
    $("#clear").hidden = !any;
    // カードは作り直さず並べ替える（1文字打つたびに画像がちらつかないように）
    const res = $("#res"), nodes = list.map(cardNode);
    if (nodes.length || manage) {
      res.replaceChildren(...nodes);
      if (manage) res.insertAdjacentHTML("beforeend", `<button class="card add" id="addCard">＋ ゲームを追加</button>`);
    } else res.innerHTML = `<div class="empty"><h3>ぴったりのゲームがありません</h3><p>条件を減らすか、ほかのことばで試してください。</p>
        <div class="chips wraps">${["車", "動物", "侍", "ラーメン", "サッカー", "空", "雪", "対戦"].map(w => `<button class="chip" data-word="${w}">${w}</button>`).join("")}</div>
        <button class="btn" data-act="clear">条件をすべて外す</button></div>`;
    document.querySelectorAll("[data-g]").forEach(b => b.setAttribute("aria-pressed", F.g === b.dataset.g));
    document.querySelectorAll("[data-m]").forEach(b => b.setAttribute("aria-pressed", F.m.includes(b.dataset.m)));
    $("[data-u]").setAttribute("aria-pressed", !!F.u);
    document.querySelectorAll("[data-k]").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === "a" ? !!F.k : F.k === b.dataset.k));
    document.querySelectorAll("[data-j]").forEach(b => b.setAttribute("aria-pressed", F.j === b.dataset.j));
    $("#kids").hidden = !F.k; $("#genres").hidden = !!F.k; // 学習をえらんでいる間は、学年と教科だけにする
    document.querySelectorAll(".chip[data-m]").forEach(b => { b.hidden = !!F.k && !F.m.includes(b.dataset.m); });
    document.querySelectorAll("[data-j]").forEach(b => { b.hidden = F.j !== b.dataset.j && !Object.values(KIDS).some(([j, a, z]) => j === b.dataset.j && (!(+F.k) || (a <= +F.k && +F.k <= z))); }); // その学年に無い教科は出さない
    $("#qx").hidden = !F.q;
  }
  function renderFind() {
    nodeCache.clear(); // 遊んだ印やお気に入りが変わっているかもしれない
    view.innerHTML = `<div class="wrap"><h1 class="sr">ゲームをさがす</h1>
      ${manage ? `<div class="manage-bar"><p>管理モード：✕ で削除、「＋」で追加できます。変更はこのブラウザだけに保存されます。</p><div>
        <button class="btn primary" id="addBtn">＋ ゲームを追加</button><button class="btn" id="admBtn">みんなの感想を見る</button><button class="btn" id="restoreBtn" ${hidden.size ? "" : "hidden"}>削除したゲームを元に戻す</button></div></div>` : ""}
      <div class="sbar"><div class="sbox"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="例：車、忍者、ラーメン" aria-label="ゲームをさがす" value="${esc(F.q)}"><button id="qx" aria-label="入力を消す" hidden>✕</button></div></div>
      <div class="finder">
        <div class="chips" role="group" aria-label="気分や条件"><button class="chip kidc" data-k="a">🎒 小学生の学習</button><button class="chip" data-u="1">まだ遊んでいない</button>${Object.entries(MOODS).map(([k, m]) => `<button class="chip" data-m="${k}">${m[0]} ${m[1]}</button>`).join("")}</div>
        <div id="kids" hidden><div class="grades" role="group" aria-label="学年">${GRADES.map(n => `<button data-k="${n}"><b>${n}</b>年生</button>`).join("")}</div>
          <div class="chips" role="group" aria-label="教科">${Object.entries(SUBJECTS).map(([k, v]) => `<button class="chip" data-j="${k}">${v[0]} ${v[1]}</button>`).join("")}</div></div>
        <div class="chips" id="genres" role="group" aria-label="ジャンル">${Object.entries(GENRES).map(([k, g]) => `<button class="chip" data-g="${k}">${g[0]} ${g[1]}</button>`).join("")}</div>
      </div>
      <div class="bar"><p id="cnt" aria-live="polite"></p><button class="link" id="clear" data-act="clear">条件を外す</button>
        <select id="sort" aria-label="並び順"><option value="">おすすめ順</option><option value="pop">人気順</option><option value="new">新しい順</option></select></div>
      <div class="grid" id="res"></div></div>`;
    $("#sort").value = F.s;
    renderResults();
    view.querySelectorAll('.chips [aria-pressed="true"]').forEach(b => { b.parentElement.scrollLeft = b.offsetLeft - 60; });
  }
  const applyF = ch => { Object.assign(F, ch); history.replaceState(null, "", findHash()); renderResults(); };

  /* ---------- マイページ ---------- */
  function renderMy() {
    const all = allGames(), ids = Object.keys(hist).filter(findGame).sort((a, b) => hist[b].t - hist[a].t), nB = all.length, pct = Math.round(ids.length / Math.max(1, nB) * 100);
    const f = favs.map(findGame).filter(Boolean);
    view.innerHTML = `<div class="wrap"><h1 class="sr">マイページ</h1>
      <div class="stats"><div><b class="num">${ids.length}</b>遊んだゲーム</div><div><b class="num">${streak()}</b>日連続</div><div><b class="num">${Object.keys(votes).length}</b>送った感想</div></div>
      <div class="meter" role="img" aria-label="全${nB}本のうち${ids.length}本"><i style="width:${pct}%"></i></div>
      <p class="hint">全${nB}本の${pct}%を制覇。<a class="link" style="min-height:0" href="#/find?u=1">まだ遊んでいないゲームを見る</a></p>
      ${sec("お気に入り", "", f.length ? `<div class="grid">${f.map(g => card(g)).join("")}</div>` : `<p class="note">ゲーム画面の右上のハートを押すと、ここに並びます。</p>`)}
      ${sec("遊んだゲーム", "", ids.length ? `<div class="grid">${ids.map(id => card(findGame(id))).join("")}</div>` : `<p class="note">まだ記録がありません。</p><button class="btn primary" data-act="random">おまかせで1本選ぶ</button>`)}
      <p class="hint" style="margin-top:24px">記録とお気に入りは、このブラウザの中だけに保存されます。</p>
    </div>`;
  }

  /* ---------- くわしく・感想シート ---------- */
  const FACES = { g: ["😆", "最高！"], o: ["🙂", "ふつう"], b: ["😕", "いまいち"] };
  const REASONS = {
    g: [["fun", "笑った"], ["thrill", "熱くなった"], ["look", "見た目がいい"], ["easy", "わかりやすい"], ["more", "もっと遊びたい"]],
    b: [["ctrl", "操作しにくい"], ["hard", "むずかしい"], ["rule", "遊び方がわからない"], ["slow", "重い・動かない"], ["bore", "すぐ飽きる"]],
  };
  REASONS.o = [...REASONS.b.slice(0, 4), REASONS.g[4]];
  let draft = null; // { id, v, r:Set } 送信前の感想
  const facesHtml = (g, n) => {
    const v = votes[g.id]?.v || draft?.v;
    return `<div class="faces" role="group" aria-label="感想">${Object.entries(FACES).map(([k, f]) => `<button data-face="${k}" aria-pressed="${v === k}" ${votes[g.id] ? "disabled" : ""}><i>${f[0]}</i>${f[1]}<small class="num" data-face-n="${k}">${n ? fmtN(n[k]) : ""}</small></button>`).join("")}</div><div id="why"></div>`;
  };
  function whyHtml(g) {
    if (votes[g.id]) return `<p class="ok">感想を受け取りました。ありがとうございます！</p>`;
    if (!draft) return "";
    return `<div style="display:grid;gap:10px"><p class="ok">${{ g: "ありがとうございます！ どこがよかったですか？", o: "ありがとうございます！ 気になった点はありますか？", b: "正直な感想、助かります。どこを直せばいいですか？" }[draft.v]}</p><div class="chips wraps">${REASONS[draft.v].map(([k, t]) => `<button class="chip" data-why="${k}" aria-pressed="${draft.r.has(k)}">${t}</button>`).join("")}</div>
      ${draft.v === "g" ? `<button class="btn yel" data-share="${esc(g.id)}">友だちに教える</button>` : ""}
      <a class="link" target="_blank" rel="noopener" href="${issueUrl(`【感想】${g.title}`, `ゲーム: ${g.title} (${g.id})\n評価: ${FACES[draft.v][1]}\n\n気づいたこと：\n`)}">ことばでくわしく伝える（GitHub）</a></div>`;
  }
  function commitDraft() {
    if (!draft) return;
    const { id, v, r } = draft; draft = null;
    votes[id] = { v, r: [...r] }; lsSet("arcade.votes", votes); $("#ask")?.remove();
    toast("感想を送りました。ありがとうございます！");
    if (findGame(id)?.builtin) post([`fb-${id}-${v}`, ...[...r].map(k => `fb-${id}-${k}`)]);
  }
  async function loadFaces(g) {
    if (!g.builtin) return;
    const n = {};
    await Promise.all(Object.keys(FACES).map(k => counter("get", `fb-${g.id}-${k}`, true).then(x => { n[k] = x; }).catch(() => {})));
    if (!sheet.open || sheet.dataset.id !== g.id) return;
    const mine = votes[g.id]?.v; if (mine) n[mine] = Math.max(1, n[mine] || 0);
    if (Object.values(n).some(x => x > 0)) for (const k in n) { const e = sheet.querySelector(`[data-face-n="${k}"]`); if (e) e.textContent = fmtN(n[k]) + "人"; }
  }
  function openSheet(html, id) {
    delete sheet.dataset.after; clearInterval(spin);
    sheet.innerHTML = html; sheet.dataset.id = id || "";
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }
  function openInfo(id) {
    const g = findGame(id); if (!g) return;
    commitDraft();
    openSheet(`<button class="x" data-close aria-label="閉じる">✕</button>
      <a class="thumb dpic" href="${playHref(g)}" style="--c:${safeColor(g.color)}" aria-label="遊ぶ">${pic(g)}</a>
      <div class="pane"><div><h2>${esc(g.title)}</h2>${g.hook ? `<p class="hook">${esc(g.hook)}</p>` : ""}</div>
      <div class="acts three"><a class="btn primary" href="${playHref(g)}">いますぐ遊ぶ</a><button class="btn" data-favt="${esc(g.id)}" aria-pressed="${favs.includes(g.id)}">${favs.includes(g.id) ? "♥ 登録ずみ" : "♡ お気に入り"}</button><button class="btn" data-share="${esc(g.id)}">共有</button></div>
      <p>${esc(g.description || "")}</p>
      ${g.genre ? `<div class="chips wraps">${KIDS[g.id] ? `<a class="chip kidc" style="line-height:30px" href="#/find?k=${KIDS[g.id][1] === KIDS[g.id][2] ? KIDS[g.id][1] : "a"}">🎒 小学生の学習：${kidLabel(g)}</a>` : ""}<a class="chip" style="line-height:30px" href="#/find?g=${g.genre}">${GENRES[g.genre].join(" ")}</a>${[...g.moods].map(m => `<a class="chip" style="line-height:30px" href="#/find?m=${m}">${MOODS[m][0]} ${MOODS[m][1]}</a>`).join("")}</div>` : ""}
      ${g.builtin ? `${(window.BIG || {})[g.id] ? `<p class="hint">最初の読み込みは約${window.BIG[g.id]}MB。Wi-Fiがおすすめです。</p>` : ""}<p class="hint num">みんなで ${fmtN(counts[g.id])} 回プレイ${played(g) ? `（あなたは ${hist[g.id].n} 回）` : ""}</p>` : ""}
      ${played(g) ? `<h4>遊んでみてどうでしたか？</h4>${facesHtml(g)}` : ""}
      ${g.builtin ? `<h4>似ているゲーム</h4><div class="next3">${recommend(g, 3).map(x => card(x)).join("")}</div>` : ""}</div>`, g.id);
    if (played(g)) { $("#why").innerHTML = whyHtml(g); loadFaces(g); }
  }
  // 遊び終わって戻ってきたとき: 感想を1タップで聞き、次の1本を出す
  let skips = lsGet("arcade.fbSkips", 0);
  const nextHtml = (g, v) => `<h4>${v === "b" ? "気分を変えて、ちがうタイプはどう？" : "次はこれなんてどう？"}</h4><div class="next3" style="margin-top:8px">${recommend(g, 3, v === "b").map(x => card(x)).join("")}</div>`;
  function openAfter(g) {
    openSheet(`<button class="x" data-close aria-label="閉じる">✕</button>
      <div class="pane"><h2 style="padding-right:44px">どうだった？</h2><p style="margin-top:-10px;font-weight:700">${esc(g.title)}</p>
      ${facesHtml(g)}
      <div class="acts" style="grid-template-columns:1fr 1fr"><a class="btn" href="${playHref(g)}">もう一回</a><button class="btn" data-favt="${esc(g.id)}" aria-pressed="${favs.includes(g.id)}">${favs.includes(g.id) ? "♥ 登録ずみ" : "♡ お気に入り"}</button></div>
      <div id="nextBox">${nextHtml(g)}</div></div>`, g.id);
    sheet.dataset.after = "1";
  }
  sheet.addEventListener("close", () => {
    if (sheet.dataset.after) {
      delete sheet.dataset.after;
      skips = draft ? 0 : skips + 1; lsSet("arcade.fbSkips", skips); // 3回続けて閉じられたら、しばらく自動では聞かない
    }
    commitDraft();
    clearInterval(spin);
  });
  sheet.addEventListener("click", e => {
    if (e.target === sheet) return sheet.close(); // 外側
    const f = e.target.closest("[data-face]"), w = e.target.closest("[data-why]"), g = findGame(sheet.dataset.id);
    if (f && g && !votes[g.id]) {
      draft = { id: g.id, v: f.dataset.face, r: new Set() };
      sheet.querySelectorAll("[data-face]").forEach(b => b.setAttribute("aria-pressed", b === f));
      $("#why").innerHTML = whyHtml(g);
      if ($("#nextBox")) $("#nextBox").innerHTML = nextHtml(g, draft.v);
    }
    if (w && draft) { const k = w.dataset.why; draft.r.has(k) ? draft.r.delete(k) : draft.r.add(k); w.setAttribute("aria-pressed", draft.r.has(k)); }
  });
  window.addEventListener("pagehide", commitDraft);

  /* ---------- おまかせ ---------- */
  let spin = 0;
  function openRandom() {
    commitDraft();
    const all = allGames().filter(g => g.builtin), fresh = all.filter(g => !played(g)), pool = shuffle(fresh.length > 3 ? fresh : all);
    const pick = pool[0]; if (!pick) return;
    openSheet(`<button class="x" data-close aria-label="閉じる">✕</button><div class="pane"><h2>きみに決めた！</h2><div class="thumb slot" id="slot"></div>
      <div id="picked" style="visibility:hidden"><h3>${esc(pick.title)}</h3><p class="hook">${esc(pick.hook)}</p></div>
      <div class="acts" style="grid-template-columns:1.4fr 1fr"><a class="btn primary" href="${playHref(pick)}">これで遊ぶ</a><button class="btn" data-act="random">もう一回選ぶ</button></div></div>`);
    const slot = $("#slot"), show = g => { slot.style.setProperty("--c", safeColor(g.color)); slot.innerHTML = pic(g).replace('loading="lazy"', ""); };
    const end = () => { clearInterval(spin); show(pick); $("#picked").style.visibility = ""; };
    clearInterval(spin);
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return end();
    let i = 0; const reel = pool.slice(1, 7);
    show(reel[0] || pick);
    spin = setInterval(() => { if (!$("#slot")) return clearInterval(spin); ++i > 9 ? end() : show(reel[i % reel.length] || pick); }, 90);
  }

  /* ---------- お気に入り・共有 ---------- */
  function toggleFav(id) {
    const on = !favs.includes(id);
    favs = on ? [id, ...favs] : favs.filter(x => x !== id);
    lsSet("arcade.favs", favs);
    document.querySelectorAll("[data-fav]").forEach(b => { if (b.dataset.fav === id) { b.setAttribute("aria-pressed", on); b.classList.toggle("pop", on); } });
    document.querySelectorAll("[data-favt]").forEach(b => { if (b.dataset.favt === id) { b.setAttribute("aria-pressed", on); b.textContent = on ? "♥ 登録ずみ" : "♡ お気に入り"; } });
    if (!sheet.open) toast(on ? "お気に入りに入れました" : "お気に入りから外しました");
  }
  async function share(g) {
    const url = location.origin + location.pathname + playHref(g), text = `${g.hook || ""}「${g.title}」`;
    try {
      if (sheet.open && !navigator.share) { await navigator.clipboard.writeText(`${text} ${url}`); const b = sheet.querySelector("[data-share]"); if (b) b.textContent = "リンクをコピーしました"; return; }
      if (navigator.share) await navigator.share({ title: g.title, text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); toast("リンクをコピーしました"); }
    } catch (e) { if (e.name !== "AbortError") toast("共有できませんでした"); }
  }

  /* ---------- クリック ---------- */
  document.addEventListener("click", e => {
    const t = s => e.target.closest(s);
    let b;
    if ((b = t("[data-fav]"))) return toggleFav(b.dataset.fav);
    if ((b = t("[data-favt]"))) return toggleFav(b.dataset.favt);
    if ((b = t("[data-del]"))) return removeGame(b.dataset.del);
    if ((b = t("[data-info]"))) return openInfo(b.dataset.info);
    if ((b = t("[data-noask]"))) { noask.push(b.dataset.noask); lsSet("arcade.noask", noask); return $("#ask").remove(); }
    if ((b = t("[data-quick]"))) { openAfter(findGame(b.dataset.id)); return sheet.querySelector(`[data-face="${b.dataset.quick}"]`).click(); }
    if ((b = t("[data-share]"))) return share(findGame(b.dataset.share));
    if ((b = t("[data-poll]"))) { lsSet("arcade.poll1", b.dataset.poll); post(["poll1-" + b.dataset.poll]); $("#poll").innerHTML = pollHtml(); toast("投票ありがとうございます！"); loadPoll(); return; }
    if ((b = t("[data-word]"))) { F = { q: b.dataset.word, g: "", m: "", s: "", u: "", k: "", j: "" }; $("#q").value = F.q; return applyF({}); }
    if ((b = t("[data-g]"))) return applyF({ g: F.g === b.dataset.g ? "" : b.dataset.g });
    if ((b = t("[data-m]"))) { const m = b.dataset.m; return applyF({ m: F.m.includes(m) ? F.m.replace(m, "") : F.m + m }); }
    if ((b = t("[data-k]"))) { const k = b.dataset.k; return k === "a" ? applyF(F.k ? { k: "", j: "" } : { k: "a", g: "", m: "" }) : applyF({ k: F.k === k ? "a" : k }); } // 学年をもう一度押すと全学年にもどる
    if ((b = t("[data-j]"))) return applyF({ j: F.j === b.dataset.j ? "" : b.dataset.j });
    if (t("[data-u]")) return applyF({ u: F.u ? "" : "1" });
    if (t("#qx")) { $("#q").value = ""; applyF({ q: "" }); return $("#q").focus(); }
    if (t("#addBtn") || t("#addCard")) return openAdd();
    if (t("#admBtn")) return openAdmin();
    if (t("#restoreBtn")) return restoreAll();
    if ((b = t("[data-close]"))) return b.closest("dialog").close("cancel");
    if ((b = t("[data-act]"))) {
      if (b.dataset.act === "random") return openRandom();
      if (b.dataset.act === "clear") { F = { q: "", g: "", m: "", s: F.s, u: "", k: "", j: "" }; $("#q").value = ""; return applyF({}); }
      if (b.dataset.act === "search") { focusSearch = true; if (!location.hash.startsWith("#/find")) history.pushState(null, "", "#/find"); return route(); } // iPhone のキーボードは、タップと同じ流れの中でフォーカスしないと出ない
    }
    if ((b = t("a[href^='#']"))) { if (sheet.open) sheet.close(); if (b.getAttribute("href") === location.hash) window.scrollTo(0, 0); }
  });
  document.addEventListener("input", e => { if (e.target.id === "q") applyF({ q: e.target.value }); });
  document.addEventListener("change", e => { if (e.target.id === "sort") applyF({ s: e.target.value }); });
  document.addEventListener("keydown", e => { if (e.target.id === "q" && e.key === "Enter" && !e.isComposing) e.target.blur(); });
  // 画像がまだ無いゲームは絵文字のまま見せる
  document.addEventListener("error", e => { if (e.target.tagName === "IMG" && e.target.closest(".thumb,.pic")) e.target.remove(); }, true);

  /* ---------- admin password ----------
   * 管理モードに入るときに毎回パスワードを確認する。games.js の ADMIN_PASSWORD_HASH と照合
   * （SHA-256、"mini-game-arcade:" + パスワード）。公開サイトなので簡易ロックである点に注意。 */
  const PW_SALT = "mini-game-arcade:";
  const pwDlg = $("#pwDlg"), pwForm = $("#pwForm"), pwInput = $("#pwInput"), pwMsg = $("#pwMsg");
  let pwFails = 0, pwLockUntil = 0, pwResolve = null;
  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  function askAdminPassword() {
    if (!window.ADMIN_PASSWORD_HASH) return Promise.resolve(true); // not configured
    if (!(window.crypto && crypto.subtle)) { alert("このブラウザではパスワードを確認できません（https で開いてください）。"); return Promise.resolve(false); }
    pwForm.reset(); pwMsg.textContent = "";
    pwDlg.showModal(); pwInput.focus();
    return new Promise(res => { pwResolve = res; });
  }
  pwForm.addEventListener("submit", async e => {
    if (e.submitter?.value !== "ok") return;
    e.preventDefault();
    const wait = Math.ceil((pwLockUntil - Date.now()) / 1000);
    if (wait > 0) { pwMsg.textContent = `${wait} 秒後にもう一度お試しください。`; return; }
    const ok = (await sha256Hex(PW_SALT + pwInput.value)) === String(window.ADMIN_PASSWORD_HASH).toLowerCase();
    if (ok) { pwFails = 0; pwDlg.close("ok"); return; }
    pwFails++; pwInput.select();
    if (pwFails >= 5) { pwFails = 0; pwLockUntil = Date.now() + 30000; pwMsg.textContent = "5回まちがえました。30秒後にもう一度お試しください。"; }
    else pwMsg.textContent = "パスワードがちがいます。";
  });
  pwDlg.addEventListener("close", () => { const r = pwResolve; pwResolve = null; r?.(pwDlg.returnValue === "ok"); });
  $("#manageBtn").addEventListener("click", async () => {
    if (!manage && !(await askAdminPassword())) return;
    manage = !manage;
    $("#manageBtn").textContent = manage ? "管理をおわる" : "管理";
    $("#manageBtn").setAttribute("aria-pressed", manage);
    if (manage && !location.hash.startsWith("#/find")) location.hash = "#/find"; else refresh();
    window.scrollTo(0, 0);
  });

  /* 感想の集計（管理モード）: 1本につき3回の通信がいるので、まとめて読むと2分ほどかかる */
  let admData = lsGet("arcade.admin", {});
  async function openAdmin() {
    const dlg = $("#admDlg"), names = Object.fromEntries([...REASONS.g, ...REASONS.b]);
    const draw = msg => {
      const rows = builtin.map(g => [g, admData[g.id]]).filter(([, d]) => d && d.g + d.o + d.b > 0).sort((a, b) => b[1].b - a[1].b || b[1].g - a[1].g);
      dlg.innerHTML = `<button class="x" data-close aria-label="閉じる">✕</button><div class="pane"><h2>みんなの感想</h2><p class="hint">${msg}</p>
        ${rows.length ? `<table class="adm"><tr><th>ゲーム</th><th>😆</th><th>🙂</th><th>😕</th></tr>${rows.map(([g, d]) => `<tr><td>${esc(g.title)}<br>${d.r ? Object.entries(d.r).filter(x => x[1]).map(([k, n]) => `${names[k]} ${n}`).join("、") || "理由の回答なし" : `<button class="link" data-why-of="${esc(g.id)}">理由を見る</button>`}</td><td>${d.g}</td><td>${d.o}</td><td>${d.b}</td></tr>`).join("")}</table>` : ""}
        <button class="btn" id="admLoad">最新の数字を読み込む</button></div>`;
    };
    draw(Object.keys(admData).length ? "「いまいち」が多い順です。" : "まだ読み込んでいません。");
    dlg.onclick = async e => {
      const w = e.target.closest("[data-why-of]");
      if (w) {
        const id = w.dataset.whyOf; w.textContent = "読み込み中…";
        const r = {}; await Promise.all(Object.keys(names).map(k => counter("get", `fb-${id}-${k}`, true).then(n => { r[k] = n; }).catch(() => {})));
        admData[id].r = r; lsSet("arcade.admin", admData); draw("「いまいち」が多い順です。");
      }
      if (e.target.id === "admLoad") {
        e.target.disabled = true; let n = 0, bad = 0; const next = {};
        const step = () => { const p = dlg.querySelector(".hint"); if (p) p.textContent = `読み込み中… ${n} / ${builtin.length}本`; };
        step();
        await Promise.all(builtin.map(async g => {
          const d = {}; await Promise.all(["g", "o", "b"].map(k => counter("get", `fb-${g.id}-${k}`).then(x => { d[k] = x; }).catch(() => { d[k] = admData[g.id]?.[k] || 0; bad++; })));
          next[g.id] = d; n++; step();
        }));
        admData = next; lsSet("arcade.admin", admData);
        draw("「いまいち」が多い順です。" + (bad ? `（${bad}件は読み込めませんでした）` : ""));
      }
    };
    dlg.showModal();
  }

  /* ---------- delete / restore ---------- */
  async function removeGame(id) {
    const g = findGame(id);
    if (!g || !confirm(`「${g.title}」を削除しますか？`)) return;
    if (g.builtin) {
      hidden.add(id);
      lsSet(LS_HIDDEN, [...hidden]);
    } else {
      custom = custom.filter(x => x.id !== id);
      lsSet(LS_CUSTOM, custom);
      if (g.fileKey) idb.del(g.fileKey).catch(() => {});
    }
    refresh();
    toast(`「${g.title}」を削除しました`);
  }

  function restoreAll() {
    const n = hidden.size;
    hidden.clear();
    lsSet(LS_HIDDEN, []);
    refresh();
    toast(`${n} 個のゲームを元に戻しました`);
  }

  /* ---------- add ---------- */
  const dlg = $("#addDlg"), form = $("#addForm");
  const updatePreview = () => {
    const pv = $("#pv");
    pv.firstElementChild.textContent = form.emoji.value || "🎮";
    pv.style.setProperty("--c", form.color.value);
  };
  const updateSrc = () => {
    const isFile = form.src.value === "file";
    $("#fileField").hidden = !isFile;
    $("#urlField").hidden = isFile;
  };
  form.addEventListener("input", updatePreview);
  form.addEventListener("change", updateSrc);
  form.file.addEventListener("change", () => {
    const f = form.file.files[0];
    if (f && !form.title.value) form.title.value = f.name.replace(/\.html?$/i, "").replace(/[-_]+/g, " ");
  });

  function openAdd() {
    form.reset();
    updatePreview(); updateSrc();
    dlg.showModal();
  }

  form.addEventListener("submit", async e => {
    if (e.submitter?.value !== "ok") return;
    e.preventDefault();
    const title = form.title.value.trim();
    if (!title) return form.title.reportValidity();
    const id = "custom-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const game = {
      id, title,
      description: form.description.value.trim(),
      emoji: form.emoji.value.trim() || "🎮",
      color: form.color.value,
    };
    if (form.src.value === "file") {
      const f = form.file.files[0];
      if (!f) { alert("HTMLファイルを選んでください。"); return; }
      try {
        await idb.put(id, await f.text());
      } catch {
        alert("ファイルを保存できませんでした（プライベートブラウズでは保存できない場合があります）。");
        return;
      }
      game.fileKey = id;
    } else {
      const url = form.url.value.trim();
      if (!url || /^\s*(javascript|data):/i.test(url)) { alert("URL またはパスを入力してください。"); return; }
      game.path = url;
    }
    custom.push(game);
    if (!lsSet(LS_CUSTOM, custom)) {
      custom.pop();
      if (game.fileKey) idb.del(game.fileKey).catch(() => {});
      alert("保存できませんでした。");
      return;
    }
    dlg.close();
    refresh();
    toast(`「${title}」を追加しました`);
  });

  /* ---------- player ---------- */
  let blobUrl = null, current = null, startedAt = 0, loadTimer = 0;
  let currentNoHelper = false; // games flagged noAudioHelper skip the iPhone audio helper (it blocks their taps in Safari)
  let frameSrc = "about:blank";
  // 履歴を増やさずに切り替える（ブラウザの「戻る」1回で一覧に戻れるように）
  function setFrame(url) { frameSrc = url === "about:blank" ? url : new URL(url, location.href).href; frame.contentWindow.location.replace(frameSrc); }
  async function openGame(id) {
    const g = findGame(id);
    if (!g) { location.replace("#/"); toast("ゲームが見つかりません"); return; }
    let src = g.path;
    // 組み込みゲームはバージョンを付けて、古いキャッシュが使われないようにする
    if (g.builtin && V) src += (src.includes("?") ? "&" : "?") + "v=" + verGame(g.id);
    if (/[?&]debug=1/.test(location.search)) src += (src.includes("?") ? "&" : "?") + "debug=1"; // pass the diagnostics flag through to the game
    if (g.fileKey) {
      const html = await idb.get(g.fileKey).catch(() => null);
      if (html == null) { location.replace("#/"); toast("ゲームファイルが見つかりません"); return; }
      blobUrl = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      src = blobUrl;
    }
    if (sheet.open) sheet.close();
    countPlay(g);
    current = g; startedAt = Date.now();
    currentNoHelper = !!g.noAudioHelper;
    $("#playerTitle").textContent = g.title;
    $("#pFav").dataset.fav = g.id; $("#pFav").setAttribute("aria-pressed", favs.includes(g.id));
    document.title = g.title + " | Mini Game Arcade";
    const ld = $("#loading");
    const mb = (window.BIG || {})[g.id];
    ld.innerHTML = `<div class="thumb" style="--c:${safeColor(g.color)}">${pic(g).replace('loading="lazy"', "")}</div><p class="ldt">読み込み中…</p><p class="lds">${esc(g.hook || "")}</p><p class="ldn">${mb ? `画像の多いゲームです（約${mb}MB）。電波が弱いと1分ほどかかります。` : ""}</p>`;
    ld.hidden = false;
    watchLoad();
    setFrame(src);
    document.activeElement?.blur?.(); // close the search keyboard before the game appears
    player.hidden = false;
    home.hidden = true;
    document.body.classList.add("playing");
    lockZoom(true);
    frame.focus();
  }
  const hideLoading = () => { clearInterval(loadTimer); $("#loading").hidden = true; };
  // ゲームの本文が届くまで案内を出しておく（途中で消すと真っ暗な画面になる）
  function watchLoad() {
    clearInterval(loadTimer);
    const t0 = Date.now(); let ready = 0;
    loadTimer = setInterval(() => {
      const s = (Date.now() - t0) / 1000;
      try { const d = frame.contentDocument; if (d && d.readyState !== "loading" && frame.contentWindow.location.href !== "about:blank") ready ||= Date.now(); if (!d) ready ||= Date.now(); } catch { ready ||= Date.now(); }
      if ((ready && Date.now() - ready > 700) || s > 150) return hideLoading();
      const n = $("#loading .ldn");
      if (!navigator.onLine) n.textContent = "インターネットにつながっていないようです。";
      else if (s > 12) n.textContent = `まだ読み込んでいます（${Math.floor(s)}秒）。急ぐときは「← もどる」で別のゲームへ。`;
    }, 250);
  }
  frame.addEventListener("load", () => { if (frameSrc !== "about:blank") hideLoading(); });
  function addTime() { // 遊んだ秒数。ページごと閉じた人にも、次に来たとき感想を聞けるように残す
    const sec = current ? (Date.now() - startedAt) / 1000 : 0;
    if (current && hist[current.id]) { hist[current.id].s = Math.round((hist[current.id].s || 0) + sec); startedAt = Date.now(); lsSet("arcade.hist", hist); }
    return sec;
  }
  window.addEventListener("pagehide", addTime);
  function closeGame() {
    const g = current, sec = addTime(); current = null; clearInterval(loadTimer);
    setFrame("about:blank");
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    player.hidden = true;
    home.hidden = false;
    document.body.classList.remove("playing");
    lockZoom(false);
    document.title = "Mini Game Arcade";
    if (document.fullscreenElement) document.exitFullscreen?.();
    return g && (hist[g.id]?.s || sec) >= 15 && g.builtin && !votes[g.id] && skips < 3 ? g : null;
  }

  /* ---------- 画面の切り替え ---------- */
  history.scrollRestoration = "manual";
  const scrollPos = {};
  let viewKey = "", focusSearch = false;
  function show(key) {
    document.querySelectorAll("[data-tab]").forEach(a => a.dataset.tab === key ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    home.dataset.view = key;
    ({ home: renderHome, find: renderFind, my: renderMy })[key]();
  }
  const refresh = () => { if (player.hidden) show(viewKey || "home"); };
  function route() {
    const h = location.hash;
    if (player.hidden && viewKey) scrollPos[viewKey] = lastY;
    const m = h.match(/^#\/play\/(.+)$/);
    if (m) { let id = m[1]; try { id = decodeURIComponent(id); } catch {} if (id === "spring-run-stages") return location.replace("#/play/spring-run-king"); /* 1本にまとめた */ return openGame(id); }
    if (sheet.open) sheet.close();
    const fromGame = !player.hidden, ask = fromGame ? closeGame() : null;
    const key = h.startsWith("#/find") ? "find" : h.startsWith("#/my") ? "my" : "home";
    if (key === "find") {
      const p = new URLSearchParams(h.split("?")[1] || "");
      F = { q: p.get("q") || "", g: GENRES[p.get("g")] ? p.get("g") : "", m: [...(p.get("m") || "")].filter(x => MOODS[x]).join(""), s: ["pop", "new"].includes(p.get("s")) ? p.get("s") : "", u: p.get("u") ? "1" : "", k: /^[a1-6]$/.test(p.get("k") || "") ? p.get("k") : "", j: p.get("k") && SUBJECTS[p.get("j")] ? p.get("j") : "" };
    }
    const same = key === viewKey; viewKey = key;
    show(key);
    window.scrollTo(0, fromGame && same ? scrollPos[key] || 0 : 0);
    if (key === "find" && focusSearch) { focusSearch = false; $("#q").focus(); }
    if (ask) openAfter(ask);
    loadCounts();
  }
  let lastY = 0;
  window.addEventListener("scroll", () => { if (player.hidden) lastY = window.scrollY; }, { passive: true });
  window.addEventListener("hashchange", route);

  $("#backBtn").addEventListener("click", () => {
    location.hash = viewKey === "find" ? findHash() : viewKey === "my" ? "#/my" : "#/";
  });
  $("#reloadBtn").addEventListener("click", () => {
    const s = frameSrc; setFrame("about:blank"); setTimeout(() => { if (current) { setFrame(s); frame.focus(); } }, 30);
  });
  $("#fsBtn").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else player.requestFullscreen?.().catch(() => toast("全画面にできませんでした"));
  });
  if (!document.fullscreenEnabled) $("#fsBtn").hidden = true;

  /* ---------- zoom guard ----------
   * 画面が拡大されたままだとゲームの右端や上端が切れて操作できない。
   *  - プレイ中は拡大（ピンチ・ダブルタップ・入力欄の自動拡大）をさせない
   *  - すでに拡大されているときは、ゲームを「いま見えている範囲」にぴったり合わせる */
  const vpMeta = $('meta[name="viewport"]'), vpHome = vpMeta.content, vv = window.visualViewport;
  const zoomed = () => !!vv && vv.scale > 1.02;
  function fitPlayer() {
    const on = !player.hidden && zoomed(), st = player.style;
    st.inset = on ? "auto" : "";
    st.left = on ? vv.offsetLeft + "px" : "";
    st.top = on ? vv.offsetTop + "px" : "";
    st.width = on ? vv.width + "px" : "";
    st.height = on ? vv.height + "px" : "";
  }
  let fitTimer;
  const fitSoon = () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitPlayer, 120); };
  vv?.addEventListener("resize", fitSoon);
  vv?.addEventListener("scroll", fitSoon);
  function lockZoom(on) {
    vpMeta.content = on ? vpHome + ",maximum-scale=1" : vpHome;
    fitPlayer(); fitSoon();
  }
  // Safari only. While zoomed in, pinching stays possible so the player can zoom back out.
  const noPinch = (e) => { if (!player.hidden && !zoomed() && e.cancelable) e.preventDefault(); };
  document.addEventListener("gesturestart", noPinch, { passive: false });
  frame.addEventListener("load", () => {
    try {
      const d = frame.contentDocument;
      if (!d || !d.head || frame.contentWindow.location.href === "about:blank") return;
      d.addEventListener("gesturestart", noPinch, { passive: false });
      const css = d.createElement("style");
      css.textContent = ":where(*){touch-action:manipulation}"; // no double-tap zoom; any rule of the game wins
      d.head.prepend(css);
    } catch {} // cross-origin
  });

  /* ---------- audio helper (injected into same-origin game frames) ----------
   * iPhone/iPad では
   *  - Web Audio はユーザー操作（タップ）の中で resume しないと鳴らない
   *  - マナーモード（消音スイッチ）だと Web Audio が鳴らない
   * そこで、ゲームの AudioContext を記録してタップのたびに resume し、
   * さらに「再生」扱いの音声セッションにしてマナーモードでも鳴るようにする。 */
  let silentUrl = null;
  function getSilentUrl() {
    if (silentUrl) return silentUrl;
    // 0.25 秒・8kHz・8bit の無音 WAV
    const n = 2000, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, "RIFF"); v.setUint32(4, 36 + n, true); str(8, "WAVEfmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    str(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return silentUrl = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  }
  function setPlaybackSession(w) {
    try { if (w.navigator.audioSession) { w.navigator.audioSession.type = "playback"; return true; } } catch {}
    return false;
  }
  setPlaybackSession(window);

  function enhanceFrame() {
    let w, d;
    try { w = frame.contentWindow; d = w.document; } catch { return; } // cross-origin: nothing we can do
    if (!w || !d || w.__arcadeAudio || w.location.href === "about:blank" || currentNoHelper) return;
    const ctxs = new Set(); // AudioContexts the game creates from now on
    w.__arcadeAudio = ctxs;
    setPlaybackSession(w);

    for (const name of ["AudioContext", "webkitAudioContext"]) {
      const Orig = w[name];
      if (typeof Orig !== "function") continue;
      const Wrapped = function (...args) { const c = new Orig(...args); ctxs.add(c); return c; };
      Wrapped.prototype = Orig.prototype;
      try { Object.setPrototypeOf(Wrapped, Orig); w[name] = Wrapped; } catch {}
    }

    let silent = null;
    const unlock = () => {
      for (const c of ctxs) if (c.state !== "running" && c.state !== "closed") c.resume().catch(() => {});
      if (!silent) {
        // A looping silent <audio> switches the page to "playback", so Web Audio is not muted
        // by the ringer switch. navigator.audioSession alone is not honored inside iframes on iOS.
        silent = d.createElement("audio");
        silent.src = getSilentUrl();
        silent.loop = true;
        silent.setAttribute("playsinline", "");
        silent.setAttribute("x-webkit-airplay", "deny");
        silent.dataset.arcadeSilent = "1";
        silent.style.display = "none";
        (d.body || d.documentElement).appendChild(silent);
        silent.play().catch(() => { silent = null; });
      }
    };
    for (const ev of ["pointerdown", "touchend", "click", "keydown"]) {
      w.addEventListener(ev, unlock, { capture: true, passive: true });
    }
    // Games pause audio when hidden; bring it back when the page is visible again
    d.addEventListener("visibilitychange", () => {
      if (d.hidden) { silent?.pause(); }
      else { silent?.play().catch(() => {}); }
    });
    w.addEventListener("pagehide", () => { silent?.pause(); silent = null; });
  }
  // ?nohelper=1 turns the audio helper off (diagnostics for iPhone Safari input issues)
  if (!/[?&]nohelper=1/.test(location.search)) frame.addEventListener("load", enhanceFrame);

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg) {
    let t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.hidden = true, 2200);
  }

  route();
  flush();
})();
