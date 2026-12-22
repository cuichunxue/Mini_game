/* キュウリ斬りトランプ — 3D renderer (three.js r128). The game stays in screen pixels; this file only draws it.
   The camera is placed so that the cucumber always lands exactly on the pixels used for hit tests. */
(()=>{
'use strict';
const GFX=window.GFX={ok:false,info:{}};
if(!window.THREE)return;
const T=THREE,D2R=Math.PI/180,LW=2.2,RC=.155,TOP=.24;   // cucumber length, radius, board top (1 unit = 10 cm)
const V=(x,y,z)=>new T.Vector3(x,y,z),lin=h=>new T.Color(h).convertSRGBToLinear();
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let seed=7;const rnd=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)},R=(a=0,b=1)=>a+Math.random()*(b-a);
let W=1,H=1,ren,scene,cam,RT,hdr=true,scale=1,dprMax=2,time=0;const UN={uT:{value:0}};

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
/* canvas textures */
function tex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}t.anisotropy=4;return t}
function normalTex(n,f,str){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),I=x.createImageData(n,n),hh=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)hh[j*n+i]=f(i/n,j/n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=(hh[j*n+(i+1)%n]-hh[j*n+(i+n-1)%n])*str,b=(hh[((j+1)%n)*n+i]-hh[((j+n-1)%n)*n+i])*str,l=Math.hypot(a,b,1),k=(j*n+i)*4;I.data[k]=128-a/l*127;I.data[k+1]=128+b/l*127;I.data[k+2]=128+127/l;I.data[k+3]=255}
  x.putImageData(I,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const tile=(f,p)=>(u,v)=>{const a=ss(0,1,u),b=ss(0,1,v);return lerp(lerp(f(u*p,v*p),f(u*p-p,v*p),a),lerp(f(u*p,v*p-p),f(u*p-p,v*p-p),a),b)};

/* ---------- materials ---------- */
let nWood,nCloth;const mt={};
function woodTex(a,b,n=9){return tex(512,512,(x,w,h)=>{const I=x.createImageData(w,h),A=new T.Color(a),B=new T.Color(b);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=i/w,v=j/h,wob=tile((p,q)=>fbm(p,q,3,3),4)(u,v),r=(u*n+wob*.75)%1,g=ss(0,.75,r)*(1-ss(.86,1,r)),f=tile((p,q)=>n3(p*14,q*.6,9),6)(u,v),k=clamp(g*.5+f*.4-.05),p=(j*w+i)*4;I.data[p]=lerp(A.r,B.r,k)*255;I.data[p+1]=lerp(A.g,B.g,k)*255;I.data[p+2]=lerp(A.b,B.b,k)*255;I.data[p+3]=255}x.putImageData(I,0,0)},true)}
const std=o=>new T.MeshStandardMaterial(Object.assign({roughness:.6,metalness:0,envMapIntensity:1},o));
const uvS=(g,su,sv,rot)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++){const a=u.getX(i)*su,b=u.getY(i)*sv;rot?u.setXY(i,b,a):u.setXY(i,a,b)}return g};
const add=(g,m,x=0,y=0,z=0,s=true)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=s;o.receiveShadow=true;scene.add(o);return o};

/* ---------- cucumber: one instanced mesh, every slice is a range a..b of the same body ---------- */
let cuc,dishC;const NS=72;
const CUCV=`attribute vec2 iAB;attribute vec3 aT;varying vec4 vC;varying vec2 vAB;
float prof(float u){float e=abs(2.*u-1.);return pow(max(1.-pow(e,14.),0.),.42)*(1.-.07*e*e)*(1.+.012*sin(u*23.)+.010*sin(u*41.+1.));}
void cucP(out vec3 p,out vec3 n){float t=aT.x,u=mix(iAB.x,iAB.y,t),a=aT.y,cap=aT.z;float uu=u;if(iAB.y-iAB.x>.3)uu=mix(iAB.x,iAB.y,.5-.5*cos(t*3.14159)*(1.-.12*sin(t*3.14159)));if(cap<-.5)uu=u;
 float r=prof(uu)*${RC.toFixed(3)};float d=(prof(min(uu+.004,1.))-prof(max(uu-.004,0.)))*${RC.toFixed(3)}/(.008*${LW.toFixed(2)});float m=.5*(iAB.x+iAB.y);
 if(cap<-.5){p=vec3((uu-m)*${LW.toFixed(2)},r*sin(a),r*cos(a));n=normalize(vec3(-d,sin(a),cos(a)));vC=vec4(uu,a,1.,0.);}
 else{p=vec3((uu-m)*${LW.toFixed(2)},r*cap*sin(a),r*cap*cos(a));n=vec3(t*2.-1.,0.,0.);vC=vec4(uu,a,cap,1.);}vAB=iAB;}`;
function cucG(){const P=[],I=[],nr=26,na=22;for(let i=0;i<=nr;i++)for(let j=0;j<=na;j++)P.push(i/nr,j/na*Math.PI*2,-1);const q=na+1;for(let i=0;i<nr;i++)for(let j=0;j<na;j++){const a=i*q+j;I.push(a,a+q,a+1,a+1,a+q,a+q+1)}
 for(const t of[0,1]){const o=P.length/3;for(const r of[0,1])for(let j=0;j<=na;j++)P.push(t,j/na*Math.PI*2,r);for(let j=0;j<na;j++){const a=o+q+j,b=a+1,c=o+j;t?I.push(c,b,a):I.push(c,a,b)}}
 const g=new T.InstancedBufferGeometry();g.setAttribute('aT',new T.Float32BufferAttribute(P,3));g.setAttribute('position',new T.Float32BufferAttribute(P.slice(),3));g.setAttribute('normal',new T.Float32BufferAttribute(P.slice(),3));g.setIndex(I);const ab=new T.InstancedBufferAttribute(new Float32Array(NS*2),2);ab.setUsage(T.DynamicDrawUsage);g.setAttribute('iAB',ab);return g}
