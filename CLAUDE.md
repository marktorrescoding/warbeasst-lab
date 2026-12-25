# Warbeast Lab: agent guide

Read this first. It is the short version; `README.md` (long) explains individual features, so search it rather than reading it all.

**The game:** splice real animals into hybrids, upgrade them, and fight through expeditions to a boss. It plays in the browser on phones and desktops, and it is live at https://marktorrescoding.github.io/warbeasst-lab/.

## Quick start: your first 10 minutes

```bash
git fetch origin && git checkout -b claude/<feature> origin/main   # never work on main
python3 -m http.server 8000                                          # then open http://localhost:8000
pip install playwright && playwright install chromium                # once, for the tests
python3 tools/tests/run.py                                           # quick checks, ~2 min; must pass before you merge
python3 tools/tests/run.py --full                                    # adds the long sweep, ~15 min; run it before merging big changes
grep -n "// =====" index.html                                        # the script's section headers: your map of the code
```

Then skim "Where things are" and "Rules that are easy to break" below, and read the top few "Recent merges" so you know what just changed.

### How the game hangs together

- **One file.** `index.html` holds the styles, the markup for every tab, and one inline script wrapped in `{ … }` (so nothing is global). There's no build step or framework.
- **State is `GS`**, saved to local storage by `save()`. On load, a migration block fills defaults for old saves; that's where new fields get their default.
- **Tabs** are `<section>`s switched by `showTab()` (hash routing: `#lab`, `#arena`, …). `refresh()` redraws the panels after most actions.
- **Creatures** are plain objects made by `mkC()`. `resolveC()` turns one into a drawable body plan, `cStats()` gives its final stats, and `draw()` → `svgOf()` → `cSvg()` paint it as SVG, which `pxRun()` then turns into pixel art.
- **Hunting:** the Hunt tab's world map (`worldMap`, `WREG`) picks a terrain. Fog hides the route unless your team has a flier (`rtFog`). `startExp()` builds a route (`genRoute`) and opens it (`routeOpen`); picking a stop (`routeGo`) leads to a fight (`nextEncounter` → `startBattle`), an event (`TRAIL`), a camp, a cache or a secret (`SECRET`).
- **Battles:** `startBattle` makes fighters (`mkF`), `beginTurn` rolls dice, `act` resolves a move, `endFight` pays out and shows the camp or the result.
- **Help for players:** first-time tips (`HINTS`, `hintTick`), Guide mode (`guideNext`), the Journal's Guide tab (`guideHTML`).

### Common tasks

| Task | How |
|---|---|
| Add an animal | Add a `Y('id',…)` entry and its lines in the `KIT` tables (`bodyOf`, `headOf`, `legOf`, `tailOf`, `earOf`; pick an existing family for each part), then run `python3 tools/generate_art.py` to make its sprite. It's appended to `CSP` automatically, so share codes stay valid. |
| Add a mutation | Add it to `BMUT`. `CBM` (the share-code list) is written out by hand and picks up new `BMUT` keys at its end automatically; never reorder it. Run the tests: `codes` fails if any share-code list changes order. |
| Change how creatures look | Edit the body kit (`KIT`, `kitMake`): body, neck, head, legs, tail and most special parts. `draw()` adds wings, robotics, implants, plants and fusion touches on top. Pure species use the pre-made pictures in `art/`, so rerun `tools/generate_art.py` and commit all of `art/`, or they won't change in the game. |
| Add a route stop, secret or event | `RNODE`/`rollRNode`, `SECRET` + `rtSecret`, `TRAIL`. |
| Add a first-time tip | Add an entry to `HINTS` (`sel` is what it points at; ids starting with `b_` only show in fights). |
| Add a test | Add a `test_*.py` in `tools/tests/` with an `async def run(browser, url)` that returns a list of problems, and register it in `run.py`. |

**A trap that has bitten us:** code that defines a `const` table near the bottom of the script and is used while the page starts up will crash the whole game (the tabs stop working and every page shows in one long scroll). Put new lookup tables before the code that first uses them. `start()` runs each step separately and shows a red banner with the error if one fails.

## How we work

Several people and agents work on this repo at the same time, so nobody commits to `main` directly.

**Making a change**

1. `git fetch origin main`, then start a new branch from `origin/main`. One feature per branch, named for the feature (for example `claude/party-boss-note`).
2. Commit and push the branch. Say what changed and what you tested.

**Merging.** Mark (the owner) wants agents to merge their own finished branch straight into `main` and resolve any conflicts themselves; a pull request is optional. Follow every step below. If the user you're working with asks you to hold off or open a pull request instead, do that.

