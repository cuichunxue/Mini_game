// ===== 馬・オオカミ・騎手の描画（骨テクスチャ＋インスタンシング＋3段階LOD） =====
const MAXR=176,TW=96;const RIG={},MESH={};let boneTex,boneData=new Float32Array(TW*MAXR*4),PRG={};
// 毛色: 体, 四肢/長毛, 模様(0無地 1ぶち 2連銭 3月毛)
const COATS=[[[.150,.066,.034],[.014,.010,.009],0,'鹿毛'],[[.235,.100,.044],[.21,.088,.042],0,'栗毛'],[[.020,.017,.017],[.008,.007,.008],0,'青毛'],[[.55,.53,.50],[.36,.35,.35],2,'芦毛'],[[.43,.285,.135],[.70,.61,.47],3,'月毛'],[[.30,.21,.115],[.022,.017,.013],0,'河原毛'],[[.175,.078,.040],[.55,.51,.45],1,'駁毛'],[[.066,.035,.023],[.02,.014,.012],0,'黒鹿毛']];
const ACT_VS=`layout(location=0)in vec3 aP;layout(location=1)in float aM;layout(location=2)in vec4 aN;layout(location=3)in uvec4 aB;layout(location=4)in vec4 aW;layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;
uniform sampler2D uBn;
#ifdef DEPTH
uniform mat4 uVP;
#else
${GLSL_ENV}
#endif
out vec3 vR,vW,vN,vRN;out float vM,vA;flat out vec4 vI,vJ;
void main(){int r=int(iA.x+.5);vec3 rp=aP*4.0959375;vec4 a=vec4(0),b=vec4(0),c=vec4(0);
 for(int i=0;i<NB;i++){int k=int(aB[i])*3;float w=aW[i];a+=texelFetch(uBn,ivec2(k,r),0)*w;b+=texelFetch(uBn,ivec2(k+1,r),0)*w;c+=texelFetch(uBn,ivec2(k+2,r),0)*w;}
#if NB<4
 float s=aW[0]+aW[1];a/=s;b/=s;c/=s;
#endif
 vec3 q=rp;
#if KIND==0
 if(iB.w>.5){float bl=smoothstep(.36,.33,abs(rp.z+.02))*smoothstep(1.17,1.21,rp.y);q+=aN.xyz*bl*.014;}
#endif
 vec4 P=vec4(q,1.);vW=vec3(dot(a,P),dot(b,P),dot(c,P));vN=vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz));vR=rp;vRN=aN.xyz;vM=aM;vA=aN.w;vI=iA;vJ=iB;gl_Position=uVP*vec4(vW,1.);}`;
