// 完成形(ターゲット)の符号付き距離場。負=内側。座標は氷のローカル空間 [-L, L]^3
const L = 1.15;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// 太さの変わる線分(カプセル)の集まり → SDF
function capsules(list) {
  const S = list.map(([a, b, ra, rb]) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    return [...a, ...d, 1 / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + 1e-9), ra, rb - ra];
  });
  return (x, y, z) => {
    let m = 9;
    for (const s of S) {
      const px = x - s[0], py = y - s[1], pz = z - s[2];
      const t = clamp((px * s[3] + py * s[4] + pz * s[5]) * s[6], 0, 1);
      const a = px - s[3] * t, b = py - s[4] * t, c = pz - s[5] * t;
      const q = Math.sqrt(a * a + b * b + c * c) - s[7] - s[8] * t;
      if (q < m) m = q;
    }
    return m;
  };
}
const sphere = r => (x, y, z) => Math.sqrt(x * x + y * y + z * z) - r;

function heart() {
  const s = .78, F = (x, y, z) => {
    const x2 = x * x, y3 = y * y * y, a = x2 + 2.25 * z * z + y * y - 1;
    return a * a * a - x2 * y3 - .1125 * z * z * y3;
  };
  return (x, y, z) => {
    x /= s; y = (y + .1) / s; z /= s;
    const f = F(x, y, z), e = .01;
    const gx = (F(x + e, y, z) - f) / e, gy = (F(x, y + e, z) - f) / e, gz = (F(x, y, z + e) - f) / e;
    return clamp(f / (Math.sqrt(gx * gx + gy * gy + gz * gz) + .06) * s, -.4, 1);
  };
}

function diamond() {
  const P = []; // [nx,ny,nz,d]
  const ring = (n, off, ny, d) => {
    const h = Math.sqrt(1 - ny * ny);
    for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2; P.push([Math.cos(a) * h, ny, Math.sin(a) * h, d]); }
  };
  ring(8, 0, .72, .80); ring(8, .5, .60, .815); ring(16, .5, 0, .9);
  ring(8, 0, -.66, .70); ring(8, .5, -.70, .69);
  P.push([0, 1, 0, .5]);
  return (x, y, z) => { let m = -9; y -= .12; for (const p of P) { const d = x * p[0] + y * p[1] + z * p[2] - p[3]; if (d > m) m = d; } return m; };
}

function rose() {
  const A = [0, .53, .848], B = [1, 0, 0], C = [0, .848, -.53];
  return (x, y, z) => {
    const r = Math.sqrt(x * x + y * y + z * z) + 1e-6;
    const phi = Math.acos(clamp((y * A[1] + z * A[2]) / r, -1, 1));
    const th = Math.atan2(y * C[1] + z * C[2], x * B[0]);
    const wave = Math.abs(Math.sin(th * 1.5 + phi * 1.9));
    const s = phi * 1.45 + wave * .16 - th / (2 * Math.PI) + .3;
    const w = s - Math.floor(s);
    const fade = smooth(2.75, 2.2, phi);
    const depth = .27 * fade;
    const step = w < .07 ? w / .07 : 1 - (w - .07) / .93;   // 花びらの縁は急、内側はなだらか
    const R = .9 - depth * (1 - step) - .10 * smooth(.35, 0, phi);
    return (r - R) * .72;
  };
}

