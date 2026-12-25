"use strict";
// ===== サウンド：すべてWebAudioで合成 =====
const Snd={ctx:null,on:true,
  init(){if(this.ctx){this.ctx.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A();
    this.out=c.createGain();this.out.gain.value=this.on?.8:0;const cp=c.createDynamicsCompressor();this.out.connect(cp);cp.connect(c.destination);
    this.sfx=c.createGain();this.sfx.gain.value=.9;this.sfx.connect(this.out);{const L=c.sampleRate*1.7|0,ir=c.createBuffer(2,L,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)*(i<900?i/900:1)}const cv=c.createConvolver();cv.buffer=ir;const g=c.createGain();g.gain.value=.24;this.sfx.connect(cv);cv.connect(g);g.connect(this.out)}this.mus=c.createGain();this.mus.gain.value=.42;this.mus.connect(this.out);
    const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noise=n;
    const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(this.sfx);s.start();return{b,g}};
    this.wind=loop('bandpass',400,.7);this.low=loop('lowpass',90,1);this.rain=loop('highpass',3500,.3);
    this.step=0;this.next=c.currentTime+.1;this.inten=0;this.gold=0},
  mute(v){this.on=!v;if(this.out)this.out.gain.value=v?0:.8},
  env(g,t,a,p,d){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)},
  tone(f,t,d,p,type='sine',to=0,dst=this.sfx,a=.005,cut=0){const c=this.ctx;if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);this.env(g,t,a,p,d);
    if(cut){const b=c.createBiquadFilter();b.type='lowpass';b.frequency.value=cut;o.connect(b);b.connect(g)}else o.connect(g);g.connect(dst);o.start(t);o.stop(t+a+d+.05)},
  hiss(t,d,p,type,f,to,q=.8,dst=this.sfx,a=.005){const c=this.ctx;if(!c)return;const s=c.createBufferSource();s.buffer=this.noise;const b=c.createBiquadFilter();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);const g=c.createGain();this.env(g,t,a,p,d);s.connect(b);b.connect(g);g.connect(dst);s.start(t,Math.random());s.stop(t+a+d+.05)},
  get t(){return this.ctx?this.ctx.currentTime:0},
  hoof(v=1,far=0){const t=this.t;this.tone(92+Math.random()*30,t,.09,.42*v,'sine',44);this.hiss(t,.06,.34*v,'lowpass',far?500:1100,180)},
  heart(){const t=this.t;this.tone(58,t,.16,.95,'sine',34);this.tone(52,t+.17,.18,.7,'sine',30)},
  whoosh(k=1){this.hiss(this.t,.32,.5,'bandpass',500*k,2600*k,1.2,this.sfx,.05)},
  clang(v=1){const t=this.t;for(const f of[412,661,1043,1571,2290])this.tone(f*(1+Math.random()*.04),t,.55*v+.2,.09*v,'square',0,this.sfx,.001,4200);this.hiss(t,.18,.9*v,'highpass',1500,0)},
  impact(v=1){const t=this.t;this.tone(74,t,.9,1*v,'sine',22);this.tone(170,t,.16,.6*v,'square',46,this.sfx,.001,900);this.hiss(t,.5,.95*v,'lowpass',3200,90);this.clang(.8)},
  boing(){const t=this.t;for(let i=0;i<5;i++)this.tone(180+i*70,t+i*.07,.14,.3,'triangle',420+i*110)},
  wood(v=1){const t=this.t;for(let i=0;i<4;i++)this.hiss(t+Math.random()*.1,.09,.6*v,'bandpass',500+Math.random()*1500,250,2);this.tone(120+Math.random()*60,t,.12,.4*v,'square',60,this.sfx,.001,800)},
  rock(v=1){const t=this.t;this.hiss(t,.7,.8*v,'lowpass',900,70,.8);this.tone(60,t,.4,.6*v,'sine',28);for(let i=0;i<4;i++)this.hiss(t+Math.random()*.6,.1,.3*v,'bandpass',500+Math.random()*700,200,1.5)},
  thud(v=1){const t=this.t;this.tone(84,t,.22,.7*v,'sine',32);this.hiss(t,.16,.5*v,'lowpass',1300,120);this.clang(.25*v)},
  bell(){const t=this.t;for(const[f,a,d]of[[98,.5,5.5],[196,.32,4.5],[233,.22,4],[294,.2,3.4],[392,.16,2.6],[523,.1,1.8],[784,.07,1.1]])this.tone(f,t,d,a,'sine',0,this.sfx,.003);this.hiss(t,.12,.7,'highpass',1800,0)},
  boom(v=1){const t=this.t;this.tone(62,t,1.1,.9*v,'sine',22);this.hiss(t,1.1,.95*v,'lowpass',2400,60)},
  splash(v=1){const t=this.t;this.hiss(t,.7,.7*v,'bandpass',1800,500,.7);this.hiss(t+.08,.9,.4*v,'highpass',2600,0,.6,this.sfx,.08)},
  hay(){this.hiss(this.t,.55,.6,'bandpass',3200,900,.6,this.sfx,.02)},clack(i=0){this.tone(300+i*26,this.t,.1,.4,'square',120,this.sfx,.001,1200);this.hiss(this.t,.2,.5,'lowpass',800,100)},
  scream(){const c=this.ctx;if(!c)return;const t=this.t,o=c.createOscillator(),g=c.createGain(),f1=c.createBiquadFilter(),f2=c.createBiquadFilter(),v=c.createOscillator(),vg=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(260,t);o.frequency.linearRampToValueAtTime(520,t+.25);o.frequency.exponentialRampToValueAtTime(150,t+2.1);v.frequency.value=8;vg.gain.value=16;v.connect(vg);vg.connect(o.frequency);
    f1.type=f2.type='bandpass';f1.frequency.setValueAtTime(420,t);f1.frequency.linearRampToValueAtTime(860,t+.3);f1.Q.value=5;f2.frequency.value=1250;f2.Q.value=7;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.55,t+.12);g.gain.exponentialRampToValueAtTime(.001,t+2.2);o.connect(f1);o.connect(f2);f1.connect(g);f2.connect(g);g.connect(this.sfx);o.start(t);v.start(t);o.stop(t+2.3);v.stop(t+2.3)},
  neigh(){const t=this.t;for(let i=0;i<7;i++)this.tone(900-i*70+(i%2)*160,t+i*.085,.1,.12,'sawtooth',700-i*60,this.sfx,.01,2200)},
  cheer(v=1){const t=this.t;this.hiss(t,2.2,.5*v,'bandpass',900,1300,.7,this.sfx,.25);this.hiss(t,1.8,.25*v,'bandpass',2100,2600,1.2,this.sfx,.3)},
  aww(){const t=this.t;for(const m of[1,1.26,1.5,.75])this.tone(300*m,t,1.1,.08,'sawtooth',170*m,this.sfx,.12,900)},
  fanfare(k=0){const t=this.t,n=k?[[62,0],[62,.12],[62,.24],[69,.36],[66,.60],[69,.74],[74,.9]]:[[67,0],[71,.1],[74,.2],[79,.32]];for(const[m,d]of n)for(const o of[0,.09,-12])this.tone(440*Math.pow(2,(m+o-69)/12),t+d,.5,.10,'sawtooth',0,this.sfx,.015,2600)},
  tick(i=0){this.tone(660*Math.pow(2,[0,4,7,12][i%4]/12),this.t,.3,.2,'triangle')},click(){this.tone(620,this.t,.07,.14,'triangle',880)},shine(){this.tone(1320,this.t,.22,.16,'triangle',1760)},
  frame(p){const c=this.ctx;if(!c)return;if(!this.crowd){const mk=(f,q)=>{const s=c.createBufferSource();s.buffer=this.noise;s.loop=true;s.playbackRate.value=.8+Math.random()*.3;const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(this.sfx);s.start();return{b,g}};this.crowd=mk(760,.9);this.crowd2=mk(1650,1.6)}
    const t=c.currentTime,s=(g,v,k=.1)=>g.setTargetAtTime(v,t,k),w=.8+.2*Math.sin(t*3.1)*Math.sin(t*1.7);s(this.crowd.g.gain,p.crowd*.26*w);s(this.crowd2.g.gain,p.crowd*p.crowd*.13*w);s(this.wind.g.gain,p.wind*.5);s(this.wind.b.frequency,350+p.wind*1100);s(this.mus.gain,p.mus,.15);
    if(this.next<t-1)this.next=t+.05;while(this.next<t+.16)this.seq(this.next,p.int)},
  seq(t,I){ // 行進の太鼓と笛。Dドリア
    const b=60/126/4,k=this.step%16,bar=(this.step>>4)%8,M=this.mus,hz=n=>440*Math.pow(2,(n-69)/12),root=[38,38,36,38,41,36,43,38][bar],dr=(p,f)=>{this.tone(f,t,.26,p,'sine',f*.5,M);this.hiss(t,.05,p*.4,'lowpass',1200,200,.7,M)};
    if(k==0||k==8)dr(.8,82);if(k==6||k==14||(bar%2&&k==11))dr(.45,120);if(k%4==2)this.hiss(t,.05,.16,'highpass',6000,0,.7,M);if(I>.5&&k%2)dr(.22,170);
    if(k%8==0)for(const n of[0,7,12])this.tone(hz(root+n),t,b*7.5,.10,'sawtooth',0,M,.02,560+I*900);
    const mel=[[62,0,0,64,65,0,69,0,67,0,65,0,64,0,60,0],[62,0,0,64,65,0,64,0,62,0,0,0,57,0,60,0],[60,0,0,62,64,0,67,0,65,0,64,0,62,0,60,0],[62,0,65,0,69,0,65,0,62,0,0,0,0,0,69,71],[72,0,0,71,69,0,65,0,69,0,0,0,67,0,65,0],[67,0,0,65,64,0,60,0,64,0,0,0,62,0,60,0],[62,0,65,0,67,0,71,0,69,0,67,0,65,0,64,0],[62,0,0,0,62,64,65,64,62,0,0,0,0,0,0,0]][bar][k];
    if(mel)for(const[o,a]of[[12,.13],[12.06,.07]])this.tone(hz(mel+o),t,b*2.2,a,'square',0,M,.012,1700+I*1500);
    this.next+=b;this.step++}
};
