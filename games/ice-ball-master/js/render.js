// WebGL2: 氷は3Dテクスチャの距離場をレイマーチして、反射・屈折・気泡・ひびまで描く
const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v=a; gl_Position=vec4(a,0.,1.); }`;

const COMMON = `#version 300 es
precision highp float; precision highp sampler3D;
in vec2 v; out vec4 o;
uniform sampler3D tF,tT,tS,tP; uniform vec4 uPl; uniform sampler2D tE;
uniform vec2 uRes; uniform float uTime,uMelt,uSplit,uGuide,uSoft; uniform mat3 uR;
uniform vec4 uB[14]; uniform int uNB; uniform vec4 uCr[3]; uniform vec4 uCn[3];
uniform vec4 uOff; // 画面内の中心ずらし xy, ズーム z
const float L=1.15; const float PI=3.14159265;
float raw(vec3 p){ return texture(tF,p/(2.*L)+.5).r+uMelt; }
mat3 gR; bool gP=false; // gP: 切り落とした塊を描いている
float F(vec3 p){
  if(gP) return max(texture(tP,p/(2.*L)+.5).r+uMelt,uPl.w-dot(p,uPl.xyz));
  if(uSplit<=0.) return raw(p);
  vec3 n=uCn[0].xyz; float s=uSplit; vec3 c=uCr[0].xyz;
  float w=.05*sin(p.x*9.+p.y*5.)*sin(p.z*8.+1.);
  vec3 a=p-n*s, b=p+n*s;
  return min(max(raw(a),-(dot(a-c,n)+w)*.8), max(raw(b),(dot(b-c,n)+w)*.8));
}
vec3 N(vec3 p){ const vec2 e=vec2(.024,-.024);
  return normalize(e.xyy*F(p+e.xyy)+e.yyx*F(p+e.yyx)+e.yxy*F(p+e.yxy)+e.xxx*F(p+e.xxx)); }
vec2 box(vec3 ro,vec3 rd,float r){ vec3 i=1./(rd+vec3(1e-6)), n=i*ro, k=abs(i)*r; vec3 a=-n-k,b=-n+k;
  return vec2(max(max(a.x,a.y),a.z),min(min(b.x,b.y),b.z)); }
