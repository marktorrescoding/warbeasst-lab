# Warbeast Lab

**Contributing, or working here with an agent?** Start with [CLAUDE.md](CLAUDE.md): a short guide to the code, the branch-then-merge workflow and recent changes.

A mad-scientist creature breeding and battle game that also teaches biological classification.

- **Lab:** splice two real animals trait by trait. Crosses between distant relatives cost more but come out stronger. Power, stats and moves update live as you swap genes.
- **Codex:** shows where the parents' lineages split, from kingdom to species, and builds Latin names by real naming rules.
- **Specimen hunt:** you start with four gentle herbivores (rabbit, goat, white-tailed deer, horse). Beat wild natives on expeditions to collect their DNA, and defeat an extinct legend at the end of each terrain to unlock it.
- **Limb combat:** target the body or individual limbs. A crippled limb takes its move, its stats and its upgrade's stats with it until it is repaired. Crippled limbs can be grafted onto your creature mid-fight, can be lost for good after a fight, and regrow or get replaced by splicing.
- **Robotic limbs:** bolt a plasma maw, piston legs, jet wings, tesla tail or shoulder railgun onto any creature. A robotic part keeps the limb's own move and effects, makes them stronger and adds its own. It can also rebuild a lost limb. Wearing 1 to 4 parts unlocks set bonuses, up to Overdrive and a force shield.
- **Instinct dice:** every intact limb gives one die, plus a core die for slamming or bracing. Each turn the dice are rolled and the creature wants its best one. Ordering that die gives a bonus; ordering another costs control and may be ignored; letting it loose wins control back; control can also buy rerolls. Losing a limb loses its die.
- **Full-screen battles:** every fight opens in a full-screen view with stat icons, move graphics, hit effects, blood drops, stun stars, fresh wounds that heal into scars, and crippled limbs drawn in place.
- **Terrains:** eight environments with standing effects and an event every three rounds.
- **Your art:** load your own picture for any animal (`lion.png`) or cross (`lion-eagle.png`). Everything without a picture keeps its drawing. Pictures are saved in that browser (IndexedDB).

Single self-contained file: open `index.html` in a browser. Progress is saved in the browser's local storage.

## Pixel art

Base sprites for every species live in `art/` (`art/base/<id>.png`, the finished picture with its floor in `art/full/<id>.webp`, plus `art/manifest.json` with each animal's palette and real-life size). Rebuild them with `python tools/generate_art.py`. The game requests the manifest at start-up; hybrids, scarred or crippled creatures are pixelated in the browser from their spliced body parts using both parents' palettes. Sprites in the lab and in battle are scaled to the animals' real sizes. Turn pixel art off under *Your art*.

## Deploying

Every push to `main` (including merged pull requests) runs `.github/workflows/deploy-pages.yml`: it checks the game script parses, builds the site and force-pushes it to the `gh-pages` branch. GitHub Pages serves that branch at https://marktorrescoding.github.io/warbeasst-lab/ (Settings → Pages → Source: **Deploy from a branch**, branch **gh-pages**, folder **/ (root)**).

## Mutations, destinations and the graveyard

- **Birth mutations:** the rarer the cross, the likelier a mutation (5% for same-genus up to 55% for Abominations). Most are gifts: a signature attack (Venom bite, Thunder stomp, Acid spit, Spike burst, Sonic howl), a passive (Regeneration, Armoured hide, Second heart, Reflexes, Predator sense) or a terrain adaptation (Gills, Gliding membranes, Thermal coat, Night eyes). About 1 in 8 is a defect. Rarity's raw stat bonus is now smaller (up to +10%).
- **Destinations:** a random drop is free; choosing a terrain costs $40, $70 or $100 by danger.
- **Breeding:** pair any two of your creatures, pure or hybrid, for a fee. Success is a chance shown before you try: 15% plus 7% per rank the closest parent animals share (64% for the same animal), +8% per veteran parent, plus optional fertility serum (+12/24/36% for 30/70/120% of the fee), capped at 95%. The fee is lost if it fails. Each young a parent has makes its next breeding cost 50% more. Pure × pure of the same animal gives a pure young; otherwise the young mixes the parents' animals, with a 10% chance of a three-way combo. Tune it in `BREED` and `SERUM`.
- **Saves:** three separate slots, each with its own game, plus *Start over* to erase the slot you are playing. Older saves load as slot 1.
- **Graveyard:** every death is recorded with the killer, the killing move, the place and the date.
- **Nemesis:** a creature killed by a wild animal leaves a nemesis that ambushes your next expedition (encounter 3). Beat it to recover the body: bury it with honours (insurance plus the Avenger trait) or harvest a limb, kept on ice and spliced on for free.
- **Ink layer:** outlines and eyes are drawn crisp on top of the pixel bodies.

## Party brawls, customization and surgery

- **All-out party mode:** your three creatures and the whole enemy pack fight on the field together. Everyone acts in speed order (shown in the tray), you tap an enemy to target it, and several allies hitting the same enemy in a round gang up for up to +20% damage.
- **Team synergies:** Pack bond, Menagerie, Hunting party, Herd, War banner, and Alpha for enemy packs.
- **Encounters:** ambushes, wounded beasts, den defences, stampedes and fog. Wild animals can roll affixes: Rabid, Armoured, Swift, Giant, Alpha, Albino, Escaped lab cyborg, Old warrior.
- **Customization:** a temperament chosen at creation (retrain later), gear (Spiked collar, Bone charm, Leech harness, Camo cloak, War banner, Shock muzzle) and cosmetic dyes.
- **Upgrades:** each limb upgrade has a Mk II tier, and upgrades now show on the body (silver for Mk I, glowing cyan for Mk II).
- **Body-plan synergies:** Apex hunter, Charger, Aerial ace, Amphibious, Bruiser, Venom kit, Chimera, Reinforced, Bio-mech.
- **Surgery unit:** two implant slots for extras that change the look and add perks (Bone crest, Back quills, Third eye, Armour plates, Neck frills, Venom sacs, Horn crown, Glow spots). Implants can also drop in the field.
- **New organisms:** scorpion, mantis, crab, moon jellyfish, garden snail, starfish, Venus flytrap, saguaro cactus, sunflower, fly agaric and zombie-ant fungus. Plants and fungi are grafts (see Plants and fungi).
- **Fair play:** leaving or reloading the page mid-fight counts as abandoning it (badly hurt creatures are left for dead, the rest come home injured). Sold animals can be bought back for 125%.

## Battle scenery and wounds

- Every terrain has a layered, animated battle background (savanna sun and acacias, reef light rays, coral and bubbles, drifting cliff clouds, tundra snowfall, swamp fog and fireflies, volcano lava and embers, cave stalactites and glowing eyes, jungle canopy and falling leaves).
- Terrain events play a full-screen effect: dust wall, tide surge, gale, whiteout, leeches, eruption with falling rocks, bat swarm, vines.
- Wounds match the attack: bite rings, claw slashes, bruises (with dizzy stars), punctures, scorch marks and electric burns, placed on the part that was hit. Each creature reacts in its own way when hit.
- Overkill hits make the loser **explode**: a killing blow at least 20% of its max health beyond what was needed (10% on a critical) bursts its picture into chunks (`blowUp`).
- Mutagen is capped at 3 doses per creature, and each dose is riskier than the last. The Venus flytrap is a starter specimen.

## Keeping it hard, new sets, PvP

- **Notoriety:** easy wins (70%+ health left) raise it, losses lower it. Each point makes wild animals tougher. From 3 stars they evolve counters to your team: Thick hide, Clotting blood, Iron will, Net thrower, EMP glands, Keen senses, Venom fangs. From 5 stars a **rival scientist's** creation may hunt you on an expedition: it pays triple, always drops loot, and beating it calms the wild.
- **Hazard contracts:** Blood moon, Horde, No potions and Iron will, each opt-in for extra pay.
- **Expedition sets:** Set I (present day). **Set II, Primordial** unlocks after beating all 8 bosses and brings 8 real prehistoric giants (Paraceratherium, Dunkleosteus, Quetzalcoatlus, woolly rhinoceros, Deinosuchus, Arthropleura, Andrewsarchus, Meganeura). **Set III, Endless** is the last and hardest.
- **Salvage needs the Cryo freezer** lab upgrade ($200). Until you own it, no parts, implants or robotics can be taken from a body.
- **Robotic parts** can't be bought. They are rare salvage from rival scientists (50%), escaped lab cyborgs (35%) and bosses (10%), and cost $250 to fit. See Cyberware limits.
- **PvP arena:** two players fight their own custom creatures, either player 2 from another save slot on the same device, or a friend's creature code (share codes from the arena or a creature's profile). Nobody dies: winners get a PvP record.
- Kill effects finish before the results slide up.

