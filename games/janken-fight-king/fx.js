// 破片、火花・煙・スピードライン
function buildFx(G,out){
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
const COL=[{a:[1,.24,.14],b:[.72,.04,.04]},{a:[.22,.86,.34],b:[.03,.46,.16]},{a:[.22,.55,1],b:[.04,.20,.82]},{a:[1,.78,.24],b:[.85,.42,.04]}];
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
