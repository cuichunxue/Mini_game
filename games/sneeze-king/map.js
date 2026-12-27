// 右上の地図。進む向きが上。灰＝今の速さで突き破れる建物、赤＝はね返される建物
import {S,zone,skyTree} from './world.js'
import {isBuilding,breakSpeed} from './physics.js'
const land=['#cdb48f','#aeb6c2','#b9bfae','#9aa3b4','#a3adbf','#8fbf6b','#4fb0d8','#7fae6d']
const towers=[[1,-4,'#ff4b22'],[skyTree.i,skyTree.j,'#ffffff']]
export class MiniMap{
 constructor(canvas){this.cv=canvas;this.c=canvas.getContext('2d');this.last=-1;this.trail=[]}
 reset(){this.trail=[];this.last=-1;this.yaw=null}
 size(){const r=Math.min(devicePixelRatio,2),w=this.cv.clientWidth||90;if(this.cv.width!==Math.round(w*r))this.cv.width=this.cv.height=Math.round(w*r)}
 draw(g,yaw,now){
  if(now-this.last<.09&&now>=this.last)return
  this.last=now;this.size()
  const {c}=this,W=this.cv.width,p=g.p,v=g.v.length()
  const range=320+Math.min(380,v*.75) // 速いほど広く先まで
  const k=W*.62/range,oy=W*.68
  const tr=this.trail,q=tr[tr.length-1]
  if(!q||Math.hypot(q[0]-p.x,q[1]-p.z)>25){tr.push([p.x,p.z]);if(tr.length>60)tr.shift()}
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#8896aa';c.fillRect(0,0,W,W)
  c.translate(W/2,oy);c.rotate(-yaw);c.scale(k,k);c.translate(-p.x,-p.z)
  const n=Math.ceil(range*1.25/S),ci=Math.round(p.x/S),cj=Math.round(p.z/S)
  for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){
   const x=i*S,z=j*S,d=zone(i,j)
   c.fillStyle=land[d];c.fillRect(x-S/2-.5,z-S/2-.5,S+1,S+1)
   if(d!==6&&d!==7&&d!==0){c.fillStyle='#eef1f5';c.fillRect(x-S/2,z-8,S,16);c.fillRect(x-8,z-S/2,16,S)}
  }
  // 自分の高さより上まである建物だけを描く＝ぶつかる相手
  for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){
   const d=zone(i,j);if(d===6||d===7)continue
   for(const o of g.map.cell(i,j).items){
    if(!isBuilding(o))continue
    const rest=g.broken.get(o.id)
    if((rest?rest.low:o.y+o.h/2)<p.y-4)continue
    c.fillStyle=!rest&&v<breakSpeed(o)?'#e8362a':'#7d889c'
    c.fillRect(o.x-o.w/2-1,o.z-o.l/2-1,o.w+2,o.l+2)
   }
  }
  for(const [i,j,col] of towers){c.fillStyle=col;c.strokeStyle='#0b1d42';c.lineWidth=5/k*W/200;c.beginPath();c.arc(i*S-22,j*S,30,0,7);c.fill();c.stroke()}
  c.strokeStyle='#1557d6';c.globalAlpha=.75;c.lineWidth=3.2/k*W/180;c.lineJoin='round';c.beginPath();for(const [x,z] of tr)c.lineTo(x,z);c.lineTo(p.x,p.z);c.stroke();c.globalAlpha=1
  c.setTransform(1,0,0,1,0,0);c.translate(W/2,oy)
  const u=W/100;c.rotate(g.yaw-yaw);c.beginPath();c.moveTo(0,-9*u);c.lineTo(6.5*u,7*u);c.lineTo(0,3.5*u);c.lineTo(-6.5*u,7*u);c.closePath()
  c.lineWidth=2.4*u;c.strokeStyle='#fff';c.stroke();c.fillStyle='#0b1d42';c.fill()
 }
}
