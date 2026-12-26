// node cards/sim.js 300 : plays computer games and prints how long they run and what wins.
// Other rules as JSON: node cards/sim.js 300 '{"rounds":10,"turn":"three"}'. A third argument picks the player counts: 2,3
require('./data.js');require('./engine.js');const E=WBE,N=+process.argv[2]||300,rule=JSON.parse(process.argv[3]||'{}'),SZ=(process.argv[4]||'2,3,4,5').split(',').map(Number),pc=x=>Math.round(x*100)+'%';
function play(n,lv,seed){let s=E.newGame(Array.from({length:n},(_,i)=>({n:'P'+i,bot:lv[i]||2})),{seed,rule});const c={play:0,attack:0,merge:0,kills:0,early:0,lost:0,poison:0},kept={};c.pair=0;c.whunt=0;c.forage=0;c.wpair=0;let half=null,k=0;
  while(!s.over){if(k++>3000)throw Error('never ends');const p=s.ask.p,b=s.n;s=E.apply(s,E.bot(E.view(s,p),lv[p]||2));
    for(const e of s.ev.filter(e=>e.i>b)){if(e.e in c)c[e.e]++;if(e.e==='attack'){c.whunt+=E.forager(e.a);c.kills+=e.r.dh<=0;c.lost+=e.r.ah<=0;c.early+=e.r.dh<=0&&!E.merged(e.d)}if(e.e==='merge'&&e.x.u)e.x.w?c.wpair++:c.pair++;if(e.e==='merge')for(const{k:q}of E.halves(e.x))kept[q]=(kept[q]||0)+1}
    if(!half&&s.round>s.rule.rounds/2)half=s.players.map(E.best)}
  return{s,c,half,kept}}
const KW={},KM={};
for(const n of SZ){const T={},seat=Array(n).fill(0);let flip=0,tie=0,none=0,mw=0;
  for(let g=0;g<N;g++){const{s,c,half,kept}=play(n,[],g*7+n);for(const k in c)T[k]=(T[k]||0)+c[k];for(const k in kept)KM[k]=(KM[k]||0)+kept[k];const w=s.over.win[0];if(s.over.win.length>1)tie++;seat[(w-s.first+n)%n]++;
    const x=[...s.players[w].field].sort((a,b)=>E.power(b)-E.power(a))[0];if(!x)none++;else{mw+=E.merged(x);if(E.merged(x))for(const{k:q}of E.halves(x))KW[q]=(KW[q]||0)+n/2.5}
    if(half&&half.indexOf(Math.max(...half))!==w)flip++}
  const f=k=>(T[k]/N/n).toFixed(1);console.log(`${n} players: each ${f('play')} plays, ${f('attack')} attacks (${f('whunt')} by weak ones), ${f('forage')} forages, ${f('merge')} merges (${f('pair')} two strong, ${f('wpair')} two weak), ${f('kills')} kills (${f('early')} before merging), ${f('lost')} died attacking | winner is a hybrid ${pc(mw/N)}, halfway leader loses ${pc(flip/N)}, ties ${pc(tie/N)}, empty table ${pc(none/N)} | wins by turn order ${seat.map(x=>pc(x/N)).join(' ')}`)}
console.log('terms, how well a merged creature with it does (1 is average): '+Object.keys(KM).map(k=>[k,(KW[k]||0)/KM[k]]).map(([k,v],_,L)=>[k,v/(L.reduce((m,x)=>m+x[1],0)/L.length)]).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v.toFixed(2)).join(', '));
let w=0;for(let g=0;g<N;g++)w+=play(4,[2,1,1,1],g).s.over.win.includes(0);console.log(`a careful player beats three random ones ${pc(w/N)} (25% would be luck)`);
