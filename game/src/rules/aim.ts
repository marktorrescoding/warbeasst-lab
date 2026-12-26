import { RULES } from './balance.ts';
import { moveAt, perk } from './creature.ts';
import type { Fight, Fighter, Plan, Side } from './fight.ts';
import { concentrate } from './focus.ts';
import { stat } from './force.ts';
import type { FullMove, MoveId } from './moves.ts';
import { roll } from './rng.ts';
import type { Dice } from './rng.ts';
import { clamp, other } from './wounds.ts';

// Whether a blow lands, and whether it lands well.
// Hiding again straight away works half as well each time.
const fresh = (me: Fighter): number => RULES.tired ** Math.max(0, me.stale - 1);

// Stripes are no use against echolocation.
const finds = (me: Fighter): boolean => perk(me.creature, 'finds') > 0;

const baffled = (me: Fighter, them: Fighter): boolean => perk(them.creature, 'baffling') > 0 && !finds(me);
// Whether it may choose where a move lands. If not, it lands on the body.
export const canAim = (me: Fighter, them: Fighter, id: MoveId): boolean => {
  const move = moveAt(me, id);
  return move !== null && move.power > 0 && move.wide === 0 && me.status.blind === 0 && !baffled(me, them);
};

// However fast it runs, a slow enemy still gets its chances.
const outrun = (me: Fighter, them: Fighter): number => perk(them.creature, 'outrun') * clamp(RULES.outrun.step * (stat(them, 'speed') - stat(me, 'speed')), 0, RULES.outrun.most);

// Darting about is no use against echolocation.
const darting = (me: Fighter, them: Fighter): number => (finds(me) ? 0 : RULES.elusive * perk(them.creature, 'elusive'));

// Senses against dodge, before any limit: what is over the limit is not wasted, it is luck.
const aimOf = (me: Fighter, them: Fighter, id: MoveId): number => RULES.aim[id] + RULES.aimStep * (stat(me, 'senses') - stat(them, 'dodge')) - outrun(me, them) - darting(me, them);
const luckOf = (me: Fighter, them: Fighter, id: MoveId): number => {
  if (baffled(me, them)) return 0;
  if (me.edge) return 1;
  if (me.status.blind > 0) return 0;
  return Math.min(RULES.luckMost, RULES.luck + RULES.keen * stat(me, 'senses') + RULES.insight * perk(me.creature, 'lucky') + Math.max(0, aimOf(me, them, id) - 1));
};

// A move that ignores dodge: by its own nature, or a reaper's at full charge.
const surely = (me: Fighter, id: MoveId, move: FullMove): boolean => move.sure > 0 || (perk(me.creature, 'reaper') > 0 && me.charge[id] === RULES.full);

// The chance a blow lands on an animal in the open.
export const chanceOf = (me: Fighter, them: Fighter, id: MoveId, move: FullMove): number => {
  if (me.sneak > 1 || me.edge) return 1;
  if (surely(me, id, move)) return 1;
  if (perk(me.creature, 'trail') > 0 && them.status.bleed > 0) return me.status.blind > 0 ? 0.5 : 1;
  const extra = me.charge[id] === RULES.full ? RULES.fullAim : 0;
  const sharp = clamp(aimOf(me, them, id) + extra, 0, 1) * (1 - RULES.slip * perk(them.creature, `slip ${id}`));
  return Math.max(RULES.leastHit, sharp) * (me.status.blind > 0 ? 0.5 : 1);
};
export const hits = (dice: Dice, me: Fighter, them: Fighter, id: MoveId, move: FullMove): boolean => {
  if (them.stance === 'hidden' && roll(dice) < fresh(them)) return false;
  return roll(dice) < chanceOf(me, them, id, move);
};
export const isCritical = (dice: Dice, me: Fighter, them: Fighter, id: MoveId): boolean => roll(dice) < luckOf(me, them, id);

// What a card may promise, focus and all: the chance to hit, and the chance that a hit is critical. A move that strikes nobody promises nothing.
export const oddsOf = (fight: Fight, by: Side, { move: id, focus }: Plan): { readonly hit: number; readonly critical: number } | null => {
  const [me, them] = [structuredClone(fight[by]), fight[other(by)]];
  if (focus) concentrate(me, id);
  const move = moveAt(me, id);
  if (move === null || move.power === 0) return null;
  return { hit: chanceOf(me, them, id, move), critical: luckOf(me, them, id) };
};
