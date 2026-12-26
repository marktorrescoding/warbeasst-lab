import type { Fight, FightEvent, Plan, Side } from '../rules/fight.ts';
import type { AreaId } from '../rules/species.ts';
import type { Champion } from './champion.ts';

// What the page and the server say to each other about fights between players. Always from the side of whoever asks: `you` is them.
type Place = { readonly area: AreaId; readonly mutated: boolean };
type Who = { readonly player: string; readonly animal: string; readonly level: number; readonly computer: boolean }; // animal: what its player calls it, or nothing. computer: it plays in place of the player now
export type Match = {
  readonly id: number; readonly round: number; readonly place: Place;
  readonly sides: Readonly<Record<Side, Who>>;
  readonly fight: Fight;
  readonly events: readonly FightEvent[]; // what happened in the round before this one
  readonly chosen: Readonly<Record<Side, boolean>>; // who has made a plan for this round
  readonly left: number; // seconds until the computer chooses for whoever has not
  readonly winner: Side | null;
};
export type Said = 'waiting' | 'no' | 'silent' | 'gone'; // gone: they left, or are in another fight
export type Live = {
  readonly version: number;
  readonly asked: { readonly from: string } | null; // somebody wants to fight you
  readonly asking: { readonly to: string; readonly said: Said } | null; // you want to fight somebody
  readonly match: Match | null;
};
export type Rival = { readonly name: string; readonly here: 'here' | 'away' | 'fighting'; readonly animal: Champion };
export type Stable = { readonly mine: readonly Champion[]; readonly rivals: readonly Rival[] };
export type Deed =
  | { readonly do: 'ask'; readonly to: string; readonly key: string } // key: of the animal you come with
  | { readonly do: 'computer'; readonly to: string; readonly key: string } // the computer plays their animal, right away
  | { readonly do: 'accept'; readonly from: string; readonly key: string }
  | { readonly do: 'refuse'; readonly from: string }
  | { readonly do: 'drop' } // no longer ask
  | { readonly do: 'plan'; readonly id: number; readonly round: number; readonly plan: Plan }
  | { readonly do: 'leave' };