function cucM(){const vs=(s,dp)=>s.replace('#include <common>','#include <common>\n'+CUCV).replace('#include <beginnormal_vertex>',dp?'':'vec3 cp,cn;cucP(cp,cn);vec3 objectNormal=cn;').replace('#include <begin_vertex>',dp?'vec3 cp,cn;cucP(cp,cn);vec3 transformed=cp;':'vec3 transformed=cp;');
 const m=std({roughness:.3,side:T.DoubleSide,envMapIntensity:1.1});m.customProgramCacheKey=()=>'cuc';m.onBeforeCompile=s=>{s.vertexShader=vs(s.vertexShader);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC;varying vec2 vAB;'+NOISE+'float cH;')
  .replace('#include <color_fragment>',`float cu=vC.x,ca=vC.y,cr=vC.z;vec3 cc;float rg=.3;cH=0.;
   if(vC.w<.5){vec3 q=vec3(cu*30.,cos(ca)*2.4,sin(ca)*2.4);float st=smoothstep(.35,.9,.5+.5*sin(ca*10.+vn(q*.35)*2.5))*(.55+.45*vn(vec3(cu*9.,ca*2.,1.)));cc=mix(vec3(.012,.075,.014),vec3(.075,.25,.035),st*.75+.12*vn(q*3.));
    vec2 g=vec2(cu*34.,ca*3.2),id=floor(g),f=fract(g)-.5;f-=(vec2(h31(vec3(id,1.)),h31(vec3(id,2.)))-.5)*.5;float b=smoothstep(.20,.05,length(f*vec2(1.,.8)))*step(.35,h31(vec3(id,3.)));cH=b;cc=mix(cc,vec3(.42,.55,.20),b*.62);float en=smoothstep(.055,.0,min(cu,1.-cu));cc=mix(cc,vec3(.30,.40,.12),en*.6);
    float ea=vAB.x>.0005?(cu-vAB.x):9.,eb=vAB.y<.9995?(vAB.y-cu):9.;float ed=min(ea,eb)*${LW.toFixed(1)};cc=mix(cc,vec3(.55,.72,.28),smoothstep(.013,.004,ed));}
   else{float lob=.5+.5*cos(ca*3.+.6);cc=mix(vec3(.34,.52,.15),vec3(.52,.69,.27),smoothstep(.25,.72,cr));cc=mix(cc,vec3(.50,.64,.27),smoothstep(.5,.1,cr)*(1.-lob)*.6);float sa=fract(ca*12./6.2832)-.5;float sd=smoothstep(.10,.03,length(vec2(sa*.32,(cr-.42)*.9)))*smoothstep(.15,.6,lob);cc=mix(cc,vec3(.93,.93,.72),sd);cc=mix(cc,vec3(.30,.52,.10),smoothstep(.86,.93,cr)*.7);cc=mix(cc,vec3(.02,.09,.015),smoothstep(.945,.965,cr));cc*=.92+.16*vn(vec3(cos(ca)*cr*9.,sin(ca)*cr*9.,cu*50.));rg=.16;}
   diffuseColor.rgb=cc;`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=rg+cH*.2;')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cc*(vC.w>.5?.10:.015);')};
 const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});d.customProgramCacheKey=()=>'cucd';d.onBeforeCompile=s=>{s.vertexShader=vs(s.vertexShader,1)};return[m,d]}
function mkCuc(mm){const o=new T.InstancedMesh(cucG(),mm[0],NS);o.customDepthMaterial=mm[1];o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o);return o}

/* ---------- cards ---------- */
let cardI,cardN=0,glowI;const NC=80,CW=.63,CH=.88,RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],SU=['♠','♥','♦','♣'];
function cardTex(){return tex(1456,560,(x,w,h)=>{const cw=104,ch=140;x.fillStyle='#fbf7ee';x.fillRect(0,0,w,h);x.textAlign='center';x.textBaseline='middle';for(let s=0;s<4;s++)for(let r=0;r<13;r++){const X=r*cw,Y=s*ch,red=s===1||s===2,k=RK[r],f=r>9;x.fillStyle='#fdf9f0';x.fillRect(X,Y,cw,ch);if(r===0){x.strokeStyle='#d9a52c';x.lineWidth=6;x.strokeRect(X+7,Y+7,cw-14,ch-14)}if(f){x.fillStyle=red?'#f6dcd4':'#d9dfee';x.fillRect(X+22,Y+22,cw-44,ch-44);x.strokeStyle='#1b2647';x.lineWidth=2;x.strokeRect(X+22,Y+22,cw-44,ch-44)}
   x.fillStyle=red?'#c92a33':'#1a2242';x.font='700 24px Georgia,serif';for(const q of[0,1]){x.save();x.translate(X+cw/2,Y+ch/2);if(q)x.rotate(Math.PI);x.fillText(k,-cw/2+18,-ch/2+22);x.font='17px serif';x.fillText(SU[s],-cw/2+18,-ch/2+42);x.font='700 24px Georgia,serif';x.restore()}
   x.font=(f?'700 50px Georgia,serif':r===0?'62px serif':'50px serif');x.fillText(f?k:SU[s],X+cw/2,Y+ch/2+3)}
  const X=13*cw;x.fillStyle='#8e1f2b';x.fillRect(X,0,cw,ch);x.strokeStyle='#f0d9a8';x.lineWidth=4;x.strokeRect(X+7,7,cw-14,ch-14);x.lineWidth=1.6;for(let i=-10;i<20;i++){x.save();x.beginPath();x.rect(X+12,12,cw-24,ch-24);x.clip();for(const q of[1,-1]){x.beginPath();x.moveTo(X+i*12,0);x.lineTo(X+i*12+q*ch,ch);x.stroke()}x.restore()}})}
