import { creatureOf } from '../game/src/versus/champion.ts';
import type { Champion } from '../game/src/versus/champion.ts';
import { mayPlay, mirror, mirrorEvent, playRound, standIn, startDuel, winnerOf } from '../game/src/versus/duel.ts';
import type { Deed, Live, Match, Said } from '../game/src/versus/wire.ts';
import type { Fight, FightEvent, Plan, Side } from '../game/src/rules/fight.ts';
import { pick } from '../game/src/rules/rng.ts';
import type { Dice } from '../game/src/rules/rng.ts';
import { AREA_IDS } from '../game/src/rules/species.ts';

// Every fight between players that is going on, and who has asked whom. It is all in memory: a server that starts again forgets the fights, and nobody loses anything by it.
// The dice are rolled here and nowhere else, and no page ever hears of them.
export const SPANS = { away: 10_000, answer: 60_000, turn: 60_000, over: 10 * 60_000 } as const; // milliseconds. away: without a word from the page, turn: before the computer chooses for you. (P)

type Corner = { readonly player: string; readonly animal: Champion; plan: Plan | null; left: boolean };
type Comer = Pick<Corner, 'player' | 'animal'>;
type Bout = { readonly id: number; readonly place: Match['place']; readonly corners: Readonly<Record<Side, Corner>>; readonly dice: Dice; fight: Fight; events: readonly FightEvent[]; round: number; since: number; winner: Side | null };
type Ask = { readonly from: string; readonly to: string; readonly animal: Champion; readonly since: number; said: Said };
type Seat = { seen: number; version: number; readonly waiting: Set<() => void> }; // waiting: pages that are told as soon as something changes
type Options = { readonly now?: () => number; readonly seed: () => number };
const SIDES = ['you', 'foe'] as const;
const other = (side: Side): Side => (side === 'you' ? 'foe' : 'you');
export type Reply = 'done' | 'late' | 'wrong'; // late: things have moved on since, which is nobody's fault

