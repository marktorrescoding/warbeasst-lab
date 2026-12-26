import type { Game } from '../rules/game.ts';
import type { Records } from './records.ts';
import { read, write } from './save.ts';
import type { poolAfter, Saved } from './save.ts';

// Everyone who plays in this browser, whoever played last first. There is no password. Nothing leaves the browser, unless the page was built with a server for the saves (cloud.ts).
type Player = { readonly name: string; readonly save: string };
export type Players = readonly Player[];

// One line each: the name, a colon, the save. A name can only hold what the lettering can draw, so it never holds a colon.
export const NAME_ROOM = 12;
export const tidy = (typed: string): string =>
  typed.normalize('NFD').toLowerCase().replaceAll(/[^a-z0-9' -]/g, '').replaceAll(/\s+/g, ' ').trim().slice(0, NAME_ROOM).trim();

export const writePlayers = (players: Players): string => players.map(({ name, save }) => `${name}:${save}`).join('\n');
export const readPlayers = (text: string): Players =>
  text.split('\n').flatMap((line) => {
    const [name = '', save = ''] = line.split(':');
    return name === '' || tidy(name) !== name ? [] : [{ name, save }];
  });

// Coming back finds your own game; a new name starts with nothing, except the first ever, who gets the game from before there were names.
export const enter = (players: Players, name: string, unclaimed: string): Players => {
  const known = players.find((player) => player.name === name);
  return [known ?? { name, save: players.length === 0 ? unclaimed : '' }, ...players.filter((player) => player.name !== name)];
};
// A new name must be somebody new. The game stays with the player.
const isFree = (players: Players, name: string): boolean => name !== '' && !players.some((player) => player.name === name);
export const rename = (players: Players, from: string, to: string): Players =>
  (isFree(players, to) ? players.map((player) => (player.name === from ? { ...player, name: to } : player)) : players);
export const forget = (players: Players, name: string): Players => players.filter((player) => player.name !== name);
export const keep = ([now, ...others]: Players, saved: Saved, game: Pick<Game, 'mixing' | 'found' | 'grave' | 'scene'>, records: Records, pool: ReturnType<typeof poolAfter> = []): Players => (now === undefined ? [] : [{ name: now.name, save: write(saved, game, records, pool) }, ...others]);
export const savedOf = ([now]: Players): Saved | null => read(now?.save ?? '');
