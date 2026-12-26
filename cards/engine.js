// Warbeast: Splice. Rules engine and computer players. No screen code: state is plain JSON, so it can be saved, tested, or sent over a network later.
// newGame() -> state.  state.ask says who must decide what.  apply(state, move) carries it out.  bot(state) returns a sensible move.
(function(G){
const{CARDS,BOSS,SLOTS,BEATS}=G.WBD;
const RULE={hand:7,limit:8,splice:2,row:4,kin:3,edge:3,home:3,burn:2,fame:15,forage:3,mend:2,bounty:1,shuffles:2};
const C=id=>CARDS[id]||BOSS[id];
const rnd=s=>{s.seed=(s.seed+0x6D2B79F5)|0;let t=Math.imul(s.seed^s.seed>>>15,1|s.seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=(s,a)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const whole=p=>SLOTS.every(k=>p.beast[k]);
const kins=p=>new Set(SLOTS.map(k=>p.beast[k]&&C(p.beast[k]).kin));
const kinOf=p=>!whole(p)?'':kins(p).size===1?'pure':kins(p).size===3?'chimera':'';
const has=(p,k)=>SLOTS.some(s=>p.beast[s]&&C(p.beast[s]).kw[s]===k);
const fame=p=>p.trophies.reduce((m,t)=>m+(t==='bounty'?1:C(t).fame),0);
const collection=p=>new Set(p.trophies.filter(t=>t!=='bounty').map(t=>C(t).kin));
const sizeOf=x=>x.body?(x.body&&C(x.body).size):x.size;
const leader=s=>{const f=s.players.map(fame),m=Math.max(...f);return m>0&&f.filter(x=>x===m).length===1?f.indexOf(m):-1};

// Everything that adds up in a fight, line by line, so the screen and the rules can never disagree.
function lines(s,me,foe,attacking){
  const L=[];
  if(me.boss){L.push([me.n,me.pow])}
  else{for(const k of SLOTS)if(me.beast[k])L.push([k,C(me.beast[k])[k]]);
    if(kinOf(me)==='pure')L.push(['Purebred',RULE.kin]);
    if(attacking&&has(me,'rend'))L.push(['Rend',2]);
    if(!attacking)L.push(['Home ground',RULE.home]);
    if(!attacking&&has(me,'shell'))L.push(['Shell',2])}
  const a=me.boss?me.size:sizeOf(me.beast),b=foe.boss?foe.size:sizeOf(foe.beast);
  if(a&&b&&BEATS[a]===b&&!(!foe.boss&&has(foe,'flight')))L.push(['Size edge',RULE.edge]);
  return L}
const sum=L=>L.reduce((m,x)=>m+x[1],0);
const pow=(s,a,b,atk)=>sum(lines(s,a,b,atk));
const foeOf=(s,t)=>t==='wild'?C(s.wild):s.players[t];

function newGame(names,o={}){
  const s={v:1,seed:(o.seed??Math.floor(Math.random()*2**31))|0,rule:{fame:o.fame||(names.length>4?12:RULE.fame)},deck:[],row:[],pile:[],bosses:[],wild:null,
    players:names.map((n,i)=>({n:n.n||n,bot:n.bot||0,hand:[],beast:{head:null,body:null,limbs:null},trophies:[]})),turn:0,round:1,ask:null,ev:[],over:null,last:false,shuf:0,n:0};
  s.deck=shuffle(s,Object.keys(CARDS));
  // the wild gets tougher: the pile is in three layers, each shuffled
  const b=Object.keys(BOSS);s.bosses=[...shuffle(s,b.slice(0,4)),...shuffle(s,b.slice(4,8)),...shuffle(s,b.slice(8))];
  s.wild=s.bosses.shift();
  s.players.forEach(p=>{for(let i=0;i<RULE.hand;i++)p.hand.push(s.deck.pop())});
  s.first=Math.floor(rnd(s)*names.length);s.turn=s.first;
  fillRow(s);s.ask={p:s.first,do:'build'};return s}
// The deck is the clock: it is reshuffled a set number of times, and the next time it runs dry this is the last round.
function top(s){if(!s.deck.length){if(s.shuf>=RULE.shuffles&&!s.last){s.last=true;s.dry=true;say(s,{e:'dry'})}s.shuf++;s.deck=shuffle(s,s.pile);s.pile=[]}return s.deck.pop()||null}
function fillRow(s){while(s.row.length<RULE.row){const c=top(s);if(!c)break;s.row.push(c)}}
function drawN(s,p,n){const got=[];for(let i=0;i<n;i++){const c=top(s);if(!c)break;s.players[p].hand.push(c);got.push(c)}return got}
const say=(s,e)=>{s.n++;e.i=s.n;s.ev.push(e);if(s.ev.length>60)s.ev.shift()};
const take=(a,x)=>{const i=a.indexOf(x);if(i<0)throw Error('not there: '+x);a.splice(i,1);return x};

function startTurn(s){const p=s.turn;s.spl=0;s.draws=kinOf(s.players[p])==='chimera'?2:1;s.ask={p,do:'draw'};say(s,{e:'turn',p})}
function endTurn(s){const P=s.players[s.turn];
  if(P.hand.length>RULE.limit){s.ask={p:s.turn,do:'discard',n:P.hand.length-RULE.limit};return}
  if(s.players.some(p=>fame(p)>=s.rule.fame))s.last=true;
  const nx=(s.turn+1)%s.players.length;
  if(nx===s.first){if(s.last)return finish(s);s.round++}
  s.turn=nx;startTurn(s)}
function finish(s,w){const f=s.players.map(fame);let win=w!=null?[w]:f.map((x,i)=>i).filter(i=>f[i]===Math.max(...f));
  if(win.length>1){const n=win.map(i=>s.players[i].trophies.length),m=Math.max(...n);win=win.filter((_,j)=>n[j]===m)}
  s.over={win,how:w!=null?'collection':'fame'};s.ask=null;say(s,{e:'over',win,how:s.over.how})}
const targets=s=>{const me=s.players[s.turn];if(!whole(me))return[];const t=s.players.map((p,i)=>i).filter(i=>i!==s.turn&&whole(s.players[i]));if(s.wild)t.push('wild');return t};

function commitOrder(s){const f=s.fight,A=s.players[f.a];
  if(f.d==='wild')return[f.a];
  const D=s.players[f.d],as=has(A,'scent'),ds=has(D,'scent');
  // Scent: the foe goes first, face up. If both have it, it cancels out.
  f.open=as&&!ds?f.d:ds&&!as?f.a:null;
  return f.open===f.d?[f.d,f.a]:[f.a,f.d]}
function apply(s,m){
  const q=s.ask;if(!q||!m||typeof m!=='object')throw Error('no move is due');const P=s.players[q.p];
  switch(q.do){
    case'build':{const ids=SLOTS.map(k=>m[k]);if(new Set(ids).size!==3)throw Error('three different cards');
      SLOTS.forEach(k=>{P.beast[k]=take(P.hand,m[k])});const nx=(q.p+1)%s.players.length;
      if(nx===s.first){s.turn=s.first;say(s,{e:'reveal'});startTurn(s)}else s.ask={p:nx,do:'build'};break}
    case'draw':{let c;if(m.from==='deck')c=top(s);else{if(!Number.isInteger(m.from)||!s.row[m.from])throw Error('no such card');c=s.row.splice(m.from,1)[0];fillRow(s)}
      if(c)P.hand.push(c);say(s,{e:'draw',p:q.p,c:m.from==='deck'?null:c,mine:c});
      if(--s.draws<=0)s.ask={p:q.p,do:'main'};break}
    case'main':
      if(m.do==='splice'){if(s.spl>=RULE.splice)throw Error('two splices a turn');
        if(!SLOTS.includes(m.slot))throw Error('no such slot');const old=P.beast[m.slot];P.beast[m.slot]=take(P.hand,m.card);if(old)s.pile.push(old);s.spl++;say(s,{e:'splice',p:q.p,c:m.card,slot:m.slot,old})}
      else if(m.do==='forage'){const got=drawN(s,q.p,RULE.forage);say(s,{e:'forage',p:q.p,k:got.length});endTurn(s)}
      else if(m.do==='fight'){if(!targets(s).includes(m.t))throw Error('cannot fight that');
        s.fight={a:q.p,d:m.t,c:{}};s.fight.order=commitOrder(s);say(s,{e:'fight',p:q.p,t:m.t,wild:m.t==='wild'?s.wild:null});s.ask={p:s.fight.order[0],do:'commit'}}
      else throw Error('unknown move');
      break;
    case'commit':{const f=s.fight;if(!Array.isArray(m.cards)||m.cards.length>RULE.burn)throw Error('two cards at most');f.c[q.p]=m.cards.map(c=>take(P.hand,c));
      const nx=f.order[f.order.indexOf(q.p)+1];if(nx!=null)s.ask={p:nx,do:'commit'};else resolve(s);break}
    case'rip':{if(!SLOTS.includes(m.slot))throw Error('no such slot');ripPart(s,m.slot);break}
    case'keep':{const f=s.fight;if(m.graft){const old=P.beast[f.slot];P.trophies.push(old);P.beast[f.slot]=f.part;say(s,{e:'graft',p:q.p,c:f.part,slot:f.slot,old})} // the part it replaces goes on the trophy shelf instead
      else{P.trophies.push(f.part);say(s,{e:'trophy',p:q.p,c:f.part})}
      afterFight(s);break}
    case'discard':{if(!Array.isArray(m.cards)||m.cards.length!==q.n)throw Error('discard '+q.n);for(const c of m.cards)s.pile.push(take(P.hand,c));endTurn(s);break}
  }
  return s}
function resolve(s){const f=s.fight,A=s.players[f.a],W=f.d==='wild',D=foeOf(s,f.d);
  const la=lines(s,A,D,true),ld=lines(s,D,A,false);
  const burn=c=>c.reduce((m,x)=>m+C(x).adr,0);
  if(f.c[f.a].length)la.push(['Adrenaline',burn(f.c[f.a])]);
  if(W){f.flip=top(s);if(f.flip)ld.push(['Flipped card',C(f.flip).adr])}else if(f.c[f.d].length)ld.push(['Adrenaline',burn(f.c[f.d])]);
  const pa=sum(la),pd=sum(ld);let win;
  if(pa!==pd)win=pa>pd;else{const as=has(A,'swift'),ds=!W&&has(D,'swift');win=as&&!ds} // ties: Swift wins, otherwise the defender holds
  const tie=pa===pd;s.pile.push(...f.c[f.a],...(W?[f.flip].filter(Boolean):f.c[f.d]));
  f.win=win?f.a:f.d;f.lose=win?f.d:f.a;
  const e={e:'clash',a:f.a,d:f.d,wild:W?s.wild:null,la,ld,pa,pd,tie,win:f.win,ca:f.c[f.a],cd:W?[f.flip].filter(Boolean):f.c[f.d],ba:{...A.beast},bd:W?null:{...D.beast}};say(s,e);
  // a dead tie is a stand-off between players: nobody is hurt unless someone is Swift
  if(tie&&!W&&!has(A,'swift')&&!has(D,'swift')){say(s,{e:'standoff'});return afterFight(s)}
  if(W){
    if(win){A.trophies.push(s.wild);say(s,{e:'boss',p:f.a,c:s.wild});s.wild=s.bosses.shift()||null}
    else{const by=[...SLOTS].sort((x,y)=>C(A.beast[y])[y]-C(A.beast[x])[x]),k=has(A,'shed')?by[2]:by[0],reg=has(A,'regrow');
      const c=A.beast[k];A.beast[k]=null;s.pile.push(c);const got=drawN(s,f.a,RULE.mend+(reg?2:0));say(s,{e:'maul',p:f.a,c,slot:k,k:got.length})}
    return afterFight(s)}
  f.bounty=leader(s)===f.lose;
  s.ask={p:has(s.players[f.lose],'shed')?f.lose:f.win,do:'rip'}}
function ripPart(s,slot){const f=s.fight,L=s.players[f.lose],W=s.players[f.win];
  const venom=has(W,'venom'),reg=has(L,'regrow'),sp=has(L,'spines');
  f.slot=slot;f.part=L.beast[slot];L.beast[slot]=null;
  const got=venom?[]:drawN(s,f.lose,RULE.mend+(reg?2:0));
  let lost=0;if(sp)for(let i=0;i<2&&W.hand.length;i++){s.pile.push(W.hand.splice(Math.floor(rnd(s)*W.hand.length),1)[0]);lost++}
  if(f.bounty){W.trophies.push('bounty')}
  say(s,{e:'rip',p:f.win,l:f.lose,c:f.part,slot,k:got.length,venom,spines:lost,bounty:f.bounty});
  s.ask={p:f.win,do:'keep'}}
function afterFight(s){s.fight=null;
  const w=s.players.findIndex(p=>collection(p).size===5);if(w>=0)return finish(s,w);
  endTurn(s)}

// ---------- computer players ----------
// Level 1 plays loosely, level 2 plays well. They only use what a person in that seat could see.
const ADR=[1,2,3,4,5,6];
const perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
function val(b){ // how good a beast is in general
  const p={beast:b};let v=0;for(const k of SLOTS)if(b[k]){const c=C(b[k]);v+=c[k]+(c.kw[k]?({rend:1.4,scent:1.6,venom:.8,shell:1.4,spines:.7,regrow:.6,flight:1.2,swift:.6,shed:.7}[c.kw[k]]):0)-c.fame*.15}else v-=6;
  const q=kinOf(p);return v+(q==='pure'?3:q==='chimera'?1.6:0)}
// Chance of each total when a random hand of n cards burns its best two: a table made once by sampling the deck.
const BEST2=(()=>{const A=Object.values(CARDS).map(c=>c.adr),T=[];let x=7;const r=()=>(x=x*16807%2147483647)/2147483647;
  for(let n=0;n<=8;n++){const t=Array(13).fill(0);for(let k=0;k<3000;k++){const h=Array.from({length:n},()=>A[Math.floor(r()*A.length)]).sort((a,b)=>b-a);t[(h[0]||0)+(h[1]||0)]+=1/3000}T.push(t)}return T})();
const pUnder=(n,v)=>{let w=0;const t=BEST2[Math.min(8,n)];for(let k=0;k<13;k++)if(k*.88<v)w+=t[k];return w}; // people rarely burn their very best, hence .88
function pWin(s,i,t,best){ // rough chance that i beats t, given the most adrenaline i can burn
  const A=s.players[i],D=foeOf(s,t),d=pow(s,A,D,true)-pow(s,D,A,false);
  if(t==='wild')return ADR.filter(x=>d+best>x||(d+best===x&&has(A,'swift'))).length/6;
  return pUnder(D.hand.length,d+best)}
const burns=(H,cap)=>{const o=[[]];H.forEach((a,i)=>{o.push([a]);for(let j=i+1;j<H.length;j++)o.push([a,H[j]])});return o.map(c=>({c,v:c.reduce((m,x)=>m+C(x).adr,0),cost:c.reduce((m,x)=>m+1+C(x).adr*.12,0)})).sort((a,b)=>a.cost-b.cost)};
function bot(s,lvl){
  const q=s.ask,i=q.p,P=s.players[i];lvl=lvl||P.bot||2;const H=P.hand,R=()=>Math.random();
  const adrs=H.map(c=>C(c).adr).sort((a,b)=>b-a);
  if(q.do==='build'){let best=null,bv=-99;for(const a of H)for(const b of H)for(const c of H)if(a!==b&&b!==c&&a!==c){const v=val({head:a,body:b,limbs:c})+(lvl<2?R()*7:0)-[a,b,c].reduce((m,x)=>m+C(x).adr*.15,0);if(v>bv){bv=v;best={head:a,body:b,limbs:c}}}return best}
  if(q.do==='draw'){let best={from:'deck'},bv=lvl<2?R()*3:1.3;s.row.forEach((c,j)=>{let v=C(c).adr*.35;for(const k of SLOTS)v=Math.max(v,val({...P.beast,[k]:c})-val(P.beast)+.4);if(lvl<2)v*=R();if(v>bv){bv=v;best={from:j}}});return best}
  if(q.do==='main'){
    if(s.spl<RULE.splice){let best=null,bv=whole(P)?1.1:-99;
      for(const c of H)for(const k of SLOTS){const v=val({...P.beast,[k]:c})-val(P.beast)-C(c).adr*.18+(lvl<2?R()*2-1:0);if(v>bv){bv=v;best={do:'splice',card:c,slot:k}}}
      if(best)return best}
    const T=targets(s);if(T.length){const ld=leader(s);let best=null,bv=(lvl<2?.9:.75)-Math.max(0,H.length-4)*.35;
      for(const t of T){const w=pWin(s,i,t,(adrs[0]||0)+(adrs[1]||0));let gain;
        if(t==='wild'){gain=C(s.wild).fame;if(!collection(P).has(C(s.wild).kin))gain+=collection(P).size*.3}
        else{const D=s.players[t];gain=Math.max(...SLOTS.map(k=>C(D.beast[k]).fame+(collection(P).has(C(D.beast[k]).kin)?0:collection(P).size>=4?20:collection(P).size*.3)))+(t===ld?1:0)+.5}
        const risk=t==='wild'?1.6:2.6,v=w*gain-(1-w)*risk+(lvl<2?R()*2-1:R()*.3);if(v>bv){bv=v;best=t}}
      if(best!=null)return{do:'fight',t:best}}
    return{do:'forage'}}
  if(q.do==='commit'){const f=s.fight,me=i===f.a,foe=me?f.d:f.a,E=foeOf(s,foe),O=burns(H),
      d=pow(s,P,E,me)-pow(s,E,P,!me),max=O.reduce((m,o)=>Math.max(m,o.v),0);
    if(f.open===foe){const x=f.c[foe].reduce((m,c)=>m+C(c).adr,0);return{cards:(O.find(o=>d+o.v>x)||O[0]).c}} // sees the foe's cards: spend the least that wins
    if(lvl<2){const k=Math.floor(R()*3);return{cards:[...H].sort(()=>R()-.5).slice(0,k)}}
    // weigh each option: chance to win against what it costs; how many cards the foe already put down is public
    const seen=foe!=='wild'&&f.c[foe]?f.c[foe].length:null;
    const p=v=>{if(foe==='wild')return ADR.filter(x=>d+v>x).length/6;if(seen===0)return d+v>0?1:0;if(seen===1)return ADR.filter(x=>d+v>x).length/6;return pUnder(E.hand.length+(seen||0),d+v)};
    const stake=foe==='wild'?C(s.wild).fame+1.5:4.5;let best=[],bv=-99;
    for(const o of O){const v=p(o.v)*stake-o.cost*.55+R()*.5;if(v>bv){bv=v;best=o.c}}return{cards:best}}
  if(q.do==='rip'){const f=s.fight,L=s.players[f.lose],mine=i===f.lose;
    if(mine)return{slot:[...SLOTS].sort((a,b)=>C(L.beast[a])[a]+C(L.beast[a]).fame-C(L.beast[b])[b]-C(L.beast[b]).fame)[0]};
    const col=collection(P),v=k=>{const c=C(L.beast[k]);return c.fame*1.3+c[k]*.25+(col.has(c.kin)?0:col.size>=4?50:col.size*.4)};return{slot:[...SLOTS].sort((a,b)=>v(b)-v(a))[0]}}
  if(q.do==='keep'){const f=s.fight,c=C(f.part),g=val({...P.beast,[f.slot]:f.part})-val(P.beast),col=collection(P);
    if(col.size===4&&!col.has(c.kin))return{graft:false};const o=C(P.beast[f.slot]);if(col.size===4&&!col.has(o.kin))return{graft:true};return{graft:g>(c.fame-o.fame)*1.8}}
  if(q.do==='discard')return{cards:[...H].sort((a,b)=>C(a).adr+Math.max(...SLOTS.map(k=>C(a)[k]))*.8-C(b).adr-Math.max(...SLOTS.map(k=>C(b)[k]))*.8).slice(0,q.n)};
}
// What the player in one seat is allowed to know. This is all that is ever sent to their browser.
function view(s,seat){const v=JSON.parse(JSON.stringify(s)),hide=a=>a.map(()=>null);
  delete v.seed;v.deck=v.deck.length;v.pile=v.pile.length;v.bosses=v.bosses.length;
  v.players.forEach((p,i)=>{if(i!==seat){p.hand=hide(p.hand);if(v.ask&&v.ask.do==='build')p.beast={head:null,body:null,limbs:null}}}); // first beasts are built in secret
  v.ev.forEach(e=>{if(e.p!==seat)delete e.mine});
  v.ev=v.ev.slice(-30);
  if(v.fight&&!v.over)for(const k in v.fight.c)if(+k!==seat&&!(v.fight.open===+k))v.fight.c[k]=hide(v.fight.c[k]);
  return v}
// Try a move on a copy, so an illegal one changes nothing.
function tryMove(s,m){const c=JSON.parse(JSON.stringify(s));try{return apply(c,m)}catch(e){return null}}
G.WBE={view,tryMove,sizeOf,RULE,C,newGame,apply,bot,lines,sum,pow,whole,kinOf,has,fame,collection,leader,targets,foeOf,val};
})(globalThis);
