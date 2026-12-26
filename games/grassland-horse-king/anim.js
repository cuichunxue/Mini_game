// ===== 四足の走行アニメーション（歩行・速歩・駈歩・襲歩・跳躍・着地・疲労・威嚇） =====
// 骨は31本。前後の脚は2関節IKで解き、胴・首・尾は歩様の位相から曲げる。
const BI={pelvis:0,spine:1,chest:2,neck1:3,neck2:4,neck3:5,head:6,earL:7,earR:8,tail1:9,tail2:10,tail3:11,tail4:12,LF:13,RF:18,LH:23,RH:27};
function makeRig(m){const J=m.j,P=m.p,n=J.length,off=J.map((j,i)=>P[i]<0?j:V.sub(j,J[P[i]])),r={J,P,n,off,k:J[2][1]/1.30,wolf:J[2][1]<1};
 const L=(a)=>Math.hypot(off[a][1],off[a][2]),A=a=>Math.atan2(off[a][2],off[a][1]);r.L=off.map((_,i)=>L(i));r.A=off.map((_,i)=>A(i));return r}
//            v     f    duty stF  stH  liftF liftH RH    LH   RF   LF   pit  bob  bob2 spine nod  neck
const GAIT=[[0,   .75, .70, .10, .10, .04, .04, .50, 0,   .75, .25, 0,   0,   .004,0,   .01, 0],
            [1.7, .95, .62, .52, .55, .10, .09, .50, 0,   .75, .25, .012,0,   .012,.02, .05, .06],
            [4.2, 1.45,.42, .80, .82, .24, .20, .50, 0,   0,   .50, 0,   0,   .035,.02, .015,.0],
            [9,   1.72,.34, 1.10,1.14,.34, .26, 1.0, .32, .34, .62, .085,.045,0,   .13, .09, .14],
            [17,  2.30,.25, 1.34,1.40,.44, .34, 1.0, .13, .42, .57, .095,.060,0,   .20, .11, .34],
            [27,  2.85,.21, 1.50,1.56,.50, .40, 1.0, .11, .44, .57, .105,.070,0,   .25, .12, .46]];
const gaitAt=(v,o)=>{let i=0;while(i<GAIT.length-2&&v>GAIT[i+1][0])i++;const a=GAIT[i],b=GAIT[i+1],t=clamp((v-a[0])/(b[0]-a[0]));for(let k=0;k<17;k++)o[k]=mix(a[k],b[k],t);return o};
const _g=new Float32Array(17),_M=new Float32Array(40*12),_abs=new Float32Array(40);
// 3x4 行列（行優先 r00 r01 r02 tx ...）: 親Pの骨に局所回転 Ry(y)*Rx(x)*Rz(z) を掛ける
function bone(b,p,off,ax,ay,az){const M=_M,o=b*12,cx=Math.cos(ax),sx=Math.sin(ax);let r0=1,r1=0,r2=0,r3=0,r4=cx,r5=-sx,r6=0,r7=sx,r8=cx;
 if(az){const c=Math.cos(az),s=Math.sin(az);r0=c;r1=-s;r3=cx*s;r4=cx*c;r6=sx*s;r7=sx*c}
 if(ay){const c=Math.cos(ay),s=Math.sin(ay),a0=r0,a1=r1,a2=r2;r0=c*a0+s*r6;r1=c*a1+s*r7;r2=c*a2+s*r8;r6=-s*a0+c*r6;r7=-s*a1+c*r7;r8=-s*a2+c*r8}
 if(p<0){M[o]=r0;M[o+1]=r1;M[o+2]=r2;M[o+3]=off[0];M[o+4]=r3;M[o+5]=r4;M[o+6]=r5;M[o+7]=off[1];M[o+8]=r6;M[o+9]=r7;M[o+10]=r8;M[o+11]=off[2];return}
 const q=p*12;for(let i=0;i<12;i+=4){const a=M[q+i],b1=M[q+i+1],c=M[q+i+2];M[o+i]=a*r0+b1*r3+c*r6;M[o+i+1]=a*r1+b1*r4+c*r7;M[o+i+2]=a*r2+b1*r5+c*r8;M[o+i+3]=a*off[0]+b1*off[1]+c*off[2]+M[q+i+3]}}
