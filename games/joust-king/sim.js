"use strict";
// ===== ゲームの中身：固定 1/120 秒で進む決定論シミュレーション =====
// 同じ種と入力なら必ず同じ結果になるので、リプレイは「もう一度計算し直して別カメラで撮る」だけでよい。
const DT=1/120;
const LANCES=[
 {id:'gold',n:'王道の大長棒',d:'迷ったらこれ。素直に飛ぶ',shape:'cone',L:7,r:.16,pow:1,stab:1,risk:1,pitch:0,c:[.80,.06,.05],t:[.95,.62,.16],ty:11,need:0},
 {id:'spring',n:'バネパンチ棒',d:'大きくしなり、空高く打ち上げる',shape:'spring',L:6.4,r:.17,pow:.96,stab:.92,risk:.95,pitch:.42,c:[.62,.64,.70],t:[.85,.05,.05],ty:3,need:100},
 {id:'bamboo',n:'十一メートル竹',d:'長い。照準が安定し先に届く',shape:'bamboo',L:11,r:.13,pow:.86,stab:1.45,risk:.7,pitch:.04,c:[.28,.44,.10],t:[.55,.50,.16],ty:0,need:200},
 {id:'log',n:'破城の丸太',d:'重くて暴れる。当たれば最大威力',shape:'log',L:6,r:.27,pow:1.24,stab:.62,risk:1.15,pitch:-.05,c:[.40,.24,.12],t:[.5,.5,.55],ty:1,need:300},
 {id:'fish',n:'冷凍カジキ',d:'どこへ飛ぶか誰にも読めない',shape:'fish',L:7.4,r:.24,pow:1.08,stab:.8,risk:1,pitch:.1,c:[.10,.28,.50],t:[.72,.76,.80],ty:3,need:400}];
const FOES=[
 {n:'見習いポンコツ卿',s:'盾を動かせない',v:52,thr:.10,res:1,feint:0,sc:1,crest:0,pal:'day',c:[.12,.36,.16],m:[.62,.62,.64],coat:[.46,.30,.17]},
 {n:'青獅子レオン',s:'盾を一度だけ動かす',v:66,thr:.17,res:.95,feint:1,sc:1.02,crest:3,pal:'clear',c:[.04,.13,.55],m:[.66,.70,.80],coat:[.62,.60,.57]},
 {n:'黒騎士ガルド',s:'直前に盾を動かす',v:80,thr:.24,res:.90,feint:2,sc:1.08,crest:1,pal:'dusk',c:[.20,.02,.03],m:[.13,.13,.15],coat:[.035,.03,.03]},
 {n:'双角の巨人オーグ',s:'巨体。甘い当たりは効かない',v:72,thr:.33,res:.84,feint:2,sc:1.42,crest:1,pal:'storm',c:[.30,.12,.38],m:[.42,.33,.26],coat:[.16,.10,.07]},
 {n:'黄金王 JOUST KING',s:'最速。三度盾を動かす',v:104,thr:.32,res:.86,feint:3,sc:1.15,crest:4,pal:'gold',c:[.55,.04,.06],m:[1,.68,.20],coat:[.80,.76,.68]}];
