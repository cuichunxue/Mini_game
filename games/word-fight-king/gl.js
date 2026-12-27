// 小さなWebGL2描画エンジン（外部ライブラリなし）
const M4={
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  persp(f,a,n,z,sy=0,sx=0){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,-sx,-sy,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])},
  ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1])},
  look(e,t,u=[0,1,0]){const z=V.norm(V.sub(e,t)),x=V.norm(V.cross(u,z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])},
  trs(p,rx,ry,rz,s){const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);
    // Ry*Rx*Rz
    return new Float32Array([(cy*cz+sy*sx*sz)*s,cx*sz*s,(-sy*cz+cy*sx*sz)*s,0,(-cy*sz+sy*sx*cz)*s,cx*cz*s,(sy*sz+cy*sx*cz)*s,0,sy*cx*s,-sx*s,cy*cx*s,0,p[0],p[1],p[2],1])}
};
const V={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  mad:(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]),norm(a){const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};

const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
uniform mat4 uVP,uLVP;uniform vec3 uEye,uSun;uniform float uTime;
`;
const LIGHT=`
uniform sampler2DShadow uSh;uniform float uShOn;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.1+7.)*.27+noise(p*4.3+3.)*.15+noise(p*9.1)*.08;}
float shadow(vec3 P,vec3 N){if(uShOn<.5)return 1.;vec4 h=uLVP*vec4(P+N*.035,1.);vec3 s=h.xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;
  float r=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*1.3/2048.;r+=texture(uSh,vec3(s.xy+o,s.z-.0011));}
  float e=max(abs(s.x-.5),abs(s.y-.5));return mix(r*.25,1.,smoothstep(.42,.5,e));}
const vec3 SUNC=vec3(1.75,1.42,1.02);
vec3 skyc(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(1.0,.83,.64),vec3(.50,.70,.92),smoothstep(0.,.22,h));return mix(c,vec3(.17,.40,.78),smoothstep(.15,.85,h));}
vec3 amb(vec3 N){return mix(vec3(.30,.26,.25),vec3(.50,.60,.78),N.y*.5+.5)*.88;}
vec3 fog(vec3 c,vec3 P){float d=length(P-uEye);return mix(c,vec3(.93,.83,.72),1.-exp(-pow(max(d-20.,0.)*.0095,1.3)));}
vec3 tone(vec3 c){c=c*(2.3*c+.06)/(c*(2.1*c+.55)+.13);return pow(clamp(c,0.,1.),vec3(.94));}
`;
class GL{
  constructor(cv){
    const g=this.g=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!g)throw new Error('webgl2');
    this.cv=cv;g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);
    this.progs={};this.SH=2048;
    const t=this.shTex=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,this.SH,this.SH);
    for(const [k,v] of [[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);
    this.shFB=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.shFB);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t,0);g.drawBuffers([g.NONE]);g.bindFramebuffer(g.FRAMEBUFFER,null);
    this.sun=V.norm([-.42,.72,.62]);
    const c=[0,1,-6];this.LVP=M4.mul(M4.ortho(-17,17,-15,15,1,80),M4.look(V.mad(c,this.sun,40),c));
  }
  prog(name,vs,fs,light=true){
    const g=this.g,mk=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)&&!g.isContextLost())throw new Error(name+': '+g.getShaderInfoLog(o)+s.split('\n').map((l,i)=>(i+1)+' '+l).slice(0,0));return o};
    const p=g.createProgram();g.attachShader(p,mk(g.VERTEX_SHADER,COMMON+vs));g.attachShader(p,mk(g.FRAGMENT_SHADER,COMMON+(light?LIGHT:'')+fs));g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS)&&!g.isContextLost())throw new Error(name+' link: '+g.getProgramInfoLog(p));
    const u={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<n;i++){const a=g.getActiveUniform(p,i),nm=a.name.replace('[0]','');u[nm]=g.getUniformLocation(p,a.name)}
    return this.progs[name]={p,u};
  }
  use(name,vp){const g=this.g,o=this.progs[name],u=o.u;g.useProgram(o.p);
    g.uniformMatrix4fv(u.uVP,false,vp||this.VP);if(u.uLVP)g.uniformMatrix4fv(u.uLVP,false,this.LVP);if(u.uEye)g.uniform3fv(u.uEye,this.eye);if(u.uSun)g.uniform3fv(u.uSun,this.sun);if(u.uTime)g.uniform1f(u.uTime,this.time||0);
    if(u.uSh){g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.shTex);g.uniform1i(u.uSh,1);g.uniform1f(u.uShOn,this.shadows?1:0)}
    return u}
  // layout: [[loc,size,(int)],...] 1本のバッファに詰める
  mesh(data,layout,index){const g=this.g,vao=g.createVertexArray();g.bindVertexArray(vao);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
    const st=layout.reduce((s,l)=>s+l[1],0)*4;let o=0;for(const [l,n] of layout){g.enableVertexAttribArray(l);g.vertexAttribPointer(l,n,g.FLOAT,false,st,o);o+=n*4}
    let n=data.length*4/st,ib=null;if(index){ib=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,index,g.STATIC_DRAW);n=index.length}
    g.bindVertexArray(null);return{vao,n,b,ib}}
  inst(mesh,layout,max){const g=this.g,st=layout.reduce((s,l)=>s+l[1],0);g.bindVertexArray(mesh.vao);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,max*st*4,g.DYNAMIC_DRAW);
    let o=0;for(const [l,n] of layout){g.enableVertexAttribArray(l);g.vertexAttribPointer(l,n,g.FLOAT,false,st*4,o);g.vertexAttribDivisor(l,1);o+=n*4}g.bindVertexArray(null);
    return{mesh,b,st,max,arr:new Float32Array(max*st),n:0}}
  draw(m){const g=this.g;g.bindVertexArray(m.vao);m.ib?g.drawElements(g.TRIANGLES,m.n,g.UNSIGNED_INT,0):g.drawArrays(g.TRIANGLES,0,m.n)}
  drawInst(I){if(!I.n)return;const g=this.g;g.bindBuffer(g.ARRAY_BUFFER,I.b);g.bufferSubData(g.ARRAY_BUFFER,0,I.arr,0,I.n*I.st);g.bindVertexArray(I.mesh.vao);g.drawArraysInstanced(g.TRIANGLES,0,I.mesh.n,I.n)}
  free(m){const g=this.g;g.deleteBuffer(m.b);if(m.ib)g.deleteBuffer(m.ib);g.deleteVertexArray(m.vao)}
}
