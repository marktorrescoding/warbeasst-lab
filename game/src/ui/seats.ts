import type { Game } from '../rules/game.ts';
import { enter, forget, keep, readPlayers, rename, savedOf, writePlayers } from './players.ts';
import type { Players } from './players.ts';
import type { Records } from './records.ts';
import { isOutdated, NOTHING } from './save.ts';
import type { poolAfter, Saved } from './save.ts';
import { seatedAs } from './seating.ts';
import { recall, remember } from './store.ts';
import type { Seated } from './widgets.ts';

// Who plays in this browser, and their games. It always starts from what is stored, so two open tabs cannot wipe out each other's players.
const KEY = 'dogwolfshittyboy-players';
const NAMELESS = 'dogwolfshittyboy-game'; // where the game was kept before there were names

export const fresh = (): Saved => ({ seed: Date.now() % 2147483647, before: NOTHING, picks: [] });
const players = (): Players => readPlayers(recall(KEY) ?? '');
const write = (all: Players): void => { remember(KEY, writePlayers(all)); };
export const names = (): string[] => players().map(({ name }) => name);
// The first few of them, with their animals.
export const seatsOf = (most: number): Readonly<Record<string, Seated>> => Object.fromEntries(players().slice(0, most).map(({ name, save }) => [name, seatedAs(save)]));

// isNew: this name has never played here, and has no game from before there were names either.
export const seat = (name: string): { readonly saved: Saved; readonly outdated: boolean; readonly isNew: boolean } => {
  const seated = enter(players(), name, recall(NAMELESS) ?? '');
  return { saved: savedOf(seated) ?? fresh(), outdated: isOutdated(seated[0]?.save ?? ''), isNew: (seated[0]?.save ?? '') === '' };
};
export const store = (name: string, { saved, game, records, pool }: { readonly saved: Saved; readonly game: Game; readonly records: Records; readonly pool: ReturnType<typeof poolAfter> }): void => {
  write(keep(enter(players(), name, ''), saved, game, records, pool));
};
// The save of one player as it is stored, and a different one in its place.
export const saveOf = (name: string): string => players().find((player) => player.name === name)?.save ?? '';
export const replace = (name: string, save: string): void => { write(players().map((player) => (player.name === name ? { name, save } : player))); };
export const reseat = (from: string, to: string): void => { write(rename(players(), from, to)); };
// Nothing is left of whoever goes, not even a game from before there were names.
export const unseat = (name: string): void => {
  write(forget(players(), name));
  remember(NAMELESS, '');
};
