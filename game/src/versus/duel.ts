import { RULES } from '../rules/balance.ts';
import { perk } from '../rules/creature.ts';
import type { Creature } from '../rules/creature.ts';
import { begin, fighter, rehearse, takeTurn } from '../rules/fight.ts';
import type { Fight, FightEvent, Fighter, Intent, Plan, Side } from '../rules/fight.ts';
import { concentrate } from '../rules/focus.ts';
import { foresight } from '../rules/foresight.ts';
import { fightPlans } from '../rules/game.ts';
import { isCalm, scheme, worst } from '../rules/mind.ts';
import { roll } from '../rules/rng.ts';
import type { Dice } from '../rules/rng.ts';
import { other } from '../rules/wounds.ts';

// A fight between two players. The rules know only `you` and an enemy that has made its plan, so one player takes each part, and everything the rules do for `you` alone is done here for the other one too.
// Nobody sees a plan before both have one: this stands in its place.
const HIDDEN: Intent = { move: 'bite', shown: 'bite', aim: 'body', focus: false };
export type Plans = Readonly<Record<Side, Plan>>;

// Full health, whatever the run did to it. Nobody plays dead or comes home for another life here, so a cat gets the one last stand everybody else has. (P)
export const entrant = (creature: Creature): Fighter => {
  const me = fighter(structuredClone(creature), 'player');
  return { ...me, ruse: 0, last: Math.max(1, me.last) };
};

// The same fight, seen by the other one.
export const mirror = (fight: Fight): Fight => ({ ...fight, you: fight.foe, foe: fight.you, first: other(fight.first), intent: HIDDEN });
export const mirrorEvent = (event: FightEvent): FightEvent => {
  const after = mirror(event.after);
  switch (event.kind) {
    case 'move': return { ...event, after, by: other(event.by) };
    case 'status': return { ...event, after, on: other(event.on) };
    case 'harm': return { ...event, after, on: other(event.on) };
    case 'last': return { ...event, after, on: other(event.on) };
    case 'left': case 'ruse': case 'life': return { ...event, after }; // these never happen here
  }
};
const veiled = (event: FightEvent): FightEvent => ({ ...event, after: { ...event.after, intent: HIDDEN } });

// What only `you` do to an enemy as a fight begins.
const surprise = (by: Fighter, them: Fighter): void => {
  if (perk(by.creature, 'unseen') > 0 && perk(them.creature, 'no stun') === 0) them.status.stun = 1;
  if (perk(by.creature, 'devil horns') > 0 && perk(them.creature, 'no fear') === 0) them.status.fear = RULES.horned;
};
export const startDuel = (dice: Dice, you: Creature, foe: Creature): Fight => {
  const fight = begin(dice, entrant(you), entrant(foe));
  surprise(fight.foe, fight.you);
  return { ...fight, intent: HIDDEN };
};

// The rules let `you` go first when both are as fast, so a coin says each turn who that is. An enemy capybara would not lift a paw, so a capybara is always `you`.
const isTurned = (dice: Dice, { you, foe }: Fight): boolean => {
  const coin = roll(dice) < 0.5;
  return isCalm(you) === isCalm(foe) ? coin : isCalm(foe);
};
export const playRound = (dice: Dice, before: Fight, plans: Plans): { readonly fight: Fight; readonly events: readonly FightEvent[] } => {
  const turned = isTurned(dice, before);
  const fight = structuredClone(turned ? mirror(before) : before);
  const [mine, theirs] = turned ? [plans.foe, plans.you] : [plans.you, plans.foe];
  if (theirs.focus) concentrate(fight.foe, theirs.move); // the rules do this for `you` alone
  fight.intent = { ...theirs, shown: theirs.move };
  const events = takeTurn(dice, fight, mine);
  return turned ? { fight: mirror(fight), events: events.map(mirrorEvent) } : { fight: { ...fight, intent: HIDDEN }, events: events.map(veiled) };
};

const viewOf = (fight: Fight, side: Side): Fight => (side === 'you' ? fight : mirror(fight));
export const mayPlay = (fight: Fight, side: Side, { move, aim, focus }: Plan): boolean =>
  fightPlans(viewOf(fight, side)).some((plan) => plan.move === move && plan.aim === aim && plan.focus === focus);

// The computer in place of a player who is not there. It thinks like a boss, whoever the animal is; a capybara, which would only ever guard, takes its best blow. (P)
export const standIn = (dice: Dice, fight: Fight, side: Side): Plan => {
  const { you: them, foe } = viewOf(fight, other(side));
  const me: Fighter = { ...foe, rank: 'boss' };
  if (isCalm(me)) return { move: worst(me, them).id, aim: 'body', focus: false };
  const { move, aim } = scheme(dice, me, them, foresight(dice, { ...fight, you: them, foe: me }, rehearse));
  return { move, aim, focus: false };
};

export const winnerOf = ({ you, foe }: Fight): Side | null => {
  if (you.hp > 0 && foe.hp > 0) return null;
  return you.hp > 0 ? 'you' : 'foe';
};
