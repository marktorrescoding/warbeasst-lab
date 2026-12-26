# dogwolfshittyboy: plan

Base branch: `claude/cyber-limbs`. A competing version of Mark's game; it does not need to merge back. Free tools only.
Easy to learn, hard to master, 1-on-1, pixel art with charm, real music. **LESS TEXT EVERYWHERE.**
**The aim** (Nick): "this game should be challenging and fun. easy to learn but hard to beat - but possible to beat if you play well. it should also be possible to win with a farm animal, but not very likely." "A strong player should be able to win more often than not once they've unlocked mutations and they know what they're doing."
**Every stat counts** (Nick): "remember, like pokemon, every stat counts." "accuracy and dodging are very important... a dodge or a miss are game changing events." No base accuracy is 100%. Speed only decides who goes first.
**PvP comes later** (Nick), for animals that have beaten the game. New rules should work without an enemy that shows its next move.
Marked (P) = proposed by Claude, not yet confirmed by Nick. (M) = decided by the game manager on Nick's instruction ("you will decide", 22 December 2026). Everything else is Nick's decision. This file describes the game as of commit ae4b2a1; what is not in it yet says so on the spot or is under "Coming next".

## The flow (Nick)
"starter -> stronger animal (probably extinct) -> crossed animal -> win." Stronger crosses mean a better chance of winning, never above 95%; the targets are under "Building an animal".

## The run
1. Take one animal and go as far as you can. Goal: beat all six areas twice with it.
2. **Round 1:** normal animals, extinct boss. **Round 2:** the same areas, but every animal is a mutated hybrid (Nick), and the boss is mutated too. (P) The area's six animals are shuffled into three pairs, so its three fights show all six, each a cross of two, with at least one part from each. **The boss is random** (Nick): good, not slow, never overpowered, and new each run. (M) The body of the area's extinct animal crossed with an animal of the same area, 16 to 20 points, speed at least 1.5 unless the extinct animal is slower still, never a special cross. The six areas' animals and bosses carry 1, 1, 2, 2, 3, 3 mutations, and the last boss 4 (Nick). (P) A special pair keeps its name, coat and ability; 18 of the 24 special crosses can turn up as enemies (Nick), and meeting one earns no achievement. Names and coats follow the rules for your own hybrids. If this makes round two harder, give them fewer mutations. **Every round-two boss keeps the extinct animal's signature move** (Nick). The very last boss is the special cross of its kind, with its own ability and that move: mammoth fortress, Irish elk evergreen, sabertooth ghost saber, giant ape minotaur, hell pig bone eater, giant sloth reaper.
3. Start in any area. Beating one raises the level of the others, and yours: area level = areas beaten + 1, up to 6. **The last boss's area** (Nick) is drawn when the areas mutate. It stays grey on the map, named after its boss ("Reaper's Tundra"), until the other five are beaten.
4. Each area: 3 random fights from its six animals, then the boss.
5. When the animal dies, all areas reset. Your next animal is any one you beat, extinct ones included, or a cross of two once Unholy Union is open.
   Only base forms unlock an animal; mutants do not.
   Choose from animals beaten in that run's normal areas, plus the six starters. **Beaten animals are always offered as single animals after a death, whether or not Unholy Union is open** (Nick), and an update to the game's rules never loses them. (P) Winning the game offers them too. Mutated areas unlock nothing.
   **Crossing two animals is called Unholy Union, and it is locked at first.** You play single animals until you beat all 6 normal bosses on one life, which is when the areas mutate; then it stays open for good (Nick, 25 Dec). Mutations are available from the start. When it still took a mutant boss, a careful bot managed it in about one life in three, but almost never with the dog and never with the cat; not measured again since.
6. Go back to where it died and find the body. Its killer is waiting there; beat it to get the body. **One body per run.**
   The body gives DNA ((P) 3, the same as a feast), on top of the usual choice after a win, and a mutation your old animal had, if it had one. No move levels. (P) If it had several, you pick one.

## Building an animal
- **Head, body, legs and tail each come from either parent, at least one from each** (Nick).
  **One ability, from either parent; one that is a move needs that parent's body part** (Nick): giant claws need the giant sloth's legs. Enemies too. An ordinary pair has 7 to 28 builds. A special cross has its own ability and numbers, whichever parts it gets.