### Starters and the $1 rabbit
- Starter DNA is rabbit, goat, deer and horse. The Venus flytrap has to be found on expedition again. Saves that got it free from the starter list lose it, unless a living or fallen creature already uses flytrap parts.
- The lab always offers a plain, unspliced rabbit for $1, so you can never be fully locked out.

### Rarity rework and 29 new organisms
- Rarity labels follow how far apart the parents sit in the tree of life: same genus or family is Common, same order Uncommon, same class Rare, same phylum Epic, same kingdom Mythic, and different kingdoms Cross-kingdom. Fees are a bit cheaper for close splices and steeper for far ones.
- Starters are now rabbit, hare, goat, sheep and deer. Every starter has a close relative, and no starter splice is Epic. The horse is found in the savanna (saves that already have it keep it).
- 29 new species across the tree: hare, sheep, hippo, gorilla, porcupine, armadillo, platypus, orca, ostrich, chameleon, Galápagos tortoise, cobra, axolotl, piranha, anglerfish, seahorse, tarantula, Hercules beetle, honeybee, giant squid, mantis shrimp, earthworm, tardigrade, sea anemone, pitcher plant, rose, giant kelp (kingdom Chromista), glowing bonnet mushroom and slime mold (kingdom Protozoa). Each lives in one or more biomes.
- Armoured shells (armadillo, tortoise) draw as plated domes; slimy skin ("slick") is inherited with the coat, so axolotl, kelp and slime-mold hybrids shimmer.

### Weaker starter stock
- Rabbit, hare, goat, sheep and deer are meek: their stats are scaled to 70–78%. A hybrid shares the penalty across its parents, so rabbit × lion is about 85%. Weaker creatures also cost less to splice, because the strength fee drops.


### Static battle background
- Attacks no longer shake the field or fire a beam across it, and terrain events no longer play full-screen overlays. Hit effects stay on the creatures.

### Signature parts and part grades
- `SIG` gives about 40 species a signature part (A grade), such as crocodile death-roll jaws, eagle raptor talons, rabbit radar ears or tortoise fortress shell. Any creature whose part comes from that species (picked in the lab, bred, or spliced on) gets the stat bonus and a ★ badge. The lab's part picker shows which parent carries a signature.
- **Extract signature** ($90, or $150 for the ten strongest, two clicks) moves a signature into the inventory so it can be spliced onto another creature. The donor keeps the limb but loses the bonus for good. Wild creatures can also drop signature parts, ears included.
- Every part gets a grade (A top 35%, B 30%, C 22%, D the rest) from its stats and move, compared with all parts of the same kind. Signatures are at least A. Upgrades and robotics raise a grade by one, but never past A: only fusion parts are S.
- Parts from the boss species (both sets) are 12% stronger, in the stats they add and in move power. Tune it in `BOSSUP`.
- Each limb card in the Corral shows the grade of the limb the creature is wearing, on the same scale as spare parts. A limb whose signature was extracted drops one grade.
- Spare parts live on the Inventory page, and each limb card in the Corral has a dropdown of the spares that fit. See Inventory.
- The breeding panel shows both chosen parents side by side.

### Reputation and the black market
- Reputation runs from −50 to 100 and is shown at the top of the shop. Beating a boss gives +12, Dr. Vex's Chimera +15. Fleeing costs 6 and going home early from camp costs 4. Retreating after a Lizard tail drop is free. Older saves start with 6 per boss already beaten, up to 60.
- Every point changes prices by 0.25%: potions, limb upgrades, implants, gear, lab upgrades and the black market get cheaper, and spare parts sell for more. Below 0 it works against you. Tune it in `REP`.
- The black market opens at 30 reputation, with more parts at 50 and 75. It sells six A-grade designs that never drop (`BMKT`, with `blk:1` in `FUSE`).
- Stock is limited to 1 or 2 of each design. A delivery refills it after every 3 bosses or mutant nests beaten (`BMSTOCK`).

### Fusion parts
- When a creature is created in the lab (10%) or bred (16%), two matching parts from its parents can merge into one S-grade part, such as a crocodile tail and a scorpion stinger into an Armoured stinger. At most one forms per birth. Every matching birth that misses adds 1% to the next chance, up to 15%, until one forms. They never form from splicing spare limbs, drops or combining.
- There are 35 recipes in `FUSE`, listed under Journal → Fusions. A fusion has the best of each stat from both parts plus a bonus, every effect of both moves, and at least 12% more power than either. It also keeps both parts' home biomes.
- A fusion part stays with its limb: it can be swapped into the inventory, combined to Mk I and II, harvested and shared by code. Two hybrids always pass it on; a pure parent makes it an even chance. The chances are in `FUSE_CH`. Add recipes only at the end, because share codes store their order.

### Lizard tail
- A trait a creature can be born with. Young of a chameleon, Megalania, axolotl, starfish, octopus, crab or tarantula have a 20% chance, young of a parent with the trait 35%, and any birth mutation can be it.
- At 0 health in a real fight the creature drops a limb instead of dying (tail, then special part, wings, legs), clears its ailments and heals to 35%. You then choose to retreat, which works in a rampage and costs no trust, or to fight on.
- It works once per fight and not again until that limb has regrown (3 wins) or been replaced. Upgrades and robotics on the dropped limb are lost. Tune it in `SHED`.

### Elite generations
- Breeding two hybrids makes an elite next generation (F2 Elite, F3 Paragon, F4+ Apex). In each limb it keeps the best-graded part either parent carries, spliced signatures included. It has a 40% chance of a three-animal body, gets hybrid vigour (+6% to every stat per generation past the first, up to +18%) and has better mutation odds.
- Elites glow: a pulsing aura in their generation's colour (cyan, violet, gold), glowing rune markings and rising sparkles, plus a 🧬 badge.
- Share codes now carry generation, spliced ears and extracted signatures. Older codes still load.

### Nicknames
- Default nicknames mix about 150 base names with titles, odd adjectives and suffixes (Damp Kevin, Agnes the Moist, Count Crouton, Beans of Accounting), plus jokes on the creature's own species (McCrocface, Crocinator, Sir Goat-a-lot).

### Two eyes, better tusks, muscle
- Every eye style draws a second, slightly smaller far eye (three-quarter view) with its own brow, and it squints in pain too.
- Tusks are tapered and outlined, a near and a far one rooted at the corner of the mouth, so they sit right on any head. Mammoth tusks are longer and curl more.
- Muscle builds with level (up to level 11) and with the new **Anabolic serum** (shop, $140, lab use, up to 3 doses): a bigger chest, thicker bulging legs, muscle lines and, on serum, veins. Each dose gives +7% attack and +5% health but −3% speed, and risks Roid rage (Unstable). Doses are saved in share codes.

### Limited gene edits
- Each parent pair rolls its genes at random. In the builder you can change up to 3 genes away from that roll (colours are free) and reshuffle the whole roll twice. Changing a gene back gives the edit back. The roll stays with the pair until you create, so switching parents doesn't reroll it. Edited genes are outlined, locked ones dim, and the Genes header shows edits and reshuffles left. Tune with `GENE_EDITS` and `GENE_REROLLS`.

### Better fog
- Fog is layered, noise-textured mist that drifts slowly at two speeds, replacing the flat band. The swamp gets green-grey mist and the caves a dark violet one. The Thick fog encounter now shows a dense grey-white fog in any biome.

### Better shaping and shading
- Bodies without a hand-made outline now use a rounded anatomical silhouette instead of a plain ellipse: a slight shoulder rise, fuller chest, tucked belly and haunch. Swimmers taper toward the tail and upright creatures are egg-shaped, each with a small per-species variation.
- Every body and limb gets stronger volume shading: a broad form shadow, a darker rim, a bright highlight edge, a soft reflected light along the bottom and a darker underside. Legs darken where they meet the body.

### Control states
- Control is a live state in every fight:
  - **Locked in (80+):** +10% accuracy, takes 8% less, and ordered moves cost 25% less and hit 20% harder with +8% crit.
  - **Steady (50+):** normal.
  - **Restless (25+):** −4% accuracy, takes 6% more, ordered moves cost 40% more, and it has a 12% chance each turn to act on its own.
  - **Rampage (under 25):** +6% damage but takes 22% more, −8% accuracy, ordered moves cost 60% more, and it has a 25% chance each turn to go berserk and hurt itself for 7% of its health.
  - A creature never acts alone two turns in a row. The Unstable trait adds its own 8% chance at any control level. The prompt names the cause: the trait, or low control and what wore it down. Tune it in `CBANDS` and `ZERK`.
  - **Calming spray ($180):** +40 control without using a turn, and it stops a creature that is about to act alone. It can't be bought during a fight, so pack one.
