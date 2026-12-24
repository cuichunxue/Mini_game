/* 効果音: すべてWeb Audioで合成 */
const Snd = {
  on: true, c: null,
  start() {
    if (this.c) { this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(); const m = this.m = c.createGain(), lim = c.createDynamicsCompressor(); m.gain.value = this.on ? .8 : 0; m.connect(lim); lim.connect(c.destination);
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const G = (v, to = m) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, F = (t, f, q, to) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
    this.eg = G(0); this.ef = F('lowpass', 900, 1.2, this.eg); const ws = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 3); ws.curve = cv; ws.connect(this.ef); this.os = [[1, 'sawtooth', .34], [.5, 'square', .26], [1.51, 'sawtooth', .16], [2.01, 'triangle', .2]].map(([k, t, v]) => { const o = c.createOscillator(); o.type = t; o.connect(G(v, ws)); o.start(); o.k = k; return o; });
    const N = to => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(); return s; };
    this.sg = G(0); this.s1 = F('bandpass', 1150, 7, this.sg); this.s2 = F('bandpass', 2100, 9, G(.55, this.sg)); this.sn = N(this.s1); this.sn2 = N(this.s2); this.so = c.createOscillator(); this.so.type = 'sawtooth'; this.so.frequency.value = 760; this.so.connect(F('bandpass', 1300, 3, G(.055, this.sg))); this.so.start(); this.ag = G(0); N(F('lowpass', 700, .4, this.ag));
  },
  set(v) { this.on = v; if (this.m) this.m.gain.setTargetAtTime(v ? .8 : 0, this.c.currentTime, .05); },
  engine(rpm, load, slip, amb, ts) {
    if (!this.c) return; const t = this.c.currentTime, k = .35 + .65 * ts; this.os.forEach(o => o.frequency.setTargetAtTime((38 + rpm * 150) * o.k * k, t, .04)); this.ef.frequency.setTargetAtTime(300 + (rpm * 1800 + Math.max(0, load) * 1500) * k, t, .05); this.eg.gain.setTargetAtTime(load < 0 ? 0 : .07 + .1 * load + rpm * .05, t, .06);
    this.sg.gain.setTargetAtTime(slip * .85, t, .05); this.s1.frequency.setTargetAtTime((980 + slip * 380) * k, t, .06); this.s2.frequency.setTargetAtTime((1900 + slip * 420) * k, t, .06); this.so.frequency.setTargetAtTime((690 + slip * 190 + Math.random() * 50) * k, t, .03); this.ag.gain.setTargetAtTime(amb, t, .3);
  },
  noise(f, q, v, d, type = 'bandpass', at = 0) { if (!this.c) return; const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(this.m); s.start(t, Math.random()); s.stop(t + d); },
  tone(f, v, d, type = 'sine', at = 0, f2) { if (!this.c) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0008, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(this.m); o.start(t); o.stop(t + d + .02); },
  hit(v) { const k = clamp(v / 9, .08, 1); this.noise(260, .6, 1.3 * k, .35 + k * .3, 'lowpass'); this.noise(2600, .8, .5 * k, .22); this.tone(74, .9 * k, .35, 'sine', 0, 34); for (const f of [523, 811, 1370, 2210]) this.tone(f * (1 + Math.random() * .1), .07 * k, .3 + Math.random() * .4, 'triangle'); if (v > 3) for (let i = 0; i < 9; i++) this.noise(4200 + Math.random() * 4500, 9, .16 * k, .09, 'bandpass', .05 + Math.random() * .6); },
  beat() { this.tone(56, .75, .16, 'sine', 0, 40); this.tone(50, .5, .18, 'sine', .17, 36); },
  win(g) { [523, 659, 784, 1047, ...(g ? [1319, 1568] : [])].forEach((f, i) => { this.tone(f, .16, .55, 'triangle', i * .075); this.tone(f * 2, .05, .4, 'sine', i * .075); }); this.noise(6000, .5, .14, .9, 'highpass', .1); if (g) this.tone(130, .4, 1.3, 'sawtooth', .42, 131); },
  lose() { [392, 370, 349, 262].forEach((f, i) => this.tone(f, .17, .42, 'sawtooth', i * .19)); }, tick() { this.tone(1700, .035, .03, 'square'); }, cash() { this.tone(1900, .1, .09, 'square'); this.tone(2540, .1, .25, 'square', .08); }, ui() { this.tone(880, .07, .07, 'triangle'); }
};
