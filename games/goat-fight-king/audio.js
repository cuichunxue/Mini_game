/* GOAT FIGHT KING — audio.js  すべてWebAudioで合成。和太鼓を軸に、崖際・残り時間・覚醒で層が増える */
(function (G) {
'use strict';
const f = m => 440 * Math.pow(2, (m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);
// 1小節=16分×16。ホ短調の決闘テーマ（オリジナル）
const CH = [[52, 59, 64, 67], [52, 59, 64, 67], [48, 55, 60, 64], [50, 57, 62, 66], [52, 59, 64, 67], [45, 57, 60, 64], [48, 55, 60, 64], [47, 54, 59, 63]];
const MEL = [[76, 0, 3], [79, 3, 3], [81, 6, 2], [83, 8, 6], [81, 14, 2], [79, 16, 3], [76, 19, 3], [74, 22, 2], [76, 24, 8], [84, 32, 4], [83, 36, 2], [79, 38, 6], [76, 44, 4], [78, 48, 6], [81, 54, 2], [78, 56, 8], [76, 64, 3], [79, 67, 3], [83, 70, 2], [88, 72, 8], [86, 80, 3], [84, 83, 3], [81, 86, 2], [84, 88, 8], [83, 96, 6], [79, 102, 2], [84, 104, 4], [79, 108, 4], [83, 112, 4], [81, 116, 4], [78, 120, 4], [75, 124, 4]];
const WIN = [[52, 59, 64, 68], [57, 61, 64, 69], [47, 54, 59, 63], [52, 59, 64, 68], [49, 56, 61, 64], [57, 61, 64, 69], [47, 54, 59, 63], [52, 59, 64, 68]];
const WM = [[76, 0, 3], [80, 3, 3], [83, 6, 2], [88, 8, 8], [85, 16, 4], [83, 20, 4], [81, 24, 8], [83, 32, 4], [78, 36, 4], [80, 40, 4], [83, 44, 4], [80, 48, 6], [78, 54, 2], [76, 56, 8], [80, 64, 4], [85, 68, 4], [88, 72, 8], [85, 80, 4], [83, 84, 4], [81, 88, 8], [83, 96, 4], [87, 100, 4], [90, 104, 8], [88, 112, 16]];
const PAS = [[83, 0, 4], [80, 4, 2], [83, 6, 2], [85, 8, 6], [83, 14, 2], [81, 16, 4], [78, 20, 2], [81, 22, 2], [83, 24, 8], [83, 32, 4], [80, 36, 2], [83, 38, 2], [88, 40, 6], [85, 46, 2], [83, 48, 4], [81, 52, 2], [78, 54, 2], [76, 56, 8]]; // 牧歌（草を食べる場面）
class Audio {
  constructor() { this.bgm = .7; this.se = .9; this.int = 0; this.mode = 'title'; this.st = 0; this.danger = 0; }
  init() {
    if (this.c) { this.c.resume(); return; } const C = G.AudioContext || G.webkitAudioContext; if (!C) return; const c = this.c = new C(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination);
    this.mb = c.createGain(); this.ms = c.createGain(); this.mb.connect(comp); this.ms.connect(comp); this.vol();
    const L = c.sampleRate * 2, b = this.nb = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.4, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); } this.rv = c.createConvolver(); this.rv.buffer = ir; const rg = c.createGain(); rg.gain.value = .42; this.rv.connect(rg); rg.connect(this.mb); this.rs = c.createGain(); this.rs.gain.value = .35; this.rs.connect(this.rv);
    this.wd = c.createBufferSource(); this.wd.buffer = b; this.wd.loop = true; this.wf = c.createBiquadFilter(); this.wf.type = 'bandpass'; this.wf.frequency.value = 420; this.wf.Q.value = .8; this.wg = c.createGain(); this.wg.gain.value = 0; this.wd.connect(this.wf); this.wf.connect(this.wg); this.wg.connect(this.ms); this.wd.start();
    this.next = c.currentTime + .08; this.tm = setInterval(() => this.tick(), 40);
  }
  vol() { if (!this.c) return; this.mb.gain.value = this.bgm * .55; this.ms.gain.value = this.se; }
  music(m) { if (this.mode !== m) { this.mode = m; this.st = 0; if (this.c) this.next = Math.max(this.next, this.c.currentTime + .05); } }
  wind(sp, h) { if (this.c) { const t = this.c.currentTime; this.wg.gain.setTargetAtTime(Math.min(.55, .02 + sp * .0016 + h * .32), t, .2); this.wf.frequency.setTargetAtTime(300 + sp * 4 + h * 420, t, .2); } }
  o(ty, fr, t, d, g, o = {}) { const c = this.c, a = c.createOscillator(), v = c.createGain(); a.type = ty; a.frequency.setValueAtTime(fr, t); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + (o.tt || d)); if (o.det) a.detune.value = o.det; const at = o.at ?? .006; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + at); if (o.sus) { v.gain.setValueAtTime(g, t + Math.max(at, d - .08)); v.gain.linearRampToValueAtTime(0, t + d + .06); } else v.gain.exponentialRampToValueAtTime(.0004, t + d); let n = a; if (o.lp) { const q = c.createBiquadFilter(); q.frequency.setValueAtTime(o.lp, t); if (o.lp2) q.frequency.linearRampToValueAtTime(o.lp2, t + d * .5); q.Q.value = o.q || .7; n.connect(q); n = q; } n.connect(v); v.connect(o.out || this.ms); if (o.rev) v.connect(this.rs); a.start(t); a.stop(t + d + .1); return a; }
  n(t, d, g, ty, fr, o = {}) { const c = this.c, s = c.createBufferSource(), q = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.nb; q.type = ty; q.frequency.setValueAtTime(fr, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + d); q.Q.value = o.q || .8; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + (o.at || .003)); v.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(q); q.connect(v); v.connect(o.out || this.ms); if (o.rev) v.connect(this.rs); s.start(t, Math.random()); s.stop(t + d + .05); }
  tick() { const c = this.c; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05; const bpm = this.mode === 'win' ? 126 : this.mode === 'pasture' ? 92 : this.mode === 'title' ? 88 : [120, 138, 146, 154, 162][this.int]; const s = 60 / bpm / 4; while (this.next < c.currentTime + .14) { this.play(this.st, this.next, s); this.st = (this.st + 1) % 128; this.next += s; } }
  play(i, t, s) {
    const win = this.mode === 'win', ti = this.mode === 'title', I = win ? 3 : ti ? 0 : this.int, bar = i >> 4, k = i & 15, C = (win ? WIN : CH)[bar], O = { out: this.mb, rev: 1 }, hot = this.danger > .5;
    if (k === 0) for (const m of C.slice(1)) for (const d of [-7, 7]) this.o('sawtooth', f(m), t, s * 16, .022, { ...O, det: d, at: .35, sus: 1, lp: 500 + I * 260, lp2: 900 + I * 420 });
    if (ti) { if (k === 0 || k === 10 && bar % 2) { this.o('sine', 120, t, .6, .4, { out: this.mb, to: 42, tt: .16, rev: 1 }); } if (k % 4 === 0) this.o('triangle', f(C[(k / 4) % 4] + 12), t, .9, .06, O); for (const [m, a, l] of MEL) if (a === i) this.o('sine', f(m), t, s * l, .06, { ...O, at: .08, sus: 1 }); return; }
    if (this.mode === 'pasture') { if (k % 4 === 0) this.o('triangle', f(C[k / 4 % 4] + 12), t, .6, .05, O); if (k % 8 === 4) this.o('sine', f(C[1]), t, .5, .06, O); for (const [m, a, l] of PAS) if (a === i % 64) { this.o('triangle', f(m), t, s * l, .10, { ...O, at: .03, sus: 1 }); this.o('sine', f(m) * 2.01, t, s * l, .02, { ...O, at: .03, sus: 1 }); } if (k === 0 && bar % 2) this.o('sine', 1320, t, .9, .02, O); return; }
    // 和太鼓：大太鼓と締太鼓
    const don = (g, p = 1) => { this.o('sine', 132 * p, t, .42, g, { out: this.mb, to: 46 * p, tt: .13, rev: 1 }); this.n(t, .05, g * .35, 'lowpass', 1100, { out: this.mb }); }, ka = g => { this.n(t, .05, g, 'bandpass', 2300, { out: this.mb, q: 1.2 }); this.o('triangle', 640, t, .05, g * .6, { out: this.mb, to: 300 }); };
    const D = win ? 'x...x...x...x.x.' : I < 1 ? 'x.......x.......' : I < 3 ? 'x..x..x.x..x..x.' : 'x..xx.x.x.xxx.x.'; if (D[k] === 'x') don(k === 0 ? .55 : .38, k === 0 ? 1 : 1.12); if (I >= 1 && '....k..k....k.kk'[k] === 'k') ka(.13); if (I >= 2 && k % 2 === 0) this.n(t, .03, .030, 'highpass', 8000, { out: this.mb }); if (bar % 4 === 3 && k >= 10 && I >= 1) don(.18 + (k - 10) * .05, 1.35);
    if (I >= 1 && (k % 4 !== 1)) this.o('sawtooth', f(C[0] - 12 + (k % 8 === 6 ? 12 : 0)), t, s * 1.4, .12, { ...O, rev: 0, lp: 800, lp2: 240, q: 3 });
    if (I >= 2 && k % 2 === 0) this.o('square', f(C[1 + (k / 2 + bar) % 3] + 12), t, s, .016, { ...O, lp: 2600, lp2: 900 }); if (I >= 3) this.o('sawtooth', f(C[1 + k % 3] + 24), t, s * .8, .010, { ...O, lp: 3600 }); if (hot && k % 4 === 2) this.o('square', f(C[0] + 13), t, s * 1.4, .018, { ...O, lp: 1300 });
    if (I >= 1) for (const [m, a, l] of win ? WM : MEL) if (a === i) { for (const d of [-7, 7]) this.o('sawtooth', f(m - (I < 2 ? 12 : 0)), t, s * l * .95, .05, { ...O, det: d, at: .025, sus: 1, lp: 1000, lp2: 2600 + I * 300 }); if (I >= 3 || win) this.o('sawtooth', f(m - 12), t, s * l * .95, .04, { ...O, at: .03, sus: 1, lp: 1700 }); if (this.gold || win) { this.o('sawtooth', f(m + 12), t, s * l * .9, .02, { ...O, at: .05, sus: 1, lp: 4600 }); this.o('sawtooth', f(m + 7), t, s * l * .9, .022, { ...O, at: .05, sus: 1, lp: 3000 }); } }
  }
  bleat(l = 1, p = 1) { if (!this.c) return; const c = this.c, t = c.currentTime + .01, d = .62 * l, a = c.createOscillator(), v = c.createGain(), lf = c.createOscillator(), lg = c.createGain(), am = c.createGain(); a.type = 'sawtooth'; a.frequency.setValueAtTime(430 * p, t); a.frequency.linearRampToValueAtTime(520 * p, t + d * .2); a.frequency.linearRampToValueAtTime(380 * p, t + d); lf.frequency.value = 17; lg.gain.value = 42; lf.connect(lg); lg.connect(a.frequency); const l2 = c.createGain(); l2.gain.value = .35; lf.connect(l2); l2.connect(am.gain); am.gain.value = .65; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.5, t + .05); v.gain.setValueAtTime(.45, t + d * .7); v.gain.linearRampToValueAtTime(0, t + d); a.connect(am); for (const [fr, q, g] of [[820, 5, 1], [1850, 7, .7], [2900, 8, .35]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; const k = c.createGain(); k.gain.value = g; am.connect(b); b.connect(k); k.connect(v); } v.connect(this.ms); v.connect(this.rs); a.start(t); lf.start(t); a.stop(t + d + .05); lf.stop(t + d + .05); }
  fx(k, p = 1) {
    if (!this.c || this.se <= 0) return; const t = this.c.currentTime;
    switch (k) {
      case 'hoof': this.o('triangle', rnd(300, 380), t, .05, .10 * p, { to: 130 }); this.n(t, .045, .13 * p, 'bandpass', rnd(1500, 2300), { q: 1.4 }); break;
      case 'swing': this.n(t, .16, .22, 'bandpass', 700, { to: 2000 }); break;
      case 'dash': this.n(t, .7, .40, 'bandpass', 260, { to: 1900 }); this.o('sine', 70, t, .4, .45, { to: 38 }); break;
      case 'dodge': this.n(t, .2, .26, 'bandpass', 1500, { to: 4200 }); break;
      case 'leap': this.n(t, .4, .26, 'bandpass', 400, { to: 2200 }); this.o('sine', 150, t, .3, .2, { to: 520 }); break;
      case 'horn': this.o('sine', 150, t, .30, .75 * p, { to: 38 }); this.n(t, .07, .55 * p, 'bandpass', 1900, { q: 1.1 }); for (const [h, g] of [[410, .20], [683, .13], [1120, .09], [1710, .05]]) this.o('triangle', h * rnd(.96, 1.04), t, .20, g * p, { to: h * .8, rev: 1 }); this.n(t + .01, .45, .35 * p, 'lowpass', 900, { to: 160, rev: 1 }); break;
      case 'boom': this.o('sine', 95, t, 1.1, .85, { to: 24, rev: 1 }); this.n(t, .9, .6, 'lowpass', 2200, { to: 90, rev: 1 }); this.n(t, .1, .4, 'highpass', 2600); break;
      case 'guard': this.o('triangle', 260, t, .14, .4, { to: 120 }); this.n(t, .1, .3, 'bandpass', 900); break;
      case 'just': for (const h of [1480, 2217, 2960]) this.o('triangle', h, t, .5, .09, { rev: 1 }); this.o('sine', 180, t, .2, .4, { to: 60 }); break;
      case 'perfect': [0, 7, 12].forEach((n, i) => this.o('triangle', f(83 + n), t + i * .04, .5, .12, { rev: 1 })); this.n(t, .5, .16, 'bandpass', 3000, { to: 500 }); break;
      case 'push': this.o('sine', 170, t, .16, .4, { to: 70 }); this.n(t, .09, .22, 'bandpass', 1300); break;
      case 'miss': this.o('square', 150, t, .14, .05, { to: 100 }); break;
      case 'land': this.o('sine', 130, t, .22, .35 * p, { to: 45 }); this.n(t, .16, .22 * p, 'lowpass', 1300); break;
      case 'gong': for (const [h, g] of [[98, .28], [196, .18], [277, .12], [415, .08], [622, .05]]) this.o('sine', h, t, 2.6, g, { rev: 1, to: h * .985 }); this.n(t, .3, .16, 'bandpass', 700, { rev: 1 }); break;
      case 'taiko': this.o('sine', 128, t, .7, .8 * p, { to: 40, tt: .16, rev: 1 }); this.n(t, .08, .28 * p, 'lowpass', 1000); break;
      case 'rockfall': for (let i = 0; i < 9; i++) this.n(t + i * rnd(.04, .09), rnd(.15, .4), .22, 'lowpass', rnd(250, 1300), { rev: 1 }); this.o('sine', 60, t, .8, .35, { to: 28 }); break;
      case 'crack': for (let i = 0; i < 3; i++) this.n(t + i * rnd(.02, .06), .05, .20, 'bandpass', rnd(1400, 3200), { q: 1.5 }); this.n(t, .5, .16, 'lowpass', 220); break;
      case 'crumble': for (let i = 0; i < 7; i++) this.n(t + i * rnd(.03, .07), .16, .16, 'lowpass', rnd(400, 1500)); break;
      case 'rumble': this.n(t, .9, .20 * p, 'lowpass', 170, { at: .2 }); break;
      case 'warn': for (const i of [0, .14]) this.o('square', 880, t + i, .08, .05); break;
      case 'thunder': this.n(t, .07, .7, 'highpass', 1500); this.n(t + .02, 1.9, .62, 'lowpass', 900, { to: 70, rev: 1 }); break;
      case 'gold': [0, 7, 12, 16, 19, 24].forEach((n, i) => this.o('sawtooth', f(62 + n), t + i * .055, .9, .075, { lp: 3000, rev: 1 })); this.o('sine', 60, t, .8, .5, { to: 30 }); this.n(t, 1, .2, 'highpass', 3000, { at: .3 }); break;
      case 'check': [0, 5, 9].forEach((n, i) => this.o('sine', f(76 + n), t + i * .07, .3, .08, { rev: 1 })); break;
      case 'ui': this.o('triangle', 620, t, .07, .12, { to: 900 }); break;
      case 'munch': for (let i = 0; i < 2; i++) this.n(t + i * .12, .07, .12, 'bandpass', 1300, { q: 2 }); break;
    }
  }
}
G.GameAudio = Audio;
})(globalThis);
