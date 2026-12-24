/* TOKYO HIGHWAY KING — ステージ定義とコース生成 */
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const RNG = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* sec: [区間の種類, 長さm]  R: 最小カーブ半径  gap: 一般車の間隔m  cop: 覆面の割合 */
const STAGES = [
  { id: 1, name: 'BAYSHORE SPEED', jp: '湾岸高速道路', km: 5, lanes: 4, lw: 3.7, sec: [['bay', 5000]], R: 1500, gap: 80, cop: .05, copN: 1, rivals: 1, rv: 71, grip: 1, wind: 0, rain: 0, jam: 0, merge: 1, fork: 0, lv: '初級', desc: '長い直線で最高速度に挑む。', tip: '車線の間隔が広い。まずは時速350kmを体感しよう。' },
  { id: 2, name: 'CITY LOOP', jp: '都心環状道路', km: 7, lanes: 4, lw: 3.4, sec: [['city', 1900], ['deck', 700], ['city', 1500], ['tunnel', 500], ['city', 2400]], R: 420, gap: 68, cop: .06, copN: 1, rivals: 1, rv: 66, grip: 1, wind: 0, rain: 0, jam: 1, merge: 3, fork: 2, lv: '中級', desc: '急カーブ、分岐、合流が続く。', tip: 'カーブでは外側に流される。早めに内側へ寄せよう。' },
  { id: 3, name: 'RAINBOW NIGHT', jp: '海上大橋', km: 8, lanes: 4, lw: 3.6, sec: [['bay', 1200], ['bridge', 5600], ['bay', 1200]], R: 1100, gap: 64, cop: .06, copN: 1, rivals: 2, rv: 70, grip: 1, wind: 1, rain: 0, jam: 0, merge: 1, fork: 0, lv: '中級', desc: '強風の海上大橋と東京湾の夜景。', tip: '突風の矢印が出たら、逆へ軽く当て舵。' },
  { id: 4, name: 'UNDERGROUND', jp: '地下高速道路', km: 10, lanes: 3, lw: 3.35, sec: [['city', 700], ['tunnel', 8700], ['city', 600]], R: 520, gap: 94, cop: .065, copN: 1, rivals: 2, rv: 67, grip: 1, wind: 0, rain: 0, jam: 1, merge: 0, fork: 0, lv: '上級', desc: '狭い車線と、変化する照明。', tip: '3車線しかない。暗い区間ではテールランプを頼りに。' },
  { id: 5, name: 'STORM RUN', jp: '豪雨の高速道路', km: 10, lanes: 4, lw: 3.6, sec: [['bay', 3400], ['city', 2600], ['bridge', 2000], ['bay', 2000]], R: 760, gap: 76, cop: .065, copN: 1, rivals: 2, rv: 63, grip: .66, wind: .55, rain: 1, jam: 1, merge: 2, fork: 1, lv: '上級', desc: '視界不良、グリップ低下。', tip: 'ハンドルもブレーキも遅れて効く。先読みが命。' },
  { id: 6, name: 'MIDNIGHT HELL', jp: '東京総合高速道路', km: 12, lanes: 4, lw: 3.5, sec: [['bay', 1700], ['city', 2300], ['deck', 700], ['tunnel', 2400], ['bridge', 2400], ['city', 2500]], R: 460, gap: 66, cop: .07, copN: 2, rivals: 3, rv: 68, grip: .84, wind: .7, rain: .55, jam: 1, merge: 3, fork: 2, lv: '最難関', desc: '全ギミックと最大交通量。', tip: '追跡されたら、交通の壁を盾にして振り切れ。' },
];
const STEP = 4;

class Track {
  constructor(st, seed) {
    this.st = st; this.len = st.km * 1000; this.W = st.lanes * st.lw; this.half = this.W / 2 + 1.1;
    const pre = 200, post = 1500, n = this.n = Math.ceil((this.len + pre + post) / STEP) + 2; this.pre = pre;
    const X = this.X = new Float64Array(n), Z = this.Z = new Float64Array(n), H = this.H = new Float64Array(n), K = this.K = new Float64Array(n), r = RNG(seed * 7919 + st.id);
    this.secs = []; let a = -pre; st.sec.forEach(([k, l], i) => { const e = i === st.sec.length - 1 ? 1e9 : (i ? a + l : l); this.secs.push({ k, a, b: e }); a = e; });
    /* カーブ: なめらかな山形の曲率。向きが偏ったら戻す */
    let s = 380, h = 0, last = 1;
    while (s < this.len + 900) {
      const kind = this.sec(s).k, rm = st.R * (kind === 'bridge' ? 1.9 : kind === 'tunnel' ? 1.15 : kind === 'bay' ? 1.35 : 1), R = rm * (1 + r() * r() * 2.2), dir = Math.abs(h) > .75 ? -Math.sign(h) : r() < .68 ? -last : last;
      const ang = .22 + r() * .5, L = clamp(ang * R * 1.6, 130, 620), i0 = Math.round((s + pre) / STEP), m = Math.round(L / STEP); last = dir;
      for (let i = 0; i <= m && i0 + i < n; i++) { const q = i / m; K[i0 + i] = dir / R * ss(0, .3, q) * ss(1, .7, q); }
      h += dir * L * .7 / R; s += L + 30 + r() * (st.id === 1 ? 420 : st.id === 2 ? 110 : 210);
    }
    for (let i = 1; i < n; i++) { H[i] = H[i - 1] + (K[i] + K[i - 1]) / 2 * STEP; const m = (H[i] + H[i - 1]) / 2; X[i] = X[i - 1] + Math.sin(m) * STEP; Z[i] = Z[i - 1] - Math.cos(m) * STEP; }
    /* 合流・分岐・渋滞 */
    this.merges = []; this.forks = []; this.jams = []; const used = [[-300, 420], [this.len - 350, this.len + 2000]];
    const free = (a, b, ok) => { for (let t = 0; t < 60; t++) { const q = 450 + r() * (this.len - 1300), e = q + b; if (used.every(u => e < u[0] || q > u[1]) && ok(q, e)) { used.push([q - a, e + a]); return q; } } return null; };
    const open = (q, e) => { for (let i = q - 260; i <= e + 40; i += 40) if (!['bay', 'city'].includes(this.sec(i).k)) return false; return true; };
    for (let i = 0; i < st.fork; i++) { const q = free(120, 460, open); if (q !== null) this.forks.push({ a: q, b: q + 460 }); }
    for (let i = 0; i < st.merge; i++) { const q = free(260, 300, open); if (q !== null) this.merges.push({ a: q, b: q + 300 }); }
    for (let i = 0; i < st.jam; i++) { const q = free(100, 420, () => true); if (q !== null) this.jams.push({ a: q, b: q + 420 }); }
    this.gusts = []; if (st.wind) for (let q = 500; q < this.len;) { const l = 180 + r() * 200; const k = this.sec(q).k; if (k === 'bridge' || st.id === 5 && k === 'bay') this.gusts.push({ a: q, b: q + l, f: (r() < .5 ? -1 : 1) * (2.4 + r() * 2.6) * st.wind }); q += l + 160 + r() * 260; }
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