1. Check `main` first: `git fetch origin main`, then `git log HEAD..origin/main`. Read what others added.
2. If `main` has moved, merge or rebase it into the branch. Resolve conflicts yourself, keeping both features. If two changes truly disagree (they can't both work), ask the user.
3. Test again after that merge with `python3 tools/tests/run.py` (and `--full` for big changes), including the features that came in from `main`.
4. Update this file: add an entry at the top of "Recent merges" and fix anything above it that is no longer true. Do it now, not earlier, so branches don't conflict here.
5. Push the branch, check `main` once more (if it moved again, go back to step 2), then merge into `main` and push. Never force-push `main`.
6. Merging publishes the website. Confirm the deploy succeeded and that `index.html` is identical on `origin/main` and `origin/gh-pages`.

## Where things are

| Path | What it is |
|---|---|
| `index.html` | The whole game: styles, markup and one inline script. No build step, no libraries. |
| `art/` | Base sprites (`base/`), finished species pictures (`full/`) and `manifest.json`, made by `tools/generate_art.py` |
| `art/world-map.jpg` | The Hunt tab's map picture, made by `tools/generate_map.py` |
| `desktop/` | Electron wrapper for Steam. It copies the game in; see `desktop/README.md` |
| `.github/workflows/deploy-pages.yml` | Publishes `main` to the `gh-pages` branch |

Inside the script, sections start with `// ====== name ======`. List them with `grep -n "// =====" index.html`. Search for names, because line numbers change with every merge.

| To change | Look for |
|---|---|
| Animals and their body parts | `Y('lion',…` entries, `BY`, `AN` |
| How parents combine; final stats | `resolveC`, `cStats` |
| Limb moves, signature parts, fusions | `limbMove`, `SIG`, `FUSE` |
| Plants and fungi (grafts only, never parents) | `BOTA`, `PAS` |
| Upgrades, robotics, implants, gear, potions | `UPG`, `CYB`, `AUG`, `GEAR`, `POT` |
| Mutations, earned traits, scars | `BMUT`, `TR`, `SCARFX` |
| Terrains, wild animals, bosses | `TER`, `genWild`, `TMULT`, `TIERS` |
| Expeditions and route maps | `startExp`, `nextEncounter`, `EXP`, `WREG` |
| Battles | `startBattle`, `act`, `missOf`, `preview`, `endFight`, `BT` |
| The first base (Old farm) and upgrade tiers | `YARD`, `yardFoe`, `claimDen`, `upCap` |
| Max control, cloning | `CTL`, `capOf`, `CLONE`, `cloneOf` |
| Bases and black market stock | `BASE`, `baseRoll`, `BMKT`, `bmStock` |
| Prices and creation cost | `costOf`, `LABUP`, `upPrice` |
| Save data | `GS`, `save()`; three slots in local storage |

## Rules that are easy to break

- **Old saves must keep loading.** Give every new `GS` or creature field a default.
- **Creature share codes (`WB2-…`) store positions in lists.** `CSP`, `CTR`, `CAUG`, `CBM`, `FUSE`, `FLO_IDS`, `ABO_BM` and `ABO_TR` may only grow at the end. `CBM` is written out by hand: add a new mutation at its end, wherever it sits in `BMUT`. Fields also have a fixed number of bits: check the count still fits. New fields go at the very end of the code, where older codes read as 0.
- **The accuracy shown must be the accuracy used.** `preview` and the hit roll share `missOf`.
- **Escape text** that players can type with `esc()`.
- **Phones come first:** no sideways scrolling at 360px, and tap targets about 44px.

## Design decisions already made

- Upgrades and robotics keep or strengthen a limb's own move and stats; they never weaken it.
- Losing a limb loses its move, stats and upgrade.
- Small beats large, large beats medium, medium beats small.
- Dodge builds stay viable: no guaranteed hits. Accuracy comes from moves that raise it.
- Only fusion parts are S grade. Parts from boss species are 12% stronger.
- Botany grafts are permanent, one per creature.
- Bosses are hard for one creature and meant for a party of three. We tell players that instead of weakening the boss.

## Testing

`python3 tools/tests/run.py` runs the suite in `tools/tests/` (it starts its own local server and finds a browser):

| Test | Checks |
|---|---|
| syntax | The script parses (the deploy runs the same check). |
| `load` | The real `index.html` opens on a deep link with a played-in save and 12 older-style saves with missing fields: tabs work, no error banner, no page errors, no sideways scrolling at 360px. |
| `codes` | Share-code lists only ever grow at the end (compared with `code_lists.json`), and every mutation survives a share-code round trip. If you add to a list on purpose, rerun with `--update-code-lists` and commit the snapshot. |
| `route` | The world map picks a biome, route rules hold (steps 1 and 3 are fights, one secret), a full run plays through, and no Stalker appears. |
| `overkill` | A big overkill bursts the loser into chunks and cleans up; narrow kills and aimed hits that only just kill don't. |
| `fusion` | Every recipe's listed animals can form it, odds with and without the Synergy potion, boss gating of hints, and every ordinary animal has a B-grade part. |
| `story` | Every story card, its short version, envelopes and skipping, choice, case file, goal and 💭 realisation, name escaping, and that old saves aren't flooded with cards. |
| `warbeast` | The Institute's demands: who qualifies, never weaker in any area, brought back alive or as a body, solo and party. |
| `notes` | All 24 areas have a scientist, notes there are signed and about local animals, and the three letters are found in order, sealed. |
| `cleared` | Beaten bosses never return, mutants increase, and nests finish an expedition, solo and party. |
| `journal` | The Journal's side tabs open, fold and unfold at 360px and 1280px without sideways scrolling. |
| `firstbase` | The Old farm (solo, fixed route, its boss counts for nothing), upgrades locked by base, max control by generation and inbreeding, clone price, contents and kinship. |
| `sweep` (`--full`) | Every tab, a solo expedition in each biome, party runs, breeding, PvP, 30 random creations, every dossier tab, and a save/reload, with zero page errors. |

The tests use a copy of the game with the `{ … }` wrapper removed (`_test_game.html`, git-ignored, deleted afterwards), so they can call game functions directly. Also look at your change by eye at 390px and 1280px. For balance changes, compare win rates over hundreds of fights before and after.

## Recent merges

- **Body kit: every animal redrawn from five parts** (claude/starter-art): `kitParts(t)` picks a family for body, neck, head, legs and tail from the `KIT` tables, `kitMake` builds them as one 3D form (`ell`, `con`, and `he`/`hcn` in head space), and `kitSolid`/`kitDraw` light it, trace it and cache it (`KSOL`, `KOUT`). One coat covers everything except wings, shells, horns and unique parts, and the coat gene wins over the body's own coat. The head shape follows the snout gene. `KD.own[x]` marks extras the kit draws, so `xIs()` skips the older flat version. A fused special part builds both halves; black market and odd-couple parts keep their own art. The gorilla's body, plants and abominations keep their older drawing. Every animal stands on a floor slab (`floorOf`) in the area's ground colour. Plain species load the finished picture `art/full/<id>.webp` (placed by `crop` in the manifest) instead of drawing at startup. The owner wants to come back to the mole-rat's look.
- **Farm patch colour** (claude/farm-patch): `farmMark()` tints the map picture pale yellow-green with `mix-blend-mode:color`, so the terrain shows through, plus soft edges (`#wfsoft`) and a faint outline. The owner chose this look.
- **Clearer tutorial, fight log drawer, bigger camp** (claude/tutorial-3): long cards scroll inside `.stb` and keep their buttons in `.stf`, always on screen. One pink ring at a time, on what to press: the bar's Next when it does something (`gdGoes`, or the target is off screen), else the target (`gdAim` is what the step is about, `gdEl` has the ring); in `tourStart` steps the ring is on Next and the subject gets a white outline. Hunt and the trail map are explained in short steps (`HLESSON`: `hunt1`, `rt1` on the first trip, `hunt2`, `rt2` on the next), replacing the long Hunt tip. The fight log is a drawer (`#logw`, button `#logb`, `logSet`), closed at the start of every fight. Camp puts health (and control once taught, `ctrlKnown`) and big choices first (`campSt`, `.cbig`). Easy trips only hold and give DNA of animals graded C or D in the balance guide (`LOWG`, `natE`). No parts, implants or robotics can be salvaged without the Cryo freezer (`coldOK`). `EASYF` was raised so starter animals clear the first trip about 90% of the time (owner's target; 92% over 600 simulated trips). `BASE.born` is one in three and only new animals adapt; the farm's winner no longer does. Reputation is hidden and frozen until the first boss (`repOn`). The Shop step waits for a tonic and a splint (`tutBuy`, `GS.tb`). `farmMark()` draws the farm on the map: a picture only, gone once `GS.base` is set.
- **Easier tutorial, base in two steps, parties later, lab search** (claude/tutorial-2): the first trip (`EXP.tut`) now ends at the Old farm, not at a boss. `EZ()` is true on it and on the farm trip (`EXP.yard`, now only for players who didn't win the farm the first time). Foes come from `yardFoe`/`easyFoe`: your level, injured, and scaled to the creature they face (`EASYF`, `c.tw`); `tools/balance/run.py 0 0 100 --tutorial` measures it. `noAim()` keeps every attack on the body until Duke, who is now a pit bull and goat hybrid. A potion appears when first needed (`potSee`, lessons `btT`, `btS`), then the flee lesson (`btF`). The first note drops at Duke. Winning sets `GS.den=2`; animals made there use `homeT()`. Mk I needs the workbench (`GS.bench`, `denPanel` in the Corral), offered after the first real expedition (`GS.rx`). `GS.pty` is 0 until `bossScout()` shows the first real boss: party buttons stay hidden before that. On phones the guide bar fades (`gdTill`, `gdPlace`); the ? button brings it back. `pkFind` searches the Lab's parent lists.
- **Letters, TL;DRs, skip** (claude/story-letters): every story card and scientist's letter is rewritten to flow, and each has a short version. **A new `STORY` card needs `tl`** (`{n}` is the creature's name), and a new `SCI` letter is `[species, text, short version]`. `env` on a card makes it arrive as an envelope; `stDraw(mode)` draws `seal`, `short` or `full`. Letters that aren't story cards (Institute welcome, its demands) are in `XLET`, marked seen as `GS.seen.inst`/`dem`. `findPage` now gives a sealed letter (`ltrHTML`), not the pages. The Journal's Case files tab always lists every seen card in short (`shortHTML`). `GS.tldr` = short version first. Players see "letters", not "pages" or "field notes".
- **Intro card rewritten** (claude/intro-story): the opening card tells the setup as one flowing story (the barn is the Old farm, the first hybrid is Duke). Owner's note on style: let story text flow, join related thoughts in one sentence, and don't list facts in short separate sentences.
- **Ordered tutorial for new saves** (claude/tutorial): `GS.tt` is the step (0 make a creature, 1 Corral, 2 first expedition, 3 first note in the Journal, 4-5 Grants, 6 Shop, 7 heal and hunt, 9 done or skipped); `tutStep()` moves it on, `tutNext()` says what the guide bar shows, `tutGrey()` greys every other tab (`.nvg`). `GS.nex` counts expeditions ended (`NVX()`, 99 for old saves). Until the first one is over: savanna only, a plain route, no aiming and no potions. Fight 1 is `tutBunny()` (`BUNNY` sets how weak), fight 2 brings control, and aiming and potions start after the first expedition. The lessons are in `LESSON`. This replaces the fight-by-fight schedule in the next entry. Potions other than the tonic and Calming spray wait for DNA or reputation (`POTAT`, `potOK`; new saves only). The Lab shows a Review notes button instead of pinned scraps, and `scrapWall()` highlights notes about owned DNA. The guide marker colour is `--gd`. `test_tutorial.py` plays it all; `WB_SHOTS=<folder>` saves screenshots. The savanna trip comes before the Old farm: `tripDone()` selects the farm when the first expedition ends.
- **Clone before upgrading** (claude/clone-base-only): only an untouched creature can be cloned. `modsOf(c)` lists what was added by hand (limb upgrades, implants, robotics, fitted or removed parts, a plant, doses); add any new kind of permanent upgrade there. `c.heir` exists only once a spare part has been fitted. Clones share `kids` (breeding fee), offspring and relatives with the original through `gid()`.
- **First base, upgrade tiers, max control, cloning** (claude/first-base): new saves start with `GS.den=0` and `GS.tsel='yard'`, the Old farm (`YARD`, in `TB` but not in `TER`/`TALL`/`TERS`, so area counts are unchanged). `EXP.yard` marks a trip there: fixed route (`yardRoute`, step texts `YARDT`), solo only (`PARTY()` is false while `inYard()`), foes from `yardFoe`, no nemesis, capture, rivals, scraps or encounters. Its boss has `c.chief`, never `c.boss`; node type `chief`. Winning runs `claimDen` (`GS.den=2`; saves from before get 1). `upCap()` is 0 with no base, 1 with the farm, 2 with a proper base (`GS.base`), checked in `upgrade`, `limbCard` and `combineOf`; fitted upgrades and found Mk II parts always work. `capOf` = 100 − distrust − `genCtl` (3 a generation, max 15) − `inbCtl` (80 × inbreeding), at least 20; numbers in `CTL`. Cloning (`CLONE`, `cloneOf`, `clonePrice`, `cloneBtn`) opens after 3 bosses at 1.5× `costOf`. `c.cl` is the original's id and `gid()` treats clones as the same animal for inbreeding. Farm win rate for one new creature 77-87% (`tools/balance/run.py 0 0 100 --farm`); careers after the farm are as hard as before (40 each: normal clears 7% of outings 11-20, was 5%). New `firstbase` test.
- **Vex off the radio, new Singularity** (claude/vex-story): the Singularity is now about control: each generation of hybrids is stronger and obeys less (story only, no rule changed). The Institute's contest grew out of your and Vex's research, Vex entered for the money, and the Chimera fight is the grand final against her. Write story text as the player's own realisations; nobody talks over a radio. `RADIO`/`radioLine`/`radioNew` became `THINK`/`thinkLine`/`thinkNew` (`GS.rad` kept its name), and `thoughts()`/`MIND` put a 💭 line on the result screen after a death, capture or retreat.

