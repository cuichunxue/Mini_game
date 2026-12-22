/* 天割り浪人 — 3D renderer (three.js r128).
   The game logic stays in screen pixels on one plane (z=0). The camera uses an off-axis frustum, so that plane
   always lines up exactly with the screen while everything behind it has real depth and parallax. */
(()=>{
'use strict';
const GFX=window.GFX={ok:false};
if(!window.THREE)return;
const T=THREE,U=40;                       // 40 game pixels = 1 world unit
const V=(x,y,z)=>new T.Vector3(x,y,z),lin=h=>new T.Color(h).convertSRGBToLinear();
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let seed=7;const rnd=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)},R=(a=0,b=1)=>a+Math.random()*(b-a);
let W=1,H=1,GROUND=1,D=14,ren,scene,cam,RT,hdr=true,scale=1,dprMax=2,stage=null,world=null,time=0;
const X=px=>(px-W/2)/U,Y=py=>(GROUND-py)/U;

/* ---------- noise ---------- */
const h3=(x,y,z)=>{let n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-Math.floor(n)};
const n3=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  return lerp(lerp(lerp(h3(i,j,k),h3(i+1,j,k),u),lerp(h3(i,j+1,k),h3(i+1,j+1,k),u),v),lerp(lerp(h3(i,j,k+1),h3(i+1,j,k+1),u),lerp(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u),v),w)};
const fbm=(x,y,z,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*n3(x,y,z);x*=2.03;y*=2.03;z*=2.03;a*=.5}return s};
const NOISE=`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03+7.)*.25+vn(p*4.1+3.)*.125+vn(p*8.3+1.)*.0625;}`;

/* ---------- geometry helpers ---------- */
function bag(){return{p:[],n:[],c:[],u:[]}}
const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz));
function put(b,g,m,col){g=g.index?g.toNonIndexed():g;const P=g.attributes.position,N=g.attributes.normal,UV=g.attributes.uv,nm=new T.Matrix3().getNormalMatrix(m||new T.Matrix4()),v=V(),c=typeof col==='function'?null:lin(col===undefined?0xffffff:col);
  const flip=m&&m.determinant()<0;for(let t=0;t<P.count;t+=3)for(let q=0;q<3;q++){const i=t+(flip?2-q:q);v.fromBufferAttribute(P,i);const cc=c||col(v.x,v.y,v.z);if(m)v.applyMatrix4(m);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();b.n.push(v.x,v.y,v.z);b.c.push(cc.r,cc.g,cc.b);UV?b.u.push(UV.getX(i),UV.getY(i)):b.u.push(0,0)}return b}
