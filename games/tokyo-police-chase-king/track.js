/* TOKYO POLICE CHASE KING — コース生成 */
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const RNG = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* 3分の1本道。sec: [区間の種類, 終点m]  forks/merges は位置を固定し、カーブと交通は毎回変わる */
const STAGE = { id: 7, km: 12.6, lanes: 4, lw: 3.6, sec: [['city', 1010], ['deck', 1330], ['city', 1650], ['bay', 4720], ['tunnel', 6690], ['bay', 8310], ['bridge', 13500]], R: 560, gap: 62, wind: .55, rain: 0, grip: 1,
  forks: [[640, 950], [2900, 3460], [7420, 7960]], merges: [1370, 4000] };
/* 章: 物語の区切り。at は自分の位置(m) */
const CHAP = [{ n: 1, jp: '緊急指令', en: 'EMERGENCY CALL', at: -1 }, { n: 2, jp: '追跡開始', en: 'PURSUIT', at: 0 }, { n: 3, jp: '極限のスピード', en: 'BEYOND THE LIMIT', at: 1560 }, { n: 4, jp: '暗闇のトンネル', en: 'INTO THE DARK', at: 4690 }, { n: 5, jp: '豪雨発生', en: 'DOWNPOUR', at: 6690 }, { n: 6, jp: '最終確保', en: 'FINAL CAPTURE', at: 8480 }];
const STEP = 4;

class Track {
  constructor(st, seed) {
    this.st = st; this.len = st.km * 1000; this.W = st.lanes * st.lw; this.half = this.W / 2 + 1.1;
    const pre = 200, post = 1500, n = this.n = Math.ceil((this.len + pre + post) / STEP) + 2; this.pre = pre;
    const X = this.X = new Float64Array(n), Z = this.Z = new Float64Array(n), H = this.H = new Float64Array(n), K = this.K = new Float64Array(n), r = RNG(seed * 7919 + st.id);
    this.secs = []; let a = -pre; st.sec.forEach(([k, l], i) => { const e = i === st.sec.length - 1 ? 1e9 : l; this.secs.push({ k, a, b: e }); a = e; });
    /* カーブ: なめらかな山形の曲率。向きが偏ったら戻す */
    let s = 380, h = 0, last = 1;
    while (s < this.len + 900) {
      const kind = this.sec(s).k, rm = st.R * (kind === 'bridge' ? 1.9 : kind === 'tunnel' ? 1.05 : kind === 'bay' ? 1.3 : 1), R = rm * (1 + r() * r() * 2.2), dir = Math.abs(h) > .8 ? -Math.sign(h) : r() < .68 ? -last : last;
      const ang = .22 + r() * .5, L = clamp(ang * R * 1.6, 130, 620), i0 = Math.round((s + pre) / STEP), m = Math.round(L / STEP); last = dir;
      for (let i = 0; i <= m && i0 + i < n; i++) { const q = i / m; K[i0 + i] = dir / R * ss(0, .3, q) * ss(1, .7, q); }
      h += dir * L * .7 / R; s += L + 20 + r() * 170;
    }
    for (let i = 1; i < n; i++) { H[i] = H[i - 1] + (K[i] + K[i - 1]) / 2 * STEP; const m = (H[i] + H[i - 1]) / 2; X[i] = X[i - 1] + Math.sin(m) * STEP; Z[i] = Z[i - 1] - Math.cos(m) * STEP; }
    /* 合流・分岐・渋滞 */
    this.forks = st.forks.map(([a, b]) => ({ a, b })); this.merges = st.merges.map(a => ({ a, b: a + 300 })); this.jams = [];
    this.gusts = []; if (st.wind) for (let q = 500; q < this.len;) { const l = 180 + r() * 200; const k = this.sec(q).k; if (k === 'bridge' && q < 8300) this.gusts.push({ a: q, b: q + l, f: (r() < .5 ? -1 : 1) * (2.4 + r() * 2.6) * st.wind }); q += l + 160 + r() * 260; }
  }
  sec(s) { for (const q of this.secs) if (s < q.b) return q; return this.secs[this.secs.length - 1]; }
  at(s, o = {}) { const f = clamp((s + this.pre) / STEP, 0, this.n - 1.001), i = f | 0, k = f - i; o.X = lerp(this.X[i], this.X[i + 1], k); o.Z = lerp(this.Z[i], this.Z[i + 1], k); o.h = lerp(this.H[i], this.H[i + 1], k); o.k = lerp(this.K[i], this.K[i + 1], k); return o; }
  pos(s, x, o = {}) { this.at(s, o); o.x = o.X + Math.cos(o.h) * x; o.z = o.Z + Math.sin(o.h) * x; return o; }
  laneX(l) { return -this.W / 2 + (l + .5) * this.st.lw; }
  /* 左側の合流車線の幅 */
  extra(s) { for (const m of this.merges) if (s > m.a && s < m.b) return this.st.lw * (s < m.b - 90 ? 1 : (m.b - s) / 90); return 0; }
  fork(s) { for (const f of this.forks) if (s > f.a && s < f.b) return f; return null; }
  forkHalf(s) { const f = this.fork(s); return f ? .75 * Math.min(1, (s - f.a) / 30 + .55, (f.b - s) / 30 + .1) : 0; }
  gust(s) { for (const g of this.gusts) if (s > g.a - 120 && s < g.b) return { f: s < g.a ? 0 : g.f * ss(g.a, g.a + 40, s) * ss(g.b, g.b - 50, s), warn: s < g.a, dir: Math.sign(g.f) }; return null; }
  /* 照明色: 区間ごとの街灯・トンネル灯 [r,g,b] */
  light(s, o) {
    const k = this.sec(s).k; let c;
    if (k === 'tunnel') { const z = Math.floor(s / 700) % 5, q = (s / 700) % 1, C = TUN; const a = C[(z + 5) % 5], b = C[(z + 6) % 5], m = ss(.93, 1, q); c = [lerp(a[0], b[0], m), lerp(a[1], b[1], m), lerp(a[2], b[2], m)]; }
    else c = LAMP[k]; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; return o;
  }
}
const TUN = [[1.15, .56, .17], [.8, .95, 1.05], [.16, .1, .06], [.95, 1, .92], [.42, .85, .72]];
const LAMP = { bay: [1.12, .72, .4], city: [.92, .9, .86], deck: [1.1, .66, .3], bridge: [.8, .92, 1.1] };
