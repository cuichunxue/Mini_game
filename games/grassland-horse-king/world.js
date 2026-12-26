// ===== 大草原の地形・草・木・岩・水・空 =====
const WX=-800,WZ=-200,CS=2.5,GX=641,GZ=1201,GOAL=[0,2520],START=[0,24];
let Hm,Nm,hTex,nTex;const WR={};
const hsh=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);const a=hsh(xi,yi),b=hsh(xi+1,yi),c=hsh(xi,yi+1),d=hsh(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const riverZ=x=>1500+60*Math.sin(x/170)+26*Math.sin(x/71+1),riverW=x=>13+3.5*Math.sin(x/90),FALL=335,riverL=x=>7-x*.006-(x>FALL?16*smooth(0,3.5,x-FALL):0);
const fordK=x=>Math.max(smooth(26,14,Math.abs(x+150)),smooth(22,12,Math.abs(x-190)));
const canyonZ=x=>1805+42*Math.sin(x/140+.6)+16*Math.sin(x/53),bridgeK=x=>Math.max(smooth(11,8,Math.abs(x+240)),smooth(10,7,Math.abs(x-300))),canyonW=x=>(6.0+2.1*Math.sin(x/61+1)+1.0*Math.sin(x/23));
const cliffZ=x=>930+66*Math.sin(x/210)+24*Math.sin(x/67),passK=x=>Math.max(smooth(34,16,Math.abs(x-150)),smooth(34,16,Math.abs(x+330)));
function hRaw(x,z){let h=(vn(x/210+9,z/210)-.5)*34+(vn(x/88+3,z/88+7)-.5)*12+(vn(x/31,z/31+40)-.5)*2.6+(vn(x/11,z/11)-.5)*.5+12;
 h+=34*Math.exp(-((x*x)+(z-10)*(z-10))/(2*62*62))+Math.max(0,1-z/600)*4;h+=30*Math.exp(-((x*x)+(z-2560)*(z-2560))/(2*95*95));
 const ax=Math.abs(x),m=Math.max(smooth(500,800,ax),smooth(-50,-200,z)*.9,smooth(2700,2800,z)*.18);if(m>0){const r=1-Math.abs(vn(x/75+1,z/75)*2-1),r2=1-Math.abs(vn(x/33+1,z/33)*2-1);h+=m*m*(55+105*r+36*r2)}
 const zc=cliffZ(x),ps=passK(x)*36+1.6;h+=10*(1-smooth(-ps,ps,z-zc));
 {const d=Math.abs(z-canyonZ(x)),t=smooth(75,14,d);h=mix(h,12.5+(vn(x/40,z/40)-.5)*3,t*(1-m));const w=canyonW(x),c=smooth(w+1.4,w-1.1,d)*(1-bridgeK(x));if(d<w+9)h+=smooth(w+8,w+1.5,d)*.75;if(c>0)h-=c*(33+3*vn(x/9,z/9))}
 {const d=Math.abs(z-riverZ(x)),w=riverW(x),L=riverL(x),t=smooth(w+62,w+7,d);h=mix(h,L+1.5+(vn(x/17,z/17)-.5)*1.4,t*(1-smooth(560,760,ax)*.6));const b=smooth(w+3.5,w-4,d);if(b>0)h=mix(h,L-mix(2.7,.35,fordK(x))-(vn(x/6,z/6)-.5)*.5,b)}
 return h}
function buildHeights(){Hm=new Float32Array(GX*GZ);for(let j=0,k=0;j<GZ;j++)for(let i=0;i<GX;i++,k++)Hm[k]=hRaw(WX+i*CS,WZ+j*CS);
 Nm=new Uint8Array(GX*GZ*4);for(let j=0,k=0;j<GZ;j++)for(let i=0;i<GX;i++,k++){const a=Hm[k-(i>0?1:0)],b=Hm[k+(i<GX-1?1:0)],c=Hm[k-(j>0?GX:0)],d=Hm[k+(j<GZ-1?GX:0)];let nx=(a-b)/(2*CS),nz=(c-d)/(2*CS);const s=Math.hypot(nx,nz),l=Math.hypot(nx,1,nz),x=WX+i*CS,z=WZ+j*CS;
  const dr=Math.abs(z-riverZ(x))-riverW(x),dc=Math.abs(z-canyonZ(x))-canyonW(x);const sand=smooth(9,1,dr)*(.75+.5*vn(x/5,z/5));let gr=(1-smooth(.42,.78,s))*(1-clamp(sand*1.3))*smooth(.5,5,dc+bridgeK(x)*7)*(1-smooth(55,95,Hm[k]));gr*=.35+.65*smooth(.25,.6,vn(x/26+70,z/26));
  Nm[k*4]=(nx/l*.5+.5)*255;Nm[k*4+1]=(nz/l*.5+.5)*255;Nm[k*4+2]=clamp(gr)*255;Nm[k*4+3]=clamp(sand)*255}
 hTex=tex(GX,GZ,gl.R32F,gl.RED,gl.FLOAT,Hm,{near:1});nTex=tex(GX,GZ,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,Nm)}
function gh(x,z){const u=clamp((x-WX)/CS,0,GX-1.001),v=clamp((z-WZ)/CS,0,GZ-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*GX+i;return mix(mix(Hm[k],Hm[k+1],f),mix(Hm[k+GX],Hm[k+GX+1],f),g)}
const gn=(x,z)=>V.norm([gh(x-1.2,z)-gh(x+1.2,z),2.4,gh(x,z-1.2)-gh(x,z+1.2)]);
const waterAt=(x,z)=>Math.abs(z-riverZ(x))<riverW(x)+3?riverL(x):-99;
const T_GL=`uniform highp sampler2D uHt;uniform sampler2D uNt;
float hAt(vec2 p){vec2 u=clamp((p-vec2(${WX}.,${WZ}.))/${CS},vec2(0.),vec2(${GX-1}.001,${GZ-1}.001)-1.);ivec2 i=ivec2(u);vec2 f=u-vec2(i);return mix(mix(texelFetch(uHt,i,0).r,texelFetch(uHt,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uHt,i+ivec2(0,1),0).r,texelFetch(uHt,i+ivec2(1,1),0).r,f.x),f.y);}
vec4 nAt(vec2 p){return textureLod(uNt,((p-vec2(${WX}.,${WZ}.))/${CS}+.5)/vec2(${GX}.,${GZ}.),0.);}
vec3 nrm(vec4 t){vec2 n=t.xy*2.-1.;return vec3(n.x,sqrt(max(0.05,1.-dot(n,n))),n.y);}
`,G_COL=`
vec3 gcol(vec2 p,float dry){float a=textureLod(uNz,p*.0021,0.).r,b=textureLod(uNz,p*.013,0.).g;vec3 g=mix(vec3(.068,.128,.022),vec3(.140,.190,.034),b);vec3 y=mix(vec3(.235,.205,.055),vec3(.34,.27,.090),b);return mix(g,y,smoothstep(.44,.78,a+(b-.5)*.34+dry));}
float gust(vec2 p){return textureLod(uNz,p*.0075-vec2(uTime*.045,uTime*.10),0.).g;}`;
const TER_VS=`layout(location=0)in vec3 aP;layout(location=5)in vec2 iO;${GLSL_ENV}${T_GL}out vec3 vW;void main(){vec2 p=iO+aP.xy;ivec2 t=ivec2((p-vec2(${WX}.,${WZ}.))/${CS}+.5);t=clamp(t,ivec2(0),ivec2(${GX-1},${GZ-1}));vW=vec3(p.x,texelFetch(uHt,t,0).r-aP.z*5.,p.y);gl_Position=uVP*vec4(vW,1.);}`;
const TER_FS=`${GLSL_ENV}${GLSL_LIT}${T_GL}${G_COL}in vec3 vW;out vec4 o;
void main(){vec4 t=nAt(vW.xz);vec3 N=nrm(t);t.z*=smoothstep(.45,.2,1.-N.y);float d=length(vW-uEye);vec2 p=vW.xz;vec3 n1=texture(uNz,p*.11).rgb,n2=texture(uNz,p*.47).rgb;float slope=1.-N.y;
 float gu=smoothstep(.45,.75,gust(p));vec3 g=gcol(p,0.);float fine=texture(uNz,p*vec2(.9,.35)).a*.6+n2.g*.4;g*=.50+.85*fine;g=mix(g*mix(.62,1.,smoothstep(20.,90.,d)),g*1.32,gu*t.z);
 vec3 dirt=mix(vec3(.23,.155,.085),vec3(.33,.245,.145),n1.g)*(.7+.6*n2.b);
 vec3 c=mix(dirt,g,smoothstep(.02,.30,t.z+(n1.g-.5)*.28));
 float str=texture(uNz,vec2(vW.y*.11+n1.r*.10,(p.x+p.y)*.004)).g;vec3 rk=mix(vec3(.24,.165,.115),vec3(.47,.35,.24),smoothstep(.3,.7,str))*(.55+.8*texture(uNz,vec2(p.x+p.y,vW.y*1.5)*.13).g)*(.6+.8*texture(uNz,vec2(p.x*.7+p.y,vW.y*1.3)*.62).g);
 float rs=smoothstep(.20,.34,slope+(n1.g-.5)*.12);c=mix(c,rk,rs);float mt=smoothstep(60.,115.,vW.y+n1.r*30.);c=mix(c,mix(vec3(.17,.165,.18),vec3(.29,.275,.28),n1.g),mt*.75);c=mix(c,vec3(.62,.67,.74),smoothstep(118.,150.,vW.y+n1.g*40.)*smoothstep(.55,.25,slope));
 vec3 sd=mix(vec3(.30,.255,.19),vec3(.46,.40,.31),n2.b);c=mix(c,sd,t.w*(1.-rs));float wl=-99.; c*=1.-.45*smoothstep(1.3,.2,vW.y-(7.-p.x*.006))*t.w;
 N=normalize(N+vec3(n2.r-.5,0.,n2.g-.5)*(.25+rs*.9)*smoothstep(160.,10.,d)+vec3(n1.r-.5,0,n1.b-.5)*rs*.5);
 float sh=shadow(vW+vec3(0,.05,0)),nl=max(dot(N,uSunD),0.);float deep=mix(1.,.32,smoothstep(3.,-16.,vW.y)*step(1600.,p.y));
 float cl=1.-smoothstep(.50,.72,texture(uNz,p*.0016+uTime*.0022).r)*.42;
 vec3 V=normalize(vW-uEye);float bk=pow(max(dot(V,uSunD),0.),4.)*t.z*(1.-rs);
 vec3 col=c*(uSunC*nl*sh*cl*deep+amb(N)*mix(.8,1.,t.z)*deep)+c*uSunC*bk*.55*sh*cl;
 if(uWet>0.){vec3 r=reflect(V,normalize(vec3(n2.r-.5,3.,n2.g-.5)));col=mix(col*.75,fogc(r),uWet*.28*(1.-rs)*smoothstep(.55,.7,n1.r)*pow(1.-max(-V.y,0.),3.));}
 o=vec4(tone(fog(col,vW)),1.);}`;
// 草: カメラのまわりのマスを頂点シェーダで配置（CPU負荷ゼロ）
const GRS_VS=`layout(location=0)in vec4 aV;layout(location=1)in vec4 aS;layout(location=5)in vec2 iO;${GLSL_ENV}${T_GL}uniform sampler2D uNz;${G_COL}
uniform vec4 uGr;uniform vec2 uCam;out vec3 vW,vC,vN;out float vT;flat out float vF;out vec2 vU;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec2 cell=floor(iO/uGr.x+.5)+vec2(float(gl_InstanceID%${16}),0.);vec2 w=vec2(0);
#ifdef CELL
#endif
 vec2 base=iO+aS.xy*uGr.x;vec2 id=floor(base/uGr.x+.01);float r1=h1(id),r2=h1(id+71.3),r3=h1(id+13.7);vec2 p=(id+vec2(r1,r2))*uGr.x;
 vec4 t=nAt(p);float d=distance(p,uCam);float dens=t.z;float fd=smoothstep(uGr.z,uGr.z*.78,d)*smoothstep(uGr.y*.86,uGr.y,d+.01);
 float a=r3*6.283+aS.z;vec2 dir=vec2(cos(a),sin(a));float big=textureLod(uNz,p*.021,0.).g;
 float hg=(.34+.62*smoothstep(.30,.75,big))*(.7+.6*r2)*smoothstep(.10,.55,dens)*fd*uGr.w;
#ifdef FLOWER
 float fl=textureLod(uNz,p*.0095+.37,0.).g;hg*=smoothstep(.55,.62,fl)*1.05;hg=min(hg,.75);
#endif
 float g=gust(p);vec2 wd=normalize(vec2(.35,1.));float bend=.18+.75*smoothstep(.35,.8,g)+.10*sin(uTime*5.+r1*20.+p.x);bend*=1.+uWet*.8;
 vec2 away=p-uPl.xy;float pd=length(away);float pr=smoothstep(1.7,.3,pd)*step(uPl.z,hAt(p)+1.);
 float y=aV.y;float ln=aV.z;
#ifdef FLOWER
 ln=0.;
#endif
 vec2 off=dir*(ln*(.5+y*y*.9))*hg*1.1+wd*bend*y*y*hg*.75+away/(pd+.1)*pr*y*.6;vec3 P=vec3(p.x+off.x,0.,p.y+off.y);
 vec3 Vv=normalize(uEye-vec3(p.x,0.,p.y));vec2 sd=normalize(vec2(-Vv.z,Vv.x)+dir*.7);float wdt=aV.w*uGr.x*(.7+.6*r1);
#ifdef FLOWER
 wdt=aV.w;
#endif
 P.xz+=sd*aV.x*wdt;P.y=hAt(p)-.04+y*hg*(1.-.28*bend*y)*(1.-pr*.75);
#ifdef FLOWER
 if(aS.w>0.){P.y+=aV.z*.0;P+=vec3(sd.x*aS.z,0.,sd.y*aS.z)*.0;}
#endif
 vW=P;vT=y;vU=vec2(aV.x,aV.z);vF=floor(r2*4.);vec3 tn=nrm(t);vN=normalize(tn+vec3(dir.x,0,dir.y)*.35);vC=gcol(p,(r1-.5)*.22+y*.05)*(1.+.35*(r3-.5))*mix(1.,1.28,smoothstep(.45,.75,g)*y);
 gl_Position=hg<.05?vec4(2,2,2,1):uVP*vec4(P,1.);}`;
const GRS_FS=`${GLSL_ENV}${GLSL_LIT}in vec3 vW,vC,vN;in float vT;in vec2 vU;flat in float vF;out vec4 o;
void main(){vec3 N=normalize(vN),V=normalize(vW-uEye);vec3 c=vC*mix(.42,1.5,vT);
#ifdef FLOWER
 if(vT>.93){c=vF<1.?vec3(.85,.62,.06):vF<2.?vec3(.82,.80,.76):vF<3.?vec3(.36,.16,.62):vec3(.80,.16,.10);float r=length(vU);if(r>.62+.38*abs(cos(atan(vU.y,vU.x)*2.5)))discard;c=mix(vec3(.7,.42,.03),c,smoothstep(.22,.3,r));}else c=vec3(.10,.17,.03);
#endif
 float sh=shadow(vW+vec3(0,.12,0)),nl=max(dot(N,uSunD),0.)*.75+.12;float bk=pow(max(dot(V,uSunD),0.),3.);
 vec3 col=c*(uSunC*nl*sh+amb(N)*mix(.45,1.,vT))+c*vec3(1.2,1.1,.6)*uSunC*bk*vT*1.25*sh;o=vec4(tone(fog(col,vW)),1.);}`;
// 置物（木・岩・倒木・石塚）: 頂点色つき
const PRP_VS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec2 aU;layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;
#ifdef DEPTH
uniform mat4 uVP;uniform float uTime;
#else
${GLSL_ENV}
#endif
out vec3 vW,vN,vP;out vec4 vC;out vec2 vU;out float vS;void main(){float c=cos(iB.x),s=sin(iB.x);vec3 p=aP*iA.w*vec3(1.,iB.y,1.);if(aC.a<.5){float ph=uTime*1.7+iA.x;p.xz+=vec2(sin(ph+aP.y),cos(ph*.8+aP.x*2.))*.045*aP.y*.35;p+=vec3(sin(uTime*5.+aP.x*9.),cos(uTime*4.3+aP.z*7.),0.)*.02;}if(aC.a>1.5){p.z+=sin(uTime*7.-aU.x*3.+aP.y*2.)*.16*aU.y;p.y+=cos(uTime*6.+aU.x*4.)*.05*aU.y;}
 vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);vN=vec3(aN.x*c+aN.z*s,aN.y,-aN.x*s+aN.z*c);vW=q+iA.xyz;vC=aC;vU=aU;vS=iB.z;vP=aP;gl_Position=uVP*vec4(vW,1.);}`;
const PRP_FS=`uniform sampler2D uLf;
#ifdef DEPTH
in vec4 vC;in vec2 vU;out vec4 o;void main(){if(vC.a<.5&&texture(uLf,vU).a<.4)discard;o=vec4(1);}
#else
${GLSL_ENV}${GLSL_LIT}in vec3 vW,vN,vP;in vec4 vC;in vec2 vU;in float vS;out vec4 o;void main(){vec3 N=normalize(vN),c=vC.rgb,V=normalize(vW-uEye);float a=1.,tr=0.;if(vC.a<.5){vec4 l=texture(uLf,vU);a=l.a;if(a<.3)discard;a=smoothstep(.3,.6,a);c*=l.rgb*1.5*(.8+.4*vS);c=mix(c,c*vec3(1.75,1.12,.55),step(.72,vS)*.8);tr=1.;}
 else if(vC.a<1.5){float n=texture(uNz,vP.xy*.7+vP.z*.3).g,m=texture(uNz,vP.zy*2.1).g;c*=.55+.9*(n*.6+m*.4);N=normalize(N+(texture(uNz,vP.xy*1.1+vP.zz*.7).rgb-.5)*.7);c=mix(c,vec3(.13,.17,.04),smoothstep(.55,.9,N.y+n*.4-.35)*step(1.01,vC.a)*.75);}
 float sh=shadow(vW+N*.08),nl=dot(N,uSunD);vec3 col=c*(uSunC*max(nl*mix(1.,.7,tr)+tr*.25,0.)*sh+amb(N)*mix(1.,.75,tr));col+=c*uSunC*pow(max(dot(V,uSunD),0.),3.)*(tr+step(1.5,vC.a))*.9*sh;o=vec4(tone(fog(col,vW)),a);}
#endif`;
const WAT_VS=`layout(location=0)in vec4 aP;${GLSL_ENV}out vec3 vW;out vec2 vF;void main(){vW=aP.xyz;vF=vec2(aP.w,0);gl_Position=uVP*vec4(vW,1.);}`;
const WAT_FS=`${GLSL_ENV}${GLSL_LIT}${T_GL}in vec3 vW;in vec2 vF;out vec4 o;void main(){vec2 p=vW.xz;float fall=vF.x;float dep=max(vW.y-hAt(p),0.);float sp=uTime*(2.2+fall*8.);
 vec2 f=vec2(p.x-sp*2.,p.y*1.6);if(fall>.3)f=vec2(p.y*2.,vW.y*.5+uTime*7.);vec3 a=texture(uNz,f*.035).rgb,b=texture(uNz,vec2(p.x*.09-sp*.28,p.y*.13+a.r*.2)).rgb;vec3 N=normalize(vec3((a.g-.5)*.9+(b.r-.5)*.6,1.,(b.g-.5)*.9+(a.r-.5)*.5));
 vec3 V=normalize(uEye-vW);float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 c=mix(vec3(.16,.30,.27),vec3(.018,.085,.105),smoothstep(.1,1.6,dep));vec3 R=reflect(-V,N);R.y=abs(R.y);
 vec3 col=c*(uSunC*.5*max(uSunD.y,.1)+amb(vec3(0,1,0)));col=mix(col,mix(fogc(R),uSkyC*1.15,smoothstep(0.,.5,R.y)),fr*.85);col+=uSunC*pow(max(dot(R,uSunD),0.),180.)*2.5;
 float edge=smoothstep(.75,.05,dep);float st2=texture(uNz,vec2(p.x*.018-sp*.05,p.y*.16+a.g*.25)).a*.6+texture(uNz,vec2(p.x*.11-sp*.3,p.y*.42)).b*.4;float fo=smoothstep(.60,.80,b.g*.30+st2*.62+edge*.42+fall*.5)*(.35+.65*b.b+edge*.4);vec3 fc=vec3(.80,.87,.90)*(uSunC*.32+amb(vec3(0,1,0)));col=mix(col,fc,clamp(fo*.85+fall*.6*b.r,0.,1.));
 float al=clamp(smoothstep(0.,.45,dep)*.80+fo*.5+fall+fr*.3,0.,1.)*smoothstep(0.,.06,dep+fall);o=vec4(tone(fog(col,vW)),al);}`;
const SKY_FS=`${GLSL_ENV}uniform sampler2D uNz;uniform mat4 uIV;uniform vec4 uCl;uniform vec3 uZen,uClc;in vec2 vU;out vec4 o;
${GLSL_LIT.replace(/uniform highp sampler2DShadow uSh;uniform sampler2D uNz;[\s\S]*?vec3 fogc/,'vec3 fogc')}
float cd(vec2 u){return texture(uNz,u).r*.62+texture(uNz,u*2.7+uTime*.0012).g*.28+texture(uNz,u*9.1-uTime*.002).g*.10;}
void main(){vec4 q=uIV*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-uEye);float y=max(d.y,0.);vec3 hz=fogc(d);vec3 c=mix(hz,uZen,1.-exp(-y*3.4));float s=max(dot(d,uSunD),0.);
 c+=uSunC*(pow(s,900.)*6.+pow(s,60.)*.09+pow(s,9.)*.028)*(1.-uCl.y*.92);
 vec2 u=d.xz/(y+.13)*.052+vec2(uTime*.0009,uTime*.0016);float n=cd(u),cov=uCl.x;float k=smoothstep(cov,cov+.17,n);float l=cd(u+uSunD.xz*.012);float lit=clamp(.55+(n-l)*5.5,0.,1.)*(1.-.45*smoothstep(cov+.12,cov+.42,n));
 vec3 cc=mix(uClc*.42+uZen*.22,uClc*1.12,lit)+uSunC*pow(s,14.)*.20*(1.-k*.55)*(1.-uCl.y);cc=mix(cc,hz,smoothstep(.26,.02,y));c=mix(c,cc,k*smoothstep(.0,.10,y)*uCl.z);
 // 遠い山なみ
 float az=atan(d.x,d.z);for(int i=0;i<3;i++){float f=float(i);float r=texture(uNz,vec2(az*(.16+f*.05)+f*.37,.13+f*.21)).r*.65+texture(uNz,vec2(az*(.9+f*.3),.5+f*.13)).g*.14;float h=(r-.30)*(.150-.036*f)*(1.-.62*exp(-az*az*5.));float m=smoothstep(h+.0016,h-.0016,d.y);vec3 mc=mix(hz*.96,hz*.52+uSkyC*.10,.30+.22*f);c=mix(c,mc,m);}
 c+=uFlash*vec3(.5,.6,.8)*(.35+k);o=vec4(tone(c),1.);}`;
const FSQ_VS=`out vec2 vU;void main(){vU=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(vU*2.-1.,1.,1.);}`;
// --- メッシュ作り ---
function geo(){return{v:[],i:[],n:0}}
const gv=(g,p,n,c,u=[0,0])=>{g.v.push(...p,...n,...c,...u);return g.n++};
function tube(g,pts,rs,seg,col){let pr=null;for(let k=0;k<pts.length;k++){const d=V.norm(V.sub(pts[Math.min(k+1,pts.length-1)],pts[Math.max(k-1,0)])),x=V.norm(V.cross(d,Math.abs(d[1])>.9?[0,0,1]:[0,1,0])),y=V.cross(d,x),b=g.n;for(let s=0;s<=seg;s++){const a=s/seg*TAU,n=V.add(V.mul(x,Math.cos(a)),V.mul(y,Math.sin(a)));gv(g,V.add(pts[k],V.mul(n,rs[k])),n,col(k,a))}if(pr!==null)for(let s=0;s<seg;s++)g.i.push(pr+s,b+s,pr+s+1,pr+s+1,b+s,b+s+1);pr=b}}
function rockGeo(seed,moss){const g=geo(),t=(1+Math.sqrt(5))/2;let v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(V.norm),f=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];
 for(let s=0;s<2;s++){const m={},nf=[],md=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;return m[k]??=v.push(V.norm(V.mul(V.add(v[a],v[b]),.5)))-1};for(let i=0;i<f.length;i+=3){const[a,b,c]=[f[i],f[i+1],f[i+2]],x=md(a,b),y=md(b,c),z=md(c,a);nf.push(a,x,z,b,y,x,c,z,y,x,y,z)}f=nf}
 srnd(seed);const cuts=[...Array(9)].map(()=>[V.norm([rnd(-1,1),rnd(-.5,1),rnd(-1,1)]),rnd(.62,.92)]);v=v.map(p=>{let q=p;for(const[n,d]of cuts){const e=V.dot(q,n)-d;if(e>0)q=V.sub(q,V.mul(n,e*.9))}return[q[0]*1.1,q[1]*.82,q[2]]});const N=v.map(()=>[0,0,0]);for(let i=0;i<f.length;i+=3){const n=V.cross(V.sub(v[f[i+1]],v[f[i]]),V.sub(v[f[i+2]],v[f[i]]));for(let j=0;j<3;j++)N[f[i+j]]=V.add(N[f[i+j]],n)}
 v.forEach((p,i)=>gv(g,p,V.norm(N[i]),[.36,.31,.26,moss?1.1:1]));g.i=f;return g}
