"use strict";
// ===== 毎フレーム骨格から組み立てるメッシュ =====
class MeshBuf{
  constructor(n){this.v=new Float32Array(n*9);this.n=0;this.ix=[];this.fixed=false;this.B=null;this.O=[0,0,0]}
  vert(p,q,u,w,m){const a=this.v,i=this.n++*9,B=this.B,O=this.O;
    if(B){const[x,y,z]=p,[k,l,n]=q,[X,Y,Z]=B;for(let j=0;j<3;j++){a[i+j]=O[j]+X[j]*x+Y[j]*y+Z[j]*z;a[i+3+j]=X[j]*k+Y[j]*l+Z[j]*n}}
    else{a[i]=p[0]+O[0];a[i+1]=p[1]+O[1];a[i+2]=p[2]+O[2];a[i+3]=q[0];a[i+4]=q[1];a[i+5]=q[2]}a[i+6]=u;a[i+7]=w;a[i+8]=m}
  tri(...k){if(!this.fixed)this.ix.push(...k)}
  tube(pts,rx,ry,seg,m,up=[0,1,0],sq=1){const b=this.n,N=pts.length;let L=0; // sq<1で角ばった断面
    for(let i=0;i<N;i++){const t=norm(sub(pts[Math.min(i+1,N-1)],pts[Math.max(i-1,0)])),s=norm(cross(t,up)),u=cross(s,t);if(i)L+=len(sub(pts[i],pts[i-1]));
      for(let k=0;k<=seg;k++){const a=k/seg*6.28318;let c=Math.cos(a),d=Math.sin(a);const n=[s[0]*c+u[0]*d,s[1]*c+u[1]*d,s[2]*c+u[2]*d];
        if(sq!=1){c=Math.sign(c)*Math.pow(Math.abs(c),sq);d=Math.sign(d)*Math.pow(Math.abs(d),sq)}const X=c*rx[i],Y=d*ry[i];
        this.vert([pts[i][0]+s[0]*X+u[0]*Y,pts[i][1]+s[1]*X+u[1]*Y,pts[i][2]+s[2]*X+u[2]*Y],n,k/seg,L,m)}}
    for(let i=0;i<N-1;i++)for(let k=0;k<seg;k++){const q=b+i*(seg+1)+k;this.tri(q,q+seg+1,q+1,q+1,q+seg+1,q+seg+2)}}
  up(a,b){return Math.abs(norm(sub(b,a))[1])>.85?[0,0,1]:[0,1,0]}
  cone(a,b,r,m,seg=5){this.tube([a,b],[r,.01],[r,.01],seg,m,this.up(a,b))}
  beam(a,b,r,m){this.tube([a,b],[r,r],[r,r],4,m,this.up(a,b))}
  limb(a,b,r,m,seg=8){const n=r.length;this.tube(r.map((_,i)=>lerp3(a,b,i/(n-1))),r,r,seg,m,this.up(a,b))}
  ell(c,r,m,nu=10,nv=12,face){const b=this.n;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const t=i/nu*Math.PI,a=j/nv*6.28318,n=[Math.sin(t)*Math.sin(a),Math.cos(t),Math.sin(t)*Math.cos(a)];
      const chin=n[1]<0?1+n[1]*.24:1,p=[c[0]+n[0]*r[0]*chin,c[1]+n[1]*r[1],c[2]+n[2]*r[2]];this.vert(p,norm([n[0]/r[0],n[1]/r[1],n[2]/r[2]]),face?(n[2]>-.1?n[0]*chin:3):j/nv,face?n[1]:i/nu,m)}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=b+i*(nv+1)+j;this.tri(q,q+nv+1,q+1,q+1,q+nv+1,q+nv+2)}}
}
function ik(a,b,l1,l2,pole){let d=sub(b,a),L=len(d)||.001;const M=(l1+l2)*.999;if(L>M){d=mul(d,M/L);b=add(a,d);L=M}
  const f=mul(d,1/L),x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(l1*l1-x*x,0)),p=norm(sub(pole,mul(f,dot(pole,f))));return[add(add(a,f,x),p,h),b]}
