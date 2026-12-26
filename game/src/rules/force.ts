import { RULES } from './balance.ts';
import { isPure, levelOf, moveAt, moveOf, perk, SOURCE, statOf } from './creature.ts';
import type { Blow, Fight, Fighter, Plan, Side } from './fight.ts';
import { concentrate } from './focus.ts';
import type { FullMove, MoveId, Part } from './moves.ts';
import { roll } from './rng.ts';
import type { Dice } from './rng.ts';
import type { Stat } from './species.ts';
import { other } from './wounds.ts';

// How hard a blow lands: the numbers behind every attack, and behind what its card promises.
// A part works as well as ever until it breaks (Nick). Then it is worth half, and three quarters to a juggernaut.
const injury = (me: Fighter, part: Part): number => (me.parts[part] > 0 ? 1 : RULES.broken + (1 - RULES.broken) * RULES.regrow * perk(me.creature, 'unstoppable'));
const unhurt = (me: Fighter, name: Stat): number => Math.max(0, statOf(me.creature, name) + me.mods[name]);
export const stat = (me: Fighter, name: Stat): number => unhurt(me, name) * injury(me, SOURCE[name]);
// An attack made with a broken part is halved once and not twice: a bite does not feel the attack its broken head lost, and a kick does (Nick: 50%).
const attackBehind = (me: Fighter, { part }: FullMove): number => (part === SOURCE.attack ? unhurt : stat)(me, 'attack');

// Bosses hit harder as the game goes on: purebreds first, then the crossed ones, and the very last one hardest.
const fury = ({ rank, creature }: Fighter): keyof typeof RULES.fierce => {
  if (rank !== 'boss') return rank;
  if (creature.secret !== null) return 'last';
  return isPure(creature.genome) ? 'boss' : 'mutant';
};

// What the charge and the level of a move make of it.
const charged = (charge: number): number => RULES.chargeBase + RULES.chargeStep * charge;
const trained = ({ creature }: Fighter, id: MoveId): number => 1 + RULES.level * (levelOf(creature, id) - 1);

// How hard it hits: everything that is up to the attacker, and nothing about the enemy.
export const might = (me: Fighter, id: MoveId, move: FullMove): number => {
  const charge = me.charge[id];
  const ready = charged(charge) * (1 + RULES.reaper * perk(me.creature, 'reaper') * Number(charge === RULES.full));
  const proud = RULES.ego * perk(me.creature, 'big ego') * Number(me.hp > RULES.humbled);
  const stilts = 1 + RULES.stilts * perk(me.creature, 'high horse') * Number(id === 'leg');
  const steps = RULES.sore.below.filter((share) => me.hp < share).length;
  const sore = 1 + perk(me.creature, 'sore') * (RULES.sore.step * steps);
  const eager = 1 + RULES.patience * perk(me.creature, 'patient') * me.waited;
  const mood = (1 + proud) * stilts * eager * sore * (1 + move.healthy * me.hp);
  const skill = trained(me, id) * injury(me, move.part) * (me.status.rage > 0 ? RULES.rage : 1);
  return (RULES.hit * RULES.fierce[fury(me)] * move.power * ready * mood * skill * (RULES.base + attackBehind(me, move)));
};

// Damage to a body with nothing in the way: share of the target's health.
export const strength = (me: Fighter, them: Fighter, id: MoveId, move: FullMove): number => {
  const armor = RULES.base + stat(them, 'defense') * (1 - move.raw);
  const bulk = ((RULES.base + stat(them, 'health')) / (RULES.base + 3)) * RULES.tough[them.rank];
  return (might(me, id, move) * (1 + move.finish * (1 - them.hp)) * (1 + move.easy * Number(them.hp < 0.5))) / armor / bulk;
};

const haste = (me: Fighter, id: MoveId): number => (moveOf(me.creature, id)?.haste ?? 0) * 100 + stat(me, 'speed');
export const goesFirst = ({ you, foe }: Fight, yours: MoveId, theirs: MoveId): Side => (haste(you, yours) >= haste(foe, theirs) ? 'you' : 'foe');

// Bonuses that depend on the moment rather than on the two animals' numbers.
const moment = (fight: Fight, { by, plan: { aim }, move }: Blow): number => {
  const [{ creature: me, sneak, streak }, them] = [fight[by], fight[other(by)]];
  const opening = 1 + move.opening * (1 - them.parts[aim]);
  const ambush = 1 + Number(fight.turn === 0) * RULES.ambush * perk(me, 'ambush');
  const underdog = 1 + RULES.underdog * perk(me, 'underdog') * Number(statOf(them.creature, 'health') > statOf(me, 'health'));
  const herd = 1 + RULES.herd * streak * perk(me, 'stampede');
  const bolt = 1 + RULES.bolt * perk(me, 'bolt') * Number(fight.first === by);
  return opening * ambush * sneak * herd * bolt * underdog;
};

// What a blow does if it lands and `through` of it gets past a guard: the force of it, and the health it takes.
export const weight = (fight: Fight, blow: Blow, through = 1): { force: number; damage: number } => {
  const { by, plan: { move: id, aim }, move } = blow;
  const me = fight[by];
  const force = strength(me, fight[other(by)], id, move) * moment(fight, blow) * through;
  return { force, damage: aim === 'body' ? force : force * (RULES.aimed + (1 - RULES.aimed) * perk(me.creature, 'true aim')) };
};

// No two blows are quite alike. One roll for each that lands, around the average that every other sum here is about.
const spread = (share: number): number => share / ((RULES.spread.least + RULES.spread.most) / 2);
export const luckyForce = (dice: Dice): number => spread(RULES.spread.least + (RULES.spread.most - RULES.spread.least) * roll(dice));

// The share of the enemy's health a plan takes on average if it lands on an open enemy, focus and all.
export const forecast = (fight: Fight, plan: Plan): number => {
  const move = moveOf(fight.you.creature, plan.move);
  if (move === null || move.power === 0) return 0;
  const dream = structuredClone(fight);
  if (plan.focus) concentrate(dream.you, plan.move);
  dream.first = goesFirst(dream, plan.move, fight.intent.shown); // no more than its stance gives away
  return weight(dream, { by: 'you', plan, move: moveAt(dream.you, plan.move) ?? move }).damage;
};
// And the least and the most it can take, short of a critical hit. A move that strikes nobody promises nothing.
export const rangeOf = (fight: Fight, plan: Plan): { readonly least: number; readonly most: number } | null => {
  const average = forecast(fight, plan);
  return average === 0 ? null : { least: average * spread(RULES.spread.least), most: average * spread(RULES.spread.most) };
};

// The power of a move by itself, whoever uses it on whoever: its level and its charge count, focus and all. A first bite at the start of a fight is 100.
export const powerOf = (me: Fighter, { move: id, focus }: Plan): number | null => {
  const move = moveOf(me.creature, id);
  if (move === null || move.power === 0) return null;
  const dream = structuredClone(me);
  if (focus) concentrate(dream, id);
  return Math.round((100 * (moveAt(dream, id) ?? move).power * trained(me, id) * charged(dream.charge[id])) / charged(RULES.start));
};
