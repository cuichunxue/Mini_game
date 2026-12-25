"use strict";
// ===== 状態 =====
const LVL={easy:{n:'やさしい',hp:56000,dmg:.55,cd:1.5,tele:1.25,sp:.84,ch:.2},norm:{n:'ふつう',hp:80000,dmg:1,cd:1,tele:1,sp:1,ch:.45},hard:{n:'極限',hp:98000,dmg:1.35,cd:.7,tele:.82,sp:1.12,ch:.62}};
const TL=300,rnd=Math.random,rs1=(a,b)=>a+rnd()*(b-a);
const inp={x:0,y:0,atk:false,atkP:0,jmpP:0,dodP:0,wirP:0,stopP:0,awkP:0,look:0,grd:false,grdP:0};
const opt={shake:true,snd:true,q:'auto'};
let G=null,RG,HG;
const rexS={ph:0,walk:0,bp:.04,crouch:0,neck:0,hy:0,hp:.1,jaw:0,tail:0,tailUp:0,t:0,footUp:0,dead:0};
const hx=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]),fwd=y=>[Math.sin(y),0,Math.cos(y)],yawOf=d=>Math.atan2(d[0],d[2]);
const angd=(a,b)=>{let d=mod(b-a+Math.PI,6.28318)-Math.PI;return d};
const ez=(r,dt)=>1-Math.exp(-r*dt);
function newGame(lv='norm',mode='title'){
  const seed=(rnd()*1e9)|0;makeCity(window.__SEED||seed);if(Rn.pr)Rn.newCity();
  G={mode,lv,L:LVL[lv],t:0,rt:0,slow:0,slowK:1,stop:0,flash:0,shake:0,ring:null,hitF:0,
    p:{p:[0,0,34],v:[0,0,0],yaw:Math.PI,hp:100,ground:true,jumps:2,wall:0,wn:null,inv:0,hurt:0,atkT:0,atkC:0,sl:0,slT:9,rush:null,anchor:null,hang:0,ph:0,dash:0,dashD:[0,0,0],wire:null,ride:0,gauge:0,gold:0,cdD:0,cdW:0,cdS:0,tr:[],pose:JSON.parse(JSON.stringify(POSE.idle)),hair:null,rib:null,lean:0,fin:0,dive:null,land:0,up:[0,1,0],guard:false,gT:9,gS:100,gM:0,gBrk:0,gRel:9,gHit:0},
    r:{p:[0,0,-30],yaw:0,hp:LVL[lv].hp,max:LVL[lv].hp,st:'idle',t:0,sp:0,atk:null,cd:2.2,stun:0,rage:0,phase:0,block:0,hug:0,hurt:0,last:'',vis:true,shk:0,car:null,post:0,chain:0},
    chunks:[],bodies:[],leans:[],topp:[],puffs:[],sparks:[],waves:[],zaps:[],craters:[],arcs:[],lad:null,nums:[],bolts:[],q:[],
    combo:0,comboT:0,maxC:0,hits:0,just:0,taken:0,reflect:0,ladN:0,lost:0,stunN:0,dmgDone:0,atkN:0,awk:0,
    cam:{yaw:0,p:[0,4,50],at:[0,8,0],man:0,fov:1.05,init:false},cine:null,msg:'',pal:{...PAL.dusk},palT:'dusk',next:0};
  for(const c of City.carSeeds)G.bodies.push({p:[c[0],0,c[1]],v:[0,0,0],q:quat([0,1,0],c[2]),w:[0,0,0],sd:c[3],big:c[4],r:1.0,sleep:true,car:true});
  resetRexPose();
}
function resetRexPose(){Object.assign(rexS,{ph:0,walk:0,bp:.04,crouch:0,neck:0,hy:0,hp:.1,jaw:0,tail:0,tailUp:0,footUp:0,dead:0})}
const city100=()=>Math.max(0,100*(1-3.2*G.lost/City.total));
// ===== 見た目の部品 =====
const puffAdd=(p,v,r,gr,a,l,fire=0)=>{if(G.puffs.length>330)G.puffs.shift();G.puffs.push({p:p.slice(),v,r,gr,a,l,t:0,fire,rot:rnd()})};
const spark=(p,v,l,c,w=.06,g=14)=>{if(G.sparks.length<520)G.sparks.push({p:p.slice(),v,l,t:0,c,w,g})};
const C_BL=[.35,1.5,2.4],C_GD=[2.6,1.5,.35],C_OR=[2.4,1.0,.25],C_GL=[.7,.95,1.2],C_RD=[2.6,.3,.1];
const hue=()=>G.p.gold>0?C_GD:C_BL;
function burst(p,n,sp,c,w,l=.5){for(let i=0;i<n;i++)spark(p,[rs1(-sp,sp),rs1(-.3*sp,sp),rs1(-sp,sp)],l*rs1(.5,1.2),c,w)}
function dust(p,n,r,sp){for(let i=0;i<n;i++){const a=rnd()*6.28;puffAdd([p[0]+Math.sin(a)*r*.4,p[1]+rnd()*r*.3,p[2]+Math.cos(a)*r*.4],[Math.sin(a)*sp*rs1(.4,1),rs1(.5,2.5),Math.cos(a)*sp*rs1(.4,1)],r*rs1(.6,1.1),r*.5,rs1(.45,.75),rs1(1.4,3))}}
const shake=k=>{G.shake=Math.max(G.shake,k)};
const crater=(x,z,r)=>{G.craters.push([x,z,r,rnd()]);if(G.craters.length>10)G.craters.shift()};
function slowmo(t,k){G.slow=t;G.slowK=k}
// ===== 破片 =====
function chunk(p,v,s,st,sd,o={}){if(G.chunks.length>210){const i=G.chunks.findIndex(c=>c.sleep&&!c.step);G.chunks.splice(i<0?0:i,1)}
  const c={p:p.slice(),v:v.slice(),s,st,sd,q:quat(norm([rnd()-.5,rnd()-.5,rnd()-.5]),o.still?0:rs1(0,.5)),w:[rs1(-2,2),rs1(-1,1),rs1(-2,2)],t:0,sleep:false,r:Math.min(s[0],s[1],s[2])*.45,...o};G.chunks.push(c);return c}
function killBld(b){if(!b.alive)return false;b.alive=false;Rn.setMain(b.idx,false);G.lost+=b.val;return true}
function crumble(b,dir,ladder){ // その場で崩れ、破片が舞い上がる
  if(!killBld(b))return;const lo=Rn.q=='low',nx=lo?2:b.hx>14?3:2,nz=lo?2:b.hz>14?3:2,ny=clamp(Math.ceil(b.h/8),2,6),st=b.demo?12:b.st;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)for(let k=0;k<ny;k++){const w=b.hx*2/nx,d=b.hz*2/nz,h=b.h/ny;if(rnd()<.2)continue;
    const x=b.x-b.hx+w*(i+.5),z=b.z-b.hz+d*(j+.5),y=h*(k+.5),o=norm([x-b.x+dir[0]*9,0,z-b.z+dir[2]*9]),up=k/ny;
    chunk([x,y,z],[o[0]*rs1(2,13)+dir[0]*8*(1-up),rs1(0,11)*(1-up*.6),o[2]*rs1(2,13)+dir[2]*8*(1-up)],[w*rs1(.45,.95),h*rs1(.45,.9),d*rs1(.45,.95)],rnd()<.25?5:st,b.seed)}
  for(let k=0;k<5;k++)chunk([b.x+rs1(-.7,.7)*b.hx,.8,b.z+rs1(-.7,.7)*b.hz],[0,0,0],[rs1(4,9),rs1(1.4,3.2),rs1(4,9)],5,rnd(),{sleep:true});
  for(let k=0;k<(lo?10:26);k++){const a=rnd()*6.28,r=Math.max(b.hx,b.hz);puffAdd([b.x+Math.sin(a)*r*.8,rs1(0,b.h*.8),b.z+Math.cos(a)*r*.8],[Math.sin(a)*rs1(2,10)+dir[0]*4,rs1(-1,3),Math.cos(a)*rs1(2,10)+dir[2]*4],rs1(5,10),rs1(2,4),rs1(.5,.85),rs1(2,4.6))}
  const mid=[b.x,b.h*.5,b.z];for(let i=0;i<46;i++)spark([b.x+rs1(-1,1)*b.hx,rs1(2,b.h),b.z+rs1(-1,1)*b.hz],[rs1(-12,12)+dir[0]*8,rs1(-2,14),rs1(-12,12)+dir[2]*8],rs1(.6,1.6),i%3?C_GL:C_OR,.07);
  shake(1.1);Snd.collapse(clamp(1-hx(G.p.p,mid)/220,.25,1));
  for(const l of G.leans)if(!l.dead&&l.on==b)l.dead=1;
  if(ladder)makeLadder(b);
}
function topple(b,dir){ // 倒れたビルは坂道・橋になる
  const ax=Math.abs(dir[0])>Math.abs(dir[2])?[Math.sign(dir[0]),0,0]:[0,0,Math.sign(dir[2])],ez_=ax[0]?b.hx:b.hz,lat=ax[0]?b.hz:b.hx,piv=[b.x+ax[0]*ez_,0,b.z+ax[2]*ez_];
  let D=999,on=null;for(const o of City.bld){if(o==b||!o.alive)continue;const dx=(o.x-piv[0])*ax[0]+(o.z-piv[2])*ax[2],l=Math.abs(ax[0]?o.z-b.z:o.x-b.x),h=ax[0]?o.hx:o.hz,w=ax[0]?o.hz:o.hx;if(dx>0&&l<lat+w-1){const d=dx-h;if(d<D){D=d;on=o}}}
  if(D<13||b.h<26||b.demo&&!on)return false;const L=b.h;let th=Math.PI/2-.035;if(on){if(L>=Math.hypot(D,on.h))th=Math.atan2(D,on.h);else if(L>D)th=Math.asin(clamp(D/L,0,1));else on=null}
  if(!killBld(b))return false;const parts=b.idx.map(i=>{const o=i*12,s=City.main0;return[s[o]-piv[0],s[o+1],s[o+2]-piv[2],s[o+3],s[o+4],s[o+5],s[o+6],s[o+7]]}).filter(q=>q[3]!=11);
  G.leans.push({b,ax,piv,T:ez_*2,W:lat,L,th,a:.02,w:.10,parts,on,done:false,rx:[ax[2],0,-ax[0]]});Snd.collapse(.8);dust([b.x,0,b.z],12,8,7);return true}
const leanTop=(l,x,z)=>{const dx=x-l.piv[0],dz=z-l.piv[2],d=dx*l.ax[0]+dz*l.ax[2],s=Math.abs(l.ax[0]?dz:dx);if(s>l.W)return -1;const c=Math.cos(l.a),n=Math.sin(l.a),y=(d+l.T*c)/Math.max(n,.05);if(y<0||y>l.L)return -1;return l.T*n+y*c};
function breakLean(l){if(l.dead)return;l.dead=2;const n=Math.ceil(l.L/9);for(let i=0;i<n;i++)for(let j=0;j<2;j++){const y=(i+.5)/n*l.L,d=y*Math.sin(l.a)-l.T*.5*Math.cos(l.a),h=y*Math.cos(l.a)+l.T*.5*Math.sin(l.a),s=(j-.5)*l.W;chunk([l.piv[0]+l.ax[0]*d+(l.ax[0]?0:s),h,l.piv[2]+l.ax[2]*d+(l.ax[0]?s:0)],[rs1(-6,6),rs1(-2,8),rs1(-6,6)],[l.W*.7,rs1(4,8),l.T*.5],l.b.demo?12:l.b.st,l.b.seed)}
  dust(add(l.piv,mul(l.ax,l.L*.4)),16,9,9);shake(.8);Snd.collapse(.7)}
// ===== 瓦礫かけ上がり =====
function makeLadder(b){
  const p=G.p.p,r=G.r,d=hx(p,r.p);if(d>105||G.stop>0)return;const top=add(rexS.headW||r.p,[0,15,0]),n=6,steps=[],s=norm(cross([0,1,0],norm(sub([top[0],0,top[2]],[p[0],0,p[2]]))));
  for(let k=0;k<n;k++){const t=(k+1)/n,tp=lerp3([p[0],p[1]+2,p[2]],top,t);tp[1]=mix(p[1]+3.5,top[1],Math.pow(t,.85));const o=(k&1?1:-1)*mix(5,3,t);tp[0]+=s[0]*o;tp[2]+=s[2]*o;for(const q of City.bld)if(q.alive&&Math.abs(tp[0]-q.x)<q.hx+3&&Math.abs(tp[2]-q.z)<q.hz+3&&tp[1]<q.h+3)tp[1]=q.h+3+k;
    const c=chunk([mix(b.x,tp[0],.25),mix(b.h*.7,tp[1],.3),mix(b.z,tp[2],.25)],[0,0,0],[rs1(3.4,4.6),rs1(1.1,1.7),rs1(3.4,4.6)],5,rnd(),{step:tp,t:0,still:1});steps.push(c)}
  G.lad={steps,i:0,t:6.2,n:0,on:false};msg('瓦礫をかけ上がれ！','ジャンプを連打',2.2);slowmo(1.6,.42)}
