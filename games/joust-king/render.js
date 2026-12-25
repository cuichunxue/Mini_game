"use strict";
// ===== レンダラー：影 → 本編(MSAA) → ぼかし・衝撃波などの後処理 =====
const PAL={
 day:{tint:[1.04,1,.93],el:36,az:-.5,sunC:[2.9,2.45,1.85],zen:[.12,.30,.70],hor:[.66,.76,.88],fog:1/1100,storm:0},
 clear:{tint:[1.02,1,.97],el:46,az:-.9,sunC:[3.0,2.7,2.25],zen:[.09,.27,.74],hor:[.58,.76,.94],fog:1/1300,storm:0},
 dusk:{tint:[1.08,.99,.86],el:13,az:-.25,sunC:[3.3,1.65,.75],zen:[.14,.17,.42],hor:[.92,.56,.38],fog:1/900,storm:0},
 storm:{tint:[.96,1,1.04],el:30,az:-.6,sunC:[1.35,1.4,1.55],zen:[.13,.16,.22],hor:[.38,.42,.48],fog:1/620,storm:1},
 gold:{tint:[1.07,1.01,.86],el:20,az:-.4,sunC:[3.7,2.5,1.15],zen:[.20,.26,.48],hor:[.98,.76,.46],fog:1/950,storm:.2}};
