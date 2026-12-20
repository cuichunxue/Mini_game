// 120 Hz, distances in metres. Angles are normalized against the fall threshold.
(function(scope){
'use strict'
const limit = (v,lo,hi)=>Math.max(lo,Math.min(hi,v))
class Slide{
 constructor(seed){
  this.seed=seed;this.d=0;this.time=0;this.angle=0;this.rate=0;this.v=18;this.top=18;this.x=0;this.side=0;this.danger=0;this.ceiling=0;this.wind=0;this.warn=0;this.ended='';this.saves=0;this.risk=false;this.perfect=0;this.first=seed>.5?1:-1
  this.gusts=[160,264,371,464,537,624,697,765,830,883,942].map((at,i)=>({at,dir:([1,-1,-1,1,-1,1,1,-1,1,-1,1][i]*this.first)*(i>=4&&seed>.27&&seed<.78?-1:1),len:[27,28,29,26,31,32,29,32,26,23,31][i],force:2.1+i*.18}))
 }
 tick(dt,dir){
  if(this.ended)return
  const t=this.time+=dt,p=this.d/1000
  this.v=18+15*(1-Math.exp(-t*1.8))+23*p+5*this.perfect
  this.top=Math.max(this.v,this.top)
  this.d=Math.min(1000,this.d+this.v*dt)
  const g=this.gusts.find(q=>q.at+q.len>=this.d)
  this.warn=g&&g.at-this.d<Math.min(this.v*.96,41)?g.dir:0
  this.wind=g&&this.d>=g.at?g.dir*g.force*(.74+.5*Math.sin(Math.PI*(this.d-g.at)/g.len)):0
  const noise=(.64+.93*p)*Math.sin(t*(1.74+p*.19)+this.seed*5)+(.35+.72*p)*Math.sin(t*3.76+3.5*this.seed)
  const disturb=this.first*(t<4?.41:0)+noise*Math.min(1,t*.25)+this.wind
  this.rate+=dt*((1.68+p*1.34)*this.angle+dir*6.85+disturb-3.32*this.rate)
  this.angle+=this.rate*dt
  if(Math.abs(this.angle)>1.08){this.angle=Math.sign(this.angle)*1.08;this.rate*=.7}
  this.side+=(this.angle*1.7+dir*.27-this.side*1.9-this.x*.88)*dt
  this.x=limit(this.x+this.side*dt,-1.8,1.8)
  const a=Math.abs(this.angle)
  this.perfect=limit(this.perfect+dt*(a<.24?.33:-.8),0,1)
  if(a>.73)this.risk=true
  if(this.risk&&a<.26){this.risk=false;this.saves++}
  this.danger=limit(this.danger+(a>=.98?dt:-dt*2),0,.6)
  if(this.d>=1000)this.ended='goal'
  else if(this.danger>=.44-.16*p)this.ended='fall'
 }
}
scope.Slide=Slide
})(globalThis)