function landSampler() {
  const W = 360, H = 180, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineJoin = 'round';
  const polys = [ // 経度, 緯度
    [-165,65,-140,70,-110,70,-85,68,-80,55,-60,50,-65,44,-75,38,-81,27,-90,30,-97,24,-88,17,-80,8,-95,15,-106,22,-117,33,-124,42,-130,54,-150,60],
    [-55,60,-42,60,-22,70,-20,80,-50,82,-65,77],
    [-79,8,-62,10,-50,2,-35,-6,-40,-22,-55,-35,-66,-54,-74,-50,-71,-20,-81,-5],
    [-10,36,-9,44,0,48,5,54,10,58,6,62,20,70,40,67,60,70,80,74,110,75,140,73,178,68,163,58,156,52,140,60,138,52,130,42,127,36,121,38,121,28,108,20,107,10,103,2,98,12,90,22,80,10,73,20,58,25,56,18,44,13,35,30,36,37,27,37,22,37,14,42,3,41],
    [-17,15,-10,34,10,37,32,31,43,12,51,11,40,-5,40,-17,33,-28,20,-35,13,-22,12,-5,8,4,-8,5],
    [114,-22,130,-12,137,-14,142,-11,153,-26,147,-39,136,-35,116,-34],
    [130,31,136,33,141,36,142,43,145,44,141,46,139,40,133,36],
    [95,5,105,-6,115,-9,118,2,116,6,109,1], [131,-1,150,-10,142,-8], [44,-14,50,-16,46,-25],
    [-5,50,1,52,-4,59], [167,-46,178,-39,173,-36], [120,18,126,7,122,9],
    [-180,-80,-60,-73,0,-71,90,-67,180,-78,180,-90,-180,-90]
  ];
  for (const p of polys) {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] + 180, 90 - p[i + 1]);
    g.closePath(); g.fill(); g.stroke();
  }
  const d = g.getImageData(0, 0, W, H).data;
  return (lon, lat) => { // 双線形
    const u = ((lon + 180) % 360 + 360) % 360, v = clamp(90 - lat, 0, 178.9), i = u | 0, j = v | 0, a = u - i, b = v - j;
    const q = (x, y) => d[(y * W + x % W) * 4];
    return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b) / 255;
  };
}
function earth() {
  const land = landSampler();
  return (x, y, z) => {
    const r = Math.sqrt(x * x + y * y + z * z) + 1e-6;
    if (Math.abs(r - .87) > .25) return r - .87;
    const lat = Math.asin(y / r) * 57.2958, lon = Math.atan2(x, z) * 57.2958 + 128; // 正面=日本
    let s = 0; for (const o of [-1.5, 1.5]) for (const q of [-1.5, 1.5]) s += land(lon + o, lat + q);
    return (r - .84 - .095 * smooth(.3, .7, s / 4)) * .7;
  };
}

function dragon() {
  const C = [], n = 46, turns = 1.62, P = [];
  const add = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
  const nor = v => { const l = Math.hypot(...v); return v.map(q => q / l); };
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = Math.PI / 2 - Math.PI * 2 * turns * (1 - t), r = .62 - .06 * t;
    P.push([Math.cos(a) * r, -.74 + 1.16 * t, Math.sin(a) * r, .05 + .125 * smooth(0, .4, t) - .03 * smooth(.8, 1, t)]);
  }
  for (let i = 0; i < n; i++) C.push([P[i], P[i + 1], P[i][3], P[i + 1][3]].map((v, k) => k < 2 ? v.slice(0, 3) : v));
  for (let i = 4; i < n - 1; i += 2) { // 背びれ
    const o = nor([P[i][0], .75, P[i][2]]), b = P[i].slice(0, 3); C.push([add(b, o, P[i][3] * .8), add(b, o, P[i][3] + .1), .05, .02]);
  }
  const h = [P[n][0], P[n][1] + .1, P[n][2] + .02], f = nor([-.62, -.1, .62]), up = [0, 1, 0], sd = nor([.62, 0, .62]);
  C.push([P[n].slice(0, 3), h, .15, .19]);
  C.push([add(h, up, .02), add(add(h, f, .33), up, .03), .16, .085]);          // 上あご
  C.push([add(h, up, -.10), add(add(h, f, .27), up, -.14), .08, .05]);         // 下あご
  C.push([add(add(h, f, .33), up, .09), add(add(h, f, .33), up, .12), .05, .035]);
  for (const s of [-1, 1]) {
    const r = add(add(h, sd, .10 * s), up, .14), m = add(add(r, f, -.2), up, .16);
    C.push([r, m, .05, .042], [m, add(add(m, f, -.05), up, .14), .042, .026], [m, add(add(m, f, -.16), up, .02), .036, .024]); // 角
    C.push([add(add(h, sd, .13 * s), f, .06), add(add(add(h, sd, .15 * s), f, .1), up, .07), .055, .05]);                      // 眉
    C.push([add(h, sd, .14 * s), add(add(add(h, sd, .22 * s), f, -.26), up, -.06), .07, .028]);                                // たてがみ
  }
  for (const i of [13, 20, 30, 38]) { // 脚と爪
    const b = P[i].slice(0, 3), o = nor([b[0], 0, b[2]]), t = nor([-b[2], 0, b[0]]);
    const k = add(add(b, o, .2), up, -.05), e = add(add(k, t, .13), up, -.13);
    C.push([b, k, .1, .07], [k, e, .065, .05]);
    for (const q of [-.06, 0, .06]) C.push([e, add(add(add(e, t, .08), up, -.05), o, q), .036, .024]);
  }
  const body = capsules(C);
  return (x, y, z) => Math.min(body(x, y, z), Math.sqrt(x * x + (y + .12) * (y + .12) + z * z) - .47);
}

