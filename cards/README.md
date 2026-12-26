# Warbeast: Splice

The card game. Digital first, to find out whether it's fun, and every rule works with printed cards. Live at https://marktorrescoding.github.io/warbeasst-lab/cards/

## The game in one minute

2 to 5 players. Every card is a whole animal, but you use one strip of it: **head**, **body** or **limbs**. Three cards make a beast.
On your turn: draw, splice in up to 2 cards, then attack a rival, attack the wild beast, or forage for 3 cards.
In a fight both sides add up their parts and secretly burn up to 2 cards for adrenaline. The winner rips a part off the loser and shelves it as a trophy, or grafts it on and shelves the part it replaced.
First to 15 fame wins (12 with five players). A trophy from all five animal groups wins on the spot. Full rules are on the Rules button (`how()` in `index.html`).

## With real cards

- 72 animals + 12 bosses + 5 lab cards + 1 rules card = 90 cards.
- Each player has a lab card. Tuck the head card under it so only the top strip shows, the limbs card so only the bottom strip shows, and the body card so only the right-hand strip shows. The on-screen cards have that layout.
- No dice, tokens or score pad. The leader bounty is a face-down card from the deck, worth 1 fame.
- The bosses sit in three shuffled layers of four, weakest on top. The deck is the timer: reshuffle it twice, and the third time it runs out is the last round.

## Files

| File | What it is |
|---|---|
| `data.js` | The deck. Tune cards here. Fame and adrenaline are ranked from the three numbers and abilities: strong animals are worth most as trophies, weak ones burn best. |
| `engine.js` | Rules and computer players, no screen code. State is plain JSON. `RULE` holds the numbers, `view(s, seat)` is all one player may know. |
| `index.html` | The table, phone first, and online play. |
| `beast.js` | Generated from the main game's drawing code by `tools/build_card_art.py`. The deploy rebuilds it. Never edit it. |
| `sim.js` | `node cards/sim.js 2000` plays thousands of games and prints length, balance and upsets. Run it before and after any rule change. |
| `relay.js` | The second way to connect: a tiny MQTT client plus encryption. |
| `peerjs.min.js` | PeerJS 1.5.5 (MIT). |

## Online play

The host's browser runs the game. Friends reach it one of two ways. Both are tried at once and the first to be answered is used:

1. Directly, browser to browser (WebRTC through PeerJS; its free public server only introduces them).
2. Through a public MQTT relay (`relay.js`), for networks that block the first. Messages are encrypted with a key made from the game code. The relays are free test servers with no promise of uptime: if the game gets popular, run our own and change `URLS`.

Friends' browsers get only what `view()` allows, so hands, burned cards and the deck stay secret from them. The host's own browser holds the whole game, so a host who opens the developer tools could peek. Either side can reload and carry on. The host has to keep the page open.

## Simulated games, 2026-12-25 (computer players, 800 per size)

| Players | Rounds | Turns | Halfway leader loses |
|---|---|---|---|
| 2 | 6 | 14 | 28% |
| 3 | 6 | 19 | 40% |
| 4 | 6 | 23 | 52% |
| 5 | 4 | 21 | 59% |

A careful computer player beats three careless ones 82% of the time (25% would be luck). Purebreds win about 60% of their fights, chimeras 47% but they draw more. Not measured: how it feels to people.
