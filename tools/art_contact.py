"""Contact sheets of the game's creature art, for judging the drawings by eye.

Usage (from the repository root):
    python3 tools/art_contact.py [OUTDIR] [--only species,hybrids,parts,odd] [--filter text,text] [--scale 3] [--pairs a:b,c:d]

--pairs renders 4 hybrids of each pair with the first animal's body (pairs.png), to check one body plan across hybrids.

--filter keeps only cells whose label contains one of the texts; --scale renders at that pixel density, for close-ups.

Writes PNG grids to OUTDIR (default /tmp/wb_contact):
    species-<n>.png  every pure species, drawn live from the current code (not the cached art/full pictures)
    hybrids.png      24 seeded random hybrids across body plans
    parts.png        every implant, robotic part and black-market part on a sample creature
    upgrades.png     limb upgrades Mk I and Mk II on three body plans each, every plant or fungus graft on two, every gear item on four (also made by --only parts)
    odd.png          fusions and abominations

Everything is seeded, so two runs on the same code give the same creatures: render before and after a change and compare.
"""
import asyncio, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "tests"))
import wbtest  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

JS = r"""
async ({mode, seed, filt, pairs}) => {
  let s = seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  document.body.innerHTML = '<div id="cs" style="position:absolute;left:0;top:0;display:grid;grid-template-columns:repeat(8,170px);gap:4px;background:#2b2f3a;padding:6px;font:11px sans-serif;color:#eee"></div>';
  const G = document.getElementById('cs'), cells = [];
  let n = 0;
  const add = (label, svg) => { const d = document.createElement('div'); d.style.cssText = 'width:170px;height:150px;background:#3b4150;display:flex;flex-direction:column;align-items:center;overflow:hidden';
    d.innerHTML = `<div style="width:166px;height:130px">${svg}</div><span style="white-space:nowrap;overflow:hidden;max-width:166px">${label}</span>`; d.querySelector('svg').style.cssText = 'width:100%;height:100%'; G.append(d) };
  const pic = (t, c) => svgOf(t, 'cs' + (++n), {fseed: c ? fsOf(c) : 7, lvl: 1, mus: 0, roid: 0, sc: 0, mut: false});
  const animals = AN.filter(a => !isFlo(a.id));
  const hyb = (a, b) => { const c = mkC({a, b, p: randPicks()}, 9000 + n); return c };
  if (mode.startsWith('species')) { const k = +mode.slice(7); for (const a of AN.slice(k * 48, k * 48 + 48)) add(a.id, pic(a)) }
  if (mode === 'hybrids') { const seen = new Set(); for (let i = 0; i < 24; i++) { const a = pick(animals), b = pick(animals.filter(x => x.legs.type !== a.legs.type && !seen.has(x.id))); seen.add(b.id); const c = hyb(a.id, b.id); add(a.id + '×' + b.id, pic(resolveC(c), c)) } }
  if (mode === 'pairs') { for (const pr of pairs) { const [a, b] = pr.split(':'); for (let i = 0; i < 4; i++) { const c = hyb(a, b); c.p.body = 'A'; add(a + '×' + b + ' ' + i, pic(resolveC(c), c)) } } }
  if (mode === 'parts') { const base = ['lion', 'wolf', 'eagle', 'croc'];
    for (const k of Object.keys(AUG)) for (const b of ['lion', 'croc', 'eagle']) { const c = hyb(b, 'goat'); c.p = Object.fromEntries(Object.keys(c.p).map(x => [x, 'A'])); c.aug = [k]; add('aug ' + k + ' ' + b, pic(resolveC(c), c)) }
    for (const k of ['legs', 'wings']) for (const b of ['wolf', 'croc', 'eagle', 'giraffe', 'tarantula']) { const c = hyb(b, b === 'eagle' ? 'bat' : 'eagle'); c.p = Object.fromEntries(Object.keys(c.p).map(x => [x, 'A'])); if (k === 'wings' && b !== 'eagle') c.p.wings = 'B'; c.cyb = {[k]: 1}; add('cyb ' + k + ' ' + b, pic(resolveC(c), c)) }
    for (const k of Object.keys(CYB)) { const c = hyb('wolf', 'eagle'); c.p = Object.fromEntries(Object.keys(c.p).map(x => [x, 'A'])); if (k === 'wings' || k === 'tail') c.p[k] = 'B'; c.cyb = {[k]: 1}; add('cyb ' + k, pic(resolveC(c), c)) }
    for (const k of ['snout', 'extra']) for (const b of ['croc', 'lion', 'eagle', 'giraffe']) { const c = hyb(b, 'goat'); c.p = Object.fromEntries(Object.keys(c.p).map(x => [x, 'A'])); c.cyb = {[k]: 1}; add('cyb ' + k + ' ' + b, pic(resolveC(c), c)) }
    for (const x of BMKT) { const p = bmPart(x), c = hyb(x.sp, x.sp === 'goat' ? 'wolf' : 'goat'); c.p = Object.fromEntries(Object.keys(c.p).map(k => [k, 'B'])); c.p[p.k] = 'A'; c.p.colors = 'A'; c.fz = {[p.k]: p.fz}; add(x.f + (fzOf(c, p.k) ? '' : ' (invalid)'), pic(resolveC(c), c)) } }
  if (mode === 'upgrades') { const bases = {snout: ['lion', 'wolf', 'eagle', 'croc', 'elephant', 'mammoth', 'honeybee'], legs: ['wolf', 'tarantula', 'croc'], wings: ['eagle', 'bat', 'butterfly'], tail: ['lion', 'scorpion', 'croc'], extra: ['triceratops', 'stegosaurus', 'crab', 'porcupine', 'elephant', 'shark', 'orca', 'tortoise', 'armadillo', 'lion']};
    for (const k of Object.keys(UPG)) for (const sp of (bases[k] || ['lion']).filter(x => BY[x])) for (const v of [1, 2]) { const c = hyb(sp, sp === 'goat' ? 'wolf' : 'goat'); c.p = Object.fromEntries(Object.keys(c.p).map(x => [x, 'A'])); c.up = {[k]: v}; const t = resolveC(c); add(`up ${k} ${v === 2 ? 'Mk II' : 'Mk I'} ${sp}` + (hasLimb(t, k) ? '' : ' (none)'), pic(t, c)) }
    for (const f of Object.keys(BOTA)) for (const sp of ['lion', 'croc']) { const c = hyb(sp, 'goat'); c.p = Object.fromEntries(Object.keys(c.p).map(x => [x, 'A'])); c.flora = f; add(`graft ${f} ${sp}`, pic(resolveC(c), c)) }
    for (const g of Object.keys(GEAR)) for (const sp of ['wolf', 'croc', 'eagle', 'giraffe']) { const c = hyb(sp, sp === 'goat' ? 'wolf' : 'goat'); c.p = Object.fromEntries(Object.keys(c.p).map(x => [x, 'A'])); c.gear = g; add(`gear ${g} ${sp}`, pic(resolveC(c), c)) } }
  if (mode === 'odd') { const fz = Object.entries(FUSE).filter(([f]) => !f.startsWith('bm_'));
    for (let i = 0; i < 16 && i < fz.length; i++) { const [f, F] = fz[Math.floor(i * fz.length / 16)], side = (FZBY[f] || '|').split('|').map(x => x.trim().split(/\s+/)), a = side[0][0] || 'lion', b = (side[1] || [])[0] || 'wolf'; const c = hyb(a, b === a ? 'wolf' : b); c.p[F.k] = 'A'; c.fz = {[F.k]: {f, o: b}}; add('fuse ' + f + (fzOf(c, F.k) ? '' : ' (invalid)'), pic(resolveC(c), c)) }
    for (let v = 0; v < ABOF.length; v++) for (const pr of [['lion', 'eagle'], ['croc', 'tarantula']]) { const c = hyb(pr[0], pr[1]); c.abo = {n: 0, v}; add('abo ' + v + ' ' + pr.join('×'), pic(resolveC(c), c)) } }
  if (filt) [...G.children].forEach(d => { if (!filt.some(f => d.textContent.includes(f))) d.remove() });
  fit(G);
  for (let i = 0; i < 600; i++) { await new Promise(r => setTimeout(r, 100)); if (!pxBusy && !pxQ.length) break }
  return G.children.length;
}
"""