function ladderJump(){const L=G.lad,P=G.p;if(!L||L.i>=L.steps.length)return false;const c=L.steps[L.i];L.i++;L.n++;L.on=true;L.t=Math.max(L.t,2.8);const to=add(c.p,[0,c.s[1]*.5+.1,0]);
  P.dive=null;P.anchor=null;P.rush={a:P.p.slice(),b:to,t:0,d:.17,k:'step',c};P.inv=Math.max(P.inv,.45);P.gauge=Math.min(100,P.gauge+5);P.jumps=2;P.yaw=yawOf(sub(G.r.p,P.p));Snd.step(L.i);G.ladN++;bump();if(L.i>=L.steps.length)msg('今だ！ 天墜斬','斬撃で急降下',1.6);return true}
function startDive(){const P=G.p,L=G.lad;P.rush=null;P.dive={n:L?L.n:0,t:0};P.inv=1.2;P.v=[0,0,0];slowmo(.35,.5);Snd.whoosh(1.3);if(L){for(const c of L.steps){c.step=null;c.t=0}G.lad=null}msg('天墜斬','',1.1)}
// ===== 与ダメージ =====
function bump(){G.combo++;G.comboT=2.6;G.maxC=Math.max(G.maxC,G.combo)}
function hitRex(d,p,o={}){const r=G.r;if(r.hp<=0||G.mode!='play')return;let k=(r.stun>0?(o.raw?1.5:1.9):o.raw?1:.85)*(G.p.gold>0?(r.stun>0?1.7:3):1)*rs1(.92,1.08);d=Math.round(d*k);
  if(G.stop>0){G.bank=(G.bank||0)+d*1.15;G.bankP=p.slice();G.bankN=(G.bankN||0)+1}else{r.hp-=d;G.dmgDone+=d;r.hurt=o.big||o.hv?1.7:1;num(p,d,o.big,o.hv);if(r.stun<=0&&!o.raw&&r.hp>0){r.post+=d;if(r.post>=r.max*.13&&r.st!='smash'){r.post=0;stunRex(1.9);Snd.growl(1.4);shake(1);msg('恐竜がひるんだ！','たたみかけろ',1.2)}}}
  G.hits++;bump();if(!o.noG&&G.p.gold<=0)G.p.gauge=Math.min(100,G.p.gauge+(o.big?5:.34));
  burst(p,o.big?26:7,o.big?22:11,hue(),o.big?.14:.07,o.big?.8:.35);if(o.big){for(let i=0;i<6;i++)spark(p,[rs1(-9,9),rs1(0,12),rs1(-9,9)],.8,C_RD,.12);G.ring={p:p.slice(),t:0};shake(.7)}
  if(r.hp<=0&&G.stop<=0)finish()}
function num(p,d,big,hv){G.nums.push({p:add(p,[rs1(-1.4,1.4),rs1(0,2),rs1(-1.4,1.4)]),d,big,hv,t:0});if(G.nums.length>16)G.nums.shift()}
function stunRex(t){const r=G.r;r.st='stun';r.stun=Math.max(r.stun,t);r.t=0;r.atk=null;G.stunN++;r.sp=0;r.chain=0;r.post=0;G.warn=null;if(r.car){r.car.held=false;r.car=null}}
function arcFx(p,big){const d=norm(sub(p,CAMP)),s=norm(cross(d,[0,1,0])),u=cross(s,d),a=rnd()*6.28,v=add(mul(s,Math.cos(a)),u,Math.sin(a)),L=big?13:rs1(4,7);G.arcs.push({a:add(p,v,-L),b:add(p,v,L),w:big?.55:.2,t:0,l:big?.3:.16,c:hue()})}
// ===== 被ダメージ =====
function guardHit(d,dir,pow){const P=G.p,r=G.r,n=norm([dir[0],0,dir[2]]),A=r.atk,c=add(P.p,[0,1.3,0]);P.gHit=.3;P.rush=P.wire=P.anchor=null;
  if(P.gT<.26&&!P.gLate){ // ジャストガード：恐竜の体勢を崩す
    G.just++;G.jg=(G.jg||0)+1;P.inv=.9;P.gS=Math.min(100,P.gS+35);P.gauge=Math.min(100,P.gauge+20);bump();G.flash=.3;G.ring={p:c.slice(),t:0};burst(c,40,24,C_GD,.13,.7);shake(1);slowmo(.7,.2);Snd.just();Snd.metal(1);
    if(A&&hx(P.p,r.p)<48&&['bite','tail','charge','leap','shake','stomp'].includes(A.k)){hitRex(900,rexW(rexS.head),{big:true,raw:1,noG:1});if(r.hp>0){stunRex(2.3);r.p[1]=Math.max(0,r.p[1])}msg('ジャストガード！','体勢を崩した　斬れ！',1.3)}else msg('ジャストガード！','',1);return true}
  P.gS-=d*1.25;P.v=[n[0]*pow*.75,0,n[2]*pow*.75];P.gPush=.3;P.inv=.45;burst(c,18,14,hue(),.09);shake(.7);Snd.metal(.8);Snd.hit(.6);
  if(P.gS<=0){P.gS=0;P.gBrk=2.6;P.guard=false;msg('ガードが割れた！','',1.1);Snd.glass();return false}
  const cd=Math.max(1,Math.round(d*G.L.dmg*.12));P.hp=Math.max(1,P.hp-cd);G.taken+=cd;P.gauge=Math.min(100,P.gauge+5);return true}
function hurt(d,dir,pow){const P=G.p;if(P.inv>0||G.mode!='play'||P.hurt>0||G.stop>0)return false;if(P.guard){if(guardHit(d,dir,pow))return true;P.inv=0;d*=.6}d=Math.round(d*G.L.dmg*(G.r.rage?1.15:1)*(P.gold>0?.4:1));P.hp-=d;G.taken+=d;P.rush=P.anchor=P.dive=P.wire=null;P.ride=0;P.wall=0;P.ground=false;
  const n=norm([dir[0],0,dir[2]]);P.v=[n[0]*pow,pow*.42+5,n[2]*pow];P.hurt=.75;P.inv=1.5;G.combo=0;G.hitF=1;shake(1);G.flash=.25;Snd.hurt();burst(add(P.p,[0,1.2,0]),18,14,C_OR,.09);if(G.lad){for(const c of G.lad.steps){c.step=null}G.lad=null}
  P.gauge=Math.min(100,P.gauge+d*.55);if(P.hp<=0){P.hp=0;lose('戦士、力尽きる')}return true}
// ===== プレイヤー =====
function floorAt(p,r=.4){let y=0,k=null;for(const b of City.bld)if(b.alive&&Math.abs(p[0]-b.x)<b.hx+r&&Math.abs(p[2]-b.z)<b.hz+r&&p[1]>b.h-1.2&&b.h>y){y=b.h;k=b}
  for(const l of G.leans)if(l.done&&!l.dead){const h=leanTop(l,p[0],p[2]);if(h>y&&p[1]>h-2.6){y=h;k=l}}
  for(const c of G.chunks)if(c.sleep){const h=c.p[1]+c.s[1]*.5;if(h>y&&h<5&&p[1]>h-1.4&&Math.abs(p[0]-c.p[0])<c.s[0]*.45&&Math.abs(p[2]-c.p[2])<c.s[2]*.45){y=h;k=c}}return[y,k]}
function wallAt(p,r=.55){for(const b of City.bld)if(b.alive&&p[1]<b.h-.6){const dx=p[0]-b.x,dz=p[2]-b.z,ox=b.hx+r-Math.abs(dx),oz=b.hz+r-Math.abs(dz);if(ox>0&&oz>0)return ox<oz?{b,n:[Math.sign(dx)||1,0,0],o:ox}:{b,n:[0,0,Math.sign(dz)||1],o:oz}}return null}
function nearSph(p,head){let best=null,bd=1e9;for(const s of rexS.sph){const w=rexW(s.p),d=len(sub(w,p))-s.r*(head&&s.n=='頭'?2.2:1);if(d<bd){bd=d;best={s,w,d}}}return best}
const rexW=q=>{const r=G.r,c=Math.cos(r.yaw),s=Math.sin(r.yaw);return[r.p[0]+q[0]*c+q[2]*s,r.p[1]+q[1],r.p[2]-q[0]*s+q[2]*c]};
const rexL=w=>{const r=G.r,c=Math.cos(r.yaw),s=Math.sin(r.yaw),x=w[0]-r.p[0],z=w[2]-r.p[2];return[x*c-z*s,w[1]-r.p[1],x*s+z*c]};
function dodge(){const P=G.p,r=G.r;if(P.cdD>0||P.hurt>.35)return;P.cdD=.62;
  let danger=false;const A=r.atk,d=hx(P.p,r.p);
  if(A&&G.stop<=0){if(A.k=='charge'){const l=rexL(P.p);if(A.ph==1&&l[2]>0&&l[2]<26&&Math.abs(l[0])<11||A.ph==0&&A.tt-r.t<.3)danger=true}
    else if(A.ph==0&&A.tt-r.t<.42&&d<48&&A.k!='car'&&A.k!='leap')danger=true;else if(A.k=='leap'){if(A.ph==1&&ATK.leap.a-r.t<.34&&hx(P.p,A.to)<17)danger=true}else if(A.ph==1&&r.t<.14&&d<40&&A.k!='car')danger=true}
  for(const b of G.bodies)if(b.fly&&len(sub(b.p,P.p))<20)danger=true;
  for(const w of G.waves)if(Math.abs(hx(w.p,P.p)-w.r)<9&&hx(w.p,P.p)>w.r-1)danger=true;
  for(const z of G.zaps)if(z.t<.38&&z.t>-.05&&hx(z.p,P.p)<z.r+2)danger=true;
  P.anchor=P.rush=P.wire=null;P.wall=0;P.ride=0;ghost();
  if(danger){ // 見切り：背後へ瞬間移動
    G.just++;P.inv=1.5;P.gauge=Math.min(100,P.gauge+17);P.hp=Math.min(100,P.hp+2);P.cdD=.15;const b=add(r.p,fwd(r.yaw),-13);const s=rnd()<.5?1:-1,side=[Math.cos(r.yaw)*s*7,0,-Math.sin(r.yaw)*s*7];let to=add(b,side);to[1]=9;const w=wallAt(to,1);if(w)to=add(r.p,[side[0]*1.4,9,side[2]*1.4]);clampPos(to);
    P.p=to;P.v=[0,3,0];P.ground=false;P.jumps=2;P.hang=.5;P.yaw=yawOf(sub(r.p,P.p));slowmo(1.0,.28);msg('見切り！','今のうちに斬れ',1.1);Snd.just();G.ring={p:to.slice(),t:0};ghost();G.cam.snap=.5;bump()}
  else{const d3=moveDir(),v=len(d3)>.2?norm(d3):mul(fwd(P.yaw),-1);P.dash=.2;P.dashD=v;P.inv=Math.max(P.inv,.34);Snd.whoosh(.8)}}
function ghost(){const p=G.p.p;for(let i=0;i<16;i++){const a=[p[0]+rs1(-.6,.6),p[1]+rs1(0,2.2),p[2]+rs1(-.6,.6)];spark(a,[rs1(-2,2),rs1(-1,4),rs1(-2,2)],.4,hue(),.07,0)}}
function moveDir(){const c=G.cam.yaw,f=[Math.sin(c),0,Math.cos(c)],r=[-f[2],0,f[0]];return[f[0]*inp.y+r[0]*inp.x,0,f[2]*inp.y+r[2]*inp.x]}
const clampPos=p=>{p[0]=clamp(p[0],-BOUND,BOUND);p[2]=clamp(p[2],-BOUND,BOUND)};
function wire(){const P=G.p,r=G.r;if(P.cdW>0||P.hurt>0)return;const d=len(sub(rexW(rexS.head),P.p));if(d<95){P.cdW=4;P.anchor=P.rush=P.dive=null;P.wall=0;const back=d<14;P.wire={a:P.p.slice(),t:0,d:clamp(d/85,.22,.8),to:()=>rexW([0,rexS.sph[3].p[1]+4.4,rexS.sph[3].p[2]+2]),ride:true};P.inv=P.wire.d+.25;Snd.wire();msg('恐竜サーフィン','背中で斬りまくれ',1.2)}
  else{const m=moveDir(),f=len(m)>.2?norm(m):fwd(yawOf(sub(r.p,P.p)));let best=null,bs=1e9;for(const b of City.bld)if(b.alive&&b.h>P.p[1]+4){const v=[b.x-P.p[0],0,b.z-P.p[2]],l=len(v);if(l<110&&dot(norm(v),f)>.5&&l<bs){bs=l;best=b}}if(!best)return;P.cdW=1.6;P.rush=null;const e=[best.x-f[0]*best.hx*.8,best.h+1,best.z-f[2]*best.hz*.8];P.wire={a:P.p.slice(),t:0,d:clamp(len(sub(e,P.p))/80,.25,.9),to:()=>e};P.inv=.5;Snd.wire()}}