function leafTex(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');srnd(3);for(let i=0;i<150;i++){const a=rnd(TAU),r=Math.sqrt(rnd())*104,l=rnd(11,20);x.save();x.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);x.rotate(rnd(TAU));const g=rnd(120,235)|0;x.fillStyle=`rgb(${g*.8|0},${g},${g*.55|0})`;x.beginPath();x.ellipse(0,0,l,l*.46,0,0,TAU);x.fill();x.strokeStyle='rgba(255,255,200,.25)';x.beginPath();x.moveTo(-l,0);x.lineTo(l,0);x.stroke();x.restore()}
 const d=x.getImageData(0,0,256,256).data;for(let i=0;i<d.length;i+=4)if(d[i+3]<8){d[i]=120;d[i+1]=150;d[i+2]=80}return tex(256,256,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d.buffer),{mip:1})}
function treeGeo(seed){const g=geo();srnd(seed);const bark=()=>[.16,.115,.08,1],tips=[];const tr=[[0,-.4,0]],R=[.36];for(let i=1;i<7;i++){tr.push([rnd(-.18,.18)*i*.35,i*.85,rnd(-.18,.18)*i*.35]);R.push(.30*(1-i/7.5))}tube(g,tr,R,7,bark);
 for(let i=0;i<9;i++){const k=2+i%5,b=tr[k],a=i*2.4+rnd(),l=rnd(1.5,2.5)*(1-k*.05),e=V.add(b,[Math.cos(a)*l,rnd(.5,1.5),Math.sin(a)*l]);tube(g,[b,V.add(V.mix(b,e,.5),[0,-.15,0]),e],[.12,.08,.03],5,bark);tips.push(e)}tips.push([0,5.9,0],[.6,5.2,.5],[-.7,5.3,-.3]);const C=[0,4,0];
 for(let i=0;i<120;i++){const t=tips[i%tips.length],p=V.add(t,V.mul(V.norm([rnd(-1,1),rnd(-.7,1),rnd(-1,1)]),rnd(.25,1.05))),n=V.norm(V.sub(p,C)),r=rnd(.55,.95),u=V.norm([rnd(-1,1),rnd(-.5,.5),rnd(-1,1)]),w=V.norm(V.cross(u,[rnd(-.4,.4),1,rnd(-.4,.4)])),s=.10+.09*clamp((p[1]-2)/4)+rnd(.03),c=[s*.85,s*1.25,s*.32,0],nn=V.norm([n[0],n[1]+.35,n[2]]);const a=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>gv(g,V.add(p,V.add(V.mul(w,x*r),V.mul([u[1]*.3,1,u[0]*.3],y*r*.85))),nn,c,[x*.5+.5,y*.5+.5]));g.i.push(a[0],a[1],a[2],a[0],a[2],a[3])}return g}