export class Ring {
  readonly #now: () => number;
  readonly #seed: () => number;
  readonly #seats = new Map<string, Seat>();
  readonly #bouts = new Map<string, Bout>(); // by player
  #asks: readonly Ask[] = [];
  #count = 0;
  constructor({ now = Date.now, seed }: Options) { [this.#now, this.#seed] = [now, seed]; }

  // ---------- who is there ----------
  #seat(name: string): Seat {
    const seat = this.#seats.get(name) ?? { seen: -Infinity, version: 1, waiting: new Set() };
    this.#seats.set(name, seat);
    return seat;
  }
  see(name: string): void { this.#seat(name).seen = this.#now(); }
  isHere(name: string): boolean {
    const seat = this.#seats.get(name);
    return seat !== undefined && (seat.waiting.size > 0 || this.#now() - seat.seen < SPANS.away);
  }
  isFighting(name: string): boolean { return this.#bouts.get(name)?.winner === null; }
  versionOf(name: string): number { return this.#seat(name).version; }
  #tell(...names: readonly string[]): void {
    for (const name of names) {
      const seat = this.#seat(name);
      seat.version += 1;
      for (const wake of seat.waiting) wake();
    }
  }
  // Until something changes for this player, or the time is up. `stop` ends it early: the page is gone.
  wait(name: string, after: number, most: number, stop: AbortSignal): Promise<void> {
    const seat = this.#seat(name);
    if (seat.version !== after) return Promise.resolve();
    return new Promise((resolve) => {
      const wake = (): void => {
        clearTimeout(timer);
        seat.waiting.delete(wake);
        if (!stop.aborted) seat.seen = this.#now();
        resolve();
      };
      const timer = setTimeout(wake, most);
      seat.waiting.add(wake);
      stop.addEventListener('abort', wake, { once: true });
    });
  }

  // ---------- what a page may ask for ----------
  // `mine` is the animal the player comes with, `theirs` the one the computer would play. Both come out of the database, never from the page.
  act(name: string, deed: Deed, mine: Champion | null, theirs: Champion | null): Reply {
    switch (deed.do) {
      case 'plan': return this.#plan(name, deed.id, deed.round, deed.plan);
      case 'leave': return this.#leave(name);
      case 'drop': return this.#drop(name);
      case 'refuse': return this.#refuse(name, deed.from);
      case 'ask': case 'computer': case 'accept': return mine === null || this.isFighting(name) ? 'wrong' : this.#meet({ player: name, animal: mine }, deed, theirs);
    }
  }
  #meet(me: Comer, deed: Extract<Deed, { readonly key: string }>, theirs: Champion | null): Reply {
    if (deed.do === 'accept') return this.#accept(me.player, deed.from, me.animal);
    if (theirs === null || deed.to === me.player) return 'wrong';
    return deed.do === 'ask' ? this.#ask(me.player, deed.to, me.animal) : this.#begin(me, { player: deed.to, animal: theirs }, true);
  }

  #ask(from: string, to: string, animal: Champion): Reply {
    if (this.#asks.some((ask) => ask.from === to && ask.to === from && ask.said === 'waiting')) return this.#accept(from, to, animal); // both want the same
    const said = this.isHere(to) && !this.isFighting(to) ? 'waiting' : 'gone';
    this.#asks = [...this.#asks.filter((ask) => ask.from !== from), { from, to, animal, since: this.#now(), said }];
    this.#tell(from, to);
    return 'done';
  }
  #open(from: string, to: string): Ask | undefined { return this.#asks.find((ask) => ask.from === from && ask.to === to && ask.said === 'waiting'); }
  #accept(name: string, from: string, animal: Champion): Reply {
    const ask = this.#open(from, name);
    if (ask === undefined || this.isFighting(from)) return 'late';
    return this.#begin({ player: from, animal: ask.animal }, { player: name, animal }, false);
  }
  #refuse(name: string, from: string): Reply {
    const ask = this.#open(from, name);
    if (ask === undefined) return 'late';
    ask.said = 'no';
    this.#tell(name, from);
    return 'done';
  }
  #drop(name: string): Reply {
    const mine = this.#asks.filter((ask) => ask.from === name);
    this.#asks = this.#asks.filter((ask) => ask.from !== name);
    this.#tell(name, ...mine.map(({ to }) => to));
    return 'done';
  }

