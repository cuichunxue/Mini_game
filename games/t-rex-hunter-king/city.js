"use strict";
// ===== 街：72mごとの街区。中央は交差点広場。建物は1棟ずつ壊せる =====
// 形: 0ガラス 1コンクリ 2金属 4雑居 5無地 6看板 7車体 8屋根 9高架 11航空灯 12解体予定 13車の窓
const CELL=72,R_=3,BOUND=250;
const STR=12;                                  // 1個あたり: xyz,形 / 幅高奥,種 / 回転
function quat(ax,an){const s=Math.sin(an/2);return[ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(an/2)]}
function qmul(a,b){return[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]}
function qrot(q,v){const t=[q[1]*v[2]-q[2]*v[1]+q[3]*v[0],q[2]*v[0]-q[0]*v[2]+q[3]*v[1],q[0]*v[1]-q[1]*v[0]+q[3]*v[2]];return[v[0]+2*(q[1]*t[2]-q[2]*t[1]),v[1]+2*(q[2]*t[0]-q[0]*t[2]),v[2]+2*(q[0]*t[1]-q[1]*t[0])]}
const City={main:null,bld:[],back:null,trees:null,carSeeds:[],total:0};
function makeCity(seed){
  const R=rng(seed),rr=(a,b)=>a+R()*(b-a),A=[],B=[],T=[],cars=[];City.bld=[];City.total=0;
  let cur=null;
  const box=(x,y,z,sx,sy,sz,st,sd=R())=>{if(cur)cur.idx.push(A.length/STR);A.push(x,y,z,st,sx,sy,sz,sd,0,0,0,1)};
  const bld=(x,z,sx,sz,h,st,demo)=>{
    const b=cur={x,z,hx:sx/2,hz:sz/2,h,st,demo,idx:[],alive:true,seed:R(),val:demo?0:sx*sz*Math.sqrt(h)};City.bld.push(b);City.total+=b.val;
    const s=demo?12:st;
    if(!demo&&h>48&&R()<.55){box(x,0,z,sx,h*.72,sz,s,b.seed);box(x,h*.72,z,sx*.76,h*.28,sz*.76,s,b.seed)}else box(x,0,z,sx,h,sz,s,b.seed);
    if(demo){box(x-sx*.3,h,z,1.2,9,1.2,5);box(x-sx*.3+7,h+9,z,18,1,1,5);box(x-sx*.3,h+9,z,1.4,1.6,1.4,11)}
    else{for(let k=0;k<2+R()*2;k++){const a=rr(2,sx*.28);box(x+rr(-.3,.3)*sx,h,z+rr(-.3,.3)*sz,a,rr(1.6,4),rr(2,sz*.28),5)}
      if(h>40)box(x+sx*.3,h,z+sz*.3,1,2,1,11);
      if(s==4||s==1){for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]])if(R()<.62){const sh=rr(7,Math.min(20,h*.6)),sy=rr(5,Math.max(5.5,h-sh-1));
          if(R()<.6){if(dx)box(x+dx*(sx/2+1),sy,z+rr(-.35,.35)*sz,1.8,sh,.6,6);else box(x+rr(-.35,.35)*sx,sy,z+dz*(sz/2+1),.6,sh,1.8,6)}
          else{const w=rr(6,12),k=rr(3.5,6.5);if(dx)box(x+dx*(sx/2+.25),sy,z,.5,k,Math.min(w,sz*.8),6);else box(x,sy,z+dz*(sz/2+.25),Math.min(w,sx*.8),k,.5,6)}}
        if(R()<.4){const w=rr(9,15);if(R()<.5)box(x,h+1.6,z+(R()<.5?-1:1)*sz*.4,w,rr(5,8),.7,6);else box(x+(R()<.5?-1:1)*sx*.4,h+1.6,z,.7,rr(5,8),w,6)}}
      else if(h>30&&R()<.5){const e=R()<.5?-1:1;box(x+e*(sx/2+.25),h*.62,z,.5,rr(9,14),sz*.7,6)}}
    cur=null;return b};
  const demoAt=new Set(['1,0','-1,1','0,-1','-1,-1','2,1','0,2','-2,0','1,-2']);
  for(let j=-R_;j<=R_;j++)for(let i=-R_;i<=R_;i++){
    if(!i&&!j)continue;const x=i*CELL,z=j*CELL,near=Math.max(Math.abs(i),Math.abs(j)),k=R();
    if(demoAt.has(i+','+j)){const e=near==1?-1:1;bld(x-Math.sign(i||1)*11,z,22,40,rr(30,40),1,true);
      bld(x+Math.sign(i||1)*12,z-11,20,20,rr(20,34),4);bld(x+Math.sign(i||1)*12,z+11,20,20,rr(18,30),4);continue}
    if((i==3&&j==-1)||(i==-3&&j==2)){for(let q=0;q<14;q++)T.push(x+rr(-19,19),rr(4,6),z+rr(-19,19),rr(3,4.6));continue}  // 公園
    if(k<.24)bld(x,z,rr(34,42),rr(34,42),near==1?rr(44,62):rr(55,105),R()<.7?0:2);
    else if(k<.5){const v=R()<.5;for(const e of[-1,1])bld(x+(v?e*12:0),z+(v?0:e*12),v?20:42,v?42:20,rr(28,near==1?46:70),[0,1,2,4][R()*4|0])}
    else for(const a of[-1,1])for(const b of[-1,1])bld(x+a*11.7,z+b*11.7,rr(19,21.5),rr(19,21.5),rr(15,near==1?30:44),R()<.7?4:R()<.5?1:0)}
  // 街灯と街路樹
  for(let j=-R_;j<=R_+1;j++)for(let k=-21;k<=21;k++){const c=j*CELL-36,p=k*12;const m=Math.abs(mod(p+36,72)-36);if(m>21)continue;
    for(const e of[-1,1]){if(Math.abs(c+e*11)<40&&Math.abs(p)<40)continue;
      if(k&1){T.push(p,4.2,c+e*11.3,rr(1.7,2.3));A.push(p,0,c+e*11.3,5,.35,3.4,.35,R(),0,0,0,1);T.push(c+e*11.3,4.2,p,rr(1.7,2.3));A.push(c+e*11.3,0,p,5,.35,3.4,.35,R(),0,0,0,1)}
      else for(const[a,b,dx,dz]of[[p,c+e*11.3,0,-e],[c+e*11.3,p,-e,0]]){A.push(a,0,b,5,.22,8,.22,.1,0,0,0,1,a+dx*1.2,8,b+dz*1.2,14,dx?2.4:.5,.18,dz?2.4:.5,.1,0,0,0,1)}}}
  // 車
  for(let j=-R_;j<=R_+1;j++)for(let k=0;k<9;k++){const c=j*CELL-36,p=rr(-245,245),e=R()<.5?-1:1;if(Math.abs(mod(p+36,72)-36)>30)continue;const o=c+e*(R()<.5?2.6:7);
    cars.push([p,o,e>0?Math.PI/2:-Math.PI/2],[-o,p,e>0?0:Math.PI])}
  City.carSeeds=cars.filter(c=>Math.hypot(c[0],c[1])>20).map(c=>[...c,R(),R()<.14]);
  // 遠景（壊れない）
  const bx=(x,y,z,a,h,b,st)=>B.push(x,y,z,st,a,h,b,R(),0,0,0,1);
  for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){if(Math.max(Math.abs(i),Math.abs(j))<=R_)continue;const x=i*CELL,z=j*CELL,d=Math.hypot(i,j);
    if(Math.abs(x-TOWER[0])<60&&Math.abs(z-TOWER[2])<60)continue;
    if(d<12&&R()<.45){const h=rr(60,d<8?170:230);bx(x,0,z,rr(30,42),h,rr(30,42),[0,0,2,1][R()*4|0]);if(h>120)bx(x,h,z,1.6,3,1.6,11)}
    else for(const a of[-1,1])for(const b of[-1,1]){const h=rr(16,d<9?60:36);bx(x+a*11.7,0,z+b*11.7,rr(18,22),h,rr(18,22),R()<.6?4:1);if(d<6&&R()<.4)bx(x+a*11.7,h,z+b*11.7-10*Math.sign(z),rr(8,14),rr(4,8),.8,6)}}
  City.main0=new Float32Array(A);City.back0=new Float32Array(B);const T3=[];for(let i=0;i<T.length;i+=4){const[x,y,z,s]=T.slice(i,i+4);T3.push(x,y+s*.35,z,s*.78);for(let k=0;k<3;k++){const a=k*2.1+x;T3.push(x+Math.sin(a)*s*.55,y-s*.15+k*.25,z+Math.cos(a)*s*.55,s*rr(.55,.7))}}City.tree0=new Float32Array(T3);
}
const TOWER=[-420,0,560];
function twr(y){return y<120?36*Math.pow(1-y/333,1.75)+3:Math.max(1.3,36*Math.pow(1-y/333,1.75)+1.2)}function buildTower(M){const lv=[];for(let y=0;y<=250;y+=y<64?16:y<150?14:17)lv.push(y);
  for(let i=0;i<lv.length-1;i++){const y0=lv[i],y1=lv[i+1],a=twr(y0),b=twr(y1),m=(i/2|0)%2?9:8,r=Math.max(.3,1.15-y0/260);
    const c=(w,k)=>[[-w,-w],[w,-w],[w,w],[-w,w]][k&3];
    for(let k=0;k<4;k++){const p=c(a,k),q=c(b,k),p2=c(a,k+1),q2=c(b,k+1),A=[p[0],y0,p[1]],B=[q[0],y1,q[1]],C=[p2[0],y0,p2[1]],D=[q2[0],y1,q2[1]];
      M.beam(A,B,r,m);if(y0>=64){M.beam(A,D,r*.45,m);M.beam(C,B,r*.45,m);M.beam(B,D,r*.5,m)}
      else{const ia=add(lerp3(A,C,.24),[0,0,0]),ib=lerp3(B,D,.24),ja=lerp3(A,C,.76),jb=lerp3(B,D,.76);M.beam(ia,ib,r*.5,m);M.beam(ja,jb,r*.5,m);M.beam(A,ib,r*.4,m);M.beam(ia,B,r*.4,m);M.beam(C,jb,r*.4,m);M.beam(ja,D,r*.4,m);if(y1>=64)M.beam(B,D,r,m)}}}
  M.tube([[0,117,0],[0,118,0],[0,130,0],[0,131,0]],[1,21,21,1],[1,21,21,1],4,9,[1,0,1]);M.tube([[0,121,0],[0,126,0]],[21.4,21.4],[21.4,21.4],4,10,[1,0,1]);
  M.tube([[0,222,0],[0,223,0],[0,230,0],[0,231,0]],[1,7,7,1],[1,7,7,1],8,9,[1,0,0]);
  for(let k=0;k<5;k++)M.beam([0,250+k*17,0],[0,267+k*17,0],1.9-k*.33,k%2?9:8)}
