/* YEAR END CLEANING KING — 音（すべてその場で合成） */
'use strict';
const Snd = (() => {
  let ac, mas, mus, nb, vac, vg, vf, vo, vog, low, lowg, on = true, step = 0, next = 0, playing = 0, al = 0, popT = 0;
  const init = () => { if (ac) { if (ac.state === 'suspended') ac.resume(); return } try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
    mas = ac.createGain(); mas.gain.value = on ? .8 : 0; const cp = ac.createDynamicsCompressor(); mas.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .3; mus.connect(mas);
    nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    vac = ac.createBufferSource(); vac.buffer = nb; vac.loop = true; vf = ac.createBiquadFilter(); vf.type = 'bandpass'; vf.Q.value = .7; vf.frequency.value = 600; vg = ac.createGain(); vg.gain.value = 0; vac.connect(vf); vf.connect(vg); vg.connect(mas); vac.start();
    vo = ac.createOscillator(); vo.type = 'sawtooth'; vo.frequency.value = 110; vog = ac.createGain(); vog.gain.value = 0; const lf = ac.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 700; vo.connect(lf); lf.connect(vog); vog.connect(mas); vo.start();
    low = ac.createOscillator(); low.type = 'sine'; low.frequency.value = 42; lowg = ac.createGain(); lowg.gain.value = 0; low.connect(lowg); lowg.connect(mas); low.start() };
  const tone = (f, t, d, v, type = 'sine', f2, out) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out || mas); o.start(t); o.stop(t + d + .02) };
  const noise = (t, d, v, f, q = 1, type = 'bandpass', f2, out) => { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(out || mas); s.start(t, Math.random()); s.stop(t + d) };
  const PEN = [0, 2, 4, 7, 9], nt = (i, b = 392) => b * Math.pow(2, (PEN[(i % 5 + 5) % 5] + 12 * Math.floor(i / 5)) / 12);
  // 祭囃子ふうの五音音階
  const MEL = [5, , 5, 6, 7, , 6, 5, 4, , 5, 4, 2, , , , 3, , 3, 4, 5, , 4, 3, 2, , 0, 2, 3, , , , 5, , 7, 8, 9, , 8, 7, 6, , 7, 6, 5, , , , 7, 6, 5, 4, 5, 4, 3, 2, 3, , 2, 1, 0, , , ,], BS = [0, 0, 3, 3, 2, 2, 0, 0, 0, 0, 4, 4, 3, 2, 0, 0];
  const music = (hot) => { if (!ac || !playing || ac.state !== 'running') return; const bpm = 138 + hot * 26, dt = 60 / bpm / 2; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .15) { const s = step % 64, m = MEL[s], t = next; if (m !== undefined) { const f = nt(m); tone(f, t, .32, .3, 'triangle', 0, mus); tone(f * 2.003, t, .12, .12, 'square', 0, mus); tone(f * .5, t, .2, .1, 'sawtooth', 0, mus) }
      if (s % 2 === 0) tone(nt(BS[s >> 2], 98), t, .2, .38, 'triangle', 0, mus);
      if (s % 8 === 0 || s % 8 === 3 || (hot && s % 4 === 2)) { tone(130, t, .22, .8, 'sine', 48, mus); noise(t, .05, .25, 300, 1, 'lowpass', 0, mus) }
      if (s % 4 === 2) tone(2350, t, .05, .1, 'square', 2300, mus); if (s % 2 || hot) noise(t, .03, .08, 7000, 1, 'highpass', 0, mus); step++; next += dt } };
  const now = () => ac ? ac.currentTime : 0;
  const F = {
    pop(c) { const t = now(); if (t < popT) return; popT = t + .028; const f = nt(min(c / 5 | 0, 14), 440); tone(f, t, .07, .11, 'sine', f * 1.7); if (Math.random() < .4) noise(t, .04, .06, 2600, 2) },
    big() { const t = now(); noise(t, .3, .35, 300, 1, 'lowpass'); tone(180, t, .35, .4, 'sine', 700) },
    hit(v = 1) { const t = now(); noise(t, .12, .25 * v, 500, 1, 'lowpass'); tone(110, t, .12, .3 * v, 'triangle', 60) },
    evo() { const t = now(); [0, 2, 4, 5, 7, 9].forEach((n, i) => { tone(nt(n), t + i * .055, .35, .2, 'triangle'); tone(nt(n) * 2, t + i * .055, .2, .06, 'square') }); noise(t, .9, .35, 200, 1, 'bandpass', 5000); tone(60, t + .3, .8, .6, 'sine', 35) },
    sp() { const t = now(); tone(200, t, .5, .3, 'sawtooth', 1400); noise(t, .6, .3, 400, 1, 'bandpass', 4000); tone(70, t, .5, .5, 'sine', 40) },
    water() { noise(now(), .25, .22, 1800, .6) }, alarm() { const t = now(); if (t < al) return; al = t + .24; tone(960, t, .1, .2, 'square'); tone(720, t + .11, .1, .2, 'square') },
    warn() { const t = now(); for (let i = 0; i < 3; i++) { tone(330, t + i * .16, .13, .22, 'sawtooth'); tone(247, t + i * .16, .13, .2, 'square') } },
    save() { const t = now(); tone(660, t, .12, .2, 'triangle'); tone(990, t + .08, .25, .2, 'triangle') }, lost() { const t = now(); tone(500, t, .6, .3, 'sawtooth', 70); noise(t, .5, .4, 900, 1, 'bandpass', 150) },
    boom() { const t = now(); noise(t, 1.1, .8, 1200, .7, 'lowpass', 60); tone(90, t, 1, .8, 'sine', 25) }, roar() { const t = now(); tone(95, t, 1.2, .35, 'sawtooth', 48); tone(101, t, 1.2, .3, 'square', 45); noise(t, 1.2, .35, 260, 1, 'lowpass', 90) },
    cat() { const t = now(); tone(620, t, .16, .18, 'sawtooth', 880); tone(880, t + .14, .3, .16, 'sawtooth', 480) }, wind() { noise(now(), 1.8, .5, 300, 1.4, 'bandpass', 900) }, room() { const t = now();[5, 7, 9, 10].forEach((n, i) => tone(nt(n), t + i * .07, .3, .16, 'triangle')) },
    tick() { tone(1500, now(), .05, .15, 'square') }, bell() { const t = now(); for (const [r, v, d] of [[1, .6, 6], [2.02, .25, 4], [2.72, .2, 3], [4.1, .1, 1.6], [.5, .4, 7]]) tone(98 * r, t, d, v, 'sine'); noise(t, .08, .2, 400, 1, 'lowpass') },
    fire() { const t = now(); noise(t + .1, .9, .22, 900, .6, 'lowpass', 120); tone(1200, t - 0, .1, .03, 'sine', 1900) }, fan() { const t = now();[0, 2, 4, 5, 4, 5, 7].forEach((n, i) => { tone(nt(n), t + [0, .13, .26, .39, .62, .75, .9][i], i === 6 ? 1.1 : .25, .22, 'triangle'); tone(nt(n) / 2, t + [0, .13, .26, .39, .62, .75, .9][i], .3, .1, 'square') }) }
  };
  return {init, music, play: v => { playing = v; step = 0; next = now() + .06 }, suck(o, l, k) { if (!ac) return; const t = ac.currentTime; vg.gain.setTargetAtTime(o * (.05 + l * .028), t, .06); vf.frequency.setTargetAtTime(420 + o * 900 + l * 160 + k * 5, t, .08); vog.gain.setTargetAtTime(o * .035, t, .06); vo.frequency.setTargetAtTime(80 + o * 90 + l * 22, t, .1); lowg.gain.setTargetAtTime(l === 3 ? o * .4 : l === 2 ? o * .14 : 0, t, .15) },
    toggle() { on = !on; if (mas) mas.gain.value = on ? .8 : 0; return on }, set on(v) { on = v }, get on() { return on }, hush(h) { if (ac) h ? ac.suspend() : ac.resume() }, p: (n, a) => { if (ac && on) F[n](a) }};
})();