function timeStop(){const P=G.p;if(P.cdS>0||P.hurt>0)return;P.cdS=22;G.stop=3;G.bank=0;G.bankN=0;Snd.stop();G.ring={p:add(P.p,[0,1.3,0]),t:0};msg('時間停止','3秒',1)}
function awaken(){const P=G.p;if(P.gauge<100||P.gold>0)return;P.gauge=0;P.hurt=0;P.rush=P.anchor=P.wire=P.dive=null;G.awk++;P.gold=11;P.goldOn=false;P.inv=2.4;P.hp=Math.min(100,P.hp+30);P.v=[0,0,0];P.ground=false;const o=norm([P.p[0]-G.r.p[0]+.01,0,P.p[2]-G.r.p[2]]);let q=add(G.r.p,o,24);clampPos(q);q[1]=17;for(const b of City.bld)if(b.alive&&Math.abs(q[0]-b.x)<b.hx+8&&Math.abs(q[2]-b.z)<b.hz+8)q[1]=Math.max(q[1],b.h+3);P.p=q;P.yaw=yawOf(sub(G.r.p,q));P.hang=.8;startCine('awk',1.9)}
function swing(){const P=G.p,r=G.r;
  // 投げられた車を打ち返す
  for(const b of G.bodies)if(b.fly&&!b.ref&&len(sub(b.p,P.p))<15){b.ref=true;b.fly=1;const h=rexW(rexS.head),v=sub(h,b.p),T=.42;b.v=[v[0]/T,v[1]/T+4.5*T,v[2]/T];b.ht=T;b.w=[9,4,7];G.reflect++;slowmo(.5,.3);Snd.hit(1);arcFx(b.p,true);msg('打ち返し！','',1);bump();P.gauge=Math.min(100,P.gauge+10);P.slT=0;P.sl=(P.sl+1)%4;P.atkT=.25;return}
  if(P.dive)return;if(G.lad&&G.lad.on&&G.lad.n>=2||(!P.ground&&P.p[1]>rexW(rexS.head)[1]+6&&hx(P.p,r.p)<24&&!P.ride)){startDive();return}
  const gold=P.gold>0,q=nearSph(P.p,r.stun>0);P.sl=(P.sl+1)%4;P.slT=0;P.atkC++;P.atkT=gold?.15:.125;
  const far=gold?70:46;if(q.d>far){Snd.slash(.5);P.v=add(P.v,mul(fwd(P.yaw),6));return}
  P.wall=0;
  if(q.d>(gold?7:2.6)){const dir=norm(sub(P.p,q.w)),to=add(q.w,dir,q.s.r+(gold?5:1.5));to[1]=Math.max(to[1],0);P.rush={a:P.p.slice(),b:to,t:0,d:clamp(q.d/(gold?130:95),.05,.42),k:'atk',s:q.s};P.yaw=yawOf(sub(q.w,P.p));P.atkT=P.rush.d+.02;if(q.d>9)Snd.whoosh(1);return}
  strike(q)}
function strike(q){const P=G.p,gold=P.gold>0;const hp=add(q.w,norm(sub(P.p,q.w)),q.s.r*.92);if(!P.ride)P.anchor={s:q.s,o:sub(rexL(P.p),q.s.p),t:.34};P.yaw=yawOf(sub(q.w,P.p));P.cn=(P.cn||0)+1;const fin=P.cn>=20;
  if(fin){P.cn=0;hitRex(170*q.s.k,hp,{big:true});arcFx(hp,true);arcFx(hp,true);slowmo(.22,.25);Snd.hit(1.4);P.atkT=.42;msg('20連撃！','',.8);if(G.r.stun<=0&&!P.ride&&G.stop<=0&&G.r.st=='chase'){ // 斬り払われた恐竜が跳びのき、突進か飛びかかりで返す
      G.r.st='back';G.r.t=0;G.r.hug=0;G.r.want=rnd()<.6?'charge':'leap';P.anchor=null;P.hang=.3}
    else if(!P.ride&&!P.ground){P.anchor=null;P.v=add(mul(norm(sub(P.p,q.w)),6),[0,7,0]);P.hang=.3}}
  else if(P.cn%4==0){hitRex(105*q.s.k,hp,{hv:1});arcFx(hp,true);arcFx(hp,gold);burst(hp,16,20,hue(),.12,.6);for(let i=0;i<4;i++)spark(hp,[rs1(-9,9),rs1(0,12),rs1(-9,9)],.8,C_RD,.12);if(G.slow<=0)slowmo(.07,.12);shake(.45);Snd.slash(1.3);Snd.hit(1);P.atkT+=.05}
  else{hitRex(38*q.s.k,hp);arcFx(hp,gold);Snd.slash(1);Snd.hit(gold?.8:.5);shake(gold?.25:.14)}G.cntN=(G.cntN||0)+1}
function player(dt){const P=G.p,r=G.r;P.slT+=dt;P.inv-=dt;P.cdD-=dt;P.cdW-=dt;P.cdS-=dt;P.atkT-=dt;P.hang-=dt;P.land-=dt;if(P.gold>0&&!G.cine){P.gold-=dt;P.goldOn=true;if(P.gold<=0){msg('覚醒終了','',.8)}}
  if(P.hurt>0){P.hurt-=dt;if(inp.dodP&&P.hurt<.5){P.hurt=0;P.v=mul(P.v,.2);P.inv=.8;inp.dodP=0;msg('受け身','',.6)}}
  const free=P.hurt<=0;
  // ガード：押している間だけ構える。押した直後はジャストガードの受付
  P.gBrk-=dt;P.gM-=dt;P.gHit-=dt;P.gPush=(P.gPush||0)-dt;if(inp.grdP)P.gM=.28;
  const wg=free&&(inp.grd||P.gM>0)&&P.gBrk<=0&&!P.wire&&!P.dive&&P.dash<=0&&!(P.rush&&P.rush.k=='step')&&P.gold<=0;
  if(wg){if(!P.guard){P.guard=true;P.gT=0;P.gLate=P.gRel<.45;P.rush=P.anchor=null;P.ride=0;P.wall=0;Snd.whoosh(1.5)}else P.gT+=dt;P.yaw+=angd(P.yaw,yawOf(sub(r.p,P.p)))*ez(20,dt)}else{if(P.guard){P.guard=false;P.gRel=0}P.gRel+=dt;P.gS=Math.min(100,P.gS+dt*24)}
  if(free){if(inp.awkP&&P.gauge>=100&&P.gold<=0){awaken()}if(inp.stopP)timeStop();if(inp.dodP)dodge();if(inp.wirP)wire()}
  if(inp.atkP)P.buf=.2;P.buf-=dt;
  if(free&&!P.guard&&(P.buf>0||inp.atk)&&P.atkT<=0&&!P.wire&&!(P.rush&&P.rush.k!='step')&&!P.dive&&P.dash<=0){P.buf=0;if(!(P.rush))swing()}
  if(!inp.atk&&P.slT>.7)P.cn=0;
  const lad=G.lad;if(lad){lad.t-=dt;if(lad.t<0){for(const c of lad.steps)c.step=null;G.lad=null}}
  if(inp.jmpP&&free){if(P.wire){}else if(G.lad&&G.lad.i<G.lad.steps.length){if(!P.rush)ladderJump()}
    else if(P.wall>0){const d=norm(sub(r.p,P.p));P.v=[P.wn[0]*8+d[0]*16,13,P.wn[2]*8+d[2]*16];P.wall=0;P.wcd=.4;P.jumps=1;Snd.jump()}
    else if(P.jumps>0||P.ride||P.anchor){ // 近くに飛んでいる瓦礫があれば踏む
      let st=null,bd=11;if(!P.ground)for(const c of G.chunks)if(!c.sleep&&!c.used&&c.s[0]>1.6){const d=len(sub(c.p,P.p));if(d<bd&&c.p[1]>P.p[1]-3){bd=d;st=c}}
      if(st){st.used=1;P.rush={a:P.p.slice(),b:add(st.p,[0,st.s[1]*.5,0]),t:0,d:.12,k:'hop'};P.jumps=2;G.ladN++;bump();P.gauge=Math.min(100,P.gauge+4);Snd.step(3)}
      else{P.v[1]=P.jumps==2||P.ground?17.5:15.5;P.jumps--;P.ground=false;P.anchor=null;P.ride=0;Snd.jump();dust(P.p,2,1,2)}}}
  // 移動
  const m=moveDir(),ml=Math.min(1,len(m));
  if(P.wire){const w=P.wire;w.t+=dt;const k=Math.min(1,w.t/w.d),to=w.to();P.p=lerp3(w.a,to,k*k*(3-2*k));P.p[1]+=Math.sin(k*3.14)*3;P.yaw=yawOf(sub(to,w.a));w.e=to;if(k>=1){P.wire=null;P.jumps=2;P.v=[0,4,0];if(w.ride){P.ride=3.4;P.v=[0,0,0]}}return}
  if(P.rush){const q=P.rush;q.t+=dt;let b=q.b;if(q.k=='atk'){const w=rexW(q.s.p),cd=G.cam.V?mul(G.cam.V.f,-1):[0,0,0],d=norm(add(add(norm(sub(q.a,w)),[cd[0],0,cd[2]],1.1),[0,.25,0]));b=add(w,d,q.s.r+(P.gold>0?5:1.5));b[1]=Math.max(b[1],0)}else if(q.k=='step'&&q.c)b=add(q.c.p,[0,q.c.s[1]*.5+.1,0]);
    const k=Math.min(1,q.t/q.d);P.p=lerp3(q.a,b,k);P.ground=false;if(k>=1){P.rush=null;P.v=[0,0,0];if(q.k=='atk'){const n=nearSph(P.p,G.r.stun>0);P.atkT=.11;strike(n)}else if(q.k=='hop')P.v=[0,17,0];else{P.hang=.55;P.v=[0,1.5,0];if(q.c){burst(P.p,8,7,C_GD,.08);q.c.v[1]-=3}}}return}
  if(P.dive){const h=rexW(rexS.head),q=P.dive;q.t+=dt;if(q.t<.16){P.v=[0,2,0];return}const d=sub(h,P.p),l=len(d),s=105*dt;P.yaw=yawOf(d);if(l<4+s){P.p=add(h,mul(norm(d),-3.4));const n=q.n;P.dive=null;const dm=900+n*330;hitRex(dm,h,{big:true,raw:1});for(let i=0;i<4;i++)arcFx(h,true);crater(h[0],h[2],14);dust([h[0],1,h[2]],12,6,12);G.flash=.16;slowmo(.6,.18);Snd.boom();shake(1.6);
      if(n>=3||r.st!='stun')stunRex(n>=3?3.2:1.6);P.v=add(mul(norm([P.p[0]-r.p[0],0,P.p[2]-r.p[2]]),10),[0,13,0]);P.jumps=2;P.inv=.8;P.cn=0}else P.p=add(P.p,norm(d),s);return}
  if(P.ride>0){P.ride-=dt;const t=rexW([0,rexS.sph[3].p[1]+3.35,rexS.sph[3].p[2]+2.2]);P.p=t;P.v=[0,0,0];P.ground=false;P.jumps=2;P.inv=Math.max(P.inv,.1);if(P.ride<=0){P.v=[rs1(-6,6),15,rs1(-6,6)]}return}
  if(P.anchor){const a=P.anchor;a.t-=dt;const w=rexW(add(a.s.p,a.o));w[1]=Math.max(w[1],0);if(a.t<=0||P.dash>0){P.anchor=null;P.v=[0,1,0];P.ground=P.p[1]<=.05}else{P.p=lerp3(P.p,w,ez(22,dt));P.v=[0,0,0];P.jumps=2;return}}
  if(P.dash>0){P.dash-=dt;P.v=[P.dashD[0]*52,Math.max(0,P.v[1]*.2),P.dashD[2]*52];if(P.dash<=0)P.v=mul(P.dashD,15)}
  else if(P.wall>0){ // 壁面走行
    P.wall-=dt;const into=-dot(m,P.wn),s=[P.wn[2],0,-P.wn[0]],lat=dot(m,s);P.v=[-P.wn[0]*3+s[0]*lat*13,P.wall>.2?21:6,-P.wn[2]*3+s[2]*lat*13];P.ph+=dt*17;P.jumps=1;
    if(P.p[1]>P.wb.h-.4||!P.wb.alive){P.wall=0;P.v=[-P.wn[0]*8,P.wb.alive?9:5,-P.wn[2]*8];P.jumps=2}else if(into<-.4||P.wall<=0){P.wall=0;P.v=[P.wn[0]*6,3,P.wn[2]*6];P.wcd=.5}}
  else if(P.rep>0)P.rep-=dt;
  else if(free){const S=P.guard?(P.gPush>0?0:5.5):P.gold>0?24:17.5,ac=P.guard&&P.gPush>0?4:P.ground?14:5;P.v[0]+=(m[0]*S-P.v[0])*ez(ac,dt);P.v[2]+=(m[2]*S-P.v[2])*ez(ac,dt);if(ml>.15&&P.slT>.25&&!P.guard)P.yaw+=angd(P.yaw,yawOf(m))*ez(14,dt)}
  P.wcd=(P.wcd||0)-dt;if(P.wall<=0&&P.dash<=0)P.v[1]-=(P.hang>0?5:38)*dt;
  const oy=P.p[1];P.p=add(P.p,P.v,dt);clampPos(P.p);
  const w=wallAt(P.p);if(w){P.p=add(P.p,w.n,w.o);if(P.hurt>0&&Math.hypot(P.v[0],P.v[2])>16){dust(P.p,5,2,4);shake(.6);Snd.hit(.8);P.v=[w.n[0]*3,2,w.n[2]*3]}
    else if(P.wall<=0&&P.wcd<=0&&free&&-dot(m,w.n)>.45&&P.p[1]<w.b.h-2){P.wall=3.2;P.wn=w.n;P.wb=w.b;P.ground=false;P.anchor=null;P.wn=w.n;Snd.jump()}}
  if(P.wall<=0){const[y,k]=floorAt([P.p[0],Math.max(P.p[1],Math.min(oy,P.p[1]+1)),P.p[2]]);if(P.p[1]<=y+(P.ground&&P.v[1]<=0?.6:0)){if(!P.ground&&P.v[1]<-16){dust(P.p,3,1.4,3);Snd.land()}P.p[1]=y;P.v[1]=0;P.ground=true;P.jumps=2;P.on=k;if(P.hurt>0)P.v=mul(P.v,.94)}else P.ground=false}
  // 恐竜の体に押し出される
  if(free&&P.p[1]<9){const l=rexL(P.p);for(const x of[-2.9,2.9]){const dx=l[0]-x,dz=l[2]-1,d=Math.hypot(dx,dz);if(d<2.4&&d>.01){const n=[dx/d*(2.4-d),0,dz/d*(2.4-d)],c=Math.cos(r.yaw),s=Math.sin(r.yaw);P.p[0]+=n[0]*c+n[2]*s;P.p[2]+=-n[0]*s+n[2]*c}}}
  if(P.ground)P.ph+=dt*Math.hypot(P.v[0],P.v[2])*.72}
