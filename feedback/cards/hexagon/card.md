# The hexagon
Put in with `put-in.sh` (once), then `feedback/book-build/build.sh`. First on the Buttons page, and in "To judge" as "The hexagon".

| Key | Asks |
|---|---|
| `hex-home` | Between areas: born stats green, what mutations changed purple ("2 +2") |
| `hex-fight` | In a fight: mutations count as green; a lowered stat is blue, its green number and line stay ("4 2") |

Take `q-old-shades` out of `things.js`: this replaces it.

New question for To judge: "In a fight the new hexagon shows your numbers, and the enemy only as a red shape. Should it show the enemy's numbers too?" Choices: "Shape is enough" / "Show them". Picture: `hexes/fight-new-close.png`.

My choices, not Nick's:
- A stat that was raised in a fight is blue too; the number says which way it went.
- A mutation that costs a stat shows as purple with a minus ("3 -0.5").
- A stat over 6 ends just past the edge; the number says the rest.
- The panel no longer covers the health bars in a fight.

For the builder, after his yes: `for-game/` has `hexagon.patch` and the two whole files (`src/ui/chart.ts`, `test/chart.test.ts`). It covers the start page, between areas and the fight. The old lab has its own small hexagon; the new lab brings this one. Checked on a copy of the game of tonight: type check, lint and knip clean, 767 of 767 tests.
