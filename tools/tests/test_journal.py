"""The Journal's side tabs: every tab opens, they fold and unfold on phone and desktop, and nothing scrolls sideways."""

JS = r"""async phone=>{const bad=[],ok=(c,m)=>{if(!c)bad.push(m)};GS.labUp=GS.labUp||{};delete GS.jfold;JTAB='story';showTab('journal');renderJournal();const W=$('jwrap'),fold=()=>W.classList.contains('jshut'),wide=()=>document.documentElement.scrollWidth<=innerWidth+1;
ok(fold()===phone,'wrong state at the start');ok($('jtabs').getBoundingClientRect().left<$('jbody').getBoundingClientRect().left,'tabs are not at the side');
for(const k of ['story','grants','base','files','fuse','scraps','book','guide']){if(phone&&fold())$('jfold').click();const b=document.querySelector(`[data-jt="${k}"]`);ok(b.getBoundingClientRect().height>=43,k+': small tap target');b.click();ok(JTAB===k&&b.classList.contains('on')&&$('jbody').textContent.length>20,k+': does not open');ok(wide(),k+': sideways scroll');ok(!phone||fold(),k+': stays open over the page')}
const f0=fold();$('jfold').click();ok(fold()!==f0,'fold button');ok(wide(),'sideways scroll when toggled');if(!phone){ok(GS.jfold===1,'choice not kept');renderJournal();ok(fold(),'unfolds by itself')}
const nm=()=>{renderRoster();return document.querySelector('header nav a[href="#roster"]').textContent},keep=[GS.den,GS.base,GS.srt,GS.labUp,GS.bench];GS.den=0;GS.base=null;ok(nm()==='Corral','tab name before the first base');ok(baseCard(1).includes('No base yet'),'base page without a base');GS.den=2;ok(nm()==='Base','tab name once there is a base');ok(rn('the Corral')==='the Base','names in text');
JTAB='book';showTab('journal');renderJournal();for(let i=0;i<60&&document.querySelector('#jbody .jsp:not(.unk) svg:not([data-px=done])');i++)await new Promise(r=>setTimeout(r,100));ok(document.querySelector('#jbody .jsp:not(.unk) svg image')&&!document.querySelector('#jbody .jsp:not(.unk) svg:not([data-px=done])'),'the species book has no pictures');
{const m=GS.money,Ro=GS.roster,qa=()=>getComputedStyle(document.querySelector('header nav a[href="#quiz"]')).display;novSync();showTab('quiz');ok(document.body.dataset.tab==='lab'&&qa()==='none','Earn cash should be closed');GS.money=0;GS.roster=[];novSync();ok(qa()!=='none','no way out for someone with no money and no creatures');showTab('quiz');ok(document.body.dataset.tab==='quiz','Earn cash should open for someone who is stuck');GS.money=m;GS.roster=Ro;novSync();showTab('journal')}
// sorting
const R=GS.roster;GS.roster=[0,1,2].map(i=>{const c=mkC({a:'goat',b:'rabbit',p:{},lvl:[5,1,9][i]},9000+i);c.up=[{},{legs:2,snout:1},{legs:1}][i];return c});showTab('roster');
const ids=()=>[...document.querySelectorAll('#rg [data-c]')].map(b=>b.dataset.c%10).join('');GS.srt=null;renderRoster();ok(ids()==='210','newest first by default: '+ids());ok(!document.querySelector('#denbox,#roster .basep'),'text above the list');
const by=k=>{$('srk').value=k;$('srk').dispatchEvent(new Event('change',{bubbles:true}));return ids()};ok(by('lvl')==='201','by level: '+ids());$('srd').click();ok(ids()==='102','turned around: '+ids());ok(by('up')==='120','by upgrades: '+ids());ok(by('left')==='021','by upgrades left: '+ids());
const P=GS.roster.map(c=>pw(cStats(c))),want=[0,1,2].sort((a,b)=>P[b]-P[a]||b-a).join('');ok(by('pow')===want,'by power: '+ids());ok(by('made')==='210','by date: '+ids());ok(/3\/\d/.test($('rg').textContent),'upgrades made and available on the card');for(const q of ['srk','srd'])ok($(q).getBoundingClientRect().height>=43,q+': small tap target');ok(wide(),'sorting: sideways scroll');
// robotics need the third base upgrade
const c=GS.roster[2];GS.labUp={surg:1};GS.money+=5000;GS.cyInv={legs:1};SEL=c.id;ok(!cyOK(c),'robotics without the bay');cyborg('legs');ok(!c.cyb.legs,'fitted a robotic limb without the bay');buyUp('robo');ok(!hasUp('robo'),'the bay without a proper base');GS.base='savanna';buyUp('robo');ok(hasUp('robo')&&cyOK(c),'the bay with a proper base');SEL=c.id;cyborg('legs');ok(!!c.cyb.legs,'robotics with the bay');$('cyo').hidden=true;
ok(baseCard(1).includes('Your base'),'base page');GS.labUp={surg:1};delete GS.rbv;roboInit();ok(hasUp('robo'),'old saves keep robotics');[GS.den,GS.base,GS.srt,GS.labUp,GS.bench]=keep;GS.roster=R;return bad}"""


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
