import { canAim, chanceOf } from './aim.ts';
import { RULES } from './balance.ts';
import { ATTACKS, inflicts, isPure, moveAt, moveOf, movesOf, perk, ripeOf } from './creature.ts';
import type { Fighter, Intent } from './fight.ts';
import { stat, strength } from './force.ts';
import { PARTS } from './moves.ts';
import type { FullMove, MoveId, Part } from './moves.ts';
import { pick, roll } from './rng.ts';
import type { Dice } from './rng.ts';
import { CALM, STATS } from './species.ts';
import { breakable } from './wounds.ts';

// How the computer's animals choose.
export const usable = (me: Fighter): MoveId[] => movesOf(me.creature).filter((id) => {
  if (id === 'special') return me.charge.special >= RULES.specialCharge && !(me.spent && moveOf(me.creature, id)?.once === 1);
  return id !== 'guard' || me.status.rage === 0;
});

// How clever it is: a step for each kind of enemy, and what that step can do.
type Wits = (typeof RULES.wits)[number];
// What kind of enemy it is. How clever it is depends on nothing else.
export const kindOf = ({ rank, creature }: Fighter): keyof typeof RULES.skill => {
  if (creature.secret !== null) return rank === 'boss' ? 'last' : 'rare';
  if (rank !== 'boss') return isPure(creature.genome) ? 'wild' : 'mutated';
  return isPure(creature.genome) ? 'boss' : 'mutant';
};
export const witsOf = (me: Fighter): Wits => RULES.wits[RULES.skill[kindOf(me)]] ?? RULES.wits[1];

// ---------- what each move is worth now ----------
type Hit = { readonly id: MoveId; readonly harm: number };
const NOTHING: Hit = { id: 'bite', harm: 0 };
const harmOf = (me: Fighter, them: Fighter, id: MoveId): number => {
  const move = moveAt(me, id);
  return move === null || move.power === 0 ? 0 : strength(me, them, id, move) * chanceOf(me, them, id, move);
};
// The blow to expect from someone: the one that would do the most.
export const worst = (me: Fighter, them: Fighter): Hit =>
  usable(me).map((id) => ({ id, harm: harmOf(me, them, id) })).reduce((most, each) => (each.harm > most.harm ? each : most), NOTHING);

// Whether a call still changes anything.
const moves = (mods: Fighter['mods'], by: FullMove['sap']): boolean =>
  STATS.some((name) => { const far = by[name] ?? 0; return far !== 0 && Math.sign(far) * mods[name] < RULES.shift; });
const isVoid = (me: Fighter, them: Fighter, { lift, sap, power }: FullMove, id: MoveId): boolean =>
  power === 0 && inflicts(me.creature, id).length === 0 && !moves(me.mods, lift) && !moves(them.mods, sap);

// A guard is worth the share of their attacks it would stop. The clever ones also count what the worst of them would do.
const guarding = (me: Fighter, them: Fighter, { timing, wary, sense }: Wits): number => {
  const { id, harm } = worst(them, me);
  const held = me.charge.guard >= them.charge[id];
  const stops = ATTACKS.filter((each) => them.charge[each] <= me.charge.guard).length / ATTACKS.length;
  if (sense && !held && me.charge.guard < RULES.start) return 0;
  return wary * me.charge.guard * stops + timing * Math.min(harm, me.hp) * (held ? 1 : 1 - RULES.through);
};
const striking = (me: Fighter, them: Fighter, id: MoveId, { patience, finish, ripe, reads }: Wits): number => {
  const harm = harmOf(me, them, id);
  const early = inflicts(me.creature, id).some((status) => me.charge[id] < ripeOf(me.creature, id, status)) ? 1 - ripe : 1;
  const walled = usable(them).includes('guard') && them.charge.guard >= me.charge[id] ? 1 - reads : 1;
  return harm * (me.charge[id] / RULES.full) ** patience * early * walled * (harm >= them.hp ? 1 + finish : 1);
};
const weigh = (me: Fighter, them: Fighter, id: MoveId, wits: Wits): number => {
  const move = moveAt(me, id);
  if (move === null) return 0;
  if (id === 'guard') return guarding(me, them, wits);
  if (move.power > 0) return striking(me, them, id, wits);
  return wits.sense && isVoid(me, them, move, id) ? 0 : 0.02 * me.charge[id];
};

