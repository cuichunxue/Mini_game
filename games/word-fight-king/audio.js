// 声・効果音・太鼓BGMをすべてWeb Audioで合成（文字の発射と声を同時に鳴らす）
const VOW={a:[780,1200,2600],i:[300,2250,2950],u:[340,1250,2350],e:[500,1850,2550],o:[480,880,2500]};
const SAY={a:['a'],b:['ba','ka'],c:['na','ni','da'],d:['u','ru','sa','i'],e:['na','ni','da','to'],f:['fu','za','ke','ru','na'],s:['a','a','a','a']};
class Sound{
  constructor(){this.on=true;this.c=null;this.lastV=[0,0]}
  init(){if(this.c){this.c.resume&&this.c.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.c=new A();
    this.out=c.createDynamicsCompressor();this.out.threshold.value=-16;this.out.ratio.value=6;this.vol=c.createGain();this.vol.gain.value=this.on?.85:0;this.out.connect(this.vol);this.vol.connect(c.destination);
    this.mus=c.createGain();this.mus.gain.value=.4;this.mus.connect(this.out);
    const n=this.nb=c.createBuffer(1,c.sampleRate,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const cv=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;cv[i]=Math.tanh(x*2.6)}this.curve=cv}
  mute(v){this.on=!v;if(this.vol)this.vol.gain.value=v?0:.85}
  noise(t,d,f,q,g,type='bandpass',f2,pan=0,to){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;const a=c.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(a);this.pan(a,pan,to);s.start(t,Math.random()*.8);s.stop(t+d+.02)}
  pan(n,p,to){if(p&&this.c.createStereoPanner){const s=this.c.createStereoPanner();s.pan.value=p;n.connect(s);s.connect(to||this.out)}else n.connect(to||this.out)}
  tone(t,d,f,f2,g,type='sine',pan=0,to){const c=this.c,o=c.createOscillator(),a=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(a);this.pan(a,pan,to);o.start(t);o.stop(t+d+.02)}
  voice(side,key,pitch,power){ // のこぎり波の声帯＋3つのフォルマント
    const c=this.c;if(!c)return;const now=c.currentTime,w=WORDS[key],small=w.k==='S';if(small&&now-this.lastV[side]<.1)return;this.lastV[side]=now;
    const mo=SAY[key],D=key==='s'?.3:key==='f'?.15:key==='e'?.15:key==='d'?.115:key==='c'?.105:key==='b'?.085:.15,T=mo.length*D+(w.big?.35:.08),pan=side?.45:-.45;
    const o=c.createOscillator(),o2=c.createOscillator(),sh=c.createWaveShaper(),src=c.createGain(),amp=c.createGain();o.type='sawtooth';o2.type='square';sh.curve=this.curve;
    const f0=pitch*(w.big?.82:1.08);for(const [q,m] of [[o,1],[o2,.502]]){q.frequency.setValueAtTime(f0*m*.92,now);q.frequency.linearRampToValueAtTime(f0*m*1.25,now+T*.35);q.frequency.linearRampToValueAtTime(f0*m*(w.big?1.12:.8),now+T)}
    const vb=c.createOscillator(),vg=c.createGain();vb.frequency.value=w.big?27:6;vg.gain.value=f0*(w.big?.05:.015);vb.connect(vg);vg.connect(o.frequency);vb.start(now);vb.stop(now+T+.1);
    const g2=c.createGain();g2.gain.value=.35;o.connect(sh);o2.connect(g2);g2.connect(sh);sh.connect(src);
    const G=(w.big?.85:.6)*(.35+.65*power);amp.gain.setValueAtTime(0,now);
    const fs=[0,1,2].map(i=>{const b=c.createBiquadFilter();b.type='bandpass';b.Q.value=[5,8,9][i];const g=c.createGain();g.gain.value=[1.5,1.05,.5][i];src.connect(b);b.connect(g);g.connect(amp);return b});
    mo.forEach((m,k)=>{const t=now+k*D,v=VOW[m[m.length-1]],cs=m.length>1?m[0]:'';fs.forEach((b,i)=>b.frequency.setTargetAtTime(v[i],t,.012));
      const last=k===mo.length-1;amp.gain.setTargetAtTime(cs&&cs!=='r'&&cs!=='n'?G*.08:G*.55,t,.006);amp.gain.setTargetAtTime(G,t+(cs?.028:.004),.012);if(!last&&key!=='s')amp.gain.setTargetAtTime(G*.55,t+D*.8,.012);
      if('kt'.includes(cs)&&cs)this.noise(t,.035,cs==='k'?1900:3800,1.5,.35*G,'bandpass',0,pan);if(cs==='s'||cs==='z'||cs==='f')this.noise(t,.06,cs==='f'?1300:5600,1,.3*G,'bandpass',0,pan);if(cs==='b'||cs==='d')this.tone(t,.04,130,70,.4*G,'sine',pan)});
    amp.gain.setTargetAtTime(0,now+T-.07,.03);this.noise(now,T,2600,.6,.05*(1.4-power),'bandpass',0,pan);
    this.pan(amp,pan);for(const q of [o,o2]){q.start(now);q.stop(now+T+.12)}
    if(w.big){this.tone(now,.7,85,32,.75);this.noise(now,.5,500,.7,.35,'lowpass',90)}
    else this.noise(now,.16,900,1.2,.12,'bandpass',2600,pan)}
  crash(big,x=0){const c=this.c;if(!c)return;const t=c.currentTime;if(!big&&t-(this.lc||0)<.035)return;this.lc=t;const p=clamp(x/6,-.7,.7);this.noise(t,big?.7:.16,big?2200:3400,.7,big?.75:.42,'bandpass',big?300:1400,p);for(let i=0;i<(big?6:3);i++)this.tone(t+Math.random()*.05,.09+Math.random()*.1,1400+Math.random()*2600,0,.07,'triangle',p);this.tone(t,big?.6:.09,big?120:210,big?30:90,big?.9:.32,'sine',p)}
  hit(k,side){const c=this.c;if(!c)return;const t=c.currentTime;if(t-(this.lh||0)<.04)return;this.lh=t;const p=side?.5:-.5;this.tone(t,.14+.2*k,190-60*k,42,.55+.4*k,'sine',p);this.noise(t,.07+.12*k,1500,.8,.5+.3*k,'bandpass',500,p)}
  pg(){const c=this.c;if(!c)return;const t=c.currentTime;[1318,1760,2637].forEach((f,i)=>this.tone(t+i*.045,.55,f,0,.17,'triangle'));this.noise(t,.35,7000,2,.22,'highpass')}
  ready(){const c=this.c;if(!c)return;const t=c.currentTime;[392,523,659,784].forEach((f,i)=>this.tone(t+i*.06,.3,f,0,.13,'sawtooth'))}
  gong(){const c=this.c;if(!c)return;const t=c.currentTime;for(const [f,g] of [[210,.4],[317,.25],[529,.2],[811,.12],[1190,.08]])this.tone(t,1.8,f,f*.985,g,'sine');this.noise(t,.05,3000,1,.4)}
  ko(){const c=this.c;if(!c)return;const t=c.currentTime;this.tone(t,1.6,150,26,1,'sine');this.noise(t,1.3,1800,.5,.8,'lowpass',80);this.noise(t+.05,.9,4200,.7,.35,'bandpass',500)}
  slam(){const c=this.c;if(!c)return;const t=c.currentTime;this.tone(t,.5,110,30,.9);this.noise(t,.35,700,.7,.6,'lowpass',90)}
  gasp(){const c=this.c;if(!c)return;const t=c.currentTime;if(t-(this.lg||0)<.5)return;this.lg=t;this.noise(t,.3,1100,2,.22,'bandpass',2200);this.noise(t+.36,.34,1900,2,.16,'bandpass',800)}
  music(on){this.mOn=on;if(on&&this.c){this.mt=this.c.currentTime+.06;this.mi=0}}
  tick(heat){const c=this.c;if(!c||!this.mOn)return;const S=60/(142+heat*22)/4;if(this.mt<c.currentTime-.3)this.mt=c.currentTime;while(this.mt<c.currentTime+.14){const i=this.mi++%16,b=this.mi>>4,t=this.mt,m=this.mus;
      if([0,6,8,14].includes(i)||(heat>.5&&i%4===2))this.tone(t,.28,i%8===0?96:128,44,i%8===0?.9:.55,'sine',0,m),this.noise(t,.04,900,1,.2,'bandpass',0,0,m);
      if(i%4===2)this.noise(t,.03,6500,1.5,.13,'highpass',0,.2,m);if(i===4||i===12)this.noise(t,.11,2100,.9,.3,'bandpass',0,-.1,m);
      const root=[55,55,65.4,49][(b>>1)%4];if(i%2===0&&i!==4)this.tone(t,S*1.7,root*(i%8===6?1.5:1),0,.24,'sawtooth',0,m);
      if(heat>.25&&[0,3,6,10,12].includes(i)){const sc=[220,261.6,293.7,329.6,392];this.tone(t,.13,sc[(i*3+b*2)%5]*(heat>.7?2:1),0,.085,'square',.25,m)}
      this.mt+=S}}
}