- **Stats come with the parts** (Nick), in whole numbers: head = attack and senses (accuracy and critical hits), body = health and defense,
  legs = speed, tail = dodge. Breaking a part lowers its stats, except the body, which cannot break.
- **Size:** average of body and legs, body weighted more. Head and tail scale to match. Looks only: size costs no stats.
- **A hybrid is one overall colour,** with slight shifts in tone for the parts of each parent, and no hard change at the neck. (P) The body sets the colour, mixed 30% with the other parent; borrowed parts go most of the way to it. Stripes and spots stay, but fade at the neck. Special hybrids keep their own colours.
- **Weak animals have strong abilities, strong animals plain ones.** Extinct animals have the best stats and simple abilities.
  A weak animal can be an easy fight, as long as it is worth splicing. The hare is both. No animal is obviously bad.
- **Special crosses:** 24 exact pairs, so every animal has a partner (`game/src/rules/secrets.ts`). The lab shows "???" until one is made. **Each has fixed stats and one ability of its own, in place of its parents'** (Nick), and each should be clearly good. All 24, with stats and texts: `ANIMALS.md` and the creature book.
- **Achievements:** 45: one for each special mutation, one for each of the 18 unique mutations, and three silly ones (befriending a capybara, breaking an elephant's jaw, an opossum that got away). Listed in `ANIMALS.md`, shown from the lab.
- **Unique mutations:** for each mutation, one animal wears it in its own over-the-top way. Looks only. All 18 are drawn; listed in `ANIMALS.md`. The boar keeps its chainsaws and is called **Tusksaw Massacre**. (P) Its achievement: "this little piggy went brrr".
- **Stat points** (Nick): extinct 19, wild animals about 18, starters 16. (M) Three starters got better abilities, because they almost never won: the dog starts every fight with full focus, and each focus adds 3 charge and heals it 2%, the cat has **nine lives**, the horse hits 20% harder when it goes first. Points and abilities must suit the animal, so some wild animals are simply weaker than others. **A cross with more points than allowed (`cap` in `balance.ts`) is still made** (Nick): ordinary crosses are held to 19 (Nick; only a risky build in the coming lab can reach 20, great ones give 18 to 20). Points come off its highest stat, one at a time; on a tie, off the one that comes first on the card. The lab shows the loss, never the allowed number. Special crosses have fixed stats, 20 to 22 in all, and should be strong. A mutation that raises a stat gives +2, apart from odd ones like the third eye; those that slow you cost 0.5 speed. Not every extinct animal needs a 6; health 6 belongs to the mammoth and its cross Fortress. The hexagon ends at 5, and a 6 pokes out of it. Born with a 6: sabertooth attack, mammoth health; Fortress health and defense, Bone Eater attack, Stink Bomb and Unbreakable defense, Blur speed and dodge, Phantom Stripes dodge, Dead Eye senses.
- **Cat, nine lives** (Nick): only for a whole cat, never passed on to a cross, and for the whole run. When it would die, it loses a life and goes home with full health and every part healed, **but all its DNA is gone** (Nick); that area starts over. Lost lives never come back, and the ninth death is the real one. It has no Last Stand at all: not at the start, not with a new life, not from a boss. A cross with a cat has the normal Last Stand and always gets the other animal's ability. Nine small cat faces on its plate show the lives, where other animals have the heart.
- **Opossum, play dead** (Nick: "you get to flee after dying"): a blow that would kill it, after any Last Stand, sends it home instead. Home with a quarter of its health; that area starts over; against bosses too (accepted by Nick). (M) Once, and once more when the areas mutate; before, it came back after every area beaten, and the strongest crosses in the game all used it. An enemy opossum has no Last Stand; you win, but there is nothing to feast on: Feast looks as usual, and only once pressed turns grey with "It got away" (Nick). The first time earns the achievement "tricked ya!", with the line "it was only resting" (Nick). Undying stays two last stands.
- **Target win rates** (Nick), whole games won by a strong player: farm animals above 1%, wild ones 10 to 20%, extinct ones 20 to 30%, good crosses about 50%, special crosses about 60% and a few above 70%. Never above 95%. Not reached yet: at commit 9182a6e wild and extinct animals and crosses all won far more.
- **Big animals look big.** Small ones keep their size; giants are drawn up to about 45% larger (sizes in `prototype5`). Not realistic, just obvious. **When two giants meet, the camera pulls back.** Hogzilla grows each time it feasts and stays on the left, until mostly legs are left on screen.
- Full animal list: `ANIMALS.md`.

## DNA and mutations
- **Feast** (replaces Scavenge): eat the animal you just beat for DNA. DNA resets to 0 every run.
- **Heal at home** (Nick): gives 50% of full health, and 50% back to every part that is hurt but not broken. The first costs 1 DNA, and each one costs 1 more than the last; after a boss it is back to 1. **Mend** is only for a broken part: 2 DNA, one part at a time.
- Between areas, spend DNA to heal or to mutate. No free healing between areas: you must choose.
- **A boss gives 3 DNA,** on top of the normal choice after the fight. That is exactly what it costs to heal from almost nothing to full health right after it: 1 DNA for the first half and 2 for the second. Plant-eaters can feast too.
- **Buying a mutation:** pick one of three. Buying brings a new batch of three, and each one costs more than the last.
  Head, body, legs, tail, senses and reflexes can each mutate once, so six at most. Mutations show on the sprite. A normal run ends with two to four; all six takes feasting after most fights.
- **Enemies keep pace with you:** one attack at the area's level, the rest about half as high. In round two they carry 1, 2, 2, 3, 3, 4 mutations by area, and bosses one more.
- Eighteen mutations, three each, all approved by Nick in idea; listed in `ANIMALS.md`. None may be overpowered. (M) The weak ones were lifted and Stinger was held back: saw teeth, dread throat and lantern skin (once called flash organs) take hold sooner; loose skin, hair trigger, ragdoll and lantern skin add a little dodge; plates and whip tail cost a little speed; third eye adds critical hits, bloodhound's bleeding prey cannot dodge. Reworked since: spines hurt whoever hits its body (spray and mighty roar don't touch it), a fully charged body attack with Stinger poisons, spring tendons give more speed and a little dodge, echolocation gives more senses and can't be blinded or dazzled, adrenal glands fly into a rage at half health, once a fight (Nick).
- **Difficulty:** the target win rates under "Building an animal" are the newest word.

