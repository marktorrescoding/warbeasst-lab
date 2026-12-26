// Plays thousands of games between computer players and prints what a designer wants to know.
// node cards/sim.js [games per table size] [fame to win]
require('./data.js');require('./engine.js');
const{CARDS,BOSS,SLOTS,KW,KIN}=WBD,E=WBE,N=+process.argv[2]||2000,FAME=+process.argv[3]||0;
if(process.env.R)Object.assign(WBE.RULE,JSON.parse(process.env.R));if(process.env.B)for(const b of Object.values(WBD.BOSS))b.pow+=+process.env.B;
const pct=(a,b)=>(100*a/Math.max(1,b)).toFixed(0)+'%';
function play(lv,seed){const s=E.newGame(lv.map((l,i)=>({n:'P'+i,bot:l})),{seed,fame:FAME||undefined}),st={fights:0,att:0,close:0,wild:0,wildW:0,stand:0,leads:0,ld:-1,flip:0,kwF:{},kwW:{},pure:0,chi:0,plain:0,turns:0,forage:0,margin:0,kinW:{pure:[0,0],chimera:[0,0],'':[0,0]},half:null,graft:0,size:0};let g=0;
  while(!s.over){if(++g>6000)throw Error('endless game '+seed);const n0=s.n;E.apply(s,E.bot(s));
    for(const e of s.ev.slice(-(s.n-n0)||s.ev.length)){if(e.e==='turn'){st.turns++;const k=E.kinOf(s.players[e.p]);k==='pure'?st.pure++:k==='chimera'?st.chi++:st.plain++;const l=E.leader(s);if(l>=0&&l!==st.ld){if(st.ld>=0)st.leads++;st.ld=l}if(st.half==null&&Math.max(...s.players.map(E.fame))>=s.rule.fame/2)st.half=l}
      if(e.e==='forage')st.forage++;if(e.e==='standoff')st.stand++;if(e.e==='graft')st.graft++;
      if(e.e==='clash'){if(e.wild){st.wild++;if(e.win===e.a)st.wildW++;continue}st.fights++;if(e.win===e.a)st.att++;if(Math.abs(e.pa-e.pd)<=3)st.close++;st.margin+=Math.abs(e.pa-e.pd);
        const base=l=>l.filter(x=>x[0]!=='Adrenaline').reduce((m,x)=>m+x[1],0);if((base(e.la)>base(e.ld))!==(e.win===e.a))st.flip++;
        for(const[b,w]of[[e.ba,e.win===e.a],[e.bd,e.win===e.d]]){const k=E.kinOf({beast:b});st.kinW[k][0]++;if(w)st.kinW[k][1]++;for(const sl of SLOTS){const kw=E.C(b[sl]).kw[sl];if(kw){st.kwF[kw]=(st.kwF[kw]||0)+1;if(w)st.kwW[kw]=(st.kwW[kw]||0)+1}}}}}}
  return{s,st}}
for(const n of[2,3,4,5]){const a={},add=(k,v)=>a[k]=(a[k]||0)+v,kF={},kW={},km={pure:[0,0],chimera:[0,0],'':[0,0]};let R=[];const seat=Array(n).fill(0);
  for(let i=0;i<N;i++){const{s,st}=play(Array(n).fill(2),i*7+n);R.push(s.round);const w=s.over.win;if(w.length===1){seat[(w[0]-s.first+n)%n]++;if(st.half>=0&&st.half!=null){add('hn',1);if(st.half!==w[0])add('come',1)}}else add('tie',1);
    if(s.over.how==='collection')add('col',1);if(s.dry)add('dry',1);for(const k of['fights','att','close','wild','wildW','stand','leads','flip','pure','chi','plain','turns','forage','margin','graft'])add(k,st[k]);
    for(const k in st.kwF){kF[k]=(kF[k]||0)+st.kwF[k];kW[k]=(kW[k]||0)+(st.kwW[k]||0)}for(const k in km){km[k][0]+=st.kinW[k][0];km[k][1]+=st.kinW[k][1]}
    const f=s.players.map(E.fame).sort((x,y)=>y-x);add('gap',f[0]-f[n-1])}
  R.sort((x,y)=>x-y);
  console.log(`\n== ${n} players: rounds ${R[N*.1|0]}/${R[N>>1]}/${R[N*.9|0]} (short/typical/long), turns ${(a.turns/N).toFixed(0)}, wins by seat ${seat.map(x=>pct(x,N)).join(' ')}, ties ${pct(a.tie||0,N)}`);
  console.log(`   player fights ${(a.fights/N).toFixed(1)}, attacker wins ${pct(a.att,a.fights)}, within 3 points ${pct(a.close,a.fights)}, adrenaline changed the winner ${pct(a.flip,a.fights)}, stand-offs ${pct(a.stand,a.fights)}`);
  console.log(`   boss fights ${(a.wild/N).toFixed(1)}, won ${pct(a.wildW,a.wild)} | foraged ${pct(a.forage,a.turns)} of turns | grafts ${(a.graft/N).toFixed(1)}`);
  console.log(`   lead changes ${(a.leads/N).toFixed(1)}, half-way leader loses ${pct(a.come||0,a.hn)}, won by full collection ${pct(a.col||0,N)}, deck ran dry ${pct(a.dry||0,N)}, first-to-last gap ${(a.gap/N).toFixed(1)}`);
  console.log(`   turns as purebred ${pct(a.pure,a.turns)}, chimera ${pct(a.chi,a.turns)} | fight win rate purebred ${pct(km.pure[1],km.pure[0])}, chimera ${pct(km.chimera[1],km.chimera[0])}, neither ${pct(km[''][1],km[''][0])}`);
  console.log('   abilities, fights won: '+Object.keys(KW).map(k=>`${KW[k].n} ${pct(kW[k]||0,kF[k])}`).join(', '))}
{let w=0,t=0;for(let i=0;i<N;i++){const{s}=play([2,1,1,1],i+9e5);t++;if(s.over.win.includes(0))w++}console.log(`\nSkill: one good player against three loose ones wins ${pct(w,t)} (25% would be pure luck)`)}
if(process.argv.includes('--deck')){for(const k in KIN)console.log(KIN[k].pl,Object.values(CARDS).filter(c=>c.kin===k).length);for(const z of'SML')console.log(z,Object.values(CARDS).filter(c=>c.size===z).length);for(const c of Object.values(CARDS).sort((a,b)=>a.adr-b.adr))console.log(c.id,c.size,c.head,c.body,c.limbs,'adr',c.adr,'fame',c.fame)}
