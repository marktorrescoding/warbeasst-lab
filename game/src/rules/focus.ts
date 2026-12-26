import { RULES } from './balance.ts';
import { perk } from './creature.ts';
import type { Fighter } from './fight.ts';
import type { MoveId } from './moves.ts';
import { heal } from './wounds.ts';

// A minotaur pays in blood instead of focus, as often as it dares.
const bleeds = (me: Fighter): boolean => perk(me.creature, 'blood focus') > 0;
const ATTACKS: ReadonlySet<MoveId> = new Set(['bite', 'leg', 'body', 'special']);
// A guard takes no focus (Nick).
export const canFocus = (me: Fighter, move: MoveId): boolean => (bleeds(me) ? me.hp > RULES.blood && ATTACKS.has(move) : me.focus > 0 && move !== 'guard');

export const concentrate = (me: Fighter, move: MoveId): void => {
  if (bleeds(me)) {
    me.hp -= RULES.blood;
    me.status.rage = RULES.lastsFor.rage;
  } else me.focus -= 1;
  heal(me, RULES.praise * perk(me.creature, 'good boy'));
  me.charge[move] = bleeds(me) ? RULES.full : Math.min(RULES.full, me.charge[move] + RULES.focusCharge + perk(me.creature, 'good boy'));
};
