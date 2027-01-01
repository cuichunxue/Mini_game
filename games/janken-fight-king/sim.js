// JANKEN FIGHT KING ─ 戦闘ルール（描画なしで動く）
// 手は 0=グー 1=チョキ 2=パー 3=必殺。u は「出した側 0 → 相手 1」の進み具合
const RULE={hp:360,time:90,reach:4.15,y:1.95,
  lv:[[0,13,1.3],[.4,20,1.36],[.85,29,1.42],[1.35,40,1.5]], // 溜め秒, 威力, 届くまでの秒
  late:.68,god:.84,minT:.5,numb:1.1,ansT:.34,morph:.22,morphCost:20,aiko:[1.25,1.1,1,.9],rev:.26,gear:[4,7,10]};
const NAME=['グー','チョキ','パー','グチョパ'];
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const beats=(a,b)=>(b-a+3)%3===1, winOf=s=>(s+2)%3, loseOf=s=>(s+1)%3; // winOf: s に勝つ手
const sizeK=h=>h.X?'X':h.pow<20?'S':h.pow<36?'M':h.pow<70?'L':'X';
const sizeOf=h=>h.X?2.7:clamp(.95+Math.sqrt(h.pow)*.145,1.3,2.9);

class Fighter{constructor(side){Object.assign(this,{side,hp:RULE.hp,rage:0,numb:0,stun:0,hold:-1,holdT:0,minHp:RULE.hp,last:0,
  st:{serve:0,ans:0,win:0,late:0,god:0,miss:0,hit:0,maxDmg:0,taken:0,aiko:0,aikoWin:0,morph:0,rally:0,picks:[0,0,0],sup:0}})}}

