# Art pass log

A scheduled art-improvement pass reads this first, starts from the last entry's "Still weak" list, and appends a new entry.
Contact sheets: `python3 tools/art_contact.py /tmp/wb_contact` (add `--only parts --filter bm_ram,cyb --scale 4` for close-ups).
Black-market and fusion parts only show on a host that has the matching part; the sheet picks valid hosts and marks anything else "(invalid)".

## 2026-12-24

**Changed**
- **Robotic (Tesla) tail:** the spine between the segments was filled `#3f4a5a` with soft shading, which made it nearly black, so the segments looked like beads floating behind the body. It is now a hard-shaded steel rod (`metal`, `MT`) with a bright cable, so the tail reads as one jointed piece attached to the rump.
- **Voltaic sabres (`bm_fang`):** were two short teeth hidden under the muzzle with sparks floating in front of the face. Now two long curved pale blades hang from the mouth line, each with a glowing blue core, and an arc jumps between the tips.
- **Obsidian horns (`bm_ram`):** were a thin horn with full-width orange stripes (read as a candy cane). Now 22% longer and nearly half again as thick, with short glowing lava cracks and a glassy highlight along the front edge.
- **Reaper pincers (`bm_shell`):** were palette-mapped to a dark muddy blob under the chin. They now sit in a `<g class="eye">` so their colour survives, in a lighter purple with a highlight on each claw.

**Before/after:** all four were judged at 4× zoom in the pixel pass. Pure species are untouched (regenerated sprites came out identical).

**Learned:** colours inside `<g class="eye">` go through the ink layer, which turns anything strongly magenta-leaning (min(r,b) − g > 25) into outline. Keep exact-colour purples and pinks under that, or they go black.

**Still weak (next time)**
- Bone crest implant (`aug crest`): a white ear-like blob behind the head, not a crest.
- Pteranodon and quetzalcoatlus: a white bird body with a feather fan, not a pterosaur's leathery wing.
- Crab and trilobite read as spiders (long thin legs, no shell shape).
- Cobra: a flat stick lying on the floor, no raised hood.
- Third eye implant is very small at battle size.
- `bm_sting` (puppeteer sting): its violet glow and strings are faint.

## 2026-12-25

**Changed** (all by moving the art into the 3D body kit)
- All six black market parts, the robot tail, every wing (feathers, bat skin, butterfly, bee and dragonfly, jet) and the pincers now grow out of the body, with muted colours.
- Pterosaurs have leathery wings, the crab and trilobite have shells, the cobra raises its hood, and alligator-like animals have heavy legs.

**Owner's notes:** black market parts glow only a little; show the base of the near wing and near pincer only; keep the mole-rat as it is until the owner returns to it (the body and head are the problem, not the legs).

**Still weak (next time)**
- Bone crest implant, third eye implant.
- Mosasaurus and plesiosaurus have both legs and flippers.
- Shells redrawn as an offset of the back (closed oval, rim, high on the sides); near wing lies over the body; reptile legs heavier, small lizards in between. Tortoise: shell and yellow stomach form one oval, limbs come out from inside.

## 2026-12-25 10:00

**Changed**
- **Mosasaurus and plesiosaurus:** they walked on alligator legs, with an extra belly fin. Legs from either species (`fpd` in the stub-leg block of `kitMake`) are now a short upper limb and one long tapered paddle swept back to the floor, and the separate belly fin is skipped for them (`own.flip` is still set, or the old flat flipper comes back). Hybrids that take their legs get the paddles too.
- **Bone crest implant (`aug crest`):** was a smooth white blob behind the head that read as a rabbit ear. Now a hard-edged bone ridge with four backward-raked points, seated on the skull, with a darker base band and a ridge line up each point.
- **Third eye implant:** about a third larger and a little lower on the brow, so it reads at battle size.

**Before/after:** judged at 3× zoom; full sheets compared pixel by pixel: only these two species and these two parts changed (hybrid sheet differences are pixel noise).

**Learned:** if a kit block stops drawing a part, keep its `own.*` flag set, or `draw()` paints the older flat version on top.

**Still weak (next time)**
- Firefly reads as a big black spider (long legs, no glow on the abdomen).
- Tortoise × whipspider and other shelled hybrids on spider legs look like spiders carrying a shell.
- Gorilla is tiny and dark at battle size compared with the rest.
- Mole-rat (owner will come back to it: leave it).
- Plesiosaurus paddles are uniform cones: could broaden in the middle like a real flipper.

## 2026-12-25 12:00