function knot() { // 究極: 真珠を抱く結び目
  const C = [], n = 96, k = .272, p = i => {
    const t = i / n * Math.PI * 2;
    return [k * (Math.sin(t) + 2 * Math.sin(2 * t)), k * (Math.cos(t) - 2 * Math.cos(2 * t)) + .05, -k * 1.25 * Math.sin(3 * t)];
  }, r = i => .118 + .022 * Math.cos(i / n * Math.PI * 2 * 24);
  for (let i = 0; i < n; i++) C.push([p(i), p(i + 1), r(i), r(i + 1)]);
  const body = capsules(C);
  return (x, y, z) => Math.min(body(x, y, z), Math.sqrt(x * x + (y - .05) ** 2 + z * z) - .27);
}

const LEVELS = [
  { name: '普通の丸氷',       max: 1000,    make: () => sphere(.82), block: .90, time: 50,  bub: 5,  kind: '真球度', tip: 'ナイフを「中」でスワイプ。角から落とすのが近道です。' },
  { name: '透明な丸氷',       max: 3000,    make: () => sphere(.85), block: .94, time: 55,  bub: 11, kind: '真球度', tip: '白い気泡は透明度を下げます。気泡ごと削り取りましょう。' },
  { name: '巨大な丸氷',       max: 5000,    make: () => sphere(.97), block: 1.05, time: 60, bub: 9,  kind: '真球度', tip: '大きな氷には大きなグラス。角はアイスピックで豪快に。' },
  { name: '完璧な球体',       max: 10000,   make: () => sphere(.90), block: .98, time: 60,  bub: 10, kind: '真球度', strict: 1.6, tip: '査定が厳しい客です。「弱」で線まで詰め、布で磨き上げて。' },
  { name: 'ハート型',         max: 20000,   make: heart,   block: .97, time: 75,  bub: 8,  kind: '造形度', tip: '上のくぼみは横から見ながら少しずつ。' },
  { name: 'ダイヤモンド型',   max: 50000,   make: diamond, block: .98, time: 80,  bub: 9,  kind: '造形度', tip: '面を平らに。磨きすぎると角が丸くなります。' },
  { name: 'バラの花',         max: 100000,  make: rose,    block: .98, time: 100, bub: 9,  kind: '造形度', tip: '全体を丸くしてから、花びらの溝を「弱」で彫ります。' },
  { name: '地球型',           max: 300000,  make: earth,   block: .98, time: 100, bub: 10, kind: '造形度', tip: '海は一段低く。大陸の縁を残しましょう。' },
  { name: '龍の彫刻',         max: 500000,  make: dragon,  block: 1.0, time: 150, bub: 10, kind: '造形度', tip: '角と爪は細く割れやすい。力は控えめに。' },
  { name: '究極の氷の芸術品', max: 1000000, make: knot,    block: 1.0, time: 160, bub: 12, kind: '造形度', tip: '結び目の内側に、真珠が眠っています。' }
];

function bake(fn, n) { // SDFを格子へ
  const a = new Float32Array(n * n * n), h = 2 * L / n;
  for (let k = 0, i = 0; k < n; k++) for (let j = 0; j < n; j++) for (let q = 0; q < n; q++, i++)
    a[i] = clamp(fn(-L + (q + .5) * h, -L + (j + .5) * h, -L + (k + .5) * h), -.4, .8);
  return a;
}
