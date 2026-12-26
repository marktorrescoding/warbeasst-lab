import { RULES } from './balance.ts';
import { movesOf, perk } from './creature.ts';
import type { Fight, Fighter, Side, Table } from './fight.ts';
import { PARTS } from './moves.ts';
import type { FullMove, MoveId, Part, Status } from './moves.ts';
import { STATS } from './species.ts';

// What can be done to a fighter, one small change at a time.
export const other = (side: Side): Side => (side === 'you' ? 'foe' : 'you');
export const over = ({ you, foe }: Fight): boolean => you.hp <= 0 || foe.hp <= 0;
export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
export const snap = ({ fight, imagined }: Table) => ({ after: imagined === true ? fight : structuredClone(fight) }); // nobody watches an imagined turn

export const addCharge = (me: Fighter, by: number): void => {
  for (const id of movesOf(me.creature)) me.charge[id] = clamp(me.charge[id] + by, 1, RULES.full);
};

// A thief takes one charge from their most charged move for its own least charged one. Where two are level it picks attacks first.
// A move already used this turn starts over at the end of it, so nothing is taken from it or given to it. Says which moves it was, for whoever tells about it.
const LOOT: readonly MoveId[] = ['special', 'bite', 'leg', 'body', 'guard', 'call'];
type Loot = { readonly from: MoveId | null; readonly to: MoveId | null };
const lootOf = ({ creature }: Fighter, not: MoveId | null): MoveId[] => { const own = new Set(movesOf(creature)); return LOOT.filter((id) => own.has(id) && id !== not); };
export const steal = (me: Fighter, them: Fighter, used: { readonly mine: MoveId; readonly theirs: MoveId | null }): Loot => {
  const [from] = lootOf(them, used.theirs).filter((id) => them.charge[id] > 1).toSorted((a, b) => them.charge[b] - them.charge[a]);
  const [to] = lootOf(me, used.mine).filter((id) => me.charge[id] < RULES.full).toSorted((a, b) => me.charge[a] - me.charge[b]);
  if (from === undefined) return { from: null, to: null };
  them.charge[from] -= 1;
  if (to !== undefined) me.charge[to] += 1;
  return { from, to: to ?? null };
};

// Hurt it badly enough and it stops being sleepy.
const wake = (me: Fighter): void => {
  if (me.awake || perk(me.creature, 'rude awakening') === 0) return;
  me.awake = true;
  addCharge(me, RULES.full);
  me.sneak = RULES.rude;
};

// Says whether a Last Stand saved it. That is told after the blow that caused it, by `stand`.
export const lose = (table: Table, side: Side, amount: number): boolean => {
  const me = table.fight[side];
  me.hp = Math.max(0, me.hp - amount);
  if (me.hp > 0 && me.hp <= 0.5) wake(me);
  if (me.hp > 0 || me.last === 0) return false;
  me.hp = 0.01;
  return true;
};

export const stand = (table: Table, side: Side): void => {
  const me = table.fight[side];
  me.last -= 1;
  table.events.push({ kind: 'last', on: side, ...snap(table) });
};

export const harm = (table: Table, on: Side, from: 'bleed' | 'poison' | 'thorns', amount: number): void => {
  if (amount <= 0 || over(table.fight)) return;
  const saved = lose(table, on, amount);
  table.events.push({ kind: 'harm', on, from, ...snap(table) });
  if (saved) stand(table, on);
};

export const afflict = (table: Table, on: Side, status: Status): void => {
  const them = table.fight[on];
  if (them.hp <= 0 || perk(them.creature, `no ${status}`) > 0) return;
  them.status[status] = RULES.lastsFor[status];
  table.events.push({ kind: 'status', on, status, ...snap(table) });
};

// Moods stop at a limit; a loudmouth's calls push twice as hard and twice as far.
export const shift = (me: Fighter, by: FullMove['sap'], times = 1): void => {
  for (const name of STATS) {
    const far = RULES.shift * times;
    if (by[name] !== undefined) me.mods[name] = clamp(me.mods[name] + by[name] * times, -Math.max(far, -me.mods[name]), Math.max(far, me.mods[name]));
  }
};

const aloof = (them: Fighter, part: Part): boolean => part === 'head' && them.parts.legs > 0 && perk(them.creature, 'high horse') > 0;
export const breakable = (them: Fighter, part: Part): boolean => part !== 'body' && !aloof(them, part) && perk(them.creature, `firm ${part}`) === 0;
export const crack = (them: Fighter, part: Part, amount: number): void => {
  if (!breakable(them, part)) return;
  const left = Math.max(0, them.parts[part] - amount * RULES.part);
  // The antlers take the blow that would break it, once a fight: the part stays as it was.
  if (left === 0 && them.parts[part] > 0 && !them.shed && perk(them.creature, 'shed') > 0) them.shed = true;
  else them.parts[part] = left;
};

export const brokenParts = (them: Fighter): number => PARTS.filter((part) => them.parts[part] === 0).length;
// The ones that healing helps. A broken one needs mending.
export const hurtParts = ({ parts }: Fighter): Part[] => PARTS.filter((part) => parts[part] > 0 && parts[part] < 1);
export const heal = (me: Fighter, amount: number): void => { if (me.hp > 0) me.hp = Math.min(1, me.hp + amount); };
// A rest gives back the same share of health and of every hurt part.
export const recuperate = (me: Fighter, amount: number): void => {
  heal(me, amount);
  for (const part of hurtParts(me)) me.parts[part] = Math.min(1, me.parts[part] + amount);
};

// A camel lives off its hump once it is badly hurt.
export const drink = (me: Fighter): void => {
  if (me.drank || me.hp <= 0 || me.hp >= 0.5 || perk(me.creature, 'hump') === 0) return;
  heal(me, RULES.hump);
  me.drank = true;
};