// 節点列をなめらかに補間
function spline(P,n){const o=[],N=P.length-1;for(let i=0;i<=n;i++){const t=i/n*N,k=Math.min(t|0,N-1),f=t-k,a=P[Math.max(k-1,0)],b=P[k],c=P[k+1],d=P[Math.min(k+2,N)];
  o.push(b.map((v,j)=>.5*(2*v+(c[j]-a[j])*f+(2*a[j]-5*v+4*c[j]-d[j])*f*f+(3*v-a[j]-3*c[j]+d[j])*f*f*f)))}return o}

// ===== 馬・騎士・長棒 =====
// 色の番号: 0毛並み 1たてがみ 2ひづめ 3馬衣(紋章) 4鎧 5金具 6羽根飾り 7黒 8長棒 9長棒の先 10陣羽織 11革 12盾 13目
const TAU=6.28318,yawB=(y,s=1)=>{const c=Math.cos(y)*s,n=Math.sin(y)*s;return[[c,0,-n],[0,s,0],[n,0,c]]};
const bx=(B,O,p)=>[O[0]+B[0][0]*p[0]+B[1][0]*p[1]+B[2][0]*p[2],O[1]+B[0][1]*p[0]+B[1][1]*p[1]+B[2][1]*p[2],O[2]+B[0][2]*p[0]+B[1][2]*p[1]+B[2][2]*p[2]];
// h:{ph 歩調, amp 走りの大きさ, t}
function horsePose(h){const bob=Math.sin(h.ph*TAU+.6)*.085*h.amp,pit=Math.sin(h.ph*TAU+2.0)*.075*h.amp,c=Math.cos(pit),s=Math.sin(pit);
  return(x,y,z)=>{const Y=y-1.4;return[x,1.4+Y*c+z*s+bob,z*c-Y*s]}}