function buildCards(){const s=new T.Shape(),r=.045,a=CW/2,b=CH/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);const g0=new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false,curveSegments:3}),p=g0.attributes.position,n=g0.attributes.normal,uv=[],f=[];g0.translate(0,0,-.006);for(let i=0;i<p.count;i++){uv.push(p.getX(i)/CW+.5,p.getY(i)/CH+.5);f.push(n.getZ(i)>.5?0:n.getZ(i)<-.5?1:2)}
 g0.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g0.setAttribute('aF',new T.Float32BufferAttribute(f,1));const c=new T.InstancedBufferAttribute(new Float32Array(NC*3),3);c.setUsage(T.DynamicDrawUsage);g0.setAttribute('iC',c);
 const m=std({roughness:.42,side:T.DoubleSide}),t=cardTex();m.customProgramCacheKey=()=>'card';m.onBeforeCompile=s=>{s.uniforms.tC={value:t};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aF;attribute vec3 iC;varying vec2 vQ;varying vec3 vI;varying float vF;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=uv;vI=iC;vF=aF;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tC;varying vec2 vQ;varying vec3 vI;varying float vF;').replace('#include <color_fragment>','vec2 q=vF>.5?vec2(1.-vQ.x,vQ.y):vQ;vec2 cl=vF>.5&&vF<1.5?vec2(13.,0.):vI.xy;vec3 kc=vF>1.5?vec3(.9,.86,.78):texture2D(tC,(vec2(cl.x,3.-cl.y)+clamp(q,.01,.99))/vec2(14.,4.)).rgb;kc=(vF>1.5?kc:pow(kc,vec3(2.2)))*.72;diffuseColor.rgb=kc;').replace('#include <emissivemap_fragment>','vec2 ed=min(vQ,1.-vQ)*vec2(.63,.88);float eg=smoothstep(.05,.0,min(ed.x,ed.y));vec3 gc=vI.z>1.5?vec3(.45,.75,1.3):vec3(1.5,.95,.25);totalEmissiveRadiance+=diffuseColor.rgb*.05+gc*eg*step(.5,vI.z)*(vI.z>2.5?2.2:1.);')};t.encoding=T.LinearEncoding;
 cardI=new T.InstancedMesh(g0,m,NC);cardI.castShadow=true;cardI.receiveShadow=true;cardI.frustumCulled=false;cardI.count=0;scene.add(cardI)}
const DM=new T.Object3D();
function putCard(pos,q,sc,card,glow=0){if(cardN>=NC)return;DM.position.copy(pos);DM.quaternion.copy(q);DM.scale.setScalar(sc);DM.updateMatrix();cardI.setMatrixAt(cardN,DM.matrix);const r=RK.indexOf(card.r);cardI.geometry.attributes.iC.setXYZ(cardN,r,SU.indexOf(card.s),glow||(r===0?1:r>9?2:0));cardN++}