**Changed**
- **Firefly:** was a clone of the Hercules beetle (tall dome body, long spider-like legs, big dark horn). Now a long, low `roach` body (depth .78), short legs (`six` with `g:.5,r:.75`), an orange neck shield (pronotum) over the thorax, and a three-segment pale yellow lantern at the tail. Its `horns` part (still a horn in the rules) is drawn as a small red shield cap on the head, so hybrids that take it get the cap. `PALX.firefly` keeps the oranges and yellows, which the palette pass otherwise pulled to yellow.
- **Mosasaurus and plesiosaurus paddles:** the paddle is two cones that widen in the middle and taper to the tip, instead of one uniform cone.

**Before/after:** judged at 3-4×. Only the three species' sprites changed after `generate_art.py`.

**Learned:** a new colour on a pure species gets quantized to the sprite palette from `art/manifest.json`; regenerate the art (and add to `PALX` if needed) before judging it.

**Still weak (next time)**
- Firefly's antennae are thick red curves; could be thinner and dark. Its neck shield's dark spot is hidden inside the shield.
- Ankylosaurus reads as a tortoise with a bear's head (round domed shell, no club tail spikes, short snout).
- Tortoise × whipspider and other shelled hybrids on spider legs look like spiders carrying a shell.
- Gorilla is tiny and dark at battle size compared with the rest.
- Mole-rat (owner will come back to it: leave it).

## 2026-12-25, fish and lizards (`claude/aquatic-art`, three rounds)

**Changed**
- Real fins, gills, flippers, long tails and splayed legs; own heads and body shapes for the gulper, hagfish, seahorse, Dunkleosteus, orca, chameleon, Diplocaulus and goblin shark; then markings (salamander blotches, dark backs, soft belly line, crocodile bands and scutes).
- Sea-reptile paddles are the `paddle` legs now, in place of `fpd`.

**Learned:** a part that points straight away from the viewer is inked solid by the fold line. Give it `p:7`.

**Still weak (next time)**
- Crocodile bands are faint at sprite size.
- Mosasaurus body is a plain barrel; the chameleon is rounder than a real one.

## 2026-12-25 14:00

**Changed**
- **Ankylosaurus:** read as a tortoise with a bear's head. Now: six bone spikes along each side of the shell rim, alternating long and short (`K.b==='ankylosaurus'` in `kitMake`, so hybrids with its body get them); the tail club (`K.T==='club'`) is larger and pale bone instead of two small dark balls; the `liz` head is longer and broader (`l:1.15,m:1.35`) with two small bone horns on the back of the skull and above the eye (`K.h==='ankylosaurus'` in the `liz` head block); its ears are low and swept back (`earOf` angle -3.0) so they no longer stand up like rabbit ears.
- **Firefly:** antennae (`feelers` crest, only when `K.e==='firefly'`) are thin and near-black instead of thick red curves; the dark spot on its neck shield sits on top of the shield, where it shows.

**Before/after:** judged at 3×. Only the ankylosaurus and firefly sprites changed after `generate_art.py`.

**Learned:** removing a species from `KIT.earOf` doesn't remove its ears: the older flat ears are drawn instead. Change the ear's angle or size instead. Head-space parts pointing straight back are swallowed by the neck; aim them up and out.

**Still weak (next time)**
- Ankylosaurus head is still round and hippo-like (large head sphere and a very wide neck); its coat keeps the armadillo's dark bands on the legs and flanks.
- Tortoise × whipspider and other shelled hybrids on spider legs look like spiders carrying a shell.
- Gorilla is tiny and dark at battle size compared with the rest.
- Firefly legs are still long and dark for a firefly.
- Crocodile bands are faint at sprite size; mosasaurus body is a plain barrel; the chameleon is rounder than a real one (from the fish and lizard pass).
- Mole-rat (owner will come back to it: leave it).

## 2026-12-25 16:00

**Changed**
- **Brachiosaurus:** read as a big dog: neck 60 on a paraceratherium-sized body with a 28-radius head. In `kitMake` its body draws the neck 1.6× as long (max 96) and its head at 62%, so it has a tall sauropod neck and small head. Stats untouched (`t.neck` and `head.r` unchanged).
- **Firefly:** legs shorter and thinner (`six` `{w:.55,g:.4,r:.6}`), so it sits low like a beetle instead of standing on stilts.
- `tools/art_contact.py --pairs a:b` renders hybrids that keep the first animal's body (the body pick doesn't always stick when the other animal's body can't be chosen).

**Before/after:** judged at 3×; brachiosaurus hybrids with giraffe, lion, eagle and croc parts checked with `--pairs`. Only those two sprites changed.