## The fight
- **Hit or miss** (Nick wants misses to matter; the numbers are (M)). When senses equal dodge, a bite or special hits 80% of the time, a leg attack 85%, a body attack 90%. Each point of senses above the enemy's dodge adds 10%, each point below takes 10% off. It is never below 30% or above 100% (Nick), then halved if blind. Calls always land. A blow that **"ignores dodge"** always hits. A full charge adds 20 points (Nick).
- **Critical hits** (M): double damage. 2% for everyone and 2% more for each point of senses, plus whatever senses have left over above 100%, plus 6% for a third eye, and never above 35%. None while blind, and none through a full block.
- (M) One stat point counts for slightly less than before, now that senses and dodge decide more.
- Both sides act every turn. The enemy's stance shows its move. You choose. **Speed decides who goes first.**
  Guard always goes first, or slow animals could never use it.
- **Guard charges like a move:** it starts each fight at 3, gains 1 each turn it is not used (up to 6), and goes back to 1 when used. Focus cannot be used on it (Nick, 25 Dec: "it's too confusing"). It stops any attack charged no higher than itself. A higher one breaks through at **half damage**, and its effects land. Only a full block gives back focus and charge. Calls (howl, growl, glare, roar) pass through. This replaces the tired guard. A venom bite that is blocked does not poison.
  Fortress: guarding uses up only 2 of its charge. Reaper and the giant sloth: full charge goes through guards. Zen: heals only on a full block. Headbanger: its first full block loads the stun. Roll up blocks like a guard of its own charge, but earns nothing for it. Wombat slams still ignore guard. The capybara is unaffected.
