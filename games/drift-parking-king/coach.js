/* コーチ: 巻き戻し・失敗理由の分析・お手本の軌跡（描画に依存しない） */
/* 反応の遅れ（0.2〜0.35秒）込みで探索した値。PRESS=押す位置、CUE=[合図を出す角度, 離してよい範囲の下限, 上限] */
const PRESS = [-9.8, -5.1, -20.5, -13.3, -14.2, -7.5, -11.4, -11.3, -13, -30];
const CUE = [[45, 60, 115], [3, 12, 44], [100, 130, 165], [15, 45, 75], [3, 24, 48], [81, 90, 112], [27, 60, 92], [3, 25, 50], [110, 140, 170], [290, 332, 362]];
const Coach = {
  /* 操作ログからドリフトの開始 a・終了 b・操作が効いていた終端 e を取り出す */
  parse(log, S) { const e = Math.min(log.length, S.crashed || S.fell ? Math.max(1, Math.round(S.crashT / DT)) : log.length); let a = -1, b = e; for (let i = 0; i < e; i++) if (log[i].drift) { a = i; break; } if (a >= 0) for (let i = a; i < e; i++) if (!log[i].drift) { b = i; break; } return { a, b, e }; },
  from(log, S) { const { a, e } = this.parse(log, S); return Math.max(0, (a >= 0 ? a : e) - 240); },
  resume(lv, assist, log, n) { const s = new Sim(lv, assist); for (let i = 0; i < n; i++) s.step(log[i]); s.events.length = 0; return s; },
/* お手本の影: 合図どおりに押して離した走り */
  ideal(lv, gas) { const s = new Sim(lv, true), r = [], sg = Math.sign(DEMO[lv].R) || 1; let on = 0, off = 0, tc = null; while (!s.done) { const x = s.p.x - (s.tk ? s.tk.x : 0), e = s.err(); if (x >= PRESS[lv]) on = 1; if (on && tc == null && Math.abs(s.spin) * 57.3 >= CUE[lv][0]) tc = s.t; if (tc != null && s.t >= tc + .275) off = 1; s.step({ steer: on && !off ? sg : 0, drift: !!on && !off, brake: false, gas: !!gas && !!off && Math.hypot(s.p.vx - s.g.v, s.p.vz) < 3 && Math.hypot(e.l, e.c) > 5.5 }); if (s.n % 2 === 0) r.push([s.p.x, s.p.y, s.p.z, s.p.h]); } return { r, k: s.done.k }; },
  track(lv) { const a = this.ideal(lv, 0); return (a.k === 'ok' ? a : this.ideal(lv, 1)).r; },
  /* 同じ操作の「押す」「離す」だけをずらして再計算し、成功する最小の修正を探す */
  *why(lv, assist, log, S) {
    const q = this.parse(log, S), { a, b, e } = q; if (a < 0) return { t: 'ドリフトを使っていない', f: '床の矢印で押しながら曲げる' };
    const len = b - a, held = b >= e, seg = log.slice(a, b), avg = seg.reduce((s, i) => s + i.steer, 0) / seg.length, sg = Math.sign(avg) || 1, step = .05 / DT, C = [], add = (dp, dr, o, c) => { if (len + dr > 10 && a + dp > 0) C.push({ dp, dr, c, ...o }); };
    const busy = log.slice(b, e).some(i => Math.abs(i.steer) > .15 || i.brake || i.gas); if (busy) add(0, 0, { n: 1 }, .02); add(0, 0, { g: 1 }, .04); add(0, 0, { bk: 1 }, .06); if (Math.abs(avg) < .85) for (const g of [0, 1]) add(0, 0, { full: 1, g }, .16 + g * .05);
    for (let k = 1; k <= 14; k++) for (const s of [-1, 1]) for (const g of [0, 1]) { add(s * k * step, 0, { g }, k * .05 + g * .06); add(0, s * k * step, { g }, k * .05 + g * .06); }
    for (const p of [-6, -4, -2, 2, 4, 6]) for (const r of [-6, -4, -2, 2, 4, 6]) add(p * step, r * step, { g: 1 }, (Math.abs(p) + Math.abs(r)) * .05 + .16);
    C.sort((x, y) => x.c - y.c);
    for (const k of C) {
      const s = new Sim(lv, assist), A = a + k.dp, B = A + len + k.dr, N = { steer: 0, drift: false, brake: false, gas: false };
      while (!s.done && s.n < 3000) { const n = s.n; let i = N; if (n < A) i = n < a ? { ...log[n], drift: false } : N; else if (n < B) { const u = log[Math.min(a + n - A, b - 1)]; i = { ...u, drift: true, steer: k.full ? sg : u.steer }; } else { const r = s.err(), rem = Math.hypot(r.l, r.c), v = Math.hypot(s.p.vx - s.g.v, s.p.vz); if (k.g && v < 3 && rem > 5.5) i = { ...N, gas: true }; else if (k.bk) i = { ...N, brake: v * v > 18 * s.L.mu * Math.max(.3, rem) }; } s.step(i); if (s.crashed || s.fell) break; }
      if (s.done && s.done.k === 'ok') return this.say(k, held); yield;
    }
    /* 小さな修正では届かないとき: お手本の開始位置と比べる */
    const s = this.resume(lv, assist, log, a), x = s.p.x - (s.tk ? s.tk.x : 0), d = (x - PRESS[lv]) / LEVELS[lv].v; if (Math.abs(d) > .15) return { t: `ドリフト開始が約${Math.abs(d).toFixed(1)}秒${d > 0 ? '遅い' : '早い'}`, f: 'お手本の影と同じ場所で押してみよう' };
    const z = Math.abs(S.spin) * 57.3; return z < CUE[lv][1] ? { t: '回転が足りない', f: '緑の範囲まで押し続ける' } : z > CUE[lv][2] + 15 ? { t: '回しすぎ', f: '緑の範囲に入ったら離す' } : { t: '位置と向きが両方ずれている', f: 'お手本の影を追ってみよう' };
  },
  say(k, held) {
    const T = n => (Math.abs(n) * DT).toFixed(2).replace(/0$/, '') + '秒', gas = k.g ? '。勢いが足りなければアクセル' : ''; if (k.n) return { t: '離した後の操作が余計', f: '手を離して待てば入っていた' }; if (k.bk) return { t: '勢いがつきすぎ', f: '離した後、ブレーキを踏めば入っていた' }; if (k.full) return { t: 'ハンドルの切り方が浅い', f: '端まで切れば入っていた' + gas }; if (!k.dp && !k.dr) return { t: '勢いが足りない', f: '離した後、アクセルを踏めば入っていた' };
    const p = k.dp && `押すのが${T(k.dp)}${k.dp > 0 ? '早い' : '遅い'}`, r = k.dr && `離すのが${T(k.dr)}${k.dr > 0 ? '早い' : '遅い'}`; return { t: [p, r].filter(Boolean).join('、'), f: (k.dp && k.dr ? '両方直せば' : k.dp ? `あと${T(k.dp)}${k.dp > 0 ? '待てば' : '早く押せば'}` : `あと${T(k.dr)}${k.dr > 0 ? '長く押せば' : '早く離せば'}`) + '入っていた' + gas };
  }
};
if (typeof module !== 'undefined') module.exports = { Coach, CUE, PRESS };