**Still weak (next time)**
- Brachiosaurus tail is short and its front legs aren't longer than the back ones.
- Firefly legs are still straight dark sticks.
- Ankylosaurus head is still round and hippo-like; its coat keeps armadillo bands on the legs.
- Gorilla is tiny at battle size (tall, narrow upright body gets fitted down) and very dark.
- Yeticrab is a white blob; giraffe × icewyrm is a stick figure on a thin tube body.
- Tortoise × whipspider: a spider carrying a shell.
- Crocodile bands faint; mosasaurus body a plain barrel; chameleon too round.
- Mole-rat (owner will come back to it: leave it).

## 2026-12-25 18:00

**Changed**
- `tools/art_contact.py` now also writes `upgrades.png` (made with `--only parts`): every limb upgrade at Mk I and Mk II on three body plans each, and every plant or fungus graft on a lion and a croc.
- **Titanium tendons (legs upgrade):** were two small metal rectangles at a fixed height, floating across whichever legs happened to be there (invisible on the croc). Now a steel sleeve with a ring at each end on every lower leg, built in `kitMake` from the legs' own `p:2` segments, so it follows wolf, tarantula and croc legs and shares their light.
- **Barbed tail (tail upgrade):** were triangles floating off the tail root. Now 3 (Mk I) or 4 (Mk II) steel collars on the tail's own segments, each with a hooked barb leaning to the tip; works on chain, cone and scorpion tails.
- **Kevlar membranes (wings upgrade):** were a row of dots above the back. Now a riveted steel spar along each wing's arm (feather, bat and insect wings).
- Mk I is steel, Mk II the cyan of the old Mk II; upgraded creatures now get the `METAL` palette (`t.pal` 'cyber'), and Mk II uses the exact `METAL` cyan, or the shading turns it lavender.
- The flat overlays in `draw()` are skipped when the kit drew the part (`KD.own.ulegs`, `utail`, `uwing`); bodies without the kit (gorilla) keep them.

**Before/after:** judged at 2× on the upgrades sheet. Implants, robotics and black-market parts: pixel-identical. No sprites changed (pure species have no upgrades).

**Learned:** the contact sheets aren't pixel-stable between two runs of the same code (a soft white haze can be caught mid-render), so compare by eye, not by diff, on the hybrid sheet. A kit part's colour must be in `R.mats`' keep list or the sprite's palette, or it drifts.

