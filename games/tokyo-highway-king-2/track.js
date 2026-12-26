/* TOKYO HIGHWAY KING 2 — ステージ定義とコース生成 (分岐ルートつき) */
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const RNG = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* sec: [区間の種類, 長さm]  fk: [分岐の種類, 開始位置m]  R: 最小カーブ半径  gap: 一般車の間隔m  rv: ライバルの巡航速度m/s */
const STAGES = [
  { id: 1, name: 'BAYSHORE 500', jp: '湾岸線', km: 9, lanes: 4, lw: 3.7, sec: [['bay', 9000]], fk: [['under', 3600]], R: 2600, gap: 97, rv: 92, grip: 1, wind: 0, rain: 0, jam: 0, lv: '初級', desc: '長い直線。まずは時速500kmを出してみよう。', tip: '他車のすぐ横を抜くと、ニトロがたまる。' },
  { id: 2, name: 'CITY LOOP', jp: '都心環状線', km: 10, lanes: 4, lw: 3.55, sec: [['city', 3840], ['tunnel', 1200], ['city', 4160], ['deck', 800]], fk: [['sky', 1200], ['under', 6000]], R: 950, gap: 90, rv: 93, grip: 1, wind: 0, rain: 0, jam: 0, lv: '中級', desc: 'ビルの谷間と、2つの分岐。', tip: '空中ルートは車が少なく、ニトロゲートが並ぶ。' },
  { id: 3, name: 'HARBOR BRIDGE', jp: '臨海大橋', km: 12, lanes: 4, lw: 3.65, sec: [['bay', 3720], ['bridge', 5040], ['bay', 3240]], fk: [['sky', 1200], ['under', 9480]], R: 1700, gap: 88, rv: 95, grip: 1, wind: 1, rain: 0, jam: 0, lv: '中級', desc: '強風の海上大橋を全開で渡る。', tip: '強風の矢印が出たら、逆へ軽くハンドル。' },
  { id: 4, name: 'UNDERGROUND', jp: '地下高速', km: 13, lanes: 4, lw: 3.45, sec: [['city', 3600], ['tunnel', 6840], ['city', 2560]], fk: [['under', 1200]], R: 1150, gap: 91, rv: 95, grip: 1, wind: 0, rain: 0, jam: 1, lv: '上級', desc: '7kmのトンネルで、光が線になる。', tip: '暗い区間は、前の車のテールランプを目印に。' },
  { id: 5, name: 'STORM RUN', jp: '豪雨の湾岸', km: 13, lanes: 4, lw: 3.65, sec: [['bay', 4080], ['city', 3120], ['bridge', 2760], ['bay', 3040]], fk: [['sky', 1440], ['under', 4680]], R: 1500, gap: 94, rv: 92, grip: .74, wind: .5, rain: 1, jam: 0, lv: '上級', desc: '豪雨。ハンドルもブレーキも遅れて効く。', tip: '早めに車線を選ぼう。トンネルの中は濡れていない。' },
  { id: 6, name: 'TOKYO KING', jp: '東京大環状', km: 18, lanes: 4, lw: 3.6, sec: [['bay', 3720], ['tunnel', 2400], ['city', 3720], ['bridge', 3240], ['city', 4920]], fk: [['under', 1200], ['sky', 6840], ['under', 14040]], R: 1050, gap: 82, rv: 98, grip: .92, wind: .6, rain: .4, jam: 1, lv: '最難関', desc: '全部入りの18km。最強のライバルが待つ。', tip: '分岐は3つ。どこでニトロを使うかが勝負。' },
];
const STEP = 4, BL = 3, GAPX = 1.2, FLEN = 1560, PRE = 520, POST = 640; /* 分岐路の車線数 / 本線との隙間 / 長さ / 手前と先の拡幅区間 */

