"""Creature share codes (WB2-...) store list positions. Lists may only grow at the end, and every mutation must round-trip."""
import json, pathlib
SNAP = pathlib.Path(__file__).with_name("code_lists.json")
LISTS = ["CSP", "CTR", "CAUG", "CBM", "FLO_IDS", "ABO_BM", "Object.keys(FUSE)"]

async def run(b, url, update=False):
    fails = []
    pg = await b.new_page()
    await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded"); await pg.wait_for_timeout(1200)
    cur = {k: await pg.evaluate(f"{k}.slice ? {k}.slice() : {k}") for k in LISTS}
    if update or not SNAP.exists():
        SNAP.write_text(json.dumps(cur, indent=1)); print("  wrote code_lists.json snapshot")
    snap = json.loads(SNAP.read_text())
    for k in LISTS:
        old, new = snap.get(k, []), cur[k]
        if new[:len(old)] != old:
            i = next(i for i, (a, c) in enumerate(zip(old, new)) if a != c) if any(a != c for a, c in zip(old, new)) else len(new)
            fails.append(f"{k} changed order at position {i} (was {old[i:i+3]}, now {new[i:i+3]}): append new entries at the end only")
    print(f"  list order: {'ok' if not fails else 'BROKEN'} ({', '.join(f'{k} {len(cur[k])}' for k in LISTS)})")
    rt = await pg.evaluate("""()=>{const bad=[];for(const k of CBM)for(const extra of [{},{abo:{n:1}},{flora:FLO_IDS[0]}]){
        const c=Object.assign(mkC({a:'lion',b:'eagle',p:randPicks()},1),extra);c.bm=[k];c.lvl=7;c.nick='Test';const o=unpackC(codeOf(c).slice(4));
        if(o.bm[0]!==k||o.lvl!==7||o.nick!=='Test')bad.push(k+' '+JSON.stringify(extra))}return bad}""")
    print(f"  {await pg.evaluate('CBM.length')} mutations round-trip through share codes: {'ok' if not rt else str(len(rt))+' failed'}")
    fails += [f"share code round-trip failed: {x}" for x in rt]
    ab = await pg.evaluate("""()=>{const bad=[],mk=(abo,fs)=>Object.assign(mkC({a:'lion',b:'eagle',p:randPicks()},1),{abo,fs});
      for(let v=0;v<ABOF.length;v++)for(const bm of [[],['venom','hide','regen']]){const c=mk({n:3,v},0);c.bm=bm;const o=unpackC(codeOf(c).slice(4));if(!o.abo||o.abo.v!==v||o.abo.n!==3||o.bm.length!==bm.length)bad.push('body '+v+' lost in the code')}
      if(aboV(mk({n:1},7))!==7%ABOF.length)bad.push('an old abomination without a body gets a wrong one');
      const r=Math.random,got=[];Math.random=()=>0;GS.aboN=0;for(let i=0;i<6;i++){const c=mk(undefined,0);rollAbo(c,1);got.push(c.abo.v)}Math.random=r;if(got.join()!=='0,1,2,3,4,0')bad.push('bodies do not take turns: '+got);
      if(new Set(ABOF.map((_,v)=>svgOf(resolveC(mk({n:0,v},0)),'t'+v,{fseed:1,lvl:3}))).size!==ABOF.length)bad.push('bodies look alike');return bad}""")
    print(f"  abominations: bodies cycle and survive share codes: {'ok' if not ab else ab}"); fails += ab
    await pg.close()
    return fails