**Parts still weak (next time)**
- Adamantium teeth (snout upgrade): a few tiny teeth, invisible on lion and croc at battle size.
- Diamond-tipped plating (extra upgrade): white specks; should be plates or caps on the horn, spikes or shell itself.
- Gear (`GEAR`: collar, cloak, harness, banner, muzzle, charm) isn't drawn at all.
- Plant grafts are flat 2D stickers on top of the kit body (vines and flowers don't wrap round the body).
- The eagle's far-wing spar pokes up behind the back.

**Still weak (next time)**
- Brachiosaurus tail short, front legs not longer; firefly legs straight sticks; ankylosaurus head round; gorilla tiny and dark; yeticrab a white blob; tortoise × whipspider a spider carrying a shell.
- Mole-rat (owner will come back to it: leave it).

## 2026-12-25 20:00

**Changed**
- **Adamantium teeth (snout upgrade):** were a few tiny 2D teeth, invisible at battle size. Now built in `kitMake` from the head's own `mouth` line: 4 to 6 steel fangs (front canine longer) pushed slightly out from the face so the jaw doesn't swallow them, and a steel plate along the lower jaw. Short cat mouths (less than .45 across) get two long sabre fangs and no plate, which read better than a crowded muzzle. Bird heads get a steel sheath over the beak tip with a darker band where it starts (the old 2D sheath floated in front of the eagle's beak).
- **Diamond-tipped plating (extra upgrade):** were three white or cyan sparkle specks. Now every tapering cone the extra part draws (horn, tusk, antler tines, quills, claw tips) gets a steel cap from 45% of its length to the tip, with a band at its base; stegosaurus-style plates get a pointed steel tip. Mane, shell and dorsal keep the 2D sparkles for now.
- `art_contact.py` upgrades sheet: snout on lion, wolf, eagle, croc; extra on triceratops, stegosaurus, crab, porcupine, elephant (rhino and lobster don't exist, so extra showed only stegosaurus).

**Before/after:** judged at 3× on the upgrades sheet. First try at stegosaurus caps used round ells and looked like marshmallows; pointed cones read as steel tips. No sprites changed.

**Parts still weak (next time)**
- Diamond-tipped plating on mane (Chainmail mane), shell (Titanium shell) and dorsal fin (Razor dorsal fin) is still 2D sparkles.
- Steel-plated trunk / Hypodermic proboscis / Steel-jaw trap (snout upgrade on those snouts) are still flat 2D triangles.
- Gear (`GEAR`) isn't drawn at all.
- Plant grafts are flat 2D stickers on top of the kit body.
- The eagle's far-wing Kevlar spar pokes up behind the back.

**Still weak (next time)**
- Brachiosaurus tail short, front legs not longer; firefly legs straight sticks; ankylosaurus head round; gorilla tiny and dark; yeticrab a white blob; tortoise × whipspider a spider carrying a shell.
- Mole-rat (owner will come back to it: leave it).

## 2026-12-25 21:00, animals round 1 (`claude/graphics-rounds`)

These rounds do the animals themselves; the even-hour passes do upgrades, gear and grafts.

**Changed**
- **Crocodile, Deinosuchus:** dark bars across the back and tail, mixed towards near-black green (a plain darker shade got washed out by the back highlight).
- **Megalania:** pale bands. **Mosasaurus:** body tapers to a long tail that bends down, with a lobe on top (`finOf` style `mosa`), dark back breaking into blotches, no leftover spines.
- **Plesiosaurus:** body tapers at both ends, no spines. **Chameleon:** slimmer, higher off the ground, smaller head.
- `tools/art_progress.py --group` makes a before and now picture for a few animals.

**Still weak (next time)**
- Gorilla tiny and dark; Brachiosaurus tail short and front legs not longer; Ankylosaurus head round; yeti crab a white blob.
- Crocodile bars are blocky on a round hybrid body (zebra × croc).

## 2026-12-25 22:00

**Changed**
- **Steel-plated trunk (snout upgrade on trunks):** were three floating 2D triangles over the face. Now overlapping steel plates on the trunk's own segments, with darker collars between them and a steel cap on the tip, so they bend with the trunk (elephant, mammoth).
- **Hypodermic proboscis (snout upgrade on proboscis):** was the same three triangles, near invisible on a bee. Now a steel barrel with two collars under the face and a long needle reaching forward and down (`bug` heads).
- **Diamond-tipped plating on dorsal fins (Razor dorsal fin):** were sparkle specks over the back. Now a steel sheath over the top half of the fin, thickest along the leading edge (shark, orca).
- **Diamond-tipped plating on shells (Titanium shell):** sparkles replaced by a thicker steel rim round the shell (tortoise dome, armadillo bands); spiral shells get steel bands along the spiral.
- **Diamond-tipped plating on manes (Chainmail mane):** sparkles replaced by steel tips on the front tufts.
- `art_contact.py` upgrades sheet: snout adds elephant, mammoth, honeybee; extra adds shark, orca, tortoise, armadillo, lion.

**Before/after:** judged at 2× and 4× on the upgrades sheet. The first bee needle was too thin to read at Mk I; made the barrel and needle thicker. No sprites changed (pure species have no upgrades).

**Parts still weak (next time)**
- Gear (`GEAR`) isn't drawn at all.
- Plant grafts are flat 2D stickers on top of the kit body.
- Steel-jaw trap (snout upgrade on `trap`) still 2D triangles (no animal has a trap snout now, only matters if one is added).
- The chainmail mane reads as a spiky collar; rings or a mesh texture might suit the name better.
- The eagle's far-wing Kevlar spar pokes up behind the back.

**Still weak (next time)**
- Gorilla tiny and dark; Brachiosaurus tail short and front legs not longer; Ankylosaurus head round; yeti crab a white blob.
- Mole-rat (owner will come back to it: leave it).

## 2026-12-25 23:00, animals round 2: tentacles (`claude/graphics-rounds`)

**Changed** (two iterations, `docs/art-progress/graphics-2.webp`)
- **Octopus:** long arms along the floor with curled tips and suckers, body sack leaning back, eyes on bumps. **Dumbo:** rounded ear fins, webbed skirt.
- **Squid, colossal squid:** pointed body, broad rounded tail fins, arms in a bundle, two long feeding tentacles with clubs. **Vampire squid:** a cloak between the arms and ear fins.
- **Jellyfish:** a bell with long trailing tentacles and frilly arms. **Anemone:** one column on a foot disc, a crown of tentacles.
- **Ammonite:** a big ribbed coil with the head and arms coming out of its open end (was an octopus with a snail shell).

**Learned:** an element with melt radius `k:0` makes its whole tile blank; use a small number. Webs are slow to draw, so keep them to a few strips (`vampiresquid` legs take about half a second the first time, then are cached).

**Next, asked for by the owner:** these two-hourly animal rounds do **plant integration** next (plant and fungus parts growing out of and round the body, hybrids and grafts). Other art passes: please leave plant grafts to them.

**Still weak (next time)**
- Gorilla tiny and dark; Brachiosaurus tail short and front legs not longer; Ankylosaurus head round; yeti crab a white blob; octopus head on a lion body very large.

## 2026-12-26 00:00 (`claude/art-pass-20261225-2358`)

**Changed** (all parts: gear was never drawn at all)
- **Spiked collar:** leather band that follows the neck's real cross-section, steel spikes all round, brass buckle on the near side.
- **Bone charm:** dark cord round the neck with a bone pendant and a fang hanging at the throat.
- **Leech harness:** two leather girth straps with steel buckles, a strap along the back, and a dark-red blood canister with steel caps and a hose.
- **Camo cloak:** mottled green and khaki cloth over the back (a body offset like the shells, with a darker hem). Skipped if the animal already has a shell.
- **War banner:** wooden pole with a gold finial strapped to the back, red flag with gold edges that ripples.
- **Shock muzzle:** two steel rings and bars caging the snout, a cyan electrode, a leather strap over the head.
- `art_contact.py` upgrades sheet: every gear item on wolf, croc, eagle and giraffe.

**Before/after:** before, the 24 gear cells were plain animals. First try had a thin collar and an invisible charm and muzzle at battle size; doubled their thickness. No sprites changed.

**Parts still weak (next time)**
- Shock muzzle and Bone charm don't show on beaks (bird heads have no `mouth`/`nose`); charm is small on croc and eagle.
- Gear isn't drawn on non-kit bodies (gorilla, plants, abominations).
- Banner flag is small on large bodies; maybe scale with `r` more.
- Chainmail mane reads as a spiky collar; eagle far-wing Kevlar spar pokes up behind the back.
- Plant grafts: left to the animal rounds (owner's request).

**Still weak (next time)**
- Gorilla tiny and dark; Brachiosaurus tail short and front legs not longer; Ankylosaurus head round; yeti crab a white blob.

## 2026-12-26 01:00, animals round 3: plants (`claude/graphics-rounds`)

**Changed** (all ten grafts, two iterations; pictures in `docs/art-progress/graphics-3.webp`)
- **Rose, flytrap, pitcher:** a vine winds right round the body's real surface, with thorns, leaves, spiral-petalled roses, toothed traps on stalks and hanging lidded pitchers.
- **Cactus, sunflower:** prickly pear pads and leafy stems rooted in the skin, flowers facing the viewer; the coat turns green round the roots.
- **Kelp:** ribbons draped over the back that hang free below the flank, with float bladders.
- **Fly agaric, glow cap, cordyceps:** caps and stalks of mixed sizes on the back and flank, with mycelium spreading over the skin. Glow caps keep their glow.
- **Slime mold:** a raised web of veins that drips.

**Still weak (next time)**
- Gorilla still has the old flat grafts (it is not built by the kit): fix together with the gorilla.
- Cactus body spines are smudges on fur; cactus on a dumbo octopus is mostly hidden; upright winged birds hide mushrooms behind the wing.
- Plant grafts take longer to draw the first time (about 100 ms more).
- Gorilla tiny and dark; Brachiosaurus tail short and front legs not longer; Ankylosaurus head round; yeti crab a white blob.

## 2026-12-26 02:00 (`claude/art-pass-20261226-0158`)

**Changed** (all parts)
- **Plasma maw (robotic snout):** the kit now builds the animal's own head (`kitParts` no longer drops it for `plasma`) and adds, in `kitMake` (`K.pl`, block `// ---- Plasma maw`), steel plates above and below the `mouth` polyline with a cyan seam between, a steel cap and glow at the mouth's front, steel fangs, a red-lensed scope beside `eye`, and a cable down the neck. Beaks get a steel sheath and a lit stripe. The old 2D steel box head is no longer reached for kit bodies.
- **Shoulder railgun (robotic extra):** built in the gear block (`K.gun`, which now opens it): marches up from behind the shoulders to the skin, a steel strap round the chest (`gring`/`band`), a pivot and base plate, housing, twin rails with a cyan core, three coil bands, a muzzle cap and a red lamp. `own.gun` skips the old floating 2D cannon (still used for upright and coiled bodies).
- **Shock muzzle on beaks:** two steel rings and three bars round the beak, a cyan electrode and a strap over the head.
- `art_contact.py` parts sheet adds the Plasma maw and Shoulder railgun on croc, lion, eagle and giraffe.

**Before/after:** before, the plasma maw replaced the head with a boxy helmet and the railgun hovered over the back on a post; now both sit on the animal and follow its shape. No species sprites changed (pure species have no robotics).

**Parts still weak (next time)**
- Railgun on maned bodies (lion): the mane hides most of the barrel. Railgun on upright and coiled bodies is still the old 2D cannon.
- Plasma maw's scope covers half the eye on small bird heads.
- Piston legs (`mech`) and Jet wings still look pasted on: flat grey tubes and blue blades not grown from the hip or shoulder.
- Bone charm small on croc and eagle; banner flag small on large bodies; chainmail mane reads as a spiky collar; eagle far-wing Kevlar spar pokes up.
- Gear and robotics aren't drawn by the kit on non-kit bodies (gorilla, plants, abominations).

**Still weak (next time)**
- Gorilla tiny and dark; Brachiosaurus tail short and front legs not longer; Ankylosaurus head round; yeti crab a white blob.

## 2026-12-26 03:00, animals round 4: twelve weak animals (`claude/graphics-rounds`)

**Changed** (picture in `docs/art-progress/graphics-4.webp`)
- **Gorilla:** built by the body kit at last: a silverback on its knuckles, long thick arms, small hips, tall crown, heavy brow, bare dark face, silver saddle. Gear, robotics and plant grafts now fit it.
- **Brachiosaurus:** front legs longer than the back ones, sloping back, long tail. **Paraceratherium:** longer neck, upright ears instead of bear ears.
- **Ankylosaurus:** broad low skull with tiles, beak and corner horns; rows of bony studs. **Stegosaurus:** small low beaked head, high hips, two rows of kite plates, tail spikes.
- **Velociraptor:** slim, with a stiff feathered tail, S-neck, feathered arms and sickle claw.
- **Glyptodon:** one big tiled dome. **Armadillo:** bands reach down the sides.
- **Crab:** flatter shell, claws held up. **Yeti crab:** ringed tail end and long blond hair on legs and claws. **Trilobite:** smooth three-lobed back with fine rib lines.
- **Platypus:** wider bill, venom spurs on the hind ankles instead of back spikes.
- Lion, tiger, smilodon and cave lion: smaller ears.

**Still weak (next time)**
- Crab eyes nearly touch the far claw; velociraptor's folded legs are cluttered; trilobite is still dark.
- Smilodon and gorgonops look bear-like; ostrich neck short; triceratops frill lumpy; starfish looks like a lizard; tardigrade legs are plain posts; pitbull looks like a puppy.
- The mole-rat is left for the owner.

## 2026-12-26 04:00 (`claude/art-pass-20261226-0358`)

**Changed** (both parts)
- **Piston legs (robotic legs):** built by the kit on the animal's own legs (`K.mc`, block `// ---- Piston legs`): blue steel sheath on every lower leg segment, a dark band, a ball joint with a cyan lamp at each knee, a hydraulic ram (housing, chrome rod, orange hose) down long bones, and a steel shoe with a toe cap and lit strip. Bird legs (coloured `p:5` segments) included. All of a spider's or insect's legs are kept.
- **Jet wings (robotic wings):** a steel wing shaped like a feathered one: jointed strut with a lit elbow, six primary plates with cyan tips, four trailing plates, five coverts, an engine pod with an orange exhaust under the arm. Near wing lies over the flank (`ro` .6, was .3).
- `art_contact.py` parts sheet: both robotics on wolf, croc, eagle, giraffe, tarantula.

**Before/after:** before, piston legs were two flat grey stilts pasted over the body (four on quadrupeds, a tarantula reduced to four legs), and jet wings were four blue vanes fanned like a peacock tail; now both grow from the animal and share its light and outline.

**Parts still weak (next time)**
- Piston-leg rams and hoses are too fine to read at battle size; upper legs (thighs) stay flesh because they aren't `p:2` segments. Croc piston legs read as dark stubs.
- Piston legs on snakes and tentacled legs still use the old 2D stilts.
- Jet wing engine pod mostly hidden behind the plates.
- Venom glands implant (`aug venom`) is a green blob at the mouth, like a pacifier.
- Railgun on maned bodies hidden by the mane; Plasma maw scope covers small bird eyes; bone charm small; chainmail mane reads as a spiky collar.

**Still weak (next time)**
- Crab eyes nearly touch the far claw; smilodon and gorgonops look bear-like; ostrich neck short; triceratops frill lumpy; starfish looks like a lizard; tardigrade legs plain posts.

## 2026-12-26 05:00, animals round 5: twelve more (`claude/graphics-rounds`)

**Changed** (picture in `docs/art-progress/graphics-5.webp`)
- **Starfish:** a five-armed star standing on two arms, covered in pale bumps, instead of a lizard on tentacles.
- **Titanoboa:** two stacked coils with the head raised. **Slime mold:** a lumpy puddle with forking veins creeping forward.
- **Gorgonops:** long reptile skull with sabre teeth, no longer a bear. **Smilodon:** high shoulders, sloping back, pale muzzle, curved fangs. Lion, tiger and cave lion get the pale muzzle and brown nose too.
- **Ostrich:** long bare neck and head, white wing and tail plumes. **Triceratops:** one smooth tall frill with a scalloped rim, longer horns.
- **Tardigrade:** wrinkled legs with claws, tube mouth. **Pitbull:** deep chest, tucked waist, wide jaw, folded ears, nose visible (also fixed on the cave bear).
- **Trilobite** lighter, **velociraptor** longer legs, **crab** far claw clear of its eyes.
- Leg-swipe animation: its cut-out box no longer goes negative on very low animals (the mole-rat logged a console error, which could fail the sweep test at random).

**Still weak (next time)**
- Smilodon still a little bear-like from the side; tarantula-style legs on many bugs are plain rods; armadillo and hippo fine but plain.
- Ostrich body parts on other animals keep the white wing plumes, which can look like sticks.
- The mole-rat is left for the owner.

## 2026-12-26 06:00 (`claude/art-pass-20261226-0558`)

**Changed** (both parts)
- **Armour plates (implant `plates`):** built by the kit (`K.ag`, block `// ---- implants built on the body`): an `off` shell of the back (like the cloak) in five scutes, each with a light leading edge, dark seams and a rim, and two bolts per seam. Skipped on shells (`own.dome`), upright and coiled bodies, which keep the 2D plates.
- **Venom glands (implant `venom`):** a veined pale green sac on the cheek, found by marching out from inside the head past every element (so it sits over a mane), a throat sac found against the head only, and a dark duct to the mouth corner. `own.aplates`/`own.avenom` skip the 2D versions.
- Palette `'aug'` now exists in `palOf` (`METAL` + `AUGPAL`): before, implanted creatures had no extra palette, so new implant colours were quantized to the animal's own.
- `art_contact.py` parts sheet shows every implant on lion, croc and eagle (was one random body each).

**Before/after:** plates were grey pebbles floating above the back, now a fitted steel saddle; venom was a green pacifier ball in the mouth, now a gland on the cheek.

**Parts still weak (next time)**
- Venom throat sac mostly hidden; cheek gland small on the croc.
- Crest, spines, crown, frills, glow and third eye implants are still 2D overlays; glow spots barely show on the croc; crest small on the croc.
- Piston-leg rams too fine at battle size; jet wing engine pod hidden; railgun hidden by manes; Plasma maw scope covers small bird eyes.

**Still weak (next time)**
- Smilodon a little bear-like; bug legs plain rods; ostrich plumes on hybrids look like sticks.

## 2026-12-26 07:00, animals round 6: insects and spiders (`claude/graphics-rounds`)

**Changed** (picture in `docs/art-progress/graphics-6.webp`)
- **Legs:** all insect, spider, scorpion and crab legs are jointed (thigh, shin, foot) and spread front and back, instead of straight rods. Spines on cockroach, mantis and beetles; orange bands on the tarantula.
- **Feelers:** fine curves, different per species (elbowed on the bee, long and sweeping on the cockroach, clubbed on the butterfly).
- **Hercules beetle:** long horn over the head and a shorter one curving up to meet it. **Gem beetle:** red bands run along the wing cases, not round the body.
- **Meganeura:** a dragonfly now, with a long thin tail and four narrow wings. **Mantis:** raised slender chest, triangular head, folded arms held up in front.
- **Honeybee, butterfly, scorpion, isopod, cockroach:** own body shapes (waist, plates, head shield). Scorpion eyes small, mantis shrimp eyes on stalks.
- **Huntsman and whip spider:** flatter bodies; whip spider has its two long whips.

**Still weak (next time)**
- Honeybee abdomen mostly hidden by its wings; gem beetle keeps the Hercules head horn (it carries the part); whip spider body dark.
- Smilodon a little bear-like. The mole-rat is left for the owner.

## 2026-12-26 08:00 (`claude/art-pass-20261226-0758`)

**Changed** (both parts)
- **Back quills (implant `spines`):** built by the kit (block after the venom glands). Eleven quills, each found by marching up from inside the back (`gsd` on `bodyF`) at three angles round the spine, so they fan across it; raked back, longest over the middle, length from `max(ry, rx*.3)` so a croc gets real quills. Cream with a tan base, a dark band and a dark tip (`mf` along the quill). Skipped on upright and coiled bodies (2D kept).
- **Horn crown (implant `crown`):** five horns rooted on the head's own surface (marched out from inside the skull along a ring of head-space directions, `e.p===1`), curving up, out and back; ridged bands and a pale tip; 25% longer when there's a mane so they clear it.
- `AGK` lists the implants the kit builds (`plates`, `venom`, `spines`, `crown`); `kitParts` passes only those as `K.ag`. Bone colours added to `AUGPAL`. `own.aspines`/`own.acrown` skip the 2D versions.

**Before/after:** quills were a flat fan sticking off the back (on the croc a row of white ticks); now rooted, banded quills that follow the back. Crown horns floated above the croc's head; now they grow from the skull.

**Parts still weak (next time)**
- Crest, frills, glow spots and third eye implants are still 2D overlays (glow spots are flat circles, frill a flat orange fan behind the head).
- Venom throat sac mostly hidden; piston-leg rams too fine at battle size; jet wing engine pod hidden; railgun hidden by manes.
- Quills partly hidden under an eagle's raised wing.

**Still weak (next time)**
- Smilodon a little bear-like; ostrich plumes on hybrids look like sticks; honeybee abdomen hidden by wings.

## 2026-12-26 09:00, animals round 7: thirteen from the full line-up (`claude/graphics-rounds`)

**Changed** (picture in `docs/art-progress/graphics-7.webp`)
- **Irish elk:** huge hand-shaped antlers with points round the edge. **Megatherium:** a ground sloth (big hips, small long head, pale claws, heavy prop tail), no longer a second cave bear.
- **Tube worm:** white tube with a red plume. **Pompeii worm:** fleece of pale bacteria on its back, feathery gills.
- **Woolly rhino:** tall curved front horn at the end of the snout, small ears. **Smilodon:** leaner back, smaller feet and ears.
- **Quetzalcoatlus, Pteranodon:** longer beaks; long neck on the first, long crest on the second.
- **Elephant:** big ear. **Giraffe:** longer neck. **Porcupine:** long banded quills. **Whip spider:** lighter body. **Honeybee:** wings raised so the striped abdomen shows.

**Still weak (next time)**
- Quetzalcoatlus and Pteranodon bodies are still bird-round; hippo muzzle small; dunkleosteus and hagfish plain.
- Ostrich plumes on hybrids look like sticks. The mole-rat is left for the owner.

## 2026-12-27 04:00, animals round 8: thirteen more (`claude/graphics-rounds`)

The owner paused these rounds on 26 December and asked for them again on the 27th.

**Changed** (picture in `docs/art-progress/graphics-8.webp`)
- **Hippo:** wide swollen muzzle with lower tusks, smaller ears. **Dunkleosteus:** deep armoured front with tan plates, slim tail, bigger jaw blades.
- **Quetzalcoatlus, Pteranodon:** slimmer bodies, longer neck and bigger head on the first.
- **Hagfish:** lies in a loose loop. **Ice wyrm:** ice spines down its back and round its head. **Earthworm:** smooth paler saddle, more bend.
- **Ostrich:** fluffy white tail plumes; the wing plumes that looked like sticks no longer show on furry or scaly hybrids.
- **Bald eagle:** white tail. **Argentavis:** bare condor head with a pale ruff. **Cobra:** paler hood with the face held clear of it.
- **Smilodon:** bobtail. **Cave bear:** smaller ears.

**Still weak (next time)**
- Smilodon still a little bear-like; Haast's eagle and the bald eagle share one body; cobra small in its picture; blindfish and barreleye plain.
- The mole-rat is left for the owner.

## 2026-12-27 05:00, animals round 9: twelve look-alikes told apart (`claude/graphics-rounds`)

Changed (two iterations):
- T. rex: deeper jaws with a row of teeth. Allosaurus: longer, lower skull with red brow horns and teeth, so the two no longer share a head.
- Megalodon: deeper front, blunter snout, bigger teeth than the great white.
- Dire wolf: shaggier, heavier head and paws, smaller ears, dark saddle.
- Deinosuchus: broad short snout. Eryops: bigger flat head.
- Archaeopteryx: long feathered frond of a tail with blue bands. Velociraptor: feathers on the arms. Haast's eagle: deeper body, pale streaks on the chest, heavier feet.
- Barreleye: clear dome on the head. Blindfish: slimmer. Smilodon: faint spots.
- Axolotl gills on other animals' heads: no more pink patch on the neck.

Still weak:
- Smilodon still a little bear-like; blindfish and smilodon changed only slightly this round.
- Barreleye's dome is blocky; the eye tubes hardly show.
- Hybrids with a bat's head on a big body read as a dark lump.
- The mole-rat is left for the owner.

## 2026-12-27 07:00, animals round 10: bat heads (`claude/graphics-rounds`)

Looked through all 125 sprites; only two real faults were worth a round. Changed (two iterations):
- Bat and ghost bat: a head of their own, with an upturned pink snout, small fangs and a nose leaf (tall on the ghost bat). On big bodies the old one looked like a bear.
- Smilodon: shorter, squarer face, smaller ears.

Still weak:
- Bat heads without bat ears still need a second look to recognise.
- Barreleye's dome is blocky.
- The mole-rat is left for the owner.
- The line-up is in good shape: further rounds should start from what the owner points out.
