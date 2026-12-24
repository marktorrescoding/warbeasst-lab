# Warbeast Lab: agent guide

Read this first. It is the short version; `README.md` (long) explains individual features, so search it rather than reading it all.

**The game:** splice real animals into hybrids, upgrade them, and fight through expeditions to a boss. It plays in the browser on phones and desktops, and it is live at https://marktorrescoding.github.io/warbeasst-lab/.

## How we work

Several people and agents work on this repo at the same time, so nobody commits to `main` directly.

**Making a change**

1. `git fetch origin main`, then start a new branch from `origin/main`. One feature per branch, named for the feature (for example `claude/party-boss-note`).
2. Commit and push the branch, then stop. Say what changed and what you tested. Do not merge.

**Merging: only when the user asks for it, as a separate step**

1. Check `main` first: `git fetch origin main`, then `git log HEAD..origin/main`. Read what others added.
2. If `main` has moved, merge it into the branch. Resolve conflicts by keeping both features. If two changes truly disagree, ask the user.
3. Test again after that merge, including the features that came in from `main`.
4. Update this file: add an entry at the top of "Recent merges" and fix anything above it that is no longer true. Do it now, not earlier, so branches don't conflict here.
5. Push, open a pull request, check `main` once more, and merge it. Never force-push `main`.
6. Merging publishes the website. Confirm the deploy succeeded and that `index.html` is identical on `origin/main` and `origin/gh-pages`.

## Where things are

| Path | What it is |
|---|---|
| `index.html` | The whole game: styles, markup and one inline script. No build step, no libraries. |
| `art/` | Base sprites and `manifest.json`, made by `tools/generate_art.py` |
| `desktop/` | Electron wrapper for Steam. It copies the game in; see `desktop/README.md` |
| `.github/workflows/deploy-pages.yml` | Publishes `main` to the `gh-pages` branch |

Inside the script, sections start with `// ====== name ======`. List them with `grep -n "// =====" index.html`. Search for names, because line numbers change with every merge.

| To change | Look for |
|---|---|
| Animals and their body parts | `Y('lion',…` entries, `BY`, `AN` |
| How parents combine; final stats | `resolveC`, `cStats` |
| Limb moves, signature parts, fusions | `limbMove`, `SIG`, `FUSE` |
| Plants and fungi (grafts only, never parents) | `BOTA`, `PAS` |
| Upgrades, robotics, implants, gear, potions | `UPG`, `CYB`, `AUG`, `GEAR`, `POT` |
| Mutations, earned traits, scars | `BMUT`, `TR`, `SCARFX` |
| Terrains, wild animals, bosses | `TER`, `genWild`, `TMULT`, `TIERS` |
| Expeditions and route maps | `startExp`, `nextEncounter`, `EXP`, `WREG` |
| Battles | `startBattle`, `act`, `missOf`, `preview`, `endFight`, `BT` |
| Bases and black market stock | `BASE`, `baseRoll`, `BMKT`, `bmStock` |
| Prices and creation cost | `costOf`, `LABUP`, `upPrice` |
| Save data | `GS`, `save()`; three slots in local storage |

## Rules that are easy to break

- **Old saves must keep loading.** Give every new `GS` or creature field a default.
- **Creature share codes (`WB2-…`) store positions in lists.** `CSP`, `CTR`, `CAUG`, `CBM`, `FUSE`, `FLO_IDS`, `ABO_BM` and `ABO_TR` may only grow at the end. `CBM` is written out by hand: add a new mutation at its end, wherever it sits in `BMUT`. Fields also have a fixed number of bits: check the count still fits. New fields go at the very end of the code, where older codes read as 0.
- **The accuracy shown must be the accuracy used.** `preview` and the hit roll share `missOf`.
- **Escape text** that players can type with `esc()`.
- **Phones come first:** no sideways scrolling at 360px, and tap targets about 44px.

## Design decisions already made

- Upgrades and robotics keep or strengthen a limb's own move and stats; they never weaken it.
- Losing a limb loses its move, stats and upgrade.
- Small beats large, large beats medium, medium beats small.
- Dodge builds stay viable: no guaranteed hits. Accuracy comes from moves that raise it.
- Only fusion parts are S grade. Parts from boss species are 12% stronger.
- Botany grafts are permanent, one per creature.
- Bosses are hard for one creature and meant for a party of three. We tell players that instead of weakening the boss.

## Testing

- **Syntax:** extract the last `<script>` block and run `node --check` on it. The deploy does the same.
- **In a browser** (Playwright): the script's functions aren't global. In a test copy only, insert `window.T={E:x=>eval(x)};` before the `// ===… boot …===` line, then call `T.E('GS.money')`.
- Check phone (390px) and desktop (1280px) widths, with no console errors, and play at least one fight and one expedition.
- For balance changes, compare win rates over hundreds of fights before and after.

## Recent merges

Newest first. One entry per merge: what changed, and anything the next person must know. Keep about 15 and delete the oldest.

- **2026-12-24, bases, fusion odds, black market stock:** a base (`GS.base`, `BASE`) in a terrain whose boss you've beaten gives births a 10% chance of that terrain's adaptation (the `at_` mutations). Fusions form more often, and more so after each miss (`FUSE_CH`, `fuseCh`). The black market holds 1 or 2 of each design (`BMSTOCK`). Adapting after a fight was held back on purpose: it is saved on the branch `claude/base-camp`. Don't merge or delete that branch unless the owner asks.
- **2026-12-24, share codes and tab icon:** codes carry every mutation in the right place again (`packC`, `unpackC`). The deploy copies the icon files: a new file at the top level of the repo reaches the site only if `deploy-pages.yml` copies it.
- **2026-12-23, Stalker and fog of war:** a Stalker hunts you on route maps, fliers scout hidden stops, and some steps are always fights.
- **2026-12-23, agent guide:** this file, and the branch-then-merge workflow above.
- **2026-12-23, world map and route maps:** the Hunt tab is a map, and an expedition is a branching path (fight, elite, event, camp, cache, secret) ending at the boss. Win rates measured before this used the old four-fights-then-boss format.
- **2026-12-23, Taunt:** once per fight, enrages the foe for 2 turns (`TAUNT`). Wild animals can use it too.
- **2026-12-23, Lazarus serum:** can revive the dead, who return with the `revenant` mutation.
- **2026-12-23, Guide mode and tips:** first-time hints, Journal guide page, one-press care for injuries.
- **2026-12-22, party note (PR 21):** the Hunt tab and the last camp suggest bringing three creatures to the boss.
- **2026-12-22, desktop build:** Electron wrapper for Steam in `desktop/`.
- **2026-12-22, botany grafts permanent (PR 20)**, **abominations (PR 19)**, **plants and fungi as grafts (PR 18)**.
