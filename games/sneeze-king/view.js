import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {cap,V,S,skyTree} from './world.js'
import {isBuilding} from './physics.js'
import {textures,sky,facades,ready,leaves} from './surfaces.js'
const tau=Math.PI*2,{sin,cos,floor,min,max,abs}=Math
const $=id=>document.getElementById(id)
const facade=p=>p.kind==='glass'||p.kind==='shop'||p.kind==='home'
const getImg=file=>{let im=new Image();im.src='sprites/'+file+'.webp';return im}
const flights=Array.from({length:8},(_,i)=>getImg('f'+i))
export class View{
 constructor(){
  this.sky=$('sky').getContext('2d');this.soft=$('soft').getContext('2d',{willReadFrequently:true})
  this.camera=new T.PerspectiveCamera(70,1,.25,2450);this.look=new V();this.batch=[];this.ground=[]
  let gl=$('city').getContext('webgl2',{alpha:true,antialias:true})
  if(gl)try{this.gpu=new GPU(gl)}catch(err){console.warn(err)}
  ready.then(()=>{this.patterns={}})
  this.frustum=new T.Frustum();this.projection=new T.Matrix4()
  this.scale=1;this.resize()
 }
 resize(){
  this.w=innerWidth;this.h=innerHeight
  const pixelLimit=this.gpu?1660:1100
  this.dpr=min(devicePixelRatio,this.gpu?1.55:1.18,pixelLimit/Math.max(innerWidth,innerHeight))*this.scale
  for(let c of [this.sky,this.soft]){
   c.canvas.width=Math.ceil(this.w*this.dpr);c.canvas.height=Math.ceil(this.h*this.dpr);c.setTransform(this.dpr,0,0,this.dpr,0,0)
  }
  if(this.gpu){this.gpu.ren.setPixelRatio(this.dpr);this.gpu.ren.setSize(this.w,this.h,false)}
 }
 background(yaw,horizon,focus,time){
  const {w,h}=this, c=this.gpu?this.sky:this.soft
  const width=focus*Math.PI, height=max(width/3,horizon)
  const offset=(yaw-time*.0012)*focus
  const left=w*.5-width*.5-offset
  const tile=Math.floor(-left/width)
  c.fillStyle='#176dc5';c.fillRect(0,0,w,h)
  if(sky.naturalWidth&&horizon>0) {
   for(let n=tile;left+n*width<w;n++){
    c.save()
    c.translate(left+n*width+(n%2?width:0),horizon)
    if(n%2)c.scale(-1,1)
    c.drawImage(sky,0,-height,width+1,height+1)
    c.restore()
   }
  }
  if(horizon>h+focus*.24)return
  const land=c.createLinearGradient(0,horizon,0,horizon+h*.42)
  land.addColorStop(0,'#c7def0');land.addColorStop(1,'#899eaf')
  c.fillStyle=land;c.fillRect(0,horizon,w,h-horizon)
  // Layers of city haze fill the skyline beyond the simulated neighbourhood.
  for(let j=0;j<2;j++){
   c.fillStyle=j?'#acc5dc':'#bbd2e4'
   const step=tau/400
   const limit=Math.atan(w*.5/focus)+step
   for(let i=floor((yaw-limit)/step);i<(yaw+limit)/step;i++){
    const x=w*.5+Math.tan(i*step-yaw)*focus
    const right=w*.5+Math.tan((i+1)*step-yaw)*focus
    const index=(i%400+400)%400
    const sample=sin(index*17.493+j*35.667)*43758.5453
    const ht=focus*(.014+.058*(sample-floor(sample))**2)*(j?.62:1)
    c.fillRect(x,horizon-ht,right-x+.6,ht+1)
   }
  }
 }
 draw(g,orbit){
  const {camera:cam,w,h,soft:c,batch,ground}=this,p=g.p,v=g.v
  let speed=v.length(),fov=(w<h?76:67)+min(12,speed*.016)+g.zoom*9
  // はね返りで向きが急に変わっても、カメラは滑らかに回り込む
  const gap=Math.atan2(sin(g.yaw-(this.camYaw??g.yaw)),cos(g.yaw-(this.camYaw??g.yaw))),dtc=g.time<this.camTime?9:g.time-(this.camTime??g.time)
  this.camYaw=dtc>1?g.yaw:g.yaw-gap*Math.exp(-dtc*(abs(gap)<.12?30:7));this.camTime=g.time
  const a=this.camYaw+orbit.x,cs=cos(a),sn=sin(a)
  const lift=cap(g.pitch*.42,-.55,.37),down=cap(.17+min(.33,p.y/710)-lift+orbit.y,-.88,1.24)
  const range=(g.slide?9.8:15.2)*(w<h?1.23:1)
  let shak=g.hit*.47+g.zoom*.16
  let camY=max(2.7,p.y+range*sin(down+.166)),r=range*cos(down+.166)
  cam.position.set(p.x-sn*r+shak*sin(g.time*146),camY+shak*cos(g.time*166),p.z+cs*r)
  // カメラが建物の中に入らないよう、手前で止める
  let near=1
  const cx=-sn*r,cy=camY-p.y,cz=cs*r
  g.map.neighborhood(p,1,t=>{for(const o of t.items){
   if(!isBuilding(o)||g.map.gone.has(o.id)||abs(o.x-p.x)>o.w*.5+30||abs(o.z-p.z)>o.l*.5+30)continue
   let lo=0,hi=1,ok=true
   for(const [s,d,c,e] of [[p.x,cx,o.x,o.w*.5+.9],[p.y,cy,o.y,o.h*.5+.9],[p.z,cz,o.z,o.l*.5+.9]]){
    if(abs(d)<1e-6){if(abs(s-c)>e)ok=false;continue}
    let u=(c-e-s)/d,w2=(c+e-s)/d;if(u>w2)[u,w2]=[w2,u]
    lo=max(lo,u);hi=min(hi,w2)
   }
   if(ok&&lo<=hi&&lo>0)near=min(near,lo)
  }})
  this.near=near<(this.near??1)?near:min(near,(this.near??1)+.03)
  if(this.near<1){const k=max(.4,this.near);r*=k;camY=p.y+(camY-p.y)*k+(1-k)*7;cam.position.set(p.x-sn*r,camY,p.z+cs*r)}
  const angle=Math.atan2(camY-p.y,r)-.166
  this.look.set(cam.position.x+sn*cos(angle),cam.position.y-sin(angle),cam.position.z-cs*cos(angle))
  cam.fov=fov;cam.aspect=w/h;cam.updateProjectionMatrix();cam.lookAt(this.look);cam.updateMatrixWorld()
  let f=h*.5/Math.tan(fov*Math.PI/360)
  this.background(a,h*.5-f*Math.tan(angle),f,g.time)
  if(this.gpu)c.clearRect(0,0,w,h)
  batch.length=ground.length=0
  const far=this.gpu?1690:920+240*this.scale,depthLimit=this.gpu?15:10
  this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const planes=this.frustum.planes
  function visible(x,y,z,rx,ry,rz) {
   for(let k=0;k<6;k++){
    const {normal:n,constant}=planes[k]
    if(x*n.x+y*n.y+z*n.z+constant+rx*abs(n.x)+ry*abs(n.y)+rz*abs(n.z)<0)return false
   }
   return true
  }
  const elements=cam.matrixWorldInverse.elements
  g.map.refresh(p)
  function includeTile(x,z){
   const verticalRange=x===skyTree.i*S&&z===skyTree.j*S?490:185
   const dx=x-cam.position.x,dz=z-cam.position.z
   return dx*dx+dz*dz<(far+100)**2&&visible(x,155,z,81,verticalRange,81)
  }
  if(this.gpu)for(const d of g.dust){if((d.x-cam.position.x)**2+(d.y-cam.position.y)**2+(d.z-cam.position.z)**2<130)continue;const k=d.t/d.life,s=2*d.r*(k<.25?.4+k*2.4:1.33*(1-k));batch.push({kind:'dust',x:d.x,y:d.y,z:d.z,w:s,h:s,l:s,color:d.color,depth:9e9})}
  for(const b of g.broken.values()){
   const dx=b.o.x-cam.position.x,dz=b.o.z-cam.position.z,far2=dx*dx+dz*dz
   if(far2>far*far)continue
   const depthOf=q=>-(elements[2]*q.x+elements[6]*q.y+elements[10]*q.z+elements[14])
   for(const q of b.stump){if(q.detail&&far2>250000)continue;if(abs(q.y-cam.position.y)<q.h*.5&&abs(q.x-cam.position.x)<q.w*.5+.4&&abs(q.z-cam.position.z)<q.l*.5+.4)continue;q.depth=depthOf(q);batch.push(q)}
   for(const q of b.upper){
    const v2=(this.tmp??=new V()).set(q.x-b.o.x,q.y-b.high,q.z-b.o.z).applyQuaternion(b.q)
    const m={...q,x:b.o.x+v2.x,y:b.high+v2.y-b.drop,z:b.o.z+v2.z,rotation:b.q,fall:true}
    if(abs(m.y-cam.position.y)<m.h*.5+1&&abs(m.x-cam.position.x)<m.w*.5+1&&abs(m.z-cam.position.z)<m.l*.5+1)continue
    m.depth=depthOf(m);batch.push(m)
   }
  }
  g.map.neighborhood(p,depthLimit,t=>{
   const x=t.x-cam.position.x,z=t.z-cam.position.z
   const dst=x*x+z*z
   const detail=this.gpu?1:.72*this.scale
   const lod=dst<(220*detail)**2?2:dst<(550*detail)**2?1:0
   if(visible(t.x,0,t.z,61,1,61))ground.push(...t.land)
   const candidates=lod===2?t.parts:lod===1?t.medium:t.coarse
   for(const b of candidates){
    const host=b.owner||b
    if(b.hidden||g.map.gone.has(host.id))continue
    if(facade(host)&&abs(host.x-cam.position.x)<host.w*.5+.7&&abs(host.z-cam.position.z)<host.l*.5+.7&&abs(host.y-cam.position.y)<host.h*.5+.7)continue
    if(!this.gpu&&b.detail===2&&dst>125*125)continue
    const margin=b.span||0
    if(!visible(b.x,b.y,b.z,(b.w+margin)*.5,b.h*.5,(b.l+margin)*.5))continue
    if(!margin&&abs(b.y-cam.position.y)<b.h*.5&&abs(b.x-cam.position.x)<b.w*.5+.4&&abs(b.z-cam.position.z)<b.l*.5+.4)continue
    b.depth=-(elements[2]*b.x+elements[6]*b.y+elements[10]*b.z+elements[14])
    batch.push(b)
   }
  },g.time,includeTile)
  for(let b of g.pool)if(b.alive>0&&(b.x-cam.position.x)**2+(b.y-cam.position.y)**2+(b.z-cam.position.z)**2>64){b.depth=(b.x-cam.position.x)*sn-(b.z-cam.position.z)*cs;batch.push(b)}
  if(this.gpu){
   try{this.gpu.draw(cam,ground,batch,g)}
   catch(err){console.warn('Software rendering',err);this.gpu=null;$('city').style.display='none';this.paint(cam,f,far)}
  }else this.paint(cam,f,far)
  if(!this.gpu?.model){
   let xy=p.clone().project(cam),frame=g.hit>.25?0:floor(g.time*12)%8,im=flights[frame]
   c.save();c.translate((xy.x+1)*.5*w,(1-xy.y)*.5*h)
   let size=5.56*f/range*1.22
   c.rotate(g.slide?Math.PI*.48+Math.min(1.6,g.slide)*tau:g.roll+g.tilt*.46)
   if(im.complete&&im.naturalWidth)c.drawImage(im,-size/2,-size/2,size,size)
   else c.drawImage($('face'),-size/2,-size/2,size,size)
   c.restore()
  }
 }
 // Software projection of the same geometry, including near-plane clipping.
 paint(cam,f,far){
  const {soft:c,w,h,batch,ground}=this,m=cam.matrixWorldInverse.elements
  function point(x,y,z){
   const d=-(m[2]*x+m[6]*y+m[10]*z+m[14])
   return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],d]
  }
  const patterns=this.patterns??={}
  const tr=new DOMMatrix()
  function pattern(key,pixels){
   let levels=patterns[key]
   if(!levels){
    const source=textures[key]
    levels=patterns[key]=[[source,c.createPattern(source,'repeat')]]
    let image=source
    while(image.width>16){
     const scaled=document.createElement('canvas')
     scaled.width=image.width/2;scaled.height=max(1,image.height/2)
     scaled.getContext('2d').drawImage(image,0,0,scaled.width,scaled.height)
     levels.push([scaled,c.createPattern(scaled,'repeat')])
     image=scaled
    }
   }
   const level=floor(Math.log2(levels[0][0].width/max(pixels,1))+.15)
   return levels[cap(level,0,levels.length-1)]
  }
  const average={glass:'#5a91b8',office:'#9faeba',flats:'#aeaba8',brick:'#a08278',street:'#96969a'}
  const mid=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5]
  // Subdivide along the steepest depth gradient. Small distant faces need one affine pass.
  function poly(pts,color,shade=1,key=null,du=1,dv=1,u=0,v=0,level=0){
   const [a,b,d,e]=pts
   const low=min(a[2],b[2],d[2],e[2]),high=max(a[2],b[2],d[2],e[2])
   if(high<.35)return
   if(key&&low<340&&high-low>.25*max(low,5)&&level<5){
    if(abs(b[2]-a[2])>abs(e[2]-a[2])){
     const ab=mid(a,b),ed=mid(e,d)
     poly([a,ab,ed,e],color,shade,key,du*.5,dv,u,v,level+1)
     poly([ab,b,d,ed],color,shade,key,du*.5,dv,u+du*.5,v,level+1)
    }else{
     const ae=mid(a,e),bd=mid(b,d)
     poly([a,b,bd,ae],color,shade,key,du,dv*.5,u,v,level+1)
     poly([ae,bd,d,e],color,shade,key,du,dv*.5,u,v+dv*.5,level+1)
    }
    return
   }
   const points=[]
   let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
   function project(x,y,z){
    const px=w*.5+f*x/z,py=h*.5-f*y/z
    left=min(px,left);right=max(px,right);top=min(py,top);bottom=max(py,bottom)
    points.push([px,py])
   }
   for(let i=0;i<4;i++){
    const p=pts[i],q=pts[(i+1)%4]
    if(p[2]>=.35)project(...p)
    if((p[2]>=.35)!==(q[2]>=.35)){
     const t=(.35-p[2])/(q[2]-p[2])
     project(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,.35)
    }
   }
   if(left>w||right<0||top>h||bottom<0||right-left<.25||bottom-top<.25)return
   c.beginPath();c.moveTo(...points[0])
   for(let k=1;k<points.length;k++)c.lineTo(...points[k])
   c.closePath()
   let fill=average[key]||color
   if(key&&low>=.35&&low<far*.73&&right-left>4&&bottom-top>3){
    const [image,pat]=pattern(key,max((right-left)/du,(bottom-top)/dv))
    const [p,q,r,s]=points,sw=image.width*du,sh=image.height*dv
    tr.a=(q[0]-p[0]+r[0]-s[0])/(2*sw)
    tr.b=(q[1]-p[1]+r[1]-s[1])/(2*sw)
    tr.c=(s[0]-p[0]+r[0]-q[0])/(2*sh)
    tr.d=(s[1]-p[1]+r[1]-q[1])/(2*sh)
    const ox=u*image.width+sw*.5,oy=v*image.height+sh*.5
    tr.e=(p[0]+q[0]+r[0]+s[0])*.25-tr.a*ox-tr.c*oy
    tr.f=(p[1]+q[1]+r[1]+s[1])*.25-tr.b*ox-tr.d*oy
    pat.setTransform(tr);fill=pat
   }
   c.fillStyle=fill;c.fill()
   if(shade<.99){c.fillStyle='rgba(19,39,67,'+(1-shade)+')';c.fill()}
   if(key&&low>220){
    c.fillStyle='rgba(188,216,239,'+min(.96,(low-220)/(far-220))+')'
    c.fill()
   }
  }
  // With no camera roll, a horizontal strip intersects the road at constant depth.
  // Project each strip directly so the lane markings stay continuous under the player.
  const cp=cam.position
  const cameraWorld=cam.matrixWorld.elements
  const step=1/this.dpr
  const rowHeight=step*(this.scale<.85?3:2)
  const horizon=h*.5-f*cameraWorld[9]/cameraWorld[5]
  const firstRow=Math.max(0,Math.ceil(horizon/rowHeight))*rowHeight
  for(let row=firstRow;row<h;row+=rowHeight){
   const vertical=(h*.5-row-rowHeight*.5)/f
   const depth=cp.y/(cameraWorld[9]-vertical*cameraWorld[5])
   if(depth<=0||depth>far)continue
   const worldX=cp.x+depth*(vertical*cameraWorld[4]-cameraWorld[8])+60
   const worldZ=cp.z+depth*(vertical*cameraWorld[6]-cameraWorld[10])+60
   const [image,pat]=pattern('street',120*f/depth)
   const unit=120*f/(image.width*depth)
   tr.a=cameraWorld[0]*unit;tr.c=cameraWorld[2]*unit
   tr.b=-tr.c;tr.d=tr.a
   const u=(worldX%120)*image.width/120,v=(worldZ%120)*image.height/120
   tr.e=w*.5-tr.a*u-tr.c*v
   tr.f=row+rowHeight*.5-tr.b*u-tr.d*v
   pat.setTransform(tr);c.fillStyle=pat
   c.globalAlpha=cap((far-depth)/600,0,1)
   c.fillRect(0,row,w,rowHeight+.02)
  }
  c.globalAlpha=1
  for(let o of ground){
   if(o.texture==='street')continue
   const x=o.x-o.w*.5,X=o.x+o.w*.5,z=o.z-o.l*.5,Z=o.z+o.l*.5,y=o.y+o.h*.5
   poly([point(x,y,z),point(X,y,z),point(X,y,Z),point(x,y,Z)],o.color,1,o.texture)
  }
  for(const o of batch)if(o.depth<560&&(facade(o)||o.kind==='car'||o.kind==='leaf')){
   if(o.kind==='leaf'){
    if(o.owner)continue
    const p=point(o.x+o.h*.34,0,o.z-o.h*.25)
    if(p[2]>1){
     c.fillStyle='#162e3b55';c.beginPath()
     c.ellipse(w*.5+f*p[0]/p[2],h*.5-f*p[1]/p[2],f*o.w*.55/p[2],f*o.w*.34/p[2],-.34,0,tau);c.fill()
    }
    continue
   }
   const x=o.x-o.w/2,X=x+o.w,z=o.z-o.l/2,Z=z+o.l,shift=min(80,o.h)
   poly([point(x,0,Z),point(X,0,Z),point(X+shift*.59,0,z-shift*.51),point(x+shift*.59,0,z-shift*.51)],'#18294b59')
  }
  // Use one depth for the entire shaft and its trim. Hardware handles these with the depth buffer.
  for(const o of batch){
   const anchor=o.owner&&facade(o.owner)?o.owner:o
   const dz=anchor.z-cp.z,dx=anchor.x-cp.x
   o.distance=dx*dx+dz*dz
   o.layer=o.owner?1:0
   if(o.owner&&facade(o.owner)&&o.y>=o.owner.h)o.layer=2
  }
  batch.sort((a,b)=>b.distance-a.distance||a.layer-b.layer||b.depth-a.depth)
  for(let o of batch){
   const host=o.owner
   if(host&&host.kind==='leaf'&&o.kind==='leaf')continue
   if(host&&facade(host)){
    if(o.y>=host.h&&cp.y<host.h&&o.y+o.h/2<host.h+5)continue
    if(o.w>=host.w&&o.l>=host.l&&o.h<1)continue
    if(o.h>=host.h&&abs(cp.x-o.x)>abs(cp.x-host.x)&&abs(cp.z-o.z)>abs(cp.z-host.z))continue
    if(o.texture?.startsWith('sign')&&o.y<host.h){
     if(o.w<1&&(cp.x-o.x)*(o.x-host.x)<0)continue
     if(o.l<1&&(cp.z-o.z)*(o.z-host.z)<0)continue
    }
   }
   const dx=o.w*.5,dz=o.l*.5,x=o.x-dx,X=o.x+dx,y=o.y-o.h*.5,Y=o.y+o.h*.5,z=o.z-dz,Z=o.z+dz
   c.globalAlpha=cap((far-o.depth)/220,.05,1)
   if(o.kind==='beam'){
    const a=point(o.from.x,o.from.y,o.from.z),b=point(o.to.x,o.to.y,o.to.z)
    if(min(a[2],b[2])<.35)continue
    c.beginPath();c.moveTo(w*.5+f*a[0]/a[2],h*.5-f*a[1]/a[2])
    c.lineTo(w*.5+f*b[0]/b[2],h*.5-f*b[1]/b[2])
    c.lineWidth=max(.65,f*o.w/o.depth);c.strokeStyle=o.color;c.stroke()
   }else if(o.kind==='leaf'||o.kind==='hill'){
    const a=point(o.x,o.y,o.z);if(a[2]<2)continue
    const cx=w*.5+f*a[0]/a[2],cy=h*.5-f*a[1]/a[2],sz=f*dx/a[2],ht=sz*o.h/o.w
    if(o.kind==='leaf')c.drawImage(leaves[abs(Math.floor(o.x+o.z))%3],cx-sz,cy-ht,sz*2,ht*2)
    else{c.fillStyle=o.color;c.beginPath();c.ellipse(cx,cy,sz,ht,0,0,tau);c.fill()}
   }else{
    const l=point(x,Y,z),r=point(X,Y,z),s=point(X,Y,Z),t=point(x,Y,Z)
    const a=point(x,y,z),b=point(X,y,z),d=point(X,y,Z),e=point(x,y,Z)
    function wall(pts,shade,width){
     const sheet=facades[o.texture]
     const du=sheet?max(1,Math.round(width/sheet[4])):1
     const dv=sheet?max(.25,Math.round(o.h/3.65)/sheet[5]):1
     poly(pts,o.color,shade,width<1?null:o.texture,du,dv)
    }
    if(cp.x<x)wall([l,t,e,a],.85,o.l);else if(cp.x>X)wall([s,r,b,d],.61,o.l)
    if(cp.z<z)wall([r,l,a,b],.74,o.w);else if(cp.z>Z)wall([t,s,d,e],1,o.w)
    if(cp.y>Y&&!(host&&facade(host)&&Y<host.h&&o.texture==='shopfront'))poly([l,r,s,t],o.color,1,o.roof)
    else if(cp.y<y&&!(host&&facade(host)))poly([a,b,d,e],o.color,.54)
   }
  }
  c.globalAlpha=1
 }
}
// A façade repeats in metres, independently on the two axes of the building.
// Roofs use a separate UV scale so the ventilation layout spans the entire floor.
function buildingMaterial(key,map,roof) {
 const material=new T.MeshLambertMaterial({map})
 const [,,,,width,floors]=facades[key]
 material.customProgramCacheKey=()=>'building-'+key
 material.onBeforeCompile=shader=>{
  shader.uniforms.rooftop={value:roof}
  shader.vertexShader='varying vec3 wall;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    float span = abs(normal.x)>.5 ? length(instanceMatrix[2].xyz) : length(instanceMatrix[0].xyz);
    float floors = floor(length(instanceMatrix[1].xyz)/3.65+.5);
    wall = vec3(uv, normal.y);
    if(abs(normal.y)<.5){
      vMapUv *= vec2(max(1.,floor(span/${width}.0+.5)), max(.25,floors/${floors}.0));
    }`)
  shader.fragmentShader='varying vec3 wall; uniform sampler2D rooftop;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    if(abs(wall.z)>.5){
     diffuseColor *= texture2D(rooftop,wall.xy);
    }else{
     vec3 surface = texture2D(map,vMapUv).rgb;
     float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
     float reflection=(.05+.24*pow(1.-clamp(facing,0.,1.),3.))*smoothstep(.035,.29,surface.b-surface.r);
     vec3 skyTint=mix(vec3(.13,.25,.39),vec3(.61,.83,1.),wall.y);
     diffuseColor.rgb *= mix(surface,skyTint,reflection)*(.73+.27*smoothstep(.0,.26,wall.y));
    }`)
 }
 return material
}
class GPU{
 constructor(context){
  this.ren=new T.WebGLRenderer({canvas:$('city'),context,alpha:true,antialias:true})
  this.scene=new T.Scene();this.scene.fog=new T.Fog(0xc0d8ec,155,1650)
  this.scene.add(new T.HemisphereLight(0xfffaff,0xb7c9ee,1.99))
  const sun=new T.DirectionalLight(0xfff2dd,2.34)
  sun.position.set(-14,23,12);this.scene.add(sun)
  const box=new T.BoxGeometry(1,1,1),white=new T.MeshLambertMaterial()
  this.groups=[]
  const group=(geometry,material,n)=>{
   const a=new T.InstancedMesh(geometry,material,n)
   a.frustumCulled=false
   a.instanceMatrix.setUsage(T.DynamicDrawUsage)
   this.groups.push(a);this.scene.add(a)
   return a
  }
  this.box=group(box,white,16384)
  const maps={}
  for(const [key,source] of Object.entries(textures)) {
   const texture=maps[key]=new T.CanvasTexture(source)
   texture.colorSpace=T.SRGBColorSpace
   texture.wrapS=texture.wrapT=T.RepeatWrapping
   texture.anisotropy=key==='street'?4:2
  }
  ready.then(()=>{for(const key in facades)maps[key].needsUpdate=true})
  this.skins={}
  for(const [key,map] of Object.entries(maps)){
   if(facades[key]){
    this.skins[key]=group(box,buildingMaterial(key,map,maps.roof),4096)
   }else if(key!=='roof'&&key!=='pad'){
    const size=key==='street'?1800:key==='shopfront'?600:256
    this.skins[key]=group(box,new T.MeshLambertMaterial({map}),size)
   }
  }
  this.skins.helipad=group(box,buildingMaterial('glass',maps.glass,maps.pad),1024)
  const crown=new T.IcosahedronGeometry(.5,2)
  const points=crown.attributes.position
  for(let i=0;i<points.count;i++) {
   const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
   const radius=1+.13*sin(19*x)*cos(21*y+16*z)+.08*sin(17*y+12*x)
   points.setXYZ(i,x*radius,y*radius,z*radius)
  }
  crown.computeVertexNormals()
  const foliage=new T.MeshLambertMaterial({vertexColors:true})
  const shades=[]
  for(let i=0;i<points.count;i++){
   const brightness=.79+.32*points.getY(i)+.19*sin(points.getX(i)*41+points.getZ(i)*31)
   shades.push(brightness,brightness,.86*brightness)
  }
  crown.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  this.bush=group(crown,foliage,2400)
  this.shade=group(box,new T.MeshBasicMaterial({color:0x11213c,transparent:true,opacity:.32,depthWrite:false}),2600)
  this.m=new T.Matrix4();this.color=new T.Color()
  new GLTFLoader().load('hero.glb',res=>{
   let a=res.scene;this.bones={}
   a.traverse(n=>{if(n.isBone)this.bones[n.name]={b:n,q:n.quaternion.clone()};if(n.isSkinnedMesh)n.frustumCulled=false})
   this.model=new T.Group();this.model.add(a);a.position.y=-2.05;this.scene.add(this.model)
  },undefined,()=>{})
 }
 draw(cam,land,objects,g){
  const {box,bush,shade,m,color,skins}=this,quat=new T.Quaternion()
  const size=new V()
  for(const group of this.groups)group.count=0
  function put(group,x,y,z,w,h,l,c,rot){
   if(group.count>=group.instanceMatrix.count)return
   if(rot)m.makeRotationFromQuaternion(quat.copy(rot)).scale(size.set(w,h,l))
   else m.makeScale(w,h,l)
   m.setPosition(x,y,z);group.setMatrixAt(group.count,m)
   if(c)group.setColorAt(group.count,color.set(c))
   group.count++
  }
  for(const o of land)put(skins[o.texture]||box,o.x,o.y,o.z,o.w,o.h,o.l,o.texture?'#ffffff':o.color)
  for(const o of objects){
   const leaf=o.kind==='leaf'||o.kind==='hill'||o.kind==='dust',building=facade(o)
   const group=o.roof==='pad'?skins.helipad:skins[o.texture]||(leaf?bush:box)
   put(group,o.x,o.y,o.z,o.w,o.h,o.l,o.texture&&!building?'#ffffff':o.color,o.b?o.b.rotation():o.rotation)
   if(o.depth<780&&!o.fall&&(leaf&&!o.owner||building||o.kind==='car'||o.kind==='bridge')&&shade.count<shade.instanceMatrix.count){
    const h=min(o.h,80),dx=h*.59,dz=-h*.51
    m.set(o.w,dx,0,o.x+dx/2,0,.018,0,.23,0,dz,o.l,o.z+dz/2,0,0,0,1)
    shade.setMatrixAt(shade.count++,m)
   }
  }
  for(const group of this.groups){
   group.visible=group.count>0
   if(!group.visible)continue
   for(const attr of [group.instanceMatrix,group.instanceColor]){
    if(!attr)continue
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,group.count*attr.itemSize)
    attr.needsUpdate=true
   }
  }
  if(this.model){
   this.model.position.copy(g.p);this.model.rotation.order='YXZ'
   let noseYaw=-g.yaw,nosePitch=-.36+g.pitch*.68
   if(g.exhaust&&g.shock>0){
    let facing=Math.atan2(g.exhaust.x,g.exhaust.z)
    noseYaw+=Math.atan2(sin(facing+g.yaw),cos(facing+g.yaw))*g.shock
    nosePitch+=(Math.asin(-g.exhaust.y)-nosePitch)*g.shock
   }
   this.model.rotation.set(nosePitch,noseYaw,-g.roll-g.tilt*.48,'YXZ')
   this.model.scale.setScalar(g.slide?.82:1.3)
   let t=g.time
   const pose=(n,x,y,z)=>{
    let j=this.bones[n]
    if(!j)return
    j.b.quaternion.copy(j.q).multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)))
   }
   for(let s of [-1,1]){
    let n=s>0?'R':'L'
    pose('Arm'+n,.36,0,s*(.4+.27*sin(13*t)+g.hit*.4))
    pose('Elbow'+n,-.26*cos(t*15),0,-s*.32)
    pose('Thigh'+n,-.41+s*.44*sin(t*10),0,s*.14)
    pose('Knee'+n,.51-.24*s*sin(t*10),0,0)
   }
   pose('Head',.36-g.shock*.36,g.tilt*.47,.16*sin(t*5)+g.hit*.5)
   pose('Hair',sin(35*t)*.09,0,cos(t*21)*.077);pose('Cape',sin(t*27)*.22,-.21,-.25+sin(24*t)*.31)
   if(this.bones.Nose)this.bones.Nose.b.scale.setScalar(1+g.shock*.2+g.hit*.19)
   if(this.bones.Jaw)this.bones.Jaw.b.scale.setScalar(1+g.shock*.29+g.hit*.44)
   if(g.slide){
    this.model.quaternion.copy(g.doll[0].b.rotation())
    this.model.position.y+=.32
    for(let part of g.doll.slice(1)){
     let j=this.bones[part.n]
     if(!j)continue
     const diff=this.model.quaternion.clone().invert().multiply(quat.copy(part.b.rotation()))
     j.b.quaternion.slerp(j.q.clone().multiply(diff),part.n==='Head'?.23:.66)
    }
   }
  }
  this.ren.render(this.scene,cam)
 }
}
