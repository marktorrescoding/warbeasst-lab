import type { Plan } from '../game/src/rules/fight.ts';
import { MOVES, PARTS } from '../game/src/rules/moves.ts';
import { tidy } from '../game/src/ui/players.ts';
import { read } from '../game/src/ui/save.ts';
import type { Deed } from '../game/src/versus/wire.ts';
import { isPassword } from './gate.ts';
import type { Sent } from './store.ts';

// What a page may say, and nothing else: whatever does not fit is null.
export type Fields = Readonly<Record<string, unknown>>;
export const LONGEST_SAVE = 200_000;
export const parsed = (body: string): Fields => {
  try {
    const value: unknown = JSON.parse(body);
    return typeof value === 'object' && value !== null ? { ...value } : {};
  } catch {
    return {};
  }
};
export const nameFrom = (value: unknown): string | null => (typeof value === 'string' && value !== '' && tidy(value) === value ? value : null);
// Only what the game itself can read, in the letters it writes.
export const saveFrom = (save: unknown): string | null => (typeof save === 'string' && save.length <= LONGEST_SAVE && /^\d+-\d+ [\w ,./|-]+$/.test(save) && read(save) !== null ? save : null);
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
export const sentFrom = ({ save: text, built, revision, mark }: Fields): Sent | null => {
  const save = saveFrom(text);
  const isMark = typeof mark === 'string' && /^[a-z0-9]{1,12}$/.test(mark);
  return save !== null && isCount(built) && isCount(revision) && revision < 2 ** 31 - 1 && isMark ? { save, built, revision, mark } : null;
};
export type Entry = { readonly name: string; readonly password: string; readonly isNew: boolean };
export const entryFrom = ({ name: called, password, isNew }: Fields): Entry | null => {
  const name = nameFrom(called);
  return name !== null && isPassword(password) ? { name, password, isNew: isNew === true } : null;
};
export const keyFrom = (key: unknown): string | null => (typeof key === 'string' && /^-?\d{1,16}$/.test(key) ? key : null);

const planFrom = (value: unknown): Plan | null => {
  const said: Fields = typeof value === 'object' && value !== null ? { ...value } : {};
  const { move: id, aim: at, focus } = said;
  const [move, aim] = [MOVES.find((each) => each === id), PARTS.find((each) => each === at)];
  return move !== undefined && aim !== undefined && typeof focus === 'boolean' ? { move, aim, focus } : null;
};
type Read = (said: Fields) => Deed | null;
const withKey = (key: unknown, who: unknown, make: (name: string, key: string) => Deed): Deed | null => {
  const [name, found] = [nameFrom(who), keyFrom(key)];
  return name === null || found === null ? null : make(name, found);
};
const DEEDS: Readonly<Record<Deed['do'], Read>> = {
  leave: () => ({ do: 'leave' }),
  drop: () => ({ do: 'drop' }),
  refuse: ({ from: who }) => { const from = nameFrom(who); return from === null ? null : { do: 'refuse', from }; },
  accept: ({ from: who, key: id }) => withKey(id, who, (from, key) => ({ do: 'accept', from, key })),
  ask: ({ to: who, key: id }) => withKey(id, who, (to, key) => ({ do: 'ask', to, key })),
  computer: ({ to: who, key: id }) => withKey(id, who, (to, key) => ({ do: 'computer', to, key })),
  plan: ({ id, round, plan: made }) => { const plan = planFrom(made); return isCount(id) && isCount(round) && plan !== null ? { do: 'plan', id, round, plan } : null; },
};
export const deedFrom = (said: Fields): Deed | null => Object.entries(DEEDS).find(([verb]) => verb === said['do'])?.[1](said) ?? null;