class Track {
  constructor(st, seed) {
    this.st = st; this.len = st.km * 1000; this.W = st.lanes * st.lw; this.half = this.W / 2 + 1.1; this.bw = BL * st.lw; this.wx = this.bw + GAPX; this.bc = -this.W / 2 - GAPX - this.bw / 2; this.mid = -this.W / 2 - GAPX / 2;
    const pre = 200, post = 1700, n = this.n = Math.ceil((this.len + pre + post) / STEP) + 2; this.pre = pre;
    const X = this.X = new Float64Array(n), Z = this.Z = new Float64Array(n), H = this.H = new Float64Array(n), K = this.K = new Float64Array(n), r = RNG(seed * 7919 + st.id);
    this.secs = []; let a = -pre; st.sec.forEach(([k, l], i) => { const e = i === st.sec.length - 1 ? 1e9 : (i ? a + l : l); this.secs.push({ k, a, b: e }); a = e; });
    /* 分岐: 左へ離れて、地下か空中を通り、また本線に合流する */
    this.forks = st.fk.map(([k, a], i) => ({ i, k, a, b: a + FLEN, D: k === 'sky' ? 36 : 30, H: k === 'sky' ? 15 : -11.5, t0: a + 360, t1: a + FLEN - 360, cut: k === 'under' ? 1.075 : 1 }));
    /* カーブ: なめらかな山形の曲率。向きが偏ったら戻す */
    let s = 420, h = 0, last = r() < .5 ? 1 : -1;
    while (s < this.len + 900) {
      const kind = this.sec(s).k, rm = st.R * (kind === 'bridge' ? 1.8 : kind === 'tunnel' ? 1.1 : kind === 'bay' ? 1.3 : 1), fz = this.forks.some(f => s > f.a - 900 && s < f.b + 500), R = rm * (1 + r() * r() * 2) * (fz ? 2 : 1), dir = Math.abs(h) > .75 ? -Math.sign(h) : r() < .68 ? -last : last;
      const ang = .2 + r() * .42, L = clamp(ang * R * 1.6, 220, 980), i0 = Math.round((s + pre) / STEP), m = Math.round(L / STEP); last = dir;
      for (let i = 0; i <= m && i0 + i < n; i++) { const q = i / m; K[i0 + i] = dir / R * ss(0, .32, q) * ss(1, .68, q); }
      h += dir * L * .68 / R; s += L + 40 + r() * (st.id === 1 ? 500 : 230);
    }
    for (let i = 1; i < n; i++) { H[i] = H[i - 1] + (K[i] + K[i - 1]) / 2 * STEP; const m = (H[i] + H[i - 1]) / 2; X[i] = X[i - 1] + Math.sin(m) * STEP; Z[i] = Z[i - 1] - Math.cos(m) * STEP; }
    const clr = (q, e) => this.forks.every(f => e < f.a - PRE - 200 || q > f.b + POST + 100);
    this.jams = []; for (let i = 0; i < st.jam; i++) for (let t = 0; t < 60; t++) { const q = 1500 + r() * (this.len - 3600); if (clr(q - 100, q + 560)) { this.jams.push({ a: q, b: q + 420 }); break; } }
    this.gusts = []; if (st.wind) for (let q = 700; q < this.len;) { const l = 260 + r() * 260, k = this.sec(q).k; if (k === 'bridge' || st.id === 5 && k === 'bay' && clr(q, q + l)) this.gusts.push({ a: q, b: q + l, f: (r() < .5 ? -1 : 1) * (2.6 + r() * 2.6) * st.wind }); q += l + 260 + r() * 340; }
    /* ニトロゲート: 本線はまばら、空中ルートに多い */
    this.pads = []; for (let q = 700 + r() * 300; q < this.len - 600; q += 1150 + r() * 700) this.pads.push({ s: Math.round(q), l: Math.floor(r() * st.lanes) });
    for (const f of this.forks) { let l = -1 - Math.floor(r() * BL); for (const d of f.k === 'sky' ? [330, 590, 850, 1110] : [760]) { this.pads.push({ s: f.a + d, l }); l = l === -2 ? (r() < .5 ? -1 : -3) : r() < .6 ? -2 : l; } } this.pads.sort((a, b) => a.s - b.s);
  }
  sec(s) { for (const q of this.secs) if (s < q.b) return q; return this.secs[this.secs.length - 1]; }
  fork(s) { for (const f of this.forks) if (s > f.a && s < f.b) return f; return null; }
  /* 拡幅区間も含めた分岐 */
  zone(s) { for (const f of this.forks) if (s > f.a - PRE && s < f.b + POST) return f; return null; }
  /* 横位置 x は「引き伸ばした座標」: 分岐路の車線は常に本線の左(-1,-2,-3)として扱い、描画のときだけ離す */
  on(s, x) { return x < this.mid ? this.fork(s) : null; }
  D(f, s) { return f.D * ss(f.a, f.a + 620, s) * ss(f.b, f.b - 620, s); }
  Y(f, s) { return f.H * ss(f.a + 130, f.a + 540, s) * ss(f.b - 130, f.b - 540, s); }
  /* 道の種類。分岐路の地下は tunnel、空中は sky */
  kind(s, x) { const f = typeof x === 'object' ? x : x === undefined ? null : this.on(s, x); if (f) return f.k === 'sky' ? 'sky' : s > f.t0 && s < f.t1 ? 'tunnel' : 'ramp'; return this.sec(s).k; }
  at(s, o = {}) { const f = clamp((s + this.pre) / STEP, 0, this.n - 1.001), i = f | 0, k = f - i; o.X = lerp(this.X[i], this.X[i + 1], k); o.Z = lerp(this.Z[i], this.Z[i + 1], k); o.h = lerp(this.H[i], this.H[i + 1], k); o.k = lerp(this.K[i], this.K[i + 1], k); return o; }
  /* rt: 省略時は x から判断。0 なら本線、分岐オブジェクトなら分岐路 */
  pos(s, x, o = {}, rt) { this.at(s, o); const f = rt === undefined ? this.on(s, x) : rt; o.y = 0; o.g = 0; if (f) { const D = this.D(f, s), e = 4, d1 = (this.D(f, s + e) - this.D(f, s - e)) / (2 * e), q = x - D; o.x = o.X + Math.cos(o.h) * q; o.z = o.Z + Math.sin(o.h) * q; o.h -= Math.atan(d1); o.k -= (this.D(f, s + e) + this.D(f, s - e) - 2 * D) / (e * e); o.y = this.Y(f, s); o.g = Math.atan((this.Y(f, s + e) - this.Y(f, s - e)) / (2 * e)); return o; } o.x = o.X + Math.cos(o.h) * x; o.z = o.Z + Math.sin(o.h) * x; return o; }
  laneX(l) { return l < 0 ? -this.W / 2 - GAPX + (l + .5) * this.st.lw : -this.W / 2 + (l + .5) * this.st.lw; }
  laneOf(x, s) { if (x < this.mid && this.wide(s)) return clamp(Math.floor((x + this.W / 2 + GAPX) / this.st.lw), -BL, -1); return clamp(Math.floor((x + this.W / 2) / this.st.lw), 0, this.st.lanes - 1); }
  /* 左の3車線が全幅で使える区間 */
  wide(s) { for (const f of this.forks) if (s > f.a - PRE + 170 && s < f.b + 150) return f; return null; }
  /* 本線左側の拡幅 (分岐の手前と合流の先) */
  extra(s) { for (const f of this.forks) { if (s > f.a - PRE && s <= f.a) return this.wx * ss(f.a - PRE, f.a - PRE + 180, s); if (s >= f.b && s < f.b + POST) { const q = clamp((s - f.b - 130) / (POST - 130), 0, 1); return this.wx * (1 - q); } } return 0; }
  sep(f, s) { return Math.min(1.1, .35 + this.D(f, s) / 2); }
  /* 左右の壁の位置 (引き伸ばした座標) */
  bounds(s, x) { const f = this.fork(s); if (f) { const e = this.sep(f, s); if (x < this.mid) return [-this.W / 2 - this.wx - 1.1, -this.W / 2 - GAPX + e]; return [-this.W / 2 - e, this.half]; } return [-this.half - this.extra(s), this.half]; }
  gust(s, x) { if (x !== undefined && this.on(s, x)) return null; for (const g of this.gusts) if (s > g.a - 260 && s < g.b) return { f: s < g.a ? 0 : g.f * ss(g.a, g.a + 60, s) * ss(g.b, g.b - 70, s), warn: s < g.a, dir: Math.sign(g.f) }; return null; }
  /* 照明色: 区間ごとの街灯・トンネル灯 [r,g,b] */
  light(s, o, rt) {
    const k = this.kind(s, rt || undefined); let c;
    if (k === 'tunnel' && rt) c = UND; else if (k === 'tunnel') { const z = Math.floor(s / 900) % 5, q = (s / 900) % 1, C = TUN; const a = C[(z + 5) % 5], b = C[(z + 6) % 5], m = ss(.93, 1, q); c = [lerp(a[0], b[0], m), lerp(a[1], b[1], m), lerp(a[2], b[2], m)]; }
    else c = LAMP[k]; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; return o;
  }
}
const TUN = [[1.15, .56, .17], [.8, .95, 1.05], [.75, .3, .95], [.95, 1, .92], [.3, .8, .95]], UND = [.35, .72, 1.15];
const LAMP = { bay: [1.12, .72, .4], city: [.92, .9, .86], deck: [1.1, .66, .3], bridge: [.8, .92, 1.1], ramp: [1.05, .74, .46], sky: [1.05, .5, .95] };