// ===== 恐竜 =====
const ATK={leap:{t:.72,a:.8,r:.7,d:32,n:'飛びかかり'},bite:{t:.7,a:.3,r:.6,d:29,n:'巨大噛みつき'},tail:{t:.75,a:.5,r:.65,d:25,n:'尻尾旋風'},stomp:{t:.8,a:.1,r:.65,d:21,n:'地震踏みつけ'},charge:{t:1.0,a:2.7,r:.6,d:36,n:'突進'},car:{t:1.35,a:.1,r:.7,d:18,n:'自動車投げ'},roar:{t:.8,a:1.1,r:.4,d:6,n:'超音波咆哮'},shake:{t:.55,a:.5,r:.5,d:18,n:'振り落とし'},ram:{t:1.0,a:.22,r:.8,d:24,n:'ビル破壊'},bolt:{t:.9,a:1.2,r:.5,d:18,n:'雷轟'}};
function setAtk(k,o={}){const r=G.r;r.st='atk';r.t=0;r.last=k;G.atkN++;const sp=(r.rage?.85:1)*G.L.tele*(r.chain>0?.8:1);r.atk={k,ph:0,tt:ATK[k].t*sp,hit:false,n:0,...o};
  if(k!='roar')Snd.growl(k=='charge'?1.2:.8);if(k=='charge'||k=='bite'||k=='leap')r.atk.yaw=yawOf(sub(G.p.p,r.p));if(k=='car'){let b=null,bd=1e9;for(const c of G.bodies)if(!c.fly){const d=hx(c.p,r.p);if(d<bd&&d<60){bd=d;b=c}}if(!b){b={p:add(r.p,fwd(r.yaw),14),v:[0,0,0],q:[0,0,0,1],w:[0,0,0],sd:rnd(),r:1,car:true};G.bodies.push(b)}b.held=true;b.sleep=false;r.car=b}
  warn(k)}
function leapOk(){ // 着地点が空いていて、間のビルが低ければ跳び越える
  const a=G.r.p,b=G.p.p;let h=0;if(rexBlock(b,3.2))return false;for(let i=1;i<=9;i++){const q=rexBlock(lerp3(a,b,i/10),4);if(q){if(q.b.h>30)return false;h=Math.max(h,q.b.h)}}G.r.lh=Math.max(15,h?h*1.25+6:0);return true}
function choose(){const P=G.p,r=G.r,d=hx(P.p,r.p),lp=d>20&&d<78&&P.p[1]<12&&leapOk(),l=rexL(P.p),fr=l[2]>0&&Math.abs(l[0])<l[2]*1.1+5,hi=P.p[1]>6.5,c=[];const on=P.on&&P.ground&&P.p[1]>8&&P.on.alive?P.on:P.wall>0?P.wb:null;
  if(r.want&&d>20){const w=r.want=='leap'&&!lp?'charge':r.want;r.want=null;return setAtk(w),true}r.want=null;
  if(on&&hx(r.p,[on.x,0,on.z])<38)return setAtk('ram',{b:on});
  if(d<17){if(hi&&!P.ground)c.push('shake','bite','stomp');if(fr)c.push('bite','bite','stomp');else c.push('tail','tail','stomp')}
  else if(d<34){c.push('charge','stomp');if(fr)c.push('bite','bite');if(lp)c.push('leap','leap');if(d<25)c.push('tail')}
  else if(d<150){c.push('charge','charge');if(lp)c.push('leap','leap','leap');if(G.t>12)c.push('car')}else return false;
  if(r.rage)c.push('bolt');const f=c.filter(k=>k!=r.last||k=='shake'),k=f.length?f[rnd()*f.length|0]:c[0];setAtk(k);return true}
function rexBlock(p,R){for(const b of City.bld)if(b.alive){const dx=clamp(p[0]-b.x,-b.hx,b.hx),dz=clamp(p[2]-b.z,-b.hz,b.hz),ex=p[0]-b.x-dx,ez=p[2]-b.z-dz,d=Math.hypot(ex,ez);if(d<R)return{b,n:d>.01?[ex/d,0,ez/d]:norm([p[0]-b.x,0,p[2]-b.z]),o:R-d}}return null}
function pushCars(p,R,pow){for(const b of G.bodies)if(!b.held&&!b.fly){const d=hx(b.p,p);if(d<R&&b.p[1]<6){const n=norm([b.p[0]-p[0]+rs1(-1,1),0,b.p[2]-p[2]+rs1(-1,1)]);b.v=[n[0]*pow*rs1(.6,1.2),pow*rs1(.4,.9),n[2]*pow*rs1(.6,1.2)];b.w=[rs1(-6,6),rs1(-4,4),rs1(-6,6)];b.sleep=false;if(pow>10)Snd.metal(.4)}}
  const T=Rn.tree.data;for(let i=0;i<Rn.tree.n;i++)if(T[i*4+3]>0&&Math.hypot(T[i*4]-p[0],T[i*4+2]-p[2])<R*.8){Rn.fell(i);dust([T[i*4],2,T[i*4+2]],1,2,3)}}
function rex(dt){const r=G.r,P=G.p,s=rexS;if(r.hp<=0){s.dead=Math.min(1,s.dead+dt*.8);s.jaw+=(.3-s.jaw)*ez(3,dt);s.neck+=(1-s.neck)*ez(3,dt);s.walk*=1-ez(5,dt);return}
  r.t+=dt;s.t+=dt;r.hurt*=1-ez(9,dt);const to=sub(P.p,r.p),d=hx(P.p,r.p),ty=yawOf(to);let sp=0,tn=0,T={bp:.05,crouch:0,neck:0,hp:.12,jaw:.12+.08*Math.sin(s.t*2),tail:Math.sin(s.t*.9)*.25,tailUp:0,footUp:0,hy:clamp(angd(r.yaw,ty),-.8,.8)},rate=6;
  // 接近中の攻撃頻度
  if(P.anchor||P.ride>0||d<14&&P.p[1]>6)r.hug+=dt;else r.hug=Math.max(0,r.hug-dt*1.5);
  if(r.st=='idle'||r.st=='chase'){r.cd-=dt;const hugK=r.hug>1.9*G.L.cd&&r.stun<=0;if(hugK){r.hug=0;setAtk(P.p[1]>4?(rnd()<.55?'shake':rexL(P.p)[2]>2?'bite':'tail'):rnd()<.5?'stomp':'tail')}
    else if(r.cd<=0&&G.t>1){if(!choose())r.cd=.6}
    if(r.st!='atk'){r.st='chase';tn=r.rage?2.9:2.2;if(d>12){sp=(r.rage?26:20.5)*G.L.sp*mix(1,1.75,clamp((d-22)/40,0,1))*clamp(1.35-Math.abs(angd(r.yaw,ty)),.2,1);T.bp=.16;T.neck=.35;T.jaw=.35+.2*Math.sin(s.t*7)}}}
  else if(r.st=='back'){T.crouch=.3;T.jaw=.7;T.bp=-.15;const b=add(r.p,fwd(r.yaw),-46*dt),q=add(b,fwd(r.yaw),-4);if(!rexBlock(q,5.4)&&Math.abs(b[0])<BOUND-8&&Math.abs(b[2])<BOUND-8)r.p=[b[0],r.p[1],b[2]];r.p[1]=Math.sin(Math.min(1,r.t/.5)*Math.PI)*4;if(r.t>.5){r.p[1]=0;r.st='chase';r.cd=.12;shake(.7);Snd.stomp(1);dust(r.p,6,4,8)}}
  else if(r.st=='stun'){r.stun-=dt;T={...T,bp:.42,crouch:.55,neck:1,hp:.35,jaw:.55,hy:Math.sin(s.t*3)*.18,tail:Math.sin(s.t*2)*.3,tailUp:-.2};rate=5;if(rnd()<dt*14)spark(add(rexW(s.head),[rs1(-3,3),4,rs1(-3,3)]),[0,1,0],.5,C_GD,.12,0);if(r.stun<=0){r.stun=0;r.st='chase';r.cd=.7;r.hug=0}}
  else if(r.st=='smash'){T.bp=.3;T.neck=1;T.jaw=.4;if(r.t>.32&&!r.done){r.done=1;const b=r.sb;if(b.alive){const dir=norm([b.x-r.p[0],0,b.z-r.p[2]]);if(!(b.h>30&&topple(b,dir)))crumble(b,dir,false)}}if(r.t>.75){r.st='chase';r.block=0}}
  else if(r.st=='atk'){const A=r.atk,K=ATK[A.k];
    if(A.ph==0){const k=clamp(r.t/A.tt,0,1);
      if(A.k=='bite'){if(k<.75)A.yaw=ty;tn=4;if(d>15)sp=19*G.L.sp;T.bp=-.16;T.crouch=.25;T.jaw=.9*k;T.neck=-.3;T.hp=-.15}
      else if(A.k=='leap'){A.yaw=ty;tn=4.5;T.crouch=.6;T.bp=.1;T.neck=.2;T.jaw=.7*k;T.tailUp=.4;const v=mul([P.v[0],0,P.v[2]],.45);A.to=[clamp(P.p[0]+v[0],-BOUND+8,BOUND-8),0,clamp(P.p[2]+v[2],-BOUND+8,BOUND-8)]}
      else if(A.k=='tail'){T.tail=-1.5;T.crouch=.35;T.jaw=.4;T.hy=.5}
      else if(A.k=='stomp'){T.footUp=k<.8?1:1.15;T.bp=-.2;T.jaw=.6;T.hy=0}
      else if(A.k=='charge'){if(k<.72)A.yaw=ty;tn=3.4;T.bp=.24;T.crouch=.42;T.neck=.8;T.jaw=.5;T.hp=.05;T.tailUp=.35;s.ph+=dt*4*(k>.4?1:0);if(rnd()<dt*12)dust(add(r.p,fwd(r.yaw),-6),1,3,5)}
      else if(A.k=='car'){tn=1.6;const b=r.car;if(k<.45){T.bp=.75;T.neck=1;T.hp=.75;T.jaw=.8;if(b)b.p=lerp3(b.p,rexW(s.mouth),ez(k>.25?14:3,dt))}else{T.bp=-.3;T.neck=-.4;T.hp=-.5;T.jaw=.25;T.hy=clamp(angd(r.yaw,ty),-.8,.8)-Math.sin(k*3)*.4;if(b)b.p=rexW(s.mouth)}}
      else if(A.k=='roar'){T.bp=.1;T.crouch=.3;T.neck=-.1;T.jaw=.1}
      else if(A.k=='shake'){T.crouch=.5;T.jaw=.5;T.tail=.8;T.hy=.7}
      else if(A.k=='ram'){A.yaw=yawOf([A.b.x-r.p[0],0,A.b.z-r.p[2]]);tn=3;T.bp=-.12;T.crouch=.2;T.jaw=.5;T.neck=-.4;const q=rexBlock(add(r.p,fwd(r.yaw),6),5);if(!q)sp=14}
      else if(A.k=='bolt'){T.bp=-.35;T.hp=-.55;T.jaw=.9*k;T.neck=.1}
      if(r.t>=A.tt){A.ph=1;r.t=0;if(A.k=='charge'){Snd.roar(1.2,.7)}if(A.k=='leap'){A.from=r.p.slice();Snd.roar(1,.7);Snd.whoosh(.4);dust(r.p,10,5,12);shake(.6)}if(A.k=='roar'){Snd.roar(1.6,1);G.ring={p:rexW(s.head),t:0};glassRain(80);shake(1.1)}if(A.k=='bolt')Snd.roar(1.3,.8)}}
    else if(A.ph==1){rate=16;const l=rexL(P.p);
      if(A.k=='bite'){T.neck=1.25;T.bp=.16;T.hp=P.p[1]>7?-.15:.42;T.jaw=r.t<.13?1:0;sp=r.t<.2&&d>9?52:0;if(!A.hit&&r.t>.12){A.hit=true;Snd.bite();shake(.5);if(l[2]>-1&&l[2]<25&&Math.abs(l[0])<7.5&&P.p[1]<16)hurt(K.d,to,26)}}
      else if(A.k=='leap'){const k=clamp(r.t/K.a,0,1),q=lerp3(A.from,A.to,k);T.bp=k<.5?-.25:.3;T.crouch=k<.7?0:.4;T.neck=.5;T.jaw=1;T.tailUp=.5;r.p=[q[0],Math.sin(k*Math.PI)*(r.lh||15),q[2]];
        if(k>=1&&!A.w){A.w=1;r.p[1]=0;Snd.boom();Snd.bite();shake(1.6);crater(r.p[0],r.p[2],20);dust(r.p,16,7,18);pushCars(r.p,22,18);glassRain(20);G.waves.push({p:r.p.slice(),r:9,m:40,v:38,d:14,h:2.2});if(hx(P.p,r.p)<12.5&&P.p[1]<12)hurt(K.d,hx(P.p,r.p)<1?fwd(r.yaw):to,36)}}
      else if(A.k=='tail'){const k=clamp(r.t/K.a,0,1);T.tail=1.6;tn=0;r.yaw+=dt*6.28/K.a;if(!A.w){A.w=1;Snd.whoosh(.5);G.waves.push({p:r.p.slice(),r:4,m:27,v:60,d:0,h:7});pushCars(r.p,24,20);dust(r.p,8,5,16)}if(!A.hit&&k>.15&&d<26&&P.p[1]<10){A.hit=true;hurt(K.d,to,34)}
        if(k>.4&&!A.b){A.b=1;for(const b of City.bld)if(b.alive&&!b.demo&&b.h<34&&Math.hypot(b.x-r.p[0],b.z-r.p[2])<21){crumble(b,norm([b.x-r.p[0],0,b.z-r.p[2]]),false);break}}}
      else if(A.k=='stomp'){T.footUp=0;T.crouch=.35;if(!A.w){A.w=1;const f=rexW(s.ft1||[3,0,5]);crater(f[0],f[2],17);G.waves.push({p:[f[0],0,f[2]],r:3,m:62,v:36,d:K.d,h:2.2});dust(f,12,5,14);shake(1.3);Snd.boom();pushCars(f,20,14);glassRain(20)}}
      else if(A.k=='charge'){r.yaw+=clamp(angd(r.yaw,ty),-1,1)*dt*.35;sp=r.rage?56:47;T.bp=.26;T.neck=1.1;T.jaw=.65;T.hp=.12;T.tailUp=.3;pushCars(add(r.p,fwd(r.yaw),6),11,24);if(rnd()<dt*30)dust(r.p,1,4,4);if(!A.hit&&l[2]>-6&&l[2]<20&&Math.abs(l[0])<6.5&&P.p[1]<13){A.hit=hurt(K.d,to,44)}
        A.dst=(A.dst||0)+sp*dt;const q=rexBlock(add(r.p,fwd(r.yaw),9),4.6);
        if(q){const dir=fwd(r.yaw);shake(1.6);G.flash=.35;Snd.boom();const demo=q.b.demo;const tall=q.b.h>34&&!demo;if(!(tall&&topple(q.b,dir)))crumble(q.b,dir,true);hitRex(demo?2100:1500,rexW(s.head),{big:true,noG:1,raw:1});stunRex(demo?5.4:4);msg(demo?'解体ビルに激突！':'ビルに激突！',demo?'街の被害なし・長く気絶':'恐竜が気絶',1.6);slowmo(.7,.3);return}
        if(Math.abs(r.p[0])>BOUND-8||Math.abs(r.p[2])>BOUND-8||A.dst>125||r.t>K.a){A.ph=2;r.t=0;sp=0}}
      else if(A.k=='car'){T.bp=.2;T.neck=1;T.jaw=.9;const b=r.car;if(b){r.car=null;b.held=false;b.fly=1;b.ref=false;const D=len(to),tm=clamp(D/46,.7,1.7),q=add(P.p,[P.v[0]*tm*.5,1,P.v[2]*tm*.5]),v=sub(q,b.p);b.v=[v[0]/tm,v[1]/tm+4.5*tm,v[2]/tm];b.w=[6,3,5];b.ht=9;Snd.whoosh(.4);msg('斬撃で打ち返せ！','',1.1)}}
      else if(A.k=='roar'){T.bp=-.05;T.neck=.35;T.hp=-.12;T.jaw=1.05;shake(.35);if(!A.hit&&d<60){A.hit=true;const n=norm([to[0],0,to[2]]);if(P.inv<=0&&P.gold<=0){P.anchor=P.rush=null;P.v=add(P.v,[n[0]*30,8,n[2]*30]);P.ground=false}}}
      else if(A.k=='shake'){T.hy=Math.sin(r.t*30)*.9;T.tail=Math.sin(r.t*30+1)*1.2;T.jaw=.8;if(!A.hit&&r.t>.1&&d<19&&P.p[1]<26){A.hit=true;P.ride=0;hurt(K.d,to,28)}}
      else if(A.k=='ram'){T.bp=.36;T.neck=1.2;sp=r.t<.15?40:0;if(!A.w){A.w=1;const b=A.b;if(b.alive){const near=P.on==b||P.wb==b;crumble(b,fwd(r.yaw),near);if(near&&P.ground){P.ground=false;P.v=[0,13,0];P.inv=Math.max(P.inv,.6);P.wall=0;P.jumps=2}}}}
      else if(A.k=='bolt'){T.bp=-.3;T.hp=-.6;T.jaw=1;if(A.n<6&&r.t>A.n*.17){A.n++;const t=A.n%2?P.p:add(P.p,[rs1(-26,26),0,rs1(-26,26)]);G.zaps.push({p:[t[0]+P.v[0]*.5,0,t[2]+P.v[2]*.5],t:.95,m:.95,r:6.5,d:K.d})}}
      if(A.ph==1&&r.t>=K.a){A.ph=2;r.t=0}}
    else{rate=4;if(A.k=='stomp')T.crouch=.2;if(A.k=='charge'){T.tail=.7;T.bp=-.1}if(r.t>K.r*(A.cn?.45:1)){r.st='chase';r.atk=null;if(A.cn){r.chain++;r.cd=.02}else{r.chain=0;r.cd=rs1(.35,.8)*G.L.cd*(r.rage?.7:1)}}else if(A.cn==null)A.cn=r.chain<2&&d<48&&A.k!='roar'&&rnd()<G.L.ch*(r.rage?1.3:1)}
    if(A.yaw!=null&&A.ph==0)r.yaw+=clamp(angd(r.yaw,A.yaw),-tn*dt,tn*dt);tn=0}
  if(r.st!='back'&&!(r.st=='atk'&&r.atk&&r.atk.k=='leap'&&r.atk.ph==1)&&r.p[1]>0)r.p[1]=Math.max(0,r.p[1]-40*dt);
  if(tn)r.yaw+=clamp(angd(r.yaw,ty),-tn*dt,tn*dt);
  // 移動とビルへの接触
  r.sp+=(sp-r.sp)*ez(sp>r.sp?9:12,dt);if(r.sp>.2){r.p=add(r.p,fwd(r.yaw),r.sp*dt);const M=BOUND-6;r.p[0]=clamp(r.p[0],-M,M);r.p[2]=clamp(r.p[2],-M,M)}
  for(let i=0;i<2;i++){const q=r.p[1]>1?null:rexBlock(r.p,5.6);if(!q)break;r.p=add(r.p,q.n,q.o);if(r.st=='chase'){r.block+=dt*(i?0:1);if(r.block>(d>26?.55:1.1)){r.st='smash';r.t=0;r.sb=q.b;r.done=0}}}
  if(r.st=='chase'&&r.block>0)r.block-=dt*.35;
  for(const l of G.leans)if(l.done&&!l.dead){for(const o of[0,8]){const c=add(r.p,fwd(r.yaw),o),h=leanTop(l,c[0],c[2]);if(h>0&&h-l.T<17){breakLean(l);if(r.st=='atk'&&r.atk.k=='charge'){stunRex(2.6);hitRex(500,rexW(s.head),{big:true,noG:1,raw:1})}break}}}
  // 足音
  const w=clamp(r.sp/12,0,1);s.walk+=(w-s.walk)*ez(6,dt);const op=s.ph;s.ph+=dt*r.sp*.215*(r.sp>30?.8:1);if(w>.2&&Math.floor(s.ph/Math.PI-.5)!=Math.floor(op/Math.PI-.5)){const f=clamp(1-d/90,.1,1);shake(.38*f);Snd.stomp(f);const q=rexW([Math.sin(s.ph)>0?-3:3,0,4]);dust(q,2,2.4,4);pushCars(r.p,8.5,9)}
  for(const k in T)s[k]+=(T[k]-s[k])*ez(rate,dt)}