vec3 env(vec3 d,float lod){
  vec2 u=vec2(atan(d.x,-d.z)/(2.*PI)+.5, .5-asin(clamp(d.y,-1.,1.))/PI);
  vec3 c=textureLod(tE,u,lod).rgb; c=c*c; float l=max(c.r,max(c.g,c.b)); return c*(1.+5.*l*l*l);
}
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
vec3 tone(vec3 c){ c*=1.12; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.1)); }
// 氷の内部: 気泡とひび。返り値 = 白さ
float inner(vec3 p,vec3 d,float len){
  float w=0.;
  for(int i=0;i<uNB;i++){ vec3 q=uB[i].xyz-p; float t=clamp(dot(q,d),0.,len); float r=length(q-d*t)/uB[i].w;
    if(r<1.) w+=(.25+.75*smoothstep(.55,1.,r))*.75; }
  for(int i=0;i<3;i++){ if(uCr[i].w<=0.) continue; float dn=dot(d,uCn[i].xyz); float t=dot(uCr[i].xyz-p,uCn[i].xyz)/(abs(dn)<.02?.02:dn);
    if(t>0.&&t<len){ vec3 q=p+d*t-uCr[i].xyz; float a=vn(q.xy*7.+q.z*5.),b=vn(q.yz*16.+q.x*11.);
      float r=length(q)+a*.35; float m=smoothstep(uCr[i].w,uCr[i].w-.12,r); w+=m*(.18+.75*smoothstep(.42,.6,b)*a+.5*smoothstep(.1,0.,uCr[i].w-r)); } }
  return w;
}
// 氷を通った光。p:表面 n:法線 d:入射(すべてローカル) → 色
vec3 ice(vec3 p,vec3 n,vec3 d,float frost,float lod){
  frost=max(frost,uSoft*.34); lod+=uSoft*2.4; // 細かい彫刻は乱反射を抑えて形を読ませる
  float fr=.03+.97*pow(1.-max(dot(-d,n),0.),5.);
  vec3 re=env(gR*reflect(d,n),lod+frost*4.);
  vec3 r=refract(d,n,1./1.31), q=p-n*.03, col=vec3(0); float white=0.,tot=0.; vec3 dir=r;
  for(int b=0;b<2;b++){
    float t=0.; for(int i=0;i<34;i++){ float h=-F(q+dir*t); if(h<.002||t>3.2) break; t+=max(h*.9,.012); }
    white+=inner(q,dir,t); tot+=t; vec3 e=q+dir*t; vec3 m=-N(e); vec3 ou=refract(dir,m,1.31);
    if(dot(ou,ou)>.01||b==1){ if(dot(ou,ou)<.01) ou=dir; dir=ou; break; }
    dir=reflect(dir,m); q=e+m*.03;
  }
  vec3 tr=env(gR*dir,lod+frost*3.5)*exp(-tot*vec3(.20,.075,.045));
  vec3 cool=vec3(.62,.80,.90);
  tr+=cool*.03*tot;
  vec3 wn=gR*n; float dif=.35+.65*max(dot(wn,normalize(vec3(-.45,.8,.5))),0.);
  tr=mix(tr,cool*(.25+.5*dif),clamp(white,0.,.92));
  vec3 fc=cool*(.10+.62*dif)+env(wn,6.5)*.35;
  fc*=1.+uSoft*.5*(pow(1.-max(dot(-d,n),0.),2.)*1.6-.5);
  tr=mix(tr,fc,min(frost*.85,.8));
  return mix(tr,re,fr*(1.-frost*.5))+re*.05;
}
`;

const FS_CARVE = COMMON + `
uniform vec3 uTouch,uPC,uPW; uniform float uTouchR,uPOn; uniform mat3 uPR;
float T(vec3 p){ return texture(tT,p/(2.*L)+.5).r; }
void main(){ gR=uR;
  vec2 uv=(v*uRes/uRes.y-uOff.xy)/uOff.z; float tIce=1e5;
  vec3 ro=vec3(0,.0,6.2), rd=normalize(vec3(uv*.42,-1.));
  float g=length(uv);
  vec3 col=env(normalize(rd+vec3(0,-.05,0)),2.6)*.62;
  // 台の上の影と集光
  float sh=smoothstep(1.25,.2,length((uv-vec2(.03,-.70))*vec2(1.9,6.)));
  col=mix(col,col*.35+vec3(.02,.02,.02)*.2,sh*.85);
  vec3 o1=ro*uR, d1=rd*uR; // = transpose(uR)*x
  vec2 b=box(o1,d1,L*.995+uSplit*1.2);
  if(b.y>max(b.x,0.)){
    float t=max(b.x,0.),h=1.; bool hit=false; float halo=9.;
    for(int i=0;i<90;i++){ h=F(o1+d1*t); if(h<.0025){hit=true;break;} t+=max(h*.82,.004); if(t>b.y)break; }
    if(hit){
      tIce=t; vec3 p=o1+d1*t,n=N(p); float fz=texture(tS,p/(2.*L)+.5).r;
      col=ice(p,n,d1,fz*(.8+.2*vn(p.xy*30.+p.z*21.)),1.2);
      if(uGuide>0.){
        float e=T(p)+uMelt*0.;
        float w=.010; float ring=smoothstep(w,0.,abs(fract(e/.10+.5)-.5)*.10)*step(.03,e);
        col=mix(col,vec3(.55,.9,1.),ring*.26*uGuide);
        col=mix(col,vec3(1.,.16,.12),smoothstep(-.035,-.09,e)*.55*uGuide);
        // 完成形の輪郭を氷の中に透かす
        float q=b.x>t?b.x:t,m=9.; for(int i=0;i<30;i++){ float s=T(o1+d1*q); m=min(m,s); if(s<-.01||q>b.y)break; q+=max(s*.8,.02); }
        float out1=m<=.0?0.:smoothstep(.035,.004,m);
        if(m<.0){ vec3 pp=o1+d1*q; vec2 k=vec2(.02,0.); vec3 tn=normalize(vec3(T(pp+k.xyy)-T(pp-k.xyy),T(pp+k.yxy)-T(pp-k.yxy),T(pp+k.yyx)-T(pp-k.yyx)));
          float rim=pow(1.-abs(dot(tn,d1)),2.5); out1=rim*.6*smoothstep(.02,.08,e); }
        col+=vec3(.25,.85,1.)*out1*.6*uGuide;
      }
      if(uTouchR>0.){ float r=length(p-uTouch); col+=vec3(.8,.95,1.)*smoothstep(.014,.0,abs(r-uTouchR))*.35; }
    }
  }
  if(uPOn>0.){ // 切り落とした塊
    gP=true; gR=uPR; vec3 o2=(ro-uPW)*uPR+uPC,d2=rd*uPR; vec2 k=box(o2,d2,L*.995);
    if(k.y>max(k.x,0.)){ float t=max(k.x,0.); for(int i=0;i<64;i++){ if(t>k.y||t>tIce)break; float h=F(o2+d2*t); if(h<.004){ vec3 p=o2+d2*t; col=ice(p,N(p),d2,.12,1.4); break; } t+=max(h*.85,.005); } }
  }
  col*=1.-.28*dot(v,v)*.5;
  o=vec4(tone(col)+(hash(v*91.)-.5)/255.,1.);
}`;

const FS_SERVE = COMMON + `
uniform vec3 uIce; uniform vec4 uGl; uniform vec2 uTilt; uniform float uRip,uLevel,uPour,uLine,uCut;
const float BASE=.22;
float lvl(vec2 q){ float r=length(q-vec2(.42,.2)); return uLevel+dot(q,uTilt)+uRip*sin(r*16.-uTime*15.)*exp(-r*1.8); }
vec2 cyl(vec3 ro,vec3 rd,float R){ float a=dot(rd.xz,rd.xz),b=dot(ro.xz,rd.xz),c=dot(ro.xz,ro.xz)-R*R,h=b*b-a*c; if(h<0.) return vec2(1e5,-1e5); h=sqrt(h); return vec2(-b-h,-b+h)/a; }
vec3 bg(vec3 ro,vec3 rd,float lod){
  float t=-ro.y/rd.y;
  if(rd.y<0.&&t<16.){ vec3 p=ro+rd*t; float r=length(p.xz);
    float gr=vn(vec2(p.x*1.1,p.z*17.))*.6+vn(vec2(p.x*3.,p.z*50.))*.4;
    vec3 w=mix(vec3(.085,.026,.016),vec3(.20,.070,.036),gr);
    vec3 rf=env(normalize(vec3(rd.x,-rd.y,rd.z)),4.5); w=w*.75+rf*(.035+.35*pow(1.+rd.y,5.));
    w*=mix(.22,1.,smoothstep(uGl.x*.7,uGl.x*2.1,r));
    vec2 k=p.xz-vec2(.75,1.35); float am=smoothstep(BASE,1.,uLevel);
    w+=vec3(1.,.42,.08)*am*exp(-dot(k,k)*1.4)*(.10+.35*pow(vn(k*4.+uTime*.12),3.));
    return mix(w,env(rd,3.2)*.6,smoothstep(7.,16.,t)); }
  return env(rd,3.2)*.6;
}
void main(){ gR=uR;
  vec2 uv=(v*uRes/uRes.y-uOff.xy)/uOff.z;
  vec3 ro=vec3(0,2.55,6.6), f=normalize(vec3(0,.95,0)-ro), rr=normalize(cross(f,vec3(0,1,0))), uu=cross(rr,f);
  vec3 rd=normalize(f+(rr*uv.x+uu*uv.y)*.40);
  float Ro=uGl.x,Ri=uGl.y,H=uGl.z; vec3 col; float tEnd=1e5;
  vec2 c=cyl(ro,rd,Ro); vec2 s=vec2(max(c.x,(H-ro.y)/rd.y),min(c.y,-ro.y/rd.y));
  if(s.x>=s.y) col=bg(ro,rd,3.);
  else {
    vec3 p=ro+rd*s.x; tEnd=s.x; bool side=c.x>(H-ro.y)/rd.y; vec3 n=side?normalize(vec3(p.x,0,p.z)):vec3(0,1,0); vec3 d=rd,refl=vec3(0); float refl0=0.;
    float edge=0.; vec3 tint=vec3(1);
    if(side){
      float an=atan(p.x,p.z);
      if(uCut>.5){ float k=uCut>1.5?28.:18.; float band=uCut>1.5?1.:smoothstep(.12,.16,p.y)*smoothstep(1.02,.98,p.y);
        float a2=an+(uCut>1.5?0.:p.y*1.25), a3=an-(uCut>1.5?0.:p.y*1.25);
        float w1=sin(a2*k),w2=sin(a3*k); vec3 tg=vec3(p.z,0,-p.x)/Ro;
        n=normalize(n+tg*(w1+(uCut>1.5?0.:w2))*.16*band+vec3(0,1,0)*(uCut>1.5?0.:(w1-w2)*.12*band));
      }
      if(uCut>.5&&uCut<1.5){ float b=smoothstep(.10,.13,p.y)*smoothstep(1.0,.97,p.y); float u=an*2.8648+p.y*1.9,w=an*2.8648-p.y*1.9; // 江戸切子: 藍を被せて斜めに切る
        float l=min(abs(fract(u)-.5),abs(fract(w)-.5)); float g=smoothstep(.10,.05,l); tint=mix(vec3(1),mix(vec3(.20,.36,.86),vec3(1.15),g),b); refl0+=b*smoothstep(.10,.075,l)*smoothstep(.04,.06,l)*.16; }
      float fr=.04+.96*pow(1.-max(dot(-rd,n),0.),4.); refl=env(reflect(rd,n),1.6)*fr;
      edge=smoothstep(.86,1.,length(cross(rd,vec3(0,1,0))*0.+vec3(dot(normalize(vec3(p.x,0,p.z)),normalize(vec3(-rd.z,0,rd.x))))));
      refl+=vec3(.8,.92,1.)*refl0; d=normalize(rd-normalize(vec3(p.x,0,p.z))*.05-(n-normalize(vec3(p.x,0,p.z)))*(uCut>1.5?.5:.12));
      refl+=vec3(1.,.72,.34)*smoothstep(.012,.003,abs(p.y-uLine))*step(.5,uPour)*.8;
    }
    bool rim=!side&&length(p.xz)>Ri; 
    if(rim){ refl+=env(reflect(rd,n),2.)*.3+vec3(.30,.36,.38)*.5; }
    // 内側
    vec2 ci=cyl(p,d,Ri); float t0=max(max(ci.x,0.),(H-p.y)/d.y*step(.0001,-(H-p.y))), t1=min(ci.y,(BASE-p.y)/d.y);
    vec3 thr=vec3(1); vec3 acc=vec3(0); vec3 a=p; 
    if(t1>t0){
      vec3 e=p+d*t0; float len=t1-t0; bool liq=false; float dry=0.;
      const vec3 SG=vec3(.30,1.45,5.0);
      if(e.y<lvl(e.xz)){ liq=true; vec3 m=normalize(vec3(e.x,0,e.z)); vec3 q=refract(d,m,.80); if(dot(q,q)>.1) d=q; ci=cyl(e+d*.001,d,Ri); len=min(ci.y,(BASE-e.y)/d.y); }
      // 液面まで
      float tl=1e5; if(!liq){ float k=0.; for(int i=0;i<3;i++){ vec3 q=e+d*k; k+=(lvl(q.xz)-q.y)/d.y; } if(k>0.&&k<len) tl=k; }
      // 氷
      vec3 io=(e-uIce)*uR, id=d*uR; vec2 bx=box(io,id,L*.99+uSplit); float t=max(bx.x,0.),te=min(bx.y,len); bool hit=false;
      if(bx.y>0.) for(int i=0;i<70;i++){ if(t>te)break; float h=F(io+id*t); if(h<.003){hit=true;break;} t+=max(h*.85,.005); }
      if(hit&&t<tl&&!liq){
        vec3 ip=io+id*t,m=N(ip); float fz=texture(tS,ip/(2.*L)+.5).r;
        vec3 wp=e+d*t; vec3 ic=ice(ip,m,id,fz*.6,1.6);
        float under=clamp(uLevel-wp.y+.35,0.,1.)*smoothstep(BASE,BASE+.2,uLevel); // 液体の色が氷の中へ回り込む
        vec3 rb=uR*refract(id,m,1./1.31); under=max(under*.6,smoothstep(.1,-.55,rb.y)*smoothstep(BASE,BASE+.3,uLevel)*.85);
        float fr=pow(1.-max(dot(-id,m),0.),3.);
        ic*=mix(vec3(1),vec3(1.05,.62,.24),under*(1.-fr));
        acc+=ic; thr=vec3(0);
      } else {
        float ld=liq?len:0.; vec3 at=e;
        if(tl<1e4){ at=e+d*tl; vec2 g=vec2(lvl(at.xz+vec2(.02,0))-lvl(at.xz-vec2(.02,0)),lvl(at.xz+vec2(0,.02))-lvl(at.xz-vec2(0,.02)))/.04;
          vec3 m=normalize(vec3(-g.x,1,-g.y)); float fr=.03+.97*pow(1.-max(dot(-d,m),0.),5.);
          vec3 rf=reflect(d,m); vec3 k1=(at-uIce)*uR,k2=rf*uR; float q=.03; bool ih=false; for(int i=0;i<18;i++){ float h=F(k1+k2*q); if(h<.01&&q<2.){ih=true;break;} q+=max(h,.03); if(q>1.6)break; }
          acc+=(ih?vec3(.45,.5,.5):env(rf,2.))*(fr+.03); d=refract(d,m,.75); vec2 cj=cyl(at+d*.001,d,Ri); len=min(cj.y,(BASE-at.y)/d.y); ld=len; liq=true;
          float men=smoothstep(.05,.0,abs(length(at.xz)-Ri))+smoothstep(.05,0.,F(k1)); acc+=vec3(.9,.5,.16)*men*.22;
        }
        vec3 st=at;
        if(liq){ // 液中の氷: 屈折率が近いのでうっすら
          vec3 jo=(st-uIce)*uR,jd=d*uR; vec2 bj=box(jo,jd,L*.99); float u=max(bj.x,0.),ue=min(bj.y,ld); bool ih=false;
          if(bj.y>0.) for(int i=0;i<44;i++){ if(u>ue)break; float h=F(jo+jd*u); if(h<.004){ih=true;break;} u+=max(h*.9,.01); }
          if(ih){ vec3 m=N(jo+jd*u); float x=0.; for(int i=0;i<16;i++){ float h=-F(jo+jd*(u+.03+x)); if(h<.004)break; x+=max(h,.03); }
            float fr=pow(1.-abs(dot(jd,m)),3.); acc+=vec3(1.,.66,.30)*fr*.30*exp(-SG*u*.5); acc+=vec3(.8,.62,.42)*inner(jo+jd*u,jd,x)*.35*exp(-SG*u*.5);
            ld=max(ld-x,.1); d=normalize(d-uR*m*.10); }
          thr*=exp(-SG*ld*.62); acc+=vec3(1.,.36,.04)*(1.-exp(-ld*.5))*.24*(.5+.5*smoothstep(BASE,uLevel,st.y));
        }
        a=st+d*max(ld,liq?.0:len);
        if(liq){ vec3 m=normalize(vec3(a.x,0,a.z)); if(a.y>BASE+.02){ vec3 q=refract(d,-m,1.33); d=dot(q,q)>.1?q:reflect(d,-m); } }
      }
    }
    if(thr.r>0.){ // 底の厚いガラス
      if(a.y<BASE+.03){ float w=sin(atan(a.x,a.z)*24.)*.03; d=normalize(d+vec3(a.x,0,a.z)*.22+w); thr*=vec3(.90,.95,.95); acc+=smoothstep(.75,1.,length(a.xz)/Ro)*env(vec3(d.x,abs(d.y),d.z),2.)*.25; }
      acc+=thr*bg(a,d,2.6);
    }
    col=acc*tint*(1.-edge*.45)+refl+edge*env(vec3(rd.x*3.,.35,-1.),3.)*.3;
  }
  { // グラスの外(縁より上)にある氷
    vec3 io=(ro-uIce)*uR,id=rd*uR; vec2 bx=box(io,id,L*.99); float t=max(bx.x,0.),te=min(bx.y,(H-ro.y)/rd.y>0.?(H-ro.y)/rd.y:1e5);
    if(uIce.y+L>H&&te>t) for(int i=0;i<70;i++){ if(t>te)break; float h=F(io+id*t);
      if(h<.003){ vec3 ip=io+id*t; col=ice(ip,N(ip),id,texture(tS,ip/(2.*L)+.5).r*.6,1.6); break; } t+=max(h*.85,.005); }
  }
  if(uPour>1.5){ // 注がれる一筋
    vec2 q=vec2(.42,.2)-ro.xz; float t=dot(q,rd.xz)/dot(rd.xz,rd.xz); vec3 p=ro+rd*t; float w=.05+.010*sin(p.y*9.+uTime*22.); float r=length(p.xz-vec2(.42,.2));
    float m=smoothstep(w,w*.75,r)*step(lvl(vec2(.42,.2)),p.y); float k=r/w; col=mix(col,vec3(.75,.27,.045)*(.7+.8*k*k)+env(vec3(rd.x+k,.2,-.4),2.)*.25,m*.93);
  }
  col*=1.-.16*dot(v,v);
  o=vec4(tone(col)+(hash(v*91.)-.5)/255.,1.);
}`;

// ---- 背景と映り込みに使うバーの全天球画像 ----
function barEnv() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, '#160707'); q.addColorStop(.3, '#2c0f0c'); q.addColorStop(.52, '#46190f'); q.addColorStop(.56, '#2a0e0a'); q.addColorStop(1, '#140605');
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  // 棚 (正面を中心に 200度ぶん)
  const x0 = 440, x1 = 1608, rows = [318, 420, 522], cols = ['#d98a2b', '#b85a18', '#7b2c12', '#e8c98a', '#2f5b3c', '#dfe9e6', '#c9771f', '#8f1f1c', '#f0b95a', '#3d6f78'];
  g.fillStyle = '#1b0907'; g.fillRect(x0 - 20, 205, x1 - x0 + 40, 330);
  rows.forEach((y, r) => {
    q = g.createLinearGradient(0, y - 100, 0, y); q.addColorStop(0, '#2a0f09'); q.addColorStop(.75, '#a8541d'); q.addColorStop(1, '#ffc873'); g.fillStyle = q; g.fillRect(x0, y - 98, x1 - x0, 98);
    for (let x = x0 + 8; x < x1 - 26;) {
      const w = 15 + R() * 15, h = 52 + R() * 30, k = cols[R() * cols.length | 0];
      q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, '#120504'); q.addColorStop(.25, k); q.addColorStop(.62, k); q.addColorStop(1, '#160605');
      g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * .62); g.quadraticCurveTo(x, y - h * .74, x + w * .36, y - h * .78); g.lineTo(x + w * .36, y - h); g.lineTo(x + w * .64, y - h); g.lineTo(x + w * .64, y - h * .78); g.quadraticCurveTo(x + w, y - h * .74, x + w, y - h * .62); g.lineTo(x + w, y); g.fill();
      g.fillStyle = '#f4e6c8'; g.globalAlpha = .75; g.fillRect(x + 3, y - h * .46, w - 6, h * .24); g.globalAlpha = .9; g.fillStyle = '#fff3d8'; g.fillRect(x + 2.5, y - h * .6, 1.6, h * .5); g.globalAlpha = 1;
      x += w + 3 + R() * 10;
    }
    g.fillStyle = '#3a150c'; g.fillRect(x0 - 10, y, x1 - x0 + 20, 9); g.fillStyle = '#ffdf9e'; g.fillRect(x0, y - 2, x1 - x0, 2.5);
  });
  // 吊りランプ
  for (const x of [250, 590, 860, 1190, 1460, 1800]) {
    q = g.createRadialGradient(x, 178, 4, x, 178, 130); q.addColorStop(0, 'rgba(255,214,140,.95)'); q.addColorStop(.18, 'rgba(255,170,80,.45)'); q.addColorStop(1, 'rgba(255,140,50,0)');
    g.fillStyle = q; g.fillRect(x - 130, 48, 260, 260); g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(x, 180, 24, 13, 0, 0, 7); g.fill(); g.fillStyle = '#5a2a12'; g.beginPath(); g.moveTo(x - 40, 176); g.quadraticCurveTo(x - 26, 140, x, 138); g.quadraticCurveTo(x + 26, 140, x + 40, 176); g.fill();
  }
  // 氷に白いハイライトを与える窓とトップライト
  for (const [x, y, w, h] of [[70, 250, 90, 230], [185, 250, 34, 230], [1870, 270, 120, 150]]) { g.fillStyle = '#e9f6ff'; g.fillRect(x, y, w, h); }
  q = g.createLinearGradient(0, 20, 0, 90); q.addColorStop(0, 'rgba(220,240,250,.0)'); q.addColorStop(.5, 'rgba(226,243,252,.9)'); q.addColorStop(1, 'rgba(220,240,250,0)'); g.fillStyle = q; g.fillRect(700, 20, 420, 70); g.fillRect(1750, 20, 200, 70);
  // カウンター
  q = g.createLinearGradient(0, 548, 0, 800); q.addColorStop(0, '#7a3319'); q.addColorStop(.12, '#4a1a10'); q.addColorStop(1, '#1e0a08'); g.fillStyle = q; g.fillRect(0, 548, W, H);
  for (let i = 0; i < 240; i++) { g.fillStyle = R() < .5 ? 'rgba(20,5,3,.25)' : 'rgba(170,80,40,.10)'; g.fillRect(R() * W, 552 + R() * 460, 80 + R() * 420, 1 + R() * 3); }
  g.fillStyle = 'rgba(255,190,110,.35)'; g.fillRect(0, 548, W, 3);
  return c;
}

class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.gl = gl; this.cv = canvas; this.scale = 1;
    const prog = fs => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
      return { p, u };
    };
    this.pc = prog(FS_CARVE); this.ps = prog(FS_SERVE);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.env = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.env); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, barEnv()); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  vol(n, data, byte) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t);
    gl.texImage3D(gl.TEXTURE_3D, 0, byte ? gl.R8 : gl.R16F, n, n, n, 0, gl.RED, byte ? gl.UNSIGNED_BYTE : gl.FLOAT, data);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
    return t;
  }
  patch(tex, n, data, byte, b) { // b=[x0,y0,z0,x1,y1,z1] の範囲だけ転送
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_3D, tex);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, n); gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, n);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, b[0]); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, b[1]); gl.pixelStorei(gl.UNPACK_SKIP_IMAGES, b[2]);
    gl.texSubImage3D(gl.TEXTURE_3D, 0, b[0], b[1], b[2], b[3] - b[0] + 1, b[4] - b[1] + 1, b[5] - b[2] + 1, gl.RED, byte ? gl.UNSIGNED_BYTE : gl.FLOAT, data);
    for (const k of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_IMAGES]) gl.pixelStorei(k, 0);
  }
  free(...t) { t.forEach(x => x && this.gl.deleteTexture(x)); }
  resize(w, h) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  draw(mode, s) { // s: 状態
    const gl = this.gl, { p, u } = mode === 'serve' ? this.ps : this.pc, W = this.cv.width, H = this.cv.height;
    gl.viewport(0, 0, W, H); gl.useProgram(p);
    [[s.tF, 'tF'], [s.tT, 'tT'], [s.tS, 'tS']].forEach(([t, k], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_3D, t); gl.uniform1i(u[k] ?? null, i); });
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.env); gl.uniform1i(u.tE, 3); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, s.tP || s.tF); gl.uniform1i(u.tP ?? null, 4); gl.activeTexture(gl.TEXTURE0);
    const f1 = (k, v) => gl.uniform1f(u[k] ?? null, v);
    gl.uniform2f(u.uRes, W, H); f1('uTime', s.time || 0); f1('uMelt', s.melt || 0); f1('uSplit', s.split || 0); f1('uGuide', s.guide || 0); f1('uSoft', s.soft || 0);
    gl.uniformMatrix3fv(u.uR, false, s.R); gl.uniform4f(u.uOff, s.off[0], s.off[1], s.off[2], 0);
    const B = new Float32Array(56), b = (s.bub || []).slice(0, 14); b.forEach((q, i) => B.set(q, i * 4)); gl.uniform4fv(u.uB, B); gl.uniform1i(u.uNB, b.length);
    const C = new Float32Array(12), D = new Float32Array(12); (s.cracks || []).slice(0, 3).forEach((c, i) => { C.set([...c.p, c.r], i * 4); D.set([...c.n, 0], i * 4); }); gl.uniform4fv(u.uCr, C); gl.uniform4fv(u.uCn, D);
    if (mode === 'serve') {
      gl.uniform3f(u.uIce, ...s.ice); gl.uniform4f(u.uGl, s.glass.Ri + .09, s.glass.Ri, s.glass.H, 0); gl.uniform2f(u.uTilt, ...s.tilt);
      f1('uRip', s.rip); f1('uLevel', s.level); f1('uPour', s.pour); f1('uLine', s.line); f1('uCut', s.glass.cut);
    } else { gl.uniform3f(u.uTouch, ...(s.touch || [0, 0, 0])); f1('uTouchR', s.touch ? s.touchR : 0);
      const q = s.piece; f1('uPOn', q ? 1 : 0); if (q) { gl.uniform4f(u.uPl, ...q.n, q.d); gl.uniform3f(u.uPC, ...q.c); gl.uniform3f(u.uPW, ...q.w); gl.uniformMatrix3fv(u.uPR, false, q.R); } }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
