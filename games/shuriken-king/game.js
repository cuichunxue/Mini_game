'use strict';
/* ===== 基本 ===== */
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,rand=(a=0,b=1)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt)),ease=t=>t*t*(3-2*t),$=s=>document.querySelector(s);
let seed=7;const srnd=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+seed/4294967296*(b-a)};
const FONT='Yuji,"Yu Mincho","Hiragino Mincho ProN",serif';
/* ===== 描画器 ===== */
const canvas=$('#world');
const R3=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R3.outputEncoding=THREE.sRGBEncoding;R3.toneMapping=THREE.ACESFilmicToneMapping;R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.05,160);scene.add(cam);
const tex=(w,h,fn,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t};
const std=(c,r=.7,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:0,envMapIntensity:.6},o));
const additive=o=>Object.assign({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide},o);
const glowTex=tex(128,128,(g,w)=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#fff');q.addColorStop(.18,'rgba(255,255,255,.62)');q.addColorStop(.5,'rgba(255,255,255,.16)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,w,w)});
const smokeTex=tex(128,128,(g,w)=>{for(let i=0;i<26;i++){const x=64+srnd(-26,26),y=64+srnd(-26,26),r=srnd(14,32),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.2)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,w,w)}});
const glow=(c,s,o=1)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial(additive({map:glowTex,color:c,opacity:o})));m.scale.set(s,s,1);return m};
/* 光 */
const hemi=new THREE.HemisphereLight(0x9cc4e8,0x2a2028,.6),moon=new THREE.DirectionalLight(0xbfdcff,2.1),front=new THREE.DirectionalLight(0x8fb0d8,.55);
moon.position.set(-5,13,-24);moon.target.position.set(0,0,-9);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.bias=-.0008;moon.shadow.normalBias=.03;
Object.assign(moon.shadow.camera,{left:-9,right:9,top:15,bottom:-14,near:2,far:50});front.position.set(3,6,8);
const fireA=new THREE.PointLight(0xff8a35,2.2,13,1.6),fireB=new THREE.PointLight(0xff8a35,2.2,13,1.6),burstL=new THREE.PointLight(0xffb060,0,16,1.5);
fireA.position.set(-3.4,1.6,-6);fireB.position.set(3.4,1.6,-10);scene.add(hemi,moon,moon.target,front,fireA,fireB,burstL);
{const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(20,16,12),new THREE.MeshBasicMaterial({color:0x1b2b40,side:THREE.BackSide})));
 const p=(x,y,z,a,b,c,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(i,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(a,b,c)}));m.position.set(x,y,z);s.add(m)};
 p(-4,12,-12,7,9,12,4);p(13,2,-4,5,2,.6,2.4);p(-13,2,4,5,2,.6,2.4);p(5,14,9,1.6,2,2.6,5);
 const g=new THREE.PMREMGenerator(R3);scene.environment=g.fromScene(s,.03).texture;g.dispose()}
/* ===== 画像 ===== */
const loader=new THREE.TextureLoader();let loaded;const assetsReady=new Promise(r=>loaded=r);let left=2;const done=()=>{if(--left<=0)loaded()};
const stoneTex=loader.load('assets/stone.webp',done,undefined,done),skyTex=loader.load('assets/sky.webp',done,undefined,done);
stoneTex.encoding=skyTex.encoding=THREE.sRGBEncoding;stoneTex.wrapS=stoneTex.wrapT=THREE.RepeatWrapping;stoneTex.anisotropy=8;
/* 空: 月は道の正面に置く */
const skyU={map:{value:skyTex},tint:{value:new THREE.Color(1,1,1)},gain:{value:1},hor:{value:new THREE.Color()}};
const skyM=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:skyU,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;uniform sampler2D map;uniform vec3 tint,hor;uniform float gain;void main(){vec3 c=pow(texture2D(map,v).rgb,vec3(2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(l),clamp(gain-1.,0.,1.)*.65)*tint;c=mix(hor,c,smoothstep(.03,.3,v.y));gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}'}));
skyM.renderOrder=-10;skyM.frustumCulled=false;scene.add(skyM);
function placeSky(){const d=120,h=2*Math.tan(cam.fov*Math.PI/360)*d,w=h*cam.aspect,H=Math.max(h*.74,w/1.777*1.12),W=H*1.777;skyM.scale.set(W,H,1);skyM.userData.w=W;
 const land=cam.aspect>1;skyM.position.set((land?-.137:-.137)*W+(land?0:w*.02),H*.5-h*.075,-d)}
/* ===== 幕ごとの景色 ===== */
const PERIOD=26,REPEAT=3;
const STAGES=[
 {key:'bamboo',act:'第一幕',name:'竹林の参道',sky:[1.1,1.1,1.1],gain:1,fog:0x33526e,near:9,far:58,hemi:[0x9cc4e8,0x2a2028,.62],moon:[0xbfdcff,2.2],fire:0xff8a35,ground:0x66707e,exp:1.1,leaf:[0xc23a1c,0xd08428,0x8e2414],lamp:0xffb45e},
 {key:'snow',act:'第二幕',name:'雪の山寺',sky:[1.25,1.3,1.45],gain:1.4,fog:0x7088a8,near:7,far:50,hemi:[0xcfe0f5,0x59657c,.8],moon:[0xe2eeff,1.9],fire:0xffa050,ground:0xb4bccb,exp:1.0,leaf:[0xffffff,0xe4efff,0xcfe0f4],lamp:0xffc070},
 {key:'fire',act:'第三幕',name:'炎の城下',sky:[2.1,.82,.4],gain:1.75,fog:0x5a2a1c,near:8,far:52,hemi:[0xffa070,0x3a1a18,.55],moon:[0xffc090,1.9],fire:0xff6a1e,ground:0x74594c,exp:1.05,leaf:[0xff8a2a,0xffc24a,0xff5a1e],lamp:0xff8a35},
 {key:'blood',act:'終幕',name:'血月の天守',sky:[2.2,.38,.42],gain:1.8,fog:0x3a1220,near:8,far:54,hemi:[0xd890a8,0x201020,.55],moon:[0xff9aa0,2.2],fire:0xff5a2a,ground:0x6c545e,exp:1.12,leaf:[0xd01c2c,0x8a1020,0xff5a50],lamp:0xff7a50}];
const track=new THREE.Group();scene.add(track);
let stageKey='',env=null,lampGlow=[],flames=[],propSlots=[];
const _o=new THREE.Object3D(),_c=new THREE.Color(),_v=new THREE.Vector3(),_v2=new THREE.Vector3(),_m=new THREE.Matrix4();
const box=(w,h,d,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const g=new THREE.BoxGeometry(w,h,d);if(rx||ry||rz)g.applyMatrix4(_m.makeRotationFromEuler(new THREE.Euler(rx,ry,rz)));g.translate(x,y,z);return g};
const cyl=(a,b,h,n,x=0,y=0,z=0,rx=0,rz=0)=>{const g=new THREE.CylinderGeometry(a,b,h,n);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);return g};
function merge(list){ // 頂点色つきで一つにまとめる [geo,色]
 let n=0,k=0;for(const[g]of list){n+=g.attributes.position.count;k+=g.index?g.index.count:g.attributes.position.count}
 const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Float32Array(n*3),I=new(n>65535?Uint32Array:Uint16Array)(k);let a=0,b=0;const c=new THREE.Color();
 for(const[g,col]of list){const q=g.attributes,m=q.position.count;P.set(q.position.array,a*3);N.set(q.normal.array,a*3);U.set(q.uv.array,a*2);c.set(col===undefined?0xffffff:col).convertSRGBToLinear();for(let i=0;i<m;i++)C.set([c.r,c.g,c.b],(a+i)*3);if(g.index)for(let i=0;i<g.index.count;i++)I[b++]=g.index.array[i]+a;else for(let i=0;i<m;i++)I[b++]=a+i;a+=m;g.dispose()}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(P,3));o.setAttribute('normal',new THREE.BufferAttribute(N,3));o.setAttribute('uv',new THREE.BufferAttribute(U,2));o.setAttribute('color',new THREE.BufferAttribute(C,3));o.setIndex(new THREE.BufferAttribute(I,1));return o}
const vmat=(r=.65,o)=>std(0xffffff,r,Object.assign({vertexColors:true},o));
function inst(geo,mat,list,{cast=false,recv=false,col}={}){const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((f,i)=>{_o.position.set(f[0],f[1],f[2]);_o.rotation.set(f[4]||0,f[3]||0,f[5]||0);const s=f[6]||1;_o.scale.set(s*(f[7]||1),s*(f[8]||1),s*(f[7]||1));_o.updateMatrix();m.setMatrixAt(i,_o.matrix);if(col)m.setColorAt(i,_c.set(col(i)).convertSRGBToLinear())});m.castShadow=cast;m.receiveShadow=recv;m.frustumCulled=false;env.add(m);return m}
const repeat=fn=>{const a=[];for(let p=-1;p<REPEAT;p++)for(const f of fn(p)){const g=f.slice();g[2]-=p*PERIOD;a.push(g)}return a};
function toriiGeo(snow,c1,c2){const L=[],W=4.15,H=5.5;
 for(const s of[-1,1]){L.push([cyl(.21,.27,H,18,s*W,H/2,0,0,s*.035),c1],[cyl(.31,.35,.5,18,s*(W+.1),.25,0),0x15181e],[cyl(.24,.24,.16,18,s*(W-.07),4.72,0),0x15181e])}
 L.push([box(W*2+1.5,.3,.26,0,4.45,0),c1],[box(W*2+1.4,.045,.29,0,4.62,0),c2]);
 const n=14,cv=x=>.42*Math.pow(Math.abs(x)/(W+1.35),2.4);for(let i=0;i<n;i++){const a=-1+2*i/n,b=-1+2*(i+1)/n,x0=a*(W+1.35),x1=b*(W+1.35),xm=(x0+x1)/2,l=(x1-x0)*1.03,r=Math.atan2(cv(x1)-cv(x0),x1-x0),y=5.55+cv(xm);
  const g=(h,d,dy)=>{const q=box(l,h,d);q.rotateZ(r);q.translate(xm,y+dy,0);return q};L.push([g(.28,.34,0),c1],[g(.2,.52,.23),0x10141c],[g(.05,.6,.35),snow?0xf4f8ff:0x46566a]);if(snow)L.push([g(.16,.62,.44),0xf4f8ff])}
 L.push([box(.62,1.02,.12,0,5.02,.12),0x14100f],[box(.7,.06,.16,0,5.53,.13),0xc99548],[box(.7,.06,.16,0,4.5,.13),0xc99548],[box(.06,1.0,.16,.33,5.02,.13),0xc99548],[box(.06,1.0,.16,-.33,5.02,.13),0xc99548]);return merge(L)}
function lanternGeo(snow){const s=0x6c7580,d=0x474e58,L=[[box(.78,.16,.78,0,.08,0),d],[box(.56,.14,.56,0,.22,0),s],[cyl(.13,.17,.72,10,0,.62,0),s],[box(.58,.12,.58,0,1.02,0),s],[cyl(.0,.62,.36,4,0,1.72,0),d],[cyl(.07,.07,.16,8,0,1.96,0),s]];
 L[4][0].rotateY(Math.PI/4);for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]])L.push([box(.07,.46,.07,x*.2,1.3,z*.2),s]);if(snow){const g=cyl(0,.6,.3,4,0,1.83,0);g.rotateY(Math.PI/4);L.push([g,0xf6faff])}return merge(L)}