/* ---------- the restaurant ---------- */
let board,rail,sun,lamps=[],steam,plates={},garn={},prop;
const glowM=(c,k)=>new T.MeshBasicMaterial({color:lin(c).multiplyScalar(k)});
const lathe=(p,n=40)=>new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),n);
function buildRoom(){
 const tH=woodTex('#d9b57c','#ad7f48',7),tD=woodTex('#6b4326','#3a2114',8),tC=woodTex('#5a3f2a','#35231a',7);nWood=normalTex(256,tile((p,q)=>n3(p*12,q*.7,5)*.6+fbm(p*2,q*2,1,2)*.4,8),2.2);nCloth=normalTex(128,(u,v)=>.5+.25*Math.sin(u*Math.PI*64)+.25*Math.sin(v*Math.PI*64),1.2);
 mt.hinoki=std({map:tH,normalMap:nWood,normalScale:new T.Vector2(.25,.25),roughness:.5});mt.panel=std({map:tH,normalMap:nWood,normalScale:new T.Vector2(.25,.25),roughness:.6,color:new T.Color(.42,.36,.32)});mt.dark=std({map:tD,normalMap:nWood,normalScale:new T.Vector2(.35,.35),roughness:.55});mt.counter=std({map:tC,normalMap:nWood,normalScale:new T.Vector2(.18,.18),roughness:.3,envMapIntensity:1.15});mt.brass=std({color:lin(0xc79a4a),metalness:.9,roughness:.3});mt.steel=std({color:lin(0xc9d2da),metalness:.95,roughness:.22});mt.white=std({color:lin(0xeee9dd),roughness:.25});mt.indigo=std({color:lin(0x22356e),roughness:.3});mt.celadon=std({color:lin(0x8fb8a4),roughness:.22});mt.black=std({color:lin(0x17120f),roughness:.25});mt.red=std({color:lin(0xa5262c),roughness:.35});
 // counter: five long planks running to the customer's side
 for(let i=0;i<5;i++){const g=uvS(box(1.78,.5,40),.8,14);const u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setX(k,u.getX(k)+i*.37);add(g,mt.counter,(i-2)*1.79,-.25,16.8,false)}
 for(const s of[-1,1])add(uvS(box(.34,.3,40),.2,14),mt.dark,s*4.65,.02,16.8);
 for(let i=1;i<7;i++){const b=add(new T.PlaneGeometry(8.9,.022),mt.brass,0,.004,i*2.6+.6,false);b.rotation.x=-Math.PI/2}
 add(new T.PlaneGeometry(60,60),std({color:lin(0x1a1412),roughness:.55}),0,-3.2,10,false).rotation.x=-Math.PI/2;
 // rail under the board
 rail=new T.Group();for(const s of[-1,1]){const r=new T.Mesh(cyl(.022,.022,8.4,8),mt.brass);r.rotation.z=Math.PI/2;r.position.set(0,.03,s*.3);r.castShadow=r.receiveShadow=true;rail.add(r)}scene.add(rail);
 const bg=uvS(box(1,.17,1.12),1.4,1.6,true);board=new T.Mesh(bg,mt.hinoki);board.position.y=TOP-.085;board.castShadow=board.receiveShadow=true;scene.add(board);
 // back wall: tiles, wood panel that catches the cards, shelf, noren, lanterns
 const tt=tex(512,512,(x,w,h)=>{x.fillStyle='#0d1430';x.fillRect(0,0,w,h);const n=8,q=w/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=rnd(-1,1);x.fillStyle=`rgb(${34+k*7|0},${50+k*9|0},${98+k*14|0})`;x.fillRect(i*q+2,j*q+2,q-4,q-4)}},true);const wall=uvS(new T.PlaneGeometry(26,11),9,3.8);add(wall,std({map:tt,roughness:.3,envMapIntensity:.8}),0,2.3,-3.1,false);
 add(uvS(box(7.6,1.75,.16),1.6,3.2,true),mt.panel,0,.95,-2.95,false);for(const s of[-1,1])add(box(.14,1.95,.26),mt.dark,s*3.85,.95,-2.92);add(uvS(box(26,.12,.7),1,8,true),mt.dark,0,2.02,-2.85);add(uvS(box(26,.12,.7),1,8,true),mt.dark,0,3.35,-2.9);
 const pots=[mt.white,mt.indigo,mt.celadon,mt.black,mt.red],bowl=lathe([[0,0],[.12,0],[.14,.04],[.24,.14],[.29,.27],[.27,.27],[.2,.12],[0,.06]],20),jar=lathe([[0,0],[.13,0],[.19,.1],[.2,.25],[.12,.36],[.07,.42],[.07,.55],[.09,.58],[0,.58]],18),cup=lathe([[0,0],[.1,0],[.12,.05],[.13,.3],[.11,.3],[.1,.05],[0,.04]],16);
 const by={};const pp=(g,m,x,y,z,s=1)=>{const k=g.uuid+m.uuid;(by[k]=by[k]||{g,m,l:[]}).l.push(M(x,y,z,0,rnd(0,6),0,s))};
 for(const y of[2.08,3.41]){let x=-9.5;while(x<9.5){const k=rnd();if(k<.45){const m=pots[rnd(0,5)|0],n=1+rnd(0,4)|0;for(let i=0;i<n;i++)pp(bowl,m,x,y+i*.09,-2.85)}else if(k<.75)pp(jar,pots[rnd(0,5)|0],x,y,-2.85,rnd(.9,1.35));else for(let i=0;i<2;i++)pp(cup,pots[rnd(0,5)|0],x+i*.3-.1,y,-2.85+i*.05);x+=rnd(.62,.95)}}
 // table things behind and beside the board
 pp(jar,mt.black,-2.75,0,-1.9,1.1);pp(jar,mt.red,-3.25,0,-2.1,.9);pp(cup,mt.celadon,3.0,0,-1.8,1.15);pp(bowl,mt.indigo,3.55,0,-1.7,1.1);pp(cup,mt.white,-3.7,0,2.2,1.15);pp(bowl,mt.white,3.7,0,3.4,1.15);pp(jar,mt.celadon,3.85,0,6.2,1.1);pp(cup,mt.indigo,-3.8,0,6.8,1.15);
 for(const k in by){const q=by[k],b=bag();for(const m of q.l)put(b,q.g,m);const g=geo(b);add(g,q.m)}
 // noren
 const nt=tex(1024,256,(x,w,h)=>{x.fillStyle='#17244f';x.fillRect(0,0,w,h);x.strokeStyle='#eadfc4';x.lineWidth=5;x.font='700 120px "Dela Gothic One",sans-serif';x.fillStyle='#eadfc4';x.textAlign='center';x.textBaseline='middle';['き','う','り','斬'].forEach((c,i)=>x.fillText(c,w*(i+.5)/4,h*.52));x.clearRect(0,0,0,0)});
 for(let i=0;i<4;i++){const g=new T.PlaneGeometry(1.42,1.42,8,6),p=g.attributes.position,u=g.attributes.uv;for(let k=0;k<p.count;k++){p.setZ(k,Math.sin(p.getX(k)*5+i)*.05*(.6-p.getY(k)));u.setX(k,(i+u.getX(k))/4)}g.computeVertexNormals();add(g,std({map:nt,normalMap:nCloth,roughness:.9,side:T.DoubleSide}),(i-1.5)*1.5,4.35,-2.35)}
 const pole=add(cyl(.035,.035,6.6,8),mt.dark,0,5.1,-2.35);pole.rotation.z=Math.PI/2;
 // paper lanterns
 const lg=new T.SphereGeometry(.42,24,18);{const p=lg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=1+.025*Math.sin(y*62);p.setXYZ(i,p.getX(i)*k,y*1.25,p.getZ(i)*k)}lg.computeVertexNormals()}
 const lt=tex(256,128,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#b8400f');g.addColorStop(.5,'#ffcf86');g.addColorStop(1,'#b8400f');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='rgba(120,30,0,.35)';for(let i=0;i<16;i++)x.fillRect(0,i*8,w,1.5)});const lm=new T.MeshBasicMaterial({map:lt});lm.color.setScalar(1.6);
 for(const[x,y,z]of[[-4.1,4.4,-2.1],[4.1,4.4,-2.1],[-6.8,4.1,-1.9],[6.8,4.1,-1.9],[-5.9,3.4,6],[5.9,3.4,6]]){const o=add(lg,lm,x,y,z,false);o.receiveShadow=false;lamps.push(o);for(const s of[-1,1])add(cyl(.17,.17,.07,16),mt.black,x,y+s*.53,z,false)}
 for(const x of[-4.1,4.1]){const p=new T.PointLight(0xff9a48,5.5,11,2);p.position.set(x,4,-1.3);scene.add(p)}
 buildDish()}

/* ---------- plates and garnish for the result ---------- */
let dishG;
function buildDish(){dishG=new T.Group();dishG.visible=false;scene.add(dishG);const ad=(k,g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;(plates[k]=plates[k]||new T.Group()).add(o);return o};
 const bw=[[0,.02],[.62,.02],[.66,.08],[.98,.2],[1.3,.44],[1.42,.62],[1.37,.62],[1.24,.44],[.9,.25],[0,.2]],pl=[[0,.02],[.75,.02],[.8,.06],[1.35,.13],[1.62,.2],[1.6,.225],[1.3,.17],[.8,.12],[0,.12]];
 ad('bowl',lathe(bw,64),std({color:lin(0x26407e),roughness:.18}));const rim=ad('bowl',new T.TorusGeometry(1.395,.026,8,72),mt.white);rim.rotation.x=Math.PI/2;rim.position.y=.62;ad('plate',lathe(pl,64),std({color:lin(0xcfc8ba),roughness:.22}));for(const r of[1.5,1.44]){const q=ad('plate',new T.TorusGeometry(r,.009,6,72),mt.indigo);q.rotation.x=Math.PI/2;q.position.y=r>1.47?.212:.2}
 for(const k in plates)dishG.add(plates[k]);const ga=(k,g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;dishG.add(o);garn[k]=o};
 ga('wak',new T.TorusGeometry(.16,.045,6,14,4),std({color:lin(0x21351c),roughness:.2}),16);ga('ses',sph(.022,6,5),std({color:lin(0xf0e2bd),roughness:.5}),60);ga('chi',new T.TorusGeometry(.055,.018,6,12),std({color:lin(0xd0261c),roughness:.25}),16);ga('gin',box(.24,.022,.022),std({color:lin(0xf0d873),roughness:.35}),30);
 const st=(x)=>{const g=cyl(.03,.018,3.1,8);const o=new T.Mesh(g,mt.red);o.rotation.set(Math.PI/2,0,.05*x);o.position.set(1.95+x*.13,.12,0);o.castShadow=true;dishG.add(o)};st(0);st(1);const rest=new T.Mesh(box(.5,.1,.16),mt.celadon);rest.position.set(2.02,.05,-1);rest.castShadow=true;dishG.add(rest)}