const Q={low:{px:1,sh:0,bloom:0,msaa:0,puff:80},med:{px:1.5,sh:1,bloom:1,msaa:2,puff:190},high:{px:2,sh:1,bloom:1,msaa:4,puff:300}};
const Rn={q:'med',dyn:1,w:0,h:0,sn:0,pn:0,force:null,maxS:500};const MAXP=300;
let CAMP=[0,0,0];
const BASE={};
(()=>{const T=(o,a,b,c,na,nb,nc)=>o.push(...a,...(na),...b,...(nb||na),...c,...(nc||na));
  {const o=[],h=.5,f=(n,a,b,c,d)=>{T(o,a,b,c,n);T(o,a,c,d,n)};f([0,0,1],[-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]);f([0,0,-1],[h,-h,-h],[-h,-h,-h],[-h,h,-h],[h,h,-h]);f([1,0,0],[h,-h,h],[h,-h,-h],[h,h,-h],[h,h,h]);f([-1,0,0],[-h,-h,-h],[-h,-h,h],[-h,h,h],[-h,h,-h]);f([0,1,0],[-h,h,h],[h,h,h],[h,h,-h],[-h,h,-h]);f([0,-1,0],[-h,-h,-h],[h,-h,-h],[h,-h,h],[-h,-h,h]);BASE.box=o}
  const rev=(pr,n)=>{const o=[];for(let i=0;i<pr.length-1;i++)for(let k=0;k<n;k++){const a=k/n*6.28318,b=(k+1)/n*6.28318,[r0,y0]=pr[i],[r1,y1]=pr[i+1],N=(t)=>norm([Math.cos(t)*(y1-y0),r0-r1,Math.sin(t)*(y1-y0)]),P=(r,y,t)=>[r*Math.cos(t),y,r*Math.sin(t)];
    if(r0>0)T(o,P(r0,y0,a),P(r1,y1,b),P(r0,y0,b),N(a),N(b),N(b));if(r1>0)T(o,P(r0,y0,a),P(r1,y1,a),P(r1,y1,b),N(a),N(a),N(b))}return o};
  BASE.cyl=rev([[0,-.5],[.5,-.5],[.5,.5],[0,.5]],12);BASE.cone=rev([[0,-.5],[.5,-.5],[0,.5]],14);BASE.brl=rev([[0,-.5],[.4,-.5],[.5,-.15],[.5,.15],[.4,.5],[0,.5]],10);
  BASE.bell=rev([[0,-.42],[.5,-.5],[.44,-.34],[.33,-.05],[.28,.25],[.17,.42],[0,.46]],18);
  {const p=[];for(let i=0;i<=8;i++){const t=Math.PI*(i/8-.5);p.push([Math.max(0,Math.cos(t)*.5),Math.sin(t)*.5])}p[0][0]=0;p[8][0]=0;BASE.sph=rev(p,12)}
  {const o=[],ad=(b,s,t)=>{for(let i=0;i<b.length;i+=6)o.push(b[i]*s[0]+t[0],b[i+1]*s[1]+t[1],b[i+2]*s[2]+t[2],b[i+3],b[i+4],b[i+5])};ad(rev([[.5,-.5],[.40,-.1],[.52,.34],[.40,.46],[.12,.5]],7),[.56,.64,.38],[0,.34,0]);ad(rev([[0,-.5],[.42,-.25],[.5,.05],[.36,.36],[0,.5]],7),[.25,.31,.27],[0,.80,0]);ad(rev([[.5,-.5],[0,.5]],6),[.34,.10,.34],[0,.93,0]);for(const e of[-1,1])ad(rev([[.5,-.5],[.4,.5]],4),[.12,.46,.12],[e*.35,.70,.05]);BASE.man=o}
  {const o=[];for(let i=0;i<6;i++){const a=i*1.05,x=Math.cos(a),z=Math.sin(a),r=.16+.1*(i%3),w=.05,h=.7+.3*((i*7)%5)/4,l=.22+.1*(i%2),n=norm([z,.5,-x]);const A=[x*r-z*w,0,z*r+x*w],B=[x*r+z*w,0,z*r-x*w],M=[x*(r+l*.4)-z*w*.6,h*.6,z*(r+l*.4)+x*w*.6],N=[x*(r+l*.4)+z*w*.6,h*.6,z*(r+l*.4)-x*w*.6],P=[x*(r+l),h,z*(r+l)];T(o,A,B,N,n);T(o,A,N,M,n);T(o,M,N,P,n)}BASE.grs=o}
})();
Rn.init=function(){
  Rn.pr={inst:prog(INST_VS,INST_FS),mesh:prog(MESH_VS,MESH_FS),ground:prog(GROUND_VS,GROUND_FS),sky:prog(SKY_VS,SKY_FS),streak:prog(STREAK_VS,STREAK_FS),puff:prog(PUFF_VS,PUFF_FS),down:prog(FS_VS,DOWN_FS),blur:prog(FS_VS,BLUR_FS),post:prog(FS_VS,POST_FS),ao:prog(FS_VS,AO_FS),
    instS:prog(INST_VS,'in vec3 vR;void main(){}'),meshS:prog(MESH_VS,'void main(){}')};
  Rn.bb={};for(const k in BASE)Rn.bb[k]={b:buf(new Float32Array(BASE[k])),n:BASE[k].length/6};
  // 部品ごとのインスタンス：1個=16float
  Rn.batch=(m,data,dyn)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,Rn.bb[m].b);attr(0,3,6,0);attr(1,3,6,3);const b=buf(data,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);for(let i=0;i<4;i++)attr(2+i,4,16,i*4,1);gl.bindVertexArray(null);return{m,v,b,data,n:data.length/16,dirty:false}};
  Rn.mesh=(M)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);const b=buf(M.v,gl.DYNAMIC_DRAW);attr(0,3,9,0);attr(1,3,9,3);attr(2,2,9,6);attr(3,1,9,8);const ib=buf(new Uint16Array(M.ix),gl.STATIC_DRAW,gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);M.fixed=true;return{v,b,ib,M,n:M.ix.length}};
  Rn.reix=g=>{gl.bindVertexArray(g.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(g.M.ix),gl.DYNAMIC_DRAW);g.n=g.M.ix.length;gl.bindVertexArray(null)};
  const quad=buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));Rn.quad=gl.createVertexArray();gl.bindVertexArray(Rn.quad);gl.bindBuffer(gl.ARRAY_BUFFER,quad);attr(0,2,2,0);
  {const g=[],r=[0,1.5,4,10,25,60,150,400,1000,2600],n=20;for(let i=0;i<9;i++)for(let k=0;k<n;k++){const a=k/n*6.28318,b=(k+1)/n*6.28318,p=(q,t)=>[Math.cos(t)*q,Math.sin(t)*q];if(i)g.push(...p(r[i],a),...p(r[i+1],b),...p(r[i],b));g.push(...p(r[i],a),...p(r[i+1],a),...p(r[i+1],b))}Rn.gv=gl.createVertexArray();gl.bindVertexArray(Rn.gv);buf(new Float32Array(g));attr(0,2,2,0);Rn.gn=g.length/2}
  Rn.sd=new Float32Array(Rn.maxS*12);Rn.sv=gl.createVertexArray();gl.bindVertexArray(Rn.sv);gl.bindBuffer(gl.ARRAY_BUFFER,quad);attr(0,2,2,0);Rn.sb=buf(Rn.sd,gl.DYNAMIC_DRAW);attr(2,4,12,0,1);attr(3,4,12,4,1);attr(4,4,12,8,1);
  Rn.pd=new Float32Array(MAXP*8);Rn.pv=gl.createVertexArray();gl.bindVertexArray(Rn.pv);gl.bindBuffer(gl.ARRAY_BUFFER,quad);attr(0,2,2,0);Rn.pb=buf(Rn.pd,gl.DYNAMIC_DRAW);attr(2,4,8,0,1);attr(3,4,8,4,1);gl.bindVertexArray(null);
  const tex=(w,h,i,f,t,d,fl)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,fl],[gl.TEXTURE_MAG_FILTER,fl],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return x};
  Rn.shT=tex(2048,2048,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  Rn.shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,Rn.shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,Rn.shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const fbo=t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f};
  Rn.resize=()=>{const q=Q[Rn.q],r=Math.min(devicePixelRatio||1,q.px)*Rn.dyn*(window.__SCALE||1),F=Rn.force,w=F?F[0]:Math.max(160,Math.round(innerWidth*r)),h=F?F[1]:Math.max(160,Math.round(innerHeight*r)),key=w+'x'+h+q.msaa;if(key==Rn.key)return;Rn.key=key;
    const o=Rn.o;if(o){for(const t of o.t)gl.deleteTexture(t);for(const f of o.f)gl.deleteFramebuffer(f);for(const b of o.r)gl.deleteRenderbuffer(b)}
    cv.width=w;cv.height=h;Rn.w=w;Rn.h=h;const n={t:[],f:[],r:[]};Rn.o=n;const T=(w,h)=>{const t=tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null,gl.LINEAR);n.t.push(t);const f=fbo(t);n.f.push(f);return{t,f,w,h}};
    Rn.col=T(w,h);Rn.dep=tex(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,gl.NEAREST);n.t.push(Rn.dep);gl.bindFramebuffer(gl.FRAMEBUFFER,Rn.col.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,Rn.dep,0);Rn.ao=T(Math.ceil(w/2),Math.ceil(h/2));Rn.b=[];for(const d of[4,16])Rn.b.push([T(Math.ceil(w/d),Math.ceil(h/d)),T(Math.ceil(w/d),Math.ceil(h/d))]);
    const ms=Math.min(q.msaa,gl.getParameter(gl.MAX_SAMPLES));Rn.fb=gl.createFramebuffer();n.f.push(Rn.fb);gl.bindFramebuffer(gl.FRAMEBUFFER,Rn.fb);const rb=(f,a)=>{const b=gl.createRenderbuffer();n.r.push(b);gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,f,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,b)};rb(gl.RGBA8,gl.COLOR_ATTACHMENT0);rb(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT)};
};
function streak(a,b,w,c,al,flat){if(Rn.sn>=Rn.maxS)return;const C=CAMP,ds=Math.min(Math.hypot(a[0]-C[0],a[1]-C[1],a[2]-C[2]),Math.hypot(b[0]-C[0],b[1]-C[1],b[2]-C[2]));if(ds<1.5)return;al*=Math.min(1,(ds-1.5)/2.5);const d=Rn.sd,i=Rn.sn++*12;d[i]=a[0]-C[0];d[i+1]=a[1]-C[1];d[i+2]=a[2]-C[2];d[i+3]=flat?-w:w;d[i+4]=b[0]-C[0];d[i+5]=b[1]-C[1];d[i+6]=b[2]-C[2];d[i+7]=0;d[i+8]=c[0];d[i+9]=c[1];d[i+10]=c[2];d[i+11]=al}
function puff(p,r,a,kind,rot){const C=CAMP;if(Rn.pn>=Math.min(MAXP,Q[Rn.q].puff))return;const d=Rn.pd,i=Rn.pn++*8;d[i]=p[0]-C[0];d[i+1]=p[1]-C[1];d[i+2]=p[2]-C[2];d[i+3]=r;d[i+4]=a;d[i+5]=kind;d[i+6]=0;d[i+7]=rot}
function render(S){
  Rn.resize();const q=Q[Rn.q],W=Rn.w,Hh=Rn.h,asp=W/Hh,pl=S.pal,C=S.cam;
  const el=pl.el*Math.PI/180,sun=[Math.cos(el)*Math.cos(pl.az),Math.sin(el),Math.cos(el)*Math.sin(pl.az)];
  const VP=mmul(persp(C.fov,asp,.12,2400),viewM(C.r,C.u,C.f)),tf=Math.tan(C.fov/2);
  const E={uCam:C.p,uSun:sun,uSunC:pl.sunC,uZen:pl.zen,uHor:pl.hor,uFog:pl.fog,uT:S.t%600,uFlash:S.flash||0,uVP:VP,uShOn:q.sh,uSh:3,uStorm:pl.storm||0,uRt:C.r,uUp:C.u,uCheer:S.cheer||0,uNear:S.near||0};
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
  const DB=v=>{if(v.n){gl.bindVertexArray(v.v);gl.drawArraysInstanced(gl.TRIANGLES,0,Rn.bb[v.m].n,v.n)}};
  for(const b of S.props)if(b.dirty){gl.bindBuffer(gl.ARRAY_BUFFER,b.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,b.data);b.dirty=false}
  for(const d of S.meshes){gl.bindBuffer(gl.ARRAY_BUFFER,d.g.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,d.g.M.v,0,d.g.M.n*9)}
  const off=d=>[d.p[0]-C.p[0],d.p[1]-C.p[1],d.p[2]-C.p[2]];
  if(q.sh){const F=sub(S.focus,C.p),R=S.shR||30,sr=norm(cross([0,1,0],sun)),su=cross(sun,sr),tx=R*2/2048,D=260,ab=S.focus,a=dot(ab,sr),b=dot(ab,su);
    const ox=dot(F,sr)-(a-Math.round(a/tx)*tx),oy=dot(F,su)-(b-Math.round(b/tx)*tx),oz=dot(F,sun);
    const m=new Float32Array([sr[0]/R,su[0]/R,-sun[0]/D,0,sr[1]/R,su[1]/R,-sun[1]/D,0,sr[2]/R,su[2]/R,-sun[2]/D,0,-ox/R,-oy/R,oz/D,1]);
    E.uShM=m;gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,Rn.shF);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);gl.disable(gl.CULL_FACE);
    use(Rn.pr.instS,E,{uVP:m});for(const b of S.stat)if(b.m!='man'&&b.m!='grs'&&len(sub(b.c,S.focus))<b.R+(S.shR||30)*2.2)DB(b);for(const b of S.props)DB(b);
    use(Rn.pr.meshS,{uVP:m});for(const d of S.meshes){use(Rn.pr.meshS,{uOff:off(d)});gl.bindVertexArray(d.g.v);gl.drawElements(gl.TRIANGLES,d.g.n,gl.UNSIGNED_SHORT,0)}
    gl.disable(gl.POLYGON_OFFSET_FILL)}
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,Rn.shT);gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,Rn.fb);gl.viewport(0,0,W,Hh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.CULL_FACE);for(const d of S.meshes){use(Rn.pr.mesh,E,{uOff:off(d),'uPal[0]':d.pal,uHot:d.hot||0});gl.bindVertexArray(d.g.v);gl.drawElements(gl.TRIANGLES,d.g.n,gl.UNSIGNED_SHORT,0)}
  use(Rn.pr.inst,E);for(const b of S.props)DB(b);Rn.tri=0;{const hf=Math.atan(tf*Math.hypot(asp,1)),cs=Math.sin(hf),cc=Math.cos(hf);for(const b of S.stat){const d=sub(b.c,C.p),z=dot(d,C.f),l2=dot(d,d),h=Math.sqrt(Math.max(0,l2-z*z));if(h*cc-z*cs>b.R||(b.m=='grs'&&(Rn.q=='low'||Math.sqrt(l2)-b.R>120)))continue;DB(b);Rn.tri+=b.n*Rn.bb[b.m].n/3}}
  gl.bindVertexArray(Rn.gv);use(Rn.pr.ground,E);gl.drawArrays(gl.TRIANGLES,0,Rn.gn);gl.bindVertexArray(Rn.quad);
  gl.depthFunc(gl.LEQUAL);use(Rn.pr.sky,E,{uFw:C.f,uTan:[tf*asp,tf]});gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.enable(gl.BLEND);gl.depthMask(false);
  if(Rn.pn){const n=Rn.pn,d=Rn.pd,k=[];for(let i=0;i<n;i++)k.push([d[i*8]*C.f[0]+d[i*8+1]*C.f[1]+d[i*8+2]*C.f[2],i]);k.sort((a,b)=>b[0]-a[0]);const o=new Float32Array(n*8);k.forEach((e,i)=>o.set(d.subarray(e[1]*8,e[1]*8+8),i*8));
    gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);gl.bindBuffer(gl.ARRAY_BUFFER,Rn.pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,o);use(Rn.pr.puff,E);gl.bindVertexArray(Rn.pv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
  gl.blendFunc(gl.ONE,gl.ONE);
  if(Rn.sn){gl.bindBuffer(gl.ARRAY_BUFFER,Rn.sb);gl.bufferSubData(gl.ARRAY_BUFFER,0,Rn.sd,0,Rn.sn*12);use(Rn.pr.streak,E);gl.bindVertexArray(Rn.sv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Rn.sn)}
  gl.disable(gl.BLEND);gl.depthMask(true);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,Rn.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,Rn.col.f);gl.blitFramebuffer(0,0,W,Hh,0,0,W,Hh,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(Rn.quad);
  const pass=(pr,src,dst,u)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:W,dst?dst.h:Hh);gl.bindTexture(gl.TEXTURE_2D,src.t);use(pr,u);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  const ao=q.bloom?1:0;gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,Rn.dep);gl.activeTexture(gl.TEXTURE0);
  if(ao){const sz=dot(sun,C.f),sp=sz>.05?[dot(sun,C.r)/(sz*tf*asp)*.5+.5,dot(sun,C.u)/(sz*tf)*.5+.5]:[0,0];pass(Rn.pr.ao,Rn.col,Rn.ao,{uD:4,uTan:[tf*asp,tf],uPx:[1/W,1/Hh],uSunP:sp,uShaft:sz>.05?sstep(.05,.5,sz)*(1-pl.storm):0})}
  if(q.bloom){let s=Rn.col;Rn.b.forEach(([a,b],i)=>{if(i)pass(Rn.pr.blur,s,a,{uTx:0,uPx:[1/s.w,1/s.h]});else pass(Rn.pr.down,s,a,{uTx:0,uPx:[1.2/s.w,1.2/s.h]});pass(Rn.pr.blur,a,b,{uTx:0,uPx:[1/a.w,0]});pass(Rn.pr.blur,b,a,{uTx:0,uPx:[0,1/a.h]});s=a})}
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,Rn.b[0][0].t);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,Rn.b[1][0].t);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,Rn.ao.t);gl.activeTexture(gl.TEXTURE0);
  pass(Rn.pr.post,Rn.col,null,{uTx:0,uB1:1,uB2:2,uBloom:q.bloom?1:0,uBlur:S.blur||0,uAsp:asp,uGoldF:S.goldF||0,uSlow:S.slowF||0,uHit:S.hitF||0,uRing:S.ring||[0,0,0,0],uSeed:S.t%10,uD:4,uAO:5,uAoOn:ao,uDof:ao?S.dof||0:0,uFoc:S.foc||10,uSunC:pl.sunC,uTint:pl.tint||[1.03,1,.94],uPx:[1/W,1/Hh]});
}