- Break a part before it is used and that one attack is cancelled, so going first matters. It does not stun (Nick: "chopping off a body part shouldn't stun").
- **Six moves at most, Guard included:** bite, leg attack, body attack, status, special (some animals), Guard.
- **Charge 1-6** for both sides: unused moves build, used ones reset. More charge = more damage. **Each fight, bite, leg attack and body attack start at 2, 3 and 4, dealt at random** (Nick), so one of them breaks through a guard on the first turn. Every other move starts at 3.
- **Focus:** +2 charge to one move, never to a guard (Nick, 25 Dec), 3 per **area**, boss included, filled when you enter it (Nick). The dog refills every fight, (M) and its focus adds 3. Fully blocking a real hit gives one back, up to 3, **and charges every move by 1**: without it, reading stances did not pay. **Control is gone.**
- **Aiming** at head, legs or tail always does less damage to health than hitting the body. The aim stays on the last attack's target, and goes back to the body when that part breaks.
  Head: weakens bite and status. Legs: weakens the leg attack and speed. Tail: removes dodge and lowers speed.
- **Claws pierce** (Nick): they ignore 40% of the enemy's defense (M). Aimed at a head, leg or tail they do 60% of their damage to health, like anything else. No bonus on hurt parts, no bleeding (Nick).
- **Luck in the damage** (Nick): a blow that lands does 85% to 100% of the most it can (M).
- **Bosses can feint**, but there is always a tell: a glint **in the eye**, not on the head.
- **Signature moves** (Nick): each extinct animal has one, with something extra only at full charge. It starts the same and shows the same tell at any charge, so the start never gives the charge away; what is extra comes afterwards. Irish elk's great antlers blind, sabertooth's saber stab bleeds, the giant ape's grab ignores dodge, the hell pig's bone crusher breaks parts twice as fast, the mammoth's tusk charge also hurts the legs, the giant sloth's giant claws go through guards. A boss may use its move at any charge, bluff with it and feint into it.
- **Bosses hit at 85% strength in round one, 90% in round two, the very last one at 100%** (`fierce` in `balance.ts`).
- **Injuries show** and make that part's stance easier to read. Scars come later than 1.0.
- **Last Stand:** only your animal (once; a pure cat has none) and bosses. **Used up, it can be bought back once in a run, at home, for 10 DNA** (Nick), but only after the areas have mutated. Undying gets both back.
- **Fleeing** (Nick) costs a parting hit: the enemy's best attack that is ready. That goes for every animal; the horse no longer flees free. You keep the animal, and the area is reset (see Leaving an area). If the hit uses up Last Stand, it is gone until you buy it back.

**Status effects come mostly from mutations.** Few animals cause one by nature; who does, and from which charge, is in `ANIMALS.md`. Poison comes only from mutations. The status move changes stats instead: howl raises your attack, growl lowers
theirs, glare lowers dodge, roar lowers defense. Full charge means the move hits more often, for you and the enemy alike.

**Enemy aim:** ordinary animals mostly hit the body. **Bosses and mutants have a basic strategy:** legs if you are faster,
tail if you dodge well, head if a big attack is charged, body when you are weak. You can see where they look.

**How well enemies play** (Nick), from 1 to 6: ordinary animals 2, mutated animals 3, bosses 4, mutated bosses 5, the final boss 6. (decided, not in the game yet)

**Status effects (six):** bleed (3% of health at the end of each turn, for 3 turns) and poison (1.5% every turn, never wears off), both Nick, the percentages from balance; (P) poison does not stack and ends with the fight. Stun (loses a turn; (M) keeps the charge of the move it was about to use), blind (misses, cannot aim), fear (drains charge, for 3 turns (Nick)), rage (hits harder, cannot guard).

**After a fight, pick one:** Lick wounds (35% health, and 35% to every hurt part, not a broken one (Nick)), Feast (DNA), Stalk (start the next fight charged) or Retreat (Nick). Lick wounds and Feast each play a short animation that any press skips; injuries still show while it feasts (Nick).
**Retreat** goes home with health and DNA as they are: no parting hit, and nothing gained from the choice. **Leaving an area, for any reason, resets it** (Nick): the boss stays the same, the other animals are drawn anew at full health, and your focus is refilled. An enemy you fled from stays in its place. Fleeing in the middle of a fight still costs a parting hit.
Money, shop and items are gone. DNA is the only currency.

## Levels
- **Animal 1-6:** +1 per area. Looks tougher each time: bigger, thicker, scarred, meaner. A veteran, never a has-been.
- **Moves 1-6:** beating an animal of equal or higher level earns a point. It goes to the move that landed the killing blow.
  Costs 1, 2, 3, 4, 5. A full run is 48 fights and maxing five moves takes 75 points, so you must specialise.

