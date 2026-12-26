# The lab, to Nick's rules of 26 December (page "The lab")
Put in with `put-in.sh` (once), then `feedback/book-build/build.sh`.

| New key | Replaces | Asks |
|---|---|---|
| `making-choice-3` | `making-choice-2` | Two parts each, one ability, safe or risky |
| `making-names` | | Names for the two: Safe / Risky, Tame / Feral, Careful / Reckless, Sane / Mad, Leash on / Leash off. Pressing a pair shows it on the buttons |
| `making-left-2` | `making-left` | A light for each making, what Discard says, the last one |

`making`, `making-luck` and `making-grade` keep their keys and answers.

What changed:
- **Two parts each.** Pressing a part brings it over; the part that animal has given longest goes back. If that would leave no ability, the other one goes back.
- **You pick the ability** in both. Safe: the other four stats are at least the parents' average. Risky: one stat is fixed, three are dice.
- **A special pair looks like any other** until it steps out. The old card gave it away: both abilities were open whatever the parts, and health and speed were the special cross's own.
- **Lights:** the three on the wall, as already drawn. One runs empty during the making. The round lights above the buttons are gone; the words "3 unions left" stay.
- **Discard explains itself** when pointed at: "Lion and boar cannot be crossed again". By touch, the first press says it and the second discards.
- **Hexagon:** a line for each number, 6 the outer edge.

Checked: all pairs of 16 animals, every mix the buttons reach, both ways, every ability: 1,980 crosses, no fault; three faults put in on purpose were all found. No page errors, no sideways scroll at 1280 and 390.

Take `q-lab-head-tail` and `q-lab-begin-light` out of `things.js`: answered, and their text is out of date.

New questions for To judge:
1. "Every special cross has fixed stats of its own. The lab promises health and speed before you make it. Which wins?" Choices: "The promise" / "Its own stats". The card keeps the promise.
2. "A cross with the head and body of one animal is called just that animal: a lion with boar legs and tail is 'Lion'. Should the name show it is a cross?" Choices: "Lion is fine" / "Lion Boar". It works like this in the game today.

For game balance:
- Safe does not always fit. In 108 of 4,512 mixes the averages with health and speed come to more than 19 (up to 23, mostly mammoth and Irish elk). The card lowers the highest minimum until it is 19.
- The head and tail lean is mild here: where the parents differ, a stat ends nearer its giver about 6 times in 10. The total and the minimums leave little room.
- The jackpot is 1 in 3 for a great pair here. That number is mine.

For the builder: `brew.ts` has the drawings; the choosing and the rolls in `making.js` are a toy. The light runs over ticks 1 to 14 of 36 (`paintPower`, `using`). Save the used light when the making starts, or closing the page gives it back.