// 足先の軌道: 位相→[前後,高さ,蹄の角度]
const _f=[0,0,0];function foot(ph,duty,st,lift,fore){ph-=Math.floor(ph);if(ph<duty){const u=ph/duty;_f[0]=st*(.52-u);_f[1]=0;_f[2]=smooth(.62,1,u)*.85}
 else{const w=(ph-duty)/(1-duty),e=w<.88?smooth(-.06,.86,w)*1.07-.004:mix(1.066,1,(w-.88)/.12);_f[0]=st*(-.48+e);const s=Math.sin(PI*Math.pow(w,fore?.72:.80));_f[1]=lift*Math.pow(s,1.25);_f[2]=mix(.85,-.12,smooth(.45,.95,w))+Math.sin(PI*clamp(w/.7))*(fore?1.15:.75)}return _f}
/* S: v速度 ph位相 air0..1 vy上昇速度 lean yawR曲がり tired rear0..1 graze0..1 t時間 seed hup頭上げ brake0..1 */
function poseQuad(R,S,W,out,o){const k=R.k,B=BI,g=gaitAt(S.v/(R.wolf?.62:1),_g),J=R.J,off=R.off,p=S.ph,air=S.air||0,gr=S.graze||0,re=S.rear||0,ti=S.tired||0,br=S.brake||0,mv=smooth(.3,2,S.v),G=1-air,c=(a)=>Math.cos(TAU*(p-a));
 const j=clamp((S.vy||0)/6.5,-1,1);
 let pit=g[11]*c(.1)*G+air*.36*j+re*.62-br*.10, by=(-g[12]*(1+c(.42))*.55+g[13]*Math.cos(TAU*2*(p-.12)))*G-(S.v>6?.05*smooth(6,17,S.v):0)*G-br*.09-re*.10-(S.crouch||0)*.14;
 const sp=g[14]*c(.95)*G+air*(-.18*j), breathe=Math.sin(S.t*(1.5+ti*4)+S.seed)*(.006+ti*.012)*(1-mv);
 const px=J[0];_abs[0]=-pit+sp*.55;
 bone(0,-1,[0,px[1]+by*k+(-pit*.42+re*.02)*k,px[2]-re*.10*k],_abs[0],0,(S.lean||0)*.35);
 const sb=S.bend||0;bone(1,0,off[1],-sp*.65,sb*.12,0);bone(2,1,off[2],-sp*.35+breathe,sb*.14,0);
 // 首と頭
 const nod=g[15]*c(.62)*G,nk=g[16]*(1-ti*.2)+ti*.42*(1-gr)-(S.hup||0)*.38-air*.10*j-re*.10+br*-.35;
 const look=(1-mv)*(1-gr)*Math.sin(S.t*.37+S.seed*7)*.22,gz=gr*(1+.04*Math.sin(S.t*1.1+S.seed*9));
 bone(3,2,off[3],pit*.55+nod*.6+nk*.62+gz*.95+(R.wolf?.1*mv:0),sb*.18+look*.5,0);bone(4,3,off[4],nod*.4+nk*.34+gz*.62,sb*.16+look*.4,0);bone(5,4,off[5],-nk*.10+gz*.28+pit*.2,sb*.12+look*.3,0);
 bone(6,5,off[6],-nod*.7-nk*(S.v>8?.42:.55)-gz*.55-(S.hup||0)*.45+(S.neigh||0)*(-.35+.05*Math.sin(S.t*40)),look*.3,0);
 const ef=Math.max(0,Math.sin(S.t*.9+S.seed*20)-.93)*6*(1-mv),eb=smooth(9,22,S.v)*.75;bone(7,6,off[7],-eb-ef,.25-eb*.2,-.1);bone(8,6,off[8],-eb*.9,-.25+eb*.2,.1);
 // 尾: 速いほど後ろへ流れる
 const fl=smooth(3,16,S.v),sw=Math.sin(S.t*1.7+S.seed*5)*.22*(1-mv)+Math.sin(TAU*p+1)*.06*mv,wv=a=>Math.sin(TAU*p*1-a)*.13*mv,ts=S.tail||0;
 if(R.wolf){bone(9,0,off[9],fl*.30,sw+ts*.3,0);bone(10,9,off[10],fl*.2+wv(1),sw,0);bone(11,10,off[11],fl*.1+wv(2),sw,0);bone(12,11,off[12],0,sw,0)}
 else{bone(9,0,off[9],fl*.50+re*.5+wv(0)*.4,ts*.4,0);bone(10,9,off[10],fl*.42+wv(1),sw*.6+ts*.4,0);bone(11,10,off[11],fl*.30+wv(2.1),sw+ts*.4,0);bone(12,11,off[12],fl*.05+wv(3.2),sw*.9+ts*.3,0)}
 // 脚
 for(let l=0;l<4;l++){const fore=l<2,left=!(l&1),b0=fore?(left?B.LF:B.RF):(left?B.LH:B.RH),par=fore?2:0,M=_M,q=par*12,hoofB=b0+(fore?4:3),rest=J[hoofB];
  const pho=fore?(left?g[10]:g[9]):(left?g[8]:g[7]);foot(p-pho,g[2],fore?g[3]:g[4],(fore?g[5]:g[6])*(1-ti*.25),fore);
  let fz=_f[0]*G*k,fy=_f[1]*G*k,fh=_f[2]*G*(S.v>.1?1:0);
  if(S.v<.12){fz=0;fy=0;fh=0;if(!fore&&S.seed%1>.5&&left&&!gr&&!re){fy=.02;fh=.5}}
  if(air>0){const d=left?.05:-.05,u=smooth(-.25,-.95,j),up=smooth(.2,1,j);let z,y,h;if(fore){z=mix(.18+d*1.6,.55+d,u);y=mix(.52,.10,u)-up*.04;h=mix(2.0,-.2,u)}else{z=mix(mix(-.30,-.86,up),.12,u)+d;y=mix(mix(.42,.06,up),.30,u);h=mix(1.15,.3,u)}fz+=z*air*k;fy+=y*air*k;fh+=h*air}
  if(re>0){if(fore){const pw=Math.sin(S.t*9+(left?0:2.4));fz+=re*(.12+.12*pw);fy+=re*(.92+.13*pw);fh+=re*1.4}else fz+=re*.22}
  if(br>0){fz=mix(fz,fore?.46+(left?.05:-.05):.52,br);fy*=1-br;fh=mix(fh,-.1,br)}
  const ty=rest[1]+fy,tz=rest[2]+fz,tx=rest[0];
  // 親骨の座標系へ
  const dx=tx-M[q+3],dy=ty-M[q+7],dz=tz-M[q+11],ly=M[q+1]*dx+M[q+5]*dy+M[q+9]*dz,lz=M[q+2]*dx+M[q+6]*dy+M[q+10]*dz;
  const pa=Math.atan2(M[q+9],M[q+5]);let a1,a2=0,kb,y0,z0,b;
  if(fore){const o1=off[b0],reach=clamp((lz-(rest[2]-J[2][2]))/k,-1,1),up=clamp((ly-(rest[1]-J[2][1]))/k,0,.7);a1=-reach*.26;a2=-reach*.42-up*.55+(reach<0?-reach*.1:0);const s=b0+1,e=b0+2,ab=a1+a2;
   y0=o1[1]+Math.cos(a1)*off[s][1]-Math.sin(a1)*off[s][2]+Math.cos(ab)*off[e][1]-Math.sin(ab)*off[e][2];z0=o1[2]+Math.sin(a1)*off[s][1]+Math.cos(a1)*off[s][2]+Math.sin(ab)*off[e][1]+Math.cos(ab)*off[e][2];b=e;
   bone(b0,2,o1,a1,0,0);bone(s,b0,off[s],a2,0,0);kb=ab}
  else{const o1=off[b0],reach=clamp((lz-(rest[2]-J[0][2]))/k,-1,1),up=clamp((ly-(rest[1]-J[0][1]))/k,0,.7),s=b0+1;a1=-reach*.62-up*.55;y0=o1[1]+Math.cos(a1)*off[s][1]-Math.sin(a1)*off[s][2];z0=o1[2]+Math.sin(a1)*off[s][1]+Math.cos(a1)*off[s][2];b=s;bone(b0,0,o1,a1,0,0);kb=a1}
  const L1=R.L[b+1],L2=R.L[b+2],ey=ly-y0,ez=lz-z0,d=clamp(Math.hypot(ey,ez),Math.abs(L1-L2)+.02,L1+L2-.003),th=Math.atan2(ez,ey),A=Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)),t1=fore?th-A:th+A;
  const ky=Math.cos(t1)*L1,kz=Math.sin(t1)*L1,t2=Math.atan2(Math.sin(th)*d-kz,Math.cos(th)*d-ky),r1=wrap(t1-R.A[b+1]),r2=wrap(t2-R.A[b+2]);
  bone(b,b-1,off[b],r1-kb,0,0);bone(b+1,b,off[b+1],r2-r1,0,0);bone(b+2,b+1,off[b+2],fh-pa-r2,0,0)}
 // 書き出し: ワールド × 骨 × 逆レスト
 for(let b=0;b<R.n;b++){const M=_M,q=b*12,r=J[b];const x=M[q+3]-(M[q]*r[0]+M[q+1]*r[1]+M[q+2]*r[2]),y=M[q+7]-(M[q+4]*r[0]+M[q+5]*r[1]+M[q+6]*r[2]),z=M[q+11]-(M[q+8]*r[0]+M[q+9]*r[1]+M[q+10]*r[2]);
  for(let i=0;i<12;i+=4){const a=W[i],e=W[i+1],c2=W[i+2];out[o++]=a*M[q]+e*M[q+4]+c2*M[q+8];out[o++]=a*M[q+1]+e*M[q+5]+c2*M[q+9];out[o++]=a*M[q+2]+e*M[q+6]+c2*M[q+10];out[o++]=a*x+e*y+c2*z+W[i+3]}}}