- **Hit chance:** the percentage on a card is exactly what gets rolled, even if the move's control cost drops the creature into a worse control state. It never goes below 30%.
- **Dodge and blind last one round.** Dodge works against every attack until the creature's next turn. Blind covers the victim's whole next turn, then wears off whether or not it attacked. Two rounds instead: octopus and squid ink, the fox's Feint, and the Mirage plume and Prism wings fusions. Tune it in `LONG`, `LONG_FZ` and `LONG_R`.
- **Accuracy moves (ACC+):** raise a creature's accuracy for the rest of the fight, by 4% per charge for a pure buff and 2% per charge for an attack that hits, up to +35% in total. Pure buffs: Steady stance (tufted tails), Blood frenzy (dorsal fins, along with attack) and Lock on (the Hawk eyes birth mutation). Attacks: Tail lash (long tails) and the eagle's beak, owl's wings, chameleon's tongue and mantis shrimp's jaws. Tune it in `AIM` and `KEEN`.
- Getting hit (more for big hits and crits), having a limb crippled and bleeding all drain control. Let loose gives +12 (was +20) and in-sync moves +5.
- A coloured badge next to the control number shows the state, and the control bar changes colour with it. In simulations, managing control (ordering when it's high, letting loose when it's low) beat both ordering every move and letting loose every time. Tune in `CBANDS`.

### Permadeath
- Rookie protection is off (`ROOKIE=0`): a knockout in any real fight (skirmish, expedition, party) kills the creature for good and sends it to the graveyard. Fleeing, sparring your own creatures and PvP never kill. Set `ROOKIE` above 0 to spare new creatures' first fights again.

### Faces
- Every creature carries a face seed (`fs`, saved in share codes) that picks its eye style (round, bean, sparkly, sleepy, lashed, button, googly, coloured iris), iris colour, eye size and spacing, nose (triangle, button, heart, oval, piggy, in dark, pink or brown), mouth (smile, cat, open with tongue, smirk, buck teeth, grin, none), optional fangs and blush. The face shown in the builder is the one the creature keeps.

### Feeding
- Each creature has food (0-100). Every real fight burns 14-31, more for bosses and bigger creatures. Under 40 it's Hungry (−10% attack and defence, starts fights with 10 less control); under 15 it's Starving (−25%, 25 less control) and won't start an expedition until fed. Feed it on its page with a snack, meal or feast in its own diet: raw meat, fresh greens, fertiliser or compost, priced by size. A feast also cures an injury. Forage at camp gives +15 food. A food badge shows on every creature.

### Steady battle layout
- The control panel, narration box and event banner have fixed sizes in battle, so the creature windows never resize between turns.

### Proportions and idle motion
- When drawing hybrids, the head, legs and neck are fitted to the body they ended up on, so mismatched parts stay believable. Streamlined bodies get shorter legs, and heavy bodies on two legs get sturdier ones. Stats are unchanged. In the builder and on creature pages, creatures breathe from the feet instead of floating.

### Body sizes
- Every animal has a Small, Medium or Large body, worked out from its drawn body (`SIZE_FIX` corrects the few that mislead). A hybrid takes the size of the parent its body comes from, so the Body gene changes it.
- **Small:** +14% dodge and 40% more base health than before, still far less than a big body. **Medium:** +3% dodge. **Large:** −10% dodge, which can push the total below zero.
- Sizes counter each other: small beats large, large beats medium, medium beats small.
  - Small against large: 30% more damage, +12% crit, 5% more likely to hit.
  - Large against medium: 15% more damage.
  - Medium against small: 20% more damage, 13% more likely to hit.
  - Large against small: 18% less likely to hit, but 15% more damage when it does.
- Badges show the size everywhere, and the fight panel shows a Size edge or Outsized tag. Tune in `SIZES` and `SIZEVS`.

### Distrust
- Fleeing a real fight adds 12 distrust. Fighting hungry adds 5 and fighting starving adds 12. Each point lowers the most control the creature can have by 1, down to a cap of 40.
- Feeding it (4, 8 or 15 for a snack, meal or feast) and winning while it is fed (5) earn trust back. Sparring, PvP and heading home from camp don't count. Tune in `DISTRUST`.

### Splicing scene
- Creating or breeding plays a short petri dish scene: a drop from each parent, mixing, then the creature rises or the culture dies. Tap or press Escape to skip. Reduced motion goes straight to the result.

### Plants and fungi
- Plants, algae, fungi and slime molds are never parents or body parts. They are a **graft**: one per creature, added on the **Botany** tab in the Corral for $250 (reputation changes the price). It is permanent: it can't be replaced or removed, a second click confirms it, and the tab greys out afterwards.
- It needs a mix of two animals, at level 4 or higher, and two different bosses beaten. You also need the plant's DNA, won from the wild creatures that carry one (about a quarter of them where plants grow, `WILD_FLO`).
- A graft tints the coat and grows leaves, vines, flowers or caps on it. It adds no limbs and no stats, can't be broken, and isn't passed on by breeding.
- **Plants** give one passive: Spines (cactus) return 35% of the damage and can cause bleeding, Pollen (sunflower) blinds and heals 4% a turn, Sweet scent (rose) charms, Poison coat (flytrap) poisons, Regeneration (pitcher plant) heals 5% a turn, Tangling vines (kelp) snare and weaken.
- **Fungi and slime** give one active move: Spore burst (fly agaric) confuses, Mind control (zombie-ant fungus) charms and weakens, Glow burst (glowing bonnet) blinds and poisons, Slime wave (slime mold) snares and weakens.
- **Confusion:** for 2 turns, a 40% chance to hit itself for 6% health instead of acting (20% for bosses), then the same short immunity as charm.
- Older saves convert when they load: a plant parent or limb becomes the creature's graft, animal parts take its place, and loose plant parts are paid out (`floMigrate`). Old PvP codes convert too.
- **Poison:** 4% of max health a turn for 3 turns, stacking up to 3 times (half on bosses). **Charm:** for 2 turns, a 60% chance not to attack (30% for bosses), then a short immunity.
- Tune in `BOTA`, `PAS`, `POISON`, `CHARM` and `CONFUSE`.

### Bosses beaten
- On the Hunt page every terrain shows a skull: dim until its boss is beaten, green with a tick after. The boss in the terrain panel also changes to "Beaten". It follows the chosen Set, because each Set has its own bosses. Set III clears its ticks each time you finish a loop.

### Cyberware limits
- **Level:** the 1st to 5th robotic part need level 4, 8, 12, 16 and 20.
- **Wear:** each part lasts 20 fights, then burns out and is scrapped. The limb underneath stays. Sparring and PvP cause no wear.
- **Maintenance:** $80 per part every time the creature comes back from an expedition, also after fleeing or retreating. An unpaid part wears 5 extra fights.
- **Power:** roughly level with an ordinary limb upgrade. A part on an empty slot gives a weaker attack than one on a real limb.
- **Overdrive** (3 parts) fully charges one move of your choice, once per fight.
- Tune in `CY_LIFE`, `CY_UPKEEP`, `CY_SKIP`, `CY_LV`, `CYBOOST`, `CYBARE` and `CYB`.

### Feed all
- The Corral has a Feed all button. It buys snacks for everyone at home, hungriest first, until each is within 15 of full or the money runs out.

### Weather
- Thick fog and the savanna dust storm are painted from tileable noise with light and shadow, and drift behind and in front of the fighters. The storm lasts for the round it blinds. Tune in `WXK` (colours) and `WXL`/`WXF` (layers).

### Simpler meals, cleaner builder, Breed tab
- **Meals:** every creature holds up to 3 meals (🍖🍖🍖). Each expedition eats one, and with none left it stays home until fed. One Feed button refills it, and Feed all feeds everyone. No more food points, portions, diets or hunger penalties. Feeding still earns back trust.
- **Builder:** gene fine-tuning starts folded into a one-line bar. With it folded, the stats, moves, name and Create button sit beside the creature, so the builder fits a laptop screen. The parent lists scroll inside their own columns.
- **Breed tab:** breeding has its own tab next to the Corral.

### Battle polish
- **Shadows:** a creature's shadow fades away when it's knocked out.
- **Wounds:** bites, slashes and bruises are clipped to the creature's own silhouette, and sized from its body.
- **Wild foes:** never get environment penalties in their own biome. See Home parts.
- **Bosses:** go into a red-glowing Rage at half health (+30% attack, shake off stuns, heal 10%) and a Last stand at 20% (+15% more attack and harder to hit). Every boss brings minions, including solo bosses.