const HORSE_COAT=`
uniform vec3 uC0[8],uC1[8];uniform float uCp[8];
float n3(vec3 p){return texture(uNz,p.xy*.5+p.z*.31).g*.5+texture(uNz,p.zy*.5+p.x*.37).g*.5;}`;
const ACT_FS=`${GLSL_ENV}${GLSL_LIT}
in vec3 vR,vW,vN,vRN;in float vM,vA;flat in vec4 vI,vJ;out vec4 o;
${HORSE_COAT}
void main(){vec3 N=normalize(vN),Vv=normalize(uEye-vW),c;float sp=.12,gls=18.,fz=.10,tr=0.;vec3 p=vR;float ao=vA*vA*.55+vA*.45;vec3 sc=vec3(1.);vec3 em=vec3(0);
#if KIND==0
 int k=int(vI.y+.5);vec3 b=uC0[k],q=uC1[k];float pt=uCp[k],sd=vI.z;
 float nn=n3(p*1.3+sd);c=b*(.80+.42*nn);
 c=mix(c,c*vec3(1.35,1.25,1.1),smoothstep(1.12,.92,p.y)*step(.45,abs(p.z)<.45?1.:0.)*.6);          // 腹は明るく
 float leg=smoothstep(.80,.42,p.y+(nn-.5)*.12);c=mix(c,q,leg*(pt==3.?.0:.92));
 if(pt==2.){float dp=smoothstep(.45,.60,texture(uNz,p.zy*vec2(2.1)+sd).g);c=mix(c*.62,c*1.1,dp*.8+.2*smoothstep(1.,1.7,p.y));}
 if(pt==1.){float pn=texture(uNz,vec2(p.z*.33+sd*.37,p.y*.30+p.x*.12)).r;c=mix(c,vec3(.72,.68,.62),smoothstep(.50,.525,pn));}
 float wb=smoothstep(.14,.06,length((p-vec3(0,1.63,1.49))*vec3(1.,1.,1.)));c=mix(c,vec3(.035,.026,.026),wb*(pt==3.?.45:.8));
 // 流星（顔の白い筋）と白い脚
 float h1=fract(sd*7.31),h2=fract(sd*13.7);vec3 ha=vec3(0,1.985,1.085),hd=normalize(vec3(0,-.33,.385));float ht=dot(p-ha,hd);float bw=mix(.012,.030,h1)*(1.+.4*sin(ht*19.+sd*9.));
 if(h1>.35){float bz=smoothstep(bw+.008,bw-.004,abs(p.x))*smoothstep(.0,.06,ht)*smoothstep(.44,.36,ht)*step(1.03,p.z)*step(.25,dot(vRN,normalize(vec3(0,.385,.33))));c=mix(c,vec3(.80,.77,.72),bz);}
 float lg=(p.x>0.?1.:2.)+(p.z>0.?0.:2.);if(fract(sd*3.7*lg+h2)>.55)c=mix(c,vec3(.75,.72,.67),smoothstep(.36,.31,p.y+.05*nn)*step(p.y,.5));
 float hr=texture(uNz,vec2(p.z*3.+p.x,p.y*9.)).b*.5+texture(uNz,vec2(p.z*7.,p.y*17.+p.x*5.)).b*.5;c*=.90+.2*hr;
 N=normalize(N+(texture(uNz,p.zy*2.3).rgb-.5)*.10);
 sp=.17*(.4+1.1*hr);gls=11.;fz=.26;sc=mix(vec3(1.),b*4.+.3,.45);
 if(vM>.4&&vM<1.6){c=vec3(.075,.062,.055)*(.8+.4*sin(p.y*220.)*.2);sp=.25;}
 if(vM>=1.6){c=vec3(.012,.006,.004);sp=2.5;gls=160.;fz=.5;N=normalize(vN);}
 #ifdef HERO
 if(vJ.w>.5){ // 鞍下の布・腹帯・頭絡
  float ed=abs(p.z+.02);if(ed<.345&&p.y>1.185){float e=min((.345-ed),(p.y-1.185));vec3 cl=vec3(.42,.028,.030);float w=.5+.5*sin(p.z*520.)*sin(p.y*520.);cl*=.8+.3*w;float zg=abs(fract(p.z*9.)-.5)*.06;if(e>.022&&e<.040)cl=vec3(.72,.42,.09);if(e>.055&&e<.085+0.){if(abs(e-.055-zg)<.007)cl=vec3(.75,.68,.52);}c=cl;sp=.03;fz=.18;gls=6.;sc=vec3(1.);}
  else if(abs(p.z-.20)<.034&&p.y<1.25&&p.y>.8){c=vec3(.10,.045,.02);sp=.3;}
  if(p.z>.98&&vM<.5&&p.y>1.55){vec3 r=p-ha;float dn=dot(r,hd);bool st=abs(dn-.315)<.013||abs(dn-.075+abs(p.x)*.12)<.011&&p.z>1.05||(abs(p.x)>.045&&dn>.06&&dn<.44&&abs(dot(r,normalize(vec3(0,.385,.33)))-.0+dn*.10)<.011);if(st){c=vec3(.085,.032,.014);sp=.5;gls=40.;if(length(vec2(dn-.315,dot(r,normalize(vec3(0,.385,.33)))+.03))<.018&&abs(p.x)>.04)c=vec3(.8,.55,.15);}}}
 #endif
 float gd=vI.w;if(gd>0.){c=mix(c,vec3(.95,.55,.12)*(.35+dot(c,vec3(.6))),gd*.50);sp+=gd*.35;fz+=gd*.35;sc=mix(sc,vec3(1.,.75,.3),gd);em=vec3(1.,.55,.12)*gd*pow(1.-max(dot(N,Vv),0.),3.)*.7;}
#elif KIND==1
 float nn=n3(p*2.6+vI.z);c=mix(vec3(.34,.29,.235),vec3(.075,.068,.066),smoothstep(.56,.80,p.y+(nn-.5)*.22));c=mix(c,vec3(.40,.35,.29),smoothstep(.45,.28,p.y)*.7);
 c*=.7+.6*texture(uNz,vec2(p.z*4.,p.y*3.+p.x)).a;float mz=smoothstep(.80,.88,p.z);c=mix(c,vec3(.42,.38,.33),smoothstep(.62,.80,p.z)*smoothstep(.94,.90,p.y)*.8);c=mix(c,vec3(.02),step(.5,vM)*step(vM,1.5));
 if(vM>1.6){c=vec3(.55,.33,.03);em=vec3(1.,.62,.08)*.9;sp=2.;gls=120.;}else sp=.06;fz=.35;
#else
 int m=int(vM+.5);vec3 cl=mix(vec3(.03,.12,.23),vec3(.055,.17,.12),vI.y);vec3 hc=mix(vec3(.022,.014,.011),vec3(.085,.034,.014),vI.y);
 c=m==0?vec3(.56,.30,.185):m==1?cl:m==2?vec3(.105,.075,.05):m==3?vec3(.085,.036,.018):m==4?hc:m==5?vec3(.62,.13,.02):m==6?vec3(.66,.44,.13):m==7?vec3(.010):vec3(.12,.05,.02);
 sp=m==0?.14:m==4?.35:m==7?2.:(m==3||m==8)?.35:.04;gls=m==7?90.:20.;fz=m==1?.22:.14;if(m==0)tr=.35;
 if(m==1){float w=.5+.5*sin(p.y*700.)*sin((p.x+p.z)*700.);c*=.82+.3*w;float d=length(fract(vec2(atan(p.x,p.z+.02)*2.9,p.y*15.))-.5);c=mix(c,vec3(.66,.44,.13),smoothstep(.16,.12,d)*.55);if(abs(p.x-.03-(.0))<.009&&p.z>0.)c=vec3(.66,.44,.13);}
 if(m==4){c*=.7+.6*texture(uNz,vec2(atan(p.x,p.z)*2.2,p.y*.7)).a;}
 if(m==0){float bl=length(vec2(abs(p.x)-.052,(p.y-2.255)))/.03;c=mix(c,vec3(.68,.24,.16),smoothstep(1.,0.,bl)*step(.05,p.z)*.55);if(abs(p.y-2.232)<.0035&&abs(p.x)<.024&&p.z>.08)c=vec3(.26,.07,.05);}
#endif
 float sh=shadow(vW+N*.03),nl=dot(N,uSunD),d=max(nl,0.);vec3 H=normalize(uSunD+Vv);float fr=pow(1.-max(dot(N,Vv),0.),4.);
 float wet=uWet;c*=mix(1.,.62,wet);sp=mix(sp,sp+.35,wet);gls=mix(gls,70.,wet);
 vec3 col=c*(uSunC*d*sh*mix(.55,1.,ao)+amb(N)*ao)+c*uSunC*tr*max(0.,nl*.5+.5)*.3*sh;
 col+=uSunC*sc*sp*pow(max(dot(N,H),0.),gls)*sh*step(0.,nl)*(gls+8.)/40.;
 float rim=pow(1.-max(dot(N,Vv),0.),3.)*pow(max(dot(-Vv,uSunD),0.),1.5);col+=uSunC*(c*1.6+.10)*rim*1.5*sh;   // 逆光の縁
 col+=amb(reflect(-Vv,N))*fr*fz*ao*sc;col+=em;
 o=vec4(tone(fog(col,vW)),1.);}`;
