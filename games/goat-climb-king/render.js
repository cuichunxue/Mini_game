/* GOAT CLIMB KING — render.js
   WebGL2 レンダラー：PBR風ライティング、動的シャドウ、HDR＋ブルーム、LOD地形、雲海、天候 */
(function (G) {
'use strict';
const { recede, clamp, lerp, sm, rng, surf, frame, toWorld, noise, lane, inChasm, chasmW, CHASM, DEAD, LANES, V0, V1, VTOP, YTOP } = G.W;

// ---- 行列 ----
const M = {
  mul(a, b, o = new Float32Array(16)) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(fov, as, n, f) { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1]); },
  look(e, t, up) { const z = nrm(sub(e, t)), x = nrm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); },
  basis(x, y, z, p, s = 1) { return new Float32Array([x[0] * s, x[1] * s, x[2] * s, 0, y[0] * s, y[1] * s, y[2] * s, 0, z[0] * s, z[1] * s, z[2] * s, 0, p[0], p[1], p[2], 1]); },
  pt(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; },
  inv(m) { const o = new Float32Array(16), a = m, b = []; const s0 = a[0] * a[5] - a[4] * a[1], s1 = a[0] * a[6] - a[4] * a[2], s2 = a[0] * a[7] - a[4] * a[3], s3 = a[1] * a[6] - a[5] * a[2], s4 = a[1] * a[7] - a[5] * a[3], s5 = a[2] * a[7] - a[6] * a[3], c5 = a[10] * a[15] - a[14] * a[11], c4 = a[9] * a[15] - a[13] * a[11], c3 = a[9] * a[14] - a[13] * a[10], c2 = a[8] * a[15] - a[12] * a[11], c1 = a[8] * a[14] - a[12] * a[10], c0 = a[8] * a[13] - a[12] * a[9]; const d = 1 / (s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0);
    o[0] = (a[5] * c5 - a[6] * c4 + a[7] * c3) * d; o[1] = (-a[1] * c5 + a[2] * c4 - a[3] * c3) * d; o[2] = (a[13] * s5 - a[14] * s4 + a[15] * s3) * d; o[3] = (-a[9] * s5 + a[10] * s4 - a[11] * s3) * d; o[4] = (-a[4] * c5 + a[6] * c2 - a[7] * c1) * d; o[5] = (a[0] * c5 - a[2] * c2 + a[3] * c1) * d; o[6] = (-a[12] * s5 + a[14] * s2 - a[15] * s1) * d; o[7] = (a[8] * s5 - a[10] * s2 + a[11] * s1) * d; o[8] = (a[4] * c4 - a[5] * c2 + a[7] * c0) * d; o[9] = (-a[0] * c4 + a[1] * c2 - a[3] * c0) * d; o[10] = (a[12] * s4 - a[13] * s2 + a[15] * s0) * d; o[11] = (-a[8] * s4 + a[9] * s2 - a[11] * s0) * d; o[12] = (-a[4] * c3 + a[5] * c1 - a[6] * c0) * d; o[13] = (a[0] * c3 - a[1] * c1 + a[2] * c0) * d; o[14] = (-a[12] * s3 + a[13] * s1 - a[14] * s0) * d; o[15] = (a[8] * s3 - a[9] * s1 + a[10] * s0) * d; return o; }
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
G.V3 = { sub, add, dot, cross, len, nrm, mix3 }; G.M4 = M;

// ---- 時刻・天候（高度で変化） ----
const ENV = [ // v, 天頂, 地平, 太陽色, 環境光(空), 環境光(地), 霧濃度, 雲量, 彩度
  [-160, [.10, .30, .68], [.62, .80, .95], [3.5, 3.05, 2.45], [.42, .56, .80], [.26, .27, .18], .00042, .45],
  [600, [.09, .27, .62], [.66, .79, .92], [3.6, 3.1, 2.5], [.40, .52, .76], [.30, .27, .22], .00050, .5],
  [1100, [.16, .26, .50], [.93, .72, .52], [3.9, 2.65, 1.6], [.42, .44, .58], [.38, .25, .17], .0010, .6],
  [1700, [.20, .25, .42], [.86, .64, .50], [3.4, 2.2, 1.35], [.38, .42, .58], [.32, .23, .18], .0015, .75],
  [1950, [.16, .27, .42], [.62, .73, .83], [2.1, 2.2, 2.4], [.46, .60, .80], [.30, .38, .48], .0030, .9],
  [2550, [.10, .20, .36], [.55, .66, .78], [2.0, 2.05, 2.3], [.42, .55, .76], [.30, .38, .48], .0032, .95],
  [2800, [.07, .11, .26], [.62, .48, .50], [2.6, 1.75, 1.35], [.34, .38, .60], [.30, .24, .28], .0014, .85],
  [3130, [.05, .19, .58], [.92, .56, .30], [3.1, 2.1, 1.2], [.34, .40, .62], [.34, .28, .26], .00055, .35],
  [3500, [.04, .19, .62], [.90, .56, .32], [3.2, 2.25, 1.35], [.34, .41, .64], [.34, .29, .28], .00035, .25]];
function env(v) { let i = 0; while (i < ENV.length - 2 && v > ENV[i + 1][0]) i++; const a = ENV[i], b = ENV[i + 1], t = sm(a[0], b[0], v); return { top: mix3(a[1], b[1], t), hor: mix3(a[2], b[2], t), sun: mix3(a[3], b[3], t), au: mix3(a[4], b[4], t), ag: mix3(a[5], b[5], t), fog: lerp(a[6], b[6], t), cloud: lerp(a[7], b[7], t) }; }
const SUN = nrm([-.62, .60, .56]);
const CLOUDY = frame(2900).y + 10;