// ---------- where it aims ----------
const cunningAim = (me: Fighter, them: Fighter): Part | null => {
  const reasons: readonly (readonly [boolean, Part])[] = [
    [Math.max(them.charge.bite, them.charge.special) === RULES.full, 'head'],
    [stat(them, 'speed') > stat(me, 'speed'), 'legs'],
    [stat(them, 'dodge') >= 4, 'tail'],
  ];
  return reasons.find(([applies, part]) => applies && breakable(them, part) && them.parts[part] > 0)?.[1] ?? null;
};
// A part that is only hurt loses nothing, so a blow at it is lost health unless it breaks in time. What does breaking it save in the turns that are left, and is that more than the blows give up?
const crippling = (me: Fighter, them: Fighter, id: MoveId): Part | null => {
  const blow = harmOf(me, them, id);
  if (blow === 0) return null;
  const force = blow * RULES.part * (1 + (moveAt(me, id)?.maim ?? 0));
  const gains = PARTS.filter((part) => breakable(them, part) && them.parts[part] > 0).map((part) => {
    const broken = { ...them, parts: { ...them.parts, [part]: 0 } };
    const blows = Math.max(1, them.parts[part] / force);
    const saved = worst(them, me).harm - worst(broken, me).harm + harmOf(me, broken, id) - blow;
    return { part, gain: saved * (them.hp / blow - blows) - (1 - RULES.aimed) * blow * blows };
  });
  const [best] = gains.filter(({ gain }) => gain > 0).toSorted((a, b) => b.gain - a.gain);
  return best?.part ?? null;
};
// A blow at the body of a stink bomb blinds whoever lands it. So it goes for the part nearest to breaking, unless this blow would end the fight.
const BREAKABLE = PARTS.filter((part) => part !== 'body');
const isFoul = (me: Fighter, them: Fighter, move: FullMove): boolean => perk(them.creature, 'stinks') > 0 && perk(me.creature, 'no blind') === 0 && move.far === 0;
const safest = (me: Fighter, them: Fighter, id: MoveId): Part => {
  const move = moveAt(me, id);
  if (move === null || !isFoul(me, them, move) || strength(me, them, id, move) >= them.hp) return 'body';
  const whole = BREAKABLE.filter((part) => them.parts[part] > 0).toSorted((a, b) => them.parts[a] - them.parts[b]);
  return whole[0] ?? 'head'; // even broken it is no trouble to hit
};
const chooseAim = (dice: Dice, me: Fighter, them: Fighter, id: MoveId): Part => {
  const { aims } = witsOf(me);
  if (!canAim(me, them, id)) return 'body';
  if (aims === 'anywhere') return roll(dice) < 0.75 ? 'body' : pick(dice, PARTS);
  if (them.hp < 0.35) return safest(me, them, id);
  return (aims === 'to cripple' ? crippling(me, them, id) : cunningAim(me, them)) ?? safest(me, them, id);
};

export const isCalm = ({ creature }: Fighter): boolean => creature.genome.body === CALM;

// ---------- its plan ----------
type Ideas = { readonly move: MoveId; readonly next: MoveId }; // what it would like to do, and what comes second
const plainly = (dice: Dice, me: Fighter, them: Fighter, move: MoveId, shown = move): Intent => ({ move, focus: false, aim: chooseAim(dice, me, them, move), shown });

// Whether a full blow would only meet a guard as full. Then it is better to draw that guard out first.
const wasted = (me: Fighter, them: Fighter, id: MoveId): boolean =>
  me.charge[id] === RULES.full && them.charge.guard === RULES.full && usable(them).includes('guard') && moveAt(me, id)?.breach === 0;

// A boss draws a guard out by showing its signature move: a weak one if the full blow is another, or another blow behind that stance if it is the signature move itself. Now and then it shows any other stance than its own.
const trick = (dice: Dice, me: Fighter, them: Fighter, { move, next }: Ideas): Intent => {
  const fooled = perk(them.creature, 'sees through') === 0;
  if (usable(me).includes('special') && wasted(me, them, move) && roll(dice) < RULES.bait) {
    if (move !== 'special') return plainly(dice, me, them, 'special');
    if (fooled) return plainly(dice, me, them, next, 'special');
  }
  return plainly(dice, me, them, move, fooled && roll(dice) < witsOf(me).feint ? next : move);
};

// The best of its ideas after imagining how each would turn out.
const ponder = (dice: Dice, me: Fighter, them: Fighter, foresee: Foresight): Intent => {
  const able = usable(me);
  const lies = perk(them.creature, 'sees through') === 0 && roll(dice) < witsOf(me).feint;
  const ideas = able.map((move) => plainly(dice, me, them, move, lies ? pick(dice, able.filter((id) => id !== move)) : move));
  const [best] = ideas.map((idea) => ({ idea, hope: foresee(idea) + witsOf(me).gut * weigh(me, them, idea.move, witsOf(me)) })).toSorted((a, b) => b.hope - a.hope);
  return best?.idea ?? plainly(dice, me, them, 'bite');
};

// How well a plan turns out for the one who makes it.
export type Foresight = (intent: Intent) => number;
export const scheme = (dice: Dice, me: Fighter, them: Fighter, foresee?: Foresight): Intent => {
  if (isCalm(me)) return { move: 'guard', shown: 'guard', aim: 'body', focus: false };
  const wits = witsOf(me);
  if (wits.dreams > 0 && foresee !== undefined) return ponder(dice, me, them, foresee);
  const [move = 'bite', next = move] = usable(me)
    .map((id) => ({ id, score: weigh(me, them, id, wits) ** wits.sharp * roll(dice) }))
    .toSorted((a, b) => b.score - a.score)
    .map(({ id }) => id);
  return wits.feint > 0 ? trick(dice, me, them, { move, next }) : plainly(dice, me, them, move);
};
