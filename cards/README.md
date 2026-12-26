# Warbeast: Splice

The card game. Digital first, to find out whether it's fun, and every rule works with printed cards. Live at https://marktorrescoding.github.io/warbeasst-lab/cards/

## The game in one minute

2 to 5 players, 8 rounds. Whoever has the **strongest creature** in play at the end wins (attack plus the health it has left).

- 72 animals. 36 are **weak** and fill the purple boxes with 1 to 4; 36 are **strong** and fill the green boxes with 5 to 9. Attack is at the top of the card, health at the bottom.
- The top and bottom half of each card has one **term** from a short glossary, most with a number (Spines 3), and a line of flavor text. On its own an animal uses both.
- **Terms balance the numbers.** Among weak animals, only those adding up to 5 or less can have Camouflage, which gives them time to merge. From 6 up they are Slow, which gives rivals an extra turn to kill them. Strong animals with low numbers have the best terms, and no Bite is over 3.
- **Draft** (a placeholder until the owner decides): open a pack of 8 (4 weak, 4 strong), keep 2, pass the rest, three times. That's your hand of 6.
- **Your turn is up to two actions:** play one card, plus either one attack or one merge. Both are optional. A creature you just played sits in a separate "Just played" area, where it can't attack or merge. It moves into the main area when your turn ends.
- **Attack:** both creatures deal their attack to each other. Damage stays. An attacker that kills and survives **eats its kill** and heals by the dead creature's full health, so striking first pays. Without this, computer players passed up about half their chances to attack; with it, about 30%.
- **Merge** a weak and a strong creature you have in play. Purple is the tens and green the ones: 3 and 8 make 38. You get the top half of one card and the bottom half of the other, and choose who goes on top.
- A **merged** creature is hard to control: after it attacks, it can't attack on your next turn.

Full rules are on the Rules button (`how()` in `index.html`).

## With real cards

- Each card has a slot cut into its right edge, so a weak and a strong card mesh into one: the top half of one over the bottom half of the other. Every animal faces the same way at the same scale, with its body across the cut, so the two halves of the picture make the hybrid.
- The numbers still need solving for print: a meshed pair has to show both cards' attack and both cards' health.
- You also need damage counters, and something to mark resting and poisoned creatures.

## Files

| File | What it is |
|---|---|
| `data.js` | The deck. `KW` is the glossary and `HALF` holds each animal's two terms and flavor lines. Who is weak or strong, attack and health are ranked from the old head, body and limbs numbers. |
| `engine.js` | Rules and computer players, no screen code. State is plain JSON. `RULE` holds the numbers, `view(s, seat)` is all one player may know. |
| `index.html` | The table, phone first, and online play. |
| `art/`, `cuts.js` | Flat side views of every animal, all facing left, and how each is scaled and cut so any top half fits any bottom half. Made by `tools/build_card_art.py`; rerun it when sprites change. |
| `sim.js` | `node cards/sim.js 2000` plays hundreds of games and prints how they went. Run it before and after any rule change. |
| `relay.js` | The second way to connect: a tiny MQTT client plus encryption. |
| `peerjs.min.js` | PeerJS 1.5.5 (MIT). |

## Online play

The host's browser runs the game. Friends reach it one of two ways. Both are tried at once and the first to be answered is used:

1. Directly, browser to browser (WebRTC through PeerJS; its free public server only introduces them).
2. Through a public MQTT relay (`relay.js`), for networks that block the first. Messages are encrypted with a key made from the game code. The relays are free test servers with no promise of uptime: if the game gets popular, run our own and change `URLS`.

Friends' browsers get only what `view()` allows, so hands and packs stay secret from them. The host's own browser holds the whole game, so a host who opens the developer tools could peek. Either side can reload and carry on. The host has to keep the page open.