// ---- シェーダー ----
const HEAD = `#version 300 es
precision highp float; precision highp sampler2DShadow;
uniform mat4 uVP; uniform vec3 uCam,uSunD,uSunC,uAU,uAG,uFogC,uTop; uniform float uFogD,uT,uFlash; uniform mat4 uSM; uniform sampler2DShadow sSh; uniform sampler2D sN; uniform float uQ;
`;
const LIT = `
float shadow(vec3 p,vec3 n){ vec4 s=uSM*vec4(p+n*.045,1.); vec3 q=s.xyz*.5+.5; if(any(greaterThan(abs(s.xy),vec2(.98)))||q.z>1.) return 1.; q.z-=.00012; float r=0.; vec2 e=vec2(1./2048.)*1.3;
 r+=texture(sSh,q); r+=texture(sSh,q+vec3(e.x,e.y*.4,0)); r+=texture(sSh,q+vec3(-e.x*.4,e.y,0)); r+=texture(sSh,q+vec3(-e.x,-e.y*.4,0)); r+=texture(sSh,q+vec3(e.x*.4,-e.y,0)); r*=.2; vec2 b=smoothstep(.8,.98,abs(s.xy)); return mix(r,1.,max(b.x,b.y)); }
vec3 light(vec3 alb,vec3 n,vec3 p,float ro,float sp,float ao,float sh){ vec3 V=normalize(uCam-p),H=normalize(V+uSunD); float nl=max(dot(n,uSunD),0.),nh=max(dot(n,H),0.),nv=max(dot(n,V),.05),a=ro*ro,a2=a*a; float d=nh*nh*(a2-1.)+1.; float D=a2/(3.14*d*d+1e-4); float Fr=sp+(1.-sp)*pow(1.-max(dot(H,V),0.),5.); vec3 am=mix(uAG,uAU,n.y*.5+.5)*ao+uFlash*vec3(.5,.55,.8)*ao;
 vec3 c=alb*(am+uSunC*nl*sh*.62)+uSunC*min(D,60.)*Fr*nl*sh*.16; c+=am*Fr*pow(1.-nv,3.)*.5; return c; }
vec3 fog(vec3 c,vec3 p){ vec3 d=p-uCam; float l=length(d); d/=l; float f=1.-exp(-l*uFogD); float s=max(dot(d,uSunD),0.); vec3 fc=mix(uFogC,uTop,clamp(d.y*.9,0.,.55))+uSunC*.07*pow(s,6.); return mix(c,fc+uFlash*.2,f); }`;
const TER_V = HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in float aV;layout(location=3)in vec4 aE;out vec3 P,N;out float V,AO;out vec2 E;void main(){P=aP;N=aN.xyz;AO=aN.w;V=aV;E=aE.xy;gl_Position=uVP*vec4(aP,1.);}`;
const TER_F = HEAD + LIT + `uniform vec3 uFoc;in vec3 P,N;in float V,AO;in vec2 E;out vec4 o;
vec4 tri(vec3 p,vec3 w,vec3 n,out vec3 dn){ vec4 a=texture(sN,p.zy),b=texture(sN,p.xz),c=texture(sN,p.xy); vec2 x=a.xy*2.-1.,y=b.xy*2.-1.,z=c.xy*2.-1.; dn=vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.xy,0.)*w.z; return a*w.x+b*w.y+c*w.z; }
void main(){ vec3 n=normalize(N); vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; float dist=length(P-uCam);
 vec3 d1,d2,d3=vec3(0.); vec4 s1=tri(P*vec3(.021,.017,.021),w,n,d1),s2=tri(P*.083,w,n,d2),s3=vec4(.5); float nf=1.-smoothstep(25.,90.,dist); if(nf>0.&&uQ>.5)s3=mix(vec4(.5,.5,.5,1.),tri(P*.37,w,n,d3),nf);
 float ice=smoothstep(1790.,1860.,V)*(1.-smoothstep(2690.,2770.,V)); float can=smoothstep(1000.,1110.,V)*(1.-smoothstep(1740.,1830.,V)); float hi=smoothstep(2700.,2800.,V);
 float amp=mix(1.,.45,ice); vec3 nn=normalize(n+(d1*.75+d2*.85+d3*.6*nf)*amp);
 float hgt=s1.b*.5+s2.b*.32+s3.b*.18, crack=min(s1.a+.1,min(s2.a,mix(1.,s3.a,nf*.8)));
 vec3 rock=mix(vec3(.23,.205,.18),vec3(.47,.43,.38),smoothstep(.3,.72,hgt)); rock=mix(rock,rock*vec3(.82,.9,1.06),s1.b);
 float band=sin(P.y*.42+s1.b*7.+P.x*.02)*.5+.5, band2=sin(P.y*1.7+s2.b*4.)*.5+.5; vec3 cr=mix(vec3(.30,.13,.075),vec3(.66,.36,.19),smoothstep(.15,.9,band*.55+hgt*.6)); cr=mix(cr,vec3(.72,.52,.36),smoothstep(.75,1.,band2)*.35); rock=mix(rock,cr,can);
 rock=mix(rock,mix(vec3(.15,.145,.17),vec3(.36,.33,.34),smoothstep(.3,.75,hgt)),hi);
 rock*=mix(.5,1.,smoothstep(.0,.4,crack)); rock*=.62+.76*smoothstep(.25,.75,texture(sN,P.xy*.0039+P.z*.002).b); float ro=.86,sp=.03;
 // 踏みならされたルート
 rock=mix(rock,rock*1.32+.03,E.x*.55*(1.-ice));
 // 苔・草
 float g=smoothstep(.50,.72,nn.y+(s2.b-.5)*.5)*(1.-smoothstep(230.,330.,V)); float moss=smoothstep(.45,.75,n.y+(s1.b-.5)*.7)*(1.-smoothstep(700.,1050.,V));
 vec3 gr=mix(vec3(.055,.115,.022),vec3(.24,.31,.07),clamp(s3.b*.55+s1.b*.7-.1,0.,1.)); gr=mix(gr,vec3(.33,.29,.13),smoothstep(.55,.8,s2.b)*.45); gr=mix(gr,vec3(.40,.33,.22),E.x*.42); rock=mix(rock,gr,max(g,moss*.8)); 
 // 氷
 float ic=ice*smoothstep(.25,.6,s1.b*.6+s2.b*.5+.12); vec3 icc=mix(vec3(.10,.34,.50),vec3(.66,.86,.95),smoothstep(.25,.8,hgt)); icc=mix(vec3(.03,.20,.36),icc,smoothstep(.02,.3,crack)); rock=mix(rock,icc,ic); ro=mix(ro,.24,ic); sp=mix(sp,.09,ic);
 // 雪
 float sn=smoothstep(1500.,2000.,V)*.55+hi*.25; float snow=smoothstep(.62-sn*.75,.82-sn*.75,nn.y+(s1.b-.5)*.45)*step(.01,sn); vec3 sc=vec3(.66,.70,.78); rock=mix(rock,sc,snow); ro=mix(ro,.6,snow); 
 nn=normalize(mix(nn,n,snow*.72)); float ao=AO*mix(.55,1.,max(snow,smoothstep(0.,.35,crack))); ao=mix(ao,ao*.12,E.y); vec3 fd=P-uFoc; float ct=1.-.62*exp(-dot(fd,fd)*1.15); ao*=ct;
 float sh=shadow(P,n)*mix(1.,ct,.45); vec3 c=light(rock,nn,P,ro,sp,ao,sh); c+=ic*vec3(.02,.10,.15)*(1.-snow)*(pow(1.-max(dot(nn,normalize(uCam-P)),0.),2.)+.3);
 c+=snow*pow(max(0.,texture(sN,P.xy*1.7+uCam.xy*.01).b-.74)*4.,2.)*nf*uSunC*.35*sh;
 o=vec4(fog(c,P),1.); }`;
const OBJ_V = HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aM;layout(location=4)in vec4 i0;layout(location=5)in vec4 i1;layout(location=6)in vec4 i2;layout(location=7)in vec4 iC;out vec3 P,N,C,L;out vec3 MM;
void main(){ vec3 p=vec3(dot(i0,vec4(aP,1.)),dot(i1,vec4(aP,1.)),dot(i2,vec4(aP,1.))); if(aM.z>0.){ float w=sin(uT*2.3+p.x*.35+p.y*.2)+.5*sin(uT*5.1+p.x*1.3); p+=vec3(w,0.,w*.4)*aM.z*.07; } P=p;L=aP; N=vec3(dot(i0.xyz,aN),dot(i1.xyz,aN),dot(i2.xyz,aN)); C=aC*iC.rgb; MM=vec3(aM.xy,iC.a); gl_Position=uVP*vec4(p,1.);}`;
const OBJ_F = HEAD + LIT + `in vec3 P,N,C,L,MM;out vec4 o;void main(){ vec3 n=normalize(N); if(!gl_FrontFacing&&MM.x>.95)n=-n; vec3 c=C; float ao=1.; if(MM.z<.5){ vec3 w=abs(normalize(cross(dFdx(L),dFdy(L))));w/=w.x+w.y+w.z; vec4 t=texture(sN,L.zy*.35)*w.x+texture(sN,L.xz*.35)*w.y+texture(sN,L.xy*.35)*w.z; c*=mix(.45,1.35,t.b)*mix(.4,1.,smoothstep(.0,.35,t.a)); n=normalize(n+(t.xyx*2.-1.)*.35); } vec3 r=light(c,n,P,MM.x,.04,ao,shadow(P,n)); r+=C*MM.y; o=vec4(fog(r,P),1.);}`;
const SK_V = HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 aB;uniform vec4 uB[84];uniform float uSh,uLen;out vec3 P,N,R,RN;out vec4 C;
vec3 xf(int b,vec4 p){return vec3(dot(uB[b*3],p),dot(uB[b*3+1],p),dot(uB[b*3+2],p));}
void main(){ int a=int(aB.x),b=int(aB.y);float w=aB.z; vec3 n=normalize(xf(a,vec4(aN,0.))*w+xf(b,vec4(aN,0.))*(1.-w)); vec3 p=xf(a,vec4(aP,1.))*w+xf(b,vec4(aP,1.))*(1.-w); p+=n*uSh*uLen*aC.a; if(uSh>0.)p.y-=uSh*uSh*uLen*aC.a*.55; P=p;N=n;R=aP;RN=aN;C=aC;gl_Position=uVP*vec4(p,1.);}`;
const SK_F = HEAD + LIT + `in vec3 P,N,R,RN;in vec4 C;uniform float uSh,uGold;uniform vec4 uGhost;uniform vec3 uTint;out vec4 o;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){ vec3 n=normalize(N); vec3 V=normalize(uCam-P); float rim=pow(1.-max(dot(n,V),0.),2.5);
 if(uGhost.a>0.){ o=vec4(uGhost.rgb*(rim*.9+.12)*uGhost.a,0.); return; }
 vec3 c=C.rgb; float fur=C.a,ro=.75; float bl=0.;
 if(fur>.01){ bl=smoothstep(.215,.205,abs(R.z+.06))*smoothstep(.74,.76,R.y); c*=uTint; vec4 t=texture(sN,R.zy*1.6+R.x); c*=.72+.5*t.b; if(bl>.5&&uSh>.0)discard;
  if(uSh>0.){ vec3 q=R*vec3(125.,95.,95.); vec3 cell=floor(q),f=fract(q)-.5; float r=h3(cell); float th=uSh*1.15-(r-.5)*.5; if(r<.12||length(f)*1.25+uSh*.5>1.02-r*.12||th>1.)discard; }
  c*=mix(.42,1.12,uSh>0.?uSh*.75+.3:.35);
  if(bl>.5){ float e=smoothstep(.165,.175,abs(R.z+.06)); float zig=step(.5,fract(R.y*9.+abs(fract(R.z*12.)-.5))); c=mix(vec3(.62,.035,.03),vec3(.95,.62,.10),max(e,zig*.0)); c=mix(c,vec3(.92,.86,.72),step(.42,fract(R.y*7.))*step(fract(R.y*7.),.56)*(1.-e)); c*=.8+.4*t.b; } }
 float sh=shadow(P,n); vec3 r=light(c,n,P,ro,.035,1.,sh); r+=c*uSunC*.10*rim*(.4+fur); r+=mix(uAU,uSunC,.4)*rim*.10;
 if(uGold>0.) r=mix(r,vec3(1.9,1.05,.18)*(.35+dot(r,vec3(.4)))+vec3(2.6,1.5,.3)*rim,uGold*(fur>.01&&bl<.5?.85:.25));
 o=vec4(fog(r,P),1.);}`;
const SKY_V = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,1.,1.);}`;
const SKY_F = HEAD + `uniform mat4 uIV;uniform vec2 uRes;uniform float uCl;out vec4 o;
void main(){ vec4 q=uIV*vec4(gl_FragCoord.xy/uRes*2.-1.,1.,1.); vec3 d=normalize(q.xyz/q.w-uCam); float y=d.y; vec3 c=mix(uFogC,uTop,pow(clamp(y*1.25+.03,0.,1.),.55)); float s=max(dot(d,uSunD),0.); c+=uSunC*(pow(s,900.)*14.+pow(s,60.)*.22+pow(s,8.)*.10);
 if(y>.015){ vec2 p=d.xz/(y+.13); vec2 w=vec2(uT*.004,uT*.0015); float a=texture(sN,p*.055+w).b*.62+texture(sN,p*.16-w*1.4).b*.28+texture(sN,p*.5+w).b*.13; float a2=texture(sN,(p+uSunD.xz*.5)*.055+w).b*.62+texture(sN,(p+uSunD.xz*.4)*.16-w*1.4).b*.28+.065; float t=1.02-uCl*.52; float k=smoothstep(t-.14,t+.16,a+.12)*smoothstep(.015,.16,y); vec3 cc=mix(uAU*.85,uSunC*.27+uAU*.65,clamp(.55+(a-a2)*3.6,0.,1.)); cc+=uSunC*pow(s,10.)*.25; c=mix(c,cc,k*.9); }
 c+=uFlash*vec3(.5,.55,.8)*(.4+y); o=vec4(c,1.);}`;