function logGeo(){const g=geo();tube(g,[[-3.4,.42,0],[-1.2,.45,.12],[1,.43,-.05],[3.2,.40,.1]],[.42,.46,.42,.34],9,()=>[.27,.185,.115,1.05]);for(const s of[-1,1]){const x=s<0?-3.4:3.2,r=s<0?.42:.34,z=s<0?0:.1,c=gv(g,[x,.41,z],[s,0,0],[.52,.38,.23,1]);let f=g.n;for(let i=0;i<=9;i++){const a=i/9*TAU;gv(g,[x,.41+Math.cos(a)*r,z+Math.sin(a)*r],[s,0,0],[.40,.28,.16,1])}for(let i=0;i<9;i++)g.i.push(c,f+i,f+i+1)}tube(g,[[-1,.8,0],[-.8,1.25,.3]],[.1,.04],5,()=>[.24,.16,.10,1]);return g}
function cairnGeo(){const g=geo();srnd(8);const rk=rockGeo(21,0);for(let l=0;l<7;l++){const r=3.1-l*.43,n=l>5?1:Math.round(r*4.4);for(let i=0;i<n;i++){const a=i/n*TAU+l*.4,s=rnd(.55,.78)*(l>5?1.2:1),px=l>5?0:Math.cos(a)*r,pz=l>5?0:Math.sin(a)*r,py=l*.62+.2,b=g.n,q=rnd(TAU);for(let k=0;k<rk.n;k++){const o=k*12,x=rk.v[o],y=rk.v[o+1],z=rk.v[o+2],nx=rk.v[o+3],nz=rk.v[o+5],c=Math.cos(q),S=Math.sin(q),t=.8+((i*7)%5)*.08;gv(g,[(x*c+z*S)*s+px,y*s+py,(-x*S+z*c)*s+pz],[nx*c+nz*S,rk.v[o+4],-nx*S+nz*c],[.42*t,.36*t,.30*t,1])}for(const k of rk.i)g.i.push(b+k)}}
 tube(g,[[0,3.5,0],[0,11,0]],[.13,.07],7,()=>[.30,.17,.09,1]);const cols=[[.02,.16,.50],[.80,.78,.72],[.66,.04,.03],[.04,.32,.10],[.82,.50,.03]];
 for(let k=0;k<7;k++){const a=k/7*TAU+.2,e=[Math.cos(a)*11,.5,Math.sin(a)*11],pt=t=>{const p=V.mix([0,10.7,0],e,t);p[1]-=Math.sin(t*PI)*1.0;return p};tube(g,[0,.2,.4,.6,.8,1].map(pt),[.025,.025,.025,.025,.025,.025],4,()=>[.5,.42,.3,1]);for(let i=0;i<12;i++){const t=.05+i*.072,p=pt(t),q=pt(t+.052),c=[...cols[(i+k)%5],2],n=V.norm(V.cross(V.sub(q,p),[0,1,0])),h=.62;for(const s of[1]){const A=gv(g,p,n,c,[i,0]),B=gv(g,q,n,c,[i+1,0]),C=gv(g,[q[0],q[1]-h,q[2]],n,c,[i+1,1]),D=gv(g,[p[0],p[1]-h,p[2]],n,c,[i,1]);g.i.push(A,B,C,A,C,D)}}}return g}