const xf=(M,o,p)=>[M[o]*p[0]+M[o+1]*p[1]+M[o+2]*p[2]+M[o+3],M[o+4]*p[0]+M[o+5]*p[1]+M[o+6]*p[2]+M[o+7],M[o+8]*p[0]+M[o+9]*p[1]+M[o+10]*p[2]+M[o+11]];
function rootMat(x,y,z,yaw,pitch,roll,s,o){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
 o[0]=(cy*cr+sy*sp*sr)*s;o[1]=(-cy*sr+sy*sp*cr)*s;o[2]=sy*cp*s;o[3]=x;o[4]=cp*sr*s;o[5]=cp*cr*s;o[6]=-sp*s;o[7]=y;o[8]=(-sy*cr+cy*sp*sr)*s;o[9]=(sy*sr+cy*sp*cr)*s;o[10]=cy*cp*s;o[11]=z;return o}
// ===== 騎手: 鞍に座り、腕と脚はIK =====
const RI={hips:0,torso:1,chst:2,head:3,uaL:4,faL:5,haL:6,uaR:7,faR:8,haR:9,thL:10,shL:11,ftL:12,thR:13,shR:14,ftR:15,pony:16};
function m3(ax,ay,az){const o=[];rootMat(0,0,0,ay,ax,az,1,o);return o}
const mm=(a,b)=>{const o=[];for(let r=0;r<12;r+=4)for(let c=0;c<4;c++)o[r+c]=a[r]*b[c]+a[r+1]*b[4+c]+a[r+2]*b[8+c]+(c==3?a[r+3]:0);return o};
const alignM=(u,v)=>{u=V.norm(u);v=V.norm(v);const c=V.cross(u,v),d=V.dot(u,v),k=1/(1+d+1e-6),[x,y,z]=c;return[d+x*x*k,x*y*k-z,x*z*k+y,0,x*y*k+z,d+y*y*k,y*z*k-x,0,x*z*k-y,y*z*k+x,d+z*z*k,0]};
const at=(m,p)=>{m=m.slice();m[3]=p[0];m[7]=p[1];m[11]=p[2];return m},rot3=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[4]*v[0]+m[5]*v[1]+m[6]*v[2],m[8]*v[0]+m[9]*v[1]+m[10]*v[2]];
function ik3(a,t,L1,L2,pole){let d=V.sub(t,a),l=V.len(d);const m=clamp(l,.05,(L1+L2)*.998);d=V.mul(d,1/l);const x=(L1*L1-L2*L2+m*m)/(2*m),h=Math.sqrt(Math.max(0,L1*L1-x*x));let pv=V.sub(pole,V.mul(d,V.dot(pole,d)));pv=V.norm(pv);const mid=V.add(a,V.add(V.mul(d,x),V.mul(pv,h)));return[mid,V.add(a,V.mul(d,m))]}
// H: 馬の骨(ワールド) からの行列, S: {crouch,lean,cheer,t,nod}
function poseRider(R,S,H,out,o){const J=R.J,M=[],hm=H.spine,cM=H.chest;const inv=V;
 // 鞍座標: 背骨の向きを少しだけ追う
 const cr=S.crouch,seat=xf(hm,0,[0,J[0][1]+cr*.075+S.post,J[0][2]-.02+cr*.05]);const base=[hm[0],hm[1],hm[2],0,hm[4],hm[5],hm[6],0,hm[8],hm[9],hm[10],0];const sc=Math.hypot(base[0],base[4],base[8]);for(let i=0;i<12;i++)if(i%4<3)base[i]/=sc;
 const L=(p,off,m)=>at(mm(M[p],m),xf(M[p],0,off));
 M[0]=at(mm(base,m3(.22*cr+S.pit*.7,0,S.lean*.4)),seat);const of=i=>V.sub(J[i],J[R.P[i]]);
 M[1]=L(0,of(1),m3(.34*cr+S.pit*.25,S.twist*.3,S.lean*.25));M[2]=L(1,of(2),m3(.26*cr+.02,S.twist*.4,S.lean*.2));M[3]=L(2,of(3),m3(-.66*cr+S.nod,S.twist*.6,-S.lean*.5));
 M[16]=L(3,of(16),m3(-.15-S.blow*.95+Math.sin(S.t*11)*.12*S.blow,Math.sin(S.t*7)*.15*S.blow,0));
 for(const s of[1,-1]){const u=s>0?4:7,t=s>0?10:13,a=xf(M[2],0,of(u));let ha=xf(cM,0,[.085*s,1.74+S.nod*.05,.40+cr*.10]);if(s<0&&S.cheer>0){const up=xf(M[2],0,[-.30,.50+Math.sin(S.t*12)*.04,.10]);ha=V.mix(ha,up,smooth(0,1,S.cheer))}
  if(s<0&&S.wk>=0){const w=S.wk,hi=xf(hm,0,[-.44,2.32,-.20]),lo=xf(hm,0,[-.50,1.84,-.36]);let q=w<.12?V.mix(ha,hi,smooth(0,.12,w)):V.mix(hi,lo,smooth(.12,.34,w));ha=w>.55?V.mix(q,ha,smooth(.55,1,w)):q}
  const out1=V.add(V.add(V.mul([base[0],base[4],base[8]],s*.8),V.mul([base[1],base[5],base[9]],-.8)),V.mul([base[2],base[6],base[10]],-.5));
  const arm=(i,a,t,pole)=>{const l1=V.len(of(i+1)),l2=V.len(of(i+2)),[mid,end]=ik3(a,t,l1,l2,pole);const m1=mm(alignM(rot3(base,of(i+1)),V.sub(mid,a)),base),m2=mm(alignM(rot3(base,of(i+2)),V.sub(end,mid)),base);M[i]=at(m1,a);M[i+1]=at(m2,mid);return[end,m2]};
  let[e,m]=arm(u,a,ha,out1);M[u+2]=at(m,e);
  const hip=xf(M[0],0,of(t)),ft=xf(hm,0,[J[12][0]*s,J[12][1]+.01,J[12][2]-.03]),fwd=V.add(V.mul([base[2],base[6],base[10]],1),V.mul([base[0],base[4],base[8]],s*.55));
  [e,m]=arm(t,hip,ft,fwd);M[t+2]=at(mm(base,m3(-.12,0,0)),e)}
 for(let b=0;b<17;b++){const m=M[b],r=J[b],t=rot3(m,r);for(let i=0;i<12;i+=4){out[o++]=m[i];out[o++]=m[i+1];out[o++]=m[i+2];out[o++]=m[i+3]-t[i/4]}}
 return M}
