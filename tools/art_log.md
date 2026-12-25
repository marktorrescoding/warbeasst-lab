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
