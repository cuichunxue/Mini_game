// 3D文字メッシュ、破片、火花・煙・スピードライン
function buildGlyphs(G){
  const out={},H=.17,BV=.04,IN=.03;
  for(const ch in GLYPHS){const q=GLYPHS[ch],P=[];for(let i=0;i<q.p.length;i+=2)P.push([q.p[i]/1000,q.p[i+1]/1000]);
    const nrm=[],d=[];let s=0;const push=(p,z,n,e,f)=>d.push(p[0],p[1],z,...n,e[0],e[1],f);
    for(const n of q.r){const en=[];for(let i=0;i<n;i++){const a=P[s+i],b=P[s+(i+1)%n],x=b[1]-a[1],y=a[0]-b[0],l=Math.hypot(x,y)||1;en.push([x/l,y/l])}
      for(let i=0;i<n;i++){const a=en[(i+n-1)%n],b=en[i];let x=a[0]+b[0],y=a[1]+b[1];const l=Math.hypot(x,y)||1;x/=l;y/=l;const k=Math.min(1.5,1/Math.max(.45,x*b[0]+y*b[1]));nrm[s+i]=[x*k,y*k,x,y]}
      for(let i=0;i<n;i++){const j=(i+1)%n,a=P[s+i],b=P[s+j],ea=nrm[s+i],eb=nrm[s+j],e=en[i];
        const na=e[0]*ea[2]+e[1]*ea[3]>.8?[ea[2],ea[3],0]:[e[0],e[1],0],nb=e[0]*eb[2]+e[1]*eb[3]>.8?[eb[2],eb[3],0]:[e[0],e[1],0];
        const z1=H-BV,z0=-H;for(const [p,z,nn,ee] of [[a,z0,na,ea],[b,z0,nb,eb],[b,z1,nb,eb],[a,z0,na,ea],[b,z1,nb,eb],[a,z1,na,ea]])push(p,z,nn,ee,0);
        const ia=[a[0]-ea[0]*IN,a[1]-ea[1]*IN],ib=[b[0]-eb[0]*IN,b[1]-eb[1]*IN],bv=v=>V.norm([v[0]*.75,v[1]*.75,.66]);
        for(const [p,z,nn,ee] of [[a,z1,bv(na),ea],[b,z1,bv(nb),eb],[ib,H,bv(nb),eb],[a,z1,bv(na),ea],[ib,H,bv(nb),eb],[ia,H,bv(na),ea]])push(p,z,nn,ee,1)}
      s+=n}
    for(let i=0;i<q.t.length;i+=3){for(const k of [0,1,2]){const v=q.t[i+k],e=nrm[v];push([P[v][0]-e[0]*IN,P[v][1]-e[1]*IN],H,[0,0,1],e,2)}for(const k of [0,2,1]){const v=q.t[i+k];push(P[v],-H,[0,0,-1],nrm[v],0)}}
    // 破片の発生点（面積比で文字の内側に散らす）
    const pts=[],ar=[];let tot=0;for(let i=0;i<q.t.length;i+=3){const [a,b,c]=[0,1,2].map(k=>P[q.t[i+k]]);const w=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));tot+=w;ar.push([tot,a,b,c])}
    for(let i=0;i<16;i++){const r=(i+.5)/16*tot,t=ar.find(x=>x[0]>=r);pts.push([(t[1][0]+t[2][0]+t[3][0])/3,(t[1][1]+t[2][1]+t[3][1])/3])}
    out[ch]={...G.mesh(new Float32Array(d),[[0,3],[1,3],[2,2],[3,1]]),pts}}
  const vs=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aE;layout(location=3)in float aF;uniform mat4 uM;uniform float uInf;out vec3 P,N;out vec2 L;flat out float F;void main(){vec3 p=aP;p.xy+=aE*uInf;p.z+=sign(aP.z)*uInf;vec4 w=uM*vec4(p,1.);P=w.xyz;N=mat3(uM)*aN;L=aP.xy;F=aF;gl_Position=uVP*w;}`;
  G.prog('glyph',vs,`in vec3 P,N;in vec2 L;flat in float F;uniform vec3 uA,uBb,uOut;uniform float uGold,uFlash,uInf,uCrack;out vec4 o;
  void main(){if(uInf>0.){o=vec4(uOut,1.);return;}vec3 n=normalize(N),v=normalize(uEye-P);float g=smoothstep(-.5,.5,L.y);vec3 c=mix(uBb,uA,g);if(F<.5)c=uBb*.55;
   float sh=shadow(P,n),nl=max(dot(n,uSun),0.);vec3 r=reflect(-v,n);vec3 C;
   if(uGold>.5){float h=r.y*.5+.5;vec3 e=mix(vec3(.32,.13,.02),vec3(1.5,1.08,.42),smoothstep(.35,.62,h));e=mix(e,vec3(2.,1.75,1.1),smoothstep(.72,.95,h));C=e*(.55+.5*nl*sh)+vec3(.55,.30,.03)*(.65+.35*sin(uTime*14.+L.y*5.));C+=vec3(1.4,1.1,.5)*smoothstep(.06,.0,abs(fract((L.x+L.y)*.35-uTime*.7)-.5)-.02);}
   else{C=c*(amb(n)*1.2+SUNC*nl*mix(.45,1.,sh));C+=c*.42;vec3 H=normalize(v+uSun);C+=vec3(1.2)*pow(max(dot(n,H),0.),38.)*.6;C+=skyc(vec3(r.x,abs(r.y),r.z))*.10*pow(1.-max(dot(n,v),0.),2.)*2.;if(F>.5&&F<1.5)C*=1.28;}
   if(uCrack>.01){float k=abs(noise(L*5.+3.)-.5)+abs(noise(L*11.)-.5)*.3;C=mix(C,vec3(.02,.02,.05),smoothstep(.075*uCrack,.03*uCrack,k));}
   C=mix(C,vec3(2.2),uFlash*.75);o=vec4(tone(C),1.);}`);
  G.prog('glyphD',vs,`void main(){}`,false);
  // 破片
  const t=[[-.5,-.5,.3],[.6,-.35,.2],[.05,.62,.25],[-.35,-.4,-.3],[.42,-.45,-.28],[.1,.4,-.3]],sd=[];for(const [a,b,c] of [[0,1,2],[3,5,4],[0,3,4],[0,4,1],[1,4,5],[1,5,2],[2,5,3],[2,3,0]]){const n=V.norm(V.cross(V.sub(t[b],t[a]),V.sub(t[c],t[a])));for(const i of [a,b,c])sd.push(...t[i],...n)}
  const sm=G.mesh(new Float32Array(sd),[[0,3],[1,3]]);out.shards=G.inst(sm,[[2,3],[3,4],[4,3],[5,3]],80);out.debris=G.inst(G.mesh(new Float32Array(sd),[[0,3],[1,3]]),[[2,3],[3,4],[4,3],[5,3]],150);
  G.prog('shard',`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 iP;layout(location=3)in vec4 iQ;layout(location=4)in vec3 iS;layout(location=5)in vec3 iC;out vec3 P,N,C;vec3 r(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){P=iP+r(iQ,aP*iS);N=r(iQ,aN/iS);C=iC;gl_Position=uVP*vec4(P,1.);}`,
  `in vec3 P,N,C;out vec4 o;void main(){vec3 n=normalize(N),v=normalize(uEye-P);vec3 c=C*(amb(n)*1.1+SUNC*max(dot(n,uSun),0.))+C*.3;c+=pow(max(dot(n,normalize(v+uSun)),0.),30.)*.6;o=vec4(tone(c),1.);}`);
  const qm=G.mesh(new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),[[0,2]]);out.parts=G.inst(qm,[[1,3],[2,3],[3,2],[4,4],[5,2]],700);
  G.prog('part',`layout(location=0)in vec2 aP;layout(location=1)in vec3 iP;layout(location=2)in vec3 iA;layout(location=3)in vec2 iS;layout(location=4)in vec4 iC;layout(location=5)in vec2 iK;uniform vec3 uR,uU;out vec2 q;out vec4 C;flat out vec2 K;void main(){q=aP;C=iC;K=iK;vec3 x=uR,y=uU;
    if(dot(iA,iA)>1e-6){x=normalize(iA);y=normalize(cross(x,uEye-iP));}else if(iS.y<0.){float a=-iS.y;x=uR*cos(a)+uU*sin(a);y=-uR*sin(a)+uU*cos(a);}
    vec2 s=iS.y<0.?vec2(iS.x):iS;gl_Position=uVP*vec4(iP+x*aP.x*s.x+y*aP.y*s.y,1.);}`,
  `in vec2 q;in vec4 C;flat in vec2 K;out vec4 o;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float r=length(q),a=0.;int k=int(K.x+.5);if(k==0)a=pow(max(1.-r,0.),2.);if(k==1)a=(1.-abs(q.y))*(1.-abs(q.y))*smoothstep(-1.,.8,q.x)*smoothstep(1.,.85,q.x);if(k==2)a=smoothstep(.16,.0,abs(r-.82));
   if(k==3)a=smoothstep(1.,.25,r+ns(q*2.6+C.a*9.)*.55)*.9;if(k==4){float t=atan(q.y,q.x);float s=.45+.5*abs(sin(t*4.5+h(vec2(C.r*7.,1.))*0.))*step(0.,1.);a=smoothstep(s+.03,s-.03,r);}
   a*=C.a;o=vec4(C.rgb*a,a*(1.-K.y));}`,false);
  return out;
}
const COL={blue:{a:[.12,.42,1.0],b:[.01,.07,.62]},red:{a:[1.0,.17,.10],b:[.52,.0,.03]},gold:{a:[1,.75,.2],b:[.8,.4,.05]}};
class FX{
  constructor(max=80){this.sh=[];this.p=[];this.maxSh=max;this.q=1}
  add(o){if(this.p.length>640*this.q+40)this.p.shift();o.t=0;o.v=o.v||[0,0,0];this.p.push(o)}
  shatter(pos,rotY,size,pts,col,dir,force=1){const n=Math.round((size>1?13:size>.7?9:6)*this.q)||3;for(let i=0;i<n;i++){const q=pts[(i*5+3)%16],c=Math.cos(rotY),s=Math.sin(rotY);
      const o=[q[0]*size*c,q[1]*size,-q[0]*size*s];const R=Math.random;if(this.sh.length>=this.maxSh)this.sh.shift();
      this.sh.push({p:V.add(pos,o),v:[o[0]*5+(R()-.5)*7*force+dir*2.5,o[1]*5+R()*5*force+1,(R()-.35)*7*force],ax:V.norm([R()-.5,R()-.5,R()-.5]),a:R()*6,w:(R()-.5)*22,s:[size*(.16+R()*.16),size*(.13+R()*.17),size*.2],c:i%3?col.a:col.b,t:0,L:.65+R()*.35})}}
  sparks(p,n,c,sp=9,sz=.035){for(let i=0;i<n*this.q;i++){const a=Math.random()*6.28,b=Math.random()*2-1,r=Math.sqrt(1-b*b),v=sp*(.35+Math.random());this.add({k:1,add:1,p:[...p],v:[Math.cos(a)*r*v,b*v,Math.sin(a)*r*v],L:.18+Math.random()*.25,s:sz,c,st:.05,g:9})}}
  ring(p,c,s0,s1,L,add=1){this.add({k:2,add,p:[...p],L,s:s0,s2:s1,c})}
  star(p,c,s,L=.13){this.add({k:4,add:0,p:[...p],L,s:s*.7,s2:s*1.15,c,r:Math.random()*6+.01,hold:1})}
  smoke(p,n,s,c=[.75,.68,.6],a=.5){for(let i=0;i<n*this.q;i++)this.add({k:3,add:0,p:[p[0]+(Math.random()-.5)*s,p[1]+Math.random()*s*.3,p[2]+(Math.random()-.5)*s],v:[(Math.random()-.5)*3,Math.random()*1.6+.3,(Math.random()-.5)*3],L:.6+Math.random()*.6,s:s*.4,s2:s*1.1,c,al:a,r:Math.random()*6+.01,dr:2.5})}
  glow(p,c,s,L=.15){this.add({k:0,add:1,p:[...p],L,s,c})}
  step(dt){for(const o of this.sh){o.t+=dt;o.v[1]-=17*dt;o.p=V.mad(o.p,o.v,dt);o.a+=o.w*dt;if(o.p[1]<.06){o.p[1]=.06;o.v[1]*=-.35;o.v[0]*=.6;o.v[2]*=.6;o.w*=.5}}this.sh=this.sh.filter(o=>o.t<o.L);
    for(const o of this.p){o.t+=dt;if(o.g)o.v[1]-=o.g*dt;if(o.dr)o.v=V.mul(o.v,Math.exp(-dt*o.dr));o.p=V.mad(o.p,o.v,dt)}this.p=this.p.filter(o=>o.t<o.L)}
  fill(S,P){const a=S.arr;let i=0;for(const o of this.sh){const s=Math.sin(o.a/2),k=Math.min(1,(o.L-o.t)*5);a.set([...o.p,o.ax[0]*s,o.ax[1]*s,o.ax[2]*s,Math.cos(o.a/2),o.s[0]*k,o.s[1]*k,o.s[2]*k,...o.c],i);i+=13}S.n=i/13;
    const b=P.arr;i=0;for(const o of this.p){if(i>=690*14)break;const u=o.t/o.L,al=(o.al||1)*(o.hold?(u<.7?1:(1-u)/.3):1-u),s=o.s2?o.s+(o.s2-o.s)*(1-(1-u)*(1-u)):o.s;
      if(o.k===1){const L=o.len||V.len(o.v)*o.st+.02;b.set([...o.p,...(o.ax||o.v),L,s,...o.c,al,1,o.add],i)}else b.set([...o.p,0,0,0,s,o.r?-o.r:s,...o.c,al,o.k,o.add],i);i+=14}P.n=i/14}
}