function glassRain(n){const P=G.p.p,L=City.bld.filter(b=>b.alive&&Math.hypot(b.x-P[0],b.z-P[2])<80);if(!L.length)return;for(let i=0;i<n;i++){const b=L[rnd()*L.length|0],e=rnd()<.5,x=b.x+(e?Math.sign(P[0]-b.x)*b.hx:rs1(-1,1)*b.hx),z=b.z+(e?rs1(-1,1)*b.hz:Math.sign(P[2]-b.z)*b.hz);spark([x,rs1(4,b.h),z],[rs1(-5,5),rs1(-3,3),rs1(-5,5)],rs1(.8,1.8),C_GL,.06,16)}if(n>40)Snd.glass()}
// ===== 世界の更新 =====
function physBody(b,dt,half){b.v[1]-=(b.g||22)*dt;b.p=add(b.p,b.v,dt);const a=len(b.w);if(a>.01)b.q=qmul(quat(mul(b.w,1/a),a*dt),b.q);const l=Math.hypot(...b.q);b.q=b.q.map(x=>x/l);
  if(b.p[1]<half&&b.v[1]<0){const v=-b.v[1];b.p[1]=half;b.v[1]=v>5?v*.24:0;b.v[0]*=.62;b.v[2]*=.62;b.w=mul(b.w,.55);if(v>9&&half>.8){if(rnd()<.6)dust(b.p,1,half*1.8,3);b.snd||(b.snd=1,rnd()<.25&&Snd.metal(.25))}if(v<2&&Math.hypot(b.v[0],b.v[2])<1){b.sleep=true;b.used=0;if(!b.car){const m=b.s;b.q=quat(norm([rnd()-.5,0,rnd()-.5]),rs1(-.18,.18)),b.p[1]=Math.min(half,m[1]*.42)}else{const f=qrot(b.q,[0,0,1]),u=qrot(b.q,[0,1,0]);b.q=quat([0,1,0],yawOf(f));if(u[1]<0){b.q=qmul(b.q,quat([0,0,1],Math.PI));b.flip=1}else b.flip=0;b.p[1]=b.flip?1.45:0}}}}
function world(dt){const P=G.p,r=G.r;
  for(const c of G.chunks){if(c.sleep)continue;c.t+=dt;if(c.step){c.p=lerp3(c.p,c.step,ez(5,dt));c.step[1]-=.35*dt;const a=len(c.w);c.q=qmul(quat(mul(c.w,1/a),a*dt*.12),c.q);continue}
    c.g=c.t<2.2?13:24;physBody(c,dt,c.r);if(c.t<3&&rnd()<dt*1.4)puffAdd(c.p,[0,0,0],c.r*1.6,2,.4,1.2);
    if(!c.hitP&&len(sub(c.p,add(P.p,[0,1,0])))<c.r+1.2&&len(c.v)>13&&c.t>.6&&P.ground){c.hitP=1;hurt(7,sub(P.p,c.p),12)}}
  for(const b of G.bodies){if(b.held||b.sleep)continue;
    if(b.fly){b.v[1]-=9*dt;b.p=add(b.p,b.v,dt);const a=len(b.w);b.q=qmul(quat(mul(b.w,1/a),a*dt),b.q);b.ht-=dt;if(rnd()<dt*20)puffAdd(b.p,[0,1,0],1.2,2,.4,.7,rnd()<.4);
      if(b.ref){const h=rexW(rexS.head);if(b.ht<=0||len(sub(h,b.p))<4){b.fly=0;boomAt(b.p,6);hitRex(1600,h,{big:true,raw:1});stunRex(2.4);b.v=[rs1(-8,8),12,rs1(-8,8)]}}
      else{if(len(sub(b.p,add(P.p,[0,1,0])))<3.6){b.fly=0;hurt(ATK.car.d,b.v,24);boomAt(b.p,4)}else if(b.p[1]<.8||wallAt(b.p,0)){b.fly=0;boomAt(b.p,6);if(hx(b.p,P.p)<7)hurt(9,sub(P.p,b.p),16);b.v=[b.v[0]*.2,8,b.v[2]*.2]}}}
    else physBody(b,dt,.75)}
  for(const l of G.leans){if(l.done||l.dead)continue;l.w+=l.a*1.9*dt+.05*dt;l.a+=l.w*dt;if(rnd()<dt*22)puffAdd(add(l.piv,[rs1(-9,9),rs1(0,6),rs1(-9,9)]),[rs1(-3,3),2,rs1(-3,3)],5,3,.6,2.4);
    const h=leanTop(l,P.p[0],P.p[2]);if(h>0&&h-l.T/Math.max(Math.sin(l.a),.3)<P.p[1]+1.5&&P.p[1]<h&&l.a>.5&&!l.hitP){l.hitP=1;hurt(26,l.ax,26)}
    if(l.a>=l.th){l.a=l.th;l.done=true;shake(1.4);Snd.boom();const e=add(l.piv,mul(l.ax,Math.sin(l.a)*l.L));e[1]=Math.cos(l.a)*l.L;for(let i=0;i<14;i++)puffAdd(add(e,[rs1(-12,12),rs1(-4,6),rs1(-12,12)]),[rs1(-7,7),rs1(0,3),rs1(-7,7)],rs1(5,9),3,.7,rs1(2,4));burst(e,40,20,C_GL,.08,1.2);msg('ビルが倒れた！','坂道としてかけ上がれる',1.6)}}
  for(const l of G.leans)if(l.dead===1)breakLean(l);
  G.leans=G.leans.filter(l=>l.dead!==2);
  for(const w of G.waves){w.r+=w.v*dt;if(w.d&&!w.hit&&Math.abs(hx(w.p,P.p)-w.r)<2.4&&P.p[1]<w.h){w.hit=1;hurt(w.d,sub(P.p,w.p),22)}if(rnd()<dt*30){const a=rnd()*6.28;dust([w.p[0]+Math.sin(a)*w.r,.4,w.p[2]+Math.cos(a)*w.r],1,2.4,3)}}
  G.waves=G.waves.filter(w=>w.r<w.m);
  for(const z of G.zaps){z.t-=dt;if(z.t<=0&&!z.done){z.done=1;const tp=[z.p[0]+rs1(-14,14),95,z.p[2]+rs1(-14,14)];G.bolts.push({a:tp,b:z.p.slice(),t:.28,s:rnd()*99});crater(z.p[0],z.p[2],8);burst(z.p,24,18,C_GL,.1,.6);G.flash=Math.max(G.flash,.4);Snd.zap();shake(.6);if(hx(z.p,P.p)<z.r&&P.p[1]<14)hurt(z.d,sub(P.p,z.p),20)}}
  G.zaps=G.zaps.filter(z=>z.t>-.1);
  for(const p of G.puffs){p.t+=dt;p.p=add(p.p,p.v,dt);p.v=mul(p.v,1-Math.min(1,dt*1.4));p.r+=p.gr*dt}G.puffs=G.puffs.filter(p=>p.t<p.l);
}
function sparkTick(dt){for(const s of G.sparks){s.t+=dt;s.v[1]-=s.g*dt;s.p=add(s.p,s.v,dt);if(s.p[1]<.05&&s.v[1]<0){s.p[1]=.05;s.v[1]*=-.3;s.v[0]*=.6;s.v[2]*=.6}}G.sparks=G.sparks.filter(s=>s.t<s.l)}
function boomAt(p,r){for(let i=0;i<9;i++)puffAdd(add(p,[rs1(-1,1),rs1(0,1.5),rs1(-1,1)]),[rs1(-6,6),rs1(1,8),rs1(-6,6)],r*rs1(.25,.5),r*.7,.95,rs1(.35,.7),1);for(let i=0;i<7;i++)puffAdd(p,[rs1(-4,4),rs1(2,7),rs1(-4,4)],r*.4,r*.5,.6,rs1(1,2));burst(p,30,20,C_OR,.1,.8);Snd.boom(.7);shake(.8);G.flash=Math.max(G.flash,.2)}
// ===== 展開 =====
function phases(){const r=G.r,k=r.hp/r.max;
  if(r.phase==0&&k<.66&&r.st!='stun'){r.phase=1;setAtk('roar');msg('恐竜が怒り狂う','ビルをなぎ倒しに来る',2);G.q.push({t:2.3,f(){const P=G.p;if(r.st=='stun')return;let b=null,s=1e9;for(const o of City.bld)if(o.alive&&!o.demo&&o.h>34){const d=Math.hypot(o.x-P.p[0],o.z-P.p[2]),v=Math.abs(d-38);if(d<75&&v<s){s=v;b=o}}if(b){const dir=norm([P.p[0]-b.x,0,P.p[2]-b.z]);G.flash=.4;boomAt([b.x,6,b.z],14);if(!topple(b,dir))crumble(b,dir,true);msg('ビルが倒れてくる！','よけろ',1.6)}P.gauge=Math.min(100,P.gauge+45)}})}
  if(r.phase==1&&k<.36&&r.st!='stun'){r.phase=2;r.rage=.01;G.palT='rage';setAtk('roar');startCine('rage',2.0);msg('狂暴化','雷をまとい、速くなる',2.4);Snd.inten=1}
  if(r.rage>0)r.rage=Math.min(1,r.rage+.012)}