function geo(b){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));return g}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=12,s=1,o=false)=>new T.CylinderGeometry(a,b,h,n,s,o),sph=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b);
/* curved Japanese hip roof */
function roofG(w,d,h,ridge=.45,nx=16,nz=12,lift=.16){const g=new T.PlaneGeometry(2,2,nx,nz),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i),au=Math.abs(u),av=Math.abs(v),f=1-Math.max(av,(au-ridge)/(1-ridge));p.setXYZ(i,u*w/2,h*Math.pow(Math.max(f,0),1.35)+lift*Math.pow(au*av,3)*h,-v*d/2)}
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w*1.6,uv.getY(i)*d*1.2);g.computeVertexNormals();return g}
/* canvas textures */
function tex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}t.anisotropy=4;return t}
function normalTex(n,f,str){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),I=x.createImageData(n,n),hh=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)hh[j*n+i]=f(i/n,j/n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=(hh[j*n+(i+1)%n]-hh[j*n+(i+n-1)%n])*str,b=(hh[((j+1)%n)*n+i]-hh[((j+n-1)%n)*n+i])*str,l=Math.hypot(a,b,1),k=(j*n+i)*4;I.data[k]=128-a/l*127;I.data[k+1]=128+b/l*127;I.data[k+2]=128+127/l;I.data[k+3]=255}
  x.putImageData(I,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const tile=(f,p)=>(u,v)=>{const a=ss(0,1,u),b=ss(0,1,v);return lerp(lerp(f(u*p,v*p),f(u*p-p,v*p),a),lerp(f(u*p,v*p-p),f(u*p-p,v*p-p),a),b)};

/* ---------- shared materials ---------- */
let mats;
const UN={uT:{value:0},uMoon:{value:V(.3,.5,-1).normalize()},uMoonC:{value:lin(0xbfd0ff)},uAmb:{value:lin(0x2a3560)},uPx:{value:400}};
function rimMat(o,rim,pow=2.6){const m=new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.82,metalness:0},o));m.onBeforeCompile=s=>{s.uniforms.uRim=m.userData.rim;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uRim;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n{float f=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),${pow.toFixed(1)});totalEmissiveRadiance+=uRim*f*(.35+.65*clamp(normal.y+.3,0.,1.));}`)};m.userData.rim={value:rim};return m}
const FX=(vs,fs,un,o={})=>new T.ShaderMaterial(Object.assign({uniforms:un,vertexShader:vs,fragmentShader:NOISE+fs,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide},o));
const BV='varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

/* ---------- sky ---------- */
let sky;
function buildSky(){
  sky=new T.Mesh(new T.SphereGeometry(400,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{uT:UN.uT,uA:{value:lin(0)},uB:{value:lin(0)},uC:{value:lin(0)},uM:UN.uMoon,uMC:{value:lin(0xfff3da)},uMR:{value:.075},uSplit:{value:0},uSX:{value:0},uCl:{value:.5},uAur:{value:0},uDark:{value:0}},
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:NOISE+`varying vec3 vD;uniform float uT,uMR,uSplit,uSX,uCl,uAur,uDark;uniform vec3 uA,uB,uC,uM,uMC;
  void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(uC,uB,smoothstep(-.02,.24,y));c=mix(c,uA,smoothstep(.18,.62,y));c+=uC*.9*exp(-abs(y)*9.);
   vec2 p=d.xy/max(.15,-d.z+.02);vec2 mp=uM.xy/-uM.z;float md=length(p-mp);
   float band=fbm(vec3(p*1.6+vec2(0.,p.x*.8),3.));float mw=exp(-pow((p.y-.42-p.x*.55)*3.2,2.));
   for(int i=0;i<2;i++){float k=i==0?70.:34.;vec2 g=p*k,id=floor(g),f=fract(g)-.5;float h=h31(vec3(id,float(i)*7.+1.));float on=step(.90-.10*mw,h);vec2 o=(vec2(h31(vec3(id,3.)),h31(vec3(id,5.)))-.5)*.6;float s=on*smoothstep(.16,0.,length(f-o))*(.62+.38*sin(uT*(1.+h*3.)+h*60.));c+=s*vec3(.75,.85,1.1)*smoothstep(.02,.25,y)*(i==0?.7:1.5);}
   c+=mw*band*band*vec3(.16,.17,.34)*smoothstep(.05,.4,y);
   if(uAur>0.){float a=0.;for(int i=0;i<3;i++){float x=p.x*1.4+float(i)*.7;float w=.42+.10*float(i)+.10*sin(x*2.3+uT*.25+float(i))+.05*sin(x*6.+uT*.5);a+=exp(-max(p.y-w,0.)*7.)*smoothstep(-.03,.02,p.y-w)*(.5+.5*vn(vec3(x*9.,uT*.5,float(i))));}c+=a*uAur*mix(vec3(.10,.75,.45),vec3(.35,.25,.9),smoothstep(.4,.8,p.y))*.55;}
   float disc=smoothstep(uMR,uMR*.96,md);float mar=fbm(vec3((p-mp)/uMR*2.1,9.));vec3 mc=uMC*(1.55-.95*smoothstep(.38,.62,mar))*(1.-.35*pow(md/uMR,4.));
   c=mix(c,mc,disc);c+=uMC*(.16*exp(-md*5.)+.42*exp(-md*18.))*(1.-disc);
   float cl=fbm(vec3(p.x*1.7+uT*.012,p.y*4.2,uT*.02));cl=smoothstep(.50,.80,cl+.22*fbm(vec3(p*7.+uT*.03,2.))-.03)*uCl*smoothstep(-.02,.12,y);
   vec3 cc=mix(uB*.7+uC*.35,uMC*.55,exp(-md*3.2)*.8);c=mix(c,cc,cl*.8);
   c*=1.-uDark*.75;
   if(uSplit>0.){float l=(p.x-uSX)-(p.y-.4)*.34+.05*(vn(vec3(p.y*9.,1.,2.))-.5)+.02*(vn(vec3(p.y*40.,1.,5.))-.5);float w=uSplit*(.03+.12*smoothstep(-.1,.9,p.y));float in_=smoothstep(w,w*.72,abs(l));vec3 g=mix(vec3(1.1,.32,.12),vec3(1.7,1.35,.95),smoothstep(w,0.,abs(l)))*(.6+.8*fbm(vec3(p*6.,uT*.7)));c=mix(c,g,in_);c+=vec3(1.1,.12,.12)*exp(-max(abs(l)-w,0.)*22.)*uSplit*(1.-in_);}
   gl_FragColor=vec4(c,1.);}`}));
  sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky)}

/* ---------- ronin ---------- */
const hero={};
function buildHero(){
  const K=mats.hero,root=new T.Group(),B={};const bone=(n,par,x,y,z,b)=>{const g=new T.Group();g.position.set(x,y,z);if(b)g.add(new T.Mesh(geo(b),K));(par||root).add(g);return B[n]=g};
  const cloth=0x3a4468,cloth2=0x232a4a,obi=0xb8293c,skin=0xd9ab84,straw=0xc79a52,trim=0xd8d2c2,dark=0x14121a;let b;
  // pelvis + obi
  b=bag();put(b,cyl(.155,.20,.20,16),M(0,.02,0,0,0,0,1,1,.78),0x3a3f55);put(b,cyl(.168,.165,.13,18),M(0,.13,0,0,0,0,1,1,.80),obi);put(b,box(.10,.09,.05),M(.02,.13,.135,0,0,.2),0xd4405a);
  bone('hip',root,0,.86,0,b);
  // torso: layered kimono with collar
  b=bag();const tg=sph(1,22,16);{const p=tg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),w=lerp(.165,.232,ss(-.9,.5,y))*(y>.55?lerp(1,.8,(y-.55)/.45):1);const q=Math.hypot(p.getX(i),p.getZ(i))||1,rr=Math.pow(1-Math.min(1,Math.abs(y))**6,.5);p.setXYZ(i,p.getX(i)/q*w*rr,y*.27,p.getZ(i)/q*w*.74*rr)}tg.computeVertexNormals()}
  put(b,tg,M(0,.24,0),cloth);for(const s of[1,-1])put(b,box(.055,.42,.03),M(s*.055,.27,.148,-.12,s*.10,s*.36),trim);put(b,box(.05,.20,.02),M(0,.40,.13,-.25,0,0),skin);
  put(b,box(.44,.07,.20),M(0,.44,-.01),cloth);bone('chest',B.hip,0,.16,0,b);
  // head, hair, straw hat
  b=bag();put(b,cyl(.055,.065,.12,10),M(0,.02,0),skin);put(b,sph(.098,18,14),M(0,.14,.005,0,0,0,1,1.18,1.05),skin);put(b,sph(.106,16,12),M(0,.165,-.022,0,0,0,1,1.1,1),dark);put(b,box(.02,.04,.03),M(0,.125,.105,.3),skin);for(const s of[1,-1]){put(b,box(.035,.009,.012),M(s*.036,.165,.098,0,0,s*-.18),dark);put(b,box(.028,.010,.012),M(s*.036,.148,.098),0x201820)}
  put(b,cyl(.022,.012,.34,8),M(0,.09,-.16,.75),dark);
  const kasa=new T.ConeGeometry(.40,.20,36,6,true);{const p=kasa.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),q=Math.hypot(x,z)/.40;p.setY(i,.20*(1-Math.pow(q,1.25))-.06)}kasa.computeVertexNormals()}
  const st=(x,y,z)=>{const a=Math.atan2(z,x),q=Math.hypot(x,z)/.4;return lin(straw).multiplyScalar(.62+.38*Math.pow(Math.abs(Math.sin(a*18)),.6)*(.75+.25*Math.sin(q*40)))};put(b,kasa,M(0,.27,0,-.08),st);put(b,kasa,M(0,.264,0,-.08,0,0,.985,-.96,.985),0x5c4020);put(b,new T.TorusGeometry(.397,.009,5,40),M(0,.213,.004,Math.PI/2-.08),0x8a6428);
  for(const s of[1,-1])put(b,box(.008,.22,.008),M(s*.085,.13,.05,0,0,s*.28),obi);
  bone('head',B.chest,0,.50,.01,b);
  // arms with wide sleeves
  for(const s of[1,-1]){const n=s>0?'L':'R';b=bag();const sl=cyl(.075,.115,.30,14,3,true);put(b,sph(.088,14,10),M(0,0,0),cloth);put(b,sl,M(0,-.15,0,0,0,0,1,1,1.1),cloth);bone('ua'+n,B.chest,s*.215,.42,0,b);
   b=bag();const sv=cyl(.10,.17,.24,14,3,true);put(b,sv,M(0,-.10,-.015,.12,0,0,.62,1,1.15),cloth2);put(b,cyl(.17,.172,.02,14,1,true),M(0,-.222,-.03,.12,0,0,.62,1,1.15),trim);put(b,cyl(.036,.028,.24,10),M(0,-.14,0),0x2a2630);put(b,sph(.042,10,8),M(0,-.275,0,0,0,0,.85,1.15,1.1),skin);bone('fa'+n,B['ua'+n],0,-.27,0,b)}
  // hakama legs with pleats
  for(const s of[1,-1]){const n=s>0?'L':'R';const leg=(r0,r1,h,pl)=>{const g=cyl(r0,r1,h,28,4,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),k=1+pl*Math.cos(a*9)*(.5-p.getY(i)/h);p.setX(i,x*k);p.setZ(i,z*k)}g.computeVertexNormals();return g};
   b=bag();put(b,leg(.115,.150,.42,.05),M(0,-.19,0),0x3a3f55);bone('th'+n,B.hip,s*.085,-.04,0,b);
   b=bag();put(b,leg(.150,.205,.32,.09),M(0,-.13,0),0x343950);put(b,cyl(.045,.036,.36,10),M(0,-.2,0),0xcfc8b8);put(b,box(.075,.03,.20),M(0,-.395,.045),0x6a4a28);put(b,sph(.05,10,8),M(0,-.365,.05,0,0,0,.8,.7,1.7),0xe6e0d2);bone('sh'+n,B['th'+n],0,-.38,0,b)}
  // scabbard
  b=bag();put(b,cyl(.022,.018,.82,10),M(0,0,0),0x1a0c10);put(b,cyl(.026,.026,.04,10),M(0,.40,0),0xb98b3a);const sc=bone('saya',B.hip,.17,.10,-.18,b);sc.rotation.set(-1.05,0,-.15);
  // katana (blade along -y from the hand)
  b=bag();put(b,cyl(.017,.017,.24,10),M(0,.05,0),0x1c1520);for(let i=0;i<5;i++)put(b,box(.037,.012,.037),M(0,-.03+i*.04,0,0,i%2*.8,.4),0xb8293c);put(b,cyl(.052,.052,.012,18),M(0,-.08,0),0xc79a45);
  const sw=new T.Group();sw.add(new T.Mesh(geo(b),K));const bl=new T.BoxGeometry(.012,1,.045,1,18,1);{const p=bl.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=.5-y,edge=p.getZ(i)>0;let z=p.getZ(i)*(1-k*.25);if(edge&&k>.94)z*=(1-k)/.06;p.setXYZ(i,p.getX(i)*(edge?.15:1),y-.5,z+k*k*.09)}bl.computeVertexNormals()}
  hero.blade=new T.Mesh(bl,mats.blade);hero.blade.position.y=-.085;sw.add(hero.blade);sw.position.y=-.29;B.faR.add(sw);
  hero.root=root;hero.B=B;hero.yaw=.9;root.scale.setScalar(1.2);scene.add(root);
  // scarf: verlet ribbon
  const N=16;hero.sc=[...Array(N)].map((_,i)=>({p:V(-i*.1,1.4,0),o:V(-i*.1,1.4,0)}));const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*2*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N*2*3),3));const cc=new Float32Array(N*2*3).fill(1),ix=[];for(let i=0;i<N-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setAttribute('color',new T.BufferAttribute(cc,3));g.setIndex(ix);
  hero.scarf=new T.Mesh(g,mats.scarf);hero.scarf.frustumCulled=false;scene.add(hero.scarf);
  // afterimage silhouettes baked from one flying pose
  B.thL.rotation.x=.5;B.shL.rotation.x=.9;B.thR.rotation.x=-.25;B.shR.rotation.x=.8;B.uaR.rotation.z=-1.2;B.uaL.rotation.z=.7;B.chest.rotation.x=.25;root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),gb=bag();
  root.traverse(o=>{if(o.isMesh&&o!==hero.blade)put(gb,o.geometry,inv.clone().multiply(o.matrixWorld),0xffffff)});
  hero.ghost=new T.InstancedMesh(geo(gb),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{},vertexShader:'varying vec3 vN,vV,vC;void main(){vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=normalize(-q.xyz);vC=instanceColor;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec3 vN,vV,vC;void main(){float f=1.-abs(dot(normalize(vN),vV));gl_FragColor=vec4(vC*(.10+f*f*1.3),1.);}'}),24);
  hero.ghost.frustumCulled=false;hero.ghost.setColorAt(0,new T.Color(0,0,0));hero.ghost.count=0;scene.add(hero.ghost);
  hero.aura=new T.Mesh(new T.PlaneGeometry(1,1),FX(BV,`varying vec2 vU;uniform float uT,uA;uniform vec3 uC;void main(){vec2 p=vU*2.-1.;float n=fbm(vec3(p.x*3.,p.y*1.6-uT*2.4,uT*.4));float s=smoothstep(1.,.1,length(p*vec2(1.5,1.))+n*.9-.25);gl_FragColor=vec4(uC*s*uA*(1.4-p.y*.6),1.);}`,{uT:UN.uT,uA:{value:0},uC:{value:lin(0xff2a3c)}}));hero.aura.renderOrder=-1;scene.add(hero.aura)}
const _q2=V(),_q=new T.Quaternion(),_v=V(),DOWN=V(0,-1,0);
function aim(b,x,y,z,k){b.parent.getWorldQuaternion(_q).invert();_v.set(x,y,z).normalize().applyQuaternion(_q);const q=new T.Quaternion().setFromUnitVectors(DOWN,_v);b.quaternion.slerp(q,k)}
function poseHero(p,dt,o){ // p: position px, o: state
  const B=hero.B,r=hero.root,k=1-Math.exp(-dt*18),k2=1-Math.exp(-dt*34),f=p.face,air=clamp((GROUND-22-p.y)/40),vx=clamp(p.vx/500,-1.6,1.6),vy=clamp(p.vy/600,-1,1);
  hero.yaw+=((f>0?1:-1)*(o.title?.55:1.05)-hero.yaw)*(1-Math.exp(-dt*14));const t=time;r.position.set(X(p.x),Y(p.y)-.55+air*(.06*Math.sin(t*3.1)),0);
  const lean=clamp(vx*f,-1,1.5);r.rotation.set(0,hero.yaw,0);B.hip.rotation.x=lerp(B.hip.rotation.x,air*(.18+.42*lean)+(p.dashT>0?.55:0),k);
  B.chest.rotation.x=lerp(B.chest.rotation.x,.06+.12*air,k);B.head.rotation.x=lerp(B.head.rotation.x,-.10-air*.35*Math.max(0,lean)+(vy<0?-.18:.12*vy)*air,k);
  const fl=Math.sin(t*9)*.07*air;const L=(n,a,b)=>{B['th'+n].rotation.x=lerp(B['th'+n].rotation.x,a,k);B['sh'+n].rotation.x=lerp(B['sh'+n].rotation.x,b,k)};
  if(air>.25){L('R',.10+.25*vy+fl,.55+fl);L('L',-.55-.15*vy-fl,1.15)}else{const run=Math.min(1,Math.abs(vx)*2),c=t*15;L('R',Math.sin(c)*.8*run-.08,Math.max(0,-Math.cos(c))*1.1*run+.05);L('L',-Math.sin(c)*.8*run+.12,Math.max(0,Math.cos(c))*1.1*run+.10)}
  B.thR.rotation.z=-.10;B.thL.rotation.z=.10;let tw=0;
  if(p.atkT>0){const s=1-p.atkT/(p.atkMax||.2),m=o.mv,e=1-Math.pow(1-s,2.2);const a=m.a0+(m.a1-m.a0)*e;tw=m.full?0:(.5-e)*1.1;if(m.full)r.rotation.y+=e*Math.PI*2*f;aim(B.uaR,Math.cos(a)*(m.full?0:f)+(m.full?Math.sin(r.rotation.y):0),-Math.sin(a)*(m.full?0:1)+.1,m.full?Math.cos(r.rotation.y):.45,k2);B.faR.rotation.set(-.12,0,0);aim(B.uaL,Math.cos(a+.9)*f*.8,-.4,.5,k2);B.faL.rotation.set(-.9,0,0)}
  else if(o.haki>0){const u=o.haki>.75;aim(B.uaR,u?.12*f:.9*f,u?1:-.35,.25,k2);aim(B.uaL,u?.02*f:-.6*f,u?1:.2,.3,k2);B.faR.rotation.set(-.08,0,0);B.faL.rotation.set(-.3,0,0)}
  else if(p.dashT>0){aim(B.uaR,Math.sign(p.vx||f)*1,-clamp(p.vy/900,-1,1),.25,k2);B.faR.rotation.set(0,0,0);aim(B.uaL,-f,-.2,.2,k2)}
  else{const s=Math.sin(t*2)*.04;aim(B.uaR,-f*(.45+.35*air),-.85+.35*air+s,.35,k);B.faR.rotation.x=lerp(B.faR.rotation.x,-.35,k);aim(B.uaL,f*.25-air*f*.5,-1+air*.3-s,.45,k);B.faL.rotation.x=lerp(B.faL.rotation.x,-.75,k)}
  B.chest.rotation.y=lerp(B.chest.rotation.y,tw,k2);
  hero.blade.scale.y=.95*(1+.15*o.blade);const tc=o.tierC;mats.blade.emissive.copy(tc).multiplyScalar(o.tier?1.5+o.tier*.5:.10+(p.atkT>0?.7:0));
  r.visible=!(p.inv>0&&o.play&&Math.floor(p.inv*14)%2);hero.scarf.visible=r.visible;r.updateMatrixWorld(true);
  // scarf
  const S=hero.sc,N=S.length;B.chest.localToWorld(_v.set(0,.47,-.11));const seg=.105+.022*o.tier,n=dt>0?2:0;for(let it=0;it<n;it++){const h=Math.min(dt,.033)/2;for(let i=1;i<N;i++){const q=S[i],vx_=(q.p.x-q.o.x)*.965,vy_=(q.p.y-q.o.y)*.965,vz=(q.p.z-q.o.z)*.965;q.o.copy(q.p);const w=i/N;q.p.x+=vx_+(-f*(5+3*Math.sin(t*2.1+i*.5)))*h*h*1.6;q.p.y+=vy_+(-2.2+4.2*Math.sin(t*5+i*.75)*w)*h*h;q.p.z+=vz+(-1.2+5*Math.sin(t*3.7+i*.6)*w)*h*h}
   S[0].p.copy(_v);for(let c=0;c<4;c++)for(let i=1;i<N;i++){const a=S[i-1].p,b=S[i].p,d=b.clone().sub(a),l=d.length()||1e-4;if(i===1||l>3)b.copy(a).addScaledVector(d,seg/l);else{const e=(l-seg)/l*.5;a.addScaledVector(d,i===1?0:e);b.addScaledVector(d,-e)}S[0].p.copy(_v)}
   for(let i=1;i<N;i++){const a=S[i-1].p,b=S[i].p;_q2.copy(b).sub(a);const l=_q2.length();if(l>seg*1.12){_q2.multiplyScalar(seg*1.12/l).add(a);S[i].o.add(_q2).sub(b);b.copy(_q2)}}}
  const P=hero.scarf.geometry.attributes.position,NN=hero.scarf.geometry.attributes.normal;for(let i=0;i<N;i++){const a=S[Math.max(0,i-1)].p,b=S[Math.min(N-1,i+1)].p,dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,w=(.075+.05*Math.sin(i/N*3))*(i===N-1?.6:1),tz=.35*Math.sin(t*4+i*.7);const nx=-dy/l,ny=dx/l,q=S[i].p;P.setXYZ(i*2,q.x+nx*w,q.y+ny*w,q.z+tz*w);P.setXYZ(i*2+1,q.x-nx*w,q.y-ny*w,q.z-tz*w);const z=Math.sin(t*4+i*.9)*.6;NN.setXYZ(i*2,nx*z,ny*z+.3,.8);NN.setXYZ(i*2+1,nx*z,ny*z+.3,.8)}P.needsUpdate=NN.needsUpdate=true;
}

/* ---------- meteors ---------- */
let rocks,longG;const pool={rock:[],long:[],half:[]};
const RL=`uniform vec3 uMoon,uMoonC,uAmb;uniform float uT,uFlash,uHeat,uBoss,uSeed;
vec3 rock(vec3 q,vec3 N,vec3 Vw,vec3 P){float a=fbm(q*2.2+uSeed),b=vn(q*9.+uSeed);vec3 dx=dFdx(P),dy=dFdy(P);float hh=a*.6+b*.12;float hx=dFdx(hh),hy=dFdy(hh);vec3 r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);N=normalize(abs(dt)*N-1.1*sign(dt)*(hx*r1+hy*r2)*.5);
 vec3 al=mix(vec3(.030,.024,.024),vec3(.15,.105,.085),a*1.2)*(.7+.6*b);vec3 c=al*(uAmb*1.8+uMoonC*2.6*max(dot(N,uMoon),0.)+vec3(.5,.55,.75)*max(dot(N,normalize(vec3(-.4,.6,.7))),0.));
 float rg=1.-abs(2.*vn(q*2.7+uSeed+a*.9)-1.);float r2_=1.-abs(2.*vn(q*6.1+uSeed*2.+a)-1.);float cr=pow(rg,16.)+.4*pow(r2_,18.);float hot=uHeat*(.45+.75*smoothstep(.5,-.9,N.y))*(.8+.2*sin(uT*5.+q.x*4.));
 vec3 lv=mix(vec3(3.4,.62,.08),vec3(3.6,.16,.20),uBoss);c+=lv*cr*hot*.95+vec3(2.2,1.4,.5)*pow(cr,3.)*hot*.8;
 float f=pow(1.-max(dot(N,Vw),0.),2.4);c+=mix(vec3(2.2,.62,.14),vec3(2.4,.14,.22),uBoss)*f*(.15+.8*smoothstep(.3,-.8,N.y));return mix(c,vec3(3.2,2.9,2.6),uFlash);}`;
function rockMat(vs,un){return new T.ShaderMaterial({side:T.DoubleSide,uniforms:Object.assign({uMoon:UN.uMoon,uMoonC:UN.uMoonC,uAmb:UN.uAmb,uT:UN.uT,uFlash:{value:0},uHeat:{value:1},uBoss:{value:0},uSeed:{value:0},uCut:{value:new T.Vector4(0,0,0,0)}},un||{}),extensions:{derivatives:true},vertexShader:vs,
 fragmentShader:NOISE+RL+`varying vec3 vN,vP,vQ;varying float vCap;uniform vec4 uCut;void main(){if(dot(uCut.xyz,uCut.xyz)>0.&&dot(vQ,uCut.xyz)>uCut.w)discard;vec3 Vw=normalize(cameraPosition-vP);
  if(!gl_FrontFacing||vCap>.5){float n=fbm(vQ*5.+uSeed);gl_FragColor=vec4(mix(vec3(3.2,.55,.07),vec3(4.2,2.6,1.),n*n*2.2)*(.25+uHeat*.9),1.);return;}
  gl_FragColor=vec4(rock(vQ,normalize(vN),Vw,vP),1.);}`})}
const ROCKV='varying vec3 vN,vP,vQ;varying float vCap;void main(){vQ=position;vCap=0.;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
const LONGV=NOISE+`attribute vec3 aT;uniform vec4 uS;uniform float uSeed;varying vec3 vN,vP,vQ;varying float vCap; /* uS: a, b, half length of the original, radius */
vec3 sf(float s,float an){float e=clamp((uS.z-abs(s))/(uS.w*2.2),0.,1.);float ta=sqrt(1.-(1.-e)*(1.-e));vec2 c=vec2(cos(an),sin(an));float n=fbm(vec3(s*1.1,c*uS.w*2.2)+uSeed);return vec3(s,c*uS.w*ta*(.62+.85*n));}
void main(){float s=mix(uS.x,uS.y,aT.x),an=aT.y;vec3 p=sf(s,an);vec3 n=normalize(cross(sf(s,an+.12)-p,sf(s+.06,an)-p));if(dot(n.yz,p.yz)<0.)n=-n;vCap=0.;if(aT.z>.5){bool cut=aT.x<.5?uS.x>-uS.z+.01:uS.y<uS.z-.01;p.yz*=aT.z>1.5?0.:1.;vCap=cut?1.:0.;n=vec3(aT.x<.5?-1.:1.,0.,0.);}
 vQ=p;p.x-=(uS.x+uS.y)*.5;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
function buildRocks(){rocks=[...Array(6)].map((_,k)=>{const g=new T.IcosahedronGeometry(1,9),p=g.attributes.position,n=g.attributes.normal,o=k*13.7;const f=v=>{let r=.72+.62*fbm(v.x*1.25+o,v.y*1.25,v.z*1.25,3)+.10*fbm(v.x*5+o,v.y*5,v.z*5,2);for(let c=0;c<5;c++){const a=h3(k,c,1)*6.28,b=h3(k,c,2)*2-1,q=Math.sqrt(1-b*b),d=v.x*q*Math.cos(a)+v.y*b+v.z*q*Math.sin(a),e=(1-d)/(.05+.08*h3(k,c,3));if(e<1.4)r-=.10*(e<1?(1-e*e):-.35*(1.4-e))}return r};
   const a=V(),t1=V(),t2=V(),e=.02;for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i).normalize();t1.set(a.y,a.z,-a.x).cross(a).normalize();t2.crossVectors(a,t1);const q=a.clone().multiplyScalar(f(a)),b=a.clone().addScaledVector(t1,e).normalize(),c=a.clone().addScaledVector(t2,e).normalize();b.multiplyScalar(f(b)).sub(q);c.multiplyScalar(f(c)).sub(q);b.cross(c).normalize();if(b.dot(a)<0)b.negate();p.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,b.x,b.y,b.z)}return g});
  const ns=44,na=18,a=[],ix=[];for(let i=0;i<=ns;i++)for(let j=0;j<=na;j++)a.push(i/ns,j/na*Math.PI*2,0);for(let i=0;i<ns;i++)for(let j=0;j<na;j++){const v=i*(na+1)+j;ix.push(v,v+1,v+na+1,v+1,v+na+2,v+na+1)}
  for(const e of[0,1]){const o=a.length/3;for(let j=0;j<=na;j++)a.push(e,j/na*Math.PI*2,1);a.push(e,0,2);for(let j=0;j<na;j++)e?ix.push(o+j,o+j+1,o+na+1):ix.push(o+j+1,o+j,o+na+1)}
  longG=new T.BufferGeometry();longG.setAttribute('position',new T.Float32BufferAttribute(a,3));longG.setAttribute('aT',new T.Float32BufferAttribute(a,3));longG.setIndex(ix)}