function buildHorse(M,h){
  M.n=0;const f=horsePose(h),A=h.amp,ph=h.ph,t=h.t;
  const tu=(P,seg,m,up)=>{const R=spline(P,Math.round(P.length*2.2));M.tube(R.map(r=>f(r[0],r[1],r[2])),R.map(r=>Math.max(.004,r[3])),R.map(r=>Math.max(.004,r[4])),seg,m,up)};
  tu([[0,1.5,-1.13,.06,.09],[0,1.5,-1.02,.28,.34],[0,1.5,-.72,.38,.45],[0,1.43,-.2,.39,.46],[0,1.42,.3,.37,.47],[0,1.5,.65,.34,.47],[0,1.62,.88,.24,.40]],14,0);
  const nd=Math.sin(ph*TAU+1.2)*.09*A,N=[[0,1.62,.62,.22,.40],[0,1.86,.95,.18,.33],[0,2.16+nd*.4,1.22,.135,.25],[0,2.42+nd,1.40,.115,.19],[0,2.54+nd,1.5,.10,.15]];tu(N,12,0,[0,.6,-.8]);
  tu(N.slice(1).map(p=>[p[0],p[1],p[2],p[3]*1.13,p[4]*1.1]),12,3,[0,.6,-.8]);
  // 頭
  const hd=(y,z)=>[0,2.5+nd+y,1.46+z],H=[[...hd(.05,-.04),.12,.16],[...hd(-.05,.12),.15,.21],[...hd(-.24,.28),.12,.16],[...hd(-.42,.42),.10,.125],[...hd(-.52,.49),.10,.11],[...hd(-.58,.53),.02,.03]];tu(H,10,0,[0,.7,.7]);
  tu([[...hd(.12,.04),.09,.03],[...hd(.06,.24),.125,.035],[...hd(-.16,.40),.095,.03],[...hd(-.34,.52),.04,.02]],8,4,[0,.6,.8]);
  M.cone(f(...hd(.03,.2)),f(...hd(.34,.62)),.05,5,7);
  for(const e of[-1,1]){const E=f(e*.07,2.56+nd,1.45);M.cone(E,add(E,[e*.03,.19,-.03-A*.05]),.045,0,5);M.ell(f(e*.14,2.42+nd,1.63),[.022,.026,.03],13,4,6)}
  // たてがみ・尾
  const mw=Math.sin(ph*TAU)*.05*A;M.tube([0,1,2,3,4,5].map(i=>{const k=i/5;return f(0,mix(2.62+nd,2.0,k)+.03,mix(1.4,.78,k)-.06-A*.06*(1-Math.abs(k-.4)))}),[.03,.045,.05,.05,.045,.02],[.05,.12,.14+mw,.14,.12,.03],6,1,[0,.6,-.8]);
  const tl=[];for(let i=0;i<7;i++){const k=i/6;tl.push(f(Math.sin(t*3+k*2)*.10*k,1.62-k*k*mix(.95,.42,A)+Math.sin(ph*TAU-k*2.5)*.09*A*k,-1.06-k*mix(.3,.82,A)))}M.tube(tl,[.05,.07,.10,.11,.10,.07,.01],[.05,.07,.10,.12,.11,.08,.01],7,1);
  // 脚：左右前後の位相差で襲歩
  const legs=[[-.21,1.32,-.76,0,-1],[.21,1.32,-.76,.10,-1],[-.19,1.27,.62,.46,1],[.19,1.27,.62,.58,1]];
  for(const[x,y,z,o,k]of legs){const a=(ph+o)*TAU,hip=f(x,y,z),st=k>0?.68:.74,lift=Math.max(0,Math.sin(a));const foot=[x*1.05,.13+lift*.46*A,z+(k>0?.05:-.12)+Math.cos(a)*st*A];
    const an=add(foot,[0,.20-lift*.05*A,-.05*A*lift]);const[kn,an2]=ik(hip,an,k>0?.55:.62,k>0?.56:.60,[0,.05,k>0?1:-1]);
    M.limb(add(hip,[0,.12,0]),kn,k>0?[.17,.155,.115,.098]:[.24,.20,.135,.10],0,8);M.limb(kn,an2,[.10,.078,.068,.085],0,7);M.limb(an2,foot,[.085,.08,.105],0,7);M.limb(add(foot,[0,.02,0]),add(foot,[0,-.12,.05]),[.10,.125],2,8)}
  // 馬衣：背から垂れる布
  {const nu=22,nv=28,P=[],q0=M.n;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,z=mix(-1.14,1.0,u),v=j/nv*2-1,e=Math.sign(v)||1,q=Math.abs(v),w=.41*Math.pow(Math.max(0,1-Math.pow(Math.abs(u-.5)*2,5)),.5)+.05,top=mix(1.98,2.0,u)-Math.pow(Math.abs(u-.5)*2,6)*.08;let x,y;
      if(q<.40){const a=q/.40*1.5;x=Math.sin(a)*w*1.05;y=top-(1-Math.cos(a))*.46}else{const k=(q-.40)/.60,wv=(Math.sin(z*8.5+ph*TAU+e)*.085+Math.sin(z*17+e*2-ph*TAU)*.032)*k*(.45+A*.9);x=w*1.05+.10*k*k+wv;y=top-.46-k*(.80+.055*Math.cos(z*12.5))+Math.max(0,Math.sin(ph*TAU+z*2))*.07*k*A}
      P.push([f(e*x,y,z-(q>.4?(q-.4)*.32*A:0)),z*.55,(top-y+x*.4)*.75,q])}
    const at=(i,j)=>P[clamp(i,0,nu)*(nv+1)+clamp(j,0,nv)][0];
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=P[i*(nv+1)+j];let n=norm(cross(sub(at(i+1,j),at(i-1,j)),sub(at(i,j+1),at(i,j-1))));const o=[p[0][0],p[0][1]-1.4,0];if(dot(n,o)<0)n=mul(n,-1);M.vert(p[0],n,p[1],p[2],3)}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=q0+i*(nv+1)+j;M.tri(q,q+nv+1,q+1,q+1,q+nv+1,q+nv+2)}
    for(const j of[0,nv]){const H=[];for(let i=0;i<=nu;i++)H.push(at(i,j));M.tube(H,H.map(()=>.024),H.map(()=>.030),5,5)}}
  // 手綱・はみ・鼻先
  for(const e of[-1,1]){M.tube([f(e*.10,2.02+nd,1.90),f(e*.24,2.05+nd*.6,1.35),f(e*.22,2.16,.75),f(e*.12,2.34,.36)],[.013,.014,.014,.012],[.022,.024,.024,.02],5,11);M.ell(f(e*.11,2.02+nd,1.90),[.03,.045,.045],5,4,7);M.ell(f(e*.055,1.985+nd,2.02),[.022,.026,.018],7,4,6);M.tube([f(e*.40,1.95,-.02),f(e*.47,1.6,.06),f(e*.47,1.24,.10)],[.014,.014,.014],[.03,.03,.03],4,11);M.tube([f(e*.38,1.20,.10),f(e*.54,1.20,.10)],[.05,.05],[.02,.02],5,5)}
  // 鞍
  tu([[0,2.02,-.50,.10,.05],[0,2.04,-.36,.25,.07],[0,2.02,-.08,.24,.05],[0,2.06,.16,.18,.06],[0,2.10,.24,.05,.03]],10,11);M.tube([f(-.2,2.12,-.44),f(0,2.26,-.48),f(.2,2.12,-.44)],[.05,.06,.05],[.05,.06,.05],6,5);
}
// 関節: 0腰 1胸 2頭 3左肩 4左肘 5左手 6右肩 7右肘 8右手 9左股 10左膝 11左足 12右股 13右膝 14右足
const BONES=[[0,1],[1,2],[1,3],[1,6],[3,4],[4,5],[6,7],[7,8],[0,9],[0,12],[9,10],[10,11],[12,13],[13,14],[3,6],[9,12],[3,0],[6,0],[3,2],[6,2],[1,9],[1,12],[9,3],[12,6]];
// r:{lean, guard:[x,y], lanceUp, back}
function riderPose(h,r){const f=horsePose(h),ln=r.lean||0,bk=r.back||0,J=[];
  const P=[0,2.16,-.14],C=[0,2.62-Math.abs(ln)*.05,-.10+ln*.22-bk*.42],Hh=[0,2.99-bk*.05,-.03+ln*.34-bk*.66];
  J[0]=f(...P);J[1]=f(...C);J[2]=f(...Hh);J[3]=f(.27,C[1]+.05,C[2]+.05);J[6]=f(-.27,C[1]+.05,C[2]-.05);
  const g=r.guard||[.26,2.44],lh=f(g[0],g[1]-.02,.34-bk*.3),rh=f(-.40,mix(2.36,2.30,r.up||0),mix(.22,.30,r.up||0)+(r.thr||0)*.42-bk*.3);
  const a=ik(J[3],lh,.30,.30,[1,-.6,-.2]),b=ik(J[6],rh,.31,.31,[-1,-.5,-.5]);J[4]=a[0];J[5]=a[1];J[7]=b[0];J[8]=b[1];
  for(const[e,i]of[[1,9],[-1,12]]){J[i]=f(e*.14,2.10,-.10);J[i+1]=f(e*.45,1.78,.26);J[i+2]=f(e*.46,1.27,.10)}return J}
