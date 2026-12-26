# Warbeast: Splice

The card game. Digital first, to find out whether it's fun, and every rule works with printed cards. Live at https://marktorrescoding.github.io/warbeasst-lab/cards/

## The game in one minute

2 to 5 players, 8 rounds. Whoever has the **strongest creature** in play at the end wins (attack plus the health it has left).

- 72 animals. 36 are **weak** and fill the purple boxes with 1 to 4; 36 are **strong** and fill the green boxes with 5 to 9. Attack is at the top of the card, health at the bottom.
- The top and bottom half of each card has one **term** from a short glossary, most with a number (Spines 3), and a line of flavor text. On its own an animal uses both.
- **Terms balance the numbers.** Among weak animals, only those adding up to 5 or less can have Camouflage, which gives them time to merge. From 6 up they are Slow, which gives rivals an extra turn to kill them. Strong animals with low numbers have the best terms. **Defending has the edge:** Spines (up to 11) and Armor (up to 8) only work when hunted, while Bite and Dodge, the hunter's terms, never go over 3.
- **Draft** (a placeholder until the owner decides): open a pack of 10 (5 weak, 5 strong), keep 2, pass the rest, four times. That's your hand of 8.
- **Your turn is up to two actions:** play one card, plus one hunt, forage or merge. All optional. A creature you just played sits in a separate "Just played" area, where it can't act. It moves into the main area when your turn ends.
- **Food:** weak animals are free. A strong one costs its attack plus its health, minus 7 (4 to 11), shown on the card.
- **Forage:** only weak, unmerged creatures can. One finds 4 food, then rests on your next turn.
- **Kills are food:** 3 for a weak creature, 6 for a strong one, 9 for a merged one, shown by the drumstick on each card. Only for the creature you hunted, and only if your hunter survives. Defending never earns food.
- **Turns go round in the same order from the first to the last**, so everyone gets exactly one turn to answer whatever a rival does. Going early is a handicap, so starting food makes up for it: the last player starts with 7, everyone else with 3 more for each player after them (4 more with 3 players, none with 2).
- **Hunt** with any creature that isn't resting: both creatures deal their attack to each other. Damage stays as a red counter; the printed numbers never change.
- **Merge** any two unmerged creatures you have in play. Weak with strong: purple is the tens and green the ones, so 3 and 8 make 38. Two of the same kind only add up (9 and 8 make 17), so it's rarely worth it. Merging clears all damage and poison. You get the top half of one card and the bottom half of the other, and choose who goes on top.
- A **merged** creature is hard to control: after it hunts, it can't hunt on your next turn.

## What was tried

Hundreds of games between computer players per version, 4 players unless noted. They're a rough guide: real people haven't been measured.

| Tried | Result |
|---|---|
| Killer heals by the dead creature's health | Dropped by the owner: it rewards constant attacking. |
| Same player first every round | The last seat won more: 14/23/28/36% by turn order. Reversing the last round, alternating directions and extra starting food didn't fix it. Passing the first turn on evened it out, but was dropped by the owner: rivals could play and merge before you got a turn. |
| Same order, plus one last hunt for whoever went first and 1 extra food for them (not with 2 players) | Replaced by the next row. By turn order: 56/44% with 2 players, 31/32/37 with 3, 22/24/23/31 with 4, 18/21/18/19/24 with 5 (700 to 2000 games each). |
| One last hunt for everyone except the last player | Dropped by the owner: it broke the turn order, which confused people. By turn order, with the row below: 53/47% with 2 players, 32/35/34 with 3, 21/25/27/27 with 4, 17/21/17/23/22 with 5 (400 to 1800 games each). |
| Spines and Armor roughly doubled, Armor only when hunted, Dodge at most 3; food only for a hunter that survives | Kept (owner's idea). Hunts 3.2 to 2.7 a player, merges 1.5 to 1.7. No standoff: a player who never hunts wins 20% of 4-player games. |
| Strict order, small starting food (up to 6 extra for the first of 4) | Not enough at the old prices of 1 to 3: 18 to 24% for the first seat. |
| Food numbers about 3 times bigger, strong cards priced by their own numbers, forage 4, starting food by seat | Kept (owner's idea). By turn order: 49/51% with 2 players, 32/33/36 with 3, 21/23/27/29 with 4, 15/20/21/21/24 with 5 (430 to 1800 games each). With flat starting food at the old prices: 26/33/41 with 3, 22/23/23/32 with 4. A player who never hunts wins 23% of 4-player games. |
| The game ends at a random point in round 8 | About as even, but robs people of a turn. Dropped. |
| No merging in the last round | Fewer merges, no fairer. Dropped. |
| Merging costs food | Fewer merges (1.4 a player down to 1.1 or 0.7). Dropped. |
| Pay food to wake a resting hybrid | Hardly ever used. Dropped. |
| Leftover food adds strength at the end | Players hoarded and hunted less. Dropped. |
| Hand of 6 | Half of all turns in round 8 did nothing. With 8 cards about 15%, and merges went from 1.4 to about 1.7 a player. |
| Pay food to draw a card | Made no difference. Dropped. |
| Merging any two, and merging clears damage | Kept (owner's idea). Merges 1.7 to 1.8 a player, seats still even (23/24/25/28%). Computer players merge two weak ones about once in ten merges, two strong ones almost never. |
| Weak animals can hunt too | Kept (owner's call). Hunts 2.5 to 3 a player, merges 1.8 to 1.5, foraging about halved. Seats even over 920 games (25/25/24/26%). |
| Foraging without a rest | Never hunting won as often as hunting. With the rest it wins 17 to 20%, against a fair 25%. |

Whoever waits for someone else to strike first wins about their fair share or less (22 to 23%). Both figures are from before weak animals could hunt; see the row on doubled defences for newer ones.

Full rules are on the Rules button (`how()` in `index.html`).

## With real cards

- Each card has a slot cut into its right edge, so any two cards mesh into one: the top half of one over the bottom half of the other. Every animal faces the same way at the same scale, with its body across the cut, so the two halves of the picture make the hybrid.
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