/* flame trail behind a falling star */
const TRAILF=`varying vec2 vU;uniform float uT,uA,uBoss,uSeed;void main(){float y=vU.y,x=(vU.x*2.-1.);float n=fbm(vec3(x*2.2,y*3.4-uT*3.2,uSeed+uT*.6));float w=mix(.62,.10,pow(y,.7));float d=abs(x+(n-.45)*.7*y)/w;float f=smoothstep(1.,.0,d+(n-.4)*1.5*y)*pow(1.-y,1.3)*smoothstep(0.,.08,y);vec3 c=mix(mix(vec3(1.7,.30,.05),vec3(1.7,.06,.12),uBoss),vec3(2.4,1.5,.65),f*f);gl_FragColor=vec4(c*f*uA*.75,1.);}`;
let trailG;function mkTrail(){return new T.Mesh(trailG,FX(BV,TRAILF,{uT:UN.uT,uA:{value:1},uBoss:{value:0},uSeed:{value:R(0,50)}}))}
function getM(kind){let o=pool[kind].find(q=>!q.used);if(!o){if(kind==='long')o={m:new T.Mesh(longG,rockMat(LONGV,{uS:{value:new T.Vector4()}}))};else o={m:new T.Mesh(rocks[0],rockMat(ROCKV))};o.m.frustumCulled=false;if(kind!=='half'){o.tr=mkTrail();scene.add(o.tr)}scene.add(o.m);pool[kind].push(o)}o.used=true;return o}