  // ---------- the fight ----------
  #begin(you: Comer, foe: Comer, alone: boolean): Reply {
    const dice = { seed: this.#seed() };
    const place = { area: pick(dice, AREA_IDS), mutated: pick(dice, [true, false]) };
    const bout: Bout = {
      id: ++this.#count, place, dice, corners: { you: { ...you, plan: null, left: false }, foe: { ...foe, plan: null, left: alone } },
      fight: startDuel(dice, creatureOf(you.animal), creatureOf(foe.animal)), events: [], round: 0, since: this.#now(), winner: null,
    };
    const both = alone ? [you.player] : [you.player, foe.player];
    for (const name of both) this.#bouts.set(name, bout);
    const [mine, rest] = [this.#asks.filter(({ from, to }) => both.includes(from) || both.includes(to)), this.#asks.filter(({ from, to }) => !both.includes(from) && !both.includes(to))];
    this.#asks = [...rest, ...mine.filter(({ from, to }) => !both.includes(from) && both.includes(to)).map((ask) => Object.assign(ask, { said: 'gone' as const }))]; // whoever else had asked hears that they are taken
    this.#tell(...both, ...mine.flatMap(({ from, to }) => [from, to]).filter((name) => !both.includes(name)));
    return 'done';
  }
  #sideOf(bout: Bout, name: string): Side { return bout.corners.you.player === name ? 'you' : 'foe'; }
  #plan(name: string, id: number, round: number, plan: Plan): Reply {
    const bout = this.#bouts.get(name);
    if (bout?.id !== id || bout.round !== round || bout.winner !== null) return 'late';
    const side = this.#sideOf(bout, name);
    const corner = bout.corners[side];
    if (corner.plan !== null) return 'late'; // no second thoughts, or a page could look first
    if (!mayPlay(bout.fight, side, plan)) return 'wrong';
    corner.plan = plan;
    if (!this.#advance(bout)) this.#hear(bout);
    return 'done';
  }
  #hear({ corners }: Bout): void { this.#tell(...SIDES.map((side) => corners[side]).filter(({ left }) => !left).map(({ player }) => player)); }
  #leave(name: string): Reply {
    const bout = this.#bouts.get(name);
    if (bout === undefined) return 'late';
    this.#bouts.delete(name);
    bout.corners[this.#sideOf(bout, name)].left = true;
    this.#tell(name);
    if (!this.#advance(bout)) this.#hear(bout);
    return 'done';
  }
  #isComputer({ player, left }: Corner): boolean { return left || !this.isHere(player); }
  // Plays the round if both sides have a plan, or the computer may make one. Says whether it did.
  #advance(bout: Bout): boolean {
    const { corners, dice } = bout;
    const late = this.#now() - bout.since >= SPANS.turn;
    const isReady = (side: Side): boolean => corners[side].plan !== null || late || this.#isComputer(corners[side]);
    if (bout.winner !== null || !SIDES.every(isReady) || SIDES.every((side) => this.#isComputer(corners[side]))) return false;
    const plans = { you: corners.you.plan ?? standIn(dice, bout.fight, 'you'), foe: corners.foe.plan ?? standIn(dice, bout.fight, 'foe') };
    const { fight, events } = playRound(dice, bout.fight, plans);
    Object.assign(bout, { fight, events, round: bout.round + 1, since: this.#now(), winner: winnerOf(fight) });
    for (const side of SIDES) corners[side].plan = null;
    this.#hear(bout);
    return true;
  }

  // Once a second or so: whoever is late, gone or silent.
  tick(): void {
    const now = this.#now();
    const silent = this.#asks.filter((ask) => ask.said === 'waiting' && (now - ask.since >= SPANS.answer || !this.isHere(ask.to)));
    for (const ask of silent) {
      ask.said = now - ask.since >= SPANS.answer ? 'silent' : 'gone';
      this.#tell(ask.from, ask.to);
    }
    this.#asks = this.#asks.filter(({ from }) => this.isHere(from));
    for (const bout of new Set(this.#bouts.values())) {
      this.#advance(bout);
      if (now - bout.since >= SPANS.over) for (const side of SIDES) this.#clear(bout, side);
    }
  }
  #clear(bout: Bout, side: Side): void {
    const { player } = bout.corners[side];
    if (this.#bouts.get(player) !== bout) return;
    this.#bouts.delete(player);
    this.#tell(player);
  }

  // ---------- what a page gets to see ----------
  view(name: string): Live {
    const bout = this.#bouts.get(name);
    const asking = this.#asks.find(({ from }) => from === name);
    const asked = this.#asks.find(({ to, said }) => to === name && said === 'waiting');
    return {
      version: this.versionOf(name), asked: asked === undefined ? null : { from: asked.from }, asking: asking === undefined ? null : { to: asking.to, said: asking.said },
      match: bout === undefined ? null : this.#match(bout, this.#sideOf(bout, name)),
    };
  }
  #match({ id, round, place, corners, fight, events, since, winner }: Bout, side: Side): Match {
    const [mine, theirs] = [corners[side], corners[other(side)]];
    const who = (corner: Corner) => ({ player: corner.player, animal: corner.animal.name, level: corner.animal.level, computer: this.#isComputer(corner) });
    const relative = winner === side ? 'you' : 'foe';
    return {
      id, round, place, sides: { you: who(mine), foe: who(theirs) }, chosen: { you: mine.plan !== null, foe: theirs.plan !== null },
      left: Math.max(0, Math.ceil((since + SPANS.turn - this.#now()) / 1000)), winner: winner === null ? null : relative,
      ...(side === 'you' ? { fight, events } : { fight: mirror(fight), events: events.map(mirrorEvent) }),
    };
  }
}
