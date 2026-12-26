# How to play: review against the rules code, 26 Dec 2026

Checked against the code as it stands after commit e2ecb2d. Paths are under `game/src/`.
Before: `before-1.png` to `before-6.png`, `before.txt`. After: `after-1.png` to `after-6.png`, `after.txt`.

## Wrong or out of date

- **A hurt part no longer weakens anything.** The old text said hitting a part "weakens the enemy". Only a broken part does: `rules/force.ts:13` (`injury` is 1 until the part is at 0).
- **"A broken part is 50% as strong" did not say what that means per part.** Its stats are halved (`rules/force.ts:15`) and an attack made with it does 50% (`rules/force.ts:40`, `injury(me, move.part)`); a bite with a broken head is halved once, other attacks feel the halved attack stat (`rules/force.ts:17`). The body cannot break (`rules/wounds.ts:79`). Tests: `test/breaking.test.ts`.
- **How fast a part breaks was missing.** A part loses 2 times the full force of the hit, not the 60% that health loses: `rules/wounds.ts:82`, `rules/balance.ts:32`, `rules/force.ts:70`.
- **Dying costs more than "no DNA".** A new life starts a new run: areas beaten, mutations and attack levels are gone too: `rules/game.ts:122`, `rules/run.ts:58`.
- **Critical hits: the 2% everyone starts with was missing**, and so was the rule that hit chance above 100% turns into critical chance: `rules/aim.ts:37`, `rules/balance.ts:50`.
- **Lab, "add up to too much"** had no number. The limit is 19, one point at a time off the highest stat: `rules/balance.ts:55`, `rules/crossing.ts:70`.

## Missing

- **The six statuses were never explained** (only "poison or stun" at the flag). Bleed and poison: `rules/fight.ts:204-205`, `rules/balance.ts:41-43`. Stun loses the move and keeps its charge: `rules/fight.ts:114`, `:190`. Blind halves the hit chance, cannot aim, no critical hit: `rules/aim.ts:50`, `:22`, `:36`. Fear takes 1 charge a turn: `rules/fight.ts:189`. Rage is 35% more damage and no guard: `rules/balance.ts:44`, `rules/mind.ts:16`.
- **The moves were never listed**, and only the bite's hit chance was given. Leg 85%, body 90%: `rules/balance.ts:46`. A body attack takes 1 charge from every enemy move: `rules/moves.ts:75`, `rules/fight.ts:90`. A call changes a stat by 2, at most 3 in all: `rules/moves.ts:60`, `rules/wounds.ts:71`, `rules/balance.ts:69`.
- **The animal's level.** It is 1 plus the bosses beaten, up to 6 (`rules/run.ts:31`), shown on both health plates (`ui/duel.ts:172-173`), and sets how far the enemies' attacks are trained (`rules/creature.ts:33`). See "The code does not do" below.
- **Last stand is once in a life, not once a fight** (it is kept between fights: `rules/game.ts:118`), and so are health and parts. Now said.
- **Fleeing works in every fight, bosses too**: `rules/game.ts:82`. The old text did not say so. Retreat is not offered after a boss: `rules/game.ts:88`.
- **Focus, the full bonus.** +2 charge (`rules/focus.ts:19`) is more damage, and the extra bars also count for a status flag (`rules/fight.ts:168`), against the enemy's guard (`rules/guard.ts:21`) and, at 6 bars, for the +20% hit chance (`rules/aim.ts:48`). The old text gave only the damage. Not on a guard: `rules/focus.ts:11`.
- **Mutations**: all six prices and the six places they can grow: `rules/balance.ts:102`, `rules/moves.ts:6`, `rules/creature.ts:120`.
- **Lab**: the head also decides the call and the legs the leg attack (`rules/creature.ts:92-94`); the Unholy Union button makes the animal before "begin" (`ui/lab.ts:169`).

## Already right, kept

Turn order, charge, guard (and how it reads charge), the stances, the numbers on an attack with the +20% of a full charge (`rules/balance.ts:48`), how attacks level up with skulls, the six stats with the effect of a point, lick wounds 35%, feast 3 DNA, stalk +2 charge, heal and mend prices, the old body, how to win.

## What changed on the pages

- Still 5 pages, and the lab's page is still separate, behind its button in the lab.
- Pages 1, 2 and the stats page keep their look. Page 3 is new: "More about a fight" (moves, broken parts, statuses, last stand). The stats page moved from 3 to 4.
- **The old pages 4 and 5 are now one page, "Between fights"**, in the same small-row layout as the stats page. That is the price of the new page 3 inside 5 pages: the pictures of the lick, feast, stalk and retreat buttons, the DNA picture, the three heads and the two rows of areas are gone; each row has a small sign instead.
- No animal is named, no "two kinds of bite", no "dog in focus".

## Tests

- `game/test/howto.test.ts`: every number on the pages is changed in the rules and the page has to say the new one (58 rows); no more than 5 pages; each small-row title fits; the broken-parts row is checked part by part against what `stat()` does to a broken part.
- The old test "where to hit names every stat that a hurt part weakens" is gone with its rule (a hurt part weakens nothing). The broken-parts test replaces it and checks more.
- Each test was broken once on purpose, 33 ways (a number typed by hand, a sixth page, a stat missing from a part, a title too long, an animal named); every one turned a test red.

## Left as it was, on purpose

- "A boss sometimes shows the wrong move": a special cross met as an enemy does it too (`rules/balance.ts:103`, `rules/mind.ts:147`). The main pages do not explain special crosses, so it is not said.
- How much weaker ordinary enemies and bosses are than you (`tough`, `fierce` in `rules/balance.ts`): balance numbers, already inside the numbers on the attack card.
- What each kind of leg attack, call and ability does: differs by animal, and each card says it.

## The code does not do

- **The animal's level gives the player nothing.** `levelIn` only trains the enemies and is printed on the plates. The page says what the number is and no more.
- **Three mutations to choose from** is a bare `3` in `rules/game.ts:178`, not in `RULES`, so the page does not state it.
- **The highest level, 6, is a bare `6` in `rules/run.ts:31`.** The page asks `levelIn` itself for it, and a test holds it equal to the highest attack level (`RULES.kills.length + 1`).
- **"Calls double from 4 charge"** is in the message of commit e2ecb2d, but no rule doubles a call by its charge. What changed there is that the statuses two mutations put on a call need 4 charge (`rules/moves.ts:109`, `:112`). Not written on the pages.
- "Half as often" for blind and "1 charge" for fear are bare numbers in `rules/aim.ts:50` and `rules/fight.ts:189`; the page words them without a figure from `RULES`.