let dish=null;
GFX.dish=d=>{if(!d){dish=null;return}const sh=d.segs.filter(s=>s.a>0&&s.b<1).slice(0,54),bowl=d.kind==='sunomono'||d.kind==='asazuke',y0=bowl?.27:.17,it=[],whole=d.kind==='whole';
 if(whole)d.segs.slice(0,8).forEach((s,i,A)=>it.push({a:s.a,b:s.b,p:V(((s.a+s.b)/2-.5)*LW+(i-(A.length-1)/2)*.03,.17+RC,0),e:new T.Euler(0,.1,0)}));
 else{const n=sh.length;if(d.kind==='tataki')sh.forEach((s,i)=>{const a=i*2.4,r=Math.sqrt((i+.5)/n)*.82;it.push({a:s.a,b:s.b,p:V(Math.cos(a)*r,y0+RC+.02+(1-r)*.2,Math.sin(a)*r*.85),e:new T.Euler(rnd(-.4,.4),rnd(0,6),rnd(-.5,.5))})});
  else{let k=0;const rings=[[.95,.40],[.62,.36],[.3,.3],[0,0]];for(let q=0;q<4&&k<n;q++){const r=rings[q][0],c=q===3?n-k:Math.min(n-k,Math.max(1,Math.round((q===0?22:q===1?15:9)*(n<16?.55:1))));for(let i=0;i<c;i++,k++){const s=sh[k],a=i/c*Math.PI*2+q*.4,th=(s.b-s.a)*LW;it.push({a:s.a,b:s.b,p:V(Math.cos(a)*r,y0+.06+q*.075+th*.5+(q===3?i*th:0),Math.sin(a)*r),e:new T.Euler(0,-a,Math.PI/2-(q===3?0:.42),'YXZ')})}}}}
 dish={it,t:0,kind:d.kind,bowl};plates.bowl.visible=bowl;plates.plate.visible=!bowl;const gs=(k,n,f)=>{const o=garn[k];o.count=n;for(let i=0;i<n;i++){f(DM,i);DM.updateMatrix();o.setMatrixAt(i,DM.matrix)}o.instanceMatrix.needsUpdate=true};
 const K=d.kind;gs('wak',K==='sunomono'?14:0,o=>{const a=rnd(0,6.3),r=rnd(.2,1);o.position.set(Math.cos(a)*r,y0+.1,Math.sin(a)*r);o.rotation.set(rnd(1,2),rnd(0,3),rnd(0,6));o.scale.setScalar(rnd(.7,1.2))});
 gs('ses',K==='sunomono'||K==='tataki'?56:0,o=>{const a=rnd(0,6.3),r=Math.sqrt(rnd())*.85;o.position.set(Math.cos(a)*r,y0+.42-r*.16,Math.sin(a)*r);o.rotation.set(0,rnd(0,6),0);o.scale.set(1.5,.7,1)});
 gs('chi',K==='tataki'||K==='asazuke'?13:0,o=>{const a=rnd(0,6.3),r=rnd(0,.75);o.position.set(Math.cos(a)*r,y0+.42-r*.15,Math.sin(a)*r);o.rotation.set(1.57+rnd(-.3,.3),0,0);o.scale.setScalar(rnd(.8,1.3))});
 gs('gin',K==='asazuke'||K==='hiyashi'?24:0,o=>{o.position.set(rnd(-.2,.2),y0+.36+rnd(0,.14),rnd(-.2,.2));o.rotation.set(rnd(-.3,.3),rnd(0,6),rnd(-.4,.4));o.scale.setScalar(1)})};

/* ---------- lights and environment ---------- */
function buildLights(){sun=new T.DirectionalLight(0xffd4a0,1.75);sun.position.set(-3.6,8,4.6);sun.target.position.set(0,0,.3);sun.castShadow=true;const c=sun.shadow.camera;c.left=-5;c.right=5;c.top=5;c.bottom=-5;c.near=1;c.far=20;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;scene.add(sun,sun.target);const f=new T.DirectionalLight(0x86a4ff,.3);f.position.set(5,4,3);scene.add(f);
 const e=new T.Scene();e.background=lin(0x0c0d18);const bx=(x,y,z,w,h,d,c,k)=>{const o=new T.Mesh(box(w,h,d),glowM(c,k));o.position.set(x,y,z);o.lookAt(0,0,0);e.add(o)};bx(0,9,2,7,3,.1,0xffe2b8,2.6);bx(-8,4,2,2,4,.1,0xffa050,2.6);bx(8,4,-2,2,4,.1,0xffa050,3);bx(0,3,-9,12,2,.1,0xff8a40,1.2);bx(3,5,9,5,2,.1,0x7f9cff,1.6);bx(0,-6,0,14,14,.1,0x3a2416,.3);const p=new T.PMREMGenerator(ren);scene.environment=p.fromScene(e,.03).texture;p.dispose()}

