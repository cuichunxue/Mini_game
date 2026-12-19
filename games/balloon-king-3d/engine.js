// A forward-facing perspective renderer. Y is altitude, Z is course distance.
const Scene3D = (canvas)=>{
 const sin=Math.sin,cos=Math.cos,tau=2*Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 let seed=214,rand=()=>((seed=seed*16807%2147483647)/2147483647);
 let gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false,depth:true}),ctx,uni={};
 if(gl){
   const vertex=`precision highp float;
   attribute vec3 pos,ink,normal;
   uniform vec3 translation;
   uniform vec4 rotations;
   uniform vec4 perspective;
   uniform vec4 view;
   uniform vec3 settings; uniform vec4 air;
   varying vec3 paint;
   vec3 rotate(vec3 p){
    vec3 v=vec3(p.x*rotations.x+p.z*rotations.y,p.y,p.z*rotations.x-p.x*rotations.y);
    return vec3(v.x*rotations.z-v.y*rotations.w,v.y*rotations.z+v.x*rotations.w,v.z);
   }
   void main(){
    vec3 p=rotate(pos)*settings.x+translation;
    float z=p.z*view.x-p.y*view.y;
    float y=p.z*view.y+p.y*view.x;
    vec2 xy=vec2(p.x*view.z-y*view.w,y*view.z+p.x*view.w);
    gl_Position=vec4(xy*perspective.xy+perspective.zw*z,1.00038*z-0.36,z);
    vec3 n=rotate(normal);
    float glow=max(0.,dot(n,vec3(.772,.57,.277)));
    float edge=pow(1.-abs(clamp(n.z,-1.,1.)),3.);
    vec3 light=vec3(.61,.62,.72)+vec3(.55,.46,.31)*glow+.12*n.y;
    vec3 c=ink*light+vec3(.25,.169,.11)*(edge*glow)+vec3(.10,.03,.006)*edge;
    c=mix(ink,c,settings.y)+max(0.,-n.y)*vec3(1.,.37,.045)*settings.z;
    float fog=smoothstep(air.a*.155,air.a,z);
    paint=mix(c,air.rgb,fog*.86);
   }`;
   const frag='precision mediump float; varying vec3 paint;void main(){gl_FragColor=vec4(paint,1.);}';
   const pr=gl.createProgram();
   for(const [src,type] of [[vertex,gl.VERTEX_SHADER],[frag,gl.FRAGMENT_SHADER]]){
    const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(pr,sh)
   }
   gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
   gl.useProgram(pr);
   for(const k of ['translation','rotations','perspective','view','settings','air'])uni[k]=gl.getUniformLocation(pr,k);
   for(const k of ['pos','ink','normal']){uni[k]=gl.getAttribLocation(pr,k);gl.enableVertexAttribArray(uni[k])}
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
   canvas.addEventListener('webglcontextrestored',()=>location.reload());
 }else ctx=canvas.getContext('2d');
 let W,H,F,S,C,B,A,O,P,D;
 const rgb=n=>typeof n==='number'?[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]:n;
 const tint=(n,q)=>rgb(n).map(c=>c*q);
 const unit=v=>{let q=Math.hypot(...v)||1;return v.map(x=>x/q)};
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const dif=(a,b)=>a.map((v,i)=>v-b[i]);
 let raw=[];
 function tri(a,b,c,col,n){
  let norm=n||unit(cross(dif(b,a),dif(c,a)));
  if(!n&&norm[1]<0)norm=norm.map(v=>-v);
  for(let p of [a,b,c])raw.push(...p.slice(0,3),...rgb(p[4]||col),...(p[3]||norm));
 }
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 function mesh(lit=1){
  const data=new Float32Array(raw);raw=[];let vbo;
  if(gl){vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)}
  return {data,vbo,lit}
 }
 function pole(a,b,r,col,n=6,r2=r){
  const axis=unit(dif(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.85?[1,0,0]:[0,1,0])),v=cross(axis,u);
  function point(pos,rad,k){let t=tau*k/n,h=u.map((x,i)=>x*cos(t)+v[i]*sin(t));return [...pos.map((x,i)=>x+rad*h[i]),h]}
  for(let i=0;i<n;i++){
   let p=point(a,r,i),q=point(a,r,i+1),m=point(b,r2,i+1),l=point(b,r2,i);
   quad(p,q,m,l,col);tri(b,l,m,col);tri(a,p,q,col)
  }
 }
 function box(x,y,z,w,h,d,col){
  const p=Array.from({length:8},(_,i)=>[x+(i&1?.5:-.5)*w,y+(i&2?.5:-.5)*h,z+(i&4?.5:-.5)*d]);
  for(let [a,b,c,d,n] of [[0,2,3,1,[0,0,-1]],[4,5,7,6,[0,0,1]],[0,4,6,2,[-1,0,0]],[1,3,7,5,[1,0,0]],[2,6,7,3,[0,1,0]],[0,1,5,4,[0,-1,0]]]){
   tri(p[a],p[b],p[c],col,n);tri(p[c],p[d],p[a],col,n)
  }
 }
 function globe(x,y,z,w,h,d,col,n=10,m=6){
  function p(i,j){let a=tau*i/n,b=Math.PI*(j/m-.5),u=sin(a)*cos(b),v=sin(b),t=cos(a)*cos(b);return [x+u*w,y+v*h,z+t*d,[u,v,t]]}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),col)
 }
 const colors=[[0xd0141d,0xff3421,0xffba20,0xffefac,0x691729],[0x103366,0x1578a2,0xffaf24,0xffecb0,0x101933],[0xbb1255,0xe62a36,0xff7331,0xffdb50,0x76153b],[0x076c79,0x19b5a7,0xffab35,0xfff4ba,0x05495d],[0xff9716,0xffce38,0xfff1a3,0xfff9dc,0xa44319]];
 function balloon(id,small=false){
  let pal=colors[id];
  const profile=[[.34,-2.76],[.52,-2.47],[.85,-2.10],[1.16,-1.74],[1.46,-1.34],[1.69,-.93],[1.86,-.5],[1.93,-.04],[1.89,.41],[1.76,.86],[1.51,1.26],[1.24,1.53],[.88,1.77],[.46,1.9],[0,1.94]];
  let n=24,sub=small?1:gl?7:5;
  const point=(k,i,j,col)=>{
   let [r,h]=profile[j],a=(k+i/sub)*tau/n,b=(i/sub-.5)*2;
   let [r1,h1]=profile[Math.max(0,j-1)],[r2,h2]=profile[Math.min(j+1,profile.length-1)];
   let R=r*(1-(small?0:.038*b*b)),normal=unit([sin(a+b*.39),(r1-r2)/(h2-h1),-cos(a+b*.39)]);
   let shade=tint(col,small?1:1-.19*b**6);
   return [R*sin(a),h,-R*cos(a),normal,shade]
  };
  for(let k=0;k<n;k++)for(let j=0;j<profile.length-1;j++){
    let p=[[0,1,1,0,2,3],[0,1,0,0,1,1],[0,1,2,1,2,1],[0,1,1,2,3,1]][id===4?3:id][k%6];
    if(j===0||j===13)p=4;
    if(j===1||j===12)p=2;
    if(j===2||j===11)p=k%2?3:2;
    if(j===3||j===10)p=k%2?2:0;
    if(id===1&&(j===8||j===9||j===4))p=(k+j)%2?3:0;
    if(id===2&&(j===10||j===11))p=(k+j)%2?0:3;
    const col=pal[p];
    for(let i=0;i<sub;i++)quad(point(k,i,j,col),point(k,i+1,j,col),point(k,i+1,j+1,col),point(k,i,j+1,col),col)
  }
  for(let k=0;k<8;k++){
   let a=k*tau/8;
   pole([.33*cos(a),-2.66,.33*sin(a)],[.4*cos(a),-3.39,.4*sin(a)],.022,0x481e2b,4)
  }
  box(0,-3.57,0,.69,.44,.62,0xb8581c);
  box(0,-3.34,0,.78,.088,.68,0xffc05b);
  box(0,-3.79,0,.68,.048,.63,0x552539);
  if(!small){
   for(let i=0;i<3;i++)box(0,-3.44-.115*i,0,.712,.027,.633,0x763627);
   for(let x of [-.254,.254])box(x,-3.57,0,.054,.431,.64,0x4c2635);
   pole([0,-3.1,0],[0,-2.99,0],.149,0x472537);
   globe(0,-2.83,0,.103,.19,.103,0xffaf37);
  }
  if(id===4){
   pole([0,1.84,0],[0,2.04,0],.52,0xff9906,16,.57);
   for(let i=0;i<7;i++){
    const v=(a,h,w)=>[sin(a*tau/7)*w,h,cos(a*tau/7)*w];
    tri(v(i,2,.6),v(i+.5,2.5,.68),v(i+1,2,.6),0xffdc24);
    globe(...v(i+.5,2.5,.68),.09,.09,.09,0xff4823,6,4)
   }
  }
  return mesh(.86)
 }
 function hoop(good,finish){
  const n=gl?88:48,m=gl?12:6;
  function p(i,j){let t=tau*i/n,a=tau*j/m,r=4.83+.254*cos(a);let x=sin(t),y=cos(t),glint=Math.pow(Math.max(0,cos(t*4+.9)),9);
   let metal=good?[0x05868f,0x1acbab,0xaffecc,0xffffff]:[0xb8490c,0xff9108,0xffdf48,0xfffcd4];
   let c=metal[cos(a)<-.5?1:cos(a)>.6?0:sin(a)<-.98?3:2];
   if(i%11===0)c=metal[3];
   return [r*x,r*y,.254*sin(a),[x*cos(a),y*cos(a),sin(a)],tint(c,.92+glint*.44)]
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),0xffd674);
  for(let k=0;k<8;k++){
   let a=k*tau/8;globe(4.83*sin(a),4.83*cos(a),0,.31,.31,.32,good?0xf0ffff:0xffef85,6,4)
  }
  if(finish){
   for(let i=0;i<14;i++)for(let j=0;j<2;j++)box(i-6.5,6+j,0,1,1,.32,(i+j)%2===0?0x372445:0xfff9da);
   for(let i of [-1,1])pole([i*6,-6,0],[i*6,6.5,0],.16,0xffae17);
  }
  return mesh(.09)
 }
 function gem(){
  const at=(i,z=0)=>{let t=i*tau/10,r=i%2?.525:1.066;return [sin(t)*r,cos(t)*r,z]};
  for(let i=0;i<10;i++){
   tri([0,0,-.38],at(i,-.06),at(i+1,-.06),i%2?0xffb315:0xffed66);
   tri([0,0,.38],at(i,.06),at(i+1,.06),i%2?0xffed66:0xffb315);
   quad(at(i,-.06),at(i+1,-.06),at(i+1,.06),at(i,.06),0xd55c12)
  }
  return mesh(.05)
 }
 function thunder(){
  for(let [x,y,z,r] of [[-2,0,0,1.85],[.25,1,.12,2.2],[2.1,.13,.2,1.65],[.1,-.23,-.38,2.2],[-1.48,1.19,.14,1.42]]){
   globe(x,y,z,r,r*.86,r,0x584e85,gl?14:8,gl?10:5)
  }
  const bolt=[[-.33,.8],[.91,.8],[.16,-.42],[1,-.42],[-.71,-2.6],[-.25,-1.02],[-1.03,-1.02]].map(([x,y])=>[x,y,-2.74]);
  for(let [i,j,k] of [[0,1,2],[0,2,6],[6,2,5],[5,2,3],[3,4,5]])tri(bolt[i],bolt[j],bolt[k],[2.4,1.65,.28]);
  return mesh(.82)
 }
 function island(k){
  const n=13,bands=[];
  let r=8+k*1.1;
  for(let [y,s] of [[-24,.04],[-13,.53],[-6,.81],[-1,1],[0,.93],[.91,.71],[1.9,0]]){
   let band=[];for(let i=0;i<n;i++){
    let a=i*tau/n,w=s*r*(.84+.24*rand());
    band.push([w*cos(a),y+rand()*(y<-2?3:.54),w*sin(a)])
   }bands.push(band)
  }
  for(let j=0;j<bands.length-1;j++)for(let i=0;i<n;i++){
   let m=(i+1)%n;quad(bands[j][i],bands[j][m],bands[j+1][m],bands[j+1][i],tint([0x38304d,0x58405d,0x976057,0xc56a3e,0x889044,0x91ae56][j],.74+rand()*.36))
  }
  for(let i=0;i<14;i++){
   let a=tau*i/14,w=r*(.44+.36*rand()),x=cos(a)*w,z=sin(a)*w,h=2+rand()*3.6;
   pole([x,.24,z],[x,h*.57,z],.17,0x5e3131,4);
   if(i%3===0)globe(x,h*.61,z,h*.39,h*.41,h*.36,0xf87921,6,4);
   else for(let o=0;o<2;o++)pole([x,h*(.23+o*.27),z],[x,h*(.92+o*.28),z],h*(.316-o*.051),o?0x25806b:0x18525a,6,0);
  }
  if(k===0){
   for(let j=0;j<4;j++){
    let w=3.4-j*.53,h=1.35+j*2.08;
    box(0,h+.86,0,w*1.28,1.94,w*1.28,0xbf3b20);
    for(let i=-2;i<=2;i++)box(i*w*.243,h+.98,-w*.65,.43,.8,.17,0xffb64b);
    for(let i=0;i<4;i++){
     const coord=(x,y,z)=>[x*cos(i*tau/4)-z*sin(i*tau/4),y,z*cos(i*tau/4)+x*sin(i*tau/4)];
     for(let t=-1;t<1;t+=.25){
      const tile=(a,q)=>coord(w*a*q,h+2.04+(1-q)*1.84+.66*a**4*q,-w*q);
      quad(tile(t,1),tile(t+.25,1),tile(t+.25,.3),tile(t,.3),0x293555);
      pole(tile(t,1),tile(t+.25,1),.09,0xe89036,4)
     }
    }
   }
   pole([0,10,0],[0,13.7,0],.23,0xef9b31,6,.04)
  }else if(k===1){
   for(let x of [-2.4,2.4])pole([x,1,0],[x,9,0],.35,0xe93c1b,9);
   box(0,7,0,7.5,.42,.45,0xe83d10);box(0,8.9,0,9,.53,.64,0xd53c1a);box(0,9.3,0,9.6,.31,.87,0x232741);
  }else{
   pole([0,1,0],[0,10.4,0],2.1,0xfde5c8,12,1.3);pole([0,5.6,0],[0,7.1,0],1.733,0xe02f24,12,1.6);
   pole([0,10,0],[0,10.34,0],2.02,0x253452,12);pole([0,10.35,0],[0,12,0],1.23,0xffffbd,12);
   pole([0,12,0],[0,13.57,0],1.9,0xe13a17,12,.18)
  }
  return mesh()
 }
 const models={player:colors.map((_,i)=>balloon(i)),other:colors.map((_,i)=>balloon(i,true)),gold:hoop(false),green:hoop(true),finish:hoop(false,true),finishGreen:hoop(true,true),star:gem(),storm:thunder(),isles:[0,1,2].map(island)};
 globe(0,0,0,.16,.16,.16,0xfff9a5,6,4);models.light=mesh(0);
 let far=190,air=[.99,.74,.645];
 function islands(){
  return models.sky??=buildIslands({pole,box,globe,mesh,tri,quad,tint,rand,gl:!!gl})
 }
 function resize(w,h,d){
  W=w;H=h;D=d;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  if(gl)gl.viewport(0,0,canvas.width,canvas.height);
  else {pw=canvas.width;ph=canvas.height;image=ctx.createImageData(pw,ph);pixels=new Uint32Array(image.data.buffer);depths=new Float32Array(pw*ph)}
 }
 function begin(f,pitch,roll,x,y,range=190,light=[.99,.74,.645]){
  far=range;air=light;
  F=f;S=sin(pitch);C=cos(pitch);A=cos(roll);B=sin(roll);O=x;P=y;
  if(gl){
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform4f(uni.perspective,2*f/W,2*f/H,2*x/W-1,1-2*y/H);
   gl.uniform4f(uni.view,C,S,A,B);gl.uniform4f(uni.air,...air,far)
  }else{pixels.fill(0);depths.fill(0)}
 }
 function project(x,y,z){
  const depth=z*C-y*S,up=z*S+y*C,f=F/depth;
  return [O+(x*A-up*B)*f,P-(up*A+x*B)*f,f,depth]
 }
 function draw(m,x,y,z,scale=1,yaw=0,roll=0,fire=0){
  let co=cos(yaw),si=sin(yaw),cr=cos(roll),sr=sin(roll);
  if(gl){
   gl.uniform3f(uni.translation,x,y,z);gl.uniform4f(uni.rotations,co,si,cr,sr);gl.uniform3f(uni.settings,scale,m.lit,fire);
   gl.bindBuffer(gl.ARRAY_BUFFER,m.vbo);
   let offset=0;for(let key of ['pos','ink','normal']){gl.vertexAttribPointer(uni[key],3,gl.FLOAT,false,36,offset);offset+=12}
   gl.drawArrays(gl.TRIANGLES,0,m.data.length/9)
  }else{
   let a=m.data;
   for(let k=0;k<a.length;k+=27){
    let skip=false;
    for(let i=k,j=0;i<k+27;i+=9,j+=6){
     let xx=co*a[i]+si*a[i+2],zz=co*a[i+2]-si*a[i];
     let X=x+(xx*cr-sr*a[i+1])*scale,Y=y+(xx*sr+cr*a[i+1])*scale,Z=z+zz*scale;
     let depth=Z*C-Y*S,t=Z*S+Y*C;
     if(depth<=.18){skip=true;break}
     let inv=1/depth;
     V[j]=(O+(X*A-t*B)*F*inv)*D;V[j+1]=(P-(t*A+X*B)*F*inv)*D;V[j+2]=inv;
     let nx=co*a[i+6]+si*a[i+8],ny=a[i+7],nz=co*a[i+8]-si*a[i+6];
     let lit=Math.max(0,(nx*cr-ny*sr)*.772+(ny*cr+nx*sr)*.57+nz*.277);
     let l=1+m.lit*(-.367+lit*.53+ny*.12),edge=(1-Math.abs(nz))**3*m.lit;
     let fog=clamp((depth-far*.155)/(far*.845),0,1);fog=fog*fog*(3-2*fog)*.86;
     let q=Math.max(0,-ny)*fire;
     V[j+3]=255*Math.min(1,(a[i+3]*l+(.25*lit+.1)*edge+q)*(1-fog)+fog*air[0]);
     V[j+4]=255*Math.min(1,(a[i+4]*l+(.169*lit+.03)*edge+q*.37)*(1-fog)+fog*air[1]);
     V[j+5]=255*Math.min(1,(a[i+5]*(l+.044*m.lit)+(.11*lit+.006)*edge+q*.045)*(1-fog)+fog*air[2]);
    }
    if(!skip)raster();
   }
  }
 }
 const V=new Float32Array(18);
 let image,pixels,depths,pw,ph;
 function raster(){
  const ax=V[0],ay=V[1],bx=V[6],by=V[7],cx=V[12],cy=V[13];
  const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(pw-1,Math.ceil(Math.max(ax,bx,cx))),
        y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(ph-1,Math.ceil(Math.max(ay,by,cy)));
  if(x0>x1||y0>y1)return;
  const xx=bx-ax,xy=by-ay,yx=cx-ax,yy=cy-ay,det=xx*yy-xy*yx;
  if(Math.abs(det)<.00001)return;
  const iu=yy/det,iv=-xy/det,ju=-yx/det,jv=xx/det;
  let u0=(x0+.5-ax)*iu+(y0+.5-ay)*ju,v0=(x0+.5-ax)*iv+(y0+.5-ay)*jv;
  for(let j=y0;j<=y1;j++,u0+=ju,v0+=jv){
   let u=u0,v=v0,at=j*pw+x0;
   for(let i=x0;i<=x1;i++,u+=iu,v+=iv,at++){
    let w=1-u-v;
    if(u<0||v<0||w<0)continue;
    let z=w*V[2]+u*V[8]+v*V[14];
    if(z<=depths[at])continue;
    depths[at]=z;
    let R=w*V[3]+u*V[9]+v*V[15],G=w*V[4]+u*V[10]+v*V[16],B=w*V[5]+u*V[11]+v*V[17];
    pixels[at]=0xff000000|(B<<16)|(G<<8)|(R|0)
   }
  }
 }
 function end(){if(!gl)ctx.putImageData(image,0,0)}
 return {models,islands,resize,begin,draw,project,end,hardware:!!gl}
};