- **Gradual unlocks for new players** (claude/onboarding): brand-new saves get `GS.nfx` (fights finished) and `GS.nmk` (creatures made), starting at 0; old saves have neither and `NVF()`/`NVM()` return 99, so nothing changes for them. `GS.allOn` (checkbox on Saves) shows everything. `novSync()` (run from `refresh`) hides nav tabs with `.nvh` per `NVTABS` (Corral/Hunt after the first creature, Shop/Journal/Codex after the first fight, Graveyard after 3 fights or a death, PvP after 4, Your art after 3 creatures), pulses newly opened tabs (`.nvnew`) and shows a `#nvt` toast once overlays close. Body classes do the rest in CSS: `nvL1`/`nvL2` (Lab extras before the 1st/2nd creature), `nvH1`/`nvH2`/`nvE` (Hunt panels), and per battle `BT.nv` → `nvA`..`nvD` via `nvBattle()`: fight 1 moves only, fight 2 adds potions, fight 3 control + Let loose, fight 4 limb aim, fight 5 taunt/focus/encounters/terrain events. Hidden controls have their mechanics off too (no berserk or control cost while `BT.nv<2`, no encounters/terrain events/enemy taunts while `<4`), the first two creatures can't be defects or abominations, wild affixes start after 3 fights, and early routes have no tough/event nodes (`rollRNode`). Hide a new advanced control by giving it a class and adding it to the right `nv*` rule.

