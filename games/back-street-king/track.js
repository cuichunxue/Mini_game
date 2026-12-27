/* BACK STREET KING — コースの形。s は坂の上からの距離(m)。x は画面の右が正 */
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const RNG = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const knots = (K, s) => { if (s <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (s < K[i][0]) return lerp(K[i - 1][1], K[i][1], (s - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
const GOAL = 1318, JUMP = 1000, PLAZA = 1346;
/* カーブ: [開始, 長さ, 角度(右が正), ドリフトできる角か] */
const BENDS = [[142, 40, 18], [203, 45, -30], [260, 36, 25], [318, 44, -88, 1], [385, 44, 88, 1], [452, 44, -80, 1], [530, 46, 26], [600, 48, 74, 1], [682, 44, -34], [760, 60, 9], [1172, 60, -20], [1240, 50, 20]];
/* 下り勾配。負は上り */
const GRADE = [[-90, .03], [0, .05], [130, .05], [160, .1], [300, .1], [320, .07], [500, .07], [520, .12], [556, .12], [558, 0], [563, 0], [564, .42], [570, .42], [572, .12], [660, .1], [664, 0], [669, 0], [670, .42], [676, .42], [678, .14], [745, .14], [775, .24], [880, .27], [962, .3], [980, .06], [JUMP - 9, -.1], [JUMP, -.12], [JUMP + .5, .95], [JUMP + 11, .95], [JUMP + 12, .2], [1100, .16], [1150, .05], [GOAL, .02], [1335, 0], [1500, 0]];
const WIDTH = [[-90, 6.4], [0, 6], [20, 5], [125, 5], [150, 5.4], [170, 3.7], [205, 3.7], [222, 5.6], [240, 5.6], [256, 4.4], [290, 4.4], [312, 8], [500, 8], [520, 5.8], [585, 5.8], [600, 7.8], [650, 7.8], [668, 6], [740, 6], [780, 6.8], [930, 7.6], [970, 8.4], [1090, 9], [1160, 9], [GOAL, 9], [1334, 9], [PLAZA - 6, 40], [PLAZA + 26, 40], [PLAZA + 30, 12], [1500, 12]];
const SPEED = [[0, 34], [30, 40], [300, 40], [320, 50], [500, 50], [525, 60], [745, 60], [790, 80], [880, 86], [920, 102], [965, 120], [1010, 120], [1085, 104], [1150, 66], [GOAL, 58]];
const STEP = 1, PRE = 100, POST = 190;
class Track {
  constructor() {
    const n = this.n = GOAL + PRE + POST; const A = k => this[k] = new Float64Array(n); const X = A('X'), Y = A('Y'), Z = A('Z'), H = A('H'), K = A('K');
    for (const [a, l, d] of BENDS) { let t = 0; const f = q => ss(0, .3, q) * ss(1, .7, q); for (let i = 0; i <= l; i++) t += f(i / l); for (let i = 0; i <= l; i++) K[a + i + PRE] += d * PI / 180 * f(i / l) / t; }
    for (let i = 1; i < n; i++) { H[i] = H[i - 1] + (K[i] + K[i - 1]) / 2; const m = (H[i] + H[i - 1]) / 2; X[i] = X[i - 1] + Math.sin(m); Z[i] = Z[i - 1] - Math.cos(m); let g = 0; for (let j = 0; j < 4; j++) g += knots(GRADE, i - 1 - PRE + (j + .5) / 4) / 4; Y[i] = Y[i - 1] - g; }
  }
  at(s, o = {}) { const f = clamp(s + PRE, 0, this.n - 1.001), i = f | 0, k = f - i; for (const q of 'XYZHK') o[q] = lerp(this[q][i], this[q][i + 1], k); return o; }
  y(s) { const f = clamp(s + PRE, 0, this.n - 1.001), i = f | 0; return lerp(this.Y[i], this.Y[i + 1], f - i); }
  k(s) { const f = clamp(s + PRE, 0, this.n - 1.001), i = f | 0; return lerp(this.K[i], this.K[i + 1], f - i); }
  w(s) { return knots(WIDTH, s); }
  pos(s, x, o = {}) { this.at(s, o); o.x = o.X + Math.cos(o.H) * x; o.z = o.Z + Math.sin(o.H) * x; o.y = o.Y; return o; }
  drift(s) { for (const b of BENDS) if (b[3] && s > b[0] - 5 && s < b[0] + b[1] - 3) return Math.sign(b[2]); return 0; }
  bend(s) { for (const b of BENDS) if (Math.abs(b[2]) > 15 && s < b[0] + 6 && s > b[0] - 34) return Math.sign(b[2]); return 0; }
}
