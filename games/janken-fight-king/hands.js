// 巨大な手：グー・チョキ・パー・グチョパ。+x が相手の方向、+z が手前。形は式（SDF）から作る
function buildHands(G){
  const P0=[.36,.42,.2],rbox=(p,c,h,r)=>{const q=[0,1,2].map(i=>Math.abs(p[i]-c[i])-h[i]+r);return Math.hypot(Math.max(q[0],0),Math.max(q[1],0),Math.max(q[2],0))+Math.min(Math.max(...q),0)-r};
  const wrist=(d,p)=>{d=smin(d,cap(p,[-.3,-.02,0],[-.62,-.02,0],.235,.215),.1);return Math.min(d,Math.max(cap(p,[-.66,-.02,0],[-.86,-.02,0],.285,.31),-.9-p[0]))};
  const fin=(d,p,L,k=.05)=>{for(const [a,b,r,q] of L)d=smin(d,cap(p,a,b,r,q),k);return d};
  const curl=(y,x=.3,r=.118)=>[[[x-.02,y,-.04],[x+.1,y,.1],r,r],[[x+.08,y,.15],[x-.24,y*.96,.25],r*.98,r*.9]];
  const F=[
    p=>{let d=rbox(p,[.0,0,-.03],[.36,.45,.24],.17);for(const y of [.33,.11,-.11,-.32])d=smin(d,fin(9,p,curl(y,.28,y<-.3?.108:.122),.04),.022);d=fin(d,p,[[[-.22,.36,.14],[.0,.3,.33],.13,.125],[[0,.3,.33],[.2,.08,.4],.12,.105]],.035);return wrist(d,p)},
    p=>{let d=rbox(p,[-.04,-.02,-.02],[.33,.43,.2],.16);d=smin(d,fin(9,p,[[[.18,.2,0],[.62,.38,.02],.13,.125],[[.62,.38,.02],[1.04,.56,.0],.123,.108]],.03),.05);d=smin(d,fin(9,p,[[[.2,.0,0],[.66,-.05,.02],.135,.128],[[.66,-.05,.02],[1.12,-.1,.0],.126,.11]],.03),.05);
      for(const y of [-.2,-.37])d=smin(d,fin(9,p,curl(y,.2,.11),.04),.022);d=fin(d,p,[[[-.22,.3,.12],[-.02,.12,.3],.125,.12],[[-.02,.12,.3],[.12,-.12,.36],.118,.1]],.035);return wrist(d,p)},
    p=>{let d=rbox(p,[-.02,0,0],[.35,.46,.17],.15);for(const [a,b,c,r] of [[[.22,.33,0],[.58,.46,.03],[.92,.58,.0],.12],[[.25,.11,0],[.68,.16,.03],[1.1,.21,.0],.126],[[.25,-.11,0],[.66,-.13,.03],[1.06,-.17,.0],.12],[[.2,-.32,0],[.52,-.42,.03],[.82,-.53,.0],.105]])d=smin(d,fin(9,p,[[a,b,r,r*.97],[b,c,r*.97,r*.84]],.03),.05);
      d=fin(d,p,[[[-.18,.3,.06],[.02,.66,.12],.145,.13],[[.02,.66,.12],[.22,.9,.12],.13,.11]],.05);return wrist(d,p)},
    p=>{let d=rbox(p,[-.04,-.02,-.02],[.33,.43,.2],.16);d=smin(d,fin(9,p,[[[.18,.16,0],[.62,.26,.02],.13,.125],[[.62,.26,.02],[1.04,.37,.0],.123,.108]],.03),.05);d=smin(d,fin(9,p,[[[.2,-.04,0],[.66,-.13,.02],.135,.128],[[.66,-.13,.02],[1.12,-.24,.0],.126,.11]],.03),.05);
      for(const y of [-.24,-.39])d=smin(d,fin(9,p,curl(y,.2,.11),.04),.022);d=fin(d,p,[[[-.18,.3,.06],[-.02,.68,.1],.145,.13],[[-.02,.68,.1],[.12,.98,.1],.13,.11]],.05);return wrist(d,p)}];
  const out=F.map(f=>{const m=surfaceNets(f,[-.98,-.72,-.42],[1.34,1.16,.64],.042),d=[],ix=[];m.v.forEach((p,i)=>{const n=m.N[i],ao=clamp(f([p[0]+n[0]*.11,p[1]+n[1]*.11,p[2]+n[2]*.11])/.11,0,1),a2=clamp(f([p[0]+n[0]*.25,p[1]+n[1]*.25,p[2]+n[2]*.25])/.25,0,1);d.push(...p,...n,ao*.6+a2*.4)});
    for(const [a,b,c,e] of m.q){const t=(i,j,k)=>{const A=m.v[i],n=V.cross(V.sub(m.v[j],A),V.sub(m.v[k],A));if(V.dot(n,m.N[i])<0)[j,k]=[k,j];ix.push(i,j,k)};t(a,b,c);t(a,c,e)}
    const pts=[];for(let i=0;i<16;i++){const v=m.v[Math.floor((i+.5)/16*m.v.length)];pts.push([v[0]*.8,v[1]*.8])}
    return{...G.mesh(new Float32Array(d),[[0,3],[1,3],[2,1]],new Uint32Array(ix)),pts}});
  const vs=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aA;uniform mat4 uM;uniform float uInf;out vec3 P,N,L;out float A;void main(){vec3 p=aP+aN*uInf;vec4 w=uM*vec4(p,1.);P=w.xyz;N=mat3(uM)*aN;L=aP;A=aA;gl_Position=uVP*w;}`;
  G.prog('hand',vs,`in vec3 P,N,L;in float A;uniform vec3 uA,uBb,uOut;uniform float uGold,uFlash,uInf,uCrack;out vec4 o;
  void main(){if(uInf>0.){o=vec4(uOut,1.);return;}vec3 n=normalize(N),v=normalize(uEye-P);bool cf=L.x<-.64;float ao=mix(.34,1.,smoothstep(.15,.95,A));vec3 c=mix(uBb,uA,smoothstep(-.5,.55,L.y+L.x*.25));if(cf)c=vec3(.95,.93,.88)*(.8+.2*step(.5,fract(L.x*14.)));
   float sh=shadow(P,n),nl=max((dot(n,uSun)+.25)/1.25,0.);vec3 r=reflect(-v,n),C;vec3 H=normalize(v+uSun);
   if(uGold>.5&&!cf){float h=r.y*.5+.5;vec3 e=mix(vec3(.36,.15,.02),vec3(1.5,1.05,.38),smoothstep(.32,.62,h));e=mix(e,vec3(2.,1.75,1.1),smoothstep(.72,.95,h));C=e*(.55+.5*nl*sh)*ao+vec3(.5,.26,.03)*(.6+.4*sin(uTime*14.+L.x*6.));}
   else{C=c*(amb(n)*1.15+SUNC*nl*mix(.45,1.,sh))*ao+c*.30*ao;C+=vec3(1.3,1.1,.9)*pow(max(dot(n,H),0.),46.)*.75*ao;float f=pow(1.-max(dot(n,v),0.),3.);C+=(c*.7+vec3(.35,.25,.2))*f*.7;}
   if(uCrack>.01){float k=abs(noise(L.xy*5.+L.z*3.+3.)-.5)+abs(noise(L.xy*11.)-.5)*.3;C=mix(C,vec3(.04,.02,.05),smoothstep(.075*uCrack,.03*uCrack,k));}
   C=mix(C,vec3(2.2),uFlash*.7);o=vec4(tone(C),1.);}`);
  G.prog('handD',vs,`void main(){}`,false);
  return buildFx(G,out);
}
// 位置・向き・大きさ。左向き（CPU側）は鏡写し
const handM=l=>{const m=M4.trs([l[1],l[2],l[3]],l[4],l[5],l[6],l[7]);if(l[8])for(let i=0;i<3;i++)m[i]*=-1;const o=m;for(let i=0;i<3;i++)o[12+i]-=m[i]*.1+m[4+i]*.05;return o};
function drawHands(G,GLY,list,shadow){const g=G.g;if(!list.length)return;const Ms=list.map(handM);
  if(shadow){const u=G.use('handD',G.LVP);g.uniform1f(u.uInf,0);list.forEach((l,i)=>{g.uniformMatrix4fv(u.uM,false,Ms[i]);G.draw(GLY[l[0]])});return}
  const u=G.use('hand');g.uniform1f(u.uInf,0);list.forEach((l,i)=>{const c=COL[l[0]];g.frontFace(l[8]?g.CW:g.CCW);g.uniform3fv(u.uA,c.a);g.uniform3fv(u.uBb,c.b);g.uniform1f(u.uGold,l[0]===3?1:0);g.uniform1f(u.uFlash,l[9]);g.uniform1f(u.uCrack,l[10]);g.uniformMatrix4fv(u.uM,false,Ms[i]);G.draw(GLY[l[0]])});
  g.cullFace(g.FRONT);list.forEach((l,i)=>{const q=l[11]||0;g.uniform1f(u.uInf,.034+.022*q);g.frontFace(l[8]?g.CW:g.CCW);g.uniform3fv(u.uOut,q?[[1,.78,.15],[1,.5,.04],[1,.2,.03]][q-1]:l[0]===3?[.3,.1,0]:l[8]?[.07,.03,.09]:[1,1,1]);g.uniformMatrix4fv(u.uM,false,Ms[i]);G.draw(GLY[l[0]])});g.cullFace(g.BACK);g.frontFace(g.CCW)}