// ハード：速く、硬く、盾をもう一度多く動かす
const foeAt=(i,t)=>{const f=FOES[i];return t?{...f,n:'真・'+f.n,s:'ハード。速く硬く、盾を'+(f.feint+1)+'度動かす',v:Math.min(125,f.v*1.2),thr:f.thr+.07,res:f.res*.9,feint:f.feint+1}:f};
const CHAOS=[{id:'moon',n:'月の重力',d:'重力が半分'},{id:'bounce',n:'スーパーボール',d:'地面で跳ね続ける'},{id:'titan',n:'相手が巨大化',d:'的は大きいが重い'},{id:'spring',n:'超バネ化',d:'どの棒も空高く飛ばす'},{id:'rush',n:'暴走馬',d:'両者の馬が制御不能の速さ'},{id:'ice',n:'氷の大地',d:'落ちてからが長い'},{id:'boom',n:'火薬まみれ',d:'相手の鎧が何度も爆発する'}];
const EVENTS={spring:['バネ大ジャンプ','相手を空高く打ち上げる'],clash:['相打ち','長棒の根元を突いて両者吹き飛ぶ'],horse:['馬だけがゴール','鞍を突いて騎士を置き去りにする'],giant:['規格外の巨大化','完璧な一撃でまれに長棒が巨大化'],domino:['石柱ドミノ','石柱を続けて倒す'],bell:['大鐘を鳴らす','鐘楼の鐘に騎士をぶつける'],self:['自分がぶっ飛ぶ','負けて吹き飛ばされる'],ride:['奇跡の再騎乗','吹き飛んだ相手が別の馬に着地'],mill:['風車ホームラン','風車に打ち返される'],tnt:['火薬樽で二段加速','赤い樽の爆発に乗る'],hay:['干し草にすっぽり','干し草の山に着地'],lake:['人間水切り','城の裏の湖で水を切る']};
const model=(kmh,l)=>({pow:clamp(kmh/120*100*l.pow,0,125),stab:clamp((110-.75*kmh)*l.stab,4,99),risk:clamp((.8*kmh-8)*l.risk,2,97)});
const GUARD={high:[.10,2.92],mid:[.12,2.44],low:[.12,1.96]};
class Match{
  constructor(c){ // c:{seed,lance,kmh,foe,mode,chaos,giant}
    this.c=c;this.r=rng(c.seed);World.reset();World.wind=.5;this.n=0;this.ph='ready';this.tt=0;this.t=0;
    const l=this.l=c.lance,F=this.F=c.foe,k=this.k=c.giant?1.75:1;this.gr=1;this.ch=c.chaos;this.L=l.L*(c.giant?1.45:1);
    this.sc=F.sc*(c.chaos=='titan'?1.7:1);this.g=c.chaos=='moon'?7:14;this.m=model(c.kmh,l);
    const ru=c.chaos=='rush'?1.35:1;this.V=c.kmh/3.6*ru;this.VE=F.v/3.6*ru;this.v=0;this.ve=0;this.pz=-82;this.ez=82;this.hz=this.ez;
    this.px=-1.2;this.ex=1.2;this.pp=.1;this.pe=.6;this.aim=[-.35+this.r()*.7,1.75+this.r()*.4];this.sw=0;this.sway=[0,0];this.up=0;this.thr=0;this.eth=0;this.back=0;this.eback=0;this.bend=0;this.ebend=0;this.bv=[0,1,0];this.hold=false;this.strike=null;
    const gs=['mid','low','high'];this.gu=gs[this.r()*2|0];this.gp=GUARD[this.gu].slice();this.fe=[];const fs=[[],[.55],[.5,13],[60,24,9],[70,38,19,8.5]][F.feint].slice();for(const d of fs)this.fe.push(d<1?30:d);
    this.bodies=[];this.dest=0;this.ev={};this.slow=0;this.out=null;this.z0=0;this.pv=0;this.log=[];this.silent=false;this.shot=0;this.blast=0;this.mile=0;this.delay=[];this.strayH=null;this.peak=0}
  emit(n,d){if(!this.silent&&this.on)this.on(n,d||{})}
  event(k){if(!this.ev[k]){this.ev[k]=1;this.emit('event',{k})}}
  get d(){return this.ez-this.pz-.5-this.L*this.gr}
  ts(){const p=this.ph;if(p=='charge'){const d=this.d;if(this.strike)return .5;return d>17?1:mix(this.c.easy?.10:.13,1,Math.pow(sstep(4,17,d),1.3))}if(p=='crush')return .5;if(p=='fly'||p=='end')return this.slow>0?.2:(this.ch=='moon'&&this.tt>1?2.1:this.dist>240?1.4:1.15);return 1}
  effAim(){return[this.aim[0]+this.sway[0],this.aim[1]+this.sway[1]]}
  start(){this.ph='charge';this.hold=true;this.emit('go')}
  step(inp){ // inp:[ax,ay,hold]
    const rd=DT/this.ts();this.n++;this.t+=DT;this.tt+=DT;if(this.slow>0)this.slow-=rd;const p=this.ph;
    if(p=='charge')this.charge(inp,rd);
    else if(p=='stop'){if(this.tt>.13){this.ph='crush';this.tt=0;this.emit('crush')}}
    else if(p=='crush')this.crush();
    else if(p=='pass'){this.run(1);this.back*=.985;this.eback*=.985;this.bend*=.94;this.ebend*=.94;if(this.tt>1.5){this.ph='end';this.tt=0;this.emit('end')}}
    else if(p=='fly'||p=='end'){this.run(p=='fly'?1:.6);this.back*=.97;this.bend*=.93;this.ebend*=.93;for(const b of this.bodies)this.body(b);this.world();
      if(p=='fly'){const b=this.bodies[0],m=Math.floor(b.dist/100);this.dist=b.dist;if(m>this.mile&&m<=9){this.mile=m;this.emit('mile',{m:m*100})}if(b.rest>.45||this.tt>17&&b.c[1]<2.2||this.tt>45){this.ph='end';this.tt=0;this.emit('end')}}}
    if(p=='stop'||p=='crush'||p=='pass'||p=='charge')this.world();
  }
  run(k){this.pz+=this.v*DT*k;this.ez-=this.ve*DT*k;this.pp+=DT*(.4+this.v*.115);this.pe+=DT*(.4+this.ve*.115);if(this.ph!='charge'){this.v*=.9925;if(this.ph!='pass')this.ve*=.9985;if(this.ez<-140||this.ez>140)this.ve*=.98;if(this.out&&this.out.self)this.v=Math.max(this.v,this.pz<88?14:0)}}
  charge(inp,rd){
    if(inp){this.aim[0]=clamp(inp[0],-1.3,1.3);this.aim[1]=clamp(inp[1],.9,3.6*Math.max(1,this.sc));if(this.hold&&!inp[2]&&!this.strike)this.release();else if(!this.strike)this.hold=!!inp[2]}
    this.v=Math.min(this.V,this.v+this.V*DT/1.7);this.ve=Math.min(this.VE,this.ve+this.VE*DT/1.9);this.run(1);
    this.up=Math.min(1,this.up+rd*1.5);this.sw+=rd;const A=(1-this.m.stab/100)*(this.c.easy?.24:.46),s=this.sw;this.sway=[(Math.sin(s*3.1+1)*.62+Math.sin(s*5.3)*.38)*A,(Math.sin(s*3.9)*.62+Math.sin(s*6.1+2)*.38)*A*.8];
    const d=this.d;while(this.fe.length&&d<this.fe[0]){this.fe.shift();const o=['high','mid','low'].filter(g=>g!=this.gu);this.gu=o[this.r()*2|0];this.emit('guard',{g:this.gu})}
    const G=GUARD[this.gu];for(let i=0;i<2;i++)this.gp[i]+=(G[i]-this.gp[i])*Math.min(1,rd*9);
    if(this.strike)this.thr=Math.min(1,this.thr+rd*9);if(this.strike&&this.strike.big)this.gr=Math.min(2.6,this.gr+rd*9);
    this.eth=sstep(9,1,d);if(d<=0)this.contact()}
  release(){const d=this.d;this.hold=false;if(d>15){this.emit('soon');return}
    const q=d>=.9&&d<=4.3?2:d>=.15&&d<=7.5?1:0,a=this.effAim();this.strike={d,q,a};if(q==2&&this.r()<.17){this.strike.big=1;this.event('giant')}this.emit('strike',{q,big:this.strike.big})}
  zone(a){const s=this.sc,x=a[0]/s,y=a[1]/s,ds=(cx,cy)=>Math.hypot(x-cx,y-cy),el=(cx,cy,rx,ry)=>Math.hypot((x-cx)/rx,(y-cy)/ry);
    if(ds(this.gp[0],this.gp[1])<.31)return['shield',.5];const h=ds(0,2.97);if(h<.33)return['head',1-h/.33*.5];if(ds(-.42,2.24)<.20)return['clash',1];
    const c=el(0,2.46,.44,.36);if(c<1)return['chest',1-c*.4];const l=el(0,1.88,.56,.36);if(l<1)return['saddle',1-l*.3];if(Math.min(c,l)<1.65||h<.6)return['graze',.6];return['miss',0]}
  contact(){const st=this.strike,R=this.r();let[z,pr]=st?this.zone(st.a):['none',0];const q=st?st.q:0;
    const zm={head:1.06,chest:.86,saddle:.6,shield:.36,graze:.26,clash:.8,miss:0,none:0}[z],hx=st?st.a[0]:0;
    let H=zm*(.82+.18*pr)*[.5,.92,1.16][q]*(.42+.62*(this.c.kmh/120))*this.l.pow*this.F.res*(this.c.giant?1.22:1)*(st&&st.big?1.3:1);if(this.ch=='titan')H*=.88;if(this.ch=='rush')H*=1.12;
    const o=this.out={z,q,H,hx,win:false,self:false,draw:false};
    if(z=='clash'){o.win=true;o.both=true;this.event('clash')}
    else if(H>this.F.thr)o.win=true;
    else if(R*100<this.m.risk+(z=='none'||z=='miss'?22:0))o.self=true;else o.draw=true;
    this.z0=this.ez;this.gz=this.pz;this.bv=norm([this.r()-.5,o.win?1:-.6,0]);this.ph='stop';this.tt=0;this.emit('hit',o)}
  crush(){const k=this.tt/.30,o=this.out;this.v*=.975;this.ve*=.975;this.pz+=this.v*DT*.12;this.ez-=this.ve*DT*.12;const e=Math.sin(Math.min(1,k)*Math.PI*.55);
    const sp=this.l.shape=='spring'||this.ch=='spring'||this.sp;if(o.win){this.bend=e*this.L*this.gr*(sp?.30:.15);this.eback=e}if(o.self||o.both){this.ebend=e*1.0;this.back=e}if(o.draw){this.eback=e*.55;this.back=e*.6;this.bend=e*.5;this.ebend=e*.5}
    if(k>=1){this.tt=0;if(o.draw){this.ph='pass';this.v=this.V*.5;this.ve=this.VE*.6;this.emit('draw');return}this.ph='fly';this.launch()}}
  launch(){const o=this.out,R=this.r,l=this.l;this.v=this.V*.6;this.ve=this.VE*.75;let v=22+36*o.H,p={head:.74,chest:.60,saddle:1.36,shield:.44,graze:.5,clash:.72}[o.z]??.62;p+=l.pitch;
    if(o.win){if(o.z=='saddle'){v*=.42;this.event('horse');p=1.30}else{const s=l.shape=='spring'?R()<.55:R()<.10;if(this.ch=='spring'||s){p=1.13;v*=1.12;this.event('spring')}if(l.shape=='fish'){p=clamp(p+(R()-.4)*.8,.4,1.35);v*=.85+R()*.45}}
      let yaw=-o.hx*.10+(R()-.5)*.07;if(o.z!='saddle')[v,yaw]=this.direct(v,Math.min(p,1.4),yaw,1);this.addBody('foe',v,p,yaw,1);this.bodies[0].ride=o.z!='saddle'&&R()<.15;if(this.ch=='boom')this.blast=3}
    if(o.self||o.both){let vv=26+this.F.v*.16+R()*14+this.c.kmh*.08,pp=.62+R()*.3,yw=(R()-.5)*.1;[vv,yw]=this.direct(vv,pp,yw,-1);this.addBody('me',vv,pp,yw,-1);if(o.self)this.event('self')}
    this.emit('launch',{o})}
  // 演出係：自然な着地点の近くに面白い物があれば、初速を最大12%だけ寄せる
  direct(v,p,yaw,dir){if(this.r()>.68)return[v,yaw];const c=Math.cos(p),T=Math.tan(p),x0=dir>0?this.ex:this.px,o=[];for(const t of World.targets){if(t.s!=dir)continue;const z=Math.max(5,t.z-this.z0*dir),h=2.5+z*T-t.y;if(h<=0)continue;const w=Math.sqrt(this.g*z*z/(2*c*c*h));if(Math.abs(w/v-1)<.12){const y=Math.atan2(t.x-x0,z);if(Math.abs(y)<.16)for(let i=t.k=="bell"||t.k=="mill"||t.k=="lake"?4:1;i--;)o.push([w,y])}}return o.length?o[this.r()*o.length|0]:[v,yaw]}
  meO(){return[this.px,0,this.pz]}foeO(){return[this.ex,0,this.ez]}
  pose(who){const me=who=='me',h={ph:me?this.pp:this.pe,amp:clamp((me?this.v:this.ve)/16,0,1),t:this.t};const J=riderPose(h,me?{lean:this.up*.9-this.back,back:this.back,up:this.up,thr:this.thr,guard:[.28,2.40]}:{lean:.8-this.eback,back:this.eback,up:1,thr:this.eth*.5,guard:this.gp});const B=yawB(me?0:Math.PI,me?1:this.sc),O=me?this.meO():this.foeO();return J.map(j=>bx(B,O,j))}
  addBody(who,v,p,yaw,dir){const P=this.pose(who),R=this.r,V=[Math.sin(yaw)*Math.cos(p)*v,Math.sin(p)*v,Math.cos(yaw)*Math.cos(p)*v*dir],c=lerp3(P[0],P[1],.5),w=[-dir*(4+R()*5),(R()-.5)*5,(R()-.5)*4];
    const b={who,p:P,q:P.map(a=>{const u=add(V,cross(w,sub(a,c)));return add(a,u,-DT)}),L:BONES.map(([i,j])=>len(sub(P[i],P[j]))),dir,x0:c[0],z0:c[2],dist:0,rest:0,c,V,b:0,skip:0,sink:0,mill:0,air:0};this.bodies.push(b);return b}
  setV(b,V,spin=0){const w=[(this.r()-.5)*spin,(this.r()-.5)*spin,(this.r()-.5)*spin];for(let i=0;i<15;i++){const u=add(V,cross(w,sub(b.p[i],b.c)));b.q[i]=add(b.p[i],u,-DT)}b.V=V}
  scaleV(b,k,ky=k){for(let i=0;i<15;i++){const p=b.p[i],q=b.q[i];q[0]=p[0]-(p[0]-q[0])*k;q[1]=p[1]-(p[1]-q[1])*ky;q[2]=p[2]-(p[2]-q[2])*k}b.V=[b.V[0]*k,b.V[1]*ky,b.V[2]*k]}
  body(b){
    if(b.riding){this.riding(b);return}
    const G=this.g*DT*DT,P=b.p,Q=b.q,rs=this.ch=='bounce'?.93:.52,fr=this.ch=='ice'?.998:this.ch=='bounce'?.996:.968;
    for(let i=0;i<15;i++){const p=P[i],q=Q[i];for(let k=0;k<3;k++){const v=(p[k]-q[k])*.9997;q[k]=p[k];p[k]+=v-(k==1?G:0)}}
    for(let n=0;n<4;n++)for(let i=0;i<BONES.length;i++){const[a,c]=BONES[i],p=P[a],q=P[c],x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,s=(d-b.L[i])/d*.5;p[0]+=x*s;p[1]+=y*s;p[2]+=z*s;q[0]-=x*s;q[1]-=y*s;q[2]-=z*s}
    let touch=0,imp=0;const az=Math.abs(b.c[2]),lake=az>391&&az<431&&Math.abs(b.c[0])<68;
    if(!lake)for(let i=0;i<15;i++){const p=P[i],q=Q[i],r=i==2?.2:.11;if(p[1]<r){const vy=p[1]-q[1];imp=Math.max(imp,-vy/DT);p[1]=r;q[1]=r+(vy<-.006?vy*rs:0);q[0]=p[0]-(p[0]-q[0])*fr;q[2]=p[2]-(p[2]-q[2])*fr;touch++}}
    const c=lerp3(P[0],P[1],.5);b.V=mul(sub(c,b.c),1/DT);b.c=c;const V=b.V,sp=len(V);b.dist=Math.hypot(c[0]-b.x0,c[2]-b.z0);this.peak=Math.max(this.peak,c[1]);b.b-=DT;
    if(lake&&c[1]<.15){this.event('lake');const vh=Math.hypot(V[0],V[2]);if(vh>12&&b.skip<7&&!b.sink){b.skip++;this.setV(b,[V[0]*.84,Math.min(12,Math.abs(V[1])*.45+3.5),V[2]*.84],6);this.emit('splash',{p:c,k:1})}else{if(!b.sink){b.sink=1;this.emit('splash',{p:c,k:2.4})}this.scaleV(b,.93,.80);for(let i=0;i<15;i++)P[i][1]+=.004;b.rest+=DT*.6}}
    else if(touch){if(imp>7&&b.b<0){b.b=.12;
        if(b.ride&&b.dist>45&&sp>9&&az<385){b.ride=false;b.riding={t:0,ph:0,v:Math.max(16,Math.abs(V[2])*.7),x:c[0],z:c[2],b:null};this.stray=b.riding;this.event('ride');this.slow=.7;this.emit('ride');return}
        this.emit('thud',{p:c,v:imp});this.setV(b,[V[0],V[1],V[2]].map((x,i)=>i==1?Math.abs(x)*rs*.8:x*.9),8);if(this.blast>0&&b.who=='foe'){this.blast--;this.emit('boom',{p:c});this.event('tnt');this.shove(c,5,V);this.setV(b,[V[0]*.6,17,Math.sign(b.dir)*Math.max(18,Math.abs(V[2]))],14)}}
      if(sp<1.3)b.rest+=DT}
    if(sp>1.5||c[1]>1.2&&!b.sink)b.rest=b.sink?b.rest:0;if(c[1]>1.2&&sp<1.5){b.hang=(b.hang||0)+DT;if(b.hang>1)b.rest=1}else b.hang=0;
    // 風車
    for(const m of World.mills)if(m.s==b.dir&&!b.mill&&Math.hypot(c[0]-m.x,c[1]-m.y,c[2]-m.s*m.z)<6.2&&sp>8){b.mill=1;World.wind=11;this.event('mill');this.slow=.5;this.dest++;this.emit('bang',{p:c,v:2});this.setV(b,[-3,23,b.dir*Math.max(24,Math.abs(V[2])*.95)],22)}
    if(sp>.5)this.collide(b)}
  collide(b){const S=World.side[b.dir],c=b.c,az=Math.abs(c[2]);let V=b.V,sp=len(V);
    for(const e of S){const pz=Math.abs(e.p0[2]);if(pz<az-14)continue;if(pz>az+14)break;if(e.st)continue;
      const dx=Math.max(Math.abs(c[0]-e.p[0])-e.h[0]*.92,0),dy=Math.max(Math.abs(c[1]-e.p[1])-e.h[1]*.92,0),dz=Math.max(Math.abs(c[2]-e.p[2])-e.h[2]*.92,0);if(dx*dx+dy*dy+dz*dz>.42)continue;
      if(e.bell){e.st=2;e.sw=1;this.event('bell');this.dest++;this.slow=.7;this.emit('bell',{p:e.p});this.setV(b,[V[0]*.4+(c[0]>e.p[0]?3:-3),13,V[2]*.72],16);return}
      if(e.hay){this.hit(e,V,0);this.event('hay');this.emit('hay',{p:c});const k=sp>38?.45:.14;this.scaleV(b,k,.2);return}
      if(e.tnt){this.explode(e);return}
      if(sp<4){const s=Math.sign(c[2]-e.p[2])||-b.dir;for(let i=0;i<15;i++){b.p[i][2]+=s*.03;b.q[i][2]=b.p[i][2]}b.rest+=DT*.5;continue}
      this.hit(e,V,0);const k={wall:.94,tower:.92,slab:.93,house:.84,tent:.93,mill:.88,stall:.95}[e.k]||.977;this.scaleV(b,k,V[1]<0?k*.8:k);V=b.V;sp=len(V);
      this.emit('bang',{p:c.slice(),v:clamp(sp/40,.3,1.2),k:e.k})}}
  hit(e,V,ch){if(e.st)return;if(e.tnt&&ch>=0&&ch<9){this.explode(e);return}
    if(e.dom){this.tip(e);return}
    const L=e.g?World.groups[e.g].filter(x=>!x.st&&x.sg==e.sg):[e],R=this.r;this.dest++;const u=Math.min(len(V),46);
    for(const x of L){x.st=1;x.ch=ch;const d=sub(x.p,[e.p[0],Math.max(0,e.p[1]-1),e.p[2]]),f=.32+R()*.38;x.v=[V[0]*f+(R()-.5)*u*.35+d[0],Math.abs(V[1])*.22+R()*u*.28+2+d[1]*.4,V[2]*f+(R()-.5)*u*.16];x.w=[(R()-.5)*11,(R()-.5)*8,(R()-.5)*11];if(x.r>1.5)x.w=mul(x.w,.35);World.act.push(x)}
    if(e.up&&!e.up.st)this.delay.push({e:e.up,t:.12+R()*.16,V:[V[0]*.25,-1,V[2]*.25]});
    if(World.act.length>150){const x=World.act.shift();x.st=4}}
  tip(e){if(e.st)return;e.st=3;e.wv=.9;this.dest++;const c=e.dom.c=(e.dom.n==this?e.dom.c||0:0)+1;e.dom.n=this;World.act.push(e);if(c==5)this.event('domino')}
  shove(p,r,V){for(const e of World.side[Math.sign(p[2])||1]){if(e.st)continue;const d=sub(e.p,p),l=len(d);if(l>r+e.r)continue;if(e.tnt)this.delay.push({e,t:.10+this.r()*.12,x:1});else if(!e.bell)this.hit(e,add(mul(norm(d),20),[0,8,0]),1)}}
  explode(e){if(e.st)return;e.st=4;e.vis=0;World.put(e);this.dest++;this.emit('boom',{p:e.p.slice()});this.shove(e.p,5.5);
    for(const b of this.bodies)if(!b.riding&&len(sub(b.c,e.p))<7.5){this.event('tnt');const V=b.V;this.setV(b,[V[0]*.5+(this.r()-.5)*4,Math.min(27,Math.max(18,V[1]+16)),b.dir*Math.min(48,Math.abs(V[2])*.75+15)],16)}}
  riding(b){const r=b.riding,az=Math.abs(r.z);r.t+=DT;r.v=Math.min(27,r.v+DT*9);r.z+=b.dir*r.v*DT;r.x*=1-DT*.6;r.ph+=DT*(.4+r.v*.115);const J=riderPose({ph:r.ph,amp:1,t:this.t},{lean:.2,up:1}),B=yawB(b.dir>0?0:Math.PI,1),O=[r.x,0,r.z];b.p=J.map(j=>bx(B,O,j));b.q=b.p.map(a=>a.slice());const c=lerp3(b.p[0],b.p[1],.5);b.V=[0,0,b.dir*r.v];b.c=c;b.dist=Math.hypot(c[0]-b.x0,c[2]-b.z0);b.rest=0;
    for(const e of World.side[b.dir]){const z=Math.abs(e.p0[2]);if(z<az-6)continue;if(z>az+6)break;if(!e.st&&!e.bell&&Math.abs(e.p[0]-r.x)<e.h[0]+.8&&Math.abs(e.p[2]-r.z)<e.h[2]+1.2&&e.p[1]-e.h[1]<3){if(e.tnt){r.t=9;this.explode(e);break}this.hit(e,[0,6,b.dir*r.v*1.2],0);this.emit('bang',{p:e.p.slice(),v:.6,k:e.k})}}
    if(r.t>2.1||az>380&&az<436){b.riding=null;r.free=1;this.setV(b,[(this.r()-.5)*4,15,b.dir*r.v*1.05],14);this.emit('buck',{p:c})}}
  world(){
    if(this.stray&&this.stray.free){const s=this.stray;s.v*=.992;s.z+=this.bodies[0].dir*s.v*DT;s.ph+=DT*(.4+s.v*.115)}
    for(let i=this.delay.length;i--;){const d=this.delay[i];if((d.t-=DT)<0){this.delay.splice(i,1);if(d.x)this.explode(d.e);else this.hit(d.e,d.V,2)}}
    World.wind+=(.5-World.wind)*DT*.5;for(const m of World.mills){m.a=(m.a||0)+World.wind*DT;for(const e of m.bl){if(e.st)continue;const a=(m.a||0)+e.blade*Math.PI/2;e.p=[m.x,m.y+Math.cos(a)*4.3,m.s*m.z+Math.sin(a)*4.3];e.q=qa(1,0,0,a);World.put(e)}}
    for(const t of World.targets)if(t.k=='bell'){const e=t.e||(t.e=World.props.find(x=>x.bell&&x.sg==t.s&&x.p0[0]==t.x&&Math.abs(Math.abs(x.p0[2])-t.z)<1));if(e.sw>0){e.ang+=DT;e.sw=Math.max(0,1-e.ang/7);const a=Math.sin(e.ang*4.2)*.75*e.sw*e.sg;e.q=qa(1,0,0,-a);e.p=[e.p0[0],e.p0[1]+2.3*(1-Math.cos(a)),e.p0[2]+Math.sin(a)*2.3];World.put(e)}}
    const A=World.act,g=this.g;for(let i=A.length;i--;){const e=A[i];
      if(e.st==3){e.wv+=(Math.sin(e.ang)*7+1.1)*DT;e.ang+=e.wv*DT;const nx=e.dom[e.di+1];if(nx&&!nx.st&&e.ang>.40)this.tip(nx),this.emit('clack',{p:e.p,i:e.di});const mx=nx?1.24:1.57;if(e.ang>=mx){e.ang=mx;e.st=4;A.splice(i,1);this.emit('slab',{p:e.p})}const a=e.ang,s=e.ds,z=e.p0[2]+s*.35;e.p=[e.p0[0],2.7*Math.cos(a)+.35*Math.sin(a),z+s*(2.7*Math.sin(a)-.35*Math.cos(a))];e.q=qm(qa(1,0,0,s*a),e.q0);World.put(e);continue}
      if(e.st!=1){A.splice(i,1);continue}
      const v=e.v,p=e.p,w=e.w;v[1]-=g*DT;p[0]+=v[0]*DT;p[1]+=v[1]*DT;p[2]+=v[2]*DT;const wl=len(w);if(wl>.02)e.q=qm(qa(w[0]/wl,w[1]/wl,w[2]/wl,wl*DT),e.q);
      const gr=Math.min(e.h[0],e.h[1],e.h[2])*.55+e.r*.28;if(p[1]<gr){p[1]=gr;if(v[1]<0)v[1]*=-.34;v[0]*=.93;v[2]*=.93;w[0]*=.92;w[1]*=.92;w[2]*=.92;if(Math.hypot(v[0],v[1],v[2])<.9){e.rl++;if(e.rl>20){e.st=4;A.splice(i,1)}}}
      const sp=Math.hypot(v[0],v[1],v[2]);if(sp>7&&e.ch<2&&(this.n+i)%5==0)for(const o of World.side[e.sg]){const z=Math.abs(o.p0[2]),az=Math.abs(p[2]);if(z<az-5)continue;if(z>az+5)break;if(o.st||o.bell||o.hay)continue;const dx=Math.max(Math.abs(p[0]-o.p[0])-o.h[0],0),dy=Math.max(Math.abs(p[1]-o.p[1])-o.h[1],0),dz=Math.max(Math.abs(p[2]-o.p[2])-o.h[2],0);if(dx*dx+dy*dy+dz*dz<e.r*e.r*.6){this.hit(o,mul(v,.7),e.ch+1);v[0]*=.7;v[2]*=.7}}
      World.put(e)}}
}
