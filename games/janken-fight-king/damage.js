// 街の被害：窓・壁の穴・看板・自販機・道路。言葉が大きいほど広く、派手に壊れる
const TOWN_MAX={holes:12,debris:150};
class Town{
  constructor(world,fx){this.w=world;this.fx=fx;this.bayTex=new Uint8Array(512);this.q=1;this.reset()}
  reset(){this.t=0;this.yen=0;this.holes=[];this.deb=[];this.jobs=[];this.wave=null;this.sound=[];this.quake=0;this.sway=0;this.last=0;
    for(const b of this.w.bays){b.s=0;b.waved=false}this.bayTex=new Uint8Array(512);this.dirty=false;
    for(const p of this.w.parts)Object.assign(p,{st:0,hp:1,p:[...p.c],r:[0,0,0],v:[0,0,0],wv:[0,0,0],shake:0,ang:0,av:0,hang:0,waved:false,ph:Math.random()*6})}
  pay(man){this.yen+=man} // 単位は万円
  later(dt,fn){this.jobs.push([this.t+dt,fn])}
  // ── 飛び散るがれき。止まったものは試合が終わるまで道に残る
  chunk(p,n,num,size,col,force){num=Math.max(1,Math.round(num*this.q));const R=Math.random;
    for(let i=0;i<num;i++){if(this.deb.length>=TOWN_MAX.debris){let k=this.deb.findIndex(o=>o.rest);this.deb.splice(k<0?0:k,1)}
      const s=size*(.45+R()*.9);this.deb.push({p:[p[0]+(R()-.5)*size*3,Math.max(.1,p[1]+(R()-.5)*size*3),p[2]+(R()-.5)*size*3],v:[n[0]*force*(.4+R())+(R()-.5)*force*.7,R()*force*.55+.5,n[2]*force*(.4+R())+(R()-.5)*force*.7],
        ax:V.norm([R()-.5,R()-.5,R()-.5]),a:R()*6,w:(R()-.5)*18,s:[s,s*(.5+R()*.5),s*(.5+R()*.6)],c:col[i%col.length],rest:false})}}
  breakBay(b,amt){if(b.s>=1)return;const was=b.s;b.s=Math.min(1,b.s+amt);this.bayTex[b.id]=Math.round(b.s*255);this.dirty=true;
    if(was<.35&&b.s>=.35||b.s>=1&&was<.8){this.pay(b.f?18:42);const p=V.mad(b.c,b.n,.25);this.chunk(p,b.n,b.f?4:5,.12,[[.62,.78,.86],[.85,.93,.97],[.4,.55,.65]],4.5);
      this.fx.sparks(p,5,[.8,.92,1],6,.022);if(this.t-this.last>.05){this.last=this.t;this.sound.push([0,b.c[0]])}}}
  hole(p,n,r){if(this.holes.length>=TOWN_MAX.holes){let k=0;this.holes.forEach((h,i)=>{if(h[3]<this.holes[k][3])k=i});this.holes.splice(k,1)}
    this.holes.push([...p,r]);const road=n[1]>.5;this.pay(Math.round((road?380:300)*r*(1+r)));
    this.chunk(V.mad(p,n,.3),road?[0,1,0]:n,road?7:11,.2+r*.13,road?[[.13,.13,.14],[.2,.2,.21]]:[[.55,.5,.45],[.7,.66,.6],[.42,.24,.18]],road?4:5+r*3);
    this.fx.smoke(V.mad(p,n,.4),road?6:9,1+r,[.72,.66,.6],.5);this.fx.star(V.mad(p,n,.15),[1,.92,.7],.5+r*.8,.12);this.sound.push([1,p[0]])}
  // ── 看板や自販機に力を加える：弱いと揺れ、次に片側が外れ、強いと落ちる
  push(p,f,from){if(f<.08)return;p.shake=Math.min(1,p.shake+f);if(p.st===2)return;p.hp-=f*(p.k==='truck'?.45:.8);
    if(p.hp<=0){if(p.st===1){const q=this.pose(p).q;p.p=[...q]}p.st=2;p.t=0;const o=p.out,k=.8+f*1.6;this.pay(p.yen);p.v=[o[0]*2.2*k+(Math.random()-.5),p.k==='truck'?4.5+f*2:1.2+Math.random()*2*k,o[2]*2.2*k+(Math.random()-.5)];p.side=p.hinge?1:Math.random()<.5?-1:1;
      const e=V.mad(p.c,o,.3);this.chunk(e,o,3,.13,[[.3,.3,.32],[.75,.75,.75]],4);this.fx.sparks(e,10,[1,.8,.4],8);this.sound.push([0,p.c[0]])}
    else if(p.hp<.55&&p.st===0&&p.hinge){p.st=1;p.side=Math.random()<.5?-1:1;p.hang=.16+Math.random()*.2;this.pay(Math.round(p.yen*.4));this.fx.sparks(V.mad(p.c,p.out,.4),8,[1,.85,.5],7);this.sound.push([0,p.c[0]])}}
  shock(c,rad,pw){for(const b of this.w.bays){const d=V.len(V.sub(b.c,c)),f=pw*(1-d/rad);if(f>.12)this.later(d/38,()=>this.breakBay(b,f*(.55+Math.random()*.9)))}
    for(const p of this.w.parts){const d=V.len(V.sub(p.p,c)),f=pw*(1-d/rad);if(f>.08)this.later(d/38,()=>this.push(p,f*(.6+Math.random()*.6),c))}}
  // 言葉が当たった相手の後ろの建物に、威力が突き抜ける
  through(side,g,y){const k=g.w.k,nth=g.tw=(g.tw||0)+1,s=side?1:-1,R=Math.random,front=R()<.6,h=k==='X'?1.6+R()*6.5:1.8+R()*4.5;
    const p=front?[s*(9.9+R()*5.2),h,-5]:[s*9.2,h,-5.8-R()*7],n=front?[0,0,1]:[-s,0,0];
    if(k==='S'){const b=this.near(p);if(b)this.breakBay(b,.05);for(const q of this.w.parts)if(V.len(V.sub(q.p,p))<3)this.push(q,.09)}
    else if(k==='M'){const b=this.near(p);if(b)this.breakBay(b,.16);if(nth===1)for(const q of this.w.parts)if(V.len(V.sub(q.p,p))<5)this.push(q,.22)}
    else if(k==='L'&&nth>1){const b=this.near(p);if(b)this.breakBay(b,.22)}
    else if(k==='X'&&nth%2===0)this.shock(p,5,.45);
    else if(k==='L'){this.later(.05,()=>{this.hole(p,n,.42+R()*.2);this.quake=Math.max(this.quake,.22)});this.shock(p,5.5,.5)}
    else{this.later(.04+R()*.15,()=>{this.hole(p,n,.95+R()*.55);this.quake=Math.max(this.quake,.4);this.sway=Math.max(this.sway,1.2)});this.shock(p,9,.75)}}
  near(p){let m=9,o=null;for(const b of this.w.bays){const d=V.len(V.sub(b.c,p));if(d<m){m=d;o=b}}return o}
  clashStart(x){this.hole([x,0,0],[0,1,0],.3);this.sway=Math.max(this.sway,.35);for(const p of this.w.parts)p.shake=Math.max(p.shake,.35)}
  clash(x){this.hole([x,0,0],[0,1,0],1);this.shock([x,3,-3],16,.7);this.quake=.45;this.sway=1}
  shout(side,k){const x=side?4.2:-4.2;if(k==='X'){this.shock([x,2.5,-1],14,.45);this.sway=1.3;for(const p of this.w.parts)p.shake=Math.max(p.shake,.7)}else if(k==='L')for(const p of this.w.parts){const d=V.len(V.sub(p.p,[x,2.5,-1]));if(d<11)p.shake=Math.min(1,p.shake+.35*(1-d/11))}}
  // KO：飛んでいく体を追って、街の奥へ壊れていく
  ko(k,x){const i={S:0,M:1,L:2,X:3}[k];this.wave={range:[9,20,42,95][i],pw:[.35,.6,.85,1.25][i],z:0};if(i>1)this.hole([x*.8,0,-.6],[0,1,0],i>2?1.25:.8);this.quake=[.05,.15,.35,.6][i]}
  step(dt,koZ){this.t+=dt;this.sway*=Math.exp(-dt*1.9);if(this.jobs.length){const now=this.jobs.filter(j=>j[0]<=this.t);if(now.length){this.jobs=this.jobs.filter(j=>j[0]>this.t);for(const j of now)j[1]()}}
    const w=this.wave;if(w&&koZ!=null){w.z=Math.min(w.z,koZ-5,w.z-dt*14);for(const b of this.w.bays)if(!b.waved&&b.c[2]>w.z){b.waved=true;const f=w.pw*(1+b.c[2]/w.range);if(f>.1)this.breakBay(b,f*(.5+Math.random()*.8))}
      for(const p of this.w.parts)if(!p.waved&&p.p[2]>w.z){p.waved=true;const f=w.pw*(1+p.c[2]/w.range);if(f>0)this.push(p,f*(.6+Math.random()*.7))}}
    for(const p of this.w.parts){p.shake*=Math.exp(-dt*2.6);if(p.shake<.004)p.shake=0;
      if(p.st===1){const T=p.hang*p.side;p.av+=((T-p.ang)*70-p.av*3.2)*dt;p.ang+=p.av*dt}
      else if(p.st===2){p.t+=dt;p.v[1]-=15*dt;for(const i of [0,1,2])p.p[i]+=p.v[i]*dt;const T=p.lie,u=Math.min(1,p.t/.62),e=u*u*(3-2*u);for(const i of [0,1,2])p.r[i]=T[i]*p.side*e+(p.axis===i?p.ang*(1-e):0);
        const lo=p.rest*e+p.half*(1-e)+(Math.abs(p.p[0])>7&&p.p[2]<-3.2&&p.k!=='truck'?.14:0);if(p.p[1]<lo&&p.v[1]<0){p.p[1]=lo;const v=-p.v[1];p.v[1]=v>2.4&&p.t<2.5?v*.28:0;p.v[0]*=.45;p.v[2]*=.45;if(v>3){this.fx.smoke([p.p[0],.15,p.p[2]],5,1.1);this.chunk([p.p[0],.3,p.p[2]],[0,0,.4],3,.1,[[.7,.7,.7],[.3,.3,.32]],2.5);this.sound.push([1,p.p[0]]);this.quake=Math.max(this.quake,.09)}}
        const lx=6.9;if(p.k!=='truck'&&Math.abs(p.p[0])<lx&&p.p[2]>-3)p.p[2]=Math.min(p.p[2],-2.6)}}
    for(const o of this.deb){if(o.rest)continue;o.v[1]-=16*dt;for(const i of [0,1,2])o.p[i]+=o.v[i]*dt;o.a+=o.w*dt;const g=(Math.abs(o.p[0])>7&&o.p[2]<-3.2?.14:0)+o.s[1]*.28;
      if(o.p[1]<g){o.p[1]=g;if(Math.abs(o.v[1])<1.4){o.rest=true}o.v[1]*=-.3;o.v[0]*=.5;o.v[2]*=.5;o.w*=.4}}
  }
  // 片側の留め具だけで、ぶら下がった姿勢
  pose(p,add=0){const a=p.ang+add,h=p.hinge,x=h[0]*p.side,z=h[2]*p.side,r=[0,0,0],c=Math.cos(a),n=Math.sin(a);r[p.axis]=a;return{r,q:p.axis===0?[p.c[0],p.c[1]+z*n,p.c[2]+z-z*c]:[p.c[0]+x-x*c,p.c[1]-x*n,p.c[2]]}}
  mats(){const o=[];for(const p of this.w.parts){let r=p.r,q=p.p;if(p.st===0&&!p.shake){o.push(null);continue}
      const s=p.shake,t=this.t*34+p.ph;
      if(p.st===1){const o=this.pose(p,Math.sin(t)*.03*s);r=o.r;q=o.q}
      else if(p.st===0){r=[Math.sin(t)*.05*s,0,Math.cos(t*1.13)*.05*s];q=[p.c[0],p.c[1]+(p.k==='truck'?Math.abs(Math.sin(t*.4))*.22*s:0),p.c[2]]}
      const m=M4.trs(q,r[0],r[1],r[2],1),c=p.c;for(const i of [0,1,2])m[12+i]-=m[i]*c[0]+m[4+i]*c[1]+m[8+i]*c[2];o.push(m)}
    return o}
  snap(){if(this.dirty){this.bayTex=this.bayTex.slice();this.dirty=false}return{m:this.mats(),h:this.holes.map(h=>[...h]),b:this.bayTex,q:this.sway}}
  fill(D){const a=D.arr;let i=0;for(const o of this.deb){const s=Math.sin(o.a/2);a.set([...o.p,o.ax[0]*s,o.ax[1]*s,o.ax[2]*s,Math.cos(o.a/2),...o.s,...o.c],i);i+=13}D.n=i/13}
}
const yenText=m=>m<=0?'0円':m>=10000?`${Math.floor(m/10000)}億${m%10000?(m%10000).toLocaleString()+'万':''}円`:`${m.toLocaleString()}万円`;
