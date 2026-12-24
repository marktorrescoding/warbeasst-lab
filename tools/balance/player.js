/* Automated players for balance checks. Runs inside the test copy of the game, on the game's own rules:
   only drawing, sound and waiting are switched off. Two players:
   normal   picks random parents it owns, follows instinct about half the time, spends money loosely
   reader   plays like normal, but follows the scribbled scraps it finds when it makes a creature
   informed uses the 22 December balance report: best parents, party of three, Mk I on every limb, boss potions */
(()=>{
const SC={mammoth:79,megalodon:78,trex:73,piranha:73,haast:72,dunkleosteus:70,elephant:70,croc:68,dodo:67,deinosuchus:67,smilodon:66,woollyrhino:66,owl:64,shark:64,orca:63,andrewsarchus:62,eagle:61,anglerfish:60,tiger:60,quetzalcoatlus:60,cobra:59,paraceratherium:58,lion:57,scorpion:57,mantisshrimp:55,bat:54,cat:52,megalania:52,beetle:52,cavebear:51,honeybee:51,chameleon:51,pitbull:50,tarantula:50,armadillo:48,deer:47,zebra:46,hippo:46,wolf:46,crab:45,tortoise:44,gorilla:44,fox:44,platypus:44,penguin:44,mantis:43,horse:43,giraffe:43,seahorse:42,frog:42,goat:41,sheep:39,porcupine:38,axolotl:37,ostrich:37,butterfly:37,octopus:32,hare:32,tardigrade:31,earthworm:28,rabbit:28,squid:28,snail:27,starfish:26,jellyfish:26,anemone:26};
const WEAK=['snail','jellyfish','anemone','starfish','earthworm','squid','octopus','rabbit','hare'];   // bottom of the report's ranking
const EASY=['savanna','jungle','tundra','swamp','reef','cliffs','volcano','caves'];
for(const n of ['pxRun','drawF','buildCard','buildSide','anim','partAnim','pop','hitfx','gore','trail','renderPreviews','renderRoster','renderShop','renderLab','renderDossier','renderBreed','renderInv','fillArena','showTab','banter','buildPickers','campDraw','dishScene','fit','decimate','blowUp','boom','rtStopDraw','fightLock','fightUnlock','maybeBattleTour','progTick','updFunds','refresh','upd','cardFx'])
  if(typeof window[n]==='function')window[n]=()=>'';
window.cSvg&&(cSvg=()=>'');window.campHTML&&(campHTML=()=>'');noSave=true;save=()=>{};
openBT=()=>{};alog=()=>{};routeClose=()=>{};routeOpen=()=>{};
shedAsk=(f,go)=>{BT.busy=false;setTimeout(go,1)};
let Q=[],now=0,seq=0,errs=[],who='normal',L=null;
const realST=window.setTimeout,fakeST=(f,ms)=>{Q.push([now+(ms||0),seq++,f]);return seq};
function step(){let b=0;for(let i=1;i<Q.length;i++)if(Q[i][0]<Q[b][0]||Q[i][0]===Q[b][0]&&Q[i][1]<Q[b][1])b=i;const[t,,f]=Q.splice(b,1)[0];now=t;try{f()}catch(e){if(!/null|undefined/.test(e.message)||/at (act|beginTurn|nextTurn)/.test(e.stack))errs.push(String(e.stack).slice(0,300))}}
zerkAsk=(i,me,z)=>{const id=BT.id;setTimeout(()=>{if(!BT||BT.id!==id||BT.over)return;if(who==='informed'&&z.zerk&&useSpray(me))return controls();act(i,me.want,{note:'',berserk:z.zerk})},1)};
controls=()=>{const id=BT.id;setTimeout(()=>{if(BT&&BT.id===id&&!BT.over&&!BT.busy)decide()},1)};
const have=k=>(GS.inv[k]||0)>0&&!(EXP&&EXP.haz&&EXP.haz.nopot);
function decide(){const i=BT.turn,me=BT.f[i];let foe=BT.f[1-i];if(me.cpu)return;L.turns++;
  const smart=who==='informed';
  if(smart&&BT.team){const op=BT.team[1].filter(up2);if(op.length){foe=BT.f[1-i]=op.reduce((a,x)=>x.hp<a.hp?x:a);BT.selT=foe;me.want=pickDie(me,foe);BT.tgt='body'}}
  if(me.hp<me.max*(smart?.45:.3)&&have('tonic'))return act(i,null,{pot:'tonic'});
  // fleeing always works (it costs trust and reputation): informed flees a losing fight, normal does so half the time
  if(BT.mode==='exp'&&!BT.askd){const A=BT.team?BT.team[0]:[me],B=BT.team?BT.team[1]:[foe],fr=T=>T.reduce((a,x)=>a+(x.dead||x.down?0:Math.max(0,x.hp)/x.max),0),a=fr(A),b=fr(B);
    if(a<(smart?.45:.3)*Math.min(1.6,A.length)&&b>a*(smart?1:1.3)){if(!smart)BT.askd=1;if(smart||Math.random()<.5){L.fled++;BT.fled=true;return endFight(1)}}}
  const loose=()=>{me.ctrl=Math.min(me.cap,me.ctrl+12);act(i,me.want,{note:'let loose'})};
  if(!smart){if(Math.random()<.45)return loose();BT.tgt='body';let b=-1,bv=0;me.dice.forEach((d,j)=>{if(!usable(me,d))return;const m=dieAct(d,'slam');if(!m.p)return;const v=preview(me,foe,m,d.v,'body',1).hi;if(v>bv){bv=v;b=j}});return b<0?loose():command(b,'slam')}
  let b=-1,bv=0;BT.tgt='body';me.dice.forEach((d,j)=>{if(!usable(me,d))return;const m=dieAct(d,'slam'),sync=j===me.want.di&&me.want.mode!=='brace';let v=0;
    if(m.p){const p=preview(me,foe,m,d.v,'body',sync?1.15:1);v=(1-p.miss)*Math.min(foe.hp,(p.lo+p.hi)/2*(1+p.crit*.5))+foe.max*.03*fxOf(m).length;if((p.lo+p.hi)/2>=foe.hp)v*=1.3}
    if(hf(m,'heal')&&me.hp<me.max*.6)v+=me.max*.2;if(!sync&&me.ctrl<55)v*=.8;if(sync&&me.ctrl<80)v*=1.08;if(v>bv){bv=v;b=j}});
  b<0?loose():command(b,'slam')}
const _end=endFight;endFight=wi=>{const foes=BT.team?BT.team[1]:[BT.f[1]],C=foes.map(x=>x.c),k=C.some(c=>c.boss)?'boss':C.some(c=>c.mutant)?'mutant':C.some(c=>c.rival)?'rival':C.some(c=>c.nemesis)?'nemesis':'wild';
  L.f.push([k,wi===0?1:BT.fled?-1:0,EXP?EXP.node:-1,BT.team?1:0,BT.rnd||BT.tn]);_end(wi)};
const _dead=recordDeath;recordDeath=(f,w)=>{L.deaths++;_dead(f,w)};
const cap3=c=>c&&!c.capt;
const members=()=>trailMembers();
const hpF=x=>x.cc.hp/Math.max(1,campF(x).max);
const lowest=()=>members().reduce((a,x)=>!a||hpF(x)<hpF(a)?x:a,null);
function healUp(th){for(let g=0;g<6&&have('tonic');g++){const x=lowest();if(!x||hpF(x)>=th)break;EXP.pt=x.c.id;campPotion('tonic')}}
function runFight(){let k=0;while(BT&&!BT.over&&k++<6000){if(!Q.length){L.stuck++;break}step()}Q=[];if(BT&&!BT.over){BT=null;EXP=null;return false}return true}
function event(){const E=TRAIL.find(x=>x.k===EXP.trail[EXP.node]);if(!E)return;L.ev++;
  if(E.quiz){const q=trQuiz();trailChoose('q:'+(Math.random()<(who==='informed'?.8:.5)?q.cl:pick(q.opts)));return}
  const M=members(),ok=E.opts.map((o,i)=>[o,i]).filter(([o])=>(!o.need||M.some(x=>abil(x.c)[o.need]))&&!(o.cost&&GS.money<o.cost));if(!ok.length)return trailChoose('skip');
  let[o,i]=pick(ok);if(who==='informed'){const sc=o=>o.need?1:o.st?trOdds(o).p*.62+.4:.55;[o,i]=ok.reduce((a,x)=>sc(x[0])>sc(a[0])?x:a)}
  if(o.st){const z=Math.min(.95,trOdds(o).p*.62+(who==='informed'?.3:.15));trailChoose(String(i),{ok:Math.random()<z,perfect:Math.random()<.15})}else trailChoose(String(i),{})}
const VAL=(n,h)=>{const s=who==='informed';if(!s)return Math.random();const t=n.t;return({secret:3,cache:2.5,camp:h<.8?3.2:1.4,event:1.6,fight:1,mutant:h>.8&&L.strong?1.1:.4,rival:h>.8&&L.strong?1.2:.2,boss:1,chief:1})[t]+Math.random()*.1};
function expedition(){startExp();if(!EXP)return 'none';const m0=GS.money;let g=0;
  while(EXP&&g++<14){const R=rtReach().filter(n=>n.t!=='secret'||rtCan(n.need));if(!R.length){errs.push('no reach');break}
    const x=lowest(),h=x?hpF(x):1;
    if(EXP.node>0&&x){const s=who==='informed';healUp(s?.6:.4);const h2=hpF(lowest()),av=members().reduce((a,y)=>a+hpF(y),0)/(EXP.party?3:1),next=EXP.node===4;
      if(s&&(next?av<(EXP.party?.55:.8):av<.35)||!s&&av<.25&&Math.random()<.6){camp('retreat');BT=null;EXP=null;Q=[];return 'home'}}
    const n=R.reduce((a,y)=>{y._v=VAL(y,h);return !a||y._v>a._v?y:a},null);
    const prep=rtPrep;rtPrep=()=>{};let d=document.getElementById('route');if(!d){d=document.createElement('div');d.id='route';document.body.append(d)}d.innerHTML='<div class="rmap"></div><div id="rstop"></div>';
    routeGo(n.l,n.k);rtPrep=prep;
    if(EXP.rt.leg)event();
    if(isRF(n)){if(n.t==='boss'){L.boss++;if(who==='informed')for(const y of members())for(const p of ['rage','iron'])if(have(p)){EXP.pt=y.c.id;campPotion(p)}}
      rtFight(n);if(!runFight())return 'stuck';const res=L.f[L.f.length-1][1],won=res===1;Q=[];
      if(!EXP){BT=null;return won&&(n.t==='boss'||n.t==='chief')?'clear':res<0?'fled':'dead'}
      const lo=lowest(),lh=lo?hpF(lo):1,br=members().some(y=>y.cc.broken.length);const k=br&&lh>.6?'patch':lh<.85?'rest':who==='informed'?'forage':pick(['forage','press','rest']);
      camp(k);BT=null;Q=[]}
    else{if(n.t==='event')event();if(n.t==='camp')rtCamp(h<.8?'rest':'patch');EXP.node=Math.min(4,EXP.node+1)}
  }return 'odd'}
const own=()=>Object.keys(GS.dna).filter(k=>BY[k]&&!isFlo(k));
function buyBeast(budget){const ids=own();let best=null;const s=who==='informed',L2=[];
  if(s){for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)L2.push([ids[i],ids[j],(SC[ids[i]]||45)+(SC[ids[j]]||45)]);L2.sort((a,b)=>b[2]-a[2]);L2.length=Math.min(L2.length,25)}
  else {if(who==='reader')for(const x of shuffle((GS.scr||[]).filter(x=>!x.h&&(x.t==='pair'||x.t==='want')&&has(x.a)&&has(x.b))))L2.push([x.a,x.b,0,x.t==='pair'?x.k:'']);
    for(let i=0;i<4;i++){const a=pick(ids);L2.push([a,pick(ids.filter(x=>x!==a)),0])}}
  for(const[a,b,,k] of L2){S.a=a;S.b=b;let p=randPicks();if(k){p.body='B';p[k]='A'}if(s)for(let r=0;r<2;r++){const q=randPicks();if((costOf({...S,p:q})||{P:0}).P>(costOf({...S,p})||{P:0}).P)p=q}
    S.p=p;const c=costOf(S);if(c&&c.total<=budget){best=1;break}}
  if(!best)return null;const n=GS.roster.length;S.name='x';S.nick='x';create();if(GS.roster.length>n){L.made++;return GS.roster[0]}return null}
function upg(c,max,keep){for(const k of ['legs','snout','tail','wings','extra']){if(!c.up||!c.up[k]||c.up[k]<max){if(!bodyMove(k,resolveC(c))||(c.lost||{})[k])continue;SEL=c.id;if(GS.money-upPrice(k,c)>=keep){upgrade(k);L.ups++;return true}}}return false}
const buyPot=(id,keep)=>{const pr=deal(PB[id].price);if(GS.money-pr<keep)return false;GS.money-=pr;GS.inv[id]=(GS.inv[id]||0)+1;return true};
function home(n){buildBench();for(const g of gReady())claimGrant(g.id);
  if(!GS.roster.filter(cap3).length&&GS.money<100){GS.money+=200;L.broke++}
  const s=who==='informed',R=()=>GS.roster.filter(cap3);
  for(const c of R())if(c.injured&&have('tonic')){GS.inv.tonic--;c.injured=false}
  const want=s?3:n<2?1:n<4?2:3;let g=0;while(R().length<want&&g++<4){const free=!R().length;if(!buyBeast(free?GS.money:GS.money-(s?30:80)))break}
  if(!R().length&&GS.money>=1){createRabbit();L.rab++}
  for(const g of gReady())claimGrant(g.id);
  for(const c of R())if(mealsOf(c)<1&&GS.money>=feedPrice(c)){GS.money-=feedPrice(c);c.meals=MEALS}
  if(s){const reserve=R().length<3?330:90;while((GS.inv.tonic||0)<3&&buyPot('tonic',reserve));
    if(R().length>=3){for(const q of ['rage','iron'])while((GS.inv[q]||0)<3&&buyPot(q,reserve+250));let k=0;while(k++<30&&R().slice(0,3).some(c=>upg(c,1,reserve)));k=0;while(k++<20&&R().slice(0,3).some(c=>upg(c,2,reserve+400)));}}
  else{if((GS.inv.tonic||0)<1&&Math.random()<.5)buyPot('tonic',120);if(Math.random()<.5&&R().length)upg(pick(R()),1,250)}}
GS.nfx=1;GS.nex=9;GS.tt=9;GS.pty=2;   // past the tutorial
const base=JSON.stringify(GS);
window.career=(w,outs,opt)=>{who=w;opt=opt||{};window.setTimeout=fakeST;Q=[];BT=null;EXP=null;
  GS=JSON.parse(base);L={f:[],deaths:0,made:0,ups:0,broke:0,rab:0,boss:0,ev:0,fled:0,turns:0,stuck:0,out:[],tm:[]};
  for(let n=0;n<outs;n++){try{home(n);let R=GS.roster.filter(c=>cap3(c)&&mealsOf(c)>0);if(!R.length){L.out.push('idle');continue}
      R=R.sort((a,b)=>pw(cStats(b))-pw(cStats(a)));const T=R.length>=3&&GS.den?R.slice(0,3):[R[0]];myTeam=()=>T;GS.pmode=T.length>2?'party':'solo';
      if(!GS.den)L.farm=(L.farm||0)+1;   // trips to the Old farm it took
      L.strong=T.length>2&&T.every(c=>Object.values(c.up||{}).filter(Boolean).length>=2);
      GS.tier=Math.max(0,TIERS.findIndex(t=>tierOK(t,teamLvl(T))));
      const bw=(GS.bossW||{})[1]||{};const tn=GS.tier+1;{const b=EASY.find(t=>bw[t]);if(b&&!GS.base&&GS.money>=300+deal(BASE.cost[TB[b].tier]))setBase(b)}   // a proper base, for Mk II
      GS.tsel=!GS.den?'yard':who==='informed'&&GS.money>=TPRICE[1]+20?(EASY.find(t=>TB[t].tier<=tn&&!bw[t]&&GS.money>=TPRICE[TB[t].tier])||'savanna'):'rand';
      const r=expedition();L.out.push(r);L.tm.push([T.length,teamLvl(T),r,GS.terr])}catch(e){errs.push(String(e.stack).slice(0,400));BT=null;EXP=null;L.out.push('err')}
    L.tm.length&&(L.tm[L.tm.length-1][4]=GS.money)}
  window.setTimeout=realST;L.money=GS.money;L.lvl=Math.max(0,...GS.roster.map(c=>c.lvl));L.bosses=Object.keys((GS.bossW||{})[1]||{}).length;L.dna=own().length;L.scr=(GS.scr||[]).length;L.fzn=Object.keys(GS.fzn||{}).length;return L};
window.simErrs=()=>errs.splice(0);
// fixed match-ups: a team of n at a given level and upgrade rank sent on one full expedition
window.probe=(w,n,lvl,up,opt)=>{who=w;opt=opt||{};window.setTimeout=fakeST;Q=[];BT=null;EXP=null;GS=JSON.parse(base);GS.den=opt.terr==='yard'||opt.tut?0:1;GS.bench=GS.den;if(opt.tut){GS.nfx=GS.nex=0;GS.tt=2;GS.tut={bt1:1,bt2:1,bt3:1,btT:1,btS:1,btF:1}}L={f:[],deaths:0,made:0,ups:0,broke:0,rab:0,boss:0,ev:0,fled:0,turns:0,stuck:0,strong:n>2&&up>0};
  const ids=AN.filter(a=>!isFlo(a.id)&&!a.ext).map(a=>a.id),good=[['piranha','croc'],['piranha','elephant'],['elephant','anglerfish'],['elephant','owl'],['piranha','owl'],['elephant','croc']];
  GS.dna=Object.fromEntries(AN.map(a=>[a.id,1]));GS.money=2000;GS.roster=[];const gp=shuffle(good);
  for(let i=0;i<n;i++){const[a,b]=opt.starter?(()=>{const Q=shuffle(STARTERS);return[Q[0],Q[1]]})():opt.weak?[pick(WEAK),pick(WEAK)]:(opt.best??w==='informed')?gp[i%gp.length]:[pick(ids),pick(ids)],c=mkC({a,b,p:randPicks()},GS.nid++);c.lvl=lvl;c.temp='aggressive';c.cost=400;c.wins=lvl*2;c.fights=lvl*2;c.meals=3;c.up={};for(const k of limbsOf(resolveC(c)))if(up)c.up[k]=up;if(opt.abo){c.abo={n:0,v:0}}GS.roster.push(c)}
  GS.inv=(opt.pots??w==='informed')?{tonic:3,rage:3,iron:3,spray:1}:{tonic:1};const T=GS.roster.slice();myTeam=()=>T.filter(c=>GS.roster.includes(c));GS.pmode=n>2?'party':'solo';GS.tier=lvl<=3?0:lvl<=7?1:2;GS.tsel=opt.terr||'rand';
  const m0=GS.money;let r='err';try{r=expedition()}catch(e){errs.push(String(e.stack).slice(0,400))}window.setTimeout=realST;BT=null;EXP=null;L.r=r;L.pay=GS.money-m0;return L};
})();