### Trail encounters
- Between expedition fights you may stumble on one of 11 encounters: a still pond, glowing berries, Dr. Vex's booby-trapped crate, a hot spring, a strange mushroom, a sleeping giant, Dr. Vex herself, a trapped animal, a smoking meteorite, ancient bones, or a lost field biologist who quizzes you on taxonomy.
- Each has 2–3 choices labelled safe, gamble or big gamble. Some choices only appear for creatures with the right body (🐟 swimmers dive, 🦅 fliers swoop, 🍖 predators eat the bird, 🦏 horns smash, 🍄 fungus blood, 🐘 giants, 🦖 extinct blood).
- A dice roll reveals the outcome in a result card with chips showing exactly what changed. No encounter repeats within a run.

### Field surgery at camp
- "Swap parts" at camp lists the spare parts that fit each creature on the run, with their stat changes. Parts salvaged on this run are marked NEW. Grafting costs $40 and the part is ready for the next fight.

### Status effects you can see
- On fire: flames lick the creature's feet. Poisoned: rising green bubbles and a sickly tint. Charmed: floating hearts. Blinded: a drifting mist.

### Rarity from cool combos
- Rarity (Common to Legendary) is now a coolness score: signature parts, crossing kingdoms, extinct blood, predator with prey, tiny with giant, flying and swimming (or a flying plant), a full arsenal of weapons, three-animal bodies and elite generations. The rarity tag's tooltip says why. Picking cooler parts in the builder makes a rarer creature.

### Shapes and muscle
- Feathered wings fold back along the shoulders at a sensible size instead of fanning over the body, and pincers reach forward from under the chin. Muscle grows more visibly with level, Anabolic serum and limb upgrades.

### Inventory
- One column per part type, best tier first. Matching parts (same slot, species, upgrade level) stack.
- **Combine:** two matching parts become Mk I, two Mk I become Mk II. Each level raises the grade by one and works like a limb upgrade. Two worn robotic parts merge their remaining fights, up to 20. Ears can't combine.
- **Sell everything below** S, A, B or C, for all types or the chosen one (two clicks). Robotic parts are skipped and only sell one at a time.
- **Corral:** a card per slot with a dropdown of the spares that fit, by tier, showing what each would change. Swapped-out parts keep their Mk I or Mk II.
- On desktop both pages fit the window, and long lists scroll inside their own box.

### Potions at camp
- Between expedition fights you can use any number of battle potions, on any creature in the party. It doesn't use up your camp action (rest, patch, forage or press on).
- Rage serum, Ironhide elixir and Smelling salts used at camp last for the next fight.
- **Boosts don't stack:** one Rage serum and one Ironhide elixir per creature per fight, counting doses taken at camp. The two can be combined.
- The No potions contract also blocks potions at camp.

### Area scientists and their letters
- Every area has its own scientist (`SCI`), with their own signature and pen: the eight contestants in the Present day, the team Vex hired in the Primordial, and the Institute's last staff in the Deep earth.
- Each left three letters they never posted, every one about an animal of that area. Letter 1 comes with your first win there. Letter 2 is in a cache or secret (or a 25% chance after a win) and has that animal's DNA taped to it. The boss gives whatever is left. The Hunt tab and the route say where the next page is, and the Journal's Case files tab keeps them. State: `GS.pg`; code: `findPage`, `pgHint`.
- A letter turns up sealed (`ltrHTML`): open it and the envelope animation leads into the text (`sciOpen`), or skip it for the short version. Either way it's in the Journal's Case files. In `SCI`, each letter is `[species, text, short version]`.
- Torn scraps are about animals of the area you find them in and are signed by its scientist (`x.w`). Fusion notes prefer recipes that use a local animal. Rival creatures belong to that area's scientist and have a local animal as one parent.
- Finishing sets of notes moves the story on: 3 and 5 contestants, 2 of Vex's team, and Theo Crane's.

### Corral and Journal tabs
- The Beasts tab is now called **Corral** (its page id is still `roster`). Once you have a base it's called **Base**. Sort the creatures there by date made, power, level, limb upgrades made or upgrades still available.
- The Field journal's tabs run down the left side and fold to icons with the « button (`jFold`). Computers remember the choice (`GS.jfold`). On phones they start folded, open over the page, and fold again when you pick one.

### Beaten bosses stay gone
- Once you beat an area's boss it never comes back. You can still explore there (`EXP.clr`, `clr()`): half of the plain fights become mutants, and the route ends at a **mutant nest** (solo: a mutant and a minion; party: three creatures, two of them mutants) that pays 75% more. Clearing a nest still counts towards black market deliveries.
- The Deep earth no longer loops. Old saves that had cleared it keep all eight bosses beaten.

### Story: Dr. Vex
- **Setup:** you and Dr. Vex worked out **the Singularity** together: every generation of hybrids is stronger and obeys less, until nobody can control them and chaos follows. **The Institute** read the research, saw weapons, and started a contest with huge prizes. That's where all the scientists come from. Vex couldn't turn the money down, and she's the best of them. You enter as well, and secretly spend the prize money on the DNA that can stop it.
- **Chapter 1, The Institute:** every area's boss is one of Vex's winning entries that stopped listening. The wild hybrids are breeding by themselves. The Institute demands your creatures (below).
- **Chapter 2, Lazarus:** Vex spends her winnings on stronger, older animals. Her notebook shows she knows the danger and is doing it anyway. You learn the Root Sequence is the off switch.
- **Chapter 3, The grand final:** you against Vex and the Chimera, which she can't control. Then **choose**: hide her, or hand her to the Institute and keep your cover.
- **Chapter 4, The Endless (Deep earth):** nobody controls the Institute either. Its people got rich and left; the machines have been sending the letters, the money and the demands.
- **Ending:** with every species found, **choose**: release the Root Sequence and end splicing, or lock it away and stand guard.
- **The Institute's demands (`WBN`, `WB`, `GS.dem`):** after 2, 7 and 13 bosses it wants one creature with at least 70% of your best one's Power. It pays $600, $1,800 and $4,000. After 3 outings, fights pay half until you deliver. It never asks while you have fewer than two creatures at home. The creature becomes a warbeast: it keeps everything it had, gains a level and a robotic part, and is never scaled down (`wbFoe`). `wbArea` stations it in an area that suits its body, and it's marked on the map after 2 outings. It always fights, but on about one turn in five (`WB.calm`) it can't bring itself to attack. Below 30% health a **Bring it back** button takes it home alive; kill it and you recover its body to bury or harvest.
- **You work things out yourself:** nobody explains the plot over a radio. Cards are written as what you notice and realise, and a 💭 line on the result screen follows each boss's first defeat (`THINK`, `DEEP`, kept in its case file), a death, a capture or a retreat (`MIND`, `thoughts`). The first death always reads "You realise you'll have to be more careful as you flee, leaving your beloved … behind." In the Deep earth, Director Crane's recordings still play over the speakers.
- **Letters, short versions and skipping:** every card has a TL;DR (`tl`). Your own opening letter, the Institute's letters and the scientists' letters arrive in an envelope (`env`) that opens with an animation (`envOpen`), and **Skip, just the short version** jumps past it. A tick box (`GS.tldr`) shows the short version first from then on. Choices still have to be made. The Journal's **Case files** tab starts with *The story so far, in short* (`shortHTML`): every card seen, read or skipped, with a Read button for the full text.
- Cards use your own creatures' names. Choices change the text only (what you did with Vex comes back in the ending), never stats. In the code: `STORY` (`x`, `nm`, `pick`, `nw`), `BOSSLORE`, `THINK`, `CRANE`, `DEEP`, `storyTick`, `stPick`. State: `GS.stc` choices, `GS.stn` names, `GS.rad` boss thoughts already shown, `GS.story2`.

### Field journal (new tab)
- **Grants:** 17 Institute goals with progress bars, such as winning fights, cataloguing mammal orders, collecting 8 classes, crossing kingdoms, breeding generation 2 and clearing worlds. Claim them for cash or lab upgrades. A red badge on Journal shows how many are ready to claim.
- **Lab upgrades:** the gene sequencer, cryo freezer, breeding pen and surgery bay unlock gene fine-tuning, the Inventory tab and camp field surgery, the Breed tab, and implants and cybernetics. New players start with a simpler lab; existing saves keep everything.
- **Species book:** every species grouped by class. Undiscovered ones are silhouettes, and hovering one says where to find it.

### Abominations
- Sometimes a mix comes out as an abomination: 5% in the lab, 15% when bred (the same if a parent is one). Pure species never do.
- **Looks:** an experiment gone wrong, not a mix of its parents: a deformed blob of eyes and teeth. There are five (The Maw, The Cluster, The Weeper, The Stitched, The Crawler), handed out in turn. Its moves and limbs still come from its parents, and boils spread as it falls apart.
- **Strength:** +160% health, +120% attack, +100% defence and +40% speed at birth.
- **Decline:** every real fight adds a random bad trait and takes 7% off its strength. Calm draughts don't work on it. Sparring and PvP don't count.
- **Cost:** containment is $75 after the first fight and rises $15 each time. If you can't pay, it gains a second bad trait and 10 distrust. Meals cost three times as much, and it sells for a quarter of the usual price.
- **The end:** after 8 fights it dies or escapes, 50/50. If it was alone on an expedition, the expedition ends there.
- **Escaped:** it has a 60% chance to appear on each expedition with all its bad traits. Beating it pays a $600 bounty and +5 reputation.
- Tune it all in `ABO`; the bodies are `ABOF` and `drawAbo`. Escaped abominations are kept in `GS.loose`.

