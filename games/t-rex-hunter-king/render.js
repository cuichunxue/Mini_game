"use strict";
// ===== レンダラー =====
const PAL={
 dusk:{el:13,az:2.45,sunC:[2.9,1.32,.62],zen:[.045,.105,.30],hor:[.52,.30,.30],night:.62,fog:1/900,storm:0},
 rage:{el:10,az:2.45,sunC:[2.3,.52,.22],zen:[.055,.018,.040],hor:[.42,.10,.07],night:.88,fog:1/620,storm:1},
 gold:{el:17,az:2.45,sunC:[3.3,1.9,.8],zen:[.10,.10,.20],hor:[.70,.46,.24],night:.55,fog:1/900,storm:0},
 dawn:{el:20,az:2.45,sunC:[3.2,2.0,1.15],zen:[.08,.20,.46],hor:[.66,.46,.38],night:.35,fog:1/1100,storm:0}};
const Q={low:{px:.9,sh:0,bloom:0,msaa:0,puff:90},med:{px:1.35,sh:1,bloom:1,msaa:2,puff:200},high:{px:2,sh:1,bloom:1,msaa:4,puff:320}};
const Rn={q:'med',dyn:1,w:0,h:0,sn:0,pn:0,rn:0};
const MAXD=900,MAXP=320,MAXR=600;
Rn.init=function(){
  const pr=Rn.pr={box:prog(BOX_VS,BOX_FS),ground:prog(GROUND_VS,GROUND_FS),sky:prog(SKY_VS,SKY_FS),mesh:prog(MESH_VS,MESH_FS),ball:prog(BALL_VS,BALL_FS),streak:prog(STREAK_VS,STREAK_FS),puff:prog(PUFF_VS,PUFF_FS),rib:prog(RIB_VS,RIB_FS),
    down:prog(FS_VS,DOWN_FS),blur:prog(FS_VS,BLUR_FS),post:prog(FS_VS,POST_FS),boxS:prog(BOX_VS,'in vec3 vR;void main(){}'),meshS:prog(MESH_VS,'void main(){}')};
  const f=[],face=(n,a,b,c,d)=>{for(const p of[a,b,c,a,c,d])f.push(...p,...n)},h=.5;
  face([0,0,1],[-h,0,h],[h,0,h],[h,1,h],[-h,1,h]);face([0,0,-1],[h,0,-h],[-h,0,-h],[-h,1,-h],[h,1,-h]);face([1,0,0],[h,0,h],[h,0,-h],[h,1,-h],[h,1,h]);face([-1,0,0],[-h,0,-h],[-h,0,h],[-h,1,h],[-h,1,-h]);face([0,1,0],[-h,1,h],[h,1,h],[h,1,-h],[-h,1,-h]);face([0,-1,0],[-h,0,-h],[h,0,-h],[h,0,h],[-h,0,h]);
  const cube=buf(new Float32Array(f));
  const inst=(data,usage)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,cube);attr(0,3,6,0);attr(1,3,6,3);const b=buf(data,usage);attr(2,4,12,0,1);attr(3,4,12,4,1);attr(4,4,12,8,1);gl.bindVertexArray(null);return{v,b,n:data.length/12,data}};
  const g=1.618,iv=[[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(norm),it=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],bl=[];
  for(let i=0;i<60;i+=3){const[a,b,c]=[iv[it[i]],iv[it[i+1]],iv[it[i+2]]],ab=norm(add(a,b)),bc=norm(add(b,c)),ca=norm(add(c,a));for(const t of[[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])for(const p of t)bl.push(...p)}
  const ball=buf(new Float32Array(bl));Rn.ballN=bl.length/3;
  Rn.main=inst(City.main0.slice(),gl.DYNAMIC_DRAW);Rn.back=inst(City.back0,gl.STATIC_DRAW);Rn.dyn_=inst(new Float32Array(MAXD*12),gl.DYNAMIC_DRAW);Rn.dyn_.n=0;
  {const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,ball);attr(0,3,3,0);const b=buf(City.tree0.slice(),gl.DYNAMIC_DRAW);attr(2,4,4,0,1);gl.bindVertexArray(null);Rn.tree={v,b,n:City.tree0.length/4,data:City.tree0.slice()}}
  Rn.mesh=(M,dyn)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);const b=buf(dyn?M.v:M.v.subarray(0,M.n*9),dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);attr(0,3,9,0);attr(1,3,9,3);attr(2,2,9,6);attr(3,1,9,8);buf(new Uint16Array(M.ix),gl.STATIC_DRAW,gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);return{v,b,n:M.ix.length,M}};
  const M=new MeshBuf(30000);buildTower(M);Rn.tower=Rn.mesh(M);
  const quad=buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));Rn.quad=gl.createVertexArray();gl.bindVertexArray(Rn.quad);gl.bindBuffer(gl.ARRAY_BUFFER,quad);attr(0,2,2,0);
  Rn.maxS=1400;Rn.sd=new Float32Array(Rn.maxS*12);Rn.sv=gl.createVertexArray();gl.bindVertexArray(Rn.sv);gl.bindBuffer(gl.ARRAY_BUFFER,quad);attr(0,2,2,0);Rn.sb=buf(Rn.sd,gl.DYNAMIC_DRAW);attr(2,4,12,0,1);attr(3,4,12,4,1);attr(4,4,12,8,1);
  Rn.pd=new Float32Array(MAXP*8);Rn.pv=gl.createVertexArray();gl.bindVertexArray(Rn.pv);gl.bindBuffer(gl.ARRAY_BUFFER,quad);attr(0,2,2,0);Rn.pb=buf(Rn.pd,gl.DYNAMIC_DRAW);attr(2,4,8,0,1);attr(3,4,8,4,1);
  Rn.rd=new Float32Array(MAXR*7);Rn.rv=gl.createVertexArray();gl.bindVertexArray(Rn.rv);Rn.rb=buf(Rn.rd,gl.DYNAMIC_DRAW);attr(0,3,7,0);attr(1,4,7,3);gl.bindVertexArray(null);
  const tex=(w,h,i,f,t,d,fl)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,fl],[gl.TEXTURE_MAG_FILTER,fl],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return x};
  Rn.shT=tex(2048,2048,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  Rn.shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,Rn.shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,Rn.shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const fbo=t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f};
  Rn.resize=()=>{const q=Q[Rn.q],r=Math.min(devicePixelRatio||1,q.px)*Rn.dyn*(window.__SCALE||1),w=Math.max(160,Math.round(innerWidth*r)),h=Math.max(160,Math.round(innerHeight*r)),key=w+'x'+h+q.msaa;if(key==Rn.key)return;Rn.key=key;
    const o=Rn.o;if(o){for(const t of o.t)gl.deleteTexture(t);for(const f of o.f)gl.deleteFramebuffer(f);for(const b of o.r)gl.deleteRenderbuffer(b)}
    cv.width=w;cv.height=h;Rn.w=w;Rn.h=h;const n={t:[],f:[],r:[]};Rn.o=n;const T=(w,h)=>{const t=tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null,gl.LINEAR);n.t.push(t);const f=fbo(t);n.f.push(f);return{t,f,w,h}};
    Rn.col=T(w,h);Rn.b=[];for(const d of[4,16])Rn.b.push([T(Math.ceil(w/d),Math.ceil(h/d)),T(Math.ceil(w/d),Math.ceil(h/d))]);
    const ms=Math.min(q.msaa,gl.getParameter(gl.MAX_SAMPLES));Rn.fb=gl.createFramebuffer();n.f.push(Rn.fb);gl.bindFramebuffer(gl.FRAMEBUFFER,Rn.fb);const rb=(f,a)=>{const b=gl.createRenderbuffer();n.r.push(b);gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,f,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,b)};rb(gl.RGBA8,gl.COLOR_ATTACHMENT0);rb(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT)};
};
Rn.setMain=(idx,on)=>{const d=Rn.main.data,s=City.main0;gl.bindBuffer(gl.ARRAY_BUFFER,Rn.main.b);for(const i of idx){const o=i*12;for(let k=4;k<7;k++)d[o+k]=on?s[o+k]:0;gl.bufferSubData(gl.ARRAY_BUFFER,o*4,d,o,12)}};
Rn.newCity=()=>{gl.bindBuffer(gl.ARRAY_BUFFER,Rn.main.b);Rn.main.data=City.main0.slice();Rn.main.n=Rn.main.data.length/12;gl.bufferData(gl.ARRAY_BUFFER,Rn.main.data,gl.DYNAMIC_DRAW);Rn.tree.data=City.tree0.slice();Rn.tree.n=Rn.tree.data.length/4;gl.bindBuffer(gl.ARRAY_BUFFER,Rn.tree.b);gl.bufferData(gl.ARRAY_BUFFER,Rn.tree.data,gl.DYNAMIC_DRAW)};
Rn.fell=i=>{Rn.tree.data[i*4+3]=0;gl.bindBuffer(gl.ARRAY_BUFFER,Rn.tree.b);gl.bufferSubData(gl.ARRAY_BUFFER,i*16,Rn.tree.data,i*4,4)};
let CAMP=[0,0,0]; // 描画原点＝カメラ。以下は世界座標で登録
function dynBox(x,y,z,st,a,h,b,sd,q){const d=Rn.dyn_;if(d.n>=MAXD)return;const o=d.n++*12,D=d.data;D[o]=x;D[o+1]=y;D[o+2]=z;D[o+3]=st;D[o+4]=a;D[o+5]=h;D[o+6]=b;D[o+7]=sd;D[o+8]=q[0];D[o+9]=q[1];D[o+10]=q[2];D[o+11]=q[3]}
function streak(a,b,w,c,al,flat){if(Rn.sn>=Rn.maxS)return;const d=Rn.sd,i=Rn.sn++*12,C=CAMP;d[i]=a[0]-C[0];d[i+1]=a[1]-C[1];d[i+2]=a[2]-C[2];d[i+3]=flat?-w:w;d[i+4]=b[0]-C[0];d[i+5]=b[1]-C[1];d[i+6]=b[2]-C[2];d[i+7]=0;d[i+8]=c[0];d[i+9]=c[1];d[i+10]=c[2];d[i+11]=al}
function puff(p,r,a,fire,rot){const C=CAMP;if(Rn.pn>=Q[Rn.q].puff)return;const d=Rn.pd,i=Rn.pn++*8;d[i]=p[0]-C[0];d[i+1]=p[1]-C[1];d[i+2]=p[2]-C[2];d[i+3]=r;d[i+4]=a;d[i+5]=fire?1:0;d[i+6]=0;d[i+7]=rot}
function ribTri(a,b,c,ca,cb,cc){if(Rn.rn+3>MAXR)return;const d=Rn.rd,C=CAMP;for(const[p,k]of[[a,ca],[b,cb],[c,cc]]){const i=Rn.rn++*7;d[i]=p[0]-C[0];d[i+1]=p[1]-C[1];d[i+2]=p[2]-C[2];d[i+3]=k[0];d[i+4]=k[1];d[i+5]=k[2];d[i+6]=k[3]}}
function render(S){ // S:{cam:{p,r,u,f,fov},pal,t,flash,meshes:[{g,B,p,gold,rage,hurt}],focus,...post}
  Rn.resize();const q=Q[Rn.q],W=Rn.w,Hh=Rn.h,asp=W/Hh,pl=S.pal,C=S.cam;
  const el=pl.el*Math.PI/180,sun=[Math.cos(el)*Math.cos(pl.az),Math.sin(el),Math.cos(el)*Math.sin(pl.az)];
  const VP=mmul(persp(C.fov,asp,.22,2600),viewM(C.r,C.u,C.f)),tf=Math.tan(C.fov/2);
  const cr=new Float32Array(40),tl=new Float32Array(24),tk=new Float32Array(24);(S.craters||[]).slice(-10).forEach((c,i)=>cr.set(c,i*4));(S.tele||[]).slice(0,6).forEach((c,i)=>{tl.set(c[0],i*4);tk.set(c[1],i*4)});
  const E={uCam:C.p,uSun:sun,uSunC:pl.sunC,uZen:pl.zen,uHor:pl.hor,uFog:pl.fog,uNight:pl.night,uT:S.t,uFlash:S.flash||0,uFar:1500,uVP:VP,uShOn:q.sh,uSh:3,uStorm:pl.storm||0,uRt:C.r,uUp:C.u,'uCr[0]':cr,'uTl[0]':tl,'uTk[0]':tk};
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);
  const DRB=v=>{if(v.n){gl.bindVertexArray(v.v);gl.drawArraysInstanced(gl.TRIANGLES,0,36,v.n)}},DRM=m=>{gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)};
  if(Rn.dyn_.n){gl.bindBuffer(gl.ARRAY_BUFFER,Rn.dyn_.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,Rn.dyn_.data,0,Rn.dyn_.n*12)}
  for(const d of S.meshes){gl.bindBuffer(gl.ARRAY_BUFFER,d.g.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,d.g.M.v,0,d.g.M.n*9)}
  const Tm=(p,y=0)=>{const c=Math.cos(y),s=Math.sin(y);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,p[0]-C.p[0],p[1]-C.p[1],p[2]-C.p[2],1])};
  if(q.sh){const F=sub(S.focus,C.p),R=S.shR||80,sr=norm(cross([0,1,0],sun)),su=cross(sun,sr),tx=R*2/2048,D=420,ab=S.focus,a=dot(ab,sr),b=dot(ab,su);
    const ox=dot(F,sr)-(a-Math.round(a/tx)*tx),oy=dot(F,su)-(b-Math.round(b/tx)*tx),oz=dot(F,sun);
    const m=new Float32Array([sr[0]/R,su[0]/R,-sun[0]/D,0,sr[1]/R,su[1]/R,-sun[1]/D,0,sr[2]/R,su[2]/R,-sun[2]/D,0,-ox/R,-oy/R,oz/D,1]);
    E.uShM=m;gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,Rn.shF);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);
    use(Rn.pr.boxS,E,{uVP:m});DRB(Rn.main);DRB(Rn.dyn_);
    use(Rn.pr.meshS,{uVP:m});gl.disable(gl.CULL_FACE);for(const d of S.meshes){use(Rn.pr.meshS,{uM:Tm(d.p,d.yaw)});DRM(d.g)}
    gl.disable(gl.POLYGON_OFFSET_FILL)}
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,Rn.shT);gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,Rn.fb);gl.viewport(0,0,W,Hh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const DM=(d,x)=>{use(Rn.pr.mesh,E,{uM:Tm(d.p,d.yaw),uGold:d.gold||0,uRage:d.rage||0,uHurt:d.hurt||0,uX:x});DRM(d.g)};gl.disable(gl.CULL_FACE);for(const d of S.meshes)if(!d.xr)DM(d,0);
  use(Rn.pr.mesh,E,{uGold:0,uRage:0,uHurt:0,uM:Tm(TOWER)});DRM(Rn.tower);
  gl.enable(gl.CULL_FACE);use(Rn.pr.box,E,{uCut:S.cut||0,uCutD:S.cutD||[0,0,1]});DRB(Rn.main);DRB(Rn.dyn_);use(Rn.pr.box,{uCut:0});DRB(Rn.back);
  use(Rn.pr.ball,E,{uDet:380});gl.bindVertexArray(Rn.tree.v);gl.drawArraysInstanced(gl.TRIANGLES,0,Rn.ballN,Rn.tree.n);
  gl.disable(gl.CULL_FACE);for(const d of S.meshes)if(d.xr){gl.depthFunc(gl.GREATER);gl.depthMask(false);DM(d,1);gl.depthFunc(gl.LESS);gl.depthMask(true);DM(d,0)} // 物陰の戦士は光る輪郭で見せる
  gl.bindVertexArray(Rn.quad);use(Rn.pr.ground,E);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.depthFunc(gl.LEQUAL);use(Rn.pr.sky,E,{uFw:C.f,uTan:[tf*asp,tf]});gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.enable(gl.BLEND);gl.depthMask(false);
  if(Rn.pn){ // 煙は奥から
    const n=Rn.pn,d=Rn.pd,k=[];for(let i=0;i<n;i++)k.push([d[i*8]*C.f[0]+d[i*8+1]*C.f[1]+d[i*8+2]*C.f[2],i]);k.sort((a,b)=>b[0]-a[0]);const o=new Float32Array(n*8);k.forEach((e,i)=>o.set(d.subarray(e[1]*8,e[1]*8+8),i*8));
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindBuffer(gl.ARRAY_BUFFER,Rn.pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,o);use(Rn.pr.puff,E);gl.bindVertexArray(Rn.pv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
  gl.blendFunc(gl.ONE,gl.ONE);
  if(Rn.rn){gl.bindBuffer(gl.ARRAY_BUFFER,Rn.rb);gl.bufferSubData(gl.ARRAY_BUFFER,0,Rn.rd,0,Rn.rn*7);use(Rn.pr.rib,E);gl.bindVertexArray(Rn.rv);gl.drawArrays(gl.TRIANGLES,0,Rn.rn)}
  if(Rn.sn){gl.bindBuffer(gl.ARRAY_BUFFER,Rn.sb);gl.bufferSubData(gl.ARRAY_BUFFER,0,Rn.sd,0,Rn.sn*12);use(Rn.pr.streak,E);gl.bindVertexArray(Rn.sv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Rn.sn)}
  gl.disable(gl.BLEND);gl.depthMask(true);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,Rn.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,Rn.col.f);gl.blitFramebuffer(0,0,W,Hh,0,0,W,Hh,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(Rn.quad);
  const pass=(pr,src,dst,u)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:W,dst?dst.h:Hh);gl.bindTexture(gl.TEXTURE_2D,src.t);use(pr,u);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  if(q.bloom){let s=Rn.col;Rn.b.forEach(([a,b],i)=>{if(i)pass(Rn.pr.blur,s,a,{uTx:0,uPx:[1/s.w,1/s.h]});else pass(Rn.pr.down,s,a,{uTx:0,uPx:[1.2/s.w,1.2/s.h]});pass(Rn.pr.blur,a,b,{uTx:0,uPx:[1/a.w,0]});pass(Rn.pr.blur,b,a,{uTx:0,uPx:[0,1/a.h]});s=a})}
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,Rn.b[0][0].t);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,Rn.b[1][0].t);gl.activeTexture(gl.TEXTURE0);
  pass(Rn.pr.post,Rn.col,null,{uTx:0,uB1:1,uB2:2,uBloom:q.bloom?1:0,uBlur:S.blur||0,uAsp:asp,uGoldF:S.goldF||0,uSlow:S.slowF||0,uHit:S.hitF||0,uRing:S.ring||[0,0,0,0],uSeed:S.t%10});
}