- **Notes ripped in half** (claude/ripped-notes): `pair` and `odd` scraps and fusion recipes (`findNote`, scrap type `fuse`) are found as halves: `x.h` is the half you hold, `x.j` means joined. The other half only turns up in the same area (`HALF`, `openHalf`, `addHalf`, `joinHalf`, `halfHTML`), and `GS.fzn` is set only when a recipe is joined. `scTrim` never drops an open half. Old scraps have neither field and stay whole.

- **Corral tab, Journal side tabs** (claude/corral-journal): the Beasts tab is labelled Corral (its id is still `roster`). The Journal's tabs are a left column that folds to icons (`jFold`, class `jshut`, `GS.jfold`; on phones `jOpen`, which isn't saved, opens it over the page). A new Journal tab needs a `[data-jt]` button with an `<i>` icon and a `<span>` name. New `journal` test.

- **Story rework, the Institute's demands, area scientists, bosses stay gone** (claude/story): the plot is the Singularity (since reworked, see above). The player takes the evil Institute's prize money to buy the DNA that stops it (`STORY`; two cards have choices, `GS.stc`). After 2, 7 and 13 bosses the Institute demands a creature (`WBN`, `GS.dem`, `demCard`). It comes back as a warbeast (`wbFoe`: everything it had plus one level, never scaled down) in an area that suits it (`wbArea`), hesitates on about 1 turn in 5, and can be brought back alive under 30% health (`wbBring`) or as a body (`wbDead`). Every area has a scientist in `SCI` with three signed pages (`findPage`, `GS.pg`), and scraps are signed and about local animals (`x.w`). **A new area needs an `SCI` entry.** A beaten boss never returns: `EXP.clr`/`clr()` gives more mutants and a `nest` as the last stop, so `EXP.node===4` no longer always means a boss. The Deep earth doesn't loop any more. Player pay and win rates after this change haven't been measured. New tests: `story`, `warbeast`, `notes`, `cleared`.

