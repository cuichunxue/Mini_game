// 交通シミュレーション：車両AI・歩行者AI・イベント・採点
'use strict';
const DUR=180,D0=125,STOP=20,LX=[-6.1,-2.9,-4.5]; // 外側・内側・緊急車両の走行位置
const rot=(x,z,n)=>{for(n&=3;n--;)[x,z]=[-z,x];return[x,z]};
const COL={sedan:[0xe8e8ea,0x1b1d22,0x9aa2aa,0x8c1420,0x1c3a78,0x4a5058],kei:[0xf2ead8,0xa8d0d8,0xe88ca0,0x7fae6a,0xf0c23a,0xffffff],van:[0xf4f4f4,0x20242a,0x7a828a,0x2c4a6a],truck:[0xf0f0f0,0x2f6fb0,0xe0e0e0],taxi:[0x0c1430,0x0c1430,0xe8a010],bus:[0xffffff],ambu:[0xffffff],patrol:[0xe6e8ea],fire:[0xffffff],flee:[0xd01018]};
class Sim{
 constructor(cb){this.cb=cb||(()=>{});this.t=0;this.cars=[];this.peds=[];this.st=[0,0,0,0];this.tc=[-9,-9,-9,-9];this.hurry=0;this.calm=0;this.id=0;this.rain=0;this.wet=0;this.ctrl=false;
  this.S={passed:0,acc:0,near:0,scare:0,pedOK:0,wait:0,waitN:0,emer:[],emMiss:0,combo:0,maxCombo:0,rush:0,jam:0,jamN:0,stops:0};this.order=35;this.nextSp=[0,0,0,0];this.nextPed=1;this.nearCd=0;this.scCd=0;this.open=[0,0,0,0];this.grp=[0,0,0,0];this.ev=[];this.q=[0,0,0,0];
  this.ems=[];this.blks=[];this.fire=null;const sw=rnd()<.5,ex=['chase','ambu','acc'][rnd()*3|0];
  this.plan=[[27,'acc'],[42,'jam'],[sw?55:73,'chase'],[sw?73:55,'ambu'],[88,'kids'],[100,'rain'],[111,'fire'],[134,'elder'],[146,'rainend'],[149,ex],[160,'last']];
  for(let a=0;a<4;a++)for(let l=0;l<2;l++)for(let k=0;k<(a%2?2:3);k++){const c=this.spawn(a,l);if(c){c.s=D0-STOP-c.L/2-1.5-k*7.4-rnd()*2;c.v=0;c.wait=4+rnd()*5}}
  this.cars.sort((a,b)=>b.s-a.s)}
 spawn(arm,lane,type){const last=this.cars.filter(c=>c.arm==arm&&c.lane==lane&&c.s<16);if(lane<2&&last.some(c=>c.s-c.L/2<7))return null;
  if(!type){const r=rnd();type=r<.36?'sedan':r<.58?'kei':r<.74?'van':r<.86?'taxi':r<.94||lane==1?(r<.95?'truck':'sedan'):'bus'}
  const L=LEN[type],r=rnd();let turn=0;if(lane<2&&type!='bus'){if(lane==0&&r<.24)turn=1;if(lane==1&&r<.17)turn=2}
  const cl=COL[type];const c={id:this.id++,type,L,arm,lane,turn,s:0,v:10,a:0,rt:.25+rnd()*.5,wait:0,anger:0,lim:44+rnd()*16,shift:0,col:hex(cl[rnd()*cl.length|0]),br:0,stuck:0,ghost:0,crash:0,x0:LX[lane],vmax:10.5+rnd()*2.5,horn:0};
  if(turn==1){c.R=14+c.x0;c.al=c.R*Math.PI/2}else if(turn==2){c.R=14-c.x0;c.al=c.R*Math.PI/2}else c.al=28;c.end=D0-14+c.al+116;this.pos(c);this.cars.push(c);return c}
 at(c,s){let x=c.x0,z=D0-s,y=0;const e=s-(D0-14);if(e>0){if(c.turn==0){}else{const k=Math.min(e,c.al)/c.R,g=c.turn==1?1:-1;if(g>0){x=-14+c.R*Math.cos(k);z=14-c.R*Math.sin(k)}else{x=14-c.R*Math.cos(k);z=14-c.R*Math.sin(k)}y=g*k;if(e>c.al){x-=g*(e-c.al)}}}
  if(c.shift){x+=-Math.cos(y)*-c.shift*c.sd;z+=-Math.sin(y)*c.shift*c.sd}
  const n=(c.arm+2)&3;[x,z]=rot(x,z,n);return[x,z,y-n*Math.PI/2]}
 pos(c){const p=this.at(c,c.s);c.x=p[0];c.z=p[1];c.yaw=p[2];c.fx=-Math.sin(c.yaw);c.fz=-Math.cos(c.yaw)}
 command(arm,go,pair){for(const a of pair?[arm,(arm+2)&3]:[arm])if(this.st[a]!=go){this.st[a]=go;this.tc[a]=this.t;if(!go)this.S.stops++}}
 whistle(arm){this.hurry=3.2;this.calm=1;for(const c of this.cars)if(c.s<D0-STOP&&!c.em){c.wait=Math.max(0,c.wait-(c.arm%2==arm%2?22:9));c.rush=0;c.anger*=.3}for(const c of this.cars)if(!c.crash)c.ghost=Math.max(c.ghost,Math.abs(c.x)<14&&Math.abs(c.z)<14&&c.v<1?1.5:0)}
 // 緊急車両を出す。park=停車位置（交差点を抜けた先のゼブラ帯）
 emer(type,arm,o={}){const c=this.spawn(arm,2,type);Object.assign(c,{s:0,v:11,x0:LX[2],t0:this.t,vmax:13.5,em:1,lim:1e9},o);this.pos(c);this.ems.push(c);return c}
 accident(){let a=null;for(let k=0;k<4&&!a;k++){const arm=rnd()*4|0,c=this.cars.filter(c=>c.arm==arm&&c.lane==0&&!c.blk&&c.s>58&&c.s<86&&c.L<6&&!this.blks.length).sort((x,y)=>y.s-x.s)[0];if(c)a=c}
  if(!a){a=this.spawn(rnd()*4|0,0,'sedan')||this.cars.find(c=>c.s<30&&c.lane==0);if(!a)return;a.s=Math.max(a.s,this.cars.some(c=>c!=a&&c.arm==a.arm&&c.lane==0&&Math.abs(c.s-72)<7)?a.s:72);this.pos(a)}
  a.blk=1;a.v=0;a.tw=.22;const b=this.cars.filter(c=>c!=a&&c.arm==a.arm&&c.lane==0&&c.s<a.s&&a.s-c.s<30).sort((x,y)=>y.s-x.s)[0];if(b&&b.L<7){b.ram=a}
  this.blks=[a];this.accT=this.t;this.emer('patrol',(a.arm+2)&3,{park:D0+D0-a.s,job:'acc'});this.cb('acc',a)}
 clearAcc(){for(const c of this.cars)if(c.blk){c.blk=0;c.tw=0;c.wait=0;c.lim=99}this.blks=[];this.S.res=(this.S.res||0)+1;this.order=Math.min(100,this.order+8);this.cb('acclear')}
 chase(){const a=rnd()*4|0;const f=this.emer('flee',a,{s:-6,v:16,vmax:17.5,rush:1,job:'flee'});for(const i of[1,2])this.emer('patrol',a,{s:-6-i*13,v:15,vmax:16.5,rush:1,job:'chase',tgt:f,last:i==2});this.cb('chase',f)}
 startFire(){const a=rnd()*4|0,o=(a+2)&3,n=(o+2)&3,[x,z]=rot(-14.6,-61,n),[nx,nz]=rot(1,0,n);this.fire={arm:a,x,z,nx,nz,lv:1,t:0,wet:0};[['fire',62],['fire',51.5],['ambu',43]].forEach(([k,d],i)=>this.emer(k,o,{s:-i*13,park:D0+d,job:'fire',last:i==2}));this.cb('fire',{arm:o,at:a})}
 near(x,z,k){if(this.nearCd>0||!this.ctrl)return;this.nearCd=2.2;this.S.near++;this.S.combo=0;this.order=Math.max(0,this.order-7);this.cb('near',{x,z,k})}
 rate(){const t=this.t;return t<15?.10:t<40?.17:t<70?.27:t<100?.23:t<160?.36:t<172?.2:0}
 addPeds(cw,n,kind,side){for(let i=0;i<n;i++){const k=kind||['man','lady','man','lady','old','bike','kid'][rnd()*7|0];const sd=side||(rnd()<.5?-1:1);
   this.peds.push({cw,sd,kind:k,st:0,u:sd*(10.2+rnd()*1.4),lat:15+rnd()*2.8,d:kind?24+i*1.1:30+rnd()*16,sp:k=='old'?1.15:k=='kid'?1.75:k=='bike'?3.2:1.75+rnd()*.4,ph:rnd()*6,wu:sd*(9.0+(kind?(i/3|0)*.6:rnd()*2.2)),col:hex(k=='kid'?[0xf2f2f2,0x7fb4e0,0xf0a0b0][i%3]:[0xf0f0ee,0x3c5c8a,0xb04a3a,0x4a6b52,0xc8a86a,0x2a2c33,0x8a7aa0][rnd()*7|0]),wait:0,v:0,jump:0,grp:!!kind})}}
 step(dt){this.t+=dt;const t=this.t,S=this.S;this.hurry=Math.max(0,this.hurry-dt);this.nearCd-=dt;this.scCd-=dt;
  while(this.plan.length&&t>=this.plan[0][0]){const e=this.plan.shift()[1];
   if(e=='ambu')this.cb('ambu',this.emer('ambu',rnd()*4|0,{job:'ambu'}));else if(e=='acc')this.accident();else if(e=='chase')this.chase();else if(e=='fire')this.startFire()
   else{if(e=='kids'){this.kc=rnd()*4|0;this.addPeds(this.kc,12,'kid',1);this.addPeds(this.kc,1,'lady',1)}if(e=='elder'){this.kc=rnd()*4|0;this.addPeds(this.kc,6,'old',-1);this.addPeds(this.kc,4,'man',1)}this.cb(e,this.kc)}}
  const rt=t>=100&&t<148?1:0;this.rain+=(rt-this.rain)*Math.min(1,dt*.7);this.wet+=((rt?1:t>=148?.55:0)-this.wet)*Math.min(1,dt*(rt?.35:.12));
  this.ems=this.ems.filter(c=>c.em&&c.s<c.end-2&&this.cars.includes(c));this.am=this.ems.find(c=>!c.pass)||this.ems.find(c=>!c.park)||null;
  if(this.blks.length&&t-this.accT>75)this.clearAcc();
  if(this.fire){const f=this.fire;f.t+=dt;f.wet=this.cars.filter(c=>c.type=='fire'&&c.parked).length;if(f.lv>0){f.lv=Math.max(0,Math.min(1,f.lv-dt*.075*f.wet));if(f.lv<=0){this.S.res=(this.S.res||0)+1;this.order=Math.min(100,this.order+12);this.cb('fireout');for(const c of this.cars)if(c.job=='fire')c.done=t+3}}}
  for(let a=0;a<4;a++){this.nextSp[a]-=dt;if(this.nextSp[a]<=0){const l=rnd()*2|0;this.spawn(a,l)||this.spawn(a,1-l);const boost=this.am&&this.am.arm==a?.5:1;this.nextSp[a]=this.rate()?(-Math.log(1-rnd()*.9)*.6+.5)/(this.rate()*boost)*.9:9}}
  this.nextPed-=dt;if(this.nextPed<=0&&t<165){this.addPeds(rnd()*4|0,1+(rnd()*2|0));this.nextPed=(t<40?3.2:t<100?2.3:2)*(.6+rnd()*.8)}
  // 横断できるか
  for(let a=0;a<4;a++){const o=(a+2)&3;let ok=!this.st[a]&&!this.st[o]&&t-Math.max(this.tc[a],this.tc[o])>.9&&this.ctrl;if(ok)for(const c of this.cars){if(c.v<1)continue;const e=D0-c.s;if(c.arm==a&&e>13&&e<STOP+14&&c.v>2.5){ok=false;break}const ex=c.turn==0?(c.arm+2)&3:c.turn==1?(c.arm+1)&3:(c.arm+3)&3;if(ex==a&&c.s>D0-STOP-2&&c.s<D0-14+c.al+8){if(c.turn==0||c.s>D0-14+c.al*.4){ok=false;break}}}
   if(ok)this.grp[a]+=dt;else if(this.st[a]||this.st[o])this.grp[a]=0;this.open[a]=ok&&this.grp[a]<4.2?1:0}
  this.xing=[0,0,0,0];
  for(const p of this.peds){p.ph+=dt*(p.v||0)*(p.kind=='kid'?6.5:5);p.jump=Math.max(0,p.jump-dt);
   if(p.st==0){p.d-=dt*2.2;p.v=2.2;if(p.d<=0){p.st=1;p.u=p.wu;p.v=0}}
   else if(p.st==1){p.wait+=dt;p.v=0;if(this.open[p.cw]||(p.grp&&this.grp[p.cw]>0&&this.grp[p.cw]<5))p.st=2}
   else if(p.st==2){this.xing[p.cw]++;const v=p.sp*(this.hurry>0?(p.kind=='old'?1.25:1.5):1)*(p.jump>0?1.5:1);p.v=v;p.u-=p.sd*v*dt;if(p.u*p.sd<-9.2){p.st=3;p.d=0;S.pedOK++;this.order=Math.min(100,this.order+.35);this.cb('ped',p)}}
   else{p.d+=dt*2;p.v=2}
   let x,z,yw;if(p.st==0||p.st==3){const s=p.st==0?p.sd:-p.sd,g=Math.min(1,p.d/5);x=s*(p.st==0?Math.abs(p.wu)*(1-g)+10.8*g:9.2*(1-g)+10.8*g);z=p.lat+p.d;yw=p.st==0?0:Math.PI}else{x=p.u;z=p.lat;yw=p.sd>0?Math.PI/2:-Math.PI/2}
   const n=(p.cw+2)&3;[p.x,p.z]=rot(x,z,n);p.yaw=yw-n*Math.PI/2;p.vx=p.st==2?rot(-p.sd*p.v,0,n)[0]:0;p.vz=p.st==2?rot(-p.sd*p.v,0,n)[1]:0}
  this.peds=this.peds.filter(p=>!(p.st==3&&p.d>42));
  this.both=this.ctrl&&(this.st[0]||this.st[2])&&(this.st[1]||this.st[3]);if(this.both)S.danger=(S.danger||0)+dt;
  // 車
  const wetB=1-this.wet*.38,cars=this.cars,L=[[],[],[],[],[],[],[],[]];for(const c of cars)if(c.s<D0-14&&c.lane<2)L[c.arm*2+c.lane].push(c);L.forEach(l=>{l.sort((a,b)=>b.s-a.s);l.forEach((c,i)=>{c.ld=l[i-1];c.qi=i})});
  const act=cars.filter(c=>c.s>D0-STOP-12&&c.s<D0+40);const am=this.am;let q=[0,0,0,0];const ems=this.ems.filter(e=>!e.park||!e.parked);
  for(const c of cars){let amx=2.9,acc=99;const b=6.5*wetB;let vm=c.vmax*(1-this.rain*.22);const lim=(gap,vl=0)=>{gap=Math.max(gap,.01);const s0=.6+c.v*.75+Math.max(0,c.v*(c.v-vl)/(2*Math.sqrt(amx*b)));acc=Math.min(acc,amx*(1-(s0/gap)**2))};
   if(c.blk){c.v=0;c.br=1;c.tw=c.tw||0;this.pos(c);continue}
   if(c.crash>0){c.crash-=dt;c.v*=Math.exp(-dt*6);if(c.crash<=0)c.ghost=6;c.s+=c.v*dt;this.pos(c);continue}
   if(c.ghost>0)c.gt=t;c.ghost=Math.max(0,c.ghost-dt);const front=c.s+c.L/2,ds=D0-STOP-front;
   // 救急車に道をゆずる
   let sh=0;if(!c.em)for(const am of ems){if(c.arm==am.arm&&c.s<D0-14&&c.s>am.s-4&&c.s-am.s<(am.rush?75:48))sh=1;if(c.x*am.fx+c.z*am.fz>14&&Math.abs(c.x*am.fz-c.z*am.fx)<8&&c.fx*am.fx+c.fz*am.fz>.9&&Math.hypot(c.x-am.x,c.z-am.z)<40)sh=1}
   c.shift+=((sh?.62:0)-c.shift)*Math.min(1,dt*(c.v>.5||sh?1.6:.6));
   // 事故車をよけて車線変更
   if(c.lane==0&&!c.em&&this.blks.length&&!c.ram){const k=this.blks.find(k=>k.arm==c.arm&&k.s>c.s&&k.s-c.s<45);if(k&&k.s-c.s>(k.L+c.L)/2+.8&&!cars.some(o=>o!=c&&o.arm==c.arm&&o.lane==1&&Math.abs(o.s-c.s)<(o.L+c.L)/2+1.2)){c.lane=1;c.turn=0;c.R=0;c.al=28;c.end=D0+130;c.xt=LX[1]}}
   if(c.park&&c.s>D0+22)c.xt=0;if(c.xt!==undefined)c.x0+=(c.xt-c.x0)*Math.min(1,dt*(c.em?.3+c.v*.09:.4+c.v*.12));
   if(c.ram){const g=c.ram.s-c.ram.L/2-front;c.v=Math.max(c.v,7);if(g<.15||!c.ram.blk){if(c.ram.blk){c.blk=1;c.tw=-.12;this.blks.push(c);this.cb('pile',c)}c.ram=0;c.v=0}c.s+=c.v*dt;this.pos(c);continue}
   if(c.park){lim(Math.max(.05,c.park+.7-c.s));if(!c.parked&&c.s>c.park-2.5&&c.v<.5){c.parked=t;this.cb('arrive',c);if(c.job=='acc')c.done=t+5}if(c.parked&&t>(c.done||1e9)){if(c.job=='acc')this.clearAcc();c.park=0;c.em=0;c.xt=LX[1];c.vmax=9}}
   if(c.em){const l=this.ems.filter(o=>o!=c&&o.arm==c.arm&&o.s>c.s).sort((a,b)=>a.s-b.s)[0];if(l&&!(c.park&&l.parked&&c.s>D0+20&&0))lim(l.s-l.L/2-front,l.v)}
   if(c.s<D0-14){c.sd=c.lane==0?1:-1}else if(c.sg===undefined){c.sg=1}
   if(c.s<D0-STOP){const go=this.st[c.arm]&&t-this.tc[c.arm]>c.rt+(c.qi||0)*.05,seen=!this.st[c.arm]&&(t-this.tc[c.arm]>c.rt);
    if(c.ld&&c.ld.s<D0-14+6)lim(c.ld.s-c.ld.L/2-front,c.ld.v);
    if(ds>-.6&&!c.rush){if(this.ctrl?(!go&&(seen||c.v<2)):t>c.rt){const need=c.v*c.v/(2*Math.max(ds,.1));if(need<b*1.15||c.v<2)lim(Math.max(ds+.5,.02))}}
    if(c.v<.6&&ds<95){c.wait+=dt;q[c.arm]++}if(this.ctrl&&!this.st[c.arm]&&ds<3&&c.v<.5&&c.wait>c.lim&&!c.rush&&!(this.xing[c.arm]||this.xing[(c.arm+2)&3])){if(!c.pre){c.pre=t;this.cb('angry',c)}else if(t-c.pre>4){c.rush=1;S.rush++;this.cb('rush',c)}}else if(c.wait<c.lim-10)c.pre=0;
    c.anger+=((Math.min(1,Math.max(0,(c.wait-14)/28)))-c.anger)*dt*.8;if(c.v<.5&&c.anger>.25&&rnd()<dt*c.anger*.09)this.cb('horn',c)}
   else c.wait=Math.max(0,c.wait-dt*6),c.anger*=.98;
   // 交差点内の見通し
   if(c.s>D0-STOP-14&&c.s<c.end-60){const look=(c.v*c.v/(2*b)+4.2+c.v*.25)*(c.job=='flee'?.3:this.both&&c.id%5<2?.4:1),cand=[];for(const o of act)if(o!=c&&(o!=c.ld||c.s>D0-STOP)&&Math.abs(o.x-c.x)+Math.abs(o.z-c.z)<44&&!(c.ghost>0&&(o.ghost>0||c.id<o.id))){if(c.em&&(o.shift>.35||o.em&&o.arm==c.arm))continue;if(o.em&&c.shift>.35)continue;if(o.s<D0-STOP&&o.arm==c.arm&&o.lane!=c.lane)continue;if(c.s>D0-STOP+4&&o.s>D0-STOP+4&&c.v<1&&(c.s>o.s||c.s==o.s&&c.id<o.id)&&Math.hypot(o.x-c.x,o.z-c.z)<(c.L+o.L)/2-.6)continue;cand.push(o)}
    const pe=this.peds.filter(p=>p.st==2&&Math.abs(p.x-c.x)+Math.abs(p.z-c.z)<34);let hit=0;
    if(cand.length||pe.length)for(let d=.6;d<look&&!hit;d+=1.1){const p=this.at(c,front+d);
     for(const o of cand){const n=o.L>5?2:1,sp=(o.L/2-.85)/n;for(let k=-n;k<=n;k++){const R2=c.em||o.em?2.3:3.1;let ex=o.x+o.fx*k*sp-p[0],ez=o.z+o.fz*k*sp-p[1],ok=ex*ex+ez*ez<R2;if(!ok&&o.v>1.5&&o.s>c.s&&(c.v<7.5||c.turn==2)&&Math.abs(o.fx*c.fx+o.fz*c.fz)<.8){const T=Math.min(1.8,d/Math.max(c.v,3.2));ex+=o.fx*o.v*T;ez+=o.fz*o.v*T;ok=ex*ex+ez*ez<R2+.8}if(ok){hit=o;const al=Math.max(0,o.v*(o.fx*c.fx+o.fz*c.fz));lim(d-.3,al);if(this.ctrl&&al<2&&c.v>6.5&&d<c.v*.42&&o.arm!=c.arm)this.near((c.x+o.x)/2,(c.z+o.z)/2,'car');break}}if(hit)break}
     if(!hit)for(const o of pe){for(const f of[0,.7]){const ex=o.x+o.vx*f-p[0],ez=o.z+o.vz*f-p[1];if(ex*ex+ez*ez<4.4){hit=o;lim(Math.max(.05,d-1.1));break}}if(hit)break}}
    for(const o of pe){const dx=o.x-c.x,dz=o.z-c.z,fw=dx*c.fx+dz*c.fz-c.L/2,sd=Math.abs(dx*c.fz-dz*c.fx);if(fw>-1&&fw<2.4&&sd<1.7&&c.v>3.2){if(this.scCd<=0&&this.ctrl){this.scCd=2.5;S.scare++;S.combo=0;this.order=Math.max(0,this.order-8);o.jump=.6;this.cb('scare',{x:o.x,z:o.z})}c.v=Math.max(0,c.v-dt*22)}}
    // 右折は対向直進を待つ
    if(c.turn==2){const e=c.s+c.L/2-(D0-14);const w=c.al*.36;if(e<w+1.5){let bz=0;for(const o of cars)if(o.arm==((c.arm+2)&3)&&o.turn!=2&&!(o.v<.5&&o.stuck>1.8)){const td=D0-o.s;if(td>-13&&(td<STOP?1:this.st[o.arm]?td<STOP+Math.max(9,o.v*2.9)&&(o.v>2.5||t-this.tc[o.arm]<4):o.v*o.v/11>td-STOP&&o.v>4)){bz=1;break}}if(bz){lim(Math.max(.05,w-e));c.bz=(c.bz||0)+dt;if(c.bz<11)c.stuck=Math.min(c.stuck,1)}}}
    if(c.s>D0-STOP+1&&c.v<.4&&Math.max(Math.abs(c.x),Math.abs(c.z))<60){c.stuck+=dt;if(c.stuck>3.2&&!(hit&&hit.sp)){c.ghost=2.2;c.stuck=c.turn==2?5:1}}else if(c.v>2)c.stuck=0;
    if(c.turn&&c.s>D0-26&&c.s<D0-14+c.al)vm=Math.min(vm,c.turn==1?5.2:7)}
   acc=Math.min(acc,amx*(1-(c.v/vm)**4));acc=Math.max(acc,-9.5*wetB);const ov=c.v;c.v=Math.max(0,c.v+acc*dt);c.a+=(acc-c.a)*Math.min(1,dt*7);c.br=c.v<.15||acc<-.7?1:0;c.s+=c.v*dt;this.pos(c);
   if(!c.pass&&c.s>D0-14+c.al+c.L/2){c.pass=1;if(this.ctrl){if(c.em&&c.job!='flee'){let tm=t-c.t0;if(c.job=='chase'){if(c.last){const bad=c.tgt.dent;S.emer.push(bad?35:12);S.res=(S.res||0)+(bad?0:1);if(!bad)this.order=Math.min(100,this.order+12);this.cb('caught',bad)}}else if(c.job!='fire'||c.last){if(c.job=='fire')tm-=2;S.emer.push(tm);if(c.job=='ambu')S.res=(S.res||0)+1;this.order=Math.min(100,this.order+8);this.cb('amok',{tm,c})}}S.passed++;S.combo++;S.maxCombo=Math.max(S.maxCombo,S.combo);this.order=Math.min(100,this.order+.55);this.cb('pass',c)}}}
  this.q=q;
  if(this.ctrl){for(let i=0;i<act.length;i++)for(let j=i+1;j<act.length;j++){const a=act[i],o=act[j];if(a.arm==o.arm||a.crash>0||o.crash>0||t-(a.gt||-9)<4||t-(o.gt||-9)<4||Math.abs(a.x-o.x)+Math.abs(a.z-o.z)>13)continue;const rv=Math.hypot(a.fx*a.v-o.fx*o.v,a.fz*a.v-o.fz*o.v);if(rv<4.6||a.fx*o.fx+a.fz*o.fz>.8)continue;
    const na=a.L>5?2:1,no=o.L>5?2:1;ck:for(let k=-na;k<=na;k++)for(let l=-no;l<=no;l++){const ex=a.x+a.fx*k*(a.L/2-.8)/na-o.x-o.fx*l*(o.L/2-.8)/no,ez=a.z+a.fz*k*(a.L/2-.8)/na-o.z-o.fz*l*(o.L/2-.8)/no;if(ex*ex+ez*ez<2.55){const fa=a.v>=o.v,f=fa?k==na&&(ex*a.fx+ez*a.fz)<0:l==no&&(ex*o.fx+ez*o.fz)>0;if(!f&&Math.min(a.v,o.v)<3)continue;a.crash=o.crash=4.5;a.dent=o.dent=1;S.acc++;S.combo=0;this.order=Math.max(0,this.order-22);this.cb('crash',{a,o,x:(a.x+o.x)/2,z:(a.z+o.z)/2});break ck}}}
   const tot=q[0]+q[1]+q[2]+q[3],jam=Math.min(1,Math.max(0,(tot-10)/52));S.jam+=jam*dt;S.jamN+=dt;this.jam=jam;const tg=100-jam*62-(this.cars.some(c=>c.crash>0)?25:0);this.order+=(tg-this.order)*dt*.045}
  this.cars=cars.filter(c=>c.s<c.end)}
 result(){const S=this.S,cl=v=>Math.max(0,Math.min(100,v));for(const e of this.ems)if(!e.pass&&(e.last||e.job=='ambu'||e.job=='acc'))S.emer.push(60);
  const safe=cl(100-S.acc*16-S.near*3.5-S.rush*3-Math.max(0,(S.danger||0)-4)*.6),flow=cl(S.passed/PASS_T*100),jam=cl(100-(S.jam/Math.max(1,S.jamN)-.05)*220),ped=cl(Math.min(1,S.pedOK/98)*100-S.scare*9),em=S.emer.length?S.emer.reduce((a,t)=>a+cl(100-(t-12.5)*5.5),0)/S.emer.length:0;
  const tot=safe*.4+flow*.25+jam*.15+ped*.1+em*.1;const r=[[94,'SSS','伝説の交通警察官'],[87,'SS','交差点の守護神'],[79,'S','熟練の交通警察官'],[68,'A','頼れる交通警察官'],[54,'B','一人前の交通警察官'],[38,'C','見習い警察官'],[-1,'D','まずは笛の練習から']].find(q=>tot>=q[0]);
  return{safe,flow,jam,ped,em,tot,rank:r[1],title:r[2],S}}
}
const PASS_T=172;
if(typeof module!='undefined')module.exports={Sim};