### Home parts
- Every native, including both bosses of each biome, has one real part that suits it to its home: an elephant's snorkel trunk on the savanna, a wolf's cave-tracking nose in the caves. The full list is `HOME` in `index.html`.
- While that part works, the biome's penalties don't apply and its event can't hurt or hinder the creature. Natives with no other terrain bonus at home also get a small one (`HOMEB`).
- It belongs to the limb. Splice a native's home part onto any creature and that creature is protected too. Lose the limb and the protection goes; cripple it mid-fight and terrain events hit again.
- Wild hybrids always keep at least one home part.
- Biome icons mark home parts on limb cards, in the part dropdowns and in the inventory. On the Hunt page, hover a native to see its part.

### Crisp outlines, real plants
- **Outlines:** creatures keep their pixel-art bodies, but the black outline is drawn only by the smooth high-resolution layer, and the pixel body is trimmed to the creature's exact silhouette. No jagged dark pixels poke past the line.
- **Plants and fungi:** a creature made only of plants, algae or fungi is drawn as a real plant. The body gene picks the growth form (saguaro column, leafy stalk, basal rosette, kelp blades, mushroom on a stipe, mushroom cluster, cordyceps clubs) and the head gene picks what grows on top (cactus flowers, sunflower, flytrap jaws, pitchers, rose, kelp floats, fly agaric cap, glowing caps, club tips), so a cactus × sunflower is a saguaro crowned with sunflowers. Fungus-only creatures, like plant-only ones, can't move or fight on their own.

### Fixes
- Your chosen target on a foe now stays selected across turns until that limb breaks, instead of jumping back to the body.

### Family trees and inbreeding
- **Family tab:** a pedigree going back to great-grandparents, with sprites, generations, inbreeding levels, fallen ancestors and offspring.
- **Inbreeding:** calculated from shared ancestors (25% for siblings or parent × young, 12.5% for half siblings, about 6% for cousins). It costs hybrid vigour and breeding odds and often brings a defect, but can concentrate a pure-line strength. The Breed tab warns you first.
- **New boons:** Mighty, Steady temper, Iron bones. **New defects:** Sluggish, Feeble bite, Thin skin.

### Looks
- **Horns:** each horned animal has its own shaded, outlined horn: goat scimitars, curled ram horns, a rhino nose horn and a toothed beetle horn. Antlers are outlined too.
- **Eyes:** always drawn in front of everything else.
- The Profile tab is now **Traits**, with a small PvP code line at the bottom.

### Counter-beasts and captures
- **Counter-beasts:** win too easily (70%+ health left) and your creature builds a reputation. Once it dominates, a Consortium scientist studies it and builds a counter-beast: a species that defends against its best stat (armour against a heavy hitter, venom against a tank, keen senses against a speedster, bleeding against a big body), spliced with one that exploits its weakest. It's boosted against your creature's numbers and ambushes it a couple of fights later, with a dossier in the battle log. The creature shows a 🎯 Hunted tag while it's being built. Beating it pays a big bonus.
- **Captures:** losing to a rival scientist's creature or a counter-beast (or occasionally Helix poachers on an expedition) can mean being captured instead of killed. Rescue it from the Hunt tab within 3 fights by sending another creature to fight the guard beast. Miss the deadline and it's rebuilt as a cyborg that can turn up against you later; beat it and it remembers you and comes home.

### Fixes
- Floating battle text (damage, statuses, limb hits) appears over the creature's body and stacks instead of overlapping. Three animations that shared one name were renamed, so the battle text and a background bubble effect animate as intended again.

### Attacks move the body
- Attacks animate the body part they come from: bites lunge and snap the head, horn and tusk moves duck and ram, leg moves kick, tail moves whip, wing moves beat. The part is cut from the creature's own pixel art and swung around its joint, alongside the usual lunge.

