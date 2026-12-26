/* world.js : 海の形（物理と描画で同じ式）・海底・天候・シェーダー・描画 */
(function (D) {
'use strict';
const { clamp, lerp, sm, V, M, rng } = D, S = Math.sin, C = Math.cos;

// ---- 波の成分 [向きx, 向きs, 波数, 振幅, 位相]。xは横、sは進んだ距離 ----
const GW = [[.2, .98, 95, 1.05, 0], [-.5, .866, 53, .6, 1.3], [.72, .694, 29, .3, 2.1], [-.9, .436, 17, .15, .7], [.35, .937, 9, .07, 4]].map(([a, b, l, h, p]) => { const n = Math.hypot(a, b), k = 6.28318 / l; return [a / n, b / n, k, h, p, Math.sqrt(9.8 * k)]; });
const E = { T: 0, swell: 1, waves: [], barrel: null }; // 環境の状態
const calm = s => 1 - .88 * sm(4840, 4985, s);
function bigH(w, x, s) { // 大波の高さ。w:{x0,s0,H,hw,dir,curl,B,F}
  const u = (s - w.s0) * w.dir; if (u < -w.B || u > w.F) return 0; const env = 1 - sm(.5 * w.hw, w.hw, Math.abs(x - w.x0)); if (env <= 0) return 0;
  if (u < 0) { const t = 1 + u / w.B; return w.H * env * t * t * (3 - 2 * t); }
  const t = 1 - u / w.F; return w.H * env * lerp(t * t * (3 - 2 * t), t * t * t, .45);
}
let QX = 0, QS = 0;
function swellAt(x, s) { let px = x, ps = s, y = 0; const a = E.swell * calm(s); for (let i = 0; i < 3; i++) { let dx = 0, ds = 0; y = 0; for (const g of GW) { const f = (g[0] * px + g[1] * ps) * g[2] - g[5] * E.T + g[4], A = g[3] * a, c = C(f) * A * .7; dx += g[0] * c; ds += g[1] * c; y += S(f) * A; } QX = px; QS = ps; px = x - dx; ps = s - ds; } return y; }
function surf(x, s) { let y = swellAt(x, s); const a = QX, b = QS; for (const w of E.waves) y += bigH(w, a, b); return y; }
function barrelWall(x, s) { const b = E.barrel; if (!b || s < b.a || s > b.b) return 0; const e = barrelOpen(b, s), d = clamp(x - b.x, -b.R * .86, b.R * .8); return (b.R - Math.sqrt(b.R * b.R - d * d)) * e; }
const barrelOpen = (b, s) => sm(b.a, b.a + 55, s) * sm(b.b, b.b - 45, s);

const cave = { a: 2700, b: 3240, path: s => [14 * S((s - 2700) * .012), -22 + 3 * S(s * .021), 9] };
function islandH(x, s) { const r = Math.hypot(x / 1.3, s - 5195), n = S(x * .05 + 1) * S(s * .045) * 3 + S(x * .13 + s * .09) * 1.2; return lerp(-7, 4.5, sm(186, 138, r)) + (105 * Math.exp(-((x + 75) ** 2 + (s - 5265) ** 2) / 4600) + 52 * Math.exp(-((x - 100) ** 2 + (s - 5225) ** 2) / 2900)) * sm(172, 120, r) + n * sm(150, 90, r); }
function floorH(x, s) {
  if (s > 4880) return islandH(x, s);
  return -32 - 8 * sm(500, 900, s) - 14 * sm(1400, 1650, s) + 20 * sm(2450, 2600, s) + 22 * sm(2690, 2712, s) - 22 * sm(3225, 3250, s) - 30 * sm(3400, 3600, s) + 57 * sm(4560, 4880, s)
    + (3.5 * S(x * .043 + 1) * S(s * .037) + 1.6 * S(x * .11 + s * .07) + .8 * S(s * .19 - x * .13)) * (1 - .7 * sm(4700, 4880, s));
}

// ---- 天候の色（線形） ----
const h = (a, b, c) => [a, b, c];
const SKY = {
  day: { top: h(.045, .2, .58), hor: h(.4, .68, .92), sun: h(1.5, 1.32, 1.05), sd: [.38, .55, -.74], cl: .52, cd: h(.42, .55, .7), lit: h(1.05, 1.05, 1.05), deep: h(.002, .05, .115), sh: h(.02, .42, .46), amb: h(.36, .5, .62), fog: 2600, exp: 1 },
  haze: { top: h(.06, .2, .42), hor: h(.4, .6, .7), sun: h(1.15, 1.02, .85), sd: [.45, .42, -.79], cl: .58, cd: h(.26, .36, .45), lit: h(.85, .88, .88), deep: h(.004, .07, .115), sh: h(.03, .38, .4), amb: h(.32, .42, .5), fog: 1700, exp: 1 },
  tunnel: { top: h(.04, .25, .6), hor: h(.55, .85, .95), sun: h(1.7, 1.55, 1.2), sd: [.72, .5, -.48], cl: .45, cd: h(.45, .6, .72), lit: h(1.1, 1.1, 1.1), deep: h(.003, .12, .19), sh: h(.05, .72, .68), amb: h(.36, .56, .66), fog: 2200, exp: 1.02 },
  gray: { top: h(.09, .15, .22), hor: h(.36, .45, .5), sun: h(.7, .7, .68), sd: [.4, .5, -.77], cl: .86, cd: h(.14, .19, .23), lit: h(.5, .55, .57), deep: h(.004, .06, .085), sh: h(.03, .3, .32), amb: h(.28, .35, .4), fog: 1100, exp: 1.05 },
  storm: { top: h(.025, .045, .075), hor: h(.16, .23, .27), sun: h(.36, .42, .48), sd: [.3, .5, -.81], cl: 1.02, cd: h(.03, .045, .06), lit: h(.2, .25, .28), deep: h(.002, .035, .052), sh: h(.02, .2, .21), amb: h(.2, .27, .32), fog: 900, exp: 1.18 },
  sunset: { top: h(.07, .13, .36), hor: h(1.05, .5, .22), sun: h(2.1, 1.05, .42), sd: [.16, .13, -.98], cl: .55, cd: h(.35, .2, .3), lit: h(1.35, .68, .38), deep: h(.012, .06, .11), sh: h(.1, .4, .38), amb: h(.5, .37, .4), fog: 3200, exp: 1.02 }
};
const copySky = p => { const o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; };
function toward(cur, name, k) { const t = SKY[name]; for (const q in t) cur[q] = Array.isArray(t[q]) ? cur[q].map((v, i) => lerp(v, t[q][i], k)) : lerp(cur[q], t[q], k); cur.sd = V.norm(cur.sd); }

// ---- 共通GLSL ----
const fl = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
const COM = `
uniform float T;uniform vec3 cam,sd,sun,top,hor,deep,shal,amb,cd,lit;uniform float cl,fogD,under,flash,caveK;uniform sampler2D nt;
const float PI=3.14159265;
float hs(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 sky(vec3 d,float full){
  float y=max(d.y,0.),q=max(dot(d,sd),0.);
  vec3 c=mix(hor,top,pow(y,.48));c=mix(c,hor*1.06,exp(-y*16.)*.7);
  vec3 g=sun*(pow(q,6.)*.1+pow(q,48.)*.26);c+=g;
  if(d.y>.004){vec2 w=vec2(T*.0011,T*.0006),u=d.xz/(d.y+.13)*.055+w;
    float n=texture(nt,u).r*.62+texture(nt,u*2.7+w).r*.27+(full>0.?texture(nt,u*7.1).r*.11:.055);
    float m=texture(nt,u+sd.xz*.018).r*.62+texture(nt,(u+sd.xz*.018)*2.7+w).r*.27+.055;
    float k=smoothstep(1.02-cl*.78,1.3-cl*.78,n),l=clamp((n-m)*3.4+.42,0.,1.);
    vec3 cc=mix(cd,lit,l)+g*(1.-k*.7)*1.3;c=mix(c,cc,k*smoothstep(.004,.13,d.y));}
  if(full>0.){float vis=1.-clamp(cl-.55,0.,.4)*2.5;c+=sun*vis*(smoothstep(.99955,.9998,q)*14.+pow(q,900.)*1.6);
    if(flash>.02&&d.y>0.){float a=atan(d.x,-d.z),b=.33*sin(floor(T*3.)*7.),o=(texture(nt,vec2(d.y*1.3,floor(T*9.)*.13)).r-.5)*.34*(1.-d.y);c+=vec3(.7,.85,1.)*flash*(smoothstep(.007,.0,abs(a-b-o))*9.*step(d.y,.55)+exp(-abs(a-b)*3.)*.5);}}
  return c+vec3(.5,.6,.75)*flash*.18;}
vec3 waterFog(){return mix(shal*.36+deep*1.2,deep*.8,caveK)*(1.-caveK*.3);}
`;
const WAVE = `
uniform float swell;uniform vec4 W[4],X[4];
float calm(float s){return 1.-.88*smoothstep(4840.,4985.,s);}
vec3 wv(vec2 p,float at,out float fm,out float gl){vec3 o=vec3(0);fm=0.;gl=0.;float a=swell*calm(p.y),f,A;
${GW.map((g, i) => `f=dot(vec2(${fl(g[0])},${fl(g[1])}),p)*${fl(g[2])}-${fl(g[5])}*T+${fl(g[4])};A=${fl(g[3])}*a${i > 1 ? '*at' : ''};o+=vec3(${fl(g[0])}*cos(f)*.7,sin(f),${fl(g[1])}*cos(f)*.7)*A;`).join('\n')}
fm=smoothstep(.55,2.2,o.y/max(a,.4))*.32*smoothstep(.6,2.,a);gl=clamp(o.y*.12,0.,.35);
for(int i=0;i<4;i++){vec4 w=W[i],x=X[i];if(w.z<=0.)continue;float u=(p.y-w.y)*x.x,e=1.-smoothstep(.5*w.w,w.w,abs(p.x-w.x));if(e<=0.||u<-x.z*1.1||u>x.w*1.4)continue;
 float t,h;if(u<0.){t=clamp(1.+u/x.z,0.,1.);h=t*t*(3.-2.*t);}else{t=clamp(1.-u/x.w,0.,1.);h=mix(t*t*(3.-2.*t),t*t*t,.45);}
 o.y+=w.z*h*e;float c=x.y*e*(.82+.18*sin(p.x*.07+T*.6)),q=(u-.03*x.w)/(.2*x.w),r=(u-.15*x.w)/(.1*x.w);
 o.z+=x.x*c*w.z*.6*exp(-q*q);o.y-=c*w.z*.2*exp(-r*r);
 float big=smoothstep(3.,14.,w.z);fm+=e*big*(exp(-pow(u/(x.w*.16),2.))*.75+smoothstep(.0,.5,h)*step(0.,u)*.16+c*exp(-pow((u-.2*x.w)/(.09*x.w),2.))*.7+smoothstep(1.25*x.w,.9*x.w,u)*smoothstep(.6*x.w,.95*x.w,u)*x.y*.6);
 gl=max(gl,e*h*big*(u>0.?1.:.45));}
return o;}
`;
const WATER_FS = `
in vec3 vP,vN;in float vF,vG,vR;in vec2 vU;out vec4 o;uniform vec4 SH[7];uniform float isB,gold;uniform vec3 pl;uniform float sonR;
void main(){
  vec3 d=vP-cam;float L=length(d);d/=L;vec3 N=normalize(vN);float nf=1./(1.+L*.012);
  vec2 q=vP.xz;vec2 u1=q*.031+vec2(T*.012,T*.021),u2=q*.011-vec2(T*.006,-T*.009),u3=q*.12+vec2(-T*.03,T*.05);
  if(isB>.5){u1=vec2(vU.x*.05,vU.y*.9-T*.42);u2=vec2(vU.x*.016,vU.y*.4-T*.2);u3=vec2(vU.x*.14,vU.y*2.4-T*.9);}
  vec2 n=(texture(nt,u1).gb-.5)*.95+(texture(nt,u2).gb-.5)*.9+(texture(nt,u3).gb-.5)*.8*exp(-L*.014)+(texture(nt,q*.37+vec2(T*.09,-T*.05)).gb-.5)*.8*exp(-L*.05);
  vec3 tx=normalize(cross(vec3(0,0,1),N)+vec3(1e-4,0,0)),bt=cross(N,tx);
  N=normalize(N+(tx*n.x+bt*n.y)*(.5*nf+.13));
  float ft=texture(nt,isB>.5?vec2(vU.x*.045,vU.y*.7-T*.36):q*.045+vec2(0,T*.008)).a*.6+texture(nt,isB>.5?vec2(vU.x*.17,vU.y*2.-T*.8):q*.16).a*.4;
  if(under>.5&&isB<.5){
    if(N.y<0.)N=-N;vec3 r=normalize(d+vec3(n.x,0,n.y)*.5);float w=smoothstep(.58,.74,r.y);
    vec3 f=waterFog(),up=sky(normalize(vec3(r.x*1.6,max(r.y,.2),r.z*1.6)),0.)*.75+shal*.25,c=mix(f*1.35+shal*.12*pow(max(n.x+n.y+.35,0.),2.),up,w);
    c+=sun*pow(max(dot(normalize(d+vec3(n.x,0,n.y)*.55),sd),0.),18.)*1.6;c=mix(c,vec3(.8,.95,1.)*(amb+.2),smoothstep(.95-vF,1.35-vF,ft)*.5);
    o=vec4(mix(f,c,exp(-L*.024)),1.);return;}
  if(dot(N,d)>0.)N=normalize(N-d*dot(N,d)*1.05);
  float nv=max(dot(N,-d),0.),F=.02+.98*pow(1.-nv,5.);F=mix(F,min(F,.55),smoothstep(100.,900.,L));
  vec3 R=reflect(d,N);R.y=abs(R.y);vec3 rf=sky(R,0.);
  float back=pow(max(dot(d,sd),0.),3.),th=vG;
  float lit1=max(dot(N,sd),0.)*.55+.45;
  vec3 lum=sun*.42+amb*.9;
  vec3 c=deep*(.7+lum*1.1)+shal*lum*(th*(.34+back*.95)+.05+pow(max(1.-abs(N.y),0.),1.5)*.1*(1.-isB))*lit1;
  float lag=smoothstep(4850.,5020.,-vP.z);c=mix(c,shal*lum*vec3(.8,1.05,1.),lag*.6*(1.-F));
  if(isB>.5){float bt=texture(nt,vec2(vU.x*.02,vU.y*.8-T*.3)).r,bs=texture(nt,vec2(vU.x*.006,vU.y*1.7-T*.5)).r;c=mix(deep*1.5+shal*.07,shal*lum*vec3(1.1,.86,.84),vG*vG*(.55+.75*bt))*(.5+.45*bt+.5*bs);F*=.75;}
  float sa=0.;for(int i=0;i<7;i++){vec4 s=SH[i];if(s.w<=0.)continue;vec2 e=vec2(vP.x-s.x,-vP.z-s.y);float a=abs(s.z);e/=s.z>0.?vec2(a*.26,a*.62):vec2(a*.62,a*.26);sa=max(sa,s.w*smoothstep(1.,.25,length(e+n*.25)));}
  c*=1.-sa*.82;
  c=mix(c,rf,F*(1.-sa*.5));
  vec3 hv=normalize(sd-d);float sp=pow(max(dot(N,hv),0.),mix(420.,120.,clamp(L*.004,0.,1.)));c+=sun*sp*mix(3.4,1.2,clamp(L*.003,0.,1.))*(1.-clamp(cl-.6,0.,.4)*2.);
  if(gold>0.){float g=exp(-distance(vP.xz,pl.xz)*.09);c+=vec3(1.,.5,.07)*g*gold*(.03+ft*.2);}
  if(sonR>0.){float r=distance(vP.xz,pl.xz);c+=vec3(.1,.9,1.)*exp(-pow((r-sonR)*.35,2.))*.8;}
  float fo=smoothstep(1.02-vF,1.3-vF*.9,ft);vec3 fc=(sun*(.35+.45*max(dot(N,sd),0.))+amb)*vec3(.93,.98,1.);
  c=mix(c,fc,clamp(fo,0.,1.)*.94);
  float a=clamp(mix(.62,1.,F*1.6)+fo+smoothstep(8.,75.,L)+th*.5+lag*-.12,0.,1.);if(isB>.5)a=.97;
  float fg=1.-exp(-pow(L/fogD,1.6));c=mix(c,sky(vec3(d.x,.015,d.z),0.),fg);
  if(under>.5)c=mix(waterFog(),c,exp(-L*.03));
  o=vec4(c,a);}
`;
const OBJ_VS = def => `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;
${def ? 'layout(location=3) in vec4 iA;layout(location=4) in vec4 iB;' : ''}
uniform mat4 VP,Mo;uniform vec4 B;uniform vec2 Lz;uniform float jaw,T,sway;out vec3 vP,vN;out vec4 vC;
void main(){vec3 p=aP,n=aN;vC=aC;
${def ? `float c=cos(iB.x),s=sin(iB.x);float sw=sin(T*(1.+fract(iB.w)*.6)*(sway>.5?9.:1.4)+iB.w*9.+(sway>.5?-p.z*4.:0.))*iB.y;if(sway>.5)p.x+=sw*(p.z+.5)*.35;else p.xz+=vec2(sw,sw*.6)*max(p.y,0.)*.16*max(p.y,0.);
 p*=iA.w;p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+iA.xyz;n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);vec3 h=clamp(abs(fract(iB.z+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);if(iB.z>=0.)vC.rgb*=mix(vec3(1),h,.82);vP=p;vN=n;gl_Position=VP*vec4(p,1);`
: `if(Lz.y>0.){float t=clamp((p.z-Lz.x)/Lz.y,0.,1.05);
  if(jaw!=0.){float w=smoothstep(.0,-.1,p.y+.2)*smoothstep(.27,.17,t),a=jaw*w*step(.005,abs(aC.a-.9)),c=cos(a),s=sin(a);vec2 q=vec2(p.y+.1,p.z+1.75);p.yz=vec2(c*q.x+s*q.y,-s*q.x+c*q.y)-vec2(.1,1.75);}
  float f=B.z-t*3.7,a=.05+t*t,da=2.*t,sv=a*sin(f),dv=(da*sin(f)-3.7*a*cos(f))/Lz.y,st=t*t;
  p.y+=B.x*sv;p.x+=B.y*sv+B.w*st;n=normalize(n-vec3(0,0,1)*(n.y*B.x*dv+n.x*(B.y*dv+B.w*2.*t/Lz.y)));}
 vec4 w=Mo*vec4(p,1);vP=w.xyz;vN=mat3(Mo)*n;gl_Position=VP*w;`}}
`;
const OBJ_FS = `
in vec3 vP,vN;in vec4 vC;out vec4 o;uniform float wy,goldO,xr,alpha,flat1;uniform vec3 tint,pl;uniform float rough;
float gls0(){return min(vC.a,1.);}
void main(){float rk=1.;vec3 N=normalize(vN),d=vP-cam;float L=length(d);d/=L;if(xr>.5){float r=pow(1.-abs(dot(N,d)),1.4);o=vec4(tint*(r*1.7+.14),1.);return;}
  if(dot(N,d)>0.&&flat1>.5)N=-N;
  float rg=smoothstep(.45,.25,gls0())*step(.05,vC.a);if(rg>0.){vec3 q=vP*.13;vec3 w=abs(N);float t=texture(nt,q.yz).r*w.x+texture(nt,q.xz).r*w.y+texture(nt,q.xy).r*w.z,t2=texture(nt,q.yz*3.7).r*w.x+texture(nt,q.xz*3.7).r*w.y+texture(nt,q.xy*3.7).r*w.z;rk=mix(1.,.35+t*.8+t2*.55,rg*rough);N=normalize(N+(texture(nt,(w.y>.6?q.xz:w.x>.6?q.yz:q.xy)*1.7).gbg-.5)*rg*rough*1.1);}
  float un=max(under,smoothstep(.4,-.6,vP.y-wy)),dep=max(wy-vP.y,0.);
  vec3 al=vC.rgb*tint*rk,hv=normalize(sd-d);float gls=min(vC.a,1.),em=max(vC.a-1.,0.),nl=dot(N,sd),df=max(nl*.62+.38,0.);df*=df;
  vec3 su=sun*exp(-dep*vec3(.1,.035,.022)*un);
  if(un>.01){vec2 q=vP.xz*.075+vP.y*.03;float c=min(texture(nt,q+T*.013).g+texture(nt,q*1.3-T*.017).b,1.6);su*=mix(1.,.35+pow(abs(c-1.)*-1.+1.,9.)*2.2,un*exp(-dep*.03));}
  vec3 am=mix(mix(deep*1.4+amb*.35,amb,N.y*.5+.5),(shal*.55+deep*2.+amb*.5)*(N.y*.35+.65),un);
  float k=1.-caveK*.62;vec3 c=al*(su*df*1.02+am)*k;
  float hl=caveK*exp(-distance(vP,pl+vec3(0,1,0))*.05);c+=al*vec3(.6,.9,1.)*hl*(.5+.5*max(dot(N,normalize(pl+vec3(0,2,0)-vP)),0.))*2.6;
  float sp=pow(max(dot(N,hv),0.),12.+gls*gls*150.)*gls*gls*2.2,fr=pow(1.-max(dot(N,-d),0.),4.);
  c+=su*sp*k*(1.-un*.6);c+=mix(sky(reflect(d,N)*vec3(1,1,1)+vec3(0,.02,0),0.),shal*.3,un)*fr*gls*.55*k;
  c+=al*em*1.6;
  if(goldO>0.){vec3 g=vec3(1.,.6,.12);float w=.5+.5*sin(vP.z*3.+vP.y*5.-T*11.);c=mix(c,g*(.22+df*.75)*(.6+al.b*.7)+sun*sp*.6,goldO*.85)+g*goldO*(fr*1.8+w*.08);}
  if(under>.5){vec3 f=waterFog();c=mix(f,c,exp(-L*vec3(.028,.018,.016)*(1.+caveK*.2)));}
  else{c=mix(deep*.9+shal*.08,c,exp(-dep*.13));float fg=1.-exp(-pow(L/fogD,1.6));c=mix(c,sky(vec3(d.x,.02,d.z),0.),fg);}
  o=vec4(c,alpha);}
`;
const FLOOR_VS = `layout(location=0) in vec2 aP;uniform mat4 VP;uniform vec2 org;out vec3 vP,vN;
float fh(vec2 p){float x=p.x,s=p.y;return -32.-8.*smoothstep(500.,900.,s)-14.*smoothstep(1400.,1650.,s)+20.*smoothstep(2450.,2600.,s)+22.*smoothstep(2690.,2712.,s)-22.*smoothstep(3225.,3250.,s)-30.*smoothstep(3400.,3600.,s)+57.*smoothstep(4560.,4880.,s)+(3.5*sin(x*.043+1.)*sin(s*.037)+1.6*sin(x*.11+s*.07)+.8*sin(s*.19-x*.13))*(1.-.7*smoothstep(4700.,4880.,s));}
void main(){vec2 p=org+aP;float h=fh(p);vP=vec3(p.x,h,-p.y);vN=normalize(vec3(h-fh(p+vec2(1,0)),1.,fh(p+vec2(0,1))-h));gl_Position=VP*vec4(vP,1);}`;
const FLOOR_FS = `in vec3 vP,vN;out vec4 o;uniform vec3 pl;
void main(){float s=-vP.z;if(s>4884.)discard;vec2 cp=vec2(14.*sin((s-2700.)*.012),-22.+3.*sin(s*.021));if(s>2680.&&s<3262.&&distance(vP.xy,cp)<14.5)discard;
 vec3 d=vP-cam;float L=length(d);d/=L;vec2 n=texture(nt,vP.xz*.05).gb-.5+(texture(nt,vP.xz*.21).gb-.5)*.6;vec3 N=normalize(vN+vec3(n.x,0,n.y)*.8);
 float t=texture(nt,vP.xz*.013).r,rk=smoothstep(.82,.6,vN.y+t*.2-.1);vec3 al=mix(mix(vec3(.62,.55,.4),vec3(.36,.36,.27),t),vec3(.13,.14,.14)*(.6+t),rk);
 vec2 q=vP.xz*.055;float c=1.-abs(texture(nt,q+T*.012).g+texture(nt,q*1.27-T*.016).b-1.);c=pow(c,11.)*1.8;
 float dp=max(-vP.y,0.);vec3 su=sun*exp(-dp*vec3(.05,.012,.01));vec3 col=al*(su*(max(dot(N,sd),0.)*.7+.2+c)+shal*.35+amb*.25);
 vec3 f=waterFog();if(under<.5)col=mix(deep,col,exp(-dp*.12));else col=mix(f,col,exp(-L*vec3(.026,.016,.014)));o=vec4(col,1);}`;
const QUAD = 'layout(location=0) in vec2 aP;out vec2 v;void main(){v=aP*.5+.5;gl_Position=vec4(aP,.99999,1);}';

const R = { q: 1, stats: {} }; let gl, P = {}, G = {}, nt, tgt = {}, ptB, ptV, rbB, rbV;
R.init = function (cv) {
  gl = D.init(cv); if (!gl) return false; nt = D.noiseTex();
  P.sky = D.prog('layout(location=0) in vec2 aP;uniform mat4 iVP;uniform vec3 cam;out vec3 d;void main(){vec4 a=iVP*vec4(aP,1,1);d=a.xyz/a.w-cam;gl_Position=vec4(aP,.99999,1);}', COM + 'in vec3 d;out vec4 o;void main(){vec3 r=normalize(d);if(under>.5){vec3 f=waterFog();o=vec4(f*(1.+max(r.y,0.)*.5),1);}else o=vec4(mix(sky(r,1.),deep*1.1+shal*.05,smoothstep(-.035,-.07,r.y)),1);}', 'sky');
  P.sea = D.prog(COM + WAVE + `layout(location=0) in vec2 aP;uniform mat4 VP;uniform vec4 org;uniform float ha;out vec3 vP,vN;out float vF,vG,vR;out vec2 vU;
   void main(){float r=aP.y,a=org.z+aP.x*ha;vec2 p=org.xy+vec2(sin(a),cos(a))*r;float at=exp(-max(r-90.,0.)*.006),e=max(.4,r*.006),f,g,j;vec3 A=wv(p,at,vF,vG),Bx=wv(p+vec2(e,0),at,f,g),C=wv(p+vec2(0,e),at,f,j);
   vP=vec3(p.x+A.x,A.y,-(p.y+A.z));vec3 u=vec3(e+Bx.x-A.x,Bx.y-A.y,-(Bx.z-A.z)),w=vec3(C.x-A.x,C.y-A.y,-(e+C.z-A.z));vN=normalize(cross(u,w));vU=p;vR=r;gl_Position=VP*vec4(vP,1);}`, COM + WATER_FS, 'sea');
  P.bar = D.prog(`layout(location=0) in vec2 aP;uniform mat4 VP;uniform float T;uniform vec4 bar,bw;out vec3 vP,vN;out float vF,vG,vR;out vec2 vU;
   vec3 bp(float a,float s){float e=smoothstep(bar.x,bar.x+55.,s)*(1.-smoothstep(bar.y-45.,bar.y,s)),cp=smoothstep(bw.x-6.,bw.x+34.,s);e*=mix(.12,1.,cp);float R=bar.w*(.3+.7*e)*(1.+.035*sin(s*.06+T*1.3)*smoothstep(.06,.25,a)),w=.9*sin(s*.045+T*1.1)+.4*sin(s*.13-T*2.),t,r;vec2 p;
    float lip=mix(172.,14.+5.*sin(s*.09+T*1.7),e);
    if(a<.6){t=mix(296.,lip,a/.6);r=R;p=vec2(cos(radians(t)),sin(radians(t)))*r;p.y*=1.+.06*max(sin(radians(t)),0.);}
    else{float k=(a-.6)/.4;t=mix(lip,158.,k);r=R*(1.+.42*smoothstep(0.,.55,k));p=vec2(cos(radians(t)),sin(radians(t)))*r;p=mix(p,vec2(-R*3.4,-R-3.),smoothstep(.55,1.,k));}
    p+=vec2(w,w*.5)*smoothstep(.1,.5,a)*e;return vec3(bar.z+p.x,p.y+bar.w*(.3+.7*e)-.25-(1.-e)*1.5,-s);}
   void main(){float s=mix(bw.y,bw.z,aP.y);vP=bp(aP.x,s);vec3 a=bp(aP.x+.004,s)-bp(aP.x-.004,s),b=bp(aP.x,s+.6)-bp(aP.x,s-.6);vN=normalize(cross(b,a));vU=vec2(s,aP.x*4.);vR=0.;
    float l=aP.x/.6;vG=aP.x<.6?.12+.88*smoothstep(.42,.95,l):.7;vF=(aP.x<.6?.12+smoothstep(.86,1.,l)*.75+smoothstep(.12,.0,l)*.5:.42+smoothstep(.25,.0,(aP.x-.6)/.4)*.5)+(1.-smoothstep(bw.x-6.,bw.x+26.,s))*.6;gl_Position=VP*vec4(vP,1);}`, COM + WATER_FS, 'barrel');
  P.obj = D.prog(OBJ_VS(false), COM + OBJ_FS, 'obj'); P.ins = D.prog(OBJ_VS(true), COM + OBJ_FS, 'inst'); P.flo = D.prog(FLOOR_VS, COM + FLOOR_FS, 'floor');
  P.pt = D.prog(`layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in float aC;uniform mat4 VP;uniform float ph;out vec4 c;out float k;out float r;void main(){gl_Position=VP*vec4(aP.xyz,1);gl_PointSize=clamp(aP.w*ph/max(gl_Position.w,.4),1.,ph*.42);c=aN;c.a*=smoothstep(1.,4.5,gl_Position.w);k=aC;r=fract(aP.w*7.3+aC*.37);}`,
   COM + `in vec4 c;in float k;in float r;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float l=length(p);if(l>1.)discard;if(k<.5){float n=texture(nt,gl_PointCoord*.42+r).r;float a=smoothstep(1.,.25,l+(.5-n)*1.5)*smoothstep(1.,.45,l)*.62;o=vec4(c.rgb*(sun*.45+amb*.8),c.a*a);}else if(k<1.5){float a=smoothstep(1.,.86,l)*(.12+pow(l,4.)*.7)+smoothstep(.32,.0,length(p+vec2(.32,.36)))*.9;o=vec4(c.rgb*(shal+amb*.8+.2),c.a*a);}else o=vec4(c.rgb*(exp(-l*l*5.)*1.6+exp(-l*l*40.)*2.5),0.);}`, 'point');
  P.rib = D.prog('layout(location=0) in vec4 aP;layout(location=1) in vec2 aN;uniform mat4 VP;out vec2 u;out float w;void main(){u=aN;w=aP.w;gl_Position=VP*vec4(aP.xyz,1);}', COM + 'in vec2 u;in float w;out vec4 o;uniform vec4 col;void main(){float e=max(1.-abs(u.x),0.);if(col.a<0.){o=vec4(col.rgb*w*pow(e,1.5),0.);return;}float n=texture(nt,vec2(u.x*.22,u.y*.05)).a*.6+texture(nt,vec2(u.x*.5,u.y*.16)).a*.4;float a=smoothstep(.78-w*.62,1.05-w*.5,n+.35*pow(abs(u.x),2.)-.1)*smoothstep(0.,.25,e);o=vec4(col.rgb*(sun*.55+amb),a*col.a*min(1.,w*2.));}', 'ribbon');
  P.dn = D.prog(QUAD, 'in vec2 v;out vec4 o;uniform sampler2D a;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 k=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);c+=min(texture(a,v+k*px).rgb,vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*(th>0.?smoothstep(th,th+.9,l):1.),1);}', 'down');
  P.bl = D.prog(QUAD, 'in vec2 v;out vec4 o;uniform sampler2D a,b;uniform vec2 px;uniform float mixB;void main(){vec3 c=texture(a,v).rgb*.227;c+=(texture(a,v+px*1.38).rgb+texture(a,v-px*1.38).rgb)*.316;c+=(texture(a,v+px*3.23).rgb+texture(a,v-px*3.23).rgb)*.0703;if(mixB>0.)c+=texture(b,v).rgb*mixB;o=vec4(c,1);}', 'blur');
  P.fin = D.prog(QUAD, `in vec2 v;out vec4 o;uniform sampler2D a,b,nt;uniform float T,sp,gold,rain,under,exp1,hit,drops,asp,wash,bars,cave;uniform vec2 sunS;
   vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec2 c=v-.5,u=v;if(under>.5)u+=vec2(sin(v.y*22.+T*2.1),cos(v.x*18.+T*1.7))*.0016;if(drops>0.){vec2 n=texture(nt,v*vec2(asp,1.)*.55+vec2(0,T*.06)).gb-.5;float m=texture(nt,v*vec2(asp,1.)*.3+vec2(0.,T*.05)).r;u+=n*drops*.035*smoothstep(.45,.7,m+drops*.25);}
    float l=length(c*vec2(1.,.8));vec3 k=texture(a,u).rgb;float bl=sp*.055*smoothstep(.12,.6,l);if(bl>.0005){for(int i=1;i<6;i++)k+=texture(a,u-c*bl*float(i)*.4).rgb;k/=6.;}
    k+=texture(b,u).rgb*(.3+gold*.2);
    if(under>.5&&cave<.5){float g=atan(v.x-.5-sunS.x*.3,1.35-v.y);float y=pow(texture(nt,vec2(g*.55+T*.006,T*.008)).r*texture(nt,vec2(g*1.4-T*.01,.3)).r*2.1,3.);k+=vec3(.25,.75,.75)*y*v.y*v.y*.42;}
    if(sp>.02){float g=atan(c.y,c.x*asp),n=texture(nt,vec2(g*1.9,floor(T*24.)*.137)).a,m=texture(nt,vec2(g*.7+.2,T*1.9)).r;k+=mix(vec3(.75,.92,1.),vec3(.8,.5,.12),gold)*smoothstep(.62,.95,n*m*1.7)*smoothstep(.3,.8,l)*sp*(.34+gold*.12)*(1.-under*.6);}
    if(rain>0.){for(int i=0;i<2;i++){float z=1.+float(i)*.8;vec2 q=vec2(v.x*asp+v.y*.16+c.x*(v.y-1.)*.5,v.y*.09)*z*vec2(1.1,1.)+vec2(0.,T*(.62+float(i)*.2));float n=texture(nt,q*vec2(2.4,.7)).a;k+=vec3(.5,.62,.7)*smoothstep(.7,.93,n)*rain*.075;}}
    k=ac(k*exp1*.7);k=mix(vec3(dot(k,vec3(.2,.7,.1))),k,1.13);k*=1.-pow(l,2.6)*.95;k=mix(k,vec3(.85,.12,.1),hit*smoothstep(.2,.75,l)*.6);k+=vec3(1.,.5,.05)*gold*smoothstep(.35,.85,l)*.16;k=mix(k,vec3(.93,.98,1.),wash);
    k=pow(k,vec3(.4545))+(fract(sin(dot(v,vec2(12.98,78.2))+T)*43758.5)-.5)/255.;if(abs(v.y-.5)>.5-bars)k=vec3(0);o=vec4(k,1);}`, 'final');
  G.quad = D.upload({ dim: 2, p: [-1, -1, 3, -1, -1, 3], i: [0, 1, 2] });
  const grid = (nx, ny, f) => { const p = [], i = []; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { p.push(...f(x / nx, y / ny)); if (x < nx && y < ny) { const a = y * (nx + 1) + x, b = a + nx + 1; i.push(a, a + 1, b, b, a + 1, b + 1); } } return D.upload({ dim: 2, p, i }); };
  const K = [[230, 300], [180, 235], [140, 170]]; R.sea = K.map(([a, b]) => () => grid(a, b, (x, y) => [x * 2 - 1, 1.5 + 11 * (Math.exp(y * 6.45) - 1)])); R.seaG = [];
  G.floor = grid(110, 100, (x, y) => [(x - .5) * 330, y * 300 - 30]); G.bar = grid(110, 170, (x, y) => [x, y]);
  ptV = gl.createVertexArray(); gl.bindVertexArray(ptV); ptB = D.buf(new Float32Array(2600 * 9), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); for (const [l, n, o] of [[0, 4, 0], [1, 4, 16], [2, 1, 32]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); }
  rbV = gl.createVertexArray(); gl.bindVertexArray(rbV); rbB = D.buf(new Float32Array(400 * 6), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); for (const [l, n, o] of [[0, 4, 0], [1, 2, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 24, o); } gl.bindVertexArray(null);
  R.G = G; return true;
};
R.resize = function (w, h, q) { R.q = q; for (const k in tgt) D.freeTarget(tgt[k]); w = Math.max(64, w | 0); h = Math.max(64, h | 0); R.w = w; R.h = h; tgt = { main: D.target(w, h, true, q === 2 ? 0 : q === 1 ? 2 : 4) }; let a = w, b = h; for (let i = 0; i < 4; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); tgt['d' + i] = D.target(a, b); tgt['e' + i] = D.target(a, b); } if (!R.seaG[q]) R.seaG[q] = R.sea[q](); };
const pad = (a, n) => { while (a.length < n) a.push(0); return a; };
/* f: {cam,at,up,fov,sky,under,flash,items,inst,pts,ptn,ribbons,shadows,post...} */
R.render = function (f, cw, ch) {
  const as = cw / ch, pr = M.persp(f.fov, as, .12, 9000), vw = M.look(f.cam, f.at, f.up), VP = M.mul(pr, vw), k = f.sky, d = V.norm(V.sub(f.at, f.cam));
  const env = { T: E.T, cam: f.cam, sd: k.sd, sun: k.sun, top: k.top, hor: k.hor, deep: k.deep, shal: k.sh, amb: k.amb, cd: k.cd, lit: k.lit, cl: k.cl, fogD: k.fog, under: f.under ? 1 : 0, flash: f.flash, caveK: f.caveK, nt, VP, pl: f.pl };
  const use = (p, o) => { gl.useProgram(p.p); D.set(p, env); if (o) D.set(p, o); return p; };
  const mt = tgt.main; gl.bindFramebuffer(gl.FRAMEBUFFER, mt.mf || mt.f); gl.viewport(0, 0, R.w, R.h); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  // 不透明
  let p = use(P.obj, { goldO: 0, xr: 0, alpha: 1, flat1: 1 });
  const item = i => { D.set(p, { Mo: i.m, B: i.B || [0, 0, 0, 0], Lz: i.L || [0, 0], jaw: i.jaw || 0, tint: i.tint || [1, 1, 1], goldO: i.gold || 0, wy: i.wy ?? -99, flat1: i.two ? 1 : 0, rough: i.rough || 0 }); D.draw(G[i.g]); };
  for (const i of f.items) item(i);
  p = use(P.ins, { goldO: 0, xr: 0, alpha: 1, tint: [1, 1, 1] }); for (const i of f.inst) { if (!G[i.g].count) continue; D.set(p, { sway: i.fish ? 1 : 0, wy: i.wy ?? -99, flat1: i.two ? 1 : 0, rough: i.rough || 0 }); D.drawInst(G[i.g]); }
  if (f.under || f.cam[2] < -4500) { use(P.flo, { org: [Math.round(f.cam[0] / 3) * 3, Math.round(-f.cam[2] / 3) * 3] }); D.draw(G.floor); }
  gl.depthFunc(gl.LEQUAL); use(P.sky, { iVP: M.inv(VP) }); D.draw(G.quad); gl.depthFunc(gl.LESS);
  // 水面
  const w4 = [], x4 = []; for (const w of E.waves.slice(0, 4)) { w4.push(w.x0, w.s0, w.H, w.hw); x4.push(w.dir, w.curl, w.B, w.F); } pad(w4, 16); pad(x4, 16);
  const back = 16 + Math.max(0, f.cam[1]) * .9, yaw = Math.atan2(d[0], -d[2]), ha = Math.min(1.5, Math.atan(Math.tan(f.fov / 2) * as) + .32 + Math.max(0, -d[1]) * .5);
  const W = { swell: E.swell, W: w4, X: x4, SH: pad(f.shadows.flat(), 28), gold: f.goldSea, sonR: f.sonR, isB: 0, org: [f.cam[0] - Math.sin(yaw) * back, -f.cam[2] - Math.cos(yaw) * back, yaw, 0], ha };
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); if (!f.noSea) { use(P.sea, W); D.draw(R.seaG[R.q]); }
  if (E.barrel) { const b = E.barrel, s = -f.cam[2]; if (s < b.b + 30 && s > b.a - 900) { use(P.bar, { ...W, isB: 1, bar: [b.a, b.b, b.x, b.R], bw: [b.col, b.a + 1, b.b - 1, 0] }); D.draw(G.bar); } }
  // 航跡
  gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-3, -30); gl.bindVertexArray(rbV); gl.bindBuffer(gl.ARRAY_BUFFER, rbB);
  for (const r of f.ribbons) { if (r.n < 4) continue; use(P.rib, { col: r.col }); gl.blendFunc(r.col[3] < 0 ? gl.ONE : gl.SRC_ALPHA, r.col[3] < 0 ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(rbV); gl.bindBuffer(gl.ARRAY_BUFFER, rbB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, r.d, 0, r.n * 6); gl.drawArrays(gl.TRIANGLE_STRIP, 0, r.n); }
  gl.disable(gl.POLYGON_OFFSET_FILL);
  if (f.ptn) { use(P.pt, { ph: R.h / Math.tan(f.fov / 2) * .5 }); gl.blendFunc(gl.ONE, gl.ONE); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.bindVertexArray(ptV); gl.bindBuffer(gl.ARRAY_BUFFER, ptB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.pts, 0, f.ptn * 9); if (f.ptg) gl.drawArrays(gl.POINTS, 0, f.ptg); if (f.ptn > f.ptg) { gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, f.ptg, f.ptn - f.ptg); } }
  // 超音波: 透視
  if (f.xray > 0) { gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); p = use(P.obj, { xr: 1, alpha: 1 }); for (const i of f.items) if (i.x) { item({ ...i, tint: i.x.map(v => v * f.xray) }); } gl.enable(gl.DEPTH_TEST); }
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  if (mt.mf) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, mt.mf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, mt.f); gl.blitFramebuffer(0, 0, R.w, R.h, 0, 0, R.w, R.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  // 光のにじみ
  const pass = (p, t, o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : gl.drawingBufferWidth, t ? t.h : gl.drawingBufferHeight); gl.useProgram(p.p); D.set(p, o); D.draw(G.quad); };
  let src = mt; for (let i = 0; i < 4; i++) { const t = tgt['d' + i]; pass(P.dn, t, { a: src.t, px: [.5 / src.w, .5 / src.h], th: i ? 0 : D.hdr ? 1.05 : .8 }); src = t; }
  for (let i = 3; i >= 1; i--) { const t = tgt['d' + i], e = tgt['e' + i]; pass(P.bl, e, { a: t.t, b: t.t, px: [1 / t.w, 0], mixB: 0 }); pass(P.bl, t, { a: e.t, b: i < 3 ? tgt['d' + (i + 1)].t : e.t, px: [0, 1 / t.h], mixB: i < 3 ? .8 : 0 }); }
  const sv = M.mul(VP, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, k.sd[0] * 1e3 + f.cam[0], 0, k.sd[2] * 1e3 + f.cam[2], 1]);
  pass(P.fin, null, { a: mt.t, b: tgt.d1.t, nt, T: E.T % 97, sp: f.sp, gold: f.gold, rain: f.rain, under: f.under ? 1 : 0, exp1: k.exp, hit: f.hit, drops: f.drops, asp: as, wash: f.wash || 0, bars: f.bars || 0, cave: f.caveK, sunS: [clamp(sv[12] / (Math.abs(sv[15]) || 1), -1, 1), 0] });
  gl.bindVertexArray(null); return VP;
};
Object.assign(D, { E, R, SKY, copySky, toward, surf, swellAt, bigH, barrelWall, barrelOpen, cave, floorH, islandH, calm });
})(window.DSK);
