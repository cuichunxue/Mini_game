// 3D人物：SDF→メッシュ化した全身、骨格スキニング、顔モーフ、ラグドール
const BIND={P:[0,1.13,0],S:[0,1.38,0],N:[0,1.86,-.01],H:[0,2.15,.02],F:[0,2.15,.32],
  sL:[.3,1.73,-.01],eL:[.46,1.44,-.02],wL:[.58,1.17,.03],sR:[-.3,1.73,-.01],eR:[-.46,1.44,-.02],wR:[-.58,1.17,.03],
  hL:[.13,1.1,0],kL:[.165,.62,.02],aL:[.185,.13,-.03],tL:[.21,.05,.2],hR:[-.13,1.1,0],kR:[-.165,.62,.02],aR:[-.185,.13,-.03],tR:[-.21,.05,.2]};
const PN=Object.keys(BIND);
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(p,c,r)=>{const x=(p[0]-c[0]),y=(p[1]-c[1]),z=(p[2]-c[2]),k0=Math.hypot(x/r[0],y/r[1],z/r[2]),k1=Math.hypot(x/(r[0]*r[0]),y/(r[1]*r[1]),z/(r[2]*r[2]));return k1<1e-6?-Math.min(...r):k0*(k0-1)/k1};
const cap=(p,a,b,r0,r1)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=p[0]-a[0],py=p[1]-a[1],pz=p[2]-a[2];const h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-(r0+(r1-r0)*h)};
const segD=(p,a,b)=>cap(p,a,b,0,0);
function surfaceNets(f,lo,hi,st){
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/st)+1),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)F[id(i,j,k)]=f([lo[0]+i*st,lo[1]+j*st,lo[2]+k*st]);
  const vi=new Int32Array(nx*ny*nz).fill(-1),v=[],q=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let c=0,sx=0,sy=0,sz=0,m=0;const g=[];for(let a=0;a<8;a++){const d=F[id(i+(a&1),j+(a>>1&1),k+(a>>2))];g.push(d);if(d<0)m|=1<<a}
    if(m===0||m===255)continue;
    for(let a=0;a<8;a++)for(const b of [1,2,4])if(!(a&b)){const u=g[a],w=g[a|b];if((u<0)!==(w<0)){const t=u/(u-w);sx+=(a&1)+(b===1?t:0);sy+=(a>>1&1)+(b===2?t:0);sz+=(a>>2)+(b===4?t:0);c++}}
    vi[id(i,j,k)]=v.length;v.push([lo[0]+(i+sx/c)*st,lo[1]+(j+sy/c)*st,lo[2]+(k+sz/c)*st])}
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=F[id(i,j,k)]<0;
    const e=(o,a,b,c,d)=>{if(s!==(F[o]<0)){const t=[vi[a],vi[b],vi[c],vi[d]];if(t.every(x=>x>=0))q.push(s?t:t.reverse())}};
    e(id(i+1,j,k),id(i,j-1,k-1),id(i,j,k-1),id(i,j,k),id(i,j-1,k));
    e(id(i,j+1,k),id(i-1,j,k-1),id(i-1,j,k),id(i,j,k),id(i,j,k-1));
    e(id(i,j,k+1),id(i-1,j-1,k),id(i,j-1,k),id(i,j,k),id(i-1,j,k))}
  const e=st*.35,N=v.map(p=>V.norm([0,1,2].map(a=>{const x=[...p],y=[...p];x[a]+=e;y[a]-=e;return f(x)-f(y)})));
  return{v,N,q};
}
const LOOKS={
  you:{girth:1,hair:0,hairC:[.035,.03,.035],skin:[.80,.52,.36],top:0,c1:[.86,.89,.94],c2:[.03,.12,.62],pant:[.035,.05,.13],shoe:[.09,.05,.03]},
  taka:{girth:.9,hair:1,hairC:[.42,.20,.05],skin:[.82,.55,.40],top:1,c1:[.62,.03,.03],c2:[.92,.90,.86],pant:[.05,.07,.13],shoe:[.75,.75,.72]},
  gou:{girth:1.28,hair:2,hairC:[.03,.025,.03],skin:[.66,.38,.24],top:2,c1:[.33,.02,.05],c2:[.95,.66,.12],pant:[.025,.025,.03],shoe:[.05,.05,.05]},
  haru:{girth:1.24,hair:0,hairC:[.30,.13,.05],skin:[.84,.58,.42],top:2,c1:[.03,.16,.34],c2:[.90,.90,.92],pant:[.12,.10,.08],shoe:[.6,.3,.08]},
  jin:{girth:1.02,hair:1,hairC:[.62,.62,.70],skin:[.74,.48,.34],top:1,c1:[.035,.03,.05],c2:[.85,.55,.08],pant:[.03,.03,.04],shoe:[.5,.05,.05]},
  rei:{girth:.95,hair:3,hairC:[.05,.045,.09],skin:[.86,.62,.49],top:3,c1:[.42,.03,.09],c2:[.88,.88,.86],pant:[.11,.11,.12],shoe:[.06,.03,.02],glasses:1}
};
function buildHuman(G,look){
  const B=BIND,g=look.girth,out=[],idx=[];
  const HP=B.H,rel=p=>[p[0]-HP[0],p[1]-HP[1],p[2]-HP[2]];
  const seg=[[B.P,[0,1.22,0],.2],[[0,1.5,0],B.N,.2],[B.N,B.H,.1],[B.sL,B.eL,.09],[B.eL,B.wL,.07],[B.wL,[.64,1.04,.05],.06],[B.sR,B.eR,.09],[B.eR,B.wR,.07],[B.wR,[-.64,1.04,.05],.06],
    [B.hL,B.kL,.13],[B.kL,B.aL,.1],[B.aL,B.tL,.05],[B.hR,B.kR,.13],[B.kR,B.aR,.1],[B.aR,B.tR,.05]];
  const add=(f,lo,hi,st,part,bones)=>{const m=surfaceNets(f,lo,hi,st),o=out.length/10;
    m.v.forEach((p,i)=>{let b0=bones[0],b1=bones[0],w=0;
      if(bones.length>1){let d=bones.map(b=>[segD(p,seg[b][0],seg[b][1])-seg[b][2],b]).filter(([,b])=>!((b>=3&&b<=5||b>=9&&b<=11)&&p[0]<-.02)&&!((b>=6&&b<=8||b>=12)&&p[0]>.02)).sort((a,b)=>a[0]-b[0]);
        b0=d[0][1];if(d[1]){b1=d[1][1];const t=clamp(1-(d[1][0]-d[0][0])/.13,0,1);w=.5*t*t*(3-2*t)}}
      out.push(...p,...m.N[i],b0,b1,w,part)});
    for(const [a,b,c,d] of m.q){const tri=(i,j,k)=>{const A=m.v[i],n=V.cross(V.sub(m.v[j],A),V.sub(m.v[k],A));if(V.dot(n,m.N[i])<0)[j,k]=[k,j];idx.push(o+i,o+j,o+k)};tri(a,b,c);tri(a,c,d)}};
  const sym=p=>[Math.abs(p[0]),p[1],p[2]];
  // 上着
  add(p=>{const q=sym(p);let d=ell(p,[0,1.6,-.005],[.265*g,.25,.185*g]);d=smin(d,ell(p,[0,1.32,.01+.03*(g-1)],[.215*g,.26,.165*g*(g>1.1?1.12:1)]),.1);d=smin(d,ell(p,[0,1.1,0],[.225*g,.13,.17*g]),.06);
    d=smin(d,cap(q,[.12,1.77,-.01],[.29,1.73,-.01],.075,.095*g),.07);const a=.5+.5*g;d=smin(d,cap(q,B.sL,B.eL,.1*a,.082*a),.05);d=smin(d,cap(q,B.eL,[.565,1.205,.024],.082*a,.066*a),.03);
    d=smin(d,cap(p,[0,1.84,-.01],[0,1.885,-.005],.118,.112),.025);d=smax(d,-cap(p,[0,1.8,.0],[0,2.1,.03],.09,.1),.012);return smax(d,1.02-p[1],.02)},[-.72,.98,-.34*g],[.72,1.96,.36*g],.0235,0,[0,1,3,4,6,7]);
  // ズボン
  add(p=>{const q=sym(p);let d=ell(p,[0,1.08,0],[.21*g,.13,.155*g]);d=smin(d,cap(q,[.115,1.03,0],B.kL,.135*g,.1),.05);d=smin(d,cap(q,B.kL,[.183,.17,-.025],.1,.092),.04);return smax(d,.13-p[1],.015)},[-.36,.08,-.26],[.36,1.24,.26],.0245,1,[0,9,10,12,13]);
  // 靴
  for(const s of [1,-1])add(p=>{const q=[p[0]*s,p[1],p[2]];let d=cap(q,[.185,.085,-.06],[.215,.07,.17],.085,.078);d=smin(d,cap(q,[.185,.12,-.03],[.185,.19,-.03],.07,.07),.04);return smax(d,.005-p[1],.012)},[s>0?.06:-.33,-.03,-.19],[s>0?.33:-.06,.25,.29],.019,2,[s>0?11:14]);
  // 手（こぶし）
  for(const s of [1,-1])add(p=>{const q=[p[0]*s,p[1],p[2]];let d=ell(q,[.625,1.085,.05],[.06,.078,.075]);d=smin(d,cap(q,B.wL,[.55,1.24,.015],.052,.05),.03);for(let i=0;i<4;i++)d=smin(d,cap(q,[.6+.008*i,1.035+i*.0,.0+i*.034],[.655,1.02+.01*i,.0+i*.034],.024,.02),.012);d=smin(d,cap(q,[.585,1.1,.1],[.56,1.045,.115],.025,.02),.012);return d},[s>0?.46:-.76,.96,-.08],[s>0?.76:-.46,1.27,.17],.0125,3,[s>0?5:8]);
  // 首
  add(p=>cap(p,[0,1.78,-.015],[0,2.03,.0],.098*(.6+.4*g),.09*(.6+.4*g)),[-.14,1.7,-.15],[.14,2.12,.14],.024,3,[1,2]);
  // 頭
  const fat=(g-1)*.1;
  add(P=>{const p=rel(P),q=sym(p);let d=ell(p,[0,.065,-.02],[.232,.245,.25]);d=smin(d,ell(p,[0,-.08,.035],[.195+fat,.235,.2]),.06);d=smin(d,ell(p,[0,-.205,.07],[.14+fat,.1,.13]),.07);
    d=smin(d,ell(q,[.105,-.075,.14],[.075+fat*.5,.075,.07]),.06);d=smin(d,cap(q,[.04,.075,.212],[.13,.07,.175],.026,.024),.04);
    d=smax(d,-ell(q,[.088,.02,.245],[.052,.036,.035]),.03);d=smin(d,ell(q,[.088,.02,.17],[.056,.05,.056]),.012);
    d=smin(d,cap(p,[0,.035,.222],[0,-.055,.268],.018,.03),.03);d=smin(d,ell(q,[.027,-.065,.238],[.022,.018,.024]),.016);
    d=smin(d,ell(q,[.232,-.015,-.015],[.024,.068,.045]),.02);d=smin(d,ell(p,[0,-.152,.222],[.055,.02,.026]),.025);return d},[HP[0]-.3,HP[1]-.35,HP[2]-.32],[HP[0]+.3,HP[1]+.36,HP[2]+.34],.0135,4,[2]);
  // 髪
  const hs=look.hair,sp=[];let sd=5;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  if(hs===0){for(let i=0;i<9;i++){const x=-.17+i*.043;sp.push([[x*.7,.29,.1],[x*1.1+(R()-.5)*.05,.115+R()*.05,.235-Math.abs(x)*.35],.05,.012])}for(let i=0;i<14;i++){const a=R()*6.28;sp.push([[Math.cos(a)*.13,.25,Math.sin(a)*.12-.05],[Math.cos(a)*.24,.3+R()*.06,Math.sin(a)*.22-.06],.055,.01])}}
  if(hs===1)for(let i=0;i<26;i++){const a=i*2.4,r=Math.sqrt(i/26);sp.push([[Math.cos(a)*r*.17,.22-.06*r,Math.sin(a)*r*.18-.03],[Math.cos(a)*r*.34,.47-.2*r+R()*.06,Math.sin(a)*r*.32-.02],.06,.006])}
  if(hs===2){sp.push([[0,.23,.05],[0,.25,.33],.12,.1]);sp.push([[-.1,.2,.05],[-.06,.23,.3],.1,.08]);sp.push([[.1,.2,.05],[.06,.23,.3],.1,.08]);sp.push([[0,-.28,.17],[0,-.33,.18],.035,.02])}
  if(hs===3){for(let i=0;i<8;i++){const t=i/7;sp.push([[.07,.3,.06],[-.2+t*.24,.1+t*.05,.2-(.5-t)*(.5-t)*.2],.06,.02])}for(const s of [-1,1])for(let i=0;i<4;i++)sp.push([[s*.2,.1,.08-i*.08],[s*.245,-.13,.09-i*.09],.055,.02])}
  add(P=>{const p=rel(P);let d=ell(p,[0,.082,-.045],[.257,.252,.257]);const cut=(p[2]-.085)*.78-(p[1]-.15)*.62;d=smax(d,cut,.03);d=smax(d,-.17-p[1]+Math.max(0,-p[2]-.05)*-.3,.03);d=smax(d,-(p[1]+.02+Math.max(0,-p[2])*1.6)*.6,.03);
    for(const [a,b,r0,r1] of sp)d=smin(d,cap(p,a,b,r0,r1),.018);return d},[HP[0]-.4,HP[1]-.42,HP[2]-.42],[HP[0]+.4,HP[1]+.56,HP[2]+.48],.0175,5,[2]);
  if(look.glasses)add(P=>{const p=rel(P),q=sym(p);const x=q[0]-.09,y=(q[1]-.02),z=q[2]-.252+q[0]*q[0]*1.2;const r=Math.hypot(x,y*1.2)-.062;let d=Math.hypot(r,z)-.0105;d=Math.min(d,cap(q,[0,.03,.262],[.03,.03,.255],.01,.01));d=Math.min(d,cap(q,[.152,.03,.225],[.245,.02,.0],.0105,.0105));return d},[HP[0]-.28,HP[1]-.07,HP[2]-.05],[HP[0]+.28,HP[1]+.11,HP[2]+.3],.0085,6,[2]);
  return G.mesh(new Float32Array(out),[[0,3],[1,3],[2,2],[3,1],[4,1]],new Uint32Array(idx));
}
function humanProgs(G){
  const vs=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aB;layout(location=3)in float aW;layout(location=4)in float aK;
  uniform mat4 uB[15];uniform vec4 uBc[12];uniform vec3 uBd[12];uniform vec4 uMouth;uniform float uMess;uniform vec4 uSq;out vec3 P,N,L,Q;flat out float K;
  void main(){vec3 p=aP,n=aN;K=aK;Q=aP;const vec3 H=vec3(0.,2.15,.02);
   if(aK>3.5){vec3 q=p-H;if(aK<4.5||aK>5.5){vec3 q0=q;
      float jw=smoothstep(-.125,-.2,q0.y)*smoothstep(-.12,.08,q0.z);if(aK<4.5){q.y-=jw*uMouth.y*1.75;q.z+=jw*uMouth.y*.12;}
      for(int i=0;i<12;i++){vec3 r=q0-uBc[i].xyz;float d=length(r)/uBc[i].w;if(d<1.){float f=1.-d*d;f=f*f*(aK>5.5?.8:1.);q+=uBd[i]*f;float fp=-4.*(1.-d*d)*d/uBc[i].w;n-=(d>1e-4?r/(d*uBc[i].w):vec3(0.))*fp*dot(uBd[i],aN);}}
      if(aK<4.5){vec2 e=(q.xy-vec2(0.,-.14-uMouth.y))/max(uMouth.xy,vec2(.001));float m=1.-dot(e,e);if(m>0.&&q0.z>0.)q.z-=min(m*2.,1.)*uMouth.y*.75;}
     }else{float h=sin(q.x*41.+q.y*17.)*sin(q.z*37.+q.y*23.)+.6*sin(q.x*83.+q.z*61.);q+=normalize(q+vec3(0.,.08,0.))*max(h,-.3)*uMess*.085;q.x+=uMess*.05*sin(q.y*30.);}
     L=q;float wv=sin(q.y*11.+uSq.w)*uSq.z;q.y=(q.y+.3)*(1.-uSq.x)-.3;q.xz*=1.+uSq.x*.62;q.x+=q.y*uSq.y+wv;p=q+H;}else L=p;
   int a=int(aB.x+.5),b=int(aB.y+.5);mat4 M=uB[a]*(1.-aW)+uB[b]*aW;vec4 w=M*vec4(p,1.);P=w.xyz;N=mat3(M)*n;gl_Position=uVP*w;}`;
  G.prog('human',vs,`in vec3 P,N,L,Q;flat in float K;uniform vec3 uC1,uC2,uSkin,uPant,uShoe,uHair;uniform float uTop,uHurt,uFlash;uniform vec4 uMouth;uniform vec4 uEyeS;uniform vec4 uBrow;uniform vec4 uMood;out vec4 o;
  float sg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
  void main(){int k=int(K+.5);vec3 n=normalize(N),c;float spec=.12,pw=20.,wrap=0.;vec3 v=normalize(uEye-P);float add=0.;
   if(k==0){float f=fbm(Q.xy*vec2(9.,5.)+Q.z*6.)-.5;n=normalize(n+vec3(f*.55,f*.25,f*.3));bool fr=Q.z>.02;float ax=abs(Q.x);c=uC1;int t=int(uTop+.5);bool sl=ax>.3&&Q.y<1.74;
     if(t==0){if(fr){float w=.026+.028*clamp((1.8-Q.y)*1.6,0.,1.);float tilt=uHurt*.22*(1.8-Q.y);float x=Q.x-tilt;w*=1.-smoothstep(1.2,1.14,Q.y);if(abs(x)<w&&Q.y>1.13&&Q.y<1.85){c=uC2;c*=.75+.5*step(.5,fract((Q.y+x*.8)*11.));spec=.3;}else if(ax<.006&&Q.y<1.8)c*=.6;}
       if(Q.y>1.835)c=mix(c,vec3(.95),.7);if(ax>.1&&ax<.2&&fr&&Q.y>1.52&&Q.y<1.525)c*=.55;}
     if(t==1){if(sl||ax>.2){float d=abs(dot(Q.xy-vec2(sign(Q.x)*.38,1.58),vec2(sign(Q.x)*.87,.49)));if(d<.028&&abs(n.z)<2.&&Q.z>-.2&&(d<.01||d>.018))c=uC2;}if(fr&&ax<.008)c=vec3(.8);if(Q.y>1.84)c=uC2;if(Q.y<1.08)c=uC2*.8;spec=.2;pw=16.;}
     if(t==2){vec2 q=Q.xy-vec2(0.,1.5);if(fr&&ax<.05&&Q.y>1.1){c=vec3(.85,.84,.8);}if(fr&&ax>.05&&ax<.062)c=uC2;if(!fr){float r=length(q);if(r<.13&&r>.105||r<.07)c=uC2;}if(Q.y>1.84||Q.y<1.08||(ax>.53))c=uC2*.9;spec=.3;pw=22.;}
     if(t==3){if(sl||Q.y>1.835)c=uC2;else if(fr){float vv=(Q.y-1.52)*.42;if(ax<vv){c=uC2;if(ax<.03)c=vec3(.05,.05,.09);}else if(ax<vv+.012)c*=.5;}if(!sl&&Q.y<1.1)c*=.7;}
     float d=smoothstep(.60,.70,fbm(Q.xy*6.+Q.z*4.+3.));c=mix(c,vec3(.17,.13,.10),d*uHurt*.85);}
   else if(k==1){float f=fbm(Q.xy*vec2(9.,6.)+Q.z*5.)-.5;n=normalize(n+vec3(f*.5,f*.2,f*.3));c=uPant;if(Q.y>1.05&&Q.y<1.1)c=vec3(.04,.03,.02);if(uTop>.5&&uTop<1.5&&abs(Q.x)>.19&&abs(Q.z)<.022)c=vec3(.85);float d=smoothstep(.6,.7,fbm(Q.xy*7.+9.));c=mix(c,vec3(.2,.16,.12),d*uHurt*.7);}
   else if(k==2){c=uShoe;if(Q.y<.032)c=vec3(.35)*uShoe+.04;spec=.5;pw=40.;}
   else if(k==5){c=uHair;float f=noise(vec2(atan(Q.x,Q.z+.1)*26.,Q.y*5.));n=normalize(n+vec3(f-.5,0.,f-.5)*.6);c*=.7+.7*f;spec=.5;pw=26.;}
   else if(k==6){c=vec3(.03);spec=1.;pw=60.;}
   else{c=uSkin;wrap=.22;spec=.16;
    if(k==4){float ax=abs(L.x);bool fr=L.z>.02;vec3 b=Q-vec3(0.,2.15,.02);float bx=abs(b.x);
      c=mix(c,c*vec3(1.05,.72,.66),smoothstep(.09,.0,length(b.xy*vec2(1.,1.1)-vec2(sign(b.x)*.12,-.08)))*(.35+uMood.x*.9)*step(0.,b.z));
      c=mix(c,vec3(.75,.10,.07),uMood.x*.28);c*=1.-.25*smoothstep(-.18,-.3,b.y);
      // あざ
      float bz=fbm(b.xy*22.);float br=smoothstep(.115,.03,length(b.xy-vec2(-.088,.01))+bz*.035)*uMood.y+smoothstep(.12,.03,length(b.xy-vec2(.1,-.09))+bz*.04)*uMood.z;c=mix(c,vec3(.30,.10,.26),clamp(br,0.,1.)*.62*step(0.,b.z));
      if(fr){
       // 目
       for(int s=0;s<2;s++){float sx=s==0?1.:-1.;vec2 e=b.xy-vec2(sx*.088,.02);float op=s==0?uEyeS.x:uEyeS.y;vec2 q=e/vec2(.05,.037);float lid=1.-op*2.;float ang=uBrow.y*.6*(-e.x*sx)/.05;float inE=dot(q,q);
         if(inE<1.25&&b.z>.1){bool open=q.y<(-lid)+ang*.35+.0&&q.y>-op*1.02&&inE<1.;
           if(open){vec2 ir=e-vec2(uEyeS.z*.017,uEyeS.w*.012);float r=length(ir);c=vec3(.88,.87,.85)*(.8+.2*smoothstep(1.,.3,inE));c=mix(c,vec3(.8,.25,.2),uMood.x*.3*smoothstep(.3,1.,inE));if(r<.0215)c=vec3(.10,.05,.03);if(r<.011)c=vec3(.005);if(length(ir-vec2(-.007,.009))<.0055)c=vec3(1.6);spec=.8;pw=80.;}
           else if(abs(q.y+lid-ang*.35)<.17&&inE<1.12)c=mix(c,vec3(.03,.02,.02),.9);else if(inE<1.){c*=.86;}}
         // まゆ
         vec2 a=vec2(sx*.036,.083+uBrow.x*.03-uBrow.y*.036),z=vec2(sx*.138,.09+uBrow.x*.03+uBrow.y*.02);if(sg(b.xy,a,z)<.0135-.004*smoothstep(.05,.14,bx)&&b.z>.05)c=uHair*.6+.008;}
       // 口
       float hm=uMouth.y,wm=uMouth.x;vec2 q=L.xy-vec2(0.,-.14-hm);
       if(hm>.008){vec2 e=q/vec2(wm,hm);float d=dot(e,e);if(d<1.){c=vec3(.16,.012,.015)*(.5+.5*d);float ty=hm*sqrt(max(0.,1.-e.x*e.x));if(q.y>ty-min(.026,hm*.55)&&abs(e.x)<.86){c=vec3(.93,.91,.86);if(abs(fract(q.x*34.+.5)-.5)<.05)c*=.6;if(uMood.y>.85&&q.x>.012&&q.x<.04)c=vec3(.05,.01,.01);}
           else if(q.y<-ty+min(.016,hm*.3)&&abs(e.x)<.7)c=vec3(.85,.83,.78);else if(length(q-vec2(0.,-hm*.62))<wm*.62&&hm>.03)c=vec3(.72,.14,.14)*(.8+.3*e.y);n=normalize(mix(n,v,.7));spec=.5;pw=40.;}
         else if(d<1.+.05/hm*.55){c=mix(c,vec3(.62,.16,.13),.75);spec=.4;}}
       else{float y=q.y-uMouth.z*(L.x*L.x*9.-.02);if(ax<wm&&abs(y)<.0045)c=vec3(.16,.03,.03);else if(ax<wm*.95&&abs(y)<.017)c=mix(c,vec3(.62,.2,.17),.6);if(uMouth.w>.5&&ax<wm&&abs(y)<.02){c=vec3(.9,.88,.83);if(abs(y)<.003||abs(fract(L.x*40.)-.5)<.05)c*=.35;}}
       if(length(b.xy-vec2(sign(b.x)*.014,-.082))<.0075&&b.y<-.07)c*=.3;
       // 怒りマーク
       vec2 w=(b.xy-vec2(-.13,.15))*uMood.w;if(uMood.w>.01){vec2 aw=abs(w/uMood.w/uMood.w);float cr=min(abs(aw.x-.012),abs(aw.y-.012));if(max(aw.x,aw.y)<.042&&cr<.0055&&min(aw.x,aw.y)>.006*0.&&max(aw.x,aw.y)>.012)c=vec3(.75,.02,.02);}
       // 汗
       if(uMood.x>.2){vec2 dp=fract(b.xy*vec2(13.,8.)+vec2(0.,uTime*.35))-.5;float h=hash(floor(b.xy*vec2(13.,8.)+vec2(0.,uTime*.35)));if(h>.72&&length(dp*vec2(1.,1.3))<.13&&b.y>-.05){c+=.12;spec=1.4;}}
      }}
     if(k==3)c=mix(c,vec3(.17,.13,.1),smoothstep(.62,.72,fbm(Q.xy*17.))*uHurt*.5);
     c=mix(c,c*vec3(1.,.72,.62),.22*pow(1.-max(dot(n,v),0.),2.));}
   float sh=shadow(P,normalize(N));float nl=max((dot(n,uSun)+wrap)/(1.+wrap),0.);if(wrap>0.)sh=mix(sh,1.,.12);
   float ao=mix(.72,1.,smoothstep(.0,.7,P.y));vec3 C=c*(amb(n)*ao*1.12+SUNC*nl*sh);
   vec3 H=normalize(v+uSun);C+=SUNC*spec*pow(max(dot(n,H),0.),pw)*sh;C+=vec3(1.,.86,.66)*pow(1.-max(dot(n,v),0.),3.5)*.38*(.4+.6*max(n.y,0.));
   C=mix(C,vec3(1.5,1.35,1.1),uFlash*.4);o=vec4(tone(fog(C,P)),1.);}`);
  G.prog('humanD',vs,`void main(){}`,false);
}
// ── 行列ヘルパー（3x3は列ベクトル3本）
const m3v=(m,v)=>[m[0][0]*v[0]+m[1][0]*v[1]+m[2][0]*v[2],m[0][1]*v[0]+m[1][1]*v[1]+m[2][1]*v[2],m[0][2]*v[0]+m[1][2]*v[1]+m[2][2]*v[2]];
const m3m=(a,b)=>[m3v(a,b[0]),m3v(a,b[1]),m3v(a,b[2])];
const arcM=(a,b)=>{const v=V.cross(a,b),c=V.dot(a,b);if(c<-.999)return[[-1,0,0],[0,-1,0],[0,0,1]];const k=1/(1+c);return[[v[0]*v[0]*k+c,v[0]*v[1]*k+v[2],v[0]*v[2]*k-v[1]],[v[1]*v[0]*k-v[2],v[1]*v[1]*k+c,v[1]*v[2]*k+v[0]],[v[2]*v[0]*k+v[1],v[2]*v[1]*k-v[0],v[2]*v[2]*k+c]]};
const frame=(up,right)=>{const y=V.norm(up),z=V.norm(V.cross(right,y));return[V.cross(y,z),y,z]};
const ik=(A,T,l1,l2,pole)=>{let d=V.sub(T,A),L=V.len(d);const m=(l1+l2)*.995;if(L>m){T=V.mad(A,d,m/L);d=V.sub(T,A);L=m}const u=V.norm(d),a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a));let p=V.mad(pole,u,-V.dot(pole,u));p=V.norm(p);return[V.add(V.mad(A,u,a),V.mul(p,h)),T]};
const LEN={ua:V.len(V.sub(BIND.eL,BIND.sL)),fa:V.len(V.sub(BIND.wL,BIND.eL)),th:V.len(V.sub(BIND.kL,BIND.hL)),sh:V.len(V.sub(BIND.aL,BIND.kL))};
function boneMats(p,out){
  const B=BIND,set=(i,R,jb,jc)=>{const t=V.sub(jc,m3v(R,jb));out.set([...R[0],0,...R[1],0,...R[2],0,...t,1],i*16);return R};
  const pel=set(0,frame(V.sub(p.S,p.P),V.sub(p.hL,p.hR)),B.P,p.P),ch=set(1,frame(V.sub(p.N,p.S),V.sub(p.sL,p.sR)),B.N,p.N);
  const hz=V.norm(V.sub(p.F,p.H)),hx=V.norm(V.cross(V.sub(p.H,p.N),hz)),hy=V.cross(hz,hx);set(2,[hx,hy,hz],B.H,p.H);
  const limb=(i,par,a,b)=>{const bd=V.norm(V.sub(B[b],B[a])),cd=V.norm(V.sub(p[b],p[a]));return set(i,m3m(arcM(V.norm(m3v(par,bd)),cd),par),B[a],p[a])};
  const h1=limb(4,limb(3,ch,'sL','eL'),'eL','wL');set(5,h1,B.wL,p.wL);const h2=limb(7,limb(6,ch,'sR','eR'),'eR','wR');set(8,h2,B.wR,p.wR);
  limb(11,limb(10,limb(9,pel,'hL','kL'),'kL','aL'),'aL','tL');limb(14,limb(13,limb(12,pel,'hR','kR'),'kR','aR'),'aR','tR');
}
class Spring{constructor(k=120,d=12){this.k=k;this.d=d;this.x=0;this.v=0}step(dt,t=0){const n=Math.ceil(dt/.012);dt/=n||1;for(let i=0;i<n;i++){this.v+=((t-this.x)*this.k-this.v*this.d)*dt;this.x+=this.v*dt}return this.x}}
class Body{
  constructor(side,look){this.side=side;this.look=look;this.reset()}
  reset(){const S=(k,d)=>new Spring(k,d);this.s={lean:S(90,11),hp:S(150,10),hy:S(130,9),hr:S(110,8),kb:S(26,8),cr:S(110,13),belly:S(110,11),j1:S(260,9),j2:S(240,8),arm:S(80,10),sq:S(190,6.5),sk:S(150,6),eye:S(210,9),hair:S(60,4),mo:S(420,30)};
    this.shout=0;this.big=0;this.t=Math.random()*9;this.mode='fight';this.pts=null;this.flash=0;this.dent=0;this.dentS=1;this.swell=0;this.red=0;this.point=0;this.blink=2;this.face={};this.hurtT=9;
    this.base=[this.side?4.65:-4.65,0,0];this.yaw=(this.side?-1:1)*.95;this.mouthAmt=0;this.mats=new Float32Array(240)}
  fire(w,dur){this.shout=dur;this.shoutW=w;this.big=w.big?1:w.k==='M'?.55:.2;this.s.lean.v+=2+this.big*4.5;this.s.hp.v+=-1.5-this.big*2;this.point=w.big?0:1}
  hurt(part,dmg,big){const k=clamp(dmg/4,.35,2.2)*(big?1.4:1);this.hurtT=0;this.flash=1;const s=this.s,r=Math.random()<.5?-1:1;
    if(part==='face'){s.hy.v+=r*9*k;s.hp.v-=3*k;s.j1.v+=7*k;this.dent=1;this.dentS=r}
    else if(part==='head'){s.hp.v-=11*k;s.lean.v-=2.5*k}
    else if(part==='chest'){s.lean.v-=6*k;s.hp.v+=4*k}else{s.belly.v+=6*k;s.lean.v+=6*k;s.hp.v+=4*k;s.cr.v+=2.5*k}
    s.kb.v+=1.7*k;s.arm.v+=5*k;s.j2.v+=6*k;
    const c=big?1:.32;s.sq.v+=(part==='head'?1:-.75)*7.5*c;s.sk.v+=r*8*c;s.eye.v+=17*c;s.hair.v+=9*c;this.bigHurt=big?1:0} // 頭がつぶれて伸び、目が飛び出す
  toWorld(l){const c=Math.cos(this.yaw),s=Math.sin(this.yaw);return[this.base[0]+l[0]*c+l[2]*s,this.base[1]+l[1],this.base[2]-l[0]*s+l[2]*c]}
  update(dt,st){ // st:{hp01,breath,charge(0..1),exhausted}
    this.t+=dt;const s=this.s,t=this.t,h=st.hp01;this.hurtT+=dt;this.flash=Math.max(0,this.flash-dt*7);this.dent=Math.max(0,this.dent-dt*4);this.shout=Math.max(0,this.shout-dt);
    const weak=clamp((.4-h)/.4,0,1),tired=st.exhausted?1:clamp((22-st.breath)/22,0,1),sh=this.shout>0&&!st.guard?1:0,gu=this.mode==='fight'?st.guard||0:0,sn=this.mode==='fight'?st.stun||0:0,win=this.mode==='win',lose=this.mode==='lose',chg=st.charge||0;
    this.mouthAmt=s.mo.step(dt,gu?.08:sn>.1&&this.hurtT>.4?.42:win?.75:lose?.18:sh?.55+.45*this.big:tired>.3?.25+.12*Math.sin(t*9):this.hurtT<.45&&this.bigHurt?1.1:this.hurtT<.25?.5:0);
    const lean=s.lean.step(dt,gu?(gu===2?.3:.16):sn>.1?-.1+Math.sin(t*7)*.1:win?-.12:lose?.75:sh?.12+.24*this.big:chg?-.16-.12*chg:tired*.42+weak*.14+.05),hp=s.hp.step(dt,gu?.2:win?-.3:lose?.5:sh?-.1*this.big:chg?-.18*chg:tired*.15),hy=s.hy.step(dt),hr=s.hr.step(dt,(sn>.1?Math.sin(t*9)*.55:0)+Math.sin(t*1.3)*.08*(1+weak*2)+(lose?.25:0)),kb=s.kb.step(dt),cr=s.cr.step(dt,lose?.3:chg*.1+tired*.09+weak*.05),bl=s.belly.step(dt),arm=s.arm.step(dt);
    s.j1.step(dt);s.j2.step(dt);for(const n of ['sq','sk','eye','hair'])s[n].step(dt);
    if(this.mode==='rag'){this.rag(dt);this.calcFace(dt,h,st,tired,weak);return}
    const br=Math.sin(t*(2.4+tired*5))*(.008+.02*tired),wob=weak*Math.sin(t*1.9)*.07,tr=chg*Math.sin(t*55)*.012;
    const p={},z0=-kb*.42-bl*.12;
    p.P=[wob+tr*.5,1.12-cr*.55+br*.3,z0-(lean>0?lean*.1:0)];
    const L=lean+bl*.12,ax=(v,a)=>[v[0],v[1]*Math.cos(a)-v[2]*Math.sin(a),v[1]*Math.sin(a)+v[2]*Math.cos(a)];
    p.S=V.add(p.P,ax([0,.25,-bl*.08],L*.45));p.N=V.add(p.S,ax([wob*.4,.48+br,0],L));
    const tw=hy*.1+(sh&&this.point?.28:0),sx=.3,cT=Math.cos(tw),sT=Math.sin(tw);
    const shp=q=>V.add(p.N,ax([q*sx*cT,-.13+br+(chg?.03:0),-q*sx*sT],L));p.sL=shp(1);p.sR=shp(-1);
    const a=L*.75+hp;p.H=V.add(p.N,ax([hr*.12,.29,.03],a));
    const f0=[Math.sin(hy)*.3,0,Math.cos(hy)*.3];p.F=V.add(p.H,ax(f0,a*.8));p.F=[p.F[0],p.F[1],p.F[2]];
    // 手の目標
    let l=[.36,1.22+Math.sin(t*3)*.02,.26],r=[-.36,1.24+Math.sin(t*3+1)*.02,.24];
    if(win){l=[.42,2.5+Math.sin(t*9)*.07,.1];r=[-.42,2.5+Math.sin(t*9+.6)*.07,.1]}
    else if(lose||tired>.6){l=[.2,.72,.3+z0];r=[-.2,.72,.3+z0]}
    else if(chg){l=[.4,1.34+chg*.1+tr,.3];r=[-.4,1.34+chg*.1-tr,.3]}
    else if(sh){if(this.point){r=[-.1,1.72,.85];l=[.42,1.15,.05]}else{const w=this.big;l=[.62+.1*w,1.12-.1*w,-.2*w];r=[-.62-.1*w,1.12-.1*w,-.2*w]}}
    if(sn>.1){l=[.62,1.05+Math.sin(t*8)*.12,.05];r=[-.62,1.05+Math.sin(t*8+2)*.12,.05]}
    if(gu===1){l=V.add(p.H,[.31,-.1,-.05]);r=V.add(p.H,[-.31,-.1,-.05])}       // 両手で耳をふさぐ
    if(gu===2){l=[-.1,1.3,.36+z0];r=[.12,1.16,.4+z0]}                          // 腹をかばう
    const k=clamp(arm,0,1.4)*(gu?.12:1);l=V.add(l,[.35*k,.42*k,.12*k]);r=V.add(r,[-.3*k,.3*k,.2*k]);
    const q=1-Math.exp(-dt*(gu?34:sh?26:13));this.hl=this.hl?V.mix(this.hl,l,q):l;this.hr=this.hr?V.mix(this.hr,r,q):r;
    [p.eL,p.wL]=ik(p.sL,V.add(this.hl,[0,-cr*.3,z0]),LEN.ua,LEN.fa,[.75,-.45,-.6]);[p.eR,p.wR]=ik(p.sR,V.add(this.hr,[0,-cr*.3,z0]),LEN.ua,LEN.fa,[-.75,-.45,-.6]);
    p.hL=V.add(p.P,[.13,-.03,0]);p.hR=V.add(p.P,[-.13,-.03,0]);const st0=z0*.92;
    const fl=[.24,.13,st0+.16],fr=[-.24,.13,st0-.2];[p.kL,p.aL]=ik(p.hL,fl,LEN.th,LEN.sh,[.25,0,1]);[p.kR,p.aR]=ik(p.hR,fr,LEN.th,LEN.sh,[-.25,0,1]);
    p.tL=V.add(p.aL,[.05,-.08,.225]);p.tR=V.add(p.aR,[-.08,-.08,.22]);
    const w={};for(const n of PN)w[n]=this.toWorld(p[n]);this.pts=w;this.calcFace(dt,h,st,tired,weak)}
  calcFace(dt,h,st,tired,weak){
    const f=this.face,s=this.s,t=this.t,chg=st.charge||0,ko=this.mode==='rag',win=this.mode==='win',m=clamp(this.mouthAmt,0,1.25);
    const lv=1-h;this.swell+=(lv-this.swell)*Math.min(1,dt*7);const w=this.swell,j1=s.j1.x,j2=s.j2.x;
    const nf=this.side?1:-1,sw=clamp((w-.2)/.75,0,1),sw2=clamp((w-.45)/.5,0,1),sw3=clamp((w-.62)/.38,0,1);
    f.mouth=[.036+.055*m+(win?.02:0)+sw3*.012,m<.06?0:.012+.088*m,win?1:h<.3?-1:-.6,(m<.06&&h>.35&&!chg&&!win)?1:0];if(chg>0){f.mouth=[.022,0,0,0]}
    this.blink-=dt;if(this.blink<-.12)this.blink=1.5+Math.random()*3;const bl=this.blink<0?.05:1,pop=clamp(s.eye.x*1.5,0,1)+(ko?.55:0),hurt=this.hurtT<.22&&pop<.35;
    const gu=st.guard||0,sn=this.mode==='fight'&&st.stun>.1?1:0;const e=gu===1?.05:sn?.9:ko?.5:win?.36:(hurt?.12:this.shout>0?.8:.68)*bl,cl=1-.8*sw2;const E=x=>pop>.35?Math.max(x,.98):x;f.eye=[E(e*(nf>0?cl:1-.35*sw3)),E(e*(nf>0?1-.35*sw3:cl)),ko||sn?Math.sin(t*(ko?20:13))*.8:0,ko||sn?Math.cos(t*(ko?20:13))*.8:0];
    f.brow=[ko||sn?1:win?.7:this.shout>0?.1:hurt?.5:0,ko||win||sn?-.5:tired>.6||h<.12?-.6:1,0,0];
    f.mood=[clamp(clamp((w-.18)*1.4,0,.75)+chg*.6+(st.rage||0)*.35,0,1.2),nf<0?sw2:sw3,nf<0?sw3*.8:sw2,h<.85&&!ko&&!win&&(st.rage||0)>.45?1:0];
    f.mess=clamp(Math.max((w-.32)*1.5,0)+Math.abs(s.hair.x)*1.5,0,1.7);const lim=clamp(s.sq.x,-.42,.42);f.sq=[lim,clamp(s.sk.x,-.55,.55),clamp(Math.abs(s.sq.v)*.004,0,.022),t*38];f.hurt=clamp((w-.5)*2,0,1);f.flash=this.flash;
    const d=this.dent,ds=this.dentS;
    // 腫れ・たんこぶ・へこみ（中心+半径 / 押し出し）
    f.bc=[.13,-.09,.15,.17, -.13,-.09,.15,.17, nf*.088,.045,.2,.1, -nf*.1,.17,.17,.11, 0,-.15,.23,.09, nf*.12,-.21,.1,.14, ds*.13,-.07,.17,.16, .13,-.11,.16,.17, -.13,-.11,.16,.17, 0,-.06,.27,.075, .088,.02,.2,.085, -.088,.02,.2,.085];
    const A=sw*.075+sw3*.06+j1*.055*sw,Bq=sw*.045+sw3*.025+j2*.045*sw;const L=nf>0?A:Bq,R=nf>0?Bq:A,pf=chg*.085;
    f.bd=[L,-L*.25,L*.75, -R,-R*.25,R*.75, nf*.012*sw2,-.012*sw2,.045*sw2, -nf*.03*sw2,.09*sw2,.05*sw2, 0,-.012*sw3,.055*sw3, nf*.05*sw3,-.02*sw3,.01, -ds*.15*d,.01*d,-.12*d, pf,0,pf*.7, -pf,0,pf*.7, 0,-.01*sw3,.035*sw3, pop*.02,0,pop*.17, -pop*.02,0,pop*.17];
  }
  // ── KOラグドール（Verlet）
  startRag(vel,spin){this.mode='rag';const p=this.pts;this.prev={};this.rg=0;this.rest=0;const c=p.S;
    for(const n of PN){const r=V.sub(p[n],c),v=V.add(vel,V.cross(spin,r));if(n==='H'||n==='F')v[1]+=1.5;this.prev[n]=V.mad(p[n],v,-1/120)}
    if(!Body.sticks){const T=['P','S','N','sL','sR','hL','hR'],q=[];const ad=(a,b,k=1)=>q.push([a,b,V.len(V.sub(BIND[a],BIND[b])),k]);T.forEach((a,i)=>T.slice(i+1).forEach(b=>ad(a,b)));
      [['N','H'],['H','F'],['N','F'],['sL','eL'],['eL','wL'],['sR','eR'],['eR','wR'],['hL','kL'],['kL','aL'],['aL','tL'],['kL','tL'],['hR','kR'],['kR','aR'],['aR','tR'],['kR','tR']].forEach(a=>ad(...a));ad('H','sL',.3);ad('H','sR',.3);ad('F','sL',.12);ad('F','sR',.12);Body.sticks=q}
    this.hits=[]}
  rag(dt){this.rg+=dt;const p=this.pts,o=this.prev,H=1/120;while(this.rg>=H){this.rg-=H;let mv=0;
      for(const n of PN){const a=p[n],b=o[n],v=V.sub(a,b);mv+=V.len(v);const q=[a[0]+v[0]*.9993,a[1]+v[1]*.9993-17*H*H,a[2]+v[2]*.9993];o[n]=a;p[n]=q}
      for(let i=0;i<9;i++){for(const [a,b,l,k] of Body.sticks){const d=V.sub(p[b],p[a]),L=V.len(d)||1e-4,c=(L-l)/L*.5*k;p[a]=V.mad(p[a],d,c);p[b]=V.mad(p[b],d,-c)}
        for(const n of PN){const r=n==='H'?.24:n==='F'?.05:n[0]==='a'||n[0]==='t'?.06:n==='P'||n==='S'||n==='N'?.19:.1,a=p[n],g=Math.abs(a[0])>7?.14:0;
          if(a[1]<r+g){const vy=(o[n][1]-a[1])/H;if(vy>4&&i===0)this.hits.push([a[0],a[2],vy]);a[1]=r+g;if(i===0){o[n]=[a[0]-(a[0]-o[n][0])*.90,a[1]-Math.min(vy*.38,5)*H,a[2]-(a[2]-o[n][2])*.90]}}
          if(Math.abs(a[0])>8.7){a[0]=Math.sign(a[0])*8.7;o[n][0]=a[0]+(a[0]-o[n][0])*.4}}}
      this.rest=mv/PN.length<.006?this.rest+H:0}}
}
function drawHuman(G,mesh,look,mats,f,prog,vp){
  const g=G.g,u=G.use(prog,vp);g.uniformMatrix4fv(u.uB,false,mats);g.uniform4fv(u.uBc,f.bc);g.uniform3fv(u.uBd,f.bd);g.uniform4fv(u.uMouth,f.mouth);g.uniform1f(u.uMess,f.mess);g.uniform4fv(u.uSq,f.sq);
  if(prog==='human'){g.uniform3fv(u.uC1,look.c1);g.uniform3fv(u.uC2,look.c2);g.uniform3fv(u.uSkin,look.skin);g.uniform3fv(u.uPant,look.pant);g.uniform3fv(u.uShoe,look.shoe);g.uniform3fv(u.uHair,look.hairC);g.uniform1f(u.uTop,look.top);g.uniform1f(u.uHurt,f.hurt);g.uniform1f(u.uFlash,f.flash);g.uniform4fv(u.uEyeS,f.eye);g.uniform4fv(u.uBrow,f.brow);g.uniform4fv(u.uMood,f.mood)}
  G.draw(mesh);
}
