// ===== 数学・WebGL2の土台・共通の光 =====
const PI=Math.PI,TAU=PI*2,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,
 smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},wrap=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI},
 damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt),dampA=(a,b,k,dt)=>a+wrap(b-a)*(1-Math.exp(-k*dt));
let _s=7;const srnd=s=>{_s=s>>>0||1},rnd=(a=1,b)=>{_s=(_s+0x6D2B79F5)|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;t=((t^t>>>14)>>>0)/4294967296;return b===undefined?t*a:a+t*(b-a)};
const V={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]};
const M4={mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 persp(f,as,n,fr){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(fr+n)/(n-fr);o[11]=-1;o[14]=2*fr*n/(n-fr);return o},
 ortho(w,h,n,f){const o=new Float32Array(16);o[0]=1/w;o[5]=1/h;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o},
 look(e,t,up){const z=V.norm(V.sub(e,t)),x=V.norm(V.cross(up,z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])}};
let gl,Q={};const cv=document.getElementById('gl');
function initGL(){gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.KEEP});return!!gl}
const GLSL_ENV=`
uniform mat4 uVP,uShVP;uniform vec3 uEye,uSunD,uSunC,uSkyC,uGndC,uFogC,uFogS;uniform float uFogD,uTime,uWet,uFlash,uExpo,uGold;uniform vec4 uPl;
`,GLSL_LIT=`
uniform highp sampler2DShadow uSh;uniform sampler2D uNz;
float shadow(vec3 P){vec4 s=uShVP*vec4(P,1.);vec3 c=s.xyz*.5+.5;c.z-=.0011;vec2 e=abs(c.xy-.5);float o=smoothstep(.42,.5,max(e.x,e.y));if(o>=1.)return 1.;vec2 t=vec2(1.)/vec2(textureSize(uSh,0));
 float r=texture(uSh,c+vec3(t.x*.6,t.y*.3,0))+texture(uSh,c+vec3(-t.x*.6,-t.y*.3,0))+texture(uSh,c+vec3(-t.x*.3,t.y*.7,0))+texture(uSh,c+vec3(t.x*.3,-t.y*.7,0));return mix(r*.25,1.,o);}
vec3 fogc(vec3 V){float s=max(dot(V,uSunD),0.);return uFogC+uFogS*(pow(s,5.)*.55+pow(s,28.)*.8);}
vec3 fog(vec3 c,vec3 P){vec3 V=P-uEye;float d=length(V);V/=d;float f=1.-exp(-pow(d*uFogD,1.35));f*=mix(1.,.55,clamp((P.y-20.)/110.,0.,1.));return mix(c,fogc(V),f);}
vec3 amb(vec3 N){return mix(uGndC,uSkyC,N.y*.5+.5)+uFlash*vec3(.75,.85,1.);}
vec3 tone(vec3 c){c*=uExpo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
function prog(vs,fs,def=''){const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,HEAD+def+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(o)+'\n'+(HEAD+def+s).split('\n').map((l,i)=>i+1+': '+l).join('\n').slice(0,6000));return o};
 const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);let tu=0;gl.useProgram(p);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace(/\[0\]$/,''),l=gl.getUniformLocation(p,a.name);u[k]={l,t:a.type,n:a.size};if([gl.SAMPLER_2D,gl.SAMPLER_2D_SHADOW,gl.UNSIGNED_INT_SAMPLER_2D].includes(a.type)){u[k].u=tu;gl.uniform1i(l,tu++)}}
 return{p,u}}
function setU(P,o){for(const k in o){const u=P.u[k];if(!u)continue;const v=o[k];if(u.u!==undefined){gl.activeTexture(gl.TEXTURE0+u.u);gl.bindTexture(gl.TEXTURE_2D,v);continue}
 switch(u.t){case gl.FLOAT:u.n>1?gl.uniform1fv(u.l,v):gl.uniform1f(u.l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(u.l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(u.l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(u.l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(u.l,false,v);break;default:gl.uniform1i(u.l,v)}}}
const ENV={};function use(P,o){gl.useProgram(P.p);setU(P,ENV);if(o)setU(P,o);return P}
function tex(w,h,ifm,fm,ty,data,o={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,ifm,w,h,0,fm,ty,data);const f=o.near?gl.NEAREST:gl.LINEAR;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:f);const wr=o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr);if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);return t}
const buf=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b};
// attr: [loc,size,type,norm,stride,off,div,int]
function vao(list,idx){const a=gl.createVertexArray();gl.bindVertexArray(a);for(const[b,ats]of list){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const[l,s,t,n,st,of,dv,int]of ats){gl.enableVertexAttribArray(l);int?gl.vertexAttribIPointer(l,s,t,st,of):gl.vertexAttribPointer(l,s,t,!!n,st,of);if(dv)gl.vertexAttribDivisor(l,dv)}}if(idx)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bindVertexArray(null);return a}
const b64=s=>{const b=atob(s),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o};
// タイル状ノイズ: r=やわらかい雲 g=中 b=細かい a=すじ
function noiseTex(){const n=256,d=new Uint8Array(n*n*4),val=(p,s)=>{srnd(s);const g=new Float32Array(p*p);for(let i=0;i<p*p;i++)g[i]=rnd();return(x,y)=>{x*=p/n;y*=p/n;const xi=x|0,yi=y|0,fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=yi%p*p,b=(yi+1)%p*p;return mix(mix(g[a+xi%p],g[a+(xi+1)%p],u),mix(g[b+xi%p],g[b+(xi+1)%p],u),v)}};
 const o=[4,8,16,32,64,128].map((p,i)=>val(p,11+i)),o2=[8,16,32,64,128].map((p,i)=>val(p,51+i)),h=val(256,99);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=0,b=0,w=.5,i=(y*n+x)*4;for(const f of o){a+=f(x,y)*w;w*=.5}w=.5;for(const f of o2){b+=f(x,y)*w;w*=.55}d[i]=clamp((a-.5)*1.5+.5)*255;d[i+1]=clamp((b/1.05-.5)*1.7+.5)*255;d[i+2]=h(x,y)*255;d[i+3]=clamp((o2[3](x,y)*.6+o2[4](x,y)*.4))*255}
 return tex(n,n,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,d,{rep:1,mip:1})}