class Props{constructor(g,inst,ds,sh){this.n=g.i.length;this.all=inst;this.b=buf(inst.length*32,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);const F=gl.FLOAT;this.va=vao([[buf(new Float32Array(g.v)),[[0,3,F,0,48,0],[1,3,F,0,48,12],[2,4,F,0,48,24],[3,2,F,0,48,40]]],[this.b,[[5,4,F,0,32,0,1],[6,4,F,0,32,16,1]]]],buf(new Uint16Array(g.i),gl.ELEMENT_ARRAY_BUFFER));this.ds=ds;this.d=new Float32Array(inst.length*8);this.sh=sh}
 cull(near){let c=0;const D=this.d;this.c1=0;for(const p of this.all){const d=Math.hypot(p[0]-near[0],p[2]-near[2]);if(d>this.ds||!inView(p[0],p[1]+p[3]*2,p[2],p[3]*this.sh))continue;D.set(p,c*8);c++}this.c=c;if(c){gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,D,0,c*8)}}
 draw(){if(!this.c)return;gl.bindVertexArray(this.va);gl.drawElementsInstanced(gl.TRIANGLES,this.n,gl.UNSIGNED_SHORT,0,this.c)}}
let FR=[];function setFrustum(m){FR=[];for(const[r,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1]]){const p=[m[3]+s*m[r],m[7]+s*m[4+r],m[11]+s*m[8+r],m[15]+s*m[12+r]],l=Math.hypot(p[0],p[1],p[2]);FR.push(p.map(a=>a/l))}}
const inView=(x,y,z,r)=>{for(const p of FR)if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r)return false;return true};
const OBS=[],LOGS=[];// 障害物 [x,z,r]
let obsGrid=new Map();const og=(x,z)=>Math.floor(x/20)*4096+Math.floor(z/20);
function nearObs(x,z){return obsGrid.get(og(x,z))||[]}
function placeProps(){srnd(2026);const tr=[[],[]],rk=[[],[]],lg=[],ok=(x,z,s=.35)=>{const n=gn(x,z);return n[1]>1-s&&gh(x,z)<70};const free=(x,z)=>Math.abs(z-riverZ(x))>riverW(x)+6&&Math.abs(z-canyonZ(x))>canyonW(x)+9&&Math.abs(z-cliffZ(x))>14&&Math.hypot(x,z-START[1])>45&&Math.hypot(x,z-GOAL[1])>40;
 const groves=[...Array(26)].map(()=>[rnd(-620,620),rnd(120,2650),rnd(18,55)]).filter(g=>Math.abs(g[0])>70||g[1]<800);
 for(const[gx,gz,r]of groves)for(let i=0;i<r*.32;i++){const a=rnd(TAU),d=Math.sqrt(rnd())*r,x=gx+Math.cos(a)*d,z=gz+Math.sin(a)*d;if(free(x,z)&&ok(x,z))tr[i&1].push([x,gh(x,z)-.1,z,rnd(.95,1.7),rnd(TAU),rnd(.85,1.2),rnd(),0])}
 for(let i=0;i<70;i++){const x=rnd(-600,600),z=rnd(100,2700);if(free(x,z)&&ok(x,z))tr[i&1].push([x,gh(x,z)-.1,z,rnd(1.1,1.9),rnd(TAU),rnd(.8,1.1),rnd(),0])}
 tr[0].push([26,gh(26,2562)-.1,2562,2.5,1,1,.9,0]);
 for(let i=0;i<250;i++){let x=rnd(-640,640),z=rnd(90,2700),s=Math.pow(rnd(),2.2)*2.6+.45;if(i<34){z=riverZ(x)+rnd(-1,1)*riverW(x);if(fordK(x)>.2||x>FALL-14)continue;s=rnd(.8,1.9)}else if(i<70){z=cliffZ(x)+rnd(3,9);if(passK(x)>.1)continue;s=rnd(.8,2.2)}else if(!free(x,z))continue;rk[i&1].push([x,gh(x,z)+s*.12,z,s,rnd(TAU),rnd(.7,1.25),rnd(),0])}
 for(let i=0;i<22;i++){const x=rnd(-190,190),z=180+i*106+rnd(-20,20);if(!free(x,z)||!ok(x,z,.12))continue;const y=rnd(-.5,.5);lg.push([x,gh(x,z),z,1,y,1,.3,0]);LOGS.push([x,z,y])}
 for(const t of[...tr[0],...tr[1]])OBS.push([t[0],t[2],.42*t[3],9]);for(const t of[...rk[0],...rk[1]])if(t[3]>.75)OBS.push([t[0],t[2],t[3]*1.0,t[1]+t[3]*.7*t[5]]);OBS.push([GOAL[0]-19,GOAL[1]+26,4.2,99]);
 for(const o of OBS)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const k=og(o[0]+a*20,o[1]+b*20);let l=obsGrid.get(k);if(!l)obsGrid.set(k,l=[]);if(!l.includes(o))l.push(o)}
 WR.props=[new Props(treeGeo(4),tr[0],900,7),new Props(treeGeo(9),tr[1],900,7),new Props(rockGeo(2,1),rk[0],500,2),new Props(rockGeo(5,1),rk[1],500,2),new Props(logGeo(),lg,400,4),new Props(cairnGeo(),[[GOAL[0]-19,gh(GOAL[0]-19,GOAL[1]+26),GOAL[1]+26,1.25,0,1,0,0]],3000,16)]}
