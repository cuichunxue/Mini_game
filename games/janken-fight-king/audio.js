// 声・効果音・太鼓BGMをすべてWeb Audioで合成（文字の発射と声を同時に鳴らす）
const VT={"jan":[0.0,0.466],"pon":[0.566,0.202],"r":[0.868,0.245],"s":[1.213,0.354],"p":[1.667,0.279],"aiko":[2.045,0.482],"sho":[2.627,0.235],"x":[2.963,0.821],"late":[3.884,0.52],"ko":[4.503,0.648],"win":[5.252,0.719],"chg":[6.071,0.502],"last":[6.673,1.385],"fin":[8.158,0.483],"rev":[8.741,0.515],"perf":[9.356,0.915],"rush":[10.371,0.873],"ken":[11.344,0.231],"jn":[11.675,0.239]};
class Sound{
  constructor(){this.on=true;this.c=null;this.lastV=[0,0]}
  init(){if(this.c){this.c.resume&&this.c.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.c=new A();
    this.out=c.createDynamicsCompressor();this.out.threshold.value=-16;this.out.ratio.value=6;this.vol=c.createGain();this.vol.gain.value=this.on?.85:0;this.out.connect(this.vol);this.vol.connect(c.destination);
    this.mus=c.createGain();this.mus.gain.value=.4;this.mus.connect(this.out);
    const n=this.nb=c.createBuffer(1,c.sampleRate,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const cv=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;cv[i]=Math.tanh(x*2.6)}this.curve=cv;this.load()}
  mute(v){this.on=!v;if(this.vol)this.vol.gain.value=v?0:.85}
  noise(t,d,f,q,g,type='bandpass',f2,pan=0,to){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;const a=c.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(a);this.pan(a,pan,to);s.start(t,Math.random()*.8);s.stop(t+d+.02)}
  pan(n,p,to){if(p&&this.c.createStereoPanner){const s=this.c.createStereoPanner();s.pan.value=p;n.connect(s);s.connect(to||this.out)}else n.connect(to||this.out)}
  tone(t,d,f,f2,g,type='sine',pan=0,to){const c=this.c,o=c.createOscillator(),a=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(a);this.pan(a,pan,to);o.start(t);o.stop(t+d+.02)}
  load(){if(this.vb||this.ld)return;this.ld=1;fetch('voice.mp3').then(r=>r.arrayBuffer()).then(b=>this.c.decodeAudioData(b)).then(b=>{this.vb=b}).catch(()=>{this.ld=0})}
  voice(key,side=0,rate=1,g=1){const c=this.c,v=VT[key];if(!c||!this.vb||!v)return;const s=c.createBufferSource(),a=c.createGain();s.buffer=this.vb;s.playbackRate.value=rate;a.gain.value=g;s.connect(a);this.pan(a,side<0?0:side?.4:-.4);s.start(c.currentTime,v[0],v[1]+.03)}
  whoosh(side,k){const c=this.c;if(!c)return;const t=c.currentTime,p=side?.45:-.45;this.noise(t,.18+.25*k,700,1.1,.2+.3*k,'bandpass',2600,p);if(k>.5){this.tone(t,.6,90,34,.6*k);this.noise(t,.4,500,.7,.3*k,'lowpass',90)}}
  // 返すたびに音が上がる
  back(n,g,x){const c=this.c;if(!c)return;const t=c.currentTime,f=262*2**([0,2,4,7,9,12,14,16,19,21,24][Math.min(10,n-1)]/12),p=clamp(x/6,-.6,.6);this.tone(t,.22,f,0,.2,'triangle',p);this.tone(t,.16,f*1.5,0,.1,'square',p);if(g)this.tone(t+.05,.4,f*2,0,.16,'triangle',p);if(g>1)this.tone(t+.1,.5,f*3,0,.14,'triangle',p);this.noise(t,.05,2600,1,.4,'bandpass',900,p)}
  heart(k=1){const c=this.c;if(!c)return;const t=c.currentTime;this.tone(t,.16,78,40,.8*k);this.tone(t+.17,.2,66,34,.6*k)}
  // 街の人の歓声：ざわめきが持ち上がって落ちる
  cheer(k=1){const c=this.c;if(!c)return;const t=c.currentTime;if(t-(this.lch||-9)<.6)return;this.lch=t;for(const [f,q,g,d] of [[620,1.6,.20,1.3],[980,2.2,.16,1.5],[1500,2.6,.09,1.1]])for(const p of [-.6,.6])this.noise(t+Math.random()*.06,d*(.7+.5*k),f*.8,q,g*k,'bandpass',f*1.15,p)}
  roll(d=.9){const c=this.c;if(!c)return;const t=c.currentTime;for(let i=0;i<d/.06;i++)this.noise(t+i*.06,.05,1900,.8,.07+.16*i*.06/d,'bandpass',1400)}
  tickTock(u){const c=this.c;if(c)this.tone(c.currentTime,.06,u?1320:880,0,.16,'square')}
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