const CL_V = HEAD + `uniform float uY;out vec3 P;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;P=vec3(p.x*7500.,uY,p.y*7500.-1200.);gl_Position=uVP*vec4(P,1.);}`;
const CL_F = HEAD + `in vec3 P;uniform float uLay;out vec4 o;void main(){ vec2 p=P.xz; vec2 w=vec2(uT*2.2,uT*.9); float a=texture(sN,(p+w)*.00052).b*.55+texture(sN,(p-w*.6)*.0019).b*.36+texture(sN,(p+w*2.)*.0083).b*.09; float b=texture(sN,(p+w+uSunD.xz*70.)*.00052).b*.55+texture(sN,(p-w*.6+uSunD.xz*50.)*.0019).b*.36+.045; float k=smoothstep(.24+uLay*.095,.42+uLay*.095,a); float ds=length(P-uCam); k*=smoothstep(20.,160.,ds)*(1.-smoothstep(5200.,7300.,length(P.xz-uCam.xz))); vec3 sw=mix(uSunC,vec3(dot(uSunC,vec3(.4))),.45); vec3 c=mix(uAU*.8,sw*.36+uAU*.55,clamp(.42+(a-b)*7.+uLay*.13,0.,1.)); vec3 d=normalize(P-uCam); c+=uSunC*.10*pow(max(dot(d,uSunD),0.),5.); float f=1.-exp(-ds*uFogD*.35); c=mix(c,uFogC,f*.6)+uFlash*.35; o=vec4(c*k,k)*.95;}`;
const PT_V = HEAD + `layout(location=0)in vec4 aA;layout(location=1)in vec4 aC;layout(location=2)in vec4 aX;uniform vec3 uR,uU;out vec2 q;out vec4 C;out float ty,sd;out vec3 P;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float s=sin(aX.y),k=cos(aX.y);q=c;vec2 r=vec2(c.x*k-c.y*s,c.x*s+c.y*k)*aA.w*vec2(aX.z,1.);P=aA.xyz+uR*r.x+uU*r.y;C=aC;ty=aX.x;sd=aX.w;gl_Position=uVP*vec4(P,1.);}`;
const PT_F = HEAD + `in vec2 q;in vec4 C;in float ty,sd;in vec3 P;out vec4 o;void main(){float r=dot(q,q);if(r>1.)discard;float n=texture(sN,q*.22+sd).b;if(ty<.5){float a=C.a*smoothstep(1.,.1,r+(n-.5)*1.1);vec3 c=C.rgb*(uAU*.75+uSunC*.22*(.7+q.y*.4));o=vec4(c*a,a);}else if(ty<1.5){float a=C.a*pow(1.-r,2.);o=vec4(C.rgb*a,0.);}else{float a=C.a*smoothstep(1.,.75,r);vec3 c=C.rgb*(uAU*.7+uSunC*.3);o=vec4(c*a,a);}}`;
const WX_V = HEAD + `uniform vec4 uW;uniform vec3 uWV;uniform float uPx;out float a;void main(){float i=float(gl_VertexID);vec3 h=fract(vec3(i*.7548777,i*.5698403,i*.3819660)+vec3(0.,i*.013,0.));vec3 b=vec3(34.,26.,34.);vec3 p=h*b+uWV*uT*(.7+.6*h.y);p.x+=sin(uT*1.3+i)*.6;p=uCam+mod(p-uCam,b)-b*.5;gl_Position=uVP*vec4(p,1.);float d=length(p-uCam);gl_PointSize=clamp(uW.w*uPx/d,1.,16.);a=smoothstep(17.,8.,d)*smoothstep(.6,2.,d);}`;
const WX_F = HEAD + `uniform vec4 uW;in float a;uniform float uWA;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float k=a*uWA*smoothstep(1.,.2,dot(q,q));o=vec4(uW.rgb*k,k*.6);}`;
const FX_V = HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;uniform mat4 uM;out vec2 q;out vec3 P;void main(){q=aU;P=(uM*vec4(aP,1.)).xyz;gl_Position=uVP*vec4(P,1.);}`;
const FX_F = HEAD + `in vec2 q;in vec3 P;uniform vec4 uC;uniform float uK,uA;out vec4 o;void main(){ if(uK<.5){float r=length(q);float g=smoothstep(uA-.22,uA,r)*smoothstep(uA+.05,uA,r);o=vec4(uC.rgb*g*uC.a,0.);}
 else if(uK<1.5){float r=length(q);float e=smoothstep(.06,0.,abs(r-.94))+smoothstep(.05,0.,abs(r-uA*.94));float f=step(r,1.)*(.10+.25*step(r,uA));float c=smoothstep(.05,0.,abs(abs(q.x)-abs(q.y)))*step(r,.5)*.0;o=vec4(uC.rgb*(e+f+c)*uC.a,0.);}
 else if(uK<2.5){float e=smoothstep(1.,.8,abs(q.x))*smoothstep(1.,.3,abs(q.y));float s=step(.5,fract(q.y*3.+abs(q.x)*.6+uT*2.2));o=vec4(uC.rgb*e*(.18+.5*s)*uC.a,0.);}
 else { float n=texture(sN,vec2(q.x*.35,q.y*.018+uT*.19)).b*.6+texture(sN,vec2(q.x*1.1+.3,q.y*.05+uT*.42)).b*.5; float e=smoothstep(0.,.25,q.x)*smoothstep(1.,.75,q.x); float k=smoothstep(.30,.72,n)*e*.92+e*.12; vec3 c=uAU*.9+uSunC*.22; vec3 d=P-uCam;float f=1.-exp(-length(d)*uFogD);k*=1.-f*.7; o=vec4(mix(c,uFogC,f)*k,k);} }`;
const DEP_F = `#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1.);}`;
const FS_F = s => `#version 300 es
precision highp float;uniform sampler2D a,b,c;uniform vec2 uRes,uE2;uniform vec4 uP,uE;out vec4 o;` + s;
const BR_F = FS_F(`void main(){vec2 t=gl_FragCoord.xy/uRes,e=.6/uRes;vec3 s=texture(a,t+e*vec2(1,1)).rgb+texture(a,t+e*vec2(-1,1)).rgb+texture(a,t+e*vec2(1,-1)).rgb+texture(a,t-e).rgb;s=min(s*.25,vec3(6.));float l=max(s.r,max(s.g,s.b));o=vec4(s*smoothstep(uP.x,uP.x+1.1,l),1.);}`);
const BL_F = FS_F(`void main(){vec2 t=gl_FragCoord.xy/uRes,d=uP.xy/uRes;vec3 s=texture(a,t).rgb*.227;s+=(texture(a,t+d*1.38).rgb+texture(a,t-d*1.38).rgb)*.316;s+=(texture(a,t+d*3.23).rgb+texture(a,t-d*3.23).rgb)*.0703;o=vec4(s,1.);}`);
const CO_F = FS_F(`vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec2 t=gl_FragCoord.xy/uRes,q=t-.5;vec3 h=texture(a,t).rgb;float r=dot(q,q);if(uP.x>.01){vec3 s=h;for(int i=1;i<6;i++)s+=texture(a,t-(t-uE2)*uP.x*float(i)*.016*smoothstep(.03,.30,r)).rgb;h=s/6.;}
 h+=texture(b,t).rgb*.55+texture(c,t).rgb*.75; if(uE.x>.5){vec3 g=vec3(0.);vec2 d=(uE.yz-t)/14.,p=t;for(int i=0;i<14;i++){p+=d*.8;g+=texture(c,p).rgb;}h+=g/14.*uE.w;}
 if(uP.x>.01){float an=atan(q.y,q.x*uRes.x/uRes.y);float l=hs(vec2(floor(an*46.),floor(uP.w*14.)));float k=smoothstep(.93,1.,l)*smoothstep(.12,.42,r+l*.06)*uP.x;h+=k*vec3(.9,.95,1.)*.55;}
 h=mix(h,h*vec3(1.35,1.05,.6)+vec3(.05,.03,0.),uP.z*.5); vec3 k=aces(h*.92);k=pow(k,vec3(1./2.2));k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.13);k=(k-.5)*1.05+.5;k*=1.-r*(.55+uP.y*1.2);k=mix(k,vec3(.85,.08,.04),uP.y*smoothstep(.12,.55,r)*.55);k+=(hs(gl_FragCoord.xy+uP.w)-.5)/160.;o=vec4(k,1.);}`);

