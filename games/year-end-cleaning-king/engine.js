/* YEAR END CLEANING KING — 描画エンジン（WebGL2・全オブジェクトをインスタンシング描画） */
'use strict';
const {PI, sin, cos, abs, min, max, floor, sqrt, hypot, atan2, random, pow, exp} = Math;
const TAU = PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? random() * a : a + random() * (b - a), pick = a => a[floor(random() * a.length)];
const ease = t => t * t * (3 - 2 * t), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
const angd = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d };
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(c => pow(c, 2.2));
const qE = (x, y, z) => { // YXZ順のオイラー角→クォータニオン
  const a = sin(x / 2), A = cos(x / 2), b = sin(y / 2), B = cos(y / 2), c = sin(z / 2), C = cos(z / 2);
  return [a * B * C + A * b * c, A * b * C - a * B * c, A * B * c - a * b * C, A * B * C + a * b * c] };
const qM = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qR = (q, x, y, z) => { const [a, b, c, w] = q, u = b * z - c * y + w * x, v = c * x - a * z + w * y, k = a * y - b * x + w * z; return [x + 2 * (b * k - c * v), y + 2 * (c * u - a * k), z + 2 * (a * v - b * u)] };
const Q0 = [0, 0, 0, 1];
// Y軸(0,1,0)を方向dへ向ける回転
const qUp = (x, y, z) => { const l = hypot(x, y, z) || 1; x /= l; y /= l; z /= l; if (y < -.9999) return [1, 0, 0, 0]; const w = 1 + y, n = hypot(z, x, w); return [z / n, 0, -x / n, w / n] };

