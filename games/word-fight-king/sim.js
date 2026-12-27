// WORD FIGHT KING ─ 戦闘ルール（描画なしで動く）
// 座標: x=左右 / y=高さ。プレイヤー(0)は左、CPU(1)は右。弾道は「進んだ距離 s」で決まる。
const RULE={
  hp:300, time:60, dist:8.5, mouthX:4.25, mouthY:2.05,
  breathDelay:.5, breathRate:20, exhaustExit:45,
  pgWindow:.15, pgFresh:.2, tapGap:.115, rapidGap:.34,
  chargeStart:.2, chargeSteps:[[.32,'c'],[.7,'d'],[1.1,'e'],[1.6,'f']],
  clashMax:1.3, gap:.62, maxLetters:100
};
// size:文字の高さ v:速度 cost:呼吸 dmg:全文字直撃時の威力 dur:1文字の耐久
const WORDS={
  a:{rows:['あ！'],size:.5,v:24,cost:3,dmg:4,dur:1,k:'S'},
  b:{rows:['バカ！'],size:.56,v:20,cost:7,dmg:6,dur:1,k:'S'},
  c:{rows:['何だ！'],size:.82,v:18,cost:9,dmg:9,dur:2,k:'M'},
  d:{rows:['うるさい！'],size:.94,v:15,cost:14,dmg:13,dur:2,k:'M'},
  e:{rows:['何だ','と！'],size:1.12,v:12,cost:20,dmg:17,dur:3,k:'L'},
  f:{rows:['ふざけ','るな！'],size:1.26,v:9,cost:27,dmg:23,dur:4,k:'L'},
  s:{rows:['ああ','ああ！'],size:1.62,v:7,cost:0,dmg:46,dur:5,k:'X'}
};
for(const k in WORDS){const w=WORDS[k];w.key=k;w.text=w.rows.join('');w.n=[...w.text].length;w.big=w.k==='L'||w.k==='X';w.v*=.86} // 0.86=画面上の縮尺（10m想定の到達時間を保つ）

const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const breathScale=b=>b>60?1:b>20?lerp(.62,1,(b-20)/40):.45;
const breathPower=b=>b>60?1:b>20?lerp(.7,1,(b-20)/40):.35;

class Fighter{
  constructor(side){Object.assign(this,{side,hp:RULE.hp,breath:100,rage:0,aim:0,quiet:9,press:false,pressT:0,charge:null,
    lastTap:-9,lastFire:-9,exhausted:false,combo:0,minHp:RULE.hp,kSmall:0,
    st:{shots:0,letters:0,cancel:0,hit:0,maxDmg:0,pg:0,maxCombo:0,taken:0,big:0}})}
}

