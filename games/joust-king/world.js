"use strict";
// ===== 競技場と、吹き飛び先の世界（前後 ±z の両側に同じ密度で置く） =====
const qa=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const QY=a=>qa(0,1,0,a),Q0=[0,0,0,1];
const C_={wood:[.42,.25,.12],dk:[.24,.14,.07],stone:[.52,.49,.44],red:[.62,.05,.04],blue:[.05,.14,.46],gold:[.95,.62,.16],straw:[.80,.58,.20],tile:[.50,.17,.08],white:[.84,.80,.70],green:[.10,.24,.06],iron:[.5,.5,.55],bronze:[.78,.47,.16]};
const World={stat:[],props:[],B:{},groups:{},targets:[],mills:[],dom:[]};
World.build=()=>{
  const W=World,st={},R=rng(77);
  const S=(m,p,s,q,c,ty,sd=R())=>{const key=m+'|'+Math.floor(p[2]/64);(st[key]||(st[key]=[])).push(...p,ty,...s,sd,...q,...c,0)};
  // --- 観客席 ---
  const shirts=[[.55,.08,.07],[.08,.16,.45],[.75,.55,.12],[.70,.66,.56],[.15,.32,.14],[.35,.18,.08],[.42,.10,.32]];
  for(const e of[-1,1]){
    for(let r=0;r<6;r++)for(const z of[-72,-24,24,72])S('box',[e*(16.6+r*1.5),.55+r*.42,z],[1.5,1.1+r*.84,46.6],Q0,r%2?C_.wood:[.36,.21,.10],1);
    S('box',[e*15.4,.75,0],[.25,1.5,192],Q0,C_.dk,1);for(let z=-94;z<96;z+=6)S('box',[e*15.22,.85,z+3],[.06,1.05,5.6],QY(0),(z/6|0)%2?C_.red:C_.blue,13);
    for(let r=0;r<6;r++)for(let z=-94;z<95;z+=1.12){if(Math.abs(Math.abs(z)-48)<1.3||Math.abs(z)<1.2||R()<.09)continue;const h=.92+R()*.2;S('man',[e*(16.5+r*1.5+R()*.3),1.1+r*.84,z+R()*.4],[1,h,1],QY(-e*Math.PI/2),shirts[R()*7|0],15)}
    // 天幕と柱、旗
    for(let z=-94;z<=95;z+=11.75){S('cyl',[e*25.6,5.2,z],[.28,10.4,.28],Q0,C_.dk,1);S('cyl',[e*16.1,4.6,z],[.2,9.2,.2],Q0,C_.dk,1);
      S('cyl',[e*16.1,10.4,z],[.09,3.2,.09],Q0,C_.gold,3);S('box',[e*16.1,11.1,z+1.1],[2.2,1.3,.05],QY(-Math.PI/2),(z/11.75|0)%2?C_.red:C_.blue,13)}
    for(let i=0;i<16;i++)S('box',[e*20.8,9.7,-88+i*11.75],[10.2,.14,11.6],qa(0,0,1,e*.12),i%2?C_.red:C_.white,13);
    S('box',[e*16.0,8.75,0],[.08,.9,190],Q0,C_.gold,12);
    S('box',[e*26.4,5,0],[.3,10,192],Q0,C_.dk,1);
    // 競技場の門の塔
    for(const s of[-1,1]){S('cyl',[e*15.6,6,s*100],[5.4,12,5.4],Q0,C_.stone,2);S('cone',[e*15.6,14.4,s*100],[6.6,5,6.6],Q0,C_.tile,5);S('box',[e*18.5,1.6,s*98],[9,3.2,.5],Q0,C_.wood,1);S('cyl',[e*15.6,18.2,s*100],[.1,3,.1],Q0,C_.gold,3);S('box',[e*15.6+1.2,18.8,s*100],[2.4,1.2,.05],Q0,C_.red,13)}
  }
  // 中央の仕切り（ティルト）
  for(let z=-66;z<66;z+=4){S('box',[0,.62,z+2],[.10,.95,3.96],Q0,(z/4|0)%2?C_.red:C_.white,0);S('cyl',[0,.65,z],[.16,1.3,.16],Q0,C_.dk,1)}
  S('box',[0,1.14,0],[.2,.12,132],Q0,C_.gold,1);
  // 両側の遠景：木立・丘の砦・距離旗
  for(const s of[-1,1]){
    for(let i=0;i<150;i++){const z=108+Math.pow(R(),.8)*760,x=(R()<.5?-1:1)*(40+R()*190+Math.max(0,z-300)*.05);if(z>198&&z<306&&Math.abs(x)<66)continue;const h=6+R()*7;S('cyl',[x,h*.22,s*z],[.6,h*.44,.6],Q0,C_.dk,1);S('sph',[x,h*.66,s*z],[h*.62,h*.8,h*.62],QY(R()*6),[.10+R()*.09,.20+R()*.09,.05],6);if(i%2)S('sph',[x+h*.22,h*.5,s*z+h*.12],[h*.45,h*.5,h*.45],Q0,[.09,.18,.045],6)}
    for(let d=50;d<=900;d+=50){for(const e of[-1,1]){S('cyl',[e*9,2.6,s*d],[.14,5.2,.14],Q0,C_.dk,1);S('box',[e*9+.95,4.5,s*d],[1.9,1.1,.05],Q0,d%100?C_.blue:C_.red,13)}}
    // 城（奥に高くそびえる本丸）
    for(const e of[-1,1]){S('cyl',[e*48,11,s*200],[11,22,11],Q0,C_.stone,2);S('cone',[e*48,26,s*200],[13.5,9,13.5],Q0,C_.tile,5);S('box',[e*54,5,s*252],[3,10,100],Q0,C_.stone,2);for(let z=206;z<300;z+=5)S('box',[e*54,10.6,s*z],[3,1.4,2.4],Q0,C_.stone,2)}
    S('box',[38,17,s*282],[24,34,24],Q0,C_.stone,2);for(const a of[-1,1])for(const b of[-1,1]){S('cyl',[38+a*12,21,s*282+b*12],[8,42,8],Q0,C_.stone,2);S('cone',[38+a*12,48,s*282+b*12],[10,13,10],Q0,[.16,.22,.36],5)}S('cone',[38,42,s*282],[26,17,26],Q0,[.16,.22,.36],5);
  }
  for(const s of[-1,1]){for(let i=0;i<3400;i++){const u=R(),z=u<.36?102+R()*92:u<.58?306+R()*82:436+R()*230,x=(R()<.5?-1:1)*(3.4+Math.pow(R(),1.5)*30),h=.28+R()*.42;S('grs',[x,0,s*z],[.7+R()*.7,h,.7+R()*.7],QY(R()*6),R()<.10?[.50,.44,.16]:[.14+R()*.10,.24+R()*.09,.05],17)}
    for(let i=0;i<260;i++){const u=R(),z=u<.5?102+R()*92:436+R()*200,x=(R()<.5?-1:1)*(4+R()*20);S('sph',[x,.34+R()*.2,s*z],[.11,.08,.11],Q0,[[.85,.08,.06],[.95,.75,.1],[.9,.88,.95]][R()*3|0],0)}
    for(let i=0;i<240;i++){const z=R()*96,x=(R()-.5)*25;if(R()<.5)S('sph',[x,.02,s*z],[.10+R()*.12,.07,.09+R()*.1],QY(R()*6),[.42,.36,.28],2);else S('box',[x,.012,s*z],[.02,.012,.22+R()*.25],QY(R()*6),[.75,.58,.25],0)}
    for(let i=0;i<34;i++){const e=R()<.5?-1:1;S('sph',[e*(14.2+R()*.6),.12,s*R()*94],[.5+R()*.7,.28,.6+R()*.8],QY(R()*6),[.62,.46,.18],14)}}
  for(const key in st){const d=st[key],b=Rn.batch(key.split('|')[0],new Float32Array(d),false),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<d.length;i+=16){const r=Math.hypot(d[i+4],d[i+5],d[i+6])/2+1;for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],d[i+k]-r);hi[k]=Math.max(hi[k],d[i+k]+r)}}b.c=lerp3(lo,hi,.5);b.R=len(sub(hi,lo))/2;W.stat.push(b)}

  // --- 壊せるもの ---
  const P=W.props;let gid=0;
  const A=(k,m,p,s,c,ty,o={})=>{const q=o.q||Q0,e={k,m,p0:p,s,q0:q,c,ty,sd:R(),g:o.g||0,r:o.r||Math.max(.35,(s[0]+s[1]+s[2])/6),h:[s[0]/2,s[1]/2,s[2]/2],soft:o.soft||0,...o};P.push(e);if(e.g)(W.groups[e.g]||(W.groups[e.g]=[])).push(e);return e};
  for(const s of[-1,1]){const Z=z=>s*z;
    const crate=(x,z,y=0,a=1)=>A('crate','box',[x,y+a/2,Z(z)],[a,a,a],C_.wood,1,{q:QY(R()*.5)}),barrel=(x,z,y=0)=>A('barrel','brl',[x,y+.55,Z(z)],[.85,1.1,.85],[.38,.22,.10],1),tnt=(x,z)=>A('tnt','brl',[x,.65,Z(z)],[1,1.3,1],[.85,.06,.03],0,{tnt:1});
    const tent=(x,z,c,r=3)=>{const g=++gid;A('tent','cyl',[x,1.2,Z(z)],[r*2,2.4,r*2],c,13,{g,r});A('tent','cone',[x,3.7,Z(z)],[r*2.35,2.7,r*2.35],c,13,{g,r:1.6});A('tent','cyl',[x,5.6,Z(z)],[.1,1.5,.1],C_.gold,3,{g,r:.4});A('tent','box',[x+.6,6,Z(z)],[1.2,.7,.05],c,13,{g,r:.5})};
    const hay=(x,z,k=1)=>{A('hay','cyl',[x,1.3*k,Z(z)],[5.5*k,2.6*k,5.5*k],C_.straw,14,{hay:1,r:2.7*k});A('hay','cone',[x,3.4*k,Z(z)],[5.7*k,1.9*k,5.7*k],C_.straw,14,{hay:1,r:1.4*k});W.targets.push({k:'hay',s,x,z,y:2*k})};
    const pile=(x,z,n)=>{for(let y=0;y<n;y++)for(let i=0;i<n-y;i++)crate(x+(i-(n-y-1)/2)*1.08,z,y*1.01)};
    const stall=(x,z,c)=>{const g=++gid;A('stall','box',[x,.6,Z(z)],[3,1.2,1.4],C_.wood,1,{g});A('stall','box',[x,3,Z(z)],[3.6,.12,2.6],c,13,{g,r:1.2,q:qa(1,0,0,.16)});for(const a of[-1,1])A('stall','cyl',[x+a*1.5,1.5,Z(z)+.9],[.12,3,.12],C_.dk,1,{g,r:.5});for(let i=0;i<4;i++)A('fruit','sph',[x-1+i*.65,1.42,Z(z)],[.45,.45,.45],i%2?[.75,.12,.05]:[.85,.55,.08],0,{g})};
    const house=(x,z,c)=>{const g=++gid,w=7,d=8;A('house','box',[x,2.2,Z(z)],[w,4.4,d],c,16,{g,r:3.2});for(const a of[-1,1])A('house','box',[x+a*2.05,5.6,Z(z)],[.3,5.3,d+1],C_.tile,5,{g,r:2,q:qa(0,0,1,a*.86)});A('house','box',[x+1.6,7,Z(z)+1.5],[.9,2.6,.9],C_.stone,2,{g,r:.8})};
    const domino=(x,z,n,c)=>{const row=[];for(let i=0;i<n;i++){const e=A('slab','box',[x+Math.sin(i*.35)*1.6,2.7,Z(z+i*2.7)],[2.6,5.4,.7],c,2,{dom:row,di:i,ds:s,r:1.6});row.push(e)}W.dom.push(row);W.targets.push({k:'domino',s,x,z:z-.2,y:3})};
    // 場内の端：樽と木箱の山
    for(let x=-9;x<=9;x+=6)pile(x,93+Math.abs(x)*.3,3);for(let i=0;i<8;i++)barrel(-11+i*3.1,96.5);
    // 野営地
    tent(-12,112,C_.red);tent(12,115,C_.blue);tent(-13,128,C_.white,2.6);tent(13,131,C_.gold,3.4);hay(-3.5,120,.9);domino(3.5,134,13,[.56,.53,.48]);
    stall(-9,142,C_.red);stall(-10,151,C_.blue);stall(11,146,C_.gold);pile(-6,160,4);tnt(1,176);tnt(-2.6,178);tnt(4,179);for(let i=0;i<7;i++)barrel(8+R()*6,155+i*3.4);tent(-13,172,C_.gold);hay(9,186,.8);
    W.targets.push({k:'tnt',s,x:1,z:176,y:.8});
    // 城壁：石を1つずつ積む
    const g0=gid+1;gid+=60;for(let r=0;r<7;r++)for(let i=0;i<30;i++){const x=(i-14.5)*2.6+(r%2?1.3:0);if(Math.abs(x)>42||(r==6&&i%2))continue;A('wall','box',[x,.75+r*1.5,Z(200)],[2.56,1.48,2],C_.stone,2,{col:s*100+i,row:r,r:.95})}
    // 鐘楼
    const bt=(x,z)=>{for(let y=0;y<6;y++)for(const a of[-1,1])for(const b of[-1,1])A('tower','box',[x+a*1.7,1.25+y*2.5,Z(z)+b*1.7],[3.3,2.46,3.3],[.60,.56,.48],2,{col:s*1000+z*4+(a>0?1:0)+(b>0?2:0),row:y,r:1.7});
      for(const a of[-1,1])for(const b of[-1,1])A('tower','box',[x+a*2.9,18.4,Z(z)+b*2.9],[.7,6.8,.7],C_.dk,1,{r:1});const g=++gid;A('tower','cone',[x,24.6,Z(z)],[9.4,5.6,9.4],C_.tile,5,{g,r:2.4});A('bell','bell',[x,18.6,Z(z)],[4.8,5,4.8],C_.bronze,3,{bell:1,r:2.5});W.targets.push({k:'bell',s,x,z,y:18.6})};
    bt(-7,236);pile(9,222,3);pile(0,246,4);for(let i=0;i<9;i++)barrel(-16+i*3.6,262+R()*8);stall(-14,256,C_.blue);stall(13,250,C_.red);tnt(5,272);tnt(8,274);hay(-8,284);domino(0,212,9,[.48,.46,.44]);
    // 裏の城壁（低い）
    for(let r=0;r<4;r++)for(let i=0;i<30;i++){const x=(i-14.5)*2.6+(r%2?1.3:0);if(Math.abs(x)>42||(r==3&&i%2))continue;A('wall','box',[x,.75+r*1.5,Z(301)],[2.56,1.48,2],C_.stone,2,{col:s*300+i,row:r,r:.95})}
    // 村
    house(-13,318,[.80,.72,.56]);house(13,322,[.72,.62,.46]);house(-12,338,[.78,.70,.60]);house(14,344,[.80,.66,.44]);tnt(0,330);tnt(3,331.5);pile(-2,346,3);domino(-3,352,14,[.62,.55,.42]);
    W.targets.push({k:'tnt',s,x:0,z:330,y:.8});
    // 風車
    {const x=11,z=366;for(let y=0;y<5;y++)A('mill','cyl',[x,1.7+y*3.4,Z(z)],[7.4-y*.7,3.4,7.4-y*.7],C_.white,16,{r:2.4,col:s*7000,row:y});A('mill','cone',[x,19,Z(z)],[5,4.2,5],C_.tile,5,{r:1.6});const bl=[];for(let i=0;i<4;i++)bl.push(A('blade','box',[x-5,17,Z(z)],[.25,8,2.0],C_.white,13,{blade:i,r:1}));W.mills.push({s,x:x-5,y:17,z,bl});W.targets.push({k:'mill',s,x:x-5,z,y:17})}
    W.targets.push({k:'lake',s,x:0,z:412,y:0});
    for(let i=0;i<7;i++)barrel(-9+i*3,384+R()*3);
    // 湖の先
    hay(5,446,1.2);hay(-8,458);domino(0,470,16,[.55,.52,.47]);bt(9,528);pile(-6,520,4);tnt(0,545);tnt(2.5,546);house(-13,560,[.76,.68,.52]);house(12,575,[.8,.7,.5]);hay(0,598,1.3);
    for(let d=620;d<900;d+=40){hay((R()-.5)*16,d,1);pile((R()-.5)*18,d+16,3);tnt((R()-.5)*8,d+25)}
  }
  // バッチに割り当て
  const n={};for(const e of P){e.i=n[e.m]=(n[e.m]??-1)+1;e.sg=Math.sign(e.p0[2])}
  for(const m in n)W.B[m]=Rn.batch(m,new Float32Array((n[m]+1)*16),true);W.batches=Object.values(W.B);
  const cols={};for(const e of P)if(e.col!=null)(cols[e.col]||(cols[e.col]=[])).push(e);for(const k in cols)cols[k].sort((a,b)=>a.row-b.row).forEach((e,i,a)=>e.up=a[i+1]);
  P.sort((a,b)=>Math.abs(a.p0[2])-Math.abs(b.p0[2]));W.side={1:P.filter(e=>e.sg>0),'-1':P.filter(e=>e.sg<0)};
  W.reset();
};
World.put=e=>{const b=World.B[e.m],d=b.data,o=e.i*16;d[o]=e.p[0];d[o+1]=e.p[1];d[o+2]=e.p[2];d[o+3]=e.ty;d[o+4]=e.s[0]*e.vis;d[o+5]=e.s[1]*e.vis;d[o+6]=e.s[2]*e.vis;d[o+7]=e.sd;d[o+8]=e.q[0];d[o+9]=e.q[1];d[o+10]=e.q[2];d[o+11]=e.q[3];d[o+12]=e.c[0];d[o+13]=e.c[1];d[o+14]=e.c[2];b.dirty=true};
World.reset=()=>{for(const e of World.props){e.p=e.p0.slice();e.q=e.q0;e.st=0;e.v=null;e.w=null;e.vis=1;e.rl=0;e.ch=0;e.ang=0;e.sw=0;World.put(e)}World.act=[];World.wind=.5;for(const m of World.mills)m.a=0;for(const t of World.targets)t.e=null};
