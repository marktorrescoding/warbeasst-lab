"""The Journal's side tabs: every tab opens, they fold and unfold on phone and desktop, and nothing scrolls sideways."""

JS = r"""async phone=>{const bad=[],ok=(c,m)=>{if(!c)bad.push(m)};GS.labUp=GS.labUp||{};delete GS.jfold;JTAB='story';showTab('journal');renderJournal();const W=$('jwrap'),fold=()=>W.classList.contains('jshut'),wide=()=>document.documentElement.scrollWidth<=innerWidth+1;
ok(fold()===phone,'wrong state at the start');ok($('jtabs').getBoundingClientRect().left<$('jbody').getBoundingClientRect().left,'tabs are not at the side');
for(const k of ['story','grants','files','lab','fuse','scraps','book','guide']){if(phone&&fold())$('jfold').click();const b=document.querySelector(`[data-jt="${k}"]`);ok(b.getBoundingClientRect().height>=43,k+': small tap target');b.click();ok(JTAB===k&&b.classList.contains('on')&&$('jbody').textContent.length>20,k+': does not open');ok(wide(),k+': sideways scroll');ok(!phone||fold(),k+': stays open over the page')}
const f0=fold();$('jfold').click();ok(fold()!==f0,'fold button');ok(wide(),'sideways scroll when toggled');if(!phone){ok(GS.jfold===1,'choice not kept');renderJournal();ok(fold(),'unfolds by itself')}
ok(document.querySelector('header nav a[href="#roster"]').textContent==='Corral','tab name');return bad}"""


async def run(browser, url):
    import wbtest
    out = []
    for w in (360, 1280):
        pg = await browser.new_page(viewport={"width": w, "height": 800})
        pg.on("pageerror", lambda e: out.append("page error: " + str(e)[:200]))
        await pg.goto(url + "/_test_game.html", wait_until="domcontentloaded")
        await pg.wait_for_timeout(1500)
        await pg.evaluate(wbtest.QUIET)
        out += [f"{w}px: {b}" for b in await pg.evaluate(JS, w == 360)]
        await pg.close()
    return out