class Renderer {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!G.__test }); if (!gl) throw new Error('webgl2');
    this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear');
    this.q = 1; this.scale = 1; this.parts = []; this.fx = []; this.flash = 0; this.t = 0;
    const P = (v, f) => this.prog(v, f);
    this.p = { ter: P(TER_V, TER_F), obj: P(OBJ_V, OBJ_F), sk: P(SK_V, SK_F), sky: P(SKY_V, SKY_F), cl: P(CL_V, CL_F), pt: P(PT_V, PT_F), wx: P(WX_V, WX_F), fx: P(FX_V, FX_F), dt: P(TER_V, DEP_F), dob: P(OBJ_V, DEP_F), ds: P(SK_V, DEP_F), br: P(SKY_V, BR_F), bl: P(SKY_V, BL_F), co: P(SKY_V, CO_F) };
    this.vao0 = gl.createVertexArray(); this.noiseTex(); this.shadowInit(2048); this.dyn();
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) + s.slice(0, 200)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u };
  }
  noiseTex() { // 継ぎ目のない岩肌（法線XY・高さ・ひび）
    const gl = this.gl, S = 256, H = new Float32Array(S * S), C = new Float32Array(S * S), r = rng(9), oct = [];
    for (let o = 0; o < 6; o++) { const n = 4 << o; const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = r(); oct.push([n, g]); }
    const oct1 = (x, y) => { const n = 8, g = oct[1][1], fx = x / S * n, fy = y / S * n, xi = fx | 0, yi = fy | 0; let p = fx - xi, q = fy - yi; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); const X = (xi + 1) % n, Y = (yi + 1) % n; return lerp(lerp(g[yi * n + xi], g[yi * n + X], p), lerp(g[Y * n + xi], g[Y * n + X], p), q); }; const F = new Float32Array(S * S), cells = 9, tl = []; for (let i = 0; i < 81; i++) tl.push([(r() - .5) * .75, (r() - .5) * .75, r() * .22]); const pts = []; for (let i = 0; i < cells * cells; i++) pts.push([r(), r()]);
    let mn = 9, mx = -9; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let s = 0, a = .5; for (const [n, g] of oct) { const fx = x / S * n, fy = y / S * n, xi = fx | 0, yi = fy | 0; let p = fx - xi, q = fy - yi; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); const X = (xi + 1) % n, Y = (yi + 1) % n; s += a * lerp(lerp(g[yi * n + xi], g[yi * n + X], p), lerp(g[Y * n + xi], g[Y * n + X], p), q); a *= .54; }
      const cx = x / S * cells + s * .7, cy = y / S * cells + s * .5; let d1 = 9, d2 = 9, fc = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const gx = Math.floor(cx) + i, gy = Math.floor(cy) + j, p = pts[((gy % cells + cells) % cells) * cells + (gx % cells + cells) % cells]; const d = Math.hypot(gx + p[0] - cx, gy + p[1] - cy); if (d < d1) { d2 = d1; d1 = d; const q = ((gy % cells + cells) % cells) * cells + (gx % cells + cells) % cells; fc = (cx - gx - p[0]) * tl[q][0] + (cy - gy - p[1]) * tl[q][1] + tl[q][2]; } else if (d < d2) d2 = d; }
      // 端の継ぎ目を避けるため歪み量は周期ノイズのみ
      const mk = sm(.50, .64, oct1(x, y)); C[y * S + x] = lerp(1, clamp((d2 - d1) * 3.2), mk * .85); H[y * S + x] = s; F[y * S + x] = fc; mn = Math.min(mn, s); mx = Math.max(mx, s); }
    const D = new Uint8Array(S * S * 4), h = (x, y) => { const i = (y & 255) * S + (x & 255); return (H[i] - mn) / (mx - mn) * .85 + F[i] * .55 + Math.min(C[i], .35) * .3; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; D[i * 4] = clamp(.5 - (h(x + 1, y) - h(x - 1, y)) * 3.2) * 255; D[i * 4 + 1] = clamp(.5 - (h(x, y + 1) - h(x, y - 1)) * 3.2) * 255; D[i * 4 + 2] = clamp((H[i] - mn) / (mx - mn) * .88 + F[i] * .22) * 255; D[i * 4 + 3] = C[i] * 255; }
    const t = this.nt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  shadowInit(S) { const gl = this.gl; this.SS = S; if (this.st) { gl.deleteTexture(this.st); gl.deleteFramebuffer(this.sf); } this.st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, a, b); this.sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.st, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
  resize(w, h) {
    const gl = this.gl; w = Math.max(2, w | 0); h = Math.max(2, h | 0); if (this.w === w && this.h === h) return; this.w = this.cv.width = w; this.h = this.cv.height = h; if (this.rt) for (const r of this.rt) { gl.deleteFramebuffer(r.f); r.t && gl.deleteTexture(r.t); r.r && gl.deleteRenderbuffer(r.r); r.d && gl.deleteRenderbuffer(r.d); }
    const IF = this.hdr ? gl.RGBA16F : gl.RGBA8, TY = this.hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const tex = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, IF, w, h, 0, gl.RGBA, TY, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const ms = Math.min(this.q > .5 ? 4 : 2, gl.getInternalformatParameter(gl.RENDERBUFFER, IF, gl.SAMPLES)[0] || 0); const f = gl.createFramebuffer(), r = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, IF, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    const w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2), w8 = Math.max(1, w >> 4), h8 = Math.max(1, h >> 4); this.rt = [{ f, r, d }, tex(w, h), tex(w4, h4), tex(w4, h4), tex(w8, h8), tex(w8, h8)];
  }
  dyn() {
    const gl = this.gl; this.pb = gl.createBuffer(); this.pv = gl.createVertexArray(); gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); this.pd = new Float32Array(12 * 700); gl.bufferData(gl.ARRAY_BUFFER, this.pd.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    const q = new Float32Array([-1, 0, -1, -1, -1, 1, 0, -1, 1, -1, -1, 0, 1, -1, 1, 1, 0, 1, 1, 1]); this.qv = this.fxMesh(q, 4, gl.TRIANGLE_STRIP);
  }
  fxMesh(d, n, mode) { const gl = this.gl, v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); return { v, n, mode }; }

  // ---- 地形メッシュ ----
  *buildTerrain() {
    const range = (a, b, s) => { const r = []; for (let x = a; x < b - 1e-4; x += s) r.push(x); r.push(b); return r; };
    const u0 = range(-78, 78, 1.5), u1 = range(-78, 78, 4), wr = [78]; for (let x = 78, s = 7; x < 470; s *= 1.13) wr.push(x += s); const wl = wr.map(x => -x).reverse();
    const CH = 48, n = Math.ceil((V1 - V0) / CH); this.chunks = [];
    for (let i = 0; i < n; i++) { const a = V0 + i * CH, b = Math.min(V1, a + CH); const o = { a, b, l0: this.patch(u0, range(a, b, 1.5)), l1: this.patch(u1, range(a, b, 4)), wl: this.patch(wl, range(a, b, 6)), wr: this.patch(wr, range(a, b, 6)) }; this.chunks.push(o); yield (i + 1) / n; }
  }
  patch(us, vs) {
    const U = [2 * us[0] - us[1], ...us, 2 * us[us.length - 1] - us[us.length - 2]], V = [2 * vs[0] - vs[1], ...vs, 2 * vs[vs.length - 1] - vs[vs.length - 2]], nu = U.length, nv = V.length, d = new Float32Array(nu * nv), P = new Float32Array(nu * nv * 3), w = [0, 0, 0];
    for (let j = 0; j < nv; j++) { const f = frame(V[j]), y = f.y, z = f.z, s = f.s, c = f.c; for (let i = 0; i < nu; i++) { const k = j * nu + i, h = surf(U[i], V[j]); d[k] = h; toWorld(U[i], V[j], h, w); P[k * 3] = w[0]; P[k * 3 + 1] = w[1]; P[k * 3 + 2] = w[2]; } }
    const cu = us.length, cv = vs.length, ru = cu + 2, rv = cv + 2, B = new ArrayBuffer(ru * rv * 24), F = new Float32Array(B), I8 = new Int8Array(B); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let j = 0; j < rv; j++) for (let i = 0; i < ru; i++) { // 外周はスカート（LODの隙間を隠す）
      const ii = clamp(i, 1, cu), jj = clamp(j, 1, cv), k = jj * nu + ii, sk = i !== ii || j !== jj, o = j * ru + i, f = frame(V[jj]);
      const a = (k + 1) * 3, b = (k - 1) * 3, c = (k + nu) * 3, e = (k - nu) * 3; const n = nrm(cross([P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]], [P[c] - P[e], P[c + 1] - P[e + 1], P[c + 2] - P[e + 2]]));
      const av = (d[k - 1] + d[k + 1] + d[k - nu] + d[k + nu]) / 4, sp = Math.max(1.5, us[1] - us[0]); let ao = clamp(1 - (av - d[k]) * 1.3 / Math.sqrt(sp), .35, 1);
      const s = sk ? 5 : 0; const q = o * 6; F[q] = P[k * 3]; F[q + 1] = P[k * 3 + 1] - f.c * s; F[q + 2] = P[k * 3 + 2] - f.s * s; for (let m = 0; m < 3; m++) { lo[m] = Math.min(lo[m], F[q + m]); hi[m] = Math.max(hi[m], F[q + m]); I8[o * 24 + 12 + m] = n[m] * 127; } I8[o * 24 + 15] = ao * 127; F[q + 4] = V[jj];
      let tr = 0; for (let l = 0; l < 3; l++) tr = Math.max(tr, 1 - sm(2.5, 6.5, Math.abs(U[ii] - lane(l, V[jj])))); let ch = 0; for (const [v0, wd] of CHASM) if (V[jj] > v0 - 2 && V[jj] < v0 + 80 && Math.abs(U[ii]) < 90) ch = Math.max(ch, clamp((surf(U[ii], V[jj], true) - d[k]) / 22)); I8[o * 24 + 20] = tr * 127; I8[o * 24 + 21] = ch * 127;
    }
    const gl = this.gl, va = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, B, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 24, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.BYTE, true, 24, 20);
    const key = ru + 'x' + rv; this.ix = this.ix || {}; if (!this.ix[key]) { const I = new Uint16Array((ru - 1) * (rv - 1) * 6); let q = 0; for (let j = 0; j < rv - 1; j++) for (let i = 0; i < ru - 1; i++) { const a = j * ru + i; I[q++] = a; I[q++] = a + 1; I[q++] = a + ru; I[q++] = a + 1; I[q++] = a + ru + 1; I[q++] = a + ru; } const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); this.ix[key] = { b, n: q }; } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ix[key].b);
    const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]; return { va, n: this.ix[key].n, c, r: len(sub(hi, c)) };
  }
  buildFar() { // 遠景：連峰と谷底
    const gl = this.gl, V = [], I = []; const R = [], A = 260;
    for (let q = 700; q < 7600; q *= 1.062) R.push(q); const H = (x, z) => { const r = Math.hypot(x, z); const k = sm(900, 2600, r); const a = 1 - Math.abs(noise(x / 1500 + 3, z / 1500)), b = 1 - Math.abs(noise(x / 560, z / 560 + 9)), c = 1 - Math.abs(noise(x / 210 + 7, z / 210)); return -190 + k * lerp(1, 1.75, sm(2800, 5200, r)) * (Math.pow(a, 3.2) * 1350 + Math.pow(b, 2) * a * 560 + c * b * a * 190 - 250) + (1 - k) * noise(x / 160, z / 160) * 60; };
    R.forEach((r, j) => { for (let i = 0; i <= A; i++) { const t = i / A * Math.PI * 2, x = Math.cos(t) * r, z = Math.sin(t) * r; const e = r * .02, y = H(x, z), n = nrm([H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)]); V.push(x, y, z, ...n); if (j && i) { const a = j * (A + 1) + i, b = a - A - 1; I.push(a, a - 1, b, b, a - 1, b - 1); } } }); const c0 = V.length / 6; for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) { const x = (i / 12 - 1) * 760, z = (j / 12 - 1) * 760; V.push(x, H(x, z) - 8, z, 0, 1, 0); if (i && j) { const a = c0 + i * 25 + j; I.push(a, a - 1, a - 25, a - 25, a - 1, a - 26); } }
    const v = gl.createVertexArray(), b = gl.createBuffer(), e = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW); this.far = { v, n: I.length };
    this.p.far = this.prog(HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;out vec3 P,N;void main(){P=aP;N=aN;gl_Position=uVP*vec4(aP,1.);}`, HEAD + LIT + `in vec3 P,N;out vec4 o;void main(){vec4 t=texture(sN,P.xz*.0021),t2=texture(sN,P.xz*.011+P.y*.004);vec3 n=normalize(normalize(N)+vec3(t.x-.5,0.,t.y-.5)*1.1+vec3(t2.x-.5,0.,t2.y-.5)*.9);float h=P.y+t.b*380.-190.;vec3 c=mix(vec3(.045,.085,.03),vec3(.13,.17,.06),t2.b);c=mix(c,vec3(.27,.25,.24),smoothstep(.93,.72,n.y+t.b*.2-.1));c=mix(c,vec3(.27,.25,.25),smoothstep(250.,620.,h));float s=smoothstep(560.,980.,h)*smoothstep(.42,.72,n.y+t2.b*.25);c=mix(c,vec3(.86,.9,.97),s);float rv=smoothstep(.03,.0,abs(t.b-.5))*smoothstep(-150.,-190.,P.y);c=mix(c,vec3(.10,.22,.28),rv*.8);o=vec4(fog(light(c,n,P,.9,.02,1.,1.),P),1.);}`);
  }
  // ---- 静的オブジェクト ----
  mesh(tris) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tris), gl.STATIC_DRAW); return { b, n: tris.length / 12 }; }
  inst(mesh, list, dynamic) { const gl = this.gl, va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.b); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); } const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); const d = new Float32Array(Math.max(1, dynamic || 0, list.length) * 16); list.forEach((e, i) => d.set(e, i * 16)); gl.bufferData(gl.ARRAY_BUFFER, d, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(4 + i, 1); } return { va, ib, d, n: mesh.n, c: list.length, max: dynamic, v: null }; }
  static row(m, c, a = 1) { return [m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], c[0], c[1], c[2], a]; }
  buildProps() {
    const tri = [], T = (o, a, b, c, col, m, n) => { const N = n || nrm(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) o.push(...p, ...N, ...col, ...m); };
    const R = rng(3), row = Renderer.row;
    const ico = (sd, col, sq = .28, m = [.88, 0, 0]) => { const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(nrm), f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; let F = f.map(q => q.map(i => v[i])); for (let k = 0; k < 2; k++) F = F.flatMap(([a, b, c]) => { const x = nrm(add(a, b)), y = nrm(add(b, c)), z = nrm(add(c, a)); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); const pl = []; for (let i = 0; i < 9; i++) pl.push([nrm([R() - .5, R() - .5, R() - .5]), .62 + R() * .3]); const D = p => { let r = 1 + noise(p[0] * 1.7 + sd, p[1] * 1.7 + p[2] * 2.1) * sq; for (const [n, d] of pl) { const q = dot(p, n); if (q * r > d) r = d / q; } return p.map(x => x * r); }; const o = []; for (const [a, b, c] of F) T(o, D(a), D(b), D(c), col, m); return o; };
    this.rockM = [1, 5, 9].map(s => this.inst(this.mesh(ico(s, [.42, .38, .34])), [], 26));
    // 針葉樹
    const cone = (o, y0, y1, r, n, col, m, tw = 0) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + tw, b = (i + 1) / n * 6.283 + tw, c = (a + b) / 2, jr = r * (1 + (i % 2) * .16); const p = [Math.cos(a) * jr, y0 - (i % 2) * .12, Math.sin(a) * jr], q = [Math.cos(b) * r, y0, Math.sin(b) * r]; const nn = nrm([Math.cos(c), .55, Math.sin(c)]); T(o, p, [0, y1, 0], q, col, m, nn); } };
    const tree = []; cone(tree, 0, 3, .22, 6, [.18, .11, .07], [.9, 0, 0]); for (let k = 0; k < 7; k++) cone(tree, .9 + k * .82, 2.9 + k * .82 - k * .05, 1.75 * (1 - k / 7.6), 9, mix3([.028, .075, .035], [.07, .15, .05], k / 7), [.9, 0, .5 + k * .2], k);
    const TL = [], RL = [], GL_ = [], IL = [], pos = (u, v, dy = 0) => { const w = [0, 0, 0]; toWorld(u, v, surf(u, v) + dy, w); return w; };
    const rot = (a, s, p) => { const c = Math.cos(a), k = Math.sin(a); return M.basis([c, 0, k], [0, 1, 0], [-k, 0, c], p, s); };
    for (let i = 0; i < 1500; i++) { const v = -150 + R() * 390, u = (R() - .5) * 560, near = Math.min(...[0, 1, 2].map(l => Math.abs(u - lane(l, v)))); if (near < 9 || (Math.abs(u) < 60 && R() < .72) || noise(u / 45, v / 45) < -.12) continue; TL.push([v, row(rot(R() * 6, .75 + R() * 1.15, pos(u, v, -.35)), [.8 + R() * .5, .8 + R() * .5, .8 + R() * .4])]); }
    for (let i = 0; i < 420; i++) { const v = 330 + R() * 700, u = (R() - .5) * 124; const e = surf(u, v), f = frame(v); if (surf(u, v - 2) - e < 1.2 || inChasm(u, v)) continue; TL.push([v, row(rot(R() * 6, .3 + R() * .38, pos(u, v, 0)), [1, 1, .9])]); }
    // 草むら
    const tuft = []; for (let i = 0; i < 9; i++) { const a = R() * 6.28, r = R() * .22, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .32 + R() * .4, lx = Math.cos(a) * h * .45, lz = Math.sin(a) * h * .45, w = .03; const c = mix3([.07, .15, .03], [.26, .35, .08], R()); T(tuft, [x - w * Math.sin(a), 0, z + w * Math.cos(a)], [x + w * Math.sin(a), 0, z - w * Math.cos(a)], [x + lx, h, z + lz], c, [.96, 0, 1], [0, 1, 0]); }
    for (let i = 0; i < 15000; i++) { const v = -45 + R() * 330, u = (R() - .5) * 140; if (noise(u / 9 + 4, v / 9) < -.1) continue; let near = Math.min(...[0, 1, 2].map(l => Math.abs(u - lane(l, v)))); if (near < 3 && R() < .7) continue; GL_.push([v, row(rot(R() * 6, .8 + R() * 1.1, pos(u, v, -.05)), [.85 + R() * .5, .85 + R() * .4, .8], 1)]); }
    const dots = [[.95, .85, .2], [.95, .95, .95], [.85, .25, .4]], flw = []; cone(flw, .3, .42, .09, 5, [1, 1, 1], [.9, .15, 1]); const FL = []; for (let i = 0; i < 1500; i++) { const v = -45 + R() * 270, u = (R() - .5) * 120; if (noise(u / 14 + 40, v / 14) < .12) continue; FL.push([v, row(rot(R() * 6, .9 + R() * .7, pos(u, v, 0)), dots[R() * 3 | 0], 1)]); }
    for (let i = 0; i < 1300; i++) { const v = -120 + R() * 3300, u = (R() - .5) * 128; if (inChasm(u, v)) continue; const near = Math.min(...[0, 1, 2].map(l => Math.abs(u - lane(l, v)))); if (near < 6 && v > 60 || near < 3) continue; const s = .3 + R() * R() * 1.7, can = v > 1030 && v < 1800, ice = v > 1850 && v < 2690; const c = ice ? [1.1, 1.5, 1.8] : can ? [1.45, .85, .52] : v > 2700 ? [.8, .75, .85] : [1, 1, 1]; const a = R() * 6; RL.push([v, row(rot(a, s, pos(u, v, 0)), c, .2)]); }
    // 氷柱（オーバーハングの下に垂れる）
    const ici = []; cone(ici, 0, -1, .09, 6, [.55, .8, .92], [.18, .05, 0]); for (let i = 0; i < 1500; i++) { const v = 1880 + R() * 760, u = (R() - .5) * 128; if (inChasm(u, v)) continue; const near = Math.min(...[0, 1, 2].map(l => Math.abs(u - lane(l, v)))); if (near < 5) continue; if (frame(v).th < 1.68 && surf(u, v + 1.5) - surf(u, v) < .3) continue; IL.push([v, row(rot(0, 1 + R() * 2.6, pos(u, v, .05)), [1, 1, 1], 1)]); }
    // ルート旗
    const flag = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, r = .045; const p = (t, y) => [Math.cos(t) * r, y, Math.sin(t) * r]; T(flag, p(a, 0), p(a, 2.7), p(b, 0), [.75, .72, .66], [.6, 0, 0]); T(flag, p(b, 0), p(a, 2.7), p(b, 2.7), [.75, .72, .66], [.6, 0, 0]); }
    const FG = []; const cloth = []; for (let i = 0; i < 6; i++) { const x0 = i * .22, x1 = x0 + .22, h0 = .42 * (1 - i / 6), h1 = .42 * (1 - (i + 1) / 6); T(cloth, [x0, 2.25 - h0, 0], [x1, 2.25 - h1, 0], [x0, 2.25 + h0, 0], [1, 1, 1], [.97, .12, .4 + i * .35]); T(cloth, [x1, 2.25 - h1, 0], [x1, 2.25 + h1, 0], [x0, 2.25 + h0, 0], [1, 1, 1], [.97, .12, .6 + i * .35]); }
    for (let l = 0; l < 3; l++) for (let v = 22; v < VTOP - 25; v += 46) { if (inChasm(lane(l, v), v)) continue; const u = lane(l, v) + (l === 0 ? -5 : 5), f = frame(v), n = nrm([0, f.c + .25, f.s]); FG.push([v, l, M.basis([1, 0, 0], n, cross([1, 0, 0], n), pos(u, v, -.1), 1.05)]); }
    // 警告板（行き止まり）
    const sign = []; const box = (o, a, b, c, m) => { const p = (i, j, k) => [i ? b[0] : a[0], j ? b[1] : a[1], k ? b[2] : a[2]]; for (const [q, r, s, t] of [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]]) { const A = p(...q), B = p(...r), C = p(...s), D = p(...t); T(o, A, B, C, c, m); T(o, A, C, D, c, m); } };
    box(sign, [-2.6, 0, -.1], [2.6, 2.6, .1], [.95, .62, .05], [.7, .12, 0]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = s * (.35 + i * .55); T(sign, [x, .5, .13], [x + s * .8, 1.3, .13], [x, 2.1, .13], [.05, .05, .05], [.7, 0, 0], [0, 0, 1]); }
    const SG = DEAD.map(([v]) => { const f = frame(v); return [v, row(M.basis([1, 0, 0], [0, f.s, -f.c], [0, f.c, f.s], pos(lane(1, v), v - 9, 1.2)), [1, 1, 1], 1)]; });
    // 山頂の旗
    const top = []; box(top, [-.09, 0, -.09], [.09, 9, .09], [.8, .78, .72], [.5, 0, 0]); for (let i = 0; i < 10; i++) { const x0 = .1 + i * .42, x1 = x0 + .42, c = i % 2 ? [.95, .12, .08] : [.98, .95, .9]; for (const [y0, y1] of [[6.4, 8.8]]) { T(top, [x0, y0, 0], [x1, y0, 0], [x0, y1, 0], c, [.97, .08, .5 + i * .7]); T(top, [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], c, [.97, .08, .8 + i * .7]); } }
    // 崩れる足場
    const slab = ico(20, [.62, .40, .26], .12); this.slabM = this.inst(this.mesh(slab), [], 8);
    const pk = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28, h = .7 + (i % 3) * .22, w = .06; T(pk, [-w * Math.sin(a), 0, w * Math.cos(a)], [w * Math.sin(a), 0, -w * Math.cos(a)], [Math.cos(a) * .42, h, Math.sin(a) * .42], [1, .72, .12], [.96, 1.1, .6], [0, 1, 0]); }
    this.pickM = this.inst(this.mesh(pk), [], 40);
    const S = (mesh, L, sh, far) => { L.sort((a, b) => a[0] - b[0]); const o = this.inst(this.mesh(mesh), L.map(e => e[1])); o.v = L.map(e => e[0]); o.sh = sh; o.far = far; return o; };
    this.props = [S(tree, TL, 1, 1600), S(tuft, GL_, 0, 95), S(flw, FL, 0, 80), S(ico(33, [.40, .37, .33]), RL, 1, 520), S(ici, IL, 0, 260), S(sign, SG, 1, 400), S(top, [[VTOP + 26, row(M.basis([1, 0, 0], [0, 1, 0], [0, 0, 1], pos(4.6, VTOP + 17, -.2)), [1, 1, 1], 1)]], 1, 4000)];
    this.props.push(S(flag, FG.map(([v, l, m]) => [v, row(m, [1, 1, 1], 1)]), 1, 420), S(cloth, FG.map(([v, l, m]) => [v, row(m, LANES[l].col, 1)]), 0, 620));
    // 滝
    this.falls = [[-76, 380, 940, 7], [79, 1130, 1700, 9]].map(([u, a, b, w]) => { const d = []; let n = 0; for (let v = a; v <= b; v += 5) for (const s of [0, 1]) { const uu = u + (s - .5) * w, p = [0, 0, 0]; toWorld(uu, v, surf(u, v) + 2.2, p); d.push(...p, s, v); n++; } const m = this.fxMesh(new Float32Array(d), n, this.gl.TRIANGLE_STRIP); m.a = a; m.b = b; m.u = u; return m; });
  }
  setInst(o, list) { const gl = this.gl; const n = Math.min(list.length, o.max); for (let i = 0; i < n; i++) o.d.set(list[i], i * 16); o.c = n; if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, o.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.d.subarray(0, n * 16)); } }
  drawInst(o, vmin, vmax) { // 並び順がvなので、近くの範囲だけ描く
    const gl = this.gl; if (!o.c) return; let a = 0, b = o.c; if (o.v) { const L = x => { let l = 0, h = o.v.length; while (l < h) { const m = l + h >> 1; o.v[m] < x ? l = m + 1 : h = m; } return l; }; a = L(vmin); b = L(vmax); if (b <= a) return; } gl.bindVertexArray(o.va); gl.bindBuffer(gl.ARRAY_BUFFER, o.ib); if (o.a0 !== a) { for (let i = 0; i < 4; i++) gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 64, a * 64 + i * 16); o.a0 = a; } gl.drawArraysInstanced(gl.TRIANGLES, 0, o.n, b - a);
  }
  skinMesh(v, idx) { const gl = this.gl, va = gl.createVertexArray(), b = gl.createBuffer(), e = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); let o = 0;[3, 3, 4, 4].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, o); o += n * 4; }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW); return { va, n: idx.length }; }
  // ---- パーティクル ----
  part(p, v, size, col, life, ty = 0, o = {}) { if (this.parts.length > 680) this.parts.shift(); this.parts.push({ p: [...p], v, s: size, c: col, l: life, L: life, ty, g: o.g ?? 0, gr: o.gr ?? 1, dr: o.dr ?? 1, r: Math.random() * 6, w: o.w ?? 1, sd: Math.random() }); }
  step(dt) { for (const q of this.parts) { q.l -= dt; q.v[1] -= q.g * dt; const d = 1 - Math.min(.9, q.dr * dt); for (let i = 0; i < 3; i++) { q.v[i] *= d; q.p[i] += q.v[i] * dt; } q.s *= 1 + (q.gr - 1) * dt; q.r += dt * .7; } this.parts = this.parts.filter(q => q.l > 0); this.flash *= Math.exp(-dt * 7); for (const f of this.fx) f.t += dt; this.fx = this.fx.filter(f => f.t < f.L); }

  uni(p, e, vp, cam) { const gl = this.gl, u = p.u; gl.useProgram(p.p); const s3 = (n, a) => u[n] && gl.uniform3fv(u[n], a), s1 = (n, a) => u[n] && gl.uniform1f(u[n], a), sm4 = (n, a) => u[n] && gl.uniformMatrix4fv(u[n], false, a); sm4('uVP', vp); sm4('uSM', this.sm); s3('uCam', cam); s3('uSunD', SUN); s3('uSunC', e.sun); s3('uAU', e.au); s3('uAG', e.ag); s3('uFogC', e.hor); s3('uTop', e.top); s1('uFogD', e.fog); s1('uT', this.t); s1('uFlash', this.flash); s1('uQ', this.q); u.sN && gl.uniform1i(u.sN, 0); u.sSh && gl.uniform1i(u.sSh, 1); return u; }
  /* view: {eye,target,up,fov,v, goat:[pos], bones, ghosts:[{b,c}], gold, tint, blur, danger, wind, ...} */
  render(view, S) {
    const gl = this.gl, e = env(view.v), t = this.t; if (view.fogMul) e.fog *= view.fogMul;
    { const k = Math.exp(-Math.pow((view.eye[1] - CLOUDY) / 34, 2)); e.fog += k * .016; e.hor = mix3(e.hor, [.86, .86, .9], k * .5); }
    const V = M.look(view.eye, view.target, view.up || [0, 1, 0]), PM = M.persp(view.fov, this.w / this.h, .3, 9500), VP = M.mul(PM, V), IV = M.inv(VP); this.VP = VP;
    // 視錐台
    const pl = []; for (const [i, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const p = [0, 1, 2, 3].map(k => VP[k * 4 + 3] + s * VP[k * 4 + i]); const l = Math.hypot(p[0], p[1], p[2]); pl.push(p.map(x => x / l)); } const vis = (c, r) => pl.every(p => p[0] * c[0] + p[1] * c[1] + p[2] * c[2] + p[3] > -r);
    // シャドウ
    const SR = 46, ce = add(view.focus, [0, 8, 0]), tx = SR * 2 / this.SS, LV0 = M.look(SUN, [0, 0, 0], [0, 1, 0]), q = M.pt(LV0, ce); q[0] = Math.round(q[0] / tx) * tx; q[1] = Math.round(q[1] / tx) * tx; const LV = new Float32Array(LV0); LV[12] -= q[0]; LV[13] -= q[1]; LV[14] -= q[2]; const LP = M.mul(M.ortho(SR, -160, 160), LV); this.sm = LP;
    gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.nt);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, this.SS, this.SS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.0, 1);
    this.uni(this.p.dt, e, LP, view.eye); for (const c of this.chunks) if (c.b > view.v - 60 && c.a < view.v + 75) { gl.bindVertexArray(c.l0.va); gl.drawElements(gl.TRIANGLES, c.l0.n, gl.UNSIGNED_SHORT, 0); }
    this.uni(this.p.dob, e, LP, view.eye); for (const o of this.props) if (o.sh) this.drawInst(o, view.v - 60, view.v + 75); for (const o of this.rockM) this.drawInst(o); this.drawInst(this.slabM);
    if (view.bones) { const u = this.uni(this.p.ds, e, LP, view.eye); gl.uniform4fv(u.uB, view.bones); gl.uniform1f(u.uSh, 0); gl.bindVertexArray(this.goat.va); gl.drawElements(gl.TRIANGLES, this.goat.n, gl.UNSIGNED_INT, 0); for (const g of view.rivals || []) if (g.d < 45) { gl.uniform4fv(u.uB, g.b); gl.drawElements(gl.TRIANGLES, this.goat.n, gl.UNSIGNED_INT, 0); } }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 本描画
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rt[0].f); gl.viewport(0, 0, this.w, this.h); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.activeTexture(gl.TEXTURE0);
    if (view.bones) { const u = this.uni(this.p.sk, e, VP, view.eye); gl.uniform4fv(u.uB, view.bones); gl.uniform1f(u.uGold, view.gold || 0); gl.uniform3fv(u.uTint, view.tint); gl.uniform4f(u.uGhost, 0, 0, 0, 0); gl.uniform1f(u.uLen, view.furLen || .06); gl.enable(gl.CULL_FACE); gl.frontFace(this.goatCW ? gl.CW : gl.CCW); gl.bindVertexArray(this.goat.va); const n = this.q > .5 ? 12 : 7; for (let i = 0; i <= n; i++) { gl.uniform1f(u.uSh, i / n); gl.drawElements(gl.TRIANGLES, i ? this.goatFur : this.goat.n, gl.UNSIGNED_INT, 0); }
      for (const g of view.rivals || []) if (vis(g.p, 4)) { const m = g.d < 26 ? (this.q > .5 ? 7 : 4) : g.d < 60 ? (this.q > .5 ? 3 : 1) : 0; gl.uniform4fv(u.uB, g.b); gl.uniform1f(u.uGold, g.gold); gl.uniform3fv(u.uTint, g.tint); for (let i = 0; i <= m; i++) { gl.uniform1f(u.uSh, m ? i / m : 0); gl.drawElements(gl.TRIANGLES, i ? this.goatFur : this.goat.n, gl.UNSIGNED_INT, 0); } }
      gl.disable(gl.CULL_FACE); }
    gl.uniform3fv(this.uni(this.p.ter, e, VP, view.eye).uFoc, view.focus); const near = []; const D = this.q > .5 ? 118 : 72, draw = c => { gl.bindVertexArray(c.va); gl.drawElements(gl.TRIANGLES, c.n, gl.UNSIGNED_SHORT, 0); };
    const ord = this.chunks.map(c => [Math.max(0, len(sub(c.l1.c, view.eye)) - 40), c]).sort((a, b) => a[0] - b[0]); for (const [d, c] of ord) { if (vis(c.l1.c, c.l1.r)) draw(d < D ? c.l0 : c.l1); if (vis(c.wl.c, c.wl.r)) draw(c.wl); if (vis(c.wr.c, c.wr.r)) draw(c.wr); }
    this.uni(this.p.obj, e, VP, view.eye); for (const o of this.props) this.drawInst(o, view.v - Math.min(o.far, 420), view.v + o.far * (this.q > .5 ? 1 : .6)); for (const o of this.rockM) this.drawInst(o); this.drawInst(this.slabM); this.drawInst(this.pickM);
    if (e.fog < .02) { this.uni(this.p.far, e, VP, view.eye); gl.bindVertexArray(this.far.v); gl.drawElements(gl.TRIANGLES, this.far.n, gl.UNSIGNED_INT, 0); }
    gl.depthFunc(gl.LEQUAL); { const u = this.uni(this.p.sky, e, VP, view.eye); gl.uniformMatrix4fv(u.uIV, false, IV); gl.uniform2f(u.uRes, this.w, this.h); gl.uniform1f(u.uCl, e.cloud); gl.bindVertexArray(this.vao0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    // 透明
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    { const u = this.uni(this.p.fx, e, VP, view.eye); const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform1f(u.uK, 3); for (const f of this.falls) if (Math.abs((f.a + f.b) / 2 - view.v) < 900) { gl.bindVertexArray(f.v); gl.drawArrays(f.mode, 0, f.n); } }
    { const u = this.uni(this.p.cl, e, VP, view.eye); gl.bindVertexArray(this.vao0); const n = this.q > .5 ? 5 : 3, ab = view.eye[1] > CLOUDY; for (let i = 0; i < n; i++) { const k = ab ? i : n - 1 - i; gl.uniform1f(u.uY, CLOUDY - 30 + k * (75 / n)); gl.uniform1f(u.uLay, k * 5 / n); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
    if (this.fx.length || view.decals?.length) { const u = this.uni(this.p.fx, e, VP, view.eye); gl.bindVertexArray(this.qv.v); gl.disable(gl.DEPTH_TEST); for (const f of [...this.fx, ...(view.decals || [])]) { gl.uniformMatrix4fv(u.uM, false, f.m(f)); gl.uniform4fv(u.uC, f.col(f)); gl.uniform1f(u.uK, f.k); gl.uniform1f(u.uA, f.a(f)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.enable(gl.DEPTH_TEST); }
    if (view.ghosts?.length) { const u = this.uni(this.p.sk, e, VP, view.eye); gl.uniform1f(u.uSh, 0); gl.bindVertexArray(this.goat.va); for (const g of view.ghosts) { gl.uniform4fv(u.uB, g.b); gl.uniform4fv(u.uGhost, g.c); gl.drawElements(gl.TRIANGLES, this.goat.n, gl.UNSIGNED_INT, 0); } }
    if (this.parts.length) { const u = this.uni(this.p.pt, e, VP, view.eye); gl.uniform3f(u.uR, V[0], V[4], V[8]); gl.uniform3f(u.uU, V[1], V[5], V[9]); let i = 0; for (const p of this.parts) { const k = p.l / p.L; this.pd.set([p.p[0], p.p[1], p.p[2], p.s, p.c[0], p.c[1], p.c[2], p.c[3] * Math.min(1, k * 1.6) * Math.min(1, (1 - k) * 12 + .2), p.ty, p.r, p.w, p.sd], i * 12); i++; } gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pd.subarray(0, i * 12)); gl.bindVertexArray(this.pv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, i); }
    { const w = view.weather; if (w && w.a > .02) { const u = this.uni(this.p.wx, e, VP, view.eye); gl.uniform4fv(u.uW, w.c); gl.uniform3fv(u.uWV, w.v); gl.uniform1f(u.uWA, w.a); gl.uniform1f(u.uPx, this.h); gl.bindVertexArray(this.vao0); gl.drawArrays(gl.POINTS, 0, (w.n * (this.q > .5 ? 1 : .5)) | 0); } }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vao0);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.rt[0].f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.rt[1].f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const pass = (p, src, dst, f) => { gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); const w = dst ? dst.w : this.w, h = dst ? dst.h : this.h; gl.viewport(0, 0, w, h); src.forEach((s, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s.t); p.u['abc'[i]] && gl.uniform1i(p.u['abc'[i]], i); }); gl.uniform2f(p.u.uRes, w, h); f && f(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const [, R1, A1, B1, A2, B2] = this.rt; pass(this.p.br, [R1], A1, u => gl.uniform4f(u.uP, this.hdr ? 1.05 : .82, 0, 0, 0)); pass(this.p.bl, [A1], B1, u => gl.uniform4f(u.uP, 1, 0, 0, 0)); pass(this.p.bl, [B1], A1, u => gl.uniform4f(u.uP, 0, 1, 0, 0)); pass(this.p.bl, [A1], B2, u => gl.uniform4f(u.uP, 1.2, 0, 0, 0)); pass(this.p.bl, [B2], A2, u => gl.uniform4f(u.uP, 0, 1.2, 0, 0)); pass(this.p.bl, [A2], B2, u => gl.uniform4f(u.uP, 2.4, 0, 0, 0)); pass(this.p.bl, [B2], A2, u => gl.uniform4f(u.uP, 0, 2.4, 0, 0));
    const sp = add(view.eye, SUN, 1000), wq = VP[3] * sp[0] + VP[7] * sp[1] + VP[11] * sp[2] + VP[15], sx = (VP[0] * sp[0] + VP[4] * sp[1] + VP[8] * sp[2] + VP[12]) / wq * .5 + .5, sy = (VP[1] * sp[0] + VP[5] * sp[1] + VP[9] * sp[2] + VP[13]) / wq * .5 + .5;
    pass(this.p.co, [R1, A1, A2], null, u => { gl.uniform4f(u.uP, view.blur || 0, view.danger || 0, view.gold || 0, t % 100); { const g = view.focus, w = VP[3] * g[0] + VP[7] * g[1] + VP[11] * g[2] + VP[15]; gl.uniform2f(u.uE2, (VP[0] * g[0] + VP[4] * g[1] + VP[8] * g[2] + VP[12]) / w * .5 + .5, (VP[1] * g[0] + VP[5] * g[1] + VP[9] * g[2] + VP[13]) / w * .5 + .5); } gl.uniform4f(u.uE, wq > 0 && sx > -.6 && sx < 1.6 && sy < 1.7 ? 1 : 0, sx, sy, .9); });
    gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST);
  }
}
G.Renderer = Renderer; G.CLOUDY = CLOUDY;
})(globalThis);