async def main():
    av = sys.argv[1:]; args = [a for i, a in enumerate(av) if not a.startswith('--') and (i == 0 or av[i - 1] not in ('--only', '--filter', '--scale', '--pairs'))]
    out = pathlib.Path(args[0] if args else '/tmp/wb_contact'); out.mkdir(parents=True, exist_ok=True)
    only = None
    filt = sys.argv[sys.argv.index('--filter') + 1].split(',') if '--filter' in sys.argv else None
    scale = float(sys.argv[sys.argv.index('--scale') + 1]) if '--scale' in sys.argv else 1
    if '--only' in sys.argv: only = sys.argv[sys.argv.index('--only') + 1].split(',')
    pairs = sys.argv[sys.argv.index('--pairs') + 1].split(',') if '--pairs' in sys.argv else []
    if pairs: only = ['pairs']
    wbtest.make_test_copy()
    try:
        with wbtest.Server() as srv:
            async with async_playwright() as p:
                br = await wbtest.launch(p)
                page = await br.new_page(viewport={'width': 1420, 'height': 900}, device_scale_factor=scale)
                await page.goto(srv.url + '/_test_game.html', wait_until='domcontentloaded')
                await page.wait_for_function('typeof AN!=="undefined" && typeof ARTLIB!=="undefined"')
                await page.evaluate('artReady')
                nsp = await page.evaluate('Math.ceil(AN.length/48)')
                modes = [f'species{k}' for k in range(nsp)] + ['hybrids', 'parts', 'upgrades', 'odd', 'pairs']
                for m in modes:
                    key = 'species' if m.startswith('species') else 'parts' if m == 'upgrades' else m
                    if only and key not in only: continue
                    await page.goto(srv.url + '/_test_game.html', wait_until='domcontentloaded')
                    await page.wait_for_function('typeof AN!=="undefined"')
                    await page.evaluate('artReady')
                    cnt = await page.evaluate(JS, {'mode': m, 'seed': 1234, 'filt': filt, 'pairs': pairs})
                    if not cnt: continue
                    name = m.replace('species', 'species-') if m.startswith('species') else m
                    await page.locator('#cs').screenshot(path=str(out / f'{name}.png'))
                    print(f'{name}.png  {cnt} cells')
                await br.close()
    finally:
        wbtest.TEST_PAGE.unlink(missing_ok=True)


if __name__ == '__main__':
    asyncio.run(main())
