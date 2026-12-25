"use strict";
// ===== サウンド：すべてWebAudioで合成 =====
const Snd={ctx:null,on:true,
  init(){if(this.ctx){this.ctx.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A();
    this.out=c.createGain();this.out.gain.value=this.on?.8:0;const cp=c.createDynamicsCompressor();this.out.connect(cp);cp.connect(c.destination);
    this.sfx=c.createGain();this.sfx.gain.value=.9;this.sfx.connect(this.out);this.mus=c.createGain();this.mus.gain.value=.42;this.mus.connect(this.out);
    const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noise=n;
    const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(this.sfx);s.start();return{b,g}};
    this.wind=loop('bandpass',400,.7);this.low=loop('lowpass',90,1);this.rain=loop('highpass',3500,.3);
    this.beat=0;this.next=c.currentTime+.1;this.inten=0;this.gold=0},
  mute(v){this.on=!v;if(this.out)this.out.gain.value=v?0:.8},
  env(g,t,a,p,d){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)},
  tone(f,t,d,p,type='sine',to=0,dst=this.sfx,a=.005,cut=0){const c=this.ctx;if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);this.env(g,t,a,p,d);
    if(cut){const b=c.createBiquadFilter();b.type='lowpass';b.frequency.value=cut;o.connect(b);b.connect(g)}else o.connect(g);g.connect(dst);o.start(t);o.stop(t+a+d+.05)},
  hiss(t,d,p,type,f,to,q=.8,dst=this.sfx,a=.005){const c=this.ctx;if(!c)return;const s=c.createBufferSource();s.buffer=this.noise;const b=c.createBiquadFilter();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);const g=c.createGain();this.env(g,t,a,p,d);s.connect(b);b.connect(g);g.connect(dst);s.start(t,Math.random());s.stop(t+a+d+.05)},
  get t(){return this.ctx?this.ctx.currentTime:0},
  roar(s=1,v=1){const t=this.t,k=1/Math.sqrt(s);for(const m of[1,1.03,1.49,2.02])this.tone(128*k*m,t,1.7,.17*v,'sawtooth',42*k*m,this.sfx,.16,820);this.tone(38,t,1.8,.5*v,'sine',26,this.sfx,.1);this.hiss(t,1.7,.55*v,'bandpass',1100*k,240*k,1.5,this.sfx,.12);this.hiss(t+.1,1.3,.3*v,'bandpass',2600*k,700*k,3,this.sfx,.2)},
  growl(v=1){const t=this.t;for(const m of[1,1.06])this.tone(74*m,t,.6,.2*v,'sawtooth',48*m,this.sfx,.08,520);this.hiss(t,.5,.2*v,'bandpass',500,220,2,this.sfx,.08)},
  stomp(v){const t=this.t;this.tone(58,t,.42,.8*v,'sine',26);this.hiss(t,.25,.4*v,'lowpass',420,80)},
  bite(){const t=this.t;this.hiss(t,.06,.8,'highpass',1600,0);this.tone(150,t,.13,.6,'square',50,this.sfx,.002,700)},
  slash(v=1){this.hiss(this.t,.13,.32*v,'bandpass',2600+Math.random()*2200,900,2.4,this.sfx,.008);this.tone(1500+Math.random()*700,this.t,.1,.05*v,'triangle',500)},
  slashOn(){const t=this.t;this.tone(220,t,.8,.16,'sawtooth',880,this.sfx,.02,2600);this.hiss(t,.7,.25,'bandpass',1200,5200,3,this.sfx,.05)},
  hit(v=1){const t=this.t;this.tone(165+Math.random()*40,t,.14,.42*v,'square',48,this.sfx,.002,900);this.hiss(t,.12,.4*v,'lowpass',3200,400);if(v>1)this.tone(52,t,.8,.8,'sine',24)},
  just(){const t=this.t;[0,7,12,19].forEach((n,i)=>this.tone(880*Math.pow(2,n/12),t+i*.035,.5,.1,'triangle'));this.hiss(t,.5,.3,'bandpass',5200,700,1.5,this.sfx,.02)},
  step(i){const n=[0,2,4,7,9,12,14][Math.min(i,6)];this.tone(523*Math.pow(2,n/12),this.t,.35,.18,'triangle');this.hiss(this.t,.1,.35,'lowpass',1600,300)},
  whoosh(k=1){this.hiss(this.t,.35,.34,'bandpass',500*k,2100*k,1.3,this.sfx,.08)},jump(){this.hiss(this.t,.16,.18,'bandpass',900,1900,1.2,this.sfx,.02)},land(){this.tone(90,this.t,.12,.35,'sine',45)},
  wire(){const t=this.t;this.tone(1900,t,.25,.09,'square',420,this.sfx,.003,4000);this.hiss(t,.4,.3,'highpass',3000,0,1,this.sfx,.02)},
  metal(v){const t=this.t;for(const f of[310,523,871,1290])this.tone(f*(1+Math.random()*.1),t,.3,.07*v,'square',0,this.sfx,.002,3200);this.hiss(t,.2,.5*v,'bandpass',1800,600)},
  glass(){const t=this.t;for(let i=0;i<14;i++)this.tone(2400+Math.random()*4200,t+Math.random()*.7,.12,.035,'triangle');this.hiss(t,.9,.3,'highpass',5200,0,.7,this.sfx,.02)},
  collapse(v=1){const t=this.t;this.hiss(t,2.6,.85*v,'lowpass',1500,70,.7,this.sfx,.05);this.tone(44,t,2.0,.75*v,'sine',22);for(let i=0;i<7;i++)this.hiss(t+Math.random()*1.5,.18,.35*v,'bandpass',400+Math.random()*900,150,1.2)},
  hurt(){const t=this.t;this.tone(120,t,.3,.6,'square',38,this.sfx,.002,600);this.hiss(t,.3,.6,'lowpass',2400,200)},
  stop(r){const t=this.t;this.tone(r?140:900,t,.7,.22,'sine',r?900:60);this.hiss(t,.7,.25,'bandpass',r?500:4000,r?4000:300,2)},
  awaken(){const t=this.t;[50,57,62,66,69,74].forEach((n,i)=>this.tone(440*Math.pow(2,(n-69)/12),t+i*.09,1.8,.12,'sawtooth',0,this.sfx,.05,2600));this.hiss(t,1.6,.3,'highpass',3800,0,.6,this.sfx,.7)},
  zap(){const t=this.t;this.hiss(t,.12,.9,'highpass',2000,0);this.hiss(t+.04,1.2,.6,'lowpass',1600,60)},
  boom(v=1){const t=this.t;this.tone(62,t,1.3,.9*v,'sine',22);this.hiss(t,1.2,.85*v,'lowpass',2400,60)},
  click(){this.tone(620,this.t,.07,.12,'triangle',880)},
  frame(p){const c=this.ctx;if(!c)return;const t=c.currentTime,s=(g,v,k=.12)=>g.setTargetAtTime(v,t,k);s(this.wind.g.gain,.03);s(this.low.g.gain,p.gold*.25);
    this.inten+=(p.int-this.inten)*.03;this.gold=p.gold;if(p.pause){this.next=t+.1;return}
    while(this.next<t+.18)this.seq(this.next)},
  seq(t){ // 動的BGM：太鼓→弦→アルペジオ→金管と重なる
    const b=60/(this.gold?156:144)/4,k=this.beat%16,bar=(this.beat>>4)%8,I=this.inten,M=this.mus,root=[45,45,41,43,45,48,41,40][bar],hz=n=>440*Math.pow(2,(n-69)/12);
    const min=[0,7,12,15,19],ch=[[0,3,7],[0,3,7],[0,4,7],[0,4,7],[0,3,7],[0,4,7],[0,4,7],[0,4,7]][bar];
    const tai=(p,f=78)=>{this.tone(f,t,.34,p,'sine',f*.5,M);this.hiss(t,.07,p*.35,'lowpass',900,200,.7,M)};
    if(k==0||(k==6&&I>.2)||k==10)tai(.75);if(I>.35&&(k==12||k==14||(bar%2&&k==15)))tai(.45,120);if(I>.55&&k%2==0)this.hiss(t,.04,.12,'highpass',6500,0,.7,M);
    if((I>.5||this.gold)&&(k==4||k==12))this.hiss(t,.18,.38,'bandpass',1700,900,.7,M);
    if(k%2==0)this.tone(hz(root-12+(k%8==6?7:0)),t,b*1.7,.24,'sawtooth',0,M,.006,300+I*900);
    if(k==0)for(const n of ch)for(const d of[-.06,.06])this.tone(hz(root+12+n+d),t,b*15,.045+.03*I,'sawtooth',0,M,b*2,700+I*1500);
    if(I>.3&&k%(I>.65?1:2)==0){const n=[0,7,12,14,15,14,12,7][(this.beat>>(I>.65?0:1))%8];this.tone(hz(root+24+(n==15?12+ch[1]:n==14?12:n)),t,b*1.2,.07,'square',0,M,.004,1800+I*2200)}
    if(this.gold){const mel=[12,-1,-1,12,-1,-1,15,-1,19,-1,-1,17,-1,15,-1,14];const n=mel[k];if(n>=0)for(const o of[0,-12,.08])this.tone(hz(69+n+o),t,b*3.2,.085,'sawtooth',0,M,.02,3200);if(k==0)this.hiss(t,1.1,.2,'highpass',4200,0,.6,M)}
    this.next+=b;this.beat++}
};