function initWorld(q){
 WR.lod=[1,2,4,8].map(s=>{const n=64/s,v=[],ix=[],k=n+3;for(let j=-1;j<=n+1;j++)for(let i=-1;i<=n+1;i++){const e=i<0||j<0||i>n||j>n;v.push(clamp(i,0,n)*s*CS,clamp(j,0,n)*s*CS,e?1:0)}for(let j=0;j<k-1;j++)for(let i=0;i<k-1;i++){const a=j*k+i;ix.push(a,a+k,a+1,a+1,a+k,a+k+1)}const ib=buf(24*8,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW),o={n:ix.length,ib:buf(160*8,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW)};o.va=vao([[buf(new Float32Array(v)),[[0,3,gl.FLOAT,0,12,0]]],[o.ib,[[5,2,gl.FLOAT,0,8,0,1]]]],buf(new Uint16Array(ix),gl.ELEMENT_ARRAY_BUFFER));return o});
 WR.ter=prog(TER_VS,TER_FS);WR.grs=prog(GRS_VS,GRS_FS);WR.flw=prog(GRS_VS,GRS_FS,'#define FLOWER\n');WR.prp=prog(PRP_VS,PRP_FS);WR.prpd=prog(PRP_VS,PRP_FS,'#define DEPTH\n');WR.wat=prog(WAT_VS,WAT_FS);WR.sky=prog(FSQ_VS,SKY_FS);WR.leaf=leafTex();
 // 草の株: 16x16マスぶんを1つのメッシュに
 const patch=(bl,seg,w,n=16)=>{srnd(77);const v=[],ix=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++)for(let b=0;b<bl;b++){const o=v.length/8,a=b*2.4+rnd(-.3,.3),ln=rnd(.15,.75),hs=rnd(.6,1);for(let s=0;s<=seg;s++){const t=s/seg;if(s<seg)for(const x of[-1,1])v.push(x*(1-t*.75),t*hs,ln*(b%2?1:.6),w,i,j,a,0);else v.push(0,hs,ln,w,i,j,a,0)}for(let s=0;s<seg;s++){const k=o+s*2;if(s<seg-1)ix.push(k,k+1,k+2,k+1,k+3,k+2);else ix.push(k,k+1,k+2)}}return mk(v,ix)};
 const mk=(v,ix)=>{const o={n:ix.length,ib:buf(400*8,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW)};o.va=vao([[buf(new Float32Array(v)),[[0,4,gl.FLOAT,0,32,0],[1,4,gl.FLOAT,0,32,16]]],[o.ib,[[5,2,gl.FLOAT,0,8,0,1]]]],buf(new Uint16Array(ix),gl.ELEMENT_ARRAY_BUFFER));return o};
 const d=q;WR.g0=patch(d>1?8:6,3,.052);WR.g1=patch(d>1?6:5,2,.075);
 {const v=[],ix=[];for(let j=0;j<16;j++)for(let i=0;i<16;i++){const o=v.length/8;for(const[x,y]of[[-1,0],[1,0],[-1,.92],[1,.92]])v.push(x,y,0,.008,i,j,0,0);ix.push(o,o+1,o+2,o+1,o+3,o+2);const c=o+4;for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]])v.push(x,.94+.10*(z*.5+.5)+.0,z,.050,i,j,0,1);ix.push(c,c+1,c+2,c,c+2,c+3)}WR.fl=mk(v,ix)}
 // 川の水面
 {const v=[],ix=[];let n=0;const xs=[];for(let x=-800;x<=800;x+=5){if(x>FALL-6&&x<FALL+9)continue;xs.push(x)}for(let x=FALL-6;x<FALL+9;x+=.6)xs.push(x);xs.sort((a,b)=>a-b);for(const x of xs){const z=riverZ(x),w=riverW(x)+5,f=smooth(-1.5,.5,x-FALL)*smooth(12,3,x-FALL);for(let k=0;k<=10;k++)v.push(x,riverL(x),z+(k/5-1)*w,f);n++}for(let i=0;i<n-1;i++)for(let k=0;k<10;k++){const a=i*11+k;ix.push(a,a+1,a+11,a+1,a+12,a+11)}WR.wn=ix.length;WR.wva=vao([[buf(new Float32Array(v)),[[0,4,gl.FLOAT,0,16,0]]]],buf(new Uint16Array(ix),gl.ELEMENT_ARRAY_BUFFER))}
 ENV.uHt=hTex;ENV.uNt=nTex;ENV.uLf=WR.leaf}