/* ---------- effect pools ---------- */
const fx={arcs:[],rings:[],balls:[],streaks:[],halves:[],chunks:[],smoke:[],fires:[]};
let partP,smokeP,chunkI,boltM,shield;
const ptMat=(add,fs)=>FX(`attribute float aS;attribute vec4 aC;uniform float uPx;varying vec4 vC;varying float vR;void main(){vC=aC;vR=aS;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=min(aS*uPx/-q.z,480.);gl_Position=projectionMatrix*q;}`,fs,{uPx:UN.uPx,uT:UN.uT},{blending:add?T.AdditiveBlending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
function mkPts(n,add,fs){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aS',new T.BufferAttribute(new Float32Array(n),1));g.setAttribute('aC',new T.BufferAttribute(new Float32Array(n*4),4));const m=new T.Points(g,ptMat(add,fs));m.frustumCulled=false;scene.add(m);return m}
function buildFx(){
  trailG=new T.PlaneGeometry(1,1,1,1);trailG.translate(0,.5,0);
  partP=mkPts(1200,true,'varying vec4 vC;varying float vR;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(vC.rgb*(a*a*.55+smoothstep(.45,.0,r)*1.1)*vC.a,1.);}');
  smokeP=mkPts(160,false,'varying vec4 vC;varying float vR;void main(){vec2 p=gl_PointCoord*2.-1.;float n=fbm(vec3(p*1.6,vC.r*40.+vR));float a=smoothstep(1.,.15,length(p)+(n-.45)*.9)*vC.a;gl_FragColor=vec4(vC.rgb*(.6+.9*n)*a,a);}');smokeP.renderOrder=1;
  const cg=new T.IcosahedronGeometry(1,1);{const p=cg.attributes.position;for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i),k=.65+.7*n3(v.x*2+9,v.y*2,v.z*2);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}cg.computeVertexNormals()}
  chunkI=new T.InstancedMesh(cg,new T.ShaderMaterial({uniforms:{uMoon:UN.uMoon,uMoonC:UN.uMoonC,uAmb:UN.uAmb},vertexShader:'varying vec3 vN,vC,vQ;void main(){vC=instanceColor;vQ=position;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:NOISE+'varying vec3 vN,vC,vQ;uniform vec3 uMoon,uMoonC,uAmb;void main(){float n=vn(vQ*3.5+vC.g*30.);vec3 c=vec3(.07,.055,.05)*(uAmb*2.+uMoonC*2.5*max(dot(vN,uMoon),0.)+.35*max(vN.z,0.));c+=vec3(3.2,.75,.12)*vC.r*smoothstep(.35,.75,n);gl_FragColor=vec4(c,1.);}'}),220);chunkI.setColorAt(0,new T.Color());chunkI.count=0;chunkI.frustumCulled=false;scene.add(chunkI);
  // lightning
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(new Float32Array(40*12*4*3),3));bg.setAttribute('aC',new T.BufferAttribute(new Float32Array(40*12*4*2),2));const ix=[];for(let i=0;i<40*12;i++){const v=i*4;ix.push(v,v+1,v+2,v+1,v+3,v+2)}bg.setIndex(ix);
  boltM=new T.Mesh(bg,FX('attribute vec2 aC;varying vec2 vC;void main(){vC=aC;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}','varying vec2 vC;void main(){float d=abs(vC.x);vec3 c=vec3(1.5,.14,.22)*exp(-d*3.6)+vec3(3.,2.4,2.5)*smoothstep(.22,.0,d);gl_FragColor=vec4(c*vC.y*smoothstep(1.,.7,d),1.);}',{}));boltM.frustumCulled=false;scene.add(boltM);
  // town barrier
  const sg=new T.SphereGeometry(1,48,24,0,Math.PI*2,0,Math.PI/2);shield=new T.Mesh(sg,FX('varying vec3 vN,vP,vQ;void main(){vQ=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*(normal/vec3(30.*30.,13.*13.,30.*30.)));gl_Position=projectionMatrix*viewMatrix*w;}',`varying vec3 vN,vP,vQ;uniform float uT,uTown;uniform vec4 uHit;
   float hex(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(mod(p,1.)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
   void main(){if(vP.z<-31.)discard;float f=pow(1.-abs(dot(normalize(cameraPosition-vP),normalize(vN))),2.5);vec2 q=vec2(atan(vQ.x,vQ.z)*14.,vQ.y*12.);float h=smoothstep(.10,.0,hex(q));float hd=distance(vP,uHit.xyz);float w=exp(-pow((hd-uHit.w*22.)*.5,2.))*exp(-uHit.w*1.7)*step(uHit.w,2.5);vec3 c=mix(vec3(1.6,.18,.12),vec3(1.,.72,.30),smoothstep(.15,.7,uTown));float base=f*.055+h*(.007+.035*f)*(.6+.4*sin(vP.y*1.2-uT*1.6));gl_FragColor=vec4(c*(base*(.35+.65*uTown)+w*(.25+h*1.6))*smoothstep(0.,1.5,vP.y+.6),1.);}`,{uT:UN.uT,uTown:{value:1},uHit:{value:new T.Vector4(0,0,0,9)}},{side:T.FrontSide}));shield.scale.set(30,13,30);shield.position.set(0,0,-32);scene.add(shield);
  const ag=new T.PlaneGeometry(1,1,44,1);
  for(let i=0;i<14;i++){const m=new T.Mesh(ag,FX(`uniform vec4 uA;uniform float uTilt;varying vec2 vU;void main(){vU=uv;float a=mix(uA.x,uA.y,uv.x);float r=mix(uA.z-uA.w*(.25+.75*sin(uv.x*3.14159)),uA.z,uv.y);vec3 p=vec3(cos(a)*r,sin(a)*r,0.);float c=cos(uTilt),s=sin(uTilt);p=vec3(p.x,p.y*c,p.y*s);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,`varying vec2 vU;uniform vec3 uC;uniform float uO,uT;void main(){float n=vn(vec3(vU.x*30.-uT*20.,vU.y*5.,1.));float e=smoothstep(.80,.97,vU.y)*smoothstep(1.,.985,vU.y);float b=pow(vU.y,2.4)*(.55+.6*n);float t=smoothstep(0.,.45,vU.x)*smoothstep(1.,.93,vU.x);gl_FragColor=vec4((uC*b*1.5+vec3(3.2)*e)*t*uO,1.);}`,{uA:{value:new T.Vector4()},uTilt:{value:0},uC:{value:new T.Color()},uO:{value:0},uT:UN.uT}));m.frustumCulled=false;m.visible=false;scene.add(m);fx.arcs.push(m)}
  const qg=new T.PlaneGeometry(2,2);const mk=(n,fs,un)=>[...Array(n)].map(()=>{const m=new T.Mesh(qg,FX(BV,fs,Object.assign({uT:UN.uT,uK:{value:1},uC:{value:new T.Color(1,1,1)},uSeed:{value:R(0,99)}},un?un():{})));m.visible=false;m.userData={t:9,l:1};scene.add(m);return m});
  fx.rings=mk(12,'varying vec2 vU;uniform float uK;uniform vec3 uC;void main(){float r=length(vU*2.-1.);float w=.16*(1.-uK)+.01;float R=.95*(1.-pow(1.-uK,3.));float d=(r-R)/w;float a=d<0.?exp(d*1.6):smoothstep(.35,0.,d);gl_FragColor=vec4(uC*a*(1.-uK)*(1.-uK)*.8,1.);}');
  fx.balls=mk(12,'varying vec2 vU;uniform float uK,uT,uSeed;uniform vec3 uC;void main(){vec2 p=vU*2.-1.;float r=length(p);float n=fbm(vec3(normalize(p+1e-4)*1.4+p*2.2,uSeed+uK*2.2));float R=.35+.60*(1.-pow(1.-uK,3.));float d=r/R+(n-.42)*1.5;float a=smoothstep(1.,.35,d);float h=smoothstep(1.,-.2,d)*(1.-uK);vec3 c=mix(vec3(1.2,.12,.02),mix(vec3(3.2,1.,.18),vec3(3.2,2.2,1.1),h),h*1.4)*uC*.72;gl_FragColor=vec4(c*a*pow(1.-uK,1.4),1.);}');
  fx.streaks=mk(14,'varying vec2 vU;uniform float uK;uniform vec3 uC;void main(){vec2 p=vU*2.-1.;float w=pow(max(1.-abs(p.x),0.),.8)*(1.-uK)+1e-3;float d=abs(p.y)/w;gl_FragColor=vec4((uC*exp(-d*4.)*1.6+vec3(4.)*smoothstep(.16,.0,d))*(1.-uK)*step(abs(p.x),.99),1.);}');
  fx.fires=[...Array(14)].map(()=>{const m=mkTrail();m.visible=false;scene.add(m);return m});
}
const spawnFx=(arr,x,y,z,s,l,c,rot=0,sy)=>{const m=arr.reduce((a,b)=>b.userData.t/b.userData.l>a.userData.t/a.userData.l?b:a);m.userData.t=0;m.userData.l=l;m.position.set(x,y,z);m.scale.set(s,sy||s,1);m.rotation.z=rot;if(c)m.material.uniforms.uC.value.copy(c);m.material.uniforms.uSeed.value=R(0,99);m.visible=true;return m};
const chunk=(x,y,n,sp,s)=>{for(let i=0;i<n;i++){if(fx.chunks.length>=220)fx.chunks.shift();const a=R(0,6.28),v=R(.2,1)*sp;fx.chunks.push({p:V(x+R(-.2,.2),y+R(-.2,.2),R(-.3,.3)),v:V(Math.cos(a)*v,Math.sin(a)*v+sp*.25,R(-.7,.45)*sp),r:V(R(0,6),R(0,6),0),w:V(R(-9,9),R(-9,9),0),s:s*R(.35,1),t:0,l:R(.9,1.9)})}};
const puff=(x,y,z,n,s,c=.05)=>{for(let i=0;i<n;i++){if(fx.smoke.length>=160)fx.smoke.shift();fx.smoke.push({x:x+R(-.5,.5)*s,y:y+R(-.2,.5)*s,z:z+R(-.5,.3)*s,vx:R(-.6,.6),vy:R(.4,1.3),s:s*R(.8,1.6),t:0,l:R(1.2,2.6),c})}};
const tick=(arr,dt)=>{for(const m of arr){if(!m.visible)continue;const u=m.userData;u.t+=dt;const k=u.t/u.l;m.material.uniforms.uK.value=Math.min(1,k);if(k>=1)m.visible=false}};

/* ---------- stages ---------- */
const CFG={
 village:{fog:.0105,cl:.55,amb:0x33406e,moon:0xffe9c4,ml:0xaec4ff,ground:[0x4a4436,0x5a523c],leaf:0x1d3324,exp:1.12,tint:[1.02,1,1.04]},
 bamboo:{fog:.019,cl:.45,amb:0x24483c,moon:0xe8ffe6,ml:0xb4ffd8,ground:[0x1c2a1c,0x2c3a22],leaf:0x1f4a2a,exp:1.15,tint:[.95,1.06,1]},
 pass:{fog:.0095,cl:.75,amb:0x3a3566,moon:0xffd9b0,ml:0xc9b8ff,ground:[0x2f3a26,0x5a4a34],leaf:0x24381f,exp:1.1,tint:[1.05,1,1.05]},
 castle:{fog:.0100,cl:.6,amb:0x38406c,moon:0xffe6b8,ml:0xb4c4ff,ground:[0x4a4640,0x5c5448],leaf:0x1d2f22,exp:1.12,tint:[1.05,1,1]},
 snow:{fog:.0125,cl:.35,amb:0x4c5e8c,moon:0xf2f6ff,ml:0xcfe0ff,ground:[0xb9c8e4,0xe6eefb],leaf:0x33463f,exp:.95,tint:[.94,1,1.1],aur:1},
 volcano:{fog:.0135,cl:.95,amb:0x5a2a26,moon:0xff8a5a,ml:0xff9a70,ground:[0x1c1413,0x2e2020],leaf:0x1a1512,exp:1.1,tint:[1.1,.96,.9]},
 keep:{fog:.0105,cl:.85,amb:0x40284e,moon:0xff5a48,ml:0xff8a8a,ground:[0x34303a,0x4a4248],leaf:0x1c1a24,exp:1.12,tint:[1.08,.96,1.02]}
};
function inst(g,m,list,shadow=true){const o=new T.InstancedMesh(g,m,Math.max(1,list.length));list.forEach((a,i)=>o.setMatrixAt(i,a));o.count=list.length;o.frustumCulled=false;o.castShadow=shadow;o.receiveShadow=true;world.add(o);return o}
function gate(b,c){for(const s of[1,-1])put(b,cyl(.28,.34,6.2,14),M(s*2.6,3.1,0,0,0,s*.035),c);const k=roofG(8.2,1,.01,0,24,2,0);put(b,box(8.0,.42,.62),M(0,6.35,0),c);for(const s of[1,-1])put(b,box(1.2,.42,.62),M(s*4.3,6.47,0,0,0,s*.20),c);put(b,box(8.6,.16,.8),M(0,6.66,0),0x1a1418);put(b,box(6.3,.32,.4),M(0,5.1,0),c);put(b,box(.5,.9,.3),M(0,5.7,.05),0x2a2024)}
function castleB(b,s,lit){const st=0x4a4a55,wa=0xd9d6cc,ro=0x39435a;const base=(w,h,d,y)=>{const g=new T.CylinderGeometry(w*.707*.82,w*.707,h,4,5,true);const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=(p.getY(i)/h+.5);const q=1-.18*Math.pow(k,.6)+.18*k;p.setX(i,p.getX(i)*q);p.setZ(i,p.getZ(i)*q)}g.computeVertexNormals();put(b,g,M(0,(y+h/2)*s,0,0,Math.PI/4,0,s,s,s*d/w),(x,yy,z)=>lin(st).multiplyScalar(.6+.7*h3(Math.floor(x*1.6),Math.floor(yy*1.9),Math.floor(z*1.6))))};
  base(13,3.6,11,0);let y=3.6;[[8.8,7.4,2.3],[7.2,6,2.0],[5.6,4.7,1.8],[4.1,3.4,1.6]].forEach(([w,d,h],i)=>{put(b,box(w*s,h*s,d*s),M(0,(y+h/2)*s,0),wa);put(b,box((w+.1)*s,.5*s,(d+.1)*s),M(0,(y+.25)*s,0),0x2a2430);const n=Math.round(w/1.1);for(let q=0;q<n;q++)lit.push([(q-(n-1)/2)*1.05*s,(y+h*.62)*s,(d/2+.03)*s,.34*s,.55*s]);y+=h;put(b,roofG((w+2.6)*s,(d+2.6)*s,(i===3?2.3:1.35)*s,i===3?.5:.62,24,18,.35),M(0,(y-.12)*s,0),ro);if(i===1||i===2)put(b,new T.ConeGeometry(1.3*s,1.1*s,4),M(0,(y+.55)*s,(d/2+.55)*s,0,Math.PI/4,0,1,1,.7),ro);y+=i===3?1.1:.55});
  for(const q of[1,-1])put(b,new T.ConeGeometry(.14*s,.8*s,8),M(q*1.6*s,(y+1.2)*s,0,0,0,q*-.4),0xd8ac45)}
function buildStage(name){
  if(world){scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose&&o.dispose()})}
  world=new T.Group();scene.add(world);seed=1234;const c=CFG[name],st=stage;const S=sky.material.uniforms;
  S.uA.value.copy(lin(st.sky[0]));S.uB.value.copy(lin(st.sky[1])).multiplyScalar(1.15);S.uC.value.copy(lin(st.sky[2])).multiplyScalar(1.25);S.uMC.value.copy(lin(c.moon));S.uCl.value=c.cl;S.uAur.value=c.aur||0;
  const fc=lin(st.sky[2]).multiplyScalar(.85).lerp(lin(st.sky[1]),.45);scene.fog=new T.FogExp2(fc.getHex(),c.fog);scene.fog.color.copy(fc);
  lights.moon.color.copy(lin(c.ml));lights.hemi.color.copy(lin(c.amb));lights.hemi.groundColor.copy(lin(c.ground[0]).multiplyScalar(.5));UN.uMoonC.value.copy(lin(c.ml));UN.uAmb.value.copy(lin(c.amb));GFX.grade=c;
  const snowy=name==='snow',flat=(x,z)=>ss(10,30,Math.abs(x)+(z<-48?(-48-z)*.8:0));
  const terr=(x,z)=>{let h=(fbm(x*.09+3,z*.09,1,4)-.47)*(.7+(name==='pass'?13:name==='volcano'||snowy?9:5)*flat(x,z));if(name==='village'&&z<-34)h-=ss(-34,-44,z)*2.4;return z>-6?h*.12:h};
  // terrain
  {const g=new T.PlaneGeometry(190,136,96,68),p=g.attributes.position,col=new Float32Array(p.count*3),a=lin(c.ground[0]),b=lin(c.ground[1]);g.rotateX(-Math.PI/2);g.translate(0,0,-50);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=terr(x,z);p.setY(i,y-.02);const k=clamp(fbm(x*.35,z*.35,5)*1.5-.2),road=ss(1.9,1.2,Math.abs(x+Math.sin(z*.12)*1.2))*.6;const q=a.clone().lerp(b,clamp(k+road)).multiplyScalar(snowy?.8:.5);col.set([q.r,q.g,q.b],i*3)}g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)*.22,p.getZ(i)*.22);
   const m=new T.Mesh(g,name==='volcano'?mats.lavaGround:snowy?mats.snow:mats.ground);m.receiveShadow=true;world.add(m)}
  // mountains
  for(let l=0;l<2;l++){const g=new T.PlaneGeometry(420,1,120,14),p=g.attributes.position,col=new Float32Array(p.count*3),z0=-118-l*46,amp=(name==='pass'?34:snowy?46:name==='volcano'?20:20)*(1+l*.55);for(let i=0;i<p.count;i++){const x=p.getX(i),k=p.getY(i)+.5;let r=1-Math.abs(2*fbm(x*.018+l*7+(snowy?3:0),1.5,l,4)-1);r=Math.pow(r,2.2)*amp+3;const j=(fbm(x*.09,k*4,l*3,3)-.45);const y=k*r*(1+j*.35*(1-k));p.setXYZ(i,x,y-4,z0-k*22+j*16*(1-k));const sn=snowy||name==='pass'?ss(.45,.75,y/amp+j*.5):0;const q=lin(name==='volcano'?0x1c1210:0x20283e).lerp(lin(0xdfe8fb),sn*(snowy?1:.6));col.set([q.r,q.g,q.b],i*3)}g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();world.add(new T.Mesh(g,mats.far))}
  // houses
  const hs=[],hu=[],hr=[];GFX.houses=[];const cfg={village:[-10,-31,7,.62],bamboo:[-12,-44,13,.35],pass:[-11,-40,15,.35],castle:[-10,-66,5.7,.86],snow:[-12,-50,10,.5],volcano:[-10,-52,8.5,.55],keep:[-10,-34,6.6,.7]}[name];
  for(let z=cfg[0];z>cfg[1];z-=cfg[2]*.92)for(let x=-34+z*.2;x<=34-z*.2;x+=cfg[2]){const jx=x+rnd(-1.1,1.1),jz=z+rnd(-1.3,1.3);if(rnd()>cfg[3]||Math.abs(jx+Math.sin(jz*.12)*1.2)<3.1)continue;const s=rnd(.8,1.12),ry=[0,0,Math.PI/2][Math.floor(rnd(0,3))]+rnd(-.12,.12),m=M(jx,terr(jx,jz)-.05,jz,0,ry,0,s*rnd(.95,1.25),s,s);(rnd()<.82?hs:hu).push(m);hr.push(m);GFX.houses.push([jx,terr(jx,jz),jz])}
  const bodyG=(()=>{const b=bag();put(b,box(4.2,2.1,3.4),M(0,1.2,0),0xffffff);return geo(b)})(),wood=(()=>{const b=bag();put(b,box(4.9,.16,4.1),M(0,.16,0),0x4a3422);for(const x of[-2.1,-.7,.7,2.1])for(const z of[1.72,-1.72])put(b,box(.13,2.1,.13),M(x,1.2,z),0x2c1e14);put(b,box(4.5,.14,.14),M(0,2.2,1.72),0x2c1e14);put(b,box(4.5,.14,.14),M(0,2.2,-1.72),0x2c1e14);return geo(b)})();
  const rg=(()=>{const b=bag();put(b,roofG(6.2,5.4,1.75,.5),M(0,2.12,0),snowy?0xe9f0ff:name==='pass'||name==='bamboo'?0x5a4630:0x39425c);put(b,box(3.1,.20,.30),M(0,3.87,0),snowy?0xf4f8ff:0x222838);return geo(b)})();
  inst(bodyG,mats.houseLit,hs);inst(bodyG.clone(),mats.house,hu);inst(wood,mats.vc,hr);inst(rg,snowy?mats.vc:mats.roof,hr);
  // lantern glows
  {const n=Math.min(140,hs.length*2+14),g=new T.BufferGeometry(),P=[],Z=[],C=[];for(let i=0;i<n;i++){const h=hs.length?hs[i%hs.length].elements:[0,0,0,0,0,0,0,0,0,0,0,0,rnd(-20,20),0,rnd(-40,-10)];const x=h[12]+rnd(-2.6,2.6),z=h[14]+rnd(1.8,2.8);P.push(x,terr(x,z)+rnd(1.1,1.7),z);Z.push(rnd(.7,1.5));const q=lin(rnd()<.75?0xffa040:0xff5a30);C.push(q.r,q.g,q.b,rnd(.35,.8))}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aS',new T.Float32BufferAttribute(Z,1));g.setAttribute('aC',new T.Float32BufferAttribute(C,4));const m=new T.Points(g,partP.material);m.frustumCulled=false;world.add(m);GFX.lant=m}
  // trees
  const pines=[],pn={village:26,bamboo:0,pass:110,castle:34,snow:80,volcano:0,keep:26}[name];for(let i=0;i<pn;i++){const z=rnd(-7,-88),x=(rnd()<.5?-1:1)*rnd(name==='pass'?5:9,30-z*.35);pines.push(M(x,terr(x,z)-.1,z,0,rnd(0,6),rnd(-.06,.06),rnd(.8,1.6)))}
  if(pines.length){const b=bag();put(b,cyl(.10,.20,3.4,8),M(0,1.7,0,0,0,.05),0x2e2018);for(let k=0;k<7;k++){const a=k*2.4,y=1.5+k*.42,r=.95-k*.10,g=sph(1,12,7),p=g.attributes.position;for(let i=0;i<p.count;i++){const q=.75+.6*n3(p.getX(i)*3+k,p.getY(i)*3,p.getZ(i)*3);p.setXYZ(i,p.getX(i)*q,p.getY(i)*q,p.getZ(i)*q)}g.computeVertexNormals();put(b,g,M(Math.cos(a)*r*.6,y,Math.sin(a)*r*.6,0,0,0,r,.24,r),(x,yy)=>lin(c.leaf).multiplyScalar(.7+.6*clamp(yy)).lerp(lin(0xe6eefc),snowy?ss(.0,.5,yy)*.9:0))}inst(geo(b),mats.vc,pines)}
  if(name==='bamboo'){const l=[],lf=[];for(let i=0;i<330;i++){const z=rnd(-4.5,-58),x=(rnd()<.5?-1:1)*rnd(z>-14?3.6:1.8,17-z*.42),h=rnd(.8,1.35);l.push(M(x,-.2,z,rnd(-.05,.05),rnd(0,6),rnd(-.07,.07),h));for(let q=0;q<2;q++)lf.push(M(x+rnd(-.8,.8),rnd(6,13)*h,z+rnd(-.6,.6),rnd(-.3,.3),rnd(0,3),rnd(-.4,.4),rnd(1.6,3)))}const b=bag();for(let k=0;k<12;k++){put(b,cyl(.085-k*.004,.09-k*.004,1.16,8,1,true),M(0,k*1.18+.58,0),0x3f7a45);put(b,cyl(.10-k*.004,.10-k*.004,.05,8),M(0,k*1.18+1.17,0),0xa5bf80)}inst(geo(b),mats.vc,l);const p=bag();put(p,new T.PlaneGeometry(1,1),M(),0xffffff);put(p,new T.PlaneGeometry(1,1),M(0,0,0,0,1.57),0xffffff);inst(geo(p),mats.leaf,lf,false)}
  // landmarks
  const lit=[],lb=bag();
  if(name==='village'){const g=bag();gate(g,0xb8301f);const m=new T.Mesh(geo(g),mats.vc);m.position.set(2.4,-1.5,-47);m.scale.setScalar(1.25);m.castShadow=true;world.add(m);
   const w=new T.Mesh(new T.PlaneGeometry(420,190,1,1),new T.ShaderMaterial({uniforms:{uT:UN.uT,uM:UN.uMoon,uMC:S.uMC,uA:S.uB,uC:S.uC},vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:NOISE+`varying vec3 vP;uniform float uT;uniform vec3 uM,uMC,uA,uC;void main(){vec3 v=normalize(vP-cameraPosition);float d=distance(vP,cameraPosition);vec2 q=vP.xz;float a=vn(vec3(q.x*.7,q.y*1.4+uT*.8,uT*.5)),b=vn(vec3(q.x*1.9-uT*.5,q.y*3.6,uT*.8+4.));float k=.22;vec3 n=normalize(vec3((a-.5)*k+(b-.5)*k,1.,(a-.5)*k*1.4+(b-.5)*k));vec3 r=reflect(v,n);r.y=abs(r.y);float f=.04+.96*pow(1.-max(dot(-v,n),0.),5.);vec3 c=mix(vec3(.004,.010,.022),mix(uC,uA,smoothstep(0.,.4,r.y))*1.1,clamp(f,0.,1.));float s=max(dot(r,uM),0.);c+=uMC*(pow(s,260.)*7.+pow(s,38.)*.35);float foam=smoothstep(.62,.75,vn(vec3(q.x*.8,q.y*2.+uT*.5,1.)))*smoothstep(-44.,-37.5,vP.z);c+=foam*.10;gl_FragColor=vec4(mix(c,uC,1.-exp(-d*d*.00006)),1.);}`}));w.rotation.x=-Math.PI/2;w.position.set(0,-.85,-132);world.add(w);
   const bt=[];for(let i=0;i<7;i++)bt.push(M(rnd(-26,26),-.75,rnd(-41,-56),0,rnd(0,6),0,rnd(.8,1.2)));const bb=bag(),hg=sph(1,16,8);{const p=hg.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,p.getY(i)*.1);hg.computeVertexNormals()}put(bb,hg,M(0,.35,0,0,0,0,2.2,.55,.6),0x4a3524);put(bb,cyl(.05,.05,3,6),M(.2,1.8,0),0x3a2a1c);inst(geo(bb),mats.vc,bt)}
  if(name==='castle')castleB(lb,1.15,lit);if(name==='keep')castleB(lb,1.75,lit);
  if(name==='castle'||name==='keep'){const m=new T.Mesh(geo(lb),mats.vc);const P=name==='keep'?[0,0,-50]:[3.5,.4,-74];m.position.set(...P);m.castShadow=m.receiveShadow=true;world.add(m);const g=bag();for(const l of lit)put(g,new T.PlaneGeometry(l[3],l[4]),M(l[0],l[1],l[2]),0xffb45a);const w=new T.Mesh(geo(g),mats.win);w.position.copy(m.position);world.add(w)}
  if(name==='snow'){const b=bag(),s=1.25;let y=.6;put(b,box(6.4*s,.6*s,6.4*s),M(0,.3*s,0),0x555a68);for(let k=0;k<5;k++){const w=4.2-k*.55;put(b,box(w*s,1.7*s,w*s),M(0,(y+.85)*s,0),0x8a2c22);put(b,box((w+.7)*s,.12*s,(w+.7)*s),M(0,(y+.25)*s,0),0x3a1a14);lit.push([0,(y+1)*s,(w/2+.02)*s,.7*s,1.0*s]);y+=1.7;put(b,roofG((w+3.1)*s,(w+3.1)*s,1.0*s,.02,18,18,.4),M(0,(y-.08)*s,0),0xe9f0ff);y+=.42}put(b,cyl(.05*s,.09*s,3*s,8),M(0,(y+1.8)*s,0),0xc79a45);for(let k=0;k<6;k++)put(b,new T.TorusGeometry((.32-k*.03)*s,.04*s,6,16),M(0,(y+1.1+k*.26)*s,0,1.57),0xc79a45);const m=new T.Mesh(geo(b),mats.vc);m.position.set(5.2,terr(5.2,-36),-36);m.castShadow=m.receiveShadow=true;world.add(m);const g=bag();for(const l of lit)put(g,new T.PlaneGeometry(l[3],l[4]),M(l[0],l[1],l[2]),0xffb45a);const w=new T.Mesh(geo(g),mats.win);w.position.copy(m.position);world.add(w)}
  if(name==='volcano'){const g=new T.CylinderGeometry(9,74,46,96,30,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/46+.5,a=Math.atan2(p.getZ(i),p.getX(i)),q=Math.pow(1-y,1.45)*66+9,j=1+(fbm(Math.cos(a)*4+2,Math.sin(a)*4,y*3,4)-.47)*.55*(1-y*.5);p.setXYZ(i,Math.cos(a)*q*j,y*46+(y>.96?(n3(a*4,1,1)-.5)*4:0),Math.sin(a)*q*j*.6)}g.computeVertexNormals();const m=new T.Mesh(g,mats.volcano);m.position.set(1,-3,-112);world.add(m);
   const f=mkTrail();f.scale.set(34,46,1);f.position.set(1,41,-116);f.material.uniforms.uA.value=.55;world.add(f)}
  // mist layers
  for(let i=0;i<7;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),mats.mist.clone());m.material.uniforms.uT=UN.uT;m.material.uniforms.uC.value=fc.clone().multiplyScalar(name==='bamboo'?1.1:.7);m.material.uniforms.uSeed.value=i*7.3;const z=-13-i*9;m.position.set(0,2.4+i*.35,z);m.scale.set(90+i*22,8+i*1.6,1);m.renderOrder=1;world.add(m)}
  // drifting particles
  {const kind={village:0,bamboo:1,pass:2,castle:2,snow:3,volcano:4,keep:4}[name],n=[70,90,110,110,420,220,160][['village','bamboo','pass','castle','snow','volcano','keep'].indexOf(name)],P=[],q=[];for(let i=0;i<n;i++){P.push(rnd(-1,1),rnd(),rnd(-22,6));q.push(rnd(),rnd(),rnd())}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aQ',new T.Float32BufferAttribute(q,3));
   GFX.amb=new T.Points(g,FX(`attribute vec3 aQ;uniform float uT,uPx,uK;uniform vec2 uCam;varying float vA;varying vec3 vC;void main(){vec3 p=position;float fall=uK<.5?0.:uK<1.5?0.:uK<2.5?-.7:uK<3.5?-1.3:.9;float hh=20.;p.x*=15.+abs(p.z)*.6;p.y=mod(p.y*hh+uT*fall*(.6+aQ.x)-uCam.y+6.,hh)+uCam.y-6.;p.x+=sin(uT*(.5+aQ.y)+aQ.z*20.)*(uK<1.5?1.4:.8);if(uK<1.5)p.y+=sin(uT*.8+aQ.x*30.)*.7;
    vec4 m=modelViewMatrix*vec4(p,1.);float s=uK<1.5?.16:uK<2.5?.11:uK<3.5?.10:.09;gl_PointSize=min(s*(.6+aQ.y)*uPx/-m.z,60.);vA=uK<1.5?pow(.5+.5*sin(uT*(1.+aQ.x*2.)+aQ.z*40.),3.)*1.6:uK<2.5?.55:uK<3.5?.75:.9+.6*sin(uT*6.+aQ.x*50.);vC=uK<.5?vec3(1.,.75,.3):uK<1.5?vec3(.7,1.3,.3):uK<2.5?vec3(1.,.55,.68):uK<3.5?vec3(.75,.85,1.1):vec3(2.4,.6,.12);gl_Position=projectionMatrix*m;}`,'varying float vA;varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*vA*smoothstep(1.,.1,r),1.);}',{uT:UN.uT,uPx:UN.uPx,uK:{value:kind},uCam:{value:new T.Vector2()}}));GFX.amb.frustumCulled=false;world.add(GFX.amb)}
  ren.compile(scene,cam);lights.moon.shadow.needsUpdate=true;GFX.shN=2;
}
function buildMats(){
  const nT=normalTex(256,tile((x,y)=>fbm(x,y,1,5),14),7),nS=normalTex(256,tile((x,y)=>fbm(x,y,3,3),7),2.4),nR=normalTex(64,(u)=>Math.abs(Math.sin(u*Math.PI*2)),1.6);
  const shoji=(lit)=>tex(256,128,(x,w,h)=>{x.fillStyle=lit?'#c9b692':'#8d8474';x.fillRect(0,0,w,h);x.fillStyle='#3a2a1c';x.fillRect(0,h*.74,w,h*.26);for(let i=0;i<4;i++){const a=i*64+8;x.fillStyle=lit?'#ffe2a8':'#6f6a60';x.fillRect(a,14,48,78);x.fillStyle='#33241a';for(let k=0;k<=4;k++)x.fillRect(a+k*12-1,14,2,78);for(let k=0;k<=5;k++)x.fillRect(a,14+k*15.6-1,48,2)}});
  const em=tex(256,128,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);for(let i=0;i<4;i++){if(i===2)continue;const a=i*64+8,g=x.createRadialGradient(a+24,60,4,a+24,54,48);g.addColorStop(0,'#ffc46a');g.addColorStop(1,'#a8501a');x.fillStyle=g;x.fillRect(a,14,48,78);x.fillStyle='#000';for(let k=0;k<=4;k++)x.fillRect(a+k*12-1,14,2,78);for(let k=0;k<=5;k++)x.fillRect(a,14+k*15.6-1,48,2)}});
  const leaf=tex(128,128,(x)=>{x.clearRect(0,0,128,128);for(let i=0;i<46;i++){x.save();x.translate(64+R(-34,34),64+R(-34,34));x.rotate(R(0,6.28));x.fillStyle=['#2f6b36','#3f8444','#24542c'][i%3];x.beginPath();x.ellipse(0,0,17,2.6,0,0,7);x.fill();x.restore()}});
  const std=o=>new T.MeshStandardMaterial(Object.assign({roughness:.9,metalness:0,vertexColors:true},o));const rim=lin(0xa8bcff).multiplyScalar(.42);
  mats={ground:std({normalMap:nT,normalScale:new T.Vector2(.9,.9)}),snow:std({normalMap:nS,roughness:.62}),far:std({flatShading:false}),vc:std({roughness:.8,side:T.DoubleSide}),roof:std({roughness:.46,metalness:.15,normalMap:nR,normalScale:new T.Vector2(1.2,0),side:T.DoubleSide}),
   houseLit:std({map:shoji(true),emissive:new T.Color(1,1,1),emissiveMap:em,emissiveIntensity:1.7}),house:std({map:shoji(false)}),leaf:std({map:leaf,alphaTest:.4,side:T.DoubleSide,roughness:.7}),win:new T.MeshBasicMaterial({color:new T.Color(2.6,1.35,.42),side:T.DoubleSide}),
   hero:rimMat({side:T.DoubleSide},rim),scarf:rimMat({side:T.DoubleSide,color:lin(0xe0162c),emissive:lin(0x6a0410),emissiveIntensity:.7},lin(0xff5060).multiplyScalar(.5)),blade:new T.MeshStandardMaterial({color:0xdfe6f5,roughness:.18,metalness:.55,emissive:new T.Color(.1,.1,.1)}),
   mist:FX(BV,'varying vec2 vU;uniform float uT,uSeed;uniform vec3 uC;void main(){vec2 p=vU;float n=fbm(vec3(p.x*7.+uT*.03+uSeed,p.y*2.,uSeed+uT*.04));float a=smoothstep(.34,.72,n)*sin(p.y*3.14159)*smoothstep(0.,.1,p.x)*smoothstep(1.,.9,p.x);gl_FragColor=vec4(uC*a*.55,1.);}',{uT:UN.uT,uSeed:{value:0},uC:{value:new T.Color()}})};
  const lava=(m,mode)=>{m.onBeforeCompile=s=>{s.uniforms.uT=UN.uT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;uniform float uT;'+NOISE).replace('#include <emissivemap_fragment>',mode?`{vec3 q=vWp*vec3(.13,.05,.13);float a=atan(vWp.x-1.,vWp.z+112.+30.);float r=1.-abs(2.*vn(vec3(a*3.2+vn(q*3.)*1.3,vWp.y*.035,3.))-1.);float l=pow(r,14.)*smoothstep(-2.,40.,vWp.y+8.);totalEmissiveRadiance+=vec3(5.,.9,.12)*l*(.7+.5*vn(vec3(a*20.,vWp.y*.6+uT*1.2,1.)))+vec3(2.6,.4,.05)*smoothstep(38.,43.,vWp.y);}`:`{float r=1.-abs(2.*fbm(vec3(vWp.xz*.42,2.))*1.07-1.);float l=pow(r,18.)*smoothstep(-4.,-9.,vWp.z);totalEmissiveRadiance+=vec3(3.6,.6,.07)*l*(.7+.4*sin(uT*1.5+vWp.x));}`)};return m};
  mats.lavaGround=lava(std({normalMap:nT}),0);mats.volcano=lava(std({color:lin(0x2a1a18),vertexColors:false}),1);
}
let lights;
function buildLights(){const m=new T.DirectionalLight(0xffffff,2.3);m.castShadow=true;m.shadow.mapSize.set(2048,2048);const c=m.shadow.camera;c.left=-48;c.right=48;c.top=46;c.bottom=-46;c.near=5;c.far=190;m.shadow.bias=-.0012;m.shadow.normalBias=.08;m.target.position.set(0,0,-36);scene.add(m,m.target);m.shadow.autoUpdate=false;
  const h=new T.HemisphereLight(0xffffff,0x222222,1.5);const f=new T.DirectionalLight(lin(0xffd9b8),.95);f.position.set(-.5,.7,1);scene.add(h,f);const p=[0,1,2].map(()=>{const l=new T.PointLight(lin(0xff7a30),0,26,1.7);scene.add(l);return l});lights={moon:m,hemi:h,fill:f,p}}

/* ---------- post ---------- */
let quad,qs,qc,pm,chain=[];
function buildPost(){qs=new T.Scene();qc=new T.OrthographicCamera(-1,1,1,-1,0,1);const v='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';const m=(f,u)=>new T.ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
  pm={down:m('varying vec2 vU;uniform sampler2D tA;uniform vec2 uP;uniform float uTh;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 c=min(texture2D(tA,vU+o*uP).rgb,vec3(12.));if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-uTh,0.)/max(l,1e-4);}float k=1./(1.+max(c.r,max(c.g,c.b))*uTh);s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}',{tA:{value:null},uP:{value:new T.Vector2()},uTh:{value:0}}),
   up:m('varying vec2 vU;uniform sampler2D tA,tB;uniform vec2 uP;void main(){vec3 s=texture2D(tA,vU).rgb*4.;for(int i=0;i<8;i++){float a=float(i)*.7854;s+=texture2D(tA,vU+vec2(cos(a),sin(a))*uP*1.4).rgb*1.5;}gl_FragColor=vec4(texture2D(tB,vU).rgb+s/16.*.92,1.);}',{tA:{value:null},tB:{value:null},uP:{value:new T.Vector2()}}),
   out:m(`varying vec2 vU;uniform sampler2D tA,tB;uniform vec4 uR,uW;uniform vec3 uTint,uFl;uniform float uE,uT,uAsp,uHurt,uSat;
    vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 p=vU;if(uW.w>0.){vec2 d=(p-uW.xy)*vec2(uAsp,1.);float r=length(d),w=r-uW.z;p-=normalize(d+1e-5)/vec2(uAsp,1.)*exp(-w*w*220.)*.028*uW.w*sin(w*34.+1.5);}
     vec2 d=p-uR.xy;vec3 c;if(uR.z>.003){c=vec3(0.);for(int i=0;i<8;i++){vec2 q=p-d*uR.z*float(i)/8.;c+=vec3(texture2D(tA,q+d*uR.w).r,texture2D(tA,q).g,texture2D(tA,q-d*uR.w).b);}c/=8.;}else c=texture2D(tA,p).rgb;
     c+=texture2D(tB,p).rgb*.20;c*=uE*uTint;float l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,uSat);c=ac(c);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.35);
     vec2 v=(vU-.5)*vec2(min(uAsp,1.)*1.1,1.);float vg=dot(v,v);c*=1.-vg*1.0;c=mix(c,vec3(.55,.02,.05),uHurt*smoothstep(.06,.42,vg));c+=uFl;c+=(fract(sin(dot(gl_FragCoord.xy+mod(uT,7.)*31.,vec2(12.9898,78.233)))*43758.5)-.5)*.022;gl_FragColor=vec4(c,1.);}`,{tA:{value:null},tB:{value:null},uR:{value:new T.Vector4(.5,.5,0,0)},uW:{value:new T.Vector4(.5,.5,0,0)},uTint:{value:V(1,1,1)},uFl:{value:V(0,0,0)},uE:{value:1},uT:UN.uT,uAsp:{value:1},uHurt:{value:0},uSat:{value:1.12}})};
  quad=new T.Mesh(new T.PlaneGeometry(2,2),pm.out);quad.frustumCulled=false;qs.add(quad)}
function pass(m,t){quad.material=m;ren.setRenderTarget(t);ren.render(qs,qc)}
function targets(){const px=Math.min(dprMax,window.devicePixelRatio||1)*scale,w=Math.max(2,Math.round(W*px)),h=Math.max(2,Math.round(H*px));ren.setPixelRatio(1);ren.setSize(w,h,false);if(RT)RT.dispose();chain.forEach(c=>{c.a.dispose();c.b&&c.b.dispose()});chain=[];const type=hdr?T.HalfFloatType:T.UnsignedByteType,o={type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:true};
  const C=ren.capabilities.isWebGL2&&scale>.7?T.WebGLMultisampleRenderTarget:T.WebGLRenderTarget;RT=new C(w,h,o);let a=w,b=h;for(let i=0;i<5;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);chain.push({a:new T.WebGLRenderTarget(a,b,Object.assign({},o,{depthBuffer:false,stencilBuffer:false})),b:i<4?new T.WebGLRenderTarget(a,b,Object.assign({},o,{depthBuffer:false,stencilBuffer:false})):null,w:a,h:b})}GFX.px=[w,h]}
function post(){let src=RT.texture,sw=GFX.px[0],sh=GFX.px[1];for(let i=0;i<chain.length;i++){const u=pm.down.uniforms;u.tA.value=src;u.uP.value.set(.5/sw,.5/sh);u.uTh.value=i===0?.9:0;pass(pm.down,chain[i].a);src=chain[i].a.texture;sw=chain[i].w;sh=chain[i].h}
  for(let i=chain.length-2;i>=0;i--){const u=pm.up.uniforms;u.tA.value=src;u.tB.value=chain[i].a.texture;u.uP.value.set(1/chain[i+1].w,1/chain[i+1].h);pass(pm.up,chain[i].b);src=chain[i].b.texture}
  pm.out.uniforms.tA.value=RT.texture;pm.out.uniforms.tB.value=src;pass(pm.out,null)}

/* ---------- camera ---------- */
const C3={b:1,zc:.4,yaw:.5,fx:0,fy:1,cx:0,punch:0,ex:0};
function camera(S,dt,o){
  let b=0,zc=.5,yaw=0,fx=0,fy=0,k=4;const p=o.p;fx=X(p.x);fy=Y(p.y)+.35;
  if(o.mode==='title'){b=1;zc=o.port?.36:.62;yaw=.32+Math.sin(time*.16)*.20;fx+=o.port?0:-2.6;fy=o.port?1.55:1.9;k=1.6}
  else if(o.mode==='map'){b=.55;zc=.8;yaw=Math.sin(time*.12)*.12;fy=4;k=2}
  else if(S){const c=S.cine;if(S.hakiT>0){const u=1.4-S.hakiT;b=u<.65?.85:.0;zc=.42;yaw=u<.65?-.5*p.face*ss(0,.6,u):0;k=u<.65?9:7}else if(c&&c.t<c.d){b=.5;zc=.62;fx=X(c.x);fy=Y(c.y);yaw=.32*(c.s||1);k=6;c.t+=dt}
   else if(S.t<1.5&&S.wave===0){const u=ss(.25,1.45,S.t);b=1-u;zc=.38;yaw=.75*(1-u);k=S.t<.05?99:6}
   else if(S.ended3){b=.6;zc=.55;yaw=.3*Math.sin(time*.3);k=1.5}}
  const q=1-Math.exp(-dt*k);C3.b+=(b-C3.b)*q;C3.zc+=(zc-C3.zc)*q;C3.yaw+=(yaw-C3.yaw)*q;C3.fx+=(fx-C3.fx)*Math.min(1,q*1.6);C3.fy+=(fy-C3.fy)*Math.min(1,q*1.6);C3.ex+=((S?X(p.x)*.30:0)-C3.ex)*(1-Math.exp(-dt*3));C3.punch*=Math.exp(-dt*9);
  const camY=S?S.camY:0,z=lerp(1,C3.zc,C3.b)*(1-C3.punch*.06),hw=W/2/U*z,hh=H/2/U*z;let cx=lerp(0,C3.fx,C3.b)+C3.punch*.05*C3.fx,cy=lerp(Y(camY+H/2),C3.fy+hh*.12,C3.b);const sh=S?S.shake/U*.55:0;
  const t=time*31;const sx=(Math.sin(t*1.1)+Math.sin(t*1.93+2))*.5*sh,sy=(Math.sin(t*1.37+1)+Math.sin(t*2.1+4))*.5*sh;cx+=sx;cy+=sy;
  let ex=lerp(C3.ex,C3.fx,C3.b),ey=lerp(Y(camY+H*.70),C3.fy-.35,C3.b);const d=D*z;ey=Math.max(.35,ey);const n=1,f=600,s=n/d;
  cam.projectionMatrix.makePerspective((cx-hw-ex)*s,(cx+hw-ex)*s,(cy+hh-ey)*s,(cy-hh-ey)*s,n,f);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  const cs=Math.cos(C3.yaw),sn=Math.sin(C3.yaw),rx=ex-C3.fx;cam.position.set(C3.fx+rx*cs+d*sn,ey,-rx*sn+d*cs);cam.rotation.set(0,C3.yaw,0);cam.updateMatrixWorld(true);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  UN.uPx.value=cam.projectionMatrix.elements[0]*GFX.px[0]/2;sky.position.copy(cam.position);
  const hwt=W/2/U/D,vt=H*.70/U/D;const mo=UN.uMoon.value.set(hwt*(o.mode==='title'?.15:.52),vt*(o.mode==='title'?.62:.66),-1);sky.material.uniforms.uMR.value=Math.min(hwt*.26,vt*.17)*(o.mode==='title'?1.7:1);mo.normalize()
}
const _s=V();GFX.toScreen=(px,py)=>{_s.set(X(px),Y(py),0).project(cam);return[(_s.x+1)/2*W,(1-_s.y)/2*H]};
const uvOf=(x,y,z=0)=>{_s.set(x,y,z).project(cam);return[(_s.x+1)/2,(_s.y+1)/2]};

/* ---------- events from the game ---------- */
const POST={rad:0,ca:0,rx:.5,ry:.5,w:0,wr:0,wx:.5,wy:.5,hurt:0,fl:0,split:0,sx:0};
const col=(()=>{const c={};return h=>c[h]||(c[h]=lin(h))})();
const shock=(x,y,k)=>{const q=uvOf(x,y);POST.wx=q[0];POST.wy=q[1];POST.wr=.02;POST.w=k},blur=(x,y,k)=>{const q=uvOf(x,y);POST.rx=clamp(q[0]);POST.ry=clamp(q[1]);POST.rad=Math.max(POST.rad,k);POST.ca=Math.max(POST.ca,k*.035)};
function event(e){const x=X(e.x),y=Y(e.y);
  if(e.k==='kill'){const r=e.r/U,big=e.boss?1:clamp((e.r-12)/34);chunk(x,y,e.boss?60:8+Math.round(big*18),4+r*4,.08+r*.13);puff(x,y,-.3,e.boss?14:3+Math.round(big*4),r*1.4+.3);spawnFx(fx.balls,x,y,.2,r*(e.boss?4:2.6)+.4,e.boss?1.1:.5,new T.Color(1,1,1));spawnFx(fx.rings,x,y,.25,r*(e.boss?7:4)+.6,e.boss?.9:.45,lin(e.boss?0xff3a50:0xffa050).multiplyScalar(2.2));C3.punch=Math.max(C3.punch,e.boss?3:big*1.2);if(e.boss){shock(x,y,1.3);blur(x,y,.2);POST.fl=.25}else if(big>.5)shock(x,y,.6);
   if(e.src&&e.src._g){const g=e.src._g;for(const s of[1,-1]){const h=getM('half');h.m.geometry=g.m.geometry;h.m.quaternion.copy(g.m.quaternion);h.m.scale.copy(g.m.scale);h.m.position.copy(g.m.position);const u=h.m.material.uniforms;u.uBoss.value=e.boss?1:0;u.uSeed.value=g.m.material.uniforms.uSeed.value;u.uFlash.value=0;const a=e.ang===undefined?R(-.9,.9):e.ang,n=V(-Math.sin(a),Math.cos(a),.25).normalize(),ln=n.clone().applyQuaternion(g.m.quaternion.clone().invert());u.uCut.value.set(ln.x*s,ln.y*s,ln.z*s,.02);h.v=n.clone().multiplyScalar(-s*(1.6+r*1.2)).add(V(0,1.4,R(-1.5,-.3)));h.w=V(R(-1,1),R(-1,1),R(-2.4,2.4)*s);h.t=0;h.l=e.boss?2.6:1.5;h.s=g.m.scale.x}
     spawnFx(fx.streaks,x,y,.4,r*2.6+1,.28,lin(0xff3048).multiplyScalar(2),e.ang===undefined?R(-.9,.9):e.ang,.10+r*.10)}}
  else if(e.k==='hit'){spawnFx(fx.rings,x,y,.3,.8,.18,lin(0xffe0c0).multiplyScalar(.8));spawnFx(fx.streaks,x,y,.4,1.1,.14,lin(0xffc080).multiplyScalar(2),R(-1.4,1.4),.07);chunk(x,y,3,4,.06)}
  else if(e.k==='cut'){spawnFx(fx.streaks,x,y,.4,(e.w/U)*4.5+1.2,.34,lin(0xff3048).multiplyScalar(2.6),-(e.ang),.16);spawnFx(fx.rings,x,y,.3,1.6+e.w/U,.35,lin(0xffb060).multiplyScalar(2));chunk(x,y,12,6,.11);puff(x,y,-.3,3,.8);C3.punch=Math.max(C3.punch,e.boss?1.6:.7);if(e.boss){shock(x,y,.9);blur(x,y,.1)}}
  else if(e.k==='town'){const k=clamp(e.d/20,.4,2);spawnFx(fx.balls,x,.6,.2,1.6+k*2,.8,new T.Color(1,1,1));spawnFx(fx.rings,x,.5,.2,4+k*3,.7,lin(0xff8a40).multiplyScalar(2.4));chunk(x,.3,18+k*14|0,8,.16);puff(x,.4,-.5,8,1.8);shield.material.uniforms.uHit.value.set(x,.5,-2,0);shock(x,.5,.8*k);blur(x,.5,.05*k);C3.punch=Math.max(C3.punch,1.2*k)}
  else if(e.k==='hurt'){POST.hurt=.8;POST.ca=.014;blur(x,y,.05);C3.punch=1.5}
  else if(e.k==='graze'){blur(x,y,.09);spawnFx(fx.rings,x,y,.3,3.2,.5,lin(0x7ff4ff).multiplyScalar(2.2))}
  else if(e.k==='flame'){spawnFx(fx.balls,x,y,.1,e.r/U*1.15,.5,new T.Color(1.1,.7,.6));spawnFx(fx.rings,x,y,.2,e.r/U*1.2,.42,lin(0xff5a3a).multiplyScalar(2))}
  else if(e.k==='haki'){POST.split=1;POST.sx=clamp((x-cam.position.x)/D,-.2,.2);POST.fl=.4;shock(x,y,1.6);blur(x,y,.26);C3.punch=3.5;for(let i=0;i<3;i++)spawnFx(fx.rings,x,y,.2,8+i*6,.6+i*.25,lin(0xff3048).multiplyScalar(1.3))}
  else if(e.k==='power'){spawnFx(fx.rings,x,y,.2,5,.7,e.c.clone().multiplyScalar(3));blur(x,y,.2);C3.punch=2}
}

/* ---------- frame ---------- */
const dummy=new T.Object3D(),qa=new T.Quaternion(),ZA=V(0,0,1),tmpC=new T.Color();let moonKey='';
GFX.frame=(S,dt,o)=>{
  time+=dt;UN.uT.value=time%1000;if(o.stage!==stage){stage=o.stage;buildStage(stage.scene)}
  const p=o.p;hero.root.visible=true;camera(S,dt,o);
  const mk=UN.uMoon.value,key=(mk.x*20|0)+','+(mk.y*20|0);if(key!==moonKey||GFX.shN>0){moonKey=key;GFX.shN=Math.max(0,(GFX.shN||0)-1);lights.moon.position.set(mk.x*90,Math.max(38,mk.y*110),-36-80);lights.moon.shadow.needsUpdate=true}
  if(S&&S.ev){for(const e of S.ev)event(e);S.ev.length=0}
  const gdt=S?dt*(S.paused?0:Math.min(1,S.ts||1)):dt;
  poseHero(p,Math.max(gdt,1e-4),{title:!S,play:!!S&&S.running,haki:S?S.hakiT:0,mv:o.moves[p.atk||0],blade:o.blade,tier:o.tier,tierC:col(o.tierC)});
  hero.aura.position.set(hero.root.position.x,hero.root.position.y+1,-.25);const au=S?(S.hakiT>.7?1.5:p.gauge>=100?.85:0)+(S.rank>=4?.4:0):0,ua=hero.aura.material.uniforms.uA;ua.value+=(au-ua.value)*Math.min(1,dt*8);hero.aura.visible=ua.value>.01;hero.aura.scale.set(2.3+ua.value*.5,3.2+ua.value*.8,1);hero.aura.quaternion.copy(cam.quaternion);hero.aura.material.uniforms.uC.value.copy(o.tier?col(o.tierC):col('#ff2a3c'));
  // afterimages
  const gh=S&&p.ghosts?p.ghosts:[],gn=Math.min(24,Math.floor(gh.length/2));for(let i=0;i<gn;i++){const g=gh[i*2+1],a=1-(i+1)/(gn+1);dummy.position.set(X(g.x),Y(g.y)-.55,-.12-i*.02);dummy.rotation.set(0,g.face*1.05,-g.lean*1.1);dummy.scale.setScalar(1.2);dummy.updateMatrix();hero.ghost.setMatrixAt(i,dummy.matrix);hero.ghost.setColorAt(i,tmpC.copy(o.tier?col(o.tierC):col('#e0263f')).multiplyScalar(a*a*(g.dash?1.1:.5)))}hero.ghost.count=gn;if(gn){hero.ghost.instanceMatrix.needsUpdate=true;hero.ghost.instanceColor.needsUpdate=true}
  // meteors
  for(const k of['rock','long'])for(const q of pool[k])q.keep=false;const hot=[];
  if(S){for(const m of S.meteors){let g=m._g;if(!g||!g.used||g.own!==m){g=m._g=getM('rock');g.own=m;g.m.geometry=rocks[Math.floor(Math.random()*6)];g.ax=V(R(-1,1),R(-1,1),R(-1,1)).normalize();g.a=R(0,6);g.m.material.uniforms.uSeed.value=R(0,40)}g.keep=true;const r=m.r/U;g.a+=m.vr*gdt*.9;g.m.position.set(X(m.x),Y(m.y),0);g.m.quaternion.setFromAxisAngle(g.ax,g.a);g.m.scale.setScalar(r*1.04);const u=g.m.material.uniforms;u.uFlash.value=m.flash>0?.10:0;u.uBoss.value=m.boss?1:0;u.uHeat.value=m.boss?1.3:1;
     const v=Math.max(60,m.vy),an=Math.atan2(m.vx,v);g.tr.position.set(X(m.x),Y(m.y)-r*.4,-.15);g.tr.rotation.z=an;g.tr.scale.set(r*(m.boss?3.4:3.1),r*(m.boss?5:4.4)+v/U*.45,1);g.tr.material.uniforms.uBoss.value=u.uBoss.value;g.tr.material.uniforms.uA.value=m.boss?1.1:.95;hot.push([m.r*(m.boss?2:1),X(m.x),Y(m.y),m.boss])}
   for(const m of S.longs){let g=m._g;if(!g||!g.used||g.own!==m){g=m._g=getM('long');g.own=m}g.keep=true;const u=g.m.material.uniforms,s0=m.s0||0,L0=m.L0||m.len;u.uS.value.set((s0-m.len/2)/U,(s0+m.len/2)/U,L0/2/U,m.w/2/U*1.15);u.uSeed.value=m.sd||(m.sd=R(1,40));u.uFlash.value=m.flash>0?.10:m.need>1&&m.hits>0?.10:0;u.uBoss.value=m.boss?1:0;u.uHeat.value=m.boss?1.3:1.05;g.m.position.set(X(m.x),Y(m.y),0);g.m.rotation.z=-m.ang;
     const a=m.ang,up=Math.sin(a)>0?-1:1,tx=m.x+Math.cos(a)*m.len*.36*up,ty=m.y+Math.sin(a)*m.len*.36*up;g.tr.position.set(X(tx),Y(ty),-.2);let ta=Math.atan2(-Math.sin(a)*up,Math.cos(a)*up)-Math.PI/2;g.tr.rotation.z=ta;g.tr.scale.set(m.w/U*3.4,m.len/U*.55+1.6,1);g.tr.material.uniforms.uBoss.value=u.uBoss.value;hot.push([m.len*.2,X(m.x),Y(m.y),m.boss])}}
  for(const k of['rock','long'])for(const q of pool[k]){q.m.visible=q.tr.visible=q.keep;if(!q.keep){q.used=false;q.own=null}}
  hot.sort((a,b)=>b[0]/(2+Math.abs(b[2]))-a[0]/(2+Math.abs(a[2])));lights.p.forEach((l,i)=>{const q=hot[i];if(q){l.position.set(q[1],Math.max(1.2,q[2]),1.4);l.color.copy(col(q[3]?'#ff3040':'#ff7a30'));l.intensity=clamp(q[0]/16,(.5),3.2)*(1.1+.2*Math.sin(time*17+i*2))}else l.intensity=0});if(S&&S.hakiT>0&&S.hakiT<.75){lights.p[0].position.set(X(p.x),Y(p.y)+2,3);lights.p[0].color.setRGB(1,.7,.6);lights.p[0].intensity=14*S.hakiT}
  for(const h of pool.half){if(!h.used)continue;h.t+=gdt;h.v.y-=9*gdt;h.m.position.addScaledVector(h.v,gdt);dummy.rotation.set(h.w.x*gdt,h.w.y*gdt,h.w.z*gdt);h.m.quaternion.premultiply(dummy.quaternion);const k=h.t/h.l;h.m.material.uniforms.uHeat.value=1.1*(1-k);h.m.scale.setScalar(h.s*(1-ss(.65,1,k)));h.m.visible=k<1;if(k>=1)h.used=false}
  // slashes and crescent waves share the arc pool
  let ai=0;const arc=(x,y,face,a0,a1,rad,th,tilt,c,op,z=.1)=>{const m=fx.arcs[ai++];if(!m)return;m.visible=true;m.position.set(X(x),Y(y)+.12,z);const u=m.material.uniforms;m.scale.x=face;u.uA.value.set(a0,a1,rad,th);u.uTilt.value=tilt;u.uC.value.copy(c);u.uO.value=op};
  if(S){for(const s of S.slashes){const k=s.t/s.life,mv=s.mv,rd=mv.range*(s.rm||1)*(.86+.14*k)/U,cc=tmpC.copy(col(['#ff2040','#ffbe46','#ff5028','#6ef0ff'][s.tr||0])).multiplyScalar(1.7).clone(),op=(1-k)*(1-k)*(s.echo?.55:1);if(mv.full){const e=1-Math.pow(1-k,2.4);arc(s.x,s.y,s.face,-e*7+1.6,-e*7-3.4,rd,rd*.42,.72,cc,op);arc(s.x,s.y,s.face,-e*7+4.7,-e*7,rd*.86,rd*.3,.95,cc,op*.7)}else{const e=1-Math.pow(1-Math.min(1,k*2.6),2);const a=-mv.a0,b=-(mv.a0+(mv.a1-mv.a0)*e);arc(s.x,s.y,s.face,lerp(a,b,.15*k),b,rd,rd*(mv.dmg>1?.62:.48),mv.a0<0?.34:-.34,cc,op*(mv.dmg>1?1.35:1))}}
   for(const w of S.waves2){const k=w.t/w.life;arc(w.x-w.face*w.R*.5,w.y,w.face,-1.25,1.25,w.R/U,w.R/U*.55,.25,tmpC.copy(col(['#ff5068','#ffd36b','#ff5a3a','#7ff4ff'][w.tr])).multiplyScalar(1.8).clone(),1-k*k)}}
  for(let i=ai;i<fx.arcs.length;i++)fx.arcs[i].visible=false;
  // sparks
  {const g=partP.geometry,P=g.attributes.position,A=g.attributes.aS,C=g.attributes.aC;let n=0;if(S)for(const q of S.parts){if(n>=1200)break;if(q.z===undefined)q.z=R(-.8,.5);const k=1-q.t/q.life,c=col(q.c);P.setXYZ(n,X(q.x),Y(q.y),q.z);A.setX(n,q.s/U*(1.1+k)*2.6);C.setXYZW(n,c.r,c.g,c.b,k*1.1);n++}g.setDrawRange(0,n);P.needsUpdate=A.needsUpdate=C.needsUpdate=true}
  // smoke
  {const g=smokeP.geometry,P=g.attributes.position,A=g.attributes.aS,C=g.attributes.aC;let n=0;for(const q of fx.smoke){q.t+=gdt;q.x+=q.vx*gdt;q.y+=q.vy*gdt;q.vx*=.985;const k=q.t/q.l;if(k>=1)continue;P.setXYZ(n,q.x,q.y,q.z);A.setX(n,q.s*(1+k*1.7));const e=(1-k)*(1-k);C.setXYZW(n,q.c+e*.10,q.c*.9+e*.035,q.c*.95+e*.012,.42*(1-k)*ss(0,.08,k));n++}fx.smoke=fx.smoke.filter(q=>q.t<q.l);g.setDrawRange(0,n);P.needsUpdate=A.needsUpdate=C.needsUpdate=true}
  // rock chunks
  {let n=0;for(const q of fx.chunks){q.t+=gdt;q.v.y-=11*gdt;q.p.addScaledVector(q.v,gdt);q.r.addScaledVector(q.w,gdt);if(q.p.y<.05&&q.v.y<0){q.p.y=.05;q.v.y*=-.35;q.v.x*=.6;q.v.z*=.6;q.w.multiplyScalar(.5)}const k=q.t/q.l;if(k>=1)continue;dummy.position.copy(q.p);dummy.rotation.set(q.r.x,q.r.y,0);dummy.scale.setScalar(q.s*(1-ss(.7,1,k)));dummy.updateMatrix();chunkI.setMatrixAt(n,dummy.matrix);chunkI.setColorAt(n,tmpC.setRGB(Math.max(0,1-k*1.5),q.s*3%1,0));n++}fx.chunks=fx.chunks.filter(q=>q.t<q.l);chunkI.count=n;if(n){chunkI.instanceMatrix.needsUpdate=true;chunkI.instanceColor.needsUpdate=true}}
  // lightning
  {const P=boltM.geometry.attributes.position,C=boltM.geometry.attributes.aC;let n=0;if(S)for(const b of S.bolts){const a=(1-b.t/b.life)*(.6+.4*Math.random()),w=.34;for(let i=0;i<b.pts.length-1&&n<40*12;i++){const q=b.pts[i],r=b.pts[i+1],x0=X(q[0]),y0=Y(q[1]),x1=X(r[0]),y1=Y(r[1]),l=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/l*w,ny=(x1-x0)/l*w,v=n*4;P.setXYZ(v,x0+nx,y0+ny,.3);P.setXYZ(v+1,x0-nx,y0-ny,.3);P.setXYZ(v+2,x1+nx,y1+ny,.3);P.setXYZ(v+3,x1-nx,y1-ny,.3);C.setXY(v,1,a);C.setXY(v+1,-1,a);C.setXY(v+2,1,a);C.setXY(v+3,-1,a);n++}}boltM.geometry.setDrawRange(0,n*6);boltM.visible=n>0;P.needsUpdate=C.needsUpdate=true}
  tick(fx.rings,gdt);tick(fx.balls,gdt);tick(fx.streaks,gdt);for(const a of[fx.rings,fx.balls])for(const m of a)if(m.visible)m.quaternion.copy(cam.quaternion);
  // town state: barrier strength and burning houses
  const town=S?S.town/100:1,su=shield.material.uniforms;su.uTown.value+=(town-su.uTown.value)*Math.min(1,dt*3);su.uHit.value.w+=dt;const nf=S?Math.min(14,Math.floor((1-town)*17)):0;fx.fires.forEach((m,i)=>{const h=GFX.houses[(i*7+3)%Math.max(1,GFX.houses.length)];m.visible=i<nf&&!!h;if(m.visible){m.position.set(h[0],h[1]+1.4,h[2]+1.8);const s=2.6+(i%3);m.scale.set(s,s*1.7+Math.sin(time*7+i)*.3,1);if(Math.random()<dt*.9)puff(h[0],h[1]+4.5,h[2],1,2.2,.03)}});
  if(GFX.amb)GFX.amb.material.uniforms.uCam.value.set(cam.position.x,cam.position.y);
  // post parameters
  POST.rad*=Math.exp(-dt*6);POST.ca*=Math.exp(-dt*6);POST.hurt*=Math.exp(-dt*2.6);POST.fl*=Math.exp(-dt*5);if(POST.w>0){POST.wr+=dt*1.25;POST.w=Math.max(0,POST.w-dt*1.7)}if(!S)POST.split=0;else POST.split*=Math.exp(-dt*.55);if(POST.split<.03)POST.split=0;
  const su2=sky.material.uniforms;su2.uSplit.value=ss(0,1,POST.split)*.95;su2.uSX.value=POST.sx;const dk=S&&S.hakiT>.75?clamp((1.4-S.hakiT)*2.4):0;su2.uDark.value+=(dk-su2.uDark.value)*Math.min(1,dt*10);
  const u=pm.out.uniforms,g=GFX.grade;u.uR.value.set(POST.rx,POST.ry,POST.rad,POST.ca);u.uW.value.set(POST.wx,POST.wy,POST.wr,POST.w);u.uTint.value.set(g.tint[0],g.tint[1],g.tint[2]);u.uE.value=g.exp*(1-su2.uDark.value*.45);u.uAsp.value=W/H;const low=S&&S.running&&S.p.hp<=1?.28+.18*Math.sin(time*5):0;u.uHurt.value=clamp(Math.max(POST.hurt*.9,low));u.uFl.value.set(POST.fl*.8,POST.fl*.72,POST.fl*.7);u.uSat.value=1.12-su2.uDark.value*.6;
  ren.setRenderTarget(RT);ren.clear();ren.render(scene,cam);post();
  GFX.info={calls:ren.info.render.calls,tris:ren.info.render.triangles};
};
GFX.info={};
GFX.stats=()=>{ren.info.autoReset=false;ren.info.reset();return()=>{const r={calls:ren.info.render.calls,tris:ren.info.render.triangles};ren.info.autoReset=true;return r}};
GFX.resize=(w,h,g)=>{const ch=w!==W||h!==H;W=w;H=h;GROUND=g;D=Math.max(W,H)*.9/U;if(ch||!RT)targets()};
/* lower the resolution step by step when the device cannot keep up */
let at=0,an=0,lvl=0,prev=0,done=false;GFX.adapt=raw=>{if(document.hidden||raw>1){at=an=0;return}at+=raw;an++;if(at<1.8||an<4)return;const v=at/an;at=an=0;if(done)return;if(prev&&v>prev*.93){done=true;lvl--;scale=[1,.8,.66,.5][lvl];targets();return}prev=0;if(v>.0235&&lvl<3){prev=v;lvl++;scale=[1,.8,.66,.5][lvl];targets()}};
GFX.init=(cv)=>{try{ren=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'});if(!ren.capabilities.isWebGL2)throw new Error('webgl2');const gl=ren.getContext();hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.autoClear=false;ren.setClearColor(0,1);
  scene=new T.Scene();cam=new T.PerspectiveCamera(50,1,.3,600);cam.matrixAutoUpdate=true;buildMats();buildLights();buildSky();buildRocks();buildFx();buildHero();buildPost();for(const k of['rock','long','half']){const w=[getM(k),getM(k)];for(const o of w){o.used=false;o.m.visible=false}}GFX.ok=true;GFX.dbg={get scene(){return scene},hero,C3,POST,lights,ren,pool}}catch(e){console.warn('3D unavailable, using the 2D view:',e.message||e);GFX.ok=false}return GFX.ok};
})();