| Move | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Claw | scratch | swipe | slash | gash | rend | shred |
| Kick | kick | buck | stamp | rib breaker | jawbreaker | lights out |
| Punch | jab | punch | hook | uppercut | haymaker | knockout |
| Bite | nip | bite | snap | clamp | crunch | gnash |
| Body | shove | bump | tackle | slam | wallop | bulldoze |

**Level 7, only for the dogwolf** (Nick): ribbons, big bad bite, wrecking ball. Its kills count twice.

## Coming next: decided by Nick, not in the game yet
**The new drawings are in the public game** since 2026-12-23: all 48 animals redrawn after photos of the real ones, smoother necks, and crosses that look like one real animal. Nick: "the new sprites are much better than the old ones although we're still working on them, can we add them in?" So they still change; notes go in the creature book, tab Fixes. The special moves' own motions are in too (list: `prototype5/look/SPECIALS.md`).

Still to come:
- **Buttons:** the drawings that still need a touch-up or a new version, and the last ones in the base purple: see "Art", style B.
- **Compare stats** (Nick): base stats in green and red, changes from mutations darker, drops from enemy attacks in a third shade, and what a hurt part costs as a number.
- **Getting hurt**, clearly visible: see "Art". **How well enemies play:** see "The fight".

Later: two kinds of bite, "sharp teeth do more damage flat teeth have more of chance to hit" (Nick).

## Areas: six animals each, equal strength at the same level, except the boss
**The roster is locked.**

| Area | Mutated name | Animals | Extinct boss |
|---|---|---|---|
| Woods | Ancient Woods | wolf, moose, skunk, porcupine, boar, opossum | Irish elk |
| Mountains | Broken Peaks | grizzly, cougar, bighorn ram, lynx, bison, wombat | sabertooth |
| Jungle | Fever Jungle | tiger, gorilla, anteater, armadillo, spider monkey, capybara | giant ape |
| Savanna | Blood Savanna | lion, hyena, giraffe, cheetah, camel, elephant | hell pig |
| Tundra | Howling Tundra | polar bear, musk ox, wolverine, Arctic hare, Arctic fox, snow leopard | woolly mammoth |
| Delta | Drowned Delta | hippo, rhino, Cape buffalo, honey badger, sable antelope, zebra | giant sloth |

**The capybara never fights.** Guard from the first turn, three turns running, and it is unlocked. Attack it and it runs away, unless you
kill it in one hit. That counts as a normal win, feast included, but does not unlock it: only befriending does. Its ability, unsuspecting: the first hit of every fight is free.

Starters: dog, cat, horse, longhorn, goat, pig. Total 48. Ranges and extinct species were checked against sources (22 December 2026): no animal is made up or misnamed; the snow leopard lives in high mountains, not on the tundra, and stays because the roster is locked.
Stats and specials: `ANIMALS.md`.

