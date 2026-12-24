// 効果音はすべてその場で合成
const snd = {
  ac: null, mute: false,
  init() {
    if (this.ac) { if (this.ac.state !== 'running') this.ac.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const a = this.ac = new A(); this.out = a.createGain(); this.out.gain.value = this.mute ? 0 : .8;
    const c = a.createDynamicsCompressor(); this.out.connect(c); c.connect(a.destination);
    const b = this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = a.createBuffer(2, a.sampleRate * 1.4, a.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / e.length, 3.2); }
    this.rev = a.createConvolver(); this.rev.buffer = ir; const g = a.createGain(); g.gain.value = .22; this.rev.connect(g); g.connect(this.out);
  },
  setMute(m) { this.mute = m; if (this.ac) this.out.gain.value = m ? 0 : .8; },
  burst(f, q, v, len, type = 'bandpass', at = 0) {
    const a = this.ac; if (!a || this.mute) return; const t = a.currentTime + at, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain();
    s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + len);
    s.connect(b); b.connect(g); g.connect(this.out); g.connect(this.rev); s.start(t, Math.random() * 1.5, len + .05);
  },
  ping(f, v, len, at = 0) {
    const a = this.ac; if (!a || this.mute) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .002); g.gain.exponentialRampToValueAtTime(.0003, t + len); o.connect(g); g.connect(this.out); g.connect(this.rev); o.start(t); o.stop(t + len + .05);
  },
  shave(p) { this.burst(5200 + Math.random() * 2600, 3, .05 + p * .03, .05); if (Math.random() < .22) this.ping(3200 + Math.random() * 3800, .012, .09, .03); },
  pick(p) { this.burst(900, .8, .4 + p * .15, .07); this.burst(4200, 1, .3, .12); for (let i = 0; i < 4 + p * 2; i++) this.ping(2300 + Math.random() * 4500, .025, .12, .05 + Math.random() * .25); },
  scrape(v, p, flow) { // 刃が氷をなめる連続音。速さと力で音色が変わる
    const a = this.ac; if (!a || this.mute) return;
    if (!this.sc) { const s = a.createBufferSource(), g = a.createGain(), b = a.createBiquadFilter(), c = a.createBiquadFilter(), k = a.createGain(); s.buffer = this.noise; s.loop = true; b.type = c.type = 'bandpass'; b.Q.value = 1.3; c.Q.value = 7; k.gain.value = .9; g.gain.value = 0; s.connect(b); s.connect(c); b.connect(g); c.connect(k); k.connect(g); g.connect(this.out); g.connect(this.rev); s.start(); this.sc = { g, b, c }; }
    const { g, b, c } = this.sc, t = a.currentTime; b.frequency.setTargetAtTime(1500 + v * 2300 - p * 350, t, .03); c.frequency.setTargetAtTime(3300 + v * 2600 + flow * 1500, t, .05);
    g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.10 + v * .16 + p * .04, t, .018); g.gain.setTargetAtTime(0, t + .075, .055);
  },
  note(i, v = .05) { const s = [0, 2, 4, 7, 9], f = 523 * Math.pow(2, (s[i % 5] + 12 * (i / 5 | 0)) / 12); this.ping(f, v, .9); this.ping(f * 2.76, v * .35, .4); },
  cleave(perfect) { // シャッ・ズン・カラン
    this.burst(7200, 1.5, .5, .16); for (const f of [2950, 4410, 6130]) this.ping(f, .035, .55); this.burst(240, .9, .95, .2, 'lowpass', .045); this.burst(1700, .7, .55, .1, 'bandpass', .05);
    for (let i = 0; i < 6; i++) this.ping(1800 + Math.random() * 3000, .03, .2, .1 + Math.random() * .25); if (perfect) [1047, 1568, 2093].forEach((f, i) => this.ping(f, .09, 1.3, .12 + i * .06));
  },
  wipe() { this.burst(1100 + Math.random() * 500, .7, .035, .16); },
  creak() { for (let i = 0; i < 3; i++) this.burst(500 + Math.random() * 900, 9, .22, .04, 'bandpass', i * .045 + Math.random() * .03); },
  crack() { this.burst(1400, .5, .9, .16); this.burst(350, .8, .7, .22); for (let i = 0; i < 9; i++) this.burst(1200 + Math.random() * 4000, 6, .35, .05, 'bandpass', .04 + Math.random() * .32); },
  smash() { this.crack(); for (let i = 0; i < 22; i++) this.ping(1500 + Math.random() * 5500, .05, .25, .1 + Math.random() * .7); },
  clink(v = 1) { for (const [m, k] of [[1, 1], [2.32, .6], [3.87, .4], [5.4, .25]]) this.ping(1480 * m * (1 + Math.random() * .03), .16 * k * v, .75 / Math.sqrt(m)); this.burst(3500, 1, .12 * v, .03); },
  tick() { this.ping(1250, .035, .05); },
  chime(n) { [523, 659, 784, 1047, 1319].slice(0, n).forEach((f, i) => { this.ping(f, .11, 1.1, i * .09); this.ping(f * 2, .03, .7, i * .09); }); },
  low() { this.ping(196, .16, .7); this.ping(185, .13, .9, .16); },
  pour(on) {
    const a = this.ac; if (!a) return;
    if (on && !this.ps) { const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain(); s.buffer = this.noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = 700; b.Q.value = 2.2; l.frequency.value = 9; lg.gain.value = 230; l.connect(lg); lg.connect(b.frequency); g.gain.value = .22; s.connect(b); b.connect(g); g.connect(this.out); s.start(); l.start(); this.ps = { s, g, l, b }; }
    else if (!on && this.ps) { const p = this.ps; this.ps = null; p.g.gain.setTargetAtTime(0, a.currentTime, .05); p.s.stop(a.currentTime + .4); p.l.stop(a.currentTime + .4); }
  }
};
