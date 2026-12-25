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

// ===== ティラノサウルス（全長約40m）。+zが前 =====
// s:{ph,walk,bp,crouch,neck,hy,hp,jaw,tail,tailUp,t,footUp,roll,dead,twist}
const REX_SPH=[[0,3.2,'頭',1.5],[0,2.4,'首',1.1],[0,4.4,'胴',1],[0,4.2,'腰',1],[0,2.4,'尾',.9],[0,1.7,'尾',.8],[0,1.4,'尾',.7],[0,2,'脚',.9],[0,2,'脚',.9]];
function buildRex(M,s){
  M.n=0;M.B=null;M.O=[0,0,0];
  const dd=s.dead,H=11.4-s.crouch*3.4-dd*7.9+Math.abs(Math.sin(s.ph))*.35*s.walk,bp=s.bp,br=Math.sin(s.t*1.7)*.08;
  const f=[0,-Math.sin(bp),Math.cos(bp)],u=[0,Math.cos(bp),Math.sin(bp)],P=[Math.sin(s.ph)*.35*s.walk,H,0];
  const at=(z,y,x=0)=>[P[0]+x,P[1]+f[1]*z+u[1]*y,P[2]+f[2]*z+u[2]*y];
  const hy=s.hy,nk=Math.min(1,.38+s.neck*.62); // nk:0通常 1前へ伸ばす
  const n1=add(at(7.2,.9),[Math.sin(hy)*1.0,mix(1.9,.3,nk)-dd*1.5,mix(2.0,2.8,nk)]),n2=add(n1,[Math.sin(hy)*2.2,mix(2.5,-.2,nk)-dd*1.6,Math.cos(hy)*mix(2.0,3.6,nk)]);
  const tl=[];let tp=at(-3.4,.2),ty=0,tpi=-bp*.6+s.tailUp;for(let k=0;k<9;k++){ty=s.tail*(k+1)*.17+Math.sin(s.t*1.5-k*.55)*.05*(k+1)*.5;const ln=2.35;const pit=tpi*(1-k*.05)+Math.sin(s.t*1.1-k*.4)*.03;tp=[tp[0]+Math.sin(ty)*ln,Math.max(.7,tp[1]+Math.sin(pit)*ln*.6-(dd?1.2:0)),tp[2]-Math.cos(ty)*ln*Math.cos(pit)];tl.push(tp)}
  // 胴体：[x,y,z,幅,高さ]
  const J=[];for(let k=8;k>=0;k--)J.push([...tl[k],mix(.16,2.0,Math.pow((8-k)/8,.85)),mix(.2,2.35,Math.pow((8-k)/8,.8))]);
  J.push([...at(-1.6,.1),2.45,3.0],[...at(.6,-.1),2.75,3.45],[...at(3.2,-.55),2.95+br,3.75+br],[...at(5.8,-.25),2.7+br,3.5+br],[...at(7.8,.7),2.15,2.95],[...n1,1.55,2.25],[...lerp3(n1,n2,.6),1.4,1.95],[...n2,1.35,1.7]);
  const R=spline(J,60);M.tube(R.map(r=>r.slice(0,3)),R.map(r=>r[3]),R.map(r=>r[4]),20,0,[0,1,0]);
  // 背中の突起
  for(let i=10;i<58;i++){const r=R[i],g=R[i+1],h=r[4]*.97,z=.22+.35*Math.min(r[4]/3,1)*(i&1?1:.7);for(const e of i%3?[0]:[-.22,.22])M.cone([r[0]+e*r[3],r[1]+h*(1-Math.abs(e)*.12),r[2]],[r[0]+e*r[3]*1.05,r[1]+h+z,r[2]-(g[2]-r[2])*.55],.26,1,4)}
  // 頭
  const pit=s.hp,cy=Math.cos(hy),sy=Math.sin(hy),hf=[sy*Math.cos(pit),-Math.sin(pit),cy*Math.cos(pit)],hs=[cy,0,-sy],hu=cross(hf,hs),h0=add(n2,hu,.35);
  const hk=1.14,hq=(a,b,c)=>(a*=hk,b*=hk,c*=hk,[h0[0]+hf[0]*a+hs[0]*b+hu[0]*c,h0[1]+hf[1]*a+hs[1]*b+hu[1]*c,h0[2]+hf[2]*a+hs[2]*b+hu[2]*c]);
  const sk=spline([[-.8,0,.05,1.25,1.5],[.2,0,.45,1.7,1.65],[1.2,0,.62,1.72,1.6],[2.2,0,.62,1.35,1.38],[3.4,0,.48,1.08,1.15],[4.7,0,.36,.98,1.0],[5.7,0,.25,.82,.80],[6.25,0,.10,.45,.46],[6.4,0,.05,.05,.05]],22);
  M.tube(sk.map(r=>hq(r[0],0,r[2])),sk.map(r=>r[3]*hk),sk.map(r=>r[4]*hk),16,0,hu,.86);
  const mo=s.jaw*.82,jq=(a,b,c)=>hq(.3+a*Math.cos(mo)+c*Math.sin(mo),b,-.55-a*Math.sin(mo)+c*Math.cos(mo));
  const jw=spline([[-.7,0,0,1.0,.75],[.6,0,-.25,1.42,.78],[2,0,-.28,1.2,.62],[3.6,0,-.18,.95,.5],[5,0,-.08,.78,.42],[5.6,0,0,.4,.28],[5.75,0,.05,.05,.05]],14);
  M.tube(jw.map(r=>jq(r[0],0,r[2])),jw.map(r=>r[3]*hk),jw.map(r=>r[4]*hk),14,0,hu,.88);
  M.tube([hq(.2,0,-.35),hq(1.6,0,-.42),hq(3.4,0,-.42),hq(5.2,0,-.32),hq(5.7,0,-.3)],[1.3,1.25,.92,.7,.2],[.35,.32,.28,.2,.1],8,3,hu);
  M.tube([jq(.3,0,.25),jq(1.8,0,.36),jq(3.2,0,.42+.25*s.jaw),jq(4.5,0,.38+.35*s.jaw)],[.8,.75,.6,.2],[.25,.26,.2,.08],8,3,hu);
  for(const e of[-1,1]){
    for(let k=0;k<11;k++){const a=1.3+k*.42,w=mix(1.18,.62,Math.pow(k/10,1.6)),l=(k%2?.62:.92)*(k>8?.7:1);M.cone(hq(a,e*w,-.42),hq(a-.12,e*w*.98,-.42-l),.16,2,4)}
    for(let k=0;k<9;k++){const a=1.3+k*.45,w=mix(1.08,.6,Math.pow(k/8,1.5));M.cone(jq(a,e*w,.18),jq(a-.08,e*w*.98,.18+(k%2?.45:.66)),.14,2,4)}
    M.tube([hq(.5,e*1.2,1.75),hq(1.25,e*1.38,2.0),hq(2.1,e*1.2,1.85),hq(3.0,e*.85,1.52)],[.12,.42,.36,.08],[.12,.34,.3,.08],6,0,hu);
    M.ell(hq(1.55,e*1.42,1.22),[.30,.27,.30],4,6,8);M.ell(hq(1.72,e*1.6,1.22),[.10,.17,.10],5,5,6);
    M.ell(hq(5.55,e*.52,.82),[.16,.12,.16],5,4,6);
    // 小さな前脚
    const sh=at(7.3,-1.6,e*2.0),[el,ha]=ik(sh,add(sh,[e*.5,-1.6-s.jaw*.3,2.1]),1.7,1.5,[0,-1,-.6]);M.limb(sh,el,[.62,.5,.36],0,8);M.limb(el,ha,[.36,.28,.2],0,7);
    for(const q of[-.15,.15])M.cone(ha,add(ha,[q*1.4,-.55,.5]),.15,1,4);
    // 後脚
    const a=s.ph+(e>0?0:Math.PI),up=Math.max(0,Math.cos(a))*s.walk,st=-Math.sin(a)*4.6*s.walk+(e>0?.8:-.8)*(1-s.walk);let ft=[e*(2.9+dd*3),up*3.0+(e>0?s.footUp*6.5:0),st+(e>0?s.footUp*3.5:0)+dd*3];
    const hip=at(.2,-.7,e*2.0),ank=add(ft,[0,3.1-up*.5-dd*1.8,-1.9+up*.6]),[kn,an]=ik(hip,ank,6.0,5.6,[e*.35+dd*e,.15,1]);
    M.tube([add(hip,[-e*.4,1.2,-.3]),lerp3(hip,kn,.3),lerp3(hip,kn,.68),kn],[1.5,2.0,1.55,1.05],[1.9,2.75,1.95,1.15],12,0,[1,0,0]);
    M.tube([kn,lerp3(kn,an,.28),lerp3(kn,an,.7),an],[1.05,1.12,.72,.58],[1.1,1.45,.85,.62],10,0,[1,0,0]);
    M.limb(an,add(ft,[0,.65,0]),[.6,.55,.68],0,9);
    for(const q of[-1,0,1]){const t1=add(ft,[q*1.05,.42,1.5-Math.abs(q)*.35]),t2=add(ft,[q*1.6,.26,2.7-Math.abs(q)*.5]);M.tube([add(ft,[q*.25,.6,-.35]),t1,t2],[.6,.5,.34],[.55,.42,.28],7,0);M.cone(t2,add(t2,[q*.25,-.2,.95]),.26,1,5)}
    s['ft'+(e>0?1:0)]=ft;
  }
  M.fixed=true;s.head=hq(2.6,0,0);s.mouth=hq(4.6,0,-1);
  const S=s.sph=s.sph||REX_SPH.map(r=>({p:[0,0,0],r:r[1],n:r[2],k:r[3]}));
  [s.head,lerp3(n1,n2,.4),at(5,-.2),at(0,0),tl[1],tl[4],tl[7],[-2.9,5.5,1],[2.9,5.5,1]].forEach((p,i)=>S[i].p=p);
}
// ===== 女性戦士（+zが前、右手に光剣） =====
// p:{hy,pit,roll,tw,hr,hl,fr,fl,sd,look} すべて体の中心からのローカル座標
const HS=1.3;
function buildHero(M,p,s){ // s:{B,pos(足元),blade,gold,hair,rib,off(描画原点)}
  M.n=0;M.O=[0,0,0];const B=s.B,k=HS;M.B=B.map(v=>mul(v,k));
  const hip=[0,p.hy,0],cp=Math.cos(p.pit),sp=Math.sin(p.pit),cr=Math.sin(p.roll);
  const ts=(x,y,z)=>{const c=Math.cos(p.tw*Math.min(y/.4,1)),d=Math.sin(p.tw*Math.min(y/.4,1)),X=x*c+z*d,Z=-x*d+z*c;return[X+cr*y,hip[1]+y*cp-Z*sp,Z*cp+y*sp]};
  // 胴
  M.tube([ts(0,-.09,0),ts(0,-.03,0),ts(0,.05,0),ts(0,.13,0),ts(0,.21,0),ts(0,.30,.005),ts(0,.38,.005),ts(0,.45,0),ts(0,.49,-.005)],[.06,.145,.150,.112,.108,.138,.152,.115,.05],[.07,.105,.108,.085,.082,.100,.098,.075,.05],12,13,[0,0,-1]);
  M.tube([ts(0,.25,.015),ts(0,.31,.03),ts(0,.37,.025),ts(0,.41,.012)],[.128,.146,.140,.10],[.085,.112,.100,.07],12,14,[0,0,-1]);
  M.tube([ts(0,-.02,0),ts(0,.02,0),ts(0,.05,0)],[.153,.160,.154],[.112,.118,.112],12,14,[0,0,-1]);
  for(const e of[-1,1])M.tube([ts(e*.13,.03,.05),ts(e*.18,-.08,.055),ts(e*.19,-.2,.05)],[.03,.055,.01],[.08,.09,.02],6,14,[0,0,-1]);
  M.limb(ts(0,.46,0),ts(0,.57,.01),[.044,.04,.042],10,8);
  // 頭
  const hc=ts(0,.655,.02);hc[2]+=.01;const hB=M.B,o=M.O;const lk=p.look||0;
  M.ell(hc,[.082,.112,.098],11,16,20,true);
  M.ell(add(hc,[0,.022,-.022]),[.094,.112,.104],12,9,14);
  for(let i=0;i<9;i++){const a=(i-4)*.30,x=Math.sin(a)*.082,l=Math.abs(i-4)>3?.20:Math.abs(i-4)<1?.055:.075+Math.abs(i-4)*.012;M.tube([add(hc,[x*.45,.122,.045]),add(hc,[x*.95,.092,.088-Math.abs(a)*.02]),add(hc,[x*1.12,.092-l,.100-Math.abs(a)*.035])],[.018,.022,.004],[.012,.012,.004],5,12,[0,0,1])}
  M.tube([add(hc,[.088,.05,.05]),add(hc,[0,.115,.035]),add(hc,[-.088,.05,.05])],[.008,.012,.008],[.014,.018,.014],5,14,[0,0,1]);
  const tail=add(hc,[0,.06,-.115]);M.ell(tail,[.034,.034,.034],14,5,6);
  // 脚
  for(const e of[-1,1]){const f=e<0?p.fr:p.fl,h=[e*.078+cr*0,hip[1]-.05,0],[kn,an]=ik(h,[f[0],f[1]+.075,f[2]],.43,.43,[e*.08,.05,1]);
    M.limb(h,kn,[.088,.092,.080,.062,.050],13,9);M.tube([kn,lerp3(kn,an,.25),lerp3(kn,an,.6),an],[.050,.058,.046,.036],[.052,.064,.050,.038],9,14,[1,0,0]);
    M.ell(add(kn,[0,0,.028]),[.045,.055,.04],14,5,7);const hl=f[3]||0;M.tube([add(an,[0,-.02,-.035]),add(an,[0,-.045+hl*.03,.03]),add(an,[0,-.06-hl*.05,.13]),add(an,[0,-.062-hl*.07,.17])],[.034,.042,.036,.012],[.04,.036,.022,.01],7,14)}
  // 腕
  let hand;for(const e of[-1,1]){const sh=ts(e*.165,.40,0),t=e<0?p.hr:p.hl,[el,ha]=ik(sh,[t[0],t[1],t[2]],.26,.25,[e*.7,-.6,-.6]);
    M.ell(add(sh,[e*.012,.012,0]),[.066,.058,.066],14,6,8);M.limb(sh,el,[.042,.042,.034],10,7);M.limb(el,ha,[.040,.042,.030],14,7);M.ell(ha,[.032,.036,.032],13,5,6);if(e<0)hand=ha}
  // 光剣
  const sd=norm(p.sd),W=q=>[0,1,2].map(j=>B[0][j]*k*q[0]+B[1][j]*k*q[1]+B[2][j]*k*q[2]);const bl=s.blade/k;
  M.limb(add(hand,sd,-.13),add(hand,sd,.09),[.016,.018,.018],14,6);const w=s.gold?.045+s.blade*.008:.026;
  M.tube([add(hand,sd,.09),add(hand,sd,.09+bl*.06),add(hand,sd,.09+bl*.86),add(hand,sd,.09+bl)],[.012,w,w*.8,.002],[.008,.010+w*.12,.010+w*.1,.002],6,15,Math.abs(sd[1])>.9?[0,0,1]:[0,1,0]);
  s.handW=W(hand);s.tipW=W(add(hand,sd,.09+bl));s.midW=W(add(hand,sd,.09+bl*.35));s.hairW=W(tail);s.ribW=[W(ts(.07,.47,-.08)),W(ts(-.07,.47,-.08))];s.headW=W(hc);
  // 髪と赤い布（世界座標の鎖）
  M.B=null;const q=s.off;const ch=c=>c.map(v=>sub(v,q));
  if(s.hair){const n=ch(s.hair),N=n.length-1;M.tube(n,n.map((_,i)=>k*(i==N?.004:mix(.052,.030,i/N)*(i?1:.6))),n.map((_,i)=>k*(i==N?.004:mix(.042,.022,i/N))),7,12,[B[2][0]+.01,B[2][1],B[2][2]+.01]);
    s.rib.forEach(r=>{const n=ch(r),N=n.length-1;M.tube(n,n.map((_,i)=>k*mix(.05,.085,i/N)),n.map(()=>k*.006),6,16,[B[2][0]+.01,B[2][1]+.3,B[2][2]+.01])})}
  M.fixed=true;
}
const POSE={
  idle:{hy:.90,pit:.04,roll:.03,tw:-.25,hr:[-.30,.92,.10],hl:[.24,1.02,.12],fr:[-.15,0,-.14],fl:[.11,0,.10],sd:[-.55,-.62,.55]},
  jump:{hy:.93,pit:.18,roll:0,tw:.2,hr:[-.40,1.15,-.24],hl:[.36,1.42,.20],fr:[-.09,.12,-.36,1],fl:[.10,.46,.20,1],sd:[-.4,.1,-.9]},
  fall:{hy:.93,pit:.10,roll:0,tw:-.1,hr:[-.50,1.38,-.05],hl:[.50,1.36,-.02],fr:[-.12,.10,-.18,1],fl:[.12,.28,.08,1],sd:[-.7,.55,-.4]},
  dash:{hy:.84,pit:.95,roll:0,tw:.25,hr:[-.30,.98,-.10],hl:[.28,.86,-.24],fr:[-.10,.34,-.70,1],fl:[.10,.58,-.35,1],sd:[-.25,.05,-1]},
  guard:{hy:.82,pit:.10,roll:0,tw:.05,hr:[-.16,1.28,.42],hl:[.20,1.46,.40],fr:[-.20,0,-.30],fl:[.18,0,.24],sd:[.80,.58,.12]},
  hurt:{hy:.90,pit:-.55,roll:.15,tw:.3,hr:[-.50,1.20,.28],hl:[.48,1.25,.30],fr:[-.16,.35,.42,1],fl:[.18,.50,.36,1],sd:[-.6,.3,.7]},
  wire:{hy:.93,pit:.30,roll:0,tw:.35,hr:[-.36,.95,-.30],hl:[.14,1.88,.30],fr:[-.10,.05,-.30,1],fl:[.08,.38,-.06,1],sd:[-.3,-.3,-.9]},
  power:{hy:.93,pit:-.20,roll:0,tw:0,hr:[-.52,1.14,.05],hl:[.52,1.14,.05],fr:[-.12,.0,-.05,1],fl:[.10,.22,.12,1],sd:[-.35,-.8,.3]},
  raise:{hy:.95,pit:-.12,roll:0,tw:0,hr:[-.06,1.92,-.02],hl:[.06,1.80,.02],fr:[-.10,0,-.12,1],fl:[.10,.30,.06,1],sd:[0,1,-.22]},
  win:{hy:.91,pit:.0,roll:-.05,tw:.35,hr:[-.34,1.0,.16],hl:[.22,.90,.05],fr:[-.10,0,.06],fl:[.13,0,-.06],sd:[-.35,-.9,.3]}
};
const SLASH=[ // 始まりと終わりの手・剣
  [{tw:1.0,hr:[.22,1.45,.10],hl:[.2,1.1,.2],sd:[.9,.5,-.2]},{tw:-1.0,hr:[-.46,.98,.22],hl:[.34,1.2,-.1],sd:[-.95,-.35,.3]}],
  [{tw:-1.0,hr:[-.50,.95,-.05],hl:[.25,1.2,.2],sd:[-.8,-.6,-.2]},{tw:.8,hr:[.16,1.52,.34],hl:[.42,1.0,-.1],sd:[.75,.75,.4]}],
  [{tw:.2,hr:[-.08,1.85,-.12],hl:[.1,1.7,.0],sd:[0,.6,-.9]},{tw:-.2,hr:[-.10,.92,.46],hl:[.12,.95,.35],sd:[0,-.55,.9]}],
  [{tw:-1.2,hr:[-.52,1.22,-.10],hl:[.3,1.1,.2],sd:[-.9,.1,-.5]},{tw:1.2,hr:[.30,1.20,.32],hl:[.42,1.1,-.2],sd:[.95,.05,.3]}]];
function runPose(ph,sp){const a=Math.sin(ph),c=Math.cos(ph),l=.46*Math.min(sp,1.1);return{hy:.86+Math.abs(c)*.045,pit:.30*sp+.05,roll:0,tw:a*.32,hr:[-.27,.98,-a*.26-.08],hl:[.25,1.05+a*.08,a*.30+.05],
  fr:[-.07,Math.max(0,c)*.34,a*l-.06,Math.max(0,-a)],fl:[.07,Math.max(0,-c)*.34,-a*l-.06,Math.max(0,a)],sd:[-.35,-.12,-.95]}}
function mixPose(a,b,k){for(const q in b){if(typeof b[q]=='number')a[q]=mix(a[q]||0,b[q],k);else{const n=b[q],o=a[q]=a[q]||n.slice();for(let i=0;i<4;i++)if(n[i]!=null||o[i]!=null)o[i]=mix(o[i]||0,n[i]||0,k)}}return a}