function drawTerrain(E){const L=[[],[],[],[]];for(let j=0;j<18;j++)for(let i=0;i<10;i++){const x=WX+i*160,z=WZ+j*160;const cx=x+80,cz=z+80,d=Math.max(0,Math.hypot(cx-E[0],cz-E[2])-100);if(!inView(cx,40,cz,150))continue;L[d<70?0:d<200?1:d<560?2:3].push(x,z)}
 use(WR.ter);gl.enable(gl.CULL_FACE);for(let k=0;k<4;k++)if(L[k].length){const o=WR.lod[k];gl.bindBuffer(gl.ARRAY_BUFFER,o.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(L[k]));gl.bindVertexArray(o.va);gl.drawElementsInstanced(gl.TRIANGLES,o.n,gl.UNSIGNED_SHORT,0,L[k].length/2)}gl.disable(gl.CULL_FACE)}
function drawGrass(E,q){const ring=(P,o,s,r0,r1,hk)=>{const ps=s*16,l=[],R=Math.ceil(r1/ps),ci=Math.floor(E[0]/ps),cj=Math.floor(E[2]/ps);for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const x=(ci+i)*ps,z=(cj+j)*ps,cx=x+ps/2,cz=z+ps/2,d=Math.hypot(cx-E[0],cz-E[2]);if(d-ps*.72>r1||d+ps*.72<r0)continue;const y=gh(cx,cz);if(!inView(cx,y,cz,ps*.8+3))continue;l.push(d,x,z)}if(!l.length)return;const a=[];const id=[...Array(l.length/3).keys()].sort((p,q)=>l[p*3]-l[q*3]).slice(0,400);for(const k of id)a.push(l[k*3+1],l[k*3+2]);
  gl.bindBuffer(gl.ARRAY_BUFFER,o.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(a));use(P,{uGr:[s,r0,r1,hk],uCam:[E[0],E[2]]});gl.bindVertexArray(o.va);gl.drawElementsInstanced(gl.TRIANGLES,o.n,gl.UNSIGNED_SHORT,0,a.length/2)};
 const n=[22,32,44][q],f=[70,110,170][q];ring(WR.grs,WR.g0,[.62,.50,.44][q],0,n,1);ring(WR.grs,WR.g1,[1.35,1.15,1.05][q],n*.86,f,1.12);ring(WR.flw,WR.fl,1.05,0,[26,40,55][q],1)}
function drawProps(){use(WR.prp);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);for(const p of WR.props){p.draw()}gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)}
function drawWater(){use(WR.wat);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.bindVertexArray(WR.wva);gl.drawElements(gl.TRIANGLES,WR.wn,gl.UNSIGNED_SHORT,0);gl.depthMask(true);gl.disable(gl.BLEND)}
