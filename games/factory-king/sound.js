/* FACTORY KING — 効果音とBGM。音源ファイルは使わず、WebAudioでその場で合成する */
(function (root) {
let ac, out, bgm, hum, on = true, step = 0, mood = 0;
const start = () => { if (ac) { ac.resume(); return; } const X = root.AudioContext || root.webkitAudioContext; if (!X) return; ac = new X(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination);
  hum = ac.createGain(); hum.gain.value = 0; const o = ac.createOscillator(), f = ac.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = 55; f.type = "lowpass"; f.frequency.value = 130; o.connect(f); f.connect(hum); hum.connect(out); o.start(); bgm = setInterval(tick, 210); };
const tone = (f, at, len, type = "triangle", v = .15) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); };
const noise = (at, len, freq, v) => { if (!ac) return; const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; g.gain.value = v; s.connect(f); f.connect(g); g.connect(out); s.start(ac.currentTime + at); };
const hz = n => 220 * Math.pow(2, n / 12), CH = [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], DK = [[0, 3, 7, 10], [5, 8, 12, 15], [-4, 0, 3, 7], [-2, 2, 5, 8]];
function tick() { if (!on || document.hidden || ac.state !== "running") return; const bar = (step >> 3) % 4, c = (mood ? DK : CH)[bar], s = step & 7; if (s === 0) tone(hz(c[0] - 12), 0, .7, "sine", .12); if (s === 4) tone(hz(c[2] - 12), 0, .5, "sine", .09); if ([0, 2, 3, 5, 6].includes(s)) tone(hz(c[(s * 5 + bar) % 4] + 12), 0, .22, "triangle", .035); if (s % 4 === 2) noise(0, .05, 5200, .05); step++; }
const FX = {
  tap: () => tone(620, 0, .06, "square", .04), card: () => { noise(0, .08, 2400, .25); tone(740, .03, .1, "triangle", .1); }, no: () => { tone(180, 0, .12, "square", .06); },
  build: () => { [0, .14, .28].forEach(t => noise(t, .09, 900, .5)); tone(520, .36, .25, "triangle", .12); }, work: () => { for (let i = 0; i < 5; i++) noise(i * .16, .07, i % 2 ? 700 : 1500, .3); },
  coin: () => { tone(988, 0, .08, "square", .06); tone(1319, .07, .22, "square", .06); }, alarm: () => [0, .22, .44].forEach(t => { tone(880, t, .1, "square", .07); tone(660, t + .1, .1, "square", .07); }),
  good: () => [0, 4, 7, 12].forEach((n, i) => tone(hz(n + 12), i * .08, .25, "triangle", .13)), bad: () => [7, 3, 0, -5].forEach((n, i) => tone(hz(n), i * .13, .3, "triangle", .13)),
  fuse: () => { for (let i = 0; i < 9; i++) tone(hz(i * 3), i * .05, .3, "sine", .1); }, win: () => [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone(hz(n + 12), i * .13, .35, "triangle", .15)), lose: () => [0, -2, -4, -7, -12].forEach((n, i) => tone(hz(n), i * .25, .5, "sawtooth", .06)),
};
root.FKSound = { start, play: k => { if (ac && on) FX[k](); }, set(v) { on = v; if (out) out.gain.value = v ? .5 : 0; }, get on() { return on; }, hum: v => { if (hum) hum.gain.setTargetAtTime(v * .05, ac.currentTime, .3); }, mood: v => { mood = v; } };
})(window);