const leafTex=tex(256,256,(g,w)=>{g.clearRect(0,0,w,w);g.translate(128,10);for(let i=0;i<11;i++){g.save();g.translate((i%2?1:-1)*i*1.2,i*17);g.rotate((i%2?-1:1)*(.55+srnd(0,.55)));const l=srnd(74,112),q=g.createLinearGradient(0,0,0,l);q.addColorStop(0,'#27404a');q.addColorStop(1,'#63899a');g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(11,l*.4,0,l);g.quadraticCurveTo(-11,l*.4,0,0);g.fill();g.restore()}g.fillStyle='#37525c';g.fillRect(-2,0,4,200)});
const flameTex=tex(128,256,(g,w,h)=>{for(let i=0;i<40;i++){const y=h-srnd(0,190),r=mix(46,8,(h-y)/200)*srnd(.6,1.1),x=64+srnd(-20,20)*(y/h),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,210,120,.42)');q.addColorStop(.5,'rgba(255,110,24,.2)');q.addColorStop(1,'rgba(255,40,0,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}});
const bannerTex=tex(128,320,(g,w,h)=>{const q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,'#6b1118');q.addColorStop(.5,'#c42c22');q.addColorStop(1,'#6e1219');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#e9d0a2';g.fillRect(6,0,4,h);g.fillRect(w-10,0,4,h);g.beginPath();g.arc(64,84,42,0,TAU);g.fill();g.beginPath();g.moveTo(64,152);for(let i=0;i<4;i++)g.lineTo(64+(i%2?9:-9),180+i*30);g.stroke()});
function setStage(i){const T=STAGES[i];if(stageKey===T.key)return;stageKey=T.key;seed=91+i*17;
 if(env){track.remove(env);env.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!o.material.userData.keep)o.material.dispose()})}
 env=new THREE.Group();track.add(env);lampGlow=[];flames=[];
 const snow=i===1,fog=new THREE.Color(T.fog).convertSRGBToLinear();scene.fog=new THREE.Fog(0,T.near,T.far);scene.fog.color.copy(fog);R3.setClearColor(T.fog);
 skyU.tint.value.setRGB(...T.sky);skyU.gain.value=T.gain;skyU.hor.value.copy(fog).multiplyScalar(1.05);
 hemi.color.set(T.hemi[0]);hemi.groundColor.set(T.hemi[1]);hemi.intensity=T.hemi[2];moon.color.set(T.moon[0]);moon.intensity=T.moon[1];fireA.color.set(T.fire);fireB.color.set(T.fire);R3.toneMappingExposure=T.exp;
 // 石畳
 const gl=PERIOD*4,path=new THREE.PlaneGeometry(8.2,gl,1,1),uv=path.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*2.05,uv.getY(k)*gl/4);
 const pm=std(T.ground,snow?.85:.58,{map:stoneTex,bumpMap:stoneTex,bumpScale:.05,envMapIntensity:.5});
 const pl=new THREE.Mesh(path,pm);pl.rotation.x=-Math.PI/2;pl.position.z=PERIOD-gl/2;pl.receiveShadow=true;env.add(pl);
 const soil=new THREE.Mesh(new THREE.PlaneGeometry(70,gl),std([0x18231f,0xdde8f6,0x2a1a16,0x1d1218][i],.95,{envMapIntensity:.2}));soil.rotation.x=-Math.PI/2;soil.position.set(0,-.05,PERIOD-gl/2);soil.receiveShadow=true;env.add(soil);
 if(snow){const st=tex(256,1024,(g,w,h)=>{g.clearRect(0,0,w,h);for(let k=0;k<420;k++){const e=srnd()<.62,x=e?(srnd()<.5?srnd(0,46):srnd(210,256)):srnd(0,w),y=srnd(0,h),r=e?srnd(14,40):srnd(4,20);for(const yy of[y,y-h,y+h]){const q=g.createRadialGradient(x,yy,0,x,yy,r);q.addColorStop(0,'rgba(244,249,255,.6)');q.addColorStop(1,'rgba(244,249,255,0)');g.fillStyle=q;g.fillRect(x-r,yy-r,r*2,r*2)}}},[1,gl/PERIOD]);const s=new THREE.Mesh(new THREE.PlaneGeometry(8.2,gl),std(0xffffff,.9,{map:st,transparent:true,depthWrite:false}));s.rotation.x=-Math.PI/2;s.position.set(0,.012,PERIOD-gl/2);s.receiveShadow=true;env.add(s)}
 // 縁石と柵
 const curb=repeat(()=>{const a=[];for(const s of[-1,1])for(let z=0;z<13;z++)a.push([s*4.22,.1,-z*2]);return a});inst(new THREE.BoxGeometry(.3,.26,1.96),std(snow?0xe8f0fa:0x59636e,.85),curb,{recv:true});
 const red=i===2?0x3a1a14:0x8e2a1e,rail=merge([[box(.13,1.05,.13,0,.52,0),red],[box(.2,.1,.2,0,1.08,0),0x141a22],[box(.09,.11,2.02,0,.84,-1),red],[box(.07,.08,2.02,0,.42,-1),red],...(snow?[[box(.13,.06,2.02,0,.92,-1),0xf5f9ff]]:[])]);
 inst(rail,vmat(.6),repeat(()=>{const a=[];for(const s of[-1,1])for(let z=0;z<13;z++)if(i!==2||srnd()<.6)a.push([s*4.75,0,-z*2,0,i===2?srnd(-.15,.15):0,i===2?srnd(-.12,.12):0]);return a}),{cast:true});
 // 鳥居と灯籠
 const tg=toriiGeo(snow,[0xc33420,0xb23a26,0x7a2416,0xa01c1c][i],[0xe6713a,0xd8683a,0xb0502a,0xe05038][i]);inst(tg,vmat(.5),repeat(()=>[[0,0,-20.5]]),{cast:true});
 const shi=tex(64,96,(g)=>{g.clearRect(0,0,64,96);g.fillStyle='#fbf1da';g.beginPath();g.moveTo(14,0);g.lineTo(44,0);g.lineTo(34,30);g.lineTo(56,34);g.lineTo(30,94);g.lineTo(12,88);g.lineTo(28,50);g.lineTo(8,48);g.fill()});
 inst(new THREE.PlaneGeometry(.34,.5),new THREE.MeshStandardMaterial({map:shi,alphaTest:.4,side:THREE.DoubleSide,roughness:.9,emissive:0x6a6258}),repeat(()=>{const a=[];for(let k=-4;k<=4;k++)a.push([k*.82,3.92-.32*(1-(k/4.5)**2),-20.42]);return a}));
 {const c=new THREE.CatmullRomCurve3([-4,-2,0,2,4].map(x=>new THREE.Vector3(x,4.32-.5*(1-(x/4)**2),0))),g=new THREE.TubeGeometry(c,20,.055,6);inst(g,std(0xc9a86a,.95),repeat(()=>[[0,0,-20.42]]))}
 const lz=[-3.5,-10,-16.5,-23.5],lp=repeat(()=>lz.flatMap(z=>[[-4.75,0,z],[4.75,0,z]]));inst(lanternGeo(snow),vmat(.8),lp,{cast:true});
 inst(new THREE.BoxGeometry(.34,.4,.34),new THREE.MeshBasicMaterial({color:new THREE.Color(T.lamp).multiplyScalar(1.7)}),lp.map(p=>[p[0],1.3,p[2]]));
 {const g=new THREE.PlaneGeometry(1,1),m=new THREE.MeshBasicMaterial(additive({map:glowTex,color:T.lamp,opacity:.5}));const a=inst(g,m,lp.map(p=>[p[0]*.97,1.32,p[2]+.2,0,0,0,2.6]));a.renderOrder=2;lampGlow.push(m);
  const f=new THREE.PlaneGeometry(1,1);f.rotateX(-Math.PI/2);const m2=new THREE.MeshBasicMaterial(additive({map:glowTex,color:T.lamp,opacity:.34}));inst(f,m2,lp.map(p=>[p[0]*.82,.03,p[2],0,0,0,4.6]));lampGlow.push(m2)}
 // 幟
 if(i!==2){const bg=merge([[cyl(.035,.035,3.5,6,-.42,1.75,0),0x2a1a14],[box(1.0,.05,.05,.05,3.42,0),0x9a743f]]);const bp=repeat(()=>[-6.5,-13.2,-24.8].flatMap(z=>[[-5.1,0,z],[5.1,0,z]]));inst(bg,vmat(.7),bp);
  const fm=new THREE.MeshStandardMaterial({map:bannerTex,side:THREE.DoubleSide,roughness:.85,envMapIntensity:.3});fm.onBeforeCompile=sway(.09);inst((()=>{const g=new THREE.PlaneGeometry(.84,2.3,3,8);g.translate(.06,2.24,0);return g})(),fm,bp)}
 // 木々
 if(i===0||i===3){const L=[];let y=0;const seg=.72,n=17,pts=[];for(let k=0;k<n;k++){const r=.085*(1-k*.022);pts.push([r*.97,k*seg],[r*1.18,k*seg+.03],[r*.98,k*seg+.07])}
  const bg=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),7),blood=i===3;
  const st=repeat(()=>{const a=[];for(let k=0;k<(blood?46:92);k++){const s=srnd()<.5?-1:1,x=s*(5.9+Math.pow(srnd(),1.5)*11);a.push([x,-.3,-srnd(0,PERIOD),srnd(0,TAU),srnd(-.06,.06),-s*srnd(-.02,.13),srnd(.75,1.35),srnd(.7,1.3)])}return a});
  const cs=blood?[0x5a2a38,0x3c1c2a,0x703040]:[0x4f7a72,0x3c5f62,0x5f8a78,0x2f4d56];inst(bg,std(0xffffff,.5,{envMapIntensity:.7}),st,{col:k=>cs[k%cs.length]});
  const lf=new THREE.PlaneGeometry(2.1,2.1),lm=new THREE.MeshStandardMaterial({map:leafTex,alphaTest:.35,side:THREE.DoubleSide,roughness:.7,color:blood?0xd06a78:0xd6ffe8,envMapIntensity:.4});lm.onBeforeCompile=sway(.12);
  const ls=[];st.forEach((p,k)=>{for(let q=0;q<(blood?3:4);q++)ls.push([p[0]+srnd(-1.1,1.1)-Math.sign(p[0])*srnd(0,1.6),srnd(2.6,9.4),p[2]+srnd(-1,1),srnd(-.7,.7),srnd(-.5,.5),srnd(0,TAU),srnd(.7,1.5)])});inst(lf,lm,ls)}
 if(i===1){const L=[[cyl(.16,.24,3,8,0,1.5,0),0x4a3a34]];for(let k=0;k<5;k++){const y=2.2+k*1.35,r=1.75-k*.3;L.push([cyl(.05,r,1.7,9,0,y,0),0x2d4a4a],[cyl(.04,r*.86,1.2,9,0,y+.36,0),0xf2f8ff])}
  inst(merge(L),vmat(.9),repeat(()=>{const a=[];for(let k=0;k<30;k++){const s=srnd()<.5?-1:1;a.push([s*(7+Math.pow(srnd(),1.3)*13),-.2,-srnd(0,PERIOD),srnd(0,TAU),0,0,srnd(.75,1.5)])}return a}));
  const h=[];for(let k=0;k<1;k++)h.push(1);inst(new THREE.SphereGeometry(1,12,8,0,TAU,0,1.6),std(0xeaf2ff,.95),repeat(()=>{const a=[];for(const s of[-1,1])for(let k=0;k<9;k++)a.push([s*srnd(5.4,8),-.2,-srnd(0,PERIOD),0,0,0,srnd(.5,1.3),1.3,.55]);return a}),{recv:true})}
 if(i>=2){// 町家と塀
  const wall=i===2?0x4a3428:0x2a2028,L=[[box(4.4,3,5.6,0,1.5,0),wall],[box(4.6,.2,5.8,0,3.05,0),0x1a1210]];for(let k=0;k<5;k++)L.push([box(.12,3,.12,-2.24,1.5,-2.4+k*1.2),0x1a1210]);for(const s of[-1,1]){const g=box(3.2,.18,6.6,0,0,0,0,0,s*.52);g.translate(s*-1.35,3.75,0);L.push([g,0x20242c])}L.push([box(.3,.3,6.7,0,4.55,0),0x14181e]);
  const hs=repeat(()=>{const a=[];for(const s of[-1,1])for(let k=0;k<3;k++)a.push([s*srnd(8.4,9.6),0,-4-k*8.6+srnd(-.6,.6),s<0?Math.PI:0,0,i===2?srnd(-.05,.05):0,srnd(.95,1.2)]);return a});inst(merge(L),vmat(.8),hs);
  inst(new THREE.PlaneGeometry(1,1.1),new THREE.MeshBasicMaterial({color:i===2?0xff8a30:0xff9a58}),hs.flatMap(p=>[-1.8,0,1.8].map(q=>[p[0]-Math.sign(p[0])*2.72*p[6]*1.0,1.5,p[2]+q,-Math.sign(p[0])*Math.PI/2])));
  if(i===2){const fp=repeat(()=>{const a=[];for(const s of[-1,1])for(let k=0;k<7;k++)a.push([s*srnd(5.8,9.5),srnd(1.2,4.6),-srnd(0,PERIOD),0,0,0,srnd(2.2,4.6),1,1.4]);return a}),m=new THREE.MeshBasicMaterial(additive({map:flameTex,opacity:.85}));const g=new THREE.PlaneGeometry(1,1);const f=inst(g,m,fp);flames.push({m:f,list:fp})}}
 if(i===3){// 天守
  const L=[];let y=0;for(let k=0;k<5;k++){const w=17-k*2.9,h=3.5;L.push([box(w,h,6,0,y+h/2,0),0x8a7078]);const g=cyl(w*.5,w*.72,1.5,4,0,y+h+.6,0);g.rotateY(Math.PI/4);g.scale(1,1,.55);L.push([g,0x18131c]);for(let q=0;q<5-k*.5;q++)L.push([box(.8,1.2,.2,(q-(4-k*.5)/2)*w/6,y+h/2,3.05),0xffb060]);y+=h+1}
  const k=new THREE.Mesh(merge(L),new THREE.MeshBasicMaterial({vertexColors:true,fog:false,color:0x6a3a48}));k.position.set(-15,2,-88);k.scale.setScalar(1.5);k.userData.fixed=1;env.add(k)}
 placeSky()}