function msg(a,b='',t=1.4){G.msg={a,b,t,id:rnd()}}
const WARN={leap:'飛びかかり 離れろ！',bite:'噛みつき ガード！',tail:'尻尾 ジャンプ！',stomp:'衝撃波 ジャンプ！',charge:'突進 横へ！',car:'車を投げる',roar:'咆哮',shake:'振り落とし',ram:'足元が崩れる',bolt:'落雷'};
function warn(k){G.warn={k:WARN[k],t:1}}
function startCine(k,d){G.cine={k,t:0,d}}
function finish(){const r=G.r;r.hp=0;G.mode='fin';G.stop=0;G.p.rush=G.p.anchor=G.p.wire=G.p.dive=null;G.p.ride=0;G.p.inv=99;if(r.car){r.car.held=false;r.car=null}r.atk=null;r.st='idle';rexS.dead=0;G.lad=null;G.zaps=[];G.waves=[];G.win=true;r.p=[0,0,-10];r.yaw=0;r.sp=0;G.leans=[];G.craters=[];G.chunks=G.chunks.filter(c=>Math.hypot(c.p[0],c.p[2])>62);G.bodies=G.bodies.filter(b=>!b.fly&&Math.hypot(b.p[0],b.p[2])>46);for(const b of G.bodies)b.held=false;G.puffs=[];G.arcs=[];G.flash=1.4;G.p.p=[0,8,20];G.p.yaw=Math.PI;G.fp=[0,0,20];startCine('fin',6.2);r.hp=1;Snd.stop()}
function lose(why){if(G.mode!='play')return;G.mode='over';G.win=false;G.why=why;G.endT=2.2;slowmo(2,.25);Snd.roar(1.4,.8)}
function result(){const v=clamp,G_=G,tech=v(G.hits/650,0,1)*.45+v((G.stunN+G.reflect)/9,0,1)*.3+v(G.ladN/24,0,1)*.25,city=city100()/100,time=G.win?v(1.15-G.t/240,0,1):0,av=v(G.just/20,0,1)*.6+v(1-G.taken/130,0,1)*.4,cb=v(G.maxC/250,0,1);
  const s=[tech*25,city*city*30,time*20,av*15,cb*10].map(x=>Math.round(x*(G.win?1:.6))),tot=s.reduce((a,b)=>a+b,0);return{s,tot,rank:!G.win?'D':tot>=90?'SSS':tot>=80?'SS':tot>=70?'S':tot>=56?'A':tot>=42?'B':'C'}}
// ===== 1フレーム =====
function step(dt){
  if(!G)return;dt=Math.min(dt,.05);G.rt+=dt;if(G.next)return;
  let k=1;if(G.slow>0){G.slow-=dt;k=G.slowK}const c=G.cine;
  if(c){c.t+=dt;if(c.k=='intro'||c.k=='fin'||c.k=='awk'||c.k=='rage')cineTick(c,dt)}
  const play=G.mode=='play'&&(!c||c.k=='rage');let pd=dt*(k<1?Math.min(1,k*(G.p.dive||G.lad?1.9:1.35)):1),wd=dt*k;
  if(c&&c.k=='awk'){pd=0;wd=0}
  if(G.stop>0&&G.mode=='play'){if(!c)G.stop-=dt;wd=0;if(G.stop<=0){G.stop=0;Snd.stop(1);if(G.bank){const b=G.bank;G.bank=0;slowmo(.5,.2);for(let i=0;i<8;i++)arcFx(add(G.bankP,[rs1(-5,5),rs1(-3,5),rs1(-5,5)]),true);G.r.hp-=b;G.dmgDone+=b;num(G.bankP,Math.round(b),true);msg('時は動き出す',G.bankN+'連撃が炸裂',1.5);Snd.boom();shake(1.4);G.flash=.6;if(G.r.hp<=0)finish()}}}
  if(play){G.t+=wd;G.comboT-=wd;if(G.comboT<=0)G.combo=0;player(pd);if(wd>0)rex(wd);phases();if(city100()<=0)lose('東京、壊滅');if(G.t>TL)lose('恐竜は闇へ消えた')}
  else if(G.mode=='title'){rexS.t+=dt;titlePose(dt)}
  else if(G.mode=='over'){player(wd);rex(wd);G.endT-=dt;if(G.endT<0)G.next='end'}
  if(wd>0){world(wd);for(const q of G.q)q.t-=wd;const f=G.q.filter(q=>q.t<=0);G.q=G.q.filter(q=>q.t>0);if(G.mode=='play')f.forEach(q=>q.f())}
  sparkTick(G.stop>0||c&&c.k=='awk'?dt:wd);for(const a of G.arcs)a.t+=dt;G.arcs=G.arcs.filter(a=>a.t<a.l);for(const n of G.nums)n.t+=dt;G.nums=G.nums.filter(n=>n.t<.8);for(const b of G.bolts)b.t-=dt;G.bolts=G.bolts.filter(b=>b.t>0);
  G.flash*=1-ez(6,dt);G.hitF*=1-ez(3,dt);G.shake*=1-ez(4.5,dt);if(G.ring){G.ring.t+=dt;if(G.ring.t>.7)G.ring=null}if(G.warn){G.warn.t-=dt;if(G.warn.t<0)G.warn=null}
  const T=PAL[G.palT];for(const q in T)if(typeof T[q]=='number')G.pal[q]=mix(G.pal[q],T[q],ez(.9,dt));else G.pal[q]=lerp3(G.pal[q],T[q],ez(.9,dt));
  for(const q in inp)if(q.endsWith('P'))inp[q]=0;
  animHero(dt,c&&c.k=='awk'?dt:pd||dt*.2);camera(dt)}
function titlePose(dt){const s=rexS,t=G.rt%9,ro=t>2&&t<4.4;for(const[k,v]of Object.entries({jaw:ro?1:.15+.08*Math.sin(s.t*2),neck:ro?.3:.05,hp:ro?-.1:.15,bp:ro?-.05:.05,hy:Math.sin(G.rt*.5)*.25-.2,tail:Math.sin(s.t)*.4}))s[k]+=(v-s[k])*ez(4,dt)}
// ===== 演出 =====
function cineTick(c,dt){const P=G.p,r=G.r,s=rexS;const at=t=>c.t>=t&&c.t-dt<t;
  if(c.k=='intro'){const b=c.b;s.t+=dt;
    if(at(.5)||at(1.3)||at(2.1)){shake(.5);Snd.stomp(1);glassRain(10)}
    if(at(2.7)){crumble(b,[0,0,1],false);G.lost-=b.val;b.val=0;G.flash=.4;Snd.boom();Snd.roar(1.5,.6)}
    if(c.t>2.5&&c.t<4.2){r.sp=17;r.p[2]+=17*dt;s.ph+=dt*4;s.walk=1;pushCars(r.p,11,18)}else{s.walk*=1-ez(5,dt);r.sp=0}
    const ro=c.t>4.3&&c.t<6.2;for(const[k,v]of Object.entries({jaw:ro?1.05:.25,neck:ro?.45:.2,hp:ro?-.14:.15,bp:ro?-.06:.12,hy:0}))s[k]+=(v-s[k])*ez(6,dt);
    if(at(4.4)){Snd.roar(1.7,1);glassRain(110);G.ring={p:rexW(s.head),t:0};msg('全長40m ティラノサウルス','',1.9)}if(ro)shake(.5);if(at(6.5)){Snd.slashOn()}
    if(c.t>=c.d||c.skip){if(c.skip&&b.alive){crumble(b,[0,0,1],false);G.lost-=b.val}r.p=[0,0,-30];r.st='chase';r.cd=1.6;G.cine=null;G.mode='play';G.cam.init=false;msg('東京を守れ','恐竜の体力を0にする',2.2)}}
  else if(c.k=='awk'){if(at(.05)){Snd.awaken();G.flash=.5}if(rnd()<dt*60){const a=rnd()*6.28;spark(add(P.p,[Math.sin(a)*3,0,Math.cos(a)*3]),[0,rs1(8,22),0],.7,C_GD,.09,0)}if(at(.9)){G.flash=1;G.ring={p:add(P.p,[0,1.5,0]),t:0};shake(1);for(let i=0;i<50;i++){const a=rnd()*6.28;spark(add(P.p,[0,1,0]),[Math.sin(a)*30,rs1(-2,14),Math.cos(a)*30],.6,C_GD,.12,0)}msg('女神覚醒','光の剣で一気に押せ',1.6)}if(c.t>=c.d){G.cine=null;P.goldOn=true}}
  else if(c.k=='rage'){if(at(.9)){for(let i=0;i<5;i++)G.bolts.push({a:[r.p[0]+rs1(-20,20),95,r.p[2]+rs1(-20,20)],b:rexW(s.head),t:.4+i*.08,s:rnd()*99});G.flash=.6;Snd.zap()}if(c.t>=c.d)G.cine=null}
  else if(c.k=='fin'){ // 最終必殺技
    s.t+=dt*.2;P.gold=5;P.goldOn=true;P.slT=9;const f=fwd(r.yaw),h=rexW(s.head);
    if(at(.02)){G.flash=.8;Snd.awaken();msg('最終必殺技','光剣・東京一閃',2.6);}
    const k=sstep(0,1.6,c.t);if(c.t<2.55){P.p=[G.fp[0],mix(P.p[1],26,k*.2+.02),G.fp[2]];if(rnd()<dt*50)spark(add(P.p,[rs1(-6,6),rs1(-8,2),rs1(-6,6)]),[0,rs1(10,30),0],.6,C_GD,.1,0)}
    s.neck+=(.3-s.neck)*ez(3,dt);s.jaw+=(.9-s.jaw)*ez(3,dt);s.bp+=(-.1-s.bp)*ez(3,dt);
    if(at(2.55)){G.flash=1.1;Snd.boom();Snd.hit(2);shake(2);const m=rexW(s.sph[2].p);for(let i=0;i<5;i++)arcFx(add(m,[rs1(-3,3),rs1(-3,3),rs1(-3,3)]),true);G.arcs.push({a:add(m,[0,50,0]),b:add(m,[0,-14,0]),w:2.2,t:0,l:1.0,c:C_GD});burst(m,90,34,C_GD,.18,1.4);P.p=add(r.p,f,-24);P.p[1]=0;P.v=[0,0,0];P.ground=true;P.yaw=r.yaw+Math.PI;r.hp=0;crater(r.p[0],r.p[2],26);G.palT='dawn'}
    if(c.t>3.4){P.gold=0;P.goldOn=false}
    if(c.t>2.9){s.dead=Math.min(1,s.dead+dt*.75);s.jaw+=(.25-s.jaw)*ez(3,dt);s.neck+=(1.1-s.neck)*ez(2,dt);s.hp+=(.4-s.hp)*ez(3,dt);s.walk=0}
    if(at(4.1)){shake(1.8);Snd.boom();dust(r.p,16,8,16);pushCars(r.p,24,14)}if(c.t>=c.d&&!G.next){G.cine.done=1;G.next='end'}}}