### Clearer fight tooltips
- Every tooltip in a fight follows one pattern, "name: what it does", with real numbers: targets, moves (power at this charge, crit, control cost), statuses (bleeding 5% a turn, charm's chance to skip, stun loses a turn), control, focus, swaps and size matchups. No more doubled-up text.

### Inherited traits
- Things a parent went through can show up in its young (35% each): **Roid baby** (parent on Anabolic serum: +10% attack and bulkier, 10 less control), **Overspliced** (many spliced parts: +6% to every stat, limbs break sooner), **Battle-born** (veteran or 10+ wins: +5% attack and defence), **Scar-tough hide** (5+ scars: +8% defence), **Unstable genes** (Mutagen-dosed: an extra mutation) and **Chrome-born** (cybernetics: +10% speed, a little less trusting).

### Gene check before creating
- If you click Create without changing any genes (and have edits left), a quick prompt offers to fine-tune first or create as is. It asks once per combo.

### New and redrawn animals
- **Gorilla:** redrawn as a knuckle-walking silverback, with massive arms and fists, short hind legs, a sloping back with a silver saddle, a crested head, a heavy brow and a dark leathery face.
- **American pit bull terrier:** a stocky, broad-headed dog with a Lockjaw signature bite (+10 attack). Found in the savanna and jungle.
- **American cockroach:** a flat, glossy, banded insect with long antennae and an Unkillable scuttle signature (+8 speed, +14 health). Found in swamps, caves and volcanoes.

### Tutorial, icon guide, simpler story
- **Guided tour:** new players get a short spotlight tour after the opening story card. It covers picking parents, reading the hybrid, creating it, then the Corral, Hunt and the Journal. A second short tour runs on your first fight: health and control, moves and charge, aiming at limbs, letting loose, and status icons. Replay it from Journal › Guide.
- **Guide tab:** every icon, creature tag and screen explained in one place, plus fight basics.
- **Story:** rewritten in plain, short beats with the same plot: Vex's creatures escaped, Helix is behind it, beat the bosses and the Chimera, and finish the species book.

## Guide mode, first-time hints, simpler backgrounds

- **Guide mode**: a `? Guide` toggle in the header (on by default for brand-new players). The next useful thing to click glows, and a bar at the bottom says why: create your first creature, close the story card, feed hungry beasts, open the Journal when it has news, rescue a captured creature, pick a move in battle, continue at camp, and so on.
- **First-time hints**: every feature explains itself once, the first time it appears: each tab (Corral, Inventory, Breed, Hunt, Shop, Journal, PvP, Graveyard, Earn cash, Codex, Saves), gene edits, trail encounters, camp, field surgery, terrain events, hazards, captures and rescues, the family tree and rival creatures. Hints wait for story cards and tours to close and never stack back-to-back.
- **Backgrounds**: battle scenes are now simple low-res pixel art per terrain (flat sky bands, stepped hills, a few chunky props). The dust storm, fog overlays and floating particles are gone; the dust storm still blinds plain-coated creatures as a rule.
- **Birth dish**: the new creature now stands on the dish at full size and the whole scene scales to fit the screen.

## Polish sweep (bugs, graphics, usability)

- Phone: the guide bar now spans the screen above the bottom navigation instead of collapsing into a narrow column, and the page gets extra bottom padding so it never hides buttons.
- Header: the Guide button shrinks to a round **?** on narrower screens so it no longer wraps or covers the title.
- Battle backgrounds: removed the tall jungle trunks and swamp poles that showed through the fighter cards as dark bars.
- The fight log is closed until you press 📜, and opens at the side in readable text.
- Bigger tap targets on phones: help **?** buttons, Journal story entries and checkboxes.
- Hybrid names in the Lab keep "(Parent × Parent)" together instead of breaking across lines.
- Guide mode only touches the page when its suggestion changes, and pauses when the tab is in the background.

## Graveyard records

- A creature that dies in a fight now has that fatal fight counted as a loss on its graveyard record (it used to show the record from before the fight). Older saves are corrected once on load. Abominations that burn out at the end of their lifespan aren't counted as a loss.

## Calmer tips, care shortcuts, snouts, relationships

- **Tips instead of tours**: first-time explanations are small bubbles that point at the thing they explain, follow it while you scroll, and close by themselves or with any click. No dark overlay, nothing to click through, at most one every ~12 seconds. The Lab tour and first-fight tour no longer start on their own (replay them from Journal › Guide); their steps became tips that appear as you reach each thing, including potions and Flee.
- **Guide mode** highlights with an outline only (no layout shift). In fights it points at a Healing tonic when health is low, and at Flee when health is very low with no tonic.
- **Care shortcuts**: an injured creature shows a red bar in the Corral with one **Heal** button (uses a tonic, or buys one and uses it). A missing limb shows **Fit a new tail** (jumps to that slot on the Limbs tab, lit up) and **Regrow**. The Hunt tab and Guide mode offer the same.
- **Snouts**: cat-type muzzles and rabbit-type snouts are now their own shape jutting past the head, with an outline, jaw line and chin. Fangs grow from the mouth line. Sleepy eyelids are crescents instead of head-coloured squares. Species sprites regenerated.
- **Breeding** always shows how the two candidates are related: former partners (with how many young), full/half siblings, parent and young, grandparent, aunt or uncle, cousins, or not related.
- Journal › Guide has a section on potions and fleeing.

## Fight banter, shadows, blood, reputation floor

- **Speech bubbles only in fights**, and only about what just happened: hits, crits, misses, broken limbs, near-death and knockouts, with rude, silly lines. They're small, semi-transparent, and placed in empty space beside the speaker's head (or above it), never over the creature. Plants don't talk. The Lab no longer has a speech bubble.
- **Reputation never goes below 0** (older saves are lifted to 0 on load).
- **Focus** gets a one-time tip once you've had a couple of fights.
- **Shadows** are the creature's own silhouette squashed onto the ground, so long tails, necks and wings cast matching shadows.
- **Blood** pools are flat, irregular puddles, and splats land on the ground near the creature's feet instead of floating around the card.
- **Textures**: removed the regular dotted-line grid from fur and feathers and softened the scale rows. Species sprites regenerated.

## Lazarus protocol (reviving the dead)

- **Lazarus serum**: rare. Bosses drop one 25% of the time, or buy it in the Shop for $2000.
- In the **Graveyard**, a creature whose body you recovered (buried or harvested) shows **⚡ Revive** (press twice). It costs one serum plus $150 per level and works 3 times in 4. If it fails, the body crumbles and can never be revived.
- A revived creature keeps its name, look, parts, cyberware and record, but comes back **one level lower, injured**, and marked **Revenant** (−12% health, +8% attack). A harvested limb is still missing.
- Bodies lost in the field can't be revived, so recovering the body after a defeat now matters.

## Hotfix: page not loading with graves in the save

- The revive code ran after the game had already drawn the Graveyard at startup, so any save with a grave crashed during startup: the tabs never switched on and every page showed in one long scroll with dead menus. The code now loads before startup.
- Startup and page refreshes run each part separately, so one broken panel can't stop the rest. If something ever does trip, a small red banner shows the error message instead of the game silently breaking.
- Before the script finishes loading, only the Lab shows (with a "Loading the lab…" note), never the long scroll of every page.
- Revive is offered on every grave: 75% if you recovered the body, 40% (and double the fee) if it has to be rebuilt from DNA.
- Pop-ups: the creation dish never runs off the screen on short laptop screens, and tooltips always stay on screen.
- Grant Rush (Earn cash) text was nearly invisible in dark mode: its panel shared a class name with the part-grade badges and picked up their dark text. It has its own class now, and answer buttons use the theme's text colour.

## One shadow, curved teeth, steady move cards

- Creatures have a single shadow: the old round shadow was baked into the pixel art under the new outline-shaped one. Species sprites regenerated.
- Metal teeth upgrades and fusion teeth sit along each snout's actual mouth curve (muzzles, long snouts, rodent snouts, reptile and shark jaws, frog mouths) instead of a fixed straight row; beaks get a metal edge.
- In fights your move cards stay on screen while attacks play out (dimmed and not clickable), instead of vanishing every turn.

## Taunts and a tab icon

- **Taunt** (🗯, next to Let loose): once per fight, spend your turn insulting the foe. It's enraged for its next 2 turns: +15% attack, but +15% miss chance and it takes 15% more damage; you get +8 control. Bosses ignore it half the time and plants can't be insulted. Wild creatures sometimes taunt you back, which riles your creature up (it loses some control and gets the same enraged effects). A one-time tip explains it after a few fights.
- **Tab icon**: a bubbling flask with a fanged creature eye (`favicon.svg`, plus `favicon-32.png`, `apple-touch-icon.png` and `icon-512.png`).

## Speech in the stats strip, blended necks

- Fight speech no longer floats over the art: it's a small pill in the empty right side of the card's stats strip (under the health bars). On narrow cards the quote briefly takes the stats strip's place instead.
- Necks blend into bodies: the neck's colour fades from the body colour into the head colour, and its rim shading is softer so there's no seam where it joins. Species sprites regenerated.

## World map and route maps

- **World map**: the Hunt tab's terrain grid is now an illustrated map of the eight biomes. Click a region to pick it; each shows its danger, price and whether you've beaten its boss. 🎲 Random is in the corner.
- **Route maps**: an expedition opens a branching path map for that biome: four steps of 2–3 stops, then the boss. Only stops connected to where you are can be picked, so every choice shapes the run:
  - ⚔️ **Fight** – a wild hybrid. ☢️ **Mutant** – a stronger wild hybrid with two mutations (one is an extra attack), pays 75% more. 🥼 **Rival** – a rival scientist's creation with a cybernetic limb and an implant; pays 2.5×, but may capture your creature if you lose.
  - **Trail icons** – every line between stops that leads to a fight, mutant, rival or the boss shows the icon of a trail event (💧 pond, 📦 crate, 🪤 snare…). Taking that line plays the event first, then the fight. A third of the icons are ❓: the event is random and only revealed once you take the line. Lines out of the start, and lines to camps, caches, events and secrets, have none. Fog hides icons beyond the next step.
  - ❓ **Event** – a trail encounter instead of a fight. 🔥 **Camp** – rest well (heal 50%, +30 control) or patch every limb.
  - 💰 **Cache** – cash, two potions, or a DNA sample.
  - ✦ **Secret** – each biome hides one, off the main path, revealed when you're next to it. Some need an ability in your team: the reef's Sunken submarine needs a swimmer, the cliffs' Thunderbird nest a flier, the swamp's Witch's hut fungus blood, the volcano's Obsidian forge a giant, the jungle's Lost temple a predator. The savanna, tundra and caves secrets are open to anyone. Rewards include Lazarus serums, cybernetic kits, extinct DNA, potions and cash.
  - 👑 **Boss** – the last stop.
- After each fight you camp as before, then return to the map. You can head home from the map at any point after the first fight.
- Guide mode points at the map while it's open; on phones the map scrolls sideways so stops stay easy to tap.

## Route maps: Stalker, fog, no fight-dodging, new look

- **Can't dodge every fight**: steps 1 and 3 of every route are always fights, mutants or rivals, so every run has at least two fights before the boss.
- **The Stalker** trails you across the map (it starts 3 steps behind). Camps let it close 2 steps; events, caches and secrets 1; fights hold it; taking on a mutant or rival pushes it back. If it catches you, you have to fight it. When it's 2 or fewer steps behind you can **turn and fight it** on purpose. It's a hunter 3 levels above the natives, pays 2.2×, and drops a bonus sample. Beat it and it's gone for the rest of the run.
- **Fog**: you only see one step ahead (the boss is always visible). A flier in your team scouts the whole route.
- **New look**: the biome's pixel scenery behind the map, dirt trails, colour-coded stop badges with labels, a start flag, a YOU marker, and the Stalker's position.

## Base

- Once you've beaten a terrain's boss (in any set), its panel on the Hunt tab lets you set up a base there for $150, $250 or $400 by danger. You have one base; setting up another moves it. The map marks it with ⛺.
- While you have a base, animals made or bred have a one in three chance to be born adapted to its terrain.
- There is one adaptation per terrain, such as Reef lungs or Ember hide. It works like a home part that can't be broken: no terrain penalties, no event damage, and the home bonus if the animal has no other bonus there. Animals already at home there don't roll.
- Tune it in `BASE`. The mutations are the `at_` entries in `BMUT`; they never appear as ordinary birth mutations.

## Where panel restyle

- The biome card opens with a banner of that biome's pixel scenery (name, danger and price on top), then tidy rows for the terrain event, home advantage and base, and a **Natives** collection grid with a progress bar: collected species show their sprite and name, unknown ones a dark silhouette and "?", and the boss tile is highlighted.

## Elevation world map

- The Hunt tab's map is a physical relief map: snowy ranges, crags, a volcano, a wetland at sea level, low rocky ground for the caves, a raised dry savanna, dark green jungle and an underwater coral reef. Neighbouring biomes fade into each other.
- It is one picture, `art/world-map.jpg`. `python tools/generate_map.py` makes it (needs `numpy scipy numba pillow`): it pushes land up, lets rivers carve it, colours it by height and biome, and writes each biome's outline into `WREG`.
- The game lays an overlay on top: a soft tint and edge per region, names, danger and price, 👑 where you've beaten the boss, ⛺ at your base, and a gold outline on the region you've picked.

### Clearer stat icons
Attack is now a sword, Speed a fast-forward arrow, Dodge a sidestep (ghost and solid ball with a curved arrow) and Defence an outlined shield. Attack up/down show the sword with a green or red arrow. All have dark outlines so they stand out in light and dark mode.

### Seamless necks
Necks now melt into the body: the body's shading and pattern are blended over the base of the neck, so there's no crease or colour edge at the shoulder. The species sprites were regenerated.

### Single fight removed
The Hunt tab no longer has a Single fight button: hunting is done through expeditions.

### Stalker removed
The Stalker no longer hunts you on route maps. Steps 1 and 3 are still always fights, so you can't dodge every battle.

### Guide mode Next button
The guide bar's Next button now works: it opens the tab you need, or scrolls to the thing to press and flashes it.

### More thoughtful events
- **Real odds instead of coin flips:** risky choices show their chance of working, set by your best beast's relevant stat (toughness, strength, hide, speed or agility) against the local wildlife.
- **Every event has a real trade-off:** a safe choice, a gamble, and often a sure-fire choice that only appears if someone on the team has the right trait (flier, swimmer, horns, predator…).
- **Choices carry forward:** scouting from a lookout reveals the whole route, freeing a snared animal or stalking fresh tracks weakens your next foe, and paying Dr. Vex for the boss's weak spot starts the boss fight with it hurt.
- **A biome event for every biome**, built on real animal behaviour: vultures over the savanna, thin ice in the tundra, leeches in the swamp, cave drafts, a poison dart frog, a reef cleaning station, a CO₂ hollow by the volcano and a mountain goat on a ledge. Afterwards a short Field note explains the real science.

### Fixes: enemy health, fewer events, family tree, best swap
- Enemies no longer sometimes start fights at 65% health (the old "wounded beast" encounter is gone).
- Events between fights are much rarer: most trails go straight from fight to fight, and the ones you meet belong to that biome.
- The family tree is rebuilt: proper connecting lines, each ancestor's power and stats, a bloodline summary (how this creature compares to its parents and the strongest in the line), and a stacked layout on phones.
- When swapping a part, any spare that beats your current part in every stat it changes is marked ⭐ Best swap (hover the badge for why).

### Boss fights on phones, potions in events
- In boss fights and pack fights on a phone, each creature's attack, defence and speed now sit on one tidy line, and nothing is cut off at the bottom of the card.
- Events have a Potions panel: heal up before a risky choice, or drink a Rage brew (strength tests) or Ironhide elixir (hide tests) to improve your odds. The brew still lasts into the next fight.

### Lab shop on the creature, G labels, lab-made founders
- Next to your creature there's a small Lab shop: one click buys and gives a dose of Anabolic serum or Mutagen (or uses one you already have), showing doses taken out of 3.
- Generations are labelled G1, G2, G3… everywhere (no more F). In the family tree, creatures made from scratch are marked 🧪 Lab-made.
- Black market part tags now use a drawn sunglasses icon that shows on every device.

### Fixes: missing stats in boss fights, long Corral list
- In fights with several foes, a creature's attack/defence/speed line no longer goes blank after it says something.
- With lots of creatures, each card in the Corral list keeps its full size instead of being squashed and overlapping the next one.

### Events you play, not click through
- Each event opens with a little scene: your creature facing whatever you've run into, in front of the biome's scenery.
- Risky choices are now a timing challenge: a marker sweeps across a bar and you tap **Now!** (or press Space) to stop it in the green zone. Better stats make the zone bigger; landing on the gold bullseye pays a bonus (+50% cash, extra healing).
- Your creature reacts: it hops and sparkles when it pulls it off, and shakes with a red flash when it doesn't.

### Better-looking implants
Surgery implants now look like real body parts instead of blocks: curved armour scutes along the back, swept porcupine quills, a ridged bone crest, a ring of curved horns, a bright frilled-lizard frill, glossy venom glands, glowing photophores and a lidded golden third eye.

### Scribbled scraps
- Someone tried this before you, and their notes are scattered around. You find ripped, clawed and bloodstained scraps after fights (more often when you lose), in caches and in secret places. The first one is guaranteed after your first fight on an expedition.
- They hint at pairings and who should give what ("hare legs on a deer body"), good parts and bodies, animals worth hunting and where one was seen, general advice and, after your first boss, odd couples that fuse. They favour animals you have DNA for.
- **Ripped halves:** the best notes (winning pairs, odd couples and fusion recipes) come in two halves. One half names one animal. The other stays in the same area: 60% of the scraps found there will be it, and recipes turn up three times as easily (`HALF`, `addHalf`, `joinHalf`, `halfHTML`). The Hunt tab marks areas where you're missing a half. A recipe is only learnt once both halves are taped together.
- The newest are pinned up in the Lab, and all of them are in Journal → Scraps. In the code: `findScrap`, `scrapPick`, `scrapHTML`, `SCR_CH`.

### Fusion pairings and odd couples
- Each fusion now comes from two or three named animals a side (`FZBY`), instead of any animal with the right shape. Fusion parts you already own keep working.
- Ten new fusions come from exactly one obscure pair each, such as jellyfish and anemone or starfish and octopus. Those animals are poor fighters, but the pair fuses 2 to 3 times as often as others (`ch` in `FUSE`), and two poor parts can become an S-grade one. Each of the ten has its own art (`odd(` and `keepC` in `draw()`).
- Weak animals stay weak, but every ordinary animal has at least one B-grade part (`LIFT`).

### Synergy potion
Sold in the shop with the description "???". Scraps explain it a piece at a time, and the last piece only turns up after your first boss. Add it in the Lab or the Breed tab: it doubles the fusion chance, up to 80%. It isn't used up if the parents have nothing that can fuse. See `SYNP`.

### Fusions are discovered, not handed out
- The Journal's Fusions list now starts mostly locked. You learn recipes from research notes, which are rare and never turn up until you have beaten your first expedition boss. After that they sometimes appear in route caches, map secrets and boss lairs, or come from the lost field biologist when you answer his question (chances in `NOTE_CH`). A fusion that forms by luck in the lab is added too.
- Abominations now look like abominations in the family tree (with a ☣ tag) instead of normal hybrids.

### Spare ears
Ears are a real part, but you could only ever find signature ones. Now any foe with ears can drop them after a fight (about 1 win in 10, more often from bosses), and you can splice them on from the creature's Ears card.

### Potions before every fight, and fixes
- When you pick a fight on the route and you're carrying potions, a "Before the fight" panel lets you heal up or drink a Rage brew or Ironhide elixir first.
- Picking a spare part in one slot no longer clears the part you'd picked in another slot.
- The gorilla stands upright: a barrel chest, a silver back, and long jointed arms ending in fists, with a flat face and small deep-set eyes. On a hybrid with another body, the same arms walk on their knuckles.
- Status icons in fights (bleeding, poison, attack up…) no longer overlap their numbers.
- The "ears" slot is named for what it is: antennae, gills, a hood, a lure or ear tufts.

### Black market parts look the part
Black market parts now have proper art instead of blocky triangles and boxes: Voltaic sabres crackle with electricity, Phantom paws leave ghostly afterimages, Ember wings burn with flame tongues and sparks, Obsidian horns are black glass with glowing cracks, the Puppeteer sting glows violet and trails puppet strings, and Reaper pincers are dark purple and drip venom. Other fusion parts got smoother, shaded overlays too, and the neck frill implant is smaller.

### Missing natives are easier to find
In every biome, the animals and plants you haven't collected yet now turn up about three times as often as the ones you already have, in wild fights, sample jars and forage finds.

### Three different worlds
Each world set is now its own world with its own map, biomes and animals:
- **Set I, Present day:** the original eight biomes.
- **Set II, Primordial:** an ice-age steppe, pterosaur peaks, Permian ash fields, a Carboniferous coal swamp, tar pits, a Jurassic fern forest, Cretaceous dino plains and an inland sea. New animals include the dire wolf, Irish elk, glyptodon, cave lion, Pteranodon, Argentavis, Archaeopteryx, Dimetrodon, Gorgonops, Eryops, Diplocaulus, Megatherium, Stegosaurus, Velociraptor, Brachiosaurus, Allosaurus, Triceratops, Ankylosaurus, Mosasaurus, ammonites, trilobites and plesiosaurs.
- **Set III, Deep earth:** ice caverns, a crystal chasm, a magma sea, brine pools, a hollow earth, a glow grotto, hydrothermal vents and an abyssal trench, home to real deep-earth and deep-sea animals: blind cave fish, olm, glacier ice worm, ghost bat, jewel beetle, giant huntsman spider, Pompeii worm, scaly-foot snail, fire salamander, yeti crab, hagfish, giant isopod, naked mole-rat, whip spider, Titanoboa, firefly, vampire squid, giant tube worm, dumbo octopus, frilled shark, goblin shark, barreleye, gulper eel and colossal squid.
Every biome has its own scenery, boss, secret and home parts, and each set has its own map picture.

### Legendary looks legendary
The Legendary rarity tag is now an animated rainbow with a glow, a sparkle and a sweeping shine. Also: the Hunt map now switches when you pick a different world set.

### Easier first steps
New games now start simple and open up as you play. At first there's only the Lab: pick two parents and press Create. Corral and Hunt appear after your first creature, and Shop and Journal after your first fight. Each new tab is announced and marked NEW. The first fight is just your moves. Potions, control and Let loose, limb aim, then taunt, focus and terrain events arrive over the next few fights. Your first two creatures can't be born defective or as abominations. Existing saves keep everything, and Saves has a "Show every feature now" switch.

### Your first base: the Old farm
While the farm is your base, the map shows it as a pale yellow-green patch in the Savanna. You can't go back there. Reputation stays hidden, and doesn't change, until you beat your first boss. The tutorial's Shop step has you buy one Healing tonic and one Field splint.

The first trip only has animals graded C or lower in the balance guide, and gives no better DNA.

A new game's first trip is to the Savanna, as part of the tutorial, and it ends at the Old farm. You take one creature. The animals are your level, already hurt, and never much stronger than what you made, and the last stop is Duke, an old hybrid who guards the barn. He isn't a real boss and doesn't count as one. Win and the farm becomes your first base, and the creature that won it gets used to the savanna: no terrain penalties or event damage there. If you flee or lose, the farm stays on the map as a free trip until you win it. Automated players who made one creature from the starter animals cleared the first trip about 97-100% of the time, and about three times in four with the weakest animals in the game.

After your first real expedition you can build a **workbench** at the farm, in the Corral. Parties of three open up when you first come face to face with an area's boss, and slipping away that once costs nothing.

- **No base:** no limb upgrades.
- **The farm:** animals made there have a one in three chance to be born adapted to the savanna. Animals you already had, including the one that won it, don't adapt. With a workbench it also fits Mk I upgrades, which are now described as jerry-rigged. They work just as well as before.
- **A proper base** (beat an area's boss, then set up there): Mk II upgrades. Combining spare parts follows the same rule.
- Existing saves already have the farm. Upgrades you've already fitted, and Mk II parts you find, always work.

### Control and bloodlines
Each generation after the first lowers a creature's highest possible control by 3 (15 at most). Inbreeding lowers it much more: 20 for a child of siblings, 40 at worst. Distrust still comes on top, and it never goes below 20. Tap "Max control" on a creature to see why, and the Breed tab shows the cost before you pay.

### Cloning
Beat three bosses and the cloning vat opens. Press Clone on a creature in the Corral: it costs 1.5 times what the lab charges to make that animal. Only an untouched creature can be cloned, so do it before any limb upgrades, implants, robotics, fitted parts, grafted plants or lab doses. Levels and gear don't get in the way.

The clone is identical in body, parts, fusions, mutations, generation and inbreeding, and starts at level 1. For breeding, a clone and its original are the same animal: they share relatives, offspring and the rising breeding fee, and pairing them is the closest inbreeding there is. Parts cut from a clone don't keep, and abominations can't be cloned.

## Art passes
A recurring pass improves the weakest-looking art. `tools/art_contact.py` renders contact sheets (every species, seeded random hybrids, every implant, robotic and black-market part, fusions and abominations) so changes can be judged by eye, and `tools/art_log.md` records each pass and what is still weak. The first pass (2026-12-24) joined the robotic tail's segments with a steel spine, gave the Voltaic sabres long blades with an arc between them, made the Obsidian horns thicker with glowing cracks, and kept the Reaper pincers' purple from turning muddy. The 2026-12-25 10:00 pass gave the mosasaurus and plesiosaurus legs swept-back paddles instead of lizard feet, turned the bone crest implant into a serrated ridge of bone on the skull (it looked like a rabbit ear), and made the third eye implant larger. The 12:00 pass made the firefly look like a firefly rather than a spider-legged Hercules beetle: a long, low body on short legs, an orange neck shield, a glowing yellow lantern at the tail, and its horn drawn as a small shield cap; the sea reptiles' paddles also widen in the middle. The 14:00 pass gave the ankylosaurus a row of bone spikes along each side of its shell, a bigger pale tail club, a longer, broader head with small horns at the back of the skull, and no mammal ears; the firefly's antennae are thin and dark, and the dark spot on its neck shield shows. The 16:00 pass gave the brachiosaurus a long sauropod neck and a small head (it looked like a horse-sized dog), drawing only: a brachiosaurus body draws its neck 1.6 times as long (never past 96) and a brachiosaurus head at 62% size. The firefly stands lower on shorter, thinner legs. `tools/art_contact.py --pairs a:b` now renders hybrids that keep one animal's body. The 18:00 pass on 2026-12-25 rebuilt the limb upgrades inside the 3D body kit: Titanium tendons are steel sleeves on each lower leg, the Barbed tail has steel collars with hooked barbs along the tail itself, and Kevlar membranes add a riveted spar along each wing arm (steel for Mk I, cyan for Mk II); the contact sheets gained an upgrades sheet with every limb upgrade and plant graft. The 20:00 pass built the last two limb upgrades into the kit too: Adamantium teeth are steel fangs along the mouth's own line with a steel plate on the lower jaw (two long sabre fangs on short cat mouths, and a steel sheath with a band on beaks), and Diamond-tipped plating puts a faceted steel cap on every point the part grows, so horns, tusks, quills, claws and stegosaurus plates all get steel tips. The 22:00 pass replaced the last flat upgrade stickers: the Steel-plated trunk is overlapping steel plates on the trunk's own segments with a steel cap on the tip, the Hypodermic proboscis is a steel barrel and long needle under an insect's face, and Diamond-tipped plating on a dorsal fin is a steel sheath over its top, on a shell a steel rim (and steel bands on spiral shells), and on a mane steel tips on the front tufts. The 2026-12-25 midnight pass drew gear for the first time (it never showed before): the Spiked collar is a leather band round the neck with steel spikes and a brass buckle, the Bone charm a bone pendant on a cord at the throat, the Leech harness two girth straps with a canister of blood on the back, the Camo cloak a mottled green cloth draped over the back, the War banner a red flag on a pole strapped to the back, and the Shock muzzle a steel cage over the snout with a cyan electrode. Each is built in the body kit and finds the surface of the neck, chest or snout it wraps, so it fits any body.

The 2026-12-26 02:00 pass moved two robotic parts into the body kit. The Plasma maw used to swap the animal's head for a steel box; now the animal keeps its own head, with steel plates above and below its real mouth line, a lit cyan seam between them, steel fangs, a red targeting scope beside the eye and a cable down the neck (on beaks, a steel sheath with a lit stripe). The Shoulder railgun no longer floats above the back: it stands on the shoulders on a pivot, held by a steel strap round the chest, with twin rails, a lit core and coil bands. The Shock muzzle now fits beaks too, as steel rings and bars round the beak.

The 2026-12-26 04:00 pass moved the last two robotic limbs into the body kit. Piston legs used to replace the animal's legs with two flat grey stilts (a tarantula lost six legs); now every one of the animal's own legs is sheathed in blue steel, with a ball joint and cyan lamp at each knee, a hydraulic ram down the long bones, a dark band, and a steel shoe with a lit strip on the ground. Jet wings used to be four flat blue vanes; now they are a steel wing built like a feathered one: a jointed strut, overlapping steel plates with cyan tips, and an engine pod under the arm, with the near wing lying over the flank.


The 06:00 pass built two surgery implants into the body kit. Armour plates used to be five grey pebbles floating above the back; now the animal's own back is pushed out into five overlapping steel scutes with dark seams and bolts, so they follow a lion's shoulders or a crocodile's long low back. Venom glands used to be a green ball stuck in the mouth; now a veined, pale green sac swells on the cheek (over the mane if there is one), with a dark duct running to the corner of the mouth, plus a throat sac under the jaw.

The 08:00 pass built two more implants into the body kit. Back quills used to be a flat fan pasted over the back (tiny on a crocodile); now eleven banded cream quills grow out of the back's own skin, fanned left and right of the spine and raked back, longest over the middle, sized to the animal. The Horn crown used to float above the head as flat spikes; now five ridged bone horns are rooted in a ring round the skull, curving up, out and back, and stand clear of a mane.