const DEPTH_FS=`in vec3 vR;out vec4 o;void main(){o=vec4(1);}`;
// --- たてがみ・尾 ---
const HAIR_VS=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aD;layout(location=2)in vec4 aT;layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;
uniform sampler2D uBn;
#ifdef DEPTH
uniform mat4 uVP;uniform float uTime;
#else
${GLSL_ENV}
#endif
out vec2 vU;out vec3 vW,vT,vN;flat out vec4 vI;out float vS;
vec3 bn(int b,int r,vec4 P){return vec3(dot(texelFetch(uBn,ivec2(b*3,r),0),P),dot(texelFetch(uBn,ivec2(b*3+1,r),0),P),dot(texelFetch(uBn,ivec2(b*3+2,r),0),P));}
vec3 pt(float t){float L=aD.x,sd=aD.y,ty=aD.z;vec3 p=aP;float sp=iB.x;float ph=uTime*(3.+sp*9.)+sd*17.+iA.z*31.;
 if(ty<.5){vec3 hang=vec3(aT.x*.55,-1.,.05+aT.z*.3),str=vec3(aT.x*(.55+.3*sin(sd*40.)),.18+.35*sin(sd*61.),-1.);vec3 d=normalize(mix(hang,str,clamp(sp*.92,0.,1.)));vec3 up=vec3(aT.x*.35,.55,0.)*(1.-sp*.4);
  p+=(up*t*(1.-t)*.55+d*t*t*.5+d*t*.5)*L;p+=vec3(sin(ph-t*4.),cos(ph*1.13-t*4.5)*.8,sin(ph*.7)*.3)*t*t*L*(.06+.26*sp);p.y+=iB.y*t*L*.5;
  float dn=max(0.,aP.y+.02-p.y),mx=.03+.30*sqrt(dn*.55)*(1.-smoothstep(.5,1.,sp)*.5);if(aT.y<5.5)p.x=aT.x>0.?max(p.x,mx+t*.012):min(p.x,-mx-t*.012);}
 return p;}
