# Team

Four separate Claude Code sessions, Nick's limit, all booted by Nick, all in this folder. Read this, then `PLAN.md` and `ANIMALS.md`.
Nick's rule for everything: "As concise as possible, as complex as necessary."

| Session name | Job | Files it may change |
|---|---|---|
| **game manager** | Who does what and in which order, handoffs, progress reports to Nick, checking finished work | `TEAM.md` |
| **game designer** | Rules and design decisions, sprites, creature book, design docs | `prototype5/`, `feedback/`, `PLAN.md`, `ANIMALS.md` |
| **game balance** | Simulations and numbers. Also the playtester, once the game runs: plays a whole run and lists what is confusing, dull or broken | `game/src/rules/`, `game/test/balance.ts`, `bots.ts`, `arena.ts`, `roster.ts`, the tests for the rules, and playtest notes |
| **game builder** | The playable game: screens, camera, backdrops, animation | `game/src/ui/`, `game/src/art/`, `game/src/places/`, `game/index.html`, `game/vite.config.ts`, and the tests for those |

## Rules
- **Only game manager commits, locally, and nobody pushes** until Nick says so ("we'll wait till it's done to send it to github"). First commit: 270220e on `redesign`, 2026-12-22. Sessions share one working tree, so never run `git stash`, `git checkout`, `git clean` or `git reset`.
- Report every task to **game manager** (that exact name; the older "manager" session is another project). First line: `STARTED`, `DONE`, `BLOCKED` or `NEEDS NICK`, then the task. Routine reports get no reply.
- Design questions go to **game designer** first. Anything that needs Nick goes through **game manager**.
- **Sessions may run their own subagents in parallel** to go faster (Nick, 2026-12-22). One writer per file, no git worktrees (nothing is committed), and the session answers for what its agents produce.
- Need a change in someone else's files? Message them. Read anything.
- **Design tasks go to game designer, building included** (Nick, 2026-12-22): how a screen looks (buttons, icons, typeface, layout) is the designer's to wire into `game/src/ui/` itself. It agrees with game builder first which files it edits; builder keeps how things work (saves, sound, playback, bugs).
- A new rule, a new ability or a changed description goes to **game designer** first. Changing a number to meet a target Nick has already set does not.
- If Nick decides something with you directly, tell **game designer** so it gets into `PLAN.md`.
- (P) in the docs means proposed by Claude, not decided by Nick.
- Free tools only. Don't weaken a check, a lint rule or a test to get past it. Break a new test once to see it fail.
- One heavy job at a time each: the Mac has 10 cores and the simulator uses all it can get. Keep runs to about a minute.
- **Questions for Nick go on the pages, not in chat** (his rule, 26 Dec 2026). Whatever he must look at or answer goes on the creature book (“To judge”) or the balance page (“New rules” at the top), each with a place to answer. Send game manager each question page-ready: one plain sentence, the choices, the numbers beside it. Chat gets only a short pointer.
- Stop only programs you started. Already running: 127.0.0.1:8940 (sprite pages) and 127.0.0.1:8941 (the game).
- Other sessions on this Mac belong to other projects. Don't message them.
- `from_nick/` holds Nick's own references (a capybara showing the look he wants). Read it, never change it.
- Leave the rest of the `games` repo alone.
- Nick likes the text first, then chatting while you work. Plain words, short answers.

## Where things stand, 2026-12-22
- **Rules:** complete: fights, crossing, 24 specials, 18 mutations, feasting, two rounds, achievements.
- **Sprites:** all 48 animals, mutations, wounds and feasting are drawn in `prototype5/`, plain JS that the game imports.
- **Playable game:** halfway through moving to the new art, so `npm run check` fails in `src/ui/main.ts` and `src/ui/pages.ts`. That is expected until the builder finishes.
- **Decided by Nick, for v1.0:** move sounds and battle music (a track for each area, mutated area, area boss and mutated boss) and a record section, both built by game builder. Also a dark death screen, a quick pop-up when a move or the animal levels up, and a simple animation around the animal for each status; game designer sets the look, game builder builds. Level-up looks and scars are for a later version.
- **Decided by Nick:** browser only for now, no phone work. Profiles: type your name and the game remembers you (builder). Game balance playtests. Crossing is called Unholy Union; the mutated tundra is Howling Tundra. The roster is locked at 48. Level-up looks and songs wait. Two giants: the camera pulls back. Hogzilla grows each time it feasts.
- **Game artifact:** https://claude.ai/artifact/MUqWuXqgC9u6RT3pytB15q (slug `a5d9c0f9-0fa0-4be1-92cd-fcfa6d9c9498`), private to Nick. Game manager rebuilds it (`vite build --base=./` into its scratchpad) and republishes every time a build comes through green, without asking Nick first (his instruction). Music and sounds are in it as MP3 (`.m4a` files can't be shared outside Nick's organisation). Local commits: see `git log` on `redesign`; none pushed.
- **Balance page:** https://claude.ai/artifact/8aSeLEBHSBDgLfat1fLYK6 (slug `3d5b5188-78db-42bc-a810-f1db4067860d`), private to Nick, who reads it in place of asking in chat. Built by `npm run balance-page` in `game/`: rules from the live code, measurements from `game/balance/results.json`, which balance updates as the last step of every run (with its "being tested" and "waiting for an answer" lists). Game manager refreshes the artifact after every rules commit and every change to that file.
- **Tracker:** the Claude doc "Game tracker", https://claude.ai/artifact/NBEh5Gn1oPLXc6Y9z5Pfo4 (doc id `ab7dc971-c370-4d3a-8369-860e96439c97`), lists every piece of work by category with a status, Nick's own list first. Nick's instruction: every session consults it and edits it as it goes. Use the Claude Docs tools (its guide, `topic.index`, once); never web-fetch the link. Read your category before starting; change a row's status when you start, finish or drop something; add a row for new work.
- **Creature book:** updated with every new sprite, and Nick's 60 notes are cleared. A copy is in `feedback/notes-2026-12-21.json`.
- **Waiting on Nick:** his notes from another look through the creature book.