// ===== 戦士の動き =====
function verlet(ch,root,dt,l,g,wind){const P=G.p;ch[0].p=root;for(let i=1;i<ch.length;i++){const c=ch[i],v=mul(sub(c.p,c.o),.90);c.o=c.p;c.p=add(c.p,add(v,[wind[0]*dt*dt,-g*dt*dt+wind[1]*dt*dt,wind[2]*dt*dt]))}
  const b=fwd(P.yaw);for(let k=0;k<3;k++)for(let i=1;i<ch.length;i++){const a=ch[i-1],c=ch[i],d=sub(c.p,a.p),L=len(d)||.01;c.p=add(a.p,mul(d,l/L));const h=sub(c.p,P.p),z=dot(h,b);if(z>-.16&&Math.hypot(h[0],h[2])<.4)c.p=add(c.p,b,-(z+.16));if(c.p[1]<P.p[1]+.08)c.p[1]=P.p[1]+.08}}
const hs={blade:1.55,gold:false,off:[0,0,0],bl:1.55};
function heroPose(){const P=G.p,c=G.cine,v=Math.hypot(P.v[0],P.v[2]);if(G.mode=='title')return[POSE.idle,8];if(c&&c.k=='awk')return[c.t<.8?POSE.power:POSE.raise,8];if(c&&c.k=='fin')return[c.t<2.5?POSE.raise:POSE.win,c.t<2.6?14:40];if(c&&c.k=='intro')return[c.t>6.7?POSE.power:POSE.idle,7];if(G.win)return[POSE.win,6];
  if(P.hurt>0||G.mode=='over')return[POSE.hurt,14];if(P.guard)return[{...POSE.guard,hy:P.gHit>0?.72:.82},P.gHit>0?40:30];if(P.wire)return[POSE.wire,16];if(P.dive)return[{...POSE.raise,pit:.8},20];if(P.rush)return[POSE.dash,26];if(P.dash>0)return[POSE.dash,26];
  if(P.slT<.26){const a=SLASH[P.sl],k=sstep(0,.11,P.slT),A=a[0],B=a[1],base=P.ground&&!P.anchor?POSE.idle:POSE.jump;return[{...base,pit:.22,tw:mix(A.tw,B.tw,k),hr:lerp3(A.hr,B.hr,k),hl:lerp3(A.hl,B.hl,k),sd:lerp3(A.sd,B.sd,k)},50]}
  if(P.wall>0){const q=runPose(P.ph,1);q.pit=.1;return[q,20]}if(!P.ground)return[P.v[1]>0?POSE.jump:POSE.fall,11];if(v>1.5)return[runPose(P.ph,Math.min(1,v/14)),20];const b=JSON.parse(JSON.stringify(POSE.idle));b.hy+=Math.sin(G.rt*2)*.006;b.tw+=Math.sin(G.rt*1.3)*.04;return[b,9]}
function animHero(dt,pdt){const P=G.p,[po,rt]=heroPose();mixPose(P.pose,po,ez(rt,dt));
  let U=[0,1,0],F=fwd(P.yaw);if(P.wall>0){U=P.wn;F=[0,1,0]}else if(P.dive&&P.dive.t>.15){const d=norm(sub(rexW(rexS.head),P.p));F=norm([d[0],0,d[2]])}
  P.up=norm(lerp3(P.up,U,ez(14,dt)));const f=P.wall>0?norm(sub(F,mul(P.up,dot(F,P.up)))):norm(sub(F,mul(P.up,dot(F,P.up)))),x=cross(P.up,f);hs.B=[x,P.up,f];hs.gold=P.gold>0;
  const fin=G.cine&&G.cine.k=='fin',tb=fin&&G.cine.t<2.6?mix(5,30,sstep(.3,1.8,G.cine.t)):P.gold>0?(G.cine&&G.cine.k=='awk'&&G.cine.t<.9?1.6:6.5):G.mode=='title'||(G.cine&&G.cine.k=='intro'&&G.cine.t<6.6)?.02+1.5*(G.mode=='title'):1.55;hs.bl+=(tb-hs.bl)*ez(fin?6:9,dt);hs.blade=hs.bl;
  const M=HG.M;hs.off=P.p;if(!P.hair){hs.hair=null;const sv=M.fixed;M.fixed=true;buildHero(M,P.pose,hs);M.fixed=sv;const mk=(r,n,l)=>[...Array(n)].map((_,i)=>{const q=add(add(P.p,r),[0,-l*i,0]);return{p:q,o:q}});P.hair=mk(hs.hairW,10,.115);P.rib=hs.ribW.map(r=>mk(r,9,.16))}
  const wd=[Math.sin(G.rt*1.3)*3-2,1.5+Math.sin(G.rt*3)*1.5,Math.cos(G.rt*.9)*3],up=P.gold>0?9:0,h=Math.max(dt*.999,.004);
  if(P.last&&len(sub(P.last,P.p))>6){const d=sub(P.p,P.last);for(const c of[P.hair,...P.rib])for(const n of c){n.p=add(n.p,d);n.o=add(n.o,d)}}P.last=P.p.slice();
  verlet(P.hair,add(P.p,hs.hairW||[0,2,0]),h,.115,13-up,wd);P.rib.forEach((c,i)=>verlet(c,add(P.p,hs.ribW[i]),h,.16,9-up,[wd[0]+(i?2:-2),wd[1],wd[2]]));
  hs.hair=P.hair.map(n=>n.p);hs.rib=P.rib.map(c=>c.map(n=>n.p));buildHero(M,P.pose,hs);
  // 剣の軌跡
  const on=P.slT<.2||P.dive||(fin&&G.cine.t>2.4&&G.cine.t<2.7);P.tr.unshift({a:add(P.p,hs.midW),b:add(P.p,hs.tipW),t:0,on});if(P.tr.length>12)P.tr.pop();for(const t of P.tr)t.t+=dt}
// ===== カメラ =====
function look(p,at,fov,roll=0){const f=norm(sub(at,p));let r=norm(cross(f,[0,1,0])),u=cross(r,f);if(roll){const c=Math.cos(roll),s=Math.sin(roll),R=add(mul(r,c),u,s);u=add(mul(u,c),r,-s);r=R}return{p,r,u,f,fov}}
function camera(dt){const P=G.p,r=G.r,K=G.cam,c=G.cine,por=innerHeight>innerWidth,bf=por?1.22:1.02,rh=rexW(rexS.head);let V;
  const los=(p,a)=>{for(let i=1;i<=14;i++)if(wallAt(lerp3(a,p,i/14),1))return false;return true},best=(L,a)=>L.find(p=>los(p,a))||L[L.length-1];
  const h=add(P.p,[0,1.75,0]);
  if(G.mode=='title'){const a=.42+Math.sin(G.rt*.13)*.10;const o=por?[2.6,1.35,5.0]:[1.2,1.3,6.0];K.p=add(P.p,[o[0]*Math.cos(a-.42)+Math.sin(G.rt*.2)*.2,o[1],o[2]]);K.at=por?add(P.p,[-1.9,6.0,-14]):add(P.p,[-8.2,4.6,-14]);K.fov=por?1.25:.98;V=look(K.p,K.at,K.fov)}
  else if(c&&c.k=='intro'){const t=c.t;if(t<4.2){const k=sstep(0,4.2,t);V=look([mix(13,9,k),mix(1.5,2.3,k),mix(14,9,k)],[0,mix(9,13,k),mix(-60,-38,k)],por?1.25:.95)}else if(t<6.4){const k=(t-4.2)/2.2;const q=add(rh,[mix(9,7,k),-7,mix(17,14,k)]);V=look(q,add(rh,[0,.5,-1]),por?1.15:.9,.06)}
    else{const k=sstep(6.4,c.d-.7,t),f=fwd(P.yaw),k2=sstep(c.d-.8,c.d,t);const a=mix(P.yaw+.5,P.yaw+.15,k),A=add(P.p,[Math.sin(a)*3.2,mix(1.2,1.9,k),Math.cos(a)*3.2]);if(k2<=0)V=look(A,add(P.p,[0,1.75,0]),.75);else{const B=add(add(P.p,f,-8),[1.5,3.6,0]);V=look(lerp3(add(A,[2.5*Math.sin(k2*3.1),0,0]),B,k2),lerp3(h,[0,8,-30],k2),mix(.75,bf,k2))}}}
  else if(c&&c.k=='awk'){const k=c.t/c.d,a=P.yaw+mix(-.9,.6,sstep(0,1,k)),d=mix(3.0,6.5,sstep(.35,.8,k));V=look(add(P.p,[Math.sin(a)*d,mix(.7,1.6,k),Math.cos(a)*d]),add(P.p,[0,mix(1.8,2.6,sstep(.4,.8,k)),0]),por?1.05:.85,-.08)}
  else if(c&&c.k=='rage'){const f=fwd(r.yaw),k=c.t/c.d,q=add(add(r.p,f,mix(34,30,k)),[10,3,0]);V=look(q,add(rh,[0,-1,0]),por?1.2:.85,.05)}
  else if(c&&c.k=='fin'){const f=fwd(r.yaw),s=[f[2],0,-f[0]],pk=(key,L,a)=>c[key]||(c[key]=best(L,a));
    if(c.t<1.35){const k=c.t/1.35,g=fwd(P.yaw+.35);V=look(add(add(P.p,g,mix(3.4,8.5,k)),[0,mix(1.2,.2,k),0]),add(P.p,[0,mix(1.9,3.4,k),0]),por?1.2:.95)}
    else if(c.t<2.55){const a=add(r.p,f,14);a[1]=16;const L=[];for(const y of[5,14,26,40])for(const e of[1,-1])L.push([a[0]+s[0]*e*44-f[0]*4,y,a[2]+s[2]*e*44-f[2]*4]);V=look(pk('A',L,a),a,por?1.5:1.0)}
    else if(c.t<4.6){const a=add(r.p,[0,8,0]),L=[];for(const y of[5,12,22,38])for(const e of[1,-1])L.push([r.p[0]+s[0]*e*40+f[0]*10,y,r.p[2]+s[2]*e*40+f[2]*10]);V=look(lerp3(pk('B',L,a),a,(c.t-2.55)*.06),add(r.p,[0,mix(9,4,sstep(3,4.4,c.t)),0]),por?1.35:.95)}
    else{const L=[.45,-.45,1.2,-1.2,2.4].map(o=>add(add(P.p,fwd(P.yaw+o),4.4),[0,1.3,0])),a=add(P.p,[0,1.9,0]);V=look(pk('C',L,a),a,por?1:.8)}}
  else{ // 戦闘：恐竜を捉え続ける
    const d=hx(P.p,r.p);let ty=yawOf(sub(r.p,P.p));if(!K.init){K.init=true;K.yaw=ty;K.man=0;K.p=add(h,[0,3,8]);K.dist=9;K.pit=0;K.focus=h.slice();K.hard=1}
    K.man+=inp.look;inp.look=0;K.man*=1-ez(Math.abs(inp.x)+Math.abs(inp.y)>.2?1.1:.35,dt);if(K.snap>0){K.snap-=dt}
    const near=G.lad?0:clamp((21-d)/9,0,1);if(near>0){const s1=yawOf([Math.cos(r.yaw),0,-Math.sin(r.yaw)]),a=angd(K.yaw,s1),b=angd(K.yaw,s1+Math.PI),t=K.yaw+(Math.abs(a)<Math.abs(b)?a:b);ty=t+angd(t,ty)*(1-near)}
    const rate=K.snap>0?9:near>.5?3.2:clamp((d-6)/16,.10,1)*4.2;K.yaw+=angd(K.yaw,ty+K.man)*ez(rate,dt);
    const D=(por?10.5:8.8)+(P.gold>0?3:0)+(G.lad?4:0)+near*4.5+(P.dive?4:0),hi=clamp(P.p[1]/18,0,1);K.dist+=(D-K.dist)*ez(3,dt);
    K.focus=lerp3(K.focus,h,ez(P.rush||P.wire||P.dive||K.snap>0?13:20,dt));const f=[Math.sin(K.yaw),0,Math.cos(K.yaw)],s=[-f[2],0,f[0]];
    const ey=mix(1.3,3.4,hi)+near*2.2+(P.wall>0?-1:0);let cp=add(add(K.focus,f,-K.dist),add(mul(s,por?1.0:1.9),[0,ey,0]));
    // ビルに入らないよう手前へ
    let sc=1;for(let i=2;i<=10;i++){const q=lerp3(K.focus,cp,i/10);if(wallAt(q,.5)||(G.leans.some(l=>l.done&&!l.dead&&leanTop(l,q[0],q[2])>q[1]&&P.p[1]>1))){sc=Math.max(.3,(i-1)/10);break}}K.sc=K.sc||1;K.sc+=(sc-K.sc)*ez(sc<K.sc?16:3,dt);cp=lerp3(K.focus,cp,K.sc);cp[1]=Math.max(cp[1],.7);
    if(K.hard){K.p=cp;K.hard=0}K.p=cp;const ns=G.lad&&G.lad.steps[Math.min(G.lad.i,G.lad.steps.length-1)];const tg=ns?lerp3(rh,ns.p,G.lad.i<G.lad.steps.length?.75:0):lerp3(rh,rexW([0,9,2]),clamp(1-d/30,0,1)),dir=sub(tg,cp),dl=Math.hypot(dir[0],dir[2]);
    const wp=clamp(Math.atan2(dir[1],Math.max(dl,7)),-.75,.62),pf=sub(K.focus,cp),pp=Math.atan2(pf[1],Math.hypot(pf[0],pf[2])),lim=(bf*.5)-.12;let pt=mix(pp,wp,ns?.85:.55);pt=clamp(pt,pp-lim*.55,pp+lim*(por?(ns?.5:.36):.78));K.pit+=(pt-K.pit)*ez(7,dt);
    const a=K.yaw,at=add(cp,[Math.sin(a)*Math.cos(K.pit),Math.sin(K.pit),Math.cos(a)*Math.cos(K.pit)]);
    const spd=P.rush||P.wire||P.dive||P.dash>0;K.fov+=((bf+(spd?.16:0)+(P.gold>0?.05:0))-K.fov)*ez(8,dt);V=look(cp,at,K.fov,0)}
  if(V.p[1]<.35)V.p[1]=.35;
  if(opt.shake&&G.shake>.01){const k=G.shake*.02,t=G.rt*31;V=look(add(V.p,[Math.sin(t*1.3)*k*4,Math.sin(t*1.7)*k*4,0]),add(V.p,[V.f[0]+Math.sin(t)*k,V.f[1]+Math.cos(t*1.21)*k,V.f[2]+Math.sin(t*.8)*k]),V.fov,Math.sin(t*.9)*k*.6)}
  K.V=V;CAMP=V.p}