## Art
- **Animals, effects and backdrops are pixel art on a 480x270 grid**, as in `prototype/`. **The first test's look is the style.** **Buttons, symbols and letters must be pixel art too** (Nick: "the new button designs should be pixelated too"; the letters are "way too clean, we need more pixelation on them", but less than Pixelify Sans had). In the game they are still smooth, and are redrawn once Nick has picked. Light weight and small titles. Normal capitals everywhere except the title.
- **Buttons: style B everywhere** (Nick, from the page `prototype5/look/styles.html`): one solid colour, very round, a small ledge, a white rim when pointed at, sunk when pressed. Attacks stay in the panel on the left, each in its own colour. Every other button is purple, except the areas (each its own colour), Heal (green) and mutations (violet). **The purple goes:** each of those buttons gets a look of its own, shown in the creature book's Buttons tab (drawings in `prototype5/look/r6/`). Nick's answers, 2026-12-23. **Approved:** settings; sound and music off; rename, restart, delete and again; the arrows beside the animals; arrows and Done in How to play; Older; compare stats; senses; more achievements; a button you cannot press; Focus and the fight log; labels ("fine for now, will come back to this"). **Approved with a touch-up:** Close (cleaner bones), Skip (a better rabbit), achievements (pressing an earned one opens a small pop-up with a sprite and what it did). **To be redrawn:** the aim buttons (the brown body button, grey for broken and gold for picked are good, the head and leg colours are not; a broken part can still be targeted); a mutation from your old body (the same button as any other mutation, on your animal); player names (the area behind, a part of the animal's face, no dashed line). **Stays as it was:** the settings gear. Most of the approved ones are in the game, the others not yet. A bone marks the area where your last body lies.
  **Picked by Nick and in the game:** attacks with a flag on the charge where the status takes hold, "Lv. 3" on the icon and skulls below the name; mutation buttons in the colour of the body part, with your own animal wearing it, "Legs: Shock pads", the effect and the price; area buttons with a row of the area's own scenery along the bottom (`game/src/ui/scenery.ts`), no tick marks, grey once beaten. In the round-two page (`prototype5/look/choices.html`) these were B, K and N; there **N is the landscapes, P the hides**.
  **From round three, in the game:** Snap A1, Shove B4, calls C1, Last Stand E2 (all four to be replaced), Jungle F1, Delta G1, animals in the colour and landscape of their home (L2), a rim of stone for extinct ones (M4), Begin, Lick wounds, Unholy Union, Feast and Brags as tiny scenes (D3), Stalk (D2), Retreat and Flee as your own animal's behind (D1), Guard with large quiet scales.
  **Nick is choosing** from round four, `prototype5/look/choices4.html`, labels number then letter ("9b"): 1-8 attack symbols, each call its own; 9 a close-up of your animal's own attack behind each attack; 10-11 the chance to hit; 12-17 the areas, where d and e are the mutated spin-off of a; 18 Last Stand; 19 Focus (the word and an eye for each one left); 20 Aim (the word and a health bar, at most a simple symbol); 21-35 every other button. Everything is on the sprites' grid. The symbols are our own, so the credits for lorc, delapouite and skoll go once these are in.
  **Font:** Nick is choosing from `prototype5/look/fonts2.html`, 51 to 59, from chunkiest to finest. 51-58 are open fonts redrawn on a pixel grid (Grandstander, Fredoka twice, Rubik, Baloo 2, Patrick Hand, Alegreya Sans, Rubik finer), 59 is Geist Pixel. All SIL Open Font License; the winner's licence goes into `licences.txt`. The first font page (R to Z) was too smooth. An earlier redesign with textured buttons, a bottom menu and a new typeface was rejected; it is kept in commit 270220e.
- **On an attack button** (Nick): name and level; its power, which is not reduced for the enemy, the player works that out; every effect it has, with numbers ("-2 Attack"); a skull above the charge for each kill the next level takes, empty until you get that kill (these replace the red X's). Its icon has the level in the corner. It must be clear what status it causes, and at what charge. (P) At the top level the skulls go and the number turns gold.
- **Aim by clicking the part on the animal itself.** Any new layout must keep this.
- **The 13 backdrops are approved.** Two more (Nick): the farm becomes a den once a boss is beaten, and Unholy Union has a laboratory.
- **Boss arenas** (Nick; decided, not in the game yet): every area gets one for its boss, normal and mutated. The same place, but plainly the boss's home. (P) The arena belongs to the area, and what lies about in it moves in with the boss, so any boss fits anywhere. The last boss's arena is the most its own. Sample: the tundra with mammoth and giant sloth, `prototype5/look/r8/arena.ts`; the others wait for Nick's verdict.
- **Open: pixel size.** Nick asked to see animals halfway between today's pixels and test two's. Finer sprites are being made in `prototype5/fine/`, and the player will choose low or higher pixels in Settings, low first (Nick: for later; notes in `prototype5/look/ART-PASS.md`). Changing it is one number in the engine (`FINE` in `prototype5/beast.js`), plus eyes, some effects and the feast by hand, and the engine must first get faster: a mammoth takes about 84 ms today and 175 ms at the new size, and a frame has 83.
  Tests two (pixels too small, too realistic) and three (too chunky) were rejected. `prototype4/` is test one with only faces,
  feet, claws and effects changed. Change little at a time and compare side by side.
- Charm over realism; old-school Pokemon as the guide for principles. Teeth, claws, eyes and feet readable at rest.
- Animals are drawn in code from jointed parts, so any head fits any body and any pose. No hand-drawn head sets needed.
- Wind up, hold, strike, freeze, recover. **Getting hurt** (Nick): eyes pressed shut, head thrown back, clearly visible (decided, not in the game yet). The title is one colour.

## Pages
**How to play** (Nick), five sheets of small pictures: opens once for each new player, then from the home page and Settings. None of them mentions the lab: that has a sheet of its own, behind How to play in the lab. It explains the rules and names no animal: how each one plays differently is for the player to find out (Nick, 25 Dec). Its numbers come from the rules (`game/src/ui/howto.ts`). If a rule changes, check its sentence.
Lab (pick one animal, or cross two), Hunt (areas), Record. Slim header, at least 60% less text and fewer buttons.
- **Profiles:** type your name and the game remembers you. (P) This browser only, no password, one save per name, the last one used opens by itself.
- **Settings** (Nick), a gear top right: sound, switch player, Restart. Restart asks twice, keeps beaten animals and achievements, and leaves no body.
- **Hunt:** Heal is green and sits beside the health bar. The mutations stand apart under their own heading, each with its name, where it grows, what it does and its cost (Nick).
- **Record** (P), its own page, one per profile: best run (its animal drawn, and areas beaten out of 12); lives, fights won and times the game was beaten; and the animal that has killed you most, drawn. A life counts when it ends, by death or by winning. Never affects play.

## Clearer without more text (P), from the playtest of ten lives
- **Move cards** (Nick: "some way for me to tell what my moves do"): damage, one effect in one or two words, dim until it has the charge it needs. The level is a small number on the icon. Nothing says what the enemy will do next, nor whether guard would stop it: "it's the player's responsibility to keep track of that" (Nick). Its stance does. **No enemy shows its charge** on the fight screen (Nick): the player keeps count. Hover says the rest ("bleeds at 5 charge, cannot be dodged"). (P) The pip where a status takes hold is outlined, and all six turn gold when full. A status never depends on luck: once charged, it takes hold if the blow lands.
- **Statuses:** hovering one says what it does. Rage is red, slanted and angry; (P) the others have a colour each. When a call lands, show which stat changed and how.
- **Health plate:** the level is a number; Last Stand is a small heart that empties when used. A small hexagon between the plates compares stats, each name in the colour of its shape, yours green. (Nick, 26 Dec) One hexagon everywhere, the lab's: a line for each number, 6 at the edge. Between areas, what mutations added has a colour of its own. In a fight mutations count as the normal colour, and a lowered stat shows its new value in a new colour with the old one still there. Drawing: `feedback/cards/hexagon`. The enemy has a health bar without a number (Nick).
- **Body parts** (Nick): small bars above the head, below the legs and above the tail, only on your own animal, without numbers, and hidden while a turn plays. A broken part's bar looks broken. The enemy's parts show on the aim buttons.
- **Top strip** (Nick): a DNA helix with your number, and boxes that show which fight you are on and which are done.
- **Start** (Nick, 25 Dec): every life starts on the normal start page (animals, hexagon, Begin). The lab comes up only from the Unholy Union button, which is locked until you beat all 6 normal bosses on one life. Animal stats are always shown in the hexagon.
- **Lab** (Nick): two pods, one for each parent. With both filled, you pick who gives each part, and the ability; one you cannot have is grey and says which part it needs. Lost points are red.
- **Making a cross is a gamble** (Nick; last rulings 26 Dec; not in the game yet). You pick two animals, **two parts from each** and one ability. The body sets health and the legs set speed, for certain. The head leans attack and senses, and the tail leans defense and dodge, toward the parent it came from, within the total that is rolled. Then one choice (Nick is choosing names for the two):
  - **Safe:** each of the other four stats is at least the average of the parents, rounded down. 17 to 19 points in all, however well the two suit. No jackpot and no snake eyes.
  - **Risky:** you also fix one stat; the other three are luck. 16 to 20 points: great 18 to 20, good 17 to 19, fair 16 to 18, poor 16 or 17. 16 is snake eyes: half the time for a poor pair, a third for a fair one. 20 is the jackpot, great pairs only; how often is open ((P) a third).
  - (P) Two strong parents can have averages that come to more than 19 with health and speed. Then the highest minimum drops until it fits.
  - **Show the promise, hide the rest:** certain numbers, minimums as "3+", a die for pure luck. Never how high it can go.
  - An ability that is a move needs its part from that parent; if not, it is grey and says which part. Pressing a part brings it over and sends one back, so it stays two each.
  - **A special cross gives nothing away before it is made:** same buttons, same grey, same promise as any other pair.
  - Three hidden rules say which pairs suit: the same call (growl, glare, howl or roar), sizes at most one step apart, the same leg attack (claw, kick or punch). Good is the same call and a close size; fair is any other two rules; poor is one or none. Every animal has exactly three great partners: 72 pairs, 63 keep all three rules and 9 are exceptions. **Only after the making the lab tells how well the two suited each other:** poor, fair, good or great, and unique for a special cross.
  - It is rolled once and seen only when it is made. **Three lights:** the ones on the wall. One runs empty during each making, not on Discard or Begin. Discard: neither of the two animals can be crossed again, and pointing at the button says so. After the third making the choice is Begin or a pure animal. The power returns only when you beat a boss.
  - Drawing: `feedback/cards/lab-3`.
- **Achievements:** every title shows from the start. Hover gives half the answer ("dog + ???"), and all of it once earned.

## Moments (in version 1.0)
- **Death screen,** in the spirit of Dark Souls. (P) The fight freezes, colour drains to dark red and black, the killer stands over the body, and one word fades in: **extinct**. Under it: what killed you, twelve marks for the areas beaten, and where your body waits. Any press skips it.
- **Win screen,** the death screen turned round. (P) Everything stops on the last blow and the place goes dark, except your animal. Twelve drum beats, quickening: each lights one area's icon in gold while that area's boss flashes up behind your animal as a dark shape, six normal, then six with spines and a club tail for the mutated round. A moment of silence. Your animal calls, the light bursts back, and one gold word slams down: **Apex**. Under the animal: "Your longhorn beat everything", its mutations by name, and the twelve gold icons. "Apex" is approved (Nick). It keeps the wounds it ended with. About six seconds; any press skips to the final picture, which stays until you press Again.
- **Level-ups** should be something you want to see. (P) A move: its card flips to the new name and the animal performs the new attack once. The animal: it calls, and the new number stamps down. Neither blocks input.
- **Beaten animals** fall into the lying pose from the feast, not onto their backs.
- **Statuses** show around the animal as well as by the health bar, and act at the right point in the turn. (P) Bleed drops, poison bubbles, stun stars, blind specks around the head, fear sweat and trembling, rage steam. Never over the eyes or the part that shows the coming attack.

## Sound
**In version 1.0:** a sound for each move type that sounds like the real attack (Nick rejected the first set), plus 24 battle tracks: each of the six areas has one for the area, the mutated area, its boss and its mutated boss. Mute always visible.
**Claude composes the music.** Six melodies, one per area, each with changed versions for the mutated area, the boss and the mutated boss. The feel of Nintendo and Pokemon music, never their tunes. Nick, after hearing it: keep the core beats, but "a bit more fearful/sinister/agressive", because "this is a gorey fighting game".

| Area | Mood, in Nick's words |
|---|---|
| Woods | beautiful and uneasy |
| Jungle | wild and active |
| Tundra | cold and slow |
| Mountains | adventure and wonder but isolation |
| Savanna | heat in the sun and rustling in the wind |
| Delta | watery and an oasis |

## Order
1. Art test four. **Nick approves the look.** Meanwhile: rules engine without graphics, scripted and Sonnet playtests.
2. Real fight rules with the test animals. **Nick plays it.**
3. Woods complete: starters, six animals, Irish elk, building, death and body recovery.
4. Balance (`npm run sim` in `game/`). Target, agreed by Nick: a new player clears an area within a few lives; beating the
   game takes real skill and many tries. Scripted players run thousands of fights; Sonnet agents play full runs and report what is confusing or dull.
5. The other five areas, then round 2. 6. Pages. Sound is being built now.

**Browser on a computer only for now** (Nick); phones just get a "turn sideways" picture. **Later than 1.0:** animals looking tougher as they level up; scars, left by injuries that healed; Hogzilla starting smaller, if its size is still a problem; status moves that raise your own dodge or defense.
