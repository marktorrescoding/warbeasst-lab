# The stars
Put in with `put-in.sh` (once), then `feedback/book-build/build.sh`. First on the Buttons page, and in "To judge" as "The stars".

| Key | Asks | Answers |
|---|---|---|
| `star-gold` | Gold star: gem, plump, plain | A, B, C, None |
| `star-mutated` | Mutated star: an eye, a grown arm, a mouth | A, B, C, None |
| `star-rainbow` | Rainbow star: stripes, a color for each arm, moving colors | A, B, C, None |
| `star-names` | Beside names: choosing an animal, choosing a player | Good, Not yet |
| `star-given` | Winning one | Good, Not yet |

The scenes use gold A, mutated A and rainbow C. Other choices need the scenes drawn again only if he asks. Moving PNGs must stay `<img>`.

My choices, not Nick's: an animal can hold all three; a player shows each kind they have won once; the star falls beside "Apex". The text under each star follows your reading of the three cases; change it in `stars.js` if he says otherwise.
A special cross is not in the animal picker, so it is open where its rainbow star shows. The picture has one beside single animals.

For the builder, once judged: `stars.ts` has the drawings (`starPicture`), the row beside a name (`layStars`, `widthOf`) and the falling star (`paintGiven`). It is not linted yet and holds all nine drawings; I cut it down to the chosen three.
Checked: a copy of the book builds, no page errors at 1280 and 390, all 14 pictures load.