function buildKnight(M,J,k){ // k:{crest,shield,up:[..]}
  const s=norm(sub(J[3],J[6])),up=norm(sub(J[1],J[0])),fw=norm(cross(s,up)),hu=norm(sub(J[2],J[1])),hf=norm(cross(s,hu)),at=(o,a,b,c,U=up,F=fw)=>[o[0]+s[0]*a+U[0]*b+F[0]*c,o[1]+s[1]*a+U[1]*b+F[1]*c,o[2]+s[2]*a+U[2]*b+F[2]*c];
  M.tube([at(J[0],0,-.12,0),at(J[0],0,.04,0),lerp3(J[0],J[1],.45),lerp3(J[0],J[1],.8),at(J[1],0,.06,0),at(J[1],0,.15,0),at(J[1],0,.2,0)],[.17,.19,.185,.25,.255,.13,.09],[.14,.155,.155,.20,.18,.11,.08],12,4,fw);
  M.tube([at(J[0],0,.12,0),at(J[0],0,0,0),at(J[0],0,-.17,0),at(J[0],0,-.30,.0)],[.195,.22,.29,.33],[.165,.19,.27,.31],12,10,fw);
  M.tube([at(J[0],0,.08,0),at(J[0],0,.13,0)],[.205,.20],[.18,.175],12,5,fw);
  M.ell(at(J[1],0,-.04,.13),[.13,.15,.10],4,6,9);
  for(const[a,b,c,q]of[[3,4,5,1],[6,7,8,-1]]){M.ell(at(J[a],q*.03,.02,0),[.145,.135,.145],4,7,10);M.ell(at(J[a],q*.03,.10,0),[.07,.04,.07],5,4,7);M.limb(J[a],J[b],[.09,.085,.07],4,8);M.ell(J[b],[.085,.085,.085],5,5,8);M.limb(J[b],J[c],[.07,.085,.065],4,8);M.ell(J[c],[.075,.075,.075],11,5,8)}
  for(const a of[9,12]){M.limb(J[a],J[a+1],[.14,.125,.095],4,8);M.ell(J[a+1],[.10,.10,.10],5,5,8);M.limb(J[a+1],J[a+2],[.09,.095,.062],4,8);const sd=norm(sub(J[a+2],J[a+1])),ft=norm(add(fw,sd,-dot(fw,sd)));M.limb(add(J[a+2],ft,-.06),add(J[a+2],ft,.24),[.06,.075,.06,.025],4,7)}
  // 兜
  const hp=(a,b,c)=>at(J[2],a,b,c,hu,hf);
  if(k.bare){ // 兜が脱げた素顔
    M.ell(hp(0,-.01,.01),[.135,.165,.145],14,10,14);M.limb(at(J[1],0,.14,0),hp(0,-.12,0),[.075,.07],14,8);M.ell(hp(0,-.01,.155),[.028,.032,.04],14,5,7);
    M.tube([hp(0,.05,-.06),hp(0,.11,-.03),hp(0,.17,-.01),hp(0,.185,0)],[.15,.148,.09,.01],[.12,.135,.09,.01],10,1,hf);for(const e of[-1,1]){M.ell(hp(e*.055,.035,.128),[.036,.040,.026],15,6,8);M.ell(hp(e*.055,.032,.152),[.014,.016,.010],7,4,6);M.ell(hp(e*.14,-.01,.0),[.022,.036,.026],14,4,6);M.limb(hp(e*.025,.098,.138),hp(e*.09,.115,.115),[.012,.010],1,4)}
    M.ell(hp(0,-.095,.115),[.045,.048,.03],7,6,8);M.limb(hp(-.075,-.055,.135),hp(.075,-.055,.135),[.012,.022,.012],1,5)
  }else{
  M.tube([hp(0,-.17,0),hp(0,-.10,.0),hp(0,.02,.01),hp(0,.12,0),hp(0,.19,-.01),hp(0,.215,-.01)],[.12,.155,.172,.155,.09,.01],[.13,.175,.195,.175,.10,.01],12,4,hf);
  M.tube([hp(0,-.12,.13),hp(0,-.03,.20),hp(0,.03,.235),hp(0,.09,.17)],[.10,.12,.11,.10],[.03,.05,.04,.03],8,4,hf);
  M.tube([hp(-.13,.045,.15),hp(-.06,.045,.222),hp(.06,.045,.222),hp(.13,.045,.15)],[.017,.017,.017,.017],[.017,.017,.017,.017],5,7,hu);
  M.tube([hp(-.165,.085,.06),hp(0,.09,.21),hp(.165,.085,.06)],[.016,.022,.016],[.016,.022,.016],5,5,hu);
  const c=k.crest||0,w=k.wave||0;
  M.tube([0,1,2,3,4].map(i=>{const q=i/4;return hp(Math.sin(w+q*2)*.05*q,.20+Math.sin(q*2.3)*.24,-.02-q*.46)}),[.02,.055,.085,.075,.01],[.02,.055,.085,.07,.01],7,6);
  for(const e of[-1,1]){const n=c==1||c==4?1:.001;M.tube([hp(e*.13,.12,0),hp(e*.30*n+e*.13,.17,.02),hp(e*.36*n+e*.13,.38*n+.12,.06)],[.05*n+.001,.04*n+.001,.004],[.05*n+.001,.04*n+.001,.004],6,5)
    const m=c==3?1:.001;M.tube([hp(e*.13,.06,-.03),hp(e*.32*m+e*.12,.22*m+.06,-.12),hp(e*.46*m+e*.12,.50*m+.06,-.22)],[.02,.03*m+.001,.004],[.05,.13*m+.001,.02*m+.001],5,5,hf)}
  const n=c==2||c==4?1:.001;for(let i=0;i<7;i++){const a=i/7*TAU;M.cone(hp(Math.cos(a)*.13,.14,Math.sin(a)*.14),hp(Math.cos(a)*.165*n+Math.cos(a)*.1,.14+.19*n,Math.sin(a)*.18*n+Math.sin(a)*.1),.045*n+.0005,5,4)}
  }
  // 盾
  const S=J[5],b=M.n,g=7,on=k.shield===0?.001:1;for(let i=0;i<=g;i++)for(let j=0;j<=g;j++){const v=i/g,u=j/g*2-1,wd=.27*(v<.45?1:Math.sqrt(Math.max(0,1-Math.pow((v-.45)/.55,1.8))))*on,q=1-u*u;M.vert(at(S,u*wd,(.30-v*.66)*on,(.10+q*.07)*on),norm(add(add(mul(fw,1),s,u*.45),up,(.5-v)*.2)),u*.42+.5,v*.95,12)}
  for(let i=0;i<g;i++)for(let j=0;j<g;j++){const q=b+i*(g+1)+j;M.tri(q,q+g+1,q+1,q+1,q+g+1,q+g+2)}
  M.ell(at(S,0,.03,.17),[.06*on,.06*on,.05*on],5,5,8);
}
// 長棒。shape: cone / spring / log / bamboo / fish
function buildLance(M,b0,dir,L,r,bend,shape,pal){
  const sd=norm(cross(dir,[0,1,0])),uu=cross(sd,dir),bv=bend.v,B=bend.a,P=t=>{const a=t*L,k=Math.sin(Math.PI*clamp(t,0,1))*B;return add(add(b0,dir,a*(1-Math.min(Math.abs(B)/L,.6)*.55*Math.max(t,0))),bv,k)},R=(ts,rr,m,seg=9,up=uu)=>M.tube(ts.map(P),rr,rr,seg,m,up);
  const T=[-.13,-.07,-.02,0,.03,.10,.2,.3,.4,.5,.6,.7,.8,.9,.96,1];
  if(shape=='fish'){R([-.16,-.10,0,.08,.18,.30,.42,.52,.58],[.03,.08,r*.8,r*1.35,r*1.6,r*1.5,r*1.1,r*.7,r*.4],8,12);R([.55,.65,.78,.9,1],[r*.42,.05,.04,.03,.008],9,7);
    const f=(p,q,w)=>M.tube([p,lerp3(p,q,.5),q],[.02,.016,.004],[w,w*.6,.02],5,8,dir);f(P(.12),add(P(.04),uu,r*4.4),r*2.2);f(P(-.14),add(P(-.26),uu,r*3.4),r*1);f(P(-.14),add(P(-.26),uu,-r*3.4),r*1);for(const e of[-1,1])M.ell(add(add(P(.47),sd,e*r*.75),uu,r*.3),[r*.3,r*.3,r*.3],13,5,7)}
  else if(shape=='spring'){R([-.13,-.02,.10,.22],[.05,.07,.08,.08],11,8);const n=78,tn=9;M.tube(Array.from({length:n+1},(_,i)=>{const k=i/n,a=k*tn*TAU,p=P(.2+k*.62);return add(add(p,sd,Math.cos(a)*r*1.05),uu,Math.sin(a)*r*1.05)}),Array(n+1).fill(.045),Array(n+1).fill(.045),5,8);
    R([.80,.84,.86],[r*1.2,r*1.2,.06],5,10);const c=P(.94);M.ell(c,[r*2.1,r*2.1,r*2.1],9,9,12);M.ell(add(add(c,uu,r*1.3),dir,-r*.6),[r*.9,r*.9,r*.9],9,6,8)}
  else{if(shape=='log')R([-.12,0,.2,.4,.6,.8,.97,1],[r*.9,r,r*1.08,r*1.05,r*1.12,r*1.15,r*1.2,r*.9],8,11);
    else if(shape=='bamboo'){R(T,T.map(t=>t<0?r*.95:r*mix(1.1,.55,t)),8,8);for(let i=1;i<9;i++)R([i/9-.004,i/9,i/9+.004],[r*.9,mix(1.35,.78,i/9)*r,r*.7],9,8)}
    else R(T,T.map(t=>t<-.03?r*.55:t<.01?r*.5:r*mix(1.15,.42,t)),8,10);
    if(shape!='log')R([.97,1,1.035,1.05],[r*.5,r*.85,r*.55,.01],9,8);
    const vr=Math.min(r*3.3,.34+r*.6);R([.022,.03,.055,.075],[vr*1.02,vr,mix(vr,r,.7),r*1.15],5,14)}
}