void main(){int r=int(iA.x+.5);float t=aD.w;vec3 p=pt(t),q=pt(t+.06);vec3 wp,wq;
 if(aD.z<.5){int b=int(aT.y+.5);wp=bn(b,r,vec4(p,1));wq=bn(b,r,vec4(q,1));}
 else{ // 尾: 尾の骨に沿って4関節
  float s=t*3.999*mix(.75,1.1,fract(aD.y*7.7));s=min(s,3.999);vec3 sprd=vec3(cos(aD.y*50.),sin(aD.y*50.)*.6,0.)*(.018+.085*sin(min(t*1.15,1.)*3.0))*mix(.4,1.,fract(aD.y*19.));
  vec3 j[5];j[0]=vec3(0,1.40,-.84);j[1]=vec3(0,1.31,-.965);j[2]=vec3(0,1.06,-1.06);j[3]=vec3(0,.80,-1.08);j[4]=vec3(0,.44,-1.03);
  for(int e=0;e<2;e++){float z=min(s+float(e)*.12,3.999);int i=int(z);float f=z-float(i);vec3 c=mix(j[i],j[i+1],f)+sprd;float sp=iB.x,ph=uTime*(3.+sp*10.)+aD.y*23.;c+=vec3(sin(ph-t*5.),0,cos(ph*.9-t*5.)*.5)*t*t*(.03+.09*sp);
   vec3 A=bn(9+i,r,vec4(c,1)),B=bn(9+min(i+1,3),r,vec4(c,1));vec3 R=mix(A,B,smoothstep(.3,1.,f)*.5+0.);if(i>0){vec3 C0=bn(8+i,r,vec4(c,1));R=mix(mix(C0,A,.5+.5*smoothstep(0.,.5,f)),R,smoothstep(.3,.7,f));}if(e==0)wp=R;else wq=R;}}
 vec3 T=normalize(wq-wp+1e-5);
#ifdef DEPTH
 vec3 S=normalize(cross(T,vec3(.3,.2,.9)));
#else
 vec3 Vv=normalize(uEye-wp);vec3 S=normalize(cross(T,Vv)+1e-5);if(aD.z<.5){vec3 u=bn(4,r,vec4(0,0,1,0));S=normalize(mix(S,u-T*dot(u,T),.55)+1e-4);}
#endif
 float w=aT.w*(aD.z<.5?mix(1.,.35,t*t):mix(.55,1.,sin(min(t*1.3,1.)*3.1))*mix(1.,.3,t*t));vU=vec2(aP.x*0.+float((gl_VertexID&1)*2-1),t);wp+=S*vU.x*w;vW=wp;vT=T;vN=normalize(cross(S,T));vI=iA;vS=aD.y;gl_Position=uVP*vec4(wp,1);}`;
const HAIR_FS=`${GLSL_ENV}${GLSL_LIT}uniform vec3 uC0[8],uC1[8];uniform float uCp[8];in vec2 vU;in vec3 vW,vT,vN;flat in vec4 vI;in float vS;out vec4 o;
void main(){float s=texture(uNz,vec2(vU.x*.085+vS*3.1,vU.y*.055+vS*1.7)).a,s2=texture(uNz,vec2(vU.x*.22+vS*5.,vU.y*.03)).b;float a=smoothstep(.0,.16,s*.7+s2*.42-.30-vU.y*vU.y*.36-pow(abs(vU.x),3.)*.30);if(a<.35)discard;
 int k=int(vI.y+.5);vec3 c=uC1[k];if(uCp[k]==1.)c=mix(c,uC0[k]*.5,step(.5,fract(vS*4.3)));c*=.55+.9*s2;c=mix(c,vec3(1.,.58,.13)*.9,vI.w*.8);c*=mix(1.,.6,uWet);
 vec3 Vv=normalize(uEye-vW),H=normalize(uSunD+Vv);float th=dot(vT,H),sp=pow(sqrt(max(1.-th*th,0.)),38.),tl=dot(vT,uSunD),df=sqrt(max(1.-tl*tl,0.));float sh=shadow(vW+uSunD*.10);
 float bk=pow(max(dot(-Vv,uSunD),0.),4.);vec3 col=c*(uSunC*df*.62*sh+amb(vec3(0,.6,0))*mix(.45,1.,vU.y))+uSunC*sp*(c*.8+.035)*sh*.9+uSunC*(c*2.+.06)*bk*.8*sh;col+=vec3(1.,.5,.1)*vI.w*.16;o=vec4(tone(fog(col,vW)),a);}`;
const HAIRD_FS=`uniform sampler2D uNz;in vec2 vU;in float vS;out vec4 o;void main(){float s=texture(uNz,vec2(vU.x*.085+vS*3.1,vU.y*.055+vS*1.7)).a;if(s-.25-vU.y*vU.y*.35<0.)discard;o=vec4(1);}`;
function hairMesh(nm,nt,seg,wm,wt){srnd(5);const v=[],ix=[];const strip=(P,L,sd,ty,T)=>{const b=v.length/11;for(let i=0;i<=seg;i++)for(let s=0;s<2;s++)v.push(...P,L,sd,ty,i/seg,...T);for(let i=0;i<seg;i++){const a=b+i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}};
 const C=[[0,1.535,.44,3],[0,1.695,.66,3],[0,1.855,.83,4],[0,2.005,.965,5],[0,2.085,1.045,6]];
 for(let i=0;i<nm;i++){const t=(i+rnd())/nm*3.999,k=t|0,f=t-k,a=C[k],b=C[k+1],sd=rnd(),side=rnd()<.76?1:-1;strip([side*rnd(.002,.016),mix(a[1],b[1],f)-.012,mix(a[2],b[2],f)],rnd(.28,.50)*(t<.5?.7:1)*(side<0?.8:1),sd,0,[side*rnd(.5,1),f<.5?a[3]:b[3],rnd(-1,1),wm*rnd(.7,1.2)])}
 for(let i=0;i<nm*.1;i++)strip([rnd(-.03,.03),2.075,1.085],rnd(.14,.24),rnd(),0,[rnd(-.4,.4),6,2.2,wm*.7]);
 for(let i=0;i<nt;i++)strip([0,1.38,-.86],1,rnd(),1,[1,9,0,wt*rnd(.7,1.2)]);
 return{vb:buf(new Float32Array(v)),ib:buf(new Uint16Array(ix),gl.ELEMENT_ARRAY_BUFFER),n:ix.length}}
class Batch{constructor(mesh,hair){this.d=new Float32Array(MAXR*8);this.b=buf(this.d.byteLength,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);this.c=0;const F=gl.FLOAT,I=[this.b,[[5,4,F,0,32,0,1],[6,4,F,0,32,16,1]]];
  if(mesh){this.n=mesh.n;this.va=vao([[mesh.vb,[[0,3,gl.SHORT,1,20,0],[1,1,gl.SHORT,0,20,6],[2,4,gl.BYTE,1,20,8],[3,4,gl.UNSIGNED_BYTE,0,20,12,0,1],[4,4,gl.UNSIGNED_BYTE,1,20,16]]],I],mesh.ib)}
  if(hair){this.hn=hair.n;this.ha=vao([[hair.vb,[[0,3,F,0,44,0],[1,4,F,0,44,12],[2,4,F,0,44,28]]],I],hair.ib)}}
 add(a,b,c,d,e,f,g,h){const o=this.c++*8,D=this.d;D[o]=a;D[o+1]=b;D[o+2]=c;D[o+3]=d;D[o+4]=e;D[o+5]=f;D[o+6]=g;D[o+7]=h}
 up(){if(!this.c)return;gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.d,0,this.c*8)}
 draw(hair){if(!this.c)return;gl.bindVertexArray(hair?this.ha:this.va);gl.drawElementsInstanced(gl.TRIANGLES,hair?this.hn:this.n,gl.UNSIGNED_SHORT,0,this.c)}}
let BT={},rowN=0;
function initActors(){for(const k in MODELS){const m=MODELS[k];RIG[k]=makeRig(m);MESH[k]=m.lod.map(l=>{const v=b64(l.v);const s8=new Int8Array(v.buffer);for(let i=11;i<v.length;i+=20)v[i]=v[i]>>1;return{vb:buf(v),ib:buf(b64(l.i),gl.ELEMENT_ARRAY_BUFFER),n:l.n}})}
 const H=[hairMesh(330,110,7,.019,.022),hairMesh(64,22,4,.045,.055),hairMesh(18,6,2,.10,.12)];
 boneTex=tex(TW,MAXR,gl.RGBA32F,gl.RGBA,gl.FLOAT,null,{near:1});
 BT={hero:new Batch(MESH.horse[0],H[0]),h0:new Batch(MESH.horse[0],H[1]),h1:new Batch(MESH.horse[1],H[1]),h2:new Batch(MESH.horse[2],H[2]),w0:new Batch(MESH.wolf[0]),w1:new Batch(MESH.wolf[1]),boy:new Batch(MESH.boy[0]),girl:new Batch(MESH.girl[0])};
 const d=(k,n,h)=>`#define KIND ${k}\n#define NB ${n}\n${h?'#define HERO\n':''}`;
 PRG={hero:prog(ACT_VS,ACT_FS,d(0,4,1)),h:prog(ACT_VS,ACT_FS,d(0,2)),h4:prog(ACT_VS,ACT_FS,d(0,4)),w:prog(ACT_VS,ACT_FS,d(1,4)),r:prog(ACT_VS,ACT_FS,d(2,4)),dep:prog(ACT_VS,DEPTH_FS,'#define DEPTH\n'+d(0,2)),hair:prog(HAIR_VS,HAIR_FS),haird:prog(HAIR_VS,HAIRD_FS,'#define DEPTH\n')};
 const c0=[],c1=[],cp=[];for(const c of COATS){c0.push(...c[0]);c1.push(...c[1]);cp.push(c[2])}ENV.uC0=new Float32Array(c0);ENV.uC1=new Float32Array(c1);ENV.uCp=new Float32Array(cp);ENV.uBn=boneTex}
const beginActors=()=>{rowN=0;for(const k in BT)BT[k].c=0};
function upActors(){if(rowN){gl.bindTexture(gl.TEXTURE_2D,boneTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,rowN,gl.RGBA,gl.FLOAT,boneData,0)}for(const k in BT)BT[k].up()}
function drawActors(depth,vp){gl.enable(gl.CULL_FACE);if(depth){use(PRG.dep,{uVP:vp});for(const k of['hero','h0','h1','w0','w1','boy','girl'])BT[k].draw();gl.disable(gl.CULL_FACE);use(PRG.haird,{uVP:vp});BT.hero.draw(1);return}
 use(PRG.hero);BT.hero.draw();use(PRG.h4);BT.h0.draw();use(PRG.h);BT.h1.draw();BT.h2.draw();use(PRG.w);BT.w0.draw();BT.w1.draw();use(PRG.r);BT.boy.draw();BT.girl.draw();
 gl.disable(gl.CULL_FACE);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);use(PRG.hair);for(const k of['hero','h0','h1','h2'])BT[k].draw(1);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)}