class Sim{
  constructor(rand=Math.random){this.rand=rand;this.t=0;this.f=[new Fighter(0),new Fighter(1)];this.hands=[];this.clash=this.last=this.rush=null;this.clk=0;this.ev=[];this.id=1;this.over=null;this.rally=0}
  emit(type,d){this.ev.push({type,...d})}
  xOf(h){const d=h.side?-1:1;return -d*RULE.reach+d*2*RULE.reach*h.u}
  foeHand(side){return this.hands.find(h=>h.side!==side&&!h.dead&&!h.fin)}
  mine(side){return this.hands.find(h=>h.side===side&&!h.dead&&!h.fin)}
  level(f){let n=0;RULE.lv.forEach((l,i)=>{if(f.holdT>=l[0])n=i});return n}
  // ── 入力（人もCPUも同じ関数を使う）
  press(side,s){const f=this.f[side];if(this.over)return;
    if(this.last){this.pickLast(side,s);return}if(this.rush){if(side!==this.rush.side)this.pickRush(s);return}
    if(f.stun>0||this.hands.some(h=>h.fin))return;
    if(this.clash){const c=this.clash;if(c.t>.12&&!c.done){c.pick[side]=s;c.at[side]=c.t;this.emit('pick',{side,s})}return}
    const own=this.mine(side);if(own){this.morph(side,s,own);return}
    if(f.numb>0){if(this.foeHand(side))this.emit('numb',{side});return}
    if(this.foeHand(side)){const n=f.hold>=0?this.level(f):0;f.hold=-1;this.fire(side,s,n,true);return}
    if(f.hold<0)f.holdT=0;const ch=f.hold>=0&&f.hold!==s;f.hold=s;this.emit('hold',{side,s,ch})}
  release(side,s){const f=this.f[side];if(f.hold<0||s!==undefined&&s!==f.hold)return;const k=f.hold,n=this.level(f);f.hold=-1;if(this.over||this.clash||this.last||this.rush||f.stun>0||f.numb>0||this.mine(side))return;this.fire(side,k,n,!!this.foeHand(side))}
  special(side){const f=this.f[side];if(this.over||f.rage<100||f.stun>0||this.clash||this.last||this.rush||this.hands.some(h=>h.fin)||this.mine(side))return false;f.rage=0;f.hold=-1;f.numb=0;f.st.sup++;const h=this.add(side,3,58,1.45);h.X=true;this.emit('fire',{side,h,X:true});return true}
  add(side,s,pow,T){const h={id:this.id++,side,s,pow,T,u:0,rally:0,born:this.t,changed:false,mt:0,to:-1,flash:0,base:pow,w:null};this.hands.push(h);return h}
  fire(side,s,n,ans){const f=this.f[side],[,pow,T]=RULE.lv[n],h=this.add(side,s,pow,ans?RULE.ansT:T*(f.fast||1));h.lv=n;h.ans=ans;if(ans)f.st.ans++;else{f.st.serve++;this.rally=0}f.st.picks[s]++;this.emit('fire',{side,h,ans});return h}
  // 変わり手：飛んでいる自分の手を1回だけ変える。変わる前に光るので、相手も気づける
  morph(side,s,h){const f=this.f[side];if(h.X||h.ans||h.changed||h.s===s||h.u>.62)return;if(f.rage<RULE.morphCost){this.emit('norage',{side});return}f.rage-=RULE.morphCost;h.changed=true;h.mt=RULE.morph;h.to=s;f.st.morph++;this.emit('morph',{side,h})}
  // 2つの手がぶつかった
  meet(a,b){const d=a.born>=b.born?a:b,e=d===a?b:a,f=this.f[d.side],o=this.f[e.side],x=this.xOf(e),u=e.u; // d=あとから出した側
    if(d.X||e.X){if(d.X&&e.X){d.dead=e.dead=true;this.emit('even',{x});return}
      const X=d.X?d:e,n=X===d?e:d,tu=X.u;n.dead=true;if(tu>=RULE.late){X.pow*=.5;this.emit('guardX',{side:n.side,x})}else this.emit('broken',{side:n.side,x,h:n,by:X});this.f[n.side].numb=RULE.numb;return}
    if(d.s===e.s){this.startAiko(d,e,x);return}
    if(beats(d.s,e.s)){ // 返した
      const both=!d.ans&&!e.rally,g=both?0:u>=RULE.god?2:u>=RULE.late?1:0,k=!both&&u<.3?.8:[1.07,1.2,1.38][g]; // 早すぎる返しは軽い
      e.dead=true;d.pow=(e.pow+d.base*(d.lv?.7:.22))*k;d.rally=e.rally+1;d.T=Math.max(RULE.minT,Math.min(1.3,e.T)*.935);d.u=clamp(1-u,.02,.55);d.ans=false;d.flash=1;d.born=this.t;
      f.st.win++;if(g)f.st.late++;if(g>1)f.st.god++;f.rage=Math.min(100,f.rage+[5,11,18][g]);this.rally=d.rally;f.st.rally=Math.max(f.st.rally,d.rally);o.st.rally=Math.max(o.st.rally,d.rally);
      this.emit('win',{side:d.side,h:d,old:e,x,g,rally:d.rally,both})}
    else{d.dead=true;e.pow*=1.25;e.flash=1;f.numb=RULE.numb;f.st.miss++;this.emit('broken',{side:d.side,x,h:d,by:e})}}
  // あいこ：「あいこで…しょ！」。相手の手は直前に透けて見える
  startAiko(a,b,x){a.dead=b.dead=true;const n=this.clash?0:0;for(const f of this.f){f.hold=-1;f.numb=0;f.st.aiko++}
    this.clash={t:0,n:0,pot:Math.min(95,(a.pow+b.pow)*.62+6),x:clamp(x,-2.4,2.4),s:a.s,pick:[-1,-1],at:[0,0],end:RULE.aiko[0],rally:Math.max(a.rally,b.rally),T:Math.min(a.rally?a.T:1.1,b.rally?b.T:1.1)};this.emit('aiko',{x:this.clash.x,n:0,s:a.s})}
  stepAiko(dt){const c=this.clash;c.t+=dt;c.k=Math.min(1,c.t/c.end);if(c.t<c.end+.1)return;const [p,q]=c.pick;
    if(p<0&&q<0){this.clash=null;this.emit('aikoEnd',{win:-1,x:c.x});return}
    if(p===q){c.n++;c.pot=Math.min(120,c.pot*1.3);c.t=0;c.end=RULE.aiko[Math.min(3,c.n)];c.pick=[-1,-1];c.s=p;for(const f of this.f)f.st.aiko++;this.emit('aiko',{x:c.x,n:c.n,s:p});return}
    const w=q<0||p>=0&&beats(p,q)?0:1,s=c.pick[w],f=this.f[w];this.clash=null;const h=this.add(w,s,c.pot*1.25,.95);h.rally=c.rally+1;h.u=clamp(w?(RULE.reach-c.x)/(2*RULE.reach):(c.x+RULE.reach)/(2*RULE.reach),.2,.5);h.flash=1;h.aiko=true;f.st.aikoWin++;f.rage=Math.min(100,f.rage+12);this.rally=h.rally;
    f.st.rally=Math.max(f.st.rally,h.rally);this.f[1-w].numb=.12;this.emit('aikoEnd',{win:w,x:c.x,h,lose:c.pick[1-w]})}
  hit(h){const ti=1-h.side,f=this.f[ti],a=this.f[h.side],dmg=h.pow*(h.side&&this.foe?this.foe.atk||1:1);h.dead=true;h.w={k:sizeK(h),big:h.pow>=36||!!h.X,n:3};
    const brink=f.hp<=dmg&&!f.last;f.hp=brink?1:Math.max(0,f.hp-dmg);f.minHp=Math.min(f.minHp,f.hp);f.st.taken+=dmg;f.hold=-1;f.stun=.45;f.numb=0;f.rage=Math.min(100,f.rage+dmg*.5);a.rage=Math.min(100,a.rage+4);a.st.hit++;a.numb=.55;if(!h.fin)a.st.maxDmg=Math.max(a.st.maxDmg,dmg);
    this.emit('hit',{side:ti,h,dmg,big:h.w.big,x:this.xOf(h)});this.rally=0;if(f.hp<=0)this.end(h.side,h);else if(brink)this.startLast(ti)}
  // ── 最後のじゃんけん：どちらかが倒れる寸前に1回だけ。相手の手が止まった瞬間に、勝つ手を出す
  startLast(side){const f=this.f[side];f.last=1;this.hands.length=0;for(const q of this.f){q.hold=-1;q.numb=q.stun=0}this.last={side,t:0,n:0,pick:-1,...this.rollLast(0)};this.emit('last',{side})}
  rollLast(n){const p=this.foe||{},lead=n?.95:1.75,r=this.rand,s=Math.floor(r()*3),fake=r()<(p.fake||0)?{at:lead+.15+r()*.2,s:(s+1+Math.floor(r()*2))%3}:null;return{s,fake,at:(fake?fake.at+.42:lead+.1)+r()*.35,win:(p.win||.8)*(n?.9:1)}}
  // いま見えている手（-1:回っている）
  lastShow(){const l=this.last;return l.t>=l.at?l.s:l.fake&&l.t>=l.fake.at&&l.t<l.fake.at+.24?l.fake.s:-1}
  pickLast(side,s){const l=this.last;if(side||l.pick>=0||l.t<(l.n?.25:.95))return;l.pick=s;l.pt=l.t;this.emit('lastPick',{s,early:l.t<l.at})}
  stepLast(dt){const l=this.last,a=this.lastShow();l.t+=dt;const b=this.lastShow();if(b!==a)this.emit('lastShow',{s:b,real:l.t>=l.at});
    const end=l.pick>=0&&l.t>=Math.max(l.at+.12,l.pt+.1)||l.t>=l.at+l.win;if(!end)return;
    if(l.pick===l.s){const n=l.n+1;this.emit('lastTie',{s:l.s,n});Object.assign(l,{t:0,n,pick:-1,fake:null},this.rollLast(n));return}
    const w=l.pick>=0&&beats(l.pick,l.s)?0:1,re=w===l.side,f=this.f[w];this.last=null;if(re){f.hp=RULE.hp*RULE.rev;f.st.rev=1;f.rage=Math.min(100,f.rage+40)}
    const h=this.add(w,w?l.s:l.pick,re?62:150,.6);h.fin=true;h.u=.1;h.rally=this.lastR||0;this.f[1-w].stun=.7;this.emit('lastEnd',{win:w,re,h,lose:w?l.pick:l.s,side:l.side})}
  // ── 連続じゃんけん：相手の大技。次々に来る手を、決められた手で全部さばくと反撃できる
  startRush(side,p,lv){const n=p.n+lv,seq=[];for(let i=0;i<n;i++)seq.push(p.pat===0?(i===n-1?1+Math.floor(this.rand()*2):0):p.pat===1?(this.rand()<.55?1:Math.floor(this.rand()*3)):Math.floor(this.rand()*3));
    for(const q of this.f){q.hold=-1;q.numb=0}this.rush={side,p,seq,i:0,t:0,lead:1.25,gap:p.gap*(lv?.9:1),fly:p.fly*(lv?.92:1)};this.emit('rush',{side,p,n})}
  rushU(i){const r=this.rush;return(r.t-r.lead-i*r.gap)/r.fly}
  need(s){const k=this.rush?this.rush.p.rule:0;return k===1?s:k===2?loseOf(s):winOf(s)}
  pickRush(s){const r=this.rush,u=this.rushU(r.i);if(u<(r.p.hide?.3:.06))return;const ok=s===this.need(r.seq[r.i]),x=lerp(1,-1,clamp(u,0,1))*RULE.reach*(r.side?1:-1),f=this.f[1-r.side];
    if(!ok){this.failRush(s);return}const g=u>=RULE.god?2:u>=RULE.late?1:0;if(g)f.st.late++;if(g>1)f.st.god++;f.rage=Math.min(100,f.rage+4);this.emit('rushOk',{x,s,old:r.seq[r.i],i:r.i,g,n:r.seq.length});r.i++;
    if(r.i>=r.seq.length){this.rush=null;f.st.rush=(f.st.rush||0)+1;f.rage=Math.min(100,f.rage+20);const h=this.add(1-r.side,s,26+r.seq.length*6,.7);h.fin=true;h.u=.05;this.f[r.side].stun=.8;this.emit('rushEnd',{ok:true,h})}}
  failRush(s){const r=this.rush,left=r.seq.length-r.i;this.emit('rushEnd',{ok:false,s,old:r.seq[r.i],need:this.need(r.seq[r.i])});const h=this.add(r.side,r.seq[r.i],20+left*7,.3);h.fin=true;h.u=clamp(this.rushU(r.i),.1,.97);this.rush=null}
  end(win,h){this.over={win,ko:!!h,h,t:this.clk};this.emit(h?'ko':'timeup',{win,h})}
  step(dt){this.t+=dt;if(!this.last&&!this.rush)this.clk+=dt;if(this.last&&!this.over)this.stepLast(dt);if(this.rush&&!this.over){this.rush.t+=dt;if(this.rushU(this.rush.i)>=1)this.failRush(-1)}
    for(const f of this.f){if(f.stun>0)f.stun=Math.max(0,f.stun-dt);if(f.numb>0)f.numb=Math.max(0,f.numb-dt);if(f.hold>=0){const a=this.level(f);f.holdT+=dt;const b=this.level(f);if(b>a)this.emit('charge',{side:f.side,n:b})}}
    if(this.clash)this.stepAiko(dt);
    for(const h of this.hands){if(h.dead)continue;h.u+=dt/h.T*(this.clash?0:1);h.flash=Math.max(0,h.flash-dt*4);if(h.mt>0){h.mt-=dt;if(h.mt<=0){h.s=h.to;h.flash=1;this.emit('morphed',{side:h.side,h})}}}
    const a=this.mine(0),b=this.mine(1);if(a&&b&&a.u+b.u>=.94&&!this.clash)this.meet(a,b);
    if(!this.over)for(const h of [...this.hands])if(!h.dead&&h.u>=1){if(h.ans)h.dead=true;else{this.lastR=h.rally;this.hit(h)}if(this.over||this.last)break}
    this.hands=this.hands.filter(h=>!h.dead);
    if(!this.over&&this.clk>=RULE.time&&!this.last&&!this.rush&&(!this.hands.length&&!this.clash||this.clk>=RULE.time+4)){const [p,c]=this.f;this.end(p.hp>=c.hp?0:1,null)}}
}

