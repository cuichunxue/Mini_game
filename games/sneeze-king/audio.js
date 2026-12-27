let ac,vol,sample,air,inlet,wind
let mute=false
function envelope(node,peak,t,d,attack=.01){
 const a=ac.createGain();a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(peak,t+attack);a.gain.exponentialRampToValueAtTime(.0001,t+d)
 node.connect(a);a.connect(vol);return a
}
export function initSound(){
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)()
   vol=ac.createGain();vol.connect(ac.destination);vol.gain.value=mute?0:.62
   sample=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);let buf=sample.getChannelData(0)
   for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
   wind=ac.createBufferSource();wind.buffer=sample;wind.loop=true
   air=ac.createGain();air.gain.value=0;inlet=ac.createBiquadFilter();inlet.type='lowpass';inlet.frequency.value=590
   wind.connect(inlet);inlet.connect(air);air.connect(vol);wind.start()
  }
  if(ac.state!=='running')ac.resume()
 }catch{}
}
export function soundToggle(){
 mute=!mute;initSound();if(vol)vol.gain.value=mute?0:.62
 tone(440,880,.21,.24);return mute
}
export function rush(value,q=0){
 if(!air)return
 air.gain.setTargetAtTime(value*.39+q*.27,ac.currentTime,.05)
 inlet.frequency.setTargetAtTime(250+value*1950+q*4370,ac.currentTime,.1)
}
function tone(low,high,d,p,delay=0,type='sine'){
 if(!ac)return
 let osc=ac.createOscillator(),t=ac.currentTime+delay;osc.type=type;osc.frequency.setValueAtTime(low,t);osc.frequency.exponentialRampToValueAtTime(high,t+d)
 envelope(osc,p,t,d);osc.start(t);osc.stop(t+d+.02)
}
function hiss(low,high,d,p,delay=0){
 if(!ac)return
 let f=ac.createBiquadFilter(),n=ac.createBufferSource(),t=ac.currentTime+delay
 n.buffer=sample;f.type='bandpass';f.frequency.setValueAtTime(low,t);f.frequency.exponentialRampToValueAtTime(high,t+d)
 n.connect(f);envelope(f,p,t,d,.022);n.start(t);n.stop(t+d)
}
export function sound(kind){
 if(!ac||mute)return
 if(kind==='sneeze'||kind==='boost'){
  tone(410,172,.31,.26,0,'triangle');tone(803,236,.24,.095,.014,'sawtooth');hiss(5800,470,.58,1.44,.06);hiss(3800,880,.8,.73,.1);tone(146,34,.62,.71,.09)
 }else if(kind==='charge'){tone(173,460,.32,.19,0,'triangle');hiss(550,2222,.55,.25)}
 else if(kind==='tick')tone(630,874,.091,.14)
 else if(kind==='perfect'){tone(988,988,.29,.29);tone(1480,1480,.3,.23,.075)}
 else if(kind==='sonic'){hiss(2800,120,.84,1.62);tone(141,33,.98,.64);tone(73,32,.54,.62,.1)}
 else if(kind==='crash'){hiss(2320,190,.32,.83);tone(150,45,.24,.36);tone(722,936,.1,.09,.05)}
 else if(kind==='pierce'){hiss(1500,90,.75,1.35);hiss(6200,2400,.34,.5,.03);tone(118,29,.6,.72);tone(64,27,.8,.5,.16);hiss(420,70,1.1,.8,.45)}
 else if(kind==='water'){hiss(605,4620,.42,.92);hiss(3300,321,.55,.9,.18)}
 else if(kind==='bounce'||kind==='land'){tone(87,444,.29,.33,0,'triangle');hiss(1210,179,.26,.51)}
 else if(kind==='end') [523,659,784,1046].forEach((f,i)=>tone(f,f,.48,.23,i*.105,'triangle'))
}