/* ---------- effects ---------- */
let bits,bitL=[],slash,ringM,glint,trail;
const FX=(fs,un)=>new T.ShaderMaterial({uniforms:un,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+fs,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
function buildFx(){bits=[0xe2f5e0,0x2f8a2a,0xc2e58c].map((c,i)=>{const o=new T.InstancedMesh(sph(1,6,5),std({color:lin(c),emissive:lin(c).multiplyScalar(.35),roughness:.2}),260);o.frustumCulled=false;o.count=0;scene.add(o);return o});
 slash=new T.Mesh(new T.PlaneGeometry(1,1),FX('varying vec2 vU;uniform float uK;uniform vec3 uC;void main(){float x=abs(vU.x-.5)*2.,y=abs(vU.y-.5)*2.;float w=(1.-y*y)*.6;float a=smoothstep(w,0.,x)*uK;float c=smoothstep(w*.28,0.,x)*uK;gl_FragColor=vec4(uC*a*1.3+vec3(3.)*c,1.);}',{uK:{value:0},uC:{value:lin(0xffc060)}}));slash.frustumCulled=false;scene.add(slash);
 ringM=new T.Mesh(new T.PlaneGeometry(1,1),FX('varying vec2 vU;uniform float uK;void main(){float r=length(vU-.5)*2.;float a=smoothstep(.72,.95,r)*smoothstep(1.,.95,r)*uK;gl_FragColor=vec4(vec3(1.6,1.2,.7)*a,1.);}',{uK:{value:0}}));ringM.rotation.x=-Math.PI/2;scene.add(ringM);
 steam=[];for(const[x,z]of[[3.55,-1.7],[-3.7,2.2]]){const o=new T.Mesh(new T.PlaneGeometry(.9,2),FX('varying vec2 vU;uniform float uT;void main(){vec2 p=vU;float n=vn(vec3(p.x*4.+sin(p.y*5.+uT)*.4,p.y*3.-uT*.7,uT*.2));float a=smoothstep(.45,.9,n)*smoothstep(0.,.15,p.y)*smoothstep(1.,.3,p.y)*smoothstep(.5,.1,abs(p.x-.5));gl_FragColor=vec4(vec3(.16,.14,.12)*a,1.);}',{uT:UN.uT}));o.position.set(x,1.25,z);scene.add(o)}
 // trails: one ribbon per flying card
 trail=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));const n=16*24*6;trail.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));trail.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3));trail.frustumCulled=false;scene.add(trail)}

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
     vec2 v=(vU-.5)*vec2(min(uAsp,1.)*1.1,1.);float vg=dot(v,v);c*=1.-vg*.62;c=mix(c,vec3(.55,.02,.05),uHurt*smoothstep(.06,.42,vg));c+=uFl;c+=(fract(sin(dot(gl_FragCoord.xy+mod(uT,7.)*31.,vec2(12.9898,78.233)))*43758.5)-.5)*.022;gl_FragColor=vec4(c,1.);}`,{tA:{value:null},tB:{value:null},uR:{value:new T.Vector4(.5,.5,0,0)},uW:{value:new T.Vector4(.5,.5,0,0)},uTint:{value:V(1,1,1)},uFl:{value:V(0,0,0)},uE:{value:1},uT:UN.uT,uAsp:{value:1},uHurt:{value:0},uSat:{value:1.12}})};
  quad=new T.Mesh(new T.PlaneGeometry(2,2),pm.out);quad.frustumCulled=false;qs.add(quad)}
function pass(m,t){quad.material=m;ren.setRenderTarget(t);ren.render(qs,qc)}
function targets(){const px=Math.min(dprMax,window.devicePixelRatio||1)*scale,w=Math.max(2,Math.round(W*px)),h=Math.max(2,Math.round(H*px));ren.setPixelRatio(1);ren.setSize(w,h,false);if(RT)RT.dispose();chain.forEach(c=>{c.a.dispose();c.b&&c.b.dispose()});chain=[];const type=hdr?T.HalfFloatType:T.UnsignedByteType,o={type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:true};
  const C=ren.capabilities.isWebGL2&&scale>.7?T.WebGLMultisampleRenderTarget:T.WebGLRenderTarget;RT=new C(w,h,o);let a=w,b=h;for(let i=0;i<5;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);chain.push({a:new T.WebGLRenderTarget(a,b,Object.assign({},o,{depthBuffer:false,stencilBuffer:false})),b:i<4?new T.WebGLRenderTarget(a,b,Object.assign({},o,{depthBuffer:false,stencilBuffer:false})):null,w:a,h:b})}GFX.px=[w,h]}
function post(){let src=RT.texture,sw=GFX.px[0],sh=GFX.px[1];for(let i=0;i<chain.length;i++){const u=pm.down.uniforms;u.tA.value=src;u.uP.value.set(.5/sw,.5/sh);u.uTh.value=i===0?1.15:0;pass(pm.down,chain[i].a);src=chain[i].a.texture;sw=chain[i].w;sh=chain[i].h}
  for(let i=chain.length-2;i>=0;i--){const u=pm.up.uniforms;u.tA.value=src;u.tB.value=chain[i].a.texture;u.uP.value.set(1/chain[i+1].w,1/chain[i+1].h);pass(pm.up,chain[i].b);src=chain[i].b.texture}
  pm.out.uniforms.tA.value=RT.texture;pm.out.uniforms.tB.value=src;pass(pm.out,null)}

/* ---------- camera: puts the cucumber on its pixels ---------- */
const C={f:1,d:10,th:.5,p:V(),fw:V(),up:V(),px:0,py:0};const POST={rad:0,ca:0,rx:.5,ry:.5,w:0,wr:0,wx:.5,wy:.5,fl:0,zone:0};
function place(pivot,d,th,sx,sy){C.f=H/2/Math.tan(15*D2R);C.d=d;C.fw.set(0,-Math.sin(th),-Math.cos(th));C.up.set(0,Math.cos(th),-Math.sin(th));cam.position.copy(pivot).addScaledVector(C.fw,-d).addScaledVector(C.up,-(H/2-sy)/C.f*d);cam.position.x-=(sx-W/2)/C.f*d;cam.up.set(0,1,0);cam.quaternion.setFromEuler(new T.Euler(-th,0,0));cam.updateMatrixWorld()}
const un=(x,y,vd,o=V())=>o.copy(cam.position).addScaledVector(C.fw,vd).addScaledVector(C.up,(H/2-y)/C.f*vd).add(V((x-W/2)/C.f*vd,0,0));
const piv=V(0,TOP+RC,0);
/* ---------- events ---------- */
let stuck=[],segV=[],pend=[];
GFX.reset=()=>{stuck.length=0;bitL.length=0;segV=[];dish=null;POST.rad=POST.fl=POST.w=POST.zone=0};
function burst(x,n,pw){for(let i=0;i<n&&bitL.length<255;i++){const a=R(0,6.28),v=R(.5,2.2+pw*.7),dr=Math.random()<.55;bitL.push({p:V(x+R(-.03,.03),TOP+RC+R(-.1,.14),R(-.12,.12)),v:V(Math.cos(a)*v*.8,R(1.2,3.4+pw*.6),Math.sin(a)*v+.5),r:dr?R(.008,.017):R(.012,.028),l:R(.7,1.5),c:dr?0:Math.random()<.4?1:2})}}
GFX.event=(k,e)=>{if(k==='cut'){const x=(e.x-W/2)/C.f*C.d;burst(x,8+e.pw*7|0,e.pw);slash.position.set(x,TOP+.45,.1);slash.scale.set(.10+e.pw*.035,1.9+e.pw*.4,1);slash.material.uniforms.uK.value=1.1;slash.material.uniforms.uC.value.copy(lin(e.zone?0xffb020:e.mm<3?0xffd060:0xbfe0ff));ringM.position.set(x,TOP+.01,0);ringM.scale.setScalar(.4);ringM.material.uniforms.uK.value=.8;POST.rx=e.x/W;POST.ry=1-e.cy/H;POST.rad=.006+e.pw*.006;POST.ca=.0012*e.pw;if(e.pw>2.1){POST.w=.55;POST.wr=.01;POST.wx=POST.rx;POST.wy=POST.ry}}
 else if(k==='bounce'){const x=(e.x-W/2)/C.f*C.d;burst(x,5,0)}else if(k==='done'){POST.fl=.16;POST.w=.8;POST.wr=.01;POST.wx=.5;POST.wy=.6}};
/* ---------- frame ---------- */
const Q1=new T.Quaternion(),Q2=new T.Quaternion(),E1=new T.Euler(),tv=V(),tw=V();
const edge=(a,roll,yaw,o)=>o.setFromEuler(new T.Euler(0,Math.PI/2+yaw,roll,'ZYX')).multiply(Q2.setFromAxisAngle(tw.set(0,0,1),a));
let dk=0;
GFX.frame=(S,dt)=>{time+=dt;UN.uT.value=time;cardN=0;const land=W>H;
 if(S.dish&&dish){dish.t+=dt;const d=C0(land);const sw=Math.sin(time*.25)*.05;place(V(0,.3,0),d.d,(land?44:46)*D2R,d.x,d.y);cam.position.x+=sw}
 else{const f=H/2/Math.tan(15*D2R),d=f*LW/S.L,k=clamp((1/S.depth-1/.64)/(1/.32-1/.64));place(piv,d,lerp(31,20,k)*D2R,W/2,S.cy)}
 const sx=S.shake/C.f*C.d*.35;cam.position.x+=R(-.5,.5)*sx;cam.position.y+=R(-.5,.5)*sx;cam.fov=30/(1+S.zoom*.8);cam.aspect=W/H;cam.near=.5;cam.far=90;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 const showDish=!!(S.dish&&dish);dishG.visible=showDish;board.visible=rail.visible=cuc.visible=!showDish;dishC.visible=showDish;
 const px=C.d/C.f,U=LW/S.L;
 if(!showDish){const n=Math.min(NS,S.segs.length),ab=cuc.geometry.attributes.iAB,cx=(S.cx-W/2)*U;for(let i=0;i<n;i++){const s=S.segs[i],m=(s.a+s.b)/2,b=Math.sin(s.bump*Math.PI);ab.setXY(i,s.a,s.b);DM.position.set(cx+(m-.5)*LW+s.ox*U,TOP+RC+b*.07,0);DM.rotation.set(0,0,b*(i%2?.10:-.10)*Math.min(1,.1/(s.b-s.a)*.3));DM.scale.setScalar(1);DM.updateMatrix();cuc.setMatrixAt(i,DM.matrix)}cuc.count=n;ab.needsUpdate=true;cuc.instanceMatrix.needsUpdate=true;board.position.x=cx;board.scale.x=S.tw*U+.62;
  // cards in the air: near the hand they are close to the camera, at the cucumber they are exactly on it
  const hy=H*.84,dn=C.d*S.depth*.6,cs=S.cs;const at=(x,y,o)=>{const t=clamp((hy-y)/(hy-S.cy),-.3,1);return un(x,y,1/lerp(1/dn,1/C.d,t),o)};let tp=0;const TP=trail.geometry.attributes.position,TC=trail.geometry.attributes.color;
  for(const c of S.cards){const t=clamp((hy-c.y)/(hy-S.cy));let sc=lerp(.6*cs,1,t);if(c.state==='fly'&&c.y<S.cy){if(!c._w){c._w={a:un(c.x,S.cy,C.d),b:V(clamp((c.x-W/2)*U*1.15+R(-.25,.25),-3.5,3.5),R(.45,1.6),-2.78),r:R(-.5,.5),y:R(-.5,.5)}}const q=clamp((S.cy-c.y)/(S.cy+70));tv.lerpVectors(c._w.a,c._w.b,q);edge(c.ang,lerp(0,c._w.r,q),lerp(0,c._w.y,q),Q1);c._q=q;if(q>=.97&&!c._st){c._st=1;stuck.push({p:c._w.b.clone(),q:Q1.clone(),c:c.card,t:0});if(stuck.length>52)stuck.shift()}if(c._st)continue;putCard(tv,Q1,1,c.card,S.zone&&c.hit?3:0)}
   else{at(c.x,c.y,tv);if(c.state==='fly'){const al=ss(.35,.95,t);edge(c.ang,lerp(-.9,0,al),lerp(-.55,0,al),Q1)}else{tv.y=Math.max(tv.y,.06);E1.set(-1.2+c.ang*.3,c.ang,.2);Q1.setFromEuler(E1)}putCard(tv,Q1,sc,c.card,S.zone&&c.state==='fly'?3:0)}
   if(c.state==='fly'){(c._t=c._t||[]).push(tv.clone());if(c._t.length>9)c._t.shift();const w0=.16*sc;for(let i=1;i<c._t.length&&tp<16*24*6-6;i++){const A=c._t[i-1],B=c._t[i],ka=(i-1)/9,kb=i/9,col=S.zone?[1.6,.8,.15]:[.55,.62,.8];const v=(P,k,sg)=>{TP.setXYZ(tp,P.x+sg*w0*k*.4,P.y+sg*w0*k,P.z);TC.setXYZ(tp,col[0]*k*k*.6,col[1]*k*k*.6,col[2]*k*k*.6);tp++};v(A,ka,-1);v(A,ka,1);v(B,kb,1);v(A,ka,-1);v(B,kb,1);v(B,kb,-1)}}}
  trail.geometry.setDrawRange(0,tp);TP.needsUpdate=TC.needsUpdate=true;
  if(S.held){un(S.held.x,S.held.y,dn,tv);E1.set(-.38+Math.sin(time*2)*.02,S.held.drag?0:-.12,S.held.drag?0:.09);Q1.setFromEuler(E1);putCard(tv,Q1,.6*cs,S.held.card,S.zone?3:0);const n2=Math.min(4,S.left-1);for(let i=0;i<n2;i++){un(W/2-W*.0-(i+1)*3*cs,hy+10*cs+(i+1)*2,dn*1.02+i*.03,tv);E1.set(-.38,.1,.16+i*.05);Q1.setFromEuler(E1);if(!S.held.drag||1){DM.position.copy(tv);cardBack(tv,Q1,.6*cs)}}}}
 else{trail.geometry.setDrawRange(0,0);const ab=dishC.geometry.attributes.iAB,n=Math.min(NS,dish.it.length);for(let i=0;i<n;i++){const s=dish.it[i],t=clamp((dish.t-.15-i*.022)/.34),y=(1-t*t)*2.4;ab.setXY(i,s.a,s.b);DM.position.set(s.p.x,s.p.y+y+(t>=1?0:0),s.p.z);DM.rotation.copy(s.e);DM.rotation.x+=(1-t)*3;DM.scale.setScalar(t>0?1.45:0.0001);DM.updateMatrix();dishC.setMatrixAt(i,DM.matrix)}DM.rotation.order='XYZ';dishC.count=n;ab.needsUpdate=true;dishC.instanceMatrix.needsUpdate=true;const g=clamp((dish.t-.5-n*.022)/.3);for(const k in garn){garn[k].position.y=(1-g*g)*2;garn[k].visible=g>0}}
 for(const s of stuck){s.t+=dt;const w=Math.exp(-s.t*7)*Math.sin(s.t*60)*.12;Q1.copy(s.q).multiply(Q2.setFromAxisAngle(tw.set(0,1,0),w));putCard(s.p,Q1,1,s.c)}
 cardI.count=cardN;cardI.instanceMatrix.needsUpdate=true;cardI.geometry.attributes.iC.needsUpdate=true;
 for(const b of bitL){b.l-=dt;b.v.y-=9.5*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<.015){b.p.y=.015;b.v.set(0,0,0)}}bitL=bitL.filter(b=>b.l>0);const bn=[0,0,0];bitL.forEach(b=>{DM.position.copy(b.p);DM.rotation.set(0,0,0);const k=b.r*Math.min(1,b.l*3);DM.scale.set(k,b.c===0?k*1.3:k*.7,k);DM.updateMatrix();bits[b.c].setMatrixAt(bn[b.c]++,DM.matrix)});bits.forEach((o,i)=>{o.count=bn[i];o.instanceMatrix.needsUpdate=true});
 const u1=slash.material.uniforms.uK;u1.value*=Math.exp(-dt*9);slash.visible=u1.value>.02&&!showDish;slash.quaternion.copy(cam.quaternion);const u2=ringM.material.uniforms.uK;u2.value*=Math.exp(-dt*6);ringM.scale.setScalar(ringM.scale.x+dt*6);ringM.visible=u2.value>.02&&!showDish;
 lamps.forEach((o,i)=>{o.rotation.z=Math.sin(time*.8+i)*.03});
 POST.rad*=Math.exp(-dt*7);POST.ca*=Math.exp(-dt*7);POST.fl*=Math.exp(-dt*4);if(POST.w>0){POST.wr+=dt*1.2;POST.w=Math.max(0,POST.w-dt*1.8)}POST.zone+=((S.zone&&!showDish?1:0)-POST.zone)*Math.min(1,dt*4);
 const u=pm.out.uniforms,z=POST.zone;u.uR.value.set(POST.rx,POST.ry,POST.rad,POST.ca);u.uW.value.set(POST.wx,POST.wy,POST.wr,POST.w);u.uTint.value.set(1+z*.05,1,1-z*.12);u.uE.value=.74;u.uAsp.value=W/H;u.uFl.value.set(POST.fl,POST.fl*.85,POST.fl*.6);u.uSat.value=1.1;
 ren.info.autoReset=false;ren.info.reset();ren.setRenderTarget(RT);ren.clear();ren.render(scene,cam);GFX.info={calls:ren.info.render.calls,tris:ren.info.render.triangles};post()};
const C0=land=>{const f=H/2/Math.tan(15*D2R),w=land?Math.min(W*.44,H*1.05):Math.min(W*.92,H*.5);return{d:f*3.5/w,x:land?W*.235:W*.47,y:land?H*.52:H*.215}};
function cardBack(p,q,sc){putCard(p,q.clone().multiply(Q2.setFromAxisAngle(tw.set(0,1,0),Math.PI)),sc,{r:'2',s:'♠'})}
GFX.resize=(w,h)=>{const ch=w!==W||h!==H;W=w;H=h;if(ch||!RT)targets()};
let at=0,an=0,lvl=0,prev=0,done=false;GFX.adapt=raw=>{if(document.hidden||raw>1||done){at=an=0;return}at+=raw;an++;if(at<1.8||an<4)return;const v=at/an;at=an=0;if(prev&&v>prev*.93){done=true;lvl--;scale=[1,.8,.66,.5][lvl];targets();return}prev=0;if(v>.0235&&lvl<3){prev=v;lvl++;scale=[1,.8,.66,.5][lvl];targets()}};
GFX.init=cv=>{try{ren=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'});if(!ren.capabilities.isWebGL2)throw new Error('webgl2');const gl=ren.getContext();hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.autoClear=false;ren.setClearColor(lin(0x07080f),1);
 scene=new T.Scene();cam=new T.PerspectiveCamera(30,1,.5,90);buildLights();buildRoom();const mm=cucM();cuc=mkCuc(mm);dishC=mkCuc(mm);buildCards();buildFx();buildPost();GFX.ok=true;GFX.dbg={scene,cam,C,ren,POST}}catch(e){console.warn('3D unavailable, using the 2D view:',e.message||e);GFX.ok=false}return GFX.ok};
})();