const Gfx = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl2', {antialias: false, alpha: false, powerPreference: 'high-performance'});
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name) } return {p, u} };
  const NOISE = `float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.3+ns(p*4.3+7.)*.2;}`;
  const VS = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;layout(location=6)in vec4 i3;
  uniform mat4 VP;uniform float ol,t;uniform int flap;
  out vec3 w,N,L0;out vec4 col;flat out int m;
  vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
  void main(){vec3 s=i2.xyz,l,k=n;float r=i2.w;m=int(i0.w+.5);
   if(dot(c,c)>.5){r=min(r,min(s.x,min(s.y,s.z))*.499);l=c*(s*.5-r)+n*r;}
   else{l=p*s;k=n/max(s,vec3(1e-4));}
   if(flap==1){float a=i0.x*3.+i0.z*5.;l.y+=(sin(p.x*7.+t*9.*r+a)+cos(p.z*6.-t*7.*r+a))*.11*(s.x+.05)*(.5+r);}
   if(flap==2){float d=.5-p.y;l.z+=sin(p.x*38.)*.045+r*d*d*.9+r*sin(t*7.+p.x*9.+p.y*5.)*.12*d;l.x+=sin(t*5.+p.y*4.)*r*.05*d;}
   l+=normalize(k)*ol;L0=l;N=rot(i1,normalize(k));w=rot(i1,l)+i0.xyz;col=i3;gl_Position=VP*vec4(w,1);}`;
  const FS = NOISE + `in vec3 w,N,L0;in vec4 col;flat in int m;out vec4 o;
  uniform sampler2D G;uniform sampler2DShadow S;uniform mat4 SM;uniform vec3 eye,sun,sunC,sky,gnd,plp,plc;uniform float t,shine,wave,night,ol,fz;uniform vec3 wc;uniform int facet;
  void main(){
   if(ol>0.){o=vec4(1.,.07+.12*sin(t*22.),.05,1);return;}
   vec3 n=normalize(N),V=normalize(eye-w);if(facet>0)n=normalize(cross(dFdx(w),dFdy(w)));if(dot(n,V)<0.)n=-n;
   vec4 gm=texture(G,(w.xz+vec2(9.5,7.5))/vec2(19.,15.));float g=gm.r,ao=1.,ro=.55,sp=.25,em=col.w;vec3 b=col.rgb;
   bool fl=m>=10&&m<=14;
   if(m==1){vec3 q=abs(n);vec2 u=q.y>.6?L0.xz:(q.x>.6?L0.zy:L0.xy);float gr=ns(vec2(u.x*3.,u.y*46.))*.6+ns(vec2(u.x*9.,u.y*130.))*.4;b*=.74+.42*gr;ro=.42;sp=.35;}
   else if(m==2){ro=.2;sp=1.;b*=.8+.35*n.y;}
   else if(m==3){b*=.82+.3*ns((L0.xy+L0.z)*160.);ro=.95;sp=.03;}
   else if(m==4){ro=.08;sp=1.3;b=mix(b,vec3(.75,.88,.95),pow(1.-abs(dot(n,V)),2.)*.8);}
   else if(m==5){n=normalize(n+.7*(vec3(ns(L0.xy*42.+L0.z*31.),ns(L0.yz*42.+L0.x*31.),ns(L0.zx*42.+L0.y*31.))-.5));b*=.82+.4*ns(L0.xy*95.+L0.z*77.);b+=.16*pow(1.-abs(dot(n,V)),1.5);ro=1.;sp=0.;}
   else if(m==6){float s=step(.5,fract(L0.y*7.));b=mix(b,vec3(.9),s*.8);}
   else if(m==10){float r=floor(w.z/.15);float x=w.x+h1(r)*3.;float id=floor(x/1.5),tn=h2(vec2(r,id));float gr=ns(vec2(w.x*2.5+tn*40.,w.z*52.))*.65+ns(vec2(w.x*9.,w.z*150.))*.35;
     b*=.72+.3*tn+.3*gr;float gz=abs(fract(w.z/.15)-.5),gx=abs(fract(x/1.5)-.5);b*=1.-.5*smoothstep(.47,.5,gz)-.4*smoothstep(.497,.5,gx);ro=.25;sp=.6;}
   else if(m==11||m==13||m==14){float z=m==11?.5:m==13?.16:.62;vec2 q=w.xz/z,f=abs(fract(q)-.5);float ed=smoothstep(.5-.012/z,.5,max(f.x,f.y));vec2 id=floor(q);
     if(m==11)b*=mod(id.x+id.y,2.)<.5?1.:.78;if(m==13)b=mix(b,vec3(.22,.5,.62),step(.78,h2(id))*.6);if(m==14)b*=.75+.5*fb(w.xz*7.);b*=.94+.12*h2(id+3.);b=mix(b,b*.45,ed);ro=.16;sp=.7;}
   else if(m==15||m==16){if(n.y>.8){b=vec3(.24,.13,.07);ro=.5;}
     else if(m==16&&w.y<1.9){vec2 q=vec2(abs(n.x)>.5?w.z:w.x,w.y)/.2,f=abs(fract(q)-.5);b=mix(vec3(.66,.8,.84),vec3(.9),step(.4,h2(floor(q))));b*=1.-.4*smoothstep(.45,.5,max(f.x,f.y));ro=.2;sp=.6;}
     else{b*=.95+.07*ns(vec2(w.x+w.z,w.y)*vec2(60.,3.));if(w.y<.09)b=vec3(.42,.26,.15);ao*=.62+.38*smoothstep(0.,.45,w.y);sp=.05;ro=.9;}}
   if(fl){float d=fb(w.xz*3.2);float a=smoothstep(.1,.85,g*(.55+.9*d));vec3 dc=mix(vec3(.17,.125,.075),vec3(.30,.26,.20),ns(w.xz*9.));dc*=.8+.4*ns(w.xz*60.);
     b=mix(b,dc,a*.86);ro=mix(ro,.95,a);sp*=1.-a;ao*=gm.g;}
   else{float L=dot(b,vec3(.3,.5,.2));b=mix(b,mix(vec3(L),vec3(.2,.16,.11),.45),clamp(g,0.,1.)*.3*step(.05,1.-em));}
   vec4 q=SM*vec4(w+n*.03,1);q.xyz=q.xyz*.5+.5;float s=0.;for(int i=0;i<4;i++)s+=texture(S,vec3(q.xy+(vec2(i&1,i>>1)-.5)*.0011,q.z-.0012));s*=.25;
   if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)s=1.;
   float nl=max(dot(n,sun),0.)*s;vec3 H=normalize(sun+V);float e=2./(ro*ro*ro*ro+.0008);float bl=pow(max(dot(n,H),0.),min(e,600.))*min(e,260.)*.02*sp*s;
   vec3 amb=mix(gnd,sky,n.y*.5+.5)*ao;vec3 c=b*(amb+sunC*nl)+sunC*bl*step(.001,nl);
   vec3 pd=plp-w;float pl=dot(pd,pd);c+=b*plc*max(dot(n,pd/sqrt(pl+.01))*.6+.4,0.)/(1.+pl*1.1);
   float fr=pow(1.-max(dot(n,V),0.),4.);vec3 R=reflect(-V,n);
   if(fl){float cl=1.-g;if(R.z<0.){float k=(-7.-w.z)/R.z;vec3 h=w+R*k;float ww=0.;for(int i=0;i<3;i++){float cx=i==0?-5.6:i==1?.3:5.75;ww+=smoothstep(1.05,.85,abs(h.x-cx))*smoothstep(.7,.95,h.y)*smoothstep(2.35,2.05,h.y);}c+=sunC*ww*.22*cl*(1.+shine);}
     c+=(sky*(fr*.8+.03))*cl*(1.+shine*2.)*sp;float gl=pow(ns(w.xz*7.+t*.4),14.)*shine*cl;c+=gl*vec3(1.4,1.2,.8);}
   else c+=sky*fr*sp*.6;
   float wd=abs(distance(w,wc)-wave);c+=vec3(1.6,1.25,.6)*smoothstep(1.3,0.,wd)*step(.01,wave);
   c=mix(c,b*2.2,em);
   c=mix(c,c*vec3(.55,.85,1.35),fz);
   c*=1.02;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1);}`;
  const FXV = `layout(location=0)in vec3 p;layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;layout(location=6)in vec4 i3;uniform mat4 VP;uniform vec3 cr,cu,eye;out vec2 u;out vec4 col;flat out float k;flat out float a;out vec2 wx;
  void main(){u=p.xy*2.;col=i3;k=i0.w;a=i2.w;vec2 q=p.xy;float s=sin(i2.z),c=cos(i2.z);vec3 w;
   if(i1.w<0.){q=mat2(c,s,-s,c)*q;w=i0.xyz+vec3(q.x*i2.x,0,q.y*i2.y);}
   else if(i1.w>0.){vec3 d=normalize(i1.xyz),x=normalize(cross(d,eye-i0.xyz));w=i0.xyz+d*q.y*i2.y+x*q.x*i2.x;}
   else{q=mat2(c,s,-s,c)*q;w=i0.xyz+(cr*q.x)*i2.x+(cu*q.y)*i2.y;}
   wx=w.xz;gl_Position=VP*vec4(w,1);}`;
  const FXF = NOISE + `in vec2 u;in vec4 col;flat in float k;flat in float a;in vec2 wx;out vec4 o;uniform float t;
  void main(){float z=k>=100.?k-100.:k,r=length(u),A=0.;vec3 c=col.rgb;
   if(z<.5)A=smoothstep(1.,0.,r);
   else if(z<1.5)A=smoothstep(.22,0.,abs(r-.76));
   else if(z<2.5){vec2 q=abs(u);A=smoothstep(1.,0.,r)*(.012/(q.x*q.y+.012))+smoothstep(.3,0.,r);}
   else if(z<3.5)A=smoothstep(1.,.1,abs(u.x))*smoothstep(1.,0.,abs(u.y));
   else if(z<4.5)A=smoothstep(1.,.2,r+.55*fb(u*2.3+a*17.)-.2);
   else if(z<10.5){vec2 q=max(abs(u)-.55,0.);A=smoothstep(.45,0.,length(q));}
   else if(z<11.5){float n=ns(u*1.8+a*9.)*.7+ns(u*4.+a*5.)*.3;A=smoothstep(.0,.16,.92-r-.6*n)*(.55+.3*ns(u*5.+a));c*=.8+.7*ns(u*4.+a*3.);}
   else if(z<12.5){float d=atan(u.y,u.x);A=smoothstep(.035,0.,abs(r-.95))*step(.42,fract(d*5.0929-t*.6))+smoothstep(.95,.5,r)*0.+.05*step(r,.95);}
   else if(z<13.5){float d=atan(u.y,u.x);float sw=.5+.5*sin(d*3.+log(r+.02)*7.+t*9.);A=smoothstep(1.,.35,r)*smoothstep(.12,.4,r)*(.35+.65*sw*ns(vec2(d*3.,r*6.-t*2.)));}
   else if(z<14.5){float q=abs(u.x)*.9+u.y;A=smoothstep(.08,0.,abs(q-.25)-.16)*step(abs(u.x),.75);}
   A*=col.a;o=vec4(c*A,k>=100.?0.:A);}`;
  const PV = `layout(location=0)in vec3 p;out vec2 u;void main(){u=p.xy+.5;gl_Position=vec4(p.xy*2.,0,1);}`;
  const BF = `in vec2 u;out vec4 o;uniform sampler2D T;uniform vec2 d;uniform int br;void main(){if(br==1){vec3 c=vec3(0);for(int i=0;i<4;i++){vec3 s=texture(T,u+(vec2(i&1,i>>1)-.5)*d).rgb;c+=s*smoothstep(.93,1.,max(s.r,max(s.g,s.b)));}o=vec4(c*.25,1);}
   else{vec3 c=texture(T,u).rgb*.227;for(int i=1;i<5;i++){float w=i==1?.195:i==2?.122:i==3?.054:.016;c+=(texture(T,u+d*float(i)).rgb+texture(T,u-d*float(i)).rgb)*w;}o=vec4(c,1);}}`;
  const CF = `in vec2 u;out vec4 o;uniform sampler2D T,B;uniform vec4 hole;uniform float asp,chr,sat,flash,vig;void main(){vec2 q=u,d=q-hole.xy;d.x*=asp;float r=length(d)+1e-4,k=hole.w*exp(-r*r/(hole.z*hole.z));float a=k*1.6;d=mat2(cos(a),sin(a),-sin(a),cos(a))*d*(1.-k*.55);d.x/=asp;q=hole.xy+d;
   vec2 e=(u-.5)*chr;vec3 c=vec3(texture(T,q+e).r,texture(T,q).g,texture(T,q-e).b);c+=texture(B,q).rgb*.5;float L=dot(c,vec3(.3,.55,.15));c=mix(vec3(L),c,sat);float v=length((u-.5)*vec2(.9,1.));c*=1.-vig*v*v;c=mix(c,vec3(1.,.97,.9),flash);o=vec4(c,1);}`;
  const PS = prog(VS, FS), SH = prog(VS, 'void main(){}'), FX = prog(FXV, FXF), PB = prog(PV, BF), PC = prog(PV, CF);
  const locs = () => 0;
  // ── メッシュ ──
  const meshes = {};
  const mk = (name, P, N, C, I, o = {}) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const at = (i, d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0) };
    at(0, P); at(1, N); if (C) at(2, C); else { gl.disableVertexAttribArray(2); gl.vertexAttrib3f(2, 0, 0, 0) }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(3 + i, 1) }
    meshes[name] = {vao, buf, cnt: I.length, a: new Float32Array(64 * 16), n: 0, l: new Float32Array(16 * 16), ln: 0, cap: 0, flap: o.flap || 0, facet: o.facet || 0} };
  { // 角丸ボックス（丸みは拡大しても一定）
    const P = [], N = [], C = [], I = [], F = [[0, 1, 2], [1, 2, 0], [2, 0, 1]], S = [-1, -.55, .55, 1]; let b = 0;
    for (const [a, u, v] of F) for (const s of [-1, 1]) { for (const j of [0, 1, 2, 3]) for (const i of [0, 1, 2, 3]) { const c = [0, 0, 0], n = [0, 0, 0]; c[a] = s; c[u] = i < 2 ? -1 : 1; c[v] = j < 2 ? -1 : 1; n[a] = s; n[u] = i === 0 ? -1 : i === 3 ? 1 : 0; n[v] = j === 0 ? -1 : j === 3 ? 1 : 0; const l = hypot(...n); P.push(...c); N.push(...n.map(x => x / l)); C.push(...c) }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const q = b + j * 4 + i; I.push(q, q + 1, q + 5, q, q + 5, q + 4) } b += 16 }
    mk('rb', P, N, C, I) }
  const lathe = (name, pr, seg = 16) => { const P = [], N = [], I = []; pr.forEach(([r, y], i) => { const a = pr[max(0, i - 1)], b = pr[min(pr.length - 1, i + 1)], nr = b[1] - a[1], ny = a[0] - b[0], l = hypot(nr, ny) || 1; for (let s = 0; s <= seg; s++) { const t = s / seg * TAU; P.push(cos(t) * r, y, sin(t) * r); N.push(cos(t) * nr / l, ny / l, sin(t) * nr / l) } });
    for (let i = 0; i < pr.length - 1; i++) for (let s = 0; s < seg; s++) { const q = i * (seg + 1) + s; I.push(q, q + seg + 1, q + seg + 2, q, q + seg + 2, q + 1) } mk(name, P, N, null, I) };
  lathe('cyl', [[0, -.5], [.47, -.5], [.47, -.5], [.5, -.47], [.5, .47], [.47, .5], [.47, .5], [0, .5]], 18);
  lathe('cup', [[0, -.5], [.34, -.5], [.34, -.5], [.5, .5], [.46, .5], [.31, -.4], [0, -.4]], 14);
  lathe('cone', [[.5, -.5], [.5, -.5], [.02, .5], [0, .5]], 14);
  lathe('can', [[0, -.46], [.24, -.46], [.28, -.4], [.28, .38], [.23, .47], [.23, .47], [.21, .44], [0, .44]], 12);
  lathe('bot', [[0, -.5], [.15, -.5], [.17, -.45], [.17, -.1], [.155, -.05], [.17, 0], [.17, .18], [.06, .36], [.06, .42], [.07, .42], [.07, .5], [0, .5]], 10);
  lathe('sph', Array.from({length: 13}, (_, i) => [sin(i / 12 * PI) * .5, -cos(i / 12 * PI) * .5]), 18);
  lathe('sp', Array.from({length: 7}, (_, i) => [sin(i / 6 * PI) * .5, -cos(i / 6 * PI) * .5]), 9);
  { // くしゃくしゃの紙・ホコリ
    const P = [], N = [], I = [], h = 7, s = 9; for (let j = 0; j <= h; j++) for (let i = 0; i <= s; i++) { const a = (i % s) / s * TAU, b = j / h * PI, k = (j % h ? .34 + .19 * abs(sin(i % s * 12.9 + j * 78.2) * 43758.5 % 1) : .4), x = cos(a) * sin(b), y = -cos(b), z = sin(a) * sin(b); P.push(x * k, y * k, z * k); N.push(x, y, z) }
    for (let j = 0; j < h; j++) for (let i = 0; i < s; i++) { const q = j * (s + 1) + i; I.push(q, q + s + 1, q + s + 2, q, q + s + 2, q + 1) } mk('pap', P, N, null, I, {facet: 1}); mk('fuz', P, N, null, I) }
  const plane = (name, w, h, f, up, o) => { const P = [], N = [], I = []; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const x = i / w - .5, y = j / h - .5; P.push(...f(x, y)); N.push(...up) } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = j * (w + 1) + i; I.push(q, q + 1, q + w + 2, q, q + w + 2, q + w + 1) } mk(name, P, N, null, I, o) };
  // シャツ型の布：肩と袖を広げる
  plane('clo', 7, 7, (x, y) => [x * (y < -.18 ? 1.25 : .72), 0, y], [0, 1, 0], {flap: 1, facet: 1});
  plane('leaf', 4, 4, (x, y) => [x * (1 - abs(y) * 1.5) , x * x * 1.2, y], [0, 1, 0], {facet: 1});
  plane('cur', 40, 7, (x, y) => [x, y, 0], [0, 0, 1], {flap: 2, facet: 1});
  mk('quad', [-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], null, [0, 1, 2, 0, 2, 3]);
  const put = (M, k, n, x, y, z, m, q, sx, sy, sz, r, c, e) => { let a = M[k], o = M[n]++ * 16; if (o + 16 > a.length) { const b = new Float32Array(a.length * 2); b.set(a); a = M[k] = b } a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = m; a[o + 4] = q[0]; a[o + 5] = q[1]; a[o + 6] = q[2]; a[o + 7] = q[3]; a[o + 8] = sx; a[o + 9] = sy; a[o + 10] = sz; a[o + 11] = r; a[o + 12] = c[0]; a[o + 13] = c[1]; a[o + 14] = c[2]; a[o + 15] = e };
  const add = (name, x, y, z, m, q, sx, sy, sz, r, c, e = 0) => put(meshes[name], 'a', 'n', x, y, z, m, q, sx, sy, sz, r, c, e);
  const line = (name, x, y, z, m, q, sx, sy, sz, r, c) => put(meshes[name], 'l', 'ln', x, y, z, m, q, sx, sy, sz, r, c, 0);
  const DIRQ = [0, 0, 0, -1], BB = [0, 0, 0, 0], fxm = meshes.quad;
  // fx: kind 0丸 1輪 2きらめき 3筋 4煙 / 地面 10影 11しみ 12範囲円 13渦 14矢印（+100で加算）
  const fx = (k, x, y, z, sx, sy, rot, c, a, seed = 0, dir) => put(fxm, 'a', 'n', x, y, z, k, dir || (k % 100 >= 10 ? DIRQ : BB), sx, sy, rot, seed, c, a);
  // ── 行列 ──
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s } return o };
  const look = (e, c) => { let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = hypot(...z); z = z.map(v => v / l); let x = [z[2], 0, -z[0]]; l = hypot(...x) || 1; x = x.map(v => v / l); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; const d = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); return {m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]), x, y} };
  const persp = (f, a, n, r) => { const k = 1 / Math.tan(f / 2); return new Float32Array([k / a, 0, 0, 0, 0, k, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]) };
  const ortho = (w, h, n, r) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (r - n), 0, 0, 0, -(r + n) / (r - n), 1]);
  // ── レンダーターゲット ──
  const SS = 2048, st = gl.createTexture(), sf = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, st); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SS, SS); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]);
  let W = 0, H = 0, T = null; const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return {t, f, w, h} };
  const size = (w, h) => { w = max(2, w | 0); h = max(2, h | 0); if (w === W && h === H) return; W = w; H = h; cv.width = w; cv.height = h; if (T) { for (const k of ['a', 'b', 'c']) { gl.deleteTexture(T[k].t); gl.deleteFramebuffer(T[k].f) } gl.deleteFramebuffer(T.ms); gl.deleteRenderbuffer(T.r1); gl.deleteRenderbuffer(T.r2) }
    T = {a: tex(w, h), b: tex(max(1, w >> 2), max(1, h >> 2)), c: tex(max(1, w >> 2), max(1, h >> 2)), ms: gl.createFramebuffer(), r1: gl.createRenderbuffer(), r2: gl.createRenderbuffer()}; const n = min(4, gl.getParameter(gl.MAX_SAMPLES));
    gl.bindRenderbuffer(gl.RENDERBUFFER, T.r1); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, T.r2); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.r1); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.r2) };
  // 汚れマップ
  const GW = 152, GH = 120, gdata = new Uint8Array(GW * GH * 4), gt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, gt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, GW, GH); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const begin = () => { for (const k in meshes) { meshes[k].n = 0; meshes[k].ln = 0 } };
  const up = (M, a, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, M.buf); const b = n * 64; if (b > M.cap) { M.cap = max(b * 1.5 | 0, 4096); M.cap -= M.cap % 64 } gl.bufferData(gl.ARRAY_BUFFER, M.cap, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a, 0, n * 16) };
  let VPm = null; const names = Object.keys(meshes).filter(k => k !== 'quad');
  const draw = s => { // s: 視点・光・ポスト効果
    gl.bindTexture(gl.TEXTURE_2D, gt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, gdata);
    for (const k of names) { const M = meshes[k]; if (M.n) up(M, M.a, M.n) }
    const sl = hypot(...s.sun), sun = s.sun.map(v => v / sl), lv = look(sun.map(v => v * 22), [0, 0, 0]), SM = mul(ortho(12.4, 11.4, 1, 44), lv.m);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, SS, SS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(SH.p); gl.uniformMatrix4fv(SH.u.VP, false, SM); gl.uniform1f(SH.u.ol, 0); gl.uniform1f(SH.u.t, s.t); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    for (const k of names) { const M = meshes[k]; if (!M.n) continue; gl.bindVertexArray(M.vao); gl.uniform1i(SH.u.flap, M.flap); gl.drawElementsInstanced(gl.TRIANGLES, M.cnt, gl.UNSIGNED_SHORT, 0, M.n) }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    const v = look(s.eye, s.at); VPm = mul(persp(s.fov, W / H, .3, 90), v.m);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.viewport(0, 0, W, H); gl.clearColor(...s.bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = PS.u; gl.useProgram(PS.p); gl.uniformMatrix4fv(u.VP, false, VPm); gl.uniformMatrix4fv(u.SM, false, SM); gl.uniform3fv(u.eye, s.eye); gl.uniform3fv(u.sun, sun); gl.uniform3fv(u.sunC, s.sunC); gl.uniform3fv(u.sky, s.sky); gl.uniform3fv(u.gnd, s.gnd); gl.uniform3fv(u.plp, s.plp); gl.uniform3fv(u.plc, s.plc); gl.uniform3fv(u.wc, s.wc); gl.uniform1f(u.t, s.t); gl.uniform1f(u.shine, s.shine); gl.uniform1f(u.wave, s.wave); gl.uniform1f(u.fz, s.fz); gl.uniform1f(u.ol, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gt); gl.uniform1i(u.G, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, st); gl.uniform1i(u.S, 1); gl.activeTexture(gl.TEXTURE0);
    for (const k of names) { const M = meshes[k]; if (!M.n) continue; gl.bindVertexArray(M.vao); gl.uniform1i(u.flap, M.flap); gl.uniform1i(u.facet, M.facet); gl.drawElementsInstanced(gl.TRIANGLES, M.cnt, gl.UNSIGNED_SHORT, 0, M.n) }
    // 警告の赤い輪郭（裏面だけを膨らませて描く）。形ごとに面の向きが違うため奥行きを少しずらす
    gl.uniform1f(u.ol, .05); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(6, 60);
    for (const k of names) { const M = meshes[k]; if (!M.ln) continue; up(M, M.l, M.ln); gl.bindVertexArray(M.vao); gl.uniform1i(u.flap, M.flap); gl.drawElementsInstanced(gl.TRIANGLES, M.cnt, gl.UNSIGNED_SHORT, 0, M.ln) }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (fxm.n) { up(fxm, fxm.a, fxm.n); gl.useProgram(FX.p); gl.uniformMatrix4fv(FX.u.VP, false, VPm); gl.uniform3fv(FX.u.cr, v.x); gl.uniform3fv(FX.u.cu, v.y); gl.uniform3fv(FX.u.eye, s.eye); gl.uniform1f(FX.u.t, s.t); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(fxm.vao); gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, fxm.n); gl.depthMask(true); gl.disable(gl.BLEND) }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.a.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(fxm.vao); gl.useProgram(PB.p); gl.uniform1i(PB.u.T, 0); gl.viewport(0, 0, T.b.w, T.b.h);
    const bl = (src, dst, dx, dy, br) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform2f(PB.u.d, dx, dy); gl.uniform1i(PB.u.br, br); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0) };
    bl(T.a.t, T.b.f, 2 / W, 2 / H, 1); bl(T.b.t, T.c.f, 1.6 / T.b.w, 0, 0); bl(T.c.t, T.b.f, 0, 1.6 / T.b.h, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); const c = PC.u; gl.useProgram(PC.p); gl.uniform1i(c.T, 0); gl.uniform1i(c.B, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.b.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.a.t);
    let h = [.5, .5, .2, 0]; if (s.hole) { const q = proj(...s.hole); h = [q[0], 1 - q[1], s.holeR, s.holeK] }
    gl.uniform4fv(c.hole, h); gl.uniform1f(c.asp, W / H); gl.uniform1f(c.chr, s.chr); gl.uniform1f(c.sat, s.sat); gl.uniform1f(c.flash, s.flash); gl.uniform1f(c.vig, s.vig); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0) };
  const proj = (x, y, z) => { const m = VPm, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5, .5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5, w] };
  return {cv, gl, add, line, fx, begin, draw, size, proj, gdata, GW, GH, get W() { return W }, get H() { return H }};
})();