const windU={value:0};
function sway(a){return s=>{s.uniforms.wt=windU;s.vertexShader='uniform float wt;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float sp=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*.9;
 #else
 float sp=0.;
 #endif
 float sk=.5-uv.y+.5;transformed.x+=sin(wt*1.7+sp+position.y*1.3)*${a.toFixed(3)}*sk;transformed.z+=cos(wt*1.3+sp+position.x*2.)*${(a*1.3).toFixed(3)}*sk;`)}}
function envTick(t,dist){windU.value=t;track.position.z=dist%PERIOD;for(const c of env.children)if(c.userData.fixed)c.position.z=-88-track.position.z;
 const f=.82+.12*Math.sin(t*11)+.09*Math.sin(t*17.3);if(lampGlow[0]){lampGlow[0].opacity=.46*f+.06;lampGlow[1].opacity=.3*f+.05}
 fireA.intensity=2.4*f;fireB.intensity=2.4*(.8+.15*Math.sin(t*13+1));const q=track.position.z;fireA.position.z=-3.5+q-(q>4?13:0)-3;fireB.position.z=fireA.position.z-6.5;
 for(const F of flames){F.list.forEach((p,i)=>{_o.position.set(p[0],p[1]+p[6]*.4,p[2]);_o.rotation.set(0,0,Math.sin(t*3+i)*.06);const s=p[6]*(1+.12*Math.sin(t*9+i*2.1));_o.scale.set(p[6]*(1+.1*Math.sin(t*7+i)),s*1.4,1);_o.updateMatrix();F.m.setMatrixAt(i,_o.matrix)});F.m.instanceMatrix.needsUpdate=true}}

/* ===== 忍者: 共通の骨組みに姿勢を入れ、部品ごとに一括描画 ===== */
const MAXN=30;
function limb(r1,r2,len,bulge=.12,n=10){const p=[];for(let i=0;i<=4;i++){const a=i/4*Math.PI/2;p.push([Math.sin(a)*r1,Math.cos(a)*r1])}for(let i=1;i<5;i++){const t=i/5;p.push([mix(r1,r2,t)*(1+bulge*Math.sin(t*Math.PI)),-len*t])}for(let i=0;i<=4;i++){const a=Math.PI/2+i/4*Math.PI/2;p.push([Math.max(1e-4,Math.sin(a)*r2),-len+Math.cos(a)*r2])}return new THREE.LatheGeometry(p.reverse().map(q=>new THREE.Vector2(q[0],q[1])),n)}
const sph=(r,x,y,z,sx=1,sy=1,sz=1,n=12)=>{const g=new THREE.SphereGeometry(r,n,n*.7|0);g.scale(sx,sy,sz);g.translate(x,y,z);return g};
const lathe=(p,n,sz)=>{const g=new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),n);g.scale(1,1,sz);return g};
/* 色の役割: c=装束 a=差し色(帯・襟巻) m=金具 k=黒 */
const G=(()=>{const wraps=(r1,r2,l,n,o)=>{const L=[[limb(r1,r2,l,.1,9),0xffffff]];for(let i=0;i<n;i++){const t=(i+.7)/(n+.4),r=mix(r1,r2,t)*1.12;L.push([cyl(r,r,.026,9,0,-l*t,0,(i%2?.16:-.16)),o])}return merge(L)};
 return{
 torso:merge([[lathe([[.001,-.08],[.17,-.07],[.185,0],[.165,.1],[.18,.24],[.212,.36],[.2,.46],[.12,.53],[.001,.55]],14,.66),0xffffff],[box(.05,.5,.03,.05,.22,.128,.1,0,-.42),0x9aa4b4],[box(.05,.5,.03,-.05,.22,.124,.1,0,.42),0x7f8a9a]]),
 belt:merge([[lathe([[.17,-.06],[.2,-.05],[.2,.05],[.17,.06]],14,.72),0xffffff],[box(.1,.34,.03,.07,-.2,.14,.12,0,.1),0xe0e0e0],[box(.09,.28,.03,-.03,-.17,.145,.12,0,-.14),0xd0d0d0]]),
 skirt:merge([[lathe([[.27,-.25],[.25,-.12],[.19,.02]],12,.8),0xffffff]]),
 head:merge([[sph(.135,0,0,0,.93,1.12,1,16),0xffffff],[sph(.05,0,.02,-.15,1.1,1.5,1,8),0xffffff],[box(.05,.2,.03,.03,-.02,-.17,.3,0,.2),0xffffff]]),
 face:merge([[(()=>{const g=new THREE.SphereGeometry(.139,18,8,Math.PI*.2,Math.PI*.6,Math.PI*.4,Math.PI*.16);g.scale(.93,1.12,1.01);return g})(),0xd8a27c],[box(.05,.014,.02,.05,.042,.128,0,0,-.28),0x140c0a],[box(.05,.014,.02,-.05,.042,.128,0,0,.28),0x140c0a]]),
 plate:merge([[(()=>{const g=new THREE.CylinderGeometry(.14,.14,.055,18,1,true,-.95,1.9);g.scale(.95,1,1.04);g.translate(0,.082,.002);return g})(),0xffffff],[sph(.018,0,.082,.147,1,1,.5,8),0x445566]]),
 eye:merge([[sph(.02,.05,.016,.127,1.35,.42,.5,8),0xffffff],[sph(.02,-.05,.016,.127,1.35,.42,.5,8),0xffffff]]),
 scarf:merge([[lathe([[.001,.09],[.1,.085],[.15,.04],[.16,0],[.13,-.04],[.001,-.05]],14,.92),0xffffff]]),
 ribbon:(()=>{const g=new THREE.BoxGeometry(.15,.3,.018,1,1,1);g.translate(0,-.14,0);return merge([[g,0xffffff]])})(),
 uarm:merge([[limb(.085,.066,.27),0xffffff]]),farm:wraps(.062,.044,.25,3,0x2a2f3a),hand:merge([[sph(.05,0,-.03,.005,.9,1.15,.75,8),0xffffff],[box(.075,.05,.03,0,-.005,-.03),0x8894a6]]),
 thigh:merge([[limb(.115,.1,.4,.16),0xffffff]]),shin:wraps(.082,.05,.38,4,0x20252e),foot:merge([[sph(.075,0,-.01,.045,.72,.6,1.5,10),0xffffff],[box(.1,.02,.23,0,-.048,.045),0x9a8a70]]),
 pad:merge([[(()=>{const g=new THREE.SphereGeometry(.13,12,6,0,TAU,0,1.45);g.scale(1.05,.8,1);return g})(),0xffffff],[cyl(.137,.142,.03,12,0,.015,0),0xc99548]]),
 armor:merge([[lathe([[.2,-.02],[.235,.05],[.24,.2],[.245,.36],[.18,.47]],14,.72),0xffffff],[lathe([[.245,.06],[.25,.075],[.245,.09]],14,.72),0xd8a850],[lathe([[.25,.18],[.255,.195],[.25,.21]],14,.72),0xd8a850],[lathe([[.252,.3],[.257,.315],[.252,.33]],14,.72),0xd8a850]]),
 helm:merge([[(()=>{const g=new THREE.SphereGeometry(.16,16,8,0,TAU,0,1.55);g.translate(0,.03,-.005);return g})(),0xffffff],[cyl(.165,.24,.1,14,0,.0,-.03),0xc8ccd4],[box(.03,.26,.02,.1,.2,.13,-.2,0,-.5),0xe8b24a],[box(.03,.26,.02,-.1,.2,.13,-.2,0,.5),0xe8b24a],[sph(.035,0,.12,.15,1,1,.5,8),0xe8b24a]]),
 mask:merge([[(()=>{const g=new THREE.SphereGeometry(.146,16,8,Math.PI*.18,Math.PI*.64,Math.PI*.46,Math.PI*.34);g.scale(.95,1.1,1.05);return g})(),0xffffff],[sph(.03,0,-.01,.15,.8,1,1,8),0xffffff],[box(.07,.012,.02,0,-.075,.14),0x200808],[cyl(.003,.016,.09,6,.075,.13,.1,.4,-.4),0xf4e6c0],[cyl(.003,.016,.09,6,-.075,.13,.1,.4,.4),0xf4e6c0]]),
 sword:merge([[box(.028,.72,.012,0,.5,0),0xffffff],[box(.1,.02,.07,0,.13,0),0xc99548],[cyl(.018,.018,.25,8,0,0,0),0x20222a]]),
 sheath:merge([[cyl(.026,.022,.72,8,0,-.1,0),0x14161c],[cyl(.02,.02,.22,8,0,.36,0),0x7a1c1c],[cyl(.045,.045,.015,10,0,.25,0),0xc99548]]),
 club:merge([[cyl(.045,.04,.6,10,0,0,0),0x3a2218],[cyl(.14,.09,1.15,10,0,.8,0),0xffffff],...[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17].map(i=>{const a=i*2.1,y=.38+i*.052,r=.09+.04*(y-.25);const g=new THREE.ConeGeometry(.03,.08,5);g.rotateX(Math.PI/2);g.translate(0,0,r+.02);g.rotateY(a);g.translate(0,y,0);return[g,0xc8d0da]})]),
 kite:merge([[(()=>{const g=new THREE.BufferGeometry(),p=[],u=[],n=[];const q=[[0,1.2],[1.1,.25],[0,-.8],[-1.1,.25]];for(const t of[[0,1,2],[0,2,3]])for(const k of t){p.push(q[k][0],q[k][1],Math.abs(q[k][0])*-.12);u.push(q[k][0]*.5+.5,q[k][1]*.5+.5);n.push(0,0,1)}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(u),2));return g})(),0xffffff],[box(.03,2,.03,0,.2,-.02),0x3a2a1a],[box(2.2,.03,.03,0,.25,-.1),0x3a2a1a],[cyl(.3,.3,.012,20,0,.3,.01,Math.PI/2),0x14161c],[cyl(.22,.22,.014,20,0,.3,.012,Math.PI/2),0xb02a20]]),
 log:merge([[cyl(.17,.18,1.1,12,0,.0,0),0x7a5230],[cyl(.172,.172,.02,12,0,.555,0),0xd8b888],[cyl(.182,.182,.02,12,0,-.555,0),0xd8b888],[box(.36,.06,.36,0,.1,0),0xd8c8a0]])
}})();
const partMat={cloth:vmat(.78,{envMapIntensity:.45}),metal:vmat(.32,{metalness:.75,envMapIntensity:1.5}),skin:vmat(.6),kite:vmat(.8,{side:THREE.DoubleSide,emissive:0x261410}),eye:new THREE.MeshBasicMaterial({color:0xffffff,fog:false})};
const MATOF={plate:'metal',pad:'metal',armor:'metal',helm:'metal',sword:'metal',club:'metal',face:'skin',eye:'eye',kite:'kite',mask:'metal'};
const parts={};for(const k in G){const n=MAXN*({uarm:2,farm:2,hand:2,thigh:2,shin:2,foot:2,pad:2,ribbon:4}[k]||1),m=new THREE.InstancedMesh(G[k],partMat[MATOF[k]||'cloth'],n);m.setColorAt(0,_c.set(1,1,1));m.count=0;m.frustumCulled=false;m.castShadow=k!=='eye';m.receiveShadow=false;m.layers.set(0);scene.add(m);parts[k]=m}
/* 骨組み */
const rig=(()=>{const J=(p,x,y,z)=>{const o=new THREE.Object3D();o.position.set(x,y,z);if(p)p.add(o);return o};
 const root=J(null,0,0,0),body=J(root,0,0,0),hip=J(body,0,.86,0),spine=J(hip,0,.06,0),neck=J(spine,0,.53,0),head=J(neck,0,.16,.01);const arm=s=>{const a=J(spine,s*.23,.42,0),e=J(a,0,-.27,0),h=J(e,0,-.26,0),p=J(a,s*.03,-.01,0);p.rotation.z=-s*.35;return{a,e,h,p}},leg=s=>{const a=J(hip,s*.1,-.03,0),k=J(a,0,-.41,0),f=J(k,0,-.4,0);return{a,k,f}};
 const r1=J(neck,.05,.02,-.12),r2=J(r1,0,-.28,0),r3=J(neck,-.05,.02,-.13),r4=J(r3,0,-.28,0),back=J(spine,0,.2,-.17);back.rotation.z=.7;const wp=J(null,0,0,0),kt=J(body,0,1.9,-.35);
 return{root,body,hip,spine,neck,head,R:arm(-1),L:arm(1),rl:leg(-1),ll:leg(1),r1,r2,r3,r4,back,kt}})();
rig.R.h.add(rig.wr=new THREE.Object3D());rig.L.h.add(rig.wl=new THREE.Object3D());rig.wr.rotation.x=1.5;rig.wl.rotation.x=1.5;
const PK=['y','lx','lz','tw','hx','hy','rx','rz','re','ax','az','ae','px','pz','pk','qx','qz','qk'];
const pose=(...v)=>{const o={};PK.forEach((k,i)=>o[k]=v[i]||0);return o};
//             y    lx   lz  tw   hx  hy   右腕x z    肘   左腕x z   肘   右脚x z   膝   左脚x z   膝
const PZ={
 run:  pose(  0,  .5,  0,  0, -.45,0,  .55,-.3,-1.5, .55,.3,-1.5,   0,-.06,.6,   0,.06,.6),
 ready:pose(  0,  .3,  0, .35,-.3,-.3,-.7,-.5,-1.3,-.9,.3,-1.1, -.75,-.25,1.1,-.35,.3,.9),
 windT:pose(  0, -.1,-.1,-.95, 0,.8,-2.5,-.6,-1.35,-1.45,.2,-.2,-.15,-.25,.6,-.9,.2,.75),
 throwT:pose( 0,  .6, .1, .8,-.45,-.6,-1.35,.2,-.1, .6,.6,-.8, .7,-.1,.5,-.95,.1,.8),
 windS:pose(  0, -.2,  0,-.4, .1,.3,-2.75,-.15,-.9,-2.5,.25,-1.0,-.95,-.2,1.2,.25,.2,.5),
 slash:pose(  0,  .85, .2,.5,-.6,-.3,-.75,.45,-.15,-.8,-.4,-.3, .8,-.1,.5,-1.1,.1,1.0),
 leap: pose(  0,  .35, 0,  0,-.25,0,-2.2,-.9,-.5, -2.0,1.0,-.5,-1.5,-.3,2.0,-1.0,.3,1.9),
 kite: pose(  0,  .75, 0,  0,-.75,0,-2.9,-.5,-.25,-2.9,.5,-.25, .55,-.15,.6,.45,.15,.9),
 dead: pose(  0, -.7, .1, .2, .6,0, -.9,-1.3,-.5, -.7,1.4,-.4,-1.0,-.35,.9,-.5,.4,.7),
 stun: pose(  0,  .55, .1, 0, .5,0,  -.1,-.25,-.4,-.2,.25,-.5,-.95,-.3,1.7,.1,.25,1.3),
 roar: pose(  0, -.35, 0,  0,-.3,0,  -.6,-1.2,-1.1,-.6,1.2,-1.1,-.4,-.35,.7,-.4,.35,.7)};
const LOOK=[ // 装束・差し色・目
 {c:0x39455c,a:0xe03222,m:0xaebbd0,e:0xff3a24},{c:0x1f6a70,a:0x4fe6dc,m:0xa8dcd8,e:0x5ff4ff},{c:0x5a3a80,a:0xc284ff,m:0xc8b4e0,e:0xd48cff},{c:0x4a2a22,a:0xe8862a,m:0x9c3a28,e:0xffa030},{c:0x9aa6b8,a:0x3f86ff,m:0xdfe8f4,e:0x9fd0ff},{c:0x2c3038,a:0xffb42e,m:0xc8a868,e:0xffc040}];
const BLOOK=[{c:0x4a2822,a:0xd83020,m:0x8f3a2a,e:0xffa82e},{c:0xc8d4e6,a:0x4a90ff,m:0xe8f2ff,e:0x7fd8ff},{c:0x3c1a18,a:0xff6a1a,m:0xb04a24,e:0xffd040},{c:0x201826,a:0xc81028,m:0x5c5470,e:0xff2038}];
let cnt;const _w=new THREE.Color(1,1,1),_f=new THREE.Color(),_im=new THREE.Matrix4();
function put(k,o,col,fl){const m=parts[k],i=cnt[k]||0;if(i>=m.instanceMatrix.count)return;cnt[k]=i+1;m.setMatrixAt(i,o.matrixWorld||o);_c.set(col).convertSRGBToLinear();if(fl>0)_c.lerp(_f.setRGB(3,2.6,2),fl);m.setColorAt(i,_c)}
const curP={};
function poseNinja(e,t,dt){const C=e.pose||(e.pose=Object.assign({},PZ.run));let b=PZ.run,k=15;const st=e.st;
 if(st==='dead'){b=PZ.dead;k=20}else if(st==='enter')b=PZ.leap;else if(st==='windT')b=PZ.windT,k=13;else if(st==='throwT')b=PZ.throwT,k=34;else if(st==='windS')b=PZ.windS,k=13;else if(st==='slash')b=PZ.slash,k=36;else if(st==='idle'||st==='idle2'||st==='hide')b=PZ.ready,k=10;else if(st==='kite')b=PZ.kite;else if(st==='stun')b=PZ.stun,k=10;else if(st==='roar')b=PZ.roar,k=9;
 for(const q of PK)curP[q]=b[q];
 if(b===PZ.run){const ph=e.phase,s=Math.sin(ph),c=Math.cos(ph);curP.px-=s*1.05;curP.qx+=s*1.05;curP.pk+=Math.max(0,c)*1.1;curP.qk+=Math.max(0,-c)*1.1;curP.tw+=s*.22;curP.y+=Math.abs(c)*.07;curP.rx+=s*.3;curP.ax-=s*.3;if(e.kind===3){curP.lx=.25;curP.hx=-.2;curP.rx=-.5+s*.4;curP.ax=-.5-s*.4}}
 else if(b!==PZ.dead){const w=Math.sin(t*3.2+e.id);curP.y+=w*.01;curP.lx+=w*.03;if(st==='windT'||st==='windS')curP.rx+=Math.sin(t*40)*.04}
 curP.lz-=clamp((e.vx||0)*.1,-.45,.45);
 for(const q of PK)C[q]=damp(C[q],curP[q],k,dt);
 const r=rig,lr=.41*Math.cos(C.px)*Math.cos(C.pz)+.4*Math.cos(C.px+C.pk),ll=.41*Math.cos(C.qx)*Math.cos(C.qz)+.4*Math.cos(C.qx+C.qk);
 r.hip.position.y=(st==='kite'||st==='dead'?.86:Math.max(lr,ll)+.09)+C.y;r.hip.rotation.set(0,C.tw*.4,0);r.spine.rotation.set(C.lx,C.tw*.6,C.lz);r.neck.rotation.set(C.hx,C.hy-C.tw*.3,-C.lz*.6);
 r.R.a.rotation.set(C.rx,0,C.rz);r.R.e.rotation.x=C.re;r.L.a.rotation.set(C.ax,0,C.az);r.L.e.rotation.x=C.ae;
 r.rl.a.rotation.set(C.px,0,C.pz);r.rl.k.rotation.x=C.pk;r.rl.f.rotation.x=-(C.px+C.pk)*.85;r.ll.a.rotation.set(C.qx,0,C.qz);r.ll.k.rotation.x=C.qk;r.ll.f.rotation.x=-(C.qx+C.qk)*.85;
 const v=clamp((e.wind||0)/6),fl=Math.sin(t*13+e.id*2)*.25;r.r1.rotation.set(mix(.2,1.35,v)-C.lx*.4+fl*.5,0,.25+fl*.3);r.r2.rotation.set(fl*1.1,0,fl*.4);r.r3.rotation.set(mix(.15,1.15,v)-C.lx*.4-fl*.4,0,-.25+fl*.3);r.r4.rotation.set(-fl,0,-fl*.4);
 r.root.position.set(e.x,e.y||0,-e.d);r.root.rotation.set(0,e.yaw===undefined?Math.atan2(-e.x*.7,e.d):e.yaw,0);r.root.scale.setScalar(e.scale*(e.vis===undefined?1:e.vis));
 r.body.position.set(0,0,0);r.body.rotation.set(0,0,0);if(e.spinX){r.body.position.y=.9;r.body.rotation.set(e.spinX,0,e.spinZ||0);r.hip.position.y-=.9}
 r.root.updateMatrixWorld(true);
 const L=e.boss?BLOOK[e.look]:LOOK[e.kind]||LOOK[0],F=clamp((e.flash||0)*7),heavy=e.kind===3||e.boss,gh=e.ghost;
 put('torso',r.spine,L.c,F);put('belt',r.hip,L.a,F);put('skirt',r.hip,L.c,F);put('head',r.head,heavy?0x181a20:L.c,F);put('scarf',r.neck,L.a,F);
 if(heavy){if(!e.broken){put('armor',r.spine,L.m,F);put('helm',r.head,L.m,F)}else put('plate',r.head,L.m,F);put('mask',r.head,e.boss?[0xc02818,0xf0f4ff,0x301010,0x18141c][e.look]:0x5a1c18,F)}else{put('face',r.head,0xffffff,F);put('plate',r.head,L.m,F)}
 const m=parts.eye,ie=cnt.eye||0;if(ie<m.instanceMatrix.count){cnt.eye=ie+1;m.setMatrixAt(ie,r.head.matrixWorld);_c.set(gh?0xff3030:L.e).multiplyScalar(st==='windT'||st==='windS'?3.4:1.9);m.setColorAt(ie,_c)}
 for(const[A,s]of[[r.R,-1],[r.L,1]]){put('uarm',A.a,L.c,F);put('farm',A.e,L.c,F);put('hand',A.h,0x1a1d25,F);if(heavy||e.kind===0||e.kind===5)put('pad',A.p,L.m,F)}
 for(const A of[r.rl,r.ll]){put('thigh',A.a,L.c,F);put('shin',A.k,L.c,F);put('foot',A.f,0x1a1d25,F)}
 for(const q of[r.r1,r.r2,r.r3,r.r4])put('ribbon',q,L.a,F);
 if(e.boss&&e.look===0)put('club',r.wr,0x6a6f7a,F);else if(st==='windS'||st==='slash'||e.boss||e.kind===3)put('sword',r.wr,0xf4f8ff,F);if(!e.boss||e.look>0)put('sheath',r.back,0xffffff,F);
 if(e.kind===5&&st==='kite')put('kite',r.kt,0xb8322a,F)}
function drawLog(e){_o.position.set(e.x,e.y+.55,-e.d);_o.rotation.set(e.rx,0,e.rz);_o.scale.setScalar(1);_o.updateMatrix();put('log',_o.matrix,0xffffff,0)}
function beginNinjas(){cnt={}}
function endNinjas(){for(const k in parts){const m=parts[k],n=cnt[k]||0;m.count=n;m.visible=n>0;if(n){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}}
/* ===== 手裏剣 ===== */
const starGeo=(()=>{const s=new THREE.Shape();for(let i=0;i<4;i++){const a=i*Math.PI/2,f=(x,y)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];const p=f(-.25,.12),q1=f(-.27,.62),q2=f(.24,1),q3=f(.1,.42),q4=f(.25,.17);if(!i)s.moveTo(...p);else s.lineTo(...p);s.quadraticCurveTo(...q1,...q2);s.quadraticCurveTo(...q3,...q4)}s.closePath();const h=new THREE.Path();h.absarc(0,0,.2,0,TAU,true);s.holes.push(h);
 const g=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelThickness:.045,bevelSize:.05,bevelOffset:-.05,bevelSegments:2,curveSegments:8});g.translate(0,0,-.006);g.computeVertexNormals();const P=g.attributes.position,C=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const v=mix(1.25,.2,clamp(Math.abs(P.getZ(i))/.045));C[i*3]=C[i*3+1]=C[i*3+2]=v}g.setAttribute('color',new THREE.BufferAttribute(C,3));return g})();
const COL=[0x9cdeff,0xff6727,0x37cfff,0xba75ff],GOLD=0xffcb44,colorOf=(m,g)=>g?GOLD:COL[m];
const starMats=[[0xb8c6d4,0x0a1520,.2],[0xd8a080,0xff4a10,.55],[0xa8d8f0,0x18a0ff,.6],[0xb8a0d8,0x8a30ff,.6],[0xffc850,0xff8a10,.35],[0x8a8a92,0xff2010,.9]].map(([c,e,i])=>std(c,.3,{vertexColors:true,metalness:.8,envMapIntensity:1.5,emissive:e,emissiveIntensity:i}));
/* ===== 手元の腕 ===== */
const hand=new THREE.Group();cam.add(hand);
const handStar=new THREE.Mesh(starGeo,starMats[0]),handGlow=glow(COL[0],.5,.25);
{const cl=vmat(.8,{envMapIntensity:.45}),mt=vmat(.42,{metalness:.6,envMapIntensity:1}),glove=0x2b3140,dk=0x1c212c;
 const A=[],P=[];const fg=limb(.043,.058,.6,.12,16);fg.rotateX(-Math.PI/2);A.push([fg,0x20283a]);
 // 手首の晒し
 for(let i=0;i<5;i++){const r=.0535+i*.0008,g=cyl(r,r,.016,16);g.rotateX(Math.PI/2);g.rotateY(i%2?.1:-.08);g.translate(0,0,.045+i*.0125);A.push([g,i%2?0xc9bfa8:0xe6dcc6])}
 // 籠手
 for(let i=0;i<4;i++){const g=new THREE.CylinderGeometry(.056+i*.004,.06+i*.004,.092,18,1,false,-1.15,2.3);g.rotateX(Math.PI/2);g.translate(0,.004,.17+i*.098);P.push([g,i%2?0x64160f:0x8d2118]);const t=new THREE.TorusGeometry(.0595+i*.004,.0035,6,18,2.3);t.rotateZ(.42);t.translate(0,.004,.126+i*.098);P.push([t,0xb98a42]);for(const x of[-.028,.028])P.push([sph(.0055,x,.052+i*.004,.17+i*.098,1,.6,1,6),0xd0a050])}
 A.push([sph(.047,-.002,.002,-.004,.98,.56,1.18,16),glove],[sph(.03,-.034,-.006,.006,1,.75,1.3,12),glove]);
 // 指: 根元の節から前へ伸び、先を下へ曲げて手裏剣をつまむ
 const seg=(x,y,z,rx,ry,l,r)=>{const g=limb(r,r*.86,l,.03,9);g.rotateX(-Math.PI/2+Math.PI);g.rotateX(rx);g.rotateY(ry);g.translate(x,y,z);A.push([g,glove]);const d=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(rx,ry,0,'YXZ')).multiplyScalar(l);return[x+d.x,y+d.y,z+d.z]};
 for(let i=0;i<4;i++){const x=-.032+i*.0215,r=.0122-.0008*(i===3),L=[.046,.05,.046,.036][i];let p=seg(x,.008-i*.0015,-.042,i?.02-i*.16:.22,.06-i*.05,L,r);p=seg(...p,i?-1.25-i*.1:-.35,.04,.03,r*.9);if(i)seg(...p,-2.5,.02,.022,r*.82);P.push([box(.017,.005,.026,x,.02-i*.002,-.05,.1),0x4a5366])}
 let q=seg(-.044,-.006,.0,.02,.34,.05,.0145);seg(...q,.1,-.12,.036,.0125);
 A.push([box(.07,.006,.05,.001,.026,-.004),dk]);
 hand.add(new THREE.Mesh(merge(A),cl),new THREE.Mesh(merge(P),mt));
 handStar.scale.setScalar(.135);handStar.position.set(-.052,.03,-.118);handStar.rotation.set(-.62,.3,0);handGlow.position.set(-.05,.03,-.13);hand.add(handStar,handGlow);hand.traverse(o=>{o.frustumCulled=false})}
/* ===== 飛び道具の表示 ===== */
const poolOf=(n,f)=>Array.from({length:n},(_,i)=>{const o=f(i);o.visible=false;scene.add(o);return o});
const shotM=poolOf(10,()=>{const g=new THREE.Group(),m=new THREE.Mesh(starGeo,starMats[0]),l=glow(COL[0],1,.8);g.add(m,l);g.m=m;g.l=l;return g});
const beamM=poolOf(16,()=>{const g=new THREE.PlaneGeometry(1,1);const m=new THREE.Mesh(g,new THREE.ShaderMaterial(Object.assign(additive(),{uniforms:{c:{value:new THREE.Color()},a:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 c;uniform float a;void main(){float x=abs(v.x-.5)*2.;float k=exp(-x*x*7.)*.55+exp(-x*x*90.);vec3 o=mix(c,vec3(1.),exp(-x*x*60.)*.8);gl_FragColor=vec4(o,k*a*pow(v.y,1.3));}'})));m.frustumCulled=false;return m});
function beam(m,ax,ay,az,bx,by,bz,w,col,a){ // カメラを向く細い帯
 _v.set(bx-ax,by-ay,bz-az);_v2.set((ax+bx)/2-cam.position.x,(ay+by)/2-cam.position.y,(az+bz)/2-cam.position.z);const x=_v.clone().cross(_v2).normalize().multiplyScalar(w),z=x.clone().cross(_v).normalize();m.matrixAutoUpdate=false;m.matrix.makeBasis(x,_v,z);m.matrix.setPosition((ax+bx)/2,(ay+by)/2,(az+bz)/2);m.matrixWorldNeedsUpdate=true;m.material.uniforms.c.value.set(col);m.material.uniforms.a.value=a;m.visible=true}
const threatM=poolOf(14,()=>{const g=new THREE.Group(),m=new THREE.Mesh(starGeo,starMats[5]),l=glow(0xff3a18,1.5,.8),r=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),std(0x6a5a50,.9,{flatShading:true}));g.add(m,l,r);g.m=m;g.l=l;g.r=r;return g});
const ringMat=()=>new THREE.ShaderMaterial(Object.assign(additive(),{depthTest:false,uniforms:{c:{value:new THREE.Color()},a:{value:1},w:{value:.1}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 c;uniform float a,w;void main(){float r=length(v);float k=smoothstep(1.-w*3.,1.-w,r)*(1.-smoothstep(1.-w*.5,1.,r));if(k*a<.01)discard;gl_FragColor=vec4(c,k*a);}'}));
const ringG=new THREE.PlaneGeometry(2,2),waveM=poolOf(12,()=>new THREE.Mesh(ringG,ringMat())),warnM=poolOf(8,()=>{const m=new THREE.Mesh(ringG,ringMat());m.renderOrder=6;return m});let wi=0;
function wave(x,y,z,c,s,flat){const m=waveM[wi++%12];m.position.set(x,y,z);m.t=0;m.dur=flat?.6:.38;m.s=s;m.flat=flat;m.material.uniforms.c.value.set(c);m.visible=true;if(flat)m.rotation.set(-Math.PI/2,0,0)}
const vortexM=poolOf(3,()=>{const g=new THREE.Group();const k=new THREE.Mesh(new THREE.SphereGeometry(.42,20,14),new THREE.MeshBasicMaterial({color:0x0c0214,fog:false}));g.add(k,glow(0x8a28ff,5,.8));for(let i=0;i<4;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.75+i*.42,.025+.012*i,6,44,4.6),new THREE.MeshBasicMaterial(additive({color:i%2?0xf0d0ff:0x9a3cff,opacity:.8})));r.rotation.set(1.2+i*.12,i*.2,i);g.add(r)}return g});
/* 稲妻 */
const boltN=8,boltG=new THREE.BufferGeometry(),boltP=new Float32Array(boltN*14*4*3),boltC=new Float32Array(boltN*14*4*3),boltI=[];for(let i=0;i<boltN*14;i++)boltI.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);
boltG.setAttribute('position',new THREE.BufferAttribute(boltP,3));boltG.setAttribute('color',new THREE.BufferAttribute(boltC,3));boltG.setIndex(boltI);const boltM=new THREE.Mesh(boltG,new THREE.MeshBasicMaterial(additive({vertexColors:true})));boltM.frustumCulled=false;scene.add(boltM);
let bolts=[];
function drawBolts(dt){bolts=bolts.filter(b=>(b.t-=dt)>0);let n=0;for(const b of bolts.slice(-boltN)){let x=b.a.x,y=b.a.y,z=b.a.z;const f=b.t/.28;for(let i=1;i<=14;i++){const k=i/14,j=i<14?.32:0,X=mix(b.a.x,b.b.x,k)+rand(-j,j),Y=mix(b.a.y,b.b.y,k)+rand(-j,j),Z=mix(b.a.z,b.b.z,k)+rand(-j,j),w=.05+.05*Math.random(),o=n*12;boltP.set([x-w,y-w,z,x+w,y+w,z,X-w,Y-w,Z,X+w,Y+w,Z],o);for(let q=0;q<4;q++)boltC.set([.7*f,1.3*f,2.2*f],o+q*3);x=X;y=Y;z=Z;n++}}boltG.setDrawRange(0,n*6);boltM.visible=n>0;boltG.attributes.position.needsUpdate=boltG.attributes.color.needsUpdate=true}
/* ===== 粒 ===== */
function cloud(N,mapd,add){const g=new THREE.BufferGeometry(),P=new Float32Array(N*3),C=new Float32Array(N*4),S=new Float32Array(N);g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('col',new THREE.BufferAttribute(C,4));g.setAttribute('sz',new THREE.BufferAttribute(S,1));
 const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{map:{value:mapd},k:{value:600}},vertexShader:'attribute float sz;attribute vec4 col;varying vec4 c;uniform float k;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(420.,sz*k/max(.3,-m.z));gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec4 c;uniform sampler2D map;void main(){float a=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(c.rgb,c.a*a);}'}));m.frustumCulled=false;scene.add(m);return{m,g,P,C,S,N,L:[]}}
const glowA=tex(64,64,(g)=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.75)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});
const smoke=cloud(220,smokeTex,false),spark=cloud(620,glowA,true);smoke.m.renderOrder=3;spark.m.renderOrder=4;
let fxQ=1;
function emit3(C,o){if(C.L.length<C.N*(C===spark?1:1))C.L.push(o)}
function sparks(x,y,z,c,n,v,o={}){_c.set(c).convertSRGBToLinear();const r=_c.r,g=_c.g,b=_c.b;n=Math.ceil(n*fxQ);for(let i=0;i<n;i++){const a=rand(0,TAU),e=rand(-.5,1.3),s=v*rand(.25,1);emit3(spark,{x,y,z,vx:Math.cos(a)*Math.cos(e)*s,vy:Math.sin(e)*s,vz:Math.sin(a)*Math.cos(e)*s+(o.back||0),g:o.g===undefined?12:o.g,l:rand(.25,.6)*(o.l||1),s:rand(.05,.14)*(o.s||1),r,G:g,b,d:o.d||1.2,m:0})}}
function puffs(x,y,z,c,n,v,o={}){_c.set(c).convertSRGBToLinear();const r=_c.r,g=_c.g,b=_c.b;n=Math.ceil(n*fxQ);for(let i=0;i<n;i++){const a=rand(0,TAU),s=v*rand(.3,1);emit3(smoke,{x:x+rand(-.2,.2),y:y+rand(-.3,.3),z:z+rand(-.2,.2),vx:Math.cos(a)*s,vy:rand(.2,1)*(o.up===undefined?1:o.up),vz:Math.sin(a)*s*.6,g:0,l:rand(.45,.95)*(o.l||1),s:rand(.8,1.5)*(o.s||1),r,G:g,b,d:2.6,m:0,a:o.a||.55,gr:1.6})}}
function cloudTick(C,dt,sc){C.L=C.L.filter(p=>{p.m+=dt;if(p.m>=p.l)return false;p.vy-=p.g*dt;const q=Math.exp(-p.d*dt);p.vx*=q;p.vz*=q;if(!p.g)p.vy*=q;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt+sc;if(p.g&&p.y<.04){p.y=.04;p.vy*=-.35;p.vx*=.6}return p.z<.5});
 const L=C.L;for(let i=0;i<L.length;i++){const p=L[i],k=p.m/p.l,a=(p.a||1)*(p.a?Math.min(1,k*8)*(1-k):1-k*k);C.P[i*3]=p.x;C.P[i*3+1]=p.y;C.P[i*3+2]=p.z;C.C[i*4]=p.r;C.C[i*4+1]=p.G;C.C[i*4+2]=p.b;C.C[i*4+3]=a;C.S[i]=p.s*(1+(p.gr||0)*k)}C.g.setDrawRange(0,L.length);for(const k in C.g.attributes)C.g.attributes[k].needsUpdate=true;C.m.visible=L.length>0}
/* 舞う葉・雪・火の粉 */
const AIRN=90,airG=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,-.2,.4,.1,.1,-.35,.05,1,0,-.1]),3));g.setIndex([0,2,1,1,2,3]);g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(8),2));g.computeVertexNormals();return g})(),airM=new THREE.InstancedMesh(airG,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),AIRN),air=[];airM.frustumCulled=false;scene.add(airM);
for(let i=0;i<AIRN;i++)air.push({x:rand(-7,7),y:rand(0,7),z:rand(-20,-.6),s:rand(.5,1.3),a:rand(0,TAU),w:rand(1,3.5)});
function airInit(i){STAGES[i].leaf&&air.forEach((p,k)=>airM.setColorAt(k,_c.set(STAGES[i].leaf[k%3]).convertSRGBToLinear().multiplyScalar(i===2?2.4:1)));airM.instanceColor.needsUpdate=true}
function airTick(dt,t,sc,i){const up=i===2?.9:-1,sp=i===1?1.0:i===2?1.1:.75,sz=i===1?.022:i===2?.02:.075;for(let k=0;k<AIRN;k++){const p=air[k];p.y+=up*sp*dt*(.6+p.s*.5);p.x+=(Math.sin(t*.9+p.a)*.6+.5)*dt;p.z+=sc+dt*.5;if(p.y<0)p.y+=7;if(p.y>7)p.y-=7;if(p.x>7)p.x-=14;if(p.z>-.5)p.z-=20;_o.position.set(p.x,p.y,p.z);_o.rotation.set(t*p.w+p.a,t*p.w*.7,p.a);const s=sz*p.s*(i===1||i===2?1:1.1);_o.scale.set(s,s*(i===1||i===2?2.2:1),s);_o.updateMatrix();airM.setMatrixAt(k,_o.matrix)}airM.instanceMatrix.needsUpdate=true}
/* 千刃嵐 */
const STORMN=420,stormG=(()=>{const g=new THREE.BufferGeometry(),p=[0,0,0];for(let i=0;i<4;i++){const a=i*Math.PI/2,f=(x,y)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),0];p.push(...f(-.25,.12),...f(.1,1),...f(.25,.17))}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));const ix=[];for(let i=0;i<4;i++){const b=1+i*3;ix.push(0,b,b+2,b,b+1,b+2)}g.setIndex(ix);return g})(),stormM=new THREE.InstancedMesh(stormG,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:0xffd060,fog:false}),STORMN);stormM.frustumCulled=false;stormM.visible=false;scene.add(stormM);
const stormR=Array.from({length:STORMN},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);for(let i=0;i<STORMN;i++)stormM.setColorAt(i,_c.set(pick([0xffd060,0xfff0b0,0xffa030])).convertSRGBToLinear().multiplyScalar(1.6));
function drawStorm(el){stormM.visible=el>=0;if(el<0)return;const ex=clamp((el-1.55)/.75);for(let i=0;i<STORMN;i++){const r=stormR[i],a=r[0]*TAU+el*(4+3*r[3]),rad=(1.2+3.4*r[1])*mix(1.8,.75,clamp(el/1.5)),y=.3+r[2]*5.4,k=ease(ex)*(1+r[3]);const x=Math.cos(a)*rad*(1+k*1.4),z=-6+Math.sin(a)*rad*.9-k*26*(.4+r[1]);_o.position.set(x,y+k*1.2*(r[1]-.4),z);_o.rotation.set(1.1+r[1],r[2]*2,el*24+i);_o.scale.setScalar((.1+.2*r[3])*clamp(el*3)*(1-ex*.7));_o.updateMatrix();stormM.setMatrixAt(i,_o.matrix)}stormM.instanceMatrix.needsUpdate=true}
/* 金の巻物(回復) */
const scrollM=new THREE.Group();{const m=new THREE.Mesh(merge([[cyl(.1,.1,.62,14,0,0,0,0,Math.PI/2),0xf6e6b8],[cyl(.045,.045,.84,10,0,0,0,0,Math.PI/2),0xd89a30],[box(.1,.21,.215,0,0,0),0xc02c20]]),vmat(.4,{emissive:0x6a4a10}));scrollM.add(m,glow(0xffc850,1.9,.75));scrollM.visible=false;scene.add(scrollM)}
/* 崩しどころ */
const weakM=glow(0xffd23a,1.2,1);weakM.material.depthTest=false;weakM.visible=false;weakM.renderOrder=5;scene.add(weakM);

/* ===== 規則 ===== */
const RANKS=[
 {name:'下忍',v:1.18,wind:1.15,fly:1.65,atk:2,cap:7,gap:.95,boss:175,brk:9.5,waves:[[10,[0]],[16,[0,0,2]],[21,[0,1,0,2,3]]]},
 {name:'中忍',v:1.38,wind:.86,fly:1.34,atk:3,cap:9,gap:.72,boss:320,brk:16,waves:[[15,[0,1,2]],[21,[0,1,4,2,3]],[27,[1,4,2,5,3]]]},
 {name:'上忍',v:1.55,wind:.72,fly:1.14,atk:3,cap:10,gap:.66,boss:430,brk:19,waves:[[19,[0,1,5,2]],[26,[1,4,3,2,5]],[32,[1,4,3,2,5,3]]]},
 {name:'影',v:1.72,wind:.6,fly:.98,atk:4,cap:12,gap:.5,boss:500,brk:18,waves:[[23,[1,4,2,3]],[31,[1,4,5,2,3]],[38,[1,4,5,2,3,3]]]}];
const BOSS=[{name:'岩鬼',sub:'金棒の巨忍',scale:1.75},{name:'白狐',sub:'分身の女頭領',scale:1.32},{name:'火車',sub:'炎輪の荒法師',scale:1.6},{name:'影王',sub:'闇に棲む忍の王',scale:1.5}];
const KIND=[{hp:2,v:3.3,sc:1,st:9.5},{hp:1,v:5.6,sc:.95,st:14},{hp:2,v:4,sc:1.02,st:10.5},{hp:5,v:2.5,sc:1.2,st:7},{hp:1,v:4.3,sc:1,st:11.5},{hp:1.5,v:0,sc:1,st:0}];
const TIER=['通常投擲','高速投擲','音速投擲','忍者覚醒','千刃嵐'],RATE=[1,1.25,1.55,2],TDMG=[1,1.15,1.4,2.4],COMBO=[4,8,14],CHAIN=3.6;
const WAVEN=['第一陣','第二陣','第三陣','親玉','無限の陣'];
let S=null,E=[],SH=[],TH=[],FD=[],LOGS=[],sim=false,on={};
const ev=(n,o)=>{if(!sim&&on[n])on[n](o)};
let uid=0;
function newGame(rank,endless,wave=0){const r=RANKS[rank];
 S={rank,endless,wave,startWave:wave,r,life:5,score:0,kills:0,heads:0,shots:0,hits:0,defl:0,hurt:0,combo:0,maxCombo:0,chain:0,energy:0,awake:0,awakeCD:0,storm:0,t:0,real:0,stop:0,slow:0,immune:0,cool:0,mode:0,phase:'travel',pt:0,left:0,gap:0,dist:0,boss:null,cont:wave>0,scroll:null,scrollT:rand(9,14),end:0,hv:1};
 E=[];SH=[];TH=[];FD=[];LOGS=[];S.phase='intro';S.pt=0}
const tier=()=>S.storm>0?4:S.awake>0?3:S.combo>=COMBO[1]?2:S.combo>=COMBO[0]?1:0;
const halfW=d=>Math.min(3.3,d*Math.tan(cam.fov*Math.PI/360)*cam.aspect*.8);
const laneX=(e,d)=>e.lane*halfW(d);
const chest=e=>({x:e.x,y:(e.y||0)+1.18*e.scale,z:-e.d}),headP=e=>({x:e.x,y:(e.y||0)+(e.st==='kite'?1.35:e.st==='run'&&e.kind!==3?1.5:1.62)*e.scale,z:-e.d+(e.st==='run'?.28:.05)*e.scale});
function diffN(){return S.endless?1+Math.max(0,S.wave)*.055:1}
function spawn(kind,o={}){const K=KIND[kind],d=o.d||rand(15,21),e={id:++uid,kind,st:'enter',lane:o.lane===undefined?rand(-1,1):o.lane,d,x:0,y:0,scale:K.sc*rand(.97,1.04),hp:K.hp,max:K.hp,v:K.v*S.r.v*diffN()*rand(.94,1.06),t:0,phase:rand(0,6),step:K.st,hold:rand(9.5,13.5),wt:0,flash:0,vx:0,wind:0,seed:rand(0,6),sub:kind===4?1:0};
 e.x=laneX(e,d);const s=e.x>=0?1:-1;e.from={x:s*rand(5.2,6.8),y:rand(3.2,5.5),d:d+rand(0,3)};e.dur=.7;
 if(kind===5){e.st='kite';e.hold=rand(14,18);e.d=34;e.y=rand(3.4,4.6);e.x=e.lane*3;e.wt=rand(1.5,2.5)}
 if(kind===3)e.lane*=.7;E.push(e);ev('spawn',e);return e}
function spawnBoss(){const i=S.endless?(Math.floor(S.wave/4)+S.rank)%4:S.rank,B=BOSS[i];const e={id:++uid,kind:9,boss:true,look:i,name:B.name,st:'enter',lane:0,d:13,x:0,y:9,scale:B.scale,t:0,phase:0,step:7.5,wt:0,flash:0,vx:0,wind:0,seed:0,brk:0,n:0,ph:1,dur:1};e.from={x:0,y:13,d:17};e.hp=e.max=S.r.boss*(S.endless?.62+S.wave*.045:1);E.push(e);S.boss=e;ev('boss',e)}
function smokeAt(e){ev('puff',chest(e))}
/* 狙い: 画面座標で一番近い的を選ぶ */
const _pr=new THREE.Vector3();let VW=375,VH=633;
function proj(p){_pr.set(p.x,p.y,p.z).project(cam);return{x:(_pr.x*.5+.5)*VW,y:(.5-_pr.y*.5)*VH,front:_pr.z<1}}
const pxPer=d=>VH/(2*Math.tan(cam.fov*Math.PI/360)*Math.max(.4,d));
function acquire(x,y){let best=null,bs=1e9;const pad=clamp(VW*.07,26,46);
 for(const h of TH){if(h.dead)continue;const p=proj(h),r=pxPer(-h.z)*h.r,q=Math.max(0,Math.hypot(p.x-x,p.y-y)-r);if(q<pad*1.25){const s=q*1.5-26+(-h.z)*.4;if(s<bs){bs=s;best={h}}}}
 if(S.scroll&&!S.scroll.dead){const p=proj(S.scroll),q=Math.hypot(p.x-x,p.y-y);if(q<pad*1.3&&q<bs){bs=q*1.1;best={s:S.scroll}}}
 for(const e of E){if(e.st==='dead'||e.st==='gone'||e.st==='enter'&&e.t<.25)continue;const a=proj({x:e.x,y:e.y,z:-e.d}),b=proj({x:e.x,y:e.y+1.85*e.scale,z:-e.d}),w=pxPer(e.d)*.34*e.scale,dx=Math.max(0,Math.abs(x-(a.x+b.x)/2)-w),dy=y<b.y?b.y-y:y>a.y?y-a.y:0,q=Math.hypot(dx,dy);
  if(q<pad){const s=q*2+Math.hypot(x-a.x,(y-(a.y+b.y)/2)*.5)*.2+e.d*.6-(e.st==='windS'?14:0);if(s<bs){const hp=proj(headP(e)),hr=Math.max(11,pxPer(e.d)*.2*e.scale);bs=s;best={e,head:Math.hypot(x-hp.x,y-hp.y)<hr*1.25}}}}
 return best}
const DMG=[1,1.3,1,.5],COOL=[.225,.52,.45,.7],SPD=[62,50,80,46];
const muzzle=new THREE.Vector3(.2,1.35,-.7);
function fire(x,y){if(S.cool>0||S.storm>0||S.life<=0||S.phase==='clear'||S.phase==='intro'&&S.pt<.4)return;const T=tier(),t=acquire(x,y),m=S.mode,g=T===3;S.cool=COOL[m]/RATE[T];S.shots++;let to;
 if(t)to=t.e?(t.head?headP(t.e):chest(t.e)):t.h||t.s;else{_v.set(x/VW*2-1,1-y/VH*2,.5).unproject(cam).sub(cam.position).normalize();let k=30;if(_v.y<0)k=Math.min(k,-cam.position.y/_v.y);to={x:cam.position.x+_v.x*k,y:Math.max(.02,cam.position.y+_v.y*k),z:cam.position.z+_v.z*k,miss:k<30}}
 const a={x:muzzle.x,y:muzzle.y,z:muzzle.z},L=Math.hypot(to.x-a.x,to.y-a.y,to.z-a.z),s={a,p:{...a},to:{x:to.x,y:to.y,z:to.z},tg:t,m,g,T,t:0,dur:Math.max(.05,L/(SPD[m]*(1+T*.2))),ground:to.miss};SH.push(s);ev('throw',s)}
const dist3=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function addEnergy(n){if(S.storm>0)return;const o=S.energy;S.energy=Math.min(100,S.energy+n);if(S.energy===100&&o<100)ev('charged')}
function comboUp(){const b=tier();S.combo++;S.maxCombo=Math.max(S.maxCombo,S.combo);S.chain=CHAIN;if(!S.awake&&S.awakeCD<=0&&S.combo>=COMBO[2]){S.awake=5;ev('awake')}else if(tier()>b&&!S.awake)ev('tier',tier())}
function score(n){const v=Math.round(n*(1+Math.min(30,S.combo)*.05));S.score+=v;return v}
function deal(e,dmg,o={}){if(e.st==='dead'||e.st==='gone')return;const p=o.head?headP(e):chest(e);
 if(e.ghost){e.st='gone';smokeAt(e);ev('clone',p);return}
 if(e.kind===4&&e.sub&&!o.storm){e.sub=0;LOGS.push({x:e.x,y:e.y||0,d:e.d,vy:3.4,vx:rand(-1.5,1.5),rx:0,rz:0,w:rand(-5,5),t:0});smokeAt(e);ev('sub',p);e.lane=clamp(-Math.sign(e.lane||1)*rand(.35,1),-1,1);e.d=Math.min(17,e.d+rand(1,3));const s=e.lane>0?1:-1;e.x=laneX(e,e.d);e.from={x:e.x+s*1.5,y:4.6,d:e.d+1};e.st='enter';e.t=0;e.dur=.55;return}
 let k=1,clang=false;if(o.head&&!o.splash)k=2;
 if(e.kind===3&&!e.broken&&!o.storm){if(o.m===0&&!o.head&&!o.g){k*=.4;clang=true}else if(o.m===1)k*=2}
 if(e.boss){if(e.st==='enter'){k=0}else if(e.st==='stun')k*=1.9;if(o.storm)k=1}
 const v=dmg*k;e.hp-=v;e.flash=.14;
 if(!e.boss&&e.kind!==3&&!o.splash)e.d+=.25;
 ev('impact',{p,m:o.m,g:o.g,head:o.head&&!o.splash,kill:e.hp<=0,clang,e,v});
 if(e.kind===3&&!e.broken&&e.hp<=2.5&&e.hp>0){e.broken=true;ev('break',p)}
 if(e.boss){if(e.st==='windT'||e.st==='windS'||e.st==='charge'){e.brk+=v;if(e.brk>=S.r.brk){e.st='stun';e.t=0;e.brk=0;e.y=0;S.slow=.5;addEnergy(12);S.score+=500;ev('stun',p)}}
  if(e.ph===1&&e.hp<=e.max*.5&&e.hp>0&&e.st!=='stun'){e.ph=2;e.st='roar';e.t=0;ev('rage',e)}
  if(!o.storm){addEnergy(.13*v);S.chain=Math.max(S.chain,1.6)}}
 if(e.hp<=0)kill(e,o,p)}
function kill(e,o,p){const st0=e.st,saved=st0==='windS'||st0==='windT';e.st='dead';e.t=0;e.vy=rand(3.5,6);e.side=rand(-3,3);e.back=rand(4,9)*(o.g||o.m===1?1.5:1);e.spinX=.01;e.sx=-rand(5,10);e.sz=rand(-4,4);
 if(e.boss){S.boss=null;S.kills++;S.slow=1.5;S.end=0;TH=[];for(const q of E)if(q!==e&&q.st!=='dead'){q.st='gone';smokeAt(q)}const v=score(3000);S.phase='bossdown';S.pt=0;ev('bossdown',{p,v,e});return}
 S.kills++;if(o.head&&!o.splash)S.heads++;comboUp();let n=100,l='';if(o.head&&!o.splash){n+=60;l='急所'}if(saved&&!o.storm){n+=80;l=st0==='windT'?'阻止':'見切り'}const v=score(n);if(!o.storm)addEnergy(o.head?6.5:4.5);ev('kill',{p,v,l,e,storm:o.storm})}
function hurt(p,why){if(S.immune>0||S.storm>0||S.life<=0||S.phase==='bossdown'||S.phase==='clear')return;S.life--;S.hurt++;S.immune=1.25;S.combo=0;S.chain=0;if(S.awake>0){S.awake=0;S.awakeCD=10}ev('hurt',{x:p.x,why});if(S.life<=0){S.slow=1.2;S.phase='dead';S.pt=0;ev('dead')}}
function threat(e,type,o={}){const h0=e.boss?1.45:1.4,s={x:e.x-(o.off||0)-.3*e.scale*(e.boss?1:1),y:(e.y||0)+h0*e.scale,z:-e.d+.5};if(type==='bomb')s.y=e.y+.7;const big=type==='rock'||type==='wheel';TH.push({type,a:s,x:s.x,y:s.y,z:s.z,to:{x:clamp(e.x*.12+(o.tx||0),-.5,.5),y:big?1.25:1.5,z:-.4},t:-(o.delay||0),dur:S.r.fly*(big?1.45:type==='bomb'?1.4:1)*rand(.95,1.08)*(o.k||1)*Math.max(.7,(e.d/13)),arc:big?1.6:type==='bomb'?.8:rand(.15,.6),r:big?.55:.26,hp:big?3:1,from:e,spin:rand(0,6)});ev('cast',{e,type})}
function hitThreat(h,s){h.hp-=(s.m===1?2:1)*(s.g?3:1);h.flash=.1;S.hits++;if(h.hp>0){ev('chip',h);return}h.dead=true;S.defl++;addEnergy(4);S.chain=Math.max(S.chain,CHAIN*.7);const v=score(80);ev('deflect',{h,v,back:h.from&&h.from.st!=='dead'});
 const f=h.from;if(f&&f.st!=='dead'&&f.st!=='gone'&&!f.ghost){SH.push({a:{x:h.x,y:h.y,z:h.z},p:{x:h.x,y:h.y,z:h.z},to:chest(f),tg:{e:f},m:0,g:false,T:1,t:0,dur:.22,back:true,dmg:f.boss?4:3,ret:true})}}
function impact(s){const g=s.g;if(s.tg&&s.tg.h){if(!s.tg.h.dead)hitThreat(s.tg.h,s);if(s.m!==1&&s.m!==2)return}
 if(s.tg&&s.tg.s){if(!s.tg.s.dead){s.tg.s.dead=true;S.hits++;if(S.life<5)S.life++;addEnergy(30);S.score+=300;ev('scroll',s.tg.s)}return}
 const e=s.tg&&s.tg.e,base=(s.dmg||DMG[s.m])*(s.ret?1:TDMG[s.T]),at=s.to;let hit=false;
 if(e&&e.st!=='dead'&&e.st!=='gone'){hit=true;deal(e,base,{m:s.m,g,head:s.tg.head})}else if(s.ground&&!s.ret)ev('miss',s);
 const live=E.filter(q=>q!==e&&q.st!=='dead'&&q.st!=='gone'&&q.st!=='enter');
 if(s.m===1||g&&s.m===0){const R=s.m===1?(g?4.4:3.1):2.6;for(const q of live)if(dist3(chest(q),at)<R*(q.boss?1.3:1)){deal(q,base*.8,{m:s.m,g,splash:1});hit=true}for(const h of TH)if(!h.dead&&h.t>0&&dist3(h,at)<R*.8)hitThreat(h,s);ev('boom',{p:at,m:s.m,g})}
 if(s.m===2&&e){let l=chest(e);const used=[e];for(let i=0;i<(g?5:3);i++){const q=live.filter(q=>!used.includes(q)&&q.st!=='dead'&&dist3(chest(q),l)<7.5).sort((a,b)=>dist3(chest(a),l)-dist3(chest(b),l))[0];if(!q)break;const c=chest(q);ev('bolt',{a:l,b:c});deal(q,base,{m:2,g,splash:1});used.push(q);l=c}}
 if(s.m===3&&!s.ret){FD.push({x:at.x,y:Math.max(1.1,at.y),z:at.z,t:0,g,done:false});ev('field',at)}
 if(hit&&!s.ret&&!(s.tg&&s.tg.h))S.hits++}
function storm(){if(S.energy<100||S.storm>0||S.life<=0||!/wave|boss/.test(S.phase))return false;S.energy=0;S.storm=2.7;S.rel=false;S.immune=3.4;ev('storm');return true}
/* ===== 進行 ===== */
function startPhase(p){S.phase=p;S.pt=0;ev('phase',p)}
function beginWave(){const w=S.wave;if(S.endless){const B=RANKS[S.rank],k=1+w*.055;S.r={...B,wind:Math.max(.42,B.wind/k),fly:Math.max(.72,B.fly/k),cap:Math.min(14,B.cap+(w>>1)),atk:Math.min(7,B.atk+(w>>2))}}const b=S.endless?w%4===3:w===3;if(b){startPhase('boss');spawnBoss();return}
 if(S.endless){S.left=8+Math.floor(w*1.6);const all=[0,0,1,2,4,3,5];S.pool=all.slice(0,Math.min(7,3+w+S.rank))}else{S.left=S.r.waves[w][0];S.pool=S.r.waves[w][1]}
 S.total=S.left;S.gap=.2;S.first=true;startPhase('wave')}
const atkN=()=>{let n=0;for(const e of E)if(e.st==='windT'||e.st==='windS'||e.st==='throwT')n++;return n};
function waveTick(dt){S.gap-=dt;const live=E.filter(e=>e.st!=='dead').length;
 if(S.left>0&&S.gap<=0&&live<S.r.cap){const n=Math.min(S.left,S.first?2:Math.random()<.35?2:1,S.r.cap-live);for(let i=0;i<n;i++){let k=S.first?S.pool[0]:pick(S.pool);if(k===3&&E.filter(e=>e.kind===3&&e.st!=='dead').length>=2)k=0;if(k===5&&E.filter(e=>e.kind===5&&e.st!=='dead').length>=2)k=1;if(S.total-S.left===0&&S.rank===0&&S.wave===2)k=3;if(S.rank===0&&S.wave===1&&S.left===8)k=2;spawn(k,{lane:n>1?(i?rand(.25,1):rand(-1,-.25)):undefined});S.left--}S.first=false;S.gap=S.r.gap*rand(.7,1.3)/diffN()}
 if(S.left<=0&&live===0&&!TH.some(h=>!h.dead)){ev('waveclear');S.wave++;S.pt=0;startPhase('travel')}}
function bossTick(e,dt){const W=S.r.wind*(e.ph===2?.86:1);const go=(s)=>{e.st=s;e.t=0;e.brk=0};
 switch(e.st){
 case'enter':break;
 case'roar':if(e.t>1.3){go('idle');e.wt=.4}break;
 case'stun':e.vx=0;if(e.t>2.7){go('idle');e.wt=.5}break;
 case'idle':{const tx=Math.sin(S.t*.7+e.seed)*.75*halfW(e.d);e.vx=clamp((tx-e.x)*1.6,-2.4,2.4);e.x+=e.vx*dt;e.d=damp(e.d,e.look===0?11.5:12.5,1.6,dt);
  if(e.t>e.wt){const L=[['volley','rock','charge'],['volley','clone','charge','clone'],['wheel','volley','charge','wheel'],['volley','clone','charge','wheel','storm']][e.look];e.act=L[e.n++%L.length];
   if(e.act==='charge')go('charge');else if(e.act==='clone'){clones(e);go('hide')}else go('windT');ev('tell',e)}break}
 case'windT':if(e.t>W*(e.act==='rock'||e.act==='wheel'?1.25:1)){go('throwT');const n=e.act==='volley'?2+(e.ph===2?1:0)+(S.rank>1?1:0):e.act==='storm'?6:e.ph===2?2:1;for(let i=0;i<n;i++)threat(e,e.act==='rock'?'rock':e.act==='wheel'?'wheel':'star',{delay:i*(e.act==='volley'||e.act==='storm'?.3:.65),off:(i-(n-1)/2)*.7,tx:(i-(n-1)/2)*.25})}break;
 case'throwT':if(e.t>.7){go('idle');e.wt=rand(1.0,1.7)*(e.ph===2?.7:1);if(e.ph===2&&E.filter(q=>q.st!=='dead').length<3+S.rank*.5&&e.n%2)for(const l of[-.8,.8])spawn(pick([0,1,S.rank?4:0]),{lane:l,d:16})}break;
 case'charge':e.vx=-e.x*1.2;e.x+=e.vx*dt;e.phase+=e.step*1.7*dt;e.d-=dt*6.2*Math.min(1,e.t*2+.2);if(e.d<4.6){e.d=4.6;const b=e.brk;go('windS');e.brk=b}break;
 case'windS':if(e.t>W*.95){go('slash')}break;
 case'slash':if(e.t>.14&&!e.hitDone){e.hitDone=true;ev('slash',e);hurt(e,'slash')}if(e.t>.55){e.hitDone=false;e.st='enter';e.t=0;e.dur=.7;e.from={x:e.x,y:0,d:e.d};e.toD=12.5;e.jump=3.2}break;
 case'hide':if(e.t>4.2||!E.some(q=>q.ghost&&q.st!=='gone')){for(const q of E)if(q.ghost&&q.st!=='gone'){threat(q,'star',{delay:rand(0,.3)});q.st='gone';smokeAt(q)}go('windT');e.act='volley'}else{e.vx=0}break}}
function clones(e){smokeAt(e);const L=[-.85,0,.85].sort(()=>Math.random()-.5);const n=S.rank>2?3:2,k=halfW(12);e.x=L[0]*k*.95;e.d=12;smokeAt(e);for(let i=1;i<=n;i++){const q={...e,pose:null,id:++uid,boss:true,ghost:true,x:(i<3?L[i]*k*.95:rand(-.5,.5)*k),d:i<3?12:14.5,st:'idle2',t:0};E.push(q);smokeAt(q)}ev('clones',e)}
function step(dt){const real=dt;S.real+=real;if(S.stop>0){S.stop-=real;dt*=.08}if(S.slow>0){S.slow-=real;dt*=.28}
 if(S.storm>0){S.storm=Math.max(0,S.storm-real);dt*=.12;if(!S.rel&&S.storm<1.05){S.rel=true;ev('release');for(const h of TH)h.dead=true;for(const e of E.slice())if(e.ghost){e.st='gone'}else if(e.boss){if(e.st==='hide')e.st='idle';deal(e,e.max*.17,{m:0,g:true,storm:1})}else deal(e,99,{m:0,g:true,storm:1});if(S.rank<2&&S.life<5)S.life++}}
 S.t+=dt;S.pt+=dt;S.cool-=real;S.immune-=real;S.awakeCD-=dt;
 if(S.awake>0){S.awake-=dt;if(S.awake<=0){S.awake=0;S.awakeCD=16;S.combo=0;ev('awakeEnd')}}
 if(S.storm<=0&&(S.phase==='wave'||S.phase==='boss')){S.chain-=dt;if(S.chain<=0&&S.combo&&!S.awake){S.combo=0}}
 const P=S.phase;
 if(P==='intro'){if(S.pt>1.7)beginWave()}
 else if(P==='travel'){const T=2.5,a=clamp((S.pt-dt)/T),b=clamp(S.pt/T);S.dist+=(ease(b)-ease(a))*PERIOD;if(S.pt>=T+.15)beginWave()}
 else if(P==='wave')waveTick(dt);
 else if(P==='bossdown'){if(S.pt>1.9){if(S.endless){S.wave++;if(S.life<5)S.life++;startPhase('travel')}else startPhase('clear')}}
 // 回復の巻物
 if(P==='wave'||P==='boss'){S.scrollT-=dt;if(S.scrollT<=0&&!S.scroll){const s=Math.random()<.5?-1:1;S.scroll={x:-s*5,y:3.4,z:-11,s,t:0};S.scrollT=S.life<3?rand(16,22):rand(24,34)}}
 if(S.scroll){const q=S.scroll;q.t+=dt;q.x+=q.s*1.5*dt;q.y=3.3+Math.sin(q.t*2.2)*.5;if(Math.abs(q.x)>5.6||q.dead)S.scroll=null}
 for(const s of SH){s.t+=real*(S.slow>0?.55:1);const k=clamp(s.t/s.dur);if(s.tg){const g=s.tg.e?(s.tg.e.st==='dead'||s.tg.e.st==='gone'?null:s.tg.head?headP(s.tg.e):chest(s.tg.e)):s.tg.h&&!s.tg.h.dead?s.tg.h:s.tg.s;if(g){s.to.x=g.x;s.to.y=g.y;s.to.z=g.z}}for(const q of['x','y','z'])s.p[q]=mix(s.a[q],s.to[q],k);if(k>=1&&!s.done){s.done=true;impact(s)}}SH=SH.filter(s=>!s.done);
 for(const f of FD){f.t+=dt;if(f.done)continue;for(const e of E){if(e.st==='dead'||e.st==='gone'||e.boss||e.st==='enter')continue;const c=chest(e),D=Math.hypot(c.x-f.x,c.z-f.z);if(D<(f.g?5.5:4.2)){const k=1-Math.exp(-dt*4);e.x=mix(e.x,f.x,k);e.d=mix(e.d,-f.z,k);e.held=.12}}
  if(f.t>.75){f.done=true;ev('boom',{p:f,m:3,g:f.g});for(const e of E.slice())if(e.st!=='dead'&&dist3(chest(e),f)<(f.g?4.4:3.2))deal(e,(e.boss?2.4:2.2)*TDMG[f.g?3:tier()%4],{m:3,g:f.g,splash:1});for(const h of TH)if(!h.dead&&h.t>0&&dist3(h,f)<3)hitThreat(h,{m:1,g:false})}}FD=FD.filter(f=>f.t<.9);
 for(const h of TH){if(h.dead)continue;h.t+=dt;if(h.t<=0){const f=h.from;if(f&&f.st!=='dead'){h.a.x=h.x=f.x;h.a.z=h.z=-f.d+.5}else h.dead=true;continue}const k=clamp(h.t/h.dur);h.k=k;h.x=mix(h.a.x,h.to.x,k);h.y=mix(h.a.y,h.to.y,k)+Math.sin(k*Math.PI)*h.arc;h.z=mix(h.a.z,h.to.z,k);if(k>=1){h.dead=true;hurt(h,h.type)}}TH=TH.filter(h=>!h.dead);
 for(const e of E){e.t+=dt;e.flash=Math.max(0,e.flash-real);const ox=e.x;
  if(e.st==='dead'){const g=S.phase==='bossdown'&&e.boss?.8:1;e.d+=e.back*dt*g;e.x+=e.side*dt;e.vy-=15*dt;e.y=(e.y||0)+e.vy*dt;e.spinX+=e.sx*dt;e.spinZ=(e.spinZ||0)+e.sz*dt;if(e.y<0){e.y=0;e.vy=Math.abs(e.vy)*.3;e.back*=.6;e.sx*=.4;e.sz*=.4}if(e.t>(e.boss?1.7:.62)&&!e.out){e.out=true;e.st='gone';ev('vanish',chest(e))}continue}
  e.wind=damp(e.wind,e.st==='run'||e.st==='charge'?e.v||6:e.st==='kite'?4:.8,6,dt);
  if(e.st==='enter'){const k=clamp(e.t/e.dur),d1=e.toD||(e.boss?13:e.d1||(e.d1=e.d)),x1=e.boss?0:laneX(e,d1);e.x=mix(e.from.x,x1,k);e.d=mix(e.from.d,d1,k);e.y=mix(e.from.y,0,k*k)+Math.sin(k*Math.PI)*(e.jump||.9);if(k>=1){e.y=0;ev('land',e);e.toD=0;e.jump=0;if(e.boss){e.st=e.intro?'idle':'roar';e.intro=1;e.wt=.7}else e.st='run';e.t=0;e.d1=0}continue}
  if(e.boss){if(!e.ghost)bossTick(e,dt);continue}
  if(e.held>0){e.held-=dt;e.vx=0;continue}
  if(e.st==='run'){const sp=e.v;e.phase+=e.step*dt;e.d-=sp*dt;const a=e.kind===1?.34:e.kind===4?.26:.1,X=clamp(e.lane+Math.sin(S.t*(e.kind===1?3.1:1.7)+e.seed)*a,-1,1)*halfW(e.d);e.x=damp(e.x,X,6,dt);if(Math.sin(e.phase)*Math.sin(e.phase-e.step*dt)<0)ev('foot',e);
   if(e.kind===2&&e.d<=e.hold){e.st='idle';e.t=0;e.wt=rand(.2,.8)}
   else if(e.d<=(e.kind===3?4.9:4.5)){if(atkN()<S.r.atk+1&&S.phase!=='bossdown'){e.st='windS';e.t=0;ev('tell',e)}else e.d=e.kind===3?4.9:4.5+.0,e.d+=sp*dt*.9}}
  else if(e.st==='idle'){const X=Math.sin(S.t*.9+e.seed)*.9*halfW(e.d);e.x=damp(e.x,X,1.3,dt);if(e.t>e.wt&&atkN()<S.r.atk){e.st='windT';e.t=0;ev('tell',e)}}
  else if(e.st==='windT'){if(e.t>S.r.wind){e.st='throwT';e.t=0;threat(e,'star')}}
  else if(e.st==='throwT'){if(e.t>.45){e.st='idle';e.t=0;e.wt=rand(1.1,2.2)}}
  else if(e.st==='windS'){if(e.t>S.r.wind*(e.kind===3?1.25:1)){e.st='slash';e.t=0}}
  else if(e.st==='slash'){if(e.t>.1&&!e.hitDone){e.hitDone=true;ev('slash',e);hurt(e,'slash')}if(e.t>.42){e.hitDone=false;e.from={x:e.x,y:0,d:e.d};e.d1=0;e.toD=rand(12,16);e.jump=2.6;e.lane=rand(-1,1);e.st='enter';e.t=0;e.dur=.75}}
  else if(e.st==='kite'){e.d=damp(e.d,e.hold,1.4,dt);e.x=damp(e.x,Math.sin(S.t*.6+e.seed)*halfW(e.d)*.9,1.2,dt);e.y+=Math.sin(S.t*1.7+e.seed)*.35*dt;e.wt-=dt;if(e.wt<0&&e.d<e.hold+2){if(TH.length<3){threat(e,'bomb');e.wt=rand(2.6,3.8)}else e.wt=.5}}
  e.vx=dt>0?(e.x-ox)/dt:0}
 for(const l of LOGS){l.t+=dt;l.vy-=11*dt;l.y=Math.max(0,l.y+l.vy*dt);l.x+=l.vx*dt;l.rx+=l.w*dt*(l.y>0?1:.1)}LOGS=LOGS.filter(l=>l.t<1.4);
 E=E.filter(e=>e.st!=='gone')}
function grade(){const a=S.shots?S.hits/S.shots:0,p=Math.max(0,1-S.hurt/6)*34+clamp(a)*22+clamp(S.heads/Math.max(1,S.kills)/.55)*20+clamp(S.maxCombo/28)*14+clamp(S.defl/8)*10;let g=p>=88?'AAA':p>=76?'AA':p>=62?'A':p>=44?'B':'C';if(S.cont&&g.length>1)g='A';return{g,p}}

/* ===== 音(すべて合成) ===== */
const snd=(()=>{let c=null,ma,sf,mu,nb,next=0,n=0,enabled=true,heat=0,lim={};const mt=m=>440*2**((m-69)/12);
 const ok=(k,g=0)=>{if(!c||!enabled||c.state!=='running')return false;if(k&&g){if(c.currentTime<(lim[k]||0))return false;lim[k]=c.currentTime+g}return true};
 const tone=(f,f2,v,d,ty='sine',dl=0,pan=0,to)=>{const t=c.currentTime+dl,o=c.createOscillator(),g=c.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);let q=g;if(pan&&c.createStereoPanner){q=c.createStereoPanner();q.pan.value=clamp(pan,-1,1);g.connect(q)}q.connect(to||sf);o.start(t);o.stop(t+d+.03)};
 const air=(f,f2,v,d,q=1,ty='bandpass',dl=0,pan=0,to)=>{const t=c.currentTime+dl,s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=nb;s.loop=true;b.type=ty;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);let p=g;if(pan&&c.createStereoPanner){p=c.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p)}p.connect(to||sf);s.start(t,Math.random());s.stop(t+d+.02)};
 /* 和太鼓・三味線・尺八。幕ごとに調と速さが違い、戦いが熱くなると音が増える */
 const TH=[[112,45],[104,43],[126,40],[138,38]],IN=[0,1,5,7,8,12,13,17],MEL=[[0,-1,2,-1,3,-1,2,1,0,-1,-1,-1,3,4,3,-1],[5,-1,4,3,-1,2,3,-1,2,1,0,-1,1,-1,0,-1]];
 const don=(v,dl)=>{tone(98,46,v,.34,'sine',dl,0,mu);air(240,90,v*.5,.12,.6,'lowpass',dl,0,mu)},ka=(v,dl)=>{air(1700,900,v,.05,3,'bandpass',dl,.2,mu);tone(820,600,v*.3,.05,'triangle',dl,0,mu)};
 const pluck=(m,v,dl,d=.32)=>{tone(mt(m),mt(m)*.995,v,d,'sawtooth',dl,-.15,mu);air(3200,1400,v*.7,.03,1.5,'bandpass',dl,-.15,mu)},shaku=(m,v,dl,d)=>{const t=c.currentTime+dl,o=c.createOscillator(),l=c.createOscillator(),lg=c.createGain(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(mt(m)*.965,t);o.frequency.linearRampToValueAtTime(mt(m),t+.13);l.frequency.value=5.2;lg.gain.value=mt(m)*.012;l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.1);g.gain.linearRampToValueAtTime(v*.7,t+d*.7);g.gain.linearRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(mu);o.start(t);l.start(t);o.stop(t+d+.02);l.stop(t+d+.02);air(mt(m)*2,0,v*.25,d*.8,4,'bandpass',dl,0,mu)};
 function seq(){if(!ok())return;const run=mode==='running'&&S,st=S?S.rank:0,[bpm,root]=TH[st],b=run&&(S.phase==='boss'||S.phase==='bossdown'),d=60/(run?bpm*(b?1.08:1):76)/4;if(next<c.currentTime)next=c.currentTime+.05;heat=run?(b?1:S.phase==='wave'?.35+.3*(S.awake>0)+clamp(S.combo/14)*.35:.2):0;
  while(next<c.currentTime+.16){const s=n%16,bar=(n>>4)%4,dl=next-c.currentTime,r=root+(bar===2?-4:bar===3?-2:0);
   if(run){if(s===0||s===6&&heat>.3||s===10||s===14&&heat>.6)don(s===0?.95:.6,dl);if(s===4||s===12||heat>.55&&(s===7||s===15))ka(.24,dl);if(heat>.75&&s%2)ka(.09,dl);
    if(heat>.25&&s%2===0&&(s%4||heat>.5))pluck(r+12+IN[[0,3,2,3,0,4,3,2][s>>1]],.075,dl,.2);if(s%8===0)tone(mt(r-12),mt(r-12),.32,d*7,'triangle',dl,0,mu);
    if(heat>.3&&(n>>5)%2===0){const q=MEL[bar%2][s];if(q>=0&&(heat>.6||s%4===0))pluck(r+24+IN[q],.07,dl,.42)}if((n>>5)%2&&s===0)shaku(r+24+IN[[3,2,4,1][bar]],.1,dl,d*14)}
   else{if(s===0&&bar%2===0)don(.32,dl);if([0,3,6,10].includes(s))pluck(root+12+IN[(s+bar*3)%6],.05,dl,.9);if(s===0&&bar===1)shaku(root+24+IN[3],.06,dl,d*20)}
   n++;next+=d}}
 return{open(e){enabled=e;if(!e){c&&c.suspend();return}try{if(!c){c=new(window.AudioContext||window.webkitAudioContext)();ma=c.createGain();ma.gain.value=.62;const k=c.createDynamicsCompressor();ma.connect(k);k.connect(c.destination);sf=c.createGain();sf.connect(ma);mu=c.createGain();mu.gain.value=.5;mu.connect(ma);nb=c.createBuffer(1,c.sampleRate,c.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;setInterval(seq,30)}c.resume().catch(()=>{})}catch(x){enabled=false}},
 throw_(m,T){if(!ok('t',.05))return;air(700+T*200,4400,.22,.12);if(m===1)air(300,900,.2,.2,.7);if(m===2)tone(2400,500,.05,.1,'sawtooth');if(m===3)tone(220,70,.16,.25)},
 impact(o){if(!ok('i',.03))return;const p=clamp(o.p.x/4,-1,1);if(o.clang){tone(2100,1900,.16,.22,'triangle',0,p);tone(3170,3000,.08,.28,'sine',0,p);air(6000,3000,.12,.05,2,'bandpass',0,p);return}tone(160,46,.42,.2,'sine',0,p);air(3000,420,.32,.12,.9,'bandpass',0,p);if(o.head){tone(1480,1480,.13,.18,'triangle',0,p);tone(2220,2220,.08,.26,'triangle',.04,p)}},
 kill(){if(ok('k',.05)){air(900,200,.26,.3,.6);tone(120,40,.4,.3)}},deflect(){if(!ok())return;tone(1760,2640,.2,.16,'triangle');tone(2640,2640,.12,.34,'sine',.05);air(7000,3500,.2,.07,2)},
 cast(p){if(ok('c',.08))air(1500,500,.2,.25,1,'bandpass',0,p)},tell(p){if(ok('w',.12)){tone(620,930,.09,.16,'square',0,p);tone(930,930,.06,.14,'square',.1,p)}},
 slash(){if(ok())air(5200,700,.5,.2,.8)},hurt(){if(!ok())return;tone(150,34,.8,.45,'triangle');air(900,90,.55,.4,.6)},boom(m){if(!ok('b',.06))return;tone(m===3?90:130,26,.62,.55);air(m===3?500:1600,60,.55,.5,.5,'lowpass')},bolt(){if(ok('z',.05)){air(7600,300,.32,.22);tone(900,90,.07,.12,'sawtooth')}},field(){if(ok())tone(60,240,.3,.75,'sawtooth')},
 foot(p){if(ok('f',.07))tone(120,60,.07,.08,'sine',0,p)},land(b){if(ok('l',.05)){tone(b?80:140,b?24:60,b?.95:.2,b?.6:.14);if(b)air(500,60,.6,.6,.5,'lowpass')}},puff(){if(ok('p',.05))air(700,220,.22,.32,.5)},
 sub(){if(ok()){tone(420,300,.2,.09,'square');tone(330,240,.16,.12,'square',.08)}},brk(){if(ok()){tone(1300,420,.2,.34,'triangle');air(4200,700,.42,.3,1);tone(2500,1200,.1,.3,'triangle',.05)}},
 up(k=0){if(ok())[0,7,12].forEach((v,i)=>tone(mt(62+v+k*2),0,.14,.4,'triangle',i*.06))},charged(){if(ok()){[50,57,62,69].forEach((v,i)=>tone(mt(v),0,.16,.8,'triangle',i*.07));tone(90,40,.6,.5)}},
 storm(){if(!ok())return;air(140,2400,.6,1.6,.8);tone(70,380,.36,1.6,'sawtooth');for(let i=0;i<14;i++)air(900+80*i,3800,.17,.3,1.4,'bandpass',.1*i,Math.sin(i))},release(){if(ok()){air(9000,50,.95,1.2,.5,'lowpass');tone(200,22,.9,1.2)}},
 awake(){if(ok()){tone(110,440,.24,.7,'sawtooth');[62,69,74,81].forEach((v,i)=>tone(mt(v),0,.15,.7,'triangle',i*.07))}},stun(){if(ok()){tone(240,60,.6,.5,'triangle');[74,81].forEach((v,i)=>tone(mt(v),0,.17,.5,'triangle',.08+i*.08))}},scroll(){if(ok())[74,78,81,86].forEach((v,i)=>tone(mt(v),0,.15,.3,'triangle',i*.06))},
 gong(){if(ok()){tone(98,96,.6,2.2);tone(147,145,.25,1.8);tone(233,230,.12,1.4);air(400,200,.3,.5)}},win(){if(ok())[62,69,74,75,79,81,86].forEach((v,i)=>{tone(mt(v),0,.15,.6,'triangle',i*.13);if(i%2===0)don(.7,i*.13)})},lose(){if(ok()){[62,58,57,50].forEach((v,i)=>tone(mt(v),0,.18,.9,'triangle',i*.26));tone(70,40,.6,1.8)}},tap(){if(ok())tone(840,520,.12,.09,'triangle')},stamp(){if(ok()){tone(110,40,.9,.3);air(900,200,.5,.12,.6)}}}})();

/* ===== 画面 ===== */
const buttons=[...document.querySelectorAll('#weapons button')],rankButtons=[...document.querySelectorAll('#ranks button')],titles={pause:'一時停止',end:'戦果',help:'遊び方',settings:'設定',error:'描画エラー'};
const prefs={audio:true,shake:!matchMedia('(prefers-reduced-motion: reduce)').matches,vibrate:false,gap:'normal',quality:'auto',meter:false};
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},num=k=>Number(get(k))||0,put_=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
try{Object.assign(prefs,JSON.parse(get('shuriken-settings-v3')||'{}'))}catch(e){}
const bestKey=r=>'shuriken-best-v3'+(r?'-r'+r:''),ORD=['','C','B','A','AA','AAA'];
let unlocked=Math.min(4,Math.max(1,num('shuriken-rank'))),rank=Math.min(unlocked-1,num('shuriken-rank-sel')),endless=get('shuriken-mode')==='endless',mode='home',popup='',press=null,frameId=0,prev=0;
[60,100,150].forEach((g,r)=>{if(num(bestKey(r))>=g)unlocked=Math.min(4,Math.max(unlocked,r+2))});
const text=(el,v)=>{v=String(v);if(el.textContent!==v)el.textContent=v},cls=(el,c,v)=>{if(el.classList.contains(c)!==!!v)el.classList.toggle(c,!!v)},hide=(el,v)=>{if(el.hidden!==!!v)el.hidden=!!v};
const aim={x:0,y:0,gap:0};let touchMode=matchMedia('(pointer:coarse)').matches,lock=null,shake=0,pain=0,recoil=0,fovK=0,flashT=0,tipT=0,showGuide=0,PRk=1,seen={};
try{seen=JSON.parse(get('shuriken-tips')||'{}')}catch(e){}
const el={hud:$('#hud'),health:$('#health'),clock:$('#clock'),fps:$('#fps'),tallyS:$('#tally small'),tallyB:$('#tally b'),chain:$('#chain'),chainB:$('#chain b'),chainD:$('#chain div'),sp:$('#speed strong'),spn:$('#speed span'),storm:$('#storm'),stormB:$('#storm b'),ret:$('#reticle'),retS:$('#reticle small'),notice:$('#notice'),hurt:$('#hurt'),cinema:$('#cinema'),boss:$('#boss'),bossF:$('#boss u'),bossN:$('#boss b'),bossS:$('#boss s'),tip:$('#tip'),wave:$('#wavebar'),title:$('#act'),guide:$('#touchGuide'),flash:$('#flash')};
for(let i=0;i<5;i++)el.health.append(document.createElement('i'));
for(let i=0;i<30;i++){const s=document.createElement('i');s.style.cssText=`left:${Math.random()*100}%;top:${45+Math.random()*65}%;animation-delay:-${Math.random()*10}s;animation-duration:${4+Math.random()*6}s;width:${1+Math.random()*7}px`;$('#sparks').append(s)}
/* 数字や技名の飛び出し */
const pops=Array.from({length:12},()=>{const d=document.createElement('div');d.className='pop';$('#pops').append(d);return d});let pi=0;
function pop(p,big,small,c=''){const q=proj(p);if(!q.front)return;const d=pops[pi++%12];d.className='pop '+c;d.innerHTML=(big?`<b>${big}</b>`:'')+(small?`<span>${small}</span>`:'');d.style.left=clamp(q.x,46,VW-46)+'px';d.style.top=clamp(q.y-(p.z?pxPer(-p.z)*.75:0)-14,84,VH-150)+'px';void d.offsetWidth;d.classList.add('on')}
let noteT=0;function note(s,d=1.3,big){text(el.notice,s);cls(el.notice,'big',big);el.notice.style.opacity=1;noteT=d}
function tip(k,s,d=4){if(seen[k]||!S)return;seen[k]=1;put_('shuriken-tips',JSON.stringify(seen));text(el.tip,s);el.tip.hidden=false;tipT=d}
const vib=p=>{if(prefs.vibrate)try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
/* ===== 演出 ===== */
Object.assign(on,{
 throw(s){recoil=1;snd.throw_(s.m,s.T)},
 miss(s){sparks(s.to.x,s.to.y,s.to.z,0xd8c8a8,5,4);puffs(s.to.x,.1,s.to.z,0x8a92a0,1,.6,{s:.5})},
 impact(o){const p=o.p,c=o.clang?0xffe0a0:colorOf(o.m,o.g);sparks(p.x,p.y,p.z,c,o.kill?16:9,o.clang?9:7,{back:o.clang?5:-2});wave(p.x,p.y,p.z+.2,c,o.kill?1.5:.8);if(o.m===1)puffs(p.x,p.y,p.z,0x3a2620,2,1);if(!o.e.boss||o.head)S.stop=Math.max(S.stop,o.kill?.05:.025);shake=Math.max(shake,o.kill?.3:.12);snd.impact(o);if(o.clang&&S.t>2)tip('armor','鎧の敵には「火炎」か頭への一撃がよく効く')},
 kill(o){const p=o.p;puffs(p.x,p.y,p.z,0x9fb0c4,4,1.4);snd.kill();pop(p,o.l,'+'+o.v,o.l?'gold':'');if(o.l==='見切り'||o.l==='急所'&&S.t-(on.ls||-9)>4&&!o.storm){S.slow=Math.max(S.slow,o.l==='見切り'?.4:.22);on.ls=S.t;fovK=-.05}vib(12)},
 vanish(p){puffs(p.x,.6,p.z,0x8ea0b8,7,1.7,{s:1.2});snd.puff()},puff(p){puffs(p.x,p.y,p.z,0xc4d0de,9,2,{s:1.3});snd.puff()},
 sub(p){pop(p,'','変わり身！','red');snd.sub()},clone(p){pop(p,'','幻','red')},clones(e){note('分身！ 目の色が違う本体を狙え',2.4);snd.sub()},
 break(p){sparks(p.x,p.y,p.z,0xffd890,30,11);pop(p,'鎧砕き','','gold');shake=.5;snd.brk()},
 tell(e){snd.tell(clamp(e.x/3,-1,1));if(e.st==='windT'&&!e.boss)tip('throw','赤く光る手裏剣は、撃つとはね返せる');if(e.st==='windS')tip('slash','斬りかかる敵は、斬られる前に当てれば「見切り」');if(e.boss&&(e.st==='windT'||e.st==='charge'))tip('boss','構えの間に光る急所を撃ち続けると、大将が崩れる',5)},
 cast(o){snd.cast(clamp(o.e.x/3,-1,1))},chip(h){sparks(h.x,h.y,h.z,0xffc080,12,7);snd.impact({p:h,clang:h.type==='rock'})},
 deflect(o){const h=o.h;sparks(h.x,h.y,h.z,0xffe6a0,h.r>.4?34:18,10);wave(h.x,h.y,h.z,GOLD,h.r>.4?2:1.1);if(h.r>.4)puffs(h.x,h.y,h.z,0x8a7a68,8,2);pop(h,o.back?'弾き返し':'迎撃','+'+o.v,'gold');shake=Math.max(shake,.25);S.stop=.05;snd.deflect();vib(18)},
 boom(o){const p=o.p,c=o.m===3?0xba75ff:o.g?GOLD:0xff6a27;sparks(p.x,p.y,p.z,c,36,12,{s:1.2});if(o.m===1){sparks(p.x,p.y,p.z,0xffb050,26,5,{g:-3,s:2.4,l:1.2});puffs(p.x,p.y+.3,p.z,0x40302c,7,2,{s:1.5})}wave(p.x,p.y,p.z,c,o.m===3?3.6:2.7);wave(p.x,.05,p.z,c,3.6,true);burstL.color.set(c);burstL.position.set(p.x,1.8,p.z+.5);burstL.intensity=7;shake=Math.max(shake,.55);snd.boom(o.m)},
 bolt(o){bolts.push({a:o.a,b:o.b,t:.28});burstL.color.set(0x60c0ff);burstL.position.set(o.b.x,2,o.b.z+1);burstL.intensity=5;snd.bolt()},field(){snd.field()},
 foot(e){if(e.d<16)snd.foot(clamp(e.x/3,-1,1));if(e.d<14&&Math.random()<.5)puffs(e.x,.08,-e.d,0x7a8698,1,.4,{s:.35,a:.25})},
 land(e){puffs(e.x,.15,-e.d,S.rank===1?0xf0f6ff:0x8a94a4,e.boss?16:3,e.boss?4:1.2,{s:e.boss?1.8:.7});if(e.boss){wave(e.x,.05,-e.d,0xffb060,5,true);shake=1;vib(60)}snd.land(e.boss)},
 slash(e){flashSlash(e);snd.slash()},
 hurt(o){pain=1;shake=1;snd.hurt();vib(90);el.hud.animate&&prefs.shake&&el.hud.animate([{transform:'translate(6px,-3px)'},{transform:'translate(-5px,3px)'},{transform:'none'}],200)},
 dead(){snd.lose();note('無念…',1.6,true)},
 charged(){snd.charged();note('千刃嵐　発動可能',1.6);vib([30,40,30]);tip('storm','右下の「千刃嵐」で一斉攻撃。危ない時の切り札',4)},
 tier(t){note(TIER[t],1);snd.up(t)},awake(){note('忍者覚醒',1.5,true);snd.awake();flashT=.5;wave(0,1.4,-3,GOLD,3);tip('awake','覚醒の5秒間は、黄金の手裏剣で威力も連射も大きく上がる',4)},awakeEnd(){note('覚醒終了',1)},
 storm(){release();el.tip.hidden=true;tipT=0;snd.storm();text($('#cinema b'),'千刃嵐');el.cinema.hidden=false;vib([30,50,50,50])},release(){snd.release();shake=1.6;flashT=1},
 scroll(p){snd.scroll();pop(p,'体力回復','','green');sparks(p.x,p.y,p.z,0xffe080,30,7)},
 boss(e){const B=BOSS[e.look];actTitle(S.endless?'乱入':'親玉',B.name,B.sub);snd.gong();text(el.bossN,B.name)},
 rage(e){note(e.name+'　本気',1.6,true);shake=.8;wave(e.x,1.4,-e.d,0xff3020,5);snd.gong()},
 stun(p){pop(p,'崩し！','今が好機','gold');shake=.7;sparks(p.x,p.y,p.z,0xffe070,40,12);wave(p.x,p.y,p.z,GOLD,3.4);snd.stun()},
 bossdown(o){const p=o.p;note('討伐',2,true);pop(p,'','+'+o.v,'gold');sparks(p.x,p.y,p.z,0xffd070,90,14,{l:1.8});wave(p.x,p.y,p.z,GOLD,6);wave(p.x,.05,p.z,GOLD,7,true);puffs(p.x,p.y,p.z,0xd8c8a8,16,4,{s:2});shake=1.4;flashT=.9;snd.boom(1);snd.win();vib([60,40,120])},
 waveclear(){note(S.wave<3||S.endless?'突破':'大将が来る',1.4)},
 phase(p){if(p==='wave'){text(el.wave.firstChild,S.endless?'第'+(S.wave+1)+'波':WAVEN[S.wave]);note(S.endless?'第'+(S.wave+1)+'波':WAVEN[S.wave],1.2);snd.land(false);if(!S.wave&&!S.endless)tip('aim','敵の少し下を押したまま指をすべらせ、照準を合わせる',5)}if(p==='boss')text(el.wave.firstChild,S.endless?'第'+(S.wave+1)+'波':'親玉');if(p==='clear')finish(true)}
});
function actTitle(a,b,c){const t=el.title;t.innerHTML=`<small>${a}</small><b>${b}</b><span>${c}</span>`;t.classList.remove('on');void t.offsetWidth;t.classList.add('on');clearTimeout(actTitle.t);actTitle.t=setTimeout(()=>t.classList.remove('on'),2500)}
function flashSlash(e){const d=$('#slash');d.style.setProperty('--a',(e.x>0?-1:1)*(28+Math.random()*16)+'deg');d.classList.remove('on');void d.offsetWidth;d.classList.add('on')}
/* ===== 大きさとカメラ ===== */
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;VW=w;VH=h;const top=prefs.quality==='high'?2.5:prefs.quality==='low'?.85:Math.min(2,devicePixelRatio||1);const pr=Math.min(top,devicePixelRatio>1?devicePixelRatio:Math.max(1,top>1?1:top),Math.sqrt(3.2e6/(w*h)))*(prefs.quality==='auto'?PRk:1);R3.setPixelRatio(Math.min(top,pr));R3.setSize(w,h,false);cam.aspect=w/h;baseFov=w<h?64:mix(50,54,clamp((w/h-1)/1.2));cam.fov=baseFov;cam.updateProjectionMatrix();placeSky();smoke.m.material.uniforms.k.value=spark.m.material.uniforms.k.value=h*R3.getPixelRatio()/(2*Math.tan(baseFov*Math.PI/360));
 const p=w<h;hand.userData.p=p?[.118,-.205,-.5]:[.3,-.165,-.52];hand.userData.s=p?.8:.92;if(press===null){aim.x=w/2;aim.y=h*.44}}
let baseFov=60,bob=0;const camP={x:0,y:1.72,yaw:0,pitch:0};
function camera(dt,t){const run=S&&S.phase==='travel'?clamp(Math.sin(clamp(S.pt/2.5)*Math.PI)*1.4):0;bob+=dt*run*11;const ax=clamp(aim.x/VW*2-1,-1,1),ay=clamp(aim.y/VH*2-1,-1,1),pt=cam.aspect<1;
 camP.yaw=damp(camP.yaw,-ax*(pt?.06:.05),5,dt);camP.pitch=damp(camP.pitch,(pt?-.095:-.055)-ay*.03,5,dt);const sh=prefs.shake?shake*shake*.05+shake*.012:0,r=()=>(Math.random()-.5)*2*sh;
 cam.position.set(ax*.12+Math.cos(bob)*.05*run+r(),1.72+Math.abs(Math.sin(bob))*.09*run+r()+Math.sin(t*1.3)*.008,0);if(S&&S.phase==='dead'){const k=ease(clamp(S.pt/.8));cam.position.y-=k*1.05}cam.rotation.set(camP.pitch+r()*.4,camP.yaw+r()*.4,Math.cos(bob)*.012*run+(S&&S.phase==='dead'?ease(clamp(S.pt/.8))*.35:0),'YXZ');
 fovK=damp(fovK,0,5,dt);const st=S&&S.storm>0?(S.rel?.22:-.12):0,f=baseFov*(1+fovK+run*.13+st*.6+(S&&S.awake>0?.04:0)+(S&&S.phase==='bossdown'?-.16*Math.sin(clamp(S.pt/1.9)*Math.PI):0));cam.fov=damp(cam.fov,f,7,dt);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 if(S)S.hv=halfW(10)}
/* ===== 描き込み ===== */
let lastDist=0,tm=0;
function draw(dt){tm+=dt;const g=S,gd=dt*(g&&g.slow>0?.3:1)*(g&&g.stop>0?.1:1)*(g&&g.storm>0?.4:1);const d=g?g.dist:tm*1.2,sc=Math.max(0,d-lastDist);lastDist=d;envTick(tm,d);camera(dt,tm);
 const fg=g&&g.awake>0;if(!g)return R3.render(scene,cam);
 beginNinjas();for(const e of E)if(e.st!=='gone')poseNinja(e,tm,gd);for(const l of LOGS)drawLog(l);endNinjas();
 // 手元
 recoil=damp(recoil,0,13,dt);const hp=hand.userData.p,sw=Math.sin(tm*1.9)*.004,rc=recoil*recoil,ru=S.phase==='travel'?Math.sin(bob)*.018:0;hand.position.set(hp[0]+(aim.x/VW-.5)*.05-rc*.06+Math.cos(bob)*.01,hp[1]+sw+ru+rc*.05-(S.storm>0?.3:0)-(S.phase==='clear'||S.phase==='dead'?.3:0),hp[2]-rc*.13);hand.rotation.set(.42-rc*.6,.34+rc*.35,-.1+rc*.3);hand.scale.setScalar(hand.userData.s);
 handStar.material=fg?starMats[4]:starMats[S.mode];handStar.rotation.z=tm*(fg?6:.5)+rc*8;handStar.scale.setScalar((fg?.155:.118)*(recoil>.75?.01:1));handGlow.material.color.set(fg?GOLD:COL[S.mode]);handGlow.material.opacity=fg?.75:S.mode?.42:.12;handGlow.scale.setScalar(fg?.75:.42);hand.updateMatrixWorld(true);handStar.getWorldPosition(muzzle);
 // 飛ぶ手裏剣
 let b=0;shotM.forEach((m,i)=>{const s=SH[i];m.visible=!!s;if(!s)return;m.position.set(s.p.x,s.p.y,s.p.z);const nr=clamp((cam.position.z-s.p.z)/6,.12,1),k=(s.g?.42:s.ret?.24:.2)*nr;m.m.scale.setScalar(k);m.m.material=s.g?starMats[4]:starMats[s.m];m.m.rotation.set(-.9,0,tm*42);const c=s.ret?0xffe6a0:colorOf(s.m,s.g);m.l.material.color.set(c);m.l.scale.setScalar((s.g?2:1.1)*nr);const f=clamp(s.t/s.dur),q=Math.max(0,f-.55);if(b<beamM.length)beam(beamM[b++],mix(s.a.x,s.to.x,q),mix(s.a.y,s.to.y,q),mix(s.a.z,s.to.z,q),s.p.x,s.p.y,s.p.z,(s.g?.26:.11)*nr,c,s.g?1:.8)});
 // 敵の飛び道具
 let w=0;threatM.forEach((m,i)=>{const h=TH[i];m.visible=!!h&&h.t>0;if(!m.visible)return;m.position.set(h.x,h.y,h.z);const big=h.type==='rock'||h.type==='wheel';m.m.visible=!big;m.r.visible=h.type==='rock';if(big){m.r.scale.setScalar(h.r);m.r.rotation.set(tm*5,tm*3,0);if(h.type==='wheel'){m.m.visible=true;m.m.scale.setScalar(.62);m.m.rotation.set(0,Math.sin(tm*3)*.4,tm*14);if(Math.random()<.7)sparks(h.x,h.y,h.z,0xff8a30,2,2,{g:-2,s:2})}}else{m.m.scale.setScalar(h.type==='bomb'?.2:.24);m.m.rotation.set(-.35,0,tm*24+h.spin)}
  m.l.material.color.set(h.type==='rock'?0xff8040:h.type==='bomb'?0xffb030:0xff3a18);m.l.scale.setScalar(big?2.6:1.35+.25*Math.sin(tm*22));m.l.material.opacity=h.type==='rock'?.35:.85;
  if(b<beamM.length&&!big&&h.k>.02){const q=.16;beam(beamM[b++],mix(h.a.x,h.x,1-q/h.k<0?0:1-q/h.k),mix(h.a.y,h.y,1-q/h.k<0?0:1-q/h.k),mix(h.a.z,h.z,1-q/h.k<0?0:1-q/h.k),h.x,h.y,h.z,.12,0xff4a20,.75)}
  const r=warnM[w];if(r&&w<warnM.length){w++;r.visible=true;r.position.set(h.x,h.y,h.z);r.quaternion.copy(cam.quaternion);r.scale.setScalar(h.r*1.25+(1-h.k)*1.5);r.material.uniforms.c.value.set(h.k>.62?0xffe040:0xff5030);r.material.uniforms.a.value=clamp(h.k*3)*.95;r.material.uniforms.w.value=.07}});
 for(const e of E){if(e.st!=='windS'||w>=warnM.length)continue;const r=warnM[w++],W=S.r.wind*(e.kind===3?1.25:e.boss?.95:1),k=clamp(e.t/W),c=chest(e);r.visible=true;r.position.set(c.x,c.y,c.z+.3);r.quaternion.copy(cam.quaternion);r.scale.setScalar((.5+(1-k)*(e.boss?.75:1.2))*e.scale);r.material.uniforms.c.value.set(k>.6?0xffe040:0xff3a20);r.material.uniforms.a.value=1;r.material.uniforms.w.value=.08}
 for(;w<warnM.length;w++)warnM[w].visible=false;for(;b<beamM.length;b++)beamM[b].visible=false;
 for(const m of waveM){if(!m.visible)continue;m.t+=dt/m.dur;if(m.t>=1){m.visible=false;continue}m.scale.setScalar(.1+m.s*(1-(1-m.t)**3));m.material.uniforms.a.value=(1-m.t)*.9;m.material.uniforms.w.value=.12*(1-m.t)+.02;if(!m.flat)m.quaternion.copy(cam.quaternion)}
 vortexM.forEach((m,i)=>{const f=FD[i];m.visible=!!f;if(!f)return;m.position.set(f.x,f.y,f.z);const k=Math.sin(clamp(f.t/.86)*Math.PI);m.scale.setScalar(Math.max(.01,k*(f.g?1.5:1.1)));m.children.forEach((c,j)=>{if(j>1)c.rotation.z+=dt*(9-j)})});
 const bo=S.boss;weakM.visible=!!bo&&(bo.st==='windT'||bo.st==='windS'||bo.st==='charge'||bo.st==='stun');if(weakM.visible){const c=chest(bo);weakM.position.set(c.x,c.y,c.z+.4*bo.scale);weakM.scale.setScalar((bo.st==='stun'?1.7:1.1)+.3*Math.sin(tm*16));weakM.material.color.set(bo.st==='stun'?0x80ffd0:0xffc62a)}
 scrollM.visible=!!S.scroll;if(S.scroll){scrollM.position.set(S.scroll.x,S.scroll.y,S.scroll.z);scrollM.rotation.set(0,Math.sin(tm*2)*.5,Math.sin(tm*3)*.25)}
 drawBolts(dt);drawStorm(S.storm>0?2.7-S.storm:-1);cloudTick(smoke,gd,sc);cloudTick(spark,gd,sc);airTick(gd,tm,sc,S.rank);burstL.intensity=damp(burstL.intensity,0,9,dt);shake=Math.max(0,shake-dt*2.6);
 moon.shadow.needsUpdate=true;R3.render(scene,cam);hud(dt)}
function hud(dt){const T=tier();
 if(el.health.dataset.v!==String(S.life)){el.health.dataset.v=S.life;el.health.setAttribute('aria-label','体力 '+S.life+' / 5');[...el.health.children].forEach((c,i)=>cls(c,'lost',i>=S.life));cls(el.health,'low',S.life<=1)}
 text(el.clock,clock(S.t));text(el.tallyB,S.endless?S.kills:S.score.toLocaleString());hide(el.chain,S.combo<2||S.storm>0);text(el.chainB,S.combo);el.chainD.style.transform=`scaleX(${clamp(S.chain/CHAIN)})`;
 text(el.sp,'×'+RATE[Math.min(3,T)]);text(el.spn,T===3?TIER[3]+' '+S.awake.toFixed(1)+'秒':TIER[T]);cls(el.hud,'power',T===3);const en=Math.floor(S.energy);cls(el.storm,'ready',en>=100);el.storm.style.setProperty('--charge',en+'%');text(el.stormB,en>=100?'発動':en+'%');
 if(S.phase==='wave'){const live=E.filter(e=>e.st!=='dead').length;el.wave.lastChild.firstChild.style.width=100*(1-(S.left+live)/Math.max(1,S.total))+'%'}const B=S.boss;hide(el.boss,!B||S.phase!=='boss');hide(el.wave,S.phase!=='wave');if(B){el.bossF.style.width=100*clamp(B.hp/B.max)+'%';el.bossS.style.width=100*clamp(B.brk/S.r.brk)+'%';cls(el.boss,'stun',B.st==='stun')}
 // 照準
 const head=lock&&(lock.head);cls(el.ret,'locked',!!lock);cls(el.ret,'head',!!head);cls(el.ret,'threat',!!(lock&&lock.h));el.ret.style.transform=`translate(${aim.x-22}px,${aim.y-22}px)`;hide(el.ret,S.storm>0||S.phase==='clear'||S.phase==='dead');text(el.retS,lock?lock.h?'迎撃':head?'急所':'':'');
 // 向いた武器
 const near=E.some(e=>e.kind===3&&!e.broken&&e.st!=='dead'&&e.d<13),crowd=E.filter(e=>e.st==='run'||e.st==='idle').length>=4;cls(buttons[1],'suggest',near&&S.mode!==1);cls(buttons[2],'suggest',crowd&&!near&&S.mode!==2);
 noteT-=dt;if(noteT<=0)el.notice.style.opacity=0;if(tipT>0){tipT-=dt;if(tipT<=0)el.tip.hidden=true}pain=Math.max(0,pain-dt*1.5);el.hurt.style.opacity=Math.max(pain,S.life===1&&S.phase!=='dead'?.28+.14*Math.sin(tm*5):0);flashT=Math.max(0,flashT-dt*1.7);el.flash.style.opacity=flashT*flashT*.75;hide(el.cinema,!(S.storm>.95));
 const pv=showGuide>0&&press===null&&touchMode;showGuide-=dt;const gp=pv?clearance():aim.gap,act=gp>0&&touchMode&&!S.storm&&(pv||press!==null);hide(el.guide,!act);if(act){cls(el.guide,'preview',pv);el.guide.style.left=aim.x+'px';el.guide.style.top=aim.y+'px';el.guide.style.height=gp+'px'}}
const clock=t=>[t/60,t%60].map(n=>('0'+Math.floor(n)).slice(-2)).join(':');
/* ===== 操作: 指の上に照準 ===== */
const GAP={near:.7,normal:1,far:1.3,direct:0};
const clearance=()=>Math.round(Math.min(VH*.226,clamp(VH*.17,62,96)*(GAP[prefs.gap]===undefined?1:GAP[prefs.gap])));
function move(e){const r=canvas.getBoundingClientRect();touchMode=e.pointerType==='touch';const x=clamp(e.clientX-r.left,0,VW),y=clamp(e.clientY-r.top,0,VH),g=touchMode?Math.min(clearance(),y*.7,Math.max(44,VH*.145)+Math.max(0,VH*.78-y)*1.15):0;aim.x=x;aim.y=y-g;aim.gap=g;showGuide=0}
function release(){press=null;aim.gap=0}
canvas.addEventListener('pointerdown',e=>{if(mode!=='running'||e.button!==0||press!==null||S.storm>0)return;e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch(x){}press=e.pointerId;move(e);fire(aim.x,aim.y)});
canvas.addEventListener('pointermove',e=>{if(mode==='running'&&(press===e.pointerId||press===null&&e.pointerType==='mouse'))move(e)});
for(const n of['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>{if(press===e.pointerId)release()});canvas.oncontextmenu=e=>e.preventDefault();
for(const n of['touchstart','touchmove','dblclick'])canvas.addEventListener(n,e=>e.preventDefault(),{passive:false});
function select(m){if(!S||S.storm>0)return;S.mode=m;buttons.forEach((b,i)=>{cls(b,'chosen',i===m);b.setAttribute('aria-pressed',i===m)})}
buttons.forEach((b,i)=>b.addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='running'){select(i);snd.tap()}}));
el.storm.addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='running'&&!storm()&&S.storm<=0)note('奥義　'+Math.floor(S.energy)+'％',.8)});
/* ===== 画面の切り替え ===== */
function dialog(id=''){popup=id;$('#overlay').hidden=!id;$('.top').hidden=!!id;$('#home').inert=el.hud.inert=!!id;if(!id){document.activeElement&&document.activeElement.blur();return}for(const k in titles)$('#'+k).hidden=k!==id;text($('#heading'),titles[id]);$('#back').hidden=id==='end';$('#modal').scrollTop=0;$('#modal').className=id}
function pause(){if(mode!=='running'||S.phase==='clear')return;release();mode='paused';cancelAnimationFrame(frameId);dialog('pause');snd.open(false)}
function resume(){if(mode!=='paused')return;dialog();snd.open(prefs.audio);mode='running';prev=performance.now();frameId=requestAnimationFrame(loop)}
function closeDialog(){if(popup==='pause')resume();else if(mode==='paused')dialog('pause');else if(mode!=='end')dialog()}
function home(){cancelAnimationFrame(frameId);release();mode='home';S=null;dialog();$('#home').hidden=false;el.hud.hidden=true;$('#pauseBtn').hidden=true;$('#full').hidden=noFull;menu();snd.open(prefs.audio)}
function menu(msg){rankButtons.forEach((b,i)=>{b.setAttribute('aria-pressed',i===rank);b.toggleAttribute('data-locked',i>=unlocked);const g=get('shuriken-grade-r'+i);b.dataset.g=!endless&&g?g:''});const T=STAGES[rank],bs=num('shuriken-score-r'+rank);
 text($('#actName'),msg||(endless?`無限の陣　${T.name}`:`${T.act}　${T.name}`));text($('#bestLabel'),endless?RANKS[rank].name+' 最高撃破数 ':'最高得点 ');text($('#best b'),(endless?num(bestKey(rank)):bs).toLocaleString());text($('#modeBtn span'),endless?'物語へ':'無限の陣');$('#modeBtn').setAttribute('aria-pressed',endless)}
function pickRank(r){if(r>=unlocked){menu(`${RANKS[r-1].name}の大将を倒すと解放`);clearTimeout(menu.t);menu.t=setTimeout(()=>menu(),1900);return}rank=r;put_('shuriken-rank-sel',r);menu()}
async function start(wave=0){if(mode==='loading')return;mode='loading';snd.open(prefs.audio);release();dialog();text($('#start span'),'準備中…');await Promise.race([Promise.all([assetsReady,document.fonts?document.fonts.ready:0]),new Promise(r=>setTimeout(r,6000))]);text($('#start span'),'戦闘開始');
 try{setStage(rank);airInit(rank);newGame(rank,endless,wave);resize();$('#home').hidden=true;el.hud.hidden=false;$('#pauseBtn').hidden=false;$('#full').hidden=true;select(0);aim.x=VW/2;aim.y=VH*.44;showGuide=4.5;noteT=0;tipT=0;el.tip.hidden=true;pain=shake=0;lastDist=0;smoke.L.length=spark.L.length=0;text(el.tallyS,endless?'撃破':'得点');cls(el.hud,'story',!endless);
  const T=STAGES[rank];actTitle(endless?'無限の陣':T.act,T.name,RANKS[rank].name+'の試練');mode='running';snd.gong();prev=performance.now();cancelAnimationFrame(frameId);R3.compile(scene,cam);frameId=requestAnimationFrame(loop)}catch(e){console.error(e);mode='home';$('#home').hidden=false;el.hud.hidden=true;dialog('error')}}
function finish(win){if(mode==='end')return;release();mode='end';const G=grade(),g=win?G.g:'',fin=$('#end'),was=num(endless?bestKey(rank):'shuriken-score-r'+rank),val=endless?S.kills:S.score;let bonus=0;
 if(win){bonus=S.life*400+(G.g==='AAA'?3000:G.g==='AA'?1800:G.g==='A'?900:300);S.score+=bonus;const o=get('shuriken-grade-r'+rank)||'';if(ORD.indexOf(g)>ORD.indexOf(o))put_('shuriken-grade-r'+rank,g)}
 const v2=endless?S.kills:S.score,rec=v2>was;if(rec)put_(endless?bestKey(rank):'shuriken-score-r'+rank,v2);let up=false;if(win&&rank<3&&unlocked<rank+2){unlocked=rank+2;put_('shuriken-rank',unlocked);up=true}
 text($('#heading'),win?'':'');titles.end=win?`${STAGES[rank].act}　踏破`:endless?'無限の陣　終了':'敗北';text($('#endLabel'),endless?'撃破数':'得点');$('#grade').hidden=!win;$('#grade').textContent=g;$('#grade').className='g'+g;
 text($('#record'),rec?'最高記録更新！':(endless?'最高撃破数　':'最高得点　')+was.toLocaleString());const adv=G.p<88&&win?(S.hurt>1?'被弾を減らす':S.heads/Math.max(1,S.kills)<.35?'頭を狙う':S.defl<5?'手裏剣を弾く':'連続撃破をつなぐ')+'と評価が上がる':'';
 text($('#rankHint'),up?`${RANKS[rank+1].name}へ昇格！　${STAGES[rank+1].act}「${STAGES[rank+1].name}」解放`:win?(rank===3?(g==='AAA'?'手裏剣王、ここに極まる':'全幕踏破。'+adv):adv):endless?`第${S.wave+1}波まで到達`:`${WAVEN[Math.min(3,S.wave)]}で倒れた`);
 $('#summary').innerHTML=[['撃破',S.kills],['急所',S.heads],['弾き',S.defl],['最大連撃',S.maxCombo],['命中',(S.shots?Math.min(100,Math.round(100*S.hits/S.shots)):0)+'%'],['時間',clock(S.t)]].map(([l,n])=>`<span>${l}<b>${n}</b></span>`).join('');
 const cont=!win&&!endless&&S.wave>0;$('#retry').dataset.w=cont?Math.min(3,S.wave):0;$('#retry').dataset.next=win&&rank<3?1:'';text($('#retry span'),win&&rank<3?'次の幕へ':cont?WAVEN[Math.min(3,S.wave)]+'から再挑戦':'再挑戦');$('#again').hidden=!(cont||win&&rank<3);
 setTimeout(()=>{if(mode!=='end')return;dialog('end');let t0=performance.now();const tick=()=>{if(mode!=='end')return;const k=clamp((performance.now()-t0)/700);text($('#result'),Math.round(v2*ease(k)).toLocaleString());if(k<1)requestAnimationFrame(tick);else if(win)snd.stamp()};tick()},win?1300:700)}
let acc=0,avg=16.6,slowN=0,fpsN=0,fpsT=0;
function loop(now){if(mode!=='running'&&mode!=='end')return;const raw=Math.max(1,now-prev);prev=now;const dt=Math.min(.08,raw/1000);
 if(mode==='running'){lock=S.storm>0||S.phase==='clear'?null:acquire(aim.x,aim.y);if(press!==null)fire(aim.x,aim.y);const n=Math.max(1,Math.ceil(dt/.034));for(let i=0;i<n&&mode==='running';i++)step(dt/n);if(S.phase==='dead'&&S.real&&S.pt>.5&&S.slow<=0)finish(false)}
 else{S.pt+=dt;S.storm=0}
 if(S)draw(dt);
 if(raw<200){avg+=(raw-avg)*.05;fpsN++;fpsT+=raw;if(fpsT>500){text(el.fps,prefs.meter?Math.round(1000*fpsN/fpsT)+' FPS':'');fpsN=fpsT=0}if(prefs.quality==='auto'&&avg>21&&++slowN>60){slowN=0;avg=17;if(PRk>.62){PRk-=.13;resize()}else if(fxQ>.6)fxQ=.55;else if(moon.shadow.mapSize.x>512){moon.shadow.mapSize.set(512,512);if(moon.shadow.map){moon.shadow.map.dispose();moon.shadow.map=null}}}else if(avg<=21)slowN=Math.max(0,slowN-1)}
 frameId=requestAnimationFrame(loop)}
/* ===== ボタン ===== */
$('#start').onclick=()=>start();$('#retry').onclick=()=>{const b=$('#retry');if(b.dataset.next)pickRank(rank+1);start(Number(b.dataset.w)||0)};$('#again').onclick=()=>start();$('#resume').onclick=resume;$('#pauseBtn').onclick=pause;$('#back').onclick=closeDialog;$('#modeBtn').onclick=()=>{endless=!endless;put_('shuriken-mode',endless?'endless':'story');menu();snd.tap()};
rankButtons.forEach((b,i)=>b.onclick=()=>{pickRank(i);snd.tap()});$('#overlay').onclick=e=>{if(e.target===$('#overlay')&&popup!=='end')closeDialog()};
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>b.dataset.go==='home'?home():dialog(b.dataset.go);
function showPrefs(){for(const k in prefs){const n=$('#'+k);if(!n)continue;if(n.type==='checkbox')n.checked=prefs[k];else n.value=prefs[k]}$('#sound use').setAttribute('href',prefs.audio?'#speaker':'#muted');$('#sound').setAttribute('aria-pressed',prefs.audio)}
function savePrefs(){showPrefs();put_('shuriken-settings-v3',JSON.stringify(prefs));if(mode!=='paused')snd.open(prefs.audio);snd.tap()}
$('#sound').onclick=()=>{prefs.audio=!prefs.audio;savePrefs()};for(const n of document.querySelectorAll('#settings input,#settings select'))n.onchange=()=>{prefs[n.id]=n.type==='checkbox'?n.checked:n.value;savePrefs();if(n.id==='quality'){PRk=1;fxQ=1;resize()}};
const full=$('#full'),noFull=!document.fullscreenEnabled&&!document.webkitFullscreenEnabled;full.hidden=noFull;full.onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);else{const d=document.documentElement;await(d.requestFullscreen||d.webkitRequestFullscreen).call(d)}}catch(e){full.hidden=true}};
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape'){if(popup&&popup!=='end')closeDialog();else if(mode==='running')pause()}else if(mode==='running'){if(e.code==='Space'){e.preventDefault();storm()}if(/^[1-4]$/.test(e.key))select(+e.key-1)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('blur',pause);let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{resize()},80)});
showPrefs();menu();resize();

