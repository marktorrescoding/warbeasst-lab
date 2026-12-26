// Warbeast: Splice. Rules engine and computer players. No screen code: state is plain JSON, so it can be saved, tested, or sent over a network.
// newGame() -> state.  state.ask says who must decide what.  apply(state, move) carries it out.  bot(state) returns a sensible move.
// Moves. Draft: {keep:[card,card]}. A turn is one card play plus one hunt (attack), merge or forage, in any order, until {do:'end'}:
// {do:'play',card} {do:'attack',by,at} {do:'forage',by} {do:'merge',a,b,top}: any two unmerged creatures, top is the id (a or b) of the one whose top half goes on top
(function(G){
const{CARDS,KW}=G.WBD,V=8;
// turn: 'two' = a play and a hunt, merge or forage; 'three' = a play, an attack and a merge; 'one' = a single action
// food: what everyone starts with. lead: extra food for whoever goes first, with 3 or more players. cost: food to play a strong card whose numbers add up to 12 or less, 15 or less, or more (weak ones are free).
// prey: food for hunting down a weak, a strong or a merged creature. forage: food a weak creature finds.
const RULE={rounds:8,turn:'two',pack:10,keep:2,passes:4,food:2,lead:1,cost:[1,2,3],prey:[1,2,3],forage:1};
const C=id=>CARDS[id];
const rnd=s=>{s.seed=(s.seed+0x6D2B79F5)|0;let t=Math.imul(s.seed^s.seed>>>15,1|s.seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=(s,a)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// ---------- a creature in play ----------
// {id, w (weak card), g (strong card), u (the second card when two of the same kind are merged), t (hybrids: the card whose top half shows), dmg (damage so far), psn (poison waiting for its next turn),
//  rest (2 after a hybrid attacks or a weak one forages, or a Slow one is played or merged: no attacking or merging until it's 0; counts down at the start of its owner's turns), fresh (played this turn: in the "Just played" area until the turn ends), hid (camouflaged)}
const duo=x=>[x.w||x.g,x.u||(x.w&&x.g)||null]; // its one or two cards, the weak one first
// The whole game: purple is the tens, green the ones. Two of the same kind only add up, so they stay small.
const num=(x,k)=>{const[a,b]=duo(x);return!b?C(a)[k]:x.u?C(a)[k]+C(b)[k]:C(a)[k]*10+C(b)[k]};
const atk=x=>num(x,'atk'),max=x=>num(x,'hp'),hp=x=>max(x)-x.dmg,merged=x=>!!duo(x)[1],power=x=>atk(x)+hp(x);
// The halves in use: top and bottom of the same card, or of two cards once merged. val adds up a term, so Armor 2 over Armor 3 is Armor 5.
const parts=x=>{const[a,b]=duo(x);return!b?[a,a]:x.t===b?[b,a]:[a,b]},halves=x=>{const[a,b]=parts(x);return[C(a).top,C(b).low]};
const has=(x,k)=>halves(x).some(h=>h.k===k),val=(x,k)=>halves(x).reduce((m,h)=>m+(h.k===k?h.n:0),0);
const best=p=>p.field.reduce((m,x)=>Math.max(m,power(x)),0),total=p=>p.field.reduce((m,x)=>m+power(x),0);
const find=(s,id)=>{for(let p=0;p<s.players.length;p++){const x=s.players[p].field.find(y=>y.id===id);if(x)return{p,x}}return null};
const canHit=(s,p,x)=>{if(x.hid)return false;const L=s.players[p].field.filter(y=>has(y,'guard')&&!y.hid);return!L.length||L.includes(x)};
const ready=x=>!x.fresh&&!x.rest;
// What an attack will do, before it is done. The screen shows this and the rules use it, so they can never disagree. Nothing is left to chance.
function fight(a,d){
  const toD=Math.max(0,atk(a)+val(a,'bite')-val(d,'armor')),toA=Math.max(0,atk(d)+val(d,'spines')-val(a,'dodge'));
  return{toD,toA,dh:Math.max(0,hp(d)-toD),ah:Math.max(0,hp(a)-toA)}}
const cost=(s,c)=>{const q=C(c),n=q.atk+q.hp;return q.weak?0:s.rule.cost[n<13?0:n<16?1:2]};
const meat=(s,x)=>s.rule.prey[merged(x)?2:x.g?1:0];
const forager=x=>!!x.w&&!merged(x); // anything can hunt, but only a weak creature on its own can forage
// Carry a worked-out attack through on the table. x attacks y.
function strike(s,x,y,r){
  const P=s.players[find(s,x.id).p],Q=s.players[find(s,y.id).p];
  y.dmg=max(y)-r.dh;x.dmg=max(x)-r.ah;y.psn=Math.max(y.psn,val(x,'venom'));x.psn=Math.max(x.psn,val(y,'venom'));if(merged(x))x.rest=2;
  if(r.dh<=0){P.kills++;if(r.ah>0)P.food+=meat(s,y)}if(r.ah<=0)Q.kills++; // food is only for a hunter that lives to eat
  P.field=P.field.filter(z=>hp(z)>0);Q.field=Q.field.filter(z=>hp(z)>0)}

const say=(s,e)=>{s.n++;s.ev.push({i:s.n,...e});if(s.ev.length>60)s.ev.shift()},snap=x=>({...x});
// Camouflage and Slow both start when a creature is played or merged.
const settle=x=>{x.hid=has(x,'camo');if(has(x,'slow'))x.rest=2;return x};
const fresh=(id,c)=>{const x={id,w:C(c).weak?c:null,g:C(c).weak?null:c,t:null,dmg:0,psn:0,rest:0,fresh:true,hid:false};return settle(x)};
function newGame(who,o={}){
  const s={v:V,seed:o.seed==null?Math.floor(Math.random()*2**31):o.seed,rule:{...RULE,...o.rule},n:0,ev:[],players:who.map(w=>typeof w==='string'?{n:w,bot:2}:w).map(w=>({n:w.n,bot:w.bot||0,hand:[],field:[],kills:0,food:0})),packs:[],pass:1,turn:0,round:0,uid:0,did:{},over:null};
  // Every pack is half weak, half strong, so everyone can merge something.
  const L=shuffle(s,Object.keys(CARDS).filter(c=>C(c).weak)),H=shuffle(s,Object.keys(CARDS).filter(c=>!C(c).weak)),h=s.rule.pack/2;
  s.packs=s.players.map(()=>shuffle(s,[...L.splice(0,h),...H.splice(0,h)]));
  s.first=Math.floor(rnd(s)*s.players.length);s.players.forEach((p,i)=>{p.food=s.rule.food+(i===s.first&&s.players.length>2?s.rule.lead:0)});s.ask={p:0,do:'draft'};return s}

// Which kinds of action are still open this turn.
const open=s=>{if(s.last)return{play:false,attack:!s.did.attack,merge:false};const d=s.did,t=s.rule.turn,any=d.play||d.attack||d.merge;return t==='one'?{play:!any,attack:!any,merge:!any}:t==='three'?{play:!d.play,attack:!d.attack,merge:!d.merge}:{play:!d.play,attack:!d.attack&&!d.merge&&!d.forage,merge:!d.attack&&!d.merge&&!d.forage}};
// x and y become one creature, in x's place, with top (an id) on top. It starts clean: no damage, no poison. Only its own Camouflage or Slow applies.
const join=(x,y,top)=>{const a=x.w||x.g,b=y.w||y.g,t=top===y.id?b:a,mix=!!x.w!==!!y.w;Object.assign(x,mix?{w:x.w||y.w,g:x.g||y.g}:{u:b},{t,dmg:0,psn:0,rest:0});settle(x)};
// Turns always go round in the same order, so everyone gets one turn to answer whatever anyone does. To make up for that, everyone except
// the last player gets one last hunt after the final round (s.last): no playing or merging, and nothing can hide from it, so no merge goes unanswered.
const ord=s=>{const n=s.players.length;return Array.from({length:n},(_,i)=>(s.first+i)%n)};
function moves(s){ // everything the player on turn may do
  const p=s.turn,me=s.players[p],o=open(s),M=[];
  if(o.play)for(const card of me.hand)if(cost(s,card)<=me.food)M.push({do:'play',card});
  if(o.merge)for(const x of me.field)if(forager(x)&&ready(x))M.push({do:'forage',by:x.id});
  if(o.merge){const F=me.field.filter(x=>ready(x)&&!merged(x));F.forEach((a,i)=>{for(const b of F.slice(i+1))for(const top of[a.id,b.id])M.push({do:'merge',a:a.id,b:b.id,top})})}
  if(o.attack)for(const a of me.field.filter(ready))s.players.forEach((q,j)=>{if(j!==p)for(const d of q.field)if(canHit(s,j,d))M.push({do:'attack',by:a.id,at:d.id})});
  M.push({do:'end'});return M}

function begin(s){ // start the turn of s.turn, passing over anyone with nothing to do
  for(;;){
    s.did={};const me=s.players[s.turn],p=s.turn;
    for(const x of me.field){x.hid=false;if(x.rest)x.rest--;
      if(x.psn){const n=x.psn;x.dmg+=n;x.psn=0;say(s,{e:'poison',p,x:snap(x),n,h:Math.max(0,hp(x))})}
      if(hp(x)>0)x.dmg=Math.max(0,x.dmg-val(x,'regrow'))}
    me.field=me.field.filter(x=>hp(x)>0);
    if(moves(s).length>1)break;
    if(!s.last)say(s,{e:'skip',p});
    if(next(s))return}
  s.ask={p:s.turn,do:'turn'}}
// Your turn ends: what you just played moves into your main area, where it can act and be attacked.
function next(s){for(const x of s.players[s.turn].field)x.fresh=false;const L=ord(s),k=L.indexOf(s.turn);if(s.last&&k>=L.length-2){end(s);return true}
  if(k<L.length-1){s.turn=L[k+1];return false}
  s.turn=s.first;if(s.round>=s.rule.rounds){s.last=true;for(const p of s.players)for(const x of p.field)x.hid=false}else s.round++;
  say(s,{e:'start',p:s.turn,r:s.round,last:s.last});return false}
function end(s){const k=p=>best(p)*1e4+total(p)*20+p.kills,m=Math.max(...s.players.map(k));s.over={win:s.players.map((_,i)=>i).filter(i=>k(s.players[i])===m)};s.ask=null}

function apply(s0,m){ // throws when the move isn't allowed
  const s=JSON.parse(JSON.stringify(s0)),a=s.ask,no=t=>{throw Error(t)};if(!a||!m)no('no move');const p=a.p,me=s.players[p];
  if(a.do==='draft'){
    const K=m.keep,P=s.packs[p];if(!Array.isArray(K)||K.length!==s.rule.keep||new Set(K).size!==K.length||K.some(c=>!P.includes(c)))no('pick from the pack');
    s.packs[p]=P.filter(c=>!K.includes(c));me.hand.push(...K);say(s,{e:'draft',p});
    if(p+1<s.players.length)s.ask={p:p+1,do:'draft'};
    else if(s.pass<s.rule.passes){s.pass++;s.packs.unshift(s.packs.pop());s.ask={p:0,do:'draft'}}
    else{s.packs=[];s.turn=s.first;s.round=1;say(s,{e:'start',p:s.first,r:1});s.ask={p:s.turn,do:'turn'}}
    return s}
  const o=open(s);
  if(m.do==='end'){if(!next(s))begin(s);return s}
  if(!o[m.do==='forage'?'merge':m.do])no('no such action left this turn');
  if(m.do==='play'){if(!me.hand.includes(m.card))no('not in hand');if(cost(s,m.card)>me.food)no('not enough food');me.food-=cost(s,m.card);me.hand=me.hand.filter(c=>c!==m.card);
    me.field.push(fresh(++s.uid,m.card));say(s,{e:'play',p,c:m.card})}
  else if(m.do==='forage'){const x=me.field.find(y=>y.id===m.by);if(!x||!forager(x)||!ready(x))no('only a weak creature can forage');me.food+=s.rule.forage;x.rest=2;say(s,{e:'forage',p,x:snap(x)})}
  else if(m.do==='merge'){const x=me.field.find(y=>y.id===m.a),y=me.field.find(z=>z.id===m.b);if(!x||!y||x===y||merged(x)||merged(y)||!ready(x)||!ready(y))no('merge two creatures that were already in play');
    if(m.top!==m.a&&m.top!==m.b)no('choose whose half goes on top');join(x,y,m.top);
    me.field=me.field.filter(z=>z!==y);say(s,{e:'merge',p,x:snap(x)})}
  else{const x=me.field.find(y=>y.id===m.by),f=find(s,m.at);if(!x||!ready(x)||!f||f.p===p||!canHit(s,f.p,f.x))no('not a target');
    const r=fight(x,f.x);say(s,{e:'attack',p,q:f.p,a:snap(x),d:snap(f.x),r});strike(s,x,f.x,r)}
  s.did[m.do]=1;
  if(moves(s).length<2&&!next(s))begin(s);
  return s}
const tryMove=(s,m)=>{try{return apply(s,m)}catch(e){return null}};

// What one player may know. Everyone else's hand and pack are blanked out, so this is safe to send to another person's phone.
function view(s,i){const v=JSON.parse(JSON.stringify(s));delete v.seed;
  v.players.forEach((p,j)=>{if(j!==i)p.hand=p.hand.map(()=>null)});
  // your pack is yours to look at until you have picked from it
  const mine=s.ask&&s.ask.do==='draft'&&s.ask.p<=i;v.packs=v.packs.map((p,j)=>j===i&&mine?p:p.map(()=>null));
  return v}

// ---------- computer players: they see only a view ----------
const lite=s=>({...s,ev:[],packs:[],did:{...s.did},players:s.players.map(p=>({...p,field:p.field.map(snap)}))});
const kv=x=>halves(x).reduce((m,h)=>m+KW[h.k].v*(h.n||1),0);
function rate(s,i){ // how good the table looks for player i
  const left=(s.rule.rounds-s.round)/s.rule.rounds;
  const one=p=>{const P=p.field.map(x=>power(x)-Math.min(hp(x)-1,x.psn)+left*kv(x)*(merged(x)?.6:.15)-(x.rest?left*3:0)).sort((a,b)=>b-a);
    let v=(P[0]||0)+.35*(P[1]||0)+.15*P.slice(2).reduce((a,b)=>a+b,0);
    if(left>0){const w=p.field.filter(x=>!merged(x)&&x.w).length,g=p.field.filter(x=>!merged(x)&&x.g).length;v+=left*((w&&g?16:0)+w*4+Math.min(g,2)*1.5)}
    const need=p===s.players[i]?p.hand.reduce((m,c)=>m+(c?cost(s,c):0),0):2;
    v+=(Math.min(p.food,need)*3.2+Math.max(0,p.food-need)*.3)*left;
    return v};
  const L=s.players.map(one),o=L.filter((_,j)=>j!==i);return L[i]*1.1-Math.max(...o)*.8-o.reduce((a,b)=>a+b,0)/o.length*.35}
const later=(s,i,j)=>{const L=ord(s),a=L.indexOf(i),b=L.indexOf(j);return s.last?b>a&&b<L.length-1:b>a||b<L.length-1}; // does j still get a turn after i in the final round or the last hunt?
// ok: which moves it may consider, for testing strategies.
function bot(v,lvl=2,ok=()=>true){const a=v.ask,i=a.p,me=v.players[i],R=Math.random;
  if(a.do==='draft'){const P=[...v.packs[i]],K=[];
    while(K.length<v.rule.keep){const H=[...me.hand,...K],w=H.filter(c=>C(c).weak).length,g=H.length-w;
      const f=c=>{const x=C(c);return lvl<2?R():(x.atk+x.hp-(x.weak?4:16))*(x.weak?2:1)+[x.top,x.low].reduce((m,h)=>m+KW[h.k].v*(h.n||1),0)*.25+(x.weak?g-w:w-g)*3+R()*.8};
      P.sort((x,y)=>f(y)-f(x));K.push(P.shift())}
    return{keep:K}}
  const M=moves(v).filter(ok);if(lvl<2)return M[Math.floor(R()*M.length)];
  const base=lite(v);let top=null,bs=-1e9;
  for(const m of M){const t=lite(base);let bonus=0;
    if(m.do==='forage'){t.players[i].food+=v.rule.forage;find(t,m.by).x.rest=2}
    else if(m.do==='play'){const c=C(m.card);t.players[i].food-=cost(v,m.card);t.players[i].hand=t.players[i].hand.filter(c=>c!==m.card);t.players[i].field.push(fresh(-1,m.card));bonus=c.weak?1:.3}
    else if(m.do==='merge'){const F=t.players[i],x=F.field.find(z=>z.id===m.a),y=F.field.find(z=>z.id===m.b);join(x,y,m.top);F.field=F.field.filter(z=>z!==y)}
    else if(m.do==='attack'){const x=find(t,m.by).x,y=find(t,m.at).x;strike(t,x,y,fight(x,y))}
    const x0=rate(t,i);let w=x0; // the worst any rival could do about it with an attack
    t.players.forEach((q,j)=>{if(j===i||v.round===v.rule.rounds&&!later(v,i,j))return;const was=rate(t,j);
      for(const y of q.field)if(y.rest<2)for(const d of t.players[i].field)if(canHit(t,i,d)){const u=lite(t),e=find(u,y.id).x,z=find(u,d.id).x;strike(u,e,z,fight(e,z));if(rate(u,j)>was+.5)w=Math.min(w,rate(u,i))}});
    const x=x0*.45+w*.55+bonus+R()*.4;if(x>bs){bs=x;top=m}}
  return top}
G.WBE={V,RULE,C,newGame,apply,tryMove,view,bot,moves,open,fight,atk,hp,max,merged,duo,parts,power,has,val,halves,best,total,find,canHit,ready,cost,meat,forager,ord};
})(globalThis);
if(typeof module!=='undefined')module.exports=globalThis.WBE;