class Sim{
  constructor(rand=Math.random){this.rand=rand;this.t=0;this.f=[new Fighter(0),new Fighter(1)];this.letters=[];this.groups=[];
    this.clash=null;this.ev=[];this.id=1;this.over=null;this.lastWord=null}
  emit(type,d){this.ev.push({type,...d})}
  dir(side){return side?-1:1}
  posOf(l){ // 文字の現在位置
    const g=l.g,u=clamp(l.s/RULE.dist,0,1.4),d=this.dir(g.side);
    const spread=clamp(l.s/1.1,0,1)*(u<.76?1:lerp(1,.22,clamp((u-.76)/.24,0,1)));
    l.x=-d*RULE.mouthX+d*l.s;
    l.y=RULE.mouthY+g.lift*Math.min(1,l.s/2)*(1-u)+(g.ty-RULE.mouthY)*u+4*g.arc*u*(1-u)+l.oy*spread;
    l.vis=clamp(.22+l.s/1.15,.2,1);
  }
  // ── 入力（人もCPUも同じ関数を使う）
  press(side){const f=this.f[side];if(this.over)return;
    if(this.clash){f.press=false;this.clash.push[side]+=this.clash.ez&&side?.7:1.6;this.emit('push',{side});return}
    f.press=true;f.pressT=0;this.tap(side)}
  release(side){const f=this.f[side];if(!f.press)return;f.press=false;const k=f.charge;f.charge=null;if(k&&!this.over)this.fire(side,k)}
  tap(side){const f=this.f[side];if(this.t-f.lastFire<RULE.tapGap)return;
    const k=this.t-f.lastTap<RULE.rapidGap?'b':'a';f.lastTap=this.t;this.fire(side,k)}
  special(side){const f=this.f[side];if(this.over||f.rage<100)return false;f.rage=0;f.press=false;f.charge=null;this.fire(side,'s');return true}
  fire(side,key){
    const f=this.f[side],w=WORDS[key],X=w.k==='X';
    if(!X&&(f.exhausted||f.breath<=0)){this.emit('gasp',{side});return null}
    if(this.letters.length+w.n>RULE.maxLetters)return null;
    const sc=X?1:breathScale(f.breath),pw=X?1:breathPower(f.breath);
    f.breath=Math.max(0,f.breath-w.cost);f.quiet=0;
    if(f.breath<=0){f.exhausted=true;this.emit('exhaust',{side})}
    const aim=clamp(f.aim,-1,1),as=w.k==='S'?1:w.k==='M'?.8:X?0:.42,size=w.size*sc;
    const arc=(aim>0?aim*2.1:aim*1.05)*as;
    const g={id:this.id++,side,w,key,size,sc,pw,aim,arc,ty:aim>0?lerp(2.05,2.36,aim):lerp(2.05,1.3,-aim),
      lift:X?.75:w.k==='L'?.32:0,v:w.v,mul:1,born:this.t,alive:w.n,dealt:0,ace:this.rand()<(this.pgSkill||0),solo:this.t-f.lastFire>.45&&f.breath>15,pg:false,back:0};
    f.lastFire=this.t;
    const d=this.dir(side),rows=w.rows.map(r=>[...r]),cols=Math.max(...rows.map(r=>r.length)),pitch=size*1.03,gp=w.big?RULE.gap*sc*(X?.45:1):0;
    rows.forEach((r,ri)=>r.forEach((ch,ci)=>{
      // 左右どちらへ飛んでも画面では左から右に読める順で口から出す
      const lead=side?ci:cols-1-ci;
      const oy=rows.length>1?(ri?-1:1)*(size+gp)/2:(w.k==='M'?((ci%2)?-1:1)*size*.17:0);
      const l={id:this.id++,g,ch,side,ld:lead*pitch,s:-lead*pitch,hp:w.dur,max:w.dur,size,oy,x:0,y:0,vis:.2,px:null,
        spin:(this.rand()-.5)*2,ph:this.rand()*6.28,flash:0};
      this.posOf(l);l.px=l.x;this.letters.push(l);
    }));
    this.groups.push(g);f.st.shots++;f.st.letters+=w.n;if(w.big)f.st.big++;else if(w.k==='S')f.kSmall++;
    this.emit('fire',{side,g,key});return g;
  }
  // 開幕：両者が同時に「何だと！」。記録や息には数えない
  opening(){for(const f of this.f){this.easy=1;const st={...f.st},b=f.breath;f.aim=0;const g=this.fire(f.side,"e");if(g)g.ace=false;f.st=st;f.breath=b;f.lastFire=-9}}
  kill(l,how){if(l.dead)return;l.dead=true;l.g.alive--;this.emit('break',{l,how,x:l.x,y:l.y})}
  cancelBy(side,l,n=1){const f=this.f[side];f.st.cancel+=n;f.combo+=n;f.st.maxCombo=Math.max(f.st.maxCombo,f.combo);f.rage=Math.min(100,f.rage+1*n)}
  remain(l){return (RULE.dist-.3-l.s)/(l.g.v*Math.max(.3,l.g.mul))}
  canGuard(m,e){return !e.g.pg&&m.g.solo&&m.g.w.k!=='X'&&this.t-m.g.born<=RULE.pgFresh&&this.remain(e)<=RULE.pgWindow}
  guard(l,mine){ // PERFECT GUARD: 着弾0.15秒前、直前に撃った一発だけが成立（連打では出ない）
    const g=l.g,sd=mine.g.side,f=this.f[sd];g.pg=true;f.st.pg++;f.rage=Math.min(100,f.rage+15);f.breath=Math.min(100,f.breath+6);
    this.emit('pg',{side:sd,x:l.x,y:l.y,g});
    for(const o of this.letters)if(o.g===g&&!o.dead){o.hp-=g.w.k==='X'?3:99;if(o.hp<=0){this.cancelBy(sd,o);this.kill(o,'pg')}}
    this.kill(mine,'pg');
  }
  hit(l){
    const g=l.g,ti=1-g.side,f=this.f[ti],a=this.f[g.side],dmg=g.w.dmg/g.w.n*g.pw;
    l.dead=true;g.alive--;g.dealt+=dmg;f.hp=Math.max(0,f.hp-dmg);f.minHp=f.hp;f.st.taken+=dmg;f.combo=0;
    f.rage=Math.min(100,f.rage+dmg*.4);a.rage=Math.min(100,a.rage+dmg*.12);
    a.st.hit++;a.st.maxDmg=Math.max(a.st.maxDmg,g.dealt);
    const y=l.y,part=y>2.3?'head':y>1.7?'face':y>1.42?'chest':'belly';
    this.emit('hit',{side:ti,l,dmg,part,x:l.x,y,big:g.w.big,g});
    if(f.hp<=0&&!this.over)this.end(g.side,g);
  }
  end(win,g){this.over={win,ko:!!g,g,t:this.t};this.lastWord=g?g.w.text:null;this.emit(g?'ko':'timeup',{win,g})}
  step(dt){
    this.t+=dt;
    for(const f of this.f){
      if(f.press){f.pressT+=dt;const c=f.pressT-RULE.chargeStart;let k=null;
        if(!f.exhausted)for(const [t,w] of RULE.chargeSteps)if(c>=t&&f.breath>=WORDS[w].cost*.8)k=w;
        if(k&&k!==f.charge)this.emit('charge',{side:f.side,key:k});f.charge=k;f.quiet=0}
      else{f.quiet+=dt;if(f.quiet>RULE.breathDelay)f.breath=Math.min(100,f.breath+RULE.breathRate*dt)}
      if(f.exhausted&&f.breath>=RULE.exhaustExit)f.exhausted=false;
    }
    if(this.clash)this.stepClash(dt);
    const L=this.letters;
    for(const l of L){l.px=l.x;l.s+=(l.g.v*l.g.mul+l.g.back)*dt;this.posOf(l);l.flash=Math.max(0,l.flash-dt*5)}
    const A=[],B=[];for(const l of L)if(!l.dead&&l.s>=0)(l.side?B:A).push(l);
    for(const a of A)for(const b of B){
      if(a.dead)break;if(b.dead)continue;
      const r=(a.size*a.vis+b.size*b.vis)*.42,dx=b.x-a.x,pdx=b.px-a.px;
      if(!(Math.abs(dx)<r||(pdx>0&&dx<0)))continue; // 連続衝突判定：すれ違いも拾う
      const dy=Math.abs(a.y-b.y);
      if(!this.clash&&dx<2&&dy<.8){
        if(this.canGuard(a,b)){this.guard(b,a);continue}
        if(this.canGuard(b,a)&&b.g.ace){this.guard(a,b);continue}
      }
      if(dy>=r*1.0)continue;
      if(a.g.w.big&&b.g.w.big){if(!this.clash)this.startClash(a,b);continue}
      const ah=a.hp,bh=b.hp;a.hp-=bh;b.hp-=ah;a.flash=b.flash=1;
      this.emit('cancel',{x:(a.x+b.x)/2,y:(a.y+b.y)/2,size:Math.max(a.size,b.size)});
      if(b.hp<=0){this.cancelBy(0,b);this.kill(b,'cancel')}
      if(a.hp<=0){this.cancelBy(1,a);this.kill(a,'cancel')}
    }
    if(!this.over)for(const l of L)if(!l.dead&&l.s>=RULE.dist-.3){this.hit(l);if(this.over)break}
    for(const l of L)if(!l.dead&&l.y<l.size*.3&&l.s>1)this.kill(l,'ground');
    for(const l of L)if(l.s>RULE.dist+6)l.dead=true;
    this.letters=L.filter(l=>!l.dead);this.groups=this.groups.filter(g=>g.alive>0);
    if(!this.over&&this.t>=RULE.time){this.t=RULE.time;const [p,c]=this.f;this.over={win:p.hp>=c.hp?0:1,ko:false,t:this.t};this.emit('timeup',{win:this.over.win})}
  }
  startClash(a,b){const ez=this.easy;this.easy=0;this.clash={ez,a:a.g,b:b.g,t:0,push:[0,0],x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    for(const f of this.f){f.press=false;f.charge=null}
    this.emit('clash',{x:this.clash.x,y:this.clash.y})}
  force(g){let s=0;for(const l of this.letters)if(l.g===g&&!l.dead)s+=l.hp*l.size;return s*(g.w.k==='X'?1.5:1)}
  stepClash(dt){
    const c=this.clash;c.t+=dt;
    if(!c.a.alive||!c.b.alive){c.a.mul=c.b.mul=1;c.a.back=c.b.back=0;this.clash=null;return}
    const fa=this.force(c.a)+c.push[0]*2,fb=this.force(c.b)+c.push[1]*2,bias=clamp((fa-fb)/(fa+fb),-1,1);c.bias=bias;
    c.a.mul=c.b.mul=0;c.a.back=bias*2.2;c.b.back=-bias*2.2;c.x+=bias*2.2*dt;c.k=c.t/RULE.clashMax;
    if(c.t>=RULE.clashMax){
      const lose=Math.abs(bias)<.05?[c.a,c.b]:bias>0?[c.b]:[c.a];
      c.a.mul=c.b.mul=1;c.a.back=c.b.back=0;this.clash=null;
      for(const g of lose)for(const l of this.letters)if(l.g===g&&!l.dead){if(l.s<0)l.s=0;this.cancelBy(1-g.side,l);this.kill(l,'clash')}
      for(const g of [c.a,c.b])if(!lose.includes(g))for(const l of this.letters)if(l.g===g)l.hp=Math.max(1,l.hp*.6);
      this.emit('clashEnd',{x:c.x,y:c.y,win:lose.length>1?-1:1-lose[0].side});
    }
  }
}

// ── CPU。見えている情報だけを、反応時間のあとで使う（先読みなし）
const FOES={
  taka:{name:'早口のタカシ',nick:'タカシ',type:'連打型',pg:0.2,react:[.5,.8],guard:.34,err:.42,rest:14,wait:[.45,1],volley:[3,6],gap:.17,chargeP:.14,lv:['c','d'],sup:1.4,mash:3.5},
  gou:{name:'大声のゴウ',nick:'ゴウ',type:'溜め型',pg:0.4,react:[.42,.7],guard:.42,err:.32,rest:18,wait:[.3,.8],volley:[2,4],gap:.18,chargeP:.5,lv:['d','e','f'],sup:.9,mash:6},
  rei:{name:'冷静なレイ',nick:'レイ',type:'防御型',pg:0.75,react:[.3,.5],guard:.72,err:.2,rest:20,wait:[.2,.55],volley:[3,4],gap:.14,chargeP:.28,lv:['c','d','e','f'],sup:.5,mash:6.5}
};
class Brain{
  constructor(sim,side,p){Object.assign(this,{sim,side,p,seen:new Map(),q:[],next:.35,rest:false,holdUntil:0,wantKey:null,supT:0,sawCharge:0,first:true});if(side)sim.pgSkill=p.pg}
  r(a,b){return a+(b-a)*this.sim.rand()}
  do(at,fn){this.q.push({at,fn})}
  shoot(aim){const s=this.sim,me=s.f[this.side];if(me.press||me.exhausted)return;me.aim=aim;s.press(this.side);s.release(this.side)}
  step(dt){
    const s=this.sim,p=this.p,me=s.f[this.side],op=s.f[1-this.side],t=s.t;if(s.over)return;
    if(s.clash){this.mashT=(this.mashT||0)+dt*p.mash;while(this.mashT>1){this.mashT--;s.press(this.side)}return}
    for(const j of this.q.filter(j=>j.at<=t))j.fn();this.q=this.q.filter(j=>j.at>t);
    // 相手の言葉に気づく → 反応時間のあと相殺を試みる
    for(const g of s.groups)if(g.side!==this.side&&!this.seen.has(g.id)){this.seen.set(g.id,t);
      this.spam=Math.max(0,(this.spam||0)-(t-(this.spamT||0))*2.2)+1;this.spamT=t; // 連続攻撃には相殺を優先
      const low=me.breath<18,chance=(low?.3:1)*Math.min(.92,p.guard*(g.w.big?1.35:1)*(this.spam>3?1.5:1));
      if(s.rand()<chance)this.do(t+this.r(...p.react),()=>this.defend(g))}
    if(me.press){if(me.charge===this.wantKey||t>this.holdUntil){s.release(this.side)}return}
    // 溜めに気づいたら小型文字で先制
    if(op.charge){this.sawCharge+=dt;if(this.sawCharge>this.r(...p.react)&&!this.rest&&me.breath>25){this.sawCharge=-1.2;this.volley(3,this.pickAim(),.16)}}else this.sawCharge=Math.min(0,this.sawCharge+dt);
    if(me.rage>=100){this.supT+=dt;if(this.supT>p.sup&&!s.groups.some(g=>g.side===this.side)){this.supT=0;s.special(this.side);this.next=t+1.2;return}}
    if(this.rest){if(me.breath>=this.restTo)this.rest=false;else return}
    if(me.breath<p.rest){this.rest=true;this.restTo=this.r(62,92);return}
    if(t<this.next)return;
    if(this.first){this.first=false;this.volley(2,0,.25);this.next=t+1.5;return}
    let w=this.r(...p.wait);if(op.breath<25)w*=.55;if(me.hp<RULE.hp*.3)w*=.7;
    if(s.rand()<p.chargeP&&!op.charge&&me.breath>45){
      me.aim=this.pickAim()*.8;this.wantKey=p.lv[Math.floor(s.rand()*p.lv.length)];
      const need=RULE.chargeSteps.find(c=>c[1]===this.wantKey)[0]+RULE.chargeStart;this.holdUntil=t+need+.15;s.press(this.side);this.next=t+need+w;
    }else{const n=Math.round(this.r(...p.volley));this.volley(n,this.pickAim(),p.gap);this.next=t+n*p.gap+w}
  }
  pickAim(){const s=this.sim,mine=s.groups.filter(g=>g.side!==this.side),r=s.rand();
    if(mine.some(g=>g.aim>.35))return r<.5?0:-.8;            // 上から来たら正面か下で返す
    if(mine.some(g=>g.aim<-.35))return r<.5?.85:0;
    return r<.42?this.r(-.15,.15):r<.75?this.r(.55,1):this.r(-1,-.55)}
  volley(n,aim,gap){for(let i=0;i<n;i++)this.do(this.sim.t+i*gap,()=>this.shoot(clamp(aim+this.r(-.08,.08),-1,1)))}
  defend(g){if(!g.alive||this.sim.clash)return;const e=this.r(-1,1)*this.p.err,me=this.sim.f[this.side];
    if(g.w.big){const a=this.sim.rand()<.5?.5:-.95;const n=g.w.k==='X'?5:4;for(let i=0;i<n;i++)this.do(this.sim.t+i*.15,()=>g.alive&&this.shoot(clamp((i%2?a:(a>0?-.95:.5))+e*.5,-1,1)));return}
    this.shoot(clamp(g.aim+e,-1,1));if(g.w.k==='M')this.do(this.sim.t+.14,()=>g.alive&&this.shoot(clamp(g.aim+e,-1,1)))}
}
if(typeof module!=='undefined')module.exports={RULE,WORDS,Sim,Brain,FOES,clamp};
