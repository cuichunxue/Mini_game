/* GOAT CLIMB KING — audio.js  すべてWebAudioで合成。高度と危険度でBGMの層が増減する */
(function (G) {
'use strict';
const f = m => 440 * Math.pow(2, (m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);
// 1小節=16分×16。ニ短調の冒険テーマ（オリジナル）
const CH = [[50, 57, 62, 65], [46, 53, 62, 65], [53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [46, 53, 58, 65], [43, 55, 58, 62], [45, 52, 61, 64]];
const MEL = [[74, 0, 6], [77, 6, 2], [81, 8, 8], [82, 16, 6], [81, 22, 2], [77, 24, 8], [79, 32, 4], [77, 36, 4], [76, 40, 4], [72, 44, 4], [76, 48, 10], [72, 58, 2], [76, 60, 4], [77, 64, 6], [81, 70, 2], [86, 72, 8], [84, 80, 4], [82, 84, 4], [81, 88, 4], [77, 92, 4], [79, 96, 6], [82, 102, 2], [86, 104, 8], [85, 112, 8], [81, 120, 4], [76, 124, 4]];
const WIN = [[50, 57, 62, 66], [55, 59, 62, 67], [52, 59, 64, 67], [57, 61, 64, 69], [47, 54, 62, 66], [55, 59, 62, 67], [57, 61, 64, 69], [50, 57, 62, 66]];
const WM = [[74, 0, 4], [78, 4, 4], [81, 8, 8], [83, 16, 6], [81, 22, 2], [79, 24, 8], [79, 32, 4], [83, 36, 4], [86, 40, 8], [85, 48, 6], [83, 54, 2], [81, 56, 8], [78, 64, 4], [81, 68, 4], [86, 72, 8], [88, 80, 4], [86, 84, 4], [83, 88, 8], [81, 96, 6], [83, 102, 2], [85, 104, 8], [86, 112, 16]];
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
  tick() { const c = this.c; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05; const bpm = this.mode === 'win' ? 112 : this.mode === 'title' ? 84 : [100, 112, 128, 134, 152][this.int] * (this.gold ? 1.12 : 1); const s = 60 / bpm / 4; while (this.next < c.currentTime + .14) { this.play(this.st, this.next, s); this.st = (this.st + 1) % 128; this.next += s; } }
  play(i, t, s) {
    const win = this.mode === 'win', ti = this.mode === 'title', I = win ? 3 : ti ? 0 : this.int, bar = i >> 4, k = i & 15, C = (win ? WIN : CH)[bar], O = { out: this.mb, rev: 1 }, hot = this.danger > .5;
    if (k === 0) for (const m of C.slice(1)) for (const d of [-7, 7]) this.o('sawtooth', f(m), t, s * 16, .022, { ...O, det: d, at: .35, sus: 1, lp: 500 + I * 260, lp2: 900 + I * 420 });
    if (ti) { if (k % 4 === 0) this.o('triangle', f(C[(k / 4) % 4] + 12), t, .9, .06, O); for (const [m, a, l] of MEL) if (a === i) this.o('sine', f(m), t, s * l, .06, { ...O, at: .08, sus: 1 }); return; }
    const pat = I >= 3 ? k % 2 === 0 || k % 4 === 3 : I >= 1 ? k % 2 === 0 : k % 4 === 0; if (pat) this.o('sawtooth', f(C[0] - (k % 8 === 6 ? 0 : 12)), t, s * 1.7, .12, { ...O, rev: 0, lp: 700, lp2: 220, q: 2 });
    if (I >= 1 && k % 2 === 0) { const a = C[1 + (k / 2 * 2 + bar) % 3] + 12; this.o('sawtooth', f(a), t, s * 1.2, .028, { ...O, lp: 2600, lp2: 900 }); } if (I >= 3) this.o('square', f(C[1 + k % 3] + 24), t, s * .8, .011, { ...O, lp: 3600 });
    const kick = win ? k % 8 === 0 : I === 0 ? k === 0 : I < 3 ? k === 0 || k === 6 || k === 10 : k % 4 === 0 || k === 14; if (kick) { this.o('sine', 118, t, .34, .42, { out: this.mb, to: 42, tt: .12 }); this.n(t, .06, .10, 'lowpass', 900, { out: this.mb }); }
    if (I >= 1 && (k === 4 || k === 12) || (I >= 2 && k === 15)) { this.n(t, .17, .13, 'bandpass', 1700, { ...O, q: .6 }); this.o('triangle', 190, t, .12, .12, { out: this.mb, to: 110 }); }
    if (I >= 2 && k % 2 === 0 || I >= 4) this.n(t, .035, .035, 'highpass', 8200, { out: this.mb }); if (I >= 2 && bar % 4 === 3 && k >= 8) this.o('sine', 96 + k * 5, t, .2, .22, { out: this.mb, to: 60 }); if (hot && k % 4 === 2) this.o('square', f(C[0] + 13), t, s * 1.4, .02, { ...O, lp: 1300 });
    for (const [m, a, l] of win ? WM : MEL) if (a === i) { const g = I === 0 ? .045 : .055; for (const d of [-6, 6]) this.o('sawtooth', f(m - (I === 0 ? 0 : 0)), t, s * l * .95, g, { ...O, det: d, at: .03, sus: 1, lp: 900, lp2: 2400 + I * 300 }); if (I >= 2) this.o('sawtooth', f(m - 12), t, s * l * .95, .035, { ...O, at: .03, sus: 1, lp: 1500 }); if (I >= 4 || win) this.o('sawtooth', f(m + (win ? 12 : 12)), t, s * l * .9, .016, { ...O, at: .05, sus: 1, lp: 4200 }); }
  }
  bleat(l = 1, p = 1) { if (!this.c) return; const c = this.c, t = c.currentTime + .01, d = .62 * l, a = c.createOscillator(), v = c.createGain(), lf = c.createOscillator(), lg = c.createGain(), am = c.createGain(); a.type = 'sawtooth'; a.frequency.setValueAtTime(430 * p, t); a.frequency.linearRampToValueAtTime(520 * p, t + d * .2); a.frequency.linearRampToValueAtTime(380 * p, t + d); lf.frequency.value = 17; lg.gain.value = 42; lf.connect(lg); lg.connect(a.frequency); const l2 = c.createGain(); l2.gain.value = .35; lf.connect(l2); l2.connect(am.gain); am.gain.value = .65; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.5, t + .05); v.gain.setValueAtTime(.45, t + d * .7); v.gain.linearRampToValueAtTime(0, t + d); a.connect(am); for (const [fr, q, g] of [[820, 5, 1], [1850, 7, .7], [2900, 8, .35]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; const k = c.createGain(); k.gain.value = g; am.connect(b); b.connect(k); k.connect(v); } v.connect(this.ms); v.connect(this.rs); a.start(t); lf.start(t); a.stop(t + d + .05); lf.stop(t + d + .05); }
  yell(kind) { if (!this.c) return; const c = this.c, t = c.currentTime, S = { wow: [[520, 760, 620], .55, 900, 1300], yeah: [[600, 900, 780], .6, 750, 1700], scare: [[1050, 880, 520], .8, 900, 1500] }[kind]; const [F, d, f1, f2] = S, a = c.createOscillator(), v = c.createGain(); a.type = 'sawtooth'; a.frequency.setValueAtTime(F[0], t); a.frequency.linearRampToValueAtTime(F[1], t + d * .35); a.frequency.linearRampToValueAtTime(F[2], t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.26, t + .04); v.gain.linearRampToValueAtTime(0, t + d); for (const [fr, q] of [[f1, 4], [f2, 6]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; a.connect(b); b.connect(v); } v.connect(this.ms); v.connect(this.rs); a.start(t); a.stop(t + d); }
  fx(k, p = 1) {
    if (!this.c || this.se <= 0) return; const t = this.c.currentTime;
    switch (k) {
      case 'hoof': this.o('triangle', rnd(300, 380), t, .05, .10 * p, { to: 130 }); this.n(t, .045, .13 * p, 'bandpass', rnd(1500, 2300), { q: 1.4 }); break;
      case 'ice': this.n(t, .05, .10 * p, 'highpass', 4300); this.o('sine', rnd(1900, 2500), t, .05, .035 * p); break;
      case 'jump': this.n(t, .28, .20, 'bandpass', 500, { to: 1900 }); this.o('sine', 190, t, .22, .17, { to: 480 }); break;
      case 'big': this.n(t, .6, .34, 'bandpass', 300, { to: 2600 }); this.o('sawtooth', 110, t, .5, .13, { to: 660, lp: 1600 }); this.o('sine', 85, t, .35, .4, { to: 40 }); break;
      case 'land': this.o('sine', 130, t, .22, .35 * p, { to: 45 }); this.n(t, .16, .22 * p, 'lowpass', 1300); break;
      case 'perfect': [0, 4, 7, 12].forEach((n, i) => this.o('triangle', f(81 + n), t + i * .045, .38, .11, { rev: 1 })); break;
      case 'kick': this.o('sine', 160, t, .38, .7, { to: 34 }); this.n(t, .5, .5, 'lowpass', 2600, { to: 300, rev: 1 }); this.n(t, .09, .3, 'highpass', 2500); break;
      case 'crumble': for (let i = 0; i < 7; i++) this.n(t + i * rnd(.03, .07), .16, .16, 'lowpass', rnd(400, 1500)); break;
      case 'rumble': this.n(t, .9, .20 * p, 'lowpass', 170, { at: .2 }); break;
      case 'warn': for (const i of [0, .14]) this.o('square', 880, t + i, .08, .05); break;
      case 'thunder': this.n(t, .07, .7, 'highpass', 1500); this.n(t + .02, 1.9, .62, 'lowpass', 900, { to: 70, rev: 1 }); break;
      case 'pick': this.o('triangle', f(86), t, .13, .08); this.o('triangle', f(93), t + .05, .2, .08, { rev: 1 }); break;
      case 'gold': [0, 7, 12, 16, 19, 24].forEach((n, i) => this.o('sawtooth', f(62 + n), t + i * .055, .9, .075, { lp: 3000, rev: 1 })); this.o('sine', 60, t, .8, .5, { to: 30 }); this.n(t, 1, .2, 'highpass', 3000, { at: .3 }); break;
      case 'gust': this.n(t, 2.2, .42, 'bandpass', 420, { to: 900, at: .5 }); break;
      case 'beat': this.o('sine', 62, t, .13, .5, { to: 38 }); this.o('sine', 54, t + .15, .14, .36, { to: 34 }); break;
      case 'slip': this.n(t, .7, .24, 'bandpass', 2600, { to: 900, q: 2 }); break;
      case 'save': this.o('sine', 100, t, .2, .4, { to: 50 }); this.n(t, .12, .3, 'bandpass', 1900); break;
      case 'check': [0, 5, 9].forEach((n, i) => this.o('sine', f(76 + n), t + i * .07, .3, .08, { rev: 1 })); break;
      case 'ui': this.o('triangle', 620, t, .07, .12, { to: 900 }); break;
      case 'munch': for (let i = 0; i < 2; i++) this.n(t + i * .12, .07, .12, 'bandpass', 1300, { q: 2 }); break;
    }
  }
}
G.GameAudio = Audio;
})(globalThis);