// ── 5人の相手。手の癖(pref)・正しく返せる率(ans)・反応(react)・後出し(late)・溜め・変わり手・あいこ返し
const FOES=[
  {id:'gonta',name:'石頭のゴンタ',nick:'ゴンタ',look:'gou',type:'グーばかり出す',fast:1.18,pitch:96,pref:[.72,.14,.14],ans:.76,dec:.075,react:[.5,.8],late:.15,wait:[1,1.8],chg:.2,morph:0,tie:0,see:0,tell:.62,sup:1.2,ral:4,god:1,win:1.0,fake:0,rush:{name:'石頭連打',n:3,gap:.85,fly:1.35,rule:0,pat:0,big:0},say:'グーが一番強いに決まってる！'},
  {id:'choki',name:'せっかちチョキ丸',nick:'チョキ丸',look:'taka',type:'早くて速い',pitch:215,pref:[.18,.64,.18],ans:.76,dec:.05,react:[.36,.58],late:.02,wait:[.7,1.3],chg:.06,morph:0,tie:.04,see:0,tell:.54,sup:.7,ral:6,god:2,atk:1.1,win:.85,fake:0,rush:{name:'早切り連打',n:4,gap:.56,fly:1.15,rule:0,pat:1,big:0},fast:.88,say:'遅い遅い、もう切っちゃうよ！'},
  {id:'haru',name:'大風呂敷のハル',nick:'ハル',look:'haru',type:'溜めて重い',pitch:120,pref:[.2,.2,.6],ans:.83,dec:.048,react:[.36,.55],late:.3,wait:[.4,.9],chg:.8,morph:.08,tie:.05,see:.15,tell:.48,sup:.6,ral:8,god:3,atk:1.15,win:.85,fake:.3,rush:{name:'風呂敷包み',n:3,gap:.95,fly:1.5,rule:0,pat:2,hide:1,big:1},say:'でっかく包んであげよう。'},
  {id:'aiko',name:'あいこ名人レイ',nick:'レイ',look:'rei',type:'あいこに持ち込む',pitch:150,pref:[.34,.33,.33],ans:.9,dec:.042,react:[.28,.43],late:.3,wait:[.3,.7],chg:.3,morph:.14,tie:.34,see:.34,tell:.42,sup:.5,ral:9,god:4,atk:1.2,win:.78,fake:.5,rush:{name:'あいこ千本',n:4,gap:.8,fly:1.4,rule:1,pat:2,big:0},say:'気が合いますね。あいこで、しょ。'},
  {id:'ato',name:'後出し王ジン',nick:'ジン',look:'jin',type:'後出しと変わり手',pitch:108,pref:[.33,.34,.33],ans:.96,dec:.034,react:[.25,.38],late:.72,wait:[.2,.5],chg:.4,morph:.42,tie:.08,see:.46,tell:.36,sup:.4,ral:12,god:5,atk:1.3,win:.72,fake:.7,rush:{name:'負けるが勝ち',n:4,gap:.8,fly:1.4,rule:2,pat:2,big:0},fast:.94,say:'後出し？　上等だろ。'}
];
class Brain{
  constructor(sim,side,p){sim.f[side].fast=p.fast||1;if(side)sim.foe=p;Object.assign(this,{sim,side,p,next:1.1,seen:0,plan:null,hold:0,feint:0,supT:0,ck:null,ru:0})}
  r(a,b){return a+(b-a)*this.sim.rand()}
  pick(){const r=this.sim.rand(),q=this.p.pref;return r<q[0]?0:r<q[0]+q[1]?1:2}
  step(dt){const s=this.sim,p=this.p,me=s.f[this.side],t=s.t;if(s.over)return;
    if(s.last){this.plan=null;this.hold=0;if(!this.side&&s.last.t>=s.last.at){const l=s.last;if(this.lk!==l||this.ln!==l.n){this.lk=l;this.ln=l.n;this.la=l.at+this.r(...p.react)}if(l.t>=this.la)s.press(0,s.rand()<p.ans-.06?winOf(l.s):Math.floor(s.rand()*3))}this.next=t+.9;return}
    if(s.rush){this.plan=null;this.hold=0;this.next=t+.9;if(this.side!==s.rush.side){const r=s.rush,u=s.rushU(r.i);if(this.rk!==r||this.ri!==r.i){this.rk=r;this.ri=r.i;this.ra=-1}const vis=r.p.hide?.42:.06;if(u>vis&&this.ra<0)this.ra=t+this.r(...p.react)*(r.p.rule?1.25:1)*(r.i?.8:1);if(this.ra>0&&t>=this.ra){const q=p.ans-(r.p.rule?.06:.01);s.press(this.side,s.rand()<q?s.need(r.seq[r.i]):Math.floor(s.rand()*3))}}return}
    // 追い込まれると大技を出す（残り6割と3割で1回ずつ）
    if(p.rush&&this.ru<2&&me.stun<=0&&!s.hands.length&&!s.clash&&s.t>3&&me.hp<RULE.hp*[.66,.34][this.ru]&&s.f[1-this.side].stun<=0){const lv=this.ru;this.ru=me.hp<RULE.hp*.34?2:1;s.startRush(this.side,p.rush,lv);return}
    const c=s.clash;if(c){this.plan=null;if(this.ck!==c||this.cn!==c.n){this.ck=c;this.cn=c.n;c.tell=c.tell||{};this.cs=this.pick();this.done=0;if(s.rand()<.25)this.cs=Math.floor(s.rand()*3);c.show=c.show||[];c.show[this.side]=this.cs;c.showT=p.tell}
      // 読む相手は、早く決めた手を見てから変える。ぎりぎりに決めれば読まれない
      if(!this.done&&c.t>=c.end-p.tell){this.done=1;const q=c.pick[1-this.side];if(q>=0&&s.rand()<p.see)this.cs=winOf(q);c.show[this.side]=this.cs;s.press(this.side,this.cs)}return}
    if(me.stun>0){this.plan=null;this.next=Math.max(this.next,t+this.r(.35,.8));this.hold=0;return}
    const e=s.foeHand(this.side);
    if(e&&!e.ans||e&&e.X){const key=e.id+(e.mt>0||e.changed&&e.s===e.to?'m':'')+e.rally;if(this.seen!==key){this.seen=key;const rem=(1-e.u)*e.T,re=this.r(...p.react)*(e.rally>1?.86:1),tgt=e.mt>0?e.to:e.s;
        let at=Math.max(re,s.rand()<p.late?rem*this.r(.76,.9)-.08:re+rem*this.r(0,.25)),q=p.ans-p.dec*e.rally-(key.includes('m')?.16:0)-clamp(.75-rem,0,.5)*.35-(e.pow>45?.05:0);const r=s.rand();
        let k=e.X?this.pick():r<q?(s.rand()<p.tie?tgt:winOf(tgt)):s.rand()<.3?tgt:loseOf(tgt);if(e.X)at=rem*this.r(.55,.95);this.plan=at<rem-.03?{at:t+at,k}:null}
      if(this.plan&&t>=this.plan.at){const k=this.plan.k;this.plan=null;s.press(this.side,k);if(me.hold>=0)s.release(this.side)}return}
    const own=s.mine(this.side);if(own){if(!own.chk&&own.u>.18&&!own.X){own.chk=1;if(s.rand()<p.morph&&me.rage>=RULE.morphCost)s.press(this.side,(own.s+1+Math.floor(s.rand()*2))%3)}this.next=Math.max(this.next,t+this.r(...p.wait)*.6);return}
    if(me.rage>=100){this.supT+=dt;if(this.supT>p.sup){this.supT=0;s.special(this.side);return}}
    if(me.hold>=0){if(this.feint&&t>this.feint){this.feint=0;s.press(this.side,this.pick())}if(t>=this.hold)s.release(this.side);return}
    if(t<this.next||me.numb>0)return;
    const n=s.rand()<p.chg?1+Math.floor(s.rand()*3):0;s.press(this.side,this.pick());this.hold=t+(n?RULE.lv[n][0]+.03:.05);this.feint=n>1&&s.rand()<p.morph+.15?t+RULE.lv[n][0]*.6:0;this.next=this.hold+this.r(...p.wait)}
}
if(typeof module!=='undefined')module.exports={RULE,FOES,Sim,Brain,beats,winOf,loseOf,clamp,sizeOf,sizeK,NAME};