function project(w){const V=G.cam.V,d=sub(w,V.p),z=dot(d,V.f),t=Math.tan(V.fov/2),a=innerWidth/innerHeight;return[.5+dot(d,V.r)/(Math.max(z,.1)*t*a)*.5,.5-dot(d,V.u)/(Math.max(z,.1)*t)*.5,z]}
// ===== 描画の登録 =====
const CARP=[[0,.28,0,7,1.85,.72,4.5],[0,1.0,-.15,13,1.6,.52,2.3]],TRK=[[0,.45,0,7,2.4,1.1,8.4],[0,1.55,-1.0,5,2.4,2.1,6.0],[0,1.55,3.2,13,2.3,1.0,1.8]];
// いま当たりそうな度合い（画面の縁の赤とガードボタンの点灯に使う）
function hitIn(){const P=G.p,r=G.r,A=r.atk,d=hx(P.p,r.p);if(!A||G.stop>0||r.hp<=0)return 9;const l=rexL(P.p);
  if(A.k=='leap')return A.ph==0?A.tt-r.t+.8:A.ph==1&&!A.w&&hx(P.p,A.to)<14?.8-r.t:9;
  if(A.k=='charge')return A.ph==0?(Math.abs(l[0])<9&&l[2]>0?A.tt-r.t+Math.max(0,l[2]-20)/47:9):A.ph==1&&l[2]>0&&Math.abs(l[0])<8?Math.max(0,l[2]-20)/47:9;
  if(A.k=='bite')return d<30&&A.ph==0?A.tt-r.t+.12:9;if(A.k=='tail')return d<27&&A.ph==0?A.tt-r.t+.08:9;if(A.k=='shake')return d<19&&A.ph==0?A.tt-r.t+.1:9;if(A.k=='stomp')return d<30&&A.ph==0?A.tt-r.t+Math.max(0,d-8)/36:9;return 9}
const threat=()=>{const h=hitIn();return h>1?0:1-h};
function draw(){const P=G.p,r=G.r,V=G.cam.V;CAMP=V.p;Rn.dyn_.n=Rn.sn=Rn.pn=Rn.rn=0;const M=RG.M;buildRex(M,rexS);rexS.headW=rexW(rexS.head);
  for(const c of G.chunks){const o=qrot(c.q,[0,-c.s[1]/2,0]);dynBox(c.p[0]+o[0],c.p[1]+o[1],c.p[2]+o[2],c.st,c.s[0],c.s[1],c.s[2],c.sd,c.q)}
  for(const b of G.bodies){if(hx(b.p,V.p)>330)continue;for(const q of b.big?TRK:CARP){const o=qrot(b.q,[q[0],q[1],q[2]]);dynBox(b.p[0]+o[0],b.p[1]+o[1],b.p[2]+o[2],q[3],q[4],q[5],q[6],b.sd,b.q)}}
  for(const l of G.leans){const q=quat(l.rx,l.a);for(const p of l.parts){const o=qrot(q,p);dynBox(l.piv[0]+o[0],l.piv[1]+o[1],l.piv[2]+o[2],p[3],p[4],p[5],p[6],p[7],q)}}
  for(const p of G.puffs){const k=p.t/p.l;puff(p.p,p.r,p.a*Math.min(1,p.t*7+.2)*(1-k)*(1-k*.3),p.fire,p.rot+p.t*.02)}
  for(const s of G.sparks){const k=1-s.t/s.l;streak(s.p,add(s.p,s.v,-.035-.01*s.w),s.w,s.c,k*k)}
  for(const a of G.arcs){const k=a.t/a.l,e=lerp3(a.a,a.b,Math.min(1,.35+k*3)),b=lerp3(a.a,a.b,Math.max(0,k*1.2-.3));streak(b,e,a.w*(1-k),a.c,1.4*(1-k));streak(b,e,a.w*.35*(1-k),[2,2,2],1.2*(1-k))}
  for(const b of G.bolts){let p=b.a;const n=11;for(let i=1;i<=n;i++){const q=lerp3(b.a,b.b,i/n);if(i<n){q[0]+=Math.sin(b.s+i*7.3)*4;q[2]+=Math.cos(b.s+i*5.1)*4}streak(p,q,.5*b.t/.28,[1.3,1.6,3],1,true);streak(p,q,.16,[3,3,3],1,true);p=q}}
  if(r.rage>.3&&r.hp>0&&G.stop<=0)for(let i=0;i<4;i++){const s=rexS.sph,a=s[rnd()*s.length|0],p=rexW(a.p),q=add(p,[rs1(-4,4),rs1(-2,5),rs1(-4,4)]),m=add(lerp3(p,q,.5),[rs1(-1.5,1.5),rs1(-1.5,1.5),rs1(-1.5,1.5)]);streak(add(p,[0,a.r*.8,0]),m,.09,[1.2,1.5,3],.9,true);streak(m,q,.06,[1.2,1.5,3],.9,true)}
  // 光剣の軌跡
  const co=P.gold>0?[1.5,.85,.2]:[.2,.85,1.4];for(let i=0;i<P.tr.length-1;i++){const a=P.tr[i],b=P.tr[i+1];if(!a.on||!b.on||len(sub(a.b,b.b))>12)continue;const x=Math.max(0,1-a.t*6),y=Math.max(0,1-b.t*6),c0=[...co,x*.15],c1=[...co,x*.8],d0=[...co,y*.15],d1=[...co,y*.8];ribTri(a.a,a.b,b.b,c0,c1,d1);ribTri(a.a,b.b,b.a,c0,d1,d0)}
  if(P.wire&&P.wire.e){const a=add(P.p,[0,2.2,0]);streak(a,P.wire.e,.05,hue(),1.4,true)}
  // ガードの光の盾
  if(P.guard){const B=hs.B,js=P.gT<.26&&!P.gLate,o=add(add(P.p,mul(B[1],1.3)),B[2],.95),C=js?C_GD:P.gS<35?C_RD:C_BL,h=P.gHit>0?1.8:1,R0=1.45+(P.gHit>0?.25:0);const pt=(a,q)=>add(add(o,mul(B[0],Math.cos(a)*q)),add(mul(B[1],Math.sin(a)*q),mul(B[2],-q*q*.18)));
    for(const q of[R0,R0*.62,R0*.28])for(let i=0;i<6;i++){const a=i*1.0472+.5236;streak(pt(a,q),pt(a+1.0472,q),(q==R0?.07:.035)*h,C,(js?1.3:.75)*h,true)}for(let i=0;i<6;i++){const a=i*1.0472+.5236;streak(pt(a,R0*.28),pt(a,R0),.03*h,C,.6*h,true)}}
  // 女神の翼と光輪
  if(P.gold>0&&P.goldOn||(G.cine&&G.cine.k=='awk'&&G.cine.t>.9)){const B=hs.B,o=add(add(P.p,mul(B[1],1.75)),B[2],-.25),fl=Math.sin(G.rt*5)*.12,k=Math.min(1,P.gold*1.5);for(const e of[-1,1])for(let i=0;i<8;i++){const a=.95-i*.21+fl*(1-i*.1),L=(3.3-i*.26)*(1+.05*Math.sin(G.rt*7+i)),x=mul(B[0],e*Math.cos(a)*L),q=add(add(o,x),add(mul(B[1],Math.sin(a)*L),mul(B[2],-.5-i*.05))),s=add(o,sub(q,o),.16);streak(s,q,.13,[1.4,.75,.16],.34*k);streak(s,q,.035,[1.8,1.3,.6],.45*k)}
    let p0=null;for(let i=0;i<=16;i++){const a=i/16*6.283,q=add(add(P.p,mul(B[1],2.75)),add(mul(B[0],Math.cos(a)*.34),mul(B[2],Math.sin(a)*.34-.08)));if(p0)streak(p0,q,.025,C_GD,.9,true);p0=q}}
  // 瓦礫の足場の目印
  if(G.lad)G.lad.steps.forEach((c,i)=>{if(i<G.lad.i)return;const n=i==G.lad.i,s=c.s[0]*.62;for(let k=0;k<4;k++){const a=k*1.5708+G.rt*2,b=a+1.5708,y=c.p[1]+c.s[1]*.5+.3;streak([c.p[0]+Math.sin(a)*s*1.4,y,c.p[2]+Math.cos(a)*s*1.4],[c.p[0]+Math.sin(b)*s*1.4,y,c.p[2]+Math.cos(b)*s*1.4],n?.14:.06,C_GD,n?1.5:.5,true)}});
  // 攻撃の予告
  const T=[],A=r.atk;if(G.mode=='play'&&A&&A.ph==0){const k=clamp(r.t/A.tt,0,1),f=fwd(A.yaw!=null?r.yaw:r.yaw);if(A.k=='bite')T.push([[r.p[0],r.p[2],25,.42],[4,k,f[0],f[2]]]);if(A.k=='leap')T.push([[A.to?A.to[0]:P.p[0],A.to?A.to[2]:P.p[2],13,0],[1,k*.5,0,0]]);if(A.k=='tail')T.push([[r.p[0],r.p[2],26,0],[1,k,0,0]]);if(A.k=='charge')T.push([[r.p[0],r.p[2],125,6.5],[2,k,f[0],f[2]]]);if(A.k=='shake')T.push([[r.p[0],r.p[2],19,0],[1,k,0,0]]);if(A.k=='stomp')T.push([[r.p[0]+f[0]*5,r.p[2]+f[2]*5,9,0],[1,k,0,0]])}
  if(G.mode=='play'&&A&&A.k=='leap'&&A.ph==1&&!A.w)T.push([[A.to[0],A.to[2],13,0],[1,.5+.5*clamp(r.t/.8,0,1),0,0]]);
  for(const w of G.waves)if(w.d)T.push([[w.p[0],w.p[2],w.r,2.6],[3,1,0,0]]);for(const z of G.zaps)if(z.t>0)T.push([[z.p[0],z.p[2],z.r,0],[1,1-z.t/z.m,0,0]]);
  const hd=project(rexS.headW),rg=G.ring?(()=>{const q=project(G.ring.p);return q[2]>0?[q[0],1-q[1],G.ring.t*1.7,1-G.ring.t/.7]:[0,0,0,0]})():[0,0,0,0];
  const mid=lerp3(P.p,r.p,clamp(.5,0,38/Math.max(hx(P.p,r.p),1))),cd=sub(add(P.p,[0,1.2,0]),V.p),cl=len(cd);
  render({cam:V,pal:G.pal,t:G.rt,flash:G.flash,craters:G.craters,tele:T,meshes:[{g:RG,p:r.p,yaw:r.yaw,rage:r.rage,hurt:r.hurt*.16},{g:HG,p:P.p,yaw:0,xr:G.mode=='play'&&!G.cine,gold:P.gold>0&&(P.goldOn||G.cine&&G.cine.t>.9)?1:0,hurt:P.hurt>.55?1:0}],focus:mid,shR:78,cut:G.mode=='play'&&!G.cine?cl:0,cutD:mul(cd,1/cl),
    blur:Math.min(.16,(P.rush||P.wire||P.dive||P.dash>0?.10:0)+G.shake*.03),slowF:G.stop>0?1:G.slow>0?.25:0,hitF:Math.max(G.hitF,G.mode=='play'&&!G.cine?threat()*.32:0,P.hp<25&&G.mode=='play'?.35+.15*Math.sin(G.rt*6):0),goldF:P.gold>0?1:0,ring:rg})}