- **Balance pass, scraps, odd-couple fusions, Synergy potion** (claude/balance-pass): starter animals are stronger parents (`BW`), Tier I one-on-one wilds are 12% weaker (`LONE1`), and late pay is lower. Torn notes (`GS.scr`, `findScrap`, `scrapPick`) hint at pairings for DNA you own; fusion notes (`NOTE_CH`) and odd-couple hints wait for the first boss. Recipes now form only from the 1-3 animals a side in `FZBY` (`fzSide`); the wide `a`/`b` lists in `FUSE` stay only so fusions already owned remain valid. Ten new `FUSE` entries with `ch` each come from one obscure pair, with their own art (`odd()`, `keepC()` in `draw()`). `FUSE` has 41 entries and share codes hold 63. Weak animals are weak on purpose, but each has a B-grade part (`LIFT`). Synergy potion: `SYNP`, `synD`, `synPour`; its shop text is ??? until scraps explain it. `tools/balance/run.py CAREERS OUTINGS PROBES` plays automated careers; results are in `tools/balance/RESULTS.md`. Tests must open pages with `wait_until="domcontentloaded"`: the load event waits for every sprite to be painted.
- **Sculpted gorilla limbs** (claude/gorilla-muscles): `relief()` melts a list of 3D muscle bellies into one form, lights it and traces it into tone shapes (cached in `RLF`). `sculpt` in `draw()` uses it for `legs.knuckle` arms and legs, so each limb has one outline; `join`/`fade`/`line` blend it into the body, `hair` adds tufts on the elbow side (fur only). The gorilla's body gets the same shading and its head melts into the shoulders (`nape`). On four-legged bodies the arms sit further back. A gorilla's trunk is drawn at 84% of its body size (`gb`, drawing only, stats unchanged) with longer legs and four toes (`TOE`). Tones carry class `rt`, which `inkLayer` drops (dark fur would count as ink and turn solid black); `data-gr` makes a shape's pixels run under the ink line so no gaps show.
- **Overkill explosions, standing gorilla** (claude/nifty-faraday-9pgj5z): `decimate()` swells the loser, then `blowUp()` cuts copies of its picture into 12 flying `.chunk`s with a flash and ring. It needs 20% of max health in excess damage (10% on a critical); aimed hits now count only the half damage the body takes. The gorilla's body is `up`, and an `ape` head has its own flat `muzzle` in a sunken ring (nose slits, no fangs), a level brow and small sunken eyes, and `legs.knuckle` draws arms (`arm` in `draw()`), hanging on upright bodies and knuckle-walking on others. New `overkill` test.
- **Legendary tag** (claude/legendary-tag): `.tier.t0` is an animated rainbow (`legrb`), with a pulsing glow (`legglow`), a ✦ and a sweeping shine (`::after`, `legshine`); off under prefers-reduced-motion.
- **Set switch redraws the map** (claude/set-switch): clicking a world set only called `renderPreviews()`, which doesn't rebuild `#tg`; it now runs `tselFix()` and `fillArena()`, and `fillArena` fixes the selection before drawing. `test_route` clicks each set and checks the picture and first biome name.
- **Each world set has its own world** (claude/world-sets): `TER` is Set I; `TER2` (Primordial: steppe, peaks, ashfields, coalswamp, tarpits, fernforest, plains, inlandsea) and `TER3` (Deep earth: icecaverns, crystalchasm, magmasea, brinepools, hollowearth, glowgrotto, vents, trench) are built with `mkT(set,{id,reg,...})`: `reg` is the Set I biome whose map region, terrain rules and battle event they reuse (`regOf(T)`). `TERS[n]`, `TERC()` (current set), `TALL` (all), `TB` covers all. `bossOf(T)` is just `T.boss` now. Each set's map picture is `art/world-map{,-2,-3}.jpg` (`tools/grade_maps.py` makes 2 and 3 from the first); new biomes have their own `SCN`, `HOME`, `HOMEI`, `SECRET`, `tint`. 46 new species (`Z(id,base,ext,o)` clones before `const BY`), sprites regenerated. **Species limit:** share codes store a species in 7 bits, so 126 max; there are 125 now. `bossMigrate()` moves old saves' Set II/III boss wins to the new biomes on the same region; `tselFix()` keeps the picked biome inside the current set.
- **Undiscovered natives turn up more** (claude/discovery-weight): `wpick(L)` weights species you don't have ×3 (`NEWW`); used for wild creature picks in `genWild`, wild flora (also 1.6× more likely to carry one you lack), cache sample jars and forage finds.
- **Black-market and fusion part art** (claude/bm-art): the generic fusion overlays in `draw()` (triangles on wings, triangle+box on legs) are replaced: fused legs get a curved cuff and hooked spur, fused wings get tapered glowing blades. Black-market parts have their own looks: `bm_step` ghost afterimages + claw slashes, `bm_ember` gradient flame tongues + sparks, `bm_fang` long pale sabres + electric arcs, `bm_sting` violet glow and puppet strings on the barb, `bm_ram` obsidian horns with lava cracks (`obs`), `bm_shell` dark purple pincers with venom. Coloured pieces sit in `<g class="eye">` so the pixel palette pass keeps them. Neck frill radius r×1.45 (was 2.05).
- **Potions before fights, part picker, gorilla, status row, ear names** (claude/ears-potions): picking a fight on the route opens `rtPrep` (only if `potsUsable()`): a "Before the fight" panel with `evPots()` and a `[data-rfight]` button; `rtRedraw()` re-renders whichever stop is open. Test clickers press `[data-rfight]` first. Part picker: `SPK` keeps one selection per slot (picking one slot used to wipe the others). Gorilla: `BOUT.gorilla` hunched outline, tilt −8, soft silverback gradient (`saddle`), rounded knuckle fists; sprite regenerated. Status row (`.sts`) sizes the svg, not the `.ic` box, so numbers no longer overlap the next icon. `earWord(sp)` names the ear slot properly (antennae, gills, hood, lure, ear tufts…) in drops, cards and part lists.
- **Ear drops** (claude/ear-drops): `dropPart` only rolled limbs (`f.limbs`), and ears aren't a limb, so ordinary ears never dropped (only signature ears, 20%). Any foe with ears now drops them 10% of the time (30% for bosses).
- **Fusion research notes + abominations in the family tree** (claude/fusion-notes): the Journal's Fusions tab lists only fusions made (`GS.fzd`) or noted (`GS.fzn`), others as a locked "N undiscovered" card. `findNote()` reveals a random unknown recipe: 35% of route caches, every secret (`rtSecret`), 50% of boss wins, and the biologist quiz (fx `note`). `pedSnap` now keeps `abo`/`cyb`/`fz`; `famPanel` draws an ancestor from the live creature when it's still in the roster (falls back to the snapshot) and tags ☣ Abomination.
- **Implant art** (claude/implant-art): surgery implants in `draw()` (`if(t.aug)`) redrawn with `put`/`form`/`tube` like limbs: curved bolted scutes along the back (`backY`), banded swept quills, ridged crest, curved horn crown, scalloped ribbed frill, glossy venom glands, haloed glow photophores, lidded gold third eye. Frill and venom fills sit in `<g class="eye">` so the pixel palette pass keeps their colours.
- **Huge black-market icons** (claude/bm-fix): the `BMI` sunglasses svg in tags was caught by the dossier's creature-picture rules and blew up to full size; `svg.bmi` now has locked, !important sizing. Any new inline svg inside `.dv`/`.dhd`/`.tags` needs the same.
- **Engaging events** (claude/engaging-events): every event opens with a scene (`.tvsc`: biome `scenery()`, the lead's sprite, the event emoji); results animate it (hop + sparkle on a win, shake + red flash on a loss) via `EXP.trailRes`/`EXP.trFresh`. Stat-test choices run a timing challenge (`trQTE` → `trStop`, state in `TQ`): the green zone is `p*62%` of the bar (p from `trOdds`), a gold bullseye in its middle gives +50% money and +10% heal; Space/Enter or tap stops it, it auto-stops after 7s. `trailChoose(v,forced)` takes the result.
- **Blank stats in multi-foe fights, Beasts list overflow** (claude/engaging-events): the battle stat redraw (`.stl` innerHTML) wiped the speech line while the `saying` class kept the stats hidden, leaving the strip blank; the redraw now re-appends any speech and drops `saying` if none is left. Beasts list rows use `grid-auto-rows:max-content` so cards no longer get squeezed below their content when the list is long; long names get an ellipsis.
- **G labels, lab-made founders, black-market icon, lab mini shop** (claude/g-labels): generation tags read G2/G3 (were F); the family tree shows a G number on every node, marks founders "🧪 Lab-made" and fills their missing parent slots with a Lab-made box; ancestor power now uses the panel's own `pw()`. The 🕶 emoji (no VS16, rendered as tofu/plain glyph on many devices) is replaced by an inline SVG `BMI` in chips and the black market header, and by 🕶️ in plain-text spots. `miniShop(c)` in the dossier: Anabolic serum and Mutagen, one click uses stock or buys and doses (`miniBuy`).
- **Boss-fight cards on phones + potions in events** (claude/boss-stats-potions): a ≤600px block for `.bt.multi .fm` keeps the stat line on one fixed-height row, hides the size chip and shrinks badges/limb chips so nothing is clipped. Event stops show `evPots()` (collapsible potion panel, same `campPotion`/`campNo` logic; a click handler on `#route` was needed because the battle one is scoped to `#bt`). An active Rage/Iron brew adds 1.35× to the matching stat and +15% to the odds in `trOdds`.
- **Fix batch** (claude/fix-batch): removed the 'wounded' encounter (enemies started at 65% health, which read as a bug). Trail events now sit on ~25% of fight-bound lines (biome-filtered deck, at most one '?'), and event stops are rarer (`rollRNode`). Family tree rebuilt (`famPanel`): bracket connectors, each ancestor's power (`powOf`, `ancStats` uses the live creature if it exists, otherwise the snapshot; `pedSnap` now keeps `lvl`/`wins`/`bm`), a bloodline summary, stacked layout on phones. Spare-part picker (`partPick`) marks ⭐ Best swap: parts better than the current one in every stat they change and not beaten across the board by another spare.
- **Thoughtful events** (claude/thoughtful-events): `TRAIL` rewritten. Options are safe (`out`), trait (`need`, any team member) or a stat test (`st`+`p`, `win`/`lose`); `trOdds` sets the chance from the team's best stat vs the biome natives' average (`natAvg`), shown on the button. New carry-forward effects: `scout` (clears fog via `EXP.rt.scout`), `foe` (`EXP.trailFoe`, next foe starts hurt), `boss` (`EXP.bossHurt`); both applied in `startBattle`. One event per biome (`bio`), preferred by `trPick()`; events with `note` show a Field note after the choice.
- **Guide Next button** (claude/guide-next): the guide bar's "NEXT" was a label that looked like a button. It's now `#gdn`, calling `guideGo()`: menu/tab links are opened, anything else is scrolled into view and flashed (`.gdflash`), never pressed for you.
- **Stalker removed** (claude/no-stalker): `STALK`, `stalkFight`, the route marker and the caught/turn-and-fight banners are gone; `genRoute` no longer sets `hd`. Steps 1 and 3 are still fights only, so fights can't all be dodged. `test_route` now checks no Stalker shows and the forced-fight rule holds.
- **No Single fight** (claude/no-single-fight): removed the `#skb` button from the Hunt tab; expeditions are the only way out. `startSkirmish()` is kept (the sweep test still calls it). Guide/tour text updated.
- **Seamless necks** (claude/seamless-necks): in `draw()` the body's inner fill is kept as `bIn`; after the neck tube is drawn, the body is painted back over the neck root (clipped to the body, masked by a radial fade `nm…` centred on the neck base), so the neck's shading melts into the body with no crease. Sprites in `art/base` regenerated.
- **Clearer stat icons** (claude/stat-icons): `IC.atk` is now a sword, `IC.spd` a fast-forward double chevron, `IC.dodge` a ghost circle sidestepping to a solid one with a curved arrow (also `GX.dodge`), `IC.def` an outlined shield; `atkUp`/`atkDown` are the sword plus a green/red arrow. All have dark outlines so they read on light and dark backgrounds.
Newest first. One entry per merge: what changed, and anything the next person must know. Keep about 15 and delete the oldest.

- **2026-12-24, abominations reworked:** they're drawn as one of five blob bodies (`ABOF`, `drawAbo`; `c.abo.v`, dealt in turn by `GS.aboN`) while keeping their parents' limbs and moves. Much stronger at birth, but they lose 7% a fight and last 8 fights; odds are 5% lab, 15% bred (`ABO.kin`, for an abomination parent, is also 15%). The body is the last field in share codes. Win rates not measured yet.
- **2026-12-24, trail icons, mutants and rivals (`claude/nifty-faraday-9pgj5z`):** lines on the route map that lead to a fight carry a trail event (`a.ev` in `genRoute`, read with `rtLeg`), played before the fight (`rtFight`). A third are ❓ (`MYST`), rolled when taken. Elite stops became `mutant` (`mutateWild`) and `rival` (`routeRival`); `EXP.foe` tells `nextEncounter` which to send. Balance hasn't been measured yet: check rival pay (3×) and the extra events.
- **2026-12-24, elevation world map:** the Hunt tab's map is one picture, `art/world-map.jpg`, with a light overlay on top (`worldMap`: soft tints and edges, names, crowns, the ⛺ base marker, selection). `tools/generate_map.py` simulates the land, draws the picture and writes the matching region outlines into `WREG`; rerun it rather than editing either by hand (`--draft` is a quick preview). It replaced the drawn regions, props and patterns (`WTEX`, `WPR`, `ISLE`).
- **2026-12-24, Where panel restyle (`claude/where-panel`):** the biome card (`#terr`, `.tcard`) is a scenery banner plus rows and a native-species collection grid.
- **2026-12-24, merge rule:** agents now merge their own finished branch into `main` themselves, after catching up with `main`, resolving conflicts and re-running the tests (Mark's call). Pull requests are optional.
- **2026-12-24, test suite and quick start (`claude/agent-quickstart`):** `tools/tests/` (`python3 tools/tests/run.py`, `--full` for the long sweep), the quick start at the top of this file, and `.gitignore`. The `codes` test keeps `tools/tests/code_lists.json` as a snapshot of every share-code list and fails if one changes order.
- **2026-12-24, bases, fusion odds, black market stock:** a base (`GS.base`, `BASE`) in a terrain whose boss you've beaten gives births a one in three chance (was 10%) of that terrain's adaptation (the `at_` mutations). Fusions form more often, and more so after each miss (`FUSE_CH`, `fuseCh`). The black market holds 1 or 2 of each design (`BMSTOCK`). Adapting after a fight was held back on purpose: it is saved on the branch `claude/base-camp`. Don't merge or delete that branch unless the owner asks.
- **2026-12-24, share codes and tab icon:** codes carry every mutation in the right place again (`packC`, `unpackC`). The deploy copies the icon files: a new file at the top level of the repo reaches the site only if `deploy-pages.yml` copies it.
- **2026-12-23, Stalker and fog of war:** a Stalker hunts you on route maps, fliers scout hidden stops, and some steps are always fights.
- **2026-12-23, agent guide:** this file, and the branch-then-merge workflow above.
- **2026-12-23, world map and route maps:** the Hunt tab is a map, and an expedition is a branching path (fight, elite, event, camp, cache, secret) ending at the boss. Win rates measured before this used the old four-fights-then-boss format.
- **2026-12-23, Taunt:** once per fight, enrages the foe for 2 turns (`TAUNT`). Wild animals can use it too.
- **2026-12-23, Lazarus serum:** can revive the dead, who return with the `revenant` mutation.
- **2026-12-23, Guide mode and tips:** first-time hints, Journal guide page, one-press care for injuries.
- **2026-12-22, party note (PR 21):** the Hunt tab and the last camp suggest bringing three creatures to the boss.
- **2026-12-22, desktop build:** Electron wrapper for Steam in `desktop/`.
- **2026-12-22, botany grafts permanent (PR 20)**, **abominations (PR 19)**, **plants and fungi as grafts (PR 18)**.
